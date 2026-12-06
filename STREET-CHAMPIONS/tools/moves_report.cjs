// Gera docs/MOVIMENTOS.md: por personagem e categoria, quadros desenhados x ideais, vagas de quadros que faltam
// ("<animação>@<n>"), efeitos usados no jogo e poses de referência da folha de movimentos.
// Uso (com o jogo servido em http://localhost:8765):  node tools/moves_report.cjs
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto(process.env.URL || 'http://localhost:8765/index.html'); await p.waitForTimeout(2500);
  const data = await p.evaluate(() => SC.FIGHTERS.map((d) => ({ id: d.id, name: d.name, title: d.title, rep: SC.MoveFX.report(d.id), fx: SC.MOVEFX[d.id] || {} })));
  await b.close();
  const L = ['# Conjuntos de movimentos por personagem', '',
    'Gerado por `node tools/moves_report.cjs`. **Desenhados/ideal** = quadros desenhados que a animação usa / quadros de uma animação completa',
    '(preparo, impacto, retorno; ciclo de andar etc.). **Vagas** = nomes a cadastrar em `tools/sprites_config.json` para completar a animação:',
    'depois de `python3 tools/build_sprites.py` o jogo passa a usá-los sozinho. Nada foi inventado para preencher as vagas: até chegarem',
    'quadros novos, a animação continua com os quadros desenhados que existem.', '',
    'As poses da folha de movimentos (`tools/source/moves_sheet.png`) estão separadas em `assets/characters/<id>/moves/` como **referência**',
    '(traço e resolução diferentes dos lutadores do jogo, ~90 px de altura); os **efeitos** dessa folha estão no jogo.', ''];
  for (const c of data) {
    L.push(`## ${c.name} — ${c.title}`, '');
    let refs = {};
    try { refs = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/characters', c.id, 'moves/index.json'))).categorias; } catch (e) { /* sem folha */ }
    L.push('| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |', '|---|---|---|---|---|');
    let total = 0, have = 0;
    for (const cat of c.rep) {
      const an = cat.anims.map((a) => { total += a.need; have += Math.min(a.drawn, a.need); return `${a.anim} ${a.drawn}/${a.need}`; }).join(', ') || '—';
      const miss = cat.anims.flatMap((a) => a.missing).join(' ') || '—';
      const refsC = (refs[cat.id] || []).filter((r) => r.tipo === 'pose').map((r) => r.nome).join(', ') || '—';
      L.push(`| ${cat.name} | ${an} | ${miss} | ${cat.effects.join(', ') || '—'} | ${refsC} |`);
    }
    L.push('', `Quadros: **${have} de ${total}** (${Math.round(have / total * 100)}%).`, '');
  }
  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs/MOVIMENTOS.md'), L.join('\n') + '\n');
  console.log('docs/MOVIMENTOS.md', data.map((c) => c.id).join(','));
})();
