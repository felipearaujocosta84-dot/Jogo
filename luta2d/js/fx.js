/* Câmera dinâmica, projeção do mundo (x, altura y, profundidade z) e efeitos de partículas. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const W = KA.W || 480, H = 270;
  KA.W = W; KA.H = H;
  KA.WORLD = { w: 1600, zMin: -34, zMax: 34, ceil: 560, zk: 0.9 };

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  KA.clamp = clamp; KA.rnd = rnd;

  // ---------------- câmera ----------------
  const Cam = {
    x: 800, yw: -40, zoom: 1, tz: 1, shakeA: 0, sx: 0, sy: 0, focus: null,
    reset(x) { this.x = x; this.yw = -40; this.zoom = 1; this.shakeA = 0; this.focus = null; },
    shake(a) { this.shakeA = Math.max(this.shakeA, a); },
    yw_of(y, z) { return -y + z * KA.WORLD.zk; },
    update(fighters) {
      let tx, ty, tz;
      if (this.focus) {
        const f = this.focus;
        tx = f.x; ty = this.yw_of(f.y, f.z) - 26 * f.ch.scale; tz = this.focusZoom || 2.1;
      } else {
        const a = fighters[0], b = fighters[1];
        const top = (f) => this.yw_of(f.y, f.z) - 24 - (f.ballR > 0 ? 40 + f.ballR * 2 : 0);
        const ya = this.yw_of(a.y, a.z) - 24, yb = this.yw_of(b.y, b.z) - 24;
        const y0 = Math.min(top(a), top(b)), y1 = Math.max(ya, yb);
        tx = (a.x + b.x) / 2; ty = (y0 + y1) / 2;
        const dx = Math.abs(a.x - b.x) + 110, dy = (y1 - y0) + 110;
        tz = clamp(Math.min(W * 0.92 / dx, H * 0.85 / dy), 0.5, 1.55);
        ty = Math.min(ty, 2 - (H * 0.18) / tz);     // não mostrar demais o "subsolo"
      }
      const k = this.focus ? 0.18 : 0.09;
      this.zoom += (tz - this.zoom) * (this.focus ? 0.15 : 0.05);
      this.x += (tx - this.x) * k;
      this.yw += (ty - this.yw) * k;
      const half = W / 2 / this.zoom;
      this.x = clamp(this.x, half, KA.WORLD.w - half);
      const maxY = 210 - H / 2 / this.zoom;        // limite inferior: borda do chão
      if (this.yw > maxY) this.yw = maxY;
      if (this.shakeA > 0.1) {
        this.sx = rnd(-1, 1) * this.shakeA; this.sy = rnd(-1, 1) * this.shakeA;
        this.shakeA *= 0.86;
      } else { this.sx = this.sy = 0; this.shakeA = 0; }
    },
    // mundo -> tela
    px(x) { return (x - this.x) * this.zoom + W / 2 + this.sx; },
    py(yw) { return (yw - this.yw) * this.zoom + H / 2 + this.sy; },
    proj(x, y, z) { return [this.px(x), this.py(-y + z * KA.WORLD.zk), this.zoom * (1 + z * 0.004)]; }
  };
  KA.Cam = Cam;

  // ---------------- brilhos pré-renderizados ----------------
  const glowCache = {};
  function glow(color) {
    if (glowCache[color]) return glowCache[color];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    glowCache[color] = c;
    return c;
  }
  KA.glow = glow;

  // ---------------- partículas ----------------
  const FX = {
    list: [], max: 700, flash: 0, flashColor: '#fff', dim: 0, dimT: 0,
    clear() { this.list.length = 0; this.flash = 0; this.dim = 0; },
    add(p) {
      if (this.list.length >= this.max) this.list.shift();
      p.t = 0; p.vx = p.vx || 0; p.vy = p.vy || 0; p.vz = p.vz || 0; p.z = p.z || 0;
      this.list.push(p); return p;
    },
    screenFlash(a, color) { this.flash = Math.max(this.flash, a); this.flashColor = color || '#fff'; },
    hit(x, y, z, power, color) {
      this.add({ k: 'star', x, y, z, life: 9 + power * 3, size: 8 + power * 6, color: color || '#fff' });
      this.add({ k: 'glow', x, y, z, life: 8 + power * 2, size: 18 + power * 14, color: color || '#ffe8a0' });
      for (let i = 0; i < 5 + power * 5; i++) {
        const a = rnd(0, Math.PI * 2), s = rnd(1.5, 3 + power * 2);
        this.add({ k: 'spark', x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(8, 16), color: color || '#fff6c0', size: 1 + (Math.random() < 0.3) });
      }
      if (power >= 2) this.add({ k: 'ring', x, y, z, life: 14, size: 10, grow: 3.2, color: '#ffffff' });
    },
    impact(x, y, z, size, color, core) { // impacto de raio: brilho e faíscas, sem bola opaca
      this.add({ k: 'glow', x, y, z, life: 12, size: size * 2.6, color });
      this.add({ k: 'glow', x, y, z, life: 8, size: size * 1.2, color: core || '#fff' });
      for (let i = 0; i < 8; i++) { const a = rnd(0, Math.PI * 2), s = rnd(1.5, 4); this.add({ k: 'spark', x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 1, life: rnd(10, 20), color: Math.random() < 0.5 ? color : (core || '#fff'), size: 2 }); }
      if (y < 20) this.dust(x, z, 3, 1.5);
    },
    explosion(x, y, z, size, color, core) {
      color = color || '#ffb040';
      this.add({ k: 'glow', x, y, z, life: 26 + size * 0.3, size: size * 3.2, color });
      this.add({ k: 'glow', x, y, z, life: 16, size: size * 1.8, color: core || '#ffffff' });
      this.add({ k: 'ring', x, y, z, life: 20, size: size * 0.4, grow: size * 0.12, color: core || '#fff' });
      this.add({ k: 'ball', x, y, z, life: 18 + size * 0.15, size: size * 0.9, color, core: core || '#fff6d0' });
      const n = Math.min(40, 10 + size * 0.6);
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2), s = rnd(1, 2 + size * 0.09);
        this.add({ k: 'spark', x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 1, life: rnd(12, 30), color: Math.random() < 0.5 ? color : (core || '#fff'), size: rnd(1, 3) | 0 });
      }
      if (y < 30) this.dust(x, z, Math.min(16, 4 + size * 0.2), size * 0.12);
    },
    dust(x, z, n, spread) {
      spread = spread || 1;
      for (let i = 0; i < n; i++) {
        const a = rnd(0, Math.PI * 2);
        this.add({ k: 'dust', x: x + rnd(-6, 6) * spread, y: rnd(0, 4), z: z + rnd(-3, 3), vx: Math.cos(a) * rnd(0.4, 1.6) * spread, vy: rnd(0.2, 1), life: rnd(20, 40), size: rnd(3, 7) * Math.min(2.5, spread * 0.6 + 0.6), color: '#c8b8a0' });
      }
    },
    debris(x, y, z, n, colors, force) {
      force = force || 1;
      for (let i = 0; i < n; i++) {
        this.add({ k: 'debris', x: x + rnd(-8, 8), y: y + rnd(0, 20), z: z + rnd(-4, 4), vx: rnd(-3, 3) * force, vy: rnd(2, 6) * force, vz: rnd(-0.6, 0.6), life: rnd(50, 90), size: rnd(2, 5) | 0, color: colors[(Math.random() * colors.length) | 0], rot: 0 });
      }
    },
    flame(x, y, z, color, color2, scale) {
      this.add({ k: 'flame', x: x + rnd(-9, 9) * scale, y: y + rnd(-2, 30) * scale, z: z + 0.5, vx: rnd(-0.3, 0.3), vy: rnd(1, 2.4), life: rnd(10, 20), size: rnd(2, 4) | 0, color: Math.random() < 0.6 ? color : color2 });
    },
    bolt(x, y, z, color, len) {
      this.add({ k: 'bolt', x, y, z, life: 5, size: len || 18, color, seed: Math.random() * 1000 });
    },
    ring(x, y, z, size, grow, color, life) { this.add({ k: 'ring', x, y, z, size, grow, color, life: life || 18 }); },
    after(img, x, y, z, flip, color, life) { this.add({ k: 'after', img, x, y, z, flip, color, life: life || 12 }); },
    line(x, y, z, vx, vy, color) { this.add({ k: 'line', x, y, z, vx, vy, life: 10, color }); },

    update() {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i];
        p.t++;
        p.x += p.vx; p.y += p.vy; p.z += p.vz;
        switch (p.k) {
          case 'spark': p.vy -= 0.12; p.vx *= 0.94; break;
          case 'dust': p.vx *= 0.93; p.vy *= 0.95; p.size += 0.12; break;
          case 'debris':
            p.vy -= 0.28;
            if (p.y < 0) { p.y = 0; p.vy *= -0.35; p.vx *= 0.6; if (Math.abs(p.vy) < 0.6) p.vy = 0; }
            break;
          case 'flame': p.vx *= 0.95; break;
          case 'ring': p.size += p.grow; p.grow *= 0.92; break;
        }
        if (p.t >= p.life) L.splice(i, 1);
      }
      if (this.flash > 0) this.flash = Math.max(0, this.flash - 0.08);
    },

    draw(ctx, cam, front) {
      const L = this.list;
      for (let i = 0; i < L.length; i++) {
        const p = L[i];
        const isBack = p.k === 'dust' || p.k === 'debris';
        if (isBack === front) continue;
        const [sx, sy, sc] = cam.proj(p.x, p.y, p.z);
        const a = 1 - p.t / p.life;
        switch (p.k) {
          case 'spark': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = p.color; ctx.globalAlpha = Math.min(1, a * 1.5);
            const s = Math.max(1, p.size * sc);
            ctx.fillRect(sx | 0, sy | 0, s, s);
            break;
          }
          case 'glow': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = a * 0.9;
            const s = p.size * sc * (0.6 + 0.4 * (1 - a));
            ctx.drawImage(glow(p.color), sx - s / 2, sy - s / 2, s, s);
            break;
          }
          case 'ball': {
            ctx.globalCompositeOperation = 'source-over';
            const s = p.size * sc * Math.min(1, p.t / 4 + 0.3);
            ctx.globalAlpha = a;
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(sx, sy, s * 0.5, 0, 6.29); ctx.fill();
            ctx.fillStyle = p.core; ctx.globalAlpha = a * a;
            ctx.beginPath(); ctx.arc(sx, sy, s * 0.36 * a, 0, 6.29); ctx.fill();
            break;
          }
          case 'star': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = p.color; ctx.globalAlpha = a; ctx.lineWidth = Math.max(1, 2 * sc * a);
            const s = p.size * sc * (0.4 + (1 - a) * 0.8);
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const an = k * Math.PI / 4 + p.life, r = k % 2 ? s * 0.5 : s;
              ctx.moveTo(sx + Math.cos(an) * r * 0.25, sy + Math.sin(an) * r * 0.25);
              ctx.lineTo(sx + Math.cos(an) * r, sy + Math.sin(an) * r);
            }
            ctx.stroke();
            break;
          }
          case 'ring': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = p.color; ctx.globalAlpha = a * 0.9; ctx.lineWidth = Math.max(1, 3 * a * sc);
            ctx.beginPath(); ctx.ellipse(sx, sy, p.size * sc, p.size * sc * 0.55, 0, 0, 6.29); ctx.stroke();
            break;
          }
          case 'dust': {
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = a * 0.55; ctx.fillStyle = p.color;
            const s = p.size * sc;
            ctx.fillRect((sx - s / 2) | 0, (sy - s / 2) | 0, s | 0 || 1, (s * 0.8) | 0 || 1);
            break;
          }
          case 'debris': {
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = Math.min(1, a * 3); ctx.fillStyle = p.color;
            const s = Math.max(1, p.size * sc);
            ctx.fillRect(sx | 0, (sy - s) | 0, s, s);
            break;
          }
          case 'flame': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = a; ctx.fillStyle = p.color;
            const s = Math.max(1, p.size * sc * (0.5 + a * 0.5));
            ctx.fillRect(sx | 0, sy | 0, s, s * 1.6);
            break;
          }
          case 'bolt': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = p.color; ctx.globalAlpha = a; ctx.lineWidth = Math.max(1, sc);
            ctx.beginPath(); ctx.moveTo(sx, sy);
            let bx = sx, by = sy, sd = p.seed;
            for (let k = 0; k < 5; k++) {
              sd = (sd * 9301 + 49297) % 233280;
              bx += ((sd / 233280) - 0.5) * p.size * sc * 0.8; by -= p.size * sc / 5;
              ctx.lineTo(bx, by);
            }
            ctx.stroke();
            break;
          }
          case 'after': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = a * 0.5;
            const S = KA.Sprites, w = S.SW * sc, h = S.SH * sc;
            ctx.save(); ctx.translate(sx, sy); if (p.flip) ctx.scale(-1, 1);
            ctx.drawImage(p.img, -S.OX * sc, -S.OY * sc, w, h);
            ctx.restore();
            break;
          }
          case 'slash': { // rastro de espada
            ctx.globalCompositeOperation = 'lighter';
            const r = p.size * sc, k = p.t / p.life;
            ctx.save(); ctx.translate(sx, sy); if (p.flip) ctx.scale(-1, 1);
            const a0 = p.up > 0 ? 1.2 : p.up < 0 ? -2.2 : -1.9, a1 = p.up > 0 ? -1.6 : p.up < 0 ? 1.0 : 1.1;
            const span = a0 + (a1 - a0) * Math.min(1, k * 2.5);
            for (let i = 0; i < 3; i++) {
              ctx.globalAlpha = a * (0.9 - i * 0.25); ctx.strokeStyle = i ? p.color : '#ffffff';
              ctx.lineWidth = Math.max(1, (p.heavy ? 5 : 3) * sc * (1 - i * 0.3) * a);
              ctx.beginPath(); ctx.arc(-r * 0.35, 0, r * (1 - i * 0.12), Math.min(a0, span), Math.max(a0, span)); ctx.stroke();
            }
            ctx.restore();
            break;
          }
          case 'line': {
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = p.color; ctx.globalAlpha = a; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - p.vx * 4 * sc, sy + p.vy * 4 * sc); ctx.stroke();
            break;
          }
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  };
  KA.FX = FX;
})();
