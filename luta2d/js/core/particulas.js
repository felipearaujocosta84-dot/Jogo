/* Sistema de partículas: faíscas de impacto, brilhos, anéis de choque, fumaça e textos flutuantes. */
(function () {
  const P = G.particulas = { lista: [], max: 700 };
  const U = G.util;

  const TEMAS = {
    gelo: ['#ffffff', '#bfe6ff', '#5fb8ff', '#2a6cff'],
    fogo: ['#fff3b0', '#ffc23a', '#ff6a1a', '#c4160e'],
    luz: ['#ffffff', '#fff6d6', '#f1d98a', '#c9a85a'],
    agua: ['#ffffff', '#bfe4ff', '#4aa0ff', '#1e4fd0'],
    sombra: ['#ffffff', '#e2ccff', '#a36bff', '#5a20c0'],
    natureza: ['#ffffff', '#e4ffb8', '#7ee05a', '#1f8a3a'],
    neutro: ['#ffffff', '#fff1c4', '#ffc66b', '#ff8a3a']
  };
  P.TEMAS = TEMAS;

  P.limite = function () { return G.config.qualidade === 'baixa' ? 220 : G.config.qualidade === 'media' ? 420 : 700; };

  P.add = function (p) {
    if (P.lista.length >= P.limite()) P.lista.shift();
    p.t = 0; p.vida = p.vida || 30;
    P.lista.push(p);
    return p;
  };

  P.faisca = function (x, y, tema, forca, dir) {
    const cores = TEMAS[tema] || TEMAS.neutro;
    const n = Math.round(10 + forca * 10);
    for (let i = 0; i < n; i++) {
      const ang = (dir !== undefined ? (dir > 0 ? 0 : Math.PI) : 0) + U.rand(-1.4, 1.4) + (dir === undefined ? U.rand(0, Math.PI * 2) : 0);
      const v = U.rand(1.5, 4.5) * (0.7 + forca * 0.5);
      P.add({ tipo: 'risco', x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 0.6, cor: U.escolher(cores), vida: U.randInt(10, 22), tam: U.rand(1, 2.2), grav: 0.12, atr: 0.9 });
    }
    for (let i = 0; i < 4 + forca * 3; i++) {
      P.add({ tipo: 'brilho', x: x + U.rand(-6, 6), y: y + U.rand(-6, 6), vx: U.rand(-0.6, 0.6), vy: U.rand(-0.8, 0.2), cor: cores[1], vida: U.randInt(12, 24), tam: U.rand(3, 7), atr: 0.95 });
    }
    P.add({ tipo: 'estrela', x, y, cor: cores[0], vida: 8, tam: 16 + forca * 10, rot: U.rand(0, 3) });
    P.add({ tipo: 'anel', x, y, cor: cores[2], vida: 14, tam: 4, cresc: 2.2 + forca });
  };

  P.anel = function (x, y, cor, cresc, vida, larg) {
    P.add({ tipo: 'anel', x, y, cor, vida: vida || 18, tam: 4, cresc: cresc || 3, larg: larg || 3 });
  };

  P.poeira = function (x, y, n, lado) {
    for (let i = 0; i < (n || 6); i++) {
      P.add({ tipo: 'fumaca', x: x + U.rand(-8, 8), y: y - U.rand(0, 4), vx: U.rand(0.2, 1.4) * (lado || (Math.random() < 0.5 ? -1 : 1)), vy: U.rand(-0.7, -0.1),
        cor: 'rgba(200,190,210,0.5)', vida: U.randInt(18, 34), tam: U.rand(3, 6), cresc: 0.12, atr: 0.94 });
    }
  };

  P.aura = function (x, y, cor, altura) {
    P.add({ tipo: 'brilho', x: x + U.rand(-16, 16), y: y - U.rand(0, altura || 80), vx: U.rand(-0.2, 0.2), vy: U.rand(-2.4, -1), cor, vida: U.randInt(14, 26), tam: U.rand(2, 5), atr: 0.98 });
  };

  P.texto = function (x, y, txt, cor, tam) {
    P.add({ tipo: 'texto', x, y, vy: -0.7, txt, cor: cor || '#fff', tam: tam || 12, vida: 50, atr: 0.96 });
  };

  P.atualizar = function () {
    const L = P.lista;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.t++;
      if (p.t >= p.vida) { L.splice(i, 1); continue; }
      if (p.vx !== undefined) { p.x += p.vx; if (p.atr) p.vx *= p.atr; }
      if (p.vy !== undefined) { p.y += p.vy; if (p.atr) p.vy *= p.atr; }
      if (p.grav) p.vy += p.grav;
      if (p.cresc) p.tam += p.cresc;
    }
  };

  P.desenhar = function (ctx) {
    for (const p of P.lista) {
      const k = 1 - p.t / p.vida;
      switch (p.tipo) {
        case 'risco':
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = p.cor; ctx.globalAlpha = k; ctx.lineWidth = p.tam;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); ctx.stroke();
          break;
        case 'brilho':
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = k * 0.9; ctx.fillStyle = p.cor;
          ctx.fillRect(p.x - p.tam / 2 * k, p.y - p.tam / 2 * k, p.tam * k, p.tam * k);
          break;
        case 'estrela': {
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.fillStyle = p.cor;
          const r = p.tam * (0.6 + k * 0.6);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath();
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.18 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          ctx.fill(); ctx.restore();
          break;
        }
        case 'anel':
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.strokeStyle = p.cor; ctx.lineWidth = (p.larg || 3) * k + 0.5;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.tam, p.tam * 0.9, 0, 0, Math.PI * 2); ctx.stroke();
          break;
        case 'fumaca':
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k * 0.6; ctx.fillStyle = p.cor;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.tam, 0, Math.PI * 2); ctx.fill();
          break;
        case 'texto':
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, k * 2);
          ctx.font = `900 ${p.tam}px ${'Trebuchet MS, sans-serif'}`; ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(p.txt, p.x, p.y);
          ctx.fillStyle = p.cor; ctx.fillText(p.txt, p.x, p.y);
          break;
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };

  P.limpar = function () { P.lista.length = 0; };
})();
