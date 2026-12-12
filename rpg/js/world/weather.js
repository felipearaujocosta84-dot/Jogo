// Calendario (estacoes), clima dinamico por estacao e regiao, e os efeitos visuais do clima:
// chuva fraca/moderada/forte, tempestade com raios, neve com acumulo no chao, pegadas, pocas,
// ondulacoes na agua, nevoa na floresta, cores das estacoes (grama, arvores, telhados com neve).
RPG.Calendar = {
  LEN: 10, // dias por estacao (ano = 40 dias)
  KEYS: ['primavera', 'verao', 'outono', 'inverno'],
  NAMES: { primavera: 'Primavera', verao: 'Verão', outono: 'Outono', inverno: 'Inverno' },
  ICON: { primavera: '🌸', verao: '☀', outono: '🍂', inverno: '❄' },
  info(day) {
    const d = Math.max(0, day - 1), L = this.LEN, idx = Math.floor(d / L) % 4, season = this.KEYS[idx];
    return { season, idx, dos: (d % L) + 1, year: Math.floor(d / (L * 4)) + 1, name: this.NAMES[season], prev: this.KEYS[(idx + 3) % 4] };
  },
  now() { return this.info(RPG.state ? RPG.state.day : 1); },
  // 0..1: quanto a estacao atual ja "chegou" (troca gradual nos 3 primeiros dias)
  progress() { const c = this.now(), h = (RPG.state.time / 60) % 24; return Math.min(1, (c.dos - 1 + h / 24) / 3); },
};

RPG.Weather = {
  // chance de cada clima por estacao (soma 1). lv = intensidade 1 fraca, 2 moderada, 3 forte
  TABLE: {
    primavera: [['clear', 0.42], ['cloudy', 0.2], ['rain', 0.32], ['storm', 0.06]],
    verao: [['clear', 0.62], ['cloudy', 0.13], ['rain', 0.1], ['storm', 0.15]],
    outono: [['clear', 0.32], ['cloudy', 0.28], ['rain', 0.28], ['storm', 0.05], ['fog', 0.07]],
    inverno: [['clear', 0.28], ['cloudy', 0.24], ['snow', 0.42], ['fog', 0.06]],
  },
  forced: null,
  season() { return RPG.Calendar.now().season; },
  roll() {
    const s = RPG.state, t = this.TABLE[this.season()];
    let r = Math.random(), w = t[0][0];
    for (const [k, p] of t) { if (r < p) { w = k; break; } r -= p; }
    s.weather = w; s.weatherLv = w === 'storm' ? 3 : RPG.util.pick([1, 1, 2, 2, 3]);
    s.weatherT = RPG.util.randInt(3, 8);
  },
  set(w, lv) { const s = RPG.state; s.weather = w; s.weatherLv = lv || (w === 'storm' ? 3 : 2); s.weatherT = 6; RPG.events.emit('weather'); },
  // frio: inverno em todo o vale; montanhas fora do verao
  cold(zone) { const se = this.season(); return se === 'inverno' || (zone === 'montanhas' && se !== 'verao'); },
  // precipitacao numa zona: { type: 'rain'|'snow', lv, storm } ou null
  precipAt(zone) {
    const s = RPG.state, w = s.weather;
    if (w !== 'rain' && w !== 'storm' && w !== 'snow') return null;
    const cold = this.cold(zone);
    if (w === 'snow' && !cold) return { type: 'rain', lv: 1, storm: false };
    const lv = w === 'storm' ? 3 : Math.max(1, Math.min(3, s.weatherLv || 2));
    return { type: cold ? 'snow' : 'rain', lv, storm: w === 'storm' && !cold };
  },
  zoneOf(tx, ty) { const z = RPG.world.zoneAt(tx, ty); return z; },
  precipNow() { const sc = RPG.scene; if (!sc || sc.area !== 'world') return null; const P = this.precipAt(sc.zone || this.zoneOf(sc.player.tx, sc.player.ty)); return P ? P.type : null; },
  isWet() { const w = RPG.state.weather; return w === 'rain' || w === 'storm' || (w === 'snow' && (RPG.state.weatherLv || 1) >= 3); },
  label() {
    const s = RPG.state, w = s.weather, lv = s.weatherLv || 1, c = RPG.Calendar.now();
    const z = RPG.scene && RPG.scene.zone, P = this.precipAt(z);
    if (P && P.type === 'snow') return ['', 'Neve fraca', 'Nevando', 'Nevasca'][P.lv];
    return { clear: 'Céu limpo', cloudy: 'Nublado', fog: 'Neblina', storm: 'Tempestade', snow: 'Garoa fria', rain: ['', 'Chuva fraca', 'Chuva moderada', 'Chuva forte'][lv] }[w] || c.name;
  },
  icon() {
    const s = RPG.state, z = RPG.scene && RPG.scene.zone, P = this.precipAt(z);
    if (P) return P.type === 'snow' ? '❄' : P.storm ? '⛈' : '☂';
    return { clear: '☀', cloudy: '☁', fog: '🌫' }[s.weather] || '☀';
  },
  // acumulo de agua (pocas) e de neve (chao). min = minutos de jogo passados
  updateClimate(min) {
    const s = RPG.state, c = s.climate || (s.climate = { wet: 0, snowLow: 0, snowHigh: 0 }), se = this.season();
    const low = this.precipAt('campos'), high = this.precipAt('montanhas'), U = RPG.util;
    const sunny = s.weather === 'clear';
    if (low && low.type === 'rain') c.wet = Math.min(1, c.wet + low.lv * 0.0035 * min); else c.wet = Math.max(0, c.wet - (se === 'verao' || sunny ? 0.004 : 0.0018) * min);
    if (low && low.type === 'snow') c.snowLow = Math.min(1, c.snowLow + low.lv * 0.0022 * min);
    else c.snowLow = Math.max(0, c.snowLow - (se !== 'inverno' ? 0.004 : sunny ? 0.0005 : 0.00015) * min);
    const base = { inverno: 0.85, outono: 0.3, primavera: 0.3, verao: 0 }[se];
    if (high && high.type === 'snow') c.snowHigh = Math.min(1, c.snowHigh + high.lv * 0.003 * min);
    else c.snowHigh += (base - c.snowHigh) * Math.min(1, 0.0015 * min);
    c.snowHigh = U.clamp(c.snowHigh, 0, 1);
  },
  // quanto de neve tem no chao neste tile (montanhas tem neve propria, com transicao)
  coverAt(tx, ty) {
    const c = RPG.state.climate; if (!c) return 0;
    if (ty <= 19) return Math.max(c.snowHigh, c.snowLow);
    if (ty <= 25) { const k = (ty - 19) / 6; return Math.max(c.snowLow, c.snowHigh * (1 - k)); }
    return c.snowLow;
  },
  // NPC procura abrigo? (chuva moderada/forte ou nevasca na zona dele)
  RAINPROOF: ['sylvanus', 'faelan', 'morgana', 'kael', 'victor', 'lucas', 'aurora'],
  wantsShelter(npc, goal) {
    if (this.RAINPROOF.includes(npc.id) || npc.follow || npc.override || npc.def.critter) return false;
    if (goal.act === 'sleep' || RPG.world.areaAt(goal.tx, goal.ty) !== 'world') return false;
    const P = this.precipAt(RPG.world.zoneAt(goal.tx, goal.ty));
    if (!P || (P.type === 'rain' && P.lv < 2) || (P.type === 'snow' && P.lv < 3)) return false;
    if (npc.marker && npc.marker.text) return false; // nao some se tiver missao para o jogador
    return true;
  },
  shelterFor(npc) {
    const sch = npc.schedule || [];
    const sl = sch.find((e) => e[3] === 'sleep');
    if (sl) return { tx: sl[2][0], ty: sl[2][1], act: RPG.world.areaAt(sl[2][0], sl[2][1]) === 'world' ? 'shelter' : 'stand' };
    return { tx: 170, ty: 9, act: 'sit' }; // taverna
  },
  LINES: {
    rain: ['Que chuva!', 'Vou acabar encharcado(a)...', 'Bom pra horta, ruim pro cabelo.', 'Brr, que água gelada!'],
    snow: ['Brrr, que frio!', 'Olha a neve!', 'Meus dedos estão congelando.', 'Que lindo o vale branquinho.'],
    cold: ['Esfriou, né?', 'Preciso de um cachecol.', 'Um chá quente agora...'],
    hot: ['Que calor!', 'Esse sol tá forte hoje.'],
  },
};

// ---------- texturas das estacoes (geradas sob demanda a partir das originais) ----------
RPG.SeasonArt = (() => {
  const U = RPG.util;
  const queue = [], made = new Set();
  function srcCanvas(scene, key) {
    const img = scene.textures.get(key).getSourceImage();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0); return c;
  }
  function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
  function hsl2rgb(h, s, l) { if (!s) return [l * 255, l * 255, l * 255]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; const f = (t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }
  const isLeaf = (r, g, b) => g > r + 8 && g > b + 4;
  // kind: 'au' outono | 'sp' primavera (flores) | 'sn' neve | 'fr' geada (inverno sem neve)
  function process(scene, key, kind, seed) {
    const c = srcCanvas(scene, key), W = c.width, H = c.height, g = c.getContext('2d');
    const im = g.getImageData(0, 0, W, H), d = im.data, A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : d[(y * W + x) * 4 + 3];
    const alpha0 = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) alpha0[i] = d[i * 4 + 3];
    const building = !/^tree/.test(key);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (d[i + 3] < 30) continue;
      let r = d[i], gg = d[i + 1], b = d[i + 2];
      const leaf = !building && isLeaf(r, gg, b);
      if (kind === 'au' && leaf) {
        // tom continuo por regiao (sem xadrez): vermelho -> laranja -> amarelo, preservando o sombreado
        const [, , l] = rgb2hsl(r, gg, b); const n = U.noise2(x / 16, y / 16, seed);
        const hue = 0.015 + n * 0.11, sat = 0.55 + n * 0.12;
        [r, gg, b] = hsl2rgb(hue, sat, Math.min(0.72, l * 1.06));
      } else if (kind === 'sp' && leaf) {
        const n = U.noise2(x / 5, y / 5, seed);
        if (n > 0.72) { const pink = U.hash2(x >> 2, y >> 2, seed + 3) < 0.6; const k = Math.min(1, (n - 0.72) * 6); r = U.lerp(r, pink ? 255 : 255, k); gg = U.lerp(gg, pink ? 178 : 246, k); b = U.lerp(b, pink ? 206 : 238, k); }
      } else if (kind === 'sn' || kind === 'fr') {
        // geada: tudo um pouco mais frio e desbotado
        const [h, s, l] = rgb2hsl(r, gg, b); const k = leaf ? 0.45 : 0.15;
        [r, gg, b] = hsl2rgb(leaf ? U.lerp(h, 0.42, 0.4) : h, s * (1 - k), Math.min(1, l * (1 + k * 0.25)));
        b = Math.min(255, b + (leaf ? 18 : 6));
        if (kind === 'sn') {
          // neve nas superficies viradas para cima (pixel acima transparente)
          let up = 0; for (let k2 = 1; k2 <= 5; k2++) if (A(x, y - k2) < 30) { up = 6 - k2; break; }
          const roofBlue = building && b > r + 25 && b > gg + 10 && y < H * 0.85; // telhados azuis do castelo
          // casas desenhadas: telhado de palha (laranja) ou de ardosia ganha neve com falhas
          const art = building && RPG.HOUSE_STYLE && RPG.HOUSE_STYLE[key];
          const roofArt = art && y < H * 0.78 && ((r > gg + 22 && gg > b + 12 && r > 140) || (b > r + 14 && b > gg + 4) || (Math.abs(r - gg) < 14 && Math.abs(gg - b) < 16 && r > 120 && art.roof));
          let snow = up ? up / 5 : 0;
          if (leaf && U.noise2(x / 6, y / 4, seed + 9) > 0.6) snow = Math.max(snow, 0.75);
          if (roofBlue) snow = Math.max(snow, 0.8 + U.hash2(x, y, 4) * 0.15);
          if (roofArt) { const k = U.clamp((U.noise2(x / 16, y / 11, seed + 3) - 0.22) * 3.2, 0, 1); snow = Math.max(snow, 0.88 * k); }
          if (snow) { const sh = 0.86 + U.hash2(x, y, seed + 1) * 0.14; r = U.lerp(r, 236 * sh, snow); gg = U.lerp(gg, 244 * sh, snow); b = U.lerp(b, 252 * sh, snow); }
        }
      }
      d[i] = r; d[i + 1] = gg; d[i + 2] = b;
    }
    // neve um pouco acima das bordas de cima (montinhos)
    if (kind === 'sn') for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (alpha0[y * W + x] > 200 && alpha0[(y - 1) * W + x] < 20 && U.hash2(x >> 1, y, seed + 7) < 0.7) { const j = ((y - 1) * W + x) * 4; d[j] = 238; d[j + 1] = 245; d[j + 2] = 252; d[j + 3] = 255; }
    g.putImageData(im, 0, 0);
    return c;
  }
  function key(base, kind) { return base + '__' + kind; }
  // pede uma variante; devolve a chave se ja existe, senao agenda e devolve null
  function want(scene, base, kind) {
    const k = key(base, kind);
    if (scene.textures.exists(k)) return k;
    if (!made.has(k)) { made.add(k); queue.push([base, kind, k]); }
    return null;
  }
  // gera no maximo uma por quadro (sem travadas)
  function work(scene) {
    const job = queue.shift(); if (!job) return false;
    const [base, kind, k] = job;
    if (scene.textures.exists(base + '_snow') && kind === 'sn') { /* casas tem neve desenhada a mao */ }
    try { const c = process(scene, base, kind, base.length * 13 + kind.charCodeAt(0)); scene.textures.addCanvas(k, c); } catch (e) { console.warn('season art', base, e); }
    return true;
  }
  return { want, work, key, pending: () => queue.length };
})();

// ---------- roupas de inverno dos NPCs: cachecol desenhado sobre a propria folha ----------
// Para cada quadro da folha (todas as direcoes e poses) acha o pescoco (linha mais estreita
// entre a cabeca e o tronco) e pinta um cachecol so por cima dos pixels opacos -> encaixa
// em qualquer silhueta sem sair do desenho. Gerado sob demanda, um NPC por quadro.
RPG.WinterWear = (() => {
  const U = RPG.util, queue = [], made = new Set();
  const COLORS = [[196, 52, 60], [52, 98, 176], [46, 130, 82], [214, 150, 40], [120, 64, 150], [40, 150, 160]];
  function build(scene, id) {
    const S = RPG.NPC_SHEET, src = scene.textures.get('npcs_' + id).getSourceImage();
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width;
    const col = COLORS[Math.floor(U.hash2(id.length, id.charCodeAt(0), 5) * COLORS.length)];
    const op = (x, y) => d[(y * W + x) * 4 + 3] > 60;
    for (let r = 0; r < 9; r++) for (let cc = 0; cc < 6; cc++) {
      const ox = cc * S.fw, oy = r * S.fh;
      let top = -1; for (let y = 0; y < S.feet && top < 0; y++) for (let x = 0; x < S.fw; x++) if (op(ox + x, oy + y)) { top = y; break; }
      if (top < 0) continue;
      const hgt = S.feet - top; if (hgt < 30) continue;
      // largura de cada linha na faixa provavel do pescoco
      let best = -1, bw = 1e9, y0 = top + Math.round(hgt * 0.33), y1 = top + Math.round(hgt * 0.5);
      for (let y = y0; y <= y1; y++) { let mn = S.fw, mx = -1; for (let x = 0; x < S.fw; x++) if (op(ox + x, oy + y)) { if (x < mn) mn = x; if (x > mx) mx = x; } const w = mx - mn; if (mx >= 0 && w < bw) { bw = w; best = y; } }
      if (best < 0) continue;
      const band = Math.max(4, Math.round(hgt * 0.06));
      for (let y = best - 1; y < best - 1 + band; y++) {
        let mn = S.fw, mx = -1; for (let x = 0; x < S.fw; x++) if (op(ox + x, oy + y)) { if (x < mn) mn = x; if (x > mx) mx = x; }
        if (mx < 0) continue;
        for (let x = mn + 1; x < mx; x++) {
          if (!op(ox + x, oy + y)) continue;
          const i = ((oy + y) * W + ox + x) * 4, k = y - (best - 1);
          const shade = k === 0 ? 1.12 : k === band - 1 ? 0.62 : ((x + k) % 4 === 0 ? 0.85 : 1);
          d[i] = Math.min(255, col[0] * shade); d[i + 1] = Math.min(255, col[1] * shade); d[i + 2] = Math.min(255, col[2] * shade);
        }
        // contorno escuro nas pontas, para o cachecol "ler" como peca de roupa
        for (const x of [mn, mx]) { const i = ((oy + y) * W + ox + x) * 4; d[i] = 30; d[i + 1] = 22; d[i + 2] = 34; }
      }
    }
    g.putImageData(im, 0, 0);
    const key = 'npcsw_' + id;
    scene.textures.addCanvas(key, c);
    const tex = scene.textures.get(key);
    for (let r = 0; r < 9; r++) for (let cc = 0; cc < 6; cc++) tex.add(r + '_' + cc, 0, cc * S.fw, r * S.fh, S.fw, S.fh);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  function want(scene, id) {
    const k = 'npcsw_' + id; if (scene.textures.exists(k)) return k;
    if (!made.has(id)) { made.add(id); queue.push(id); } return null;
  }
  function work(scene) { const id = queue.shift(); if (!id) return false; try { build(scene, id); } catch (e) { console.warn('winter wear', id, e); } return true; }
  return { want, work };
})();

// ---------- efeitos visuais do clima, por cena ----------
RPG.WeatherFX = class WeatherFX {
  constructor(scene) {
    this.s = scene; const U = RPG.util, low = RPG.LOW || RPG.Settings.data.weatherFx === 'low';
    this.low = low;
    this.makeTextures();
    this.flakes = []; for (let i = 0; i < (low ? 70 : 160); i++) { const f = scene.add.image(0, 0, 'snowflake').setDepth(97000).setVisible(false); f.ph = Math.random() * 6; f.sz = U.rand(0.5, 1.15); this.flakes.push(f); }
    this.ripples = []; for (let i = 0; i < (low ? 10 : 24); i++) this.ripples.push(scene.add.image(0, 0, 'ripple').setDepth(-9986).setVisible(false));
    this.prints = []; this.printI = 0; for (let i = 0; i < (low ? 24 : 50); i++) this.prints.push(scene.add.image(0, 0, 'footprint').setDepth(-9985).setVisible(false));
    this.puddles = []; this.puddleRect = null;
    this.snowLayer = scene.add.blitter(0, 0, 'snowcov').setDepth(-9986.5);
    this.snowRect = null; this.snowCover = -1; this.snowT = 0;
    this.fogs = []; for (let i = 0; i < (low ? 4 : 8); i++) { const f = scene.add.image(0, 0, 'fogpuff').setDepth(95500).setVisible(false).setAlpha(0); f.vx = U.rand(6, 16); this.fogs.push(f); }
    this.breath = []; for (let i = 0; i < 12; i++) this.breath.push(scene.add.image(0, 0, 'glow').setTint(0xffffff).setDepth(99980).setVisible(false));
    this.breathT = 0; this.flashT = 0; this.boltT = 8000; this.flash = 0; this.printT = 0; this.rippleT = 0; this.reactT = 9000; this.seasonT = 0; this.seasonKey = '';
    this.flashRect = scene.add.rectangle(0, 0, 10, 10, 0xeef4ff, 0).setOrigin(0).setDepth(99100).setBlendMode(Phaser.BlendModes.ADD);
    this.bolt = scene.add.graphics().setDepth(99050).setVisible(false);
    this.refl = new Map();
  }
  get off() { return RPG.Settings.data.weatherFx === 'off'; }
  makeTextures() {
    const s = this.s, tx = s.textures, U = RPG.util;
    const mk = (key, w, h, fn) => { if (tx.exists(key)) return; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); tx.addCanvas(key, c); };
    mk('snowflake', 8, 8, (g) => { const gr = g.createRadialGradient(4, 4, 0, 4, 4, 4); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(240,248,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 8); });
    mk('ripple', 40, 40, (g) => { g.strokeStyle = 'rgba(220,240,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(20, 20, 16, 0, 7); g.stroke(); g.strokeStyle = 'rgba(220,240,255,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.arc(20, 20, 10, 0, 7); g.stroke(); });
    mk('footprint', 16, 12, (g) => { g.fillStyle = 'rgba(120,140,170,0.55)'; g.beginPath(); g.ellipse(4, 6, 2.6, 4.2, -0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(12, 6, 2.6, 4.2, 0.2, 0, 7); g.fill(); });
    mk('fogpuff', 256, 128, (g, w, h) => { for (let i = 0; i < 14; i++) { const x = U.rand(50, w - 50), y = U.rand(40, h - 40), r = U.rand(30, 60); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
    for (let v = 0; v < 3; v++) mk('puddle' + v, 64, 32, (g, w, h) => {
      g.save(); g.translate(w / 2, h / 2); g.scale(1, 0.45); g.beginPath();
      for (let a = 0; a <= 6.3; a += 0.3) { const r = 24 + Math.sin(a * 3 + v) * 4 + Math.cos(a * 5 + v * 2) * 2; a === 0 ? g.moveTo(Math.cos(a) * r, Math.sin(a) * r) : g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.restore();
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,90,120,0.62)'); gr.addColorStop(1, 'rgba(110,135,170,0.5)'); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(200,225,255,0.35)'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = 'rgba(230,245,255,0.45)'; g.beginPath(); g.ellipse(w / 2 - 8, h / 2 - 3, 9, 2, -0.1, 0, 7); g.fill();
    });
    // manchas de neve para o chao (bordas macias, sobrepostas formam um tapete continuo)
    if (!tx.exists('snowcov')) {
      const N = 6, C = 80, c = document.createElement('canvas'); c.width = C * N; c.height = C; const g = c.getContext('2d');
      const im = g.createImageData(C * N, C), d = im.data;
      for (let v = 0; v < N; v++) for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
        const dx = (x - C / 2) / (C / 2), dy = (y - C / 2) / (C / 2), r = Math.max(Math.abs(dx), Math.abs(dy)) * 0.6 + Math.hypot(dx, dy) * 0.4;
        const n = U.fbm(x / 9 + v * 13, y / 9, 51, 3), edge = 1 - U.clamp((r - 0.55 - (n - 0.5) * 0.5) / 0.4, 0, 1);
        const i = (y * C * N + v * C + x) * 4, sh = 0.9 + U.noise2(x / 4 + v * 7, y / 4, 52) * 0.1;
        d[i] = 236 * sh; d[i + 1] = 243 * sh; d[i + 2] = 252 * sh; d[i + 3] = edge * 245;
      }
      g.putImageData(im, 0, 0); const t = tx.addCanvas('snowcov', c);
      for (let v = 0; v < N; v++) t.add('s' + v, 0, v * C, 0, C, C);
    }
  }
  // ---------- por quadro ----------
  update(dt, time) {
    const s = this.s, st = RPG.state, W = RPG.Weather, cam = s.cameras.main, v = cam.worldView, U = RPG.util, sec = dt / 1000;
    const outdoor = s.area === 'world';
    W.updateClimate(sec * 2);
    const zone = s.zone || W.zoneOf(s.player.tx, s.player.ty);
    const P = outdoor ? W.precipAt(zone) : null;
    this.P = P;
    this.updateSnowfall(P, v, sec, time);
    this.updateLightning(P, v, dt);
    this.updateGroundSnow(dt, v, outdoor);
    this.updatePuddles(dt, v, outdoor);
    this.updateRipples(P, dt, v, outdoor);
    this.updatePrints(dt, outdoor);
    this.updateFog(dt, v, outdoor, zone);
    this.updateBreath(dt, outdoor, zone);
    this.updateReactions(dt, P);
    this.updateReflections(outdoor);
    if (!RPG.SeasonArt.work(s)) RPG.WinterWear.work(s);
    this.seasonT -= dt; if (this.seasonT <= 0) { this.seasonT = 1500; this.applySeason(); }
  }
  updateSnowfall(P, v, sec, time) {
    const snow = P && P.type === 'snow' && !this.off, U = RPG.util;
    const n = snow ? Math.round(this.flakes.length * [0, 0.35, 0.65, 1][P.lv]) : 0;
    const wind = snow ? [0, 15, 35, 110][P.lv] : 0;
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      if (i >= n) { if (f.visible) f.setVisible(false); continue; }
      if (!f.visible || f.y > v.bottom + 10 || f.x < v.x - 60 || f.x > v.right + 60) { f.setVisible(true); f.x = U.rand(v.x - 40, v.right + 40); f.y = f.visible && f.y > v.bottom ? v.y - U.rand(0, 40) : U.rand(v.y - 60, v.bottom); f.vy = U.rand(35, 70) * (P.lv === 3 ? 1.8 : 1); f.setScale(f.sz * (P.lv === 3 ? 1.1 : 1)).setAlpha(U.rand(0.6, 1)); }
      f.ph += sec * 1.6; f.y += f.vy * sec; f.x += (Math.sin(f.ph) * 22 - wind) * sec;
    }
  }
  updateLightning(P, v, dt) {
    const s = this.s, U = RPG.util;
    this.flash = Math.max(0, this.flash - dt / 380);
    this.flashRect.setPosition(v.x - 20, v.y - 20).setSize(v.width + 40, v.height + 40); this.flashRect.fillAlpha = this.flash * 0.55;
    if (this.boltShow > 0) { this.boltShow -= dt; if (this.boltShow <= 0) this.bolt.setVisible(false); }
    if (!P || !P.storm || this.off) return;
    this.boltT -= dt;
    if (this.boltT <= 0) {
      this.boltT = U.rand(7000, 18000);
      this.flash = 1; const near = Math.random() < 0.5;
      // raio desenhado (ziguezague) de vez em quando
      if (near) {
        const g = this.bolt; g.clear().setVisible(true); this.boltShow = 160;
        let x = U.rand(v.x + 80, v.right - 80), y = v.y; const yEnd = v.y + v.height * U.rand(0.35, 0.7);
        g.lineStyle(5, 0xbcd8ff, 0.35); const pts = [[x, y]]; while (y < yEnd) { x += U.rand(-28, 28); y += U.rand(18, 36); pts.push([x, y]); }
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.strokePath();
        g.lineStyle(2, 0xffffff, 1); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.strokePath();
      }
      s.time.delayedCall(near ? U.rand(150, 500) : U.rand(900, 2200), () => { RPG.Audio.sfx(near ? 'thunder' : 'thunderFar'); if (near) s.shake(220, 0.004); });
    }
  }
  // neve no chao: blitter refeito quando a camera muda de tiles ou a cobertura muda
  updateGroundSnow(dt, v, outdoor) {
    const c = RPG.state.climate, U = RPG.util, w = RPG.world, S = 48;
    const maxCover = outdoor ? Math.max(c.snowLow, v.y < 26 * S ? c.snowHigh : 0) : 0;
    if (maxCover < 0.02 || this.off) { if (this.snowLayer.children.length) { this.snowLayer.clear(); this.snowRect = null; } return; }
    this.snowT -= dt;
    const x0 = Math.max(0, Math.floor(v.x / S) - 2), y0 = Math.max(0, Math.floor(v.y / S) - 2), x1 = Math.min(w.W - 1, Math.ceil(v.right / S) + 2), y1 = Math.min(w.H - 1, Math.ceil(v.bottom / S) + 2);
    const key = x0 + ',' + y0 + ',' + x1 + ',' + y1, cv = Math.round(maxCover * 50);
    if (key === this.snowRect && (cv === this.snowCover || this.snowT > 0)) return;
    this.snowRect = key; this.snowCover = cv; this.snowT = 800;
    this.snowLayer.clear();
    const T = RPG.TER;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const cov = RPG.Weather.coverAt(tx, ty); if (cov < 0.02) continue;
      const h = U.hash2(tx, ty, 61), need = h * 0.85;
      if (need > cov) continue;
      const ter = w.vget(tx, ty); let water = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (w.vget(tx + dx, ty + dy) === T.WATER) water++;
      if (water >= 2) continue;
      const road = ter === T.COBBLE || ter === T.DIRT;
      const a = U.clamp((cov - need) * 5, 0, 1) * (road ? 0.55 : 0.95);
      const b = this.snowLayer.create(tx * S - 16 + (h * 13 | 0) % 8 - 4, ty * S - 16 + (h * 29 | 0) % 8 - 4, 's' + ((h * 997) | 0) % 6);
      b.setAlpha(a);
    }
  }
  // pocas: posicoes fixas por tile (hash), aparecem aos poucos com a chuva e secam depois
  updatePuddles(dt, v, outdoor) {
    const wet = RPG.state.climate.wet, U = RPG.util, w = RPG.world, S = 48, T = RPG.TER;
    if (!outdoor || wet < 0.03 || this.off) { for (const p of this.puddles) p.img.setVisible(false); return; }
    const x0 = Math.max(0, Math.floor(v.x / S) - 1), y0 = Math.max(0, Math.floor(v.y / S) - 1), x1 = Math.min(w.W - 2, Math.ceil(v.right / S) + 1), y1 = Math.min(w.H - 2, Math.ceil(v.bottom / S) + 1);
    const key = x0 + ',' + y0 + ',' + x1 + ',' + y1;
    if (key !== this.puddleRect) {
      this.puddleRect = key; let k = 0;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (w.block[ty * w.MW + tx]) continue;
        const ter = w.vget(tx, ty), h = U.hash2(tx, ty, 71);
        let ok = false; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (w.vget(tx + dx, ty + dy) === T.WATER) { ok = null; break; }
        if (ok === null) continue;
        const chance = ter === T.DIRT || ter === T.COBBLE ? 0.16 : ter === T.GRASS ? 0.04 : 0.06;
        if (h > chance) continue;
        let p = this.puddles[k]; if (!p) { if (k >= (this.low ? 30 : 60)) break; p = { img: this.s.add.image(0, 0, 'puddle0').setDepth(-9987) }; this.puddles.push(p); }
        p.img.setTexture('puddle' + ((h * 1000) | 0) % 3).setPosition(tx * S + 24 + (h * 400 % 12) - 6, ty * S + 26).setScale(0.8 + (h * 37 % 1) * 0.6);
        p.th = (h / chance) * 0.75; p.on = true; k++;
      }
      for (let i = k; i < this.puddles.length; i++) { this.puddles[i].on = false; this.puddles[i].img.setVisible(false); }
    }
    const night = this.s.ambient.dark || 0;
    // no frio as pocas viram gelo claro e somem sob a neve acumulada
    const Wt = RPG.Weather, sc = this.s, icy = Wt.cold(sc.zone || Wt.zoneOf(sc.player.tx, sc.player.ty));
    for (const p of this.puddles) if (p.on) {
      let a = U.clamp((wet - p.th) * 3, 0, 1);
      if (icy) a *= 0.75 * (1 - Wt.coverAt(Math.floor(p.img.x / S), Math.floor(p.img.y / S)));
      if (icy !== !!p.icy) { p.icy = icy; if (icy) p.img.setTint(0xe8f6ff); else p.img.clearTint(); }
      p.img.setVisible(a > 0.02).setAlpha(a * (1 - night * 0.4));
    }
  }
  updateRipples(P, dt, v, outdoor) {
    const U = RPG.util, s = this.s;
    if (!outdoor || !P || P.type !== 'rain' || this.off) return;
    this.rippleT -= dt; if (this.rippleT > 0) return;
    this.rippleT = [0, 160, 90, 45][P.lv] * (this.low ? 1.8 : 1);
    const r = this.ripples.find((q) => !q.visible); if (!r) return;
    // em pocas visiveis ou na agua (rio/lago) dentro da tela
    let x, y;
    const vis = this.puddles.filter((p) => p.on && p.img.visible && p.img.alpha > 0.3);
    if (vis.length && Math.random() < 0.45) { const p = U.pick(vis); x = p.img.x + U.rand(-12, 12); y = p.img.y + U.rand(-3, 3); }
    else { for (let k = 0; k < 6; k++) { const tx = Math.floor(U.rand(v.x, v.right) / 48), ty = Math.floor(U.rand(v.y, v.bottom) / 48); if (s.isWaterTile(tx, ty)) { x = tx * 48 + U.rand(10, 40); y = ty * 48 + U.rand(10, 40); break; } } }
    if (x === undefined) return;
    r.setVisible(true).setPosition(x, y).setScale(0.15, 0.07).setAlpha(0.9);
    s.tweens.add({ targets: r, scaleX: 0.7, scaleY: 0.32, alpha: 0, duration: 650, onComplete: () => r.setVisible(false) });
  }
  // pegadas na neve e respingos nas pocas
  updatePrints(dt, outdoor) {
    const p = this.s.player, U = RPG.util; this.printT -= dt;
    for (const f of this.prints) if (f.visible) { f.life -= dt; f.setAlpha(Math.max(0, f.life / 25000) * 0.8); if (f.life <= 0) f.setVisible(false); }
    if (!outdoor || !p.moving || this.printT > 0 || this.off) return;
    this.printT = p.running ? 190 : 280;
    const cov = RPG.Weather.coverAt(p.tx, p.ty);
    if (cov > 0.35 && this.snowLayer.children.length) {
      const f = this.prints[this.printI++ % this.prints.length]; const dir = p.facing;
      f.setVisible(true).setPosition(p.x, p.y + 2).setAngle(dir === 'left' || dir === 'right' ? 90 : 0).setScale(0.9); f.life = 25000;
    }
    const wet = RPG.state.climate.wet;
    if (wet > 0.4) { const near = this.puddles.find((q) => q.on && !q.icy && q.img.visible && q.img.alpha > 0.4 && Math.abs(q.img.x - p.x) < 24 && Math.abs(q.img.y - p.y) < 12); if (near) { this.s.fx.dust(p.x, p.y, 2); if (Math.random() < 0.3) RPG.Audio.sfx('splash'); } }
  }
  // nevoa: floresta (manha/noite), neblina, chuva forte e regioes frias
  updateFog(dt, v, outdoor, zone) {
    const st = RPG.state, h = (st.time / 60) % 24, U = RPG.util, sec = dt / 1000;
    let want = 0;
    if (outdoor && !this.off) {
      const forest = zone === 'floresta' || zone === 'ruinas';
      if (forest) want = (h < 9 || h >= 19) ? 0.5 : 0.22;
      if (st.weather === 'fog') want = Math.max(want, 0.8);
      if (this.P && this.P.lv >= 2) want = Math.max(want, 0.35);
      if (zone === 'montanhas') want = Math.max(want, 0.3);
      if (zone === 'lago' || (RPG.Weather.season() === 'inverno' && h < 9)) want = Math.max(want, 0.3);
    }
    this.fogAmt = U.lerp(this.fogAmt || 0, want, Math.min(1, sec * 0.5));
    for (const f of this.fogs) {
      if (this.fogAmt < 0.03) { f.setVisible(false); continue; }
      if (!f.visible || f.x > v.right + 300 || f.x < v.x - 600 || f.y < v.y - 200 || f.y > v.bottom + 200) { f.setVisible(true); f.x = f.visible ? v.x - 280 : U.rand(v.x - 200, v.right); f.y = U.rand(v.y, v.bottom); f.setScale(U.rand(2.2, 3.6), U.rand(1.2, 1.8)); f.base = U.rand(0.5, 1); }
      f.x += f.vx * sec; f.setAlpha(this.fogAmt * f.base * 0.55);
    }
  }
  // respiracao visivel no frio (jogador e NPCs proximos)
  updateBreath(dt, outdoor, zone) {
    if (!outdoor || !RPG.Weather.cold(zone) || this.off) return;
    this.breathT -= dt; if (this.breathT > 0) return; this.breathT = 700;
    const s = this.s, p = s.player, v = s.cameras.main.worldView;
    const who = [p].concat(s.npcs.filter((n) => !n.hidden && n.spr.visible && n.x > v.x && n.x < v.right && n.y > v.y && n.y < v.bottom)).slice(0, 6);
    const a = RPG.util.pick(who); if (!a) return;
    const b = this.breath.find((q) => !q.visible); if (!b) return;
    const top = a === p ? 58 : a.isSheet ? RPG.NPC_SHEET.top - 30 : 60, dx = a.facing === 'left' ? -10 : a.facing === 'right' ? 10 : 4;
    b.setVisible(true).setPosition(a.x + dx, a.y - top).setScale(0.12).setAlpha(0.55);
    s.tweens.add({ targets: b, x: b.x + dx * 1.6, y: b.y - 10, scale: 0.32, alpha: 0, duration: 1100, onComplete: () => b.setVisible(false) });
  }
  // reacoes: NPCs comentam o tempo
  updateReactions(dt, P) {
    this.reactT -= dt; if (this.reactT > 0) return; this.reactT = RPG.util.rand(9000, 16000);
    const s = this.s, p = s.player, L = RPG.Weather.LINES, se = RPG.Weather.season(), h = (RPG.state.time / 60) % 24;
    const pool = P ? (P.type === 'snow' ? L.snow : L.rain) : se === 'inverno' ? L.cold : se === 'verao' && h > 11 && h < 16 && RPG.state.weather === 'clear' ? L.hot : null;
    if (!pool) return;
    const near = s.npcs.filter((n) => !n.hidden && !n.talking && !n.chatting && n.areaOf(n.x) === s.area && s.area === 'world' && Math.hypot(n.x - p.x, n.y - p.y) < 420);
    const n = RPG.util.pick(near); if (n && !n.bubble) n.say(RPG.util.pick(pool), 2400);
  }
  // reflexos na agua: personagens perto de agua aparecem espelhados (so onde ha agua embaixo)
  updateReflections(outdoor) {
    const s = this.s;
    if (!outdoor || this.off || RPG.LOW) { for (const [, r] of this.refl) r.setVisible(false); return; }
    const v = s.cameras.main.worldView, list = [s.player].concat(s.npcs.filter((n) => !n.hidden && n.spr.visible && n.x > v.x - 50 && n.x < v.right + 50 && n.y > v.y - 50 && n.y < v.bottom + 80));
    const used = new Set();
    for (const a of list) {
      const tx = Math.floor(a.x / 48), ty = Math.floor((a.y + 14) / 48);
      if (!(s.isWaterTile(tx, ty) && s.isWaterTile(tx, ty + 1))) continue;
      let r = this.refl.get(a); if (!r) { r = s.add.image(0, 0, a.spr.texture.key).setDepth(-9991); this.refl.set(a, r); }
      const sp = a.spr; used.add(a);
      r.setTexture(sp.texture.key, sp.frame.name).setOrigin(sp.originX, sp.originY).setScale(sp.scaleX, -sp.scaleY * 0.9).setFlipX(sp.flipX).setPosition(a.x, a.y + 6).setAlpha(0.32).setTint(0x9fc8ff).setVisible(sp.visible);
    }
    for (const [a, r] of this.refl) if (!used.has(a)) r.setVisible(false);
  }
  // ---------- cores das estacoes ----------
  applySeason() {
    const s = this.s, C = RPG.Calendar, c = C.now(), prog = C.progress(), W = RPG.Weather, U = RPG.util, clim = RPG.state.climate;
    // roupas de frio: cachecol nos NPCs que estao em lugar frio (inverno ou montanhas fora do verao)
    const wearOn = RPG.Settings.data.weatherFx !== 'off';
    for (const n of s.npcs || []) {
      if (!n.isSheet || !n.spr || !n.spr.frame) continue;
      const cold = wearOn && W.cold(W.zoneOf(Math.floor(n.x / 48), Math.floor(n.y / 48)));
      const want = cold ? RPG.WinterWear.want(s, n.sheetId) : 'npcs_' + n.sheetId;
      if (want && n.spr.texture.key !== want) n.spr.setTexture(want, n.spr.frame.name);
    }
    // grama e agua (tons por estacao, com transicao)
    const tints = { primavera: [0xffffff, 0xffffff], verao: [0xf6ffe6, 0xfafff0], outono: [0xffe0a6, 0xffd38c], inverno: [0xd2dfe6, 0xc6d6e0] };
    const mixc = (a, b, t) => { const ch = (k) => Math.round(((a >> k) & 255) + (((b >> k) & 255) - ((a >> k) & 255)) * t); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
    const g = mixc(tints[c.prev][0], tints[c.season][0], prog), t = mixc(tints[c.prev][1], tints[c.season][1], prog);
    const water = c.season === 'inverno' ? 0xdcecff : 0xffffff;
    const key = g + ',' + t + ',' + water;
    if (key !== this.seasonKey) { this.seasonKey = key; s.ground.setSeason && s.ground.setSeason(g, t, water); }
    // arvores e construcoes: cada uma troca num momento diferente (mudanca gradual)
    for (const rec of s.objs) {
      const o = rec.def, type = o.type; if (!rec.baseKey) rec.baseKey = rec.img.texture.key;
      const tree = type === 'tree_oak' || type === 'tree_pine' || type === 'tree_autumn';
      const bld = /^(house|tavern|smithy|stable|barracks|castle|tower|wall_h|wall_v|gate)/.test(type);
      if (!tree && !bld) continue;
      const h = U.hash2(o.x * 7 | 0, o.y * 7 | 0, 5), cov = W.coverAt(Math.floor(o.x), Math.floor(o.y - 1));
      let kind = null;
      if (cov > 0.25 + h * 0.4) kind = 'sn';
      else if (tree && c.season === 'inverno' && !this.low) kind = 'fr';
      else if (type === 'tree_oak' && (c.season === 'outono' ? h < prog + 0.05 : false)) kind = 'au';
      else if (type === 'tree_oak' && c.season === 'primavera' && c.dos <= 8 && h < 0.45 && h < prog && !this.low) kind = 'sp';
      let want = rec.baseKey;
      if (kind === 'sn' && bld && s.textures.exists(rec.baseKey + '_snow')) want = rec.baseKey + '_snow';
      else if (kind) want = RPG.SeasonArt.want(s, rec.baseKey, kind) || rec.img.texture.key;
      if (rec.img.texture.key !== want) rec.img.setTexture(want);
    }
  }
};
