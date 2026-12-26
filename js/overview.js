// 全景：路線帶、行駛中的巴士、列車、遊覽船、纜車與景點標竿
import * as THREE from 'three';
import { part, P } from './kit.js';
import { SPOTS } from './spots.js';
export const LINES = {
  red: { name: '紅線（河口湖）', c: '#d8432b' }, green: { name: '綠線（西湖）', c: '#3f9b57' }, oshino: { name: '忍野線', c: '#7d6bb0' },
  subaru: { name: '五合目線', c: '#e08a2c' }, arakura: { name: '往新倉山', c: '#2a93a8' }, train: { name: '富士急行線', c: '#14304a' }
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Overview {
  constructor(world) {
    this.w = world; const g = this.g = new THREE.Group(); world.overlay = g; world.scene.add(g); this.mov = []; this.lines = {};
    const H = (x, z) => Math.max(world.heightAt(x, z), world.level), L = { ...world.geo.routes };
    // 列車兩段接成一線
    const T = world.geo.train; L.train = T.flat().filter(p => p[0] < 9500);
    for (const k in L) {
      const p = this.#even(L[k], 90), c = new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, H(x, z) + 34, z)), false, 'centripetal'); c.arcLengthDivisions = 600;
      const m = new THREE.Mesh(new THREE.TubeGeometry(c, Math.min(900, p.length * 3), k === 'train' ? 20 : 17, 5), new THREE.MeshBasicMaterial({ color: LINES[k].c, toneMapped: true })); g.add(m); this.lines[k] = { mesh: m, curve: c, len: c.getLength() };
    }
    const K = 34, bus = c => part(b => P.bus(b, c)), add = (o, line, n, v, s = K) => { for (let i = 0; i < n; i++) { const m = i ? o.clone() : o; m.scale.setScalar(s); m.rotation.order = 'YXZ'; g.add(m); this.mov.push({ m, l: this.lines[line], u: (i + .5) / n * 2, v }); } };
    add(bus('#c5382c'), 'red', 3, 130); add(bus('#2f8a4c'), 'green', 3, 150); add(bus('#6d5aa6'), 'oshino', 2, 150); add(bus('#d9822b'), 'subaru', 3, 170);
    add(part(b => { for (let i = -1; i < 2; i++) { b.box('gloss#a5332b', 9, 2.5, 2.8, i * 9.6, .5, 0); b.box('dglass', 9.05, .9, 2.84, i * 9.6, 1.6, 0); b.box('gloss#e9dfc8', 9, .35, 2.6, i * 9.6, 3, 0); } }), 'train', 2, 210, 28);
    // 遊覽船
    const ship = this.ship = part(b => { b.ext('wood#6b3f26', [[-10, 2.6], [-8, 0], [7, 0], [11, 3.2]], 6); b.box('wood#a3322a', 13, 2, 5, -1, 2.8, 0); b.roof('tile#30363c', 'kiri', 8, 6, 2.2, -1, 4.8, 0); b.cyl(0x3a2a1e, .15, .15, 6, 6, 3, 0); b.box(0xf4f1e6, .1, 3.4, 3.4, 6, 5.4, 0); }); ship.scale.setScalar(20); g.add(ship);
    this.sea = new THREE.CatmullRomCurve3([[1380, 560], [950, 250], [350, 150], [-500, -250], [-1100, -600], [-400, -900], [350, -950], [900, -500], [1200, 60]].map(p => V(p[0], world.level + 2, p[1])), true); this.wake = this.#wake(); g.add(this.wake);
    // 纜車
    const a = world.geo.aerial[0].p, A = V(a[0][0], H(...a[0]) + 40, a[0][1]), B = V(a.at(-1)[0], H(...a.at(-1)) + 60, a.at(-1)[1]); this.cab = [A, B]; const cg = new THREE.TubeGeometry(new THREE.LineCurve3(A, B), 1, 7, 5); g.add(new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#30363c' })));
    this.cars = ['#d8432b', '#e6b73c'].map(c => { const m = part(b => { b.box(`gloss${c}`, 5, 4, 4, 0, -5.4, 0); b.box('dglass', 5.1, 1.6, 4.1, 0, -4, 0); b.rod(0x333333, .3, [0, -1.4, 0], [0, 0, 0]); }); m.scale.setScalar(19); g.add(m); return m; });
    // 景點標竿
    const pin = new THREE.CylinderGeometry(9, 9, 1, 8), pm = new THREE.MeshBasicMaterial({ color: '#ffffff' }); this.tops = SPOTS.map(s => { const y = H(...s.pos), h = s.id === 'fifth' ? 420 : 330, m = new THREE.Mesh(pin, pm); m.scale.y = h; m.position.set(s.pos[0], y + h / 2, s.pos[1]); g.add(m); return V(s.pos[0], y + h, s.pos[1]); });
  }
  #even(p, d) { const o = [p[0]]; let c = 0; for (let i = 1; i < p.length; i++) { const s = Math.hypot(p[i][0] - o.at(-1)[0], p[i][1] - o.at(-1)[1]); if (s >= d) { const n = Math.ceil(s / 160), a = o.at(-1); for (let k = 1; k <= n; k++) o.push([a[0] + (p[i][0] - a[0]) * k / n, a[1] + (p[i][1] - a[1]) * k / n]); } } o.push(p.at(-1)); return o; }
  #wake() { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.translate(-.5, 0, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float w=abs(v.y-.5)*2.,t=1.-v.x;float a=smoothstep(.16,.0,abs(w-t*.95-.05))*(1.-t)*.7;gl_FragColor=vec4(vec3(.95,.98,1.),a);}' })); m.scale.set(620, 1, 330); return m; }
  setLine(k) { for (const n in this.lines) this.lines[n].mesh.visible = !k || n === k; }
  update(t, dt) {
    if (!this.g.visible) return;
    for (const o of this.mov) { o.u = (o.u + dt * o.v / o.l.len) % 2; const f = o.u < 1, u = f ? o.u : 2 - o.u, p = o.l.curve.getPointAt(Math.min(u, .9999)), d = o.l.curve.getTangentAt(Math.min(u, .9999)); if (!f) d.negate(); o.m.position.copy(p); o.m.position.y += 6; o.m.rotation.set(0, Math.atan2(-d.z, d.x), Math.asin(Math.max(-1, Math.min(1, d.y))) * .8); }
    const u = t * .008 % 1, p = this.sea.getPointAt(u), d = this.sea.getTangentAt(u); this.ship.position.copy(p); this.ship.rotation.set(Math.sin(t * .8) * .02, Math.atan2(-d.z, d.x), 0); this.wake.position.set(p.x, p.y + 4, p.z); this.wake.rotation.y = this.ship.rotation.y;
    const k = .5 - .5 * Math.cos(t * .22), y = Math.atan2(-(this.cab[1].z - this.cab[0].z), this.cab[1].x - this.cab[0].x); this.cars.forEach((c, i) => { c.position.lerpVectors(this.cab[0], this.cab[1], i ? 1 - k : k); c.rotation.y = y; c.position.z += i ? 45 : -45; });
  }
}
