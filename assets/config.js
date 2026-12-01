/* FOOTBALL CAREER 3D - arquivos externos opcionais.
   Coloque os arquivos nas pastas indicadas e preencha o nome aqui.
   Deixe vazio ('') para usar os modelos e sons gerados pelo próprio jogo. */
window.FC = window.FC || {};
window.FC.ASSETS = {
  // Modelo humano GLB com esqueleto e animações (pasta assets/models/). Ex.: 'player.glb'
  playerModel: 'jogadora/jogadora.glb',
  // true = usar libs/babylon.js (APK/offline). No navegador fica false e o motor é baixado da internet.
  localBabylon: false,
  // Sons em MP3 (pasta assets/audio/). Ex.: apito: 'apito.mp3'
  audio: { apito: '', chute: '', torcida: '', gol: '' }
};
