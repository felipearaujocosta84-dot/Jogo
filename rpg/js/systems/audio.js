// Audio 100% sintetizado (WebAudio): efeitos e musica gerativa por area.
// Para usar arquivos reais depois: RPG.Audio.loadFile('hit', 'assets/audio/hit.ogg') substitui o efeito sintetizado.
RPG.Audio = (() => {
  let ctx = null, master, sfxGain, musicGain, noiseBuf;
  const files = {};
  let musicMode = null, musicTimer = null, nextNote = 0, step = 0, rainNode = null, ambTimer = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyVolume();
    RPG.events.on('settings', applyVolume);
  }
  function applyVolume() { if (!ctx) return; sfxGain.gain.value = RPG.Settings.data.sfx; musicGain.gain.value = RPG.Settings.data.music * 0.55; }

  function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0, dest) {
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.3, freq = 1000, q = 1, type = 'bandpass', delay = 0, dest) {
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxGain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function playFile(name) {
    const buf = files[name]; if (!buf) return false;
    const s = ctx.createBufferSource(); s.buffer = buf; s.connect(sfxGain); s.start(); return true;
  }

  const SFX = {
    swing: () => noise(0.12, 0.25, 2400, 0.8, 'bandpass'),
    swing2: () => { noise(0.16, 0.3, 1800, 0.7); tone(300, 0.1, 'triangle', 0.05, -120); },
    hit: () => { noise(0.08, 0.45, 900, 1.2); tone(140, 0.12, 'square', 0.12, -70); },
    crit: () => { noise(0.1, 0.5, 1400, 1); tone(880, 0.15, 'triangle', 0.15, 400); },
    hurt: () => { tone(220, 0.2, 'sawtooth', 0.15, -120); noise(0.1, 0.3, 600, 1); },
    block: () => { tone(1200, 0.08, 'square', 0.12, -300); tone(1800, 0.12, 'triangle', 0.1); },
    parry: () => { tone(1400, 0.2, 'triangle', 0.2, 600); tone(2100, 0.3, 'sine', 0.12); },
    dodge: () => noise(0.18, 0.2, 3500, 0.6, 'highpass'),
    special: () => { tone(400, 0.4, 'sawtooth', 0.12, 800); noise(0.4, 0.25, 2000, 0.5); tone(800, 0.5, 'sine', 0.15, 400, 0.1); },
    magic: () => { for (let i = 0; i < 5; i++) tone(600 + i * 150, 0.25, 'sine', 0.08, 0, i * 0.04); },
    enemyDie: () => { tone(300, 0.3, 'triangle', 0.18, -200); noise(0.25, 0.25, 500, 1); },
    playerDie: () => { for (let i = 0; i < 4; i++) tone(400 - i * 70, 0.4, 'triangle', 0.15, -30, i * 0.18); },
    pickup: () => { tone(880, 0.08, 'triangle', 0.15); tone(1320, 0.12, 'triangle', 0.15, 0, 0.06); },
    coin: () => { tone(1500, 0.06, 'square', 0.08); tone(2000, 0.12, 'square', 0.08, 0, 0.05); },
    chest: () => { noise(0.2, 0.2, 400, 1); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, 0, 0.15 + i * 0.07)); },
    levelup: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, 'triangle', 0.15, 0, i * 0.09)); },
    quest: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, 'sine', 0.15, 0, i * 0.12)); },
    questStart: () => { tone(659, 0.2, 'triangle', 0.12); tone(784, 0.3, 'triangle', 0.12, 0, 0.12); },
    blip: () => tone(700 + Math.random() * 120, 0.03, 'square', 0.03),
    click: () => tone(1000, 0.04, 'triangle', 0.08),
    open: () => { tone(500, 0.08, 'triangle', 0.1); tone(750, 0.1, 'triangle', 0.1, 0, 0.05); },
    close: () => { tone(750, 0.08, 'triangle', 0.1); tone(500, 0.1, 'triangle', 0.1, 0, 0.05); },
    step: () => noise(0.04, 0.05, 300 + Math.random() * 200, 1),
    splash: () => noise(0.3, 0.2, 1200, 0.5),
    door: () => { noise(0.25, 0.15, 300, 2); tone(120, 0.2, 'triangle', 0.08); },
    harvest: () => { noise(0.1, 0.2, 2500, 1); tone(660, 0.1, 'triangle', 0.08, 0, 0.05); },
    mine: () => { tone(900, 0.06, 'square', 0.12); noise(0.12, 0.3, 1500, 2); },
    slam: () => { tone(80, 0.5, 'sine', 0.4, -40); noise(0.4, 0.5, 200, 0.8, 'lowpass'); },
    howl: () => { tone(400, 1.0, 'sine', 0.12, 300); tone(600, 0.8, 'sine', 0.06, 200, 0.2); },
    arrow: () => noise(0.12, 0.15, 4000, 2),
    heal: () => { [660, 880, 1100].forEach((f, i) => tone(f, 0.3, 'sine', 0.08, 0, i * 0.06)); },
    sleep: () => { tone(330, 0.6, 'sine', 0.1); tone(262, 0.8, 'sine', 0.1, 0, 0.3); },
    error: () => tone(160, 0.15, 'square', 0.08),
  };
  function sfx(name) {
    if (!ctx) return;
    if (playFile(name)) return;
    const f = SFX[name]; if (f) try { f(); } catch (e) { }
  }

  // ---------- Musica gerativa ----------
  const MODES = {
    title: { bpm: 72, scale: [0, 2, 4, 7, 9], root: 57, pad: [0, 4, 7], wave: 'triangle', density: 0.6, bass: true },
    field: { bpm: 84, scale: [0, 2, 4, 7, 9], root: 60, pad: [0, 4, 7], wave: 'triangle', density: 0.5, bass: true },
    forest: { bpm: 76, scale: [0, 2, 3, 7, 9], root: 57, pad: [0, 3, 7], wave: 'sine', density: 0.45, bass: true },
    town: { bpm: 104, scale: [0, 2, 4, 5, 7, 9], root: 62, pad: [0, 4, 7], wave: 'square', density: 0.65, bass: true, lute: true },
    night: { bpm: 60, scale: [0, 3, 5, 7, 10], root: 55, pad: [0, 3, 7], wave: 'sine', density: 0.3, bass: false },
    cave: { bpm: 56, scale: [0, 1, 5, 7, 8], root: 50, pad: [0, 7], wave: 'sine', density: 0.25, bass: true },
    battle: { bpm: 140, scale: [0, 2, 3, 7, 8], root: 57, pad: [0, 3, 7], wave: 'sawtooth', density: 0.7, bass: true, drums: true },
    boss: { bpm: 150, scale: [0, 1, 3, 6, 7], root: 52, pad: [0, 3, 6], wave: 'sawtooth', density: 0.75, bass: true, drums: true },
    interior: { bpm: 92, scale: [0, 2, 4, 7, 9], root: 64, pad: [0, 4, 7], wave: 'triangle', density: 0.45, bass: true, lute: true },
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const prog = [0, 5, 3, 4];
  function scheduleMusic() {
    if (!ctx || !musicMode) return;
    const M = MODES[musicMode]; const spb = 60 / M.bpm / 2; // colcheias
    while (nextNote < ctx.currentTime + 0.25) {
      const bar = Math.floor(step / 8) % 4, s = step % 8;
      const chordRoot = M.root + [0, 5, 9, 7][prog[bar] % 4] - 12;
      if (s === 0) { // pad
        for (const iv of M.pad) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = mtof(chordRoot + iv + 12); g.gain.setValueAtTime(0.0001, nextNote); g.gain.linearRampToValueAtTime(0.035, nextNote + 0.4); g.gain.linearRampToValueAtTime(0.0001, nextNote + spb * 8); o.connect(g); g.connect(musicGain); o.start(nextNote); o.stop(nextNote + spb * 8 + 0.1); }
      }
      if (M.bass && (s === 0 || s === 4 || (M.drums && s % 2 === 0))) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = mtof(chordRoot - 12 + (s === 4 ? 7 : 0)); g.gain.setValueAtTime(0.12, nextNote); g.gain.exponentialRampToValueAtTime(0.001, nextNote + spb * 1.8); o.connect(g); g.connect(musicGain); o.start(nextNote); o.stop(nextNote + spb * 2); }
      if (Math.random() < M.density && (s % 2 === 0 || Math.random() < 0.4)) {
        const deg = M.scale[Math.floor(Math.random() * M.scale.length)];
        const oct = Math.random() < 0.3 ? 12 : 0;
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = M.lute ? 'triangle' : M.wave; o.frequency.value = mtof(M.root + deg + oct + (bar === 1 ? 5 : bar === 3 ? 7 : 0) * 0);
        f.type = 'lowpass'; f.frequency.value = M.wave === 'sawtooth' ? 1800 : 3000;
        const vol = M.wave === 'square' || M.wave === 'sawtooth' ? 0.035 : 0.07;
        g.gain.setValueAtTime(0.0001, nextNote); g.gain.exponentialRampToValueAtTime(vol, nextNote + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, nextNote + spb * (M.lute ? 1.5 : 3));
        o.connect(f); f.connect(g); g.connect(musicGain); o.start(nextNote); o.stop(nextNote + spb * 3 + 0.1);
      }
      if (M.drums) {
        if (s % 4 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, nextNote); o.frequency.exponentialRampToValueAtTime(40, nextNote + 0.15); g.gain.setValueAtTime(0.25, nextNote); g.gain.exponentialRampToValueAtTime(0.001, nextNote + 0.2); o.connect(g); g.connect(musicGain); o.start(nextNote); o.stop(nextNote + 0.25); }
        if (s % 4 === 2) noise(0.1, 0.12, 3000, 0.7, 'highpass', nextNote - ctx.currentTime, musicGain);
      }
      nextNote += spb; step++;
    }
  }
  function music(mode) {
    if (!ctx || mode === musicMode) return;
    musicMode = mode;
    // fade rapido
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    musicGain.gain.linearRampToValueAtTime(RPG.Settings.data.music * 0.55, ctx.currentTime + 1.5);
    nextNote = ctx.currentTime + 0.1; step = 0;
    if (!musicTimer) musicTimer = setInterval(scheduleMusic, 100);
  }
  function rain(on) {
    if (!ctx) return;
    if (on && !rainNode) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
      const g = ctx.createGain(); g.gain.value = 0.0001; g.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 2);
      s.connect(f); f.connect(g); g.connect(sfxGain); s.start(); rainNode = { s, g };
    } else if (!on && rainNode) { const r = rainNode; r.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 2); setTimeout(() => r.s.stop(), 2200); rainNode = null; }
  }
  // passaros e grilos de ambiente
  function ambient(kind) {
    if (!ctx) return;
    if (kind === 'birds') { const b = 2000 + Math.random() * 1500; for (let i = 0; i < 3; i++) tone(b + Math.random() * 300, 0.07, 'sine', 0.025, 400, i * 0.09); }
    if (kind === 'crickets') { for (let i = 0; i < 4; i++) tone(4200, 0.03, 'square', 0.008, 0, i * 0.06); }
    if (kind === 'water') noise(0.6, 0.03, 900, 0.5);
  }
  function loadFile(name, url) {
    if (!ctx) init(); if (!ctx) return;
    fetch(url).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((buf) => { files[name] = buf; }).catch(() => { });
  }
  return { init, sfx, music, rain, ambient, loadFile, get ready() { return !!ctx; } };
})();
