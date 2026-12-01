import * as B from '../core/babylon.js';
import { rng, smoothstep } from '../core/MathUtil.js';
import { MODELS } from './ModelCatalog.js';
import { placementMatrix } from '../core/ModelLibrary.js';
import { WORLD_HALF } from './WorldLayout.js';

// Vegetação do mundo aberto distribuída proceduralmente por células de 96 m.
// - Células são criadas/destruídas conforme a distância (carregamento progressivo).
// - Cada instância escolhe seu LOD (0, 1, 2 ou oculta) pela distância ao jogador.
// - Todas as cópias de um mesmo modelo/LOD numa célula = 1 draw call (thin instances).
const CELL = 128;
// densidade por m² para cada bioma: [floresta, prado, selva, montanha, japonês]
const RULES = {
  elderTree: { d: [0.0095, 0.00012, 0.0004, 0.00005, 0.0001], s: [1.4, 2.6], tree: true },
  youngTree: { d: [0.0095, 0.0004, 0.0005, 0.00015, 0.0003], s: [1.6, 3.0], tree: true },
  shrub: { d: [0.007, 0.0007, 0.005, 0.0002, 0.0006], s: [0.9, 1.9] },
  fern: { d: [0.011, 0.0002, 0.014, 0, 0.0004], s: [0.8, 1.6], jungleScale: 1.9 },
  grass: { d: [0.006, 0.0045, 0.004, 0.0006, 0.003], s: [0.8, 1.5] },
  stones: { d: [0.0008, 0.0003, 0.0004, 0.0012, 0.0002], s: [0.8, 1.8] },
  boulder: { d: [0.0004, 0.00012, 0.0002, 0.0012, 0.0001], s: [0.8, 2.2], mountainScale: [3, 7] },
  log: { d: [0.0004, 0.00003, 0.0002, 0, 0], s: [1.0, 1.6] },
  stump: { d: [0.0004, 0.00006, 0.0001, 0, 0], s: [0.9, 1.4] },
  toadstools: { d: [0.0016, 0.00005, 0.0006, 0, 0], s: [0.8, 1.6] },
  amethyst: { d: [0.0004, 0, 0.0001, 0, 0], s: [0.9, 1.5] },
  jgTrees: { d: [0, 0, 0.00022, 0, 0], s: [0.85, 1.2], shuriken: true, tree: true },
  jgPlants: { d: [0, 0, 0.0002, 0, 0], s: [0.8, 1.2], shuriken: true }
};

export class Vegetation {
  constructor(game) {
    this.game = game; this.scene = game.scene; this.lib = game.models; this.terrain = game.terrain; this.collision = game.collision;
    this.q = game.quality; this.cells = new Map(); this.models = new Map(); this.exclusions = [];
    this.lastPos = null; this.timer = 0; this.ready = false; this.pending = new Set();
  }
  addExclusion(x, z, r) { this.exclusions.push({ x, z, r }); }

  async preload() {
    const keys = Object.keys(RULES);
    await Promise.all(keys.map(async (k) => {
      const def = MODELS[k];
      const base = await this.lib.load(def.file);
      const lods = def.lods ? await Promise.all(def.lods.map((u) => this.lib.load(u))) : [];
      this.models.set(k, { def, levels: [base, ...lods] });
    }));
    this.ready = true;
  }

  biomeAt(x, z) {
    const w = this.terrain.biomeWeights(x, z);
    const h = this.terrain.height(x, z), sl = this.terrain.slope(x, z);
    const mountain = smoothstep(30, 55, h) + smoothstep(0.3, 0.5, sl) * 0.5;
    const forest = w.forest, jungle = w.jungle, japan = w.japan;
    const meadow = Math.max(0, 1 - forest - jungle - japan - mountain);
    return [forest, meadow, jungle, Math.min(1, mountain), japan];
  }
  _excluded(x, z, r) {
    if (!this.terrain.inBounds(x, z)) return true;
    for (const e of this.exclusions) if (Math.hypot(x - e.x, z - e.z) < e.r + r) return true;
    return false;
  }

  _buildCell(ci, cj) {
    const key = `${ci},${cj}`; const R = rng((ci * 7919 + cj * 104729) >>> 0 ^ 0x5eed);
    const cell = { key, ci, cj, cx: (ci + 0.5) * CELL, cz: (cj + 0.5) * CELL, groups: [], inst: [] };
    const area = CELL * CELL; const dens = this.q.vegDensity;
    for (const [k, rule] of Object.entries(RULES)) {
      const md = this.models.get(k); if (!md) continue;
      const maxD = Math.max(...rule.d);
      const tries = Math.round(area * maxD * dens);
      const list = [];
      for (let t = 0; t < tries; t++) {
        const x = ci * CELL + R() * CELL, z = cj * CELL + R() * CELL;
        const bw = this.biomeAt(x, z);
        let p = 0; for (let b = 0; b < 5; b++) p += bw[b] * rule.d[b];
        if (R() * maxD > p) continue;
        const wl = this.terrain.waterLevel(x, z); const h = this.terrain.height(x, z);
        if (!isNaN(wl) || this.terrain.riverDistSample(x, z) < (rule.tree ? 4 : 1.5)) continue;
        const rd = this.terrain.roadDistance(x, z); if (rd < (rule.tree ? 5.5 : 2.6)) continue;
        if (rule.tree && this.terrain.slope(x, z) > 0.45) continue;
        if (h > 105) continue;
        if (this._excluded(x, z, rule.tree ? 4 : 1)) continue;
        let s = rule.s[0] + R() * (rule.s[1] - rule.s[0]);
        if (rule.jungleScale && bw[2] > 0.5) s *= rule.jungleScale;
        if (rule.mountainScale && bw[3] > 0.6) s = rule.mountainScale[0] + R() * (rule.mountainScale[1] - rule.mountainScale[0]);
        const sc = s * (md.def.scale || 1);
        const tilt = rule.tree ? null : { x: (R() - 0.5) * 0.12, z: (R() - 0.5) * 0.12 };
        const mat = placementMatrix(x, h - 0.08 * s, z, R() * Math.PI * 2, sc, tilt);
        list.push({ x, z, mat });
        if (md.def.collider === 'circle') this.collision.addCircle({ x, z, r: (md.def.radius || 0.5) * s, top: h + 3 * s, bottom: h - 2, low: !!md.def.low }, 'veg_' + key);
        else if (md.def.collider === 'box') this.collision.addCircle({ x, z, r: 0.4 * s, top: h + 0.6 * s, bottom: h - 2, low: true }, 'veg_' + key);
      }
      if (!list.length) continue;
      const levels = md.levels;
      const meshesPerLevel = levels.map((lvl, li) => {
        const g = this.lib.createGroup(lvl, [list[0].mat], { name: `veg_${k}_${key}_${li}` });
        g.meshes.forEach((m) => { m.thinInstanceCount = 0; m.setEnabled(false); });
        return g;
      });
      cell.groups.push({ key: k, def: md.def, rule, list, levels: meshesPerLevel, counts: levels.map(() => -1) });
    }
    this.cells.set(key, cell);
    return cell;
  }

  _disposeCell(cell) {
    for (const g of cell.groups) g.levels.forEach((l) => l.dispose());
    this.collision.removeTag('veg_' + cell.key);
    this.cells.delete(cell.key);
  }

  // Redistribui as instâncias entre os níveis de LOD conforme a distância
  _updateLods(cell, px, pz) {
    const range = this.q.vegRange; const shadowCasters = this.game.shadowCasters;
    for (const g of cell.groups) {
      const ld = g.def.lodDist || [9999, 9999, 400];
      const nL = g.levels.length;
      const buckets = g.levels.map(() => []);
      for (const it of g.list) {
        const d = Math.hypot(it.x - px, it.z - pz);
        let lvl = -1;
        if (nL === 1) lvl = d < ld[ld.length - 1] * range ? 0 : -1;
        else for (let i = 0; i < nL; i++) { if (d < ld[i] * (i === 0 ? 1 : range)) { lvl = i; break; } }
        if (lvl >= 0) buckets[lvl].push(it.mat);
      }
      buckets.forEach((b, li) => {
        const grp = g.levels[li];
        if (b.length === 0) { if (g.counts[li] !== 0) { grp.meshes.forEach((m) => { m.thinInstanceCount = 0; m.setEnabled(false); }); g.counts[li] = 0; } return; }
        const buf = new Float32Array(b.length * 16); b.forEach((m, i) => m.copyToArray(buf, i * 16));
        grp.meshes.forEach((m) => {
          m.thinInstanceSetBuffer('matrix', buf, 16, true); m.thinInstanceRefreshBoundingInfo(false); m.setEnabled(true);
          if (shadowCasters) { if (li === 0 && g.rule.tree !== undefined) shadowCasters.add(m); else shadowCasters.remove(m); }
        });
        g.counts[li] = b.length;
      });
    }
  }

  update(dt, playerPos) {
    if (!this.ready) return;
    this.timer -= dt;
    const moved = !this.lastPos || Math.hypot(playerPos.x - this.lastPos.x, playerPos.z - this.lastPos.z) > 5;
    if (this.timer > 0 && !moved) return;
    this.timer = 0.6;
    const px = playerPos.x, pz = playerPos.z;
    const maxR = 320 * this.q.vegRange + CELL;
    const ci0 = Math.floor((px - maxR) / CELL), ci1 = Math.floor((px + maxR) / CELL), cj0 = Math.floor((pz - maxR) / CELL), cj1 = Math.floor((pz + maxR) / CELL);
    let built = 0;
    // cria no máximo 2 células por atualização para não travar quadros
    const want = [];
    for (let ci = ci0; ci <= ci1; ci++) for (let cj = cj0; cj <= cj1; cj++) {
      const cx = (ci + 0.5) * CELL, cz = (cj + 0.5) * CELL;
      if (Math.abs(cx) > WORLD_HALF + CELL || Math.abs(cz) > WORLD_HALF + CELL) continue;
      const d = Math.hypot(cx - px, cz - pz); if (d > maxR) continue;
      if (!this.cells.has(`${ci},${cj}`)) want.push({ ci, cj, d });
    }
    want.sort((a, b) => a.d - b.d);
    for (const w of want) { if (built >= (this.lastPos ? 2 : 999)) break; this._buildCell(w.ci, w.cj); built++; }
    for (const cell of [...this.cells.values()]) {
      const d = Math.hypot(cell.cx - px, cell.cz - pz);
      if (d > maxR + CELL) { this._disposeCell(cell); continue; }
      this._updateLods(cell, px, pz);
    }
    this.lastPos = { x: px, z: pz };
    if (want.length > built) this.timer = 0.05; // continua carregando no próximo quadro
  }
  stats() { let inst = 0; for (const c of this.cells.values()) for (const g of c.groups) inst += g.list.length; return { cells: this.cells.size, instances: inst }; }
}
