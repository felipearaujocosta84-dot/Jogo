/* Controles virtuais na tela (Android / toque): joystick + botões, com suporte a 1 ou 2 jogadores. */
(function () {
  const T = G.toque = { ativo: false, botoesSup: [] };
  const raiz = () => document.getElementById('controles-toque');

  const BOTOES = [
    { a: 'atq', rot: 'ATQ', sub: 'soco/chute', cls: 'atq' },
    { a: 'arma', rot: 'ARMA', sub: 'pesado', cls: 'arma' },
    { a: 'esp', rot: 'ESP', sub: 'poder', cls: 'esp' },
    { a: 'def', rot: 'DEF', sub: 'defesa', cls: 'def' },
    { a: 'desv', rot: 'ESQ', sub: 'esquiva', cls: 'esq' },
    { a: 'sup', rot: 'SUPER', sub: '', cls: 'sup' }
  ];

  function criarJoystick(cont, jogador, x, y, tam) {
    const j = document.createElement('div');
    j.className = 'joystick';
    Object.assign(j.style, { width: tam + 'px', height: tam + 'px', left: x + 'px', bottom: y + 'px' });
    const pino = document.createElement('div'); pino.className = 'pino'; j.appendChild(pino);
    cont.appendChild(j);
    let id = null, cx = 0, cy = 0;
    const estado = G.entrada.toque[jogador];
    function mover(e) {
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const raio = tam / 2, dist = Math.min(1, Math.hypot(dx, dy) / raio);
      const ang = Math.atan2(dy, dx);
      pino.style.transform = `translate(${Math.cos(ang) * dist * raio * 0.6}px, ${Math.sin(ang) * dist * raio * 0.6}px)`;
      const nx = dx / raio, ny = dy / raio;
      estado.esquerda = nx < -0.32; estado.direita = nx > 0.32;
      estado.cima = ny < -0.55; estado.baixo = ny > 0.6;
      estado.correr = Math.abs(nx) > 0.92;
    }
    function soltar() {
      id = null; pino.style.transform = '';
      estado.esquerda = estado.direita = estado.cima = estado.baixo = estado.correr = false;
    }
    cont.addEventListener('pointerdown', (e) => {
      if (id !== null || e.target.closest('.botao-toque')) return;
      id = e.pointerId;
      const r = j.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      // joystick flutuante: se tocar longe, reposiciona sob o dedo
      if (Math.hypot(e.clientX - cx, e.clientY - cy) > tam * 0.7) {
        const pr = cont.getBoundingClientRect();
        j.style.left = (e.clientX - pr.left - tam / 2) + 'px';
        j.style.bottom = (pr.bottom - e.clientY - tam / 2) + 'px';
        cx = e.clientX; cy = e.clientY;
      }
      try { cont.setPointerCapture(e.pointerId); } catch (err) { /* ignora */ }
      mover(e); e.preventDefault();
    });
    cont.addEventListener('pointermove', (e) => { if (e.pointerId === id) mover(e); });
    cont.addEventListener('pointerup', (e) => { if (e.pointerId === id) soltar(); });
    cont.addEventListener('pointercancel', (e) => { if (e.pointerId === id) soltar(); });
  }

  function criarBotao(cont, jogador, def, x, y, tam) {
    const b = document.createElement('div');
    b.className = 'botao-toque ' + def.cls;
    b.innerHTML = def.rot + (def.sub ? `<small style="font-size:7px;opacity:.75;font-weight:600">${def.sub}</small>` : '');
    Object.assign(b.style, { width: tam + 'px', height: tam + 'px', right: x + 'px', bottom: y + 'px', fontSize: Math.max(9, tam * 0.2) + 'px' });
    const estado = G.entrada.toque[jogador];
    const ids = new Set();
    const solta = (e) => { ids.delete(e.pointerId); if (!ids.size) { estado[def.a] = false; b.classList.remove('apertado'); } };
    b.addEventListener('pointerdown', (e) => {
      ids.add(e.pointerId); estado[def.a] = true; b.classList.add('apertado'); G.entrada.pulso(jogador, def.a);
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignora */ }
      G.vibrar(8); e.preventDefault(); e.stopPropagation();
    });
    b.addEventListener('pointerup', solta); b.addEventListener('pointercancel', solta);
    cont.appendChild(b);
    if (def.a === 'sup') T.botoesSup[jogador] = b;
    return b;
  }

  T.montar = function (doisJogadores) {
    const r = raiz();
    r.innerHTML = ''; T.botoesSup = [];
    G.entrada.toque[0] = {}; G.entrada.toque[1] = {};
    const W = window.innerWidth, H = window.innerHeight;
    const u = Math.min(H / 5.2, W / 11);
    if (!doisJogadores) {
      const esq = document.createElement('div'); esq.className = 'lado-toque'; esq.style.left = '0'; esq.style.width = '45%';
      r.appendChild(esq);
      criarJoystick(esq, 0, u * 0.5, u * 0.4, u * 2.1);
      const dir = document.createElement('div'); dir.className = 'lado-toque'; dir.style.right = '0'; dir.style.width = '55%'; dir.style.top = 'auto'; dir.style.height = '100%';
      dir.style.pointerEvents = 'none';
      r.appendChild(dir);
      const t = u * 1.02, m = u * 0.22;
      const pos = [
        [m + t * 0.1, m + t * 0.05, t * 1.15],         // atq
        [m + t * 1.35, m, t],                             // arma
        [m + t * 0.15, m + t * 1.35, t],                  // esp
        [m + t * 2.45, m + t * 0.1, t * 0.9],             // def
        [m + t * 1.35, m + t * 1.15, t * 0.9],            // esq
        [m + t * 0.25, m + t * 2.5, t * 0.85]             // super
      ];
      BOTOES.forEach((d, i) => criarBotao(dir, 0, d, pos[i][0], pos[i][1], pos[i][2]));
    } else {
      // dois jogadores no mesmo aparelho: cada um usa uma metade da tela
      for (let j = 0; j < 2; j++) {
        const lado = document.createElement('div'); lado.className = 'lado-toque';
        lado.style.width = '50%'; lado.style[j === 0 ? 'left' : 'right'] = '0';
        r.appendChild(lado);
        const t = u * 0.78;
        criarJoystick(lado, j, u * 0.25, u * 0.3, u * 1.7);
        const pos = [[0, 0], [t * 1.05, 0], [0, t * 1.05], [t * 2.1, 0], [t * 1.05, t * 1.05], [t * 2.1, t * 1.05]];
        BOTOES.forEach((d, i) => criarBotao(lado, j, d, u * 0.2 + pos[i][0], u * 0.25 + pos[i][1], t));
      }
    }
    T.ativo = true;
  };

  T.mostrar = function (sim, doisJogadores) {
    const r = raiz(), p = document.getElementById('botao-pausa-toque');
    if (sim && G.usarToque()) {
      T.montar(doisJogadores);
      r.classList.remove('oculto'); p.classList.remove('oculto');
    } else {
      r.classList.add('oculto'); p.classList.add('oculto');
      r.innerHTML = ''; T.ativo = false;
      G.entrada.toque[0] = {}; G.entrada.toque[1] = {};
    }
  };

  T.atualizarEstado = function (b) {
    if (!T.ativo) return;
    b.lutadores.forEach((l, i) => {
      const bt = T.botoesSup[i];
      if (bt) bt.classList.toggle('inativo', l.ki < G.Lutador.CUSTO_SUPER);
    });
  };
})();
