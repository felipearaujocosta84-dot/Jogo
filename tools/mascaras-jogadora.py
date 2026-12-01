#!/usr/bin/env python3
"""FOOTBALL CAREER 3D — máscaras do uniforme da jogadora (modelo convertido por tools/fbx2glb.py).

O FBX do Meshy veio SEM textura de cor (só normal map). Para pintar o uniforme de cada time, este script
separa as regiões do corpo pela geometria na pose de bind (braços abertos, frente = +z, metros, y para cima)
e grava, no espaço UV do modelo:
  jogadora_mask.png   R = camisa, G = calção, B = meião, A = chuteira  (o resto é pele)
  jogadora_mask2.png  R = cabelo, G = sobrancelhas, B = olhos, A = cabelo comprido solto (some nos penteados presos)
  jogadora_detail.jpg sombreamento das dobras tirado da normal map (dá relevo mesmo sem normal map ligada) e o tom
                      dos lábios. O rosto do modelo é liso (o Meshy não gerou olhos/boca na malha nem na textura):
                      olhos, sobrancelhas e lábios são pintados aqui, pela posição no rosto.
Uso: python3 -I tools/mascaras-jogadora.py modelo.fbx pasta_saida [--debug]
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fbx2glb

# limites (metros, pose de bind; altura total do modelo 1,70)
LIM = dict(boot=0.125, sock=0.445, shortsLo=0.64, waist=0.985, neck=1.405, head=1.455,
           sleeve=0.335, torsoX=0.215, faceZ=0.035, browY=1.615, hairBackZ=-0.105, hairBackY=1.08)


# rosto (pose de bind, altura 1,70): queixo 1,455, topo da cabeça 1,70, ponta do nariz 1,53
F = dict(eyeX=0.031, eyeY=1.577, browX=0.033, browY=1.597, mouthY=1.496)


def region(c, n, thin=False):
    """c = centro do triângulo (x,y,z), n = normal, thin = superfície fina (menos de 3,5 cm até a face de trás). Devolve: shirt, shorts, socks, boots, skin, hair."""
    x, y, z = c; ax = abs(x)
    L = LIM
    if y >= L['head']:
        # rosto: frente da cabeça, abaixo da linha do cabelo, faixa central
        # rosto: elipse na frente da cabeça (testa até o queixo), virada para a frente
        if z > L['faceZ'] and (x / 0.068) ** 2 + ((y - 1.535) / 0.085) ** 2 < 1 and n[2] > 0.15: return 'skin'
        return 'hair'
    # cabelo comprido caindo nas costas e mechas sobre os ombros: camada fina por cima da camisa
    if thin and y > L['hairBackY'] and ax < 0.24: return 'hair'
    if y > L['hairBackY'] and z < L['hairBackZ'] and ax < 0.19 and n[2] < 0.3: return 'hair'
    if y >= L['neck'] and ax < 0.1: return 'skin'                         # pescoço
    if y > 1.15 and ax > L['torsoX']:                                     # braços abertos
        return 'shirt' if ax < L['sleeve'] else 'skin'
    if y >= L['waist']: return 'shirt'
    if y >= L['shortsLo']: return 'shorts'
    if y >= L['sock']: return 'skin'
    if y >= L['boot']: return 'socks'
    return 'boots'


def thickness(O, Nn, A, B, C, mask):
    """distância (m) do centro do triângulo, para dentro (contra a normal), até a próxima superfície da malha"""
    out = np.full(len(O), 9.0)
    E1, E2 = B - A, C - A
    for i in np.where(mask)[0]:
        o = O[i] - Nn[i] * 1e-4; d = -Nn[i]
        p = np.cross(d, E2); det = np.sum(E1 * p, axis=1)
        ok = np.abs(det) > 1e-12
        inv = np.where(ok, 1.0 / np.where(ok, det, 1), 0)
        s_ = o - A; u = np.sum(s_ * p, axis=1) * inv
        q = np.cross(s_, E1); v = (q @ d) * inv
        t = np.sum(E2 * q, axis=1) * inv
        hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 2e-4)
        hit[i] = False
        if hit.any(): out[i] = t[hit].min()
    return out


def main(src, out, debug=False):
    os.makedirs(out, exist_ok=True)
    r = fbx2glb.convert(src, os.path.join(out, '_tmp.glb'))
    os.remove(os.path.join(out, '_tmp.glb'))
    M = r['_mesh']
    G = M['mesh_glob']
    pos = M['pos'].astype(np.float64)
    P = (np.c_[pos, np.ones(len(pos))] @ G.T)[:, :3]
    P *= 1.70 / (P[:, 1].max() - P[:, 1].min()); P[:, 1] -= P[:, 1].min()
    uv = M['uv']; tri = M['idx'].reshape(-1, 3)
    S = 1024
    ch = {'shirt': (0, 0), 'shorts': (0, 1), 'socks': (0, 2), 'boots': (0, 3), 'hair': (1, 0), 'face': (1, 1)}
    imgs = [Image.new('RGBA', (S, S), (0, 0, 0, 0)), Image.new('RGBA', (S, S), (0, 0, 0, 0))]
    draws = [ImageDraw.Draw(i) for i in imgs]
    cover = Image.new('L', (S, S), 0); dcov = ImageDraw.Draw(cover)
    dbg = Image.new('RGB', (S, S), (40, 40, 40)); dd = ImageDraw.Draw(dbg)
    DC = {'shirt': (220, 30, 30), 'shorts': (30, 30, 200), 'socks': (240, 240, 240), 'boots': (20, 20, 20), 'skin': (230, 170, 130), 'hair': (120, 70, 20)}
    counts = {}
    A, B, C = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]
    N = np.cross(B - A, C - A); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    # a ordem dos vértices pode estar invertida: a normal da malha (média das normais dos vértices) decide o lado de fora
    VN = M.get('nor')
    if VN is not None:
        vn = VN[tri].mean(1); vn = (np.c_[vn, np.zeros(len(vn))] @ G.T)[:, :3]
        N *= np.sign(np.sum(N * vn, axis=1, keepdims=True) + 1e-12)
    cen = (A + B + C) / 3
    thin = thickness(cen, N, A, B, C, (cen[:, 1] > LIM['hairBackY']) & (np.abs(cen[:, 0]) < 0.24) & (cen[:, 1] < LIM['head'])) < 0.035
    face_tris = []
    for k_, t in enumerate(tri):
        reg = region(cen[k_], N[k_], bool(thin[k_]))
        counts[reg] = counts.get(reg, 0) + 1
        poly = [(float(uv[i, 0] * S), float(uv[i, 1] * S)) for i in t]
        dcov.polygon(poly, fill=255)
        if reg in ch:
            L, k = ch[reg]; col = [0, 0, 0, 0]; col[k] = 255
            if reg == 'hair' and cen[k_][1] < LIM['head']: col[3] = 255          # mecha comprida (abaixo da cabeça)
            draws[L].polygon(poly, fill=tuple(col))
        if reg == 'skin' and cen[k_][1] >= LIM['head']: face_tris.append(t)
        if debug: dd.polygon(poly, fill=(255, 0, 255) if (reg == 'hair' and thin[k_] and cen[k_][1] < LIM['head']) else DC[reg])
    # dilata as bordas das ilhas de UV SÓ para os pixels vazios do atlas (evita costura no filtro bilinear sem
    # invadir ilhas vizinhas: no atlas do Meshy, mechas de cabelo ficam coladas em pedaços da camisa)
    cov = np.array(cover) > 0
    for L in range(2):
        arr = np.array(imgs[L]); c = cov.copy()
        for _ in range(3):
            grown = np.array(Image.fromarray(arr, 'RGBA').filter(ImageFilter.MaxFilter(3)))
            cg = np.array(Image.fromarray((c * 255).astype(np.uint8), 'L').filter(ImageFilter.MaxFilter(3))) > 0
            fill = cg & ~c
            arr[fill] = grown[fill]; c = cg
        imgs[L] = Image.fromarray(arr, 'RGBA')
    # rosto: olhos, sobrancelhas e lábios pintados pixel a pixel (posição 3D interpolada em cada triângulo do rosto)
    m2 = np.array(imgs[1]); lips = np.zeros((S, S), np.float32)
    def sm(v, w):            # 1 dentro, cai suave até 0 na borda
        return np.clip((1 - v) / w, 0, 1)
    for t in face_tris:
        q = uv[t] * S; p3 = P[t]
        x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 1
        xs, ys = np.meshgrid(np.arange(max(x0, 0), min(x1, S)), np.arange(max(y0, 0), min(y1, S)))
        px = np.stack([xs.ravel() + 0.5, ys.ravel() + 0.5], 1)
        Tm = np.array([q[1] - q[0], q[2] - q[0]]).T
        if abs(np.linalg.det(Tm)) < 1e-9: continue
        bc = np.linalg.solve(Tm, (px - q[0]).T).T
        b = np.c_[1 - bc.sum(1), bc]
        ins = (b > -0.08).all(1)
        if not ins.any(): continue
        X = b[ins] @ p3; xi, yi = xs.ravel()[ins], ys.ravel()[ins]
        ax_ = np.abs(X[:, 0]); y = X[:, 1]
        eye = sm(((ax_ - F['eyeX']) / 0.0125) ** 2 + ((y - F['eyeY']) / 0.0062) ** 2, 0.35)
        u = (ax_ - F['browX']) / 0.021
        arch = F['browY'] + 0.0045 * (1 - np.clip(u, -1, 1) ** 2)
        brow = sm(np.maximum(np.abs(u), np.abs(y - arch) / 0.0034), 0.3) * (u > -1.15)
        lip = sm((X[:, 0] / 0.021) ** 2 + ((y - F['mouthY']) / 0.0068) ** 2, 0.5)
        m2[yi, xi, 1] = np.maximum(m2[yi, xi, 1], (brow * 255).astype(np.uint8))
        m2[yi, xi, 2] = np.maximum(m2[yi, xi, 2], (eye * 255).astype(np.uint8))
        lips[yi, xi] = np.maximum(lips[yi, xi], lip)
    Image.fromarray(np.array(imgs[0]), 'RGBA').save(os.path.join(out, 'jogadora_mask.png'), optimize=True)
    Image.fromarray(m2, 'RGBA').save(os.path.join(out, 'jogadora_mask2.png'), optimize=True)
    # relevo: a normal map vira sombreamento suave (z da normal) — 1 = plano, menor = dobra
    from fbx_parse import parse
    root = parse(src)
    vid = next(n for n in root.find('Objects').children if n.name == 'Video')
    import io
    nmap = Image.open(io.BytesIO(vid.find('Content').props[0])).convert('RGB').resize((S, S), Image.LANCZOS)
    a = np.asarray(nmap).astype(np.float32) / 255.0 * 2 - 1
    nz = np.clip(a[:, :, 2], 0, 1)
    det = np.clip(0.74 + 0.26 * nz ** 1.5, 0, 1)
    det = Image.fromarray((det * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(0.8))
    d = np.asarray(det).astype(np.float32) / 255
    rgb = np.stack([d, d * (1 - 0.28 * lips), d * (1 - 0.24 * lips)], 2)
    Image.fromarray((rgb * 255).astype(np.uint8), 'RGB').save(os.path.join(out, 'jogadora_detail.jpg'), quality=90)
    if debug: dbg.save(os.path.join(out, '_debug_regioes.png'))
    return counts


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2: print(__doc__); sys.exit(1)
    print(main(a[0], a[1], '--debug' in a))
