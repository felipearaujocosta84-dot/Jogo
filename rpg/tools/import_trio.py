#!/usr/bin/env python3
"""Recorta as 3 personagens jogaveis novas de assets/reference/trio_referencia.jpg (fundo preto)
e prepara a entrada do gerador de animacoes (tools/animate_sprites.py):
    <saida>/<id>_idle_0.png   quadro de frente na escala de pixel do jogo (~84px de altura)
    assets/portraits/<id>.png retrato (busto) em alta, para dialogos e tela de selecao
Uso (a partir de rpg/):
    python3 tools/import_trio.py /tmp/frames
    ONLY=marina,brasa,valeria python3 tools/animate_sprites.py /tmp/frames
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'reference', 'trio_referencia.jpg')
# id: faixa de colunas na imagem, altura final em pixels de arte, recorte do retrato (fracao da altura)
TRIO = {
    'marina': ((140, 292), 84, 0.42),
    'brasa': ((272, 462), 85, 0.46),
    'valeria': ((466, 640), 92, 0.40),
}


def mask_of(a):
    dark = a[..., :3].max(2) < 30
    lab, n = ndimage.label(dark)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return ~np.isin(lab, list(edge))


def main(out):
    os.makedirs(out, exist_ok=True)
    a = np.array(Image.open(SRC).convert('RGB'))
    fg = mask_of(a)
    lab, n = ndimage.label(fg, structure=np.ones((3, 3)))
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    for cid, ((x0, x1), H, ph) in TRIO.items():
        # o maior componente cujo centro cai na faixa
        best = None
        for i in range(1, n + 1):
            if sizes[i - 1] < 2000: continue
            ys, xs = np.where(lab == i)
            if x0 <= xs.mean() <= x1 and (best is None or sizes[i - 1] > sizes[best - 1]): best = i
        m = lab == best
        ys, xs = np.where(m)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        rgba = np.dstack([a, np.where(m, 255, 0)]).astype(np.uint8)[by0:by1, bx0:bx1]
        im = Image.fromarray(rgba)
        # reduz para a escala de pixel do jogo (alfa pre-multiplicado, depois alfa binario)
        k = H / im.height
        sm = im.convert('RGBa').resize((max(1, round(im.width * k)), H), Image.LANCZOS).convert('RGBA')
        arr = np.array(sm); al = arr[..., 3]
        arr[..., 3] = np.where(al > 110, 255, 0)
        # recupera um pouco de contraste perdido na reducao
        rgb = arr[..., :3].astype(np.float32); rgb = np.clip((rgb - 128) * 1.08 + 128, 0, 255)
        arr[..., :3] = rgb.astype(np.uint8); arr[arr[..., 3] == 0] = 0
        Image.fromarray(arr).save(os.path.join(out, f'{cid}_idle_0.png'))
        # retrato: busto da imagem original na proporcao dos outros retratos (176x206), sobre o mesmo
        # fundo escuro arredondado
        bw = im.width; bh = round(bw * 206 / 176)
        bust = Image.new('RGBA', (bw, bh)); bust.alpha_composite(im.crop((0, 0, bw, min(bh, im.height))))
        bust = bust.resize((176, 206), Image.LANCZOS)
        card = Image.new('RGBA', (176, 206), (0, 0, 0, 0))
        bg = Image.new('RGBA', (176, 206), (33, 35, 43, 255)); m = Image.new('L', (176, 206), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, 175, 205), 14, fill=255); card.paste(bg, (0, 0), m)
        card.alpha_composite(bust); card.save(os.path.join(ROOT, 'assets', 'portraits', f'{cid}.png'), optimize=True)
        canvas = card
        print(cid, 'quadro', sm.size, 'retrato', canvas.size)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/frames')
