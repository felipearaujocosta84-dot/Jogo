/* Menus e fluxo dos modos de jogo: título, seleção, arenas, VS, história, arcade, resultado, configurações e pausa. */
(function () {
  const U = G.util;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const P = () => window.PERSONAGENS;
  const ORDEM = () => window.ORDEM_PERSONAGENS;
  const NIVEIS = ['Fácil', 'Normal', 'Difícil'];

  const M = G.menus = { tela: null, pilha: [], fluxo: {}, foco: 0, cenaAtiva: null };

  /* ---------- Gerência de telas ---------- */
  M.mostrar = function (id, semPilha) {
    $$('.tela').forEach((t) => t.classList.remove('ativa'));
    if (id) {
      const t = document.getElementById('tela-' + id);
      t.classList.add('ativa');
      if (!semPilha && M.tela && M.tela !== id && !['vs', 'cena', 'carregando'].includes(M.tela)) M.pilha.push(M.tela);
    }
    M.tela = id; M.foco = 0;
    M.atualizarFoco();
  };
  M.voltar = function () {
    G.audio.tocar('voltar');
    if (M.tela === 'pausa') { M.continuar(); return; }
    if (M.retornoPausa && (M.tela === 'config' || M.tela === 'comandos')) { M.retornoPausa = false; M.mostrar('pausa', true); return; }
    const ant = M.pilha.pop();
    M.mostrar(ant || 'titulo', true);
    if ((ant || 'titulo') === 'titulo') { M.pilha = []; G.fundoMenu.ativo = true; }
  };

  function focaveis() {
    const t = document.getElementById('tela-' + M.tela);
    if (!t) return [];
    return $$('.opcao, .config-item', t).filter((e) => !e.hidden);
  }
  M.atualizarFoco = function () {
    const lista = focaveis();
    lista.forEach((e, i) => e.classList.toggle('foco', i === M.foco));
  };

  /* ---------- Fundo animado dos menus ---------- */
  G.fundoMenu = { ativo: true, arena: 'cidadela', x: 300, dir: 1 };

  /* ---------- Título ---------- */
  function montarTitulo() {
    // grupo de heróis à direita (retratos originais com contorno vermelho), do fundo para a frente
    // (arte montada por tools/montar_titulo.py a partir dos retratos dos personagens)
    $('#titulo-fundo').innerHTML = '<img src="assets/titulo/herois.png" alt="">';
    $('#dica-titulo').innerHTML = G.ehToque ? 'Toque para selecionar' : '<span class="botao-a">A</span> / ENTER  Selecionar';
    // "Sair do jogo" só aparece no app Android (onde há como fechar o jogo)
    $('#opcao-sair').hidden = !(window.LaminasApp && window.LaminasApp.sair);
    $$('#menu-principal .opcao').forEach((b, i) => {
      b.onclick = () => acaoTitulo(b.dataset.acao);
      b.onpointerenter = () => { if (M.tela === 'titulo' && M.foco !== i) { M.foco = i; M.atualizarFoco(); G.audio.tocar('menu'); } };
    });
  }
  function acaoTitulo(a) {
    G.audio.iniciar(); G.audio.tocar('confirmar');
    if (a === 'sair') { if (window.LaminasApp) window.LaminasApp.sair(); return; }
    if (a === 'config') { montarConfig(); M.mostrar('config'); return; }
    if (a === 'comandos') { montarComandos(); M.mostrar('comandos'); return; }
    if (a === 'rede') { G.lobby.abrir(); return; }
    M.fluxo = { modo: a };
    abrirSelecao();
  }

  /* ---------- Seleção de personagens ---------- */
  const SEL = { cursor: [0, 8], travado: [false, false], etapa: 0 };
  const colunasSelecao = () => (ORDEM().length > 12 ? 5 : 3);
  function abrirSelecao() {
    const modo = M.fluxo.modo;
    SEL.cursor = [0, ORDEM().length - 1]; SEL.travado = [false, false]; SEL.etapa = 0;
    SEL.doisJogadores = modo === 'versus-2p';
    SEL.precisaP2 = modo === 'versus-cpu' || modo === 'versus-2p' || modo === 'treino';
    const grade = $('#grade-personagens');
    grade.innerHTML = '';
    grade.classList.toggle('grande', colunasSelecao() === 5);
    ORDEM().forEach((id, i) => {
      const c = document.createElement('div');
      c.className = 'carta'; c.dataset.i = i;
      c.innerHTML = `<img src="${G.sprites.retratoSrc(id)}" alt=""><div class="rotulo">${P()[id].nome}</div>`;
      c.onclick = () => clicarCarta(i);
      grade.appendChild(c);
    });
    $('#painel-p2').style.visibility = SEL.precisaP2 ? 'visible' : 'hidden';
    $('#painel-p2 .tag-jogador').textContent = SEL.doisJogadores ? 'J2' : 'CPU';
    $('#selecao-ok').onclick = () => confirmarSelecao(SEL.doisJogadores && SEL.travado[0] ? 1 : SEL.etapa);
    $('#selecao-ok').disabled = false;
    atualizarSelecao();
    M.mostrar('selecao');
  }
  function jogadorAtual() {
    if (SEL.doisJogadores) return SEL.travado[0] ? 1 : 0;
    return SEL.etapa;
  }
  function clicarCarta(i) {
    G.audio.iniciar();
    const j = jogadorAtual();
    if (SEL.travado[j]) return;
    if (SEL.cursor[j] === i) { confirmarSelecao(j); return; }
    SEL.cursor[j] = i; G.audio.tocar('menu'); atualizarSelecao();
  }
  function moverCursor(j, dx, dy) {
    if (SEL.travado[j]) return;
    let c = SEL.cursor[j];
    const n = ORDEM().length, C = colunasSelecao(), linhas = Math.ceil(n / C);
    const col = c % C, lin = Math.floor(c / C);
    c = ((lin + dy + linhas) % linhas) * C + (col + dx + C) % C;
    if (c >= n) c = n - 1;
    SEL.cursor[j] = c; G.audio.tocar('menu'); atualizarSelecao();
  }
  function confirmarSelecao(j) {
    if (SEL.travado[j]) return;
    SEL.travado[j] = true; G.audio.tocar('confirmar');
    const id = ORDEM()[SEL.cursor[j]];
    const carta = $$('.carta')[SEL.cursor[j]];
    carta.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 250 });
    if (!SEL.doisJogadores && SEL.precisaP2 && j === 0) { SEL.etapa = 1; SEL.cursor[1] = (SEL.cursor[0] + 1) % ORDEM().length; }
    atualizarSelecao();
    const pronto = SEL.precisaP2 ? SEL.travado[0] && SEL.travado[1] : SEL.travado[0];
    if (pronto) {
      M.fluxo.p1 = ORDEM()[SEL.cursor[0]];
      M.fluxo.p2 = SEL.precisaP2 ? ORDEM()[SEL.cursor[1]] : null;
      setTimeout(posSelecao, 450);
    }
    void id;
  }
  function desfazerSelecao(j) {
    if (SEL.travado[j]) { SEL.travado[j] = false; if (!SEL.doisJogadores && j === 0) SEL.etapa = 0; atualizarSelecao(); G.audio.tocar('voltar'); return true; }
    if (!SEL.doisJogadores && SEL.etapa === 1) { SEL.etapa = 0; SEL.travado[0] = false; atualizarSelecao(); G.audio.tocar('voltar'); return true; }
    return false;
  }
  function atualizarSelecao() {
    const cartas = $$('.carta');
    cartas.forEach((c, i) => {
      c.className = 'carta';
      c.querySelectorAll('.marca').forEach((m) => m.remove());
      if (SEL.cursor[0] === i) { c.classList.add('cursor-p1'); c.insertAdjacentHTML('beforeend', '<span class="marca m1">J1</span>'); }
      if (SEL.precisaP2 && (SEL.etapa === 1 || SEL.doisJogadores) && SEL.cursor[1] === i) {
        c.classList.add('cursor-p2'); c.insertAdjacentHTML('beforeend', `<span class="marca m2">${SEL.doisJogadores ? 'J2' : 'CPU'}</span>`);
      }
    });
    preencherPainel($('#painel-p1'), ORDEM()[SEL.cursor[0]], SEL.travado[0]);
    if (SEL.precisaP2) preencherPainel($('#painel-p2'), (SEL.etapa === 1 || SEL.doisJogadores) ? ORDEM()[SEL.cursor[1]] : null, SEL.travado[1]);
    const modo = M.fluxo.modo;
    let titulo = 'ESCOLHA SEU GUERREIRO';
    if (!SEL.doisJogadores && SEL.etapa === 1) titulo = modo === 'treino' ? 'ESCOLHA O BONECO DE TREINO' : 'ESCOLHA O OPONENTE (CPU)';
    if (SEL.doisJogadores) titulo = SEL.travado[0] ? 'JOGADOR 2: ESCOLHA' : 'JOGADOR 1: ESCOLHA';
    $('#selecao-titulo').textContent = titulo;
    $('#selecao-dica').textContent = G.ehToque ? 'Toque duas vezes para confirmar' :
      (SEL.doisJogadores ? 'J1: WASD + J · J2: setas + Num1 (ou Delete)' : 'Setas/WASD para escolher · ENTER confirma · ESC volta');
  }
  /* prévia animada na seleção: lutadores com galeria passam por todas as animações das folhas */
  const PREVIA = new Map();
  function galeriaDe(id) {
    const p = P()[id];
    if (p.galeria) return p.galeria;
    // sem galeria pronta: agrupa os quadros "<animacao>_<n>" do atlas
    const grupos = {};
    for (const k of Object.keys(window.SPRITE_DATA[id].frames)) {
      const m = k.match(/^(.*)_(\d+)$/); if (!m) continue;
      (grupos[m[1]] = grupos[m[1]] || []).push([+m[2], k]);
    }
    return (p.galeria = Object.keys(grupos).sort().map((n) => [n, grupos[n].sort((a, b) => a[0] - b[0]).map((x) => x[1]), 7]));
  }
  function previa(el, id) {
    const ant = PREVIA.get(el);
    if (ant && ant.id === id) return;
    if (ant) cancelAnimationFrame(ant.raf);
    el.classList.remove('com-previa');
    PREVIA.delete(el);
    if (!id || !P()[id].tardio) return;
    const cv = $('.previa-anim', el), rot = $('.previa-nome', el), ctx = cv.getContext('2d');
    const est = { id, raf: 0, t0: performance.now() };
    PREVIA.set(el, est);
    G.sprites.garantir([id]).then(() => {
      if (PREVIA.get(el) !== est) return;
      el.classList.add('com-previa');
      const gal = galeriaDe(id);
      const durDe = (g) => Math.max(1300, g[1].length * g[2] * 16.7 * 2);
      const passo = (agora) => {
        if (PREVIA.get(el) !== est || M.tela !== 'selecao') { el.classList.remove('com-previa'); PREVIA.delete(el); return; }
        let ms = agora - est.t0, i = 0;
        const total = gal.reduce((s, g) => s + durDe(g), 0);
        ms %= total;
        while (ms >= durDe(gal[i])) { ms -= durDe(gal[i]); i++; }
        const [nome, qs, vel] = gal[i];
        const q = qs[Math.floor(ms / (vel * 16.7)) % qs.length];
        rot.textContent = nome.replace(/_/g, ' ');
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.imageSmoothingEnabled = false;
        if (G.sprites.pronto(id)) G.sprites.desenhar(ctx, id, q, 112, 234, { escala: 1.3 });
        est.raf = requestAnimationFrame(passo);
      };
      est.raf = requestAnimationFrame(passo);
    }).catch(() => {});
  }

  function preencherPainel(el, id, travado) {
    previa(el, id);
    const img = $('.retrato-grande', el);
    if (!id) { img.src = ''; $('.nome', el).textContent = '?'; $('.titulo-personagem', el).textContent = ''; $('.atributos', el).innerHTML = ''; return; }
    const p = P()[id];
    img.src = G.sprites.retratoSrc(id);
    img.style.filter = travado ? `drop-shadow(0 0 16px ${p.cor})` : '';
    $('.nome', el).textContent = p.nome;
    $('.titulo-personagem', el).textContent = p.nomeProprio + ' · ' + p.descricao;
    const at = p.atributos;
    $('.atributos', el).innerHTML = [['Força', at.forca], ['Velocidade', at.velocidade], ['Defesa', at.defesa], ['Poder', at.poder]]
      .map(([n, v]) => `<span>${n}</span><div class="barra"><i style="width:${v * 20}%"></i></div>`).join('');
  }
  function posSelecao() {
    const f = M.fluxo;
    if (f.modo === 'historia') return iniciarHistoria();
    if (f.modo === 'arcade') return iniciarArcade();
    abrirArenas();
  }

  /* ---------- Arenas ---------- */
  let arenaFoco = 0;
  function abrirArenas() {
    const g = $('#grade-arenas');
    g.innerHTML = '';
    window.ARENAS.forEach((a, i) => {
      const c = document.createElement('div');
      c.className = 'carta-arena opcao-arena';
      const cv = document.createElement('canvas');
      G.cenarios.miniatura(a.id, cv);
      c.appendChild(cv);
      c.insertAdjacentHTML('beforeend', `<div class="rotulo">${a.nome}</div>`);
      c.onclick = () => { if (arenaFoco === i) confirmarArena(); else { arenaFoco = i; focarArena(); G.audio.tocar('menu'); } };
      g.appendChild(c);
    });
    const casa = window.ARENAS.findIndex((a) => a.id === P()[M.fluxo.p1].arenaCasa);
    arenaFoco = Math.max(0, casa);
    $('#arena-ok').onclick = confirmarArena;
    focarArena();
    M.mostrar('arena');
  }
  function focarArena() {
    $$('.carta-arena').forEach((c, i) => c.classList.toggle('foco', i === arenaFoco));
    const a = window.ARENAS[arenaFoco];
    $('#arena-nome').textContent = a.nome + ' — ' + a.descricao;
    G.fundoMenu.arena = a.id;
  }
  function confirmarArena() {
    G.audio.tocar('confirmar');
    M.fluxo.arena = window.ARENAS[arenaFoco].id;
    const f = M.fluxo;
    const cpu = f.modo === 'versus-2p' ? [null, null] : [null, f.modo === 'treino' ? 0 : G.config.dificuldade];
    iniciarLuta({ p1: f.p1, p2: f.p2, arena: f.arena, modo: f.modo === 'treino' ? 'treino' : 'versus', cpu,
      rotulos: f.modo === 'versus-2p' ? ['JOGADOR 1', 'JOGADOR 2'] : ['JOGADOR 1', f.modo === 'treino' ? 'BONECO' : 'CPU · ' + NIVEIS[G.config.dificuldade].toUpperCase()] },
    (r) => resultadoVersus(r));
  }

  /* ---------- VS e início da luta ---------- */
  function telaVS(p1, p2, arena, titulo, depois, rotulos) {
    // apresentação estilo Dragon Ball Legends (js/ui/apresentacao.js); pulável por toque/clique/tecla
    M.mostrar('vs');
    M.pularApresentacao = G.apresentacao($('#tela-vs'), p1, p2, arena, titulo, rotulos, depois);
  }

  function iniciarLuta(op, aoTerminar, titulo) {
    const nomeP2 = op.chefe && op.chefe[1] ? { id: op.p2, nome: window.HISTORIA.chefe.nome } : op.p2;
    const carga = G.sprites.garantir([op.p1, op.p2]);
    telaVS(op.p1, nomeP2, op.arena, titulo, () => carga.then(() => {
      M.mostrar(null);
      G.fundoMenu.ativo = false;
      M.ultimaLuta = { op, aoTerminar, titulo };
      op.aoTerminar = (r) => {
        setTimeout(() => {
          G.batalha = null; G.toque.mostrar(false); G.fundoMenu.ativo = true; G.fundoMenu.arena = op.arena;
          aoTerminar(r);
        }, 400);
      };
      G.batalha = new G.Batalha(op);
      G.toque.mostrar(true, op.cpu[0] === null && op.cpu[1] === null && !op.rede);
    }).catch((e) => { console.error(e); M.mostrar('titulo'); }), op.rotulos);
  }
  M.reiniciarLuta = function () {
    const u = M.ultimaLuta; if (!u) return;
    G.batalha = null;
    const op = Object.assign({}, u.op);
    M.mostrar(null);
    op.aoTerminar = u.op.aoTerminar;
    G.sprites.garantir([op.p1, op.p2]).then(() => {
      G.batalha = new G.Batalha(op);
      G.toque.mostrar(true, op.cpu[0] === null && op.cpu[1] === null);
    });
  };

  // usados pelo lobby da Wi-Fi (js/ui/lobby.js)
  M.iniciarLuta = iniciarLuta;
  M.voltarTitulo = function () { voltarTitulo(); };
  M.focaveis = focaveis;

  /* ---------- Resultado ---------- */
  M.telaResultado = function () { return telaResultado.apply(null, arguments); };
  M.estatHTML = function (r, i) { return estatHTML(r, i); };
  function telaResultado(vencedorId, titulo, frase, estat, opcoes) {
    const t = $('#tela-resultado');
    $('.resultado-retrato', t).src = G.sprites.retratoSrc(vencedorId);
    $('.resultado-titulo', t).textContent = titulo;
    $('.resultado-frase', t).textContent = frase ? '“' + frase + '”' : '';
    $('.resultado-estat', t).innerHTML = estat || '';
    const menu = $('#menu-resultado', t);
    menu.innerHTML = '';
    opcoes.forEach(([rot, f]) => {
      const b = document.createElement('button'); b.className = 'opcao'; b.textContent = rot;
      b.onclick = () => { G.audio.tocar('confirmar'); f(); };
      menu.appendChild(b);
    });
    M.pilha = [];
    M.mostrar('resultado', true);
    G.audio.musica({ bpm: 90, tom: 52, escala: 'menor', calmo: true });
  }
  function estatHTML(r, i) {
    const e = r.est[i];
    return `Golpes acertados: <b>${e.golpes}</b> · Maior combo: <b>${e.maiorCombo}</b> · Especiais: <b>${e.especiais}</b> · Perfeitos: <b>${e.perfeitos}</b>`;
  }
  function voltarTitulo() { M.pilha = []; M.mostrar('titulo', true); G.audio.musica({ bpm: 84, tom: 45, escala: 'menor', calmo: true }); }

  function resultadoVersus(r) {
    const f = M.fluxo;
    const v = r.vencedor >= 0 ? r.vencedor : 0;
    const id = v === 0 ? f.p1 : f.p2;
    const p = P()[id];
    const quem = f.modo === 'versus-2p' ? `JOGADOR ${v + 1} VENCE!` : (v === 0 ? 'VITÓRIA!' : 'DERROTA...');
    telaResultado(id, quem, p.frases.vitoria, `<b>${p.nome}</b><br>` + estatHTML(r, v), [
      ['Revanche', () => { iniciarLuta(Object.assign({}, M.ultimaLuta.op), M.ultimaLuta.aoTerminar); }],
      ['Trocar personagens', () => abrirSelecao()],
      ['Trocar arena', () => abrirArenas()],
      ['Menu principal', voltarTitulo]
    ]);
  }

  /* ---------- Cenas (modo história) ---------- */
  M.cena = function (falas, esq, dir, aoFim) {
    const t = $('#tela-cena');
    const re = $('.cena-retrato.esquerda', t), rd = $('.cena-retrato.direita', t);
    re.src = esq ? G.sprites.retratoSrc(esq) : ''; rd.src = dir ? G.sprites.retratoSrc(dir.id || dir) : '';
    re.classList.remove('visivel'); rd.classList.remove('visivel');
    M.mostrar('cena');
    let i = -1, digitando = null, txtCompleto = '';
    const caixaNome = $('.cena-nome', t), caixaTxt = $('.cena-texto', t);
    function proxima() {
      if (digitando) { clearInterval(digitando); digitando = null; caixaTxt.textContent = txtCompleto; return; }
      i++;
      if (i >= falas.length) { fim(); return; }
      const f = falas[i];
      txtCompleto = f.texto;
      caixaNome.textContent = f.nome || '';
      re.classList.toggle('visivel', !!esq && (f.lado === 'esq' || !!f.ambos || i > 0 && !!esq));
      rd.classList.toggle('visivel', !!dir && (f.lado === 'dir' || (falas.slice(0, i + 1).some((x) => x.lado === 'dir'))));
      re.classList.toggle('apagado', f.lado === 'dir'); rd.classList.toggle('apagado', f.lado === 'esq');
      if (f.lado === 'esq') re.classList.add('visivel');
      let k = 0; caixaTxt.textContent = '';
      G.audio.tocar('menu');
      digitando = setInterval(() => {
        k += 2; caixaTxt.textContent = txtCompleto.slice(0, k);
        if (k >= txtCompleto.length) { clearInterval(digitando); digitando = null; }
      }, 22);
    }
    function fim() {
      if (digitando) clearInterval(digitando);
      M.cenaAtiva = null; t.onclick = null;
      aoFim();
    }
    M.cenaAtiva = { proxima, fim };
    $('.cena-caixa', t).onclick = proxima;
    $('.cena-pular', t).onclick = (e) => { e.stopPropagation(); fim(); };
    proxima();
  };

  /* ---------- Modo História ---------- */
  function iniciarHistoria() {
    const f = M.fluxo, H = window.HISTORIA;
    const chefe = f.p1 === H.chefe.padrao ? H.chefe.alternativo : H.chefe.padrao;
    const outros = U.embaralhar(ORDEM().filter((id) => id !== f.p1 && id !== chefe));
    f.fila = outros.slice(0, 4).concat([chefe]); /* 4 rivais + o chefe */ f.indice = 0; f.chefe = chefe;
    const eu = P()[f.p1];
    G.fundoMenu.arena = eu.arenaCasa;
    const falas = H.prologo.map((x) => ({ texto: x.texto, nome: 'Narrador' }))
      .concat([{ lado: 'esq', nome: eu.nomeProprio, texto: H.motivacao[f.p1] }]);
    G.audio.musica({ bpm: 76, tom: 43, escala: 'menor', calmo: true });
    M.cena(falas, f.p1, null, proximaLutaHistoria);
  }
  function proximaLutaHistoria() {
    const f = M.fluxo, H = window.HISTORIA;
    const opp = f.fila[f.indice];
    const eu = P()[f.p1], ele = P()[opp];
    const ehChefe = f.indice === f.fila.length - 1;
    const arena = ehChefe ? 'circulo' : ele.arenaCasa;
    G.fundoMenu.arena = arena;
    let falas;
    if (ehChefe) {
      falas = H.chefe.antes.map((x) => ({ lado: x.quem === 'chefe' ? 'dir' : 'esq', nome: x.quem === 'chefe' ? H.chefe.nome : eu.nomeProprio, texto: x.texto }));
    } else {
      falas = [
        { lado: 'dir', nome: ele.nomeProprio, texto: H.confronto[opp] },
        { lado: 'esq', nome: eu.nomeProprio, texto: H.confronto[f.p1] }
      ];
    }
    const base = G.config.dificuldade;
    const nivel = ehChefe ? Math.min(3, base + 1) : U.clamp(base + (f.indice >= 2 ? 1 : 0) - (f.indice === 0 ? 1 : 0), 0, 2);
    M.cena(falas, f.p1, opp, () => {
      iniciarLuta({ p1: f.p1, p2: opp, arena, modo: 'historia', cpu: [null, nivel], chefe: [false, ehChefe], rotulos: ['JOGADOR 1', ehChefe ? 'CHEFE FINAL' : 'LUTA ' + (f.indice + 1) + ' / ' + f.fila.length] },
        resultadoHistoria, ehChefe ? 'Luta final' : 'Capítulo ' + (f.indice + 1));
    });
  }
  function resultadoHistoria(r) {
    const f = M.fluxo, H = window.HISTORIA;
    if (r.vencedor === 0) {
      f.indice++;
      if (f.indice >= f.fila.length) {
        const eu = P()[f.p1];
        G.fundoMenu.arena = eu.arenaCasa;
        M.cena([
          { lado: 'esq', nome: eu.nomeProprio, texto: eu.frases.vitoria },
          { nome: 'Epílogo', texto: H.final[f.p1] }
        ], f.p1, null, () => {
          telaResultado(f.p1, 'FIM', H.final[f.p1], `<b>${eu.nome}</b> completou o Modo História!<br>` + estatHTML(r, 0), [['Menu principal', voltarTitulo]]);
        });
        return;
      }
      telaResultado(f.p1, 'VITÓRIA!', P()[f.p1].frases.vitoria, estatHTML(r, 0) + `<br>Fragmentos: <b>${f.indice}</b> de ${f.fila.length}`, [
        ['Continuar a jornada', proximaLutaHistoria], ['Menu principal', voltarTitulo]
      ]);
    } else {
      const opp = f.fila[f.indice];
      telaResultado(opp, 'DERROTA...', P()[opp].frases.vitoria, 'Seu fragmento foi tomado. Mas a lua ainda sangra...', [
        ['Tentar novamente', () => iniciarLuta(Object.assign({}, M.ultimaLuta.op), M.ultimaLuta.aoTerminar, M.ultimaLuta.titulo)],
        ['Desistir', voltarTitulo]
      ]);
    }
  }

  /* ---------- Arcade ---------- */
  function iniciarArcade() {
    const f = M.fluxo;
    const outros = U.embaralhar(ORDEM().filter((id) => id !== f.p1));
    f.fila = outros.slice(0, 6).concat([U.escolher(ORDEM())]); /* 6 rivais + luta final */ f.indice = 0; f.pontos = 0; f.continues = 0;
    proximaLutaArcade();
  }
  function proximaLutaArcade() {
    const f = M.fluxo;
    const opp = f.fila[f.indice], ehChefe = f.indice === f.fila.length - 1;
    const arena = U.escolher(window.ARENAS).id;
    const nivel = ehChefe ? 3 : U.clamp(Math.floor(f.indice / 2) + G.config.dificuldade - 1, 0, 2);
    iniciarLuta({ p1: f.p1, p2: opp, arena, modo: 'arcade', cpu: [null, nivel], chefe: [false, ehChefe], rotulos: ['PONTOS ' + f.pontos, ehChefe ? 'CHEFE' : 'LUTA ' + (f.indice + 1) + ' / ' + f.fila.length] },
      resultadoArcade, 'Arcade ' + (f.indice + 1) + '/' + f.fila.length);
  }
  function resultadoArcade(r) {
    const f = M.fluxo;
    if (r.vencedor === 0) {
      const ganho = Math.round(r.vidaRestante * 10000 + (r.tempoRestante === Infinity ? 0 : r.tempoRestante * 100) + r.est[0].maiorCombo * 500);
      f.pontos += ganho; f.indice++;
      const recorde = Number(localStorage.getItem('laminas-recorde') || 0);
      if (f.indice >= f.fila.length) {
        if (f.pontos > recorde) try { localStorage.setItem('laminas-recorde', f.pontos); } catch (e) { /* ignora */ }
        telaResultado(f.p1, 'CAMPEÃO!', P()[f.p1].frases.vitoria, `Pontuação final: <b>${f.pontos}</b>${f.pontos > recorde ? ' — NOVO RECORDE!' : ' · Recorde: ' + recorde}`, [['Menu principal', voltarTitulo]]);
        return;
      }
      telaResultado(f.p1, 'VITÓRIA!', P()[f.p1].frases.vitoria, `+${ganho} pontos · Total: <b>${f.pontos}</b><br>` + estatHTML(r, 0), [
        ['Próxima luta', proximaLutaArcade], ['Menu principal', voltarTitulo]
      ]);
    } else {
      const opp = f.fila[f.indice];
      telaResultado(opp, 'FIM DE JOGO', P()[opp].frases.vitoria, `Pontuação: <b>${f.pontos}</b>`, [
        ['Continuar (zera pontos)', () => { f.pontos = 0; f.continues++; proximaLutaArcade(); }], ['Desistir', voltarTitulo]
      ]);
    }
  }

  /* ---------- Configurações ---------- */
  const OPCOES = [
    { k: 'volumeMusica', n: 'Volume da música', tipo: 'num', min: 0, max: 10 },
    { k: 'volumeEfeitos', n: 'Volume dos efeitos', tipo: 'num', min: 0, max: 10 },
    { k: 'dificuldade', n: 'Dificuldade da CPU', tipo: 'lista', valores: [0, 1, 2], rot: NIVEIS },
    { k: 'tempoRound', n: 'Tempo do round', tipo: 'lista', valores: [60, 99, 0], rot: ['60 s', '99 s', 'Infinito'] },
    { k: 'rounds', n: 'Rounds por luta', tipo: 'lista', valores: [1, 3, 5], rot: ['1', 'Melhor de 3', 'Melhor de 5'] },
    { k: 'controlesToque', n: 'Controles na tela', tipo: 'lista', valores: ['auto', 'sim', 'nao'], rot: ['Automático', 'Sempre', 'Nunca'] },
    { k: 'qualidade', n: 'Qualidade dos efeitos', tipo: 'lista', valores: ['alta', 'media', 'baixa'], rot: ['Alta', 'Média', 'Baixa (celulares fracos)'] },
    { k: 'tremor', n: 'Tremor de tela', tipo: 'bool' },
    { k: 'vibracao', n: 'Vibração (Android)', tipo: 'bool' },
    { k: 'mostrarFps', n: 'Mostrar FPS', tipo: 'bool' },
    { k: '_telaCheia', n: 'Tela cheia', tipo: 'acao' }
  ];
  function textoValor(o) {
    const v = G.config[o.k];
    if (o.tipo === 'num') return v + ' / 10';
    if (o.tipo === 'bool') return v ? 'Sim' : 'Não';
    if (o.tipo === 'acao') return document.fullscreenElement ? 'Sair' : 'Ativar';
    return o.rot[Math.max(0, o.valores.indexOf(v))];
  }
  function mudarOpcao(o, d) {
    if (o.tipo === 'acao') { G.telaCheia(); setTimeout(montarConfig, 300); return; }
    if (o.tipo === 'num') G.config[o.k] = U.clamp(G.config[o.k] + d, o.min, o.max);
    else if (o.tipo === 'bool') G.config[o.k] = !G.config[o.k];
    else { const i = o.valores.indexOf(G.config[o.k]); G.config[o.k] = o.valores[(i + d + o.valores.length) % o.valores.length]; }
    G.salvarConfig(); G.audio.aplicarVolumes(); G.audio.tocar('menu');
    montarConfig(true);
  }
  function montarConfig(manterFoco) {
    const l = $('#config-lista');
    l.innerHTML = '';
    OPCOES.forEach((o, i) => {
      const d = document.createElement('div'); d.className = 'config-item'; d.dataset.i = i;
      d.innerHTML = `<span>${o.n}</span><span class="config-valor"><button data-d="-1">◀</button><span>${textoValor(o)}</span><button data-d="1">▶</button></span>`;
      d.querySelectorAll('button').forEach((b) => b.onclick = (e) => { e.stopPropagation(); mudarOpcao(o, Number(b.dataset.d)); });
      d.onclick = () => mudarOpcao(o, 1);
      l.appendChild(d);
    });
    if (!manterFoco) M.foco = 0;
    M.atualizarFoco();
  }

  /* ---------- Comandos ---------- */
  function montarComandos() {
    const k = (t) => t.split(' ').map((x) => `<kbd>${x}</kbd>`).join(' ');
    $('#comandos-conteudo').innerHTML = `
      <section><h4>JOGADOR 1 (TECLADO)</h4><table>
        <tr><td>${k('A D')}</td><td>Andar para frente / recuar de frente para o rival (toque duplo = correr, também para trás)</td></tr>
        <tr><td>${k('W')} / ${k('Espaço')}</td><td>Pular (pulo duplo no ar)</td></tr>
        <tr><td>${k('S')} (segurar)</td><td>Carregar ki</td></tr>
        <tr><td>${k('J')}</td><td>Ataque: soco → chute → arma</td></tr>
        <tr><td>${k('K')}</td><td>Golpe pesado (derruba)</td></tr>
        <tr><td>${k('L')}</td><td>Especial (frente + L = investida)</td></tr>
        <tr><td>${k('U')}</td><td>Defesa (segurar)</td></tr>
        <tr><td>${k('I')}</td><td>Esquiva</td></tr>
        <tr><td>${k('O')}</td><td>Golpe Supremo (2 barras de ki)</td></tr>
        <tr><td>${k('Esc')} / ${k('P')}</td><td>Pausa</td></tr></table></section>
      <section><h4>JOGADOR 2 (TECLADO)</h4><table>
        <tr><td>Setas</td><td>Mover / pular / carregar</td></tr>
        <tr><td>${k('Num1')} ou ${k('Delete')}</td><td>Ataque</td></tr>
        <tr><td>${k('Num2')} ou ${k('End')}</td><td>Pesado</td></tr>
        <tr><td>${k('Num3')} ou ${k('PgDn')}</td><td>Especial</td></tr>
        <tr><td>${k('Num4')} ou ${k('Insert')}</td><td>Defesa</td></tr>
        <tr><td>${k('Num5')} ou ${k('Home')}</td><td>Esquiva</td></tr>
        <tr><td>${k('Num6')} ou ${k('PgUp')}</td><td>Super</td></tr></table>
        <p>Jogando sozinho, as setas e o teclado numérico também controlam o Jogador 1.</p></section>
      <section><h4>CONTROLE (GAMEPAD) E TOQUE</h4><table>
        <tr><td>Analógico / direcional</td><td>Mover, pular, carregar ki</td></tr>
        <tr><td>A · X · B · Y</td><td>Ataque · Pesado · Especial · Super</td></tr>
        <tr><td>LB/RB · LT/RT</td><td>Defesa · Esquiva</td></tr>
        <tr><td>Start · Select/Back</td><td>Pausa (Start confirma nos menus) · Voltar</td></tr>
        <tr><td>Menus</td><td>Direcional/analógico navega, A confirma, B volta. O 1º controle é o Jogador 1 e o 2º é o Jogador 2; o controle vibra quando o seu lutador toma dano.</td></tr>
        <tr><td>Tela de toque</td><td>Joystick à esquerda (empurre até o fim para correr, para frente ou para trás — o lutador recua sem dar as costas); botões ATQ, ARMA, ESP, DEF, ESQ e SUPER à direita. Em 2 jogadores, cada um usa uma metade da tela.</td></tr></table></section>
      <section><h4>COMBOS E TÉCNICAS</h4><table>
        <tr><td>ATQ, ATQ, ATQ</td><td>Combo básico de 3 golpes</td></tr>
        <tr><td>ATQ ×3 → ARMA → ESP</td><td>Combo longo (cancela no especial)</td></tr>
        <tr><td>… → SUPER</td><td>Qualquer combo pode terminar no Golpe Supremo</td></tr>
        <tr><td>DEF no momento exato</td><td>Defesa perfeita: atordoa o rival e libera contra-ataque</td></tr>
        <tr><td>ESQ no momento exato</td><td>Esquiva perfeita: câmera lenta + contra-ataque (ATQ teleporta para as costas do rival)</td></tr>
        <tr><td>ESQ ao cair no chão</td><td>Recuperação rápida</td></tr>
        <tr><td>Segurar ↓</td><td>Carregar ki (aura)</td></tr></table></section>
      <section><h4>KI</h4><p>Barra de 3 níveis. Especial custa 50 (Bruxa: 35, Elfa: 40), Investida custa 100 e o Golpe Supremo custa 200. Ganhe ki acertando, sendo atingido ou carregando.</p></section>
      <section><h4>GUERREIRA E ELENCO (10 LUTADORES)</h4><table>
        <tr><td>ATQ, ATQ, ATQ</td><td>Mãos/garras → chutes → combo de arma</td></tr>
        <tr><td>ARMA (K)</td><td>Golpe pesado (fim do combo de mãos)</td></tr>
        <tr><td>ESP · frente + ESP</td><td>Golpe especial da folha · golpe giratório</td></tr>
        <tr><td>SUPER (normal)</td><td>Transformação na Forma Despertada (grátis): dano +25%, ESP vira o combo de magia</td></tr>
        <tr><td>SUPER (despertada)</td><td>Ataque Supremo (200 de MP)</td></tr>
        <tr><td>↓ + ESP · ↓ + ARMA</td><td>Poção (+20% de HP, 1 por round) · Provocar (+30 MP)</td></tr>
        <tr><td>Ficar parado</td><td>Depois de 6 s ela(e) senta e cochila; qualquer botão acorda</td></tr></table></section>
      <section><h4>LÂMINA LUNAR</h4><table>
        <tr><td>ATQ, ATQ, ATQ</td><td>Dança das Lâminas (corta dos dois lados) → Lâminas Orbitais (bumerangue: acerta na ida e na volta) → Lança Lunar</td></tr>
        <tr><td>ARMA (K)</td><td>Chuva de Lâminas: lâminas caem do céu à frente</td></tr>
        <tr><td>ESP · frente + ESP</td><td>Onda Lunar (crescente) · Tornado Rosa</td></tr>
        <tr><td>frente + ESQ perto do rival</td><td>Some em pétalas e reaparece nas costas dele</td></tr>
        <tr><td>SUPER</td><td>Forma Despertada (ESP vira Lua Cheia) · depois, Raio Lunar (200 de MP)</td></tr></table></section>
      <section><h4>WI-FI LOCAL</h4><p>Menu principal → Wi-Fi Local. Um aparelho toca em <b>Criar sala</b> e mostra um código; o outro digita esse código (ou o IP) em <b>Entrar</b>. Os dois precisam estar na mesma Wi-Fi (ou um no ponto de acesso do outro); não usa internet. Cada um escolhe o lutador, o host escolhe a arena e a luta começa quando os dois apertam <b>Pronto</b>.</p></section>`;
  }

  /* ---------- Pausa ---------- */
  M.pausar = function () {
    if (!G.batalha || G.pausado) return;
    G.pausado = true; G.audio.pausar(true);
    const menu = $('#menu-pausa');
    let t = menu.querySelector('[data-acao="treino"]');
    if (G.batalha.modo === 'treino' && !t) {
      t = document.createElement('button'); t.className = 'opcao'; t.dataset.acao = 'treino';
      menu.insertBefore(t, menu.children[2]);
    } else if (G.batalha.modo !== 'treino' && t) { t.remove(); t = null; }
    // na luta pela Wi-Fi não dá para reiniciar sozinho (os dois aparelhos precisam estar no mesmo quadro)
    menu.querySelector('[data-acao="reiniciar"]').hidden = !!G.batalha.rede;
    if (G.batalha.rede) G.rede.avisarPausa(true);
    if (t) t.textContent = 'Boneco: ' + (G.batalha.treinoDefesa ? 'defendendo' : 'parado');
    $$('#menu-pausa .opcao').forEach((b) => b.onclick = () => acaoPausa(b.dataset.acao));
    $('#controles-toque').classList.add('oculto');
    M.pilha = [];
    M.mostrar('pausa', true);
  };
  M.continuar = function () {
    G.pausado = false; G.audio.pausar(false);
    if (G.batalha && G.batalha.rede) G.rede.avisarPausa(false);
    M.mostrar(null, true);
    if (G.toque.ativo) $('#controles-toque').classList.remove('oculto');
    G.entrada.controles.forEach((c) => c.limpar());
  };
  function acaoPausa(a) {
    G.audio.pausar(false); G.audio.tocar('confirmar');
    if (a === 'continuar') M.continuar();
    else if (a === 'reiniciar') { G.pausado = false; M.reiniciarLuta(); if (G.toque.ativo) $('#controles-toque').classList.remove('oculto'); }
    else if (a === 'comandos') { montarComandos(); M.retornoPausa = true; M.mostrar('comandos', true); }
    else if (a === 'config') { montarConfig(); M.retornoPausa = true; M.mostrar('config', true); }
    else if (a === 'treino') { G.batalha.treinoDefesa = !G.batalha.treinoDefesa; M.continuar(); }
    else if (a === 'sair' && G.batalha && G.batalha.rede) { G.pausado = false; G.lobby.sairDaLuta(); }
    else if (a === 'sair') { G.pausado = false; G.batalha = null; G.toque.mostrar(false); G.fundoMenu.ativo = true; voltarTitulo(); }
  }

  /* ---------- Teclado / controle nos menus ---------- */
  function acaoMenu(acao, jogador) {
    if (!M.tela) { return; }
    G.audio.iniciar();
    if (M.tela === 'cena') { if (acao === 'ok') M.cenaAtiva && M.cenaAtiva.proxima(); if (acao === 'voltar') M.cenaAtiva && M.cenaAtiva.fim(); return; }
    if (M.tela === 'vs') { if (acao === 'ok' || acao === 'voltar') $('#tela-vs').click(); return; }
    if (M.tela === 'pausa' && acao === 'pausa') { M.continuar(); return; }
    if (M.tela === 'rede') { G.lobby.acaoMenu(acao); return; }
    if (M.tela === 'selecao') {
      const j = SEL.doisJogadores ? jogador : jogadorAtual();
      if (acao === 'esquerda') moverCursor(j, -1, 0);
      if (acao === 'direita') moverCursor(j, 1, 0);
      if (acao === 'cima') moverCursor(j, 0, -1);
      if (acao === 'baixo') moverCursor(j, 0, 1);
      if (acao === 'ok') confirmarSelecao(j);
      if (acao === 'voltar' && !desfazerSelecao(j)) M.voltar();
      return;
    }
    if (M.tela === 'arena') {
      const n = window.ARENAS.length, COLS = 4;
      if (acao === 'esquerda') arenaFoco = (arenaFoco + n - 1) % n;
      if (acao === 'direita') arenaFoco = (arenaFoco + 1) % n;
      if (acao === 'cima') arenaFoco = (arenaFoco + n - COLS) % n;
      if (acao === 'baixo') arenaFoco = (arenaFoco + COLS) % n;
      if (['esquerda', 'direita', 'cima', 'baixo'].includes(acao)) { G.audio.tocar('menu'); focarArena(); }
      if (acao === 'ok') confirmarArena();
      if (acao === 'voltar') M.voltar();
      return;
    }
    const lista = focaveis();
    if (acao === 'cima' || acao === 'baixo') {
      if (!lista.length) return;
      M.foco = (M.foco + (acao === 'cima' ? -1 : 1) + lista.length) % lista.length;
      M.atualizarFoco(); G.audio.tocar('menu');
      lista[M.foco].scrollIntoView && lista[M.foco].scrollIntoView({ block: 'nearest' });
    }
    if (M.tela === 'config' && (acao === 'esquerda' || acao === 'direita')) { mudarOpcao(OPCOES[M.foco], acao === 'esquerda' ? -1 : 1); return; }
    if (acao === 'ok' && lista[M.foco]) lista[M.foco].click();
    if (acao === 'voltar' && M.tela !== 'titulo' && M.tela !== 'resultado') M.voltar();
  }

  M.iniciar = function () {
    montarTitulo();
    $$('[data-voltar]').forEach((b) => b.onclick = () => M.voltar());
    G.entrada.ouvintesMenu.push(acaoMenu);
    $('#botao-pausa-toque').onclick = () => M.pausar();
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyT' && G.batalha && G.batalha.modo === 'treino' && !G.pausado) G.batalha.treinoDefesa = !G.batalha.treinoDefesa;
    });
    M.mostrar('titulo', true);
    // a música só começa após o primeiro toque/tecla (regra dos navegadores)
    const primeiro = () => { G.audio.iniciar(); if (!G.batalha) G.audio.musica({ bpm: 84, tom: 45, escala: 'menor', calmo: true }); window.removeEventListener('pointerdown', primeiro); window.removeEventListener('keydown', primeiro); };
    window.addEventListener('pointerdown', primeiro); window.addEventListener('keydown', primeiro);
  };
})();
