#!/usr/bin/env python3
"""Prepara um modelo feminino Rocketbox (já descompactado) para o jogo:
  - máscara do corpo (R=camisa, G=calção, B=meião, A=chuteira) a partir dos pesos do esqueleto
  - máscara da cabeça (R=cabelo, G=íris, B=pele, A=coque) a partir das cores e das ilhas de UV
  - estatísticas de cor (pele e cabelo de base) para a troca de cores no jogo
Uso: python3 tools/preparar-jogadora.py modelo.glb pasta_saida prefixo
Saída: <prefixo>_body_mask.png, <prefixo>_head_mask.png, <prefixo>.json"""
import json, struct, sys, io, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, outdir, pre = sys.argv[1], sys.argv[2], sys.argv[3]
d = open(src, 'rb').read()
clen, = struct.unpack('<I', d[12:16]); J = json.loads(d[20:20 + clen]); B = d[20 + clen + 8:]
CT = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]
    n, c = a['count'], NC[a['type']]; t = CT[a['componentType']]
    sz = struct.calcsize(t); st = bv.get('byteStride') or sz * c
    base = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    out = np.zeros((n, c), dtype=np.float64)
    for k in range(n):
        out[k] = struct.unpack_from('<%d%s' % (c, t), B, base + k * st)
    if a.get('normalized'):
        out /= {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a['componentType']]
    return out

def image(i):
    bv = J['bufferViews'][J['images'][i]['bufferView']]
    return Image.open(io.BytesIO(B[bv['byteOffset']:bv['byteOffset'] + bv['byteLength']])).convert('RGB')

nodes = J['nodes']; skin = J['skins'][0]
jn = [nodes[k]['name'] for k in skin['joints']]
ibm = acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)   # coluna -> linha
jpos = np.array([np.linalg.inv(m)[:3, 3] for m in ibm])
JP = {n: jpos[i] for i, n in enumerate(jn)}
prim_body, prim_head = J['meshes'][0]['primitives']
mats = J['materials']
def tex_of(prim):
    t = J['textures'][mats[prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]
    return t['source'] if 'source' in t else t['extensions']['EXT_texture_webp']['source']

def prim_data(p):
    P = acc(p['attributes']['POSITION'])
    # posições estão no espaço da malha quantizada; leva para o espaço dos ossos pela pose de ligação
    return dict(P=P, J=acc(p['attributes']['JOINTS_0']).astype(int), W=acc(p['attributes']['WEIGHTS_0']), UV=acc(p['attributes']['TEXCOORD_0']), I=acc(p['indices']).astype(int).reshape(-1, 3))

body, head = prim_data(prim_body), prim_data(prim_head)
# posição do vértice no espaço dos ossos: soma ponderada de inv(IBM_j)·... na pose de ligação = matriz da malha.
# Para a pose de ligação, a posição em "mundo" = M_bind * p, onde M_bind = inv(IBM_j) * IBM_j ... usamos a do osso dominante:
def world(D):
    out = np.zeros((len(D['P']), 3))
    for v in range(len(D['P'])):
        j = D['J'][v][np.argmax(D['W'][v])]
        # inv(IBM)·IBM = identidade: na pose de ligação a malha já coincide; basta aplicar a matriz do nó da malha
        out[v] = D['P'][v]
    return out
# o nó da malha gira -90° em x (z para cima no arquivo): altura = z; frente = -y
up = lambda p: p[..., 2]
H_LO, H_HI = up(body['P']).min(), up(head['P']).max()
print('altura (unidades da malha):', round(H_LO, 3), round(H_HI, 3))
jz = {k: v[2] for k, v in JP.items()}
print('ossos (altura):', {k.replace('Bip01 ', ''): round(v, 3) for k, v in jz.items() if any(s in k for s in ['Pelvis', 'Spine', 'Neck', 'Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm', 'Clavicle'])})

def along(p, a, b):
    A, Bp = JP[a], JP[b]; ab = Bp - A
    return float(np.dot(p - A, ab) / np.dot(ab, ab))

waist = jz['Bip01 Spine'] + 0.35 * (jz['Bip01 Spine1'] - jz['Bip01 Spine'])
neckCut = jz['Bip01 L Clavicle'] + 0.012
def region(v, D):
    p = D['P'][v]; jj = jn[D['J'][v][np.argmax(D['W'][v])]]
    s = jj.replace('Bip01 ', '')
    side = 'L ' if ' L ' in jj + ' ' else 'R '
    if 'Foot' in s or 'Toe' in s: return 4
    if 'Calf' in s:
        t = along(p, 'Bip01 ' + side + 'Calf', 'Bip01 ' + side + 'Foot')
        return 3 if t > 0.13 else 0
    if 'Thigh' in s:
        t = along(p, 'Bip01 ' + side + 'Thigh', 'Bip01 ' + side + 'Calf')
        return 2 if t < 0.4 else 0
    if 'Pelvis' in s: return 2 if p[2] < waist else 1
    if s.startswith('Spine'): return 2 if p[2] < waist else 1
    if 'Clavicle' in s: return 1
    if 'Neck' in s: return 1 if p[2] < neckCut else 0
    if 'UpperArm' in s:
        t = along(p, 'Bip01 ' + side + 'UpperArm', 'Bip01 ' + side + 'Forearm')
        return 1 if t < 0.48 else 0
    return 0

W = Hh = 1024
# mapa de posições: cada pixel da textura recebe o ponto 3D correspondente (interpolação baricêntrica),
# e a região do uniforme é decidida por pixel -> bordas retas na barra do calção, da manga e do meião
pos = np.full((Hh, W, 3), np.nan, dtype=np.float32)
for tri in body['I']:
    uv = body['UV'][tri] * [W, Hh]; P3 = body['P'][tri]
    x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
    x0, y0 = max(x0 - 1, 0), max(y0 - 1, 0); x1, y1 = min(x1 + 1, W - 1), min(y1 + 1, Hh - 1)
    ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
    px, py = xs + 0.5, ys + 0.5
    (ax, ay), (bx, by), (cx, cy) = uv
    den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(den) < 1e-9: continue
    l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den
    l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den
    l3 = 1 - l1 - l2
    inside = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
    pp = l1[..., None] * P3[0] + l2[..., None] * P3[1] + l3[..., None] * P3[2]
    sub = pos[y0:y1 + 1, x0:x1 + 1]
    sub[inside] = pp[inside]
valid = ~np.isnan(pos[..., 0])
X = np.nan_to_num(pos)
def seg(a, b):
    A, Bp = JP[a], JP[b]; ab = Bp - A; L2 = float(np.dot(ab, ab))
    t = ((X - A) @ ab) / L2
    tc = np.clip(t, 0, 1)
    d = np.linalg.norm(X - (A + tc[..., None] * ab), axis=-1)
    return t, d
segs = {}
for sd in ('L', 'R'):
    segs['thigh' + sd] = seg(f'Bip01 {sd} Thigh', f'Bip01 {sd} Calf')
    segs['calf' + sd] = seg(f'Bip01 {sd} Calf', f'Bip01 {sd} Foot')
    segs['foot' + sd] = seg(f'Bip01 {sd} Foot', f'Bip01 {sd} Toe0')
    segs['uarm' + sd] = seg(f'Bip01 {sd} UpperArm', f'Bip01 {sd} Forearm')
    segs['farm' + sd] = seg(f'Bip01 {sd} Forearm', f'Bip01 {sd} Hand')
    segs['hand' + sd] = seg(f'Bip01 {sd} Hand', f'Bip01 {sd} Finger2')
segs['torso'] = seg('Bip01 Pelvis', 'Bip01 Neck')
names = list(segs.keys())
D = np.stack([segs[k][1] * (1.35 if k == 'torso' else 1.0) for k in names], -1)
near = np.argmin(D, -1)
R = np.zeros((Hh, W), dtype=np.uint8)   # 0 pele, 1 camisa, 2 calção, 3 meião, 4 chuteira
z = X[..., 2]
for i, k in enumerate(names):
    m = valid & (near == i); t = segs[k][0]
    if k.startswith('thigh'): R[m & (t < 0.5)] = 2
    elif k.startswith('calf'): R[m & (t > 0.16)] = 3; R[m & (t > 0.97)] = 4
    elif k.startswith('foot'): R[m] = 4
    elif k.startswith('uarm'): R[m & (t < 0.42)] = 1
    elif k == 'torso':
        R[m & (z < waist)] = 2; R[m & (z >= waist) & (z < neckCut)] = 1
# pé: tudo abaixo do tornozelo vira chuteira
ankle = min(jz['Bip01 L Foot'], jz['Bip01 R Foot']) + 0.02
R[valid & (z < ankle)] = 4
layers = [Image.fromarray(((R == k) * 255).astype(np.uint8)) for k in (1, 2, 3, 4)]
# a dilatação só cobre as costuras de UV (fora da área usada)
layers = [Image.fromarray(np.where(valid, np.array(l), np.array(l.filter(ImageFilter.MaxFilter(7))))).filter(ImageFilter.GaussianBlur(0.8)) for l in layers]
arr = np.stack([np.array(l, dtype=np.float32) for l in layers], -1)
tot = arr.sum(-1, keepdims=True); arr = np.where(tot > 255, arr / np.maximum(tot, 1) * 255, arr)
Image.fromarray(arr.astype(np.uint8), 'RGBA').save(f'{outdir}/{pre}_body_mask.png')
print('máscara do corpo: camisa/calção/meião/chuteira =', [int((arr[..., k] > 128).sum()) for k in range(4)], 'pixels')

# cor de pele de base (média do corpo onde não há uniforme nem biquíni)
btex = np.array(image(tex_of(prim_body)), dtype=np.float32) / 255
skinmask = (arr.sum(-1) < 20)
hsv_s = btex.max(-1) - btex.min(-1)
pink = (btex[..., 0] > 0.55) & (btex[..., 2] > 0.35) & (btex[..., 1] < 0.3)   # biquíni magenta
sel = skinmask & ~pink & (btex.sum(-1) > 0.6)
skin_base = btex[sel].mean(0)
print('pele de base:', skin_base.round(3))
# textura limpa: o biquíni do modelo original vira pele (some por baixo do uniforme e nas alças do pescoço)
lumT = 0.299 * btex[..., 0] + 0.587 * btex[..., 1] + 0.114 * btex[..., 2]
magenta = (btex[..., 0] - btex[..., 1] > 0.22) & (btex[..., 2] - btex[..., 1] > 0.08)
mk = Image.fromarray((magenta * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
mw = (np.array(mk, dtype=np.float32) / 255)[..., None]
skin_lum = float((0.299 * skin_base[0] + 0.587 * skin_base[1] + 0.114 * skin_base[2]))
flat = np.clip(skin_base[None, None, :] * np.clip(0.55 + 0.45 * lumT[..., None] / max(lumT[magenta].mean(), 1e-3), 0.6, 1.15), 0, 1)
clean = btex * (1 - mw) + flat * mw
Image.fromarray((clean * 255).astype(np.uint8)).save(f'{outdir}/{pre}_body_clean.jpg', quality=90)
print('textura limpa gravada (biquíni removido):', int(magenta.sum()), 'pixels')

# ---- cabeça ----
htex = np.array(image(tex_of(prim_head)), dtype=np.float32) / 255
UV = head['UV']; T = head['I']
# ilhas de UV (componentes conexas por vértices compartilhados)
par = list(range(len(UV)))
def f(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for a, b, c in T:
    for x, y in ((a, b), (b, c)):
        fx, fy = f(x), f(y)
        if fx != fy: par[fx] = fy
comp = {}
for t, tri in enumerate(T): comp.setdefault(f(tri[0]), []).append(t)
bun = Image.new('L', (W, Hh), 0); eye = Image.new('L', (W, Hh), 0)
db, de = ImageDraw.Draw(bun), ImageDraw.Draw(eye)
for k, tris in comp.items():
    c = np.mean([UV[v] for t in tris for v in T[t]], 0)
    zmax = max(head['P'][v][2] for t in tris for v in T[t])
    target = db if (c[0] > 0.5 and c[1] > 0.66) else de if (c[0] < 0.37 and c[1] > 0.6) else None
    if target is None: continue
    for t in tris: target.polygon([(UV[v][0] * W, UV[v][1] * Hh) for v in T[t]], fill=255)
bun_a = np.array(bun.filter(ImageFilter.MaxFilter(3)), dtype=np.float32)
eye_a = np.array(eye, dtype=np.float32) > 0
# íris: pixels azulados/acinzentados dentro da ilha do olho (o branco e a carne vermelha ficam de fora)
r, g, b = htex[..., 0], htex[..., 1], htex[..., 2]
iris = eye_a & (b > r * 0.95) & (htex.sum(-1) < 2.2) & (htex.sum(-1) > 0.25)
# cabelo: tom amarelado/castanho com saturação, fora da ilha dos olhos; pele: o resto da cabeça
hsv = np.zeros_like(htex)
mx, mn = htex.max(-1), htex.min(-1)
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
hue = np.zeros_like(mx)
m = (mx - mn) > 1e-6
rr = m & (mx == r); gg = m & (mx == g) & ~rr
hue[rr] = ((g - b)[rr] / (mx - mn)[rr]) % 6
hue[gg] = (b - r)[gg] / (mx - mn)[gg] + 2
hue *= 60
lum = 0.299 * r + 0.587 * g + 0.114 * b
used = htex.sum(-1) > 0.08
yy, xx = np.mgrid[0:Hh, 0:W]
face = ((xx - 512) / 235.0) ** 2 + ((yy - 345) / 250.0) ** 2 < 1          # oval do rosto (olhos, nariz e boca não viram cabelo)
nape = (yy > 470) & (xx > 250) & (xx < 775)                                # pescoço: só manchas soltas
hair = used & ~eye_a & (((hue > 27) & (hue < 55) & (sat > 0.3)) | ((lum < 0.33) & ~face)) & ~((hue < 26) & (sat < 0.55) & (lum > 0.45)) & ~nape
hair = hair & ~(face & (yy > 230) & (lum < 0.45) & (sat < 0.5))
hair_img = Image.fromarray((hair * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.5))
hair_a = np.array(hair_img, dtype=np.float32)
hair_a = np.maximum(hair_a, bun_a)          # o coque é todo cabelo
iris_a = np.array(Image.fromarray((iris * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)), dtype=np.float32)
skin_a = np.clip(255 - hair_a - iris_a, 0, 255) * (used & ~eye_a)
head_mask = np.stack([hair_a, iris_a, skin_a, bun_a], -1).clip(0, 255).astype(np.uint8)
Image.fromarray(head_mask, 'RGBA').save(f'{outdir}/{pre}_head_mask.png')
hairsel = hair_a > 200
hair_base = htex[hairsel].mean(0); hair_lum = float((0.299 * htex[..., 0] + 0.587 * htex[..., 1] + 0.114 * htex[..., 2])[hairsel].mean())
face_skin = htex[(skin_a > 200)].mean(0)
print('cabelo de base:', hair_base.round(3), 'lum', round(hair_lum, 3), '| pele do rosto:', face_skin.round(3), '| íris px:', int((iris_a > 128).sum()))
json.dump({'skinBase': [round(float(x), 4) for x in skin_base], 'faceSkinBase': [round(float(x), 4) for x in face_skin], 'hairBase': [round(float(x), 4) for x in hair_base], 'hairLum': round(hair_lum, 4),
           'height': float(H_HI - H_LO)}, open(f'{outdir}/{pre}.json', 'w'), indent=1)
# prévia para conferência
prev = (np.array(image(tex_of(prim_body)), dtype=np.float32) * 0.5 + arr[..., :3] * 0.5).astype(np.uint8)
Image.fromarray(prev).save(f'/tmp/{pre}_body_preview.png')
hp = (htex * 255 * 0.5 + head_mask[..., :3] * 0.5).astype(np.uint8)
Image.fromarray(hp).save(f'/tmp/{pre}_head_preview.png')
