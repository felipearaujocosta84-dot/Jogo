/* FOOTBALL CAREER 3D - jogadoras 3D (v7.0)
   Modelo-base: assets/models/female/f021.glb (Microsoft Rocketbox "Sports_Female_01", licença MIT),
   descompactado por tools/descompactar-glb.py; máscaras geradas por tools/preparar-jogadora.py.
   - Uniforme pintado no corpo por máscara (camisa, calção, meião, chuteira) nas cores do time.
   - Tom de pele, cor do cabelo e dos olhos trocados por um plugin de shader (sem uma textura por jogadora).
   - Penteados: coque (do modelo), rabo de cavalo, curto, tranças.
   - Rosto: mandíbula, bochechas, nariz, sobrancelhas e cabeça ajustados pelos ossos faciais do modelo.
   - Altura e porte físico por jogadora. Número e nome nas costas, braçadeira de capitã. */
(function (FC) {
  'use strict';
  const U = FC.U;
  const BASES = {
    f021: { body: 'f021_body', head: 'f021_head', bodyMask: 'assets/models/female/f021_body_mask.png', headMask: 'assets/models/female/f021_head_mask.png', bodyTex: 'assets/models/female/f021_body_clean.jpg',
      skinBase: [0.766, 0.543, 0.46], faceSkinBase: [0.75, 0.55, 0.415], hairLum: 0.35 }
  };
  const HAIR_STYLES = ['Coque', 'Rabo de cavalo', 'Curto', 'Tranças'];

  // ---------------- plugin de shader: troca de cores por máscara ----------------
  let Plugin = null;
  function definePlugin() {
    if (Plugin || !BABYLON.MaterialPluginBase) return Plugin;
    Plugin = class FCRecolor extends BABYLON.MaterialPluginBase {
      constructor(material, head) {
        super(material, 'FCRecolor', 200, { FCRECOLOR: false, FCHEAD: false });
        this.head = !!head; this.mask = null;
        this.c = { shirt: new BABYLON.Color3(1, 1, 1), shorts: new BABYLON.Color3(0, 0, 0), socks: new BABYLON.Color3(1, 1, 1), boots: new BABYLON.Color3(0, 0, 0), skin: new BABYLON.Color3(1, 1, 1), hair: new BABYLON.Color3(0.2, 0.15, 0.1), eye: new BABYLON.Color3(0.3, 0.2, 0.1) };
        this.params = new BABYLON.Vector4(0.35, 0, 0, 0);
        this._enable(true);
      }
      isCompatible(lang) { return !BABYLON.ShaderLanguage || lang === BABYLON.ShaderLanguage.GLSL; }
      prepareDefines(defines) { defines.FCRECOLOR = !!this.mask; defines.FCHEAD = this.head; }
      getClassName() { return 'FCRecolorPlugin'; }
      getSamplers(samplers) { samplers.push('fcMask'); }
      getUniforms() {
        const v3 = (n) => ({ name: n, size: 3, type: 'vec3' });
        return {
          ubo: [v3('fcShirt'), v3('fcShorts'), v3('fcSocks'), v3('fcBoots'), v3('fcSkin'), v3('fcHair'), v3('fcEye'), { name: 'fcParams', size: 4, type: 'vec4' }],
          fragment: `#ifdef FCRECOLOR
            uniform vec3 fcShirt; uniform vec3 fcShorts; uniform vec3 fcSocks; uniform vec3 fcBoots; uniform vec3 fcSkin; uniform vec3 fcHair; uniform vec3 fcEye; uniform vec4 fcParams;
          #endif`
        };
      }
      bindForSubMesh(ubo) {
        if (!this.mask) return;
        const c = this.c;
        ubo.updateColor3('fcShirt', c.shirt); ubo.updateColor3('fcShorts', c.shorts); ubo.updateColor3('fcSocks', c.socks); ubo.updateColor3('fcBoots', c.boots);
        ubo.updateColor3('fcSkin', c.skin); ubo.updateColor3('fcHair', c.hair); ubo.updateColor3('fcEye', c.eye);
        ubo.updateVector4('fcParams', this.params);
        ubo.setTexture('fcMask', this.mask);
      }
      getCustomCode(type) {
        if (type !== 'fragment') return null;
        return {
          CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef FCRECOLOR
            uniform sampler2D fcMask;
          #endif`,
          CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `#ifdef FCRECOLOR
            vec4 fcM = texture2D(fcMask, vDiffuseUV);
            float fcL = dot(baseColor.rgb, vec3(0.299, 0.587, 0.114));
            vec3 fcS = baseColor.rgb * fcSkin;
            #ifdef FCHEAD
              if (fcParams.y > 0.5 && fcM.a > 0.5) discard;
              vec3 fcC = mix(baseColor.rgb, fcS, fcM.b);
              fcC = mix(fcC, fcHair * clamp(fcL / fcParams.x, 0.25, 1.7), fcM.r);
              fcC = mix(fcC, fcEye * clamp(fcL / 0.42, 0.3, 1.6), fcM.g);
              baseColor.rgb = fcC;
            #else
              float fcSh = clamp(0.94 + (fcL - 0.55) * 0.28, 0.8, 1.04);
              vec3 fcC = fcS;
              fcC = mix(fcC, fcShirt * fcSh, fcM.r);
              fcC = mix(fcC, fcShorts * fcSh, fcM.g);
              fcC = mix(fcC, fcSocks * fcSh, fcM.b);
              fcC = mix(fcC, fcBoots * (0.75 + fcSh * 0.3), fcM.a);
              baseColor.rgb = fcC;
            #endif
          #endif`
        };
      }
    };
    return Plugin;
  }

  const col = (hex) => { const c = U.hexToRgb(hex || '#888888'); return new BABYLON.Color3(c[0], c[1], c[2]); };
  const Female = {
    HAIR_STYLES, BASES,
    lib: null,
    init(scene) {
      if (this.lib && this.lib.scene === scene) return this.lib;
      definePlugin();
      this.lib = { scene, masks: {}, mats: new Map(), tex: {} };
      return this.lib;
    },
    mask(url) {
      const L = this.lib;
      if (!L.masks[url]) { const t = new BABYLON.Texture(url, L.scene, false, false, BABYLON.Texture.BILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE; L.masks[url] = t; }
      return L.masks[url];
    },
    texture(url) {
      const L = this.lib;
      if (!L.tex[url]) { const t = new BABYLON.Texture(url, L.scene, false, false); L.tex[url] = t; }
      return L.tex[url];
    },
    // o GLB carregado é uma jogadora conhecida?
    baseOf(parts) {
      for (const m of parts) { const n = m.material && m.material.name || ''; for (const k in BASES) if (n.indexOf(BASES[k].body) >= 0 || n.indexOf(BASES[k].head) >= 0) return k; }
      return null;
    },
    // material compartilhado por combinação (uniforme + pele, ou pele + cabelo + olhos + penteado)
    material(kind, base, srcMat, key, setup) {
      const L = this.lib;
      const k = kind + '|' + base + '|' + key;
      let m = L.mats.get(k);
      if (m) return m;
      m = new BABYLON.StandardMaterial('fc_' + kind + '_' + L.mats.size, L.scene);
      const B = BASES[base];
      m.diffuseTexture = (kind === 'body' && B.bodyTex) ? this.texture(B.bodyTex) : (srcMat.albedoTexture || srcMat.diffuseTexture);
      if (FC.settings && (FC.settings.quality === 'high' || FC.settings.quality === 'ultra') && (srcMat.bumpTexture)) m.bumpTexture = srcMat.bumpTexture;
      m.specularColor = new BABYLON.Color3(0.06, 0.06, 0.06); m.specularPower = 32;
      m.emissiveColor = new BABYLON.Color3(0.06, 0.06, 0.06);
      if (Plugin) { m.fcRecolor = new Plugin(m, kind === 'head'); m.fcRecolor.mask = this.mask(BASES[base][kind === 'head' ? 'headMask' : 'bodyMask']); setup(m.fcRecolor); }
      if (kind === 'head') m.backFaceCulling = false;
      L.mats.set(k, m);
      return m;
    },

    // aplica visual e uniforme a uma jogadora GLB
    apply(r) {
      if (!this.lib) this.init(r.root.getScene());
      const base = r.femaleBase || (r.femaleBase = this.baseOf(r.parts));
      if (!base) return false;
      const B = BASES[base], AP = FC.Appearance, L = AP.normalize(r.look || {});
      if (!r.srcMats) { r.srcMats = {}; for (const m of r.parts) if (m.material) r.srcMats[m.uniqueId] = m.material; }
      const skinHex = AP.SKIN[L.skin] || AP.SKIN[2];
      const sk = U.hexToRgb(skinHex);
      const mul = (b) => new BABYLON.Color3(U.clamp(sk[0] / b[0] * 0.93, 0.2, 1.22), U.clamp(sk[1] / b[1] * 0.93, 0.2, 1.22), U.clamp(sk[2] / b[2] * 0.93, 0.2, 1.22));
      const kit = r.kit || {};
      const boots = L.bootColor || '#151515';
      const hair = AP.HAIR_COLORS[L.hairColor] || AP.HAIR_COLORS[0];
      const eye = AP.EYE_COLORS[L.eyeColor] || AP.EYE_COLORS[0];
      const hideBun = (L.hair | 0) !== 0;
      for (const m of r.parts) {
        const src = r.srcMats[m.uniqueId]; if (!src) continue;
        const n = src.name || '';
        if (n.indexOf(B.body) >= 0) {
          m.material = this.material('body', base, src, [kit.shirt, kit.shorts, kit.socks, boots, L.skin].join(','), (p) => {
            p.c.shirt = col(kit.shirt); p.c.shorts = col(kit.shorts); p.c.socks = col(kit.socks); p.c.boots = col(boots); p.c.skin = mul(B.skinBase);
          });
        } else if (n.indexOf(B.head) >= 0) {
          m.material = this.material('head', base, src, [L.skin, L.hairColor, L.eyeColor, hideBun ? 1 : 0].join(','), (p) => {
            p.c.skin = mul(B.faceSkinBase); p.c.hair = col(hair); p.c.eye = col(eye); p.params.x = B.hairLum; p.params.y = hideBun ? 1 : 0;
          });
        }
      }
      this.hairStyle(r, L, hair);
      this.face(r, L);
      this.backPlate(r);
      this.armband(r, L);
      return true;
    },

    // nós do esqueleto do modelo pelo nome (ex.: "Bip01 Head")
    bone(r, name) {
      r.boneCache = r.boneCache || {};
      if (r.boneCache[name] !== undefined) return r.boneCache[name];
      const nodes = r.inst.root.getDescendants ? r.inst.root.getDescendants(false) : [];
      const nd = nodes.find((x) => x.name && x.name.replace(/^.*?_(Bip01)/, '$1') === name) || nodes.find((x) => x.name && x.name.endsWith(name)) || null;
      r.boneCache[name] = nd; return nd;
    },
    // mede um ponto do esqueleto no espaço da raiz da jogadora (frente = +z, em cima = +y)
    local(r, node) { node.computeWorldMatrix(true); const inv = r.root.computeWorldMatrix(true).clone().invert(); return BABYLON.Vector3.TransformCoordinates(node.getAbsolutePosition(), inv); },
    attach(r, mesh, boneName) {
      const b = this.bone(r, boneName); if (!b) { mesh.dispose(); return null; }
      mesh.parent = r.root; mesh.computeWorldMatrix(true);
      mesh.setParent(b);
      mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
      r.extras = r.extras || []; r.extras.push(mesh);
      return mesh;
    },
    clearExtras(r, tag) { r.extras = (r.extras || []).filter((m) => { if (!tag || m.fcTag === tag) { m.dispose(false, false); return false; } return true; }); },

    hairStyle(r, L, hairHex) {
      const style = L.hair | 0, key = style + '|' + hairHex;
      if (r.hairKey === key) return;
      r.hairKey = key;
      this.clearExtras(r, 'hair');
      if (style === 0 || style === 2) return;            // coque do modelo / curto (coque escondido)
      const head = this.bone(r, 'Bip01 Head'); if (!head) return;
      const scene = r.root.getScene();
      const L0 = this.lib;
      let m = L0.tex['hairMat' + hairHex];
      if (!m) { m = new BABYLON.StandardMaterial('fcHair' + hairHex, scene); m.diffuseColor = col(hairHex); m.specularColor = new BABYLON.Color3(0.12, 0.1, 0.08); m.specularPower = 24; L0.tex['hairMat' + hairHex] = m; }
      const hp = this.local(r, head);           // base do crânio
      const V = BABYLON.Vector3;
      const mk = (path, r0, r1) => B_tube(scene, path, r0, r1, m);
      if (style === 1) {                         // rabo de cavalo
        const a = hp.add(new V(0, 0.15, -0.1));
        const p = [a, a.add(new V(0, -0.02, -0.05)), a.add(new V(0, -0.12, -0.08)), a.add(new V(0, -0.24, -0.07)), a.add(new V(0, -0.33, -0.04))];
        const t = mk(p, 0.034, 0.012); t.fcTag = 'hair'; this.attach(r, t, 'Bip01 Head');
        const tie = BABYLON.MeshBuilder.CreateTorus('tie', { diameter: 0.06, thickness: 0.014, tessellation: 12 }, scene);
        tie.position = a.add(new V(0, -0.01, -0.03)); tie.rotation.x = Math.PI / 2 + 0.6; tie.material = L0.tex.tieMat || (L0.tex.tieMat = Object.assign(new BABYLON.StandardMaterial('fcTie', scene), { diffuseColor: new BABYLON.Color3(0.08, 0.08, 0.1) }));
        tie.fcTag = 'hair'; this.attach(r, tie, 'Bip01 Head');
        r.pony = t;
      } else if (style === 3) {                  // duas tranças
        for (const sx of [-1, 1]) {
          const a = hp.add(new V(sx * 0.07, 0.1, -0.07));
          const p = [a, a.add(new V(sx * 0.02, -0.08, -0.03)), a.add(new V(sx * 0.03, -0.2, -0.02)), a.add(new V(sx * 0.03, -0.3, 0))];
          const t = mk(p, 0.026, 0.014); t.fcTag = 'hair'; this.attach(r, t, 'Bip01 Head');
        }
      }
    },

    // formato do rosto pelos ossos faciais (cada jogadora fica diferente)
    face(r, L) {
      const key = [L.face, L.nose, L.mouth, L.brows, L.eyes].join(',');
      if (r.faceKey === key) return; r.faceKey = key;
      const set = (name, s) => { const b = this.bone(r, name); if (b) { if (!b.fcS0) b.fcS0 = b.scaling.clone(); b.scaling.copyFrom(b.fcS0.scale(s)); } };
      const face = [1, 1.06, 0.95, 1.08, 0.92][L.face | 0] || 1;
      set('Bip01 MJaw', face);
      set('Bip01 LCheek', [1, 1.12, 0.9, 1.05, 0.88][L.face | 0] || 1); set('Bip01 RCheek', [1, 1.12, 0.9, 1.05, 0.88][L.face | 0] || 1);
      set('Bip01 MNose', [0.85, 1, 1.15, 1.2, 0.9][L.nose | 0] || 1);
      const lip = [0.9, 1, 1.1, 1.18][L.mouth | 0] || 1;
      set('Bip01 MUpperLip', lip); set('Bip01 MBottomLip', lip); set('Bip01 LMouthCorner', lip); set('Bip01 RMouthCorner', lip);
      const brow = [0.88, 1, 1.12, 1.05][L.brows | 0] || 1;
      for (const b of ['Bip01 LInnerEyebrow', 'Bip01 RInnerEyebrow', 'Bip01 LOuterEyebrow', 'Bip01 ROuterEyebrow', 'Bip01 MMiddleEyebrow']) set(b, brow);
      const eyes = [1, 1.12, 0.9, 0.95][L.eyes | 0] || 1;
      set('Bip01 LEye', eyes); set('Bip01 REye', eyes);
    },

    // número e nome nas costas
    backPlate(r) {
      const o = r.opts || {};
      const key = [o.num, o.backName, r.kit && r.kit.shirt, r.kit && r.kit.num].join('|');
      if (r.plateKey === key) return; r.plateKey = key;
      this.clearExtras(r, 'plate');
      if (o.num == null || o.num === 0) return;
      const sp = this.bone(r, 'Bip01 Spine2'); if (!sp) return;
      const scene = r.root.getScene();
      const tex = new BABYLON.DynamicTexture('fcBackT' + r.id, { width: 256, height: 256 }, scene, true);
      const ctx = tex.getContext(); ctx.clearRect(0, 0, 256, 256);
      const rgb = U.hexToRgb(r.kit.shirt || '#ffffff');
      const light = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 > 0.55;
      ctx.fillStyle = r.kit.num || (light ? '#141414' : '#ffffff'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const name = String(o.backName || '').toUpperCase().slice(0, 14);
      if (name) { ctx.font = 'bold ' + (name.length > 9 ? 26 : 34) + 'px Arial, sans-serif'; ctx.fillText(name, 128, 40); }
      ctx.font = 'bold 150px Arial, sans-serif'; ctx.fillText(String(o.num), 128, 156);
      tex.hasAlpha = true; tex.update();
      const mat = new BABYLON.StandardMaterial('fcBackM' + r.id, scene);
      mat.diffuseTexture = tex; mat.useAlphaFromDiffuseTexture = true; mat.specularColor = new BABYLON.Color3(0, 0, 0); mat.emissiveColor = new BABYLON.Color3(0.22, 0.22, 0.22);
      const pl = BABYLON.MeshBuilder.CreatePlane('fcBack' + r.id, { width: 0.26, height: 0.26 }, scene);
      pl.material = mat;
      const p = this.local(r, sp);
      pl.position = p.add(new BABYLON.Vector3(0, -0.02, -0.115)); pl.rotation.y = 0;
      pl.fcTag = 'plate'; this.attach(r, pl, 'Bip01 Spine2');
      r.back = pl;
      pl.onDisposeObservable.add(() => { mat.dispose(); tex.dispose(); if (r.back === pl) r.back = null; });
    },
    armband(r, L) {
      const on = !!L.captain;
      if (!!r.capOn === on) return; r.capOn = on;
      this.clearExtras(r, 'cap');
      if (!on) return;
      const arm = this.bone(r, 'Bip01 L UpperArm'), el = this.bone(r, 'Bip01 L Forearm'); if (!arm || !el) return;
      const scene = r.root.getScene();
      const a = this.local(r, arm), b = this.local(r, el);
      const mid = BABYLON.Vector3.Lerp(a, b, 0.35), dir = b.subtract(a).normalize();
      const c = BABYLON.MeshBuilder.CreateCylinder('fcCap', { height: 0.05, diameter: 0.105, tessellation: 12 }, scene);
      c.position = mid;
      const q = new BABYLON.Quaternion(); BABYLON.Quaternion.FromUnitVectorsToRef(new BABYLON.Vector3(0, 1, 0), dir, q); c.rotationQuaternion = q;
      c.material = this.lib.tex.capMat || (this.lib.tex.capMat = Object.assign(new BABYLON.StandardMaterial('fcCapM', scene), { diffuseColor: new BABYLON.Color3(1, 0.82, 0.1), emissiveColor: new BABYLON.Color3(0.2, 0.16, 0.02) }));
      c.fcTag = 'cap'; this.attach(r, c, 'Bip01 L UpperArm');
    },
    // balanço do rabo de cavalo quando corre
    sway(r, st) {
      if (!r.pony || r.pony.isDisposed()) return;
      if (!r.ponyQ) r.ponyQ = (r.pony.rotationQuaternion || BABYLON.Quaternion.FromEulerVector(r.pony.rotation)).clone();
      const sp = st.speed || 0, t = st.time || 0;
      const a = Math.sin(t * (4 + sp * 0.9) + r.id) * U.clamp(sp / 7, 0, 1) * 0.22;
      const right = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(1, 0, 0), r.root.getWorldMatrix()).normalize();
      r.pony.rotationQuaternion = r.ponyQ.clone();
      r.pony.rotate(right, a, BABYLON.Space.WORLD);
    }
  };
  function B_tube(scene, path, r0, r1, mat) {
    const n = path.length;
    const t = BABYLON.MeshBuilder.CreateTube('fcHairT', { path, tessellation: 10, radiusFunction: (i) => U.lerp(r0, r1, i / (n - 1)), cap: BABYLON.Mesh.CAP_ALL }, scene);
    t.material = mat; return t;
  }
  FC.Female = Female;
})(window.FC = window.FC || {});
