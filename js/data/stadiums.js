/* FOOTBALL CAREER 3D - catálogo de estádios (v6.0)
   Cada estádio é descrito por parâmetros de arquitetura (forma do anel, distância do gramado,
   perfil de cada arquibancada com seus anéis, cobertura, fachada, telões, iluminação, túnel,
   gramado e elementos próprios). O construtor em js/render/venue.js gera a geometria a partir disso.

   Os 12 estádios reais abaixo são aproximações feitas a partir de características públicas
   (formato, número de anéis, cobertura, fachada, capacidade). Não são réplicas licenciadas nem usam
   logotipos. Para adicionar um estádio: copie um bloco, mude os números e associe ao id do clube.

   Perfil de arquibancada: lista de anéis { run, rise, gap, back }
     run  = profundidade da arquibancada (m)   rise = altura que ela sobe (m)
     gap  = altura do vão antes deste anel (camarotes/corredor)   back = recuo (negativo = avança sobre o anel de baixo)
*/
(function (FC) {
  'use strict';
  const T = (run, rise, gap, back) => ({ run, rise, gap: gap || 0, back: back || 0 });
  const all = (p) => ({ N: p, S: p, E: p, W: p });

  const REAL = [
    {
      id: 'bernabeu', name: 'Santiago Bernabéu', city: 'Madri', country: 'ESP', capacity: 83186, opened: 1947, clubs: ['es-real-madrid'],
      shape: 'bowl', corner: 14, sideGap: 7, endGap: 9, cornerScale: 1,
      tiers: all([T(13, 6.2), T(10, 7, 3.2, -1), T(9, 8, 3, -1), T(8, 8.5, 3, -1)]),
      roof: { type: 'ring', clear: 3, reach: -6, rise: 1.5, color: '#cfd4da', alpha: 1, retractable: true },
      facade: { type: 'steel', color: '#c3c8cf' }, seats: '#e7e9ec', screens: [{ at: 'ring' }],
      lights: 'roof', extras: ['towers'], pitch: { pattern: 'stripes', n: 18, a: '#3f8f3a', b: '#357d31' }, accent: '#e4c35a'
    },
    {
      id: 'anfield', name: 'Anfield', city: 'Liverpool', country: 'ENG', capacity: 61276, opened: 1884, clubs: ['en-liverpool'],
      shape: 'rect', corner: 5, sideGap: 5, endGap: 6, cornerScale: 0.45,
      tiers: { S: [T(11, 5), T(10, 7.5, 3.4, 0), T(9, 9, 4, -2)], N: [T(12, 5.2), T(10, 7, 3, 0)], W: [T(27, 15.5)], E: [T(12, 5), T(11, 8, 3, 0)] },
      roof: { type: 'cantilever', clear: 3, reach: -2, rise: 1.2, color: '#ececec' },
      facade: { type: 'brick', color: '#8f2f25', S: { type: 'clad', color: '#e9e9e9' } }, seats: '#c8102e',
      screens: [{ at: 'NE' }, { at: 'SW' }], lights: 'roof', extras: ['mainTruss'], pitch: { pattern: 'stripes', n: 22, a: '#3d8b37', b: '#2f7a2c' }, accent: '#c8102e'
    },
    {
      id: 'allianz', name: 'Allianz Arena', city: 'Munique', country: 'GER', capacity: 75024, opened: 2005, clubs: ['de-bayern-munchen'],
      shape: 'bowl', corner: 30, sideGap: 7, endGap: 9, cornerScale: 1,
      tiers: all([T(13, 6), T(11, 7.2, 3, -1), T(12, 10.5, 3.2, -1)]),
      roof: { type: 'ring', clear: 2, reach: -10, rise: 2.5, color: '#dfe3e8', alpha: 0.82 },
      facade: { type: 'cushions', color: '#dc052d', bulge: 4 }, seats: '#7d838c', screens: [{ at: 'E' }, { at: 'W' }],
      lights: 'roof', extras: [], pitch: { pattern: 'checker', n: 16, a: '#3b8c35', b: '#33792f' }, accent: '#dc052d'
    },
    {
      id: 'parc', name: 'Parc des Princes', city: 'Paris', country: 'FRA', capacity: 47929, opened: 1972, clubs: ['fr-paris-saint-germain', 'fr-paris'],
      shape: 'bowl', corner: 26, sideGap: 6, endGap: 8, cornerScale: 0.92,
      tiers: all([T(14, 6.5), T(14, 10.5, 3, -1.5)]),
      roof: { type: 'ring', clear: 1.5, reach: -3, rise: 0.5, color: '#9aa0a8' },
      facade: { type: 'ribs', color: '#b9b4a9', ribs: 50 }, seats: '#1d2c5e', screens: [{ at: 'E' }, { at: 'W' }],
      lights: 'roof', extras: [], pitch: { pattern: 'stripes', n: 20, a: '#3a8834', b: '#2f7a2c' }, accent: '#004170'
    },
    {
      id: 'emirates', name: 'Emirates Stadium', city: 'Londres', country: 'ENG', capacity: 60704, opened: 2006, clubs: ['en-arsenal'],
      shape: 'bowl', corner: 22, sideGap: 7, endGap: 9, cornerScale: 1,
      tiers: all([T(13, 6), T(4, 2.4, 4.5, -0.5), T(13, 10, 3.4, -1)]),
      roof: { type: 'ring', clear: 3, reach: -5, rise: 1.5, color: '#eef1f3', wave: 3.5 },
      facade: { type: 'glass', color: '#7fa6c4' }, seats: '#d50000', screens: [{ at: 'NW' }, { at: 'SE' }],
      lights: 'roof', extras: ['roofTruss'], pitch: { pattern: 'stripes', n: 24, a: '#3e8e38', b: '#317f2d' }, accent: '#ef0107'
    },
    {
      id: 'mhp', name: 'MHPArena', city: 'Stuttgart', country: 'GER', capacity: 60449, opened: 1933, clubs: ['de-stuttgart'],
      shape: 'bowl', corner: 24, sideGap: 7, endGap: 8, cornerScale: 1,
      tiers: all([T(15, 7), T(16, 11, 3, -1)]),
      roof: { type: 'membrane', clear: 4, reach: -8, rise: 3, color: '#f3f3f1', alpha: 0.88 },
      facade: { type: 'clad', color: '#f0f0f0', stripe: '#e3000f' }, seats: '#d31f26', screens: [{ at: 'E' }, { at: 'W' }],
      lights: 'roof', extras: ['cables'], pitch: { pattern: 'stripes', n: 18, a: '#3c8a36', b: '#327d2e' }, accent: '#e3000f'
    },
    {
      id: 'louis2', name: 'Stade Louis II', city: 'Mônaco', country: 'MON', capacity: 18523, opened: 1985, clubs: ['fr-monaco'],
      shape: 'rect', corner: 0, sideGap: 13, endGap: 16, cornerScale: 0, track: '#a8453a',
      tiers: { S: [T(15, 7.5)], N: [T(12, 6)], W: [T(9, 4.2)], E: [T(9, 4.2)] },
      roof: { type: 'cantilever', clear: 3.2, reach: -1, rise: 1.5, color: '#f1f1f1', sides: ['S', 'N'] },
      facade: { type: 'clad', color: '#f4efe6', stripe: '#e30613' }, seats: '#e30613', screens: [{ at: 'W' }],
      lights: 'roof', extras: ['arches'], pitch: { pattern: 'stripes', n: 16, a: '#43913b', b: '#378434' }, accent: '#e30613'
    },
    {
      id: 'tartiere', name: 'Estadio Carlos Tartiere', city: 'Oviedo', country: 'ESP', capacity: 30500, opened: 2000, clubs: ['es-real-oviedo'],
      shape: 'rect', corner: 8, sideGap: 6, endGap: 7, cornerScale: 0.85,
      tiers: all([T(12, 5.5), T(10, 7.5, 3, 0)]),
      roof: { type: 'ring', clear: 3.5, reach: -3, rise: 2.5, color: '#f4f4f4' },
      facade: { type: 'clad', color: '#f2f2f2', stripe: '#0047ab' }, seats: '#0047ab', screens: [{ at: 'E' }, { at: 'W' }],
      lights: 'roof', extras: ['roofArc'], pitch: { pattern: 'stripes', n: 20, a: '#3d8b37', b: '#327d2e' }, accent: '#0047ab'
    },
    {
      id: 'legia', name: 'Estádio Municipal do Legia Varsóvia', city: 'Varsóvia', country: 'POL', capacity: 31103, opened: 1930, clubs: ['pl-legia-warszawa'],
      shape: 'rect', corner: 6, sideGap: 6, endGap: 7, cornerScale: 0.9,
      tiers: all([T(12, 5.5), T(11, 8, 3, 0)]),
      roof: { type: 'ring', clear: 2.5, reach: -3, rise: 1, color: '#3a3f45' },
      facade: { type: 'clad', color: '#1f6b3c', stripe: '#d4213d' }, seats: '#2a6f45', screens: [{ at: 'E' }, { at: 'W' }],
      lights: 'roof', extras: [], pitch: { pattern: 'checker', n: 18, a: '#3c8a36', b: '#327d2e' }, accent: '#00703c'
    },
    {
      id: 'portman', name: 'Portman Road', city: 'Ipswich', country: 'ENG', capacity: 29673, opened: 1884, clubs: ['en-ipswich-town'],
      shape: 'rect', corner: 0, sideGap: 5, endGap: 5, cornerScale: 0,
      tiers: { S: [T(10, 4.5), T(9, 6.5, 3, 0)], N: [T(10, 4.5), T(8, 6, 3, 0)], E: [T(13, 6)], W: [T(12, 5.5)] },
      roof: { type: 'cantilever', clear: 2.5, reach: -1, rise: 0.8, color: '#d9dde2' },
      facade: { type: 'clad', color: '#1c3f8c', stripe: '#ffffff' }, seats: '#1a3c8c', screens: [{ at: 'SE' }],
      lights: 'masts', extras: [], pitch: { pattern: 'stripes', n: 22, a: '#3d8b37', b: '#2f7a2c' }, accent: '#0033a0'
    },
    {
      id: 'mkm', name: 'MKM Stadium', city: 'Hull', country: 'ENG', capacity: 25586, opened: 2002, clubs: ['en-hull-city'],
      shape: 'rect', corner: 12, sideGap: 6, endGap: 7, cornerScale: 0.8,
      tiers: { S: [T(12, 5.5), T(10, 7, 3, 0)], N: [T(14, 6.5)], E: [T(14, 6.5)], W: [T(14, 6.5)] },
      roof: { type: 'ring', clear: 3, reach: -3, rise: 1.5, color: '#e6e8ea', S: { clear: 4.5, rise: 3 } },
      facade: { type: 'clad', color: '#232323', stripe: '#f5a12d' }, seats: '#1c1c1c', screens: [{ at: 'NE' }, { at: 'SW' }],
      lights: 'roof', extras: ['mainArch'], pitch: { pattern: 'stripes', n: 20, a: '#3d8b37', b: '#327d2e' }, accent: '#f5a12d'
    },
    {
      id: 'cbs', name: 'CBS Arena', city: 'Coventry', country: 'ENG', capacity: 32609, opened: 2005, clubs: ['en-coventry-city'],
      shape: 'bowl', corner: 18, sideGap: 6, endGap: 7, cornerScale: 1,
      tiers: all([T(18, 9)]),
      roof: { type: 'ring', clear: 3, reach: -4, rise: 1.2, color: '#d3d8dc' },
      facade: { type: 'clad', color: '#b9c1c8', stripe: '#6cabdd' }, seats: '#6cabdd', screens: [{ at: 'E' }, { at: 'W' }],
      lights: 'roof', extras: [], pitch: { pattern: 'stripes', n: 18, a: '#3d8b37', b: '#327d2e' }, accent: '#6cabdd'
    }
  ];

  // ---------- estádio próprio para qualquer outro clube (geometria muda de clube para clube) ----------
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  function generic(seedStr, o) {
    o = o || {};
    const rng = FC.makeRng(hash(String(seedStr)));
    const pick = (a) => a[Math.floor(rng() * a.length)];
    const cap = o.capacity || 15000;
    const nT = cap < 22000 ? 1 : cap < 50000 ? 2 : 3;
    const shape = cap < 20000 ? pick(['rect', 'rect', 'bowl']) : pick(['rect', 'bowl', 'bowl']);
    const open = shape === 'rect' && (cap < 26000 ? rng() < 0.6 : rng() < 0.25);
    const scale = Math.sqrt(cap / 40000);
    const prof = (k) => {
      const t = [T(Math.round((10 + rng() * 5) * Math.min(1.25, 0.75 + scale * 0.3) * k), 0)];
      t[0].rise = +(t[0].run * (0.45 + rng() * 0.08)).toFixed(1);
      for (let i = 1; i < nT; i++) { const run = 8 + rng() * 6; t.push(T(+run.toFixed(1), +(run * (0.6 + rng() * 0.12)).toFixed(1), +(2.8 + rng()).toFixed(1), -+(rng() * 1.5).toFixed(1))); }
      return t;
    };
    const main = prof(1.05), side = rng() < 0.5 ? main : prof(1);
    const ends = rng() < 0.4 ? [T(+(14 + rng() * 10).toFixed(1), 0)] : prof(0.95);
    if (ends.length === 1) ends[0].rise = +(ends[0].run * 0.52).toFixed(1);
    const roofType = open ? 'cantilever' : pick(['ring', 'ring', 'cantilever', 'membrane']);
    const roofLess = cap < 12000 && rng() < 0.5 ? ['S', 'N'] : null;
    const c1 = o.c1 || '#8a8f98', c2 = o.c2 || '#ffffff';
    const facadeType = pick(['clad', 'clad', 'brick', 'glass', 'concrete', 'ribs', 'steel']);
    const seatC = rng() < 0.65 ? c1 : pick(['#7d838c', '#2b2f36', c2]);
    return {
      id: 'gen-' + seedStr, name: o.name || 'Estádio', city: o.city || '', country: o.country || '', capacity: cap, generic: true, clubs: o.club ? [o.club] : [],
      shape, corner: open ? 0 : shape === 'bowl' ? 16 + Math.round(rng() * 16) : 4 + Math.round(rng() * 8),
      sideGap: +(5 + rng() * 3).toFixed(1), endGap: +(6 + rng() * 4).toFixed(1), cornerScale: open ? 0 : +(0.6 + rng() * 0.4).toFixed(2),
      track: cap > 20000 && rng() < 0.12 ? '#a8453a' : null,
      tiers: { S: main, N: side, E: ends, W: rng() < 0.7 ? ends : prof(0.95) },
      roof: { type: roofType, clear: +(2.5 + rng() * 1.5).toFixed(1), reach: -Math.round(1 + rng() * 5), rise: +(rng() * 2).toFixed(1), color: pick(['#d7dbe0', '#eceff1', '#9aa1a8', '#5d6670']), sides: roofLess ? roofLess : null, alpha: roofType === 'membrane' ? 0.88 : 1 },
      facade: { type: facadeType, color: facadeType === 'brick' ? '#7d3b2c' : facadeType === 'glass' ? '#86a7bf' : pick([c1, '#d9dcdf', '#3b4048']), stripe: c2, ribs: 36 + Math.round(rng() * 20) },
      seats: seatC, screens: nT === 1 && rng() < 0.5 ? [{ at: pick(['E', 'W', 'NE', 'SW']) }] : [{ at: 'E' }, { at: 'W' }],
      lights: open || rng() < 0.3 ? 'masts' : 'roof', extras: [],
      pitch: { pattern: pick(['stripes', 'stripes', 'checker']), n: 16 + 2 * Math.round(rng() * 4), a: '#3d8b37', b: '#327d2e' }, accent: c1
    };
  }

  function capacityOf(world, club) {
    if (club.capacity) return club.capacity;
    const L = world && world.leagues && world.leagues[club.leagueId];
    const tier = L ? L.tier : 2;
    const rep = club.rep || 50;
    return Math.round(Math.max(6000, Math.min(80000, (rep - 30) * 900 / tier + (L && L.strength ? L.strength * 200 : 0))) / 100) * 100;
  }

  const byId = {}, byClub = {}, byName = {};
  REAL.forEach((d) => { byId[d.id] = d; d.clubs.forEach((c) => { byClub[c] = d; }); byName[d.name.toLowerCase()] = d; });
  // nomes antigos que aparecem no banco aberto
  byName['mercedes-benz arena'] = byId.mhp; byName['kc stadium'] = byId.mkm; byName['ricoh arena'] = byId.cbs;

  FC.Stadiums = {
    REAL,
    get(id) { return byId[id] || null; },
    // estádio do clube: real quando catalogado; senão um estádio gerado só para ele
    forClub(world, club) {
      if (!club) return generic('neutro', {});
      const d = byClub[club.id] || (club.stadium && byName[String(club.stadium).toLowerCase()]);
      if (d) return d;
      return generic(club.id, { name: club.stadium || ('Estádio ' + (club.city || club.name)), city: club.city, capacity: capacityOf(world, club), c1: club.c1, c2: club.c2, club: club.id });
    },
    generic,
    neutral(id, name) { return generic('neutro-' + id, { name, capacity: 45000 }); },
    list() { return REAL.slice(); }
  };
})(window.FC = window.FC || {});
