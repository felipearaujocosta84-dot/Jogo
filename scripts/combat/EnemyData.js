import * as B from '../core/babylon.js';

// ------------------------------------------------------------------------------------------------
// Modelos de criaturas e o mapeamento das suas animações ORIGINAIS (verificadas nos arquivos GLB).
// Todos usam o esqueleto Mixamo de 28 ossos. Estados sem animação no arquivo ficam null e o sistema
// usa um efeito visual no lugar (ex.: dissolução), sem inventar movimentos.
// ------------------------------------------------------------------------------------------------
export const MONSTER_MODELS = {
  // Cogumelos corrompidos: modelo-base dos NPCs tingido. Não há animação de ataque/defesa/morte no GLB:
  // o golpe é uma explosão de esporos (partículas) e a defesa, um escudo mágico.
  mushroom: {
    url: 'assets/npcs/mushroom/mushroom_mobile.glb',
    rootMotion: ['Female_Walk_Pick_Put_In_Pocket'],
    anims: {
      idle: { anim: 'Hand_on_Hip_Gesture', loop: true },
      walk: { anim: 'Walking', loop: true },
      run: { anim: 'Running', loop: true, fade: 0.15 },
      stagger: { anim: 'Confused_Scratch', loop: false, speed: 2.2, fade: 0.1 },
      block: null, dodge: null, death: null, taunt: null
    }
  },
  // Hooded Nomad Bot (16 animações). Sem animação "parado": usa a guarda (Block1) em câmera lenta.
  nomad: {
    url: 'assets/monsters/nomad/nomad_mobile.glb',
    hd: 'assets/monsters/nomad/source/Hooded_Nomad_Bot_optimized.glb',
    rootMotion: ['Basic_Jump', 'Double_Combo_Attack', 'Flying_Fist_Kick', 'Lunge_Spin_Kick', 'Roundhouse_Kick', 'Stand_Dodge_2', 'dying_backwards'],
    anims: {
      idle: { anim: 'Block1', loop: true, speed: 0.55 },
      walk: { anim: 'Walking', loop: true },
      run: { anim: 'Running', loop: true, fade: 0.15 },
      atk_punch: { anim: 'Punch_Combo', loop: false, speed: 1.15, fade: 0.1 },
      atk_punch2: { anim: 'Punch_Combo_1', loop: false, speed: 1.15, fade: 0.1 },
      atk_axe: { anim: 'Axe_Spin_Attack', loop: false, speed: 1.1, fade: 0.1 },
      atk_kick: { anim: 'Step_in_High_Kick', loop: false, speed: 1.0, fade: 0.1 },
      atk_sweep: { anim: 'Sweeping_Kick', loop: false, speed: 1.1, fade: 0.1 },
      atk_spin: { anim: 'Lunge_Spin_Kick', loop: false, speed: 1.0, fade: 0.1 },
      block: { anim: 'Block1', loop: false, speed: 1.2, fade: 0.1 },
      dodge: { anim: 'Stand_Dodge_2', loop: false, speed: 1.4, fade: 0.08 },
      death: { anim: 'dying_backwards', loop: false, speed: 1.0, fade: 0.08 },
      taunt: { anim: 'Flying_Fist_Kick', loop: false, speed: 1.5, fade: 0.1 },
      stagger: null
    }
  },
  // Tyrant (19 animações). Sem "parado" nem "morte": usa a guarda (Block3) e dissolução ao morrer.
  tyrant: {
    url: 'assets/monsters/tyrant/tyrant_mobile.glb',
    hd: 'assets/monsters/tyrant/source/mostro_Tyrant_20261201_animated_mixamo_All_animation.glb',
    rootMotion: ['Double_Combo_Attack', 'Jump_with_Arms_Open', 'Lunge_Roundhouse_Kick', 'Parkour_Vault', 'Reaping_Swing', 'Roll_Dodge', 'Roundhouse_Kick', 'Swim_Forward', 'Walk_Backward_While_Shooting'],
    anims: {
      idle: { anim: 'Block3', loop: true, speed: 0.5 },
      walk: { anim: 'Walking', loop: true },
      run: { anim: 'Running', loop: true, fade: 0.15 },
      atk_heavy: { anim: 'Attack', loop: false, speed: 1.25, fade: 0.1 },
      atk_punch: { anim: 'Punch_Combo', loop: false, speed: 1.1, fade: 0.1 },
      atk_combo: { anim: 'Double_Combo_Attack', loop: false, speed: 1.2, fade: 0.1 },
      atk_kick: { anim: 'Roundhouse_Kick', loop: false, speed: 1.15, fade: 0.1 },
      atk_stomp: { anim: 'Angry_Ground_Stomp_1', loop: false, speed: 1.0, fade: 0.1 },
      block: { anim: 'Block3', loop: false, speed: 1.0, fade: 0.1 },
      dodge: { anim: 'Roll_Dodge', loop: false, speed: 1.3, fade: 0.08 },
      taunt: { anim: 'Jump_with_Arms_Open', loop: false, speed: 1.4, fade: 0.1 },
      death: null, stagger: null
    }
  }
};

// Golpes: estado de animação, instantes de impacto (fração da duração), alcance, multiplicador de dano, área (aoe)
const NOMAD_ATTACKS = [
  { state: 'atk_punch', hits: [0.3, 0.62], range: 2.3, mult: 0.6 },
  { state: 'atk_punch2', hits: [0.35, 0.7], range: 2.3, mult: 0.6 },
  { state: 'atk_axe', hits: [0.45], range: 2.8, mult: 1.2 },
  { state: 'atk_kick', hits: [0.5], range: 2.6, mult: 1.0 },
  { state: 'atk_sweep', hits: [0.45], range: 2.5, mult: 0.9 },
  { state: 'atk_spin', hits: [0.55], range: 2.9, mult: 1.1 }
];
const TYRANT_ATTACKS = [
  { state: 'atk_heavy', hits: [0.42], range: 3.6, mult: 1.4 },
  { state: 'atk_punch', hits: [0.3, 0.62], range: 3.2, mult: 0.7 },
  { state: 'atk_combo', hits: [0.35, 0.7], range: 3.4, mult: 0.8 },
  { state: 'atk_kick', hits: [0.45], range: 3.6, mult: 1.1 },
  { state: 'atk_stomp', hits: [0.55], range: 6, mult: 1.3, aoe: true }
];

export const ENEMY_TYPES = {
  spore: { model: 'mushroom', name: 'Esporo Sombrio', tint: new B.Color3(0.55, 0.38, 0.85), scale: 1.0, hp: 55, dmg: 9, speed: 3.6, detect: 15, leash: 30, xp: 28, range: 2.3, windup: 0.7, cooldown: 1.8, defendChance: 0.2, loot: [['spore_essence', 0.6], ['coins', 0.8, 4, 10], ['potion', 0.08]] },
  venom: { model: 'mushroom', name: 'Fungo Venenoso', tint: new B.Color3(0.55, 1.0, 0.45), scale: 1.15, hp: 90, dmg: 14, speed: 3.9, detect: 17, leash: 34, xp: 45, range: 2.6, windup: 0.6, cooldown: 1.6, defendChance: 0.3, loot: [['spore_essence', 0.8], ['coins', 0.9, 8, 18], ['potion', 0.12], ['ether', 0.08]] },
  boss: { model: 'mushroom', name: 'Rei Micélio', tint: new B.Color3(0.75, 0.25, 0.3), scale: 2.1, hp: 520, dmg: 20, speed: 3.3, detect: 22, leash: 40, xp: 400, range: 4.6, windup: 0.9, cooldown: 2.2, defendChance: 0.15, boss: true, summon: 'spore', loot: [['aurora_shard', 1], ['coins', 1, 120, 160], ['potion', 1]] },
  nomad: { model: 'nomad', name: 'Nômade Autômato', scale: 1.0, hp: 150, dmg: 15, speed: 4.3, detect: 18, leash: 34, xp: 75, range: 2.5, cooldown: 1.2, defendChance: 0.3, dodgeChance: 0.25, attacks: NOMAD_ATTACKS, loot: [['scrap_gear', 0.7], ['coins', 0.9, 12, 26], ['potion', 0.15], ['ether', 0.1]] },
  sentinel: { model: 'nomad', name: 'Sentinela Nômade', tint: new B.Color3(0.75, 0.8, 1.0), scale: 1.45, hp: 480, dmg: 20, speed: 4.0, detect: 26, leash: 40, xp: 300, range: 3.0, cooldown: 1.3, defendChance: 0.35, dodgeChance: 0.1, boss: true, taunt: true, summon: 'nomad', attacks: NOMAD_ATTACKS, loot: [['scrap_gear', 1], ['coins', 1, 80, 120], ['potion', 1]] },
  kage: { model: 'nomad', name: 'Kage, a Lâmina Sombria', tint: new B.Color3(0.45, 0.35, 0.6), scale: 1.25, hp: 760, dmg: 24, speed: 5.0, detect: 28, leash: 40, xp: 450, range: 2.9, cooldown: 0.9, defendChance: 0.3, dodgeChance: 0.3, boss: true, taunt: true, attacks: NOMAD_ATTACKS, loot: [['coins', 1, 150, 200], ['potion', 1], ['ether', 1]] },
  malkor: { model: 'tyrant', name: 'Malkor, o Arauto Cinzento', tint: new B.Color3(0.62, 0.55, 0.8), scale: 2.3, hp: 2400, dmg: 32, speed: 4.2, detect: 30, leash: 50, xp: 1500, range: 4.2, cooldown: 1.2, defendChance: 0.2, dodgeChance: 0.1, boss: true, taunt: true, summon: 'nomad', attacks: TYRANT_ATTACKS, loot: [['coins', 1, 400, 500]] },
  tyrant: { model: 'tyrant', name: 'Tirano', scale: 1.9, hp: 950, dmg: 26, speed: 4.0, detect: 24, leash: 45, xp: 650, range: 3.6, cooldown: 1.5, defendChance: 0.2, dodgeChance: 0.12, boss: true, taunt: true, attacks: TYRANT_ATTACKS, loot: [['tyrant_fang', 1], ['coins', 1, 180, 260], ['potion', 1], ['chain_armor', 0.35]] }
};

// Acampamentos (x, z, raio de patrulha, tipos). Cada região tem sua fauna: cogumelos na floresta,
// autômatos nas ruínas/gruta/montanhas, Tiranos como chefes de região — nunca todos em todo lugar.
export const CAMPS = [
  // Floresta de Lúmen (cogumelos corrompidos)
  { id: 'f1', x: 40, z: 395, r: 9, list: ['spore', 'spore', 'spore'] },
  { id: 'f2', x: -60, z: 372, r: 9, list: ['spore', 'spore', 'spore'] },
  { id: 'f3', x: 85, z: 245, r: 8, list: ['spore', 'spore'] },
  { id: 'f4', x: -25, z: 468, r: 9, list: ['spore', 'spore', 'venom'] },
  { id: 'road', x: 140, z: 210, r: 8, list: ['spore', 'spore'] },
  { id: 'boss', x: 112, z: 438, r: 7, list: ['boss'], quest: 'c3_m4', title: 'Rei Micélio' },
  // Ruínas, gruta e montanhas (autômatos nômades)
  { id: 'ruins_n', x: 150, z: 470, r: 10, list: ['nomad', 'nomad'] },
  { id: 'cave', x: -246, z: 228, r: 8, list: ['nomad', 'nomad'] },
  { id: 'mountain_e', x: 260, z: 270, r: 12, list: ['nomad', 'spore', 'spore'] },
  { id: 'falls_cliff', x: -45, z: 520, r: 10, list: ['nomad'] },
  // Selva de Itzaru (fungos venenosos e autômatos)
  { id: 'j1', x: -385, z: -420, r: 10, list: ['venom', 'venom', 'spore'] },
  { id: 'j2', x: -475, z: -360, r: 10, list: ['venom', 'venom', 'venom'] },
  { id: 'j3', x: -515, z: -470, r: 10, list: ['venom', 'nomad', 'venom'] },
  { id: 'j4', x: -500, z: -300, r: 10, list: ['nomad', 'nomad'] },
  // Chefes de região (Tirano)
  { id: 'tyrant_jungle', x: -432, z: -398, r: 9, list: ['tyrant'], respawnHours: 48, title: 'Tirano de Itzaru' },
  { id: 'tyrant_north', x: -62, z: 500, r: 10, list: ['tyrant'], respawnHours: 48, title: 'Tirano das Montanhas do Véu' }
];
