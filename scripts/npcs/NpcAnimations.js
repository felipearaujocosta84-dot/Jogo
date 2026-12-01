// Mapeamento das 10 animações ORIGINAIS do GLB dos NPCs
// (Npc_AI_Mushroom_Sprite_20261201_animated_mixamo_All_animation.glb — mesmo esqueleto Mixamo de 28 ossos da protagonista).
//  Walking (1,03 s) ............ caminhar
//  Running (0,63 s) ............ correr (atrasado, fugindo da chuva, guardas em alerta)
//  Hand_on_Hip_Gesture (5,00 s)  postura parada / conversando / vigiando
//  Confused_Scratch (11,50 s) .. pensar, examinar trabalho, conversar
//  Big_Wave_Hello (5,33 s) ..... acenar para a protagonista e chamar clientes
//  Gentlemans_Bow (7,27 s) ..... cumprimento respeitoso, oração na capela
//  Stand_and_Drink (8,87 s) .... comer e beber (taverna, mercado, fonte)
//  Female_Walk_Pick_Put_In_Pocket (9,50 s) colher, fazer compras, recolher peixes (root motion removido)
//  push_up (1,50 s) / situps (2,27 s) treino dos guardas e samurais
// NÃO existem no GLB (estados null, prontos para futuras animações): dormir, sentar, martelar, cozinhar, pescar.
// Por isso dormir/cozinhar acontecem "dentro" das casas (NPC fica oculto e é simulado).
export const NPC_ROOT_MOTION = ['Female_Walk_Pick_Put_In_Pocket'];
export const NPC_ANIMS = {
  idle: { anim: 'Hand_on_Hip_Gesture', loop: true },
  walk: { anim: 'Walking', loop: true },
  run: { anim: 'Running', loop: true },
  think: { anim: 'Confused_Scratch', loop: true },
  wave: { anim: 'Big_Wave_Hello', loop: false, speed: 1.3 },
  bow: { anim: 'Gentlemans_Bow', loop: false, speed: 1.4 },
  drink: { anim: 'Stand_and_Drink', loop: true },
  gather: { anim: 'Female_Walk_Pick_Put_In_Pocket', loop: true },
  pushup: { anim: 'push_up', loop: true },
  situps: { anim: 'situps', loop: true },
  sleep: null, sit: null, hammer: null, cook: null, fish: null
};
// Animações usadas por atividade (sorteadas e alternadas enquanto o NPC está ativo)
export const ACTIVITY_ANIMS = {
  work_forge: ['think', 'idle', 'think'],
  work_market: ['idle', 'wave', 'bow', 'think'],
  work_farm: ['gather', 'think', 'gather'],
  work_guard: ['idle', 'idle', 'think'],
  work_train: ['pushup', 'situps', 'idle'],
  work_fish: ['idle', 'gather', 'think'],
  work_craft: ['think', 'gather', 'idle'],
  work_serve: ['drink', 'bow', 'idle', 'wave'],
  work_pray: ['bow', 'idle'],
  work_lead: ['idle', 'think', 'wave'],
  eat: ['drink'], drink: ['drink'], shop: ['gather', 'idle', 'think'],
  socialize: ['idle', 'think', 'bow', 'idle'], rest: ['idle', 'think'], pray: ['bow', 'idle'], exercise: ['pushup', 'situps'], wander: ['idle']
};
