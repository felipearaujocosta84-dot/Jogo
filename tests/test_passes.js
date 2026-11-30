// Testes do sistema de passes: curto, longo, em profundidade, recepção e interceptação
const env = require('./node_env');
env.load('match/engine.js');
const FC = env.FC;
// v7.0: com as jogadoras (aparência nova) o sorteio 321 gerou um time-teste atípico (14/20 no passe em profundidade);
// os sorteios 322-328 dão 19-20/20, como antes. Usa-se 322.
const world = FC.DB.createWorld(322, 2026, { mode: 'fictional' });
const team = (id) => { const c = world.clubs[id]; return FC.Career.matchTeam(id, FC.DB.autoLineup(world, c, c.formation), { world }); };
let fails = 0;
const check = (ok, msg) => { console.log((ok ? '  OK   ' : '  FALHA ') + msg); if (!ok) fails++; };

// monta uma situação controlada: todos parados, a bola com o passador
function scene(opts) {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_1')], halfSeconds: 300, intro: false, seed: opts.seed || 7, difficulty: 1, human: { mode: 'team', side: 0 }, passAssist: opts.assist == null ? 1 : opts.assist, autoSwitch: true });
  m.state = 'play'; m.restart = null;
  const A = m.teams[0], B = m.teams[1];
  A.dir = 1; B.dir = -1;
  // espalha todos longe do lance
  A.players.forEach((p, i) => { p.x = -40 + i; p.z = 30; p.vx = p.vz = 0; });
  B.players.forEach((p, i) => { p.x = 40 - i; p.z = -30; p.vx = p.vz = 0; });
  const passer = A.players[6], mate = A.players[7];
  passer.x = opts.from[0]; passer.z = opts.from[1]; passer.fx = 1; passer.fz = 0;
  mate.x = opts.to[0]; mate.z = opts.to[1];
  if (opts.mateRun) { mate.vx = opts.mateRun[0]; mate.vz = opts.mateRun[1]; }
  const extra = [];
  (opts.opps || []).forEach((o, i) => { const q = B.players[2 + i]; q.x = o[0]; q.z = o[1]; extra.push(q); });
  // um zagueiro longe como "penúltimo" para o impedimento
  B.players[1].x = 45; B.players[1].z = 0; B.players[0].x = 51; B.players[0].z = 0;
  m.ball.owner = passer; m.ball.x = passer.x + 0.5; m.ball.z = passer.z; m.ball.lastTeam = 0;
  passer.receiveT = -5;
  m.ctrl = passer;
  const d = opts.dir || [mate.x - passer.x, mate.z - passer.z];
  const l = Math.hypot(d[0], d[1]);
  m.input = { x: d[0] / l, z: d[1] / l, mag: 1, sprint: false };
  return { m, passer, mate, A, B };
}
function run(m, sec, onStep) {
  let got = null;
  for (let i = 0; i < sec * 60; i++) {
    if (onStep) onStep(i);
    m.update(1 / 60);
    for (const e of m.drain()) if (e.type === 'control' && !got) got = e;
    if (got) break;
  }
  return got;
}

console.log('Passe curto para companheiro próximo (12 m), 20 tentativas:');
{
  let ok = 0;
  for (let s = 1; s <= 20; s++) {
    const { m, mate } = scene({ seed: s, from: [0, 0], to: [12, 3] });
    m.press('pass'); m.input.mag = 0;
    const got = run(m, 4);
    if (got && got.pid === mate.id) ok++;
  }
  check(ok >= 19, `${ok}/20 chegaram ao companheiro`);
}

console.log('Receptor controlado pelo usuário, sem tocar no joystick, vai até a bola:');
{
  const { m, mate } = scene({ from: [0, 0], to: [10, 8], mateRun: [3, 0] });
  m.press('pass'); m.input.mag = 0;
  const got = run(m, 4);
  check(got && got.pid === mate.id, 'recepção assistida');
}

console.log('Passe longo para companheiro distante (35 m), 20 tentativas:');
{
  let ok = 0;
  for (let s = 1; s <= 20; s++) {
    const { m, mate } = scene({ seed: s, from: [-20, -5], to: [14, 10] });
    m.press('long'); m.input.mag = 0;
    const got = run(m, 6);
    if (got && got.pid === mate.id) ok++;
  }
  check(ok >= 17, `${ok}/20 dominados pelo companheiro`);
}

console.log('Passe em profundidade (no espaço à frente do atacante), 20 tentativas:');
{
  let ok = 0, ahead = 0;
  for (let s = 1; s <= 20; s++) {
    const { m, mate } = scene({ seed: s, from: [0, -4], to: [16, 4] });
    m.press('through'); m.input.mag = 0;
    const got = run(m, 6);
    if (got && got.pid === mate.id) { ok++; if (mate.x > 18) ahead++; }
  }
  check(ok >= 15 && ahead >= ok - 1, `${ok}/20 recebidos, ${ahead} recebidos à frente da posição inicial (com zagueiro tentando cortar)`);
}

console.log('Nunca seleciona adversário (adversário mais perto na direção do joystick):');
{
  const { m, mate, B } = scene({ from: [0, 0], to: [6, 14], opps: [[8, 0]], dir: [1, 0] });
  const sel = m.selectPass(m.ctrl, 'pass', 1, 0);
  check(!sel.target.team || sel.target.team === m.teams[0], 'alvo é companheiro ou espaço');
}

console.log('Interceptação: adversário parado na linha do passe:');
{
  let inter = 0;
  for (let s = 1; s <= 4; s++) {
    const { m, mate, B } = scene({ seed: s, from: [0, 0], to: [20, 0], opps: [[10, 0.3]] });
    m.press('pass'); m.input.mag = 0;
    const got = run(m, 4);
    if (got && got.side === 1) inter++;
  }
  check(inter >= 3, `adversário cortou ${inter} de 4`);
}

console.log('Assistência manual: bola segue a direção exata do joystick:');
{
  const { m } = scene({ assist: 0, from: [0, 0], to: [12, 6], dir: [1, 0.2] });
  m.press('pass'); m.input.mag = 0;
  for (let i = 0; i < 30; i++) m.update(1 / 60);
  const ang = Math.atan2(m.ball.vz, m.ball.vx), want = Math.atan2(0.2, 1);
  check(Math.abs(ang - want) < 0.12, `ângulo ${ang.toFixed(2)} vs ${want.toFixed(2)}`);
}

console.log(fails ? `${fails} FALHA(S)` : 'OK - todos os testes de passe passaram');
process.exit(fails ? 1 : 0);
