import * as B from './babylon.js';

// Biblioteca de modelos estáticos (cenário e vegetação).
// Cada GLB é carregado uma única vez; a transformação do glTF é "assada" nos vértices
// e as cópias no mundo são desenhadas com *thin instances* (1 draw call por material para todas as cópias).
export class ModelLibrary {
  constructor(scene) { this.scene = scene; this.cache = new Map(); this.materials = new Map(); }

  load(url, opts = {}) {
    if (!this.cache.has(url)) this.cache.set(url, this._load(url, opts));
    return this.cache.get(url);
  }

  async _load(url, opts) {
    const c = await B.LoadAssetContainerAsync(url, this.scene);
    c.addAllToScene();
    const parts = [];
    const min = new B.Vector3(Infinity, Infinity, Infinity), max = new B.Vector3(-Infinity, -Infinity, -Infinity);
    const roots = c.meshes.filter((m) => !m.parent);
    roots.forEach((r) => r.computeWorldMatrix(true));
    // instâncias primeiro: clonam a geometria da fonte antes de ela ser transformada
    const ordered = [...c.meshes].sort((a, b) => (b instanceof B.InstancedMesh) - (a instanceof B.InstancedMesh));
    const toDispose = [];
    for (const m of ordered) {
      if (!m.getTotalVertices || m.getTotalVertices() === 0) continue;
      const world = m.computeWorldMatrix(true).clone();
      let mesh = m;
      if (m instanceof B.InstancedMesh) { mesh = m.sourceMesh.clone(m.name + '_u', null, true); toDispose.push(m); }
      if (mesh.geometry && mesh.geometry.meshes.length > 1) mesh.makeGeometryUnique();
      mesh.setParent(null);
      mesh.position.setAll(0); mesh.rotationQuaternion = null; mesh.rotation.setAll(0); mesh.scaling.setAll(1);
      mesh.bakeTransformIntoVertices(world);
      // cores de vértice 8 bits normalizadas + thin instances geraram triângulos degenerados em alguns drivers:
      // converte para float (mesmo valor visual)
      if (mesh.isVerticesDataPresent(B.VertexBuffer.ColorKind)) {
        const c = mesh.getVerticesData(B.VertexBuffer.ColorKind, true, true);
        if (c) mesh.setVerticesData(B.VertexBuffer.ColorKind, Float32Array.from(c), false, 4);
      }
      mesh.refreshBoundingInfo();
      const bb = mesh.getBoundingInfo().boundingBox;
      min.minimizeInPlace(bb.minimumWorld); max.maximizeInPlace(bb.maximumWorld);
      mesh.setEnabled(false); mesh.isPickable = false;
      if (mesh.material) this._prepMaterial(mesh.material, opts);
      parts.push(mesh);
    }
    toDispose.forEach((m) => m.dispose());
    c.transformNodes.forEach((t) => t.dispose());
    roots.forEach((r) => { if (!parts.includes(r) && !r.isDisposed()) r.dispose(true, false); });
    c.lights?.forEach((l) => l.dispose());
    return { url, parts, min, max, size: max.subtract(min) };
  }

  _prepMaterial(mat, opts) {
    if (this.materials.has(mat.uniqueId)) return;
    this.materials.set(mat.uniqueId, mat);
    if (mat instanceof B.PBRMaterial) {
      // Assets low-poly sem mapa de ambiente: reduz o brilho metálico para não escurecer
      if (!mat.metallicTexture) { mat.metallic = Math.min(mat.metallic ?? 0, 0.1); mat.roughness = Math.max(mat.roughness ?? 1, 0.75); }
      mat.environmentIntensity = 0.6;
      mat.directIntensity = 1.0;
      mat.backFaceCulling = mat.backFaceCulling && !opts.doubleSided;
    }
  }

  // Cria um grupo de cópias. matrices: Array<B.Matrix>. lodSource: modelo cujo material deve ser reutilizado.
  createGroup(model, matrices, { name = 'grp', receiveShadows = true, materialFrom = null, dynamicBounds = false } = {}) {
    const meshes = [];
    if (!matrices.length) return { meshes, dispose() {} };
    const buf = new Float32Array(matrices.length * 16);
    matrices.forEach((m, i) => m.copyToArray(buf, i * 16));
    // o 1º grupo de um modelo compartilha a geometria do molde; os seguintes ganham geometria própria
    // (clones com thin instances na mesma geometria disputam o estado de vértices da GPU -> triângulos degenerados)
    const unique = (model.groupCount = (model.groupCount || 0) + 1) > 1;
    model.parts.forEach((p, i) => {
      let m;
      if (unique) {
        // geometria própria lida "desintercalada" (makeGeometryUnique falha com buffers intercalados do glTF)
        m = new B.Mesh(`${name}_${i}`, this.scene);
        B.VertexData.ExtractFromMesh(p, true, true).applyToMesh(m, false);
        m.material = p.material;
      } else m = p.clone(`${name}_${i}`, null, true);
      if (materialFrom && materialFrom.parts[i]) m.material = materialFrom.parts[Math.min(i, materialFrom.parts.length - 1)].material;
      else if (materialFrom) m.material = materialFrom.parts[0].material;
      m.setEnabled(true);
      m.thinInstanceSetBuffer('matrix', buf.slice(), 16, true);
      m.thinInstanceRefreshBoundingInfo(false);
      m.receiveShadows = receiveShadows;
      m.isPickable = false;
      m.alwaysSelectAsActiveMesh = false;
      m.freezeWorldMatrix();
      m.getBoundingInfo().update(m.getWorldMatrix()); // limites de mundo corretos para o frustum culling
      // grupos com buffer dinâmico (vegetação) precisam sincronizar limites a cada atualização
      m.doNotSyncBoundingInfo = !dynamicBounds;
      meshes.push(m);
    });
    return { meshes, setEnabled(v) { meshes.forEach((m) => m.setEnabled(v)); }, dispose() { meshes.forEach((m) => m.dispose(false, false)); meshes.length = 0; } };
  }
}

export function placementMatrix(x, y, z, rotY = 0, scale = 1, tilt = null) {
  const q = tilt ? B.Quaternion.FromEulerAngles(tilt.x, rotY, tilt.z) : B.Quaternion.RotationAxis(B.Axis.Y, rotY);
  return B.Matrix.Compose(new B.Vector3(scale, scale, scale), q, new B.Vector3(x, y, z));
}
