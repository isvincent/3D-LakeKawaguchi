// 真實地形世界：高程（國土地理院 DEM10B）、湖面、街屋、天空、四季與天氣
import * as THREE from 'three';

export const SIZE = 25600, X0 = -12800, Z0 = -6400, N = 1025, CELL = 25;
export const FUJI = new THREE.Vector3(-2501, 3776, 16576);
export const LAT0 = 35.51, LON0 = 138.755, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110950;
export const toLL = (x, z) => [LON0 + x / KX, LAT0 - z / KZ];

async function inflate(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const s = r.body.pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
const C = h => new THREE.Color(h);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* 一天的光：小時、太陽方位（北 0 東 90）、仰角、天頂、地平、陽光色、強度、環境光、夜色 */
const DAY = [
  [4, 70, -12, '#070d1c', '#16233f', '#8ea6d8', .5, .36, 1],
  [5.3, 90, 2, '#2b4470', '#f0a184', '#ffb48a', 1.3, .55, .35],
  [6.5, 103, 13, '#4f86bd', '#f3d3bd', '#ffd9b0', 2.8, .85, 0],
  [9, 118, 38, '#2f74bd', '#bcd9ec', '#fff1dc', 3.7, 1, 0],
  [12, 170, 62, '#2468b4', '#b4d6ee', '#fffaf0', 4.0, 1.06, 0],
  [15, 243, 38, '#3478ba', '#c8dcea', '#fff0d6', 3.6, .98, 0],
  [17.3, 266, 11, '#48669f', '#f6bd88', '#ffb673', 2.6, .75, .1],
  [18.4, 278, 1, '#2c3a6e', '#e8795a', '#ff8152', 1.0, .5, .5],
  [19.5, 150, 34, '#0a1430', '#27365f', '#9db4e6', .6, .42, 1],
  [24, 200, 45, '#050a18', '#131f3a', '#8ea6d8', .55, .36, 1]
].map(k => [k[0], k[1], k[2], C(k[3]), C(k[4]), C(k[5]), k[6], k[7], k[8]]);

export const SEASONS = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
export const WEATHERS = { clear: '晴朗', cap: '笠雲', cloudy: '多雲', rain: '下雨', snow: '下雪' };
const SNOWLINE = { spring: 2550, summer: 4300, autumn: 3150, winter: 1950 };
const FOREST = { spring: ['#324a29', '#76894f'], summer: ['#213a20', '#47662f'], autumn: ['#3a4526', '#8f5a2e'], winter: ['#34392a', '#6b5f4c'] };
const FIELD = { spring: '#8fa457', summer: '#6f9a45', autumn: '#b09a55', winter: '#a39470' };
const CLOUD = { clear: .22, cap: .3, cloudy: .72, rain: .95, snow: .92 };

export const GL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}`;
export const GL_ENV = `
uniform vec3 uSunDir,uSunCol,uZen,uHor,uAmb;uniform float uNight,uCloud,uHazeK,uTime;
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*3.6));
 float s=max(dot(d,uSunDir),0.);c+=uSunCol*(.10*pow(s,6.)+.05*pow(s,40.))*(1.-uCloud*.8);
 return mix(c,vec3(dot(c,vec3(.33)))*mix(1.,.82,uCloud),uCloud*uCloud*.95);}
vec3 aerial(vec3 c,vec3 v,float h){float d=length(v);vec3 dir=v/d;float k=uHazeK*exp(-max(h-850.,0.)*.00042);
 float f=1.-exp(-d*k);vec3 hz=skyBase(normalize(vec3(dir.x,.03,dir.z)));return mix(c,hz,clamp(f,0.,1.));}`;
const GL_SINK = `uniform vec4 uPad;uniform float uPadY;
float sink(vec2 p,float y){float d=distance(p,uPad.xy);return mix(min(y-8.,uPadY-3.),y,smoothstep(uPad.z*.80,uPad.z*.985,d));}`;

export class World {
  constructor(renderer, q) {
    this.r = renderer; this.q = q;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(45, 1, 5, 60000);
    this.env = { hour: 9, season: 'autumn', weather: 'clear' };
    const v3 = () => ({ value: new THREE.Vector3() }), col = () => ({ value: new THREE.Color() }), f = v => ({ value: v });
    this.u = {
      uSunDir: v3(), uSunCol: col(), uZen: col(), uHor: col(), uAmb: col(), uNight: f(0), uCloud: f(.2), uHazeK: f(2e-5), uTime: f(0),
      uPad: { value: new THREE.Vector4(1e6, 1e6, 1, 1) }, uPadY: f(0), uSnow: f(3000), uGround: f(0), uF1: col(), uF2: col(), uField: col(), uClipY: f(-1e5),
      uRefl: f(null), uReflOn: f(0), uRes: { value: new THREE.Vector2(1, 1) }
    };
  }
  async load(onp = () => { }) {
    const tl = new THREE.TextureLoader(), tx = (u, a = 8) => tl.loadAsync(u).then(t => { t.anisotropy = a; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; });
    let n = 0; const T = p => p.then(v => { onp(++n / 6); return v; });
    const [hb, bb, geo, dA, dB, mk] = await Promise.all([T(inflate('assets/data/height.bin')), T(inflate('assets/data/buildings.bin')),
      T(fetch('assets/data/geo.json').then(r => r.json())), T(tx('assets/img/detailA.webp')), T(tx('assets/img/detailB.webp')), T(tx('assets/img/mask.webp'))]);
    this.geo = geo;
    const H = this.H = new Float32Array(N * N), M = N * N; let first = 0;
    for (let j = 0, k = 0; j < N; j++) {
      let a = 0;
      for (let i = 0; i < N; i++, k++) {
        let d = hb[k] | hb[k + M] << 8; if (d > 32767) d -= 65536;
        if (i === 0) { first += d; a = first; } else a += d;
        H[k] = a / 4 + 400;
      }
    }
    this.u.uDA = { value: dA }; this.u.uDB = { value: dB }; this.u.uMask = { value: mk };
    this.#normals(); this.#sky(); this.#terrain(); this.#lakes(geo.lakes); this.#houses(bb); this.#cap(); this.#lights();
    this.setEnv({});
    return this;
  }
  heightAt(x, z) {
    let i = (x - X0) / CELL, j = (z - Z0) / CELL; i = Math.min(Math.max(i, 0), N - 1.001); j = Math.min(Math.max(j, 0), N - 1.001);
    const a = i | 0, b = j | 0, u = i - a, v = j - b, H = this.H, k = b * N + a;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + N] * (1 - u) + H[k + N + 1] * u) * v;
  }
  #normals() {
    const S = N - 1, d = new Uint8Array(S * S * 4), H = this.H;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const k = j * N + i, a = Math.max(i - 1, 0), c = Math.max(j - 1, 0);
      const dx = (H[k + 1] - H[j * N + a]) / (CELL * (i + 1 - a)), dz = (H[k + N] - H[c * N + i]) / (CELL * (j + 1 - c)), l = 1 / Math.hypot(dx, 1, dz), o = (j * S + i) * 4;
      d[o] = (-dx * l * .5 + .5) * 255; d[o + 1] = l * 255; d[o + 2] = (-dz * l * .5 + .5) * 255; d[o + 3] = 255;
    }
    const t = new THREE.DataTexture(d, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    this.u.uNrm = { value: t };
  }
  #sky() {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: false,
      vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: GL_NOISE + GL_ENV + `varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
      float s=max(dot(d,uSunDir),0.);
      if(uNight>.02){vec2 q=d.xz/(abs(d.y)+.35)*70.;vec2 i=floor(q);float r=h21(i);vec2 o=fract(q)-.5-(vec2(h21(i+3.),h21(i+7.))-.5)*.7;
        c+=step(.86,r)*smoothstep(.10,.0,length(o))*(r-.8)*6.*uNight*smoothstep(.02,.25,d.y)*(1.-uCloud)*(.8+.2*sin(uTime*2.+r*90.));
        c+=vec3(.95,.97,1.)*smoothstep(.99955,.9997,s)*3.*uNight;}
      else c+=uSunCol*smoothstep(.9996,.9999,s)*22.*(1.-uCloud);
      if(d.y>.015){vec2 p=d.xz/(d.y+.12)*1.25+vec2(uTime*.0035,uTime*.001);float f=fbm(p*1.1+fbm(p*2.2)*.6);
        float th=mix(.63,.26,uCloud);float a=smoothstep(th,th+.26,f)*smoothstep(.015,.16,d.y);
        float lit=clamp((fbm(p*1.1+uSunDir.xz*.18)-f)*2.4+.72,.35,1.25);
        vec3 cc=mix(uHor*.9+uSunCol*.10*lit,vec3(.33,.36,.41)*(1.-uNight*.9),uCloud*.55)*mix(1.,.45,uNight);
        c=mix(c,cc*lit,a*mix(.8,.96,uCloud));}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    });
    const m = this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), this.skyMat); m.frustumCulled = false; m.renderOrder = -10; this.scene.add(m);
    this.envScene = new THREE.Scene(); const e = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: GL_ENV + `varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);if(d.y<0.)c=mix(c,uAmb*vec3(.30,.29,.24),smoothstep(0.,-.15,d.y));gl_FragColor=vec4(c,1.);}`
    })); this.envScene.add(e); this.pmrem = new THREE.PMREMGenerator(this.r);
  }
  #terrain() {
    const mat = this.terrainMat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: GL_SINK + `varying vec3 vP;varying vec2 vU;void main(){vec3 p=position;p.y=sink(p.xz,p.y);vP=p;vU=(p.xz-vec2(${X0}.,${Z0}.))/${SIZE}.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: GL_NOISE + GL_ENV + `uniform sampler2D uDA,uDB,uMask,uNrm;uniform float uSnow,uGround,uClipY;uniform vec3 uF1,uF2,uField;varying vec3 vP;varying vec2 vU;
      void main(){ if(vP.y<uClipY)discard;
        vec3 n=normalize((texture2D(uNrm,vU).xyz-vec2(.5,0.).xyx)*vec3(2.,1.,2.));
        vec3 m=texture2D(uMask,vU).rgb;float dt=texture2D(uDA,vU).r;
        vec2 ub=(vP.xz-vec2(-2500.,-3700.))/8192.;vec2 e=smoothstep(vec2(0.),vec2(.03),ub)*smoothstep(vec2(1.),vec2(.97),ub);
        dt=mix(dt,texture2D(uDB,ub).r,e.x*e.y);dt=(dt-.5)*2.;
        float n1=vn(vP.xz*.0021),n2=vn(vP.xz*.017),h=vP.y+(n1-.5)*260.+(n2-.5)*90.;
        vec3 fo=mix(uF1,uF2,clamp((n1-.5)*1.1+n2*.55+dt*.5+.12,0.,1.));
        vec3 bare=mix(vec3(.19,.125,.10),vec3(.33,.22,.18),clamp(.5+dt*.8+(n2-.5),0.,1.));
        vec3 town=mix(vec3(.13,.15,.13),vec3(.31,.30,.285),clamp(.45+dt,0.,1.));
        vec3 fld=uField*(.8+.35*n2);
        vec3 c=mix(fld,fo,m.r);c=mix(c,town,clamp(m.g*1.5,0.,1.)*(1.-m.r*.6));c=mix(c,vec3(.44,.44,.45),m.b*.55);
        float alp=smoothstep(2250.,2750.,h);c=mix(c,bare,alp);
        c*=1.+dt*mix(.65,.95,alp);
        float sn=smoothstep(uSnow-160.,uSnow+520.,h+dt*330.)*smoothstep(.42,.72,n.y+.12);
        sn=max(sn,uGround*smoothstep(.35,.7,n.y)*mix(.95,.5,m.r)*(.75+dt*.5));
        c=mix(c,vec3(.93,.95,.99)*(1.+dt*.12),clamp(sn,0.,1.));
        float nl=max(dot(n,uSunDir),0.);float cs=mix(1.,smoothstep(.35,.62,fbm(vP.xz*.00033+uTime*.0011)),uCloud*.45);
        vec3 L=uSunCol*nl*cs*(1.-uCloud*.75)*.33+uAmb*(.42+.30*n.y);
        vec3 o=c*L; o+=vec3(1.,.72,.36)*uNight*m.g*(.05+.20*step(.55,dt+n2*.35));
        o=aerial(o,vP-cameraPosition,(vP.y+cameraPosition.y)*.5);gl_FragColor=vec4(o,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    this.chunks = []; const g = this.terrain = new THREE.Group(), CN = 8, CS = 128;
    for (let cj = 0; cj < CN; cj++) for (let ci = 0; ci < CN; ci++) {
      const cx = X0 + (ci + .5) * CS * CELL, cz = Z0 + (cj + .5) * CS * CELL;
      const m = new THREE.Mesh(this.#chunk(ci, cj, 4), mat); m.userData = { ci, cj, cx, cz, lod: 4, g: { 4: m.geometry } }; g.add(m); this.chunks.push(m);
    }
    this.scene.add(g);
  }
  #chunk(ci, cj, st) {
    const CS = 128, n = CS / st, w = n + 3, P = new Float32Array(w * w * 3), I = new Uint32Array((w - 1) * (w - 1) * 6); let k = 0, mn = 1e9, mx = -1e9;
    for (let b = -1; b <= n + 1; b++) for (let a = -1; a <= n + 1; a++) {
      const sk = a < 0 || b < 0 || a > n || b > n, i = ci * CS + Math.min(Math.max(a, 0), n) * st, j = cj * CS + Math.min(Math.max(b, 0), n) * st, h = this.H[j * N + i];
      P[k++] = X0 + i * CELL; P[k++] = sk ? h - 60 : h; P[k++] = Z0 + j * CELL; mn = Math.min(mn, h); mx = Math.max(mx, h);
    }
    k = 0; for (let b = 0; b < w - 1; b++) for (let a = 0; a < w - 1; a++) { const o = b * w + a; I[k++] = o; I[k++] = o + w; I[k++] = o + 1; I[k++] = o + 1; I[k++] = o + w; I[k++] = o + w + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const cx = X0 + (ci + .5) * CS * CELL, cz = Z0 + (cj + .5) * CS * CELL; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, (mn + mx) / 2, cz), Math.hypot(2300, (mx - mn) / 2 + 60)); return g;
  }
  lod(p) {
    let made = 0;
    for (const m of this.chunks) {
      const u = m.userData, d = Math.hypot(u.cx - p.x, u.cz - p.z), fuji = Math.hypot(u.cx - FUJI.x, u.cz - FUJI.z) < 4200;
      let l = d < 3600 ? 1 : d < 8200 || fuji ? 2 : 4; if (this.q < 1) l = Math.min(4, l * 2);
      if (l !== u.lod) { if (!u.g[l]) { if (made++ > 1) continue; u.g[l] = this.#chunk(u.ci, u.cj, l); } m.geometry = u.g[l]; u.lod = l; }
    }
  }
  waterMat(fade = 0) {
    const S = this.waterNoise ||= (() => { // 可平鋪的波紋法線
      const s = 256, d = new Uint8Array(s * s * 4), W = [], T = Math.PI * 2; for (let i = 0; i < 34; i++) { const f = 2 + (i * 7 % 15), a = i * 2.399; W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), i * 1.7, 1 / (1.5 + f)]); }
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let nx = 0, ny = 0; for (const [a, b, p, k] of W) { const c = Math.cos((a * x + b * y) / s * T + p) * k; nx += a * c; ny += b * c; } const o = (y * s + x) * 4; d[o] = 127.5 + nx * 11; d[o + 1] = 127.5 + ny * 11; d[o + 2] = 255; d[o + 3] = 255; }
      const t = new THREE.DataTexture(d, s, s); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
    })();
    return new THREE.ShaderMaterial({
      uniforms: Object.assign({}, this.u, { uW: { value: S }, uFade: { value: fade }, uOrg: { value: new THREE.Vector3() }, uTint: { value: new THREE.Color(.018, .062, .085) }, uCalm: { value: 1 }, uUseR: { value: 1 } }), transparent: fade > 0,
      vertexShader: `varying vec3 vP;varying vec3 vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: GL_ENV + `uniform sampler2D uW,uRefl;uniform float uFade,uReflOn,uCalm,uUseR;uniform vec3 uOrg,uTint;uniform vec2 uRes;varying vec3 vP;varying vec3 vL;
      void main(){vec3 V=vP-cameraPosition;float d=length(V);V/=d;vec2 p=vP.xz+uOrg.xz;
        vec2 n=(texture2D(uW,p*.045+uTime*vec2(.012,.008)).xy-.5)*.55+(texture2D(uW,p*.011-uTime*vec2(.004,.006)).xy-.5)*.6+(texture2D(uW,p*.17+uTime*vec2(-.03,.02)).xy-.5)*.35*exp(-d*.012);
        n*=uCalm*mix(1.,.4,smoothstep(200.,5000.,d));vec3 N=normalize(vec3(n.x*.32,1.,n.y*.32));
        float F=.03+.97*pow(1.-max(dot(-V,N),0.),5.);F=min(F*1.25,.94);
        vec3 R=reflect(V,N);R.y=abs(R.y);vec3 rc=skyBase(R);
        if(uReflOn*uUseR>.5){vec2 q=gl_FragCoord.xy/uRes+n*vec2(.035,.075)*clamp(60./d,.18,1.);rc=texture2D(uRefl,vec2(q.x,1.-q.y)).rgb;}
        vec3 deep=uTint*(uAmb*1.1+uSunCol*.12*max(uSunDir.y,0.));
        vec3 c=mix(deep,rc,F);float sp=pow(max(dot(reflect(V,normalize(vec3(n.x*.9,1.,n.y*.9))),uSunDir),0.),220.);c+=uSunCol*sp*1.6*(1.-uCloud*.9);
        c=aerial(c,V*d,832.);float a=uFade>0.?1.-smoothstep(uFade*.86,uFade*.985,length(vL.xz)):1.;gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
  }
  #lakes(ls) {
    this.lakes = ls.map(l => {
      const s = new THREE.Shape(l.outer.map(p => new THREE.Vector2(p[0], -p[1]))); for (const h of l.holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1]))));
      const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, this.waterMat()); m.position.y = l.level; m.material.uniforms.uUseR.value = l.name === '河口湖' ? 1 : 0; this.scene.add(m); return m;
    });
    this.level = ls[0].level;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false }); this.u.uRefl.value = this.rt.texture; this.rcam = new THREE.PerspectiveCamera();
  }
  #houses(b) {
    const n = b.length / 14, a = new Uint16Array(b.buffer, 0, n * 7), s = i => a[i] > 32767 ? a[i] - 65536 : a[i], A = [], B = [], lim = this.q < 1 ? 9000 : n;
    for (let i = 0; i < Math.min(n, lim); i++) { const w = a[2 * n + i] / 10, d = a[3 * n + i] / 10, r = [s(i), s(n + i), w, d, a[4 * n + i] / 1000, a[5 * n + i] / 10, a[6 * n + i] / 8]; (w * d > 420 ? B : A).push(r); }
    const mk = (gable) => {
      const p = [], nr = [], rf = [], q = (v, nn, r) => { for (const k of [0, 1, 2, 0, 2, 3]) { if (v[k]) { p.push(...v[k]); nr.push(...nn); rf.push(r); } } };
      const h = gable ? .62 : 1, y0 = -.6, e = gable ? .54 : .5;
      q([[-.5, y0, .5], [.5, y0, .5], [.5, h, .5], [-.5, h, .5]], [0, 0, 1], 0); q([[.5, y0, -.5], [-.5, y0, -.5], [-.5, h, -.5], [.5, h, -.5]], [0, 0, -1], 0);
      q([[.5, y0, .5], [.5, y0, -.5], [.5, h, -.5], [.5, h, .5]], [1, 0, 0], 0); q([[-.5, y0, -.5], [-.5, y0, .5], [-.5, h, .5], [-.5, h, -.5]], [-1, 0, 0], 0);
      if (gable) { q([[-e, h - .04, e], [e, h - .04, e], [e, 1, 0], [-e, 1, 0]], [0, .8, .6], 1); q([[e, h - .04, -e], [-e, h - .04, -e], [-e, 1, 0], [e, 1, 0]], [0, .8, -.6], 1); for (const x of [.5, -.5]) for (const k of x > 0 ? [0, 1, 2] : [0, 2, 1]) { p.push(...[[x, h, .5], [x, h, -.5], [x, 1, 0]][k]); nr.push(Math.sign(x), 0, 0); rf.push(0); } }
      else q([[-.5, 1, .5], [.5, 1, .5], [.5, 1, -.5], [-.5, 1, -.5]], [0, 1, 0], 1);
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('rf', new THREE.Float32BufferAttribute(rf, 1)); return g;
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: GL_SINK + GL_NOISE + `attribute vec4 a0;attribute vec3 a1;attribute float rf;varying vec3 vP,vN,vC;varying vec3 vS;varying float vR;
      void main(){vec3 q=position*vec3(a0.z,a1.y,a0.w);float c=cos(a1.x),s=sin(a1.x);vec3 w=vec3(q.x*c-q.z*s+a0.x,q.y+a1.z,q.x*s+q.z*c+a0.y);
       if(distance(a0.xy,uPad.xy)<uPad.z*.97)w=vec3(0.,-999.,0.);
       vN=vec3(normal.x*c-normal.z*s,normal.y,normal.x*s+normal.z*c);vP=w;vR=rf;vS=vec3(q.x+q.z,q.y,h21(a0.xy*.13));float k=vS.z,k2=h21(a0.yx*.07+3.);
       vC=rf>.5?mix(mix(vec3(.10,.115,.14),vec3(.26,.17,.13),step(.7,k)),mix(vec3(.17,.22,.30),vec3(.34,.35,.36),k2),step(.45,k2)):mix(vec3(.74,.71,.65),mix(vec3(.55,.50,.44),vec3(.82,.82,.80),k),k2);
       gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: GL_ENV + `uniform float uGround,uClipY;varying vec3 vP,vN,vC;varying vec3 vS;varying float vR;void main(){if(vP.y<uClipY)discard;vec3 c=vC;
       float win=step(.5,1.-vR)*step(.42,fract(vS.x*.42))*step(.35,fract(vS.y*.36))*step(fract(vS.x*.42),.86)*step(fract(vS.y*.36),.8)*step(.4,vS.y);
       c=mix(c,vec3(.07,.09,.12),win*.75);if(vR>.5)c=mix(c,vec3(.92,.94,.98),uGround*.92);
       vec3 L=uSunCol*max(dot(vN,uSunDir),0.)*(1.-uCloud*.75)*.33+uAmb*(.42+.28*vN.y);vec3 o=c*L;
       o+=vec3(1.,.70,.36)*win*uNight*step(.45,fract(vS.z*17.+floor(vS.x*.42)*.37+floor(vS.y*.36)*.61))*1.1;
       gl_FragColor=vec4(aerial(o,vP-cameraPosition,vP.y),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`, side: THREE.DoubleSide
    });
    this.houses = [[A, true], [B, false]].map(([L, gb]) => {
      const g = mk(gb), p = new Float32Array(L.length * 4), r = new Float32Array(L.length * 3);
      L.forEach((v, i) => { p.set([v[0], v[1], v[2], v[3]], i * 4); r.set([v[4], v[5], v[6]], i * 3); }); g.setAttribute('a0', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('a1', new THREE.InstancedBufferAttribute(r, 3)); g.instanceCount = L.length;
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.scene.add(m); return m;
    });
  }
  #cap() { // 笠雲：罩在山頂的凸透鏡雲
    const g = this.cap = new THREE.Group(), mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `varying vec3 vP,vN,vO;void main(){vO=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: GL_NOISE + GL_ENV + `varying vec3 vP,vN,vO;void main(){vec3 V=normalize(cameraPosition-vP);float f=pow(abs(dot(normalize(vN*vec3(1.,.45,1.)),V)),1.4);float n=fbm(vO.xz*5.+uTime*.01);
      vec3 c=uSunCol*(.12+.16*max(vN.y,0.))+uAmb*.62;gl_FragColor=vec4(aerial(c,vP-cameraPosition,3700.),clamp(f*1.3*(.45+n),0.,.93));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
    [[1650, 3790, 1], [1250, 3960, .8], [820, 4090, .6]].forEach(([r, y, k]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat); m.scale.set(r, 150 * k, r * .92); m.position.set(FUJI.x + 80 * k, y, FUJI.z); g.add(m); }); this.scene.add(g);
  }
  #lights() { this.sun = new THREE.DirectionalLight(); this.hemi = new THREE.HemisphereLight(); this.scene.add(this.sun, this.sun.target, this.hemi); }
  setEnv(o) {
    Object.assign(this.env, o); const { hour, season, weather } = this.env, u = this.u; let i = 0; while (i < DAY.length - 2 && hour > DAY[i + 1][0]) i++;
    const a = DAY[i], b = DAY[i + 1], t = Math.min(1, Math.max(0, (hour - a[0]) / (b[0] - a[0]))), L = (x, y) => x + (y - x) * t;
    // 日夜光源換手時不讓方向掃過整個天空
    const flip = a[0] === 18.4, az = flip ? (t < .5 ? a[1] : b[1]) : L(a[1], b[1]), el = flip ? (t < .5 ? a[2] : b[2]) : L(a[2], b[2]), dim = flip ? Math.abs(t - .5) * 2 : 1, R = Math.PI / 180, e = Math.max(el, 4) * R;
    u.uSunDir.value.set(Math.sin(az * R) * Math.cos(e), Math.sin(e), -Math.cos(az * R) * Math.cos(e));
    u.uZen.value.copy(a[3]).lerp(b[3], t); u.uHor.value.copy(a[4]).lerp(b[4], t); u.uSunCol.value.copy(a[5]).lerp(b[5], t).multiplyScalar(L(a[6], b[6]) * dim);
    const amb = L(a[7], b[7]); u.uNight.value = L(a[8], b[8]); u.uAmb.value.copy(u.uZen.value).lerp(u.uHor.value, .62).lerp(new THREE.Color(amb, amb, amb), .4).multiplyScalar(.55 + amb * .7);
    u.uCloud.value = CLOUD[weather]; u.uHazeK.value = { clear: 1.15e-5, cap: 1.5e-5, cloudy: 3.2e-5, rain: 1.1e-4, snow: 1.3e-4 }[weather];
    u.uSnow.value = SNOWLINE[season]; u.uGround.value = weather === 'snow' ? 1 : 0; u.uF1.value.set(FOREST[season][0]); u.uF2.value.set(FOREST[season][1]); u.uField.value.set(FIELD[season]);
    this.cap.visible = weather === 'cap'; const cl = CLOUD[weather];
    this.light = { dir: u.uSunDir.value, col: a[5].clone().lerp(b[5], t), int: L(a[6], b[6]) * dim * (1 - cl * .78), amb, night: u.uNight.value };
    this.sun.position.copy(this.light.dir).multiplyScalar(1000); this.sun.color.copy(this.light.col); this.sun.intensity = this.light.int; this.hemi.color.copy(u.uAmb.value); this.hemi.groundColor.set('#5b5345'); this.hemi.intensity = .5;
    this.envTex?.dispose(); this.envTex = this.pmrem.fromScene(this.envScene, .03); this.scene.environment = this.envTex.texture; this.scene.environmentIntensity = .7;
    this.onenv?.(this);
  }
  pad(p) { this.u.uPad.value.set(p ? p.x : 1e6, p ? p.z : 1e6, p ? p.r : 1, 1); this.u.uPadY.value = p ? p.y : 0; }
  resize(w, h, dpr) { this.u.uRes.value.set(w * dpr, h * dpr); const k = this.q > 1 ? .6 : this.q > 0 ? .45 : .3; this.rt.setSize(Math.max(4, w * dpr * k | 0), Math.max(4, h * dpr * k | 0)); }
  /* cam：在場景座標的相機；org：場景原點在世界的位置 */
  sync(cam, org, near) {
    const c = this.cam; c.position.copy(cam.position).add(org); c.quaternion.copy(cam.quaternion); c.fov = cam.fov; c.aspect = cam.aspect; c.near = near; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.lod(c.position);
  }
  reflect(on, local, org, hold) {
    if (!on && hold) return; this.u.uReflOn.value = 0; if (!on || this.cam.position.y < this.level + .3) return;
    const c = this.cam, m = this.rcam, y = this.level, r = this.r;
    // 鏡射相機：世界對湖面反射後再把相機 y 軸翻正，取樣時 v 座標上下顛倒
    const M = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1).multiply(c.matrixWorld).multiply(new THREE.Matrix4().makeScale(1, -1, 1));
    m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(M); m.matrixWorldInverse.copy(M).invert(); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse); m.position.setFromMatrixPosition(M);
    this.u.uClipY.value = y - .4; for (const l of this.lakes) l.visible = false; const ov = this.overlay?.visible; if (ov) this.overlay.visible = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, m);
    if (local) { const k = new THREE.Matrix4().makeTranslation(-org.x, -org.y, -org.z); m.matrixWorld.premultiply(k); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.position.setFromMatrixPosition(m.matrixWorld); const P = new THREE.Matrix4().copy(m.projectionMatrix), n = .3, f = 2500; m.projectionMatrix.elements[10] = -(f + n) / (f - n); m.projectionMatrix.elements[14] = -2 * f * n / (f - n); r.clearDepth(); r.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y - org.y))]; const s = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; local.userData.noRefl?.forEach(o => o.visible = false); r.render(local, m); local.userData.noRefl?.forEach(o => o.visible = true); r.shadowMap.autoUpdate = s; r.clippingPlanes = []; m.projectionMatrix.copy(P); }
    r.setRenderTarget(null); this.u.uClipY.value = -1e5; for (const l of this.lakes) l.visible = true; if (ov) this.overlay.visible = true; this.u.uReflOn.value = 1;
  }
}
export { sm };
