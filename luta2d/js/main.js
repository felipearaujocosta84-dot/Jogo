/* Inicialização, laço principal com passo fixo (60 atualizações/s), gerenciamento de cenas. */
(function () {
  'use strict';
  const KA = window.KA;
  const SCALE = 2; // resolução interna 960x540 (lógica 480x270)
  const canvas = document.getElementById('game');
  canvas.width = KA.W * SCALE; canvas.height = KA.H * SCALE;
  const ctx = canvas.getContext('2d', { alpha: false });

  function fit() {
    const ww = window.innerWidth, wh = window.innerHeight;
    const k = Math.min(ww / KA.W, wh / KA.H);
    canvas.style.width = Math.floor(KA.W * k) + 'px';
    canvas.style.height = Math.floor(KA.H * k) + 'px';
    document.getElementById('rotate').style.display = wh > ww * 1.1 ? 'flex' : 'none';
  }
  window.addEventListener('resize', fit); fit();

  const Game = {
    scene: null, frames: 0, ticks: 0, speed: 1,
    go(s) { this.scene = s; KA.Input.inBattle = s instanceof KA.Battle; KA.Input.consumeTaps(); },
    fullscreen() {
      const el = document.documentElement;
      try {
        if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().then(() => { try { screen.orientation.lock('landscape'); } catch (e) { /* ok */ } }).catch(() => {});
      } catch (e) { /* ok */ }
    },
    step() {
      KA.Input.update();
      if (this.scene) this.scene.update();
      this.ticks++;
    },
    render() {
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (this.scene) this.scene.draw(ctx);
      if (KA.Input.inBattle) KA.Input.drawTouch(ctx);
      if (this.showFps) KA.text(ctx, this.fps + ' FPS', KA.W - 4, KA.H - 6, 6, '#0f0', 'right');
    }
  };
  KA.Game = Game;
  KA.FONT = 'monospace';
  KA.applySettings();

  // primeiro toque: libera áudio e tenta tela cheia no celular
  window.addEventListener('pointerdown', (e) => {
    KA.Audio.init();
    if (e.pointerType === 'touch' && !Game._fs) { Game._fs = true; Game.fullscreen(); }
  }, { once: false });

  let last = performance.now(), acc = 0, fpsT = 0, fpsN = 0;
  const DT = 1000 / 60;
  function loop(now) {
    requestAnimationFrame(loop);
    let el = now - last; last = now;
    if (el > 250) el = 250;
    acc += el * Game.speed;
    let n = 0;
    while (acc >= DT && n < 5) { Game.step(); acc -= DT; n++; }
    if (n === 5) acc = 0;
    Game.render();
    fpsN++; fpsT += el; if (fpsT >= 1000) { Game.fps = fpsN; fpsN = 0; fpsT = 0; }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { KA.Audio.suspend(); if (Game.scene instanceof KA.Battle && !Game.scene.paused && Game.scene.phase === 'fight') Game.scene.paused = true; }
    else { KA.Audio.resume(); last = performance.now(); }
  });

  // ganchos de teste/depuração
  KA.debug = {
    battle(cfg) { KA.startBattle(Object.assign({ mode: 'cpu', p1: 'shin', p2: 'valdrak', stage: 'canyon' }, cfg)); return Game.scene; },
    run(n) { for (let i = 0; i < n; i++) Game.step(); Game.render(); },
    game: Game
  };

  Game.go(new KA.Scenes.Title());
  requestAnimationFrame(loop);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
