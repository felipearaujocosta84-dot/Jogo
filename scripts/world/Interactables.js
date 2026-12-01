import * as B from '../core/babylon.js';
import { rng } from '../core/MathUtil.js';
import { FARMS } from './WorldLayout.js';
import { MODELS } from './ModelCatalog.js';
import { placementMatrix } from '../core/ModelLibrary.js';
import { REGION_DEFS, RegionManager } from './RegionManager.js';
import { ITEMS } from '../quests/Items.js';
import { bus } from '../core/EventBus.js';

// Coletáveis (rabanetes, ervas, cogumelos, minério, peixes), baús, camas, quadro de avisos e armadilhas.
const RESPAWN = { radish: 10, herb: 8, amethyst_cap: 10, iron_ore: 16, fish: 4 };
const ACTION = { radish: 'harvest', herb: 'pickup', amethyst_cap: 'pickup', iron_ore: 'pickup', fish: 'pickup' };
const VERB = { radish: 'Colher rabanete', herb: 'Colher Erva-Lúmen', amethyst_cap: 'Pegar Cogumelo Ametista', iron_ore: 'Minerar ferro', fish: 'Pegar peixe do caixote' };

export class Interactables {
  constructor(game) {
    this.game = game; this.scene = game.scene; this.items = []; this.respawnAt = {}; this.opened = {}; this.trapCd = {};
    this._mats();
    const R = rng(4242); const t = game.terrain;
    const add = (item, x, z) => this.items.push({ id: `${item}_${this.items.length}`, item, x, z, mesh: null });
    // rabanetes no campo da Marta
    const f = FARMS[0]; for (let i = 0; i < 12; i++) { const lx = (R() - 0.5) * (f.w - 4), lz = (R() - 0.5) * (f.d - 4); add('radish', f.x + lx * Math.cos(f.rot) + lz * Math.sin(f.rot), f.z - lx * Math.sin(f.rot) + lz * Math.cos(f.rot)); }
    // ervas e cogumelos na floresta
    const forestPt = () => { for (let k = 0; k < 30; k++) { const a = R() * 6.28, d = 30 + R() * 140; const x = 10 + Math.cos(a) * d, z = 340 + Math.sin(a) * d; if (isNaN(t.waterLevel(x, z)) && t.roadDistance(x, z) > 4 && t.slope(x, z) < 0.35) return [x, z]; } return [10, 300]; };
    for (let i = 0; i < 16; i++) add('herb', ...forestPt());
    for (let i = 0; i < 12; i++) add('amethyst_cap', ...forestPt());
    // veios de minério
    for (const [x, z] of [[250, -178], [178, -188], [268, -92], [236, -196], [-246, 236], [-266, 232], [-240, 262], [150, -170], [300, -150], [190, 230]]) add('iron_ore', x, z);
    // caixotes de peixe no posto de pesca
    for (const [x, z] of [[-106, -171], [-113, -172], [-104, -176], [-116, -176]]) add('fish', x, z);
    // baús, camas e quadros definidos nas regiões
    this.fixed = [];
    const pois = RegionManager.staticPois();
    for (const def of REGION_DEFS) for (const it of def.interactables || []) {
      const p = it.tag ? pois[it.tag] : { x: it.x, z: it.z }; if (!p) continue;
      this.fixed.push({ ...it, x: p.x, z: p.z, region: def.id });
    }
    this.traps = REGION_DEFS.flatMap((d) => d.traps || []);
    this.timer = 0;
  }
  _mats() {
    const s = this.scene; const M = (n, c, e) => { const m = new B.StandardMaterial(n, s); m.diffuseColor = c; m.specularColor = new B.Color3(0.1, 0.1, 0.1); if (e) m.emissiveColor = e; return m; };
    this.m = { red: M('radishM', new B.Color3(0.85, 0.2, 0.25)), leaf: M('leafM', new B.Color3(0.3, 0.6, 0.2)), herb: M('herbM', new B.Color3(0.3, 0.9, 0.5), new B.Color3(0.05, 0.3, 0.12)), ore: M('oreM', new B.Color3(0.45, 0.42, 0.4)), oreGlow: M('oreGlowM', new B.Color3(1, 0.6, 0.2), new B.Color3(0.8, 0.4, 0.1)), wood: M('crateM', new B.Color3(0.5, 0.33, 0.18)), fish: M('fishM', new B.Color3(0.55, 0.65, 0.75)), gold: M('goldM', new B.Color3(0.9, 0.7, 0.2), new B.Color3(0.3, 0.2, 0.02)), spark: M('sparkM', new B.Color3(1, 1, 0.7), new B.Color3(1, 0.95, 0.6)), board: M('boardM', new B.Color3(0.45, 0.3, 0.16)), paper: M('paperM', new B.Color3(0.95, 0.9, 0.75)) };
    this.m.spark.disableLighting = true;
  }
  async _buildMesh(it) {
    const s = this.scene; const t = this.game.terrain; const y = t.height(it.x, it.z); const root = new B.TransformNode(it.id, s); root.position.set(it.x, y, it.z);
    const parts = [];
    if (it.item === 'radish') {
      const b = B.MeshBuilder.CreateSphere('r', { diameter: 0.28, segments: 6 }, s); b.material = this.m.red; b.position.y = 0.1; parts.push(b);
      for (let i = 0; i < 3; i++) { const l = B.MeshBuilder.CreatePlane('l', { width: 0.12, height: 0.45 }, s); l.material = this.m.leaf; l.position.y = 0.35; l.rotation.y = i * 1.05; l.rotation.z = 0.2; parts.push(l); }
    } else if (it.item === 'herb') {
      const g = this.game.models.createGroup(await this.game.models.load(MODELS.fern.file), [B.Matrix.Identity()], { name: 'herb' });
      g.meshes.forEach((m) => { m.parent = root; m.unfreezeWorldMatrix(); m.scaling.setAll(0.9); }); parts.push(...g.meshes);
      const glow = B.MeshBuilder.CreateSphere('hg', { diameter: 0.18, segments: 4 }, s); glow.material = this.m.herb; glow.position.y = 0.5; parts.push(glow);
    } else if (it.item === 'amethyst_cap') {
      const model = await this.game.models.load(MODELS.amethyst.file);
      const g = this.game.models.createGroup(model, [B.Matrix.Identity()], { name: 'ame' }); g.meshes.forEach((m) => { m.parent = root; m.unfreezeWorldMatrix(); m.scaling.setAll(1.6); }); parts.push(...g.meshes);
    } else if (it.item === 'iron_ore') {
      const r = B.MeshBuilder.CreatePolyhedron('ore', { type: 2, size: 0.55 }, s); r.material = this.m.ore; r.position.y = 0.3; r.scaling.y = 0.7; parts.push(r);
      for (let i = 0; i < 3; i++) { const c = B.MeshBuilder.CreatePolyhedron('cr', { type: 1, size: 0.16 }, s); c.material = this.m.oreGlow; c.position.set(Math.cos(i * 2) * 0.35, 0.45, Math.sin(i * 2) * 0.35); parts.push(c); }
    } else if (it.item === 'fish') {
      const c = B.MeshBuilder.CreateBox('crate', { width: 0.8, height: 0.45, depth: 0.55 }, s); c.material = this.m.wood; c.position.y = 0.22; parts.push(c);
      const f = B.MeshBuilder.CreateSphere('fsh', { diameterX: 0.5, diameterY: 0.14, diameterZ: 0.18, segments: 6 }, s); f.material = this.m.fish; f.position.y = 0.5; parts.push(f);
    }
    parts.forEach((p) => { if (!p.parent) p.parent = root; p.isPickable = false; });
    const spark = B.MeshBuilder.CreatePolyhedron('spark', { type: 1, size: 0.09 }, s); spark.material = this.m.spark; spark.parent = root; spark.position.y = 1.0; spark.isPickable = false;
    it.spark = spark; it.mesh = root;
  }
  _buildFixed(fx) {
    const s = this.scene; const y = this.game.terrain.height(fx.x, fx.z); const root = new B.TransformNode(fx.id, s); root.position.set(fx.x, y, fx.z);
    if (fx.type === 'chest') {
      const b = B.MeshBuilder.CreateBox('chest', { width: 1, height: 0.6, depth: 0.65 }, s); b.material = this.m.wood; b.position.y = 0.3; b.parent = root;
      const lid = B.MeshBuilder.CreateCylinder('lid', { diameter: 0.65, height: 1, tessellation: 12, arc: 0.5 }, s); lid.rotation.z = Math.PI / 2; lid.rotation.x = -Math.PI / 2; lid.material = this.m.gold; lid.position.y = 0.6; lid.parent = root; fx.lid = lid;
      this.game.collision.addBox({ x: fx.x, z: fx.z, hx: 0.5, hz: 0.33, top: y + 0.7, low: true }, 'fixed');
    } else if (fx.type === 'board') {
      const p = B.MeshBuilder.CreateBox('board', { width: 1.6, height: 1.1, depth: 0.1 }, s); p.material = this.m.board; p.position.y = 1.5; p.parent = root;
      for (const [x, yy] of [[-0.4, 0.15], [0.35, 0.2], [0, -0.25]]) { const n = B.MeshBuilder.CreatePlane('note', { width: 0.4, height: 0.35 }, s); n.material = this.m.paper; n.position.set(x, 1.5 + yy, -0.06); n.parent = root; }
      for (const sx of [-0.7, 0.7]) { const l = B.MeshBuilder.CreateBox('leg', { width: 0.1, height: 2, depth: 0.1 }, s); l.material = this.m.board; l.position.set(sx, 1, 0); l.parent = root; }
      this.game.collision.addBox({ x: fx.x, z: fx.z, hx: 0.85, hz: 0.12, top: y + 2 }, 'fixed');
    }
    root.getChildMeshes().forEach((m) => { m.isPickable = false; m.receiveShadows = true; this.game.shadowCasters?.add(m); });
    fx.mesh = root; if (this.opened[fx.id] && fx.lid) fx.lid.rotation.x = -Math.PI / 2 - 1.2;
  }
  available(it) { return !(this.respawnAt[it.id] > this.game.totalHours()); }
  update(dt) {
    const p = this.game.player.pos; this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.5;
      for (const it of this.items) {
        const near = Math.hypot(it.x - p.x, it.z - p.z) < 70 && this.available(it);
        if (near && !it.mesh && !it.loading) { it.loading = true; this._buildMesh(it).then(() => { it.loading = false; }); }
        if (it.mesh) it.mesh.setEnabled(near);
      }
      for (const fx of this.fixed) if ((fx.type === 'chest' || fx.type === 'board') && !fx.mesh && Math.hypot(fx.x - p.x, fx.z - p.z) < 120) this._buildFixed(fx);
      // armadilhas da selva
      for (const tr of this.traps) {
        if (Math.hypot(tr.x - p.x, tr.z - p.z) < tr.r && !(this.trapCd[tr.id] > performance.now()) && this.game.player.state !== 'jump') {
          this.trapCd[tr.id] = performance.now() + 2500; this.game.player.takeHit(tr.damage, { x: tr.x, z: tr.z }); bus.emit('toast', '⚠️ Armadilha!'); this.game.effects.hit(p.add(new B.Vector3(0, 0.5, 0)));
        }
      }
    }
    const t = performance.now() / 1000;
    for (const it of this.items) if (it.spark && it.mesh?.isEnabled()) { it.spark.rotation.y = t * 2; it.spark.position.y = 1 + Math.sin(t * 3 + it.x) * 0.1; }
  }
  // Interação mais próxima (para o botão contextual)
  nearest(pos, maxD = 2.2) {
    let best = null, bd = maxD;
    for (const it of this.items) { if (!it.mesh || !it.mesh.isEnabled()) continue; const d = Math.hypot(it.x - pos.x, it.z - pos.z); if (d < bd) { bd = d; best = { kind: 'item', it, label: VERB[it.item] }; } }
    for (const fx of this.fixed) {
      const d = Math.hypot(fx.x - pos.x, fx.z - pos.z); const r = fx.type === 'bed' ? 3.5 : 2.2;
      if (d < Math.min(bd, r) || (d < r && !best)) { if (fx.type === 'chest' && this.opened[fx.id]) continue; bd = d; best = { kind: fx.type, fx, label: fx.label }; }
    }
    return best;
  }
  use(target) {
    const g = this.game;
    if (target.kind === 'item') {
      const it = target.it; g.player.faceTowards(it.x, it.z);
      g.player.doAction(ACTION[it.item], () => {
        if (!this.available(it)) return;
        g.inventory.add(it.item, 1); this.respawnAt[it.id] = g.totalHours() + RESPAWN[it.item]; it.mesh?.setEnabled(false);
        g.effects.glow(new B.Vector3(it.x, g.terrain.height(it.x, it.z) + 0.6, it.z), 25); bus.emit('sfx', 'pickup');
      });
    } else if (target.kind === 'chest') {
      const fx = target.fx; g.player.faceTowards(fx.x, fx.z);
      g.player.doAction('pickup', () => {
        this.opened[fx.id] = true; if (fx.lid) fx.lid.rotation.x = -Math.PI / 2 - 1.2;
        if (fx.loot.coins) g.inventory.add('coins', fx.loot.coins);
        for (const [i, n] of Object.entries(fx.loot.items || {})) g.inventory.add(i, n);
        g.effects.glow(new B.Vector3(fx.x, g.terrain.height(fx.x, fx.z) + 1, fx.z), 60); bus.emit('sfx', 'chest');
      });
    } else if (target.kind === 'bed') g.ui.restDialog(target.fx);
    else if (target.kind === 'board') g.ui.noticeBoard();
  }
  serialize() { return { respawnAt: this.respawnAt, opened: this.opened }; }
  restore(d) { if (!d) return; this.respawnAt = d.respawnAt || {}; this.opened = d.opened || {}; }
}
export { ITEMS };
