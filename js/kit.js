// 建模工具箱：材質、批次幾何、日式屋頂、樹木花草、人物、車輛、招牌與顯示器
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const G = { time: { value: 0 }, wind: { value: 1 }, night: { value: 0 }, snow: { value: 0 }, season: 'autumn', q: 2 };
export const FONT = '"Noto Sans TC","Noto Sans JP","PingFang TC","Microsoft JhengHei","Yu Gothic",sans-serif';

/* ---------- 程序紋理 ---------- */
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const noise = (g, s, n, a, r) => { for (let i = 0; i < n; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; const k = 1 + r() * 3; g.fillRect(r() * s, r() * s, k, k); } };
const TEX = {
  plaster: [3, '#fff', (g, s, r) => { noise(g, s, 9000, .05, r); }],
  wood: [1.2, '#d8d8d8', (g, s, r) => { for (let i = 0; i < 6; i++) { const y = i * s / 6; g.fillStyle = `rgba(0,0,0,${.05 + r() * .16})`; g.fillRect(0, y, s, s / 6); for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(${r() > .5 ? '0,0,0' : '255,255,255'},${r() * .16})`; g.beginPath(); const yy = y + r() * s / 6; g.moveTo(0, yy); g.bezierCurveTo(s * .3, yy + r() * 8 - 4, s * .6, yy + r() * 8 - 4, s, yy); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, y, s, 3); } }],
  bark: [1.6, '#ccc', (g, s, r) => { for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(0,0,0,${r() * .35})`; g.lineWidth = 1 + r() * 4; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 10 - 5, y + 30 + r() * 80); g.stroke(); } }],
  tile: [1.1, '#bbb', (g, s, r) => { const n = 4, m = 4; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = i * s / n, y = j * s / m, w = s / n, h = s / m, l = g.createLinearGradient(x, 0, x + w, 0); const k = r() * .12; l.addColorStop(0, `rgba(0,0,0,${.75 - k})`); l.addColorStop(.25, `rgba(255,255,255,${.35 + k})`); l.addColorStop(.6, 'rgba(120,120,120,.2)'); l.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = l; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y, w, 7); } }],
  copper: [1.6, '#ddd', (g, s, r) => { for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(i * s / 8, 0, 5, s); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(i * s / 8 + 5, 0, 4, s); } noise(g, s, 4000, .06, r); }],
  thatch: [1.5, '#c8c8c8', (g, s, r) => { for (let i = 0; i < 4200; i++) { const v = r() * 200 | 0; g.strokeStyle = `rgba(${v},${v},${v},.35)`; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y + 14 + r() * 26); g.stroke(); } }],
  stone: [2.4, '#777', (g, s, r) => { const n = 5; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const w = s / n, x = (i + (j % 2) * .5) * w, v = 150 + r() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.roundRect(x + 4, j * w + 4, w - 8, w - 8, 14); g.fill(); } noise(g, s, 9000, .1, r); }],
  rock: [4, '#aaa', (g, s, r) => { for (let i = 0; i < 90; i++) { const v = r() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.12)`; g.beginPath(); g.ellipse(r() * s, r() * s, 20 + r() * 80, 10 + r() * 40, r() * 3, 0, 7); g.fill(); } noise(g, s, 14000, .14, r); }],
  gravel: [2, '#999', (g, s, r) => { for (let i = 0; i < 5200; i++) { const v = 90 + r() * 165 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(r() * s, r() * s, 2 + r() * 4, 2 + r() * 3, r() * 3, 0, 7); g.fill(); } }],
  grain: [3, '#c4c4c4', (g, s, r) => { noise(g, s, 26000, .16, r); for (let i = 0; i < 3000; i++) { g.strokeStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},.13)`; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 6 - r() * 8); g.stroke(); } }],
  brick: [1.6, '#ddd', (g, s, r) => { const n = 8; for (let j = 0; j < n; j++) for (let i = -1; i < 4; i++) { const w = s / 4, h = s / n, v = 150 + r() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((i + (j % 2) * .5) * w + 3, j * h + 3, w - 6, h - 6); } }],
  paving: [2, '#8a8a8a', (g, s, r) => { const n = 6; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const w = s / n, v = 185 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * w + 2, j * w + 2, w - 4, w - 4); } noise(g, s, 9000, .06, r); }]
};
const tcache = {};
function tex(name) {
  if (tcache[name]) return tcache[name];
  const [m, base, fn] = TEX[name], s = G.q > 1 ? 512 : 256, [c, g] = cv(512); g.fillStyle = base; g.fillRect(0, 0, 512, 512); fn(g, 512, rng(name.length * 77 + 5));
  const src = g.getImageData(0, 0, 512, 512).data, [n, ng] = cv(512), o = ng.createImageData(512, 512), d = o.data, L = (x, y) => src[((y & 511) * 512 + (x & 511)) * 4];
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const k = (y * 512 + x) * 4; d[k] = 128 + (L(x - 1, y) - L(x + 1, y)) * .5; d[k + 1] = 128 + (L(x, y + 1) - L(x, y - 1)) * -.5; d[k + 2] = 255; d[k + 3] = 255; } ng.putImageData(o, 0, 0);
  const mk = (q, srgb) => { let k = q; if (s < 512) { const [a, b] = cv(s); b.drawImage(q, 0, 0, s, s); k = a; } const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / m, 1 / m); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return tcache[name] = { map: mk(c, true), normalMap: mk(n) };
}
const mcache = {};
/* mat('tile#33424f')：紋理名加顏色；mat('glass')、mat('glow#ffcf8a') 為特殊材質 */
export function mat(k) {
  if (k.isMaterial) return k; if (mcache[k]) return mcache[k];
  const [n, c] = k.split('#'), col = '#' + (c || 'ffffff'); let m; const S = THREE.MeshStandardMaterial;
  if (n === 'vc') m = new S({ vertexColors: true, roughness: .72 });
  else if (n === 'gloss') m = new S({ color: col, roughness: .22, metalness: .1 });
  else if (n === 'metal') m = new S({ color: col, roughness: .34, metalness: .85 });
  else if (n === 'glass') m = new S({ color: c ? col : '#9fc0cc', roughness: .06, metalness: .55, transparent: true, opacity: .42, depthWrite: false });
  else if (n === 'dglass') { m = new S({ color: '#1d2b36', roughness: .08, metalness: .7, emissive: '#ffc777', emissiveIntensity: 0 }); m.userData.nk = .55; }
  else if (n === 'glow') { m = new S({ color: col, roughness: .6, emissive: col, emissiveIntensity: .12 }); m.userData.nk = 2.4; m.userData.n0 = .12; }
  else if (n === 'lit') m = new S({ color: '#000', emissive: col, emissiveIntensity: 1.6 });
  else if (n === 'paper') { m = new S({ color: col, roughness: .9, emissive: '#ffb765', emissiveIntensity: 0, side: 2 }); m.userData.nk = .9; }
  else if (n === 'cloth') m = new S({ color: col, roughness: .95, side: 2 });
  else { const t = tex(n); m = new S({ color: col, map: t.map, normalMap: t.normalMap, roughness: { tile: .5, copper: .55, wood: .75 }[n] ?? .92 }); m.normalScale.setScalar(n === 'thatch' || n === 'rock' ? 1.4 : .8); }
  snowy(m, ['tile', 'copper', 'thatch', 'stone', 'wood', 'rock', 'vc', 'paving', 'gravel'].includes(n)); return mcache[k] = m;
}
export function nightMats(v) { for (const k in mcache) { const m = mcache[k], u = m.userData; if (u.nk) m.emissiveIntensity = (u.n0 || 0) + v * u.nk; } }
/* 下雪時朝上的面積雪 */
function snowy(m, on) {
  if (!on) return m; m.onBeforeCompile = s => {
    s.uniforms.uSn = G.snow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <project_vertex>', `#include <project_vertex>
    { vec3 q=objectNormal;
    #ifdef USE_INSTANCING
      q=mat3(instanceMatrix)*q;
    #endif
    vUp=normalize(mat3(modelMatrix)*q).y; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;uniform float uSn;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.97),uSn*smoothstep(.35,.7,vUp));');
  }; m.customProgramCacheKey = () => 'snow'; return m;
}

/* ---------- 批次建模 ---------- */
function uvm(g) { // 以主要法線方向把公尺座標攤成 UV
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (ay >= ax && ay >= az) { u[i * 2] = x; u[i * 2 + 1] = -z; } else if (ax > az) { u[i * 2] = z; u[i * 2 + 1] = y; } else { u[i * 2] = x; u[i * 2 + 1] = y; } }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
export class Batch {
  constructor() { this.m = new Map(); this.stack = [M4()]; }
  get T() { return this.stack[this.stack.length - 1]; }
  at(x, y, z, ry, fn, rx = 0, rz = 0, s = 1) { const m = M4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s)); this.stack.push(this.T.clone().multiply(m)); fn(this); this.stack.pop(); return this; }
  geo(m, g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, keepUV) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone(); if (!g.attributes.normal) g.computeVertexNormals();
    const num = typeof m === 'number', key = num ? 'vc' : m; if (!keepUV && !num) uvm(g);
    if (!num || !g.attributes.uv) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
    if (num && !g.attributes.color) { const c = new THREE.Color(m), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    for (const k in g.attributes) if (!['position', 'normal', 'uv', 'color'].includes(k) || (k === 'color' && !num)) g.deleteAttribute(k); g.morphAttributes = {};
    E.set(rx, ry, rz, 'YXZ'); g.applyMatrix4(this.T.clone().multiply(M4().compose(V(x, y, z), Q.setFromEuler(E), typeof s === 'number' ? V(s, s, s) : V(...s))));
    if (!this.m.has(key)) this.m.set(key, []); this.m.get(key).push(g); return this;
  }
  box(m, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return this.geo(m, g, x, y, z, ry, rx, rz); }
  cyl(m, rt, rb, h, x = 0, y = 0, z = 0, seg = 14, rx = 0, rz = 0) { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(0, h / 2, 0); return this.geo(m, g, x, y, z, 0, rx, rz); }
  sph(m, r, x = 0, y = 0, z = 0, s = 1, seg = 14) { return this.geo(m, new THREE.SphereGeometry(r, seg, Math.max(6, seg * .7 | 0)), x, y, z, 0, 0, 0, s); }
  rod(m, r, a, b, seg = 8, r2) { const A = V(...a), B = V(...b), L = A.distanceTo(B); if (L < 1e-4) return this; const g = new THREE.CylinderGeometry(r2 ?? r, r, L, seg); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize())); return this.geo(m, g, ...a); }
  tube(m, pts, r, seg = 60, rs = 8, closed = false) { return this.geo(m, new THREE.TubeGeometry(pts.getPointAt ? pts : new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), seg, r, rs, closed)); }
  lathe(m, pts, x = 0, y = 0, z = 0, seg = 20, s = 1) { return this.geo(m, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), x, y, z, 0, 0, 0, s); }
  ext(m, pts, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, holes) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); holes?.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -d / 2); return this.geo(m, g, x, y, z, ry, rx); }
  /* 日式屋頂：irimoya 入母屋、yose 寄棟、kiri 切妻、hogyo 方形 */
  roof(m, type, w, d, h, x = 0, y = 0, z = 0, ry = 0, o = {}) {
    const th = o.th ?? .18, lift = o.lift ?? .35, cur = o.curve ?? .45, rm = o.ridge ?? m;
    this.at(x, y, z, ry, () => {
      const surf = (W, D, hf) => { const nx = 28, nz = 24, P = [], I = []; for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) { const X = (a / nx - .5) * W, Z = (b / nz - .5) * D; P.push(X, hf(X, Z), Z); } const k = nx + 1; for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const i = b * k + a; if ((a < nx / 2) === (b < nz / 2)) I.push(i, i + k, i + k + 1, i, i + k + 1, i + 1); else I.push(i, i + k, i + 1, i + 1, i + k, i + k + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
      const under = g => { const u = g.clone(); u.translate(0, -th, 0); const i = u.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } u.computeVertexNormals(); return u; };
      const prof = t => { const s = 1 - t; return s * (1 - cur) + s * s * cur; }, cor = (X, Z, W, D) => lift * Math.pow(Math.abs(X) / (W / 2) * Math.abs(Z) / (D / 2), 3);
      const rim = (W, D, f) => { const c = o.rim ?? m, k = 16; for (const s of [-1, 1]) for (let i = 0; i < k; i++) { const a = (i / k - .5), b = ((i + 1) / k - .5); this.rod(c, th * .62, [a * W, f(a * W, s * D / 2) - th / 2, s * D / 2], [b * W, f(b * W, s * D / 2) - th / 2, s * D / 2], 6); this.rod(c, th * .62, [s * W / 2, f(s * W / 2, a * D) - th / 2, a * D], [s * W / 2, f(s * W / 2, b * D) - th / 2, b * D], 6); } };
      let f; if (type === 'kiri') f = (X, Z) => h * prof(Math.abs(Z) / (d / 2)) + lift * .5 * Math.pow(Math.abs(X) / (w / 2), 4);
      else if (type === 'hogyo') f = (X, Z) => h * prof(Math.max(Math.abs(X) / (w / 2), Math.abs(Z) / (d / 2))) + cor(X, Z, w, d);
      else f = (X, Z) => { const t = Math.max((Math.abs(X) - Math.max(0, (w - d) / 2)) / (Math.min(w, d) / 2), Math.abs(Z) / (d / 2), 0); return h * (type === 'irimoya' ? Math.min(.52, prof(t)) : prof(t)) + cor(X, Z, w, d); };
      const g = surf(w, d, f); this.geo(m, g); this.geo(o.under ?? 0x4a3626, under(g)); rim(w, d, f);
      if (type === 'irimoya') { const W2 = w * (w > d ? .66 : .52), D2 = d * .54, y0 = h * .49, f2 = (X, Z) => y0 + h * .51 * prof(Math.abs(Z) / (D2 / 2)); const g2 = surf(W2, D2, f2); this.geo(m, g2); this.geo(o.under ?? 0x4a3626, under(g2)); for (const s of [-1, 1]) this.ext(o.gab ?? 0xe9e2d2, [[-D2 / 2 * .86, 0], [D2 / 2 * .86, 0], [0, h * .46]], .1, s * W2 * .44, y0, 0, PI / 2); this.box(rm, W2 * 1.01, .28, .3, 0, h - .06, 0); for (const s of [-1, 1]) this.box(rm, .16, .55, .5, s * W2 / 2, h - .1, 0); }
      else if (type === 'kiri') { this.box(rm, w * 1.005, .26, .32, 0, h - .06, 0); if (o.fill !== false) for (const s of [-1, 1]) this.ext(o.gab ?? 0xe9e2d2, [[-d * .4, h * .1], [d * .4, h * .1], [0, h * .93]], .12, s * w * (o.gabX ?? .42), 0, 0, PI / 2); }
      else if (type === 'yose' && w > d) this.box(rm, w - d + .3, .26, .32, 0, h - .06, 0);
    }); return this;
  }
  build(shadow = true) {
    const g = new THREE.Group(); for (const [k, l] of this.m) { const q = mergeGeometries(l, false); if (!q) { console.warn('merge', k); continue; } const m = new THREE.Mesh(q, mat(k)); const tr = m.material.transparent; m.castShadow = shadow && !tr; m.receiveShadow = shadow; if (tr) m.renderOrder = 5; g.add(m); } this.m.clear(); return g;
  }
}
export const part = fn => { const b = new Batch(); fn(b); return b.build(); };

/* ---------- 植物 ---------- */
const leafTex = {};
function leafT(kind) {
  if (leafTex[kind]) return leafTex[kind]; const [c, g] = cv(256), r = rng(kind.length * 31);
  const one = { leaf: (x, y, s) => { g.beginPath(); g.ellipse(x, y, s, s * .5, r() * 6, 0, 7); g.fill(); }, blossom: (x, y, s) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x + Math.cos(i * 1.257) * s * .55, y + Math.sin(i * 1.257) * s * .55, s * .5, s * .42, i * 1.257, 0, 7); g.fill(); } }, maple: (x, y, s) => { g.beginPath(); const a0 = r() * 6; for (let i = 0; i < 14; i++) { const a = a0 + i / 14 * 6.283, q = i % 2 ? s * .42 : s * 1.15; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }, needle: (x, y, s) => { g.lineWidth = 2.2; g.strokeStyle = g.fillStyle; const a = r() * 6; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + i * .22) * s * 2, y + Math.sin(a + i * .22) * s * 2); g.stroke(); } } }[kind];
  for (let i = 0; i < (kind === 'needle' ? 150 : 170); i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 104, v = 150 + r() * 105 | 0; g.fillStyle = `rgb(${v},${v},${v})`; one(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, 8 + r() * 9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return leafTex[kind] = t;
}
function sway(m, amp = .1) {
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.uniforms.uT = G.time; s.uniforms.uWi = G.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uWi;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { float ph=0.;
  #ifdef USE_INSTANCING
   ph=instanceMatrix[3].x*.35+instanceMatrix[3].z*.27;
  #endif
  float a=${amp.toFixed(3)}*uWi*clamp(transformed.y*.25,0.,2.);transformed.x+=sin(uT*1.3+ph+transformed.y*.6)*a;transformed.z+=cos(uT*1.05+ph*1.3+transformed.x*.8)*a*.7; }`); }; m.customProgramCacheKey = () => 'sway' + amp; return m;
}
/* 四季的葉色；null 表示落葉 */
const SPEC = {
  broad: { tex: 'leaf', h: 8, r: 3, n: 150, cy: .68, col: { spring: '#8fb356', summer: '#4c7d35', autumn: '#c98a32', winter: null } },
  sakura: { tex: 'blossom', h: 6, r: 3.3, n: 190, cy: .7, col: { spring: '#ffd3df', summer: '#5a8a3e', autumn: '#c2643a', winter: null } },
  maple: { tex: 'maple', h: 6.5, r: 3.3, n: 190, cy: .68, col: { spring: '#a9c56a', summer: '#5f8f3c', autumn: '#d8391c', winter: null } },
  ginkgo: { tex: 'leaf', h: 9, r: 2.4, n: 160, cy: .62, tall: 1.6, col: { spring: '#a8c25c', summer: '#6f9a3c', autumn: '#f0bd2c', winter: null } },
  pine: { tex: 'needle', h: 8, r: 2.6, n: 110, cy: .74, flat: .5, col: { spring: '#4a6e3a', summer: '#3c6231', autumn: '#44643a', winter: '#48603c' } },
  cedar: { tex: 'needle', h: 15, r: 2.6, n: 210, cone: 1, col: { spring: '#3d6238', summer: '#2f5430', autumn: '#3b5a34', winter: '#3e5236' } },
  bush: { tex: 'leaf', h: 1.2, r: .75, n: 46, cy: .5, trunk: 0, col: { spring: '#7da24e', summer: '#4f7f38', autumn: '#8a8a3c', winter: '#6c7046' } }
};
const treeG = {};
function treeGeo(sp) {
  if (treeG[sp]) return treeG[sp]; const s = SPEC[sp], r = rng(sp.length * 97 + 3), P = [], N_ = [], U = [], Cc = [], b = new Batch(), n = G.q > 0 ? s.n : s.n * .6 | 0;
  if (s.trunk !== 0) { const top = s.cone ? s.h * .96 : s.h * .62; b.cyl('bark#6b5744', s.h * .012 + .03, s.h * .025 + .06, top, 0, 0, 0, 7); if (!s.cone) for (let i = 0; i < 11; i++) { const a = i * 2.4 + r(), y = s.h * (.36 + r() * .26), e = [Math.cos(a) * s.r * (.5 + r() * .4), y + s.h * (.12 + r() * .2), Math.sin(a) * s.r * (.5 + r() * .4)]; b.rod('bark#6b5744', s.h * .011, [0, y, 0], e, 5, .02); for (let k = 0; k < 3; k++) b.rod('bark#6b5744', .025, e, [e[0] + (r() - .5) * s.r * .8, e[1] + r() * s.h * .16, e[2] + (r() - .5) * s.r * .8], 4, .008); } }
  const lobes = []; for (let i = 0; i < 9; i++) { const a = i * 2.4; lobes.push([Math.cos(a) * s.r * .52 * (i ? 1 : 0), (r() - .4) * s.r * .65 * (s.tall || 1), Math.sin(a) * s.r * .52 * (i ? 1 : 0), s.r * (.42 + r() * .22)]); }
  for (let i = 0; i < n; i++) {
    let c, no, z; if (s.cone) { const t = Math.pow(i / n, .85), q = (1 - t) * s.r * (.55 + .45 * r()) + .15, a = i * 2.4; c = V(Math.cos(a) * q, s.h * (.16 + t * .84), Math.sin(a) * q); no = V(Math.cos(a), .55, Math.sin(a)).normalize(); z = (1 - t) * 1.5 + .6; }
    else { const l = lobes[i % 9], d = V(r() - .5, r() - .42, r() - .5).normalize(); c = V(l[0], l[1], l[2]).addScaledVector(d, l[3] * (.65 + r() * .4)); c.y = c.y * (s.flat || 1) + s.h * s.cy; no = d.clone().lerp(c.clone().sub(V(0, s.h * s.cy, 0)).normalize(), .6).normalize(); z = s.r * (.42 + r() * .22); }
    const nn = V(r() - .5, r() - .2, r() - .5).normalize().lerp(no, .5).normalize(), u = V(0, 1, 0).cross(nn); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); const v = nn.clone().cross(u), a = r() * 6.28, cu = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)), cw = nn.clone().cross(cu), q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], ao = .62 + .38 * Math.min(1, Math.max(0, no.y * .5 + .5)), sh = ao * (.8 + r() * .4);
    for (const [x, y] of q) { const p = c.clone().addScaledVector(cu, x * z).addScaledVector(cw, y * z); P.push(p.x, p.y, p.z); N_.push(no.x, no.y, no.z); U.push(x * .5 + .5, y * .5 + .5); Cc.push(sh, sh, sh); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N_, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  const tk = b.m.size ? b.build().children[0].geometry : null; return treeG[sp] = { leaf: g, trunk: tk };
}
const leafM = {};
function leafMat(kind) {
  if (leafM[kind]) return leafM[kind]; const m = new THREE.MeshStandardMaterial({ map: leafT(kind), alphaTest: .42, side: 2, roughness: .85, vertexColors: true });
  sway(m, .1); const pv = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { pv(s, r); s.uniforms.uSn = G.snow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSn;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.93,.97),uSn*.62*smoothstep(.55,.8,vColor.r*1.1));').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.3;reflectedLight.indirectDiffuse*=1.75;'); }; return leafM[kind] = m;
}
export const seasonals = [];
export function trees(parent, sp, list, o = {}) {
  if (!list.length) return; const s = SPEC[sp], { leaf, trunk } = treeGeo(sp), n = list.length, r = rng(n * 13 + sp.length), L = new THREE.InstancedMesh(leaf, leafMat(s.tex), n), T = trunk && new THREE.InstancedMesh(trunk, mat('bark#6b5744'), n), m = M4(), rnd = [];
  list.forEach((p, i) => { const [x, z, k = 1, y = 0] = p; m.compose(V(x, y - .05, z), Q.setFromEuler(E.set(0, r() * 6.28, 0)), V(k * (.9 + r() * .2), k * (.88 + r() * .24), k * (.9 + r() * .2))); L.setMatrixAt(i, m); T?.setMatrixAt(i, m); rnd.push(r(), r()); });
  L.castShadow = L.receiveShadow = true; if (T) { T.castShadow = T.receiveShadow = true; parent.add(T); T.computeBoundingSphere(); } parent.add(L); L.computeBoundingSphere();
  const f = se => { const c0 = (o.col || s.col)[se]; L.visible = !!c0; if (!c0) return; const c = new THREE.Color(), hs = {}; for (let i = 0; i < n; i++) { c.set(c0); c.getHSL(hs); const w = se === 'autumn' && s.tex !== 'needle' ? .075 : .02; c.setHSL((hs.h + (rnd[i * 2] - .35) * w + 1) % 1, hs.s, hs.l * (.86 + rnd[i * 2 + 1] * .3)); L.setColorAt(i, c); } L.instanceColor.needsUpdate = true; };
  f(G.season); (parent.userData.seasonal ||= []).push(f); if (!o.keep) L.userData.tree = { list, T, top: s.h || 6 }; return L;
}
/* 花草：以交叉面片批次種植。draw(ctx) 畫 128×128 的植株 */
const plantC = {};
const PLANT = {
  lavender: [.7, .75, g => { for (let i = 0; i < 15; i++) { const x = 14 + i * 7.2, b = 64 + (x - 64) * .35, h = 18 + (i * 37 % 26); g.strokeStyle = '#7d9468'; g.lineWidth = 2; g.beginPath(); g.moveTo(b, 128); g.lineTo(x, h + 30); g.stroke(); for (let k = 0; k < 9; k++) { g.fillStyle = ['#8f74cf', '#7457b8', '#a892e0'][k % 3]; g.beginPath(); g.ellipse(x + (k % 2 ? 2.6 : -2.6), h + k * 4.6, 4.2, 3.2, 0, 0, 7); g.fill(); } } }],
  grass: [.5, .5, g => { for (let i = 0; i < 26; i++) { g.strokeStyle = ['#7d9a4d', '#5d8038', '#97ad5f'][i % 3]; g.lineWidth = 3; g.beginPath(); g.moveTo(40 + i * 2, 128); g.quadraticCurveTo(40 + i * 2, 70, i * 5, 20 + (i * 53 % 50)); g.stroke(); } }],
  susuki: [1.1, 1.7, g => { for (let i = 0; i < 15; i++) { const x = 10 + i * 7.6; g.strokeStyle = '#a89a63'; g.lineWidth = 2; g.beginPath(); g.moveTo(60 + (i % 5) * 2, 128); g.quadraticCurveTo(62, 70, x, 28); g.stroke(); g.strokeStyle = '#efe6cf'; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x + (k - 4) * 2.4, 6 + (k * 7 % 15)); g.stroke(); } } }],
  tulip: [.45, .55, g => { for (const [x, c] of [[34, '#e0364b'], [64, '#f6b42c'], [94, '#f08bb0']]) { g.strokeStyle = '#4c7f3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 128); g.lineTo(x, 44); g.stroke(); g.beginPath(); g.moveTo(x, 118); g.quadraticCurveTo(x + 20, 90, x + 15, 60); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(x - 13, 18); g.lineTo(x - 6, 28); g.lineTo(x, 14); g.lineTo(x + 6, 28); g.lineTo(x + 13, 18); g.quadraticCurveTo(x + 15, 50, x, 52); g.quadraticCurveTo(x - 15, 50, x - 13, 18); g.fill(); } }],
  flower: [.5, .4, g => { for (let i = 0; i < 24; i++) { g.fillStyle = ['#5f8a45', '#789c55'][i % 2]; g.beginPath(); g.ellipse(14 + (i * 31 % 100), 70 + (i * 17 % 56), 10, 5, i, 0, 7); g.fill(); } for (let i = 0; i < 22; i++) { const x = 14 + (i * 47 % 100), y = 14 + (i * 29 % 62); g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.256) * 5, y + Math.sin(k * 1.256) * 5, 4.4, 0, 7); g.fill(); } g.fillStyle = '#ffd34f'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } }],
  kochia: [.95, .85, g => { const r = rng(4); for (let i = 0; i < 620; i++) { const a = r() * 6.28, q = Math.sqrt(r()), v = 150 + r() * 105 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.6; const x = 64 + Math.cos(a) * q * 54, y = 70 + Math.sin(a) * q * 56; g.beginPath(); g.moveTo(x, Math.min(127, y)); g.lineTo(x + (x - 64) * .16, Math.min(127, y - 9)); g.stroke(); } }]
};
export function plants(parent, kind, list, o = {}) {
  if (!list.length) return; if (G.q < 1) list = list.filter((_, i) => i % 2 === 0); const [w, h, fn] = PLANT[kind];
  if (!plantC[kind]) { const [c, g] = cv(128); fn(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const P = [], U = [], N_ = [], K = kind === 'kochia' ? 5 : 3; for (let i = 0; i < K; i++) { const a = i / K * PI, x = Math.cos(a) * w / 2, z = Math.sin(a) * w / 2; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { P.push(x * (u * 2 - 1), v * h, z * (u * 2 - 1)); U.push(u, v); N_.push(x * (u * 2 - 1) * .8, .8, z * (u * 2 - 1) * .8); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N_, 3)); const m = sway(new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: 2, roughness: .9 }), .16); plantC[kind] = [q, m]; }
  const [q, m] = plantC[kind], I = new THREE.InstancedMesh(q, m, list.length), M = M4(), r = rng(list.length), c = new THREE.Color(); list.forEach(([x, z, k = 1, y = 0], i) => { M.compose(V(x, y - .02, z), Q.setFromEuler(E.set(0, r() * 6, 0)), V(k, k * (.85 + r() * .3), k)); I.setMatrixAt(i, M); }); const sh = list.map(() => .82 + r() * .3); I.receiveShadow = true; I.computeBoundingSphere(); parent.add(I);
  const f = se => { const k = o.season ? o.season[se] : '#ffffff'; I.visible = !!k; if (!k) return; list.forEach((_, i) => { c.set(k).multiplyScalar(sh[i]); I.setColorAt(i, c); }); I.instanceColor.needsUpdate = true; }; f(G.season); (parent.userData.seasonal ||= []).push(f); return I;
}

/* ---------- 招牌與顯示器 ---------- */
export function sign(w, h, draw, o = {}) {
  const px = o.px || Math.min(200, 1024 / Math.max(w, h)), [c, g] = cv(Math.round(w * px), Math.round(h * px)); const D = t => { g.save(); g.scale(px, px); draw(g, w, h, t); g.restore(); }; D(0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.lit ? new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: o.two ? 2 : 0 }) : new THREE.MeshStandardMaterial({ map: t, roughness: .7, side: o.two ? 2 : 0, emissiveMap: o.night ? t : null, emissive: o.night ? '#fff' : '#000', emissiveIntensity: 0 }));
  if (o.lit) m.material.color.setScalar(.92); m.userData.redraw = k => { D(k); t.needsUpdate = true; }; if (o.night) m.userData.nk = .8; if (o.fps) { let last = -9; m.userData.tick = k => { if (k - last > 1 / o.fps) { last = k; m.userData.redraw(k); } }; } return m;
}
export const txt = (g, s, x, y, size, col = '#14304a', o = {}) => { g.fillStyle = col; g.font = `${o.w || 700} ${size}px ${FONT}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; if (o.v) { [...s].forEach((c, i) => g.fillText(c, x, y + i * size * (o.lh || 1.12))); } else g.fillText(s, x, y, o.max); };
export const board = (bg, fg, lines, o = {}) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (o.bd) { g.strokeStyle = o.bd; g.lineWidth = Math.min(w, h) * .04; g.strokeRect(w * .02, h * .04, w * .96, h * .92); } if (o.v) { const k = Math.min(w * .7, h / (lines[0].length * 1.18)); txt(g, lines[0], w / 2, h / 2 - (lines[0].length - 1) * k * .56, k, fg, { v: 1 }); return; } const n = lines.length; lines.forEach((l, i) => { const big = i === (o.big ?? 0), s = Math.min(h / (n + .6) * (big ? 1.05 : .55), w / (l.length * 1.06 + .6)); txt(g, l, w / 2, h * (i + .8) / (n + .6), s, i && o.sub ? o.sub : fg, { max: w * .94 }); }); };

/* ---------- 人物 ---------- */
const SKIN = [0xf0c8a4, 0xe8b890, 0xf4d2b2], HAIR = [0x1c1613, 0x2c211b, 0x3f2c20, 0x5a5550];
const LOOK = {
  tourist: { top: [0x3c78b4, 0xd0563b, 0x4c8d62, 0xe0b23c, 0x6d5ba8], bot: [0x2b3850, 0x4c4a45, 0x7a6b52], bag: 1 },
  lady: { top: [0xf2efe8, 0xc96f7c, 0x7fa9b9], bot: [0x37476a, 0x8a3d44], skirt: 1, long: 1, hat: 'straw' }, kid: { top: [0xf0b52e, 0xe0533c, 0x44a0c4], bot: [0x35507c], s: .68, hat: 'cap' },
  staff: { top: [0x1e3a5c], bot: [0x1b2a3f], hat: 'kepi', tie: 1 }, captain: { top: [0xf4f5f6], bot: [0x1b2a3f], hat: 'kepi', tie: 1 }, chef: { top: [0xf6f4ee], bot: [0x30343a], hat: 'chef', apron: 0x274a6e },
  kimono: { top: [0x8d3b52, 0x3a5b8c, 0x5b7d5a, 0xc9803c, 0x6b4a86], kim: 1, long: 1, bun: 1 }, miko: { top: [0xfbfaf6], bot: [0xc8321f], kim: 1, hak: 1, long: 1 }, priest: { top: [0xf4f2ea], bot: [0x5a87a0], kim: 1, hak: 1, hat: 'eboshi' }, hiker: { top: [0xd8482e, 0x2e7f8c, 0xe39a26], bot: [0x3a3f44], bag: 2, hat: 'bucket', pole: 1 }, warrior: { top: [0x9c2b22], bot: [0x20242c], armor: 1, hat: 'kabuto' }, farmer: { top: [0x3c5674], bot: [0x46505c], hat: 'kasa' }, dress: { top: [0x3a6ea5, 0x9a3a50], bot: [0x3a6ea5], skirt: 1.4, long: 1 }
};
let faceT; const face = i => { if (!faceT) faceT = []; if (faceT[i]) return faceT[i]; const [c, g] = cv(128); g.fillStyle = '#' + SKIN[i % 3].toString(16).padStart(6, '0'); g.fillRect(0, 0, 128, 128); for (const x of [44, 84]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 60, 8, 6, 0, 0, 7); g.fill(); g.fillStyle = '#2a1c14'; g.beginPath(); g.arc(x, 60, 5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 1.8, 58, 1.6, 0, 7); g.fill(); g.strokeStyle = '#3a2a20'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 9, 46); g.quadraticCurveTo(x, 41, x + 9, 46); g.stroke(); g.fillStyle = 'rgba(230,110,90,.28)'; g.beginPath(); g.arc(x + (x < 64 ? -7 : 7), 78, 9, 0, 7); g.fill(); } g.strokeStyle = '#a5483c'; g.lineWidth = 3.4; g.beginPath(); g.arc(64, 82, 11, .35, PI - .35); g.stroke(); g.strokeStyle = 'rgba(150,90,60,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 62); g.lineTo(62, 72); g.lineTo(66, 73); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return faceT[i] = new THREE.MeshStandardMaterial({ map: t, roughness: .65 }); };
let pid = 0;
export function person(o) {
  const L = LOOK[o.look || 'tourist'], id = pid++, pk = a => a[(o.v ?? id) % a.length], top = o.col ?? pk(L.top), bot = L.kim && !L.hak ? top : pk(L.bot || L.top), sk = SKIN[id % 3], hr = o.old ? 0xb9b6b0 : HAIR[id % 3], g = new THREE.Group(), J = {};
  const add = (n, p, x, y, z, fn) => { const q = J[n] = part(fn); q.position.set(x, y, z); (p || g).add(q); return q; };
  const hip = new THREE.Group(); hip.position.y = .86; g.add(hip); J.hip = hip;
  add('torso', hip, 0, 0, 0, b => {
    if (L.kim) { b.lathe(top, [[.15, .60], [.19, .5], [.18, .2], [.17, 0]], 0, 0, 0, 14, [1.05, 1, .72]); if (L.hak) b.lathe(bot, [[.17, .22], [.20, 0], [.27, -.45], [.30, -.78], [0, -.78]], 0, 0, 0, 14, [1, 1, .8]); else { b.lathe(top, [[.175, .08], [.19, 0], [.18, -.4], [.17, -.76], [0, -.76]], 0, 0, 0, 14, [1, 1, .8]); b.cyl(0xe8c063, .192, .192, .2, 0, .13, 0, 14); b.box(0xb8473f, .2, .16, .1, 0, .15, -.17); } b.rod(0xfbfaf5, .02, [-.09, .60, .07], [.03, .34, .145]); b.rod(0xfbfaf5, .02, [.09, .60, .07], [-.02, .38, .145]); }
    else { b.lathe(top, [[.06, .62], [.15, .59], [.20, .5], [.19, .25], [.165, .02], [0, 0]], 0, 0, 0, 14, [1.05, 1, .66]); if (L.skirt) b.lathe(bot, [[.16, .1], [.2, 0], [.26 * L.skirt, -.42], [0, -.42]], 0, 0, 0, 14, [1, 1, .82]); else b.lathe(bot, [[.165, .06], [.175, -.02], [.15, -.12], [0, -.12]], 0, 0, 0, 12, [1.05, 1, .75]); if (L.tie) { b.box(0xb23a30, .045, .3, .02, 0, .25, .132, 0, -.06); for (const y of [.15, .28, .4]) b.sph(0xe6c35a, .013, .07, y, .135); } if (L.apron) b.box(L.apron, .3, .55, .02, 0, -.28, .145); if (L.bag) { b.box(L.bag > 1 ? 0x2f6f5c : [0x4b3a30, 0x35506e, 0xa3423a][id % 3], .27, L.bag > 1 ? .5 : .36, .16, 0, .14, -.2); if (L.bag > 1) b.cyl(0xd8a03c, .06, .06, .32, .16, .66, -.2, 10, 0, PI / 2); for (const s of [-1, 1]) b.rod(0x222222, .016, [s * .1, .57, -.08], [s * .12, .2, .125]); } if (L.armor) for (let i = 0; i < 4; i++) b.box(i % 2 ? 0x20242c : 0xb23a2a, .42 - i * .01, .085, .29, 0, .1 + i * .1, 0); }
    b.cyl(sk, .05, .055, .1, 0, .59, 0, 10);
  });
  if (!L.kim) for (const s of [-1, 1]) add(s < 0 ? 'lL' : 'lR', hip, s * .088, -.03, 0, b => { const c = L.skirt ? sk : bot; b.cyl(c, .078, .06, .42, 0, -.42, 0, 10); b.cyl(c, .06, .045, .38, 0, -.78, 0, 10); b.box([0x2c2622, 0xe9e6df, 0x6e3b28][id % 3], .09, .075, .23, 0, -.83, .045); }); else { J.lL = J.lR = null; for (const s of [-1, 1]) add('foot' + s, hip, s * .075, -.82, .05, b => b.box(0xf3f0e8, .08, .06, .2)); }
  for (const s of [-1, 1]) add(s < 0 ? 'aL' : 'aR', hip, s * .215, .53, 0, b => { b.cyl(top, L.kim ? .06 : .055, .05, .28, 0, -.28, 0, 9); b.at(0, -.27, 0, 0, () => { b.cyl(L.kim ? top : id % 2 ? sk : top, .045, .035, .24, 0, -.24, 0, 9); b.sph(sk, .043, 0, -.28, 0, 1, 9); if (L.kim) b.box(top, .05, .3, .2, 0, -.3, -.06); }); if (L.pole && s > 0) b.rod(0xaeb4b8, .011, [0, -.5, .06], [0, -1.32, .12]); });
  const hd = add('head', hip, 0, .7, 0, b => {
    b.geo(hr, new THREE.SphereGeometry(.128, 16, 10, 0, PI * 2, 0, PI * .52), 0, .135, -.008, 0, -.22); b.sph(hr, .118, 0, .115, -.032, [1, 1.05, .92], 14); if (L.long && !L.bun) b.lathe(hr, [[.112, .12], [.12, 0], [.1, -.16], [.03, -.2]], 0, .02, -.045, 12, [1, 1, .6]); if (L.bun) { b.sph(hr, .062, 0, .25, -.07); b.rod(0xd84a3a, .008, [-.1, .27, -.07], [.1, .25, -.07]); } for (const s of [-1, 1]) b.sph(sk, .022, s * .117, .1, 0);
    const h = L.hat; if (h === 'straw') { b.cyl(0xe6cf98, .24, .25, .015, 0, .19, 0, 20); b.cyl(0xe6cf98, .11, .13, .1, 0, .2, 0, 16); b.cyl(0x9c3a3a, .131, .131, .03, 0, .2, 0, 16); } else if (h === 'cap' || h === 'bucket') { const c = h === 'cap' ? 0xd2452f : 0xc9b27c; b.geo(c, new THREE.SphereGeometry(.138, 14, 8, 0, 7, 0, PI / 2), 0, .14, 0); if (h === 'cap') b.box(c, .16, .012, .13, 0, .15, .16); else b.cyl(c, .14, .2, .05, 0, .11, 0, 16); } else if (h === 'kepi') { b.cyl(top === 0xf4f5f6 ? 0xffffff : 0x1b2f4c, .15, .128, .08, 0, .18, 0, 18); b.cyl(0xc9a13e, .13, .13, .022, 0, .175, 0, 18); b.box(0x111111, .16, .012, .1, 0, .172, .14); } else if (h === 'chef') { b.cyl(0xffffff, .13, .125, .1, 0, .17, 0, 16); b.sph(0xffffff, .15, 0, .29, 0, [1, .6, 1]); } else if (h === 'eboshi') b.cyl(0x17181b, .06, .12, .2, 0, .2, -.03, 12, -.15); else if (h === 'kabuto') { b.geo(0x1d2027, new THREE.SphereGeometry(.15, 16, 8, 0, 7, 0, PI / 2), 0, .13, 0); b.lathe(0x7d231b, [[.15, .04], [.22, -.08]], 0, .1, -.02, 16); for (const s of [-1, 1]) b.rod(0xe0b23c, .013, [s * .03, .22, .14], [s * .16, .42, .1], 6, .004); } else if (h === 'kasa') b.cyl(0xd9c28b, .01, .27, .16, 0, .17, 0, 20);
  });
  const fc = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 16, PI / 2 - 1.15, 2.3, .62, 1.75), face(id % 3)); fc.position.set(0, .115, .004); fc.scale.set(.95, 1.08, .98); fc.castShadow = true; hd.add(fc);
  const k = (L.s || 1) * (o.s || 1) * (.96 + (id * 37 % 9) * .01); g.scale.setScalar(k); g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = o.ry || 0;
  if (o.act === 'photo') { const c = part(b => { b.box(0x1a1c20, .13, .085, .05); b.cyl(0x2b2e33, .035, .035, .06, 0, .042, .02, 12, PI / 2); }); c.position.set(0, .66, .28); hip.add(c); }
  if (o.act === 'phone') { const c = part(b => b.box(0x16181c, .08, .16, .012)); c.position.set(0, .66, .3); hip.add(c); }
  if (o.hold) { const h = o.hold(); J.aR.add(h); h.position.set(0, -.55, .05); }
  let wave = 0, dist = 0, look = null; const path = o.path && new THREE.CatmullRomCurve3(o.path.map(p => V(p[0], p[2] ?? 0, p[1])), !!o.loop), plen = path?.getLength(), sp = o.speed || .95, ph = id * 1.7, home = g.rotation.y;
  let act = o.act || (path ? 'walk' : 'idle');
  g.userData = { person: true, o, J, name: o.name, greet(cam) { wave = 3.2; look = cam; }, height: 1.72 * k,
    tick(t, dt) {
      const s = Math.sin, moving = path && wave <= 0, a = s(t * 5.6 + ph); wave = Math.max(0, wave - dt);
      if (path) { if (moving) dist += dt * sp; let u = dist / plen, dir = 1; if (o.loop) u %= 1; else { const c = u % 2; u = c > 1 ? 2 - c : c; dir = c > 1 ? -1 : 1; } const p = path.getPointAt(Math.min(.9999, u)), q = path.getTangentAt(Math.min(.9999, u)); g.position.copy(p); if (o.ground) g.position.y = o.ground(p.x, p.z); if (moving) g.rotation.y = Math.atan2(q.x * dir, q.z * dir); }
      if (wave > 0 && look) { const w = V(); g.parent.worldToLocal(w.copy(look)); const ta = Math.atan2(w.x - g.position.x, w.z - g.position.z); let d = (ta - g.rotation.y + PI) % (2 * PI); if (d < 0) d += 2 * PI; g.rotation.y += (d - PI) * Math.min(1, dt * 6); } else if (!path) { let d = home - g.rotation.y; g.rotation.y += d * Math.min(1, dt * 3); }
      const w = moving ? a * .55 : 0; if (J.lL) { J.lL.rotation.x = act === 'sit' ? -1.45 : w; J.lR.rotation.x = act === 'sit' ? -1.45 : -w; } hip.position.y = (act === 'sit' ? .48 : .86) + (moving ? Math.abs(s(t * 5.6 + ph)) * .025 : s(t * 1.6 + ph) * .004); J.aL.rotation.set(-w * .8, 0, -.09); J.aR.rotation.set(w * .8, 0, .09); hd.rotation.y = s(t * .5 + ph) * .28; hd.rotation.x = 0;
      if (wave > 0) { J.aR.rotation.set(0, 0, 2.55 + s(t * 9) * .32); return; }
      if (act === 'photo' || act === 'phone') { J.aL.rotation.set(-1.55, 0, .38); J.aR.rotation.set(-1.55, 0, -.38); hd.rotation.y = 0; } else if (act === 'point') { J.aR.rotation.set(-1.5 + s(t) * .06, 0, .2); } else if (act === 'pray') { J.aL.rotation.set(-1.2, 0, .5); J.aR.rotation.set(-1.2, 0, -.5); hd.rotation.x = .25 + s(t * .7) * .12; hip.rotation.x = Math.max(0, s(t * .7)) * .3; } else if (act === 'work') { J.aL.rotation.set(-1 + s(t * 3) * .25, 0, .2); J.aR.rotation.set(-1 - s(t * 3) * .25, 0, -.2); hip.rotation.x = .14; } else if (act === 'cheer') { J.aL.rotation.set(0, 0, -2.6 + s(t * 7) * .25); J.aR.rotation.set(0, 0, 2.6 - s(t * 7) * .25); hip.position.y += Math.abs(s(t * 5)) * .06; } else if (act === 'dance') { J.aL.rotation.set(-.9 + s(t * 2.2) * .5, 0, -.8); J.aR.rotation.set(-.9 - s(t * 2.2) * .5, 0, .8); g.rotation.y = home + s(t * 1.1) * 1.2; } else if (act === 'sit') { J.aL.rotation.x = J.aR.rotation.x = -.75; } } };
  return g;
}

/* ---------- 常用景物 ---------- */
export const P = {
  torii(b, x, y, z, ry, h = 5, m = 0xc93a22, o = {}) { const w = h * .92, r = h * .042; b.at(x, y, z, ry, () => { for (const s of [-1, 1]) { b.rod(m, r * 1.15, [s * w * .5, 0, 0], [s * w * .45, h * .92, 0], 14, r); b.cyl(o.base ?? 0x26282b, r * 1.5, r * 1.6, h * .07, s * w * .5, 0, 0, 14); } b.box(m, w * 1.02, h * .06, r * 1.3, 0, h * .66, 0); b.box(m, r * 1.6, h * .17, r * 1.2, 0, h * .72, 0); const seg = 14; for (let i = 0; i < seg; i++) { const f = k => { const t = k / seg * 2 - 1; return [t * w * .72, h * (.92 + .055 * t * t), 0]; }, A = f(i), B = f(i + 1), an = Math.atan2(B[1] - A[1], B[0] - A[0]); b.box(m, Math.hypot(B[0] - A[0], B[1] - A[1]) * 1.03, h * .055, r * 1.9, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - h * .02, 0, 0, 0, an); b.box(o.top ?? 0x26282b, Math.hypot(B[0] - A[0], B[1] - A[1]) * 1.05, h * .034, r * 2.5, (A[0] + B[0]) / 2 * 1.02, (A[1] + B[1]) / 2 + h * .034, 0, 0, 0, an); } if (o.rope) { b.tube(0xd9c48c, [[-w * .43, h * .63, .1], [0, h * .57, .16], [w * .43, h * .63, .1]], r * .5, 24); for (const k of [-.25, 0, .25]) b.box(0xffffff, .16, .42, .01, k * w, h * .5, .16); } }); },
  lantern(b, x, y, z, k = 1) { b.at(x, y, z, 0, () => { b.cyl('stone#b9b8b2', .32, .36, .16, 0, 0, 0, 6); b.cyl('stone#b9b8b2', .13, .16, .8, 0, .16, 0, 12); b.cyl('stone#b9b8b2', .3, .2, .14, 0, .96, 0, 6); b.box('glow#ffcf8a', .27, .26, .27, 0, 1.1, 0); for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box('stone#b9b8b2', .06, .26, .06, a * .15, 1.1, c * .15); b.cyl('stone#b9b8b2', .06, .42, .24, 0, 1.36, 0, 6); b.sph('stone#b9b8b2', .08, 0, 1.66, 0, [1, 1.3, 1]); }, 0, 0, k); },
  lamp(b, x, y, z, h = 4, c = 0x39434d) { b.cyl(c, .045, .07, h, x, y, z, 10); b.cyl(c, .12, .16, .18, x, y, z, 10); b.sph('glow#ffe2b0', .2, x, y + h + .12, z); b.cyl(c, .02, .24, .12, x, y + h + .25, z, 12); },
  bench(b, x, y, z, ry = 0, w = 1.7) { b.at(x, y, z, ry, () => { for (let i = 0; i < 3; i++) b.box('wood#a87a4e', w, .05, .13, 0, .42, -.15 + i * .15); for (let i = 0; i < 2; i++) b.box('wood#a87a4e', w, .11, .04, 0, .6 + i * .17, -.24, 0, -.12); for (const s of [-1, 1]) { b.box(0x33383d, .06, .44, .42, s * w * .4, 0, 0); b.box(0x33383d, .05, .5, .05, s * w * .4, .4, -.24, 0, -.12); } }); },
  fence(b, pts, h = 1, m = 'wood#8a6a48', st = 1.8) { for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / st)), y0 = A[2] || 0, y1 = B[2] || 0; for (let k = 0; k <= n; k++) { const t = k / n; b.cyl(m, .05, .06, h, A[0] + (B[0] - A[0]) * t, y0 + (y1 - y0) * t, A[1] + (B[1] - A[1]) * t, 7); } for (const q of [.5, .9]) b.rod(m, .035, [A[0], y0 + h * q, A[1]], [B[0], y1 + h * q, B[1]], 6); } },
  rock(b, x, y, z, s = 1, c = 'rock#8d8a84', seed = 1) { const r = rng(seed * 91 + (x * 13 | 0)), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, h = {}; for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2), f = h[k] ||= .74 + r() * .36; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .7, p.getZ(i) * f); } g.computeVertexNormals(); b.geo(c, g, x, y, z, r() * 6, 0, 0, s); },
  car(b, x, z, ry = 0, c = 0xe8eaec, y = 0) { b.at(x, y, z, ry, () => { b.ext(`gloss#${c.toString(16).padStart(6, '0')}`, [[-1.8, .3], [1.8, .3], [1.85, .75], [1.2, .9], [-1.75, .95]], 1.6); b.ext('dglass', [[-1.6, .9], [1.0, .88], [.4, 1.42], [-1.35, 1.45]], 1.42); b.box(`gloss#${c.toString(16).padStart(6, '0')}`, 1.7, .06, 1.44, -.46, 1.42, 0); for (const a of [-1.1, 1.15]) for (const s of [-1, 1]) { b.cyl(0x17181a, .31, .31, .2, a, .31, s * .72 - .1, 16, PI / 2); b.cyl(0xbfc4c8, .17, .17, .22, a, .31, s * .72 - .11, 12, PI / 2); } for (const s of [-1, 1]) { b.box('glow#fff3d0', .05, .13, .3, 1.83, .6, s * .55); b.box('glow#ff3b2a', .05, .13, .28, -1.8, .68, s * .58); } }); },
  bus(b, c = '#c5382c', o = {}) { b.ext(`gloss${c}`, [[-4.4, .35], [4.4, .35], [4.5, 1.1], [4.32, 2.95], [4.1, 3.05], [-4.3, 3.05], [-4.45, 2.9]], 2.3); b.box(`gloss#f3ead2`, 8.86, .5, 2.33, 0, 1.0, 0); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box('dglass', 1.12, .95, .03, -3.55 + i * 1.32, 1.68, s * 1.16); b.box('dglass', .04, 1.3, 2.0, 4.43, 1.45, 0, 0, 0, .09); b.box('dglass', .04, .9, 1.9, -4.44, 1.7, 0); for (const a of [-2.7, 2.7]) for (const s of [-1, 1]) { b.cyl(0x17181a, .5, .5, .28, a, .5, s * 1.03 - .14, 20, PI / 2); b.cyl(0xc4c8cb, .28, .28, .3, a, .5, s * 1.03 - .15, 14, PI / 2); } for (const s of [-1, 1]) { b.cyl('glow#fff3d0', .16, .16, .06, 4.47, .85, s * .8, 14, 0, -PI / 2); b.box('glow#ff3b2a', .05, .3, .14, -4.45, .9, s * .95); } b.box(0x2b2f33, 2, .22, 1.4, -1.5, 3.05, 0); }
};
/* 富士急行線電車：len 公尺，朝 +x */
export function trainCar(o = {}) {
  const L = o.len || 18, c = o.body || '#f4f6f7', st = o.stripe || '#2f6db4', g = part(b => {
    const pr = [[-1.38, .95], [-1.42, 1.5], [-1.4, 2.7], [-1.15, 3.35], [-.6, 3.6], [.6, 3.6], [1.15, 3.35], [1.4, 2.7], [1.42, 1.5], [1.38, .95]]; b.ext(`gloss${c}`, pr, L - (o.nose ? 3 : .4), o.nose ? -1.5 : 0, 0, 0, PI / 2);
    if (o.nose) { const n = 9, Pp = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n, k = 1 - t * t * .42, hh = 1 - t * t * .52; for (const [z, y] of pr) Pp.push(L / 2 - 3 + t * 2.9, .95 + (y - .95) * hh, z * k); } const w = pr.length; for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const a = i * w + j, d = i * w + (j + 1) % w; I.push(a, a + w, d, d, a + w, d + w); } const e = Pp.length / 3; Pp.push(L / 2 + .05, 1.5, 0); for (let j = 0; j < w; j++) I.push(n * w + j, e, n * w + (j + 1) % w); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); q.setIndex(I); q.computeVertexNormals(); b.geo(`gloss${c}`, q); b.geo('dglass', new THREE.SphereGeometry(1, 20, 12, 0, 7, 0, PI / 2), L / 2 - 1.95, 2.3, 0, 0, 0, -.32, [1.35, 1.0, 1.12]); for (const s of [-1, 1]) b.sph('glow#fff6da', .16, L / 2 - .22, 1.35, s * .6, [.5, .7, 1.3]); }
    for (const s of [-1, 1]) { b.box(`gloss${st}`, L - (o.nose ? 3 : .5), .34, .03, o.nose ? -1.5 : 0, 1.25, s * 1.42); const n = Math.floor((L - 5) / 1.9); for (let i = 0; i < n; i++) b.box('dglass', 1.45, .95, .03, -L / 2 + 2.9 + i * 1.9, 1.85, s * 1.425); for (const x of [-L / 2 + 1.3, L / 2 - (o.nose ? 4 : 1.3)]) { b.box(0xcdd4d9, 1.1, 2.0, .04, x, 1.0, s * 1.425); b.box('dglass', .7, .85, .05, x, 1.95, s * 1.43); } }
    b.box(0x3b4045, L - 1, .5, 2.2, 0, .5, 0); for (const x of [-L * .33, L * .33]) for (const dx of [-1, 1]) { for (const s of [-1, 1]) b.cyl(0x4d5358, .42, .42, .13, x + dx, .42, s * .72 - .06, 18, PI / 2); b.box(0x2a2d30, .3, .25, 1.8, x + dx, .35, 0); } b.box(0x9aa1a6, 3, .35, 1.5, -L * .15, 3.55, 0); if (o.panto) { b.rod(0x3a3f43, .035, [-L * .3, 3.6, -.5], [-L * .3 + 1, 4.3, 0]); b.rod(0x3a3f43, .035, [-L * .3, 3.6, .5], [-L * .3 + 1, 4.3, 0]); b.rod(0x3a3f43, .03, [-L * .3 + 1, 4.3, 0], [-L * .3, 5.0, 0]); b.box(0x555b60, .1, .06, 1.5, -L * .3, 5, 0); }
  }); return g;
}
export { V, THREE, sway, cv, tex };
