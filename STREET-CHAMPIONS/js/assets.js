/* STREET CHAMPIONS — carregamento sob demanda dos atlas dos lutadores.
   No início só os retratos (pequenos) são carregados. O atlas de quadros (sprites.png) e o de efeitos (effects.png)
   de cada lutador só são decodificados quando alguém vai aparecer na tela (luta, cutscene, galeria, introdução).
   Para economizar memória no Android, no máximo LIMIT lutadores ficam carregados; os que saíram de cena há mais
   tempo são descartados (a imagem é solta e os canvases tingidos em cache são apagados). */
'use strict';
(function (SC) {
  const A = SC.Assets = {
    LIMIT: 4,
    loaded: {},      // id -> instante do último uso
    pending: {},     // id -> Promise
    limit() { return (SC.Game && SC.Game.quality === 'low') ? 3 : this.LIMIT; },
    isReady(id) { const r = SC.rigs[id]; return !!(r && r.img); },

    load(id) {
      if (this.isReady(id)) { this.loaded[id] = performance.now(); return Promise.resolve(); }
      if (this.pending[id]) return this.pending[id];
      const base = `assets/characters/${id}/`, d = SC.SPRITES[id];
      const jobs = [SC.Loader.loadImage('sheet:' + id, base + 'sprites.png')];
      if (d && d.effects && Object.keys(d.effects).length) jobs.push(SC.Loader.loadImage('fx:' + id, base + 'effects.png'));
      this.pending[id] = Promise.all(jobs).then(() => {
        const r = SC.rigs[id];
        if (r) { r.img = SC.Loader.images['sheet:' + id] || null; r.fx = SC.Loader.images['fx:' + id] || null; r.layers = {}; }
        this.loaded[id] = performance.now(); delete this.pending[id];
      });
      return this.pending[id];
    },

    // garante os lutadores pedidos; descarta os mais antigos que não estão no pedido
    need(ids) {
      ids = [...new Set(ids.filter((id) => SC.rigs[id]))];
      const now = performance.now();
      ids.forEach((id) => { if (this.loaded[id]) this.loaded[id] = now; });
      return Promise.all(ids.map((id) => this.load(id))).then(() => { this.evict(ids); });
    },
    needAll() { return this.need(SC.FIGHTERS.map((d) => d.id)); },

    evict(keep) {
      const ids = Object.keys(this.loaded).filter((id) => !keep.includes(id)).sort((a, b) => this.loaded[a] - this.loaded[b]);
      let n = Object.keys(this.loaded).length;
      for (const id of ids) {
        if (n <= this.limit()) break;
        const r = SC.rigs[id];
        if (r) { r.img = null; r.fx = null; r.layers = {}; }
        delete SC.Loader.images['sheet:' + id]; delete SC.Loader.images['fx:' + id];
        delete this.loaded[id]; n--;
      }
    },
  };

  // tela de espera curta enquanto os atlas carregam (só aparece se demorar)
  SC.withFighters = (ids, then) => {
    const missing = ids.filter((id) => !A.isReady(id));
    if (!missing.length) { A.need(ids); then(); return; }
    const ui = document.getElementById('ui'), w = document.createElement('div');
    w.className = 'asset-wait'; w.innerHTML = '<div class="spin"></div><span>Carregando lutadores...</span>';
    const tm = setTimeout(() => ui.appendChild(w), 120);
    A.need(ids).then(() => { clearTimeout(tm); w.remove(); then(); });
  };
})(window.SC);
