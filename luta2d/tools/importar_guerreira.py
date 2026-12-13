#!/usr/bin/env python3
"""Importa a Guerreira (pacote "adicionar-no-jogo-android") para o formato do jogo.

Entrada: assets/source/guerreira/*.png + animacoes.json (folhas 224x256 por quadro, pés em y=246,
olhando para a direita). Nenhum sprite é redesenhado: cada quadro é recortado da folha, aparado e
reduzido à metade (filtro de média) para ficar na mesma densidade de pixels dos outros lutadores.

Saída:
- assets/personagens/guerreira/sprites.png  (atlas) + js/data/sprites-data-guerreira.js
- assets/personagens/guerreira/retrato.png  (quadro 0 do idle, resolução original)
- assets/personagens/guerreira/apresentacao/*.png  (folhas originais usadas na apresentação de luta)
Quadros: "<animacao>_<n>" (ex.: combo1_maos_2). Um 7º valor no quadro é a escala extra dele.

Uso: python3 tools/importar_guerreira.py [--preview]     (requer pillow, numpy)
"""
import json, os, shutil, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets/source/guerreira')
OUT = os.path.join(ROOT, 'assets/personagens/guerreira')
REDUCAO = 0.5
# animações usadas na luta (as de exploração — sentar, dormir, beber poção... — ficam de fora)
USADAS = ['idle', 'caminhar_lado', 'correr', 'pulo', 'combo1_maos', 'combo2_chutes', 'combo_leque',
          'leque_giratorio', 'arremessar_leque', 'combo3_magia', 'conjurar_magia', 'transformacao',
          'forma_despertada', 'ataque_supremo', 'defesa_esquiva', 'dano_queda', 'vitoria', 'acenar']
# nessas folhas a personagem foi desenhada menor (para caber o raio): o jogo a amplia para o tamanho normal
# (no supremo a "câmera" se afasta a cada quadro, então cada quadro tem a sua escala)
ESCALA_QUADRO = {'combo3_magia': [1.85] * 8, 'ataque_supremo': [1.35, 1.35, 1.35, 1.4, 1.9, 2.05]}
APRESENTACAO = ['conjurar_magia', 'idle']  # transformacao e vitoria são usadas na arena, pelo atlas


def recorte_efeito(folha, quadro, caixa, fw):
    im = Image.open(os.path.join(SRC, folha)).convert('RGBA')
    x0, y0, x1, y1 = caixa
    return im.crop((quadro * fw + x0, y0, quadro * fw + x1, y1))


def main():
    J = json.load(open(os.path.join(SRC, 'animacoes.json')))
    FW, FH, PES = J['frame_largura'], J['frame_altura'], J['pes_y']
    quadros = []
    for nome in USADAS:
        a = J['animacoes'][nome]
        folha = Image.open(os.path.join(SRC, a['arquivo'])).convert('RGBA')
        n = folha.width // FW
        assert n == a['frames'], (nome, n, a['frames'])
        for i in range(n):
            q = folha.crop((i * FW, 0, (i + 1) * FW, FH))
            caixa = q.getbbox()
            if not caixa: continue
            px = FW / 2
            if nome in ESCALA_QUADRO:
                # nessas folhas ela não está no centro do quadro (o raio ocupa a direita):
                # a âncora vai para o meio das botas (pixels opacos nas últimas linhas acima de y=246)
                al = np.asarray(q)[PES - 14:PES + 1, :, 3]
                xs = np.nonzero(al.max(axis=0) > 0)[0]
                if len(xs): px = (xs.min() + xs.max()) / 2
            q = q.crop(caixa)
            ax, ay = px - caixa[0], PES - caixa[1]   # pés: centro do quadro (ou das botas), linha y=246
            w, h = max(1, round(q.width * REDUCAO)), max(1, round(q.height * REDUCAO))
            q = q.resize((w, h), Image.BOX)
            arr = np.asarray(q).copy(); arr[..., 3] = np.where(arr[..., 3] >= 110, 255, 0)
            extra = ESCALA_QUADRO[nome][i] if nome in ESCALA_QUADRO else None
            quadros.append((f'{nome}_{i}', Image.fromarray(arr), round(ax * REDUCAO), round(ay * REDUCAO), extra))
    # projéteis recortados das próprias folhas: o leque aberto e a rajada de energia
    leque = recorte_efeito('arremessar_leque.png', 7, (160, 36, 224, 112), FW)
    rajada = recorte_efeito('combo3_magia.png', 2, (108, 96, 150, 142), FW)
    for fid, im in (('leque', leque), ('rajada', rajada)):
        im = im.crop(im.getbbox())
        w, h = round(im.width * REDUCAO), round(im.height * REDUCAO)
        im = im.resize((w, h), Image.BOX)
        arr = np.asarray(im).copy(); arr[..., 3] = np.where(arr[..., 3] >= 110, 255, 0)
        quadros.append((fid, Image.fromarray(arr), w // 2, h, None))
    # atlas
    LW = 2048; x = y = alt = 0; pos = []
    for q in quadros:
        w, h = q[1].size
        if x + w + 2 > LW: x = 0; y += alt + 2; alt = 0
        pos.append((x, y)); x += w + 2; alt = max(alt, h)
    atlas = Image.new('RGBA', (LW, y + alt))
    fm = {}
    for (fid, im, ax, ay, extra), (px, py) in zip(quadros, pos):
        atlas.paste(im, (px, py))
        fm[fid] = [px, py, im.width, im.height, ax, ay] + ([extra] if extra else [])
    os.makedirs(os.path.join(OUT, 'apresentacao'), exist_ok=True)
    atlas.save(os.path.join(OUT, 'sprites.png'), optimize=True)
    idle = Image.open(os.path.join(SRC, 'idle.png')).convert('RGBA').crop((0, 0, FW, FH))
    idle.crop(idle.getbbox()).save(os.path.join(OUT, 'retrato.png'), optimize=True)
    for nome in APRESENTACAO:
        shutil.copyfile(os.path.join(SRC, J['animacoes'][nome]['arquivo']), os.path.join(OUT, 'apresentacao', nome + '.png'))
    with open(os.path.join(ROOT, 'js/data/sprites-data-guerreira.js'), 'w') as fh:
        fh.write('// Gerado por tools/importar_guerreira.py - nao editar a mao.\n')
        fh.write('// frames: id -> [x, y, largura, altura, ancoraX (pes), ancoraY (chao), escala extra?]\n')
        fh.write('Object.assign(window.SPRITE_DATA, ' + json.dumps({'guerreira': {'frames': fm}}, separators=(',', ':')) + ');\n')
        fh.write('window.APRESENTACAO_GUERREIRA = ' + json.dumps({n: {'src': f'assets/personagens/guerreira/apresentacao/{n}.png', 'frames': J['animacoes'][n]['frames'], 'fps': J['animacoes'][n]['fps'], 'w': FW, 'h': FH} for n in APRESENTACAO}) + ';\n')
    print('ok: guerreira', len(fm), 'quadros, atlas', atlas.size)
    if PREVIEW:
        col = 14; cw, ch = 120, 140
        linhas = (len(quadros) + col - 1) // col
        cs = Image.new('RGBA', (col * cw, linhas * ch), (44, 44, 62, 255)); dr = ImageDraw.Draw(cs)
        for k, (fid, im, ax, ay, extra) in enumerate(quadros):
            if extra: im = im.resize((round(im.width * extra), round(im.height * extra)), Image.NEAREST); ax, ay = round(ax * extra), round(ay * extra)
            bx, by = (k % col) * cw, (k // col) * ch
            cs.alpha_composite(im, (max(0, bx + 60 - ax), max(0, by + 132 - ay)))
            dr.line([(bx, by + 132), (bx + cw - 4, by + 132)], fill=(0, 200, 0, 255))
            dr.text((bx + 2, by + 2), fid, fill=(255, 255, 0, 255))
        cs.save(os.path.join(OUT, '_conferencia.png'))


PREVIEW = '--preview' in sys.argv
if __name__ == '__main__':
    main()
