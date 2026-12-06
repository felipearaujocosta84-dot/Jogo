/* STREET CHAMPIONS — núcleo: constantes, utilitários, salvamento e carregador de recursos */
'use strict';
window.SC = window.SC || {};

(function (SC) {
  // Resolução lógica: altura fixa de 720, largura acompanha a proporção da tela (1280..1700)
  SC.H = 720;
  SC.W = 1280;
  SC.GROUND = 640;          // linha do chão na tela lógica
  SC.STAGE_W = 1900;        // largura do cenário (mundo)
  SC.STEP = 1000 / 60;      // passo fixo da simulação

  SC.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  SC.lerp = (a, b, t) => a + (b - a) * t;
  SC.rand = (a, b) => a + Math.random() * (b - a);
  SC.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  SC.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  SC.sign = (v) => (v < 0 ? -1 : 1);
  SC.approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
  SC.ease = {
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,
    inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outBack: (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    bell: (t) => Math.sin(SC.clamp(t, 0, 1) * Math.PI),
  };
  // curva de golpe: 0 -> 1 durante a preparação, segura no ativo, volta na recuperação
  SC.strikeCurve = (frame, startup, active, recovery) => {
    if (frame < startup) return SC.ease.outCubic(frame / startup) * 0.85;
    if (frame < startup + active) return 1;
    const r = (frame - startup - active) / Math.max(1, recovery);
    return 1 - SC.ease.inOut(SC.clamp(r, 0, 1));
  };
  SC.rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // ---------- Salvamento (localStorage) ----------
  const KEY = 'street-champions-save-v1';
  const defaults = () => ({
    settings: {
      music: 0.55, sfx: 0.85, voice: 0.8,
      difficulty: 'normal', roundTime: 99, roundsToWin: 2,
      controlsOpacity: 0.6, controlsScale: 1, vibration: true,
      showHitboxes: false, quality: 'auto', announcer: true,
      presentations: 'full', charVoices: true, menuVideo: true, effects: 'full', fightMusic: 'arena',
    },
    progress: {
      story: {},            // { idPersonagem: { chapter, completed } }
      arcadeCleared: {},    // { idPersonagem: true }
      tournamentsWon: 0,
      finishers: 0, wins: 0, losses: 0,
      introSeen: false,
      campaign: { chapter: 0, done: [], seenPrologue: false },   // O Grande Torneio
    },
    session: null,          // luta/modo em andamento para retomar
  });
  SC.Save = {
    data: defaults(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const d = JSON.parse(raw);
          const base = defaults();
          this.data = {
            settings: Object.assign(base.settings, d.settings || {}),
            progress: Object.assign(base.progress, d.progress || {}),
            session: d.session || null,
          };
        }
      } catch (e) { console.warn('Falha ao carregar progresso', e); }
      return this.data;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* armazenamento cheio/bloqueado */ }
    },
    reset() { this.data = defaults(); this.save(); },
    get settings() { return this.data.settings; },
    get progress() { return this.data.progress; },
  };

  // ---------- Carregador de recursos ----------
  SC.Loader = {
    images: {},
    loadImage(key, src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { this.images[key] = img; resolve(img); };
        img.onerror = () => { console.warn('Imagem não encontrada:', src); resolve(null); };
        img.src = src;
      });
    },
    async loadAll(list, onProgress) {
      let done = 0;
      await Promise.all(list.map(([k, src]) => this.loadImage(k, src).then(() => {
        done++; if (onProgress) onProgress(done / list.length);
      })));
    },
  };

  // Canvas fora da tela reutilizável
  SC.makeCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  };

  SC.vibrate = (ms) => {
    if (SC.Save.settings.vibration && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* */ } }
  };
})(window.SC);
