#!/usr/bin/env python3
"""
Gera as ANIMACOES dos personagens por "rig recortado" (cutout animation).

A partir de UM quadro limpo de frente de cada personagem (da imagem de referencia),
o script separa cabeca, tronco, bracos e pernas e anima cada parte com poses-chave:
parado, andar e correr em 3 direcoes (frente, lado, costas), 3 golpes de combo com
arma e rastro, especial, defesa, esquiva, dano, queda, pulo e interacao.

Uso (a partir da pasta rpg/):
    python3 tools/extract_frames.py assets/reference/personagens_referencia.png /tmp/frames
    python3 tools/animate_sprites.py /tmp/frames
    # opcional: --preview pasta  -> salva GIFs de cada animacao para conferir

Saidas:
    assets/sprites/<id>.png      atlas compacto (quadros recortados)
    assets/sprites/atlas.json    retangulos + deslocamentos de cada quadro e tabela de animacoes
    js/data/spriteData.js        tudo embutido em base64 (abre ate via file://)

Para trocar por arte desenhada a mao depois: basta gerar um atlas com os mesmos
nomes de quadro (ex.: walk_s3) e o mesmo formato de atlas.json.
"""
import sys, os, json, math, base64
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_sprites import prune_lines, make_back, CHARS  # noqa: E402

# personagens jogaveis recortados de tools/import_trio.py (contorno escuro proprio: sem limpeza de halo)
TRIO = ['marina', 'brasa', 'valeria']
# ajustes do rig para poses de referencia nao neutras (maos no peito/no chapeu, sobretudo longo):
# neck/legs = fracao da altura; noarms = bracos ficam presos ao tronco (a arma vai na mao a frente do peito)
RIG_FIX = {
    'marina': {'neck': 0.33, 'legs': 0.68, 'noarms': True},
    'brasa': {'noarms': True},
    'valeria': {'legs': 0.78, 'noarms': True},
}
CHARS = list(CHARS) + TRIO

K = 4                 # resolucao de trabalho (pixels por pixel original)
OUT = 2               # resolucao final (pixels por pixel original)
CW, CH = 220, 196     # celula final (px); pes ficam a 3px do fundo
WC, HC = CW * K // OUT, CH * K // OUT
FOOT_Y = HC - 3 * K // OUT
OUTLINE = (24, 16, 30, 255)

# arma e cor de efeito de cada personagem
WEAPON = {
    'hero': ('sword', (230, 238, 255)), 'rosa': ('wand', (255, 140, 200)),
    'rosaboy': ('dagger', (255, 210, 120)), 'sasifu': ('claw', (200, 150, 255)),
    'samurai': ('katana', (200, 220, 255)), 'zombie': ('fist', (150, 230, 120)),
    'sheep': ('crook', (255, 240, 200)), 'elf': ('leafblade', (150, 255, 140)),
    'marina': ('waterstaff', (120, 200, 255)), 'brasa': ('magestaff', (255, 120, 60)),
    'valeria': ('greatsword', (255, 210, 120)),
}


# ---------------------------------------------------------------- limpeza
def clean(im):
    im = prune_lines(im.convert('RGBA'))
    px = im.load(); w, h = im.size
    # remove o "halo" cinza-azulado do fundo da referencia grudado na borda
    for _ in range(3):
        rem = []
        for y in range(h):
            for x in range(w):
                c = px[x, y]
                if c[3] == 0: continue
                r, g, b = c[:3]; lum = (r + g + b) / 3
                if not (28 <= lum <= 100 and max(r, g, b) - min(r, g, b) <= 16 and b >= r - 3): continue
                edge = any(not (0 <= x + dx < w and 0 <= y + dy < h) or px[x + dx, y + dy][3] == 0
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if edge: rem.append((x, y))
        for x, y in rem: px[x, y] = (0, 0, 0, 0)
    # remove linhas horizontais soltas embaixo (grade da referencia)
    for y in range(h - 1, int(h * 0.8), -1):
        row = [x for x in range(w) if px[x, y][3] > 0]
        above = [x for x in range(w) if y > 0 and px[x, y - 1][3] > 0]
        if len(row) > w * 0.6 and not above:
            for x in row: px[x, y] = (0, 0, 0, 0)
    # mantem so o maior componente e pedacos grandes
    im = keep_main(im)
    # alfa binario
    a = im.split()[3].point(lambda v: 255 if v > 90 else 0)
    im.putalpha(a)
    bb = im.getbbox()
    return im.crop(bb)


def keep_main(im):
    px = im.load(); w, h = im.size
    seen = set(); comps = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0 or (x, y) in seen: continue
            st = [(x, y)]; seen.add((x, y)); pts = []
            while st:
                cx, cy = st.pop(); pts.append((cx, cy))
                for nx in (cx - 1, cx, cx + 1):
                    for ny in (cy - 1, cy, cy + 1):
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 0 and (nx, ny) not in seen:
                            seen.add((nx, ny)); st.append((nx, ny))
            comps.append(pts)
    if not comps: return im
    big = max(len(c) for c in comps)
    for c in comps:
        if len(c) < max(14, big * 0.02):
            for x, y in c: px[x, y] = (0, 0, 0, 0)
    return im


# ---------------------------------------------------------------- rig
class Rig:
    """Partes do personagem em resolucao K, posicionadas na celula de trabalho."""

    def __init__(self, base, kind='front', fix=None):
        fix = fix or {}
        w, h = base.size
        self.w, self.h = w, h
        px = base.load()
        cx = w // 2
        # pescoco: linha mais estreita entre 40% e 62% da altura
        def width(y):
            xs = [x for x in range(w) if px[x, y][3] > 0]
            return (max(xs) - min(xs) + 1) if xs else 0
        cand = range(int(h * 0.40), int(h * 0.62))
        neck = min(cand, key=lambda y: (width(y), -y))
        # pernas: de baixo para cima, enquanto o centro estiver vazio
        def split(y):
            return all(px[x, y][3] == 0 for x in range(cx - 1, cx + 1))
        legs = h - 1
        y = h - 2
        misses = 0
        while y > neck + 4:
            if split(y): legs = y; misses = 0
            else:
                misses += 1
                if misses > 2: break
            y -= 1
        if legs > h - 4:  # saia/casaco: pernas so na parte de baixo
            legs = int(h * 0.84)
        if 'neck' in fix: neck = int(h * fix['neck'])
        if 'legs' in fix: legs = int(h * fix['legs'])
        self.neck, self.legs = neck, legs
        # bracos: colunas externas da faixa do tronco
        xs = [x for x in range(w) if px[x, int((neck + legs) / 2)][3] > 0]
        tw = (max(xs) - min(xs) + 1) if xs else w
        aw = max(3, int(round(tw * 0.22)))
        left_edge = min(xs) if xs else 0
        right_edge = max(xs) if xs else w - 1
        self.armL_x1 = left_edge + aw     # colunas < isto = braco esquerdo (da imagem)
        self.armR_x0 = right_edge - aw + 1
        shoulder = neck + 2
        arm_bottom = min(h - 1, legs + 2)

        def part(fn):
            im = Image.new('RGBA', (w, h))
            p2 = im.load()
            for yy in range(h):
                for xx in range(w):
                    if px[xx, yy][3] and fn(xx, yy): p2[xx, yy] = px[xx, yy]
            return im
        is_armL = lambda x, y: shoulder <= y <= arm_bottom and x < self.armL_x1
        is_armR = lambda x, y: shoulder <= y <= arm_bottom and x >= self.armR_x0
        if fix.get('noarms'):
            is_armL = is_armR = lambda x, y: False
        self.parts = {
            'head': part(lambda x, y: y < neck),
            'torso': part(lambda x, y: neck <= y < legs and not is_armL(x, y) and not is_armR(x, y)),
            'armL': part(is_armL),
            'armR': part(is_armR),
            'legL': part(lambda x, y: y >= legs and x < cx and not is_armL(x, y)),
            'legR': part(lambda x, y: y >= legs and x >= cx and not is_armR(x, y)),
        }
        # posicao na celula (pes em FOOT_Y, centralizado)
        self.ox = WC // 2 - w * K // 2
        self.oy = FOOT_Y - h * K
        self.layers = {}
        for k, im in self.parts.items():
            big = im.resize((w * K, h * K), Image.NEAREST)
            L = Image.new('RGBA', (WC, HC)); L.paste(big, (self.ox, self.oy))
            self.layers[k] = L
        P = lambda x, y: (self.ox + x * K, self.oy + y * K)
        def bbox(k):
            b = self.parts[k].getbbox()
            return b if b else (cx, legs, cx + 1, legs + 1)
        bl, br = bbox('armL'), bbox('armR')
        self.piv = {
            'head': P(cx, neck),
            'torso': P(cx, legs),
            'armL': P((bl[0] + bl[2]) / 2 + 0.5, bl[1] + 1),
            'armR': P((br[0] + br[2]) / 2 - 0.5, br[1] + 1),
            'legL': P((bbox('legL')[0] + bbox('legL')[2]) / 2, legs),
            'legR': P((bbox('legR')[0] + bbox('legR')[2]) / 2, legs),
            'feet': P(cx, h),
        }
        self.hand = {'armL': P((bl[0] + bl[2]) / 2, bl[3] - 1.5), 'armR': P((br[0] + br[2]) / 2, br[3] - 1.5)}
        if fix.get('noarms'):
            sh = neck + 3; ch_ = neck + (legs - neck) * 0.42
            self.piv['armL'] = P(cx - w * 0.22, sh); self.piv['armR'] = P(cx + w * 0.22, sh)
            self.hand = {'armL': P(cx - w * 0.3, ch_), 'armR': P(cx + w * 0.3, ch_)}
        self.unit = K  # 1 pixel original


def affine(layer, pivot, rot=0.0, dx=0.0, dy=0.0, sx=1.0, sy=1.0):
    """Transforma uma camada: escala e gira em torno de pivot, depois desloca."""
    if rot == 0 and sx == 1 and sy == 1:
        if dx == 0 and dy == 0: return layer
        return _shift(layer, dx, dy)
    a = math.radians(rot)
    ca, sa = math.cos(a), math.sin(a)
    px, py = pivot
    # inversa: q = pivot + S^-1 R^-1 (p - pivot - d)
    m00, m01 = ca / sx, sa / sx
    m10, m11 = -sa / sy, ca / sy
    tx = px - (m00 * (px + dx) + m01 * (py + dy))
    ty = py - (m10 * (px + dx) + m11 * (py + dy))
    return layer.transform(layer.size, Image.AFFINE, (m00, m01, tx, m10, m11, ty), resample=Image.BILINEAR)


def _shift(layer, dx, dy):
    out = Image.new('RGBA', layer.size)
    out.paste(layer, (int(round(dx)), int(round(dy))), layer)
    return out


def rotp(p, pivot, rot, dx=0, dy=0):
    a = math.radians(rot); x, y = p[0] - pivot[0], p[1] - pivot[1]
    return (pivot[0] + x * math.cos(a) - y * math.sin(a) + dx, pivot[1] + x * math.sin(a) + y * math.cos(a) + dy)


# ---------------------------------------------------------------- armas
def weapon_img(kind, col):
    """Desenha a arma em resolucao K com o cabo na origem apontando para baixo (+y)."""
    S = K
    W, H = 30 * S, 40 * S
    im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
    gx, gy = W // 2, 6 * S  # pega
    dark = OUTLINE
    def poly(pts, fill):
        d.polygon([(gx + x * S, gy + y * S) for x, y in pts], fill=fill, outline=dark)
    if kind in ('sword', 'leafblade', 'dagger', 'katana'):
        L = {'sword': 24, 'leafblade': 22, 'dagger': 13, 'katana': 28}[kind]
        wdt = {'sword': 2.2, 'leafblade': 2.6, 'dagger': 1.8, 'katana': 1.4}[kind]
        blade = {'sword': (225, 232, 245), 'leafblade': (120, 210, 90), 'dagger': (235, 220, 190), 'katana': (215, 225, 240)}[kind]
        # cabo
        d.rectangle((gx - 1 * S, gy - 4 * S, gx + 1 * S, gy + 1 * S), fill=(110, 70, 40), outline=dark)
        # guarda
        gc = (220, 180, 70) if kind != 'katana' else (40, 30, 40)
        d.rectangle((gx - 3.5 * S, gy + 1 * S, gx + 3.5 * S, gy + 2.6 * S), fill=gc, outline=dark)
        if kind == 'leafblade':
            pts = [(-wdt, 2.6), (-wdt * 1.4, L * 0.45), (0, L), (wdt * 1.4, L * 0.45), (wdt, 2.6)]
        elif kind == 'katana':
            pts = [(-wdt, 2.6), (-wdt + 0.8, L * 0.7), (1.6, L), (wdt + 0.6, L * 0.6), (wdt, 2.6)]
        else:
            pts = [(-wdt, 2.6), (-wdt, L - 3), (0, L), (wdt, L - 3), (wdt, 2.6)]
        poly(pts, blade)
        # brilho do fio
        d.line([(gx + 0.2 * S, gy + 4 * S), (gx + 0.2 * S, gy + (L - 4) * S)], fill=(255, 255, 255), width=max(1, S // 2))
        if kind == 'leafblade':
            d.line([(gx, gy + 3 * S), (gx, gy + (L - 2) * S)], fill=(60, 130, 50), width=max(1, S // 2))
    elif kind == 'greatsword':
        L, wdt = 33, 4.2
        d.rectangle((gx - 1.2 * S, gy - 6 * S, gx + 1.2 * S, gy + 1 * S), fill=(70, 50, 40), outline=dark)
        d.ellipse((gx - 2 * S, gy - 8 * S, gx + 2 * S, gy - 5 * S), fill=(230, 190, 80), outline=dark)
        d.rectangle((gx - 5 * S, gy + 1 * S, gx + 5 * S, gy + 3 * S), fill=(230, 190, 80), outline=dark)
        poly([(-wdt, 3), (-wdt, L - 4), (0, L), (wdt, L - 4), (wdt, 3)], (210, 218, 232))
        d.line([(gx, gy + 5 * S), (gx, gy + (L - 5) * S)], fill=(150, 160, 185), width=max(1, S // 2))
        d.line([(gx - 1.8 * S, gy + 5 * S), (gx - 1.8 * S, gy + (L - 6) * S)], fill=(255, 255, 255), width=max(1, S // 2))
    elif kind in ('waterstaff', 'magestaff'):
        wood = (90, 160, 230) if kind == 'waterstaff' else (95, 60, 40)
        d.rectangle((gx - 0.9 * S, gy - 4 * S, gx + 0.9 * S, gy + 17 * S), fill=wood, outline=dark)
        cy = gy + 21 * S
        if kind == 'waterstaff':
            # gota d'agua com anel dourado
            d.ellipse((gx - 3.6 * S, cy - 3 * S, gx + 3.6 * S, cy + 4 * S), fill=(110, 200, 255), outline=dark)
            d.polygon([(gx - 2.6 * S, cy + 2.5 * S), (gx + 2.6 * S, cy + 2.5 * S), (gx, cy + 8 * S)], fill=(110, 200, 255), outline=dark)
            d.ellipse((gx - 2.6 * S, cy - 1 * S, gx + 2.6 * S, cy + 4.6 * S), fill=(110, 200, 255))
            d.ellipse((gx - 1.8 * S, cy - 1.6 * S, gx - 0.2 * S, cy), fill=(235, 250, 255))
            d.rectangle((gx - 2.2 * S, cy - 4.4 * S, gx + 2.2 * S, cy - 2.6 * S), fill=(240, 200, 90), outline=dark)
        else:
            # cajado torto com gema vermelha presa por garras
            d.polygon([(gx - 4 * S, cy - 4 * S), (gx - 1 * S, cy - 3 * S), (gx, cy - 5 * S), (gx + 1 * S, cy - 3 * S), (gx + 4 * S, cy - 4 * S), (gx + 2 * S, cy)], fill=wood, outline=dark)
            d.ellipse((gx - 3 * S, cy - 2 * S, gx + 3 * S, cy + 4 * S), fill=(230, 50, 40), outline=dark)
            d.ellipse((gx - 1.8 * S, cy - 1 * S, gx - 0.2 * S, cy + 0.6 * S), fill=(255, 210, 190))
            d.line([(gx - 3 * S, cy + 3 * S), (gx - 4.5 * S, cy + 6 * S)], fill=wood, width=S)
            d.line([(gx + 3 * S, cy + 3 * S), (gx + 4.5 * S, cy + 6 * S)], fill=wood, width=S)
    elif kind == 'wand':
        d.rectangle((gx - 0.9 * S, gy - 3 * S, gx + 0.9 * S, gy + 15 * S), fill=(250, 240, 250), outline=dark)
        # coracao na ponta
        cy = gy + 19 * S
        r = 3.2 * S
        d.ellipse((gx - 2 * r + 2 * S, cy - r, gx + 2 * S, cy + r * 0.6), fill=(255, 110, 170), outline=dark)
        d.ellipse((gx - 2 * S, cy - r, gx + 2 * r - 2 * S, cy + r * 0.6), fill=(255, 110, 170), outline=dark)
        d.polygon([(gx - 2 * r + 2.4 * S, cy + 0.2 * S), (gx + 2 * r - 2.4 * S, cy + 0.2 * S), (gx, cy + 2.2 * r)], fill=(255, 110, 170))
        d.ellipse((gx - 2.2 * S, cy - 2.2 * S, gx - 0.6 * S, cy - 0.6 * S), fill=(255, 230, 245))
    elif kind == 'crook':
        d.rectangle((gx - 1 * S, gy - 6 * S, gx + 1 * S, gy + 20 * S), fill=(160, 110, 60), outline=dark)
        d.arc((gx - 0 * S, gy + 17 * S, gx + 8 * S, gy + 26 * S), 180, 360 + 90, fill=(160, 110, 60), width=2 * S)
        d.arc((gx - 0 * S, gy + 17 * S, gx + 8 * S, gy + 26 * S), 180, 360 + 90, fill=dark, width=max(1, S // 2))
        d.ellipse((gx - 2.4 * S, gy + 13 * S, gx + 2.4 * S, gy + 17 * S), fill=(255, 215, 90), outline=dark)
    elif kind == 'claw':
        for i in (-1, 0, 1):
            pts = [(i * 1.8 - 0.6, 1), (i * 2.6, 9), (i * 1.8 + 0.6, 1)]
            poly(pts, (230, 215, 255))
    elif kind == 'fist':
        d.ellipse((gx - 3.5 * S, gy - 1 * S, gx + 3.5 * S, gy + 6 * S), fill=(150, 200, 120), outline=dark)
        d.line([(gx - 1.5 * S, gy + 1 * S), (gx - 1.5 * S, gy + 4 * S)], fill=dark, width=max(1, S // 2))
        d.line([(gx + 1 * S, gy + 1 * S), (gx + 1 * S, gy + 4 * S)], fill=dark, width=max(1, S // 2))
    return im, (gx, gy)


def draw_weapon(canvas, wimg, grip, hand, angle):
    """Cola a arma girada com o cabo na mao. angle: graus, 0 = apontando para baixo."""
    r = wimg.rotate(-angle, resample=Image.BICUBIC, center=grip, expand=False)  # angle>0 = horario
    canvas.alpha_composite(r, (int(round(hand[0] - grip[0])), int(round(hand[1] - grip[1]))))


def smear(layer, center, r0, r1, a0, a1, col, alpha=200):
    """Rastro do golpe: faixa em arco de a0 a a1 (graus, 0 = direita, horario)."""
    d = ImageDraw.Draw(layer)
    n = 22
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        A0 = math.radians(a0 + (a1 - a0) * t0); A1 = math.radians(a0 + (a1 - a0) * t1)
        w = t1  # mais forte perto da arma
        ri = r1 - (r1 - r0) * w
        pts = [(center[0] + math.cos(A0) * r1, center[1] + math.sin(A0) * r1),
               (center[0] + math.cos(A1) * r1, center[1] + math.sin(A1) * r1),
               (center[0] + math.cos(A1) * ri, center[1] + math.sin(A1) * ri),
               (center[0] + math.cos(A0) * (r1 - (r1 - r0) * t0), center[1] + math.sin(A0) * (r1 - (r1 - r0) * t0))]
        d.polygon(pts, fill=col + (int(alpha * (0.15 + 0.85 * w)),))
    # borda branca brilhante
    pts = [(center[0] + math.cos(math.radians(a0 + (a1 - a0) * i / 20)) * r1, center[1] + math.sin(math.radians(a0 + (a1 - a0) * i / 20)) * r1) for i in range(21)]
    d.line(pts, fill=(255, 255, 255, alpha), width=K)


# ---------------------------------------------------------------- render de uma pose
def render(rig, pose, wimg=None, grip=None, fxcol=(255, 255, 255)):
    """pose: dict com chaves opcionais (ver anims). Retorna imagem final (OUT)."""
    g = lambda k, d=0.0: pose.get(k, d)
    side = pose.get('side', False)
    U = rig.unit
    body_dx, body_dy = g('bx') * U, g('by') * U
    body_rot = g('brot')
    bsx, bsy = g('bsx', 1.0), g('bsy', 1.0)
    feet = rig.piv['feet']
    char = Image.new('RGBA', (WC, HC))

    def body_t(layer, extra_rot=0.0, pivot=None, edx=0.0, edy=0.0):
        """aplica transformacao local e depois a do corpo inteiro (em torno dos pes)."""
        if pivot is not None and (extra_rot or edx or edy):
            layer = affine(layer, pivot, extra_rot, edx, edy)
        return affine(layer, feet, body_rot, body_dx, body_dy, bsx, bsy)

    # ordem de desenho
    if side:
        order = ['armL', 'legL', 'legR', 'torso', 'head', 'armR']
    elif pose.get('back'):
        order = ['legL', 'legR', 'armL', 'armR', 'torso', 'head']
    else:
        order = ['legL', 'legR', 'torso', 'armL', 'armR', 'head']
    front_arm = 'armR'
    weapon_layer = None
    if wimg is not None and pose.get('weapon') is not None and abs(pose['weapon']) > 100:
        pose = dict(pose, wbehind=True)
    if wimg is not None and pose.get('weapon') is not None and pose.get('wbehind'):
        wl = Image.new('RGBA', (WC, HC)); _weapon_into(wl, rig, pose, wimg, grip, body_t); char.alpha_composite(wl)
    for k in order:
        L = rig.layers[k]
        if k.startswith('leg'):
            dxk, dyk = g(k + 'x') * U, g(k + 'y') * U
            sy = g(k + 'sy', 1.0)
            L = affine(L, rig.piv[k], g(k + 'rot'), 0, 0, 1.0, sy)
            L = body_t(L, 0, rig.piv[k], dxk, dyk)
        elif k.startswith('arm'):
            L = body_t(L, -g(k + 'rot'), rig.piv[k], g(k + 'x') * U, g(k + 'y') * U)
        elif k == 'head':
            hp = rig.piv['head']
            L = affine(L, hp, g('hrot'), g('hx') * U, g('hy') * U, g('hsx', 1.0), 1.0)
            L = body_t(L)
        else:
            L = affine(L, rig.piv['torso'], g('trot'), g('tx') * U, g('ty') * U, g('tsx', 1.0), g('tsy', 1.0))
            L = body_t(L)
        char.alpha_composite(L)
    if wimg is not None and pose.get('weapon') is not None and not pose.get('wbehind'):
        wl = Image.new('RGBA', (WC, HC)); _weapon_into(wl, rig, pose, wimg, grip, body_t); char.alpha_composite(wl)
    # rotacao global (queda, esquiva)
    if g('grot') or g('gy') or g('gx') or g('lie'):
        center = (feet[0], feet[1] - rig.h * K / 2)
        drop = g('lie') * (rig.h - rig.w * 0.8) / 2
        char = affine(char, center, g('grot'), g('gx') * U, (g('gy') + drop) * U)
    # alfa limpo + contorno fino
    a = char.split()[3].point(lambda v: 255 if v > 110 else 0)
    char.putalpha(a)
    ol = a.filter(ImageFilter.MaxFilter(3))
    out = Image.new('RGBA', (WC, HC))
    out.paste(Image.new('RGBA', (WC, HC), OUTLINE), (0, 0), ol)
    out.alpha_composite(char)
    # efeitos (abaixo/acima)
    fx = Image.new('RGBA', (WC, HC))
    if pose.get('aura'):
        r = pose['aura']
        glow = Image.new('RGBA', (WC, HC)); dg = ImageDraw.Draw(glow)
        c = (feet[0], feet[1] - rig.h * K * 0.45)
        dg.ellipse((c[0] - r * U, c[1] - r * U * 1.3, c[0] + r * U, c[1] + r * U * 1.3), fill=fxcol + (90,))
        glow = glow.filter(ImageFilter.GaussianBlur(5 * U))
        under = Image.new('RGBA', (WC, HC)); under.alpha_composite(glow); under.alpha_composite(out); out = under
    if pose.get('smear'):
        s = pose['smear']
        c = rotp(rig.piv[front_arm], feet, body_rot, body_dx, body_dy)
        smear(fx, (c[0] + s.get('cx', 0) * U, c[1] + s.get('cy', 0) * U), s['r0'] * U, s['r1'] * U, s['a0'], s['a1'], fxcol, s.get('alpha', 190))
        fx = fx.filter(ImageFilter.GaussianBlur(U * 0.4))
    if pose.get('sparkle'):
        d = ImageDraw.Draw(fx)
        for (sx_, sy_, rr) in pose['sparkle']:
            x0, y0 = feet[0] + sx_ * U, feet[1] + sy_ * U
            d.polygon([(x0, y0 - rr * U), (x0 + rr * U * 0.3, y0), (x0, y0 + rr * U), (x0 - rr * U * 0.3, y0)], fill=(255, 255, 255, 230))
            d.polygon([(x0 - rr * U, y0), (x0, y0 + rr * U * 0.3), (x0 + rr * U, y0), (x0, y0 - rr * U * 0.3)], fill=fxcol + (230,))
    if pose.get('smear_under'):
        under = Image.new('RGBA', (WC, HC)); under.alpha_composite(fx); under.alpha_composite(out); out = under
    else:
        out.alpha_composite(fx)
    return out.resize((CW, CH), Image.LANCZOS)


def _weapon_into(layer, rig, pose, wimg, grip, body_t):
    arm = 'armR'
    hand = rig.hand[arm]
    hand = rotp(hand, rig.piv[arm], -pose.get(arm + 'rot', 0), pose.get(arm + 'x', 0) * rig.unit, pose.get(arm + 'y', 0) * rig.unit)
    feet = rig.piv['feet']
    hand = rotp(hand, feet, pose.get('brot', 0), pose.get('bx', 0) * rig.unit, pose.get('by', 0) * rig.unit)
    hand = (feet[0] + (hand[0] - feet[0]) * pose.get('bsx', 1.0), feet[1] + (hand[1] - feet[1]) * pose.get('bsy', 1.0))
    draw_weapon(layer, wimg, grip, hand, -pose['weapon'] + pose.get('brot', 0))


# ---------------------------------------------------------------- animacoes
def S(t): return math.sin(2 * math.pi * t)
def C(t): return math.cos(2 * math.pi * t)
def ease(t): return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t


def blend(p0, p1, t):
    out = {}
    for k in set(p0) | set(p1):
        a, b = p0.get(k), p1.get(k)
        if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
            out[k] = lerp(a, b, t)
        elif isinstance(a, (int, float)) and b is None and not isinstance(a, bool):
            out[k] = lerp(a, 1.0 if k.endswith(('sx', 'sy')) else 0.0, t)
        elif isinstance(b, (int, float)) and a is None and not isinstance(b, bool):
            out[k] = lerp(1.0 if k.endswith(('sx', 'sy')) else 0.0, b, t)
        else:
            out[k] = b if t >= 0.5 and b is not None else (a if a is not None else b)
    return out


def anim_defs(kind):
    """Retorna {nome_anim: {dir: [poses]}} e taxas. dir: f (frente), s (lado), b (costas)."""
    A = {}
    rest_w = {'sword': 25, 'katana': 25, 'leafblade': 25, 'dagger': 20, 'wand': 15, 'crook': 10, 'claw': 0, 'fist': 0, 'waterstaff': 12, 'magestaff': 12, 'greatsword': 30}[kind]
    wpose = (lambda ang: ang) if kind not in ('claw', 'fist') else (lambda ang: ang)

    def idle(side=False, back=False):
        fr = []
        for i in range(4):
            t = i / 4
            fr.append({'side': side, 'back': back, 'tsy': 1 + 0.025 * (S(t) * 0.5 + 0.5), 'hy': -0.5 * (S(t) * 0.5 + 0.5),
                       'armLrot': 2 * S(t), 'armRrot': -2 * S(t) - (8 if side else 0),
                       'hx': 1.2 if side else 0, 'bsx': 0.9 if side else 1, 'weapon': rest_w if not back else None, 'wbehind': side})
        return fr

    def walk(run=False, side=False, back=False):
        fr = []
        n = 6
        amp = 1.5 if run else 1.0
        for i in range(n):
            t = i / n
            s, c = S(t), C(t)
            p = {'side': side, 'back': back, 'bsx': 0.9 if side else 1, 'hx': 1.2 if side else 0,
                 'by': -abs(s) * (1.6 if run else 0.9), 'hy': 0.3 * abs(c), 'hrot': 2 * s * amp if not side else 0}
            if side:
                p.update({'legLx': -s * 3.0 * amp, 'legRx': s * 3.0 * amp, 'legLy': -max(0, -s) * 1.6 * amp, 'legRy': -max(0, s) * 1.6 * amp,
                          'legLrot': s * 14 * amp, 'legRrot': -s * 14 * amp,
                          'armLrot': -s * 26 * amp, 'armRrot': s * 26 * amp - 6, 'brot': 5 if run else 2})
            else:
                p.update({'legLy': -max(0, s) * 2.2 * amp, 'legRy': -max(0, -s) * 2.2 * amp,
                          'legLsy': 1 - max(0, s) * 0.12, 'legRsy': 1 - max(0, -s) * 0.12,
                          'armLrot': s * 10 * amp, 'armRrot': s * 10 * amp, 'armLy': -max(0, -s) * 0.6, 'armRy': -max(0, s) * 0.6,
                          'trot': s * 1.5, 'bx': s * 0.5})
            p['weapon'] = None if back else (rest_w + (p.get('armRrot', 0)))
            p['wbehind'] = side
            fr.append(p)
        return fr

    A['idle'] = {'f': idle(), 's': idle(side=True), 'b': idle(back=True)}
    A['walk'] = {'f': walk(), 's': walk(side=True), 'b': walk(back=True)}
    A['run'] = {'f': walk(True), 's': walk(True, side=True), 'b': walk(True, back=True)}

    # ---- golpes (lado = arma para a direita; frente = golpe atravessando o corpo)
    melee = kind not in ('wand', 'crook', 'waterstaff', 'magestaff')
    big = kind in ('crook', 'magestaff')

    def atk(keys, side=True):
        out = []
        for k in keys:
            p = {'side': side, 'bsx': 0.9 if side else 1, 'hx': 1.2 if side else 0}
            p.update(k)
            out.append(p)
        return out

    sm = lambda a0, a1, r0=6, r1=26, **kw: dict({'r0': r0, 'r1': r1, 'a0': a0, 'a1': a1}, **kw)
    # combo 1: corte horizontal de cima-tras para baixo-frente
    a1s = atk([
        {'armRrot': -150, 'weapon': -150, 'brot': -6, 'bx': -1, 'bsy': 0.96, 'armLrot': 20, 'wbehind': True},
        {'armRrot': -40, 'weapon': -30, 'brot': 4, 'bx': 1.5, 'smear': sm(-150, -30), 'armLrot': -10},
        {'armRrot': 40, 'weapon': 60, 'brot': 8, 'bx': 2.5, 'bsx': 0.95, 'smear': sm(-120, 50, alpha=170), 'legRx': 2, 'legLx': -1.5},
        {'armRrot': 55, 'weapon': 80, 'brot': 6, 'bx': 2.0, 'legRx': 2, 'legLx': -1.5},
        {'armRrot': 25, 'weapon': 45, 'brot': 2, 'bx': 1.0},
    ])
    # combo 2: corte ascendente (de baixo para cima)
    a2s = atk([
        {'armRrot': 60, 'weapon': 90, 'brot': 5, 'bsy': 0.95, 'by': 0.8, 'legRx': 1.5},
        {'armRrot': -30, 'weapon': -20, 'brot': -2, 'bx': 1.5, 'smear': sm(80, -60)},
        {'armRrot': -120, 'weapon': -140, 'brot': -8, 'bx': 2.0, 'by': -1, 'smear': sm(90, -130, alpha=170), 'armLrot': 25},
        {'armRrot': -135, 'weapon': -160, 'brot': -7, 'bx': 1.5, 'by': -0.6, 'wbehind': True},
        {'armRrot': -60, 'weapon': -50, 'brot': -2, 'bx': 0.8},
    ])
    # combo 3: golpe pesado com salto e corte vertical
    a3s = atk([
        {'armRrot': -160, 'weapon': -175, 'brot': -10, 'bsy': 0.9, 'by': 1, 'armLrot': -30, 'wbehind': True},
        {'armRrot': -170, 'weapon': -185, 'brot': -6, 'by': -6, 'bsy': 1.06, 'armLrot': -40, 'legLy': -1, 'legRy': -2, 'wbehind': True},
        {'armRrot': -60, 'weapon': -50, 'brot': 6, 'by': -4, 'bx': 2, 'smear': sm(-175, -50, r1=30)},
        {'armRrot': 50, 'weapon': 80, 'brot': 14, 'bx': 3.5, 'by': 0, 'bsy': 0.92, 'smear': sm(-160, 70, r1=30, alpha=210), 'legRx': 2.5, 'legLx': -2, 'sparkle': [(16, -4, 3)]},
        {'armRrot': 60, 'weapon': 85, 'brot': 12, 'bx': 3, 'bsy': 0.94, 'legRx': 2.5, 'legLx': -2},
        {'armRrot': 25, 'weapon': 45, 'brot': 3, 'bx': 1},
    ])
    # versoes de frente: braco cruza o corpo
    def front_of(seq):
        out = []
        for p in seq:
            q = {k: v for k, v in p.items() if k not in ('side', 'bsx', 'hx', 'bx', 'legRx', 'legLx')}
            q['side'] = False
            q['brot'] = p.get('brot', 0) * 0.4
            q['by'] = p.get('by', 0) + abs(p.get('bx', 0)) * 0.3
            q['legLy'] = p.get('legLy', 0); q['legRy'] = p.get('legRy', 0)
            out.append(q)
        return out
    A['attack1'] = {'s': a1s, 'f': front_of(a1s)}
    A['attack2'] = {'s': a2s, 'f': front_of(a2s)}
    A['attack3'] = {'s': a3s, 'f': front_of(a3s)}
    if not melee:
        # magos: ataques sao "lancamentos" com a varinha, rastro menor e brilhos
        for nm in ('attack1', 'attack2', 'attack3'):
            for d in A[nm]:
                for p in A[nm][d]:
                    if 'smear' in p: p['smear'] = dict(p['smear'], r0=10, r1=22 if not big else 28, alpha=130); p['sparkle'] = [(14, -30, 2.5), (20, -18, 1.8)]

    # especial: concentra energia e libera
    sp = []
    for i in range(6):
        t = i / 5
        if i < 3:
            sp.append({'armLrot': -30 - 40 * t * 2, 'armRrot': 30 + 40 * t * 2, 'weapon': rest_w + 30 + 80 * t * 2, 'bsy': 0.94 + 0.02 * i, 'aura': 6 + i * 3, 'hy': 0.5,
                       'sparkle': [(-10 + i * 4, -50 + i * 3, 1.5 + i * 0.5)]})
        else:
            k = i - 3
            sp.append({'armLrot': -150, 'armRrot': 150, 'weapon': 190, 'by': -2 + k * 0.6, 'bsy': 1.05 - k * 0.02, 'aura': 16 - k * 3,
                       'sparkle': [(-16, -46, 3 - k * 0.6), (14, -56, 2.5 - k * 0.5), (0, -66, 2)], 'hy': -0.6})
    A['special'] = {'f': sp}
    A['defend'] = {
        'f': [{'armLrot': -50, 'armRrot': 70, 'weapon': 95, 'bsy': 0.93, 'by': 0.8, 'hy': 0.6},
              {'armLrot': -52, 'armRrot': 72, 'weapon': 97, 'bsy': 0.92, 'by': 1.0, 'hy': 0.8}],
        's': [{'side': True, 'bsx': 0.9, 'hx': 1.2, 'armRrot': -95, 'weapon': -170, 'armLrot': -60, 'bsy': 0.93, 'by': 0.8, 'brot': -3, 'legLx': -1.5, 'legRx': 1.5},
              {'side': True, 'bsx': 0.9, 'hx': 1.2, 'armRrot': -97, 'weapon': -172, 'armLrot': -62, 'bsy': 0.92, 'by': 1.0, 'brot': -3, 'legLx': -1.5, 'legRx': 1.5}],
    }
    # esquiva: agacha, mergulha girando e levanta
    A['dodge'] = {'s': [
        {'side': True, 'bsx': 0.9, 'bsy': 0.85, 'by': 1.5, 'brot': 10, 'armRrot': 40, 'armLrot': 40, 'weapon': 70},
        {'side': True, 'bsx': 0.9, 'grot': 80, 'gy': 12, 'bsy': 0.8, 'armRrot': 60, 'armLrot': 60, 'legLrot': -40, 'legRrot': -40},
        {'side': True, 'bsx': 0.9, 'grot': 190, 'gy': 14, 'gx': 2, 'bsy': 0.8, 'armRrot': 90, 'armLrot': 90, 'legLrot': -50, 'legRrot': -50},
        {'side': True, 'bsx': 0.9, 'grot': 300, 'gy': 10, 'bsy': 0.85, 'armRrot': 40, 'armLrot': 40},
        {'side': True, 'bsx': 0.9, 'bsy': 0.9, 'by': 1, 'brot': 6, 'armRrot': 20, 'weapon': 40},
    ]}
    A['hurt'] = {
        'f': [{'brot': -10, 'bx': -1.5, 'hy': -1, 'hrot': -8, 'armLrot': 35, 'armRrot': -35, 'bsy': 1.03, 'weapon': rest_w - 30},
              {'brot': -6, 'bx': -1, 'hrot': -4, 'armLrot': 20, 'armRrot': -20, 'weapon': rest_w - 15, 'bsy': 0.97},
              {'brot': -2, 'armLrot': 6, 'armRrot': -6, 'weapon': rest_w}],
        's': [{'side': True, 'bsx': 0.9, 'hx': 0.6, 'brot': -14, 'bx': -2, 'hrot': -10, 'armLrot': -50, 'armRrot': -40, 'weapon': -40},
              {'side': True, 'bsx': 0.9, 'hx': 0.8, 'brot': -8, 'bx': -1, 'hrot': -5, 'armLrot': -25, 'armRrot': -20, 'weapon': -5},
              {'side': True, 'bsx': 0.9, 'hx': 1.2, 'brot': -2, 'weapon': rest_w}],
    }
    A['fall'] = {'f': [
        {'brot': -12, 'bsy': 0.95, 'armLrot': 40, 'armRrot': -40, 'hrot': -10},
        {'grot': -40, 'lie': 0.4, 'bsy': 0.92, 'armLrot': 60, 'armRrot': -10, 'hrot': -14},
        {'grot': -82, 'lie': 0.95, 'armLrot': 80, 'armRrot': 10, 'hrot': -8},
        {'grot': -90, 'lie': 1.0, 'gy': 0.5, 'armLrot': 85, 'armRrot': 15, 'hrot': -6, 'bsy': 0.98},
    ]}
    A['jump'] = {'f': [
        {'bsy': 0.88, 'by': 1.5, 'armLrot': 20, 'armRrot': -20, 'weapon': rest_w},
        {'by': -8, 'bsy': 1.06, 'armLrot': -60, 'armRrot': 60, 'legLy': -1.5, 'legRy': -1.5, 'weapon': rest_w + 60},
        {'by': -3, 'bsy': 1.0, 'armLrot': -20, 'armRrot': 20, 'weapon': rest_w + 20},
    ]}
    A['interact'] = {
        'f': [{'armRrot': -70, 'armRy': -0.5, 'bsy': 0.98, 'hy': 0.6}, {'armRrot': -95, 'bsy': 0.97, 'hy': 1, 'by': 0.4}, {'armRrot': -80, 'hy': 0.8}, {'armRrot': -20}],
        's': [{'side': True, 'bsx': 0.9, 'hx': 1.4, 'armRrot': -70, 'brot': 4}, {'side': True, 'bsx': 0.9, 'hx': 1.6, 'armRrot': -88, 'brot': 6, 'bx': 1},
              {'side': True, 'bsx': 0.9, 'hx': 1.4, 'armRrot': -75, 'brot': 4}, {'side': True, 'bsx': 0.9, 'hx': 1.2, 'armRrot': -20}],
    }
    for nm in ('idle', 'walk', 'run', 'hurt', 'fall', 'jump', 'interact', 'dodge'):
        for d in A[nm]:
            for p in A[nm][d]:
                p['weapon'] = None
    if kind in ('claw', 'fist'):
        for nm in A:
            for d in A[nm]:
                for p in A[nm][d]:
                    if p.get('weapon') is not None and nm not in ('attack1', 'attack2', 'attack3', 'special'):
                        p['weapon'] = None
    return A


RATES = {'idle': (4, True), 'walk': (10, True), 'run': (14, True), 'attack1': (18, False), 'attack2': (18, False),
         'attack3': (17, False), 'special': (11, False), 'defend': (4, True), 'dodge': (14, False), 'hurt': (12, False),
         'fall': (8, False), 'jump': (9, False), 'interact': (11, False)}


# ---------------------------------------------------------------- empacotamento
def pack(frames):
    """frames: [(nome, img)] -> atlas, {nome: [x,y,w,h,ox,oy]} (recorte com deslocamento)."""
    items = []
    for name, im in frames:
        bb = im.getbbox() or (0, 0, 1, 1)
        bb = (max(0, bb[0] - 1), max(0, bb[1] - 1), min(im.width, bb[2] + 1), min(im.height, bb[3] + 1))
        items.append((name, im.crop(bb), bb[0], bb[1]))
    # empacota em prateleiras ordenadas por altura
    items.sort(key=lambda it: -it[1].height)
    total = sum(it[1].width * it[1].height for it in items)
    W = 1024
    while True:
        x = y = sh = 0; pos = {}
        for name, im, ox, oy in items:
            if x + im.width > W: x = 0; y += sh + 1; sh = 0
            pos[name] = (x, y); x += im.width + 1; sh = max(sh, im.height)
        H = y + sh
        if H <= W * 1.6 or W >= 4096: break
        W += 256
    atlas = Image.new('RGBA', (W, H))
    meta = {}
    for name, im, ox, oy in items:
        px_, py_ = pos[name]
        atlas.paste(im, (px_, py_))
        meta[name] = [px_, py_, im.width, im.height, ox, oy]
    return atlas, meta


def build(frames_dir, preview=None):
    os.makedirs(os.path.join(ROOT, 'assets/sprites'), exist_ok=True)
    all_meta = {}
    anim_table = None
    only = os.environ.get('ONLY')
    for ch in CHARS:
        if only and ch not in only.split(','):
            continue
        src = Image.open(f'{frames_dir}/{ch}_idle_0.png')
        base = src.convert('RGBA') if ch in TRIO else clean(src)
        back = make_back(base)
        rig_f, rig_b = Rig(base, fix=RIG_FIX.get(ch)), Rig(back, fix=RIG_FIX.get(ch))
        kind, fxc = WEAPON[ch]
        wimg, grip = weapon_img(kind, fxc)
        defs = anim_defs(kind)
        frames = []
        table = {}
        for an, dirs in defs.items():
            table[an] = {'rate': RATES[an][0], 'loop': RATES[an][1]}
            for d, poses in dirs.items():
                names = []
                for i, p in enumerate(poses):
                    rig = rig_b if d == 'b' else rig_f
                    if d == 'b': p = dict(p, back=True)
                    w_ = wimg if p.get('weapon') is not None else None
                    im = render(rig, p, w_, grip, fxc)
                    nm = f'{an}_{d}{i}'
                    frames.append((nm, im)); names.append(nm)
                table[an][d] = names
        atlas, meta = pack(frames)
        atlas = atlas.quantize(256, method=Image.FASTOCTREE, dither=Image.NONE)
        atlas.save(os.path.join(ROOT, f'assets/sprites/{ch}.png'), optimize=True)
        all_meta[ch] = meta
        anim_table = table
        print(ch, atlas.size, len(frames), 'quadros', 'pescoco', rig_f.neck, 'pernas', rig_f.legs, '/', rig_f.h)
        if preview:
            os.makedirs(preview, exist_ok=True)
            bg = (92, 150, 82, 255)
            for an in table:
                for d in ('f', 's', 'b'):
                    if d not in table[an]: continue
                    ims = []
                    for nm in table[an][d]:
                        fr = dict(frames)[nm]; c = Image.new('RGBA', fr.size, bg); c.alpha_composite(fr); ims.append(c.convert('RGB'))
                    ims[0].save(f'{preview}/{ch}_{an}_{d}.gif', save_all=True, append_images=ims[1:], duration=int(1000 / table[an]['rate']), loop=0)
            # folha de contato
            names = [nm for an in table for d in ('f', 's', 'b') if d in table[an] for nm in table[an][d]]
            cols = 14; rows = (len(names) + cols - 1) // cols
            sheet = Image.new('RGBA', (cols * CW // 2, rows * CH // 2), bg)
            fd = dict(frames)
            for i, nm in enumerate(names):
                sheet.alpha_composite(fd[nm].resize((CW // 2, CH // 2), Image.LANCZOS), ((i % cols) * CW // 2, (i // cols) * CH // 2))
            sheet.save(f'{preview}/{ch}_sheet.png')
    layout = {'cellW': CW, 'cellH': CH, 'frames': all_meta, 'anims': anim_table, 'version': 2}
    # preserva personagens importados de folhas prontas (tools/import_sheet.py)
    ap = os.path.join(ROOT, 'assets/sprites/atlas.json')
    if os.path.exists(ap):
        prev = json.load(open(ap))
        for ch, fr in prev.get('frames', {}).items():
            if ch not in all_meta: layout['frames'][ch] = fr
        for k in ('charAnims', 'fx'):
            if prev.get(k): layout[k] = prev[k]
    json.dump(layout, open(os.path.join(ROOT, 'assets/sprites/atlas.json'), 'w'))
    old = os.path.join(ROOT, 'assets/sprites/layout.json')
    if os.path.exists(old): os.remove(old)
    embed(layout)


def embed(layout=None):
    if layout is None:
        layout = json.load(open(os.path.join(ROOT, 'assets/sprites/atlas.json')))
    out = ['// GERADO por tools/animate_sprites.py - nao editar a mao.',
           '// Atlas de animacao dos personagens + retratos em base64 (abre ate via file://)',
           'window.RPG = window.RPG || {};',
           'RPG.SPRITE_LAYOUT = ' + json.dumps(layout, separators=(',', ':')) + ';',
           'RPG.SPRITE_DATA = {};', 'RPG.PORTRAIT_DATA = {};', 'RPG.FX_DATA = {};']
    for ch in layout['frames']:
        for kind, folder in (('SPRITE_DATA', 'sprites'), ('PORTRAIT_DATA', 'portraits')):
            b = open(os.path.join(ROOT, f'assets/{folder}/{ch}.png'), 'rb').read()
            out.append(f'RPG.{kind}.{ch} = "data:image/png;base64,{base64.b64encode(b).decode()}";')
    for key, rel in layout.get('fx', {}).items():   # texturas de efeito vindas de folhas importadas
        b = open(os.path.join(ROOT, rel), 'rb').read()
        out.append(f'RPG.FX_DATA.{key} = "data:image/png;base64,{base64.b64encode(b).decode()}";')
    open(os.path.join(ROOT, 'js/data/spriteData.js'), 'w').write('\n'.join(out) + '\n')


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--embed-only':
        embed()
    else:
        prev = None
        if '--preview' in args:
            i = args.index('--preview'); prev = args[i + 1]; del args[i:i + 2]
        build(args[0], prev)
