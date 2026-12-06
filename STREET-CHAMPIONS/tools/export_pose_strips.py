#!/usr/bin/env python3
"""Exporta tiras de poses por categoria (spritesheets organizados por movimento) a partir do atlas já gerado.

Uso: python3 tools/export_pose_strips.py rosa
Saída: assets/characters/<id>/poses/<categoria>.png — células de tamanho igual, personagem alinhado pelos pés
(base da célula) e pelo centro do tronco (centro da célula), fundo transparente, + poses/index.json.
Essas tiras são material de produção/referência: o jogo usa sprites.png (atlas) + js/sprites-data.js.
"""
import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATS = {
    'rosa': {
        'postura_inicial': ['r01', 's08', 's12', 's04'],
        'socos': ['r05', 'r09', 'r10'],
        'chutes_frontais': ['r02', 'r06'],
        'chutes_altos': ['r04', 'r03', 's03', 's02', 's06'],
        'chutes_giratorios': ['r08', 'r07', 'r11', 's01'],
        'ataques_avancando': ['r10', 'r06', 'r11'],
        'esquiva': ['s10', 'r12', 'r07'],
        'defesa': ['s07', 's13', 'r13'],
        'agachado': ['s05'],
        'dano': ['s09', 's14'],
        'queda': ['s11'],
        'levantar': ['s15', 's13'],
        'derrota': ['s15'],
        'preparo_especial': ['r14'],
        'ataque_especial': ['r15'],
        'vitoria': ['r16', 's16'],
    },
}

def main(cid):
    src = open(os.path.join(ROOT, 'js/sprites-data.js')).read()
    data = json.loads(src[src.index('SC.SPRITES = ') + 13:src.rindex('}') + 1])[cid]
    atlas = Image.open(os.path.join(ROOT, 'assets/characters', cid, 'sprites.png')).convert('RGBA')
    fr = data['frames']
    left = max(f['ax'] for f in fr.values()); right = max(f['w'] - f['ax'] for f in fr.values())
    cw, ch = int(left + right) + 8, max(f['h'] for f in fr.values()) + 8
    out = os.path.join(ROOT, 'assets/characters', cid, 'poses'); os.makedirs(out, exist_ok=True)
    index = {'cell': [cw, ch], 'anchor': [int(left) + 4, ch - 4], 'categories': {}}
    for cat, names in CATS[cid].items():
        strip = Image.new('RGBA', (cw * len(names), ch), (0, 0, 0, 0))
        for i, n in enumerate(names):
            f = fr[n]
            im = atlas.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
            strip.alpha_composite(im, (i * cw + int(left - f['ax']) + 4, ch - 4 - f['h']))
        strip.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(out, cat + '.png'), optimize=True)
        index['categories'][cat] = names
    json.dump(index, open(os.path.join(out, 'index.json'), 'w'), indent=1, ensure_ascii=False)
    print(cid, len(CATS[cid]), 'tiras', 'célula', cw, 'x', ch)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'rosa')
