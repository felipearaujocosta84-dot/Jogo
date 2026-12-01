import * as B from '../core/babylon.js';
// Criaturas corrompidas: usam o modelo-base dos NPCs (Mushroom Sprite) com tingimento próprio e suas animações originais.
// O GLB NÃO possui animação de ataque/defesa: esses estados ficam null (prontos para receber animações futuras)
// e o golpe é representado por uma explosão de esporos (efeito de partículas), sem improvisar movimentos.
export const ENEMY_ANIMS = {
  idle: { anim: 'Hand_on_Hip_Gesture', loop: true },
  walk: { anim: 'Walking', loop: true },
  run: { anim: 'Running', loop: true, fade: 0.15 },
  stagger: { anim: 'Confused_Scratch', loop: false, speed: 2.2, fade: 0.1 },
  attack: null, // reservado
  defend: null, // reservado
  death: null   // reservado (usa dissolução + partículas)
};
export const ENEMY_TYPES = {
  spore: { name: 'Esporo Sombrio', tint: new B.Color3(0.55, 0.38, 0.85), scale: 1.0, hp: 55, dmg: 9, speed: 3.6, detect: 15, leash: 30, xp: 28, range: 2.3, windup: 0.7, cooldown: 1.8, defendChance: 0.2, loot: [['spore_essence', 0.6], ['coins', 0.8, 4, 10], ['potion', 0.08]] },
  venom: { name: 'Fungo Venenoso', tint: new B.Color3(0.55, 1.0, 0.45), scale: 1.15, hp: 90, dmg: 14, speed: 3.9, detect: 17, leash: 34, xp: 45, range: 2.6, windup: 0.6, cooldown: 1.6, defendChance: 0.3, loot: [['spore_essence', 0.8], ['coins', 0.9, 8, 18], ['potion', 0.12], ['ether', 0.08]] },
  boss: { name: 'Rei Micélio', tint: new B.Color3(0.75, 0.25, 0.3), scale: 2.1, hp: 520, dmg: 20, speed: 3.3, detect: 22, leash: 40, xp: 400, range: 4.6, windup: 0.9, cooldown: 2.2, defendChance: 0.15, boss: true, loot: [['aurora_shard', 1], ['coins', 1, 120, 160], ['potion', 1]] }
};
// Acampamentos (x, z, raio de patrulha, tipos)
export const CAMPS = [
  { id: 'f1', x: 40, z: 395, r: 9, list: ['spore', 'spore', 'spore'] },
  { id: 'f2', x: -60, z: 372, r: 9, list: ['spore', 'spore', 'spore'] },
  { id: 'f3', x: 85, z: 245, r: 8, list: ['spore', 'spore'] },
  { id: 'f4', x: -25, z: 468, r: 9, list: ['spore', 'spore', 'venom'] },
  { id: 'road', x: 140, z: 210, r: 8, list: ['spore', 'spore'] },
  { id: 'boss', x: 112, z: 438, r: 7, list: ['boss'], quest: 'main_heart' },
  { id: 'j1', x: -385, z: -420, r: 10, list: ['venom', 'venom', 'spore'] },
  { id: 'j2', x: -475, z: -360, r: 10, list: ['venom', 'venom', 'venom'] },
  { id: 'j3', x: -515, z: -470, r: 10, list: ['venom', 'venom', 'venom', 'spore'] }
];
