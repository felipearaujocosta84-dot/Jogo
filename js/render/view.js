/* FOOTBALL CAREER 3D - cena 3D: motor Babylon, câmeras, sincronização com o motor da partida */
(function (FC) {
  'use strict';
  const U = FC.U;
  const H = () => FC.Humanoid;

  const GK_COLORS = ['#2ecc71', '#f39c12', '#8e44ad', '#111111', '#00bcd4', '#e91e63'];

  // mandante usa o titular; visitante usa titular, reserva ou alternativo — o primeiro que contrasta
  function kitsFor(home, away) {
    const dist = U.colorDistance;
    const K = (t) => t.kits || { home: { shirt: t.c1, shorts: t.c2, socks: t.c1 }, away: { shirt: t.c2, shorts: t.c1, socks: t.c2 }, third: { shirt: '#ffffff', shorts: '#202020', socks: '#ffffff' } };
    const mk = (k) => ({ shirt: k.shirt, sleeve: k.shirt, shorts: k.shorts, socks: k.socks, num: k.num });
    const hk = mk(home.kitPick ? K(home)[home.kitPick] || K(home).home : K(home).home);
    if (home.kitCustom) Object.assign(hk, home.kitCustom, { sleeve: home.kitCustom.shirt || hk.shirt });
    const ka = K(away);
    let ak = null;
    if (away.kitPick && ka[away.kitPick]) { ak = mk(ka[away.kitPick]); if (away.kitCustom) Object.assign(ak, away.kitCustom, { sleeve: away.kitCustom.shirt || ak.shirt }); }
    else for (const k of [ka.home, ka.away, ka.third]) if (k && dist(hk.shirt, k.shirt) >= 0.45) { ak = mk(k); break; }
    if (!ak) ak = dist(hk.shirt, '#ffffff') > 0.6 ? { shirt: '#ffffff', sleeve: '#ffffff', shorts: '#202020', socks: '#ffffff' } : { shirt: '#202020', sleeve: '#202020', shorts: '#202020', socks: '#202020' };
    const gks = GK_COLORS.filter((c) => dist(c, hk.shirt) > 0.5 && dist(c, ak.shirt) > 0.5);
    const g1 = gks[0] || '#111111', g2 = gks[1] || '#f39c12';
    const ref = dist('#e5f230', hk.shirt) > 0.45 && dist('#e5f230', ak.shirt) > 0.45 ? '#e5f230' : '#151515';
    return {
      home: hk, away: ak,
      gk: [{ shirt: g1, sleeve: g1, shorts: g1, socks: g1, gloves: '#f2f2f2' }, { shirt: g2, sleeve: g2, shorts: g2, socks: g2, gloves: '#f2f2f2' }],
      ref: { shirt: ref, sleeve: ref, shorts: '#151515', socks: '#151515' }
    };
  }
  FC.kitsFor = kitsFor;

  function ballTexture(scene) {
    const tex = new BABYLON.DynamicTexture('ballTex', { width: 256, height: 128 }, scene, true);
    const ctx = tex.getContext();
    ctx.fillStyle = '#f7f7f7'; ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#1b1b1b';
    const spots = [[32, 20], [96, 20], [160, 20], [224, 20], [0, 64], [64, 64], [128, 64], [192, 64], [256, 64], [32, 108], [96, 108], [160, 108], [224, 108]];
    for (const [x, y] of spots) {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; ctx.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13 * 0.9); }
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
    for (let x = 0; x < 256; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 16, 128); ctx.stroke(); }
    tex.update();
    return tex;
  }

  // v8.0: níveis de qualidade. render = largura interna desejada (px) em relação à tela física; minPx = piso da resolução
  // adaptativa (antes caía até ~400 px de largura e tudo ficava borrado); fxaa = antialiasing barato; msaa = antialiasing do
  // próprio WebGL (só vale a partir do próximo início do jogo); shadow = tamanho do mapa de sombras reais
  const QUALITY = {
    low: { scale: 0.5, minPx: 800, maxPx: 1100, floorPx: 640, fxaa: false, msaa: false, shadow: 0, tone: false },
    medium: { scale: 0.67, minPx: 960, maxPx: 1400, floorPx: 720, fxaa: true, msaa: false, shadow: 1024, tone: false },
    high: { scale: 0.85, minPx: 1200, maxPx: 1700, floorPx: 840, fxaa: true, msaa: true, shadow: 1024, tone: true },
    ultra: { scale: 1, minPx: 1400, maxPx: 2200, floorPx: 960, fxaa: true, msaa: true, shadow: 2048, tone: true }
  };
  const QL = (q) => QUALITY[q] || QUALITY.medium;
  const View = {
    engine: null, scene: null, stadium: null, cam: null, settings: null,
    mode: 'menu', camMode: 0, rigs: [], match: null, last: 0,
    camPos: null, camTgt: null, showcase: null,

    init(canvas, settings) {
      this.settings = settings;
      const q = settings.quality;
      const aa = QL(q).msaa;
      const engine = new BABYLON.Engine(canvas, aa, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance', antialias: aa, alpha: false, premultipliedAlpha: false }, false);
      engine.enableOfflineSupport = false;
      this.engine = engine;
      this.applyQuality(settings);
      const scene = new BABYLON.Scene(engine);
      this.scene = scene;
      scene.skipPointerMovePicking = true;
      scene.autoClearDepthAndStencil = true;
      // o jogo usa seus próprios controles: desliga a detecção de toques da cena 3D
      try { if (scene.detachControl) scene.detachControl(); } catch (e) { /* */ }
      scene.skipFrustumClipping = false;
      scene.ambientColor = new BABYLON.Color3(0.25, 0.25, 0.25);
      FC.Humanoid.init(scene).lowDetail = q !== 'high' && q !== 'ultra';
      this.stadium = FC.Stadium.build(scene, { quality: q, tod: 0.92 });
      if (this.stadium.warnings.length) setTimeout(() => FC.App.reportError(new Error(this.stadium.warnings.join(' | ')), 'estádio'), 500);
      const cam = new BABYLON.UniversalCamera('cam', new BABYLON.Vector3(0, 30, -90), scene);
      // v8.0: plano distante menor = mais precisão de profundidade (menos tremedeira/sobreposição de linhas, redes e placas)
      cam.minZ = 0.3; cam.maxZ = 1200; cam.fov = 0.8; cam.inputs.clear && cam.inputs.clear();
      cam.setTarget(BABYLON.Vector3.Zero());
      this.cam = cam;
      this.camPos = cam.position.clone(); this.camTgt = new BABYLON.Vector3(0, 0, 0);
      // bola
      const ball = BABYLON.MeshBuilder.CreateSphere('ball', { diameter: 0.22, segments: 12 }, scene);
      const bm = new BABYLON.StandardMaterial('ballMat', scene);
      bm.diffuseTexture = ballTexture(scene); bm.specularColor = new BABYLON.Color3(0.25, 0.25, 0.25); bm.emissiveColor = new BABYLON.Color3(0.12, 0.12, 0.12);
      ball.material = bm; ball.rotationQuaternion = BABYLON.Quaternion.Identity(); ball.isPickable = false;
      ball.setEnabled(false);
      this.ball = ball;
      // marcadores do jogador controlado
      const ring = BABYLON.MeshBuilder.CreateTorus('ctrlRing', { diameter: 1.1, thickness: 0.07, tessellation: 28 }, scene);
      const rm = new BABYLON.StandardMaterial('ringMat', scene); rm.emissiveColor = new BABYLON.Color3(1, 0.82, 0.2); rm.disableLighting = true; ring.material = rm;
      ring.position.y = 0.04; ring.isPickable = false; ring.setEnabled(false);
      const arrow = BABYLON.MeshBuilder.CreateCylinder('ctrlArrow', { height: 0.38, diameterTop: 0.3, diameterBottom: 0, tessellation: 4 }, scene);
      const am = new BABYLON.StandardMaterial('arrowMat', scene); am.emissiveColor = new BABYLON.Color3(1, 0.82, 0.2); am.disableLighting = true; arrow.material = am;
      arrow.isPickable = false; arrow.setEnabled(false);
      this.ring = ring; this.arrow = arrow; this.ringMat = rm; this.arrowMat = am;
      // sombra suave da bola (diminui e clareia quando a bola sobe)
      const bsh = BABYLON.MeshBuilder.CreateDisc('ballShadow', { radius: 0.2, tessellation: 16 }, scene);
      bsh.rotation.x = Math.PI / 2; bsh.position.y = 0.02; bsh.isPickable = false;
      const bst = new BABYLON.DynamicTexture('ballShTex', { width: 64, height: 64 }, scene, false);
      const bc = bst.getContext(); const grd = bc.createRadialGradient(32, 32, 2, 32, 32, 32);
      grd.addColorStop(0, 'rgba(0,0,0,0.75)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); bc.fillStyle = grd; bc.fillRect(0, 0, 64, 64); bst.hasAlpha = true; bst.update();
      const bsm = new BABYLON.StandardMaterial('ballShMat', scene); bsm.diffuseTexture = bst; bsm.useAlphaFromDiffuseTexture = true; bsm.disableLighting = true; bsm.emissiveColor = new BABYLON.Color3(0, 0, 0);
      bsm.zOffset = -2; bsh.material = bsm; bsh.setEnabled(false);
      this.ballShadow = bsh;
      this.setupShadows();
      try { this.menuMode(); } catch (e) { FC.App.reportError(e, 'jogador do menu'); }
      // laço de renderização com limite de FPS
      this.last = performance.now();
      engine.runRenderLoop(() => {
        const now = performance.now();
        const fps = this.settings.fps || 30;
        if (now - this.last < 1000 / fps - 2) return;
        const dt = Math.min(0.1, (now - this.last) / 1000);
        this.last = now;
        this.perf(dt, fps);
        try {
          if (FC.Game && FC.Game.tick) FC.Game.tick(dt);
          this.update(dt);
          scene.render();
        } catch (e) { console.error(e); if (FC.Game && FC.Game.onError) FC.Game.onError(e); }
      });
      window.addEventListener('resize', () => engine.resize());
      return true;
    },

    // resolução adaptativa: se o celular não aguenta, reduz a resolução até ficar fluido
    perf(dt, fps) {
      const P = this.pf || (this.pf = { t: 0, n: 0, good: 0 });
      P.t += dt; P.n++;
      if (P.t < 2) return;
      const real = P.n / P.t;
      P.t = 0; P.n = 0;
      this.realFps = real;
      const target = fps * 0.85;
      if (real < target && this.level < this.maxLevel) { this.level = Math.min(this.maxLevel, this.level + (real < target * 0.7 ? 0.2 : 0.1)); this.engine.setHardwareScalingLevel(this.level); P.good = 0; }
      else if (real >= fps * 0.97 && this.level > this.baseLevel) { if (++P.good >= 3) { this.level = Math.max(this.baseLevel, this.level - 0.1); this.engine.setHardwareScalingLevel(this.level); P.good = 0; } }
      const el = document.getElementById('fpsMeter');
      if (el) { el.hidden = !this.settings.fpsMeter; if (this.settings.fpsMeter) el.textContent = Math.round(real) + ' FPS · res ' + Math.round(100 / this.level) + '%'; }
    },

    applyQuality(s) {
      this.settings = s;
      const Qd = QL(s.quality);
      // resolução: fração da tela física, dentro de limites em pixels (nítido em celular de tela grande ou pequena)
      const dpr = window.devicePixelRatio || 1, css = Math.max(window.innerWidth, window.innerHeight, 320), nat = css * dpr;
      const want = U.clamp(nat * Qd.scale, Math.min(Qd.minPx, nat), Math.min(Qd.maxPx, nat));
      const lvl = css / want, floor = css / Math.min(Qd.floorPx, want);
      this.baseLevel = lvl; this.level = lvl; this.maxLevel = Math.max(lvl, floor);
      this.engine.setHardwareScalingLevel(lvl);
      if (this.scene) {
        this.setupShadows();
        this.setupPost();
        // cores: contraste/exposição leves em todos; curva de tons de cinema (ACES) a partir do Alto
        const ip = this.scene.imageProcessingConfiguration;
        ip.contrast = 1.12; ip.exposure = 1.04;
        ip.toneMappingEnabled = !!Qd.tone; if (Qd.tone) { ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES; ip.exposure = 1.18; }
        ip.vignetteEnabled = s.quality === 'ultra'; ip.vignetteWeight = 1.2; ip.vignetteStretch = 0.4;
        if (this.stadium && this.stadium.ground && this.stadium.ground.material && this.stadium.ground.material.diffuseTexture) this.stadium.ground.material.diffuseTexture.anisotropicLevel = s.quality === 'low' ? 4 : s.quality === 'ultra' ? 16 : 8;
      }
    },
    // antialiasing FXAA (pós-processamento barato) a partir do Médio
    setupPost() {
      const on = QL(this.settings.quality).fxaa;
      if (on && !this.fxaa && this.cam) { try { this.fxaa = new BABYLON.FxaaPostProcess('fxaa', 1.0, this.cam); } catch (e) { this.fxaa = null; } }
      else if (!on && this.fxaa) { this.fxaa.dispose(this.cam); this.fxaa = null; }
    },

    setupShadows() {
      const s = this.settings;
      const size = QL(s.quality).shadow;
      const real = s.shadows === 2 && size > 0;
      if (this.shadowGen && (!real || this.shadowGen.getShadowMap().getSize().width !== size)) { this.shadowGen.dispose(); this.shadowGen = null; }
      if (real && !this.shadowGen) {
        // sombras reais só das jogadoras e da bola (o estádio não projeta: economiza muito no celular)
        this.shadowGen = new BABYLON.ShadowGenerator(size, this.stadium.sun);
        this.shadowGen.usePercentageCloserFiltering = true;
        this.shadowGen.filteringQuality = size >= 2048 ? BABYLON.ShadowGenerator.QUALITY_HIGH : BABYLON.ShadowGenerator.QUALITY_MEDIUM;
        this.shadowGen.bias = 0.0015; this.shadowGen.normalBias = 0.01;
        this.shadowGen.darkness = 0.35;
        for (const r of this.rigs) this.addCasters(r.rig);
        this.shadowGen.addShadowCaster(this.ball);
      }
      const blob = s.shadows >= 1 && !real;
      for (const r of this.rigs) if (r.rig.shadow) r.rig.shadow.setEnabled(blob && r.visible !== false);
      this.blob = blob;
    },
    addCasters(rig) { if (!this.shadowGen) return; for (const p of rig.parts) this.shadowGen.addShadowCaster(p, false); },

    // ---------------- modos ----------------
    menuMode() {
      if (!this.scene) return;
      if (this.mode === 'ceremony' || this.mode === 'gallery') this.leaveStage();
      this.mode = 'menu';
      this.leaveSetup();
      FC.Stadium.setPuddles(this.stadium, null);
      if (FC.Crowd) FC.Crowd.dispose(this.stadium);
      this.clearRigs();
      FC.Stadium.setWeather(this.stadium, 'sun');
      this.ball.setEnabled(false); this.ring.setEnabled(false); this.arrow.setEnabled(false);
      FC.Stadium.setTimeOfDay(this.stadium, 0.92);
      this.cam.fov = 0.75;
      this.menuT = 0;
      // menu principal: sempre a jogadora padrão (a personagem própria da carreira não aparece fora da carreira)
      if (this.showcase && this.showcase.charId) { FC.Humanoid.dispose(this.showcase); this.showcase = null; }
      if (!this.showcase) {
        this.showcase = FC.Humanoid.create({ skin: 1, hairColor: 0, hair: 1, height: 1.72 }, { shirt: '#c8102e', sleeve: '#c8102e', shorts: '#ffffff', socks: '#c8102e' }, { detail: true });
      }
      FC.Humanoid.setVisible(this.showcase, true);
      this.showcase.root.position.set(0, 0, 0);
      this.showcaseBall = true;
      this.ball.setEnabled(true);
    },

    preview: { yaw: 0.35, auto: true, focus: 'body' },
    previewMode(look, kit, opts) {
      if (!this.scene) return;
      if (this.mode !== 'preview') { this.mode = 'preview'; this.previewT = 0; }
      if (!this.showcase || this.mode === 'setup' || this.mode === 'ceremony' || this.mode === 'gallery') this.menuMode();
      this.mode = 'preview';
      this.showKey = null;
      this.showcaseChar(look, kit || this.showcase.kit, opts);
      FC.Humanoid.restyle(this.showcase, look, kit || this.showcase.kit, Object.assign({ detail: true }, opts || {}));
      FC.Humanoid.setVisible(this.showcase, true);
      this.cam.fov = 0.55;
    },

    setShowcase(look, kit, opts) {
      if (!this.showcase) return;
      const key = JSON.stringify([look, kit, opts]);
      if (key === this.showKey) return;
      this.showKey = key;
      this.showcaseChar(look, kit, opts);
      FC.Humanoid.restyle(this.showcase, look, kit, Object.assign({ detail: true }, opts || {}));
    },
    // v9.1: a vitrine (criação/edição/início da carreira) troca de modelo quando a personagem escolhida muda.
    // Personagem ainda carregando: mostra a padrão e troca sozinha quando o arquivo terminar de carregar.
    showcaseChar(look, kit, opts) {
      const want = look && look.char && FC.Characters && FC.Characters.isCustom(look.char) ? look.char : null;
      const ready = want && FC.Characters.ready(want);
      const cur = (this.showcase && this.showcase.charId) || null;
      if (want && !ready) {
        FC.Characters.ensure(want).then((e) => { if (e && this.showcase && (this.showcase.look || {}).char === want && !this.showcase.charId && (this.mode === 'preview' || this.mode === 'menu')) { this.showKey = null; this.showcaseChar(this.showcase.look, this.showcase.kit, this.showcase.opts); } });
      }
      const target = ready ? want : null;
      if (cur === target || !this.showcase) return;
      const old = this.showcase, pos = old.root.position.clone(), rotY = old.root.rotation.y;
      this.showcase = FC.Humanoid.create(look, kit || old.kit, Object.assign({ detail: true }, opts || {}, { char: target }));
      FC.Humanoid.dispose(old);
      this.showcase.root.position.copyFrom(pos); this.showcase.root.rotation.y = rotY;
      this.addCasters && this.addCasters(this.showcase);
    },
    // personagem própria só para a atleta do usuário, só em partida da carreira e só se o modelo já carregou
    charFor(p) {
      const g = FC.Game && FC.Game.opts;
      const c = p && p.isUser && g && g.kind === 'career' && p.look && p.look.char;
      return c && FC.Characters && FC.Characters.isCustom(c) && FC.Characters.ready(c) ? c : null;
    },

    // ---------------- tela de seleção de clubes (cinematográfica) ----------------
    // o: { sides: [{look, kit, num, backName}, {...}], tod, weather, rain, venue, screen }
    setupMode(o) {
      if (!this.scene) return;
      if (this.mode === 'ceremony' || this.mode === 'gallery') this.leaveStage();
      if (this.mode !== 'setup') { this.mode = 'setup'; this.setupT = 0; this.camPos = new BABYLON.Vector3(0, 1.2, -33); this.camTgt = new BABYLON.Vector3(0, 1.0, -28.2); }
      this.clearRigs();
      if (this.showcase) FC.Humanoid.setVisible(this.showcase, false);
      this.ball.setEnabled(false); this.ring.setEnabled(false); this.arrow.setEnabled(false);
      this.setupRigs = this.setupRigs || [null, null];
      this.setupKeys = this.setupKeys || ['', ''];
      (o.sides || []).forEach((sd, i) => {
        if (!sd) return;
        const key = JSON.stringify([sd.look, sd.kit, sd.num, sd.backName]);
        if (!this.setupRigs[i]) { this.setupRigs[i] = FC.Humanoid.create(sd.look || {}, sd.kit, { num: sd.num, backName: sd.backName, detail: true }); this.addCasters(this.setupRigs[i]); }
        else if (key !== this.setupKeys[i]) FC.Humanoid.restyle(this.setupRigs[i], sd.look || {}, sd.kit, { num: sd.num, backName: sd.backName, detail: true });
        this.setupKeys[i] = key;
        const r = this.setupRigs[i];
        FC.Humanoid.setVisible(r, !o.hidePlayers);
        r.root.position.set(i === 0 ? -1.3 : 1.3, 0, -28.2);
        r.turnTo = (i === 0 ? 2.83 : -2.83) + (sd.turn ? Math.PI : 0);
        if (r.turnY == null) r.turnY = r.turnTo;
        r.root.rotation.set(0, r.turnY, 0);
        r.pres = sd.pose || (i === 0 ? 'pHips' : 'pCross');
      });
      const env = o.env || {};
      const tod = { day: 0.08, afternoon: 0.42, night: 0.95, auto: 0.42 }[env.tod || 'auto'];
      const ek = [tod, env.weather, env.rain].join('|');
      if (ek !== this.setupEnvKey || this.mode !== 'setup') { this.setupEnvKey = ek; FC.Stadium.setTimeOfDay(this.stadium, tod); FC.Stadium.setWeather(this.stadium, env.weather || 'sun', env.rain); }
      if (o.venue) FC.Stadium.setVenue(this.stadium, o.venue);
      if (o.screen) FC.Stadium.setScreen(this.stadium, o.screen);
      if (o.screen && o.screen.home) this.buildCrowd(o.screen.home, o.screen.away, env.importance);
      if (!this.keyLight && BABYLON.PointLight) { this.keyLight = new BABYLON.PointLight('setupKey', new BABYLON.Vector3(0, 3.2, -31), this.scene); }
      if (this.keyLight) { this.keyLight.setEnabled(true); this.keyLight.intensity = tod > 0.6 ? 0.55 : 0.3; }
      this.cam.fov = 0.72;
    },
    // linha da frente da arquibancada principal (câmeras baixas não podem entrar nela)
    frontZ() { const V = this.stadium && this.stadium.venue; return V ? Math.max(-39.5, -V.B + 1.3) : -39.5; },
    // cenário da cerimônia / galeria: esconde estádio e jogadores do menu
    enterStage() {
      this.leaveSetup(); this.clearRigs();
      if (this.showcase) FC.Humanoid.setVisible(this.showcase, false);
      if (this.ball) this.ball.setEnabled(false); if (this.ring) this.ring.setEnabled(false); if (this.arrow) this.arrow.setEnabled(false);
      FC.Stadium.setHidden(this.stadium, true);
    },
    leaveStage() {
      if (FC.Ceremony) { FC.Ceremony.end(this); FC.Ceremony.dispose(this); FC.Ceremony.gal = null; }
      FC.Stadium.setHidden(this.stadium, false);
    },
    buildCrowd(h, a, importance) {
      if (!FC.Crowd) return;
      try { FC.Crowd.build(this.stadium, { quality: this.settings.quality || 'medium', importance: importance == null ? 0.8 : importance, home: { c1: h.c1, c2: h.c2, short: h.short }, away: { c1: a.c1, c2: a.c2, short: a.short } }); } catch (e) { console.error('torcida', e); }
    },
    leaveSetup() {
      this.setupEnvKey = null;
      if (this.setupRigs) this.setupRigs.forEach((r) => r && FC.Humanoid.setVisible(r, false));
      if (this.keyLight) this.keyLight.setEnabled(false);
    },

    clearRigs() {
      for (const r of this.rigs) FC.Humanoid.dispose(r.rig);
      this.rigs = [];
      this.match = null;
    },

    startMatch(match, teamsInfo, env) {
      if (this.mode === 'ceremony' || this.mode === 'gallery') this.leaveStage();
      this.leaveSetup();
      this.clearRigs();
      if (this.showcase) FC.Humanoid.setVisible(this.showcase, false);
      this.mode = 'match';
      this.match = match; this.camF = null;
      const kits = kitsFor(teamsInfo[0], teamsInfo[1]);
      this.kits = kits;
      FC.Stadium.setCrowd(this.stadium, [teamsInfo[0].c1, teamsInfo[0].c2], [teamsInfo[1].c1, teamsInfo[1].c2]);
      const s = this.settings;
      env = env || {};
      const todSel = env.tod || (s.timeOfDay === 'day' ? 'day' : s.timeOfDay === 'night' ? 'night' : 'auto');
      this.todStart = todSel === 'day' ? 0.08 : todSel === 'night' ? 0.95 : todSel === 'afternoon' ? 0.42 : 0.4;
      this.todEnd = todSel === 'auto' ? 0.92 : this.todStart;
      FC.Stadium.setTimeOfDay(this.stadium, this.todStart);
      FC.Stadium.setWeather(this.stadium, env.weather || 'sun', env.rain);
      if (match.weather) { FC.Stadium.setWx(this.stadium, match.weather, true); FC.Stadium.setWet(this.stadium, match.wet); }
      FC.Stadium.setPuddles(this.stadium, match.puddles);
      if (!env.venue) { const h = teamsInfo[0]; env.venue = { stadium: FC.Stadiums.forClub(null, { id: h.id || h.name, stadium: h.stadium, c1: h.c1, c2: h.c2, rep: h.rep }) }; }
      FC.Stadium.setVenue(this.stadium, env.venue);
      this.buildCrowd(teamsInfo[0], teamsInfo[1], env.importance);
      FC.Stadium.setScreen(this.stadium, { home: teamsInfo[0], away: teamsInfo[1], score: '0 - 0', venue: env.venueName || teamsInfo[0].stadium || '' });
      this.envVenueName = env.venueName || teamsInfo[0].stadium || '';
      for (const t of match.teams) {
        for (const p of t.players) {
          const kit = p.isGK ? kits.gk[t.idx] : (t.idx === 0 ? kits.home : kits.away);
          const rig = FC.Humanoid.create(p.look || {}, kit, { num: p.num, backName: p.data.backName || '', detail: p.isUser, char: this.charFor(p) });
          this.addCasters(rig);
          this.rigs.push({ p, rig, ver: p.version || 0, kit, visible: true });
        }
      }
      // árbitro e assistentes
      this.officials = [];
      for (let i = 0; i < 3; i++) {
        const rig = FC.Humanoid.create({ skin: i % 3, hairColor: 0, hair: i % 4, height: 1.68 }, kits.ref);
        this.addCasters(rig);
        const o = { rig, x: i === 0 ? -6 : i === 1 ? 20 : -20, z: i === 0 ? 8 : i === 1 ? 35.8 : -35.8, fx: 0, fz: 1, speed: 0, line: i };
        this.officials.push(o);
        this.rigs.push({ p: null, rig, official: o, visible: true });
      }
      this.ball.setEnabled(true);
      this.setupShadows();
      this.camPos = new BABYLON.Vector3(10, 3.6, this.frontZ());
      this.camTgt = new BABYLON.Vector3(0, 1.4, -36);
    },

    endMatch() {
      this.clearRigs();
      if (this.ballShadow) this.ballShadow.setEnabled(false);
      this.ring.setEnabled(false); this.arrow.setEnabled(false);
      this.menuMode();
    },

    cycleCamera() { this.camMode = (this.camMode + 1) % 4; this.camBlend = 1; return this.camMode; },
    camName() { return ['Transmissão', 'Jogadora', 'Panorâmica', 'Dinâmica'][this.camMode] || 'Transmissão'; },
    // v8.0: zoom pelo enquadramento — o campo de visão é calculado para mostrar uma largura de campo em metros
    // (assim as jogadoras não ficam pequenas e a câmera não mostra arquibancada à toa), em qualquer formato de tela
    fovForWidth(pos, tgt, width) {
      const d = Math.hypot(tgt.x - pos.x, tgt.y - pos.y, tgt.z - pos.z) || 1;
      const aspect = this.engine ? this.engine.getAspectRatio(this.cam) : 16 / 9;
      const hf = 2 * Math.atan((width / 2) / d);
      return U.clamp(2 * Math.atan(Math.tan(hf / 2) / Math.max(1, aspect)), 0.22, 0.95);
    },

    // direção do joystick (tela) para o mundo
    screenToWorld(jx, jy) {
      const c = this.cam;
      const t = c.getTarget ? c.getTarget() : this.camTgt;
      let fx = t.x - c.position.x, fz = t.z - c.position.z;
      const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      const rx = fz, rz = -fx;
      return { x: rx * jx + fx * jy, z: rz * jx + fz * jy };
    },

    // ---------------- atualização por quadro ----------------
    update(dt) {
      const S = this.stadium;
      FC.Stadium.update(S, dt);
      FC.Stadium.camCull(S, this.cam);
      if (FC.Crowd) FC.Crowd.update(S, dt, this.cam);
      const time = performance.now() / 1000;
      if (this.stadium.rainPS && this.camTgt) this.stadium.rainPS.emitter = new BABYLON.Vector3(this.camTgt.x, 16, this.camTgt.z + 6);
      if (this.mode === 'ceremony') { if (FC.Ceremony) FC.Ceremony.update(this, dt); return; }
      if (this.mode === 'gallery') { if (FC.Ceremony) FC.Ceremony.updateGallery(this, dt); return; }
      if (this.mode === 'setup') {
        this.setupT += dt;
        (this.setupRigs || []).forEach((r, i) => {
          if (!r) return;
          if (r.turnTo != null) { r.turnY = U.lerp(r.turnY, r.turnTo, Math.min(1, dt * 5)); r.root.rotation.y = r.turnY; }
          FC.Humanoid.pose(r, { speed: 0, dt, time: time + i * 1.7, anim: { type: r.pres || 'pHips', t: 1, dur: 2 } });
          if (r.shadow) r.shadow.position.set(r.root.position.x, 0.025, r.root.position.z);
        });
        const t = this.setupT;
        // câmera cinematográfica: aproximação inicial e deriva lenta
        const intro = Math.max(0, 1 - t / 2.2);
        this.setCam(new BABYLON.Vector3(Math.sin(t * 0.17) * 0.35, 1.15 + intro * 0.6, -32.3 - intro * 2.5), new BABYLON.Vector3(Math.sin(t * 0.13) * 0.12, 1.02, -28.2), dt, 2.2, 0.72);
        return;
      }
      if (this.mode === 'menu' || this.mode === 'preview') {
        const r = this.showcase;
        if (r) {
          this.menuT += dt;
          const juggle = this.mode === 'menu';
          FC.Humanoid.pose(r, { speed: 0, dt, time, anim: juggle ? { type: 'pass', t: (this.menuT % 1.4) * 0.5, dur: 0.7, hit: 0.3 } : null });
          if (this.mode === 'preview') { if (this.preview.auto) this.preview.yaw += dt * 0.6; r.root.rotation.y = this.preview.yaw; }
          else r.root.rotation.y = 0.9;
          if (r.shadow) { r.shadow.position.set(r.root.position.x, 0.02, r.root.position.z); }
          if (juggle) {
            const ph = (this.menuT % 1.4) / 1.4;
            const yb = 0.25 + Math.sin(ph * Math.PI) * 1.2;
            const f = r.root.rotation.y;
            this.ball.position.set(Math.sin(f) * 0.45, yb, Math.cos(f) * 0.45);
            this.ball.setEnabled(true);
          } else this.ball.setEnabled(false);
        }
        if (this.mode === 'menu') {
          const a = this.menuT * 0.12 + 2.4;
          const land = window.innerWidth > window.innerHeight * 1.1;
          this.setCam(new BABYLON.Vector3(Math.cos(a) * 6.5, 2.4 + Math.sin(this.menuT * 0.2) * 0.4, Math.sin(a) * 6.5), new BABYLON.Vector3(land ? Math.sin(a) * 1.6 : 0, 1.2, land ? -Math.cos(a) * 1.6 : 0), dt, 1.5, 0.75);
        } else {
          const land = window.innerWidth > window.innerHeight * 1.1;
          const h = (r && r.look && r.look.height) || 1.8;
          const face = this.preview.focus === 'face';
          const C = face ? new BABYLON.Vector3(0.35, h - 0.1, 1.05) : new BABYLON.Vector3(1.4, h * 0.88, 3.6);
          const M = face ? new BABYLON.Vector3(0, h - 0.13, 0) : new BABYLON.Vector3(0, h * 0.58, 0);
          let fx = M.x - C.x, fz = M.z - C.z; const dl = Math.hypot(fx, fz); fx /= dl; fz /= dl;
          const off = land ? dl * 0.21 : 0;
          this.setCam(C, new BABYLON.Vector3(M.x - fz * off, M.y, M.z + fx * off), dt, 5, face ? 0.5 : 0.55);
        }
        return;
      }
      if (this.mode !== 'match' || !this.match) return;
      const m = this.match;
      // céu dinâmico ao longo da partida
      const prog = U.clamp(m.clock / 5400, 0, 1);
      const tod = U.lerp(this.todStart, this.todEnd, prog);
      if (Math.abs(tod - S.tod) > 0.01) FC.Stadium.setTimeOfDay(S, tod);
      // clima da partida (chuva que começa, aumenta, diminui e para) e gramado molhado
      if (m.weather) {
        this.wxT = (this.wxT || 0) - dt;
        if (this.wxT <= 0) {
          this.wxT = 0.5;
          FC.Stadium.setWx(S, m.weather);
          if (Math.abs((S.wet || 0) - m.wet) > 0.01) FC.Stadium.setWet(S, m.wet);
        }
        // respingos nos pés de quem corre (um jogador por quadro, para economizar)
        if (m.wet > 0.25 && !S.low) {
          const all = this.rigs; this.splashI = ((this.splashI || 0) + 1) % all.length;
          const rr = all[this.splashI];
          if (rr && rr.p && rr.p.speed > 3.5 && rr.visible) FC.Stadium.splash(S, rr.p.x, rr.p.z, Math.round(2 + 4 * m.wet * (rr.p.speed / 8)));
        }
      }
      // jogadores
      const b = m.ball;
      // v8.0: LOD de animação — fora da tela a pose não é recalculada; longe da câmera, a cada 2 ou 3 quadros
      // (a posição continua a cada quadro, então o movimento segue suave). Economiza muito processador no celular.
      this.frameN = (this.frameN || 0) + 1;
      const planes = BABYLON.Frustum.GetPlanes(this.cam.getTransformationMatrix());
      const cpos = this.cam.position;
      const inView = (x, z) => { for (const pl of planes) if (pl.normal.x * x + pl.normal.y * 0.9 + pl.normal.z * z + pl.d < -1.3) return false; return true; };
      for (const rr of this.rigs) {
        if (rr.official) { this.updateOfficial(rr, dt, time); continue; }
        const p = rr.p;
        if ((p.version || 0) !== rr.ver) {
          rr.ver = p.version || 0;
          const ch = this.charFor(p);
          // v9.1: entra/sai a personagem própria (substituição envolvendo a atleta do usuário): troca o modelo
          if ((rr.rig.charId || null) !== ch) { const old = rr.rig; rr.rig = FC.Humanoid.create(p.look || {}, rr.kit, { num: p.num, backName: p.data.backName || '', detail: p.isUser, char: ch }); rr.rig.root.position.copyFrom(old.root.position); FC.Humanoid.dispose(old); }
          else FC.Humanoid.restyle(rr.rig, p.look || {}, rr.kit, { num: p.num, backName: p.data.backName || '', detail: p.isUser, char: ch });
          this.addCasters(rr.rig);
        }
        const vis = !p.sentOff || p.onPitch;
        if (vis !== rr.visible) { rr.visible = vis; FC.Humanoid.setVisible(rr.rig, vis); if (rr.rig.shadow) rr.rig.shadow.setEnabled(vis && this.blob); }
        if (!vis) continue;
        const r = rr.rig;
        const restartTaker = m.state === 'restart' && m.restart && m.restart.taker === p;
        // estado físico para o sistema de animação
        const spd = p.speed || 0;
        const side = spd > 0.5 ? (p.vx * p.fz - p.vz * p.fx) / Math.max(spd, 1) : 0;
        rr.acc = U.lerp(rr.acc || 0, dt > 0 ? (spd - (rr.lastSpd || 0)) / dt : 0, 0.15); rr.lastSpd = spd;
        const own = b.owner;
        let jockey = false, shield = 0;
        if (own && own.tIdx !== p.tIdx && !p.isGK && Math.hypot(own.x - p.x, own.z - p.z) < 4 && m.state === 'play') jockey = true;
        if (own === p && spd < 3.2) {
          let best = 9, bx = 0;
          for (const q of m.teams[1 - p.tIdx].players) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < best) { best = d; bx = (q.x - p.x) * p.fz - (q.z - p.z) * p.fx; } }
          if (best < 1.7) shield = bx > 0 ? 1 : -1;
        }
        let anim = p.anim;
        if (!anim && p.isGK && m.state === 'restart' && m.restart && m.restart.type === 'penalty' && m.restart.team !== p.tIdx) anim = { type: 'penaltyReady', t: 0, dur: 1 };
        if (!anim && p.isGK && m.state === 'play' && spd > 3.5 && !own && Math.hypot(b.x - p.x, b.z - p.z) < 16 && ((b.x - p.x) * p.vx + (b.z - p.z) * p.vz) > 0) anim = { type: 'rush', t: 0, dur: 1 };
        if (!anim && m.state === 'intro' && !p.isGK && (p.id % 3) === 0) anim = { type: 'warmup', t: 0, dur: 1 };
        let ballLocal = null;
        if (anim && anim.hit != null) {
          const dx = b.x - p.x, dz = b.z - p.z, sc = r.root.scaling.y || 1;
          ballLocal = { x: (dx * p.fz - dz * p.fx) / sc, y: b.y / sc, z: (dx * p.fx + dz * p.fz) / sc };
        }
        rr.accDt = (rr.accDt || 0) + dt;
        const dCam = Math.hypot(p.x - cpos.x, p.z - cpos.z);
        const step = !inView(p.x, p.z) ? 6 : (anim || p === m.ctrl || own === p) ? 1 : dCam > 70 ? 3 : dCam > 42 ? 2 : 1;
        const doPose = step === 1 || ((this.frameN + rr.rig.id) % step) === 0;
        const vl = { x: p.vx * p.fz - p.vz * p.fx, z: p.vx * p.fx + p.vz * p.fz };
        // v8.0: a jogadora acompanha a bola com a cabeça (ângulo da bola em relação à frente do corpo)
        const lbx = b.x - p.x, lbz = b.z - p.z;
        const look = own === p ? 0 : Math.atan2(lbx * p.fz - lbz * p.fx, lbx * p.fx + lbz * p.fz);
        if (doPose) FC.Humanoid.pose(r, {
          speed: spd, dt: rr.accDt, time, anim, turn: p.turnRate, side, accel: rr.acc, jockey, shield, ballLocal, vl, look: m.state === 'intro' ? null : look,
          withBall: own === p && !b.hold, touch: own === p ? p.touchPh : null, touchFoot: p.touchFoot || 1,
          gkReady: p.isGK && Math.abs(b.x - (p.x)) < 35 && m.state === 'play' && !(b.owner === p),
          holding: b.owner === p && b.hold,
          overhead: (b.owner === p && b.throwHold) || (restartTaker && m.restart.type === 'throwin' && Math.hypot(p.x - m.restart.x, p.z - m.restart.z) < 1.2)
        });
        if (doPose) rr.accDt = 0;
        const ox = p.fz * r.offR, oz = -p.fx * r.offR;
        r.root.position.set(p.x + ox, r.offY, p.z + oz);
        r.root.rotation.y = Math.atan2(p.fx, p.fz);
        if (r.shadow) { r.shadow.position.set(p.x + ox, 0.025, p.z + oz); }
      }
      // bola
      const bm = this.ball;
      const px = bm.position.x, pz = bm.position.z;
      bm.position.set(b.x, b.y, b.z);
      if (this.ballShadow) {
        const on = this.blob !== false && !this.shadowGen;
        this.ballShadow.setEnabled(on);
        if (on) { const k = U.clamp(1 - b.y / 8, 0.25, 1); this.ballShadow.position.set(b.x, 0.02, b.z); this.ballShadow.scaling.set(1 + (1 - k) * 0.8, 1 + (1 - k) * 0.8, 1); this.ballShadow.visibility = k; }
      }
      const dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz);
      if (d > 0.0005 && d < 5) {
        const ax = new BABYLON.Vector3(dz / d, 0, -dx / d);
        const q = BABYLON.Quaternion.RotationAxis(ax, d / 0.11);
        bm.rotationQuaternion = q.multiply(bm.rotationQuaternion);
      }
      // marcador
      const ctrl = m.ctrl && m.human.mode !== 'none' ? m.ctrl : null;
      this.ring.setEnabled(!!ctrl); this.arrow.setEnabled(!!ctrl);
      if (ctrl) {
        this.ring.position.set(ctrl.x, 0.05, ctrl.z);
        const hgt = ((ctrl.look && ctrl.look.height) || 1.8) + 0.45;
        this.arrow.position.set(ctrl.x, hgt + Math.sin(time * 5) * 0.06, ctrl.z);
        this.arrow.rotation.y += dt * 2;
        const col = m.human.mode === 'player' ? new BABYLON.Color3(0.25, 0.9, 1) : new BABYLON.Color3(1, 0.82, 0.2);
        this.ringMat.emissiveColor = col; this.arrowMat.emissiveColor = col;
      }
      this.updateCamera(dt);
    },

    updateOfficial(rr, dt, time) {
      const m = this.match, b = m.ball, o = rr.official;
      let tx, tz;
      if (o.line === 0) {
        tx = b.x - 7 * Math.sign(b.x || 1) * 0.5 - 4; tz = b.z * 0.4 + (b.z > 0 ? -10 : 10);
      } else {
        const right = o.line === 1;
        const defending = m.teams.find((t) => t.dir === (right ? -1 : 1));
        const xs = m.active(defending).map((p) => p.x).sort((a, c) => (right ? c - a : a - c));
        let line = xs.length > 1 ? xs[1] : 0;
        if (right) line = Math.max(line, b.x); else line = Math.min(line, b.x);
        tx = right ? U.clamp(line, 0, 52.5) : U.clamp(line, -52.5, 0);
        tz = right ? 35.8 : -35.8;
      }
      if (m.state === 'intro') { tx = (o.line - 1) * 1.5; tz = -30 + m.stateT * 3.3; if (tz > 0) tz = 0; }
      const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
      const want = d < 0.4 ? 0 : Math.min(7, d * 1.3);
      const vx = d > 0 ? dx / d * want : 0, vz = d > 0 ? dz / d * want : 0;
      o.speed = U.smooth(o.speed, want, 4, dt);
      o.x += vx * dt; o.z += vz * dt;
      let fx = b.x - o.x, fz = b.z - o.z;
      if (o.line > 0 && want > 2) { fx = vx; fz = vz; }
      const l = Math.hypot(fx, fz) || 1;
      o.fx = fx / l; o.fz = fz / l;
      const r = rr.rig;
      FC.Humanoid.pose(r, { speed: o.speed, dt, time, anim: null });
      r.root.position.set(o.x, 0, o.z);
      r.root.rotation.y = Math.atan2(o.fx, o.fz);
      if (r.shadow) r.shadow.position.set(o.x, 0.025, o.z);
    },

    setCam(pos, tgt, dt, rate, fov) {
      // troca de câmera: transição suave (a mola fica mais lenta por ~1 s, sem corte seco)
      if (this.camBlend > 0) { this.camBlend = Math.max(0, this.camBlend - dt); rate *= 0.3 + 0.7 * (1 - this.camBlend); }
      this.camPos.x = U.smooth(this.camPos.x, pos.x, rate, dt);
      this.camPos.y = U.smooth(this.camPos.y, pos.y, rate, dt);
      this.camPos.z = U.smooth(this.camPos.z, pos.z, rate, dt);
      this.camTgt.x = U.smooth(this.camTgt.x, tgt.x, rate * 1.4, dt);
      this.camTgt.y = U.smooth(this.camTgt.y, tgt.y, rate * 1.4, dt);
      this.camTgt.z = U.smooth(this.camTgt.z, tgt.z, rate * 1.4, dt);
      this.cam.position.copyFrom(this.camPos);
      this.cam.setTarget(this.camTgt);
      if (fov) this.cam.fov = U.smooth(this.cam.fov, fov, 3, dt);
    },

    updateCamera(dt) {
      const m = this.match, b = m.ball;
      const V = BABYLON.Vector3;
      if (m.state === 'intro') {
        const mz = -36 + Math.min(m.stateT, 9) * 3.5;
        return this.setCam(new V(10, 3.6 + Math.min(m.stateT, 9) * 0.55, Math.max(mz - 9, this.frontZ())), new V(0, 1.4, mz), dt, 2, 0.7);
      }
      if (m.state === 'goal' && m.stateT < 3.8) {
        const sc = m.teams[m.lastGoalTeam].players.find((p) => p.anim && (p.anim.type === 'celebrate' || p.anim.celebrate)) || m.teams[m.lastGoalTeam].players[0];
        return this.setCam(new V(U.clamp(sc.x - 4, -54, 54), 3.2, Math.max(sc.z - 9, Math.max(-37, this.frontZ()))), new V(sc.x, 1.3, sc.z), dt, 2.2, 0.62);
      }
      // foco suavizado por mola: acompanha a bola com antecipação (para onde ela vai) e enquadra o jogador controlado
      const F = this.camF || (this.camF = { x: b.x, z: b.z, vx: 0, vz: 0, bvx: 0, bvz: 0, spread: 1 });
      const kb = 1 - Math.exp(-4 * dt);
      F.bvx += ((b.owner ? b.owner.vx : b.vx) - F.bvx) * kb; F.bvz += ((b.owner ? b.owner.vz : b.vz) - F.bvz) * kb;
      let fx = b.x + U.clamp(F.bvx * 0.45, -9, 9), fz = b.z + U.clamp(F.bvz * 0.35, -6, 6);
      const ctrl = m.human.mode !== 'none' ? m.ctrl : null;
      if (ctrl && ctrl !== b.owner) { const d = Math.hypot(ctrl.x - b.x, ctrl.z - b.z); if (d < 28) { const w = 0.25 * (1 - d / 28); fx += (ctrl.x - fx) * w; fz += (ctrl.z - fz) * w; } }
      const K = 14, Dm = 2 * Math.sqrt(K);   // mola criticamente amortecida: sem trancos nem oscilação
      F.vx += ((fx - F.x) * K - F.vx * Dm) * dt; F.vz += ((fz - F.z) * K - F.vz * Dm) * dt;
      F.x += F.vx * dt; F.z += F.vz * dt;
      // zoom: ajuste do usuário + abre um pouco em bolas rápidas e perto da área
      const zUser = (FC.settings && FC.settings.camZoom) || 1;
      const fast = U.clamp((Math.hypot(b.vx, b.vz) - 12) / 15, 0, 1), nearGoal = U.clamp((Math.abs(F.x) - 30) / 18, 0, 1);
      const spreadT = 1 + fast * 0.1 + nearGoal * 0.06;
      F.spread += (spreadT - F.spread) * (1 - Math.exp(-1.5 * dt));
      const Z = zUser * F.spread;
      const focus = this.camMode === 1 ? (ctrl || b.owner || null) : null;
      const front = this.frontZ();
      // largura de campo enquadrada (m): ajuste do usuário + abre um pouco em bolas rápidas e perto da área
      if (this.camMode === 0) {
        // TRANSMISSÃO: câmera de TV na lateral, acompanhando a bola; zoom pelo enquadramento (~36 m de largura)
        const cx = U.clamp(F.x * 0.9, -46, 46);
        const pos = new V(cx, 13.5 + 2 * (Z - 1), Math.max(front + 0.5, -46 - 8 * (Z - 1)) + F.z * 0.12);
        const tgt = new V(U.clamp(F.x, -50, 50), 0.4, F.z * 0.72 - 1.5);
        return this.setCam(pos, tgt, dt, 3.2, this.fovForWidth(pos, tgt, 36 * Z));
      }
      if (this.camMode === 1) {
        // JOGADORA: atrás e acima da jogadora controlada, olhando para o ataque
        const tgt = focus ? { x: U.lerp(focus.x, F.x, 0.2), z: U.lerp(focus.z, F.z, 0.2) } : { x: F.x, z: F.z };
        const dir = focus ? focus.team.dir : (b.lastTeam >= 0 ? m.teams[b.lastTeam].dir : 1);
        const px = tgt.x - dir * 10.5 * Z, pz = tgt.z * 0.92;
        const pos = new V(px, 5.6 * Z, pz), tg = new V(tgt.x + dir * 7, 0.8, tgt.z * 0.96 + (b.z - tgt.z) * 0.2);
        return this.setCam(pos, tg, dt, 3.6, 0.8);
      }
      if (this.camMode === 3) {
        // DINÂMICA: mais baixa e perto da bola; aproxima nas disputas e abre em bolas longas e chutes
        const sp = Math.hypot(b.vx, b.vz);
        const act = b.owner ? 1 : U.clamp(1 - (sp - 8) / 18, 0.35, 1);       // 1 = jogo parado/conduzido; menor = bola voando
        const W = (22 + (1 - act) * 22 + nearGoal * 6) * Z;
        const side = U.clamp(F.z * 0.35, -6, 6);
        const pos = new V(U.clamp(F.x - (b.owner ? b.owner.team.dir : 0) * 4, -50, 50), 7.5 + (1 - act) * 4, Math.max(front + 0.5, F.z - 24 - (1 - act) * 6) + side);
        const tgt = new V(F.x, 0.8, F.z);
        return this.setCam(pos, tgt, dt, 2.6, this.fovForWidth(pos, tgt, W));
      }
      // PANORÂMICA: alta, mostra a maior parte do campo sem sobrar arquibancada
      const pos = new V(F.x * 0.35, 38 * Z, -40 * Z), tgt = new V(F.x * 0.45, 0, 4);
      return this.setCam(pos, tgt, dt, 2.4, this.fovForWidth(pos, tgt, 88 * Z));
    }
  };
  FC.View = View;
})(window.FC = window.FC || {});
