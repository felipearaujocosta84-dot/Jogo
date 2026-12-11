#!/usr/bin/env python3
"""
Gera as spritesheets do jogo a partir da imagem de referencia dos personagens.

Uso (a partir da pasta rpg/):
    python3 tools/extract_frames.py assets/reference/personagens_referencia.png /tmp/frames
    python3 tools/build_sprites.py /tmp/frames

Saidas:
    assets/sprites/<id>.png          spritesheet (celulas fixas, pes alinhados embaixo)
    assets/portraits/<id>.png        retrato 2x para dialogos/selecao
    js/data/spriteData.js            as mesmas imagens em base64 (permite abrir via file://)

Para trocar a arte depois: substitua os PNG em assets/sprites mantendo a grade
(CELL_W x CELL_H, ordem de FRAMES) e rode novamente apenas o passo de base64
(python3 tools/build_sprites.py --embed-only).
"""
import sys, os, json, base64, io
from PIL import Image, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHARS = ['hero', 'rosa', 'rosaboy', 'sasifu', 'samurai', 'zombie', 'sheep', 'elf']
ANIMS = [('idle', 3), ('walk', 3), ('run', 3), ('jump', 2), ('attack', 3), ('special', 2),
         ('defend', 2), ('dodge', 3), ('hurt', 2), ('fall', 2)]
SCALE = 2
OUTLINE = (22, 16, 28, 255)


def prune_lines(im):
    """Remove linhas finas cinzas da grade que ficaram grudadas no sprite."""
    px = im.load(); w, h = im.size
    for _ in range(60):
        rem = []
        for y in range(h):
            for x in range(w):
                c = px[x, y]
                if c[3] == 0: continue
                a = (c[0] + c[1] + c[2]) / 3
                if max(c[:3]) - min(c[:3]) > 22 or a < 35 or a > 130: continue
                n = 0
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        if dx == 0 and dy == 0: continue
                        xx, yy = x + dx, y + dy
                        if 0 <= xx < w and 0 <= yy < h and px[xx, yy][3] > 0: n += 1
                if n <= 2: rem.append((x, y))
        if not rem: break
        for x, y in rem: px[x, y] = (0, 0, 0, 0)
    # remove componentes minusculos
    seen = set(); comps = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0 or (x, y) in seen: continue
            st = [(x, y)]; seen.add((x, y)); pts = []
            while st:
                cx, cy = st.pop(); pts.append((cx, cy))
                for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 0 and (nx, ny) not in seen:
                        seen.add((nx, ny)); st.append((nx, ny))
            comps.append(pts)
    for pts in comps:
        if len(pts) < 12:
            for x, y in pts: px[x, y] = (0, 0, 0, 0)
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def upscale_outline(im):
    big = im.resize((im.width * SCALE, im.height * SCALE), Image.LANCZOS)
    # alfa limpo
    r, g, b, a = big.split()
    a = a.point(lambda v: 255 if v > 110 else 0)
    big = Image.merge('RGBA', (r, g, b, a))
    pad = 3
    canvas = Image.new('RGBA', (big.width + pad * 2, big.height + pad * 2))
    canvas.paste(big, (pad, pad))
    a2 = canvas.split()[3].filter(ImageFilter.MaxFilter(5))
    outline = Image.new('RGBA', canvas.size, OUTLINE)
    base = Image.new('RGBA', canvas.size)
    base.paste(outline, (0, 0), a2)
    base.alpha_composite(canvas)
    return base


def make_back(im):
    """Vista de costas PROVISORIA: cobre o rosto com a cor do cabelo."""
    im = im.copy(); px = im.load(); w, h = im.size
    # cor do cabelo = media dos pixels opacos das 12% linhas do topo
    cols = [px[x, y] for y in range(int(h * 0.12)) for x in range(w) if px[x, y][3] > 0]
    if not cols: return im
    cols.sort(key=lambda c: c[0] + c[1] + c[2])
    hair = cols[len(cols) // 2]
    def skin(c):
        r, g, b, a = c
        return a > 0 and r > 140 and r > g > b - 10 and r - b > 25
    head_bottom = int(h * 0.52)
    sk = [(x, y) for y in range(int(h * 0.15), head_bottom) for x in range(w) if skin(px[x, y])]
    if not sk: return im
    fy0 = min(y for _, y in sk); fy1 = max(y for _, y in sk)
    fx0 = min(x for x, _ in sk); fx1 = max(x for x, _ in sk)
    fy1 = min(fy1, head_bottom)
    for y in range(fy0 - 2, fy1 + 1):
        for x in range(fx0 - 1, fx1 + 2):
            if 0 <= x < w and 0 <= y < h and px[x, y][3] > 0:
                c = px[x, y]
                lum = (c[0] + c[1] + c[2]) / 765
                k = 0.75 + 0.35 * lum
                px[x, y] = (int(min(255, hair[0] * k)), int(min(255, hair[1] * k)), int(min(255, hair[2] * k)), 255)
    return im


def build(frames_dir):
    os.makedirs(os.path.join(ROOT, 'assets/sprites'), exist_ok=True)
    os.makedirs(os.path.join(ROOT, 'assets/portraits'), exist_ok=True)
    order = []
    for an, n in ANIMS:
        for k in range(n): order.append((an, k))
    order += [('back', 0), ('back', 1), ('back', 2)]
    sheets = {}
    maxw = maxh = 0
    for ch in CHARS:
        fr = []
        for an, k in order:
            if an == 'back':
                src = Image.open(f'{frames_dir}/{ch}_{"idle" if k == 0 else "walk"}_{k}.png').convert('RGBA')
                im = upscale_outline(make_back(prune_lines(src)))
            else:
                src = Image.open(f'{frames_dir}/{ch}_{an}_{k}.png').convert('RGBA')
                im = upscale_outline(prune_lines(src))
            fr.append(im)
            maxw = max(maxw, im.width); maxh = max(maxh, im.height)
        sheets[ch] = fr
    cw, chh = maxw + 4, maxh + 4
    cols = 8
    rows = (len(order) + cols - 1) // cols
    for ch, fr in sheets.items():
        sheet = Image.new('RGBA', (cw * cols, chh * rows))
        for i, im in enumerate(fr):
            cx, cy = (i % cols) * cw, (i // cols) * chh
            sheet.paste(im, (cx + (cw - im.width) // 2, cy + chh - im.height - 2), im)
        # 256 cores com alfa: arquivo ~4x menor, bom para celular
        sheet = sheet.quantize(256, method=Image.FASTOCTREE, dither=Image.NONE)
        sheet.save(os.path.join(ROOT, f'assets/sprites/{ch}.png'), optimize=True)
        p = Image.open(f'{frames_dir}/{ch}_portrait.png').convert('RGBA')
        p = p.resize((p.width * 2, p.height * 2), Image.LANCZOS)
        p.save(os.path.join(ROOT, f'assets/portraits/{ch}.png'), optimize=True)
    layout = {'cellW': cw, 'cellH': chh, 'cols': cols,
              'frames': [f'{a}{k}' for a, k in order]}
    json.dump(layout, open(os.path.join(ROOT, 'assets/sprites/layout.json'), 'w'), indent=1)
    embed(layout)


def embed(layout=None):
    if layout is None:
        layout = json.load(open(os.path.join(ROOT, 'assets/sprites/layout.json')))
    out = ['// GERADO por tools/build_sprites.py - nao editar a mao.',
           '// Contem as spritesheets e retratos em base64 para o jogo abrir ate via file://',
           'window.RPG = window.RPG || {};',
           'RPG.SPRITE_LAYOUT = ' + json.dumps(layout) + ';',
           'RPG.SPRITE_DATA = {};', 'RPG.PORTRAIT_DATA = {};']
    for ch in CHARS:
        for kind, folder in (('SPRITE_DATA', 'sprites'), ('PORTRAIT_DATA', 'portraits')):
            b = open(os.path.join(ROOT, f'assets/{folder}/{ch}.png'), 'rb').read()
            out.append(f'RPG.{kind}.{ch} = "data:image/png;base64,{base64.b64encode(b).decode()}";')
    os.makedirs(os.path.join(ROOT, 'js/data'), exist_ok=True)
    open(os.path.join(ROOT, 'js/data/spriteData.js'), 'w').write('\n'.join(out) + '\n')


if __name__ == '__main__':
    # As animacoes do jogo agora vem de tools/animate_sprites.py (atlas.json).
    # Este script fica para gerar os retratos e as folhas antigas (quadros crus da referencia).
    if len(sys.argv) > 1 and sys.argv[1] == '--embed-only':
        if os.path.exists(os.path.join(ROOT, 'assets/sprites/atlas.json')):
            from animate_sprites import embed as embed2
            embed2()
        else:
            embed()
    else:
        build(sys.argv[1])
        print('Retratos gerados. Agora rode: python3 tools/animate_sprites.py', sys.argv[1])
