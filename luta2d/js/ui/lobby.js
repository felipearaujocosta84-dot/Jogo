/* Lobby do multiplayer na Wi-Fi: criar sala (host) ou entrar pelo código/IP, escolher lutador,
   arena (o host escolhe), "Pronto!" e luta sincronizada; depois revanche ou volta ao lobby. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const R = G.rede;
  const P = () => window.PERSONAGENS;
  const ORDEM = () => window.ORDEM_PERSONAGENS;
  const COLS = 7;

  const L = G.lobby = {
    fase: 'inicio', meu: { id: null, pronto: false }, rival: { id: null, pronto: false },
    arena: 0, foco: 0, revanche: [false, false], naLuta: false, rounds: 3, tempo: 99
  };
  const eu = () => (R.papel === 'host' ? 0 : 1);

  function tela() { return document.getElementById('tela-rede'); }
  function status(txt, erro) {
    const s = $('#rede-status');
    if (s) { s.textContent = txt || ''; s.classList.toggle('erro', !!erro); s.dataset.auto = ''; }
  }

  /* ---------- montagem ---------- */
  function montar() {
    const t = tela();
    t.innerHTML = `
      <h2 class="cabecalho">JOGAR NA WI-FI</h2>
      <div id="rede-inicio" class="rede-inicio">
        <p class="rede-dica">Os dois aparelhos precisam estar <b>na mesma rede Wi-Fi</b> (ou um ligado ao roteador/ponto de acesso do outro). <b>Não precisa de internet.</b></p>
        <div class="rede-colunas">
          <div class="rede-cartao">
            <h3>Criar sala</h3>
            <p>Este aparelho vira o <b>host</b> (Jogador 1).</p>
            <button class="opcao" id="rede-criar">Criar sala</button>
            <div id="rede-minha-sala" class="rede-codigo" hidden></div>
          </div>
          <div class="rede-cartao">
            <h3>Entrar na sala</h3>
            <p>Digite o <b>código</b> (ou o IP) que aparece no outro aparelho.</p>
            <input id="rede-campo" type="text" inputmode="decimal" autocomplete="off" maxlength="15" placeholder="ex.: 293">
            <button class="opcao" id="rede-entrar">Entrar</button>
          </div>
        </div>
      </div>
      <div id="rede-lobby" class="rede-lobby" hidden>
        <div class="rede-jogadores">
          <div class="rede-jogador" id="rede-j0"><img alt=""><div><span class="tag"></span><b class="nome">?</b><i class="estado"></i></div></div>
          <div class="rede-vs">VS</div>
          <div class="rede-jogador" id="rede-j1"><img alt=""><div><span class="tag"></span><b class="nome">?</b><i class="estado"></i></div></div>
        </div>
        <div class="rede-grade" id="rede-grade"></div>
        <div class="rede-linha">
          <button class="opcao rede-seta" id="rede-arena-ant">◀</button>
          <span class="rede-arena" id="rede-arena"></span>
          <button class="opcao rede-seta" id="rede-arena-prox">▶</button>
          <button class="opcao" id="rede-pronto">Pronto!</button>
        </div>
      </div>
      <p id="rede-status" class="rede-status"></p>
      <div class="barra-inferior">
        <button class="botao-voltar" id="rede-voltar">◀ Sair</button>
        <span id="rede-info"></span>
        <span></span>
      </div>`;
    $('#rede-criar').onclick = () => { G.audio.tocar('confirmar'); status('Abrindo a sala...'); R.criarSala(); };
    const entrar = () => {
      const v = $('#rede-campo').value;
      if (!v.trim()) { status('Digite o código da sala.', true); $('#rede-campo').focus(); return; }
      G.audio.tocar('confirmar'); $('#rede-campo').blur(); R.entrar(v);
    };
    $('#rede-entrar').onclick = entrar;
    $('#rede-campo').addEventListener('confirmar', entrar);
    $('#rede-voltar').onclick = sair;
    $('#rede-arena-ant').onclick = () => mudarArena(-1);
    $('#rede-arena-prox').onclick = () => mudarArena(1);
    $('#rede-pronto').onclick = alternarPronto;
    const g = $('#rede-grade');
    ORDEM().forEach((id, i) => {
      const c = document.createElement('div');
      c.className = 'rede-carta'; c.dataset.i = i;
      c.innerHTML = `<img src="${G.sprites.retratoSrc(id)}" alt=""><span>${P()[id].nome}</span>`;
      c.onclick = () => { L.foco = i; escolher(id); };
      g.appendChild(c);
    });
  }

  /* ---------- abrir / sair ---------- */
  L.abrir = function (msg, erro) {
    if (!tela().dataset.montado) { montar(); tela().dataset.montado = '1'; }
    R.aoEvento = evento;
    G.fundoMenu.ativo = true;
    if (R.conectado) mostrarLobby(); else mostrarInicio();
    G.menus.mostrar('rede');
    status(msg || (R.conectado ? '' : ''), erro);
  };
  function mostrarInicio() {
    L.fase = 'inicio';
    $('#rede-inicio').hidden = false; $('#rede-lobby').hidden = true;
    $('#rede-minha-sala').hidden = true;
    $('#rede-info').textContent = R.temNativo() ? 'Porta ' + R.PORTA + ' · TCP' : 'Navegador: abra o jogo em outra aba para testar';
  }
  function mostrarLobby() {
    L.fase = 'lobby';
    $('#rede-inicio').hidden = true; $('#rede-lobby').hidden = false;
    L.meu.pronto = false; L.rival.pronto = false; L.revanche = [false, false];
    if (!L.meu.id) L.meu.id = ORDEM()[Math.min(L.foco, ORDEM().length - 1)];
    L.foco = Math.max(0, ORDEM().indexOf(L.meu.id));
    R.enviar({ t: 'escolha', id: L.meu.id });
    R.enviar({ t: 'pronto', v: false });
    if (R.papel === 'host') R.enviar({ t: 'arena', i: L.arena });
    $('#rede-info').textContent = R.papel === 'host' ? 'Você é o HOST (Jogador 1) · sala ' + R.codigo : 'Você é o Jogador 2 · conectado';
    atualizarLobby();
  }
  function sair() {
    G.audio.tocar('voltar');
    R.fechar();
    L.meu.pronto = false; L.rival = { id: null, pronto: false };
    G.menus.voltarTitulo();
  }

  /* ---------- eventos da rede ---------- */
  function evento(tipo, d) {
    if (tipo === 'sala') {
      const s = $('#rede-minha-sala');
      s.hidden = false;
      s.innerHTML = R.temNativo()
        ? `Código da sala: <b>${d.codigo}</b><small>IP: ${d.ip || '—'} · porta ${R.PORTA}</small>`
        : `Código da sala: <b>${d.codigo}</b><small>(teste no navegador: use este código em outra aba)</small>`;
      if (R.temNativo() && !d.ip) status('Sala aberta, mas este aparelho não parece estar numa Wi-Fi. Ligue a Wi-Fi ou o ponto de acesso.', true);
      else status('Sala aberta! Esperando o outro jogador entrar...');
    } else if (tipo === 'procurando') {
      status('Procurando a sala (' + d + ')...');
    } else if (tipo === 'conectado') {
      G.audio.tocar('confirmar');
      R.enviar({ t: 'ola', v: R.VERSAO, n: ORDEM().length });
      status('Conectado! Escolham seus lutadores.');
      if (G.menus.tela === 'rede') mostrarLobby();
    } else if (tipo === 'erro') {
      status(d, true);
    } else if (tipo === 'desconectado') {
      caiu(d);
    } else if (tipo === 'msg') mensagem(d);
  }

  function caiu(txt) {
    const estavaNaLuta = !!(G.batalha && G.batalha.rede);
    if (estavaNaLuta) { G.batalha = null; G.pausado = false; G.toque.mostrar(false); }
    R.encerrarPartida();
    L.naLuta = false; L.rival = { id: null, pronto: false };
    if (G.menus.tela !== 'rede' || estavaNaLuta || L.fase === 'lobby') L.abrir(txt, true);
    else { mostrarInicio(); status(txt, true); }
  }

  function mensagem(m) {
    switch (m.t) {
      case 'ola':
        if (m.v !== R.VERSAO || m.n !== ORDEM().length) status('Atenção: os aparelhos estão com versões diferentes do jogo. Instale o mesmo APK nos dois.', true);
        break;
      case 'escolha': if (P()[m.id]) { L.rival.id = m.id; L.rival.pronto = false; atualizarLobby(); } break;
      case 'pronto': L.rival.pronto = !!m.v; atualizarLobby(); verificarInicio(); break;
      case 'arena': if (R.papel !== 'host') { L.arena = m.i; atualizarLobby(); } break;
      case 'iniciar': if (R.papel !== 'host') comecar(m); break;
      case 'sairLuta':
        if (G.batalha && G.batalha.rede) { encerrarLutaLocal(); L.abrir('O oponente saiu da luta.'); }
        break;
      case 'revanche':
        L.revanche[1 - eu()] = true;
        if (G.menus.tela === 'resultado') status('', false), avisoResultado('O oponente quer revanche!');
        verificarRevanche();
        break;
      case 'lobby':
        if (!L.naLuta && G.menus.tela === 'resultado') L.abrir('O oponente voltou para o lobby.');
        break;
    }
  }

  /* ---------- lobby ---------- */
  function escolher(id) {
    if (L.meu.pronto) return;
    L.meu.id = id; G.audio.tocar('menu');
    R.enviar({ t: 'escolha', id });
    atualizarLobby();
  }
  function mudarArena(d) {
    if (R.papel !== 'host') { status('Só o host escolhe a arena.'); return; }
    if (L.meu.pronto) return;
    const n = window.ARENAS.length;
    L.arena = (L.arena + d + n) % n; G.audio.tocar('menu');
    R.enviar({ t: 'arena', i: L.arena });
    atualizarLobby();
  }
  function alternarPronto() {
    if (!R.conectado) return;
    L.meu.pronto = !L.meu.pronto;
    G.audio.tocar(L.meu.pronto ? 'confirmar' : 'voltar');
    R.enviar({ t: 'pronto', v: L.meu.pronto });
    atualizarLobby();
    verificarInicio();
  }
  function atualizarLobby() {
    if (L.fase !== 'lobby') return;
    const ids = eu() === 0 ? [L.meu.id, L.rival.id] : [L.rival.id, L.meu.id];
    const prontos = eu() === 0 ? [L.meu.pronto, L.rival.pronto] : [L.rival.pronto, L.meu.pronto];
    [0, 1].forEach((j) => {
      const el = $('#rede-j' + j), id = ids[j];
      $('img', el).src = id ? G.sprites.retratoSrc(id) : '';
      $('img', el).style.visibility = id ? 'visible' : 'hidden';
      $('.tag', el).textContent = (j === 0 ? 'J1 · HOST' : 'J2') + (j === eu() ? ' · VOCÊ' : '');
      $('.nome', el).textContent = id ? P()[id].nome : 'escolhendo...';
      $('.estado', el).textContent = prontos[j] ? 'PRONTO!' : (j === eu() ? 'escolha e aperte Pronto' : 'escolhendo...');
      el.classList.toggle('pronto', !!prontos[j]);
      el.classList.toggle('eu', j === eu());
      if (id) el.style.setProperty('--cor', P()[id].cor);
    });
    document.querySelectorAll('.rede-carta').forEach((c, i) => {
      const id = ORDEM()[i];
      c.classList.toggle('minha', id === L.meu.id);
      c.classList.toggle('rival', id === L.rival.id);
      c.classList.toggle('foco', i === L.foco && L.area === 'grade');
    });
    const a = window.ARENAS[L.arena];
    $('#rede-arena').textContent = 'Arena: ' + a.nome + (R.papel === 'host' ? '' : ' (o host escolhe)');
    G.fundoMenu.arena = a.id;
    $('#rede-pronto').textContent = L.meu.pronto ? 'Cancelar' : 'Pronto!';
    $('#rede-arena-ant').hidden = $('#rede-arena-prox').hidden = R.papel !== 'host';
    ['rede-arena-ant', 'rede-arena-prox', 'rede-pronto'].forEach((b, i) => $('#' + b).classList.toggle('foco', L.area === 'botoes' && L.focoBotao === i));
    // mensagens automáticas não apagam avisos (ex.: "o oponente saiu da luta")
    const auto = (t) => { const s = $('#rede-status'); if (!s.textContent || s.dataset.auto) { status(t); s.dataset.auto = t ? '1' : ''; } };
    if (L.meu.pronto && !L.rival.pronto) auto('Esperando o oponente ficar pronto...');
    else if (!L.meu.pronto && L.rival.pronto) auto('O oponente está pronto!');
    else auto('');
  }
  function verificarInicio() {
    if (R.papel !== 'host' || !L.meu.pronto || !L.rival.pronto || !L.meu.id || !L.rival.id) return;
    const m = { t: 'iniciar', p1: L.meu.id, p2: L.rival.id, arena: window.ARENAS[L.arena].id,
      semente: Math.floor(Math.random() * 2147483647), rounds: G.config.rounds, tempo: G.config.tempoRound };
    R.enviar(m);
    comecar(m);
  }

  /* ---------- luta ---------- */
  function comecar(m) {
    L.naLuta = true; L.revanche = [false, false];
    L.ultimo = m;
    const P2 = R.novaPartida(eu());
    status('');
    const rot = eu() === 0 ? ['VOCÊ · J1', 'RIVAL · J2'] : ['RIVAL · J1', 'VOCÊ · J2'];
    G.menus.iniciarLuta({ p1: m.p1, p2: m.p2, arena: m.arena, modo: 'versus', cpu: [null, null], rede: { eu: eu() },
      controles: P2.ctrls, semente: m.semente, rounds: m.rounds, tempoRound: m.tempo, rotulos: rot }, resultado, 'WI-FI LOCAL');
  }
  function encerrarLutaLocal() {
    G.batalha = null; G.pausado = false; G.toque.mostrar(false); G.fundoMenu.ativo = true;
    R.encerrarPartida(); L.naLuta = false;
    L.meu.pronto = false; L.rival.pronto = false;
  }
  L.sairDaLuta = function () {
    R.enviar({ t: 'sairLuta' });
    encerrarLutaLocal();
    L.abrir('Você saiu da luta.');
  };
  function avisoResultado(txt) {
    const el = document.querySelector('#tela-resultado .resultado-estat');
    if (!el) return;
    let a = el.querySelector('.aviso-rede');
    if (!a) { a = document.createElement('div'); a.className = 'aviso-rede'; el.appendChild(a); }
    a.textContent = txt;
  }
  function resultado(r) {
    R.encerrarPartida(); L.naLuta = false;
    const m = L.ultimo, v = r.vencedor >= 0 ? r.vencedor : 0;
    const id = v === 0 ? m.p1 : m.p2;
    const titulo = r.vencedor < 0 ? 'EMPATE!' : (v === eu() ? 'VITÓRIA!' : 'DERROTA...');
    const extra = R.desincronias ? `<br><small>Ajustes de sincronia: ${R.desincronias}</small>` : '';
    G.menus.telaResultado(id, titulo, P()[id].frases.vitoria, `<b>${P()[id].nome}</b> (J${v + 1})<br>` + G.menus.estatHTML(r, v) + extra, [
      ['Revanche', () => { L.revanche[eu()] = true; R.enviar({ t: 'revanche' }); avisoResultado(L.revanche[1 - eu()] ? 'Começando...' : 'Esperando o oponente aceitar a revanche...'); verificarRevanche(); }],
      ['Voltar ao lobby', () => { R.enviar({ t: 'lobby' }); L.abrir(); }],
      ['Sair da sala', sair]
    ]);
    if (!R.conectado) avisoResultado('O outro aparelho desconectou.');
  }
  function verificarRevanche() {
    if (R.papel !== 'host' || !L.revanche[0] || !L.revanche[1] || !L.ultimo || L.naLuta) return;
    const m = Object.assign({}, L.ultimo, { semente: Math.floor(Math.random() * 2147483647) });
    R.enviar(m);
    comecar(m);
  }

  /* ---------- controle / teclado ---------- */
  L.area = 'grade'; L.focoBotao = 2;
  L.acaoMenu = function (acao) {
    if (acao === 'voltar') {
      if (L.fase === 'lobby' && L.meu.pronto) { alternarPronto(); return; }
      sair(); return;
    }
    if (L.fase === 'inicio') {
      const lista = [$('#rede-criar'), $('#rede-campo'), $('#rede-entrar'), $('#rede-voltar')];
      L.focoInicio = L.focoInicio || 0;
      if (['cima', 'esquerda'].includes(acao)) L.focoInicio = (L.focoInicio + lista.length - 1) % lista.length;
      if (['baixo', 'direita'].includes(acao)) L.focoInicio = (L.focoInicio + 1) % lista.length;
      lista.forEach((b, i) => b.classList.toggle('foco', i === L.focoInicio));
      if (['cima', 'baixo', 'esquerda', 'direita'].includes(acao)) G.audio.tocar('menu');
      if (acao === 'ok') { const b = lista[L.focoInicio]; if (b.tagName === 'INPUT') b.focus(); else b.click(); }
      return;
    }
    const n = ORDEM().length;
    if (L.area === 'grade') {
      if (acao === 'esquerda') L.foco = (L.foco + n - 1) % n;
      if (acao === 'direita') L.foco = (L.foco + 1) % n;
      if (acao === 'cima') L.foco = Math.max(0, L.foco - COLS);
      if (acao === 'baixo') { if (L.foco + COLS < n) L.foco += COLS; else { L.area = 'botoes'; L.focoBotao = 2; } }
      if (acao === 'ok') { escolher(ORDEM()[L.foco]); L.area = 'botoes'; L.focoBotao = 2; }
      if (acao === 'pausa') alternarPronto();
    } else {
      const disp = R.papel === 'host' ? [0, 1, 2] : [2];
      let k = disp.indexOf(L.focoBotao); if (k < 0) k = disp.length - 1;
      if (acao === 'esquerda') L.focoBotao = disp[(k + disp.length - 1) % disp.length];
      if (acao === 'direita') L.focoBotao = disp[(k + 1) % disp.length];
      if (acao === 'cima') L.area = 'grade';
      if (acao === 'ok' || acao === 'pausa') {
        if (L.focoBotao === 0) mudarArena(-1); else if (L.focoBotao === 1) mudarArena(1); else alternarPronto();
      }
    }
    if (['cima', 'baixo', 'esquerda', 'direita'].includes(acao)) G.audio.tocar('menu');
    atualizarLobby();
    const f = document.querySelector('.rede-carta.foco');
    if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' });
  };
})();
