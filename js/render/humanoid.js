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
      case 'jaw': m = bake(MB.CreateSphere(part, { diameter: 0.2, segments: 10 }, scene), 0, 0.055, 0.025, 0.86, 0.62, 0.92); break;
      case 'nose': m = bake(MB.CreateSphere(part, { diameter: 0.04, segments: 4 }, scene), 0, 0, 0, 0.8, 1.2, 1); break;
      case 'hair0': m = bake(MB.CreateSphere(part, { diameter: 0.245, segments: 10 }, scene), 0, 0.165, -0.03, 0.98, 0.82, 1.05); break;
      case 'hair1': m = bake(MB.CreateSphere(part, { diameter: 0.236, segments: 10 }, scene), 0, 0.14, -0.022, 0.97, 0.9, 1.02); break;
      case 'hair2': m = bake(MB.CreateSphere(part, { diameter: 0.3, segments: 10 }, scene), 0, 0.17, -0.035, 1, 0.88, 1); break;
      case 'hair3': {
        const a = bake(MB.CreateSphere('h3a', { diameter: 0.236, segments: 10 }, scene), 0, 0.14, -0.022, 0.97, 0.9, 1.02);
        const b = bake(MB.CreateBox('h3b', { width: 0.05, height: 0.09, depth: 0.24 }, scene), 0, 0.245, -0.015);
        m = BABYLON.Mesh.MergeMeshes([a, b], true, true) || a; m.name = part; break;
      }
      case 'eyeW': m = bake(MB.CreateSphere(part, { diameter: 0.032, segments: 6 }, scene), 0, 0, 0, 1, 0.72, 0.5); break;
      case 'iris': m = bake(MB.CreateSphere(part, { diameter: 0.017, segments: 6 }, scene), 0, 0, 0, 1, 1, 0.5); break;
      case 'brow': m = bake(MB.CreateBox(part, { width: 0.05, height: 0.009, depth: 0.012 }, scene), 0, 0, 0); break;
      case 'mouth': m = bake(MB.CreateBox(part, { width: 0.05, height: 0.011, depth: 0.012 }, scene), 0, 0, 0); break;
      case 'ear': m = bake(MB.CreateSphere(part, { diameter: 0.062, segments: 6 }, scene), 0, 0, 0, 0.35, 1, 0.62); break;
      case 'stubble': m = bake(MB.CreateSphere(part, { diameter: 0.238, segments: 10 }, scene), 0, 0.068, 0.006, 0.97, 0.6, 1.02); break;
      case 'beardShort': m = bake(MB.CreateSphere(part, { diameter: 0.242, segments: 10 }, scene), 0, 0.06, 0.008, 0.98, 0.62, 1.04); break;
      case 'beardFull': m = bake(MB.CreateSphere(part, { diameter: 0.252, segments: 10 }, scene), 0, 0.045, 0.012, 1, 0.78, 1.08); break;
      case 'goatee': m = bake(MB.CreateSphere(part, { diameter: 0.05, segments: 6 }, scene), 0, 0, 0, 1, 1.3, 0.7); break;
      case 'moustache': m = bake(MB.CreateBox(part, { width: 0.07, height: 0.014, depth: 0.02 }, scene), 0, 0, 0); break;
      case 'hair4': {
        const a = bake(MB.CreateSphere('h4a', { diameter: 0.25, segments: 10 }, scene), 0, 0.15, -0.035, 1, 0.95, 1.06);
        m = a; m.name = part; break;
      }
      case 'hair5': {
        const a = bake(MB.CreateSphere('h5a', { diameter: 0.25, segments: 10 }, scene), 0, 0.15, -0.035, 1, 0.95, 1.06);
        const b = bake(MB.CreateBox('h5b', { width: 0.22, height: 0.27, depth: 0.07 }, scene), 0, 0.0, -0.085);
        m = BABYLON.Mesh.MergeMeshes([a, b], true, true) || a; m.name = part; break;
      }
      case 'hair6': {
        const a = bake(MB.CreateSphere('h6a', { diameter: 0.245, segments: 10 }, scene), 0, 0.165, -0.03, 0.98, 0.82, 1.05);
        const b = bake(MB.CreateCapsule('h6b', { height: 0.22, radius: 0.03, tessellation: 6, subdivisions: 1 }, scene), 0, 0.03, -0.14);
        m = BABYLON.Mesh.MergeMeshes([a, b], true, true) || a; m.name = part; break;
      }
      case 'hair8': {
        const a = bake(MB.CreateSphere('h8a', { diameter: 0.236, segments: 10 }, scene), 0, 0.14, -0.022, 0.97, 0.9, 1.02);
        const b = bake(MB.CreateSphere('h8b', { diameter: 0.085, segments: 8 }, scene), 0, 0.25, -0.07);
        m = BABYLON.Mesh.MergeMeshes([a, b], true, true) || a; m.name = part; break;
      }
      case 'hair9': {
        const a = bake(MB.CreateSphere('h9a', { diameter: 0.236, segments: 10 }, scene), 0, 0.14, -0.022, 0.97, 0.9, 1.02);
        const b = bake(MB.CreateBox('h9b', { width: 0.15, height: 0.07, depth: 0.12 }, scene), 0, 0.235, 0.045);
        m = BABYLON.Mesh.MergeMeshes([a, b], true, true) || a; m.name = part; break;
      }
      case 'sole': m = bake(MB.CreateBox(part, { width: 0.1, height: 0.022, depth: 0.27 }, scene), 0, -0.078, 0.055); break;
      case 'bootModern': m = bake(MB.CreateSphere(part, { diameter: 1, segments: 6 }, scene), 0, -0.04, 0.065, 0.1, 0.075, 0.3); break;
      case 'bootCollar': m = bake(MB.CreateCylinder(part, { height: 0.09, diameter: 0.125, tessellation: 10 }, scene), 0, 0.0, 0); break;
      case 'sockMid': m = bake(MB.CreateCapsule(part, { height: 0.3, radius: 0.064, tessellation: 8, subdivisions: 1 }, scene), 0, -0.28, 0); break;
      case 'sockLow': m = bake(MB.CreateCapsule(part, { height: 0.15, radius: 0.064, tessellation: 8, subdivisions: 1 }, scene), 0, -0.37, 0); break;
      case 'wrist': m = bake(MB.CreateCylinder(part, { height: 0.055, diameter: 0.1, tessellation: 10 }, scene), 0, 0, 0); break;
      case 'headband': m = bake(MB.CreateTorus(part, { diameter: 0.232, thickness: 0.028, tessellation: 18 }, scene), 0, 0, 0, 1, 1, 1.08); break;
      case 'armband': m = bake(MB.CreateCylinder(part, { height: 0.05, diameter: 0.122, tessellation: 10 }, scene), 0, 0, 0); break;
      case 'tape': m = bake(MB.CreateCylinder(part, { height: 0.028, diameter: 0.132, tessellation: 10 }, scene), 0, 0, 0); break;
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
    hips: [null, 0, 0.98, 0], spine: ['hips', 0, 0.07, 0], chest: ['spine', 0, 0.33, 0], neck: ['chest', 0, 0.12, 0], head: ['neck', 0, 0.1, 0], skull: ['head', 0, 0, 0],
    shL: ['chest', -0.205, 0.08, 0], elL: ['shL', 0, -0.29, 0],
    shR: ['chest', 0.205, 0.08, 0], elR: ['shR', 0, -0.29, 0],
    hiL: ['hips', -0.1, -0.03, 0], knL: ['hiL', 0, -0.45, 0],
    hiR: ['hips', 0.1, -0.03, 0], knR: ['hiR', 0, -0.45, 0]
  };
  const ROT = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'shR', 'elR', 'hiL', 'knL', 'hiR', 'knR'];

  function ease(x) { x = U.clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  // v8.0: queda e levantada em fases — cai amortecendo com as mãos, fica no chão, apoia as mãos e um joelho e levanta
  // u: progresso (0-1); lie: inclinação no chão (rad); tFall/tLie: fim da queda e fim do tempo deitada. Devolve o deslocamento vertical.
  function getUp(r, N, u, lie, tFall, tLie) {
    const tKneel = tLie + (1 - tLie) * 0.45;
    let rootX, kneel = 0, push = 0, stand = 0;
    if (u < tFall) { const k = ease(u / tFall); rootX = lie * k; N.shL.rotation.x = N.shR.rotation.x = -1.5 * k; N.elL.rotation.x = N.elR.rotation.x = -0.25; N.knL.rotation.x = N.knR.rotation.x = 0.35 * k; N.head.rotation.x = -0.4 * k; }
    else if (u < tLie) { rootX = lie; N.shL.rotation.x = N.shR.rotation.x = -1.25; N.elL.rotation.x = N.elR.rotation.x = -1.1; N.head.rotation.x = -0.35 + Math.sin(u * 30) * 0.02; N.knL.rotation.x = 0.3; N.knR.rotation.x = 0.45; }
    else if (u < tKneel) { push = ease((u - tLie) / (tKneel - tLie)); rootX = lie * Math.pow(1 - push, 1.6); kneel = push; }
    else { stand = ease((u - tKneel) / (1 - tKneel)); rootX = 0; kneel = 1 - stand; }
    r.root.rotation.x = rootX;
    if (kneel > 0 || push > 0) {
      // ajoelhada: quadril baixo, joelho esquerdo no chão, pé direito à frente, mãos empurrando o chão
      N.hips.position.y = r.hipY - 0.42 * kneel;
      N.hiL.rotation.x = -0.15 * kneel; N.knL.rotation.x = 1.75 * kneel;
      N.hiR.rotation.x = -1.25 * kneel; N.knR.rotation.x = 1.45 * kneel;
      N.spine.rotation.x = 0.55 * kneel; N.head.rotation.x = -0.3 * kneel;
      const arms = push > 0 && push < 1 ? 1 - push * 0.6 : 0.4 * (1 - stand);
      N.shL.rotation.x = N.shR.rotation.x = -0.9 * arms; N.elL.rotation.x = N.elR.rotation.x = -0.2 * arms;
    }
    return 0;
  }

  const Humanoid = {
    init(scene) {
      lib = { scene, mats: {}, src: {}, shadow: null, glb: null, count: 0 };
      return lib;
    },

    // kit: {shirt, sleeve, shorts, socks, boots, gloves}
    create(look, kit, opts) {
      // LOD por qualidade: no modo Baixo só o jogador do usuário usa o modelo GLB (os outros usam o corpo gerado, mais leve)
      // o modelo das jogadoras (~4 mil triângulos) é leve: todas as pessoas em campo usam o GLB em qualquer qualidade
      // v9.1: personagem própria da carreira (look.char; a partida pode forçar opts.char = null)
      const ch = opts && opts.char !== undefined ? opts.char : look && look.char;
      if (ch && FC.Characters && FC.Characters.isCustom(ch) && FC.Characters.ready(ch)) { const g = Humanoid.createGLB(look, kit, opts, ch); if (g) return g; }
      if (FC.ModelLibrary.available && !(opts && opts.procedural) && (FC.ModelLibrary.light || !lib.lowDetail || (opts && opts.detail))) { const g = Humanoid.createGLB(look, kit, opts); if (g) return g; }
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
      const k = r.kit, L = r.look = FC.Appearance.normalize(r.look);
      const AP = FC.Appearance;
      const skin = AP.SKIN[L.skin] || AP.SKIN[2];
      const hairC = AP.HAIR_COLORS[L.hairColor] || AP.HAIR_COLORS[0];
      const detail = !lib.lowDetail || r.opts.detail;
      const add = (part, hex, node, x, y, z, sx, sy, sz) => {
        const inst = source(scene, part, hex).createInstance(part + r.id);
        inst.parent = r.n[node]; inst.position.set(x || 0, y || 0, z || 0); inst.isPickable = false;
        if (sx) inst.scaling.set(sx, sy, sz);
        inst.alwaysSelectAsActiveMesh = true; inst.doNotSyncBoundingInfo = true;
        r.parts.push(inst); return inst;
      };
      // ---- corpo: proporções ----
      const B = Humanoid.bodyScales(L);
      B.shoulder *= 0.9; B.w *= 0.94;   // reserva procedural (sem o modelo GLB): silhueta feminina, ombros mais estreitos
      r.B = B;
      const N = r.n;
      N.hips.position.y = r.hipY = 0.98 * B.legs;
      N.chest.position.y = 0.33 * B.torso;
      N.shL.position.x = -0.205 * B.shoulder; N.shR.position.x = 0.205 * B.shoulder;
      N.knL.position.y = N.knR.position.y = -0.45 * B.legs;
      const fs = [[1, 1, 1], [1.07, 0.95, 1.04], [0.93, 1.1, 0.97], [1.07, 1, 1.02], [0.9, 1.03, 0.95]][L.face] || [1, 1, 1];
      N.skull.scaling.set(fs[0], fs[1], fs[2]);
      // ---- corpo contínuo com esqueleto (tronco, braços, mãos, pernas e uniforme pintado por região) ----
      FC.BodyMesh.build(r, scene, r.opts.detail ? 2 : lib.lowDetail ? 0 : 1);
      add('head', skin, 'skull');
      add('jaw', skin, 'skull', 0, 0, 0, [1, 1.1, 0.9, 1.08, 0.88][L.face] || 1, 1, 1);
      // ---- rosto ----
      if (detail) {
        const es = [[1, 1, 1], [1.2, 1.25, 1], [0.8, 0.8, 1], [1.18, 0.62, 1]][L.eyes] || [1, 1, 1];
        const eyeC = AP.EYE_COLORS[L.eyeColor] || AP.EYE_COLORS[0];
        for (const sx of [-1, 1]) {
          add('eyeW', '#f4f1ea', 'skull', sx * 0.042, 0.128, 0.1, es[0], es[1], es[2]);
          add('iris', eyeC, 'skull', sx * 0.042, 0.128, 0.108, es[0] * 0.95, es[1], 1);
          const bs = [[1, 0.6, 1], [1, 1, 1], [1.12, 1.7, 1.1], [1.05, 1, 1]][L.brows] || [1, 1, 1];
          const bw = add('brow', hairC, 'skull', sx * 0.043, 0.152 + (L.brows === 3 ? 0.004 : 0), 0.103, bs[0], bs[1], bs[2]);
          if (L.brows === 3) bw.rotation.z = -sx * 0.25; else if (L.eyes === 3) bw.rotation.z = -sx * 0.1;
          const ear = [[0.8, 0.8, 0.8], [1, 1, 1], [1.25, 1.25, 1.25], [1.1, 1.1, 1.1]][L.ears] || [1, 1, 1];
          const e = add('ear', skin, 'skull', sx * 0.112, 0.112, -0.005, ear[0], ear[1], ear[2]);
          if (L.ears === 3) e.rotation.y = sx * 0.55;
        }
        const ns = [[0.75, 0.8, 0.8], [1, 1, 1], [1.2, 1.3, 1.3], [1.45, 1, 1.05], [0.72, 1.15, 1.1]][L.nose] || [1, 1, 1];
        add('nose', skin, 'skull', 0, 0.1, 0.112, ns[0], ns[1], ns[2]);
        const ms = [[1, 0.6, 1], [1, 1, 1], [1.35, 1, 1], [1.1, 1.75, 1.25]][L.mouth] || [1, 1, 1];
        add('mouth', Humanoid.mix(skin, '#7a2e24', 0.55), 'skull', 0, 0.06, 0.104, ms[0], ms[1], ms[2]);
      }
      // ---- barba ----
      const beardC = L.beard === 1 ? Humanoid.mix(skin, hairC, 0.45) : hairC;
      if (L.beard === 1) add('stubble', beardC, 'skull');
      if (L.beard === 5) add('beardShort', beardC, 'skull');
      if (L.beard === 6) add('beardFull', beardC, 'skull');
      if (L.beard === 2 || L.beard === 4) add('goatee', beardC, 'skull', 0, 0.03, 0.1);
      if (L.beard === 3 || L.beard === 4) add('moustache', beardC, 'skull', 0, 0.077, 0.108);
      // ---- cabelo ----
      // penteados femininos (0 coque, 1 rabo de cavalo, 2 curto, 3 tranças) -> peças procedurais equivalentes
      add('hair' + ([8, 6, 4, 5][(L.hair | 0) % 4]), hairC, 'skull');
      if (L.headband) add('headband', L.headbandColor, 'skull', 0, 0.175, -0.01);
      for (const s of ['L', 'R']) {
        const footY = -0.43 * B.legs;
        add(L.bootModel === 1 ? 'bootModern' : 'boot', L.bootColor || '#151515', 'kn' + s, 0, footY, 0);
        add('sole', L.bootColor2 || '#f2f2f2', 'kn' + s, 0, footY, 0);
        if (L.bootModel === 2) add('bootCollar', L.bootColor || '#151515', 'kn' + s, 0, footY + 0.01, 0, B.calf, 1, B.calf);
      }
      Humanoid.backPlate(r);
      if (r.onDress) r.onDress(r);
    },

    // escalas do corpo a partir de altura, peso, tipo físico, musculatura e proporções
    bodyScales(L) {
      const bmi = L.weight / (L.height * L.height);
      const fat = U.clamp((bmi - 22) / 8, -0.5, 1);
      const build = [-0.08, 0, 0.04, 0.12][L.build] || 0;
      const mus = (L.muscle - 50) / 50;
      const w = 1 + fat * 0.16 + build + mus * 0.03;
      return {
        w, d: 1 + fat * 0.22 + build * 0.6,
        arm: 1 + mus * 0.16 + build * 0.9 + fat * 0.08, leg: 1 + mus * 0.12 + build * 0.8 + fat * 0.1, calf: 1 + mus * 0.08 + build * 0.5 + fat * 0.06,
        neck: 1 + build * 0.8 + mus * 0.08,
        legs: L.legs / 100, torso: L.torso / 100, shoulder: (L.shoulders / 100) * (1 + build * 0.6 + mus * 0.04)
      };
    },

    // nome e número nas costas (textura própria do jogador)
    backPlate(r) {
      if (r.back) { r.back.dispose(); r.back = null; }
      const o = r.opts;
      if (o.num == null || (lib.lowDetail && !o.detail)) return;
      const scene = lib.scene;
      const tex = new BABYLON.DynamicTexture('backT' + r.id, { width: 256, height: 256 }, scene, true);
      const ctx = tex.getContext();
      ctx.clearRect(0, 0, 256, 256);
      const rgb = U.hexToRgb(r.kit.shirt);
      const light = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 > 0.55;
      ctx.fillStyle = r.kit.num || (light ? '#141414' : '#ffffff');
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const name = String(o.backName || '').toUpperCase().slice(0, 14);
      if (name) { ctx.font = 'bold ' + (name.length > 9 ? 26 : 34) + 'px Arial, sans-serif'; ctx.fillText(name, 128, 40); }
      ctx.font = 'bold 150px Arial, sans-serif';
      ctx.fillText(String(o.num), 128, 156);
      tex.hasAlpha = true; tex.update();
      const mat = new BABYLON.StandardMaterial('backM' + r.id, scene);
      mat.diffuseTexture = tex; mat.specularColor = new BABYLON.Color3(0, 0, 0); mat.emissiveColor = new BABYLON.Color3(0.25, 0.25, 0.25);
      const pl = BABYLON.MeshBuilder.CreatePlane('back' + r.id, { width: 0.3, height: 0.3 }, scene);
      pl.material = mat; pl.parent = r.n.spine; pl.isPickable = false;
      pl.position.set(0, 0.27 * r.B.torso, -0.118 * r.B.d - 0.006);
      pl.rotation.y = 0; pl.alwaysSelectAsActiveMesh = true;
      r.back = pl;
    },

    mix(a, b, t) {
      const x = U.hexToRgb(a), y = U.hexToRgb(b);
      const h = (v) => ('0' + Math.round(v * 255).toString(16)).slice(-2);
      return '#' + h(U.lerp(x[0], y[0], t)) + h(U.lerp(x[1], y[1], t)) + h(U.lerp(x[2], y[2], t));
    },

    setLook(r, look) {
      if (!r.glb) r.look = FC.Appearance.normalize(Object.assign({}, r.look, look));
      else r.look = Object.assign({}, look);
      const B = r.B || { legs: 1, torso: 1 };
      const model = 0.98 * B.legs + 0.07 + 0.33 * B.torso + 0.22 + 0.25;
      const s = (r.look.height || 1.8) / model;
      r.root.scaling.set(s, s, s);
      // porte físico (largura) da jogadora no modelo GLB: peso, tipo físico e musculatura
      if (r.rt && r.rt.holderBase && r.femaleBase) {
        const Lk = FC.Appearance.normalize(r.look || {});
        const bw = U.clamp(0.93 + (Lk.weight - 55) / 25 * 0.1 + ([-0.03, 0, 0.02, 0.05][Lk.build] || 0) + (Lk.muscle - 50) / 100 * 0.04, 0.88, 1.12);
        const h = r.rt.holder.scaling, b0 = r.rt.holderBase; h.x = b0.x * bw; h.z = b0.z * bw;
      }
    },

    restyle(r, look, kit, opts) {
      r.look = Object.assign({}, look); r.kit = Object.assign({}, kit);
      if (opts) Object.assign(r.opts, opts);
      Humanoid.dress(r); Humanoid.setLook(r, r.look);
    },

    setVisible(r, v) {
      r.root.setEnabled(v);
      if (r.shadow) r.shadow.setEnabled(v);
    },

    dispose(r) {
      FC.BodyMesh.dispose(r);
      if (r.back) { try { r.back.material.diffuseTexture.dispose(); r.back.material.dispose(); r.back.dispose(); } catch (e) { /* */ } }
      if (r.glb) { try { r.inst.inst.animationGroups.forEach((g) => g.dispose()); (r.inst.inst.skeletons || []).forEach((k) => k.dispose()); if (FC.Female) FC.Female.clearExtras(r); r.root.dispose(false, false); } catch (e) { /* */ } if (r.shadow) r.shadow.dispose(); r.clip = null; return; }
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
      r.footYawL = 0; r.footYawR = 0;
      let offR = 0, offY = 0;
      const sp = st.speed || 0;
      const a = U.clamp(sp / 8.5, 0, 1);
      if (sp > 0.2) r.phase += sp * st.dt / (2 * (0.55 + sp * 0.105)) * Math.PI * 2;
      const ph = r.phase;
      const t = st.time || 0;
      // ---- locomoção ----
      if (sp > 0.15 && FC.AnimLib) {
        FC.AnimLib.gait(r, N, st);
      } else {
        const br = Math.sin(t * 1.8 + r.id) * 0.015;
        N.chest.rotation.x = br; N.head.rotation.x = -br;
        if (st.gkReady) {
          N.hiL.rotation.x = -0.32; N.hiR.rotation.x = -0.32; N.knL.rotation.x = 0.55; N.knR.rotation.x = 0.55;
          N.hips.position.y = r.hipY - 0.07; N.spine.rotation.x = 0.28; N.head.rotation.x = -0.25;
          N.shL.rotation.x = -0.6; N.shR.rotation.x = -0.6; N.elL.rotation.x = -0.7; N.elR.rotation.x = -0.7;
        } else { N.knL.rotation.x = 0.05; N.knR.rotation.x = 0.05; }
      }
      if (sp <= 0.15) { N.shL.rotation.z = (N.shL.rotation.z || 0) - 0.1; N.shR.rotation.z = (N.shR.rotation.z || 0) + 0.1; }
      // inclinação nas curvas
      r.root.rotation.z = U.clamp(-(st.turn || 0) * 0.05 * a, -0.28, 0.28);
      // movimento lateral, aceleração/freada, marcação e proteção da bola
      if (FC.AnimLib) FC.AnimLib.locomotion(r, N, st, a);
      // v8.0: giro de corpo (o tronco e a cabeça puxam a virada) e olhar acompanhando a bola
      const tr = U.clamp(st.turn || 0, -6, 6);
      if (Math.abs(tr) > 0.4) { N.chest.rotation.y += U.clamp(tr * 0.055, -0.3, 0.3); N.head.rotation.y += U.clamp(tr * 0.07, -0.35, 0.35); if (sp < 3) N.spine.rotation.z += U.clamp(-tr * 0.025, -0.12, 0.12); }
      if (st.look != null && !st.anim) {
        const ly = U.clamp(st.look, -1.3, 1.3);
        r._look = r._look == null ? ly : r._look + (ly - r._look) * Math.min(1, (st.dt || 0.016) * 6);
        N.head.rotation.y += U.clamp(r._look * 0.55, -0.75, 0.75); N.neck.rotation.y += U.clamp(r._look * 0.25, -0.35, 0.35);
        N.chest.rotation.y += U.clamp(r._look * 0.08, -0.12, 0.12);
      }
      if (st.holding) { N.shL.rotation.x = -1.2; N.shR.rotation.x = -1.2; N.elL.rotation.x = -0.9; N.elR.rotation.x = -0.9; N.shL.rotation.z = 0.25; N.shR.rotation.z = -0.25; }
      if (st.overhead) { N.shL.rotation.x = -2.95; N.shR.rotation.x = -2.95; N.elL.rotation.x = -1.0; N.elR.rotation.x = -1.0; N.shL.rotation.z = 0.15; N.shR.rotation.z = -0.15; }
      // ---- ações ----
      const an = st.anim;
      if (an) {
        const u = U.clamp(an.t / an.dur, 0, 1);
        switch (an.type) {
          case 'pass': case 'shoot': case 'longpass': {
            const lf = r.look && r.look.foot === 'E';
            const H1 = lf ? N.hiL : N.hiR, K1 = lf ? N.knL : N.knR, H2 = lf ? N.hiR : N.hiL, K2 = lf ? N.knR : N.knL;
            const A1 = lf ? N.shR : N.shL, A2 = lf ? N.shL : N.shR, sg = lf ? -1 : 1;
            const h = an.hit != null ? U.clamp(an.hit / an.dur, 0.15, 0.7) : 0.35;
            // v8.0: a força muda o gesto — chute colocado (parte interna, pouco balanço) x chute forte (peito do pé, balanço amplo,
            // impulso no fim); passe curto de parte interna com o pé virado; lançamento com o corpo para trás
            const pw = an.power == null ? 0.5 : U.clamp(an.power, 0, 1);
            const shot = an.type === 'shoot', longp = an.type === 'longpass', placed = shot && pw < 0.4, sideF = !shot && !longp;
            const back = shot ? 0.62 + 0.5 * pw : longp ? 0.85 : 0.45, fwd = shot ? -(0.95 + 0.65 * pw) : longp ? -1.2 : -0.6;
            const kneeB = shot ? 1.1 + 0.35 * pw : 1.15;
            const footOut = sideF || placed ? sg * (placed ? 0.75 : 1.0) : 0;
            const setOut = (v) => { if (lf) r.footYawL = v; else r.footYawR = v; };
            if (u < h) {
              const w = ease(u / h);
              H1.rotation.x = U.lerp(H1.rotation.x, back, w); K1.rotation.x = U.lerp(K1.rotation.x, kneeB, w);
              A1.rotation.z = sg * (-0.15 - (0.55 + 0.4 * pw) * w); A2.rotation.x = 0.4 * w;
              N.spine.rotation.x = U.lerp(N.spine.rotation.x, longp ? -0.12 : shot ? 0.04 + 0.08 * pw : 0.06, w);
              N.chest.rotation.y = -sg * (shot ? 0.15 + 0.15 * pw : 0.12) * w;      // ombros abrem na preparação
              if (footOut) { setOut(footOut * w); H1.rotation.z = sg * -0.12 * w; }
            } else {
              const f = (u - h) / (1 - h);
              const g = f < 0.45 ? ease(f / 0.45) : 1 - ease((f - 0.45) / 0.55) * 0.85;
              H1.rotation.x = U.lerp(back, fwd, g); K1.rotation.x = U.lerp(kneeB, 0.05, Math.min(1, f * 3));
              A1.rotation.z = sg * (-(0.7 + 0.4 * pw) + 0.5 * f); A2.rotation.x = 0.4 - 0.8 * g;
              N.spine.rotation.x = longp ? -0.15 : shot ? (0.1 + 0.12 * pw) * g : 0.1 * g;
              N.chest.rotation.y = sg * (shot ? 0.2 + 0.2 * pw : 0.1) * g;          // o tronco gira junto com a perna
              if (footOut) { setOut(footOut * Math.max(1 - Math.min(1, f * 1.6), 0.3)); H1.rotation.z = sg * -0.12; }
              if (shot && pw > 0.6) offY = 0.08 * (pw - 0.4) * Math.sin(Math.PI * U.clamp((f - 0.1) / 0.6, 0, 1));
            }
            if ((st.speed || 0) < 2.5) { H2.rotation.x = -0.1; K2.rotation.x = 0.25; }   // em movimento a perna de apoio segue a passada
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
            // v8.0: no fim do carrinho, levanta com a perna dobrada (sem "deslizar" de volta em pé)
            if (u > 0.72) { const k = ease((u - 0.72) / 0.28), q = Math.sin(Math.PI * k); N.hips.position.y = r.hipY - 0.3 * (1 - k); N.knL.rotation.x = Math.max(N.knL.rotation.x, 1.4 * (1 - k)); N.hiL.rotation.x = Math.min(N.hiL.rotation.x, -0.8 * (1 - k)); N.knR.rotation.x = 0.5 * q; N.spine.rotation.x += 0.3 * q; }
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
            // v8.0: depois do mergulho a goleira levanta apoiando um joelho
            if (u > 0.74) { const k = Math.sin(Math.PI * U.clamp((u - 0.74) / 0.26, 0, 1)); N.hips.position.y = r.hipY - 0.3 * k; N.knL.rotation.x = 1.3 * k; N.hiR.rotation.x = -0.9 * k; N.knR.rotation.x = 1.0 * k; N.spine.rotation.x = 0.35 * k; }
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
            // v8.0: cai para a frente amortecendo com as mãos, fica no chão um instante e levanta apoiando um joelho
            offY = getUp(r, N, u, 1.32, 0.28, 0.5);
            break;
          }
          case 'slip': {   // escorregão no gramado molhado: pé escapa, cai sentado e levanta
            const e = ease(Math.min(1, u * 4)) * (1 - ease((u - 0.62) / 0.38));
            const sd = an.side || 1;
            r.root.rotation.x = -1.05 * e; r.root.rotation.z = 0.12 * sd * e;
            offY = -0.05 * e;
            N.hiL.rotation.x = -1.15 * e * (sd > 0 ? 1 : 0.7); N.hiR.rotation.x = -1.15 * e * (sd > 0 ? 0.7 : 1);
            N.knL.rotation.x = 0.5 * e; N.knR.rotation.x = 0.35 * e;
            N.shL.rotation.set(-0.5 * e, 0, -1.25 * e); N.shR.rotation.set(-0.5 * e, 0, 1.25 * e);
            N.elL.rotation.x = -0.4 * e; N.elR.rotation.x = -0.4 * e;
            N.spine.rotation.x = 0.35 * e; N.neck.rotation.x = 0.4 * e;
            break;
          }
          default: {
            const o = FC.AnimLib ? FC.AnimLib.action(r, N, an, u, st, a) : null;
            if (o) {
              offR = o.offR; offY = o.offY;
              if (o.rootX != null) r.root.rotation.x = o.rootX;
              if (o.rootZ != null) r.root.rotation.z = o.rootZ;
            }
          }
        }
        // pé encontra a bola no instante do chute (IK de duas articulações)
        if (FC.AnimLib) FC.AnimLib.kickIK(r, N, an, u, st);
      }
      // transição suave quando a animação muda
      if (FC.AnimLib) FC.AnimLib.blend(r, N, st);
      r.offR = offR; r.offY = offY;
    }
  };

  // ---------------- adaptador para modelos GLB ----------------
  const GLB_ANIMS = {
    pass: ['pass', 'kick', 'chute'], shoot: ['shoot', 'shot', 'kick', 'chute'], longpass: ['long', 'kick', 'pass'], header: ['header', 'head', 'cabec'],
    slide: ['slide', 'carrinho', 'tackle'], tackle: ['tackle', 'desarme'], dive: ['dive', 'defesa', 'save'], catch: ['catch', 'defesa', 'idle'],
    throw: ['throw', 'lateral'], gkthrow: ['throw', 'reposi'], celebrate: ['celebr', 'comemor', 'cheer'], skill: ['dribble', 'drible', 'run'], fall: ['fall', 'queda']
  };
  // ---------------- retargeting: animações do jogo em qualquer GLB com esqueleto humano ----------------
  // nomes aceitos (Mixamo, Unreal, Blender/Rigify e variações); o prefixo "mixamorig:" etc. é ignorado
  const RT_NAMES = {
    Hips: ['hips', 'pelvis', 'root_hips'], Spine: ['spine', 'spine_01', 'spine01'], Spine1: ['spine1', 'spine_02', 'spine02', 'chest'], Spine2: ['spine2', 'spine_03', 'spine03', 'upperchest', 'upper_chest'],
    Neck: ['neck', 'neck_01'], Head: ['head'], HeadTop: ['headtop_end', 'head_end', 'headtop'],
    LeftArm: ['leftarm', 'upperarm_l', 'upper_arm.l', 'l_upperarm', 'arm_l', 'leftupperarm', 'lupperarm'], LeftForeArm: ['leftforearm', 'lowerarm_l', 'forearm.l', 'l_forearm', 'forearm_l', 'leftlowerarm', 'lforearm'], LeftHand: ['lefthand', 'hand_l', 'hand.l', 'l_hand', 'lhand'],
    RightArm: ['rightarm', 'upperarm_r', 'upper_arm.r', 'r_upperarm', 'arm_r', 'rightupperarm', 'rupperarm'], RightForeArm: ['rightforearm', 'lowerarm_r', 'forearm.r', 'r_forearm', 'forearm_r', 'rightlowerarm', 'rforearm'], RightHand: ['righthand', 'hand_r', 'hand.r', 'r_hand', 'rhand'],
    LeftUpLeg: ['leftupleg', 'thigh_l', 'thigh.l', 'l_thigh', 'leftupperleg', 'lthigh'], LeftLeg: ['leftleg', 'calf_l', 'shin.l', 'l_calf', 'leftlowerleg', 'lcalf'], LeftFoot: ['leftfoot', 'foot_l', 'foot.l', 'l_foot', 'lfoot'],
    RightUpLeg: ['rightupleg', 'thigh_r', 'thigh.r', 'r_thigh', 'rightupperleg', 'rthigh'], RightLeg: ['rightleg', 'calf_r', 'shin.r', 'r_calf', 'rightlowerleg', 'rcalf'], RightFoot: ['rightfoot', 'foot_r', 'foot.r', 'r_foot', 'rfoot'],
    LeftToe: ['lefttoebase', 'toe_l', 'toes.l', 'ltoe0', 'l_toe'], RightToe: ['righttoebase', 'toe_r', 'toes.r', 'rtoe0', 'r_toe'],
    LeftEye: ['lefteye', 'eye_l', 'eye.l', 'leye'], RightEye: ['righteye', 'eye_r', 'eye.r', 'reye']
  };
  // osso -> [filho para direção, articulação procedural de origem, destino (ou deslocamento no nó de origem)]
  const RT_CHAIN = [
    ['Spine', 'Spine1|Spine2|Neck', 'spine', 'chest'], ['Spine1', 'Spine2|Neck', 'spine', 'chest'], ['Spine2', 'Neck', 'chest', 'neck'],
    ['Neck', 'Head', 'neck', 'head'], ['Head', 'HeadTop', 'head', [0, 0.2, 0]],
    ['LeftArm', 'LeftForeArm', 'shL', 'elL'], ['LeftForeArm', 'LeftHand', 'elL', [0, -0.27, 0]],
    ['RightArm', 'RightForeArm', 'shR', 'elR'], ['RightForeArm', 'RightHand', 'elR', [0, -0.27, 0]],
    ['LeftUpLeg', 'LeftLeg', 'hiL', 'knL'], ['LeftLeg', 'LeftFoot', 'knL', [0, -0.43, 0]],
    ['RightUpLeg', 'RightLeg', 'hiR', 'knR'], ['RightLeg', 'RightFoot', 'knR', [0, -0.43, 0]]
  ];
  const canon = (name) => String(name || '').toLowerCase().replace(/^.*[:|]/, '').replace(/^(glb|chr)\d+_/, '').replace(/^(mixamorig|bip01|bip|armature|def)[_ .-]?/, '').replace(/\s+/g, '');
  const Retarget = {
    find(nodes) {
      const map = {};
      for (const nd of nodes) {
        const c = canon(nd.name);
        for (const k in RT_NAMES) if (!map[k] && RT_NAMES[k].indexOf(c) >= 0) map[k] = nd;
      }
      const need = ['Hips', 'Spine', 'Head', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'];
      return need.every((k) => map[k]) ? map : null;
    },
    // prepara: alinha a frente do modelo com a do jogo, normaliza a altura e guarda a pose de repouso
    setup(r, map) {
      const V3 = BABYLON.Vector3, Q = BABYLON.Quaternion;
      const glbRoot = r.inst.root;
      const wp = (n) => { n.computeWorldMatrix(true); return n.getAbsolutePosition().clone(); };
      r.root.computeWorldMatrix(true);
      // frente: o lado direito do modelo deve ficar em +x (como no jogo)
      const right = wp(map.RightArm).subtract(wp(map.LeftArm));
      const yaw = Math.atan2(right.z, right.x);
      const holder = new BABYLON.TransformNode('rtHold' + r.id, lib.scene);
      holder.parent = r.root; glbRoot.parent = holder;
      holder.rotation.y = yaw;
      // altura: do pé à cabeça = 1,85 (mesma escala do modelo do jogo)
      const top = map.HeadTop ? wp(map.HeadTop).y : wp(map.Head).y + 0.12 * Math.abs(wp(map.Head).y - wp(map.Hips).y) / 0.6;
      // distância do osso do pé até a sola: medida na malha com pele (uma vez por modelo); sem malha, 6 cm
      const footBone = Math.min(wp(map.LeftFoot || map.LeftLeg).y, wp(map.RightFoot || map.RightLeg).y);
      let gap = 0.06;
      const ML = r.modelInfo || FC.ModelLibrary;
      if (ML && ML.soleRatio == null) {
        ML.soleRatio = -1;
        try {
          const sk = (r.parts || []).find((q) => q.skeleton && q.getTotalVertices() > 0);
          if (sk) {
            sk.skeleton.prepare(); sk.computeWorldMatrix(true);
            const pd = sk.getPositionData(true), W = sk.getWorldMatrix(); let mn = Infinity; const v = new V3();
            for (let i = 0; i < pd.length; i += 3) { V3.TransformCoordinatesFromFloatsToRef(pd[i], pd[i + 1], pd[i + 2], W, v); if (v.y < mn) mn = v.y; }
            if (isFinite(mn) && footBone - mn > 0 && footBone - mn < (top - footBone) * 0.25) ML.soleRatio = (footBone - mn) / (top - footBone);
          }
        } catch (e) { /* mantém 6 cm */ }
      }
      if (ML && ML.soleRatio > 0) gap = ML.soleRatio * (top - footBone);
      const foot = footBone - gap;
      const h = Math.max(0.2, top - foot);
      const sc = 1.85 / h;
      holder.scaling.set(sc, sc, sc);
      holder.computeWorldMatrix(true);
      const footAfter = Math.min(wp(map.LeftFoot || map.LeftLeg).y, wp(map.RightFoot || map.RightLeg).y) - gap * sc;
      holder.position.y = -(footAfter - r.root.getAbsolutePosition().y) / (r.root.scaling.y || 1);
      // pose de repouso de cada osso usado
      const rest = [];
      for (const [bn, kids, pa, pb] of RT_CHAIN) {
        const node = map[bn]; if (!node) continue;
        if (!node.rotationQuaternion) node.rotationQuaternion = Q.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
        let child = null; for (const k of kids.split('|')) if (map[k]) { child = map[k]; break; }
        let c, pbx = pb;
        // cabeça sem osso no topo (modelos sem HeadTop_End): usa o meio dos olhos como referência de direção
        if (bn === 'Head' && !map.HeadTop && map.LeftEye && map.RightEye) {
          const inv0 = node.computeWorldMatrix(true).clone().invert();
          const mid = wp(map.LeftEye).add(wp(map.RightEye)).scale(0.5);
          c = V3.TransformCoordinates(mid, inv0);
          // o mesmo ponto no esqueleto do jogo (em relação ao pescoço/cabeça, de frente para +z)
          const hd = wp(node), up = mid.subtract(hd);
          const hs = Math.abs(wp(map.Head).y - wp(map.Hips).y) || 1;
          pbx = [0, up.y / hs * 0.6 * 1.0, Math.hypot(up.x, up.z) / hs * 0.6];
          rest.push({ node, R0: node.rotationQuaternion.clone(), c: c.normalize(), pa, pb: pbx });
          continue;
        }
        if (child && child.parent === node) c = child.position.clone();
        else if (child) { const inv = node.computeWorldMatrix(true).clone().invert(); c = V3.TransformCoordinates(wp(child), inv); }
        else c = new V3(0, 0.1, 0);
        if (c.length() < 1e-5) c = new V3(0, 0.1, 0);
        rest.push({ node, R0: node.rotationQuaternion.clone(), c: c.normalize(), pa, pb });
      }
      r.rt = { map, rest, holder, tmpQ: new Q(), tmpQ2: new Q(), tmpV: new V3(), tmpS: new V3(), tmpP: new V3() };
      // v8.0: a cabeça recebe a orientação completa (girar, inclinar e virar), não só a direção — antes, virar o rosto
      // para o lado aparecia como pescoço torto (a direção sozinha não define a torção)
      const headNode = map.Head;
      if (headNode) {
        const Wh = headNode.computeWorldMatrix(true).clone(), Wr = r.root.computeWorldMatrix(true).clone();
        r.rt.head = { node: headNode, A0: Wh.multiply(Wr.clone().invert()) };
      }
      // bacia: guarda a pose de repouso para receber altura, inclinação e giro da bacia procedural
      const hips = map.Hips;
      if (hips) {
        if (!hips.rotationQuaternion) hips.rotationQuaternion = Q.FromEulerAngles(hips.rotation.x, hips.rotation.y, hips.rotation.z);
        r.rt.hips = { node: hips, P0: hips.position.clone(), R0: hips.rotationQuaternion.clone() };
      }
      // pés: ficam paralelos ao chão (o calcanhar segue a perna, a ponta aponta para a frente)
      r.rt.feet = [];
      for (const [f, t] of [['LeftFoot', 'LeftToe'], ['RightFoot', 'RightToe']]) {
        const fn = map[f], tn = map[t]; if (!fn || !tn) continue;
        if (!fn.rotationQuaternion) fn.rotationQuaternion = Q.FromEulerAngles(fn.rotation.x, fn.rotation.y, fn.rotation.z);
        const inv = fn.computeWorldMatrix(true).clone().invert();
        const c = V3.TransformCoordinates(wp(tn), inv).normalize();
        const restW = wp(tn).subtract(wp(fn));
        r.rt.feet.push({ node: fn, R0: fn.rotationQuaternion.clone(), c, pitch: Math.atan2(restW.y, Math.hypot(restW.x, restW.z)), side: f === 'LeftFoot' ? 'L' : 'R',
          h0: (wp(fn).y - r.root.getAbsolutePosition().y) / (r.root.scaling.y || 1) });
      }
    },
    // aplica a pose procedural (já calculada em r.proc) ao esqueleto do GLB
    apply(r) {
      const V3 = BABYLON.Vector3, Q = BABYLON.Quaternion;
      const P = r.proc.n, rt = r.rt;
      r.root.computeWorldMatrix(true);
      for (const k of ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'shR', 'elR', 'hiL', 'knL', 'hiR', 'knR']) P[k].computeWorldMatrix(true);
      // bacia: deslocamento e rotação da bacia procedural (agachar, pular, inclinar, girar)
      if (rt.hips) {
        const H = rt.hips, hp = P.hips, par = H.node.parent;
        const Pw = par.computeWorldMatrix(true), Rw = r.root.getWorldMatrix();
        const d = new V3(hp.position.x, hp.position.y - r.proc.hipY, hp.position.z);
        const dw = V3.TransformNormal(d, Rw);
        const dl = V3.TransformNormal(dw, Pw.clone().invert());
        H.node.position.copyFrom(H.P0.add(dl));
        // rotação: conjuga a rotação local da bacia procedural pelo espaço do pai do osso
        const M = BABYLON.Matrix, rot = (m) => { const o = m.clone(); o.setTranslationFromFloats(0, 0, 0); return o; };
        const Rr = rot(Rw), Rh = M.RotationYawPitchRoll(hp.rotation.y, hp.rotation.x, hp.rotation.z);
        const Rworld = Rr.clone().invert().multiply(Rh).multiply(Rr);          // giro da bacia em coordenadas de mundo
        const Pr = rot(Pw);
        const D = Pr.multiply(Rworld).multiply(Pr.clone().invert());          // o mesmo giro no espaço do pai
        const L0 = new M(); M.FromQuaternionToRef(H.R0, L0);
        const Ln = L0.multiply(D);
        const sx = Math.hypot(Ln.m[0], Ln.m[1], Ln.m[2]) || 1;
        const Q2 = new Q(); try { Q.FromRotationMatrixToRef(Ln.scale ? Ln : Ln, Q2); H.node.rotationQuaternion.copyFrom(Q2.normalize()); } catch (e) { /* */ }
        H.node.computeWorldMatrix(true);
      }
      for (const e of rt.rest) {
        if (rt.head && e.node === rt.head.node) continue;
        const a = P[e.pa].getAbsolutePosition();
        const b = Array.isArray(e.pb) ? V3.TransformCoordinates(new V3(e.pb[0], e.pb[1], e.pb[2]), P[e.pa].getWorldMatrix()) : P[e.pb].getAbsolutePosition();
        const t = b.subtract(a); if (t.length() < 1e-6) continue; t.normalize();
        // direção desejada no espaço do pai (funciona mesmo com espelhamento na raiz do GLB)
        const parent = e.node.parent;
        const inv = parent ? parent.computeWorldMatrix(true).clone().invert() : BABYLON.Matrix.Identity();
        const tl = V3.TransformNormal(t, inv).normalize();
        const v = e.c.rotateByQuaternionToRef(e.R0, rt.tmpV).normalize();
        const Qd = Q.FromUnitVectorsToRef(v, tl, rt.tmpQ2);
        // v8.0: ordem correta — primeiro a rotação de repouso (leva o osso à direção de repouso no espaço do pai),
        // depois a correção Qd (no espaço do pai). Antes estava invertida: braços e pernas saíam alguns graus tortos,
        // e muito tortos em poses grandes (ajoelhar, carrinho, mergulho)
        e.node.rotationQuaternion.copyFrom(Qd.multiply(e.R0));
        e.node.computeWorldMatrix(true);
      }
      if (rt.head) {
        const M = BABYLON.Matrix, Hd = rt.head;
        const Wr = r.root.getWorldMatrix(), Wri = Wr.clone().invert();
        const D = P.head.getWorldMatrix().multiply(Wri); D.setTranslationFromFloats(0, 0, 0);
        // a escala da raiz entra na matriz relativa: normaliza para rotação pura
        const sx = Math.hypot(D.m[0], D.m[1], D.m[2]) || 1;
        for (let i = 0; i < 11; i++) if (i % 4 !== 3) D.m[i] /= sx;
        D.markAsUpdated && D.markAsUpdated();
        const desired = Hd.A0.multiply(D).multiply(Wr);
        const parentW = Hd.node.parent.computeWorldMatrix(true);
        const local = desired.multiply(parentW.clone().invert());
        const sc = new V3(), q = new Q(), tr = new V3();
        if (local.decompose(sc, q, tr)) Hd.node.rotationQuaternion.copyFrom(q.normalize());
        Hd.node.computeWorldMatrix(true);
      }
      // pés: no chão ficam paralelos ao gramado (sem atravessar nem flutuar); no ar seguem a canela naturalmente
      // (ponta para baixo na saída do passo e no chute); o pé pode girar para fora no passe de parte interna (v8.0)
      if (rt.feet && rt.feet.length) {
        const W = r.root.getWorldMatrix();
        const sc = r.root.scaling.y || 1;
        for (const f of rt.feet) {
          const parent = f.node.parent;
          const yaw = (f.side === 'L' ? r.proc.footYawL : r.proc.footYawR) || 0;
          const fw = V3.TransformNormal(new V3(Math.sin(yaw), 0, Math.cos(yaw)), W); fw.y = 0; fw.normalize();
          const t = new V3(fw.x * Math.cos(f.pitch), Math.sin(f.pitch), fw.z * Math.cos(f.pitch)).normalize();
          f.node.rotationQuaternion.copyFrom(f.R0);
          const inv = parent.computeWorldMatrix(true).clone().invert();
          const tl = V3.TransformNormal(t, inv).normalize();
          const v = f.c.rotateByQuaternionToRef(f.R0, rt.tmpV).normalize();
          const flat = Q.FromUnitVectorsToRef(v, tl, rt.tmpQ2).multiply(f.R0);
          // altura do tornozelo acima do gramado: perto do chão = pé plano; levantado = orientação natural da perna
          f.node.computeWorldMatrix(true);
          const lift = (f.node.getAbsolutePosition().y / sc) - f.h0;
          const w = yaw ? 1 : U.clamp(1 - (lift - 0.03) / 0.2, 0, 1);
          if (w >= 0.999) f.node.rotationQuaternion.copyFrom(flat);
          else Q.SlerpToRef(f.R0, flat, w, f.node.rotationQuaternion);
        }
      }
    }
  };
  FC.Retarget = Retarget;

  Object.assign(Humanoid, {
    createGLB(look, kit, opts, charId) {
      const id = ++lib.count;
      const CH = charId ? FC.Characters.entry(charId) : null;
      const inst = CH ? FC.Characters.instantiate(charId, 'chr' + id) : FC.ModelLibrary.instantiate('glb' + id);
      if (!inst || !inst.root) return null;
      const root = new BABYLON.TransformNode('plg' + id, lib.scene);
      inst.root.parent = root;
      const all = inst.root.getChildMeshes ? inst.root.getChildMeshes(false) : [];
      const r = { glb: true, id, root, inst, groups: inst.groups, charId: CH ? charId : null, modelInfo: CH || FC.ModelLibrary, cur: null, n: {}, parts: all, look: Object.assign({}, look), kit: Object.assign({}, kit), offR: 0, offY: 0, phase: Math.random() * 6, opts: opts || {} };
      // esqueleto invisível do jogo: recebe a animação procedural e é copiado para os ossos do modelo
      const nodes = inst.root.getDescendants ? inst.root.getDescendants(false) : [];
      const map = Retarget.find(nodes);
      if (map) {
        const pn = {};
        for (const k of Object.keys(JOINTS)) { const j = JOINTS[k]; const nd = new BABYLON.TransformNode('pj' + k + id, lib.scene); nd.parent = j[0] ? pn[j[0]] : root; nd.position.set(j[1], j[2], j[3]); pn[k] = nd; }
        r.proc = { id, root, n: pn, hipY: JOINTS.hips[2], phase: r.phase, look: r.look, offR: 0, offY: 0 };
        try { Retarget.setup(r, map); for (const g of Object.values(r.groups)) g.stop(); } catch (e) { console.warn('Retargeting indisponível para este modelo', e); r.proc = null; r.rt = null; }
      }
      // v9.0: clipes reais do arquivo (tabelas compartilhadas em FC.Clips); as cópias de AnimationGroup por jogadora
      // não são usadas e são descartadas aqui (memória e tempo de CPU)
      const clipLib = CH ? CH.lib : FC.Clips && FC.Clips.lib;
      if (r.rt && clipLib && FC.Clips.bind(r, clipLib)) {
        for (const g of inst.inst.animationGroups) g.dispose();
        inst.inst.animationGroups.length = 0; r.groups = {};
      }
      Humanoid.tintGLB(r);
      // porte físico (largura) da jogadora
      if (r.rt && r.rt.holder && r.femaleBase) r.rt.holderBase = r.rt.holder.scaling.clone();   // largura pelo porte: ver setLook
      if (!(opts && opts.noShadow)) { const sh = shadowSource(lib.scene).createInstance('sh' + id); sh.isPickable = false; sh.alwaysSelectAsActiveMesh = true; r.shadow = sh; }
      Humanoid.setLook(r, look);
      return r;
    },
    // pinta materiais chamados shirt/camisa, shorts/calcao, socks/meia, skin/pele
    tintGLB(r) {
      if (r.charId) return;        // personagem própria: aparência original do arquivo (sem pintura)
      if (FC.Female && FC.Female.apply(r)) return;
      const col = (hex) => { const c = U.hexToRgb(hex); return new BABYLON.Color3(c[0], c[1], c[2]); };
      const skin = FC.Appearance.SKIN[FC.Appearance.normalize(r.look || {}).skin] || FC.Appearance.SKIN[2];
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
      Humanoid.morphGLB(r);
    },
    // aparência no GLB: partes e morph targets nomeados "<campo>_<valor>" (ex.: hair_3, beard_2, face_1,
    // gloves_1, bootModel_2) aparecem/valem 1 só quando o visual tem aquele valor;
    // morphs "muscle", "weight", "legs" etc. (sem valor) recebem a intensidade do controle deslizante;
    // materiais hair/cabelo, boot/chuteira, eye/olho e beard/barba recebem as cores escolhidas.
    morphGLB(r) {
      const L = FC.Appearance.normalize(r.look || {}), AP = FC.Appearance;
      const col = (hex) => { const c = U.hexToRgb(hex); return new BABYLON.Color3(c[0], c[1], c[2]); };
      const RANGE = { muscle: [0, 100], weight: [55, 105], legs: [90, 110], torso: [90, 110], shoulders: [90, 110], height: [1.6, 2.0] };
      const match = (name) => {
        const m = /^([a-z]+)[_-](\d+)$/i.exec(name || '');
        if (!m) return null;
        const key = Object.keys(L).find((k) => k.toLowerCase() === m[1].toLowerCase());
        if (!key || typeof L[key] !== 'number') return null;
        return (L[key] | 0) === +m[2];
      };
      const slider = (name) => {
        const key = Object.keys(RANGE).find((k) => k === String(name || '').toLowerCase());
        if (!key) return null;
        const [a, b] = RANGE[key];
        return U.clamp((L[key] - a) / (b - a), 0, 1);
      };
      for (const m of r.parts) {
        const on = match(m.name.replace(/^.*[:/]/, '').replace(/glb\d+\.?/, ''));
        if (on !== null) m.setEnabled(on);
        const mtm = m.morphTargetManager;
        if (mtm) for (let i = 0; i < mtm.numTargets; i++) {
          const t = mtm.getTarget(i);
          const v = match(t.name);
          if (v !== null) t.influence = v ? 1 : 0;
          else { const sv = slider(t.name); if (sv !== null) t.influence = sv; }
        }
        if (!m.material) continue;
        const n = (m.material.name || '').toLowerCase();
        let hex = null;
        if (/hair|cabelo|beard|barba|brow|sobrancel/.test(n)) hex = AP.HAIR_COLORS[L.hairColor];
        else if (/boot|chuteira/.test(n)) hex = L.bootColor;
        else if (/iris|eye|olho/.test(n)) hex = AP.EYE_COLORS[L.eyeColor];
        if (!hex) continue;
        if (!m._fcOwnMat) { m.material = m.material.clone(m.material.name + '_' + r.id); m._fcOwnMat = true; }
        if ('albedoColor' in m.material) m.material.albedoColor = col(hex); else m.material.diffuseColor = col(hex);
      }
    },
    poseGLB(r, st) {
      if (r.rt && r.proc) {
        // v9.0: locomoção com os clipes reais do modelo (caminhada, corrida, arrancada, giro); ações de futebol sem clipe
        // no arquivo usam a animação procedural do jogo. Troca entre os dois com transição suave (peso C.w).
        const C = r.clip, CL = FC.Clips;
        if (C) {
          const want = CL.wants(st, r) ? 1 : 0;
          C.w += (want - C.w) * Math.min(1, (st.dt || 0.016) * 8);
          if (want && C.w > 0.98) C.w = 1; else if (!want && C.w < 0.02) C.w = 0;
        }
        const w = C ? C.w : 0;
        if (w < 1) {
          if (C) CL.reset(r);
          r.proc.look = r.look;
          Humanoid.pose(r.proc, st);
          r.phase = r.proc.phase;
          Retarget.apply(r);
          r.offR = r.proc.offR * (1 - w); r.offY = r.proc.offY * (1 - w);
        } else {
          // inclinação nas curvas (a mesma do corpo procedural)
          const a = U.clamp((st.speed || 0) / 8.5, 0, 1);
          r.root.rotation.x = 0; r.root.rotation.z = U.clamp(-(st.turn || 0) * 0.05 * a, -0.28, 0.28);
          r.offR = 0; r.offY = 0;
        }
        if (w > 0 && CL.pose(r, st)) { CL.write(r, w); if (w >= 1) CL.look(r, st); }
        r.animMode = w >= 1 ? 'clip' : w <= 0 ? 'proc' : 'mix';
        if (r.pony && FC.Female) FC.Female.sway(r, st);
        return;
      }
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
        // as animações não começam sozinhas: cada jogadora é animada pelo jogo (FC.Clips / retargeting)
        const obs = BABYLON.SceneLoader.OnPluginActivatedObservable.add((pl) => { if (pl.name === 'gltf' && BABYLON.GLTFLoaderAnimationStartMode) pl.animationStartMode = BABYLON.GLTFLoaderAnimationStartMode.NONE; });
        const slash = file.lastIndexOf('/');
        try { this.container = await BABYLON.SceneLoader.LoadAssetContainerAsync('assets/models/' + file.slice(0, slash + 1), file.slice(slash + 1), scene); }
        finally { BABYLON.SceneLoader.OnPluginActivatedObservable.remove(obs); }
        this.available = !!(this.container && this.container.meshes.length);
        // modelo das jogadoras: vale para todas as pessoas em campo (titulares, reservas, adversárias, árbitras)
        this.light = this.available && !!(FC.Female && FC.Female.isModel(this.container.meshes));
        if (this.light && FC.Female) FC.Female.init(scene);
        // clipes reais do arquivo (lidos uma vez, compartilhados por todas as jogadoras)
        if (this.available && FC.Clips) { try { FC.Clips.build(this.container); } catch (e) { console.warn('Clipes do modelo não lidos; usando animação procedural.', e); FC.Clips.lib = null; } }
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
