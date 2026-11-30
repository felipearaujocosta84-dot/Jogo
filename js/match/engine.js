/* FOOTBALL CAREER 3D - MOTOR DA PARTIDA (independente do 3D)
   Física da bola, jogadores, regras e inteligência artificial.
   Coordenadas: x = comprimento (-52.5 a 52.5), z = largura (-34 a 34), y = altura (metros). */
(function (FC) {
  'use strict';
  const U = FC.U;
  const P = { HL: 52.5, HW: 34, GW: 3.66, GH: 2.44, BOX_L: 16.5, BOX_W: 20.16, SIX_L: 5.5, SIX_W: 9.16, PEN: 11, CIRCLE: 9.15, NET_D: 2.0, POST_R: 0.06 };
  FC.PITCH = P;
  const BR = 0.11, G = 9.81, STEP = 1 / 60;
  const ROLL_A = 0.26, ROLL_C = 0.34, AIR_DRAG = 0.06;

  function hyp(x, z) { return Math.sqrt(x * x + z * z); }

  // velocidade inicial de um passe rasteiro para percorrer d metros chegando com velocidade va
  function groundSpeedFor(d, va) {
    const s = (v0) => (v0 - va) / ROLL_A - (ROLL_C / (ROLL_A * ROLL_A)) * Math.log((ROLL_A * v0 + ROLL_C) / (ROLL_A * va + ROLL_C));
    let lo = va, hi = 40;
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (s(m) < d) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  // tempo para a bola rolando percorrer d metros saindo com v0 (modelo de atrito usado na física)
  function rollTime(d, v0) {
    const a = ROLL_A, k = ROLL_C / ROLL_A;
    const sAt = (t) => (v0 + k) * (1 - Math.exp(-a * t)) / a - k * t;
    const tStop = Math.log((v0 + k) / k) / a;
    if (sAt(tStop) < d) return 99;
    let lo = 0, hi = tStop;
    for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (sAt(m) < d) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  // velocidade inicial para a bola rolar d metros em aproximadamente T segundos
  function speedForTime(d, T) {
    let lo = groundSpeedFor(d, 2.5), hi = 32;
    if (rollTime(d, hi) > T) return hi;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (rollTime(d, m) > T) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  FC.PassPhysics = { rollTime, speedForTime, groundSpeedFor: (d, va) => groundSpeedFor(d, va) };

  class SimPlayer {
    constructor(match, team, data, slotIdx) {
      this.m = match; this.team = team; this.tIdx = team.idx;
      this.setData(data);
      this.slot = slotIdx;
      this.x = 0; this.z = 0; this.vx = 0; this.vz = 0; this.fx = team.dir; this.fz = 0;
      this.tx = 0; this.tz = 0; this.sprint = false; this.speed = 0;
      this.stamina = U.clamp((data.fit || 100) / 100, 0.55, 1);
      this.kickCd = 0; this.tackleCd = 0; this.stun = 0; this.ctrlCd = 0; this.receiveT = -9;
      this.anim = null; this.pending = null; this.nextThink = Math.random() * 0.3;
      this.runUntil = 0; this.skillUntil = 0; this.sentOff = false; this.yellow = 0; this.injured = false;
      this.dribDirX = team.dir; this.dribDirZ = 0;
      this.st = { passes: 0, passOk: 0, shots: 0, onT: 0, goals: 0, assists: 0, tackles: 0, tackleOk: 0, inter: 0, saves: 0, fouls: 0, keyp: 0, dist: 0 };
      this.mins = 0; this.onPitch = true;
    }
    setData(d) {
      this.data = d; this.id = d.id; this.name = d.name; this.num = d.num; this.role = d.role || d.pos; this.pos = d.pos;
      this.group = FC.POS_GROUP[this.role] || 'MF';
      this.a = d.attrs; this.look = d.look; this.isUser = !!d.isUser; this.instr = d.instr || '';
      this.isGK = this.role === 'GK';
      this.wide = ['LB', 'RB', 'LM', 'RM', 'LW', 'RW'].indexOf(this.role) >= 0;
    }
    get hasBall() { return this.m.ball.owner === this; }
    maxSpeed(sprint) {
      const base = 5.9 + this.a.pac * 0.034;
      const fat = 0.8 + 0.2 * this.stamina;
      let v = (sprint ? base : base * 0.66) * fat;
      if (this.hasBall) v *= sprint ? 0.9 : 0.95;
      if (this.isGK && !this.hasBall) v *= 0.92;
      return v;
    }
  }

  class Match {
    constructor(opts) {
      this.opts = opts;
      this.rng = FC.makeRng(opts.seed || (Date.now() & 0xffffff));
      this.diff = opts.difficulty == null ? 1 : opts.difficulty;
      this.halfReal = Math.max(60, opts.halfSeconds || 180);
      // clima e gramado (v6.0): umidade 0-1 afeta bola, aderência, carrinhos, domínio e goleiros
      this.weather = opts.weather || null;
      this.wet = this.weather ? this.weather.wet : (opts.wet || 0);
      this.puddles = [];
      { const r = FC.makeRng((opts.seed || 1) * 7 + 3), n = 4 + Math.floor(r() * 4);
        for (let i = 0; i < n; i++) this.puddles.push({ x: (r() - 0.5) * 90, z: (r() - 0.5) * 56, r: 1.6 + r() * 2.4 }); }
      this.timeScale = 2700 / this.halfReal;
      this.time = 0; // tempo real de simulação (s)
      this.clock = (opts.startMinute || 0) * 60; // tempo de jogo (s)
      this.half = this.clock >= 2700 ? 2 : 1;
      this.extra = [60 * this.rng.int(1, 3), 60 * this.rng.int(2, 5)];
      this.score = (opts.startScore || [0, 0]).slice();
      this.events = []; // fila para interface/áudio
      this.log = []; // gols, cartões, substituições
      this.human = opts.human || { mode: 'none' };
      this.ball = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: null, last: null, lastTeam: -1, curve: 0, shot: null, receiver: null, inNet: false, hold: false, kickT: 0, passer: null };
      this.teams = [0, 1].map((i) => this.makeTeam(i, opts.teams[i]));
      if (this.half === 2) { this.teams[0].dir = -1; this.teams[1].dir = 1; }
      this.firstKick = this.rng.int(0, 1);
      this.state = 'intro';
      this.stateT = 0;
      this.restart = null;
      this.offside = null;
      this.userP = null;
      this.ctrl = null; // jogador controlado pelo humano
      this.input = { x: 0, z: 0, mag: 0, sprint: false };
      this.callPassT = -9;
      this.shotCharge = 0;
      this.possT = [0, 0];
      this.lastPass = [null, null];
      this.subMoments = [60, 75];
      this.pred = [];
      this.predT = -1;
      this.pen = null;
      this.paused = false;
      this.findUser();
      if (opts.intro === false) this.beginKickoff(this.half === 1 ? this.firstKick : 1 - this.firstKick, true);
      else this.setupIntro();
    }

    makeTeam(idx, d) {
      const t = { idx, d, name: d.name, short: d.short, dir: idx === 0 ? 1 : -1, players: [], bench: (d.bench || []).slice(), subsLeft: 5 - (d.subsUsed || 0), subs: [],
        formation: FC.FORMATIONS[d.formation] ? d.formation : '4-4-2', tactics: Object.assign({ mentality: 1, marking: 0, pressing: 1 }, d.tactics || {}),
        st: { shots: 0, onT: 0, passes: 0, passOk: 0, fouls: 0, corners: 0, offsides: 0, yellow: 0, red: 0, saves: 0, tackles: 0 }, subbedOut: (d.subbedOut || []).slice(), aiSubs: 0 };
      if (d.subbedIn) t.subs = d.subbedIn.slice();
      t.slots = FC.FORMATIONS[t.formation];
      d.players.slice(0, 11).forEach((pd, i) => t.players.push(new SimPlayer(this, t, Object.assign({}, pd, { role: pd.role || t.slots[i][0] }), i)));
      return t;
    }

    findUser() {
      const h = this.human;
      this.ctrl = null;
      if (h.mode === 'player') {
        for (const t of this.teams) for (const p of t.players) if (p.isUser) { this.userP = p; this.ctrl = p; h.side = t.idx; }
        if (!this.userP) h.mode = 'none';
      } else if (h.mode === 'team') {
        const t = this.teams[h.side];
        this.ctrl = t.players.find((p) => p.group === 'FW') || t.players[t.players.length - 1];
      }
    }

    // ------------------------------------------------------------ utilidades
    opp(t) { return this.teams[1 - t.idx]; }
    rel(t, x) { return x * t.dir; }
    relZ(t, z) { return -z * t.dir; }
    w(t, rx, rz) { return { x: rx * t.dir, z: -rz * t.dir }; }
    goalX(t) { return P.HL * t.dir; }
    active(t) { return t.players.filter((p) => !p.sentOff && p.onPitch); }
    gk(t) { return t.players.find((p) => p.isGK && !p.sentOff); }
    minute() { return Math.floor(this.clock / 60); }
    emit(type, data) { this.events.push(Object.assign({ type }, data || {})); if (this.events.length > 80) this.events.shift(); }
    drain() { const e = this.events; this.events = []; return e; }
    inBox(t, x, z) { const r = this.rel(t, x); return r > P.HL - P.BOX_L && Math.abs(z) < P.BOX_W; } // área do ADVERSÁRIO de t
    inOwnBox(t, x, z) { const r = this.rel(t, x); return r < -P.HL + P.BOX_L && Math.abs(z) < P.BOX_W; }

    // ------------------------------------------------------------ início e reinícios
    setupIntro() {
      this.state = 'intro'; this.stateT = 0;
      this.teams.forEach((t) => {
        t.players.forEach((p, i) => {
          p.x = (t.idx === 0 ? -1.2 : 1.2); p.z = -36.5 - i * 1.1; p.vx = 0; p.vz = 0; p.fx = 0; p.fz = 1;
          const k = this.kickoffPos(t, p, t.idx === (this.half === 1 ? this.firstKick : 1 - this.firstKick));
          p.tx = k.x; p.tz = k.z;
        });
      });
      this.ball.x = 0; this.ball.z = 0; this.ball.y = BR; this.ball.vx = this.ball.vy = this.ball.vz = 0; this.ball.owner = null;
    }
    skipIntro() { if (this.state === 'intro') this.beginKickoff(this.half === 1 ? this.firstKick : 1 - this.firstKick, true); }

    kickoffPos(t, p, kicking) {
      const s = t.slots[p.slot] || ['CM', 0, 0];
      if (p.isGK) return this.w(t, -P.HL + 1.5, 0);
      let rx = -2.2 - (1 - s[1]) * 19, rz = s[2] * 24;
      if (kicking) {
        const fws = this.active(t).filter((q) => !q.isGK).sort((a, b) => t.slots[b.slot][1] - t.slots[a.slot][1]);
        if (fws[0] === p) { rx = -0.35; rz = 0; }
        if (fws[1] === p) { rx = -1.2; rz = 3.5; }
      } else {
        const d = hyp(rx, rz);
        if (d < P.CIRCLE + 0.6) { const k = (P.CIRCLE + 0.6) / Math.max(0.1, d); rx *= k; rz *= k; if (rx > -1) rx = -P.CIRCLE - 0.6; }
      }
      return this.w(t, rx, rz);
    }

    beginKickoff(teamIdx, teleport) {
      const t = this.teams[teamIdx];
      this.state = 'restart'; this.stateT = 0;
      const b = this.ball;
      b.x = 0; b.z = 0; b.y = BR; b.vx = b.vy = b.vz = 0; b.owner = null; b.shot = null; b.inNet = false; b.hold = false; b.curve = 0; b.receiver = null;
      this.offside = null;
      for (const tm of this.teams) for (const p of this.active(tm)) {
        const k = this.kickoffPos(tm, p, tm === t);
        if (teleport) { p.x = k.x; p.z = k.z; p.vx = p.vz = 0; p.fx = tm.dir; p.fz = 0; }
        p.tx = k.x; p.tz = k.z; p.anim = null; p.pending = null;
      }
      const taker = this.active(t).filter((q) => !q.isGK).sort((a, b) => t.slots[b.slot][1] - t.slots[a.slot][1])[0];
      this.restart = { type: 'kickoff', team: teamIdx, x: 0, z: 0, taker, readyAt: this.time + (teleport ? 1.2 : 2.5), done: false };
      if (this.human.mode === 'team' && this.human.side === teamIdx) this.ctrl = taker;
      this.emit('whistle', { kind: 'kickoff' });
    }

    setRestart(type, teamIdx, x, z, extra) {
      const t = this.teams[teamIdx];
      const b = this.ball;
      this.state = 'restart'; this.stateT = 0;
      b.owner = null; b.vx = b.vy = b.vz = 0; b.shot = null; b.curve = 0; b.receiver = null; b.hold = false;
      b.x = x; b.z = z; b.y = BR;
      this.offside = null;
      let taker;
      const act = this.active(t);
      if (type === 'goalkick') taker = this.gk(t) || act[0];
      else if (type === 'penalty') taker = (extra && extra.taker) || this.bestBy(act.filter((p) => !p.isGK), (p) => p.a.sho + (p.isUser ? 100 : 0));
      else if (type === 'corner') taker = this.bestBy(act.filter((p) => !p.isGK && p.group !== 'DF' || p.wide), (p) => p.a.pas - hyp(p.x - x, p.z - z) * 0.3 + (p.isUser && p.group !== 'DF' ? 20 : 0));
      else if (type === 'freekick') {
        const shootRange = this.shootingSpot(t, x, z);
        taker = this.bestBy(act.filter((p) => !p.isGK), (p) => (shootRange ? p.a.sho : p.a.pas) - hyp(p.x - x, p.z - z) * (shootRange ? 0.1 : 0.8) + (p.isUser ? 25 : 0));
      } else taker = this.bestBy(act.filter((p) => !p.isGK), (p) => -hyp(p.x - x, p.z - z) + (p.isUser ? 6 : 0));
      if (!taker) taker = act[0];
      const r = { type, team: teamIdx, x, z, taker, readyAt: this.time + (type === 'penalty' ? 2.2 : type === 'throwin' ? 1.0 : 1.6), done: false, wall: [] };
      if (type === 'freekick' && this.shootingSpot(t, x, z)) {
        const o = this.opp(t);
        const gx = this.goalX(t);
        const dx = gx - x, dz = 0 - z, d = hyp(dx, dz);
        const ux = dx / d, uz = dz / d;
        const n = d < 22 ? 4 : 3;
        const wallers = this.active(o).filter((p) => !p.isGK).sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z)).slice(0, n);
        wallers.forEach((p, i) => { const off = (i - (n - 1) / 2) * 0.62; r.wall.push({ p, x: x + ux * 9.15 - uz * off, z: z + uz * 9.15 + ux * off }); });
      }
      this.restart = r;
      if (this.human.mode === 'team' && this.human.side === teamIdx && !taker.isGK) this.ctrl = taker;
      // reposiciona quem está muito longe
      if (type === 'penalty' || type === 'corner') for (const tm of this.teams) for (const p of this.active(tm)) { const tg = this.restartTarget(p); if (hyp(p.x - tg.x, p.z - tg.z) > 25) { p.x = tg.x + this.rng.range(-2, 2); p.z = tg.z + this.rng.range(-2, 2); } }
      if (hyp(taker.x - x, taker.z - z) > 18) { taker.x = x - (this.rel(t, 1)) * 2; taker.z = z * 0.95; }
      for (const tm of this.teams) for (const p of tm.players) { p.pending = null; if (p.anim && !p.anim.celebrate && p.anim.type !== 'celebrate' && !p.anim.keep) p.anim = null; }
    }

    bestBy(list, f) { let b = null, bv = -1e9; for (const p of list) { const v = f(p); if (v > bv) { bv = v; b = p; } } return b; }

    shootingSpot(t, x, z) { const r = this.rel(t, x); return r > P.HL - 32 && Math.abs(z) < 22; }

    // ------------------------------------------------------------ laço principal
    update(realDt) {
      if (this.paused || this.state === 'fulltime' || this.state === 'halftime') return;
      this.acc = (this.acc || 0) + Math.min(realDt, 0.1);
      let n = 0;
      while (this.acc >= STEP && n < 8) { this.step(STEP); this.acc -= STEP; n++; }
    }

    step(dt) {
      this.time += dt; this.stateT += dt;
      const gdt = dt * this.timeScale;
      if (this.state === 'play' || this.state === 'restart') {
        this.clock += gdt;
        if (this.weather) { const ch = FC.Weather.step(this.weather, gdt); this.wet = this.weather.wet; if (ch) this.emit('weather', { kind: ch, wet: Math.round(this.wet * 100) }); }
        this.checkClock();
        if (this.state !== 'play' && this.state !== 'restart') return;
      }
      for (const t of this.teams) for (const p of t.players) {
        if (p.kickCd > 0) p.kickCd -= dt; if (p.tackleCd > 0) p.tackleCd -= dt; if (p.stun > 0) p.stun -= dt;
        if (p.anim) { p.anim.t += dt; if (p.anim.t >= p.anim.dur) p.anim = null; }
      }
      if (this.state === 'intro') this.stepIntro(dt);
      else if (this.state === 'goal') this.stepGoal(dt);
      else if (this.state === 'restart') this.stepRestart(dt);
      else if (this.state === 'play') this.stepPlay(dt, gdt);
      this.movePlayers(dt, gdt);
      if (this.state === 'play') this.stepBall(dt);
      else if (this.state === 'restart') this.placeRestartBall();
      else if (this.state === 'goal') this.stepBall(dt, true);
    }

    checkClock() {
      const end1 = 2700 + this.extra[0], end2 = 5400 + this.extra[1];
      if (this.half === 1 && this.clock >= end1 && this.state === 'play' && !this.dangerous()) {
        this.state = 'halftime'; this.clock = 2700; this.emit('whistle', { kind: 'half' }); this.emit('halftime');
      } else if (this.half === 2 && this.clock >= end2 && this.state === 'play' && !this.dangerous()) {
        this.finish();
      } else if (this.half === 2 && this.clock >= end2 + 120) this.finish();
      else if (this.half === 1 && this.clock >= end1 + 120) { this.state = 'halftime'; this.clock = 2700; this.emit('whistle', { kind: 'half' }); this.emit('halftime'); }
    }
    // fator de poça no ponto (0 = sem poça; só aparecem com gramado bem molhado)
    puddleAt(x, z) {
      if (this.wet < 0.55) return 0;
      const k = (this.wet - 0.55) / 0.45;
      for (const q of this.puddles) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r) return k * (1 - d / q.r * 0.5); }
      return 0;
    }
    dangerous() { const b = this.ball; return Math.abs(b.x) > P.HL - 20 && (b.shot || hyp(b.vx, b.vz) > 12); }

    finish() {
      this.state = 'fulltime'; this.clock = Math.max(this.clock, 5400);
      if (this.opts.knockout && this.score[0] === this.score[1]) this.pen = this.shootout();
      this.emit('whistle', { kind: 'end' }); this.emit('fulltime');
    }

    shootout() {
      const sc = [0, 0];
      const takers = this.teams.map((t) => this.active(t).filter((p) => !p.isGK).sort((a, b) => b.a.sho - a.a.sho));
      const gks = this.teams.map((t) => this.gk(t));
      for (let i = 0; i < 20; i++) {
        for (let s = 0; s < 2; s++) {
          const k = takers[s][i % takers[s].length]; const g = gks[1 - s];
          const pr = U.clamp(0.74 + (k.a.sho - 70) * 0.006 - ((g ? g.a.gk : 50) - 70) * 0.005, 0.45, 0.93);
          if (this.rng() < pr) sc[s]++;
        }
        if (i >= 4 && sc[0] !== sc[1]) break;
        if (i < 4) { const left = 4 - i; if (sc[0] > sc[1] + left || sc[1] > sc[0] + left) break; }
      }
      if (sc[0] === sc[1]) sc[this.rng.int(0, 1)]++;
      return { score: sc, winner: sc[0] > sc[1] ? 0 : 1 };
    }

    resumeSecondHalf() {
      if (this.state !== 'halftime') return;
      this.half = 2; this.clock = 2700;
      this.teams.forEach((t) => { t.dir = -t.dir; });
      for (const t of this.teams) for (const p of t.players) p.stamina = Math.min(1, p.stamina + 0.12);
      this.beginKickoff(1 - this.firstKick, true);
    }

    stepIntro() {
      if (this.stateT > 9) this.beginKickoff(this.half === 1 ? this.firstKick : 1 - this.firstKick, false);
    }

    stepGoal() {
      if (this.stateT > 4.2) {
        const conceding = 1 - this.lastGoalTeam;
        this.beginKickoff(conceding, true);
      }
    }

    // ------------------------------------------------------------ reinícios (bola parada)
    restartTarget(p) {
      const r = this.restart, t = p.team, o = this.opp(t);
      const att = r.team === t.idx;
      if (r.taker === p) {
        if (r.type === 'throwin') return { x: r.x, z: r.z + Math.sign(r.z) * 0.4 };
        if (r.type === 'kickoff') return { x: r.x - t.dir * 0.45, z: r.z };
        if (r.type === 'corner') return { x: r.x + Math.sign(r.x) * 0.6, z: r.z + Math.sign(r.z) * 0.6 };
        const gx = this.goalX(t);
        const dx = r.x - gx, dz = r.z, d = hyp(dx, dz) || 1;
        return { x: r.x + dx / d * 1.3, z: r.z + dz / d * 1.3 };
      }
      if (r.type === 'kickoff') return this.kickoffPos(t, p, att);
      const wall = r.wall.find((w) => w.p === p);
      if (wall) return { x: wall.x, z: wall.z };
      if (p.isGK) {
        if (r.type === 'penalty' && !att) return { x: -this.goalX(t) * 0.995, z: 0 };
        return this.gkTarget(p);
      }
      if (r.type === 'penalty') {
        const gxSign = r.team === t.idx ? t.dir : -t.dir; // gol onde é o pênalti
        const k = t.players.indexOf(p);
        return { x: gxSign * (P.HL - P.BOX_L - 1.2 - (k % 3) * 2.5), z: -18 + (k * 3.7) % 36 };
      }
      if (r.type === 'corner') {
        const gx = Math.sign(r.x) * P.HL;
        const zone = this.cornerZones(Math.sign(r.x), Math.sign(r.z));
        const list = this.active(t).filter((q) => !q.isGK && q !== r.taker);
        if (att) {
          const attackers = list.slice().sort((a, b) => (b.a.phy + b.a.sho) - (a.a.phy + a.a.sho)).slice(0, 5);
          const i = attackers.indexOf(p);
          if (i >= 0) return zone[i];
          const k = list.indexOf(p);
          return { x: gx - Math.sign(r.x) * (24 + (k % 3) * 8), z: -14 + (k * 9) % 28 };
        } else {
          const defs = list.slice().sort((a, b) => (b.a.def + b.a.phy) - (a.a.def + a.a.phy)).slice(0, 7);
          const i = defs.indexOf(p);
          if (i >= 0) { const zz = zone[i % zone.length]; return { x: zz.x + Math.sign(r.x) * 0.9, z: zz.z + (i >= 5 ? (i - 5.5) * 3 : 0.6) }; }
          return { x: gx - Math.sign(r.x) * 30, z: (list.indexOf(p) - 1) * 10 };
        }
      }
      // demais: posição tática com bola no local do reinício
      const tg = this.formationTarget(p, att ? 'att' : 'def');
      // adversários a 9,15 m em faltas
      if (!att && (r.type === 'freekick' || r.type === 'goalkick')) {
        const dx = tg.x - r.x, dz = tg.z - r.z, d = hyp(dx, dz);
        if (d < 9.6) { const k = 9.6 / Math.max(0.1, d); tg.x = r.x + dx * k; tg.z = r.z + dz * k; }
      }
      if (r.type === 'goalkick' && !att && this.inOwnBox(o, tg.x, tg.z)) tg.x = this.w(o, -P.HL + P.BOX_L + 2, 0).x;
      return tg;
    }

    cornerZones(sx, sz) {
      const gx = sx * P.HL;
      return [
        { x: gx - sx * 5, z: sz * 2.2 }, { x: gx - sx * 6.5, z: -sz * 2.8 }, { x: gx - sx * 11, z: 0 },
        { x: gx - sx * 8, z: sz * 6 }, { x: gx - sx * 17, z: -sz * 4 }
      ];
    }

    placeRestartBall() {
      const r = this.restart, b = this.ball;
      if (!r) return;
      b.vx = b.vy = b.vz = 0;
      if (r.type === 'throwin' && r.taker && hyp(r.taker.x - r.x, r.taker.z - r.z) < 1.2) { b.x = r.taker.x; b.z = r.taker.z; b.y = 2.15; }
      else { b.x = r.x; b.z = r.z; b.y = BR; }
    }

    stepRestart() {
      const r = this.restart; if (!r || r.done) return;
      for (const t of this.teams) for (const p of this.active(t)) {
        const tg = this.restartTarget(p);
        p.tx = tg.x; p.tz = tg.z;
        p.sprint = hyp(p.x - tg.x, p.z - tg.z) > 6;
      }
      const tk = r.taker;
      if (!tk || tk.sentOff) { r.taker = this.active(this.teams[r.team])[0]; return; }
      const tg = this.restartTarget(tk);
      const dTaker = hyp(tk.x - tg.x, tk.z - tg.z);
      if (this.time > r.readyAt + 3 && dTaker > 0.8) { tk.x = tg.x; tk.z = tg.z; }
      // encara a direção do jogo
      const gx = this.goalX(tk.team);
      const lookX = r.type === 'throwin' ? -Math.sign(r.z) * 0 + (gx - r.x) * 0.3 : gx - tk.x;
      const lookZ = r.type === 'throwin' ? -Math.sign(r.z) * 10 : -tk.z;
      if (dTaker < 1.2) { const l = hyp(lookX, lookZ) || 1; tk.fx = U.lerp(tk.fx, lookX / l, 0.2); tk.fz = U.lerp(tk.fz, lookZ / l, 0.2); }
      if (this.time < r.readyAt || dTaker > 1.0) return;
      const humanTaker = this.ctrl === tk && this.human.mode !== 'none';
      if (humanTaker) {
        r.waitingHuman = true;
        if (this.time > r.readyAt + 12) { r.waitingHuman = false; this.aiRestart(r); }
        return;
      }
      if (this.time < r.readyAt + 0.5) return;
      this.aiRestart(r);
    }

    aiRestart(r) {
      const tk = r.taker, t = tk.team;
      if (r.type === 'penalty') return this.execRestart({ kind: 'shot', power: 0.75, aimZ: this.rng() < 0.5 ? -1 : 1, aimY: this.rng.range(0.25, 1.6) });
      if (r.type === 'corner') {
        if (this.rng() < 0.85) return this.execRestart({ kind: 'cross' });
      }
      if (r.type === 'freekick' && r.wall.length && this.rng() < 0.65) return this.execRestart({ kind: 'shot', power: 0.5, aimZ: this.rng() < 0.5 ? -1 : 1, aimY: 1.7 });
      if (r.type === 'goalkick') return this.execRestart({ kind: this.rng() < 0.55 ? 'long' : 'pass' });
      if (r.type === 'kickoff') {
        const back = this.active(t).filter((p) => p !== tk && !p.isGK).sort((a, b) => this.rel(t, a.x) - this.rel(t, b.x));
        const target = back.find((p) => this.rel(t, p.x) < -6 && this.rel(t, p.x) > -25) || back[0];
        return this.execRestart({ kind: 'pass', target });
      }
      return this.execRestart({ kind: r.type === 'throwin' ? 'throw' : (this.rng() < 0.25 && this.rel(t, r.x) < 10 ? 'long' : 'pass') });
    }

    // executa a cobrança (AI ou humano)
    execRestart(o) {
      const r = this.restart; if (!r || r.done) return;
      const tk = r.taker; const t = tk.team;
      r.done = true;
      this.state = 'play'; this.stateT = 0;
      const b = this.ball;
      b.owner = tk; b.last = tk; b.lastTeam = t.idx;
      b.throwHold = r.type === 'throwin';
      tk.receiveT = this.time;
      const exempt = r.type === 'throwin' || r.type === 'corner' || r.type === 'goalkick';
      let kind = o.kind;
      if (r.type === 'throwin') kind = 'throw';
      let target = o.target || null;
      if (!target && kind !== 'shot' && kind !== 'cross') target = this.choosePassTarget(tk, kind === 'long', o.dirX, o.dirZ, r.type === 'throwin' ? 28 : 55);
      if (kind === 'cross') target = target || this.crossTarget(tk);
      this.doKick(tk, { kind, target, power: o.power, aimZ: o.aimZ, aimY: o.aimY, restart: r.type, offsideExempt: exempt, immediate: r.type === 'throwin' || r.type === 'penalty' && false });
      if (r.type === 'corner') t.st.corners++;
      if (r.type === 'penalty') this.emit('penaltyKick');
      this.restart = null;
    }

    // ------------------------------------------------------------ jogo corrido
    stepPlay(dt, gdt) {
      const b = this.ball;
      const ownerTeam = b.owner ? b.owner.tIdx : b.lastTeam;
      if (ownerTeam >= 0) this.possT[ownerTeam] += dt;
      // controle humano
      this.humanControl(dt);
      // IA
      if (this.time - this.predT > 0.1) this.predictBall();
      for (const t of this.teams) {
        const chasers = this.chasers(t);
        for (const p of this.active(t)) {
          if (p === this.ctrl && this.human.mode !== 'none' && !this.humanAuto(p)) continue;
          if (p.stun > 0) { p.tx = p.x; p.tz = p.z; continue; }
          if (b.receiver === p && !b.owner && p.stun <= 0) {
            // o destinatário do passe corrige o deslocamento a cada quadro
            this.receiverTarget(p); p.sprint = true;
            continue;
          }
          if (this.time < p.nextThink) continue;
          p.nextThink = this.time + 0.18 + this.rng() * 0.12;
          if (p.hasBall) this.thinkCarrier(p);
          else this.thinkOffBall(p, chasers);
        }
      }
      // substituições automáticas
      const min = this.minute();
      if (this.subMoments.length && min >= this.subMoments[0]) { this.subMoments.shift(); this.aiSubs(); }
      this.pokeChecks(dt);
      for (const t of this.teams) for (const p of t.players) {
        if (!p.pending) continue;
        if (this.time >= p.pending.fireAt) { const k = p.pending; p.pending = null; this.fireKick(p, k); }
      }
    }

    // alvo do destinatário do passe: ponto de interceptação e, com a bola perto, a linha da bola
    receiverTarget(p) {
      const b = this.ball;
      const ic = this.interceptFor(p); p.tx = ic.x; p.tz = ic.z;
      const bv = hyp(b.vx, b.vz), dB = hyp(b.x - p.x, b.z - p.z);
      // passe em profundidade: só entra na linha da bola quando ela já chegou à zona combinada
      if (b.through && this.rel(p.team, b.x) < this.rel(p.team, b.through.x) - 5) return;
      if (bv > 1 && dB < 7 && b.y < 1.6) {
        const ux = b.vx / bv, uz = b.vz / bv;
        const along = Math.max(0, (p.x - b.x) * ux + (p.z - b.z) * uz);
        p.tx = b.x + ux * along; p.tz = b.z + uz * along;
      }
    }

    pokeChecks(dt) {
      const b = this.ball, c = b.owner;
      if (!c || b.hold || b.throwHold || this.state !== 'play') return;
      for (const q of this.active(this.opp(c.team))) {
        if (q.stun > 0 || q.tackleCd > 0) continue;
        const d = hyp(b.x - q.x, b.z - q.z);
        if (d > 0.85) continue;
        const human = q === this.ctrl && this.human.mode !== 'none';
        let rate = 1.5 * (q.a.def / 100) * (c.speed > 6.5 ? 2.3 : c.speed > 4 ? 1.4 : 1) * (1.15 - c.a.dri / 150) * (this.time < c.skillUntil ? 0.3 : 1);
        if (this.ctrl === c) rate *= [0.55, 0.95, 1.2][this.diff];
        if (human) rate *= 0.7;
        if (this.rng() < rate * dt) {
          q.tackleCd = 0.6;
          q.anim = { type: 'tackle', t: 0, dur: 0.4 };
          q.st.tackleOk++; q.st.tackles++;
          if (this.rng() < 0.5) this.gainBall(q, true); else this.knockBall(q, 4);
          c.stun = 0.25;
          if (!c.anim) c.anim = (c.id + q.id) % 2 ? { type: 'stumble', t: 0, dur: 0.7 } : { type: 'shoulder', t: 0, dur: 0.45, side: ((q.x - c.x) * c.fz - (q.z - c.z) * c.fx) > 0 ? 1 : -1 };
          this.emit('tackle', { pid: q.id, ok: true });
          return;
        }
      }
    }

    humanAuto(p) {
      // goleiro humano sem comando usa posicionamento automático
      return p.isGK && this.input.mag < 0.1;
    }

    // ------------------------------------------------------------ previsão da bola
    predictBall() {
      this.predT = this.time;
      const b = this.ball, out = [];
      let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz;
      if (b.owner) { for (let i = 0; i <= 25; i++) out.push({ t: i * 0.1, x: b.owner.x + b.owner.vx * i * 0.1, y: BR, z: b.owner.z + b.owner.vz * i * 0.1 }); this.pred = out; return; }
      const h = 1 / 30;
      for (let i = 0; i <= 25 * 3; i++) {
        if (i % 3 === 0) out.push({ t: i * h, x, y, z });
        if (y > BR + 0.01 || vy > 0.01) { vy -= G * h; vx *= 1 - AIR_DRAG * h; vz *= 1 - AIR_DRAG * h; }
        else { const s = hyp(vx, vz); if (s > 0) { const ns = Math.max(0, s - (ROLL_C + ROLL_A * s) * h); vx *= ns / s; vz *= ns / s; } }
        x += vx * h; y += vy * h; z += vz * h;
        if (y < BR) { y = BR; vy = vy < -1.2 ? -vy * 0.5 : 0; }
      }
      this.pred = out;
    }

    interceptFor(p) {
      const sp = p.maxSpeed(true) * 0.86;
      const b = this.ball;
      const react = b.receiver === p ? 0 : Math.max(0.12, 0.3 - (this.time - b.kickT));
      if (b.receiver === p && b.landing && this.time < b.landing.t - 0.3) {
        // passe longo: o receptor vai ao ponto onde a bola vai cair
        return { x: b.landing.x, z: b.landing.z, t: b.landing.t - this.time, y: 0 };
      }
      const recvCtrl = b.receiver === p && !(this.rel(p.team, b.x) > 25 && this.inBox(p.team, b.x + p.team.dir * 15, 0));
      const aheadOf = b.receiver === p && b.through ? this.rel(p.team, b.through.x) - 5 : -1e9;
      const maxH = p.isGK && this.inOwnBox(p.team, b.x, b.z) ? 2.7 : recvCtrl ? 1.5 : 2.4;
      for (const s of this.pred) {
        if (s.y > maxH) continue;
        if (this.rel(p.team, s.x) < aheadOf) continue;
        const d = Math.max(0, hyp(s.x - p.x, s.z - p.z) - 0.5);
        if (d / sp + react <= s.t + 0.02) return { x: s.x, z: s.z, t: s.t, y: s.y };
      }
      const l = this.pred[this.pred.length - 1];
      return { x: l.x, z: l.z, t: hyp(l.x - p.x, l.z - p.z) / sp + 2.5, y: l.y };
    }

    chasers(t) {
      const b = this.ball;
      if (b.hold) return [];
      if (b.owner && b.owner.tIdx === t.idx) return [];
      if (b.owner) {
        // pressão no portador
        const carrier = b.owner;
        const act = this.active(t).filter((p) => !p.isGK);
        act.sort((a, c) => hyp(a.x - carrier.x, a.z - carrier.z) - hyp(c.x - carrier.x, c.z - carrier.z));
        const n = t.tactics.pressing >= 2 || (t.tactics.pressing >= 1 && this.rel(t, carrier.x) < -18) ? 2 : 1;
        const res = act.slice(0, n).map((p) => ({ p, x: carrier.x, z: carrier.z, press: true }));
        if (this.human.mode === 'team' && this.human.side === t.idx && this.input.cover) {
          const helper = act.find((p) => p !== this.ctrl);
          if (helper && !res.find((o) => o.p === helper)) res.push({ p: helper, x: carrier.x + carrier.vx * 0.3, z: carrier.z + carrier.vz * 0.3, press: true });
        }
        if (t.tactics.pressing === 0 && this.rel(t, carrier.x) > 5) return res.slice(0, 1).filter((o) => hyp(o.p.x - carrier.x, o.p.z - carrier.z) < 12);
        return res;
      }
      // bola solta: quem chega primeiro
      if (b.hold) return [];
      let best = null, bt = 1e9, second = null, st = 1e9;
      for (const p of this.active(t)) {
        if (p.stun > 0) continue;
        if (p.isGK && !this.inOwnBox(t, this.pred[Math.min(10, this.pred.length - 1)].x, this.pred[Math.min(10, this.pred.length - 1)].z)) continue;
        const ic = this.interceptFor(p);
        const tt = ic.t + (b.receiver === p ? -0.6 : 0);
        if (tt < bt) { second = best; st = bt; best = { p, x: ic.x, z: ic.z, t: tt }; bt = tt; }
        else if (tt < st) { second = { p, x: ic.x, z: ic.z, t: tt }; st = tt; }
      }
      const res = best ? [best] : [];
      if (second && st < bt + 0.8 && b.receiver !== second.p) res.push(second);
      if (b.receiver && b.receiver.team === t && !res.find((r) => r.p === b.receiver)) { const ic = this.interceptFor(b.receiver); res.push({ p: b.receiver, x: ic.x, z: ic.z, t: ic.t }); }
      return res;
    }

    offsideLine(t) {
      // linha do penúltimo defensor adversário (em coordenadas relativas de t)
      const o = this.opp(t);
      const xs = this.active(o).map((p) => this.rel(t, p.x)).sort((a, b) => b - a);
      const second = xs.length > 1 ? xs[1] : P.HL;
      return Math.max(second, this.rel(t, this.ball.x), 0);
    }

    phase(t) {
      const b = this.ball;
      if (b.owner) return b.owner.tIdx === t.idx ? 'att' : 'def';
      if (b.lastTeam === t.idx && (b.receiver || this.time - b.kickT < 1.2)) return 'att';
      if (b.lastTeam >= 0 && b.lastTeam !== t.idx && (b.receiver || this.time - b.kickT < 1.2)) return 'def';
      return 'loose';
    }

    formationTarget(p, phaseOverride) {
      const t = p.team, b = this.ball;
      if (p.isGK) return this.gkTarget(p);
      const s = t.slots[p.slot] || ['CM', 0, 0];
      const ph = phaseOverride || this.phase(t);
      const att = ph === 'att';
      const bx = this.rel(t, b.x), bz = this.relZ(t, b.z);
      const ment = (t.tactics.mentality - 1) * 5.5, press = (t.tactics.pressing - 1) * 3.5;
      let depth, center, width, zs;
      if (att) { depth = 46; center = U.clamp(bx * 0.62 + 4 + ment, -20, 25); width = 30; zs = bz * 0.16; }
      else { depth = 33; center = U.clamp(bx * 0.6 - 8 + ment * 0.6 + press, -34, 10); width = 21; zs = bz * 0.4; }
      let bxs = s[1];
      if (p.instr === 'def') bxs -= 0.3;
      if (p.instr === 'att' && att) bxs += 0.3;
      let rx = center + bxs * depth / 2;
      let rz = s[2] * width + zs;
      if (att) {
        if (p.group === 'FW' || (p.instr === 'run')) {
          const line = this.offsideLine(t);
          if (this.time < p.runUntil) rx = Math.min(line + 9, P.HL - 6);
          else rx = Math.min(rx, line - 0.8);
        }
        if (p.wide) rz = Math.sign(s[2] || 1) * Math.max(Math.abs(rz), 24);
      } else {
        if (p.group === 'DF') rx = Math.min(rx, bx - 2);
        rx = Math.max(rx, -P.HL + 4);
      }
      rx = U.clamp(rx, -P.HL + 3, P.HL - 3);
      rz = U.clamp(rz, -P.HW + 1.5, P.HW - 1.5);
      return this.w(t, rx, rz);
    }

    gkTarget(p) {
      const t = p.team, b = this.ball;
      const gx = -this.goalX(t);
      const bx = b.x, bz = b.z;
      const dx = bx - gx, dz = bz, d = hyp(dx, dz) || 1;
      let off = d > 40 ? 9 : U.clamp(d * 0.1 + 0.6, 0.8, 4.5);
      if (this.rel(t, bx) > 10) off = U.clamp(14 + this.rel(t, bx) * 0.2, 10, 20);
      let x = gx + (dx / d) * off, z = (dz / d) * off;
      z = U.clamp(z, -P.GW - 1.5, P.GW + 1.5);
      return { x, z };
    }

    thinkOffBall(p, chasers) {
      const t = p.team, b = this.ball;
      const ch = chasers.find((c) => c.p === p);
      p.sprint = false;
      if (b.hold && b.owner && b.owner.tIdx !== t.idx) { const tg = this.formationTarget(p, 'def'); p.tx = tg.x; p.tz = tg.z; return; }
      if (ch) {
        p.tx = ch.x; p.tz = ch.z; p.sprint = true;
        if (ch.press && b.owner) {
          const carrier = b.owner; const gx = -this.goalX(t);
          const dx = gx - carrier.x, dz = -carrier.z, d = hyp(dx, dz) || 1;
          const dist = hyp(p.x - carrier.x, p.z - carrier.z);
          p.tx = carrier.x + dx / d * (dist > 3 ? 1.6 : 0.7) + carrier.vx * 0.2; p.tz = carrier.z + dz / d * (dist > 3 ? 1.6 : 0.7) + carrier.vz * 0.2;
          p.sprint = dist > 2.5;
          if (dist < 1.6 && p.tackleCd <= 0 && !carrier.isGK) {
            const rate = (0.22 + t.tactics.pressing * 0.08) * (this.opp(t) === this.teams[this.human.side] && this.human.mode !== 'none' ? [0.55, 0.85, 1.15][this.diff] : 1);
            if (this.rng() < rate) this.tackle(p, false);
          }
        }
        return;
      }
      const ph = this.phase(t);
      if (p.isGK) { const g = this.gkTarget(p); p.tx = g.x; p.tz = g.z; this.gkThink(p); return; }
      // defensor próximo e bem posicionado combate o portador que invade sua zona
      if (b.owner && b.owner.tIdx !== t.idx && !b.hold) {
        const c = b.owner, dc = hyp(c.x - p.x, c.z - p.z);
        const goalSide = this.rel(t, p.x) < this.rel(t, c.x) + 0.5;
        const engageR = p.group === 'DF' || p.role === 'DM' ? 7.5 : 4.5;
        if (dc < engageR && goalSide && this.rel(t, c.x) < 15) {
          const gx = -this.goalX(t); const dx = gx - c.x, dz = -c.z, d = hyp(dx, dz) || 1;
          p.tx = c.x + dx / d * 1.1 + c.vx * 0.25; p.tz = c.z + dz / d * 1.1 + c.vz * 0.25; p.sprint = dc > 2;
          if (dc < 1.6 && p.tackleCd <= 0) {
            const rate = 0.3 * (this.isHumanOpp(t) ? [0.6, 0.9, 1.2][this.diff] : 1);
            if (this.rng() < rate) this.tackle(p, false);
          }
          return;
        }
      }
      let tg = this.formationTarget(p, ph === 'loose' ? null : ph);
      if (ph === 'att' && b.owner && b.owner.tIdx === t.idx) {
        const carrier = b.owner;
        // apoio: os mais próximos oferecem linha de passe
        const near = this.active(t).filter((q) => q !== carrier && !q.isGK).sort((a, c) => hyp(a.x - carrier.x, a.z - carrier.z) - hyp(c.x - carrier.x, c.z - carrier.z));
        const near0 = near;
        const k = near.indexOf(p);
        if (k >= 0 && (k < 2 || (k === 2 && p.group !== 'FW')) && this.time > p.runUntil) {
          // v8.0: as companheiras mais próximas procuram ESPAÇO de verdade — testam alguns pontos ao redor da posição de
          // apoio e ficam onde a linha de passe está limpa e as adversárias estão mais longe (reavalia a cada ~0,6 s)
          if (!p.space || this.time > p.space.t || p.space.c !== carrier) {
            const side = k === 0 ? 1 : k === 1 ? -1 : (p.z > carrier.z ? 1 : -1);
            const fwd = this.rel(t, carrier.x) < 30 ? (k === 2 ? 14 : 7) : 2;
            const bx = carrier.x + t.dir * fwd, bz = carrier.z + side * 11 * (Math.abs(carrier.z) > 24 ? -Math.sign(carrier.z) * side : 1);
            const base = { x: U.lerp(tg.x, bx, 0.55), z: U.clamp(U.lerp(tg.z, bz, 0.55), -32, 32) };
            const opp = this.active(this.opp(t));
            let best = base, bs = 1e9;
            for (const [ox, oz] of [[0, 0], [5, 0], [-4, 0], [0, 5], [0, -5], [4, 4], [4, -4], [-3, 5], [-3, -5]]) {
              const cx = U.clamp(base.x + ox * t.dir, -P.HL + 3, P.HL - 3), cz = U.clamp(base.z + oz, -P.HW + 2, P.HW - 2);
              if (this.rel(t, cx) > this.offsideLine(t) - 0.5) continue;    // não se coloca em impedimento
              let near = 99; for (const q of opp) near = Math.min(near, hyp(q.x - cx, q.z - cz));
              let mate = 99; for (const q of near0) if (q !== p) mate = Math.min(mate, hyp(q.x - cx, q.z - cz));
              const dc = hyp(cx - carrier.x, cz - carrier.z);
              const sc = this.passRisk(carrier, cx, cz, false, p) * 3 + Math.max(0, 6 - near) * 0.6 + Math.max(0, 7 - mate) * 0.5 + Math.max(0, dc - 24) * 0.15 + Math.max(0, 6 - dc) * 0.5 + hyp(ox, oz) * 0.05;
              if (sc < bs) { bs = sc; best = { x: cx, z: cz }; }
            }
            p.space = { x: best.x, z: best.z, t: this.time + 0.5 + this.rng() * 0.3, c: carrier };
          }
          tg = { x: p.space.x, z: p.space.z };
        }
        // infiltrações
        const runner = p.group === 'FW' || p.instr === 'run' || (p.wide && p.group !== 'DF' && this.rng() < 0.3);
        if (runner && this.time > p.runUntil + 2.5 && this.rel(t, carrier.x) > -15 && this.rng() < (p.instr === 'run' ? 0.25 : 0.12)) {
          p.runUntil = this.time + 2.6; p.sprint = true;
        }
        if (this.time < p.runUntil) p.sprint = true;
      } else if (ph === 'def' || ph === 'loose') {
        // marcação: zona ou individual
        const o = this.opp(t);
        const opps = this.active(o).filter((q) => !q.isGK);
        let mark = null;
        if ((t.tactics.marking === 1 || p.instr === 'mark') && p.group !== 'FW') {
          if (!p.markId || !opps.find((q) => q.id === p.markId)) {
            const taken = new Set(this.active(t).filter((q) => q !== p && q.markId).map((q) => q.markId));
            const c = opps.filter((q) => !taken.has(q.id)).sort((a, c2) => hyp(a.x - tg.x, a.z - tg.z) - hyp(c2.x - tg.x, c2.z - tg.z))[0];
            p.markId = c ? c.id : null;
          }
          mark = opps.find((q) => q.id === p.markId);
          if (mark && this.rel(t, mark.x) > 10 && p.group === 'MF') mark = null;
        } else if (p.group === 'DF' || p.role === 'DM') {
          let bd = 9;
          for (const q of opps) { const d = hyp(q.x - tg.x, q.z - tg.z); if (d < bd && this.rel(t, q.x) < 12) { bd = d; mark = q; } }
        }
        if (mark) {
          const gx = -this.goalX(t); const dx = gx - mark.x, dz = -mark.z, d = hyp(dx, dz) || 1;
          const db = hyp(mark.x - b.x, mark.z - b.z);
          const tight = db < 12 ? 1.5 : db < 25 ? 2.8 : 4.5;
          tg = { x: mark.x + dx / d * tight, z: mark.z + dz / d * tight };
          if (this.rel(t, b.x) < -20) p.sprint = hyp(p.x - tg.x, p.z - tg.z) > 4;
        }
      }
      // v8.0: espaçamento — longe da jogada, o alvo se afasta das companheiras próximas (sem grupinhos); a formação continua mandando
      if (hyp(tg.x - b.x, tg.z - b.z) > 9 && !(this.time < p.runUntil) && !(ph === 'att' && p.group === 'FW')) {
        let px = 0, pz = 0;
        for (const q of t.players) {
          if (q === p || q.sentOff || q.isGK) continue;
          const dx = tg.x - q.x, dz = tg.z - q.z, d = hyp(dx, dz);
          if (d < 6.5 && d > 0.01) { const f = (6.5 - d) / 6.5; px += dx / d * f * 3.2; pz += dz / d * f * 3.2; }
        }
        tg = { x: U.clamp(tg.x + px, -P.HL + 3, P.HL - 3), z: U.clamp(tg.z + pz, -P.HW + 1.5, P.HW - 1.5) };
      }
      p.tx = tg.x; p.tz = tg.z;
      if (!p.sprint) p.sprint = hyp(p.x - tg.x, p.z - tg.z) > 12;
    }

    gkThink(p) {
      const b = this.ball, t = p.team;
      // sai do gol no 1x1
      if (b.owner && b.owner.tIdx !== t.idx && this.inOwnBox(t, b.owner.x, b.owner.z)) {
        const c = b.owner; const d = hyp(c.x - p.x, c.z - p.z);
        const defBetween = this.active(t).some((q) => q !== p && U.segDist(q.x, q.z, c.x, c.z, -this.goalX(t), 0).d < 1.5);
        if (!defBetween && d < 14) {
          p.tx = c.x; p.tz = c.z; p.sprint = true;
          if (d < 1.7 && p.tackleCd <= 0 && this.rng() < 0.45) this.tackle(p, true);
        }
      }
    }

    // ------------------------------------------------------------ decisão do portador da bola (IA)
    thinkCarrier(p) {
      const t = p.team, b = this.ball, o = this.opp(t);
      if (p.pending || p.kickCd > 0) return;
      if (this.time - p.receiveT < 0.22 + (1 - p.a.pas / 100) * 0.2) { this.setDribble(p); return; }
      if (b.hold && p.isGK) {
        if (this.time - p.receiveT < this.rng.range(1.0, 1.8)) { p.tx = p.x; p.tz = p.z; return; }
        b.hold = false;
        const kind = this.rng() < 0.5 ? 'throw' : 'long';
        const tg = this.choosePassTarget(p, kind === 'long', null, null, kind === 'throw' ? 35 : 60);
        this.doKick(p, { kind: kind === 'throw' ? 'gkthrow' : 'long', target: tg });
        return;
      }
      const opps = this.active(o);
      let pressure = 99;
      for (const q of opps) pressure = Math.min(pressure, hyp(q.x - p.x, q.z - p.z));
      const rx = this.rel(t, p.x);
      const gx = this.goalX(t);
      const dG = hyp(gx - p.x, p.z);
      const noise = [0.35, 0.22, 0.12][this.diff] * (t.idx === this.human.side && this.human.mode !== 'none' ? 1 : 1);
      const opts = [];
      // chute
      if (dG < 30 && rx > 0) {
        const a1 = Math.atan2(P.GW - p.z, gx - p.x), a2 = Math.atan2(-P.GW - p.z, gx - p.x);
        const ang = Math.abs(U.wrapAngle(a1 - a2));
        let blockers = 0;
        for (const q of opps) { if (q.isGK) continue; const s = U.segDist(q.x, q.z, p.x, p.z, gx, 0); if (s.d < 1.1 && s.t < 0.9) blockers++; }
        let sc = ang * 2.2 + (30 - dG) / 30 * 0.7 + (this.inBox(t, p.x, p.z) ? 0.25 : 0) - blockers * 0.32;
        sc *= 0.55 + p.a.sho / 160;
        if (dG < 11) sc += 0.4;
        if (dG < 25) sc += 0.15;
        opts.push({ k: 'shot', sc });
      }
      // passes
      const userBias = this.userP && this.userP.team === t && this.userP !== p ? (this.time - this.callPassT < 1.6 ? 1.2 : 0.18) : 0;
      for (const q of this.active(t)) {
        if (q === p || q.sentOff) continue;
        const d = hyp(q.x - p.x, q.z - p.z);
        if (d < 5 || d > 52) continue;
        if (q.isGK && rx > -25) continue;
        const lead = this.time < q.runUntil ? 5 : 0.5;
        const tx = q.x + t.dir * lead, tz = q.z;
        let open = 99; for (const r of opps) open = Math.min(open, hyp(r.x - tx, r.z - tz));
        const prog = this.rel(t, tx) - rx;
        const gRisk = d <= 34 ? this.passRisk(p, tx, tz, false) : 9;
        const lRisk = d > 14 ? this.passRisk(p, tx, tz, true, q) : 9;
        const lofted = lRisk + 0.25 < gRisk;
        const risk = lofted ? lRisk : gRisk;
        const riskW = rx > 20 ? 0.45 : rx > 0 ? 0.55 : 0.7;
        let sc = 0.3 + prog * (rx > -10 ? 0.032 : 0.022) + Math.min(open, 8) * 0.04 - risk * riskW - (d > 30 ? (d - 30) * 0.012 : 0);
        if (this.inBox(t, tx, tz)) sc += 0.18;
        if (this.time < q.runUntil && this.rel(t, tx) < this.offsideLine(t) + 0.5) sc += 0.25;
        if (q.isUser) sc += userBias;
        if (q.isUser && this.callThrough && this.time - this.callPassT < 1.6 && !lofted) { opts.push({ k: 'throughCall', q, sc: sc + 0.1 }); continue; }
        if (lofted) sc -= 0.08;
        if (pressure < 2 && prog < 0) sc += 0.1;
        if (q.isGK) sc -= 0.25;
        opts.push({ k: lofted ? 'long' : 'pass', q, sc });
      }
      // condução
      let space = 99;
      for (const q of opps) {
        const dx = q.x - p.x, dz = q.z - p.z; const along = dx * t.dir;
        if (along > -1 && along < 9) space = Math.min(space, hyp(dx, dz));
      }
      let dsc = 0.32 + (space > 6 ? 0.42 : space > 3.5 ? 0.14 : -0.28) + (p.a.dri - 65) / 220 + (rx > -5 && rx < 35 ? 0.12 : 0) + (p.group === 'FW' ? 0.08 : 0);
      if (rx > P.HL - 8 && Math.abs(p.z) < 10) dsc -= 0.3;
      opts.push({ k: 'dribble', sc: dsc });
      // cruzamento
      if (rx > 22 && Math.abs(p.z) > 12) {
        const inBox = this.active(t).filter((q) => q !== p && this.inBox(t, q.x, q.z)).length;
        opts.push({ k: 'cross', sc: 0.35 + inBox * 0.14 + (p.a.pas - 65) / 250 });
      }
      // afastar
      if (rx < -30 && pressure < 2.2 && p.group === 'DF') opts.push({ k: 'clear', sc: 0.55 });
      // drible curto contra marcação
      if (pressure < 1.8 && p.a.dri > 70 && this.time > p.skillUntil + 1.5) opts.push({ k: 'skill', sc: 0.25 + (p.a.dri - 70) / 60 });
      for (const op of opts) op.sc += (this.rng() - 0.5) * noise * 2;
      opts.sort((a, c) => c.sc - a.sc);
      const best = opts[0];
      if (!best) return;
      if (best.k === 'shot') this.doKick(p, { kind: 'shot', power: dG < 16 ? this.rng.range(0.25, 0.6) : this.rng.range(0.6, 0.95), aimZ: this.aiAimSide(p), aimY: this.rng.range(0.2, 1.7) });
      else if (best.k === 'throughCall') this.doKick(p, { kind: 'through', target: best.q });
      else if (best.k === 'pass' && this.throughOk(p, best.q)) this.doKick(p, { kind: 'through', target: best.q });
      else if (best.k === 'pass' || best.k === 'long') this.doKick(p, { kind: best.k, target: best.q });
      else if (best.k === 'cross') this.doKick(p, { kind: 'cross', target: this.crossTarget(p) });
      else if (best.k === 'clear') this.doKick(p, { kind: 'clear' });
      else if (best.k === 'skill') { this.skillMove(p); }
      else this.setDribble(p);
    }

    passRisk(p, tx, tz, lofted, recvP) {
      const o = this.opp(p.team); const d = hyp(tx - p.x, tz - p.z);
      let risk = 0;
      if (!lofted) {
        const vAvg = 14;
        for (const q of this.active(o)) {
          const s = U.segDist(q.x, q.z, p.x, p.z, tx, tz);
          if (s.t < 0.04) continue;
          const tBall = s.t * d / vAvg;
          const tOpp = Math.max(0, s.d - 0.55) / 6.5 + 0.35;
          const margin = tOpp - tBall;
          if (margin < 0) risk += 1; else if (margin < 0.3) risk += (0.3 - margin) / 0.3 * 0.5;
        }
      } else {
        const T = 0.85 + d * 0.026;
        const recv = recvP || null;
        const tRecv = recv ? Math.max(0, hyp(recv.x - tx, recv.z - tz) - 1) / 7 + 0.1 : T;
        for (const q of this.active(o)) {
          const dq = hyp(q.x - tx, q.z - tz);
          const tOpp = Math.max(0, dq - 1.2) / 7 + 0.3;
          const lim = Math.max(tRecv, T * 0.85) + 0.25;
          if (tOpp < lim) risk += (lim - tOpp) / lim * 1.2;
        }
        risk += 0.2;
      }
      return risk;
    }

    aiAimSide(p) {
      const g = this.gk(this.opp(p.team));
      if (!g) return this.rng() < 0.5 ? -1 : 1;
      return g.z > 0 ? -1 : 1;
    }

    setDribble(p) {
      const t = p.team, o = this.opp(t);
      const gx = this.goalX(t);
      let best = null, bs = -1e9;
      const base = Math.atan2(gx - p.x, -p.z * 0.6);
      for (let k = -4; k <= 4; k++) {
        const ang = base + k * 0.32;
        const dx = Math.sin(ang), dz = Math.cos(ang);
        let sc = (dx * t.dir) * 1.2 - Math.abs(k) * 0.05;
        for (const q of this.active(o)) {
          const px = p.x + dx * 4, pz = p.z + dz * 4;
          const d = hyp(q.x - px, q.z - pz);
          if (d < 5) sc -= (5 - d) * 0.35;
        }
        const ez = p.z + dz * 6; if (Math.abs(ez) > P.HW - 2) sc -= 2;
        if (p.wide && this.rel(t, p.x) < 25) sc += dx * t.dir > 0.85 ? 0.3 : 0;
        if (sc > bs) { bs = sc; best = { dx, dz }; }
      }
      p.dribDirX = best.dx; p.dribDirZ = best.dz;
      p.tx = p.x + best.dx * 6; p.tz = p.z + best.dz * 6;
      p.sprint = bs > 0.5;
    }

    skillMove(p) {
      p.skillUntil = this.time + 0.7;
      const side = this.rng() < 0.5 ? -1 : 1;
      const t = p.team;
      p.dribDirX = t.dir * 0.75; p.dribDirZ = side * 0.66;
      p.tx = p.x + p.dribDirX * 5; p.tz = p.z + p.dribDirZ * 5;
      p.anim = this.skillAnim(p, side);
      p.sprint = true;
      this.emit('skill', { pid: p.id });
    }

    // drible conforme a situação: em velocidade toque longo; parado pedalada, corte ou finta de corpo
    skillAnim(p, side) {
      if (p.speed > 6) return { type: 'speedDribble', t: 0, dur: 0.55, side };
      const r = this.rng();
      const type = r < 0.34 ? 'stepover' : r < 0.72 ? 'cut' : 'feint';
      return { type, t: 0, dur: type === 'stepover' ? 0.75 : 0.6, side };
    }

    crossTarget(p) {
      const t = p.team;
      const inBox = this.active(t).filter((q) => q !== p && this.inBox(t, q.x, q.z) && !q.isGK);
      if (inBox.length && this.rng() < 0.75) {
        const q = this.bestBy(inBox, (q2) => q2.a.phy + q2.a.sho - hyp(q2.x - p.x, q2.z - p.z) * 0.5 + (q2.isUser ? 30 : 0) + this.rng() * 20);
        return { x: q.x + t.dir * 1, z: q.z };
      }
      const far = -Math.sign(p.z) * this.rng.range(0, 5);
      return { x: this.goalX(t) - t.dir * this.rng.range(6, 11), z: far };
    }

    // compatibilidade: devolve só o alvo
    choosePassTarget(p, lofted, dirX, dirZ, maxD) {
      return this.selectPass(p, lofted ? 'long' : 'pass', dirX, dirZ, maxD).target;
    }

    passAssist(p) {
      const human = this.ctrl === p && this.human.mode !== 'none';
      return human ? (this.opts.passAssist == null ? 1 : this.opts.passAssist) : 2;
    }

    // Seleção do passe: só companheiros; considera direção do joystick, distância,
    // ângulo, adversários na linha e marcação do receptor.
    // kind: 'pass' (curto), 'long' (longo) ou 'through' (profundidade)
    selectPass(p, kind, dirX, dirZ, maxD) {
      const t = p.team, o = this.opp(t);
      const assist = this.passAssist(p);
      const hasDir = dirX != null && hyp(dirX, dirZ) > 0.2;
      const dl = hasDir ? hyp(dirX, dirZ) : 1;
      const ux = hasDir ? dirX / dl : t.dir, uz = hasDir ? dirZ / dl : 0;
      const minCos = hasDir ? [0.9, 0.62, 0.38][assist] : -1;
      const band = kind === 'long' ? [18, 50, 65] : kind === 'through' ? [8, 32, 45] : [4, 24, 36];
      const lim = Math.min(maxD || 99, band[2]);
      const opps = this.active(o);
      let best = null, bs = -1e9, bestPoint = null;
      for (const q of this.active(t)) {
        if (q === p) continue; // apenas companheiros (adversários nunca entram na lista)
        let tx = q.x, tz = q.z;
        if (kind === 'through') {
          if (q.isGK || this.rel(t, q.x) < this.rel(t, p.x) - 2) continue;
          const pt = this.throughPoint(p, q);
          tx = pt.x; tz = pt.z;
        }
        const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
        if (d < 3 || d > lim) continue;
        const cos = (dx * ux + dz * uz) / d;
        if (hasDir && cos < minCos) continue;
        let sc = hasDir ? cos * (assist === 0 ? 6 : 3.2) : (this.rel(t, tx) - this.rel(t, p.x)) * 0.03;
        if (d < band[0]) sc -= (band[0] - d) * 0.12;
        if (d > band[1]) sc -= (d - band[1]) * 0.08;
        const risk = this.passRisk(p, tx, tz, kind === 'long', q);
        sc -= risk * (assist === 2 ? 0.9 : 0.5);
        let open = 99; for (const r of opps) open = Math.min(open, hyp(r.x - q.x, r.z - q.z));
        sc += Math.min(open, 8) * 0.06;
        if (q.isGK) sc -= this.rel(t, p.x) > -30 ? 3 : 0.6;
        if (sc > bs) { bs = sc; best = q; bestPoint = kind === 'through' ? { x: tx, z: tz } : null; }
      }
      if (best && hasDir && assist === 0) {
        // manual: direção exata do joystick, distância do companheiro escolhido
        const d = hyp(best.x - p.x, best.z - p.z);
        return { target: { x: U.clamp(p.x + ux * d, -P.HL, P.HL), z: U.clamp(p.z + uz * d, -P.HW + 0.6, P.HW - 0.6), space: true, near: best }, kind };
      }
      if (best) return { target: best, kind, point: bestPoint };
      if (hasDir) {
        const dist = kind === 'long' ? 30 : kind === 'through' ? 22 : 14;
        return { target: { x: U.clamp(p.x + ux * dist, -P.HL, P.HL), z: U.clamp(p.z + uz * dist, -P.HW + 1, P.HW - 1), space: true }, kind };
      }
      const any = this.active(t).filter((q) => q !== p).sort((a, c) => hyp(a.x - p.x, a.z - p.z) - hyp(c.x - p.x, c.z - p.z));
      return { target: any[0] || { x: p.x + t.dir * 10, z: p.z, space: true }, kind: 'pass' };
    }

    // a IA só enfia a bola quando há espaço real e o atacante já está infiltrando
    throughOk(p, q) {
      const t = p.team;
      if (q.isGK || this.time >= q.runUntil || this.rel(t, q.x) <= this.rel(t, p.x) + 3) return false;
      const pt = this.throughPoint(p, q);
      if (this.rel(t, pt.x) - this.rel(t, q.x) < 7) return false;
      return this.passRisk(p, pt.x, pt.z, false) < 0.25 && this.rng() < 0.6;
    }

    // ponto no espaço à frente do companheiro para o passe em profundidade
    throughPoint(p, q) {
      const t = p.team;
      let dx = t.dir * 0.85 + (q.speed > 1 ? q.vx / q.speed * 0.15 : 0);
      let dz = (q.speed > 1 ? q.vz / q.speed * 0.25 : 0) - Math.sign(q.z) * (Math.abs(q.z) > 22 ? 0.25 : 0);
      const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
      let space = 14;
      for (const r of this.active(this.opp(t))) {
        const along = (r.x - q.x) * dx + (r.z - q.z) * dz;
        const side = Math.abs(-(r.x - q.x) * dz + (r.z - q.z) * dx);
        if (along > 0 && side < 4 && !r.isGK) space = Math.min(space, along - 1.5);
      }
      // escolhe a distância à frente em que bola e atacante chegam juntos,
      // com a bola chegando na velocidade da corrida (o atacante domina sem parar)
      const vr = q.maxSpeed(true) * 0.9, lim = P.HL - 4;
      const maxLead = U.clamp(space, 4, 16);
      let best = null;
      for (let L = 4; L <= maxLead + 0.01; L += 0.5) {
        const x = U.clamp(q.x + dx * L, -lim, lim), z = U.clamp(q.z + dz * L, -P.HW + 2, P.HW - 2);
        const d = hyp(x - p.x, z - p.z);
        const v0 = Math.min(24, groundSpeedFor(d, Math.min(vr, 8)));
        const tb = rollTime(d, v0) + 0.13, tr = hyp(x - q.x, z - q.z) / vr + 0.3;
        const err = Math.abs(tb - tr) + (tb < tr - 0.15 ? 1 : 0);
        if (!best || err < best.err) best = { x, z, v0, err };
      }
      return best;
    }

    // ------------------------------------------------------------ chutes, passes e cabeçadas
    doKick(p, k) {
      if (p.pending) return;
      let wind = k.kind === 'shot' ? 0.2 : k.kind === 'throw' || k.kind === 'gkthrow' ? 0.32 : k.kind === 'header' ? 0 : 0.13;
      let animT = k.kind === 'shot' ? 'shoot' : k.kind === 'throw' ? 'throw' : k.kind === 'gkthrow' ? 'gkthrow' : k.kind === 'header' ? 'header' : k.kind === 'cross' || k.kind === 'long' || k.kind === 'clear' ? 'longpass' : 'pass';
      const b = this.ball;
      if (k.kind === 'shot') {
        const gx = this.goalX(p.team), dG = hyp(gx - p.x, p.z);
        const facing = ((gx - p.x) * p.fx + (0 - p.z) * p.fz) / (dG || 1);
        const g = this.gk(this.opp(p.team));
        if (b.y > 1.25 && b.y < 2.4 && facing < -0.2) animT = 'bicycle';
        else if (b.y > 0.35) animT = 'volley';
        else if (g && !k.restart && Math.abs(g.x - gx) > 8 && dG > 12 && dG < 26 && hyp(g.x - p.x, g.z - p.z) < dG * 0.6 && hyp(g.x - p.x, g.z - p.z) > 4 && Math.abs(g.z - p.z) < 3) { animT = 'chip'; k.chip = true; }
      } else if (k.kind === 'cross') animT = 'cross';
      else if ((k.kind === 'pass' || k.kind === 'through') && k.target && k.target.team) {
        const dx = k.target.x - p.x, dz = k.target.z - p.z, dl = hyp(dx, dz) || 1;
        if ((dx * p.fx + dz * p.fz) / dl < -0.45 && dl < 14 && !k.restart) animT = 'heel';
      }
      if (p.isGK && b.hold && k.kind !== 'gkthrow' && k.kind !== 'throw') animT = 'gkpunt';
      // de primeira: bola acabou de chegar, quase sem preparação
      const first = !k.restart && k.kind !== 'header' && this.time - (p.receiveT || -9) < 0.35;
      // (só muda a animação: a física do chute de primeira é a mesma)
      p.anim = { type: animT, t: 0, dur: wind + 0.3, hit: wind, first, power: k.power == null ? 0.55 : k.power, kind: k.kind };
      if (wind === 0) return this.fireKick(p, k);
      p.pending = Object.assign({ fireAt: this.time + wind }, k);
      // v8.0: o corpo se posiciona para o passe/chute durante a preparação (vira para o alvo antes do contato)
      let ax = null, az = null;
      if (k.kind === 'shot') { ax = this.goalX(p.team); az = k.aimZ != null ? k.aimZ * P.GW * 0.8 : 0; }
      else if (k.point) { ax = k.point.x; az = k.point.z; }
      else if (k.target) { ax = k.target.x; az = k.target.z; }
      if (ax != null) {
        const dx = ax - p.x, dz = az - p.z, dl = hyp(dx, dz);
        // calcanhar e reposições de mão não giram o corpo
        if (dl > 1 && animT !== 'heel' && animT !== 'bicycle' && !p.isGK) { p.pending.aimX = dx / dl; p.pending.aimZ = dz / dl; }
      }
      p.tx = p.x + p.fx * 0.5; p.tz = p.z + p.fz * 0.5; p.sprint = false;
    }

    fireKick(p, k) {
      const b = this.ball, t = p.team;
      const isHeader = k.kind === 'header';
      if (!isHeader && b.owner !== p) return; // perdeu a bola antes do chute
      const fromHands = k.kind === 'throw' || k.kind === 'gkthrow';
      b.owner = null; b.hold = false; b.throwHold = false; b.last = p; b.lastTeam = t.idx; b.kickT = this.time; b.through = null; b.landing = null; b.lastLofted = false; b.shot = null; b.receiver = null; b.curve = 0; b.passer = null;
      if (!isHeader) { b.x = p.x + p.fx * 0.45; b.z = p.z + p.fz * 0.45; b.y = fromHands ? 2.1 : BR; }
      p.kickCd = 0.35; p.ctrlCd = this.time + 0.3;
      const fat = 0.85 + 0.15 * p.stamina;
      let press = 99; for (const q of this.active(this.opp(t))) press = Math.min(press, hyp(q.x - p.x, q.z - p.z));
      const pf = press < 1.5 ? 1.5 : press < 3 ? 1.2 : 1;
      const human = this.ctrl === p && this.human.mode !== 'none';
      const aiF = human ? [0.8, 1.0, 1.15][this.diff] : (this.isHumanOpp(t) ? [1.35, 1, 0.8][this.diff] : 1);
      const err = (attr) => (0.012 + (1 - attr / 100) * 0.1) * pf * aiF / fat;
      // offside: registra posições no momento do passe
      if (!k.offsideExempt) this.snapshotOffside(t, p);
      else this.offside = null;
      const tgt = k.target;
      let tx, tz, receiver = null;
      if (tgt && tgt.team) { receiver = tgt; } else if (tgt) { tx = tgt.x; tz = tgt.z; }
      this.emit('kick', { kind: k.kind, x: p.x, z: p.z, pid: p.id, power: k.power || 0.5 });

      if (k.kind === 'shot' || (isHeader && k.toGoal)) {
        const gx = this.goalX(t);
        const g = this.gk(this.opp(t));
        let side = k.aimZ != null ? Math.sign(k.aimZ) || 1 : (g && g.z > 0 ? -1 : 1);
        const power = U.clamp(k.power == null ? 0.6 : k.power, 0.1, 1);
        const placed = power < 0.35 || isHeader;
        let az = side * (P.GW - (placed ? 0.6 : 1.1)) * (k.aimZ != null && Math.abs(k.aimZ) < 0.35 ? 0.4 : 1);
        let ay = U.clamp(k.aimY == null ? 0.9 : k.aimY, 0.2, 2.1);
        const speed = isHeader ? 12 + p.a.phy * 0.05 : placed ? 18 + p.a.sho * 0.06 : 22 + power * 10 + p.a.sho * 0.04;
        const dist = hyp(gx - b.x, az - b.z);
        const e = err(p.a.sho) * (placed ? 0.75 : 1 + power * 0.8) * (isHeader ? 1.5 : 1) * (1 + Math.max(0, dist - 12) / 30);
        const penK = k.restart === 'penalty' ? 1.35 : 1;
        az += this.rng.gauss() * e * dist * 0.9 * penK;
        ay += this.rng.gauss() * e * dist * (placed ? 0.5 : 0.8) * penK + (placed ? 0 : power * 0.25);
        if (isHeader) ay = U.clamp(ay - 0.5, 0.1, 2.2);
        if (k.chip) ay = U.clamp(1.7 + this.rng.gauss() * 0.25, 1.2, 2.3);
        let aimZ = az;
        const curl = placed && !isHeader && dist > 14 ? 2.0 : 0;
        if (curl) { const T = dist / speed; aimZ = az - side * 0.5 * curl * T * T * 0.8; }
        this.launchTo(b, gx + t.dir * 0.3, ay, aimZ, k.chip ? Math.min(speed, 12 + p.a.sho * 0.05) : speed);
        if (curl) b.curve = side * curl * t.dir;
        b.shot = { team: t.idx, by: p, t: this.time, speed, resolved: false, penalty: k.restart === 'penalty', sx: p.x, sz: p.z, kind: isHeader ? 'header' : b.y > 0.45 ? 'volley' : 'shot' };
        p.st.shots++; t.st.shots++;
        if (Math.abs(az) < P.GW && ay < P.GH) { p.st.onT++; t.st.onT++; b.shot.onTarget = true; }
        return;
      }
      if (isHeader) {
        // cabeçada de passe/afastamento
        let hx, hz;
        if (receiver) { hx = receiver.x; hz = receiver.z; } else { hx = p.x + t.dir * 18; hz = p.z * 0.6; }
        const d = hyp(hx - b.x, hz - b.z);
        const T = U.clamp(0.6 + d * 0.035, 0.6, 1.6);
        b.vx = (hx - b.x) / T; b.vz = (hz - b.z) / T; b.vy = U.clamp(G * T / 2 - b.y / T, 1, 9);
        b.receiver = receiver;
        return;
      }
      let groundV0 = 0;
      if (receiver && k.kind === 'through') {
        // passe em profundidade: bola no espaço, receptor corre para o ponto
        const pt = this.throughPoint(p, receiver);
        tx = pt.x; tz = pt.z;
        const tr = hyp(pt.x - receiver.x, pt.z - receiver.z) / (receiver.maxSpeed(true) * 0.9) + 0.3;
        groundV0 = pt.v0;
        receiver.runUntil = this.time + tr + 0.5;
        b.receiver = receiver; b.passer = p; b.through = { x: tx, z: tz };
      } else if (receiver) {
        // antecipa o movimento do receptor usando o tempo real de viagem da bola
        const keeps = this.time < receiver.runUntil ? 1 : (this.ctrl === receiver && this.human.mode !== 'none' ? 0.35 : 0.6);
        tx = receiver.x; tz = receiver.z;
        for (let i = 0; i < 3; i++) {
          const d0 = hyp(tx - b.x, tz - b.z);
          let tt;
          if (k.kind === 'pass') { const va = U.clamp(6.5 + d0 * 0.12, 7, 13); tt = Math.min(3, rollTime(d0, Math.min(30, groundSpeedFor(d0, va)))); }
          else tt = 0.85 + d0 * 0.026;
          tx = receiver.x + receiver.vx * tt * keeps; tz = receiver.z + receiver.vz * tt * keeps;
        }
        b.receiver = receiver; b.passer = p;
      } else if (k.kind === 'pass' || k.kind === 'long' || k.kind === 'through') {
        b.passer = p;
        if (tgt && tgt.near) b.receiver = tgt.near;
      }
      tx = U.clamp(tx, -P.HL - 1, P.HL + 1); tz = U.clamp(tz, -P.HW + 0.5, P.HW - 0.5);
      if (k.kind === 'clear') { tx = p.x + t.dir * this.rng.range(35, 50); tz = U.clamp(p.z * 1.3 + this.rng.range(-12, 12), -30, 30); }
      const d = hyp(tx - b.x, tz - b.z);
      const assistErr = human ? [1.1, 1.0, 0.7][this.passAssist(p)] : 1;
      const ang = Math.atan2(tx - b.x, tz - b.z) + this.rng.gauss() * err(p.a.pas) * (k.kind === 'pass' || k.kind === 'through' ? 0.8 : 1.2) * assistErr;
      const ux = Math.sin(ang), uz = Math.cos(ang);
      if (k.kind === 'through') {
        const pw = k.power != null && k.kind === 'pass' ? 0.9 + k.power * 0.3 : 1;
        const v0 = (groundV0 || groundSpeedFor(d, 6)) * pw * (1 + this.rng.gauss() * err(p.a.pas) * 0.4 * assistErr);
        b.vx = ux * v0; b.vz = uz * v0; b.vy = 0;
      } else if (k.kind === 'pass') {
        const va = U.clamp(6.5 + d * 0.12, 7, 13);
        let v0 = Math.min(30, groundSpeedFor(d, va)) * (1 + this.rng.gauss() * err(p.a.pas) * 0.6);
        b.vx = ux * v0; b.vz = uz * v0; b.vy = 0;
      } else if (k.kind === 'throw' || k.kind === 'gkthrow') {
        const T = U.clamp(0.55 + d * 0.03, 0.55, 1.5);
        const hs = d / T * 1.04;
        b.vx = ux * hs; b.vz = uz * hs; b.vy = (0.6 - b.y + 0.5 * G * T * T) / T;
      } else {
        const lofted = k.kind === 'cross' ? 1.15 + d * 0.022 : 0.85 + d * 0.026;
        const T = U.clamp(lofted, 0.9, 2.4) * (1 + this.rng.gauss() * err(p.a.pas) * 0.5);
        const hs = d / T * (1 + AIR_DRAG * T * 0.5);
        b.vx = ux * hs; b.vz = uz * hs; b.vy = G * T / 2;
        if (b.receiver && k.kind !== 'clear') b.landing = { x: b.x + ux * d, z: b.z + uz * d, t: this.time + T };
        b.lastLofted = true;
        if (k.kind === 'cross') b.curve = -Math.sign(b.z || 1) * Math.sign(b.vx || 1) * 0.7;
      }
      p.st.passes++; t.st.passes++;
      this.lastPass[t.idx] = { p, t: this.time };
    }

    isHumanOpp(t) { return this.human.mode !== 'none' && this.human.side !== t.idx; }

    launchTo(b, x, y, z, speed) {
      const d = hyp(x - b.x, z - b.z);
      const T = d / speed;
      b.vx = (x - b.x) / T * (1 + AIR_DRAG * T * 0.5);
      b.vz = (z - b.z) / T * (1 + AIR_DRAG * T * 0.5);
      b.vy = (y - b.y + 0.5 * G * T * T) / T;
    }

    snapshotOffside(t, kicker) {
      const line = this.offsideLine(t);
      const ids = new Set();
      const half = 0;
      for (const q of this.active(t)) {
        if (q === kicker) continue;
        const r = this.rel(t, q.x);
        if (r > half && r > line + 0.25) ids.add(q);
      }
      this.offside = ids.size ? { team: t.idx, set: ids } : null;
    }

    // ------------------------------------------------------------ desarmes e faltas
    tackle(p, slide) {
      if (p.tackleCd > 0 || p.stun > 0) return false;
      p.tackleCd = slide ? 1.3 : 0.8;
      const b = this.ball, c = b.owner;
      p.anim = { type: slide ? 'slide' : 'tackle', t: 0, dur: slide ? 0.9 : 0.45 };
      p.st.tackles++;
      if (slide) {
        const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz) || 1;
        const sv = 7.5 * (1 + 0.12 * this.wet);
        p.vx = dx / d * sv; p.vz = dz / d * sv; p.fx = dx / d; p.fz = dz / d; p.slideUntil = this.time + 0.55 * (1 + 0.45 * this.wet);
        p.stun = 0.9;
      }
      if (!c || c.tIdx === p.tIdx) {
        // carrinho na bola solta
        if (!c && hyp(b.x - p.x, b.z - p.z) < (slide ? 2.6 : 1.3) && b.y < 0.8) { this.knockBall(p, 6); return true; }
        return false;
      }
      const d = hyp(c.x - p.x, c.z - p.z);
      if (d > (slide ? 3.2 : 1.7)) return false;
      // por trás?
      const dot = (p.x - c.x) * c.fx + (p.z - c.z) * c.fz;
      const behind = dot < -0.3;
      let chance = 0.45 + (p.a.def - c.a.dri) / 140 + (slide ? 0.08 : 0) - (this.time < c.skillUntil ? 0.25 : 0) - (behind ? 0.18 : 0) + (c.speed > 6.5 ? 0.08 : 0);
      if (this.ctrl === p) chance += [0.12, 0.05, 0][this.diff];
      if (this.ctrl === c) chance -= [0.12, 0.05, 0][this.diff];
      chance = U.clamp(chance, 0.08, 0.88);
      if (this.rng() < chance) {
        p.st.tackleOk++; p.team.st.tackles++;
        if (!slide && this.rng() < 0.55) { this.gainBall(p, true); }
        else this.knockBall(p, slide ? 7 : 4.5);
        c.stun = 0.35;
        this.emit('tackle', { pid: p.id, ok: true });
        return true;
      }
      // falta?
      let foulP = 0.18 + (behind ? 0.35 : 0) + (slide ? 0.2 : 0) - p.a.def / 600;
      if (this.rng() < foulP) { this.foul(p, c, behind, slide); return true; }
      if (slide) p.stun = 1.0;
      this.emit('tackle', { pid: p.id, ok: false });
      return false;
    }

    knockBall(p, spd) {
      const b = this.ball;
      const owner = b.owner;
      b.owner = null; b.hold = false;
      const ang = Math.atan2(p.fx, p.fz) + this.rng.range(-0.8, 0.8);
      b.vx = Math.sin(ang) * spd; b.vz = Math.cos(ang) * spd; b.vy = this.rng.range(0, 1.5);
      b.last = p; b.lastTeam = p.tIdx; b.kickT = this.time; b.receiver = null; b.shot = null; b.landing = null; b.through = null;
      this.offside = null;
      if (owner) owner.ctrlCd = this.time + 0.45;
      p.ctrlCd = this.time + 0.15;
    }

    foul(p, victim, behind, slide) {
      const t = p.team, vt = victim.team;
      p.st.fouls++; t.st.fouls++;
      this.emit('whistle', { kind: 'foul' });
      // cartões
      let card = null;
      const r = this.rng();
      const yp = 0.1 + (behind ? 0.3 : 0) + (slide ? 0.15 : 0);
      if (r < 0.015 + (behind && slide ? 0.05 : 0)) card = 'R';
      else if (r < yp) card = 'Y';
      if (card === 'Y') { p.yellow++; t.st.yellow++; if (p.yellow >= 2) card = 'R2'; }
      if (card) {
        this.log.push({ type: 'card', side: t.idx, pid: p.id, card: card === 'Y' ? 'Y' : 'R', min: this.minute() });
        this.emit('card', { pid: p.id, name: p.name, card: card === 'Y' ? 'Y' : 'R', side: t.idx });
        if (card !== 'Y') { t.st.red++; this.sendOff(p); }
      }
      // reações: quem sofreu fica no chão segurando a perna; um jogador do time que fez a falta reclama
      victim.anim = { type: 'hurt', t: 0, dur: 2.4, keep: true };
      const prot = this.active(t).filter((q) => !q.isGK && q !== p).sort((a, c) => hyp(a.x - victim.x, a.z - victim.z) - hyp(c.x - victim.x, c.z - victim.z))[0];
      if (prot && hyp(prot.x - victim.x, prot.z - victim.z) < 15) prot.anim = { type: 'protest', t: 0, dur: 2.6, keep: true };
      if (card) p.anim = { type: 'protest', t: 0, dur: 2.2, keep: true };
      // lesão
      if (this.rng() < 0.035 + (slide ? 0.03 : 0)) this.injure(victim);
      // local
      const inBox = this.inOwnBox(t, victim.x, victim.z);
      if (inBox) {
        this.emit('penalty', { side: vt.idx });
        const gx = this.goalX(vt);
        this.setRestart('penalty', vt.idx, gx - vt.dir * P.PEN, 0);
      } else {
        this.emit('foul', { side: vt.idx, name: p.name });
        this.setRestart('freekick', vt.idx, U.clamp(victim.x, -P.HL + 1, P.HL - 1), U.clamp(victim.z, -P.HW + 1, P.HW - 1));
      }
      this.state = 'restart';
    }

    sendOff(p) {
      p.sentOff = true;
      if (this.ball.owner === p) this.ball.owner = null;
      p.tx = p.x; p.tz = Math.sign(p.z || -1) * (P.HW + 4);
      if (this.ctrl === p) {
        if (this.human.mode === 'player') { this.human.mode = 'none'; this.ctrl = null; this.emit('userSentOff'); }
        else this.ctrl = this.active(p.team).find((q) => !q.isGK) || null;
      }
    }

    injure(p) {
      p.injured = true;
      const weeks = this.rng.int(1, 6);
      this.log.push({ type: 'injury', side: p.tIdx, pid: p.id, weeks, min: this.minute() });
      this.emit('injury', { pid: p.id, name: p.name, side: p.tIdx });
      const t = p.team;
      if (p.isUser) return; // jogador do usuário segue até o fim (o técnico decide depois)
      if (t.subsLeft > 0 && t.bench.length && !(this.human.mode === 'team' && this.human.side === t.idx && this.opts.manualSubs)) {
        const repl = this.bestBy(t.bench, (b) => -FC.positionPenalty(p.role, b.pos) * 3 + b.ovr - (b.pos === 'GK' && !p.isGK ? 100 : 0));
        if (repl) this.substitute(t.idx, p, repl);
      }
    }

    substitute(side, outP, inData) {
      const t = this.teams[side];
      if (t.subsLeft <= 0 || !inData || outP.sentOff) return false;
      if (this.state === 'play' && this.ball.owner === outP) this.ball.owner = null;
      t.bench = t.bench.filter((b) => b.id !== inData.id);
      t.subsLeft--;
      t.subs.push(inData.id); t.subbedOut.push(outP.id);
      this.log.push({ type: 'sub', side, out: outP.id, in: inData.id, outName: outP.name, inName: inData.name, min: this.minute() });
      const old = { id: outP.id, st: outP.st };
      t.outStats = t.outStats || {}; t.outStats[old.id] = { st: Object.assign({}, outP.st), name: outP.name };
      outP.setData(Object.assign({}, inData, { role: outP.role }));
      outP.stamina = U.clamp((inData.fit || 100) / 100, 0.6, 1);
      outP.st = { passes: 0, passOk: 0, shots: 0, onT: 0, goals: 0, assists: 0, tackles: 0, tackleOk: 0, inter: 0, saves: 0, fouls: 0, keyp: 0, dist: 0 };
      outP.yellow = 0; outP.injured = false; outP.markId = null;
      outP.version = (outP.version || 0) + 1;
      if (inData.isUser) { this.userP = outP; this.ctrl = outP; this.human.mode = 'player'; }
      this.emit('sub', { side, outName: this.log[this.log.length - 1].outName, inName: inData.name });
      return true;
    }

    aiSubs() {
      for (const t of this.teams) {
        if (this.human.mode !== 'none' && this.human.side === t.idx && this.human.mode === 'team' && this.opts.manualSubs) continue;
        if (this.opts.manualSubsSide === t.idx) continue;
        const cands = this.active(t).filter((p) => !p.isGK && !p.isUser).sort((a, b) => a.stamina - b.stamina);
        let n = 0;
        for (const p of cands) {
          if (n >= 2 || t.subsLeft <= 0) break;
          if (p.stamina > 0.72) break;
          const repl = this.bestBy(t.bench.filter((b) => b.pos !== 'GK' && !b.isUser), (b) => -FC.positionPenalty(p.role, b.pos) * 3 + b.ovr);
          if (repl && this.substitute(t.idx, p, repl)) n++;
        }
      }
    }

    // ------------------------------------------------------------ controle humano
    humanControl() {
      const p = this.ctrl;
      if (!p || this.human.mode === 'none' || p.sentOff) return;
      const inp = this.input;
      if (p.stun > 0 || (p.slideUntil && this.time < p.slideUntil)) return;
      const b = this.ball;
      if (inp.press && !p.hasBall && (!b.owner || b.owner.tIdx !== p.tIdx)) {
        // pressionar: corre sozinho para o portador (ou para onde a bola vai chegar)
        if (b.owner) { p.tx = b.owner.x + b.owner.vx * 0.25; p.tz = b.owner.z + b.owner.vz * 0.25; }
        else { const ic = this.interceptFor(p); p.tx = ic.x; p.tz = ic.z; }
        const close = hyp(p.tx - p.x, p.tz - p.z) < 2.2;
        p.humanSpeed = close ? Math.min(p.maxSpeed(false), 4.5) : p.maxSpeed(inp.sprint); p.sprint = inp.sprint && !close;
        return;
      }
      if (inp.mag < 0.15 && !p.hasBall && b.receiver === p && !b.owner) {
        // assistência de recepção: vai sozinho ao encontro da bola
        this.receiverTarget(p); p.humanSpeed = p.maxSpeed(true); p.sprint = true;
        return;
      }
      if (inp.mag > 0.08) {
        const sp = p.maxSpeed(inp.sprint) * Math.min(1, inp.mag * 1.15);
        p.tx = p.x + inp.x * 4; p.tz = p.z + inp.z * 4;
        p.humanSpeed = sp; p.sprint = inp.sprint;
        if (p.hasBall) { p.dribDirX = inp.x; p.dribDirZ = inp.z; }
      } else if (!this.humanAuto(p)) {
        p.tx = p.x; p.tz = p.z; p.humanSpeed = 0; p.sprint = false;
      }
    }

    // ações vindas dos botões
    press(action, o) {
      o = o || {};
      const p = this.ctrl;
      if (this.state === 'intro') { if (action !== 'sprint') this.skipIntro(); return; }
      if (!p || this.human.mode === 'none') return;
      const inp = this.input;
      const dirX = inp.mag > 0.15 ? inp.x : null, dirZ = inp.mag > 0.15 ? inp.z : null;
      // cobrança de bola parada pelo humano
      if (this.state === 'restart' && this.restart && this.restart.taker === p && this.restart.waitingHuman) {
        const r = this.restart;
        if (action === 'pass' || action === 'through') this.execRestart({ kind: 'pass', dirX, dirZ });
        else if (action === 'long') this.execRestart({ kind: 'long', dirX, dirZ });
        else if (action === 'cross') this.execRestart({ kind: r.type === 'throwin' ? 'throw' : 'cross', dirX, dirZ });
        else if (action === 'shoot' && (r.type === 'penalty' || r.type === 'freekick' || r.type === 'kickoff' && false)) {
          const az = this.aimFromInput(p);
          this.execRestart({ kind: 'shot', power: o.power == null ? 0.6 : o.power, aimZ: az.z, aimY: az.y });
        } else if (action === 'shoot') this.execRestart({ kind: 'long', dirX, dirZ });
        return;
      }
      if (action === 'pressOn' || action === 'pressOff') { this.input.press = action === 'pressOn'; return; }
      if (action === 'coverOn' || action === 'coverOff') { this.input.cover = action === 'coverOn'; return; }
      if (this.state !== 'play') return;
      const b = this.ball;
      if (action === 'switch') { this.switchPlayer(); return; }
      // v8.0: apertar antes de a bola chegar guarda o comando por até 0,7 s e joga de primeira no domínio
      if (!p.hasBall && this.human.mode === 'team' && !b.owner && ['pass', 'long', 'through', 'cross', 'shoot'].indexOf(action) >= 0 &&
        (b.receiver === p || hyp(b.x - p.x, b.z - p.z) < 6)) {
        this.buffered = { action, o: Object.assign({}, o), t: this.time, pid: p.id };
        return;
      }
      if (p.hasBall) {
        if (b.hold && p.isGK) b.hold = false;
        // passe: toque = força automática; segurar = mais força (alcança mais longe e a bola chega mais rápido)
        if (action === 'pass') this.doKick(p, { kind: p.isGK && b.hold ? 'gkthrow' : 'pass', power: o.power, target: this.selectPass(p, 'pass', dirX, dirZ, o.power != null ? 30 + o.power * 28 : 45).target });
        else if (action === 'long') this.doKick(p, { kind: 'long', target: this.selectPass(p, 'long', dirX, dirZ, 65).target });
        else if (action === 'through') { const sp = this.selectPass(p, 'through', dirX, dirZ, 45); this.doKick(p, { kind: sp.target.team ? 'through' : 'pass', target: sp.target, point: sp.point }); }
        else if (action === 'cross') this.doKick(p, { kind: 'cross', target: this.inBox(p.team, p.x + p.team.dir * 25, 0) || this.rel(p.team, p.x) > 20 ? this.crossTarget(p) : this.choosePassTarget(p, true, dirX, dirZ, 60) });
        else if (action === 'shoot') { const az = this.aimFromInput(p); this.doKick(p, { kind: 'shot', power: o.power == null ? 0.6 : o.power, aimZ: az.z, aimY: az.y }); }
        else if (action === 'dribble') this.humanSkill(p, o);
      } else {
        if (action === 'tackle' || action === 'slide') {
          const c = b.owner;
          if (c && c.tIdx === p.tIdx) return;
          this.tackle(p, action === 'slide');   // desarme em pé ou carrinho, conforme o botão
        } else if ((action === 'pass' || action === 'through') && this.human.mode === 'player') { this.callPassT = this.time; this.callThrough = action === 'through'; this.emit('callPass'); }
        else if (action === 'shoot' && this.human.mode === 'player') { this.callPassT = this.time; this.input.lastShoot = this.time; this.emit('callPass'); }
        if (action === 'shoot') this.input.lastShoot = this.time;
      }
    }

    // drible contextual: toque = finta/corte/pedalada conforme o marcador; segurar = arrancada (bola mais longe, em velocidade)
    humanSkill(p, o) {
      o = o || {};
      const inp = this.input;
      let dx = inp.mag > 0.15 ? inp.x : p.fx, dz = inp.mag > 0.15 ? inp.z : p.fz;
      const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
      let near = null, nd = 99;
      for (const q of this.active(this.opp(p.team))) { const d = hyp(q.x - p.x, q.z - p.z); if (d < nd) { nd = d; near = q; } }
      if (o.hold) {
        p.dribDirX = dx; p.dribDirZ = dz;
        p.burst = this.time + 1.0; p.knockUntil = this.time + 0.55; p.skillUntil = this.time + 0.5;
        p.anim = { type: 'speedDribble', t: 0, dur: 0.55, side: 1 };
        this.emit('skill', { pid: p.id });
        return;
      }
      const rel = near ? (near.x - p.x) * dz - (near.z - p.z) * dx : 0;
      const ahead = near ? (near.x - p.x) * dx + (near.z - p.z) * dz : -1;
      const side = rel > 0 ? -1 : 1;
      let type;
      if (near && nd < 3 && ahead > 0.3) type = 'cut';
      else if (near && nd < 3.5) type = 'feint';
      else if (p.speed > 5) type = 'speedDribble';
      else type = 'stepover';
      p.skillUntil = this.time + 0.7;
      p.dribDirX = dx * 0.8 - dz * 0.6 * side; p.dribDirZ = dz * 0.8 + dx * 0.6 * side;
      p.anim = { type, t: 0, dur: type === 'stepover' ? 0.75 : 0.6, side };
      p.burst = this.time + 0.5;
      this.emit('skill', { pid: p.id });
    }

    aimFromInput(p) {
      const inp = this.input, t = p.team;
      if (inp.mag < 0.15) return { z: null, y: 0.9 };
      // componente lateral em relação ao gol
      const lateral = -inp.z * t.dir; // direita do atacante positivo
      const forward = inp.x * t.dir;
      return { z: U.clamp(-lateral * 1.6, -1, 1) * (Math.abs(lateral) < 0.2 ? 0.2 : 1), y: forward > 0.6 ? 1.8 : forward < -0.3 ? 0.3 : 0.9 };
    }

    // troca inteligente: quem chega antes à bola/portador, com prioridade para quem está entre a bola e o próprio gol;
    // toques seguidos em menos de 1 s passam para o próximo da lista
    switchPlayer() {
      if (this.human.mode !== 'team') return;
      const t = this.teams[this.human.side], b = this.ball;
      const gx = -t.dir * P.HL;
      const tgt = b.owner && b.owner.tIdx !== t.idx ? { x: b.owner.x + b.owner.vx * 0.4, z: b.owner.z + b.owner.vz * 0.4 } : null;
      const cands = this.active(t).filter((p) => !p.isGK && p.stun <= 0);
      const score = (p) => {
        const tt = tgt ? hyp(tgt.x - p.x, tgt.z - p.z) / p.maxSpeed(true) : this.interceptFor(p).t;
        const ref = tgt ? tgt.x : b.x;
        return tt + (Math.sign(p.x - ref) === Math.sign(gx - ref) ? 0 : 0.9);
      };
      const ranked = cands.map((p) => ({ p, s: score(p) })).sort((x, y) => x.s - y.s).map((o) => o.p);
      const rapid = this.time - (this.lastManualSw || -9) < 1.0;
      let pick = ranked.find((p) => p !== this.ctrl);
      if (rapid && this.swList) { const i = this.swList.indexOf(this.ctrl); pick = this.swList[(i + 1) % this.swList.length] || pick; }
      else this.swList = ranked.slice(0, 4);
      this.lastManualSw = this.time; this.lastAutoSw = this.time;
      if (pick && pick !== this.ctrl) { this.ctrl = pick; this.emit('switch'); }
    }

    autoSwitch() {
      if (this.human.mode !== 'team' || !this.opts.autoSwitch) return;
      const t = this.teams[this.human.side], b = this.ball;
      if (b.owner && b.owner.tIdx === t.idx) { if (!b.owner.isGK) this.ctrl = b.owner; return; }
      if (b.receiver && b.receiver.team === t && !b.receiver.isGK) { this.ctrl = b.receiver; return; }
      if (this.time - (this.lastAutoSw || 0) < 0.8) return;
      const cur = this.ctrl;
      const dCur = cur ? hyp(cur.x - b.x, cur.z - b.z) : 99;
      const cands = this.active(t).filter((p) => !p.isGK);
      const best = this.bestBy(cands, (p) => -hyp(p.x - b.x, p.z - b.z));
      if (best && best !== cur && hyp(best.x - b.x, best.z - b.z) < dCur - 5) { this.ctrl = best; this.lastAutoSw = this.time; }
    }

    // ------------------------------------------------------------ movimento dos jogadores
    movePlayers(dt, gdt) {
      const b = this.ball;
      if (this.state === 'play') this.autoSwitch();
      for (const t of this.teams) for (const p of t.players) {
        if (p.sentOff) {
          // sai de campo
          const dz = p.tz - p.z; if (Math.abs(dz) > 0.5) { p.z += Math.sign(dz) * 3 * dt; p.vz = Math.sign(dz) * 3; p.vx = 0; } else { p.vx = 0; p.vz = 0; p.onPitch = false; }
          p.speed = Math.abs(p.vz);
          continue;
        }
        if (p.slideUntil && this.time < p.slideUntil) {
          const keep = 0.96 + 0.025 * this.wet;
          p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= keep; p.vz *= keep; p.speed = hyp(p.vx, p.vz);
          this.slideContact(p);
          continue;
        }
        const human = p === this.ctrl && this.human.mode !== 'none' && this.state === 'play' && !this.humanAuto(p);
        let dx = p.tx - p.x, dz = p.tz - p.z;
        const d = hyp(dx, dz);
        let want;
        if (human) want = p.humanSpeed || 0;
        else if (this.state === 'intro') want = this.stateT < 2.5 ? 1.6 : Math.min(4.2, d * 1.2);
        else want = d < 0.25 ? 0 : Math.min(p.maxSpeed(p.sprint), d * 1.6 + 0.2);
        if (p.hasBall && p.burst && this.time < p.burst) want = Math.max(want, p.maxSpeed(true));
        if (p.pending) want = Math.min(want, 2);
        if (p.stun > 0) want = 0;
        let ux = 0, uz = 0;
        if (d > 0.01) { ux = dx / d; uz = dz / d; }
        if (p.hasBall && !human) { ux = p.dribDirX; uz = p.dribDirZ; const l = hyp(ux, uz) || 1; ux /= l; uz /= l; if (d < 0.2) want = 0; else want = p.maxSpeed(p.sprint); }
        if (this.state === 'intro' && this.stateT < 2.5) { ux = 0; uz = 1; }
        let steered = false;
        if (!human && want > 1.5 && this.state === 'play' && !p.hasBall) {
          // v8.0: desvio — olha ~1 s à frente; se alguém está no caminho, inclina a direção para o lado mais livre
          let sx = 0, sz = 0;
          const look = Math.min(want * 0.9, 6);
          for (const t2 of this.teams) for (const q of t2.players) {
            if (q === p || q.sentOff) continue;
            const rx = q.x - p.x, rz = q.z - p.z;
            const ahead = rx * ux + rz * uz;
            if (ahead <= 0 || ahead > look) continue;
            const lat = rx * -uz + rz * ux;               // >0: a outra está à esquerda do caminho
            if (Math.abs(lat) > 1.1) continue;
            if (d < ahead + 0.5) continue;                // o alvo fica antes dela: não precisa desviar
            const w = (1.1 - Math.abs(lat)) / 1.1 * (1 - ahead / look);
            const s2 = lat >= 0 ? -1 : 1;
            sx += -uz * s2 * w; sz += ux * s2 * w;
          }
          if (sx || sz) { ux += sx * 0.9; uz += sz * 0.9; const l = hyp(ux, uz) || 1; ux /= l; uz /= l; steered = true; }
        }
        const tvx = ux * want, tvz = uz * want;
        let acc = (p.hasBall ? 7 : 8) + p.a.pac * 0.04;
        if (human || (p === this.ctrl && this.human.mode !== 'none')) {
          // v8.0: resposta do joystick — soltar freia forte e inverter a direção usa a força de frenagem
          const sp0 = p.speed || 0;
          const cosV = sp0 > 0.5 && want > 0.3 ? (p.vx * tvx + p.vz * tvz) / (sp0 * want) : 1;
          if (want < sp0 * 0.6 || cosV < 0.2) acc = (p.hasBall ? 13 : 15) + p.a.dri * 0.03;
          else if (cosV < 0.7) acc *= 1.35;
        }
        if (this.wet > 0.05 && p.speed > 3 && want > 0.5) {
          // aderência: mudança brusca de direção em velocidade perde força no molhado
          const cosA = (p.vx * tvx + p.vz * tvz) / (p.speed * want);
          if (cosA < 0.6) {
            acc *= 1 - 0.38 * this.wet * Math.min(1, (0.6 - cosA) / 1.2);
            if (this.state === 'play' && cosA < 0.15 && p.speed > 4.8 && !p.anim && !steered && this.time > (p.slipCd || 0)) {
              p.slipCd = this.time + 1.6;
              this.trySlip(p, cosA);
              if (p.stun > 0) continue;
            }
          }
        }
        let ddx = tvx - p.vx, ddz = tvz - p.vz;
        const dl = hyp(ddx, ddz), maxD = acc * dt;
        if (dl > maxD) { ddx *= maxD / dl; ddz *= maxD / dl; }
        p.vx += ddx; p.vz += ddz;
        p.x += p.vx * dt; p.z += p.vz * dt;
        const prevSp = p.speed;
        p.speed = hyp(p.vx, p.vz);
        if (p.hasBall && !p.anim && prevSp > 3.5 && p.speed < 2 && !b.hold) p.anim = { type: 'trap', t: 0, dur: 0.45 };
        // orientação
        let fx = p.fx, fz = p.fz;
        const aim = p.pending && p.pending.aimX != null ? p.pending : null;
        if (aim) { fx = aim.aimX; fz = aim.aimZ; }
        else if (p.speed > 0.6) { fx = p.vx / p.speed; fz = p.vz / p.speed; }
        else if (!p.hasBall && this.state !== 'intro') { const lx = b.x - p.x, lz = b.z - p.z, l = hyp(lx, lz) || 1; fx = lx / l; fz = lz / l; }
        const ca = Math.atan2(p.fx, p.fz), ta = Math.atan2(fx, fz);
        const da = U.wrapAngle(ta - ca);
        const turn = (aim ? 14 : p.hasBall ? 7 : 10) * dt;
        const na = ca + U.clamp(da, -turn, turn);
        p.fx = Math.sin(na); p.fz = Math.cos(na);
        p.turnRate = U.clamp(da / Math.max(dt, 1e-3), -6, 6);
        // cansaço
        const cost = (p.sprint && p.speed > 5 ? 0.00026 : p.speed > 2 ? 0.00004 : -0.00007) * (1.35 - p.a.phy / 200);
        p.stamina = U.clamp(p.stamina - cost * gdt * (this.state === 'play' ? 1 : 0.2), 0.2, 1);
        if (this.state === 'play') p.st.dist += p.speed * dt;
        // limites do campo
        const lim = this.state === 'intro' ? 40 : P.HW + 2.5;
        p.x = U.clamp(p.x, -P.HL - 3, P.HL + 3); p.z = U.clamp(p.z, -lim, lim);
      }
      // separação entre jogadores
      const all = [];
      for (const t of this.teams) for (const p of t.players) if (!p.sentOff) all.push(p);
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], c = all[j];
        const dx = c.x - a.x, dz = c.z - a.z, d2 = dx * dx + dz * dz;
        if (d2 < 0.49 && d2 > 1e-6) {
          const d = Math.sqrt(d2), push = (0.7 - d) * 0.5;
          const nx = dx / d, nz = dz / d;
          const wa = a.hasBall ? 0.3 : 1, wc = c.hasBall ? 0.3 : 1;
          a.x -= nx * push * wa; a.z -= nz * push * wa; c.x += nx * push * wc; c.z += nz * push * wc;
        }
      }
    }

    // escorregão: depende da umidade, velocidade, ângulo da virada, cansaço e habilidade (drible/físico)
    trySlip(p, cosA) {
      const skill = (p.a.dri * 0.55 + p.a.phy * 0.45) / 100;
      const tired = 1 - p.stamina;
      const chance = this.wet * 0.017 * U.clamp((p.speed - 4.5) / 3.5, 0, 1.2) * (0.6 + (0.15 - cosA) * 0.6) * U.clamp(1.35 - skill, 0.35, 1) * (0.75 + tired * 1.4);
      if (this.rng() >= chance) return false;
      const b = this.ball;
      p.stun = 0.95 + this.rng() * 0.4; p.anim = { type: 'slip', t: 0, dur: 1.15, side: this.rng() < 0.5 ? 1 : -1 };
      p.vx *= 0.45; p.vz *= 0.45; p.st.slips = (p.st.slips || 0) + 1;
      if (b.owner === p && !b.hold) {
        b.owner = null; b.vx = p.vx * 1.4 + this.rng.range(-1, 1); b.vz = p.vz * 1.4 + this.rng.range(-1, 1); b.vy = 0;
        b.last = p; b.lastTeam = p.tIdx; b.kickT = this.time; b.receiver = null; b.passer = null; p.ctrlCd = this.time + 1;
      }
      this.emit('slip', { pid: p.id, name: p.name, side: p.tIdx, user: p.isUser });
      return true;
    }

    slideContact(p) {
      const b = this.ball;
      const c = b.owner;
      if (c && c.tIdx !== p.tIdx) {
        const d = hyp(c.x - p.x, c.z - p.z);
        if (d < 1.0 && !p.slideHit) {
          p.slideHit = true;
          const dBall = hyp(b.x - p.x, b.z - p.z);
          const ok = dBall < 1.1 && this.rng() < 0.55 + (p.a.def - c.a.dri) / 150;
          if (ok) { this.knockBall(p, 7); c.stun = 0.6; c.anim = { type: 'fall', t: 0, dur: 1.0 }; p.st.tackleOk++; }
          else if (this.state === 'play') { c.anim = { type: 'fall', t: 0, dur: 1.2 }; this.foul(p, c, false, true); }
        }
      } else if (!c && hyp(b.x - p.x, b.z - p.z) < 1.0 && b.y < 0.7 && !p.slideHit) { p.slideHit = true; this.knockBall(p, 6); }
      if (this.time >= p.slideUntil - 0.02) p.slideHit = false;
    }

    // ------------------------------------------------------------ física da bola
    stepBall(dt, celebrating) {
      const b = this.ball;
      if (b.owner && !celebrating) {
        const p = b.owner;
        if (b.hold) { b.x = p.x + p.fx * 0.35; b.z = p.z + p.fz * 0.35; b.y = 1.1; b.vx = p.vx; b.vz = p.vz; b.vy = 0; return; }
        if (b.throwHold) { b.x = p.x - p.fx * 0.05; b.z = p.z - p.fz * 0.05; b.y = 2.15; b.vx = b.vz = b.vy = 0; return; }
        // condução com toques: a cada toque a bola é empurrada à frente (mais longe quanto mais rápido)
        // e o jogador a alcança até o próximo toque, alternando os pés
        let ahead = 0.42 + (1 - p.a.dri / 100) * 0.12 + (p.knockUntil && this.time < p.knockUntil ? 1.4 * (p.knockUntil - this.time) / 0.55 : 0), side = 0;
        if (p.speed > 1.2) {
          const interval = U.clamp(0.62 - p.speed * 0.012, 0.42, 0.62) * (p.speed > 7 ? 1.25 : 1);
          p.touchT = (p.touchT || 0) + dt;
          if (p.touchT >= interval) { p.touchT = 0; p.touchFoot = -(p.touchFoot || 1); this.emit('touch', { pid: p.id }); }
          const u = p.touchT / interval;
          const push = (0.22 + p.speed * 0.085) * (1.15 - p.a.dri / 250);
          ahead += push * Math.pow(1 - u, 1.4) * Math.min(1, u * 6) + push * 0.05;
          side = (p.touchFoot || 1) * 0.07 * (1 - u);
          p.touchPh = u;
        } else { p.touchT = 0; p.touchPh = null; }
        const tx = p.x + p.fx * ahead + p.fz * side, tz = p.z + p.fz * ahead - p.fx * side;
        const k = 1 - Math.exp(-(p.speed > 1.2 ? 26 : 18) * dt);
        const nx = U.lerp(b.x, tx, k), nz = U.lerp(b.z, tz, k);
        b.vx = (nx - b.x) / dt; b.vz = (nz - b.z) / dt; b.vy = 0;
        b.x = nx; b.z = nz; b.y = BR;
        this.checkOut();
        return;
      }
      const air = b.y > BR + 0.005 || b.vy > 0.01;
      if (air) {
        b.vy -= G * dt;
        const f = 1 - AIR_DRAG * dt; b.vx *= f; b.vz *= f; b.vy *= 1 - AIR_DRAG * 0.5 * dt;
        if (b.curve) {
          const s = hyp(b.vx, b.vz) || 1;
          b.vx += (-b.vz / s) * b.curve * dt; b.vz += (b.vx / s) * b.curve * dt;
          b.curve *= 1 - 0.8 * dt;
        }
      } else {
        const s = hyp(b.vx, b.vz);
        if (s > 0) {
          // gramado molhado: a bola desliza mais rápido; dentro de poça ela freia de repente
          const fr = this.wet > 0 ? (1 - 0.2 * this.wet) * (1 + 3.2 * this.puddleAt(b.x, b.z)) : 1;
          const ns = Math.max(0, s - (ROLL_C + ROLL_A * s) * fr * dt); b.vx *= ns / s; b.vz *= ns / s;
        }
        b.curve = 0;
      }
      const px = b.x;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < BR) {
        b.y = BR;
        if (b.vy < -1.4) {
          // molhado: quica mais baixo e escorrega para a frente (perde menos velocidade horizontal)
          const w = this.wet, pd = w > 0 ? this.puddleAt(b.x, b.z) : 0;
          b.vy = -b.vy * 0.52 * (1 - 0.2 * w) * (1 - 0.5 * pd); const keep = Math.min(0.95, 0.84 + 0.09 * w) * (1 - 0.4 * pd); b.vx *= keep; b.vz *= keep;
          this.emit('bounce', { splash: w > 0.25 ? w : 0 });
        }
        else b.vy = 0;
      }
      this.postCollisions();
      if (celebrating) { this.netCollision(); return; }
      if (b.inNet) { this.netCollision(); return; }
      this.goalkeeperSave(px);
      if (this.state !== 'play') return;
      this.checkGoal(px);
      if (this.state !== 'play') return;
      this.checkOut();
      if (this.state !== 'play') return;
      this.ballContacts();
    }

    postCollisions() {
      const b = this.ball;
      for (const sx of [-1, 1]) {
        const gx = sx * P.HL;
        if (Math.abs(b.x - gx) > 0.6) continue;
        for (const sz of [-1, 1]) {
          const pz = sz * (P.GW + P.POST_R);
          if (b.y < P.GH + 0.05) {
            const dx = b.x - gx, dz = b.z - pz, d = hyp(dx, dz), min = BR + P.POST_R;
            if (d < min && d > 1e-4) {
              const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz;
              if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz; b.x = gx + nx * min; b.z = pz + nz * min; this.emit('post'); if (b.shot) b.shot.post = true; }
            }
          }
        }
        // travessão
        if (Math.abs(b.z) < P.GW + 0.1) {
          const dx = b.x - gx, dy = b.y - (P.GH + P.POST_R), d = hyp(dx, dy), min = BR + P.POST_R;
          if (d < min && d > 1e-4) {
            const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
            if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; b.x = gx + nx * min; b.y = P.GH + P.POST_R + ny * min; this.emit('post'); }
          }
        }
      }
    }

    netCollision() {
      const b = this.ball;
      const sx = Math.sign(b.x);
      const back = sx * (P.HL + P.NET_D);
      if (Math.abs(b.x) > Math.abs(back) - BR) { b.x = back - sx * BR; b.vx *= -0.15; b.vz *= 0.5; this.emit('net'); }
      if (Math.abs(b.x) > P.HL) {
        if (Math.abs(b.z) > P.GW - BR) { b.z = Math.sign(b.z) * (P.GW - BR); b.vz *= -0.2; }
        if (b.y > P.GH - BR) { b.y = P.GH - BR; b.vy *= -0.2; }
      }
    }

    goalkeeperSave(prevX) {
      const b = this.ball;
      if (!b.shot || b.shot.resolved) return;
      const shooter = this.teams[b.shot.team];
      const def = this.opp(shooter);
      const g = this.gk(def);
      if (!g || g.stun > 0) return;
      const vx = b.vx;
      if (Math.sign(vx) !== shooter.dir || Math.abs(vx) < 1) { b.shot.resolved = true; return; }
      const tPlane = (g.x - b.x) / vx;
      if (b.shot.penalty && b.shot.guess == null) b.shot.guess = this.rng() < 0.5 ? -1 : 1;
      // animação de defesa (lado em relação ao goleiro)
      if (tPlane > 0 && tPlane < 0.5 && !b.shot.dive) {
        const pz = b.z + b.vz * tPlane;
        const dz = b.shot.penalty ? b.shot.guess * 2.5 : pz - g.z;
        b.shot.dive = true;
        const hy = b.y + b.vy * tPlane, spd = hyp(b.vx, b.vz);
        const sideG = Math.sign(-dz * g.fx) || 1;
        if (Math.abs(dz) > 0.7) g.anim = { type: hy > 1.9 && spd > 20 ? 'punch' : Math.abs(dz) > 1.7 ? 'save1' : 'save2', t: 0, dur: 1.1, side: sideG, high: hy > 1.3 };
        else g.anim = { type: 'catch', t: 0, dur: 0.6 };
      }
      const crossed = (prevX - g.x) * (b.x - g.x) <= 0;
      if (!crossed) return;
      b.shot.resolved = true;
      const pz = b.z, py = b.y;
      const dz = Math.abs(pz - g.z);
      const skill = g.a.gk / 100;
      const react = 0.32 - g.a.gk * 0.002;
      const avail = Math.max(0, this.time - b.shot.t - react);
      let reach = (0.6 + Math.min(1.15 + g.a.gk * 0.017, avail * 5.5)) * (1 - 0.06 * this.wet);
      if (b.shot.penalty) reach = 0.6 + (Math.sign(pz - g.z) === b.shot.guess ? 1.0 + g.a.gk * 0.012 : 0);
      if (dz > reach || py > 2.62) return;
      const speed = Math.hypot(b.vx, b.vz, b.vy);
      let p = 0.42 + skill * 0.6 - Math.pow(dz / reach, 2) * 0.42 - Math.max(0, speed - 26) * 0.012 + (py > 2.2 ? -0.08 : 0);
      if (this.isHumanOpp(def)) p *= [0.82, 0.95, 1.08][this.diff];
      if (this.human.mode !== 'none' && this.human.side === def.idx) p *= [1.15, 1.05, 1][this.diff];
      p = U.clamp(p, 0.04, 0.95);
      if (this.rng() >= p) return;
      g.st.saves++; def.st.saves++;
      this.offside = null;
      if (speed < 21 && this.rng() < skill * 0.85 * (1 - 0.4 * this.wet) && py < 2.3 && !b.shot.penalty) {
        b.owner = g; b.hold = true; b.vx = b.vy = b.vz = 0; b.last = g; b.lastTeam = def.idx; g.receiveT = this.time; b.shot = null; b.receiver = null;
        this.emit('save', { pid: g.id, catch: true });
      } else {
        if (this.rng() < 0.45) { b.vx = b.vx * this.rng.range(0.2, 0.4); b.vz = Math.sign(pz - g.z || 1) * this.rng.range(4, 9); b.vy = this.rng.range(2, 5); }
        else { b.vx = -b.vx * this.rng.range(0.15, 0.35); b.vz = Math.sign(pz - g.z || 1) * this.rng.range(3, 9); b.vy = this.rng.range(1, 4.5); }
        b.last = g; b.lastTeam = def.idx; b.shot = null; b.kickT = this.time; b.receiver = null;
        this.emit('save', { pid: g.id, catch: false });
      }
    }

    checkGoal(prevX) {
      const b = this.ball;
      if (Math.abs(b.x) < P.HL + BR) return;
      if (Math.abs(b.z) < P.GW - BR && b.y < P.GH - BR * 0.5 && Math.abs(prevX) <= P.HL + BR + 0.5) {
        const sx = Math.sign(b.x);
        const scoring = this.teams.find((t) => t.dir === sx);
        const scorer = b.last;
        const own = scorer && scorer.tIdx !== scoring.idx;
        this.score[scoring.idx]++;
        this.lastGoalTeam = scoring.idx;
        let assist = null;
        if (!own && b.passer && b.passer !== scorer && b.passer.tIdx === scoring.idx) assist = b.passer;
        else if (!own) { const lp = this.lastPass[scoring.idx]; if (lp && lp.p !== scorer && this.time - lp.t < 8) assist = lp.p; }
        if (scorer && !own) { scorer.st.goals++; }
        if (assist) assist.st.assists++;
        const sh = b.shot && b.shot.by === scorer ? b.shot : null;
        const gdist = sh ? Math.round(hyp(sh.sx - sx * P.HL, sh.sz) * 10) / 10 : null;
        this.log.push({ type: 'goal', side: scoring.idx, pid: own ? null : scorer && scorer.id, name: scorer ? scorer.name : '', assist: assist ? assist.id : null, assistName: assist ? assist.name : '', min: this.minute(), own, dist: gdist, kind: sh ? (sh.penalty ? 'penalty' : sh.kind) : null });
        b.inNet = true; b.shot = null;
        this.state = 'goal'; this.stateT = 0;
        this.emit('goal', { side: scoring.idx, name: scorer ? scorer.name : '', own, user: scorer && scorer.isUser, scorerId: scorer && scorer.id });
        // comemoração
        for (const p of this.active(scoring)) {
          if (p === scorer && !own) { p.anim = { type: ['celebrate', 'kneeSlide', 'airplane', 'fist'][Math.abs(p.id * 7 + this.score[0] + this.score[1]) % 4], t: 0, dur: 4.2, celebrate: true }; p.tx = Math.sign(b.x) * 40; p.tz = Math.sign(p.z || 1) * 30; p.sprint = true; }
          else if (!p.isGK && scorer) { p.tx = scorer.x + this.rng.range(-3, 3); p.tz = scorer.z + this.rng.range(-3, 3); p.sprint = true; }
        }
        for (const p of this.active(this.opp(scoring))) { p.tx = p.x; p.tz = p.z; p.sprint = false; }
        if (scorer && !own) { scorer.tx = U.clamp(scorer.x - sx * 15, -45, 45); scorer.tz = Math.sign(scorer.z || 1) * 28; }
      }
    }

    checkOut() {
      const b = this.ball;
      if (Math.abs(b.z) > P.HW + BR) {
        const t = 1 - (b.lastTeam < 0 ? 0 : b.lastTeam);
        this.emit('out', { kind: 'throw' });
        this.setRestart('throwin', t, U.clamp(b.x, -P.HL + 0.5, P.HL - 0.5), Math.sign(b.z) * P.HW);
        return;
      }
      if (Math.abs(b.x) > P.HL + BR && !b.inNet) {
        const sx = Math.sign(b.x);
        const attacking = this.teams.find((t) => t.dir === sx);
        const defending = this.opp(attacking);
        if (b.lastTeam === defending.idx) {
          this.emit('out', { kind: 'corner' });
          this.setRestart('corner', attacking.idx, sx * (P.HL - 0.3), Math.sign(b.z || 1) * (P.HW - 0.3));
        } else {
          this.emit('out', { kind: 'goalkick' });
          this.setRestart('goalkick', defending.idx, sx * (P.HL - P.SIX_L), Math.sign(b.z || 1) * P.SIX_W * 0.6);
        }
      }
    }

    ballContacts() {
      const b = this.ball;
      if (b.owner) return;
      const sp = Math.hypot(b.vx, b.vz, b.vy);
      let best = null, bd = 1e9, header = null, hd = 1e9;
      for (const t of this.teams) for (const p of this.active(t)) {
        if (p.stun > 0 || this.time < p.ctrlCd || p.pending) continue;
        if (b.last === p && this.time - b.kickT < 0.25) continue;
        const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz);
        const gkHands = p.isGK && this.inOwnBox(t, b.x, b.z);
        const isRecv = b.receiver === p;
        let reach = gkHands ? 1.05 : 0.62 + p.a.dri * 0.0015 + (isRecv ? (b.lastLofted ? 0.38 : b.through ? 0.3 : 0.14) : 0);
        if (!gkHands && !isRecv && sp > 9) reach *= sp > 15 ? 0.55 : 0.75;
        const ctrlH = gkHands ? 2.55 : isRecv ? 1.6 : 1.15;
        if (b.y < ctrlH && d < reach) { if (d < bd) { bd = d; best = p; } }
        else if (!gkHands && b.y >= ctrlH && b.y < 2.6 && d < 0.85) {
          // o receptor do passe espera a bola descer para dominar (só cabeceia na área de ataque)
          if (isRecv && b.vy < 0 && !this.inBox(t, b.x, b.z)) continue;
          if (d < hd) { hd = d; header = p; }
        }
      }
      if (best) {
        const p = best;
        // bola muito forte de chute adversário: bloqueio
        if (sp > 17 && b.shot && b.shot.team !== p.tIdx && !p.isGK) {
          b.vx = -b.vx * this.rng.range(0.1, 0.4) + this.rng.range(-4, 4); b.vz = this.rng.range(-8, 8); b.vy = this.rng.range(0.5, 4);
          b.last = p; b.lastTeam = p.tIdx; b.shot = null; b.kickT = this.time; this.offside = null;
          p.ctrlCd = this.time + 0.3; p.anim = { type: 'block', t: 0, dur: 0.5 }; this.emit('block', { pid: p.id });
          return;
        }
        if (this.wet > 0.2 && sp > 6 && !b.hold && b.lastTeam !== p.tIdx || this.wet > 0.2 && sp > 9 && !b.hold && !p.isGK) {
          // bola molhada: escapa no domínio (jogador) ou espirra da mão (goleiro)
          const gkSpill = p.isGK && this.inOwnBox(p.team, b.x, b.z);
          const pr = gkSpill ? this.wet * 0.3 * (1.1 - p.a.gk / 100) * U.clamp((sp - 6) / 14, 0, 1)
            : this.wet * 0.2 * U.clamp(1.15 - p.a.dri / 100, 0.15, 1) * U.clamp((sp - 6) / 10, 0, 1);
          if (!p.isGK || gkSpill) if (this.rng() < pr) {
            const keep = gkSpill ? -this.rng.range(0.15, 0.3) : this.rng.range(0.35, 0.55);
            b.vx = b.vx * keep + this.rng.range(-1.5, 1.5); b.vz = b.vz * keep + this.rng.range(-2, 2); b.vy = gkSpill ? this.rng.range(0.5, 2) : 0;
            b.last = p; b.lastTeam = p.tIdx; b.kickT = this.time; b.receiver = null; b.passer = null; b.shot = null;
            p.ctrlCd = this.time + 0.45;
            p.anim = gkSpill ? { type: 'save2', t: 0, dur: 0.8, side: 1 } : { type: 'stretch', t: 0, dur: 0.45, side: this.rng() < 0.5 ? 1 : -1 };
            p.st.badTouch = (p.st.badTouch || 0) + 1;
            if (gkSpill) { p.st.saves++; p.team.st.saves++; this.emit('save', { pid: p.id, catch: false, spill: true }); }
            else this.emit('badTouch', { pid: p.id, name: p.name });
            return;
          }
        }
        if (p.isGK && this.inOwnBox(p.team, b.x, b.z) && (b.y > 0.5 || sp > 6) && b.lastTeam !== p.tIdx) {
          b.hold = true; this.emit('save', { pid: p.id, catch: true });
          p.anim = b.y > 1.6 ? { type: 'claim', t: 0, dur: 0.7 } : { type: 'catch', t: 0, dur: 0.5 };
        }
        this.gainBall(p, false);
        return;
      }
      if (header) this.doHeader(header);
    }

    doHeader(p) {
      const t = p.team, b = this.ball;
      if (this.checkOffsideTouch(p)) return;
      this.offside = null;
      const gx = this.goalX(t);
      const dG = hyp(gx - p.x, p.z);
      const human = this.ctrl === p && this.human.mode !== 'none';
      p.anim = { type: 'header', t: 0, dur: 0.55 };
      if (dG < 17 && this.rel(t, p.x) > 0 && (!human || this.time - (this.input.lastShoot || -9) < 1.2 || this.rng() < 0.7)) {
        const g = this.gk(this.opp(t));
        this.fireKick(p, { kind: 'header', toGoal: true, aimZ: g && g.z > 0 ? -1 : 1, aimY: 0.5 });
      } else {
        const defending = this.rel(t, p.x) < -10;
        const target = defending ? null : this.choosePassTarget(p, true, human && this.input.mag > 0.2 ? this.input.x : null, human ? this.input.z : null, 25);
        this.fireKick(p, { kind: 'header', target: target && target.team ? target : null });
      }
      this.emit('header', { pid: p.id });
    }

    checkOffsideTouch(p) {
      const o = this.offside;
      if (!o) return false;
      if (o.team === p.tIdx && o.set.has(p)) {
        const t = this.opp(p.team);
        p.team.st.offsides++;
        this.emit('whistle', { kind: 'offside' });
        this.emit('offside', { side: p.tIdx, name: p.name });
        this.offside = null;
        this.setRestart('freekick', t.idx, U.clamp(p.x, -P.HL + 1, P.HL - 1), U.clamp(p.z, -P.HW + 1, P.HW - 1));
        return true;
      }
      return false;
    }

    gainBall(p, fromTackle) {
      const b = this.ball;
      if (!fromTackle && this.checkOffsideTouch(p)) return;
      this.offside = null;
      const prevTeam = b.lastTeam;
      const passer = b.passer;
      if (!fromTackle) {
        if (passer && passer.tIdx === p.tIdx && passer !== p) { passer.st.passOk++; passer.team.st.passOk++; }
        else if (prevTeam >= 0 && prevTeam !== p.tIdx && this.time - b.kickT < 3) {
          p.st.inter++;
          const off = (b.x - p.x) * p.fz - (b.z - p.z) * p.fx;
          if (!p.anim && Math.abs(off) > 0.35) p.anim = { type: 'stretch', t: 0, dur: 0.45, side: off > 0 ? 1 : -1 };
        }
      }
      b.owner = p; b.last = p; b.lastTeam = p.tIdx; b.shot = null; b.receiver = null; b.curve = 0; b.landing = null; b.through = null;
      b.passer = null;
      p.receiveT = this.time;
      p.nextThink = this.time + 0.1;
      p.touchT = 0;
      if (!p.anim && !b.hold && !fromTackle) p.anim = b.y > 0.9 ? { type: 'chestControl', t: 0, dur: 0.45 } : p.speed > 3 ? { type: 'controlRun', t: 0, dur: 0.3 } : { type: 'controlStand', t: 0, dur: 0.35 };
      if (!b.hold) { b.vy = 0; b.y = BR; }
      this.setDribble(p);
      if (this.human.mode === 'team' && this.human.side === p.tIdx && !p.isGK) this.ctrl = p;
      this.emit('control', { pid: p.id, side: p.tIdx });
      const q = this.buffered;
      if (q) {
        this.buffered = null;
        if (p === this.ctrl && this.time - q.t < 0.7 && !b.hold) { p.anim = null; this.press(q.action, q.o); }
      }
    }

    // ------------------------------------------------------------ resultado
    allPlayersStats() {
      const out = [];
      for (const t of this.teams) {
        for (const p of t.players) out.push({ side: t.idx, id: p.id, name: p.name, st: p.st, role: p.role, sentOff: p.sentOff });
        if (t.outStats) for (const id in t.outStats) out.push({ side: t.idx, id: +id, name: t.outStats[id].name, st: t.outStats[id].st, role: '' });
      }
      return out;
    }

    ratings() {
      const r = {};
      const res = this.score;
      for (const s of this.allPlayersStats()) {
        const st = s.st;
        const my = res[s.side], op = res[1 - s.side];
        let v = 6.2 + (my > op ? 0.35 : my < op ? -0.3 : 0);
        v += st.goals * 1.0 + st.assists * 0.6 + st.passOk * 0.035 - (st.passes - st.passOk) * 0.06 + st.onT * 0.12 + st.tackleOk * 0.15 + st.inter * 0.12 + st.saves * 0.35 - st.fouls * 0.08;
        if (s.role === 'GK' || FC.POS_GROUP[s.role] === 'DF') v += op === 0 ? 0.5 : -op * 0.2;
        if (s.sentOff) v -= 1.2;
        r[s.id] = Math.round(U.clamp(v, 3.5, 10) * 10) / 10;
      }
      return r;
    }

    // resultado no formato da carreira
    result(lineups) {
      const res = { hg: this.score[0], ag: this.score[1], events: [], cards: [], injuries: [], ratings: this.ratings(), lineups, subs: [this.teams[0].subs.slice(), this.teams[1].subs.slice()], stats: this.teamStats() };
      for (const e of this.log) {
        if (e.type === 'goal') res.events.push({ type: 'goal', side: e.side, pid: e.pid, assist: e.assist, min: e.min, own: e.own, dist: e.kind === 'penalty' ? null : e.dist, kind: e.kind });
        else if (e.type === 'card') res.cards.push({ side: e.side, pid: e.pid, type: e.card });
        else if (e.type === 'injury') res.injuries.push({ side: e.side, pid: e.pid, weeks: e.weeks });
      }
      if (this.pen) res.pen = this.pen.winner;
      // números individuais para o banco de estatísticas (defesas, desarmes, interceptações)
      res.pst = {};
      for (const s of this.allPlayersStats()) res.pst[s.id] = { sv: s.st.saves, tk: s.st.tackleOk, it: s.st.inter };
      return res;
    }

    teamStats() {
      const tot = this.possT[0] + this.possT[1] || 1;
      return this.teams.map((t, i) => ({ poss: Math.round(this.possT[i] / tot * 100), shots: t.st.shots, onT: t.st.onT, passes: t.st.passes, passOk: t.st.passOk, fouls: t.st.fouls, corners: t.st.corners, offsides: t.st.offsides, yellow: t.st.yellow, red: t.st.red, saves: t.st.saves }));
    }
  }

  FC.Match = Match;
  FC.MatchConst = { BR, G };
})(window.FC = window.FC || {});
