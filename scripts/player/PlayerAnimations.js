// Mapeamento das 20 animações ORIGINAIS do GLB da protagonista
// (Meshy_AI_Little_Ram_Hugbot_20261201_animated_mixamo_All_animation.glb — esqueleto Mixamo de 28 ossos).
// Verificado no arquivo: nomes, durações e deslocamento de raiz (root motion).
//
//  Running (0,63 s) ............ corrida
//  Walking (1,03 s) ............ caminhada
//  Idle_4 (13,97 s) ............ parada (com variações embutidas)
//  Injured_Walk (8,67 s) ....... caminhada com pouca vida
//  Sneaky_Walk_inplace (2,83 s)  modo furtivo
//  Spear_Walk (1,10 s) ......... caminhada com lança equipada
//  Right_Uppercut_from_Guard (1,00 s) ataque
//  Sword_Parry_Backward (1,33 s) defesa (mantida no quadro de guarda)
//  slide_light (1,50 s) ........ esquiva (root motion de 5,27 m extraído e aplicado ao controlador)
//  Parkour_Vault_with_Roll_inplace (2,07 s) pulo / transpor obstáculos baixos
//  Face_Punch_Reaction_1 (4,50 s) reação a dano / nocaute
//  Stand_Up1 (8,27 s) .......... levantar ao reaparecer após nocaute
//  Male_Bend_Over_Pick_Up (7,17 s) pegar itens do chão
//  Pull_Radish (4,70 s) ........ colher rabanetes / plantas
//  Swim_Forward (4,50 s) ....... nadar (root motion de 1,74 m extraído)
//  Swim_Idle (3,00 s) .......... boiar parada na água
//  Confident_Strut (2,67 s) .... emote "Desfilar" (menu da personagem)
//  Push_Forward_and_Stop (2,57 s) ATAQUE ESPECIAL (onda de choque; root motion extraído)
//  Walk_Turn_Right_Female (3,67 s) não usado: curva com root motion; reservado para cutscenes
//  open_door_3 (10,83 s) ....... não usado: abrir porta com root motion; reservado para interiores
//
// Estados sem animação disponível ficam como null e o sistema ignora com segurança (pronto p/ receber novas).
export const PROTAGONIST_ROOT_MOTION = ['slide_light', 'Swim_Forward', 'Push_Forward_and_Stop', 'Walk_Turn_Right_Female', 'open_door_3'];
export const PROTAGONIST_ANIMS = {
  idle: { anim: 'Idle_4', loop: true },
  walk: { anim: 'Walking', loop: true },
  run: { anim: 'Running', loop: true, fade: 0.18 },
  injured: { anim: 'Injured_Walk', loop: true, speed: 1.3 },
  sneak: { anim: 'Sneaky_Walk_inplace', loop: true },
  spearWalk: { anim: 'Spear_Walk', loop: true },
  attack: { anim: 'Right_Uppercut_from_Guard', loop: false, speed: 1.2, fade: 0.08 },
  block: { anim: 'Sword_Parry_Backward', loop: false, fade: 0.1 },
  dodge: { anim: 'slide_light', loop: false, speed: 1.25, fade: 0.08 },
  jump: { anim: 'Parkour_Vault_with_Roll_inplace', loop: false, speed: 1.35, fade: 0.1 },
  hit: { anim: 'Face_Punch_Reaction_1', loop: false, speed: 1.4, fade: 0.08, cut: 42 }, // só o começo da reação
  knockout: { anim: 'Face_Punch_Reaction_1', loop: false, speed: 1.0, fade: 0.1 },
  standUp: { anim: 'Stand_Up1', loop: false, speed: 1.6, fade: 0.05 },
  pickup: { anim: 'Male_Bend_Over_Pick_Up', loop: false, speed: 2.6, fade: 0.15 },
  harvest: { anim: 'Pull_Radish', loop: false, speed: 1.7, fade: 0.15 },
  swim: { anim: 'Swim_Forward', loop: true, fade: 0.35 },
  swimIdle: { anim: 'Swim_Idle', loop: true, fade: 0.35 },
  strut: { anim: 'Confident_Strut', loop: true },
  push: { anim: 'Push_Forward_and_Stop', loop: false, speed: 1.6, fade: 0.1 },
  heavyAttack: null, // não existe no GLB: reservado
  bowAttack: null,   // não existe no GLB: reservado
  death: null        // não existe animação de morte; usa-se "knockout" + reaparecer com "standUp"
};

// -------------------------------------------------------------------------------------------------
// Personagem jogável "Nyx" — Hooded Nomad Bot (Hooded_Nomad_Bot_optimized.glb, mesmo esqueleto Mixamo de 28 ossos).
// 16 animações ORIGINAIS verificadas no arquivo. O arquivo NÃO tem parado, nadar, pegar, colher nem levantar;
// esses estados reaproveitam trechos das animações existentes (nenhuma animação foi criada ou substituída).
// Trechos (from/to) em quadros de 60 fps, medidos pela curva do quadril:
//   Basic_Jump 1,45–3,0 s = impulso, voo e aterrissagem (o início parado e o fim foram cortados)
//   Stand_Dodge_2 0–0,6 s = recuo usado como reação a dano
//   Block1 1,0–1,75 s = trecho em que o quadril abaixa, usado para pegar/colher
// -------------------------------------------------------------------------------------------------
export const NOMAD_ROOT_MOTION = ['Basic_Jump', 'Double_Combo_Attack', 'Flying_Fist_Kick', 'Lunge_Spin_Kick', 'Roundhouse_Kick', 'Stand_Dodge_2', 'dying_backwards'];
export const NOMAD_PLAYER_ANIMS = {
  idle: { anim: 'Block1', loop: true, speed: 0.55 },           // sem "parado" no arquivo: guarda em ritmo lento
  walk: { anim: 'Walking', loop: true },
  run: { anim: 'Running', loop: true, fade: 0.18 },
  injured: { anim: 'Walking', loop: true, speed: 0.7 },
  sneak: { anim: 'Walking', loop: true, speed: 0.7 },
  spearWalk: { anim: 'Walking', loop: true },
  attack: { anim: 'Step_in_High_Kick', loop: false, speed: 1.3, fade: 0.08 },
  block: { anim: 'Block1', loop: false, speed: 1.2, fade: 0.1 },
  dodge: { anim: 'Stand_Dodge_2', loop: false, speed: 1.5, fade: 0.08, from: 0, to: 60 }, // só o abaixar-e-levantar (1 s)
  jump: { anim: 'Basic_Jump', loop: false, speed: 1.3, fade: 0.1, from: 87, to: 180 },
  hit: { anim: 'Stand_Dodge_2', loop: false, speed: 1.0, fade: 0.08, from: 0, to: 36 },
  knockout: { anim: 'dying_backwards', loop: false, speed: 1.0, fade: 0.1 },
  standUp: { anim: 'Block1', loop: false, speed: 1.0, fade: 0.05, from: 0, to: 60 },
  pickup: { anim: 'Block1', loop: false, speed: 0.8, fade: 0.15, from: 60, to: 105 },
  harvest: { anim: 'Block1', loop: false, speed: 0.8, fade: 0.15, from: 60, to: 105 },
  swim: { anim: 'Walking', loop: true, speed: 0.7, fade: 0.35 },
  swimIdle: { anim: 'Block1', loop: true, speed: 0.4, fade: 0.35 },
  strut: { anim: 'Walk_Forward_While_Shooting', loop: true },
  push: { anim: 'Lunge_Spin_Kick', loop: false, speed: 1.1, fade: 0.1 }, // ataque especial: investida giratória
  heavyAttack: null, bowAttack: null, death: null
};
