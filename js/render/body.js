/* FOOTBALL CAREER 3D - corpo contínuo com esqueleto e skinning (pele ligada aos ossos).
   Gera, em código, uma malha única por jogador (tronco, pescoço, braços, mãos com dedos e pernas) com
   pesos de osso suaves nas articulações. Os ossos são ligados às articulações da animação procedural,
   então cada passada, chute ou mergulho deforma o corpo sem emendas. O uniforme (camisa, mangas, calção,
   meião, munhequeira, braçadeira, fita) é pintado por região na própria malha (1 desenho por jogador). */
(function (FC) {
  'use strict';
  const U = FC.U;
  const BONES = ['hips', 'spine', 'chest', 'neck', 'shL', 'elL', 'shR', 'elR', 'hiL', 'knL', 'hiR', 'knR'];
  const PARENT = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', shL: 'chest', elL: 'shL', shR: 'chest', elR: 'shR', hiL: 'hips', knL: 'hiL', hiR: 'hips', knR: 'hiR' };
  let mat = null;

  const rgb = (hex) => U.hexToRgb(hex || '#808080');

  // posição de repouso (espaço da raiz do jogador) de cada articulação
  function restPositions(n) {
    const out = {};
    const walk = (k) => {
      if (out[k]) return out[k];
      const node = n[k], p = PARENT[k] !== undefined ? PARENT[k] : null;
      const base = p ? walk(p) : { x: 0, y: 0, z: 0 };
      out[k] = { x: base.x + node.position.x, y: base.y + node.position.y, z: base.z + node.position.z };
      return out[k];
    };
    BONES.forEach(walk);
    return out;
  }

  // construtor de tubos: perfil (y -> raios), cores por faixa (com bordas nítidas) e pesos por altura
  function Builder(K) {
    this.K = K; this.pos = []; this.col = []; this.idx = []; this.mi = []; this.mw = [];
  }
  Builder.prototype.vert = function (x, y, z, c, w) {
    this.pos.push(x, y, z); this.col.push(c[0], c[1], c[2], 1);
    const ws = w.slice(0, 4); while (ws.length < 4) ws.push([0, 0]);
    let tot = 0; ws.forEach((p) => { tot += p[1]; });
    ws.forEach((p) => { this.mi.push(p[0]); this.mw.push(tot ? p[1] / tot : 0); });
    return this.pos.length / 3 - 1;
  };
  // rings: [{y, cx, cz, rx, rz, c:[r,g,b], w:[[bone,peso],...], cut}] de cima para baixo
  Builder.prototype.tube = function (rings, capTop, capBottom) {
    const K = this.K, start = [];
    for (const R of rings) {
      const s = this.pos.length / 3; start.push(s);
      for (let i = 0; i < K; i++) {
        const a = (i / K) * Math.PI * 2;
        this.vert(R.cx + Math.sin(a) * R.rx, R.y, R.cz + Math.cos(a) * R.rz, R.c, R.w);
      }
    }
    for (let j = 0; j + 1 < rings.length; j++) {
      if (rings[j + 1].cut) continue;   // anel duplicado (borda de cor): sem faces entre eles
      const a = start[j], b = start[j + 1];
      for (let i = 0; i < K; i++) {
        const i2 = (i + 1) % K;
        this.idx.push(a + i, b + i, a + i2, a + i2, b + i, b + i2);
      }
    }
    const cap = (R, s, up) => {
      const c = this.vert(R.cx, R.y + (up ? 0.004 : -0.004), R.cz, R.c, R.w);
      for (let i = 0; i < K; i++) { const i2 = (i + 1) % K; if (up) this.idx.push(c, s + i, s + i2); else this.idx.push(c, s + i2, s + i); }
    };
    if (capTop) cap(rings[0], start[0], true);
    if (capBottom) cap(rings[rings.length - 1], start[start.length - 1], false);
  };

  // perfil -> anéis com faixas de cor (bordas viram anéis duplicados) e pesos interpolados
  function makeRings(profile, colorAt, stops, weightAt) {
    // profile: [[y, rx, rz, cx, cz], ...] de cima para baixo
    const ys = profile.map((p) => p[0]);
    const all = ys.concat(stops.filter((y) => y < ys[0] && y > ys[ys.length - 1])).sort((a, b) => b - a);
    const at = (y) => {
      for (let i = 0; i + 1 < profile.length; i++) {
        const A = profile[i], B = profile[i + 1];
        if (y <= A[0] && y >= B[0]) { const t = (A[0] - y) / ((A[0] - B[0]) || 1); return A.map((v, k) => (k === 0 ? y : v + (B[k] - v) * t)); }
      }
      return profile[profile.length - 1].slice();
    };
    const out = [];
    let prev = null;
    for (const y of all) {
      const p = at(y);
      const base = { y, rx: p[1], rz: p[2], cx: p[3] || 0, cz: p[4] || 0, w: weightAt(y) };
      const cAbove = colorAt(y + 1e-4), cBelow = colorAt(y - 1e-4);
      if (stops.indexOf(y) >= 0 && (cAbove[0] !== cBelow[0] || cAbove[1] !== cBelow[1] || cAbove[2] !== cBelow[2])) {
        out.push(Object.assign({}, base, { c: cAbove }));
        out.push(Object.assign({}, base, { c: cBelow, cut: true }));
      } else out.push(Object.assign({}, base, { c: colorAt(y) }));
      prev = y;
    }
    return out;
  }
  const blend = (y, y0, y1, a, b) => { const t = U.clamp((y0 - y) / ((y0 - y1) || 1), 0, 1); return t <= 0 ? [[a, 1]] : t >= 1 ? [[b, 1]] : [[a, 1 - t], [b, t]]; };

  const BodyMesh = {
    // uniformes e pele molhados: cores mais escuras e brilho especular
    setWet(scene, wet) {
      const m = BodyMesh.material(scene);
      const d = 1 - 0.2 * wet, sp = 0.06 + 0.3 * wet;
      m.diffuseColor = new BABYLON.Color3(d, d, d);
      m.specularColor = new BABYLON.Color3(sp, sp, sp); m.specularPower = 64 - 36 * wet;
    },
    material(scene) {
      if (mat && !mat._disposed) return mat;
      mat = new BABYLON.StandardMaterial('bodyMat', scene);
      mat.diffuseColor = new BABYLON.Color3(1, 1, 1);
      mat.specularColor = new BABYLON.Color3(0.06, 0.06, 0.06);
      mat.emissiveColor = new BABYLON.Color3(0.07, 0.07, 0.07);
      return mat;
    },

    // r: jogador (nós das articulações em r.n, proporções em r.B, visual em r.look, uniforme em r.kit)
    // detail: 0 = leve (sem dedos), 1 = normal, 2 = máximo (jogador do usuário / editor)
    build(r, scene, detail) {
      BodyMesh.dispose(r);
      const L = r.look, k = r.kit, B = r.B, AP = FC.Appearance;
      const K = detail >= 2 ? 14 : detail === 1 ? 11 : 7;
      const P = restPositions(r.n);
      const skin = rgb(AP.SKIN[L.skin] || AP.SKIN[2]);
      const shirt = rgb(k.shirt), sleeve = rgb(k.sleeve || k.shirt), shorts = rgb(k.shorts), socks = rgb(k.socks);
      const armSkin = L.compression ? rgb(L.compressionColor) : skin;
      const glove = L.gloves ? rgb(L.glovesColor) : k.gloves ? rgb(k.gloves) : skin;
      const bi = (name) => BONES.indexOf(name);
      const b = new Builder(K);
      const w = B.w, d = B.d, ws = B.w * B.shoulder;
      const Hy = P.hips.y, Sy = P.spine.y, Cy = P.chest.y, Ny = P.neck.y, Hd = P.neck.y + r.n.head.position.y;

      // ---- tronco, quadril e pescoço ----
      const shortsTop = Hy + 0.04;
      const torsoProfile = [
        [Hd + 0.02, 0.046, 0.048, 0, -0.006], [Ny + 0.03, 0.056, 0.057, 0, -0.004], [Ny - 0.01, 0.07, 0.066],
        [Cy + 0.13, 0.11 * ws, 0.08 * d], [Cy + 0.1, 0.17 * ws, 0.1 * d], [Cy + 0.06, 0.2 * ws, 0.115 * d], [Cy + 0.0, 0.192 * ws, 0.124 * d, 0, 0.006],
        [Cy - 0.08, 0.175 * ws * 0.97, 0.118 * d, 0, 0.004], [Sy + 0.12, 0.158 * w, 0.106 * d], [Hy + 0.06, 0.164 * w, 0.106 * d],
        [Hy - 0.02, 0.172 * w, 0.112 * d, 0, -0.006], [Hy - 0.07, 0.15 * w, 0.1 * d, 0, -0.01], [Hy - 0.1, 0.07 * w, 0.06 * d, 0, -0.01]
      ];
      const torsoColor = (y) => (y > Ny - 0.005 ? skin : y > shortsTop ? shirt : shorts);
      const torsoW = (y) => {
        if (y > Ny + 0.01) return [[bi('neck'), 1]];
        if (y > Ny - 0.03) return blend(y, Ny + 0.01, Ny - 0.03, bi('neck'), bi('chest'));
        if (y > Cy - 0.02) return [[bi('chest'), 1]];
        if (y > Cy - 0.12) return blend(y, Cy - 0.02, Cy - 0.12, bi('chest'), bi('spine'));
        if (y > Sy + 0.04) return [[bi('spine'), 1]];
        if (y > Hy - 0.01) return blend(y, Sy + 0.04, Hy - 0.01, bi('spine'), bi('hips'));
        return [[bi('hips'), 1]];
      };
      b.tube(makeRings(torsoProfile, torsoColor, [Ny - 0.005, shortsTop], torsoW), true, true);

      for (const side of ['L', 'R']) {
        const sx = side === 'L' ? -1 : 1;
        const sh = P['sh' + side], el = P['el' + side], hi = P['hi' + side], kn = P['kn' + side];
        const sb = bi('sh' + side), eb = bi('el' + side), hb = bi('hi' + side), kb = bi('kn' + side);
        // ---- braço ----
        const ax = sh.x, A = B.arm;
        const sleeveEnd = L.sleeves === 1 ? el.y - 0.235 : sh.y - 0.13;
        const armProfile = [
          [sh.y + 0.02, 0.028 * A, 0.036 * A, ax - sx * 0.024, 0], [sh.y - 0.01, 0.056 * A, 0.057 * A, ax - sx * 0.004, 0], [sh.y - 0.1, 0.056 * A, 0.055 * A, ax, 0],
          [sh.y - 0.2, 0.048 * A, 0.048 * A, ax, 0], [el.y, 0.04 * A, 0.041 * A, ax, -0.004], [el.y - 0.08, 0.044 * A, 0.04 * A, ax, 0.002],
          [el.y - 0.18, 0.036 * A, 0.032 * A, ax, 0], [el.y - 0.235, 0.028, 0.026, ax, 0]
        ];
        const wristOn = L.wrist === 3 || (L.wrist === 1 && sx < 0) || (L.wrist === 2 && sx > 0);
        const capOn = L.captain && sx < 0;
        const armColor = (y) => {
          if (y > sleeveEnd) return y > sh.y - 0.05 || L.sleeves === 1 ? sleeve : sleeve;
          if (wristOn && y < el.y - 0.17 && y > el.y - 0.225) return rgb(L.wristColor);
          if (capOn && y < sh.y - 0.09 && y > sh.y - 0.135 && L.sleeves !== 1) return rgb('#ffd23f');
          return armSkin;
        };
        const armStops = [sleeveEnd].concat(wristOn ? [el.y - 0.17, el.y - 0.225] : []).concat(capOn && L.sleeves !== 1 ? [sh.y - 0.09, sh.y - 0.135] : []);
        if (capOn && L.sleeves === 1) armStops.push(sh.y - 0.09, sh.y - 0.135);
        const armColor2 = capOn && L.sleeves === 1 ? (y) => (y < sh.y - 0.09 && y > sh.y - 0.135 ? rgb('#ffd23f') : armColor(y)) : armColor;
        const armW = (y) => {
          if (y > sh.y + 0.0) return [[sb, 0.7], [bi('chest'), 0.3]];
          if (y > el.y + 0.04) return [[sb, 1]];
          if (y > el.y - 0.04) return blend(y, el.y + 0.04, el.y - 0.04, sb, eb);
          return [[eb, 1]];
        };
        b.tube(makeRings(armProfile, armColor2, armStops, armW), true, false);
        // ---- mão (palma voltada para o corpo) e dedos ----
        const hy = el.y - 0.235, gc = glove;
        const palm = [[hy, 0.024, 0.03, ax, 0.004], [hy - 0.03, 0.019, 0.045, ax, 0.006], [hy - 0.075, 0.016, 0.042, ax, 0.004], [hy - 0.09, 0.014, 0.036, ax, 0.002]];
        b.tube(makeRings(palm, () => gc, [], () => [[eb, 1]]), false, detail === 0);
        if (detail > 0) {
          const fk = new Builder(5); fk.pos = b.pos; fk.col = b.col; fk.idx = b.idx; fk.mi = b.mi; fk.mw = b.mw;
          const fy = hy - 0.088;
          [[-0.026, 0.05], [-0.009, 0.058], [0.009, 0.055], [0.025, 0.045]].forEach(([oz, len]) => {
            fk.tube([
              { y: fy, cx: ax, cz: 0.004 + oz, rx: 0.0085, rz: 0.0085, c: gc, w: [[eb, 1]] },
              { y: fy - len * 0.55, cx: ax + sx * 0.003, cz: 0.004 + oz, rx: 0.0075, rz: 0.0075, c: gc, w: [[eb, 1]] },
              { y: fy - len, cx: ax + sx * 0.006, cz: 0.004 + oz * 1.05, rx: 0.0062, rz: 0.0062, c: gc, w: [[eb, 1]] }
            ], false, true);
          });
          // polegar: na frente da palma, apontando para baixo e para dentro
          fk.tube([
            { y: hy - 0.02, cx: ax - sx * 0.008, cz: 0.04, rx: 0.011, rz: 0.011, c: gc, w: [[eb, 1]] },
            { y: hy - 0.05, cx: ax - sx * 0.012, cz: 0.052, rx: 0.009, rz: 0.009, c: gc, w: [[eb, 1]] },
            { y: hy - 0.075, cx: ax - sx * 0.014, cz: 0.056, rx: 0.0075, rz: 0.0075, c: gc, w: [[eb, 1]] }
          ], false, true);
        }
        // ---- perna ----
        const LG = B.leg, CF = B.calf, legs = B.legs;
        const shortsEnd = hi.y - [0.17, 0.11, 0.25][L.shortsLen | 0] * legs;
        const ankle = kn.y - 0.4 * legs;
        const sockTop = L.socks === 0 ? kn.y - 0.035 : L.socks === 1 ? kn.y - 0.2 * legs : kn.y - 0.33 * legs;
        const tapeOn = L.tape && L.socks === 0;
        const legColor = (y) => {
          if (y > shortsEnd) return shorts;
          if (y > sockTop) return skin;
          if (tapeOn && y < kn.y - 0.06 * legs && y > kn.y - 0.09 * legs) return rgb(L.tapeColor);
          return socks;
        };
        const legStops = [shortsEnd, sockTop].concat(tapeOn ? [kn.y - 0.06 * legs, kn.y - 0.09 * legs] : []);
        const legProfile = [
          [hi.y + 0.07, 0.085 * LG, 0.09 * LG, hi.x * 0.8, -0.01], [hi.y - 0.03, 0.1 * LG, 0.104 * LG, hi.x * 1.02, -0.006], [hi.y - 0.18 * legs, 0.088 * LG, 0.09 * LG, hi.x, 0.004],
          [hi.y - 0.33 * legs, 0.072 * LG, 0.074 * LG, hi.x, 0.004], [kn.y, 0.058 * LG, 0.06 * LG, hi.x, 0.01], [kn.y - 0.07 * legs, 0.06 * CF, 0.062 * CF, hi.x, -0.004],
          [kn.y - 0.16 * legs, 0.063 * CF, 0.068 * CF, hi.x, -0.014], [kn.y - 0.29 * legs, 0.045 * CF, 0.046 * CF, hi.x, -0.004], [ankle, 0.034, 0.036, hi.x, 0.002], [kn.y - 0.44 * legs, 0.032, 0.034, hi.x, 0.004]
        ];
        const legW = (y) => {
          if (y > hi.y + 0.02) return [[hb, 0.55], [bi('hips'), 0.45]];
          if (y > kn.y + 0.05) return [[hb, 1]];
          if (y > kn.y - 0.05) return blend(y, kn.y + 0.05, kn.y - 0.05, hb, kb);
          return [[kb, 1]];
        };
        b.tube(makeRings(legProfile, legColor, legStops, legW), true, true);
      }

      // ---- malha com esqueleto ----
      const mesh = new BABYLON.Mesh('body' + r.id, scene);
      const vd = new BABYLON.VertexData();
      vd.positions = b.pos; vd.indices = b.idx; vd.colors = b.col;
      vd.matricesIndices = b.mi; vd.matricesWeights = b.mw;
      const normals = [];
      if (BABYLON.VertexData.ComputeNormals) BABYLON.VertexData.ComputeNormals(b.pos, b.idx, normals);
      vd.normals = normals;
      vd.applyToMesh(mesh, true);
      mesh.material = BodyMesh.material(scene);
      mesh.parent = r.root;
      mesh.isPickable = false;
      mesh.alwaysSelectAsActiveMesh = true;
      mesh.doNotSyncBoundingInfo = true;
      const skel = new BABYLON.Skeleton('sk' + r.id, 'sk' + r.id, scene);
      const bones = {};
      BONES.forEach((nm) => {
        const node = r.n[nm];
        const m = BABYLON.Matrix.Translation(node.position.x, node.position.y, node.position.z);
        const bone = new BABYLON.Bone(nm + r.id, skel, PARENT[nm] ? bones[PARENT[nm]] : null, m, m, m);
        if (bone.linkTransformNode) bone.linkTransformNode(node);
        bones[nm] = bone;
      });
      mesh.skeleton = skel;
      if (mesh.computeBonesUsingShaders !== undefined) mesh.computeBonesUsingShaders = true;
      mesh.numBoneInfluencers = 4;
      r.body = mesh; r.skel = skel;
      r.bodyStats = { verts: b.pos.length / 3, tris: b.idx.length / 3, bones: BONES.length };
      return mesh;
    },

    dispose(r) {
      if (r.body) { try { r.body.dispose(); } catch (e) { /* */ } r.body = null; }
      if (r.skel) { try { r.skel.dispose(); } catch (e) { /* */ } r.skel = null; }
    },
    BONES, PARENT
  };
  FC.BodyMesh = BodyMesh;
})(window.FC = window.FC || {});
