// Teste do clima e da física do gramado molhado (v6.0):
// umidade 0-100% subindo com a chuva, chuva que muda durante o jogo, atrito e quique da bola,
// escorregões (raros e dependentes de velocidade/habilidade/cansaço), carrinhos, domínio e goleiros.
const env = require('./node_env');
env.load('match/engine.js');
const FC = env.FC;
let fails = 0;
const ok = (c, m) => { console.log((c ? '  OK   ' : '  FALHA ') + m); if (!c) fails++; };

console.log('Clima e umidade:');
{
  const W = FC.Weather.create({ type: 'heavy', seed: 3 });
  const w0 = W.wet;
  for (let t = 0; t < 1200; t++) FC.Weather.step(W, 1);
  ok(W.wet > w0 + 0.3, `chuva forte por 20 min de jogo enxarca o gramado (${Math.round(w0 * 100)}% → ${Math.round(W.wet * 100)}%)`);
  const L = FC.Weather.create({ type: 'light', seed: 3 }); const l0 = L.wet;
  for (let t = 0; t < 1200; t++) FC.Weather.step(L, 1);
  ok(L.wet - l0 < (W.wet - w0) * 0.6, `chuva fraca molha menos (${Math.round(l0 * 100)}% → ${Math.round(L.wet * 100)}%)`);
  const C = FC.Weather.create({ type: 'clear', seed: 3 });
  for (let t = 0; t < 5400; t++) FC.Weather.step(C, 1);
  ok(C.wet === 0 && C.type === 'clear', 'céu limpo continua seco o jogo inteiro');
  const D = FC.Weather.create({ type: 'cloudy', seed: 11 });
  D.wet = 0.8; for (let t = 0; t < 1800; t++) FC.Weather.step(D, 1);
  ok(D.wet < 0.8, `sem chuva o gramado seca devagar (80% → ${Math.round(D.wet * 100)}%)`);
  // dinâmico: começa, aumenta, diminui e para em vários jogos simulados
  const seen = new Set(); let changes = 0;
  for (let s = 1; s <= 30; s++) {
    const X = FC.Weather.create({ type: s % 2 ? 'cloudy' : 'moderate', dynamic: true, seed: s * 17 });
    for (let t = 0; t < 5400; t++) { const c = FC.Weather.step(X, 1); if (c) { seen.add(c); changes++; } }
  }
  ok(changes > 20 && seen.has('clear') + seen.has('cloudy') && (seen.has('light') || seen.has('moderate')) && seen.has('heavy'), `clima dinâmico muda durante os jogos (${changes} mudanças; tipos: ${[...seen].join(', ')})`);
  ok(FC.Weather.TYPES.map((t) => t.id).join() === 'clear,cloudy,light,moderate,heavy,storm', '6 tipos: céu limpo, nublado, chuva fraca, moderada, forte e tempestade');
}

const world = FC.DB.createWorld(777, 2026, { mode: 'fictional' });
function team(id) { const c = world.clubs[id]; const lu = FC.DB.autoLineup(world, c, c.formation); return FC.Career.matchTeam(id, lu, { world }); }

console.log('Bola:');
function rollDistance(wet, puddle) {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_1')], halfSeconds: 180, seed: 5, intro: false, wet });
  if (puddle) m.puddles = [{ x: 10, z: 0, r: 6 }]; else m.puddles = [];
  m.state = 'play';
  for (const t of m.teams) for (const p of t.players) { p.x = -45; p.z = t.idx ? 30 : -30; }
  const b = m.ball; b.owner = null; b.x = 0; b.z = 0; b.y = FC.MatchConst.BR; b.vx = 14; b.vz = 0; b.vy = 0; b.shot = null;
  let t = 0; while (Math.hypot(b.vx, b.vz) > 0.3 && t < 20) { m.stepBall(1 / 60); t += 1 / 60; }
  return b.x;
}
const dDry = rollDistance(0), dWet = rollDistance(0.9), dPud = rollDistance(0.95, true);
ok(dWet > dDry * 1.05, `bola rola mais no molhado (seco ${dDry.toFixed(1)} m, molhado ${dWet.toFixed(1)} m)`);
ok(dPud < dWet * 0.8, `poça freia a bola (${dPud.toFixed(1)} m)`);
function bounce(wet) {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_1')], halfSeconds: 180, seed: 5, intro: false, wet });
  m.puddles = []; m.state = 'play';
  for (const t of m.teams) for (const p of t.players) { p.x = -45; p.z = t.idx ? 30 : -30; }
  const b = m.ball; b.owner = null; b.x = 0; b.z = 0; b.y = 6; b.vx = 8; b.vz = 0; b.vy = 0; b.shot = null;
  let maxY2 = 0, bounced = false, vxAfter = 0;
  for (let i = 0; i < 240; i++) { const vy = b.vy; m.stepBall(1 / 60); if (!bounced && vy < -1.4 && b.vy > 0) { bounced = true; vxAfter = b.vx; } if (bounced) maxY2 = Math.max(maxY2, b.y); }
  return { h: maxY2, vx: vxAfter };
}
const bD = bounce(0), bW = bounce(0.9);
ok(bW.h < bD.h && bW.vx > bD.vx, `quique mais baixo e mais "escorregado" no molhado (altura ${bD.h.toFixed(2)} → ${bW.h.toFixed(2)} m; vel. ${bD.vx.toFixed(1)} → ${bW.vx.toFixed(1)} m/s)`);

console.log('Partidas completas (escorregões, carrinhos, domínio, goleiros):');
function run(wet, seed) {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_19')], halfSeconds: 180, seed, intro: true, wet: wet });
  const ev = {}; let steps = 0;
  while (m.state !== 'fulltime' && steps < 60 * 60 * 15) {
    m.update(1 / 60); steps++;
    for (const e of m.drain()) ev[e.type] = (ev[e.type] || 0) + 1;
    if (m.state === 'halftime') m.resumeSecondHalf();
  }
  let slips = 0, bad = 0, fast = 0, slow = 0;
  for (const t of m.teams) for (const p of t.players) { slips += p.st.slips || 0; bad += p.st.badTouch || 0; }
  return { ev, slips, bad, goals: m.score[0] + m.score[1], m };
}
let dry = { slips: 0, bad: 0, goals: 0, spill: 0 }, wet = { slips: 0, bad: 0, goals: 0, spill: 0 };
const N = 6;
for (let s = 1; s <= N; s++) {
  const a = run(0, s * 101), b = run(0.95, s * 101);
  dry.slips += a.slips; dry.bad += a.bad; dry.goals += a.goals;
  wet.slips += b.slips; wet.bad += b.bad; wet.goals += b.goals;
}
ok(dry.slips === 0 && dry.bad === 0, `gramado seco: sem escorregões nem bola escapando (física normal preservada)`);
ok(wet.slips > 0 && wet.slips / N <= 4, `gramado encharcado: escorregões existem mas são raros (${(wet.slips / N).toFixed(1)} por jogo)`);
ok(wet.bad > 0, `domínio mais difícil no molhado (${(wet.bad / N).toFixed(1)} bolas escapando por jogo)`);
ok(wet.goals / N < 12 && dry.goals / N < 12, `placares normais (média seco ${(dry.goals / N).toFixed(1)}, molhado ${(wet.goals / N).toFixed(1)} gols)`);

console.log('Escorregão depende de habilidade e cansaço:');
function slipRate(attr, stamina) {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_1')], halfSeconds: 180, seed: 9, intro: false, wet: 1 });
  const p = m.teams[0].players[5]; p.a = Object.assign({}, p.a, { dri: attr, phy: attr }); p.stamina = stamina; p.speed = 7.5;
  let n = 0; for (let i = 0; i < 4000; i++) { p.stun = 0; p.anim = null; if (m.trySlip(p, -0.5)) n++; }
  return n / 4000;
}
const good = slipRate(92, 1), bad = slipRate(45, 0.4);
ok(bad > good * 2, `jogador habilidoso e descansado escorrega menos (${(good * 100).toFixed(1)}% x ${(bad * 100).toFixed(1)}% por virada brusca)`);

console.log('Carrinho:');
function slideLen(wet) {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_1')], halfSeconds: 180, seed: 4, intro: false, wet });
  m.state = 'play';
  const p = m.teams[0].players[4]; p.x = 0; p.z = 0;
  p.vx = 7.5 * (1 + 0.12 * wet); p.vz = 0; p.slideUntil = m.time + 0.55 * (1 + 0.45 * wet);
  const x0 = p.x; for (let i = 0; i < 120; i++) { m.time += 1 / 60; m.movePlayers(1 / 60, 1 / 60); if (m.time > p.slideUntil) break; }
  return p.x - x0;
}
const sD = slideLen(0), sW = slideLen(0.9);
ok(sW > sD * 1.3, `carrinho desliza mais longe no molhado (${sD.toFixed(1)} m → ${sW.toFixed(1)} m)`);

console.log(fails ? `\n${fails} FALHA(S)` : '\nTUDO OK');
process.exit(fails ? 1 : 0);
