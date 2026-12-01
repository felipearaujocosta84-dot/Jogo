import './ui/styles.css';
import { settings, QUALITY_PRESETS } from './core/Settings.js';
import { SaveSystem } from './core/SaveSystem.js';
import { Game } from './Game.js';

// Ponto de entrada: menu inicial -> carregamento -> jogo.
const $ = (id) => document.getElementById(id);
const order = ['auto', 'low', 'medium', 'high'];
const qLabel = () => { const q = settings.get('quality'); $('qualityLabel').textContent = q === 'auto' ? `Automática (${settings.resolveQuality().name})` : QUALITY_PRESETS[q].name; };
qLabel();
$('btnContinue').style.display = SaveSystem.has() ? '' : 'none';
$('btnQuality').onclick = () => { const i = order.indexOf(settings.get('quality')); settings.set('quality', order[(i + 1) % order.length]); qLabel(); };
$('btnCredits').onclick = () => $('credits').classList.remove('hidden');
$('btnCreditsClose').onclick = () => $('credits').classList.add('hidden');

async function launch(newGame) {
  if (newGame && SaveSystem.has() && !confirm('Começar um novo jogo apagará o progresso salvo. Continuar?')) return;
  try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* opcional */ }
  $('mainMenu').classList.add('hidden'); $('loading').classList.remove('hidden');
  const game = new Game($('renderCanvas'), settings);
  try {
    await game.start({ newGame, progress: (p, t) => { $('loadFill').style.width = `${Math.round(p * 100)}%`; $('loadText').textContent = t; } });
    $('loading').classList.add('hidden'); $('hud').classList.remove('hidden');
    game.engine.resize();
  } catch (e) {
    console.error(e); $('loadText').textContent = 'Erro ao carregar: ' + e.message;
  }
}
$('btnNew').onclick = () => launch(true);
$('btnContinue').onclick = () => launch(false);
