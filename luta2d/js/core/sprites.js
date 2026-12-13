/* Carregamento dos atlas de sprites e desenho de quadros (com silhuetas brancas/coloridas para efeitos). */
(function () {
  const S = G.sprites = { atlas: {}, retratos: {} };

  function carregarImagem(src) {
    return new Promise((ok, erro) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => erro(new Error('Falha ao carregar ' + src));
      im.src = src;
    });
  }

  function silhueta(im, cor) {
    const c = document.createElement('canvas');
    c.width = im.width; c.height = im.height;
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = cor; x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function montarAtlas(id, im) {
    const p = window.PERSONAGENS[id];
    const a = { img: im, quadros: window.SPRITE_DATA[id].frames };
    // silhuetas (brilho de acerto, aura, chefe) criadas só quando usadas: poupa memória no celular
    const sil = {};
    for (const [k, cor] of [['branco', '#ffffff'], ['cor', p.cor], ['escuro', '#12061e']]) {
      Object.defineProperty(a, k, { get() { return sil[k] || (sil[k] = silhueta(im, cor)); } });
    }
    return a;
  }

  // Lutadores "tardios" (def.tardio: o elenco grande, com 24 animações cada) carregam só o retrato no início;
  // o atlas é carregado ao escolher a luta (S.garantir) e os que não estão em uso são liberados.
  const MAX_TARDIOS = 3;
  let usoTardio = [];
  const carregando = {};
  S.carregar = async function (progresso) {
    const ids = window.ORDEM_PERSONAGENS;
    let feitos = 0;
    const total = ids.length;
    await Promise.all(ids.map(async (id) => {
      const base = 'assets/personagens/' + id + '/';
      const p = window.PERSONAGENS[id];
      if (p.tardio) {
        S.retratos[id] = await carregarImagem(base + 'retrato.png');
      } else {
        const [im, ret] = await Promise.all([carregarImagem(base + 'sprites.png'), carregarImagem(base + 'retrato.png')]);
        S.atlas[id] = montarAtlas(id, im);
        S.retratos[id] = ret;
      }
      feitos++; progresso && progresso(feitos / total);
    }));
  };

  S.pronto = (id) => !!S.atlas[id];

  /** Garante os atlas dos lutadores (Promise). Libera os tardios mais antigos que não estão nesta lista. */
  S.garantir = function (ids) {
    ids = [...new Set(ids)];
    for (const id of ids) {
      if (!window.PERSONAGENS[id].tardio) continue;
      usoTardio = usoTardio.filter((x) => x !== id); usoTardio.push(id);
    }
    while (usoTardio.length > Math.max(MAX_TARDIOS, ids.length)) {
      const velho = usoTardio.find((x) => !ids.includes(x));
      if (!velho) break;
      usoTardio = usoTardio.filter((x) => x !== velho);
      delete S.atlas[velho];
    }
    return Promise.all(ids.map((id) => {
      if (S.atlas[id]) return Promise.resolve();
      if (!carregando[id]) {
        carregando[id] = carregarImagem('assets/personagens/' + id + '/sprites.png')
          .then((im) => { if (usoTardio.includes(id) || !window.PERSONAGENS[id].tardio) S.atlas[id] = montarAtlas(id, im); })
          .finally(() => { delete carregando[id]; });
      }
      return carregando[id];
    }));
  };

  S.retratoSrc = (id) => 'assets/personagens/' + id + '/retrato.png';

  S.quadro = (id, q) => window.SPRITE_DATA[id].frames[q];

  // escala final de um personagem: a global dos sprites × a da folha de origem do personagem
  // (os personagens da segunda folha foram desenhados menores e são ajustados à mesma altura)
  S.escala = (id) => G.ESCALA_SPRITE * ((window.PERSONAGENS[id] && window.PERSONAGENS[id].escalaSprite) || 1);

  /**
   * Desenha um quadro do personagem com a âncora (pés) em (x, y).
   * op: { lado (1/-1), escala, alfa, modo: 'normal'|'branco'|'cor'|'escuro', rot, sx, sy, deitado }
   */
  S.desenhar = function (ctx, id, q, x, y, op) {
    const a = S.atlas[id];
    const f = a && a.quadros[q];
    if (!f) return;
    op = op || {};
    // f[6] (opcional): escala extra do quadro (folhas em que o personagem foi desenhado menor)
    const lado = op.lado || 1, esc = (op.escala || 1) * S.escala(id) * (f[6] || 1);
    const img = op.modo === 'branco' ? a.branco : op.modo === 'cor' ? a.cor : op.modo === 'escuro' ? a.escuro : a.img;
    ctx.save();
    ctx.translate(x, y);
    if (op.alfa !== undefined) ctx.globalAlpha *= op.alfa;
    ctx.scale(lado * esc * (op.sx || 1), esc * (op.sy || 1));
    if (op.deitado) { ctx.translate(0, -f[4]); ctx.rotate(-Math.PI / 2); }
    if (op.rot) ctx.rotate(op.rot);
    ctx.drawImage(img, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
    ctx.restore();
  };
})();
