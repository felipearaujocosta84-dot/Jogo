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

  S.carregar = async function (progresso) {
    const ids = window.ORDEM_PERSONAGENS;
    let feitos = 0;
    const total = ids.length * 2;
    await Promise.all(ids.map(async (id) => {
      const base = 'assets/personagens/' + id + '/';
      const [im, ret] = await Promise.all([carregarImagem(base + 'sprites.png'), carregarImagem(base + 'retrato.png')]);
      const p = window.PERSONAGENS[id];
      S.atlas[id] = {
        img: im, branco: silhueta(im, '#ffffff'), cor: silhueta(im, p.cor), escuro: silhueta(im, '#12061e'),
        quadros: window.SPRITE_DATA[id].frames
      };
      S.retratos[id] = ret;
      feitos += 2; progresso && progresso(feitos / total);
    }));
  };

  S.retratoSrc = (id) => 'assets/personagens/' + id + '/retrato.png';

  S.quadro = (id, q) => S.atlas[id].quadros[q];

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
