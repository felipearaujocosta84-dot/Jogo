// Ponto de entrada: configura o Phaser e a resolucao (nitida em telas de alta densidade).
(function () {
  const q = RPG.Settings.data.quality;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  RPG.LOW = q === 'low' || (q === 'auto' && mobile && (navigator.hardwareConcurrency || 4) <= 4);
  RPG.dpr = Math.min(window.devicePixelRatio || 1, RPG.LOW ? 1.25 : mobile ? 1.75 : 2);
  const size = () => [Math.round(window.innerWidth * RPG.dpr), Math.round(window.innerHeight * RPG.dpr)];
  const [w, h] = size();
  RPG.UI.init();
  RPG.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: w, height: h,
    backgroundColor: '#0c0a12',
    scale: { mode: Phaser.Scale.NONE },
    render: { antialias: true, pixelArt: false, roundPixels: false, powerPreference: 'high-performance' },
    fps: { target: 60, smoothStep: true },
    input: { keyboard: true, mouse: true, touch: false, gamepad: false },
    audio: { noAudio: true },
    scene: [RPG.BootScene, RPG.WorldScene],
  });
  let rt = null;
  const onResize = () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      const [nw, nh] = size();
      RPG.game.scale.resize(nw, nh);
      if (RPG.scene && RPG.scene.sys.isActive()) { RPG.scene.setupCamera(); }
    }, 120);
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  // evita zoom/rolagem acidental no celular
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  // salva ao sair/minimizar
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && RPG.scene && RPG.state && RPG.Settings.data.autosave && RPG.scene.player && RPG.scene.player.state !== 'dead') { RPG.scene.savePos(); RPG.Save.save('auto'); }
  });
})();
