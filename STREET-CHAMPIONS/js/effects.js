/* STREET CHAMPIONS — efeitos 2D: partículas (faíscas, fumaça, detritos, estrelas), ondas de choque,
   raios, explosões, textos de impacto, tremor de câmera e flashes. Usa pool para evitar coleta de lixo. */
'use strict';
(function (SC) {
  const TAU = Math.PI * 2;

  class Effects {
    constructor() {
      this.max = 420;
      this.pool = [];
      this.list = [];
      this.texts = [];
      this.bolts = [];
      this.shake = 0; this.shakeX = 0; this.shakeY = 0;
      this.flash = 0; this.flashColor = '#fff';
    }
    setQuality(q) { this.max = q === 'low' ? 160 : q === 'medium' ? 280 : 420; }
    clear() { this.pool.push(...this.list); this.list.length = 0; this.texts.length = 0; this.bolts.length = 0; this.shake = 0; this.flash = 0; }

    spawn(o) {
      if (this.list.length >= this.max) return null;
      const p = this.pool.pop() || {};
      p.type = o.type || 'spark'; p.x = o.x; p.y = o.y;
      p.vx = o.vx || 0; p.vy = o.vy || 0; p.g = o.g || 0; p.drag = o.drag == null ? 0.96 : o.drag;
      p.life = p.maxLife = o.life || 30; p.size = o.size || 4; p.grow = o.grow || 0;
      p.color = o.color || '#fff'; p.color2 = o.color2 || null; p.rot = o.rot || 0; p.vr = o.vr || 0;
      p.alpha = o.alpha == null ? 1 : o.alpha; p.additive = !!o.additive; p.width = o.width || 3;
      this.list.push(p); return p;
    }

    // ---------- geradores ----------
    hitSpark(x, y, dir, power = 1, color = '#ffe27a') {
      const n = Math.round(8 + power * 10);
      for (let i = 0; i < n; i++) {
        const a = (dir > 0 ? 0 : Math.PI) + SC.rand(-1.1, 1.1);
        const s = SC.rand(5, 14) * (0.7 + power * 0.4);
        this.spawn({ type: 'streak', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: SC.randi(8, 16), color, width: 2 + power * 1.5, drag: 0.86, additive: true });
      }
      this.spawn({ type: 'flash', x, y, life: 7, size: 30 + power * 30, color: '#fff', additive: true });
      this.spawn({ type: 'ring', x, y, life: 12, size: 10, grow: 5 + power * 3, color, width: 4 });
      if (power >= 1.4) this.spawn({ type: 'star', x, y, life: 10, size: 50 + power * 20, color: '#fff7c9', additive: true, rot: SC.rand(0, TAU) });
    }
    blockSpark(x, y, dir) {
      for (let i = 0; i < 8; i++) {
        const a = (dir > 0 ? Math.PI : 0) + SC.rand(-0.9, 0.9);
        this.spawn({ type: 'streak', x, y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, life: 10, color: '#8fd4ff', width: 2, drag: 0.85, additive: true });
      }
      this.spawn({ type: 'hex', x, y, life: 12, size: 46, color: '#7cc8ff', additive: true });
    }
    dust(x, y, n = 6, dir = 0) {
      for (let i = 0; i < n; i++) {
        this.spawn({ type: 'smoke', x: x + SC.rand(-20, 20), y: y - SC.rand(0, 8), vx: SC.rand(-2, 2) + dir * 2, vy: SC.rand(-1.6, -0.3),
          life: SC.randi(24, 40), size: SC.rand(10, 20), grow: 0.6, color: 'rgba(200,190,170,1)', alpha: 0.5, drag: 0.93 });
      }
    }
    smoke(x, y, n = 10, color = 'rgba(90,90,100,1)', size = 24) {
      for (let i = 0; i < n; i++) {
        this.spawn({ type: 'smoke', x: x + SC.rand(-30, 30), y: y + SC.rand(-30, 30), vx: SC.rand(-2.5, 2.5), vy: SC.rand(-3, -0.5),
          life: SC.randi(30, 55), size: SC.rand(size * 0.6, size * 1.2), grow: 0.8, color, alpha: 0.7, drag: 0.95 });
      }
    }
    explosion(x, y, scale = 1, color = '#ff9b2f') {
      this.spawn({ type: 'flash', x, y, life: 12, size: 140 * scale, color: '#fff', additive: true });
      this.spawn({ type: 'ring', x, y, life: 22, size: 20, grow: 12 * scale, color, width: 10 * scale });
      for (let i = 0; i < 22 * scale; i++) {
        const a = SC.rand(0, TAU), s = SC.rand(3, 13) * scale;
        this.spawn({ type: 'fire', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: SC.randi(18, 36), size: SC.rand(14, 30) * scale, grow: -0.3, color, additive: true, drag: 0.9 });
      }
      for (let i = 0; i < 12 * scale; i++) {
        const a = SC.rand(0, TAU), s = SC.rand(4, 12);
        this.spawn({ type: 'debris', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, g: 0.5, life: SC.randi(30, 50), size: SC.rand(3, 7), color: '#3b3029', vr: SC.rand(-0.4, 0.4), drag: 0.99 });
      }
      this.smoke(x, y, Math.round(8 * scale), 'rgba(70,60,60,1)', 30 * scale);
      this.addShake(14 * scale);
    }
    energyBurst(x, y, color, n = 18, speed = 8) {
      for (let i = 0; i < n; i++) {
        const a = SC.rand(0, TAU), s = SC.rand(speed * 0.4, speed);
        this.spawn({ type: 'orb', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: SC.randi(16, 30), size: SC.rand(3, 7), color, additive: true, drag: 0.9 });
      }
      this.spawn({ type: 'ring', x, y, life: 16, size: 8, grow: 7, color, width: 5 });
    }
    charge(x, y, color) {
      for (let i = 0; i < 3; i++) {
        const a = SC.rand(0, TAU), r = SC.rand(60, 110);
        this.spawn({ type: 'orb', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r / 14, vy: -Math.sin(a) * r / 14, life: 14, size: SC.rand(2, 5), color, additive: true, drag: 1 });
      }
    }
    trail(x, y, color, size = 10) {
      this.spawn({ type: 'orb', x: x + SC.rand(-6, 6), y: y + SC.rand(-6, 6), vx: SC.rand(-0.5, 0.5), vy: SC.rand(-0.5, 0.5), life: 16, size, grow: -0.4, color, additive: true, drag: 0.9 });
    }
    // rastro do golpe (arco de movimento entre a posição anterior e a atual do punho/pé)
    swipe(x1, y1, x2, y2, width = 18, color = '#fff') {
      const p = this.spawn({ type: 'swipe', x: x2, y: y2, life: 7, width, color, additive: true, drag: 1, alpha: 0.55 });
      if (p) { p.x2 = x1; p.y2 = y1; }
    }
    sparkles(x, y, color = '#fff6a8', n = 6, spread = 60) {
      for (let i = 0; i < n; i++) {
        this.spawn({ type: 'star', x: x + SC.rand(-spread, spread), y: y + SC.rand(-spread, spread), vx: 0, vy: SC.rand(-1.5, -0.3), life: SC.randi(18, 34), size: SC.rand(8, 16), color, additive: true, vr: 0.1 });
      }
    }
    shockwave(x, y, color = '#fff', size = 1) {
      this.spawn({ type: 'ellipseRing', x, y, life: 22, size: 20, grow: 14 * size, color, width: 6 });
      this.dust(x, y, 12);
    }
    // bolha de impacto: esfera branca translúcida que se expande no ponto do golpe forte
    bubble(x, y, size = 1) {
      this.spawn({ type: 'bubble', x, y, life: 13, size: 26 * size, grow: 5.5 * size, color: '#ffffff', alpha: 0.9 });
    }
    lightning(x1, y1, x2, y2, color = '#bfe6ff', life = 12, width = 5) {
      const pts = []; const segs = 12;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const j = i === 0 || i === segs ? 0 : SC.rand(-28, 28);
        pts.push([SC.lerp(x1, x2, t) + j, SC.lerp(y1, y2, t)]);
      }
      this.bolts.push({ pts, life, maxLife: life, color, width });
    }
    text(str, x, y, color = '#fff', size = 34, life = 50, vy = -1.2) {
      this.texts.push({ str, x, y, color, size, life, maxLife: life, vy });
    }
    addShake(v) { this.shake = Math.min(30, Math.max(this.shake, v)); }
    screenFlash(color = '#fff', v = 0.7) { this.flash = v; this.flashColor = color; }

    // ---------- atualização ----------
    update() {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i];
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.size = Math.max(0.1, p.size + p.grow);
        if (p.type === 'debris' && p.y > SC.GROUND) { p.y = SC.GROUND; p.vy *= -0.4; p.vx *= 0.7; }
        if (--p.life <= 0) { L[i] = L[L.length - 1]; L.pop(); this.pool.push(p); }
      }
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i]; t.y += t.vy; if (--t.life <= 0) this.texts.splice(i, 1);
      }
      for (let i = this.bolts.length - 1; i >= 0; i--) if (--this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      this.shake *= 0.86; if (this.shake < 0.3) this.shake = 0;
      this.shakeX = SC.rand(-1, 1) * this.shake; this.shakeY = SC.rand(-1, 1) * this.shake * 0.7;
      this.flash *= 0.85; if (this.flash < 0.02) this.flash = 0;
    }

    // desenha em coordenadas de mundo (a câmera já foi aplicada)
    draw(ctx) {
      const L = this.list;
      for (let pass = 0; pass < 2; pass++) {
        ctx.globalCompositeOperation = pass ? 'lighter' : 'source-over';
        for (let i = 0; i < L.length; i++) {
          const p = L[i]; if (p.additive !== !!pass) continue;
          const k = p.life / p.maxLife;
          ctx.globalAlpha = Math.max(0, p.alpha * (p.type === 'smoke' ? k * k : Math.min(1, k * 1.6)));
          switch (p.type) {
            case 'streak':
              ctx.strokeStyle = p.color; ctx.lineWidth = p.width * k + 0.5;
              ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); ctx.stroke(); break;
            case 'swipe':
              ctx.strokeStyle = p.color; ctx.lineCap = 'round'; ctx.lineWidth = p.width * k;
              ctx.beginPath(); ctx.moveTo(p.x2, p.y2); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.lineCap = 'butt'; break;
            case 'flash': {
              const r = p.size * (1.2 - k * 0.4);
              const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
              g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(255,255,255,0)');
              ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2); break;
            }
            case 'ring':
              ctx.strokeStyle = p.color; ctx.lineWidth = p.width * k + 0.5;
              ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.stroke(); break;
            case 'ellipseRing':
              ctx.strokeStyle = p.color; ctx.lineWidth = p.width * k + 0.5;
              ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.22, 0, 0, TAU); ctx.stroke(); break;
            case 'bubble': {
              const r = p.size;
              ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
              ctx.strokeStyle = p.color; ctx.lineWidth = 2 + 5 * k; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke();
              ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.45, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
              break;
            }
            case 'hex':
              ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.beginPath();
              for (let j = 0; j <= 6; j++) { const a = j / 6 * TAU + Math.PI / 6; const r = p.size * (1.1 - k * 0.1); ctx.lineTo(p.x + Math.cos(a) * r * 0.6, p.y + Math.sin(a) * r); }
              ctx.stroke(); break;
            case 'smoke': case 'orb': case 'fire':
              ctx.fillStyle = p.type === 'fire' ? (k > 0.6 ? '#fff3b0' : k > 0.3 ? p.color : '#a8321b') : p.color;
              ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); break;
            case 'debris':
              ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
              ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2); ctx.restore(); break;
            case 'star':
              drawStar(ctx, p.x, p.y, p.size * (0.5 + k * 0.5), p.rot, p.color); break;
            case 'leaf':
              ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
              ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, TAU); ctx.fill(); ctx.restore(); break;
            default: break;
          }
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const b of this.bolts) {
        const k = b.life / b.maxLife;
        for (let w = 0; w < 2; w++) {
          ctx.globalAlpha = k * (w ? 1 : 0.4);
          ctx.strokeStyle = w ? '#fff' : b.color; ctx.lineWidth = w ? b.width * 0.4 : b.width * 2.6;
          ctx.beginPath(); b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      for (const t of this.texts) {
        const k = t.life / t.maxLife;
        ctx.globalAlpha = Math.min(1, k * 2.5);
        const s = t.size * (k > 0.85 ? 1 + (k - 0.85) * 3 : 1);
        ctx.font = `900 ${s}px Impact, 'Arial Black', sans-serif`;
        ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#000';
        ctx.strokeText(t.str, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.str, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawStar(ctx, x, y, r, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, rr = i % 2 ? r * 0.18 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  SC.drawStar = drawStar;
  SC.Effects = Effects;
})(window.SC);

/* linhas de energia do super golpe: raios saindo do lutador sobre a arena escurecida */
(function (SC) {
  SC.drawSuperLines = (ctx, f, cam, frame, k) => {
    const cx = f.x, cy = f.y - f.H * 0.55, col = f.def.colors.energy, low = SC.Light && SC.Light.level() === 0;
    const N = low ? 22 : 44, seed = Math.floor(frame / 2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < N; i++) {
      const h = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453, r = h - Math.floor(h);
      const a = (i / N) * Math.PI * 2 + r * 0.25, r0 = 140 + r * 120, r1 = 1500, w = 0.012 + r * 0.02;
      ctx.globalAlpha = (0.12 + r * 0.22) * k;
      ctx.fillStyle = i % 3 ? col : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
      ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
      ctx.fill();
    }
    ctx.restore(); void cam;
  };
})(window.SC);
