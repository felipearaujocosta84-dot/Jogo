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
# Ajustes por cenário (para caber na memória do celular sem mudar o desenho):
#   corte  = (esq, topo, dir, base) em pixels da imagem enviada (tira as faixas pretas de "cinema")
#   reduz  = divisor de tamanho. Inteiro: o GIF é pixel art ampliada N vezes e volta ao tamanho original
#            (vizinho mais próximo, sem perder nada). Com "suave": redução com média (GIF já reamostrado).
#   passo  = usa 1 a cada N quadros do GIF (a duração de cada quadro é multiplicada por N)
#   ms     = duração do quadro quando o GIF não informa
AJUSTES = {
    'ponte': dict(corte=(0, 32, 800, 418), reduz=2),
    'geleira': dict(reduz=6, ms=100),
    'ruinas': dict(reduz=3, passo=2),
    'portao': dict(reduz=2, suave=True, passo=3),
}


def main():
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for f in sorted(glob.glob(os.path.join(SRC, '*'))):
        nome, ext = os.path.splitext(os.path.basename(f))
        im = Image.open(f)
        aj = AJUSTES.get(nome, {})
        n = getattr(im, 'n_frames', 1)
        passo = aj.get('passo', 1)

        def preparar(q):
            q = q.convert('RGB')
            if 'corte' in aj: q = q.crop(aj['corte'])
            r = aj.get('reduz', 1)
            if r > 1:
                q = q.resize((q.width // r, q.height // r), Image.BOX if aj.get('suave') else Image.NEAREST)
            return q
        w, h = preparar(im).size
        if n == 1 and not aj:
            destino = nome + ext.lower()
            shutil.copyfile(f, os.path.join(OUT, destino))
            meta[nome] = {'src': 'assets/arenas/' + destino, 'w': w, 'h': h, 'n': 1, 'colunas': 1, 'ms': 0}
            continue
        if n == 1:
            destino = nome + '.png'
            preparar(im).save(os.path.join(OUT, destino), optimize=True)
            meta[nome] = {'src': 'assets/arenas/' + destino, 'w': w, 'h': h, 'n': 1, 'colunas': 1, 'ms': 0}
            continue
        quadros = list(range(0, n, passo))
        n = len(quadros)
        colunas = max(1, LARG_MAX // w)
        linhas = (n + colunas - 1) // colunas
        grade = Image.new('RGB', (w * min(n, colunas), h * linhas))
        duracoes = []
        for k, i in enumerate(quadros):
            im.seek(i)
            duracoes.append((im.info.get('duration') or aj.get('ms', 100)) * passo)
            grade.paste(preparar(im), ((k % colunas) * w, (k // colunas) * h))
        # GIF tem no máximo 256 cores por quadro: tenta salvar com paleta (arquivo menor, mesmos pixels)
        cores = grade.getcolors(256)
        if cores is not None:
            grade = grade.quantize(colors=len(cores), method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE)
        if aj.get('suave'):  # muitas cores (reamostrado): JPG fica bem menor
            destino = nome + '.jpg'
            grade.save(os.path.join(OUT, destino), quality=88)
        else:
            destino = nome + '.png'
            grade.save(os.path.join(OUT, destino), optimize=True)
        meta[nome] = {'src': 'assets/arenas/' + destino, 'w': w, 'h': h, 'n': n, 'colunas': colunas,
                      'ms': round(sum(duracoes) / n)}
    # miniaturas (1º quadro) para a tela de arenas: o cenário inteiro só carrega quando é usado
    for nome, v in meta.items():
        g = Image.open(os.path.join(ROOT, v['src'])).convert('RGB').crop((0, 0, v['w'], v['h']))
        g.thumbnail((320, 320), Image.BOX)
        g.save(os.path.join(OUT, nome + '_mini.jpg'), quality=85)
        v['mini'] = 'assets/arenas/' + nome + '_mini.jpg'
    with open(os.path.join(ROOT, 'js/data/arenas-imagens.js'), 'w') as fh:
        fh.write('// Gerado por tools/converter_arenas.py - nao editar a mao.\n')
        fh.write('window.ARENA_IMAGENS = ' + json.dumps(meta, ensure_ascii=False, indent=1) + ';\n')
    for k, v in meta.items():
        print(k, v, os.path.getsize(os.path.join(ROOT, v['src'])) // 1024, 'KB')


if __name__ == '__main__':
    main()
