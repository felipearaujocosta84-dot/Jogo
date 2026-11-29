/* FOOTBALL CAREER 3D - modelos humanos articulados (esqueleto de 17 articulações)
   com animação procedural sincronizada ao motor da partida.
   Integração opcional com modelos GLB (assets/models/player.glb) com esqueleto e animações. */
(function (FC) {
  'use strict';
  const U = FC.U;
  const SKIN = ['#f1c9a5', '#d9a77c', '#a8714a', '#6b4329'];
  const HAIR = ['#1d1510', '#5a3a22', '#c9a36b', '#8b2e16'];
  FC.SKIN_TONES = SKIN; FC.HAIR_COLORS = HAIR;

  let lib = null;

  function material(scene, hex) {
    const key = 'm' + hex;
    if (lib.mats[key]) return lib.mats[key];
    const m = new BABYLON.StandardMaterial(key, scene);
    const c = U.hexToRgb(hex);
    m.diffuseColor = new BABYLON.Color3(c[0], c[1], c[2]);
    m.specularColor = new BABYLON.Color3(0.07, 0.07, 0.07);
    m.emissiveColor = new BABYLON.Color3(c[0] * 0.08, c[1] * 0.08, c[2] * 0.08);
    lib.mats[key] = m;
    return m;
  }

  // geometria base de cada parte (pivô na articulação, estendendo-se para baixo)
  function buildPart(scene, part) {
    const MB0 = BABYLON.MeshBuilder;
    const MB = MB0.CreateCapsule ? MB0 : Object.assign(Object.create(MB0), { CreateCapsule: (n, o, sc) => MB0.CreateCylinder(n, { height: o.height, diameter: o.radius * 2, tessellation: o.tessellation || 8 }, sc) });
    let m;
    const bake = (mesh, px, py, pz, sx, sy, sz) => { mesh.scaling.set(sx || 1, sy || 1, sz || 1); mesh.position.set(px || 0, py || 0, pz || 0); mesh.bakeCurrentTransformIntoVertices(); return mesh; };
    switch (part) {
      case 'torso': m = bake(MB.CreateCylinder(part, { height: 0.5, diameterTop: 0.43, diameterBottom: 0.33, tessellation: 12 }, scene), 0, 0.23, 0, 1, 1, 0.58); break;
      case 'shorts': m = bake(MB.CreateCylinder(part, { height: 0.27, diameterTop: 0.35, diameterBottom: 0.41, tessellation: 12 }, scene), 0, -0.07, 0, 1, 1, 0.64); break;
      case 'neck': m = bake(MB.CreateCylinder(part, { height: 0.13, diameter: 0.11, tessellation: 8 }, scene), 0, 0.05, 0); break;
      case 'head': m = bake(MB.CreateSphere(part, { diameter: 0.23, segments: 10 }, scene), 0, 0.11, 0, 0.95, 1.12, 1); break;
      case 'eye': m = bake(MB.CreateSphere(part, { diameter: 0.026, segments: 4 }, scene), 0, 0, 0); break;
      case 'nose': m = bake(MB.CreateSphere(part, { diameter: 0.04, segments: 4 }, scene), 0, 0, 0, 0.8, 1.2, 1); break;
      case 'hair0': m = bake(MB.CreateSphere(part, { diameter: 0.245, segments: 10 }, scene), 0, 0.165, -0.03, 0.98, 0.82, 1.05); break;
      case 'hair1': m = bake(MB.CreateSphere(part, { diameter: 0.236, segments: 10 }, scene), 0, 0.14, -0.022, 0.97, 0.9, 1.02); break;
      case 'hair2': m = bake(MB.CreateSphere(part, { diameter: 0.3, segments: 10 }, scene), 0, 0.17, -0.035, 1, 0.88, 1); break;
      case 'hair3': {
        const a = bake(MB.CreateSphere('h3a', { diameter: 0.236, segments: 10 }, scene), 0, 0.14, -0.022, 0.97, 0.9, 1.02);
        const b = bake(MB.CreateBox('h3b', { width: 0.05, height: 0.09, depth: 0.24 }, scene), 0, 0.245, -0.015);
        m = BABYLON.Mesh.MergeMeshes([a, b], true, true) || a; m.name = part; break;
      }
      case 'sleeve': m = bake(MB.CreateCapsule(part, { height: 0.2, radius: 0.066, tessellation: 8, subdivisions: 1 }, scene), 0, -0.07, 0); break;
      case 'arm': m = bake(MB.CreateCapsule(part, { height: 0.26, radius: 0.05, tessellation: 8, subdivisions: 1 }, scene), 0, -0.16, 0); break;
      case 'forearm': m = bake(MB.CreateCapsule(part, { height: 0.28, radius: 0.044, tessellation: 8, subdivisions: 1 }, scene), 0, -0.13, 0); break;
      case 'hand': m = bake(MB.CreateSphere(part, { diameter: 0.1, segments: 6 }, scene), 0, -0.05, 0.01, 0.75, 1.15, 0.5); break;
      case 'thigh': m = bake(MB.CreateCapsule(part, { height: 0.5, radius: 0.085, tessellation: 8, subdivisions: 1 }, scene), 0, -0.22, 0); break;
      case 'shin': m = bake(MB.CreateCapsule(part, { height: 0.46, radius: 0.062, tessellation: 8, subdivisions: 1 }, scene), 0, -0.21, 0); break;
      case 'boot': m = bake(MB.CreateSphere(part, { diameter: 1, segments: 6 }, scene), 0, -0.035, 0.055, 0.115, 0.085, 0.28); break;
      case 'shadow': {
        m = MB.CreateDisc(part, { radius: 0.55, tessellation: 16 }, scene);
        m.rotation.x = Math.PI / 2; m.bakeCurrentTransformIntoVertices();
        break;
      }
      case 'ring': {
        m = MB.CreateTorus(part, { diameter: 1.05, thickness: 0.07, tessellation: 24 }, scene);
        break;
      }
      case 'arrow': {
        m = MB.CreateCylinder(part, { height: 0.32, diameterTop: 0.26, diameterBottom: 0, tessellation: 4 }, scene);
        break;
      }
      default: m = MB.CreateBox(part, { size: 0.1 }, scene);
    }
    m.isPickable = false;
    return m;
  }

  function source(scene, part, hex) {
    const key = part + '|' + hex;
    if (lib.src[key]) return lib.src[key];
    const m = buildPart(scene, part);
    m.material = material(scene, hex);
    m.position.y = -1000;
    lib.src[key] = m;
    return m;
  }

  function shadowSource(scene) {
    if (lib.shadow) return lib.shadow;
    const m = buildPart(scene, 'shadow');
    const tex = new BABYLON.DynamicTexture('shadowTex', { width: 64, height: 64 }, scene, true);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.6, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); tex.hasAlpha = true; tex.update();
    const mat = new BABYLON.StandardMaterial('shadowMat', scene);
    mat.diffuseTexture = tex; mat.useAlphaFromDiffuseTexture = true; mat.disableLighting = true; mat.emissiveColor = new BABYLON.Color3(0, 0, 0);
    mat.zOffset = -2; mat.backFaceCulling = false;
    m.material = mat; m.position.y = -1000;
    lib.shadow = m;
    return m;
  }

  const JOINTS = {
    // nome: [pai, x, y, z]
    hips: [null, 0, 0.98, 0], spine: ['hips', 0, 0.07, 0], chest: ['spine', 0, 0.33, 0], neck: ['chest', 0, 0.12, 0], head: ['neck', 0, 0.1, 0],
    shL: ['chest', -0.205, 0.08, 0], elL: ['shL', 0, -0.29, 0],
    shR: ['chest', 0.205, 0.08, 0], elR: ['shR', 0, -0.29, 0],
    hiL: ['hips', -0.1, -0.03, 0], knL: ['hiL', 0, -0.45, 0],
    hiR: ['hips', 0.1, -0.03, 0], knR: ['hiR', 0, -0.45, 0]
  };
  const ROT = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'shR', 'elR', 'hiL', 'knL', 'hiR', 'knR'];

  function ease(x) { x = U.clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  const Humanoid = {
    init(scene) {
      lib = { scene, mats: {}, src: {}, shadow: null, glb: null, count: 0 };
      return lib;
    },

    // kit: {shirt, sleeve, shorts, socks, boots, gloves}
    create(look, kit, opts) {
      if (FC.ModelLibrary.available && !(opts && opts.procedural)) { const g = Humanoid.createGLB(look, kit, opts); if (g) return g; }
      const scene = lib.scene;
      const id = ++lib.count;
      const root = new BABYLON.TransformNode('pl' + id, scene);
      const n = { root };
      for (const k of Object.keys(JOINTS)) {
        const j = JOINTS[k];
        const node = new BABYLON.TransformNode(k + id, scene);
        node.parent = j[0] ? n[j[0]] : root;
        node.position.set(j[1], j[2], j[3]);
        n[k] = node;
      }
      const r = { id, root, n, parts: [], phase: Math.random() * 6, look: Object.assign({}, look), kit: Object.assign({}, kit), hipY: JOINTS.hips[2], offR: 0, offY: 0, opts: opts || {} };
      Humanoid.dress(r);
      if (!(opts && opts.noShadow)) {
        const sh = shadowSource(scene).createInstance('sh' + id);
        sh.isPickable = false; sh.alwaysSelectAsActiveMesh = true; sh.doNotSyncBoundingInfo = true; r.shadow = sh;
      }
      Humanoid.setLook(r, look);
      return r;
    },

    dress(r) {
      if (r.glb) return Humanoid.tintGLB(r);
      const scene = lib.scene;
      for (const p of r.parts) p.dispose();
      r.parts = [];
      const k = r.kit, look = r.look || {};
      const skin = SKIN[look.skin | 0] || SKIN[1];
      const hairC = HAIR[look.hairColor | 0] || HAIR[0];
      const add = (part, hex, node, x, y, z) => {
        const inst = source(scene, part, hex).createInstance(part + r.id);
        inst.parent = r.n[node]; inst.position.set(x || 0, y || 0, z || 0); inst.isPickable = false;
        inst.alwaysSelectAsActiveMesh = true; inst.doNotSyncBoundingInfo = true;
        r.parts.push(inst); return inst;
      };
      add('shorts', k.shorts, 'hips');
      add('torso', k.shirt, 'spine');
      add('neck', skin, 'neck');
      add('head', skin, 'head');
      if (!lib.lowDetail || r.opts.detail) {
        add('eye', '#1a1a1a', 'head', -0.042, 0.13, 0.102);
        add('eye', '#1a1a1a', 'head', 0.042, 0.13, 0.102);
        add('nose', skin, 'head', 0, 0.1, 0.112);
      }
      add('hair' + ((look.hair | 0) % 4), (look.hair | 0) === 1 ? Humanoid.mix(hairC, skin, 0.35) : hairC, 'head');
      for (const s of ['L', 'R']) {
        add('sleeve', k.sleeve || k.shirt, 'sh' + s);
        add('arm', skin, 'sh' + s);
        add('forearm', skin, 'el' + s);
        add('hand', k.gloves || skin, 'el' + s, 0, -0.27, 0);
        add('thigh', skin, 'hi' + s);
        add('shin', k.socks, 'kn' + s);
        add('boot', k.boots || '#151515', 'kn' + s, 0, -0.43, 0);
      }
    },

    mix(a, b, t) {
      const x = U.hexToRgb(a), y = U.hexToRgb(b);
      const h = (v) => ('0' + Math.round(v * 255).toString(16)).slice(-2);
      return '#' + h(U.lerp(x[0], y[0], t)) + h(U.lerp(x[1], y[1], t)) + h(U.lerp(x[2], y[2], t));
    },

    setLook(r, look) {
      r.look = Object.assign({}, look);
      const s = (look.height || 1.8) / 1.8;
      r.root.scaling.set(s * 0.98, s, s * 0.98);
    },

    restyle(r, look, kit) {
      r.look = Object.assign({}, look); r.kit = Object.assign({}, kit);
      Humanoid.dress(r); Humanoid.setLook(r, look);
    },

    setVisible(r, v) {
      r.root.setEnabled(v);
      if (r.shadow) r.shadow.setEnabled(v);
    },

    dispose(r) {
      if (r.glb) { try { r.inst.inst.animationGroups.forEach((g) => g.dispose()); r.root.dispose(false, false); } catch (e) { /* */ } if (r.shadow) r.shadow.dispose(); return; }
      for (const p of r.parts) p.dispose();
      if (r.shadow) r.shadow.dispose();
      for (const k of Object.keys(JOINTS)) r.n[k].dispose();
      r.root.dispose();
    },

    // ---------------- animação procedural ----------------
    // st: {speed, dt, anim, turn, gkReady, holding, overhead, celebrating, time}
    pose(r, st) {
      if (r.glb) return Humanoid.poseGLB(r, st);
      const N = r.n;
      for (const k of ROT) N[k].rotation.set(0, 0, 0);
      N.hips.position.y = r.hipY;
      r.root.rotation.x = 0; r.root.rotation.z = 0;
      let offR = 0, offY = 0;
      const sp = st.speed || 0;
      const a = U.clamp(sp / 8.5, 0, 1);
      if (sp > 0.2) r.phase += sp * st.dt / (2 * (0.55 + sp * 0.105)) * Math.PI * 2;
      const ph = r.phase;
      const t = st.time || 0;
      // ---- locomoção ----
      if (sp > 0.2) {
        const sw = 0.28 + 0.62 * a;
        const s = Math.sin(ph), c = Math.cos(ph);
        N.hiL.rotation.x = -s * sw; N.hiR.rotation.x = s * sw;
        N.knL.rotation.x = 0.08 + (0.2 + 1.25 * a) * Math.max(0, c);
        N.knR.rotation.x = 0.08 + (0.2 + 1.25 * a) * Math.max(0, -c);
        N.shL.rotation.x = s * (0.22 + 0.62 * a); N.shR.rotation.x = -s * (0.22 + 0.62 * a);
        N.elL.rotation.x = -(0.3 + 1.05 * a); N.elR.rotation.x = -(0.3 + 1.05 * a);
        N.spine.rotation.x = 0.03 + 0.2 * a;
        N.spine.rotation.y = s * 0.14 * a;
        N.chest.rotation.y = -s * 0.1 * a;
        N.hips.position.y = r.hipY - 0.035 * a + Math.cos(ph * 2) * 0.028 * a;
        N.head.rotation.x = -0.12 * a;
      } else {
        const br = Math.sin(t * 1.8 + r.id) * 0.015;
        N.chest.rotation.x = br; N.head.rotation.x = -br;
        if (st.gkReady) {
          N.hiL.rotation.x = -0.32; N.hiR.rotation.x = -0.32; N.knL.rotation.x = 0.55; N.knR.rotation.x = 0.55;
          N.hips.position.y = r.hipY - 0.07; N.spine.rotation.x = 0.28; N.head.rotation.x = -0.25;
          N.shL.rotation.x = -0.6; N.shR.rotation.x = -0.6; N.elL.rotation.x = -0.7; N.elR.rotation.x = -0.7;
        } else { N.knL.rotation.x = 0.05; N.knR.rotation.x = 0.05; }
      }
      N.shL.rotation.z = (N.shL.rotation.z || 0) - 0.1 - 0.06 * a; N.shR.rotation.z = (N.shR.rotation.z || 0) + 0.1 + 0.06 * a;
      // inclinação nas curvas
      r.root.rotation.z = U.clamp(-(st.turn || 0) * 0.05 * a, -0.28, 0.28);
      if (st.holding) { N.shL.rotation.x = -1.2; N.shR.rotation.x = -1.2; N.elL.rotation.x = -0.9; N.elR.rotation.x = -0.9; N.shL.rotation.z = 0.25; N.shR.rotation.z = -0.25; }
      if (st.overhead) { N.shL.rotation.x = -2.95; N.shR.rotation.x = -2.95; N.elL.rotation.x = -1.0; N.elR.rotation.x = -1.0; N.shL.rotation.z = 0.15; N.shR.rotation.z = -0.15; }
      // ---- ações ----
      const an = st.anim;
      if (an) {
        const u = U.clamp(an.t / an.dur, 0, 1);
        switch (an.type) {
          case 'pass': case 'shoot': case 'longpass': {
            const h = an.hit != null ? U.clamp(an.hit / an.dur, 0.15, 0.7) : 0.35;
            const back = an.type === 'shoot' ? 0.85 : 0.6, fwd = an.type === 'shoot' ? -1.35 : an.type === 'longpass' ? -1.1 : -0.7;
            if (u < h) {
              const w = ease(u / h);
              N.hiR.rotation.x = U.lerp(N.hiR.rotation.x, back, w); N.knR.rotation.x = U.lerp(N.knR.rotation.x, 1.25, w);
              N.shL.rotation.z = -0.15 - 0.75 * w; N.shR.rotation.x = 0.4 * w;
              N.spine.rotation.x = U.lerp(N.spine.rotation.x, an.type === 'longpass' ? -0.12 : 0.05, w);
            } else {
              const f = (u - h) / (1 - h);
              const g = f < 0.45 ? ease(f / 0.45) : 1 - ease((f - 0.45) / 0.55) * 0.85;
              N.hiR.rotation.x = U.lerp(back, fwd, g); N.knR.rotation.x = U.lerp(1.25, 0.05, Math.min(1, f * 3));
              N.shL.rotation.z = -0.9 + 0.5 * f; N.shR.rotation.x = 0.4 - 0.8 * g;
              N.spine.rotation.x = an.type === 'longpass' ? -0.15 : 0.12 * g;
            }
            N.hiL.rotation.x = -0.1; N.knL.rotation.x = 0.25;
            break;
          }
          case 'header': {
            offY = Math.sin(Math.PI * u) * 0.42;
            N.spine.rotation.x = u < 0.5 ? -0.35 * (u / 0.5) : U.lerp(-0.35, 0.45, (u - 0.5) / 0.5);
            N.head.rotation.x = u < 0.5 ? -0.25 : 0.3;
            N.shL.rotation.x = -0.7; N.shR.rotation.x = -0.7; N.shL.rotation.z = -0.8; N.shR.rotation.z = 0.8;
            N.knL.rotation.x = 0.5 * Math.sin(Math.PI * u); N.knR.rotation.x = 0.7 * Math.sin(Math.PI * u);
            break;
          }
          case 'slide': {
            const e = ease(Math.min(1, u * 4)) * (1 - ease((u - 0.72) / 0.28));
            r.root.rotation.x = -1.05 * e;
            N.hiR.rotation.x = -1.0 * e; N.knR.rotation.x = 0.1;
            N.hiL.rotation.x = -0.2 * e; N.knL.rotation.x = 1.7 * e;
            N.shL.rotation.z = -1.1 * e; N.shR.rotation.z = 0.6 * e; N.spine.rotation.x = 0.35 * e;
            offY = -0.05 * e;
            break;
          }
          case 'tackle': {
            const e = Math.sin(Math.PI * u);
            N.hiR.rotation.x = -1.0 * e; N.knR.rotation.x = 0.15; N.spine.rotation.x = 0.3 * e; N.hiL.rotation.x = 0.2 * e; N.knL.rotation.x = 0.5 * e;
            N.shL.rotation.z = -0.6 * e; N.shR.rotation.x = 0.5 * e;
            break;
          }
          case 'dive': {
            const side = an.side || 1;
            const e = ease(Math.min(1, u / 0.32)) * (1 - ease((u - 0.78) / 0.22));
            r.root.rotation.z = -side * 1.3 * e;
            offR = side * 1.35 * e;
            offY = (an.high ? 0.7 : 0.35) * Math.sin(Math.PI * Math.min(1, u / 0.55)) * (u < 0.55 ? 1 : 0);
            N.shL.rotation.z = -2.75 * e; N.shR.rotation.z = 2.75 * e; N.elL.rotation.x = -0.1; N.elR.rotation.x = -0.1;
            N.hiL.rotation.z = -0.15 * e; N.hiR.rotation.z = 0.15 * e; N.knL.rotation.x = 0.3 * e; N.knR.rotation.x = 0.2 * e;
            break;
          }
          case 'catch': {
            const e = Math.sin(Math.PI * Math.min(1, u * 1.5)) * 0.5 + 0.5;
            N.shL.rotation.x = -1.35 * e; N.shR.rotation.x = -1.35 * e; N.elL.rotation.x = -0.5; N.elR.rotation.x = -0.5;
            N.shL.rotation.z = 0.2; N.shR.rotation.z = -0.2; N.spine.rotation.x = 0.25 * e; N.knL.rotation.x = 0.4; N.knR.rotation.x = 0.4;
            break;
          }
          case 'throw': {
            const ang = u < 0.55 ? U.lerp(-3.0, -3.55, ease(u / 0.55)) : U.lerp(-3.55, -1.9, ease((u - 0.55) / 0.45));
            N.shL.rotation.x = ang; N.shR.rotation.x = ang; N.elL.rotation.x = u < 0.55 ? -1.1 : -0.3; N.elR.rotation.x = u < 0.55 ? -1.1 : -0.3;
            N.spine.rotation.x = u < 0.55 ? -0.28 : U.lerp(-0.28, 0.25, (u - 0.55) / 0.45);
            N.shL.rotation.z = 0.12; N.shR.rotation.z = -0.12;
            break;
          }
          case 'gkthrow': {
            const ang = u < 0.5 ? U.lerp(-1.2, -3.6, ease(u / 0.5)) : U.lerp(-3.6, -1.4, ease((u - 0.5) / 0.5));
            N.shR.rotation.x = ang; N.elR.rotation.x = -0.25; N.spine.rotation.x = u < 0.5 ? -0.2 : 0.3; N.shL.rotation.x = -0.6;
            break;
          }
          case 'celebrate': {
            if (sp > 2) { N.shL.rotation.z = -1.45; N.shR.rotation.z = 1.45; N.shL.rotation.x = 0; N.shR.rotation.x = 0; N.elL.rotation.x = 0; N.elR.rotation.x = 0; }
            else {
              const w = Math.sin(t * 8) * 0.25;
              N.shL.rotation.z = -2.6 + w; N.shR.rotation.z = 2.6 - w; N.shL.rotation.x = 0; N.shR.rotation.x = 0; N.elL.rotation.x = -0.2; N.elR.rotation.x = -0.2;
              offY = Math.abs(Math.sin(t * 7)) * 0.25;
            }
            break;
          }
          case 'skill': {
            const side = an.side || 1;
            const e = Math.sin(Math.PI * 2 * u);
            N.hiL.rotation.z = side > 0 ? -0.45 * Math.max(0, e) : 0; N.hiR.rotation.z = side < 0 ? 0.45 * Math.max(0, e) : 0;
            N.hiL.rotation.x += -0.3 * Math.max(0, e); N.hiR.rotation.x += -0.3 * Math.max(0, -e);
            N.spine.rotation.z = -side * 0.22 * Math.sin(Math.PI * u);
            N.shL.rotation.z = -0.6; N.shR.rotation.z = 0.6;
            break;
          }
          case 'fall': {
            const e = ease(Math.min(1, u * 3)) * (1 - ease((u - 0.7) / 0.3));
            r.root.rotation.x = 1.25 * e;
            N.shL.rotation.x = -1.4 * e; N.shR.rotation.x = -1.4 * e; N.knL.rotation.x = 0.4 * e; N.knR.rotation.x = 0.6 * e;
            break;
          }
          default: break;
        }
      }
      r.offR = offR; r.offY = offY;
    }
  };

  // ---------------- adaptador para modelos GLB ----------------
  const GLB_ANIMS = {
    pass: ['pass', 'kick', 'chute'], shoot: ['shoot', 'shot', 'kick', 'chute'], longpass: ['long', 'kick', 'pass'], header: ['header', 'head', 'cabec'],
    slide: ['slide', 'carrinho', 'tackle'], tackle: ['tackle', 'desarme'], dive: ['dive', 'defesa', 'save'], catch: ['catch', 'defesa', 'idle'],
    throw: ['throw', 'lateral'], gkthrow: ['throw', 'reposi'], celebrate: ['celebr', 'comemor', 'cheer'], skill: ['dribble', 'drible', 'run'], fall: ['fall', 'queda']
  };
  Object.assign(Humanoid, {
    createGLB(look, kit, opts) {
      const id = ++lib.count;
      const inst = FC.ModelLibrary.instantiate('glb' + id);
      if (!inst || !inst.root) return null;
      const root = new BABYLON.TransformNode('plg' + id, lib.scene);
      inst.root.parent = root;
      const r = { glb: true, id, root, inst, groups: inst.groups, cur: null, n: {}, parts: inst.root.getChildMeshes ? inst.root.getChildMeshes() : [], look: Object.assign({}, look), kit: Object.assign({}, kit), offR: 0, offY: 0, phase: 0 };
      Humanoid.tintGLB(r);
      if (!(opts && opts.noShadow)) { const sh = shadowSource(lib.scene).createInstance('sh' + id); sh.isPickable = false; r.shadow = sh; }
      Humanoid.setLook(r, look);
      return r;
    },
    // pinta materiais chamados shirt/camisa, shorts/calcao, socks/meia, skin/pele
    tintGLB(r) {
      const col = (hex) => { const c = U.hexToRgb(hex); return new BABYLON.Color3(c[0], c[1], c[2]); };
      const skin = SKIN[(r.look && r.look.skin) | 0] || SKIN[1];
      for (const m of r.parts) {
        if (!m.material) continue;
        const n = (m.material.name || '').toLowerCase();
        let hex = null;
        if (/shirt|camisa|jersey/.test(n)) hex = r.kit.shirt; else if (/short|calcao|calção/.test(n)) hex = r.kit.shorts;
        else if (/sock|meia/.test(n)) hex = r.kit.socks; else if (/skin|pele/.test(n)) hex = skin;
        if (!hex) continue;
        if (!m._fcOwnMat) { m.material = m.material.clone(m.material.name + '_' + r.id); m._fcOwnMat = true; }
        if ('albedoColor' in m.material) m.material.albedoColor = col(hex); else m.material.diffuseColor = col(hex);
      }
    },
    poseGLB(r, st) {
      const g = r.groups; const keys = Object.keys(g);
      const find = (tokens) => { for (const t of tokens) { const k = keys.find((x) => x.indexOf(t) >= 0); if (k) return k; } return null; };
      let name, loop = true, ratio = 1;
      if (st.anim && GLB_ANIMS[st.anim.type]) { name = find(GLB_ANIMS[st.anim.type]); loop = st.anim.type === 'celebrate'; }
      if (!name) {
        const sp = st.speed || 0;
        name = sp < 0.25 ? find(['idle', 'parado']) : sp < 3 ? find(['walk', 'caminh']) : sp < 6.5 ? find(['run', 'corr']) : find(['sprint', 'run', 'corr']);
        ratio = sp < 0.25 ? 1 : U.clamp(sp / (sp < 3 ? 1.6 : sp < 6.5 ? 5 : 7.5), 0.5, 1.8);
      }
      if (name && name !== r.cur) {
        if (r.cur && g[r.cur]) g[r.cur].stop();
        g[name].start(loop, ratio);
        r.cur = name;
      } else if (name && g[name]) g[name].speedRatio = ratio;
      r.offR = 0; r.offY = 0;
    }
  });

  FC.Humanoid = Humanoid;

  // ---------------- Integração GLB (opcional) ----------------
  // Coloque assets/models/player.glb com esqueleto e animações nomeadas (Idle, Walk, Run, Kick, ...).
  FC.ModelLibrary = {
    available: false,
    container: null,
    async tryLoad(scene) {
      try {
        const file = FC.ASSETS && FC.ASSETS.playerModel;
        if (!file) return false;
        const okLoader = await FC.Loader.loadGLTFSupport();
        if (!okLoader) return false;
        this.container = await BABYLON.SceneLoader.LoadAssetContainerAsync('assets/models/', file, scene);
        this.available = !!(this.container && this.container.meshes.length);
        return this.available;
      } catch (e) { console.warn('Modelo GLB não carregado, usando modelo procedural.', e); return false; }
    },
    instantiate(name) {
      if (!this.available) return null;
      try {
        const inst = this.container.instantiateModelsToScene((n) => name + '_' + n, false);
        const groups = {};
        for (const g of inst.animationGroups) { g.stop(); groups[g.name.toLowerCase()] = g; }
        return { root: inst.rootNodes[0], groups, inst };
      } catch (e) { console.warn(e); return null; }
    }
  };
})(window.FC = window.FC || {});
