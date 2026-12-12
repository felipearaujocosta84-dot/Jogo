// Terreno: gera atlas de tiles com transicoes suaves (marching squares nos vertices)
// e desenha so o que a camera ve usando Blitters (leve para celular).
RPG.Terrain = (() => {
  const U = RPG.util, T = RPG.TER, S = RPG.TILE;
  const LAYERS = [
    { ter: T.SAND, key: 'ter_sand', prio: 1 },
    { ter: T.WATER, key: 'ter_water', prio: 2, water: true },
    { ter: T.SOIL, key: 'ter_soil', prio: 3 },
    { ter: T.DIRT, key: 'ter_dirt', prio: 4 },
    { ter: T.COBBLE, key: 'ter_cobble', prio: 5 },
    { ter: T.ROCK, key: 'ter_rock', prio: 6 },
  ];
  const PRIO = { [T.GRASS]: 0, [T.SAND]: 1, [T.WATER]: 2, [T.SOIL]: 3, [T.DIRT]: 4, [T.COBBLE]: 5, [T.ROCK]: 6 };
  const WATER_FRAMES = 6;

  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  // pontos de voronoi periodicos para pedras
  function voronoi(period, count, seed) {
    const r = U.seeded(seed); const pts = [];
    for (let i = 0; i < count; i++) pts.push([r() * period, r() * period, r()]);
    return (x, y) => {
      let d1 = 1e9, d2 = 1e9, id = 0;
      for (const [px, py, v] of pts) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const dx = x - (px + ox * period), dy = y - (py + oy * period), d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; id = v; } else if (d < d2) d2 = d;
      }
      return [Math.sqrt(d2) - Math.sqrt(d1), id];
    };
  }

  // pre-calcula o padrao em um buffer PxP (muito mais rapido no celular)
  function makePattern(ter, P, phase = 0) {
    const f = rawPattern(ter, P, phase); const buf = new Uint8ClampedArray(P * P * 3);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const c = f(x, y), i = (y * P + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; }
    return (x, y) => { const i = (((y | 0) % P) * P + ((x | 0) % P)) * 3; return [buf[i], buf[i + 1], buf[i + 2]]; };
  }
  // cor base periodica de cada terreno (x,y em px dentro do periodo)
  function rawPattern(ter, P, phase = 0) {
    if (ter === 'grass') {
      const a = hexToRgb('#4f9a45'), b = hexToRgb('#69b552'), c = hexToRgb('#3f8a3e'), d = hexToRgb('#8acb5f');
      return (x, y) => { const n = U.pfbm(x / 48, y / 48, P / 48, 3, 4); const m = U.pnoise(x / 12, y / 12, P / 12, 8); let col = mix(c, b, U.clamp(n * 1.5 - 0.2, 0, 1)); if (m > 0.72) col = mix(col, d, (m - 0.72) * 2); if (m < 0.2) col = mix(col, a, 0.6); return col; };
    }
    if (ter === T.SAND) { const a = hexToRgb('#e6d29a'), b = hexToRgb('#cdb57a'); return (x, y) => { const n = U.pfbm(x / 24, y / 24, P / 24, 5, 3); const s = U.hash2(x | 0, y | 0, 3) > 0.96 ? 0.25 : 0; return mix(a, b, n * 0.8 + s); }; }
    if (ter === T.SOIL) { const a = hexToRgb('#7a5434'), b = hexToRgb('#5e3e24'); return (x, y) => { const f = (Math.sin(y / 12 * Math.PI * 2 / 1) + 1) / 2; const n = U.pfbm(x / 24, y / 24, P / 24, 6, 3); return mix(a, b, f * 0.6 + n * 0.4); }; }
    if (ter === T.DIRT) { const a = hexToRgb('#b48a5a'), b = hexToRgb('#94704a'), p = hexToRgb('#cfb08a'); const v = voronoi(P, 26, 12); return (x, y) => { const n = U.pfbm(x / 32, y / 32, P / 32, 7, 3); let col = mix(a, b, n); const [e, id] = v(x, y); if (e > 6 && id > 0.75 && U.hash2(Math.floor(x / 5), Math.floor(y / 5), 2) > 0.4) col = mix(col, p, 0.35); return col; }; }
    if (ter === T.COBBLE) { const v = voronoi(P, 60, 22); const a = hexToRgb('#a8a4a0'), b = hexToRgb('#8a8682'), e = hexToRgb('#5a5658'); return (x, y) => { const [ed, id] = v(x, y); const base = mix(a, b, id); if (ed < 2.2) return e; const hl = ed < 5 ? -0.08 : 0.04 * U.pnoise(x / 6, y / 6, P / 6, 4); return mix(base, [255, 255, 255], Math.max(0, hl)); }; }
    if (ter === T.ROCK) { const v = voronoi(P, 14, 33); const a = hexToRgb('#8a8590'), b = hexToRgb('#6a6570'), e = hexToRgb('#3f3a46'); return (x, y) => { const [ed, id] = v(x, y); const n = U.pfbm(x / 24, y / 24, P / 24, 9, 3); if (ed < 2) return e; return mix(mix(a, b, id), [255, 255, 255], ed < 6 ? 0 : n * 0.12); }; }
    if (ter === T.WATER) {
      const deep = hexToRgb('#2f6fb8'), mid = hexToRgb('#3f8ad0'), hi = hexToRgb('#9fdcff');
      return (x, y) => {
        const t = phase / WATER_FRAMES * Math.PI * 2;
        const n = U.pfbm(x / 48 + Math.cos(t) * 0.15, y / 48 + Math.sin(t) * 0.15, P / 48, 13, 3);
        const w = Math.sin((x / P) * Math.PI * 2 * 2 + (y / P) * Math.PI * 2 + t) * 0.5 + 0.5;
        let col = mix(deep, mid, n);
        const ripple = U.pnoise(x / 16 + Math.cos(t) * 0.5, y / 8 + Math.sin(t) * 0.5, P / 16, 21);
        if (ripple > 0.7) col = mix(col, hi, (ripple - 0.7) * 1.6 * w);
        return col;
      };
    }
  }

  function edgeStyle(ter) {
    switch (ter) {
      case T.SAND: return { band: 0.06, col: hexToRgb('#c9a86a') };
      case T.WATER: return { band: 0.08, col: hexToRgb('#e8f6ff'), shallow: hexToRgb('#6ab8e8') };
      case T.SOIL: return { band: 0.05, col: hexToRgb('#4a3020') };
      case T.DIRT: return { band: 0.06, col: hexToRgb('#7a5a3a') };
      case T.COBBLE: return { band: 0.07, col: hexToRgb('#5a5658') };
      case T.ROCK: return { band: 0.1, col: hexToRgb('#3f3a46') };
    }
  }

  // desenha um tile mascarado no ImageData
  function paintMaskTile(data, dw, ox, oy, mask, pattern, pox, poy, edge) {
    const c = [(mask & 1) ? 1 : 0, (mask & 2) ? 1 : 0, (mask & 4) ? 1 : 0, (mask & 8) ? 1 : 0];
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const u = (px + 0.5) / S, v = (py + 0.5) / S;
      let val = 1;
      if (mask !== 15) {
        val = c[0] * (1 - u) * (1 - v) + c[1] * u * (1 - v) + c[2] * u * v + c[3] * (1 - u) * v;
        const n = (U.noise2(u * 3.2 + mask * 1.7, v * 3.2 + mask * 0.9, 41) - 0.5) * 0.7 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        val += n;
      }
      if (val <= 0.47) continue;
      let col = pattern(pox + px, poy + py);
      if (mask !== 15 && edge) {
        if (val < 0.5 + edge.band) col = edge.col;
        else if (edge.shallow && val < 0.5 + edge.band * 2.6) col = mix(edge.shallow, col, (val - 0.5 - edge.band) / (edge.band * 1.6));
      }
      const a = U.clamp((val - 0.47) / 0.05, 0, 1);
      const i = ((oy + py) * dw + ox + px) * 4;
      data[i] = col[0]; data[i + 1] = col[1]; data[i + 2] = col[2]; data[i + 3] = a * 255;
    }
  }


  // ================= GRAMA DETALHADA =================
  // Base: textura periodica de 8x8 tiles (64 variantes posicionais = pouca repeticao), pintada em camadas:
  // manchas de tom (verde escuro/claro, amarelado, azulado), sombras suaves, milhares de fiapos de grama
  // (escuros embaixo, claros nas pontas), touceiras, trevos, florzinhas, folhas caidas e pedrinhas.
  const GP = 8; // periodo da grama em tiles
  function wrapDraw(P, x, y, r, fn) { for (const ox of [0, x < r ? P : x > P - r ? -P : 0]) for (const oy of [0, y < r ? P : y > P - r ? -P : 0]) fn(x + ox, y + oy); }
  function blade(g, x, y, h, lean, w) {
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.3 + lean * 0.4, y - h * 0.6, x + lean, y - h); g.quadraticCurveTo(x + w * 0.3 + lean * 0.4, y - h * 0.6, x + w, y); g.closePath(); g.fill();
  }
  function buildGrass(scene) {
    const P = GP * S, c = RPG.Textures.canvas(P, P), g = c.getContext('2d'), img = g.createImageData(P, P);
    const deep = hexToRgb('#3b7a38'), mid = hexToRgb('#55a046'), light = hexToRgb('#72b955'), yel = hexToRgb('#a2c45c'), blu = hexToRgb('#3f8a58');
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
      const n1 = U.pfbm(x / 96, y / 96, P / 96, 61, 3), n2 = U.pfbm(x / 40, y / 40, P / 40, 62, 3), n3 = U.pnoise(x / 9, y / 9, P / 9, 63);
      let col = n1 < 0.5 ? mix(deep, mid, U.clamp(n1 * 2, 0, 1)) : mix(mid, light, U.clamp((n1 - 0.5) * 2.2, 0, 1));
      if (n2 > 0.6) col = mix(col, yel, Math.min(0.55, (n2 - 0.6) * 2.2));
      else if (n2 < 0.32) col = mix(col, blu, Math.min(0.5, (0.32 - n2) * 2.2));
      if (n3 > 0.68) col = mix(col, deep, (n3 - 0.68) * 1.6); // sombrinhas entre os tufos
      const gr = (U.hash2(x, y, 64) - 0.5) * 10;
      const i = (y * P + x) * 4; img.data[i] = col[0] + gr; img.data[i + 1] = col[1] + gr; img.data[i + 2] = col[2] + gr * 0.6; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const r = U.seeded(77), dens = (x, y) => U.pfbm(x / 64, y / 64, P / 64, 65, 2); // densidade varia pelo terreno
    // touceiras: sombra suave + leque de fiapos
    for (let i = 0; i < 150; i++) {
      const x = r() * P, y = r() * P; if (dens(x, y) < 0.42) continue;
      wrapDraw(P, x, y, 16, (X, Y) => { g.fillStyle = 'rgba(25,70,30,0.22)'; g.beginPath(); g.ellipse(X, Y, 9, 3.5, 0, 0, 7); g.fill(); });
      const k = 6 + (r() * 6) | 0;
      for (let j = 0; j < k; j++) { const lx = x + (r() - 0.5) * 10, h = 5 + r() * 7, ln = (lx - x) * 0.5 + (r() - 0.5) * 3; g.fillStyle = r() < 0.5 ? 'rgba(48,120,50,0.85)' : 'rgba(96,170,72,0.85)'; wrapDraw(P, lx, y, 16, (X, Y) => blade(g, X, Y, h, ln, 1)); }
    }
    // fiapos individuais em 3 camadas (escuro, medio, pontas claras)
    const layers = [[2600, 'rgba(36,96,42,0.55)', 4, 8], [2200, 'rgba(84,160,66,0.6)', 3, 7], [1300, 'rgba(160,214,104,0.55)', 2, 4.5]];
    for (const [n, col, h0, h1] of layers) {
      g.fillStyle = col;
      for (let i = 0; i < n; i++) { const x = r() * P, y = r() * P; if (r() > 0.35 + dens(x, y)) continue; const h = h0 + r() * (h1 - h0), ln = (r() - 0.5) * 3.2; wrapDraw(P, x, y, 10, (X, Y) => blade(g, X, Y, h, ln, 0.7)); }
    }
    // trevos
    for (let i = 0; i < 34; i++) {
      const x = r() * P, y = r() * P, n = 3 + (r() * 4) | 0;
      for (let j = 0; j < n; j++) { const cx = x + (r() - 0.5) * 12, cy = y + (r() - 0.5) * 6; wrapDraw(P, cx, cy, 8, (X, Y) => { g.fillStyle = 'rgba(46,118,52,0.9)'; for (let a = 0; a < 3; a++) { g.beginPath(); g.arc(X + Math.cos(a * 2.1) * 1.6, Y + Math.sin(a * 2.1) * 1.3, 1.5, 0, 7); g.fill(); } g.fillStyle = 'rgba(140,200,110,0.6)'; g.fillRect(X - 0.5, Y - 0.5, 1, 1); }); }
    }
    // florzinhas, folhas caidas e pedrinhas
    const fcol = ['#fffaf0', '#ffe066', '#e8b4ff', '#ffb3c8', '#a8d4ff'];
    for (let i = 0; i < 30; i++) { const x = r() * P, y = r() * P, cc = fcol[(r() * fcol.length) | 0]; wrapDraw(P, x, y, 4, (X, Y) => { g.fillStyle = 'rgba(30,80,35,0.35)'; g.fillRect(X - 1, Y + 1, 3, 1.5); g.fillStyle = cc; for (let a = 0; a < 4; a++) { g.beginPath(); g.arc(X + Math.cos(a * 1.57) * 1.2, Y + Math.sin(a * 1.57) * 1.2, 1, 0, 7); g.fill(); } g.fillStyle = '#f2b13a'; g.fillRect(X - 0.5, Y - 0.5, 1, 1); }); }
    const lcol = ['rgba(196,128,52,0.85)', 'rgba(222,178,72,0.85)', 'rgba(150,96,50,0.8)', 'rgba(170,190,70,0.8)'];
    for (let i = 0; i < 18; i++) { const x = r() * P, y = r() * P, a = r() * 3.14, cc = lcol[(r() * lcol.length) | 0]; wrapDraw(P, x, y, 6, (X, Y) => { g.fillStyle = 'rgba(30,60,30,0.25)'; g.beginPath(); g.ellipse(X + 1, Y + 1, 3, 1.5, a, 0, 7); g.fill(); g.fillStyle = cc; g.beginPath(); g.ellipse(X, Y, 3, 1.5, a, 0, 7); g.fill(); }); }
    for (let i = 0; i < 16; i++) { const x = r() * P, y = r() * P, s2 = 1.2 + r() * 1.6; wrapDraw(P, x, y, 5, (X, Y) => { g.fillStyle = 'rgba(30,50,30,0.3)'; g.beginPath(); g.ellipse(X + 0.6, Y + 0.8, s2, s2 * 0.7, 0, 0, 7); g.fill(); g.fillStyle = '#a7a39a'; g.beginPath(); g.ellipse(X, Y, s2, s2 * 0.7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(X - s2 * 0.5, Y - s2 * 0.4, s2 * 0.6, 0.8); }); }
    addPadded(scene, 'ter_grass', c, GP, GP, (q, rr) => 'g' + (rr * GP + q));
  }

  // mesma fronteira usada pelas camadas de terreno (paintMaskTile): >0.47 = terreno, <0.47 = grama
  function maskVal(mask, u, v) {
    const c0 = mask & 1 ? 1 : 0, c1 = mask & 2 ? 1 : 0, c2 = mask & 4 ? 1 : 0, c3 = mask & 8 ? 1 : 0;
    const n = (U.noise2(u * 3.2 + mask * 1.7, v * 3.2 + mask * 0.9, 41) - 0.5) * 0.7 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    return c0 * (1 - u) * (1 - v) + c1 * u * (1 - v) + c2 * u * v + c3 * (1 - u) * v + n;
  }
  // franja: fiapos que nascem na beirada da grama e invadem um pouco a terra/estrada (transicao natural)
  function buildFringe(scene) {
    const V = 4, c = RPG.Textures.canvas(16 * S, V * S), g = c.getContext('2d');
    for (let m = 1; m < 15; m++) for (let vv = 0; vv < V; vv++) {
      const r = U.seeded(m * 31 + vv * 7 + 5), ox = m * S, oy = vv * S;
      g.save(); g.beginPath(); g.rect(ox, oy, S, S); g.clip();
      for (let i = 0; i < 150; i++) {
        const u = 0.02 + r() * 0.96, v = 0.02 + r() * 0.96, val = maskVal(m, u, v);
        if (val < 0.33 || val > 0.47) continue;
        const e = 0.02, gx = maskVal(m, u + e, v) - maskVal(m, u - e, v), gy = maskVal(m, u, v + e) - maskVal(m, u, v - e), gl = Math.hypot(gx, gy) || 1;
        const h = 4 + r() * 6 + (0.47 - val) * 10, x = ox + u * S, y = oy + v * S;
        // a ponta aponta para fora da grama (para a terra) e um pouco para cima
        const dx = gx / gl, dy = gy / gl;
        g.fillStyle = r() < 0.45 ? 'rgba(44,110,46,0.95)' : r() < 0.7 ? 'rgba(86,160,66,0.95)' : 'rgba(132,196,90,0.9)';
        g.beginPath(); g.moveTo(x - dy * 1.1, y + dx * 1.1); g.quadraticCurveTo(x + dx * h * 0.5, y + dy * h * 0.5 - h * 0.35, x + dx * h, y + dy * h - h * 0.5); g.lineTo(x + dy * 1.1, y - dx * 1.1); g.closePath(); g.fill();
      }
      g.restore();
    }
    const tex = scene.textures.addCanvas('ter_fringe', c);
    for (let m = 1; m < 15; m++) for (let vv = 0; vv < V; vv++) tex.add(`f${m}_${vv}`, 0, m * S, vv * S, S, S);
  }

  // tufos/flores/capim alto com quadros de balanco (vento): desenhados em Blitter, sem objetos individuais
  const TUFT_NF = 7, TCELL = 44, TBASE = 38;
  const TUFTS = [
    { h: 12, n: 8, w: 9 }, { h: 14, n: 10, w: 11 }, { h: 11, n: 7, w: 8 }, // baixos
    { h: 19, n: 12, w: 13 }, { h: 21, n: 14, w: 14 }, // medios
    { h: 30, n: 16, w: 15, tall: true }, { h: 33, n: 18, w: 17, tall: true, seeds: true }, // capim alto
    { h: 17, n: 10, w: 12, fl: '#fffaf0' }, { h: 16, n: 9, w: 11, fl: '#ffd84a' }, { h: 18, n: 10, w: 12, fl: '#ff9fc4' }, { h: 17, n: 9, w: 11, fl: '#9cc8ff' }, // com flores
  ];
  function buildTufts(scene) {
    const c = RPG.Textures.canvas(TUFT_NF * TCELL, TUFTS.length * TCELL), g = c.getContext('2d');
    TUFTS.forEach((T0, vi) => {
      for (let f = 0; f < TUFT_NF; f++) {
        const r = U.seeded(900 + vi * 13), bend = (f / (TUFT_NF - 1)) * 2 - 1, cx = f * TCELL + TCELL / 2, by = vi * TCELL + TBASE;
        g.fillStyle = 'rgba(20,55,25,0.28)'; g.beginPath(); g.ellipse(cx, by, T0.w * 0.75, 3, 0, 0, 7); g.fill(); // sombra suave
        const bl = [];
        for (let i = 0; i < T0.n; i++) { const x = (r() - 0.5) * T0.w * 1.2, h = T0.h * (0.55 + r() * 0.45), ln = x * 0.35 + (r() - 0.5) * 3; bl.push([x, h, ln, r()]); }
        bl.sort((a, b) => a[3] - b[3]);
        for (const [x, h, ln, k] of bl) {
          const sway = bend * h * 0.28; // as pontas balancam mais que a base
          g.fillStyle = k < 0.35 ? '#2f7a34' : k < 0.7 ? '#4f9a40' : '#6fb44c'; blade(g, cx + x, by, h, ln + sway, T0.tall ? 1.3 : 1.1);
          g.fillStyle = 'rgba(190,232,130,0.55)'; blade(g, cx + x + (ln + sway) * 0.55, by - h * 0.55, h * 0.45, (ln + sway) * 0.45, 0.45);
          if (T0.seeds && k > 0.75) { g.fillStyle = '#d8c27a'; g.beginPath(); g.ellipse(cx + x + ln + sway, by - h - 1, 1.3, 2.6, 0.2 * bend, 0, 7); g.fill(); }
        }
        if (T0.fl) {
          const r2 = U.seeded(500 + vi);
          for (let j = 0; j < 3; j++) {
            const x = (r2() - 0.5) * T0.w, h = T0.h * (0.8 + r2() * 0.35), tx = cx + x + bend * h * 0.3, ty = by - h;
            g.strokeStyle = '#3d8a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + x, by); g.quadraticCurveTo(cx + x, by - h * 0.5, tx, ty); g.stroke();
            g.fillStyle = T0.fl; for (let a = 0; a < 5; a++) { g.beginPath(); g.arc(tx + Math.cos(a * 1.257) * 1.9, ty + Math.sin(a * 1.257) * 1.9, 1.5, 0, 7); g.fill(); }
            g.fillStyle = T0.fl === '#ffd84a' ? '#e08a20' : '#f4c430'; g.beginPath(); g.arc(tx, ty, 1.1, 0, 7); g.fill();
          }
        }
      }
    });
    const tex = scene.textures.addCanvas('ter_tuft', c);
    TUFTS.forEach((_, vi) => { for (let f = 0; f < TUFT_NF; f++) tex.add(`t${vi}_${f}`, 0, f * TCELL, vi * TCELL, TCELL, TCELL); });
  }

  // copia cada quadro para um atlas com borda extrudada (evita linhas entre tiles com zoom fracionado)
  const PAD = 2;
  function addPadded(scene, key, src, cols, rows, name) {
    const C = S + PAD * 2, c = RPG.Textures.canvas(cols * C, rows * C), g = c.getContext('2d');
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const sx = q * S, sy = r * S, dx = q * C + PAD, dy = r * C + PAD;
      g.drawImage(src, sx, sy, S, S, dx, dy, S, S);
      g.drawImage(src, sx, sy, S, 1, dx, dy - PAD, S, PAD);
      g.drawImage(src, sx, sy + S - 1, S, 1, dx, dy + S, S, PAD);
      g.drawImage(c, dx, dy - PAD, 1, S + PAD * 2, dx - PAD, dy - PAD, PAD, S + PAD * 2);
      g.drawImage(c, dx + S - 1, dy - PAD, 1, S + PAD * 2, dx + S, dy - PAD, PAD, S + PAD * 2);
    }
    const tex = scene.textures.addCanvas(key, c);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const n = name(q, r); if (n !== null) tex.add(n, 0, q * C + PAD, r * C + PAD, S, S); }
    return tex;
  }
  function buildAtlases(scene) {
    buildGrass(scene);
    buildFringe(scene);
    buildTufts(scene);
    for (const L of LAYERS) {
      if (L.water) continue;
      const P = 192, W = 16 * S, H = 16 * S;
      const c = RPG.Textures.canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
      const pat = makePattern(L.ter, P), edge = edgeStyle(L.ter);
      for (let m = 1; m < 16; m++) for (let p = 0; p < 16; p++) paintMaskTile(img.data, W, m * S, p * S, m, pat, (p % 4) * S, Math.floor(p / 4) * S, edge);
      g.putImageData(img, 0, 0);
      addPadded(scene, L.key, c, 16, 16, (m, p) => (m ? `${m}_${p}` : null));
    }
    // agua animada: 4 variantes posicionais x 6 quadros
    {
      const P = 96, W = 16 * S, H = WATER_FRAMES * 4 * S;
      const c = RPG.Textures.canvas(W, H), g = c.getContext('2d'), img = g.createImageData(W, H);
      const edge = edgeStyle(T.WATER);
      for (let f = 0; f < WATER_FRAMES; f++) {
        const pat = makePattern(T.WATER, P, f);
        for (let m = 1; m < 16; m++) for (let p = 0; p < 4; p++) paintMaskTile(img.data, W, m * S, (f * 4 + p) * S, m, pat, (p % 2) * S, Math.floor(p / 2) * S, edge);
      }
      g.putImageData(img, 0, 0);
      addPadded(scene, 'ter_water', c, 16, WATER_FRAMES * 4, (m, r) => (m ? `${Math.floor(r / 4)}_${m}_${r % 4}` : null));
    }
    // interiores
    {
      const IT = RPG.ITILE, keys = [IT.WOOD, IT.STONE, IT.WALL, IT.CAVE, IT.CAVEWALL, IT.RUG, IT.WALLFACE, IT.CAVEFACE];
      const c = RPG.Textures.canvas(keys.length * S, S), g = c.getContext('2d');
      keys.forEach((k, i) => {
        const x = i * S;
        g.save(); g.translate(x, 0);
        if (k === IT.WOOD) { for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? '#a0703e' : '#946636'; g.fillRect(0, r * 12, S, 12); g.fillStyle = '#6b4428'; g.fillRect(0, r * 12 + 11, S, 1); g.fillRect(((r * 17) % 40) + 4, r * 12, 1, 12); } }
        if (k === IT.STONE) { g.fillStyle = '#8a8590'; g.fillRect(0, 0, S, S); g.strokeStyle = '#5a5560'; g.lineWidth = 2; g.strokeRect(1, 1, 22, 22); g.strokeRect(25, 1, 22, 22); g.strokeRect(1, 25, 22, 22); g.strokeRect(25, 25, 22, 22); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(3, 3, 18, 6); }
        if (k === IT.WALL) { g.fillStyle = '#3a2e3a'; g.fillRect(0, 0, S, S); g.fillStyle = '#4a3c4a'; g.fillRect(0, 0, S, 6); }
        if (k === IT.WALLFACE) { g.fillStyle = '#c9b48a'; g.fillRect(0, 0, S, S); g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, S, 6); g.fillRect(0, S - 8, S, 8); g.fillStyle = '#b8a078'; g.fillRect(0, 18, S, 2); }
        if (k === IT.CAVE) { g.fillStyle = '#4a4252'; g.fillRect(0, 0, S, S); const r = U.seeded(3); for (let n = 0; n < 14; n++) { g.fillStyle = r() < 0.5 ? '#3e3646' : '#564e5e'; g.beginPath(); g.arc(r() * S, r() * S, 2 + r() * 4, 0, Math.PI * 2); g.fill(); } }
        if (k === IT.CAVEWALL) { g.fillStyle = '#231d2a'; g.fillRect(0, 0, S, S); g.fillStyle = '#2e2636'; g.beginPath(); g.arc(14, 14, 10, 0, Math.PI * 2); g.arc(36, 30, 12, 0, Math.PI * 2); g.fill(); }
        if (k === IT.CAVEFACE) { g.fillStyle = grad2(g); g.fillRect(0, 0, S, S); g.fillStyle = '#2e2636'; g.fillRect(0, S - 6, S, 6); }
        if (k === IT.RUG) { g.fillStyle = '#a02a3a'; g.fillRect(0, 0, S, S); g.fillStyle = '#ffd24d'; g.fillRect(4, 0, 3, S); g.fillRect(S - 7, 0, 3, S); }
        g.restore();
      });
      addPadded(scene, 'ter_int', c, keys.length, 1, (q) => 'i' + keys[q]);
    }
  }
  function grad2(g) { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#5a5064'); gr.addColorStop(1, '#3a3244'); return gr; }

  // ---------- Renderizador ----------
  class GroundRenderer {
    constructor(scene, world) {
      this.scene = scene; this.w = world;
      this.grass = scene.add.blitter(0, 0, 'ter_grass').setDepth(-10000);
      this.layers = LAYERS.map((L, i) => ({ L, b: scene.add.blitter(0, 0, L.key).setDepth(-9999 + i) }));
      this.int = scene.add.blitter(0, 0, 'ter_int').setDepth(-9990);
      this.fringe = scene.add.blitter(0, 0, 'ter_fringe').setDepth(-9989); // grama invadindo a beira da terra/estrada
      this.tufts = scene.add.blitter(0, 0, 'ter_tuft').setDepth(-9988);    // tufos com vento (sempre abaixo de personagens e objetos)
      this.tuftList = []; this.tuftT = 0; this.clock = 0;
      this.rect = null; this.waterBobs = []; this.waterFrame = 0; this.waterT = 0;
      this.tintG = 0xffffff; this.tintT = 0xffffff; this.tintW = 0xffffff; // cores da estacao
    }
    setSeason(g, t, w) { this.tintG = g; this.tintT = t; this.tintW = w; if (this.rect) this.rebuild(); }
    update(dt) {
      const cam = this.scene.cameras.main, v = cam.worldView;
      const x0 = Math.max(0, Math.floor(v.x / S) - 2), y0 = Math.max(0, Math.floor(v.y / S) - 2);
      const x1 = Math.min(this.w.MW - 1, Math.ceil((v.x + v.width) / S) + 2), y1 = Math.min(this.w.MH - 1, Math.ceil((v.y + v.height) / S) + 2);
      const r = this.rect;
      if (!r || r[0] !== x0 || r[1] !== y0 || r[2] !== x1 || r[3] !== y1) { this.rect = [x0, y0, x1, y1]; this.rebuild(); }
      this.clock += dt; this.tuftT += dt;
      if (this.tuftT > (RPG.LOW ? 150 : 90)) { this.tuftT = 0; this.windTufts(); }
      this.waterT += dt;
      if (this.waterT > 140) {
        this.waterT = 0; this.waterFrame = (this.waterFrame + 1) % WATER_FRAMES;
        for (const o of this.waterBobs) o.b.setFrame(`${this.waterFrame}_${o.m}_${o.p}`);
      }
    }
    // balanco: onda de vento que atravessa o campo + rajadas; o capim se abre quando o jogador passa
    windTufts() {
      const t = this.clock, p = this.scene.player, rain = RPG.state && (RPG.state.weather === 'rain' || RPG.state.weather === 'storm' || RPG.state.weather === 'snow');
      const amp = rain ? 1 : 0.55 + 0.25 * Math.sin(t * 0.00023), last = TUFT_NF - 1;
      for (const o of this.tuftList) {
        let sv = (Math.sin(t * 0.0017 + o.ph) * 0.75 + Math.sin(t * 0.0043 + o.ph * 1.9) * 0.25) * amp * o.k;
        if (p) { const dx = o.x - p.x, dy = o.y - p.y; if (dx > -22 && dx < 22 && dy > -16 && dy < 12) sv = dx < 0 ? -1 : 1; }
        const f = Math.round((sv + 1) * 0.5 * last);
        if (f !== o.f) { o.f = f; o.b.setFrame(o.v + f); }
      }
    }
    addTuft(x, y, vi, k) {
      const f = TUFT_NF >> 1, b = this.tufts.create(x - TCELL / 2, y - TBASE, `t${vi}_${f}`);
      if (this.tintT !== 0xffffff) b.setTint(this.tintT);
      this.tuftList.push({ b, x, y, v: `t${vi}_`, f, ph: x * 0.011 + y * 0.004, k: TUFTS[vi].tall ? 1 : k });
    }
    rebuild() {
      const [x0, y0, x1, y1] = this.rect, w = this.w;
      this.grass.clear(); this.int.clear(); for (const l of this.layers) l.b.clear();
      this.fringe.clear(); this.tufts.clear(); this.tuftList = [];
      this.waterBobs = [];
      const low = RPG.LOW;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const px = tx * S, py = ty * S;
        if (tx >= w.W) {
          const it = w.itile[ty * w.MW + tx];
          if (it) this.int.create(px, py, 'i' + it);
          continue;
        }
        if (ty >= w.H) continue;
        const pr = [PRIO[w.vget(tx, ty)], PRIO[w.vget(tx + 1, ty)], PRIO[w.vget(tx + 1, ty + 1)], PRIO[w.vget(tx, ty + 1)]];
        const top = Math.max(pr[0], pr[1], pr[2], pr[3]);
        const minp = Math.min(pr[0], pr[1], pr[2], pr[3]);
        const pos16 = (tx % 4) + (ty % 4) * 4;
        if (minp === 0) { const gb = this.grass.create(px, py, 'g' + ((tx % GP) + (ty % GP) * GP)); if (this.tintG !== 0xffffff) gb.setTint(this.tintG); }
        if (top === 0) this.placeTufts(tx, ty, px, py, low);
        else if (minp === 0 && pr[0] !== 2 && pr[1] !== 2 && pr[2] !== 2 && pr[3] !== 2) {
          // beirada grama/terreno: franja de fiapos + um tufo baixo no canto de grama
          let m = 0; if (pr[0] > 0) m |= 1; if (pr[1] > 0) m |= 2; if (pr[2] > 0) m |= 4; if (pr[3] > 0) m |= 8;
          const fb = this.fringe.create(px, py, `f${m}_${(tx + ty * 3) & 3}`); if (this.tintT !== 0xffffff) fb.setTint(this.tintT);
          const h = U.hash2(tx, ty, 81);
          if (h < (low ? 0.25 : 0.5)) { const ci = [0, 1, 2, 3].find((i) => pr[(i + ((h * 40) | 0)) % 4] === 0); if (ci !== undefined) { const i = (ci + ((h * 40) | 0)) % 4, cx = i === 1 || i === 2 ? S - 9 : 9, cy = i >= 2 ? S - 4 : 12; this.addTuft(px + cx, py + cy, (h * 60 | 0) % 3, 0.7); } }
        }
        for (const { L, b } of this.layers) {
          if (L.prio > top) break;
          let m = 0;
          if (pr[0] >= L.prio) m |= 1; if (pr[1] >= L.prio) m |= 2; if (pr[2] >= L.prio) m |= 4; if (pr[3] >= L.prio) m |= 8;
          if (!m) continue;
          // se uma camada superior ja cobre o tile inteiro, pula
          if (m === 15 && minp > L.prio) continue;
          if (L.water) {
            const p4 = (tx % 2) + (ty % 2) * 2;
            const bob = b.create(px, py, `${this.waterFrame}_${m}_${p4}`); if (this.tintW !== 0xffffff) bob.setTint(this.tintW);
            this.waterBobs.push({ b: bob, m, p: p4 });
          } else b.create(px, py, `${m}_${pos16}`);
        }
      }
    }
  }

  // tufos de um tile de grama: densidade por regiao (campinas com capim alto, gramados mais ralos)
  GroundRenderer.prototype.placeTufts = function (tx, ty, px, py, low) {
    const w = this.w, se = RPG.Calendar ? RPG.Calendar.now().season : 'primavera';
    this.noFlowers = se === 'inverno'; this.flowerTh = se === 'primavera' ? 0.82 : se === 'outono' ? 0.95 : 0.9; // mais flores na primavera, nenhuma no inverno if (w.block[ty * w.MW + tx] === 1) return; // arvores, construcoes, cercas
    const meadow = U.noise2(tx / 7, ty / 7, 91) * 0.7 + U.noise2(tx / 2.5, ty / 2.5, 92) * 0.3;
    let n = meadow > 0.64 ? 3 : meadow > 0.5 ? 2 : meadow > 0.36 ? 1 : (U.hash2(tx, ty, 93) < 0.3 ? 1 : 0);
    if (low) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const h1 = U.hash2(tx * 3 + i, ty, 94), h2 = U.hash2(tx, ty * 3 + i, 95), h3 = U.hash2(tx + i * 7, ty + i * 5, 96);
      let vi;
      if (meadow > 0.6 && h3 < 0.55) vi = 5 + (h3 < 0.27 ? 0 : 1);
      else if (h3 > (this.flowerTh || 0.9)) { if (this.noFlowers) continue; vi = 7 + ((h1 * 97) | 0) % 4; }
      else vi = h3 < 0.45 ? ((h2 * 31) | 0) % 3 : 3 + (((h2 * 31) | 0) % 2);
      this.addTuft(px + 6 + h1 * 36, py + 14 + h2 * 32, vi, 0.85);
    }
  };

  return { buildAtlases, GroundRenderer, PRIO };
})();
