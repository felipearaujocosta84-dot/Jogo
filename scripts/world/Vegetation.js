import * as B from '../core/babylon.js';
import { rng, smoothstep, fbm } from '../core/MathUtil.js';
import { MODELS } from './ModelCatalog.js';
import { WORLD_HALF } from './WorldLayout.js';
import { WindPlugin } from './Wind.js';
import { createProceduralPlants } from './ProceduralPlants.js';

// ------------------------------------------------------------------------------------------------
// Vegetação densa e PERMANENTE do mundo aberto.
// - Células de 128 m. Camada "grande" (árvores, rochas, troncos) existe até o horizonte (distância de visão);
//   camada "pequena" (grama, flores, samambaias, cogumelos) é criada só perto do jogador.
// - Cada instância escolhe seu nível de detalhe (LOD0..LOD3) com HISTERESE (não fica alternando).
// - Árvores nunca são escondidas dentro da distância de visão: ao longe usam LOD3 (~50 triângulos).
// - Plantas pequenas DIMINUEM gradualmente no limite do alcance (sem estalos).
// - Limites (bounding boxes) recalculados a cada atualização: o frustum culling não esconde nada indevidamente.
// - Clareiras, bosques fechados, manchas de flores e vegetação de margem nascem de mapas de ruído.
// ------------------------------------------------------------------------------------------------
const CELL = 128;
// densidade por m² nos biomas [floresta, prado, selva, montanha, japonês]; bank = extra nas margens de rios/lagos
const RULES = {
  elderTree: { d: [0.0085, 0.0003, 0.0006, 0.00012, 0.0002], s: [1.4, 2.8], big: true, tree: true, cluster: 'wood', tint: 0.12, wind: 0.008 },
  youngTree: { d: [0.009, 0.0007, 0.0007, 0.0004, 0.0005], s: [1.5, 3.2], big: true, tree: true, cluster: 'wood', tint: 0.12, wind: 0.012, bank: 0.001 },
  boulder: { d: [0.0006, 0.00018, 0.0003, 0.0016, 0.0001], s: [0.8, 2.4], big: true, mountainScale: [3, 8], tint: 0.08 },
  log: { d: [0.0007, 0.00004, 0.0003, 0, 0], s: [1.0, 1.7], big: true, tint: 0.08 },
  stump: { d: [0.0006, 0.0001, 0.0002, 0.00005, 0], s: [0.9, 1.5], big: true, tint: 0.08 },
  jgTrees: { d: [0, 0, 0.0005, 0, 0], s: [0.8, 1.25], big: true, tree: true, wind: 0.0015 },
  jgPlants: { d: [0, 0, 0.0004, 0, 0], s: [0.8, 1.2], big: true, wind: 0.01 },
  sakura: { d: [0, 0, 0, 0, 0.00004], s: [0.7, 1.0], big: true, tree: true, wind: 0.001 },
  shrub: { d: [0.008, 0.0012, 0.007, 0.0004, 0.001], s: [0.9, 2.0], bank: 0.006, tint: 0.14, wind: 0.05 },
  fern: { d: [0.013, 0.0004, 0.016, 0.0001, 0.0006], s: [0.8, 1.7], jungleScale: 1.9, bank: 0.012, tint: 0.12, wind: 0.12 },
  grass: { d: [0.002, 0.0015, 0.002, 0.0004, 0.0015], s: [0.8, 1.5], tint: 0.1, wind: 0.3 },
  stones: { d: [0.0009, 0.0004, 0.0005, 0.0016, 0.0003], s: [0.8, 1.9], tint: 0.06 },
  steppingStone: { d: [0.0002, 0.0001, 0, 0.0002, 0.0002], s: [0.9, 1.6], bank: 0.002 },
  toadstools: { d: [0.0022, 0.00008, 0.0008, 0, 0], s: [0.8, 1.7], cluster: 'patch' },
  amethyst: { d: [0.0005, 0, 0.0001, 0, 0], s: [0.9, 1.6], cluster: 'patch' },
  grassTuft: { d: [0.03, 0.06, 0.035, 0.008, 0.04], s: [0.8, 1.5], proc: true, bank: 0.05, tint: 0.18, wind: 0.6, lodDist: [55], fade: true },
  grassTuftDry: { d: [0.004, 0.012, 0, 0.012, 0.004], s: [0.8, 1.4], proc: true, tint: 0.12, wind: 0.6, lodDist: [50], fade: true },
  flowerRed: { d: [0.0005, 0.004, 0.0008, 0.0006, 0.002], s: [0.8, 1.3], proc: true, cluster: 'flowers', wind: 0.6, lodDist: [45], fade: true },
  flowerYellow: { d: [0.0006, 0.005, 0.0004, 0.0008, 0.002], s: [0.8, 1.3], proc: true, cluster: 'flowers2', wind: 0.6, lodDist: [45], fade: true },
  flowerPurple: { d: [0.0012, 0.003, 0.001, 0.0004, 0.003], s: [0.8, 1.3], proc: true, cluster: 'flowers3', wind: 0.6, lodDist: [45], fade: true },
  flowerWhite: { d: [0.0008, 0.003, 0.0005, 0.0008, 0.002], s: [0.8, 1.3], proc: true, cluster: 'flowers', wind: 0.6, lodDist: [45], fade: true },
  reeds: { d: [0, 0, 0, 0, 0], s: [0.8, 1.3], proc: true, bankOnly: 0.06, wind: 0.15, lodDist: [70], fade: true }
};
const CLUSTER_SEED = { wood: 11, patch: 37, flowers: 53, flowers2: 71, flowers3: 97 };
const SMALL_RANGE = 170; // a camada pequena só existe nas células próximas

export class Vegetation {
  constructor(game) {
    this.game = game; this.scene = game.scene; this.lib = game.models; this.terrain = game.terrain; this.collision = game.collision;
    this.q = game.quality; this.cells = new Map(); this.models = new Map(); this.exclusions = [];
    this.lastPos = null; this.timer = 0; this.ready = false;
    this.viewDist = Math.max(360, this.q.viewDist * 0.95);
  }
  addExclusion(x, z, r) { this.exclusions.push({ x, z, r }); }

  async preload() {
    const proc = createProceduralPlants(this.scene); this.procMaterial = proc.material;
    WindPlugin.apply(proc.material, 0.6);
    await Promise.all(Object.keys(RULES).map(async (k) => {
      const rule = RULES[k];
      if (rule.proc) { this.models.set(k, { def: { lodDist: rule.lodDist, collider: 'none' }, levels: [proc[k]] }); return; }
      const def = MODELS[k];
      const base = await this.lib.load(def.file);
      const lods = def.lods ? await Promise.all(def.lods.map((u) => this.lib.load(u))) : [];
      const levels = [base, ...lods];
      if (rule.wind) for (const lvl of levels) for (const p of lvl.parts) WindPlugin.apply(p.material, rule.wind);
      this.models.set(k, { def, levels });
    }));
    this.ready = true;
  }

  biomeAt(x, z) {
    const w = this.terrain.biomeWeights(x, z);
    const h = this.terrain.height(x, z), sl = this.terrain.slope(x, z);
    const mountain = smoothstep(30, 55, h) + smoothstep(0.3, 0.5, sl) * 0.5;
    const meadow = Math.max(0, 1 - w.forest - w.jungle - w.japan - mountain);
    return [w.forest, meadow, w.jungle, Math.min(1, mountain), w.japan];
  }
  // fator de agrupamento: clareiras e bosques (madeira), manchas de flores e cogumelos
  clusterAt(kind, x, z) {
    const n = fbm(x * 0.011 + CLUSTER_SEED[kind], z * 0.011 - CLUSTER_SEED[kind], 3);
    if (kind === 'wood') return 0.15 + smoothstep(0.3, 0.55, n) * 1.45; // clareiras onde n é baixo
    return smoothstep(0.52, 0.7, n) * 3.2;
  }
  _excluded(x, z, r) {
    if (!this.terrain.inBounds(x, z)) return true;
    for (const e of this.exclusions) if (Math.hypot(x - e.x, z - e.z) < e.r + r) return true;
    return false;
  }

  _populate(cell, layerBig) {
    const { ci, cj, key } = cell;
    const R = rng(((ci * 7919 + cj * 104729) ^ (layerBig ? 0x5eed : 0xbeef)) >>> 0);
    const area = CELL * CELL; const dens = this.q.vegDensity; const t = this.terrain;
    const groups = [];
    for (const [k, rule] of Object.entries(RULES)) {
      if (!!rule.big !== layerBig) continue;
      const md = this.models.get(k); if (!md) continue;
      const maxD = Math.max(...rule.d, rule.bank || 0, rule.bankOnly || 0) * (rule.cluster ? (rule.cluster === 'wood' ? 1.6 : 3.2) : 1);
      const tries = Math.round(area * maxD * (rule.tree ? Math.max(0.75, dens) : dens));
      const list = [];
      for (let n = 0; n < tries; n++) {
        const x = ci * CELL + R() * CELL, z = cj * CELL + R() * CELL;
        const wl = t.waterLevel(x, z); if (!isNaN(wl)) continue;
        const riverD = t.riverDistSample(x, z);
        const bankBand = riverD > 0.8 && riverD < 9 ? 1 - smoothstep(4, 9, riverD) : 0;
        let p;
        if (rule.bankOnly) p = bankBand * rule.bankOnly * (riverD < 4.5 ? 1 : 0.3);
        else {
          const bw = this.biomeAt(x, z); p = 0; for (let b = 0; b < 5; b++) p += bw[b] * rule.d[b];
          if (rule.bank) p += bankBand * rule.bank;
          if (rule.cluster) p *= this.clusterAt(rule.cluster, x, z);
          if (rule.tree && riverD < 3.5) p = 0;
        }
        if (R() * maxD > p) continue;
        const rd = t.roadDistance(x, z); if (rd < (rule.tree ? 5.5 : rule.big ? 3.5 : 2.4)) continue;
        const sl = t.slope(x, z); if (rule.tree && sl > 0.48) continue; if (sl > 0.7) continue;
        const h = t.height(x, z); if (h > 110) continue;
        if (this._excluded(x, z, rule.tree ? 4 : rule.big ? 2 : 0.5)) continue;
        // não atravessar construções nem nascer dentro de outros troncos
        if (rule.big && this.collision.blocked(x, z, rule.tree ? 1.2 : 0.6)) continue;
        let s = rule.s[0] + R() * (rule.s[1] - rule.s[0]);
        if (rule.jungleScale && this.biomeAt(x, z)[2] > 0.5) s *= rule.jungleScale;
        if (rule.mountainScale && this.biomeAt(x, z)[3] > 0.6) s = rule.mountainScale[0] + R() * (rule.mountainScale[1] - rule.mountainScale[0]);
        const sc = s * (md.def.scale || 1);
        // afunda a base em terreno inclinado para não "flutuar"
        const y = h - (0.08 + sl * 1.6) * Math.min(s, 3) * (rule.big ? 1 : 0.3);
        const inst = { x, y, z, r: R() * Math.PI * 2, s: sc, tx: rule.tree ? 0 : (R() - 0.5) * 0.12, tz: rule.tree ? 0 : (R() - 0.5) * 0.12, lvl: -1 };
        if (rule.tint) { const v = 1 + (R() - 0.5) * 2 * rule.tint; const hue = (R() - 0.5) * rule.tint; inst.c = [v * (1 + hue), v, v * (1 - hue)]; }
        list.push(inst);
        if (md.def.collider === 'circle') this.collision.addCircle({ x, z, r: (md.def.radius || 0.5) * s, top: h + 3 * s, bottom: h - 2, low: !!md.def.low }, 'veg_' + key);
        else if (md.def.collider === 'box' && rule.big) this.collision.addCircle({ x, z, r: 0.4 * s, top: h + 0.6 * s, bottom: h - 2, low: true }, 'veg_' + key);
      }
      if (!list.length) continue;
      groups.push({ key: k, def: md.def, rule, list });
    }
    return groups;
  }

  _buildCell(ci, cj) {
    const key = `${ci},${cj}`;
    const cell = { key, ci, cj, cx: (ci + 0.5) * CELL, cz: (cj + 0.5) * CELL, big: null, small: null };
    cell.big = this._populate(cell, true);
    this.cells.set(key, cell);
    return cell;
  }
  _disposeCell(cell) { this.collision.removeTag('veg_' + cell.key); this.cells.delete(cell.key); }

  // Lote global por espécie e nível de detalhe: UMA malha (e uma geometria) para todas as cópias do mundo.
  // Evita clones que compartilham geometria (estado de vértices da GPU), e reduz muito as chamadas de desenho.
  _batch(key, li) {
    this.batches ||= new Map();
    const id = key + '#' + li; let b = this.batches.get(id);
    if (!b) {
      const lvl = this.models.get(key).levels[li];
      b = this.lib.createGroup(lvl, [B.Matrix.Identity()], { name: `veg_${key}_${li}`, dynamicBounds: true });
      b.meshes.forEach((m) => { m.thinInstanceCount = 0; m.setEnabled(false); });
      this.batches.set(id, b);
    }
    return b;
  }

  // Escolhe o nível de detalhe de cada instância (com histerese) e acumula as matrizes nos lotes globais
  _collect(groups, px, pz, acc) {
    const range = this.q.vegRange; const view = this.viewDist;
    const tmpM = new B.Matrix(); const q = new B.Quaternion(); const sv = new B.Vector3(); const tv = new B.Vector3();
    for (const g of groups) {
      const nL = this.models.get(g.key).levels.length;
      const ld = g.def.lodDist || g.rule.lodDist || [view];
      // limite de cada nível; árvores e rochas grandes: último nível vai até o horizonte
      const lim = []; for (let i = 0; i < nL; i++) lim.push(i === nL - 1 && g.rule.big ? Math.max(view, ld[i] || 0) : (ld[i] ?? view) * (i === 0 ? 1 : range));
      const maxLim = lim[nL - 1];
      for (const it of g.list) {
        const d = Math.hypot(it.x - px, it.z - pz);
        // histerese de 3 m: não fica alternando de nível na fronteira
        let lvl = -1; for (let i = 0; i < nL; i++) { const m = it.lvl === i ? 3 : it.lvl > i ? -3 : 0; if (d < lim[i] + m) { lvl = i; break; } }
        it.lvl = lvl; if (lvl < 0) continue;
        let s = it.s;
        // plantas pequenas diminuem gradualmente no limite do alcance (sem estalos)
        if (g.rule.fade || !g.rule.big) { const f0 = maxLim * 0.7; if (d > f0) s *= Math.max(0.05, 1 - (d - f0) / (maxLim - f0)); }
        B.Quaternion.FromEulerAnglesToRef(it.tx, it.r, it.tz, q); sv.setAll(s); tv.set(it.x, it.y, it.z);
        B.Matrix.ComposeToRef(sv, q, tv, tmpM);
        const id = g.key + '#' + lvl; let a = acc.get(id); if (!a) { a = { key: g.key, li: lvl, data: [], shadow: lvl === 0 && !!(g.rule.tree || g.rule.big) }; acc.set(id, a); }
        for (let j = 0; j < 16; j++) a.data.push(tmpM.m[j]);
      }
    }
  }
  _write(acc) {
    const shadowCasters = this.game.shadowCasters;
    for (const [id, b] of this.batches || []) if (!acc.has(id)) b.meshes.forEach((m) => { m.thinInstanceCount = 0; m.setEnabled(false); });
    for (const [id, a] of acc) {
      const b = this._batch(a.key, a.li); const buf = new Float32Array(a.data);
      b.meshes.forEach((m) => {
        m.thinInstanceSetBuffer('matrix', buf, 16, false); refreshBounds(m); m.setEnabled(true);
        if (shadowCasters) { if (a.shadow) shadowCasters.add(m); else shadowCasters.remove(m); }
      });
    }
  }

  update(dt, playerPos) {
    if (!this.ready) return;
    WindPlugin.time += dt; WindPlugin.gust = 0.8 + (this.game.weather?.cur.rain || 0) * 1.4 + Math.sin(WindPlugin.time * 0.21) * 0.25;
    this.timer -= dt;
    const moved = !this.lastPos || Math.hypot(playerPos.x - this.lastPos.x, playerPos.z - this.lastPos.z) > 4;
    if (this.timer > 0 && !moved) return;
    this.timer = 0.5;
    const px = playerPos.x, pz = playerPos.z;
    const maxR = this.viewDist + CELL * 0.75;
    const ci0 = Math.floor((px - maxR) / CELL), ci1 = Math.floor((px + maxR) / CELL), cj0 = Math.floor((pz - maxR) / CELL), cj1 = Math.floor((pz + maxR) / CELL);
    const want = [];
    for (let ci = ci0; ci <= ci1; ci++) for (let cj = cj0; cj <= cj1; cj++) {
      const cx = (ci + 0.5) * CELL, cz = (cj + 0.5) * CELL;
      if (Math.abs(cx) > WORLD_HALF + CELL || Math.abs(cz) > WORLD_HALF + CELL) continue;
      const d = Math.hypot(cx - px, cz - pz); if (d > maxR) continue;
      if (!this.cells.has(`${ci},${cj}`)) want.push({ ci, cj, d });
    }
    want.sort((a, b) => a.d - b.d);
    const budget = this.lastPos ? 3 : 999; let built = 0;
    for (const w of want) { if (built >= budget) break; this._buildCell(w.ci, w.cj); built++; }
    let smallBuilt = 0; const acc = new Map();
    for (const cell of [...this.cells.values()]) {
      const d = Math.hypot(cell.cx - px, cell.cz - pz);
      if (d > maxR + CELL * 1.5) { this._disposeCell(cell); continue; } // histerese ampla: nada some perto da borda
      // camada pequena: criada perto, descartada só bem depois de sair do alcance
      if (!cell.small && d < SMALL_RANGE && smallBuilt < (this.lastPos ? 2 : 999)) { cell.small = this._populate(cell, false); smallBuilt++; }
      else if (cell.small && d > SMALL_RANGE + 90) cell.small = null;
      this._collect(cell.big, px, pz, acc);
      if (cell.small) this._collect(cell.small, px, pz, acc);
    }
    this._write(acc);
    this.lastPos = { x: px, z: pz };
    if (want.length > built) this.timer = 0.05; // continua carregando no próximo quadro
  }
  stats() { let inst = 0; for (const c of this.cells.values()) for (const g of [...(c.big || []), ...(c.small || [])]) inst += g.list.length; return { cells: this.cells.size, instances: inst, batches: this.batches?.size || 0 }; }
}

// Recalcula os limites locais E de mundo do grupo de instâncias (corrige o frustum culling)
export function refreshBounds(m) {
  m.thinInstanceRefreshBoundingInfo(false);
  m.getBoundingInfo().update(m.getWorldMatrix());
}
