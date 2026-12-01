#!/usr/bin/env python3
"""FOOTBALL CAREER 3D — reduz o peso das TEXTURAS de um GLB para o celular, sem mexer em malha, esqueleto,
materiais ou animações (o resto do arquivo é copiado byte a byte).

Uso: python3 -I tools/otimizar-glb.py entrada.glb saida.glb [--cor 2048] [--outras 1024]
  - textura de cor (baseColorTexture): JPEG qualidade 92, no máximo --cor pixels (padrão 2048: rosto nítido);
  - normal map: PNG, no máximo --outras pixels (padrão 1024);
  - metal/rugosidade e demais: JPEG qualidade 90, no máximo --outras pixels.
Texturas com transparência (canal alfa usado) continuam em PNG.
"""
import sys, json, struct, io
from PIL import Image


def main(src, dst, cor=2048, outras=1024):
    d = open(src, 'rb').read()
    assert d[:4] == b'glTF', 'não é GLB'
    jl = struct.unpack_from('<I', d, 12)[0]
    g = json.loads(d[20:20 + jl])
    b0 = 20 + jl + 8
    blen = struct.unpack_from('<I', d, 20 + jl)[0]
    binc = d[b0:b0 + blen]
    role = {}
    for m in g.get('materials', []):
        pbr = m.get('pbrMetallicRoughness', {})
        if 'baseColorTexture' in pbr: role[g['textures'][pbr['baseColorTexture']['index']]['source']] = 'cor'
        if 'normalTexture' in m: role[g['textures'][m['normalTexture']['index']]['source']] = 'normal'
    newimg = {}
    rep = []
    for i, im in enumerate(g.get('images', [])):
        bv = g['bufferViews'][im['bufferView']]
        raw = binc[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        I = Image.open(io.BytesIO(raw)); I.load()
        alpha = I.mode in ('RGBA', 'LA') and I.getchannel('A').getextrema()[0] < 250
        r = role.get(i, 'outra')
        lim = cor if r == 'cor' else outras
        J = I.convert('RGBA' if alpha else 'RGB')
        if max(J.size) > lim: J = J.resize((lim, lim * J.size[1] // J.size[0]), Image.LANCZOS)
        b = io.BytesIO()
        if alpha or r == 'normal': J.save(b, 'PNG', optimize=True); mime = 'image/png'
        else: J.save(b, 'JPEG', quality=92 if r == 'cor' else 90, optimize=True); mime = 'image/jpeg'
        newimg[im['bufferView']] = b.getvalue(); im['mimeType'] = mime
        rep.append((im.get('name'), r, I.size, J.size, len(raw), len(b.getvalue())))
    out = bytearray()
    for k, bv in enumerate(g['bufferViews']):
        data = newimg.get(k)
        if data is None: data = binc[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        while len(out) % 4: out.append(0)
        bv['byteOffset'] = len(out); bv['byteLength'] = len(data); bv['buffer'] = 0
        out.extend(data)
    while len(out) % 4: out.append(0)
    g['buffers'] = [{'byteLength': len(out)}]
    js = json.dumps(g, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    res = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
    open(dst, 'wb').write(res)
    for n, r, a, b, s0, s1 in rep: print(f'{n}: {r} {a[0]}x{a[1]} -> {b[0]}x{b[1]}  {s0 // 1024} KB -> {s1 // 1024} KB')
    print(f'arquivo: {len(d) // 1024} KB -> {len(res) // 1024} KB')


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2: print(__doc__); sys.exit(1)
    kw = {}
    if '--cor' in a: kw['cor'] = int(a[a.index('--cor') + 1])
    if '--outras' in a: kw['outras'] = int(a[a.index('--outras') + 1])
    main(a[0], a[1], **kw)
