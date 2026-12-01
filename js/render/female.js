/* FOOTBALL CAREER 3D - jogadoras 3D (v9.0)
   Modelo único de todas as jogadoras: assets/models/jogadora/jogadora.glb, convertido do FBX enviado
   (Meshy AI + esqueleto/animações Mixamo) por tools/fbx2glb.py. O FBX não tem textura de cor (só normal map), então:
   - o uniforme é pintado por máscara (tools/mascaras-jogadora.py): camisa, calção, meião e chuteira nas cores do time;
   - pele, cabelo, sobrancelhas e olhos recebem as cores do visual da jogadora (um plugin de shader, sem textura por jogadora);
   - o relevo das dobras vem da normal map (sombreamento em jogadora_detail.jpg; normal map real no Alto/Ultra).
   Penteados: Solto (o cabelo comprido do modelo), Curto (as mechas compridas somem: fica na altura do queixo),
   Rabo de cavalo, Tranças e Coque (curto + peça presa na cabeça).
   Altura e porte físico por jogadora. Número e nome nas costas, braçadeira de capitã. */
(function (FC) {
  'use strict';
  const U = FC.U;
  const DIR = 'assets/models/jogadora/';
  const BASES = {
    jogadora: { body: 'fcj_body', mask: DIR + 'jogadora_mask.png', mask2: DIR + 'jogadora_mask2.png', detail: DIR + 'jogadora_detail.jpg' }
  };
  const HAIR_STYLES = ['Coque', 'Rabo de cavalo', 'Curto', 'Tranças', 'Solto'];
  const LONG = 4;    // índice do penteado "Solto" (cabelo comprido do próprio modelo)

  // ---------------- plugin de shader: troca de cores por máscara ----------------
  let Plugin = null;
  function definePlugin() {
    if (Plugin || !BABYLON.MaterialPluginBase) return Plugin;
    Plugin = class FCRecolor extends BABYLON.MaterialPluginBase {
      constructor(material) {
        super(material, 'FCRecolor', 200, { FCRECOLOR: false });
        this.mask = null; this.mask2 = null;
        this.c = { shirt: new BABYLON.Color3(1, 1, 1), shorts: new BABYLON.Color3(0, 0, 0), socks: new BABYLON.Color3(1, 1, 1), boots: new BABYLON.Color3(0, 0, 0), skin: new BABYLON.Color3(1, 1, 1), hair: new BABYLON.Color3(0.2, 0.15, 0.1), eye: new BABYLON.Color3(0.3, 0.2, 0.1) };
        this.params = new BABYLON.Vector4(0, 1, 0.25, 0);    // x: esconder cabelo comprido, y: força das sobrancelhas, z: tamanho dos olhos
        this._enable(true);
      }
      isCompatible(lang) { return !BABYLON.ShaderLanguage || lang === BABYLON.ShaderLanguage.GLSL; }
      prepareDefines(defines) { defines.FCRECOLOR = !!(this.mask && this.mask2); }
      getClassName() { return 'FCRecolorPlugin'; }
      getSamplers(samplers) { samplers.push('fcMask', 'fcMask2'); }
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
        if (!this.mask || !this.mask2) return;
        const c = this.c;
        ubo.updateColor3('fcShirt', c.shirt); ubo.updateColor3('fcShorts', c.shorts); ubo.updateColor3('fcSocks', c.socks); ubo.updateColor3('fcBoots', c.boots);
        ubo.updateColor3('fcSkin', c.skin); ubo.updateColor3('fcHair', c.hair); ubo.updateColor3('fcEye', c.eye);
        ubo.updateVector4('fcParams', this.params);
        ubo.setTexture('fcMask', this.mask); ubo.setTexture('fcMask2', this.mask2);
      }
      getCustomCode(type) {
        if (type !== 'fragment') return null;
        return {
          CUSTOM_FRAGMENT_DEFINITIONS: `#ifdef FCRECOLOR
            uniform sampler2D fcMask; uniform sampler2D fcMask2;
          #endif`,
          CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `#ifdef FCRECOLOR
            vec4 fcM = texture2D(fcMask, vDiffuseUV);
            vec4 fcN = texture2D(fcMask2, vDiffuseUV);
            if (fcParams.x > 0.5 && fcN.a > 0.5) discard;
            vec3 fcD = baseColor.rgb;
            float fcL = dot(fcD, vec3(0.3333));
            vec3 fcC = fcSkin * fcD;
            fcC = mix(fcC, fcShirt * fcL, fcM.r);
            fcC = mix(fcC, fcShorts * fcL, fcM.g);
            fcC = mix(fcC, fcSocks * fcL, fcM.b);
            fcC = mix(fcC, fcBoots * (0.55 + 0.5 * fcL), fcM.a);
            fcC = mix(fcC, fcHair * (0.5 + 0.6 * fcL), fcN.r);
            fcC = mix(fcC, fcHair * 0.45, clamp(fcN.g * fcParams.y, 0.0, 1.0));
            fcC = mix(fcC, fcEye * 0.6, smoothstep(fcParams.z, fcParams.z + 0.25, fcN.b));
            baseColor.rgb = fcC;
          #endif`
        };
      }
    };
    return Plugin;
  }

  const col = (hex) => { const c = U.hexToRgb(hex || '#888888'); return new BABYLON.Color3(c[0], c[1], c[2]); };
  const Female = {
    HAIR_STYLES, BASES, LONG,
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
    // o GLB carregado é o modelo das jogadoras?
    baseOf(parts) {
      for (const m of parts) { const n = m.material && m.material.name || ''; for (const k in BASES) if (n.indexOf(BASES[k].body) >= 0) return k; }
      return null;
    },
    isModel(meshes) { return !!this.baseOf(meshes); },
    // material compartilhado por combinação (uniforme + pele + cabelo + olhos + penteado)
    material(base, srcMat, key, setup) {
      const L = this.lib;
      const k = base + '|' + key;
      let m = L.mats.get(k);
      if (m) return m;
      m = new BABYLON.StandardMaterial('fc_jog_' + L.mats.size, L.scene);
      const B = BASES[base];
      m.diffuseTexture = this.texture(B.detail);
      const q = FC.settings && FC.settings.quality;
      const nrm = srcMat.bumpTexture || srcMat.normalTexture;
      if ((q === 'high' || q === 'ultra') && nrm) {
        m.bumpTexture = nrm; m.bumpTexture.level = 0.8;
        m.invertNormalMapX = !!srcMat.invertNormalMapX; m.invertNormalMapY = !!srcMat.invertNormalMapY;
      }
      m.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05); m.specularPower = 28;
      m.emissiveColor = new BABYLON.Color3(0.06, 0.06, 0.06);
      // o cabelo comprido some nos penteados presos (descarte por máscara): os dois lados das mechas precisam aparecer
      m.backFaceCulling = true;
      if (Plugin) { m.fcRecolor = new Plugin(m); m.fcRecolor.mask = this.mask(B.mask); m.fcRecolor.mask2 = this.mask(B.mask2); setup(m.fcRecolor); }
      L.mats.set(k, m);
      return m;
    },

    // aplica visual e uniforme a uma jogadora GLB
    apply(r) {
      if (!this.lib) this.init(r.root.getScene());
      const base = r.femaleBase || (r.femaleBase = this.baseOf(r.parts));
      if (!base) return false;
      const AP = FC.Appearance, L = AP.normalize(r.look || {});
      if (!r.srcMats) { r.srcMats = {}; for (const m of r.parts) if (m.material) r.srcMats[m.uniqueId] = m.material; }
      const skinHex = AP.SKIN[L.skin] || AP.SKIN[2];
      const kit = r.kit || {};
      const boots = L.bootColor || '#151515';
      const hair = AP.HAIR_COLORS[L.hairColor] || AP.HAIR_COLORS[0];
      const eye = AP.EYE_COLORS[L.eyeColor] || AP.EYE_COLORS[0];
      const hideLong = (L.hair | 0) !== LONG;
      const brow = [0.6, 0.85, 1.15, 0.95][L.brows | 0] || 0.85;
      const eyeT = [0.25, 0.02, 0.5, 0.38][L.eyes | 0]; const eyeTh = eyeT == null ? 0.25 : eyeT;
      for (const m of r.parts) {
        const src = r.srcMats[m.uniqueId]; if (!src) continue;
        if ((src.name || '').indexOf(BASES[base].body) < 0) continue;
        m.material = this.material(base, src, [kit.shirt, kit.shorts, kit.socks, boots, L.skin, L.hairColor, L.eyeColor, hideLong ? 1 : 0, L.brows | 0, L.eyes | 0].join(','), (p) => {
          p.c.shirt = col(kit.shirt); p.c.shorts = col(kit.shorts); p.c.socks = col(kit.socks); p.c.boots = col(boots);
          p.c.skin = col(skinHex); p.c.hair = col(hair); p.c.eye = col(eye);
          p.params.x = hideLong ? 1 : 0; p.params.y = brow; p.params.z = eyeTh;
        });
      }
      this.hairStyle(r, L, hair);
      this.faceShape(r, L);
      this.backPlate(r);
      this.armband(r, L);
      return true;
    },

    // osso do modelo pelo papel no esqueleto (Head, Spine2, LeftArm...: ver Retarget em humanoid.js)
    bone(r, key) {
      const map = r.rt && r.rt.map;
      if (map && map[key]) return map[key];
      r.boneCache = r.boneCache || {};
      if (r.boneCache[key] !== undefined) return r.boneCache[key];
      const nodes = r.inst.root.getDescendants ? r.inst.root.getDescendants(false) : [];
      const nd = nodes.find((x) => x.name && x.name.replace(/^.*[:|]/, '') === key) || null;
      r.boneCache[key] = nd; return nd;
    },
    // mede um ponto do esqueleto no espaço da raiz da jogadora (frente = +z, em cima = +y)
    local(r, node) { node.computeWorldMatrix(true); const inv = r.root.computeWorldMatrix(true).clone().invert(); return BABYLON.Vector3.TransformCoordinates(node.getAbsolutePosition(), inv); },
    attach(r, mesh, key) {
      const b = this.bone(r, key); if (!b) { mesh.dispose(); return null; }
      mesh.parent = r.root; mesh.computeWorldMatrix(true);
      mesh.setParent(b);
      mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
      r.extras = r.extras || []; r.extras.push(mesh);
      return mesh;
    },
    clearExtras(r, tag) { r.extras = (r.extras || []).filter((m) => { if (!tag || m.fcTag === tag) { m.dispose(false, false); return false; } return true; }); },
    // as peças presas na cabeça são posicionadas com a jogadora na pose de repouso (braços abertos) e seguem o osso
    atRest(r, fn) {
      if (r.clip && FC.Clips) FC.Clips.reset(r);
      try { fn(); } finally { /* a próxima pose da animação reposiciona os ossos */ }
    },

    hairStyle(r, L, hairHex) {
      const style = L.hair | 0, key = style + '|' + hairHex;
      if (r.hairKey === key) return;
      r.hairKey = key;
      this.clearExtras(r, 'hair'); r.pony = null; r.ponyQ = null;
      if (style === LONG || style === 2) return;            // solto (cabelo do modelo) / curto (mechas compridas escondidas)
      const head = this.bone(r, 'Head'); if (!head) return;
      const scene = r.root.getScene();
      const L0 = this.lib;
      let m = L0.tex['hairMat' + hairHex];
      if (!m) { m = new BABYLON.StandardMaterial('fcHair' + hairHex, scene); m.diffuseColor = col(hairHex).scale(0.85); m.specularColor = new BABYLON.Color3(0.1, 0.08, 0.06); m.specularPower = 24; L0.tex['hairMat' + hairHex] = m; }
      const V = BABYLON.Vector3;
      this.atRest(r, () => {
        const hp = this.local(r, head);                       // base do crânio (osso Head do Mixamo)
        const mk = (path, r0, r1) => B_tube(scene, path, r0, r1, m);
        if (style === 1) {                                    // rabo de cavalo
          const a = hp.add(new V(0, 0.13, -0.055));
          const p = [a, a.add(new V(0, -0.015, -0.075)), a.add(new V(0, -0.11, -0.125)), a.add(new V(0, -0.23, -0.125)), a.add(new V(0, -0.33, -0.1))];
          const t = mk(p, 0.036, 0.012); t.fcTag = 'hair'; this.attach(r, t, 'Head');
          const tie = BABYLON.MeshBuilder.CreateTorus('tie', { diameter: 0.064, thickness: 0.014, tessellation: 12 }, scene);
          tie.position = a.add(new V(0, -0.008, -0.045)); tie.rotation.x = Math.PI / 2 + 0.6; tie.material = L0.tex.tieMat || (L0.tex.tieMat = Object.assign(new BABYLON.StandardMaterial('fcTie', scene), { diffuseColor: new BABYLON.Color3(0.08, 0.08, 0.1) }));
          tie.fcTag = 'hair'; this.attach(r, tie, 'Head');
          r.pony = t;
        } else if (style === 3) {                             // duas tranças
          for (const sx of [-1, 1]) {
            const a = hp.add(new V(sx * 0.075, 0.09, -0.05));
            const p = [a, a.add(new V(sx * 0.03, -0.06, -0.06)), a.add(new V(sx * 0.04, -0.18, -0.085)), a.add(new V(sx * 0.04, -0.3, -0.075))];
            const t = mk(p, 0.028, 0.014); t.fcTag = 'hair'; this.attach(r, t, 'Head');
          }
        } else if (style === 0) {                             // coque
          const bun = BABYLON.MeshBuilder.CreateSphere('fcBun', { diameter: 0.11, segments: 10 }, scene);
          bun.scaling.set(1, 0.85, 0.8); bun.position = hp.add(new V(0, 0.18, -0.07)); bun.material = m;
          bun.fcTag = 'hair'; this.attach(r, bun, 'Head');
        }
      });
    },

    // formato do rosto: o modelo não tem ossos faciais; o formato muda a proporção da cabeça (osso Head)
    faceShape(r, L) {
      const k = L.face | 0; if (r.faceKey === k) return; r.faceKey = k;
      const head = this.bone(r, 'Head'); if (!head) return;
      const S = [[1, 1], [1.04, 0.975], [0.965, 1.04], [1.035, 1], [0.95, 1.01]][k] || [1, 1];
      head.scaling.set(S[0], S[1], S[0]);
    },

    // número e nome nas costas
    backPlate(r) {
      const o = r.opts || {};
      const key = [o.num, o.backName, r.kit && r.kit.shirt, r.kit && r.kit.num].join('|');
      if (r.plateKey === key) return; r.plateKey = key;
      this.clearExtras(r, 'plate');
      if (o.num == null || o.num === 0) return;
      const sp = this.bone(r, 'Spine2'); if (!sp) return;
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
      this.atRest(r, () => {
        const p = this.local(r, sp);
        pl.position = p.add(new BABYLON.Vector3(0, -0.06, -0.182)); pl.rotation.y = 0;
      });
      pl.fcTag = 'plate'; this.attach(r, pl, 'Spine2');
      r.back = pl;
      pl.onDisposeObservable.add(() => { mat.dispose(); tex.dispose(); if (r.back === pl) r.back = null; });
    },
    armband(r, L) {
      const on = !!L.captain;
      if (!!r.capOn === on) return; r.capOn = on;
      this.clearExtras(r, 'cap');
      if (!on) return;
      const arm = this.bone(r, 'LeftArm'), el = this.bone(r, 'LeftForeArm'); if (!arm || !el) return;
      const scene = r.root.getScene();
      const c = BABYLON.MeshBuilder.CreateCylinder('fcCap', { height: 0.05, diameter: 0.125, tessellation: 12 }, scene);
      this.atRest(r, () => {
        const a = this.local(r, arm), b = this.local(r, el);
        const mid = BABYLON.Vector3.Lerp(a, b, 0.42), dir = b.subtract(a).normalize();
        c.position = mid;
        const q = new BABYLON.Quaternion(); BABYLON.Quaternion.FromUnitVectorsToRef(new BABYLON.Vector3(0, 1, 0), dir, q); c.rotationQuaternion = q;
      });
      c.material = this.lib.tex.capMat || (this.lib.tex.capMat = Object.assign(new BABYLON.StandardMaterial('fcCapM', scene), { diffuseColor: new BABYLON.Color3(1, 0.82, 0.1), emissiveColor: new BABYLON.Color3(0.2, 0.16, 0.02) }));
      c.fcTag = 'cap'; this.attach(r, c, 'LeftArm');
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
