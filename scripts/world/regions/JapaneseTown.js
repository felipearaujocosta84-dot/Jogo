import { P, PF } from './helpers.js';
// Segunda região: Cidade de Hanamori — casas tradicionais, templos, pagode, jardins, mercado, ruas, pontes e dojo.
const ST = 62; // rua principal (z)
export const JAPAN = {
  id: 'japan', navRadius: 150,
  clear: [{ x: 470, z: 70, r: 118 }],
  placements: [
    PF('torii', 368, 60, 300, 60, { tag: 'jp_gate', label: 'Portal de Hanamori', r: 4, rot: 0 }),
    PF('jpMarket', 425, 44, 425, ST, { tag: 'jp_market', label: 'Mercado de Rua', r: 7, doorDist: 6 }),
    PF('ramen', 442, 80, 442, ST, { tag: 'jp_ramen', label: 'Barraca de Lámen', r: 3.5, doorDist: 3.5 }),
    PF('snackShop', 506, 42, 506, ST, { tag: 'jp_snack', label: 'Loja de Doces', r: 7 }),
    PF('machiya', 404, 86, 404, ST, { tag: 'jp_house1', home: 4, r: 5 }),
    PF('machiya', 498, 88, 498, ST, { tag: 'jp_house2', home: 4, r: 5 }),
    PF('machiya', 541, 42, 541, ST, { tag: 'jp_house3', home: 4, r: 5 }),
    PF('machiya', 395, 38, 395, ST, { tag: 'jp_house4', home: 4, r: 5 }),
    PF('teaHouse', 440, 110, 440, ST, { tag: 'jp_tea', label: 'Casa de Chá', home: 2, r: 7 }),
    PF('inn', 527, 126, 527, ST, { tag: 'jp_inn', label: 'Pousada Lua Serena', home: 4, r: 11 }),
    PF('dojo', 566, 70, 480, 66, { tag: 'dojo', label: 'Dojo do Vento', r: 9 }),
    PF('armour', 551, 52, 551, ST, { r: 2.5 }),
    P('jpWeapons', 553, 80, { rot: 0, r: 2 }),
    PF('jpCastle', 470, 178, 470, 60, { tag: 'jp_castle', label: 'Castelo de Hanamori', r: 12, doorDist: 10 }),
    PF('pagoda', 394, 132, 470, 60, { tag: 'pagoda', label: 'Pagode das Cinco Luas', r: 6 }),
    PF('shrine', 505, -6, 505, ST, { tag: 'shrine', label: 'Santuário Xintoísta', r: 7 }),
    PF('courtyard', 505, -30, 505, ST, { r: 8 }),
    PF('foxShrine', 430, -6, 430, ST, { tag: 'fox_shrine', r: 6 }),
    PF('koiGarden', 428, -48, 428, ST, { tag: 'koi', label: 'Jardim das Carpas', r: 10 }),
    PF('redBridge', 471, -36, 471, ST, { tag: 'jp_bridge', r: 6 }),
    PF('bamboo', 560, -32, 470, 60, { r: 8 }),
    PF('zen', 586, 16, 470, 60, { tag: 'zen', r: 5 }),
    P('sakura', 430, 152, { rot: 0.3, r: 7 }),
    P('sakura', 545, 168, { rot: 1.9, r: 7 }),
    P('sakura', 372, 104, { rot: 4.1, r: 7 }),
    PF('bathhouse', 604, 112, 500, 66, { tag: 'jp_bath', label: 'Casa de Banhos Sakura', r: 11 }),
    P('gardenProps', 462, 102, { rot: 0, r: 4 }),
    PF('festival', 470, 22, 470, ST, { tag: 'festival', r: 5 }),
    P('rickshaw', 432, 66, { rot: Math.PI / 2, r: 2.5 }),
    PF('roomSet', 562, 112, 470, 66, { r: 5 })
  ],
  pois: { jp_street1: [420, 62], jp_street2: [480, 64], jp_street3: [540, 66], jp_plaza: [472, 60], jp_garden: [470, -20] },
  interactables: [{ id: 'jp_inn_bed', type: 'bed', tag: 'jp_inn', label: 'Descansar na pousada (salvar)' }]
};
