/* Inteligência artificial da CPU: age como um "controle virtual" com tempo de reação por dificuldade. */
(function () {
  const U = G.util;
  const NIVEIS = [
    { nome: 'Fácil', reacao: 30, agressivo: 0.3, defesa: 0.18, esquiva: 0.02, combo: 0.35, especial: 0.25, super: 0.3 },
    { nome: 'Normal', reacao: 17, agressivo: 0.5, defesa: 0.42, esquiva: 0.07, combo: 0.65, especial: 0.4, super: 0.6 },
    { nome: 'Difícil', reacao: 9, agressivo: 0.68, defesa: 0.68, esquiva: 0.16, combo: 0.9, especial: 0.5, super: 0.85 },
    { nome: 'Chefe', reacao: 6, agressivo: 0.75, defesa: 0.78, esquiva: 0.22, combo: 1, especial: 0.55, super: 1 }
  ];

  class IA {
    constructor(nivel, parado) {
      this.n = NIVEIS[U.clamp(nivel, 0, 3)];
      this.parado = !!parado; // usado no modo treino
      this.segurando = {}; this.apertos = {}; this.quadro = 0; this.correndo = false;
      this.plano = []; this.espera = 20; this.lutador = null;
    }
    seg(a) { return !!this.segurando[a]; }
    apertou(a, janela) { const q = this.apertos[a]; return q !== undefined && this.quadro - q <= (janela || 0); }
    consumir(a) { delete this.apertos[a]; }
    limpar() { this.apertos = {}; this.segurando = {}; this.plano = []; this.correndo = false; }

    apertar(a) { this.apertos[a] = this.quadro; }
    segurar(a, dur) { this.plano.push({ q: this.quadro, seg: a, dur }); }
    agendar(passos) { // passos: [[atraso, acao]]
      for (const [d, a] of passos) this.plano.push({ q: this.quadro + d, aperta: a });
    }

    atualizar() {
      this.quadro++;
      const eu = this.lutador; if (!eu) return;
      const r = eu.rival, b = eu.batalha;
      // executa plano
      this.segurando = {};
      for (let i = this.plano.length - 1; i >= 0; i--) {
        const p = this.plano[i];
        if (p.seg) {
          if (this.quadro - p.q < p.dur) this.segurando[p.seg] = true;
          else this.plano.splice(i, 1);
        } else if (this.quadro >= p.q) { this.apertar(p.aperta); this.plano.splice(i, 1); }
      }
      if (this.parado || b.travado) { if (this.parado && b.treinoDefesa && r.estado === 'ataque') this.segurando.def = true; return; }

      const frente = eu.lado === 1 ? 'direita' : 'esquerda';
      const tras = eu.lado === 1 ? 'esquerda' : 'direita';
      const dist = Math.abs(r.x - eu.x);
      const N = this.n;

      // reação defensiva imediata (limitada pelo tempo de reação)
      const ameaca = (r.estado === 'ataque' && r.atk && r.atk.fase !== 'r' && dist < 130) ||
        b.projeteis.some((p) => p.dono === r && !p.morto && (p.tipo === 'bola' || p.tipo === 'crescente') && Math.abs(p.x - eu.x) < 120 && Math.sign(eu.x - p.x) === p.lado);
      if (ameaca && eu.podeAgir() && this.espera <= 0) {
        this.espera = N.reacao;
        if (Math.random() < N.esquiva) { this.apertar('desv'); return; }
        if (Math.random() < N.defesa) { this.segurar('def', 22); return; }
      }
      if (this.segurando.def && ameaca) return;

      if (--this.espera > 0) return;
      if (!eu.podeAgir() && eu.estado !== 'pulo' && eu.estado !== 'queda') { this.espera = 2; return; }
      this.espera = Math.round(N.reacao * U.rand(0.6, 1.4));
      this.plano = this.plano.filter((p) => p.seg === undefined || p.seg === 'def');

      // contra-ataque disponível
      if (eu.contra > 0) { this.agendar([[2, 'atq'], [14, 'atq'], [26, 'arma']]); return; }
      // rival caído: carrega ki ou aproxima
      if (r.estado === 'caido' || r.estado === 'levantar') {
        if (eu.ki < 260 && Math.random() < 0.6) this.segurar('baixo', 26); else this.segurar(frente, 20);
        return;
      }
      // poção (elenco): com pouca vida e longe do rival
      if (eu.def.anim.pegar && eu.def.anim.pegar.length && eu.pocoes > 0 && eu.vida < eu.vidaMax * 0.35 && dist > 170 && Math.random() < 0.5) {
        this.segurar('baixo', 8); this.apertar('esp'); return;
      }
      // transformação (personagens que despertam): longe do rival, de vez em quando
      if (eu.def.transformacao && !eu.despertada && eu.noChao && dist > 150 && Math.random() < 0.08 + N.super * 0.3) { this.apertar('sup'); return; }
      // super
      if (eu.ki >= G.Lutador.CUSTO_SUPER && (!eu.def.transformacao || eu.despertada) && dist < 230 && Math.random() < N.super * 0.5) { this.apertar('sup'); return; }

      if (dist > 230) {
        const x = Math.random();
        if (eu.ki >= eu.custoKi('especial') && x < N.especial) this.apertar('esp');
        else if (eu.ki < 200 && x < N.especial + 0.25) this.segurar('baixo', 30 + U.randInt(0, 30));
        else { this.segurar(frente, 24); if (Math.random() < N.agressivo) { this.correndo = true; setTimeout(() => (this.correndo = false), 500); } }
        return;
      }
      if (dist > 95) {
        const x = Math.random();
        if (eu.ki >= 100 && x < 0.15 * N.agressivo + 0.05) { this.segurar(frente, 8); this.agendar([[2, 'esp']]); }
        else if (x < 0.2) { this.segurar(frente, 10); this.agendar([[0, 'cima'], [16, 'atq']]); }
        else if (eu.ki >= eu.custoKi('especial') && x < 0.3) this.apertar('esp');
        else this.segurar(frente, 16 + U.randInt(0, 10));
        return;
      }
      // curta distância
      const x = Math.random();
      if (x < N.combo * N.agressivo + 0.2) {
        const rota = U.randInt(0, 3);
        if (rota === 0) this.agendar([[0, 'atq'], [10, 'atq'], [21, 'atq'], [36, 'arma']]);
        else if (rota === 1) this.agendar([[0, 'atq'], [10, 'atq'], [22, 'arma'], [40, eu.ki >= 50 ? 'esp' : 'atq']]);
        else if (rota === 2) this.agendar([[0, 'arma']]);
        else this.agendar([[0, 'atq'], [10, 'atq'], [21, 'atq'], [34, eu.ki >= 200 ? 'sup' : 'arma']]);
        this.espera += 30;
      } else if (x < 0.75) {
        this.segurar('def', 20);
      } else if (x < 0.85) {
        this.apertar('desv');
      } else {
        this.segurar(tras, 18);
      }
    }
  }
  IA.NIVEIS = NIVEIS;
  G.IA = IA;
})();
