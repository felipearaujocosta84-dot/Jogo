#!/usr/bin/env python3
"""Gera o APK Android de "Lâminas do Eclipse" sem precisar do Android SDK.

O app é uma Activity com WebView (android/src) que abre o jogo copiado para assets/www.
O manifesto binário (AXML) e a tabela de recursos (resources.arsc) são escritos por este script;
o Java é compilado com javac, convertido para DEX com o dx e assinado com a apksig (esquema v2).

Dependências (baixadas do Maven Central para android/.deps na primeira execução):
  - org.robolectric:android-all            (classes do Android 14 para compilar)
  - com.jakewharton.android.repackaged:dalvik-dx  (compilador DEX)
  - com.android.tools.build:apksig         (assinatura oficial de APK)
Requer JDK 11+ (javac, java, keytool) e Python 3.

Uso: python3 android/construir_apk.py
Saída: dist/LaminasDoEclipse.apk
"""
import os, struct, subprocess, sys, shutil, urllib.request, zipfile, zlib

AQUI = os.path.dirname(os.path.abspath(__file__))
JOGO = os.path.dirname(AQUI)
DEPS = os.path.join(AQUI, '.deps')
OBRA = os.path.join(AQUI, '.build')
DIST = os.path.join(JOGO, 'dist')
CHAVE = os.path.join(AQUI, 'chave', 'laminas.p12')
SENHA = os.environ.get('LAMINAS_SENHA', 'laminas-eclipse')
ALIAS = 'laminas'

PACOTE = 'com.laminas.eclipse'
VERSAO_CODIGO = 7
VERSAO_NOME = '1.6'
MIN_SDK, ALVO_SDK = 24, 34   # Android 7.0+ (assinatura v2)

MAVEN = 'https://repo1.maven.org/maven2/'
ARTEFATOS = {
    'android-all.jar': 'org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar',
    'dx.jar': 'com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar',
    'apksig.jar': 'com/android/tools/build/apksig/2.3.0/apksig-2.3.0.jar',
}
# arquivos do jogo que vão para dentro do APK
CONTEUDO = ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets/personagens', 'assets/icones', 'assets/arenas', 'assets/titulo', 'assets/musica', 'assets/personagens.json']

# IDs de atributos do framework (android.R.attr)
ATTR = {
    'theme': 0x01010000, 'label': 0x01010001, 'icon': 0x01010002, 'name': 0x01010003,
    'exported': 0x01010010, 'launchMode': 0x0101001d, 'screenOrientation': 0x0101001e,
    'configChanges': 0x0101001f, 'minSdkVersion': 0x0101020c, 'versionCode': 0x0101021b,
    'versionName': 0x0101021c, 'targetSdkVersion': 0x01010270, 'allowBackup': 0x01010280,
    'hardwareAccelerated': 0x010102d3,
}
TEMA_TELA_CHEIA = 0x01030007   # android.R.style.Theme_NoTitleBar_Fullscreen
ICONE = 0x7f010000             # @mipmap/ic_launcher (gerado em resources.arsc)
NS = 'http://schemas.android.com/apk/res/android'

T_REF, T_STR, T_DEC, T_HEX, T_BOOL = 0x01, 0x03, 0x10, 0x11, 0x12


def baixar():
    os.makedirs(DEPS, exist_ok=True)
    for nome, caminho in ARTEFATOS.items():
        destino = os.path.join(DEPS, nome)
        if not os.path.exists(destino):
            print('baixando', nome, '...')
            urllib.request.urlretrieve(MAVEN + caminho, destino + '.tmp')
            os.replace(destino + '.tmp', destino)


# ---------------------------------------------------------------- formato binário do Android
def pool_strings(strings):
    """ResStringPool em UTF-16."""
    offs, dados = [], b''
    for s in strings:
        offs.append(len(dados))
        u = s.encode('utf-16-le')
        n = len(u) // 2
        assert n < 0x8000
        dados += struct.pack('<H', n) + u + b'\0\0'
    while len(dados) % 4: dados += b'\0'
    cab = 28
    inicio = cab + 4 * len(strings)
    corpo = b''.join(struct.pack('<I', o) for o in offs) + dados
    return struct.pack('<HHIIIIII', 0x0001, cab, cab + len(corpo), len(strings), 0, 0, inicio, 0) + corpo


class Elem:
    def __init__(self, nome, attrs=None, filhos=None):
        self.nome, self.attrs, self.filhos = nome, attrs or [], filhos or []


def axml(raiz):
    """Codifica uma árvore de Elem como XML binário (AndroidManifest.xml compilado).
    attrs: (nome, tipo, valor, com_namespace)."""
    # nomes de atributos com ID de recurso vêm primeiro no pool, na ordem do mapa de recursos
    com_id = []
    def coletar(e):
        for n, t, v, ns in e.attrs:
            if ns and n not in com_id: com_id.append(n)
        for f in e.filhos: coletar(f)
    coletar(raiz)
    com_id.sort(key=lambda n: ATTR[n])
    strings = list(com_id)
    def idx(s):
        if s not in strings: strings.append(s)
        return strings.index(s)
    idx('android'); idx(NS)
    def pre(e):
        idx(e.nome)
        for n, t, v, ns in e.attrs:
            idx(n)
            if t == T_STR: idx(v)
        for f in e.filhos: pre(f)
    pre(raiz)

    corpo = []
    linha = [1]
    def no(tipo, extra):
        cab = struct.pack('<HHIII', tipo, 16, 16 + len(extra), linha[0], 0xFFFFFFFF)
        linha[0] += 1
        corpo.append(cab + extra)
    no(0x0100, struct.pack('<II', idx('android'), idx(NS)))
    def emitir(e):
        attrs = sorted(e.attrs, key=lambda a: (0, ATTR[a[0]]) if a[3] else (1, a[0]))
        dados = b''
        for n, t, v, ns in attrs:
            if t == T_STR: bruto, d = idx(v), idx(v)
            elif t == T_BOOL: bruto, d = 0xFFFFFFFF, (0xFFFFFFFF if v else 0)
            else: bruto, d = 0xFFFFFFFF, v
            dados += struct.pack('<IIIHBBI', idx(NS) if ns else 0xFFFFFFFF, idx(n), bruto, 8, 0, t, d)
        no(0x0102, struct.pack('<IIHHHHHH', 0xFFFFFFFF, idx(e.nome), 20, 20, len(attrs), 0, 0, 0) + dados)
        for f in e.filhos: emitir(f)
        no(0x0103, struct.pack('<II', 0xFFFFFFFF, idx(e.nome)))
    emitir(raiz)
    no(0x0101, struct.pack('<II', idx('android'), idx(NS)))

    sp = pool_strings(strings)
    mapa = struct.pack('<HHI', 0x0180, 8, 8 + 4 * len(com_id)) + b''.join(struct.pack('<I', ATTR[n]) for n in com_id)
    resto = sp + mapa + b''.join(corpo)
    return struct.pack('<HHI', 0x0003, 8, 8 + len(resto)) + resto


def arsc():
    """resources.arsc com um único recurso: @mipmap/ic_launcher -> res/mipmap/ic_launcher.png."""
    valores = pool_strings(['res/mipmap/ic_launcher.png'])
    tipos = pool_strings(['mipmap'])
    chaves = pool_strings(['ic_launcher'])
    spec = struct.pack('<HHIBBHI', 0x0202, 16, 16 + 4, 1, 0, 0, 1) + struct.pack('<I', 0)
    config = struct.pack('<I', 64) + b'\0' * 60
    cab_tipo = 20 + len(config)
    entrada = struct.pack('<HHI', 8, 0, 0) + struct.pack('<HBBI', 8, 0, T_STR, 0)
    corpo_tipo = struct.pack('<I', 0) + entrada
    tipo = struct.pack('<HHIBBHII', 0x0201, cab_tipo, cab_tipo + len(corpo_tipo), 1, 0, 0, 1, cab_tipo + 4) + config + corpo_tipo
    nome = PACOTE.encode('utf-16-le').ljust(256, b'\0')
    cab_pac = 288
    off_tipos = cab_pac
    off_chaves = off_tipos + len(tipos)
    conteudo = tipos + chaves + spec + tipo
    pacote = struct.pack('<HHII', 0x0200, cab_pac, cab_pac + len(conteudo), 0x7f) + nome + \
        struct.pack('<IIIII', off_tipos, 1, off_chaves, 1, 0) + conteudo
    resto = valores + pacote
    return struct.pack('<HHII', 0x0002, 12, 12 + len(resto), 1) + resto


def manifesto():
    A = lambda n, t, v: (n, t, v, True)
    atividade = Elem('activity', [
        A('name', T_STR, PACOTE + '.MainActivity'), A('label', T_STR, 'Lâminas do Eclipse'),
        A('exported', T_BOOL, True), A('launchMode', T_DEC, 2), A('screenOrientation', T_DEC, 6),
        A('configChanges', T_HEX, 0x0FF0), A('theme', T_REF, TEMA_TELA_CHEIA),
    ], [Elem('intent-filter', [], [
        Elem('action', [A('name', T_STR, 'android.intent.action.MAIN')]),
        Elem('category', [A('name', T_STR, 'android.intent.category.LAUNCHER')]),
    ])])
    app = Elem('application', [
        A('label', T_STR, 'Lâminas do Eclipse'), A('icon', T_REF, ICONE), A('theme', T_REF, TEMA_TELA_CHEIA),
        A('hardwareAccelerated', T_BOOL, True), A('allowBackup', T_BOOL, True),
    ], [atividade])
    return Elem('manifest', [
        A('versionCode', T_DEC, VERSAO_CODIGO), A('versionName', T_STR, VERSAO_NOME), ('package', T_STR, PACOTE, False),
    ], [
        Elem('uses-sdk', [A('minSdkVersion', T_DEC, MIN_SDK), A('targetSdkVersion', T_DEC, ALVO_SDK)]),
        Elem('uses-permission', [A('name', T_STR, 'android.permission.VIBRATE')]),
        Elem('uses-permission', [A('name', T_STR, 'android.permission.INTERNET')]),          # sala na Wi-Fi local (TCP)
        Elem('uses-permission', [A('name', T_STR, 'android.permission.ACCESS_NETWORK_STATE')]),
        Elem('uses-permission', [A('name', T_STR, 'android.permission.ACCESS_WIFI_STATE')]),
        app,
    ])


# ---------------------------------------------------------------- compilação
def rodar(cmd):
    print('$', ' '.join(cmd[:4]), '...')
    subprocess.run(cmd, check=True)


def compilar_dex():
    classes = os.path.join(OBRA, 'classes')
    shutil.rmtree(classes, ignore_errors=True); os.makedirs(classes)
    fontes = [os.path.join(r, f) for r, _, fs in os.walk(os.path.join(AQUI, 'src')) for f in fs if f.endswith('.java')]
    rodar(['javac', '-nowarn', '--release', '8', '-cp', os.path.join(DEPS, 'android-all.jar'), '-d', classes] + fontes)
    dex = os.path.join(OBRA, 'classes.dex')
    rodar(['java', '-cp', os.path.join(DEPS, 'dx.jar'), 'com.android.dx.command.Main', '--dex',
           '--min-sdk-version=' + str(MIN_SDK), '--output=' + dex, classes])
    return dex


def gerar_chave():
    if os.path.exists(CHAVE): return
    os.makedirs(os.path.dirname(CHAVE), exist_ok=True)
    rodar(['keytool', '-genkeypair', '-keystore', CHAVE, '-storetype', 'PKCS12', '-storepass', SENHA,
           '-keypass', SENHA, '-alias', ALIAS, '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000',
           '-dname', 'CN=Laminas do Eclipse, O=Laminas, C=BR'])


def escrever_zip(destino, dex, icone):
    """Monta o APK sem assinatura; resources.arsc e PNG ficam sem compressão e alinhados a 4 bytes."""
    entradas = [
        ('AndroidManifest.xml', axml(manifesto()), True),
        ('resources.arsc', arsc(), False),
        ('classes.dex', open(dex, 'rb').read(), True),
        ('res/mipmap/ic_launcher.png', open(icone, 'rb').read(), False),
    ]
    for item in CONTEUDO:
        base = os.path.join(JOGO, item)
        arquivos = [base] if os.path.isfile(base) else sorted(
            os.path.join(r, f) for r, _, fs in os.walk(base) for f in fs if not f.startswith('_'))
        for f in arquivos:
            rel = os.path.relpath(f, JOGO).replace(os.sep, '/')
            entradas.append(('assets/www/' + rel, open(f, 'rb').read(), not rel.endswith('.png')))
    with zipfile.ZipFile(destino, 'w') as z:
        for nome, dados, comprimir in entradas:
            zi = zipfile.ZipInfo(nome, date_time=(2026, 1, 1, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED if comprimir else zipfile.ZIP_STORED
            if not comprimir:
                inicio = z.fp.tell() + 30 + len(nome.encode())
                pad = (4 - (inicio + 6) % 4) % 4
                zi.extra = struct.pack('<HHH', 0xD935, 2 + pad, 4) + b'\0' * pad
            z.writestr(zi, dados)


def checar_alinhamento(apk):
    with zipfile.ZipFile(apk) as z, open(apk, 'rb') as f:
        for zi in z.infolist():
            if zi.compress_type == zipfile.ZIP_STORED:
                f.seek(zi.header_offset + 26)
                n, e = struct.unpack('<HH', f.read(4))
                ini = zi.header_offset + 30 + n + e
                if ini % 4: raise SystemExit('entrada desalinhada: ' + zi.filename)


def main():
    # nomes/títulos/cores do elenco: assets/personagens.json -> js/data/elenco-config.js
    sys.path.insert(0, os.path.join(JOGO, 'tools'))
    import importar_elenco
    importar_elenco.gerar_config_js()
    baixar()
    os.makedirs(OBRA, exist_ok=True); os.makedirs(DIST, exist_ok=True)
    dex = compilar_dex()
    gerar_chave()
    cru = os.path.join(OBRA, 'sem-assinatura.apk')
    escrever_zip(cru, dex, os.path.join(JOGO, 'assets', 'icones', 'icone-192.png'))
    ferramentas = os.path.join(OBRA, 'ferramentas')
    os.makedirs(ferramentas, exist_ok=True)
    apksig = os.path.join(DEPS, 'apksig.jar')
    rodar(['javac', '-nowarn', '-cp', apksig, '-d', ferramentas, os.path.join(AQUI, 'ferramentas', 'Assinar.java')])
    final = os.path.join(DIST, 'LaminasDoEclipse.apk')
    rodar(['java', '--add-exports', 'java.base/sun.security.x509=ALL-UNNAMED', '--add-exports', 'java.base/sun.security.pkcs=ALL-UNNAMED',
           '--add-exports', 'java.base/sun.security.util=ALL-UNNAMED', '-cp', apksig + os.pathsep + ferramentas, 'Assinar', cru, final, CHAVE, SENHA, ALIAS])
    checar_alinhamento(final)
    print('\nAPK pronto:', final, '(%.1f MB)' % (os.path.getsize(final) / 1e6))


if __name__ == '__main__':
    main()
