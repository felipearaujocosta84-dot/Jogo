// Grade de navegação por região (células de 2 m) com A* e suavização de caminho.
// Usada apenas pelos NPCs ativos perto do jogador.
export class NavGrid {
  constructor(terrain, collision, cx, cz, radius, cell = 2) {
    this.cell = cell; this.x0 = cx - radius; this.z0 = cz - radius; this.n = Math.ceil(radius * 2 / cell);
    this.terrain = terrain; this.collision = collision;
    const n = this.n; this.walk = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = this.x0 + (i + 0.5) * cell, z = this.z0 + (j + 0.5) * cell;
      let ok = terrain.slope(x, z) < 0.42 && isNaN(terrain.waterLevel(x, z)) && !collision.blocked(x, z, 0.5, terrain.height(x, z) + 0.5);
      const sh = collision.surfaceHeight(x, z); if (sh > -Infinity) ok = true;
      this.walk[j * n + i] = ok ? 1 : 0;
    }
  }
  toCell(x, z) { return [Math.floor((x - this.x0) / this.cell), Math.floor((z - this.z0) / this.cell)]; }
  center(i, j) { return [this.x0 + (i + 0.5) * this.cell, this.z0 + (j + 0.5) * this.cell]; }
  ok(i, j) { return i >= 0 && j >= 0 && i < this.n && j < this.n && this.walk[j * this.n + i] === 1; }
  nearestFree(x, z, maxR = 8) {
    const [ci, cj] = this.toCell(x, z); if (this.ok(ci, cj)) return [ci, cj];
    for (let r = 1; r <= maxR; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; if (this.ok(ci + di, cj + dj)) return [ci + di, cj + dj];
    }
    return null;
  }
  findPath(x1, z1, x2, z2, maxNodes = 6000) {
    const s = this.nearestFree(x1, z1), g = this.nearestFree(x2, z2);
    if (!s || !g) return null;
    const n = this.n; const start = s[1] * n + s[0], goal = g[1] * n + g[0];
    if (start === goal) return [[x2, z2]];
    const gS = new Map([[start, 0]]), came = new Map(); const open = [[0, start]]; const closed = new Set();
    const h = (k) => { const i = k % n, j = (k / n) | 0; const dx = Math.abs(i - g[0]), dz = Math.abs(j - g[1]); return (dx + dz + (1.414 - 2) * Math.min(dx, dz)); };
    let count = 0;
    while (open.length && count++ < maxNodes) {
      // fila de prioridade simples (heap binário)
      const cur = heapPop(open)[1];
      if (cur === goal) break;
      if (closed.has(cur)) continue; closed.add(cur);
      const ci = cur % n, cj = (cur / n) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (!this.ok(ni, nj)) continue;
        if (di && dj && (!this.ok(ci + di, cj) || !this.ok(ci, cj + dj))) continue;
        const k = nj * n + ni; const cost = gS.get(cur) + (di && dj ? 1.414 : 1);
        if (cost < (gS.get(k) ?? Infinity)) { gS.set(k, cost); came.set(k, cur); heapPush(open, [cost + h(k), k]); }
      }
    }
    if (!came.has(goal)) return null;
    const cells = []; let k = goal; while (k !== undefined && k !== start) { cells.push(k); k = came.get(k); } cells.reverse();
    const pts = cells.map((k) => this.center(k % n, (k / n) | 0)); pts[pts.length - 1] = [x2, z2];
    return this.smooth([[x1, z1], ...pts]).slice(1);
  }
  lineFree(a, b) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const steps = Math.ceil(d / (this.cell * 0.5));
    for (let i = 1; i < steps; i++) { const t = i / steps; const [ci, cj] = this.toCell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (!this.ok(ci, cj)) return false; }
    return true;
  }
  smooth(pts) {
    if (pts.length < 3) return pts; const out = [pts[0]]; let i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !this.lineFree(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
    return out;
  }
  randomFreeNear(x, z, r, R = Math.random) {
    for (let t = 0; t < 12; t++) { const a = R() * Math.PI * 2, d = R() * r; const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; const [i, j] = this.toCell(px, pz); if (this.ok(i, j)) return [px, pz]; }
    return [x, z];
  }
}
function heapPush(h, v) { h.push(v); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }
function heapPop(h) { const top = h[0]; const last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return top; }
