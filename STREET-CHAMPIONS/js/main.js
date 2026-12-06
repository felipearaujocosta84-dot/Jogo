/* STREET CHAMPIONS — inicialização: carrega progresso, imagens dos personagens, monta os rigs e abre o título. */
'use strict';
(function (SC) {
  async function boot() {
    SC.Save.load();
    SC.Input.init();
    const bar = document.getElementById('loadbar'), txt = document.getElementById('loadtxt');
    const list = SC.FIGHTERS.map((d) => ['char:' + d.id, d.img]);
    // peças do rig articulado (tools/build_parts.py) e spritesheets opcionais (def.sprites)
    SC.FIGHTERS.forEach((d) => {
      if (SC.PARTS && SC.PARTS[d.id]) ['torso', 'armF', 'armB', 'legF', 'legB'].forEach((n) => list.push([`part:${d.id}:${n}`, `assets/characters/${d.id}/${n}.png`]));
      if (d.sprites) Object.entries(d.sprites).forEach(([a, sp]) => list.push([`sheet:${d.id}:${a}`, sp.src]));
    });
    // imagens opcionais de cenário (se cadastradas em SC.STAGES[i].images)
    SC.STAGES.forEach((s) => { if (s.images) Object.values(s.images).forEach((src) => list.push([src, src])); });
    await SC.Loader.loadAll(list, (k) => { bar.style.width = Math.round(k * 100) + '%'; txt.textContent = 'Carregando lutadores... ' + Math.round(k * 100) + '%'; });
    const missing = SC.FIGHTERS.filter((d) => !SC.Loader.images['char:' + d.id]);
    if (missing.length) {
      txt.textContent = 'Erro: arte não encontrada para ' + missing.map((d) => d.name).join(', ') + '. Verifique a pasta assets/characters.';
      return;
    }
    SC.buildRigs();
    txt.textContent = 'Preparando arenas...';
    await new Promise((r) => setTimeout(r, 30));
    SC.Game.init();
    document.getElementById('loading').remove();
    SC.Menus.title();
  }
  window.addEventListener('error', (e) => {
    const t = document.getElementById('loadtxt'); if (t) t.textContent = 'Erro: ' + e.message;
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.SC);
