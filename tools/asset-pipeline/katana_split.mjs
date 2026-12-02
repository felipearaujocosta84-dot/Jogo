import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, flatten, join, dedup, textureCompress, unpartition } from '@gltf-transform/functions';
import sharp from 'sharp';
// separa o kit em uma katana por arquivo (prefixo), une as peças por material e reduz as texturas
const [input, outDir] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const pre of ['GW', 'HT', 'SK', 'WH']) {
  const doc = await io.read(input); const root = doc.getRoot();
  for (const n of root.listNodes()) if (!n.getName().startsWith(pre + '_')) n.dispose();
  await doc.transform(prune(), dedup(), flatten(), join({ keepNamed: false }), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 85, resize: [512, 512] }), unpartition());
  const prims = root.listMeshes().reduce((s, m) => s + m.listPrimitives().length, 0);
  await io.write(`${outDir}/katana_${pre.toLowerCase()}.glb`, doc);
  console.log(pre, 'prims', prims);
}
