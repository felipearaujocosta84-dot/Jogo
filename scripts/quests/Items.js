// Banco de itens. type: consumable | weapon | armor | accessory | material | quest
export const ITEMS = {
  coins: { name: 'Moedas', icon: '🪙', type: 'currency' },
  bread: { name: 'Pão de Centeio', icon: '🍞', type: 'consumable', heal: 25, price: 6, desc: 'Recupera 25 de vida.' },
  stew: { name: 'Ensopado da Taverna', icon: '🍲', type: 'consumable', heal: 60, energy: 40, price: 18, desc: 'Recupera 60 de vida e 40 de energia.' },
  potion: { name: 'Poção de Vida', icon: '🧪', type: 'consumable', heal: 80, price: 30, desc: 'Recupera 80 de vida.' },
  ether: { name: 'Tônico de Energia', icon: '⚗️', type: 'consumable', energy: 100, price: 25, desc: 'Recupera toda a energia.' },
  tea: { name: 'Chá de Hanamori', icon: '🍵', type: 'consumable', heal: 35, energy: 60, price: 15, desc: 'Calmante: vida e energia.' },
  fish: { name: 'Peixe Fresco', icon: '🐟', type: 'material', price: 8, sell: 5, desc: 'Muito procurado pelos cozinheiros.' },
  radish: { name: 'Rabanete', icon: '🥕', type: 'material', price: 3, sell: 2, desc: 'Colhido nos campos de Pedravale.' },
  herb: { name: 'Erva-Lúmen', icon: '🌿', type: 'material', price: 6, sell: 4, desc: 'Erva aromática da floresta.' },
  amethyst_cap: { name: 'Cogumelo Ametista', icon: '🍄', type: 'material', price: 12, sell: 8, desc: 'Brilha fracamente no escuro.' },
  iron_ore: { name: 'Minério de Ferro', icon: '🪨', type: 'material', price: 10, sell: 6, desc: 'Encontrado em rochas das montanhas.' },
  spore_essence: { name: 'Essência de Esporo', icon: '✨', type: 'material', sell: 10, desc: 'Resto de criaturas corrompidas.' },
  scrap_gear: { name: 'Engrenagem Antiga', icon: '⚙️', type: 'material', sell: 14, desc: 'Peça de um autômato nômade.' },
  tyrant_fang: { name: 'Presa do Tirano', icon: '🦷', type: 'material', sell: 120, desc: 'Troféu de um chefe de região.' },
  ale_barrel: { name: 'Barril de Cerveja', icon: '🛢️', type: 'quest', desc: 'Entrega da taverna para o Forte.' },
  rare_tea: { name: 'Folhas de Chá Raro', icon: '🍃', type: 'quest', desc: 'Encomenda para a Casa de Chá de Hanamori.' },
  aurora_shard: { name: 'Fragmento de Aurora', icon: '💠', type: 'quest', desc: 'Pulsa com a luz da floresta.' },
  wood_sword: { name: 'Espada de Treino', icon: '🗡️', type: 'weapon', weapon: 'sword', atk: 4, price: 20, desc: '+4 de ataque.' },
  iron_sword: { name: 'Espada de Ferro', icon: '⚔️', type: 'weapon', weapon: 'sword', atk: 10, price: 140, desc: '+10 de ataque.' },
  hunting_spear: { name: 'Lança de Caça', icon: '🔱', type: 'weapon', weapon: 'spear', atk: 8, reach: 0.6, price: 90, desc: '+8 de ataque, maior alcance.' },
  katana: { name: 'Katana de Hanamori', icon: '🗡️', type: 'weapon', weapon: 'sword', atk: 16, price: 320, desc: '+16 de ataque.' },
  leather_armor: { name: 'Gibão de Couro', icon: '🦺', type: 'armor', def: 4, price: 60, desc: '+4 de defesa.' },
  chain_armor: { name: 'Cota de Malha', icon: '🛡️', type: 'armor', def: 9, price: 200, desc: '+9 de defesa.' },
  lumen_charm: { name: 'Amuleto de Lúmen', icon: '📿', type: 'accessory', energyMax: 30, desc: '+30 de energia máxima.' },
  guard_badge: { name: 'Insígnia da Guarda', icon: '🎖️', type: 'accessory', def: 3, atk: 2, desc: '+2 ataque, +3 defesa.' }
};
export const SHOPS = {
  general: ['bread', 'potion', 'ether', 'leather_armor'],
  forge: ['wood_sword', 'iron_sword', 'hunting_spear', 'leather_armor', 'chain_armor'],
  tavern: ['bread', 'stew', 'potion'],
  fish: ['fish', 'bread'],
  japan: ['tea', 'potion', 'ether', 'katana'],
  camp: ['potion', 'ether', 'bread']
};
