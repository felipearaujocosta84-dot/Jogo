"""Leitor de FBX binário (versão 7.x) sem dependências — usado por tools/fbx2glb.py.
Devolve uma árvore de nós: (nome, propriedades, filhos)."""
import struct, zlib


class Node:
    __slots__ = ('name', 'props', 'children')

    def __init__(self, name, props, children):
        self.name, self.props, self.children = name, props, children

    def find(self, name):
        for c in self.children:
            if c.name == name:
                return c
        return None

    def findall(self, name):
        return [c for c in self.children if c.name == name]

    def __repr__(self):
        return f'<{self.name} {self.props[:3]!r} +{len(self.children)}>'


def _arr(data, o, code):
    n, enc, clen = struct.unpack_from('<III', data, o)
    o += 12
    raw = data[o:o + clen]
    o += clen
    if enc == 1:
        raw = zlib.decompress(raw)
    fmt = {'f': 'f', 'd': 'd', 'l': 'q', 'i': 'i', 'b': 'B'}[code]
    import array
    a = array.array(fmt)
    a.frombytes(raw[:n * a.itemsize])
    return list(a), o


def _prop(data, o):
    c = chr(data[o]); o += 1
    if c == 'Y': return struct.unpack_from('<h', data, o)[0], o + 2
    if c == 'C': return bool(data[o]), o + 1
    if c == 'I': return struct.unpack_from('<i', data, o)[0], o + 4
    if c == 'F': return struct.unpack_from('<f', data, o)[0], o + 4
    if c == 'D': return struct.unpack_from('<d', data, o)[0], o + 8
    if c == 'L': return struct.unpack_from('<q', data, o)[0], o + 8
    if c in 'fdlib': return _arr(data, o, c)
    if c in 'SR':
        n = struct.unpack_from('<I', data, o)[0]; o += 4
        b = data[o:o + n]; o += n
        if c == 'S':
            return b.decode('utf-8', 'replace'), o
        return b, o
    raise ValueError('tipo de propriedade FBX desconhecido %r em %d' % (c, o))


def _node(data, o, ver):
    if ver >= 7500:
        end, np, plen = struct.unpack_from('<QQQ', data, o); o += 24
    else:
        end, np, plen = struct.unpack_from('<III', data, o); o += 12
    nlen = data[o]; o += 1
    if end == 0:
        return None, o
    name = data[o:o + nlen].decode('ascii', 'replace'); o += nlen
    props = []
    for _ in range(np):
        v, o = _prop(data, o)
        props.append(v)
    kids = []
    sentinel = 25 if ver >= 7500 else 13
    while o < end - sentinel or (o < end and data[o:o + sentinel] != b'\0' * sentinel):
        if o >= end:
            break
        k, o = _node(data, o, ver)
        if k is None:
            break
        kids.append(k)
    return Node(name, props, kids), end


def parse(path):
    data = open(path, 'rb').read()
    if not data.startswith(b'Kaydara FBX Binary'):
        raise ValueError('não é FBX binário (FBX em texto/ASCII não é suportado)')
    ver = struct.unpack_from('<I', data, 23)[0]
    o = 27
    top = []
    while o < len(data):
        n, o2 = _node(data, o, ver)
        if n is None:
            break
        top.append(n); o = o2
    return Node('root', [ver], top)
