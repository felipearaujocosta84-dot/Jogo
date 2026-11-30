/* FOOTBALL CAREER 3D - cerimônia de premiação 3D e galeria de troféus (v6.0)
   Palco montado sob demanda (o estádio fica escondido): telão de LED, refletores, plateia,
   apresentador, indicados, anúncio, entrega do troféu com animação, fotos e confete.
   Se o jogador do usuário vence, ele ergue o troféu (animação própria); outros vencedores seguram no peito. */
(function (FC) {
  'use strict';
  const U = FC.U;
  const V3 = (x, y, z) => new BABYLON.Vector3(x, y, z);
  const SUIT = { shirt: '#17181d', sleeve: '#17181d', shorts: '#17181d', socks: '#0e0e10', num: '#17181d' };
  const PRES = { shirt: '#3a2c5a', sleeve: '#3a2c5a', shorts: '#1b1b22', socks: '#0e0e10', num: '#3a2c5a' };

  function gold(scene, name) {
    const m = new BABYLON.StandardMaterial(name || 'goldMat', scene);
    m.diffuseColor = new BABYLON.Color3(0.86, 0.66, 0.22); m.specularColor = new BABYLON.Color3(1, 0.9, 0.6); m.specularPower = 48;
    m.emissiveColor = new BABYLON.Color3(0.32, 0.22, 0.05);
    return m;
  }
  // troféus feitos em código (formas próprias, inspiradas no tipo de prêmio)
  function trophy(scene, icon, mats) {
    const B = BABYLON.MeshBuilder, parts = [];
    const add = (m, mt) => { m.material = mt || mats.gold; parts.push(m); return m; };
    const base = add(B.CreateCylinder('tb', { height: 0.09, diameterTop: 0.15, diameterBottom: 0.19, tessellation: 18 }, scene), mats.dark); base.position.y = 0.045;
    if (icon === 'ball') {
      const st = add(B.CreateCylinder('ts', { height: 0.12, diameterTop: 0.05, diameterBottom: 0.1, tessellation: 12 }, scene)); st.position.y = 0.15;
      const b = add(B.CreateSphere('tball', { diameter: 0.24, segments: 14 }, scene)); b.position.y = 0.32;
    } else if (icon === 'boot') {
      const sole = add(B.CreateBox('tsole', { width: 0.09, height: 0.025, depth: 0.28 }, scene)); sole.position.set(0, 0.12, 0);
      const up = add(B.CreateBox('tup', { width: 0.085, height: 0.08, depth: 0.2 }, scene)); up.position.set(0, 0.17, -0.03);
      const toe = add(B.CreateSphere('ttoe', { diameter: 0.1, segments: 8 }, scene)); toe.scaling.set(0.9, 0.6, 1.1); toe.position.set(0, 0.155, 0.085);
      const col = add(B.CreateCylinder('tcol', { height: 0.09, diameter: 0.07, tessellation: 10 }, scene)); col.position.set(0, 0.24, -0.09);
      const st = add(B.CreateCylinder('ts', { height: 0.05, diameter: 0.04 }, scene)); st.position.y = 0.09;
    } else if (icon === 'glove') {
      const palm = add(B.CreateBox('tpalm', { width: 0.15, height: 0.16, depth: 0.05 }, scene)); palm.position.y = 0.2;
      for (let i = 0; i < 4; i++) { const f = add(B.CreateCapsule ? B.CreateCapsule('tf', { height: 0.12, radius: 0.017 }, scene) : B.CreateCylinder('tf', { height: 0.12, diameter: 0.034 }, scene)); f.position.set(-0.055 + i * 0.037, 0.33, 0); }
      const th = add(B.CreateCylinder('tth', { height: 0.09, diameter: 0.035 }, scene)); th.position.set(0.1, 0.2, 0); th.rotation.z = -0.8;
      const cuff = add(B.CreateBox('tcuff', { width: 0.16, height: 0.05, depth: 0.06 }, scene), mats.dark); cuff.position.y = 0.11;
    } else if (icon === 'star') {
      const col = add(B.CreateCylinder('tsp', { height: 0.3, diameterTop: 0.04, diameterBottom: 0.08, tessellation: 10 }, scene)); col.position.y = 0.24;
      const ring = add(B.CreateTorus('tring', { diameter: 0.2, thickness: 0.025, tessellation: 24 }, scene)); ring.position.y = 0.36; ring.rotation.x = Math.PI / 2;
      const g = add(B.CreateSphere('tglobe', { diameter: 0.13, segments: 10 }, scene)); g.position.y = 0.42;
    } else {                                              // taça (boy, cup)
      const small = icon === 'boy';
      const st = add(B.CreateCylinder('ts', { height: small ? 0.08 : 0.12, diameterTop: 0.04, diameterBottom: 0.09, tessellation: 12 }, scene)); st.position.y = small ? 0.13 : 0.15;
      const cup = add(B.CreateCylinder('tcup', { height: small ? 0.16 : 0.24, diameterTop: small ? 0.17 : 0.24, diameterBottom: 0.06, tessellation: 22 }, scene)); cup.position.y = small ? 0.25 : 0.33;
      for (const sx of [-1, 1]) { const h = add(B.CreateTorus('th', { diameter: small ? 0.08 : 0.11, thickness: 0.016, tessellation: 14 }, scene)); h.position.set(sx * (small ? 0.09 : 0.13), small ? 0.27 : 0.36, 0); h.rotation.x = Math.PI / 2; h.rotation.y = Math.PI / 2; }
    }
    const t = BABYLON.Mesh.MergeMeshes(parts, true, true, undefined, false, true);
    t.isPickable = false;
    return t;
  }
  function ledTexture(scene, title, sub, accent) {
    const W = 1024, H = 448;
    const tex = new BABYLON.DynamicTexture('ledTex', { width: W, height: H }, scene, true);
    Ceremony.drawLed(tex, title, sub, accent);
    return tex;
  }

  const Ceremony = {
    active: false,
    drawLed(tex, title, sub, accent) {
      const ctx = tex.getContext(), W = 1024, H = 448;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0f24'); g.addColorStop(1, '#1d1033'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { ctx.strokeStyle = `rgba(255,210,90,${0.05 + (i % 3) * 0.03})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2, H * 1.2); ctx.lineTo(i * 42 - 30, -10); ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = accent || '#ffd25a'; ctx.font = 'bold 30px Arial'; ctx.fillText('FOOTBALL CAREER 3D · PREMIAÇÃO', W / 2, 70);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold ' + (title.length > 22 ? 64 : 84) + 'px Arial'; ctx.fillText(title.toUpperCase(), W / 2, H / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = 'bold 34px Arial'; ctx.fillText(sub || '', W / 2, H - 80);
      tex.update();
    },

    // monta o palco (uma vez por cerimônia)
    build(view) {
      const scene = view.scene;
      if (this.set) return this.set;
      const B = BABYLON.MeshBuilder, meshes = [], mats = [];
      const M = (name, col, em) => { const m = new BABYLON.StandardMaterial(name, scene); m.diffuseColor = BABYLON.Color3.FromHexString(col); m.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15); if (em) m.emissiveColor = BABYLON.Color3.FromHexString(em); mats.push(m); return m; };
      const add = (m, mt) => { m.material = mt; m.isPickable = false; meshes.push(m); return m; };
      const Z0 = 600;   // longe do estádio
      const root = new BABYLON.TransformNode('ceremony', scene); root.position.z = Z0;
      const P = (m) => { m.parent = root; return m; };
      const floorM = M('cerFloor', '#14121c', '#06050a'); floorM.specularColor = new BABYLON.Color3(0.6, 0.6, 0.7); floorM.specularPower = 90;
      P(add(B.CreateGround('cerFloorM', { width: 60, height: 60 }, scene), floorM));
      const stageM = M('cerStage', '#1c1a26', '#0a0912'); stageM.specularColor = new BABYLON.Color3(0.8, 0.8, 0.9); stageM.specularPower = 120;
      const stage = P(add(B.CreateBox('cerStageM', { width: 16, height: 0.6, depth: 7 }, scene), stageM)); stage.position.set(0, 0.3, 3);
      const edge = P(add(B.CreateBox('cerEdge', { width: 16.2, height: 0.08, depth: 0.12 }, scene), M('cerEdgeM', '#ffd25a', '#ffb52e'))); edge.position.set(0, 0.62, -0.5);
      for (let i = 0; i < 3; i++) { const st = P(add(B.CreateBox('cerStep', { width: 4, height: 0.2, depth: 0.5 }, scene), stageM)); st.position.set(0, 0.1 + i * 0.2 - 0.2, -0.75 - (2 - i) * 0.5 + 0.0); st.scaling.y = 1; st.position.y = 0.1 + (2 - i) * 0.0 + i * 0.2; st.position.z = -1.6 + i * 0.5; }
      // telão de LED atrás
      const led = ledTexture(scene, 'Premiação', '', '#ffd25a');
      const ledM = new BABYLON.StandardMaterial('cerLedM', scene); ledM.diffuseTexture = led; ledM.emissiveTexture = led; ledM.disableLighting = true; mats.push(ledM);
      const ledP = P(add(B.CreatePlane('cerLed', { width: 14, height: 6.1 }, scene), ledM)); ledP.position.set(0, 4.4, 6.4);
      for (const sx of [-1, 1]) {
        const pil = P(add(B.CreateBox('cerPil', { width: 0.6, height: 8, depth: 0.6 }, scene), M('cerPilM', '#2a2236', '#ffb52e'))); pil.position.set(sx * 7.8, 4, 6);
        const pan = P(add(B.CreateBox('cerPan', { width: 3.4, height: 8, depth: 0.3 }, scene), M('cerPanM', '#191523', '#2a1846'))); pan.position.set(sx * 9.9, 4, 6.2);
      }
      // feixes de luz (cones translúcidos)
      const beamM = new BABYLON.StandardMaterial('cerBeam', scene); beamM.emissiveColor = new BABYLON.Color3(1, 0.88, 0.6); beamM.alpha = 0.09; beamM.disableLighting = true; beamM.backFaceCulling = false; mats.push(beamM);
      const beams = [];
      for (const bx of [-5, -1.6, 1.6, 5]) { const c = P(add(B.CreateCylinder('cerCone', { height: 9, diameterTop: 0.25, diameterBottom: 2.6, tessellation: 14 }, scene), beamM)); c.position.set(bx, 5.1, 2.4); c.rotation.z = bx * 0.03; beams.push(c); }
      const spot = P(add(B.CreateCylinder('cerSpot', { height: 9, diameterTop: 0.2, diameterBottom: 2.2, tessellation: 14 }, scene), beamM)); spot.position.set(0, 5.1, 2.4); spot.setEnabled(false);
      // púlpito do apresentador
      const pod = P(add(B.CreateBox('cerPod', { width: 1.1, height: 1.15, depth: 0.6 }, scene), M('cerPodM', '#20202a', '#3a2a10'))); pod.position.set(-5.4, 1.18, 2.2);
      // plateia (instâncias)
      const aud = B.CreateBox('cerAud', { width: 0.5, height: 0.9, depth: 0.45 }, scene); aud.material = M('cerAudM', '#2b2a33', '#0a0a10'); aud.parent = root; aud.isPickable = false; meshes.push(aud);
      const head = B.CreateSphere('cerAudH', { diameter: 0.24, segments: 4 }, scene); head.material = M('cerAudHM', '#8a6a55', '#120c08'); head.parent = root; head.isPickable = false; meshes.push(head);
      const mA = [], mH = [];
      for (let row = 0; row < 7; row++) for (let i = -11; i <= 11; i++) {
        if (Math.abs(i) < 1) continue;
        const x = i * 0.85 + (row % 2) * 0.4, z = -4.5 - row * 1.15, y = 0.45 + row * 0.18;
        mA.push(BABYLON.Matrix.Translation(x, y, z)); mH.push(BABYLON.Matrix.Translation(x, y + 0.6, z));
      }
      aud.thinInstanceAdd(mA); head.thinInstanceAdd(mH);
      // flashes de fotógrafos
      const flashM = new BABYLON.StandardMaterial('cerFlash', scene); flashM.emissiveColor = new BABYLON.Color3(1, 1, 1); flashM.disableLighting = true; mats.push(flashM);
      const flashes = [];
      for (let i = 0; i < 14; i++) { const f = P(add(B.CreatePlane('cerFl', { size: 0.35 }, scene), flashM)); f.position.set(-7 + Math.random() * 14, 1 + Math.random() * 1.5, -2.2 - Math.random() * 6); f.setEnabled(false); flashes.push(f); }
      // luzes
      const key = new BABYLON.PointLight('cerKey', V3(0, 6, Z0 - 2), scene); key.intensity = 1.25; key.diffuse = new BABYLON.Color3(1, 0.92, 0.8);
      const spotL = new BABYLON.SpotLight('cerSpotL', V3(0, 9, Z0 + 2.2), V3(0, -1, 0.02), 0.6, 3, scene); spotL.intensity = 0;
      const mats2 = { gold: gold(scene, 'cerGold'), dark: M('cerTrDark', '#1b1b1f', '#050505') }; mats.push(mats2.gold);
      // confete
      let conf = null;
      if (BABYLON.ParticleSystem) {
        conf = new BABYLON.ParticleSystem('confetti', view.settings.quality === 'low' ? 300 : 900, scene);
        const t = new BABYLON.DynamicTexture('confT', { width: 8, height: 8 }, scene, false); const c = t.getContext(); c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); t.update();
        conf.particleTexture = t; conf.emitter = V3(0, 9, Z0 + 2.5); conf.minEmitBox = V3(-7, 0, -3); conf.maxEmitBox = V3(7, 0.5, 3);
        conf.color1 = new BABYLON.Color4(1, 0.82, 0.25, 1); conf.color2 = new BABYLON.Color4(0.95, 0.95, 1, 1); conf.colorDead = new BABYLON.Color4(1, 0.8, 0.3, 0);
        conf.minSize = 0.06; conf.maxSize = 0.12; conf.minLifeTime = 3; conf.maxLifeTime = 4.5; conf.gravity = V3(0, -2.2, 0);
        conf.direction1 = V3(-0.6, -0.4, -0.6); conf.direction2 = V3(0.6, 0, 0.6); conf.minAngularSpeed = -6; conf.maxAngularSpeed = 6; conf.emitRate = 0; conf.start();
      }
      this.set = { root, meshes, mats, led, ledM, beams, spot, spotL, key, flashes, mats2, conf, Z0, rigs: [], trophies: [] };
      return this.set;
    },

    dispose(view) {
      const S = this.set; if (!S) return;
      this.clearRigs();
      S.trophies.forEach((t) => t.dispose());
      S.meshes.forEach((m) => m.dispose()); S.mats.forEach((m) => m.dispose(true, true));
      S.key.dispose(); S.spotL.dispose(); if (S.conf) S.conf.dispose(); S.root.dispose();
      this.set = null;
    },
    clearRigs() {
      const S = this.set; if (!S) return;
      S.rigs.forEach((r) => FC.Humanoid.dispose(r.rig));
      S.rigs = [];
      S.trophies.forEach((t) => t.dispose()); S.trophies = [];
    },
    rig(look, kit, x, z, ry, opts) {
      const S = this.set;
      const r = FC.Humanoid.create(look || {}, kit, Object.assign({ num: 0, backName: '', detail: true }, opts || {}));
      r.root.parent = S.root; r.root.position.set(x, 0.6, z); r.root.rotation.y = ry;
      const o = { rig: r, x, z, ry, anim: 'idle', speed: 0, t: 0 };
      S.rigs.push(o); return o;
    },

    // ---------------- roteiro de um prêmio ----------------
    // award: { name, icon, nominees: [{name, look, user, desc}], winnerIdx, year }
    start(view, award, onEnd) {
      this.view = view; this.active = true; this.onEnd = onEnd;
      const S = this.build(view);
      this.clearRigs();
      Ceremony.drawLed(S.led, award.name, String(award.year || ''), '#ffd25a');
      // indicados no palco (até 3), apresentador no púlpito
      const nom = award.nominees.slice(0, 3);
      this.nom = nom.map((n, i) => {
        const x = (i - (nom.length - 1) / 2) * 2.1 + 1.2;
        const o = this.rig(n.look, n.kit || SUIT, x, 4.2, Math.PI, { detail: true });
        o.anim = 'idle'; o.home = { x, z: 4.2 }; o.data = n;
        return o;
      });
      this.pres = this.rig({ skin: 1, hair: 2, hairColor: 0, beard: 0, height: 1.78 }, PRES, -5.4, 2.85, Math.PI, { detail: false });
      this.pres.anim = 'pTalk';
      this.award = award; this.t = 0; this.phase = 'intro';
      this.winner = this.nom[award.winnerIdx || 0];
      this.trophy = trophy(view.scene, award.icon || 'cup', S.mats2); this.trophy.parent = S.root; this.trophy.position.set(-5.4, 1.78, 2.2); S.trophies.push(this.trophy);
      S.spot.setEnabled(false); S.spotL.intensity = 0;
      view.mode = 'ceremony';
      if (FC.Audio && FC.Audio.ready) FC.Audio.tone(523, 0.25, 0.08), FC.Audio.tone(659, 0.25, 0.08, 0.22), FC.Audio.tone(784, 0.45, 0.1, 0.44);
    },
    skip() { if (this.phase !== 'done') { this.t = 99; } },

    update(view, dt) {
      if (!this.active || !this.set) return;
      const S = this.set, Z0 = S.Z0, time = performance.now() / 1000;
      this.t += dt;
      const t = this.t, A = this.award;
      // fases: 0-3 abertura, 3-9 indicados, 9-11 suspense, 11+ vencedor sobe, entrega, fotos
      const W = this.winner;
      if (t < 3) this.phase = 'intro';
      else if (t < 9) this.phase = 'nominees';
      else if (t < 11) this.phase = 'suspense';
      else if (t < 14.5) this.phase = 'walk';
      else if (t < 17.5) this.phase = 'trophy';
      else if (t < 22) this.phase = 'photos';
      else if (this.phase !== 'done') { this.phase = 'done'; const cb = this.onEnd; this.onEnd = null; if (cb) cb(); }
      // anúncio: luz no vencedor
      if (t >= 11 && !this.revealed) {
        this.revealed = true; S.spot.setEnabled(true); S.spotL.intensity = 1.6;
        if (S.conf) S.conf.manualEmitCount = 500;
        if (FC.Audio && FC.Audio.ready) { FC.Audio.cheer(0.9); FC.Audio.tone(784, 0.3, 0.1); FC.Audio.tone(988, 0.5, 0.1, 0.25); }
      }
      if (t < 11) this.revealed = false;
      // vencedor caminha até o centro; os outros aplaudem
      for (const o of this.nom) {
        let speed = 0, anim = 'pHips';
        if (o !== W) anim = t >= 11 ? 'pClap' : 'pHips';
        else if (this.phase === 'walk') {
          const tx = 0.3, tz = 2.3, dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
          if (d > 0.08) { const st = Math.min(d, 1.35 * dt); o.x += dx / d * st; o.z += dz / d * st; speed = 1.35; o.ry = Math.atan2(dx, dz); } else { o.ry = U.lerp(o.ry, Math.PI, Math.min(1, dt * 4)); anim = 'pWave'; }
        } else if (this.phase === 'trophy') { o.ry = Math.PI; anim = 'pHold'; }
        else if (this.phase === 'photos' || this.phase === 'done') { o.ry = Math.PI; anim = o.data.user ? 'pLift' : 'pHold'; }
        else anim = t >= 9 ? 'pHips' : 'pCross';
        o.rig.root.position.set(o.x, 0.6, o.z); o.rig.root.rotation.y = o.ry;
        FC.Humanoid.pose(o.rig, { speed, dt, time: time + o.x, anim: speed > 0 ? null : { type: anim, t: 1, dur: 2 } });
      }
      // apresentador fala e depois entrega o troféu
      const P = this.pres;
      P.rig.root.position.set(P.x, 0.6, P.z); P.rig.root.rotation.y = this.phase === 'trophy' ? -2.4 : Math.PI;
      FC.Humanoid.pose(P.rig, { speed: 0, dt, time, anim: { type: this.phase === 'trophy' ? 'pHold' : this.phase === 'photos' || this.phase === 'done' ? 'pClap' : 'pTalk', t: 1, dur: 2 } });
      // troféu: no púlpito → nas mãos do vencedor (no peito, ou acima da cabeça se for o usuário)
      const tr = this.trophy;
      if (t >= 14.5 && W) {
        const lift = (this.phase === 'photos' || this.phase === 'done') && W.data.user;
        const fx = Math.sin(W.ry), fz = Math.cos(W.ry);
        const h = W.rig.B ? W.rig.B.height || 1.8 : 1.8;
        const target = lift ? V3(W.x, 0.6 + h * 1.12 + Math.abs(Math.sin(time * 3.2)) * 0.05, W.z) : V3(W.x + fx * 0.3, 0.6 + h * 0.62, W.z + fz * 0.3);
        tr.position = BABYLON.Vector3.Lerp(tr.position, target, Math.min(1, dt * 6));
        tr.rotation.y += dt * (lift ? 0 : 0.4);
      }
      // feixes e flashes
      S.beams.forEach((b, i) => { b.rotation.z = Math.sin(time * 0.7 + i) * 0.18; });
      if (W) { S.spot.position.x = W.x; S.spot.position.z = W.z; S.spotL.position.x = W.x; S.spotL.position.z = Z0 + W.z; }
      const flashing = this.phase === 'trophy' || this.phase === 'photos';
      S.flashes.forEach((f) => f.setEnabled(flashing && Math.random() < 0.08));
      if (flashing && Math.random() < 0.05) this.onFlash && this.onFlash();
      // câmera (planos)
      const c = (x, y, z, tx, ty, tz, rate, fov) => view.setCam(V3(x, y, Z0 + z), V3(tx, ty, Z0 + tz), dt, rate, fov);
      if (this.phase === 'intro') c(Math.sin(t * 0.3) * 2, 3.4 - t * 0.2, -9 + t * 0.5, 0, 2.6, 4, 2, 0.8);
      else if (this.phase === 'nominees') {
        const k = Math.min(this.nom.length - 1, Math.floor((t - 3) / 2));
        const o = this.nom[k]; this.focusNominee = k;
        c(o.x * 0.9 - 0.6, 2.0, 0.2, o.x, 1.45, o.z, 3, 0.62);
      } else if (this.phase === 'suspense') c(0, 2.4, -3.5 - (t - 9) * 0.3, 0.6, 2, 4, 2, 0.75);
      else if (this.phase === 'walk' || this.phase === 'trophy') c(W.x + 1.6, 2.0, W.z - 4.2, W.x - 0.5, 1.35, W.z, 2.4, 0.66);
      else c(W.x + 0.8 + Math.sin(t * 0.4) * 1.2, 1.9, W.z - 4, W.x - 0.5, (W.data.user ? 1.7 : 1.35), W.z, 2, 0.66);
    },

    end(view) {
      this.active = false; this.clearRigs(); if (this.set && this.set.conf) this.set.conf.reset && this.set.conf.reset();
    },

    // ---------------- galeria 3D de troféus ----------------
    gallery(view, items) {
      this.view = view; this.active = false;
      const S = this.build(view);
      this.clearRigs();
      Ceremony.drawLed(S.led, 'Galeria de troféus', items.length + (items.length === 1 ? ' conquista' : ' conquistas'), '#ffd25a');
      const ped = [];
      const pedM = S.mats2.dark;
      const n = Math.min(items.length, 24);
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / 8), col = i % 8;
        const x = (col - 3.5) * 1.6, z = 3.4 + row * 1.3, y = 0.6 + row * 0.55;
        const p = BABYLON.MeshBuilder.CreateBox('ped', { width: 0.7, height: 0.9 + row * 0.55, depth: 0.7 }, view.scene); p.material = pedM; p.parent = S.root; p.position.set(x, (0.9 + row * 0.55) / 2 + 0.6, z); p.isPickable = false;
        S.trophies.push(p);
        const tr = trophy(view.scene, items[i].icon || 'cup', S.mats2); tr.parent = S.root; tr.position.set(x, y + 0.9, z); tr.scaling.setAll(1.6); S.trophies.push(tr);
        ped.push({ x, y: y + 0.9, z, tr });
      }
      this.gal = { ped, sel: 0 };
      S.spot.setEnabled(n > 0); S.spotL.intensity = n ? 1.2 : 0;
      view.mode = 'gallery';
    },
    gallerySelect(i) { if (this.gal) this.gal.sel = U.clamp(i, 0, Math.max(0, this.gal.ped.length - 1)); },
    updateGallery(view, dt) {
      const S = this.set, G = this.gal; if (!S || !G) return;
      const time = performance.now() / 1000;
      G.ped.forEach((p, i) => { p.tr.rotation.y = time * 0.5 + i; });
      const p = G.ped[G.sel];
      S.beams.forEach((b, i) => { b.rotation.z = Math.sin(time * 0.5 + i) * 0.12; });
      if (p) {
        S.spot.position.x = p.x; S.spot.position.z = p.z; S.spotL.position.x = p.x; S.spotL.position.z = S.Z0 + p.z;
        view.setCam(V3(p.x + Math.sin(time * 0.3) * 0.6, p.y + 0.9, S.Z0 + p.z - 3.2), V3(p.x, p.y + 0.3, S.Z0 + p.z), dt, 2.5, 0.6);
      } else view.setCam(V3(0, 3, S.Z0 - 8), V3(0, 2.5, S.Z0 + 4), dt, 2, 0.8);
    }
  };
  Ceremony.trophyMesh = trophy;
  FC.Ceremony = Ceremony;
})(window.FC = window.FC || {});
