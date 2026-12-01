import * as B from '../core/babylon.js';
import { clamp, lerp, smoothstep, fbm, valueNoise, smoothPolyline, segDist } from '../core/MathUtil.js';
import { WORLD_HALF, CELL, REGIONS, MOUNTAINS, ROADS, RIVERS, LAKES, FARMS, CLIFFS } from './WorldLayout.js';

const N = Math.round((WORLD_HALF * 2) / CELL) + 1; // vértices por lado do grid

// Terreno do continente: mapa de alturas, rios escavados, estradas niveladas,
// textura de cores pintada por bioma e malhas em blocos (chunks) com LOD.
export class Terrain {
  constructor(scene, quality) {
    this.scene = scene; this.quality = quality;
    this.H = new Float32Array(N * N);
    this.water = new Float32Array(N * N).fill(NaN);
    this.roadD = new Float32Array(N * N).fill(999);
    this.riverD = new Float32Array(N * N).fill(999);
    this.chunks = [];
    this.lakes = LAKES.map((l) => ({ ...l }));
    this.rivers = []; this.roads = [];
  }

  idx(i, j) { return j * N + i; }
  static toGrid(x) { return (x + WORLD_HALF) / CELL; }

  // ---------- geração ----------
  generate() {
    const H = this.H;
    // 1) relevo base + montanhas + nivelamento das regiões habitadas
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELL - WORLD_HALF, z = j * CELL - WORLD_HALF;
      H[j * N + i] = this.baseHeight(x, z);
    }
    // nível de lagos sem valor definido = terreno local
    for (const l of this.lakes) if (!l.level) l.level = this.sampleGrid(l.x, l.z) - 1.2;

    // 2) estradas (altura suavizada ao longo do traçado)
    for (const r of ROADS) {
      const pts = smoothPolyline(r.pts, 8).map((p) => [p[0], p[1], this.sampleGrid(p[0], p[1])]);
      for (let k = 0; k < 3; k++) for (let i = 1; i < pts.length - 1; i++) pts[i][2] = (pts[i - 1][2] + pts[i][2] * 2 + pts[i + 1][2]) / 4;
      this.roads.push({ ...r, smooth: pts });
      this._rasterPolyline(pts, r.width / 2 + 7, (cell, d, h) => {
        if (d < this.roadD[cell]) this.roadD[cell] = d;
        const blend = 1 - smoothstep(r.width / 2 + 0.5, r.width / 2 + 7, d);
        if (blend > 0) H[cell] = lerp(H[cell], h, blend);
      });
    }
    // 3) rios escavados
    for (const rv of RIVERS) {
      const pts = smoothPolyline(rv.pts, 8);
      this.rivers.push({ ...rv, smooth: pts });
      const hw = rv.width / 2;
      this._rasterPolyline(pts, hw + 30, (cell, d, L) => {
        if (d < this.riverD[cell]) this.riverD[cell] = d;
        let target;
        if (d < hw) target = L - 0.9 - 1.6 * (1 - (d / hw) ** 2);
        else target = L + 0.25 + (d - hw) * 0.4;
        if (target < H[cell]) H[cell] = target;
        if (d < hw + 1.2) this.water[cell] = isNaN(this.water[cell]) ? L : Math.max(this.water[cell], L);
      });
    }
    // 4) lagos
    for (const l of this.lakes) {
      const R = l.r + 40;
      this._rasterBox(l.x - R, l.z - R, l.x + R, l.z + R, (cell, x, z) => {
        const d = Math.hypot(x - l.x, z - l.z) + (valueNoise(x * 0.08, z * 0.08) - 0.5) * 4;
        let target;
        if (d < l.r) target = l.level - 0.7 - 3.8 * (1 - (d / l.r) ** 2);
        else target = l.level + 0.25 + (d - l.r) * 0.3;
        if (target < H[cell]) H[cell] = target;
        if (d < l.r + 1) this.water[cell] = l.level;
        const rd = Math.max(0, d - l.r); if (rd < this.riverD[cell]) this.riverD[cell] = rd;
      });
    }
    // 5) penhascos (cachoeira)
    for (const c of CLIFFS) {
      this._rasterBox(c.x - c.halfWidth - 20, c.z - 4, c.x + c.halfWidth + 20, c.z + 40, (cell, x, z) => {
        const side = 1 - smoothstep(c.halfWidth * 0.7, c.halfWidth + 18, Math.abs(x - c.x));
        const up = smoothstep(c.z - 1, c.z + c.depth * 0.4, z);
        const target = c.top + (fbm(x * 0.1, z * 0.1, 2) - 0.5) * 3;
        H[cell] = Math.max(H[cell], lerp(H[cell], target, up * side));
      });
    }
    this._computeNormals();
  }

  baseHeight(x, z) {
    let h = 2 + fbm(x * 0.0042 + 3.1, z * 0.0042 - 7.7, 4) * 18 - 4;
    h += (fbm(x * 0.03, z * 0.03, 2) - 0.5) * 1.8;
    const edge = Math.max(Math.abs(x), Math.abs(z));
    h += smoothstep(500, 690, edge) * (80 + fbm(x * 0.01, z * 0.01, 3) * 80);
    for (const m of MOUNTAINS) {
      const d = Math.hypot(x - m.x, z - m.z); if (d >= m.r) continue;
      const t = 1 - d / m.r; const s = t * t * (3 - 2 * t);
      h += m.h * s * (0.55 + 0.9 * fbm(x * 0.011 + m.x * 0.01, z * 0.011, 4));
    }
    for (const r of REGIONS) {
      if (r.h == null) continue;
      const d = Math.hypot(x - r.x, z - r.z);
      const t = 1 - smoothstep(r.r, r.r + r.falloff, d);
      if (t > 0) h = lerp(h, r.h + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 0.5, t);
    }
    return h;
  }

  _rasterBox(x0, z0, x1, z1, fn) {
    const i0 = clamp(Math.floor(Terrain.toGrid(x0)), 0, N - 1), i1 = clamp(Math.ceil(Terrain.toGrid(x1)), 0, N - 1);
    const j0 = clamp(Math.floor(Terrain.toGrid(z0)), 0, N - 1), j1 = clamp(Math.ceil(Terrain.toGrid(z1)), 0, N - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * N + i, i * CELL - WORLD_HALF, j * CELL - WORLD_HALF);
  }
  // Para cada célula perto da polilinha chama fn(célula, distância, valorInterpolado(3ª coluna))
  _rasterPolyline(pts, radius, fn) {
    const bestD = new Map();
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s], b = pts[s + 1];
      this._rasterBox(Math.min(a[0], b[0]) - radius, Math.min(a[1], b[1]) - radius, Math.max(a[0], b[0]) + radius, Math.max(a[1], b[1]) + radius, (cell, x, z) => {
        const r = segDist(x, z, a[0], a[1], b[0], b[1]);
        if (r.d > radius) return;
        const prev = bestD.get(cell);
        if (!prev || r.d < prev.d) bestD.set(cell, { d: r.d, v: lerp(a[2], b[2], r.t) });
      });
    }
    for (const [cell, { d, v }] of bestD) fn(cell, d, v);
  }

  _computeNormals() {
    this.N = new Float32Array(N * N * 3);
    const H = this.H;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const hl = H[j * N + Math.max(0, i - 1)], hr = H[j * N + Math.min(N - 1, i + 1)];
      const hd = H[Math.max(0, j - 1) * N + i], hu = H[Math.min(N - 1, j + 1) * N + i];
      let nx = hl - hr, ny = 2 * CELL, nz = hd - hu; const l = Math.hypot(nx, ny, nz);
      const k = (j * N + i) * 3; this.N[k] = nx / l; this.N[k + 1] = ny / l; this.N[k + 2] = nz / l;
    }
  }

  // ---------- consultas ----------
  sampleGrid(x, z) { return this._bilinear(this.H, x, z); }
  _bilinear(arr, x, z) {
    const gx = clamp(Terrain.toGrid(x), 0, N - 1.001), gz = clamp(Terrain.toGrid(z), 0, N - 1.001);
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
    const a = arr[j * N + i], b = arr[j * N + i + 1], c = arr[(j + 1) * N + i], d = arr[(j + 1) * N + i + 1];
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fz);
  }
  height(x, z) { return this._bilinear(this.H, x, z); }
  slope(x, z) { const gx = Math.round(clamp(Terrain.toGrid(x), 0, N - 1)), gz = Math.round(clamp(Terrain.toGrid(z), 0, N - 1)); return 1 - this.N[(gz * N + gx) * 3 + 1]; }
  normal(x, z) { const gx = Math.round(clamp(Terrain.toGrid(x), 0, N - 1)), gz = Math.round(clamp(Terrain.toGrid(z), 0, N - 1)); const k = (gz * N + gx) * 3; return new B.Vector3(this.N[k], this.N[k + 1], this.N[k + 2]); }
  // Altura da superfície da água no ponto (ou NaN se não há água)
  waterLevel(x, z) {
    const gx = Math.round(clamp(Terrain.toGrid(x), 0, N - 1)), gz = Math.round(clamp(Terrain.toGrid(z), 0, N - 1));
    return this.water[gz * N + gx];
  }
  roadDistance(x, z) { const gx = Math.round(clamp(Terrain.toGrid(x), 0, N - 1)), gz = Math.round(clamp(Terrain.toGrid(z), 0, N - 1)); return this.roadD[gz * N + gx]; }
  inBounds(x, z) { return Math.abs(x) < WORLD_HALF - 15 && Math.abs(z) < WORLD_HALF - 15; }

  // ---------- textura ----------
  biomeWeights(x, z) {
    const w = { forest: 0, jungle: 0, japan: 0, village: 0 };
    for (const r of REGIONS) {
      if (!(r.id in w)) continue;
      const d = Math.hypot(x - r.x, z - r.z) + (fbm(x * 0.02, z * 0.02, 2) - 0.5) * 50;
      w[r.id] = 1 - smoothstep(r.r * 0.75, r.r + 55, d);
    }
    return w;
  }

  paintColorMap(size) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d'); const img = ctx.createImageData(size, size); const px = img.data;
    const farms = FARMS.map((f) => ({ ...f, c: Math.cos(-f.rot), s: Math.sin(-f.rot) }));
    // grade grossa com os termos de ruído caros (1 amostra a cada 2 texels)
    const CS = size / 2, coarse = new Float32Array(CS * CS * 7);
    for (let cy = 0; cy < CS; cy++) for (let cx = 0; cx < CS; cx++) {
      const z = WORLD_HALF - (cy + 0.5) / CS * WORLD_HALF * 2, x = (cx + 0.5) / CS * WORLD_HALF * 2 - WORLD_HALF;
      const w = this.biomeWeights(x, z); const k = (cy * CS + cx) * 7;
      coarse[k] = fbm(x * 0.05, z * 0.05, 3); coarse[k + 1] = fbm(x * 0.012, z * 0.012, 2);
      coarse[k + 2] = w.forest; coarse[k + 3] = w.jungle; coarse[k + 4] = w.japan; coarse[k + 5] = w.village;
    }
    for (let py = 0; py < size; py++) {
      const z = WORLD_HALF - (py + 0.5) / size * WORLD_HALF * 2;
      for (let pxx = 0; pxx < size; pxx++) {
        const x = (pxx + 0.5) / size * WORLD_HALF * 2 - WORLD_HALF;
        const h = this.height(x, z), sl = this.slope(x, z);
        const ck = ((py >> 1) * CS + (pxx >> 1)) * 7;
        const n1 = coarse[ck], n2 = valueNoise(x * 0.3, z * 0.3), n3 = coarse[ck + 1];
        const w = { forest: coarse[ck + 2], jungle: coarse[ck + 3], japan: coarse[ck + 4], village: coarse[ck + 5] };
        // prado
        let r = lerp(78, 128, n1) + (n3 - 0.5) * 30, g = lerp(122, 168, n1) + (n3 - 0.5) * 20, b = lerp(46, 70, n1);
        if (n2 > 0.78) { r += 18; g += 10; b -= 6; } // flores secas / variações
        // floresta
        if (w.forest > 0) { const fr = lerp(42, 74, n1), fg = lerp(64, 98, n1), fb = lerp(28, 40, n1); const moss = n2 > 0.6 ? 1 : 0; r = lerp(r, fr + moss * 8, w.forest); g = lerp(g, fg + moss * 14, w.forest); b = lerp(b, fb, w.forest); if (n1 < 0.35) { r = lerp(r, 82, w.forest * 0.6); g = lerp(g, 68, w.forest * 0.6); b = lerp(b, 44, w.forest * 0.6); } }
        if (w.jungle > 0) { r = lerp(r, lerp(40, 70, n1), w.jungle); g = lerp(g, lerp(110, 150, n1), w.jungle); b = lerp(b, lerp(36, 52, n1), w.jungle); }
        if (w.japan > 0) { r = lerp(r, lerp(100, 132, n1), w.japan); g = lerp(g, lerp(140, 166, n1), w.japan); b = lerp(b, lerp(72, 92, n1), w.japan); }
        // rocha e neve
        const rockT = clamp(smoothstep(0.28, 0.5, sl) + smoothstep(38, 60, h) * 0.8, 0, 1);
        if (rockT > 0) { const rr = lerp(104, 140, n2) - n1 * 10; r = lerp(r, rr, rockT); g = lerp(g, rr - 4, rockT); b = lerp(b, rr - 10, rockT); }
        const snowT = smoothstep(95, 120, h + n1 * 15) * (1 - smoothstep(0.55, 0.75, sl));
        if (snowT > 0) { r = lerp(r, 236, snowT); g = lerp(g, 240, snowT); b = lerp(b, 246, snowT); }
        // margens e leito de rios
        const rd = this.riverDistSample(x, z); const wl = this.waterLevel(x, z);
        if (rd < 5) { const t = 1 - smoothstep(1, 5, rd); r = lerp(r, 150 + n2 * 20, t); g = lerp(g, 136 + n2 * 16, t); b = lerp(b, 96, t); }
        if (!isNaN(wl) && h < wl - 0.3) { r = 92 + n2 * 20; g = 96 + n2 * 14; b = 70; }
        // estradas
        const road = this.roadDistSample(x, z);
        if (road < 4) { const t = 1 - smoothstep(1.4, 3.6, road + (n2 - 0.5) * 1.4); const cr = lerp(126, 152, n2), cg = lerp(104, 126, n2), cb = lerp(72, 90, n2); r = lerp(r, cr, t); g = lerp(g, cg, t); b = lerp(b, cb, t); }
        // praça e ruas de pedra das cidades
        if (w.village > 0.6 && Math.hypot(x, z) < 20) { const cob = (Math.sin(x * 2.2) * Math.sin(z * 2.2) > 0 ? 8 : -8) + n2 * 14; r = 132 + cob; g = 128 + cob; b = 118 + cob; }
        // campos de cultivo
        for (const f of farms) {
          const lx = (x - f.x) * f.c - (z - f.z) * f.s, lz = (x - f.x) * f.s + (z - f.z) * f.c;
          if (Math.abs(lx) < f.w / 2 && Math.abs(lz) < f.d / 2) { const row = Math.sin(lz * 2.4) > 0; r = row ? 104 : 82; g = row ? 78 : 60; b = row ? 50 : 38; r += n2 * 12; g += n2 * 8; }
        }
        const k = (py * size + pxx) * 4; px[k] = clamp(r, 0, 255); px[k + 1] = clamp(g, 0, 255); px[k + 2] = clamp(b, 0, 255); px[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    this.mapCanvas = canvas;
    return canvas;
  }
  riverDistSample(x, z) { const gx = Math.round(clamp(Terrain.toGrid(x), 0, N - 1)), gz = Math.round(clamp(Terrain.toGrid(z), 0, N - 1)); return this.riverD[gz * N + gx]; }
  roadDistSample(x, z) { return this._bilinear(this.roadD, x, z); }

  // Textura de detalhe (formato DetailMap do Babylon: R=albedo, G=normal Y, B=rugosidade, A=normal X)
  static makeDetailTexture(scene) {
    const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const ctx = c.getContext('2d');
    const img = ctx.createImageData(S, S); const d = img.data;
    const hgt = (x, y) => { const u = x / S * 16, v = y / S * 16; return fbm(u, v, 3) * 0.7 + valueNoise(u * 4, v * 4) * 0.3; };
    // ruído periódico: amostra com wrap
    const hw = (x, y) => hgt(((x % S) + S) % S, ((y % S) + S) % S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const h = hw(x, y); const nx = (hw(x - 1, y) - hw(x + 1, y)) * 3, ny = (hw(x, y - 1) - hw(x, y + 1)) * 3;
      const k = (y * S + x) * 4;
      d[k] = clamp(128 + (h - 0.5) * 120, 0, 255);
      d[k + 1] = clamp(128 + ny * 127, 0, 255);
      d[k + 2] = 200;
      d[k + 3] = clamp(128 + nx * 127, 0, 255);
    }
    ctx.putImageData(img, 0, 0);
    const t = new B.DynamicTexture('terrainDetail', c, scene, true); t.update(false);
    t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.uScale = t.vScale = 1400 / 3.5; t.anisotropicFilteringLevel = 4;
    return t;
  }

  // ---------- malhas ----------
  buildMeshes() {
    const scene = this.scene; const size = this.quality.terrainTex;
    const canvas = this.paintColorMap(size);
    const tex = new B.DynamicTexture('terrainColor', canvas, scene, true);
    tex.update(true); tex.wrapU = tex.wrapV = B.Texture.CLAMP_ADDRESSMODE; tex.anisotropicFilteringLevel = 4;
    const mat = new B.StandardMaterial('terrainMat', scene);
    mat.diffuseTexture = tex; mat.specularColor = new B.Color3(0.03, 0.03, 0.03);
    try {
      mat.detailMap.texture = Terrain.makeDetailTexture(scene);
      mat.detailMap.isEnabled = true; mat.detailMap.diffuseBlendLevel = 0.55; mat.detailMap.bumpLevel = 0.8;
    } catch (e) { console.warn('DetailMap indisponível', e); }
    this.material = mat;

    const CH = 56; // células por bloco (140 m)
    const chunksPerSide = Math.ceil((N - 1) / CH);
    // LOD do terreno: alta (2,5 m) perto, média (5 m) e baixa (10 m) ao longe
    const k = Math.max(0.7, this.quality.vegRange);
    for (let cj = 0; cj < chunksPerSide; cj++) for (let ci = 0; ci < chunksPerSide; ci++) {
      const hi = this._chunkMesh(ci * CH, cj * CH, CH, 1, `t_${ci}_${cj}`);
      const mid = this._chunkMesh(ci * CH, cj * CH, CH, 2, `tm_${ci}_${cj}`);
      const lo = this._chunkMesh(ci * CH, cj * CH, CH, 4, `tl_${ci}_${cj}`);
      hi.material = mat; mid.material = mat; lo.material = mat; mid.position.y = -0.08; lo.position.y = -0.3;
      hi.addLODLevel(120 * k, mid); hi.addLODLevel(250 * k, lo);
      hi.receiveShadows = true; mid.receiveShadows = true; lo.receiveShadows = false;
      [hi, mid, lo].forEach((m) => { m.isPickable = false; m.freezeWorldMatrix(); m.doNotSyncBoundingInfo = true; });
      this.chunks.push(hi);
    }
  }

  _chunkMesh(i0, j0, cells, step, name) {
    const n = Math.floor(cells / step) + 1;
    const pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2);
    let v = 0;
    for (let r = 0; r < n; r++) {
      const j = Math.min(N - 1, j0 + (n - 1 - r) * step); // linhas de norte para sul (mesma ordem do CreateGround)
      for (let c = 0; c < n; c++) {
        const i = Math.min(N - 1, i0 + c * step);
        const x = i * CELL - WORLD_HALF, z = j * CELL - WORLD_HALF;
        pos[v * 3] = x; pos[v * 3 + 1] = this.H[j * N + i]; pos[v * 3 + 2] = z;
        const k = (j * N + i) * 3; nor[v * 3] = this.N[k]; nor[v * 3 + 1] = this.N[k + 1]; nor[v * 3 + 2] = this.N[k + 2];
        uv[v * 2] = (x + WORLD_HALF) / (WORLD_HALF * 2); uv[v * 2 + 1] = (z + WORLD_HALF) / (WORLD_HALF * 2);
        v++;
      }
    }
    const ind = [];
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
      ind.push(c + 1 + (r + 1) * n, c + 1 + r * n, c + r * n, c + (r + 1) * n, c + 1 + (r + 1) * n, c + r * n);
    }
    const vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.indices = ind;
    const m = new B.Mesh(name, this.scene); vd.applyToMesh(m, false);
    return m;
  }
}
export const TERRAIN_GRID_N = N;
