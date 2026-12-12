/* Arenas geradas em pixel art: céu, camadas com paralaxe, chão (com crateras persistentes),
   objetos destrutíveis e partículas de ambiente. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const W = KA.W, H = KA.H;

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
  function shadeHex(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  // silhueta de montanhas
  function ridge(x, w, h, base, col, rough, R, peaks) {
    let y = h * 0.5;
    const hs = [];
    for (let i = 0; i < w; i++) {
      y += (R() - 0.5) * rough;
      const p = Math.sin(i / w * Math.PI * 2 * peaks) * h * 0.25 + Math.sin(i / w * Math.PI * 2 * (peaks * 2 + 1)) * h * 0.1;
      y = Math.max(h * 0.1, Math.min(h * 0.95, y));
      hs.push(Math.max(2, (y + p) | 0));
    }
    // fecha o laço (tileável)
    const n = 30;
    for (let i = 0; i < n; i++) { const t = i / n; hs[w - n + i] = (hs[w - n + i] * (1 - t) + hs[0] * t) | 0; }
    x.fillStyle = col;
    for (let i = 0; i < w; i++) x.fillRect(i, base - hs[i], 1, hs[i]);
    return hs;
  }
  function rockBlob(w, h, col, seed) {
    const [c, x] = cv(w + 2, h + 2), R = rng(seed);
    const cx = w / 2 + 1, img = x.createImageData(w + 2, h + 2), d = img.data;
    const mask = new Uint8Array((w + 2) * (h + 2));
    const bumps = []; for (let i = 0; i < 6; i++) bumps.push([R() * 6.28, R() * 0.25]);
    for (let yy = 1; yy <= h; yy++) for (let xx = 1; xx <= w; xx++) {
      const nx = (xx - cx) / (w / 2), ny = (yy - h - 1) / h;
      const a = Math.atan2(ny, nx); let rr = 1;
      for (const [ph, am] of bumps) rr += Math.sin(a * 3 + ph) * am;
      if (nx * nx + ny * ny * 1.0 < rr * rr * 0.95 && ny <= 0) mask[yy * (w + 2) + xx] = 1;
    }
    const base = hexToRgb(col);
    for (let yy = 0; yy < h + 2; yy++) for (let xx = 0; xx < w + 2; xx++) {
      const i = yy * (w + 2) + xx, o = i * 4;
      if (mask[i]) {
        let f = 0;
        if (!mask[i - (w + 2)]) f = 0.3; else if (!mask[i + 1]) f = 0.15; else if (!mask[i - 1] || !mask[i + (w + 2)]) f = -0.35;
        f += (yy / h) * -0.25 + (R() - 0.5) * 0.12;
        const k = f >= 0 ? base.map((v) => v + (255 - v) * f) : base.map((v) => v * (1 + f));
        d[o] = k[0]; d[o + 1] = k[1]; d[o + 2] = k[2]; d[o + 3] = 255;
      } else if (mask[i - 1] || mask[i + 1] || mask[i - (w + 2)] || mask[i + (w + 2)]) {
        d[o] = 30; d[o + 1] = 20; d[o + 2] = 26; d[o + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // rachaduras
    x.fillStyle = 'rgba(30,20,26,0.6)';
    for (let i = 0; i < 3; i++) { let px = cx + (R() - 0.5) * w * 0.5, py = h * (0.3 + R() * 0.5); for (let k = 0; k < 6; k++) { x.fillRect(px | 0, py | 0, 1, 1); px += R() - 0.5; py += 1; } }
    return c;
  }
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function outlineRect(x, X, Y, w, h, fill) { x.fillStyle = '#1c1420'; x.fillRect(X - 1, Y - 1, w + 2, h + 2); x.fillStyle = fill; x.fillRect(X, Y, w, h); }

  function pillar(w, h, col, seed, broken) {
    const [c, x] = cv(w + 6, h + 4), R = rng(seed);
    const X = 3;
    outlineRect(x, X - 2, 1, w + 4, 4, shadeHex(col, 0.2));
    outlineRect(x, X, 5, w, h - 9, col);
    outlineRect(x, X - 2, h - 4, w + 4, 4, shadeHex(col, -0.1));
    x.fillStyle = shadeHex(col, 0.35); x.fillRect(X + 1, 6, 2, h - 11);
    x.fillStyle = shadeHex(col, -0.3); x.fillRect(X + w - 3, 6, 2, h - 11);
    for (let i = 0; i < 4; i++) { x.fillStyle = shadeHex(col, -0.4); let px = X + R() * w, py = 6 + R() * (h - 14); for (let k = 0; k < 5; k++) { x.fillRect(px | 0, py | 0, 1, 1); px += R() * 2 - 1; py += 1; } }
    if (broken) { x.clearRect(0, 0, w + 6, 6 + (R() * 8 | 0)); }
    return c;
  }
  function building(w, h, col, seed, lit) {
    const [c, x] = cv(w + 2, h + 2), R = rng(seed);
    outlineRect(x, 1, 1, w, h, col);
    x.fillStyle = shadeHex(col, -0.3); x.fillRect(w - 3, 2, 3, h - 1);
    for (let yy = 6; yy < h - 6; yy += 7) for (let xx = 4; xx < w - 6; xx += 6) {
      x.fillStyle = R() < lit ? '#ffd88a' : shadeHex(col, -0.55); x.fillRect(xx, yy, 3, 4);
    }
    // topo quebrado
    x.globalCompositeOperation = 'destination-out';
    let yy = 0; for (let xx = 0; xx < w + 2; xx++) { yy = Math.max(0, Math.min(h * 0.35, yy + (R() - 0.45) * 4)); x.fillRect(xx, 0, 1, yy | 0); }
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  function crystal(w, h, seed) {
    const [c, x] = cv(w + 2, h + 2), R = rng(seed);
    const shards = 3 + (R() * 3 | 0);
    for (let i = 0; i < shards; i++) {
      const bx = 1 + w * (0.2 + R() * 0.6), sh = h * (0.4 + R() * 0.6), sw = w * (0.15 + R() * 0.2);
      const lean = (R() - 0.5) * w * 0.5;
      x.fillStyle = '#1a2a40'; x.beginPath(); x.moveTo(bx - sw - 1, h + 1); x.lineTo(bx + lean, h + 1 - sh - 1); x.lineTo(bx + sw + 1, h + 1); x.fill();
      x.fillStyle = '#9ee4ff'; x.beginPath(); x.moveTo(bx - sw, h + 1); x.lineTo(bx + lean, h + 1 - sh); x.lineTo(bx + sw, h + 1); x.fill();
      x.fillStyle = '#e8fbff'; x.beginPath(); x.moveTo(bx - sw * 0.4, h + 1); x.lineTo(bx + lean, h + 1 - sh); x.lineTo(bx, h + 1); x.fill();
    }
    return c;
  }
  function car(col, seed) {
    const [c, x] = cv(30, 14);
    outlineRect(x, 1, 5, 28, 6, col); outlineRect(x, 6, 1, 15, 5, shadeHex(col, -0.15));
    x.fillStyle = '#8ab0c8'; x.fillRect(8, 2, 5, 3); x.fillRect(14, 2, 5, 3);
    x.fillStyle = '#18141c'; x.fillRect(4, 10, 6, 4); x.fillRect(20, 10, 6, 4);
    x.fillStyle = '#ffe8a0'; x.fillRect(27, 6, 2, 2);
    return c;
  }
  function lantern(col) {
    const [c, x] = cv(14, 30);
    outlineRect(x, 6, 10, 2, 19, '#6a5a50'); outlineRect(x, 2, 2, 10, 9, col);
    x.fillStyle = '#ffe2a0'; x.fillRect(4, 4, 6, 5);
    outlineRect(x, 1, 0, 12, 2, '#3a3038'); outlineRect(x, 3, 27, 8, 2, '#3a3038');
    return c;
  }

  // ---------------- definição das arenas ----------------
  const DEFS = {
    canyon: {
      name: 'PLANALTO ROCHOSO', sky: ['#5a7ac8', '#f0a86a', '#ffd9a0'], high: '#1c2a5a', amb: 'dust',
      build(S, R) {
        S.sun = { x: 0.7, y: 40, r: 16, c: '#fff2c0' };
        let [c, x] = cv(800, 120); ridge(x, 800, 70, 120, '#a8726a', 3, R, 2); S.layers.push({ c, p: 0.08, fill: '#a8726a' });
        [c, x] = cv(900, 110); ridge(x, 900, 80, 110, '#8a4a3a', 5, R, 3);
        // mesas planas
        for (let i = 0; i < 4; i++) { const mx = R() * 820, mw = 40 + R() * 50, mh = 50 + R() * 40; x.fillStyle = '#7a3e30'; x.fillRect(mx, 110 - mh, mw, mh); x.fillStyle = '#9a5a44'; x.fillRect(mx, 110 - mh, mw, 3); }
        S.layers.push({ c, p: 0.2, fill: '#7a3e30' });
        [c, x] = cv(1000, 90);
        for (let i = 0; i < 9; i++) { const sx = R() * 980, sw = 8 + R() * 14, sh = 30 + R() * 55; x.fillStyle = '#5a2c24'; x.fillRect(sx, 90 - sh, sw, sh); x.fillStyle = '#7a4434'; x.fillRect(sx, 90 - sh, 3, sh); }
        S.layers.push({ c, p: 0.4, fill: '#5a2c24' });
        S.groundCols = ['#c88a58', '#b87a4c', '#d89a68', '#a06a40'];
        for (let i = 0; i < 9; i++) S.props.push(this.prop(S, R, 'rock'));
        for (let i = 0; i < 4; i++) S.props.push(this.prop(S, R, 'spire'));
      },
      prop(S, R, k) {
        const x = 80 + R() * 1440, z = -34 + R() * 68;
        if (k === 'rock') { const w = 14 + R() * 22 | 0, h = 10 + R() * 14 | 0; return { x, z, img: rockBlob(w, h, '#a87050', R() * 1e6 | 0), colors: ['#a87050', '#7a4a30', '#c89070'] }; }
        const w = 12 + R() * 6 | 0, h = 40 + R() * 30 | 0; return { x, z: -34 + R() * 10, img: rockBlob(w, h, '#8a5040', R() * 1e6 | 0), colors: ['#8a5040', '#5a3020', '#b07060'] };
      }
    },
    ruins: {
      name: 'CIDADE EM RUÍNAS', sky: ['#2a1a4a', '#a04a6a', '#ff9a5a'], high: '#0a0820', amb: 'ember',
      build(S, R) {
        S.sun = { x: 0.3, y: 70, r: 22, c: '#ffb070' };
        let [c, x] = cv(800, 120);
        for (let i = 0; i < 40; i++) { const bx = R() * 800, bw = 14 + R() * 26, bh = 30 + R() * 80; x.fillStyle = '#5a3a6a'; x.fillRect(bx, 120 - bh, bw, bh); for (let k = 0; k < 6; k++) { x.fillStyle = R() < 0.4 ? '#ffcf7a' : '#4a2c5a'; x.fillRect(bx + 2 + R() * (bw - 4), 120 - bh + 4 + R() * (bh - 8), 2, 2); } }
        S.layers.push({ c, p: 0.1, fill: '#5a3a6a' });
        [c, x] = cv(900, 110);
        for (let i = 0; i < 14; i++) { const b = building(26 + R() * 30 | 0, 50 + R() * 50 | 0, '#3a2a48', R() * 1e6 | 0, 0.25); x.drawImage(b, R() * 880, 110 - b.height + 2); }
        S.layers.push({ c, p: 0.3, fill: '#2a1e36' });
        S.groundCols = ['#4a4652', '#545060', '#3e3a46', '#5e5a6a'];
        S.roadLines = true;
        for (let i = 0; i < 5; i++) { const w = 26 + R() * 20 | 0, h = 46 + R() * 40 | 0; S.props.push({ x: 80 + R() * 1440, z: -34 + R() * 8, img: building(w, h, '#5a5068', R() * 1e6 | 0, 0.1), colors: ['#5a5068', '#3a3448', '#8a8098'] }); }
        for (let i = 0; i < 4; i++) S.props.push({ x: 80 + R() * 1440, z: -30 + R() * 60, img: car(['#c03030', '#3060c0', '#d0b030', '#40a060'][i], i), colors: ['#c03030', '#2a2a2a', '#8ab0c8'] });
        for (let i = 0; i < 4; i++) S.props.push({ x: 80 + R() * 1440, z: -34 + R() * 68, img: rockBlob(14 + R() * 10 | 0, 8 + R() * 6 | 0, '#6a6474', R() * 1e6 | 0), colors: ['#6a6474', '#4a4454'] });
      }
    },
    sky: {
      name: 'TEMPLO CELESTE', sky: ['#3a7ae8', '#7ab8ff', '#d8f0ff'], high: '#0a1a50', amb: 'petal',
      build(S, R) {
        S.sun = { x: 0.8, y: 30, r: 14, c: '#ffffff' };
        let [c, x] = cv(800, 100);
        for (let i = 0; i < 5; i++) { const ix = R() * 760, iw = 30 + R() * 40, iy = 20 + R() * 50; x.fillStyle = '#6a9a5a'; x.fillRect(ix, iy, iw, 4); x.fillStyle = '#8a7a6a'; for (let k = 0; k < iw; k++) x.fillRect(ix + k, iy + 4, 1, 3 + Math.sin(k / iw * Math.PI) * 14); }
        S.layers.push({ c, p: 0.06, fill: null });
        [c, x] = cv(900, 70);
        for (let i = 0; i < 40; i++) { const cx = R() * 900, cy = 30 + R() * 30, r = 8 + R() * 16; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill(); x.fillStyle = '#dcecff'; x.fillRect(cx - r, cy + r * 0.4, r * 2, r); }
        x.fillStyle = '#dcecff'; x.fillRect(0, 55, 900, 15);
        S.layers.push({ c, p: 0.25, fill: '#dcecff' });
        S.groundCols = ['#c8c0b0', '#b8b0a0', '#d8d0c0', '#a8a090'];
        S.tiles = true;
        for (let i = 0; i < 6; i++) S.props.push({ x: 120 + i * 260 + R() * 60, z: -34 + R() * 6, img: pillar(12, 64 + (R() * 20 | 0), '#d8d0c0', R() * 1e6 | 0, R() < 0.3), colors: ['#d8d0c0', '#a8a090', '#ffffff'] });
        for (let i = 0; i < 4; i++) S.props.push({ x: 80 + R() * 1440, z: -20 + R() * 54, img: lantern('#c84a3a'), colors: ['#c84a3a', '#6a5a50', '#ffe2a0'] });
      }
    },
    glacier: {
      name: 'GELEIRA ETERNA', sky: ['#060a24', '#1a3a6a', '#4a7aa8'], high: '#000008', amb: 'snow', aurora: true,
      build(S, R) {
        S.sun = { x: 0.2, y: 34, r: 10, c: '#eef4ff' };
        S.stars = true;
        let [c, x] = cv(800, 120); ridge(x, 800, 90, 120, '#5a7aa8', 6, R, 3);
        x.fillStyle = '#e8f4ff'; for (let i = 0; i < 800; i++) { const d = x.getImageData(i, 0, 1, 120).data; for (let y = 0; y < 120; y++) if (d[y * 4 + 3]) { x.fillRect(i, y, 1, 4 + (R() * 3 | 0)); break; } }
        S.layers.push({ c, p: 0.1, fill: '#5a7aa8' });
        [c, x] = cv(900, 90); ridge(x, 900, 60, 90, '#3a5a88', 4, R, 4);
        S.layers.push({ c, p: 0.3, fill: '#3a5a88' });
        S.groundCols = ['#dceaf8', '#c8daf0', '#eef6ff', '#b0c8e0'];
        S.ice = true;
        for (let i = 0; i < 8; i++) S.props.push({ x: 80 + R() * 1440, z: -34 + R() * 68, img: crystal(14 + R() * 14 | 0, 18 + R() * 30 | 0, R() * 1e6 | 0), colors: ['#9ee4ff', '#e8fbff', '#5ab0e0'] });
      }
    }
  };
  KA.STAGES = Object.keys(DEFS).map((k) => ({ id: k, name: DEFS[k].name }));

  class Stage {
    constructor(id) {
      const def = DEFS[id] || DEFS.canyon;
      this.id = id; this.def = def; this.name = def.name;
      this.layers = []; this.props = []; this.amb = [];
      const R = rng(id.length * 7919 + 13);
      def.build.call(def, this, R);
      this.props.forEach((p) => { p.w = p.img.width; p.h = p.img.height; p.alive = true; });
      this.makeGround(R);
    }
    makeGround(R) {
      const WW = KA.WORLD.w, GH = 260;
      const [c, x] = cv(WW, GH);
      this.ground = c; this.gx = x;
      const cols = this.groundCols;
      x.fillStyle = cols[0]; x.fillRect(0, 0, WW, GH);
      // faixas de perspectiva
      for (let y = 0; y < GH; y++) {
        const t = y / GH;
        x.fillStyle = 'rgba(0,0,0,' + (0.18 * (1 - Math.min(1, y / 30))) + ')'; x.fillRect(0, y, WW, 1);
        if (y > 80) { x.fillStyle = 'rgba(0,0,0,' + (Math.min(0.35, (y - 80) / 400)) + ')'; x.fillRect(0, y, WW, 1); }
        if (t < 0) break;
      }
      if (this.tiles) {
        for (let y = 2, h = 5; y < GH; y += h, h = Math.min(30, h * 1.18)) {
          x.fillStyle = 'rgba(60,50,40,0.35)'; x.fillRect(0, y | 0, WW, 1);
          const off = ((y / h) | 0) % 2 ? 0 : 20;
          for (let xx = off; xx < WW; xx += 40) x.fillRect(xx, y | 0, 1, h | 0);
        }
      }
      if (this.roadLines) {
        x.fillStyle = '#6a6676'; x.fillRect(0, 0, WW, 6);
        x.fillStyle = '#d8c858'; for (let xx = 0; xx < WW; xx += 40) x.fillRect(xx, 41, 20, 2);
      }
      for (let i = 0; i < WW * 2.2; i++) {
        const px = R() * WW, py = R() * GH;
        x.fillStyle = cols[1 + (R() * 3 | 0)];
        const s = 1 + (py / 60 | 0);
        x.fillRect(px | 0, py | 0, Math.min(4, s), 1);
      }
      if (this.ice) { for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(150,210,255,0.5)'; x.beginPath(); x.ellipse(R() * WW, R() * GH, 20 + R() * 40, 4 + R() * 8, 0, 0, 6.3); x.fill(); } }
      // pedrinhas
      for (let i = 0; i < 80; i++) { const px = R() * WW, py = 6 + R() * 100; x.fillStyle = 'rgba(30,20,26,0.5)'; x.fillRect(px | 0, (py | 0) + 1, 3, 1); x.fillStyle = cols[3]; x.fillRect(px | 0, py | 0, 3, 1); }
    }
    // marca permanente no chão
    crater(wx, z, r) {
      const x = this.gx, gy = z * KA.WORLD.zk + 40, ry = r * 0.42;
      x.save();
      x.fillStyle = 'rgba(40,24,20,0.55)'; x.beginPath(); x.ellipse(wx, gy, r, ry, 0, 0, 6.3); x.fill();
      x.fillStyle = 'rgba(20,12,10,0.55)'; x.beginPath(); x.ellipse(wx, gy + ry * 0.15, r * 0.7, ry * 0.65, 0, 0, 6.3); x.fill();
      x.fillStyle = 'rgba(255,240,220,0.25)'; x.beginPath(); x.ellipse(wx, gy - ry * 0.75, r * 0.8, ry * 0.25, 0, 0, 6.3); x.fill();
      x.strokeStyle = 'rgba(20,12,10,0.6)'; x.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * 6.28; let px = wx + Math.cos(a) * r * 0.8, py = gy + Math.sin(a) * ry * 0.8;
        x.beginPath(); x.moveTo(px, py);
        for (let k = 0; k < 4; k++) { px += Math.cos(a) * r * 0.25 + (Math.random() - 0.5) * 4; py += Math.sin(a) * ry * 0.25 + (Math.random() - 0.5) * 2; x.lineTo(px, py); }
        x.stroke();
      }
      x.restore();
    }
    breakProp(p, force) {
      if (!p.alive) return;
      p.alive = false;
      const FX = KA.FX;
      FX.debris(p.x, p.h * 0.4, p.z, Math.min(30, 10 + (p.w * p.h) / 60), p.colors, force || 1);
      FX.dust(p.x, p.z, 10, 2);
      FX.add({ k: 'glow', x: p.x, y: p.h * 0.4, z: p.z, life: 10, size: p.w * 2, color: '#ffffff' });
      KA.Cam.shake(4);
      KA.Audio.play('crash');
      const gx = this.gx, gy = p.z * KA.WORLD.zk + 40;
      gx.fillStyle = 'rgba(30,20,20,0.35)'; gx.beginPath(); gx.ellipse(p.x, gy, p.w * 0.6, 3, 0, 0, 6.3); gx.fill();
      gx.fillStyle = p.colors[1] || '#555';
      for (let i = 0; i < 10; i++) gx.fillRect(p.x + (Math.random() - 0.5) * p.w, gy + (Math.random() - 0.5) * 4, 2, 1);
    }
    checkFighter(f) {
      const sp = Math.abs(f.vx) + Math.abs(f.vy);
      if (sp < 3) return;
      for (const p of this.props) {
        if (!p.alive) continue;
        if (Math.abs(f.x - p.x) < p.w / 2 + 6 && Math.abs(f.z - p.z) < 10 && f.y < p.h) {
          this.breakProp(p, sp / 6);
          f.vx *= 0.6;
        }
      }
    }
    blast(x, y, z, r) {
      for (const p of this.props) {
        if (!p.alive) continue;
        const d = Math.hypot(p.x - x, (p.z - z) * 2, Math.max(0, y - p.h));
        if (d < r + p.w / 2) this.breakProp(p, 1.5);
      }
    }

    update() {
      const a = this.def.amb, L = this.amb;
      if (L.length < 40 && Math.random() < 0.5) {
        const p = { x: Math.random() * W, y: a === 'snow' ? -4 : Math.random() * H, t: 0, life: 200 + Math.random() * 200, s: Math.random() < 0.3 ? 2 : 1 };
        if (a === 'snow') { p.vx = -0.3 + Math.random() * 0.2; p.vy = 0.4 + Math.random() * 0.5; p.c = '#ffffff'; }
        else if (a === 'ember') { p.y = H + 2; p.vx = Math.random() * 0.4 - 0.2; p.vy = -0.4 - Math.random() * 0.6; p.c = Math.random() < 0.5 ? '#ffb050' : '#ff6a30'; }
        else if (a === 'petal') { p.y = -4; p.vx = 0.5 + Math.random() * 0.4; p.vy = 0.3 + Math.random() * 0.3; p.c = Math.random() < 0.5 ? '#ffc8dc' : '#ffffff'; }
        else { p.vx = 0.6 + Math.random() * 0.6; p.vy = Math.random() * 0.2 - 0.1; p.c = 'rgba(255,230,200,0.5)'; }
        L.push(p);
      }
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i]; p.t++; p.x += p.vx + Math.sin(p.t / 20) * 0.2; p.y += p.vy;
        if (p.t > p.life || p.y > H + 5 || p.y < -6 || p.x < -5 || p.x > W + 5) L.splice(i, 1);
      }
    }

    drawBack(ctx, cam, tick) {
      const def = this.def;
      const gTop = cam.py(-40);
      const alt = KA.clamp((-cam.yw - 60) / 420, 0, 1);
      // céu
      const g = ctx.createLinearGradient(0, 0, 0, Math.max(60, gTop));
      g.addColorStop(0, alt > 0 ? mixHex(def.sky[0], def.high, alt) : def.sky[0]);
      g.addColorStop(0.6, mixHex(def.sky[1], def.sky[0], alt * 0.6));
      g.addColorStop(1, def.sky[2]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (this.stars || alt > 0.4) {
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 60; i++) {
          const sx = ((i * 97.3 - cam.x * 0.02) % W + W) % W, sy = (i * 53.7) % (H * 0.7);
          ctx.globalAlpha = (this.stars ? 0.8 : (alt - 0.4)) * (0.5 + 0.5 * Math.sin(tick / 30 + i));
          ctx.fillRect(sx | 0, sy | 0, 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      if (def.aurora) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = ['rgba(60,255,160,0.08)', 'rgba(80,180,255,0.07)', 'rgba(180,90,255,0.06)'][i];
          for (let x = 0; x < W; x += 3) {
            const y = 40 + i * 14 + Math.sin(x / 40 + tick / 80 + i) * 12 - cam.yw * 0.03;
            ctx.fillRect(x, y, 3, 30 + Math.sin(x / 23 + i) * 10);
          }
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      if (this.sun) {
        const s = this.sun, sx = s.x * W - (cam.x - 800) * 0.02, sy = s.y + (gTop - 141) * 0.03;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6; const gl = KA.glow(s.c); ctx.drawImage(gl, sx - s.r * 4, sy - s.r * 4, s.r * 8, s.r * 8);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, 6.3); ctx.fill();
      }
      // camadas com paralaxe
      for (const L of this.layers) {
        const zl = 1 + (cam.zoom - 1) * L.p;
        const bottom = 141 + (gTop - 141) * L.p;
        const w = L.c.width * zl, h = L.c.height * zl;
        let ox = (-(cam.x - 800) * L.p * zl) % w; if (ox > 0) ox -= w;
        for (let x = ox - w; x < W; x += w) ctx.drawImage(L.c, Math.floor(x), Math.floor(bottom - h), Math.ceil(w) + 1, Math.ceil(h));
        if (L.fill && bottom < H) { ctx.fillStyle = L.fill; ctx.fillRect(0, Math.floor(bottom) - 1, W, H - bottom + 2); }
      }
      // chão
      const z = cam.zoom;
      ctx.drawImage(this.ground, Math.floor(cam.px(0)), Math.floor(gTop), Math.ceil(KA.WORLD.w * z), Math.ceil(260 * z));
      // névoa no horizonte
      const fog = ctx.createLinearGradient(0, gTop - 10 * z, 0, gTop + 14 * z);
      fog.addColorStop(0, 'rgba(255,255,255,0)'); fog.addColorStop(0.5, hexA(def.sky[2], 0.35)); fog.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fog; ctx.fillRect(0, gTop - 10 * z, W, 24 * z);
    }
    drawProp(ctx, cam, p) {
      const [sx, sy, sc] = cam.proj(p.x, 0, p.z);
      // sombra
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(sx, sy, p.w * 0.55 * sc, 2.5 * sc, 0, 0, 6.3); ctx.fill();
      ctx.drawImage(p.img, Math.round(sx - p.w * sc / 2), Math.round(sy - p.h * sc + 1), Math.round(p.w * sc), Math.round(p.h * sc));
    }
    drawAmbient(ctx) {
      for (const p of this.amb) {
        ctx.globalAlpha = Math.min(1, (p.life - p.t) / 40);
        ctx.fillStyle = p.c; ctx.fillRect(p.x | 0, p.y | 0, p.s, p.s);
      }
      ctx.globalAlpha = 1;
    }
  }
  function mixHex(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return 'rgb(' + (A[0] + (B[0] - A[0]) * t | 0) + ',' + (A[1] + (B[1] - A[1]) * t | 0) + ',' + (A[2] + (B[2] - A[2]) * t | 0) + ')';
  }
  function hexA(h, a) { const c = hexToRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  KA.hexA = hexA; KA.mixHex = mixHex;
  KA.Stage = Stage;
})();
