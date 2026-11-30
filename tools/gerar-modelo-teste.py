#!/usr/bin/env python3
"""Gera assets/models/teste-mixamo.glb: boneco SIMPLES de teste com esqueleto no padrão Mixamo
(mixamorig:Hips, Spine, ..., LeftArm, LeftForeArm, LeftUpLeg, ...), pose T, skinning, materiais PBR
nomeados (Skin, Shirt, Shorts, Socks, Boot, Hair) e um morph target ("face_1").
Serve para testar a importação de GLB e o retargeting das animações do jogo.
NÃO é um modelo realista: para jogadores realistas use um GLB feito por artista (ex.: personagem do Mixamo).
"""
import json, struct, os, math

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'models', 'teste-mixamo.glb')

# ossos: nome, pai, posição local (pose T, metros, +Y para cima, +Z para frente)
B = [
    ('Hips', None, (0, 0.98, 0)), ('Spine', 'Hips', (0, 0.1, 0)), ('Spine1', 'Spine', (0, 0.12, 0)), ('Spine2', 'Spine1', (0, 0.12, 0)),
    ('Neck', 'Spine2', (0, 0.14, 0)), ('Head', 'Neck', (0, 0.1, 0)), ('HeadTop_End', 'Head', (0, 0.2, 0)),
    ('LeftShoulder', 'Spine2', (0.06, 0.1, 0)), ('LeftArm', 'LeftShoulder', (0.12, 0, 0)), ('LeftForeArm', 'LeftArm', (0.28, 0, 0)), ('LeftHand', 'LeftForeArm', (0.26, 0, 0)),
    ('RightShoulder', 'Spine2', (-0.06, 0.1, 0)), ('RightArm', 'RightShoulder', (-0.12, 0, 0)), ('RightForeArm', 'RightArm', (-0.28, 0, 0)), ('RightHand', 'RightForeArm', (-0.26, 0, 0)),
    ('LeftUpLeg', 'Hips', (0.1, -0.05, 0)), ('LeftLeg', 'LeftUpLeg', (0, -0.44, 0)), ('LeftFoot', 'LeftLeg', (0, -0.42, 0)), ('LeftToeBase', 'LeftFoot', (0, -0.05, 0.12)),
    ('RightUpLeg', 'Hips', (-0.1, -0.05, 0)), ('RightLeg', 'RightUpLeg', (0, -0.44, 0)), ('RightFoot', 'RightLeg', (0, -0.42, 0)), ('RightToeBase', 'RightFoot', (0, -0.05, 0.12)),
]
idx = {b[0]: i for i, b in enumerate(B)}
world = {}
for name, parent, p in B:
    base = world[parent] if parent else (0, 0, 0)
    world[name] = tuple(base[k] + p[k] for k in range(3))

# peças (caixas) presas a um osso: osso, centro (mundo), tamanho, material
def seg(a, b, w, d, bone, mat):
    A, Bp = world[a], world[b]
    c = tuple((A[k] + Bp[k]) / 2 for k in range(3))
    size = [abs(Bp[k] - A[k]) for k in range(3)]
    axis = max(range(3), key=lambda k: size[k])
    s = [w, w, w]; s[axis] = max(size[axis], 0.05); s[(axis + 2) % 3] = d
    return (bone, c, tuple(s), mat)

parts = [
    ('Hips', (0, 0.93, 0), (0.34, 0.2, 0.2), 'Shorts'), seg('Spine', 'Neck', 0.36, 0.22, 'Spine1', 'Shirt'),
    ('Neck', (0, world['Neck'][1] + 0.05, 0), (0.1, 0.1, 0.1), 'Skin'), ('Head', (0, world['Head'][1] + 0.1, 0.01), (0.2, 0.24, 0.22), 'Skin'),
    ('Head', (0, world['Head'][1] + 0.2, -0.01), (0.21, 0.06, 0.23), 'Hair'),
    seg('LeftArm', 'LeftForeArm', 0.09, 0.09, 'LeftArm', 'Shirt'), seg('LeftForeArm', 'LeftHand', 0.07, 0.07, 'LeftForeArm', 'Skin'), ('LeftHand', (world['LeftHand'][0] + 0.06, world['LeftHand'][1], 0), (0.12, 0.03, 0.08), 'Skin'),
    seg('RightArm', 'RightForeArm', 0.09, 0.09, 'RightArm', 'Shirt'), seg('RightForeArm', 'RightHand', 0.07, 0.07, 'RightForeArm', 'Skin'), ('RightHand', (world['RightHand'][0] - 0.06, world['RightHand'][1], 0), (0.12, 0.03, 0.08), 'Skin'),
    seg('LeftUpLeg', 'LeftLeg', 0.15, 0.15, 'LeftUpLeg', 'Shorts'), seg('LeftLeg', 'LeftFoot', 0.11, 0.11, 'LeftLeg', 'Socks'), ('LeftFoot', (world['LeftFoot'][0], world['LeftFoot'][1] - 0.03, 0.05), (0.1, 0.07, 0.25), 'Boot'),
    seg('RightUpLeg', 'RightLeg', 0.15, 0.15, 'RightUpLeg', 'Shorts'), seg('RightLeg', 'RightFoot', 0.11, 0.11, 'RightLeg', 'Socks'), ('RightFoot', (world['RightFoot'][0], world['RightFoot'][1] - 0.03, 0.05), (0.1, 0.07, 0.25), 'Boot'),
]
MATS = {'Skin': (0.78, 0.55, 0.4), 'Shirt': (0.8, 0.1, 0.1), 'Shorts': (0.95, 0.95, 0.95), 'Socks': (0.8, 0.1, 0.1), 'Boot': (0.08, 0.08, 0.08), 'Hair': (0.1, 0.07, 0.05)}
FACES = [((0, 0, 1), [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]), ((0, 0, -1), [(1, -1, -1), (-1, -1, -1), (-1, 1, -1), (1, 1, -1)]),
         ((1, 0, 0), [(1, -1, 1), (1, -1, -1), (1, 1, -1), (1, 1, 1)]), ((-1, 0, 0), [(-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1)]),
         ((0, 1, 0), [(-1, 1, 1), (1, 1, 1), (1, 1, -1), (-1, 1, -1)]), ((0, -1, 0), [(-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)])]

prims = {}
for bone, c, s, mat in parts:
    P = prims.setdefault(mat, {'pos': [], 'nrm': [], 'j': [], 'w': [], 'idx': [], 'morph': []})
    for n, vs in FACES:
        base = len(P['pos'])
        for v in vs:
            P['pos'].append(tuple(c[k] + v[k] * s[k] / 2 for k in range(3)))
            P['nrm'].append(n); P['j'].append((idx[bone], 0, 0, 0)); P['w'].append((1.0, 0, 0, 0))
            # morph "face_1": rosto mais largo (só na cabeça)
            P['morph'].append((v[0] * 0.03, 0, 0) if bone == 'Head' and mat == 'Skin' else (0, 0, 0))
        P['idx'] += [base, base + 1, base + 2, base, base + 2, base + 3]

buf = bytearray(); views = []; accs = []
def add_view(data, target=None):
    while len(buf) % 4: buf.append(0)
    off = len(buf); buf.extend(data)
    v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
    if target: v['target'] = target
    views.append(v); return len(views) - 1
def add_acc(fmt, ctype, typ, rows, target=None, minmax=False):
    data = b''.join(struct.pack('<' + fmt, *r) if isinstance(r, tuple) else struct.pack('<' + fmt, r) for r in rows)
    a = {'bufferView': add_view(data, target), 'componentType': ctype, 'count': len(rows), 'type': typ}
    if minmax:
        a['min'] = [min(r[k] for r in rows) for k in range(3)]; a['max'] = [max(r[k] for r in rows) for k in range(3)]
    accs.append(a); return len(accs) - 1

materials = []; prim_json = []
for mat, P in prims.items():
    materials.append({'name': mat, 'pbrMetallicRoughness': {'baseColorFactor': list(MATS[mat]) + [1], 'metallicFactor': 0, 'roughnessFactor': 0.8}})
    attrs = {'POSITION': add_acc('3f', 5126, 'VEC3', P['pos'], 34962, True), 'NORMAL': add_acc('3f', 5126, 'VEC3', P['nrm'], 34962),
             'JOINTS_0': add_acc('4H', 5123, 'VEC4', P['j'], 34962), 'WEIGHTS_0': add_acc('4f', 5126, 'VEC4', P['w'], 34962)}
    prim = {'attributes': attrs, 'indices': add_acc('H', 5123, 'SCALAR', P['idx'], 34963), 'material': len(materials) - 1,
            'targets': [{'POSITION': add_acc('3f', 5126, 'VEC3', P['morph'], None, True)}]}
    prim_json.append(prim)

ibm = []
for name, _, _ in B:
    x, y, z = world[name]
    ibm.append((1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1))
ibm_acc = add_acc('16f', 5126, 'MAT4', ibm)

nodes = []
for name, parent, p in B:
    nodes.append({'name': 'mixamorig:' + name, 'translation': list(p)})
for i, (name, parent, p) in enumerate(B):
    kids = [j for j, b in enumerate(B) if b[1] == name]
    if kids: nodes[i]['children'] = kids
mesh_node = len(nodes)
nodes.append({'name': 'Jogador', 'mesh': 0, 'skin': 0})
root = len(nodes)
nodes.append({'name': 'Armature', 'children': [idx['Hips'], mesh_node]})
gltf = {
    'asset': {'version': '2.0', 'generator': 'FOOTBALL CAREER 3D gerar-modelo-teste.py'},
    'scene': 0, 'scenes': [{'nodes': [root]}], 'nodes': nodes,
    'meshes': [{'name': 'Jogador', 'primitives': prim_json, 'weights': [0], 'extras': {'targetNames': ['face_1']}}],
    'skins': [{'joints': list(range(len(B))), 'inverseBindMatrices': ibm_acc, 'skeleton': idx['Hips']}],
    'materials': materials, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': 0}]
}
while len(buf) % 4: buf.append(0)
gltf['buffers'][0]['byteLength'] = len(buf)
js = json.dumps(gltf, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'wb').write(glb)
print('gerado', OUT, len(glb), 'bytes')
