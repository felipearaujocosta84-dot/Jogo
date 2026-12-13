/* Núcleo: namespace global, constantes, utilitários e configurações salvas. */
(function () {
  const G = window.G = {};

  G.ALTURA = 288;          // altura lógica da tela (unidades do mundo)
  G.CHAO = 252;            // linha do chão
  G.LARGURA_ARENA = 900;   // largura total da arena
  G.ESCALA_SPRITE = 1.18;  // escala dos sprites originais
  G.GRAVIDADE = 0.36;
  G.DT = 1 / 60;

  G.util = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    escolher: (arr) => arr[Math.floor(Math.random() * arr.length)],
    embaralhar(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
    // gerador pseudoaleatório com semente (mesma sequência nos dois aparelhos numa partida pela Wi-Fi)
    semeado(semente) {
      let s = (semente >>> 0) || 1;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    colide(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; },
    hexRgba(hex, a) {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    },
    semente(s) { // gerador pseudoaleatório determinístico (para cenários)
      let x = s >>> 0 || 1;
      return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; };
    }
  };

  const PADRAO = {
    volumeMusica: 6, volumeEfeitos: 8, dificuldade: 1, tempoRound: 99, rounds: 3,
    controlesToque: 'auto', tremor: true, qualidade: 'alta', mostrarFps: false, vibracao: true
  };
  G.config = Object.assign({}, PADRAO);
  try { Object.assign(G.config, JSON.parse(localStorage.getItem('laminas-config') || '{}')); } catch (e) { /* sem armazenamento */ }
  G.salvarConfig = function () {
    try { localStorage.setItem('laminas-config', JSON.stringify(G.config)); } catch (e) { /* ignora */ }
  };

  G.ehToque = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  G.usarToque = function () {
    if (G.config.controlesToque === 'sim') return true;
    if (G.config.controlesToque === 'nao') return false;
    if (G.padEmUso) return false; // jogando com controle (gamepad)
    return G.ehToque;
  };

  G.vibrar = function (ms) {
    if (G.config.vibracao && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignora */ } }
  };
})();
