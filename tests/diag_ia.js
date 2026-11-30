// Diagnóstico de movimentação/IA (não é teste de aprovação): mede aglomeração, sobreposição, jogadoras presas,
// posição da goleira e parada ao soltar o joystick. Uso: node tests/diag_ia.js
const env = require('./node_env');
env.load('match/engine.js');
const FC = env.FC;
const world = FC.DB.createWorld(777, 2026, { mode: 'fictional' });
function team(clubId) {
  const club = world.clubs[clubId];
  const lu = FC.DB.autoLineup(world, club, club.formation);
  return FC.Career.matchTeam(clubId, lu, { world });
}
function diag(seed) {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_2')], halfSeconds: 150, difficulty: 1, seed, intro: false });
  const S = { frames: 0, overlap: 0, cluster: 0, stuckFrames: 0, gkOff: 0, gkFrames: 0, maxCluster: 0, crossings: 0 };
  const still = new Map();
  let steps = 0;
  while (m.state !== 'fulltime' && steps < 60 * 60 * 8) {
    m.update(1 / 60); steps++; m.drain();
    if (m.state === 'halftime') m.resumeSecondHalf();
    if (m.state !== 'play') continue;
    S.frames++;
    const all = []; for (const t of m.teams) for (const p of t.players) if (!p.sentOff) all.push(p);
    let cl = 0;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], c = all[j], d = Math.hypot(a.x - c.x, a.z - c.z);
      if (d < 0.5) S.overlap++;
      // aglomeração: duas companheiras a menos de 3 m, longe da bola (> 10 m)
      if (a.tIdx === c.tIdx && d < 3 && Math.hypot(a.x - m.ball.x, a.z - m.ball.z) > 10 && Math.hypot(c.x - m.ball.x, c.z - m.ball.z) > 10) cl++;
    }
    S.cluster += cl; S.maxCluster = Math.max(S.maxCluster, cl);
    // presa: quer ir a mais de 3 m mas quase não anda por mais de 1,5 s
    for (const p of all) {
      const want = Math.hypot(p.tx - p.x, p.tz - p.z);
      const k = still.get(p) || 0;
      if (want > 3 && p.speed < 0.4 && p.stun <= 0 && !p.anim) { still.set(p, k + 1); if (k + 1 === 90) S.stuckFrames++; } else still.set(p, 0);
      if (p.isGK) {
        // goleira fora da linha bola-centro do gol (com a bola no próprio campo)
        const gx = -m.goalX(p.team), b = m.ball;
        if (Math.sign(b.x) === Math.sign(gx) && Math.abs(b.x) > 20) {
          S.gkFrames++;
          const seg = FC.U.segDist(p.x, p.z, gx, 0, b.x, b.z);
          if (seg.d > 1.6) S.gkOff++;
        }
      }
    }
  }
  return { overlapPerMin: S.overlap / (S.frames / 3600), clusterAvg: S.cluster / S.frames, maxCluster: S.maxCluster, stuckEvents: S.stuckFrames, gkOffPct: S.gkFrames ? S.gkOff / S.gkFrames : 0 };
}
// parada ao soltar o joystick
function stopTest() {
  const m = new FC.Match({ teams: [team('ENG1_0'), team('ENG1_2')], halfSeconds: 150, difficulty: 1, seed: 5, intro: false, human: { mode: 'team', side: 0 } });
  for (let i = 0; i < 900 && m.state !== 'play'; i++) { m.update(1 / 60); m.drain(); if (m.restart && m.restart.waitingHuman) m.press('pass', {}); }
  for (let i = 0; i < 30; i++) { m.update(1 / 60); m.drain(); }
  const p = m.ctrl; if (m.ball.owner) m.ball.owner.hasBall = false; m.ball.owner = null; m.ball.receiver = null; m.ball.x = 30; m.ball.z = 30; m.ball.vx = m.ball.vz = 0;
  p.x = -10; p.z = 0; p.vx = p.vz = 0;
  m.input.mag = 1; m.input.x = 0; m.input.z = 1; m.input.sprint = true;
  let t = 0, t2 = null;
  for (let i = 0; i < 120; i++) { m.input.mag = 1; m.input.x = 0; m.input.z = 1; m.update(1 / 60); m.drain(); t += 1 / 60; if (t2 == null && p.speed > 2) t2 = t; }
  const v0 = p.speed, x0 = p.x, z0 = p.z;
  m.input.mag = 0; m.input.sprint = false;
  let ts = null;
  for (let i = 0; i < 180; i++) { m.update(1 / 60); m.drain(); if (ts == null && p.speed < 0.3) ts = (i + 1) / 60; }
  // mudança de direção de 180° em velocidade
  for (let i = 0; i < 90; i++) { m.input.mag = 1; m.input.x = 0; m.input.z = 1; m.input.sprint = true; m.update(1 / 60); m.drain(); }
  let tr = null;
  for (let i = 0; i < 180; i++) { m.input.mag = 1; m.input.x = 0; m.input.z = -1; m.update(1 / 60); m.drain(); if (tr == null && p.vz < -2) tr = (i + 1) / 60; }
  return { state: m.state, reachTime2ms: t2, topSpeed: +v0.toFixed(2), stopTime: ts, stopDist: +Math.hypot(p.x - x0, p.z - z0).toFixed(2), reverseTime: tr };
}
const r = [diag(11), diag(12)];
console.log(JSON.stringify(r));
console.log('parada:', JSON.stringify(stopTest()));
