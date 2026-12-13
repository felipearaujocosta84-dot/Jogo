/* Áudio: efeitos sonoros sintetizados (Web Audio), trilha procedural por arena e o tema em arquivo
   (assets/musica/tema.mp3), tocado no título/menus e nas arenas que pedem { arquivo }. */
(function () {
  const A = G.audio = {};
  let ctx = null, mestre, busMusica, busEfeitos, ruido;
  let seq = null;
  let faixa = null, faixaAtiva = false; // tema em arquivo (HTMLAudioElement: funciona também em file:// no APK)
  G.MUSICA_TEMA = { arquivo: 'assets/musica/tema.mp3' };
  const volFaixa = () => Math.max(0, Math.min(1, (G.config.volumeMusica / 10) * 0.6));
  function tocarArquivo(src) {
    if (!faixa) { faixa = new Audio(); faixa.loop = true; faixa.preload = 'auto'; }
    faixa.volume = volFaixa();
    const mesma = faixa.getAttribute('src') === src;
    if (!mesma) faixa.src = src;
    faixaAtiva = true;
    if (faixa.paused) { const p = faixa.play(); if (p && p.catch) p.catch(() => {}); }
  }

  A.iniciar = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    mestre = ctx.createGain(); mestre.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    mestre.connect(comp); comp.connect(ctx.destination);
    busMusica = ctx.createGain(); busMusica.connect(mestre);
    busEfeitos = ctx.createGain(); busEfeitos.connect(mestre);
    A.aplicarVolumes();
    const n = ctx.sampleRate * 1.5;
    ruido = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  };

  A.aplicarVolumes = function () {
    if (!ctx) return;
    busMusica.gain.value = (G.config.volumeMusica / 10) * 0.32;
    busEfeitos.gain.value = (G.config.volumeEfeitos / 10) * 0.75;
    if (faixa) faixa.volume = volFaixa();
  };

  A.pausar = function (p) {
    if (ctx) { if (p) ctx.suspend(); else ctx.resume(); }
    if (faixa && faixaAtiva) { if (p) faixa.pause(); else { const r = faixa.play(); if (r && r.catch) r.catch(() => {}); } }
  };

  function env(g, t, a, pico, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function osc(tipo, f0, f1, dur, vol, destino, atraso) {
    const t = ctx.currentTime + (atraso || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, 0.005, vol, dur);
    o.connect(g); g.connect(destino || busEfeitos);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function chiado(dur, vol, filtro, f0, f1, q, destino, atraso) {
    const t = ctx.currentTime + (atraso || 0);
    const s = ctx.createBufferSource(); s.buffer = ruido;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = filtro; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); env(g, t, 0.004, vol, dur);
    s.connect(f); f.connect(g); g.connect(destino || busEfeitos);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  const SONS = {
    leve() { chiado(0.09, 0.35, 'bandpass', 2500, 900, 1.2); },
    pesado() { chiado(0.18, 0.5, 'bandpass', 1800, 300, 0.9); },
    corte() { chiado(0.16, 0.45, 'highpass', 6000, 1500, 0.7); osc('sawtooth', 1400, 500, 0.08, 0.05); },
    acerto() { osc('square', 180, 50, 0.12, 0.45); chiado(0.1, 0.5, 'lowpass', 3000, 400, 0.8); },
    acertoForte() { osc('square', 140, 35, 0.25, 0.6); chiado(0.25, 0.7, 'lowpass', 4000, 200, 0.8); osc('sine', 70, 30, 0.3, 0.6); },
    bloqueio() { osc('triangle', 1300, 900, 0.08, 0.3); osc('square', 2600, 2000, 0.05, 0.08); chiado(0.06, 0.25, 'highpass', 4000, 3000); },
    perfeito() { osc('sine', 1568, 1568, 0.5, 0.35); osc('sine', 2093, 2093, 0.6, 0.25, null, 0.05); },
    fogo() { chiado(0.45, 0.55, 'lowpass', 2500, 250, 1.5); osc('sawtooth', 90, 40, 0.3, 0.15); },
    gelo() { for (let i = 0; i < 4; i++) osc('sine', 1800 + i * 450, 2600 + i * 300, 0.2, 0.09, null, i * 0.03); chiado(0.3, 0.3, 'highpass', 5000, 8000); },
    agua() { chiado(0.4, 0.45, 'bandpass', 600, 2500, 2); osc('sine', 300, 900, 0.25, 0.12); },
    luz() { osc('sine', 880, 1760, 0.35, 0.2); osc('triangle', 1320, 2640, 0.35, 0.12, null, 0.04); },
    sombra() { osc('sawtooth', 300, 60, 0.35, 0.2); chiado(0.3, 0.3, 'bandpass', 900, 200, 3); },
    energia() { osc('sawtooth', 200, 900, 0.25, 0.15); osc('square', 400, 1800, 0.25, 0.06); },
    explosao() { chiado(0.7, 0.8, 'lowpass', 1800, 80, 0.7); osc('sine', 90, 25, 0.6, 0.7); },
    pulo() { osc('square', 220, 520, 0.09, 0.08); },
    esquiva() { chiado(0.14, 0.35, 'bandpass', 800, 4000, 2); },
    teleporte() { osc('sine', 2000, 200, 0.18, 0.2); chiado(0.15, 0.3, 'highpass', 3000, 9000); },
    carregar() { osc('sawtooth', 110, 220, 0.3, 0.05); chiado(0.3, 0.12, 'bandpass', 400, 1200, 3); },
    super() { osc('sawtooth', 80, 1200, 0.9, 0.22); osc('square', 160, 2400, 0.9, 0.08); chiado(0.9, 0.3, 'bandpass', 300, 5000, 2); },
    queda() { osc('sine', 120, 40, 0.25, 0.5); chiado(0.2, 0.4, 'lowpass', 900, 100); },
    ko() { osc('sine', 110, 20, 1.6, 0.8); chiado(1.2, 0.6, 'lowpass', 2000, 60, 0.5); osc('sawtooth', 220, 30, 1.2, 0.2); },
    menu() { osc('square', 660, 660, 0.05, 0.08); },
    confirmar() { osc('square', 660, 660, 0.06, 0.1); osc('square', 990, 990, 0.1, 0.1, null, 0.06); },
    voltar() { osc('square', 440, 300, 0.1, 0.08); },
    anuncio() { osc('sawtooth', 220, 220, 0.5, 0.12); osc('sawtooth', 330, 330, 0.5, 0.1); osc('sine', 110, 110, 0.6, 0.3); },
    gongo() { osc('sine', 98, 92, 2.2, 0.5); osc('sine', 196, 190, 1.8, 0.2); osc('sine', 293, 280, 1.4, 0.12); }
  };

  A.tocar = function (nome) {
    if (!ctx || !SONS[nome]) return;
    try { SONS[nome](); } catch (e) { /* ignora */ }
  };

  /* ---------- Música procedural ---------- */
  const ESCALAS = {
    menor: [0, 2, 3, 5, 7, 8, 10], frigio: [0, 1, 3, 5, 7, 8, 10], harmonica: [0, 2, 3, 5, 7, 8, 11],
    pentatonica: [0, 3, 5, 7, 10, 12, 15]
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function nota(tipo, freq, t, dur, vol, filtroF) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.value = freq;
    let saida = o;
    if (filtroF) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtroF; o.connect(f); saida = f; }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    saida.connect(g); g.connect(busMusica);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function bumbo(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g); g.connect(busMusica); o.start(t); o.stop(t + 0.3);
  }
  function caixa(t, vol) {
    const s = ctx.createBufferSource(); s.buffer = ruido;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = vol > 0.2 ? 1200 : 7000;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + (vol > 0.2 ? 0.18 : 0.04));
    s.connect(f); f.connect(g); g.connect(busMusica); s.start(t, Math.random()); s.stop(t + 0.2);
  }

  A.musica = function (def) {
    if (def && def.arquivo) { // tema em arquivo: se já está tocando, continua de onde estava
      if (seq) { clearTimeout(seq.timer); seq = null; }
      tocarArquivo(def.arquivo);
      return;
    }
    A.pararMusica();
    if (!ctx || !def) return;
    const esc = ESCALAS[def.escala] || ESCALAS.menor;
    const rnd = G.util.semente(def.tom * 977 + def.bpm);
    const passo = 60 / def.bpm / 4;
    const prog = [0, 5, 3, 4].map((i) => esc[i % esc.length]);
    const arp = []; for (let i = 0; i < 16; i++) arp.push(esc[Math.floor(rnd() * esc.length)] + (rnd() < 0.3 ? 12 : 0));
    const ritmoBaixo = []; for (let i = 0; i < 16; i++) ritmoBaixo.push(i % 4 === 0 || rnd() < 0.3);
    const calmo = !!def.calmo;
    seq = { proximo: ctx.currentTime + 0.1, passo: 0, timer: null };
    const s = seq;
    function agendar() {
      if (seq !== s) return;
      while (s.proximo < ctx.currentTime + 0.15) {
        const i = s.passo % 16, compasso = Math.floor(s.passo / 16) % 4, t = s.proximo;
        const raiz = def.tom + prog[compasso];
        if (!calmo) {
          if (i % 4 === 0) bumbo(t);
          if (i === 4 || i === 12) caixa(t, 0.35);
          if (i % 2 === 1) caixa(t, 0.06);
          if (ritmoBaixo[i]) nota('sawtooth', hz(raiz - 12), t, passo * 1.8, 0.22, 500);
          if (s.passo % 64 >= 16) nota('square', hz(raiz + 12 + arp[i]), t, passo * 0.9, 0.05, 2200);
        } else {
          if (i % 8 === 0) nota('triangle', hz(raiz - 12), t, passo * 7, 0.2, 800);
          if (i % 2 === 0) nota('sine', hz(raiz + 12 + arp[i]), t, passo * 3, 0.06);
        }
        if (i === 0) {
          [0, 3, 7].forEach((iv) => nota('triangle', hz(raiz + iv + (esc[2] === 3 ? 0 : 0)), t, passo * 15, calmo ? 0.05 : 0.035, 1200));
        }
        s.proximo += passo; s.passo++;
      }
      s.timer = setTimeout(agendar, 40);
    }
    agendar();
  };
  A.pararMusica = function () {
    if (seq) { clearTimeout(seq.timer); seq = null; }
    if (faixa && faixaAtiva) { faixa.pause(); faixaAtiva = false; }
  };
})();
