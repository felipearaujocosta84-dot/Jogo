#!/usr/bin/env python3
"""Recorta arvores, arbustos, plantas, pedras, troncos e cogumelos de assets/reference/vegetacao.jpg
(fundo branco) e gera assets/nature/<nome>.png + js/data/natureArt.js (embutido em base64).
Nas arvores, a base de grama isometrica (losango) e a sombra cinza sao removidas: o jogo e visto de cima
e desenha a propria sombra. Os ladrilhos de chao isometricos do fim da imagem nao sao usados.
Uso: python3 tools/import_nature.py
"""
import base64, io, json, os
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(HERE)
SRC = os.path.join(GAME, 'assets', 'reference', 'vegetacao.jpg')
TREES = {
    'tree_a': (19, 25, 126, 184), 'tree_b': (136, 23, 239, 186), 'tree_autumn': (252, 25, 359, 187),
    'tree_bonsai': (364, 34, 476, 189), 'tree_pine': (490, 23, 584, 189), 'tree_willow': (605, 25, 714, 191),
    'tree_palm': (17, 205, 125, 356), 'tree_big': (132, 202, 237, 358), 'tree_cherry': (248, 203, 361, 362),
    'tree_fruit': (370, 216, 480, 362), 'tree_bloom': (491, 212, 598, 363), 'tree_teal': (611, 209, 711, 362),
}
OTHERS = {
    'bush_pink': (22, 387, 94, 461), 'bush_white': (108, 387, 176, 462), 'bush_leafy': (188, 401, 255, 462),
    'bush_cream': (268, 398, 332, 461), 'bush_small': (343, 398, 402, 457), 'bush_berry': (411, 388, 476, 460),
    'fern_a': (486, 397, 552, 460), 'fern_b': (564, 396, 632, 461), 'fern_c': (649, 389, 720, 462),
    'grass_tall': (14, 492, 83, 555), 'flowers_blue': (95, 493, 160, 554), 'plant_a': (171, 498, 239, 554),
    'lavender': (251, 494, 324, 556), 'plant_b': (335, 504, 404, 555), 'grass_b': (415, 501, 492, 557),
    'plant_c': (506, 502, 573, 555), 'plant_d': (587, 510, 651, 554), 'plant_e': (666, 514, 722, 554),
    'rock_1': (26, 595, 92, 656), 'rock_2': (110, 601, 176, 658), 'rock_3': (193, 585, 277, 664),
    'rock_4': (293, 583, 384, 667), 'rock_5': (399, 601, 481, 668), 'rock_6': (494, 580, 596, 671),
    'rock_7': (605, 578, 711, 674),
    'stump': (21, 695, 100, 760), 'log_hollow': (121, 706, 185, 760), 'log': (200, 705, 273, 764),
    'roots': (289, 696, 352, 763), 'stones': (369, 713, 405, 749), 'leaf_pile': (426, 720, 486, 758),
    'sticks': (514, 720, 567, 756), 'fence_post2': (590, 707, 647, 763), 'fence2': (658, 704, 716, 762),
    'pebbles': (33, 796, 76, 833), 'sprout_a': (111, 801, 162, 835), 'sprout_b': (192, 798, 243, 833),
    'sprout_c': (280, 796, 330, 832), 'mush_small': (371, 803, 402, 830), 'mush_brown': (430, 800, 475, 832),
    'plant_f': (501, 791, 554, 835), 'grass_c': (584, 799, 622, 834), 'mushroom_red': (652, 798, 704, 835),
}
PAD = 3

def cut(im, box, tree):
    x0, y0, x1, y1 = box
    c = im[y0 - PAD:y1 + PAD, x0 - PAD:x1 + PAD].copy()
    H, W = c.shape[:2]
    R, G, B = c[..., 0], c[..., 1], c[..., 2]
    white = c.min(2) > 222
    lab, n = ndimage.label(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    # buracos brancos grandes entre galhos tambem sao fundo (flores brancas pequenas ficam)
    if n:
        sizes = ndimage.sum(white, lab, range(1, n + 1))
        bg |= np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 28])
    bg |= ndimage.binary_dilation(bg) & (c.min(2) > 190)        # halo claro do JPEG
    fg = ~bg
    if tree:
        # base isometrica: na faixa de baixo, tira grama (verde), sombra (cinza-azulada) e fundo
        band = np.zeros_like(fg); band[int(H * 0.8):] = True
        low = np.zeros_like(fg); low[int(H * 0.55):] = True
        green = (G > R + 4) & (G > B + 4)
        grey = (np.abs(R - G) < 24) & (B >= G - 10) & (c.min(2) > 110)
        fg &= ~(band & green) & ~(low & grey)
        fg = ndimage.binary_opening(fg, iterations=1) | (fg & ~low)
        lab2, n2 = ndimage.label(fg)
        if n2:
            sizes = ndimage.sum(fg, lab2, range(1, n2 + 1))
            fg = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * 0.03])
    ys, xs = np.nonzero(fg)
    a = np.where(fg, 255, 0).astype(np.uint8)
    rgba = np.dstack([c.astype(np.uint8), a])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return Image.fromarray(rgba, 'RGBA')

def main():
    im = np.asarray(Image.open(SRC).convert('RGB')).astype(int)
    out = {}
    os.makedirs(os.path.join(GAME, 'assets', 'nature'), exist_ok=True)
    for name, box in list(TREES.items()) + list(OTHERS.items()):
        img = cut(im, box, name in TREES)
        img.save(os.path.join(GAME, 'assets', 'nature', name + '.png'))
        buf = io.BytesIO(); img.save(buf, 'PNG', optimize=True)
        out[name] = {'w': img.width, 'h': img.height, 'src': 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()}
    js = ('// Gerado por tools/import_nature.py a partir de assets/reference/vegetacao.jpg\n'
          'RPG.NATURE_ART = ' + json.dumps(out) + ';\n')
    open(os.path.join(GAME, 'js', 'data', 'natureArt.js'), 'w').write(js)
    print(len(out), 'sprites')

if __name__ == '__main__':
    main()
