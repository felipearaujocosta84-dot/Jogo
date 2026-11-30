/* FOOTBALL CAREER 3D - utilidades gerais */
(function (FC) {
  'use strict';

  FC.VERSION = '5.0.0-beta';

  // ---------- Gerador aleatório com semente (resultado reproduzível) ----------
  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    const rng = function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rng.int = (a, b) => a + Math.floor(rng() * (b - a + 1));
    rng.range = (a, b) => a + rng() * (b - a);
    rng.pick = (arr) => arr[Math.floor(rng() * arr.length)];
    rng.chance = (p) => rng() < p;
    rng.gauss = () => {
      let u = 0, v = 0;
      while (u === 0) u = rng();
      while (v === 0) v = rng();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    rng.shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
    rng.weighted = (items, weightFn) => {
      let total = 0;
      for (const it of items) total += Math.max(0, weightFn(it));
      if (total <= 0) return items[Math.floor(rng() * items.length)];
      let r = rng() * total;
      for (const it of items) { r -= Math.max(0, weightFn(it)); if (r <= 0) return it; }
      return items[items.length - 1];
    };
    rng.poisson = (lambda) => {
      const L = Math.exp(-lambda); let k = 0, p = 1;
      do { k++; p *= rng(); } while (p > L && k < 20);
      return k - 1;
    };
    rng.getState = () => s;
    rng.setState = (v) => { s = v | 0; };
    return rng;
  }
  FC.makeRng = makeRng;
  FC.rng = makeRng(Date.now() & 0xffffffff);

  // ---------- Matemática ----------
  const U = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    sign: (v) => (v < 0 ? -1 : 1),
    dist: (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz),
    len: (x, z) => Math.hypot(x, z),
    angleOf: (x, z) => Math.atan2(x, z),
    wrapAngle: (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; },
    smooth: (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt)),
    // distância de um ponto até um segmento (no plano XZ)
    segDist: (px, pz, ax, az, bx, bz) => {
      const dx = bx - ax, dz = bz - az;
      const l2 = dx * dx + dz * dz || 1e-6;
      let t = ((px - ax) * dx + (pz - az) * dz) / l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      return { d: Math.hypot(px - (ax + t * dx), pz - (az + t * dz)), t };
    },
    fmtMoney: (v) => {
      if (v >= 1e6) return '€ ' + (v / 1e6).toFixed(v >= 1e8 ? 0 : 1).replace('.', ',') + ' mi';
      if (v >= 1e3) return '€ ' + Math.round(v / 1e3) + ' mil';
      return '€ ' + Math.round(v);
    },
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    uid: (() => { let n = 0; return (p) => (p || 'id') + '_' + (++n).toString(36) + '_' + Math.floor(Math.random() * 1e6).toString(36); })(),
    deepClone: (o) => JSON.parse(JSON.stringify(o)),
    hexToRgb: (hex) => {
      const h = hex.replace('#', '');
      const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    },
    colorDistance: (a, b) => {
      const x = U.hexToRgb(a), y = U.hexToRgb(b);
      return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
    }
  };
  FC.U = U;

  // ---------- Eventos simples ----------
  FC.Bus = {
    _h: {},
    on(ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); },
    off(ev, fn) { const l = this._h[ev]; if (l) this._h[ev] = l.filter((f) => f !== fn); },
    emit(ev, data) { const l = this._h[ev]; if (l) l.slice().forEach((f) => { try { f(data); } catch (e) { console.error(e); } }); }
  };
})(window.FC = window.FC || {});
