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

  /* ---- Personagens da folha "sheet_d_rotulada_7" (quadros nomeados por animação:
   *      idle0, andar2, combo3...; ver tools/extrair_sprites_folha2.py) ---- */

  P.elfa = {
    id: 'elfa', nome: 'Elfa da Floresta', nomeProprio: 'Lyrael',
    titulo: 'Fúria da Floresta Ancestral', arenaCasa: 'bambuzal', escalaSprite: 1.2,
    descricao: 'Guardiã élfica ágil que corta com lâminas de folhas e invoca a árvore ancestral.',
    cor: '#5fd46a', corClara: '#dcffb4', corEscura: '#0f3a1a', faisca: 'natureza',
    atributos: { forca: 3, velocidade: 5, defesa: 2, poder: 4 },
    stats: { andar: 2.0, correr: 4.9, pulo: 8.0, pulosAereos: 1, forca: 0.97, defesa: 1.08, peso: 0.85, kiEspecial: 40 },
    anim: {
      idle: ['idle0', 'idle1', 'idle2', 'idle1'], andar: ['andar0', 'andar1', 'andar2', 'andar3'],
      // recuo próprio: passos da caminhada em ordem inversa (pés recuando) com guarda alta
      recuar: ['andar3', 'andar2', 'defesa0', 'andar1', 'andar0', 'defesa0'],
      correr: ['correr0', 'correr1', 'correr2'], correrTras: ['correr2', 'correr1', 'correr0'],
      pulo: ['pulo0'], queda: ['pulo1'], defesa: ['defesa0'], esquiva: ['defesa1'], carregar: ['vitoria1'],
      dano: ['dano0', 'dano1'], danoAr: ['dano1'], caido: ['derrota1'], levantar: ['derrota0', 'idle0'],
      vitoria: ['vitoria0', 'vitoria1'], derrota: ['derrota1'], entrada: ['vitoria0', 'idle0'], provocar: ['vitoria1']
    },
    golpes: {
      soco: { s: ['idle2'], a: ['combo0'], r: ['combo0'] },
      chute: { s: ['combo1'], a: ['combo2'], r: ['combo1'] },
      arma: { s: ['leve0'], a: ['leve1'], r: ['leve0'] },
      aereo: { s: ['pulo1'], a: ['combo3'], r: ['pulo1'] },
      pesado: { s: ['leve0'], a: ['pesado0'], r: ['pesado0'] },
      especial: { s: ['defesa1'], a: ['leve1'], r: ['leve0'] },
      investida: { s: ['correr2'], a: ['combo0', 'combo2', 'combo3'], r: ['combo3'] },
      superPose: ['vitoria1']
    },
    projetil: { tipo: 'crescente', escala: 1.0, velocidade: 6.2, nome: 'Lâmina de Folhas' },
    investida: { nome: 'Dança das Folhas' },
    super: { nome: 'Fúria da Árvore Ancestral', tipo: 'erupcao', quadro: 'especial0', escala: 0.95, golpes: 7 },
    frases: { vitoria: 'A floresta lembra de cada passo seu. E nunca perdoa.', entrada: 'Pise com cuidado. Estas raízes são minhas.' }
  };

  P.sombrio = {
    id: 'sombrio', nome: 'Cavaleiro Sombrio', nomeProprio: 'Morvane',
    titulo: 'Coroa de Chamas Negras', arenaCasa: 'cidadela', escalaSprite: 1.22,
    descricao: 'Cavaleiro de juramento partido. Espada negra, meias-luas do vazio e espinhos de sombra.',
    cor: '#8a5cff', corClara: '#dccbff', corEscura: '#1a0b33', faisca: 'sombra',
    atributos: { forca: 5, velocidade: 2, defesa: 5, poder: 4 },
    stats: { andar: 1.55, correr: 3.9, pulo: 7.3, pulosAereos: 1, forca: 1.14, defesa: 0.86, peso: 1.18 },
    anim: {
      idle: ['idle0', 'idle1', 'idle2'], andar: ['andar0', 'andar1', 'andar2', 'andar3'],
      recuar: ['andar3', 'andar2', 'defesa0', 'andar1', 'andar0', 'defesa0'],
      correr: ['correr0', 'correr1'], correrTras: ['correr1', 'correr0'],
      pulo: ['pulo0'], queda: ['pulo1'], defesa: ['defesa0'], esquiva: ['defesa1'], carregar: ['vitoria0'],
      dano: ['dano0', 'dano1'], danoAr: ['dano1'], caido: ['derrota1'], levantar: ['derrota0', 'idle0'],
      vitoria: ['vitoria0'], derrota: ['derrota1'], entrada: ['vitoria0', 'idle0'], provocar: ['vitoria0']
    },
    golpes: {
      soco: { s: ['idle2'], a: ['combo0'], r: ['idle2'] },
      chute: { s: ['combo0'], a: ['combo1'], r: ['combo0'] },
      arma: { s: ['defesa1'], a: ['leve0'], r: ['defesa1'] },
      aereo: { s: ['pulo1'], a: ['leve0'], r: ['pulo1'] },
      pesado: { s: ['combo1'], a: ['pesado0'], r: ['pesado0'] },
      especial: { s: ['defesa1'], a: ['vitoria0'], r: ['vitoria0'] },
      investida: { s: ['correr0'], a: ['correr1', 'combo2'], r: ['combo2'] },
      superPose: ['vitoria0']
    },
    projetil: { tipo: 'erupcao', quadro: 'especial0', escala: 0.75, nome: 'Espinhos do Vazio' },
    investida: { nome: 'Meia-Lua do Juramento' },
    super: { nome: 'Coroa de Chamas Negras', tipo: 'erupcao', quadro: 'especial1', escala: 1.45, golpes: 6 },
    frases: { vitoria: 'Meu juramento morreu. Minha espada, não.', entrada: 'Mais um nome para a lista dos que caíram.' }
  };

  P.lendario = {
    id: 'lendario', nome: 'Guerreiro Lendário', nomeProprio: 'Aldren',
    titulo: 'Maré das Mil Lâminas', arenaCasa: 'santuario', escalaSprite: 0.98,
    descricao: 'Andarilho de chapéu de palha e capa rasgada. Cortes em meia-lua azul e um maremoto de energia.',
    cor: '#4a8dff', corClara: '#cfe4ff', corEscura: '#0e1f55', faisca: 'agua',
    atributos: { forca: 4, velocidade: 4, defesa: 3, poder: 5 },
    stats: { andar: 1.85, correr: 4.5, pulo: 7.7, pulosAereos: 1, forca: 1.06, defesa: 0.98, peso: 1.0 },
    anim: {
      idle: ['idle0', 'idle1', 'idle2'], andar: ['andar0', 'andar1', 'andar2', 'andar1'],
      recuar: ['andar2', 'andar1', 'defesa0', 'andar0', 'andar1', 'defesa0'],
      correr: ['correr0', 'correr1', 'correr2'], correrTras: ['correr2', 'correr1', 'correr0'],
      pulo: ['pulo0'], queda: ['pulo1'], defesa: ['defesa0'], esquiva: ['defesa1'], carregar: ['vitoria0'],
      dano: ['dano0', 'dano1'], danoAr: ['dano1'], caido: ['derrota0'], levantar: ['dano1', 'idle0'],
      vitoria: ['vitoria0'], derrota: ['derrota0'], entrada: ['vitoria0', 'idle0'], provocar: ['vitoria0']
    },
    golpes: {
      soco: { s: ['idle2'], a: ['defesa1'], r: ['idle2'] },
      chute: { s: ['defesa1'], a: ['combo0'], r: ['defesa1'] },
      arma: { s: ['correr2'], a: ['leve0'], r: ['correr2'] },
      aereo: { s: ['pulo1'], a: ['pulo0'], r: ['pulo1'] },
      pesado: { s: ['defesa1'], a: ['pesado0'], r: ['pesado0'] },
      especial: { s: ['idle2'], a: ['leve0'], r: ['idle2'] },
      investida: { s: ['correr0'], a: ['correr1', 'combo0', 'leve0'], r: ['leve0'] },
      superPose: ['vitoria0']
    },
    projetil: { tipo: 'bola', quadro: 'combo1', escala: 1.0, velocidade: 5.6, nome: 'Esfera Celeste' },
    investida: { nome: 'Mil Lâminas' },
    super: { nome: 'Maré das Mil Lâminas', tipo: 'erupcao', quadro: 'especial0', escala: 0.95, golpes: 7 },
    frases: { vitoria: 'Lendas não nascem. São talhadas, golpe a golpe.', entrada: 'Já ouvi falar de você. Mostre se é verdade.' }
  };

  // Guerreira: importada do pacote "adicionar-no-jogo-android" por tools/importar_guerreira.py.
  // Quadros "<animacao>_<n>" das folhas originais (animacoes.json); nome/título em guerreira-config.js.
  const CG = window.CONFIG_GUERREIRA || { nome: 'GUERREIRA', titulo: 'A Lâmina de Leque Vermelho' };
  const gq = (anim, ...idx) => idx.map((i) => anim + '_' + i);
  P.guerreira = {
    id: 'guerreira', nome: CG.nome, nomeProprio: CG.nome,
    titulo: CG.titulo, arenaCasa: 'bambuzal', escalaSprite: 0.74,
    descricao: 'Lutadora de qipao e leques de batalha. Combos de mãos, chutes e leque; desperta para disparar a magia azul suprema.',
    cor: '#e0303c', corClara: '#9fd8ff', corEscura: '#3a0a12', faisca: 'luz',
    atributos: { forca: 3, velocidade: 5, defesa: 3, poder: 5 },
    stats: { andar: 2.0, correr: 5.0, pulo: 8.0, pulosAereos: 1, forca: 1.0, defesa: 1.0, peso: 0.95 },
    // velocidade das animações (quadros de jogo por quadro de sprite) a partir dos fps do animacoes.json
    velAnim: { idle: 8, idleDespertada: 8, carregar: 6, esquiva: 5, levantar: 6, vitoria: 6, entrada: 6, pulo: 6, dano: 6 },
    animUmaVez: ['vitoria', 'entrada', 'pulo', 'levantar'],
    // apresentação de luta: folhas originais em tamanho grande (conjurar_magia na entrada, idle no VS)
    apresentacao: { folhas: window.APRESENTACAO_GUERREIRA, entrada: 'conjurar_magia', vs: 'idle' },
    anim: {
      idle: gq('idle', 0, 1, 2, 3, 4, 5, 6, 7), idleDespertada: gq('forma_despertada', 0, 1, 2, 3, 4, 5, 6, 7),
      andar: gq('caminhar_lado', 0, 1, 2, 3, 4, 5, 6, 7), recuar: gq('caminhar_lado', 7, 6, 5, 4, 3, 2, 1, 0),
      correr: gq('correr', 0, 1, 2, 3, 4, 5), correrTras: gq('correr', 5, 4, 3, 2, 1, 0),
      pulo: gq('pulo', 2, 3, 4), queda: gq('pulo', 5), defesa: gq('defesa_esquiva', 0), esquiva: gq('defesa_esquiva', 3, 4),
      carregar: gq('conjurar_magia', 2, 3, 4, 5), dano: gq('dano_queda', 0, 1), danoAr: gq('dano_queda', 2),
      caido: gq('dano_queda', 3), levantar: gq('dano_queda', 4, 5, 6), vitoria: gq('vitoria', 0, 1, 2, 3, 4, 5, 6, 7),
      derrota: gq('dano_queda', 3), entrada: gq('conjurar_magia', 0, 1, 2, 3, 4, 5, 6, 7), provocar: gq('acenar', 0),
      transformar: gq('transformacao', 0, 1, 2, 3, 4, 5, 6, 7)
    },
    golpes: {
      soco: { s: gq('combo1_maos', 0), a: gq('combo1_maos', 1, 2), r: gq('combo1_maos', 3) },
      chute: { s: gq('combo2_chutes', 0), a: gq('combo2_chutes', 1, 2, 3, 4), r: gq('combo2_chutes', 5, 6) },
      arma: { s: gq('combo_leque', 0, 1), a: gq('combo_leque', 2, 3, 4, 5), r: gq('combo_leque', 6, 7) },
      aereo: { s: gq('pulo', 4), a: gq('combo2_chutes', 1), r: gq('pulo', 5) },
      pesado: { s: gq('combo1_maos', 3, 4), a: gq('combo1_maos', 5, 6), r: gq('combo1_maos', 7) },
      especial: { s: gq('arremessar_leque', 0, 1, 2), a: gq('arremessar_leque', 3, 4), r: gq('arremessar_leque', 5, 6, 7) },
      especialDespertada: { s: gq('combo3_magia', 0, 1, 2), a: gq('combo3_magia', 3), r: gq('combo3_magia', 4, 5, 6, 7) },
      investida: { s: gq('leque_giratorio', 0), a: gq('leque_giratorio', 1, 2, 3, 4), r: gq('leque_giratorio', 5, 6, 7) },
      superPose: gq('conjurar_magia', 4)
    },
    projetil: { tipo: 'bola', quadro: 'leque', escala: 1.25, velocidade: 6.4, nome: 'Leque Vermelho' },
    investida: { nome: 'Leque Giratório' },
    // SUPER (O) fora da forma despertada = transformação; já despertada = Ataque Supremo (gasta ki/MP)
    transformacao: {
      nome: 'Forma Despertada', bonusForca: 1.25, vel: 6,
      projetil: { tipo: 'bola', quadro: 'rajada', escala: 1.5, velocidade: 7.2, nome: 'Magia Azul' }
    },
    super: { nome: 'Ataque Supremo', tipo: 'pose', quadros: gq('ataque_supremo', 0, 1, 2, 3, 4, 5, 4, 5, 4, 5), velQuadro: 6, golpes: 7, alcance: [10, 190] },
    frases: { vitoria: 'O leque se fecha. A luta também.', entrada: 'Leque aberto, coração calmo. Pode vir.' }
  };

  // Recuo (andar/correr para trás olhando para o rival) dos personagens que não definem
  // um ciclo próprio: a caminhada/corrida tocada ao contrário (pés recuando).
  for (const k in P) {
    const a = P[k].anim;
    if (!a.recuar) a.recuar = a.andar.slice().reverse();
    if (!a.correrTras) a.correrTras = a.correr.slice().reverse();
  }

  window.PERSONAGENS = P;
  window.ORDEM_PERSONAGENS = ['cavaleiro', 'samurai', 'anjo', 'ronin', 'bruxa', 'sombra', 'elfa', 'sombrio', 'lendario', 'guerreira'];
})();
