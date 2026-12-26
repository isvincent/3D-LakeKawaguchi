// 語音導覽：只使用臺灣國語語音；沒有時改用字幕計時
const S = window.speechSynthesis;
const ok = v => { const l = v.lang.replace(/_/g, '-').toLowerCase(), n = v.name.toLowerCase(); return /^(zh|cmn)(-hant)?-tw/.test(l) && !/hk|cantonese|yue|粵|粤|香港/.test(n + l); };
const rank = v => (/natural|online/i.test(v.name) ? 0 : 4) + (/hsiaochen|hsiaoyu|曉臻|曉雨/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : 2);
export class Speech {
  constructor() { this.on = true; this.rate = 1; this.pick = localStorage.getItem('kw-voice') || ''; this.tok = 0; this.load(); S?.addEventListener?.('voiceschanged', () => this.load()); }
  load() { this.voices = (S?.getVoices?.() || []).filter(ok).sort((a, b) => rank(a) - rank(b)); this.onvoices?.(this.voices); }
  get voice() { return this.voices.find(v => v.name === this.pick) || this.voices[0]; }
  set(n) { this.pick = n; localStorage.setItem('kw-voice', n); }
  split(t) { return (t.match(/[^。！？]+[。！？」』]*/g) || [t]).map(s => s.trim()).filter(Boolean); }
  /* onpart(句, 序, 總)；全部念完 resolve(true)，被中斷 resolve(false) */
  async say(text, { onpart, pitch = 1 } = {}) {
    this.stop(); const id = this.tok, P = this.split(text); this.busy = true;
    for (let i = 0; i < P.length; i++) { onpart?.(P[i], i, P.length); await this.#one(P[i], pitch, id); if (id !== this.tok) return false; }
    this.busy = false; return true;
  }
  #one(s, pitch, id) {
    return new Promise(res => {
      this.res = res; const v = this.on && this.voice, wait = 700 + s.length * 210 / this.rate; if (!v || !S) { this.timer = setTimeout(res, wait); return; }
      const u = this.u = new SpeechSynthesisUtterance(s.replace(/(\d),(\d)/g, '$1$2').replace(/°C/g, '度').replace(/View/g, 'view')); u.voice = v; u.lang = v.lang; u.rate = this.rate; u.pitch = pitch; let st = 0;
      u.onstart = () => { st = 1; clearTimeout(this.timer); this.timer = setTimeout(res, wait * 2.6 + 4000); };
      u.onend = () => { clearTimeout(this.timer); res(); }; u.onerror = e => { clearTimeout(this.timer); if (id !== this.tok) return res(); this.timer = setTimeout(res, wait); };
      this.timer = setTimeout(() => { if (!st) { S.cancel(); this.timer = setTimeout(res, wait); } }, 3500); S.speak(u);
    });
  }
  stop() { this.tok++; this.busy = false; clearTimeout(this.timer); S?.cancel(); this.res?.(); this.res = null; }
}
