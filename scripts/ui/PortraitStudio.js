import * as B from '../core/babylon.js';
import { PROFESSIONS } from '../npcs/NpcDatabase.js';
import { MONSTER_MODELS, ENEMY_TYPES } from '../combat/EnemyData.js';

// Estúdio de retratos: renderiza o rosto/busto de cada personagem a partir do seu modelo GLB real
// (cena separada, iluminação de retrato, pose da animação parada) e guarda a imagem em cache.
// Assim os retratos dos diálogos correspondem exatamente aos modelos 3D do mundo.
export class PortraitStudio {
  constructor(game) { this.game = game; this.cache = new Map(); this.pending = new Map(); this.containers = new Map(); this.busy = Promise.resolve(); }
  _setup() {
    if (this.scene) return;
    const s = this.scene = new B.Scene(this.game.engine); s.clearColor = new B.Color4(0.07, 0.1, 0.15, 1);
    s.skipPointerMovePicking = true;
    const h = new B.HemisphericLight('ph', new B.Vector3(0, 1, 0), s); h.intensity = 0.55; h.groundColor = new B.Color3(0.1, 0.1, 0.15);
    const key = new B.DirectionalLight('pk', new B.Vector3(0.4, -0.5, -1), s); key.intensity = 1.8; key.diffuse = new B.Color3(1, 0.9, 0.78);
    const rim = new B.DirectionalLight('pr', new B.Vector3(-0.5, -0.2, 1), s); rim.intensity = 2.2; rim.diffuse = new B.Color3(0.45, 0.75, 1);
    this.cam = new B.ArcRotateCamera('pcam', Math.PI / 2 + 0.25, 1.45, 1.4, B.Vector3.Zero(), s); this.cam.minZ = 0.05; this.cam.fov = 0.6;
  }
  async _container(url) {
    if (!this.containers.has(url)) this.containers.set(url, B.LoadAssetContainerAsync(url, this.scene));
    return this.containers.get(url);
  }
  spec(key) {
    const g = this.game;
    if (key === 'mira') return { url: g.character?.model || 'assets/characters/protagonist/protagonist_mobile.glb', tint: null, idle: g.character?.menu?.idle || 'Idle_4' };
    if (key === 'malkor' || key === 'kage') { const d = ENEMY_TYPES[key]; return { url: MONSTER_MODELS[d.model].url, tint: d.tint, idle: MONSTER_MODELS[d.model].anims.idle.anim }; }
    const n = g.npcs.byId.get(key); if (!n) return null;
    return { url: 'assets/npcs/mushroom/mushroom_mobile.glb', tint: new B.Color3(...PROFESSIONS[n.profession].tint), idle: 'Hand_on_Hip_Gesture' };
  }
  get(key) {
    if (key === 'narrator') return Promise.resolve(null);
    if (this.cache.has(key)) return Promise.resolve(this.cache.get(key));
    if (this.pending.has(key)) return this.pending.get(key);
    const p = (this.busy = this.busy.then(() => this._render(key)).catch((e) => { console.warn('retrato', key, e); return null; }));
    this.pending.set(key, p); return p;
  }
  async _render(key) {
    const sp = this.spec(key); if (!sp) return null;
    this._setup();
    const c = await this._container(sp.url);
    const inst = c.instantiateModelsToScene((n) => `p_${key}_${n}`, false, { doNotInstantiate: true });
    const meshes = inst.rootNodes[0].getChildMeshes(false); let mat = null;
    if (sp.tint) { const base = meshes.find((m) => m.material)?.material; if (base) { mat = base.clone('pmat_' + key); if (mat.albedoColor) mat.albedoColor = sp.tint; meshes.forEach((m) => { if (m.material) m.material = mat; }); } }
    const g = inst.animationGroups.find((a) => a.name.endsWith(sp.idle)) || inst.animationGroups[0];
    inst.animationGroups.forEach((a) => a.stop()); if (g) { g.start(false, 1, g.from, g.from); g.goToFrame(g.from + 5); }
    this.scene.render();
    // enquadra o busto a partir dos limites reais do modelo animado
    let top = 0; meshes.forEach((m) => { m.refreshBoundingInfo(true); top = Math.max(top, m.getBoundingInfo().boundingBox.maximumWorld.y); });
    this.cam.target.set(0, top * 0.8, 0); this.cam.radius = Math.max(0.7, top * 0.62);
    const url = await B.Tools.CreateScreenshotUsingRenderTargetAsync(this.game.engine, this.cam, { width: 256, height: 256 });
    inst.animationGroups.forEach((a) => a.dispose()); inst.rootNodes.forEach((r) => r.dispose(false, false)); inst.skeletons.forEach((s) => s.dispose()); mat?.dispose();
    this.cache.set(key, url); this.pending.delete(key);
    return url;
  }
  // pré-gera os retratos do elenco principal em segundo plano
  warmup(keys) { for (const k of keys) this.get(k); }
}
