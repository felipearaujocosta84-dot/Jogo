import * as B from '../../core/babylon.js';
import { P, PF } from './helpers.js';
import { FARMS } from '../WorldLayout.js';
import { rng } from '../../core/MathUtil.js';

// Primeira região: Vila de Pedravale. Usa TODOS os 26 modelos do kit medieval-village
// (os itens militares ficam no Forte de Rocha-Alta, região vizinha — ver Castle.js).
const toPlaza = (k, x, z, o = {}) => PF(k, x, z, 0, 0, o);
// Funde várias cópias transformadas de uma malha simples numa única malha estática (1 draw call)
function mergeCopies(src, mats, name, scene) {
  const p0 = src.getVerticesData(B.VertexBuffer.PositionKind), n0 = src.getVerticesData(B.VertexBuffer.NormalKind), i0 = src.getIndices();
  const nv = p0.length / 3; const pos = new Float32Array(nv * 3 * mats.length), nor = new Float32Array(nv * 3 * mats.length), ind = new Uint32Array(i0.length * mats.length);
  const v = new B.Vector3(), r = new B.Vector3();
  mats.forEach((m, k) => {
    for (let i = 0; i < nv; i++) {
      v.set(p0[i * 3], p0[i * 3 + 1], p0[i * 3 + 2]); B.Vector3.TransformCoordinatesToRef(v, m, r); pos.set([r.x, r.y, r.z], (k * nv + i) * 3);
      v.set(n0[i * 3], n0[i * 3 + 1], n0[i * 3 + 2]); B.Vector3.TransformNormalToRef(v, m, r); r.normalize(); nor.set([r.x, r.y, r.z], (k * nv + i) * 3);
    }
    for (let j = 0; j < i0.length; j++) ind[k * i0.length + j] = i0[j] + k * nv;
  });
  const out = new B.Mesh(name, scene); const vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.indices = ind; vd.applyToMesh(out, false);
  return out;
}
export const VILLAGE = {
  id: 'village', navRadius: 120,
  clear: [{ x: 0, z: 0, r: 82 }],
  placements: [
    P('fountain', 0, 0, { tag: 'plaza', r: 5, rot: 0 }),
    toPlaza('tavern', -21, 15, { tag: 'tavern', label: 'Taverna Javali Dourado', home: 2, r: 6 }),
    PF('chapel', 0, 37, 0, 0, { tag: 'chapel', label: 'Capela de Santa Aurora', r: 7, doorDist: 7.5 }),
    toPlaza('blacksmith', 22, 15, { tag: 'forge', label: 'Forja de Ferraz', r: 6 }),
    toPlaza('townhouse', -26, -6, { tag: 'house_t1', home: 4, r: 4 }),
    toPlaza('townhouse', 26, -6, { tag: 'house_t2', home: 4, r: 4 }),
    toPlaza('townhouse', -14, 33, { tag: 'house_t3', home: 4, r: 4 }),
    toPlaza('townhouse', 14, 33, { tag: 'house_t4', home: 4, r: 4 }),
    PF('produceStall', -9, -15, -9, 0, { tag: 'market_produce', label: 'Banca de Hortaliças', r: 2.5, doorDist: 2.6 }),
    PF('clothStall', -2.5, -16, -2.5, 0, { tag: 'market_cloth', label: 'Banca de Tecidos', r: 2.5, doorDist: 2.6 }),
    PF('fishStall', 5, -16, 5, 0, { tag: 'market_fish', label: 'Peixaria', r: 2.5, doorDist: 2.6 }),
    P('wagon', 13, -13, { rot: -0.6, r: 3, tag: 'merchant_wagon' }),
    toPlaza('banners', 8, -8, { r: 2 }),
    PF('signs', 3, -44, 3, -100, { r: 2 }),
    PF('signs', 44, 4, 100, 4, { r: 2 }),
    toPlaza('feastTable', -12, 26, { tag: 'feast', r: 3 }),
    toPlaza('barCounter', -32, 25, { tag: 'bar', label: 'Balcão ao ar livre', r: 3 }),
    toPlaza('weaponRack', 30, 9, { r: 2 }),
    toPlaza('cottage', -46, 18, { tag: 'house_c1', home: 5, r: 6 }),
    toPlaza('cottage', -50, -13, { tag: 'house_c2', home: 5, r: 6 }),
    toPlaza('cottage', -38, -38, { tag: 'house_c3', home: 5, r: 6 }),
    toPlaza('cottage', 45, 22, { tag: 'house_c4', home: 5, r: 6 }),
    toPlaza('cottage', 49, -13, { tag: 'house_c5', home: 5, r: 6 }),
    toPlaza('cottage', 38, -38, { tag: 'house_c6', home: 5, r: 6 }),
    toPlaza('cottage', -24, 57, { tag: 'house_c7', home: 5, r: 6 }),
    toPlaza('cottage', 24, 57, { tag: 'house_c8', home: 5, r: 6 }),
    toPlaza('cottage', -53, 46, { tag: 'house_c9', home: 5, r: 6 }),
    toPlaza('cottage', 53, 46, { tag: 'house_c10', home: 5, r: 6 }),
    toPlaza('stable', 50, -57, { tag: 'stable', label: 'Estábulo', home: 1, r: 8 }),
    P('hayCart', 61, -45, { rot: 1.1, r: 2.5 }),
    PF('windmill', -92, -46, -66, -58, { tag: 'mill', label: 'Moinho de Pedra', home: 1, r: 5 }),
    P('sacks', -50, -74, { rot: 0.2, r: 4 }),
    P('sacks', 82, -50, { rot: 2.1, r: 4 }),
    PF('sawmill', -133, 30, 0, 30, { tag: 'sawmill', label: 'Serraria', r: 9 }),
    PF('fishStall', -110, -166, -150, -232, { tag: 'fishing', label: 'Posto de Pesca', r: 2.5, doorDist: 3 })
  ],
  // pontos usados pelas rotinas (sem prédio): trabalho nos campos, guarita, bancos da praça, etc.
  pois: {
    farm1: [-66, -58], farm2: [-30, -78], farm3: [66, -66], gate_south: [2, -48], gate_east: [48, 2],
    plaza_bench1: [-6, 6], plaza_bench2: [6, 6], plaza_bench3: [-7, -6], well: [10, 8], dock: [-104, -178], lake_shore: [-110, -184],
    chapel_yard: [8, 46], village_north: [0, 70], village_west: [-70, 0]
  },
  interactables: [
    { id: 'notice_board', type: 'board', x: 6, z: -6.5, label: 'Quadro de avisos' },
    { id: 'tavern_bed', type: 'bed', tag: 'tavern', label: 'Descansar na taverna (salvar)' }
  ],
  async decorate(game) {
    // plantações procedurais nos campos (cultivos instanciados)
    const scene = game.scene; const R = rng(77);
    const leaf = new B.StandardMaterial('cropMat', scene); leaf.diffuseColor = new B.Color3(0.32, 0.55, 0.18); leaf.specularColor = B.Color3.Black();
    const wheat = new B.StandardMaterial('wheatMat', scene); wheat.diffuseColor = new B.Color3(0.86, 0.7, 0.3); wheat.specularColor = B.Color3.Black();
    const cab = B.MeshBuilder.CreateSphere('cabbage', { diameter: 0.6, segments: 4 }, scene); cab.scaling.y = 0.6; cab.material = leaf; cab.bakeCurrentTransformIntoVertices();
    const stalk = B.MeshBuilder.CreateCylinder('wheat', { diameterTop: 0.05, diameterBottom: 0.25, height: 1.1, tessellation: 4 }, scene); stalk.material = wheat;
    const made = [cab, stalk];
    FARMS.forEach((f, fi) => {
      const mesh = fi === 1 ? stalk : cab; const mats = [];
      const c = Math.cos(f.rot), s = Math.sin(f.rot);
      for (let lz = -f.d / 2 + 1; lz < f.d / 2 - 0.5; lz += 1.3) for (let lx = -f.w / 2 + 1; lx < f.w / 2 - 0.5; lx += fi === 1 ? 0.6 : 1.1) {
        if (Math.sin(lz * 2.4) <= 0) continue;
        const x = f.x + lx * c + lz * s, z = f.z - lx * s + lz * c;
        const y = game.terrain.height(x, z);
        mats.push(B.Matrix.Compose(new B.Vector3(1, 0.8 + R() * 0.5, 1), B.Quaternion.RotationAxis(B.Axis.Y, R() * 6), new B.Vector3(x, y + (fi === 1 ? 0.5 : 0.15), z)));
      }
      const inst = mergeCopies(mesh, mats, 'farm' + fi, scene); inst.material = mesh.material;
      inst.receiveShadows = true; inst.isPickable = false; inst.freezeWorldMatrix(); made.push(inst);
    });
    cab.setEnabled(false); stalk.setEnabled(false);
    // lampiões da praça (pontos de luz falsos: emissivos, sem custo de luz dinâmica)
    const lampMat = new B.StandardMaterial('lampMat', scene); lampMat.emissiveColor = new B.Color3(1, 0.75, 0.35); lampMat.disableLighting = true;
    const poleMat = new B.StandardMaterial('poleMat', scene); poleMat.diffuseColor = new B.Color3(0.2, 0.15, 0.1);
    const lamps = [];
    for (const [x, z] of [[-12, -8], [12, -8], [-12, 10], [12, 10], [0, -40], [40, 0], [-30, 30], [30, 30]]) {
      const y = game.terrain.height(x, z);
      const pole = B.MeshBuilder.CreateCylinder('pole', { diameter: 0.15, height: 3, tessellation: 6 }, scene); pole.position.set(x, y + 1.5, z); pole.material = poleMat;
      const lamp = B.MeshBuilder.CreateBox('lamp', { size: 0.4 }, scene); lamp.position.set(x, y + 3.1, z); lamp.material = lampMat;
      game.collision.addCircle({ x, z, r: 0.2, top: y + 3 }, 'reg_village');
      lamps.push(pole, lamp); made.push(pole, lamp);
    }
    game.nightLamps = (game.nightLamps || []).concat({ mat: lampMat });
    return { dispose() { made.forEach((m) => m.dispose()); } };
  }
};
