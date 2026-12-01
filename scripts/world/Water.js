import * as B from '../core/babylon.js';
import { fbm, clamp } from '../core/MathUtil.js';
import { BRIDGES, WATERFALLS } from './WorldLayout.js';

// Água animada (rios, lagos e cachoeiras), pontes de pedra e névoa das quedas d'água.
function normalCanvas() {
  const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const img = g.createImageData(S, S); const d = img.data;
  const h = (x, y) => { x = ((x % S) + S) % S; y = ((y % S) + S) % S; const u = x / S * 8, v = y / S * 8; return fbm(u, v, 3); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (h(x - 1, y) - h(x + 1, y)) * 4, ny = (h(x, y - 1) - h(x, y + 1)) * 4; const k = (y * S + x) * 4;
    d[k] = clamp(128 + nx * 127, 0, 255); d[k + 1] = clamp(128 + ny * 127, 0, 255); d[k + 2] = 255; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
function foamCanvas() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = 'rgba(190,225,240,0.75)'; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`; g.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 8 + Math.random() * 40); }
  return c;
}

export class Water {
  constructor(scene, terrain, collision) {
    this.scene = scene; this.terrain = terrain; this.collision = collision;
    this.mats = []; this.meshes = []; this.time = 0;
    const nc = normalCanvas();
    const mk = (name, uScale) => {
      const m = new B.StandardMaterial(name, scene);
      m.diffuseColor = new B.Color3(0.08, 0.26, 0.3); m.specularColor = new B.Color3(0.9, 0.9, 0.85); m.specularPower = 160;
      m.alpha = 0.84; m.backFaceCulling = false;
      const bt = new B.DynamicTexture(name + 'N', nc, scene, true); bt.update(false); bt.uScale = uScale; bt.vScale = uScale; bt.level = 0.55;
      m.bumpTexture = bt;
      m.emissiveFresnelParameters = new B.FresnelParameters(); m.emissiveFresnelParameters.bias = 0.15; m.emissiveFresnelParameters.power = 2.2;
      m.emissiveFresnelParameters.leftColor = new B.Color3(0.5, 0.65, 0.8); m.emissiveFresnelParameters.rightColor = new B.Color3(0.02, 0.08, 0.1);
      this.mats.push(m); return m;
    };
    this.riverMat = mk('riverMat', 1); this.lakeMat = mk('lakeMat', 1);
    this.buildRivers(); this.buildLakes(); this.buildFalls(); this.buildBridges();
  }

  buildRivers() {
    for (const rv of this.terrain.rivers) {
      const pts = rv.smooth; const hw = rv.width / 2 + 2.5;
      const pos = [], uv = [], ind = []; let acc = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        if (i > 0) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
        const nx = -tz, nz = tx;
        pos.push(p[0] + nx * hw, p[2], p[1] + nz * hw, p[0] - nx * hw, p[2], p[1] - nz * hw);
        uv.push(0, acc / 8, hw * 2 / 8, acc / 8);
        if (i > 0) { const k = i * 2; ind.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const m = new B.Mesh('river_' + rv.id, this.scene); const vd = new B.VertexData();
      vd.positions = pos; vd.uvs = uv; vd.indices = ind; const nor = []; B.VertexData.ComputeNormals(pos, ind, nor); vd.normals = nor; vd.applyToMesh(m);
      m.material = this.riverMat; m.isPickable = false; m.freezeWorldMatrix(); this.meshes.push(m);
    }
  }
  buildLakes() {
    for (const l of this.terrain.lakes) {
      const m = B.MeshBuilder.CreateDisc('lake_' + l.id, { radius: l.r + 4, tessellation: 48 }, this.scene);
      m.rotation.x = Math.PI / 2; m.position.set(l.x, l.level, l.z);
      // UVs em coordenadas de mundo para o padrão de ondas ter o mesmo tamanho em todo lago
      const uvs = m.getVerticesData(B.VertexBuffer.UVKind); const R = (l.r + 4) * 2 / 8;
      for (let i = 0; i < uvs.length; i++) uvs[i] *= R; m.setVerticesData(B.VertexBuffer.UVKind, uvs);
      m.material = this.lakeMat; m.isPickable = false; m.freezeWorldMatrix(); this.meshes.push(m);
    }
  }
  buildFalls() {
    this.mist = [];
    const fm = new B.StandardMaterial('fallMat', this.scene);
    const ft = new B.DynamicTexture('fallTex', foamCanvas(), this.scene, true); ft.update(); ft.hasAlpha = true; ft.vScale = 2;
    fm.diffuseTexture = ft; fm.useAlphaFromDiffuseTexture = true; fm.emissiveColor = new B.Color3(0.45, 0.55, 0.6); fm.specularColor = B.Color3.Black(); fm.backFaceCulling = false;
    this.fallTex = ft; this.fallMat = fm;
    for (const f of WATERFALLS) this.addWaterfall(f.x, f.z, f.width, f.top, f.bottom, f.facing);
  }
  addWaterfall(x, z, width, top, bottom, facing = 0) {
    const h = top - bottom;
    const p = B.MeshBuilder.CreatePlane('fall', { width, height: h + 1 }, this.scene);
    p.position.set(x, bottom + h / 2, z); p.rotation.y = facing; p.rotation.x = -0.08;
    p.material = this.fallMat; p.isPickable = false; this.meshes.push(p);
    // névoa na base
    const ps = new B.ParticleSystem('mist', 120, this.scene);
    ps.particleTexture = this._softDot(); ps.emitter = new B.Vector3(x, bottom + 0.5, z);
    ps.minEmitBox = new B.Vector3(-width / 2, 0, -2); ps.maxEmitBox = new B.Vector3(width / 2, 1, 2);
    ps.color1 = new B.Color4(1, 1, 1, 0.22); ps.color2 = new B.Color4(0.9, 0.95, 1, 0.14); ps.colorDead = new B.Color4(1, 1, 1, 0);
    ps.minSize = 2; ps.maxSize = 5; ps.minLifeTime = 1.5; ps.maxLifeTime = 3; ps.emitRate = 35;
    ps.direction1 = new B.Vector3(-1, 1.5, -1); ps.direction2 = new B.Vector3(1, 3, 1); ps.gravity = new B.Vector3(0, -0.3, 0);
    ps.start(); this.mist.push(ps);
  }
  _softDot() {
    if (this._dot) return this._dot;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this._dot = new B.DynamicTexture('softDot', c, this.scene, false); this._dot.update(); this._dot.hasAlpha = true; return this._dot;
  }

  buildBridges() {
    const stone = new B.StandardMaterial('bridgeStone', this.scene);
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#8f8a80'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) for (let x = (y / 16) % 2 ? -12 : 0; x < 128; x += 24) { g.fillStyle = `rgb(${120 + Math.random() * 40},${116 + Math.random() * 36},${104 + Math.random() * 30})`; g.fillRect(x + 1, y + 1, 22, 14); }
    const t = new B.DynamicTexture('bridgeTex', c, this.scene, true); t.update(); stone.diffuseTexture = t; stone.specularColor = new B.Color3(0.05, 0.05, 0.05);
    for (const br of BRIDGES) {
      const dx = Math.sin(br.angle), dz = Math.cos(br.angle);
      const a = this.terrain.height(br.x - dx * br.length / 2, br.z - dz * br.length / 2), b = this.terrain.height(br.x + dx * br.length / 2, br.z + dz * br.length / 2);
      const top = Math.max(a, b, this.terrain.waterLevel(br.x, br.z) || 0) + 0.9;
      const root = new B.TransformNode('bridge', this.scene); root.position.set(br.x, top, br.z); root.rotation.y = br.angle;
      const deck = B.MeshBuilder.CreateBox('deck', { width: br.width, height: 0.6, depth: br.length }, this.scene); deck.parent = root; deck.position.y = -0.3;
      for (const s of [-1, 1]) { const rail = B.MeshBuilder.CreateBox('rail', { width: 0.45, height: 0.9, depth: br.length }, this.scene); rail.parent = root; rail.position.set(s * (br.width / 2 - 0.2), 0.45, 0); rail.material = stone; this.meshes.push(rail); }
      const arch = B.MeshBuilder.CreateCylinder('arch', { diameter: 7, height: br.width - 0.2, tessellation: 18, arc: 0.5 }, this.scene);
      arch.parent = root; arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.y = -0.6; arch.scaling.set(1, 1, 1);
      for (const s of [-1, 1]) { const pier = B.MeshBuilder.CreateBox('pier', { width: br.width, height: 6, depth: 3 }, this.scene); pier.parent = root; pier.position.set(0, -3.3, s * (br.length / 2 - 2)); pier.material = stone; this.meshes.push(pier); }
      [deck, arch].forEach((m) => { m.material = stone; this.meshes.push(m); });
      root.getChildMeshes().forEach((m) => { m.receiveShadows = true; m.isPickable = false; });
      // superfície caminhável e parapeitos sólidos
      this.collision.addSurface({ x: br.x, z: br.z, hx: br.width / 2, hz: br.length / 2 + 1, rot: br.angle, top, ramp: true }, 'bridge');
      for (const s of [-1, 1]) this.collision.addBox({ x: br.x + Math.cos(br.angle) * s * (br.width / 2 - 0.2), z: br.z - Math.sin(br.angle) * s * (br.width / 2 - 0.2), hx: 0.25, hz: br.length / 2, rot: br.angle, top: top + 1, bottom: top - 1 }, 'bridge');
    }
  }

  update(dt, dn) {
    this.time += dt;
    const rb = this.riverMat.bumpTexture, lb = this.lakeMat.bumpTexture;
    rb.vOffset -= dt * 0.12; rb.uOffset = Math.sin(this.time * 0.3) * 0.05;
    lb.uOffset += dt * 0.008; lb.vOffset += dt * 0.012;
    if (this.fallTex) this.fallTex.vOffset += dt * 1.6;
    if (dn) {
      const hor = dn.sky.u.horizon;
      for (const m of this.mats) { m.emissiveFresnelParameters.leftColor.copyFrom(hor.scale(0.75)); m.diffuseColor.set(0.06 + hor.r * 0.05, 0.2 + hor.g * 0.08, 0.24 + hor.b * 0.08); }
      this.fallMat.emissiveColor.copyFrom(hor.scale(0.45).add(new B.Color3(0.15, 0.18, 0.2)));
    }
  }
}
