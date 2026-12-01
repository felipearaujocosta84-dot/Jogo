import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, flatten, join, weld, unpartition } from '@gltf-transform/functions';
// Kits Shuriken: materiais de cor sólida -> cores de vértice + 1 material compartilhado (menos draw calls no celular).
const [input, output] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input); const root = doc.getRoot();
for (const n of root.listNodes()) n.setExtension('KHR_lights_punctual', null);
for (const ext of root.listExtensionsUsed()) if (ext.extensionName === 'KHR_lights_punctual') ext.dispose();
await doc.transform(dedup(), flatten());
const shared = doc.createMaterial('shuriken_shared').setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.85);
let baked = 0, kept = 0;
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  const m = prim.getMaterial(); if (!m) continue;
  const em = m.getEmissiveFactor(); const emissive = em && (em[0] + em[1] + em[2]) > 0.05;
  if (m.getBaseColorTexture() || m.getAlphaMode() !== 'OPAQUE' || emissive) { kept++; continue; }
  const c = m.getBaseColorFactor(); const pos = prim.getAttribute('POSITION'); const n = pos.getCount();
  const lin2srgb = (v) => v; const q = (v) => Math.round(Math.min(1, Math.max(0, lin2srgb(v))) * 255);
  const arr = new Uint8Array(n * 4); for (let i = 0; i < n; i++) arr.set([q(c[0]), q(c[1]), q(c[2]), 255], i * 4);
  // mesma instância de malha compartilhada por vários nós: copia antes de alterar
  const acc = doc.createAccessor().setType('VEC4').setArray(arr).setNormalized(true).setBuffer(root.listBuffers()[0]);
  prim.setAttribute('COLOR_0', acc); prim.setMaterial(shared);
  // atributos opcionais divergentes impedem a fusão: remove UVs de primitivas sem textura
  if (prim.getAttribute('TEXCOORD_0')) prim.setAttribute('TEXCOORD_0', null);
  if (prim.getAttribute('TANGENT')) prim.setAttribute('TANGENT', null);
  baked++;
}
await doc.transform(join({ keepNamed: false }), weld(), prune(), unpartition());
await io.write(output, doc);
const prims = root.listMeshes().reduce((s, m) => s + m.listPrimitives().length, 0);
console.log(input.split('/').pop(), 'baked', baked, 'kept', kept, '=> prims', prims);
