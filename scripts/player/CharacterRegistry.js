import { PROTAGONIST_ANIMS, PROTAGONIST_ROOT_MOTION, NOMAD_PLAYER_ANIMS, NOMAD_ROOT_MOTION, TYRANT_PLAYER_ANIMS, TYRANT_ROOT_MOTION } from './PlayerAnimations.js';

// ------------------------------------------------------------------------------------------------
// Personagens jogáveis. Cada entrada liga a ARTE 2D (retrato opcional) ao MODELO 3D GLB usado no mundo.
// Para adicionar uma personagem:
//   1. coloque o GLB animado em assets/characters/<id>/ (gere a versão mobile com tools/asset-pipeline);
//   2. crie o mapeamento das animações dela (como PlayerAnimations.js) a partir das animações do arquivo;
//   3. adicione uma entrada aqui. "portrait" é opcional: sem ele, a tela mostra o próprio modelo 3D.
// ------------------------------------------------------------------------------------------------
export const CHARACTERS = [
  {
    id: 'mira',
    name: 'Mira',
    title: 'A Andarilha de Chifres',
    description: 'Uma viajante de terras distantes, ágil e curiosa. Chega a Pedravale seguindo a luz dos Fragmentos de Aurora. Equilibrada em ataque, vigor e agilidade.',
    model: 'assets/characters/protagonist/protagonist_mobile.glb',
    hdModel: 'assets/characters/protagonist/Meshy_AI_Little_Ram_Hugbot_20261201_animated_mixamo_All_animation.glb',
    anims: PROTAGONIST_ANIMS,
    rootMotion: PROTAGONIST_ROOT_MOTION,
    portrait: null, // ex.: 'assets/characters/mira/portrait.png' (arte própria ou licenciada)
    stats: { str: 3, vit: 3, agi: 4 },
    menu: { idle: 'Idle_4', select: 'Confident_Strut' }
  },
  {
    id: 'nyx',
    name: 'Nyx',
    title: 'A Nômade Desperta',
    description: 'Uma autômata encapuzada que despertou do controle de Malkor e luta contra os próprios irmãos de metal. Golpeia com chutes e investidas giratórias; mais forte e resistente, porém menos ágil.',
    model: 'assets/monsters/nomad/nomad_mobile.glb',
    hdModel: 'assets/monsters/nomad/source/Hooded_Nomad_Bot_optimized.glb',
    anims: NOMAD_PLAYER_ANIMS,
    rootMotion: NOMAD_ROOT_MOTION,
    portrait: null,
    stats: { str: 4, vit: 4, agi: 2 },
    menu: { idle: 'Block1', select: 'Punch_Combo' },
    dodgeDash: 7,   // a esquiva original recua no lugar: o deslocamento vem de um impulso rápido
    seatDy: -0.64   // quadril mais baixo que o da Mira (0,65 m × 0,87 m): ajuste da altura na sela
  },
  {
    id: 'tora',
    name: 'Tora',
    title: 'A Tirana Rebelde',
    description: 'Criada nas forjas de Malkor para comandar seus exércitos, Tora quebrou as próprias correntes e agora usa sua força bruta para proteger os reinos. Socos pesados, pisões que fazem o chão tremer e um rolamento veloz; muito forte e resistente, porém pouco ágil.',
    model: 'assets/monsters/tyrant/tyrant_mobile.glb',
    hdModel: 'assets/monsters/tyrant/source/mostro_Tyrant_20261201_animated_mixamo_All_animation.glb',
    anims: TYRANT_PLAYER_ANIMS,
    rootMotion: TYRANT_ROOT_MOTION,
    portrait: null,
    stats: { str: 5, vit: 5, agi: 1 },
    menu: { idle: 'Block3', select: 'Angry_Ground_Stomp_1' },
    seatDy: -0.94   // quadril mais alto que o da Mira (0,97 m × 0,87 m): ajuste da altura na sela
  },
  // Vaga reservada: aparece bloqueada até receber um modelo GLB.
  { id: 'slot3', locked: true, name: 'Em breve', title: 'Nova personagem', description: 'Vaga para uma nova personagem jogável. Basta adicionar o modelo GLB e registrá-la em CharacterRegistry.js.' }
];
export const characterById = (id) => CHARACTERS.find((c) => c.id === id && !c.locked) || CHARACTERS[0];
