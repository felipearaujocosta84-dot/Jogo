/* STREET CHAMPIONS — iluminação 2D e pós-processamento (sem alterar os desenhos originais).
   Tudo é feito com composição do canvas 2D (funciona no WebView do Android sem WebGL):
   - luz principal de cada arena (direção, cor, intensidade) + luz ambiente;
   - sombra projetada: a silhueta do próprio quadro desenhado, achatada e inclinada no chão, para o lado oposto da luz;
   - luz no corpo/roupa: degradê aplicado só por cima dos pixels do personagem (source-atop), lado iluminado e lado
     em sombra; contorno de luz (rim light) na borda virada para a luz;
   - luzes dinâmicas: projéteis, explosões, fogo e especiais iluminam o chão e os lutadores próximos;
   - escurecimento da arena durante especiais, desfoque de movimento nos golpes rápidos, "soco" de câmera nos impactos,
     color grading cinematográfico por arena e vinheta.
   Níveis: SC.Light.level() → 2 (completo), 1 (reduzido: sombra + contorno), 0 (mínimo: só a sombra oval). */
'use strict';
(function (SC) {
  // dir: lado de onde vem a luz principal (-1 esquerda, 1 direita); el: altura da luz (0 rasante .. 1 a pino)
  // rim: cor do contorno; key: cor da luz no corpo; shade: cor da sombra no corpo; grade: color grading (soft-light)
  const LIGHTS = {
    city: { dir: 1, el: 0.45, key: 'rgba(255,120,220,0.20)', rim: '#ff7ae0', rimA: 0.85, shade: 'rgba(20,10,60,0.22)', shadowA: 0.34,
      grade: 'rgba(120,40,170,0.20)', ambient: [255, 90, 200], back: '#5ad0ff', backA: 0.35 },
    temple: { dir: -1, el: 0.25, key: 'rgba(255,190,110,0.22)', rim: '#ffc46a', rimA: 0.9, shade: 'rgba(70,30,60,0.2)', shadowA: 0.4,
      grade: 'rgba(255,150,60,0.18)', ambient: [255, 170, 80] },
    castle: { dir: -1, el: 0.75, key: 'rgba(170,200,255,0.18)', rim: '#b9ccff', rimA: 0.75, shade: 'rgba(5,10,40,0.28)', shadowA: 0.32,
      grade: 'rgba(40,70,160,0.22)', ambient: [120, 150, 255], back: '#ffb04a', backA: 0.3 },
    forest: { dir: 1, el: 0.55, key: 'rgba(90,240,255,0.18)', rim: '#6af0ff', rimA: 0.8, shade: 'rgba(0,30,30,0.24)', shadowA: 0.3,
      grade: 'rgba(20,140,140,0.18)', ambient: [80, 220, 255], back: '#b48bff', backA: 0.3 },
    underground: { dir: 1, el: 0.2, key: 'rgba(255,110,40,0.24)', rim: '#ff8a3a', rimA: 0.95, shade: 'rgba(40,0,0,0.24)', shadowA: 0.42,
      grade: 'rgba(200,60,10,0.18)', ambient: [255, 90, 30], flicker: true },
  };
  const DEF = LIGHTS.city;

  const L = SC.Light = {
    LIGHTS, cap: 2,   // cap: limite rebaixado automaticamente se o celular não mantiver o FPS
    of(stage) { return (stage && LIGHTS[stage.id]) || DEF; },
    // nível efetivo: combina "Qualidade gráfica" (resolução/partículas) e "Efeitos gráficos" (iluminação)
    level() {
      const e = (SC.Save && SC.Save.settings.effects) || 'full';
      const q = SC.Game ? SC.Game.quality : 'high';
      let l = e === 'off' ? 0 : e === 'reduced' ? 1 : q === 'high' ? 2 : 1;
      if (q === 'low' && e !== 'full') l = 0;
      return Math.min(l, this.cap);
    },

    // canvases de trabalho reaproveitados (um por lutador desenhado no quadro)
    bufs: [], bi: 0,
    buf(w, h, rs = 1) {
      w = Math.ceil(w * rs); h = Math.ceil(h * rs);
      let c = this.bufs[this.bi++];
      if (!c) { c = SC.makeCanvas(w, h); this.bufs.push(c); }
      if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
      return c;
    },
    beginFrame() { this.bi = 0; },

    // ---------- sombra projetada ----------
    shadow(ctx, f, lt, lvl) {
      const r = f.rig, hgt = Math.max(0, SC.GROUND - f.y), k = Math.max(0, 1 - hgt / 420);
      const sw = r.widthPx * 0.42 * Math.max(0.4, 1 - hgt / 500);
      ctx.save();
      ctx.fillStyle = `rgba(0,0,0,${0.42 * (0.5 + 0.5 * k)})`;
      ctx.beginPath(); ctx.ellipse(f.x, SC.GROUND + 4, sw, sw * 0.16, 0, 0, Math.PI * 2); ctx.fill();   // contato com o chão
      ctx.restore();
      if (lvl < 1 || !r.img || k <= 0 || f.hidden) return;
      // silhueta do quadro achatada no chão, saindo para o lado oposto da luz (mais longa quanto mais baixa a luz)
      const P = f.pose, fr = r.frame(P.fr), pad = 2, rs = 0.5, c = this.buf(fr.w + pad * 2, fr.h + pad * 2, rs), x2 = c.getContext('2d');
      x2.setTransform(rs, 0, 0, rs, 0, 0); x2.globalAlpha = 1; x2.globalCompositeOperation = 'source-over';
      x2.clearRect(0, 0, fr.w + pad * 2, fr.h + pad * 2);
      x2.drawImage(r.img, fr.x, fr.y, fr.w, fr.h, pad, pad, fr.w, fr.h);
      x2.globalCompositeOperation = 'source-in'; x2.fillStyle = '#000'; x2.fillRect(0, 0, fr.w + pad * 2, fr.h + pad * 2);
      const shear = lt.dir * (1.15 - lt.el) * 1.1, squash = 0.16 + lt.el * 0.12;
      ctx.save();
      ctx.translate(f.x, SC.GROUND + 3);
      ctx.transform(1, 0, shear * squash, squash, 0, 0);
      ctx.translate(-f.x, -SC.GROUND);
      drawBuf(ctx, r, c, f.x, SC.GROUND - hgt * 0.15, f.facing, P, fr, pad, lt.shadowA * k * (lvl >= 2 ? 1 : 0.8), 'source-over', rs);
      ctx.restore();
    },

    // ---------- lutador iluminado (corpo + contorno de luz) ----------
    // substitui rig.draw(ctx, ..., 'img') para o corpo principal; dyn = luz dinâmica mais próxima {x, y, color, k}
    drawLit(ctx, rig, x, y, facing, P, lt, lvl, dyn, boost = 0) {
      if (lvl < 1 || !rig.img) { rig.draw(ctx, x, y, facing, P, 'img'); return; }
      const fr = rig.frame(P.fr), w = Math.ceil(fr.w), h = Math.ceil(fr.h), pad = 6;
      const ldir = lt.dir * facing;              // direção da luz no espaço do quadro (o quadro olha para a direita)
      if (lvl >= 2) {
        // corpo: luz do lado iluminado, sombra suave do outro lado (só sobre os pixels do desenho)
        const c = this.buf(w + pad * 2, h + pad * 2), x2 = c.getContext('2d');
        x2.setTransform(1, 0, 0, 1, 0, 0); x2.globalCompositeOperation = 'source-over'; x2.globalAlpha = 1;
        x2.clearRect(0, 0, w + pad * 2, h + pad * 2);
        x2.drawImage(rig.img, fr.x, fr.y, fr.w, fr.h, pad, pad, fr.w, fr.h);
        x2.globalCompositeOperation = 'source-atop';
        const g = x2.createLinearGradient(ldir > 0 ? pad + w : pad, 0, ldir > 0 ? pad : pad + w, 0);
        g.addColorStop(0, lt.key); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, lt.shade);
        x2.fillStyle = g; x2.fillRect(0, 0, w + pad * 2, h + pad * 2);
        const v = x2.createLinearGradient(0, pad, 0, pad + h);   // luz vem de cima: pés um pouco mais escuros
        v.addColorStop(0, 'rgba(255,255,255,0.05)'); v.addColorStop(1, 'rgba(0,0,0,0.12)');
        x2.fillStyle = v; x2.fillRect(0, 0, w + pad * 2, h + pad * 2);
        if (dyn && dyn.k > 0.02) {   // luz de um especial/projétil/fogo próximo
          const lx = (dyn.x - x) * facing / rig.S + fr.ax + pad, ly = (dyn.y - y) / rig.S + fr.h + pad;
          const rg = x2.createRadialGradient(lx, ly, 10, lx, ly, Math.max(w, h) * 0.9);
          rg.addColorStop(0, hexA(dyn.color, 0.45 * dyn.k)); rg.addColorStop(1, 'rgba(0,0,0,0)');
          x2.fillStyle = rg; x2.fillRect(0, 0, w + pad * 2, h + pad * 2);
        }
        drawBuf(ctx, rig, c, x, y, facing, P, fr, pad, 1, 'source-over');
      } else rig.draw(ctx, x, y, facing, P, 'img');
      // contorno de luz: pixels do corpo cujo vizinho na direção da luz é transparente
      const rs = 0.5, c = this.buf(w + pad * 2, h + pad * 2, rs), x2 = c.getContext('2d'), d = Math.max(3, 3.2 / rig.S);
      x2.setTransform(rs, 0, 0, rs, 0, 0); x2.globalCompositeOperation = 'source-over'; x2.globalAlpha = 1;
      x2.clearRect(0, 0, w + pad * 2, h + pad * 2);
      x2.drawImage(rig.img, fr.x, fr.y, fr.w, fr.h, pad, pad, fr.w, fr.h);
      x2.globalCompositeOperation = 'destination-out';
      x2.drawImage(rig.img, fr.x, fr.y, fr.w, fr.h, pad - ldir * d, pad + d * 0.6, fr.w, fr.h);
      x2.globalCompositeOperation = 'source-in';
      x2.fillStyle = lt.rim; x2.fillRect(0, 0, w + pad * 2, h + pad * 2);
      drawBuf(ctx, rig, c, x, y, facing, P, fr, pad, Math.min(1, lt.rimA * 0.75 + boost), 'lighter', rs);
      // contraluz (luz secundária do lado oposto, ex.: neon atrás)
      if (lt.back && lvl >= 2) {
        x2.globalCompositeOperation = 'source-over'; x2.clearRect(0, 0, w + pad * 2, h + pad * 2);
        x2.drawImage(rig.img, fr.x, fr.y, fr.w, fr.h, pad, pad, fr.w, fr.h);
        x2.globalCompositeOperation = 'destination-out';
        x2.drawImage(rig.img, fr.x, fr.y, fr.w, fr.h, pad + ldir * d * 0.8, pad, fr.w, fr.h);
        x2.globalCompositeOperation = 'source-in'; x2.fillStyle = lt.back; x2.fillRect(0, 0, w + pad * 2, h + pad * 2);
        drawBuf(ctx, rig, c, x, y, facing, P, fr, pad, lt.backA, 'lighter', rs);
      }
    },

    // ---------- luzes dinâmicas ----------
    collect(m) {
      const out = [];
      for (const p of m.projectiles || []) out.push({ x: p.x, y: p.y, color: p.color || '#ffffff', r: 260, k: 1 });
      for (const f of m.fighters) {
        if (f.state === 'special' && f.move) {
          const t = f.stateTime, s = f.move.startup, k = t < s ? t / s : Math.max(0, 1 - (t - s) / 30);
          if (k > 0) out.push({ x: f.x + f.facing * 40, y: f.y - f.H * 0.55, color: f.def.colors.energy, r: 300, k, owner: f });
        }
        if (f.auraT > 0 || f.boss) out.push({ x: f.x, y: f.y - f.H * 0.5, color: f.boss ? '#b04aff' : f.def.colors.energy, r: 220, k: 0.35, owner: f });
      }
      for (const e of m.spriteFx || []) if (e.life > 4) out.push({ x: e.x, y: e.y, color: (e.rig && e.rig.def.colors.energy) || '#ffb04a', r: 240, k: 0.55 });
      const fx = m.fx;
      if (fx && fx.list) for (const p of fx.list) if (p.type === 'flash' && p.life > 3) out.push({ x: p.x, y: p.y, color: '#ffe2a0', r: p.size * 2, k: 0.9 });
      return out.slice(0, 8);
    },
    nearest(f, lights) {
      let best = null;
      for (const l of lights) {
        if (l.owner === f) continue;
        const d = Math.hypot(l.x - f.x, l.y - (f.y - f.H * 0.5)), k = l.k * Math.max(0, 1 - d / (l.r * 1.6));
        if (k > (best ? best.k : 0)) best = { x: l.x, y: l.y, color: l.color, k };
      }
      return best;
    },
    // brilho no chão/cenário (coordenadas de mundo, depois dos lutadores)
    drawGlows(ctx, lights, lvl) {
      if (lvl < 1 || !lights.length) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        g.addColorStop(0, hexA(l.color, 0.16 * l.k)); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
        // reflexo no chão
        const gy = SC.GROUND + 6, gr = l.r * 0.9, gk = Math.max(0, 1 - Math.abs(gy - l.y) / 420);
        if (gk > 0) {
          ctx.save(); ctx.translate(l.x, gy); ctx.scale(1, 0.18);
          const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, gr); g2.addColorStop(0, hexA(l.color, 0.35 * l.k * gk)); g2.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g2; ctx.fillRect(-gr, -gr, gr * 2, gr * 2); ctx.restore();
        }
      }
      ctx.restore();
    },

    // ---------- pós-processamento (coordenadas de tela) ----------
    grade(ctx, stage, lvl, dim) {
      const lt = this.of(stage);
      if (dim > 0.01) { ctx.fillStyle = `rgba(0,0,0,${dim})`; ctx.fillRect(0, 0, SC.W, SC.H); }
      if (lvl < 2) return;
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = lt.grade; ctx.fillRect(0, 0, SC.W, SC.H);
      // leve contraste de cinema: topo e base um pouco mais escuros
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createLinearGradient(0, 0, 0, SC.H);
      g.addColorStop(0, 'rgba(0,0,0,0.18)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SC.W, SC.H);
      ctx.restore();
    },
  };

  // desenha um canvas de trabalho com a mesma transformação do quadro original
  function drawBuf(ctx, rig, c, x, y, facing, P, fr, pad, alpha, op, rs = 1) {
    const R = rig.rootMatrix(x, y, facing, P), a = alpha * (P.alpha == null ? 1 : P.alpha);
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = op;
    ctx.transform(R[0], R[1], R[2], R[3], R[4], R[5]);
    ctx.drawImage(c, 0, 0, (fr.w + pad * 2) * rs, (fr.h + pad * 2) * rs, -fr.ax - pad, -fr.h - pad, fr.w + pad * 2, fr.h + pad * 2);
    ctx.restore();
  }
  function hexA(col, a) {
    if (col[0] === '#') {
      const n = col.length === 4 ? col.slice(1).split('').map((c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
      return `rgba(${n[0]},${n[1]},${n[2]},${a.toFixed(3)})`;
    }
    return col;
  }
  SC.hexA = hexA;
})(window.SC);
