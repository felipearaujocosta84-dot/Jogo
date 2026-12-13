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
  // Quadros "<animacao>_<n>" das folhas originais (animacoes.json); nome/título em assets/personagens.json.
  // nome, título e cor vêm de assets/personagens.json (gerado em js/data/elenco-config.js)
  const CG = (window.ELENCO_CONFIG && window.ELENCO_CONFIG.guerreira) || { nome: 'GUERREIRA', titulo: 'A Lâmina de Leque Vermelho' };
  const gq = (anim, ...idx) => idx.map((i) => anim + '_' + i);
  P.guerreira = {
    id: 'guerreira', nome: CG.nome, nomeProprio: CG.nome,
    titulo: CG.titulo, arenaCasa: 'bambuzal', escalaSprite: 0.74,
    descricao: 'Lutadora de qipao e leques de batalha. Combos de mãos, chutes e leque; desperta para disparar a magia azul suprema.',
    cor: CG.cor || '#e0303c', corClara: '#9fd8ff', corEscura: '#3a0a12', faisca: 'luz', tardio: true,
    atributos: { forca: 3, velocidade: 5, defesa: 3, poder: 5 },
    stats: { andar: 2.0, correr: 5.0, pulo: 8.0, pulosAereos: 1, forca: 1.0, defesa: 1.0, peso: 0.95 },
    // velocidade das animações (quadros de jogo por quadro de sprite) a partir dos fps do animacoes.json
    velAnim: { idle: 8, idleDespertada: 8, carregar: 6, esquiva: 5, levantar: 6, vitoria: 6, entrada: 6, pulo: 6, dano: 6, provocar: 6, pegar: 8, pocao: 8, sentar: 10, dormir: 10 },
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
      derrota: gq('dano_queda', 3), entrada: gq('transformacao', 0, 1, 2, 3, 4, 5, 6, 7), entradaRival: gq('vitoria', 0, 1, 2, 3, 4, 5, 6, 7),
      provocar: gq('vitoria', 0, 1, 2, 3, 4, 5, 6, 7), pegar: gq('interagir_pegar', 0, 1, 2, 3, 4, 5, 6, 7), pocao: gq('beber_pocao', 0, 1, 2, 3, 4, 5, 6, 7),
      sentar: gq('sentar_descansar', 0, 1, 2, 3, 4, 5, 6, 7), dormir: gq('dormir_acordar', 0, 1, 2, 3),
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

  /* ---------- Elenco Android (tools/importar_elenco.py) ----------
     Golpes, fases, quadros e escalas vêm de js/data/sprites-elenco.js (gerado das folhas originais);
     nome, título e cor vêm de assets/personagens.json (js/data/elenco-config.js). */
  const TEXTOS_ELENCO = {
    elfa_azul: { inv: 'Cajado Giratório', magia: 'Tempestade de Gelo', sup: 'Nevasca Suprema', desc: 'Feiticeira de gelo com cajado. Estilhaços congelantes e uma rajada de cristais.',
      vit: 'O gelo não tem pressa. Ele sempre chega.', ent: 'Seu fôlego vai virar neblina.',
      mot: 'O eclipse derreteu o glaciar sagrado do meu povo. A Coroa vai congelar antes de mim.', conf: 'Fique parado. O frio faz o resto.',
      fim: 'A Elfa Azul selou a Coroa num bloco de gelo eterno, no fundo do glaciar. O inverno, enfim, voltou a ser calmo.' },
    loira_fogo: { inv: 'Espada Giratória', magia: 'Rajada Dourada', sup: 'Chama Dourada Suprema', desc: 'Espadachim das chamas douradas. Combos rápidos e erupções de fogo sob o rival.',
      vit: 'Brilhou demais? A culpa é sua por olhar.', ent: 'Vou acender essa arena com você dentro.',
      mot: 'Dizem que a Coroa apaga qualquer chama. Vou provar que a minha não se apaga.', conf: 'Pode vir. Eu esquento rápido.',
      fim: 'A Loira de Fogo fundiu a Coroa na própria espada. A lâmina dourada nunca mais esfriou.' },
    coelhinha: { inv: 'Adagas Giratórias', magia: 'Pata Carmesim', sup: 'Dança das Adagas Vermelhas', desc: 'Ágil e traiçoeira, com adagas vermelhas. A mais rápida do elenco.',
      vit: 'Pisquei e você caiu. Que sem graça.', ent: 'Você vai ver vermelho antes de me ver.',
      mot: 'Uma Coroa brilhante e ninguém vigiando? Essa eu não deixo passar.', conf: 'Pega se for capaz.',
      fim: 'A Coelhinha sumiu com a Coroa na mesma noite. Dizem que ela a troca de esconderijo a cada lua.' },
    ceifador: { inv: 'Foice Giratória', magia: 'Onda de Almas', sup: 'Colheita Espectral', desc: 'Flutua com sua foice espectral. Alcance longo e golpes pesados.',
      vit: 'Mais uma alma para a lanterna.', ent: 'Sua hora já está marcada.',
      mot: 'Almas demais estão escapando pelo eclipse. A Coroa abriu a porta; eu vim fechá-la.', conf: 'Não fuja. Eu sempre alcanço.',
      fim: 'O Ceifador guardou a Coroa dentro da lanterna. As almas perdidas voltaram, uma a uma, para casa.' },
    guerreira_laranja: { inv: 'Espada Giratória', magia: 'Corte Flamejante', sup: 'Espada em Chamas Suprema', desc: 'Guerreira de espada dourada em chamas. Força bruta e erupções de fogo.',
      vit: 'Ainda está quente? Então ainda não acabou.', ent: 'Minha espada está com fome.',
      mot: 'Minha aldeia foi queimada sob o eclipse. A Coroa vai pagar com fogo.', conf: 'Levante a guarda. Vai doer.',
      fim: 'A Guerreira Laranja reergueu a aldeia com o ouro da Coroa derretida. A forja nunca mais se apagou.' },
    peregrino: { inv: 'Cajado Giratório', magia: 'Raio Verde', sup: 'Luz do Peregrino', desc: 'Andarilho com cajado-lanterna. Pilares de luz e magia de longo alcance.',
      vit: 'A luz chega devagar, mas chega.', ent: 'Caminhei muito até aqui. Não vou parar agora.',
      mot: 'A lanterna me guiou até a Coroa. Onde há escuridão, eu levo luz.', conf: 'Que a luz te mostre o caminho de volta.',
      fim: 'O Peregrino acendeu a lanterna com o brilho da Coroa e seguiu viagem, iluminando cada estrada escura.' },
    entidade_roxa: { inv: 'Giro Sombrio', magia: 'Garra do Vazio', sup: 'Sombra Viva Suprema', desc: 'Entidade de braços enormes. Esmagamentos lentos, pesados e pilares roxos.',
      vit: '...Silêncio. Enfim.', ent: 'Eu sou a sombra que você evita olhar.',
      mot: 'Nasci do eclipse. A Coroa é o meu coração; quero ele de volta.', conf: 'Venha para a escuridão.',
      fim: 'A Entidade Roxa engoliu a Coroa e adormeceu. O eclipse terminou, mas sua sombra ainda pulsa sob a terra.' },
    samurai_vendada: { inv: 'Katana Giratória', magia: 'Corte Carmesim', sup: 'Lâmina Silenciosa', desc: 'Samurai de olhos vendados. Cortes precisos e lâminas que brotam do chão.',
      vit: 'Não precisei ver. Bastou ouvir.', ent: 'Seu coração está acelerado. Eu escuto.',
      mot: 'Vendei os olhos para não cobiçar a Coroa. Agora a ouço chamar. Vou silenciá-la.', conf: 'Um corte. Um suspiro. Fim.',
      fim: 'A Samurai Vendada partiu a Coroa ao meio sem nunca vê-la. O chamado, enfim, se calou.' },
    lamina_lunar: { inv: 'Tornado Rosa', magia: 'Lua Cheia', sup: 'Raio Lunar', desc: 'Dançarina das lâminas rosas. Cortes ao redor do corpo, lâminas bumerangue, lança lunar e chuva de lâminas.',
      vit: 'A lua só ilumina quem dança até o fim.', ent: 'Dance comigo. Se conseguir acompanhar.',
      mot: 'A lua rosa sangra desde o eclipse. Vou dançar até a Coroa devolver o brilho dela.', conf: 'Cada passo meu é uma lâmina. Conte se puder.',
      fim: 'A Lâmina Lunar ofereceu a Coroa à lua rosa. Naquela noite, as lâminas caíram do céu como pétalas, e o eclipse terminou.' },
    senhor_terno: { inv: 'Giro da Capa', magia: 'Corte das Sombras', sup: 'Cavalheiro das Sombras', desc: 'Cavalheiro elegante com lâmina na bengala. Golpes calculados e espinhos de sombra.',
      vit: 'Elegância também derruba, meu caro.', ent: 'Perdoe-me, mas isto será rápido.',
      mot: 'A Coroa é uma peça rara demais para a coleção de qualquer um. Exceto a minha.', conf: 'Vamos ser civilizados... até o primeiro golpe.',
      fim: 'O Senhor de Terno guardou a Coroa num cofre de veludo. Ela agora é a joia mais perigosa da sua coleção.' }
  };
  const misturar = (hex, alvo, t) => {
    const a = parseInt(hex.slice(1), 16), b = parseInt(alvo.slice(1), 16);
    const c = [16, 8, 0].map((k) => Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  };
  const ED = window.ELENCO_DADOS || {}, EC = window.ELENCO_CONFIG || {};
  const CASA = { elfa_azul: 'cascata', loira_fogo: 'templo', coelhinha: 'mercado', ceifador: 'santuario', guerreira_laranja: 'vila', lamina_lunar: 'santuario',
    peregrino: 'planalto', entidade_roxa: 'castelo', samurai_vendada: 'dojo', senhor_terno: 'cidadela' };
  for (const id in ED) {
    const d = ED[id], c = EC[id] || { nome: id.toUpperCase(), titulo: '', cor: '#888888' }, tx = TEXTOS_ELENCO[id] || {};
    const [fo, ve, de, po] = d.atributos;
    const caixaQuadro = { caixaQuadro: true };
    P[id] = {
      id, nome: c.nome, nomeProprio: c.nome, titulo: c.titulo, arenaCasa: CASA[id] || 'bambuzal', escalaSprite: d.escalaSprite, tardio: true,
      descricao: tx.desc || '', cor: c.cor, corClara: misturar(c.cor, '#ffffff', 0.62), corEscura: misturar(c.cor, '#000000', 0.7), faisca: d.faisca,
      atributos: { forca: fo, velocidade: ve, defesa: de, poder: po },
      stats: { andar: 1.6 + ve * 0.1, correr: 3.9 + ve * 0.22, pulo: 7.5 + ve * 0.1, pulosAereos: 1, forca: 0.9 + fo * 0.035, defesa: 0.9 + de * 0.035, peso: 0.9 + de * 0.04, regenMP: 0.04 },
      velAnim: d.velAnim, animUmaVez: ['vitoria', 'entrada', 'pulo', 'levantar', 'provocar', 'pegar', 'pocao', 'sentar'],
      anim: d.anim, golpes: d.golpes, durGolpes: d.durGolpes, galeria: d.galeria,
      // golpes com área de acerto tirada do próprio quadro (o efeito desenhado na folha), só à frente do lutador
      propsGolpes: {
        soco: caixaQuadro, chute: caixaQuadro, arma: caixaQuadro, pesado: caixaQuadro,
        especial: d.espTipo === 'erupcao' ? {} : { proj: false, dano: 70, hs: 22, bs: 14, kb: 3, cx: 0, cy: 56, w: 96, h: 80, caixaQuadro: true },
        especialDespertada: { proj: false, dano: 52, golpes: 2, intervalo: 9, hs: 24, bs: 14, kb: 3.2, cx: 0, cy: 56, w: 118, h: 84, caixaQuadro: true }
      },
      apresentacao: {
        folhas: {
          conjurar_magia: { src: 'assets/personagens/' + id + '/apresentacao/conjurar_magia.png', w: 224, h: 256, frames: Object.keys(d.frames).filter((k) => k.startsWith('conjurar_magia_')).length, fps: 10 },
          idle: { src: 'assets/personagens/' + id + '/apresentacao/idle.png', w: 224, h: 256, frames: Object.keys(d.frames).filter((k) => k.startsWith('idle_')).length, fps: 8 }
        },
        entrada: 'conjurar_magia', vs: 'idle'
      },
      projetil: d.espTipo === 'erupcao' ? { tipo: 'erupcao', quadro: d.espEfeito, escala: 1, nome: d.nomeEsp } : { tipo: 'quadro', nome: d.nomeEsp },
      investida: { nome: tx.inv || 'Investida' },
      transformacao: { nome: 'Forma Despertada', bonusForca: 1.25, vel: d.velAnim.entrada, nomeMagia: tx.magia || 'Magia' },
      super: Object.assign({ nome: tx.sup || 'Ataque Supremo', tipo: 'pose', golpes: 7 }, d.super),
      frases: { vitoria: tx.vit || '', entrada: tx.ent || '' },
      historia: { motivacao: tx.mot, confronto: tx.conf, final: tx.fim }
    };
  }

  // Lâmina Lunar: combos próprios (não reaproveitam a lógica dos outros lutadores do elenco)
  if (P.lamina_lunar) {
    const L = P.lamina_lunar;
    Object.assign(L.propsGolpes, {
      soco: { areaRedor: 50, cy: 54, h: 80, dano: 34 },                                   // dança das lâminas: arcos ao redor do corpo
      chute: { dano: 0, projetil: { tipo: 'bumerangue', velocidade: 7.4, dano: 30 } },     // lâminas orbitais: vão e voltam (2 acertos)
      arma: { caixaQuadro: true, cx: 0, w: 132, h: 40, cy: 66, dano: 62 },                 // lança lunar: estocada longa
      pesado: { dano: 0, projetil: { tipo: 'chuvaFrente', golpes: 4, dano: 28 } },          // chuva de lâminas à frente
      especial: {}, especialDespertada: {}                                                 // onda lunar (meia-lua) / lua cheia
    });
    L.projetil = { tipo: 'crescente', escala: 1.15, velocidade: 6, nome: 'Onda Lunar' };
    L.transformacao.projetil = { tipo: 'crescente', escala: 1.7, velocidade: 7.2, nome: 'Lua Cheia' };
    L.transformacao.nomeMagia = 'Lua Cheia';
    L.esquivaAtras = true;   // defesa/esquiva: some em pétalas e reaparece atrás
    L.escalaSprite = 0.64;   // a folha dela é desenhada mais de perto que a dos outros
    // a folha de queda não tem quadro deitado inteiro (o quadro 3 está quebrado): usa o da queda, deitado
    L.anim.caido = L.anim.derrota = ['dano_queda_2']; L.caidoGirado = true;
  }

  // Recuo (andar/correr para trás olhando para o rival) dos personagens que não definem
  // um ciclo próprio: a caminhada/corrida tocada ao contrário (pés recuando).
  for (const k in P) {
    const a = P[k].anim;
    if (!a.recuar) a.recuar = a.andar.slice().reverse();
    if (!a.correrTras) a.correrTras = a.correr.slice().reverse();
  }

  window.PERSONAGENS = P;
  window.ORDEM_PERSONAGENS = ['cavaleiro', 'samurai', 'anjo', 'ronin', 'bruxa', 'sombra', 'elfa', 'sombrio', 'lendario', 'guerreira'].concat(Object.keys(ED));
})();
