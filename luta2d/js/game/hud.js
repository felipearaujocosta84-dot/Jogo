/* HUD da luta: barras de vida e ki, tempo, rounds, combos, anúncios e faixa cinematográfica dos supers. */
(function () {
  const U = G.util;
  const ROSTO = { cavaleiro: [0.42, 0.16], samurai: [0.4, 0.17], anjo: [0.58, 0.15], ronin: [0.46, 0.18], bruxa: [0.5, 0.21], sombra: [0.47, 0.18],
    elfa: [0.7, 0.3], sombrio: [0.64, 0.14], lendario: [0.62, 0.12], guerreira: [0.5, 0.17] };
  const FONTE = 'Trebuchet MS, Segoe UI, sans-serif';

  function rosto(ctx, id, x, y, tam, espelhar) {
    const im = G.sprites.retratos[id]; if (!im) return;
    const [fx, fy] = ROSTO[id] || [0.5, 0.15];
    const s = im.width * 0.34;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, tam, tam); ctx.clip();
    ctx.fillStyle = '#140d22'; ctx.fillRect(x, y, tam, tam);
    if (espelhar) { ctx.translate(x + tam, y); ctx.scale(-1, 1); ctx.translate(-x, -y); }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, im.width * fx - s / 2, im.height * fy - s / 2, s, s, x, y, tam, tam);
    ctx.restore();
  }

  function texto(ctx, t, x, y, tam, cor, alinhar, contorno) {
    ctx.font = `900 ${tam}px ${FONTE}`; ctx.textAlign = alinhar || 'center'; ctx.textBaseline = 'middle';
    if (contorno !== false) { ctx.lineWidth = Math.max(2, tam / 6); ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); }
    ctx.fillStyle = cor; ctx.fillText(t, x, y);
  }

  G.hud = {
    desenhar(ctx, b, L) {
      const [a, c] = b.lutadores;
      const topo = 8, largBarra = Math.min(210, L / 2 - 58);
      this.barraVida(ctx, a, 40, topo, largBarra, false, b);
      this.barraVida(ctx, c, L - 40 - largBarra, topo, largBarra, true, b);
      rosto(ctx, a.id, 8, topo - 2, 30, false);
      rosto(ctx, c.id, L - 38, topo - 2, 30, true);
      ctx.strokeStyle = '#f3c35a'; ctx.lineWidth = 1;
      ctx.strokeRect(8.5, topo - 1.5, 29, 29); ctx.strokeRect(L - 37.5, topo - 1.5, 29, 29);
      // nomes
      texto(ctx, (a.chefe ? 'ARAUTO · ' : '') + a.def.nome.toUpperCase(), 42, topo + 19, 8, '#fff', 'left');
      texto(ctx, (c.chefe ? 'ARAUTO · ' : '') + c.def.nome.toUpperCase(), L - 42, topo + 19, 8, '#fff', 'right');
      if (b.rotulos) { texto(ctx, b.rotulos[0], 42, topo + 29, 7, '#6ab8ff', 'left'); texto(ctx, b.rotulos[1], L - 42, topo + 29, 7, '#ff6a7a', 'right'); }
      // tempo
      const tempo = b.tempo === Infinity ? '∞' : String(Math.max(0, Math.ceil(b.tempo)));
      ctx.fillStyle = 'rgba(10,6,18,0.85)'; ctx.fillRect(L / 2 - 16, topo - 3, 32, 24);
      ctx.strokeStyle = '#f3c35a'; ctx.strokeRect(L / 2 - 15.5, topo - 2.5, 31, 23);
      texto(ctx, tempo, L / 2, topo + 9, 16, b.tempo < 10 ? '#ff5a5a' : '#fff4d6');
      // rounds vencidos
      for (let i = 0; i < b.roundsParaVencer; i++) {
        this.marca(ctx, L / 2 - 26 - i * 9, topo + 26, i < a.vitorias);
        this.marca(ctx, L / 2 + 26 + i * 9, topo + 26, i < c.vitorias);
      }
      // ki
      // no celular as barras de ki ficam no alto, longe dos botões virtuais
      const yKi = G.toque.ativo ? topo + 46 : G.ALTURA - 18;
      this.barraKi(ctx, a, 10, yKi, false, b);
      this.barraKi(ctx, c, L - 10, yKi, true, b);
      // combos
      for (const f of b.lutadores) {
        if (f.combo >= 2 && f.comboMostrar > 0) {
          const x = f.indice === 0 ? 14 : L - 14, al = f.indice === 0 ? 'left' : 'right';
          const esc = 1 + Math.max(0, f.comboPulso) * 0.06;
          ctx.save(); ctx.translate(x, G.toque.ativo ? 104 : 92); ctx.scale(esc, esc);
          texto(ctx, f.combo + ' GOLPES', 0, 0, 18, '#ffe08a', al);
          texto(ctx, Math.round(f.comboDano) + ' de dano', 0, 16, 8, '#fff', al);
          ctx.restore();
        }
      }
      // nomes de golpes especiais
      for (const f of b.lutadores) {
        const n = b.nomesGolpe[f.indice];
        if (n && n.t > 0) {
          const alfa = Math.min(1, n.t / 15);
          const x = f.indice === 0 ? 14 : L - 14;
          ctx.globalAlpha = alfa;
          texto(ctx, n.txt, x, G.toque.ativo ? 84 : 70, 10, f.def.corClara, f.indice === 0 ? 'left' : 'right');
          ctx.globalAlpha = 1;
        }
      }
      if (b.modo === 'treino') {
        texto(ctx, 'TREINO', L / 2, topo + 40, 9, '#9cffb0');
        texto(ctx, b.treinoDefesa ? 'Boneco: defendendo (toque/tecla T)' : 'Boneco: parado (toque/tecla T)', L / 2, topo + 51, 7, '#cfc4e6');
      }
      this.cinematica(ctx, b, L);
      this.anuncio(ctx, b, L);
      if (G.config.mostrarFps) texto(ctx, b.fps + ' FPS', L - 6, G.ALTURA - 40, 8, '#9f9', 'right');
    },

    marca(ctx, x, y, cheio) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = cheio ? '#f3c35a' : '#2a2238'; ctx.fillRect(-3, -3, 6, 6);
      ctx.strokeStyle = '#000'; ctx.strokeRect(-3, -3, 6, 6);
      ctx.restore();
    },

    barraVida(ctx, f, x, y, w, inverso, b) {
      const h = 11;
      ctx.fillStyle = '#120a1c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      const pv = f.vida / f.vidaMax, pvv = f.vidaVisual / f.vidaMax;
      const wv = Math.round(w * pvv), wp = Math.round(w * pv);
      ctx.fillStyle = '#c0182a';
      ctx.fillRect(inverso ? x + w - wv : x, y, wv, h);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      if (pv > 0.3) { g.addColorStop(0, '#fff2a0'); g.addColorStop(0.5, '#f3b83a'); g.addColorStop(1, '#c46a10'); }
      else { g.addColorStop(0, '#ffb0a0'); g.addColorStop(0.5, '#ff4a3a'); g.addColorStop(1, '#a01010'); }
      ctx.fillStyle = g;
      ctx.fillRect(inverso ? x + w - wp : x, y, wp, h);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(inverso ? x + w - wp : x, y + 1, wp, 2);
      ctx.strokeStyle = '#f3c35a'; ctx.lineWidth = 1; ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
      // inclinação estilizada
      ctx.fillStyle = '#f3c35a';
      ctx.beginPath();
      if (!inverso) { ctx.moveTo(x + w + 1, y - 1); ctx.lineTo(x + w + 7, y - 1); ctx.lineTo(x + w + 1, y + h + 1); }
      else { ctx.moveTo(x - 1, y - 1); ctx.lineTo(x - 7, y - 1); ctx.lineTo(x - 1, y + h + 1); }
      ctx.fill();
    },

    barraKi(ctx, f, x, y, inverso, b) {
      const seg = 3, w = 34, h = 6, gap = 3;
      const ki = f.ki, por = G.Lutador.KI_MAX / seg;
      const nivel = Math.floor(ki / por);
      const total = seg * w + (seg - 1) * gap;
      const x0 = inverso ? x - total : x;
      texto(ctx, f.def.transformacao ? 'MP' : 'KI', inverso ? x - total - 6 : x + total + 6, y + 3, 8, f.def.corClara, inverso ? 'right' : 'left');
      for (let i = 0; i < seg; i++) {
        const sx = x0 + (inverso ? (seg - 1 - i) : i) * (w + gap);
        ctx.fillStyle = '#120a1c'; ctx.fillRect(sx - 1, y - 1, w + 2, h + 2);
        const p = U.clamp((ki - i * por) / por, 0, 1);
        if (p > 0) {
          const cheio = p >= 1;
          ctx.fillStyle = cheio ? f.def.cor : U.hexRgba(f.def.cor, 0.55);
          const wp = Math.round(w * p);
          ctx.fillRect(inverso ? sx + w - wp : sx, y, wp, h);
          if (cheio) { ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.2 * Math.sin(b.quadro * 0.2 + i)) + ')'; ctx.fillRect(sx, y, w, 2); }
        }
        ctx.strokeStyle = '#6a5a8a'; ctx.strokeRect(sx - 0.5, y - 0.5, w + 1, h + 1);
      }
      texto(ctx, String(nivel), inverso ? x + 0 : x, y - 9, 12, nivel > 0 ? '#fff' : '#665a80', inverso ? 'right' : 'left');
      if (ki >= G.Lutador.CUSTO_SUPER && b.quadro % 40 < 28) texto(ctx, 'SUPER PRONTO!', inverso ? x - 14 : x + 14, y - 9, 8, '#ff9cf3', inverso ? 'right' : 'left');
    },

    anuncio(ctx, b, L) {
      const a = b.anuncio; if (!a || a.t <= 0) return;
      const decorrido = a.dur - a.t;
      const ent = U.clamp(decorrido / 10, 0, 1), sai = U.clamp(a.t / 12, 0, 1);
      const esc = 1 + (1 - ent) * 1.6;
      ctx.save();
      ctx.globalAlpha = Math.min(ent, sai);
      ctx.translate(L / 2, G.ALTURA / 2 - 20); ctx.scale(esc, esc);
      if (a.faixa) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-L, -24, L * 2, 48);
        ctx.fillStyle = a.cor; ctx.fillRect(-L, -25, L * 2, 1); ctx.fillRect(-L, 24, L * 2, 1);
      }
      ctx.shadowColor = a.cor; ctx.shadowBlur = 14;
      texto(ctx, a.txt, 0, 0, a.tam || 34, '#fff8e0');
      ctx.shadowBlur = 0;
      if (a.sub) texto(ctx, a.sub, 0, 24, 10, a.cor);
      ctx.restore();
    },

    cinematica(ctx, b, L) {
      const c = b.cinematica; if (!c) return;
      const f = c.lutador, k = U.clamp(c.t / 12, 0, 1);
      // faixas de cinema
      const barra = 30 * k;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, L, barra); ctx.fillRect(0, G.ALTURA - barra, L, barra);
      if (c.t < 6) return;
      // faixa diagonal com retrato e nome do super
      const im = G.sprites.retratos[f.id];
      const entra = U.clamp((c.t - 6) / 12, 0, 1), sai = U.clamp((c.dur - c.t) / 10, 0, 1);
      const lado = f.indice === 0 ? 1 : -1;
      ctx.save();
      ctx.globalAlpha = sai;
      const cy = G.ALTURA * 0.8;
      ctx.translate(L / 2, cy); ctx.rotate(-0.08 * lado);
      ctx.fillStyle = U.hexRgba(f.def.corEscura, 0.85); ctx.fillRect(-L, -26, L * 2, 52);
      ctx.fillStyle = f.def.cor; ctx.fillRect(-L, -27, L * 2, 2); ctx.fillRect(-L, 25, L * 2, 2);
      // linhas de velocidade
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) {
        const yy = -24 + ((i * 37 + c.t * 3) % 48);
        ctx.fillStyle = U.hexRgba(f.def.corClara, 0.15);
        ctx.fillRect(-L + ((c.t * 18 * lado + i * 97) % (L * 2)), yy, 60, 1);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (im) {
        const ph = 220, pw = im.width / im.height * ph;
        const px = lado * (-L / 2 + 30 + (1 - entra) * -200) - (lado < 0 ? pw : 0);
        ctx.save(); ctx.beginPath(); ctx.rect(-L, -26, L * 2, 52); ctx.clip();
        ctx.imageSmoothingEnabled = false;
        if (lado < 0) { ctx.translate(px + pw, -ph * 0.16); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, pw, ph); }
        else ctx.drawImage(im, px, -ph * 0.16, pw, ph);
        ctx.restore();
      }
      ctx.globalAlpha = sai * entra;
      texto(ctx, f.def.super.nome.toUpperCase(), lado * 40, -4, 16, '#fff', 'center');
      texto(ctx, 'GOLPE SUPREMO', lado * 40, 13, 8, f.def.corClara, 'center');
      ctx.restore();
    }
  };
})();
