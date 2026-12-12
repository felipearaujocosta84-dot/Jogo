#!/usr/bin/env python3
"""Recorta as casas da imagem de referencia (assets/reference/casas_referencia.jpg),
tira o fundo verde, as arvores e os personagens, e gera:
  assets/buildings/<nome>.png   (RGBA, tamanho original)
  js/data/buildingArt.js        (as mesmas imagens embutidas em base64 + ponto da porta)
Uso: python3 tools/import_buildings.py
"""
import base64, io, json, os
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(HERE)
SRC = os.path.join(GAME, 'assets', 'reference', 'casas_referencia.jpg')

# nome: (caixa x0, y0, x1, y1 na imagem, x da porta na imagem, recortes extras [(x0,y0,x1,y1) a apagar])
CUTS = {
    'casa_palha_grande': ((0, 0, 147, 209), 93, []),                 # sem o anexo da direita (atras da arvore)
    'casa_palha':        ((3, 259, 157, 385), 104, []),
    'casa_ruina':        ((162, 259, 311, 385), 247, []),
    'casa_azul_grande':  ((6, 398, 214, 591), 63, []),
    'casa_azul':         ((6, 617, 154, 737), 112, []),
    'galpao':            ((156, 594, 314, 730), 239, [(156, 594, 268, 637), (296, 594, 314, 637)]),
}

def main():
    im = np.asarray(Image.open(SRC).convert('RGB')).astype(int)
    out = {}
    os.makedirs(os.path.join(GAME, 'assets', 'buildings'), exist_ok=True)
    for name, ((x0, y0, x1, y1), door, erase) in CUTS.items():
        c = im[y0:y1, x0:x1].copy()
        R, G, B = c[..., 0], c[..., 1], c[..., 2]
        # fundo verde (grama clara e sombras verdes) sai; o resto e a casa
        fg = ~((G > R + 6) & (G > B + 22))
        for (ex0, ey0, ex1, ey1) in erase:
            fg[max(0, ey0 - y0):max(0, ey1 - y0), max(0, ex0 - x0):max(0, ex1 - x0)] = False
        fg = ndimage.binary_opening(fg, iterations=1)
        lab, n = ndimage.label(fg)
        if n:
            sizes = ndimage.sum(fg, lab, range(1, n + 1))
            keep = [i + 1 for i, s in enumerate(sizes) if s >= max(60, sizes.max() * 0.02)]
            fg = np.isin(lab, keep)
        # fecha so os buraquinhos do JPEG (buracos grandes, como o telhado da ruina, ficam abertos)
        holes = ndimage.binary_fill_holes(fg) & ~fg
        hl, hn = ndimage.label(holes)
        if hn:
            hs = ndimage.sum(holes, hl, range(1, hn + 1))
            fg |= np.isin(hl, [i + 1 for i, s in enumerate(hs) if s < 25])
        # tira o halo esverdeado: pixels de borda com cor puxada para o verde (2 passadas)
        for _ in range(2):
            e = fg & ~ndimage.binary_erosion(fg)
            fg &= ~(e & (G > R - 12) & (G > B + 8))
        # borda: puxa a cor dos pixels de borda para longe do verde (sem halo)
        edge = fg & ~ndimage.binary_erosion(fg)
        rgb = c.copy()
        g_excess = np.clip(rgb[..., 1] - (rgb[..., 0] + rgb[..., 2]) / 2, 0, None)
        rgb[..., 1] = np.where(edge, rgb[..., 1] - g_excess * 0.8, rgb[..., 1])
        a = np.where(fg, 255, 0).astype(np.uint8)
        ys, xs = np.nonzero(fg)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        rgba = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), a])[by0:by1, bx0:bx1]
        img = Image.fromarray(rgba, 'RGBA')
        img.save(os.path.join(GAME, 'assets', 'buildings', name + '.png'))
        buf = io.BytesIO(); img.save(buf, 'PNG', optimize=True)
        out[name] = {'w': img.width, 'h': img.height, 'door': int(door - x0 - bx0),
                     'src': 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()}
        print(name, img.size, 'porta x', out[name]['door'])
    js = ('// Gerado por tools/import_buildings.py a partir de assets/reference/casas_referencia.jpg\n'
          '// Arte das casas (recortada da imagem enviada), embutida para funcionar em file:// e no APK.\n'
          'RPG.BUILDING_ART = ' + json.dumps(out, indent=0) + ';\n')
    open(os.path.join(GAME, 'js', 'data', 'buildingArt.js'), 'w').write(js)

if __name__ == '__main__':
    main()
