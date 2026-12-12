#!/usr/bin/env python3
"""Converte as imagens de cenário enviadas (assets/source/arenas/*) para o formato do jogo.

- JPG: copiado como está para assets/arenas/<id>.jpg.
- GIF animado: todos os quadros (já compostos) vão para uma grade em assets/arenas/<id>.png,
  sem alterar os pixels; o jogo anima a grade no tempo original de cada quadro.
Gera js/data/arenas-imagens.js com o tamanho, número de quadros e duração de cada um.

Uso: python3 tools/converter_arenas.py      (requer pillow)
"""
import glob, json, os, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets/source/arenas')
OUT = os.path.join(ROOT, 'assets/arenas')
LARG_MAX = 4096  # largura máxima da grade (limite seguro de textura em celulares)


def main():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for f in sorted(glob.glob(os.path.join(SRC, '*'))):
        nome, ext = os.path.splitext(os.path.basename(f))
        im = Image.open(f)
        n = getattr(im, 'n_frames', 1)
        w, h = im.size
        if n == 1:
            destino = nome + ext.lower()
            shutil.copyfile(f, os.path.join(OUT, destino))
            meta[nome] = {'src': 'assets/arenas/' + destino, 'w': w, 'h': h, 'n': 1, 'colunas': 1, 'ms': 0}
            continue
        colunas = max(1, LARG_MAX // w)
        linhas = (n + colunas - 1) // colunas
        grade = Image.new('RGB', (w * min(n, colunas), h * linhas))
        duracoes = []
        for i in range(n):
            im.seek(i)
            duracoes.append(im.info.get('duration') or 100)
            grade.paste(im.convert('RGB'), ((i % colunas) * w, (i // colunas) * h))
        # GIF tem no máximo 256 cores por quadro: tenta salvar com paleta (arquivo menor, mesmos pixels)
        cores = grade.getcolors(256)
        if cores is not None:
            grade = grade.quantize(colors=len(cores), method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE)
        destino = nome + '.png'
        grade.save(os.path.join(OUT, destino), optimize=True)
        meta[nome] = {'src': 'assets/arenas/' + destino, 'w': w, 'h': h, 'n': n, 'colunas': colunas,
                      'ms': round(sum(duracoes) / n)}
    with open(os.path.join(ROOT, 'js/data/arenas-imagens.js'), 'w') as fh:
        fh.write('// Gerado por tools/converter_arenas.py - nao editar a mao.\n')
        fh.write('window.ARENA_IMAGENS = ' + json.dumps(meta, ensure_ascii=False, indent=1) + ';\n')
    for k, v in meta.items():
        print(k, v, os.path.getsize(os.path.join(ROOT, v['src'])) // 1024, 'KB')


if __name__ == '__main__':
    main()
