import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
// LOD de vegetação: simplificação + cor da textura original gravada nos vértices (sem textura = leve e sem listras).
const [input, output, ratio] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input); const root = doc.getRoot();
await MeshoptSimplifier.ready;
const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  const mat = prim.getMaterial(); const tex = mat?.getBaseColorTexture(); const uvAcc = prim.getAttribute('TEXCOORD_0'); const pos = prim.getAttribute('POSITION');
  if (tex && uvAcc) {
    const { data, info } = await sharp(Buffer.from(tex.getImage())).resize(256, 256).raw().ensureAlpha().toBuffer({ resolveWithObject: true });
    const n = pos.getCount(); const col = new Uint8Array(n * 4); const uv = [0, 0]; const f = mat.getBaseColorFactor();
    for (let i = 0; i < n; i++) {
      uvAcc.getElement(i, uv); const x = ((Math.floor(uv[0] * info.width) % info.width) + info.width) % info.width, y = ((Math.floor(uv[1] * info.height) % info.height) + info.height) % info.height;
      const k = (y * info.width + x) * 4;
      col.set([Math.round(s2l(data[k]) * f[0] * 255), Math.round(s2l(data[k + 1]) * f[1] * 255), Math.round(s2l(data[k + 2]) * f[2] * 255), 255], i * 4);
    }
    prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(col).setNormalized(true).setBuffer(root.listBuffers()[0]));
  }
  const idx = prim.getIndices();
  const indices = new Uint32Array(idx.getArray()); const positions = new Float32Array(pos.getArray());
  const target = Math.floor(indices.length * parseFloat(ratio) / 3) * 3;
  const [out] = MeshoptSimplifier.simplifySloppy(indices, positions, 3, null, target, 1);
  idx.setArray(new Uint32Array(out));
  for (const sem of ['TEXCOORD_0', 'TANGENT']) if (prim.getAttribute(sem)) prim.setAttribute(sem, null);
  compactPrimitive(prim);
  const m2 = doc.createMaterial('lod_vertexcolor').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.95).setDoubleSided(true);
  prim.setMaterial(m2);
}
for (const t of root.listTextures()) t.dispose();
await doc.transform(prune());
await io.write(output, doc);
