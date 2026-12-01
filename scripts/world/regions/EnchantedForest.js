import * as B from '../../core/babylon.js';
import { P, PF } from './helpers.js';
import { MODELS } from '../ModelCatalog.js';
import { placementMatrix } from '../../core/ModelLibrary.js';
// Terceira região: Floresta Encantada de Lúmen. A vegetação densa vem do sistema de vegetação (Vegetation.js);
// aqui ficam os pontos especiais: cabana do ermitão, ruínas antigas, gruta e áreas secretas.
export const FOREST = {
  id: 'forest', navRadius: 60,
  clear: [{ x: 95, z: 300, r: 26 }, { x: 115, z: 430, r: 22 }, { x: 52, z: 272, r: 10 }],
  placements: [
    PF('cottage', 52, 272, 10, 268, { tag: 'hermit', label: 'Cabana do Ermitão', home: 1, r: 6, s: 0.85 }),
    PF('jgRuins', 115, 432, 60, 400, { tag: 'ruins', label: 'Ruínas de Velharia', r: 10 }),
    PF('serpentPillars', 104, 418, 60, 400, { r: 5 }),
    PF('templeKit', 128, 440, 60, 400, { r: 4 })
  ],
  pois: { forest_clearing: [20, 300], forest_lake: [80, 292], forest_path: [-10, 330], falls: [-95, 500], cave: [-252, 244], secret_grove: [150, 360] },
  interactables: [
    { id: 'cave_chest', type: 'chest', x: -262, z: 252, label: 'Baú da Gruta do Eco', loot: { coins: 80, items: { potion: 2, iron_ore: 2 } } },
    { id: 'grove_chest', type: 'chest', x: 152, z: 362, label: 'Baú do bosque secreto', loot: { coins: 50, items: { lumen_charm: 1 } } }
  ],
  // a floresta está sempre "carregada" via streaming de vegetação; esta decoração adiciona a gruta e o bosque secreto
  async decorate(game) {
    const made = [];
    const boulder = await game.models.load(MODELS.boulder.file);
    const t = game.terrain;
    // Gruta do Eco: arco de rochas gigantes com interior escuro
    const cx = -258, cz = 248, mats = [];
    for (const [dx, dz, s, r] of [[-5, 0, 6, 0.3], [5, 1, 6.5, 2.1], [0, 5, 7, 1.2], [-3, 7, 5, 4], [4, 7, 5.5, 5], [0, 8, 8, 2]]) {
      const x = cx + dx, z = cz + dz; mats.push(placementMatrix(x, t.height(x, z) - 1, z, r, s));
      game.collision.addCircle({ x, z, r: s * 0.55, top: t.height(x, z) + s, bottom: -99 }, 'reg_forest');
    }
    const g = game.models.createGroup(boulder, mats, { name: 'cave_rocks' }); g.meshes.forEach((m) => game.shadowCasters?.add(m));
    const dark = B.MeshBuilder.CreateDisc('caveDark', { radius: 3.2, tessellation: 20 }, game.scene);
    const dm = new B.StandardMaterial('caveDarkMat', game.scene); dm.diffuseColor = B.Color3.Black(); dm.specularColor = B.Color3.Black(); dm.emissiveColor = new B.Color3(0.01, 0.01, 0.02);
    dark.material = dm; dark.position.set(cx, t.height(cx, cz + 3) + 2.4, cz + 3.5); dark.rotation.y = Math.PI;
    made.push(dark);
    // bosque secreto: anel de cogumelos ametista brilhantes
    const am = await game.models.load(MODELS.amethyst.file); const ring = [];
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const x = 150 + Math.cos(a) * 6, z = 360 + Math.sin(a) * 6; ring.push(placementMatrix(x, t.height(x, z), z, a, 2.2)); }
    const g2 = game.models.createGroup(am, ring, { name: 'grove_ring' });
    return { dispose() { g.dispose(); g2.dispose(); made.forEach((m) => m.dispose()); } };
  }
};
