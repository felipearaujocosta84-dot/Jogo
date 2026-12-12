/* Sons sintetizados com WebAudio (nenhum arquivo externo) + trilha chiptune simples. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  let ac = null, master = null, sfxGain = null, musGain = null, noiseBuf = null;
  const A = { enabled: true, music: true, loops: {} };

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
    musGain = ac.createGain(); musGain.gain.value = 0.22; musGain.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  A.init = init;

  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function noise(dur, f0, f1, peak, type, q) {
    const t = ac.currentTime, s = ac.createBufferSource(); s.buffer = noiseBuf;
    const fl = ac.createBiquadFilter(); fl.type = type || 'lowpass'; fl.Q.value = q || 1;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain(); env(g, t, 0.005, peak, dur);
    s.connect(fl); fl.connect(g); g.connect(sfxGain); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function tone(type, f0, f1, dur, peak, delay) {
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain(); env(g, t, 0.006, peak, dur);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.05);
  }

  const SFX = {
    hitL() { noise(0.09, 2400, 500, 0.5); tone('square', 220, 90, 0.06, 0.15); },
    hitM() { noise(0.14, 1800, 300, 0.6); tone('square', 160, 60, 0.1, 0.2); },
    hitH() { noise(0.28, 1400, 120, 0.8); tone('sawtooth', 120, 40, 0.22, 0.3); },
    block() { tone('triangle', 900, 600, 0.06, 0.25); noise(0.05, 5000, 2000, 0.2, 'highpass'); },
    whoosh() { noise(0.14, 600, 3000, 0.22, 'bandpass', 2); },
    dash() { noise(0.25, 300, 2400, 0.3, 'bandpass', 1.5); },
    vanish() { tone('sine', 1400, 300, 0.12, 0.2); noise(0.1, 4000, 8000, 0.15, 'highpass'); },
    blast() { tone('square', 900, 200, 0.14, 0.18); noise(0.12, 3000, 800, 0.2, 'bandpass', 3); },
    beamCharge() { tone('sawtooth', 110, 440, 0.6, 0.12); tone('sine', 220, 880, 0.6, 0.12); },
    beamFire() { noise(1.2, 900, 300, 0.5, 'lowpass', 2); tone('sawtooth', 90, 60, 1.2, 0.25); },
    explode() { noise(0.9, 900, 40, 0.9); tone('sine', 90, 30, 0.6, 0.5); },
    bigExplode() { noise(1.6, 1200, 30, 1); tone('sine', 70, 20, 1.2, 0.7); tone('sawtooth', 50, 25, 1, 0.2); },
    land() { noise(0.12, 500, 80, 0.4); },
    crash() { noise(0.5, 1500, 60, 0.8); tone('square', 80, 30, 0.3, 0.3); },
    charge() { tone('sawtooth', 80 + Math.random() * 10, 160, 0.2, 0.06); noise(0.2, 300, 900, 0.08, 'bandpass', 4); },
    transform() { tone('sawtooth', 60, 600, 1.4, 0.25); tone('square', 120, 1200, 1.4, 0.1); noise(1.4, 200, 3000, 0.3, 'bandpass', 1); },
    flash() { tone('sine', 2000, 400, 0.4, 0.2); noise(0.6, 8000, 500, 0.4, 'highpass'); },
    cine() { tone('square', 440, 440, 0.08, 0.2); tone('square', 660, 660, 0.08, 0.2, 0.09); tone('square', 880, 880, 0.2, 0.2, 0.18); noise(0.5, 400, 4000, 0.3, 'bandpass', 1); },
    menu() { tone('square', 660, 660, 0.05, 0.12); },
    ok() { tone('square', 660, 990, 0.1, 0.15); },
    back() { tone('square', 440, 220, 0.1, 0.12); },
    ko() { tone('sawtooth', 300, 40, 1.2, 0.3); noise(1, 1500, 60, 0.6); },
    clash() { noise(0.2, 2000, 600, 0.3, 'bandpass', 3); tone('square', 150 + Math.random() * 60, 100, 0.15, 0.1); },
    announce() { tone('square', 330, 330, 0.1, 0.18); tone('square', 494, 494, 0.25, 0.18, 0.11); }
  };
  A.play = function (name) {
    if (!A.enabled || !ac || ac.state !== 'running') return;
    const f = SFX[name]; if (f) try { f(); } catch (e) { /* ignora */ }
  };

  // ---------- música: sequenciador simples ----------
  let musTimer = null, step = 0, nextT = 0, song = null;
  const SONGS = {
    battle: { bpm: 152, bass: [36, 36, 48, 36, 39, 39, 51, 39, 41, 41, 53, 41, 43, 43, 46, 47], lead: [72, 0, 75, 0, 79, 77, 75, 0, 74, 0, 72, 70, 72, 0, 0, 0, 72, 0, 75, 0, 79, 82, 84, 0, 82, 79, 77, 75, 74, 0, 0, 0] },
    menu: { bpm: 110, bass: [40, 0, 47, 0, 45, 0, 43, 0, 40, 0, 47, 0, 48, 0, 47, 0], lead: [64, 0, 67, 71, 0, 69, 67, 0, 64, 0, 62, 64, 0, 0, 0, 0, 64, 0, 67, 71, 0, 74, 72, 71, 69, 0, 67, 69, 71, 0, 0, 0] }
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function note(type, m, t, dur, vol) {
    if (!m) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = mtof(m);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musGain); o.start(t); o.stop(t + dur + 0.02);
  }
  function schedule() {
    if (!ac || !song) return;
    const sp = 60 / song.bpm / 2;
    while (nextT < ac.currentTime + 0.15) {
      if (A.music && A.enabled) {
        note('triangle', song.bass[step % song.bass.length], nextT, sp * 0.9, 0.5);
        note('square', song.lead[step % song.lead.length], nextT, sp * 0.8, 0.12);
        if (step % 4 === 0) { // bumbo
          const o = ac.createOscillator(), g = ac.createGain();
          o.frequency.setValueAtTime(140, nextT); o.frequency.exponentialRampToValueAtTime(40, nextT + 0.1);
          g.gain.setValueAtTime(0.6, nextT); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.12);
          o.connect(g); g.connect(musGain); o.start(nextT); o.stop(nextT + 0.15);
        }
      }
      step++; nextT += sp;
    }
  }
  A.music_play = function (name) {
    if (!ac) return;
    if (song === SONGS[name]) return;
    song = SONGS[name]; step = 0; nextT = ac.currentTime + 0.05;
    if (!musTimer) musTimer = setInterval(schedule, 50);
  };
  A.music_stop = function () { song = null; };
  A.suspend = function () { if (ac && ac.state === 'running') ac.suspend(); };
  A.resume = function () { if (ac && ac.state === 'suspended') ac.resume(); };

  KA.Audio = A;
})();
