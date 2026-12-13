#!/usr/bin/env python3
"""Importa o elenco do pacote "elenco-android" (assets/personagens.json + assets/source/elenco/personagemN/).

Nenhum sprite é redesenhado: cada quadro das folhas (224x256, pés em y=246, virado para a direita) é recortado,
aparado e reduzido à metade (média de pixels), como nos outros lutadores. Algumas folhas desenham o lutador
menor (para caber o raio do supremo/magia): essas animações recebem uma escala extra por quadro (7º valor),
e a âncora vai para o meio das botas quando o lutador não está no centro do quadro.

Gera, por lutador: assets/personagens/<id>/sprites.png (atlas com as 24 animações), retrato.png (idle 0),
apresentacao/{conjurar_magia,idle}.png (folhas originais para a apresentação de luta) e, para o jogo:
- js/data/sprites-elenco.js  quadros de todos os lutadores + dados de luta (golpes, fases, durações, alcance)
- js/data/elenco-config.js   nomes, títulos e cores lidos de assets/personagens.json (também gerado pelo
                             android/construir_apk.py, para que editar o JSON e gerar o APK baste)

Uso: python3 tools/importar_elenco.py [--preview]
"""
import json, os, shutil, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets/source/elenco')
JSON_ELENCO = os.path.join(ROOT, 'assets/personagens.json')
REDUCAO = 0.5
ESCALA_SPRITE = 1.18          # G.ESCALA_SPRITE (js/core/base.js)

# id do personagens.json -> id no jogo. "personagem" é a Guerreira, já importada por tools/importar_guerreira.py.
IDS = {'personagem': 'guerreira', 'personagem2': 'elfa_azul', 'personagem3': 'loira_fogo', 'personagem4': 'coelhinha',
       'personagem5': 'ceifador', 'personagem6': 'guerreira_laranja', 'personagem7': 'peregrino',
       'personagem8': 'entidade_roxa', 'personagem9': 'samurai_vendada', 'personagem10': 'senhor_terno',
       'personagem12': 'lamina_lunar'}

# Configuração de luta de cada lutador: quais folhas fazem cada golpe e correções de enquadramento.
#  soco/chute/arma: combo encadeado (ATQ ×3); invest: frente+ESP; esp: ESP (tipo 'quadro' = o efeito
#  desenhado na folha é a área de acerto; 'erupcao' = a folha tem quadros só de efeito, que surgem sob o rival)
#  escalas: escala extra por quadro; excluir: quadros quebrados (lutador ausente/duplicado) fora da luta.
CFG = {
    'personagem2': dict(vida=(0, 1, 1, 1), soco='combo1_maos', chute='combo2_chutes', arma='combo_cajado', invest='cajado_giratorio',
                        esp='estilhacos_gelo', faisca='gelo', atributos=[3, 3, 3, 5], nomeEsp='Estilhaços de Gelo'),
    'personagem3': dict(vida=(0, 0, 1, 1), soco='combo1_maos', chute='combo2_chutes', arma='combo_espada_fogo', invest='espada_giratoria',
                        esp='erupcao_chamas', espTipo='erupcao', espLutador=('conjurar_magia', [1, 2, 3, 4, 5, 6]), espEfeito='erupcao_chamas_4',
                        excluir={'beber_pocao': [0, 6], 'dormir_acordar': [0], 'ataque_supremo': [7], 'defesa_esquiva': [4], 'combo2_chutes': [1, 2], 'combo_espada_fogo': [2, 4], 'erupcao_chamas': [0, 1, 2, 3, 4, 5]},
                        faisca='fogo', atributos=[4, 4, 3, 4], nomeEsp='Erupção de Chamas'),
    'personagem4': dict(vida=(1, 1, 0, 1), soco='combo1_maos', chute='combo2_chutes', arma='combo_adagas', invest='adagas_giratorias',
                        esp='arremessar_adagas', excluir={'dormir_acordar': [5]},
                        faisca='fogo', atributos=[3, 5, 2, 4], nomeEsp='Adagas Arremessadas'),
    'personagem5': dict(vida=(1, 0, 1, 1), soco='combo1_garras', chute='combo2_foice', arma='combo_foice', invest='foice_giratoria',
                        esp='arremessar_foice', faisca='agua', atributos=[4, 3, 4, 4], nomeEsp='Foice Arremessada'),
    'personagem6': dict(vida=(0, 0, 0, 1), soco='combo1_maos', chute='combo2_chutes', arma='combo_espada', invest='espada_giratoria',
                        esp='erupcao_chamas', espTipo='erupcao', espLutador=('erupcao_chamas', [0, 1, 2]), espEfeito='erupcao_chamas_4',
                        escalas={'combo3_magia': 1.6, 'ataque_supremo': 1.25},
                        excluir={'forma_despertada': [5, 6], 'erupcao_chamas': [3, 4]},
                        faisca='fogo', atributos=[5, 4, 3, 3], nomeEsp='Erupção de Chamas'),
    'personagem7': dict(vida=(1, 1, 1, 1), soco='combo1_cajado', chute='combo2_chutes', arma='combo_cajado', invest='cajado_giratorio',
                        esp='pilares_luz', faisca='luz', atributos=[3, 3, 4, 5], nomeEsp='Pilares de Luz',
                        escalas={'ataque_supremo': [1.0] + [1.4] * 7, 'combo3_magia': 2.0},
                        excluir={'pilares_luz': [5], 'transformacao': [4, 5], 'dano_queda': [5], 'dormir_acordar': [7], 'combo3_magia': [0, 1]}),
    'personagem8': dict(vida=(1, 0, 1, 0), soco='combo1_maos', chute='combo2_garras', arma='combo_esmagamento', invest='giro_sombrio',
                        esp='pilares_roxos', espTipo='erupcao', espLutador=('pilares_roxos', [0, 1, 2, 3, 4]), espEfeito='pilares_roxos_6',
                        escalas={'combo3_magia': 1.6}, excluir={'acenar': [2], 'pilares_roxos': [5, 6]},
                        faisca='sombra', atributos=[5, 2, 5, 4], nomeEsp='Pilares Roxos'),
    'personagem9': dict(vida=(0, 1, 1, 1), soco='combo1_katana', chute='combo2_chutes', arma='combo_katana_avancado', invest='katana_giratoria',
                        esp='laminas_chao', faisca='fogo', atributos=[4, 5, 3, 4], nomeEsp='Lâminas do Chão'),
    'personagem10': dict(vida=(1, 1, 0, 1), soco='combo1_bengala', chute='combo2_chutes', arma='combo_lamina_bengala', invest='giro_capa',
                         esp='laminas_sombra', espTipo='erupcao', espLutador=('laminas_sombra', [0, 1, 2, 3]), espEfeito='laminas_sombra_5',
                         escalas={'ataque_supremo': 1.75},
                         excluir={'beber_pocao': [4], 'laminas_sombra': [4, 5, 6]},
                         faisca='sombra', atributos=[4, 4, 4, 4], nomeEsp='Lâminas de Sombra'),
    # Lâmina Lunar (pacote "dois-lutadores"): combos próprios. ATQ = dança das lâminas (ao redor do corpo) →
    # lâminas orbitais (bumerangue) → lança lunar; ARMA = chuva de lâminas; ESP = onda lunar; frente+ESP = tornado rosa;
    # esquiva = some em pétalas e reaparece atrás do rival (o comportamento fica em js/data/personagens.js)
    'personagem12': dict(vida=(0, 0, 1, 1), soco='combo1_danca_laminas', socoInteiro=True, chute='combo2_laminas_orbitais',
                         arma='combo3_lanca_lunar', pesado='chuva_laminas', invest='tornado_rosa', esp='onda_lunar',
                         defesa=[3], esquiva=[1, 2], magia='onda_lunar',
                         escalas={'combo1_danca_laminas': 1.3, 'combo2_laminas_orbitais': 1.3, 'combo3_lanca_lunar': 1.25,
                                  'ataque_supremo': 2.6, 'interagir_pegar': 1.8, 'defesa_esquiva': [1.6, 1.3, 1.3, 1.3]},
                         excluir={'dano_queda': [3], 'vitoria': [3, 4]},
                         faisca='luz', atributos=[3, 5, 3, 5], nomeEsp='Onda Lunar'),
}
# animações cujo lutador pode estar fora do centro do quadro (âncora nas botas)
SEM_REANCORAR = {'idle', 'caminhar_lado', 'caminhar_frente', 'caminhar_costas', 'correr', 'pulo', 'dano_queda',
                 'dormir_acordar', 'sentar_descansar', 'forma_despertada'}
# duração-base (quadros de jogo) dos golpes em lutador.js, usada para manter o ritmo/balanço do jogo
BASE = {'soco': 17, 'chute': 20, 'arma': 27, 'pesado': 40, 'especial': 34, 'especialDespertada': 40}


def escala_de(cfg, anim, i):
    e = cfg.get('escalas', {}).get(anim)
    if e is None: return None
    return e[i] if isinstance(e, list) else e


def ler_elenco():
    return json.load(open(JSON_ELENCO, encoding='utf-8'))


def gerar_config_js(destino_js=os.path.join(ROOT, 'js/data/elenco-config.js')):
    """Nomes/títulos/cores do personagens.json -> js (chamado também pelo construtor do APK)."""
    E = ler_elenco()
    cfg = {}
    for p in E['personagens']:
        gid = IDS.get(p['id'])
        if gid: cfg[gid] = {'nome': p['nome'], 'titulo': p['titulo'], 'cor': p['cor_apresentacao'], 'origem': p['id']}
    with open(destino_js, 'w', encoding='utf-8') as fh:
        fh.write('// Gerado de assets/personagens.json (tools/importar_elenco.py / android/construir_apk.py) - edite o JSON.\n')
        fh.write('window.ELENCO_CONFIG = ' + json.dumps(cfg, ensure_ascii=False, indent=1) + ';\n')


def limiar(im):
    arr = np.asarray(im).copy(); arr[..., 3] = np.where(arr[..., 3] >= 110, 255, 0)
    return Image.fromarray(arr)


def fases(metas, idx):
    """s/a/r a partir do alcance à frente de cada quadro: a fase ativa = quadros que mais avançam."""
    ext = [metas[i]['frente'] for i in idx]
    if len(idx) == 1: return [], idx, []
    cand = ext[1:]
    m = max(cand)
    ativos = [k for k in range(1, len(idx)) if ext[k] >= 0.82 * m]
    a0, a1 = ativos[0], ativos[-1]
    if a1 - a0 > 3: a1 = a0 + 3
    return idx[:a0], idx[a0:a1 + 1], idx[a1 + 1:]


def montar(pid, cfg, J, PES, FW, FH, preview):
    gid = IDS[pid]
    base = os.path.join(SRC, pid)
    A = json.load(open(os.path.join(base, 'animacoes.json')))['animacoes']
    excl = cfg.get('excluir', {})
    quadros, metas = [], {}
    for nome in sorted(A):
        a = A[nome]
        folha = Image.open(os.path.join(base, a['arquivo'])).convert('RGBA')
        n = folha.width // FW
        metas[nome] = []
        for i in range(n):
            q = folha.crop((i * FW, 0, (i + 1) * FW, FH))
            caixa = q.getbbox()
            if not caixa: caixa = (FW // 2 - 1, PES - 1, FW // 2 + 1, PES)
            px = FW / 2
            if nome not in SEM_REANCORAR:
                al = np.asarray(q)[PES - 14:PES + 1, :, 3]
                xs = np.nonzero(al.max(axis=0) > 0)[0]
                if len(xs):
                    c = (xs.min() + xs.max()) / 2
                    if abs(c - px) > 24 or escala_de(cfg, nome, i): px = c
            extra = escala_de(cfg, nome, i)
            k = extra or 1
            metas[nome].append({'frente': (caixa[2] - px) * k, 'topo': (PES - caixa[1]) * k, 'altura': caixa[3] - caixa[1],
                                'area': int((np.asarray(q)[..., 3] > 0).sum())})
            qi = q.crop(caixa)
            ax, ay = px - caixa[0], PES - caixa[1]
            w, h = max(1, round(qi.width * REDUCAO)), max(1, round(qi.height * REDUCAO))
            quadros.append((f'{nome}_{i}', limiar(qi.resize((w, h), Image.BOX)), round(ax * REDUCAO), round(ay * REDUCAO), extra))
    # atlas
    LW = 2048; x = y = alt = 0; pos = []
    for qd in sorted(quadros, key=lambda t: -t[1].height):
        w, h = qd[1].size
        if x + w + 1 > LW: x = 0; y += alt + 1; alt = 0
        pos.append((qd, x, y)); x += w + 1; alt = max(alt, h)
    atlas = Image.new('RGBA', (LW, y + alt))
    fm = {}
    for (fid, im, ax, ay, extra), px, py in pos:
        atlas.paste(im, (px, py))
        fm[fid] = [px, py, im.width, im.height, ax, ay] + ([extra] if extra else [])
    out = os.path.join(ROOT, 'assets/personagens', gid)
    os.makedirs(os.path.join(out, 'apresentacao'), exist_ok=True)
    # paleta de até 256 cores (como as folhas originais): atlas bem menor no APK
    atlas.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(out, 'sprites.png'), optimize=True)
    idle0 = Image.open(os.path.join(base, A['idle']['arquivo'])).convert('RGBA').crop((0, 0, FW, FH))
    idle0.crop(idle0.getbbox()).save(os.path.join(out, 'retrato.png'), optimize=True)
    for nome in ('conjurar_magia', 'idle'):
        shutil.copyfile(os.path.join(base, A[nome]['arquivo']), os.path.join(out, 'apresentacao', nome + '.png'))

    # ---------- dados de luta ----------
    def lista(anim, idx=None):
        n = len(metas[anim])
        idx = list(range(n)) if idx is None else idx
        return [i for i in idx if i not in excl.get(anim, [])]
    q = lambda anim, idx: [f'{anim}_{i}' for i in idx]
    fps = lambda anim: A[anim]['fps']

    golpes, dur = {}, {}
    def golpe(nome, anim, idx=None):
        idx = lista(anim, idx)
        s, a, r = fases(metas[anim], idx)
        golpes[nome] = {'s': q(anim, s) or q(anim, a[:1]), 'a': q(anim, a), 'r': q(anim, r) or q(anim, a[-1:])}
        n = len(idx)
        tpf = max(3, min(7, round(BASE[nome] * 1.3 / max(1, n))))
        dur[nome] = {'s': max(2, len(s) * tpf), 'a': max(3, len(a) * tpf), 'r': max(4, len(r) * tpf)}
        return a
    n1 = len(metas[cfg['soco']])
    if cfg.get('socoInteiro'):
        golpe('soco', cfg['soco'])
    else:
        golpe('soco', cfg['soco'], list(range(0, (n1 + 1) // 2)))
    if cfg.get('pesado'):
        golpe('pesado', cfg['pesado'])
    else:
        golpe('pesado', cfg['soco'], list(range(n1 // 2, n1)))
    golpe('chute', cfg['chute'])
    golpe('arma', cfg['arma'])
    golpe('especialDespertada', cfg.get('magia', 'combo3_magia'))
    tipo = cfg.get('espTipo', 'quadro')
    if tipo == 'erupcao':
        anim, idx = cfg['espLutador']
        idx = lista(anim, idx) if anim == cfg['esp'] else idx
        t = len(idx)
        golpes['especial'] = {'s': q(anim, idx[:max(1, t - 2)]), 'a': q(anim, idx[max(1, t - 2):t - 1] or idx[-1:]), 'r': q(anim, idx[-1:])}
        dur['especial'] = {'s': 14, 'a': 2, 'r': 18}
    else:
        golpe('especial', cfg['esp'])
    ni = len(metas[cfg['invest']])
    li = lista(cfg['invest'])
    golpes['investida'] = {'s': q(cfg['invest'], li[:1]), 'a': q(cfg['invest'], li[1:-2] or li[1:]), 'r': q(cfg['invest'], li[-2:])}
    golpes['aereo'] = {'s': q('pulo', [len(metas['pulo']) // 2]), 'a': golpes['chute']['a'][:1], 'r': q('pulo', [len(metas['pulo']) // 2])}
    nc = len(metas['conjurar_magia'])
    golpes['superPose'] = q('conjurar_magia', [nc // 2])

    # animações de estado
    dq = metas['dano_queda']; nd = len(dq)
    # caído = o quadro mais baixo que ainda mostra o lutador inteiro (há folhas com quadro quase vazio)
    area_idle = metas['idle'][0]['area']
    caido = min([i for i in range(1, nd) if dq[i]['area'] >= 0.35 * area_idle and i not in excl.get('dano_queda', [])] or [nd - 1],
                key=lambda i: dq[i]['altura'])
    np_ = len(metas['pulo'])
    nde = len(metas['defesa_esquiva'])
    anim = {
        'idle': q('idle', lista('idle')), 'idleDespertada': q('forma_despertada', lista('forma_despertada')),
        'andar': q('caminhar_lado', lista('caminhar_lado')), 'correr': q('correr', lista('correr')),
        'pulo': q('pulo', list(range(max(1, round(np_ * .25)), max(2, round(np_ * .5)) + 1))), 'queda': q('pulo', [round(np_ * .625)]),
        'defesa': q('defesa_esquiva', cfg.get('defesa', [0])), 'esquiva': q('defesa_esquiva', cfg.get('esquiva', list(range(nde // 2, min(nde, nde // 2 + 2))))),
        'carregar': q('conjurar_magia', list(range(nc // 4, max(nc // 4 + 1, 3 * nc // 4)))),
        'dano': q('dano_queda', [0, 1]), 'danoAr': q('dano_queda', [max(1, caido - 1)]), 'caido': q('dano_queda', [caido]),
        'derrota': q('dano_queda', [caido]), 'levantar': q('dano_queda', list(range(caido + 1, nd)) or [caido]),
        'vitoria': q('vitoria', lista('vitoria')), 'transformar': q('transformacao', lista('transformacao')),
        'entrada': q('transformacao', lista('transformacao')), 'entradaRival': q('vitoria', lista('vitoria')),
        'provocar': q('acenar', lista('acenar')), 'pegar': q('interagir_pegar', lista('interagir_pegar')),
        'pocao': q('beber_pocao', lista('beber_pocao')), 'sentar': q('sentar_descansar', lista('sentar_descansar')),
        'dormir': q('dormir_acordar', lista('dormir_acordar')),
    }
    ac, be, se, do = cfg['vida']
    # folhas de "vida" em close-up/quebradas ficam só na galeria (prévia da seleção)
    if not ac: anim['provocar'] = anim['vitoria']
    if not be: anim['pocao'] = []
    if not se: anim['sentar'] = []
    if do:
        nd2 = lista('dormir_acordar'); anim['dormir'] = q('dormir_acordar', nd2[:max(1, len(nd2) // 2)])
    else: anim['dormir'] = []
    anim['recuar'] = anim['andar'][::-1]; anim['correrTras'] = anim['correr'][::-1]
    v = lambda a: max(3, round(60 / fps(a)))
    vel = {'idle': v('idle'), 'idleDespertada': v('forma_despertada'), 'carregar': v('conjurar_magia'), 'esquiva': 5,
           'levantar': 6, 'vitoria': v('vitoria'), 'entrada': v('transformacao'), 'pulo': 6, 'dano': 6,
           'provocar': v('acenar'), 'pegar': v('interagir_pegar'), 'pocao': v('beber_pocao'),
           'sentar': v('sentar_descansar'), 'dormir': v('dormir_acordar')}
    # galeria: todas as 24 animações (prévia na seleção)
    galeria = [[n, q(n, list(range(len(metas[n])))), v(n)] for n in sorted(A)]

    sup = lista('ataque_supremo')
    alcance = max(metas['ataque_supremo'][i]['frente'] for i in sup) * REDUCAO * ESCALA_SPRITE
    idleH = metas['idle'][0]['altura']
    escala = round(0.74 * (232 / idleH) ** 0.5, 3)
    alcance *= escala
    # alcance do especial/magia desenhados na folha (área de acerto à frente do lutador)
    dados = {
        'frames': fm, 'escalaSprite': escala, 'anim': anim, 'velAnim': vel, 'golpes': golpes, 'durGolpes': dur,
        'galeria': galeria, 'faisca': cfg['faisca'], 'atributos': cfg['atributos'], 'nomeEsp': cfg['nomeEsp'],
        'espTipo': tipo, 'espEfeito': cfg.get('espEfeito'), 'arma': cfg['arma'],
        'super': {'quadros': q('ataque_supremo', sup), 'velQuadro': v('ataque_supremo'), 'alcance': [10, round(max(120, min(260, alcance)))]},
        'origem': pid
    }
    if preview:
        cols = 16; cw, ch = 120, 150
        linhas = (len(quadros) + cols - 1) // cols
        cs = Image.new('RGBA', (cols * cw, linhas * ch), (44, 44, 62, 255)); dr = ImageDraw.Draw(cs)
        for k, (fid, im, ax, ay, extra) in enumerate(quadros):
            if extra: im = im.resize((round(im.width * extra), round(im.height * extra)), Image.NEAREST); ax, ay = round(ax * extra), round(ay * extra)
            bx, by = (k % cols) * cw, (k // cols) * ch
            cs.alpha_composite(im.crop((max(0, ax - 60), max(0, ay - 140), max(0, ax - 60) + 120, ay)), (bx, by + 140 - min(ay, 140)))
            dr.line([(bx, by + 140), (bx + cw - 4, by + 140)], fill=(0, 200, 0, 255))
            dr.text((bx + 2, by + 2), fid, fill=(255, 255, 0, 255))
        cs.save(os.path.join(preview, f'conf_{gid}.png'))
    print(f'ok: {gid:18s} {len(fm)} quadros, atlas {atlas.size}, escala {escala}, alcance supremo {dados["super"]["alcance"]}')
    return gid, dados


def main():
    preview = None
    if '--preview' in sys.argv: preview = sys.argv[sys.argv.index('--preview') + 1]
    E = ler_elenco()
    FW, FH, PES = E['frame_largura'], E['frame_altura'], E['pes_y']
    todos = {}
    for p in E['personagens']:
        if p['id'] in CFG:
            gid, d = montar(p['id'], CFG[p['id']], E, PES, FW, FH, preview)
            todos[gid] = d
    with open(os.path.join(ROOT, 'js/data/sprites-elenco.js'), 'w', encoding='utf-8') as fh:
        fh.write('// Gerado por tools/importar_elenco.py - nao editar a mao.\n')
        fh.write('// frames: id -> [x, y, largura, altura, ancoraX (pes), ancoraY (chao), escala extra?]\n')
        fh.write('window.ELENCO_DADOS = ' + json.dumps(todos, ensure_ascii=False, separators=(',', ':')) + ';\n')
        fh.write('for (const id in window.ELENCO_DADOS) window.SPRITE_DATA[id] = { frames: window.ELENCO_DADOS[id].frames };\n')
    gerar_config_js()


if __name__ == '__main__':
    main()
