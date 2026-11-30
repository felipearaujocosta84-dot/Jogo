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
  function pitchTexture(scene, q, pp) {
    pp = pp || {};
    const W = q === 'high' || q === 'ultra' ? 4096 : 2048, H = W / 2;   // v8.0: Baixo também em 2048 (linhas nítidas)
    const tex = new BABYLON.DynamicTexture('pitchTex', { width: W, height: H }, scene, true);
    const ctx = tex.getContext();
    const GW = 130, GH = 96;
    // listras do corte da grama
    const nStripes = pp.n || 22, ca = pp.a || '#3d8b37', cb = pp.b || '#347c30';
    for (let i = 0; i < nStripes; i++) {
      ctx.fillStyle = i % 2 ? ca : cb;
      ctx.fillRect(Math.floor(i * W / nStripes), 0, Math.ceil(W / nStripes) + 1, H);
    }
    if (pp.pattern === 'checker') {            // corte em xadrez
      const nr = 8;
      for (let j = 0; j < nr; j += 2) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, j * H / nr, W, H / nr); }
    }
    // v8.0: variação natural de cor — manchas grandes mais claras/escuras (gramado real nunca tem cor uniforme)
    const rnd = FC.makeRng(42);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W, y = rnd() * H, r = (0.04 + rnd() * 0.09) * W;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = rnd() < 0.5 ? '30,70,25' : '140,190,90';
      g.addColorStop(0, `rgba(${c},${(0.05 + rnd() * 0.06).toFixed(3)})`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // ruído da grama
    const n = q === 'low' ? 30000 : q === 'high' || q === 'ultra' ? 110000 : 50000;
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
    tex.anisotropicLevel = q === 'low' ? 4 : q === 'ultra' ? 16 : 8;
    return tex;
  }
  // v8.0: textura de detalhe repetida (folhas de grama) que só aparece de perto — some com a distância pelas mipmaps
  function grassDetailTexture(scene) {
    const N = 256, tex = new BABYLON.DynamicTexture('grassDetail', { width: N, height: N }, scene, true);
    const ctx = tex.getContext(), img = ctx.createImageData(N, N), rnd = FC.makeRng(7);
    for (let i = 0; i < N * N; i++) {
      const v = 236 + (rnd() - 0.5) * 34;   // multiplicador perto de 1 (0,86-1,0): escurece de leve, nunca apaga a cor
      img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
    }
    // riscos verticais (folhas)
    for (let k = 0; k < 2200; k++) {
      const x = (rnd() * N) | 0, y0 = (rnd() * N) | 0, len = 3 + (rnd() * 7) | 0, dv = rnd() < 0.5 ? -38 : 34;
      for (let j = 0; j < len; j++) { const y = (y0 + j) % N, o = (y * N + x) * 4; const v = Math.max(190, Math.min(255, img.data[o] + dv * 0.6)); img.data[o] = img.data[o + 1] = img.data[o + 2] = v; }
    }
    ctx.putImageData(img, 0, 0); tex.update(); tex.wrapU = tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    tex.uScale = 110; tex.vScale = 80; tex.anisotropicLevel = 4;
    return tex;
  }

  function crowdTexture(scene, name, colors, density, seat) {
    const W = 1024, H = 512;
    const tex = new BABYLON.DynamicTexture(name, { width: W, height: H }, scene, true);
    const ctx = tex.getContext();
    seat = seat || '#2b2f36';
    ctx.fillStyle = seat; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H);
    const rnd = FC.makeRng(name.length * 977);
    const rows = 22, rh = H / rows;
    const skins = ['#f1c9a5', '#d9a77c', '#a8714a', '#6b4329'];
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = seat; ctx.globalAlpha = r % 2 ? 0.95 : 0.8;
      ctx.fillRect(0, y + rh * 0.5, W, rh * 0.5); ctx.globalAlpha = 1;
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

  // ---------- texturas da arquitetura (fachadas, camarotes) ----------
  function facadeTexture(scene, name, f) {
    const S = 512;
    const tex = new BABYLON.DynamicTexture(name, { width: S, height: S }, scene, true);
    const ctx = tex.getContext();
    const col = f.color || '#9aa1a8', st = f.stripe || '#ffffff';
    ctx.fillStyle = col; ctx.fillRect(0, 0, S, S);
    const t = f.type;
    if (t === 'cushions') {                       // almofadas infladas em losango
      for (let y = -64; y < S + 64; y += 64) for (let x = -64; x < S + 64; x += 128) {
        const ox = x + ((y / 64) % 2 ? 64 : 0);
        const g = ctx.createRadialGradient(ox, y, 4, ox, y, 62);
        g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, y - 62); ctx.lineTo(ox + 62, y); ctx.lineTo(ox, y + 62); ctx.lineTo(ox - 62, y); ctx.closePath(); ctx.fill();
      }
    } else if (t === 'steel') {                   // lâminas metálicas verticais
      for (let x = 0; x < S; x += 16) { const g = ctx.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, 'rgba(255,255,255,0.45)'); g.addColorStop(0.5, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = g; ctx.fillRect(x, 0, 14, S); }
      for (let y = 0; y < S; y += 128) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, y, S, 3); }
    } else if (t === 'glass') {                   // vidro com caixilhos
      for (let y = 0; y < S; y += 64) for (let x = 0; x < S; x += 64) { const g = ctx.createLinearGradient(x, y, x + 64, y + 64); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(0,20,40,0.25)'); ctx.fillStyle = g; ctx.fillRect(x + 2, y + 2, 60, 60); }
      ctx.fillStyle = 'rgba(30,35,40,0.9)'; for (let x = 0; x < S; x += 64) ctx.fillRect(x, 0, 3, S); for (let y = 0; y < S; y += 64) ctx.fillRect(0, y, S, 3);
    } else if (t === 'brick') {
      for (let y = 0; y < S; y += 16) for (let x = ((y / 16) % 2) * 24; x < S; x += 48) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 + Math.random() * 0.1})`; ctx.fillRect(x, y, 46, 14); }
      ctx.fillStyle = 'rgba(200,190,180,0.35)'; for (let y = 0; y < S; y += 16) ctx.fillRect(0, y + 14, S, 2);
    } else if (t === 'clad') {                    // painéis com faixa na cor do clube
      for (let x = 0; x < S; x += 64) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x, 0, 2, S); }
      ctx.fillStyle = st; ctx.fillRect(0, S * 0.62, S, S * 0.1); ctx.fillRect(0, S * 0.78, S, S * 0.03);
    } else {                                      // concreto / nervuras
      for (let i = 0; i < 1600; i++) { ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; ctx.fillRect(Math.random() * S, Math.random() * S, 3, 3); }
      for (let y = 0; y < S; y += 96) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, y, S, 2); }
    }
    tex.update();
    tex.wrapU = tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    return tex;
  }
  function boxesTexture(scene) {
    const tex = new BABYLON.DynamicTexture('boxesTex', { width: 256, height: 64 }, scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#15191f'; ctx.fillRect(0, 0, 256, 64);
    for (let x = 4; x < 256; x += 32) { const g = ctx.createLinearGradient(0, 8, 0, 56); g.addColorStop(0, '#3d5468'); g.addColorStop(1, '#0d1620'); ctx.fillStyle = g; ctx.fillRect(x, 10, 26, 44); ctx.fillStyle = 'rgba(255,220,150,0.5)'; ctx.fillRect(x + 4, 14, 18, 4); }
    tex.update(); tex.wrapU = tex.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    return tex;
  }

  // =====================================================================
  // construção: ambiente fixo (céu, luzes, gramado, traves) + estádio trocável
  // =====================================================================
  const Stadium = {
    build(scene, opts) {
      opts = opts || {};
      const q = opts.quality || 'medium';
      const S = { scene, q, meshes: [], mats: {}, crowd: [], crowdMats: [], tod: 0, cloudOff: 0, cheerT: 0, netPulse: [0, 0], nets: [[], []], seat: '#2b2f36', attendance: 0.9 };
      S.warnings = [];
      const safe = (name, fn) => { try { fn(); } catch (e) { console.error('Estádio/' + name, e); S.warnings.push(name + ': ' + (e && e.message)); } };
      S.low = q === 'low';

      // ---- céu (domo com cores por vértice) ----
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
        gm.diffuseTexture = pitchTexture(scene, q, null); S.pitchKey = 'default';
        gm.specularColor = new BABYLON.Color3(0.02, 0.03, 0.02);
        // detalhe de perto: textura de folhas repetida multiplicada sobre o gramado (ambientTexture), só do Médio para cima
        if (q !== 'low') { try { gm.ambientTexture = grassDetailTexture(scene); } catch (e) { /* sem detalhe */ } }
        ground.material = gm; ground.receiveShadows = true; ground.isPickable = false;
        S.ground = ground;
      });
      S.mats.white = mat(scene, 'whiteMat', '#f4f4f4', { emissive: '#303030' });

      // ---- traves e redes ----
      const P = FC.PITCH;
      safe('traves e redes', () => {
        const white = S.mats.white;
        const netTex = netTexture(scene);
        const netMat = new BABYLON.StandardMaterial('netMat', scene);
        netMat.diffuseTexture = netTex; netMat.backFaceCulling = false; netMat.emissiveColor = new BABYLON.Color3(0.45, 0.45, 0.45);
        netMat.specularColor = new BABYLON.Color3(0, 0, 0);
        S.netMat = netMat;
        for (const sx of [-1, 1]) {
          const gx = sx * P.HL;
          const post = (name, x, y, z, h, rotX, rotZ, r) => {
            const c = BABYLON.MeshBuilder.CreateCylinder(name, { height: h, diameter: (r || P.POST_R) * 2, tessellation: 12 }, scene);
            c.position.set(x, y, z); if (rotX) c.rotation.x = rotX; if (rotZ) c.rotation.z = rotZ;
            c.material = white; c.isPickable = false; S.meshes.push(c);
          };
          post('postA', gx, P.GH / 2, -P.GW - P.POST_R, P.GH);
          post('postB', gx, P.GH / 2, P.GW + P.POST_R, P.GH);
          post('bar', gx, P.GH + P.POST_R, 0, P.GW * 2 + P.POST_R * 4, Math.PI / 2);
          const back = gx + sx * P.NET_D;
          post('bpA', back, P.GH * 0.4, -P.GW, P.GH * 0.8, 0, 0, 0.025);
          post('bpB', back, P.GH * 0.4, P.GW, P.GH * 0.8, 0, 0, 0.025);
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
          for (const sz of [-1, 1]) {
            const pole = BABYLON.MeshBuilder.CreateCylinder('flagPole', { height: 1.5, diameter: 0.04, tessellation: 6 }, scene);
            pole.position.set(gx, 0.75, sz * P.HW); pole.material = white; pole.isPickable = false; S.meshes.push(pole);
            const flag = BABYLON.MeshBuilder.CreatePlane('flag', { width: 0.45, height: 0.32, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
            flag.position.set(gx - sx * 0.22, 1.32, sz * P.HW); flag.material = S.mats.flag || (S.mats.flag = mat(scene, 'flagMat', '#ffcc00', { emissive: '#553300' }));
            flag.isPickable = false; S.meshes.push(flag);
          }
        }
      });

      // ---- materiais compartilhados (telão, refletores, publicidade, torcida) ----
      safe('materiais', () => {
        const tex = new BABYLON.DynamicTexture('screenTex', { width: 512, height: 224 }, scene, true);
        const sm = new BABYLON.StandardMaterial('screenMat', scene);
        sm.diffuseTexture = tex; sm.emissiveTexture = tex; sm.emissiveColor = new BABYLON.Color3(1, 1, 1);
        sm.specularColor = new BABYLON.Color3(0, 0, 0); sm.disableLighting = true; sm.backFaceCulling = false;
        S.screenTex = tex; S.screenMat = sm;
        const lampM = new BABYLON.StandardMaterial('lampMat', scene);
        lampM.diffuseTexture = lampTexture(scene); lampM.specularColor = new BABYLON.Color3(0, 0, 0); lampM.backFaceCulling = false;
        S.lampMat = lampM;
        const adsM = new BABYLON.StandardMaterial('adsMat', scene);
        adsM.diffuseTexture = adsTexture(scene); adsM.emissiveColor = new BABYLON.Color3(0.55, 0.55, 0.55); adsM.specularColor = new BABYLON.Color3(0, 0, 0);
        adsM.backFaceCulling = false;
        S.adsTex = adsM.diffuseTexture; S.adsMat = adsM;
        const crowdMat = (name) => {
          const m = new BABYLON.StandardMaterial(name, scene);
          m.specularColor = new BABYLON.Color3(0, 0, 0); m.emissiveColor = new BABYLON.Color3(0.12, 0.12, 0.12); m.backFaceCulling = false;
          S.crowdMats.push(m); return m;
        };
        S.crowdMatSide = crowdMat('crowdSide'); S.crowdMatHome = crowdMat('crowdHome'); S.crowdMatAway = crowdMat('crowdAway');
        S.mats.boxes = new BABYLON.StandardMaterial('boxesMat', scene);
        S.mats.boxes.diffuseTexture = boxesTexture(scene); S.mats.boxes.emissiveColor = new BABYLON.Color3(0.25, 0.25, 0.25); S.mats.boxes.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2); S.mats.boxes.backFaceCulling = false;
      });

      Stadium.setStadium(S, opts.stadium || (FC.Stadiums ? FC.Stadiums.neutral('menu', 'Football Career 3D') : null));
      Stadium.setCrowd(S, ['#c8102e', '#ffffff'], ['#1d4fa0', '#ffffff']);
      Stadium.setScreen(S, { title: 'FOOTBALL CAREER 3D' });
      Stadium.setTimeOfDay(S, opts.tod != null ? opts.tod : 0.15);
      return S;
    },

    // ------------------------------------------------------------------
    // troca de estádio: desmonta o anterior e constrói o novo (sob demanda)
    // ------------------------------------------------------------------
    setStadium(S, def) {
      if (!def) return;
      if (S.def && S.def.id === def.id && S.venue) return;
      Stadium.disposeVenue(S);
      S.def = def;
      try { buildVenue(S, def); } catch (e) { console.error('Estádio ' + def.id, e); S.warnings.push('estádio ' + def.id + ': ' + e.message); }
      // v8.0: arquibancadas, coberturas e placas não se mexem: congela a matriz de posição (menos cálculo por quadro)
      try {
        const moving = new Set(S.crowd || []);
        if (S.venue) for (const m of S.venue.meshes) if (!moving.has(m) && m.freezeWorldMatrix && !m.isDisposed()) { m.computeWorldMatrix(true); m.freezeWorldMatrix(); }
        if (S.ground && !S.ground._fz) { S.ground.freezeWorldMatrix(); S.ground._fz = true; }
      } catch (e) { /* */ }
      // gramado com o corte do estádio
      const key = JSON.stringify(def.pitch || {});
      if (S.ground && key !== S.pitchKey) {
        const old = S.ground.material.diffuseTexture;
        S.ground.material.diffuseTexture = pitchTexture(S.scene, S.q, def.pitch);
        S.pitchKey = key; if (old) old.dispose();
      }
      if (S.lastCrowd) Stadium.setCrowd(S, S.lastCrowd[0], S.lastCrowd[1]);
      if (S.weather) Stadium.applyWeather(S);
      Stadium.setTimeOfDay(S, S.tod || 0);
    },
    // esconde o estádio inteiro (cerimônia e galeria acontecem em outro cenário)
    setHidden(S, hidden) {
      if (!!S.hidden === !!hidden) return;
      S.hidden = !!hidden;
      const on = !hidden;
      S.meshes.forEach((m) => m.setEnabled(on));
      if (S.venue && S.venue.root) { S.venue.root.setEnabled(on); S.venue.meshes.forEach((m) => m.setEnabled(on && !(S.venue.csHidden && S.venue.camSide.indexOf(m) >= 0))); }
      if (S.ground) S.ground.setEnabled(on);
      if (S.sky) S.sky.setEnabled(on);
      if (S.clouds) S.clouds.setEnabled(on && !S.low);
      if (S.fans) S.fans.meshes.forEach((m) => m.setEnabled(on));
      (S.puddleMeshes || []).forEach((m) => m.setEnabled(on));
      if (S.rainPS) { if (hidden) { S.rainSave = S.rainPS.emitRate; S.rainPS.emitRate = 0; } else if (S.rainSave != null) S.rainPS.emitRate = S.rainSave; }
      const sc = S.scene;
      if (hidden) { S.savedFog = sc.fogMode; sc.fogMode = BABYLON.Scene.FOGMODE_NONE; sc.clearColor = new BABYLON.Color4(0.02, 0.02, 0.04, 1); S.hemi.intensity = 0.55; S.hemi.diffuse = new BABYLON.Color3(1, 0.95, 0.9); S.sun.intensity = 0.35; }
      else Stadium.setTimeOfDay(S, S.tod || 0);
    },
    // esconde a parte alta da arquibancada do lado da câmera quando a câmera está dentro dela
    camCull(S, cam) {
      const V = S.venue; if (!V || !V.camSide) return;
      const inside = cam.position.z < -V.B + 0.5;
      if (inside !== V.csHidden) { V.csHidden = inside; V.camSide.forEach((m) => m.setEnabled(!inside)); }
    },
    disposeVenue(S) {
      const V = S.venue; if (!V) return;
      V.meshes.forEach((m) => { try { m.dispose(); } catch (e) { /* */ } });
      V.mats.forEach((m) => { try { m.dispose(true, true); } catch (e) { /* */ } });
      if (V.root) V.root.dispose();
      S.venue = null; S.crowd = []; S.fanSlots = null;
    }
  };

  // =====================================================================
  // gerador da arquitetura a partir da definição (js/data/stadiums.js)
  // =====================================================================
  const SIDES = [{ k: 'S', a: 270 }, { k: 'E', a: 360 }, { k: 'N', a: 450 }, { k: 'W', a: 540 }];
  const prevSide = { S: 'W', E: 'S', N: 'E', W: 'N' }, nextSide = { S: 'E', E: 'N', N: 'W', W: 'S' };

  // corte transversal de uma arquibancada: pontos (o = distância a partir da frente, y = altura)
  function section(tiers) {
    const pts = [{ o: 0, y: 0, k: 'start' }, { o: 0, y: 1.2, k: 'wall' }];
    let o = 0, y = 1.2;
    tiers.forEach((t, i) => {
      if (i > 0) { o += t.back; y += t.gap; pts.push({ o, y, k: 'boxes' }); }
      o += t.run; y += t.rise; pts.push({ o, y, k: 'seat', tier: i });
    });
    pts.push({ o, y: y + 2.2, k: 'back' });
    return pts;
  }

  function buildVenue(S, def) {
    const scene = S.scene, P = FC.PITCH, low = S.low;
    const V = { meshes: [], mats: [], root: new BABYLON.TransformNode('venue', scene), fan: [] };
    S.venue = V;
    const groups = {};
    const add = (m, mt, merge) => { m.isPickable = false; m.material = mt; m.parent = V.root; if (merge !== false) (groups[mt.name] = groups[mt.name] || []).push(m); else V.meshes.push(m); return m; };
    const mk = (name, color, o) => { const m = mat(scene, name + '_' + def.id, color, o); V.mats.push(m); return m; };
    const concrete = mk('concrete', '#8a8f98'), darkC = mk('darkC', '#30353d');
    const roofM = mk('roof', def.roof.color || '#c9ced6'); roofM.backFaceCulling = false;
    roofM.emissiveColor = roofM.diffuseColor.scale(0.42);
    if (def.roof.alpha && def.roof.alpha < 1) { roofM.alpha = def.roof.alpha; roofM.emissiveColor = roofM.diffuseColor.scale(0.55); }
    const facadeMats = {};
    const facadeMat = (f) => {
      const key = f.type + f.color + (f.stripe || '');
      if (facadeMats[key]) return facadeMats[key];
      const m = new BABYLON.StandardMaterial('facade_' + def.id + '_' + Object.keys(facadeMats).length, scene);
      m.diffuseTexture = facadeTexture(scene, m.name + 'T', f); m.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05); m.backFaceCulling = false;
      if (f.type === 'steel' || f.type === 'glass') m.specularColor = new BABYLON.Color3(0.5, 0.5, 0.5);
      if (f.type === 'cushions') { m.emissiveTexture = m.diffuseTexture; m.emissiveColor = new BABYLON.Color3(0.1, 0.1, 0.1); V.glow = m; }
      V.mats.push(m); facadeMats[key] = m; return m;
    };

    const A = P.HL + def.endGap, B = P.HW + def.sideGap;
    const open = !(def.corner > 0) || !(def.cornerScale > 0);
    const r = open ? 0 : Math.min(def.corner, Math.min(A, B) - 2);
    const step = low ? 9 : 6;
    const secs = {}; let maxN = 0;
    for (const sd of SIDES) { secs[sd.k] = section(def.tiers[sd.k] || def.tiers.S); maxN = Math.max(maxN, secs[sd.k].length); }
    for (const k in secs) { const s = secs[k]; while (s.length < maxN) s.splice(s.length - 1, 0, Object.assign({}, s[s.length - 2], { k: 'pad' })); }
    const lerpSec = (s1, s2, f) => s1.map((p, i) => ({ o: U.lerp(p.o, s2[i].o, f), y: U.lerp(p.y, s2[i].y, f), k: p.k, tier: p.tier }));
    const roofOf = (k) => Object.assign({}, def.roof, def.roof[k] || {});
    const hasRoof = (k) => def.roof.type !== 'none' && (!def.roof.sides || def.roof.sides.indexOf(k) >= 0);
    const deg = Math.PI / 180;
    const cc = (aDeg) => { const a = aDeg * deg; return { x: Math.sign(Math.round(Math.cos(a) * 1000)) * (A - r), z: Math.sign(Math.round(Math.sin(a) * 1000)) * (B - r) }; };

    // amostras ao longo de cada lado (com meio canto de cada ponta quando os cantos são fechados)
    const pieces = SIDES.map((sd) => {
      const smp = [];
      const a0 = sd.a;
      const push = (x, z, nx, nz, f, nb) => smp.push({ x, z, nx, nz, f, nb });
      if (!open) {
        const n = Math.max(2, Math.ceil((r * Math.PI / 4) / step));
        const c = cc(a0 - 45);
        for (let i = 0; i < n; i++) { const a = (a0 - 45 + 45 * i / n) * deg; push(c.x + r * Math.cos(a), c.z + r * Math.sin(a), Math.cos(a), Math.sin(a), 0.5 - 0.5 * i / n, prevSide[sd.k]); }
      }
      const nx = Math.round(Math.cos(a0 * deg)), nz = Math.round(Math.sin(a0 * deg));
      const half = open ? (nx ? P.HW + 2 : P.HL + 2) : (nx ? B - r : A - r);
      const len = half * 2, n2 = Math.max(2, Math.ceil(len / step));
      // ordem anti-horária: tangente = (-nz, nx)
      for (let i = 0; i <= n2; i++) { const t = -half + len * i / n2; push(nx * (nx ? A : 0) + (-nz) * t, nz * (nz ? B : 0) + nx * t, nx, nz, 0, null); }
      if (!open) {
        const n = Math.max(2, Math.ceil((r * Math.PI / 4) / step));
        const c = cc(a0 + 45);
        for (let i = 1; i <= n; i++) { const a = (a0 + 45 * i / n) * deg; push(c.x + r * Math.cos(a), c.z + r * Math.sin(a), Math.cos(a), Math.sin(a), 0.5 * i / n, nextSide[sd.k]); }
      }
      // corte por amostra (canto: mistura com o lado vizinho e redução de altura)
      smp.forEach((p) => {
        let sec = secs[sd.k];
        if (p.nb) {
          sec = lerpSec(sec, secs[p.nb], p.f);
          const w = Math.sin(Math.PI * p.f), k = U.lerp(1, def.cornerScale, w);
          sec = sec.map((q) => ({ o: q.o * (0.6 + 0.4 * k), y: q.y * k, k: q.k, tier: q.tier }));
        }
        p.sec = sec;
        if (hasRoof(sd.k)) {
          const R1 = roofOf(sd.k), R2 = p.nb && hasRoof(p.nb) ? roofOf(p.nb) : R1;
          const top = sec[sec.length - 1];
          const clear = U.lerp(R1.clear, R2.clear, p.f || 0), rise = U.lerp(R1.rise || 0, R2.rise || 0, p.f || 0), reach = U.lerp(R1.reach, R2.reach, p.f || 0);
          const th = Math.atan2(p.z / B, p.x / A);
          const wave = def.roof.wave ? def.roof.wave * Math.abs(Math.sin(th)) : 0;
          const hb = top.y + clear + wave;
          p.roof = { ob: top.o + 0.6, yb: hb, of: reach, yf: hb + rise };
          if (p.nb && !hasRoof(p.nb)) p.roof = null;
        }
      });
      return { k: sd.k, smp };
    });
    V.pieces = pieces;
    const at = (p, o, y) => new BABYLON.Vector3(p.x + p.nx * o, y, p.z + p.nz * o);

    const crowdMatOf = (k) => k === 'W' ? S.crowdMatHome : k === 'E' ? S.crowdMatAway : S.crowdMatSide;
    const ribbon = (name, p0, p1, uvLen, vLen, mt, merge) => {
      const uvs = [];
      let d = 0; const n = p0.length;
      const du = [0]; for (let i = 1; i < n; i++) { d += BABYLON.Vector3.Distance(p0[i], p0[i - 1]); du.push(d); }
      for (let i = 0; i < n; i++) uvs.push(new BABYLON.Vector2(du[i] / uvLen, 0));
      for (let i = 0; i < n; i++) uvs.push(new BABYLON.Vector2(du[i] / uvLen, vLen));
      const m = BABYLON.MeshBuilder.CreateRibbon(name, { pathArray: [p0, p1], uvs, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
      return add(m, mt, merge);
    };

    // ---- arquibancadas, camarotes, paredes, fachada, cobertura ----
    V.camSide = [];
    for (const pc of pieces) {
      const smp = pc.smp, sec0 = smp[0].sec, F = Object.assign({}, def.facade, def.facade[pc.k] || {});
      // lado da câmera de transmissão (sul): partes altas ficam separadas para sumirem quando a câmera está dentro delas
      const cs = pc.k === 'S';
      const rb = (name, p0, p1, ul, vl, mt, upper) => { const m = ribbon(name, p0, p1, ul, vl, mt, cs && upper ? false : undefined); if (cs && upper) V.camSide.push(m); return m; };
      for (let j = 1; j < sec0.length; j++) {
        const kind = secs[pc.k][j].k;
        if (kind === 'pad') continue;
        const p0 = smp.map((p) => at(p, p.sec[j - 1].o, p.sec[j - 1].y)), p1 = smp.map((p) => at(p, p.sec[j].o, p.sec[j].y));
        const len = Math.hypot(sec0[j].o - sec0[j - 1].o, sec0[j].y - sec0[j - 1].y);
        if (kind === 'seat') {
          const m = ribbon('seats', p0, p1, 60, Math.max(0.3, len / 19), crowdMatOf(pc.k), false);
          S.crowd.push(m); V.meshes.push(m);
          if (cs && (sec0[j].tier || 0) >= 1) V.camSide.push(m);
          // posições para torcedores 3D nas primeiras fileiras de cada anel
          const rows = low ? 2 : 4;
          for (let rr = 0; rr < rows; rr++) {
            const f = (rr + 0.5) / Math.max(1, len / 0.85);
            if (f > 0.95) break;
            for (let i = 0; i < smp.length - 1; i++) {
              const a = smp[i], b = smp[i + 1], segL = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(segL / 0.75);
              for (let u = 0; u < n; u++) {
                const t = (u + 0.5) / n, sa = a.sec, sb = b.sec;
                const o = U.lerp(U.lerp(sa[j - 1].o, sa[j].o, f), U.lerp(sb[j - 1].o, sb[j].o, f), t);
                const y = U.lerp(U.lerp(sa[j - 1].y, sa[j].y, f), U.lerp(sb[j - 1].y, sb[j].y, f), t);
                const nx = U.lerp(a.nx, b.nx, t), nz = U.lerp(a.nz, b.nz, t);
                V.fan.push({ x: U.lerp(a.x, b.x, t) + nx * o, y, z: U.lerp(a.z, b.z, t) + nz * o, ry: Math.atan2(-nx, -nz), side: pc.k, tier: sec0[j].tier || 0 });
              }
            }
          }
        } else rb(kind, p0, p1, 8, 1, kind === 'boxes' ? S.mats.boxes : darkC, kind !== 'wall');
      }
      // fachada externa (do chão até a cobertura)
      const top = sec0[sec0.length - 1];
      const hTop = smp.map((p) => (p.roof ? p.roof.yb : p.sec[p.sec.length - 1].y) + 0.4);
      const ob = smp.map((p) => p.sec[p.sec.length - 1].o + 0.6);
      const bul = F.bulge || 0;
      const fp0 = smp.map((p, i) => at(p, ob[i], 0)), fp1 = smp.map((p, i) => at(p, ob[i] + bul, hTop[i] * 0.55)), fp2 = smp.map((p, i) => at(p, ob[i], hTop[i]));
      const fm = facadeMat(F);
      rb('facade', fp0, fp1, 14, 1, fm, true); rb('facade', fp1, fp2, 14, 1, fm, true);
      // cobertura
      if (smp.some((p) => p.roof)) {
        const rs = smp.filter((p) => p.roof);
        const r0 = rs.map((p) => at(p, p.roof.ob, p.roof.yb)), r1 = rs.map((p) => at(p, p.roof.of, p.roof.yf));
        rb('roof', r0, r1, 10, 2, roofM, true);
        const r2 = rs.map((p) => at(p, p.roof.of, p.roof.yf - 1.1));
        rb('roofEdge', r1, r2, 10, 1, darkC, true);
        if (def.lights === 'roof') { const l1 = rs.map((p) => at(p, p.roof.of + 0.6, p.roof.yf - 1.15)), l2 = rs.map((p) => at(p, p.roof.of + 1.6, p.roof.yf - 1.2)); rb('lights', l1, l2, 6, 1, S.lampMat, true); }
        // pilares de sustentação na parte de trás das coberturas em balanço
        if (def.roof.type === 'cantilever' && !low) for (let i = 0; i < rs.length; i += 2) { const p = rs[i]; const c = BABYLON.MeshBuilder.CreateBox('col', { width: 0.6, depth: 0.6, height: p.roof.yb }, scene); c.position = at(p, p.roof.ob + 0.4, p.roof.yb / 2); add(c, concrete); }
      }
      // fechamento lateral quando os cantos são abertos
      if (open) for (const e of [smp[0], smp[smp.length - 1]]) {
        const a = e.sec.map((q) => at(e, q.o, q.y)), b = e.sec.map((q) => at(e, q.o, 0));
        ribbon('cap', a, b, 8, 1, concrete);
      }
      V.facadeTop = Math.max(V.facadeTop || 0, top.y);
    }

    // ---- elementos próprios de cada estádio ----
    const ex = def.extras || [];
    const allSmp = pieces.reduce((a, p) => a.concat(p.smp), []);
    if (F_has(def.facade, 'ribs') && !low) {
      const ribM = facadeMat(def.facade);
      const base = BABYLON.MeshBuilder.CreateBox('rib', { width: 1.1, depth: 4, height: 1 }, scene); base.material = ribM; base.isPickable = false; base.parent = V.root; V.meshes.push(base);
      const n = def.facade.ribs || 40, total = allSmp.length;
      for (let i = 0; i < n; i++) {
        const p = allSmp[Math.floor(i * total / n)], top = p.sec[p.sec.length - 1], h = (p.roof ? p.roof.yb : top.y) + 1.5;
        const inst = base.createInstance('ribI'); inst.parent = V.root; inst.scaling.y = h;
        inst.position = at(p, top.o + 2.6, h / 2); inst.rotation.y = Math.atan2(p.nx, p.nz); inst.rotation.x = 0; V.meshes.push(inst);
      }
      base.setEnabled(true); base.scaling.y = 0.01;
    }
    if (ex.indexOf('towers') >= 0) for (const a of [45, 135, 225, 315]) {
      const c = cc(a), d = Math.SQRT1_2, out = r + 40;
      const h = V.facadeTop + 8;
      const t = BABYLON.MeshBuilder.CreateCylinder('tower', { height: h, diameter: 14, tessellation: low ? 10 : 18 }, scene);
      t.position.set(c.x + Math.sign(Math.cos(a * deg)) * d * out, h / 2, c.z + Math.sign(Math.sin(a * deg)) * d * out); add(t, facadeMat(def.facade));
    }
    if (ex.indexOf('arches') >= 0) {                     // arcos atrás do gol (lado leste)
      const pc = pieces.find((p) => p.k === 'E'), top = pc.smp[0].sec[pc.smp[0].sec.length - 1];
      const white = mk('arch', '#f2efe8');
      for (let i = -2; i <= 2; i++) {
        const path = []; const R = 7.5, cx = A + top.o + 4, cz = i * 15.5;
        for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; path.push(new BABYLON.Vector3(cx, top.y + 2 + Math.sin(a) * R * 1.2, cz + Math.cos(a) * R)); }
        add(BABYLON.MeshBuilder.CreateTube('archT', { path, radius: 0.9, tessellation: low ? 6 : 10 }, scene), white);
        const wall = BABYLON.MeshBuilder.CreateBox('archW', { width: 1.5, height: top.y + 2, depth: 2 * R + 1.8 }, scene); wall.position.set(cx, (top.y + 2) / 2, cz); add(wall, white);
      }
    }
    const tube = (name, path, radius, mt) => add(BABYLON.MeshBuilder.CreateTube(name, { path, radius, tessellation: low ? 6 : 8 }, scene), mt);
    if ((ex.indexOf('roofTruss') >= 0 || ex.indexOf('mainTruss') >= 0 || ex.indexOf('roofArc') >= 0 || ex.indexOf('mainArch') >= 0) && !low) {
      const steel = mk('steel', '#e6e9ec');
      for (const pc of pieces) {
        const rs = pc.smp.filter((p) => p.roof); if (rs.length < 2) continue;
        if (ex.indexOf('roofTruss') >= 0) tube('truss', rs.map((p) => at(p, (p.roof.ob + p.roof.of) / 2, (p.roof.yb + p.roof.yf) / 2 + 1.6)), 0.5, steel);
        if (ex.indexOf('mainTruss') >= 0 && pc.k === 'S') tube('truss', rs.map((p) => at(p, p.roof.ob - 2, p.roof.yb + 2.5)), 0.7, steel);
        const archy = (ex.indexOf('roofArc') >= 0 && (pc.k === 'S' || pc.k === 'N')) || (ex.indexOf('mainArch') >= 0 && pc.k === 'S');
        if (archy) { const n = rs.length; tube('arc', rs.map((p, i) => at(p, (p.roof.ob + p.roof.of) / 2, p.roof.yb + 1 + Math.sin(Math.PI * i / (n - 1)) * 9)), 0.8, steel); }
      }
    }
    if (ex.indexOf('cables') >= 0 && !low) {             // cabos da cobertura de membrana
      const lines = [];
      allSmp.forEach((p, i) => { if (i % 2 || !p.roof) return; lines.push([at(p, p.roof.of, p.roof.yf + 0.2), at(p, p.roof.ob, p.roof.yb + 5)]); });
      const ls = BABYLON.MeshBuilder.CreateLineSystem('cables', { lines }, scene); ls.color = new BABYLON.Color3(0.35, 0.35, 0.35); ls.parent = V.root; ls.isPickable = false; V.meshes.push(ls);
    }

    // ---- telões ----
    for (const sc of def.screens || []) {
      if (sc.at === 'ring') {
        const rs = allSmp.filter((p) => p.roof);
        if (rs.length > 2) {
          const r1 = rs.map((p) => at(p, p.roof.of + 0.3, p.roof.yf - 1.3)), r2 = rs.map((p) => at(p, p.roof.of + 0.3, p.roof.yf - 5));
          r1.push(r1[0]); r2.push(r2[0]);
          const m = ribbon('screenRing', r1, r2, 30, 1, S.screenMat, false); V.meshes.push(m);
        }
        continue;
      }
      let p, pos, rot;
      if (sc.at.length === 1) {
        const pc = pieces.find((x) => x.k === sc.at); p = pc.smp[Math.floor(pc.smp.length / 2)];
        const top = p.sec[p.sec.length - 1];
        const ycap = p.roof ? Math.min(p.roof.yf - 1.6, top.y + 9) : top.y + 9;
        pos = at(p, top.o - 0.6, Math.max(top.y - 1, ycap - 5.5));
      } else {
        const sx = sc.at.indexOf('E') >= 0 ? 1 : -1, sz = sc.at.indexOf('N') >= 0 ? 1 : -1;
        p = { x: sx * (A - r * 0.3), z: sz * (B - r * 0.3), nx: sx * Math.SQRT1_2, nz: sz * Math.SQRT1_2 };
        const near = allSmp.reduce((b, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? q : b), allSmp[0]);
        const top = near.sec[near.sec.length - 1];
        pos = open ? new BABYLON.Vector3(sx * (A + 3), 13, sz * (B + 3)) : at(near, top.o * 0.75, top.y * 0.75 + 4.5);
        p = open ? p : near;
      }
      rot = Math.atan2(-p.nx, -p.nz);
      const w = U.clamp(def.capacity / 2600, 12, 30), h = w * 0.44;
      const scr = BABYLON.MeshBuilder.CreatePlane('telao', { width: w, height: h }, scene);
      scr.position = pos.add(new BABYLON.Vector3(0, h / 2, 0)); scr.rotation.y = rot; scr.rotation.y += Math.PI; add(scr, S.screenMat, false);
      const fr = BABYLON.MeshBuilder.CreateBox('telaoFrame', { width: w + 1.2, height: h + 1.2, depth: 0.6 }, scene);
      fr.position = scr.position.add(new BABYLON.Vector3(p.nx * 0.45, 0, p.nz * 0.45)); fr.rotation.y = rot; add(fr, darkC);
      if (open && sc.at.length === 2) { const pole = BABYLON.MeshBuilder.CreateBox('telaoPole', { width: 0.8, depth: 0.8, height: pos.y }, scene); pole.position.set(pos.x, pos.y / 2, pos.z); add(pole, darkC); }
    }

    // ---- refletores em torres (estádios sem iluminação na cobertura) ----
    if (def.lights === 'masts') for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const h = Math.max(38, V.facadeTop + 18), x = sx * (A + 14), z = sz * (B + 12);
      const pole = BABYLON.MeshBuilder.CreateCylinder('fpole', { height: h, diameterTop: 0.8, diameterBottom: 1.4, tessellation: 8 }, scene);
      pole.position.set(x, h / 2, z); add(pole, concrete);
      const head = BABYLON.MeshBuilder.CreatePlane('flamp', { width: 11, height: 5.5 }, scene);
      head.position.set(x - sx * 1.5, h, z - sz * 1.5); head.rotation.y = Math.atan2(sx, sz); head.rotation.x = -0.45; add(head, S.lampMat);
    }

    // ---- entorno: pista ou grama, placas de publicidade, túnel e bancos ----
    const apron = BABYLON.MeshBuilder.CreateGround('apron', { width: 2 * A + 160, height: 2 * B + 160 }, scene);
    apron.position.y = -0.04; add(apron, mk('apron', '#4a524a'), false);
    const inner = BABYLON.MeshBuilder.CreateGround('surround', { width: 2 * A + 4, height: 2 * B + 4 }, scene);
    inner.position.y = -0.03; add(inner, mk('surround', def.track || '#2c5f2a'), false);
    if (def.track) { const g = BABYLON.MeshBuilder.CreateGround('grassEdge', { width: 2 * P.HL + 8, height: 2 * P.HW + 7 }, scene); g.position.y = -0.02; add(g, mk('grassEdge', '#336f2e'), false); }
    const bz = P.HW + U.clamp(def.sideGap - 1.4, 2.6, 4.2), bx = P.HL + U.clamp(def.endGap - 1.6, 2.8, 4.5);
    const board = (len, x, z, ry) => { const b = BABYLON.MeshBuilder.CreatePlane('ad', { width: len, height: 0.95 }, scene); b.position.set(x, 0.48, z); b.rotation.y = ry; add(b, S.adsMat, false); };
    board(104, 0, bz, 0);
    board(46, -30, -bz, Math.PI); board(46, 30, -bz, Math.PI);
    board(40, bx, -12, Math.PI / 2); board(40, -bx, 12, -Math.PI / 2);
    board(40, bx, 12, Math.PI / 2); board(40, -bx, -12, -Math.PI / 2);
    const tunnelDark = mk('tunnelDark', '#050505'), tm = mk('tunnelMat', '#2a2e36');
    const box = (w, h, d, x, y, z, m) => { const b = BABYLON.MeshBuilder.CreateBox('tb', { width: w, height: h, depth: d }, scene); b.position.set(x, y, z); return add(b, m); };
    box(4.4, 3.2, 0.3, 0, 1.6, -B - 0.2, tunnelDark);
    const tl = Math.min(4.5, def.sideGap - 0.8);
    box(0.25, 2.8, tl, -2.1, 1.4, -B + tl / 2, tm); box(0.25, 2.8, tl, 2.1, 1.4, -B + tl / 2, tm); box(4.5, 0.25, tl, 0, 2.9, -B + tl / 2, tm);
    const bench = Math.max(P.HW + 2.2, -(-B + 1.4));
    for (const x of [-12, 12]) { box(7, 0.2, 1.8, x, 2.2, -bench, roofM); box(7, 1.0, 1.3, x, 0.5, -bench + 0.1, darkC); }

    // ---- junta malhas estáticas por material (menos chamadas de desenho) ----
    for (const g in groups) {
      const list = groups[g];
      let merged = null;
      if (list.length > 1 && BABYLON.Mesh.MergeMeshes) { try { merged = BABYLON.Mesh.MergeMeshes(list, true, true); } catch (e) { S.warnings.push('otimização: ' + e.message); } }
      if (merged) { merged.isPickable = false; merged.parent = V.root; merged.freezeWorldMatrix(); V.meshes.push(merged); } else list.forEach((m) => V.meshes.push(m));
    }
    V.meshes.forEach((m) => { if (m.freezeWorldMatrix && S.crowd.indexOf(m) < 0) { try { m.freezeWorldMatrix(); } catch (e) { /* */ } } });
    V.A = A; V.B = B;
    return V;
  }
  function F_has(f, t) { return f && f.type === t; }

  Object.assign(Stadium, {
    setCrowd(S, homeColors, awayColors) {
      if (!S.crowdMatSide) return;
      const sc = S.scene;
      S.lastCrowd = [homeColors, awayColors];
      const seat = (S.def && S.def.seats) || '#2b2f36', att = S.attendance == null ? 0.9 : S.attendance;
      const old = [S.crowdMatSide.diffuseTexture, S.crowdMatHome.diffuseTexture, S.crowdMatAway.diffuseTexture];
      S.crowdMatSide.diffuseTexture = crowdTexture(sc, 'crowdSideT', homeColors.concat(homeColors, awayColors), 0.95 * att, seat);
      S.crowdMatHome.diffuseTexture = crowdTexture(sc, 'crowdHomeT', homeColors, Math.min(1, 1.03 * att), seat);
      S.crowdMatAway.diffuseTexture = crowdTexture(sc, 'crowdAwayT', awayColors, 0.85 * att, seat);
      for (const m of [S.crowdMatSide, S.crowdMatHome, S.crowdMatAway]) { const t = m.diffuseTexture; t.uScale = 1; t.vScale = 1; t.wrapU = t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE; }
      const F = S.fans;
      if (F && F.tifo && F.tifoT > 0) { F.oldHomeTex = S.crowdMatHome.diffuseTexture; S.crowdMatHome.diffuseTexture = F.tifo; }
      old.forEach((t) => t && !(F && t === F.tifo) && t.dispose());
    },

    // 0 = dia claro, 0.5 = entardecer, 1 = noite
    setTimeOfDay(S, tod) {
      S.tod = tod; S.flashOn = 0;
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
      if (S.venue && S.venue.glow) { const g = U.lerp(0.12, 0.85, U.clamp((tod - 0.35) / 0.45, 0, 1)); S.venue.glow.emissiveColor = new BABYLON.Color3(g, g, g); }
      if (S.mats.boxes) { const b = U.lerp(0.25, 0.7, night); S.mats.boxes.emissiveColor = new BABYLON.Color3(b, b, b); }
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
      if (v.stadium) Stadium.setStadium(S, v.stadium);
      if (v.attendance != null && v.attendance !== S.attendance) { S.attendance = v.attendance; if (S.lastCrowd) Stadium.setCrowd(S, S.lastCrowd[0], S.lastCrowd[1]); }
      if (v.home && v.away) Stadium.setCrowd(S, [v.home.c1, v.home.c2], [v.away.c1, v.away.c2]);
      S.venueInfo = v;
    },

    // clima simples (tela de seleção): 'sun' | 'cloudy' | 'rain' | 'storm' e intensidade da chuva
    setWeather(S, w, rain) {
      const wx = w === 'storm' ? { cloud: 1, rain: 1, storm: true } : w === 'rain' ? { cloud: 0.95, rain: U.clamp(rain == null ? 0.6 : rain, 0.1, 1) } : w === 'cloudy' ? { cloud: 0.85, rain: 0 } : { cloud: 0.05, rain: 0 };
      wx.wet = wx.rain * 0.45;
      Stadium.setWx(S, wx, true);
      Stadium.setWet(S, wx.wet);
    },
    // clima contínuo (partida): nuvens, chuva e tempestade mudam aos poucos
    setWx(S, wx, force) {
      const o = S.wx || {};
      const changed = force || Math.abs((o.rain || 0) - wx.rain) > 0.03 || Math.abs((o.cloud || 0) - wx.cloud) > 0.05 || !!o.storm !== !!wx.storm;
      S.wx = { cloud: wx.cloud, rain: wx.rain, storm: !!wx.storm };
      S.weather = wx.storm ? 'storm' : wx.rain > 0.02 ? 'rain' : wx.cloud > 0.5 ? 'cloudy' : 'sun'; S.rainK = wx.rain;
      // partículas de chuva: um sistema com capacidade máxima; a intensidade muda a emissão
      if (wx.rain > 0.02 && !S.rainPS && BABYLON.ParticleSystem) {
        try {
          const sc = S.scene, cap = S.low ? 900 : S.q === 'high' || S.q === 'ultra' ? 4200 : 2600;
          const ps = new BABYLON.ParticleSystem('rain', cap, sc);
          const t = new BABYLON.DynamicTexture('rainTex', { width: 8, height: 64 }, sc, false);
          const c = t.getContext(); const g = c.createLinearGradient(0, 0, 0, 64);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(225,235,255,0.75)'); g.addColorStop(1, 'rgba(235,240,255,1)'); c.fillStyle = g; c.fillRect(2, 0, 4, 64); c.fillRect(3, 0, 2, 64); t.hasAlpha = true; t.update();
          ps.particleTexture = t;
          ps.emitter = new BABYLON.Vector3(0, 18, 0);
          ps.minEmitBox = new BABYLON.Vector3(-16, 0, -14); ps.maxEmitBox = new BABYLON.Vector3(16, 4, 14);
          ps.direction1 = new BABYLON.Vector3(-1, -30, 0.5); ps.direction2 = new BABYLON.Vector3(1, -34, -0.5);
          ps.minSize = 0.11; ps.maxSize = 0.17; ps.minScaleY = 5; ps.maxScaleY = 8;
          ps.minLifeTime = 0.55; ps.maxLifeTime = 0.7;
          ps.billboardMode = BABYLON.ParticleSystem.BILLBOARDMODE_STRETCHED || 8;
          ps.color1 = new BABYLON.Color4(0.85, 0.9, 1, 0.75); ps.color2 = new BABYLON.Color4(0.8, 0.85, 0.95, 0.55); ps.colorDead = new BABYLON.Color4(1, 1, 1, 0);
          ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
          ps.start(); S.rainPS = ps; S.rainCap = cap;
        } catch (e) { console.warn('chuva', e); }
      }
      if (S.rainPS) {
        S.rainPS.emitRate = Math.round(S.rainCap * wx.rain * 1.4);
        // vento na tempestade: chuva inclinada
        const k = wx.storm ? 9 : 1;
        S.rainPS.direction1.x = -k; S.rainPS.direction2.x = k * 0.3 + (wx.storm ? 4 : 1);
      }
      if (changed) Stadium.setTimeOfDay(S, S.tod || 0);
    },
    // umidade do gramado (0-1): grama mais escura e brilhante, poças com reflexo e uniformes molhados
    setWet(S, wet) {
      S.wet = wet;
      const pm = S.ground && S.ground.material;
      if (pm) {
        const d = 1 - 0.22 * wet;
        pm.diffuseColor = new BABYLON.Color3(d, d, d);
        const sp = 0.02 + 0.32 * wet * (S.low ? 0.6 : 1);
        pm.specularColor = new BABYLON.Color3(sp, sp * 1.05, sp * 1.1); pm.specularPower = 64 - 40 * wet;
      }
      if (FC.BodyMesh && FC.BodyMesh.setWet) FC.BodyMesh.setWet(S.scene, wet);
      if (S.puddleMat) S.puddleMat.alpha = U.clamp((wet - 0.55) / 0.45, 0, 1) * 0.75;
    },
    // poças nas posições usadas pela física (só aparecem com gramado bem molhado)
    setPuddles(S, list) {
      (S.puddleMeshes || []).forEach((m) => m.dispose());
      S.puddleMeshes = [];
      if (!list || !list.length) return;
      if (!S.puddleMat) {
        const m = new BABYLON.StandardMaterial('puddleMat', S.scene);
        m.diffuseColor = new BABYLON.Color3(0.16, 0.22, 0.24); m.specularColor = new BABYLON.Color3(0.9, 0.95, 1); m.specularPower = 180;
        m.emissiveColor = new BABYLON.Color3(0.05, 0.08, 0.1); m.alpha = 0; m.backFaceCulling = false;
        S.puddleMat = m;
      }
      for (const q of list) {
        const d = BABYLON.MeshBuilder.CreateDisc('puddle', { radius: q.r, tessellation: S.low ? 12 : 24 }, S.scene);
        d.rotation.x = Math.PI / 2; d.position.set(q.x, 0.012, q.z); d.scaling.y = 0.75; d.material = S.puddleMat; d.isPickable = false;
        S.puddleMeshes.push(d);
      }
      Stadium.setWet(S, S.wet || 0);
    },
    // respingos (pés dos jogadores e bola quicando)
    splash(S, x, z, n, big) {
      if (S.low || !BABYLON.ParticleSystem) return;
      if (!S.splashPS) {
        const ps = new BABYLON.ParticleSystem('splash', 600, S.scene);
        const t = new BABYLON.DynamicTexture('splashTex', { width: 16, height: 16 }, S.scene, false);
        const c = t.getContext(); const g = c.createRadialGradient(8, 8, 0, 8, 8, 8); g.addColorStop(0, 'rgba(230,240,255,1)'); g.addColorStop(1, 'rgba(230,240,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 16, 16); t.hasAlpha = true; t.update();
        ps.particleTexture = t; ps.emitter = new BABYLON.Vector3(0, 0.05, 0);
        ps.minEmitBox = new BABYLON.Vector3(-0.15, 0, -0.15); ps.maxEmitBox = new BABYLON.Vector3(0.15, 0, 0.15);
        ps.direction1 = new BABYLON.Vector3(-1.2, 2.4, -1.2); ps.direction2 = new BABYLON.Vector3(1.2, 4, 1.2);
        ps.gravity = new BABYLON.Vector3(0, -12, 0); ps.minSize = 0.03; ps.maxSize = 0.07; ps.minLifeTime = 0.25; ps.maxLifeTime = 0.45;
        ps.color1 = new BABYLON.Color4(0.85, 0.9, 1, 0.8); ps.color2 = new BABYLON.Color4(0.8, 0.85, 0.95, 0.5); ps.colorDead = new BABYLON.Color4(1, 1, 1, 0);
        ps.emitRate = 0; ps.minEmitPower = 0.6; ps.maxEmitPower = big ? 1.4 : 1; ps.start(); S.splashPS = ps;
      }
      S.splashPS.emitter.x = x; S.splashPS.emitter.z = z;
      S.splashPS.manualEmitCount = (S.splashPS.manualEmitCount > 0 ? S.splashPS.manualEmitCount : 0) + n;
    },
    applyWeather(S) {
      const wx = S.wx || { cloud: 0.05, rain: 0 }, sc = S.scene;
      const cloudy = Math.max(wx.cloud > 0.5 ? (wx.cloud - 0.3) / 0.7 : 0, wx.rain > 0.02 ? 0.75 + 0.25 * wx.rain : 0) * (wx.storm ? 1.1 : 1);
      if (cloudy > 0) {
        S.hemi.intensity *= 1 - 0.18 * cloudy; S.sun.intensity *= 1 - 0.55 * cloudy;
        const gray = (c, k) => new BABYLON.Color3(U.lerp(c.r, 0.45, k), U.lerp(c.g, 0.47, k), U.lerp(c.b, 0.5, k));
        const tg = wx.storm ? 0.28 : 0.42;
        sc.clearColor = new BABYLON.Color4(U.lerp(sc.clearColor.r, tg, cloudy * 0.7), U.lerp(sc.clearColor.g, tg + 0.02, cloudy * 0.7), U.lerp(sc.clearColor.b, tg + 0.06, cloudy * 0.7), 1);
        if (sc.fogColor) sc.fogColor = gray(sc.fogColor, cloudy * 0.7);
        if (!S.low) { sc.fogMode = BABYLON.Scene.FOGMODE_EXP2; sc.fogDensity = 0.0016 + 0.0035 * cloudy * (0.6 + 0.4 * wx.rain); }
        if (S.sky && S.skyColors) {
          const col = S.skyColors, gk = wx.storm ? 0.3 : 0.45;
          for (let j = 0; j < col.length; j += 4) { col[j] = U.lerp(col[j], gk, cloudy * 0.75); col[j + 1] = U.lerp(col[j + 1], gk + 0.02, cloudy * 0.75); col[j + 2] = U.lerp(col[j + 2], gk + 0.07, cloudy * 0.75); }
          S.sky.updateVerticesData(BABYLON.VertexBuffer.ColorKind, col);
        }
        if (S.clouds) { S.clouds.setEnabled(true); if (S.cloudMat) S.cloudMat.alpha = Math.min(1, S.cloudMat.alpha + 0.3 * cloudy); }
      } else if (S.clouds) S.clouds.setEnabled(!S.low);
    },
    // relâmpago da tempestade (clarão curto + trovão depois)
    lightning(S) {
      S.flashT = 0.35;
      if (FC.Audio && FC.Audio.thunder) setTimeout(() => FC.Audio.thunder(0.5 + Math.random() * 0.4), 600 + Math.random() * 1800);
    },

    cheer(S) { S.cheerT = 3.5; },
    pulseNet(S, side) { S.netPulse[side] = 1; },

    update(S, dt) {
      S.cloudOff += dt * (S.wx && S.wx.storm ? 0.012 : S.wx && S.wx.rain > 0.02 ? 0.007 : 0.0035);
      if (S.wx && S.wx.storm) {
        S.nextBolt = (S.nextBolt == null ? 5 : S.nextBolt) - dt;
        if (S.nextBolt <= 0) { S.nextBolt = 7 + Math.random() * 16; Stadium.lightning(S); }
      }
      if (S.flashT > 0) {
        S.flashT -= dt;
        const f = S.flashT > 0.22 || (S.flashT < 0.12 && S.flashT > 0.05) ? 1 : 0;
        if (f !== S.flashOn) { S.flashOn = f; S.hemi.intensity += f ? 1.4 : -1.4; }
        if (S.flashT <= 0 && S.flashOn) { S.flashOn = 0; S.hemi.intensity -= 1.4; }
      }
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
  });
  FC.Stadium = Stadium;
})(window.FC = window.FC || {});
