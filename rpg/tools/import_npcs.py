#!/usr/bin/env python3
"""Importa as folhas de sprite dos 30 NPCs (assets/npcs/<id>.png) para o jogo.

Cada folha tem 576x1152 px: 6 colunas x 9 linhas de quadros de 96x128.
Linhas: 0 parado (4) | 1 andar p/ baixo (6) | 2 andar p/ cima (6) | 3 andar lado A (6) |
        4 andar lado B (6) | 5 conversando (4) | 6 trabalhando (6) | 7 dormindo (4) | 8 interagindo (4)
As imagens NAO sao alteradas: sao embutidas em base64 em js/data/npcSheets.js (para abrir ate via
file://). Qual lado cada linha 3/4 olha, e quais folhas tem quadros de trabalho de verdade, esta em
js/data/npcs.js (campo sheet de cada NPC), conferido a olho em cada folha.

Uso:
  python3 tools/import_npcs.py [pasta_com_os_png]   # copia os PNG (se a pasta for dada) e gera o JS
"""
import sys, os, base64, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDS = ['theo', 'lia', 'joaquim', 'marta', 'nina', 'barnabe', 'celia', 'marco', 'bruno', 'otavio',
       'dario', 'felix', 'helena', 'paulo', 'tiago', 'diana', 'aldric', 'elena', 'livia', 'rafael',
       'victor', 'lucas', 'merlin', 'aurora', 'faelan', 'thorin', 'kael', 'morgana', 'leo', 'sylvanus']
DST = os.path.join(ROOT, 'assets/npcs')


def main(src=None):
    os.makedirs(DST, exist_ok=True)
    if src:
        for i in IDS:
            shutil.copyfile(os.path.join(src, i + '.png'), os.path.join(DST, i + '.png'))
    out = ['// GERADO por tools/import_npcs.py - nao editar a mao.',
           '// Folhas de sprite originais dos 30 NPCs (96x128 por quadro, 6 colunas x 9 linhas), em base64.',
           'window.RPG = window.RPG || {};',
           'RPG.NPC_SHEET = { fw: 96, fh: 128, feet: 120, scale: 0.75, top: 94 };',
           'RPG.NPC_SHEET_DATA = {};']
    for i in IDS:
        b = open(os.path.join(DST, i + '.png'), 'rb').read()
        out.append(f'RPG.NPC_SHEET_DATA.{i} = "data:image/png;base64,{base64.b64encode(b).decode()}";')
    open(os.path.join(ROOT, 'js/data/npcSheets.js'), 'w').write('\n'.join(out) + '\n')
    print(len(IDS), 'folhas embutidas')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
