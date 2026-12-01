import { P, PF } from './helpers.js';
// Forte de Rocha-Alta: castelo com portão, muralhas, acampamento de cavaleiros e campo de treino.
const C = [215, -135];
export const CASTLE = {
  id: 'castle', navRadius: 70,
  clear: [{ x: 215, z: -135, r: 50 }],
  placements: [
    PF('gatehouse', 204, -101, 160, -60, { tag: 'castle_gate', label: 'Portão do Forte', r: 8, doorDist: 8 }),
    PF('castleWall', 246, -122, ...C, { r: 9 }),
    PF('castleWall', 222, -170, ...C, { r: 9 }),
    PF('castleWall', 180, -146, ...C, { r: 9 }),
    PF('tents', 197, -150, ...C, { tag: 'barracks1', label: 'Tendas dos cavaleiros', home: 4, r: 6 }),
    PF('tents', 234, -150, ...C, { tag: 'barracks2', home: 4, r: 6 }),
    PF('catapult', 240, -104, 150, -40, { r: 4 }),
    PF('weaponRack', 206, -126, ...C, { tag: 'armory', r: 2.5 }),
    PF('archery', 214, -132, 214, -100, { tag: 'archery', label: 'Campo de treino', r: 6 }),
    PF('bedroom', 228, -165, ...C, { r: 4 }),
    PF('banners', 216, -116, 160, -60, { r: 2 })
  ],
  pois: { castle_yard: [215, -125], castle_watch1: [190, -118], castle_watch2: [240, -140], castle_train: [214, -128] },
  interactables: []
};
