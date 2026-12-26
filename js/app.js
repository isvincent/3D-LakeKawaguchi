import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { World, SEASONS, WEATHERS, FUJI } from './world.js';
import { G, nightMats } from './kit.js';
import { Stage } from './stage.js';
import { Overview } from './overview.js';
import { Speech } from './speech.js';
import { Audio } from './audio.js';
import { SPOTS, OVERVIEW } from './spots.js';
import { UI } from './ui.js';
import * as A from './scenes/a.js';
import * as B from './scenes/b.js';
import * as C from './scenes/c.js';
import * as D from './scenes/d.js';

const FN = { ...A, ...B, ...C, ...D }, gsap = window.gsap, V = (x, y, z) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s), qs = new URLSearchParams(location.search);
const LS = (k, d) => { try { return JSON.parse(localStorage.getItem('kw-' + k)) ?? d; } catch { return d; } }, SV = (k, v) => localStorage.setItem('kw-' + k, JSON.stringify(v));
/* 內建顯示晶片預設用中畫質 */
const slow = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /intel|uhd|iris|mali|adreno|swiftshader|basic render/i.test(n) && !/arc/i.test(n); } catch { return true; } })();
const touch = matchMedia('(pointer:coarse)').matches;
const FXAA = { uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px;varying vec2 v;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 M=texture2D(tDiffuse,v).rgb;float m=L(M),a=L(texture2D(tDiffuse,v+px*vec2(-1,-1)).rgb),b=L(texture2D(tDiffuse,v+px*vec2(1,-1)).rgb),c=L(texture2D(tDiffuse,v+px*vec2(-1,1)).rgb),d=L(texture2D(tDiffuse,v+px).rgb),lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));
if(hi-lo<max(.04,hi*.1)){gl_FragColor=vec4(M,1.);return;}vec2 D=vec2(-((a+b)-(c+d)),(a+c)-(b+d));D=clamp(D/(min(abs(D.x),abs(D.y))+max((a+b+c+d)*.03125,.0078)),-8.,8.)*px;
vec3 A=.5*(texture2D(tDiffuse,v+D*-.1667).rgb+texture2D(tDiffuse,v+D*.1667).rgb),B=A*.5+.25*(texture2D(tDiffuse,v-D*.5).rgb+texture2D(tDiffuse,v+D*.5).rgb);float l=L(B);gl_FragColor=vec4(l<lo||l>hi?A:B,1.);}` };
class App {
  constructor() {
    this.q = +(qs.get('q') ?? LS('q', touch || slow ? 1 : 2)); G.q = this.q; this.reduce = LS('reduce', matchMedia('(prefers-reduced-motion:reduce)').matches);
    this.cv = $('#gl'); const r = this.r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: false, powerPreference: 'high-performance' });
    r.autoClear = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = this.q > 0; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false; r.shadowMap.autoUpdate = false;
    this.cam = new THREE.PerspectiveCamera(45, 1, 20, 60000); this.ctl = new OrbitControls(this.cam, this.cv); Object.assign(this.ctl, { enableDamping: true, dampingFactor: .07, rotateSpeed: .55, zoomSpeed: .8, zoomToCursor: false });
    this.org = V(0, 0, 0); this.world = new World(r, this.q); this.audio = new Audio(); this.sp = new Speech(); this.stage = null; this.current = null; this.stop = 0; this.playing = false; this.route = null; this.t = 0; this.hour = 9; this.look = { y: 0, p: 0 }; this.keys = {}; this.joy = V(0, 0, 0); this.stamps = LS('stamps', []); this.err = [];
    this.ui = new UI(this);
  }
  async init() {
    await Promise.all([this.world.load(p => this.ui.load(p * .8)), document.fonts?.load('800 20px KwTitle', '河口湖').catch(() => { })]);
    this.world.onenv = () => this.sync(); this.over = new Overview(this.world); this.composer();
    this.precip(); this.resize(); addEventListener('resize', () => this.resize()); this.setEnv({ hour: 9, season: 'autumn', weather: 'clear' }); this.home(true); this.input(); this.ui.ready(); this.ck = performance.now(); this.r.setAnimationLoop(() => this.frame());
    const h = location.hash.slice(1); if (SPOTS.some(s => s.id === h)) { this.ui.hideIntro(); this.go(h, 0); }
  }
  /* ---------- 渲染 ---------- */
  composer() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: [0, 0, 4][this.q] }), c = this.cp = new EffectComposer(this.r, rt), self = this;
    class Two extends Pass { constructor() { super(); this.needsSwap = false; } render(r, w, rd) { r.setRenderTarget(rd); self.draw(); } } c.addPass(new Two()); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .1, .5, 1); this.bloom.enabled = this.q > 0; c.addPass(this.bloom); c.addPass(new OutputPass()); if (this.q < 2) { this.fxaa = new ShaderPass(FXAA); c.addPass(this.fxaa); }
  }
  draw() { const r = this.r, w = this.world; r.clear(); if (!this.stage?.spot.indoor) r.render(w.scene, w.cam); if (this.stage) { r.clearDepth(); r.render(this.stage.root, this.cam); } }
  render() {
    const w = this.world, s = this.stage; this.r.info.reset(); this.cam.updateMatrixWorld(); w.sync(this.cam, this.org, s ? 5 : Math.max(5, Math.min(200, (this.cam.position.y - 900) * .15))); this.fn = (this.fn || 0) + 1; w.reflect(!s ? this.fn % (3 - this.q) === 0 || !w.u.uReflOn.value : (s.lake || s.reflectLocal) && s.sd(this.cam.position.x, this.cam.position.z) < 70, s?.root, this.org, !s); if (this.fn % 3 === 0 || this.shadowNow) { this.r.shadowMap.needsUpdate = true; this.shadowNow = false; } if (this.cp) this.cp.render(); else { this.r.setRenderTarget(null); this.draw(); }
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = this.dpr = Math.min(devicePixelRatio, [1, 1.5, 2][this.q]) * (this.scale || 1); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cp?.setPixelRatio(d); this.cp?.setSize(w, h); this.fxaa?.uniforms.px.value.set(1 / (w * d), 1 / (h * d)); this.cam.aspect = w / h; this.cam.fov = this.fov(); this.shift(); this.world.resize(w, h, d); this.ui.resize?.();
  }
  fov() { const a = innerWidth / innerHeight; return a < 1 ? Math.min(66, 48 + (1 - a) * 34) : 45; }
  /* 說明面板佔去的畫面不算進構圖 */
  shift() { if (!this.ui) return; const [l, b] = this.ui.inset(), w = innerWidth, h = innerHeight; if (this.mode || (!l && !b)) this.cam.clearViewOffset(); else this.cam.setViewOffset(w, h, l / 2, b / 2, w, h); this.cam.updateProjectionMatrix(); const c = this.world.cam; if (this.cam.view?.enabled) c.view = { ...this.cam.view }; else c.view = null; }
  precip() {
    const n = this.q > 0 ? 5200 : 1800, p = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); k[i * 2 + 1] = 1; }
    const mk = (pts, rain) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(rain ? p : p.filter((_, i) => i % 6 < 3), 3)); if (rain) g.setAttribute('k', new THREE.BufferAttribute(k, 1)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.world.u.uTime, c: { value: V(0, 0, 0) }, s: { value: 34 }, n: this.world.u.uNight }, vertexShader: `${rain ? 'attribute float k;' : ''}uniform float t,s;uniform vec3 c;varying float a;void main(){vec3 q=position;${rain ? 'q.y-=t*.62;' : 'q.y-=t*(.035+.02*fract(q.x*37.));q.x+=sin(t*.5+q.z*40.)*.02;'}q.xz+=t*.01;q=(fract(q-c/s)-.5)*s+c;${rain ? 'q.y+=k*.55;q.x+=k*.05;' : ''}vec4 v=viewMatrix*vec4(q,1.);a=smoothstep(s*.5,s*.3,-v.z)*smoothstep(.3,1.5,-v.z);gl_Position=projectionMatrix*v;${rain ? '' : 'gl_PointSize=clamp(46./-v.z,1.5,14.);'}}`, fragmentShader: `uniform float n;varying float a;void main(){${rain ? 'gl_FragColor=vec4(vec3(.72,.8,.88)*mix(1.,.4,n),a*.34);' : 'float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.)*mix(1.,.55,n),a*smoothstep(.5,.2,d)*.9);'}}` }); const o = rain ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; return o; };
    this.rain = mk(0, true); this.snow = mk(0, false);
  }
  setEnv(o) { this.world.setEnv(o); this.hour = this.world.env.hour; this.ui.env(); }
  setHour(h) { gsap.killTweensOf(this.hv ||= {}); this.hv.h = this.hour; if (this.reduce) return this.setEnv({ hour: h }); gsap.to(this.hv, { h, duration: 2, onUpdate: () => { if (Math.abs(this.hv.h - this.hour) > .12) this.setEnv({ hour: this.hv.h }); }, onComplete: () => this.setEnv({ hour: h }) }); }
  sync() { const w = this.world, e = w.env, n = w.light.night; G.night.value = n; G.season = e.season; G.snow.value = e.weather === 'snow' ? 1 : 0; G.wind.value = { clear: 1, cap: 1.4, cloudy: 1.2, rain: 1.8, snow: 1.3 }[e.weather]; nightMats(n); this.stage?.applyEnv(); this.shadowNow = true; if (this.bloom) { this.bloom.strength = .1 + n * .34; this.bloom.threshold = 1.25 - n * .4; this.bloom.enabled = this.q > 1 || this.q > 0 && n > .1; } for (const [o, k] of [[this.rain, 'rain'], [this.snow, 'snow']]) if (o) { if (e.weather === k && this.stage && !this.stage.spot.indoor) this.stage.root.add(o); else o.removeFromParent(); } }
  frame() {
    const now = performance.now(), dt = Math.min(.05, (now - this.ck) / 1000), rd = now - this.ck; this.ck = now; this.t += dt; const t = this.t, s = this.stage; this.world.u.uTime.value = t; G.time.value = t;
    try {
      if (s) s.update(t, dt, this.mode === 'walk' || this.mode === 'ride' ? this.cam.position : this.ctl.target); else this.over.update(t, dt);
      if (this.mode === 'ride') this.rideTick(dt); else if (this.mode === 'walk') this.walkTick(dt); else if (this.fly) this.cam.lookAt(this.ctl.target); else { if (this.playing && !this.reduce && !this.drag && now - (this.touched || 0) > 6000 && !s?.path) this.drift(dt); this.ctl.update(); this.bound(); }
      const c = this.mode ? this.cam.position : this.cam.position; for (const o of [this.rain, this.snow]) o.material.uniforms.c.value.copy(c);
      this.render(); this.ui.frame(t, dt);
    } catch (e) { if (this.err.length < 5) { this.err.push(String(e.stack || e)); console.error(e); } }
    // 自動降低解析度維持流暢
    if (!document.hidden && rd < 400 && t > 4 && !this.fly && !qs.has('fix')) { this.ms = (this.ms || 16) * .97 + rd * .03; this.fc = (this.fc || 0) + 1; if (this.fc > 70) { this.fc = 0; const k = this.scale || 1; if (this.ms > 34 && k > .55) { this.scale = Math.max(.55, k * Math.max(.72, Math.min(.9, 26 / this.ms))); this.resize(); } else if (this.ms < 15 && k < 1 && !this.dn) { this.scale = Math.min(1, k * 1.12); this.dn = this.ms > 15; this.resize(); } } }
  }
  drift(dt) { const p = this.cam.position, c = this.ctl.target, a = dt * .018 * (this.stop % 2 ? -1 : 1), x = p.x - c.x, z = p.z - c.z; p.x = c.x + x * Math.cos(a) - z * Math.sin(a); p.z = c.z + x * Math.sin(a) + z * Math.cos(a); }
  bound() {
    const p = this.cam.position, c = this.ctl.target, s = this.stage; if (!s) { const k = V(c.x, c.y, c.z); c.x = THREE.MathUtils.clamp(c.x, -9500, 8000); c.z = THREE.MathUtils.clamp(c.z, -3500, 14500); c.y = THREE.MathUtils.clamp(c.y, 800, 2600); p.add(c).sub(k); p.y = Math.max(p.y, this.world.heightAt(p.x, p.z) + 160); return; }
    if (s.path) { const q = this.near(c), d = V().subVectors(p, c); c.lerp(V(q.p.x, Math.min(Math.max(c.y, q.p.y + .6), q.p.y + 2.2), q.p.z), .2); const e = this.near(p); p.y = Math.min(Math.max(p.y, e.p.y + .4), e.p.y + 2.3); const o = Math.hypot(p.x - e.p.x, p.z - e.p.z); if (o > 1.1) { p.x = e.p.x + (p.x - e.p.x) * 1.1 / o; p.z = e.p.z + (p.z - e.p.z) * 1.1 / o; } if (d.lengthSq() < .3) p.addScaledVector(d, .1); return; }
    const m = s.R * .9, r = Math.hypot(c.x, c.z); if (r > m) { const k = m / r, dx = c.x * (k - 1), dz = c.z * (k - 1); c.x += dx; c.z += dz; p.x += dx; p.z += dz; } const h = Math.max(s.hy(p.x, p.z), s.lake ? s.wy : -1e9) + .5; if (p.y < h) p.y = h; const g = s.hy(c.x, c.z) + .1; if (c.y < g) c.y = g;
  }
  near(p) { const f = this.stage.path; let b = 0, d = 1e9; for (let i = 0; i <= 120; i++) { const q = f(i / 120), e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + (q.y - p.y) ** 2 * .3; if (e < d) { d = e; b = i / 120; } } return { u: b, p: f(b), d: Math.sqrt(d) }; }
  /* ---------- 鏡頭 ---------- */
  camTo(p, l, dur = 2.4) {
    this.tw?.kill(); const c = this.cam, o = this.ctl; this.lastCam = { p: p.clone(), l: l.clone() }; if (this.reduce || !dur) { c.position.copy(p); o.target.copy(l); this.fly = false; o.update(); return Promise.resolve(); }
    this.fly = true; const a = c.position.clone(), b = o.target.clone(), k = { t: 0 }, d = a.distanceTo(p), s = this.stage, path = s?.path && [this.near(a).u, this.near(p).u], arc = s ? Math.min(9, d * .09) : Math.min(1400, d * .12);
    return new Promise(res => { this.tw = gsap.to(k, { t: 1, duration: path ? Math.max(1.5, Math.abs(path[1] - path[0]) * 16) : dur, ease: 'power2.inOut', onUpdate: () => { const t = k.t, w = Math.sin(t * Math.PI); if (path) { const q = s.path(path[0] + (path[1] - path[0]) * t), f = Math.min(1, w * 3), h = s.path(Math.min(1, Math.max(0, path[0] + (path[1] - path[0]) * t + Math.sign(path[1] - path[0] || 1) * .05))); c.position.lerpVectors(a, p, t).lerp(V(q.x, q.y + 1.7, q.z), f); o.target.lerpVectors(b, l, t).lerp(V(h.x, h.y + 1.4, h.z), f); return; } c.position.lerpVectors(a, p, t); c.position.y += w * arc; o.target.lerpVectors(b, l, t); if (s) c.position.y = Math.max(c.position.y, s.hy(c.position.x, c.position.z) + 1); else c.position.y = Math.max(c.position.y, this.world.heightAt(c.position.x, c.position.z) + 150); }, onComplete: () => { this.fly = false; o.update(); res(); }, onInterrupt: () => { this.fly = false; res(); } }); });
  }
  homeCam() { const n = innerWidth < 760; return n ? [V(300, 4900, -7600), V(200, 1250, 2600)] : [V(-300, 3500, -6300), V(150, 1150, 1800)]; }
  async home(cut) {
    if (this.busy) return; this.exit(); this.halt(); const [p, l] = this.homeCam(); if (this.stage) { this.busy = true; await this.fade(1); this.leave(); this.lim(); this.cam.position.copy(p).add(V(0, 500, -600)); this.ctl.target.copy(l); this.current = null; this.busy = false; this.ui.spot(null); this.fade(0); } else { this.lim(); this.ui.spot(null); }
    this.audio.amb(''); history.replaceState(null, '', location.pathname + location.search); await this.camTo(p, l, cut ? 0 : 2);
  }
  lim() { const s = this.stage, o = this.ctl; if (s) { o.minDistance = s.path ? .5 : 1.5; o.maxDistance = s.maxD || s.R * 1.05; o.maxPolarAngle = Math.PI * .54; this.cam.near = .12; this.cam.far = 3000; } else { o.minDistance = 900; o.maxDistance = 14000; o.maxPolarAngle = Math.PI * .485; this.cam.near = 20; this.cam.far = 60000; } this.cam.updateProjectionMatrix(); }
  leave() { if (!this.stage) return; this.rain.removeFromParent(); this.snow.removeFromParent(); this.stage.dispose(); this.stage = null; this.world.pad(null); this.org.set(0, 0, 0); this.over.g.visible = true; this.ui.clear(); }
  fade(v) { const f = $('#fade'); f.classList.toggle('on', !!v); return new Promise(r => setTimeout(r, this.reduce ? 60 : 420)); }
  async go(id, stop = 0, o = {}) {
    const s = SPOTS.find(x => x.id === id); if (!s || this.busy) return false; this.exit(); if (!o.keep) this.halt(); this.stop = stop;
    if (this.current !== id) {
      this.busy = true; if (!this.stage && !this.reduce) { const h = this.world.heightAt(...s.pos); this.camTo(V(s.pos[0] - 250, h + 900, s.pos[1] - 1300), V(s.pos[0], h + 60, s.pos[1]), 1.7); await new Promise(r => setTimeout(r, 1250)); }
      $('#fade').textContent = s.name; await this.fade(1); this.tw?.kill(); this.fly = false; await new Promise(r => setTimeout(r, 30)); this.leave();
      try { this.setEnv({ season: s.season, hour: s.hour, weather: 'clear' }); const g = new Stage(this.world, s, this); FN[id](g); g.finish(); this.stage = g; this.shadowNow = true; this.org.copy(g.org); this.world.pad(g.pad); this.over.g.visible = false; this.current = id; this.sync(); if (g.physics) import('../vendor/rapier.mjs').then(async R => { await R.init(); if (this.stage === g) await g.physics(R); }).catch(e => console.warn('物理引擎未載入', e)); }
      catch (e) { console.error(e); this.err.push(String(e.stack || e)); this.leave(); this.current = null; this.busy = false; this.lim(); this.fade(0); this.toast('這個景點暫時無法載入'); return false; }
      this.lim(); const c = this.stage.cams[stop]; this.cam.position.set(c[0] * 1.12, c[1] + 3, c[2] * 1.12); this.ctl.target.set(c[3], c[4], c[5]); if (this.stage.path) this.cam.position.set(c[0], c[1], c[2]); this.busy = false; this.ui.spot(s); this.audio.amb(id); this.autoT = this.t; if (!qs.has('nohash')) history.replaceState(null, '', location.pathname + location.search + '#' + id); this.r.compile(this.stage.root, this.cam); this.fade(0);
    }
    this.ui.stop(stop); this.stage.onstop?.(stop); const c = this.stage.cams[stop]; await this.camTo(V(c[0], c[1], c[2]), V(c[3], c[4], c[5])); return true;
  }
  /* ---------- 導覽 ---------- */
  ids() { return this.route || SPOTS.map(s => s.id); }
  halt() { this.playing = false; this.run = (this.run || 0) + 1; this.sp.stop(); this.audio.duck(false); this.ui.play(false); this.ui.cap(null); }
  toggle() { if (this.playing) this.halt(); else this.play(); }
  async play(o = {}) {
    this.halt(); const run = this.run; this.playing = true; this.ui.play(true); this.audio.start(); this.audio.duck(true); const alive = () => this.run === run && this.playing; const L = this.ids();
    if (o.reset) { if (this.stage) { await this.home(); if (this.run !== run + 1) return; this.playing = true; this.ui.play(true); return this.play({ intro: true }); } }
    let i = this.current ? Math.max(0, L.indexOf(this.current)) : 0, k = this.current ? this.stop : 0; if (!this.current) { await this.narr('河口湖全景', OVERVIEW, run); if (!alive()) return; }
    for (; i < L.length; i++, k = 0) for (; k < 5; k++) { const s = SPOTS.find(x => x.id === L[i]), first = this.current !== s.id, p = this.go(s.id, k, { keep: true }); if (first) await p; if (!alive()) return; await this.narr(s.stops[k][0], s.stops[k][1], run, `${s.name}　${k + 1}／5`); if (!alive()) return; this.seen(s.id); await new Promise(r => setTimeout(r, 700)); if (!alive()) return; }
    this.halt(); this.toast(this.route ? '這條行程走完了' : '十六個景點都走完了'); this.home();
  }
  async narr(t, x, run, sub = '') { await this.sp.say(x, { onpart: (p, i, n) => { if (this.run === run) this.ui.cap(t, p, (i + 1) / n, sub); } }); }
  async step(d) {
    if (this.busy) return; const L = this.ids(), was = this.playing; if (!this.current) { if (d > 0) { if (was) { this.halt(); await this.go(L[0], 0); this.play(); } else { await this.go(L[0], 0); this.read(); } } return; }
    let i = Math.max(0, L.indexOf(this.current)), k = this.stop + d; if (k > 4) { i++; k = 0; } if (k < 0) { i--; k = 4; } if (i < 0) return this.home(); if (i >= L.length) return this.home(); this.halt(); const ok = this.go(L[i], k); if (was) { await ok; this.play(); } else { if (L[i] !== this.current) await ok; this.read(); }
  }
  /* 手動模式：只念目前這一段 */
  async read() { const s = SPOTS.find(x => x.id === this.current); if (!s) return; this.sp.stop(); const run = this.run = (this.run || 0) + 1; this.audio.duck(true); await this.narr(s.stops[this.stop][0], s.stops[this.stop][1], run, `${s.name}　${this.stop + 1}／5`); if (this.run === run) { this.audio.duck(false); this.seen(s.id); setTimeout(() => { if (this.run === run && !this.playing) this.ui.cap(null); }, 2500); } }
  seen(id) { const L = LS('seen', []); if (!L.includes(id)) { L.push(id); SV('seen', L); } this.ui.seen(L); }
  /* ---------- 乘坐與步行 ---------- */
  rideOn(i) { const r = this.stage?.rides[i]; if (!r) return; this.exit(); this.halt(); this.tw?.kill(); this.fly = false; this.mode = 'ride'; this.rd = r; this.look = { y: 0, p: 0 }; this.ctl.enabled = false; this.audio.start(); r.start?.(); this.shift(); this.ui.ride(r); }
  rideTick(dt) { const o = this.rd.get(), c = this.cam; c.position.copy(o.p); if (o.up) c.up.copy(o.up); else c.up.set(0, 1, 0); c.lookAt(o.l); c.up.set(0, 1, 0); if (!this.drag) { this.look.y *= 1 - dt * .4; this.look.p *= 1 - dt * .4; } c.rotateY(this.look.y); c.rotateX(this.look.p); this.ui.gauges(o.g); }
  walkOn() {
    if (this.mode === 'walk') return this.exit(); if (!this.stage) { this.toast('先選一個景點，再開始步行'); return; } this.exit(); this.halt(); this.tw?.kill(); this.fly = false; const s = this.stage, c = s.cams[this.stop], o = s.path ? this.near(this.cam.position).p : null; let p = o ? V(o.x, 0, o.z) : V(c[3], 0, c[5]).lerp(V(c[0], 0, c[2]), .6); if (!o) { let n = 0; while ((!this.free(p.x, p.z) || Math.hypot(p.x, p.z) > s.R * .8) && n++ < 400) { const a = n * 2.4, d = n * .22; p.x = c[3] + Math.cos(a) * d; p.z = c[5] + Math.sin(a) * d; } } this.mode = 'walk'; this.ctl.enabled = false; this.shift(); const l = V(c[3] - p.x, 0, c[5] - p.z); this.look = { y: Math.atan2(-l.x, -l.z), p: .02 }; this.cam.position.set(p.x, this.floor(p.x, p.z) + 1.62, p.z); this.ui.walk(true);
  }
  floor(x, z) { const s = this.stage, d = s.deck; if (s.path) return this.near(V(x, this.cam.position.y - 1.6, z)).p.y; const dk = d && x > d[0] && x < d[2] && z > d[1] && z < d[3]; return dk ? d[4] : s.hy(x, z); }
  free(x, z) { const s = this.stage; if (s.path) return this.near(V(x, this.cam.position.y - 1.6, z)).d < 1.5; if (Math.hypot(x, z) > s.R * .84 || s.hit(x, z) || s.hy(x, z) < (s.low ?? -99)) return false; const d = s.deck; if (d && x > d[0] && x < d[2] && z > d[1] && z < d[3]) return true; return !s.lake || s.sd(x, z) > 1; }
  walkTick(dt) {
    const k = this.keys, c = this.cam, f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - this.joy.y, r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.joy.x, sp = (k.ShiftLeft || k.ShiftRight ? 7 : 3.4) * dt, y = this.look.y, l = Math.max(1, Math.hypot(f, r)), dx = (-Math.sin(y) * f + Math.cos(y) * r) / l * sp, dz = (-Math.cos(y) * f - Math.sin(y) * r) / l * sp, p = c.position;
    if (f || r) { if (this.free(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; } else if (this.free(p.x + dx, p.z)) p.x += dx; else if (this.free(p.x, p.z + dz)) p.z += dz; this.bob = (this.bob || 0) + sp; } p.y += (this.floor(p.x, p.z) + 1.62 + (this.reduce ? 0 : Math.sin((this.bob || 0) * 3.4) * .025) - p.y) * Math.min(1, dt * 10); c.rotation.set(this.look.p, y, 0, 'YXZ');
  }
  exit() { if (!this.mode) return; const m = this.mode; this.mode = null; this.rd = null; this.ctl.enabled = true; this.cam.up.set(0, 1, 0); const d = V(); this.cam.getWorldDirection(d); this.ctl.target.copy(this.cam.position).addScaledVector(d, this.stage?.path ? 2 : 9); this.ui.ride(null); this.ui.walk(false); this.shift(); if (m === 'ride' && this.stage) { const c = this.stage.cams[this.stop]; this.cam.position.set(c[0], c[1], c[2]); this.ctl.target.set(c[3], c[4], c[5]); } }
  /* ---------- 互動 ---------- */
  pick(x, y) { if (!this.stage) return null; const m = this.rc ||= new THREE.Raycaster(); m.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.cam); m.far = 260; const h = m.intersectObjects([...this.stage.acts, ...this.stage.people], true)[0]; let o = h?.object; while (o && !o.userData.act && !o.userData.person) o = o.parent; return o; }
  hit(o) {
    if (!o) return; this.audio.start(); const w = o.getWorldPosition(V()); if (o.userData.person) { const u = o.userData, L = u.o.lines || ['你好，歡迎來到河口湖。', '今天看得到富士山，運氣真好。', '記得留一點時間慢慢走。']; u.n = (u.n ?? -1) + 1; u.greet(this.cam.position); this.audio.sfx('pop'); w.y += u.height + .25; this.say(L[u.n % L.length], u.name || '旅人', w); } else { this.bubAt = w.clone().add(V(0, 1.2, 0)); o.userData.act.fn(); }
  }
  view(...n) { this.tw?.kill(); this.fly = false; this.cam.position.set(n[0], n[1], n[2]); this.ctl.target.set(n[3], n[4], n[5]); }
  focus(o, d = 7) { const p = o.getWorldPosition(V()), h = o.userData.person ? 1.4 : (this.ui.top(o) || 1) * .55, c = this.cam.position, q = p.clone().add(V(0, h, 0)); if (this.stage.path) { const n = this.near(p); this.camTo(V(n.p.x, n.p.y + 1.7, n.p.z).lerp(q, .1), q, 1.6); return; } const k = V().subVectors(c, q); k.y = 0; const l = k.length() || 1; k.multiplyScalar(1 / l); const e = o.userData.person ? d : Math.min(26, Math.max(5, h * 5)); const to = q.clone().addScaledVector(k, e); to.y = Math.max(q.y + e * .22, this.stage.hy(to.x, to.z) + 1.3); this.camTo(to, q, 1.6); }
  say(text, who = '', at = this.bubAt) { this.ui.bubble(text, who, at); if (!this.playing) { this.run = (this.run || 0) + 1; this.ui.cap(null); this.audio.duck(true); let h = 0; for (const c of who) h += c.charCodeAt(0); const r = this.run; this.sp.say(text, { pitch: [.85, 1, 1.15, 1.25][h % 4] }).then(() => { if (this.run === r) this.audio.duck(false); }); } }
  toast(t) { this.ui.toast(t); }
  stamp(id) { if (this.stamps.includes(id)) return; this.stamps.push(id); SV('stamps', this.stamps); this.ui.stamped(id); }
  save(k, v) { SV(k, v); }
  input() {
    const c = this.cv; let d = null, last = 0; this.ctl.addEventListener('start', () => { this.drag = true; if (this.fly) { this.tw?.kill(); this.fly = false; } }); this.ctl.addEventListener('end', () => { this.drag = false; this.touched = performance.now(); });
    c.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, t: performance.now() }; if (this.mode) { this.drag = true; c.setPointerCapture(e.pointerId); } });
    c.addEventListener('pointermove', e => { if (d && this.mode && e.pointerId === d.id) { const k = .0042, s = this.mode === 'walk' ? 1 : -1; this.look.y += (e.clientX - d.lx) * k; this.look.p = Math.max(-1.3, Math.min(1.3, this.look.p + (e.clientY - d.ly) * k)); if (this.mode === 'ride') this.look.y = Math.max(-2.6, Math.min(2.6, this.look.y)); d.lx = e.clientX; d.ly = e.clientY; } else if (!d && !touch && performance.now() - last > 60) { last = performance.now(); const o = this.pick(e.clientX, e.clientY); c.style.cursor = o ? 'pointer' : 'grab'; this.ui.tip(o && (o.userData.act?.label || o.userData.name || '旅人'), e.clientX, e.clientY); } });
    const up = e => { this.mode && (this.drag = false); if (d && e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 && performance.now() - d.t < 600) this.hit(this.pick(e.clientX, e.clientY)); d = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => this.ui.tip(null));
    addEventListener('keydown', e => { if (e.target.closest('input,select,dialog,[role=tabpanel]') || e.ctrlKey || e.metaKey || e.altKey) return; this.keys[e.code] = 1; if (this.mode === 'walk' && /^Arrow|^KeyW|^KeyA|^KeyS|^KeyD/.test(e.code)) { e.preventDefault(); return; } if (e.target.closest('button') && /Space|Enter/.test(e.code)) return; if (e.code === 'Escape') { this.mode ? this.exit() : this.stage && this.home(); } else if (e.code === 'Space') { e.preventDefault(); this.ui.hideIntro(); this.toggle(); } else if (e.code === 'ArrowRight') this.step(1); else if (e.code === 'ArrowLeft') this.step(-1); }); addEventListener('keyup', e => this.keys[e.code] = 0); addEventListener('blur', () => this.keys = {});
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.toast('繪圖裝置中斷，請重新整理頁面'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.halt(); this.ck = performance.now(); });
  }
  photo() { this.render(); this.cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `河口湖-${SPOTS.find(s => s.id === this.current)?.name || '全景'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png'); }
  /* 目前視點的世界座標與距富士山 */
  geo() { const p = V().copy(this.cam.position).add(this.org), d = V(); this.cam.getWorldDirection(d); return { p, az: (Math.atan2(d.x, -d.z) * 180 / Math.PI + 360) % 360, fuji: Math.hypot(p.x - FUJI.x, p.z - FUJI.z) / 1000, fz: (Math.atan2(FUJI.x - p.x, -(FUJI.z - p.z)) * 180 / Math.PI + 360) % 360 }; }
}
const app = window.__kawa = new App(); app.SEASONS = SEASONS; app.WEATHERS = WEATHERS; app.SPOTS = SPOTS; app.V = V;
app.init().catch(e => { console.error(e); app.err.push(String(e.stack || e)); app.ui.fail(e); });
if ('serviceWorker' in navigator && !qs.has('nosw') && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
