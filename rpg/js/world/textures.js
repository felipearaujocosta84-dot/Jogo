// Arte 2D procedural ORIGINAL (provisoria e substituivel): cenario, inimigos, aldeoes, efeitos e icones.
// Para trocar por arte desenhada a mao: carregue uma imagem com a mesma chave (key) no BootScene
// antes de chamar RPG.Textures.generate(); chaves ja existentes nao sao sobrescritas.
RPG.Textures = (() => {
  const U = RPG.util;
  const OUT = '#1d1424';
  let scene;

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function reg(key, w, h, fn) {
    if (scene.textures.exists(key)) return;
    const c = canvas(w, h); const g = c.getContext('2d'); fn(g, w, h);
    scene.textures.addCanvas(key, c);
  }
  function ellipse(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
  function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
  function shadow(g, x, y, rx, ry, a = 0.28) { ellipse(g, x, y, rx, ry, `rgba(20,10,30,${a})`); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function blob(g, circles, fill, outline = OUT, lw = 3) {
    if (outline) { g.fillStyle = outline; for (const [x, y, r] of circles) { g.beginPath(); g.arc(x, y, r + lw, 0, Math.PI * 2); g.fill(); } }
    g.fillStyle = fill; for (const [x, y, r] of circles) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  }
  function grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
  function rgrad(g, x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }

  // ---------------- ARVORES ----------------
  function canopy(g, cx, cy, rw, rh, pal, rng, clusters = 9) {
    const cs = [];
    for (let i = 0; i < clusters; i++) {
      const a = (i / clusters) * Math.PI * 2 + rng() * 0.6;
      cs.push([cx + Math.cos(a) * rw * 0.55, cy + Math.sin(a) * rh * 0.5, Math.min(rw, rh) * (0.42 + rng() * 0.15)]);
    }
    cs.push([cx, cy, Math.min(rw, rh) * 0.6]);
    blob(g, cs, pal[0], OUT, 3);
    // volume: camadas mais claras deslocadas para cima-esquerda
    for (const [x, y, r] of cs) circle(g, x - r * 0.12, y - r * 0.15, r * 0.82, pal[1]);
    for (const [x, y, r] of cs) if (y < cy + rh * 0.1) circle(g, x - r * 0.22, y - r * 0.3, r * 0.5, pal[2]);
    // brilhos e textura de folhas
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2, d = rng();
      const x = cx + Math.cos(a) * rw * 0.8 * d, y = cy + Math.sin(a) * rh * 0.75 * d;
      g.fillStyle = y < cy ? pal[3] : pal[0];
      g.beginPath(); g.ellipse(x, y, 3 + rng() * 3, 2 + rng() * 2, rng() * 3, 0, Math.PI * 2); g.fill();
    }
  }
  function trunk(g, x, by, w, h, col = '#6b4428') {
    g.fillStyle = OUT; rrect(g, x - w / 2 - 3, by - h - 2, w + 6, h + 4, 5); g.fill();
    g.fillStyle = grad(g, x - w / 2, 0, x + w / 2, 0, [[0, U.shade(col, 0.15)], [0.6, col], [1, U.shade(col, -0.35)]]);
    rrect(g, x - w / 2, by - h, w, h, 4); g.fill();
    g.strokeStyle = U.shade(col, -0.4); g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - w / 4 + i * 3, by - h + 8 + i * 6); g.lineTo(x - w / 4 + i * 3, by - 6 - i * 3); g.stroke(); }
    // raizes
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2 - 7, by); g.quadraticCurveTo(x - w / 2, by - 8, x - w / 2 + 2, by - 14); g.lineTo(x + w / 2 - 2, by - 14); g.quadraticCurveTo(x + w / 2, by - 8, x + w / 2 + 7, by); g.closePath(); g.fill();
  }
  function makeTrees() {
    const r = U.seeded(4);
    const palOak = ['#2f6b34', '#3f8a3c', '#5fae4a', '#8fd36a'];
    const palAut = ['#8a3b1e', '#c4612a', '#e8923a', '#ffc86a'];
    const palBir = ['#3d7a3a', '#5fa14b', '#8ccf62', '#c3ef8a'];
    const palRound = ['#2f7a4a', '#41985a', '#62b86c', '#a2e08a'];
    for (let v = 0; v < 3; v++) {
      reg('tree_oak' + v, 150, 190, (g, w, h) => {
        shadow(g, w / 2 + 6, h - 8, 48, 14);
        trunk(g, w / 2, h - 8, 22, 70);
        canopy(g, w / 2, 70 + v * 4, 58 - v * 4, 52, palOak, r, 9 + v);
      });
      reg('tree_autumn' + v, 150, 190, (g, w, h) => {
        shadow(g, w / 2 + 6, h - 8, 46, 14);
        trunk(g, w / 2, h - 8, 20, 70, '#5e3b26');
        canopy(g, w / 2, 72, 56, 50, palAut, r, 9);
      });
    }
    reg('tree_round', 120, 150, (g, w, h) => { shadow(g, w / 2 + 4, h - 7, 36, 11); trunk(g, w / 2, h - 7, 16, 50); canopy(g, w / 2, 55, 44, 40, palRound, r, 8); });
    reg('tree_birch', 120, 190, (g, w, h) => {
      shadow(g, w / 2 + 5, h - 8, 36, 12);
      g.fillStyle = OUT; rrect(g, w / 2 - 9, 60, 18, h - 66, 5); g.fill();
      g.fillStyle = '#efe9dc'; rrect(g, w / 2 - 6, 62, 12, h - 70, 4); g.fill();
      g.fillStyle = '#3a3438'; for (let i = 0; i < 8; i++) g.fillRect(w / 2 - 6 + r() * 6, 75 + i * 12, 5, 2);
      canopy(g, w / 2, 62, 40, 52, palBir, r, 8);
    });
    for (let v = 0; v < 2; v++) reg('tree_pine' + v, 120, 200, (g, w, h) => {
      shadow(g, w / 2 + 5, h - 8, 34, 11);
      trunk(g, w / 2, h - 8, 14, 40, '#5a3a24');
      const layers = 4;
      for (let i = 0; i < layers; i++) {
        const y = h - 40 - i * 34, hw = 50 - i * 9;
        const p = () => { g.beginPath(); g.moveTo(w / 2, y - 55); g.quadraticCurveTo(w / 2 + hw * 0.4, y - 25, w / 2 + hw, y); g.quadraticCurveTo(w / 2, y + 10, w / 2 - hw, y); g.quadraticCurveTo(w / 2 - hw * 0.4, y - 25, w / 2, y - 55); g.closePath(); };
        g.lineWidth = 6; g.strokeStyle = OUT; p(); g.stroke();
        g.fillStyle = grad(g, w / 2 - hw, 0, w / 2 + hw, 0, [[0, v ? '#3c7a52' : '#2f6a4c'], [0.45, v ? '#2f6347' : '#24573f'], [1, '#183d2e']]); p(); g.fill();
        g.fillStyle = 'rgba(180,240,190,0.18)'; g.beginPath(); g.moveTo(w / 2, y - 50); g.lineTo(w / 2 - hw * 0.7, y - 4); g.lineTo(w / 2 - hw * 0.2, y - 2); g.closePath(); g.fill();
      }
    });
    reg('tree_ancient', 300, 340, (g, w, h) => {
      shadow(g, w / 2 + 10, h - 14, 120, 30);
      trunk(g, w / 2, h - 14, 56, 150, '#5b3d2a');
      g.strokeStyle = '#4b3122'; g.lineWidth = 10; g.lineCap = 'round';
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, h - 110); g.quadraticCurveTo(w / 2 + s * 50, h - 160, w / 2 + s * 90, h - 190); g.stroke(); }
      canopy(g, w / 2, 120, 130, 100, ['#245c40', '#2f7a52', '#4fa36a', '#9ff0b0'], r, 14);
      for (let i = 0; i < 30; i++) circle(g, w / 2 + (r() - 0.5) * 220, 110 + (r() - 0.5) * 150, 2.5, 'rgba(220,255,200,0.85)');
      // runas brilhando no tronco
      g.fillStyle = 'rgba(140,255,200,0.9)'; for (let i = 0; i < 3; i++) g.fillRect(w / 2 - 6 + i * 5, h - 90 + i * 14, 4, 8);
    });
  }

  // ---------------- VEGETACAO MENOR ----------------
  function makeFlora() {
    const r = U.seeded(9);
    reg('bush', 70, 54, (g, w, h) => { shadow(g, w / 2, h - 6, 28, 7); blob(g, [[22, 30, 16], [36, 24, 18], [50, 32, 15], [36, 36, 16]], '#2f7a3c'); circle(g, 30, 22, 10, '#4c9c48'); circle(g, 44, 20, 9, '#62b456'); circle(g, 34, 18, 5, '#8fd36a'); });
    reg('bush_berry', 70, 54, (g, w, h) => { shadow(g, w / 2, h - 6, 28, 7); blob(g, [[22, 30, 16], [36, 24, 18], [50, 32, 15], [36, 36, 16]], '#2c6e3a'); circle(g, 32, 22, 10, '#468f45'); for (let i = 0; i < 9; i++) blob(g, [[16 + r() * 38, 18 + r() * 22, 3.2]], '#e0435a', OUT, 1); });
    reg('rock_s', 44, 34, (g, w, h) => { shadow(g, w / 2, h - 5, 18, 5); blob(g, [[18, 20, 10], [27, 22, 9]], '#8b8f9c'); circle(g, 17, 17, 6, '#a9adb8'); circle(g, 15, 15, 2.5, '#d1d4dc'); });
    reg('rock_m', 64, 48, (g, w, h) => { shadow(g, w / 2, h - 6, 26, 7); blob(g, [[24, 28, 15], [40, 30, 14], [32, 20, 12]], '#7d8290'); circle(g, 28, 20, 9, '#9ea3b0'); circle(g, 25, 17, 3.5, '#d1d4dc'); g.fillStyle = '#5b8b4a'; g.fillRect(36, 34, 10, 3); });
    reg('boulder', 96, 80, (g, w, h) => { shadow(g, w / 2, h - 8, 40, 10); blob(g, [[34, 46, 24], [60, 48, 22], [48, 32, 22]], '#717684'); circle(g, 42, 32, 15, '#8d93a0'); circle(g, 38, 27, 6, '#c3c7d0'); g.fillStyle = '#4f8a46'; blob(g, [[30, 30, 7], [62, 36, 6]], '#4f8a46', null); });
    reg('stump', 56, 44, (g, w, h) => { shadow(g, w / 2, h - 5, 22, 6); g.fillStyle = OUT; rrect(g, 12, 14, 32, 26, 6); g.fill(); g.fillStyle = '#7a4f2e'; rrect(g, 15, 18, 26, 20, 5); g.fill(); ellipse(g, 28, 18, 14, 6, '#c59a64'); ellipse(g, 28, 18, 8, 3, '#a6784a'); });
    reg('mushroom', 34, 34, (g) => { shadow(g, 17, 29, 10, 3); g.fillStyle = '#f1e6cc'; g.fillRect(14, 17, 6, 12); blob(g, [[17, 16, 9]], '#e94f4f', OUT, 2); circle(g, 14, 13, 2, '#fff'); circle(g, 20, 15, 1.6, '#fff'); });
    const flower = (key, cols) => reg(key, 40, 30, (g) => {
      g.strokeStyle = '#3e8a3a'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const x = 6 + r() * 28, y = 8 + r() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, 28); g.stroke(); for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; circle(g, x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.2, cols[i % cols.length]); } circle(g, x, y, 1.6, '#ffe07a'); }
    });
    flower('flowers_r', ['#ff5d73', '#ff8aa0']); flower('flowers_y', ['#ffd84d', '#fff08a']); flower('flowers_w', ['#ffffff', '#e6ecff']); flower('flowers_b', ['#6fa8ff', '#b493ff']);
    reg('aurora_flower', 34, 40, (g) => { g.strokeStyle = '#3e8a3a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(17, 36); g.lineTo(17, 16); g.stroke(); for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; blob(g, [[17 + Math.cos(a) * 6, 13 + Math.sin(a) * 6, 4.5]], p % 2 ? '#ffb3d9' : '#ffd1ea', OUT, 1.5); } circle(g, 17, 13, 3, '#fff6a0'); });
    reg('grass_tuft', 34, 30, (g) => {
      for (let i = 0; i < 7; i++) {
        const x = 6 + i * 3.5 + r() * 2, hgt = 12 + r() * 12;
        g.strokeStyle = i % 2 ? '#4f9a3f' : '#6dbb4e'; g.lineWidth = 2.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, 28); g.quadraticCurveTo(x + (r() - 0.5) * 6, 28 - hgt * 0.6, x + (r() - 0.5) * 10, 28 - hgt); g.stroke();
      }
    });
    reg('reeds', 30, 46, (g) => { for (let i = 0; i < 5; i++) { const x = 5 + i * 5; g.strokeStyle = '#6a8f3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 44); g.quadraticCurveTo(x + 3, 24, x + (i - 2) * 2, 6 + i * 2); g.stroke(); if (i % 2) { g.fillStyle = '#7a4b2a'; rrect(g, x + (i - 2) * 2 - 2, 8 + i * 2, 4, 9, 2); g.fill(); } } });
    reg('herb', 34, 34, (g) => { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45; g.fillStyle = i % 2 ? '#5fc24a' : '#3f9a38'; g.beginPath(); g.ellipse(17 + Math.cos(a) * 8, 26 + Math.sin(a) * 10, 4, 9, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); } circle(g, 17, 14, 3, '#ffffff'); });
    reg('moonherb', 34, 38, (g) => { g.fillStyle = 'rgba(160,240,255,0.35)'; circle(g, 17, 20, 15, 'rgba(160,240,255,0.25)'); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; g.fillStyle = '#7ad6e6'; g.beginPath(); g.ellipse(17 + Math.cos(a) * 7, 28 + Math.sin(a) * 11, 3.5, 10, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); } circle(g, 17, 14, 3.5, '#e8ffff'); });
  }

  // ---------------- CONSTRUCOES ----------------
  function roofTiles(g, x, y, w, h, col, curved) {
    g.fillStyle = col; g.fillRect(x, y, w, h);
    const rows = Math.floor(h / 10);
    for (let i = 0; i < rows; i++) {
      const yy = y + i * 10;
      g.fillStyle = U.shade(col, -0.18 - (i / rows) * 0.1); g.fillRect(x, yy + 8, w, 2);
      for (let k = (i % 2) * 8; k < w; k += 16) { g.fillStyle = U.shade(col, curved ? 0.12 : -0.1); g.fillRect(x + k, yy + 1, 2, 8); }
    }
  }
  // casa com o desenho recortado da imagem de referencia (js/data/buildingArt.js): ampliada nitida
  // (primeiro 3x sem suavizar, depois reduzida suave ao tamanho certo) e com a porta do desenho
  // exatamente sobre a porta de verdade (RPG.houseLayout)
  function artHouse(key) {
    const L = RPG.houseLayout && RPG.houseLayout(key);
    if (!L || !scene.textures.exists('bart_' + L.art)) return false;
    const A = L.A, src = scene.textures.get('bart_' + L.art).getSourceImage(), T = 48;
    const aw = A.w * L.s, ah = A.h * L.s, doorX = A.door * L.s;
    const half = Math.ceil(Math.max(doorX - L.dT * T, aw - doorX + L.dT * T)) + 6;
    const W = half * 2, H = Math.ceil(ah) + 10;
    // passo 1: 3x sem suavizar (bordas de pixel nitidas)
    const big = canvas(A.w * 3, A.h * 3), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(src, 0, 0, A.w * 3, A.h * 3);
    if (L.roof === 'slate') { // telhado cinza-ardosia (quartel): tira o azul do telhado
      const im = bg.getImageData(0, 0, big.width, big.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const r = d[i], g2 = d[i + 1], b = d[i + 2]; if (b > r + 18 && b > g2 + 6) { const l = (r + g2 + b) / 3; d[i] = l * 0.98; d[i + 1] = l * 0.98; d[i + 2] = l * 1.06; } }
      bg.putImageData(im, 0, 0);
    }
    reg(key, W, H, (g) => {
      const x0 = half + L.dT * T - doorX, base = H - 4;
      shadow(g, half + (x0 + aw / 2 - half) + 6, base - 3, aw * 0.5, 12, 0.32);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(big, x0, base - ah, aw, ah);
    });
    return true;
  }
  function house(key, wTiles, hTiles, roof, wall, opts = {}) {
    if (artHouse(key)) return;
    const T = 48, W = wTiles * T + 16, wallH = hTiles * T * 0.62 + 18, roofH = hTiles * T * 0.75 + 26;
    const H = wallH + roofH + 12;
    reg(key, W, H, (g) => {
      const x0 = 8, x1 = W - 8, base = H - 4, wallTop = base - wallH;
      shadow(g, W / 2 + 8, base - 2, W / 2, 12, 0.3);
      // parede
      g.fillStyle = OUT; g.fillRect(x0 - 3, wallTop - 3, x1 - x0 + 6, wallH + 6);
      g.fillStyle = grad(g, 0, wallTop, 0, base, [[0, U.shade(wall, 0.1)], [1, U.shade(wall, -0.15)]]); g.fillRect(x0, wallTop, x1 - x0, wallH);
      if (opts.timber) { // enxaimel
        g.fillStyle = '#5a3a26';
        g.fillRect(x0, wallTop, x1 - x0, 5); g.fillRect(x0, base - 6, x1 - x0, 6);
        for (let x = x0; x <= x1 - 6; x += 46) g.fillRect(x, wallTop, 6, wallH);
        g.save(); g.lineWidth = 4; g.strokeStyle = '#5a3a26';
        for (let x = x0; x < x1 - 40; x += 46) { g.beginPath(); g.moveTo(x + 6, wallTop + 6); g.lineTo(x + 46, base - 8); g.stroke(); }
        g.restore();
      } else if (opts.stone) {
        g.strokeStyle = 'rgba(40,30,40,0.25)'; g.lineWidth = 1.5;
        for (let y = wallTop + 10; y < base; y += 12) for (let x = x0 + ((y / 12) % 2) * 10; x < x1; x += 22) g.strokeRect(x, y, 22, 12);
      } else if (opts.logs) {
        for (let y = wallTop; y < base; y += 11) { g.fillStyle = U.shade(wall, ((y / 11) % 2) ? -0.08 : 0.05); rrect(g, x0, y, x1 - x0, 10, 5); g.fill(); }
      }
      // janelas
      const nWin = Math.max(1, Math.floor(wTiles / 2));
      const doorX = W / 2;
      for (let i = 0; i < nWin + 1; i++) {
        const wx = x0 + (i + 0.5) * (x1 - x0) / (nWin + 1);
        if (Math.abs(wx - doorX) < 34 && opts.door !== false) continue;
        const wy = wallTop + wallH * 0.28;
        g.fillStyle = OUT; g.fillRect(wx - 13, wy - 3, 26, 26);
        g.fillStyle = '#ffdf8a'; g.fillRect(wx - 10, wy, 20, 20);
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(wx - 10, wy, 7, 7);
        g.fillStyle = '#5a3a26'; g.fillRect(wx - 1, wy, 2, 20); g.fillRect(wx - 10, wy + 9, 20, 2);
        if (opts.flowers) { g.fillStyle = '#6b4428'; g.fillRect(wx - 14, wy + 22, 28, 5); for (let k = 0; k < 5; k++) circle(g, wx - 11 + k * 5.5, wy + 20, 3, ['#ff6b8a', '#ffd84d', '#fff'][k % 3]); }
      }
      // porta
      if (opts.door !== false) {
        g.fillStyle = OUT; rrect(g, doorX - 17, base - 50, 34, 50, 14); g.fill();
        g.fillStyle = grad(g, doorX - 14, 0, doorX + 14, 0, [[0, '#7a4a2a'], [1, '#4e2e1a']]); rrect(g, doorX - 14, base - 47, 28, 47, 12); g.fill();
        g.fillStyle = '#3a2214'; g.fillRect(doorX - 1, base - 44, 2, 44);
        circle(g, doorX + 8, base - 22, 2.5, '#ffd84d');
        if (opts.sign) { g.fillStyle = OUT; g.fillRect(doorX + 22, wallTop + 4, 34, 22); g.fillStyle = '#c9944a'; g.fillRect(doorX + 24, wallTop + 6, 30, 18); g.fillStyle = '#3a2214'; g.font = 'bold 14px serif'; g.textAlign = 'center'; g.fillText(opts.sign, doorX + 39, wallTop + 20); }
      }
      // telhado
      const rTop = 6, rBot = wallTop + 6;
      const over = 10;
      const path = () => {
        g.beginPath();
        if (opts.gable) { g.moveTo(x0 - over, rBot); g.lineTo(W / 2, rTop); g.lineTo(x1 + over, rBot); }
        else { g.moveTo(x0 - over, rBot); g.lineTo(x0 + 18, rTop); g.lineTo(x1 - 18, rTop); g.lineTo(x1 + over, rBot); }
        g.closePath();
      };
      g.lineWidth = 7; g.strokeStyle = OUT; path(); g.stroke();
      g.save(); path(); g.clip(); roofTiles(g, 0, rTop, W, rBot - rTop, roof, opts.thatch);
      g.fillStyle = grad(g, 0, rTop, 0, rBot, [[0, 'rgba(255,255,255,0.18)'], [1, 'rgba(0,0,0,0.22)']]); g.fillRect(0, 0, W, rBot);
      if (opts.thatch) { g.strokeStyle = 'rgba(90,60,20,0.35)'; g.lineWidth = 1; for (let i = 0; i < 160; i++) { const x = Math.random() * W, y = rTop + Math.random() * (rBot - rTop); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + 9); g.stroke(); } }
      g.restore();
      g.fillStyle = U.shade(roof, -0.35); g.fillRect(x0 - over, rBot - 4, x1 - x0 + over * 2, 6);
      if (opts.chimney) { g.fillStyle = OUT; g.fillRect(x1 - 52, rTop + 2, 22, 34); g.fillStyle = '#8a7a74'; g.fillRect(x1 - 49, rTop + 5, 16, 30); }
      if (opts.anvil) { g.fillStyle = '#3a3a44'; g.fillRect(x1 - 40, base - 20, 24, 8); g.fillRect(x1 - 34, base - 12, 12, 10); }
    });
    // versao de inverno: telhado coberto de neve (mesmo desenho, mesma forma)
    reg(key + '_snow', W, H, (g) => {
      g.drawImage(scene.textures.get(key).getSourceImage(), 0, 0);
      const x0 = 8, x1 = W - 8, base = H - 4, wallTop = base - wallH, rTop = 6, rBot = wallTop + 6, over = 10;
      const path = () => { g.beginPath(); if (opts.gable) { g.moveTo(x0 - over, rBot); g.lineTo(W / 2, rTop); g.lineTo(x1 + over, rBot); } else { g.moveTo(x0 - over, rBot); g.lineTo(x0 + 18, rTop); g.lineTo(x1 - 18, rTop); g.lineTo(x1 + over, rBot); } g.closePath(); };
      g.save(); path(); g.clip();
      g.fillStyle = grad(g, 0, rTop, 0, rBot, [[0, 'rgba(250,253,255,0.98)'], [1, 'rgba(206,222,240,0.96)']]); g.fillRect(0, rTop, W, rBot - rTop - 3);
      const rows = Math.floor((rBot - rTop) / 10); g.fillStyle = 'rgba(140,165,200,0.22)'; for (let i = 1; i < rows; i++) g.fillRect(0, rTop + i * 10 + 6, W, 2);
      g.restore();
      // beirada com montinhos de neve e pingentes de gelo
      for (let x = x0 - over + 3; x < x1 + over - 2; x += 8) circle(g, x, rBot - 4, 4 + ((x * 7) % 3), '#eef5fc');
      g.fillStyle = 'rgba(190,225,255,0.85)'; for (let x = x0 - over + 8; x < x1 + over - 6; x += 13 + ((x * 3) % 7)) { const L = 5 + ((x * 11) % 9); g.beginPath(); g.moveTo(x - 2, rBot); g.lineTo(x + 2, rBot); g.lineTo(x, rBot + L); g.closePath(); g.fill(); }
      if (opts.chimney) { g.fillStyle = '#f4f8fd'; rrect(g, x1 - 54, rTop - 2, 26, 9, 4); g.fill(); }
      // neve nos peitoris das janelas
      const nWin = Math.max(1, Math.floor(wTiles / 2));
      for (let i = 0; i < nWin + 1; i++) { const wx = x0 + (i + 0.5) * (x1 - x0) / (nWin + 1); if (Math.abs(wx - W / 2) < 34 && opts.door !== false) continue; const wy = wallTop + wallH * 0.28; g.fillStyle = '#f2f7fd'; rrect(g, wx - 14, wy + 21, 28, 5, 2); g.fill(); }
    });
  }
  // ---------------- VEGETACAO DA FOLHA (js/data/natureArt.js) ----------------
  // cada desenho vira a textura 'n_<nome>' ampliada nitida (3x sem suavizar e depois reduzida suave),
  // com sombra suave embaixo (as arvores tiveram a base isometrica removida no recorte)
  const NAT_SCALE = { tree: 1.38, bush: 0.95, fern: 0.9, rock_1: 0.72, rock_2: 0.72, rock_3: 0.82, rock_5: 0.82, rock_4: 1, rock_6: 1, rock_7: 1, stump: 0.85, log: 0.95, log_hollow: 0.95, mushroom_red: 0.8, grass_tall: 0.62 };
  function makeNature() {
    for (const name in (RPG.NATURE_ART || {})) {
      if (!scene.textures.exists('natsrc_' + name)) continue;
      const A = RPG.NATURE_ART[name], src = scene.textures.get('natsrc_' + name).getSourceImage();
      const s = NAT_SCALE[name] || NAT_SCALE[name.split('_')[0]] || 0.9, tree = name.startsWith('tree');
      const w = Math.round(A.w * s), h = Math.round(A.h * s), W = w + 16, H = h + 8;
      const big = canvas(A.w * 3, A.h * 3), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(src, 0, 0, A.w * 3, A.h * 3);
      reg('n_' + name, W, H, (g) => {
        if (tree) shadow(g, W / 2 + 4, H - 6, w * 0.3, 8, 0.3); else shadow(g, W / 2 + 2, H - 6, w * 0.38, Math.max(4, h * 0.1), 0.22);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(big, 8, H - 4 - h, w, h);
      });
    }
  }
  function makeBuildings() {
    house('house_red', 5, 3, '#c8513f', '#efe2c4', { timber: true, flowers: true, chimney: true });
    house('house_blue', 5, 3, '#3f6fc8', '#f0e8d6', { timber: true, chimney: true });
    house('house_green', 4, 3, '#4f8a4a', '#e8dcc0', { timber: true, flowers: true });
    house('house_village', 4, 3, '#d6a64a', '#c9a97a', { thatch: true, logs: true, flowers: true, gable: true });
    house('tavern', 7, 4, '#9a3a2a', '#e9d6b0', { timber: true, chimney: true, sign: '🍺', flowers: true });
    house('smithy', 6, 4, '#5a5a66', '#a8a29a', { stone: true, chimney: true, sign: '⚒', anvil: true });
    house('stable', 5, 3, '#8a5a33', '#b08a5a', { logs: true, door: false, gable: true });
    house('barracks', 5, 3, '#4a5a7a', '#b0aaa0', { stone: true, sign: '⚔' });
    house('house_big', 4, 3, '#d6a64a', '#c9a97a', { thatch: true, logs: true, flowers: true, gable: true });
    house('house_ruin', 4, 3, '#b8955a', '#a89070', { thatch: true, logs: true, gable: true });
    // castelo
    reg('castle', 15 * 48 + 40, 9 * 48 + 140, (g, W, H) => {
      const base = H - 6, x0 = 20, x1 = W - 20;
      shadow(g, W / 2, base, W / 2 - 10, 16, 0.3);
      const stone = (x, y, w, h, c = '#b9b4ae') => {
        g.fillStyle = OUT; g.fillRect(x - 3, y - 3, w + 6, h + 6);
        g.fillStyle = grad(g, 0, y, 0, y + h, [[0, U.shade(c, 0.12)], [1, U.shade(c, -0.2)]]); g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(40,30,50,0.22)'; g.lineWidth = 1.5;
        for (let yy = y + 12; yy < y + h; yy += 14) for (let xx = x + ((yy / 14 | 0) % 2) * 12; xx < x + w - 4; xx += 26) g.strokeRect(xx, yy, 26, 14);
        for (let xx = x; xx < x + w - 6; xx += 22) { g.fillStyle = OUT; g.fillRect(xx - 2, y - 16, 16, 16); g.fillStyle = U.shade(c, 0.1); g.fillRect(xx, y - 14, 12, 14); }
      };
      stone(x0 + 60, base - 300, x1 - x0 - 120, 300);
      // torres
      for (const tx of [x0, x1 - 110]) {
        stone(tx, base - 380, 110, 380, '#c4bfb8');
        g.fillStyle = OUT; g.beginPath(); g.moveTo(tx - 10, base - 392); g.lineTo(tx + 55, base - 500); g.lineTo(tx + 120, base - 392); g.closePath(); g.fill();
        g.fillStyle = grad(g, tx, 0, tx + 110, 0, [[0, '#4f6fd0'], [1, '#2a3f8a']]); g.beginPath(); g.moveTo(tx - 4, base - 395); g.lineTo(tx + 55, base - 492); g.lineTo(tx + 114, base - 395); g.closePath(); g.fill();
        g.fillStyle = '#ffd84d'; g.fillRect(tx + 53, base - 530, 3, 40); g.fillStyle = '#e94f4f'; g.beginPath(); g.moveTo(tx + 56, base - 530); g.lineTo(tx + 84, base - 520); g.lineTo(tx + 56, base - 510); g.fill();
        for (let k = 0; k < 3; k++) { g.fillStyle = OUT; rrect(g, tx + 42, base - 340 + k * 90, 26, 38, 12); g.fill(); g.fillStyle = '#ffdf8a'; rrect(g, tx + 45, base - 337 + k * 90, 20, 34, 10); g.fill(); }
      }
      // torre central
      stone(W / 2 - 80, base - 420, 160, 300, '#cfcac2');
      g.fillStyle = OUT; g.beginPath(); g.moveTo(W / 2 - 92, base - 432); g.lineTo(W / 2, base - 560); g.lineTo(W / 2 + 92, base - 432); g.fill();
      g.fillStyle = grad(g, W / 2 - 80, 0, W / 2 + 80, 0, [[0, '#5a7ae0'], [1, '#2a3f8a']]); g.beginPath(); g.moveTo(W / 2 - 86, base - 435); g.lineTo(W / 2, base - 552); g.lineTo(W / 2 + 86, base - 435); g.fill();
      circle(g, W / 2, base - 360, 30, OUT); circle(g, W / 2, base - 360, 26, '#8fd0ff'); circle(g, W / 2, base - 360, 12, '#ffd84d');
      // portao
      g.fillStyle = OUT; rrect(g, W / 2 - 46, base - 130, 92, 130, 44); g.fill();
      g.fillStyle = '#4e2e1a'; rrect(g, W / 2 - 40, base - 124, 80, 124, 40); g.fill();
      g.strokeStyle = '#2a1a10'; g.lineWidth = 3; for (let x = W / 2 - 30; x < W / 2 + 40; x += 14) { g.beginPath(); g.moveTo(x, base - 118); g.lineTo(x, base); g.stroke(); }
      // estandartes
      for (const bx of [W / 2 - 130, W / 2 + 110]) { g.fillStyle = OUT; g.fillRect(bx - 2, base - 250, 30, 110); g.fillStyle = '#3f5fc8'; g.fillRect(bx, base - 248, 26, 100); g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(bx + 13, base - 210, 8, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3f5fc8'; g.beginPath(); g.moveTo(bx, base - 148); g.lineTo(bx + 13, base - 136); g.lineTo(bx + 26, base - 148); g.fill(); }
    });
    // muralhas
    reg('wall_h', 48, 96, (g, w, h) => {
      g.fillStyle = OUT; g.fillRect(0, 20, w, h - 20);
      g.fillStyle = grad(g, 0, 22, 0, h, [[0, '#c4bfb8'], [1, '#8a857e']]); g.fillRect(0, 24, w, h - 26);
      g.strokeStyle = 'rgba(40,30,50,0.25)'; for (let y = 34; y < h; y += 14) for (let x = ((y / 14 | 0) % 2) * 12 - 12; x < w; x += 24) g.strokeRect(x, y, 24, 14);
      g.fillStyle = OUT; g.fillRect(4, 4, 18, 20); g.fillRect(28, 4, 18, 20);
      g.fillStyle = '#d0cbc4'; g.fillRect(6, 6, 14, 18); g.fillRect(30, 6, 14, 18);
    });
    reg('wall_v', 48, 96, (g, w, h) => {
      g.fillStyle = OUT; g.fillRect(6, 0, 36, h);
      g.fillStyle = grad(g, 8, 0, 40, 0, [[0, '#d0cbc4'], [1, '#948f88']]); g.fillRect(9, 0, 30, h - 2);
      g.strokeStyle = 'rgba(40,30,50,0.25)'; for (let y = 6; y < h; y += 14) g.strokeRect(9, y, 30, 14);
    });
    reg('tower', 76, 150, (g, w, h) => {
      shadow(g, w / 2, h - 4, 34, 8);
      g.fillStyle = OUT; g.fillRect(6, 30, w - 12, h - 32);
      g.fillStyle = grad(g, 8, 0, w - 8, 0, [[0, '#d6d1ca'], [1, '#8a857e']]); g.fillRect(9, 33, w - 18, h - 37);
      for (let x = 6; x < w - 8; x += 17) { g.fillStyle = OUT; g.fillRect(x, 14, 14, 18); g.fillStyle = '#d6d1ca'; g.fillRect(x + 2, 16, 10, 16); }
      g.fillStyle = OUT; rrect(g, w / 2 - 8, 60, 16, 26, 8); g.fill(); g.fillStyle = '#ffdf8a'; rrect(g, w / 2 - 5, 63, 10, 22, 5); g.fill();
    });
    reg('gate_h', 160, 120, (g, w, h) => {
      g.fillStyle = OUT; g.fillRect(0, 10, 26, h - 10); g.fillRect(w - 26, 10, 26, h - 10); g.fillRect(0, 4, w, 30);
      g.fillStyle = '#c4bfb8'; g.fillRect(3, 13, 20, h - 15); g.fillRect(w - 23, 13, 20, h - 15); g.fillStyle = '#b5b0a8'; g.fillRect(3, 7, w - 6, 24);
      g.fillStyle = '#3f5fc8'; g.fillRect(w / 2 - 20, 7, 40, 24); g.fillStyle = '#ffd84d'; circle(g, w / 2, 19, 7, '#ffd84d');
    });
    reg('gate_v', 48, 170, (g, w, h) => { g.fillStyle = OUT; g.fillRect(6, 0, 36, 26); g.fillRect(6, h - 30, 36, 30); g.fillStyle = '#c4bfb8'; g.fillRect(9, 3, 30, 20); g.fillRect(9, h - 27, 30, 24); });
    // feira
    const stall = (key, col) => reg(key, 150, 130, (g, w, h) => {
      shadow(g, w / 2, h - 6, 62, 10);
      g.fillStyle = OUT; g.fillRect(14, 40, 6, h - 46); g.fillRect(w - 20, 40, 6, h - 46);
      g.fillStyle = '#7a4f2e'; g.fillRect(16, 42, 2, h - 50); g.fillRect(w - 18, 42, 2, h - 50);
      g.fillStyle = OUT; g.fillRect(8, h - 50, w - 16, 36); g.fillStyle = '#9a6a3e'; g.fillRect(11, h - 47, w - 22, 30);
      for (let i = 0; i < 8; i++) circle(g, 24 + i * 14, h - 50, 6, ['#ff5d5d', '#ffd84d', '#7bd35a', '#ff9a3d'][i % 4]);
      g.fillStyle = OUT; g.beginPath(); g.moveTo(2, 46); g.lineTo(20, 8); g.lineTo(w - 20, 8); g.lineTo(w - 2, 46); g.fill();
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff4e0' : col; g.beginPath(); const xa = 6 + i * (w - 12) / 8, xb = 6 + (i + 1) * (w - 12) / 8; g.moveTo(xa, 44); g.lineTo(22 + i * (w - 44) / 8, 11); g.lineTo(22 + (i + 1) * (w - 44) / 8, 11); g.lineTo(xb, 44); g.fill(); }
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff4e0' : col; g.beginPath(); g.arc(6 + (i + 0.5) * (w - 12) / 8, 44, (w - 12) / 16, 0, Math.PI); g.fill(); }
    });
    stall('stall_red', '#d9473b'); stall('stall_blue', '#3f7ad9'); stall('stall_green', '#3fa85a'); stall('stall_yellow', '#e0a52a');
    reg('fountain_0', 160, 120, (g, w, h) => fountain(g, w, h, 0));
    reg('fountain_1', 160, 120, (g, w, h) => fountain(g, w, h, 1));
    reg('fountain_2', 160, 120, (g, w, h) => fountain(g, w, h, 2));
    reg('well', 80, 96, (g, w, h) => {
      shadow(g, w / 2, h - 6, 34, 8);
      ellipse(g, w / 2, h - 26, 34, 18, OUT); ellipse(g, w / 2, h - 28, 30, 14, '#9a958e'); ellipse(g, w / 2, h - 30, 22, 9, '#2a4a6a');
      g.fillStyle = OUT; g.fillRect(10, 14, 6, h - 40); g.fillRect(w - 16, 14, 6, h - 40);
      g.fillStyle = '#7a4f2e'; g.fillRect(12, 16, 2, h - 44); g.fillRect(w - 14, 16, 2, h - 44);
      g.fillStyle = OUT; g.beginPath(); g.moveTo(2, 22); g.lineTo(w / 2, 0); g.lineTo(w - 2, 22); g.fill(); g.fillStyle = '#a0522d'; g.beginPath(); g.moveTo(7, 20); g.lineTo(w / 2, 4); g.lineTo(w - 7, 20); g.fill();
    });
    reg('lamp', 30, 110, (g, w, h) => { shadow(g, w / 2, h - 4, 10, 4); g.fillStyle = OUT; g.fillRect(12, 20, 6, h - 22); g.fillStyle = '#3a3a48'; g.fillRect(13, 22, 4, h - 26); g.fillStyle = OUT; rrect(g, 3, 2, 24, 26, 5); g.fill(); g.fillStyle = '#ffe9a0'; rrect(g, 6, 6, 18, 18, 3); g.fill(); g.fillStyle = '#3a3a48'; g.fillRect(4, 0, 22, 4); });
    reg('bench', 90, 50, (g, w, h) => { shadow(g, w / 2, h - 4, 40, 6); g.fillStyle = OUT; g.fillRect(4, 14, w - 8, 14); g.fillRect(10, 26, 7, 20); g.fillRect(w - 17, 26, 7, 20); g.fillStyle = '#9a6a3e'; g.fillRect(6, 16, w - 12, 4); g.fillRect(6, 21, w - 12, 5); g.fillStyle = OUT; g.fillRect(4, 2, w - 8, 10); g.fillStyle = '#8a5a33'; g.fillRect(6, 4, w - 12, 6); });
    reg('barrel', 40, 52, (g, w, h) => { shadow(g, w / 2, h - 4, 16, 5); g.fillStyle = OUT; rrect(g, 4, 6, 32, 42, 10); g.fill(); g.fillStyle = grad(g, 6, 0, 34, 0, [[0, '#b07a44'], [0.5, '#8a5a33'], [1, '#5e3b22']]); rrect(g, 7, 9, 26, 36, 8); g.fill(); g.fillStyle = '#4a4a55'; g.fillRect(7, 16, 26, 3); g.fillRect(7, 35, 26, 3); ellipse(g, 20, 10, 12, 4, '#a0703e'); });
    reg('crate', 44, 48, (g, w, h) => { shadow(g, w / 2, h - 4, 18, 5); g.fillStyle = OUT; g.fillRect(4, 8, 36, 36); g.fillStyle = '#b8864e'; g.fillRect(7, 11, 30, 30); g.strokeStyle = '#7a5230'; g.lineWidth = 3; g.strokeRect(9, 13, 26, 26); g.beginPath(); g.moveTo(9, 13); g.lineTo(35, 39); g.stroke(); });
    reg('haystack', 70, 60, (g, w, h) => { shadow(g, w / 2, h - 5, 30, 7); blob(g, [[22, 38, 16], [46, 38, 16], [34, 26, 18]], '#e0b84a'); g.strokeStyle = '#b88a2a'; for (let i = 0; i < 18; i++) { const x = 16 + Math.random() * 38, y = 20 + Math.random() * 28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 7); g.stroke(); } });
    reg('crop_0', 40, 50, (g) => crop(g, 0)); reg('crop_1', 40, 50, (g) => crop(g, 1)); reg('crop_cut', 40, 50, (g) => { g.fillStyle = '#8a6a2a'; for (let i = 0; i < 4; i++) g.fillRect(8 + i * 7, 40, 3, 6); });
    reg('fence_h', 48, 40, (g, w) => { g.fillStyle = OUT; g.fillRect(0, 12, w, 8); g.fillRect(0, 24, w, 8); g.fillRect(4, 4, 8, 34); g.fillStyle = '#a0703e'; g.fillRect(0, 14, w, 4); g.fillRect(0, 26, w, 4); g.fillRect(6, 6, 4, 30); });
    reg('fence_v', 20, 52, (g) => { g.fillStyle = OUT; g.fillRect(6, 0, 8, 50); g.fillStyle = '#a0703e'; g.fillRect(8, 2, 4, 46); });
    reg('fence_post', 18, 42, (g) => { g.fillStyle = OUT; g.fillRect(4, 2, 10, 38); g.fillStyle = '#a0703e'; g.fillRect(6, 4, 6, 34); });
    reg('scarecrow', 60, 100, (g, w, h) => { g.fillStyle = OUT; g.fillRect(27, 20, 6, 78); g.fillRect(6, 40, 48, 6); g.fillStyle = '#7a4f2e'; g.fillRect(28, 22, 4, 74); blob(g, [[30, 52, 12]], '#c4553a'); blob(g, [[30, 26, 11]], '#e8d6a0'); g.fillStyle = OUT; g.fillRect(25, 24, 3, 3); g.fillRect(33, 24, 3, 3); g.fillStyle = '#8a6a2a'; g.beginPath(); g.moveTo(12, 20); g.lineTo(30, 4); g.lineTo(48, 20); g.fill(); });
    reg('windmill', 200, 240, (g, w, h) => {
      shadow(g, w / 2, h - 6, 70, 14);
      g.fillStyle = OUT; g.beginPath(); g.moveTo(w / 2 - 56, h - 4); g.lineTo(w / 2 - 38, 70); g.lineTo(w / 2 + 38, 70); g.lineTo(w / 2 + 56, h - 4); g.fill();
      g.fillStyle = grad(g, w / 2 - 50, 0, w / 2 + 50, 0, [[0, '#efe2c4'], [1, '#b8a888']]); g.beginPath(); g.moveTo(w / 2 - 51, h - 7); g.lineTo(w / 2 - 35, 74); g.lineTo(w / 2 + 35, 74); g.lineTo(w / 2 + 51, h - 7); g.fill();
      g.fillStyle = OUT; g.beginPath(); g.moveTo(w / 2 - 46, 76); g.lineTo(w / 2, 30); g.lineTo(w / 2 + 46, 76); g.fill(); g.fillStyle = '#b5553a'; g.beginPath(); g.moveTo(w / 2 - 40, 72); g.lineTo(w / 2, 36); g.lineTo(w / 2 + 40, 72); g.fill();
      g.fillStyle = OUT; rrect(g, w / 2 - 14, h - 50, 28, 46, 12); g.fill(); g.fillStyle = '#6b4428'; rrect(g, w / 2 - 11, h - 47, 22, 43, 10); g.fill();
    });
    reg('windmill_blades', 200, 200, (g, w, h) => {
      for (let i = 0; i < 4; i++) { g.save(); g.translate(w / 2, h / 2); g.rotate(i * Math.PI / 2); g.fillStyle = OUT; g.fillRect(-5, -96, 10, 96); g.fillRect(4, -92, 26, 70); g.fillStyle = '#7a4f2e'; g.fillRect(-3, -94, 6, 94); g.fillStyle = '#f3ead8'; g.fillRect(6, -89, 22, 64); g.strokeStyle = '#b8a888'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(6, -80 + k * 16); g.lineTo(28, -80 + k * 16); g.stroke(); } g.restore(); }
      circle(g, w / 2, h / 2, 10, OUT); circle(g, w / 2, h / 2, 7, '#7a4f2e');
    });
    reg('tent', 150, 110, (g, w, h) => tent(g, w, h, '#c9b08a', '#a08060'));
    reg('tent_dark', 150, 110, (g, w, h) => tent(g, w, h, '#4a4458', '#2e2a3a'));
    for (let f = 0; f < 3; f++) reg('campfire_' + f, 60, 64, (g, w, h) => {
      shadow(g, w / 2, h - 10, 24, 7);
      g.fillStyle = OUT; g.save(); g.translate(w / 2, h - 12); for (const a of [-0.4, 0.4]) { g.save(); g.rotate(a); g.fillRect(-20, -4, 40, 8); g.fillStyle = '#7a4f2e'; g.fillRect(-18, -2, 36, 4); g.fillStyle = OUT; g.restore(); } g.restore();
      const fl = [[0, 1, 0.8], [1, 0.85, 1], [2, 1.1, 0.9]][f];
      g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(w / 2 - 14, h - 14); g.quadraticCurveTo(w / 2 - 12 * fl[1], h - 40, w / 2 + 2 * (f - 1), h - 54 * fl[2]); g.quadraticCurveTo(w / 2 + 12 * fl[1], h - 36, w / 2 + 14, h - 14); g.fill();
      g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(w / 2 - 8, h - 14); g.quadraticCurveTo(w / 2 - 6, h - 30, w / 2 - (f - 1) * 2, h - 40 * fl[2]); g.quadraticCurveTo(w / 2 + 7, h - 28, w / 2 + 8, h - 14); g.fill();
    });
    reg('log_seat', 80, 34, (g, w, h) => { shadow(g, w / 2, h - 4, 36, 5); g.fillStyle = OUT; rrect(g, 4, 6, w - 8, 22, 10); g.fill(); g.fillStyle = '#8a5a33'; rrect(g, 7, 9, w - 14, 16, 8); g.fill(); ellipse(g, w - 12, 17, 6, 8, '#c59a64'); });
    reg('grave', 36, 50, (g, w, h) => { shadow(g, w / 2, h - 4, 14, 4); g.fillStyle = OUT; rrect(g, 5, 6, 26, 40, 12); g.fill(); g.fillStyle = '#9a9aa8'; rrect(g, 8, 9, 20, 36, 10); g.fill(); g.fillStyle = '#6a6a78'; g.fillRect(16, 16, 4, 16); g.fillRect(11, 21, 14, 4); });
    reg('sign', 48, 60, (g, w, h) => { shadow(g, w / 2, h - 4, 14, 4); g.fillStyle = OUT; g.fillRect(21, 20, 6, 38); g.fillRect(4, 6, 40, 24); g.fillStyle = '#7a4f2e'; g.fillRect(22, 22, 4, 34); g.fillStyle = '#c9944a'; g.fillRect(6, 8, 36, 20); g.fillStyle = '#6b4428'; for (let i = 0; i < 3; i++) g.fillRect(10, 12 + i * 5, 20 + (i % 2) * 6, 2); });
    reg('dummy', 50, 90, (g, w, h) => { shadow(g, w / 2, h - 4, 16, 5); g.fillStyle = OUT; g.fillRect(22, 30, 6, 58); g.fillRect(4, 40, 42, 7); g.fillStyle = '#8a5a33'; g.fillRect(23, 32, 4, 54); blob(g, [[25, 50, 13]], '#d8c08a'); blob(g, [[25, 22, 12]], '#d8c08a'); g.strokeStyle = '#c4553a'; g.lineWidth = 3; g.beginPath(); g.arc(25, 50, 6, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(25, 50, 1.5, 0, Math.PI * 2); g.stroke(); });
    // ruinas
    reg('pillar', 50, 130, (g, w, h) => { shadow(g, w / 2, h - 4, 20, 6); g.fillStyle = OUT; g.fillRect(8, 16, 34, h - 20); g.fillRect(2, h - 18, 46, 16); g.fillRect(2, 6, 46, 16); g.fillStyle = grad(g, 10, 0, 40, 0, [[0, '#dcd6c8'], [1, '#9c9686']]); g.fillRect(11, 20, 28, h - 38); g.fillStyle = '#cfc8b8'; g.fillRect(5, h - 15, 40, 10); g.fillRect(5, 9, 40, 10); g.strokeStyle = 'rgba(0,0,0,0.15)'; for (let x = 15; x < 38; x += 6) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x, h - 20); g.stroke(); } g.fillStyle = '#5f9a4a'; blob(g, [[12, 60, 5], [14, 70, 4], [38, 90, 5]], '#5f9a4a', null); });
    reg('pillar_broken', 50, 80, (g, w, h) => { shadow(g, w / 2, h - 4, 20, 6); g.fillStyle = OUT; g.beginPath(); g.moveTo(8, h - 18); g.lineTo(8, 24); g.lineTo(20, 14); g.lineTo(30, 26); g.lineTo(42, 18); g.lineTo(42, h - 18); g.fill(); g.fillRect(2, h - 18, 46, 16); g.fillStyle = '#c8c2b2'; g.beginPath(); g.moveTo(11, h - 18); g.lineTo(11, 26); g.lineTo(20, 18); g.lineTo(30, 30); g.lineTo(39, 22); g.lineTo(39, h - 18); g.fill(); g.fillStyle = '#cfc8b8'; g.fillRect(5, h - 15, 40, 10); blob(g, [[30, 40, 6], [16, 50, 4]], '#5f9a4a', null); });
    reg('runestone', 50, 80, (g, w, h) => { shadow(g, w / 2, h - 4, 20, 6); g.fillStyle = OUT; rrect(g, 6, 6, 38, h - 10, 14); g.fill(); g.fillStyle = grad(g, 8, 0, 42, 0, [[0, '#8a8f9c'], [1, '#5a5f6c']]); rrect(g, 9, 9, 32, h - 16, 12); g.fill(); g.strokeStyle = '#8fffd0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(25, 18); g.lineTo(25, 50); g.moveTo(17, 26); g.lineTo(33, 34); g.moveTo(33, 26); g.lineTo(17, 42); g.stroke(); });
    reg('altar', 100, 60, (g, w, h) => { shadow(g, w / 2, h - 4, 44, 8); g.fillStyle = OUT; g.fillRect(6, 18, w - 12, h - 22); g.fillStyle = '#b8b2a2'; g.fillRect(9, 21, w - 18, h - 28); g.fillStyle = '#d6d0c0'; g.fillRect(9, 21, w - 18, 8); circle(g, w / 2, 20, 10, OUT); circle(g, w / 2, 20, 7, '#7dffcf'); });
    reg('ruin_wall', 200, 90, (g, w, h) => { shadow(g, w / 2, h - 4, 90, 8); g.fillStyle = OUT; g.beginPath(); g.moveTo(4, h - 4); g.lineTo(4, 30); g.lineTo(40, 20); g.lineTo(70, 36); g.lineTo(110, 10); g.lineTo(150, 30); g.lineTo(196, 40); g.lineTo(196, h - 4); g.fill(); g.fillStyle = '#b8b2a2'; g.beginPath(); g.moveTo(8, h - 8); g.lineTo(8, 33); g.lineTo(40, 25); g.lineTo(70, 40); g.lineTo(110, 15); g.lineTo(150, 34); g.lineTo(192, 44); g.lineTo(192, h - 8); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.18)'; for (let y = 40; y < h - 8; y += 13) for (let x = 8 + ((y / 13 | 0) % 2) * 12; x < 190; x += 24) g.strokeRect(x, y, 24, 13); blob(g, [[30, 40, 8], [120, 30, 7], [170, 50, 9]], '#4f8a46', null); });
    reg('standing_stone', 44, 100, (g, w, h) => { shadow(g, w / 2, h - 4, 18, 5); g.fillStyle = OUT; g.beginPath(); g.moveTo(6, h - 4); g.lineTo(10, 14); g.lineTo(24, 4); g.lineTo(36, 16); g.lineTo(38, h - 4); g.fill(); g.fillStyle = grad(g, 8, 0, 36, 0, [[0, '#9aa0ac'], [1, '#5f6470']]); g.beginPath(); g.moveTo(10, h - 7); g.lineTo(13, 16); g.lineTo(24, 8); g.lineTo(33, 18); g.lineTo(35, h - 7); g.fill(); g.fillStyle = '#9ff0ff'; g.fillRect(20, 40, 4, 14); });
    for (let f = 0; f < 4; f++) reg('waterfall_' + f, 220, 240, (g, w, h) => waterfall(g, w, h, f));
    reg('cave_entrance', 190, 140, (g, w, h) => {
      blob(g, [[40, 90, 40], [95, 60, 58], [150, 90, 40], [70, 110, 30], [120, 110, 30]], '#6f6a74');
      circle(g, 80, 50, 26, '#8a8590'); circle(g, 120, 60, 20, '#8a8590');
      g.fillStyle = OUT; g.beginPath(); g.ellipse(w / 2, h - 30, 42, 50, 0, Math.PI, 0); g.lineTo(w / 2 + 42, h - 4); g.lineTo(w / 2 - 42, h - 4); g.fill();
      g.fillStyle = rgrad(g, w / 2, h - 20, 4, 50, [[0, '#000'], [1, '#1a1220']]); g.beginPath(); g.ellipse(w / 2, h - 30, 36, 44, 0, Math.PI, 0); g.lineTo(w / 2 + 36, h - 4); g.lineTo(w / 2 - 36, h - 4); g.fill();
      blob(g, [[50, 40, 6], [140, 70, 7]], '#4f8a46', null);
    });
    reg('ore_rock', 60, 54, (g, w, h) => { shadow(g, w / 2, h - 5, 24, 6); blob(g, [[22, 32, 15], [38, 32, 14], [30, 22, 13]], '#6e6874'); circle(g, 28, 22, 8, '#8a8590'); for (const [x, y] of [[20, 30], [36, 26], [30, 38], [42, 36]]) blob(g, [[x, y, 3.5]], '#e7a86a', OUT, 1.5); });
    reg('ore_rock_empty', 60, 54, (g, w, h) => { shadow(g, w / 2, h - 5, 22, 6); blob(g, [[24, 34, 13], [36, 34, 12]], '#6e6874'); });
    reg('chest', 50, 46, (g, w, h) => chest(g, w, h, false));
    reg('chest_open', 50, 46, (g, w, h) => chest(g, w, h, true));
    reg('bridge_wood', 7 * 48, 120, (g, w, h) => bridge(g, w, h, false));
    reg('bridge_stone', 7 * 48, 120, (g, w, h) => bridge(g, w, h, true));
    reg('dock', 120, 70, (g, w, h) => { g.fillStyle = OUT; g.fillRect(0, 10, w, 44); g.fillStyle = '#9a6a3e'; for (let x = 2; x < w - 2; x += 14) { g.fillRect(x, 13, 12, 38); } g.fillStyle = OUT; for (const x of [8, w - 14]) g.fillRect(x, 50, 8, 18); });
    reg('boat', 110, 60, (g, w, h) => { g.fillStyle = OUT; g.beginPath(); g.moveTo(4, 20); g.quadraticCurveTo(w / 2, 70, w - 4, 20); g.lineTo(w - 12, 14); g.lineTo(12, 14); g.fill(); g.fillStyle = '#8a5a33'; g.beginPath(); g.moveTo(10, 20); g.quadraticCurveTo(w / 2, 62, w - 10, 20); g.lineTo(w - 14, 17); g.lineTo(14, 17); g.fill(); g.fillStyle = '#6b4428'; g.fillRect(30, 22, 50, 5); });
    reg('letter_spot', 40, 30, (g) => { shadow(g, 20, 24, 14, 4); g.fillStyle = OUT; g.fillRect(6, 8, 28, 18); g.fillStyle = '#f3e3c3'; g.fillRect(8, 10, 24, 14); g.strokeStyle = '#b89a6a'; g.beginPath(); g.moveTo(8, 10); g.lineTo(20, 19); g.lineTo(32, 10); g.stroke(); circle(g, 20, 19, 3, '#c43a3a'); });
  }
  function fountain(g, w, h, f) {
    shadow(g, w / 2, h - 10, 70, 14);
    ellipse(g, w / 2, h - 30, 72, 30, OUT); ellipse(g, w / 2, h - 32, 68, 26, '#b9b4ae'); ellipse(g, w / 2, h - 34, 60, 20, '#4a8ad0');
    ellipse(g, w / 2, h - 36, 52, 15, '#6aaee8');
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + f * 0.5; ellipse(g, w / 2 + Math.cos(a) * 34, h - 34 + Math.sin(a) * 10, 6, 2, 'rgba(255,255,255,0.6)'); }
    g.fillStyle = OUT; g.fillRect(w / 2 - 9, h - 78, 18, 44); g.fillStyle = '#cfcac2'; g.fillRect(w / 2 - 6, h - 76, 12, 42);
    ellipse(g, w / 2, h - 78, 24, 8, OUT); ellipse(g, w / 2, h - 79, 21, 6, '#cfcac2');
    g.strokeStyle = 'rgba(190,230,255,0.9)'; g.lineWidth = 3;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, h - 96); g.quadraticCurveTo(w / 2 + s * (22 + f * 2), h - 112 + f * 2, w / 2 + s * (34 + f * 2), h - 44); g.stroke(); }
    g.beginPath(); g.moveTo(w / 2, h - 80); g.lineTo(w / 2, h - 106 - f * 3); g.stroke();
    for (let i = 0; i < 6; i++) circle(g, w / 2 + (Math.random() - 0.5) * 70, h - 40 - Math.random() * 30, 1.8, 'rgba(255,255,255,0.8)');
  }
  function crop(g, f) { g.strokeStyle = '#b89a3a'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = 8 + i * 8; g.beginPath(); g.moveTo(x, 48); g.quadraticCurveTo(x + (f ? 3 : -3), 30, x + (f ? 4 : -2), 14); g.stroke(); g.fillStyle = '#f0c850'; g.beginPath(); g.ellipse(x + (f ? 4 : -2), 12, 3, 7, f ? 0.3 : -0.2, 0, Math.PI * 2); g.fill(); } }
  function tent(g, w, h, c1, c2) { shadow(g, w / 2, h - 6, 66, 10); g.fillStyle = OUT; g.beginPath(); g.moveTo(4, h - 6); g.lineTo(w / 2, 6); g.lineTo(w - 4, h - 6); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(10, h - 9); g.lineTo(w / 2, 12); g.lineTo(w - 10, h - 9); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(w / 2, 12); g.lineTo(w / 2 + 26, h - 9); g.lineTo(w / 2 - 26, h - 9); g.fill(); g.fillStyle = '#1a1220'; g.beginPath(); g.moveTo(w / 2, 50); g.lineTo(w / 2 + 16, h - 9); g.lineTo(w / 2 - 16, h - 9); g.fill(); }
  function chest(g, w, h, open) {
    shadow(g, w / 2, h - 4, 20, 5);
    g.fillStyle = OUT; g.fillRect(4, 18, 42, 26); g.fillStyle = '#9a5a2a'; g.fillRect(7, 21, 36, 20); g.fillStyle = '#ffd24d'; g.fillRect(7, 27, 36, 3); g.fillRect(22, 21, 6, 20);
    if (open) { g.fillStyle = OUT; g.fillRect(4, 2, 42, 18); g.fillStyle = '#7a4520'; g.fillRect(7, 5, 36, 13); g.fillStyle = '#ffe9a0'; g.fillRect(9, 17, 32, 4); }
    else { g.fillStyle = OUT; rrect(g, 4, 6, 42, 16, 7); g.fill(); g.fillStyle = '#b06a32'; rrect(g, 7, 9, 36, 11, 5); g.fill(); g.fillStyle = '#ffd24d'; g.fillRect(22, 9, 6, 11); g.fillRect(23, 16, 4, 7); }
  }
  function bridge(g, w, h, stone) {
    shadow(g, w / 2, h - 18, w / 2 - 10, 10, 0.35);
    if (stone) {
      g.fillStyle = OUT; g.fillRect(0, 24, w, 70); g.fillStyle = '#b9b4ae'; g.fillRect(0, 27, w, 64);
      g.strokeStyle = 'rgba(40,30,50,0.25)'; for (let y = 30; y < 90; y += 14) for (let x = ((y / 14 | 0) % 2) * 12; x < w; x += 24) g.strokeRect(x, y, 24, 14);
      g.fillStyle = OUT; g.fillRect(0, 16, w, 12); g.fillRect(0, 88, w, 12); g.fillStyle = '#d0cbc4'; g.fillRect(0, 18, w, 8); g.fillRect(0, 90, w, 8);
    } else {
      g.fillStyle = OUT; g.fillRect(0, 28, w, 66);
      for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#a0703e' : '#8e6034'; g.fillRect(x + 1, 31, 14, 60); }
      g.fillStyle = OUT; g.fillRect(0, 18, w, 8); g.fillRect(0, 92, w, 8);
      g.fillStyle = '#7a4f2e'; g.fillRect(0, 20, w, 4); g.fillRect(0, 94, w, 4);
      for (let x = 6; x < w; x += 48) { g.fillStyle = OUT; g.fillRect(x, 10, 10, 18); g.fillRect(x, 88, 10, 20); g.fillStyle = '#6b4428'; g.fillRect(x + 2, 12, 6, 14); g.fillRect(x + 2, 90, 6, 16); }
    }
  }
  function waterfall(g, w, h, f) {
    // penhasco
    blob(g, [[30, 120, 40], [w - 30, 120, 40], [50, 60, 46], [w - 50, 60, 46], [w / 2, 40, 40]], '#6a6570');
    circle(g, 50, 52, 24, '#857f8a'); circle(g, w - 60, 50, 22, '#857f8a');
    // queda d'agua
    const x0 = w / 2 - 36, x1 = w / 2 + 36;
    g.fillStyle = grad(g, x0, 0, x1, 0, [[0, '#4a8ad0'], [0.5, '#8fd0ff'], [1, '#4a8ad0']]); g.fillRect(x0, 30, x1 - x0, h - 60);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const x = x0 + 6 + i * 8; const off = ((f * 18 + i * 23) % 60); g.beginPath(); g.moveTo(x, 30 + off); g.lineTo(x, 30 + off + 30); g.stroke(); g.beginPath(); g.moveTo(x, 30 + off + 90); g.lineTo(x, 30 + off + 115); g.stroke(); }
    for (let i = 0; i < 14; i++) circle(g, w / 2 + (Math.random() - 0.5) * 100, h - 34 + (Math.random() - 0.5) * 24, 5 + Math.random() * 9, 'rgba(255,255,255,0.55)');
  }

  // ---------------- INTERIORES (mobilia) ----------------
  function makeFurniture() {
    reg('bar_counter', 6 * 48, 80, (g, w, h) => { g.fillStyle = OUT; g.fillRect(0, 20, w, h - 22); g.fillStyle = '#8a5a33'; g.fillRect(3, 34, w - 6, h - 38); g.fillStyle = '#b07a44'; g.fillRect(3, 23, w - 6, 13); for (let x = 20; x < w; x += 40) { g.fillStyle = '#ffd84d'; rrect(g, x, 10, 12, 16, 3); g.fill(); g.fillStyle = '#fff'; g.fillRect(x, 10, 12, 4); } });
    reg('shelf', 96, 100, (g, w, h) => { g.fillStyle = OUT; g.fillRect(2, 4, w - 4, h - 6); g.fillStyle = '#6b4428'; g.fillRect(5, 7, w - 10, h - 12); for (let s = 0; s < 3; s++) { g.fillStyle = '#8a5a33'; g.fillRect(5, 30 + s * 26, w - 10, 4); for (let i = 0; i < 6; i++) { g.fillStyle = ['#c43a3a', '#3a7ac4', '#4fae4a', '#ffd84d'][(i + s) % 4]; rrect(g, 10 + i * 13, 14 + s * 26, 9, 16, 3); g.fill(); } } });
    reg('bookshelf', 96, 110, (g, w, h) => { g.fillStyle = OUT; g.fillRect(2, 4, w - 4, h - 6); g.fillStyle = '#5a3a26'; g.fillRect(5, 7, w - 10, h - 12); for (let s = 0; s < 4; s++) { for (let i = 0; i < 10; i++) { g.fillStyle = ['#7a2a2a', '#2a4a7a', '#3a6a3a', '#8a6a2a', '#5a2a6a'][(i * 3 + s) % 5]; g.fillRect(9 + i * 8, 10 + s * 24, 6, 20); } g.fillStyle = '#3a2214'; g.fillRect(5, 30 + s * 24, w - 10, 3); } });
    reg('table', 96, 60, (g, w, h) => { shadow(g, w / 2, h - 4, 40, 6); g.fillStyle = OUT; g.fillRect(4, 8, w - 8, 26); g.fillRect(10, 30, 8, 26); g.fillRect(w - 18, 30, 8, 26); g.fillStyle = '#b07a44'; g.fillRect(7, 11, w - 14, 18); g.fillStyle = '#8a5a33'; g.fillRect(12, 30, 4, 24); g.fillRect(w - 16, 30, 4, 24); ellipse(g, 30, 16, 7, 4, '#fff'); ellipse(g, 62, 18, 6, 4, '#ffd84d'); });
    reg('stool', 30, 30, (g) => { g.fillStyle = OUT; g.fillRect(6, 6, 18, 20); g.fillStyle = '#8a5a33'; g.fillRect(8, 8, 14, 8); g.fillRect(9, 16, 3, 9); g.fillRect(18, 16, 3, 9); });
    reg('fireplace', 96, 110, (g, w, h) => { g.fillStyle = OUT; g.fillRect(2, 4, w - 4, h - 6); g.fillStyle = '#8a857e'; g.fillRect(5, 7, w - 10, h - 12); g.fillStyle = '#1a1220'; rrect(g, 20, 40, w - 40, h - 48, 16); g.fill(); g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(30, h - 10); g.quadraticCurveTo(w / 2, 30, w - 30, h - 10); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(38, h - 10); g.quadraticCurveTo(w / 2, 56, w - 38, h - 10); g.fill(); });
    reg('forge', 96, 100, (g, w, h) => { g.fillStyle = OUT; g.fillRect(2, 20, w - 4, h - 22); g.fillStyle = '#6a6570'; g.fillRect(5, 23, w - 10, h - 28); g.fillStyle = '#ff6a1a'; rrect(g, 16, 40, w - 32, 30, 8); g.fill(); g.fillStyle = '#ffd24d'; rrect(g, 26, 48, w - 52, 14, 6); g.fill(); g.fillStyle = OUT; g.fillRect(w / 2 - 14, 0, 28, 24); g.fillStyle = '#4a4550'; g.fillRect(w / 2 - 11, 0, 22, 22); });
    reg('anvil', 60, 50, (g, w, h) => { shadow(g, w / 2, h - 4, 22, 5); g.fillStyle = OUT; g.fillRect(6, 10, 48, 14); g.fillRect(20, 22, 20, 24); g.fillStyle = '#4a4a55'; g.fillRect(9, 13, 42, 8); g.fillRect(23, 22, 14, 22); g.fillStyle = '#8a8a99'; g.fillRect(9, 13, 42, 3); });
    reg('weapon_rack', 60, 100, (g, w, h) => { g.fillStyle = OUT; g.fillRect(4, 70, w - 8, 10); g.fillStyle = '#7a4f2e'; g.fillRect(6, 72, w - 12, 6); for (let i = 0; i < 3; i++) { g.fillStyle = OUT; g.fillRect(12 + i * 16, 8, 6, 80); g.fillStyle = '#c9d2dc'; g.fillRect(13 + i * 16, 10, 4, 56); g.fillStyle = '#7a4f2e'; g.fillRect(10 + i * 16, 64, 10, 4); } });
    reg('bed', 52, 100, (g, w, h) => { shadow(g, w / 2, h - 4, 22, 6); g.fillStyle = OUT; g.fillRect(2, 4, w - 4, h - 8); g.fillStyle = '#8a5a33'; g.fillRect(5, 7, w - 10, h - 14); g.fillStyle = '#f3ead8'; rrect(g, 8, 10, w - 16, 20, 6); g.fill(); g.fillStyle = '#5a7ad0'; g.fillRect(7, 32, w - 14, h - 44); g.fillStyle = '#7a9ae8'; g.fillRect(7, 32, w - 14, 8); });
    reg('herb_table', 96, 60, (g, w, h) => { shadow(g, w / 2, h - 4, 40, 6); g.fillStyle = OUT; g.fillRect(4, 8, w - 8, 26); g.fillStyle = '#b07a44'; g.fillRect(7, 11, w - 14, 18); for (let i = 0; i < 5; i++) blob(g, [[16 + i * 16, 12, 6]], ['#5fc24a', '#a6f0ff', '#ff8aa0'][i % 3], OUT, 1.5); g.fillStyle = OUT; g.fillRect(10, 30, 8, 26); g.fillRect(w - 18, 30, 8, 26); });
    reg('throne', 96, 130, (g, w, h) => { shadow(g, w / 2, h - 4, 40, 8); g.fillStyle = OUT; rrect(g, 14, 2, w - 28, h - 30, 18); g.fill(); g.fillStyle = '#c43a3a'; rrect(g, 18, 6, w - 36, h - 40, 14); g.fill(); g.fillStyle = '#ffd24d'; g.fillRect(14, h - 40, w - 28, 10); g.fillStyle = OUT; g.fillRect(6, h - 32, w - 12, 30); g.fillStyle = '#ffd24d'; g.fillRect(9, h - 29, w - 18, 24); circle(g, w / 2, 20, 8, '#8fd0ff'); });
    reg('column', 50, 160, (g, w, h) => { shadow(g, w / 2, h - 4, 20, 6); g.fillStyle = OUT; g.fillRect(8, 10, 34, h - 14); g.fillStyle = grad(g, 10, 0, 40, 0, [[0, '#e6e0d6'], [1, '#9c968a']]); g.fillRect(11, 13, 28, h - 20); g.fillStyle = OUT; g.fillRect(2, 2, 46, 14); g.fillRect(2, h - 16, 46, 14); g.fillStyle = '#d6d0c6'; g.fillRect(5, 5, 40, 8); g.fillRect(5, h - 13, 40, 8); });
    reg('banner', 40, 90, (g, w, h) => { g.fillStyle = OUT; g.fillRect(2, 0, w - 4, 6); g.fillRect(5, 4, w - 10, h - 14); g.fillStyle = '#3f5fc8'; g.fillRect(8, 6, w - 16, h - 20); g.fillStyle = '#ffd84d'; circle(g, w / 2, 34, 8, '#ffd84d'); g.fillStyle = '#3f5fc8'; g.beginPath(); g.moveTo(8, h - 14); g.lineTo(w / 2, h - 2); g.lineTo(w - 8, h - 14); g.fill(); });
    reg('brazier', 40, 70, (g, w, h) => { shadow(g, w / 2, h - 4, 14, 4); g.fillStyle = OUT; g.fillRect(16, 30, 8, 36); g.beginPath(); g.moveTo(4, 24); g.lineTo(36, 24); g.lineTo(30, 36); g.lineTo(10, 36); g.fill(); g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(8, 25); g.quadraticCurveTo(20, -4, 32, 25); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(13, 25); g.quadraticCurveTo(20, 6, 27, 25); g.fill(); });
    reg('crystal_dark', 50, 70, (g, w, h) => crystal(g, w, h, '#9b6bff', '#5a2ab8'));
    reg('crystal_blue', 40, 56, (g, w, h) => crystal(g, w, h, '#7fdfff', '#2a7ab8'));
    reg('stalagmite', 40, 64, (g, w, h) => { shadow(g, w / 2, h - 4, 14, 4); g.fillStyle = OUT; g.beginPath(); g.moveTo(4, h - 4); g.lineTo(w / 2, 2); g.lineTo(w - 4, h - 4); g.fill(); g.fillStyle = grad(g, 6, 0, w - 6, 0, [[0, '#8a8094'], [1, '#4a4054']]); g.beginPath(); g.moveTo(8, h - 6); g.lineTo(w / 2, 8); g.lineTo(w - 8, h - 6); g.fill(); });
  }
  function crystal(g, w, h, c1, c2) { shadow(g, w / 2, h - 4, w / 2 - 6, 5); const shards = [[w / 2, 4, 10], [w / 2 - 12, 18, 7], [w / 2 + 12, 16, 7]]; for (const [x, top, hw] of shards) { g.fillStyle = OUT; g.beginPath(); g.moveTo(x - hw - 3, h - 4); g.lineTo(x, top - 3); g.lineTo(x + hw + 3, h - 4); g.fill(); g.fillStyle = grad(g, x - hw, 0, x + hw, 0, [[0, c1], [1, c2]]); g.beginPath(); g.moveTo(x - hw, h - 6); g.lineTo(x, top); g.lineTo(x + hw, h - 6); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(x - hw * 0.5, h - 10); g.lineTo(x, top + 6); g.lineTo(x - 1, h - 10); g.fill(); } }

  // ---------------- INIMIGOS ----------------
  function eyes(g, x, y, s, col = '#1a1220', angry = false) {
    for (const d of [-1, 1]) { ellipse(g, x + d * s * 1.6, y, s * 0.9, s * 1.2, '#fff'); ellipse(g, x + d * s * 1.6, y + s * 0.2, s * 0.6, s * 0.85, col); circle(g, x + d * s * 1.6 - s * 0.2, y - s * 0.3, s * 0.28, '#fff'); if (angry) { g.strokeStyle = OUT; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + d * s * 0.6, y - s * 1.1); g.lineTo(x + d * s * 2.6, y - s * 1.7); g.stroke(); } }
  }
  function makeEnemies() {
    for (const [id, c1, c2] of [['slime', '#6fdc7a', '#2f9a4a'], ['slime_azul', '#7fc8ff', '#2a6ab8']]) for (let f = 0; f < 3; f++) reg(`enemy_${id}_${f}`, 70, 64, (g, w, h) => {
      const sq = [1, 1.12, 0.9][f], ry = 22 / sq, rx = 26 * sq;
      shadow(g, w / 2, h - 6, rx, 6);
      g.fillStyle = OUT; g.beginPath(); g.ellipse(w / 2, h - 8 - ry, rx + 3, ry + 3, 0, Math.PI, 0); g.lineTo(w / 2 + rx + 3, h - 6); g.lineTo(w / 2 - rx - 3, h - 6); g.fill();
      g.fillStyle = grad(g, 0, h - 8 - ry * 2, 0, h - 6, [[0, c1], [1, c2]]); g.beginPath(); g.ellipse(w / 2, h - 8 - ry, rx, ry, 0, Math.PI, 0); g.lineTo(w / 2 + rx, h - 9); g.lineTo(w / 2 - rx, h - 9); g.fill();
      ellipse(g, w / 2 - rx * 0.4, h - 10 - ry * 1.5, 7, 4, 'rgba(255,255,255,0.7)');
      eyes(g, w / 2, h - 14 - ry * 0.7, 4);
      g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h - 12 - ry * 0.4, 4, 0.2, Math.PI - 0.2); g.stroke();
    });
    for (const [id, fur, belly, s] of [['lobo', '#5a5468', '#8a849a', 1], ['lobo_alfa', '#3a3448', '#6a6478', 1]]) for (let f = 0; f < 3; f++) reg(`enemy_${id}_${f}`, 110, 80, (g, w, h) => {
      const leg = [0, 5, -5][f];
      shadow(g, w / 2, h - 6, 40, 7);
      g.fillStyle = OUT; for (const [x, o] of [[30, leg], [44, -leg], [70, leg], [82, -leg]]) g.fillRect(x - 4 + o, h - 30, 9, 26);
      g.fillStyle = fur; for (const [x, o] of [[30, leg], [44, -leg], [70, leg], [82, -leg]]) g.fillRect(x - 2 + o, h - 28, 5, 22);
      blob(g, [[50, h - 36, 18], [70, h - 36, 17], [36, h - 38, 14]], fur);
      ellipse(g, 58, h - 30, 18, 7, belly);
      // cauda
      g.strokeStyle = OUT; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(86, h - 42); g.quadraticCurveTo(102, h - 56 + f * 3, 98, h - 66); g.stroke(); g.strokeStyle = fur; g.lineWidth = 6; g.stroke();
      // cabeca
      blob(g, [[24, h - 50, 15], [12, h - 44, 8]], fur);
      g.fillStyle = OUT; for (const x of [16, 30]) { g.beginPath(); g.moveTo(x - 6, h - 58); g.lineTo(x, h - 74); g.lineTo(x + 6, h - 58); g.fill(); }
      circle(g, 18, h - 52, 3.4, id === 'lobo_alfa' ? '#ff4d4d' : '#ffd84d'); circle(g, 28, h - 52, 3.4, id === 'lobo_alfa' ? '#ff4d4d' : '#ffd84d');
      circle(g, 6, h - 44, 3, OUT);
      if (id === 'lobo_alfa') { g.strokeStyle = '#d0c8d8'; g.lineWidth = 2; g.beginPath(); g.moveTo(26, h - 60); g.lineTo(32, h - 46); g.stroke(); }
    });
    for (const [id, skin, cloth] of [['goblin', '#7fbf4a', '#8a5a33'], ['goblin_arqueiro', '#6aa84a', '#5a7a3a']]) for (let f = 0; f < 3; f++) reg(`enemy_${id}_${f}`, 70, 90, (g, w, h) => {
      const st = [0, 3, -3][f];
      shadow(g, w / 2, h - 5, 20, 5);
      g.fillStyle = OUT; g.fillRect(24 + st, h - 26, 9, 22); g.fillRect(38 - st, h - 26, 9, 22); g.fillStyle = '#5a3a26'; g.fillRect(26 + st, h - 24, 5, 18); g.fillRect(40 - st, h - 24, 5, 18);
      blob(g, [[35, h - 36, 14]], cloth); g.fillStyle = '#6b4428'; g.fillRect(22, h - 34, 26, 4);
      blob(g, [[35, h - 60, 19]], skin);
      g.fillStyle = OUT; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(35 + s * 14, h - 66); g.lineTo(35 + s * 32, h - 74); g.lineTo(35 + s * 16, h - 56); g.fill(); g.fillStyle = skin; g.beginPath(); g.moveTo(35 + s * 15, h - 65); g.lineTo(35 + s * 28, h - 71); g.lineTo(35 + s * 17, h - 58); g.fill(); g.fillStyle = OUT; }
      eyes(g, 35, h - 62, 3.6, '#c41a1a', true);
      g.fillStyle = '#fff'; g.fillRect(30, h - 50, 3, 4); g.fillRect(38, h - 50, 3, 4);
      if (id === 'goblin') { g.fillStyle = OUT; g.fillRect(54, h - 76, 5, 60); g.fillStyle = '#8a5a33'; g.fillRect(55, h - 74, 3, 56); g.fillStyle = '#c9d2dc'; g.beginPath(); g.moveTo(51, h - 74); g.lineTo(56, h - 90); g.lineTo(62, h - 74); g.fill(); }
      else { g.strokeStyle = OUT; g.lineWidth = 5; g.beginPath(); g.arc(56, h - 46, 20, -1.2, 1.2); g.stroke(); g.strokeStyle = '#8a5a33'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#ddd'; g.lineWidth = 1; g.beginPath(); g.moveTo(63, h - 64); g.lineTo(63, h - 28); g.stroke(); }
    });
    for (let f = 0; f < 3; f++) reg(`enemy_javali_${f}`, 110, 80, (g, w, h) => {
      const leg = [0, 4, -4][f];
      shadow(g, w / 2, h - 6, 40, 7);
      g.fillStyle = OUT; for (const [x, o] of [[34, leg], [46, -leg], [68, leg], [78, -leg]]) g.fillRect(x - 4 + o, h - 24, 9, 20);
      blob(g, [[58, h - 38, 24], [40, h - 36, 20], [76, h - 36, 18]], '#7a4a32');
      g.fillStyle = '#5a3424'; for (let i = 0; i < 8; i++) g.fillRect(44 + i * 6, h - 64 + (i % 2) * 3, 3, 10);
      blob(g, [[24, h - 36, 15]], '#8a5a3e'); ellipse(g, 12, h - 32, 7, 6, '#c98a7a'); circle(g, 10, h - 32, 1.6, OUT); circle(g, 14, h - 32, 1.6, OUT);
      circle(g, 26, h - 44, 3, '#ff4d4d');
      g.fillStyle = '#f1e6cc'; g.beginPath(); g.moveTo(16, h - 26); g.quadraticCurveTo(6, h - 30, 8, h - 44); g.lineTo(12, h - 30); g.fill();
    });
    for (let f = 0; f < 3; f++) reg(`enemy_morcego_${f}`, 80, 60, (g, w, h) => {
      const wy = [0, -12, 8][f];
      shadow(g, w / 2, h - 3, 14, 3, 0.18);
      for (const s of [-1, 1]) { g.fillStyle = OUT; g.beginPath(); g.moveTo(w / 2, 26); g.quadraticCurveTo(w / 2 + s * 20, 6 + wy, w / 2 + s * 38, 18 + wy); g.lineTo(w / 2 + s * 30, 30); g.lineTo(w / 2 + s * 22, 26); g.lineTo(w / 2 + s * 14, 34); g.fill(); g.fillStyle = '#5a3a7a'; g.beginPath(); g.moveTo(w / 2, 27); g.quadraticCurveTo(w / 2 + s * 19, 9 + wy, w / 2 + s * 34, 19 + wy); g.lineTo(w / 2 + s * 28, 28); g.lineTo(w / 2 + s * 14, 31); g.fill(); }
      blob(g, [[w / 2, 28, 11]], '#6a4a8a'); circle(g, w / 2 - 4, 26, 2.6, '#ffdf4d'); circle(g, w / 2 + 4, 26, 2.6, '#ffdf4d');
    });
    for (let f = 0; f < 3; f++) reg(`enemy_esqueleto_${f}`, 70, 100, (g, w, h) => {
      const st = [0, 3, -3][f];
      shadow(g, w / 2, h - 5, 18, 5);
      g.strokeStyle = OUT; g.lineWidth = 7; g.lineCap = 'round';
      const bone = (x1, y1, x2, y2) => { g.strokeStyle = OUT; g.lineWidth = 7; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = '#ece6d6'; g.lineWidth = 3.5; g.stroke(); };
      bone(30 + st, h - 30, 28 + st, h - 6); bone(40 - st, h - 30, 42 - st, h - 6);
      bone(35, h - 58, 35, h - 30); for (let i = 0; i < 3; i++) bone(26, h - 54 + i * 7, 44, h - 54 + i * 7);
      bone(26, h - 56, 18, h - 36); bone(44, h - 56, 54, h - 40);
      blob(g, [[35, h - 74, 15]], '#ece6d6'); circle(g, 30, h - 74, 4, '#1a1220'); circle(g, 40, h - 74, 4, '#1a1220'); circle(g, 30, h - 74, 1.5, '#7dffcf'); circle(g, 40, h - 74, 1.5, '#7dffcf');
      g.fillStyle = OUT; g.fillRect(28, h - 64, 14, 3);
      g.fillStyle = OUT; g.save(); g.translate(56, h - 42); g.rotate(-0.6); g.fillRect(-3, -40, 7, 44); g.fillStyle = '#b8c0ca'; g.fillRect(-1, -38, 3, 36); g.restore();
    });
    for (let f = 0; f < 3; f++) reg(`enemy_bandido_${f}`, 70, 100, (g, w, h) => villagerDraw(g, w, h, { skin: '#e0b088', hair: '#2a2230', shirt: '#2e2a3a', pants: '#3a3448', hood: '#1f1b28', mask: true, step: [0, 1, -1][f], back: false, weapon: 'dagger' }));
    for (let f = 0; f < 3; f++) reg(`enemy_golem_${f}`, 200, 210, (g, w, h) => {
      const b = [0, -4, 3][f];
      shadow(g, w / 2, h - 10, 80, 18);
      blob(g, [[60, h - 40, 24], [140, h - 40, 24]], '#6e7a6a');
      blob(g, [[w / 2, h - 100 + b, 64], [w / 2 - 40, h - 120 + b, 40], [w / 2 + 40, h - 120 + b, 40]], '#7d8a78');
      blob(g, [[30, h - 100 + b, 26], [170, h - 100 + b, 26], [24, h - 70 + b, 20], [176, h - 70 + b, 20]], '#6e7a6a');
      for (let i = 0; i < 16; i++) circle(g, w / 2 + (Math.random() - 0.5) * 140, h - 150 + Math.random() * 60 + b, 8 + Math.random() * 10, '#4f9a4a');
      for (let i = 0; i < 8; i++) circle(g, w / 2 + (Math.random() - 0.5) * 120, h - 160 + Math.random() * 30 + b, 4, '#ffb3d9');
      circle(g, w / 2 - 22, h - 110 + b, 9, OUT); circle(g, w / 2 + 22, h - 110 + b, 9, OUT);
      circle(g, w / 2 - 22, h - 110 + b, 6, '#7dffcf'); circle(g, w / 2 + 22, h - 110 + b, 6, '#7dffcf');
      g.fillStyle = 'rgba(125,255,207,0.8)'; g.fillRect(w / 2 - 4, h - 90 + b, 8, 30);
    });
  }

  // ---------------- ALDEOES (personagens secundarios originais) ----------------
  function villagerDraw(g, w, h, o) {
    const cx = w / 2, st = o.step || 0, base = h - 6;
    shadow(g, cx, base, 18, 5);
    // pernas
    const legC = o.pants || '#5a4a3a';
    g.fillStyle = OUT; g.fillRect(cx - 11 + st * 2, base - 24, 10, 22); g.fillRect(cx + 1 - st * 2, base - 24, 10, 22);
    g.fillStyle = legC; g.fillRect(cx - 9 + st * 2, base - 22, 6, 16); g.fillRect(cx + 3 - st * 2, base - 22, 6, 16);
    g.fillStyle = '#4a3020'; g.fillRect(cx - 9 + st * 2, base - 8, 7, 5); g.fillRect(cx + 3 - st * 2, base - 8, 7, 5);
    // corpo
    const bodyTop = base - 50;
    if (o.robe) { g.fillStyle = OUT; g.beginPath(); g.moveTo(cx - 17, base - 4); g.lineTo(cx - 13, bodyTop); g.lineTo(cx + 13, bodyTop); g.lineTo(cx + 17, base - 4); g.fill(); g.fillStyle = o.shirt; g.beginPath(); g.moveTo(cx - 14, base - 6); g.lineTo(cx - 11, bodyTop + 2); g.lineTo(cx + 11, bodyTop + 2); g.lineTo(cx + 14, base - 6); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(cx - 2, bodyTop + 4, 4, 40); }
    else { g.fillStyle = OUT; rrect(g, cx - 15, bodyTop, 30, 30, 8); g.fill(); g.fillStyle = o.shirt; rrect(g, cx - 12, bodyTop + 3, 24, 25, 6); g.fill(); }
    if (o.armor) { g.fillStyle = '#b8c0ca'; rrect(g, cx - 12, bodyTop + 3, 24, 18, 5); g.fill(); g.fillStyle = o.shirt; g.fillRect(cx - 12, bodyTop + 20, 24, 8); g.fillStyle = '#ffd84d'; g.fillRect(cx - 2, bodyTop + 6, 4, 10); }
    if (o.apron) { g.fillStyle = o.apron; g.fillRect(cx - 9, bodyTop + 10, 18, 22); }
    // bracos
    g.fillStyle = OUT; g.fillRect(cx - 20, bodyTop + 4 - st, 8, 22); g.fillRect(cx + 12, bodyTop + 4 + st, 8, 22);
    g.fillStyle = o.sleeve || o.shirt; g.fillRect(cx - 18, bodyTop + 6 - st, 5, 14); g.fillRect(cx + 13, bodyTop + 6 + st, 5, 14);
    g.fillStyle = o.skin; g.fillRect(cx - 18, bodyTop + 19 - st, 5, 5); g.fillRect(cx + 13, bodyTop + 19 + st, 5, 5);
    if (o.weapon === 'spear') { g.fillStyle = OUT; g.fillRect(cx + 17, bodyTop - 40, 5, 76); g.fillStyle = '#8a5a33'; g.fillRect(cx + 18, bodyTop - 38, 3, 72); g.fillStyle = '#d0d8e0'; g.beginPath(); g.moveTo(cx + 14, bodyTop - 38); g.lineTo(cx + 19.5, bodyTop - 54); g.lineTo(cx + 25, bodyTop - 38); g.fill(); }
    if (o.weapon === 'dagger') { g.fillStyle = '#d0d8e0'; g.fillRect(cx + 16, bodyTop + 22, 3, 12); }
    if (o.weapon === 'hammer') { g.fillStyle = OUT; g.fillRect(cx + 15, bodyTop + 8, 4, 26); g.fillRect(cx + 9, bodyTop + 2, 16, 9); g.fillStyle = '#6a6a78'; g.fillRect(cx + 11, bodyTop + 4, 12, 5); }
    if (o.staff) { g.fillStyle = OUT; g.fillRect(cx + 17, bodyTop - 30, 5, 78); g.fillStyle = '#8a5a33'; g.fillRect(cx + 18, bodyTop - 28, 3, 74); circle(g, cx + 19.5, bodyTop - 32, 6, '#7dffcf'); }
    // cabeca
    const hy = bodyTop - 22, hr = 22;
    if (o.hood) { blob(g, [[cx, hy, hr + 3]], o.hood); }
    circle(g, cx, hy, hr + 3, OUT);
    circle(g, cx, hy, hr, o.skin);
    if (!o.back) {
      // olhos estilo anime
      for (const d of [-1, 1]) {
        ellipse(g, cx + d * 8, hy + 4, 4.2, 5.6, OUT);
        ellipse(g, cx + d * 8, hy + 5, 3, 4, o.eye || '#3a5ab0');
        circle(g, cx + d * 8 - 1.2, hy + 2.6, 1.5, '#fff');
      }
      ellipse(g, cx - 13, hy + 11, 3.5, 2, 'rgba(255,120,140,0.45)'); ellipse(g, cx + 13, hy + 11, 3.5, 2, 'rgba(255,120,140,0.45)');
      g.strokeStyle = OUT; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, hy + 12, 3, 0.3, Math.PI - 0.3); g.stroke();
      if (o.beard) { g.fillStyle = o.beard; g.beginPath(); g.moveTo(cx - 14, hy + 6); g.quadraticCurveTo(cx, hy + 34, cx + 14, hy + 6); g.quadraticCurveTo(cx, hy + 16, cx - 14, hy + 6); g.fill(); }
      if (o.mask) { g.fillStyle = '#1f1b28'; g.fillRect(cx - hr, hy + 8, hr * 2, 12); }
      if (o.glasses) { g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.5; g.strokeRect(cx - 13, hy + 1, 10, 8); g.strokeRect(cx + 3, hy + 1, 10, 8); }
    }
    // cabelo
    if (o.hair && !o.helmet && !o.hood) {
      g.fillStyle = o.hair;
      if (o.back) { g.beginPath(); g.arc(cx, hy, hr + 1, 0, Math.PI * 2); g.fill(); }
      else {
        g.beginPath(); g.arc(cx, hy - 2, hr + 1, Math.PI * 0.95, Math.PI * 2.05); g.lineTo(cx + hr, hy + 2); g.quadraticCurveTo(cx + 8, hy - 8, cx, hy - 4); g.quadraticCurveTo(cx - 8, hy - 9, cx - hr, hy + 2); g.fill();
      }
      if (o.long) { g.fillRect(cx - hr - 1, hy, 7, 30); g.fillRect(cx + hr - 6, hy, 7, 30); }
      if (o.bun) circle(g, cx, hy - hr - 2, 8, o.hair);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(cx - 8, hy - 14, 7, 3, -0.4, 0, Math.PI * 2); g.fill();
    }
    if (o.hood) { g.fillStyle = o.hood; g.beginPath(); g.arc(cx, hy - 2, hr + 2, Math.PI, 0); g.fill(); }
    if (o.bald && !o.back) { ellipse(g, cx - 6, hy - 14, 6, 3, 'rgba(255,255,255,0.35)'); }
    if (o.helmet) { g.fillStyle = OUT; g.beginPath(); g.arc(cx, hy - 2, hr + 4, Math.PI, 0); g.fill(); g.fillStyle = '#b8c0ca'; g.beginPath(); g.arc(cx, hy - 2, hr + 1, Math.PI, 0); g.fill(); g.fillStyle = '#c43a3a'; g.fillRect(cx - 3, hy - hr - 12, 6, 12); }
    if (o.hat) { g.fillStyle = OUT; ellipse(g, cx, hy - 12, hr + 10, 7, OUT); g.fillRect(cx - 14, hy - 34, 28, 22); g.fillStyle = o.hat; ellipse(g, cx, hy - 13, hr + 7, 5, o.hat); g.fillRect(cx - 11, hy - 32, 22, 19); }
    if (o.crown) { g.fillStyle = OUT; g.fillRect(cx - 15, hy - hr - 10, 30, 13); g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(cx - 13, hy - hr + 1); g.lineTo(cx - 13, hy - hr - 8); g.lineTo(cx - 6, hy - hr - 2); g.lineTo(cx, hy - hr - 10); g.lineTo(cx + 6, hy - hr - 2); g.lineTo(cx + 13, hy - hr - 8); g.lineTo(cx + 13, hy - hr + 1); g.fill(); circle(g, cx, hy - hr - 3, 2.5, '#e94f4f'); }
    if (o.ears) { g.fillStyle = o.skin; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx + d * hr * 0.9, hy - 2); g.lineTo(cx + d * (hr + 12), hy - 10); g.lineTo(cx + d * hr * 0.9, hy + 6); g.fill(); } }
  }
  // gera spritesheet 2x de um aldeao: 6 quadros (3 frente, 3 costas) em uma tira
  function makeVillager(key, o) {
    if (scene.textures.exists(key)) return;
    const fw = 70, fh = 120, c = canvas(fw * 6, fh); const g = c.getContext('2d');
    const steps = [0, 1, -1];
    for (let i = 0; i < 6; i++) { g.save(); g.translate(i * fw, 0); villagerDraw(g, fw, fh, Object.assign({}, o, { step: steps[i % 3], back: i >= 3 })); g.restore(); }
    const tex = scene.textures.addCanvas(key, c);
    for (let i = 0; i < 6; i++) tex.add(i, 0, i * fw, 0, fw, fh);
  }

  // ---------------- ANIMAIS E AMBIENTE ----------------
  function makeCritters() {
    for (let f = 0; f < 2; f++) {
      reg('bird_' + f, 30, 20, (g) => { g.fillStyle = '#2a2230'; g.beginPath(); g.moveTo(15, 10); g.quadraticCurveTo(8, f ? 2 : 16, 1, f ? 4 : 14); g.quadraticCurveTo(9, 10, 15, 12); g.quadraticCurveTo(21, 10, 29, f ? 4 : 14); g.quadraticCurveTo(22, f ? 2 : 16, 15, 10); g.fill(); });
      reg('butterfly_' + f, 20, 16, (g) => { const s = f ? 0.4 : 1; for (const d of [-1, 1]) { ellipse(g, 10 + d * 5 * s, 6, 5 * s, 5, '#ffb84d'); ellipse(g, 10 + d * 4 * s, 11, 3.5 * s, 3.5, '#ff7ab8'); } g.fillStyle = '#2a2230'; g.fillRect(9, 3, 2, 11); });
      reg('rabbit_' + f, 40, 34, (g) => { shadow(g, 20, 30, 11, 3); blob(g, [[20, 22, 9], [11, 16, 6]], '#c9b49a', OUT, 2); g.fillStyle = OUT; g.fillRect(7, 2 + f * 2, 3, 12); g.fillRect(11, 1 + f * 2, 3, 12); g.fillStyle = '#c9b49a'; g.fillRect(8, 3 + f * 2, 1.5, 10); circle(g, 9, 15, 1.4, OUT); circle(g, 28, 20, 3, '#fff'); });
      reg('deer_' + f, 90, 90, (g) => { const l = f ? 4 : -4; shadow(g, 45, 84, 28, 5); g.fillStyle = OUT; for (const [x, o] of [[30, l], [38, -l], [58, l], [64, -l]]) g.fillRect(x + o, 54, 6, 28); g.fillStyle = '#9a6a3e'; for (const [x, o] of [[30, l], [38, -l], [58, l], [64, -l]]) g.fillRect(x + 1 + o, 56, 4, 24); blob(g, [[48, 50, 16], [34, 50, 12], [62, 48, 12]], '#b07a44'); for (let i = 0; i < 5; i++) circle(g, 40 + i * 6, 44 + (i % 2) * 4, 2, '#f3e3c3'); blob(g, [[22, 30, 9]], '#b07a44'); g.fillStyle = OUT; g.fillRect(20, 30, 8, 18); g.fillStyle = '#b07a44'; g.fillRect(22, 32, 4, 16); g.strokeStyle = '#6b4428'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 22); g.lineTo(14, 6); g.moveTo(16, 12); g.lineTo(8, 10); g.moveTo(24, 22); g.lineTo(30, 6); g.moveTo(28, 12); g.lineTo(36, 10); g.stroke(); circle(g, 18, 30, 1.8, OUT); });
      reg('sheepcritter_' + f, 70, 56, (g) => { const l = f ? 3 : -3; shadow(g, 35, 52, 22, 4); g.fillStyle = OUT; for (const [x, o] of [[24, l], [30, -l], [42, l], [48, -l]]) g.fillRect(x + o, 36, 5, 16); blob(g, [[30, 30, 12], [42, 28, 12], [36, 22, 11], [24, 26, 9], [48, 34, 9]], '#f5f2ea', OUT, 2.5); blob(g, [[16, 26, 8]], '#3a3438', OUT, 2); circle(g, 14, 25, 1.8, '#fff'); });
    }
  }

  // ---------------- EFEITOS ----------------
  function makeFx() {
    reg('shadow', 64, 24, (g) => ellipse(g, 32, 12, 30, 10, 'rgba(20,10,30,0.32)'));
    reg('light', 256, 256, (g) => { g.fillStyle = rgrad(g, 128, 128, 0, 128, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, 256, 256); });
    reg('glow', 64, 64, (g) => { g.fillStyle = rgrad(g, 32, 32, 0, 32, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, 64, 64); });
    reg('dot', 8, 8, (g) => circle(g, 4, 4, 4, '#fff'));
    reg('slash', 160, 160, (g) => {
      g.translate(80, 80);
      g.beginPath(); g.arc(0, 0, 70, -1.3, 1.3); g.arc(10, 0, 52, 1.2, -1.2, true); g.closePath();
      g.fillStyle = grad(g, -60, -60, 60, 60, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,255,255,0.2)']]); g.fill();
      g.beginPath(); g.arc(0, 0, 66, -1.1, 1.1); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; g.stroke();
    });
    reg('crescent', 120, 160, (g) => {
      g.translate(40, 80);
      g.beginPath(); g.arc(0, 0, 70, -1.25, 1.25); g.arc(-22, 0, 66, 1.1, -1.1, true); g.closePath();
      g.fillStyle = rgrad(g, 30, 0, 10, 80, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0.3)']]); g.fill();
    });
    reg('ring', 128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 14; g.stroke(); });
    reg('spark', 40, 40, (g) => { g.fillStyle = '#fff'; g.translate(20, 20); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -18); g.lineTo(3, 0); g.lineTo(0, 18); g.lineTo(-3, 0); g.fill(); } });
    reg('leaf_fx', 24, 14, (g) => { g.fillStyle = '#7dd35a'; g.beginPath(); g.ellipse(12, 7, 11, 5, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#3f8a3a'; g.beginPath(); g.moveTo(2, 7); g.lineTo(22, 7); g.stroke(); });
    reg('heart', 24, 22, (g) => { g.fillStyle = '#ff7ab8'; g.beginPath(); g.moveTo(12, 20); g.bezierCurveTo(-4, 8, 4, -4, 12, 6); g.bezierCurveTo(20, -4, 28, 8, 12, 20); g.fill(); });
    reg('note', 20, 26, (g) => { g.fillStyle = '#fff'; ellipse(g, 7, 20, 6, 4.5, '#fff'); g.fillRect(11, 2, 3, 18); g.fillRect(11, 2, 8, 4); });
    reg('zzz', 26, 26, (g) => { g.fillStyle = '#d6e6ff'; g.font = 'bold 20px sans-serif'; g.fillText('z', 6, 20); });
    reg('flame', 30, 40, (g) => { g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(15, 2); g.quadraticCurveTo(30, 24, 15, 38); g.quadraticCurveTo(0, 24, 15, 2); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(15, 14); g.quadraticCurveTo(24, 28, 15, 36); g.quadraticCurveTo(6, 28, 15, 14); g.fill(); });
    reg('arrow', 40, 10, (g) => { g.fillStyle = '#8a5a33'; g.fillRect(4, 4, 28, 2); g.fillStyle = '#d0d8e0'; g.beginPath(); g.moveTo(40, 5); g.lineTo(30, 0); g.lineTo(30, 10); g.fill(); g.fillStyle = '#e94f4f'; g.fillRect(0, 2, 6, 6); });
    reg('glob', 24, 24, (g) => { circle(g, 12, 12, 9, '#4a8ad0'); circle(g, 9, 9, 3, '#cfeaff'); });
    reg('rockball', 40, 40, (g) => { blob(g, [[20, 20, 14]], '#7d8a78', OUT, 3); circle(g, 15, 15, 5, '#a0ac9a'); });
    reg('dust', 24, 24, (g) => circle(g, 12, 12, 10, 'rgba(230,220,200,0.8)'));
    reg('rain', 4, 26, (g) => { g.fillStyle = grad(g, 0, 0, 0, 26, [[0, 'rgba(200,220,255,0)'], [1, 'rgba(200,220,255,0.85)']]); g.fillRect(1, 0, 2, 26); });
    reg('splash', 16, 8, (g) => { g.strokeStyle = 'rgba(210,230,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(8, 4, 6, 2.5, 0, 0, Math.PI * 2); g.stroke(); });
    for (const [k, c] of [['leaf_g', '#7dbb4a'], ['leaf_o', '#e8923a'], ['leaf_y', '#e8c84a'], ['leaf_r', '#c4552a']]) reg(k, 14, 10, (g) => { g.fillStyle = c; g.beginPath(); g.ellipse(7, 5, 6, 3.4, 0.4, 0, Math.PI * 2); g.fill(); });
    reg('petal', 10, 8, (g) => { g.fillStyle = '#ffc4e0'; g.beginPath(); g.ellipse(5, 4, 4.5, 2.6, 0.5, 0, Math.PI * 2); g.fill(); });
    reg('marker', 40, 52, (g) => { g.fillStyle = OUT; g.beginPath(); g.moveTo(20, 50); g.lineTo(4, 22); g.arc(20, 18, 16, Math.PI * 0.85, Math.PI * 0.15); g.closePath(); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(20, 46); g.lineTo(7, 22); g.arc(20, 18, 13, Math.PI * 0.85, Math.PI * 0.15); g.closePath(); g.fill(); circle(g, 20, 18, 6, '#fff'); });
  }

  // ---------------- ICONES DE ITENS (para a interface HTML) ----------------
  const iconCache = {};
  function itemIcon(id) {
    if (iconCache[id]) return iconCache[id];
    const it = RPG.ITEMS[id]; if (!it) return '';
    const c = canvas(48, 48), g = c.getContext('2d'), t = it.tint;
    g.lineJoin = 'round';
    const stroke = (fn) => { g.lineWidth = 3; g.strokeStyle = OUT; fn(); g.stroke(); };
    switch (it.icon) {
      case 'sword': g.save(); g.translate(24, 24); g.rotate(-Math.PI / 4); g.fillStyle = OUT; g.fillRect(-4, -22, 8, 30); g.fillStyle = t; g.fillRect(-2.5, -20, 5, 27); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-2.5, -20, 2, 27); g.fillStyle = OUT; g.fillRect(-10, 6, 20, 6); g.fillRect(-3, 10, 6, 12); g.fillStyle = '#ffd24d'; g.fillRect(-8, 7, 16, 3); g.fillStyle = '#7a4f2e'; g.fillRect(-1.5, 11, 3, 9); g.restore(); break;
      case 'dagger': g.save(); g.translate(24, 24); g.rotate(-Math.PI / 4); g.fillStyle = OUT; g.beginPath(); g.moveTo(0, -18); g.lineTo(6, 2); g.lineTo(-6, 2); g.fill(); g.fillStyle = t; g.beginPath(); g.moveTo(0, -15); g.lineTo(4, 1); g.lineTo(-4, 1); g.fill(); g.fillStyle = OUT; g.fillRect(-8, 2, 16, 5); g.fillRect(-3, 6, 6, 12); g.restore(); break;
      case 'axe': g.save(); g.translate(24, 24); g.rotate(-Math.PI / 5); g.fillStyle = OUT; g.fillRect(-3, -18, 6, 38); g.fillStyle = '#7a4f2e'; g.fillRect(-1.5, -16, 3, 34); blob(g, [[8, -12, 9]], t, OUT, 2.5); g.restore(); break;
      case 'armor': g.fillStyle = OUT; g.beginPath(); g.moveTo(10, 10); g.lineTo(18, 6); g.lineTo(30, 6); g.lineTo(38, 10); g.lineTo(42, 22); g.lineTo(35, 24); g.lineTo(35, 42); g.lineTo(13, 42); g.lineTo(13, 24); g.lineTo(6, 22); g.fill(); g.fillStyle = t; g.beginPath(); g.moveTo(12, 12); g.lineTo(19, 9); g.lineTo(29, 9); g.lineTo(36, 12); g.lineTo(39, 20); g.lineTo(32, 21); g.lineTo(32, 39); g.lineTo(16, 39); g.lineTo(16, 21); g.lineTo(9, 20); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(17, 12, 5, 24); break;
      case 'amulet': g.strokeStyle = '#ffd24d'; g.lineWidth = 2; g.beginPath(); g.arc(24, 16, 12, Math.PI * 0.1, Math.PI * 0.9, true); g.stroke(); blob(g, [[24, 32, 9]], t, OUT, 2.5); circle(g, 21, 29, 3, 'rgba(255,255,255,0.7)'); break;
      case 'ring': g.lineWidth = 8; g.strokeStyle = OUT; g.beginPath(); g.arc(24, 28, 11, 0, Math.PI * 2); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#ffd24d'; g.stroke(); blob(g, [[24, 15, 6]], t, OUT, 2); break;
      case 'gem': g.fillStyle = OUT; g.beginPath(); g.moveTo(24, 4); g.lineTo(42, 20); g.lineTo(24, 44); g.lineTo(6, 20); g.fill(); g.fillStyle = t; g.beginPath(); g.moveTo(24, 8); g.lineTo(38, 20); g.lineTo(24, 40); g.lineTo(10, 20); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(24, 8); g.lineTo(16, 20); g.lineTo(24, 20); g.fill(); break;
      case 'potion': g.fillStyle = OUT; g.fillRect(18, 4, 12, 12); circle(g, 24, 29, 15, OUT); g.fillStyle = '#c9a97a'; g.fillRect(20, 6, 8, 7); circle(g, 24, 29, 12, '#e8f0ff'); g.save(); g.beginPath(); g.arc(24, 29, 12, 0, Math.PI * 2); g.clip(); g.fillStyle = t; g.fillRect(10, 26, 30, 20); g.restore(); circle(g, 19, 24, 3, 'rgba(255,255,255,0.8)'); break;
      case 'bowl': ellipse(g, 24, 26, 18, 6, OUT); g.fillStyle = OUT; g.beginPath(); g.arc(24, 26, 18, 0, Math.PI); g.fill(); g.fillStyle = '#a0703e'; g.beginPath(); g.arc(24, 26, 15, 0, Math.PI); g.fill(); ellipse(g, 24, 26, 15, 4, t); g.strokeStyle = '#ddd'; g.beginPath(); g.moveTo(18, 18); g.quadraticCurveTo(14, 10, 20, 6); g.stroke(); break;
      case 'bread': blob(g, [[24, 28, 14], [16, 26, 9], [32, 26, 9]], t, OUT, 2.5); g.strokeStyle = '#a0703e'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(16 + i * 8, 22); g.lineTo(20 + i * 8, 30); g.stroke(); } break;
      case 'log': g.fillStyle = OUT; rrect(g, 4, 16, 40, 18, 9); g.fill(); g.fillStyle = t; rrect(g, 7, 19, 34, 12, 6); g.fill(); ellipse(g, 38, 25, 5, 7, '#c59a64'); break;
      case 'ore': blob(g, [[20, 28, 12], [30, 26, 11]], '#6e6874', OUT, 2.5); for (const [x, y] of [[18, 24], [30, 30], [26, 20]]) circle(g, x, y, 3.5, '#e7a86a'); break;
      case 'pelt': g.fillStyle = OUT; g.beginPath(); g.ellipse(24, 26, 19, 14, 0.2, 0, Math.PI * 2); g.fill(); g.fillStyle = t; g.beginPath(); g.ellipse(24, 26, 16, 11, 0.2, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.3)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(14 + i * 5, 20); g.lineTo(16 + i * 5, 30); g.stroke(); } break;
      case 'gel': blob(g, [[24, 28, 13]], t, OUT, 2.5); circle(g, 19, 24, 4, 'rgba(255,255,255,0.7)'); break;
      case 'herb': for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; g.fillStyle = OUT; g.beginPath(); g.ellipse(24 + Math.cos(a) * 9, 30 + Math.sin(a) * 12, 5.5, 11, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); g.fillStyle = t; g.beginPath(); g.ellipse(24 + Math.cos(a) * 9, 30 + Math.sin(a) * 12, 3.5, 9, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); } break;
      case 'wheat': g.strokeStyle = OUT; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(16 + i * 8, 44); g.lineTo(18 + i * 6, 14); g.stroke(); blob(g, [[18 + i * 6, 14, 5], [18 + i * 6, 22, 5]], t, OUT, 1.5); } break;
      case 'fang': g.fillStyle = OUT; g.beginPath(); g.moveTo(12, 8); g.quadraticCurveTo(44, 14, 30, 44); g.quadraticCurveTo(30, 22, 12, 8); g.fill(); g.fillStyle = t; g.beginPath(); g.moveTo(16, 11); g.quadraticCurveTo(40, 16, 30, 38); g.quadraticCurveTo(28, 22, 16, 11); g.fill(); break;
      case 'bone': g.save(); g.translate(24, 24); g.rotate(-0.7); g.fillStyle = OUT; g.fillRect(-14, -4, 28, 8); blob(g, [[-14, -5, 5], [-14, 5, 5], [14, -5, 5], [14, 5, 5]], t, OUT, 2); g.fillStyle = t; g.fillRect(-14, -2, 28, 4); g.restore(); break;
      case 'mushroom': g.fillStyle = OUT; g.fillRect(19, 24, 10, 18); g.fillStyle = '#f1e6cc'; g.fillRect(21, 26, 6, 14); blob(g, [[24, 22, 13]], t, OUT, 2.5); circle(g, 19, 18, 3, '#fff'); circle(g, 29, 21, 2.5, '#fff'); break;
      case 'star': g.fillStyle = OUT; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 21, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(24 + Math.cos(a) * r, 25 + Math.sin(a) * r); } g.fill(); g.fillStyle = t; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6.5 : 17, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(24 + Math.cos(a) * r, 25 + Math.sin(a) * r); } g.fill(); break;
      case 'letter': g.fillStyle = OUT; g.fillRect(6, 12, 36, 26); g.fillStyle = t; g.fillRect(9, 15, 30, 20); g.strokeStyle = '#a08a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(9, 15); g.lineTo(24, 27); g.lineTo(39, 15); g.stroke(); circle(g, 24, 27, 4, '#c43a3a'); break;
      case 'flower': for (let p = 0; p < 6; p++) { const a = p / 6 * Math.PI * 2; blob(g, [[24 + Math.cos(a) * 9, 22 + Math.sin(a) * 9, 6]], t, OUT, 2); } circle(g, 24, 22, 5, '#fff6a0'); g.fillStyle = '#3e8a3a'; g.fillRect(23, 32, 3, 14); break;
      case 'candy': blob(g, [[24, 24, 11]], t, OUT, 2.5); g.fillStyle = OUT; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(24 + s * 10, 24); g.lineTo(24 + s * 20, 16); g.lineTo(24 + s * 20, 32); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(24, 24, 7, 3.5, 5); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); break;
      default: circle(g, 24, 24, 14, t);
    }
    if (it.rare) { g.strokeStyle = 'rgba(255,216,77,0.9)'; g.lineWidth = 2; g.strokeRect(1, 1, 46, 46); }
    iconCache[id] = c.toDataURL();
    return iconCache[id];
  }

  // Retrato procedural para NPC sem retrato oficial
  const portraitCache = {};
  function npcPortrait(npcId, look) {
    if (portraitCache[npcId]) return portraitCache[npcId];
    const n = look ? { look } : RPG.NPCS[npcId]; if (!n || !n.look) return '';
    const c = canvas(176, 200), g = c.getContext('2d');
    g.fillStyle = grad(g, 0, 0, 0, 200, [[0, '#3a3450'], [1, '#1f1b2c']]); g.fillRect(0, 0, 176, 200);
    const s = 2.6; g.save(); g.translate(88 - 35 * s, 95 - 42 * s); g.scale(s, s); villagerDraw(g, 70, 120, Object.assign({}, n.look, { step: 0 })); g.restore();
    portraitCache[npcId] = c.toDataURL();
    return portraitCache[npcId];
  }

  function generate(sc) {
    scene = sc;
    makeTrees(); makeFlora(); makeNature(); makeBuildings(); makeFurniture(); makeEnemies(); makeCritters(); makeFx();
    for (const id in RPG.NPCS) if (RPG.NPCS[id].look) makeVillager('npc_' + id, RPG.NPCS[id].look);
  }
  return { generate, itemIcon, npcPortrait, villagerDraw, canvas };
})();
