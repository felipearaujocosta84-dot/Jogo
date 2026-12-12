/* Entrada: teclado, controle (gamepad) e toque, unificados em dois "jogadores" com buffer de comandos. */
(function () {
  const ACOES = ['esquerda', 'direita', 'cima', 'baixo', 'atq', 'arma', 'esp', 'sup', 'def', 'desv', 'pausa'];

  const TECLAS = [
    { KeyA: 'esquerda', KeyD: 'direita', KeyW: 'cima', KeyS: 'baixo', Space: 'cima',
      KeyJ: 'atq', KeyK: 'arma', KeyL: 'esp', KeyO: 'sup', KeyU: 'def', KeyI: 'desv', Escape: 'pausa', KeyP: 'pausa' },
    { ArrowLeft: 'esquerda', ArrowRight: 'direita', ArrowUp: 'cima', ArrowDown: 'baixo',
      Numpad1: 'atq', Numpad2: 'arma', Numpad3: 'esp', Numpad6: 'sup', Numpad4: 'def', Numpad5: 'desv',
      Delete: 'atq', End: 'arma', PageDown: 'esp', PageUp: 'sup', Insert: 'def', Home: 'desv', NumpadEnter: 'pausa' }
  ];

  const teclasAtivas = new Set();
  const toque = [{}, {}];
  // pulsos: apertos rápidos (tecla/toque solto antes do próximo quadro) não se perdem
  const pulsos = [{}, {}];

  class Controle {
    constructor(i) {
      this.i = i; this.segurando = {}; this.anterior = {}; this.ultimoAperto = {};
      this.quadro = 0; this.toqueDuplo = { esquerda: -99, direita: -99 }; this.correndo = false;
    }
    atualizar(fontes) {
      this.quadro++;
      const s = {};
      for (const a of ACOES) s[a] = false;
      fontes.forEach((f) => { for (const a in f) if (f[a]) s[a] = true; });
      for (const a of ACOES) {
        if (s[a] && !this.segurando[a]) {
          this.ultimoAperto[a] = this.quadro;
          if (a === 'esquerda' || a === 'direita') {
            if (this.quadro - this.toqueDuplo[a] < 14) this.correndo = true;
            this.toqueDuplo[a] = this.quadro;
          }
        }
      }
      if (fontes.some((f) => f.correr)) this.correndo = true;
      if (!s.esquerda && !s.direita) this.correndo = false;
      this.segurando = s;
    }
    apertou(a, janela) { // apertou dentro da janela de buffer (em quadros)
      const q = this.ultimoAperto[a];
      return q !== undefined && this.quadro - q <= (janela === undefined ? 0 : janela);
    }
    consumir(a) { delete this.ultimoAperto[a]; }
    limpar() { this.ultimoAperto = {}; this.correndo = false; E.limparPulsos && E.limparPulsos(); }
    seg(a) { return !!this.segurando[a]; }
  }

  const E = G.entrada = {
    controles: [new Controle(0), new Controle(1)],
    modoUnico: true,
    toque,
    ouvintesMenu: [],
    gamepadAnterior: [{}, {}]
  };

  function lerGamepad(idx) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && pads[idx];
    if (!p) return {};
    const b = (n) => p.buttons[n] && p.buttons[n].pressed;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    return {
      esquerda: b(14) || ax < -0.4, direita: b(15) || ax > 0.4, cima: b(12) || ay < -0.6, baixo: b(13) || ay > 0.6,
      atq: b(0), arma: b(2), esp: b(1), sup: b(3), def: b(4) || b(5), desv: b(6) || b(7), pausa: b(9)
    };
  }

  function lerTeclado(mapa) {
    const r = {};
    for (const k in mapa) if (teclasAtivas.has(k)) r[mapa[k]] = true;
    return r;
  }

  E.pulso = function (jogador, acao) { pulsos[jogador][acao] = true; };
  E.limparPulsos = function () { pulsos[0] = {}; pulsos[1] = {}; };

  E.atualizar = function () {
    if (E.modoUnico) {
      const p = Object.assign({}, pulsos[0], pulsos[1]);
      E.controles[0].atualizar([lerTeclado(TECLAS[0]), lerTeclado(TECLAS[1]), lerGamepad(0), lerGamepad(1), toque[0], p]);
      E.controles[1].atualizar([]);
    } else {
      E.controles[0].atualizar([lerTeclado(TECLAS[0]), lerGamepad(0), toque[0], pulsos[0]]);
      E.controles[1].atualizar([lerTeclado(TECLAS[1]), lerGamepad(1), toque[1], pulsos[1]]);
    }
    pulsos[0] = {}; pulsos[1] = {};
  };

  /* Eventos de menu (navegação por teclado / controle) */
  const MENU_TECLAS = {
    ArrowUp: 'cima', KeyW: 'cima', ArrowDown: 'baixo', KeyS: 'baixo', ArrowLeft: 'esquerda', KeyA: 'esquerda',
    ArrowRight: 'direita', KeyD: 'direita', Enter: 'ok', Space: 'ok', KeyJ: 'ok', Numpad1: 'ok', NumpadEnter: 'ok',
    Escape: 'voltar', Backspace: 'voltar', KeyK: 'voltar', Numpad2: 'voltar', KeyP: 'pausa'
  };
  const JOGADOR_TECLA = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Numpad1: 1, Numpad2: 1, NumpadEnter: 1 };
  function emitirMenu(acao, jogador) { E.ouvintesMenu.forEach((f) => f(acao, jogador)); }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Backspace'].includes(e.code)) e.preventDefault();
    G.audio.iniciar();
    if (!e.repeat && MENU_TECLAS[e.code]) emitirMenu(MENU_TECLAS[e.code], JOGADOR_TECLA[e.code] || 0);
    teclasAtivas.add(e.code);
    if (!e.repeat && G.batalha && !G.pausado) for (let j = 0; j < 2; j++) if (TECLAS[j][e.code]) pulsos[j][TECLAS[j][e.code]] = true;
  });
  window.addEventListener('keyup', (e) => teclasAtivas.delete(e.code));
  window.addEventListener('blur', () => teclasAtivas.clear());

  // Navegação de menu pelo gamepad
  function pollMenuGamepad() {
    for (let i = 0; i < 2; i++) {
      const g = lerGamepad(i), ant = E.gamepadAnterior[i];
      const mapa = { cima: 'cima', baixo: 'baixo', esquerda: 'esquerda', direita: 'direita', atq: 'ok', desv: 'voltar', esp: 'voltar', pausa: 'pausa' };
      for (const k in mapa) if (g[k] && !ant[k]) emitirMenu(mapa[k], i);
      E.gamepadAnterior[i] = g;
    }
    requestAnimationFrame(pollMenuGamepad);
  }
  requestAnimationFrame(pollMenuGamepad);
})();
