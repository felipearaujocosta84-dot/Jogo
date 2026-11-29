/* FOOTBALL CAREER 3D - temporada: calendário, ligas (pontos corridos), copas (mata-mata),
   classificação, artilharia, simulação rápida e fechamento de temporada */
(function (FC) {
  'use strict';
  const U = FC.U, DB = FC.DB;

  // ---------------- Simulação rápida (resultado estatístico) ----------------
  const QuickSim = {
    match(world, rng, home, away, opts) {
      opts = opts || {};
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

    // Cria a nova temporada inteira (ligas, copas e calendário)
    start(world, rng, userLeagueId) {
      const S = { year: world.year, idx: 0, slots: [], leagues: {}, cups: {}, userLeague: userLeagueId, log: [] };
      for (const id in world.leagues) {
        const L = world.leagues[id];
        if (L.noLeague) continue;
        S.leagues[id] = { rounds: Season.roundRobin(L.clubIds, rng), played: 0 };
      }
      // copas continentais
      for (const cid of ['eu1', 'eu2', 'sa1', 'sa2']) {
        const teams = Season.qualifiers(world, cid);
        S.cups[cid] = Season.newCup(cid, rng.shuffle(teams.slice()));
      }
      // calendário guiado pela liga do usuário
      const R = S.leagues[userLeagueId].rounds.length;
      const cupAt = [0.22, 0.45, 0.68, 0.88].map((f) => Math.floor(R * f));
      const intAt = [0.15, 0.56, 0.8].map((f) => Math.floor(R * f));
      for (let i = 0; i < R; i++) {
        S.slots.push({ t: 'L', i });
        const c = cupAt.indexOf(i); if (c >= 0) S.slots.push({ t: 'C', r: c });
        if (intAt.indexOf(i) >= 0) S.slots.push({ t: 'INT' });
      }
      S.slots.push({ t: 'CWC', r: 0 }, { t: 'CWC', r: 1 }, { t: 'CWC', r: 2 });
      if (Season.isWorldCupYear(world.year)) for (let r = 0; r < 4; r++) S.slots.push({ t: 'WC', r });
      S.slots.push({ t: 'END' });
      S.R = R;
      world.season = S;
      return S;
    },

    qualifiers(world, cid) {
      const comp = FC.COMPETITIONS[cid];
      const res = [];
      const prev = world.lastTables || {};
      const take = (lgId, from, count) => {
        const L = world.leagues[lgId]; if (!L) return;
        let order = prev[lgId] && !L.noLeague ? prev[lgId].slice() : L.clubIds.slice().sort((a, b) => world.clubs[b].rep - world.clubs[a].rep);
        order = order.filter((id) => world.clubs[id] && world.clubs[id].leagueId === lgId);
        order.slice(from, from + count).forEach((id) => res.push(id));
      };
      if (cid === 'eu1' || cid === 'sa1') for (const lg in comp.slots) take(lg, 0, comp.slots[lg]);
      if (cid === 'eu2') for (const lg in comp.slots) take(lg, FC.COMPETITIONS.eu1.slots[lg] || 0, comp.slots[lg]);
      if (cid === 'sa2') { take('BRA1', 8, 8); take('SAM', 8, 8); }
      return res.slice(0, comp.size);
    },

    newCup(id, teams) {
      const ties = [];
      for (let i = 0; i + 1 < teams.length; i += 2) ties.push({ a: teams[i], b: teams[i + 1], done: false });
      return { id, teams: teams.slice(), rounds: [ties], winner: null, scorers: {} };
    },

    cupRoundName(size, r) {
      const n = size / Math.pow(2, r);
      return n === 16 ? 'Oitavas de final' : n === 8 ? 'Quartas de final' : n === 4 ? 'Semifinal' : n === 2 ? 'Final' : 'Rodada ' + (r + 1);
    },

    // Prepara copas que dependem do fim da liga (Mundial de Clubes, Copa do Mundo)
    ensureLateCups(world, rng, slot) {
      const S = world.season;
      if (slot.t === 'CWC' && !S.cups.cwc) {
        const list = [];
        const add = (id) => { if (id && world.clubs[id] && list.indexOf(id) < 0) list.push(id); };
        ['eu1', 'sa1', 'eu2', 'sa2'].forEach((c) => add(S.cups[c].winner));
        ['KSA1', 'USA1', 'ENG1', 'BRA1', 'ESP1'].forEach((lg) => { const t = Season.table(world, lg); if (t[0]) add(t[0].id); });
        const byRep = Object.values(world.clubs).filter((c) => !c.isNation).sort((a, b) => b.rep - a.rep);
        for (const c of byRep) { if (list.length >= 8) break; add(c.id); }
        S.cups.cwc = Season.newCup('cwc', rng.shuffle(list.slice(0, 8)));
      }
      if (slot.t === 'WC' && !S.cups.wc) {
        const nats = Object.keys(FC.NATIONS).map((n) => ({ n, s: Season.nationStrength(world, n) })).sort((a, b) => b.s - a.s).slice(0, 16).map((o) => 'NAT_' + o.n);
        S.cups.wc = Season.newCup('wc', rng.shuffle(nats));
      }
    },

    nationStrength(world, nat) {
      const ids = DB.nationSquadIds(world, nat);
      const ps = ids.map((id) => world.players[id]).sort((a, b) => b.ovr - a.ovr).slice(0, 14);
      return ps.reduce((s, p) => s + p.ovr, 0) / Math.max(1, ps.length);
    },

    // Lista os jogos de um "slot" do calendário
    slotFixtures(world, slot) {
      const S = world.season, out = [];
      if (slot.t === 'L') {
        for (const lg in S.leagues) {
          const LS = S.leagues[lg], Rl = LS.rounds.length;
          const from = Math.floor(slot.i * Rl / S.R), to = Math.floor((slot.i + 1) * Rl / S.R);
          for (let r = from; r < to; r++) LS.rounds[r].forEach((m) => out.push({ comp: lg, kind: 'league', round: r, m }));
        }
      } else if (slot.t === 'C') {
        for (const c of ['eu1', 'eu2', 'sa1', 'sa2']) {
          const cup = S.cups[c]; const ties = cup.rounds[slot.r];
          if (ties) ties.forEach((m) => out.push({ comp: c, kind: 'cup', round: slot.r, m }));
        }
      } else if (slot.t === 'CWC' || slot.t === 'WC') {
        const cup = S.cups[slot.t === 'CWC' ? 'cwc' : 'wc'];
        const ties = cup && cup.rounds[slot.r];
        if (ties) ties.forEach((m) => out.push({ comp: cup.id, kind: 'cup', round: slot.r, m }));
      }
      return out;
    },

    fxTeams(fx) { return fx.kind === 'league' ? [fx.m.h, fx.m.a] : [fx.m.a, fx.m.b]; },

    // Aplica o resultado de uma partida ao mundo
    applyResult(world, rng, fx, res) {
      const [hid, aid] = Season.fxTeams(fx);
      if (fx.kind === 'league') { fx.m.hg = res.hg; fx.m.ag = res.ag; }
      else { fx.m.ga = res.hg; fx.m.gb = res.ag; if (res.pen !== undefined) fx.m.pen = res.pen; }
      fx.m.done = true;
      const isLeague = fx.kind === 'league';
      const cup = !isLeague ? world.season.cups[fx.comp] : null;
      const counted = new Set();
      for (let s = 0; s < 2; s++) {
        const lineup = res.lineups[s];
        const played = lineup.xi.filter(Boolean).concat(res.subs[s] || []);
        for (const id of played) {
          const p = world.players[id]; if (!p) continue;
          counted.add(id);
          if (fx.comp === 'wc') p.intl.caps++; else p.s.apps++;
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
          if (fx.comp === 'wc') p.intl.goals++; else p.s.goals++;
          if (isLeague) p.s.lg = (p.s.lg || 0) + 1;
          if (cup) cup.scorers[e.pid] = (cup.scorers[e.pid] || 0) + 1;
        }
        const a = e.assist && world.players[e.assist];
        if (a && fx.comp !== 'wc') a.s.assists++;
      }
      for (const c of res.cards) {
        const p = world.players[c.pid]; if (!p) continue;
        if (c.type === 'R') { p.s.red++; p.susp = Math.max(p.susp, rng.int(1, 2)); }
        else { p.s.yel++; p.yel++; if (p.yel >= 3) { p.yel = 0; p.susp = Math.max(p.susp, 1); } }
      }
      for (const inj of res.injuries) { const p = world.players[inj.pid]; if (p) p.injury = Math.max(p.injury, inj.weeks); }
      // melhor em campo
      let best = null, bv = 0;
      for (const id in res.ratings) if (res.ratings[id] > bv) { bv = res.ratings[id]; best = id; }
      if (best && world.players[best]) world.players[best].s.motm++;
    },

    // Avança fases das copas quando todos os jogos da rodada terminaram
    advanceCups(world, rng) {
      const S = world.season;
      for (const cid in S.cups) {
        const cup = S.cups[cid];
        const last = cup.rounds[cup.rounds.length - 1];
        if (!last.every((m) => m.done) || cup.winner) continue;
        const winners = last.map((m) => (m.ga > m.gb ? m.a : m.gb > m.ga ? m.b : m.pen === 0 ? m.a : m.b));
        if (winners.length === 1) {
          cup.winner = winners[0];
          const club = world.clubs[cup.winner];
          const name = FC.COMPETITIONS[cid].name;
          if (club) club.trophies.push({ name, year: S.year });
          S.log.push({ type: 'cup', comp: cid, winner: cup.winner });
        } else {
          const ties = [];
          for (let i = 0; i + 1 < winners.length; i += 2) ties.push({ a: winners[i], b: winners[i + 1], done: false });
          cup.rounds.push(ties);
        }
      }
    },

    // Simula um slot inteiro, exceto o jogo do usuário (já jogado)
    processSlot(world, rng, opts) {
      opts = opts || {};
      const S = world.season;
      const slot = S.slots[S.idx];
      Season.ensureLateCups(world, rng, slot);
      const fixtures = Season.slotFixtures(world, slot);
      for (const fx of fixtures) {
        if (fx.m.done) continue;
        const [hid, aid] = Season.fxTeams(fx);
        const home = DB.club(world, hid), away = DB.club(world, aid);
        const o = { knockout: fx.kind === 'cup', neutral: fx.comp === 'wc' || fx.comp === 'cwc' || (fx.kind === 'cup' && S.cups[fx.comp].rounds.length === 4 && fx.round === 3) };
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
      const cup = world.season.cups[cid]; if (!cup) return [];
      return Object.keys(cup.scorers).map((id) => ({ p: world.players[id], g: cup.scorers[id] })).filter((o) => o.p).sort((a, b) => b.g - a.g).slice(0, n || 20);
    },

    // ---------------- Fim de temporada ----------------
    finish(world, rng, opts) {
      opts = opts || {};
      const S = world.season;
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
      // reputação dos clubes conforme posição
      for (const lg in tables) {
        const n = tables[lg].length;
        tables[lg].forEach((id, pos) => {
          const c = world.clubs[id];
          const expected = tables[lg].slice().sort((a, b) => world.clubs[b].rep - world.clubs[a].rep).indexOf(id);
          c.rep = Math.round(U.clamp(c.rep + (expected - pos) * 0.35, 15, 99));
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
      const clubs = Object.values(world.clubs).filter((c) => c.id !== userClubId);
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
