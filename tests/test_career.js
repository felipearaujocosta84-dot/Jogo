// Teste automático: várias temporadas de carreira de jogador e treinador
const { FC, store } = require('./node_env');
const assert = (c, m) => { if (!c) { throw new Error('FALHOU: ' + m); } };
let t0 = Date.now();

function playSeason(mode) {
  const C = FC.Career;
  let guard = 0, userGames = 0;
  while (guard++ < 200) {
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

// ---------- Carreira de jogador ----------
let world = FC.DB.createWorld(1234, 2026);
const nPlayers = Object.keys(world.players).length;
console.log('mundo:', Object.keys(world.clubs).length, 'clubes', nPlayers, 'jogadores', (Date.now() - t0) + 'ms');
for (const nat of Object.keys(FC.NATIONS)) assert(FC.DB.nationSquadIds(world, nat).length === 23, 'seleção completa ' + nat + ' ' + FC.DB.nationSquadIds(world, nat).length);

const save = FC.Career.newPlayerCareer({ name: 'Teste Silva', age: 18, nat: 'BRA', pos: 'ST', look: { skin: 1, hairColor: 0, hair: 1, height: 1.8 }, clubId: 'BRA1_12' });
assert(FC.Career.userPlayer().ovr >= 50, 'ovr inicial');
const lgBefore = JSON.stringify(Object.fromEntries(Object.values(save.world.leagues).map((l) => [l.id, l.clubIds.length])));
for (let s = 0; s < 3; s++) {
  t0 = Date.now();
  const g = playSeason('player');
  const tbl = FC.Season.table(save.world, save.world.season.userLeague);
  const sc = FC.Season.leagueScorers(save.world, 'BRA1', 3);
  assert(FC.Career.slot().t === 'END', 'chegou ao fim');
  const statusCount = {};
  const out = FC.Career.endSeason();
  console.log('  promovidos:', out.summary.promoted.length, 'rebaixados:', out.summary.relegated.length);
  assert(out.summary.promoted.length === 7 && out.summary.relegated.length === 7, 'acesso/rebaixamento');
  // gasta pontos
  while (save.user.points > 0) { if (FC.Career.upgradeAttr('sho')) break; }
  const p = FC.Career.userPlayer();
  console.log(`temporada ${out.year}: jogos usuário=${g} pos=${out.pos} ovr=${p.ovr} gols=${save.user.history.slice(-1)[0].goals} ofertas=${save.user.offers.length} prêmios=${out.awards.join(',')} artilheiro BRA1=${sc[0] && sc[0].g} (${Date.now() - t0}ms)`);
  // aceita uma proposta às vezes
  if (save.user.offers.length && s === 0) console.log('  ->', FC.Career.respondOffer(0, true));
  FC.Career.clearSeasonEndPhase();
}
const lgAfter = JSON.stringify(Object.fromEntries(Object.values(save.world.leagues).map((l) => [l.id, l.clubIds.length])));
assert(lgBefore === lgAfter, 'tamanho das ligas preservado ' + lgBefore + ' vs ' + lgAfter);
for (const c of Object.values(save.world.clubs)) assert(c.playerIds.length >= 20, 'elenco mínimo ' + c.name + ' ' + c.playerIds.length);
// salvamento
const ok = FC.Career.persist();
const sz = store['fc3d.career.v1'].length;
console.log('status:', JSON.stringify(global.ST));
console.log('save ok:', ok, 'tamanho:', (sz / 1024).toFixed(0) + ' KB');
const loaded = FC.Storage.loadCareer();
assert(loaded.user.pid === save.user.pid && Object.keys(loaded.world.players).length === Object.keys(save.world.players).length, 'load roundtrip');
{ const a = loaded.world.players[save.user.pid], b = save.world.players[save.user.pid];
  for (const k of ['name', 'ovr', 'pot', 'clubId', 'age', 'contract', 'wage']) assert(a[k] === b[k], 'campo ' + k);
  assert(JSON.stringify(a.attrs) === JSON.stringify(b.attrs) && JSON.stringify(a.look) === JSON.stringify(b.look), 'attrs/look'); }

// ---------- Carreira de treinador ----------
const ms = FC.Career.newManagerCareer({ name: 'Mister Teste', nat: 'POR', clubId: 'ENG1_10' });
console.log('objetivo:', ms.user.objective.text);
// contratação
const target = FC.Career.marketSearch({ pos: 'ST', maxValue: FC.Career.userClub().budget }).slice(-1)[0];
if (target) console.log('compra:', FC.Career.makeBid(target.id, target.value * 1.3).msg);
for (let s = 0; s < 2; s++) {
  const g = playSeason('manager');
  const out = FC.Career.endSeason();
  console.log(`treinador ${out.year}: jogos=${g} pos=${out.pos} conf=${ms.user.confidence} rep=${ms.user.rep} ${out.lines.join(' | ')}`);
  if (ms.user.fired && ms.user.jobOffers.length) FC.Career.acceptJob(ms.user.jobOffers[0]);
}
console.log('OK - todos os testes de carreira passaram');
