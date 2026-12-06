#!/usr/bin/env python3
"""Recorta a arte de cada personagem em partes articuladas (tronco+cabeça, braços e pernas),
preenche (inpainting) o tronco por baixo dos membros e gera:
  assets/characters/<id>/{torso,armF,armB,legF,legB}.png  (todas já viradas para a DIREITA)
  js/parts-data.js  (pivôs, posições e pontas dos membros)
Uso: python3 tools/build_parts.py   (requer pillow, numpy, scipy, opencv-python-headless)"""
import json, os, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, 'tools/parts_config.json')))
OUT = {}

def poly_mask(poly, W, H):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon([(x * W, y * H) for x, y in poly], fill=255)
    return np.array(m) > 0

for cid, c in CFG.items():
    if cid.startswith('_'): continue
    src = cid
    if 'same' in c: c = CFG[c['same']]
    img = Image.open(os.path.join(ROOT, f'assets/characters/{cid}.png')).convert('RGBA')
    a = np.array(img); H, W = a.shape[:2]
    nat = c['nat']
    fx = (lambda x: 1 - x) if nat < 0 else (lambda x: x)   # tudo passa a olhar para a direita
    if nat < 0: a = a[:, ::-1].copy()
    P = lambda pt: [fx(pt[0]) * W, pt[1] * H]
    alpha = a[..., 3] > 8
    armF = poly_mask([[fx(x), y] for x, y in c['armF']['poly']], W, H) & alpha
    armB = poly_mask([[fx(x), y] for x, y in c['armB']['poly']], W, H) & alpha & ~armF
    if c.get('dewhite'):   # bolsões de fundo branco presos entre braço e corpo na arte original
        rgbf = a[..., :3].astype(int)
        white = (rgbf.min(axis=2) > 205) & ((rgbf.max(axis=2) - rgbf.min(axis=2)) < 28)
        armF &= ~white; armB &= ~white
    else:
        white = np.zeros(alpha.shape, bool)
    arms = armF | armB
    hipY = c['legs']['hipY'] * H
    sp = [[fx(x) * W, y * H] for x, y in c['legs']['split']]
    yy, xx = np.mgrid[0:H, 0:W]
    splitX = np.interp(yy, [p[1] for p in sp], [p[0] for p in sp])
    lower = (yy >= hipY - H * 0.025) & alpha & ~arms
    legR = lower & (xx >= splitX); legL = lower & (xx < splitX)
    legF, legB = legR, legL   # olhando para a direita: perna da direita é a da frente
    torso = alpha & ~arms & ~((yy >= hipY + H * 0.045) & alpha)
    # silhueta do corpo (sem os braços) fechada, para preencher o que o braço escondia
    body = ndimage.binary_closing(torso | legF | legB, structure=np.ones((41, 41)), iterations=1)
    body = ndimage.binary_fill_holes(body)
    fill = arms & body
    # faixa extra em volta dos ombros (cobre a junta quando o braço gira)
    for k in ('armF', 'armB'):
        px, py = P(c[k]['pivot']); r = 0.05 * H
        fill |= ((xx - px) ** 2 + (yy - py) ** 2 < r * r) & ~torso & body
    rgb = np.ascontiguousarray(a[..., :3][..., ::-1])
    holes = (fill | (arms & torso) | (white & body)).astype(np.uint8) * 255
    inp = cv2.inpaint(rgb, holes, 9, cv2.INPAINT_TELEA)[..., ::-1]
    tor = np.zeros_like(a)
    tm = (torso & ~(white & ~body)) | fill
    fill = fill | (white & body & tm)
    tor[tm, :3] = np.where(fill[tm][:, None], inp[tm], a[tm, :3])
    tor[tm, 3] = np.where(fill[tm], 255, a[tm, 3])
    d = os.path.join(ROOT, f'assets/characters/{cid}'); os.makedirs(d, exist_ok=True)
    info = {'w': W, 'h': H, 'parts': {}}
    def save(name, mask, rgba):
        lab, n = ndimage.label(mask)
        if n > 1:
            sz = ndimage.sum(mask, lab, range(1, n + 1))
            mask = np.isin(lab, 1 + np.where(sz >= sz.max() * 0.03)[0])
        ys, xs = np.where(mask)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        out = np.zeros_like(rgba); out[mask] = rgba[mask]
        Image.fromarray(out[y0:y1, x0:x1]).save(os.path.join(d, name + '.png'), optimize=True)
        return [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
    info['parts']['torso'] = {'box': save('torso', tm, tor)}
    for name, m in (('armF', armF), ('armB', armB)):
        info['parts'][name] = {'box': save(name, m, a), 'pivot': P(c[name]['pivot']), 'tip': P(c[name]['hand'])}
    hips = sorted([P(h) for h in c['legs']['hips']], key=lambda p: p[0])
    for name, m, hp in (('legB', legB, hips[0]), ('legF', legF, hips[1])):
        ys, xs = np.where(m); yb = ys.max(); sel = ys > yb - 0.04 * H
        foot = [float(xs[sel].mean()), float(yb)]
        info['parts'][name] = {'box': save(name, m, a), 'pivot': hp, 'tip': foot}
    info['footX'] = (info['parts']['legF']['tip'][0] + info['parts']['legB']['tip'][0]) / 2
    # largura do tronco (peito/cintura), para as caixas de colisão
    rows = [np.where(torso[int(y)])[0] for y in np.linspace(hipY - 0.2 * H, hipY, 12)]
    ws = [r.max() - r.min() for r in rows if len(r) > 4]
    info['bodyW'] = float(np.median(ws)) if ws else W * 0.4
    info['groundY'] = max(info['parts']['legF']['tip'][1], info['parts']['legB']['tip'][1])
    OUT[cid] = info
    print(cid, {k: v['box'] for k, v in info['parts'].items()})
with open(os.path.join(ROOT, 'js/parts-data.js'), 'w') as f:
    f.write('/* gerado por tools/build_parts.py — não editar à mão */\nwindow.SC = window.SC || {};\nSC.PARTS = ' + json.dumps(OUT) + ';\n')
