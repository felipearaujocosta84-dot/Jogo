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
    gamepadAnterior: []
  };

  /* ---------- Controles (gamepad) ----------
     Botões no padrão "standard" (Xbox): 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Select/Back, 9 Start,
     12-15 direcional. No APK, a Activity lê o controle nativamente (Bluetooth/USB) e chama E.padNativo*;
     no navegador usa-se a Gamepad API. O 1º controle (slot 0) é o Jogador 1, o 2º é o Jogador 2. */
  const BOTAO_ACAO = { 0: 'atq', 2: 'arma', 1: 'esp', 3: 'sup', 4: 'def', 5: 'def', 6: 'desv', 7: 'desv', 9: 'pausa',
    12: 'cima', 13: 'baixo', 14: 'esquerda', 15: 'direita' };
  const BOTAO_MENU = { 0: 'ok', 1: 'voltar', 8: 'voltar', 9: 'pausa', 12: 'cima', 13: 'baixo', 14: 'esquerda', 15: 'direita' };
  const nativos = []; // slot -> { b: {indice: true}, x, y }
  E.nativoAtivo = false;

  function padsApi() {
    if (E.nativoAtivo || !navigator.getGamepads) return [];
    let l = [];
    try { l = Array.from(navigator.getGamepads() || []).filter((p) => p && p.connected !== false); } catch (e) { l = []; }
    return l;
  }
  function estadoPad(slot) { // -> { b: {i: bool}, x, y } ou null
    if (E.nativoAtivo) return nativos[slot] || null;
    const p = padsApi()[slot];
    if (!p) return null;
    const b = {};
    p.buttons.forEach((bt, i) => { if (bt && (bt.pressed || bt.value > 0.5)) b[i] = true; });
    return { b, x: p.axes[0] || 0, y: p.axes[1] || 0 };
  }
  E.padsConectados = function () { return E.nativoAtivo ? nativos.filter(Boolean).length : padsApi().length; };

  function lerGamepad(slot) {
    const p = estadoPad(slot);
    if (!p) return {};
    const r = {};
    for (const i in p.b) if (p.b[i] && BOTAO_ACAO[i]) r[BOTAO_ACAO[i]] = true;
    if (p.x < -0.4) r.esquerda = true;
    if (p.x > 0.4) r.direita = true;
    if (p.y < -0.6) r.cima = true;
    if (p.y > 0.6) r.baixo = true;
    return r;
  }
  // jogador controlado por um slot de controle (vs CPU: todos os controles comandam o Jogador 1)
  function jogadorDoSlot(slot) {
    if (E.jogadorRede !== undefined && E.jogadorRede !== null) return E.jogadorRede; // partida na Wi-Fi: controles locais = meu lutador
    return E.modoUnico ? 0 : Math.min(slot, 1);
  }
  E.jogadorDoSlot = jogadorDoSlot;

  function usouControle() {
    if (G.padEmUso) return;
    G.padEmUso = true;
    // com controle, os botões de toque somem (se a opção estiver em "automático")
    if (G.config.controlesToque !== 'sim' && G.toque && G.toque.ativo) G.toque.mostrar(false);
  }
  function acaoMenuBotao(i) {
    let a = BOTAO_MENU[i];
    if (a === 'pausa' && !G.batalha && !(G.menus && G.menus.tela === 'pausa')) a = 'ok'; // Start confirma nos menus
    return a;
  }

  // ---- ponte nativa (chamada pela MainActivity) ----
  E.padNativoBotao = function (slot, i, apertado) {
    E.nativoAtivo = true;
    const p = nativos[slot] || (nativos[slot] = { b: {}, x: 0, y: 0 });
    const antes = !!p.b[i];
    p.b[i] = !!apertado;
    if (apertado && !antes) {
      usouControle();
      G.audio && G.audio.iniciar();
      const a = BOTAO_ACAO[i];
      if (a && G.batalha && !G.pausado) pulsos[jogadorDoSlot(slot)][a] = true;
      const m = acaoMenuBotao(i);
      if (m && (!G.batalha || G.pausado)) emitirMenu(m, slot); // na luta, os botões vão para o lutador
    }
  };
  E.padNativoEixos = function (slot, x, y) {
    E.nativoAtivo = true;
    const p = nativos[slot] || (nativos[slot] = { b: {}, x: 0, y: 0 });
    const dir = (v, lim) => (v < -lim ? -1 : v > lim ? 1 : 0);
    const ax = dir(p.x, 0.5), ay = dir(p.y, 0.5);
    p.x = x; p.y = y;
    const nx = dir(x, 0.5), ny = dir(y, 0.5);
    if (nx && nx !== ax) { usouControle(); emitirMenu(nx < 0 ? 'esquerda' : 'direita', slot); }
    if (ny && ny !== ay) { usouControle(); emitirMenu(ny < 0 ? 'cima' : 'baixo', slot); }
  };
  E.padNativoConexao = function (slot, conectado, nome) {
    E.nativoAtivo = true;
    if (!conectado) nativos[slot] = null;
    else if (!nativos[slot]) nativos[slot] = { b: {}, x: 0, y: 0 };
    avisarControle(slot, conectado, nome);
  };

  function avisarControle(slot, conectado, nome) {
    let el = document.getElementById('aviso-controle');
    if (!el) { el = document.createElement('div'); el.id = 'aviso-controle'; document.body.appendChild(el); }
    el.textContent = (conectado ? '🎮 Controle ' + (slot + 1) + ' conectado' : '🎮 Controle ' + (slot + 1) + ' desconectado') +
      (nome ? ' — ' + String(nome).slice(0, 32) : '');
    el.classList.add('visivel');
    clearTimeout(avisarControle.t);
    avisarControle.t = setTimeout(() => el.classList.remove('visivel'), 2600);
  }
  window.addEventListener('gamepadconnected', (e) => { if (!E.nativoAtivo) avisarControle(padsApi().indexOf(e.gamepad) >= 0 ? padsApi().indexOf(e.gamepad) : 0, true, e.gamepad.id); });
  window.addEventListener('gamepaddisconnected', () => { if (!E.nativoAtivo) avisarControle(0, false, ''); });

  // ---- vibração do controle ao tomar dano ----
  E.vibrarJogador = function (jogador, ms, forca) {
    if (!G.config.vibracao) return;
    const n = Math.max(E.padsConectados(), E.nativoAtivo ? nativos.length : 0);
    for (let slot = 0; slot < Math.max(n, 2); slot++) {
      if (jogadorDoSlot(slot) !== jogador) continue;
      if (E.nativoAtivo) {
        if (nativos[slot] && window.LaminasApp && LaminasApp.vibrarControle) {
          try { LaminasApp.vibrarControle(slot, ms, Math.round(G.util.clamp(forca, 0.05, 1) * 255)); } catch (e) { /* ignora */ }
        }
      } else {
        const p = padsApi()[slot], va = p && p.vibrationActuator;
        if (va && va.playEffect) {
          try { va.playEffect('dual-rumble', { duration: ms, strongMagnitude: forca, weakMagnitude: Math.min(1, forca + 0.2) }).catch(() => {}); } catch (e) { /* ignora */ }
        }
      }
    }
  };

  function lerTeclado(mapa) {
    const r = {};
    for (const k in mapa) if (teclasAtivas.has(k)) r[mapa[k]] = true;
    return r;
  }

  E.pulso = function (jogador, acao) { pulsos[jogador][acao] = true; };
  E.limparPulsos = function () { pulsos[0] = {}; pulsos[1] = {}; };

  E.atualizar = function () {
    if (E.emRede) return; // na partida pela Wi-Fi a entrada local é amostrada por G.rede (E.amostrarLocal)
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

  /* Partida pela Wi-Fi: junta teclado, controles e toque num só estado (o "meu lutador") */
  E.Controle = Controle;
  E.amostrarLocal = function () {
    const s = {};
    const fontes = [lerTeclado(TECLAS[0]), lerTeclado(TECLAS[1]), toque[0], toque[1], pulsos[0], pulsos[1]];
    for (let i = 0; i < 4; i++) fontes.push(lerGamepad(i));
    fontes.forEach((f) => { for (const a in f) if (f[a]) s[a] = true; });
    pulsos[0] = {}; pulsos[1] = {};
    return s;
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
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { // digitando (código da sala)
      if (e.key === 'Enter') e.target.dispatchEvent(new Event('confirmar'));
      return;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Backspace'].includes(e.code)) e.preventDefault();
    G.audio.iniciar();
    const pausadoAntes = G.pausado; // a tecla que tirou da pausa não pode pausar de novo
    if (!e.repeat && MENU_TECLAS[e.code]) emitirMenu(MENU_TECLAS[e.code], JOGADOR_TECLA[e.code] || 0);
    teclasAtivas.add(e.code);
    if (!e.repeat && G.batalha && !G.pausado && !pausadoAntes) for (let j = 0; j < 2; j++) if (TECLAS[j][e.code]) pulsos[j][TECLAS[j][e.code]] = true;
  });
  window.addEventListener('keyup', (e) => teclasAtivas.delete(e.code));
  window.addEventListener('blur', () => teclasAtivas.clear());

  // Navegação de menu e "apertos rápidos" pela Gamepad API (navegador)
  function pollGamepadApi() {
    if (!E.nativoAtivo) {
      const pads = padsApi();
      for (let slot = 0; slot < pads.length && slot < 4; slot++) {
        const g = estadoPad(slot), ant = E.gamepadAnterior[slot] || { b: {}, x: 0, y: 0 };
        if (!g) continue;
        for (const i in g.b) {
          if (g.b[i] && !ant.b[i]) {
            usouControle();
            const m = acaoMenuBotao(+i);
            if (m) emitirMenu(m, slot);
          }
        }
        const d = (v, l) => (v < -l ? -1 : v > l ? 1 : 0);
        if (d(g.x, 0.5) && d(g.x, 0.5) !== d(ant.x, 0.5)) { usouControle(); emitirMenu(g.x < 0 ? 'esquerda' : 'direita', slot); }
        if (d(g.y, 0.5) && d(g.y, 0.5) !== d(ant.y, 0.5)) { usouControle(); emitirMenu(g.y < 0 ? 'cima' : 'baixo', slot); }
        E.gamepadAnterior[slot] = g;
      }
    }
    requestAnimationFrame(pollGamepadApi);
  }
  requestAnimationFrame(pollGamepadApi);
})();
