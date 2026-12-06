/* STREET CHAMPIONS — áudio: efeitos sintetizados (Web Audio), músicas procedurais,
   vozes/gritos e narrador. Arquivos reais podem substituir qualquer som (ver SC.AUDIO_FILES). */
'use strict';
(function (SC) {
  // Para usar arquivos próprios, preencha aqui. Ex.: punch: 'assets/sounds/punch.mp3', 'music:city': 'assets/music/city.mp3'
  // Trilha do jogo: um único tema em loop em todas as telas (menu, seleção, história e lutas).
  // Sem o arquivo, volta às músicas procedurais de TRACKS.
  SC.AUDIO_FILES = { 'music:tema': 'assets/music/tema.mp3' };
  const THEME = 'music:tema';

  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // Trilhas: tempo, tonalidade (nota MIDI), escala, progressão de acordes (graus), estilo
  const TRACKS = {
    menu:        { bpm: 112, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], lead: 'sawtooth', drums: 'rock', arp: [0, 2, 4, 7] },
    select:      { bpm: 128, root: 47, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 0, 5, 6], lead: 'square', drums: 'four', arp: [0, 4, 2, 4] },
    city:        { bpm: 138, root: 40, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 6, 4], lead: 'sawtooth', drums: 'rock', arp: [0, 2, 4, 2, 7, 4] },
    temple:      { bpm: 120, root: 50, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 1, 0, 6], lead: 'triangle', drums: 'tribal', arp: [0, 2, 4, 6] },
    castle:      { bpm: 132, root: 38, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 3, 4, 0], lead: 'square', drums: 'rock', arp: [0, 4, 7, 4] },
    forest:      { bpm: 108, root: 52, scale: [0, 2, 4, 7, 9], prog: [0, 3, 1, 2], lead: 'triangle', drums: 'soft', arp: [0, 1, 2, 3, 4] },
    underground: { bpm: 146, root: 36, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 0, 1, 6], lead: 'sawtooth', drums: 'four', arp: [0, 3, 1, 4] },
    boss:        { bpm: 152, root: 37, scale: [0, 1, 3, 5, 6, 8, 10], prog: [0, 1, 0, 4], lead: 'sawtooth', drums: 'four', arp: [0, 2, 4, 6, 4, 2] },
    story:       { bpm: 84,  root: 45, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], lead: 'triangle', drums: 'none', arp: [0, 2, 4] },
    tension:     { bpm: 96,  root: 38, scale: [0, 1, 3, 5, 6, 8, 10], prog: [0, 1, 0, 1], lead: 'sawtooth', drums: 'tribal', arp: [0, 1, 0, 3] },
    sad:         { bpm: 70,  root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], lead: 'triangle', drums: 'none', arp: [0, 2, 4, 2] },
    ending:      { bpm: 100, root: 48, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4], lead: 'triangle', drums: 'soft', arp: [0, 2, 4, 7, 4, 2] },
    victory:     { bpm: 124, root: 48, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 4, 0], lead: 'square', drums: 'four', arp: [0, 2, 4, 7] },
  };

  const A = SC.Audio = {
    ctx: null, master: null, musicBus: null, sfxBus: null, voiceBus: null,
    buffers: {}, noiseBuf: null, track: null, step: 0, nextTime: 0, timer: null, musicName: null,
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
          // o tema terminou de carregar com a música procedural já tocando: troca por ele
          if (name === THEME && this.musicName && !this.fileMusic) { const n = this.musicName; this.stopMusic(); this.playMusic(n); }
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

    // ---------- música procedural ----------
    // O tema em mp3 toca nos menus. Nas lutas, cada arena tem a sua trilha (ou o tema, se escolhido nas
    // configurações); cutscenes usam a trilha da história e os chefes a trilha de chefe.
    useTheme(name) {
      if (['menu', 'select', 'title'].includes(name)) return true;
      if (['story', 'boss', 'tension', 'sad', 'victory', 'ending'].includes(name)) return false;
      return (SC.Save.settings.fightMusic || 'arena') === 'tema';
    },
    playMusic(name) {
      if (this.buffers[THEME] && this.ctx && this.useTheme(name)) {
        // tema único: troca de tela não reinicia a música
        if (this.fileMusic && this.fileKey === THEME) { this.musicName = name; return; }
        this.stopMusic(); this.musicName = name;
        const s = this.ctx.createBufferSource(); s.buffer = this.buffers[THEME]; s.loop = true;
        const g = this.ctx.createGain(); g.gain.setValueAtTime(0, this.ctx.currentTime); g.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 0.8);
        s.connect(g); g.connect(this.musicBus); s.start(); this.fileMusic = s; this.fileKey = THEME; return;
      }
      if (this.musicName === name && (this.fileKey !== THEME || !this.fileMusic)) return;
      this.stopMusic();
      this.musicName = name;
      if (!this.ctx) return;
      if (this.buffers['music:' + name]) {
        const s = this.ctx.createBufferSource(); s.buffer = this.buffers['music:' + name]; s.loop = true;
        s.connect(this.musicBus); s.start(); this.fileMusic = s; return;
      }
      this.track = TRACKS[name] || TRACKS.menu;
      this.step = 0; this.nextTime = this.ctx.currentTime + 0.1;
      this.timer = setInterval(() => this.schedule(), 30);
    },
    stopMusic() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null; this.track = null; this.musicName = null;
      if (this.fileMusic) { try { this.fileMusic.stop(); } catch (e) { /* */ } this.fileMusic = null; this.fileKey = null; }
    },
    schedule() {
      if (!this.track || !this.ctx || this.ctx.state !== 'running') return;
      const tr = this.track, sixteenth = 60 / tr.bpm / 4;
      while (this.nextTime < this.ctx.currentTime + 0.15) {
        this.playStep(tr, this.step, this.nextTime, sixteenth);
        this.nextTime += sixteenth; this.step++;
      }
    },
    deg(tr, d) { const n = tr.scale.length; const o = Math.floor(d / n); return tr.root + tr.scale[((d % n) + n) % n] + o * 12; },
    tone(type, freq, t, dur, vol, cutoff) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      if (cutoff) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); f.connect(g); }
      else o.connect(g);
      g.connect(this.musicBus); o.start(t); o.stop(t + dur + 0.02);
    },
    drum(kind, t) {
      const c = this.ctx;
      if (kind === 'k') {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
        g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.2);
      } else {
        const s = c.createBufferSource(); s.buffer = this.noiseBuf;
        const f = c.createBiquadFilter(); f.type = kind === 'h' ? 'highpass' : 'bandpass';
        f.frequency.value = kind === 'h' ? 7000 : kind === 't' ? 300 : 1800;
        const g = c.createGain(); const d = kind === 'h' ? 0.04 : 0.14; const v = kind === 'h' ? 0.18 : 0.45;
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        s.connect(f); f.connect(g); g.connect(this.musicBus); s.start(t, Math.random()); s.stop(t + d + 0.02);
      }
    },
    playStep(tr, step, t, s16) {
      const bar = Math.floor(step / 16), pos = step % 16;
      const chord = tr.prog[bar % tr.prog.length];
      const phrase = Math.floor(bar / tr.prog.length) % 4;
      // baixo
      if (pos % 4 === 0 || (tr.drums === 'rock' && pos % 4 === 3 && pos > 8)) {
        this.tone('sawtooth', NOTE(this.deg(tr, chord) - 12), t, s16 * 3, 0.16, 500);
      }
      // pad
      if (pos === 0) [0, 2, 4].forEach((i) => this.tone('triangle', NOTE(this.deg(tr, chord + i)), t, s16 * 15, 0.035));
      // arpejo / melodia
      if (pos % 2 === 0 && phrase !== 3) {
        const a = tr.arp[(pos / 2 + bar) % tr.arp.length];
        this.tone(tr.lead, NOTE(this.deg(tr, chord + a) + 12), t, s16 * 1.6, tr.lead === 'triangle' ? 0.09 : 0.05, 2600);
      }
      if (phrase >= 2 && (pos === 0 || pos === 6 || pos === 10)) {
        const m = [4, 6, 7, 9][(bar + pos) % 4];
        this.tone('square', NOTE(this.deg(tr, chord + m) + 12), t, s16 * 3, 0.04, 3000);
      }
      // bateria
      const d = tr.drums;
      if (d === 'none') return;
      if (d === 'soft') { if (pos === 0 || pos === 10) this.drum('k', t); if (pos % 4 === 2) this.drum('h', t); return; }
      if (d === 'tribal') { if (pos % 4 === 0) this.drum('k', t); if (pos === 6 || pos === 14 || pos === 11) this.drum('t', t); if (pos % 2 === 1) this.drum('h', t); return; }
      if (d === 'four') { if (pos % 4 === 0) this.drum('k', t); if (pos === 4 || pos === 12) this.drum('s', t); if (pos % 2 === 0) this.drum('h', t); return; }
      if (pos === 0 || pos === 7 || pos === 10) this.drum('k', t);
      if (pos === 4 || pos === 12) this.drum('s', t);
      if (pos % 2 === 0) this.drum('h', t);
    },
  };
})(window.SC);
