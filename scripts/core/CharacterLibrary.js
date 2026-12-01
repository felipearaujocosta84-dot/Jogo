import * as B from './babylon.js';

// Carrega modelos animados (protagonista, NPCs, criaturas) mantendo as animações ORIGINAIS do GLB.
// - Animações com deslocamento de raiz (root motion) são convertidas para "no lugar" para não teleportar o modelo;
//   a curva de deslocamento é guardada para o controlador mover a personagem de forma sincronizada.
export class CharacterLibrary {
  constructor(scene) { this.scene = scene; this.cache = new Map(); }

  load(url, { rootMotion = [] } = {}) {
    const key = url;
    if (!this.cache.has(key)) this.cache.set(key, this._load(url, rootMotion));
    return this.cache.get(key);
  }

  async _load(url, rootMotion) {
    const c = await B.LoadAssetContainerAsync(url, this.scene);
    const rootCurves = {};
    for (const g of c.animationGroups) {
      g.stop();
      const ta = g.targetedAnimations.find((t) => t.target?.name === 'mixamorig:Hips' && t.animation.targetProperty === 'position');
      if (!ta) continue;
      const keys = ta.animation.getKeys();
      if (rootMotion.includes(g.name) && keys.length) {
        const x0 = keys[0].value.x, z0 = keys[0].value.z;
        rootCurves[g.name] = { fps: ta.animation.framePerSecond, keys: keys.map((k) => ({ frame: k.frame, x: k.value.x - x0, z: k.value.z - z0 })) };
        for (const k of keys) { k.value = new B.Vector3(x0, k.value.y, z0); }
      }
    }
    const info = c.animationGroups.map((g) => ({ name: g.name, from: g.from, to: g.to, fps: g.targetedAnimations[0]?.animation.framePerSecond || 30 }));
    let height = 1.7;
    try {
      const tmp = c.meshes.find((m) => m.getTotalVertices && m.getTotalVertices() > 0);
      if (tmp) { tmp.refreshBoundingInfo(); height = tmp.getBoundingInfo().boundingBox.extendSize.y * 2; }
    } catch { /* usa padrão */ }
    return { url, container: c, rootCurves, animations: info, height, materialVariants: new Map() };
  }

  // Cria uma cópia independente (esqueleto e animações próprios; geometria e texturas compartilhadas).
  instantiate(lib, name, { tint = null, variantKey = null } = {}) {
    const res = lib.container.instantiateModelsToScene((n) => `${name}_${n}`, false, { doNotInstantiate: true });
    const pivot = new B.TransformNode(name, this.scene);
    const model = res.rootNodes[0];
    model.parent = pivot;
    const meshes = model.getChildMeshes(false);
    const groups = new Map();
    for (const g of res.animationGroups) { g.stop(); groups.set(g.name.replace(`${name}_`, ''), g); }
    if (tint && variantKey) {
      const base = meshes.find((m) => m.material)?.material;
      if (base) {
        let mat = lib.materialVariants.get(variantKey);
        if (!mat) {
          mat = base.clone(`${base.name}_${variantKey}`);
          if (mat.albedoColor) mat.albedoColor = tint;
          lib.materialVariants.set(variantKey, mat);
        }
        meshes.forEach((m) => { if (m.material) m.material = mat; });
      }
    }
    meshes.forEach((m) => { m.isPickable = false; m.alwaysSelectAsActiveMesh = false; });
    return {
      pivot, model, meshes, skeleton: res.skeletons[0], groups,
      dispose() { res.animationGroups.forEach((g) => g.dispose()); pivot.dispose(false, false); res.skeletons.forEach((s) => s.dispose()); }
    };
  }

  // Avalia o deslocamento de raiz acumulado (em metros, eixo local) num quadro
  static sampleRoot(curve, frame) {
    const k = curve.keys; if (!k.length) return { x: 0, z: 0 };
    if (frame <= k[0].frame) return { x: k[0].x, z: k[0].z };
    for (let i = 1; i < k.length; i++) {
      if (frame <= k[i].frame) { const t = (frame - k[i - 1].frame) / (k[i].frame - k[i - 1].frame || 1); return { x: k[i - 1].x + (k[i].x - k[i - 1].x) * t, z: k[i - 1].z + (k[i].z - k[i - 1].z) * t }; }
    }
    const l = k[k.length - 1]; return { x: l.x, z: l.z };
  }
}
