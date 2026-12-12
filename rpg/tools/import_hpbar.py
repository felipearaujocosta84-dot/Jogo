#!/usr/bin/env python3
"""Barra de vida (coracao + moldura de pedra) a partir de assets/reference/barra_vida.jpg.
Gera js/data/uiArt.js com: barra cheia, barra vazia (moldura quebrada) e os 4 coracoes
(cheio, rachado, partido, apagado), todos do mesmo tamanho e alinhados.
Uso: python3 tools/import_hpbar.py
"""
import base64, io, json, os
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(HERE)
SRC = os.path.join(GAME, 'assets', 'reference', 'barra_vida.jpg')
ROWS = [(6, 75), (87, 155), (169, 237), (259, 340), (356, 437)]   # as 5 barras da imagem (y0, y1)
X0, X1, HALF = 4, 374, 44

def b64(img):
    buf = io.BytesIO(); img.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()

def cut(im, y0, y1):
    # centro do canal da barra (parte vermelha/preta entre x 110 e 330)
    band = im[y0:y1 + 1, 110:330]
    inner = (band[..., 0] > 150) & (band[..., 1] < 90) | (band.sum(2) < 120)
    ys = np.nonzero(inner.any(1))[0]
    c = y0 + int(round((ys.min() + ys.max()) / 2))
    crop = im[c - HALF:c + HALF, X0:X1].copy()
    white = crop.min(2) > 215                       # fundo branco
    lab, n = ndimage.label(white)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    bg = ndimage.binary_dilation(bg, iterations=1) & (crop.min(2) > 185)   # tira o halo claro do JPEG
    a = np.where(bg, 0, 255).astype(np.uint8)
    return np.dstack([crop.astype(np.uint8), a])

def main():
    im = np.asarray(Image.open(SRC).convert('RGB')).astype(int)
    im = np.pad(im, ((50, 50), (0, 0), (0, 0)), constant_values=255)   # margem branca em cima/embaixo
    rows = [cut(im, a + 50, b + 50) for a, b in ROWS]
    full, empty = rows[0], rows[3]
    hx0, hx1 = 6, 76                                 # regiao do coracao
    out = {'w': X1 - X0, 'h': HALF * 2, 'heartX': hx0, 'heartW': hx1 - hx0, 'barX0': 74, 'barX1': 352,
           'full': b64(Image.fromarray(full, 'RGBA')), 'empty': b64(Image.fromarray(empty, 'RGBA')),
           'hearts': [b64(Image.fromarray(r[:, hx0:hx1], 'RGBA')) for r in rows[:4]]}
    js = ('// Gerado por tools/import_hpbar.py a partir de assets/reference/barra_vida.jpg\n'
          'RPG.UI_ART = RPG.UI_ART || {};\nRPG.UI_ART.hpbar = ' + json.dumps(out) + ';\n')
    open(os.path.join(GAME, 'js', 'data', 'uiArt.js'), 'w').write(js)
    prev = Image.new('RGBA', (out['w'], out['h'] * 5), (90, 140, 80, 255))
    for i, r in enumerate(rows): prev.alpha_composite(Image.fromarray(r, 'RGBA'), (0, i * out['h']))
    prev.save('/tmp/claude-0/s/330408575458/scratchpad/ui/hp_prev.png')

if __name__ == '__main__':
    main()
