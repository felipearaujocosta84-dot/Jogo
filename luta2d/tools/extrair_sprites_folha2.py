#!/usr/bin/env python3
"""Extrai os personagens novos da folha assets/source/sheet_d_rotulada_7.png
(Elfa da Floresta, Cavaleiro Sombrio e Guerreiro Lendário).

Cada quadro é recortado da sua coluna rotulada (IDLE, CAMINHADA, ...), o fundo é removido
(incluindo as linhas divisórias da folha) e os quadros de cada personagem vão para um atlas
próprio em assets/personagens/<id>/sprites.png. Os dados vão para js/data/sprites-data-2.js.

Uso: python3 tools/extrair_sprites_folha2.py [--preview]
Requer: pillow, numpy, scipy
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets/source/sheet_d_rotulada_7.png')
OUT = os.path.join(ROOT, 'assets/personagens')
PREVIEW = '--preview' in sys.argv

# Caixas por personagem: faixa vertical (y0, y1) e, por animação, a lista de faixas x de cada quadro.
# "pes" (opcional) = x na folha dos pés do personagem, para quadros em que o efeito domina o recorte.
CH = {
  'elfa': {
    'retrato': (4, 4, 122, 143), 'y': (50, 142),
    'quadros': {
      'apresentacao': [(155, 205)],
      'idle': [(210, 240), (244, 275), (278, 322)],
      'andar': [(325, 354), (355, 386), (387, 416), (419, 449)],
      'correr': [(452, 486), (487, 521), (522, 561)],
      'pulo': [(565, 602), (606, 646)],
      'defesa': [(650, 685), (691, 727)],
      'leve': [(735, 775), (775, 833)],
      'pesado': [(836, 945)],
      'combo': [(947, 981), (982, 1013), (1014, 1046), (1047, 1092)],
      'especial': [(1093, 1266)],
      'dano': [(1271, 1306), (1306, 1344)],
      'derrota': [(1347, 1382), (1382, 1434)],
      'vitoria': [(1437, 1480), (1480, 1520)],
    },
    'pes': {'pesado0': 870, 'leve1': 795, 'combo3': 1062},
  },
  'sombrio': {
    'retrato': (4, 712, 120, 838), 'y': (738, 832),
    'quadros': {
      'apresentacao': [(141, 206)],
      'idle': [(211, 244), (246, 281), (286, 320)],
      'andar': [(326, 359), (359, 391), (391, 419), (419, 449)],
      'correr': [(454, 506), (506, 551)],
      'pulo': [(564, 606), (606, 646)],
      'defesa': [(651, 686), (691, 727)],
      'leve': [(734, 827)],
      'pesado': [(835, 941)],
      'combo': [(949, 981), (981, 1010), (1010, 1082)],
      'especial': [(1090, 1180), (1180, 1266)],
      'apagar': {'apresentacao0': [(120, 730, 210, 755)]},  # rótulo com o nome
      'dano': [(1273, 1309), (1309, 1342)],
      'derrota': [(1349, 1386), (1386, 1434)],
      'vitoria': [(1439, 1527)],
    },
    'pes': {'leve0': 760, 'pesado0': 860, 'combo2': 1025},
  },
  'lendario': {
    'retrato': (4, 846, 112, 1008), 'y': (870, 1008),
    'quadros': {
      'apresentacao': [(139, 211)],
      'idle': [(216, 251), (254, 286), (287, 321)],
      'andar': [(329, 361), (361, 393), (393, 426)],
      'correr': [(427, 488), (489, 521), (521, 558)],
      'pulo': [(564, 613), (613, 648)],
      'defesa': [(651, 686), (691, 728)],
      'leve': [(734, 831)],
      'pesado': [(835, 943)],
      'combo': [(948, 1046), (1047, 1083)],
      'especial': [(1055, 1267)],
      # a esfera (combo1) fica dentro da faixa do especial: é apagada dele
      'apagar': {'apresentacao0': [(120, 860, 215, 886)], 'especial0': [(1040, 870, 1088, 906)], 'combo1': [(1040, 906, 1090, 1008)]},
      'dano': [(1274, 1309), (1309, 1343)],
      'derrota': [(1349, 1432)],
      'vitoria': [(1438, 1527)],
    },
    'pes': {'leve0': 755, 'pesado0': 865, 'combo0': 965},
    # quadro "combo1" é só a esfera de energia: vira projétil
  },
}

img = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
lum_total = img.max(2)
# fundo local estimado (mediana grosseira) para separar personagem de fundo
_peq = img[::6, ::6]
_bg = ndimage.median_filter(_peq, size=(9, 9, 1))
BG = np.repeat(np.repeat(_bg, 6, 0), 6, 1)[:img.shape[0], :img.shape[1]]


def linhas_divisorias(y0, y1):
    """Colunas x que são as linhas roxas verticais entre as células da folha."""
    faixa = lum_total[y0:y1]
    med = np.median(faixa, axis=0)
    base = ndimage.median_filter(med, size=15)
    cand = np.nonzero(med - base > 12)[0]
    # só colunas quase uniformes, perto das divisórias nominais da folha (o brilho de efeitos
    # dentro das células também gera picos e não pode ser apagado)
    uniforme = [(np.abs(faixa[:, x] - np.median(faixa[:, x])) < 10).mean() for x in cand]
    return [int(x) for x, u in zip(cand, uniforme)
            if u >= 0.5 and min(abs(x - n) for n in DIVISORIAS_NOMINAIS) <= 2]


DIVISORIAS_NOMINAIS = [326, 450, 564, 649, 732, 833, 945, 1091, 1267, 1347, 1436, 1528]


def cortar(cid, box, keep_frac=0.05, pes=None, divisorias=(), apagar=()):
    x0, y0, x1, y1 = box
    c = img[y0:y1, x0:x1].copy()
    for (ax0, ay0, ax1, ay1) in apagar:
        ix0, iy0, ix1, iy1 = max(ax0, x0), max(ay0, y0), min(ax1, x1), min(ay1, y1)
        if ix0 < ix1 and iy0 < iy1:
            c[iy0 - y0:iy1 - y0, ix0 - x0:ix1 - x0] = BG[iy0:iy1, ix0:ix1]
    lum = c.max(2)
    dif = np.sqrt(((c - BG[y0:y1, x0:x1]) ** 2).sum(2))
    corpo = (lum > 34) & (dif > 14)
    for dx in divisorias:
        if x0 <= dx < x1:
            corpo[:, max(0, dx - x0 - 1):dx - x0 + 2] = False
    corpo = ndimage.binary_opening(corpo, iterations=1)
    lab, n = ndimage.label(ndimage.binary_dilation(corpo, iterations=2))
    if n == 0:
        return None
    tam = ndimage.sum(corpo, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(tam) if s >= tam.max() * keep_frac])
    solido = ndimage.binary_fill_holes(ndimage.binary_closing(corpo & keep, iterations=2))
    perto = ndimage.binary_dilation(keep, iterations=2)
    brilho = np.clip((lum - 30) / 40, 0, 1) * perto * (dif > 10)
    a = np.maximum(solido.astype(np.float32), brilho)
    a[a < 0.1] = 0
    ys, xs = np.nonzero(a > 0)
    tx0, tx1, ty0, ty1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgba = np.dstack([c, a * 255]).astype(np.uint8)[ty0:ty1, tx0:tx1]
    s = solido[ty0:ty1, tx0:tx1]
    sy, sx = np.nonzero(s)
    contagem = np.bincount(sy, minlength=s.shape[0])
    ok = np.nonzero(contagem >= 3)[0]
    fundo = ok.max() if len(ok) else sy.max()
    topo = sy.min()
    ax = int(np.median(sx[sy >= topo + (fundo - topo) * 0.6]))
    if pes is not None:
        ax = int(pes - x0 - tx0)
    return Image.fromarray(rgba), ax, int(fundo) + 1, y0 + ty0


def main():
    meta = {}
    for cid, d in CH.items():
        os.makedirs(f'{OUT}/{cid}', exist_ok=True)
        rx0, ry0, rx1, ry1 = d['retrato']
        Image.fromarray(img[ry0:ry1, rx0:rx1].astype(np.uint8)).save(f'{OUT}/{cid}/retrato.png', optimize=True)
        y0, y1 = d['y']
        div = linhas_divisorias(y0, y1)
        quadros = []
        for anim, faixas in d['quadros'].items():
            if anim == 'apagar': continue
            for i, (x0, x1) in enumerate(faixas):
                fid = f'{anim}{i}'
                r = cortar(cid, (x0, y0, x1, y1), pes=d['pes'].get(fid), divisorias=div,
                          apagar=d['quadros'].get('apagar', {}).get(fid, ()))
                quadros.append({'id': fid, 'im': r[0], 'ax': r[1], 'ay': r[2], 'topo': r[3]})
        # chão comum da linha (pés do idle0): os quadros com efeitos abaixo dos pés (rastros,
        # meias-luas) usam a mesma linha de chão, como na folha; os de pulo e de queda mantêm a própria base
        idle = next(f for f in quadros if f['id'] == 'idle0')
        chao = idle['topo'] + idle['ay']
        for f in quadros:
            if not f['id'].startswith(('pulo', 'derrota')):
                f['ay'] = int(chao - f['topo'])
        W = 1024; x = y = alt = 0; pos = []
        for f in quadros:
            w, h = f['im'].size
            if x + w + 2 > W: x = 0; y += alt + 2; alt = 0
            pos.append((x, y)); x += w + 2; alt = max(alt, h)
        atlas = Image.new('RGBA', (W, y + alt))
        fm = {}
        for f, (px, py) in zip(quadros, pos):
            atlas.paste(f['im'], (px, py))
            w, h = f['im'].size
            fm[f['id']] = [px, py, w, h, f['ax'], f['ay']]
        atlas.save(f'{OUT}/{cid}/sprites.png', optimize=True)
        meta[cid] = {'frames': fm}
        if PREVIEW:
            cs = Image.new('RGB', (1500, 130 * 2), (40, 40, 60)); dr = ImageDraw.Draw(cs)
            xx, linha = 5, 0
            for f in quadros:
                w, h = f['im'].size
                if xx + w > 1495: xx = 5; linha += 1
                fundo = Image.new('RGBA', (w, h), (40, 40, 60, 255)); fundo.alpha_composite(f['im'])
                cs.paste(fundo.convert('RGB'), (xx, linha * 130 + 14))
                dr.line([(xx + f['ax'], linha * 130 + 14 + f['ay']), (xx + f['ax'], linha * 130 + 20 + f['ay'])], fill=(0, 255, 0))
                dr.text((xx, linha * 130 + 2), f['id'], fill=(255, 255, 0))
                xx += w + 8
            cs.save(f'{OUT}/{cid}/_conferencia.png')
    with open(os.path.join(ROOT, 'js/data/sprites-data-2.js'), 'w') as fh:
        fh.write('// Gerado por tools/extrair_sprites_folha2.py - nao editar a mao.\n')
        fh.write('// frames: id -> [x, y, largura, altura, ancoraX (pes), ancoraY (chao)]\n')
        fh.write('Object.assign(window.SPRITE_DATA, ' + json.dumps(meta, separators=(',', ':')) + ');\n')
    print('ok:', ', '.join(f'{k} ({len(v["frames"])} quadros)' for k, v in meta.items()))


if __name__ == '__main__':
    main()
