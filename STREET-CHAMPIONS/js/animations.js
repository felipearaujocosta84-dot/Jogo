/* STREET CHAMPIONS — sistema de animação 2D.

   Como funciona:
   1) Rig ARTICULADO POR PARTES (sem deformação): a arte original de cada personagem foi recortada
      (tools/build_parts.py) em 5 peças — tronco+cabeça, braço da frente, braço de trás, perna da frente
      e perna de trás — e o tronco foi preenchido por baixo dos membros. Cada peça é desenhada inteira,
      sem esticar nem fatiar: apenas GIRA em torno da sua articulação (ombro / quadril), o tronco inclina
      em torno da bacia e o corpo todo se desloca. A pelve desce sozinha para manter o pé de apoio no chão.
      Cores, roupas, traços e proporções são os da imagem enviada.
   2) Spritesheets (prioridade quando existirem): se `def.sprites[anim]` estiver cadastrado (ver README),
      os quadros desenhados substituem o rig naquela animação.

   As imagens fornecidas são estáticas: aqui NÃO existem quadros desenhados à mão. O movimento vem da
   rotação/deslocamento das peças, interpolado suavemente entre poses-chave por estado. */
'use strict';
(function (SC) {
  const TAU = Math.PI * 2;
  const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  // ---------- matrizes 2D (a, b, c, d, e, f) — mesmas do canvas ----------
  const M = {
    id: () => [1, 0, 0, 1, 0, 0],
    mul: (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
    tr: (x, y) => [1, 0, 0, 1, x, y],
    rot: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; },
    sc: (x, y) => [x, 0, 0, y, 0, 0],
    about: (px, py, a) => M.mul(M.tr(px, py), M.mul(M.rot(a), M.tr(-px, -py))),
    apply: (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  };
  SC.Mat = M;

  function tintCanvas(img, color, mode = 'source-in', alpha = 1) {
    const c = SC.makeCanvas(img.width, img.height), x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = mode; x.globalAlpha = alpha;
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  const ORDER = ['armB', 'legB', 'legF', 'torso', 'armF'];

  class Rig {
    constructor(def, img) {
      const r = def.rig;
      this.def = def; this.img = img;
      this.data = SC.PARTS && SC.PARTS[def.id];
      this.nat = r.nat;
      this.w = img.width; this.h = img.height;
      this.drawH = r.height; this.S = r.height / img.height;
      this.parts = {};
      if (this.data) {
        for (const n of ORDER) {
          const im = SC.Loader.images[`part:${def.id}:${n}`];
          if (im) this.parts[n] = Object.assign({ img: im }, this.data.parts[n]);
        }
        if (Object.keys(this.parts).length < 5) this.parts = null;
      } else this.parts = null;
      const D = this.data || { footX: (r.nat < 0 ? 1 - r.footX : r.footX) * this.w, groundY: this.h, bodyW: r.bodyW / this.S };
      this.footX = D.footX; this.groundY = D.groundY;
      this.bodyW = D.bodyW * this.S;                     // largura do tronco na arena (px)
      this.widthPx = this.bodyW * 1.6;
      if (this.parts) {
        const P = this.parts;
        for (const k of ['armF', 'armB', 'legF', 'legB']) {
          const p = P[k];
          p.rest = Math.atan2(p.tip[1] - p.pivot[1], p.tip[0] - p.pivot[0]);
          p.len = Math.hypot(p.tip[0] - p.pivot[0], p.tip[1] - p.pivot[1]);
        }
        this.pelvis = [(P.legF.pivot[0] + P.legB.pivot[0]) / 2, (P.legF.pivot[1] + P.legB.pivot[1]) / 2];
        this.legLen = (P.legF.len + P.legB.len) / 2;
      }
      this.layers = { img: null };
      this.portraits = {};
      this.sheets = {};
    }
    // camadas coloridas (flash branco/vermelho, energia, sombra do chefe, pedra), por peça
    layer(name) {
      if (this.layers[name] !== undefined) return this.layers[name];
      const d = this.def;
      const make = (src) => {
        if (name === 'white') return tintCanvas(src, '#ffffff');
        if (name === 'red') return tintCanvas(src, '#ff2a2a');
        if (name === 'energy') return tintCanvas(src, d.colors.energy);
        if (name === 'stone') return tintCanvas(src, 'rgba(120,120,130,0.85)', 'source-atop');
        if (name === 'shadow') {
          const c = tintCanvas(src, 'rgba(38,0,64,0.78)', 'source-atop');
          const x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.22;
          x.fillStyle = '#ff2bd6'; x.fillRect(0, 0, c.width, c.height * 0.3);
          return c;
        }
        return src;
      };
      const L = { whole: make(this.img) };
      if (this.parts) for (const n of ORDER) L[n] = make(this.parts[n].img);
      this.layers[name] = L;
      return L;
    }

    // Retrato (cabeça/tronco) recortado da arte original, para HUD e menus
    portrait(size) {
      if (this.portraits[size]) return this.portraits[size];
      const p = this.def.rig.portrait;
      const side = p.s * this.h;
      const c = SC.makeCanvas(size, size), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      const sx = p.x * this.w - side / 2, sy = p.y * this.h - side / 2;
      if (this.nat < 0) { x.translate(size, 0); x.scale(-1, 1); }
      x.drawImage(this.img, sx, sy, side, side, 0, 0, size, size);
      this.portraits[size] = c;
      return c;
    }

    // ---- cinemática: matrizes de cada peça (espaço da arte, olhando para a direita) ----
    solve(P) {
      const parts = this.parts, out = {};
      const cr = P.crouch || 0;
      // pernas: giro no quadril (+ = pé vai para a frente) e "recolher" (sobe a peça para baixo do tronco)
      const legs = {};
      for (const k of ['legF', 'legB']) {
        const p = parts[k];
        const sw = (k === 'legF' ? (P.legF || 0) + cr * 0.62 : (P.legB || 0) - cr * 0.55);
        const lift = ((k === 'legF' ? P.liftF : P.liftB) || 0) + cr * 1.1;
        legs[k] = M.mul(M.tr(0, -lift * p.len * 0.2), M.about(p.pivot[0], p.pivot[1], -sw));
      }
      // pelve desce para que o pé mais baixo encoste no chão
      let drop = 0;
      if (P.ground !== false) {
        let low = -1e9;
        for (const k of ['legF', 'legB']) low = Math.max(low, M.apply(legs[k], parts[k].tip[0], parts[k].tip[1])[1]);
        drop = this.groundY - low;
      }
      const root = M.tr(0, drop);
      for (const k of ['legF', 'legB']) out[k] = M.mul(root, legs[k]);
      // tronco: inclina em torno da bacia; respiração = leve escala vertical a partir da bacia
      const pv = this.pelvis, lean = (P.lean || 0) + cr * 0.22;
      const torso = M.mul(root, M.mul(M.about(pv[0], pv[1], lean),
        M.mul(M.tr(pv[0], pv[1]), M.mul(M.sc(1, 1 + (P.breath || 0)), M.tr(-pv[0], -pv[1])))));
      out.torso = torso;
      // braços: presos ao tronco; giro adicional (+ = para a frente/cima) e "mirar" (peso 0..1 até o ângulo alvo)
      for (const k of ['armF', 'armB']) {
        const p = parts[k], front = k === 'armF';
        const add = (front ? P.aF : P.aB) || 0;
        const w = (front ? P.arm : P.pB) || 0;
        let aim = front ? P.fa : P.ba;
        if (front && P.armY != null && P.armY < 0.25) aim = -1.2;
        const th = w * wrap((aim || 0) - p.rest) - add;
        let m = M.about(p.pivot[0], p.pivot[1], th);
        const ext = front ? (P.eF || 0) : 0;
        if (ext) {
          const a = p.rest + th, d = ext * p.len * 0.42;
          m = M.mul(M.tr(Math.cos(a) * d, Math.sin(a) * d), m);
        }
        out[k] = M.mul(torso, m);
      }
      return out;
    }
    // matriz do personagem no mundo (posição, giro do corpo inteiro, escala, lado)
    rootMatrix(x, y, facing, P) {
      let m = M.tr(x + (P.ox || 0) * facing, y + (P.oy || 0));
      if (P.rot) {
        const py = P.pivot === 'center' ? -this.drawH * 0.5 * (P.sy || 1) : 0;
        m = M.mul(m, M.about(0, py, P.rot * facing));
      }
      m = M.mul(m, M.sc(facing * (P.sx || 1) * this.S, (P.sy || 1) * this.S));
      return M.mul(m, M.tr(-this.footX, -this.groundY));
    }
    // posição no mundo da ponta de um membro (punho / pé) — usada pelas caixas de acerto
    tip(x, y, facing, P, part) {
      if (!this.parts) return [x + facing * this.bodyW, y - this.drawH * 0.6];
      const m = M.mul(this.rootMatrix(x, y, facing, P), this.solve(P)[part]);
      const t = this.parts[part].tip;
      return M.apply(m, t[0], t[1]);
    }
    joint(x, y, facing, P, part) {
      if (!this.parts) return [x, y - this.drawH * 0.6];
      const m = M.mul(this.rootMatrix(x, y, facing, P), this.solve(P)[part]);
      const t = this.parts[part].pivot;
      return M.apply(m, t[0], t[1]);
    }

    // ---- desenho principal ----
    draw(ctx, x, y, facing, P, layerName = 'img', alpha = 1, sheetFrame = null) {
      const a = alpha * (P.alpha == null ? 1 : P.alpha);
      if (a <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = a;
      const R = this.rootMatrix(x, y, facing, P);
      ctx.transform(R[0], R[1], R[2], R[3], R[4], R[5]);
      if (sheetFrame) { this.drawSheet(ctx, sheetFrame); ctx.restore(); return; }
      const L = layerName === 'img' ? null : this.layer(layerName);
      if (!this.parts) {
        const src = L ? L.whole : this.img;
        if (this.nat < 0) { ctx.translate(this.w, 0); ctx.scale(-1, 1); }
        ctx.drawImage(src, 0, 0);
        ctx.restore(); return;
      }
      const S = this.solve(P);
      for (const n of ORDER) {
        const p = this.parts[n], m = S[n];
        ctx.save();
        ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
        ctx.drawImage(L ? L[n] : p.img, p.box[0], p.box[1]);
        ctx.restore();
      }
      ctx.restore();
    }

    drawSheet(ctx, fr) {
      // fr = {img, sx, sy, sw, sh, fx}: quadro desenhado com a base (pés) alinhada ao chão
      const k = this.groundY / fr.sh;
      ctx.drawImage(fr.img, fr.sx, fr.sy, fr.sw, fr.sh, this.footX - (fr.fx != null ? fr.fx : fr.sw / 2) * k, 0, fr.sw * k, this.groundY);
    }
    /* Spritesheets: def.sprites = { idle: { src, frames, fps, loop, fx }, walk: {...}, ... }
       Uma tira horizontal por animação, quadros de mesma largura, pés na base do quadro.
       Quando existir folha para a animação atual, ela é usada no lugar do rig articulado. */
    sheetFrame(anim, t) {
      const sp = this.def.sprites && this.def.sprites[anim];
      if (!sp) return null;
      const img = SC.Loader.images[`sheet:${this.def.id}:${anim}`];
      if (!img) return null;
      const n = sp.frames || 1, fw = img.width / n;
      let i = Math.floor(t * (sp.fps || 12) / 60);
      i = sp.loop === false ? Math.min(n - 1, i) : i % n;
      return { img, sx: i * fw, sy: 0, sw: fw, sh: img.height, fx: sp.fx };
    }
  }

  // ---------- poses ----------
  // Chaves (ângulos em radianos, lutador olhando para a direita):
  //  ox, oy, sx, sy, rot, pivot — corpo inteiro | lean — tronco (+ = para a frente) | breath — respiração
  //  arm/fa — braço da frente mira o ângulo fa (0 = reto à frente, negativo = para cima) com peso arm
  //  pB/ba — idem braço de trás | aF/aB — giro extra dos braços (+ = para a frente/cima) | eF — avanço do punho
  //  legF/legB — giro das pernas no quadril (+ = para a frente) | liftF/liftB — recolher perna | crouch — agachar
  //  ground — manter o pé de apoio no chão | alpha — transparência
  const base = () => ({ ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, pivot: 'feet', lean: 0, arm: 0, fa: 0, pB: 0, ba: 0, aF: 0, aB: 0, eF: 0,
    armY: null, legF: 0, legB: 0, liftF: 0, liftB: 0, crouch: 0, breath: 0, alpha: 1, ground: true });
  const KEYS = ['ox', 'oy', 'sx', 'sy', 'rot', 'lean', 'arm', 'fa', 'pB', 'ba', 'aF', 'aB', 'eF', 'legF', 'legB', 'liftF', 'liftB', 'crouch', 'breath', 'alpha'];

  // guarda de luta (braços levantados à frente do rosto)
  function guard(p, k = 1) { p.arm = 0.5 * k; p.fa = -0.55; p.pB = 0.4 * k; p.ba = -0.7; }
  const airLegs = (p, k = 1) => { p.legF = 0.55 * k; p.liftF = 0.9 * k; p.legB = -0.15 * k; p.liftB = 0.5 * k; p.ground = false; };

  /* Golpes: c = curva do golpe (0 → 1 no impacto → 0 na recuperação); w = preparação (antes do impacto) */
  function attackPose(p, kind, c, f, w) {
    const pre = w * (1 - c);          // puxa o membro para trás antes de soltar
    switch (kind) {
      case 'jab':
        guard(p, 1 - c); p.arm = 0.55 + 0.45 * c; p.fa = -0.75 + 0.7 * c; p.eF = c; p.lean = 0.06 + 0.14 * c; p.legF = 0.18; p.legB = -0.2; break;
      case 'straight':
        guard(p, 1 - c); p.arm = 0.4 + 0.6 * c; p.fa = -0.1 * c; p.aF = -0.6 * pre; p.eF = c; p.lean = -0.08 * pre + 0.3 * c;
        p.legF = 0.3 * c + 0.1; p.legB = -0.25 - 0.2 * c; p.pB = 0.5; p.ba = 0.6; break;
      case 'kickLow':
        guard(p, 0.8); p.legF = -0.2 * pre + 1.05 * c; p.liftF = 0.15 * c; p.legB = -0.1; p.lean = -0.18 * c; break;
      case 'kickHigh':
        guard(p, 0.7); p.legF = -0.3 * pre + 1.7 * c; p.liftF = 0.25 * (1 - c); p.legB = -0.12 * c; p.lean = -0.42 * c; p.rot = -0.08 * c;
        p.aB = -0.4 * c; break;
      case 'cJab':
        p.crouch = 1; guard(p, 1 - c); p.arm = 0.55 + 0.45 * c; p.fa = -0.2 + 0.25 * c; p.eF = c; p.lean = 0.1 * c; break;
      case 'cKick':
        p.crouch = 1; guard(p, 0.8); p.legF = 0.75 * c; p.liftF = -0.6 * c; p.legB = 0.1 * c; p.lean = -0.12 * c; break;
      case 'uppercut':
        p.crouch = 1 - c; p.arm = 0.3 + 0.7 * c; p.fa = -1.45 * c + 0.4 * (1 - c); p.eF = 0.6 * c; p.aF = -0.4 * pre;
        p.lean = 0.15 - 0.3 * c; p.oy = -16 * c; p.legB = -0.3 * c; p.pB = 0.4; p.ba = 0.3; break;
      case 'sweep':
        p.crouch = 1; p.legF = 0.95 * c; p.liftF = -0.9 * c; p.legB = 0.15 * c; p.lean = 0.35 * c; guard(p, 0.5); p.aB = -0.5 * c; break;
      case 'airPunch':
        airLegs(p); p.arm = 0.5 + 0.5 * c; p.fa = 0.55 * c - 0.4 * (1 - c); p.eF = c; p.lean = 0.25 * c; p.pB = 0.3; p.ba = -0.5; break;
      case 'airKick':
        airLegs(p, 1 - c); p.legF = 0.55 + 0.85 * c; p.liftF = 0.9 * (1 - c); p.legB = -0.35 * c; p.liftB = 0.6; p.lean = -0.3 * c;
        p.ground = false; guard(p, 0.7); break;
      case 'grab':
        p.arm = 0.6 + 0.4 * c; p.fa = 0.1; p.pB = 0.4 + 0.5 * c; p.ba = 0.15; p.eF = 0.7 * c; p.lean = 0.25 * c; p.legF = 0.25 * c; p.legB = -0.2; break;
      default: break;
    }
  }

  function specialPose(p, sp, f) {
    const t = f.stateTime, s = sp.startup, a = sp.active, r = sp.recovery;
    const c = SC.strikeCurve(t, s, a, r);
    const air = f.y < SC.GROUND - 2;
    switch (sp.anim) {
      case 'cast':
        if (t < s) { const k = t / s; p.lean = -0.15 * k; p.arm = 0.6; p.fa = 0.4; p.aF = -0.9 * k; p.pB = 0.6 * k; p.ba = 0.7; p.crouch = 0.25 * k; p.legB = -0.25; p.legF = 0.15; }
        else { p.arm = 0.6 + 0.4 * c; p.fa = 0; p.eF = c; p.pB = 0.7 * c; p.ba = 0.1; p.lean = 0.3 * c; p.legF = 0.35 * c; p.legB = -0.35; p.ox = 10 * c; }
        break;
      case 'summon': p.arm = 0.9 * c; p.fa = -1.4; p.pB = 0.9 * c; p.ba = -1.4; p.lean = -0.18 * c; p.oy = -10 * c; break;
      case 'beam': p.arm = 1; p.fa = 0; p.eF = c; p.pB = 1 * c; p.ba = 0.05; p.lean = 0.25 * c; p.legB = -0.4 * c; p.legF = 0.3 * c; break;
      case 'dash': p.lean = 0.45; p.arm = 0.5 + 0.5 * c; p.fa = 0; p.eF = c; p.legB = -0.7; p.legF = 0.45; p.liftF = 0.3; p.pB = 0.4; p.ba = 0.8; break;
      case 'spinball': {
        const k = t < s ? t / s : t < s + a ? 1 : 1 - (t - s - a) / r;
        p.crouch = k; p.liftF = k; p.liftB = k; p.legF = 0.6 * k; p.aF = 1.2 * k; p.aB = 1.2 * k;
        p.sx = p.sy = 1 - 0.28 * k; p.rot = (t * 0.55) * k; p.pivot = 'center'; p.oy = -20 * k; p.ground = k < 0.2; break;
      }
      case 'rising':
        p.rot = t >= s && t < s + a ? (t - s) * 0.5 : 0; p.pivot = 'center'; p.arm = 1 * c; p.fa = -1.45; p.eF = c;
        p.legF = 0.6; p.liftF = 0.7; p.legB = -0.3; p.liftB = 0.3; p.ground = t < s; break;
      case 'missile': p.rot = 1.25 * c; p.pivot = 'center'; p.lean = 0.2 * c; p.arm = c; p.fa = 0; p.pB = c; p.ba = 0.1; p.oy = -30 * c;
        p.legF = -0.2 * c; p.legB = -0.3 * c; p.ground = c < 0.2; break;
      case 'stomp':
        if (air) { p.ground = false; p.legF = 0.4; p.liftF = 0.8; p.legB = -0.1; p.liftB = 0.5; p.aF = 1.2; p.aB = 1.0; p.rot = f.vy < 0 ? -0.1 : 0.15; }
        else { p.crouch = 0.7 * c; p.lean = 0.3 * c; p.arm = 0.8 * c; p.fa = 1.2; p.pB = 0.8 * c; p.ba = 1.3; }
        break;
      case 'teleport': {
        const k = t < s ? t / s : t < s + a ? 1 : Math.max(0, 1 - (t - s - a) / 6);
        p.alpha = 1 - k; p.sx = 1 - 0.5 * k; p.sy = 1 + 0.25 * k;
        if (t >= s + a) { const cc = 1 - Math.abs((t - s - a) / r - 0.4); p.arm = cc; p.fa = 0.1; p.eF = cc; p.lean = 0.25; p.legF = 0.3; p.legB = -0.3; }
        break;
      }
      case 'claw': attackPose(p, 'straight', c, f, 1); p.ox += 10 * c; break;
      case 'spin': p.rot = t * 0.7; p.pivot = 'center'; p.arm = 1; p.fa = 0; p.pB = 1; p.ba = Math.PI; break;
      default: attackPose(p, 'straight', c, f, 1);
    }
  }

  // Pose-alvo por estado do lutador
  function targetPose(f) {
    const p = base();
    const t = f.animT, st = f.state;
    const br = Math.sin(t * 0.075);
    switch (st) {
      case 'idle': case 'intro_idle':
        guard(p); p.breath = 0.012 * br; p.lean = 0.05 + 0.02 * Math.sin(t * 0.075 + 1);
        p.aF = 0.06 * Math.sin(t * 0.075 + 0.5); p.aB = 0.05 * br;
        p.legF = 0.2; p.legB = -0.2; p.crouch = 0.05 + 0.04 * (0.5 + 0.5 * br); break;
      case 'walk': case 'run': {
        const run = st === 'run';
        const ph = f.walkPhase, amp = run ? 0.62 : 0.36, s = Math.sin(ph), cph = Math.cos(ph);
        p.legF = 0.05 + s * amp; p.legB = -0.05 - s * amp;
        p.liftF = Math.max(0, cph) * (run ? 0.6 : 0.35); p.liftB = Math.max(0, -cph) * (run ? 0.6 : 0.35);
        if (run) { p.lean = 0.3; p.aF = -s * 0.7; p.aB = s * 0.7; p.arm = 0.2; p.fa = 0.4; }
        else { guard(p, 0.85); p.aF = -s * 0.18; p.aB = s * 0.18; p.lean = 0.04 + 0.04 * f.walkDir; }
        p.breath = 0.006 * br; p.oy = -Math.abs(cph) * (run ? 6 : 3);
        break;
      }
      case 'crouch': p.crouch = 1; guard(p); p.fa = -0.4; p.aF = 0.03 * br; p.breath = 0.008 * br; break;
      case 'jumpSquat': case 'land': p.crouch = 0.55; guard(p, 0.8); p.aF = -0.3; p.aB = -0.3; break;
      case 'jump': {
        const rising = f.vy < 0;
        p.ground = false;
        if (rising) { p.legF = 0.7; p.liftF = 1; p.legB = -0.05; p.liftB = 0.6; p.aF = 0.6; p.aB = 0.5; }
        else { p.legF = 0.35; p.liftF = 0.3; p.legB = -0.25; p.liftB = 0.1; p.aF = 0.3; p.aB = 0.2; p.arm = 0.3; p.fa = -0.4; }
        if (f.flip) {
          const prog = SC.clamp(f.airT / f.airTotal, 0, 1);
          const k = SC.clamp((prog - 0.08) / 0.8, 0, 1), sn = Math.sin(k * Math.PI);
          p.rot = SC.ease.inOut(k) * TAU * f.flip; p.pivot = 'center';
          p.legF = 0.7 + 0.6 * sn; p.liftF = 1; p.legB = 0.5 * sn; p.liftB = 1; p.aF = 0.8 * sn; p.aB = 0.8 * sn;
        }
        break;
      }
      case 'block': guard(p); p.arm = 0.9; p.fa = -0.6; p.pB = 0.8; p.ba = -0.7; p.lean = -0.12; p.legB = -0.35; p.legF = 0.15; break;
      case 'crouchBlock': p.crouch = 1; p.arm = 0.9; p.fa = -0.55; p.pB = 0.8; p.ba = -0.65; p.lean = -0.25; break;
      case 'blockstun':
        p.arm = 0.9; p.fa = -0.6; p.pB = 0.8; p.ba = -0.7; p.lean = -0.25; p.ox = -5; p.legB = -0.4; p.legF = 0.2;
        if (f.crouching) { p.crouch = 1; p.lean = -0.3; }
        break;
      case 'attack': {
        const m = f.move;
        const c = SC.strikeCurve(f.stateTime, m.startup, m.active, m.recovery);
        const w = f.stateTime < m.startup ? Math.sin(Math.PI * f.stateTime / m.startup) : 0;
        attackPose(p, m.anim, c, f, w);
        if (f.y < SC.GROUND - 1) p.ground = false;
        break;
      }
      case 'special': specialPose(p, f.move, f); break;
      case 'throw': {
        const k = f.stateTime / 40;
        p.arm = 1; p.fa = k < 0.5 ? 0 : -1.3 * Math.min(1, (k - 0.5) * 3); p.pB = 1; p.ba = p.fa; p.eF = 0.4;
        p.lean = k < 0.5 ? -0.35 * (k / 0.5) : -0.35 + 0.8 * Math.min(1, (k - 0.5) / 0.4); p.legB = -0.4; p.legF = 0.3; break;
      }
      case 'grabbed': p.aF = 0.5; p.aB = 0.6; p.legF = 0.3; p.legB = -0.2; p.ground = false; if (f.forcedPose) Object.assign(p, f.forcedPose); break;
      case 'hit': {
        const k = f.hitstunMax ? f.hitstun / f.hitstunMax : 0;
        const hv = f.hitHeavy ? 1.4 : 1, e = Math.min(1, k * 1.6);
        p.lean = -0.38 * e * hv; p.ox = -10 * e * hv; p.rot = -0.05 * e * hv;
        p.aF = -0.7 * e; p.aB = -0.5 * e; p.arm = 0.2; p.fa = -0.6; p.legF = 0.3 * e; p.legB = -0.15;
        if (f.crouching) p.crouch = 1;
        break;
      }
      case 'airHit':
        p.ground = false; p.rot = -0.5 - f.airT * 0.06 * (f.spinHit ? 3 : 0.25); p.pivot = 'center';
        p.legF = 0.6; p.liftF = 0.5; p.legB = -0.3; p.aF = 1.6; p.aB = 1.3; p.lean = -0.35; break;
      case 'knockdown': case 'defeat_ko': lying(p, f); break;
      case 'getup': {
        const k = SC.clamp(f.stateTime / 26, 0, 1);
        if (k < 0.5) lying(p, f, 1 - SC.ease.inOut(k * 2));
        else { const q = SC.ease.outCubic((k - 0.5) * 2); p.crouch = 1 - q; p.lean = 0.3 * (1 - q); guard(p, q); }
        break;
      }
      case 'dodge': {
        const k = f.stateTime / f.dodgeTotal, sn = Math.sin(k * Math.PI);
        p.rot = -k * TAU * f.dodgeDir; p.pivot = 'center'; p.sx = p.sy = 1 - 0.22 * sn; p.ground = sn < 0.2;
        p.crouch = 0.8 * sn; p.liftF = sn; p.liftB = sn; p.aF = 1.2 * sn; p.aB = 1.2 * sn; p.alpha = 0.8; break;
      }
      case 'backdash': {
        const k = SC.clamp(f.stateTime / 16, 0, 1), sn = Math.sin(k * Math.PI);
        p.lean = -0.25; p.ground = false; p.oy = -sn * 26; p.legF = 0.5 * sn; p.liftF = 0.6 * sn; p.legB = 0.2 * sn; p.liftB = 0.4 * sn;
        guard(p, 0.7); break;
      }
      case 'dizzy':
        p.lean = 0.16 * Math.sin(t * 0.09); p.rot = 0.05 * Math.sin(t * 0.09 + 1); p.crouch = 0.3 + 0.15 * Math.sin(t * 0.18);
        p.aF = -0.3 + 0.2 * Math.sin(t * 0.12); p.aB = -0.2 + 0.2 * Math.cos(t * 0.11); break;
      case 'defeat_kneel': p.crouch = 1; p.lean = 0.6; p.aF = -0.35; p.aB = -0.3; break;
      case 'victory': victoryPose(p, f); break;
      case 'intro': introPose(p, f); break;
      case 'finisherPose': if (f.forcedPose) Object.assign(p, f.forcedPose); break;
      default: break;
    }
    if (f.forcedPose && st !== 'grabbed' && st !== 'finisherPose') Object.assign(p, f.forcedPose);
    if (p.pivot === 'center' && Math.abs(p.rot) > 0.3) p.ground = false;
    return p;
  }

  function lying(p, f, amt = 1) {
    p.rot = -Math.PI / 2 * amt; p.pivot = 'center'; p.ground = amt < 0.3;
    p.oy = (f.rig.drawH * 0.5 - f.rig.bodyW * 0.55) * amt;
    p.legF = 0.25 * amt; p.legB = -0.1 * amt; p.aF = 1.4 * amt; p.aB = 1.1 * amt;
  }

  function victoryPose(p, f) {
    const t = f.stateTime, style = f.def.victoryStyle;
    const s = Math.sin(t * 0.12), up = Math.max(0, s);
    switch (style) {
      case 'flex': p.arm = 1; p.fa = -1.35 - 0.2 * up; p.pB = 1; p.ba = -1.6 + 0.2 * up; p.breath = 0.02 * up; p.lean = -0.06; p.legF = 0.25; p.legB = -0.25; break;
      case 'float': p.ground = false; p.oy = -24 - 14 * Math.sin(t * 0.05); p.lean = -0.05; p.legF = 0.3; p.liftF = 0.5; p.liftB = 0.3;
        p.aF = 0.6 + 0.1 * s; p.aB = 0.5 - 0.1 * s; break;
      case 'spin': {
        const k = (t % 90) / 90; p.rot = k < 0.4 ? SC.ease.inOut(k / 0.4) * TAU : 0; p.pivot = 'center';
        p.oy = k < 0.4 ? -Math.sin(k / 0.4 * Math.PI) * 90 : 0; p.arm = 1; p.fa = -1.3; p.ground = k >= 0.4;
        if (k < 0.4) { p.liftF = 1; p.liftB = 1; p.legF = 0.5; }
        break;
      }
      case 'laugh': p.lean = 0.1 + 0.08 * Math.abs(Math.sin(t * 0.3)); p.oy = -Math.abs(Math.sin(t * 0.3)) * 5; p.aF = 0.3 + 0.2 * Math.abs(Math.sin(t * 0.3)); p.aB = 0.4; break;
      case 'salute': p.arm = 1; p.fa = -1.25; p.aF = 0.15 * up; p.lean = -0.05; p.legF = 0.15; p.legB = -0.15; break;
      default: p.oy = -Math.abs(Math.sin(t * 0.1)) * 30; p.arm = 1; p.fa = -1.4;
    }
  }

  function introPose(p, f) {
    const k = SC.clamp(f.stateTime / 50, 0, 1);
    switch (f.def.introStyle) {
      case 'drop': p.oy = -(1 - SC.ease.outCubic(Math.min(1, k * 1.6))) * 500; if (k > 0.6) p.crouch = 0.8 * (1 - (k - 0.6) / 0.4); else { p.liftF = 0.6; p.liftB = 0.4; p.aF = 1; p.aB = 0.8; } break;
      case 'teleport': p.alpha = k; p.sx = 0.3 + 0.7 * SC.ease.outBack(k); guard(p, k); break;
      case 'dash': p.ox = -(1 - SC.ease.outCubic(k)) * 600; p.lean = 0.35 * (1 - k); p.legF = 0.5 * (1 - k); p.legB = -0.5 * (1 - k); guard(p, k); break;
      case 'rise': p.oy = (1 - SC.ease.outCubic(k)) * 60; p.sy = 0.4 + 0.6 * SC.ease.outBack(k); p.alpha = Math.min(1, k * 2); p.arm = k; p.fa = -1.3; break;
      default: p.sx = p.sy = SC.ease.outBack(k);
    }
  }

  // suaviza a pose atual em direção à pose-alvo (transições entre animações), independente da taxa de quadros:
  // a simulação roda em passo fixo de 1/60 s, então a mesma taxa produz a mesma curva em qualquer FPS de tela.
  function blend(cur, tgt, rate) {
    for (const k of KEYS) cur[k] += (tgt[k] - cur[k]) * rate;
    if (Math.abs(tgt.rot - cur.rot) > 1.2) cur.rot = tgt.rot;    // giros completos não "voltam" interpolando
    cur.pivot = tgt.pivot; cur.armY = tgt.armY; cur.ground = tgt.ground;
  }

  // nome da animação (para spritesheets) a partir do estado
  function animName(f) {
    const st = f.state;
    if (st === 'attack' && f.move) return f.move.name;            // LP, HP, cLK, jHK...
    if (st === 'special' && f.move) return 'sp_' + f.move.key;
    if (st === 'jump') return f.vy < 0 ? 'jump' : 'fall';
    if (st === 'airHit') return 'knockback';
    if (st === 'defeat_ko' || st === 'defeat_kneel') return 'defeat';
    return st;
  }

  SC.Rig = Rig;
  SC.Anim = { base, targetPose, blend, KEYS, animName,
    // taxa de transição por estado: golpes reagem quase instantaneamente; locomoção mistura suave
    rateFor(st) {
      if (st === 'attack' || st === 'special' || st === 'hit' || st === 'blockstun') return 0.62;
      if (['airHit', 'throw', 'grabbed', 'dodge', 'knockdown', 'getup', 'intro', 'finisherPose', 'jump', 'backdash'].includes(st)) return 0.45;
      return 0.28;
    },
    LIST: [
      ['idle', 'Parado (guarda, respirando)'], ['walk', 'Caminhada (frente/trás)'], ['run', 'Corrida'], ['jump', 'Pulo'], ['fall', 'Queda'],
      ['land', 'Aterrissagem'], ['crouch', 'Agachar'], ['LP', 'Soco fraco'], ['HP', 'Soco forte'], ['LK', 'Chute fraco'], ['HK', 'Chute forte'],
      ['block', 'Defesa'], ['grab', 'Agarrão'], ['special', 'Golpe especial'], ['hit', 'Reação a golpe'], ['knockback', 'Arremessado'],
      ['knockdown', 'Queda no chão'], ['getup', 'Levantar'], ['victory', 'Vitória'], ['defeat', 'Derrota'],
    ],
  };
})(window.SC);
