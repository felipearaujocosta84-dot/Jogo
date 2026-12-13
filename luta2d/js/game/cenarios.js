/* Cenários em pixel art gerados por código, com camadas de paralaxe e elementos animados. */
(function () {
  const U = G.util;
  const LW = 1100, LH = 340; // tamanho de cada camada pré-renderizada
  const C = G.cenarios = { cache: {} };

  function camada() {
    const c = document.createElement('canvas'); c.width = LW; c.height = LH;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    return [c, x];
  }
  // céu em faixas com pontilhado (visual pixel art)
  function ceuFaixas(x, cores, alt) {
    const n = cores.length, h = alt / n;
    for (let i = 0; i < n; i++) {
      x.fillStyle = cores[i]; x.fillRect(0, Math.floor(i * h), LW, Math.ceil(h) + 1);
      if (i < n - 1) {
        x.fillStyle = cores[i + 1];
        const y0 = Math.floor((i + 1) * h) - 3;
        for (let yy = 0; yy < 3; yy++) for (let xx = (yy % 2) * 2; xx < LW; xx += 4 - yy) x.fillRect(xx, y0 + yy, 1, 1);
      }
    }
  }
  function estrelas(x, rnd, n, altMax, cor) {
    for (let i = 0; i < n; i++) {
      x.fillStyle = cor || (rnd() < 0.2 ? '#fff' : '#9aa6d8');
      const px = Math.floor(rnd() * LW), py = Math.floor(rnd() * altMax);
      x.fillRect(px, py, 1, 1);
      if (rnd() < 0.08) { x.fillRect(px - 1, py, 3, 1); x.fillRect(px, py - 1, 1, 3); }
    }
  }
  function lua(x, cx, cy, r, cor, sombra, brilho) {
    for (let k = 3; k >= 1; k--) {
      x.fillStyle = U.hexRgba(brilho, 0.06 * k);
      x.beginPath(); x.arc(cx, cy, r + k * 10, 0, Math.PI * 2); x.fill();
    }
    x.fillStyle = cor; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    x.fillStyle = sombra;
    [[-0.3, -0.2, 0.22], [0.35, 0.25, 0.15], [0.05, 0.45, 0.12], [-0.4, 0.35, 0.1]].forEach(([a, b, s]) => {
      x.beginPath(); x.arc(cx + a * r, cy + b * r, s * r, 0, Math.PI * 2); x.fill();
    });
  }
  function montanhas(x, rnd, base, amp, cor, rug) {
    x.fillStyle = cor;
    let h = amp * rnd();
    for (let px = 0; px < LW; px += 2) {
      h += (rnd() - 0.5) * (rug || 6); h = U.clamp(h, amp * 0.2, amp);
      x.fillRect(px, Math.floor(base - h), 2, Math.ceil(h) + LH);
    }
  }
  function chaoPedra(x, y0, c1, c2, c3, rnd) {
    x.fillStyle = c1; x.fillRect(0, y0, LW, LH - y0);
    x.fillStyle = c3; x.fillRect(0, y0, LW, 2);
    for (let fy = y0 + 2, linha = 0; fy < LH; fy += 9 + linha * 2, linha++) {
      x.fillStyle = c2; x.fillRect(0, fy, LW, 1);
      const larg = 26 + linha * 10;
      for (let px = (linha % 2) * (larg / 2); px < LW; px += larg) {
        x.fillRect(Math.floor(px), fy, 1, 9 + linha * 2);
        if (rnd() < 0.3) { x.fillStyle = c3; x.fillRect(Math.floor(px) + 2, fy + 2, 4, 1); x.fillStyle = c2; }
      }
    }
  }

  /* ---------- Geradores ---------- */
  const GER = {};

  GER.cidadela = function () {
    const rnd = U.semente(11);
    const [ceu, a] = camada();
    ceuFaixas(a, ['#05060f', '#080b1c', '#0c1230', '#121a44', '#1a2656', '#24346a'], 250);
    estrelas(a, rnd, 260, 180);
    lua(a, 700, 70, 34, '#cfe6ff', '#9fbde8', '#6ab0ff');
    const [longe, b] = camada();
    montanhas(b, rnd, 230, 90, '#0e1430', 7);
    // torres góticas distantes
    for (let i = 0; i < 9; i++) {
      const tx = 40 + i * 120 + rnd() * 40, th = 60 + rnd() * 80, tw = 14 + rnd() * 10;
      b.fillStyle = '#0a0f26'; b.fillRect(tx, 230 - th, tw, th + 60);
      b.beginPath(); b.moveTo(tx - 3, 230 - th); b.lineTo(tx + tw / 2, 230 - th - 30 - rnd() * 20); b.lineTo(tx + tw + 3, 230 - th); b.fill();
      b.fillStyle = '#6ab0ff'; if (rnd() < 0.7) b.fillRect(tx + tw / 2 - 1, 230 - th + 12, 2, 4);
    }
    const [meio, c] = camada();
    // castelo em ruínas
    c.fillStyle = '#141a3a';
    for (let i = 0; i < 6; i++) {
      const bx = i * 200 + 30, bh = 90 + rnd() * 50;
      c.fillRect(bx, 255 - bh, 120, bh + 80);
      for (let k = 0; k < 120; k += 12) c.fillRect(bx + k, 255 - bh - 8, 7, 8);
      c.fillStyle = '#05070f';
      for (let w = 0; w < 3; w++) {
        const wx = bx + 18 + w * 34, wy = 255 - bh + 22;
        c.fillRect(wx, wy, 12, 26); c.beginPath(); c.arc(wx + 6, wy, 6, Math.PI, 0); c.fill();
      }
      c.fillStyle = '#1e2852'; c.fillRect(bx, 255 - bh, 120, 2);
      c.fillStyle = '#141a3a';
    }
    const [chao, d] = camada();
    chaoPedra(d, G.CHAO, '#1b2140', '#0f1328', '#3a4a86', rnd);
    return { camadas: [[ceu, 0.04], [longe, 0.25], [meio, 0.55], [chao, 1]], neblina: '#4a78d0', clima: 'neve' };
  };

  GER.templo = function () {
    const rnd = U.semente(22);
    const [ceu, a] = camada();
    ceuFaixas(a, ['#1a0306', '#2e0508', '#4a0a0a', '#6e140c', '#97240e', '#c2401a'], 250);
    lua(a, 300, 80, 40, '#ff6a3a', '#d03a1a', '#ff4a1a');
    const [longe, b] = camada();
    montanhas(b, rnd, 235, 70, '#2a0606', 5);
    // pagodes distantes
    for (let i = 0; i < 4; i++) {
      const px = 120 + i * 280, base = 235;
      for (let n = 0; n < 4; n++) {
        const w = 70 - n * 13, y = base - 24 - n * 24;
        b.fillStyle = '#1a0304'; b.fillRect(px - w / 2 + 8, y, w - 16, 24);
        b.beginPath(); b.moveTo(px - w / 2 - 6, y + 4); b.lineTo(px, y - 10); b.lineTo(px + w / 2 + 6, y + 4); b.fill();
      }
      b.fillRect(px - 1, base - 140, 2, 20);
    }
    const [meio, c] = camada();
    // portais torii
    for (let i = 0; i < 4; i++) {
      const tx = 60 + i * 290;
      c.fillStyle = '#5a0a0a'; c.fillRect(tx, 150, 10, 110); c.fillRect(tx + 110, 150, 10, 110);
      c.fillStyle = '#7a1010'; c.fillRect(tx - 14, 146, 148, 9); c.fillRect(tx - 4, 166, 128, 6);
      c.fillStyle = '#2a0404'; c.fillRect(tx - 18, 140, 156, 6);
    }
    const [chao, d] = camada();
    // assoalho de madeira
    d.fillStyle = '#3a1a10'; d.fillRect(0, G.CHAO, LW, LH);
    for (let y = G.CHAO + 2; y < LH; y += 7) {
      d.fillStyle = '#2a1008'; d.fillRect(0, y, LW, 1);
      for (let px = (y % 14) * 3; px < LW; px += 48) d.fillRect(px, y, 1, 7);
    }
    d.fillStyle = '#c2401a'; d.fillRect(0, G.CHAO, LW, 1);
    return { camadas: [[ceu, 0.04], [longe, 0.25], [meio, 0.55], [chao, 1]], neblina: '#ff5a1a', clima: 'brasas' };
  };

  GER.santuario = function () {
    const rnd = U.semente(33);
    const [ceu, a] = camada();
    ceuFaixas(a, ['#2a2440', '#4a3a5e', '#7a5a72', '#b07a74', '#d9a37a', '#f0c98e'], 250);
    // raios de luz
    a.globalAlpha = 0.08; a.fillStyle = '#fff6d6';
    for (let i = 0; i < 6; i++) { a.beginPath(); a.moveTo(500 + i * 30, 0); a.lineTo(380 + i * 90, 250); a.lineTo(420 + i * 90, 250); a.lineTo(520 + i * 30, 0); a.fill(); }
    a.globalAlpha = 1;
    const [longe, b] = camada();
    // nuvens
    for (let i = 0; i < 40; i++) {
      const nx = rnd() * LW, ny = 160 + rnd() * 80, nr = 14 + rnd() * 26;
      b.fillStyle = i % 2 ? '#e8c9b0' : '#cfa89a'; b.beginPath(); b.arc(nx, ny, nr, 0, Math.PI * 2); b.fill();
    }
    b.fillStyle = '#b98a86'; b.fillRect(0, 230, LW, 120);
    const [meio, c] = camada();
    // colunas partidas
    for (let i = 0; i < 7; i++) {
      const cx = 40 + i * 160 + rnd() * 30, ch = 80 + rnd() * 90;
      c.fillStyle = '#d8ccc0'; c.fillRect(cx, 256 - ch, 22, ch);
      c.fillStyle = '#a89a90'; for (let k = 4; k < 22; k += 6) c.fillRect(cx + k, 256 - ch, 2, ch);
      c.fillStyle = '#efe6da'; c.fillRect(cx - 4, 256 - 8, 30, 8);
      // topo quebrado
      c.fillStyle = '#d8ccc0';
      for (let k = 0; k < 22; k += 3) c.fillRect(cx + k, 256 - ch - rnd() * 10, 3, 10);
    }
    const [chao, d] = camada();
    chaoPedra(d, G.CHAO, '#cbb9a6', '#a08c7c', '#fff3dc', rnd);
    return { camadas: [[ceu, 0.04], [longe, 0.25], [meio, 0.55], [chao, 1]], neblina: '#fff0d0', clima: 'penas' };
  };

  GER.bambuzal = function () {
    const rnd = U.semente(44);
    const [ceu, a] = camada();
    ceuFaixas(a, ['#03070c', '#061019', '#0a1a28', '#0f2636', '#153446', '#1c4456'], 250);
    estrelas(a, rnd, 160, 160);
    lua(a, 520, 76, 44, '#f4f2d6', '#d6d2ae', '#fff6c0');
    const [longe, b] = camada();
    montanhas(b, rnd, 228, 60, '#081620', 4);
    for (let i = 0; i < 90; i++) { // bambus distantes
      const bx = rnd() * LW; b.fillStyle = '#0b1f24'; b.fillRect(bx, 40 + rnd() * 60, 3, 220);
    }
    const [meio, c] = camada();
    for (let i = 0; i < 55; i++) {
      const bx = rnd() * LW, w = 5 + Math.floor(rnd() * 4), top = rnd() * 40 - 20;
      c.fillStyle = '#123a2c'; c.fillRect(bx, top, w, 300);
      c.fillStyle = '#1f5a40'; c.fillRect(bx + 1, top, 1, 300);
      c.fillStyle = '#0a2018';
      for (let y = top + 20 + rnd() * 20; y < 260; y += 34) c.fillRect(bx - 1, y, w + 2, 2);
      c.fillStyle = '#18503a';
      for (let k = 0; k < 3; k++) { const ly = top + 30 + rnd() * 160; c.fillRect(bx + w, ly, 12, 2); c.fillRect(bx + w + 10, ly + 2, 6, 2); }
    }
    const [chao, d] = camada();
    d.fillStyle = '#0f2a2a'; d.fillRect(0, G.CHAO, LW, LH);
    d.fillStyle = '#1c4a44'; d.fillRect(0, G.CHAO, LW, 2);
    for (let i = 0; i < 400; i++) { d.fillStyle = rnd() < 0.5 ? '#163a36' : '#0a1e1e'; d.fillRect(rnd() * LW, G.CHAO + 3 + rnd() * 80, 2 + rnd() * 4, 1); }
    // tábuas da ponte
    d.fillStyle = '#3a2a1c'; d.fillRect(0, G.CHAO + 2, LW, 10);
    for (let px = 0; px < LW; px += 14) { d.fillStyle = '#24180e'; d.fillRect(px, G.CHAO + 2, 1, 10); }
    return { camadas: [[ceu, 0.04], [longe, 0.25], [meio, 0.6], [chao, 1]], neblina: '#6ab0c0', clima: 'vagalumes' };
  };

  GER.circulo = function () {
    const rnd = U.semente(55);
    const [ceu, a] = camada();
    ceuFaixas(a, ['#0c0204', '#1a0406', '#2c0608', '#420a08', '#5c1208', '#7a1e08'], 250);
    estrelas(a, rnd, 60, 120, '#ff9a5a');
    const [longe, b] = camada();
    montanhas(b, rnd, 236, 110, '#1a0404', 9);
    // vulcão
    b.fillStyle = '#140303'; b.beginPath(); b.moveTo(380, 240); b.lineTo(520, 70); b.lineTo(580, 70); b.lineTo(720, 240); b.fill();
    b.fillStyle = '#ff5a1a'; b.fillRect(526, 66, 48, 4);
    b.fillStyle = '#c42a0a'; for (let i = 0; i < 6; i++) b.fillRect(530 + i * 6, 70 + i * 22, 3, 20);
    const [meio, c] = camada();
    // rochas e rios de lava
    for (let i = 0; i < 12; i++) {
      const rx = rnd() * LW, rw = 30 + rnd() * 60, rh = 30 + rnd() * 60;
      c.fillStyle = '#220606'; c.beginPath(); c.moveTo(rx, 256); c.lineTo(rx + rw * 0.3, 256 - rh); c.lineTo(rx + rw * 0.7, 256 - rh * 0.8); c.lineTo(rx + rw, 256); c.fill();
    }
    c.fillStyle = '#ff6a1a'; c.fillRect(0, 248, LW, 3);
    const [chao, d] = camada();
    chaoPedra(d, G.CHAO, '#2a0c0a', '#160404', '#ff7a2a', rnd);
    for (let i = 0; i < 30; i++) { d.fillStyle = '#ff5a1a'; d.fillRect(rnd() * LW, G.CHAO + 10 + rnd() * 70, 6 + rnd() * 20, 1); }
    return { camadas: [[ceu, 0.04], [longe, 0.25], [meio, 0.55], [chao, 1]], neblina: '#ff3a0a', clima: 'cinzas', selo: true };
  };

  GER.vila = function () {
    const rnd = U.semente(66);
    const [ceu, a] = camada();
    ceuFaixas(a, ['#05030c', '#0b0618', '#120a26', '#1a0f34', '#231444', '#2c1a52'], 250);
    estrelas(a, rnd, 40, 120, '#7a6aa0');
    const [longe, b] = camada();
    montanhas(b, rnd, 225, 80, '#0c0818', 6);
    const [meio, c] = camada();
    // casas japonesas
    for (let i = 0; i < 9; i++) {
      const hx = i * 125 + rnd() * 20, hw = 90, hh = 50 + rnd() * 20, base = 256;
      c.fillStyle = '#1a1230'; c.fillRect(hx, base - hh, hw, hh);
      c.fillStyle = '#0e0a1c'; c.beginPath(); c.moveTo(hx - 12, base - hh + 4); c.lineTo(hx + hw / 2, base - hh - 30); c.lineTo(hx + hw + 12, base - hh + 4); c.fill();
      c.fillStyle = '#2a1e48'; for (let k = 0; k < hw; k += 10) c.fillRect(hx + k, base - hh + 10, 1, hh - 10);
      if (rnd() < 0.6) { c.fillStyle = '#c08aff'; c.fillRect(hx + 30, base - hh + 18, 14, 10); c.fillStyle = '#6a3aa0'; c.fillRect(hx + 36, base - hh + 18, 1, 10); }
    }
    const [chao, d] = camada();
    chaoPedra(d, G.CHAO, '#1c1630', '#100c1e', '#5a4a8a', rnd);
    return { camadas: [[ceu, 0.04], [longe, 0.25], [meio, 0.55], [chao, 1]], neblina: '#8a5aff', clima: 'chuva', lanternas: true };
  };

  C.obter = function (id) {
    if (!C.cache[id]) { C.cache[id] = GER[id] ? GER[id]() : cenarioImagem(id); C.cache[id].idArena = id; }
    return C.cache[id];
  };

  /* ---------- Arenas com imagem (cenários enviados) ---------- */
  const IMGS = {};  // id -> HTMLImageElement carregada
  const PARALAXE_IMG = 0.3;  // fração do movimento da câmera que a imagem acompanha

  // Os cenários com imagem carregam só quando são usados (luta ou fundo do menu); ficam no máximo 3 na memória.
  // A tela de arenas usa miniaturas leves (assets/arenas/<id>_mini.jpg).
  const CARREGANDO = {}, ORDEM_USO = [], MAX_IMGS = 3, MINIS = {};
  C.garantirImagem = function (id) {
    const info = window.ARENA_IMAGENS && window.ARENA_IMAGENS[id];
    if (!info) return Promise.resolve();
    const i = ORDEM_USO.indexOf(id); if (i >= 0) ORDEM_USO.splice(i, 1);
    ORDEM_USO.push(id);
    const emUso = (x) => x === id || (G.batalha && G.batalha.cen && G.batalha.cen.idArena === x);
    while (ORDEM_USO.length > MAX_IMGS) {
      const k = ORDEM_USO.findIndex((x) => !emUso(x));
      if (k < 0) break;
      const velho = ORDEM_USO.splice(k, 1)[0];
      delete IMGS[velho]; delete CARREGANDO[velho];
    }
    if (IMGS[id]) return Promise.resolve();
    if (!CARREGANDO[id]) {
      CARREGANDO[id] = new Promise((ok) => {
        const im = new Image();
        im.onload = () => { if (CARREGANDO[id]) IMGS[id] = im; ok(); };
        im.onerror = () => { console.warn('Cenário não carregou: ' + id); ok(); };
        im.src = info.src;
      });
    }
    return CARREGANDO[id];
  };
  C.carregarImagens = function () {
    // só as miniaturas e o cenário do fundo do menu
    const lista = window.ARENAS.filter((a) => a.imagem && window.ARENA_IMAGENS[a.id].mini);
    return Promise.all(lista.map((a) => new Promise((ok) => {
      const im = new Image();
      im.onload = () => { MINIS[a.id] = im; ok(); };
      im.onerror = ok;
      im.src = window.ARENA_IMAGENS[a.id].mini;
    })));
  };

  function cenarioImagem(id) {
    const a = window.ARENAS.find((x) => x.id === id);
    const info = window.ARENA_IMAGENS[id];
    // escala: a imagem precisa cobrir a visão mais larga (720) somada ao trecho que a paralaxe percorre
    const s = Math.max((720 + (G.LARGURA_ARENA - 720) * PARALAXE_IMG) / info.w, a.imagem.escala || 0);
    return { imagem: Object.assign({ s, chao: a.imagem.chao }, info), clima: a.clima, neblina: a.neblina || '#ffffff' };
  }

  // quadro atual (GIFs animados viram grades de quadros)
  function quadroImagem(I, t) {
    if (I.n <= 1) return [0, 0];
    const q = Math.floor(t * (1000 / 60) / I.ms) % I.n;
    return [(q % I.colunas) * I.w, Math.floor(q / I.colunas) * I.h];
  }

  function desenharImagem(ctx, cen, id, x0, t) {
    const I = cen.imagem, im = IMGS[id];
    if (!im) { C.garantirImagem(id); ctx.fillStyle = '#000'; ctx.fillRect(x0 - 100, -200, I.w * I.s + 200, 700); return; }
    const [qx, qy] = quadroImagem(I, t);
    const s = I.s, W = I.w * s, H = I.h * s;
    const topo = G.CHAO - I.chao * s;
    const suave = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, qx, qy, I.w, I.h, x0, topo, W, H);
    // a câmera pode ver um pouco acima/abaixo da imagem: estende a primeira e a última linha
    if (topo > -60) ctx.drawImage(im, qx, qy, I.w, 1, x0, -60, W, topo + 60 + 0.5);
    if (topo + H < G.ALTURA + 60) ctx.drawImage(im, qx, qy + I.h - 2, I.w, 2, x0, topo + H - 0.5, W, G.ALTURA + 60 - (topo + H));
    ctx.imageSmoothingEnabled = suave;
  }

  /* ---------- Clima e animação ---------- */
  class Clima {
    constructor(tipo) { this.tipo = tipo; this.p = []; this.t = 0; this.relampago = 0; }
    atualizar(cam) {
      this.t++;
      const lim = cam.limitesVisao();
      const n = G.config.qualidade === 'baixa' ? 25 : G.config.qualidade === 'media' ? 50 : 90;
      if (this.tipo === 'nenhum') return;
      while (this.p.length < n) this.p.push(this.nova(lim, true));
      for (let i = 0; i < this.p.length; i++) {
        const q = this.p[i];
        q.x += q.vx; q.y += q.vy; q.f += 0.05;
        if (this.tipo === 'vagalumes' || this.tipo === 'penas' || this.tipo === 'folhas' || this.tipo === 'luz') q.x += Math.sin(q.f) * 0.4;
        if (q.y > G.ALTURA + 20 || q.y < -40 || q.x < lim.esq - 60 || q.x > lim.dir + 60) this.p[i] = this.nova(lim, false);
      }
      if (this.tipo === 'chuva' && Math.random() < 0.003) this.relampago = 10;
      if (this.relampago > 0) this.relampago--;
    }
    nova(lim, inicio) {
      const x = U.rand(lim.esq - 40, lim.dir + 40);
      const y = inicio ? U.rand(0, G.ALTURA) : -10;
      switch (this.tipo) {
        case 'neve': return { x, y, vx: U.rand(-0.4, 0.1), vy: U.rand(0.3, 0.9), tam: U.rand(1, 2.2), f: Math.random() * 6, cor: '#dff0ff' };
        case 'brasas': return { x, y: inicio ? y : G.ALTURA + 10, vx: U.rand(-0.3, 0.5), vy: -U.rand(0.4, 1.3), tam: U.rand(1, 2), f: 0, cor: U.escolher(['#ffb03a', '#ff6a1a', '#ffe08a']), luz: true };
        case 'penas': return { x, y, vx: U.rand(-0.3, 0.3), vy: U.rand(0.2, 0.5), tam: U.rand(2, 3), f: Math.random() * 6, cor: '#fffaf0', pena: true };
        case 'vagalumes': return { x, y: inicio ? U.rand(100, 250) : U.rand(100, 250), vx: U.rand(-0.2, 0.2), vy: U.rand(-0.15, 0.15), tam: 1.6, f: Math.random() * 6, cor: '#d8ff7a', luz: true, vaga: true };
        case 'cinzas': return { x, y: inicio ? y : G.ALTURA + 10, vx: U.rand(-0.2, 0.3), vy: -U.rand(0.2, 0.8), tam: U.rand(1, 2), f: 0, cor: U.escolher(['#ff7a2a', '#5a4a4a', '#ffb05a']), luz: true };
        case 'chuva': return { x, y, vx: -1.2, vy: U.rand(6, 8), tam: 1, f: 0, cor: '#a89ad8', chuva: true };
        case 'folhas': return { x, y, vx: U.rand(-0.8, -0.2), vy: U.rand(0.4, 0.9), tam: U.rand(1.5, 2.5), f: Math.random() * 6, cor: U.escolher(['#ff7a2a', '#e8401a', '#ffb04a']), folha: true };
        case 'poeira': return { x: inicio ? x : lim.dir + 40, y: U.rand(150, G.CHAO), vx: -U.rand(0.8, 2.2), vy: U.rand(-0.1, 0.1), tam: U.rand(1, 2), f: 0, cor: U.escolher(['#f0d090', '#d8b070', '#fff0c0']) };
        case 'estrelas': return { x, y: inicio ? U.rand(0, 200) : U.rand(0, 200), vx: U.rand(-0.1, 0.1), vy: U.rand(-0.05, 0.05), tam: 1.4, f: Math.random() * 6, cor: U.escolher(['#ffffff', '#c8b8ff', '#9ad8ff']), luz: true, vaga: true };
        case 'luz': return { x, y: inicio ? U.rand(60, G.CHAO) : G.CHAO, vx: U.rand(-0.15, 0.15), vy: -U.rand(0.1, 0.35), tam: 1.2, f: Math.random() * 6, cor: '#ffe0a0', luz: true, vaga: true };
      }
      return { x, y, vx: 0, vy: 1, tam: 1, f: 0, cor: '#fff' };
    }
    desenhar(ctx) {
      for (const q of this.p) {
        if (q.chuva) {
          ctx.globalAlpha = 0.45; ctx.strokeStyle = q.cor; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + q.vx * 2, q.y + q.vy * 2); ctx.stroke();
          continue;
        }
        if (q.luz) ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = q.vaga ? 0.5 + 0.5 * Math.sin(q.f * 3) : 0.85;
        ctx.fillStyle = q.cor;
        if (q.folha) { ctx.fillRect(q.x, q.y, q.tam + 1, 1); ctx.fillRect(q.x + (Math.sin(q.f * 2) > 0 ? 1 : 0), q.y + 1, q.tam, 1); }
        else if (q.pena) { ctx.fillRect(q.x, q.y, q.tam * 2, 1); ctx.fillRect(q.x + 1, q.y - 1, q.tam, 1); }
        else ctx.fillRect(q.x, q.y, q.tam, q.tam);
        if (q.vaga) { ctx.globalAlpha *= 0.25; ctx.fillRect(q.x - 2, q.y - 2, 5, 5); }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1;
    }
  }
  C.Clima = Clima;

  /* Desenha o fundo (todas as camadas, menos o chão vai junto) com paralaxe */
  C.desenharFundo = function (ctx, cen, cam, t) {
    if (cen.imagem) {
      const W = cen.imagem.w * cen.imagem.s;
      const x0 = G.LARGURA_ARENA / 2 - W / 2 + (cam.x - G.LARGURA_ARENA / 2) * (1 - PARALAXE_IMG);
      desenharImagem(ctx, cen, cen.idArena, x0, t);
      // sombra suave no chão, para os lutadores "pisarem" no cenário
      const g = ctx.createLinearGradient(0, G.CHAO - 6, 0, G.CHAO + 30);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = g; ctx.fillRect(-100, G.CHAO - 6, G.LARGURA_ARENA + 200, 120);
      return;
    }
    for (const [img, p] of cen.camadas) {
      const ox = (cam.x - G.LARGURA_ARENA / 2) * (1 - p) - (LW - G.LARGURA_ARENA) / 2;
      ctx.drawImage(img, Math.round(ox), 0);
    }
    // neblina no horizonte
    const g = ctx.createLinearGradient(0, 180, 0, G.CHAO);
    g.addColorStop(0, U.hexRgba(cen.neblina, 0));
    g.addColorStop(1, U.hexRgba(cen.neblina, 0.16 + 0.04 * Math.sin(t * 0.02)));
    ctx.fillStyle = g; ctx.fillRect(-100, 180, G.LARGURA_ARENA + 200, G.CHAO - 180);
    if (cen.selo) desenharSelo(ctx, G.LARGURA_ARENA / 2, G.CHAO + 14, t);
    if (cen.lanternas) desenharLanternas(ctx, t);
  };

  function desenharSelo(ctx, x, y, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(x, y); ctx.scale(1, 0.22);
    ctx.strokeStyle = 'rgba(255,110,40,' + (0.45 + 0.15 * Math.sin(t * 0.05)) + ')';
    ctx.lineWidth = 3;
    for (const r of [150, 120]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.rotate(t * 0.004);
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const a = i * Math.PI * 2 / 6 * 2; ctx.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); }
    ctx.stroke();
    ctx.restore();
  }
  function desenharLanternas(ctx, t) {
    for (let i = 0; i < 7; i++) {
      const lx = 70 + i * 130, ly = 120 + Math.sin(t * 0.03 + i) * 3;
      ctx.strokeStyle = '#2a1e48'; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, ly - 8); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(180,110,255,0.12)'; ctx.beginPath(); ctx.arc(lx, ly, 20, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#b07aff'; ctx.fillRect(lx - 5, ly - 8, 10, 14);
      ctx.fillStyle = '#5a2a9a'; ctx.fillRect(lx - 5, ly - 4, 10, 1); ctx.fillRect(lx - 5, ly + 2, 10, 1);
    }
  }

  C.desenharFrente = function (ctx, cen, clima, cam) {
    clima.desenhar(ctx);
    if (clima.relampago > 0) {
      ctx.fillStyle = 'rgba(220,200,255,' + clima.relampago / 25 + ')';
      ctx.fillRect(cam.x - 600, -100, 1200, 600);
    }
  };

  C.miniatura = function (id, canvas) {
    const cen = C.obter(id);
    const x = canvas.getContext('2d');
    canvas.width = 320; canvas.height = 140;
    x.imageSmoothingEnabled = false;
    if (cen.imagem) {
      // recorte central da imagem, terminando um pouco abaixo da linha do chão
      const I = cen.imagem, im = MINIS[id] || IMGS[id];
      if (!im) return;
      if (im === MINIS[id]) { // miniatura já é só o 1º quadro, reduzida
        const k = im.width / I.w, alt = Math.min(im.height, im.width * 140 / 320);
        const y0 = Math.max(0, Math.min(im.height - alt, (I.chao + 20) * k - alt));
        x.drawImage(im, 0, y0, im.width, alt, 0, 0, 320, 140 * Math.min(1, alt / (im.width * 140 / 320)));
        return;
      }
      const alt = Math.min(I.h, I.w * 140 / 320), y0 = Math.max(0, Math.min(I.h - alt, I.chao + 20 - alt));
      x.drawImage(im, 0, y0, I.w, alt, 0, 0, 320, 140 * Math.min(1, alt / (I.w * 140 / 320)));
      return;
    }
    const s = 140 / 230;
    x.save(); x.scale(s, s); x.translate(-(G.LARGURA_ARENA / 2 - 260), -70);
    for (const [img] of cen.camadas) x.drawImage(img, -(LW - G.LARGURA_ARENA) / 2, 0);
    if (cen.selo) desenharSelo(x, G.LARGURA_ARENA / 2, G.CHAO + 14, 0);
    if (cen.lanternas) desenharLanternas(x, 0);
    x.restore();
  };
})();
