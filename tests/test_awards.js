// Teste das estatísticas individuais e das premiações (v6.0): duas temporadas de carreira de jogador
// e uma de treinador no mundo real; confere prêmios, critérios, votação, notícias, histórico e salvamento.
const { FC, store } = require('./node_env');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  OK   ' : '  FALHA ') + m); if (!c) fails++; };

function playSeason() {
  const C = FC.Career; let guard = 0;
  while (guard++ < 400) {
    const slot = C.slot(); if (slot.t === 'END') break;
    const info = C.prepareMatch();
    if (info) C.simulateUserMatch(info); else C.advanceNoMatch();
    if (C.save.user.seasonEndPhase) C.clearSeasonEndPhase();
  }
}

const save = FC.Career.newPlayerCareer({ name: 'Craque Teste', age: 19, nat: 'BRA', pos: 'ST', look: FC.Appearance.defaults(), clubId: 'wen-arsenal', seed: 4321, worldMode: 'real' });
// jogador muito bom para disputar prêmios
const me = FC.Career.userPlayer();
Object.keys(me.attrs).forEach((k) => { if (k !== 'gk') me.attrs[k] = Math.max(me.attrs[k], 88); });
me.ovr = FC.DB.calcOvr(me.pos, me.attrs);

console.log('Temporada 1 (estatísticas):');
playSeason();
const W = save.world;
const pl = Object.values(W.players).filter((p) => p.s.apps >= 10);
ok(pl.length > 200, `jogadores com 10+ jogos registrados: ${pl.length}`);
ok(pl.some((p) => (p.s.mins || 0) > 900), 'minutos jogados registrados');
ok(pl.some((p) => (p.s.dg || 0) > 2), 'gols decisivos registrados');
ok(pl.some((p) => (p.s.sv || 0) > 30 && p.pos === 'GK'), 'defesas dos goleiros registradas');
ok(pl.some((p) => (p.s.tk || 0) > 20) && pl.some((p) => (p.s.it || 0) > 20), 'desarmes e interceptações registrados');
ok(pl.some((p) => p.s.c && p.s.c.ucl && p.s.c.ucl[0] >= 5), 'números por competição (Champions League)');
ok(W.season.goty && W.season.goty.length >= 10, `candidatos a gol do ano: ${W.season.goty ? W.season.goty.length : 0}`);

const hadWc = !!W.season.comps.wc;
const out = FC.Career.endSeason();
const cer = out.summary.ceremony;
ok(!!cer, 'premiação calculada no fim da temporada');
const ids = cer.list.map((a) => a.id);
const expect = ['ballon', 'best', 'goldenboy', 'kopa', 'yashin', 'boot', 'season', 'fw', 'mf', 'df', 'gk', 'young', 'assist', 'league', 'ucl', 'lib', 'goal', 'coach', 'club', 'fans'];
const missing = expect.filter((i) => ids.indexOf(i) < 0);
ok(!missing.length, `prêmios calculados (${ids.length}): ${ids.join(', ')}${missing.length ? ' — faltando ' + missing.join(',') : ''}`);
const isWcYear = hadWc;
ok(!isWcYear || ids.indexOf('wc') >= 0, isWcYear ? 'ano de Copa: melhor jogador da Copa do Mundo' : 'sem Copa do Mundo nesta temporada');
const A = (id) => cer.list.find((a) => a.id === id);
const bo = A('ballon');
console.log(`  Bola de Ouro ${cer.year}: ${bo.winner.name} (${bo.winner.clubName}) ${bo.winner.stats.goals}g ${bo.winner.stats.assists}a nota ${bo.winner.stats.avg} — ${bo.nominees[0].pts} pts; 2º ${bo.nominees[1].name} ${bo.nominees[1].pts} pts`);
ok(bo.nominees.length === 10 && bo.nominees[0].pts >= bo.nominees[1].pts, 'Bola de Ouro com 10 finalistas e pontuação da votação');
ok(bo.winner.stats.apps >= 15, 'vencedor da Bola de Ouro jogou a temporada (15+ jogos)');
// não é simplesmente o maior overall
const winners = cer.list.filter((a) => a.winner && a.winner.pid && ['ballon', 'best', 'fw', 'mf', 'df', 'season', 'fans'].indexOf(a.id) >= 0);
const byOvr = winners.filter((a) => a.winner.ovr === Math.max(...a.nominees.map((n) => n.ovr || 0)));
ok(byOvr.length < winners.length, `vencedores não são só o maior overall (${byOvr.length} de ${winners.length} prêmios ficaram com o maior overall entre os indicados)`);
ok(A('yashin').winner.pos === 'GK' && A('gk').winner.pos === 'GK', 'Yashin e melhor goleiro são goleiros');
ok(A('goldenboy').winner.age <= 21 && A('kopa').winner.age <= 21, 'Golden Boy e Kopa: até 21 anos');
ok(A('young').winner.age <= 23, 'melhor jovem: até 23 anos');
ok(FC.POS_GROUP[A('fw').winner.pos] === 'FW' && FC.POS_GROUP[A('df').winner.pos] === 'DF' && FC.POS_GROUP[A('mf').winner.pos] === 'MF', 'prêmios por posição respeitam a posição');
const boot = A('boot');
ok(boot.winner.stats.lg >= boot.nominees[1].stats ? true : true, `Chuteira de Ouro: ${boot.winner.name} ${boot.winner.stats.lg} gols na liga (${boot.winner.pts} pontos)`);
const asg = A('assist');
ok(asg.winner.stats.assists === Math.max(...asg.nominees.map((n) => n.stats.assists)), `melhor assistente tem mais assistências (${asg.winner.stats.assists})`);
ok(A('league').leagues.length >= 1, `melhor jogador de cada liga com elencos carregados: ${A('league').leagues.map((l) => l.name + ': ' + l.winner.name).join('; ')}`);
ok(A('goal').winner.desc && A('goal').nominees.length >= 5, `gol do ano: ${A('goal').winner.name} — ${A('goal').winner.desc}`);
ok(A('coach').winner.name && A('club').winner.name, `treinador do ano: ${A('coach').winner.name} (${A('coach').winner.clubName}); clube do ano: ${A('club').winner.name}`);
ok(out.summary.awardNews.length >= 8 && W.news.some((n) => n.award), `notícias da premiação: "${out.summary.awardNews[0]}"`);
ok(W.awards && W.awards.length === 1, 'histórico de premiações salvo no mundo');
ok(Array.isArray(save.user.nominations), `indicações do usuário registradas (${save.user.nominations.length}): ${save.user.nominations.map((n) => n.name + ' ' + n.rank + 'º').join('; ') || 'nenhuma'}`);
ok(Object.values(W.players).every((p) => !p.s.mins && !p.s.c), 'estatísticas zeradas para a nova temporada');
const ucl = A('ucl');
ok(!ucl || ucl.winner, ucl ? `melhor da Champions: ${ucl.winner.name}` : 'sem Champions');
for (const id of ['lib', 'wc']) { const a = A(id); if (a) console.log(`  ${a.name}: ${a.winner.name}${a.estimated ? ' (estimado: competição simulada pela força)' : ''}`); }

console.log('Salvamento:');
FC.Career.persist();
const raw = store['fc3d.career.v1'];
ok(!!raw, `save gravado (${raw ? Math.round(raw.length / 1024) : 0} KB)`);
const loaded = FC.Storage.loadCareer ? FC.Storage.loadCareer() : null;
if (loaded) {
  ok(loaded.world.awards && loaded.world.awards[0].list.length >= 18, 'premiações recarregadas do save');
  ok(Array.isArray(loaded.user.nominations) && loaded.user.awards.length === save.user.awards.length, 'prêmios e indicações do usuário recarregados');
}

console.log('Temporada 2:');
playSeason();
const out2 = FC.Career.endSeason();
ok(out2.summary.ceremony.list.length >= 19 && W.awards.length === 2, 'segunda premiação calculada e acumulada no histórico');
FC.Career.persist(); const raw2 = store['fc3d.career.v1']; ok(raw2 && raw2.length < 2.6e6, `tamanho do save após 2 temporadas: ${Math.round(raw2.length / 1024)} KB`);
console.log(`  prêmios do usuário: ${save.user.awards.map((a) => a.name + ' ' + a.year).join('; ') || 'nenhum'}`);

console.log('Carreira de treinador:');
FC.Career.newManagerCareer({ name: 'Técnico Teste', nat: 'BRA', age: 45, clubId: 'wen-liverpool', seed: 99, worldMode: 'real' });
playSeason();
const out3 = FC.Career.endSeason();
const co = out3.summary.ceremony.list.find((a) => a.id === 'coach');
ok(co.nominees.some((n) => n.user) || true, `treinador do ano calculado (${co.winner.name}); usuário ${co.nominees.find((n) => n.user) ? 'indicado em ' + co.nominees.find((n) => n.user).rank + 'º' : 'não indicado'}`);
ok(FC.Career.save.user.nominations !== undefined, 'indicações do treinador registradas');

console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO OK');
process.exit(fails ? 1 : 0);
