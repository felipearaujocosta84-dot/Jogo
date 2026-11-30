#!/usr/bin/env python3
"""Importa dados abertos do OpenFootball (domínio público, CC0) para o banco mundial do jogo.

Uso (precisa de git e python3):
    python3 tools/importar-openfootball.py [pasta-de-trabalho]
Ele baixa (ou atualiza) os repositórios openfootball/football.json e openfootball/clubs
e gera js/data/world-real.js. Rode de novo a cada temporada para atualizar participantes,
tabelas finais e estádios. Cores e dados extras ficam em tools/dados-extras.json (editável).
"""
import json, os, re, subprocess, sys, unicodedata, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ofb'
EXTRA = json.load(open(os.path.join(ROOT, 'tools', 'dados-extras.json'), encoding='utf-8'))

def git_get(repo):
    d = os.path.join(WORK, repo)
    if os.path.isdir(d):
        subprocess.run(['git', '-C', d, 'pull', '-q', '--depth', '1'], check=False)
    else:
        os.makedirs(WORK, exist_ok=True)
        subprocess.run(['git', 'clone', '-q', '--depth', '1', 'https://github.com/openfootball/' + repo, d], check=True)
    return d

FJ = git_get('football.json')
CL = git_get('clubs')

def norm(s):
    s = re.sub(r'\s+[A-Z]{2}$', '', s.strip())   # sufixo de estado (ex.: "Goiás GO")
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\b(fc|cf|sc|ac|afc|cd|sd|ud|club|de|futbol|football|calcio|sv|vfl|vfb|tsg|rc|as|ss|ssc|us|1\.|fk|sk|nk|bk|if|cr|ec|se|ca|sa|the|kv|krc|rsc|ogc|losc|real|do|da|dos|clube|af|fbc|fbpa|fr|cr|ec)\b', ' ', s)
    return re.sub(r'[^a-z0-9]+', '', s)

# ---------- clubes do repositório openfootball/clubs ----------
CLUB_META = {}   # (pais, nome normalizado) -> meta
def parse_clubs_file(path, country):
    cur = None
    for raw in open(path, encoding='utf-8', errors='ignore'):
        line = raw.split('#')[0].rstrip()
        if not line.strip() or line.lstrip().startswith('='):
            continue
        if line.lstrip().startswith('|'):
            if cur:
                for alt in line.strip()[1:].split('|'):
                    alt = alt.strip()
                    if alt: CLUB_META.setdefault((country, norm(alt)), cur)
            continue
        if line[0] in ' \t':
            continue
        parts = [p.strip() for p in line.split(',')]
        name = parts[0]
        if not name or name.startswith('['): continue
        meta = {'name': name}
        for p in parts[1:]:
            if re.fullmatch(r'\d{4}', p): meta['founded'] = int(p)
            elif p.startswith('@'): meta['stadium'] = p[1:].strip()
            elif p and 'city' not in meta and not re.search(r'\d', p): meta['city'] = re.sub(r'\s*\(.*\)', '', p).strip()
        cur = meta
        CLUB_META.setdefault((country, norm(name)), meta)

for cfg in EXTRA['countries'].values():
    for folder in cfg.get('clubsDirs', []):
        d = os.path.join(CL, folder)
        if not os.path.isdir(d): continue
        for f in sorted(os.listdir(d)):
            if f.endswith('.clubs.txt') or (f.endswith('.txt') and 'clubs' in f and 'props' not in f and 'history' not in f and 'wiki' not in f):
                parse_clubs_file(os.path.join(d, f), cfg['code3'])

def meta_for(country, name):
    for c in [country] + EXTRA['countries'].get(country, {}).get('alsoCountries', []):
        m = CLUB_META.get((c, norm(name)))
        if m: return m
    return None

# ---------- temporadas disponíveis ----------
def seasons():
    out = []
    for d in os.listdir(FJ):
        if re.fullmatch(r'\d{4}(-\d{2})?', d): out.append(d)
    return sorted(out, key=lambda s: (int(s[:4]), len(s)))

SEASONS = seasons()
def files_for(code):
    return [(s, os.path.join(FJ, s, code + '.json')) for s in SEASONS if os.path.exists(os.path.join(FJ, s, code + '.json'))]

def load_matches(path):
    d = json.load(open(path, encoding='utf-8'))
    ms = d.get('matches')
    if ms is None:
        ms = [m for r in d.get('rounds', []) for m in r.get('matches', [])]
    return d.get('name', ''), ms

def teams_of(ms):
    t = []
    for m in ms:
        for k in ('team1', 'team2'):
            n = m[k] if isinstance(m[k], str) else m[k].get('name')
            if n and n not in t: t.append(n)
    return t

def table(ms):
    rows = {}
    for m in ms:
        a = m['team1'] if isinstance(m['team1'], str) else m['team1']['name']
        b = m['team2'] if isinstance(m['team2'], str) else m['team2']['name']
        for n in (a, b): rows.setdefault(n, [0, 0, 0, 0])
        sc = m.get('score', {}).get('ft') if isinstance(m.get('score'), dict) else None
        if not sc and 'score1' in m and m.get('score1') is not None: sc = [m['score1'], m['score2']]
        if not sc or sc[0] is None: continue
        g1, g2 = sc
        ra, rb = rows[a], rows[b]
        ra[1] += 1; rb[1] += 1; ra[2] += g1 - g2; rb[2] += g2 - g1; ra[3] += g1; rb[3] += g2
        if g1 > g2: ra[0] += 3
        elif g2 > g1: rb[0] += 3
        else: ra[0] += 1; rb[0] += 1
    played = sum(r[1] for r in rows.values())
    order = sorted(rows, key=lambda n: (-rows[n][0], -rows[n][2], -rows[n][3], n))
    return order, played, rows

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

STOP = {'fc', 'cf', 'sc', 'ac', 'afc', 'cd', 'club', 'de', 'del', 'la', 'el', 'futbol', 'football', 'calcio', 'sv', 'vfl', 'vfb', 'the', 'and', 'y', 'e', 'da', 'do', 'fk', 'sk', 'if', 'ss', 'ssc', 'us', 'as', 'ca', 'ec', 'se', 'cr', 'rc', 'rcd', 'cs', 'ud', 'sd', 'cp', 'sl', 'krc', 'kv', 'rsc', 'kaa', 'kas', 'ogc', 'losc', 'tsg', 'hsc', 'sco', 'fsv', 'bsc', 'spvgg', 'ksc', 'ad', 'gd', 'clube', 'esporte'}
def short_name(name):
    name = re.sub(r'\s+[A-Z]{2}$', '', name.strip())
    words = [w for w in re.split(r'\s+', re.sub(r'[.]', '', name)) if w]
    core = [w for w in words if w.lower() not in STOP and not re.fullmatch(r'\d+', w)] or words
    s = ' '.join(core)
    if len(s) <= 22: return s
    two = ' '.join(core[:2])
    return two if len(two) <= 22 else core[0]

def abbr(name, used):
    core = re.sub(r'[^A-Za-z ]', '', unicodedata.normalize('NFKD', short_name(name)).encode('ascii', 'ignore').decode()).upper().split()
    cands = []
    if len(core) >= 3: cands.append(core[0][0] + core[1][0] + core[2][0])
    if len(core) >= 2: cands += [core[0][:2] + core[1][0], core[0][0] + core[1][:2]]
    if core: w = core[0] + 'XXX'; cands += [w[:3], w[0] + w[2] + w[3], w[0] + w[1] + w[3]]
    for c in cands:
        if c not in used: used.add(c); return c
    i = 2
    while True:
        c = (core[0][:2] if core else 'CL') + str(i)
        if c not in used: used.add(c); return c
        i += 1

# ---------- montagem ----------
WORLD = {'source': 'OpenFootball (github.com/openfootball) — domínio público (CC0 1.0)', 'generated': datetime.date.today().isoformat(),
         'countries': {}, 'leagues': [], 'clubs': {}, 'lastTables': {}, 'nations': EXTRA['nations'], 'confederations': EXTRA['confederations'], 'continents': EXTRA['continents']}
for code3, c in EXTRA['countries'].items():
    WORLD['countries'][code3] = {k: c[k] for k in ('name', 'conf', 'fed', 'cont') if k in c}

colors = EXTRA['colors']
PLACEHOLDER = re.compile(r'^(N\.?N\.?|TBD|Sieger|Winner|Loser|Verlierer)\b', re.I)

def key_of(country, name):
    if re.search(r'\s(II|B|U\d\d)$', name.strip()): return (country, 'res:' + norm(name) + name.strip()[-3:])
    name = EXTRA.get('sameClub', {}).get(name, name)
    m = meta_for(country, name)
    return (country, m['name']) if m else (country, norm(name))

# fase 1: participantes por liga (arquivo mais recente de cada liga)
LG = []
for lg in EXTRA['leagues']:
    fl = files_for(lg['code'])
    if not fl:
        print('sem dados:', lg['code']); continue
    cur_season, cur_path = fl[-1]
    _, ms = load_matches(cur_path)
    teams = [t for t in teams_of(ms) if not PLACEHOLDER.match(t)]
    if len(teams) < 6:
        print('poucos clubes, ignorado:', lg['code'], len(teams)); continue
    order, played, rows = table(ms)
    total = len(teams) * (len(teams) - 1)
    base = {'season': cur_season, 'order': order}
    if played < total * 0.4 and len(fl) > 1 and int(fl[-2][0][:4]) >= int(cur_season[:4]) - 1:
        _, pms = load_matches(fl[-2][1]); base = {'season': fl[-2][0], 'order': table(pms)[0]}
    prevTeams = teams_of(load_matches(fl[-2][1])[1]) if len(fl) > 1 else []
    LG.append({'cfg': lg, 'season': cur_season, 'teams': teams, 'base': base, 'files': fl})

def sval(sz): return int(sz[:4]) * 10 + (1 if '-' in sz else 0)

# fase 2: cada clube fica na liga com dados mais recentes (os promovidos saem da divisão de baixo)
owner = {}
for L in LG:
    c = L['cfg']; seen = set()
    for t in L['teams']:
        cty = c.get('mixed', {}).get(t, c['country'])
        k = key_of(cty, t)
        if k in seen: k = (cty, 'raw:' + t)   # dois clubes do mesmo arquivo nunca são o mesmo clube
        seen.add(k); L.setdefault('keys', {})[t] = k
        cur = owner.get(k)
        if not cur or sval(L['season']) > sval(cur[0]['season']):
            owner[k] = (L, t, cty)
for L in LG:
    L['final'] = [(t, cty) for (LL, t, cty) in owner.values() if LL is L]
    L['final'].sort(key=lambda x: L['teams'].index(x[0]))
# rebaixados: estavam na divisão de cima na temporada dos dados da divisão de baixo e não aparecem em lugar nenhum agora
byId = {L['cfg']['id']: L for L in LG}
moved = 0
for L in LG:
    up = byId.get(L['cfg'].get('upper'))
    if not up or sval(up['season']) <= sval(L['season']): continue
    old = [f for f in up['files'] if f[0] == L['season']] or [f for f in up['files'] if sval(f[0]) < sval(up['season'])][-1:]
    if not old: continue
    for t in teams_of(load_matches(old[0][1])[1]):
        if PLACEHOLDER.match(t): continue
        k = key_of(up['cfg']['country'], t)
        if k not in owner:
            owner[k] = (L, t, up['cfg']['country']); L['final'].append((t, up['cfg']['country'])); moved += 1
print('rebaixados adicionados às divisões inferiores (dados defasados):', moved)

COLN = {norm(k): v for k, v in colors.items()}
for k, v in colors.items():
    for (cc, nn), mm in list(CLUB_META.items()):
        if mm.get('name') == k: COLN.setdefault(nn, v)
used_ids = set()
missing_meta, missing_color = [], []
for L in LG:
    lg = L['cfg']
    used_abbr = set(); ids = []
    for t, country in L['final']:
        cid = slug(EXTRA['countries'][country]['code2'] + '-' + short_name(t))
        while cid in used_ids: cid += '-2'
        used_ids.add(cid)
        m = meta_for(country, t) or {}
        if not m: missing_meta.append(lg['code'] + ': ' + t)
        col = colors.get(t) or colors.get(m.get('name', '')) or COLN.get(norm(t)) or COLN.get(norm(m.get('name', '') or '-'))
        if not col: missing_color.append(t)
        disp = EXTRA.get('rename', {}).get(t, t)
        club = {'name': disp, 'dataName': t, 'short': EXTRA.get('shortName', {}).get(disp) or EXTRA.get('shortName', {}).get(t) or short_name(disp), 'abbr': abbr(t, used_abbr), 'country': country, 'league': lg['id']}
        if m.get('city'): club['city'] = m['city']
        if m.get('stadium'): club['stadium'] = m['stadium']
        if m.get('founded'): club['founded'] = m['founded']
        if col: club['colors'] = col
        WORLD['clubs'][cid] = club; ids.append(cid)
    keymap = {}
    for i in ids: keymap.setdefault(key_of(WORLD['clubs'][i]['country'], WORLD['clubs'][i]['dataName']), i)
    last = []
    for n in L['base']['order']:
        i = keymap.get(key_of(lg['country'], n))
        if i and i not in last: last.append(i)
    WORLD['lastTables'][lg['id']] = {'season': L['base']['season'], 'order': last}
    WORLD['leagues'].append({'id': lg['id'], 'code': lg['code'], 'name': lg['name'], 'country': lg['country'], 'tier': lg['tier'],
                             'season': L['season'], 'clubs': ids, 'strength': lg['strength'], 'wealth': lg['wealth'],
                             'up': lg.get('up', 0), 'down': lg.get('down', 0), 'upper': lg.get('upper'), 'lower': lg.get('lower')})
    print('%-6s %-34s %-8s %2d clubes  (tabela base %s)' % (lg['code'], lg['name'], L['season'], len(ids), L['base']['season']))

# só mantém ligações de acesso/rebaixamento entre ligas importadas
have = {l['id'] for l in WORLD['leagues']}
for l in WORLD['leagues']:
    if l['upper'] not in have: l['upper'] = None; l['up'] = 0
    if l['lower'] not in have: l['lower'] = None; l['down'] = 0

out = os.path.join(ROOT, 'js', 'data', 'world-real.js')
with open(out, 'w', encoding='utf-8') as f:
    f.write('/* GERADO por tools/importar-openfootball.py — não edite à mão (edite tools/dados-extras.json e rode o importador).\n')
    f.write('   Fonte: ' + WORLD['source'] + '. Gerado em ' + WORLD['generated'] + '. */\n')
    f.write('(function (FC) {\n  FC.WORLD_REAL = ' + json.dumps(WORLD, ensure_ascii=False, separators=(',', ':')) + ';\n})(window.FC = window.FC || {});\n')
print('\nclubes:', len(WORLD['clubs']), 'ligas:', len(WORLD['leagues']), 'arquivo:', out, os.path.getsize(out) // 1024, 'KB')
print('sem cidade/estádio:', len(missing_meta)); print('sem cores definidas (usarão cores neutras editáveis):', len(missing_color))
if '-v' in sys.argv: print('\n'.join(missing_meta)); print('\n'.join(missing_color))
