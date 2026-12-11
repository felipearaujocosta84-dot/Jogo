#!/usr/bin/env python3
"""Importa uma personagem a partir de uma folha de sprites pronta (pixel art).

Usado para a Lumi (assets/reference/lumi_referencia.png). Diferente dos 8
personagens originais (que sao animados por rig em tools/animate_sprites.py),
aqui os quadros vem desenhados da folha e sao usados 1:1 - sem esticar nem
redimensionar. O script:
  1. separa o fundo degrade da folha (componentes grandes, lisos e sem cor);
  2. recorta cada secao em quadros (por colunas, ou por componentes quando ha
     efeitos magicos sobrepostos) e remove rotulos/efeitos azuis;
  3. a folha ja olha para a direita (convencao do jogo: vista lateral olha
     para a DIREITA; a esquerda usa flipX) - so espelha os quadros que nao;
  4. ancora cada quadro pelos pes (linha de base da secao) e pelo centro da
     cabeca, para nao "tremer" entre quadros;
  5. empacota em assets/sprites/<id>.png, grava os quadros em atlas.json
     (frames[<id>]) e a tabela de animacoes propria em charAnims[<id>];
  6. salva o efeito da lua crescente (assets/sprites/<id>_moon.png) e o retrato.
Depois roda animate_sprites.embed() para atualizar js/data/spriteData.js.

Uso: python3 tools/import_sheet.py [--preview pasta]
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animate_sprites import pack, embed, CW, CH  # noqa: E402

CID = 'lumi'
SHEET = os.path.join(ROOT, 'assets/reference/lumi_referencia.png')
# secao: (x0, y0, x1, y1, quadros)  - coordenadas na folha original
SECT = {
    'idle': (247, 50, 652, 210, 4), 'walk': (674, 50, 1142, 210, 5), 'run': (1145, 50, 1518, 210, 4),
    'jump': (14, 284, 362, 445, 4), 'attack': (414, 276, 778, 440, 4), 'special': (778, 284, 1218, 445, 2),
    'defend': (1221, 284, 1536, 440, 3),
    'dodge': (14, 495, 455, 630, 4), 'hurt': (462, 478, 928, 630, 4), 'fall': (938, 495, 1505, 630, 5),
    'interact': (20, 660, 456, 815, 4), 'expr': (475, 668, 1150, 815, 7), 'emote': (1150, 668, 1520, 815, 4),
    'item': (20, 850, 478, 1010, 5), 'skill': (478, 850, 1082, 1024, 5), 'death': (1078, 850, 1515, 1010, 4),
}
FX_SECT = ('special', 'defend', 'skill')       # secoes com efeito magico sobreposto
LABELS = [(14, 280, 104, 322)]                  # rotulos colados nos quadros (x0,y0,x1,y1)
PORTRAIT = (23, 50, 184, 323)
# a folha olha para a DIREITA (rabinho a esquerda); so o chute voador (attack_3) foi desenhado
# virado para a esquerda e e espelhado para combinar com os outros golpes
MIRROR = {'attack_3'}
LYING = ('fall', 'death', 'dodge')              # centro pela caixa toda (nao pela cabeca)

# animacoes do jogo -> quadros da folha. 'name' = quadro como desenhado, 'name~' = espelhado.
# f = frente (baixo), s = lado (olhando a direita), b = costas.
ANIMS = {
    'idle':     {'rate': 2.5, 'loop': True, 'f': ['idle_0', 'idle_2'], 's': ['idle_1'], 'b': ['idle_3']},
    'walk':     {'rate': 9, 'loop': True, 's': ['walk_0', 'walk_1', 'walk_2', 'walk_3', 'walk_4']},
    'run':      {'rate': 12, 'loop': True, 's': ['run_0', 'run_1', 'run_2', 'run_3']},
    'attack1':  {'rate': 12, 'loop': False, 's': ['attack_0', 'attack_1']},
    'attack2':  {'rate': 12, 'loop': False, 's': ['attack_1', 'attack_2']},
    'attack3':  {'rate': 11, 'loop': False, 's': ['attack_0', 'attack_2', 'attack_3~']},
    'special':  {'rate': 8, 'loop': False, 'f': ['special_0', 'skill_0', 'skill_1', 'special_1']},
    'defend':   {'rate': 3, 'loop': True, 'f': ['defend_0', 'defend_1'], 's': ['defend_0', 'defend_1']},
    'dodge':    {'rate': 15, 'loop': False, 's': ['dodge_0', 'dodge_1', 'dodge_2', 'dodge_3']},
    'hurt':     {'rate': 15, 'loop': False, 'f': ['hurt_0', 'hurt_1', 'hurt_2', 'hurt_3']},
    'fall':     {'rate': 6, 'loop': False, 'f': ['death_0', 'death_1', 'death_2', 'death_3']},
    'knock':    {'rate': 7, 'loop': False, 'f': ['fall_0', 'fall_1', 'fall_2', 'fall_3', 'fall_4']},
    'jump':     {'rate': 9, 'loop': False, 's': ['jump_0', 'jump_1', 'jump_2', 'jump_3']},
    'interact': {'rate': 9, 'loop': False, 's': ['interact_0', 'interact_1', 'interact_2', 'interact_3']},
    'item':     {'rate': 8, 'loop': False, 'f': ['item_0', 'item_1', 'item_2', 'item_3', 'item_4']},
    'emote':    {'rate': 4, 'loop': False, 'f': ['emote_0', 'emote_1', 'emote_2', 'emote_3']},
    'expr':     {'rate': 2, 'loop': False, 'f': ['expr_0', 'expr_1', 'expr_2', 'expr_3', 'expr_4', 'expr_5', 'expr_6']},
}


def segment(im):
    a = np.asarray(im).astype(np.int16)
    bl = np.asarray(im.filter(ImageFilter.BoxBlur(3))).astype(np.int16)
    lum = a.mean(2)
    smooth = np.abs(a - bl).max(2) < 7
    cand = (a.max(2) - a.min(2) <= 30) & (lum > 95) & (lum < 205) & smooth
    lab, n = nd.label(cand)
    sizes = nd.sum(cand, lab, range(1, n + 1))
    fg = ~np.isin(lab, 1 + np.where(sizes > 3000)[0])
    fg = nd.binary_opening(fg, iterations=1)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # nevoa azulada (brilho misturado ao fundo) ligada ao fundo
    haze = fg & (b >= r + 4) & (b >= g) & (lum < 228) & ((b - r) < 60)
    hl, _ = nd.label(haze)
    touch = np.unique(hl[nd.binary_dilation(~fg, iterations=1) & haze]); touch = touch[touch > 0]
    fg &= ~np.isin(hl, touch)
    fg &= ~((r > 170) & (g < 110))   # marcas vermelhas de emote (raiva) soltas
    for x0, y0, x1, y1 in LABELS: fg[y0:y1, x0:x1] = False
    blue = (b - r >= 15) & (lum > 150)
    return a, fg, blue, lum


def crop(a, mask, x0, y0):
    ys, xs = np.where(mask)
    bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgb = a[y0 + by0:y0 + by1, x0 + bx0:x0 + bx1].astype(np.uint8)
    al = (mask[by0:by1, bx0:bx1] * 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, al]), 'RGBA'), (int(x0 + bx0), int(y0 + by0))


def cut(a, fg, blue, lum):
    frames, moon = {}, None
    for name, (x0, y0, x1, y1, n) in SECT.items():
        full = fg[y0:y1, x0:x1]
        if name not in FX_SECT:
            col = full.sum(0).astype(float); W = x1 - x0; cuts = [0]
            for k in range(1, n):
                c = W * k / n; lo, hi = int(c - W / n * 0.35), int(c + W / n * 0.35)
                cuts.append(lo + int(np.argmin(col[lo:hi] + np.abs(np.arange(lo, hi) - c) * 0.02)))
            cuts.append(W)
            for k in range(n):
                sub = np.zeros_like(full); sub[:, cuts[k]:cuts[k + 1]] = full[:, cuts[k]:cuts[k + 1]]
                l3, n3 = nd.label(nd.binary_dilation(sub, iterations=2))
                sz = nd.sum(sub, l3, range(1, n3 + 1))
                cm = np.isin(l3, 1 + np.where(sz > max(60, sz.max() * 0.03))[0]) & sub
                frames[f'{name}_{k}'] = crop(a, cm, x0, y0)
            continue
        # secao com efeitos: tira o azul (e o nucleo branco colado nele) e separa por componentes
        bl = blue[y0:y1, x0:x1]
        m = full & ~bl
        if name != 'defend': m &= ~(nd.binary_dilation(bl, iterations=3) & (lum[y0:y1, x0:x1] > 225))
        l2, _ = nd.label(nd.binary_opening(m, iterations=1), structure=np.ones((3, 3)))
        sizes = nd.sum(m, l2, range(1, l2.max() + 1))
        order = np.argsort(-sizes)[:n]
        comps = sorted([(np.where(l2 == i + 1)[1].min(), i + 1) for i in order])
        for k, (_, ci) in enumerate(comps):
            cm = nd.binary_dilation(l2 == ci, iterations=1) & m
            grow = nd.binary_dilation(cm, iterations=3)
            for e in np.unique(l2[grow & (l2 > 0) & (l2 != ci)]):
                if sizes[e - 1] < 400: cm |= (l2 == e)
            frames[f'{name}_{k}'] = crop(a, cm, x0, y0)
            if (name, k) == ('special', 1):   # a lua crescente vira o projetil do especial
                fxm = nd.binary_opening(full & ~cm, iterations=1)
                ll, _ = nd.label(fxm); s = nd.sum(fxm, ll, range(1, ll.max() + 1))
                moon = crop(a, ll == (np.argmax(s) + 1), x0, y0)[0]
    return frames, moon


def anchor(name, img, base):
    """posicao (x, y) do canto do quadro dentro da celula CWxCH."""
    al = np.asarray(img)[..., 3] > 0
    if name.split('_')[0] in LYING:
        cx = img.width / 2
    else:   # centro da cabeca (40% de cima) - estavel entre quadros
        top = al[:max(4, int(img.height * 0.4))]
        cx = float(np.median(np.where(top)[1]))
    return int(round(CW / 2 - cx)), int(CH - 3 - base)


def main(preview=None):
    im = Image.open(SHEET).convert('RGB')
    a, fg, blue, lum = segment(im)
    raw, moon = cut(a, fg, blue, lum)
    # linha de chao por secao (base mais baixa dos quadros) -> preserva pulos/quiques da folha
    ground = {}
    for nm, (img, (x, y)) in raw.items():
        sec = nm.rsplit('_', 1)[0]; ground[sec] = max(ground.get(sec, 0), y + img.height)
    cells, meta_src = {}, {}
    used = {f for A in ANIMS.values() for d in ('f', 's', 'b') for f in A.get(d, [])}
    for key in sorted(used):
        nm = key.rstrip('~'); img, (x, y) = raw[nm]
        if key.endswith('~'): img = img.transpose(Image.FLIP_LEFT_RIGHT)
        base = ground[nm.rsplit('_', 1)[0]] - y        # pes na linha de chao da secao
        px, py = anchor(nm, img, base)
        cell = Image.new('RGBA', (CW, CH)); cell.alpha_composite(img, (max(0, px), max(0, py)))
        assert px >= 0 and py >= 0 and px + img.width <= CW, (key, px, py, img.size)
        fid = nm.replace('_', '') + ('m' if key.endswith('~') else '')
        cells[fid] = cell; meta_src[key] = fid
    atlas, meta = pack(list(cells.items()))
    # a folha tem ruido de compressao: paleta de 256 cores (sem pontilhado) deixa o PNG ~5x menor
    small = lambda im: im.quantize(256, method=Image.FASTOCTREE, dither=Image.NONE)
    small(atlas).save(os.path.join(ROOT, f'assets/sprites/{CID}.png'), optimize=True)
    table = {}
    for an, A in ANIMS.items():
        table[an] = {'rate': A['rate'], 'loop': A['loop']}
        for d in ('f', 's', 'b'):
            if d in A: table[an][d] = [meta_src[k] for k in A[d]]
    if moon is not None: small(moon.transpose(Image.FLIP_LEFT_RIGHT)).save(os.path.join(ROOT, f'assets/sprites/{CID}_moon.png'), optimize=True)
    # retrato: cabeca e ombros do retrato grande da folha, com o fundo da propria folha (sem esticar)
    # recorte na proporcao do cartao (176x206) centrado na cabeca; escala uniforme
    x0, y0, x1, y1 = PORTRAIT
    pm = fg[y0:y1, x0:x1]; ys, xs = np.where(pm)
    top = ys.min(); head = xs[ys < top + 60]; cx = x0 + int(np.median(head))
    pw = 124; ph = int(round(pw * 206 / 176)); py0 = y0 + max(0, top - 6)
    por = im.crop((cx - pw // 2, py0, cx - pw // 2 + pw, py0 + ph)).resize((176, 206), Image.LANCZOS)
    por.save(os.path.join(ROOT, f'assets/portraits/{CID}.png'), optimize=True)
    ap = os.path.join(ROOT, 'assets/sprites/atlas.json')
    layout = json.load(open(ap))
    layout['frames'][CID] = meta
    layout.setdefault('charAnims', {})[CID] = table
    if moon is not None: layout.setdefault('fx', {})[f'{CID}_moon'] = f'assets/sprites/{CID}_moon.png'
    json.dump(layout, open(ap, 'w'))
    embed(layout)
    print(CID, atlas.size, len(meta), 'quadros')
    if preview:
        os.makedirs(preview, exist_ok=True)
        bg = (92, 150, 82, 255)
        names = [(an, d, f) for an in table for d in ('f', 's', 'b') if d in table[an] for f in table[an][d]]
        cols = 12; cw, chh = CW // 2 * 2 // 2, CH // 2
        sheet = Image.new('RGBA', (cols * CW // 2, ((len(names) + cols - 1) // cols) * (CH // 2 + 12)), bg)
        dr = ImageDraw.Draw(sheet)
        for i, (an, d, f) in enumerate(names):
            c = cells[f].resize((CW // 2, CH // 2), Image.NEAREST)
            x, y = (i % cols) * CW // 2, (i // cols) * (CH // 2 + 12)
            sheet.alpha_composite(c, (x, y + 12)); dr.text((x + 2, y), f'{an}_{d}', fill=(0, 0, 0, 255))
            dr.line((x, y + 12 + CH // 2 - 2, x + CW // 2, y + 12 + CH // 2 - 2), fill=(40, 80, 40, 255))
        sheet.save(os.path.join(preview, f'{CID}_sheet.png'))
        for an in table:
            for d in ('f', 's', 'b'):
                if d not in table[an]: continue
                ims = []
                for f in table[an][d]:
                    c = Image.new('RGBA', (CW, CH), bg); c.alpha_composite(cells[f]); ims.append(c.convert('RGB'))
                ims[0].save(f'{preview}/{CID}_{an}_{d}.gif', save_all=True, append_images=ims[1:],
                            duration=int(1000 / table[an]['rate']), loop=0)


if __name__ == '__main__':
    args = sys.argv[1:]
    prev = args[args.index('--preview') + 1] if '--preview' in args else None
    main(prev)
