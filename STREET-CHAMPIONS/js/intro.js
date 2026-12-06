/* STREET CHAMPIONS — Apresentação cinematográfica antes da luta.
   Sequência: cenário → lutador 1 (entrada, close no rosto, detalhes, pose característica + nome) →
   lutador 2 (idem) → frente a frente → câmera volta à visão lateral → ROUND 1 / LUTEM! (fase 'intro' da partida).
   Cada lutador tem roteiro próprio em def.cine (js/fighters.js): quadros da folha para entrada, apresentação,
   movimento de personalidade, pose característica e preparo, além da fala e do tipo de efeito.
   A ordem dos planos, a direção dos movimentos de câmera, a inclinação e o estilo do "frente a frente"
   são sorteados a cada luta, então a mesma dupla não repete obrigatoriamente a mesma sequência. */
'use strict';
(function (SC) {
  const FONT = "Impact, 'Arial Black', sans-serif";
  const ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const lerp = (a, b, k) => a + (b - a) * k;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  let DUST = null;
  // posição dos olhos em cada retrato (fração de 256 px), para o quadro de anime
  const EYES = { kairo: [0.68, 0.46], nayara: [0.52, 0.49], ragnar: [0.47, 0.39], vex: [0.62, 0.32], akuma: [0.58, 0.47], golem: [0.48, 0.27], rosa: [0.33, 0.37], caua: [0.43, 0.36] };
  // linhas de foco/velocidade (triângulos finos saindo das bordas para o centro), sorteio estável por "seed"
  function speedLines(ctx, cx, cy, R, seed, color, n, inner, y0, y1) {
    ctx.save(); ctx.fillStyle = color;
    if (y0 != null) { ctx.beginPath(); ctx.rect(0, y0, SC.W, y1 - y0); ctx.clip(); }
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const h = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453, r = h - Math.floor(h);
      const a = (i / n) * Math.PI * 2 + r * 0.12, w = 0.004 + r * 0.012, ri = R * (inner + r * 0.25);
      ctx.moveTo(cx + Math.cos(a) * ri, cy + Math.sin(a) * ri);
      ctx.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); ctx.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R);
      ctx.closePath();
    }
    ctx.fill(); ctx.restore();
  }
  // retrato para o quadro de anime (tingido de sombra para o Rei Sombra e cópias)
  // retrato para o quadro de anime: piscando / olhos brilhando (tools/make_blink.py); tingido de sombra para o Rei Sombra e cópias
  function cutinPortrait(f, kind) {
    const base = SC.portraitVar(f.rig, kind, 256) || f.rig.portrait(256);
    if (!(f.boss || f.layer === 'shadow')) return base;
    const cache = f.rig._shadowPor = f.rig._shadowPor || {}, key = kind || 'open';
    if (cache[key]) return cache[key];
    const c = SC.makeCanvas(256, 256), x = c.getContext('2d'); x.drawImage(base, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(40,0,70,0.72)'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = 'rgba(255,40,210,0.18)'; x.fillRect(0, 0, 256, 256);
    return (cache[key] = c);
  }

  // efeitos de cada estilo (chamados pelo diretor nos momentos da apresentação)
  const FX = {
    shadow: {
      color: '#8b5cff',
      enter(f, m, t) {
        if (t % 2 === 0) m.fx.smoke(f.x - f.facing * 30, f.y - SC.rand(40, 260), 2, 'rgba(30,10,50,1)', 26);
      },
      beat(f, m, fr) {   // a cada soco: lufada de sombra no punho
        const tp = f.rig.tip(f.x, f.y, f.facing, f.pose);
        if (fr === 'jab1' || fr === 'kick') { m.fx.smoke(tp[0], tp[1], 5, 'rgba(40,10,70,1)', 22); m.fx.energyBurst(tp[0], tp[1], '#a27bff', 8, 5); SC.Audio.sfx('whoosh', { pitch: 1.3 }); }
      },
      ambient(f, m, t) { if (t % 5 === 0) m.fx.spawn({ type: 'smoke', x: f.x + SC.rand(-90, 90), y: f.y - SC.rand(0, 40), vy: -SC.rand(0.5, 1.6), life: 50, size: SC.rand(14, 26), grow: 0.25, color: 'rgba(25,8,45,1)', alpha: 0.6 }); },
      sig(f, m) { m.fx.shockwave(f.x, f.y - 160, '#8b5cff', 1.4); m.fx.smoke(f.x, f.y - 120, 18, 'rgba(25,8,45,1)', 40); SC.Audio.sfx('teleport'); },
    },
    snow: {
      color: '#9fe3ff',
      enter(f, m, t) {
        if (t % 3 === 0) m.fx.spawn({ type: 'orb', x: f.x + SC.rand(-160, 160), y: f.y - SC.rand(0, 380), vx: SC.rand(-1.5, 1.5), vy: SC.rand(-1, 1), life: 40, size: SC.rand(2, 5), color: '#eaf8ff', additive: true });
        if (t === 6) { m.fx.screenFlash('#dff6ff', 0.5); SC.Audio.sfx('twinkle', { pitch: 0.7 }); }
        if (t > 6 && t < 50 && t % 9 === 0) {   // cristais de gelo surgindo ao redor
          const side = (t / 9) % 2 ? 1 : -1, d = SC.rand(110, 190);
          SC.Combat.spriteFx(m, f, t % 18 ? 'spikes' : 'spikes2', f.x + side * d, f.y + 6, { life: 90, anchor: 'bottom', scale: SC.rand(0.45, 0.7), flip: side });
          SC.Audio.sfx('heavy', { pitch: 1.6 });
        }
      },
      beat(f, m, fr) { if (fr === 'cast') { const tp = f.rig.tip(f.x, f.y, f.facing, f.pose); SC.Combat.spriteFx(m, f, 'iceball', tp[0], tp[1], { life: 40, scale: 0.8 }); SC.Audio.sfx('twinkle', { pitch: 0.7 }); } },
      ambient(f, m, t) {
        // neve caindo no quadro da câmera
        if (t % 2 === 0) { const c = m.cam; m.fx.spawn({ type: 'orb', x: c.x + SC.rand(-1, 1) * SC.W / c.zoom * 0.6, y: c.y - SC.H / c.zoom * 0.55, vx: SC.rand(-0.6, 0.2), vy: SC.rand(1.2, 2.4), drag: 1, life: 160, size: SC.rand(1.5, 3.5), color: '#ffffff', alpha: 0.85 }); }
      },
      sig(f, m) { SC.Combat.spriteFx(m, f, 'spikes2', f.x - f.facing * 150, f.y + 6, { life: 70, anchor: 'bottom', scale: 0.7, flip: -f.facing }); SC.Combat.spriteFx(m, f, 'spikes2', f.x + f.facing * 160, f.y + 6, { life: 70, anchor: 'bottom', scale: 0.6 }); m.fx.shockwave(f.x, f.y, '#bfefff', 1.2); },
    },
    fire: {
      color: '#ff7a1a',
      enter(f, m, t) {
        if (t % 2 === 0) m.fx.spawn({ type: 'fire', x: f.x + SC.rand(-50, 50), y: f.y - SC.rand(0, 20), vx: SC.rand(-0.6, 0.6), vy: -SC.rand(2, 4.5), life: 34, size: SC.rand(7, 14), grow: -0.15, color: '#ff7a1a', additive: true });
      },
      beat(f, m, fr) {
        const tp = f.rig.tip(f.x, f.y, f.facing, f.pose);
        if (fr === 'f10') { m.fx.charge(tp[0], tp[1], '#ff9b2f'); SC.Audio.sfx('charge', { pitch: 0.8 }); }
        if (fr === 'f19') { SC.Combat.spriteFx(m, f, 'eruption', f.x + f.facing * 40, f.y + 8, { life: 46, anchor: 'bottom', scale: 0.8 }); m.fx.explosion(tp[0], tp[1], 0.9, '#ff7a1a'); m.fx.addShake(14); SC.Audio.sfx('explosion'); }
      },
      ambient(f, m, t) { if (t % 4 === 0) m.fx.spawn({ type: 'fire', x: f.x + SC.rand(-30, 30) + f.facing * 40, y: f.y - SC.rand(150, 210), vy: -SC.rand(1, 2), life: 22, size: SC.rand(4, 8), color: '#ff7a1a', additive: true }); },
      sig(f, m) { m.fx.explosion(f.x, f.y - 60, 1.3, '#ff6a00'); m.fx.addShake(16); SC.Audio.sfx('explosion'); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; m.fx.spawn({ type: 'fire', x: f.x + Math.cos(a) * 140, y: f.y - 10, vx: Math.cos(a) * 2, vy: -SC.rand(3, 6), life: 40, size: SC.rand(10, 18), grow: -0.2, color: '#ff7a1a', additive: true }); } },
    },
    storm: {
      color: '#c48bff',
      enter(f, m, t) {
        if (t === 4) { m.fx.lightning(f.x + SC.rand(-30, 30), f.y - 900, f.x, f.y, '#e3c4ff', 18, 10); m.fx.lightning(f.x, f.y - 900, f.x + SC.rand(-20, 20), f.y, '#ffffff', 14, 5); m.fx.screenFlash('#f1e2ff', 0.8); m.fx.addShake(14); SC.Audio.sfx('explosion', { pitch: 0.55 }); }
        if (t > 6 && t % 6 === 0) { const a = SC.rand(0, Math.PI * 2); m.fx.lightning(f.x + Math.cos(a) * 120, f.y - 150 + Math.sin(a) * 140, f.x + SC.rand(-30, 30), f.y - SC.rand(60, 260), '#c48bff', 8, 3); SC.Audio.sfx('zap', { pitch: SC.rand(0.9, 1.4) }); }
      },
      beat(f, m, fr) { if (fr === 'f52' || fr === 'f43') { const tp = f.rig.tip(f.x, f.y, f.facing, f.pose); m.fx.lightning(tp[0], tp[1], tp[0] + f.facing * 260, tp[1] + SC.rand(-60, 60), '#e3c4ff', 12, 6); SC.Audio.sfx('zap'); } },
      ambient(f, m, t) { if (t % 11 === 0) { const y = f.y - SC.rand(40, 300); m.fx.lightning(f.x - 70, y, f.x + 70, y + SC.rand(-40, 40), '#b77cff', 6, 2); } },
      sig(f, m) { m.fx.lightning(f.x, f.y - 700, f.x, f.y - 100, '#ffffff', 16, 8); m.fx.screenFlash('#efe0ff', 0.6); SC.Audio.sfx('explosion', { pitch: 0.55 }); },
    },
    jade: {
      color: '#3cff8a',
      enter(f, m, t) { if (t % 3 === 0) m.fx.spawn({ type: 'smoke', x: f.x + SC.rand(-120, 120), y: f.y - SC.rand(0, 30), vx: SC.rand(-0.4, 0.4), vy: -0.3, life: 60, size: SC.rand(18, 30), grow: 0.3, color: 'rgba(40,140,80,1)', alpha: 0.35 }); },
      beat(f, m, fr) {
        if (fr === 'a5') { m.fx.sparkles(f.x + f.facing * 20, f.y - 260, '#b8ffd0', 10, 50); SC.Audio.sfx('whoosh', { pitch: 0.7 }); }
        if (fr === 'a7' || fr === 'a6') { const tp = f.rig.tip(f.x, f.y, f.facing, f.pose); SC.Combat.spriteFx(m, f, 'slash', tp[0] - f.facing * 40, tp[1] - 30, { life: 26, scale: 0.75 }); SC.Audio.sfx('whooshHeavy'); m.fx.addShake(6); }
      },
      ambient(f, m, t) { if (t % 4 === 0) m.fx.spawn({ type: 'orb', x: f.x + SC.rand(-70, 70), y: f.y - SC.rand(0, 280), vy: -SC.rand(0.6, 1.4), life: 40, size: SC.rand(2, 4), color: '#7dffb2', additive: true }); },
      sig(f, m) { SC.Combat.spriteFx(m, f, 'spiral', f.x, f.y + 4, { life: 80, anchor: 'bottom', scale: 0.9 }); m.fx.energyBurst(f.x, f.y - 150, '#3cff8a', 20, 7); SC.Audio.sfx('energy'); },
    },
    quake: {
      color: '#ffae3a',
      enter() {},
      step(f, m) {   // cada passo do Golem: tremor, poeira e rachadura no chão
        m.fx.addShake(12); m.fx.dust(f.x + f.facing * 30, SC.GROUND, 10); SC.Audio.sfx('stomp', { pitch: 0.8 });
        SC.Combat.spriteFx(m, f, 'crack', f.x + f.facing * 20, SC.GROUND + 14, { life: 70, anchor: 'bottom', scale: 0.55 });
        for (let i = 0; i < 4; i++) m.fx.spawn({ type: 'debris', x: f.x + SC.rand(-60, 60), y: SC.GROUND - 4, vx: SC.rand(-3, 3), vy: -SC.rand(3, 7), g: 0.45, life: 40, size: SC.rand(3, 6), color: '#5c5048', rot: SC.rand(0, 3), vr: 0.2 });
      },
      beat(f, m, fr) {
        if (fr === 'g13') { SC.Combat.spriteFx(m, f, 'spikes', f.x + f.facing * 170, SC.GROUND + 8, { life: 60, anchor: 'bottom', scale: 0.8 }); m.fx.shockwave(f.x, SC.GROUND, '#ffae3a', 1.6); m.fx.addShake(22); SC.Audio.sfx('explosion', { pitch: 0.7 }); }
        if (fr === 'g4') SC.Audio.sfx('charge', { pitch: 0.5 });
      },
      ambient(f, m, t) { if (t % 6 === 0) m.fx.spawn({ type: 'fire', x: f.x + SC.rand(-80, 80), y: f.y - SC.rand(60, 300), vy: -SC.rand(0.5, 1.2), life: 26, size: SC.rand(2, 4), color: '#ffae3a', additive: true }); },
      sig(f, m) { m.fx.addShake(18); m.fx.shockwave(f.x, SC.GROUND, '#ffae3a', 2); SC.Audio.sfx('stomp'); },
    },
    ginga: {
      color: '#3ddc6a',
      enter(f, m, t) {
        if (t === 2) SC.Audio.sfx('berimbau');
        if (t % 9 === 0) { m.fx.dust(f.x, SC.GROUND, 3, -f.facing); SC.Audio.sfx('atabaque', { pitch: 1 + (t % 18 ? 0.25 : 0) }); }
        if (t % 4 === 0) m.fx.spawn({ type: 'leaf', x: f.x + SC.rand(-60, 60), y: f.y - SC.rand(40, 260), vx: SC.rand(-1, 1), vy: SC.rand(-0.5, 0.8), life: 70, size: 5, color: t % 8 ? '#3ddc6a' : '#ffd23a', vr: 0.1, drag: 0.99, alpha: 0.9 });
      },
      beat(f, m, fr) {
        const tp = f.rig.tip(f.x, f.y, f.facing, f.pose);
        if (fr === 'g1' || fr === 'g2') { SC.Audio.sfx('berimbau', { pitch: fr === 'g1' ? 1 : 1.12 }); m.fx.dust(f.x + f.facing * 20, SC.GROUND, 2); }
        if (fr === 'm3' || fr === 'm4') { m.fx.swipe(f.x - f.facing * 20, f.y - 260, tp[0], tp[1], 18, '#ffd23a'); SC.Audio.sfx('whooshHeavy'); if (fr === 'm4') m.fx.addShake(5); }
        if (fr === 'a3') { m.fx.shockwave(f.x, SC.GROUND, '#3ddc6a', 1.1); SC.Audio.sfx('atabaque', { pitch: 0.8 }); }
      },
      ambient(f, m, t) { if (t % 7 === 0) m.fx.spawn({ type: 'leaf', x: f.x + SC.rand(-160, 160), y: f.y - SC.rand(200, 420), vx: SC.rand(-0.6, 0.6), vy: SC.rand(0.6, 1.2), life: 120, size: 5, color: t % 14 ? '#3ddc6a' : '#ffd23a', vr: 0.06, drag: 1, alpha: 0.85 }); },
      sig(f, m) { m.fx.shockwave(f.x, SC.GROUND, '#ffd23a', 1.6); m.fx.sparkles(f.x, f.y - 200, '#ffd23a', 12, 110); SC.Audio.sfx('berimbau', { pitch: 0.9 }); SC.Audio.sfx('atabaque'); },
    },
    star: {
      color: '#ff4fc8',
      enter(f, m, t) {
        if (t < 30 && t % 2 === 0) m.fx.spawn({ type: 'streak', x: f.x - f.facing * SC.rand(20, 80), y: f.y - SC.rand(60, 300), vx: -f.facing * SC.rand(6, 10), life: 14, color: '#ff7ad6', width: 3 });
      },
      beat(f, m, fr) {
        const tp = f.rig.tip(f.x, f.y, f.facing, f.pose);
        if (fr === 'r14') { m.fx.charge(tp[0], tp[1], '#ffd34d'); SC.Audio.sfx('charge', { pitch: 1.1 }); }
        if (fr === 'r15') { SC.Combat.spriteFx(m, f, 'burst', tp[0] + f.facing * 20, tp[1], { life: 26, scale: 0.9 }); SC.Combat.spriteFx(m, f, 'burst2', f.x - f.facing * 70, tp[1] - 10, { life: 26, scale: 0.8, flip: -f.facing }); m.fx.addShake(10); SC.Audio.sfx('heavy'); }
        if (fr === 'r03') { m.fx.swipe(f.x, f.y - 120, tp[0], tp[1], 16, '#ff7ad6'); SC.Audio.sfx('whooshHeavy'); }
      },
      ambient(f, m, t) { if (t % 6 === 0) m.fx.spawn({ type: 'star', x: f.x + SC.rand(-110, 110), y: f.y - SC.rand(40, 320), vy: -SC.rand(0.3, 1), vr: 0.08, life: 36, size: SC.rand(5, 9), color: t % 12 ? '#ffd34d' : '#ff7ad6' }); },
      sig(f, m) { m.fx.sparkles(f.x, f.y - 300, '#ffd34d', 16, 120); m.fx.shockwave(f.x, f.y - 150, '#ff4fc8', 1.3); SC.Audio.sfx('twinkle'); },
    },
  };

  class Presentation {
    constructor(m, mode) {
      this.m = m; this.mode = mode;   // 'full' | 'short'
      this.i = 0; this.t = 0; this.total = 0; this.bars = 0; this.card = null; this.sub = null; this.vs = null; this.stageCard = null;
      const [a, b] = m.fighters;
      this.spots = [a.x, b.x];
      // todos começam fora de cena; cada um entra no seu plano
      for (const f of m.fighters) { f.offstage = true; f.cineT = 0; f.setState('cine'); f.cineFr = f.rig.anim('idle').f[0]; f.cinePose = {}; }
      this.tilt = (Math.random() < 0.5 ? -1 : 1) * SC.rand(0.012, 0.026);
      this.bd = null; this.cutin = null; this.impact = 0; this.dust = null;   // fundo de energia, quadro de anime, quadro de impacto, nuvem de poeira
      this.shots = this.plan();
      this.total = this.shots.reduce((s, x) => s + x.dur, 0);
    }

    // ---------- roteiro de planos (com sorteios) ----------
    plan() {
      const S = [], short = this.mode === 'short';
      if (!short) S.push({ kind: 'establish', dur: 84, dir: Math.random() < 0.5 ? 1 : -1 });
      const rd = () => (Math.random() < 0.5 ? 1 : -1);
      for (let w = 0; w < 2; w++) {
        if (short) { S.push({ kind: 'enter', who: w, dur: 66 }, { kind: 'cutin', who: w, dur: 44 }, { kind: 'sig', who: w, dur: 84 }); continue; }
        S.push({ kind: 'enter', who: w, dur: 76 },
          { kind: 'cutin', who: w, dur: 58 },                  // quadro de anime: rosto e olhos em tela cheia, linhas de velocidade
          { kind: 'face', who: w, dur: 56, dir: rd() },        // close no rosto com fundo de energia (fala exclusiva)
          { kind: 'detail', who: w, dur: 46, dir: rd() },      // mãos e postura
          { kind: 'act', who: w, dur: 66, dir: rd() },         // movimentos característicos com os efeitos do lutador
          { kind: 'power', who: w, dur: 84 },                  // carregamento: aura subindo, pedras flutuando, raios, explosão de luz
          { kind: 'sig', who: w, dur: 84, dir: rd() });        // pose característica + nome
      }
      if (!short) S.push({ kind: 'taunt', who: 0, dur: 82 }, { kind: 'taunt', who: 1, dur: 82 });   // troca de provocações
      S.push({ kind: 'faceoff', dur: short ? 60 : 92, style: pick(['wide', 'push', 'split']) });
      S.push({ kind: 'ready', dur: 30 });                      // os dois assumem a guarda
      S.push({ kind: 'return', dur: 40 });
      return S;
    }

    // altura desenhada do quadro atual (para enquadrar rosto/corpo)
    frameH(f, fr) { const d = f.rig.frame(fr || f.cineFr); return d ? d.h * f.rig.S : f.rig.drawH; }
    def(f) { return f.def.cine || {}; }
    style(f) { return FX[this.def(f).fx] || FX.shadow; }

    // ---------- atualização ----------
    update() {
      const m = this.m, s = this.shots[this.i];
      if (!s) return true;
      s.t = (s.t || 0) + 1;
      if (s.t === 1) this.begin(s);
      this.act(s);
      this.camera(s);
      for (const f of m.fighters) if (!f.offstage) f.animateOnly();
      SC.Combat.updateSpriteFx(m);
      if (this.card) this.card.t++;
      if (this.sub) this.sub.t++;
      if (this.stageCard) this.stageCard.t++;
      if (this.vs) this.vs.t++;
      for (const f of m.fighters) if (f.auraT > 0) f.auraT--;
      if (this.bd) { this.bd.t++; this.bd.a += (this.bd.aT - this.bd.a) * 0.14; if (this.bd.aT === 0 && this.bd.a < 0.02) this.bd = null; }
      if (this.cutin) { this.cutin.t++; if (this.cutin.t > this.cutin.dur) this.cutin = null; }
      if (this.impact > 0) this.impact--;
      if (this.dust) { this.dust.t++; if (this.dust.t > 40) this.dust = null; }
      this.bars = s.kind === 'return' ? 1 - ease(s.t / s.dur) : Math.min(1, this.bars + 0.06);
      if (s.t >= s.dur) { this.i++; if (this.i >= this.shots.length) return true; }
      return false;
    }

    begin(s) {
      const m = this.m, c = m.cam;
      s.from = { x: c.x, y: c.y, z: c.zoom, r: c.rot || 0 };
      if (s.kind === 'establish') {
        this.stageCard = { t: 0, text: m.stage.def ? m.stage.def.name : (SC.STAGES[m.cfg.stage] || {}).name || '' };
        SC.Audio.sfx('whoosh', { pitch: 0.6 });
      }
      if (s.who != null) {
        const f = m.fighters[s.who], C = this.def(f);
        if (s.kind === 'enter') { this.card = null; this.sub = null; this.startEnter(f, s); }
        if (s.kind === 'face') { this.setBeat(f, C.present || ['idle'], 4); this.say(f); this.backdrop('speed', f, 1); }
        if (s.kind === 'cutin') {
          this.setBeat(f, C.present || ['idle'], 4);
          this.cutin = { f, t: 0, dur: s.dur }; this.impact = 3;
          SC.Audio.sfx('whooshHeavy'); SC.Audio.sfx('ring', { pitch: 0.8 });
        }
        if (s.kind === 'power') {
          this.sub = null; f.auraT = s.dur + 30;
          this.setBeat(f, C.hands || C.present || ['idle'], 2);
          SC.Audio.sfx('charge', { pitch: 0.6 }); SC.Audio.sfx('wind');
        }
        if (s.kind !== 'face' && this.bd) this.bd.aT = 0;
        if (s.kind === 'detail') { this.setBeat(f, C.hands || C.present || ['idle'], 2.4); SC.Audio.sfx('grab', { pitch: 1.2 }); }
        if (s.kind === 'act') { this.sub = null; this.setBeat(f, (C.act && C.act.f) || ['idle'], (C.act && C.act.fps) || 6); }
        if (s.kind === 'taunt') {
          this.card = null;
          const o = m.fighters[1 - s.who];
          for (const g of m.fighters) { g.offstage = false; g.x = this.spots[g.side]; g.y = SC.GROUND; g.facing = g.side ? -1 : 1; }
          this.setBeat(f, C.present || ['idle'], 3); this.ready(o);
          this.say(f, this.taunt(f, o));
        }
        if (s.kind === 'sig') {
          this.setBeat(f, (C.sig && C.sig.f) || ['idle'], (C.sig && C.sig.fps) || 3);
          if (this.mode === 'short') this.say(f);
          this.card = { t: 0, f, side: s.who, dur: s.dur };
          this.style(f).sig(f, m);
          SC.Audio.voice('win', f.def.voicePitch);
        }
        if (s.kind !== 'enter' && s.kind !== 'cutin') this.cut();
      }
      if (s.kind === 'faceoff') {
        this.card = null; this.sub = null; if (this.bd) this.bd.aT = 0; this.impact = 2;
        for (const f of m.fighters) { f.offstage = false; f.x = this.spots[f.side]; f.y = SC.GROUND; f.facing = f.side ? -1 : 1; f.trail = 0; f.history.length = 0; this.ready(f); }
        this.vs = { t: 0, style: s.style }; this.cut();
        SC.Audio.sfx('gong'); SC.Audio.announce(this.name(m.fighters[0]) + ' contra ' + this.name(m.fighters[1]));
      }
      if (s.kind === 'ready') {
        this.vs = null;
        for (const f of m.fighters) { this.ready(f); m.fx.dust(f.x, SC.GROUND, 4); }
        SC.Audio.sfx('whoosh', { pitch: 0.8 });
      }
      if (s.kind === 'return') { this.vs = null; }
    }
    cut() { this.m.fx.screenFlash('#000', 0.35); }
    name(f) { return f.customLabel ? f.label : f.boss ? 'Rei Sombra' : f.def.name; }

    // provocação: fala do confronto definida pela história (cfg.taunts) ou uma das provocações do lutador
    taunt(f, o) {
      const T = this.m.cfg.taunts;
      if (T && T[f.side]) return T[f.side];
      if (f.boss) return 'Mais uma sombra para a minha coleção.';
      const list = f.def.taunts || [f.def.cine && f.def.cine.line];
      return SC.pick(list);
    }
    say(f, text) {
      const C = this.def(f), line = text || (f.boss ? 'Eu me torno aquilo que derroto.' : C.line);
      if (!line) return;
      this.sub = { t: 0, who: this.name(f), color: f.def.colors.accent, text: line };
      SC.Audio.line(f.def.id, line, f.def.voicePitch);
    }

    // quadros do roteiro do lutador (sequência tocada no plano atual)
    setBeat(f, frames, fps) { f.beat = { f: frames.filter((x) => f.rig.has(x) || f.rig.frame(x)), fps, t: 0, last: null }; if (!f.beat.f.length) f.beat.f = [f.rig.anim('idle').f[0]]; f.setState('cine'); }
    ready(f) { f.beat = null; f.setState('idle'); f.animT = 0; }

    startEnter(f, s) {
      const C = this.def(f), spot = this.spots[f.side], dir = f.side ? -1 : 1;
      f.offstage = false; f.facing = dir; f.y = SC.GROUND; f.cinePose = {};
      const type = C.enter || 'walk';
      s.enterType = type;
      if (type === 'dash') { f.x = spot - dir * 760; f.trail = 40; }
      else if (type === 'walk' || type === 'stomp') f.x = spot - dir * (type === 'stomp' ? 250 : 330);
      else f.x = spot;   // materialize / strike: aparece no lugar
      s.x0 = f.x; s.x1 = spot;
      this.setBeat(f, (C.enterF && C.enterF.f) || ['idle'], (C.enterF && C.enterF.fps) || 8);
      if (type === 'materialize' || type === 'strike') f.cinePose = { alpha: 0 };
    }

    act(s) {
      const m = this.m;
      // lutadores em cena seguem seu roteiro de quadros
      for (const f of m.fighters) {
        if (f.offstage) continue;
        if (f.beat) {
          const b = f.beat; b.t++;
          const fr = b.f[Math.min(b.f.length - 1, Math.floor(b.t * b.fps / 60))];
          if (fr !== b.last) { b.last = fr; f.cineFr = fr; this.style(f).beat && this.style(f).beat(f, m, fr); }
        }
        if (f.def.cine && (s.who === f.side || s.kind === 'faceoff')) this.style(f).ambient(f, m, s.t);
      }
      if (s.kind === 'enter') this.enter(s);
      if (s.kind === 'power') this.power(s);
      if (s.kind === 'sig' && s.t === s.dur - 12) this.ready(m.fighters[s.who]);
    }

    enter(s) {
      const m = this.m, f = m.fighters[s.who], st = this.style(f), t = s.t, C = this.def(f);
      const k = Math.min(1, t / (s.dur * 0.72));
      st.enter(f, m, t);
      switch (s.enterType) {
        case 'dash': {   // corrida rápida com rastro de sombra
          const e = 1 - Math.pow(1 - Math.min(1, t / 30), 3);
          f.x = lerp(s.x0, s.x1, e);
          if (t === 1) SC.Audio.sfx('whoosh');
          if (t === 30) { f.trail = 0; m.fx.dust(f.x, SC.GROUND, 8, -f.facing); this.dustCloud(f, 0.6); SC.Audio.sfx('land'); this.setBeat(f, (C.enterF && C.enterF.land) || ['idle'], 6); }
          break;
        }
        case 'walk': f.x = lerp(s.x0, s.x1, k); if (t > 1 && f.beat && f.beat.t % 20 === 0) SC.Audio.sfx('step'); if (k >= 1 && !s.landed) { s.landed = true; this.setBeat(f, (C.enterF && C.enterF.land) || ['idle'], 5); } break;
        case 'stomp': {  // passos pesados: anda em saltos, tremendo a cada pisada
          const steps = 4, per = (s.dur * 0.8) / steps, i = Math.floor(t / per), lk = (t % per) / per;
          if (i < steps) { f.x = lerp(s.x0, s.x1, (i + ease(lk)) / steps); f.cineFr = f.beat.f[i % f.beat.f.length]; f.beat.last = f.cineFr; f.beat.t = 0; if (t % Math.round(per) === Math.round(per * 0.6)) st.step(f, m); }
          else if (!s.landed) { s.landed = true; f.x = s.x1; this.dustCloud(f); this.setBeat(f, (C.enterF && C.enterF.land) || ['idle'], 4); }
          break;
        }
        case 'materialize': f.cinePose = { alpha: Math.min(1, t / 26), oy: -60 * (1 - ease(Math.min(1, t / 26))) }; if (t === 40) this.setBeat(f, (C.enterF && C.enterF.land) || ['idle'], 5); break;
        case 'strike': if (t === 6) this.dustCloud(f); f.cinePose = { alpha: t < 4 ? 0 : Math.min(1, (t - 4) / 6) }; if (t === 44) this.setBeat(f, (C.enterF && C.enterF.land) || ['idle'], 5); break;
      }
    }

    // ---------- estilo anime ----------
    backdrop(type, f, aT) { this.bd = { type, f, a: this.bd ? this.bd.a : 0, aT, t: 0, seed: SC.randi(0, 999) }; }
    dustCloud(f, k = 1) { this.dust = { t: 0, k, blobs: Array.from({ length: SC.Light.level() ? 14 : 8 }, (_, i) => ({ x: SC.rand(-0.05, 1.05), y: SC.rand(0.4, 1.0), r: SC.rand(0.1, 0.23), s: SC.rand(0.6, 1.3), c: i % 3 })) }; SC.Audio.sfx('stomp', { pitch: 1.2 }); this.m.fx.addShake(10 * k); }
    // carregamento de energia: aura, partículas subindo, pedras flutuando, anel de poeira, raios e explosão de luz
    power(s) {
      const m = this.m, f = m.fighters[s.who], C = this.def(f), t = s.t, col = f.boss ? '#b04aff' : f.def.colors.energy, H = f.H || 300;
      const peak = 56, rise = t < peak, L = SC.Light.level();
      if (t === 12) this.backdrop('energy', f, 1);
      if (rise) {
        const n = L >= 1 ? 2 : 1;
        for (let i = 0; i < n; i++) m.fx.spawn({ type: 'orb', x: f.x + SC.rand(-90, 90), y: f.y - SC.rand(0, H), vx: 0, vy: -SC.rand(3, 7), drag: 1, life: 26, size: SC.rand(2, 5), color: i ? '#ffffff' : col, additive: true });
        if (t % 5 === 0) m.fx.spawn({ type: 'debris', x: f.x + SC.rand(-260, 260), y: SC.GROUND - 4, vx: SC.rand(-0.3, 0.3), vy: -SC.rand(1.5, 3.5), g: 0.02, drag: 1, life: 90, size: SC.rand(5, 12), color: '#6b5a4a', vr: SC.rand(-0.1, 0.1) });
        if (t % 14 === 0) { m.fx.spawn({ type: 'ellipseRing', x: f.x, y: SC.GROUND, life: 22, size: 30, grow: 9, color: col, width: 4 }); m.fx.dust(f.x, SC.GROUND, 3); }   // anel de poeira nos pés
        if (t % 9 === 0) { const a = SC.rand(0, Math.PI * 2), r = SC.rand(60, 120), cy = f.y - H * SC.rand(0.3, 0.8); m.fx.lightning(f.x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, f.x - Math.cos(a) * r * 0.4, cy - Math.sin(a) * r * 0.3, '#ffffff', 8, 3); SC.Audio.sfx('zap', { vol: 0.4 }); }
        if (t % 4 === 0) m.fx.addShake(1 + t / 18);
        if (t === 30) { this.setBeat(f, (C.act && C.act.f.slice(-2)) || C.present || ['idle'], 2); SC.Audio.voice('heavy', f.def.voicePitch); }
      }
      if (t === peak) {   // explosão de luz: quadro de impacto, onda de choque, a arena reage
        this.impact = 3; m.fx.screenFlash('#ffffff', 1); m.fx.addShake(18);
        m.fx.shockwave(f.x, SC.GROUND, col, 1.8); m.fx.energyBurst(f.x, f.y - H * 0.5, col, 36, 12);
        m.fx.dust(f.x - 120, SC.GROUND, 10, -1); m.fx.dust(f.x + 120, SC.GROUND, 10, 1);
        if (m.stage.react) m.stage.react(f.x, 1.4);
        m.camKick = 0.08; SC.Audio.sfx('boom'); SC.Audio.sfx('energy', { pitch: 0.7 }); SC.Audio.voice('special', f.def.voicePitch);
        this.setBeat(f, (C.sig && C.sig.f.slice(0, 1)) || C.present || ['idle'], 2);
        if (this.bd) this.bd.aT = 0.55;
      }
      if (t === s.dur - 8 && this.bd) this.bd.aT = 0;
    }
    // fundo trocado (atrás dos lutadores, em coordenadas de tela): campo de energia ou linhas de foco
    drawBackdrop(ctx) {
      const b = this.bd; if (!b || b.a < 0.01) return;
      const W = SC.W, H = SC.H, f = b.f, col = f.boss || f.layer === 'shadow' ? '#b04aff' : f.def.colors.energy, t = b.t;
      ctx.save(); ctx.globalAlpha = b.a;
      if (b.type === 'energy') {
        const g = ctx.createRadialGradient(W / 2, H * 0.62, 20, W / 2, H * 0.55, W * 0.75);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, SC.hexA(col, 1)); g.addColorStop(0.6, SC.hexA(col, 0.55)); g.addColorStop(1, '#05030a');
        ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (let i = 0; i < 46; i++) {   // labaredas subindo
          const sp = 9 + (i * 37 % 11), len = 60 + (i * 53 % 170), x = (i * 97 + b.seed * 13) % (W + 40) - 20;
          const y = H + 200 - ((t * sp + i * 131) % (H + 400));
          ctx.strokeStyle = i % 3 ? SC.hexA(col, 0.5) : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2 + (i % 4) * 2;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(t * 0.1 + i) * 6, y - len); ctx.stroke();
        }
      } else {   // linhas de foco (mangá) convergindo para o rosto
        ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.45, W * 0.7);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, SC.hexA(col, 0.65)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        speedLines(ctx, W / 2, H * 0.45, Math.max(W, H), (t >> 1) + b.seed, SC.hexA(col, 0.9), 90, 0.28);
      }
      ctx.restore();
    }
    // quadro de anime: retrato do próprio lutador ampliado em pixels nítidos, primeiro o rosto e depois os olhos
    drawCutin(ctx) {
      const c = this.cutin, f = c.f, t = c.t, W = SC.W, H = SC.H, col = f.boss || f.layer === 'shadow' ? '#b04aff' : f.def.colors.energy;
      const eyesNow = t >= 26, glowing = eyesNow && t >= 42 && !!SC.portraitVar(f.rig, 'glow', 256);
      // o lutador pisca no rosto e nos olhos; no fim, os olhos acendem com a energia dele
      const kind = glowing ? 'glow' : eyesNow ? SC.blinkKind(t, 160) : SC.blinkKind(t, 176);
      if (glowing && !c.lit) { c.lit = true; this.m.fx.screenFlash(col, 0.5); SC.Audio.sfx('ring', { pitch: 1.3 }); SC.Audio.sfx('charge', { pitch: 1.6 }); }
      const por = cutinPortrait(f, kind), E = EYES[f.def.id] || [0.58, 0.37], dir = f.side ? -1 : 1;
      const out = Math.min(1, (c.dur - t) / 6);
      if (out <= 0) return;
      ctx.save(); ctx.globalAlpha = out;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.7); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, SC.hexA(col, 0.8));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      speedLines(ctx, W / 2, H / 2, Math.max(W, H), t + 7, '#000', 70, 0.22);
      ctx.imageSmoothingEnabled = false;   // pixels nítidos, como um close de pixel art
      const eyes = t >= 26;
      const sc = eyes ? (W * 1.9) / 256 : (H * 1.35) / 256;
      const slide = eyes ? 0 : -dir * W * 0.35 * (1 - ease(Math.min(1, t / 9))) + dir * t * 0.6;
      const cx = W / 2 + slide + (eyes ? Math.sin(t * 1.7) * 2 : 0), cy = H * (eyes ? 0.5 : 0.48);
      if (eyes) { ctx.save(); ctx.beginPath(); ctx.rect(0, H * 0.27, W, H * 0.46); ctx.clip(); }
      ctx.save(); ctx.translate(cx, cy); if (dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(por, -E[0] * 256 * sc, -E[1] * 256 * sc, 256 * sc, 256 * sc); ctx.restore();
      if (eyes) {
        ctx.restore();
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H * 0.27); ctx.fillRect(0, H * 0.73, W, H * 0.27);
        speedLines(ctx, W / 2, H / 2, Math.max(W, H), t, SC.hexA(col, 0.5), 40, 0.15, H * 0.27, H * 0.73);
        ctx.fillStyle = col; ctx.fillRect(0, H * 0.27 - 4, W, 4); ctx.fillRect(0, H * 0.73, W, 4);
        if (t === 26) { this.m.fx.screenFlash('#ffffff', 0.9); SC.Audio.sfx('zap'); }
      }
      ctx.imageSmoothingEnabled = true;
      ctx.restore();
    }
    drawDust(ctx) {   // nuvem de poeira cobrindo a tela no pouso: bolas volumosas (luz em cima, sombra embaixo) que se abrem e somem
      const d = this.dust, k = d.t / 40, W = SC.W, H = SC.H;
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 1.8) * d.k;
      if (!DUST) DUST = [['#efe2cc', '#b89f82'], ['#d9c4a6', '#9c8468'], ['#f6ecdb', '#c3ab8c']].map(([a, b]) => {   // bolas de poeira pré-desenhadas (uma vez)
        const c = SC.makeCanvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(46, 42, 6, 64, 64, 64);
        g.addColorStop(0, a); g.addColorStop(0.75, b); g.addColorStop(1, SC.hexA(b, 0)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
      });
      for (const b of d.blobs) {
        const r = W * b.r * (0.45 + ease(Math.min(1, k * 2.2)) * b.s), x = W * b.x + (b.x - 0.5) * k * 220, y = H * b.y - k * 70 * b.s;
        ctx.drawImage(DUST[b.c], x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
    }
    // quadro de impacto: negativo em preto e branco por 2–3 quadros
    drawImpact(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, SC.W, SC.H);
      ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, SC.W, SC.H);
      ctx.restore();
    }

    // ---------- câmera ----------
    camera(s) {
      const m = this.m, c = m.cam, k = ease(Math.min(1, s.t / s.dur)), lin = Math.min(1, s.t / s.dur);
      const set = (x, y, z, r) => { c.x = x; c.y = y; c.zoom = z; c.rot = r || 0; };
      const mid = SC.STAGE_W / 2;
      if (s.kind === 'establish') {   // panorâmica lateral do cenário vazio
        set(mid + s.dir * lerp(-420, 300, k), SC.GROUND - 330 - 40 * (1 - k), lerp(0.82, 0.95, k), 0);
        return;
      }
      if (s.who != null) {
        const f = m.fighters[s.who], h = this.frameH(f), top = f.y - h, dir = f.facing;
        if (s.kind === 'enter') {
          if (s.enterType === 'stomp') {   // mostra o tamanho: começa nos pés, abre para o corpo inteiro
            const zz = lerp(1.85, 1.05, k);
            set(lerp(f.x, f.x + dir * 40, k), lerp(SC.GROUND - 70, f.y - h * 0.55, k), zz, this.tilt * 1.5 * (1 - k));
          } else {   // aproxima do lutador acompanhando a entrada
            set(lerp(s.x1 - dir * 120, f.x + dir * 30, k), f.y - h * 0.52, lerp(1.05, 1.42, k), this.tilt * (1 - k));
          }
          return;
        }
        if (s.kind === 'face') {   // close no rosto
          const fx = f.x + dir * h * 0.04, fy = top + h * 0.11;
          set(fx + s.dir * lerp(26, -14, lin), fy + lerp(6, 0, k), lerp(2.35, 2.6, lin), this.tilt * 0.6);
          return;
        }
        if (s.kind === 'detail') {   // detalhes: mãos, roupa e postura (movimento vertical + lateral)
          const yA = top + h * 0.42, yB = top + h * 0.82;
          set(f.x + dir * h * 0.08 * (s.dir > 0 ? lin : 1 - lin) - dir * 20, s.dir > 0 ? lerp(yA, yB, k) : lerp(yB, yA, k), 1.95, -this.tilt * 0.5);
          return;
        }
        if (s.kind === 'act') {   // movimentos característicos: corpo inteiro com espaço para os efeitos, câmera acompanha
          set(f.x + dir * 90 + s.dir * lerp(-30, 30, lin), f.y - h * 0.5, lerp(1.25, 1.38, k), this.tilt * 0.5 * s.dir);
          return;
        }
        if (s.kind === 'power') {   // contra-plongée aproximando; tremor cresce até a explosão de luz
          set(f.x + dir * 40, f.y - h * 0.47, s.t < 56 ? lerp(1.18, 1.45, ease(s.t / 56)) : lerp(1.3, 1.22, ease((s.t - 56) / 28)), -dir * 0.02 * (1 - lin));
          return;
        }
        if (s.kind === 'cutin') { set(f.x + dir * h * 0.04, top + h * 0.12, 2.5, 0); return; }
        if (s.kind === 'taunt') {   // plano sobre o ombro: quem fala em destaque, o ombro do rival na borda
          const o = m.fighters[1 - s.who], hx = lerp(f.x, o.x, 0.22);
          set(hx, f.y - h * 0.66, lerp(1.6, 1.75, lin), this.tilt * 0.3 * (s.who ? -1 : 1));
          return;
        }
        if (s.kind === 'sig') {   // pose característica, corpo inteiro, leve órbita
          set(f.x + dir * 70 + s.dir * lerp(-40, 40, lin), f.y - h * 0.5 - 10, lerp(1.5, 1.32, k), this.tilt * s.dir * (1 - lin));
          return;
        }
      }
      if (s.kind === 'ready') { const T = m.combatCam(); set(lerp(s.from.x, T.x, k * 0.5), lerp(s.from.y, T.y, k * 0.5), lerp(s.from.z, 1.1, k), 0); return; }
      if (s.kind === 'faceoff') {
        const [a, b] = m.fighters, cx = (a.x + b.x) / 2;
        if (s.style === 'push') set(cx, SC.GROUND - 250, lerp(0.95, 1.22, k), 0);
        else if (s.style === 'split') set(cx + lerp(-60, 60, lin), SC.GROUND - 270, 1.12, this.tilt * 0.4);
        else set(cx, SC.GROUND - 300 + 20 * k, lerp(1.25, 1.05, k), 0);
        return;
      }
      if (s.kind === 'return') {   // volta suave para a câmera de combate
        const T = m.combatCam();
        set(lerp(s.from.x, T.x, k), lerp(s.from.y, T.y, k), lerp(s.from.z, T.z, k), lerp(s.from.r, 0, k));
      }
    }

    // ---------- desenho (tela) ----------
    draw(ctx) {
      const W = SC.W, H = SC.H, bh = 64 * this.bars;
      if (this.dust) this.drawDust(ctx);
      if (this.cutin) this.drawCutin(ctx);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
      if (this.stageCard && this.shots[this.i] && this.shots[this.i].kind === 'establish') this.drawStage(ctx);
      if (this.card) this.drawCard(ctx);
      if (this.sub) this.drawSub(ctx, bh);
      if (this.vs) this.drawVS(ctx);
      if (this.impact > 0 && SC.Light.level() > 0) this.drawImpact(ctx);
    }
    drawStage(ctx) {
      const t = this.stageCard.t, a = Math.min(1, t / 15) * Math.min(1, (84 - t) / 12);
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'left';
      ctx.font = `28px ${FONT}`; ctx.fillStyle = '#ffd34d'; ctx.fillText('ARENA', 70, SC.H - 150);
      ctx.font = `64px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = '#000';
      ctx.strokeText(this.stageCard.text.toUpperCase(), 66, SC.H - 92); ctx.fillStyle = '#fff'; ctx.fillText(this.stageCard.text.toUpperCase(), 66, SC.H - 92);
      ctx.restore();
    }
    drawCard(ctx) {
      const { t, f, side } = this.card, d = f.def, left = side === 0;
      const out = ease(Math.min(1, Math.max(0, this.card.dur - t) / 14));
      const k = ease(Math.min(1, Math.max(0, t - 8) / 18)) * out, W = SC.W;
      if (k <= 0) { if (t > this.card.dur) this.card = null; return; }
      const nm = f.customLabel ? f.label.toUpperCase() : f.boss ? 'REI SOMBRA' : d.name, ti = f.boss ? 'O Copiador de Guerreiros' : d.title;
      ctx.save();
      // faixa diagonal na cor do lutador
      const bx = left ? lerp(-700, 0, k) : lerp(W + 700, W, k);
      ctx.translate(bx, SC.H * 0.62);
      ctx.fillStyle = d.colors.ui; ctx.globalAlpha = 0.85;
      ctx.beginPath();
      if (left) { ctx.moveTo(0, -60); ctx.lineTo(620, -60); ctx.lineTo(560, 70); ctx.lineTo(0, 70); }
      else { ctx.moveTo(0, -60); ctx.lineTo(-620, -60); ctx.lineTo(-560, 70); ctx.lineTo(0, 70); }
      ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#000'; ctx.fillRect(left ? 0 : -600, 66, 600, 6);
      ctx.textAlign = left ? 'left' : 'right';
      const x = left ? 50 : -50;
      ctx.font = `96px ${FONT}`; ctx.lineWidth = 8; ctx.strokeStyle = '#000';
      ctx.strokeText(nm, x, 26); ctx.fillStyle = '#fff'; ctx.fillText(nm, x, 26);
      ctx.font = `italic 30px ${FONT}`; ctx.lineWidth = 5; ctx.strokeText(ti.toUpperCase(), x + (left ? 6 : -6), 62); ctx.fillStyle = d.colors.accent; ctx.fillText(ti.toUpperCase(), x + (left ? 6 : -6), 62);
      ctx.font = `22px ${FONT}`; ctx.fillStyle = '#ffd34d'; ctx.fillText(side === 0 ? 'JOGADOR 1' : (this.m.fighters[1].isHuman ? 'JOGADOR 2' : 'CPU'), x, -34);
      ctx.restore();
    }
    drawSub(ctx, bh) {
      const s = this.sub, a = Math.min(1, s.t / 8) * Math.min(1, (150 - s.t) / 15);
      if (a <= 0) return;
      const n = Math.min(s.text.length, Math.floor(s.t * 1.6));   // texto aparece como máquina de escrever
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
      const y = SC.H - Math.max(bh, 40) - 22;
      ctx.font = '600 30px system-ui, sans-serif';
      const txt = '“' + s.text.slice(0, n) + (n < s.text.length ? '' : '”');
      const w = ctx.measureText('“' + s.text + '”').width + 40;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(SC.W / 2 - w / 2, y - 62, w, 82);
      ctx.font = `24px ${FONT}`; ctx.fillStyle = s.color; ctx.fillText(s.who.toUpperCase(), SC.W / 2, y - 34);
      ctx.font = '600 30px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(txt, SC.W / 2, y + 2);
      ctx.restore();
    }
    drawVS(ctx) {
      const v = this.vs, t = v.t, [a, b] = this.m.fighters, W = SC.W, H = SC.H;
      ctx.save();
      if (v.style === 'split') {   // faixas laterais com as cores dos lutadores
        const k = ease(Math.min(1, t / 14));
        ctx.globalAlpha = 0.35; ctx.fillStyle = a.def.colors.ui; ctx.fillRect(0, 0, W * 0.5 * k, H);
        ctx.fillStyle = b.def.colors.ui; ctx.fillRect(W - W * 0.5 * k, 0, W * 0.5 * k, H); ctx.globalAlpha = 1;
      }
      const s = 1 + Math.max(0, 1 - t / 10) * 1.5, al = Math.min(1, t / 6) * Math.min(1, (88 - t) / 10);
      ctx.globalAlpha = Math.max(0, al); ctx.translate(W / 2, H * 0.42); ctx.scale(s, s);
      ctx.textAlign = 'center'; ctx.font = `150px ${FONT}`; ctx.lineWidth = 12; ctx.strokeStyle = '#000';
      ctx.strokeText('VS', 0, 50); const g = ctx.createLinearGradient(0, -60, 0, 50); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#ff8a00');
      ctx.fillStyle = g; ctx.fillText('VS', 0, 50);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = Math.max(0, al); ctx.font = `46px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = '#000';
      ctx.textAlign = 'left'; ctx.strokeText(this.name(a).toUpperCase(), 60, H - 96); ctx.fillStyle = a.def.colors.accent; ctx.fillText(this.name(a).toUpperCase(), 60, H - 96);
      ctx.textAlign = 'right'; ctx.strokeText(this.name(b).toUpperCase(), W - 60, H - 96); ctx.fillStyle = b.boss ? '#e7a6ff' : b.def.colors.accent; ctx.fillText(this.name(b).toUpperCase(), W - 60, H - 96);
      ctx.restore();
    }

    // pula a apresentação: lutadores em seus lugares, câmera de combate
    skip() {
      const m = this.m;
      for (const f of m.fighters) { f.offstage = false; f.x = this.spots[f.side]; f.y = SC.GROUND; f.facing = f.side ? -1 : 1; f.trail = 0; f.history.length = 0; f.cinePose = {}; this.ready(f); }
      m.spriteFx = []; m.fx.clear(); this.bd = null; this.cutin = null; this.dust = null; this.impact = 0;
      for (const f of m.fighters) f.auraT = 0;
      const T = m.combatCam(); Object.assign(m.cam, { x: T.x, y: T.y, zoom: T.z, rot: 0 });
      this.i = this.shots.length;
    }
  }
  SC.Presentation = Presentation;
  SC.PresentationFX = FX;
})(window.SC);
