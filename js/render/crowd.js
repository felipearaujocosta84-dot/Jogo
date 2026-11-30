/* FOOTBALL CAREER 3D - torcida 3D (v6.0)
   Torcedores em "thin instances" (3 malhas para milhares de pessoas: corpo com braços baixos,
   corpo com braços erguidos e cabeças), bandeiras, bandeirão, mosaico, palmas, comemoração de gol,
   reação a chances perdidas e cânticos. Só os torcedores das primeiras fileiras são 3D (LOD):
   o restante das arquibancadas continua na textura animada. Atualiza só quando há animação. */
(function (FC) {
  'use strict';
  const U = FC.U;
  const CAP = { low: 500, medium: 1400, high: 2800, ultra: 3600 };
  const SKIN = [[0.95, 0.79, 0.65], [0.85, 0.65, 0.49], [0.66, 0.44, 0.29], [0.42, 0.26, 0.16]];
  const rgb = (h) => U.hexToRgb(h);

  function fanMeshes(scene) {
    const B = BABYLON.MeshBuilder;
    const part = (m, x, y, z) => { m.position.set(x, y, z); return m; };
    const legs = part(B.CreateBox('fl', { width: 0.34, height: 0.55, depth: 0.22 }, scene), 0, 0.28, 0);
    const torso = part(B.CreateBox('ft', { width: 0.44, height: 0.56, depth: 0.26 }, scene), 0, 0.84, 0);
    const aL = part(B.CreateBox('fa', { width: 0.11, height: 0.5, depth: 0.12 }, scene), -0.28, 0.86, 0);
    const aR = part(B.CreateBox('fa', { width: 0.11, height: 0.5, depth: 0.12 }, scene), 0.28, 0.86, 0);
    const down = BABYLON.Mesh.MergeMeshes([legs, torso, aL, aR], true);
    const legs2 = part(B.CreateBox('fl', { width: 0.34, height: 0.55, depth: 0.22 }, scene), 0, 0.28, 0);
    const torso2 = part(B.CreateBox('ft', { width: 0.44, height: 0.56, depth: 0.26 }, scene), 0, 0.84, 0);
    const uL = part(B.CreateBox('fa', { width: 0.11, height: 0.55, depth: 0.12 }, scene), -0.3, 1.36, 0); uL.rotation.z = 0.35;
    const uR = part(B.CreateBox('fa', { width: 0.11, height: 0.55, depth: 0.12 }, scene), 0.3, 1.36, 0); uR.rotation.z = -0.35;
    const up = BABYLON.Mesh.MergeMeshes([legs2, torso2, uL, uR], true);
    const head = B.CreateSphere('fh', { diameter: 0.24, segments: 3 }, scene); head.position.y = 1.25; head.bakeCurrentTransformIntoVertices();
    return { down, up, head };
  }

  function bannerTexture(scene, c1, c2, txt) {
    const t = new BABYLON.DynamicTexture('bannerTex', { width: 512, height: 256 }, scene, true);
    const x = t.getContext();
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? c2 : c1; x.fillRect(i * 64, 0, 64, 256); }
    x.fillStyle = c1; x.fillRect(0, 88, 512, 80); x.fillStyle = c2; x.font = 'bold 64px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 130);
    t.update(); return t;
  }
  // mosaico: a arquibancada inteira forma uma imagem com as cores do clube
  function tifoTexture(scene, c1, c2, txt) {
    const W = 1024, H = 512, t = new BABYLON.DynamicTexture('tifoTex', { width: W, height: H }, scene, true);
    const x = t.getContext();
    x.fillStyle = c1; x.fillRect(0, 0, W, H);
    x.fillStyle = c2;
    for (let i = -4; i < 12; i++) { x.beginPath(); x.moveTo(i * 128, H); x.lineTo(i * 128 + 64, H); x.lineTo(i * 128 + 64 + 260, 0); x.lineTo(i * 128 + 260, 0); x.closePath(); x.fill(); }
    x.fillStyle = c1; x.fillRect(0, H * 0.32, W, H * 0.36);
    x.fillStyle = c2; x.font = 'bold 150px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, W / 2, H / 2 + 6);
    // textura de "cartões" (cada torcedor segura um cartão)
    for (let yy = 0; yy < H; yy += 8) for (let xx = 0; xx < W; xx += 8) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.18})`; x.fillRect(xx, yy, 7, 7); }
    t.update(); t.wrapU = t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE; return t;
  }

  const Crowd = {
    // o: { quality, importance (0-1), home:{c1,c2,short}, away:{c1,c2,short} }
    build(S, o) {
      const key = [S.def && S.def.id, o.quality, Math.round((o.importance || 0.8) * 10), o.home.c1, o.home.c2, o.away.c1, o.away.c2].join('|');
      if (S.fans && S.fans.key === key) return S.fans;
      Crowd.dispose(S);
      const V = S.venue; if (!V || !V.fan) return null;
      const scene = S.scene, imp = U.clamp(o.importance == null ? 0.8 : o.importance, 0, 1);
      const rng = FC.makeRng(key.length * 131 + 7);
      const cap = Math.round((CAP[o.quality] || CAP.medium) * (0.55 + 0.45 * imp));
      // escolhe os lugares (fileiras da frente; arquibancada superior do lado da câmera fica de fora)
      const slots = V.fan.filter((f) => !(f.side === 'S' && f.tier >= 1));
      const pickP = Math.min(1, cap / Math.max(1, slots.length));
      const chosen = slots.filter(() => rng() < pickP * (0.7 + 0.3 * imp));
      const n = chosen.length;
      const F = { key, n, imp, t: 0, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), ry: new Float32Array(n), side: new Uint8Array(n), ph: new Float32Array(n), mode: new Uint8Array(n), dirty: true, jump: [0, 0], ooh: [0, 0], clap: 0, clapSide: 0, nextChant: 6 + rng() * 10, flags: [], meshes: [] };
      const ms = fanMeshes(scene);
      const mat = new BABYLON.StandardMaterial('fanMat', scene); mat.specularColor = new BABYLON.Color3(0, 0, 0); mat.emissiveColor = new BABYLON.Color3(0.18, 0.18, 0.18);
      [ms.down, ms.up, ms.head].forEach((m) => { m.material = mat; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; F.meshes.push(m); });
      F.mat = mat;
      const col = new Float32Array(n * 4), hcol = new Float32Array(n * 4);
      const hc1 = rgb(o.home.c1), hc2 = rgb(o.home.c2), ac1 = rgb(o.away.c1), ac2 = rgb(o.away.c2);
      chosen.forEach((f, i) => {
        F.x[i] = f.x; F.y[i] = f.y; F.z[i] = f.z; F.ry[i] = f.ry; F.ph[i] = rng() * 6.28;
        const away = f.side === 'E' ? rng() < 0.92 : f.side === 'W' ? rng() < 0.03 : rng() < 0.28;
        F.side[i] = away ? 1 : 0;
        const r = rng(), c = r < 0.62 ? (away ? ac1 : hc1) : r < 0.84 ? (away ? ac2 : hc2) : [[0.95, 0.95, 0.95], [0.12, 0.12, 0.14], [0.35, 0.38, 0.45]][Math.floor(rng() * 3)];
        col.set([c[0], c[1], c[2], 1], i * 4);
        const sk = SKIN[Math.floor(rng() * 4)]; hcol.set([sk[0], sk[1], sk[2], 1], i * 4);
      });
      F.mA = new Float32Array(n * 16); F.mB = new Float32Array(n * 16); F.mH = new Float32Array(n * 16);
      Crowd.writeAll(F);
      ms.down.thinInstanceSetBuffer('matrix', F.mA, 16, false); ms.down.thinInstanceSetBuffer('color', col, 4, true);
      ms.up.thinInstanceSetBuffer('matrix', F.mB, 16, false); ms.up.thinInstanceSetBuffer('color', col, 4, true);
      ms.head.thinInstanceSetBuffer('matrix', F.mH, 16, false); ms.head.thinInstanceSetBuffer('color', hcol, 4, true);
      F.ms = ms;

      // bandeiras (mais em jogos importantes)
      const nFlags = o.quality === 'low' ? Math.round(8 + 14 * imp) : Math.round(16 + 44 * imp);
      if (n > 0 && nFlags > 0) {
        const fm = new BABYLON.StandardMaterial('flagFanMat', scene); fm.backFaceCulling = false; fm.specularColor = new BABYLON.Color3(0, 0, 0); fm.emissiveColor = new BABYLON.Color3(0.2, 0.2, 0.2);
        const flag = BABYLON.MeshBuilder.CreatePlane('fanFlag', { width: 1.5, height: 1 }, scene); flag.material = fm; flag.isPickable = false; flag.alwaysSelectAsActiveMesh = true;
        const fcol = new Float32Array(nFlags * 4); F.fl = { n: nFlags, idx: [], m: new Float32Array(nFlags * 16), mesh: flag };
        for (let k = 0; k < nFlags; k++) {
          const i = Math.floor(rng() * n); F.fl.idx.push(i);
          const away = F.side[i] === 1, c = rng() < 0.5 ? (away ? ac1 : hc1) : (away ? ac2 : hc2);
          fcol.set([c[0], c[1], c[2], 1], k * 4);
        }
        flag.thinInstanceSetBuffer('matrix', F.fl.m, 16, false); flag.thinInstanceSetBuffer('color', fcol, 4, true);
        F.meshes.push(flag); F.mats2 = [fm];
      }
      // bandeirão sobre a arquibancada da torcida da casa (jogos grandes)
      const home = V.pieces && V.pieces.find((p) => p.k === 'W');
      if (imp >= 0.85 && home && home.smp.length > 3) {
        const mid = home.smp[Math.floor(home.smp.length / 2)], sec = mid.sec;
        const seat = sec.find((q) => q.k === 'seat'); const o0 = seat.o * 0.25, y0 = 1.2 + seat.y * 0.25;
        const g = BABYLON.MeshBuilder.CreateGround('bandeirao', { width: 30, height: 9, subdivisions: 10, updatable: true }, scene);
        g.position.set(mid.x + mid.nx * (o0 + 4), y0 + 2.6, mid.z + mid.nz * (o0 + 4)); g.rotation.y = Math.atan2(-mid.nx, -mid.nz) + Math.PI / 2; g.rotation.z = 0; g.rotation.x = -0.5;
        g.rotation.set(-Math.atan2(seat.y, seat.o) * 0.9, Math.atan2(mid.nx, mid.nz), 0);
        const bm = new BABYLON.StandardMaterial('bannerMat', scene); bm.diffuseTexture = bannerTexture(scene, o.home.c1, o.home.c2, o.home.short || ''); bm.backFaceCulling = false; bm.specularColor = new BABYLON.Color3(0, 0, 0); bm.emissiveColor = new BABYLON.Color3(0.2, 0.2, 0.2);
        g.material = bm; g.isPickable = false; F.banner = { mesh: g, base: g.getVerticesData('position').slice() }; F.meshes.push(g); (F.mats2 = F.mats2 || []).push(bm);
      }
      // mosaico no início de jogos decisivos
      if (imp >= 0.95 && S.crowdMatHome) {
        F.tifo = tifoTexture(scene, o.home.c1, o.home.c2, o.home.short || '');
        F.tifoT = 26;
        F.oldHomeTex = S.crowdMatHome.diffuseTexture; S.crowdMatHome.diffuseTexture = F.tifo;
      }
      S.fans = F;
      return F;
    },

    dispose(S) {
      const F = S.fans; if (!F) return;
      if (F.oldHomeTex && S.crowdMatHome && S.crowdMatHome.diffuseTexture === F.tifo) S.crowdMatHome.diffuseTexture = F.oldHomeTex;
      F.meshes.forEach((m) => m.dispose());
      if (F.mat) F.mat.dispose();
      (F.mats2 || []).forEach((m) => m.dispose(true, true));
      if (F.tifo) F.tifo.dispose();
      S.fans = null;
    },

    // matriz: rotação em y, escala uniforme e translação (formato do Babylon)
    put(arr, i, x, y, z, ry, s) {
      const c = Math.cos(ry) * s, sn = Math.sin(ry) * s, o = i * 16;
      arr[o] = c; arr[o + 1] = 0; arr[o + 2] = -sn; arr[o + 3] = 0;
      arr[o + 4] = 0; arr[o + 5] = s; arr[o + 6] = 0; arr[o + 7] = 0;
      arr[o + 8] = sn; arr[o + 9] = 0; arr[o + 10] = c; arr[o + 11] = 0;
      arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
    },
    writeAll(F) { for (let i = 0; i < F.n; i++) Crowd.writeOne(F, i, 0, false); },
    writeOne(F, i, dy, up) {
      const x = F.x[i], y = F.y[i] + dy, z = F.z[i], r = F.ry[i];
      Crowd.put(F.mA, i, x, y, z, r, up ? 0 : 1);
      Crowd.put(F.mB, i, x, y, z, r, up ? 1 : 0);
      Crowd.put(F.mH, i, x, y, z, r, 1);
    },

    // reações: 'goal' (lado que marcou), 'miss' (lado que atacou), 'chance'
    react(S, kind, side) {
      const F = S.fans; if (!F) return;
      if (kind === 'goal') { F.jump[side] = 6; F.jump[side ? 0 : 1] = 0; F.ooh[side ? 0 : 1] = 2.5; F.clap = 0; }
      else if (kind === 'miss') { F.ooh[side] = 1.8; }
      else if (kind === 'chance') { F.clap = Math.max(F.clap, 2.5); F.clapSide = side; }
      F.dirty = true;
    },

    update(S, dt, cam) {
      const F = S.fans; if (!F || !F.n) return;
      F.t += dt;
      const t = F.t;
      for (let s = 0; s < 2; s++) { if (F.jump[s] > 0) F.jump[s] -= dt; if (F.ooh[s] > 0) F.ooh[s] -= dt; }
      if (F.clap > 0) F.clap -= dt;
      // cânticos e palmas periódicos (mais frequentes em jogos importantes)
      F.nextChant -= dt;
      if (F.nextChant <= 0) {
        F.nextChant = U.lerp(38, 14, F.imp) + Math.random() * 12;
        F.clap = 5.5; F.clapSide = Math.random() < 0.72 ? 0 : 1;
        if (FC.Audio && FC.Audio.chant) FC.Audio.chant(0.45 + 0.5 * F.imp);
      }
      const active = F.jump[0] > 0 || F.jump[1] > 0 || F.ooh[0] > 0 || F.ooh[1] > 0 || F.clap > 0;
      if (active || F.dirty) {
        const clapOn = F.clap > 0 && Math.floor(t * 5) % 2 === 0;
        for (let i = 0; i < F.n; i++) {
          const s = F.side[i];
          let dy = 0, up = false;
          if (F.jump[s] > 0) { dy = Math.abs(Math.sin(t * 8.5 + F.ph[i])) * 0.34 * Math.min(1, F.jump[s] / 1.5); up = Math.sin(t * 3 + F.ph[i]) > -0.6; }
          else if (F.ooh[s] > 0) { up = F.ph[i] > 1.2; }
          else if (F.clap > 0 && s === F.clapSide && F.ph[i] < 4.6) { up = clapOn; dy = clapOn ? 0.03 : 0; }
          Crowd.writeOne(F, i, dy, up);
        }
        F.ms.down.thinInstanceBufferUpdated('matrix'); F.ms.up.thinInstanceBufferUpdated('matrix'); F.ms.head.thinInstanceBufferUpdated('matrix');
        F.dirty = active;
      }
      // bandeiras balançando (poucas: sempre atualizadas)
      if (F.fl) {
        const L = F.fl;
        for (let k = 0; k < L.n; k++) {
          const i = L.idx[k], s = F.side[i], wave = Math.sin(t * (F.jump[s] > 0 ? 7 : 2.4) + F.ph[i]) * (F.jump[s] > 0 ? 0.9 : 0.45);
          const r = F.ry[i] + Math.PI / 2 + wave;
          Crowd.put(L.m, k, F.x[i] + Math.cos(F.ry[i]) * 0.2, F.y[i] + 2.0 + (F.jump[s] > 0 ? Math.abs(Math.sin(t * 8.5)) * 0.3 : 0), F.z[i], r, 1);
        }
        L.mesh.thinInstanceBufferUpdated('matrix');
      }
      // bandeirão ondulando
      if (F.banner) {
        const b = F.banner, pos = b.mesh.getVerticesData('position');
        for (let i = 0; i < pos.length; i += 3) pos[i + 1] = b.base[i + 1] + Math.sin(t * 2.2 + b.base[i] * 0.4 + b.base[i + 2] * 0.3) * 0.35;
        b.mesh.updateVerticesData('position', pos);
      }
      // mosaico só nos primeiros segundos
      if (F.tifoT > 0) { F.tifoT -= dt; if (F.tifoT <= 0 && S.crowdMatHome && F.oldHomeTex) S.crowdMatHome.diffuseTexture = F.oldHomeTex; }
    }
  };
  FC.Crowd = Crowd;
})(window.FC = window.FC || {});
