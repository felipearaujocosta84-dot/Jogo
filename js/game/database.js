/* FOOTBALL CAREER 3D - geração e consulta do mundo (clubes, jogadores, seleções) */
(function (FC) {
  'use strict';
  const U = FC.U;
  const ATTRS = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
  FC.ATTR_NAMES = { pac: 'Velocidade', sho: 'Finalização', pas: 'Passe', dri: 'Drible', def: 'Defesa', phy: 'Físico', gk: 'Goleiro' };

  const W = {
    GK: { gk: 0.85, phy: 0.1, pas: 0.05 },
    CB: { def: 0.45, phy: 0.25, pac: 0.1, pas: 0.1, dri: 0.05, sho: 0.05 },
    LB: { def: 0.35, pac: 0.25, pas: 0.15, phy: 0.1, dri: 0.1, sho: 0.05 },
    RB: { def: 0.35, pac: 0.25, pas: 0.15, phy: 0.1, dri: 0.1, sho: 0.05 },
    DM: { def: 0.35, pas: 0.25, phy: 0.2, dri: 0.1, pac: 0.05, sho: 0.05 },
    CM: { pas: 0.35, dri: 0.2, def: 0.15, phy: 0.1, sho: 0.1, pac: 0.1 },
    AM: { pas: 0.3, dri: 0.3, sho: 0.25, pac: 0.1, phy: 0.05 },
    LM: { pac: 0.25, pas: 0.25, dri: 0.25, sho: 0.1, def: 0.05, phy: 0.1 },
    RM: { pac: 0.25, pas: 0.25, dri: 0.25, sho: 0.1, def: 0.05, phy: 0.1 },
    LW: { pac: 0.3, dri: 0.3, sho: 0.2, pas: 0.15, phy: 0.05 },
    RW: { pac: 0.3, dri: 0.3, sho: 0.2, pas: 0.15, phy: 0.05 },
    ST: { sho: 0.4, pac: 0.2, dri: 0.15, phy: 0.15, pas: 0.1 }
  };
  FC.ATTR_WEIGHTS = W;

  function calcOvr(pos, a) {
    const w = W[pos] || W.CM; let s = 0;
    for (const k in w) s += (a[k] || 40) * w[k];
    return Math.round(U.clamp(s, 30, 99));
  }

  function genAttrs(rng, pos, target) {
    const a = {};
    const w = W[pos];
    for (const k of ATTRS) {
      const imp = w[k] || 0;
      a[k] = target + (imp >= 0.25 ? 4 : imp >= 0.15 ? 1 : imp > 0 ? -6 : -16) + rng.gauss() * 5;
    }
    a.gk = pos === 'GK' ? target + 3 + rng.gauss() * 2 : 12 + rng() * 10;
    if (pos === 'GK') { a.sho = 25 + rng() * 20; a.dri = 30 + rng() * 20; a.def = 25 + rng() * 15; }
    for (let it = 0; it < 4; it++) {
      const diff = target - calcOvr(pos, a);
      if (Math.abs(diff) < 0.5) break;
      for (const k in w) a[k] += diff;
    }
    for (const k in a) a[k] = Math.round(U.clamp(a[k], 15, 99));
    return a;
  }

  function marketValue(p) {
    let v = Math.exp((p.ovr - 50) / 5.2) * 60000;
    const age = p.age;
    let f = age <= 21 ? 1.25 + Math.max(0, p.pot - p.ovr) * 0.03 : age <= 27 ? 1 : age <= 30 ? 0.8 : age <= 33 ? 0.5 : 0.25;
    v *= f;
    const r = v > 1e6 ? 1e5 : 1e4;
    return Math.max(10000, Math.round(v / r) * r);
  }
  function fairWage(p, wealth) {
    const base = Math.exp((p.ovr - 50) / 6.3) * 260 * (0.6 + (wealth || 0.5) * 0.8);
    return Math.max(500, Math.round(base / 100) * 100);
  }

  const SQUAD = ['GK', 'GK', 'GK', 'CB', 'CB', 'CB', 'CB', 'LB', 'LB', 'RB', 'RB', 'DM', 'DM', 'CM', 'CM', 'CM', 'AM', 'LM', 'RM', 'LW', 'RW', 'ST', 'ST'];
  const NAT_KEYS = () => Object.keys(FC.NATIONS);

  const DB = {
    ATTRS, calcOvr, genAttrs, marketValue, fairWage,

    newPlayer(world, rng, opts) {
      const pos = opts.pos;
      const age = opts.age;
      const ovr = Math.round(U.clamp(opts.ovr, 35, 94));
      const nat = opts.nat;
      const attrs = genAttrs(rng, pos, ovr);
      const p = {
        id: world.nextId++, name: opts.name || FC.randomName(rng, nat), nat, age, pos,
        attrs, ovr: calcOvr(pos, attrs), pot: 0, clubId: opts.clubId || null,
        look: opts.look || FC.randomLook(rng, nat), num: 0,
        wage: 0, contract: world.year + rng.int(1, 4), value: 0,
        injury: 0, susp: 0, yel: 0, form: 0, fit: 100,
        s: DB.emptySeason(), car: { apps: 0, goals: 0, assists: 0, trophies: 0 }, intl: { caps: 0, goals: 0 }
      };
      const growth = Math.max(0, 27 - age);
      p.pot = Math.round(U.clamp(p.ovr + growth * rng.range(0.4, 2.1) + rng() * 3, p.ovr, 95));
      if (opts.pot) p.pot = Math.max(p.ovr, opts.pot);
      p.value = marketValue(p);
      p.wage = fairWage(p, opts.wealth);
      world.players[p.id] = p;
      return p;
    },

    emptySeason() { return { apps: 0, goals: 0, assists: 0, rsum: 0, yel: 0, red: 0, cs: 0, motm: 0 }; },

    createWorld(seed, year) {
      const rng = FC.makeRng(seed);
      const world = { seed, year: year || 2026, nextId: 1, players: {}, clubs: {}, leagues: {}, news: [], champions: {} };
      for (const lg of FC.LEAGUES) {
        const L = { id: lg.id, name: lg.name, country: lg.country, tier: lg.tier, strength: lg.strength, wealth: lg.wealth, clubIds: [], noLeague: !!lg.noLeague,
          down: lg.down || 0, lower: lg.lower || null, up: lg.up || 0, upper: lg.upper || null };
        world.leagues[lg.id] = L;
        const n = lg.clubs.length;
        lg.clubs.forEach((c, i) => {
          const q = n > 1 ? 1 - i / (n - 1) : 1;
          const avg = 40 + 44 * lg.strength * (0.8 + 0.2 * q) + rng.gauss() * 0.8;
          const id = lg.id + '_' + i;
          const club = {
            id, name: c[0], short: c[1], c1: c[2], c2: c[3], nat: c[4] || lg.country, leagueId: lg.id,
            rep: Math.round(U.clamp(30 + 65 * lg.strength * (0.75 + 0.25 * q) + rng.gauss() * 2, 20, 99)),
            playerIds: [], formation: rng.pick(['4-4-2', '4-3-3', '4-2-3-1', '4-3-3', '4-2-3-1', '4-1-4-1', '3-5-2']),
            tactics: { mentality: 1, marking: 0, pressing: 1 },
            stadium: 'Estádio ' + c[0].replace(/^(Esporte Clube|Clube Atlético|Sport Club|Associação|Grêmio|União|Real|Atlético|Ferroviário|AC|US|FC|SV|SC|VfB|TSV|AS|RC|CD|UD|SD|VV|Sporting|Olympique|Stade|Racing|Deportivo|Desportivo de|Académico de|União de|Vitória de|Atlético de|Virtus|Eintracht|Fortuna|Union|Rapid|Victoria|SS|Club|Operário|Clube Náutico|América de|Independente|Sociedade Esportiva)\s+/, '').replace(/\s+(Futebol Clube|FC|United|City|Rovers|Athletic|Town|Albion|County|Wanderers|Borough|CF|Calcio|SC|Club)$/, ''),
            trophies: [], budget: 0, wageBudget: 0
          };
          const wealth = lg.wealth * (0.5 + 0.5 * q);
          club.budget = Math.round(Math.pow(club.rep / 100, 3) * 160e6 * (0.3 + lg.wealth) / 1e5) * 1e5;
          world.clubs[id] = club;
          L.clubIds.push(id);
          // elenco
          const starsBonus = q > 0.85 ? 2 : 0;
          SQUAD.forEach((pos, k) => {
            const firstChoice = k === 0 || (k >= 3 && k <= 4) || k === 7 || k === 9 || k === 11 || k === 13 || k === 14 || k >= 16 && k <= 21;
            const age = U.clamp(Math.round(26 + rng.gauss() * 4.2), 17, 36);
            const ageAdj = age < 21 ? -(21 - age) * 1.6 : age > 32 ? -(age - 32) * 1.2 : 0;
            let ovr = avg + (firstChoice ? 1.5 : -3.5) + rng.gauss() * 3 + ageAdj + (rng() < 0.06 ? 5 + starsBonus : 0);
            if (pos === 'GK' && k > 0) ovr -= 4;
            let nat;
            const localShare = lg.country === 'BRA' ? 0.86 : lg.country === 'KSA' ? 0.62 : lg.country === 'USA' ? 0.58 : lg.noLeague ? 0.9 : 0.6;
            const home = c[4] || lg.country;
            nat = rng() < localShare ? home : rng.pick(NAT_KEYS());
            const p = DB.newPlayer(world, rng, { pos, age, ovr, nat, clubId: id, wealth });
            club.playerIds.push(p.id);
          });
          DB.assignNumbers(world, club);
          club.wageBudget = Math.round(DB.wageBill(world, club) * 1.12 / 1000) * 1000;
        });
      }
      DB.ensureNationalPools(world, rng);
      return world;
    },

    ensureNationalPools(world, rng) {
      const need = { GK: 3, DF: 8, MF: 7, FW: 5 };
      const all = Object.values(world.players);
      for (const nat of Object.keys(FC.NATIONS)) {
        for (const grp of Object.keys(need)) {
          let have = all.filter((p) => p.nat === nat && FC.POS_GROUP[p.pos] === grp).length;
          if (have >= need[grp] + 1) continue;
          const pool = rng.shuffle(all.filter((p) => FC.POS_GROUP[p.pos] === grp && p.nat !== nat && world.clubs[p.clubId] && world.clubs[p.clubId].nat !== p.nat));
          for (const p of pool) {
            if (have >= need[grp] + 2) break;
            p.nat = nat; p.name = FC.randomName(rng, nat); p.look = FC.randomLook(rng, nat); have++;
          }
        }
      }
    },

    assignNumbers(world, club) {
      const used = new Set();
      const pref = { GK: [1, 12, 23], CB: [3, 4, 2, 5, 15], LB: [6, 16], RB: [2, 13], DM: [5, 8, 15], CM: [8, 10, 14, 18], AM: [10, 20], LM: [11, 17], RM: [7, 19], LW: [11, 17], RW: [7, 19], ST: [9, 19, 21, 22] };
      for (const id of club.playerIds) {
        const p = world.players[id]; if (!p) continue;
        if (p.num && !used.has(p.num)) { used.add(p.num); continue; }
        let n = (pref[p.pos] || []).find((x) => !used.has(x));
        if (!n) { n = 24; while (used.has(n)) n++; }
        p.num = n; used.add(n);
      }
    },

    wageBill(world, club) { return club.playerIds.reduce((s, id) => s + (world.players[id] ? world.players[id].wage : 0), 0); },

    squad(world, clubOrId) {
      const club = typeof clubOrId === 'string' ? world.clubs[clubOrId] || DB.nationClub(world, clubOrId.replace('NAT_', '')) : clubOrId;
      return club.playerIds.map((id) => world.players[id]).filter(Boolean);
    },

    available(p) { return p && p.injury <= 0 && p.susp <= 0; },

    // Seleciona os 11 titulares e reservas automaticamente
    autoLineup(world, club, formation) {
      formation = formation || club.formation || '4-4-2';
      const slots = FC.FORMATIONS[formation] || FC.FORMATIONS['4-4-2'];
      const players = DB.squad(world, club).filter(DB.available);
      const used = new Set();
      const xi = new Array(slots.length).fill(null);
      const order = slots.map((s, i) => i).sort((a, b) => (slots[a][0] === 'GK' ? -1 : 0) - (slots[b][0] === 'GK' ? -1 : 0));
      // escolha gulosa: primeiro encaixes perfeitos, depois melhores adaptações
      for (const pass of [0, 1]) {
        for (const i of order) {
          if (xi[i]) continue;
          const role = slots[i][0];
          let best = null, bestScore = -1e9;
          for (const p of players) {
            if (used.has(p.id)) continue;
            const pen = FC.positionPenalty(role, p.pos);
            if (pass === 0 && pen > 2) continue;
            const sc = p.ovr - pen + (p.fit - 100) * 0.08 + p.form * 0.8;
            if (sc > bestScore) { bestScore = sc; best = p; }
          }
          if (best) { xi[i] = best.id; used.add(best.id); }
        }
      }
      const bench = players.filter((p) => !used.has(p.id)).sort((a, b) => b.ovr - a.ovr);
      const benchIds = [];
      const gkB = bench.find((p) => p.pos === 'GK');
      if (gkB) benchIds.push(gkB.id);
      for (const p of bench) { if (benchIds.length >= 9) break; if (!benchIds.includes(p.id)) benchIds.push(p.id); }
      return { formation, xi, bench: benchIds };
    },

    teamStrength(world, club, lineup) {
      lineup = lineup || DB.autoLineup(world, club);
      const slots = FC.FORMATIONS[lineup.formation];
      let s = 0, n = 0, att = 0, def = 0;
      lineup.xi.forEach((id, i) => {
        const p = world.players[id]; if (!p) { s += 30; n++; return; }
        const v = p.ovr - FC.positionPenalty(slots[i][0], p.pos) + p.form * 0.5 + (p.fit - 100) * 0.05;
        s += v; n++;
        const g = FC.POS_GROUP[slots[i][0]];
        if (g === 'FW' || g === 'MF') att += v; if (g === 'DF' || g === 'GK' || slots[i][0] === 'DM') def += v;
      });
      while (n < 11) { s += 25; n++; }
      return s / n;
    },

    // Seleção nacional: os melhores 23 jogadores da nacionalidade
    nationSquadIds(world, nat) {
      const all = Object.values(world.players).filter((p) => p.nat === nat && p.clubId && p.injury <= 0);
      const need = { GK: 3, DF: 8, MF: 7, FW: 5 };
      const ids = [];
      for (const g of Object.keys(need)) {
        all.filter((p) => FC.POS_GROUP[p.pos] === g).sort((a, b) => b.ovr - a.ovr).slice(0, need[g]).forEach((p) => ids.push(p.id));
      }
      return ids;
    },

    nationClub(world, nat) {
      const n = FC.NATIONS[nat];
      return { id: 'NAT_' + nat, name: n[0], short: nat, c1: n[2], c2: n[3], nat, isNation: true, rep: n[4],
        playerIds: DB.nationSquadIds(world, nat), formation: '4-3-3', tactics: { mentality: 1, marking: 0, pressing: 1 }, stadium: 'Estádio Nacional' };
    },

    club(world, id) {
      if (!id) return null;
      if (id.indexOf('NAT_') === 0) return DB.nationClub(world, id.slice(4));
      return world.clubs[id];
    },

    // Evolução de fim de temporada (idade, crescimento, declínio)
    developPlayer(rng, p, mins) {
      p.age++;
      const youth = p.age <= 23, prime = p.age <= 29;
      let delta;
      if (youth) delta = Math.min(p.pot - p.ovr, rng.int(1, 5) + (mins > 0.5 ? 1 : 0));
      else if (prime) delta = p.ovr < p.pot ? rng.int(0, 2) : rng.int(-1, 1);
      else delta = -rng.int(1, p.age >= 33 ? 4 : 2);
      if (delta !== 0) {
        const keys = Object.keys(FC.ATTR_WEIGHTS[p.pos]);
        for (let i = 0; i < Math.abs(delta) * 2; i++) {
          const k = rng.pick(keys);
          p.attrs[k] = U.clamp(p.attrs[k] + Math.sign(delta), 15, 99);
        }
        if (p.age >= 30) p.attrs.pac = U.clamp(p.attrs.pac - rng.int(0, 2), 15, 99);
        p.ovr = calcOvr(p.pos, p.attrs);
      }
      p.value = marketValue(p);
    }
  };

  FC.DB = DB;
})(window.FC = window.FC || {});
