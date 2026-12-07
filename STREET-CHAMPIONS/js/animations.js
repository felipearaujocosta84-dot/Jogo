/* STREET CHAMPIONS — sistema de animação 2D por QUADROS DESENHADOS.

   Os personagens usam os quadros das folhas de poses enviadas (tools/source), separados por
   tools/build_sprites.py num atlas por personagem. Cada estado do lutador escolhe seus quadros
   (def.anims em js/fighters.js): parado, andar, correr, socos, chutes, defesa, pulo, golpes especiais...
   Golpes usam os quadros de preparação/impacto conforme o frame data (início, ativo, recuperação).

   Onde a folha NÃO traz um quadro próprio (ex.: reação a golpe ou queda de alguns lutadores), é usado o
   quadro mais próximo com deslocamento/rotação do corpo inteiro — isso não é um quadro novo inventado,
   e a lista dessas animações está no README para receber assets próprios depois.
   As poses abaixo (targetPose) controlam apenas a transformação do corpo inteiro (posição, giro, escala). */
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

  /* Rig por QUADROS: cada personagem tem um atlas (sprites.png) com os quadros desenhados recortados das
     folhas enviadas. A animação escolhe o quadro do estado atual (def.anims) e o desenha com os pés
     ancorados no chão; o corpo inteiro ainda pode deslocar/girar (impacto, quedas, giros, pulos). */
  class Rig {
    constructor(def, atlas) {
      this.def = def; this.img = atlas;
      this.data = SC.SPRITES[def.id];
      this.fx = SC.Loader.images['fx:' + def.id] || null;
      this.portraitImg = SC.Loader.images['portrait:' + def.id] || null;
      this.S = 1 / this.data.store;                       // px do atlas -> px da arena
      this.drawH = def.rig.height;
      if (SC.applyFrameSlots) SC.applyFrameSlots(def);   // quadros "<anim>@<n>" preenchem as vagas
      const idle = this.frame(this.anim('idle').f[0]);
      this.bodyW = idle.w * this.S * 0.42;                // largura do tronco aproximada (caixas de colisão)
      this.widthPx = idle.w * this.S;
      this.layers = {}; this.portraits = {};
    }
    frame(name) { return this.data.frames[name] || this.data.frames[Object.keys(this.data.frames)[0]]; }
    has(name) { return !!(this.def.anims && this.def.anims[name]); }
    anim(name) {
      const A = this.def.anims || {};
      return A[name] || (name[0] === 'c' && A[name.slice(1)]) || (name[0] === 'j' && A[name.slice(1)]) || A.idle;
    }
    layer(name) {
      if (!this.img) return null;
      if (!this.layers[name]) {
        const d = this.def, src = this.img;
        if (name === 'white') this.layers.white = tintCanvas(src, '#ffffff');
        else if (name === 'red') this.layers.red = tintCanvas(src, '#ff2a2a');
        else if (name === 'energy') this.layers.energy = tintCanvas(src, d.colors.energy);
        else if (name === 'stone') this.layers.stone = tintCanvas(src, 'rgba(120,120,130,0.85)', 'source-atop');
        else if (name === 'shadow') {
          const c = tintCanvas(src, 'rgba(38,0,64,0.78)', 'source-atop');
          const x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.22;
          x.fillStyle = '#ff2bd6'; x.fillRect(0, 0, c.width, c.height);
          this.layers.shadow = c;
        } else return src;
      }
      return this.layers[name];
    }
    portrait(size) {
      if (this.portraits[size]) return this.portraits[size];
      const c = SC.makeCanvas(size, size), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      if (this.portraitImg) x.drawImage(this.portraitImg, 0, 0, size, size);
      this.portraits[size] = c;
      return c;
    }

    // ---- escolha do quadro conforme o estado do lutador ----
    seq(an, t, s, a, r) {
      const F = an.f, n = F.length, h = an.hit != null ? an.hit : n - 1;
      if (t < s) return F[Math.min(h, Math.floor(t / Math.max(1, s) * (h + 1)))] || F[0];
      if (t < s + a) {
        if (an.rapid) return F[Math.floor((t - s) / 3) % n];
        return F[h];
      }
      const k = (t - s - a) / Math.max(1, r), after = F.slice(h + 1);
      if (after.length) return after[Math.min(after.length - 1, Math.floor(k * after.length))];
      return k < 0.55 || h === 0 ? F[h] : F[h - 1];
    }
    loop(an, t, fps) { return an.f[Math.floor(t * (an.fps || fps) / 60) % an.f.length]; }
    pick(f) {
      const st = f.state, A = (n) => this.anim(n);
      switch (st) {
        case 'idle': case 'intro_idle': return this.loop(A('idle'), f.animT, 3);
        case 'intro': return (this.has('intro') ? A('intro') : A('idle')).f[0];
        case 'cine': return f.cineFr && this.frame(f.cineFr) ? f.cineFr : A('idle').f[0];
        case 'walk': case 'run': {
          const an = st === 'run' && this.has('run') ? A('run') : A('walk'), n = an.f.length;
          const i = Math.floor(Math.abs(f.walkPhase) / (Math.PI * 2) * n * (n > 2 ? 1 : 2)) % n;
          return an.f[f.walkDir < 0 ? (n - 1 - i) : i];
        }
        case 'crouch': case 'crouchBlock': case 'jumpSquat': case 'land': return A('crouch').f[0];
        case 'jump': case 'dodge': case 'backdash': {
          if (st !== 'jump' && this.has('dodge')) return A('dodge').f[0];   // pose de esquiva desenhada
          const an = A('jump'); return f.vy < 0 || st !== 'jump' ? an.f[0] : an.f[an.f.length - 1]; }
        case 'airDash': return A('jump').f[0];
        case 'charge': return (this.has('charge') ? A('charge') : A('block')).f[0];
        case 'vanish': return A('idle').f[0];
        case 'super': {
          // quadro de impacto do golpe desenhado da vez (soco, chute, voadora...) — nada é esticado
          const an = this.has(f.rushAnim) ? A(f.rushAnim) : A('HP');
          return f.rushHold ? an.f[0] : an.f[an.hit != null ? an.hit : an.f.length - 1];
        }
        case 'block': return f.crouching ? A('crouch').f[0] : A('block').f[0];
        case 'blockstun': return f.crouching ? A('crouch').f[0] : (this.has('blockstun') ? A('blockstun') : A('block')).f[0];
        case 'attack': case 'special': {
          const m = f.move; if (!m) return A('idle').f[0];
          const key = m.special ? 'sp_' + m.key : m.grab ? 'grab' : m.name;
          const an = this.has(key) ? A(key) : m.special ? A('HP') : A(key);
          if (m.special && m.type === 'stomp') return f.grounded && f.stateTime > m.startup ? an.f[an.f.length - 1] : an.f[0];
          if (m.special && m.type === 'rising') return an.f[Math.min(an.f.length - 1, f.stateTime >= m.startup ? an.f.length - 1 : 0)];
          return this.seq(an, f.stateTime, m.startup, m.active, m.recovery);
        }
        case 'throw': { const an = A('grab'); return an.f[an.f.length - 1]; }
        case 'airHit': if (this.has('airHit')) return A('airHit').f[0];   // queda desenhada (pose no ar)
        // falls through
        case 'hit': case 'grabbed': case 'dizzy': return f.crouching && st === 'hit' ? A('crouch').f[0] : A('hit').f[0];
        case 'knockdown': case 'defeat_ko': return this.has('knockdown') ? A('knockdown').f[0] : A('hit').f[0];
        case 'getup': {
          if (!this.has('getup')) return A('crouch').f[0];
          const an = A('getup'); return an.f[Math.min(an.f.length - 1, Math.floor(f.stateTime / 26 * an.f.length))];
        }
        case 'victory': return this.loop(A('victory'), f.stateTime, 2);
        case 'defeat_kneel': return (this.has('defeat') ? A('defeat') : A('crouch')).f[0];
        case 'finisherPose': {
          const P = f.forcedPose || {};
          if (P.fr) return P.fr;
          if (P.crouch > 0.5) return A('crouch').f[0];
          if (P.arm > 0.5) { const an = A('HP'); return an.f[an.hit != null ? an.hit : an.f.length - 1]; }
          return A('idle').f[0];
        }
        default: return A('idle').f[0];
      }
    }

    rootMatrix(x, y, facing, P) {
      let m = M.tr(x + (P.ox || 0) * facing, y + (P.oy || 0));
      if (P.rot) {
        const py = P.pivot === 'center' ? -this.drawH * 0.5 * (P.sy || 1) : 0;
        m = M.mul(m, M.about(0, py, P.rot * facing));
      }
      return M.mul(m, M.sc(facing * (P.sx || 1) * this.S, (P.sy || 1) * this.S));
    }
    // ponta do golpe (punho/pé/lâmina) no mundo: pixel mais à frente do quadro de impacto
    tip(x, y, facing, P) {
      const fr = this.frame(P.fr);
      return M.apply(this.rootMatrix(x, y, facing, P), fr.tip[0], fr.tip[1]);
    }
    draw(ctx, x, y, facing, P, layerName = 'img', alpha = 1) {
      const a = alpha * (P.alpha == null ? 1 : P.alpha);
      if (a <= 0.01 || !this.img) return;
      const fr = this.frame(P.fr);
      const R = this.rootMatrix(x, y, facing, P);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.transform(R[0], R[1], R[2], R[3], R[4], R[5]);
      ctx.drawImage(layerName === 'img' ? this.img : this.layer(layerName), fr.x, fr.y, fr.w, fr.h, -fr.ax, -fr.h, fr.w, fr.h);
      ctx.restore();
    }
    // efeitos desenhados da folha do personagem (bola de fogo, gelo, dragão, rochas...)
    drawEffect(ctx, name, x, y, scale = 1, flip = 1, alpha = 1, rot = 0, anchor = 'center') {
      const e = this.data.effects && this.data.effects[name];
      if (!e || !this.fx) return false;
      const k = this.S * scale * (e.u || 1), w = e.w * k, h = e.h * k;   // u: efeito guardado menor e ampliado no desenho
      ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(flip, 1);
      ctx.drawImage(this.fx, e.x, e.y, e.w, e.h, -w / 2, anchor === 'bottom' ? -h : -h / 2, w, h);
      ctx.restore();
      return true;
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
    armY: null, legF: 0, legB: 0, liftF: 0, liftB: 0, crouch: 0, breath: 0, alpha: 1, ground: true, fr: null });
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
        p.alpha = 1 - k; p.oy = -18 * k;
        if (t >= s + a) { const cc = 1 - Math.abs((t - s - a) / r - 0.4); p.arm = cc; p.fa = 0.1; p.eF = cc; p.lean = 0.25; p.legF = 0.3; p.legB = -0.3; }
        break;
      }
      case 'claw': attackPose(p, 'straight', c, f, 1); p.ox += 10 * c; break;
      case 'spin': p.rot = t * 0.7; p.pivot = 'center'; p.arm = 1; p.fa = 0; p.pB = 1; p.ba = Math.PI; break;
      default: attackPose(p, 'straight', c, f, 1);
    }
  }

  /* Postura de cada estilo de luta (só movimento do corpo inteiro, sem esticar o desenho):
     bounce = saltita na ponta dos pés | heavy = respiração lenta e pesada, quase parado | calm = postura firme de espadachim
     ginga = balanço lateral da capoeira | normal = respiração e troca de peso */
  const STANCE = { kairo: 'bounce', vex: 'bounce', nayara: 'normal', rosa: 'normal', ragnar: 'heavy', golem: 'heavy', akuma: 'calm', caua: 'ginga' };
  function stanceMotion(p, f, t) {
    const st = STANCE[f.def.id] || 'normal';
    switch (st) {
      case 'bounce': { const b = Math.abs(Math.sin(t * 0.11)); p.oy = -b * 7; p.ox = Math.sin(t * 0.055) * 2.5; p.rot = Math.sin(t * 0.11) * 0.006; break; }
      case 'heavy': { const b = Math.sin(t * 0.045); p.oy = -1.8 * (0.5 + 0.5 * b); p.ox = Math.sin(t * 0.022) * 3; p.rot = Math.sin(t * 0.022) * 0.01; break; }
      case 'calm': { const b = Math.sin(t * 0.06); p.oy = -1.2 * (0.5 + 0.5 * b); p.rot = Math.sin(t * 0.03) * 0.005; break; }
      case 'ginga': { const g = Math.sin(t * 0.07); p.ox = g * 11; p.oy = -Math.abs(Math.cos(t * 0.07)) * 4; p.rot = g * 0.025; break; }
      default: { const b = Math.sin(t * 0.075); p.oy = -1.6 * (0.5 + 0.5 * b); p.ox = Math.sin(t * 0.035) * 3; p.rot = Math.sin(t * 0.035) * 0.008; }
    }
  }

  // Pose-alvo por estado do lutador
  function bodyPose(f) {
    const p = base();
    const t = f.animT, st = f.state;
    const br = Math.sin(t * 0.075);
    switch (st) {
      case 'idle': case 'intro_idle':
        guard(p); p.breath = 0.012 * br; p.lean = 0.05 + 0.02 * Math.sin(t * 0.075 + 1); stanceMotion(p, f, t);
        p.aF = 0.06 * Math.sin(t * 0.075 + 0.5); p.aB = 0.05 * br;
        p.legF = 0.2; p.legB = -0.2; p.crouch = 0.05 + 0.04 * (0.5 + 0.5 * br); break;
      case 'walk': case 'run': {
        const run = st === 'run';
        const ph = f.walkPhase, amp = run ? 0.62 : 0.36, s = Math.sin(ph), cph = Math.cos(ph);
        p.legF = 0.05 + s * amp; p.legB = -0.05 - s * amp;
        p.liftF = Math.max(0, cph) * (run ? 0.6 : 0.35); p.liftB = Math.max(0, -cph) * (run ? 0.6 : 0.35);
        if (run) { p.lean = 0.3; p.aF = -s * 0.7; p.aB = s * 0.7; p.arm = 0.2; p.fa = 0.4; }
        else { guard(p, 0.85); p.aF = -s * 0.18; p.aB = s * 0.18; p.lean = 0.04 + 0.04 * f.walkDir; }
        p.breath = 0.006 * br;
        const heavy = STANCE[f.def.id] === 'heavy', back = f.walkDir < 0 && !run;
        // andar para frente: corpo levemente à frente; para trás: recua com o peso atrás e passo mais curto; correr: inclina mais
        p.oy = -Math.abs(cph) * (run ? 7 : heavy ? 5 : 3) * (back ? 0.7 : 1);
        p.rot = run ? 0.05 : back ? -0.025 : 0.012;
        if (STANCE[f.def.id] === 'ginga' && !run) p.ox = Math.sin(ph * 0.5) * 6;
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
        // cambaleio depois de golpe forte: o corpo vai para trás, volta e procura o equilíbrio
        if (f.hitHeavy && k < 0.75) { const q = 1 - k / 0.75; p.ox += Math.sin(q * Math.PI * 2.2) * 9 * (1 - q); p.rot += Math.sin(q * Math.PI * 2.2) * 0.03 * (1 - q); }
        p.aF = -0.7 * e; p.aB = -0.5 * e; p.arm = 0.2; p.fa = -0.6; p.legF = 0.3 * e; p.legB = -0.15;
        if (f.crouching) p.crouch = 1;
        break;
      }
      case 'airHit':
        p.ground = false; p.rot = -0.5 - f.airT * 0.06 * (f.spinHit ? 3 : 0.25); p.pivot = 'center';
        p.legF = 0.6; p.liftF = 0.5; p.legB = -0.3; p.aF = 1.6; p.aB = 1.3; p.lean = -0.35; break;
      case 'knockdown': case 'defeat_ko': {
        lying(p, f);
        // quique ao bater no chão
        const bt = f.stateTime; if (bt < 24) p.oy -= Math.abs(Math.sin(bt / 24 * Math.PI * 2)) * 16 * (1 - bt / 24);
        break;
      }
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
      case 'airDash': p.ground = false; p.lean = 0.32; p.legF = 0.6; p.liftF = 0.8; p.legB = -0.3; p.liftB = 0.4; p.aF = -0.4; p.aB = -0.6; break;
      case 'charge': {
        // força para baixo, corpo tremendo com a energia
        guard(p, 0.6); p.crouch = 0.22; p.lean = -0.04; p.ox = Math.sin(t * 2.1) * 1.6; p.oy = Math.cos(t * 1.7) * 0.8;
        p.aF = -0.25; p.aB = -0.25; p.legF = 0.28; p.legB = -0.28; break;
      }
      case 'vanish': guard(p); break;
      case 'super': if (f.rushPose) attackPose(p, f.rushPose, f.rushHold ? 0.3 : 1, f, 0); else guard(p); if (f.y < SC.GROUND - 1) p.ground = false; break;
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
      case 'cine': p.breath = 0.01 * br; if (f.cinePose) Object.assign(p, f.cinePose); break;
      case 'finisherPose': if (f.forcedPose) Object.assign(p, f.forcedPose); break;
      default: break;
    }
    if (f.forcedPose && st !== 'grabbed' && st !== 'finisherPose') Object.assign(p, f.forcedPose);
    if (p.pivot === 'center' && Math.abs(p.rot) > 0.3) p.ground = false;
    return p;
  }

  // pose final: transformação do corpo inteiro + quadro desenhado escolhido para o estado
  const TILT = { hit: 0.3, blockstun: 0.2, dizzy: 0.5, grabbed: 0.3 };
  function targetPose(f) {
    const p = bodyPose(f), st = f.state;
    // os quadros já mostram braços/pernas: dos parâmetros de membros só aproveitamos a inclinação do corpo
    if (TILT[st]) p.rot += (p.lean || 0) * TILT[st];
    // respiração: o corpo sobe e desce um pouco (sem esticar o desenho)
    if (st === 'crouch' || st === 'cine') p.oy += -(p.breath || 0) * 90;
    const rig = f.rig;
    if (rig && rig.pick) {
      if (!p.fr) p.fr = rig.pick(f);
      // quadro de "caído no chão" desenhado: não precisa girar o corpo
      const lyingFrame = rig.has('knockdown') && rig.anim('knockdown').lying;
      if (lyingFrame && (st === 'knockdown' || st === 'defeat_ko')) { p.rot = 0; p.oy = 0; }
      if (lyingFrame && st === 'getup') { p.rot = 0; p.oy = 0; }
      // quadros desenhados de esquiva/queda já trazem o movimento: sem o giro genérico do corpo
      if (st === 'dodge' && rig.has('dodge')) p.rot = 0;
      if (st === 'airHit' && rig.has('airHit')) p.rot = f.spinHit ? p.rot + 0.5 : 0;
    }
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
      case 'teleport': p.alpha = k; p.oy = -(1 - SC.ease.outCubic(k)) * 30; guard(p, k); break;
      case 'dash': p.ox = -(1 - SC.ease.outCubic(k)) * 600; p.lean = 0.35 * (1 - k); p.legF = 0.5 * (1 - k); p.legB = -0.5 * (1 - k); guard(p, k); break;
      case 'rise': p.oy = (1 - SC.ease.outCubic(k)) * 60; p.alpha = Math.min(1, k * 2); p.arm = k; p.fa = -1.3; break;
      default: p.alpha = Math.min(1, k * 2); p.oy = (1 - SC.ease.outCubic(k)) * 30;
    }
  }

  // suaviza a pose atual em direção à pose-alvo (transições entre animações), independente da taxa de quadros:
  // a simulação roda em passo fixo de 1/60 s, então a mesma taxa produz a mesma curva em qualquer FPS de tela.
  function blend(cur, tgt, rate) {
    for (const k of KEYS) cur[k] += (tgt[k] - cur[k]) * rate;
    if (Math.abs(tgt.rot - cur.rot) > 1.2) cur.rot = tgt.rot;    // giros completos não "voltam" interpolando
    cur.pivot = tgt.pivot; cur.armY = tgt.armY; cur.ground = tgt.ground; cur.fr = tgt.fr;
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
      if (st === 'cine') return 0.5;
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
