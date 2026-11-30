/* FOOTBALL CAREER 3D - motor genérico de competições + catálogo de competições reais.
   Formatos suportados (configuráveis por competição): pontos corridos, fase de liga (modelo suíço),
   fase de grupos com melhores terceiros, mata-mata com jogo único ou ida e volta, final única em campo
   neutro, folgas (byes) para cabeças de chave, sorteio e histórico de campeões.
   Os participantes saem sempre do banco de dados (tabelas reais da última temporada ou resultados do jogo). */
(function (FC) {
  'use strict';
  const U = FC.U;

  // ---------------- utilidades de participantes ----------------
  const H = {
    // ordem da última temporada (tabela final real importada ou resultado do jogo); sem tabela usa reputação
    order(world, lgId) {
      const L = world.leagues[lgId]; if (!L) return [];
      const prev = (world.lastTables || {})[lgId];
      let ord = prev && prev.length ? prev.slice() : [];
      ord = ord.filter((id) => world.clubs[id] && world.clubs[id].leagueId === lgId);
      const rest = L.clubIds.filter((id) => ord.indexOf(id) < 0).sort((a, b) => world.clubs[b].rep - world.clubs[a].rep);
      return ord.concat(rest);
    },
    // ligas de um país por divisão
    leaguesOf(world, country) {
      return Object.values(world.leagues).filter((L) => L.country === country && !L.noLeague).sort((a, b) => a.tier - b.tier);
    },
    top(world, country) { const ls = H.leaguesOf(world, country); return ls.length ? ls[0] : null; },
    // pega `count` clubes da 1ª divisão do país a partir da posição `from`, sem repetir os já usados
    take(world, country, from, count, used) {
      const L = H.top(world, country); if (!L) return [];
      const out = [];
      for (const id of H.order(world, L.id).slice(from)) {
        if (out.length >= count) break;
        if (used && used.has(id)) continue;
        out.push(id); if (used) used.add(id);
      }
      return out;
    },
    // distribui vagas por país (lista [país, vagas]) e completa até `size` com os próximos da tabela dos países mais fortes
    alloc(world, list, size, used, fillOrder) {
      const out = [];
      const pos = {};
      for (const [c, n] of list) { const got = H.take(world, c, pos[c] || 0, n, used); pos[c] = (pos[c] || 0) + got.length; out.push(...got); }
      let guard = 0;
      while (out.length < size && guard++ < 200) {
        let added = false;
        for (const c of fillOrder || list.map((x) => x[0])) {
          if (out.length >= size) break;
          const got = H.take(world, c, 0, 1, used);
          if (got.length) { out.push(got[0]); added = true; }
        }
        if (!added) break;
      }
      return out;
    },
    champ(world, cid, year) {
      const list = (world.champions || {})[cid] || [];
      const e = list.filter((x) => (year == null ? true : x.year === year)).pop();
      return e && world.clubs[e.id] ? e.id : null;
    },
    runnerUp(world, cid, year) {
      const list = (world.runnersUp || {})[cid] || [];
      const e = list.filter((x) => (year == null ? true : x.year === year)).pop();
      return e && world.clubs[e.id] ? e.id : null;
    },
    hasCountry(world, c) { return !!H.top(world, c); },
    nationsOf(conf) { return Object.keys(FC.NATIONS).filter((n) => FC.NATION_CONF[n] === conf); },
    nationRank(world, list) {
      return list.slice().sort((a, b) => FC.Comps.nationPower(world, b) - FC.Comps.nationPower(world, a));
    },
    // seleções classificadas pelas eliminatórias do jogo (se houve) ou pelo ranking de força
    qualified(world, conf, n, hosts, qualId) {
      const hostsIn = (hosts || []).filter((h) => FC.NATIONS[h]);
      const q = qualId && world.qualified && world.qualified[qualId] ? world.qualified[qualId].filter((x) => hostsIn.indexOf(x) < 0) : null;
      let list = H.nationRank(world, H.nationsOf(conf)).filter((x) => hostsIn.indexOf(x) < 0);
      if (q) list = q.concat(list.filter((x) => q.indexOf(x) < 0));
      return list.slice(0, n);
    }
  };

  const nat = (codes) => codes.map((c) => 'NAT_' + c);
  const every = (first, step) => (y) => y >= first && (y - first) % step === 0;

  // ---------------- catálogo ----------------
  // span: [início, fim] em fração da temporada (0 = início, 1 = última rodada da liga; >1 = depois da liga)
  // family: datas da mesma família podem dividir o mesmo dia do calendário (clubes nunca repetem dentro da família)
  const UEFA_TOP = ['ENG', 'ESP', 'GER', 'ITA', 'FRA', 'POR', 'NED', 'BEL', 'TUR', 'SCO', 'AUT', 'GRE'];
  const KO_UEFA = (span) => ({ type: 'ko', teams: 16, legs: [2, 2, 2, 1], neutralFinal: true, span });

  const CATALOG = [
    // ===== Europa (UEFA) =====
    { id: 'ucl', name: 'UEFA Champions League', fict: 'Copa dos Campeões da Europa', short: 'UCL', conf: 'UEFA', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['ENG', 5], ['ESP', 5], ['GER', 4], ['ITA', 4], ['FRA', 3], ['POR', 2], ['NED', 2], ['BEL', 2], ['TUR', 2], ['AUT', 2], ['SCO', 1], ['GRE', 1]], 36, used, UEFA_TOP),
      min: 16,
      stages: [
        { type: 'swiss', name: 'Fase de liga', rounds: 8, span: [0.12, 0.55] },
        { type: 'ko', name: 'Playoffs', teams: 16, from: [{ stage: 0, ranks: [9, 24] }], legs: [2], until: 8, span: [0.6, 0.63] },
        Object.assign(KO_UEFA([0.68, 1.04]), { from: [{ stage: 0, ranks: [1, 8] }, { stage: 1, winners: true }], pairing: 'seeded' })
      ] },
    { id: 'uel', name: 'UEFA Europa League', fict: 'Copa Europa', short: 'UEL', conf: 'UEFA', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, UEFA_TOP.map((c) => [c, 2]), 36, used, UEFA_TOP), min: 16,
      stages: [
        { type: 'swiss', name: 'Fase de liga', rounds: 8, span: [0.12, 0.55] },
        { type: 'ko', name: 'Playoffs', teams: 16, from: [{ stage: 0, ranks: [9, 24] }], legs: [2], until: 8, span: [0.6, 0.63] },
        Object.assign(KO_UEFA([0.68, 1.03]), { from: [{ stage: 0, ranks: [1, 8] }, { stage: 1, winners: true }], pairing: 'seeded' })
      ] },
    { id: 'uecl', name: 'UEFA Conference League', fict: 'Copa da Conferência Europeia', short: 'UECL', conf: 'UEFA', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, UEFA_TOP.map((c) => [c, 3]), 36, used, UEFA_TOP), min: 16,
      stages: [
        { type: 'swiss', name: 'Fase de liga', rounds: 6, span: [0.12, 0.5] },
        { type: 'ko', name: 'Playoffs', teams: 16, from: [{ stage: 0, ranks: [9, 24] }], legs: [2], until: 8, span: [0.6, 0.63] },
        Object.assign(KO_UEFA([0.68, 1.02]), { from: [{ stage: 0, ranks: [1, 8] }, { stage: 1, winners: true }], pairing: 'seeded' })
      ] },
    { id: 'usc', name: 'Supercopa da UEFA', fict: 'Supercopa Europeia', short: 'SUP', conf: 'UEFA', kind: 'club', family: 'super',
      entrants: (w) => { const a = H.champ(w, 'ucl', w.year - 1), b = H.champ(w, 'uel', w.year - 1); return a && b && a !== b ? [a, b] : []; }, min: 2,
      stages: [{ type: 'ko', legs: [1], neutralFinal: true, span: [0.02, 0.02] }] },

    // ===== América do Sul (CONMEBOL) =====
    { id: 'lib', name: 'CONMEBOL Libertadores', fict: 'Taça Continental Sul-Americana', short: 'LIB', conf: 'CONMEBOL', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['BRA', 11], ['ARG', 13], ['COL', 8]], 32, used, ['BRA', 'ARG', 'COL']), min: 16,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 2, adv: 2, span: [0.15, 0.5] },
        { type: 'ko', teams: 16, legs: [2, 2, 2, 1], neutralFinal: true, pairing: 'cross', span: [0.6, 1.05] }
      ] },
    { id: 'sula', name: 'CONMEBOL Sul-Americana', fict: 'Copa Sul-Americana de Clubes', short: 'SUL', conf: 'CONMEBOL', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['BRA', 6], ['ARG', 6], ['COL', 4]], 16, used, ['BRA', 'ARG', 'COL']), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 2, adv: 2, span: [0.15, 0.5] },
        { type: 'ko', teams: 8, legs: [2, 2, 1], neutralFinal: true, pairing: 'cross', span: [0.62, 1.04] }
      ] },
    { id: 'recopa', name: 'CONMEBOL Recopa', fict: 'Recopa Sul-Americana', short: 'REC', conf: 'CONMEBOL', kind: 'club', family: 'super',
      entrants: (w) => { const a = H.champ(w, 'lib', w.year - 1), b = H.champ(w, 'sula', w.year - 1); return a && b && a !== b ? [a, b] : []; }, min: 2,
      stages: [{ type: 'ko', legs: [2], span: [0.04, 0.07] }] },

    // ===== América do Norte e Central (CONCACAF) =====
    { id: 'ccc', name: 'Concacaf Champions Cup', fict: 'Copa dos Campeões da América do Norte', short: 'CCC', conf: 'CONCACAF', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['MEX', 8], ['USA', 8]], 16, used, ['MEX', 'USA']), min: 8,
      stages: [{ type: 'ko', legs: [2, 2, 2, 1], pairing: 'seeded', span: [0.2, 0.8] }] },
    { id: 'lcup', name: 'Leagues Cup', fict: 'Copa das Ligas', short: 'LGC', conf: 'CONCACAF', kind: 'club', family: 'cont2',
      entrants: (w) => { const s = new Set(); return H.alloc(w, [['MEX', 16], ['USA', 16]], 32, s, ['MEX', 'USA']); }, min: 16,
      stages: [{ type: 'ko', legs: [1], pairing: 'random', span: [0.06, 0.18] }] },

    // ===== Ásia (AFC) =====
    { id: 'acle', name: 'AFC Champions League Elite', fict: 'Liga dos Campeões da Ásia', short: 'ACL', conf: 'AFC', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['JPN', 5], ['CHN', 4], ['AUS', 3]], 12, used, ['JPN', 'CHN', 'AUS']), min: 8,
      stages: [
        { type: 'swiss', name: 'Fase de liga (Leste)', rounds: 8, span: [0.12, 0.55] },
        { type: 'ko', teams: 8, from: [{ stage: 0, ranks: [1, 8] }], legs: [2, 1, 1], neutralFinal: true, pairing: 'seeded', span: [0.65, 1.04] }
      ] },
    { id: 'acl2', name: 'AFC Champions League Two', fict: 'Copa dos Clubes da Ásia', short: 'AC2', conf: 'AFC', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['JPN', 6], ['CHN', 5], ['AUS', 5]], 16, used, ['JPN', 'CHN', 'AUS']), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 2, adv: 2, span: [0.15, 0.5] },
        { type: 'ko', teams: 8, legs: [2, 2, 1], pairing: 'cross', span: [0.62, 1.02] }
      ] },

    // ===== África (CAF) =====
    { id: 'cafcl', name: 'CAF Champions League', fict: 'Liga dos Campeões da África', short: 'CAF', conf: 'CAF', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['EGY', 6], ['MAR', 5], ['ALG', 5]], 16, used, ['EGY', 'MAR', 'ALG']), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 2, adv: 2, span: [0.2, 0.55] },
        { type: 'ko', teams: 8, legs: [2, 2, 2], pairing: 'cross', span: [0.62, 1.04] }
      ] },
    { id: 'cafcc', name: 'CAF Confederation Cup', fict: 'Copa das Confederações da África', short: 'CCF', conf: 'CAF', kind: 'club', family: 'cont',
      entrants: (w, used) => H.alloc(w, [['EGY', 6], ['MAR', 5], ['ALG', 5]], 16, used, ['EGY', 'MAR', 'ALG']), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 2, adv: 2, span: [0.2, 0.55] },
        { type: 'ko', teams: 8, legs: [2, 2, 2], pairing: 'cross', span: [0.62, 1.04] }
      ] },

    // ===== Mundial (FIFA) =====
    { id: 'icup', name: 'Copa Intercontinental da FIFA', fict: 'Copa Intercontinental', short: 'INT', conf: 'FIFA', kind: 'club', family: 'world',
      entrants: (w) => ['ucl', 'lib', 'ccc', 'acle', 'cafcl'].map((c) => H.champ(w, c, w.year - 1)).filter((x, i, a) => x && a.indexOf(x) === i), min: 3,
      stages: [{ type: 'ko', legs: [1], neutralFinal: true, allNeutral: true, pairing: 'seeded', span: [0.42, 0.47] }] },
    { id: 'cwc', name: 'Copa do Mundo de Clubes da FIFA', fict: 'Mundial de Clubes', short: 'MUN', conf: 'FIFA', kind: 'club', family: 'world',
      when: every(2028, 4),
      entrants: (w) => {
        const out = [], add = (id) => { if (id && w.clubs[id] && out.indexOf(id) < 0) out.push(id); };
        for (let y = w.year - 4; y < w.year; y++) ['ucl', 'lib', 'ccc', 'acle', 'cafcl'].forEach((c) => add(H.champ(w, c, y)));
        const quota = { UEFA: 12, CONMEBOL: 6, AFC: 4, CAF: 4, CONCACAF: 5 };
        for (const conf in quota) {
          const pool = Object.values(w.clubs).filter((c) => !c.isNation && FC.NATION_CONF[c.nat] === conf).sort((a, b) => b.rep - a.rep);
          let have = out.filter((id) => FC.NATION_CONF[w.clubs[id].nat] === conf).length;
          for (const c of pool) { if (have >= quota[conf]) break; if (out.indexOf(c.id) < 0) { out.push(c.id); have++; } }
        }
        return out.slice(0, 32);
      }, min: 16,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 1, adv: 2, span: [1.03, 1.08], allNeutral: true },
        { type: 'ko', teams: 16, legs: [1, 1, 1, 1], neutralFinal: true, allNeutral: true, pairing: 'cross', span: [1.09, 1.13] }
      ] },

    // ===== Seleções =====
    { id: 'wcq', name: 'Eliminatórias da Copa do Mundo', fict: 'Eliminatórias do Mundial', short: 'ELI', conf: 'FIFA', kind: 'nation', family: 'nat', qualifier: 'wc',
      when: (y) => every(2029, 4)(y + 1),
      groupsByConf: { UEFA: 16, CONMEBOL: 6, CONCACAF: 6, AFC: 8, CAF: 9, OFC: 1 },
      entrants: (w) => Object.keys(FC.NATIONS).filter((n) => FC.NATION_CONF[n] && FC.WC_HOSTS(w.year + 1).indexOf(n) < 0).map((n) => 'NAT_' + n), min: 8,
      stages: [{ type: 'qual', name: 'Eliminatórias', span: [0.08, 0.92] }] },
    { id: 'wc', name: 'Copa do Mundo da FIFA', fict: 'Copa Mundial de Seleções', short: 'CDM', conf: 'FIFA', kind: 'nation', family: 'nat',
      when: every(2029, 4),
      entrants: (w) => {
        const hosts = FC.WC_HOSTS(w.year);
        const slots = { UEFA: 16, CAF: 9, AFC: 8, CONMEBOL: 6, CONCACAF: 6, OFC: 1 };
        let out = hosts.filter((h) => FC.NATIONS[h]);
        for (const conf in slots) {
          const n = Math.max(0, slots[conf] - out.filter((x) => FC.NATION_CONF[x] === conf).length);
          out = out.concat(H.qualified(w, conf, n, out, 'wcq'));
        }
        const rest = H.nationRank(w, Object.keys(FC.NATIONS).filter((n) => out.indexOf(n) < 0));
        while (out.length < 48 && rest.length) out.push(rest.shift());
        return nat(H.nationRank(w, out.slice(0, 48)));
      }, min: 32,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 1, adv: 2, bestThirds: 8, allNeutral: true, span: [1.02, 1.08] },
        { type: 'ko', teams: 32, legs: [1, 1, 1, 1, 1], neutralFinal: true, allNeutral: true, pairing: 'cross', span: [1.09, 1.15] }
      ] },
    { id: 'eurq', name: 'Eliminatórias da Eurocopa', fict: 'Eliminatórias da Copa da Europa', short: 'ELE', conf: 'UEFA', kind: 'nation', family: 'nat', qualifier: 'euro',
      when: (y) => every(2027, 4)(y + 1), groupsByConf: { UEFA: 24 },
      entrants: (w) => nat(H.nationsOf('UEFA')), min: 8,
      stages: [{ type: 'qual', name: 'Eliminatórias', span: [0.5, 0.92] }] },
    { id: 'euro', name: 'Eurocopa (UEFA EURO)', fict: 'Copa da Europa de Seleções', short: 'EUR', conf: 'UEFA', kind: 'nation', family: 'nat',
      when: every(2027, 4),
      entrants: (w) => nat(H.nationRank(w, H.qualified(w, 'UEFA', 24, [], 'eurq'))), min: 16,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 1, adv: 2, bestThirds: 4, allNeutral: true, span: [1.02, 1.07] },
        { type: 'ko', teams: 16, legs: [1, 1, 1, 1], neutralFinal: true, allNeutral: true, pairing: 'cross', span: [1.08, 1.13] }
      ] },
    { id: 'unl', name: 'UEFA Nations League (Liga A)', fict: 'Liga das Nações Europeia', short: 'LDN', conf: 'UEFA', kind: 'nation', family: 'nat',
      when: every(2026, 2),
      entrants: (w) => nat(H.nationRank(w, H.nationsOf('UEFA')).slice(0, 16)), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de liga', size: 4, legs: 2, adv: 2, span: [0.08, 0.36] },
        { type: 'ko', teams: 8, legs: [2, 1, 1], neutralFinal: true, pairing: 'cross', span: [0.62, 1.05] }
      ] },
    { id: 'copa', name: 'CONMEBOL Copa América', fict: 'Copa das Américas', short: 'CAM', conf: 'CONMEBOL', kind: 'nation', family: 'nat',
      when: every(2027, 4),
      entrants: (w) => nat(H.nationRank(w, H.nationsOf('CONMEBOL').concat(H.nationRank(w, H.nationsOf('CONCACAF')).slice(0, 6)))), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 1, adv: 2, allNeutral: true, span: [1.02, 1.06] },
        { type: 'ko', teams: 8, legs: [1, 1, 1], neutralFinal: true, allNeutral: true, pairing: 'cross', span: [1.07, 1.1] }
      ] },
    { id: 'afcon', name: 'Copa Africana de Nações', fict: 'Copa da África de Seleções', short: 'CAN', conf: 'CAF', kind: 'nation', family: 'nat',
      when: (y) => y === 2026 || y === 2027 || (y > 2027 && (y - 2027) % 4 === 0),
      entrants: (w) => nat(H.nationRank(w, H.nationsOf('CAF')).slice(0, 24)), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 1, adv: 2, bestThirds: 4, allNeutral: true, span: [1.02, 1.06] },
        { type: 'ko', teams: 16, legs: [1, 1, 1, 1], neutralFinal: true, allNeutral: true, pairing: 'cross', span: [1.07, 1.11] }
      ] },
    { id: 'asian', name: 'Copa da Ásia da AFC', fict: 'Copa da Ásia de Seleções', short: 'ASI', conf: 'AFC', kind: 'nation', family: 'nat',
      when: every(2027, 4),
      entrants: (w) => nat(H.nationRank(w, H.nationsOf('AFC')).slice(0, 24)), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 1, adv: 2, bestThirds: 4, allNeutral: true, span: [0.4, 0.46] },
        { type: 'ko', teams: 16, legs: [1, 1, 1, 1], neutralFinal: true, allNeutral: true, pairing: 'cross', span: [0.47, 0.52] }
      ] },
    { id: 'gold', name: 'Concacaf Gold Cup', fict: 'Copa de Ouro', short: 'GLD', conf: 'CONCACAF', kind: 'nation', family: 'nat',
      when: every(2026, 2),
      entrants: (w) => nat(H.nationRank(w, H.nationsOf('CONCACAF')).slice(0, 16)), min: 8,
      stages: [
        { type: 'groups', name: 'Fase de grupos', size: 4, legs: 1, adv: 2, allNeutral: true, span: [1.02, 1.06] },
        { type: 'ko', teams: 8, legs: [1, 1, 1], neutralFinal: true, allNeutral: true, pairing: 'cross', span: [1.07, 1.1] }
      ] }
  ];

  // sedes conhecidas da Copa do Mundo (classificadas automaticamente)
  FC.WC_HOSTS = (seasonYear) => {
    const y = seasonYear + 1;
    return y === 2030 ? ['ESP', 'POR', 'MAR', 'ARG', 'URU', 'PAR'] : y === 2034 ? ['KSA'] : [];
  };

  // copas nacionais e supercopas (geradas para cada país com liga)
  const NATIONAL_CUPS = {
    ENG: ['FA Cup', 'Community Shield'], ESP: ['Copa del Rey', 'Supercopa de España', 4], GER: ['DFB-Pokal', 'DFL-Supercup'],
    ITA: ['Coppa Italia', 'Supercoppa Italiana', 4], FRA: ['Coupe de France', 'Trophée des Champions'], POR: ['Taça de Portugal', 'Supertaça Cândido de Oliveira'],
    NED: ['KNVB Beker', 'Johan Cruijff Schaal'], BEL: ['Copa da Bélgica'], TUR: ['Copa da Turquia', 'Supercopa da Turquia'], SCO: ['Scottish Cup'],
    AUT: ['ÖFB-Cup'], GRE: ['Copa da Grécia'], BRA: ['Copa do Brasil', 'Supercopa do Brasil', 2, [2, 2, 2, 2, 2]], ARG: ['Copa Argentina'],
    COL: ['Copa Colombia'], USA: ['U.S. Open Cup'], JPN: ["Emperor's Cup", 'Japanese Super Cup'], CHN: ['Copa da China (CFA Cup)'],
    AUS: ['Australia Cup'], EGY: ['Copa do Egito', 'Supercopa do Egito'], MAR: ['Coupe du Trône'], ALG: ["Coupe d'Algérie"]
  };

  function nationalDefs(world) {
    const defs = [];
    for (const c in NATIONAL_CUPS) {
      if (!H.hasCountry(world, c)) continue;
      const [cupName, superName, superSize, lastLegs] = NATIONAL_CUPS[c];
      const real = world.mode === 'real';
      const cname = FC.NATIONS[c] ? FC.NATIONS[c][0] : c;
      defs.push({ id: 'cup-' + c, name: real ? cupName : 'Copa de ' + cname, short: 'CUP', conf: FC.NATION_CONF[c] || 'FIFA', kind: 'club', family: 'cup', national: c,
        entrants: (w) => H.leaguesOf(w, c).reduce((a, L) => a.concat(H.order(w, L.id)), []), min: 4,
        stages: [{ type: 'ko', legs: [1], lastLegs: lastLegs || null, pairing: 'seeded', byes: true, neutralFinal: !lastLegs, span: [0.1, 0.94] }] });
      if (superName) {
        defs.push({ id: 'sup-' + c, name: real ? superName : 'Supercopa de ' + cname, short: 'SUP', conf: FC.NATION_CONF[c] || 'FIFA', kind: 'club', family: 'super', national: c,
          entrants: (w) => {
            const L = H.top(w, c); if (!L) return [];
            const champ = H.champ(w, L.id, w.year - 1), cup = H.champ(w, 'cup-' + c, w.year - 1);
            if (!champ || !cup) return [];   // só depois de existir campeão de liga e de copa (nada inventado)
            const out = [champ];
            const ord = H.order(w, L.id);
            if (superSize === 4) {
              const cupRU = H.runnerUp(w, 'cup-' + c, w.year - 1);
              for (const id of [cup, ord[1], cupRU].concat(ord.slice(2))) { if (out.length >= 4) break; if (id && out.indexOf(id) < 0) out.push(id); }
            } else out.push(cup !== champ ? cup : ord[1]);
            return out;
          }, min: 2,
          stages: [{ type: 'ko', legs: [1], neutralFinal: true, pairing: 'seeded', span: superSize === 4 ? [0.48, 0.5] : [0.01, 0.01] }] });
      }
    }
    return defs;
  }

  // ---------------- motor ----------------
  const isNat = (id) => typeof id === 'string' && id.indexOf('NAT_') === 0;

  const Comps = {
    H, CATALOG, NATIONAL_CUPS,

    nationPower(world, n) {
      const base = (FC.NATIONS[n] || [0, 0, 0, 0, 60])[4];
      const r = (world.natRating || {})[n];
      return r != null ? r : base;
    },

    defs(world) {
      if (!world._defs) {
        world._defs = CATALOG.concat(nationalDefs(world));
        Object.defineProperty(world, '_defs', { enumerable: false, writable: true, value: world._defs });
      }
      return world._defs;
    },
    def(world, id) { return Comps.defs(world).find((d) => d.id === id); },
    name(world, id) {
      const d = Comps.def(world, id); if (!d) return id;
      return world.mode === 'real' || d.national ? d.name : d.fict || d.name;
    },

    // ---- quantas rodadas cada fase terá (precisa ser conhecido no início para montar o calendário)
    stageTeams(def, si, n0) {
      if (si === 0) return n0;
      return def.stages[si].teams || 0;
    },
    koRounds(n, st) {
      const until = st.until || 1;
      let P = 1; while (P < n) P *= 2;
      let r = 0; while (P > until) { P /= 2; r++; }
      return r;
    },
    koLegs(st, rounds) {
      const out = [];
      for (let r = 0; r < rounds; r++) {
        let legs = st.legs[Math.min(r, st.legs.length - 1)];
        if (st.legs.length > 1 && rounds !== st.legs.length) legs = st.legs[Math.max(0, st.legs.length - rounds + r)];
        if (st.lastLegs) { const k = rounds - r; if (k <= st.lastLegs.length) legs = st.lastLegs[st.lastLegs.length - k]; }
        out.push(legs);
      }
      return out;
    },
    stageMatchdays(def, si, n) {
      const st = def.stages[si];
      if (st.type === 'league') return (n - 1 + (n % 2)) * (st.legs || 2);
      if (st.type === 'swiss') return Math.min(st.rounds, n - 1);
      if (st.type === 'groups') return (st.size - 1 + (st.size % 2)) * (st.legs || 2);
      if (st.type === 'qual') return 10;
      if (st.type === 'ko') return Comps.koLegs(st, Comps.koRounds(n, st)).reduce((a, b) => a + b, 0);
      return 0;
    },

    // cria a competição da temporada (ou null se não houver participantes reais suficientes)
    create(world, rng, def, used) {
      if (def.when && !def.when(world.year)) return null;
      let teams = def.entrants(world, used) || [];
      teams = teams.filter((id, i) => teams.indexOf(id) === i && (isNat(id) ? FC.NATIONS[id.slice(4)] : world.clubs[id]));
      if (teams.length < (def.min || 2)) return null;
      // ajusta o tamanho dos formatos de grupo / suíço
      const st0 = def.stages[0];
      if (st0.type === 'groups') teams = teams.slice(0, Math.floor(teams.length / st0.size) * st0.size);
      const inst = { id: def.id, kind: def.kind, teams, stages: [], winner: null, runnerUp: null, scorers: {}, sched: [] };
      // calendário: rodadas de cada fase
      let n = teams.length;
      def.stages.forEach((st, si) => {
        if (si > 0) n = st.teams || n;
        const mds = Comps.stageMatchdays(def, si, n);
        const [a, b] = st.span;
        for (let k = 0; k < mds; k++) inst.sched.push({ s: si, md: k, f: mds > 1 ? a + (b - a) * k / (mds - 1) : a });
        if (st.type === 'groups') n = (n / st.size) * st.adv + (st.bestThirds || 0);
        else if (st.type === 'swiss' || st.type === 'league') n = Math.min(n, 8);
        else if (st.type === 'ko') n = st.until || 1;
      });
      Comps.buildStage(world, rng, inst, 0);
      return inst;
    },

    // ---- montagem de cada fase ----
    buildStage(world, rng, inst, si) {
      const def = Comps.def(world, inst.id);
      const st = def.stages[si];
      let teams;
      if (si === 0) teams = inst.teams.slice();
      else teams = Comps.stageInputs(world, rng, inst, si);
      const S = { type: st.type, name: st.name || '', teams };
      if (st.type === 'league') { S.groups = [teams]; S.mds = Comps.roundRobin(rng, teams, st.legs || 2, 0); }
      else if (st.type === 'groups' || st.type === 'qual') {
        let size = st.size;
        let gcount;
        if (st.type === 'qual') {
          // eliminatórias por confederação: grupos de ~5, quantos grupos forem as vagas
          S.groups = []; S.qslots = {};
          const byConf = {};
          teams.forEach((id) => { const c = FC.NATION_CONF[id.slice(4)]; (byConf[c] = byConf[c] || []).push(id); });
          for (const c in byConf) {
            const slots = (def.groupsByConf || {})[c]; if (!slots) continue;
            const list = byConf[c].sort((a, b) => Comps.nationPower(world, b.slice(4)) - Comps.nationPower(world, a.slice(4)));
            const g = Math.max(1, Math.min(Math.ceil(list.length / 6), Math.ceil(list.length / 4)));
            const groups = Comps.drawPots(rng, list, g);
            groups.forEach((gr) => { S.groups.push(gr); });
            S.qslots[c] = { slots, groups: groups.map((_, i) => S.groups.length - groups.length + i) };
          }
          S.mds = Comps.groupMatchdays(rng, S.groups, 2, 10);
        } else {
          gcount = teams.length / size;
          S.groups = Comps.drawPots(rng, teams, gcount);
          S.mds = Comps.groupMatchdays(rng, S.groups, st.legs || 2);
        }
      } else if (st.type === 'swiss') {
        S.groups = [teams];
        S.mds = Comps.swiss(rng, teams, Math.min(st.rounds, teams.length - 1));
      } else if (st.type === 'ko') {
        const rounds = Comps.koRounds(teams.length, st);
        S.legs = Comps.koLegs(st, rounds);
        S.rounds = [];
        S.mds = [];
        // mapa rodada do calendário -> (fase do mata-mata, jogo de ida/volta)
        S.mdMap = [];
        S.legs.forEach((l, r) => { for (let k = 0; k < l; k++) S.mdMap.push({ r, leg: k }); });
        Comps.koRound(world, rng, inst, S, st, 0, teams);
      }
      inst.stages[si] = S;
      return S;
    },

    // pares do mata-mata (com folgas para os cabeças de chave quando o número não é potência de 2)
    koRound(world, rng, inst, S, st, r, list) {
      let P = 1; while (P < list.length) P *= 2;
      let byes = [];
      let play = list.slice();
      if (P > list.length) { const nb = P - list.length; byes = play.slice(0, nb); play = play.slice(nb); }
      let pairs = [];
      const pairing = r === 0 ? st.pairing || 'seeded' : 'bracket';
      if (pairing === 'random') { const s = rng.shuffle(play.slice()); for (let i = 0; i + 1 < s.length; i += 2) pairs.push([s[i], s[i + 1]]); }
      else if (pairing === 'bracket') { for (let i = 0; i + 1 < play.length; i += 2) pairs.push([play[i], play[i + 1]]); }
      else if (pairing === 'cross') {
        // vencedores de grupo x segundos (de outros grupos), sorteado
        const half = play.length / 2;
        const hi = play.slice(0, half), lo = rng.shuffle(play.slice(half));
        for (let i = 0; i < half; i++) pairs.push([hi[i], lo[i]]);
        pairs = Comps.bracketOrder(rng.shuffle(pairs));
      } else {
        // cabeças de chave: metade de cima x metade de baixo, sorteado dentro dos potes
        const half = Math.floor(play.length / 2);
        const hi = play.slice(0, half), lo = rng.shuffle(play.slice(half));
        for (let i = 0; i < half; i++) pairs.push([hi[i], lo[i]]);
        pairs = Comps.bracketOrder(rng.shuffle(pairs));
      }
      const legs = S.legs[r];
      const rounds = S.legs.length;
      const isFinal = r === rounds - 1 && (st.until || 1) === 1;
      const ties = pairs.map(([a, b]) => {
        const neutral = (isFinal && st.neutralFinal) || !!st.allNeutral;
        const m1 = { h: a, a: b, done: false, neutral };
        const tie = { a, b, legs: [m1], winner: null };
        if (legs === 2) { m1.neutral = !!st.allNeutral; tie.legs.push({ h: b, a: a, done: false, neutral: !!st.allNeutral, second: true }); }
        return tie;
      });
      S.rounds[r] = { ties, byes, name: Comps.roundName(P, st, isFinal, S.name) };
    },
    bracketOrder(pairs) { return pairs; },
    roundName(P, st, isFinal, stageName) {
      if (stageName && (st.until || 1) > 1) return stageName;
      if (isFinal || P === 2) return 'Final';
      return P === 4 ? 'Semifinal' : P === 8 ? 'Quartas de final' : P === 16 ? 'Oitavas de final' : P === 32 ? '16-avos de final' : 'Fase de ' + P;
    },

    drawPots(rng, teams, g) {
      // potes por força (a ordem da lista já é de cabeças de chave)
      const groups = Array.from({ length: g }, () => []);
      for (let i = 0; i < teams.length; i += g) {
        const pot = rng.shuffle(teams.slice(i, i + g));
        pot.forEach((t, k) => groups[k].push(t));
      }
      return groups.filter((x) => x.length);
    },
    roundRobin(rng, ids, legs, gIdx) {
      const t = rng.shuffle(ids.slice());
      if (t.length % 2) t.push(null);
      const n = t.length, half = n / 2, rounds = [];
      const arr = t.slice();
      for (let r = 0; r < n - 1; r++) {
        const games = [];
        for (let i = 0; i < half; i++) {
          const a = arr[i], b = arr[n - 1 - i];
          if (a && b) games.push((r + i) % 2 === 0 ? { h: a, a: b, g: gIdx } : { h: b, a: a, g: gIdx });
        }
        rounds.push(games);
        arr.splice(1, 0, arr.pop());
      }
      if (legs === 1) return rounds;
      return rounds.concat(rounds.map((g) => g.map((m) => ({ h: m.a, a: m.h, g: m.g }))));
    },
    groupMatchdays(rng, groups, legs, maxMds) {
      const per = groups.map((gr, gi) => Comps.roundRobin(rng, gr, legs, gi));
      const n = Math.max.apply(null, per.map((x) => x.length));
      const mds = [];
      for (let k = 0; k < n; k++) mds.push([].concat(...per.map((x) => (x[k] || []).map((m) => Object.assign({ done: false }, m)))));
      if (maxMds && mds.length > maxMds) {
        // junta rodadas para caber nas datas disponíveis
        const out = Array.from({ length: maxMds }, () => []);
        mds.forEach((md, k) => out[Math.floor(k * maxMds / mds.length)].push(...md));
        return out;
      }
      return mds;
    },
    // fase de liga (modelo suíço): cada time enfrenta adversários diferentes, metade em casa
    swiss(rng, teams, rounds) {
      for (let attempt = 0; attempt < 60; attempt++) {
        const met = {}; teams.forEach((t) => { met[t] = new Set(); });
        const home = {}; teams.forEach((t) => { home[t] = 0; });
        const mds = []; let ok = true;
        for (let r = 0; r < rounds && ok; r++) {
          let pool = rng.shuffle(teams.slice()); const md = [];
          let tries = 0;
          while (pool.length > 1 && tries < 400) {
            const a = pool[0];
            const idx = pool.findIndex((b, i) => i > 0 && !met[a].has(b));
            if (idx < 0) { tries++; pool = rng.shuffle(pool.concat(md.splice(0, 1).flatMap((m) => [m.h, m.a]))); continue; }
            const b = pool[idx];
            pool.splice(idx, 1); pool.splice(0, 1);
            const h = home[a] <= home[b] ? a : b, aw = h === a ? b : a; home[h]++;
            md.push({ h, a: aw, done: false, g: 0 });
          }
          if (pool.length > 1) { ok = false; break; }
          md.forEach((m) => { met[m.h].add(m.a); met[m.a].add(m.h); });
          mds.push(md);
        }
        if (ok) return mds;
      }
      return Comps.roundRobin(rng, teams, 1, 0).slice(0, rounds).map((md) => md.map((m) => Object.assign({ done: false }, m)));
    },

    // classificação de um grupo / liga
    table(world, inst, si, gi) {
      const S = inst.stages[si]; if (!S || !S.groups) return [];
      const ids = S.groups[gi || 0];
      const rows = {};
      ids.forEach((id) => { rows[id] = { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; });
      for (const md of S.mds) for (const m of md) {
        if (!m.done || !rows[m.h] || !rows[m.a]) continue;
        const h = rows[m.h], a = rows[m.a];
        h.p++; a.p++; h.gf += m.hg; h.ga += m.ag; a.gf += m.ag; a.ga += m.hg;
        if (m.hg > m.ag) { h.w++; a.l++; h.pts += 3; } else if (m.hg < m.ag) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
      }
      return Object.values(rows).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || Comps.power(world, y.id) - Comps.power(world, x.id));
    },
    power(world, id) {
      if (isNat(id)) return Comps.nationPower(world, id.slice(4));
      const c = world.clubs[id]; return c ? c.rep : 0;
    },

    // quem avança da fase anterior para a fase si
    stageInputs(world, rng, inst, si) {
      const def = Comps.def(world, inst.id);
      const st = def.stages[si];
      const prevDef = def.stages[si - 1];
      const from = st.from || [{ stage: si - 1, auto: true }];
      let out = [];
      for (const f of from) {
        const S = inst.stages[f.stage]; const sd = def.stages[f.stage];
        if (!S) continue;
        if (f.winners || (f.auto && sd.type === 'ko')) out = out.concat(Comps.koSurvivors(S));
        else if (f.ranks) out = out.concat(Comps.table(world, inst, f.stage, 0).slice(f.ranks[0] - 1, f.ranks[1]).map((r) => r.id));
        else if (sd.type === 'swiss' || sd.type === 'league') out = out.concat(Comps.table(world, inst, f.stage, 0).slice(0, st.teams || 8).map((r) => r.id));
        else if (sd.type === 'groups') {
          const tabs = S.groups.map((_, gi) => Comps.table(world, inst, f.stage, gi));
          const firsts = tabs.map((t) => t[0] && t[0].id).filter(Boolean);
          const seconds = tabs.map((t) => t[1] && t[1].id).filter(Boolean);
          const others = [];
          for (let k = 2; k < (prevDef.adv || 2); k++) tabs.forEach((t) => t[k] && others.push(t[k].id));
          let thirds = [];
          if (sd.bestThirds) thirds = tabs.map((t) => t[2]).filter(Boolean).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf).slice(0, sd.bestThirds).map((r) => r.id);
          // cabeças de chave = vencedores (e melhores segundos se precisar); resto do outro lado
          const all = firsts.concat(seconds, others, thirds);
          const half = all.length / 2;
          out = out.concat(all.slice(0, half), all.slice(half));
        }
      }
      return out;
    },
    koSurvivors(S) {
      const r = S.rounds[S.rounds.length - 1];
      if (!r) return [];
      const w = r.ties.map((t) => t.winner).filter(Boolean);
      return (r.byes || []).concat(w);
    },

    // jogos de uma data do calendário (monta a fase se ainda não existir)
    matches(world, rng, inst, si, md) {
      if (!inst.stages[si]) {
        if (si > 0 && !Comps.stageDone(inst, si - 1)) return [];
        Comps.buildStage(world, rng, inst, si);
      }
      const S = inst.stages[si];
      if (S.type !== 'ko') return S.mds[md] || [];
      const map = S.mdMap[md]; if (!map) return [];
      if (!S.rounds[map.r]) {
        const prev = S.rounds[map.r - 1];
        if (!prev || !prev.ties.every((t) => t.winner)) return [];
        Comps.koRound(world, rng, inst, S, Comps.def(world, inst.id).stages[si], map.r, (prev.byes || []).concat(prev.ties.map((t) => t.winner)));
      }
      return S.rounds[map.r].ties.map((t) => t.legs[map.leg]).filter(Boolean);
    },
    stageDone(inst, si) {
      const S = inst.stages[si]; if (!S) return false;
      if (S.type !== 'ko') return S.mds.every((md) => md.every((m) => m.done));
      return S.rounds.length === S.legs.length && S.rounds[S.rounds.length - 1].ties.every((t) => t.winner);
    },

    // resolve confrontos depois de cada data; decide campeão
    settle(world, rng, inst) {
      for (const S of inst.stages) {
        if (!S || S.type !== 'ko') continue;
        for (const R of S.rounds) for (const t of R.ties) {
          if (t.winner || !t.legs.every((m) => m.done)) continue;
          let ga = 0, gb = 0;
          for (const m of t.legs) { if (m.h === t.a) { ga += m.hg; gb += m.ag; } else { ga += m.ag; gb += m.hg; } }
          const last = t.legs[t.legs.length - 1];
          if (ga !== gb) t.winner = ga > gb ? t.a : t.b;
          else {
            if (last.pen == null) {
              const pa = Comps.power(world, t.a), pb = Comps.power(world, t.b);
              const pA = U.clamp(0.5 + (pa - pb) * 0.006, 0.35, 0.65);
              last.pen = rng() < (last.h === t.a ? pA : 1 - pA) ? 0 : 1;
              last.penSim = true;
            }
            t.winner = last.pen === 0 ? last.h : last.a;
          }
          t.agg = [ga, gb];
        }
      }
      const def = Comps.def(world, inst.id);
      const lastSi = def.stages.length - 1;
      if (!inst.winner && def.stages[lastSi].type === 'ko' && Comps.stageDone(inst, lastSi)) {
        const S = inst.stages[lastSi];
        const fin = S.rounds[S.rounds.length - 1].ties[0];
        inst.winner = fin.winner; inst.runnerUp = fin.winner === fin.a ? fin.b : fin.a;
        return true;
      }
      // eliminatórias: guarda classificados ao fim da fase
      if (def.stages[0].type === 'qual' && !inst.done && Comps.stageDone(inst, 0)) {
        inst.done = true;
        const S = inst.stages[0];
        const q = [];
        for (const c in S.qslots) {
          const { slots, groups } = S.qslots[c];
          const tabs = groups.map((gi) => Comps.table(world, inst, 0, gi));
          for (let k = 0; q.filter((x) => FC.NATION_CONF[x] === c).length < slots && k < 8; k++) {
            const rowK = tabs.map((t) => t[k]).filter(Boolean).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga));
            for (const r of rowK) { if (q.filter((x) => FC.NATION_CONF[x] === c).length >= slots) break; q.push(r.id.slice(4)); }
          }
        }
        world.qualified = world.qualified || {};
        world.qualified[inst.id] = q;
        return true;
      }
      return false;
    },

    // estado atual para mostrar na tela
    status(world, inst) {
      if (inst.winner) return 'Campeão: ' + Comps.teamName(world, inst.winner);
      for (let si = inst.stages.length - 1; si >= 0; si--) {
        const S = inst.stages[si]; if (!S) continue;
        if (S.type === 'ko') { const r = S.rounds[S.rounds.length - 1]; return r ? r.name : ''; }
        return S.name;
      }
      return '';
    },
    teamName(world, id) {
      if (isNat(id)) return FC.NATIONS[id.slice(4)] ? FC.NATIONS[id.slice(4)][0] : id;
      return world.clubs[id] ? world.clubs[id].name : id;
    },
    // em que fase / rodada a data do calendário cai (para rótulos)
    label(world, inst, si, md) {
      const def = Comps.def(world, inst.id); const st = def.stages[si];
      const S = inst.stages[si];
      if (st.type === 'ko') {
        const n = si === 0 ? inst.teams.length : st.teams || 2;
        const legs = S ? S.legs : Comps.koLegs(st, Comps.koRounds(n, st));
        let k = md, r = 0; while (r < legs.length && k >= legs[r]) { k -= legs[r]; r++; }
        let P = 1; while (P < n) P *= 2; P = P / Math.pow(2, r);
        const nm = S && S.rounds[r] ? S.rounds[r].name : Comps.roundName(P, st, r === legs.length - 1 && (st.until || 1) === 1, st.name);
        return nm + (legs[r] === 2 ? (k === 0 ? ' (ida)' : ' (volta)') : '');
      }
      return (st.name || 'Rodada') + ' — rodada ' + (md + 1);
    }
  };

  FC.Comps = Comps;
})(window.FC = window.FC || {});
