import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRLightsPunctual } from '@gltf-transform/extensions';
import { dedup, prune, flatten, join, weld, textureCompress, unpartition } from '@gltf-transform/functions';
import sharp from 'sharp';
const [mode, input, output, size] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();
if (mode === 'static') {
  // remove luzes embutidas (muitas luzes pontuais custam caro no celular)
  for (const ext of root.listExtensionsUsed()) if (ext.extensionName === 'KHR_lights_punctual') ext.dispose();
  for (const n of root.listNodes()) n.setExtension('KHR_lights_punctual', null);
  await doc.transform(dedup(), flatten(), join({ keepNamed: false }), weld(), prune(), unpartition());
}
if (size) {
  const s = parseInt(size);
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: [s, s] }));
}
if (mode === 'skinned') await doc.transform(prune(), unpartition());
await io.write(output, doc);
