// Fundo ilustrado do menu principal: reino ao entardecer (ceu, montanhas, castelo, floresta, vila, lago)
// pintado uma vez num canvas fora da tela, mais uma camada animada leve (estrelas, raios de sol, nevoa,
// vagalumes, bandeiras, brilho no lago). Para quando o titulo some.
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

  function paint() {
    const c = bg.getContext('2d'), hz = H * 0.6, r = R(7);
    flags = []; lit = [];
    // ceu
    const sky = c.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#120c2a'); sky.addColorStop(0.32, '#2b1b4e'); sky.addColorStop(0.58, '#6e3560'); sky.addColorStop(0.8, '#d9744a'); sky.addColorStop(1, '#ffc56e');
    c.fillStyle = sky; c.fillRect(0, 0, W, hz + 2);
    // brilho do sol
    const sx = W * 0.5, sy = hz - H * 0.02;
    let gl = c.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.6);
    gl.addColorStop(0, 'rgba(255,214,140,0.85)'); gl.addColorStop(0.15, 'rgba(255,170,100,0.45)'); gl.addColorStop(0.5, 'rgba(200,90,110,0.12)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(sx, sy, H * 0.05, 0, 7); c.fill();
    // montanhas distantes (3 camadas, com neblina e borda iluminada)
    const ranges = [[hz - H * 0.05, H * 0.24, '#8d6a92', '#c9a0a6', 11], [hz - H * 0.02, H * 0.17, '#5e4a78', '#8f6f8e', 12], [hz + H * 0.01, H * 0.1, '#3c3358', '#5a4a6e', 13]];
    for (const [base, amp, col, top, seed] of ranges) {
      const pts = ridge(R(seed), W, base, amp, H * 0.02, 70);
      const gr = c.createLinearGradient(0, base - amp, 0, base + H * 0.05); gr.addColorStop(0, top); gr.addColorStop(1, col);
      fillRidge(c, pts, H, gr);
      c.strokeStyle = 'rgba(255,214,170,0.35)'; c.lineWidth = 1.5; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
      const haze = c.createLinearGradient(0, base - amp * 0.3, 0, base + H * 0.06); haze.addColorStop(0, 'rgba(255,190,150,0)'); haze.addColorStop(1, 'rgba(255,180,140,0.35)');
      c.fillStyle = haze; c.fillRect(0, base - amp * 0.3, W, amp * 0.3 + H * 0.06);
    }
    // colina com o castelo (direita)
    const s = Math.min(W, H) / 470, cx = W * 0.84, hill = hz - H * 0.015;
    c.fillStyle = '#2b2a45'; c.beginPath(); c.moveTo(cx - 150 * s, hz + H * 0.05); c.quadraticCurveTo(cx - 60 * s, hill - 8 * s, cx, hill); c.quadraticCurveTo(cx + 80 * s, hill - 6 * s, cx + 170 * s, hz + H * 0.05); c.fill();
    castle(c, cx, hill + 2 * s, s);
    // lago refletindo o ceu
    const lk = c.createLinearGradient(0, hz, 0, hz + H * 0.08); lk.addColorStop(0, '#f6b06a'); lk.addColorStop(1, '#5a3a62');
    c.fillStyle = lk; c.beginPath(); c.ellipse(W * 0.47, hz + H * 0.045, W * 0.26, H * 0.04, 0, 0, 7); c.fill();
    // florestas em camadas
    const forest = (base, h0, col, seed, round) => {
      const rr = R(seed), pts = ridge(rr, W, base, H * 0.035, H * 0.01, 40);
      fillRidge(c, pts, H, col);
      for (let x = -20; x < W + 20; x += h0 * (0.32 + rr() * 0.3)) {
        const y = base - H * 0.01 + rr() * H * 0.02, h = h0 * (0.7 + rr() * 0.6);
        if (round && rr() < 0.4) roundTree(c, x, y, h, col); else pine(c, x, y, h, col);
      }
    };
    forest(hz + H * 0.06, H * 0.09, '#24304a', 21, true);
    // vila com janelas acesas (esquerda)
    const vr = R(31);
    for (let i = 0; i < 7; i++) {
      const x = W * 0.08 + i * W * 0.035 + vr() * 10, y = hz + H * 0.075 + vr() * H * 0.015, w = H * 0.045, h = H * 0.03;
      c.fillStyle = '#2a2236'; c.fillRect(x, y - h, w, h);
      c.fillStyle = '#4a2a3a'; c.beginPath(); c.moveTo(x - w * 0.1, y - h); c.lineTo(x + w / 2, y - h - h * 0.8); c.lineTo(x + w * 1.1, y - h); c.closePath(); c.fill();
      lit.push([x + w * 0.3, y - h * 0.6, w * 0.16, h * 0.3]);
    }
    forest(hz + H * 0.13, H * 0.13, '#1b2236', 22, true);
    forest(hz + H * 0.22, H * 0.18, '#131826', 23, false);
    // chao do primeiro plano + pinheiros grandes emoldurando
    const fg = c.createLinearGradient(0, hz + H * 0.25, 0, H); fg.addColorStop(0, '#121622'); fg.addColorStop(1, '#0a0b12');
    c.fillStyle = fg; c.fillRect(0, hz + H * 0.25, W, H);
    const fr = R(41);
    for (const [x, h] of [[W * 0.015, H * 0.62], [W * 0.075, H * 0.46], [W * 0.13, H * 0.34], [W * 0.985, H * 0.6], [W * 0.93, H * 0.44], [W * 0.875, H * 0.32]]) pine(c, x, H + H * 0.02, h * (0.9 + fr() * 0.2), '#0b0d16');
    // capim no rodape
    c.fillStyle = '#0d1018';
    for (let x = 0; x < W; x += 3) { const h = 6 + fr() * H * 0.035; c.beginPath(); c.moveTo(x - 2, H); c.quadraticCurveTo(x, H - h * 0.6, x + (fr() - 0.5) * 6, H - h); c.lineTo(x + 2, H); c.fill(); }
    // janelas acesas (brilho)
    for (const [x, y, w, h] of lit) { const gw = c.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 4); gw.addColorStop(0, 'rgba(255,200,110,0.5)'); gw.addColorStop(1, 'rgba(255,200,110,0)'); c.fillStyle = gw; c.fillRect(x - w * 4, y - w * 4, w * 9, w * 9); c.fillStyle = '#ffd98a'; c.fillRect(x, y, w, h); }
    // vinheta
    const vg = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,3,10,0.7)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);

    // nuvens iluminadas por baixo (camada propria, desliza devagar)
    const cc = clouds.getContext('2d'); cc.clearRect(0, 0, clouds.width, clouds.height); cc.filter = `blur(${Math.round(H * 0.012)}px)`;
    const crr = R(51);
    for (let i = 0; i < 9; i++) {
      const x = crr() * W * 2, y = H * (0.12 + crr() * 0.3), w = W * (0.12 + crr() * 0.16), h = H * (0.025 + crr() * 0.03);
      for (const ox of [0, -W * 2]) {
        const gr = cc.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, 'rgba(120,80,140,0.5)'); gr.addColorStop(1, 'rgba(255,160,120,0.55)');
        cc.fillStyle = gr; cc.beginPath(); cc.ellipse(x + ox, y, w, h, 0, 0, 7); cc.ellipse(x + ox + w * 0.4, y - h * 0.5, w * 0.5, h * 0.9, 0, 0, 7); cc.ellipse(x + ox - w * 0.45, y + h * 0.2, w * 0.45, h * 0.7, 0, 0, 7); cc.fill();
      }
    }
    // nevoa
    cc.filter = 'none';
    const fc = fog.getContext('2d'); fc.clearRect(0, 0, fog.width, fog.height); const frr = R(61);
    const fh = H * 0.4; for (let i = 0; i < 46; i++) { const x = frr() * W * 2, y = fh * (0.35 + frr() * 0.4), rad = H * (0.06 + frr() * 0.08); for (const ox of [0, -W * 2, W * 2]) { fc.save(); fc.translate(x + ox, y); fc.scale(3, 0.6); const gr = fc.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, 'rgba(230,200,230,0.09)'); gr.addColorStop(1, 'rgba(230,200,230,0)'); fc.fillStyle = gr; fc.fillRect(-rad, -rad, rad * 2, rad * 2); fc.restore(); } }

    // estrelas e particulas
    const st = R(71); stars = [];
    for (let i = 0; i < (RPG.LOW ? 50 : 110); i++) { const y = st() * hz * 0.55; stars.push([st() * W, y, st() * 6, 0.6 + st() * 1.1, 1 - y / (hz * 0.55)]); }
    motes = [];
    for (let i = 0; i < (RPG.LOW ? 18 : 40); i++) motes.push({ x: Math.random() * W, y: hz + Math.random() * (H - hz), ph: Math.random() * 6, sp: 6 + Math.random() * 14, s: 1 + Math.random() * 1.8, gold: Math.random() < 0.45 });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, RPG.LOW ? 1.5 : 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.getContext('2d').scale(dpr, dpr); return c; };
    bg = mk(W, H); clouds = mk(W * 2, H); fog = mk(W * 2, H * 0.4);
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
    const hz = H * 0.6;
    // estrelas piscando
    for (const [x, y, ph, sz, a] of stars) { const k = 0.5 + 0.5 * Math.sin(t * 1.7 + ph * 3); g.fillStyle = `rgba(255,245,230,${(0.25 + 0.75 * k) * a})`; g.fillRect(x, y, sz, sz); }
    // nuvens deslizando
    const cx = -((t * W * 0.008) % (W * 2));
    g.globalAlpha = 0.9; g.drawImage(clouds, cx, 0, W * 2, H); g.drawImage(clouds, cx + W * 2, 0, W * 2, H); g.globalAlpha = 1;
    // raios de sol
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(W * 0.5, hz - H * 0.02);
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32 + Math.sin(t * 0.15 + i) * 0.04, len = H * 0.9, w = 0.05 + 0.02 * Math.sin(t * 0.4 + i * 2); g.fillStyle = `rgba(255,200,130,${0.035 + 0.02 * Math.sin(t * 0.5 + i)})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len); g.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len); g.closePath(); g.fill(); }
    g.restore();
    // brilho no lago
    g.fillStyle = 'rgba(255,236,190,0.55)';
    for (let i = 0; i < 9; i++) { const y = hz + H * (0.02 + i * 0.006), w = W * (0.12 - i * 0.01) * (0.7 + 0.3 * Math.sin(t * 2 + i)); g.fillRect(W * 0.47 - w / 2 + Math.sin(t * 1.3 + i) * 6, y, w, 1.2); }
    // bandeiras do castelo
    for (const [x, y, s] of flags) { g.fillStyle = '#c8304a'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k <= 6; k++) g.lineTo(x + k * 2.2 * s, y + Math.sin(t * 6 + k * 0.9) * 1.4 * s); for (let k = 6; k >= 0; k--) g.lineTo(x + k * 2.2 * s, y + 6 * s + Math.sin(t * 6 + k * 0.9) * 1.4 * s); g.closePath(); g.fill(); g.fillStyle = '#1a1428'; g.fillRect(x - 0.6 * s, y - 2 * s, 1.2 * s, 9 * s); }
    // nevoa baixa deslizando
    const fx = (t * W * 0.012) % (W * 2);
    g.drawImage(fog, fx - W * 2, hz - H * 0.08, W * 2, H * 0.4); g.drawImage(fog, fx, hz - H * 0.08, W * 2, H * 0.4);
    // vagalumes e brasas
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const m of motes) {
      m.y -= m.sp * dt / 1000 * (m.gold ? 1 : 0.4); m.x += Math.sin(t * 0.8 + m.ph) * 0.3;
      if (m.y < hz - H * 0.15) { m.y = H + 10; m.x = Math.random() * W; }
      const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + m.ph)), rr = m.s * 4;
      const gr = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, rr);
      gr.addColorStop(0, m.gold ? `rgba(255,210,120,${a})` : `rgba(190,255,150,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(m.x - rr, m.y - rr, rr * 2, rr * 2);
    }
    g.restore();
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
