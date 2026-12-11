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
    // grama: 16 variantes posicionais
    {
      const P = 192, c = RPG.Textures.canvas(P, P), g = c.getContext('2d'), img = g.createImageData(P, P), pat = makePattern('grass', P);
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const col = pat(x, y), i = (y * P + x) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0);
      // folhinhas desenhadas com repeticao periodica
      const r = U.seeded(55);
      for (let i = 0; i < 520; i++) {
        const x = r() * P, y = r() * P, h = 3 + r() * 5;
        g.strokeStyle = r() < 0.5 ? 'rgba(120,200,90,0.55)' : 'rgba(40,110,50,0.45)'; g.lineWidth = 1.3;
        for (const ox of [-P, 0, P]) for (const oy of [-P, 0, P]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + (r() - 0.5) * 3, y + oy - h); g.stroke(); }
      }
      addPadded(scene, 'ter_grass', c, 4, 4, (q, r) => 'g' + (r * 4 + q));
    }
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
      this.rect = null; this.waterBobs = []; this.waterFrame = 0; this.waterT = 0;
    }
    update(dt) {
      const cam = this.scene.cameras.main, v = cam.worldView;
      const x0 = Math.max(0, Math.floor(v.x / S) - 2), y0 = Math.max(0, Math.floor(v.y / S) - 2);
      const x1 = Math.min(this.w.MW - 1, Math.ceil((v.x + v.width) / S) + 2), y1 = Math.min(this.w.MH - 1, Math.ceil((v.y + v.height) / S) + 2);
      const r = this.rect;
      if (!r || r[0] !== x0 || r[1] !== y0 || r[2] !== x1 || r[3] !== y1) { this.rect = [x0, y0, x1, y1]; this.rebuild(); }
      this.waterT += dt;
      if (this.waterT > 140) {
        this.waterT = 0; this.waterFrame = (this.waterFrame + 1) % WATER_FRAMES;
        for (const o of this.waterBobs) o.b.setFrame(`${this.waterFrame}_${o.m}_${o.p}`);
      }
    }
    rebuild() {
      const [x0, y0, x1, y1] = this.rect, w = this.w;
      this.grass.clear(); this.int.clear(); for (const l of this.layers) l.b.clear();
      this.waterBobs = [];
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
        if (minp === 0) this.grass.create(px, py, 'g' + pos16);
        for (const { L, b } of this.layers) {
          if (L.prio > top) break;
          let m = 0;
          if (pr[0] >= L.prio) m |= 1; if (pr[1] >= L.prio) m |= 2; if (pr[2] >= L.prio) m |= 4; if (pr[3] >= L.prio) m |= 8;
          if (!m) continue;
          // se uma camada superior ja cobre o tile inteiro, pula
          if (m === 15 && minp > L.prio) continue;
          if (L.water) {
            const p4 = (tx % 2) + (ty % 2) * 2;
            const bob = b.create(px, py, `${this.waterFrame}_${m}_${p4}`);
            this.waterBobs.push({ b: bob, m, p: p4 });
          } else b.create(px, py, `${m}_${pos16}`);
        }
      }
    }
  }

  return { buildAtlases, GroundRenderer, PRIO };
})();
