/* STREET CHAMPIONS — áudio: efeitos sintetizados (Web Audio), músicas procedurais,
   vozes/gritos e narrador. Arquivos reais podem substituir qualquer som (ver SC.AUDIO_FILES). */
'use strict';
(function (SC) {
  // Para usar arquivos próprios, preencha aqui. Ex.: punch: 'assets/sounds/punch.mp3'
  SC.AUDIO_FILES = {};
  // Trilha do jogo: estas músicas tocam em sequência em todas as telas (menu, seleção, história e lutas).
  // Quando uma acaba, começa a próxima; depois da última, volta para a primeira.
  SC.PLAYLIST = ['assets/music/musica1.mp3', 'assets/music/musica2.mp3', 'assets/music/musica3.mp3', 'assets/music/musica4.mp3'];

  const A = SC.Audio = {
    ctx: null, master: null, musicBus: null, sfxBus: null, voiceBus: null,
    buffers: {}, noiseBuf: null, wantMusic: false, plIdx: 0, plBufs: {}, plSrc: null, plToken: 0,
    unlocked: false,

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain(); this.master.connect(c.destination);
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      comp.connect(this.master);
      this.musicBus = c.createGain(); this.musicBus.connect(comp);
      this.sfxBus = c.createGain(); this.sfxBus.connect(comp);
      this.voiceBus = c.createGain(); this.voiceBus.connect(comp);
      // ruído branco reutilizável
      const len = c.sampleRate * 1.5;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
      this.loadFiles();
    },
    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      this.unlocked = true;
      if (this.wantMusic && !this.plSrc) this.startPlaylist();
    },
    applyVolumes() {
      if (!this.ctx) return;
      const s = SC.Save.settings;
      this.musicBus.gain.value = s.music * 0.5;
      this.sfxBus.gain.value = s.sfx;
      this.voiceBus.gain.value = s.voice;
    },
    suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },

    async loadFiles() {
      for (const [name, url] of Object.entries(SC.AUDIO_FILES)) {
        try {
          const res = await fetch(url);
          const arr = await res.arrayBuffer();
          this.buffers[name] = await this.ctx.decodeAudioData(arr);
        } catch (e) { console.warn('Áudio não carregado:', url); }
      }
    },
    playBuffer(name, bus, vol = 1, rate = 1) {
      const b = this.buffers[name]; if (!b) return false;
      const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
      const g = this.ctx.createGain(); g.gain.value = vol;
      s.connect(g); g.connect(bus); s.start();
      return true;
    },

    // ---------- blocos de síntese ----------
    env(g, t, a, peak, d, end = 0.0001) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(end, t + a + d);
    },
    osc(type, f0, f1, dur, vol, bus, delay = 0) {
      const c = this.ctx, t = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      this.env(g, t, 0.005, vol, dur);
      o.connect(g); g.connect(bus || this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
    },
    noise(dur, vol, fType, f0, f1, q = 1, bus, delay = 0) {
      const c = this.ctx, t = c.currentTime + delay;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = fType; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      const g = c.createGain(); this.env(g, t, 0.004, vol, dur);
      s.connect(f); f.connect(g); g.connect(bus || this.sfxBus);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    },

    // ---------- efeitos sonoros ----------
    sfx(name, opt = {}) {
      if (!this.ctx || !this.unlocked) return;
      if (this.playBuffer(name, this.sfxBus, opt.vol || 1)) return;
      const p = opt.pitch || 1;
      switch (name) {
        case 'whoosh': this.noise(0.16, 0.25, 'bandpass', 600 * p, 2400 * p, 1.4); break;
        case 'whooshHeavy': this.noise(0.26, 0.35, 'bandpass', 300 * p, 1600 * p, 1.2); break;
        case 'punch':
          this.osc('sine', 160 * p, 50, 0.12, 0.9); this.noise(0.08, 0.6, 'lowpass', 3000, 400, 0.7); break;
        case 'kick':
          this.osc('sine', 120 * p, 40, 0.16, 1); this.noise(0.11, 0.6, 'lowpass', 2200, 300, 0.7); break;
        case 'heavy':
          this.osc('sine', 110 * p, 35, 0.28, 1.2); this.osc('square', 90 * p, 30, 0.12, 0.25);
          this.noise(0.2, 0.8, 'lowpass', 4000, 200, 0.8); break;
        case 'block':
          this.osc('triangle', 900 * p, 600, 0.06, 0.35); this.noise(0.05, 0.4, 'highpass', 2500, 1500, 1); break;
        case 'grab': this.noise(0.12, 0.4, 'lowpass', 900, 300, 1); this.osc('sine', 200, 120, 0.1, 0.4); break;
        case 'throw': this.osc('sine', 90, 30, 0.45, 1.3); this.noise(0.35, 0.9, 'lowpass', 1800, 100, 0.8); break;
        case 'land': this.osc('sine', 80, 40, 0.1, 0.5); this.noise(0.07, 0.25, 'lowpass', 800, 200, 1); break;
        case 'step': this.noise(0.04, 0.08, 'lowpass', 600, 300, 1); break;
        case 'fire':
          this.noise(0.45, 0.55, 'bandpass', 400, 2500, 0.8); this.osc('sawtooth', 160, 420, 0.3, 0.18); break;
        case 'energy':
          this.osc('sawtooth', 220 * p, 880 * p, 0.35, 0.22); this.osc('sine', 440 * p, 1320 * p, 0.35, 0.3);
          this.noise(0.3, 0.2, 'highpass', 2000, 6000, 1); break;
        case 'charge': this.osc('sine', 150 * p, 900 * p, 0.6, 0.3); this.osc('triangle', 300 * p, 1800 * p, 0.6, 0.12); break;
        case 'zap':
          for (let i = 0; i < 4; i++) this.osc('square', 1400 - i * 250, 200, 0.07, 0.18, null, i * 0.045);
          this.noise(0.4, 0.6, 'highpass', 5000, 1200, 0.8); break;
        case 'beam': this.osc('sawtooth', 110 * p, 220 * p, 0.8, 0.3); this.noise(0.8, 0.35, 'bandpass', 1500, 3500, 2); break;
        case 'explosion':
          this.osc('sine', 90, 25, 0.8, 1.4); this.noise(0.9, 1.1, 'lowpass', 3000, 60, 0.6); break;
        case 'teleport': this.osc('sine', 1800, 200, 0.25, 0.3); this.osc('sine', 300, 2400, 0.25, 0.2, null, 0.12); break;
        case 'ring': this.osc('sine', 1567, 1567, 0.25, 0.3); this.osc('sine', 2093, 2093, 0.35, 0.25, null, 0.06); break;
        case 'spin': for (let i = 0; i < 5; i++) this.noise(0.1, 0.25, 'bandpass', 800 + i * 300, 2600, 2, null, i * 0.06); break;
        case 'stomp': this.osc('sine', 70, 20, 0.7, 1.5); this.noise(0.6, 1, 'lowpass', 1200, 40, 0.6); break;
        case 'counter': this.osc('square', 660, 660, 0.06, 0.2); this.osc('square', 990, 990, 0.1, 0.2, null, 0.07); break;
        case 'dizzy': for (let i = 0; i < 6; i++) this.osc('sine', 1200 + (i % 2) * 300, 1100, 0.1, 0.12, null, i * 0.1); break;
        case 'ko':
          this.osc('sine', 70, 20, 1.6, 1.4); this.noise(1.4, 0.9, 'lowpass', 2500, 50, 0.5);
          this.osc('sawtooth', 220, 55, 1.2, 0.2); break;
        case 'menuMove': this.osc('square', 880, 880, 0.04, 0.12); break;
        case 'menuOk': this.osc('square', 660, 660, 0.06, 0.15); this.osc('square', 1320, 1320, 0.1, 0.15, null, 0.06); break;
        case 'menuBack': this.osc('square', 520, 260, 0.1, 0.15); break;
        case 'select': this.osc('sawtooth', 220, 880, 0.3, 0.25); this.noise(0.3, 0.3, 'highpass', 3000, 8000, 1); break;
        case 'bell': [0, 0.18, 0.36].forEach((d, i) => this.osc('triangle', 1046 - i * 50, 1040, 0.9, 0.35, null, d)); break;
        case 'gong': this.osc('sine', 98, 92, 2.2, 0.8); this.osc('sine', 196, 190, 1.8, 0.3); this.osc('sine', 293, 290, 1.4, 0.2); break;
        case 'poof': this.noise(0.4, 0.6, 'bandpass', 1200, 300, 0.8); break;
        case 'twinkle': [0, 0.08, 0.16, 0.24].forEach((d, i) => this.osc('sine', 2093 + i * 300, 2093 + i * 300, 0.2, 0.15, null, d)); break;
        case 'crowd': this.noise(1.6, 0.35, 'bandpass', 900, 1300, 0.5); break;
        // capoeira: berimbau (corda percutida com a cabaça abrindo/fechando), atabaque e caxixi
        case 'berimbau':
          this.osc('triangle', 196 * p, 207 * p, 0.55, 0.45); this.osc('sine', 392 * p, 400 * p, 0.35, 0.18);
          this.noise(0.03, 0.3, 'bandpass', 2500, 1800, 3); this.noise(0.12, 0.12, 'highpass', 5000, 7000, 1, null, 0.18); break;
        case 'atabaque': this.osc('sine', 140 * p, 70, 0.25, 0.9); this.noise(0.05, 0.3, 'lowpass', 1200, 300, 1); break;
        // cutscenes
        case 'thunder': this.noise(1.8, 1, 'lowpass', 900, 40, 0.4); this.osc('sine', 55, 30, 1.6, 0.9); break;
        case 'heartbeat': this.osc('sine', 60, 45, 0.12, 0.9); this.osc('sine', 58, 42, 0.14, 0.7, null, 0.22); break;
        case 'boom': this.osc('sine', 60, 22, 1.4, 1.5); this.noise(1.2, 0.8, 'lowpass', 600, 40, 0.5); break;
        case 'wind': this.noise(2.2, 0.25, 'bandpass', 300, 700, 0.6); break;
        case 'portal': this.osc('sawtooth', 60, 240, 1.2, 0.2); this.osc('sine', 880, 110, 1.2, 0.2); this.noise(1.2, 0.3, 'bandpass', 400, 2400, 2); break;
        default: break;
      }
    },

    // Gritos sintetizados por formantes: tom e timbre por personagem
    voice(kind, pitch = 1) {
      if (!this.ctx || !this.unlocked) return;
      if (this.playBuffer('voice:' + kind, this.voiceBus, 1, pitch)) return;
      const c = this.ctx, t = c.currentTime;
      const dur = { attack: 0.18, heavy: 0.3, hurt: 0.25, ko: 0.9, special: 0.4, win: 0.7, grab: 0.2 }[kind] || 0.2;
      const base = 130 * pitch;
      const o = c.createOscillator(); o.type = 'sawtooth';
      const curve = { attack: [1.3, 0.9], heavy: [1.2, 0.8], hurt: [1.5, 0.9], ko: [1.4, 0.45], special: [1, 1.5], win: [1, 1.6], grab: [1, 0.8] }[kind] || [1, 1];
      o.frequency.setValueAtTime(base * curve[0], t);
      o.frequency.exponentialRampToValueAtTime(base * curve[1], t + dur);
      const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 7; vg.gain.value = base * 0.04;
      vib.connect(vg); vg.connect(o.frequency);
      const g = c.createGain(); this.env(g, t, 0.02, 0.5, dur);
      const formants = kind === 'hurt' || kind === 'ko' ? [[700, 8], [1100, 9], [2500, 10]] : [[800, 7], [1200, 8], [2600, 10]];
      formants.forEach(([f, q], i) => {
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * (0.9 + pitch * 0.1); bp.Q.value = q;
        const fg = c.createGain(); fg.gain.value = [1, 0.6, 0.25][i] * 2.2;
        o.connect(bp); bp.connect(fg); fg.connect(g);
      });
      g.connect(this.voiceBus);
      o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
      this.noise(dur * 0.6, 0.06, 'bandpass', 2000, 1200, 1, this.voiceBus);
    },

    // Fala de personagem (apresentação). Ordem: arquivo 'line:<id>' em SC.AUDIO_FILES → voz do sistema com o
    // timbre do lutador → grito sintetizado. Para dublagem real: SC.AUDIO_FILES['line:kairo'] = 'assets/sounds/kairo_intro.mp3'.
    line(id, text, pitch = 1) {
      if (SC.Save.settings.voice <= 0.01) return;
      if (this.ctx && this.playBuffer('line:' + id, this.voiceBus)) return;
      const ss = window.speechSynthesis;
      if (ss && SC.Save.settings.charVoices !== false) {
        try {
          ss.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'pt-BR'; u.rate = 1.02; u.pitch = SC.clamp(pitch * 0.85, 0.3, 1.6); u.volume = SC.Save.settings.voice;
          ss.speak(u); return;
        } catch (e) { /* sem voz */ }
      }
      this.voice('special', pitch);
    },

    stopLine() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* */ } },
    // som curto de "digitação" das legendas, no timbre de quem fala
    blip(pitch = 1) {
      if (!this.ctx || !this.unlocked || SC.Save.settings.voice <= 0.01) return;
      this.osc('square', 330 * pitch + Math.random() * 40, 300 * pitch, 0.03, 0.05, this.voiceBus);
    },
    // Narrador: voz do sistema (Android/Chrome) quando disponível
    announce(text) {
      if (!SC.Save.settings.announcer || SC.Save.settings.voice <= 0.01) return;
      if (this.playBuffer('announcer:' + text, this.voiceBus)) return;
      const ss = window.speechSynthesis; if (!ss) return;
      try {
        ss.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'pt-BR'; u.rate = 0.95; u.pitch = 0.55; u.volume = SC.Save.settings.voice;
        ss.speak(u);
      } catch (e) { /* sem voz disponível */ }
    },

    // ---------- música: lista de faixas em sequência ----------
    // Todas as telas pedem música pelo nome (menu, luta, história...), mas a lista toca direto, sem
    // reiniciar ao trocar de tela. Só a faixa atual e a próxima ficam decodificadas na memória.
    playMusic() {
      this.wantMusic = true;
      if (this.ctx && !this.plSrc) this.startPlaylist();
    },
    stopMusic() {
      this.wantMusic = false; this.plToken++;
      if (this.plSrc) { try { this.plSrc.stop(); } catch (e) { /* */ } this.plSrc = null; }
    },
    loadTrack(i) {
      const url = SC.PLAYLIST[i];
      if (!this.plBufs[url]) {
        this.plBufs[url] = fetch(url).then((r) => r.arrayBuffer()).then((arr) => new Promise((ok, no) => this.ctx.decodeAudioData(arr, ok, no)))
          .catch(() => { console.warn('Música não carregada:', url); return null; });
      }
      return this.plBufs[url];
    },
    startPlaylist(tries = 0) {
      const n = SC.PLAYLIST.length; if (!n || !this.ctx || tries >= n) return;
      const token = ++this.plToken, i = this.plIdx % n, first = !this.plStarted;
      this.plSrc = 'loading';
      this.loadTrack(i).then((buf) => {
        if (token !== this.plToken) return;
        if (!buf) { this.plIdx = i + 1; this.startPlaylist(tries + 1); return; }
        // libera as faixas que não são a atual nem a próxima
        const keep = [SC.PLAYLIST[i], SC.PLAYLIST[(i + 1) % n]];
        for (const u of Object.keys(this.plBufs)) if (!keep.includes(u)) delete this.plBufs[u];
        const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
        s.buffer = buf;
        g.gain.setValueAtTime(first ? 0 : 1, c.currentTime);
        if (first) g.gain.linearRampToValueAtTime(1, c.currentTime + 0.8);
        s.connect(g); g.connect(this.musicBus);
        s.onended = () => { if (token !== this.plToken) return; this.plSrc = null; this.plIdx = i + 1; if (this.wantMusic) this.startPlaylist(); };
        s.start(); this.plSrc = s; this.plStarted = true;
        this.loadTrack((i + 1) % n); // já prepara a próxima
      });
    },
  };
})(window.SC);
