/* FOOTBALL CAREER 3D - estádio 3D procedural (gramado, linhas, traves, redes, arquibancadas,
   torcida, placas, túnel, refletores, céu dinâmico com dia e noite) */
(function (FC) {
  'use strict';
  const U = FC.U;
  const SPONSORS = ['VOLTA ENERGIA', 'NORTE BANK', 'PIXEL TELECOM', 'AURORA AIR', 'MAREA SEGUROS', 'ZENITH MOTORS', 'SERRA CAFÉ', 'KAIRO SPORTS', 'FOOTBALL CAREER 3D', 'RIO AZUL BEBIDAS'];

  function c3(hex) { const r = U.hexToRgb(hex); return new BABYLON.Color3(r[0], r[1], r[2]); }
  function mixHex(a, b, t) { const x = U.hexToRgb(a), y = U.hexToRgb(b); return new BABYLON.Color3(U.lerp(x[0], y[0], t), U.lerp(x[1], y[1], t), U.lerp(x[2], y[2], t)); }

  function mat(scene, name, color, opts) {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = typeof color === 'string' ? c3(color) : color;
    m.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
    if (opts && opts.emissive) m.emissiveColor = typeof opts.emissive === 'string' ? c3(opts.emissive) : opts.emissive;
    return m;
  }

  // ---------- texturas ----------
  function pitchTexture(scene, q) {
    const W = q === 'high' ? 4096 : q === 'low' ? 1024 : 2048, H = W / 2;
    const tex = new BABYLON.DynamicTexture('pitchTex', { width: W, height: H }, scene, true);
    const ctx = tex.getContext();
    const GW = 130, GH = 96;
    // listras do corte da grama
    const nStripes = 22;
    for (let i = 0; i < nStripes; i++) {
      ctx.fillStyle = i % 2 ? '#3d8b37' : '#347c30';
      ctx.fillRect(Math.floor(i * W / nStripes), 0, Math.ceil(W / nStripes) + 1, H);
    }
    // ruído da grama
    const rnd = FC.makeRng(42);
    const n = q === 'low' ? 9000 : q === 'high' ? 90000 : 36000;
    for (let i = 0; i < n; i++) {
      const v = rnd();
      ctx.fillStyle = v < 0.5 ? 'rgba(20,60,18,0.18)' : v < 0.85 ? 'rgba(120,180,90,0.10)' : 'rgba(90,70,40,0.08)';
      ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 2);
    }
    // desgaste nas áreas
    ctx.save();
    ctx.setTransform(W / GW, 0, 0, -H / GH, W / 2, H / 2);
    for (const sx of [-1, 1]) {
      const g = ctx.createRadialGradient(sx * 49, 0, 0, sx * 49, 0, 8);
      g.addColorStop(0, 'rgba(110,95,55,0.35)'); g.addColorStop(1, 'rgba(110,95,55,0)');
      ctx.fillStyle = g; ctx.fillRect(sx * 49 - 9, -9, 18, 18);
    }
    // linhas
    ctx.strokeStyle = 'rgba(250,250,245,0.95)';
    ctx.lineWidth = 0.16;
    const P = FC.PITCH;
    ctx.strokeRect(-P.HL, -P.HW, P.HL * 2, P.HW * 2);
    ctx.beginPath(); ctx.moveTo(0, -P.HW); ctx.lineTo(0, P.HW); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, P.CIRCLE, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(250,250,245,0.95)';
    ctx.beginPath(); ctx.arc(0, 0, 0.25, 0, Math.PI * 2); ctx.fill();
    for (const sx of [-1, 1]) {
      const gx = sx * P.HL;
      ctx.strokeRect(Math.min(gx, gx - sx * P.BOX_L), -P.BOX_W, P.BOX_L, P.BOX_W * 2);
      ctx.strokeRect(Math.min(gx, gx - sx * P.SIX_L), -P.SIX_W, P.SIX_L, P.SIX_W * 2);
      const spot = gx - sx * P.PEN;
      ctx.beginPath(); ctx.arc(spot, 0, 0.22, 0, Math.PI * 2); ctx.fill();
      const a = Math.acos((P.BOX_L - P.PEN) / P.CIRCLE);
      ctx.beginPath();
      if (sx > 0) ctx.arc(spot, 0, P.CIRCLE, Math.PI - a, Math.PI + a); else ctx.arc(spot, 0, P.CIRCLE, -a, a);
      ctx.stroke();
      for (const sz of [-1, 1]) { const mid = Math.atan2(-sz, -sx); ctx.beginPath(); ctx.arc(gx, sz * P.HW, 1, mid - Math.PI / 4, mid + Math.PI / 4); ctx.stroke(); }
    }
    ctx.restore();
    tex.update();
    tex.anisotropicLevel = q === 'low' ? 2 : 8;
    return tex;
  }

  function crowdTexture(scene, name, colors, density) {
    const W = 1024, H = 512;
    const tex = new BABYLON.DynamicTexture(name, { width: W, height: H }, scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#2b2f36'; ctx.fillRect(0, 0, W, H);
    const rnd = FC.makeRng(name.length * 977);
    const rows = 22, rh = H / rows;
    const skins = ['#f1c9a5', '#d9a77c', '#a8714a', '#6b4329'];
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = r % 2 ? '#3a3f48' : '#343941';
      ctx.fillRect(0, y + rh * 0.55, W, rh * 0.45);
      for (let x = 2; x < W; x += 9 + rnd() * 3) {
        if (rnd() > density) continue;
        const col = rnd() < 0.8 ? colors[Math.floor(rnd() * colors.length)] : ['#ffffff', '#222222', '#9aa3ad', '#c0392b', '#2c3e50'][Math.floor(rnd() * 5)];
        ctx.fillStyle = col;
        ctx.fillRect(x, y + rh * 0.34, 7, rh * 0.5);
        ctx.fillStyle = skins[Math.floor(rnd() * 4)];
        ctx.beginPath(); ctx.arc(x + 3.5, y + rh * 0.26, 3.2, 0, Math.PI * 2); ctx.fill();
        if (rnd() < 0.1) { ctx.fillStyle = col; ctx.fillRect(x - 1, y + rh * 0.02, 2, rh * 0.3); ctx.fillRect(x + 7, y + rh * 0.02, 2, rh * 0.3); }
      }
    }
    tex.update();
    return tex;
  }

  function adsTexture(scene) {
    const W = 2048, H = 64;
    const tex = new BABYLON.DynamicTexture('adsTex', { width: W, height: H }, scene, true);
    const ctx = tex.getContext();
    const seg = W / 5;
    const bg = ['#0b1f3a', '#101010', '#7a0f12', '#0d3b2a', '#262a33'];
    const fg = ['#ffd23f', '#ffffff', '#ffffff', '#b8ff5c', '#5ce1ff'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = bg[i]; ctx.fillRect(i * seg, 0, seg, H);
      ctx.fillStyle = fg[i];
      ctx.font = 'bold 40px Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(SPONSORS[(i * 3) % SPONSORS.length], i * seg + seg / 2, H / 2 + 2);
    }
    tex.update();
    tex.wrapU = BABYLON.Texture.WRAP_ADDRESSMODE;
    return tex;
  }

  function netTexture(scene) {
    const tex = new BABYLON.DynamicTexture('netTex', { width: 128, height: 128 }, scene, true);
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,1)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 128; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke(); }
    tex.hasAlpha = true;
    tex.update();
    return tex;
  }

  function cloudTexture(scene) {
    const S = 1024;
    const tex = new BABYLON.DynamicTexture('cloudTex', { width: S, height: S }, scene, true);
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, S, S);
    const rnd = FC.makeRng(7);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * S, y = rnd() * S, r = 40 + rnd() * 120;
      for (let k = 0; k < 6; k++) {
        const ox = x + (rnd() - 0.5) * r * 1.6, oy = y + (rnd() - 0.5) * r * 0.6;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r * 0.7);
        g.addColorStop(0, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(ox - r, oy - r, r * 2, r * 2);
      }
    }
    tex.hasAlpha = true;
    tex.update();
    return tex;
  }

  function lampTexture(scene) {
    const tex = new BABYLON.DynamicTexture('lampTex', { width: 128, height: 64 }, scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#20232a'; ctx.fillRect(0, 0, 128, 64);
    for (let y = 6; y < 64; y += 14) for (let x = 6; x < 128; x += 14) {
      const g = ctx.createRadialGradient(x + 5, y + 5, 0, x + 5, y + 5, 7);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#9fb6d6');
      ctx.fillStyle = g; ctx.fillRect(x, y, 10, 10);
    }
    tex.update();
    return tex;
  }

  // ---------- construção ----------
  const Stadium = {
    build(scene, opts) {
      opts = opts || {};
      const q = opts.quality || 'medium';
      const S = { scene, meshes: [], mats: {}, crowd: [], tod: 0, cloudOff: 0, cheerT: 0, netPulse: [0, 0], nets: [[], []] };
      const statics = {};
      const keep = (m, group) => { m.isPickable = false; if (group) (statics[group] = statics[group] || []).push(m); else S.meshes.push(m); return m; };
      S.warnings = [];
      const safe = (name, fn) => { try { fn(); } catch (e) { console.error('Estádio/' + name, e); S.warnings.push(name + ': ' + (e && e.message)); } };

      // ---- céu (domo com cores por vértice) ----
      S.low = q === 'low';
      safe('céu', () => {
      const sky = BABYLON.MeshBuilder.CreateSphere('sky', { diameter: 1600, segments: 16, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
      const skyMat = new BABYLON.StandardMaterial('skyMat', scene);
      skyMat.disableLighting = true; skyMat.diffuseColor = new BABYLON.Color3(1, 1, 1); skyMat.fogEnabled = false; skyMat.backFaceCulling = false;
      sky.material = skyMat; sky.infiniteDistance = true; sky.isPickable = false; sky.applyFog = false;
      const skyPos = sky.getVerticesData(BABYLON.VertexBuffer.PositionKind);
      S.skyColors = new Float32Array(skyPos.length / 3 * 4);
      sky.setVerticesData(BABYLON.VertexBuffer.ColorKind, S.skyColors, true, 4);
      S.sky = sky; S.skyPos = skyPos;

      const clouds = BABYLON.MeshBuilder.CreateGround('clouds', { width: 2600, height: 2600 }, scene);
      clouds.position.y = 210;
      const cm = new BABYLON.StandardMaterial('cloudMat', scene);
      cm.diffuseTexture = cloudTexture(scene); cm.diffuseTexture.uScale = 2; cm.diffuseTexture.vScale = 2;
      cm.useAlphaFromDiffuseTexture = true; cm.backFaceCulling = false; cm.disableLighting = true;
      cm.emissiveColor = new BABYLON.Color3(1, 1, 1); cm.fogEnabled = false;
      clouds.material = cm; clouds.isPickable = false; clouds.applyFog = false;
      if (q === 'low') clouds.setEnabled(false);
      S.clouds = clouds; S.cloudMat = cm;
      });

      // ---- luzes ----
      const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
      const sun = new BABYLON.DirectionalLight('sun', new BABYLON.Vector3(-0.35, -1, 0.3), scene);
      sun.position = new BABYLON.Vector3(60, 120, -60);
      S.hemi = hemi; S.sun = sun;

      // ---- gramado ----
      safe('gramado', () => {
      const ground = BABYLON.MeshBuilder.CreateGround('pitch', { width: 130, height: 96 }, scene);
      const gm = new BABYLON.StandardMaterial('pitchMat', scene);
      gm.diffuseTexture = pitchTexture(scene, q);
      gm.specularColor = new BABYLON.Color3(0.02, 0.03, 0.02);
      ground.material = gm; ground.receiveShadows = true; ground.isPickable = false;
      S.ground = ground;
      });
      // entorno (pista)
      const apron = BABYLON.MeshBuilder.CreateGround('apron', { width: 240, height: 200 }, scene);
      apron.position.y = -0.03;
      apron.material = mat(scene, 'apronMat', '#2c5f2a');
      keep(apron);

      const concrete = mat(scene, 'concrete', '#8a8f98');
      const darkC = mat(scene, 'darkConcrete', '#3b4048');
      const roofM = mat(scene, 'roofMat', '#c9ced6');
      const white = mat(scene, 'whiteMat', '#f4f4f4', { emissive: '#303030' });
      S.mats.concrete = concrete;

      // ---- traves e redes ----
      const P = FC.PITCH;
      safe('traves e redes', () => {
      const netTex = netTexture(scene);
      const netMat = new BABYLON.StandardMaterial('netMat', scene);
      netMat.diffuseTexture = netTex; netMat.backFaceCulling = false; netMat.emissiveColor = new BABYLON.Color3(0.45, 0.45, 0.45);
      netMat.specularColor = new BABYLON.Color3(0, 0, 0);
      for (const sx of [-1, 1]) {
        const gx = sx * P.HL;
        const post = (name, x, y, z, h, rotX, rotZ, r) => {
          const c = BABYLON.MeshBuilder.CreateCylinder(name, { height: h, diameter: (r || P.POST_R) * 2, tessellation: 12 }, scene);
          c.position.set(x, y, z); if (rotX) c.rotation.x = rotX; if (rotZ) c.rotation.z = rotZ;
          c.material = white; keep(c, 'white');
        };
        post('postA', gx, P.GH / 2, -P.GW - P.POST_R, P.GH);
        post('postB', gx, P.GH / 2, P.GW + P.POST_R, P.GH);
        post('bar', gx, P.GH + P.POST_R, 0, P.GW * 2 + P.POST_R * 4, Math.PI / 2);
        const back = gx + sx * P.NET_D;
        post('bpA', back, P.GH * 0.4, -P.GW, P.GH * 0.8, 0, 0, 0.025);
        post('bpB', back, P.GH * 0.4, P.GW, P.GH * 0.8, 0, 0, 0.025);
        // redes
        const nb = BABYLON.MeshBuilder.CreatePlane('netBack', { width: P.GW * 2, height: P.GH }, scene);
        nb.position.set(back, P.GH / 2, 0); nb.rotation.y = Math.PI / 2; nb.material = netMat;
        const nt = BABYLON.MeshBuilder.CreatePlane('netTop', { width: P.GW * 2, height: P.NET_D * 1.05 }, scene);
        nt.position.set(gx + sx * P.NET_D / 2, P.GH - 0.02, 0); nt.rotation.set(Math.PI / 2, Math.PI / 2, 0); nt.material = netMat;
        const ns1 = BABYLON.MeshBuilder.CreatePlane('netS1', { width: P.NET_D, height: P.GH }, scene);
        ns1.position.set(gx + sx * P.NET_D / 2, P.GH / 2, -P.GW); ns1.material = netMat;
        const ns2 = ns1.clone('netS2'); ns2.position.z = P.GW;
        for (const m of [nb, nt, ns1, ns2]) { m.isPickable = false; S.meshes.push(m); }
        netTex.uScale = 6; netTex.vScale = 2;
        S.nets[sx > 0 ? 1 : 0] = { back: nb, baseX: back };
        // bandeirinhas de escanteio
        for (const sz of [-1, 1]) {
          const pole = BABYLON.MeshBuilder.CreateCylinder('flagPole', { height: 1.5, diameter: 0.04, tessellation: 6 }, scene);
          pole.position.set(gx, 0.75, sz * P.HW); pole.material = white; keep(pole, 'white');
          const flag = BABYLON.MeshBuilder.CreatePlane('flag', { width: 0.45, height: 0.32, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
          flag.position.set(gx - sx * 0.22, 1.32, sz * P.HW); flag.material = S.mats.flag || (S.mats.flag = mat(scene, 'flagMat', '#ffcc00', { emissive: '#553300' }));
          keep(flag, 'flag');
        }
      }

      });
      // ---- placas de publicidade (LED) ----
      safe('placas', () => {
      const adsM = new BABYLON.StandardMaterial('adsMat', scene);
      adsM.diffuseTexture = adsTexture(scene); adsM.emissiveColor = new BABYLON.Color3(0.55, 0.55, 0.55); adsM.specularColor = new BABYLON.Color3(0, 0, 0);
      adsM.backFaceCulling = false;
      S.adsTex = adsM.diffuseTexture;
      const board = (len, x, z, ry) => {
        const b = BABYLON.MeshBuilder.CreatePlane('ad', { width: len, height: 0.95 }, scene);
        b.position.set(x, 0.48, z); b.rotation.y = ry; b.material = adsM;
        b.isPickable = false; S.meshes.push(b);
        b.material.diffuseTexture.uScale = 1;
        return b;
      };
      board(104, 0, P.HW + 4.2, 0);
      board(46, -30, -P.HW - 4.2, Math.PI); board(46, 30, -P.HW - 4.2, Math.PI);
      board(40, P.HL + 4.5, -12, Math.PI / 2); board(40, -P.HL - 4.5, 12, -Math.PI / 2);
      board(40, P.HL + 4.5, 12, Math.PI / 2); board(40, -P.HL - 4.5, -12, -Math.PI / 2);
      });

      // ---- arquibancadas ----
      S.crowdMats = [];
      safe('arquibancadas', () => {
      const crowdMat = (name) => {
        const m = new BABYLON.StandardMaterial(name, scene);
        m.specularColor = new BABYLON.Color3(0, 0, 0);
        m.emissiveColor = new BABYLON.Color3(0.12, 0.12, 0.12);
        S.crowdMats.push(m);
        return m;
      };
      S.crowdMatSide = crowdMat('crowdSide');
      S.crowdMatHome = crowdMat('crowdHome');
      S.crowdMatAway = crowdMat('crowdAway');
      Stadium.setCrowd(S, ['#c8102e', '#ffffff'], ['#1d4fa0', '#ffffff']);
      const stand = (name, L, root, ry, cm, isMain) => {
        const node = new BABYLON.TransformNode(name, scene);
        node.position.copyFrom(root); node.rotation.y = ry;
        const add = (m, group) => { m.parent = node; keep(m, group); return m; };
        const box = (w, h, d, x, y, z, m, group) => { const b = BABYLON.MeshBuilder.CreateBox('sb', { width: w, height: h, depth: d }, scene); b.position.set(x, y, z); b.material = m; return add(b, group); };
        box(L, 1.3, 0.5, 0, 0.65, 0, darkC, 'dark');
        const lowRun = 17.5, lowRise = 8.8, lowLen = Math.hypot(lowRun, lowRise);
        const lower = BABYLON.MeshBuilder.CreatePlane('crowdLow', { width: L, height: lowLen }, scene);
        lower.position.set(0, 1.3 + lowRise / 2, 0.4 + lowRun / 2); lower.rotation.x = Math.PI / 2 - Math.atan2(lowRise, lowRun);
        lower.material = cm; add(lower); S.crowd.push(lower);
        // estrutura sob a arquibancada inferior (preenche a lateral)
        box(0.6, lowRise + 1.3, lowRun, -L / 2, (lowRise + 1.3) / 2, 0.4 + lowRun / 2, concrete, 'concrete');
        box(0.6, lowRise + 1.3, lowRun, L / 2, (lowRise + 1.3) / 2, 0.4 + lowRun / 2, concrete, 'concrete');
        // anel intermediário
        box(L, 2.2, 1.2, 0, lowRise + 2.4, lowRun + 1.2, darkC, 'dark');
        const upRun = 15, upRise = 12, upLen = Math.hypot(upRun, upRise);
        const upper = BABYLON.MeshBuilder.CreatePlane('crowdUp', { width: L, height: upLen }, scene);
        upper.position.set(0, lowRise + 3.4 + upRise / 2, lowRun + 2 + upRun / 2); upper.rotation.x = Math.PI / 2 - Math.atan2(upRise, upRun);
        upper.material = cm; add(upper); S.crowd.push(upper);
        box(0.6, upRise + lowRise + 4, upRun + lowRun + 3, -L / 2, (upRise + lowRise + 4) / 2, (upRun + lowRun + 3) / 2, concrete, 'concrete');
        box(0.6, upRise + lowRise + 4, upRun + lowRun + 3, L / 2, (upRise + lowRise + 4) / 2, (upRun + lowRun + 3) / 2, concrete, 'concrete');
        box(L, lowRise + upRise + 8, 0.8, 0, (lowRise + upRise + 8) / 2, lowRun + upRun + 3, concrete, 'concrete');
        // cobertura
        const roof = box(L + 2, 0.5, upRun + lowRun * 0.55, 0, lowRise + upRise + 9, lowRun * 0.45 + upRun / 2 + 3, roofM, 'roof');
        roof.rotation.x = -0.06;
        if (isMain) {
          // túnel de entrada dos jogadores
          const tunnelDark = mat(scene, 'tunnelDark', '#050505');
          box(4.4, 3.2, 0.3, 0, 1.6, -0.3, tunnelDark, 'tunnel');
          const tm = mat(scene, 'tunnelMat', '#2a2e36');
          box(0.25, 2.8, 6.5, -2.1, 1.4, -3.4, tm, 'tunnel2');
          box(0.25, 2.8, 6.5, 2.1, 1.4, -3.4, tm, 'tunnel2');
          box(4.5, 0.25, 6.5, 0, 2.9, -3.4, tm, 'tunnel2');
          // bancos de reservas
          for (const bx of [-12, 12]) {
            box(7, 0.2, 2, bx, 2.2, -4.5, roofM, 'roof');
            box(7, 1.0, 1.4, bx, 0.5, -4.2, darkC, 'dark');
          }
        }
        return node;
      };
      stand('standN', 152, new BABYLON.Vector3(0, 0, 42), 0, S.crowdMatSide, false);
      stand('standS', 152, new BABYLON.Vector3(0, 0, -42), Math.PI, S.crowdMatSide, true);
      stand('standE', 86, new BABYLON.Vector3(62, 0, 0), Math.PI / 2, S.crowdMatAway, false);
      stand('standW', 86, new BABYLON.Vector3(-62, 0, 0), -Math.PI / 2, S.crowdMatHome, false);
      });

      // ---- telão (placar eletrônico) acima da arquibancada norte ----
      safe('telão', () => {
        const tex = new BABYLON.DynamicTexture('screenTex', { width: 512, height: 224 }, scene, true);
        const sm = new BABYLON.StandardMaterial('screenMat', scene);
        sm.diffuseTexture = tex; sm.emissiveTexture = tex; sm.emissiveColor = new BABYLON.Color3(1, 1, 1);
        sm.specularColor = new BABYLON.Color3(0, 0, 0); sm.disableLighting = true; sm.backFaceCulling = false;
        const scr = BABYLON.MeshBuilder.CreatePlane('telao', { width: 30, height: 13 }, scene);
        scr.position.set(0, 33, 66); scr.material = sm; scr.isPickable = false;
        const frame = BABYLON.MeshBuilder.CreateBox('telaoFrame', { width: 31.4, height: 14.4, depth: 0.8 }, scene);
        frame.position.set(0, 33, 66.6); frame.material = darkC; keep(frame);
        S.meshes.push(scr); S.screenTex = tex; S.screen = scr;
        Stadium.setScreen(S, { title: 'FOOTBALL CAREER 3D' });
      });

      // ---- refletores ----
      safe('refletores', () => {
      const lampM = new BABYLON.StandardMaterial('lampMat', scene);
      lampM.diffuseTexture = lampTexture(scene); lampM.specularColor = new BABYLON.Color3(0, 0, 0);
      S.lampMat = lampM;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const pole = BABYLON.MeshBuilder.CreateCylinder('fpole', { height: 50, diameterTop: 0.8, diameterBottom: 1.4, tessellation: 8 }, scene);
        pole.position.set(sx * 84, 25, sz * 66); pole.material = concrete; keep(pole, 'concrete');
        const head = BABYLON.MeshBuilder.CreatePlane('flamp', { width: 11, height: 5.5, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
        head.position.set(sx * 82, 50, sz * 64.5);
        head.rotation.y = Math.atan2(sx, sz);
        head.rotation.x = -0.45;
        head.material = lampM; keep(head);
      }
      });

      // ---- junta malhas estáticas por material (menos chamadas de desenho) ----
      for (const g in statics) {
        const list = statics[g];
        if (list.length > 1 && BABYLON.Mesh.MergeMeshes) {
          let merged = null;
          try { merged = BABYLON.Mesh.MergeMeshes(list, true, true); } catch (e) { S.warnings.push('otimização: ' + e.message); }
          if (merged) { merged.isPickable = false; merged.freezeWorldMatrix(); S.meshes.push(merged); continue; }
        }
        list.forEach((m) => S.meshes.push(m));
      }
      for (const m of S.meshes) if (m.freezeWorldMatrix && !m.isDisposed() && S.crowd.indexOf(m) < 0 && !S.nets.some((n) => n && n.back === m)) { m.freezeWorldMatrix(); m.doNotSyncBoundingInfo = true; }

      Stadium.setTimeOfDay(S, opts.tod != null ? opts.tod : 0.15);
      return S;
    },

    setCrowd(S, homeColors, awayColors) {
      if (!S.crowdMatSide) return;
      const sc = S.scene;
      const old = [S.crowdMatSide.diffuseTexture, S.crowdMatHome.diffuseTexture, S.crowdMatAway.diffuseTexture];
      S.crowdMatSide.diffuseTexture = crowdTexture(sc, 'crowdSideT', homeColors.concat(homeColors, awayColors), 0.88);
      S.crowdMatHome.diffuseTexture = crowdTexture(sc, 'crowdHomeT', homeColors, 0.93);
      S.crowdMatAway.diffuseTexture = crowdTexture(sc, 'crowdAwayT', awayColors, 0.8);
      for (const m of [S.crowdMatSide, S.crowdMatHome, S.crowdMatAway]) { m.diffuseTexture.uScale = 5; m.diffuseTexture.vScale = 1.4; }
      old.forEach((t) => t && t.dispose());
    },

    // 0 = dia claro, 0.5 = entardecer, 1 = noite
    setTimeOfDay(S, tod) {
      S.tod = tod;
      const k = (a, b, c) => (tod < 0.5 ? mixHex(a, b, tod * 2) : mixHex(b, c, (tod - 0.5) * 2));
      const top = k('#2f74c9', '#3a3f7a', '#03060f');
      const hor = k('#b9d9f2', '#f2a35e', '#132140');
      const pos = S.skyPos || [], col = S.skyColors;
      for (let i = 0, j = 0; S.sky && i < pos.length; i += 3, j += 4) {
        const y = U.clamp(pos[i + 1] / 800, -1, 1);
        const t = Math.pow(U.clamp(y * 1.4 + 0.05, 0, 1), 0.6);
        col[j] = U.lerp(hor.r, top.r, t); col[j + 1] = U.lerp(hor.g, top.g, t); col[j + 2] = U.lerp(hor.b, top.b, t); col[j + 3] = 1;
      }
      if (S.sky) S.sky.updateVerticesData(BABYLON.VertexBuffer.ColorKind, col);
      const sc = S.scene;
      sc.clearColor = new BABYLON.Color4(hor.r, hor.g, hor.b, 1);
      sc.fogMode = S.low ? BABYLON.Scene.FOGMODE_NONE : BABYLON.Scene.FOGMODE_EXP2;
      sc.fogDensity = 0.0016;
      sc.fogColor = new BABYLON.Color3(hor.r, hor.g, hor.b);
      const night = U.clamp((tod - 0.45) / 0.45, 0, 1);
      S.hemi.intensity = U.lerp(0.78, 0.42, night);
      S.hemi.diffuse = mixHex('#ffffff', '#cfd8ff', night);
      S.hemi.groundColor = mixHex('#4a5a3a', '#202833', night);
      S.sun.intensity = U.lerp(1.25, 0.95, night) * (tod > 0.35 && tod < 0.6 ? 0.85 : 1);
      S.sun.diffuse = tod < 0.5 ? mixHex('#fff6e8', '#ffc58a', tod * 2) : mixHex('#ffc58a', '#eef3ff', night);
      const dir = tod < 0.6 ? new BABYLON.Vector3(-0.45 - tod, -1 + tod * 0.6, 0.35) : new BABYLON.Vector3(0.1, -1, 0.2);
      S.sun.direction = dir.normalize();
      if (S.lampMat) S.lampMat.emissiveColor = mixHex('#2a2a2a', '#ffffff', U.clamp((tod - 0.3) / 0.4, 0, 1));
      if (S.cloudMat) { S.cloudMat.emissiveColor = mixHex('#ffffff', '#30364a', night); S.cloudMat.alpha = U.lerp(0.95, 0.35, night); }
      const ce = U.lerp(0.12, 0.3, night);
      for (const m of S.crowdMats) m.emissiveColor = new BABYLON.Color3(ce, ce, ce);
      if (S.weather) Stadium.applyWeather(S);
    },

    // conteúdo do telão: nome do estádio e confronto
    setScreen(S, o) {
      if (!S.screenTex) return;
      const ctx = S.screenTex.getContext(), W = 512, H = 224;
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#05101d'); g.addColorStop(1, '#0d2a1c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (o.home && o.away) {
        const half = (x, c1, c2, t) => { ctx.fillStyle = c1; ctx.fillRect(x - 70, 40, 140, 100); ctx.fillStyle = c2; ctx.fillRect(x - 70, 120, 140, 20); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 52px Arial'; ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.strokeText(t, x, 90); ctx.fillText(t, x, 90); };
        half(110, o.home.c1, o.home.c2, o.home.short); half(402, o.away.c1, o.away.c2, o.away.short);
        ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 60px Arial'; ctx.fillText(o.score || 'x', 256, 92);
      } else { ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px Arial'; ctx.fillText(o.title || '', 256, 95); }
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = 'bold 26px Arial';
      ctx.fillText(String(o.venue || o.sub || '').toUpperCase().slice(0, 30), 256, 188);
      S.screenTex.update();
    },

    // estádio escolhido: cores das cadeiras/torcida e da cobertura
    setVenue(S, v) {
      v = v || {};
      if (v.home && v.away) Stadium.setCrowd(S, [v.home.c1, v.home.c2], [v.away.c1, v.away.c2]);
      const roof = S.scene.getMaterialByName && S.scene.getMaterialByName('roofMat');
      if (roof && v.roof) { const c = U.hexToRgb(v.roof); roof.diffuseColor = new BABYLON.Color3(c[0], c[1], c[2]); }
      S.venue = v;
    },

    // clima: 'sun' | 'cloudy' | 'rain' e intensidade da chuva (0-1); reaplicado a cada mudança de horário
    setWeather(S, w, rain) {
      S.weather = w || 'sun'; S.rainK = w === 'rain' ? U.clamp(rain == null ? 0.6 : rain, 0.1, 1) : 0;
      Stadium.setTimeOfDay(S, S.tod || 0);   // reaplica luz do horário e depois o clima (sem acumular)
      const sc = S.scene;
      if (S.rainPS) { S.rainPS.dispose(); S.rainPS = null; }
      if (S.weather === 'rain' && BABYLON.ParticleSystem) {
        try {
          const cap = S.low ? 900 : 2600;
          const ps = new BABYLON.ParticleSystem('rain', Math.round(cap * S.rainK), sc);
          const t = new BABYLON.DynamicTexture('rainTex', { width: 8, height: 64 }, sc, false);
          const c = t.getContext(); const g = c.createLinearGradient(0, 0, 0, 64);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(225,235,255,0.75)'); g.addColorStop(1, 'rgba(235,240,255,1)'); c.fillStyle = g; c.fillRect(2, 0, 4, 64); c.fillRect(3, 0, 2, 64); t.hasAlpha = true; t.update();
          ps.particleTexture = t;
          ps.emitter = new BABYLON.Vector3(0, 18, 0);
          ps.minEmitBox = new BABYLON.Vector3(-16, 0, -14); ps.maxEmitBox = new BABYLON.Vector3(16, 4, 14);
          ps.direction1 = new BABYLON.Vector3(-1, -30, 0.5); ps.direction2 = new BABYLON.Vector3(1, -34, -0.5);
          ps.minSize = 0.11; ps.maxSize = 0.17; ps.minScaleY = 5; ps.maxScaleY = 8;
          ps.minLifeTime = 0.55; ps.maxLifeTime = 0.7; ps.emitRate = Math.round(cap * S.rainK * 1.4);
          ps.billboardMode = BABYLON.ParticleSystem.BILLBOARDMODE_STRETCHED || 8;
          ps.color1 = new BABYLON.Color4(0.85, 0.9, 1, 0.75); ps.color2 = new BABYLON.Color4(0.8, 0.85, 0.95, 0.55); ps.colorDead = new BABYLON.Color4(1, 1, 1, 0);
          ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
          ps.start();
          S.rainPS = ps;
        } catch (e) { console.warn('chuva', e); }
      }
    },
    applyWeather(S) {
      const w = S.weather || 'sun', sc = S.scene;
      const cloudy = w === 'cloudy' ? 1 : w === 'rain' ? 0.75 + 0.25 * S.rainK : 0;
      if (cloudy > 0) {
        S.hemi.intensity *= 1 - 0.18 * cloudy; S.sun.intensity *= 1 - 0.55 * cloudy;
        const gray = (c, k) => new BABYLON.Color3(U.lerp(c.r, 0.45, k), U.lerp(c.g, 0.47, k), U.lerp(c.b, 0.5, k));
        sc.clearColor = BABYLON.Color4 ? new BABYLON.Color4(U.lerp(sc.clearColor.r, 0.42, cloudy * 0.7), U.lerp(sc.clearColor.g, 0.44, cloudy * 0.7), U.lerp(sc.clearColor.b, 0.48, cloudy * 0.7), 1) : sc.clearColor;
        if (sc.fogColor) sc.fogColor = gray(sc.fogColor, cloudy * 0.7);
        if (!S.low) { sc.fogMode = BABYLON.Scene.FOGMODE_EXP2; sc.fogDensity = 0.0016 + 0.0035 * cloudy; }
        if (S.sky && S.skyColors) {
          const col = S.skyColors;
          for (let j = 0; j < col.length; j += 4) { col[j] = U.lerp(col[j], 0.45, cloudy * 0.75); col[j + 1] = U.lerp(col[j + 1], 0.47, cloudy * 0.75); col[j + 2] = U.lerp(col[j + 2], 0.52, cloudy * 0.75); }
          S.sky.updateVerticesData(BABYLON.VertexBuffer.ColorKind, col);
        }
        if (S.clouds) { S.clouds.setEnabled(true); if (S.cloudMat) S.cloudMat.alpha = Math.min(1, S.cloudMat.alpha + 0.3 * cloudy); }
      }
      // gramado molhado na chuva: mais brilho
      const pm = S.ground && S.ground.material;
      if (pm) pm.specularColor = w === 'rain' ? new BABYLON.Color3(0.12 + 0.12 * S.rainK, 0.14 + 0.12 * S.rainK, 0.14 + 0.12 * S.rainK) : new BABYLON.Color3(0.02, 0.03, 0.02);
    },

    cheer(S) { S.cheerT = 3.5; },
    pulseNet(S, side) { S.netPulse[side] = 1; },

    update(S, dt) {
      S.cloudOff += dt * 0.0035;
      if (S.cloudMat && S.cloudMat.diffuseTexture) S.cloudMat.diffuseTexture.uOffset = S.cloudOff;
      if (S.adsTex) S.adsTex.uOffset = (S.adsTex.uOffset + dt * 0.012) % 1;
      // torcida pulando
      if (S.cheerT > 0) {
        S.cheerT -= dt;
        const j = Math.abs(Math.sin(S.cheerT * 11)) * 0.35;
        for (const c of S.crowd) c.position.y = (c._baseY == null ? (c._baseY = c.position.y) : c._baseY) + j;
        for (const m of S.crowdMats) if (m.diffuseTexture) m.diffuseTexture.vOffset = Math.sin(S.cheerT * 9) * 0.004;
      } else if (S.crowd[0] && S.crowd[0]._baseY != null) {
        for (const c of S.crowd) c.position.y = c._baseY;
      }
      for (let s = 0; s < 2; s++) {
        const n = S.nets[s]; if (!n || !n.back) continue;
        if (S.netPulse[s] > 0) S.netPulse[s] = Math.max(0, S.netPulse[s] - dt * 1.4);
        const sx = s === 1 ? 1 : -1;
        n.back.position.x = n.baseX + sx * Math.sin(S.netPulse[s] * Math.PI) * 0.45;
      }
    }
  };
  FC.Stadium = Stadium;
})(window.FC = window.FC || {});
