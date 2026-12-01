// Mundo de colisões 2,5D leve: caixas orientadas e círculos com altura, mais superfícies caminháveis (pontes).
// Usa hash espacial para consultas rápidas. Rotação segue a convenção do Babylon (rotation.y).
const CELL = 10;
export class CollisionWorld {
  constructor() { this.grid = new Map(); this.byTag = new Map(); this.surfaces = []; }
  _key(i, j) { return i * 100003 + j; }
  _insert(s) {
    const r = s.radiusBound;
    const i0 = Math.floor((s.x - r) / CELL), i1 = Math.floor((s.x + r) / CELL), j0 = Math.floor((s.z - r) / CELL), j1 = Math.floor((s.z + r) / CELL);
    s.cells = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = this._key(i, j); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(s); s.cells.push(k); }
    if (!this.byTag.has(s.tag)) this.byTag.set(s.tag, []); this.byTag.get(s.tag).push(s);
  }
  addBox({ x, z, hx, hz, rot = 0, top = 99, bottom = -99, low = false }, tag = 'default') {
    const s = { type: 'box', x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), top, bottom, tag, low, radiusBound: Math.hypot(hx, hz) };
    this._insert(s); return s;
  }
  addCircle({ x, z, r, top = 99, bottom = -99, low = false }, tag = 'default') {
    const s = { type: 'circle', x, z, r, top, bottom, tag, low, radiusBound: r };
    this._insert(s); return s;
  }
  addSurface({ x, z, hx, hz, rot = 0, top }, tag = 'default') { const s = { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), top, tag }; this.surfaces.push(s); return s; }
  removeTag(tag) {
    const list = this.byTag.get(tag); if (list) {
      for (const s of list) for (const k of s.cells) { const arr = this.grid.get(k); if (arr) { const i = arr.indexOf(s); if (i >= 0) arr.splice(i, 1); if (!arr.length) this.grid.delete(k); } }
      this.byTag.delete(tag);
    }
    this.surfaces = this.surfaces.filter((s) => s.tag !== tag);
  }
  nearby(x, z, r = 0) {
    const out = new Set();
    const i0 = Math.floor((x - r) / CELL), i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = this.grid.get(this._key(i, j)); if (a) for (const s of a) out.add(s); }
    return out;
  }
  _local(s, x, z) { const dx = x - s.x, dz = z - s.z; return [dx * s.c - dz * s.s, dx * s.s + dz * s.c]; }
  _world(s, lx, lz) { return [s.x + lx * s.c + lz * s.s, s.z - lx * s.s + lz * s.c]; }

  // Empurra um círculo (pos {x,y,z}, raio r) para fora dos obstáculos. Retorna true se colidiu.
  resolve(pos, r, { feetY = pos.y, height = 1.7, ignoreLow = false } = {}) {
    let hit = false;
    for (let iter = 0; iter < 2; iter++) {
      for (const s of this.nearby(pos.x, pos.z, r + 1)) {
        if (feetY > s.top - 0.35 || feetY + height < s.bottom) continue;
        if (ignoreLow && s.low) continue;
        if (s.type === 'circle') {
          const dx = pos.x - s.x, dz = pos.z - s.z; const d = Math.hypot(dx, dz); const m = s.r + r;
          if (d < m) { const k = d > 1e-4 ? (m - d) / d : 0; pos.x += dx * k; pos.z += dz * k; if (d <= 1e-4) pos.x += m; hit = true; }
        } else {
          const [lx, lz] = this._local(s, pos.x, pos.z);
          const cx = Math.max(-s.hx, Math.min(s.hx, lx)), cz = Math.max(-s.hz, Math.min(s.hz, lz));
          const dx = lx - cx, dz = lz - cz; const d = Math.hypot(dx, dz);
          if (d < r) {
            let nlx, nlz;
            if (d > 1e-4) { nlx = cx + dx / d * r; nlz = cz + dz / d * r; }
            else { // centro dentro da caixa: sai pelo lado mais próximo
              const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz);
              if (px < pz) { nlx = Math.sign(lx || 1) * (s.hx + r); nlz = lz; } else { nlx = lx; nlz = Math.sign(lz || 1) * (s.hz + r); }
            }
            const [wx, wz] = this._world(s, nlx, nlz); pos.x = wx; pos.z = wz; hit = true;
          }
        }
      }
    }
    return hit;
  }
  // Ponto dentro de algum obstáculo (para câmera, navegação e posicionamento)
  blocked(x, z, r = 0, y = null) {
    for (const s of this.nearby(x, z, r + 1)) {
      if (y !== null && (y > s.top || y < s.bottom)) continue;
      if (s.type === 'circle') { if (Math.hypot(x - s.x, z - s.z) < s.r + r) return true; }
      else { const [lx, lz] = this._local(s, x, z); if (Math.abs(lx) < s.hx + r && Math.abs(lz) < s.hz + r) return true; }
    }
    return false;
  }
  segmentBlocked(x1, z1, x2, z2, r = 0.3, step = 0.8) {
    const d = Math.hypot(x2 - x1, z2 - z1); const n = Math.max(1, Math.ceil(d / step));
    for (let i = 0; i <= n; i++) { const t = i / n; if (this.blocked(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, r)) return true; }
    return false;
  }
  // Altura de superfícies caminháveis (pontes) sob o ponto
  surfaceHeight(x, z) {
    let h = -Infinity;
    for (const s of this.surfaces) { const [lx, lz] = this._local(s, x, z); if (Math.abs(lx) <= s.hx && Math.abs(lz) <= s.hz) h = Math.max(h, s.top); }
    return h;
  }
}
