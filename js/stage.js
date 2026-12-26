// 景點舞臺：真實座標上的一塊細緻場景，提供地面、水面、人物、互動與動態的共用介面
import * as THREE from 'three';
import { Batch, G, mat, person, sign, trees, plants, cv, tex, rng, part } from './kit.js';
import { sm } from './world.js';

export class Stage {
  constructor(world, spot, app) {
    this.w = world; this.spot = spot; this.app = app; this.root = new THREE.Scene(); this.b = new Batch(); this.org = new THREE.Vector3(spot.pos[0], spot.elev ?? world.heightAt(...spot.pos), spot.pos[1]);
    this.R = spot.r || 140; this.ticks = []; this.acts = []; this.people = []; this.blocks = []; this.rides = []; this.lights = []; this.cams = []; this.rand = rng(spot.id.length * 71 + spot.id.charCodeAt(0)); this.design = () => 0; this.wy = world.level - this.org.y;
  }
  get pad() { return { x: this.org.x, z: this.org.z, r: this.R, y: this.org.y }; }
  dem(x, z) { return this.w.heightAt(this.org.x + x, this.org.z + z) - this.org.y; }
  /* 真實湖岸線（場景座標） */
  #lake() { if (this.seg) return; const O = this.w.geo.lakes[0].outer, R = this.R * 1.6, S = this.seg = [], P = O.map(p => [p[0] - this.org.x, p[1] - this.org.z]); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.min(Math.hypot(...a), Math.hypot(...b)) < R + 60) S.push([a, b]); } this.poly = P; }
  sd(x, z) { // 陸地為正、湖中為負
    this.#lake(); let d = 1e9; for (const [a, b] of this.seg) { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t)); }
    let c = false; const P = this.poly; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c ? -d : d;
  }
  lakePath(g) { this.#lake(); g.beginPath(); this.poly.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); }
  #h(x, z) {
    const d = Math.hypot(x, z), R = this.R, f = this.flat ?? R * .5, k = sm(f, R * .92, d); let y = this.design(x, z); if (k > 0) y = y * (1 - k) + this.dem(x, z) * k;
    if (this.lake) { const s = this.sd(x, z); y = s > 0 ? Math.min(Math.max(y, this.wy + .3), this.wy + .15 + s * .28) : this.wy - .1 + Math.max(-5, s * .25); } return y;
  }
  hy(x, z) { const g = this.grid; if (!g) return this.#h(x, z); const n = g.n, R = this.R; let i = (x + R) / (2 * R) * n, j = (z + R) / (2 * R) * n; if (i < 0 || j < 0 || i >= n || j >= n) return this.dem(x, z); const a = i | 0, b = j | 0, u = i - a, v = j - b, k = b * (n + 1) + a, H = g.H; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + n + 1] * (1 - u) + H[k + n + 2] * u) * v; }
  ground(o = {}) {
    if (o.h) this.design = o.h; this.flat = o.flat; this.lake = o.lake; const R = this.R, n = G.q > 0 ? 180 : 110, H = new Float32Array((n + 1) ** 2), P = [], U = [], C = [], I = []; let k = 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * R, z = (j / n * 2 - 1) * R, y = H[k++] = this.#h(x, z), d = Math.hypot(x, z); P.push(x, y, z); U.push(i / n, j / n); C.push(1, 1, 1, 1 - sm(R * .86, R * .99, d)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; if (Math.hypot(i / n * 2 - 1, j / n * 2 - 1) < 1.02) I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    this.grid = { n, H }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals();
    const S = G.q > 1 ? 4096 : G.q > 0 ? 2048 : 1024, [c, x] = cv(S), k2 = S / (2 * R); const seasonal = se => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = (o.base || { spring: '#8a9f58', summer: '#6d9147', autumn: '#96914f', winter: '#9a9069' })[se]; x.fillRect(0, 0, S, S); const r = rng(9); for (let i = 0; i < 2600; i++) { const v = r(); x.fillStyle = v > .5 ? 'rgba(255,245,200,.05)' : 'rgba(30,50,10,.06)'; x.beginPath(); x.ellipse(r() * S, r() * S, (4 + r() * 26) * S / 2048, (3 + r() * 14) * S / 2048, r() * 3, 0, 7); x.fill(); } x.setTransform(k2, 0, 0, k2, S / 2, S / 2); x.lineCap = x.lineJoin = 'round'; o.paint?.(x, se); if (o.lake) { x.strokeStyle = '#8f8674'; x.lineWidth = 9; this.lakePath(x); x.stroke(); x.fillStyle = '#4c5a55'; x.fill(); } if (t) t.needsUpdate = true; };
    let t; seasonal(G.season); t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const gr = tex('grain'), nm = gr.normalMap.clone(); nm.repeat.set(R / 1.5, R / 1.5); const m = new THREE.MeshStandardMaterial({ map: t, normalMap: nm, roughness: .96, vertexColors: true, transparent: true }); m.normalScale.setScalar(.7);
    m.onBeforeCompile = s => { s.uniforms.uD = { value: gr.map }; s.uniforms.uSn = G.snow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uD;uniform float uSn;').replace('#include <map_fragment>', `#include <map_fragment>\nfloat dd=texture2D(uD,vMapUv*${(R / 1.4).toFixed(1)}).r*texture2D(uD,vMapUv*${(R / 5.3).toFixed(1)}).r;diffuseColor.rgb*=.42+dd*1.05;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95)*(.8+dd*.25),uSn*.92);`); };
    const M = this.gmesh = new THREE.Mesh(g, m); M.receiveShadow = true; M.renderOrder = -2; this.root.add(M); (this.root.userData.seasonal ||= []).push(seasonal); if (o.lake) this.water(this.wy, null, R); return M;
  }
  /* shape：[[x,z],…]；不給則整片圓 */
  water(y, shape, fade = 0, o = {}) {
    const m = this.w.waterMat(fade); m.uniforms.uOrg.value.copy(this.org); m.uniforms.uUseR.value = shape ? 0 : 1; if (o.tint) m.uniforms.uTint.value.set(o.tint); if (o.calm) m.uniforms.uCalm.value = o.calm; let g;
    if (shape) { g = new THREE.ShapeGeometry(new THREE.Shape(shape.map(p => new THREE.Vector2(p[0], -p[1]))), 24); g.rotateX(-Math.PI / 2); } else { g = new THREE.CircleGeometry(fade || this.R, 72); g.rotateX(-Math.PI / 2); }
    const w = new THREE.Mesh(g, m); w.position.y = y; w.renderOrder = -1; this.root.add(w); (this.root.userData.noRefl ||= []).push(w); if (!shape) (this.root.userData.noRefl).push(this.gmesh); return w;
  }
  add(o, x, y, z, ry) { if (x !== undefined) o.position.set(x, y, z); if (ry) o.rotation.y = ry; this.root.add(o); return o; }
  part(fn, x = 0, y = 0, z = 0, ry = 0) { return this.add(part(fn), x, y, z, ry); }
  person(o) { const p = person({ ...o, y: o.y ?? this.hy(o.x ?? o.path[0][0], o.z ?? o.path[0][1]), ground: o.y === undefined && o.path ? (x, z) => this.hy(x, z) : null }); this.root.add(p); this.people.push(p); this.ticks.push((t, dt) => p.userData.tick(t, dt)); return p; }
  tick(fn) { this.ticks.push(fn); }
  act(obj, label, fn) { obj.userData.act = { label, fn }; this.acts.push(obj); return obj; }
  sign(w, h, draw, x, y, z, ry = 0, o) { const m = sign(w, h, draw, o); m.position.set(x, y, z); m.rotation.y = ry; this.root.add(m); if (m.userData.tick) this.ticks.push(t => m.userData.tick(t)); return m; }
  trees(sp, l, o) { return trees(this.root, sp, l.map(p => p.length > 3 ? p : [p[0], p[1], p[2] ?? 1, this.hy(p[0], p[1])]), o); }
  plants(k, l, o) { return plants(this.root, k, l.map(p => p.length > 3 ? p : [p[0], p[1], p[2] ?? 1, this.hy(p[0], p[1])]), o); }
  scatter(n, r0, r1, ok = () => true, smin = .8, smax = 1.3) { const o = []; let g = 0; while (o.length < n && g++ < n * 12) { const a = this.rand() * 6.283, d = Math.sqrt(this.rand() * (r1 * r1 - r0 * r0) + r0 * r0), x = Math.cos(a) * d, z = Math.sin(a) * d; if (ok(x, z)) o.push([x, z, smin + this.rand() * (smax - smin)]); } return o; }
  block(x, z, w, d, ry = 0) { this.blocks.push([x, z, w / 2 + .35, d / 2 + .35, Math.cos(ry), Math.sin(ry)]); }
  hit(x, z) { return this.blocks.some(([a, b, w, d, c, s]) => { const X = x - a, Z = z - b; return Math.abs(X * c - Z * s) < w && Math.abs(X * s + Z * c) < d; }); }
  light(x, y, z, c = '#ffc37a', i = 30, d = 22) { if (this.lights.length >= (G.q > 0 ? 5 : 2)) return; const l = new THREE.PointLight(c, 0, d, 1.7); l.position.set(x, y, z); l.userData.i = i; this.root.add(l); this.lights.push(l); return l; }
  sfx(n) { this.app.audio?.sfx(n); }
  say(t, who) { this.app.say(t, who); }
  finish() {
    this.clearView(); this.root.add(this.b.build()); const s = this.sun = new THREE.DirectionalLight('#fff', 3); s.castShadow = G.q > 0; const S = this.spot.shadow || 60; Object.assign(s.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 520 }); s.shadow.mapSize.setScalar(G.q > 1 ? 4096 : 2048); s.shadow.bias = -.0004; s.shadow.normalBias = .06; this.root.add(s, s.target); this.hemi = new THREE.HemisphereLight('#fff', '#77705f', 1); this.root.add(this.hemi); this.applyEnv();
  }
  /* 導覽鏡位與主角之間不讓樹冠擋住 */
  clearView() {
    const Z = new THREE.Matrix4().makeScale(0, 0, 0); this.root.children.slice().forEach(o => { const u = o.userData.tree; if (!u) return; u.list.forEach((p, i) => { const k = p[2] || 1, r = 2.6 * k + .8; if (this.keep?.some(q => Math.hypot(p[0] - q.x, p[1] - q.z) < 4.5 && q.y < 13 * k) || this.cams.some(c => { const dx = c[3] - c[0], dz = c[5] - c[2], l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(Math.min(l * .72, 26), ((p[0] - c[0]) * dx + (p[1] - c[2]) * dz) / l)), y = c[1] + (c[4] - c[1]) * t / l; return Math.hypot(p[0] - c[0] - dx / l * t, p[1] - c[2] - dz / l * t) < r + t * .06 && y < (p[3] || 0) + 9 * k; })) { o.setMatrixAt(i, Z); u.T?.setMatrixAt(i, Z); } }); });
  }
  applyEnv() {
    const w = this.w, L = w.light; if (this.spot.indoor) { this.root.environment = w.envTex.texture; this.root.environmentIntensity = .06; this.sun.intensity = 0; this.hemi.intensity = .34; for (const l of this.lights) l.intensity = l.userData.i; this.root.userData.seasonal?.forEach(f => f(G.season)); return; }
    this.sunDir = L.dir; this.sun.color.copy(L.col); this.sun.intensity = L.int * 1.15; this.hemi.color.copy(w.u.uAmb.value); this.hemi.intensity = 1.25; this.root.environment = w.envTex.texture; this.root.environmentIntensity = .78; const f = new THREE.Color().copy(w.u.uHor.value); this.root.fog = ['rain', 'snow'].includes(w.env.weather) ? new THREE.Fog(f, 60, 900) : null; for (const l of this.lights) l.intensity = l.userData.i * (.22 + .78 * L.night); this.root.traverse(o => { if (o.userData.nk && o.material) o.material.emissiveIntensity = o.userData.nk * L.night; }); this.root.userData.seasonal?.forEach(q => q(G.season));
  }
  update(t, dt, focus) { for (const f of this.ticks) f(t, dt); if (!this.spot.indoor) { const S = this.spot.shadow || 60, st = S / 16, fx = Math.round(focus.x / st) * st, fz = Math.round(focus.z / st) * st, fy = this.hy(fx, fz); this.sun.target.position.set(fx, fy, fz); this.sun.position.set(fx, fy, fz).addScaledVector(this.sunDir, 240); } }
  dispose() { this.root.traverse(o => { if (o.isMesh) { if (!o.isInstancedMesh) o.geometry.dispose(); const m = o.material; if (m.map?.isCanvasTexture && m.map.image.width > 600) { m.map.dispose(); } } if (o.isLight && o.shadow?.map) o.shadow.map.dispose(); }); this.onDispose?.(); }
}
export { mat, part };
