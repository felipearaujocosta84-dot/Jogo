// A* em grade (4 direcoes + diagonais sem cortar cantos) com heap binario.
RPG.Path = {
  find(sx, sy, tx, ty, maxNodes = 12000) {
    const w = RPG.world, MW = w.MW, B = w.block;
    const free = (x, y) => x >= 0 && y >= 0 && x < MW && y < w.MH && B[y * MW + x] !== 1;
    if (!free(tx, ty)) { const n = this.nearestFree(tx, ty); if (!n) return null; [tx, ty] = n; }
    if (sx === tx && sy === ty) return [];
    const key = (x, y) => y * MW + x;
    const g = new Map(), from = new Map(), closed = new Set();
    const heap = [];
    const push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const h = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); };
    g.set(key(sx, sy), 0); push({ x: sx, y: sy, f: h(sx, sy) });
    let count = 0;
    while (heap.length && count++ < maxNodes) {
      const c = pop(); const ck = key(c.x, c.y);
      if (closed.has(ck)) continue; closed.add(ck);
      if (c.x === tx && c.y === ty) {
        const path = []; let k = ck;
        while (from.has(k)) { path.push([k % MW, Math.floor(k / MW)]); k = from.get(k); }
        return path.reverse();
      }
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const nx = c.x + dx, ny = c.y + dy; if (!free(nx, ny)) continue;
        if (dx && dy && (!free(c.x + dx, c.y) || !free(c.x, c.y + dy))) continue;
        const nk = key(nx, ny); if (closed.has(nk)) continue;
        const ng = g.get(ck) + (dx && dy ? 1.414 : 1);
        if (!g.has(nk) || ng < g.get(nk)) { g.set(nk, ng); from.set(nk, ck); push({ x: nx, y: ny, f: ng + h(nx, ny) }); }
      }
    }
    return null;
  },
  nearestFree(x, y, maxR = 6) {
    const w = RPG.world;
    for (let r = 0; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w.MW && ny < w.MH && w.block[ny * w.MW + nx] !== 1) return [nx, ny];
    }
    return null;
  },
};
