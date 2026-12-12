/* Definição dos personagens.
 * Todos os quadros (ids "rXfY") vêm de assets/personagens/<id>/sprites.png, recortados da folha original
 * por tools/extrair_sprites.py. "rX" é a linha da folha e "fY" a posição do quadro nessa linha.
 *
 * Golpes: s = quadros de preparação, a = quadros ativos, r = quadros de recuperação.
 */
(function () {
  const P = {};

  P.cavaleiro = {
    id: 'cavaleiro', nome: 'Cavaleiro das Trevas', nomeProprio: 'Kael Varn',
    titulo: 'Lâmina do Abismo Glacial', arenaCasa: 'cidadela',
    descricao: 'Armadura negra e uma espada de gelo espectral. Lento, resistente e devastador de perto.',
    cor: '#4aa8ff', corClara: '#bfe6ff', corEscura: '#122a66', faisca: 'gelo',
    atributos: { forca: 5, velocidade: 2, defesa: 5, poder: 4 },
    stats: { andar: 1.55, correr: 3.9, pulo: 7.4, pulosAereos: 1, forca: 1.12, defesa: 0.85, peso: 1.15 },
    anim: {
      idle: ['r0f0', 'r0f1'], andar: ['r0f2', 'r0f3', 'r0f4', 'r0f5', 'r0f6'], correr: ['r0f7', 'r0f6'],
      pulo: ['r1f0'], queda: ['r0f7'], defesa: ['r1f0'], esquiva: ['r2f1'], carregar: ['r2f3'],
      dano: ['r3f4'], danoAr: ['r3f3'], caido: ['r3f5'], levantar: ['r3f4', 'r1f0'],
      vitoria: ['r3f1'], derrota: ['r3f5'], entrada: ['r3f1', 'r2f3'], provocar: ['r3f1']
    },
    golpes: {
      soco: { s: ['r1f0'], a: ['r1f1'], r: ['r1f0'] },
      chute: { s: ['r0f7'], a: ['r2f1'], r: ['r0f7'] },
      arma: { s: ['r1f1'], a: ['r1f2'], r: ['r1f1'] },
      aereo: { s: ['r0f7'], a: ['r1f1'], r: ['r0f7'] },
      pesado: { s: ['r1f0'], a: ['r1f3', 'r1f4'], r: ['r1f4'] },
      especial: { s: ['r1f0'], a: ['r3f1'], r: ['r3f1'] },
      investida: { s: ['r3f0'], a: ['r2f0', 'r3f0', 'r2f2'], r: ['r2f2'] },
      superPose: ['r2f3']
    },
    projetil: { tipo: 'erupcao', quadro: 'r3f2', escala: 0.95, nome: 'Estaca Glacial' },
    investida: { nome: 'Rasgo Abissal' },
    super: { nome: 'Lâmina do Abismo Glacial', tipo: 'erupcao', quadro: 'r3f2', escala: 2.1, golpes: 6 },
    frases: { vitoria: 'O gelo do abismo não perdoa os fracos.', entrada: 'Ajoelhe-se diante da escuridão.' }
  };

  P.samurai = {
    id: 'samurai', nome: 'Samurai de Fogo', nomeProprio: 'Takeshi Homura',
    titulo: 'Inferno do Xogum', arenaCasa: 'templo',
    descricao: 'Guerreiro de armadura carmesim cuja katana arde em chamas. Golpes pesados e bolas de fogo.',
    cor: '#ff6a2a', corClara: '#ffd27a', corEscura: '#6a0e0e', faisca: 'fogo',
    atributos: { forca: 5, velocidade: 3, defesa: 4, poder: 4 },
    stats: { andar: 1.7, correr: 4.2, pulo: 7.6, pulosAereos: 1, forca: 1.15, defesa: 0.95, peso: 1.1 },
    anim: {
      idle: ['r0f0', 'r0f1', 'r0f2'], andar: ['r0f2', 'r0f3', 'r0f4', 'r0f3'], correr: ['r0f7', 'r3f0'],
      pulo: ['r0f6'], queda: ['r0f7'], defesa: ['r1f0'], esquiva: ['r3f1'], carregar: ['r2f3'],
      dano: ['r3f4'], danoAr: ['r3f4'], caido: ['r3f5'], levantar: ['r3f4', 'r2f3'],
      vitoria: ['r0f5', 'r0f6'], derrota: ['r3f5'], entrada: ['r0f5'], provocar: ['r0f5']
    },
    golpes: {
      soco: { s: ['r1f0'], a: ['r3f0'], r: ['r1f0'] },
      chute: { s: ['r0f7'], a: ['r3f1'], r: ['r0f7'] },
      arma: { s: ['r1f2'], a: ['r1f1'], r: ['r1f2'] },
      aereo: { s: ['r0f6'], a: ['r2f2'], r: ['r0f6'] },
      pesado: { s: ['r1f2'], a: ['r1f3', 'r1f4'], r: ['r1f4'] },
      especial: { s: ['r2f3'], a: ['r3f0'], r: ['r3f0'] },
      investida: { s: ['r3f1'], a: ['r2f0', 'r2f1', 'r3f2'], r: ['r1f3'] },
      superPose: ['r2f3']
    },
    projetil: { tipo: 'bola', quadro: 'r2f4', escala: 1, velocidade: 5.2, nome: 'Bola de Fogo Homura' },
    investida: { nome: 'Avanço das Brasas' },
    super: { nome: 'Inferno do Xogum', tipo: 'erupcao', quadro: 'r3f3', escala: 2.0, golpes: 6 },
    frases: { vitoria: 'Minha chama queima mais forte que o seu espírito.', entrada: 'Prepare-se para virar cinzas!' }
  };

  P.anjo = {
    id: 'anjo', nome: 'Anjo Caído', nomeProprio: 'Seraphiel',
    titulo: 'Julgamento das Asas', arenaCasa: 'santuario',
    descricao: 'Exilado do céu, luta com asas de luz e espada sagrada. Domina o ar com pulos múltiplos.',
    cor: '#f1e2b8', corClara: '#fffaf0', corEscura: '#3a3440', faisca: 'luz',
    atributos: { forca: 3, velocidade: 4, defesa: 3, poder: 5 },
    stats: { andar: 1.9, correr: 4.6, pulo: 8.0, pulosAereos: 2, forca: 1.0, defesa: 1.0, peso: 0.9 },
    anim: {
      idle: ['r0f0', 'r0f1', 'r0f2'], andar: ['r0f1', 'r0f2', 'r0f3', 'r0f4'], correr: ['r0f6', 'r0f7'],
      pulo: ['r0f5'], queda: ['r0f6'], defesa: ['r1f0'], esquiva: ['r2f4'], carregar: ['r2f3'],
      dano: ['r2f4'], danoAr: ['r2f4'], caido: ['r2f4'], levantar: ['r2f4', 'r1f0'],
      vitoria: ['r2f3'], derrota: ['r2f4'], entrada: ['r2f3'], provocar: ['r1f0']
    },
    caidoGirado: true,
    golpes: {
      soco: { s: ['r0f5'], a: ['r1f1'], r: ['r0f5'] },
      chute: { s: ['r0f6'], a: ['r0f7'], r: ['r0f6'] },
      arma: { s: ['r1f0'], a: ['r1f2'], r: ['r1f0'] },
      aereo: { s: ['r0f5'], a: ['r1f2'], r: ['r0f5'] },
      pesado: { s: ['r1f3'], a: ['r2f1', 'r2f2'], r: ['r2f2'] },
      especial: { s: ['r1f0'], a: ['r1f3'], r: ['r1f3'] },
      investida: { s: ['r0f7'], a: ['r2f0', 'r2f1'], r: ['r2f2'] },
      superPose: ['r2f3']
    },
    projetil: { tipo: 'crescente', escala: 1, velocidade: 5.6, nome: 'Pena Crescente' },
    investida: { nome: 'Mergulho Celeste' },
    super: { nome: 'Julgamento das Asas Caídas', tipo: 'chuva', golpes: 8 },
    frases: { vitoria: 'Até as asas quebradas sabem voar acima de você.', entrada: 'O céu me expulsou. Você não terá a mesma sorte.' }
  };

  P.ronin = {
    id: 'ronin', nome: 'Ronin Mestre', nomeProprio: 'Mestre Jinsei',
    titulo: 'Dragão da Maré Azul', arenaCasa: 'bambuzal',
    descricao: 'Espadachim errante de golpes velozes. Ondas cortantes de água e um dragão ancestral.',
    cor: '#3f8cff', corClara: '#c8e4ff', corEscura: '#16205a', faisca: 'agua',
    atributos: { forca: 3, velocidade: 5, defesa: 3, poder: 4 },
    stats: { andar: 2.1, correr: 5.0, pulo: 7.8, pulosAereos: 1, forca: 0.98, defesa: 1.05, peso: 0.95, rapido: 1 },
    anim: {
      idle: ['r0f0', 'r0f1'], andar: ['r0f1', 'r0f2', 'r0f3', 'r0f2'], correr: ['r0f4', 'r0f5', 'r0f6'],
      pulo: ['r0f6'], queda: ['r0f4'], defesa: ['r1f0'], esquiva: ['r0f5'], carregar: ['r0f1'],
      dano: ['r0f3'], danoAr: ['r0f4'], caido: ['r2f2'], levantar: ['r0f3', 'r1f0'],
      vitoria: ['r0f1'], derrota: ['r2f2'], entrada: ['r1f0'], provocar: ['r0f1']
    },
    golpes: {
      soco: { s: ['r1f0'], a: ['r1f1'], r: ['r1f0'] },
      chute: { s: ['r0f3'], a: ['r0f6'], r: ['r0f3'] },
      arma: { s: ['r1f1'], a: ['r1f2'], r: ['r1f1'] },
      aereo: { s: ['r0f6'], a: ['r1f2'], r: ['r0f6'] },
      pesado: { s: ['r1f2'], a: ['r1f3', 'r1f5'], r: ['r1f5'] },
      especial: { s: ['r1f1'], a: ['r1f2'], r: ['r1f2'] },
      investida: { s: ['r0f4'], a: ['r2f0', 'r1f5'], r: ['r1f5'] },
      superPose: ['r1f0']
    },
    projetil: { tipo: 'bola', quadro: 'r1f4', escala: 0.85, velocidade: 6.2, nome: 'Onda Cortante' },
    investida: { nome: 'Corte da Correnteza' },
    super: { nome: 'Dragão da Maré Azul', tipo: 'pose', quadro: 'r2f1', golpes: 7, alcance: [20, 230] },
    frases: { vitoria: 'A água não luta contra a pedra. Ela a atravessa.', entrada: 'Desembainhe. Não terei paciência duas vezes.' }
  };

  P.bruxa = {
    id: 'bruxa', nome: 'Bruxa do Caos', nomeProprio: 'Vermília',
    titulo: 'Cataclismo Carmesim', arenaCasa: 'circulo',
    descricao: 'Feiticeira das chamas do caos. Ataca à distância com estrelas de fogo e explosões.',
    cor: '#ff8a1e', corClara: '#ffe28a', corEscura: '#5a0a12', faisca: 'fogo',
    atributos: { forca: 2, velocidade: 3, defesa: 2, poder: 5 },
    stats: { andar: 1.75, correr: 4.2, pulo: 7.6, pulosAereos: 1, forca: 0.95, defesa: 1.12, peso: 0.85, kiEspecial: 35 },
    anim: {
      idle: ['r0f0', 'r0f1', 'r0f2'], andar: ['r0f2', 'r0f3', 'r0f4', 'r0f5'], correr: ['r0f6', 'r0f7'],
      pulo: ['r0f7'], queda: ['r0f6'], defesa: ['r1f0'], esquiva: ['r0f6'], carregar: ['r1f4'],
      dano: ['r1f0'], danoAr: ['r0f6'], caido: ['r2f4'], levantar: ['r1f0', 'r1f2'],
      vitoria: ['r1f3', 'r1f4'], derrota: ['r2f4'], entrada: ['r1f1'], provocar: ['r2f2']
    },
    golpes: {
      soco: { s: ['r1f0'], a: ['r1f1'], r: ['r1f0'] },
      chute: { s: ['r0f6'], a: ['r0f7'], r: ['r0f6'] },
      arma: { s: ['r1f2'], a: ['r2f0'], r: ['r1f2'] },
      aereo: { s: ['r0f7'], a: ['r1f1'], r: ['r0f7'] },
      pesado: { s: ['r1f3'], a: ['r1f4', 'r1f2'], r: ['r1f2'] },
      especial: { s: ['r1f2'], a: ['r2f0'], r: ['r2f0'] },
      investida: { s: ['r1f3'], a: ['r1f4'], r: ['r1f3'] },
      superPose: ['r1f3']
    },
    projetil: { tipo: 'bola', quadro: 'r2f1', escala: 0.7, velocidade: 4.6, nome: 'Estrela do Caos' },
    investida: { nome: 'Anel Carmesim', tipo: 'area', quadro: 'r1f5' },
    super: { nome: 'Cataclismo Carmesim', tipo: 'erupcao', quadro: 'r2f3', escala: 1.9, golpes: 7 },
    frases: { vitoria: 'O caos sempre vence. Eu apenas o acendo.', entrada: 'Vamos ver quanto tempo você queima.' }
  };

  P.sombra = {
    id: 'sombra', nome: 'Ronin das Sombras', nomeProprio: 'Kagetora',
    titulo: 'Lua Violeta Cortante', arenaCasa: 'vila',
    descricao: 'Assassino silencioso envolto em energia violeta. Esquivas longas e cortes em meia-lua.',
    cor: '#a36bff', corClara: '#e6d4ff', corEscura: '#22103f', faisca: 'sombra',
    atributos: { forca: 4, velocidade: 4, defesa: 3, poder: 4 },
    stats: { andar: 2.0, correr: 4.8, pulo: 7.8, pulosAereos: 1, forca: 1.05, defesa: 1.0, peso: 1.0, esquivaLonga: 1 },
    anim: {
      idle: ['r0f0', 'r0f1'], andar: ['r0f1', 'r0f2', 'r0f3', 'r0f2'], correr: ['r0f4', 'r0f5', 'r0f6'],
      pulo: ['r0f6'], queda: ['r0f4'], defesa: ['r1f0'], esquiva: ['r0f5'], carregar: ['r2f2'],
      dano: ['r0f3'], danoAr: ['r0f4'], caido: ['r2f3'], levantar: ['r0f3', 'r2f2'],
      vitoria: ['r2f2'], derrota: ['r2f3'], entrada: ['r2f2'], provocar: ['r2f2']
    },
    golpes: {
      soco: { s: ['r1f0'], a: ['r0f4'], r: ['r1f0'] },
      chute: { s: ['r0f5'], a: ['r0f6'], r: ['r0f5'] },
      arma: { s: ['r1f0'], a: ['r1f1'], r: ['r1f0'] },
      aereo: { s: ['r0f6'], a: ['r1f2'], r: ['r0f6'] },
      pesado: { s: ['r1f0'], a: ['r1f2', 'r1f3'], r: ['r1f3'] },
      especial: { s: ['r2f2'], a: ['r1f0'], r: ['r1f0'] },
      investida: { s: ['r0f4'], a: ['r2f0', 'r1f3'], r: ['r1f3'] },
      superPose: ['r2f2']
    },
    projetil: { tipo: 'crescente', escala: 1.1, velocidade: 5.8, nome: 'Meia-Lua Violeta' },
    investida: { nome: 'Passo Fantasma' },
    super: { nome: 'Lua Violeta Cortante', tipo: 'pose', quadro: 'r2f1', golpes: 7, alcance: [10, 200] },
    frases: { vitoria: 'Você nem viu a lâmina. Ninguém vê.', entrada: 'As sombras já escolheram seu fim.' }
  };

  window.PERSONAGENS = P;
  window.ORDEM_PERSONAGENS = ['cavaleiro', 'samurai', 'anjo', 'ronin', 'bruxa', 'sombra'];
})();
