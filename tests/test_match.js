// Teste automático do motor de partida: várias partidas IA x IA e uma com controle humano simulado
const env = require('./node_env');
env.load('match/engine.js');
const FC = env.FC;
const assert = (c, m) => { if (!c) throw new Error('FALHOU: ' + m); };

const world = FC.DB.createWorld(777, 2026, { mode: 'fictional' });
function team(clubId) {
  const club = world.clubs[clubId];
  const lu = FC.DB.autoLineup(world, club, club.formation);
  return { lu, d: FC.Career.matchTeam(clubId, lu, { world }) };
}

function run(h, a, opts) {
  const th = team(h), ta = team(a);
  const m = new FC.Match(Object.assign({ teams: [th.d, ta.d], halfSeconds: 180, difficulty: 1, seed: opts.seed, intro: true }, opts));
  const ev = {};
  let steps = 0, stuckT = 0, ownerT = 0, lastOwner = null, maxStuck = 0, maxOwner = 0;
  const t0 = Date.now();
  while (m.state !== 'fulltime' && steps < 60 * 60 * 15) {
    if (opts.human) opts.human(m);
    m.update(1 / 60); steps++;
    for (const e of m.drain()) ev[e.type + (e.kind ? ':' + e.kind : '')] = (ev[e.type + (e.kind ? ':' + e.kind : '')] || 0) + 1;
    if (m.state === 'halftime') m.resumeSecondHalf();
    const b = m.ball;
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz']) assert(Number.isFinite(b[k]), 'bola NaN ' + k);
    for (const t of m.teams) for (const p of t.players) assert(Number.isFinite(p.x) && Number.isFinite(p.z), 'jogador NaN');
    if (m.state === 'play') {
      if (!b.owner && Math.hypot(b.vx, b.vz) < 0.2) { stuckT += 1 / 60; maxStuck = Math.max(maxStuck, stuckT); } else stuckT = 0;
      if (b.owner && b.owner === lastOwner) { ownerT += 1 / 60; maxOwner = Math.max(maxOwner, ownerT); } else { ownerT = 0; lastOwner = b.owner; }
    }
    if (m.state === 'restart') { m.restartT = (m.restartT || 0) + 1 / 60; if (m.restartT > 15 && !opts.human) throw new Error('reinício travado ' + m.restart.type); } else m.restartT = 0;
  }
  const st = m.teamStats();
  const r = m.result([th.lu, ta.lu]);
  return { m, ev, st, r, ms: Date.now() - t0, maxStuck, maxOwner, steps };
}

const pairs = [['ENG1_0', 'ENG1_19'], ['BRA1_3', 'BRA1_4'], ['ESP1_1', 'ITA1_2'], ['GER1_5', 'FRA1_6'], ['BRA2_0', 'POR1_3'], ['ENG1_2', 'ESP1_0']];
let goals = 0, n = 0;
const tot = {};
pairs.forEach(([h, a], i) => {
  const o = run(h, a, { seed: 1000 + i });
  goals += o.m.score[0] + o.m.score[1]; n++;
  for (const k in o.ev) tot[k] = (tot[k] || 0) + o.ev[k];
  const s0 = o.st[0], s1 = o.st[1];
  console.log(`${world.clubs[h].short} ${o.m.score[0]} x ${o.m.score[1]} ${world.clubs[a].short} | posse ${s0.poss}-${s1.poss} chutes ${s0.shots}(${s0.onT})-${s1.shots}(${s1.onT}) passes ${s0.passOk}/${s0.passes}-${s1.passOk}/${s1.passes} faltas ${s0.fouls}-${s1.fouls} esc ${s0.corners}-${s1.corners} imp ${s0.offsides}-${s1.offsides} | parada máx ${o.maxStuck.toFixed(1)}s posse máx ${o.maxOwner.toFixed(1)}s | ${o.ms}ms`);
  assert(o.maxStuck < 8, 'bola parada sem ninguém buscar');
  assert(o.maxOwner < 25, 'jogador preso com a bola');
  assert(Object.keys(o.r.ratings).length >= 22, 'notas');
});
console.log('média de gols:', (goals / n).toFixed(2));
console.log('eventos:', JSON.stringify(tot));

// partida com "humano" que corre para o gol e chuta
let shots = 0;
const o = run(process.argv[2] || 'ENG1_3', process.argv[3] || 'ENG1_4', {
  seed: 5, human: (m) => {
    if (!m.humanSet) { m.human = { mode: 'team', side: 0 }; m.findUser(); m.opts.autoSwitch = true; m.humanSet = true; }
    const p = m.ctrl; if (!p) return;
    const gx = m.goalX(p.team);
    if (m.state === 'restart' && m.restart && m.restart.waitingHuman) { m.press('pass'); return; }
    if (p.hasBall) {
      const dx = gx - p.x, dz = -p.z, d = Math.hypot(dx, dz);
      m.input = Object.assign(m.input, { x: dx / d, z: dz / d, mag: 1, sprint: true });
      if (d < 20 && !p.pending) { m.press('shoot', { power: 0.5 }); shots++; }
    } else {
      const b = m.ball, dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1;
      m.input = Object.assign(m.input, { x: dx / d, z: dz / d, mag: 1, sprint: true });
      if (b.owner && b.owner.tIdx !== p.tIdx && d < 1.5) m.press('tackle');
    }
  }
});
console.log(`humano: ${o.m.score[0]} x ${o.m.score[1]} chutes humanos=${shots} posse ${o.st[0].poss}% | eventos ${JSON.stringify(o.ev)}`);
console.log('OK - testes de partida concluídos');
