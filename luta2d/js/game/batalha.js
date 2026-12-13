/* Batalha: rounds, tempo, resolução de acertos, câmera lenta, cinematografia dos supers e desenho da cena. */
(function () {
  const U = G.util;

  class Batalha {
    constructor(op) {
      this.op = op;
      this.rede = !!op.rede; // partida pela Wi-Fi (lockstep: js/core/rede.js)
      this.rand = U.semeado(op.semente !== undefined ? op.semente : Math.floor(Math.random() * 1e9));
      this.modo = op.modo || 'versus';
      this.camera = new G.Camera();
      this.ias = [];
      const ctrls = [0, 1].map((i) => {
        if (op.controles) return op.controles[i];
        if (op.cpu && op.cpu[i] !== null && op.cpu[i] !== undefined) {
          const ia = new G.IA(op.cpu[i], this.modo === 'treino' && i === 1);
          this.ias.push(ia); return ia;
        }
        return G.entrada.controles[i];
      });
      const humanos = ctrls.filter((c) => !(c instanceof G.IA)).length;
      G.entrada.modoUnico = humanos <= 1 || this.rede;
      G.entrada.controles.forEach((c) => c.limpar());
      const mesmo = op.p1 === op.p2;
      this.lutadores = [
        new G.Lutador(op.p1, 0, ctrls[0], { cpu: ctrls[0] instanceof G.IA, chefe: op.chefe && op.chefe[0], remoto: !!op.rede && op.rede.eu !== 0 }),
        new G.Lutador(op.p2, 1, ctrls[1], { cpu: ctrls[1] instanceof G.IA, chefe: op.chefe && op.chefe[1], remoto: !!op.rede && op.rede.eu !== 1, paleta: mesmo ? 'hue-rotate(160deg) saturate(1.3)' : null })
      ];
      this.lutadores.forEach((l, i) => { l.batalha = this; if (ctrls[i] instanceof G.IA) ctrls[i].lutador = l; l.comboMostrar = 0; l.comboPulso = 0; });
      this.cen = G.cenarios.obter(op.arena);
      this.clima = new G.cenarios.Clima(this.cen.clima);
      this.rotulos = op.rotulos || null;
      this.projeteis = [];
      this.rounds = this.modo === 'treino' ? 1 : (op.rounds || G.config.rounds);
      this.roundsParaVencer = Math.ceil(this.rounds / 2);
      this.round = 1; this.quadro = 0; this.fps = 60;
      this.nomesGolpe = [null, null];
      this.treinoDefesa = false;
      this.encerrada = false;
      const arenaDef = window.ARENAS.find((a) => a.id === op.arena);
      G.audio.musica(arenaDef ? arenaDef.musica : null);
      this.iniciarRound();
    }

    iniciarRound() {
      const [a, b] = this.lutadores;
      a.reset(G.LARGURA_ARENA / 2 - 110); b.reset(G.LARGURA_ARENA / 2 + 110);
      this.projeteis = []; G.particulas.limpar();
      const tempoCfg = this.op.tempoRound !== undefined ? this.op.tempoRound : G.config.tempoRound;
      this.tempo = this.modo === 'treino' || tempoCfg === 0 ? Infinity : tempoCfg;
      this.camera.reset(); this.camera.x = G.LARGURA_ARENA / 2;
      this.estado = 'intro'; this.t = 0; this.travado = true;
      this.hitstop = 0; this.lento = 0; this.cinematica = null; this.anuncio = null; this.flashTela = 0;
      this.ias.forEach((ia) => ia.limpar());
      if (this.modo === 'treino') { this.t = 120; a.ki = b.ki = G.Lutador.KI_MAX; }
    }

    anunciar(txt, op) {
      op = op || {};
      this.anuncio = { txt, sub: op.sub, t: op.dur || 80, dur: op.dur || 80, cor: op.cor || '#ff9a3a', tam: op.tam, faixa: op.faixa !== false };
    }
    anunciarGolpe(l, nome) { this.nomesGolpe[l.indice] = { txt: nome, t: 70 }; }

    dispararProjetil(l, p) {
      this.projeteis.push(...G.criarEspecial(l, p));
      const tema = l.def.faisca;
      G.audio.tocar(tema === 'fogo' ? 'fogo' : tema === 'gelo' ? 'gelo' : tema === 'agua' ? 'agua' : tema === 'luz' ? 'luz' : 'sombra');
      G.particulas.anel(l.x + l.lado * 30, l.y - 56, l.def.corClara, 2.5, 12, 2);
    }

    iniciarSuper(l) {
      this.cinematica = { lutador: l, t: 0, dur: 78 };
      l.mudar('superPose'); l.vx = 0; l.atk = null;
      l.est.especiais++;
      G.audio.tocar('super');
      this.camera.focar(l.x + l.lado * 10, l.y - 40, 1.7, 0.03 * l.lado);
      this.flashTela = 6;
      G.vibrar(60);
    }

    liberarSuper() {
      const l = this.cinematica.lutador;
      this.cinematica = null;
      this.camera.soltar();
      const s = l.def.super;
      l.mudar('superExec');
      l.superQuadro = s.tipo === 'pose' ? s.quadro : l.def.golpes.superPose[0];
      l.superDur = s.tipo === 'pose' ? 62 : 46;
      l.superAtivo = l.superDur; l.invuln = l.superDur;
      this.projeteis.push(...G.criarSuper(l));
      this.camera.tremer(6);
      G.audio.tocar(l.def.faisca === 'fogo' ? 'fogo' : l.def.faisca === 'gelo' ? 'gelo' : l.def.faisca === 'agua' ? 'agua' : 'luz');
      G.particulas.anel(l.x, l.y - 50, l.def.corClara, 5, 24, 4);
    }

    fimCombo() { /* o contador de combo é atualizado em passo() */ }

    resolverAcerto(atk, alvo, op) {
      if (alvo.ko || this.estado !== 'luta') return 'esquivou';
      // invencível: esquiva perfeita gera contra-ataque
      if (alvo.invuln > 0 || alvo.estado === 'caido' || alvo.estado === 'derrota') {
        if (alvo.estado === 'esquiva' && alvo.contra === 0 && !op.super) {
          alvo.contra = 48; alvo.est.perfeitos++;
          this.lento = 34; this.lentoDiv = 3;
          G.particulas.texto(alvo.x, alvo.y - 112, 'ESQUIVA PERFEITA!', '#9cffb0', 11);
          G.audio.tocar('perfeito');
          alvo.ki = Math.min(G.Lutador.KI_MAX, alvo.ki + 20);
        }
        return 'esquivou';
      }
      const lado = op.ladoForcado || atk.lado;
      const origemX = op.proj && op.proj.tipo !== 'pose' ? op.proj.x : atk.x;
      const olhando = Math.sign(origemX - alvo.x) === alvo.lado || Math.abs(origemX - alvo.x) < 4;
      const defendendo = alvo.noChao && olhando &&
        (alvo.estado === 'defesa' || alvo.estado === 'bloqueando' || (alvo.podeAgir() && alvo.ctrl.seg('def')));

      if (defendendo) {
        const perfeito = alvo.quadroTotal - alvo.defApertou <= 8 && !op.super;
        if (perfeito) {
          G.particulas.texto(alvo.x, alvo.y - 112, 'DEFESA PERFEITA!', '#ffe08a', 11);
          G.audio.tocar('perfeito');
          G.particulas.anel(alvo.x + alvo.lado * 16, alvo.y - 50, '#ffffff', 3, 16, 3);
          alvo.contra = 40; alvo.est.perfeitos++;
          alvo.ki = Math.min(G.Lutador.KI_MAX, alvo.ki + 25);
          alvo.mudar('defesa');
          if (!op.proj) { atk.atk = null; atk.mudar('atordoado'); atk.vx = -atk.lado * 2; }
          this.hitstop = 10;
          atk.combo = 0;
          return 'perfeito';
        }
        const chip = op.dano * (op.super ? 0.22 : op.proj ? 0.12 : 0.04);
        alvo.vida = Math.max(op.super ? 0 : 1, alvo.vida - chip);
        alvo.receberBloqueio({ bs: op.bs, kb: op.kb, lado });
        if (!op.proj && Math.abs(atk.x - alvo.x) < 70) atk.vx = -atk.lado * 1.6;
        G.audio.tocar('bloqueio');
        G.particulas.faisca(alvo.x + alvo.lado * 18, op.y, 'neutro', 0.3, -alvo.lado);
        alvo.ki = Math.min(G.Lutador.KI_MAX, alvo.ki + 4);
        atk.ki = Math.min(G.Lutador.KI_MAX, atk.ki + 2);
        this.hitstop = 4;
        atk.combo = 0; atk.comboDano = 0;
        if (alvo.vida <= 0) { alvo.receberAcerto(0, { lado, kb: 3, derruba: true }); }
        return 'bloqueou';
      }

      // acerto
      let mult = Math.max(0.35, 1 - Math.max(0, atk.combo - 2) * 0.08);
      let txt = null;
      if (alvo.estado === 'ataque' && alvo.atk && alvo.atk.fase === 's') { mult *= 1.2; op.hs += 6; txt = 'CONTRA!'; }
      if (op.contra) mult *= 1.25;
      if (alvo.chefe) mult *= 0.85;
      const dano = op.dano * mult * alvo.st.defesa;
      alvo.receberAcerto(dano, { lado, kb: op.kb, hs: op.hs, lev: op.lev, derruba: op.derruba });
      atk.combo++; atk.comboDano += dano; atk.comboMostrar = 70; atk.comboPulso = 1;
      atk.est.golpes++; atk.est.maiorCombo = Math.max(atk.est.maiorCombo, atk.combo);
      alvo.combo = 0; alvo.comboDano = 0;
      atk.ki = Math.min(G.Lutador.KI_MAX, atk.ki + (op.ki || 5));
      alvo.ki = Math.min(G.Lutador.KI_MAX, alvo.ki + dano * 0.1);
      this.hitstop = op.super ? 4 : Math.round(U.clamp(3 + dano / 14, 3, 11));
      this.camera.tremer(U.clamp(dano / 20, 1, 7));
      G.particulas.faisca(op.x, op.y, atk.def.faisca, U.clamp(dano / 60, 0.4, 1.6), lado);
      G.audio.tocar(dano > 75 ? 'acertoForte' : 'acerto');
      if (txt) G.particulas.texto(alvo.x, alvo.y - 110, txt, '#ff7a5a', 10);
      if (!atk.cpu || !alvo.cpu) G.vibrar(dano > 75 ? 35 : 12);
      if (!alvo.cpu && !alvo.remoto) G.entrada.vibrarJogador(alvo.indice, dano > 75 ? 260 : 120, dano > 75 ? 1 : 0.5);
      return 'acertou';
    }

    /* ---------------- Atualização (60 Hz) ---------------- */
    passo() {
      this.quadro++;
      G.entrada.atualizar();
      this.ias.forEach((ia) => ia.atualizar());
      const L = this.lutadores;

      if (L.some((l) => !l.cpu && l.ctrl.apertou && l.ctrl.apertou('pausa', 0))) {
        L.forEach((l) => l.ctrl.consumir && l.ctrl.consumir('pausa'));
        G.menus.pausar(); return;
      }
      // temporizadores de interface
      if (this.anuncio && this.anuncio.t > 0) this.anuncio.t--;
      this.nomesGolpe.forEach((n) => { if (n && n.t > 0) n.t--; });
      if (this.flashTela > 0) this.flashTela--;
      G.particulas.atualizar();
      this.clima.atualizar(this.camera);

      if (this.cinematica) {
        const c = this.cinematica, l = c.lutador;
        c.t++; l.t++; l.quadroTotal++;
        if (c.t % 2 === 0) { G.particulas.aura(l.x, l.y, l.def.cor, 100); G.particulas.aura(l.x, l.y, l.def.corClara, 90); }
        if (c.t % 10 === 0) G.particulas.anel(l.x, l.y - 50, l.def.cor, 3, 18, 2);
        this.camera.atualizar(L, G.tela.largVisao);
        if (c.t >= c.dur) this.liberarSuper();
        return;
      }
      if (this.hitstop > 0) { this.hitstop--; this.camera.atualizar(L, G.tela.largVisao); return; }
      if (this.lento > 0) {
        this.lento--;
        if (this.quadro % (this.lentoDiv || 2) !== 0) { this.camera.atualizar(L, G.tela.largVisao); return; }
      }

      L.forEach((l) => l.atualizar());
      if (L[0].noChao && L[1].noChao) L[0].empurrar(L[1]);
      // distância máxima entre os dois (senão, recuando até as paredes, os dois saem da câmera)
      const sep = L[1].x - L[0].x, SEP_MAX = 520;
      if (Math.abs(sep) > SEP_MAX) {
        const s = Math.sign(sep), exc = Math.abs(sep) - SEP_MAX;
        const fog0 = -s * L[0].vx > 0, fog1 = s * L[1].vx > 0;
        const p0 = fog0 && !fog1 ? 1 : (!fog0 && fog1 ? 0 : 0.5);
        L[0].x += s * exc * p0; L[1].x -= s * exc * (1 - p0);
      }
      for (const p of this.projeteis) p.atualizar(this);
      // choque de projéteis
      for (let i = 0; i < this.projeteis.length; i++) for (let j = i + 1; j < this.projeteis.length; j++) {
        const p = this.projeteis[i], q = this.projeteis[j];
        if (p.choca && q.choca && !p.morto && !q.morto && p.dono !== q.dono && p.ativo && q.ativo && U.colide(p.caixa(), q.caixa())) {
          p.morto = q.morto = true; p.explodir(); q.explodir();
          G.audio.tocar('explosao'); this.camera.tremer(4);
          G.particulas.texto((p.x + q.x) / 2, p.y - 20, 'CHOQUE!', '#fff', 10);
        }
      }
      this.projeteis = this.projeteis.filter((p) => !p.morto);

      // contadores de combo
      for (const f of L) {
        const alvo = f.rival;
        const emCombo = ['dano', 'danoAr', 'atordoado'].includes(alvo.estado);
        if (f.comboPulso > 0) f.comboPulso -= 0.1;
        if (emCombo && f.combo > 0) f.comboMostrar = 60;
        else if (f.comboMostrar > 0) { f.comboMostrar--; if (f.comboMostrar <= 0) { f.combo = 0; f.comboDano = 0; } }
        else { f.combo = 0; f.comboDano = 0; }
      }
      this.camera.atualizar(L, G.tela.largVisao);
      this.atualizarFluxo();
    }

    atualizarFluxo() {
      const [a, b] = this.lutadores;
      this.t++;
      switch (this.estado) {
        case 'intro':
          if (this.t === 30) {
            const final = a.vitorias === this.roundsParaVencer - 1 && b.vitorias === this.roundsParaVencer - 1 && this.rounds > 1;
            this.anunciar('READY...', { sub: final ? 'ROUND FINAL' : 'ROUND ' + this.round, dur: 70, cor: '#6ab8ff', tam: 40 });
            G.audio.tocar('anuncio');
          }
          if (this.t === 108) { this.anunciar('FIGHT!', { dur: 40, cor: '#ff5a3a', tam: 52 }); G.audio.tocar('gongo'); }
          if (this.t >= 120) {
            this.estado = 'luta'; this.travado = false;
            this.lutadores.forEach((l) => { if (l.estado === 'entrada') l.mudar('idle'); });
          }
          break;
        case 'luta':
          if (this.modo === 'treino') { this.atualizarTreino(); break; }
          if (this.tempo !== Infinity) this.tempo -= 1 / 60;
          if (a.vida <= 0 || b.vida <= 0) this.iniciarKO(false);
          else if (this.tempo <= 0) this.iniciarKO(true);
          break;
        case 'ko':
          if (this.t === 70) {
            if (this.vencedor >= 0) {
              const v = this.lutadores[this.vencedor];
              if (v.estado !== 'danoAr') { v.mudar('vitoria'); v.vx = 0; }
            }
          }
          if (this.t > 70 && this.vencedor >= 0) {
            const v = this.lutadores[this.vencedor];
            if (v.estado !== 'vitoria' && v.noChao && !['danoAr', 'caido'].includes(v.estado)) v.mudar('vitoria');
          }
          if (this.t === 110) {
            if (this.vencedor >= 0) {
              const v = this.lutadores[this.vencedor];
              const perfeito = v.vida >= v.vidaMax;
              this.anunciar(v.def.nome.toUpperCase(), { sub: perfeito ? 'VITÓRIA PERFEITA!' : 'VENCE O ROUND', dur: 110, cor: v.def.cor, tam: 26 });
            } else this.anunciar('EMPATE', { dur: 100, cor: '#cccccc' });
          }
          if (this.t === 230) {
            const ganhou = this.lutadores.find((l) => l.vitorias >= this.roundsParaVencer);
            if (ganhou || this.round >= this.rounds + 2) this.encerrar();
            else { this.round++; this.iniciarRound(); }
          }
          break;
      }
    }

    iniciarKO(tempoEsgotado) {
      const [a, b] = this.lutadores;
      this.estado = 'ko'; this.t = 0; this.travado = true;
      this.projeteis.forEach((p) => { if (p.super !== true) p.morto = true; });
      if (tempoEsgotado) {
        const pa = a.vida / a.vidaMax, pb = b.vida / b.vidaMax;
        this.vencedor = Math.abs(pa - pb) < 0.001 ? -1 : pa > pb ? 0 : 1;
        this.anunciar('TEMPO!', { dur: 70, cor: '#ffd36b', tam: 42 });
        G.audio.tocar('gongo');
        if (this.vencedor >= 0) { const p = this.lutadores[1 - this.vencedor]; p.mudar('dano'); p.stun = 9999; }
      } else {
        const mortos = this.lutadores.filter((l) => l.vida <= 0);
        this.vencedor = mortos.length === 2 ? -1 : (a.vida <= 0 ? 1 : 0);
        this.lento = 70; this.lentoDiv = 3;
        this.flashTela = 10;
        this.anunciar('K.O.', { dur: 80, cor: '#ff2a2a', tam: 56 });
        G.audio.tocar('ko');
        this.camera.tremer(10);
        G.vibrar(120);
        mortos.forEach((m) => { if (!m.cpu && !m.remoto) G.entrada.vibrarJogador(m.indice, 600, 1); });
        mortos.forEach((m) => G.particulas.faisca(m.x, m.y - 50, m.rival.def.faisca, 2));
      }
      if (this.vencedor >= 0) this.lutadores[this.vencedor].vitorias++;
      this.ias.forEach((ia) => ia.limpar());
    }

    atualizarTreino() {
      const [a, b] = this.lutadores;
      a.ki = Math.min(G.Lutador.KI_MAX, a.ki + 0.6);
      for (const l of this.lutadores) {
        if (l.vida <= 0) { l.vida = 1; }
        if (!['dano', 'danoAr', 'caido', 'atordoado'].includes(l.estado) && l.vida < l.vidaMax) {
          l.regen = (l.regen || 0) + 1;
          if (l.regen > 60) { l.vida = l.vidaMax; l.regen = 0; }
        } else l.regen = 0;
      }
      b.ki = Math.min(G.Lutador.KI_MAX, b.ki + 1);
    }

    encerrar() {
      if (this.encerrada) return;
      this.encerrada = true;
      const v = this.lutadores.findIndex((l) => l.vitorias >= this.roundsParaVencer);
      const venc = this.lutadores[v >= 0 ? v : 0];
      G.audio.pararMusica();
      this.op.aoTerminar && this.op.aoTerminar({
        vencedor: v, lutadores: this.lutadores, vidaRestante: venc.vida / venc.vidaMax, tempoRestante: this.tempo,
        est: this.lutadores.map((l) => l.est)
      });
    }

    /* ---------------- Desenho ---------------- */
    desenhar(ctx, tela) {
      const { escala, largVisao: L } = tela;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, tela.canvas.width, tela.canvas.height);
      ctx.save();
      this.camera.aplicar(ctx, escala, L);
      G.cenarios.desenharFundo(ctx, this.cen, this.camera, this.quadro);
      const cin = this.cinematica;
      const escurece = cin ? U.clamp(cin.t / 10, 0, 1) * 0.7 : this.lutadores.some((l) => l.superAtivo > 0) ? 0.35 : 0;
      if (escurece > 0) {
        ctx.fillStyle = 'rgba(4,2,10,' + escurece + ')';
        ctx.fillRect(-200, -200, G.LARGURA_ARENA + 400, G.ALTURA + 400);
        if (cin) this.desenharLinhasCinema(ctx, cin);
      }
      const [a, b] = this.lutadores;
      a.desenharSombra(ctx); b.desenharSombra(ctx);
      // quem está atacando fica na frente
      const frente = (b.estado === 'ataque' || b.estado === 'superExec' || b.estado === 'superPose') ? b : a;
      const tras = frente === a ? b : a;
      tras.desenhar(ctx);
      for (const p of this.projeteis) if (p.tipo === 'erupcao') p.desenhar(ctx);
      frente.desenhar(ctx);
      for (const p of this.projeteis) if (p.tipo !== 'erupcao') p.desenhar(ctx);
      G.particulas.desenhar(ctx);
      G.cenarios.desenharFrente(ctx, this.cen, this.clima, this.camera);
      ctx.restore();
      if (this.flashTela > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + this.flashTela / 14 + ')';
        ctx.fillRect(0, 0, tela.canvas.width, tela.canvas.height);
      }
      ctx.setTransform(escala, 0, 0, escala, 0, 0);
      this.desenharVinheta(ctx, L);
      G.hud.desenhar(ctx, this, L);
    }

    desenharLinhasCinema(ctx, cin) {
      const l = cin.lutador;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) {
        const ang = i / 18 * Math.PI * 2 + cin.t * 0.01;
        const r0 = 40 + ((cin.t * 4 + i * 13) % 60);
        ctx.strokeStyle = U.hexRgba(l.def.corClara, 0.18);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(l.x + Math.cos(ang) * r0, l.y - 50 + Math.sin(ang) * r0);
        ctx.lineTo(l.x + Math.cos(ang) * (r0 + 120), l.y - 50 + Math.sin(ang) * (r0 + 120));
        ctx.stroke();
      }
      ctx.restore();
    }

    desenharVinheta(ctx, L) {
      if (!this._vinheta || this._vinhetaL !== L) {
        const g = ctx.createRadialGradient(L / 2, G.ALTURA / 2, G.ALTURA * 0.45, L / 2, G.ALTURA / 2, L * 0.75);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
        this._vinheta = g; this._vinhetaL = L;
      }
      ctx.fillStyle = this._vinheta; ctx.fillRect(0, 0, L, G.ALTURA);
    }
  }

  G.Batalha = Batalha;
})();
