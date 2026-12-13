/* Apresentação de luta estilo Dragon Ball Legends, antes de cada luta:
   1) entrada do jogador 1 em tela cheia, com faixa diagonal de título e nome;
   2) entrada do oponente (espelhada);
   3) tela VS dividida na diagonal.
   READY... e FIGHT! aparecem depois, já na arena (batalha.js). Um toque/clique/tecla pula tudo.
   Personagens com def.apresentacao usam folhas animadas (a Guerreira: conjurar_magia nas entradas, idle no VS);
   os demais usam o retrato. */
(function () {
  const ETAPAS = [['p1', 1900], ['p2', 1900], ['vs', 2100]];
  const cacheImg = {};
  function img(src) {
    if (!cacheImg[src]) { const im = new Image(); im.src = src; cacheImg[src] = im; }
    return cacheImg[src];
  }

  // figura animada (folha de quadros) ou estática (retrato) desenhada num canvas
  function figura(canvas, id, papel, espelhar) {
    const def = window.PERSONAGENS[id], ap = def.apresentacao;
    const folha = ap && ap.folhas && ap.folhas[ap[papel]];
    const ctx = canvas.getContext('2d');
    if (folha) {
      const im = img(folha.src);
      canvas.width = folha.w; canvas.height = folha.h;
      return (ms) => {
        if (!im.complete || !im.naturalWidth) return;
        const q = Math.floor(ms / (1000 / folha.fps)) % folha.frames;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, folha.w, folha.h);
        if (espelhar) ctx.setTransform(-1, 0, 0, 1, folha.w, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(im, q * folha.w, 0, folha.w, folha.h, 0, 0, folha.w, folha.h);
      };
    }
    const im = G.sprites.retratos[id] || img(G.sprites.retratoSrc(id));
    let feito = false;
    return () => {
      if (feito || !im.complete || !im.naturalWidth) return;
      canvas.width = im.naturalWidth; canvas.height = im.naturalHeight;
      ctx.imageSmoothingEnabled = false;
      if (espelhar) ctx.setTransform(-1, 0, 0, 1, im.naturalWidth, 0);
      ctx.drawImage(im, 0, 0); feito = true;
    };
  }

  function cores(el, def, suf) {
    suf = suf || '';
    el.style.setProperty('--cor' + suf, def.cor);
    el.style.setProperty('--cor-clara' + suf, def.corClara);
    el.style.setProperty('--cor-escura' + suf, def.corEscura || '#100818');
  }

  /**
   * p1/p2: id do personagem (p2 pode ser { id, nome } para o chefe); rotulos: textos dos jogadores.
   * depois(): chamado ao terminar ou ao ser pulada.
   */
  G.apresentacao = function (t, p1, p2, arena, titulo, rotulos, depois) {
    const $ = (s) => t.querySelector(s);
    const id2 = p2.id || p2, d1 = window.PERSONAGENS[p1], d2 = window.PERSONAGENS[id2];
    const nome2 = p2.nome || d2.nome;
    rotulos = rotulos || ['JOGADOR 1', 'CPU'];
    // entradas em tela cheia
    cores($('.apr-p1'), d1); cores($('.apr-p2'), d2);
    $('.apr-p1 .apr-titulo').textContent = d1.titulo || '';
    $('.apr-p1 .apr-nome').textContent = d1.nome;
    $('.apr-p1 .apr-jogador').textContent = rotulos[0];
    $('.apr-p2 .apr-titulo').textContent = p2.nome ? 'Arauto do Eclipse' : (d2.titulo || '');
    $('.apr-p2 .apr-nome').textContent = nome2;
    $('.apr-p2 .apr-jogador').textContent = rotulos[1];
    // VS
    const vs = $('.apr-vs');
    cores(vs, d1, '-1'); cores(vs, d2, '-2');
    $('.apr-metade.esq h3').textContent = d1.nome;
    $('.apr-metade.dir h3').textContent = nome2;
    $('.vs-arena').textContent = (titulo ? titulo + ' · ' : '') + window.ARENAS.find((a) => a.id === arena).nome;

    const desenhos = {
      p1: figura($('.apr-p1 .apr-figura'), p1, 'entrada', false),
      p2: figura($('.apr-p2 .apr-figura'), id2, 'entrada', true),
      vs: [figura($('.apr-metade.esq .apr-figura'), p1, 'vs', false), figura($('.apr-metade.dir .apr-figura'), id2, 'vs', true)]
    };

    let etapa = -1, inicioEtapa = 0, feito = false, timer = null, raf = null;
    const fim = () => {
      if (feito) return; feito = true;
      clearTimeout(timer); cancelAnimationFrame(raf);
      t.onclick = null; t.removeAttribute('data-etapa');
      depois();
    };
    const proxima = () => {
      etapa++;
      if (etapa >= ETAPAS.length) { fim(); return; }
      const [nome, dur] = ETAPAS[etapa];
      // reinicia as animações CSS da etapa
      t.removeAttribute('data-etapa'); void t.offsetWidth; t.setAttribute('data-etapa', nome);
      inicioEtapa = performance.now();
      G.audio.tocar(nome === 'vs' ? 'gongo' : 'anuncio');
      timer = setTimeout(proxima, dur);
    };
    const quadro = (agora) => {
      if (feito) return;
      const e = ETAPAS[etapa] && ETAPAS[etapa][0], ms = agora - inicioEtapa;
      if (e === 'vs') desenhos.vs.forEach((f) => f(ms)); else if (e) desenhos[e](ms);
      raf = requestAnimationFrame(quadro);
    };
    t.onclick = fim;
    proxima();
    raf = requestAnimationFrame(quadro);
    return fim;
  };
})();
