import { P, PF } from './helpers.js';
// Quarta região: Selva de Itzaru — templos antigos, ruínas, cachoeira, pontes, armadilhas, tesouros e masmorra.
const C = [-420, -375];
export const JUNGLE = {
  id: 'jungle', navRadius: 170,
  clear: [],
  placements: [
    PF('explorerCamp', -332, -302, ...C, { tag: 'jg_camp', label: 'Acampamento dos Exploradores', home: 4, r: 12 }),
    PF('riverDock', -306, -410, -280, -410, { tag: 'jg_dock', r: 6 }),
    PF('treehouse', -347, -352, ...C, { tag: 'jg_lookout', r: 4 }),
    PF('templeEntrance', -404, -322, -330, -285, { tag: 'temple_entrance', label: 'Entrada do Templo', r: 8 }),
    PF('serpentPillars', -421, -350, -330, -285, { r: 5 }),
    PF('pyramid', -458, -432, ...C, { tag: 'pyramid', label: 'Pirâmide de Itzaru', r: 14 }),
    PF('stoneHead', -368, -455, ...C, { tag: 'stone_head', r: 8 }),
    PF('waterfallTemple', -528, -335, ...C, { tag: 'jg_falls', label: 'Templo da Cachoeira', r: 10 }),
    PF('jgRuins', -482, -298, ...C, { r: 9 }),
    PF('guardian', -432, -398, -420, -370, { r: 2.5 }),
    PF('guardian', -410, -398, -420, -370, { r: 2.5 }),
    PF('masks', -462, -372, ...C, { r: 5 }),
    PF('mechanisms', -502, -392, ...C, { r: 5 }),
    PF('templeKit', -442, -318, ...C, { r: 4 }),
    PF('templeFire', -412, -338, -330, -285, { r: 3 }),
    PF('treasureRoom', -532, -502, -500, -480, { tag: 'dungeon', label: 'Câmara do Tesouro (masmorra)', r: 12 }),
    PF('idol', -534, -506, -500, -480, { tag: 'idol', r: 3 }),
    PF('relics', -526, -498, -500, -480, { r: 2 }),
    PF('puzzleWall', -486, -468, -470, -440, { tag: 'puzzle', r: 6 }),
    PF('dartWall', -456, -456, -440, -440, { r: 5 }),
    PF('spikePit', -440, -441, -420, -370, { tag: 'spike_trap', r: 4 }),
    PF('boulderTrap', -562, -420, ...C, { r: 8 }),
    P('crumblingBridge', -312, -522, { rot: 0, r: 8, y: 2.2 }),
    PF('jgAnimals', -352, -328, ...C, { r: 4 }),
    P('jgPlants', -398, -300, { rot: 0.4, r: 6 }),
    P('jgPlants', -470, -410, { rot: 2.4, r: 6 })
  ],
  pois: { jg_path1: [-370, -330], jg_path2: [-420, -370], jg_path3: [-470, -460] },
  interactables: [
    { id: 'jg_chest1', type: 'chest', x: -530, z: -494, label: 'Baú do tesouro', loot: { coins: 120, items: { potion: 2 } } },
    { id: 'jg_chest2', type: 'chest', x: -518, z: -338, label: 'Baú antigo', loot: { coins: 60, items: { ether: 1 } } }
  ],
  traps: [{ id: 'spike_trap', x: -440, z: -441, r: 2.6, damage: 14 }, { id: 'dart_trap', x: -452, z: -448, r: 3, damage: 9 }]
};
