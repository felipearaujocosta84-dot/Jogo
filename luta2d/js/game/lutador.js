/* Lutador: máquina de estados, movimento, golpes, combos, defesa, esquiva, contra-ataque e desenho. */
(function () {
  const U = G.util;

  // Valores base dos golpes (em quadros a 60 fps). cx/cy/w/h = caixa de acerto relativa aos pés.
  const GOLPES = {
    soco:    { nome: 'Soco', s: 4, a: 3, r: 10, dano: 36, hs: 16, bs: 9, kb: 1.6, cx: 10, cy: 62, w: 38, h: 24, som: 'leve', ki: 7, prox: ['chute', 'pesado', 'especial', 'investida', 'super'] },
    chute:   { nome: 'Chute', s: 5, a: 4, r: 11, dano: 42, hs: 17, bs: 10, kb: 2.2, cx: 6, cy: 40, w: 46, h: 32, som: 'leve', ki: 8, prox: ['arma', 'pesado', 'especial', 'investida', 'super'] },
    arma:    { nome: 'Golpe de Arma', s: 7, a: 5, r: 15, dano: 64, hs: 22, bs: 13, kb: 3.4, cx: 4, cy: 56, w: 62, h: 56, som: 'corte', ki: 11, prox: ['pesado', 'especial', 'investida', 'super'] },
    aereo:   { nome: 'Golpe Aéreo', s: 5, a: 8, r: 9, dano: 48, hs: 18, bs: 11, kb: 2, cx: 4, cy: 46, w: 52, h: 52, som: 'corte', ki: 8, ar: true, prox: ['especial'] },
    pesado:  { nome: 'Golpe Pesado', s: 13, a: 7, r: 20, dano: 100, hs: 26, bs: 16, kb: 4.6, lev: -5.6, derruba: true, cx: 2, cy: 60, w: 78, h: 66, som: 'pesado', ki: 15, prox: ['especial', 'investida', 'super'] },
    especial:{ nome: 'Especial', s: 14, a: 2, r: 18, proj: true, kiCusto: 50, som: 'energia', prox: ['super'] },
    investida:{ nome: 'Investida', s: 9, a: 24, r: 16, dano: 32, golpes: 3, intervalo: 8, hs: 18, bs: 10, kb: 1.4, mov: 7.2, cx: -4, cy: 54, w: 62, h: 64, som: 'corte', kiCusto: 100, ki: 0, derrubaUltimo: true, prox: ['super'] }
  };
  const CUSTO_SUPER = 200, KI_MAX = 300;

  class Lutador {
    constructor(id, indice, ctrl, op) {
      op = op || {};
      this.id = id; this.def = window.PERSONAGENS[id]; this.st = this.def.stats;
      this.indice = indice; this.ctrl = ctrl; this.cpu = !!op.cpu; this.chefe = !!op.chefe; this.remoto = !!op.remoto;
      this.vidaMax = this.chefe ? 1300 : 1000;
      this.paleta = op.paleta || null;
      this.reset(indice === 0 ? G.LARGURA_ARENA / 2 - 110 : G.LARGURA_ARENA / 2 + 110);
      this.vitorias = 0;
      this.est = { golpes: 0, maiorCombo: 0, especiais: 0, perfeitos: 0 };
    }
    reset(x) {
      this.x = x; this.y = G.CHAO; this.vx = 0; this.vy = 0;
      this.lado = this.indice === 0 ? 1 : -1;
      this.vida = this.vidaMax; this.vidaVisual = this.vidaMax; this.ki = this.chefe ? 150 : 60;
      this.estado = 'entrada'; this.t = 0; this.atk = null; this.stun = 0;
      this.invuln = 0; this.flash = 0; this.pulos = this.st.pulosAereos; this.esquivaAr = true;
      this.rastro = []; this.combo = 0; this.comboDano = 0; this.danoSofridoCombo = 0;
      this.contra = 0; this.defApertou = -99; this.ko = false; this.quadroTotal = 0;
      this.tempoChao = 0; this.semKiAviso = 0; this.textoTimer = 0; this.superAtivo = 0;
      // transformação (personagens com def.transformacao): volta à forma normal a cada round
      this.despertada = false; this.st = this.def.stats;
      this.pocoes = 1; this.ocioso = 0;
    }
    get noChao() { return this.y >= G.CHAO - 0.01; }
    get rival() { return this.batalha.lutadores[1 - this.indice]; }

    mudar(estado) { if (estado !== 'idle' && estado !== 'descanso') this.ocioso = 0; this.estado = estado; this.t = 0; }

    podeAgir() { return ['idle', 'andar', 'recuar', 'correr', 'correrTras', 'defesa', 'carregar'].includes(this.estado); }

    caixaCorpo() {
      if (this.estado === 'caido' || this.estado === 'derrota') return { x: this.x - 30, y: this.y - 20, w: 60, h: 20 };
      const h = this.estado === 'esquiva' ? 70 : 92;
      return { x: this.x - 17, y: this.y - h, w: 34, h };
    }
    caixaGolpe(g) {
      // golpe ao redor do corpo (ex.: dança das lâminas): acerta dos dois lados
      if (g.areaRedor) return { x: this.x - g.areaRedor, y: this.y - g.cy - g.h / 2, w: g.areaRedor * 2, h: g.h };
      if (g.caixaQuadro) {
        // área de acerto = o que o quadro atual desenha à frente do lutador (golpe/efeito da folha)
        const f = G.sprites.quadro(this.id, this.quadroAtual().q);
        if (f) {
          const k = G.sprites.escala(this.id) * (f[6] || 1);
          const frente = Math.max(g.cx + g.w, (f[2] - f[4]) * k - 4);
          const y0 = Math.min(this.y - g.cy - g.h / 2, this.y - f[5] * k), y1 = Math.max(this.y - g.cy + g.h / 2, this.y + (f[3] - f[5]) * k);
          const x0 = this.x + this.lado * g.cx, x1 = this.x + this.lado * frente;
          return { x: Math.min(x0, x1), y: y0, w: Math.abs(x1 - x0), h: y1 - y0 };
        }
      }
      const x0 = this.x + this.lado * g.cx;
      const x1 = this.x + this.lado * (g.cx + g.w);
      return { x: Math.min(x0, x1), y: this.y - g.cy - g.h / 2, w: g.w, h: g.h };
    }

    /* ---------------- Atualização ---------------- */
    atualizar() {
      const c = this.ctrl, r = this.rival;
      this.t++; this.quadroTotal++;
      if (this.flash > 0) this.flash--;
      if (this.invuln > 0) this.invuln--;
      if (this.contra > 0) this.contra--;
      if (this.semKiAviso > 0) this.semKiAviso--;
      if (c.apertou('def', 0)) this.defApertou = this.quadroTotal;
      this.vidaVisual = this.vidaVisual > this.vida ? Math.max(this.vida, this.vidaVisual - 6) : this.vida;

      const f = this['e_' + this.estado];
      if (f) f.call(this, c, r);

      // física
      if (!this.noChao || this.vy < 0) {
        this.vy += G.GRAVIDADE * (this.estado === 'danoAr' ? 0.85 : 1);
        this.y += this.vy;
        if (this.y >= G.CHAO) { this.y = G.CHAO; this.aterrissar(); }
      }
      this.x += this.vx;
      // distância percorrida: comanda o ciclo de passos (pernas sincronizadas com o deslocamento)
      if (this.noChao) this.passo = (this.passo || 0) + Math.abs(this.vx);
      // atrito
      if (this.noChao && !['andar', 'recuar', 'correr', 'correrTras', 'esquiva', 'ataque', 'teleporte'].includes(this.estado)) this.vx *= 0.8;
      if (this.estado === 'ataque' && this.noChao && !(this.atk && this.atk.g.mov && this.atk.fase === 'a')) this.vx *= 0.82;
      this.x = U.clamp(this.x, 24, G.LARGURA_ARENA - 24);

      // rastro (imagens residuais)
      const rapido = ['esquiva', 'correr', 'correrTras', 'teleporte'].includes(this.estado) || (this.atk && this.atk.g.mov && this.atk.fase === 'a') || this.superAtivo > 0;
      if (rapido && this.t % 3 === 0) {
        const q = this.quadroAtual();
        this.rastro.push({ q: q.q, x: this.x, y: this.y, lado: this.lado, vida: 14, op: q.op });
      }
      for (let i = this.rastro.length - 1; i >= 0; i--) if (--this.rastro[i].vida <= 0) this.rastro.splice(i, 1);

      if (this.st.regenMP && this.batalha.estado === 'luta') this.ki = Math.min(KI_MAX, this.ki + this.st.regenMP);
      // partículas de aura
      if (this.despertada && this.quadroTotal % 7 === 0) G.particulas.aura(this.x, this.y, this.def.corClara, 70);
      if (this.estado === 'carregar' || this.estado === 'superPose' || this.estado === 'transformar' || (this.chefe && this.t % 5 === 0)) {
        G.particulas.aura(this.x, this.y, this.def.cor, 90);
        if (this.estado === 'carregar' && this.t % 2 === 0) G.particulas.aura(this.x, this.y, this.def.corClara, 70);
      }
    }

    virarParaRival() {
      const r = this.rival;
      if (Math.abs(r.x - this.x) > 4) this.lado = r.x > this.x ? 1 : -1;
    }

    aterrissar() {
      if (this.estado === 'danoAr') {
        G.audio.tocar('queda'); G.particulas.poeira(this.x, this.y, 10);
        this.batalha.camera.tremer(3);
        if (this.vida > 0 && this.ctrl.apertou('desv', 10)) { // recuperação rápida
          this.ctrl.consumir('desv');
          this.mudar('levantar'); this.invuln = 24; this.vx = -this.lado * 3; this.t = 10;
          G.particulas.texto(this.x, this.y - 100, 'RECUPERAÇÃO!', '#9cffb0', 10);
          G.audio.tocar('esquiva');
        } else {
          this.mudar('caido'); this.vx *= 0.3;
        }
        this.vy = 0; return;
      }
      this.vy = 0; this.pulos = this.st.pulosAereos; this.esquivaAr = true;
      if (this.estado === 'pulo' || this.estado === 'queda') { this.mudar('idle'); G.particulas.poeira(this.x, this.y, 4); }
      if (this.estado === 'ataque' && this.atk && this.atk.g.ar) { this.atk = null; this.mudar('idle'); }
      if (this.estado === 'esquiva' && this.t > 10) this.mudar('idle');
    }

    // ----- estados -----
    e_entrada() { if (this.t > 90) this.mudar('idle'); }
    e_vitoria() { this.vx *= 0.8; if (this.t % 6 === 0) G.particulas.aura(this.x, this.y, this.def.corClara, 100); }
    e_derrota() { this.vx *= 0.9; }

    e_idle(c, r) {
      this.controleChao(c, r);
      // parado por um tempo (sem apertar nada): senta e depois cochila (animações de "vida" do elenco)
      if (this.estado === 'idle' && !this.cpu && this.batalha.estado === 'luta') {
        this.ocioso++;
        const a = this.def.anim;
        if (this.ocioso > 360 && ((a.sentar && a.sentar.length) || (a.dormir && a.dormir.length))) this.mudar('descanso');
      }
    }
    e_descanso(c) {
      this.vx *= 0.8;
      const acordou = ['atq', 'arma', 'esp', 'def', 'desv', 'sup', 'cima'].some((k) => c.apertou(k, 2)) ||
        ['direita', 'esquerda', 'baixo', 'def'].some((k) => c.seg(k)) || this.batalha.travado;
      if (acordou) { this.mudar('idle'); this.ocioso = 0; }
    }
    // provocação (acenar): parado e vulnerável; ao terminar ganha MP
    e_provocar() {
      this.vx *= 0.8;
      const fim = this.def.anim.provocar.length * ((this.def.velAnim || {}).provocar || 8);
      if (this.t >= fim) { this.ki = Math.min(KI_MAX, this.ki + 30); G.particulas.texto(this.x, this.y - 110, '+MP', this.def.corClara, 9); this.mudar('idle'); }
    }
    // poção: pega (interagir_pegar) e bebe (beber_pocao); cura ao terminar. Uma por round.
    e_pocao() {
      this.vx *= 0.8;
      const a = this.def.anim, VA = this.def.velAnim || {};
      const fim = a.pegar.length * (VA.pegar || 8) + (a.pocao ? a.pocao.length : 0) * (VA.pocao || 8);
      if (this.t % 8 === 0) G.particulas.aura(this.x, this.y, '#7dff9a', 80);
      if (this.t >= fim) {
        const cura = Math.round(this.vidaMax * 0.2);
        this.vida = Math.min(this.vidaMax, this.vida + cura);
        G.particulas.texto(this.x, this.y - 112, '+' + cura + ' HP', '#7dff9a', 10);
        G.audio.tocar('perfeito');
        this.mudar('idle');
      }
    }
    e_andar(c, r) { this.controleChao(c, r); }
    e_recuar(c, r) { this.controleChao(c, r); }
    e_correr(c, r) {
      this.controleChao(c, r);
      if (this.estado === 'correr' && this.t % 10 === 0) G.particulas.poeira(this.x - this.lado * 10, this.y, 2, -this.lado);
    }
    e_correrTras(c, r) {
      this.controleChao(c, r);
      // recua correndo: a poeira sobe à frente dos pés, no sentido do rival
      if (this.estado === 'correrTras' && this.t % 9 === 0) G.particulas.poeira(this.x + this.lado * 8, this.y, 2, this.lado);
    }
    e_defesa(c, r) { this.controleChao(c, r); }
    e_carregar(c, r) {
      this.ki = Math.min(KI_MAX, this.ki + 1.05);
      if (this.t % 18 === 1) G.audio.tocar('carregar');
      if (this.t % 12 === 0) G.particulas.anel(this.x, this.y - 4, this.def.cor, 2.4, 16, 2);
      this.controleChao(c, r);
    }

    controleChao(c, r) {
      if (this.batalha.travado) { if (this.estado !== 'idle') this.mudar('idle'); this.vx *= 0.7; return; }
      this.virarParaRival();
      const frente = this.lado === 1 ? 'direita' : 'esquerda';
      const tras = this.lado === 1 ? 'esquerda' : 'direita';
      const B = 6; // buffer de comandos

      // contra-ataque após esquiva perfeita / defesa perfeita
      if (this.contra > 0 && (c.apertou('atq', B) || c.apertou('arma', B))) {
        c.consumir('atq'); c.consumir('arma');
        this.teleporteContra(); return;
      }
      if (c.apertou('sup', B)) { c.consumir('sup'); if (this.tentarSuper()) return; }
      const a = this.def.anim;
      if (c.seg('baixo') && c.apertou('esp', B) && a.pegar && a.pegar.length) {
        c.consumir('esp');
        if (this.pocoes > 0) { this.pocoes--; this.mudar('pocao'); this.vx = 0; this.batalha.anunciarGolpe(this, 'Poção'); return; }
        if (!this.cpu) G.particulas.texto(this.x, this.y - 108, 'SEM POÇÃO', '#9ab8ff', 9);
      }
      if (c.seg('baixo') && c.apertou('arma', B) && a.provocar && a.provocar.length && this.def.tardio) {
        c.consumir('arma'); this.mudar('provocar'); this.vx = 0; return;
      }
      if (c.apertou('esp', B)) {
        c.consumir('esp');
        if (c.seg(frente) || c.correndo) { if (this.iniciarGolpe('investida')) return; }
        else if (this.iniciarGolpe('especial')) return;
      }
      if (c.apertou('arma', B)) { c.consumir('arma'); if (this.iniciarGolpe('pesado')) return; }
      if (c.apertou('atq', B)) { c.consumir('atq'); if (this.iniciarGolpe('soco')) return; }
      if (c.apertou('desv', B)) { c.consumir('desv'); this.esquivar(c.seg(frente) ? 1 : -1); return; }
      if (c.apertou('cima', 3)) { c.consumir('cima'); this.pular(c); return; }

      if (c.seg('def')) {
        if (this.estado !== 'defesa') this.mudar('defesa');
        this.vx *= 0.6; return;
      }
      if (c.seg('baixo')) { if (this.estado !== 'carregar') this.mudar('carregar'); this.vx *= 0.6; return; }

      const dir = (c.seg('direita') ? 1 : 0) - (c.seg('esquerda') ? 1 : 0);
      if (dir !== 0) {
        // para trás o lutador continua de frente para o rival (virarParaRival acima) e usa
        // as animações próprias de recuo: 'recuar' (andando) e 'correrTras' (correndo)
        const frenteDir = dir === this.lado;
        const corre = c.correndo;
        const vel = frenteDir ? (corre ? this.st.correr : this.st.andar)
          : (corre ? this.st.correr * 0.72 : this.st.andar * 0.82);
        this.vx = dir * vel;
        const novo = frenteDir ? (corre ? 'correr' : 'andar') : (corre ? 'correrTras' : 'recuar');
        if (this.estado !== novo) this.mudar(novo);
      } else if (this.estado !== 'idle') this.mudar('idle');
      // não atravessa o rival
      this.empurrar(r);
    }

    empurrar(r) {
      if (!r.noChao || !this.noChao || r.estado === 'caido') return;
      const d = r.x - this.x, min = 30;
      if (Math.abs(d) < min) {
        const p = (min - Math.abs(d)) / 2 * Math.sign(d || this.lado);
        this.x -= p; r.x += p;
      }
    }

    pular(c) {
      const dir = (c.seg('direita') ? 1 : 0) - (c.seg('esquerda') ? 1 : 0);
      this.vy = -this.st.pulo; this.vx = dir * (c.correndo ? 3.6 : 2.4);
      this.mudar('pulo'); G.audio.tocar('pulo'); G.particulas.poeira(this.x, this.y, 5);
    }

    e_pulo(c) { this.controleAr(c); }
    e_queda(c) { this.controleAr(c); }
    controleAr(c) {
      if (this.vy > 0 && this.estado === 'pulo') this.estado = 'queda';
      if (this.batalha.travado) return;
      const dir = (c.seg('direita') ? 1 : 0) - (c.seg('esquerda') ? 1 : 0);
      this.vx = U.clamp(this.vx + dir * 0.12, -3.8, 3.8);
      if (c.apertou('atq', 5) || c.apertou('arma', 5)) { c.consumir('atq'); c.consumir('arma'); this.iniciarGolpe('aereo'); return; }
      if (c.apertou('esp', 5)) { c.consumir('esp'); if (this.iniciarGolpe('especial')) return; }
      if (c.apertou('sup', 5)) { c.consumir('sup'); if (this.tentarSuper()) return; }
      if (c.apertou('cima', 3) && this.pulos > 0) {
        c.consumir('cima'); this.pulos--;
        this.vy = -this.st.pulo * 0.85; this.vx = dir * 2.6; this.mudar('pulo');
        G.audio.tocar('pulo'); G.particulas.anel(this.x, this.y - 10, this.def.corClara, 2, 12, 2);
      }
      if (c.apertou('desv', 4) && this.esquivaAr) { c.consumir('desv'); this.esquivaAr = false; this.esquivar(dir === this.lado ? 1 : (dir === 0 ? 1 : -1), true); }
    }

    esquivar(sentido, noAr) {
      this.mudar('esquiva');
      const longa = this.st.esquivaLonga ? 1.35 : 1;
      this.vx = this.lado * sentido * 6.2 * longa;
      this.esquivaSentido = sentido;
      if (noAr) this.vy = -1.5;
      this.invuln = 16;
      G.audio.tocar('esquiva');
      G.particulas.poeira(this.x, this.y, 4, -this.lado * sentido);
    }
    e_esquiva() {
      this.vx *= 0.9;
      // esquiva em pétalas (def.esquivaAtras): some e reaparece atrás do rival, se ele estiver perto
      if (this.def.esquivaAtras && this.t === 8 && this.noChao) {
        const r = this.rival, d = r.x - this.x;
        if (Math.abs(d) < 190 && this.esquivaSentido > 0) {
          G.particulas.anel(this.x, this.y - 50, this.def.corClara, 3, 14, 2);
          this.x = U.clamp(r.x + Math.sign(d || this.lado) * 44, 24, G.LARGURA_ARENA - 24);
          this.vx = 0; this.virarParaRival();
          G.particulas.anel(this.x, this.y - 50, this.def.corClara, 3, 14, 2);
          G.audio.tocar('teleporte');
        }
      }
      if (this.t > 22) this.mudar(this.noChao ? 'idle' : 'queda');
    }

    teleporteContra() {
      const r = this.rival;
      G.audio.tocar('teleporte');
      G.particulas.anel(this.x, this.y - 50, this.def.corClara, 3, 14, 2);
      this.x = U.clamp(r.x - r.lado * 46, 24, G.LARGURA_ARENA - 24);
      this.y = Math.min(G.CHAO, r.y); this.vy = 0;
      this.lado = r.x > this.x ? 1 : -1;
      this.contra = 0;
      G.particulas.anel(this.x, this.y - 50, this.def.corClara, 3, 14, 2);
      G.particulas.texto(this.x, this.y - 110, 'CONTRA-ATAQUE!', '#ffe08a', 12);
      this.iniciarGolpe('arma', true);
      this.atk.contra = true;
    }

    custoKi(nome) {
      if (nome === 'especial') return this.st.kiEspecial || GOLPES.especial.kiCusto;
      return GOLPES[nome].kiCusto || 0;
    }

    iniciarGolpe(nome, gratis) {
      // propriedades/durações por personagem (e da forma despertada: chave "<golpe>Despertada")
      const chave = this.despertada && this.def.golpes[nome + 'Despertada'] ? nome + 'Despertada' : nome;
      const pg = this.def.propsGolpes && this.def.propsGolpes[chave];
      const g = pg ? Object.assign({}, GOLPES[nome], pg) : GOLPES[nome];
      const dg = this.def.durGolpes && this.def.durGolpes[chave];
      const custo = gratis ? 0 : this.custoKi(nome);
      if (this.ki < custo) { this.avisoSemKi(); return false; }
      this.ki -= custo;
      const rapido = this.st.rapido ? 1 : 0;
      const forca = this.st.forca * (this.chefe ? 1.12 : 1);
      const d0 = dg || g;
      this.atk = { nome, g, fase: 's', t: 0, acertos: 0, acertou: false, ultimoAcerto: -99, forca, dur: { s: Math.max(2, d0.s - rapido), a: d0.a, r: Math.max(4, d0.r - rapido) } };
      this.mudar('ataque');
      if (nome === 'especial' || nome === 'investida') { this.est.especiais++; G.audio.tocar('energia'); }
      if (nome === 'investida') {
        const nomeInv = this.def.investida.nome;
        this.batalha.anunciarGolpe(this, nomeInv);
      }
      if (nome === 'especial') {
        const tr = this.def.transformacao;
        this.batalha.anunciarGolpe(this, (this.despertada && tr && tr.nomeMagia) || this.projetilAtual().nome);
      }
      return true;
    }

    projetilAtual() {
      const tr = this.def.transformacao;
      return (this.despertada && tr && tr.projetil) || this.def.projetil;
    }

    avisoSemKi() {
      if (this.semKiAviso > 0) return;
      this.semKiAviso = 40;
      if (!this.cpu) G.particulas.texto(this.x, this.y - 108, 'KI INSUFICIENTE', '#9ab8ff', 9);
    }

    tentarSuper() {
      // personagem com transformação: o primeiro SUPER desperta (sem custo); o supremo exige a forma despertada
      if (this.def.transformacao && !this.despertada) {
        if (!this.noChao) return false;
        this.iniciarTransformacao(); return true;
      }
      if (this.ki < CUSTO_SUPER) { this.avisoSemKi(); return false; }
      this.ki -= CUSTO_SUPER;
      this.batalha.iniciarSuper(this);
      return true;
    }

    e_ataque(c, r) {
      const A = this.atk;
      if (!A) { this.mudar('idle'); return; }
      A.t++;
      const g = A.g;
      if (A.fase === 's' && A.t >= A.dur.s) {
        A.fase = 'a'; A.t = 0;
        G.audio.tocar(g.som);
        if (g.proj || g.projetil) this.batalha.dispararProjetil(this, g.projetil);
        if (g.mov) this.vx = this.lado * g.mov;
        if (this.atk.nome === 'pesado' || this.atk.nome === 'arma') this.vx = this.lado * 2.2;
        if (A.nome === 'investida' && this.def.investida.tipo === 'area') this.vx = 0;
      } else if (A.fase === 'a') {
        if (g.mov && this.def.investida.tipo !== 'area') this.vx = this.lado * g.mov;
        if (g.dano) this.verificarAcerto(r);
        if (A.t >= A.dur.a) { A.fase = 'r'; A.t = 0; if (g.mov) this.vx *= 0.3; }
      } else if (A.fase === 'r' && A.t >= A.dur.r) {
        this.atk = null;
        this.mudar(this.noChao ? 'idle' : 'queda');
        return;
      }
      // cancelamentos (combos)
      if ((A.fase === 'a' && A.t > 1) || A.fase === 'r') {
        const B = 8;
        const frente = this.lado === 1 ? 'direita' : 'esquerda';
        let prox = null;
        if (c.apertou('sup', B) && g.prox && g.prox.includes('super')) { c.consumir('sup'); if (this.tentarSuper()) return; }
        if (c.apertou('esp', B)) prox = (c.seg(frente) ? 'investida' : 'especial');
        else if (c.apertou('arma', B)) prox = 'pesado';
        else if (c.apertou('atq', B)) prox = A.nome === 'soco' ? 'chute' : A.nome === 'chute' ? 'arma' : null;
        if (prox && g.prox && g.prox.includes(prox) && (A.acertou || A.fase === 'r' || prox === 'chute' || prox === 'arma')) {
          ['esp', 'arma', 'atq'].forEach((k) => c.consumir(k));
          if (this.noChao || prox === 'especial') this.iniciarGolpe(prox);
        }
      }
    }

    verificarAcerto(r) {
      const A = this.atk, g = A.g;
      const maxGolpes = g.golpes || 1;
      if (A.acertos >= maxGolpes) return;
      if (A.acertos > 0 && A.t - A.ultimoAcerto < (g.intervalo || 99)) return;
      let caixa;
      if (A.nome === 'investida' && this.def.investida.tipo === 'area') caixa = { x: this.x - 70, y: this.y - 80, w: 140, h: 80 };
      else caixa = this.caixaGolpe(g);
      if (!U.colide(caixa, r.caixaCorpo())) return;
      const ultimo = A.acertos === maxGolpes - 1;
      const res = this.batalha.resolverAcerto(this, r, {
        dano: g.dano * A.forca, hs: g.hs, bs: g.bs, kb: g.kb, lev: g.lev || (ultimo && g.derrubaUltimo ? -5 : 0),
        derruba: g.derruba || (ultimo && g.derrubaUltimo), ki: g.ki, som: A.nome, contra: A.contra,
        x: (caixa.x + caixa.w / 2 + r.x) / 2, y: caixa.y + caixa.h / 2
      });
      if (res !== 'esquivou') { A.acertos++; A.acertou = true; A.ultimoAcerto = A.t; }
    }

    receberAcerto(dano, op) {
      this.vida = Math.max(0, this.vida - dano);
      this.flash = 6;
      this.atk = null; this.superAtivo = 0;
      const dir = op.lado;
      if (op.derruba || !this.noChao || this.vida <= 0 || op.lev) {
        this.mudar('danoAr');
        this.vy = op.lev || (this.noChao ? -4.2 : -3.2);
        if (this.vida <= 0) this.vy = -6.5;
        this.vx = dir * (op.kb * 0.9 + 1.2) / this.st.peso;
        this.y -= 1;
      } else {
        this.mudar('dano'); this.stun = op.hs;
        this.vx = dir * op.kb / this.st.peso;
      }
    }
    receberBloqueio(op) {
      this.mudar('bloqueando'); this.stun = op.bs;
      this.vx = op.lado * (op.kb * 0.9 + 1);
    }

    e_dano() { if (this.t >= this.stun) { this.mudar('idle'); this.batalha.fimCombo(this); } }
    e_bloqueando(c) { if (this.t >= this.stun) this.mudar(c.seg('def') ? 'defesa' : 'idle'); }
    e_atordoado() {
      if (this.t % 8 === 0) G.particulas.add({ tipo: 'estrela', x: this.x + U.rand(-10, 10), y: this.y - 100, cor: '#ffe08a', vida: 10, tam: 6, rot: 0 });
      if (this.t > 34) this.mudar('idle');
    }
    e_danoAr() { /* física cuida */ }
    e_caido() {
      this.vx *= 0.8;
      if (this.vida <= 0) { if (this.t > 2) this.ko = true; return; }
      if (this.t > 38) { this.mudar('levantar'); this.invuln = 26; this.batalha.fimCombo(this); }
    }
    e_levantar() { if (this.t > 22) this.mudar('idle'); }
    e_superPose() { this.vx = 0; }

    // transformação: toca a animação inteira (invulnerável) e então desperta: dano ×bonusForca,
    // especial vira a magia azul, idle vira a forma despertada e o SUPER passa a ser o Ataque Supremo
    iniciarTransformacao() {
      const tr = this.def.transformacao;
      this.mudar('transformar'); this.vx = 0; this.atk = null;
      this.invuln = this.def.anim.transformar.length * tr.vel + 6;
      this.batalha.anunciarGolpe(this, tr.nome);
      G.audio.tocar('carregar');
      G.particulas.anel(this.x, this.y - 50, this.def.corClara, 3, 18, 3);
    }
    e_transformar() {
      this.vx = 0;
      const tr = this.def.transformacao, fim = this.def.anim.transformar.length * tr.vel;
      if (this.t % 10 === 0) G.particulas.anel(this.x, this.y - 4, this.def.corClara, 2.4, 16, 2);
      if (this.t >= fim) {
        this.despertada = true;
        this.st = Object.assign({}, this.def.stats, { forca: this.def.stats.forca * (tr.bonusForca || 1.25) });
        G.audio.tocar('super');
        G.particulas.anel(this.x, this.y - 50, '#ffffff', 5, 24, 4);
        G.particulas.texto(this.x, this.y - 118, tr.nome.toUpperCase() + '!', this.def.corClara, 11);
        this.batalha.camera.tremer(4);
        this.mudar('idle');
      }
    }
    e_superExec() {
      this.vx *= 0.8;
      if (this.t > (this.superDur || 60)) { this.superAtivo = 0; this.mudar('idle'); }
    }

    /* ---------------- Desenho ---------------- */
    quadroAtual() {
      const a = this.def.anim, t = this.t;
      // velocidades/animações não cíclicas opcionais por personagem (def.velAnim, def.animUmaVez)
      const VA = this.def.velAnim || {}, umaVez = this.def.animUmaVez || [];
      const est = this.estado;
      const ciclo = (lista, vel) => {
        const k = Math.floor(t / (VA[est] || vel));
        return lista[umaVez.includes(est) ? Math.min(k, lista.length - 1) : k % lista.length];
      };
      // ciclo por distância: cada quadro avança após 'px' pixels percorridos
      const passos = (lista, px) => lista[Math.floor((this.passo || 0) / px) % lista.length];
      const fase = (px, n) => ((this.passo || 0) / (px * n)) * Math.PI * 2;
      let q, op = {};
      switch (this.estado) {
        case 'idle': q = this.despertada && a.idleDespertada
          ? a.idleDespertada[Math.floor(t / (VA.idleDespertada || 14)) % a.idleDespertada.length] : ciclo(a.idle, 14); op.sy = 1 + Math.sin(this.quadroTotal * 0.09) * 0.012; break;
        case 'andar': q = passos(a.andar, 10); op.dy = -Math.abs(Math.sin(fase(10, a.andar.length) * a.andar.length / 2)) * 1.5; break;
        case 'correr': q = passos(a.correr, 20); op.rot = 0.05; break;
        case 'recuar': {
          // recuo: ciclo próprio (anim.recuar, ou a caminhada tocada ao contrário), passos mais
          // curtos, tronco inclinado para trás e guarda baixa; o olhar continua no rival
          const lista = a.recuar;
          q = passos(lista, 9);
          op.dy = -Math.abs(Math.sin(fase(9, lista.length) * lista.length / 2)) * 1.1;
          op.rot = -0.045; op.dx = -1; op.sx = 0.98;
          break;
        }
        case 'correrTras': {
          const lista = a.correrTras;
          q = passos(lista, 16);
          op.rot = -0.08; op.dx = -2; op.dy = -Math.abs(Math.sin(fase(16, lista.length) * lista.length / 2)) * 1.6;
          break;
        }
        case 'pulo': q = VA.pulo ? ciclo(a.pulo, VA.pulo) : a.pulo[0]; if (!VA.pulo) { op.sy = 1.05; op.sx = 0.96; } break;
        case 'queda': q = a.queda[0]; break;
        case 'defesa': case 'bloqueando': q = a.defesa[0]; op.dx = -2; break;
        case 'esquiva': q = ciclo(a.esquiva, 6); op.alfa = 0.55 + 0.3 * Math.sin(t); break;
        case 'carregar': q = ciclo(a.carregar, 10); op.dx = U.rand(-0.6, 0.6); break;
        case 'dano': q = VA.dano ? a.dano[Math.min(a.dano.length - 1, Math.floor(t / VA.dano))] : a.dano[0]; op.dx = (this.t < 8 ? Math.sin(t * 3) * 2 : 0); break;
        case 'atordoado': q = a.dano[0]; op.rot = Math.sin(t * 0.2) * 0.06; break;
        case 'danoAr': q = a.danoAr[0]; op.rot = -0.25; break;
        case 'caido': case 'derrota':
          q = a.caido[0]; if (this.def.caidoGirado) op.deitado = true; break;
        case 'levantar': q = ciclo(a.levantar, 12); op.alfa = this.invuln > 0 && t % 4 < 2 ? 0.6 : 1; break;
        case 'descanso': {
          // senta (uma vez) e depois cochila em ciclo
          const sen = a.sentar || [], dor = a.dormir || [], vs = VA.sentar || 10, vd = VA.dormir || 10;
          const k = Math.floor(t / vs);
          if (sen.length && (k < sen.length + 24 || !dor.length)) q = sen[Math.min(k, sen.length - 1)];
          else q = dor[Math.floor((t - (sen.length + 24) * vs) / vd) % dor.length];
          if (!q) q = a.idle[0];
          break;
        }
        case 'provocar': q = ciclo(a.provocar, 8); break;
        case 'pocao': {
          const vp = VA.pegar || 8, lp = a.pegar.length * vp, k = t < lp ? Math.floor(t / vp) : Math.floor((t - lp) / (VA.pocao || 8));
          q = t < lp || !a.pocao || !a.pocao.length ? a.pegar[Math.min(k, a.pegar.length - 1)] : a.pocao[Math.min(k, a.pocao.length - 1)];
          break;
        }
        case 'transformar': q = a.transformar[Math.min(a.transformar.length - 1, Math.floor(t / this.def.transformacao.vel))]; break;
        case 'vitoria': q = ciclo(a.vitoria, 20); op.dy = -Math.max(0, Math.sin(Math.min(t, 40) * 0.08)) * 6; break;
        case 'entrada': q = ciclo(this.indice === 1 && a.entradaRival ? a.entradaRival : a.entrada, 30); break;
        case 'superPose': q = this.def.golpes.superPose[0]; op.dx = U.rand(-1, 1); break;
        case 'superExec': {
          const sq = this.def.super.quadros;
          if (sq) q = sq[Math.min(sq.length - 1, Math.floor(t / (this.def.super.velQuadro || 6)))];
          else q = this.superQuadro || this.def.golpes.superPose[0];
          break;
        }
        case 'teleporte': q = a.esquiva[0]; break;
        case 'ataque': {
          const A = this.atk, gq = (this.despertada && this.def.golpes[A.nome + 'Despertada']) || this.def.golpes[A.nome];
          const lista = gq[A.fase] || gq.a;
          const dur = A.dur[A.fase];
          q = lista[Math.min(lista.length - 1, Math.floor(A.t / Math.max(1, dur) * lista.length))];
          if (A.fase === 'a' && A.nome !== 'especial') op.sx = 1.04;
          break;
        }
        default: q = a.idle[0];
      }
      return { q, op };
    }

    desenharSombra(ctx) {
      const alt = G.CHAO - this.y;
      const s = U.clamp(1 - alt / 200, 0.3, 1);
      ctx.fillStyle = 'rgba(0,0,0,' + 0.38 * s + ')';
      ctx.beginPath(); ctx.ellipse(this.x, G.CHAO + 1, 24 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    }

    desenhar(ctx) {
      const { q, op } = this.quadroAtual();
      const S = G.sprites;
      const base = { lado: this.lado, sx: op.sx, sy: op.sy, rot: op.rot, deitado: op.deitado };
      const x = this.x + (op.dx || 0) * this.lado, y = this.y + (op.dy || 0);
      // imagens residuais
      for (const r of this.rastro) {
        S.desenhar(ctx, this.id, r.q, r.x, r.y, { lado: r.lado, modo: 'cor', alfa: r.vida / 14 * 0.45, sx: r.op.sx, sy: r.op.sy, deitado: r.op.deitado });
      }
      // aura (carregando ki, super, chefe)
      if (this.estado === 'carregar' || this.estado === 'superPose' || this.estado === 'superExec' || this.estado === 'transformar' || this.chefe || this.contra > 0) {
        const pulso = 0.35 + 0.2 * Math.sin(this.quadroTotal * 0.4);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        S.desenhar(ctx, this.id, q, x, y + 2, Object.assign({}, base, { modo: 'cor', alfa: pulso * (this.chefe && this.estado !== 'carregar' ? 0.6 : 1), escala: 1.08 }));
        ctx.restore();
      }
      if (this.paleta && ctx.filter !== undefined) ctx.filter = this.paleta;
      if (this.chefe) {
        S.desenhar(ctx, this.id, q, x, y, Object.assign({}, base, { alfa: op.alfa }));
        ctx.filter = 'none';
        S.desenhar(ctx, this.id, q, x, y, Object.assign({}, base, { modo: 'escuro', alfa: 0.35 }));
      } else {
        S.desenhar(ctx, this.id, q, x, y, Object.assign({}, base, { alfa: op.alfa }));
      }
      if (ctx.filter !== undefined) ctx.filter = 'none';
      if (this.flash > 0) S.desenhar(ctx, this.id, q, x, y, Object.assign({}, base, { modo: 'branco', alfa: this.flash / 6 * 0.85 }));
      // escudo de defesa
      if (this.estado === 'defesa' || this.estado === 'bloqueando') {
        const forte = this.estado === 'bloqueando' ? 1 : 0.55;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = U.hexRgba(this.def.corClara, 0.7 * forte); ctx.lineWidth = 2;
        ctx.fillStyle = U.hexRgba(this.def.cor, 0.16 * forte);
        ctx.beginPath(); ctx.ellipse(this.x + this.lado * 18, this.y - 48, 14, 50, 0, -Math.PI / 2, Math.PI / 2, this.lado < 0);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  }

  Lutador.GOLPES = GOLPES;
  Lutador.CUSTO_SUPER = CUSTO_SUPER;
  Lutador.KI_MAX = KI_MAX;
  G.Lutador = Lutador;
})();
