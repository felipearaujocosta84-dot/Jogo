/* FOOTBALL CAREER 3D - temporada: calendário, ligas (pontos corridos), copas (mata-mata),
   classificação, artilharia, simulação rápida e fechamento de temporada */
(function (FC) {
  'use strict';
  const U = FC.U, DB = FC.DB;

  // ---------------- Simulação rápida (resultado estatístico) ----------------
  const QuickSim = {
    // resultado só pela força (clubes cujo elenco ainda não foi carregado)
    lite(world, rng, home, away, opts) {
      const sH = (DB.isLite(world, home) ? DB.liteStrength(world, home) : DB.teamStrength(world, home)) + (opts.neutral ? 0 : 1.6);
      const sA = DB.isLite(world, away) ? DB.liteStrength(world, away) : DB.teamStrength(world, away);
      const lamH = U.clamp(1.32 * Math.exp((sH - sA) / 15), 0.15, 4.6), lamA = U.clamp(1.08 * Math.exp((sA - sH) / 15), 0.12, 4.2);
      const hg = rng.poisson(lamH), ag = rng.poisson(lamA);
      const res = { hg, ag, events: [], cards: [], injuries: [], ratings: {}, lineups: [null, null], subs: [[], []], sim: true, lite: true };
      if (opts.knockout && hg === ag) res.pen = rng() < 0.5 + (sH - sA) / 60 ? 0 : 1;
      return res;
    },
    match(world, rng, home, away, opts) {
      opts = opts || {};
      if (DB.isLite(world, home) || DB.isLite(world, away)) {
        if (!opts.homeLineup && !opts.awayLineup) return QuickSim.lite(world, rng, home, away, opts);
        if (!home.isNation) DB.ensureSquad(world, home); if (!away.isNation) DB.ensureSquad(world, away);
      }
      const lh = opts.homeLineup || DB.autoLineup(world, home);
      const la = opts.awayLineup || DB.autoLineup(world, away);
      const sH = DB.teamStrength(world, home, lh) + (opts.neutral ? 0 : 1.6);
      const sA = DB.teamStrength(world, away, la);
      const mH = home.tactics ? (home.tactics.mentality - 1) * 0.12 : 0;
      const mA = away.tactics ? (away.tactics.mentality - 1) * 0.12 : 0;
      const lamH = U.clamp(1.32 * Math.exp((sH - sA) / 15) * (1 + mH) * (1 + mA * 0.6), 0.15, 4.6);
      const lamA = U.clamp(1.08 * Math.exp((sA - sH) / 15) * (1 + mA) * (1 + mH * 0.6), 0.12, 4.2);
      const hg = rng.poisson(lamH), ag = rng.poisson(lamA);
      const res = { hg, ag, events: [], cards: [], injuries: [], ratings: {}, lineups: [lh, la], subs: [[], []], sim: true };
      const sides = [lh, la];
      const goals = [hg, ag];
      for (let s = 0; s < 2; s++) {
        const slots = FC.FORMATIONS[sides[s].formation];
        const xi = sides[s].xi.map((id, i) => ({ p: world.players[id], role: slots[i][0] })).filter((o) => o.p);
        for (let g = 0; g < goals[s]; g++) {
          const sc = rng.weighted(xi, (o) => QuickSim.scoreWeight(o));
          let as = null;
          if (rng() < 0.74) {
            const cands = xi.filter((o) => o.p.id !== sc.p.id);
            as = rng.weighted(cands, (o) => QuickSim.assistWeight(o));
          }
          res.events.push({ type: 'goal', side: s, pid: sc.p.id, assist: as ? as.p.id : null, min: rng.int(1, 90) });
        }
        // cartões
        for (const o of xi) {
          const r = rng();
          if (r < 0.006) res.cards.push({ side: s, pid: o.p.id, type: 'R' });
          else if (r < 0.12 + (o.role === 'CB' || o.role === 'DM' ? 0.06 : 0)) res.cards.push({ side: s, pid: o.p.id, type: 'Y' });
          if (rng() < 0.011) res.injuries.push({ side: s, pid: o.p.id, weeks: rng.int(1, 6) });
        }
        // substituições
        const bench = sides[s].bench.map((id) => world.players[id]).filter((p) => p && p.pos !== 'GK');
        rng.shuffle(bench).slice(0, 3).forEach((p) => res.subs[s].push(p.id));
      }
      res.events.sort((a, b) => a.min - b.min);
      if (opts.knockout && hg === ag) res.pen = rng() < 0.5 + (sH - sA) / 60 ? 0 : 1;
      // números individuais estimados (defesas do goleiro, desarmes e interceptações)
      res.pst = {};
      for (let s = 0; s < 2; s++) {
        const slots = FC.FORMATIONS[sides[s].formation], oppLam = s ? lamH : lamA, conc = s ? hg : ag;
        sides[s].xi.forEach((id, i) => {
          const p = world.players[id]; if (!p) return;
          const g = FC.POS_GROUP[slots[i][0]];
          if (g === 'GK') res.pst[id] = { sv: Math.max(0, rng.poisson(oppLam * 2.1 * (0.7 + p.attrs.gk / 200)) - Math.floor(conc / 2)) };
          else res.pst[id] = { tk: rng.poisson((g === 'DF' ? 1.6 : g === 'MF' ? 1.3 : 0.4) * p.attrs.def / 70), it: rng.poisson((g === 'DF' ? 1.4 : g === 'MF' ? 1 : 0.3) * (p.attrs.def + p.attrs.pas) / 140) };
        });
      }
      QuickSim.rate(world, rng, res);
      return res;
    },
    scoreWeight(o) {
      const base = { GK: 0.005, CB: 0.35, LB: 0.25, RB: 0.25, DM: 0.5, CM: 1.0, AM: 2.0, LM: 1.4, RM: 1.4, LW: 2.3, RW: 2.3, ST: 3.3 }[o.role] || 1;
      return base * Math.pow(o.p.attrs.sho / 70, 2.2);
    },
    assistWeight(o) {
      const base = { GK: 0.02, CB: 0.25, LB: 0.8, RB: 0.8, DM: 0.6, CM: 1.5, AM: 2.4, LM: 1.9, RM: 1.9, LW: 2.0, RW: 2.0, ST: 1.2 }[o.role] || 1;
      return base * Math.pow(o.p.attrs.pas / 70, 3);
    },
    rate(world, rng, res) {
      for (let s = 0; s < 2; s++) {
        const my = s === 0 ? res.hg : res.ag, op = s === 0 ? res.ag : res.hg;
        const lineup = res.lineups[s];
        const slots = FC.FORMATIONS[lineup.formation];
        lineup.xi.forEach((id, i) => {
          if (!id) return;
          let r = 6.25 + rng.gauss() * 0.45 + (my > op ? 0.35 : my < op ? -0.3 : 0);
          const role = slots[i][0];
          if (role === 'GK' || FC.POS_GROUP[role] === 'DF') r += op === 0 ? 0.55 : -op * 0.18;
          res.ratings[id] = r;
        });
        res.subs[s].forEach((id) => { res.ratings[id] = 6.1 + rng.gauss() * 0.3; });
      }
      for (const e of res.events) {
        if (res.ratings[e.pid] !== undefined) res.ratings[e.pid] += 0.95;
        if (e.assist && res.ratings[e.assist] !== undefined) res.ratings[e.assist] += 0.55;
      }
      for (const c of res.cards) if (res.ratings[c.pid] !== undefined) res.ratings[c.pid] -= c.type === 'R' ? 1.2 : 0.2;
      for (const k in res.ratings) res.ratings[k] = Math.round(U.clamp(res.ratings[k], 3.5, 10) * 10) / 10;
    }
  };
  FC.QuickSim = QuickSim;

  // ---------------- Temporada ----------------
  const Season = {
    roundRobin(ids, rng) {
      const t = rng.shuffle(ids.slice());
      if (t.length % 2) t.push(null);
      const n = t.length, half = n / 2, rounds = [];
      const arr = t.slice();
      for (let r = 0; r < n - 1; r++) {
        const games = [];
        for (let i = 0; i < half; i++) {
          const a = arr[i], b = arr[n - 1 - i];
          if (a && b) games.push((r + i) % 2 === 0 ? { h: a, a: b } : { h: b, a: a });
        }
        rounds.push(games);
        arr.splice(1, 0, arr.pop());
      }
      const second = rounds.map((g) => g.map((m) => ({ h: m.a, a: m.h })));
      return rounds.concat(second);
    },

    isWorldCupYear(year) { const c = FC.COMPETITIONS.wc; return year >= c.firstYear && (year - c.firstYear) % c.everyYears === 0; },

    // Cria a nova temporada inteira (ligas, competições e calendário)
    start(world, rng, userLeagueId) {
      const S = { v: 3, year: world.year, idx: 0, slots: [], leagues: {}, comps: {}, userLeague: userLeagueId, log: [] };
      for (const id in world.leagues) {
        const L = world.leagues[id];
        if (L.noLeague) continue;
        S.leagues[id] = { rounds: Season.roundRobin(L.clubIds, rng), played: 0 };
      }
      // competições do catálogo que acontecem nesta temporada
      const used = new Set();
      for (const def of FC.Comps.defs(world)) {
        try {
          const inst = FC.Comps.create(world, rng, def, def.family === 'cont' ? used : null);
          if (inst) S.comps[def.id] = inst;
        } catch (e) { console.warn('Competição ignorada', def.id, e); }
      }
      // calendário: rodadas da liga do usuário + datas das competições
      const R = S.leagues[userLeagueId] ? S.leagues[userLeagueId].rounds.length : 38;
      const dates = {};
      const FAM = { super: 0, cup: 1, cont: 2, cont2: 3, world: 4, nat: 5 };
      for (const cid in S.comps) {
        const def = FC.Comps.def(world, cid);
        let prevQ = -1;
        for (const it of S.comps[cid].sched) {
          // rodadas seguidas da mesma competição sempre em datas diferentes
          const q = Math.max(Math.round(it.f * 80) / 80, prevQ + 1 / 80);
          prevQ = q; it.q = q;
          const key = q.toFixed(4) + '|' + def.family;
          (dates[key] = dates[key] || { t: 'C', f: q, fam: def.family, items: [] }).items.push({ c: cid, s: it.s, md: it.md });
        }
      }
      const list = Object.values(dates).sort((x, y) => x.f - y.f || FAM[x.fam] - FAM[y.fam]);
      const hasNat = list.some((d) => d.fam === 'nat' && d.f < 1);
      const intAt = hasNat ? [] : [0.15, 0.56, 0.8];
      let di = 0;
      for (let i = 0; i < R; i++) {
        const fi = i / R;
        while (di < list.length && list[di].f < fi) S.slots.push(Season.dateSlot(list[di++]));
        S.slots.push({ t: 'L', i });
        for (const f of intAt) if (Math.floor(R * f) === i) S.slots.push({ t: 'INT' });
      }
      while (di < list.length) S.slots.push(Season.dateSlot(list[di++]));
      S.slots.push({ t: 'END' });
      S.R = R;
      world.season = S;
      return S;
    },
    dateSlot(d) { return { t: 'C', f: d.f, fam: d.fam, nat: d.fam === 'nat', items: d.items }; },

    // temporadas antigas (antes do banco mundial): mantém a liga em andamento e reinicia o calendário das copas
    migrate(world, rng) {
      const S = world.season;
      if (!S || S.v === 3) return false;
      world.v = 3; world.mode = world.mode || 'fictional'; world.runnersUp = world.runnersUp || {};
      for (const id in world.clubs) { const c = world.clubs[id]; if (!c.kits) c.kits = DB.makeKits(c.c1, c.c2, rng); if (c.playerIds.length) c.full = true; if (!c.str) c.str = Math.round(Season.clubAvg(world, c)); }
      const done = S.slots.slice(0, S.idx).filter((x) => x.t === 'L').length;
      const slots = [];
      for (let i = done; i < S.R; i++) slots.push({ t: 'L', i });
      slots.push({ t: 'END' });
      world.season = { v: 3, year: S.year, idx: 0, slots, leagues: S.leagues, comps: {}, userLeague: S.userLeague, log: S.log || [], R: S.R };
      world.news.push({ y: world.year, t: 'Atualização 3.0: as copas desta temporada foram encerradas. Na próxima temporada começa o novo calendário com todas as competições.' });
      return true;
    },

    ensureLateCups() {},
    cupRoundName(size, r) {
      const n = size / Math.pow(2, r);
      return n === 16 ? 'Oitavas de final' : n === 8 ? 'Quartas de final' : n === 4 ? 'Semifinal' : n === 2 ? 'Final' : 'Rodada ' + (r + 1);
    },

    nationStrength(world, nat) {
      const ids = DB.nationSquadIds(world, nat);
      const ps = ids.map((id) => world.players[id]).sort((a, b) => b.ovr - a.ovr).slice(0, 14);
      return ps.reduce((s, p) => s + p.ovr, 0) / Math.max(1, ps.length);
    },

    // Lista os jogos de um "slot" do calendário
    slotFixtures(world, slot, rng) {
      const S = world.season, out = [];
      if (slot.t === 'L') {
        for (const lg in S.leagues) {
          const LS = S.leagues[lg], Rl = LS.rounds.length;
          const from = Math.floor(slot.i * Rl / S.R), to = Math.floor((slot.i + 1) * Rl / S.R);
          for (let r = from; r < to; r++) LS.rounds[r].forEach((m) => out.push({ comp: lg, kind: 'league', round: r, m }));
        }
      } else if (slot.t === 'C') {
        for (const it of slot.items) {
          const inst = S.comps[it.c]; if (!inst) continue;
          const ms = FC.Comps.matches(world, rng || FC.makeRng(world.seed ^ S.idx), inst, it.s, it.md);
          ms.forEach((m) => out.push({ comp: it.c, kind: 'comp', stage: it.s, md: it.md, m }));
        }
      }
      return out;
    },

    fxTeams(fx) { return [fx.m.h, fx.m.a]; },

    // Aplica o resultado de uma partida ao mundo
    applyResult(world, rng, fx, res) {
      const [hid, aid] = Season.fxTeams(fx);
      fx.m.hg = res.hg; fx.m.ag = res.ag;
      if (res.pen !== undefined) fx.m.pen = res.pen;
      fx.m.done = true;
      const isLeague = fx.kind === 'league';
      const cup = !isLeague ? world.season.comps[fx.comp] : null;
      const natComp = cup && cup.kind === 'nation';
      if (res.lite || !res.lineups[0] || !res.lineups[1]) {
        // sem elenco carregado: só artilharia de quem existe
        for (const e of res.events) { const p = e.pid && world.players[e.pid]; if (p && cup) cup.scorers[e.pid] = (cup.scorers[e.pid] || 0) + 1; }
        return;
      }
      const counted = new Set();
      for (let s = 0; s < 2; s++) {
        const lineup = res.lineups[s];
        const played = lineup.xi.filter(Boolean).concat(res.subs[s] || []);
        for (const id of played) {
          const p = world.players[id]; if (!p) continue;
          counted.add(id);
          if (natComp) p.intl.caps++; else p.s.apps++;
          const r = res.ratings[id] || 6.2;
          p.s.rsum += r;
          p.form = U.clamp(p.form * 0.6 + (r - 6.5) * 0.8, -2, 2);
          p.fit = U.clamp(p.fit - rng.int(10, 18), 40, 100);
          if (s === 0 ? res.ag === 0 : res.hg === 0) { if (p.pos === 'GK' && lineup.xi[0] === id) p.s.cs++; }
        }
        // suspensões cumpridas
        const clubId = s === 0 ? hid : aid;
        const club = DB.club(world, clubId);
        if (club && !club.isNation) club.playerIds.forEach((id) => { const p = world.players[id]; if (p && p.susp > 0 && !counted.has(id)) p.susp--; });
      }
      for (const e of res.events) {
        if (e.type !== 'goal' || !e.pid) continue;
        const p = world.players[e.pid];
        if (p) {
          if (natComp) p.intl.goals++; else p.s.goals++;
          if (isLeague) p.s.lg = (p.s.lg || 0) + 1;
          if (cup) cup.scorers[e.pid] = (cup.scorers[e.pid] || 0) + 1;
        }
        const a = e.assist && world.players[e.assist];
        if (a && !natComp) a.s.assists++;
      }
      for (const c of res.cards) {
        const p = world.players[c.pid]; if (!p) continue;
        if (c.type === 'R') { p.s.red++; p.susp = Math.max(p.susp, rng.int(1, 2)); }
        else { p.s.yel++; p.yel++; if (p.yel >= 3) { p.yel = 0; p.susp = Math.max(p.susp, 1); } }
      }
      for (const inj of res.injuries) { const p = world.players[inj.pid]; if (p) p.injury = Math.max(p.injury, inj.weeks); }
      if (FC.Awards) FC.Awards.record(world, rng, fx, res, cup, natComp);
      // melhor em campo
      let best = null, bv = 0;
      for (const id in res.ratings) if (res.ratings[id] > bv) { bv = res.ratings[id]; best = id; }
      if (best && world.players[best]) world.players[best].s.motm++;
    },

    // Avança fases das competições e registra campeões
    advanceCups(world, rng) {
      const S = world.season;
      for (const cid in S.comps) {
        const inst = S.comps[cid];
        if (inst.winner) continue;
        const ended = FC.Comps.settle(world, rng, inst);
        if (ended && inst.winner) {
          const name = FC.Comps.name(world, cid);
          const club = world.clubs[inst.winner];
          if (club) club.trophies.push({ name, year: S.year });
          world.champions[cid] = world.champions[cid] || [];
          world.champions[cid].push({ year: S.year, id: inst.winner });
          world.runnersUp = world.runnersUp || {};
          (world.runnersUp[cid] = world.runnersUp[cid] || []).push({ year: S.year, id: inst.runnerUp });
          S.log.push({ type: 'cup', comp: cid, winner: inst.winner });
          world.news.push({ y: world.year, t: `${FC.Comps.teamName(world, inst.winner)} é campeão: ${name}` });
        }
      }
    },

    // Simula um slot inteiro, exceto o jogo do usuário (já jogado)
    processSlot(world, rng, opts) {
      opts = opts || {};
      const S = world.season;
      const slot = S.slots[S.idx];
      Season.catchUp(world, rng, slot);
      const fixtures = Season.slotFixtures(world, slot, rng);
      for (const fx of fixtures) {
        if (fx.m.done) continue;
        const [hid, aid] = Season.fxTeams(fx);
        const home = DB.club(world, hid), away = DB.club(world, aid);
        const o = Season.fxOpts(world, fx);
        if (opts.userLineup) {
          if (hid === opts.userClubId) o.homeLineup = opts.userLineup();
          if (aid === opts.userClubId) o.awayLineup = opts.userLineup();
        }
        const res = QuickSim.match(world, rng, home, away, o);
        Season.applyResult(world, rng, fx, res);
      }
      if (slot.t === 'L') {
        for (const lg in S.leagues) {
          const LS = S.leagues[lg];
          LS.played = Math.floor((slot.i + 1) * LS.rounds.length / S.R);
        }
      }
      Season.advanceCups(world, rng);
      // recuperação semanal
      for (const id in world.players) {
        const p = world.players[id];
        if (p.injury > 0) p.injury--;
        p.fit = Math.min(100, p.fit + 14);
      }
      S.idx++;
      return slot;
    },

    // garante que todas as competições terminem dentro da temporada
    flushComps(world, rng) {
      const S = world.season;
      for (const cid in S.comps) {
        const inst = S.comps[cid];
        for (let pass = 0; pass < 3 && !inst.winner && !inst.done; pass++) {
          for (const e of inst.sched) {
            const ms = FC.Comps.matches(world, rng, inst, e.s, e.md).filter((m) => !m.done);
            for (const m of ms) {
              const fx = { comp: cid, kind: 'comp', stage: e.s, md: e.md, m };
              Season.applyResult(world, rng, fx, QuickSim.match(world, rng, DB.club(world, m.h), DB.club(world, m.a), Season.fxOpts(world, fx)));
            }
            FC.Comps.settle(world, rng, inst);
          }
        }
      }
      Season.advanceCups(world, rng);
    },

    // rodadas anteriores que ficaram pendentes (ex.: fase montada depois) são simuladas antes desta data
    catchUp(world, rng, slot) {
      if (slot.t !== 'C') return;
      const S = world.season;
      for (const it of slot.items) {
        const inst = S.comps[it.c]; if (!inst) continue;
        for (const e of inst.sched) {
          if (e.s === it.s && e.md === it.md) break;
          if (e.s > it.s || (e.s === it.s && e.md >= it.md)) break;
          const ms = FC.Comps.matches(world, rng, inst, e.s, e.md).filter((m) => !m.done);
          for (const m of ms) {
            const fx = { comp: it.c, kind: 'comp', stage: e.s, md: e.md, m };
            const res = QuickSim.match(world, rng, DB.club(world, m.h), DB.club(world, m.a), Season.fxOpts(world, fx));
            Season.applyResult(world, rng, fx, res);
          }
          if (ms.length) FC.Comps.settle(world, rng, inst);
        }
      }
    },

    // jogo único de mata-mata tem pênaltis; ida e volta decide no agregado (pênaltis só no fim da volta)
    fxOpts(world, fx) {
      if (fx.kind === 'league') return { knockout: false, neutral: false };
      const inst = world.season.comps[fx.comp];
      const S = inst && inst.stages[fx.stage];
      const single = S && S.type === 'ko' && !fx.m.second && !(S.rounds.some((R) => R.ties.some((t) => t.legs.length === 2 && t.legs[0] === fx.m)));
      return { knockout: !!single, neutral: !!fx.m.neutral };
    },

    table(world, lgId) {
      const L = world.leagues[lgId]; const LS = world.season && world.season.leagues[lgId];
      const rows = {};
      for (const id of L.clubIds) rows[id] = { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] };
      if (LS) for (const round of LS.rounds) for (const m of round) {
        if (!m.done) continue;
        const h = rows[m.h], a = rows[m.a]; if (!h || !a) continue;
        h.p++; a.p++; h.gf += m.hg; h.ga += m.ag; a.gf += m.ag; a.ga += m.hg;
        if (m.hg > m.ag) { h.w++; a.l++; h.pts += 3; h.form.push('V'); a.form.push('D'); }
        else if (m.hg < m.ag) { a.w++; h.l++; a.pts += 3; a.form.push('V'); h.form.push('D'); }
        else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('E'); a.form.push('E'); }
      }
      return Object.values(rows).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || world.clubs[y.id].rep - world.clubs[x.id].rep);
    },

    topScorers(world, filter, n) {
      const list = [];
      for (const id in world.players) {
        const p = world.players[id];
        const g = filter(p);
        if (g > 0) list.push({ p, g });
      }
      return list.sort((a, b) => b.g - a.g || a.p.s.apps - b.p.s.apps).slice(0, n || 20);
    },

    leagueScorers(world, lgId, n) {
      return Season.topScorers(world, (p) => (p.clubId && world.clubs[p.clubId] && world.clubs[p.clubId].leagueId === lgId ? p.s.lg || 0 : 0), n);
    },

    cupScorers(world, cid, n) {
      const cup = world.season.comps[cid]; if (!cup) return [];
      return Object.keys(cup.scorers).map((id) => ({ p: world.players[id], g: cup.scorers[id] })).filter((o) => o.p).sort((a, b) => b.g - a.g).slice(0, n || 20);
    },

    // ---------------- Fim de temporada ----------------
    finish(world, rng, opts) {
      opts = opts || {};
      const S = world.season;
      Season.flushComps(world, rng);
      const summary = { year: S.year, champions: {}, promoted: [], relegated: [], awards: [], retired: 0 };
      const tables = {};
      for (const lg in S.leagues) {
        tables[lg] = Season.table(world, lg).map((r) => r.id);
        const champ = world.clubs[tables[lg][0]];
        summary.champions[lg] = champ.id;
        champ.trophies.push({ name: world.leagues[lg].name, year: S.year });
        world.champions[lg] = world.champions[lg] || [];
        world.champions[lg].push({ year: S.year, id: champ.id });
        const sc = Season.leagueScorers(world, lg, 1)[0];
        if (sc) summary.awards.push({ type: 'artilheiro', league: lg, pid: sc.p.id, goals: sc.g });
      }
      // Craque do ano (global)
      let bestP = null, bestV = -1;
      for (const id in world.players) {
        const p = world.players[id];
        if (!p.clubId || p.s.apps < 10) continue;
        const avg = p.s.rsum / p.s.apps;
        const v = p.ovr * 1.2 + avg * 6 + p.s.goals * 0.6 + p.s.assists * 0.35 + (world.clubs[p.clubId] ? world.clubs[p.clubId].rep * 0.08 : 0);
        if (v > bestV) { bestV = v; bestP = p; }
      }
      if (bestP) summary.awards.push({ type: 'craque', pid: bestP.id });
      // Seleção do campeonato: melhor média por liga
      for (const lg in S.leagues) {
        let bp = null, bv = 0;
        for (const id of world.leagues[lg].clubIds) for (const pid of world.clubs[id].playerIds) {
          const p = world.players[pid]; if (!p || p.s.apps < 12) continue;
          const v = p.s.rsum / p.s.apps; if (v > bv) { bv = v; bp = p; }
        }
        if (bp) summary.awards.push({ type: 'melhor_liga', league: lg, pid: bp.id, avg: Math.round(bv * 100) / 100 });
      }
      // Premiações mundiais (v6.0): calculadas antes de zerar as estatísticas da temporada
      if (FC.Awards) {
        try {
          const cer = FC.Awards.compute(world, rng, { tables, userPid: opts.userPlayerId, userClubId: opts.userClubId, userCoachName: opts.userCoachName, mode: opts.userClubId ? 'manager' : 'player' });
          summary.ceremony = cer;

          world.awards = world.awards || [];
          world.awards.push(FC.Awards.compact(cer));
          if (world.awards.length > 12) world.awards.splice(0, world.awards.length - 12);
          // galeria dos clubes
          for (const a of cer.list) {
            if (a.kind === 'club' && a.winner) { const c = world.clubs[a.winner.club]; if (c) (c.awards = c.awards || []).push({ name: a.name, year: S.year }); }
          }
        } catch (e) { console.error('premiações', e); }
      }
      // Acesso e rebaixamento
      for (const lg in world.leagues) {
        const L = world.leagues[lg];
        if (!L.down || !L.lower) continue;
        const lower = world.leagues[L.lower];
        const down = tables[lg].slice(-L.down);
        const up = tables[L.lower].slice(0, lower.up || L.down);
        down.forEach((id) => { world.clubs[id].leagueId = L.lower; summary.relegated.push(id); });
        up.forEach((id) => { world.clubs[id].leagueId = lg; summary.promoted.push(id); });
        L.clubIds = L.clubIds.filter((id) => down.indexOf(id) < 0).concat(up);
        lower.clubIds = lower.clubIds.filter((id) => up.indexOf(id) < 0).concat(down);
      }
      // reputação dos clubes conforme posição (clubes sem elenco carregado também mudam de força)
      for (const lg in tables) {
        tables[lg].forEach((id, pos) => {
          const c = world.clubs[id];
          const expected = tables[lg].slice().sort((a, b) => world.clubs[b].rep - world.clubs[a].rep).indexOf(id);
          c.rep = Math.round(U.clamp(c.rep + (expected - pos) * 0.35, 15, 99));
          if (!c.full) c.str = Math.round(U.clamp((c.str || 55) + (expected - pos) * 0.12 + rng.gauss() * 0.6, 35, 90));
          else c.str = Math.round(Season.clubAvg(world, c));
        });
      }

      world.lastTables = tables;
      // jogadores: evolução, aposentadoria, contratos
      const userPid = opts.userPlayerId;
      for (const id of Object.keys(world.players)) {
        const p = world.players[id];
        if (+id === userPid) continue;
        const mins = p.s.apps / Math.max(1, S.R);
        DB.developPlayer(rng, p, mins);
        p.car.apps += p.s.apps; p.car.goals += p.s.goals; p.car.assists += p.s.assists;
        const retire = p.age >= 40 || (p.age >= 34 && rng() < (p.age - 33) * 0.2);
        if (retire) { Season.removePlayer(world, p); summary.retired++; continue; }
        if (p.clubId && p.contract <= S.year && p.clubId !== opts.userClubId) {
          const club = world.clubs[p.clubId];
          const avg = club ? Season.clubAvg(world, club) : 60;
          if (p.ovr >= avg - 5 && p.age < 33 && rng() < 0.8) { p.contract = S.year + rng.int(1, 4); p.wage = DB.fairWage(p, 0.5); }
          else Season.release(world, p);
        }
      }
      // AI: transferências e reposição
      Season.aiTransfers(world, rng, opts.userClubId, 120);
      Season.refillSquads(world, rng, opts.userClubId);
      // orçamento
      for (const id in world.clubs) {
        const c = world.clubs[id], L = world.leagues[c.leagueId];
        c.budget = Math.round(Math.pow(c.rep / 100, 3) * 160e6 * (0.3 + (L ? L.wealth : 0.3)) / 1e5) * 1e5;
        c.wageBudget = Math.max(c.wageBudget || 0, Math.round(DB.wageBill(world, c) * 1.1 / 1000) * 1000);
      }
      // zera estatísticas da temporada
      for (const id in world.players) { const p = world.players[id]; p.s = DB.emptySeason(); p.yel = 0; p.susp = 0; }
      world.year++;
      summary.tables = tables;
      return summary;
    },

    // nível do clube: média do elenco carregado ou a força base (clubes sem elenco carregado)
    clubLevel(world, club) { return club.full ? Season.clubAvg(world, club) : club.str || 55; },

    clubAvg(world, club) {
      const ps = club.playerIds.map((id) => world.players[id]).filter(Boolean).sort((a, b) => b.ovr - a.ovr).slice(0, 16);
      return ps.reduce((s, p) => s + p.ovr, 0) / Math.max(1, ps.length);
    },

    removePlayer(world, p) {
      const club = p.clubId && world.clubs[p.clubId];
      if (club) club.playerIds = club.playerIds.filter((x) => x !== p.id);
      delete world.players[p.id];
    },

    release(world, p) {
      const club = p.clubId && world.clubs[p.clubId];
      if (club) club.playerIds = club.playerIds.filter((x) => x !== p.id);
      p.clubId = null; p.contract = world.year;
    },

    transfer(world, p, toClubId, fee, wage, years) {
      const from = p.clubId && world.clubs[p.clubId];
      const to = world.clubs[toClubId];
      if (from) { from.playerIds = from.playerIds.filter((x) => x !== p.id); from.budget += fee || 0; }
      to.playerIds.push(p.id); to.budget -= fee || 0;
      p.clubId = toClubId; p.num = 0;
      if (wage) p.wage = wage;
      p.contract = world.year + (years || 3);
      DB.assignNumbers(world, to);
    },

    aiTransfers(world, rng, userClubId, count) {
      const clubs = Object.values(world.clubs).filter((c) => c.id !== userClubId && c.full);
      for (let i = 0; i < count; i++) {
        const buyer = rng.pick(clubs);
        if (buyer.playerIds.length >= 26) continue;
        const L = world.leagues[buyer.leagueId];
        const pos = rng.pick(FC.POSITIONS);
        const mine = buyer.playerIds.map((id) => world.players[id]).filter((p) => p && p.pos === pos).sort((a, b) => b.ovr - a.ovr);
        const need = mine.length ? mine[0].ovr : 0;
        const cands = Object.values(world.players).filter((p) => p.pos === pos && p.clubId && p.clubId !== buyer.id && p.clubId !== userClubId && !p.userControlled && p.ovr > need && p.value <= buyer.budget * 0.6 && world.clubs[p.clubId] && world.clubs[p.clubId].rep < buyer.rep + 2);
        if (!cands.length) continue;
        const p = rng.pick(cands.slice(0, 40));
        const seller = world.clubs[p.clubId];
        if (seller.playerIds.length <= 19) continue;
        Season.transfer(world, p, buyer.id, p.value, Math.round(DB.fairWage(p, L ? L.wealth : 0.5) * 1.1), rng.int(2, 5));
        world.news.push({ y: world.year, t: `${p.name} trocou ${seller.name} por ${buyer.name} (${U.fmtMoney(p.value)})` });
      }
      if (world.news.length > 60) world.news = world.news.slice(-60);
    },

    refillSquads(world, rng, userClubId) {
      for (const id in world.clubs) {
        const club = world.clubs[id];
        if (!club.full && id !== userClubId) continue;   // elenco ainda não carregado
        const counts = {};
        club.playerIds.forEach((pid) => { const p = world.players[pid]; if (p) counts[FC.POS_GROUP[p.pos]] = (counts[FC.POS_GROUP[p.pos]] || 0) + 1; });
        const need = { GK: 3, DF: 8, MF: 7, FW: 4 };
        const L = world.leagues[club.leagueId];
        const avg = Season.clubAvg(world, club);
        for (const g in need) {
          while ((counts[g] || 0) < need[g]) {
            const posList = FC.POSITIONS.filter((p) => FC.POS_GROUP[p] === g);
            const pos = rng.pick(posList);
            // tenta agente livre
            const free = Object.values(world.players).find((p) => !p.clubId && p.pos === pos && p.ovr >= avg - 8 && p.ovr <= avg + 4);
            if (free && id !== userClubId) {
              free.clubId = id; free.contract = world.year + rng.int(1, 3); club.playerIds.push(free.id);
            } else {
              const nat = rng() < 0.75 ? club.nat : rng.pick(Object.keys(FC.NATIONS));
              const p = DB.newPlayer(world, rng, { pos, age: rng.int(17, 19), ovr: avg - 10 + rng.gauss() * 3, nat, clubId: id, wealth: L ? L.wealth : 0.5 });
              p.pot = Math.max(p.pot, Math.round(avg + rng.range(-2, 10)));
              club.playerIds.push(p.id);
            }
            counts[g] = (counts[g] || 0) + 1;
          }
        }
        DB.assignNumbers(world, club);
      }
      // limpa agentes livres antigos
      for (const id of Object.keys(world.players)) {
        const p = world.players[id];
        if (!p.clubId && !p.userControlled && (p.age > 33 || world.year - p.contract > 1)) delete world.players[id];
      }
    }
  };
  FC.Season = Season;
})(window.FC = window.FC || {});
