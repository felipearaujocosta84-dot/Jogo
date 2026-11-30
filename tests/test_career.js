// Teste automático: carreiras de jogador e treinador no mundo real (OpenFootball) e no mundo fictício,
// catálogo de competições, calendário, classificação, acesso/rebaixamento, salvamento e migração de saves antigos
const { FC, store } = require('./node_env');
const assert = (c, m) => { if (!c) { throw new Error('FALHOU: ' + m); } };
let t0 = Date.now();

function playSeason(mode) {
  const C = FC.Career;
  let guard = 0, userGames = 0;
  while (guard++ < 400) {
    const slot = C.slot();
    if (slot.t === 'END') break;
    const info = C.prepareMatch();
    if (info) {
      if (mode === 'player') { assert(info.status, 'status do jogador'); global.ST = global.ST || {}; ST[info.status.code] = (ST[info.status.code] || 0) + 1; }
      C.simulateUserMatch(info); userGames++;
    } else C.advanceNoMatch();
    if (C.save.user.seasonEndPhase) C.clearSeasonEndPhase();
  }
  return userGames;
}

// ---------- Banco mundial ----------
const R = FC.WORLD_REAL;
// v7.0: banco do futebol FEMININO (8 ligas nacionais + 2 grupos de clubes convidados para as copas continentais)
assert(R && R.women && R.leagues.length >= 10, 'banco feminino com 10 ligas: ' + (R && R.leagues.length));
assert(Object.keys(R.clubs).length >= 140, 'clubes reais: ' + Object.keys(R.clubs).length);
for (const id in R.clubs) { const c = R.clubs[id]; assert(c.name && c.country && c.league && c.abbr, 'campos do clube ' + id); }
const seen = new Set();
for (const L of R.leagues) for (const id of L.clubs) { assert(!seen.has(id), 'clube em duas ligas: ' + id); seen.add(id); }
for (const n of ['ENG1W', 'ESP1W', 'GER1W', 'ITA1W', 'FRA1W', 'BRA1W', 'MEX1W', 'USA1W']) assert(R.leagues.find((l) => l.id === n), 'liga ' + n);
const names = Object.values(R.clubs).map((c) => c.name);
for (const n of ['Arsenal Women', 'FC Barcelona Femení', 'FC Bayern München Frauen', 'OL Lyonnes', 'SC Corinthians Paulista', 'Gotham FC', 'Juventus Women']) assert(names.indexOf(n) >= 0, 'clube real ' + n);
console.log('banco:', R.leagues.length, 'ligas,', Object.keys(R.clubs).length, 'clubes,', Object.keys(R.nations).length, 'seleções');

// ---------- Carreira de jogador (mundo real) ----------
let world = FC.DB.createWorld(1234, 2026, { mode: 'real' });
assert(Object.keys(world.players).length === 0, 'mundo leve sem elencos carregados');
const save = FC.Career.newPlayerCareer({ name: 'Teste Silva', age: 18, nat: 'BRA', pos: 'ST', look: FC.Appearance.defaults(), clubId: 'wbr-corinthians', seed: 1234, worldMode: 'real' });
console.log('carreira real criada:', Object.keys(save.world.players).length, 'jogadores carregados', (Date.now() - t0) + 'ms');
assert(Object.keys(save.world.players).length < 2000, 'não carrega milhares de jogadores');
const comps = Object.keys(save.world.season.comps);
for (const c of ['ucl', 'uel', 'lib', 'ccc', 'cup-BRA', 'cup-ENG', 'unl', 'wc']) assert(comps.indexOf(c) >= 0, 'competição ' + c);
const lgBefore = JSON.stringify(Object.fromEntries(Object.values(save.world.leagues).map((l) => [l.id, l.clubIds.length])));
const champs = {};
for (let s = 0; s < 3; s++) {
  t0 = Date.now();
  const g = playSeason('player');
  assert(FC.Career.slot().t === 'END', 'chegou ao fim');
  const W = save.world;
  for (const cid in W.season.comps) {
    const inst = W.season.comps[cid];
    assert(inst.winner || inst.done, 'competição terminou: ' + cid);
    if (inst.winner) champs[cid] = (champs[cid] || 0) + 1;
  }
  const out = FC.Career.endSeason();
  assert(out.summary.promoted.length === out.summary.relegated.length, 'acesso/rebaixamento ' + out.summary.promoted.length);   // ligas femininas sem 2ª divisão simulada
  while (save.user.points > 0) { if (FC.Career.upgradeAttr('sho')) break; }
  const p = FC.Career.userPlayer();
  console.log(`temporada ${out.year}: jogos=${g} pos=${out.pos} ovr=${p.ovr} gols=${save.user.history.slice(-1)[0].goals} ofertas=${save.user.offers.length} competições=${Object.keys(W.season.comps).length} jogadores=${Object.keys(W.players).length} (${Date.now() - t0}ms)`);
  if (save.user.offers.length && s === 0) console.log('  ->', FC.Career.respondOffer(0, true));
  FC.Career.clearSeasonEndPhase();
}
const lgAfter = JSON.stringify(Object.fromEntries(Object.values(save.world.leagues).map((l) => [l.id, l.clubIds.length])));
assert(lgBefore === lgAfter, 'tamanho das ligas preservado');
for (const c of ['ucl', 'lib', 'wc', 'euro', 'copa', 'cwc', 'sup-BRA', 'icup']) assert(champs[c], 'teve campeão: ' + c);
console.log('campeões registrados:', Object.keys(save.world.champions).length, '| UCL:', FC.Comps.teamName(save.world, save.world.champions.ucl[0].id));
for (const c of Object.values(save.world.clubs)) if (c.full) assert(c.playerIds.length >= 20, 'elenco mínimo ' + c.name + ' ' + c.playerIds.length);
const ok = FC.Career.persist();
const sz = store['fc3d.career.v1'].length;
console.log('status:', JSON.stringify(global.ST));
console.log('save ok:', ok, 'tamanho:', (sz / 1024).toFixed(0) + ' KB');
assert(sz < 1600 * 1024, 'save abaixo de 1,6 MB');
const loaded = FC.Storage.loadCareer();
assert(loaded.user.pid === save.user.pid && Object.keys(loaded.world.players).length === Object.keys(save.world.players).length, 'load roundtrip');
assert(JSON.stringify(loaded.world.season) === JSON.stringify(save.world.season), 'calendário/competições idênticos após carregar');
assert(JSON.stringify(loaded.world.champions) === JSON.stringify(save.world.champions), 'histórico de campeões');
for (const id of ['wbr-corinthians', 'wen-arsenal']) { const a = loaded.world.clubs[id], b = save.world.clubs[id]; for (const k of ['name', 'city', 'stadium', 'c1', 'c2', 'rep', 'leagueId']) assert(a[k] === b[k], 'clube ' + id + ' campo ' + k); assert(JSON.stringify(a.kits) === JSON.stringify(b.kits), 'uniformes'); }
{ const a = loaded.world.players[save.user.pid], b = save.world.players[save.user.pid];
  for (const k of ['name', 'ovr', 'pot', 'clubId', 'age', 'contract', 'wage']) assert(a[k] === b[k], 'campo ' + k);
  assert(JSON.stringify(a.attrs) === JSON.stringify(b.attrs) && JSON.stringify(a.look) === JSON.stringify(b.look), 'attrs/look'); }

// ---------- Carreira de treinador (mundo real, Inglaterra) ----------
const ms = FC.Career.newManagerCareer({ name: 'Mister Teste', nat: 'POR', clubId: 'wen-everton', seed: 99, worldMode: 'real' });
console.log('objetivo:', ms.user.objective.text, '| elenco', FC.Career.userClub().playerIds.length);
const target = FC.Career.marketSearch({ pos: 'ST', maxValue: FC.Career.userClub().budget }).slice(-1)[0];
if (target) console.log('compra:', FC.Career.makeBid(target.id, target.value * 1.3).msg);
for (let s = 0; s < 2; s++) {
  const g = playSeason('manager');
  const out = FC.Career.endSeason();
  console.log(`treinador ${out.year}: jogos=${g} pos=${out.pos} conf=${ms.user.confidence} rep=${ms.user.rep} ${out.lines.join(' | ')}`);
  if (ms.user.jobOffers.length) { FC.Career.acceptJob(ms.user.jobOffers[0]); console.log('  novo clube:', FC.Career.userClub().name, '(', FC.Career.userClub().playerIds.length, 'jogadores )'); }
}

// ---------- Mundo fictício clássico (continua disponível) ----------
const fs = FC.Career.newPlayerCareer({ name: 'Ficticio', age: 19, nat: 'ARG', pos: 'CM', look: FC.Appearance.defaults(), clubId: 'BRA1_12', seed: 7, worldMode: 'fictional' });
assert(fs.world.mode === 'fictional' && fs.world.clubs.BRA1_12, 'mundo fictício');
for (const nat of FC.CORE_NATIONS) assert(FC.DB.nationSquadIds(fs.world, nat).length === 23, 'seleção completa ' + nat);
const gF = playSeason('player');
const outF = FC.Career.endSeason();
console.log('fictício: jogos', gF, 'pos', outF.pos, 'competições', Object.keys(fs.world.season.comps).length);

// ---------- Save antigo (antes do banco mundial) continua funcionando ----------
{
  const old = FC.Career.newPlayerCareer({ name: 'Antigo', age: 20, nat: 'BRA', pos: 'ST', look: FC.Appearance.defaults(), clubId: 'BRA1_3', seed: 11, worldMode: 'fictional' });
  const S = old.world.season;
  // simula o formato antigo: copas em "cups" e slots C/CWC/WC
  old.world.season = { year: S.year, idx: 2, slots: [{ t: 'L', i: 0 }, { t: 'L', i: 1 }, { t: 'C', r: 0 }].concat(S.slots.filter((x) => x.t === 'L').slice(2)).concat([{ t: 'CWC', r: 0 }, { t: 'END' }]), leagues: S.leagues, cups: {}, userLeague: S.userLeague, log: [], R: S.R };
  delete old.world.v; old.v = 1;
  const str = FC.Storage.serialize(old);
  const back = FC.Storage.deserialize(str);
  FC.Career.use(back);
  assert(back.world.season.v === 3 && back.world.season.slots[0].t === 'L', 'save antigo migrado');
  const g = playSeason('player');
  FC.Career.endSeason();
  assert(back.world.season.v === 3 && Object.keys(back.world.season.comps).length > 5, 'nova temporada com competições após migração');
  console.log('save antigo migrado: jogos restantes', g, '| competições na temporada seguinte', Object.keys(back.world.season.comps).length);
}
console.log('OK - todos os testes de carreira passaram');
