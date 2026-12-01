import { PROTAGONIST_ANIMS, PROTAGONIST_ROOT_MOTION } from './PlayerAnimations.js';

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
  // Vagas reservadas: aparecem bloqueadas até receberem um modelo GLB.
  { id: 'slot2', locked: true, name: 'Em breve', title: 'Nova personagem', description: 'Vaga para uma nova personagem jogável. Basta adicionar o modelo GLB e registrá-la em CharacterRegistry.js.' },
  { id: 'slot3', locked: true, name: 'Em breve', title: 'Nova personagem', description: 'Vaga para uma nova personagem jogável.' }
];
export const characterById = (id) => CHARACTERS.find((c) => c.id === id && !c.locked) || CHARACTERS[0];
