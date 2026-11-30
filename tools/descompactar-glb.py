#!/usr/bin/env python3
"""Descompacta um GLB com EXT_meshopt_compression (vértices v0 e índices v0/v1, sem filtros)
para um GLB comum, que o Babylon.js abre offline (sem baixar o decodificador da internet).

Uso: python3 tools/descompactar-glb.py entrada.glb saida.glb
Também confere a geometria decodificada (índices dentro do limite, pesos somando 255 etc.)."""
import json, struct, sys


def unzigzag8(v):
    return ((-(v & 1)) ^ (v >> 1)) & 0xFF


def decode_bytes_group(data, pos, out, bitslog2):
    if bitslog2 == 0:
        out.extend([0] * 16); return pos
    if bitslog2 == 3:
        out.extend(data[pos:pos + 16]); return pos + 16
    bits = 2 if bitslog2 == 1 else 4
    nbytes = 4 if bits == 2 else 8
    var = pos + nbytes
    sentinel = (1 << bits) - 1
    for b in range(nbytes):
        byte = data[pos + b]
        for _ in range(8 // bits):
            enc = byte >> (8 - bits)
            byte = (byte << bits) & 0xFF
            if enc == sentinel:
                out.append(data[var]); var += 1
            else:
                out.append(enc)
    return var


def decode_bytes(data, pos, size):
    header_size = (size // 16 + 3) // 4
    header = data[pos:pos + header_size]; pos += header_size
    out = []
    for i in range(0, size, 16):
        g = i // 16
        bl = (header[g // 4] >> ((g % 4) * 2)) & 3
        pos = decode_bytes_group(data, pos, out, bl)
    return pos, out


def vertex_block_size(vs):
    r = 8192 // vs
    r &= ~15
    return min(r, 256)


def decode_vertex_buffer(data, count, vs):
    assert data[0] & 0xF0 == 0xA0, 'cabeçalho de vértices'
    assert data[0] & 0x0F == 0, 'versão de vértices não suportada: %d' % (data[0] & 15)
    pos = 1
    last = list(data[len(data) - vs:])
    out = bytearray(count * vs)
    bs = vertex_block_size(vs)
    off = 0
    while off < count:
        n = min(bs, count - off)
        aligned = (n + 15) & ~15
        for k in range(vs):
            pos, buf = decode_bytes(data, pos, aligned)
            p = last[k]
            for i in range(n):
                p = (p + unzigzag8(buf[i])) & 0xFF
                out[(off + i) * vs + k] = p
            last[k] = p
        off += n
    tail = max(vs, 32)
    assert len(data) - pos == tail, 'resto inesperado: %d != %d' % (len(data) - pos, tail)
    return bytes(out)


def decode_vbyte(data, pos):
    r = 0; shift = 0
    while True:
        b = data[pos]; pos += 1
        r |= (b & 0x7F) << shift
        if b < 0x80: return r, pos
        shift += 7


def decode_index_buffer(data, count, isize):
    assert data[0] & 0xF0 == 0xE0, 'cabeçalho de índices'
    version = data[0] & 0x0F
    fecmax = 13 if version >= 1 else 15
    code = 1
    dpos = 1 + count // 3
    safe_end = len(data) - 16
    aux_table = data[safe_end:]
    ef = [[0xFFFFFFFF, 0xFFFFFFFF] for _ in range(16)]; vf = [0xFFFFFFFF] * 16
    efo = vfo = 0
    nxt = last = 0
    out = []

    def push_v(v, cond=1):
        nonlocal vfo
        vf[vfo] = v; vfo = (vfo + cond) & 15

    def push_e(a, b):
        nonlocal efo
        ef[efo][0] = a; ef[efo][1] = b; efo = (efo + 1) & 15

    def dec_index(pos, last):
        v, pos = decode_vbyte(data, pos)
        d = (v >> 1) ^ (-(v & 1) & 0xFFFFFFFF)
        return (last + d) & 0xFFFFFFFF, pos

    for i in range(0, count, 3):
        ct = data[code]; code += 1
        if ct < 0xF0:
            fe = ct >> 4
            a, b = ef[(efo - 1 - fe) & 15]
            fec = ct & 15
            if fec < fecmax:
                cf = vf[(vfo - 1 - fec) & 15]
                c = nxt if fec == 0 else cf
                f0 = 1 if fec == 0 else 0
                nxt += f0
                out += [a, b, c]
                push_v(c, f0); push_e(c, b); push_e(a, c)
            else:
                if fec != 15:
                    c = (last + (fec - (fec ^ 3))) & 0xFFFFFFFF
                else:
                    c, dpos = dec_index(dpos, last)
                last = c
                out += [a, b, c]
                push_v(c); push_e(c, b); push_e(a, c)
        elif ct < 0xFE:
            aux = aux_table[ct & 15]
            feb = aux >> 4; fec = aux & 15
            a = nxt; nxt += 1
            bf = vf[(vfo - feb) & 15]
            b = nxt if feb == 0 else bf
            feb0 = 1 if feb == 0 else 0; nxt += feb0
            cf = vf[(vfo - fec) & 15]
            c = nxt if fec == 0 else cf
            fec0 = 1 if fec == 0 else 0; nxt += fec0
            out += [a, b, c]
            push_v(a); push_v(b, feb0); push_v(c, fec0)
            push_e(b, a); push_e(c, b); push_e(a, c)
        else:
            aux = data[dpos]; dpos += 1
            fea = 0 if ct == 0xFE else 15
            feb = aux >> 4; fec = aux & 15
            if aux == 0: nxt = 0
            if fea == 0: a = nxt; nxt += 1
            else: a = 0
            if feb == 0: b = nxt; nxt += 1
            else: b = vf[(vfo - feb) & 15]
            if fec == 0: c = nxt; nxt += 1
            else: c = vf[(vfo - fec) & 15]
            if fea == 15: a, dpos = dec_index(dpos, last); last = a
            if feb == 15: b, dpos = dec_index(dpos, last); last = b
            if fec == 15: c, dpos = dec_index(dpos, last); last = c
            out += [a, b, c]
            push_v(a); push_v(b, 1 if feb in (0, 15) else 0); push_v(c, 1 if fec in (0, 15) else 0)
            push_e(b, a); push_e(c, b); push_e(a, c)
    assert dpos == safe_end, 'fim dos índices inesperado %d != %d' % (dpos, safe_end)
    fmt = '<%d%s' % (len(out), 'H' if isize == 2 else 'I')
    return struct.pack(fmt, *out)


def main(src, dst):
    d = open(src, 'rb').read()
    clen, = struct.unpack('<I', d[12:16])
    j = json.loads(d[20:20 + clen])
    binoff = 20 + clen + 8
    blen, = struct.unpack('<I', d[20 + clen:24 + clen])
    bin0 = d[binoff:binoff + blen]
    newbin = bytearray()

    def append(b):
        while len(newbin) % 4: newbin.append(0)
        o = len(newbin); newbin.extend(b); return o
    for bv in j['bufferViews']:
        e = bv.get('extensions', {}).get('EXT_meshopt_compression')
        if e:
            src_b = bin0[e.get('byteOffset', 0):e.get('byteOffset', 0) + e['byteLength']]
            if e['mode'] == 'ATTRIBUTES':
                raw = decode_vertex_buffer(src_b, e['count'], e['byteStride'])
            elif e['mode'] == 'TRIANGLES':
                raw = decode_index_buffer(src_b, e['count'], e['byteStride'])
            else:
                raise SystemExit('modo não suportado: ' + e['mode'])
            assert e.get('filter', 'NONE') == 'NONE', 'filtro não suportado'
            bv.pop('extensions'); bv['buffer'] = 0; bv['byteOffset'] = append(raw); bv['byteLength'] = len(raw)
        else:
            raw = bin0[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
            bv['buffer'] = 0; bv['byteOffset'] = append(raw)
    j['buffers'] = [{'byteLength': len(newbin)}]
    for k in ('extensionsUsed', 'extensionsRequired'):
        if k in j: j[k] = [x for x in j[k] if x != 'EXT_meshopt_compression']
    # conferências
    acc = j['accessors']
    def view(a):
        bv = j['bufferViews'][a['bufferView']]; return newbin, bv.get('byteOffset', 0) + a.get('byteOffset', 0), bv.get('byteStride')
    for m in j['meshes']:
        for p in m['primitives']:
            nv = acc[p['attributes']['POSITION']]['count']
            ia = acc[p['indices']]; b, o, _ = view(ia)
            idx = struct.unpack_from('<%dH' % ia['count'], b, o)
            assert max(idx) < nv, 'índice fora do limite'
            wa = acc[p['attributes']['WEIGHTS_0']]; b, o, st = view(wa)
            for i in range(0, wa['count'], 97):
                w = b[o + i * (st or 4):o + i * (st or 4) + 4]
                assert 250 <= sum(w) <= 260, 'pesos não somam 255: %s' % list(w)
            ja = acc[p['attributes']['JOINTS_0']]; b, o, st = view(ja)
            assert max(b[o:o + ja['count'] * 4]) < 80, 'osso fora do limite'
            print('primitiva ok: %d vértices, %d triângulos' % (nv, ia['count'] // 3))
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    while len(newbin) % 4: newbin.append(0)
    total = 12 + 8 + len(js) + 8 + len(newbin)
    out = struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(newbin), b'BIN\x00') + bytes(newbin)
    open(dst, 'wb').write(out)
    print('gravado', dst, len(out), 'bytes')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
