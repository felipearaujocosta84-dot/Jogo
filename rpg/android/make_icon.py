#!/usr/bin/env python3
"""Gera o icone do app (res/drawable-*/ic_launcher.png) a partir de um retrato do jogo."""
import sys, os
from PIL import Image, ImageDraw

src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'portraits', 'hero.png')
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), 'res')
face = Image.open(src).convert('RGBA')
for name, size in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    S = size * 4
    bg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(bg)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=S // 5, fill=(43, 29, 56, 255), outline=(255, 216, 77, 255), width=S // 24)
    f = face.copy(); f.thumbnail((int(S * 0.86), int(S * 0.86)), Image.LANCZOS)
    bg.alpha_composite(f, ((S - f.width) // 2, (S - f.height) // 2 + S // 40))
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=S // 5, fill=255)
    bg.putalpha(Image.composite(bg.getchannel('A'), mask, mask))
    os.makedirs(os.path.join(out, 'drawable-' + name), exist_ok=True)
    bg.resize((size, size), Image.LANCZOS).save(os.path.join(out, 'drawable-' + name, 'ic_launcher.png'))
print('icone gerado')
