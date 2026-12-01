import { MODELS } from './ModelCatalog.js';
import { placementMatrix } from '../core/ModelLibrary.js';
import { NavGrid } from './NavGrid.js';
import { regionById } from './WorldLayout.js';
import { bus } from '../core/EventBus.js';
import { VILLAGE } from './regions/MedievalVillage.js';
import { CASTLE } from './regions/Castle.js';
import { JAPAN } from './regions/JapaneseTown.js';
import { JUNGLE } from './regions/JungleTemple.js';
import { FOREST } from './regions/EnchantedForest.js';

// Ponto em frente à fachada (calculado sem carregar o modelo)
export function doorOf(p) {
  if (p.face === undefined) return { x: p.x, z: p.z };
  const d = p.doorDist ?? (p.r ?? 7) * 0.8;
  return { x: p.x + Math.sin(p.face) * d, z: p.z + Math.cos(p.face) * d };
}
export const REGION_DEFS = [VILLAGE, CASTLE, JAPAN, JUNGLE, FOREST];

// Carrega/descarrega regiões inteiras (edifícios, colisões, navegação, decoração) conforme a distância do jogador,
// sem telas de carregamento entre áreas.
export class RegionManager {
  constructor(game) {
    this.game = game; this.loaded = new Map(); this.loading = new Map(); this.buildings = new Map();
    this.timer = 0;
  }
  // pontos de interesse e casas são estáticos: disponíveis mesmo com a região descarregada (simulação dos NPCs)
  static staticPois() {
    const out = {};
    for (const def of REGION_DEFS) for (const p of def.placements) if (p.tag) out[p.tag] = { ...doorOf(p), region: def.id, building: p, face: p.face };
    for (const def of REGION_DEFS) for (const [k, v] of Object.entries(def.pois || {})) out[k] = { x: v[0], z: v[1], region: def.id };
    return out;
  }
  footprints() { const f = []; for (const def of REGION_DEFS) { for (const p of def.placements) f.push({ x: p.x, z: p.z, r: p.r ?? 7 }); for (const c of def.clear || []) f.push(c); } return f; }

  update(dt, pos) {
    this.timer -= dt; if (this.timer > 0) return; this.timer = 1;
    for (const def of REGION_DEFS) {
      const reg = regionById[def.id]; const d = Math.hypot(pos.x - reg.x, pos.z - reg.z);
      const lr = (reg.loadRadius || 300) * Math.max(0.75, this.game.quality.vegRange);
      if (d < lr && !this.loaded.has(def.id) && !this.loading.has(def.id)) this.load(def);
      else if (d > lr + 140 && this.loaded.has(def.id)) this.unload(def.id);
    }
  }
  isLoaded(id) { return this.loaded.has(id); }

  async load(def) {
    const game = this.game; const p = (async () => {
      const keys = [...new Set(def.placements.map((p) => p.k))];
      const models = new Map(await Promise.all(keys.map(async (k) => [k, await game.models.load(MODELS[k].file)])));
      const groups = []; const buildings = [];
      for (const k of keys) {
        const meta = MODELS[k]; const model = models.get(k); const mats = [];
        for (const pl of def.placements.filter((p) => p.k === k)) {
          const sc = meta.scale * (pl.s || 1);
          const rot = pl.face !== undefined ? pl.face + Math.PI : (pl.rot || 0);
          const y = (pl.y ?? game.terrain.height(pl.x, pl.z)) + (pl.dy ?? -0.12);
          mats.push(placementMatrix(pl.x, y, pl.z, rot, sc));
          buildings.push(this._addColliders(def.id, pl, meta, model, sc, rot, y));
        }
        const g = game.models.createGroup(model, mats, { name: `${def.id}_${k}` });
        g.meshes.forEach((m) => game.shadowCasters?.add(m));
        groups.push(g);
      }
      const extra = def.decorate ? await def.decorate(game, buildings) : null;
      const reg = regionById[def.id];
      const nav = def.nav === false ? null : new NavGrid(game.terrain, game.collision, reg.x, reg.z, def.navRadius || reg.r + 25);
      const state = { def, groups, buildings, extra, nav };
      this.loaded.set(def.id, state); this.loading.delete(def.id);
      bus.emit('region:loaded', { id: def.id, state });
      return state;
    })();
    this.loading.set(def.id, p);
    try { return await p; } catch (e) { console.error('Falha ao carregar região', def.id, e); this.loading.delete(def.id); }
  }

  _addColliders(regionId, pl, meta, model, sc, rot, y) {
    const tag = 'reg_' + regionId; const col = this.game.collision; const c = Math.cos(rot), s = Math.sin(rot);
    const toWorld = (lx, lz) => [pl.x + lx * c + lz * s, pl.z - lx * s + lz * c];
    const mn = model.min, mx = model.max;
    const ccx = (mn.x + mx.x) / 2 * sc, ccz = (mn.z + mx.z) / 2 * sc;
    if (meta.collider === 'box') {
      const [wx, wz] = toWorld(ccx, ccz);
      col.addBox({ x: wx, z: wz, hx: (mx.x - mn.x) / 2 * sc * meta.shrink, hz: (mx.z - mn.z) / 2 * sc * meta.shrink, rot, top: y + mx.y * sc, bottom: y - 3, low: !!meta.low }, tag);
    } else if (meta.collider === 'circle') {
      const [wx, wz] = toWorld((meta.offsetX || 0), 0);
      col.addCircle({ x: wx, z: wz, r: meta.radius * (pl.s || 1), top: y + mx.y * sc, bottom: y - 3, low: !!meta.low }, tag);
    } else if (meta.collider === 'custom') {
      for (const [lx, lz, hx, hz] of meta.parts) { const [wx, wz] = toWorld(lx * sc, lz * sc); col.addBox({ x: wx, z: wz, hx: hx * sc, hz: hz * sc, rot, top: y + mx.y * sc, bottom: y - 3 }, tag); }
    }
    const [dx, dz] = toWorld(ccx, mn.z * sc - 1.0);
    const b = { id: pl.tag || `${regionId}_${pl.k}_${Math.round(pl.x)}_${Math.round(pl.z)}`, key: pl.k, x: pl.x, z: pl.z, y, rot, door: { x: dx, z: dz }, label: pl.label, top: y + mx.y * sc };
    this.buildings.set(b.id, b);
    return b;
  }

  unload(id) {
    const st = this.loaded.get(id); if (!st) return;
    st.groups.forEach((g) => { g.meshes.forEach((m) => this.game.shadowCasters?.remove(m)); g.dispose(); });
    st.extra?.dispose?.();
    this.game.collision.removeTag('reg_' + id);
    this.loaded.delete(id);
    bus.emit('region:unloaded', { id });
  }
  navFor(x, z) {
    for (const [id, st] of this.loaded) { if (!st.nav) continue; const r = regionById[id]; if (Math.hypot(x - r.x, z - r.z) < (st.def.navRadius || r.r + 25)) return st.nav; }
    return null;
  }
}
