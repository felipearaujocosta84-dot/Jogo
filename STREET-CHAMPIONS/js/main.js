/* STREET CHAMPIONS — inicialização: carrega progresso, imagens dos personagens, monta os rigs e abre o título. */
'use strict';
(function (SC) {
  async function boot() {
    SC.Save.load();
    SC.Input.init();
    const bar = document.getElementById('loadbar'), txt = document.getElementById('loadtxt');
    // por personagem: atlas de quadros, atlas de efeitos (se houver), retrato e arte (tools/build_sprites.py)
    const list = [];
    SC.FIGHTERS.forEach((d) => {
      const base = `assets/characters/${d.id}/`;
      list.push(['sheet:' + d.id, base + 'sprites.png'], ['portrait:' + d.id, base + 'portrait.png']);
      if (SC.SPRITES[d.id] && Object.keys(SC.SPRITES[d.id].effects).length) list.push(['fx:' + d.id, base + 'effects.png']);
    });
    // imagens opcionais de cenário (se cadastradas em SC.STAGES[i].images)
    SC.STAGES.forEach((s) => { if (s.images) Object.values(s.images).forEach((src) => list.push([src, src])); });
    await SC.Loader.loadAll(list, (k) => { bar.style.width = Math.round(k * 100) + '%'; txt.textContent = 'Carregando lutadores... ' + Math.round(k * 100) + '%'; });
    const missing = SC.FIGHTERS.filter((d) => !SC.Loader.images['sheet:' + d.id]);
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
