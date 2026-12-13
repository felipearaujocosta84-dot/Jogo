/* Projéteis e efeitos de golpe: bolas de energia, crescentes, erupções, lanças de luz e golpes de super. */
(function () {
  const U = G.util;

  class Projetil {
    constructor(dono, op) {
      Object.assign(this, {
        dono, tipo: 'bola', x: dono.x, y: dono.y - 56, vx: 0, vy: 0, lado: dono.lado, t: 0, vida: 200,
        golpes: 1, intervalo: 99, acertos: 0, ultimo: -99, dano: 70, hs: 22, bs: 14, kb: 3, lev: 0, derruba: false,
        escala: 1, w: 30, h: 26, morto: false, atraso: 0, quadro: null, super: false, choca: true
      }, op);
      this.cor = dono.def.cor; this.corClara = dono.def.corClara;
      if (this.quadro) {
        const f = G.sprites.quadro(dono.id, this.quadro);
        if (f) { const e = this.escala * G.sprites.escala(dono.id); this.fw = f[2] * e; this.fh = f[3] * e; }
      }
    }
    get ativo() { return this.t >= this.atraso && !this.morto; }

    caixa() {
      switch (this.tipo) {
        case 'erupcao': { const w = (this.fw || 80) * 0.62, h = (this.fh || 90) * 0.92; return { x: this.x - w / 2, y: G.CHAO - h, w, h }; }
        case 'lanca': return { x: this.x - 12, y: G.CHAO - 120, w: 24, h: 120 };
        case 'pose': {
          const d = this.dono, [a, b] = this.alcance;
          const x0 = d.x + d.lado * a, x1 = d.x + d.lado * b;
          return { x: Math.min(x0, x1), y: d.y - 110, w: Math.abs(x1 - x0), h: 110 };
        }
        default: return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
      }
    }

    atualizar(b) {
      this.t++;
      if (this.t > this.vida) { this.morto = true; return; }
      const alvo = b.lutadores[1 - this.dono.indice];
      if (this.t < this.atraso) {
        if (this.tipo === 'erupcao' || this.tipo === 'lanca') {
          // segue levemente o alvo durante o aviso
          if (!this.fixo) this.x = U.lerp(this.x, alvo.x, 0.08);
          if (this.t % 4 === 0) G.particulas.add({ tipo: 'brilho', x: this.x + U.rand(-20, 20), y: G.CHAO - 2, vy: -U.rand(0.5, 2), vx: 0, cor: this.cor, vida: 18, tam: 3 });
        }
        return;
      }
      if (this.t === this.atraso) this.aoSurgir(b);
      if (this.tipo === 'bumerangue') {
        // vai, desacelera e volta para a dona; acerta na ida e na volta
        this.vx -= this.lado * 0.24;
        this.x += this.vx;
        this.y += (this.dono.y - 60 - this.y) * 0.05;
        const voltando = Math.sign(this.vx) !== this.lado;
        if (voltando && !this.voltou) { this.voltou = true; this.ultimo = -99; }
        if (voltando && Math.abs(this.x - this.dono.x) < 18) this.morto = true;
        if (this.t % 2 === 0) G.particulas.add({ tipo: 'brilho', x: this.x, y: this.y + U.rand(-6, 6), vx: 0, vy: U.rand(-0.4, 0.4), cor: this.cor, vida: 14, tam: U.rand(2, 4) });
      }
      if (this.tipo === 'bola' || this.tipo === 'crescente') {
        this.x += this.vx; this.y += this.vy;
        if (this.t % 2 === 0) G.particulas.add({ tipo: 'brilho', x: this.x - this.lado * 10, y: this.y + U.rand(-6, 6), vx: -this.lado * 0.5, vy: U.rand(-0.3, 0.3), cor: this.cor, vida: 16, tam: U.rand(2, 5) });
        if (this.x < -60 || this.x > G.LARGURA_ARENA + 60) this.morto = true;
      }
      if (this.tipo === 'pose' && this.t % 3 === 0) {
        const c = this.caixa();
        G.particulas.add({ tipo: 'brilho', x: U.rand(c.x, c.x + c.w), y: U.rand(c.y + 30, c.y + c.h), vx: this.dono.lado * U.rand(1, 3), vy: U.rand(-1, 0), cor: this.cor, vida: 20, tam: U.rand(2, 6) });
      }
      // colisão com o alvo
      if (this.acertos < this.golpes && this.t - this.ultimo >= this.intervalo && !this.morto) {
        if (U.colide(this.caixa(), alvo.caixaCorpo())) {
          const ultimoGolpe = this.acertos === this.golpes - 1;
          const res = b.resolverAcerto(this.dono, alvo, {
            dano: this.dano * this.dono.st.forca, hs: this.hs, bs: this.bs, kb: this.kb,
            lev: ultimoGolpe ? this.lev : (this.tipo === 'erupcao' || this.tipo === 'pose' ? -2.2 : 0),
            derruba: ultimoGolpe && this.derruba, ki: 6, som: this.tipo, proj: this, super: this.super,
            x: alvo.x - this.lado * 6, y: alvo.y - 56, ladoForcado: this.tipo === 'erupcao' || this.tipo === 'lanca' ? (alvo.x >= this.dono.x ? 1 : -1) : this.lado
          });
          if (res !== 'esquivou') { this.acertos++; this.ultimo = this.t; if (this.tipo === 'bumerangue') this.ultimo = 9999; }
          if ((this.tipo === 'bola' || this.tipo === 'crescente') && res !== 'esquivou') { this.morto = true; this.explodir(); }
        }
      }
      if ((this.tipo === 'erupcao' || this.tipo === 'lanca' || this.tipo === 'pose') && this.t > this.atraso + this.duracao) this.morto = true;
    }

    aoSurgir(b) {
      if (this.tipo === 'erupcao') {
        b.camera.tremer(this.super ? 7 : 4);
        G.audio.tocar(this.dono.def.faisca === 'fogo' ? 'fogo' : this.dono.def.faisca === 'gelo' ? 'gelo' : 'explosao');
        G.particulas.anel(this.x, G.CHAO - 4, this.corClara, 4, 20, 3);
        G.particulas.poeira(this.x, G.CHAO, 10);
      }
      if (this.tipo === 'lanca') { G.audio.tocar('luz'); G.particulas.faisca(this.x, G.CHAO - 6, 'luz', 0.6); b.camera.tremer(2); }
    }

    explodir() {
      G.particulas.faisca(this.x, this.y, this.dono.def.faisca, 1);
      G.particulas.anel(this.x, this.y, this.corClara, 3, 16, 3);
    }

    desenhar(ctx) {
      const S = G.sprites, t = this.t;
      if (this.t < this.atraso) {
        if (this.tipo === 'erupcao' || this.tipo === 'lanca') {
          const k = this.t / this.atraso;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = U.hexRgba(this.cor, 0.3 + 0.5 * k); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(this.x, G.CHAO, (this.fw || 60) * 0.35 * (0.4 + k * 0.6), 5, 0, 0, Math.PI * 2); ctx.stroke();
          if (this.tipo === 'lanca') { ctx.fillStyle = U.hexRgba(this.corClara, 0.15 * k); ctx.fillRect(this.x - 1, 0, 2, G.CHAO); }
          ctx.restore();
        }
        return;
      }
      const lt = this.t - this.atraso;
      ctx.save();
      switch (this.tipo) {
        case 'bola': {
          ctx.globalCompositeOperation = 'lighter';
          const brilho = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, 30);
          brilho.addColorStop(0, U.hexRgba(this.corClara, 0.5)); brilho.addColorStop(1, U.hexRgba(this.cor, 0));
          ctx.fillStyle = brilho; ctx.fillRect(this.x - 30, this.y - 30, 60, 60);
          ctx.globalCompositeOperation = 'source-over';
          const f = G.sprites.quadro(this.dono.id, this.quadro);
          const cy = this.y + (f ? (f[5] - f[3] * 0.5) * this.escala * G.sprites.escala(this.dono.id) : 0);
          S.desenhar(ctx, this.dono.id, this.quadro, this.x - this.lado * (f ? (f[2] / 2 - f[4]) * this.escala * G.sprites.escala(this.dono.id) : 0), cy, { lado: this.lado, escala: this.escala, sy: 1 + Math.sin(t * 0.5) * 0.05 });
          break;
        }
        case 'crescente': {
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(this.x, this.y); ctx.scale(this.lado * this.escala, this.escala);
          for (let i = 3; i >= 0; i--) {
            ctx.fillStyle = i === 0 ? '#ffffff' : U.hexRgba(i === 1 ? this.corClara : this.cor, 0.35 + 0.15 * (3 - i));
            ctx.beginPath();
            ctx.arc(-6 - i * 3, 0, 24 + i * 2, -Math.PI / 2.2, Math.PI / 2.2);
            ctx.arc(-16 - i * 3, 0, 22 + i * 2, Math.PI / 2.4, -Math.PI / 2.4, true);
            ctx.fill();
          }
          break;
        }
        case 'erupcao': {
          const sub = U.clamp(lt / 7, 0.15, 1);
          const fim = this.duracao - lt;
          const alfa = fim < 12 ? fim / 12 : 1;
          ctx.globalCompositeOperation = 'lighter';
          const brilho = ctx.createRadialGradient(this.x, G.CHAO, 4, this.x, G.CHAO, (this.fw || 80) * 0.7);
          brilho.addColorStop(0, U.hexRgba(this.corClara, 0.45 * alfa)); brilho.addColorStop(1, U.hexRgba(this.cor, 0));
          ctx.fillStyle = brilho; ctx.fillRect(this.x - 120, G.CHAO - 160, 240, 170);
          ctx.globalCompositeOperation = 'source-over';
          const f = G.sprites.quadro(this.dono.id, this.quadro);
          const off = f ? (f[2] / 2 - f[4]) * this.escala * G.sprites.escala(this.dono.id) : 0;
          S.desenhar(ctx, this.dono.id, this.quadro, this.x - off * this.lado, G.CHAO + 4, { lado: this.lado, escala: this.escala, sy: sub, sx: 1 + Math.sin(lt * 0.6) * 0.03, alfa });
          break;
        }
        case 'lanca': {
          const fim = this.duracao - lt, alfa = U.clamp(fim / 10, 0, 1);
          ctx.globalCompositeOperation = 'lighter';
          const larg = 10 + Math.sin(lt * 0.8) * 3;
          const g = ctx.createLinearGradient(this.x - larg, 0, this.x + larg, 0);
          g.addColorStop(0, U.hexRgba(this.cor, 0)); g.addColorStop(0.5, U.hexRgba('#ffffff', 0.9 * alfa)); g.addColorStop(1, U.hexRgba(this.cor, 0));
          ctx.fillStyle = g; ctx.fillRect(this.x - larg, -60, larg * 2, G.CHAO + 60);
          ctx.fillStyle = U.hexRgba(this.corClara, 0.5 * alfa);
          ctx.beginPath(); ctx.ellipse(this.x, G.CHAO, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'bumerangue': {
          // lâmina rosa girando (mesmo desenho da meia-lua, em rotação)
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(this.x, this.y); ctx.rotate(lt * 0.5); ctx.scale(this.escala, this.escala);
          for (let i = 2; i >= 0; i--) {
            ctx.fillStyle = i === 0 ? '#ffffff' : U.hexRgba(i === 1 ? this.corClara : this.cor, 0.5);
            ctx.beginPath();
            ctx.arc(0, 0, 14 + i * 2, -Math.PI / 2, Math.PI / 2);
            ctx.arc(-6, 0, 12 + i * 2, Math.PI / 2.2, -Math.PI / 2.2, true);
            ctx.fill();
          }
          break;
        }
        case 'pose': break;
      }
      ctx.restore();
    }
  }

  G.Projetil = Projetil;

  /* Cria o projétil do golpe especial de um lutador */
  G.criarEspecial = function (dono, p) { return G.criarProjetil(dono, p); };
  G.criarProjetil = function (dono, p) {
    p = p || (dono.projetilAtual ? dono.projetilAtual() : dono.def.projetil);
    const alvo = dono.rival;
    if (p.tipo === 'bumerangue') {
      return [new Projetil(dono, { tipo: 'bumerangue', x: dono.x + dono.lado * 26, y: dono.y - 60, vx: dono.lado * (p.velocidade || 7.4), lado: dono.lado,
        escala: p.escala || 1, golpes: 2, intervalo: 1, dano: p.dano || 38, hs: 18, bs: 10, kb: 1.6, w: 34, h: 30, vida: 140, choca: false })];
    }
    if (p.tipo === 'chuvaFrente') {
      // lâminas que caem do céu à frente (posição fixa, não segue o rival)
      const lista = [];
      for (let i = 0; i < (p.golpes || 4); i++) {
        const x = U.clamp(dono.x + dono.lado * (70 + i * 26), 20, G.LARGURA_ARENA - 20);
        lista.push(new Projetil(dono, { tipo: 'lanca', x, fixo: true, atraso: 6 + i * 5, duracao: 12, golpes: 1, dano: p.dano || 30, hs: 18, bs: 10, kb: 1, lev: i === (p.golpes || 4) - 1 ? -4 : 0, derruba: i === (p.golpes || 4) - 1, choca: false }));
      }
      return lista;
    }
    if (p.tipo === 'erupcao') {
      return [new Projetil(dono, { tipo: 'erupcao', quadro: p.quadro, escala: p.escala, x: alvo.x, atraso: 26, duracao: 30, golpes: 1, dano: 80, hs: 24, bs: 16, kb: 2, lev: -6, derruba: true, choca: false })];
    }
    const x = dono.x + dono.lado * 34, y = dono.y - (dono.noChao ? 58 : 50);
    return [new Projetil(dono, {
      tipo: p.tipo, quadro: p.quadro, escala: p.escala || 1, x, y, vx: dono.lado * (p.velocidade || 5), vy: dono.noChao ? 0 : 1.2,
      lado: dono.lado, dano: 68, hs: 22, bs: 14, kb: 3, w: 34, h: 30, vida: 220
    })];
  };

  /* Cria os efeitos do golpe super */
  G.criarSuper = function (dono) {
    const s = dono.def.super, alvo = dono.rival;
    const danoTotal = 330;
    const porGolpe = danoTotal / s.golpes;
    if (s.tipo === 'erupcao') {
      return [new Projetil(dono, { tipo: 'erupcao', quadro: s.quadro, escala: s.escala, x: alvo.x, atraso: 14, duracao: 54, golpes: s.golpes, intervalo: 8, dano: porGolpe, hs: 30, bs: 12, kb: 1, lev: -7, derruba: true, super: true, choca: false })];
    }
    if (s.tipo === 'chuva') {
      const lista = [];
      for (let i = 0; i < s.golpes; i++) {
        lista.push(new Projetil(dono, { tipo: 'lanca', x: alvo.x + (dono.batalha && dono.batalha.rand ? dono.batalha.rand() * 80 - 40 : U.rand(-40, 40)), fixo: i % 2 === 1, atraso: 10 + i * 7, duracao: 14, golpes: 1, dano: porGolpe, hs: 34, bs: 10, kb: 0.6, lev: i === s.golpes - 1 ? -7 : 0, derruba: i === s.golpes - 1, super: true, choca: false }));
      }
      return lista;
    }
    // 'pose': o próprio quadro do personagem contém o efeito (ex.: dragão de água); a área de acerto acompanha o lutador
    return [new Projetil(dono, { tipo: 'pose', alcance: s.alcance, atraso: 4, duracao: 56, golpes: s.golpes, intervalo: 7, dano: porGolpe, hs: 30, bs: 12, kb: 1.5, lev: -7, derruba: true, super: true, choca: false })];
  };
})();
