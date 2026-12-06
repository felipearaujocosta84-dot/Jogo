/* STREET CHAMPIONS — sistema de animação 2D.

   Como funciona:
   1) "Rig" por faixas (animação 2D articulada por deformação): a arte original de cada personagem é
      fatiada em faixas horizontais e dividida em lado da frente / lado de trás. Cada faixa recebe
      deslocamento, compressão ou estiramento conforme a pose (tronco inclina, braço da frente avança,
      perna da frente sobe e chuta, pernas alternam ao andar, corpo agacha, gira, cai...).
      A arte NÃO é redesenhada: as cores, roupas, proporções e traços são os da imagem enviada.
   2) Spritesheets reais (opcional): se um personagem tiver folhas de quadros cadastradas em
      `def.sprites` (ver README), elas substituem a deformação naquela animação específica.

   As imagens fornecidas são estáticas; portanto aqui NÃO existem quadros desenhados à mão.
   O movimento é gerado por deformação/transformação da própria arte, com transições suaves. */
'use strict';
(function (SC) {
  const TAU = Math.PI * 2;

  function tintCanvas(img, color, mode = 'source-in', alpha = 1) {
    const c = SC.makeCanvas(img.width, img.height), x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = mode; x.globalAlpha = alpha;
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  class Rig {
    constructor(def, img) {
      const r = def.rig;
      this.def = def; this.img = img;
      this.w = img.width; this.h = img.height;
      this.drawH = r.height; this.S = r.height / img.height;
      this.waist = r.waist * this.h;
      this.split = r.split * this.w;
      this.footX = r.footX * this.w;
      this.nat = r.nat;
      this.armY = r.armY; this.armW = r.armW || 0.18;
      this.N = 30;
      this.widthPx = this.w * this.S;
      this.layers = { img };
      this.sheets = {};
      this.portraits = {};
    }
    layer(name) {
      if (!this.layers[name]) {
        const d = this.def;
        if (name === 'white') this.layers.white = tintCanvas(this.img, '#ffffff');
        else if (name === 'red') this.layers.red = tintCanvas(this.img, '#ff2a2a');
        else if (name === 'energy') this.layers.energy = tintCanvas(this.img, d.colors.energy);
        else if (name === 'shadow') {
          const c = tintCanvas(this.img, 'rgba(38,0,64,0.78)', 'source-atop');
          const x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.25;
          x.fillStyle = '#ff2bd6'; x.fillRect(0, 0, c.width, c.height * 0.15);
          this.layers.shadow = c;
        } else if (name === 'stone') this.layers.stone = tintCanvas(this.img, 'rgba(120,120,130,0.85)', 'source-atop');
      }
      return this.layers[name];
    }

    // Retrato (cabeça/tronco) recortado da arte original, para HUD e menus
    portrait(size) {
      if (this.portraits[size]) return this.portraits[size];
      const p = this.def.rig.portrait; // {x, y, s} frações: centro e lado do quadrado
      const side = p.s * this.h;
      const c = SC.makeCanvas(size, size), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      const sx = p.x * this.w - side / 2, sy = p.y * this.h - side / 2;
      if (this.nat < 0) { x.translate(size, 0); x.scale(-1, 1); }
      x.drawImage(this.img, sx, sy, side, side, 0, 0, size, size);
      this.portraits[size] = c;
      return c;
    }

    // ---- desenho principal ----
    draw(ctx, x, y, facing, P, layerName = 'img', alpha = 1, sheetFrame = null) {
      const src = layerName === 'img' ? this.img : this.layer(layerName);
      ctx.save();
      ctx.globalAlpha = alpha * (P.alpha == null ? 1 : P.alpha);
      ctx.translate(x + P.ox * facing, y + P.oy);
      if (P.rot) {
        const py = P.pivot === 'center' ? -this.drawH * 0.5 * P.sy : 0;
        ctx.translate(0, py); ctx.rotate(P.rot * facing); ctx.translate(0, -py);
      }
      ctx.scale(facing * this.nat * P.sx * this.S, P.sy * this.S);
      if (sheetFrame) { this.drawSheet(ctx, sheetFrame); ctx.restore(); return; }
      this.drawStrips(ctx, src, P);
      ctx.restore();
    }

    drawStrips(ctx, src, P) {
      const w = this.w, h = this.h, W = this.waist, nat = this.nat, fx = this.footX, split = this.split;
      const N = this.N, sh = h / N;
      const cl = 1 - (P.crouch || 0) * 0.42;
      const legLen = h - W;
      const waistY = -legLen * cl;           // altura da cintura no destino
      const breath = P.breath || 0;
      const tanLean = Math.tan(P.lean || 0);
      const seam = 1.4 / this.S;             // sobreposição para evitar frestas
      const ov = w * 0.035;                  // sobreposição entre as pernas
      const armC = (P.armY != null ? P.armY : this.armY) * h, armW = this.armW * h;
      const frontMin = nat > 0 ? split : 0, frontMax = nat > 0 ? w : split;
      const backMin = nat > 0 ? 0 : split, backMax = nat > 0 ? split : w;
      const legY = (sy, lift) => waistY + (sy - W) * cl * (1 - lift * 0.45);
      const torsoY = (sy) => waistY - (W - sy) * (1 + breath);

      // pernas primeiro (atrás do tronco); perna de trás antes da da frente
      for (let pass = 0; pass < 2; pass++) {
        const front = pass === 1;
        const shear = front ? P.legF || 0 : P.legB || 0;
        const lift = front ? P.liftF || 0 : P.liftB || 0;
        let sx0 = front ? frontMin : backMin, sx1 = front ? frontMax : backMax;
        if (!front) { if (nat > 0) sx1 = Math.min(w, sx1 + ov); else sx0 = Math.max(0, sx0 - ov); }
        const sw = sx1 - sx0; if (sw <= 0) continue;
        for (let i = 0; i < N; i++) {
          const s0 = i * sh, s1 = s0 + sh;
          if (s1 <= W) continue;
          const a = Math.max(s0, W);
          const v = ((a + s1) * 0.5 - W) / legLen;
          const off = nat * shear * legLen * Math.pow(v, 1.25);
          const y0 = legY(a, lift), y1 = legY(s1, lift);
          ctx.drawImage(src, sx0, a, sw, s1 - a, sx0 - fx + off, y0, sw, y1 - y0 + seam);
        }
      }
      // tronco: lado de trás e lado da frente (com estiramento do braço)
      for (let i = 0; i < N; i++) {
        const s0 = i * sh; if (s0 >= W) break;
        const s1 = Math.min(W, s0 + sh), mid = (s0 + s1) * 0.5;
        const off = nat * tanLean * (W - mid);
        const y0 = torsoY(s0), y1 = torsoY(s1), dh = y1 - y0 + seam;
        const d = (mid - armC) / armW;
        const k = 1 + (P.arm || 0) * Math.exp(-d * d) * 1.2;
        // costas
        ctx.drawImage(src, backMin, s0, backMax - backMin, s1 - s0, backMin - fx + off, y0, backMax - backMin, dh);
        // frente
        const fw = frontMax - frontMin;
        if (nat > 0) ctx.drawImage(src, frontMin, s0, fw, s1 - s0, frontMin - fx + off, y0, fw * k, dh);
        else ctx.drawImage(src, frontMin, s0, fw, s1 - s0, frontMax - fw * k - fx + off, y0, fw * k, dh);
      }
    }

    drawSheet(ctx, fr) {
      // fr = {img, sx, sy, sw, sh}: quadro desenhado com a base centralizada nos pés
      const k = this.h / fr.sh;
      ctx.drawImage(fr.img, fr.sx, fr.sy, fr.sw, fr.sh, -this.footX, -this.h, fr.sw * k, this.h);
    }
  }

  // ---------- poses ----------
  const base = () => ({ ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, pivot: 'feet', lean: 0, arm: 0, armY: null,
    legF: 0, legB: 0, liftF: 0, liftB: 0, crouch: 0, breath: 0, alpha: 1 });
  const KEYS = ['ox', 'oy', 'sx', 'sy', 'rot', 'lean', 'arm', 'legF', 'legB', 'liftF', 'liftB', 'crouch', 'breath', 'alpha'];

  function attackPose(p, kind, c, f) {
    switch (kind) {
      case 'jab': p.arm = 0.5 * c; p.lean = 0.06 + 0.06 * c; p.ox = 10 * c; break;
      case 'straight': p.arm = 0.85 * c; p.lean = 0.2 * c; p.ox = 26 * c; p.legB = -0.12 * c; p.legF = 0.08 * c; break;
      case 'kickLow': p.legF = 0.6 * c; p.liftF = 0.35 * c; p.lean = -0.08 * c; break;
      case 'kickHigh': p.legF = 0.85 * c; p.liftF = 0.65 * c; p.lean = -0.24 * c; p.rot = -0.06 * c; p.legB = -0.1 * c; break;
      case 'cJab': p.crouch = 1; p.arm = 0.5 * c; p.lean = 0.12 + 0.06 * c; p.ox = 8 * c; break;
      case 'cKick': p.crouch = 1; p.legF = 0.85 * c; p.liftF = 0.05; p.lean = 0.14; break;
      case 'uppercut': p.crouch = 1 - c; p.arm = 0.45 * c; p.armY = 0.12; p.sy = 1 + 0.1 * c; p.oy = -18 * c; p.lean = 0.1 - 0.2 * c; break;
      case 'sweep': p.crouch = 1; p.legF = 1.15 * c; p.liftF = 0; p.lean = 0.28 * c; p.legB = -0.15 * c; break;
      case 'airPunch': p.arm = 0.7 * c; p.lean = 0.25 * c; p.liftF = 0.4; p.liftB = 0.45; break;
      case 'airKick': p.legF = 0.95 * c; p.liftF = 0.6 + 0.2 * c; p.liftB = 0.4; p.lean = -0.18 * c; break;
      case 'grab': p.arm = 0.6 * c; p.lean = 0.18 * c; p.ox = 14 * c; break;
      default: break;
    }
  }

  function specialPose(p, sp, f) {
    const t = f.stateTime, s = sp.startup, a = sp.active, r = sp.recovery;
    const c = SC.strikeCurve(t, s, a, r);
    switch (sp.anim) {
      case 'cast':
        if (t < s) { p.lean = -0.12 * (t / s); p.arm = -0.1; p.crouch = 0.15; }
        else { p.arm = 0.8 * c; p.lean = 0.22 * c; p.ox = 16 * c; }
        break;
      case 'summon': p.sy = 1 + 0.06 * c; p.arm = 0.25 * c; p.armY = 0.05; p.lean = -0.18 * c; p.oy = -10 * c; break;
      case 'beam': p.arm = 1.0 * c; p.lean = 0.25 * c; p.legB = -0.15 * c; p.ox = 8 * c; break;
      case 'dash': p.lean = 0.35; p.arm = 0.7 * c; p.legB = -0.3; p.legF = 0.2; p.sx = 1.06; break;
      case 'spinball': {
        const k = t < s ? t / s : t < s + a ? 1 : 1 - (t - s - a) / r;
        p.sx = p.sy = 1 - 0.32 * k; p.crouch = 0.6 * k; p.rot = (t * 0.55) * k; p.pivot = 'center'; p.oy = -20 * k; break;
      }
      case 'rising': p.rot = t >= s && t < s + a ? (t - s) * 0.5 : 0; p.pivot = 'center'; p.arm = 0.5 * c; p.armY = 0.08; p.sy = 1 + 0.08 * c; p.liftF = 0.4; p.liftB = 0.3; break;
      case 'missile': p.rot = 1.25 * c; p.pivot = 'center'; p.lean = 0.2 * c; p.sx = 1 + 0.06 * c; p.oy = -30 * c; p.liftB = 0.3 * c; break;
      case 'stomp':
        if (f.y < SC.GROUND - 2) { p.liftF = 0.6; p.liftB = 0.5; p.crouch = 0.2; p.rot = f.vy < 0 ? -0.1 : 0.15; }
        else { p.crouch = 0.6 * c; p.lean = 0.2 * c; p.arm = 0.4 * c; p.armY = 0.4; }
        break;
      case 'teleport': {
        const k = t < s ? t / s : t < s + a ? 1 : Math.max(0, 1 - (t - s - a) / 6);
        p.alpha = 1 - k; p.sx = 1 - 0.5 * k; p.sy = 1 + 0.25 * k;
        if (t >= s + a) { p.arm = 0.7 * (1 - Math.abs((t - s - a) / r - 0.4)); p.lean = 0.2; }
        break;
      }
      case 'claw': attackPose(p, 'straight', c, f); p.ox += 10 * c; break;
      case 'spin': p.rot = t * 0.7; p.pivot = 'center'; p.sx = 0.9 + 0.1 * Math.abs(Math.cos(t * 0.35)); break;
      default: attackPose(p, 'straight', c, f);
    }
  }

  // Pose-alvo por estado do lutador
  function targetPose(f) {
    const p = base();
    const t = f.animT, st = f.state;
    const breath = Math.sin(t * 0.075);
    switch (st) {
      case 'idle': case 'intro_idle':
        p.breath = 0.012 * breath; p.sx = 1 - 0.005 * breath; p.lean = 0.025 + 0.015 * Math.sin(t * 0.075 + 1);
        p.arm = 0.03 + 0.025 * Math.sin(t * 0.075 + 0.5); p.legF = 0.02 * breath; break;
      case 'walk': case 'run': {
        const run = st === 'run';
        const ph = f.walkPhase, amp = run ? 0.42 : 0.24, s = Math.sin(ph);
        p.legF = s * amp; p.legB = -s * amp; p.liftF = Math.max(0, s) * (run ? 0.45 : 0.25); p.liftB = Math.max(0, -s) * (run ? 0.45 : 0.25);
        p.oy = -Math.abs(Math.cos(ph)) * (run ? 10 : 5);
        p.lean = run ? 0.2 : 0.05 * f.walkDir; p.arm = run ? 0.1 + 0.1 * s : 0.03; p.breath = 0.006 * breath;
        break;
      }
      case 'crouch': p.crouch = 1; p.lean = 0.12; p.arm = 0.04 + 0.02 * breath; break;
      case 'jumpSquat': case 'land': p.crouch = 0.45; p.lean = 0.08; break;
      case 'jump': {
        const rising = f.vy < 0;
        p.liftF = rising ? 0.55 : 0.2; p.liftB = rising ? 0.4 : 0.1; p.legF = 0.15; p.legB = -0.1;
        if (f.flip) {
          const prog = SC.clamp(f.airT / f.airTotal, 0, 1);
          const k = SC.clamp((prog - 0.08) / 0.8, 0, 1);
          p.rot = SC.ease.inOut(k) * TAU * f.flip; p.pivot = 'center';
          p.sx = p.sy = 1 - 0.18 * Math.sin(k * Math.PI); p.crouch = 0.5 * Math.sin(k * Math.PI);
        }
        break;
      }
      case 'block': p.lean = -0.1; p.arm = 0.12; p.sx = 0.96; p.legB = -0.06; break;
      case 'crouchBlock': p.crouch = 1; p.lean = -0.02; p.arm = 0.12; p.sx = 0.96; break;
      case 'blockstun': p.lean = -0.16; p.arm = 0.12; p.sx = 0.95; p.ox = -6; if (f.crouching) p.crouch = 1; break;
      case 'attack': {
        const m = f.move;
        const c = SC.strikeCurve(f.stateTime, m.startup, m.active, m.recovery);
        if (f.y < SC.GROUND - 1) { p.liftF = 0.4; p.liftB = 0.4; }
        attackPose(p, m.anim, c, f); break;
      }
      case 'special': specialPose(p, f.move, f); break;
      case 'throw': {
        const k = f.stateTime / 40;
        p.lean = k < 0.5 ? -0.3 * (k / 0.5) : -0.3 + 0.7 * ((k - 0.5) / 0.5); p.arm = 0.6; p.armY = 0.15; break;
      }
      case 'grabbed': if (f.forcedPose) Object.assign(p, f.forcedPose); break;
      case 'hit': {
        const k = f.hitstunMax ? f.hitstun / f.hitstunMax : 0;
        const hv = f.hitHeavy ? 1.5 : 1;
        p.lean = -0.28 * k * hv; p.ox = -12 * k * hv; p.rot = -0.05 * k * hv; p.arm = -0.05;
        if (f.crouching) p.crouch = 1;
        break;
      }
      case 'airHit': {
        p.rot = -0.5 - f.airT * 0.06 * (f.spinHit ? 3 : 0.25); p.pivot = 'center'; p.liftF = 0.45; p.liftB = 0.2; p.lean = -0.25; break;
      }
      case 'knockdown': case 'defeat_ko': lying(p, f); break;
      case 'getup': {
        const k = SC.clamp(f.stateTime / 26, 0, 1);
        if (k < 0.5) lying(p, f, 1 - SC.ease.inOut(k * 2));
        else { p.crouch = 1 - SC.ease.outCubic((k - 0.5) * 2); p.lean = 0.25 * (1 - k); }
        break;
      }
      case 'dodge': {
        const k = f.stateTime / f.dodgeTotal;
        p.rot = -k * TAU * f.dodgeDir; p.pivot = 'center'; p.sx = p.sy = 1 - 0.3 * Math.sin(k * Math.PI);
        p.crouch = 0.6 * Math.sin(k * Math.PI); p.alpha = 0.75; break;
      }
      case 'backdash': p.lean = -0.18; p.liftF = 0.25; p.liftB = 0.25; break;
      case 'dizzy':
        p.lean = 0.16 * Math.sin(t * 0.09); p.rot = 0.05 * Math.sin(t * 0.09 + 1); p.crouch = 0.25 + 0.1 * Math.sin(t * 0.18);
        p.arm = -0.06; break;
      case 'defeat_kneel': p.crouch = 1; p.lean = 0.55; p.arm = -0.05; break;
      case 'victory': victoryPose(p, f); break;
      case 'intro': introPose(p, f); break;
      case 'finisherPose': if (f.forcedPose) Object.assign(p, f.forcedPose); break;
      default: break;
    }
    if (f.forcedPose && st !== 'grabbed' && st !== 'finisherPose') Object.assign(p, f.forcedPose);
    return p;
  }

  function lying(p, f, amt = 1) {
    p.rot = -Math.PI / 2 * amt; p.pivot = 'center';
    p.oy = (f.rig.drawH * 0.5 - f.rig.widthPx * 0.34) * amt;
    p.liftF = 0.2 * amt; p.crouch = 0.1 * amt;
  }

  function victoryPose(p, f) {
    const t = f.stateTime, style = f.def.victoryStyle;
    const s = Math.sin(t * 0.12);
    switch (style) {
      case 'flex': p.sx = 1 + 0.05 * Math.max(0, s); p.sy = 1 + 0.03 * Math.max(0, s); p.arm = 0.15 * Math.max(0, s); p.lean = -0.06; p.breath = 0.02 * Math.max(0, s); break;
      case 'float': p.oy = -24 - 14 * Math.sin(t * 0.05); p.sy = 1 + 0.03 * s; p.lean = -0.05; p.liftF = 0.3; p.liftB = 0.3; break;
      case 'spin': {
        const k = (t % 90) / 90; p.rot = k < 0.4 ? SC.ease.inOut(k / 0.4) * TAU : 0; p.pivot = 'center';
        p.oy = k < 0.4 ? -Math.sin(k / 0.4 * Math.PI) * 90 : 0; p.arm = 0.1; break;
      }
      case 'laugh': p.lean = 0.08 + 0.06 * Math.abs(Math.sin(t * 0.3)); p.oy = -Math.abs(Math.sin(t * 0.3)) * 6; p.arm = 0.2; break;
      case 'salute': p.arm = 0.25 + 0.1 * Math.max(0, s); p.armY = 0.1; p.lean = -0.05; p.sy = 1.02; break;
      default: p.oy = -Math.abs(Math.sin(t * 0.1)) * 30;
    }
  }

  function introPose(p, f) {
    const k = SC.clamp(f.stateTime / 50, 0, 1);
    switch (f.def.introStyle) {
      case 'drop': p.oy = -(1 - SC.ease.outCubic(Math.min(1, k * 1.6))) * 500; if (k > 0.6) p.crouch = 0.6 * (1 - (k - 0.6) / 0.4); break;
      case 'teleport': p.alpha = k; p.sx = 0.3 + 0.7 * SC.ease.outBack(k); break;
      case 'dash': p.ox = -(1 - SC.ease.outCubic(k)) * 600; p.lean = 0.3 * (1 - k); break;
      case 'rise': p.oy = (1 - SC.ease.outCubic(k)) * 60; p.sy = 0.4 + 0.6 * SC.ease.outBack(k); p.alpha = Math.min(1, k * 2); break;
      default: p.sx = p.sy = SC.ease.outBack(k);
    }
  }

  // suaviza a pose atual em direção à pose-alvo (transições entre animações)
  function blend(cur, tgt, rate) {
    for (const k of KEYS) cur[k] += (tgt[k] - cur[k]) * rate;
    // rotação de giros completos não deve "voltar" interpolando: usa o alvo direto
    if (Math.abs(tgt.rot - cur.rot) > 1.2) cur.rot = tgt.rot;
    cur.pivot = tgt.pivot; cur.armY = tgt.armY;
  }

  SC.Rig = Rig;
  SC.Anim = { base, targetPose, blend, KEYS,
    // animações que exigem resposta instantânea (golpes) usam taxa alta
    rateFor(st) { return ['attack', 'special', 'hit', 'airHit', 'throw', 'grabbed', 'dodge', 'knockdown', 'getup', 'intro', 'finisherPose', 'jump'].includes(st) ? 0.85 : 0.3; },
    // nomes das animações exigidas pelo projeto e o estado interno equivalente
    LIST: [
      ['idle', 'Parado (respirando)'], ['walk', 'Caminhada'], ['run', 'Corrida'], ['jump', 'Pulo'], ['fall', 'Queda'],
      ['crouch', 'Agachar'], ['block', 'Defesa'], ['punch', 'Soco'], ['kick', 'Chute'], ['heavy', 'Ataque forte'],
      ['special', 'Golpe especial'], ['hit', 'Reação a golpe'], ['knockback', 'Arremessado'], ['knockdown', 'Queda no chão'],
      ['getup', 'Levantar'], ['victory', 'Vitória'], ['defeat', 'Derrota'],
    ],
  };
})(window.SC);
