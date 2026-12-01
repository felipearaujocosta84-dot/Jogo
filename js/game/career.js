/* FOOTBALL CAREER 3D - lógica da carreira de JOGADOR e de TREINADOR */
(function (FC) {
  'use strict';
  const U = FC.U, DB = FC.DB, Season = FC.Season;

  const Career = {
    save: null,
    rng: null,

    // ---------------- Criação ----------------
    // mundo da carreira: mesmo mundo que o jogador viu ao escolher o clube, com elencos do país dele carregados
    makeWorld(o) {
      const probe = DB.createWorld(o.seed, 2026, { mode: o.worldMode });
      const c = probe.clubs[o.clubId];
      const focus = c ? [c.nat] : [];
      const world = DB.createWorld(o.seed, 2026, { mode: o.worldMode, focus });
      if (world.clubs[o.clubId]) DB.ensureSquad(world, o.clubId);
      return world;
    },

    newPlayerCareer(o) {
      const seed = o.seed = o.seed || (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      const world = Career.makeWorld(o);
      const rng = FC.makeRng(seed ^ 0x9e3779b9);
      const club = world.clubs[o.clubId];
      const age = U.clamp(o.age | 0, 16, 23);
      const ovr = { 16: 55, 17: 57, 18: 59, 19: 61, 20: 62, 21: 63, 22: 64, 23: 65 }[age];
      const p = DB.newPlayer(world, rng, { pos: o.pos, age, ovr, nat: o.nat, clubId: club.id, name: o.name, look: o.look, wealth: world.leagues[club.leagueId].wealth });
      p.pot = U.clamp(80 + (21 - age) * 2 + rng.int(0, 6), 78, 95);
      p.contract = world.year + 3;
      p.wage = Math.round(DB.fairWage(p, world.leagues[club.leagueId].wealth) * 0.9 / 100) * 100;
      p.userControlled = true;
      p.look = FC.Appearance.normalize(o.look);
      p.nick = o.nick || ''; p.backPref = o.backPref || 0;
      club.playerIds.push(p.id);
      DB.assignNumbers(world, club);
      if (o.num) Career.setNumber(p, o.num, world);
      DB.ensureNationalPools(world, rng, [o.nat]);
      const save = {
        v: 3, mode: 'player', created: Date.now(), world, rngState: 0,
        user: { pid: p.id, clubId: club.id, xp: 0, points: 0, training: 1, money: 0, awards: [], trophies: [], history: [], calls: 0, offers: [], pending: null, retired: false, lastRating: null, ratings: [] },
        inbox: []
      };
      Career.use(save, rng);
      Season.start(world, rng, club.leagueId);
      Career.msg('Bem-vinda ao ' + club.name, `Você assinou seu primeiro contrato profissional até ${p.contract}. Salário: ${U.fmtMoney(p.wage)} por semana. Treine, jogue bem e conquiste espaço no time titular.`);
      return save;
    },

    newManagerCareer(o) {
      const seed = o.seed = o.seed || (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      const world = Career.makeWorld(o);
      const rng = FC.makeRng(seed ^ 0x51ed270b);
      const club = world.clubs[o.clubId];
      const save = {
        v: 3, mode: 'manager', created: Date.now(), world, rngState: 0,
        user: { name: o.name, nat: o.nat, age: o.age || 40, clubId: club.id, rep: Math.round(U.clamp(club.rep * 0.55 + 15, 20, 70)), confidence: 60, objective: null,
          lineup: null, instructions: {}, listed: [], offers: [], jobOffers: [], history: [], trophies: [], fired: false, record: { w: 0, d: 0, l: 0 } },
        inbox: []
      };
      Career.use(save, rng);
      Season.start(world, rng, club.leagueId);
      save.user.objective = Career.boardObjective(world, club);
      save.user.lineup = DB.autoLineup(world, club, club.formation);
      Career.msg('Você é a nova técnica do ' + club.name, `A diretoria definiu o objetivo da temporada: ${save.user.objective.text}. Orçamento para contratações: ${U.fmtMoney(club.budget)}.`);
      return save;
    },

    // troca o número da camisa (se outro companheiro usa, os dois trocam)
    setNumber(p, num, world) {
      world = world || Career.save.world;
      num = U.clamp(num | 0, 1, 99);
      const club = world.clubs[p.clubId];
      if (club) { const other = club.playerIds.map((id) => world.players[id]).find((q) => q && q !== p && q.num === num); if (other) other.num = p.num; }
      p.num = num;
    },

    // aplica o editor de personagem sem mexer em evolução, contrato, estatísticas ou histórico
    applyAppearance(o) {
      const p = Career.userPlayer(); if (!p) return;
      if (o.name && o.name.trim().length >= 3) p.name = o.name.trim();
      p.nick = (o.nick || '').trim(); p.backPref = o.backPref || 0;
      p.look = FC.Appearance.normalize(o.look);
      if (o.num) Career.setNumber(p, o.num);
      Career.persist();
    },

    use(save, rng) {
      Career.save = save;
      // v9.1: personagem própria da atleta: o modelo começa a carregar já ao abrir a carreira
      try { const up = save.mode === 'player' && save.user && save.world && save.world.players && save.world.players[save.user.pid]; const ch = up && up.look && up.look.char; if (ch && FC.Characters && FC.Characters.isCustom(ch)) FC.Characters.ensure(ch); } catch (e) { /* */ }
      Career.rng = rng || FC.makeRng(save.rngState || 12345);
      if (!rng && save.rngState) Career.rng.setState(save.rngState);
      // carreiras salvas antes do banco mundial continuam (mundo fictício, calendário novo)
      const W = save.world;
      if (W && W.season && W.season.v !== 3) {
        Season.migrate(W, Career.rng);
        save.v = 3;
      }
      if (W && !W.runnersUp) W.runnersUp = {};
    },

    persist() {
      const s = Career.save; if (!s) return false;
      s.rngState = Career.rng.getState();
      return FC.Storage.saveCareer(s);
    },

    msg(title, body) {
      const s = Career.save;
      s.inbox.unshift({ title, body, y: s.world.year, i: s.world.season ? s.world.season.idx : 0 });
      if (s.inbox.length > 40) s.inbox.length = 40;
    },

    // ---------------- Consultas ----------------
    get world() { return Career.save.world; },
    userClub() { return Career.save.world.clubs[Career.save.user.clubId]; },
    userPlayer() { return Career.save.mode === 'player' ? Career.save.world.players[Career.save.user.pid] : null; },
    slot() { const S = Career.save.world.season; return S.slots[S.idx]; },

    slotLabel(slot) {
      const S = Career.save.world.season, W = Career.save.world;
      if (!slot) return '';
      if (slot.t === 'L') return 'Rodada ' + (slot.i + 1) + ' de ' + S.R;
      if (slot.t === 'INT') return 'Data FIFA — convocações';
      if (slot.t === 'END') return 'Fim de temporada';
      if (slot.t === 'C') {
        const fx = Career.userFixture(slot);
        const it = fx ? slot.items.find((x) => x.c === fx.comp) : slot.items[0];
        const inst = it && S.comps[it.c];
        if (!inst) return 'Competições';
        const base = FC.Comps.name(W, it.c) + ' — ' + FC.Comps.label(W, inst, it.s, it.md);
        const others = slot.items.map((x) => x.c).filter((c, i, a) => a.indexOf(c) === i).length - 1;
        return (slot.nat && !fx ? 'Data FIFA · ' : '') + base + (others > 0 && !fx ? ` (+${others})` : '');
      }
      return '';
    },

    compName(comp) {
      const W = Career.save.world;
      if (FC.Comps.def(W, comp)) return FC.Comps.name(W, comp);
      const L = W.leagues[comp];
      return L ? L.name : comp;
    },

    userTeamIdFor(slot) {
      const s = Career.save;
      if (slot && slot.nat) {
        if (s.mode !== 'player') return null;
        const p = Career.userPlayer();
        return 'NAT_' + p.nat;
      }
      return s.user.clubId;
    },

    userFixture(slotArg) {
      const slot = slotArg || Career.slot();
      if (!slot || slot.t === 'END' || slot.t === 'INT') return null;
      const W = Career.save.world;
      const tid = Career.userTeamIdFor(slot);
      if (!tid) return null;
      const fxs = Season.slotFixtures(W, slot, Career.rng);
      const fx = fxs.find((f) => Season.fxTeams(f).indexOf(tid) >= 0 && !f.m.done);
      if (!fx) return null;
      if (slot.nat) {
        const ids = DB.nationSquadIds(W, tid.slice(4));
        if (ids.indexOf(Career.save.user.pid) < 0) return null;
      }
      return fx;
    },

    windowOpen() {
      const S = Career.save.world.season;
      const slot = S.slots[S.idx];
      if (!slot) return false;
      if (S.idx <= 3) return true;
      if (slot.t === 'L' && slot.i >= Math.floor(S.R * 0.45) && slot.i <= Math.floor(S.R * 0.55)) return true;
      return false;
    },

    // Situação do jogador do usuário para a próxima partida
    playerStatus(fx) {
      const s = Career.save, W = s.world, p = Career.userPlayer();
      if (p.injury > 0) return { code: 'injured', text: `Lesionado (${p.injury} semana(s) de recuperação)` };
      if (p.susp > 0) return { code: 'suspended', text: `Suspenso (${p.susp} jogo(s))` };
      const [h, a] = Season.fxTeams(fx);
      const tid = h === Career.userTeamIdFor(Career.slot()) ? h : a;
      const club = DB.club(W, tid);
      // o técnico dá chances à jovem promessa: bônus de seleção conforme forma e notas recentes
      const rs = s.user.ratings.slice(-4);
      const avgR = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 6.5;
      const bonus = Math.round(U.clamp(5 + p.form * 1.5 + (avgR - 6.5) * 3, 2, 10));
      const realOvr = p.ovr;
      p.ovr += bonus;
      const lu = DB.autoLineup(W, club, club.formation);
      p.ovr = realOvr;
      if (lu.xi.indexOf(p.id) < 0 && lu.bench.indexOf(p.id) < 0) {
        // sempre relacionado se não estiver muito abaixo
        const worst = lu.bench.length ? lu.bench[lu.bench.length - 1] : null;
        if (worst && W.players[worst].ovr <= p.ovr + 12) lu.bench[lu.bench.length - 1] = p.id;
      }
      if (lu.xi.indexOf(p.id) >= 0) return { code: 'start', text: 'Titular', lineup: lu };
      if (lu.bench.indexOf(p.id) >= 0) return { code: 'bench', text: 'Reserva', lineup: lu };
      return { code: 'out', text: 'Fora dos relacionados', lineup: lu };
    },

    // ---------------- Escalação do treinador ----------------
    validateLineup() {
      const s = Career.save; if (s.mode !== 'manager') return [];
      const W = s.world, club = Career.userClub();
      let lu = s.user.lineup;
      const issues = [];
      if (!lu || !FC.FORMATIONS[lu.formation]) lu = s.user.lineup = DB.autoLineup(W, club, club.formation);
      const avail = (id) => id && W.players[id] && W.players[id].clubId === club.id && DB.available(W.players[id]);
      const used = new Set();
      lu.xi = lu.xi.map((id) => { if (avail(id) && !used.has(id)) { used.add(id); return id; } if (id && W.players[id]) issues.push(W.players[id].name + ' está indisponível'); return null; });
      lu.bench = (lu.bench || []).filter((id) => avail(id) && !used.has(id) && (used.add(id), true));
      const slots = FC.FORMATIONS[lu.formation];
      lu.xi.forEach((id, i) => {
        if (id) return;
        const cands = DB.squad(W, club).filter((p) => DB.available(p) && !used.has(p.id)).sort((a, b) => (b.ovr - FC.positionPenalty(slots[i][0], b.pos)) - (a.ovr - FC.positionPenalty(slots[i][0], a.pos)));
        if (cands[0]) { lu.xi[i] = cands[0].id; used.add(cands[0].id); lu.bench = lu.bench.filter((x) => x !== cands[0].id); }
      });
      while (lu.bench.length < 9) {
        const c = DB.squad(W, club).filter((p) => DB.available(p) && !used.has(p.id)).sort((a, b) => b.ovr - a.ovr)[0];
        if (!c) break; lu.bench.push(c.id); used.add(c.id);
      }
      club.formation = lu.formation;
      return issues;
    },

    lineupFor(teamId) {
      const s = Career.save, W = s.world;
      if (s.mode === 'manager' && teamId === s.user.clubId) { Career.validateLineup(); return U.deepClone(s.user.lineup); }
      const club = DB.club(W, teamId);
      return DB.autoLineup(W, club, club.formation);
    },

    boardObjective(world, club) {
      const L = world.leagues[club.leagueId];
      const ranked = L.clubIds.slice().sort((a, b) => world.clubs[b].rep - world.clubs[a].rep);
      const r = ranked.indexOf(club.id), n = ranked.length;
      if (L.tier === 2) return r < 4 ? { pos: L.up || 3, text: 'Conquistar o acesso' } : { pos: Math.ceil(n / 2), text: 'Terminar na metade de cima' };
      if (r === 0) return { pos: 1, text: 'Ser campeão da liga' };
      if (r <= 3) return { pos: 4, text: 'Terminar entre os 4 primeiros' };
      if (r < n / 2) return { pos: Math.ceil(n / 2), text: 'Terminar na metade de cima' };
      if (L.down) return { pos: n - L.down, text: 'Evitar o rebaixamento' };
      return { pos: n - 3, text: 'Evitar as últimas posições' };
    },

    // ---------------- Montagem dos times para o motor 3D ----------------
    matchTeam(teamId, lineup, opts) {
      const quick = !!(opts && opts.world);
      const W = quick ? opts.world : Career.save.world;
      const club = DB.club(W, teamId);
      const mk = (id, role) => {
        const p = W.players[id]; if (!p) return null;
        return { id: p.id, name: p.name, num: p.num, pos: p.pos, role, attrs: Object.assign({}, p.attrs), ovr: p.ovr, look: p.look, fit: p.fit, backName: FC.Appearance.backName(p),
          isUser: !quick && Career.save.mode === 'player' && p.id === Career.save.user.pid,
          instr: !quick && Career.save.mode === 'manager' && teamId === Career.save.user.clubId ? (Career.save.user.instructions[p.id] || '') : '' };
      };
      const slots = FC.FORMATIONS[lineup.formation];
      return {
        id: club.id, name: club.name, short: club.short, c1: club.c1, c2: club.c2, isNation: !!club.isNation, kits: DB.kitsOf(club),
        formation: lineup.formation, tactics: Object.assign({ mentality: 1, marking: 0, pressing: 1 }, club.tactics || {}),
        players: lineup.xi.map((id, i) => mk(id, slots[i][0])).filter(Boolean),
        bench: lineup.bench.map((id) => mk(id, null)).filter(Boolean),
        stadium: club.stadium
      };
    },

    // Prepara a próxima partida do usuário (para jogar em 3D ou simular)
    prepareMatch() {
      const s = Career.save, W = s.world;
      const fx = Career.userFixture(); if (!fx) return null;
      const [hid, aid] = Season.fxTeams(fx);
      [hid, aid].forEach((id) => { if (W.clubs[id]) DB.ensureSquad(W, id); });
      const slot = Career.slot();
      const userTeam = Career.userTeamIdFor(slot);
      const userSide = hid === userTeam ? 0 : 1;
      const lh = Career.lineupFor(hid), la = Career.lineupFor(aid);
      const info = { fx, hid, aid, userSide, lineups: [lh, la], comp: Career.compName(fx.comp), round: fx.kind === 'league' ? 'Rodada ' + (fx.round + 1) : FC.Comps.label(W, W.season.comps[fx.comp], fx.stage, fx.md),
        neutral: !!fx.m.neutral, knockout: Season.fxOpts(W, fx).knockout };
      if (s.mode === 'player') {
        const st = Career.playerStatus(fx);
        info.status = st;
        if (st.code === 'start' || st.code === 'bench') info.lineups[userSide] = st.lineup;
      }
      return info;
    },

    // Times prontos para o motor da partida. enterAt: minuto de entrada do jogador reserva
    engineTeams(info, enterAt) {
      const s = Career.save;
      const teams = [Career.matchTeam(info.hid, info.lineups[0]), Career.matchTeam(info.aid, info.lineups[1])];
      if (s.mode === 'player' && enterAt) {
        // o jogador entra no lugar do titular mais parecido
        const t = teams[info.userSide];
        const p = Career.userPlayer();
        const benchIdx = t.bench.findIndex((b) => b.id === p.id);
        if (benchIdx >= 0) {
          const me = t.bench[benchIdx];
          let best = 1, bv = -1e9;
          t.players.forEach((pl, i) => { if (i === 0) return; const v = -FC.positionPenalty(pl.role, p.pos) * 10 - pl.ovr; if (v > bv) { bv = v; best = i; } });
          const out = t.players[best];
          me.role = out.role;
          t.players[best] = me;
          t.bench.splice(benchIdx, 1, out);
          t.subsUsed = 1;
          t.subbedOut = [out.id];
          t.subbedIn = [me.id];
        }
      }
      return teams;
    },

    // Para jogador reserva: decide se entra no jogo e em qual minuto
    benchDecision() {
      const p = Career.userPlayer();
      const chance = U.clamp(0.35 + p.form * 0.08 + (Career.save.user.ratings.slice(-3).reduce((a, b) => a + b, 0) / Math.max(1, Career.save.user.ratings.slice(-3).length) - 6.5) * 0.1, 0.15, 0.75);
      if (Career.rng() > chance) return 0;
      return Career.rng.int(55, 78);
    },

    // Simula a partida do usuário (sem 3D)
    simulateUserMatch(info) {
      const s = Career.save, W = s.world, rng = Career.rng;
      const home = DB.club(W, info.hid), away = DB.club(W, info.aid);
      let lineups = info.lineups.map((l) => U.deepClone(l));
      let enter = 0;
      if (s.mode === 'player' && info.status.code === 'bench') enter = Career.benchDecision();
      const res = FC.QuickSim.match(W, rng, home, away, { homeLineup: lineups[0], awayLineup: lineups[1], knockout: info.knockout, neutral: info.neutral });
      if (s.mode === 'player') {
        const pid = s.user.pid;
        const side = info.userSide;
        if (info.status.code === 'bench') {
          res.subs[side] = res.subs[side].filter((x) => x !== pid);
          if (enter) { res.subs[side].push(pid); res.ratings[pid] = Math.round(U.clamp(6.2 + rng.gauss() * 0.4, 4, 9) * 10) / 10; }
          else delete res.ratings[pid];
          res.events.forEach((e) => { if (e.pid === pid) e.pid = null; });
          if (enter) {
            // chance de participar dos gols do time depois de entrar
            const p = W.players[pid];
            const w = FC.QuickSim.scoreWeight({ p, role: p.pos }) / 9;
            res.events.forEach((e) => {
              if (e.side !== side || e.min < enter) return;
              if (rng() < U.clamp(w * 1.6, 0.05, 0.45)) { e.pid = pid; res.ratings[pid] += 0.9; }
              else if (!e.assist && rng() < 0.2) { e.assist = pid; res.ratings[pid] += 0.5; }
            });
            res.ratings[pid] = Math.round(U.clamp(res.ratings[pid], 3.5, 10) * 10) / 10;
          }
        }
        res.userEntered = enter;
      }
      return Career.finishUserMatch(info, res);
    },

    // Registra o resultado (3D ou simulado) e efeitos na carreira
    finishUserMatch(info, res) {
      const s = Career.save, W = s.world, rng = Career.rng;
      Season.applyResult(W, rng, info.fx, res);
      if (info.fx.kind === 'comp' && W.season.comps[info.fx.comp] && W.season.comps[info.fx.comp].kind === 'nation') {
        s.user.natComps = s.user.natComps || [];
        if (s.user.natComps.indexOf(info.fx.comp) < 0) s.user.natComps.push(info.fx.comp);
      }
      const my = info.userSide === 0 ? res.hg : res.ag, op = info.userSide === 0 ? res.ag : res.hg;
      const report = { res, my, op, lines: [] };
      if (s.mode === 'player') {
        const pid = s.user.pid, p = W.players[pid];
        const r = res.ratings[pid];
        if (r !== undefined) {
          const goals = res.events.filter((e) => e.pid === pid).length;
          const assists = res.events.filter((e) => e.assist === pid).length;
          let xp = Math.max(4, Math.round((r - 5) * 26)) + goals * 22 + assists * 14;
          const best = Object.keys(res.ratings).reduce((a, k) => (res.ratings[k] > res.ratings[a] ? k : a), Object.keys(res.ratings)[0]);
          if (+best === pid) { xp += 20; report.lines.push('Você foi eleita a melhor em campo!'); }
          Career.gainXp(xp);
          s.user.ratings.push(r); if (s.user.ratings.length > 10) s.user.ratings.shift();
          s.user.lastRating = r;
          report.xp = xp; report.rating = r; report.goals = goals; report.assists = assists;
          if (res.injuries.some((i) => i.pid === pid)) report.lines.push(`Você se lesionou e ficará ${p.injury} semana(s) fora.`);
          if (res.cards.some((c) => c.pid === pid && c.type === 'R')) report.lines.push('Você foi expulsa e cumprirá suspensão.');
        } else report.lines.push('Você não entrou em campo nesta partida.');
      } else {
        const u = s.user;
        if (my > op) u.record.w++; else if (my < op) u.record.l++; else u.record.d++;
        if (info.fx.kind === 'league' || info.fx.kind === 'comp') {
          const myS = DB.teamStrength(W, DB.club(W, info.userSide === 0 ? info.hid : info.aid), info.lineups[info.userSide]);
          const opS = DB.teamStrength(W, DB.club(W, info.userSide === 0 ? info.aid : info.hid), info.lineups[1 - info.userSide]);
          const fav = myS - opS;
          let d = my > op ? 3 - fav * 0.12 : my === op ? 0.5 - fav * 0.1 : -3 - fav * 0.15;
          if (info.fx.kind === 'comp' && my < op) d -= 1;
          u.confidence = Math.round(U.clamp(u.confidence + U.clamp(d, -8, 8), 0, 100));
          u.rep = Math.round(U.clamp(u.rep + (my > op ? 0.25 : my < op ? -0.15 : 0), 5, 99) * 100) / 100;
        }
      }
      Career.afterSlot(report);
      return report;
    },

    gainXp(xp) {
      const u = Career.save.user;
      u.xp += xp;
      while (u.xp >= 100) { u.xp -= 100; u.points++; }
    },

    attrCost(v) { return v < 70 ? 1 : v < 80 ? 2 : v < 88 ? 3 : 4; },

    upgradeAttr(key) {
      const s = Career.save, p = Career.userPlayer(), u = s.user;
      const k = key;
      if (!(k in p.attrs)) return 'Atributo inválido';
      if (p.pos !== 'GK' && k === 'gk') return 'Atributo inválido';
      const cost = Career.attrCost(p.attrs[k]);
      if (u.points < cost) return 'Pontos insuficientes';
      if (p.attrs[k] >= 99) return 'Atributo no máximo';
      const test = Object.assign({}, p.attrs); test[k]++;
      if (DB.calcOvr(p.pos, test) > p.pot) return 'Você atingiu o limite do seu potencial atual (' + p.pot + ')';
      p.attrs[k]++; u.points -= cost;
      p.ovr = DB.calcOvr(p.pos, p.attrs);
      p.value = DB.marketValue(p);
      return null;
    },

    // Avança o slot atual (simula os jogos restantes) e processa eventos da semana
    afterSlot(report) {
      const s = Career.save, W = s.world, rng = Career.rng;
      const slot = Career.slot();
      Season.processSlot(W, rng, { userClubId: s.mode === 'manager' ? s.user.clubId : null, userLineup: s.mode === 'manager' ? () => { Career.validateLineup(); return U.deepClone(s.user.lineup); } : null });
      report = report || { lines: [] };
      if (slot.t === 'INT' || (slot.nat && !report.playedNation)) Career.internationalWindow(report, slot);
      if (s.mode === 'player') Career.playerWeek(report, slot);
      else Career.managerWeek(report, slot);
      // eliminação/título em copas
      for (const cid in W.season.comps) {
        const cup = W.season.comps[cid];
        const natC = cup.kind === 'nation';
        if (natC && s.mode !== 'player') continue;
        const tid = natC ? 'NAT_' + Career.userPlayer().nat : s.user.clubId;
        if (cup.winner === tid && !cup._userNoted) {
          cup._userNoted = true;
          const name = FC.Comps.name(W, cid);
          if (!natC || (s.user.natComps || []).indexOf(cid) >= 0) {
            (s.user.trophies = s.user.trophies || []).push({ name, year: W.season.year });
            Career.msg('CAMPEÃO: ' + name + '!', 'Título conquistado! A conquista foi registrada no seu histórico.');
            report.lines.push('Título conquistado: ' + name + '!');
            if (s.mode === 'manager') { s.user.rep = Math.min(99, s.user.rep + 4); s.user.confidence = Math.min(100, s.user.confidence + 15); }
          }
        }
      }
      if (s.mode === 'manager' && !s.user.fired && s.user.confidence < 8 && W.season.idx > 10) {
        s.user.fired = true;
        Career.msg('Você foi demitida', 'A diretoria perdeu a confiança no seu trabalho. Procure um novo clube.');
        Career.generateJobOffers(true);
        report.fired = true;
      }
      Career.persist();
      return report;
    },

    // jogo do usuário não acontece neste slot (ou é data FIFA)
    // avança também as datas seguintes de copas em que o usuário não joga (até a próxima rodada da liga ou jogo dele)
    advanceNoMatch() {
      const rep = Career.afterSlot({ lines: [] });
      let guard = 0;
      while (guard++ < 30) {
        const slot = Career.slot();
        if (!slot || slot.t !== 'C' || rep.fired) break;
        if (Career.userFixture(slot)) break;
        if (slot.nat && Career.save.mode === 'player' && DB.nationSquadIds(Career.save.world, Career.userPlayer().nat).indexOf(Career.save.user.pid) >= 0) break;
        const r2 = Career.afterSlot({ lines: [] });
        r2.lines.forEach((l) => { if (rep.lines.indexOf(l) < 0) rep.lines.push(l); });
      }
      return rep;
    },

    playerWeek(report, slot) {
      const s = Career.save, W = s.world, rng = Career.rng, u = s.user, p = Career.userPlayer();
      const xpT = [10, 18, 28][u.training];
      Career.gainXp(xpT);
      u.money += p.wage;
      if (p.injury <= 0 && rng() < [0.002, 0.006, 0.018][u.training]) {
        p.injury = rng.int(1, 3);
        report.lines.push(`Lesão no treino: ${p.injury} semana(s) de recuperação.`);
        Career.msg('Lesão no treino', `Você sentiu uma lesão e ficará ${p.injury} semana(s) fora.`);
      }
      // propostas na janela do meio da temporada
      const S = W.season;
      if (slot.t === 'L' && slot.i === Math.floor(S.R * 0.5)) Career.generatePlayerOffers('meio');
      // renovação
      if (slot.t === 'L' && slot.i === Math.floor(S.R * 0.6) && p.contract <= W.year) {
        const club = W.clubs[p.clubId];
        if (p.ovr >= Season.clubAvg(W, club) - 7) {
          const wage = Math.round(DB.fairWage(p, W.leagues[club.leagueId].wealth) * 1.1 / 100) * 100;
          u.offers.push({ clubId: club.id, wage, years: 3, renewal: true });
          Career.msg('Proposta de renovação', `${club.name} quer renovar seu contrato por 3 anos com salário de ${U.fmtMoney(wage)}/semana.`);
        } else Career.msg('Contrato perto do fim', 'O clube ainda não decidiu renovar seu contrato. Jogue bem para receber propostas.');
      }
    },

    generatePlayerOffers(when) {
      const s = Career.save, W = s.world, rng = Career.rng, p = Career.userPlayer();
      const club = W.clubs[p.clubId];
      const avgR = s.user.ratings.length ? s.user.ratings.reduce((a, b) => a + b, 0) / s.user.ratings.length : 6.3;
      const perf = (avgR - 6.4) * 0.5 + p.s.goals * 0.03;
      const cands = Object.values(W.clubs).filter((c) => c.id !== club.id && !(W.leagues[c.leagueId] || { noLeague: true }).noLeague && Math.abs(Season.clubLevel(W, c) - p.ovr) < 7 + perf * 5);
      rng.shuffle(cands);
      let n = 0;
      for (const c of cands) {
        if (n >= (when === 'fim' ? 3 : 2)) break;
        if (rng() > 0.25 + perf) continue;
        const L = W.leagues[c.leagueId];
        const wage = Math.round(DB.fairWage(p, L.wealth) * rng.range(1.0, 1.45) / 100) * 100;
        s.user.offers.push({ clubId: c.id, wage, years: rng.int(2, 5), fee: p.value });
        Career.msg('Proposta de ' + c.name, `${c.name} (${L.name}) oferece ${U.fmtMoney(wage)}/semana por ${s.user.offers[s.user.offers.length - 1].years} anos. Veja em Transferências.`);
        n++;
      }
      // garantia: se o contrato acabou, sempre há pelo menos 2 propostas
      if (when === 'fim' && p.contract <= W.year && !s.user.offers.some((o) => o.renewal)) {
        const low = Object.values(W.clubs).filter((c) => !(W.leagues[c.leagueId] || { noLeague: true }).noLeague && c.id !== club.id && Season.clubLevel(W, c) <= p.ovr + 2).sort(() => rng() - 0.5).slice(0, 2);
        low.forEach((c) => {
          if (s.user.offers.some((o) => o.clubId === c.id)) return;
          s.user.offers.push({ clubId: c.id, wage: Math.round(DB.fairWage(p, W.leagues[c.leagueId].wealth) / 100) * 100, years: 2, fee: 0 });
        });
      }
    },

    respondOffer(index, accept) {
      const s = Career.save, W = s.world, u = s.user, p = Career.userPlayer();
      const o = u.offers[index]; if (!o) return null;
      u.offers.splice(index, 1);
      if (!accept) return 'Proposta recusada.';
      if (o.renewal) {
        p.contract = W.year + o.years; p.wage = o.wage;
        u.offers = u.offers.filter((x) => !x.renewal);
        Career.msg('Contrato renovado', `Novo contrato até ${p.contract}, salário ${U.fmtMoney(o.wage)}/semana.`);
        Career.persist();
        return 'Contrato renovado!';
      }
      const c = W.clubs[o.clubId];
      DB.ensureSquad(W, c);
      if (W.season.slots[W.season.idx] && W.season.slots[W.season.idx].t === 'END' || u.seasonEndPhase) {
        Season.transfer(W, p, c.id, p.contract > W.year ? o.fee : 0, o.wage, o.years);
        u.clubId = c.id; u.offers = [];
        if (W.season.idx === 0 && W.season.userLeague !== c.leagueId) Season.start(W, Career.rng, c.leagueId);
        Career.msg('Transferência concluída', `Você é o novo reforço do ${c.name}!`);
        Career.persist();
        return 'Você foi transferida para o ' + c.name + '!';
      }
      u.pending = o; u.offers = u.offers.filter((x) => x.clubId !== o.clubId);
      Career.msg('Pré-contrato assinado', `Você se transferirá para o ${c.name} ao fim da temporada.`);
      Career.persist();
      return 'Acordo fechado! Você se muda para o ' + c.name + ' ao fim da temporada.';
    },

    internationalWindow(report, slot) {
      const s = Career.save, W = s.world, rng = Career.rng;
      if (s.mode !== 'player') return;
      if (slot && slot.nat) {
        const p0 = Career.userPlayer();
        const called = DB.nationSquadIds(W, p0.nat).indexOf(p0.id) >= 0;
        report.lines.push(called ? 'Data FIFA: sua seleção não jogou nesta data.' : 'Você não foi convocada nesta data FIFA.');
        return;
      }
      const p = Career.userPlayer();
      const ids = DB.nationSquadIds(W, p.nat);
      if (ids.indexOf(p.id) >= 0 && p.injury <= 0) {
        s.user.calls++;
        const goals = rng.poisson(FC.POS_GROUP[p.pos] === 'FW' ? 0.5 : FC.POS_GROUP[p.pos] === 'MF' ? 0.2 : 0.05);
        p.intl.caps += 2; p.intl.goals += goals;
        Career.gainXp(25);
        const nat = FC.NATIONS[p.nat][0];
        Career.msg('Convocado pela seleção!', `Você foi convocada pela seleção de ${nat} para os amistosos da data FIFA${goals ? ' e marcou ' + goals + ' gol(s)' : ''}.`);
        report.lines.push(`Convocação: seleção de ${nat} (2 jogos${goals ? ', ' + goals + ' gol(s)' : ''}).`);
      } else {
        report.lines.push('Você não foi convocada nesta data FIFA.');
      }
    },

    managerWeek(report, slot) {
      const s = Career.save, W = s.world, rng = Career.rng, u = s.user;
      const club = Career.userClub();
      // propostas por jogadores listados
      if (Career.windowOpen()) {
        for (const pid of u.listed.slice()) {
          const p = W.players[pid];
          if (!p || p.clubId !== club.id) { u.listed = u.listed.filter((x) => x !== pid); continue; }
          if (rng() < 0.4) {
            const buyers = Object.values(W.clubs).filter((c) => c.id !== club.id && c.budget > p.value * 0.8 && Math.abs(Season.clubAvg(W, c) - p.ovr) < 8);
            if (buyers.length) {
              const b = rng.pick(buyers);
              const amount = Math.round(p.value * rng.range(0.8, 1.25) / 1e4) * 1e4;
              u.offers.push({ pid, clubId: b.id, amount });
              Career.msg('Proposta por ' + p.name, `${b.name} oferece ${U.fmtMoney(amount)}. Responda em Transferências.`);
            }
          }
        }
      }
      // limite de propostas antigas
      if (u.offers.length > 8) u.offers = u.offers.slice(-8);
    },

    // ---------------- Mercado do treinador ----------------
    marketSearch(f) {
      const s = Career.save, W = s.world, club = Career.userClub();
      f = f || {};
      let list = Object.values(W.players).filter((p) => p.clubId !== club.id && !p.userControlled);
      if (f.pos) list = list.filter((p) => p.pos === f.pos);
      if (f.maxValue) list = list.filter((p) => p.value <= f.maxValue);
      if (f.minOvr) list = list.filter((p) => p.ovr >= f.minOvr);
      if (f.free) list = list.filter((p) => !p.clubId);
      if (f.league) list = list.filter((p) => p.clubId && W.clubs[p.clubId] && W.clubs[p.clubId].leagueId === f.league);
      return list.sort((a, b) => b.ovr - a.ovr || a.value - b.value).slice(0, 60);
    },

    makeBid(pid, amount) {
      const s = Career.save, W = s.world, rng = Career.rng, club = Career.userClub(), p = W.players[pid];
      if (!p) return { ok: false, msg: 'Jogadora não encontrada.' };
      if (!Career.windowOpen()) return { ok: false, msg: 'A janela de transferências está fechada.' };
      if (club.playerIds.length >= 30) return { ok: false, msg: 'Elenco cheio (máximo 30 jogadoras).' };
      if (amount > club.budget) return { ok: false, msg: 'Orçamento insuficiente.' };
      const L = W.leagues[club.leagueId];
      const wage = Math.round(DB.fairWage(p, L.wealth) * 1.15 / 100) * 100;
      if (DB.wageBill(W, club) + wage > club.wageBudget * 1.08) return { ok: false, msg: `Orçamento salarial insuficiente (salário pedido: ${U.fmtMoney(wage)}/semana).` };
      const seller = p.clubId && W.clubs[p.clubId];
      if (seller) {
        const need = p.value * (seller.rep > club.rep ? 1.25 : 1.05) * (seller.playerIds.length <= 20 ? 1.3 : 1);
        if (amount < need) return { ok: false, msg: `${seller.name} recusou. Eles esperam algo perto de ${U.fmtMoney(Math.round(need / 1e5) * 1e5)}.` };
      }
      if (club.rep < (seller ? seller.rep : 0) - 18 && rng() < 0.7) return { ok: false, msg: `${p.name} não quer se transferir para um clube de menor expressão.` };
      const from = seller ? seller.name : 'sem clube';
      Season.transfer(W, p, club.id, seller ? amount : 0, wage, rng.int(2, 5));
      Career.msg('Contratação concluída', `${p.name} (${FC.POS_SHORT[p.pos]}, ${p.ovr}) chegou de ${from}.`);
      Career.persist();
      return { ok: true, msg: `${p.name} é o novo reforço do clube!` };
    },

    respondSaleOffer(index, accept) {
      const s = Career.save, W = s.world, u = s.user;
      const o = u.offers[index]; if (!o) return '';
      u.offers.splice(index, 1);
      if (!accept) return 'Proposta recusada.';
      const p = W.players[o.pid], buyer = W.clubs[o.clubId];
      if (!p || p.clubId !== u.clubId) return 'Jogadora não está mais no clube.';
      if (Career.userClub().playerIds.length <= 18) return 'Elenco muito curto para vender (mínimo 18).';
      Season.transfer(W, p, buyer.id, o.amount, p.wage, 3);
      u.listed = u.listed.filter((x) => x !== p.id);
      u.offers = u.offers.filter((x) => x.pid !== p.id);
      if (u.lineup) { u.lineup.xi = u.lineup.xi.map((x) => (x === p.id ? null : x)); u.lineup.bench = u.lineup.bench.filter((x) => x !== p.id); }
      Career.validateLineup();
      Career.msg('Venda concluída', `${p.name} foi vendido ao ${buyer.name} por ${U.fmtMoney(o.amount)}.`);
      Career.persist();
      return `${p.name} vendido por ${U.fmtMoney(o.amount)}.`;
    },

    releasePlayer(pid) {
      const s = Career.save, W = s.world, club = Career.userClub(), p = W.players[pid];
      if (!p || p.clubId !== club.id) return 'Jogadora inválida.';
      if (club.playerIds.length <= 18) return 'Elenco muito curto (mínimo 18).';
      const cost = p.wage * 10;
      club.budget -= cost;
      Season.release(W, p);
      if (s.user.lineup) { s.user.lineup.xi = s.user.lineup.xi.map((x) => (x === pid ? null : x)); s.user.lineup.bench = s.user.lineup.bench.filter((x) => x !== pid); }
      Career.validateLineup();
      Career.persist();
      return `${p.name} foi dispensado (rescisão de ${U.fmtMoney(cost)}).`;
    },

    generateJobOffers(fired) {
      const s = Career.save, W = s.world, rng = Career.rng, u = s.user;
      const cands = Object.values(W.clubs).filter((c) => c.id !== u.clubId && !(W.leagues[c.leagueId] || { noLeague: true }).noLeague && c.rep <= u.rep + (fired ? 0 : 22) && c.rep >= u.rep - 30);
      rng.shuffle(cands);
      u.jobOffers = cands.slice(0, 3).map((c) => c.id);
    },

    acceptJob(clubId) {
      const s = Career.save, W = s.world, u = s.user;
      const c = W.clubs[clubId]; if (!c) return;
      DB.ensureSquad(W, c);
      u.clubId = clubId; u.fired = false; u.confidence = 60; u.jobOffers = []; u.listed = []; u.offers = [];
      u.instructions = {};
      u.objective = Career.boardObjective(W, c);
      u.lineup = DB.autoLineup(W, c, c.formation);
      Career.msg('Novo desafio: ' + c.name, `Objetivo da diretoria: ${u.objective.text}.`);
      Career.persist();
    },

    // ---------------- Fim de temporada ----------------
    endSeason() {
      const s = Career.save, W = s.world, rng = Career.rng, u = s.user;
      const S = W.season;
      const userLeague = s.mode === 'player' ? W.clubs[u.clubId].leagueId : W.clubs[u.clubId].leagueId;
      const table = Season.table(W, userLeague);
      const pos = table.findIndex((r) => r.id === u.clubId) + 1;
      const out = { year: S.year, pos, league: userLeague, lines: [], awards: [] };
      // registros antes de zerar a temporada
      if (s.mode === 'player') {
        const p = Career.userPlayer();
        u.history.push({ year: S.year, club: W.clubs[p.clubId].name, league: W.leagues[W.clubs[p.clubId].leagueId].name, apps: p.s.apps, goals: p.s.goals, assists: p.s.assists, avg: p.s.apps ? Math.round(p.s.rsum / p.s.apps * 100) / 100 : 0, ovr: p.ovr, pos });
        p.car.apps += p.s.apps; p.car.goals += p.s.goals; p.car.assists += p.s.assists;
      } else {
        const obj = u.objective;
        const met = pos <= obj.pos;
        u.history.push({ year: S.year, club: Career.userClub().name, league: W.leagues[userLeague].name, pos, w: u.record.w, d: u.record.d, l: u.record.l, objective: obj.text, met });
        u.record = { w: 0, d: 0, l: 0 };
        if (met) { u.confidence = Math.min(100, u.confidence + 15); u.rep = Math.min(99, u.rep + 5); out.lines.push('Objetivo da diretoria cumprido: ' + obj.text + '.'); }
        else { u.confidence = Math.max(0, u.confidence - (pos <= obj.pos + 3 ? 8 : 20)); u.rep = Math.max(5, u.rep - 3); out.lines.push('Objetivo não cumprido: ' + obj.text + '.'); }
      }
      if (table[0].id === u.clubId) { u.trophies.push({ name: W.leagues[userLeague].name, year: S.year }); out.lines.push('CAMPEÃO DA LIGA!'); if (s.mode === 'manager') u.rep = Math.min(99, u.rep + 6); }
      const sum = Season.finish(W, rng, { userPlayerId: s.mode === 'player' ? u.pid : null, userClubId: s.mode === 'manager' ? u.clubId : null, userCoachName: s.mode === 'manager' ? u.name : null });
      out.summary = sum;
      if (sum.ceremony) {
        sum.awardNews = FC.Awards.news(W, sum.ceremony);
        Career.registerAwards(sum.ceremony, out);
      }
      if (s.mode === 'player') {
        const p = Career.userPlayer();
        for (const a of sum.awards) if (a.pid === p.id) {
          const name = a.type === 'craque' ? 'Prêmio Craque do Ano' : a.type === 'artilheiro' ? 'Artilheira — ' + W.leagues[a.league].name : 'Melhor jogadora — ' + W.leagues[a.league].name;
          u.awards.push({ name, year: S.year }); out.awards.push(name);
        }
        // envelhecimento do jogador do usuário
        p.age++;
        if (p.age >= 31) { p.attrs.pac = Math.max(20, p.attrs.pac - Career.rng.int(1, 3)); p.attrs.phy = Math.max(20, p.attrs.phy - Career.rng.int(0, 2)); p.ovr = DB.calcOvr(p.pos, p.attrs); }
        if (p.age <= 24) p.pot = Math.min(95, p.pot + (p.ovr >= p.pot - 2 ? 1 : 0));
        if (p.age <= 23) {
          // crescimento natural do jovem (respeitando o potencial)
          const keys = Object.keys(FC.ATTR_WEIGHTS[p.pos]);
          for (let i = 0; i < 8; i++) {
            const k = keys[Career.rng.int(0, keys.length - 1)];
            const t = Object.assign({}, p.attrs); t[k]++;
            if (DB.calcOvr(p.pos, t) <= p.pot) p.attrs[k] = Math.min(99, p.attrs[k] + 1);
          }
          p.ovr = DB.calcOvr(p.pos, p.attrs);
        }
        p.value = DB.marketValue(p);
        if (u.pending) {
          const c = W.clubs[u.pending.clubId];
          DB.ensureSquad(W, c);
          Season.transfer(W, p, c.id, u.pending.fee || 0, u.pending.wage, u.pending.years);
          u.clubId = c.id; out.lines.push('Você agora joga no ' + c.name + '.'); u.pending = null;
        }
        if (p.contract < W.year && !u.offers.some((o) => o.renewal)) {
          p.contract = W.year;
          out.lines.push('Seu contrato foi prorrogado por mais 1 temporada. Avalie as propostas recebidas.');
        }
        u.offers = u.offers.filter((o) => o.renewal);
        u.seasonEndPhase = true;
        Career.generatePlayerOffers('fim');
        if (p.age >= 40) { u.retired = true; out.lines.push('Aos 40 anos, você encerrou a carreira. Obrigado por tudo!'); }
      } else {
        if (u.confidence < 20 && !u.fired) { u.fired = true; out.lines.push('A diretoria decidiu demiti-lo.'); Career.generateJobOffers(true); }
        else if (u.rep >= Career.userClub().rep - 5) { Career.generateJobOffers(false); if (u.jobOffers.length) out.lines.push('Você recebeu propostas de outros clubes.'); }
      }
      // nova temporada
      const newLeague = W.clubs[u.clubId].leagueId;
      Season.start(W, rng, newLeague);
      if (s.mode === 'manager') {
        const club = Career.userClub();
        u.objective = Career.boardObjective(W, club);
        u.lineup = DB.autoLineup(W, club, club.formation);
        u.listed = []; u.offers = [];
        Career.msg('Nova temporada ' + W.year, `Objetivo: ${u.objective.text}. Orçamento: ${U.fmtMoney(club.budget)}.`);
      } else {
        Career.msg('Nova temporada ' + W.year, 'A pré-temporada começou. Boa sorte!');
      }
      Career.persist();
      return out;
    },

    // indicações e prêmios do usuário (jogador ou treinador) e do clube dele
    registerAwards(cer, out) {
      const s = Career.save, u = s.user, me = s.mode === 'player' ? u.pid : null;
      u.nominations = u.nominations || [];
      out.nominated = [];
      for (const a of cer.list) {
        const items = a.leagues ? a.leagues.map((l) => ({ id: a.id, name: a.name + ' — ' + l.name, winner: l.winner, nominees: l.nominees })) : [a];
        for (const x of items) {
          const nm = x.nominees || [];
          let idx = -1;
          if (me != null && a.kind !== 'coach' && a.kind !== 'club') idx = nm.findIndex((n) => n.pid === me);
          if (s.mode === 'manager' && a.kind === 'coach') idx = nm.findIndex((n) => n.user);
          if (s.mode === 'manager' && a.kind === 'club') idx = nm.findIndex((n) => n.club === u.clubId);
          if (idx < 0) continue;
          const won = idx === 0, w = nm[idx];
          u.nominations.push({ year: cer.year, id: a.id, name: x.name, rank: idx + 1, won, club: w.clubName || '' });
          out.nominated.push({ id: a.id, name: x.name, rank: idx + 1, won });
          if (won) {
            const dup = u.awards.some((t) => t.year === cer.year && t.name === x.name);
            if (!dup) u.awards.push({ name: x.name, year: cer.year, id: a.id, club: w.clubName || '', stats: w.stats || null, major: !!(FC.Awards.DEF[a.id] && FC.Awards.DEF[a.id].major) });
            if (out.awards.indexOf(x.name) < 0) out.awards.push(x.name);
          }
        }
      }
      if (u.nominations.length > 300) u.nominations.splice(0, u.nominations.length - 300);
    },

    clearSeasonEndPhase() { if (Career.save.user.seasonEndPhase) { Career.save.user.seasonEndPhase = false; Career.save.user.offers = Career.save.user.offers.filter((o) => o.renewal); Career.persist(); } }
  };

  FC.Career = Career;
})(window.FC = window.FC || {});
