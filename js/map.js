// 交通地圖：MapLibre GL JS＋國土地理院圖磚與高程
import { SPOTS } from './spots.js';
import { LINES } from './overview.js';
import { toLL } from './world.js';
export async function openMap(el, geo, go, plan) {
  const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = 'vendor/maplibre/maplibre-gl.css'; document.head.append(L);
  const M = await import('../vendor/maplibre/maplibre-gl.mjs'), ml = M.default || M; ml.setWorkerUrl?.(new URL('../vendor/maplibre/maplibre-gl-worker.mjs', import.meta.url).href);
  const line = p => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: p.map(q => toLL(...q)) } }), R = { ...geo.routes, train: geo.train.flat() };
  const gsi = '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">國土地理院</a>・<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>';
  const src = { base: { type: 'raster', tiles: ['https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 18, attribution: gsi }, dem: { type: 'raster-dem', tiles: ['https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 14, encoding: 'custom', redFactor: 655.36, greenFactor: 2.56, blueFactor: .01, baseShift: 0 } };
  const layers = [{ id: 'bg', type: 'background', paint: { 'background-color': '#e8eef2' } }, { id: 'base', type: 'raster', source: 'base' }];
  for (const k in R) { src[k] = { type: 'geojson', data: line(R[k]) }; layers.push({ id: k + 'c', type: 'line', source: k, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#fff', 'line-width': 7 } }, { id: k, type: 'line', source: k, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': LINES[k].c, 'line-width': 4, ...(k === 'train' ? { 'line-dasharray': [2, 1] } : {}) } }); }
  const m = new ml.Map({ container: el, style: { version: 8, sources: src, layers }, center: [138.772, 35.49], zoom: 11.4, pitch: 0, maxPitch: 72, attributionControl: { compact: true }, locale: { 'NavigationControl.ZoomIn': '放大', 'NavigationControl.ZoomOut': '縮小', 'NavigationControl.ResetBearing': '回到正北' } });
  m.addControl(new ml.NavigationControl({ visualizePitch: true }), 'top-right'); m.addControl(new ml.ScaleControl(), 'bottom-left');
  const pins = SPOTS.map((s, i) => { const b = document.createElement('button'); b.className = 'mpin'; b.innerHTML = `<i>${i + 1}</i><span>${s.name}</span>`; b.setAttribute('aria-label', s.name); b.onclick = () => go(s.id); new ml.Marker({ element: b, anchor: 'left', offset: [-11, 0] }).setLngLat(toLL(...s.pos)).addTo(m); return b; });
  const api = { m, pins, fit: ids => { const b = new ml.LngLatBounds(); SPOTS.filter(s => !ids || ids.includes(s.id)).forEach(s => b.extend(toLL(...s.pos))); m.fitBounds(b, { padding: { top: 60, bottom: 50, left: 50, right: 110 }, duration: 0 }); pins.forEach((p, i) => p.classList.toggle('dim', !!ids && !ids.includes(SPOTS[i].id))); },
    show: k => { for (const n in R) for (const s of ['', 'c']) m.setPaintProperty(n + s, 'line-opacity', !k || n === k ? 1 : .15); }, tilt: on => { m.setTerrain(on ? { source: 'dem', exaggeration: 1.2 } : null); m.easeTo({ pitch: on ? 64 : 0, bearing: on ? 180 : 0, zoom: on ? 11.6 : 11.4, duration: 900 }); } };
  const thin = () => { const box = [], P = [...pins].sort((a, b) => a.classList.contains('dim') - b.classList.contains('dim')); pins.forEach(p => p.classList.remove('tiny')); const dots = pins.map(p => p.firstChild.getBoundingClientRect()), lab = P.map(p => [p, p.lastChild.getBoundingClientRect()]); for (const [p, r] of lab) { const hit = q => q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; if (box.some(hit) || dots.some((d, i) => pins[i] !== p && hit(d))) p.classList.add('tiny'); else box.push(r); } }; m.on('moveend', thin); m.on('resize', () => setTimeout(thin, 50)); m.once('load', thin);
  api.fit(plan); setTimeout(thin, 300); return api;
}
