/* Inteligência da CPU: gera o mesmo formato de entrada que um jogador humano. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const LV = {
    easy: { react: 26, aggr: 0.35, guard: 0.15, perfect: 0.0, combo: 0.35, mash: 0.12, dodge: 0.1, ki: 0.4 },
    normal: { react: 13, aggr: 0.6, guard: 0.4, perfect: 0.06, combo: 0.7, mash: 0.28, dodge: 0.3, ki: 0.7 },
    hard: { react: 6, aggr: 0.8, guard: 0.6, perfect: 0.18, combo: 0.95, mash: 0.45, dodge: 0.55, ki: 1 }
  };
  KA.AI_LEVELS = ['easy', 'normal', 'hard'];
  KA.AI_NAMES = { easy: 'FÁCIL', normal: 'NORMAL', hard: 'DIFÍCIL' };

  function think(f, B, level, mode) {
    const P = LV[level] || LV.normal;
    const inp = { x: 0, y: 0, held: {}, pressed: {} };
    const o = f.opp, m = f.aiMem;
    if (mode === 'idle') return inp;
    if (mode === 'guard') { if (f.state === 'free' || f.state === 'guard') inp.held.g = true; if (f.state === 'down') inp.pressed.a = true; return inp; }
    m.t = (m.t || 0) + 1;
    const dx = o.x - f.x, adx = Math.abs(dx), dy = o.y - f.y, dz = o.z - f.z;
    const close = adx < 34 * f.sc + 6 && Math.abs(dz) < 12 && Math.abs(dy) < 24;
    const R = Math.random;

    if (f.state === 'clash') { if (R() < P.mash) inp.pressed.a = true; return inp; }
    if (f.state === 'down') { if (R() < 0.1) inp.pressed.a = true; return inp; }
    if (o.state === 'ko') return inp;

    // ---------- reações defensivas ----------
    m.react = (m.react || 0) - 1;
    const danger = dangerLevel(f, B);
    if (danger && m.react <= 0 && (f.canAct())) {
      m.react = P.react;
      const r = R();
      if (danger === 'melee' && r < P.perfect) { m.perfectAt = true; }
      else if (r < P.guard) { m.plan = 'guard'; m.pt = 16 + R() * 14; }
      else if (r < P.guard + P.dodge) { m.plan = 'dodge'; m.pt = 2; }
    }
    if (m.perfectAt && o.state === 'atk' && o.st >= o.atkDef.act[0] - 3) { inp.pressed.g = true; inp.held.g = true; m.perfectAt = false; return inp; }

    // altitude / voo
    if (f.state === 'free' || f.state === 'dash') {
      if (o.y > 22 && !f.flying && R() < 0.08) inp.pressed.f = true;
      if (f.flying && o.y < 3 && !o.flying && R() < 0.015) inp.pressed.f = true;
      if (f.flying && Math.abs(dy) > 8) inp.y = dy > 0 ? -1 : 1;
      if (!f.flying && Math.abs(dz) > 6) inp.y = dz > 0 ? 1 : -1;
    }

    // ---------- plano atual ----------
    m.pt = (m.pt || 0) - 1;
    if (m.pt <= 0 && f.state === 'free') choosePlan(f, B, P, m, adx, close);
    switch (m.plan) {
      case 'guard':
        inp.held.g = true;
        if (f.state === 'guard' && !danger && R() < 0.05) m.pt = 0;
        break;
      case 'dodge':
        if (f.state === 'free' || f.state === 'guard') {
          inp.pressed.d = true;
          if (f.flying) inp.y = R() < 0.5 ? -1 : 1; else inp.y = f.z > 0 ? -1 : 1;
          inp.x = 0; m.plan = 'approach'; m.pt = 20;
        }
        break;
      case 'approach':
        if (close) { m.plan = 'combo'; m.pt = 60; break; }
        if (adx > 150 && R() < 0.06 * (1 + P.aggr)) inp.pressed.d = true;
        if (f.state === 'dash') { inp.held.d = true; if (adx < 50 && R() < 0.3 * P.aggr) inp.pressed.a = true; }
        inp.x = Math.sign(dx);
        break;
      case 'combo':
        if (!close && f.state === 'free') { m.plan = 'approach'; m.pt = 30; break; }
        if (f.state === 'free' && R() < 0.4 + P.aggr * 0.5) {
          const r = R();
          if (r < 0.65) inp.pressed.a = true;
          else if (r < 0.8) { inp.pressed.b = true; if (R() < 0.4) inp.y = -1; else if (f.y > 20 && R() < 0.5) inp.y = 1; }
          else if (r < 0.9 && f.ki >= 10) inp.pressed.k = true;
          else { m.plan = 'retreat'; m.pt = 20 + R() * 20; }
        }
        if (f.state === 'atk') {
          const A = f.atkDef;
          if (f.st >= A.canc - 2) {
            if (A.next && R() < P.combo) inp.pressed.a = true;
            else if (!A.heavy && R() < 0.6) { inp.pressed.b = true; if (R() < 0.3) inp.y = -1; }
            else if (A.heavy && f.atkHit && f.ki >= 20 && R() < P.combo * 0.6) inp.pressed.d = true;
            else if (A.heavy && f.atkHit && f.ki >= 300 && R() < 0.5) inp.pressed.u = true;
            else if (A.heavy && f.atkHit && f.ki >= 100 && R() < 0.3) inp.pressed.s = true;
          }
        }
        if (f.state === 'dash') inp.pressed.a = true;
        break;
      case 'retreat':
        inp.x = -Math.sign(dx);
        if (R() < 0.04 && f.ki >= 10) inp.pressed.k = true;
        break;
      case 'blast':
        if (f.state === 'free' || f.state === 'blast') { if (R() < 0.3) inp.pressed.k = true; }
        break;
      case 'charge':
        inp.held.c = true;
        if (adx < 80 || danger || f.ki >= 390) { m.plan = 'approach'; m.pt = 10; }
        break;
      case 'special':
        inp.pressed.s = true; m.plan = 'approach'; m.pt = 30; break;
      case 'super':
        inp.pressed.u = true; m.plan = 'approach'; m.pt = 30; break;
      case 'transform':
        inp.pressed.t = true; m.plan = 'approach'; m.pt = 40; break;
    }
    return inp;
  }

  function choosePlan(f, B, P, m, adx, close) {
    const R = Math.random, o = f.opp;
    const nf = f.ch.forms[f.form + 1];
    const oVuln = o.state === 'recover' || o.state === 'charge' || o.state === 'getup' || o.state === 'transform';
    if (nf && f.ki >= (nf.cost || 200) && R() < 0.5 * P.ki) { m.plan = 'transform'; m.pt = 5; return; }
    if (f.ki >= 300 && adx < 260 && R() < 0.35 * P.ki && (oVuln || R() < 0.5)) { m.plan = 'super'; m.pt = 5; return; }
    if (f.ki >= 100 && adx > 70 && R() < 0.22 * P.ki) { m.plan = 'special'; m.pt = 5; return; }
    if (close) { m.plan = 'combo'; m.pt = 40 + R() * 40; return; }
    if (f.ki < 320 && adx > 170 && R() < 0.45) { m.plan = 'charge'; m.pt = 40 + R() * 60; return; }
    if (adx > 120 && f.ki >= 30 && R() < 0.25) { m.plan = 'blast'; m.pt = 20 + R() * 20; return; }
    m.plan = 'approach'; m.pt = 30 + R() * 40 * (1 - P.aggr);
  }

  function dangerLevel(f, B) {
    const o = f.opp;
    if (o.state === 'atk' && Math.abs(o.x - f.x) < 60 && Math.abs(o.z - f.z) < 16 && o.st < o.atkDef.act[1]) return 'melee';
    if (o.state === 'dash' && o.dash && o.dash.home && Math.abs(o.x - f.x) < 80) return 'melee';
    for (const s of B.shots) {
      if (s.owner === f) continue;
      const ddx = f.x - s.x;
      if (Math.abs(ddx) < 90 && ddx * s.vx > 0 && Math.abs(s.y - (f.y + 24)) < 40 + s.r) return 'shot';
    }
    for (const bm of B.beams) {
      if (bm.owner === f || bm.done) continue;
      if ((f.x - bm.ox) * bm.dx > 0 && Math.abs(f.y + 24 - (bm.oy + bm.dy * Math.abs(f.x - bm.ox))) < 50) return 'beam';
    }
    return null;
  }

  KA.AI = { think };
})();
