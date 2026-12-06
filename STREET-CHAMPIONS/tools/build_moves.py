#!/usr/bin/env python3
"""Separa a folha de movimentos (tools/source/moves_sheet.png) por personagem e categoria.

Uso: python3 tools/build_moves.py
Saída, por personagem: assets/characters/<id>/moves/<categoria>.png + moves/index.json
  - cada tira tem células do mesmo tamanho; poses alinhadas pelos pés (base) e centralizadas; efeitos centralizados;
  - fundo (névoa colorida semitransparente da folha) removido.
As poses desta folha são REFERÊNCIA de produção: o traço e a resolução (~90 px de altura) são diferentes dos quadros
originais dos lutadores, então não substituem os desenhos do jogo. Os efeitos ("fx") entram no jogo pelo
tools/build_sprites.py (atlas effects.png de cada personagem). As tiras não vão para o APK.
"""
import json, os, numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATS = ['combate', 'socos', 'chutes', 'aereos', 'defesa', 'esquivas', 'especiais', 'projeteis', 'impactos', 'finalizacoes']
UP = 2   # ampliação das tiras de referência


def load():
    cfg = json.load(open(os.path.join(ROOT, 'tools/moves_config.json')))
    sheet = np.array(Image.open(os.path.join(ROOT, 'tools/source', cfg['sheet'])).convert('RGBA'))
    return cfg, sheet


def clean(sheet, panel, box, floor=70, keep=0.06):
    """Recorta [x0,y0,x1,y1] (local do painel), tira a névoa de fundo e pedaços de vizinhos."""
    x0, y0 = panel
    c = sheet[box[1] + y0:box[3] + y0, box[0] + x0:box[2] + x0].astype(float)
    al = np.clip((c[..., 3] - floor) * 255 / (255 - floor), 0, 255)
    m = al > 30
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        al[~np.isin(lab, 1 + np.where(sz >= sz.max() * keep)[0])] = 0
    c[..., 3] = al
    ys, xs = np.where(al > 20)
    return c[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.uint8)


def main():
    cfg, sheet = load()
    for cid, ch in cfg['chars'].items():
        panel = cfg['panels'][cid]
        items = {c: [] for c in CATS}
        for cat, poses in ch.get('poses', {}).items():
            for name, box in poses.items():
                items[cat].append((name, 'pose', clean(sheet, panel, box, keep=0.15), box))
        for name, (cat, box) in ch.get('fx', {}).items():
            items[cat].append((name, 'fx', clean(sheet, panel, box), box))
        out = os.path.join(ROOT, 'assets/characters', cid, 'moves'); os.makedirs(out, exist_ok=True)
        index = {'fonte': cfg['sheet'], 'painel': panel, 'ampliacao': UP,
                 'nota': 'poses = referência (traço/resolução diferentes dos quadros do jogo); fx = efeitos usados no jogo',
                 'categorias': {}}
        for cat in CATS:
            lst = items[cat]
            index['categorias'][cat] = [{'nome': n, 'tipo': k, 'caixa': b, 'uso': 'efeito no jogo' if k == 'fx' else 'referência'} for n, k, _, b in lst]
            if not lst: continue
            cw = max(a.shape[1] for _, _, a, _ in lst) * UP + 8; chh = max(a.shape[0] for _, _, a, _ in lst) * UP + 8
            strip = Image.new('RGBA', (cw * len(lst), chh), (0, 0, 0, 0))
            for i, (n, k, a, _) in enumerate(lst):
                im = Image.fromarray(a).convert('RGBa').resize((a.shape[1] * UP, a.shape[0] * UP), Image.LANCZOS).convert('RGBA')
                y = chh - 4 - im.height if k == 'pose' else (chh - im.height) // 2   # poses pelos pés, efeitos centrados
                strip.alpha_composite(im, (i * cw + (cw - im.width) // 2, y))
            strip.save(os.path.join(out, cat + '.png'), optimize=True)
            index['categorias'][cat + '_celula'] = [cw, chh]
        json.dump(index, open(os.path.join(out, 'index.json'), 'w'), indent=1, ensure_ascii=False)
        print(cid, {c: len(v) for c, v in items.items() if v})


if __name__ == '__main__':
    main()
