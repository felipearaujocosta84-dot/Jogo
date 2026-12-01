// Layout do continente de Aurora. Unidades em metros; +Z = norte, +X = leste.
// Tudo é determinístico: o mesmo mundo é gerado em todas as partidas.
export const WORLD_HALF = 700;          // continente de 1400 x 1400 m
export const CELL = 2.5;                // resolução do mapa de alturas
export const SHURIKEN_SCALE = 0.3;      // kits Shuriken vêm em "studs"; 0,3 m por stud deixa portas com ~2,2 m

export const REGIONS = [
  { id: 'village', name: 'Vila de Pedravale', x: 0, z: 0, r: 100, h: 6, falloff: 45, biome: 'meadow', loadRadius: 330, music: 'village' },
  { id: 'forest', name: 'Floresta Encantada de Lúmen', x: 10, z: 340, r: 175, h: null, falloff: 0, biome: 'forest', loadRadius: 360 },
  { id: 'castle', name: 'Forte de Rocha-Alta', x: 215, z: -135, r: 48, h: 16, falloff: 40, biome: 'meadow', loadRadius: 300 },
  { id: 'japan', name: 'Cidade de Hanamori', x: 470, z: 70, r: 125, h: 12, falloff: 50, biome: 'japan', loadRadius: 360 },
  { id: 'jungle', name: 'Selva de Itzaru', x: -420, z: -380, r: 150, h: 5, falloff: 50, biome: 'jungle', loadRadius: 380 },
  { id: 'lake', name: 'Lago Espelhado', x: -150, z: -232, r: 66, h: null, falloff: 0, biome: 'meadow', loadRadius: 0 },
  { id: 'falls', name: 'Cachoeira do Véu', x: -95, z: 520, r: 30, h: 15, falloff: 30, biome: 'forest', loadRadius: 0 },
  { id: 'ruins', name: 'Ruínas de Velharia', x: 115, z: 430, r: 34, h: null, falloff: 0, biome: 'forest', loadRadius: 0 },
  { id: 'cave', name: 'Gruta do Eco', x: -260, z: 250, r: 18, h: null, falloff: 0, biome: 'mountain', loadRadius: 0 }
];
export const regionById = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

// Maciços montanhosos (além da cordilheira nas bordas do continente)
export const MOUNTAINS = [
  { x: -95, z: 610, r: 140, h: 75 },
  { x: -380, z: 230, r: 170, h: 85 },
  { x: 300, z: 360, r: 170, h: 70 },
  { x: 560, z: -260, r: 160, h: 60 },
  { x: 40, z: -470, r: 150, h: 55 },
  { x: -560, z: -80, r: 120, h: 60 }
];

// Estradas: [x, z]. Largura em metros.
export const ROADS = [
  { id: 'north', width: 4.5, pts: [[0, 40], [2, 100], [8, 170], [18, 235], [-10, 330], [-45, 420], [-80, 485]] },
  { id: 'ruins', width: 3.2, pts: [[-10, 330], [50, 380], [100, 415]] },
  { id: 'east', width: 5, pts: [[40, 0], [110, 6], [200, 20], [290, 40], [360, 58]] },
  { id: 'castle', width: 4, pts: [[110, 6], [160, -60], [205, -100]] },
  { id: 'west', width: 4.5, pts: [[-40, -20], [-100, -60], [-158, -98], [-235, -168], [-300, -250], [-330, -285]] },
  { id: 'lake', width: 3, pts: [[-100, -60], [-108, -150], [-120, -175]] },
  { id: 'cave', width: 2.6, pts: [[-150, 120], [-210, 200], [-245, 240]] },
  { id: 'riverbank', width: 3, pts: [[-158, -98], [-150, 20], [-150, 120]] },
  // ruas de Hanamori
  { id: 'jp_main', width: 6, pts: [[360, 58], [420, 62], [480, 64], [580, 66]] },
  { id: 'jp_cross', width: 5, pts: [[470, -20], [472, 60], [470, 150]] },
  // trilhas da selva
  { id: 'jg_main', width: 3.5, pts: [[-330, -285], [-370, -330], [-420, -370], [-450, -400]] },
  { id: 'jg_south', width: 3, pts: [[-420, -370], [-440, -440], [-500, -480]] },
  { id: 'jg_west', width: 3, pts: [[-420, -370], [-480, -350], [-510, -335]] }
];

// Rios: [x, z, nívelDaÁgua]. Largura da lâmina d'água.
export const RIVERS = [
  { id: 'veu', width: 9, pts: [[-95, 500, 14.6], [-112, 430, 10], [-135, 340, 7.2], [-150, 230, 5.4], [-168, 110, 4.2], [-166, 0, 3.4], [-162, -100, 2.6], [-152, -172, 2.1]] },
  { id: 'itzaru', width: 11, pts: [[-190, -282, 2.0], [-245, -322, 1.7], [-292, -410, 1.3], [-315, -520, 1.0], [-330, -640, 0.8], [-335, -720, 0.6]] }
];
export const LAKES = [
  { id: 'espelhado', x: -150, z: -232, r: 66, level: 2.0 },
  { id: 'veu', x: -95, z: 520, r: 28, level: 14.6 },
  { id: 'lumen', x: 95, z: 300, r: 22, level: 0 } // lago da floresta: nível calculado do terreno
];
// Pontes onde estradas cruzam rios
export const BRIDGES = [
  { x: -160, z: -99, angle: Math.atan2(-135, -108), length: 26, width: 5.5 }
];
export const WATERFALLS = [
  { x: -95, z: 548, width: 14, top: 44, bottom: 14.6, facing: Math.PI } // desce para o lago do Véu
];

// Pontos de surgimento e viagem
export const SPAWN = { x: 4, z: -26, yaw: 0 };

// Campos de cultivo (pintados no terreno; cultivos e colheita em scripts/world/regions/MedievalVillage.js)
export const FARMS = [
  { x: -66, z: -58, w: 34, d: 24, rot: 0.15 },
  { x: -30, z: -78, w: 26, d: 18, rot: -0.1 },
  { x: 66, z: -66, w: 30, d: 22, rot: -0.2 }
];
// Penhasco da cachoeira (parede de rocha atrás do lago do Véu)
export const CLIFFS = [{ x: -95, z: 549, halfWidth: 34, top: 44, depth: 8 }];
