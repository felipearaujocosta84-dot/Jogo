// Fundo ilustrado do menu principal: vale nevado ao entardecer (ceu cinza-rosado, montanhas, castelo do
// reino ao longe, florestas de pinheiros nevados em camadas com neblina, colina com galhos secos), pintado
// uma vez num canvas fora da tela, mais uma camada animada leve (neve caindo em 3 profundidades e neblina).
// Para quando o titulo some.
RPG.TitleBG = (() => {
  let cv, g, bg, clouds, fog, W = 0, H = 0, dpr = 1, raf = 0, last = 0, t = 0, stars = [], motes = [], flags = [], lit = [];
  const U = RPG.util;
  const R = (seed) => U.seeded(seed);

  function ridge(r, w, base, amp, rough, steps) {
    const pts = [], ph = [r() * 6, r() * 6, r() * 6];
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * w;
      const y = base - amp * (0.55 * Math.sin(x / w * 5.1 + ph[0]) * 0.5 + 0.5 * Math.abs(Math.sin(x / w * 11.3 + ph[1])) + 0.25 * Math.sin(x / w * 23 + ph[2])) - (r() - 0.5) * rough;
      pts.push([x, y]);
    }
    return pts;
  }
  function fillRidge(c, pts, h, fill) { c.beginPath(); c.moveTo(0, h); for (const [x, y] of pts) c.lineTo(x, y); c.lineTo(pts[pts.length - 1][0], h); c.closePath(); c.fillStyle = fill; c.fill(); }
  // pinheiro com camadas de galhos serrilhados (os grandes ganham mais camadas e borda iluminada)
  function pine(c, x, y, h, col, rim) {
    const tiers = h > 120 ? 7 : h > 50 ? 5 : 3, w = h * 0.36;
    c.fillStyle = col; c.fillRect(x - h * 0.03, y - h * 0.18, h * 0.06, h * 0.18);
    for (let k = 0; k < tiers; k++) {
      const f = k / tiers, yb = y - h * 0.12 - f * h * 0.78, ww = w * (1 - f * 0.85), th = h * 0.3 * (1 - f * 0.4), teeth = 3 + (tiers > 3 ? 2 : 0);
      c.beginPath(); c.moveTo(x, yb - th);
      for (let i = 0; i <= teeth; i++) { const u = i / teeth, xx = x + ww * (u * 2 - 1); c.lineTo(xx, yb + (i % 2 ? -th * 0.12 : th * 0.06)); }
      c.closePath(); c.fillStyle = col; c.fill();
      if (rim) { c.strokeStyle = rim; c.lineWidth = Math.max(1, h * 0.006); c.beginPath(); c.moveTo(x, yb - th); c.lineTo(x + ww, yb + th * 0.06); c.stroke(); }
    }
  }
  function roundTree(c, x, y, h, col) { c.fillStyle = col; c.fillRect(x - h * 0.05, y - h * 0.35, h * 0.1, h * 0.35); c.beginPath(); c.arc(x, y - h * 0.62, h * 0.32, 0, 7); c.arc(x - h * 0.2, y - h * 0.48, h * 0.24, 0, 7); c.arc(x + h * 0.2, y - h * 0.5, h * 0.25, 0, 7); c.fill(); }

  function castle(c, cx, by, s) {
    // silhueta do castelo, contra o por do sol, com borda iluminada e janelas acesas
    const body = '#2a2140', face = '#3a2e52', rim = 'rgba(255,190,130,0.55)';
    const tower = (x, w, h, roof) => {
      c.fillStyle = body; c.fillRect(x - w / 2, by - h, w, h);
      c.fillStyle = face; c.fillRect(x - w / 2, by - h, w * 0.45, h);
      c.fillStyle = rim; c.fillRect(x + w / 2 - 1.5 * s, by - h, 1.5 * s, h);
      if (roof) { c.fillStyle = '#3d2348'; c.beginPath(); c.moveTo(x - w * 0.62, by - h); c.lineTo(x, by - h - roof); c.lineTo(x + w * 0.62, by - h); c.closePath(); c.fill(); c.fillStyle = rim; c.beginPath(); c.moveTo(x, by - h - roof); c.lineTo(x + w * 0.62, by - h); c.lineTo(x + w * 0.48, by - h); c.closePath(); c.fill(); flags.push([x, by - h - roof, s]); }
      else { c.fillStyle = body; for (let i = 0; i < 4; i++) c.fillRect(x - w / 2 + i * w / 3.5, by - h - 4 * s, w / 7, 4 * s); }
      for (let i = 0; i < Math.floor(h / (14 * s)); i++) if ((i + Math.round(x)) % 3 !== 0) lit.push([x - w * 0.12 + (i % 2) * w * 0.2, by - h + 10 * s + i * 13 * s, 2.4 * s, 4 * s]);
    };
    // muralha com ameias
    c.fillStyle = body; c.fillRect(cx - 60 * s, by - 26 * s, 120 * s, 26 * s);
    for (let i = 0; i < 12; i++) c.fillRect(cx - 60 * s + i * 10.4 * s, by - 31 * s, 6 * s, 5 * s);
    c.fillStyle = '#1a1428'; c.beginPath(); c.arc(cx, by - 8 * s, 8 * s, Math.PI, 0); c.fillRect(cx - 8 * s, by - 8 * s, 16 * s, 8 * s); c.fill(); // portao
    tower(cx - 58 * s, 16 * s, 46 * s, 20 * s); tower(cx + 58 * s, 16 * s, 46 * s, 20 * s);
    tower(cx - 26 * s, 18 * s, 64 * s, 0); tower(cx + 26 * s, 18 * s, 60 * s, 0);
    tower(cx, 26 * s, 92 * s, 34 * s); // torre de menagem
    tower(cx + 12 * s, 10 * s, 104 * s, 22 * s);
  }

  // pinheiro nevado: camadas serrilhadas com neve por cima de cada galho
  function snowyPine(c, x, y, h, col, snow, r) {
    const tiers = h > 120 ? 7 : h > 50 ? 5 : 4, w = h * 0.3;
    c.fillStyle = col; c.fillRect(x - h * 0.025, y - h * 0.16, h * 0.05, h * 0.16);
    for (let k = 0; k < tiers; k++) {
      const f = k / tiers, yb = y - h * 0.1 - f * h * 0.8, ww = w * (1 - f * 0.82), th = h * 0.26 * (1 - f * 0.35);
      c.beginPath(); c.moveTo(x, yb - th); c.lineTo(x + ww, yb); c.lineTo(x + ww * 0.55, yb - th * 0.08); c.lineTo(x + ww * 0.3, yb + th * 0.04); c.lineTo(x - ww * 0.3, yb + th * 0.04); c.lineTo(x - ww * 0.55, yb - th * 0.08); c.lineTo(x - ww, yb); c.closePath();
      c.fillStyle = col; c.fill();
      if (snow) { // neve: faixa clara no alto de cada camada, mais grossa do lado do ceu
        c.beginPath(); c.moveTo(x, yb - th); c.lineTo(x + ww * 0.92, yb - th * 0.05); c.lineTo(x + ww * 0.5, yb - th * 0.3 - r() * th * 0.1); c.lineTo(x, yb - th * 0.55); c.lineTo(x - ww * 0.55, yb - th * 0.25); c.lineTo(x - ww * 0.9, yb - th * 0.08); c.closePath();
        c.fillStyle = snow; c.fill();
      }
    }
    if (snow) { c.fillStyle = snow; c.beginPath(); c.moveTo(x, y - h * 0.94); c.lineTo(x + h * 0.02, y - h * 0.86); c.lineTo(x - h * 0.02, y - h * 0.86); c.fill(); }
  }
  function haze(c, a, y0, y1, col) { const g2 = c.createLinearGradient(0, y0, 0, y1); g2.addColorStop(0, `rgba(${col},0)`); g2.addColorStop(0.55, `rgba(${col},${a})`); g2.addColorStop(1, `rgba(${col},${a * 0.6})`); c.fillStyle = g2; c.fillRect(0, y0, W, y1 - y0); }

  function paint() {
    const c = bg.getContext('2d'), hz = H * 0.62;
    flags = []; lit = [];
    // ceu de inverno ao entardecer: cinza frio em cima, rosado perto do horizonte
    const sky = c.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#4c4a52'); sky.addColorStop(0.35, '#6f6a70'); sky.addColorStop(0.7, '#a8979a'); sky.addColorStop(1, '#cdb6b0');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // brilho do sol escondido pela neblina (direita)
    const sx = W * 0.83, sy = hz - H * 0.03;
    let gl = c.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.55);
    gl.addColorStop(0, 'rgba(240,150,120,0.75)'); gl.addColorStop(0.18, 'rgba(220,120,110,0.4)'); gl.addColorStop(0.5, 'rgba(180,120,130,0.12)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    // faixas de nuvem pesadas
    const cr = R(5);
    for (let i = 0; i < 14; i++) { const y = H * (0.05 + cr() * 0.4), w = W * (0.3 + cr() * 0.5), x = cr() * W, hh = H * (0.03 + cr() * 0.05); const gc = c.createRadialGradient(x, y, 0, x, y, w * 0.5); gc.addColorStop(0, `rgba(${cr() < 0.5 ? '70,66,74' : '190,175,175'},${0.18 + cr() * 0.15})`); gc.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(1, hh / (w * 0.5)); c.translate(-x, -y); c.fillStyle = gc; c.fillRect(x - w, y - w, w * 2, w * 2); c.restore(); }
    // montanhas distantes nevadas
    const rng = [[hz - H * 0.06, H * 0.2, '#a9a0a6', 11], [hz - H * 0.02, H * 0.12, '#958d96', 12]];
    for (const [base, amp, col, seed] of rng) { const pts = ridge(R(seed), W, base, amp, H * 0.02, 70); fillRidge(c, pts, H, col); c.strokeStyle = 'rgba(255,240,235,0.35)'; c.lineWidth = 1.2; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); haze(c, 0.45, base - amp, base + H * 0.06, '214,200,200'); }
    // castelo do reino, apagado pela distancia (direita)
    const s = Math.min(W, H) / 640, cx = W * 0.8, hill = hz - H * 0.005;
    c.fillStyle = '#8c8590'; c.beginPath(); c.moveTo(cx - 140 * s, hz + H * 0.04); c.quadraticCurveTo(cx - 50 * s, hill - 6 * s, cx, hill); c.quadraticCurveTo(cx + 70 * s, hill - 5 * s, cx + 160 * s, hz + H * 0.04); c.fill();
    c.save(); c.globalAlpha = 0.5; castle(c, cx, hill + 2 * s, s); c.restore();
    lit.length = 0;
    haze(c, 0.55, hz - H * 0.25, hz + H * 0.05, '210,196,196');
    // florestas nevadas em camadas (longe = claro e sem contraste; perto = escuro)
    const forest = (base, h0, col, snow, seed, dens, hz2) => {
      const rr = R(seed), pts = ridge(rr, W, base, H * 0.02, H * 0.008, 40); fillRidge(c, pts, H, col);
      for (let x = -20; x < W + 20; x += h0 * dens * (0.6 + rr() * 0.7)) { const y = base + rr() * H * 0.02, h = h0 * (0.6 + rr() * 0.7); snowyPine(c, x, y, h, col, snow, rr); }
      if (hz2) haze(c, hz2, base - h0 * 1.1, base + H * 0.04, '226,220,222');
    };
    forest(hz + H * 0.02, H * 0.08, '#a39aa2', 'rgba(236,232,236,0.8)', 21, 0.28, 0.4);
    forest(hz + H * 0.07, H * 0.12, '#8b848e', 'rgba(240,238,242,0.85)', 22, 0.3, 0.32);
    forest(hz + H * 0.13, H * 0.17, '#6c6772', 'rgba(244,243,246,0.9)', 23, 0.34, 0.22);
    forest(hz + H * 0.2, H * 0.22, '#4d4a55', 'rgba(246,246,250,0.92)', 24, 0.45, 0.12);
    // colina nevada do primeiro plano (onde o heroi esta)
    const crestX = W * 0.63, crestY = H * 0.87;
    const sn = c.createLinearGradient(0, crestY - H * 0.04, 0, H); sn.addColorStop(0, '#eef1f5'); sn.addColorStop(0.5, '#d9dee6'); sn.addColorStop(1, '#b9c0cc');
    c.fillStyle = sn; c.beginPath(); c.moveTo(-10, H * 0.84); c.bezierCurveTo(W * 0.25, H * 0.8, W * 0.45, crestY - H * 0.035, crestX, crestY - H * 0.01); c.bezierCurveTo(W * 0.78, crestY, W * 0.9, H * 0.9, W + 10, H * 0.92); c.lineTo(W + 10, H + 5); c.lineTo(-10, H + 5); c.fill();
    // sombras azuladas na neve
    c.fillStyle = 'rgba(120,135,165,0.18)'; c.beginPath(); c.moveTo(-10, H * 0.93); c.quadraticCurveTo(W * 0.4, H * 0.9, W * 0.7, H * 0.97); c.lineTo(W * 0.7, H + 5); c.lineTo(-10, H + 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(crestX + W * 0.02, crestY - H * 0.005, W * 0.12, H * 0.006, 0, 0, 7); c.fill();
    // galhos secos e capim saindo da neve (perto do heroi e nas bordas)
    const br = R(41); c.strokeStyle = 'rgba(70,64,70,0.85)'; c.lineCap = 'round';
    const twig = (x, y, len, ang, wdt, depth) => { if (depth <= 0 || len < 3) return; const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len; c.lineWidth = wdt; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); const n = 2 + (br() < 0.4 ? 1 : 0); for (let i = 0; i < n; i++) twig(x2, y2, len * (0.55 + br() * 0.2), ang + (br() - 0.5) * 1.3, wdt * 0.65, depth - 1); };
    for (const [x, y, l] of [[W * 0.5, H * 0.875, H * 0.09], [W * 0.54, H * 0.87, H * 0.06], [W * 0.75, H * 0.885, H * 0.07], [W * 0.36, H * 0.86, H * 0.11], [W * 0.95, H * 0.9, H * 0.12]]) twig(x, y, l, -Math.PI / 2 + (br() - 0.5) * 0.5, Math.max(1, H * 0.004), 5);
    c.fillStyle = 'rgba(90,84,90,0.45)'; for (let i = 0; i < 26; i++) { const x = W * (0.3 + br() * 0.7), y = H * 0.87 + br() * H * 0.1, h = 2 + br() * H * 0.016; c.fillRect(x, y - h, 1, h); }
    // pinheiros escuros e desfocados nas bordas (profundidade)
    c.save(); c.filter = `blur(${Math.max(1, Math.round(H * 0.006))}px)`;
    for (const [x, h] of [[W * 1.0, H * 0.75], [W * 0.955, H * 0.5], [W * 0.02, H * 0.7]]) snowyPine(c, x, H + H * 0.03, h, '#2e2c33', 'rgba(210,214,222,0.55)', br);
    c.restore();
    // vinheta suave
    const vg = c.createRadialGradient(W * 0.6, H * 0.5, Math.min(W, H) * 0.3, W * 0.6, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,18,26,0.55)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    // granulado de pintura
    const gr2 = R(81); c.fillStyle = 'rgba(255,255,255,0.035)'; for (let i = 0; i < W * H / 260; i++) c.fillRect(gr2() * W, gr2() * H, 1, 1);
    c.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < W * H / 260; i++) c.fillRect(gr2() * W, gr2() * H, 1, 1);

    // neblina baixa (camada propria, desliza)
    const fc = fog.getContext('2d'); fc.clearRect(0, 0, fog.width, fog.height); const frr = R(61);
    const fh = H * 0.4; for (let i = 0; i < 40; i++) { const x = frr() * W * 2, y = fh * (0.3 + frr() * 0.45), rad = H * (0.06 + frr() * 0.08); for (const ox of [0, -W * 2, W * 2]) { fc.save(); fc.translate(x + ox, y); fc.scale(3, 0.6); const g3 = fc.createRadialGradient(0, 0, 0, 0, 0, rad); g3.addColorStop(0, 'rgba(235,230,232,0.22)'); g3.addColorStop(1, 'rgba(235,230,232,0)'); fc.fillStyle = g3; fc.fillRect(-rad, -rad, rad * 2, rad * 2); fc.restore(); } }
    clouds.getContext('2d').clearRect(0, 0, clouds.width, clouds.height);
    // flocos de neve: 3 profundidades (longe pequenos e lentos; perto grandes e desfocados)
    stars = []; motes = [];
    const n = RPG.LOW ? 90 : 200;
    for (let i = 0; i < n; i++) { const z = Math.random(); motes.push({ x: Math.random() * W, y: Math.random() * H, z, ph: Math.random() * 6, sp: 12 + z * z * 70, s: 0.7 + z * z * (i % 23 === 0 ? 9 : 3.2) }); }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, RPG.LOW ? 1.5 : 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.getContext('2d').scale(dpr, dpr); return c; };
    bg = mk(W, H); clouds = mk(1, 1); fog = mk(W * 2, H * 0.4);
    paint();
  }

  function frame(now) {
    raf = 0;
    if (!cv || hidden()) return; // titulo escondido: para
    const dt = Math.min(50, now - (last || now)); last = now;
    if (RPG.LOW && dt < 30) { raf = requestAnimationFrame(frame); return; } // ~30 fps no modo leve
    t += dt / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.drawImage(bg, 0, 0, W, H);
    const hz = H * 0.62;
    // neblina baixa deslizando
    const fx = (t * W * 0.01) % (W * 2);
    g.drawImage(fog, fx - W * 2, hz - H * 0.02, W * 2, H * 0.4); g.drawImage(fog, fx, hz - H * 0.02, W * 2, H * 0.4);
    // neve caindo com vento leve (flocos grandes perto, desfocados)
    const wind = 10 + Math.sin(t * 0.3) * 12;
    for (const m of motes) {
      m.y += m.sp * dt / 1000; m.x += (wind * (0.3 + m.z) + Math.sin(t * 0.9 + m.ph) * 8 * m.z) * dt / 1000;
      if (m.y > H + 10) { m.y = -10; m.x = Math.random() * W; } if (m.x > W + 10) m.x = -10;
      const a = 0.35 + m.z * 0.6;
      if (m.s > 4) { const gr = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.s); gr.addColorStop(0, `rgba(255,255,255,${a * 0.7})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(m.x - m.s, m.y - m.s, m.s * 2, m.s * 2); }
      else { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(m.x, m.y, m.s, 0, 7); g.fill(); }
    }
    raf = requestAnimationFrame(frame);
  }

  const hidden = () => cv.closest('.screen').classList.contains('hidden');
  function start(canvas) {
    if (!cv) { cv = canvas; g = cv.getContext('2d'); window.addEventListener('resize', () => { if (!hidden()) resize(); }); }
    if (!W || W !== window.innerWidth || H !== window.innerHeight) resize();
    last = 0; if (!raf) raf = requestAnimationFrame(frame);
  }
  return { start };
})();
