#!/usr/bin/env python3
"""Recorta os 5 chefes de assets/reference/chefes/ (fundo cinza liso, ou parede de tijolos na Morvanna)
e gera assets/bosses/<id>.png + js/data/bossArt.js (embutido em base64, funciona em file:// e no APK).
O GIF do Galhadeiro tem 24 quadros de caminhada: viram uma folha (grade 6x4) com todos os quadros.
A aparencia de cada chefe e mantida: so o fundo sai. Nas bordas, a cor do fundo e "desmisturada"
(o brilho roxo/azul que se mistura ao cinza vira transparencia, sem halo cinza).
Uso: python3 tools/import_bosses.py
"""
import base64, io, json, os
import numpy as np
from PIL import Image, ImageSequence
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(HERE)
SRC = os.path.join(GAME, 'assets', 'reference', 'chefes')
OUT = os.path.join(GAME, 'assets', 'bosses')

# id: arquivo, escala de saida, tolerancia de cor do fundo
CFG = {
    'ignarok': ('ignarok.jpg', 1.0, 26),
    'ceifador': ('ceifador.jpg', 0.62, 24),
    'colosso': ('colosso.jpg', 0.52, 30),
    'morvanna': ('morvanna.jpg', 0.78, 0),
    'galhadeiro': ('galhadeiro.gif', 0.46, 16),
}

def flat_bg(a, tol):
    """fundo liso: cor das bordas; inunda a partir da borda + buracos grandes da mesma cor."""
    rgb = a[..., :3].astype(np.float32)
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    bgc = np.median(edge, 0)
    dist = np.sqrt(((rgb - bgc) ** 2).sum(2))
    near = dist < tol
    lab, n = ndimage.label(near)
    ed = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(ed))
    if n:
        sizes = ndimage.sum(near, lab, range(1, n + 1))
        bg |= np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 60 and (i + 1) not in ed])
    return bg, dist, bgc

def unmix(a, bg, dist, bgc, tol, band=2.2):
    """alfa suave na borda: pixel que e mistura de cor+fundo vira cor pura com alfa parcial."""
    rgb = a[..., :3].astype(np.float32)
    alpha = np.where(bg, 0.0, 1.0)
    ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
    k = np.clip((dist - tol * 0.6) / (tol * band), 0, 1)
    alpha = np.where(ring, np.maximum(k, 0.0), alpha)
    al = np.maximum(alpha, 1e-3)[..., None]
    pure = np.clip((rgb - (1 - al) * bgc) / al, 0, 255)
    out = np.dstack([np.where(ring[..., None], pure, rgb), alpha * 255]).astype(np.uint8)
    out[alpha <= 0.02] = 0
    return out

def keep_main(out, min_frac=0.002):
    """tira manchas soltas pequenas (ex.: brilho/estrela do fundo), mantendo particulas proximas do corpo."""
    m = out[..., 3] > 30
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    if not n: return out
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    big = sizes.max()
    keep = [i + 1 for i, s in enumerate(sizes) if s >= max(6, big * min_frac)]
    out[~np.isin(lab, keep)] = 0
    return out

def bbox(out, pad=4):
    ys, xs = np.where(out[..., 3] > 10)
    return max(0, xs.min() - pad), max(0, ys.min() - pad), min(out.shape[1], xs.max() + pad + 1), min(out.shape[0], ys.max() + pad + 1)

def scale(img, k):
    if k == 1: return img
    w, h = img.size
    return img.convert('RGBa').resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS).convert('RGBA')

def morvanna(a):
    """parede de tijolos azulada atras: o fundo e azulado (B > R, G >= R); o contorno preto do desenho
    segura a inundacao. A faixa escura do topo tambem e fundo."""
    rgb = a[..., :3].astype(np.int32); R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = rgb.mean(2)
    H = a.shape[0]
    blu = (B - R >= 5) & (G >= R - 3) & (lum > 13)
    top = np.zeros_like(blu); top[:26] = True
    cand = blu | (top & (lum < 60) & (B >= R))
    lab, n = ndimage.label(cand)
    ed = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(ed))
    # chao/sombra abaixo do vestido
    rows = np.where((~bg).sum(1) > 0)[0]
    out = np.dstack([a[..., :3], np.where(bg, 0, 255)]).astype(np.uint8)
    # borda: o JPEG deixa um anel azulado claro colado ao contorno -> tira 1px se for azulado
    ring = ndimage.binary_dilation(bg) & ~bg & blu
    out[ring] = 0
    out = keep_main(out, 0.01)
    # brilho/estrela solta do fundo: componente separado e claro
    m = out[..., 3] > 30
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    sizes = ndimage.sum(m, lab, range(1, n + 1)); main = int(np.argmax(sizes)) + 1
    for i in range(1, n + 1):
        if i != main and out[lab == i][:, :3].mean() > 170: out[lab == i] = 0
    return out

def b64(img, pal=False):
    if pal: img = img.quantize(255, method=Image.Quantize.FASTOCTREE)
    bio = io.BytesIO(); img.save(bio, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(bio.getvalue()).decode()

def main():
    os.makedirs(OUT, exist_ok=True)
    art = {}
    for bid, (fn, k, tol) in CFG.items():
        path = os.path.join(SRC, fn)
        if fn.endswith('.gif'):
            frames = [np.array(f.convert('RGBA')) for f in ImageSequence.Iterator(Image.open(path))]
            cut = []
            for a in frames:
                bg, dist, bgc = flat_bg(a, tol)
                o = np.dstack([a[..., :3], np.where(bg, 0, 255)]).astype(np.uint8)  # pixel art: sem alfa parcial
                cut.append(keep_main(o, 0.003))
            boxes = [bbox(o) for o in cut]
            x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes); x1 = max(b[2] for b in boxes); y1 = max(b[3] for b in boxes)
            imgs = [scale(Image.fromarray(o[y0:y1, x0:x1]), k) for o in cut]
            fw, fh = imgs[0].size; cols = 6; rows = (len(imgs) + cols - 1) // cols
            sheet = Image.new('RGBA', (fw * cols, fh * rows))
            for i, im in enumerate(imgs): sheet.paste(im, ((i % cols) * fw, (i // cols) * fh))
            sheet.save(os.path.join(OUT, bid + '.png'))
            art[bid] = {'src': b64(sheet, True), 'w': fw, 'h': fh, 'frames': len(imgs), 'cols': cols}
        else:
            a = np.array(Image.open(path).convert('RGBA'))
            if bid == 'morvanna': o = morvanna(a)
            else:
                bg, dist, bgc = flat_bg(a, tol)
                o = keep_main(unmix(a, bg, dist, bgc, tol), 0.0015)
            x0, y0, x1, y1 = bbox(o)
            im = scale(Image.fromarray(o[y0:y1, x0:x1]), k)
            im.save(os.path.join(OUT, bid + '.png'))
            art[bid] = {'src': b64(im), 'w': im.size[0], 'h': im.size[1], 'frames': 1, 'cols': 1}
        print(bid, art[bid]['w'], art[bid]['h'], art[bid]['frames'], len(art[bid]['src']) // 1024, 'KB')
    with open(os.path.join(GAME, 'js', 'data', 'bossArt.js'), 'w') as f:
        f.write('// Gerado por tools/import_bosses.py a partir de assets/reference/chefes/. Nao editar a mao.\n')
        f.write('RPG.BOSS_ART = ' + json.dumps(art, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    main()
