/* FOOTBALL CAREER 3D - sons sintetizados (WebAudio): apito, chute, torcida, trave, rede.
   Para usar áudios reais, coloque arquivos em assets/audio (veja LEIA-ME). */
(function (FC) {
  'use strict';
  const U_clamp = (v) => Math.max(0, Math.min(1, v == null ? 0.7 : v));
  const A = {
    ctx: null, master: null, crowd: null, crowdGain: null, crowdFilter: null, vol: 0.7, ready: false, files: {},

    init(vol) {
      this.vol = vol == null ? 0.7 : vol;
      if (this.ctx) return;
      try {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        this.ctx = new C();
        this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
        this.noiseBuf = this.makeNoise(2.5);
        this.ready = true;
        this.loadFiles();
      } catch (e) { this.ready = false; }
    },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); },
    setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; },

    // arquivos opcionais (assets/audio/*.mp3) substituem os sons sintetizados
    async loadFiles() {
      const cfg = (FC.ASSETS && FC.ASSETS.audio) || {};
      for (const name of ['apito', 'chute', 'torcida', 'gol']) {
        if (!cfg[name]) continue;
        try {
          const r = await fetch('assets/audio/' + cfg[name]);
          if (!r.ok) continue;
          const buf = await r.arrayBuffer();
          this.files[name] = await this.ctx.decodeAudioData(buf);
        } catch (e) { /* sem arquivo: usa síntese */ }
      }
    },
    playFile(name, gain, loop) {
      const b = this.files[name]; if (!b) return null;
      const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = !!loop;
      const g = this.ctx.createGain(); g.gain.value = gain == null ? 1 : gain;
      s.connect(g); g.connect(this.master); s.start();
      return { s, g };
    },

    makeNoise(sec) {
      const len = Math.floor(this.ctx.sampleRate * sec);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048;
        d[i] = (b0 + b1 + b2 + w * 0.02) * 0.9;
      }
      return buf;
    },

    startCrowd() {
      if (!this.ready || this.crowd) return;
      if (this.files.torcida) { const f = this.playFile('torcida', 0.35, true); this.crowd = f.s; this.crowdGain = f.g; return; }
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
      const g = this.ctx.createGain(); g.gain.value = 0.0;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      g.gain.linearRampToValueAtTime(this.crowdBase || 0.16, this.ctx.currentTime + 2);
      this.crowd = src; this.crowdGain = g; this.crowdFilter = f;
    },
    stopCrowd() {
      if (!this.crowd) return;
      try { this.crowdGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.8); const c = this.crowd; setTimeout(() => { try { c.stop(); } catch (e) { /* */ } }, 900); } catch (e) { /* */ }
      this.crowd = null;
    },
    cheer(strength) {
      if (!this.ready) return;
      if (this.files.gol && strength > 0.8) this.playFile('gol', 0.8);
      if (!this.crowdGain) return;
      const t = this.ctx.currentTime, g = this.crowdGain.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
      const base = this.crowdBase || 0.16;
      g.linearRampToValueAtTime(base + 0.55 * strength, t + 0.25);
      g.linearRampToValueAtTime(base + 0.3 * strength, t + 2.2);
      g.linearRampToValueAtTime(base, t + 4.5);
      if (this.crowdFilter) { const f = this.crowdFilter.frequency; f.cancelScheduledValues(t); f.setValueAtTime(700, t); f.linearRampToValueAtTime(1100, t + 0.4); f.linearRampToValueAtTime(700, t + 3.5); }
    },
    ooh() { this.cheer(0.35); },
    // lamento da torcida (chance perdida): ruído com filtro descendo
    groan(k) {
      if (!this.ready || !this.noiseBuf) return;
      k = k == null ? 0.6 : k;
      const t = this.ctx.currentTime, src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(950, t); f.frequency.exponentialRampToValueAtTime(380, t + 1.6);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35 * k, t + 0.25); g.gain.linearRampToValueAtTime(0, t + 1.8);
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + 2);
    },
    // cântico: frases rítmicas (vogal "ô" formada por dois filtros) repetidas
    chant(k) {
      if (!this.ready || !this.noiseBuf) return;
      k = k == null ? 0.6 : k;
      const t0 = this.ctx.currentTime + 0.05, src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f1 = this.ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 430; f1.Q.value = 3;
      const f2 = this.ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 820; f2.Q.value = 4;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(f1); src.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.master);
      const beats = [0, 0.42, 0.84, 1.05, 1.26, 1.68], bar = 2.1;
      for (let r = 0; r < 4; r++) for (const b of beats) {
        const t = t0 + r * bar + b;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * k, t + 0.05); g.gain.linearRampToValueAtTime(0.12 * k, t + 0.18); g.gain.linearRampToValueAtTime(0, t + 0.3);
      }
      src.start(t0); src.stop(t0 + 4 * bar + 0.4);
    },
    // trovão (tempestade)
    thunder(k) {
      if (!this.ready || !this.noiseBuf) return;
      k = k == null ? 0.7 : k;
      const t = this.ctx.currentTime, src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9 * k, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + 3.4);
    },
    // volume base da torcida conforme a importância do jogo
    atmosphere(k) { this.crowdBase = 0.1 + 0.12 * U_clamp(k); if (this.crowdGain && this.ctx) this.crowdGain.gain.linearRampToValueAtTime(this.crowdBase, this.ctx.currentTime + 1.5); },

    whistle(kind) {
      if (!this.ready) return;
      if (this.files.apito) { this.playFile('apito', 0.6); return; }
      const n = kind === 'end' ? 3 : 1;
      const dur = kind === 'kickoff' || kind === 'half' || kind === 'end' ? 0.55 : 0.28;
      for (let i = 0; i < n; i++) this.tone(2750, dur, 0.18, i * (dur + 0.12), true);
    },
    tone(freq, dur, vol, delay, trill) {
      const t = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.setValueAtTime(vol, t + dur - 0.04); g.gain.linearRampToValueAtTime(0, t + dur);
      if (trill) {
        const l = this.ctx.createOscillator(); l.frequency.value = 38;
        const lg = this.ctx.createGain(); lg.gain.value = 140; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur);
      }
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
    },
    kick(power) {
      if (!this.ready) return;
      if (this.files.chute) { this.playFile('chute', 0.3 + power * 0.5); return; }
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.35 + power * 0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.18);
      this.burst(0.06, 1400, 0.12 + power * 0.1);
    },
    burst(dur, freq, vol) {
      const t = this.ctx.currentTime;
      const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
    },
    post() { if (!this.ready) return; this.tone(520, 0.5, 0.15); this.tone(1270, 0.35, 0.08); this.ooh(); },
    net() { if (!this.ready) return; this.burst(0.35, 900, 0.18); },
    click() { if (!this.ready) return; this.tone(900, 0.05, 0.05); }
  };
  FC.Audio = A;
})(window.FC = window.FC || {});
