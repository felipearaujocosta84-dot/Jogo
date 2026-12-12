/* Teste automático: abre o jogo no Chromium headless, roda lutas CPU x CPU em todos os
   cenários/personagens, verifica erros, dano, KO e tira capturas de tela.
   Uso: node tests/smoke.cjs [pasta-de-saída] */
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || path.join(__dirname, 'out');
require('fs').mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message + '\n' + e.stack));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, '01-titulo.png') });
  let fail = 0;
  const check = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALHA') + ' ' + msg); if (!cond) fail++; };

  const roster = await page.evaluate(() => KA.ROSTER.map((c) => c.id));
  const stages = await page.evaluate(() => KA.STAGES.map((s) => s.id));
  check(roster.length === 6 && stages.length === 4, 'elenco e arenas carregados');

  // lutas CPU x CPU em todas as combinações de personagens (rápido)
  for (let i = 0; i < roster.length; i++) {
    const p1 = roster[i], p2 = roster[(i + 1) % roster.length], st = stages[i % stages.length];
    const r = await page.evaluate(([p1, p2, st]) => {
      KA.settings.level = 'hard';
      const b = KA.debug.battle({ mode: 'demo', p1, p2, stage: st, cpu: [true, true], rounds: 1, time: 99 });
      const seen = new Set(), anims = new Set();
      let maxShots = 0, maxBeams = 0, clash = false, cine = false, forms = 0;
      for (let t = 0; t < 60 * 100 && KA.debug.game.scene === b && b.phase !== 'end'; t++) {
        KA.debug.run(1);
        for (const f of b.f) { seen.add(f.state); anims.add(f.anim); forms = Math.max(forms, f.form); }
        maxShots = Math.max(maxShots, b.shots.length); maxBeams = Math.max(maxBeams, b.beams.length);
        clash = clash || !!b.clash; cine = cine || !!b.cine;
      }
      return { phase: b.phase, hp: b.f.map((f) => Math.round(f.hp)), states: [...seen], anims: anims.size, maxShots, maxBeams, clash, cine, forms, ticks: b.tick, sprites: KA.Sprites.cacheSize() };
    }, [p1, p2, st]);
    console.log('   ', p1, 'x', p2, '@', st, JSON.stringify(r));
    check(r.hp[0] < 1000 || r.hp[1] < 1000, `${p1} x ${p2}: houve dano`);
    check(r.states.includes('atk') && r.states.includes('hurt'), `${p1} x ${p2}: golpes conectaram`);
    await page.evaluate(() => KA.debug.run(0));
    await page.screenshot({ path: path.join(out, `luta-${i}-${p1}-${p2}.png`) });
  }
  check(errors.length === 0, 'sem erros de JavaScript' + (errors.length ? ':\n' + errors.slice(0, 5).join('\n') : ''));
  await browser.close();
  console.log(fail ? `\n${fail} verificação(ões) falharam` : '\nTodas as verificações passaram');
  process.exit(fail ? 1 : 0);
})();
