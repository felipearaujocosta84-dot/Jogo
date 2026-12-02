# Pipeline de assets

Gera as versões usadas pelo jogo a partir dos arquivos originais. Instale com `npm install` nesta pasta.

| Script | Uso | O que faz |
|---|---|---|
| `glbinfo.py` | `python3 glbinfo.py arquivo.glb` | Lista malhas, materiais, texturas, ossos e **todas as animações** (duração, canais). |
| `optimize.mjs` | `node optimize.mjs skinned entrada.glb saida.glb 1024` | Personagens: mantém malha, esqueleto e animações; converte texturas PNG 2K para WebP no tamanho indicado. |
| `optimize.mjs` | `node optimize.mjs static entrada.glb saida.glb [tam]` | Cenário: remove luzes embutidas, achata a hierarquia e une malhas por material. |
| `katana_split.mjs` | `node katana_split.mjs kit.glb pasta_saida` | Separa o kit de katanas em 4 arquivos (uma katana cada), une malhas por material e reduz texturas para WebP 512. |
| `shuriken.mjs` | `node shuriken.mjs entrada.glb saida.glb` | Kits Shuriken: cores sólidas viram cores de vértice + 1 material compartilhado (até 17 → 1-4 draw calls por modelo). |
| `lod.mjs` | `node lod.mjs entrada.glb saida_lodN.glb 0.25` | Vegetação: simplificação (meshoptimizer) + cor da textura gravada nos vértices (LOD sem textura). |

Comandos usados nesta versão:
- protagonista: `optimize.mjs skinned ... protagonist_mobile.glb 1024`; NPC: `optimize.mjs skinned ... mushroom_mobile.glb 512`
- medieval-village, japanese-town, jungle-temple: `shuriken.mjs` em cada GLB
- enchanted-forest: `optimize.mjs static ... 1024` (árvores) ou `512` (demais); LODs `lod.mjs` com 0.25/0.06 (árvores 0.12/0.035/0.014)
