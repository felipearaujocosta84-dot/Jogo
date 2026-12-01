import './ui/styles.css';
import './ui/menu.css';
import { settings } from './core/Settings.js';
import { Game } from './Game.js';
import { MainMenu } from './ui/MainMenu.js';
import { GamepadManager, FocusNav } from './ui/Gamepad.js';

// Ponto de entrada: menu inicial -> carregamento -> jogo.
const $ = (id) => document.getElementById(id);
let game = null;

// controle físico compartilhado entre o menu e o jogo
const gamepad = window.__gamepad = new GamepadManager(settings);
const menu = new MainMenu({ settings, onStart: (newGame) => launch(newGame), gamepad, focusNav: new FocusNav() });
menu.init();

async function launch(newGame) {
  try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* opcional */ }
  menu.dispose(); // libera o contexto WebGL do menu antes de criar o do jogo
  $('mainMenu').classList.add('hidden'); $('loading').classList.remove('hidden');
  game = new Game($('renderCanvas'), settings);
  try {
    await game.start({ newGame, progress: (p, t) => { $('loadFill').style.width = `${Math.round(p * 100)}%`; $('loadText').textContent = t; } });
    $('loading').classList.add('hidden'); $('hud').classList.remove('hidden');
    game.engine.resize();
  } catch (e) {
    console.error(e); $('loadText').textContent = 'Erro ao carregar: ' + e.message;
  }
}

// Botão "voltar" do Android: no jogo abre/fecha o menu; no menu volta à tela anterior
(async () => {
  try {
    const { Capacitor } = await import('@capacitor/core'); if (!Capacitor.isNativePlatform()) return;
    const { App } = await import('@capacitor/app');
    App.addListener('backButton', () => {
      if (game?.started) { if (game.cinematics?.active) game.cinematics.skip(); else if (game.dialogue?.ag) game.dialogue.close(); else if (game.ui.menuOpen) game.ui.closeMenu(); else game.ui.togglePause(); return; }
      if (menu.screen !== 'main') menu.show('main'); else menu.exit();
    });
    App.addListener('pause', () => game?.saveGame(true));
  } catch { /* navegador */ }
})();
