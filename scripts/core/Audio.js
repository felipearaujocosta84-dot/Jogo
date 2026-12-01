// Sons sintetizados com WebAudio (zero downloads) + ambiente (chuva, pássaros, grilos).
// Arquivos reais podem substituir qualquer som com loadSample(nome, url).
export class Audio {
  constructor(settings) { this.settings = settings; this.ctx = null; this.samples = {}; this.rainGain = null; this.ambT = 0; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); this.setVolume(this.settings.get('volume'));
    // ruído base para chuva
    const len = this.ctx.sampleRate * 2; const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = buf;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = 0; src.connect(f).connect(this.rainGain).connect(this.master); src.start();
  }
  setVolume(v) { if (this.master) this.master.gain.value = v; }
  async loadSample(name, url) { if (!this.ctx) return; const r = await fetch(url); this.samples[name] = await this.ctx.decodeAudioData(await r.arrayBuffer()); }
  setRain(v) { if (this.rainGain) this.rainGain.gain.setTargetAtTime(v * 0.18, this.ctx.currentTime, 0.5); }
  _env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  tone(freq, dur = 0.15, type = 'sine', vol = 0.2, delay = 0, slide = 0) {
    const c = this.ctx; const t = c.currentTime + delay; const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    this._env(g, t, 0.01, vol, dur); o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur = 0.2, freq = 1000, type = 'bandpass', vol = 0.3, delay = 0, q = 1) {
    const c = this.ctx; const t = c.currentTime + delay; const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain();
    this._env(g, t, 0.01, vol, dur); s.connect(f).connect(g).connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.1);
  }
  play(name) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.samples[name]) { const s = this.ctx.createBufferSource(); s.buffer = this.samples[name]; s.connect(this.master); s.start(); return; }
    switch (name) {
      case 'swing': this.noise(0.18, 2400, 'bandpass', 0.25, 0, 2); break;
      case 'hit': this.tone(120, 0.15, 'triangle', 0.35, 0, -60); this.noise(0.1, 1200, 'lowpass', 0.25); break;
      case 'block': this.tone(900, 0.2, 'square', 0.08); this.tone(1350, 0.25, 'sine', 0.1, 0.01); break;
      case 'dodge': this.noise(0.3, 700, 'bandpass', 0.2, 0, 0.8); break;
      case 'jump': this.noise(0.2, 500, 'lowpass', 0.15); break;
      case 'pickup': this.tone(660, 0.1, 'sine', 0.18); this.tone(990, 0.15, 'sine', 0.18, 0.08); break;
      case 'coin': this.tone(1320, 0.08, 'square', 0.06); this.tone(1760, 0.15, 'square', 0.06, 0.06); break;
      case 'chest': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.15, i * 0.07)); break;
      case 'quest': [392, 523, 659].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.15, i * 0.1)); break;
      case 'quest_done': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.15, i * 0.09)); break;
      case 'levelup': [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, 0.35, 'sawtooth', 0.07, i * 0.08)); break;
      case 'spore': this.noise(0.5, 300, 'lowpass', 0.3); this.tone(80, 0.4, 'sine', 0.2, 0, -30); break;
      case 'alert': this.tone(440, 0.08, 'square', 0.06); this.tone(330, 0.12, 'square', 0.06, 0.08); break;
      case 'splash': this.noise(0.5, 900, 'lowpass', 0.35); break;
      case 'drink': this.tone(500, 0.1, 'sine', 0.12, 0, 300); this.tone(700, 0.1, 'sine', 0.12, 0.12, 300); break;
      case 'thunder': this.noise(2.5, 120, 'lowpass', 0.6); this.noise(1.2, 300, 'lowpass', 0.3, 0.1); break;
      case 'ui': this.tone(800, 0.05, 'sine', 0.08); break;
      case 'hurt': this.tone(220, 0.2, 'sawtooth', 0.1, 0, -100); break;
    }
  }
  // ambiente: pássaros de dia, grilos à noite
  ambient(dt, dayNight, biome) {
    if (!this.ctx || this.ctx.state !== 'running') return; this.ambT -= dt; if (this.ambT > 0) return;
    if (dayNight.isNight) { this.ambT = 0.6 + Math.random() * 1.2; for (let i = 0; i < 3; i++) this.tone(4200 + Math.random() * 300, 0.04, 'sine', 0.015, i * 0.07); }
    else { this.ambT = 2 + Math.random() * 5; const base = biome === 'jungle' ? 1400 : 2200 + Math.random() * 800; for (let i = 0; i < 2 + Math.random() * 3; i++) this.tone(base + Math.random() * 600, 0.08, 'sine', 0.03, i * 0.12, 400); }
  }
}
