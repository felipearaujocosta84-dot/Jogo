#!/usr/bin/env python3
"""Separa os quadros das folhas de poses (tools/source/*.png) e gera, por personagem:
  assets/characters/<id>/sprites.png   atlas com os quadros (fundo transparente, já na escala do jogo x1.25)
  assets/characters/<id>/effects.png   atlas com os efeitos especiais da folha (se houver)
  assets/characters/<id>/portrait.png  retrato quadrado (HUD / seleção)
  assets/characters/<id>/art.png       ilustração para telas de seleção/VS
  js/sprites-data.js                   posição de cada quadro no atlas, âncora dos pés e ponta do golpe
Configuração dos recortes: tools/sprites_config.json.  Requer: pillow, numpy, scipy."""
import json, os, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, 'tools/sprites_config.json')))
STORE = 1.25          # resolução guardada em relação ao tamanho desenhado na arena
sheets = {}

def sheet(name, mode):
    mode, _, tol = mode.partition(':')    # 'white:14' = fundo claro com tolerância 14 (roupa branca perto da cor do fundo)
    tol = int(tol or 26)
    if name not in sheets:
        a = np.array(Image.open(os.path.join(ROOT, 'tools/source', name)).convert('RGBA'))
        if mode == 'black':   # fundo preto: silhueta = pixels não-pretos fechados + buracos preenchidos
            mx = a[..., :3].max(2)
            m = ndimage.binary_closing(mx > 14, structure=np.ones((3, 3)), iterations=4)
            holes = ndimage.binary_fill_holes(m) & ~m          # só fecha buracos pequenos (roupa preta);
            lab, n = ndimage.label(holes)                      # vãos grandes (dentro de arcos de energia) ficam vazios
            if n:
                sz = ndimage.sum(holes, lab, range(1, n + 1))
                m |= np.isin(lab, 1 + np.where(sz < 2500)[0])
            m = ndimage.binary_opening(m, iterations=1)
            alpha = np.where(m, 255, 0).astype(np.uint8)
            # brilho dos efeitos (verde/laranja) mantém transparência proporcional
            a[..., 3] = alpha
        if mode == 'white':   # fundo branco: remove o branco ligado à borda + vãos brancos fechados (entre braço e corpo)
            rgb = a[..., :3].astype(int)
            bgc = np.median(rgb[2:30, 2:30].reshape(-1, 3), 0)
            d = np.abs(rgb - bgc).max(2)
            near = d <= tol
            lab, n = ndimage.label(near)
            border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            bg = np.isin(lab, list(border))
            # vãos fechados de fundo: grandes e quase brancos puros (luvas/tênis têm sombreado e contorno)
            sz = ndimage.sum(near, lab, range(1, n + 1))
            strict = d <= 8
            frac = ndimage.mean(strict, lab, range(1, n + 1))
            enclosed = [i + 1 for i in range(n) if (i + 1) not in border and sz[i] > 900 and frac[i] > 0.93]
            bg |= np.isin(lab, enclosed)
            # halo claro de 1 px junto ao fundo
            edge = ndimage.binary_dilation(bg) & ~bg & (d < 70)
            bg |= edge
            a[..., 3] = np.where(bg, 0, 255).astype(np.uint8)
        sheets[name] = a
    return sheets[name]

def crop(a, r, clear=None, keep=0.12, red=None, grow=2):
    x0, y0, x1, y1 = r
    c = a[y0:y1, x0:x1].copy()
    for rx0, ry0, rx1, ry1 in (red or []):   # remove traços vermelhos do letreiro sobre o cabelo
        z = c[ry0 - y0:ry1 - y0, rx0 - x0:rx1 - x0]
        R, G = z[..., 0].astype(int), z[..., 1].astype(int)
        z[(R > 90) & (R > G * 1.8), 3] = 0
    if clear:
        for cx0, cy0, cx1, cy1 in ([clear] if isinstance(clear[0], int) else clear):
            c[max(0, cy0 - y0):max(0, cy1 - y0), max(0, cx0 - x0):max(0, cx1 - x0), 3] = 0
    m = c[..., 3] > 24
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=grow) if grow else m)
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        ok = np.isin(lab, 1 + np.where(sz >= sz.max() * keep)[0])
        c[~ok, 3] = 0
    ys, xs = np.where(c[..., 3] > 24)
    return c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def save_png(im, path):
    # paleta de 256 cores com alfa (~4x menor, sem diferença visível na arte) — transparência preservada
    im = im.convert('RGBA')
    im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True)

def resize(c, k):
    im = Image.fromarray(c)
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    # pré-multiplica alfa para não criar halo ao redimensionar
    return im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')

def pack(images, maxw=2048, pad=2):
    x = y = rowh = 0; pos = {}
    for k, im in sorted(images.items(), key=lambda kv: -kv[1].height):
        if x + im.width + pad > maxw: x = 0; y += rowh + pad; rowh = 0
        pos[k] = (x, y); x += im.width + pad; rowh = max(rowh, im.height)
    W = maxw if y else max(1, x); H = y + rowh
    at = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for k, im in images.items(): at.paste(im, pos[k])
    return at, pos

out = {}
for cid, c in CFG.items():
    a = sheet(c['sheet'], c['mode'])
    d = os.path.join(ROOT, 'assets/characters', cid); os.makedirs(d, exist_ok=True)
    raw = {k: crop(a, r) for k, r in c['frames'].items()}
    for ex in c.get('extraSheets', []):   # folhas adicionais do mesmo personagem (mesma escala de desenho)
        a2 = sheet(ex['sheet'], ex['mode'])
        rs = ex.get('rescale', 1)   # folha desenhada em outro tamanho: iguala à escala da folha principal
        kp = ex.get('keep', 0.12)   # fração mínima de um pedaço para ficar (sobe para descartar pés/mãos de poses vizinhas)
        cl = ex.get('clear', {})   # áreas a apagar por quadro (pedaços de poses vizinhas grudados)
        solo = ex.get('solo', [])   # só a maior peça contínua (sem juntar pedaços próximos)
        def cr(k, r): return crop(a2, r, cl.get(k), keep=0.5 if k in solo else kp, grow=0 if k in solo else 2)
        raw.update({k: cr(k, r) if rs == 1 else np.array(resize(cr(k, r), rs)) for k, r in ex['frames'].items()})
        for k in ex.get('flip', []):    # poses desenhadas olhando para a esquerda: espelha para olhar à direita
            raw[k] = raw[k][:, ::-1].copy()
    idle_key = 'idle' if 'idle' in raw else 'idle0' if 'idle0' in raw else sorted(raw)[0]
    if cid == 'ragnar': idle_key = 'f1'
    if cid == 'vex': idle_key = 'f30'
    if cid == 'akuma': idle_key = 'a1'
    if cid == 'golem': idle_key = 'g1'
    if 'idleKey' in c: idle_key = c['idleKey']
    k = c['height'] * STORE / raw[idle_key].shape[0]    # escala única para todos os quadros do personagem
    frames, imgs = {}, {}
    for name, fr in raw.items():
        im = resize(fr, k); A = np.array(im)[..., 3] > 40
        h, w = A.shape
        # âncora: centro do tronco (faixa 15%..55% da altura), base = pés
        band = A[int(h * 0.15):int(h * 0.55)]
        xs = np.where(band.any(0))[0]
        cols = band.sum(0); ax = float((cols * np.arange(w)).sum() / max(1, cols.sum())) if xs.size else w / 2
        # ponta do golpe: pixel mais à frente (direita) na metade de cima/baixo onde estiver
        colsAny = np.where(A.any(0))[0]; fx = int(colsAny.max()); ys = np.where(A[:, fx - 2:fx + 1].any(1))[0]
        tip = [fx - ax, float(ys.mean()) - h]
        imgs[name] = im
        frames[name] = {'w': w, 'h': h, 'ax': round(ax, 1), 'tip': [round(tip[0], 1), round(tip[1], 1)]}
    at, pos = pack(imgs)
    save_png(at, os.path.join(d, 'sprites.png'))
    for n, (x, y) in pos.items(): frames[n]['x'], frames[n]['y'] = x, y
    info = {'store': STORE, 'height': c['height'], 'frames': frames, 'effects': {}}
    if c.get('effects'):
        eimgs = {}
        for n, r in c['effects'].items():
            if n in c.get('glow', []):   # energia sobre fundo preto: alfa pelo brilho (sem caixa escura atrás)
                g = np.array(Image.open(os.path.join(ROOT, 'tools/source', c['sheet'])).convert('RGB'))[r[1]:r[3], r[0]:r[2]].astype(float)
                al = np.clip((g.max(2) - 10) * 1.8, 0, 255)
                al[(g.max(2) - g.min(2) < 28) & (g.max(2) < 200)] = 0       # linha cinza do chão da folha
                lab, nl = ndimage.label(ndimage.binary_dilation(al > 24, iterations=3))
                if nl > 1:                                                  # descarta pedaços de outras poses
                    sz = ndimage.sum(al > 24, lab, range(1, nl + 1))
                    al[~np.isin(lab, 1 + np.where(sz >= sz.max() * 0.08)[0])] = 0
                rgb = np.clip(g * 255 / np.maximum(al, 1)[..., None], 0, 255)
                e = np.dstack([rgb, al]).astype(np.uint8)
                ys, xs = np.where(al > 24); e = e[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
                eimgs[n] = resize(e, k)
            elif c.get('effectsYellow'):   # só os traços amarelos/laranja (sem pedaços do corpo vizinhos)
                e = a[r[1]:r[3], r[0]:r[2]].copy(); R, G, B = (e[..., i].astype(int) for i in range(3))
                e[~((R > 170) & (G > 90) & (B < 130) & (R - B > 90)), 3] = 0
                ys, xs = np.where(e[..., 3] > 0); e = e[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
                eimgs[n] = resize(e, k)
            else:
                eimgs[n] = resize(crop(a, r, keep=0.02), k)
    # efeitos da folha de movimentos (tools/moves_config.json): guardados em 2x do tamanho da folha e ampliados no
    # desenho ('u'), para o atlas continuar leve na memória do Android
    MC = json.load(open(os.path.join(ROOT, 'tools/moves_config.json')))
    up, cats = {}, {}
    if cid in MC['chars']:
        if not c.get('effects'): eimgs = {}
        ms = np.array(Image.open(os.path.join(ROOT, 'tools/source', MC['sheet'])).convert('RGBA'))
        ch = MC['chars'][cid]; px, py = MC['panels'][cid]
        for n, (cat, b) in ch['fx'].items():
            e = ms[b[1] + py:b[3] + py, b[0] + px:b[2] + px].astype(float)
            al = np.clip((e[..., 3] - 70) * 255 / 185, 0, 255); m = al > 30
            lab, nl = ndimage.label(ndimage.binary_dilation(m, iterations=2))
            if nl > 1:
                sz = ndimage.sum(m, lab, range(1, nl + 1)); al[~np.isin(lab, 1 + np.where(sz >= sz.max() * 0.06)[0])] = 0
            e[..., 3] = al; ys, xs = np.where(al > 20); e = e[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.uint8)
            eimgs[n] = resize(e, 2)
            up[n] = round(c['height'] * STORE / ch['ref'] / 2, 3)   # quanto ampliar para ficar na escala do lutador
            cats[n] = cat
    if c.get('effects') or up:
        eat, epos = pack(eimgs)
        save_png(eat, os.path.join(d, 'effects.png'))
        info['effects'] = {n: dict({'x': epos[n][0], 'y': epos[n][1], 'w': eimgs[n].width, 'h': eimgs[n].height}, **({'u': up[n], 'c': cats[n]} if n in up else {})) for n in eimgs}
    # retrato e arte
    P = c['portrait']
    if 'rect' in P:
        pr = a[P['rect'][1]:P['rect'][3], P['rect'][0]:P['rect'][2]]
    else:
        fr = raw[P['frame']]; h, w = fr.shape[:2]; s = P['s'] * h
        cx, cy = P['cx'] * w, P['cy'] * h
        pr = fr[int(max(0, cy - s / 2)):int(cy + s / 2), int(max(0, cx - s / 2)):int(cx + s / 2)]
    Image.fromarray(pr).resize((256, 256), Image.LANCZOS).save(os.path.join(d, 'portrait.png'), optimize=True)
    A_ = c['art']
    art = raw[A_['frame']] if 'frame' in A_ else crop(a, A_['rect'], A_.get('clearText'), keep=A_.get('keep', 0.04), red=A_.get('clearRed'))
    art_im = Image.fromarray(art)
    if art_im.height > 720: art_im = art_im.resize((round(art_im.width * 720 / art_im.height), 720), Image.LANCZOS)
    save_png(art_im, os.path.join(d, 'art.png'))
    out[cid] = info
    print(cid, 'quadros', len(frames), 'atlas', at.size, 'efeitos', len(info['effects']))
with open(os.path.join(ROOT, 'js/sprites-data.js'), 'w') as f:
    f.write('/* gerado por tools/build_sprites.py — não editar à mão */\nwindow.SC = window.SC || {};\nSC.SPRITES = ' + json.dumps(out, separators=(',', ':')) + ';\n')
