// Gera o Vale de Aurora (regiao 1): terreno por vertices (para transicoes suaves),
// objetos (arvores, construcoes...), colisao por tile, locais nomeados e interiores.
// Tudo deterministico (mesma semente = mesmo mundo), entao o save guarda so o que muda.
RPG.TER = { GRASS: 0, SAND: 1, WATER: 2, SOIL: 3, DIRT: 4, COBBLE: 5, ROCK: 6 };
RPG.ITILE = { VOID: 0, WOOD: 1, STONE: 2, WALL: 3, CAVE: 4, CAVEWALL: 5, RUG: 6, WALLFACE: 7, CAVEFACE: 8 };

RPG.buildWorld = function () {
  const U = RPG.util, T = RPG.TER;
  const W = 150, H = 120, MW = 232, MH = 120;
  const rng = U.seeded(20261211);
  const VW = W + 1;
  const ter = new Uint8Array(VW * (H + 1));
  const itile = new Uint8Array(MW * MH); // tiles dos interiores
  const block = new Uint8Array(MW * MH); // 1 = solido
  const noBuild = new Uint8Array(W * H); // onde nao colocar vegetacao
  const objects = [];
  const LOC = {};
  const zones = [];
  const doors = [];
  const interiors = {};

  const vset = (x, y, t) => { if (x >= 0 && y >= 0 && x <= W && y <= H) ter[y * VW + x] = t; };
  const vget = (x, y) => ter[y * VW + x];
  const segDist = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = U.clamp(t, 0, 1);
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  };
  const polyDist = (px, py, pts) => {
    let d = 1e9;
    for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
    return d;
  };
  const markNoBuild = (x0, y0, x1, y1) => {
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) noBuild[y * W + x] = 1;
  };
  const loc = (id, x, y, r, label, zone) => { LOC[id] = { id, x, y, r, label, zone }; };

  // ---------- Locais principais ----------
  const CITY = { x0: 90, y0: 22, x1: 132, y1: 64 };
  loc('aurelia', 111, 44, 22, 'Aurélia, a Cidade Real', 'aurelia');
  loc('praca', 111, 46, 4, 'Praça da Fonte');
  loc('castelo', 111, 30, 4, 'Castelo de Aurélia');
  loc('vila', 102, 94, 12, 'Vila Trigal', 'vila');
  loc('ruinas', 14, 44, 8, 'Ruínas de Elúvia', 'ruinas');
  loc('cascata', 30, 16, 4, 'Cascata Esquecida', 'montanhas');
  loc('caverna', 44, 13, 3, 'Caverna Eco', 'montanhas');
  loc('arvore_anciã', 52, 30, 4, 'Árvore Anciã', 'floresta');
  loc('circulo', 62, 62, 4, 'Círculo de Pedras', 'floresta');
  loc('lago', 22, 93, 8, 'Lago Espelhado', 'floresta');
  loc('ponte_velha', 31, 47, 3, 'Ponte Velha', 'floresta');
  loc('acampamento', 18, 70, 4, 'Acampamento do Caçador', 'floresta');
  loc('corvos', 138, 102, 6, 'Acampamento dos Corvos', 'leste');
  loc('arena', 130, 80, 5, 'Arena dos Javalis', 'leste');
  loc('colina', 70, 40, 3, 'Colina do Pôr do Sol', 'floresta');
  loc('treino', 84, 50, 3, 'Campo de Treino', 'aurelia');
  loc('minas', 64, 15, 4, 'Encosta do Minério', 'montanhas');
  loc('pasto', 84, 108, 5, 'Pasto da Vila', 'vila');
  zones.push(
    { id: 'aurelia', name: 'Aurélia', test: (x, y) => x >= CITY.x0 && x <= CITY.x1 && y >= CITY.y0 && y <= CITY.y1 },
    { id: 'vila', name: 'Vila Trigal', test: (x, y) => x >= 76 && x <= 128 && y >= 80 && y <= 118 },
    { id: 'montanhas', name: 'Montes Cinzentos', test: (x, y) => y < 20 },
    { id: 'ruinas', name: 'Ruínas de Elúvia', test: (x, y) => U.dist(x, y, 14, 44) < 11 },
    { id: 'leste', name: 'Campos do Leste', test: (x, y) => x > 120 },
    { id: 'floresta', name: 'Floresta Sussurrante', test: (x, y) => x < 80 },
    { id: 'campos', name: 'Campos de Aurora', test: () => true },
  );

  // ---------- Montanhas (norte) ----------
  const mountainEdge = (x) => 9 + U.fbm(x * 0.08, 3.3, 5) * 9;
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    if (y < mountainEdge(x)) vset(x, y, T.ROCK);
  }
  // borda leste/oeste/sul com floresta densa (limite natural)

  // ---------- Rio + lago ----------
  const river = [[30, 13], [32, 22], [28, 33], [31, 46], [36, 57], [33, 69], [28, 81], [24, 90]];
  const lake = { x: 22, y: 93, r: 8.5 };
  const isWaterAt = (x, y) => {
    const n = U.fbm(x * 0.2, y * 0.2, 9) - 0.5;
    const w = 1.6 + U.noise2(y * 0.1, 1, 3) * 0.8;
    if (polyDist(x, y, river) < w + n * 0.6 && y > 11) return true;
    if (U.dist(x, y, lake.x, lake.y) < lake.r + n * 3) return true;
    return false;
  };
  const isShoreAt = (x, y) => {
    const n = U.fbm(x * 0.25, y * 0.25, 11);
    if (U.dist(x, y, lake.x, lake.y) < lake.r + 2.2 + n * 2) return true;
    if (polyDist(x, y, river) < 2.6 + n * 1.2 && y > 12) return n > 0.42;
    return false;
  };
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    if (vget(x, y) === T.ROCK) continue;
    if (isShoreAt(x, y)) vset(x, y, T.SAND);
  }
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    if (isWaterAt(x, y)) vset(x, y, T.WATER);
  }
  // corredor da cascata: agua cortando a rocha
  for (let y = 10; y <= 15; y++) for (let x = 29; x <= 31; x++) vset(x, y, T.WATER);

  // ---------- Estradas ----------
  const roads = [
    [[90, 46], [72, 46], [55, 47], [40, 47], [31, 47], [22, 46], [16, 45]], // oeste -> ponte -> ruinas
    [[111, 64], [110, 72], [104, 82], [102, 92]], // cidade -> vila
    [[60, 47], [57, 38], [53, 31], [48, 22], [44, 15]], // para a caverna, passando pela arvore ancia
    [[102, 94], [88, 96], [70, 95], [52, 93], [34, 92]], // vila -> lago
    [[104, 96], [118, 98], [130, 100], [138, 102]], // vila -> corvos
    [[112, 72], [122, 78], [130, 80]], // -> arena
    [[60, 47], [62, 56], [62, 62], [50, 65], [35, 67], [20, 70]], // circulo -> ponte de pedra -> caçador
    [[72, 46], [70, 40]], // colina
    [[57, 38], [62, 26], [64, 17]], // minas
  ];
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const t = vget(x, y);
    if (t === T.ROCK && y < 12) continue;
    for (const r of roads) {
      const d = polyDist(x, y, r);
      if (d < 1.15 + U.noise2(x * 0.3, y * 0.3, 2) * 0.5) { if (t !== T.WATER) vset(x, y, T.DIRT); break; }
    }
  }
  for (const r of roads) for (let i = 0; i < r.length - 1; i++) {
    const [ax, ay] = r[i], [bx, by] = r[i + 1];
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay));
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(ax + (bx - ax) * s / steps), y = Math.round(ay + (by - ay) * s / steps);
      markNoBuild(x - 2, y - 2, x + 1, y + 1);
    }
  }

  // ---------- Fazendas ----------
  const fields = [[80, 86, 92, 92], [80, 98, 94, 104], [112, 100, 124, 108], [114, 86, 124, 92]];
  for (const [x0, y0, x1, y1] of fields) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) vset(x, y, T.SOIL);
    markNoBuild(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
  }

  // ---------- Cidade ----------
  for (let y = CITY.y0; y <= CITY.y1; y++) for (let x = CITY.x0; x <= CITY.x1; x++) {
    const inner = x > CITY.x0 && x < CITY.x1 && y > CITY.y0 && y < CITY.y1;
    const street = Math.abs(x - 111) <= 2 || Math.abs(y - 46) <= 2 || Math.abs(y - 56) <= 1 || Math.abs(x - 100) <= 1 || Math.abs(x - 123) <= 1 || Math.abs(y - 36) <= 1;
    const plaza = U.dist(x, y, 111, 46) < 7;
    if (inner && (street || plaza)) vset(x, y, T.COBBLE);
  }
  for (let y = 26; y <= 35; y++) for (let x = 104; x <= 118; x++) vset(x, y, T.COBBLE);
  markNoBuild(CITY.x0 - 2, CITY.y0 - 2, CITY.x1 + 2, CITY.y1 + 2);
  // vila
  for (let y = 88; y <= 100; y++) for (let x = 96; x <= 110; x++) if (U.dist(x, y, 103, 94) < 4.2) vset(x, y, T.DIRT);
  markNoBuild(94, 84, 112, 102);
  markNoBuild(76, 104, 92, 114); // pasto
  // clareiras
  const clear = (cx, cy, r) => markNoBuild(cx - r, cy - r, cx + r, cy + r);
  clear(14, 44, 8); clear(52, 30, 3); clear(62, 62, 4); clear(18, 70, 4); clear(70, 40, 3); clear(138, 102, 6); clear(130, 80, 6); clear(84, 50, 4); clear(30, 15, 4); clear(44, 15, 3); clear(64, 15, 4);

  // ---------- Objetos ----------
  const add = (type, x, y, extra = {}) => { const o = Object.assign({ type, x, y }, extra); objects.push(o); return o; };
  const blockRect = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < MW && y < MH) block[y * MW + x] = 1; };
  const unblockRect = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) block[y * MW + x] = 0; };
  // x,y dos objetos em tiles (ponto de apoio = centro da base)

  // Muralhas da cidade
  const wallTiles = [];
  for (let x = CITY.x0; x <= CITY.x1; x++) { wallTiles.push([x, CITY.y0]); wallTiles.push([x, CITY.y1]); }
  for (let y = CITY.y0 + 1; y < CITY.y1; y++) { wallTiles.push([CITY.x0, y]); wallTiles.push([CITY.x1, y]); }
  const gates = [[90, 46, 'v'], [111, 64, 'h'], [111, 22, 'h']];
  const isGate = (x, y) => gates.some(([gx, gy, o]) => (o === 'v' ? x === gx && Math.abs(y - gy) <= 1 : y === gy && Math.abs(x - gx) <= 1));
  for (const [x, y] of wallTiles) {
    if (isGate(x, y)) continue;
    blockRect(x, y, 1, 1);
    const horiz = y === CITY.y0 || y === CITY.y1;
    add(horiz ? 'wall_h' : 'wall_v', x + 0.5, y + 1, { noCull: false });
  }
  for (const [gx, gy, o] of gates) add(o === 'v' ? 'gate_v' : 'gate_h', gx + 0.5, gy + 1);
  for (const [tx, ty] of [[CITY.x0, CITY.y0], [CITY.x1, CITY.y0], [CITY.x0, CITY.y1], [CITY.x1, CITY.y1], [89, 44], [89, 48], [109, 64], [113, 64], [109, 22], [113, 22]]) {
    add('tower', tx + 0.5, ty + 1); blockRect(tx, ty, 1, 1);
  }

  // Castelo
  add('castle', 111, 27); blockRect(104, 19, 15, 8); unblockRect(110, 26, 3, 1);
  doors.push({ id: 'castle', x: 111, y: 26, interior: 'castle', label: 'Castelo de Aurélia' });

  // Construcoes da cidade: [tipo, x(centro), yBase, larguraTiles, alturaTiles, porta?, interior]
  const B = [];
  const building = (type, cx, by, w, h, door, interior, label) => {
    const x0 = Math.round(cx - w / 2), y0 = by - h;
    blockRect(x0, y0, w, h);
    const o = add(type, cx, by, { w, h, label });
    if (door) {
      // a porta fica onde o desenho da casa tem a porta (pode ficar 1-2 tiles fora do centro)
      const L = RPG.houseLayout && RPG.houseLayout(type), dx = Math.floor(cx) + (L ? Math.max(-Math.floor(w / 2), Math.min(Math.ceil(w / 2) - 1, L.dT)) : 0);
      unblockRect(dx, by - 1, 1, 1);
      doors.push({ id: interior || type + '_' + cx, x: dx, y: by - 1, interior, label });
    }
    B.push(o); return o;
  };
  building('tavern', 103.5, 44, 7, 4, true, 'tavern', 'Taverna do Javali Dourado');
  building('smithy', 119.5, 44, 6, 4, true, 'smithy', 'Forja do Bruno');
  building('house_red', 103.5, 54, 5, 3, true, 'house_momo', 'Casa de Otávio, o Comerciante');
  building('house_blue', 118.5, 54, 5, 3, true, 'clinic', 'Casa de Cura de Helena');
  building('house_green', 95.5, 40, 4, 3, true, null, 'Casa trancada');
  building('house_red', 127.5, 40, 4, 3, true, null, 'Casa trancada');
  building('house_blue', 95.5, 61, 4, 3, true, null, 'Casa trancada');
  building('house_green', 127.5, 61, 4, 3, true, null, 'Casa trancada');
  building('house_blue', 95.5, 33, 4, 3, true, null, 'Casa trancada');
  building('house_green', 127.5, 33, 4, 3, true, null, 'Casa trancada');
  building('stable', 126.5, 50, 5, 3, false, null, 'Estábulo');
  building('barracks', 96.5, 51, 5, 3, false, null, 'Quartel da Guarda');
  building('house_red', 117.5, 61, 4, 2, true, null, 'Casa trancada');
  building('house_green', 105.5, 61, 4, 2, true, null, 'Casa trancada');
  // praca
  add('fountain', 111, 47); blockRect(110, 45, 3, 2);
  const stalls = [[105, 49, 'stall_red'], [117, 49, 'stall_blue'], [106, 41, 'stall_green'], [116, 41, 'stall_yellow']];
  for (const [x, y, t] of stalls) { add(t, x + 0.5, y + 1); blockRect(x - 1, y, 3, 1); }
  for (const [x, y] of [[108, 43], [114, 43], [108, 50], [114, 50], [111, 37], [111, 58], [100, 46], [123, 46], [111, 62], [92, 46], [99, 36], [123, 36], [99, 56], [123, 56]]) {
    add('lamp', x + 0.5, y + 1, { light: true }); blockRect(x, y, 1, 1);
  }
  for (const [x, y] of [[107, 51], [115, 51]]) add('bench', x + 0.5, y + 1);
  for (const [x, y] of [[100, 42], [122, 42], [101, 52], [109, 41], [114, 39], [124, 52], [99, 59]]) { add(rng() < 0.5 ? 'barrel' : 'crate', x + 0.5, y + 1); blockRect(x, y, 1, 1); }
  for (const [x, y] of [[94, 30], [96, 28], [126, 28], [128, 30], [94, 57], [128, 57], [119, 34], [103, 34]]) add('tree_round', x + 0.5, y + 1, { city: true }), blockRect(x, y, 1, 1);
  for (let i = 0; i < 60; i++) {
    const x = rng.int(CITY.x0 + 2, CITY.x1 - 2), y = rng.int(CITY.y0 + 2, CITY.y1 - 2);
    if (vget(x, y) === T.GRASS && !block[y * MW + x]) add(rng.pick(['flowers_r', 'flowers_y', 'flowers_w', 'grass_tuft']), x + rng(), y + rng());
  }
  // campo de treino (fora do portao oeste)
  for (const [x, y] of [[82, 49], [84, 48], [86, 49]]) add('dummy', x + 0.5, y + 1, { enemy: 'boneco' });
  add('sign', 88.5, 44, { text: 'Campo de Treino — "Bata sem medo, eles não reclamam." — Capitão Victor' });
  add('sign', 89.5, 50, { text: 'Oeste: Ponte Velha e Ruínas de Elúvia. Norte: Árvore Anciã e Caverna Eco.' });

  // Vila Trigal
  building('house_big', 97.5, 91, 4, 3, true, 'house_bento', 'Casa do Ancião Barnabé');
  building('house_village', 108.5, 90, 4, 3, true, null, 'Casa trancada');
  building('house_village', 97.5, 100, 4, 3, true, null, 'Casa trancada');
  building('house_ruin', 109.5, 101, 4, 3, true, null, 'Casa abandonada');
  add('windmill', 90, 84); blockRect(88, 81, 4, 3);
  add('well', 103, 95); blockRect(102, 94, 2, 1);
  add('stall_yellow', 106.5, 96); blockRect(105, 95, 3, 1);
  add('sign', 104.5, 87, { text: 'Vila Trigal — "O pão mais macio do Vale!"  Norte: Aurélia. Oeste: Lago Espelhado. Leste: Campos do Leste.' });
  for (const [x0, y0, x1, y1] of fields) {
    for (let y = y0 + 1; y < y1; y += 2) for (let x = x0 + 1; x < x1; x++) add('crop', x + 0.5, y + 0.9, { harvest: 'trigo', id: `crop_${x}_${y}` });
    for (let x = x0; x <= x1; x++) { add('fence_h', x + 0.5, y0); add('fence_h', x + 0.5, y1 + 1); }
  }
  add('scarecrow', 86.5, 90); add('scarecrow', 118.5, 104);
  for (const [x, y] of [[92, 94], [113, 95], [95, 105]]) add('haystack', x + 0.5, y + 1), blockRect(x, y, 1, 1);
  // pasto cercado
  for (let x = 77; x <= 91; x++) { add('fence_h', x + 0.5, 105); add('fence_h', x + 0.5, 113); }
  for (let y = 106; y <= 113; y++) { add('fence_v', 77, y + 0.5); add('fence_v', 92, y + 0.5); }
  // cemiterio e barraca do Zeca (ao sul da cidade)
  add('tent', 121, 70); blockRect(120, 68, 3, 2);
  add('campfire', 118.5, 71, { light: true });
  for (const [x, y] of [[124, 66], [126, 66], [128, 66], [124, 68], [126, 68], [128, 68]]) add('grave', x + 0.5, y + 1), blockRect(x, y, 1, 1);

  // Ruinas de Eluvia
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, x = 14 + Math.cos(a) * 6, y = 44 + Math.sin(a) * 5;
    const broken = i % 3 === 1;
    add(broken ? 'pillar_broken' : 'pillar', x, y + 0.5); blockRect(Math.floor(x), Math.floor(y), 1, 1);
  }
  for (const [x, y, id] of [[10, 41, 'runa1'], [18, 41, 'runa2'], [14, 49, 'runa3']]) {
    add('runestone', x + 0.5, y + 1, { inspect: id }); blockRect(x, y, 1, 1);
  }
  add('altar', 14.5, 45); blockRect(13, 44, 2, 1);
  add('ruin_wall', 8.5, 38); blockRect(6, 37, 4, 1);
  add('ruin_wall', 21.5, 50); blockRect(19, 49, 4, 1);

  // Cascata, caverna, minas
  add('waterfall', 30.5, 13.2); blockRect(28, 9, 5, 4);
  add('chest', 26.5, 15, { chest: 'cascata', loot: [['adaga_crepusculo', 1], ['pocao_vida', 2], ['gold', 80]] }); blockRect(26, 14, 1, 1);
  add('cave_entrance', 44.5, 13.6); blockRect(43, 11, 3, 2);
  doors.push({ id: 'cave', x: 44, y: 13, interior: 'cave', label: 'Caverna Eco' });
  unblockRect(44, 13, 1, 1);
  for (const [x, y] of [[61, 14], [63, 16], [66, 15], [68, 17], [60, 17], [65, 18]]) { add('ore_rock', x + 0.5, y + 1, { mine: 'minerio_ferro', id: `ore_${x}_${y}` }); blockRect(x, y, 1, 1); }

  // Pontes
  add('bridge_wood', 31, 47.5, { tiles: 7 });
  for (let x = 27; x <= 35; x++) for (let y = 46; y <= 48; y++) { vset(x, y, vget(x, y)); }
  add('bridge_stone', 34.5, 67.5, { tiles: 7 });

  // Marcos
  add('tree_ancient', 52.5, 30); blockRect(51, 28, 3, 2);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2; const x = 62 + Math.cos(a) * 3.2, y = 62 + Math.sin(a) * 2.6;
    add('standing_stone', x, y + 0.5); blockRect(Math.floor(x), Math.floor(y), 1, 1);
  }
  add('tent', 17, 69); blockRect(16, 67, 3, 2);
  add('campfire', 20.5, 71, { light: true });
  add('log_seat', 20.5, 72.5);
  add('dock', 33, 92.5); add('boat', 30.5, 94);
  // Acampamento dos Corvos
  add('tent_dark', 136, 100); blockRect(135, 98, 3, 2);
  add('tent_dark', 142, 103); blockRect(141, 101, 3, 2);
  add('campfire', 139.5, 103, { light: true });
  for (const [x, y] of [[133, 104], [134, 105], [143, 99]]) add('crate', x + 0.5, y + 1), blockRect(x, y, 1, 1);
  add('chest', 144.5, 100, { chest: 'corvos', loot: [['anel_brasa', 1], ['gold', 120]] }); blockRect(144, 99, 1, 1);
  // Arena
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const x = 130 + Math.cos(a) * 6, y = 80 + Math.sin(a) * 4.5; if (Math.abs(Math.cos(a) + 1) < 0.15) continue; add('fence_post', x, y + 0.5); }
  add('sign', 124.5, 77, { text: 'Arena dos Javalis — Fale com Dario para o desafio.' });
  // Colina
  add('bench', 70.5, 39.5); add('flowers_r', 69, 41); add('flowers_y', 72, 40);
  // Baus espalhados
  add('chest', 47.5, 63, { chest: 'floresta1', loot: [['pocao_vida', 2], ['pocao_energia', 1], ['gold', 40]] }); blockRect(47, 62, 1, 1);
  add('chest', 9.5, 84, { chest: 'lago', loot: [['pingente_la', 1], ['gold', 60]] }); blockRect(9, 83, 1, 1);
  add('chest', 74.5, 24, { chest: 'norte', loot: [['gibao_couro', 1], ['gold', 50]] }); blockRect(74, 23, 1, 1);
  add('chest', 13.5, 47, { chest: 'ruinas', loot: [['fragmento_estelar', 1], ['elixir', 1]] , requires: 'golem_derrotado' }); blockRect(13, 46, 1, 1);
  add('letter_spot', 27.5, 99, { pickup: 'carta_perdida', requires: 'quest:s05' });

  // ---------- Vegetacao procedural ----------
  const forestDensity = (x, y) => {
    let d = U.fbm(x * 0.07, y * 0.07, 21);
    if (x < 80) d += 0.25; // floresta a oeste
    if (x > 132 || y > 112) d += 0.2; // bordas
    if (x < 3 || x > W - 4 || y > H - 4) d += 0.6;
    return d;
  };
  const near = (x, y, t, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const vx = x + dx, vy = y + dy; if (vx >= 0 && vy >= 0 && vx <= W && vy <= H && vget(vx, vy) === t) return true; } return false; };
  for (let y = 2; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (noBuild[y * W + x] || block[y * MW + x]) continue;
    const t = vget(x, y);
    const allGrass = t === T.GRASS && vget(x + 1, y) === T.GRASS && vget(x, y + 1) === T.GRASS && vget(x + 1, y + 1) === T.GRASS;
    if (t === T.ROCK && y > 3) {
      if (rng() < 0.08) { add(rng() < 0.5 ? 'boulder' : 'tree_pine', x + 0.5, y + 1); blockRect(x, y, 1, 1); }
      continue;
    }
    if (!allGrass) {
      if (t === T.SAND && rng() < 0.12 && near(x, y, T.WATER, 1)) add('reeds', x + rng(), y + rng());
      continue;
    }
    const d = forestDensity(x, y);
    const r = rng();
    if (d > 0.62 && r < (d - 0.5) * 0.9) {
      let type;
      const k = U.noise2(x * 0.05, y * 0.05, 33);
      if (y < 30) type = rng() < 0.7 ? 'tree_pine' : 'tree_oak';
      else if (k > 0.62) type = 'tree_autumn';
      else if (k < 0.32) type = 'tree_birch';
      else type = rng() < 0.75 ? 'tree_oak' : 'tree_pine';
      add(type, x + 0.5 + (rng() - 0.5) * 0.4, y + 1, { scale: 0.85 + rng() * 0.35, flip: rng() < 0.5 });
      blockRect(x, y, 1, 1);
    } else if (r < 0.06) {
      add(rng() < 0.7 ? 'bush' : 'bush_berry', x + 0.5, y + 1, { flip: rng() < 0.5 });
    } else if (r < 0.075) { add(rng() < 0.6 ? 'rock_s' : 'rock_m', x + 0.5, y + 1); if (rng() < 0.4) blockRect(x, y, 1, 1); }
    else if (r < 0.09 && d > 0.5) add('mushroom', x + rng(), y + rng());
    else if (r < 0.095 && d > 0.55) add('stump', x + 0.5, y + 1);
    else if (r < 0.14) add(rng.pick(['flowers_r', 'flowers_y', 'flowers_w', 'flowers_b']), x + rng(), y + rng());
    else if (r < 0.26) add('grass_tuft', x + rng(), y + rng());
    else if (r < 0.265 && x < 80) add('herb', x + 0.5, y + 0.9, { gather: 'erva', id: `herb_${x}_${y}` });
    else if (r < 0.268 && x < 70 && y > 40) add('moonherb', x + 0.5, y + 0.9, { gather: 'erva_lua', night: true, id: `moon_${x}_${y}` });
  }
  // flores garantidas da aurora para presentes
  for (const [x, y] of [[71, 41], [69, 39], [100, 86], [58, 30], [64, 60]]) add('aurora_flower', x + 0.5, y + 0.9, { gather: 'flor_aurora', id: `aurora_${x}_${y}` });

  // ---------- Interiores ----------
  const room = (id, x0, y0, w, h, floor, label, exitX) => {
    const cave = floor === RPG.ITILE.CAVE;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const edge = x === x0 || x === x0 + w - 1 || y === y0 + h - 1;
      const top = y === y0 || y === y0 + 1;
      let t = floor;
      if (edge) t = cave ? RPG.ITILE.CAVEWALL : RPG.ITILE.WALL;
      else if (top) t = y === y0 ? (cave ? RPG.ITILE.CAVEWALL : RPG.ITILE.WALL) : (cave ? RPG.ITILE.CAVEFACE : RPG.ITILE.WALLFACE);
      itile[y * MW + x] = t;
      block[y * MW + x] = t === floor || t === RPG.ITILE.RUG ? 0 : 1;
    }
    const ex = exitX != null ? exitX : x0 + Math.floor(w / 2);
    itile[(y0 + h - 1) * MW + ex] = floor; block[(y0 + h - 1) * MW + ex] = 0;
    interiors[id] = { id, x0, y0, w, h, label, exit: { x: ex, y: y0 + h - 1 }, cave };
    return interiors[id];
  };
  const ifurn = (type, x, y, bw = 1, bh = 1, extra = {}) => { add(type, x, y, Object.assign({ interior: true }, extra)); blockRect(Math.floor(x - bw / 2 + 0.01), Math.floor(y - bh + 0.01), bw, bh); };
  // taverna
  room('tavern', 162, 2, 15, 11, RPG.ITILE.WOOD, 'Taverna do Javali Dourado');
  ifurn('bar_counter', 166.5, 5, 6, 1); ifurn('shelf', 165, 3.9, 2, 1); ifurn('shelf', 168, 3.9, 2, 1);
  for (const [x, y] of [[172, 6], [172, 9], [166, 9]]) { ifurn('table', x, y, 2, 1); add('stool', x - 1.2, y + 0.4, { interior: true }); add('stool', x + 1.2, y + 0.4, { interior: true }); }
  ifurn('fireplace', 175, 4, 2, 1, { light: true }); ifurn('barrel', 163.5, 6); ifurn('barrel', 163.5, 7);
  for (let x = 167; x <= 171; x++) itile[11 * MW + x] = RPG.ITILE.RUG;
  // ferraria
  room('smithy', 180, 2, 10, 8, RPG.ITILE.STONE, 'Forja do Bruno');
  ifurn('forge', 182.5, 4, 2, 1, { light: true }); ifurn('anvil', 185, 5.5); ifurn('weapon_rack', 188, 4, 1, 1); ifurn('barrel', 188.5, 7.5);
  // casa de momo e piko
  room('house_momo', 194, 2, 8, 7, RPG.ITILE.WOOD, 'Casa de Otávio, o Comerciante');
  ifurn('bed', 195.5, 4.8, 1, 2); ifurn('bed', 197, 4.8, 1, 2); ifurn('shelf', 199.5, 3.9, 2, 1); ifurn('table', 199, 6.5, 2, 1);
  // casa do anciao
  room('house_bento', 204, 2, 8, 7, RPG.ITILE.WOOD, 'Casa do Ancião Barnabé');
  ifurn('bed', 205.5, 4.8, 1, 2); ifurn('fireplace', 209, 4, 2, 1, { light: true }); ifurn('table', 207, 6.5, 2, 1); ifurn('shelf', 210.5, 3.9, 1, 1);
  // casa de cura
  room('clinic', 214, 2, 9, 7, RPG.ITILE.WOOD, 'Casa de Cura de Helena');
  ifurn('bed', 215.5, 4.8, 1, 2); ifurn('bed', 217, 4.8, 1, 2); ifurn('shelf', 220, 3.9, 2, 1); ifurn('herb_table', 219.5, 6.5, 2, 1);
  // castelo
  room('castle', 162, 16, 19, 14, RPG.ITILE.STONE, 'Salão do Trono');
  for (let y = 19; y <= 28; y++) for (let x = 170; x <= 172; x++) itile[y * MW + x] = RPG.ITILE.RUG;
  ifurn('throne', 171.5, 19.4, 2, 1);
  for (const [x, y] of [[166, 21], [176, 21], [166, 25], [176, 25]]) ifurn('column', x + 0.5, y + 1);
  ifurn('bookshelf', 164.5, 18, 2, 1); ifurn('bookshelf', 166.5, 18, 2, 1); ifurn('table', 165.5, 20.5, 2, 1);
  for (const [x, y] of [[168, 17.6], [175, 17.6]]) add('banner', x, y, { interior: true });
  for (const [x, y] of [[164, 27], [178, 27]]) ifurn('brazier', x + 0.5, y + 1, 1, 1, { light: true });
  // caverna eco (masmorra)
  const cv = room('cave', 184, 14, 40, 30, RPG.ITILE.CAVE, 'Caverna Eco', 204);
  const crng = U.seeded(77);
  for (let i = 0; i < 26; i++) { // colunas de rocha internas
    const cx = crng.int(188, 220), cy = crng.int(18, 40);
    if (Math.abs(cx - 204) < 3 && cy > 34) continue;
    const rw = crng.int(1, 3), rh = crng.int(1, 2);
    for (let y = cy; y < cy + rh; y++) for (let x = cx; x < cx + rw; x++) { itile[y * MW + x] = RPG.ITILE.CAVEWALL; block[y * MW + x] = 1; }
    if (cy + rh < 43) for (let x = cx; x < cx + rw; x++) { if (itile[(cy + rh) * MW + x] === RPG.ITILE.CAVE) itile[(cy + rh) * MW + x] = RPG.ITILE.CAVEFACE, block[(cy + rh) * MW + x] = 1; }
  }
  for (const [x, y, id] of [[190, 20, 'c1'], [218, 22, 'c2'], [205, 19, 'c3']]) {
    for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) { itile[yy * MW + xx] = RPG.ITILE.CAVE; block[yy * MW + xx] = 0; }
    add('crystal_dark', x + 0.5, y + 1, { interior: true, gather: 'cristal_sombrio', id: 'cristal_' + id, requires: 'quest:m04', light: true });
  }
  for (let i = 0; i < 18; i++) {
    const x = crng.int(187, 221), y = crng.int(18, 41);
    if (!block[y * MW + x]) add(crng() < 0.5 ? 'crystal_blue' : 'stalagmite', x + 0.5, y + 1, { interior: true, light: true });
  }
  for (let yy = 16; yy <= 18; yy++) for (let xx = 202; xx <= 206; xx++) { itile[yy * MW + xx] = RPG.ITILE.CAVE; block[yy * MW + xx] = 0; }
  add('chest', 204.5, 17, { interior: true, chest: 'caverna', loot: [['coracao_floresta', 0], ['lamina_vale', 1], ['elixir', 1], ['gold', 150]] });
  block[16 * MW + 204] = 1;
  loc('caverna_fundo', 204, 18, 3, 'Câmara do Eco');
  for (const [x, y] of [[190, 22], [210, 26], [196, 33], [214, 37], [200, 28], [218, 30]]) LOC['cave_spawn_' + x] = { x, y, r: 1 };

  // selos dos chefes (js/entities/boss.js): tocar no selo desperta o chefe na arena em volta
  for (const id in (RPG.BOSSES || {})) { const B = RPG.BOSSES[id], [bx, by] = B.arena; add('boss_seal', bx + 0.5, by + 0.6, { seal: id }); loc('selo_' + id, bx, by, 3, B.place, undefined); }

  // ligar portas aos interiores
  for (const d of doors) if (d.interior && interiors[d.interior]) interiors[d.interior].door = d;

  // zona de cada tile do mundo (para mapa/descobertas)
  const zoneAt = (tx, ty) => {
    if (tx >= 160) { for (const k in interiors) { const r = interiors[k]; if (tx >= r.x0 && tx < r.x0 + r.w && ty >= r.y0 && ty < r.y0 + r.h) return 'int:' + k; } return 'void'; }
    for (const z of zones) if (z.test(tx, ty)) return z.id;
    return 'campos';
  };

  // colisao do terreno: agua e rocha da montanha
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let water = 0, rock = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const t = vget(x + dx, y + dy); if (t === T.WATER) water++; if (t === T.ROCK) rock++; }
    if (water >= 3 || (rock >= 3 && y < 12) || rock === 4) block[y * MW + x] = 1;
  }
  // pontes liberam a passagem
  for (let x = 26; x <= 36; x++) block[47 * MW + x] = 0;
  for (let x = 30; x <= 39; x++) block[67 * MW + x] = 0;
  // limites do mundo
  for (let x = 0; x < W; x++) { block[x] = 1; block[(H - 1) * MW + x] = 1; }
  for (let y = 0; y < H; y++) { block[y * MW] = 1; block[y * MW + W - 1] = 1; }

  const areaAt = (tx, ty) => {
    if (tx < 160) return 'world';
    for (const k in interiors) { const r = interiors[k]; if (tx >= r.x0 && tx < r.x0 + r.w && ty >= r.y0 && ty < r.y0 + r.h) return k; }
    return 'void';
  };
  return { areaAt, W, H, MW, MH, VW, ter, itile, block, objects, LOC, zones, doors, interiors, roads, river, CITY, zoneAt, vget };
};
