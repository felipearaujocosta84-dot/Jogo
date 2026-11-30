/* FOOTBALL CAREER 3D - estatísticas individuais e premiações mundiais (v6.0)
   1) record(): a cada partida guarda minutos, gols decisivos, defesas, desarmes, interceptações,
      números por competição (Champions, Libertadores, Copa do Mundo...) e candidatos a gol do ano.
   2) compute(): no fim da temporada calcula 21 prêmios, cada um com critério próprio e, quando faz
      sentido, votação simulada (jornalistas, técnicos, capitães, ex-vencedores, torcedores).
      O vencedor NÃO é o maior overall: conta o que aconteceu na temporada.
   v7.0: o jogo é de futebol feminino; todos os prêmios usam os nomes das premiações femininas
   (Bola de Ouro Feminina, The Best FIFA, Golden Girl, Troféu Kopa e Troféu Yashin femininos). */
(function (FC) {
  'use strict';
  const U = FC.U;

  const DEFS = [
    { id: 'ballon', name: 'Bola de Ouro Feminina', icon: 'ball', major: true, voters: 'jornalistas de 100 países' },
    { id: 'best', name: 'The Best FIFA — Melhor Jogadora', icon: 'star', major: true, voters: 'técnicos, capitães, jornalistas e torcedores (25% cada)' },
    { id: 'goldenboy', name: 'Golden Girl', icon: 'boy', major: true, voters: 'jornalistas especializados (até 21 anos)' },
    { id: 'kopa', name: 'Troféu Kopa Feminino', icon: 'boy', major: true, voters: 'ex-vencedores da Bola de Ouro (até 21 anos)' },
    { id: 'yashin', name: 'Troféu Yashin Feminino', icon: 'glove', major: true, voters: 'jornalistas (goleiras)' },
    { id: 'boot', name: 'Chuteira de Ouro', icon: 'boot', major: true, voters: 'gols na liga × peso da liga (sem votação)' },
    { id: 'season', name: 'Melhor jogadora da temporada', icon: 'star', voters: 'índice de desempenho (sem votação)' },
    { id: 'fw', name: 'Melhor atacante', icon: 'star', voters: 'painel de técnicos' },
    { id: 'mf', name: 'Melhor meio-campista', icon: 'star', voters: 'painel de técnicos' },
    { id: 'df', name: 'Melhor defensor', icon: 'star', voters: 'painel de técnicos' },
    { id: 'gk', name: 'Melhor goleira', icon: 'glove', voters: 'painel de técnicos' },
    { id: 'young', name: 'Melhor jovem', icon: 'boy', voters: 'índice de desempenho (até 23 anos)' },
    { id: 'assist', name: 'Melhor assistente', icon: 'star', voters: 'assistências (desempate pela nota)' },
    { id: 'league', name: 'Melhor jogadora da liga', icon: 'cup', voters: 'técnicos de cada liga' },
    { id: 'ucl', name: 'Melhor jogadora da Women\'s Champions League', icon: 'cup', comp: 'ucl', voters: 'observadores técnicos da competição' },
    { id: 'lib', name: 'Melhor jogadora da Libertadores Femenina', icon: 'cup', comp: 'lib', voters: 'observadores técnicos da competição' },
    { id: 'wc', name: 'Melhor jogadora da Copa do Mundo Feminina', icon: 'ball', comp: 'wc', voters: 'observadores técnicos da competição' },
    { id: 'goal', name: 'Gol do ano', icon: 'ball', voters: 'votação dos torcedores' },
    { id: 'coach', name: 'Técnica do ano', icon: 'cup', major: true, voters: 'jornalistas e técnicos' },
    { id: 'club', name: 'Clube do ano', icon: 'cup', voters: 'jornalistas' },
    { id: 'fans', name: 'Escolha da torcida', icon: 'star', voters: 'votação aberta dos torcedores' }
  ];
  const DEF = {}; DEFS.forEach((d) => { DEF[d.id] = d; });

  // peso de cada título na avaliação
  const TITLE_W = { ucl: 6, uel: 2.5, uecl: 1.2, usc: 0.6, lib: 5, sula: 2, recopa: 0.6, ccc: 3, lcup: 1, acle: 3, acl2: 1.2, cafcl: 3, cafcc: 1.2, icup: 1.5, cwc: 4, wc: 7, euro: 5, copa: 5, afcon: 4, asian: 4, gold: 3, unl: 1.5 };
  const BIG = { ucl: 1, lib: 1, wc: 1, euro: 1, copa: 1, cwc: 1, afcon: 0.7, asian: 0.7, gold: 0.6, uel: 0.5, sula: 0.4, acle: 0.5, cafcl: 0.5, ccc: 0.5 };
  const GOAL_KINDS = [
    ['chute de fora da área', 28, 'sho'], ['voleio', 34, 'sho'], ['cobrança de falta', 30, 'sho'], ['drible e finalização', 30, 'dri'],
    ['cabeceio', 18, 'phy'], ['de cobertura', 32, 'dri'], ['bicicleta', 52, 'dri'], ['de primeira', 22, 'sho'], ['finalização na área', 8, 'sho']
  ];

  function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const grp = (p) => FC.POS_GROUP[p.pos] || 'MF';
  const avgOf = (s) => (s.apps ? s.rsum / s.apps : 0);

  const Awards = {
    DEFS, DEF,

    // ---------------- registro de cada partida ----------------
    record(world, rng, fx, res, cup, natComp) {
      if (!res.lineups || !res.lineups[0] || !res.lineups[1]) return;
      const cid = cup ? fx.comp : null;
      const S = world.season;
      // minutos (titular ~90, reserva ~25) e números por competição
      for (let s = 0; s < 2; s++) {
        const lu = res.lineups[s];
        const add = (id, mins) => {
          const p = world.players[id]; if (!p) return;
          const st = p.s;
          if (!natComp) st.mins = (st.mins || 0) + mins;
          if (cid && (BIG[cid] || natComp)) {
            st.c = st.c || {};
            const c = st.c[cid] = st.c[cid] || [0, 0, 0, 0];
            c[0]++; c[3] += res.ratings[id] || 6.2;
          }
          const d = res.pst && res.pst[id];
          if (d && !natComp) { if (d.sv) st.sv = (st.sv || 0) + d.sv; if (d.tk) st.tk = (st.tk || 0) + d.tk; if (d.it) st.it = (st.it || 0) + d.it; }
        };
        lu.xi.filter(Boolean).forEach((id) => add(id, 90));
        (res.subs[s] || []).forEach((id) => add(id, 25));
      }
      // gols decisivos: o gol da vitória (que deixou o vencedor à frente de vez) e o do empate final
      const goals = res.events.filter((e) => e.type === 'goal').sort((a, b) => a.min - b.min);
      const win = res.hg > res.ag ? 0 : res.ag > res.hg ? 1 : -1;
      if (goals.length) {
        let decisive = null;
        if (win >= 0) { const lose = win ? res.hg : res.ag; let n = 0; for (const e of goals) if (e.side === win) { n++; if (n === lose + 1) { decisive = e; break; } } }
        else { for (let i = goals.length - 1; i >= 0; i--) { decisive = goals[i]; break; } }
        if (decisive && decisive.pid && !decisive.own) { const p = world.players[decisive.pid]; if (p) p.s.dg = (p.s.dg || 0) + 1; }
      }
      for (const e of goals) {
        if (!e.pid || e.own) continue;
        const p = world.players[e.pid]; if (!p) continue;
        if (cid && (BIG[cid] || natComp)) { const c = p.s.c && p.s.c[cid]; if (c) c[1]++; }
        const a = e.assist && world.players[e.assist];
        if (a && cid && (BIG[cid] || natComp)) { const c = a.s.c && a.s.c[cid]; if (c) c[2]++; }
        // candidato a gol do ano (gols da partida 3D usam a distância real do chute)
        const beauty = Awards.goalBeauty(rng, p, e);
        if (beauty.v > 40 && S) {
          S.goty = S.goty || [];
          const opp = Season_fxTeams(fx)[e.side ? 0 : 1];
          if (S.goty.length < 14 || beauty.v > S.goty[S.goty.length - 1].v) {
            S.goty.push({ pid: p.id, name: p.name, club: p.clubId, opp, kind: beauty.kind, dist: beauty.dist, v: Math.round(beauty.v), min: e.min, comp: cid || 'liga', real: !!e.dist });
            S.goty.sort((a, b) => b.v - a.v); if (S.goty.length > 14) S.goty.length = 14;
          }
        }
      }
    },
    goalBeauty(rng, p, e) {
      if (e.dist) {   // gol jogado em 3D: distância e tipo reais
        const kind = e.kind === 'header' ? 'cabeceio' : e.kind === 'volley' ? 'voleio' : e.dist > 18 ? 'chute de fora da área' : 'finalização na área';
        return { kind, dist: Math.round(e.dist), v: U.clamp((e.dist - 8) * 3.1, 0, 70) + (e.kind === 'volley' ? 18 : 0) + rng() * 10 };
      }
      const a = p.attrs || {};
      const k = rng.weighted ? rng.weighted(GOAL_KINDS, (g) => (g[1] > 40 ? 0.15 : g[1] > 25 ? 1 : 3) * Math.pow((a[g[2]] || 60) / 70, 2)) : GOAL_KINDS[8];
      const dist = k[0] === 'chute de fora da área' ? 18 + Math.round(rng() * 17) : k[0] === 'cobrança de falta' ? 20 + Math.round(rng() * 10) : 6 + Math.round(rng() * 10);
      return { kind: k[0], dist, v: k[1] + rng() * 38 + ((a[k[2]] || 60) - 60) * 0.35 };
    },

    // ---------------- cálculo no fim da temporada ----------------
    // ctx: { tables, userPid, userClubId, userCoachName, mode }
    compute(world, rng, ctx) {
      const S = world.season, year = S.year;
      ctx = ctx || {};
      const out = { year, list: [] };
      // títulos da temporada: id do clube/seleção -> soma dos pesos e nomes
      const titles = {};
      const addT = (id, w, name) => { if (!id) return; const t = titles[id] = titles[id] || { w: 0, names: [] }; t.w += w; t.names.push(name); };
      for (const lg in S.leagues) {
        const L = world.leagues[lg], tb = ctx.tables[lg]; if (!tb || !tb.length) continue;
        addT(tb[0], L.tier === 1 ? 4 : L.tier === 2 ? 1.2 : 0.6, L.name);
      }
      for (const cid in world.champions) {
        if (world.leagues[cid]) continue;
        const e = world.champions[cid].find((x) => x.year === year); if (!e) continue;
        const nm = FC.Comps && FC.Comps.name ? FC.Comps.name(world, cid) : cid;
        addT(e.id, TITLE_W[cid] != null ? TITLE_W[cid] : 1.5, nm);
      }
      const finalists = {};
      for (const cid in (world.runnersUp || {})) { const e = (world.runnersUp[cid] || []).find((x) => x.year === year); if (e) finalists[cid + ':' + e.id] = 1; }
      const champOf = (cid) => { const e = (world.champions[cid] || []).find((x) => x.year === year); return e ? e.id : null; };

      // candidatos: quem jogou de verdade (elenco carregado)
      const cands = [];
      for (const id in world.players) {
        const p = world.players[id];
        if (!p.s || p.s.apps < 8 || !p.clubId) continue;
        const club = world.clubs[p.clubId]; if (!club) continue;
        const L = world.leagues[club.leagueId];
        const tw = (titles[p.clubId] ? titles[p.clubId].w : 0) + (titles['NAT_' + p.nat] && p.s.c && Object.keys(p.s.c).some((k) => k === 'wc' || k === 'euro' || k === 'copa' || k === 'afcon' || k === 'asian' || k === 'gold') ? titles['NAT_' + p.nat].w : 0);
        let bigP = 0;
        if (p.s.c) for (const k in p.s.c) { const c = p.s.c[k], w = BIG[k] || 0.3; if (c[0]) bigP += w * ((c[3] / c[0] - 6.3) * 2.2 * Math.min(1, c[0] / 6) + c[1] * 1.1 + c[2] * 0.6); }
        cands.push({ p, club, L, avg: avgOf(p.s), tw, bigP, age: p.age });
      }
      const merit = (c) => {
        const s = c.p.s, g = grp(c.p);
        const contrib = g === 'FW' ? s.goals * 1.0 + s.assists * 0.55 : g === 'MF' ? s.goals * 0.95 + s.assists * 0.8 + (s.tk || 0) * 0.06 + (s.it || 0) * 0.05
          : g === 'DF' ? s.goals * 0.8 + s.assists * 0.55 + (s.tk || 0) * 0.07 + (s.it || 0) * 0.07 + s.cs * 0.25 : (s.sv || 0) * 0.1 + s.cs * 0.9;
        const lgW = c.L ? (c.L.tier === 1 ? 1 : c.L.tier === 2 ? 0.7 : 0.5) * (0.8 + (c.L.strength || 60) / 300) : 0.6;
        return ((c.avg - 6.3) * 14 + contrib + (s.dg || 0) * 1.3 + Math.min(s.apps, 45) * 0.15) * lgW + c.tw * 4.2 + c.bigP + c.p.ovr * 0.12;
      };
      cands.forEach((c) => { c.m = merit(c); });
      cands.sort((a, b) => b.m - a.m);
      const top = (list, n) => list.slice(0, n);

      // votação: cada eleitor dá pontos aos seus 5 (ou 3) preferidos; cada um tem gosto próprio e ruído
      const vote = (pool, nVoters, pts, taste) => {
        const tally = new Map();
        for (let v = 0; v < nVoters; v++) {
          const vr = { t: 0.7 + rng() * 0.6, st: 0.7 + rng() * 0.6, nat: pool.length ? pool[Math.floor(rng() * pool.length)].p.nat : '' };
          const ranked = pool.map((c) => ({ c, s: taste(c, vr) + (c.p.nat === vr.nat ? 2.5 : 0) + rng.gauss() * 4 })).sort((a, b) => b.s - a.s);
          ranked.slice(0, pts.length).forEach((r, i) => tally.set(r.c, (tally.get(r.c) || 0) + pts[i]));
        }
        return pool.map((c) => ({ c, pts: tally.get(c) || 0 })).sort((a, b) => b.pts - a.pts || b.c.m - a.c.m);
      };
      const pick = (id, ranked, scoreKey) => {
        if (!ranked.length) return;
        const nm = ranked.slice(0, 10).map((r, i) => Awards.snap(world, r.c.p, { rank: i + 1, pts: Math.round(r.pts != null ? r.pts : r.c[scoreKey || 'm']) }));
        out.list.push({ id, name: DEF[id].name, voters: DEF[id].voters, winner: nm[0], nominees: nm });
      };

      const eligible = cands.filter((c) => c.p.s.apps >= 15);
      // 1) Bola de Ouro: jornalistas (títulos e jogos grandes pesam bastante)
      pick('ballon', vote(top(eligible, 30), 100, [6, 4, 3, 2, 1], (c, v) => c.m + c.tw * 2.2 * v.t + c.bigP * 0.6 * v.st));
      // 2) The Best: 4 grupos com gostos diferentes, 25% cada
      {
        const pool = top(eligible, 25), groups = [
          vote(pool, 40, [5, 3, 1], (c, v) => c.m + (c.avg - 6.3) * 10 * v.st),                       // técnicos de seleções
          vote(pool, 40, [5, 3, 1], (c, v) => c.m + (c.avg - 6.3) * 8 * v.st + (c.p.s.dg || 0) * v.t), // capitães
          vote(pool, 40, [5, 3, 1], (c, v) => c.m + c.tw * 2 * v.t),                                   // jornalistas
          vote(pool, 60, [5, 3, 1], (c, v) => c.m * 0.6 + c.p.s.goals * 1.4 * v.st + c.club.rep * 0.25) // torcedores
        ];
        const tot = new Map();
        groups.forEach((g) => { const sum = g.reduce((a, r) => a + r.pts, 0) || 1; g.forEach((r) => tot.set(r.c, (tot.get(r.c) || 0) + r.pts / sum * 25)); });
        pick('best', pool.map((c) => ({ c, pts: Math.round((tot.get(c) || 0) * 100) / 100 })).sort((a, b) => b.pts - a.pts));
      }
      // 3) Golden Boy e 4) Kopa: até 21 anos (gostos diferentes)
      const u21 = cands.filter((c) => c.age <= 21 && c.p.s.apps >= 10);
      const yScore = (c) => c.m + (c.p.s.mins || c.p.s.apps * 80) * 0.004 + (c.L && c.L.tier === 1 ? 5 : 0);
      u21.forEach((c) => { c.y = yScore(c); }); u21.sort((a, b) => b.y - a.y);
      pick('goldenboy', vote(top(u21, 20), 40, [5, 4, 3, 2, 1], (c, v) => c.y * v.st + c.club.rep * 0.1));
      pick('kopa', vote(top(u21, 10), 30, [5, 3, 1], (c, v) => c.y + (c.avg - 6.3) * 12 * v.st + (c.p.pot - c.p.ovr) * 0.1));
      // 5) Yashin: goleiros
      const gks = cands.filter((c) => grp(c.p) === 'GK' && c.p.s.apps >= 15);
      gks.forEach((c) => { const s = c.p.s; c.g = (c.avg - 6.3) * 12 + (s.sv || 0) * 0.25 + s.cs * 1.4 + c.tw * 3 + c.bigP * 0.5; }); gks.sort((a, b) => b.g - a.g);
      pick('yashin', vote(top(gks, 10), 60, [5, 3, 1], (c, v) => c.g * v.st + c.tw * v.t));
      // 6) Chuteira de Ouro: gols na liga × peso (2 nas 5 ligas mais fortes, 1,5 nas 16 seguintes, 1 nas outras)
      {
        const lgs = Object.values(world.leagues).filter((L) => L.tier === 1).sort((a, b) => (b.strength || 0) - (a.strength || 0));
        const coef = {}; lgs.forEach((L, i) => { coef[L.id] = i < 5 ? 2 : i < 21 ? 1.5 : 1; });
        const shooters = cands.filter((c) => (c.p.s.lg || 0) > 0).map((c) => { c.b = (c.p.s.lg || 0) * (coef[c.club.leagueId] || 1); return c; }).sort((a, b) => b.b - a.b || a.p.s.apps - b.p.s.apps);
        pick('boot', shooters.slice(0, 10).map((c) => ({ c, pts: c.b })));
      }
      // 7) temporada: índice puro
      pick('season', eligible.slice(0, 10).map((c) => ({ c, pts: Math.round(c.m * 10) / 10 })));
      // 8-11) por posição, painel de técnicos com critérios da posição
      const posScore = {
        FW: (c) => { const s = c.p.s; return (c.avg - 6.3) * 11 + s.goals * 1.25 + s.assists * 0.6 + (s.dg || 0) * 1.5 + c.tw * 2 + c.bigP * 0.5; },
        MF: (c) => { const s = c.p.s; return (c.avg - 6.3) * 14 + s.goals * 0.8 + s.assists * 1.1 + (s.tk || 0) * 0.12 + (s.it || 0) * 0.1 + c.tw * 2 + c.bigP * 0.5; },
        DF: (c) => { const s = c.p.s; return (c.avg - 6.3) * 14 + (s.tk || 0) * 0.16 + (s.it || 0) * 0.16 + s.cs * 0.55 + s.goals * 0.5 + c.tw * 2.2 + c.bigP * 0.5; },
        GK: (c) => c.g || 0
      };
      for (const [id, g] of [['fw', 'FW'], ['mf', 'MF'], ['df', 'DF'], ['gk', 'GK']]) {
        const pool = eligible.filter((c) => grp(c.p) === g).map((c) => { c.ps = posScore[g](c); return c; }).sort((a, b) => b.ps - a.ps);
        pick(id, vote(top(pool, 12), 30, [3, 2, 1], (c, v) => c.ps * v.st + c.tw * v.t));
      }
      // 12) jovem (até 23)
      pick('young', cands.filter((c) => c.age <= 23 && c.p.s.apps >= 15).slice(0, 10).map((c) => ({ c, pts: Math.round(c.m * 10) / 10 })));
      // 13) assistências
      pick('assist', cands.slice().sort((a, b) => b.p.s.assists - a.p.s.assists || b.avg - a.avg).slice(0, 10).map((c) => ({ c, pts: c.p.s.assists })));
      // 14) melhor de cada liga (primeira divisão e ligas com elencos carregados)
      {
        const per = { id: 'league', name: DEF.league.name, voters: DEF.league.voters, leagues: [] };
        for (const lg in S.leagues) {
          const L = world.leagues[lg], tb = ctx.tables[lg] || [];
          const pool = eligible.filter((c) => c.club.leagueId === lg);
          if (pool.length < 3) continue;
          pool.forEach((c) => { const pos = tb.indexOf(c.club.id); c.l = c.m - c.tw * 3 + (pos === 0 ? 8 : pos >= 0 && pos < 4 ? 3 : 0); });
          pool.sort((a, b) => b.l - a.l);
          const r = vote(top(pool, 8), 20, [3, 2, 1], (c, v) => c.l * v.st);
          per.leagues.push({ league: lg, name: L.name, winner: Awards.snap(world, r[0].c.p, { rank: 1, pts: r[0].pts }), nominees: r.slice(0, 5).map((x, i) => Awards.snap(world, x.c.p, { rank: i + 1, pts: x.pts })) });
        }
        if (per.leagues.length) out.list.push(per);
      }
      // 15-17) melhor da Champions, da Libertadores e da Copa do Mundo (números na competição)
      for (const id of ['ucl', 'lib', 'wc']) {
        if (!S.comps || !S.comps[id]) continue;
        const ch = champOf(id);
        const pool = [];
        for (const pid in world.players) {
          const p = world.players[pid], c = p.s && p.s.c && p.s.c[id]; if (!c || c[0] < 3) continue;
          const team = id === 'wc' ? 'NAT_' + p.nat : p.clubId;
          const v = (c[3] / c[0] - 6.3) * 10 + c[1] * 1.4 + c[2] * 0.8 + c[0] * 0.4 + (team === ch ? 8 : finalists[id + ':' + team] ? 4 : 0);
          pool.push({ p, m: v, c });
        }
        pool.sort((a, b) => b.m - a.m);
        if (pool.length) pick(id, pool.slice(0, 10).map((x) => ({ c: x, pts: Math.round(x.m * 10) / 10 })));
        else if (ch) {
          // participantes sem elenco carregado (simulados pela força): estimativa a partir do campeão
          const team = id === 'wc' ? null : world.clubs[ch];
          let ids = [];
          if (team && !team.isNation) { FC.DB.ensureSquad(world, team); ids = team.playerIds; }
          else if (id === 'wc' && FC.DB.nationSquadIds) { try { ids = FC.DB.nationSquadIds(world, String(ch).replace('NAT_', '')) || []; } catch (e) { ids = []; } }
          const ps = ids.map((x) => world.players[x]).filter((p) => p && p.pos !== 'GK').sort((a, b) => (b.ovr + (FC.POS_GROUP[b.pos] === 'FW' ? 3 : 0)) - (a.ovr + (FC.POS_GROUP[a.pos] === 'FW' ? 3 : 0)));
          if (ps.length) {
            const nm = ps.slice(0, 5).map((p, i) => Awards.snap(world, p, { rank: i + 1, pts: 0 }));
            out.list.push({ id, name: DEF[id].name, voters: 'estimativa: os jogos desta competição foram simulados pela força dos times (sem elencos carregados); escolhido o destaque do campeão', winner: nm[0], nominees: nm, estimated: true });
          }
        }
      }
      // 18) gol do ano: torcedores votam entre os 10 mais bonitos
      if (S.goty && S.goty.length) {
        const gl = S.goty.slice(0, 10).map((g) => ({ g, votes: 0 }));
        for (let v = 0; v < 2000; v++) {
          let best = null, bs = -1;
          for (const x of gl) { const cl = world.clubs[x.g.club]; const s = x.g.v + (cl ? cl.rep * 0.2 : 0) + rng.gauss() * 12; if (s > bs) { bs = s; best = x; } }
          best.votes++;
        }
        gl.sort((a, b) => b.votes - a.votes);
        const snapG = (x, i) => { const cl = world.clubs[x.g.club], op = world.clubs[x.g.opp]; return { pid: x.g.pid, name: x.g.name, club: x.g.club, clubName: cl ? cl.name : '', rank: i + 1, pts: Math.round(x.votes / 20), desc: `${x.g.kind}${x.g.dist ? ', ' + x.g.dist + ' m' : ''}${op ? ' contra o ' + op.name : ''}`, real: x.g.real }; };
        const nm = gl.map(snapG);
        out.list.push({ id: 'goal', name: DEF.goal.name, voters: DEF.goal.voters, winner: nm[0], nominees: nm });
      }
      // 19) treinador do ano e 20) clube do ano
      {
        const clubs = [];
        for (const lg in S.leagues) {
          const L = world.leagues[lg]; if (L.tier !== 1) continue;
          const tb = ctx.tables[lg] || [];
          const exp = tb.slice().sort((a, b) => world.clubs[b].rep - world.clubs[a].rep);
          tb.forEach((id, pos) => {
            const c = world.clubs[id]; if (!c) return;
            const over = exp.indexOf(id) - pos;
            const t = titles[id] ? titles[id].w : 0;
            clubs.push({ c, pos, over, t, L, sc: t * 7 + Math.min(10, Math.max(-6, over)) * 0.7 + (pos === 0 ? 3 : 0) + c.rep * 0.08 });
          });
        }
        clubs.sort((a, b) => b.sc - a.sc);
        const coachName = (c) => (ctx.userClubId === c.id && ctx.mode === 'manager' && ctx.userCoachName) ? ctx.userCoachName : FC.randomName(FC.makeRng(hash('coach' + c.id)), c.nat);
        const cr = vote(clubs.slice(0, 12).map((x) => ({ p: { nat: x.c.nat }, m: x.sc, x })), 50, [5, 3, 1], (o, v) => o.x.t * 6 * v.t + Math.min(10, Math.max(-6, o.x.over)) * 1.2 * v.st + (o.x.pos === 0 ? 4 : 0) + o.x.c.rep * 0.05);
        const cn = cr.slice(0, 10).map((r, i) => ({ coach: coachName(r.c.x.c), user: ctx.userClubId === r.c.x.c.id && ctx.mode === 'manager', club: r.c.x.c.id, clubName: r.c.x.c.name, rank: i + 1, pts: r.pts, desc: (titles[r.c.x.c.id] ? titles[r.c.x.c.id].names.join(', ') : `${r.c.x.pos + 1}º na ${r.c.x.L.name}`) }));
        cn.forEach((x) => { x.name = x.coach; });
        out.list.push({ id: 'coach', name: DEF.coach.name, voters: DEF.coach.voters, winner: cn[0], nominees: cn, kind: 'coach' });
        const kn = clubs.slice(0, 10).map((x, i) => ({ name: x.c.name, club: x.c.id, clubName: x.c.name, rank: i + 1, pts: Math.round(x.sc * 10) / 10, desc: titles[x.c.id] ? titles[x.c.id].names.join(', ') : `${x.pos + 1}º na ${x.L.name}` }));
        out.list.push({ id: 'club', name: DEF.club.name, voters: DEF.club.voters, winner: kn[0], nominees: kn, kind: 'club' });
      }
      // 21) escolha da torcida: popularidade (gols, lances decisivos, tamanho da torcida do clube)
      {
        const pool = top(eligible, 30).concat(cands.filter((c) => c.p.s.goals >= 15).slice(0, 10));
        const uniq = [...new Set(pool)];
        const tally = new Map();
        for (let v = 0; v < 3000; v++) {
          let best = null, bs = -1;
          for (const c of uniq) { const s = c.p.s.goals * 1.2 + c.p.s.assists * 0.6 + (c.p.s.dg || 0) * 1.5 + c.club.rep * 0.45 + c.m * 0.2 + rng.gauss() * 9; if (s > bs) { bs = s; best = c; } }
          tally.set(best, (tally.get(best) || 0) + 1);
        }
        pick('fans', uniq.map((c) => ({ c, pts: Math.round((tally.get(c) || 0) / 30) })).sort((a, b) => b.pts - a.pts));
      }
      return out;
    },

    // retrato do premiado na época (o jogador pode mudar de clube ou se aposentar depois)
    snap(world, p, extra) {
      const s = p.s, cl = world.clubs[p.clubId];
      return Object.assign({ pid: p.id, name: p.name, nat: p.nat, pos: p.pos, age: p.age, club: p.clubId, clubName: cl ? cl.name : '', ovr: p.ovr,
        stats: { apps: s.apps, goals: s.goals, assists: s.assists, avg: s.apps ? Math.round(s.rsum / s.apps * 100) / 100 : 0, dg: s.dg || 0, cs: s.cs || 0, sv: s.sv || 0, tk: s.tk || 0, it: s.it || 0, mins: s.mins || 0, lg: s.lg || 0 } }, extra || {});
    },

    // versão enxuta para o histórico salvo (vencedor completo + 5 primeiros indicados)
    compact(res) {
      const sm = (n) => n && { pid: n.pid, name: n.name, club: n.club, clubName: n.clubName, rank: n.rank, pts: n.pts, desc: n.desc, user: n.user };
      return { year: res.year, list: res.list.map((a) => a.leagues ? { id: a.id, name: a.name, leagues: a.leagues.map((l) => ({ league: l.league, name: l.name, winner: l.winner })) }
        : { id: a.id, name: a.name, voters: a.voters, kind: a.kind, winner: a.winner, nominees: (a.nominees || []).slice(0, 5).map(sm) }) };
    },

    // notícias da premiação (com os números reais da temporada simulada)
    news(world, res) {
      const out = [];
      const W = (id) => res.list.find((a) => a.id === id);
      const fmt = (a, f) => { if (a && a.winner) out.push(f(a.winner)); };
      fmt(W('ballon'), (w) => `${w.name} (${w.clubName}) vence a Bola de Ouro Feminina ${res.year}: ${w.stats.goals} gols, ${w.stats.assists} assistências e nota média ${w.stats.avg.toFixed(2)}.`);
      fmt(W('best'), (w) => `The Best: ${w.name} é eleita a melhor do mundo por técnicos, capitãs, jornalistas e torcedores.`);
      fmt(W('boot'), (w) => `Chuteira de Ouro: ${w.name} termina com ${w.stats.lg} gols na liga pelo ${w.clubName}.`);
      fmt(W('yashin'), (w) => `Goleira do ${w.clubName}, ${w.name} é eleita a melhor do mundo e leva o Troféu Yashin Feminino (${w.stats.cs} jogos sem sofrer gols).`);
      fmt(W('kopa'), (w) => `Jovem talento: ${w.name}, ${w.age} anos, ganha o Troféu Kopa Feminino.`);
      fmt(W('goldenboy'), (w) => `${w.name} (${w.clubName}) conquista o Golden Girl.`);
      fmt(W('coach'), (w) => `${w.name} conquista o prêmio de Técnica do Ano pelo trabalho no ${w.clubName} (${w.desc}).`);
      fmt(W('club'), (w) => `${w.name} é eleito o Clube do Ano (${w.desc}).`);
      fmt(W('goal'), (w) => `Gol do ano: ${w.name} vence a votação dos torcedores com gol ${w.desc}.`);
      fmt(W('fans'), (w) => `Na votação aberta, a torcida escolhe ${w.name} como sua jogadora favorita da temporada.`);
      out.forEach((t) => world.news.push({ y: world.year, t, award: true }));
      return out;
    }
  };

  // pequena dependência: times de uma partida (definida em season.js)
  function Season_fxTeams(fx) { return FC.Season && FC.Season.fxTeams ? FC.Season.fxTeams(fx) : [fx.m && fx.m.h, fx.m && fx.m.a]; }
  FC.Awards = Awards;
})(window.FC = window.FC || {});
