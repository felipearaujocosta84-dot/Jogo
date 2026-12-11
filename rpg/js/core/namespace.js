// Namespace global e utilitarios compartilhados.
// O jogo usa scripts simples (sem modulos ES) para abrir ate direto do arquivo (file://) no Android.
window.RPG = window.RPG || {};

RPG.VERSION = '0.1.0';
RPG.TILE = 48;

RPG.util = {
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp: (a, b, t) => a + (b - a) * t,
  dist: (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by),
  rand: (a, b) => a + Math.random() * (b - a),
  randInt: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
  // Gerador deterministico (mulberry32) para o mundo ser sempre o mesmo
  seeded(seed) {
    let a = seed >>> 0;
    const f = () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = (x, y) => x + f() * (y - x);
    f.int = (x, y) => Math.floor(x + f() * (y - x + 1));
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    return f;
  },
  // ruido de valor 2D simples e continuo
  hash2(x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  },
  noise2(x, y, s = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const h = RPG.util.hash2;
    const a = h(xi, yi, s), b = h(xi + 1, yi, s), c = h(xi, yi + 1, s), d = h(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  },
  fbm(x, y, s = 0, oct = 4) {
    let t = 0, amp = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { t += amp * RPG.util.noise2(x * f, y * f, s + i * 17); f *= 2; amp *= 0.5; }
    return t;
  },
  // ruido periodico (para texturas que repetem sem emenda)
  pnoise(x, y, period, s = 0) {
    const h = (ix, iy) => RPG.util.hash2(((ix % period) + period) % period, ((iy % period) + period) % period, s);
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  },
  pfbm(x, y, period, s = 0, oct = 4) {
    let t = 0, amp = 0.5, p = period, f = 1;
    for (let i = 0; i < oct; i++) { t += amp * RPG.util.pnoise(x * f, y * f, p, s + i * 31); f *= 2; p *= 2; amp *= 0.5; }
    return t;
  },
  hex(c) { return '#' + c.toString(16).padStart(6, '0'); },
  shade(hex, k) { // escurece/clareia cor '#rrggbb'
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  },
  angleDir(angle) { // angulo -> direcao cardinal
    const a = Phaser.Math.Angle.Normalize(angle);
    if (a > Math.PI * 0.25 && a <= Math.PI * 0.75) return 'down';
    if (a > Math.PI * 0.75 && a <= Math.PI * 1.25) return 'left';
    if (a > Math.PI * 1.25 && a <= Math.PI * 1.75) return 'up';
    return 'right';
  },
  dirVec(dir) {
    return { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] || [0, 1];
  },
  fmtTime(minutes) {
    const h = Math.floor(minutes / 60) % 24, m = Math.floor(minutes % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  },
  esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
};

// Barramento de eventos simples entre sistemas e interface
RPG.events = (() => {
  const map = {};
  return {
    on(ev, fn) { (map[ev] = map[ev] || []).push(fn); },
    off(ev, fn) { if (map[ev]) map[ev] = map[ev].filter((f) => f !== fn); },
    emit(ev, ...args) { (map[ev] || []).slice().forEach((f) => { try { f(...args); } catch (e) { console.error(e); } }); },
  };
})();
