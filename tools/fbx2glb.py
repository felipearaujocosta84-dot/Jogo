#!/usr/bin/env python3
"""FOOTBALL CAREER 3D — conversor FBX (binário 7.x, Mixamo/Meshy) -> GLB, sem Blender.

Uso:  python3 -I tools/fbx2glb.py entrada.fbx saida.glb [--tex 1024]

O que é preservado:
  - malha (posições, normais, UV), pele (até 4 ossos por vértice) e o esqueleto Mixamo com os nomes originais;
  - todas as animações (AnimationStack) com os nomes originais, amostradas a 30 quadros/s;
  - material e texturas embutidas (a normal map é reduzida para --tex pixels, padrão 1024, para caber no celular).
Correções:
  - unidade: o FBX do Meshy/Mixamo está em centímetros; a raiz recebe escala 0,01 (metros, como o glTF pede);
  - orientação: o FBX já é Y para cima (GlobalSettings UpAxis=1); a rotação -90° da "Armature" é mantida no nó;
  - matrizes de bind (inverseBindMatrices) calculadas de TransformLink/Transform de cada osso.
"""
import sys, os, io, json, struct, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fbx_parse as F

TICKS = 46186158000.0
FPS = 30.0


def props70(node):
    out = {}
    p = node.find('Properties70') if node else None
    if p:
        for c in p.children:
            out[c.props[0]] = c.props[4:]
    return out


def euler_q(x, y, z, order=0):
    """quaternion (x,y,z,w) de ângulos em graus na ordem FBX (0 = XYZ: aplica X, depois Y, depois Z)"""
    def ax(i, a):
        a = math.radians(a) / 2
        q = [0.0, 0.0, 0.0, math.cos(a)]; q[i] = math.sin(a); return q
    qs = {'X': ax(0, x), 'Y': ax(1, y), 'Z': ax(2, z)}
    seq = ['XYZ', 'XZY', 'YZX', 'YXZ', 'ZXY', 'ZYX'][order]
    q = [0.0, 0.0, 0.0, 1.0]
    for c in seq:            # q = q_last * ... * q_first
        q = qmul(qs[c], q)
    return q


def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
            aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]


def qinv(q):
    return [-q[0], -q[1], -q[2], q[3]]


def q_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def trs(t, q, s):
    M = np.eye(4); M[:3, :3] = q_mat(q) * np.array(s)[None, :]; M[:3, 3] = t; return M


def mat16(m):
    return [float(v) for v in np.asarray(m).T.reshape(-1)]   # glTF: coluna por coluna


class Model:
    def __init__(self, n):
        self.id, self.name, self.kind = n.props[0], n.props[1].split('\x00')[0], n.props[2]
        P = props70(n)
        self.T = list(P.get('Lcl Translation', [0, 0, 0]))
        self.R = list(P.get('Lcl Rotation', [0, 0, 0]))
        self.S = list(P.get('Lcl Scaling', [1, 1, 1]))
        self.order = int(P.get('RotationOrder', [0])[0]) if 'RotationOrder' in P else 0
        self.pre = list(P.get('PreRotation', [0, 0, 0]))
        self.post = list(P.get('PostRotation', [0, 0, 0]))
        self.warn = [k for k in ('RotationPivot', 'ScalingPivot', 'RotationOffset', 'ScalingOffset', 'GeometricTranslation', 'GeometricRotation', 'GeometricScaling')
                     if k in P and any(abs(v) > 1e-6 for v in P[k][:3])]
        self.parent = None; self.children = []

    def quat(self, r=None):
        r = self.R if r is None else r
        q = euler_q(*r, self.order)
        if any(self.pre): q = qmul(euler_q(*self.pre), q)
        if any(self.post): q = qmul(q, qinv(euler_q(*self.post)))
        return q


def curve_eval(times, vals, t):
    if len(times) == 0: return None
    if t <= times[0]: return vals[0]
    if t >= times[-1]: return vals[-1]
    i = int(np.searchsorted(times, t)) - 1
    t0, t1 = times[i], times[i + 1]
    u = (t - t0) / (t1 - t0) if t1 > t0 else 0
    return vals[i] * (1 - u) + vals[i + 1] * u


def convert(src, dst, tex_size=1024):
    root = F.parse(src)
    O = root.find('Objects')
    objs = {c.props[0]: c for c in O.children}
    conns = [c.props for c in root.find('Connections').children]
    gs = props70(root.find('GlobalSettings'))
    up = int(gs.get('UpAxis', [1])[0]); unit = float(gs.get('UnitScaleFactor', [1.0])[0])
    report = {'warnings': []}
    if up != 1: report['warnings'].append('UpAxis=%d (esperado 1/Y); verifique a orientação' % up)

    models = {i: Model(n) for i, n in objs.items() if n.name == 'Model'}
    for m in models.values():
        if m.warn: report['warnings'].append('%s usa %s (ignorado)' % (m.name, ','.join(m.warn)))
    # hierarquia
    oo_parent = {}
    for c in conns:
        if c[0] == 'OO': oo_parent.setdefault(c[1], []).append(c[2])
    for m in models.values():
        for p in oo_parent.get(m.id, []):
            if p in models: m.parent = models[p]; models[p].children.append(m); break
    tops = [m for m in models.values() if m.parent is None]

    def glob(m, cache={}):
        if m.id in cache: return cache[m.id]
        L = trs(m.T, m.quat(), m.S)
        G = glob(m.parent) @ L if m.parent else L
        cache[m.id] = G; return G

    # ---------- malha ----------
    geo = next(n for n in objs.values() if n.name == 'Geometry' and n.props[2] == 'Mesh')
    mesh_model = models[next(p for p in oo_parent[geo.props[0]] if p in models)]
    V = np.array(geo.find('Vertices').props[0], dtype=np.float64).reshape(-1, 3)
    PVI = np.array(geo.find('PolygonVertexIndex').props[0], dtype=np.int64)
    LN = geo.find('LayerElementNormal'); LU = geo.find('LayerElementUV')

    def layer(L, key, keyidx):
        mapping = L.find('MappingInformationType').props[0]; ref = L.find('ReferenceInformationType').props[0]
        data = np.array(L.find(key).props[0], dtype=np.float64)
        idx = np.array(L.find(keyidx).props[0], dtype=np.int64) if (ref == 'IndexToDirect' and L.find(keyidx)) else None
        return mapping, data, idx
    nmap, ndata, nidx = layer(LN, 'Normals', 'NormalsIndex'); ndata = ndata.reshape(-1, 3)
    umap, udata, uidx = layer(LU, 'UV', 'UVIndex'); udata = udata.reshape(-1, 2)
    # polígonos -> triângulos (leque), vértices únicos por (ponto, normal, uv)
    cp = np.where(PVI < 0, ~PVI, PVI)
    ends = np.where(PVI < 0)[0]
    starts = np.concatenate([[0], ends[:-1] + 1])

    def attr_index(mapping, idx, pv, pt):
        if mapping == 'ByPolygonVertex': return idx[pv] if idx is not None else pv
        if mapping in ('ByVertice', 'ByVertex'): return idx[pt] if idx is not None else pt
        raise ValueError('mapeamento %s não suportado' % mapping)
    key_to_v = {}; out_cp = []; out_n = []; out_u = []; tris = []
    for s, e in zip(starts, ends):
        poly = []
        for pv in range(s, e + 1):
            pt = int(cp[pv])
            ni = int(attr_index(nmap, nidx, pv, pt)); ui = int(attr_index(umap, uidx, pv, pt))
            k = (pt, ni, ui)
            v = key_to_v.get(k)
            if v is None:
                v = len(out_cp); key_to_v[k] = v; out_cp.append(pt); out_n.append(ni); out_u.append(ui)
            poly.append(v)
        for i in range(1, len(poly) - 1): tris.append((poly[0], poly[i], poly[i + 1]))
    out_cp = np.array(out_cp); pos = V[out_cp].astype(np.float32)
    nor = ndata[np.array(out_n)]; nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9); nor = nor.astype(np.float32)
    uv = udata[np.array(out_u)].copy(); uv[:, 1] = 1.0 - uv[:, 1]; uv = uv.astype(np.float32)
    idx = np.array(tris, dtype=np.uint32).reshape(-1)
    report['mesh'] = {'pontos': len(V), 'vertices': len(pos), 'triangulos': len(tris)}

    # ---------- pele ----------
    skin = next((n for n in objs.values() if n.name == 'Deformer' and n.props[2] == 'Skin'), None)
    clusters = [objs[c] for c in objs if objs[c].name == 'Deformer' and objs[c].props[2] == 'Cluster']
    bindpose = {}
    for pz in (n for n in objs.values() if n.name == 'Pose' and len(n.props) > 2 and n.props[2] == 'BindPose'):
        for pn in pz.findall('PoseNode'):
            bindpose[pn.find('Node').props[0]] = np.array(pn.find('Matrix').props[0]).reshape(4, 4).T
    if not bindpose: report['warnings'].append('sem BindPose: usando a pose de repouso dos nós')
    joints = []; ibms = []; weights_cp = [[] for _ in range(len(V))]
    for cl in clusters:
        bone = next((models[p] for c in conns if c[0] == 'OO' and c[2] == cl.props[0] and c[1] in models for p in [c[1]]), None)
        if bone is None: continue
        j = len(joints); joints.append(bone)
        # matriz de bind: pela BindPose (global do osso e da malha no momento do bind). Os campos Transform/TransformLink
        # do cluster não são usados diretamente porque exportadores diferentes (Autodesk x Blender/Meshy) gravam
        # convenções diferentes neles; TransformLink só entra se a BindPose não tiver o osso.
        TL = bindpose.get(bone.id)
        if TL is None: TL = np.array(cl.find('TransformLink').props[0]).reshape(4, 4).T
        MB = bindpose.get(mesh_model.id, glob(mesh_model))
        ibms.append(np.linalg.inv(TL) @ MB)
        if cl.find('Indexes'):
            for i, w in zip(cl.find('Indexes').props[0], cl.find('Weights').props[0]):
                if w > 0: weights_cp[i].append((w, j))
    # ossos sem cluster também entram no esqueleto (pontas, "headfront")
    def walk(m):
        yield m
        for c in m.children: yield from walk(c)
    limb_root = next(m for m in models.values() if m.kind == 'LimbNode' and (m.parent is None or m.parent.kind != 'LimbNode'))
    for m in walk(limb_root):
        if m.kind == 'LimbNode' and m not in joints:
            joints.append(m); ibms.append(np.linalg.inv(bindpose.get(m.id, glob(m))) @ bindpose.get(mesh_model.id, glob(mesh_model)))
    hips_j = joints.index(limb_root)
    J = np.zeros((len(V), 4), np.uint8); W = np.zeros((len(V), 4), np.float32); unweighted = 0
    for i, lst in enumerate(weights_cp):
        if not lst: J[i, 0] = hips_j; W[i, 0] = 1; unweighted += 1; continue
        lst.sort(reverse=True); lst = lst[:4]; s = sum(w for w, _ in lst)
        for k, (w, j) in enumerate(lst): J[i, k] = j; W[i, k] = w / s
    report['pele'] = {'ossos': len(joints), 'clusters': len(clusters), 'pontos_sem_peso': unweighted}
    J = J[out_cp]; W = W[out_cp]

    # ---------- material e textura ----------
    mat = next((n for n in objs.values() if n.name == 'Material'), None)
    MP = props70(mat) if mat else {}
    images = []; tex_slots = {}
    for c in conns:
        if c[0] == 'OP' and mat is not None and c[2] == mat.props[0] and objs.get(c[1]) is not None and objs[c[1]].name == 'Texture':
            tex = objs[c[1]]; slot = c[3]
            vid = next((objs[x[1]] for x in conns if x[0] == 'OO' and x[2] == tex.props[0] and objs.get(x[1]) is not None and objs[x[1]].name == 'Video'), None)
            content = vid.find('Content').props[0] if vid and vid.find('Content') else b''
            if not content: report['warnings'].append('textura %s sem conteúdo embutido' % slot); continue
            from PIL import Image
            im = Image.open(io.BytesIO(content)).convert('RGB')
            orig = im.size
            if tex_size and max(im.size) > tex_size: im = im.resize((tex_size, tex_size), Image.LANCZOS)
            b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
            tex_slots[slot] = len(images); images.append((b.getvalue(), slot, orig, im.size))
    report['texturas'] = [{'canal': s, 'original': o, 'gravada': n} for _, s, o, n in images]
    if not any(s in tex_slots for s in ('DiffuseColor', 'Diffuse', 'BaseColor', 'base_color_texture')):
        report['warnings'].append('o FBX não tem textura de cor (só %s); a cor vem do material (%s)' % (list(tex_slots) or 'nada', MP.get('DiffuseColor')))

    # ---------- animações ----------
    by_dst = {}
    for c in conns: by_dst.setdefault(c[2], []).append(c)
    stacks = [n for n in objs.values() if n.name == 'AnimationStack']
    anims_out = []
    for st in stacks:
        name = st.props[1].split('\x00')[0]
        P = props70(st)
        stop = P.get('LocalStop', P.get('ReferenceStop', [0]))[0] / TICKS
        start = P.get('LocalStart', [0])[0] / TICKS
        layers = [objs[c[1]] for c in by_dst.get(st.props[0], []) if c[0] == 'OO' and objs.get(c[1]) is not None and objs[c[1]].name == 'AnimationLayer']
        tracks = {}   # model id -> {'T': {x: (times, vals)}, ...}
        for L in layers[:1]:
            for c in by_dst.get(L.props[0], []):
                cn = objs.get(c[1])
                if cn is None or cn.name != 'AnimationCurveNode': continue
                tgt = next((x for x in conns if x[0] == 'OP' and x[1] == cn.props[0] and x[2] in models), None)
                if not tgt: continue
                ch = {'Lcl Translation': 'T', 'Lcl Rotation': 'R', 'Lcl Scaling': 'S'}.get(tgt[3])
                if not ch: continue
                defaults = props70(cn)
                comp = {}
                for x in by_dst.get(cn.props[0], []):
                    cv = objs.get(x[1])
                    if x[0] == 'OP' and cv is not None and cv.name == 'AnimationCurve':
                        t = np.array(cv.find('KeyTime').props[0], dtype=np.float64) / TICKS
                        v = np.array(cv.find('KeyValueFloat').props[0], dtype=np.float64)
                        comp[x[3][-1]] = (t, v)
                for a in 'XYZ':
                    if a not in comp and ('d|' + a) in defaults: comp[a] = (np.array([0.0]), np.array([defaults['d|' + a][0]]))
                tracks.setdefault(tgt[2], {})[ch] = comp
        n = max(2, int(round((stop - start) * FPS)) + 1)
        times = start + np.arange(n) / FPS
        times[-1] = min(times[-1], stop)
        A = {'name': name, 'dur': float(stop - start), 'frames': n, 'times': (times - start).astype(np.float32), 'ch': []}
        for mid, chs in tracks.items():
            m = models[mid]
            for ch, comp in chs.items():
                base = {'T': m.T, 'R': m.R, 'S': m.S}[ch]
                vals = np.zeros((n, 3))
                for k, a in enumerate('XYZ'):
                    for f, t in enumerate(times):
                        v = curve_eval(*comp[a], t) if a in comp else None
                        vals[f, k] = base[k] if v is None else v
                if ch == 'R':
                    qs = []; prev = None
                    for f in range(n):
                        q = np.array(m.quat(list(vals[f])))
                        if prev is not None and np.dot(q, prev) < 0: q = -q
                        qs.append(q); prev = q
                    A['ch'].append((m, 'rotation', np.array(qs, np.float32)))
                else:
                    A['ch'].append((m, 'translation' if ch == 'T' else 'scale', vals.astype(np.float32)))
        anims_out.append(A)
    report['animacoes'] = [{'nome': a['name'], 'segundos': round(a['dur'], 3), 'quadros': a['frames'], 'canais': len(a['ch'])} for a in anims_out]

    # ---------- glTF ----------
    bin_ = bytearray(); views = []; accs = []

    def add_view(data, target=None):
        while len(bin_) % 4: bin_.append(0)
        off = len(bin_); bin_.extend(data)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target: v['target'] = target
        views.append(v); return len(views) - 1

    def add_acc(arr, ctype, typ, target=None, minmax=False, normalized=False):
        arr = np.ascontiguousarray(arr)
        a = {'bufferView': add_view(arr.tobytes(), target), 'componentType': ctype, 'count': int(arr.shape[0]), 'type': typ}
        if normalized: a['normalized'] = True
        if minmax:
            a['min'] = [float(x) for x in np.atleast_1d(arr.min(axis=0))]; a['max'] = [float(x) for x in np.atleast_1d(arr.max(axis=0))]
        accs.append(a); return len(accs) - 1

    nodes = []; node_of = {}
    # raiz: centímetros -> metros
    nodes.append({'name': 'FC_Root', 'scale': [unit * 0.01] * 3, 'children': []})

    def add_node(m):
        if m is mesh_model: return None
        i = len(nodes); node_of[m.id] = i
        nd = {'name': m.name}
        if any(abs(x) > 1e-9 for x in m.T): nd['translation'] = [float(x) for x in m.T]
        q = m.quat()
        if abs(q[3]) < 0.9999999: nd['rotation'] = [float(x) for x in q]
        if any(abs(x - 1) > 1e-7 for x in m.S): nd['scale'] = [float(x) for x in m.S]
        nodes.append(nd)
        kids = [k for k in (add_node(c) for c in m.children) if k is not None]
        if kids: nd['children'] = kids
        return i
    for m in tops:
        k = add_node(m)
        if k is not None: nodes[0]['children'].append(k)

    ip = add_acc(pos, 5126, 'VEC3', 34962, True)
    inn = add_acc(nor, 5126, 'VEC3', 34962)
    iu = add_acc(uv, 5126, 'VEC2', 34962)
    ij = add_acc(J, 5121, 'VEC4', 34962)
    iw = add_acc(W, 5126, 'VEC4', 34962)
    ii = add_acc(idx.astype(np.uint16 if len(pos) < 65535 else np.uint32), 5123 if len(pos) < 65535 else 5125, 'SCALAR', 34963)
    dc = MP.get('DiffuseColor', [0.8, 0.8, 0.8])
    material = {'name': 'fcj_body', 'pbrMetallicRoughness': {'baseColorFactor': [float(dc[0]), float(dc[1]), float(dc[2]), 1.0], 'metallicFactor': 0.0, 'roughnessFactor': 0.75}}
    gltf_images = []; textures = []
    for data, slot, _, _ in images:
        gltf_images.append({'bufferView': add_view(data), 'mimeType': 'image/png', 'name': slot})
        textures.append({'source': len(gltf_images) - 1, 'sampler': 0})
    for slot, ti in tex_slots.items():
        if 'normal' in slot.lower() or 'bump' in slot.lower(): material['normalTexture'] = {'index': ti}
        elif 'diffuse' in slot.lower() or 'base' in slot.lower(): material['pbrMetallicRoughness']['baseColorTexture'] = {'index': ti}
        elif 'emiss' in slot.lower(): material['emissiveTexture'] = {'index': ti}
    ibm = add_acc(np.array([np.array(mat16(m), np.float32) for m in ibms], np.float32), 5126, 'MAT4')
    skin_j = [node_of[j.id] for j in joints]
    mesh_node = len(nodes)
    nodes.append({'name': 'Jogadora', 'mesh': 0, 'skin': 0})
    nodes[0]['children'].append(mesh_node)
    animations = []
    for A in anims_out:
        it = add_acc(A['times'], 5126, 'SCALAR', None, True)
        samplers = []; channels = []
        for m, path, vals in A['ch']:
            if m.id not in node_of: continue
            io_ = add_acc(vals, 5126, 'VEC4' if path == 'rotation' else 'VEC3')
            samplers.append({'input': it, 'output': io_, 'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers) - 1, 'target': {'node': node_of[m.id], 'path': path}})
        animations.append({'name': A['name'], 'samplers': samplers, 'channels': channels})
    g = {
        'asset': {'version': '2.0', 'generator': 'FOOTBALL CAREER 3D tools/fbx2glb.py'},
        'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes,
        'meshes': [{'name': 'Jogadora', 'primitives': [{'attributes': {'POSITION': ip, 'NORMAL': inn, 'TEXCOORD_0': iu, 'JOINTS_0': ij, 'WEIGHTS_0': iw}, 'indices': ii, 'material': 0}]}],
        'materials': [material], 'skins': [{'name': 'mixamorig', 'joints': skin_j, 'inverseBindMatrices': ibm, 'skeleton': node_of[limb_root.id]}],
        'animations': animations, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': 0}]
    }
    if gltf_images:
        g['images'] = gltf_images; g['textures'] = textures
        g['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
    while len(bin_) % 4: bin_.append(0)
    g['buffers'][0]['byteLength'] = len(bin_)
    js = json.dumps(g, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_))
    out += struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    with open(dst, 'wb') as f: f.write(out)
    report['arquivo'] = {'saida': dst, 'bytes': len(out)}
    # dados para o gerador de máscaras (tools/mascaras-jogadora.py)
    report['_mesh'] = {'pos': pos, 'nor': nor, 'uv': uv, 'idx': idx, 'J': J, 'W': W, 'joints': [j.name for j in joints], 'bind': [glob(j) for j in joints], 'mesh_glob': glob(mesh_model)}
    return report


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2: print(__doc__); sys.exit(1)
    ts = 1024
    if '--tex' in a: ts = int(a[a.index('--tex') + 1])
    r = convert(a[0], a[1], ts)
    r.pop('_mesh', None)
    print(json.dumps(r, indent=1, ensure_ascii=False, default=str))
