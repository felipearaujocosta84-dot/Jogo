#!/usr/bin/env python3
"""Monta a arte do menu principal (assets/titulo/herois.png): o grupo de heróis com contorno vermelho,
a partir dos retratos originais de assets/personagens/<id>/retrato.png (sem redesenhar os pixels:
só ampliação por vizinho mais próximo). Requer pillow, numpy, scipy."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 900, 640
# (id, altura, centro x, base y, espelhar, plano de fundo)
GRUPO = [
    ('anjo', 450, 360, 520, False, True),
    ('bruxa', 430, 790, 540, True, True),
    ('samurai', 540, 170, 665, False, False),
    ('sombra', 560, 700, 675, True, False),
    ('cavaleiro', 680, 460, 700, False, False),
]
VERMELHO, VERMELHO_FUNDO, ESCURO = (226, 40, 58), (130, 16, 32), (10, 5, 8)


def camada(base, im, x, y, cor):
    """Cola 'im' (RGBA) em 'base' com contorno 'cor' de 3 px e preenchimento escuro dos furos."""
    px = np.asarray(im).copy()
    a = px[..., 3] > 90
    # descarta fragmentos soltos do recorte (só ficam as partes grandes do personagem)
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=2))
    if n > 1:
        tam = ndimage.sum(a, lab, range(1, n + 1))
        manter = np.isin(lab, [i + 1 for i, t in enumerate(tam) if t >= tam.max() * 0.03])
        px[~manter] = 0; a &= manter
        im = Image.fromarray(px)
    cheio = ndimage.binary_fill_holes(ndimage.binary_closing(a, iterations=2))
    borda = ndimage.binary_dilation(cheio, iterations=3)
    h, w = a.shape
    for mask, c in ((borda, cor), (cheio, ESCURO)):
        rgba = np.zeros((h, w, 4), np.uint8); rgba[mask] = (*c, 255)
        base.alpha_composite(Image.fromarray(rgba), (x, y))
    base.alpha_composite(im, (x, y))


def main():
    base = Image.new('RGBA', (W, H + 80))
    for pid, alt, cx, by, esp, fundo in GRUPO:
        im = Image.open(os.path.join(ROOT, f'assets/personagens/{pid}/retrato.png')).convert('RGBA')
        s = alt / im.height
        im = im.resize((round(im.width * s), alt), Image.NEAREST)
        if esp: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        if fundo:  # planos de trás mais escuros
            px = np.asarray(im).astype(np.float32); px[..., :3] *= np.array([0.42, 0.36, 0.42])
            im = Image.fromarray(px.astype(np.uint8))
        camada(base, im, cx - im.width // 2, by - alt, VERMELHO_FUNDO if fundo else VERMELHO)
    base = base.crop((0, 0, W, H))
    os.makedirs(os.path.join(ROOT, 'assets/titulo'), exist_ok=True)
    base.save(os.path.join(ROOT, 'assets/titulo/herois.png'), optimize=True)
    print('ok', base.size)


if __name__ == '__main__':
    main()
