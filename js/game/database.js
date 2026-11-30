/* FOOTBALL CAREER 3D - geração e consulta do mundo (clubes, jogadores, seleções) */
(function (FC) {
  'use strict';
  const U = FC.U;
  const ATTRS = ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
  FC.ATTR_NAMES = { pac: 'Velocidade', sho: 'Finalização', pas: 'Passe', dri: 'Drible', def: 'Defesa', phy: 'Físico', gk: 'Goleira' };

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
  const NAT_KEYS = () => FC.CORE_NATIONS || Object.keys(FC.NATIONS);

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

    // mode: 'real' (clubes reais do banco OpenFootball) ou 'fictional' (mundo clássico fictício)
    // focus: países cujos clubes já nascem com elenco completo (os outros carregam sob demanda)
    createWorld(seed, year, opts) {
      opts = opts || {};
      const mode = opts.mode || (FC.WORLD_REAL ? 'real' : 'fictional');
      if (mode === 'real' && FC.WORLD_REAL) return DB.createRealWorld(seed, year, opts);
      const rng = FC.makeRng(seed);
      const world = { seed, year: year || 2026, v: 3, mode: 'fictional', nextId: 1, players: {}, clubs: {}, leagues: {}, news: [], champions: {}, runnersUp: {} };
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
          club.str = Math.round(avg); club.full = true;
          club.kits = DB.makeKits(club.c1, club.c2, rng);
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
      DB.ensureNationalPools(world, rng, FC.CORE_NATIONS);
      return world;
    },

    createRealWorld(seed, year, opts) {
      const R = FC.WORLD_REAL;
      const rng = FC.makeRng(seed);
      const world = { seed, year: year || 2026, v: 3, mode: 'real', nextId: 1, players: {}, clubs: {}, leagues: {}, news: [], champions: {}, runnersUp: {}, lastTables: {},
        source: R.source, dataSeasons: {} };
      const focus = new Set(opts.focus || []);
      for (const lg of R.leagues) {
        const L = { id: lg.id, name: lg.name, country: lg.country, tier: lg.tier, strength: lg.strength, wealth: lg.wealth, clubIds: [], noLeague: !!lg.noLeague,
          down: lg.down || 0, lower: lg.lower || null, up: lg.up || 0, upper: lg.upper || null, code: lg.code };
        world.leagues[lg.id] = L;
        world.dataSeasons[lg.id] = lg.season;
        const base = ((R.lastTables[lg.id] || {}).order || []).filter((id) => lg.clubs.indexOf(id) >= 0);
        const order = base.concat(lg.clubs.filter((id) => base.indexOf(id) < 0));
        world.lastTables[lg.id] = order.slice();
        const n = order.length;
        order.forEach((cid, i) => {
          const d = R.clubs[cid];
          const q = n > 1 ? 1 - i / (n - 1) : 1;
          const avg = 40 + 44 * lg.strength * (0.8 + 0.2 * q) + rng.gauss() * 0.8;
          const cols = d.colors || DB.fallbackColors(d.name);
          const club = {
            id: cid, name: d.name, short: d.abbr, shortName: d.short, nat: d.country, leagueId: lg.id, city: d.city || '', founded: d.founded || 0,
            rep: Math.round(U.clamp(30 + 65 * lg.strength * (0.75 + 0.25 * q) + rng.gauss() * 2, 20, 99)),
            str: Math.round(avg), playerIds: [], formation: rng.pick(['4-4-2', '4-3-3', '4-2-3-1', '4-3-3', '4-2-3-1', '4-1-4-1', '3-5-2']),
            tactics: { mentality: 1, marking: 0, pressing: 1 },
            stadium: d.stadium || (d.city ? 'Estádio em ' + d.city : 'Estádio do clube'), stadiumKnown: !!d.stadium,
            c1: cols[0], c2: cols[1], officialColors: !!d.colors, trophies: [], budget: 0, wageBudget: 0
          };
          club.kits = DB.makeKits(club.c1, club.c2);
          club.budget = Math.round(Math.pow(club.rep / 100, 3) * 160e6 * (0.3 + lg.wealth) / 1e5) * 1e5;
          world.clubs[cid] = club;
          L.clubIds.push(cid);
        });
      }
      for (const id in world.clubs) if (focus.has(world.clubs[id].nat)) DB.ensureSquad(world, id);
      return world;
    },

    // cores neutras e estáveis para clubes sem cores registradas no banco (editáveis no jogo)
    fallbackColors(name) {
      let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
      const pal = ['#1d4fa0', '#c8102e', '#0f7a3c', '#111111', '#f2c200', '#6a1b9a', '#ff7a00', '#00838f', '#7f1d1d', '#0b2a5b', '#ffffff', '#5d4037'];
      const a = pal[h % pal.length]; let b = pal[(h >>> 4) % pal.length];
      if (b === a) b = a === '#ffffff' ? '#111111' : '#ffffff';
      return [a, b];
    },

    // uniformes titular, reserva e alternativo (só cores; nenhum desenho oficial é copiado)
    makeKits(c1, c2, rng) {
      const light = (hex) => { const c = U.hexToRgb(hex); return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 0.6; };
      const home = { shirt: c1, shorts: U.colorDistance(c1, c2) > 0.25 ? c2 : (light(c1) ? '#111111' : '#ffffff'), socks: c1 };
      const away = light(c1) ? { shirt: c2 && !light(c2) ? c2 : '#1b1b1b', shorts: c1, socks: c2 && !light(c2) ? c2 : '#1b1b1b' } : { shirt: '#ffffff', shorts: c1, socks: '#ffffff' };
      const thirds = ['#2b2b2b', '#e9e4d4', '#0e6655', '#5b2c83', '#f2a900', '#103a6b'].filter((x) => U.colorDistance(x, home.shirt) > 0.35 && U.colorDistance(x, away.shirt) > 0.35);
      let hh = 0; const key = String(c1) + String(c2); for (let i = 0; i < key.length; i++) hh = (hh * 31 + key.charCodeAt(i)) >>> 0;
      const t = thirds.length ? thirds[rng ? rng.int(0, thirds.length - 1) : hh % thirds.length] : '#808080';
      return { home, away, third: { shirt: t, shorts: light(t) ? '#202020' : '#f2f2f2', socks: t } };
    },
    kitsOf(club) {
      if (!club) return null;
      if (club.customKits) return club.customKits;
      if (!club.kits) club.kits = DB.makeKits(club.c1, club.c2);
      return club.kits;
    },

    // carrega o elenco de um clube na primeira vez que ele é necessário (gera jogadores fictícios para clubes reais)
    ensureSquad(world, clubOrId) {
      const club = typeof clubOrId === 'string' ? world.clubs[clubOrId] : clubOrId;
      if (!club || club.isNation) return club;
      if (club.full || club.playerIds.length >= 16) { club.full = true; return club; }
      let h = world.seed >>> 0; for (let i = 0; i < club.id.length; i++) h = (Math.imul(h, 31) + club.id.charCodeAt(i)) >>> 0;
      const rng = FC.makeRng((h ^ (world.year * 2654435761)) >>> 0);
      const L = world.leagues[club.leagueId] || { wealth: 0.3, strength: 0.6 };
      const avg = club.str || 60;
      const conf = FC.NATION_CONF[club.nat];
      const localShare = { BRA: 0.88, ARG: 0.85, COL: 0.85, MEX: 0.7, JPN: 0.85, CHN: 0.8, EGY: 0.9, MAR: 0.88, ALG: 0.9, AUS: 0.8, USA: 0.55, ENG: 0.42, ESP: 0.6, ITA: 0.48, GER: 0.5, FRA: 0.55 }[club.nat] || (conf === 'UEFA' ? 0.6 : 0.75);
      const foreign = Object.keys(FC.NATIONS).filter((n) => FC.NATIONS[n][4] >= 68);
      const home = FC.NATIONS[club.nat] ? club.nat : 'BRA';
      const qTop = (club.rep || 50) >= 80;
      SQUAD.forEach((pos, k) => {
        const firstChoice = k === 0 || (k >= 3 && k <= 4) || k === 7 || k === 9 || k === 11 || k === 13 || k === 14 || k >= 16 && k <= 21;
        const age = U.clamp(Math.round(26 + rng.gauss() * 4.2), 17, 36);
        const ageAdj = age < 21 ? -(21 - age) * 1.6 : age > 32 ? -(age - 32) * 1.2 : 0;
        let ovr = avg + (firstChoice ? 1.5 : -3.5) + rng.gauss() * 3 + ageAdj + (rng() < 0.06 ? 5 + (qTop ? 2 : 0) : 0);
        if (pos === 'GK' && k > 0) ovr -= 4;
        const nat = rng() < localShare ? home : rng.weighted(foreign, (n) => FC.NATIONS[n][4] - 60);
        const p = DB.newPlayer(world, rng, { pos, age, ovr, nat, clubId: club.id, wealth: L.wealth });
        club.playerIds.push(p.id);
      });
      DB.assignNumbers(world, club);
      club.wageBudget = Math.round(DB.wageBill(world, club) * 1.12 / 1000) * 1000;
      club.full = true;
      return club;
    },
    isLite(world, club) { if (!club) return true; return club.isNation ? club.playerIds.length < 14 : !(club.full || club.playerIds.length >= 14); },
    // força do time para simulação sem elenco carregado
    liteStrength(world, club) {
      if (club.isNation) return FC.Comps ? FC.Comps.nationPower(world, club.nat) - 6 : 70;
      return club.str || 55;
    },

    ensureNationalPools(world, rng, onlyNats) {
      const need = { GK: 3, DF: 8, MF: 7, FW: 5 };
      const all = Object.values(world.players);
      for (const nat of onlyNats || Object.keys(FC.NATIONS)) {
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
