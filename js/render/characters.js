/* FOOTBALL CAREER 3D - personagens jogáveis da CARREIRA DE JOGADORA (v9.1)
   - "padrao": a jogadora personalizável de sempre (modelo comum a todas as atletas, aparência pelo editor).
   - Personagens extras: modelo próprio (arquivo, esqueleto, materiais, texturas e animações só dela), carregado
     apenas quando uma carreira ou a tela de criação precisa dele, uma vez só, e nunca usado por atletas dos clubes
     nem nos outros modos (partida rápida, torneio). A escolha fica em look.char da jogadora do usuário (salva na carreira).
   Para adicionar outro personagem: um item em LIST com a pasta, o arquivo e o mapa dos clipes reais do arquivo. */
(function (FC) {
  'use strict';
  const LIST = [
    { id: 'padrao', name: 'Jogadora personalizável', short: 'Personalizável',
      desc: 'O modelo padrão do jogo. Pele, cabelo, rosto, corpo, chuteiras e acessórios montados por você; veste o uniforme do clube.' },
    { id: 'purple-glory', name: 'Purple Glory', short: 'Purple Glory',
      desc: 'Personagem 3D própria (Meshy + Mixamo): cabelo roxo, rosto e uniforme originais do modelo. Animações reais de caminhada, corrida, corrida rápida, corrida de costas, freada e chute.',
      dir: 'assets/models/personagens/purple-glory/', file: 'purple_glory.glb', height: 1.7,
      // clipes do arquivo (nomes exatos das AnimationGroups) -> papéis no jogo
      clips: {
        slots: { walk: 'Walking', run: 'Running', sprint: 'run_fast_9_inplace', back: 'BackLeft_run_inplace', stop: 'Sprint_and_Sudden_Stop', shoot: 'Chute', pass: 'Chute', longpass: 'Chute' },
        idle: { clip: 'Chute', u: 0 },          // o arquivo não tem "Idle": a pose parada é o 1º quadro do chute (em pé)
        actions: ['Chute']
      } }
  ];

  const Characters = {
    LIST,
    entries: {},
    get(id) { return LIST.find((c) => c.id === id) || null; },
    // personagem com modelo próprio (não o padrão)
    isCustom(id) { const c = this.get(id); return !!(c && c.file); },
    ready(id) { const e = this.entries[id]; return !!(e && e.container); },
    entry(id) { return this.entries[id] || null; },
    // carrega o arquivo uma vez (as cópias seguintes usam o mesmo contêiner)
    ensure(id) {
      const c = this.get(id);
      if (!c || !c.file) return Promise.resolve(null);
      const e = this.entries[id] || (this.entries[id] = { id, def: c, container: null, lib: null, promise: null, soleRatio: null, error: null });
      if (e.container) return Promise.resolve(e);
      if (e.promise) return e.promise;
      e.promise = (async () => {
        const scene = FC.View && FC.View.scene; if (!scene) throw new Error('cena 3D indisponível');
        if (!(await FC.Loader.loadGLTFSupport())) throw new Error('carregador GLB indisponível');
        const obs = BABYLON.SceneLoader.OnPluginActivatedObservable.add((pl) => { if (pl.name === 'gltf' && BABYLON.GLTFLoaderAnimationStartMode) pl.animationStartMode = BABYLON.GLTFLoaderAnimationStartMode.NONE; });
        let ct;
        try { ct = await BABYLON.SceneLoader.LoadAssetContainerAsync(c.dir, c.file, scene); }
        finally { BABYLON.SceneLoader.OnPluginActivatedObservable.remove(obs); }
        for (const g of ct.animationGroups) g.stop();
        e.lib = FC.Clips ? FC.Clips.build(ct, Object.assign({ main: false, id }, c.clips)) : null;
        e.container = ct;
        return e;
      })().catch((err) => { console.warn('Personagem ' + id + ' não carregou; usando a jogadora padrão.', err); e.error = String(err && err.message || err); e.promise = null; return null; });
      return e.promise;
    },
    // cópia independente: esqueleto, nós e animações próprios (materiais e texturas do arquivo compartilhados só entre
    // cópias da MESMA personagem, sem nenhuma alteração neles)
    instantiate(id, name) {
      const e = this.entries[id]; if (!e || !e.container) return null;
      try {
        const inst = e.container.instantiateModelsToScene((n) => name + '_' + n, false);
        for (const g of inst.animationGroups) g.stop();
        return { root: inst.rootNodes[0], groups: {}, inst };
      } catch (err) { console.warn(err); return null; }
    }
  };
  FC.Characters = Characters;
})(window.FC = window.FC || {});
