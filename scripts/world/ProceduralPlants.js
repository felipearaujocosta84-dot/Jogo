import * as B from '../core/babylon.js';
import { rng } from '../core/MathUtil.js';

// Plantas pequenas geradas por código (poucos triângulos, cores de vértice): tufos de grama, flores e juncos.
// Complementam os modelos do Enchanted Wilds nas camadas baixas da vegetação, onde aparecem aos milhares.
// Retornam o mesmo formato da ModelLibrary ({ parts, min, max, size }) para serem instanciadas igualmente.
function build(name, scene, blades, mat) {
  const pos = [], col = [], ind = [], nor = [];
  for (const b of blades) {
    const base = pos.length / 3;
    for (const v of b.v) { pos.push(v[0], v[1], v[2]); nor.push(0, 1, 0); }
    for (const c of b.c) col.push(c[0], c[1], c[2], 1);
    for (const i of b.i) ind.push(base + i);
  }
  const m = new B.Mesh(name, scene); const vd = new B.VertexData();
  vd.positions = pos; vd.colors = col; vd.indices = ind; vd.normals = nor; vd.applyToMesh(m);
  m.material = mat; m.setEnabled(false); m.isPickable = false;
  const bb = m.getBoundingInfo().boundingBox;
  return { url: name, parts: [m], min: bb.minimum.clone(), max: bb.maximum.clone(), size: bb.maximum.subtract(bb.minimum) };
}
// lâmina afilada (2 triângulos) com cor da base escura ao topo claro
function blade(R, h, w, lean, baseCol, tipCol, ox = 0, oz = 0) {
  const a = R() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); const lx = Math.cos(a + 1.3) * lean, lz = Math.sin(a + 1.3) * lean;
  return { v: [[ox - ca * w, 0, oz - sa * w], [ox + ca * w, 0, oz + sa * w], [ox + lx, h, oz + lz], [ox + lx * 0.5 + ca * w * 0.4, h * 0.55, oz + lz * 0.5 + sa * w * 0.4]], c: [baseCol, baseCol, tipCol, tipCol.map((t, i) => (t + baseCol[i]) / 2)], i: [0, 1, 3, 0, 3, 2] };
}
function petals(R, cx, cy, cz, r, color, center) {
  const out = [];
  for (let k = 0; k < 2; k++) {
    const a = k * Math.PI / 2 + R() * 0.3, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
    out.push({ v: [[cx - ca, cy, cz - sa], [cx, cy + r * 0.5, cz], [cx + ca, cy, cz + sa], [cx, cy - r * 0.3, cz]], c: [color, center, color, color], i: [0, 1, 2, 0, 2, 3] });
    out.push({ v: [[cx - sa, cy, cz + ca], [cx, cy + r * 0.5, cz], [cx + sa, cy, cz - ca], [cx, cy - r * 0.3, cz]], c: [color, center, color, color], i: [0, 1, 2, 0, 2, 3] });
  }
  return out;
}
export function createProceduralPlants(scene) {
  // PBR (como os modelos glTF): StandardMaterial + thin instances gerou triângulos degenerados em testes
  const mat = new B.PBRMaterial('plantVC', scene);
  mat.albedoColor = B.Color3.White(); mat.metallic = 0; mat.roughness = 0.95; mat.backFaceCulling = false; mat.twoSidedLighting = true;
  mat.emissiveColor = new B.Color3(0.05, 0.06, 0.03); mat.environmentIntensity = 0.6;
  const R = rng(9911); const out = {};
  // tufo de grama (7 lâminas)
  out.grassTuft = build('grassTuft', scene, Array.from({ length: 7 }, () => blade(R, 0.35 + R() * 0.35, 0.035, 0.12, [0.16, 0.32, 0.08], [0.5, 0.72, 0.26], (R() - 0.5) * 0.25, (R() - 0.5) * 0.25)), mat);
  out.grassTuftDry = build('grassTuftDry', scene, Array.from({ length: 6 }, () => blade(R, 0.3 + R() * 0.3, 0.035, 0.12, [0.3, 0.32, 0.12], [0.75, 0.7, 0.36], (R() - 0.5) * 0.25, (R() - 0.5) * 0.25)), mat);
  // flores (caule + pétalas cruzadas) em 4 cores
  const flower = (name, color, center) => {
    const parts = [];
    for (let k = 0; k < 4; k++) {
      const ox = (R() - 0.5) * 0.4, oz = (R() - 0.5) * 0.4, h = 0.3 + R() * 0.25;
      parts.push(blade(R, h, 0.012, 0.03, [0.2, 0.38, 0.1], [0.3, 0.5, 0.15], ox, oz));
      parts.push(...petals(R, ox, h, oz, 0.07, color, center));
    }
    parts.push(blade(R, 0.2, 0.05, 0.05, [0.18, 0.36, 0.1], [0.35, 0.55, 0.2]));
    return build(name, scene, parts, mat);
  };
  out.flowerRed = flower('flowerRed', [0.85, 0.12, 0.1], [0.15, 0.1, 0.05]);
  out.flowerYellow = flower('flowerYellow', [0.98, 0.82, 0.15], [0.7, 0.45, 0.05]);
  out.flowerPurple = flower('flowerPurple', [0.55, 0.3, 0.85], [0.95, 0.85, 0.3]);
  out.flowerWhite = flower('flowerWhite', [0.95, 0.95, 0.9], [0.95, 0.8, 0.2]);
  // juncos de beira de rio (taboas)
  const reeds = [];
  for (let k = 0; k < 9; k++) {
    const ox = (R() - 0.5) * 0.6, oz = (R() - 0.5) * 0.6, h = 1.1 + R() * 0.8;
    reeds.push(blade(R, h, 0.03, 0.15, [0.22, 0.35, 0.12], [0.5, 0.6, 0.3], ox, oz));
    if (k % 3 === 0) reeds.push({ v: [[ox - 0.03, h * 0.8, oz], [ox + 0.03, h * 0.8, oz], [ox + 0.03, h * 0.95, oz], [ox - 0.03, h * 0.95, oz]], c: [[0.35, 0.2, 0.1], [0.35, 0.2, 0.1], [0.4, 0.25, 0.12], [0.4, 0.25, 0.12]], i: [0, 1, 2, 0, 2, 3] });
  }
  out.reeds = build('reeds', scene, reeds, mat);
  out.material = mat;
  return out;
}
