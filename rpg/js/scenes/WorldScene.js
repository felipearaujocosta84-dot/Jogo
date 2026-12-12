// Cena principal: mundo aberto, interiores, entidades, combate, interacoes, tempo e clima.
RPG.WorldScene = class WorldScene extends Phaser.Scene {
  constructor() { super('World'); }
  create() {
    RPG.scene = this;
    const w = RPG.world, T = RPG.TILE, s = RPG.state;
    this.cameras.main.setBackgroundColor('#0c0a12');
    RPG.Bosses.makeTextures(this);
    this.ground = new RPG.Terrain.GroundRenderer(this, w);
    this.fx = new RPG.FX(this);
    this.objs = []; this.chunks = new Map(); this.big = []; this.swayers = []; this.animated = []; this.interactables = [];
    this.enemies = []; this.npcs = []; this.hitstopT = 0; this.dodgedRecently = 0; this.timers = { cull: 0, zone: 0, reach: 0, save: 0, chat: 0, marker: 0, respawn: 0 };
    this.buildObjects();
    this.ambient = new RPG.Ambient(this);
    this.wfx = new RPG.WeatherFX(this);
    if (!s.weatherLv) s.weatherLv = 2;
    if (!s.climate) s.climate = { wet: 0, snowLow: 0, snowHigh: 0 };
    for (const o of this.objs) if (o.def.light) this.addObjLight(o);
    this.addBuildingLights();
    this.ambient.initCritters();
    this.player = new RPG.Player(this, s.pos.x, s.pos.y, s.charId);
    this.area = w.areaAt(Math.floor(s.pos.x / T), Math.floor(s.pos.y / T));
    this.zone = null;
    this.createNPCs();
    RPG.Romance.init(this);
    this.spawners = RPG.WORLD_SPAWNS.map((sp) => Object.assign({ alive: [], dead: 0, t: 0 }, sp));
    for (const sp of this.spawners) this.fillSpawner(sp, true);
    for (const o of w.objects) if (o.enemy) this.spawnEnemy(o.enemy, o.x * T, o.y * T, { fixed: true });
    // reaparece inimigos de missoes ativas
    for (const id of RPG.Quests.activeList()) { const step = RPG.Quests.curStep(id); if (step) for (const o of step.obj) if (o.spawn) this.spawnGroup(o.spawn.group, id); }
    this.setupCamera();
    RPG.Shaders.attach(this);
    RPG.Input.setupKeyboard(this);
    this.bindEvents();
    RPG.Quests.startAuto();
    this.refreshNPCOverrides();
    this.cull(true);
    RPG.UI.enterGame();
    this.scale.on('resize', () => this.setupCamera());
    this.events.on('shutdown', () => this.unbind());
  }
  // ---------------- objetos do mapa ----------------
  nat(list, h, fallback) { const k = 'n_' + list[(h >>> 3) % list.length]; return this.textures.exists(k) ? k : fallback; }
  texFor(o, i) {
    const h = (i * 2654435761) >>> 0;
    switch (o.type) {
      // vegetacao desenhada (folha de vegetacao); se a arte nao existir, cai no desenho procedural
      case 'tree_oak': return this.nat(['tree_a', 'tree_b', 'tree_big', 'tree_teal', 'tree_a', 'tree_b', 'tree_big', 'tree_cherry', 'tree_fruit', 'tree_bloom'], h, 'tree_oak' + (h % 3));
      case 'tree_autumn': return this.nat(['tree_autumn'], h, 'tree_autumn' + (h % 3));
      case 'tree_pine': return this.nat(['tree_pine'], h, 'tree_pine' + (h % 2));
      case 'tree_birch': return this.nat(['tree_willow'], h, 'tree_birch');
      case 'tree_round': return this.nat(['tree_bonsai'], h, 'tree_round');
      case 'bush': return this.nat(['bush_leafy', 'bush_small', 'bush_pink', 'bush_white', 'bush_cream', 'fern_b'], h, 'bush');
      case 'bush_berry': return this.nat(['bush_berry'], h, 'bush_berry');
      case 'rock_s': return this.nat(['rock_1', 'rock_2'], h, 'rock_s');
      case 'rock_m': return this.nat(['rock_3', 'rock_5'], h, 'rock_m');
      case 'boulder': return this.nat(['rock_6', 'rock_7', 'rock_4'], h, 'boulder');
      case 'stump': return this.nat(['stump'], h, 'stump');
      case 'mushroom': return this.nat(['mushroom_red'], h, 'mushroom');
      case 'grass_tuft': return this.nat(['grass_tall'], h, 'grass_tuft');
      case 'fountain': return 'fountain_0';
      case 'campfire': return 'campfire_0';
      case 'waterfall': return 'waterfall_0';
      case 'crop': return RPG.state.harvested[o.id] === RPG.state.day ? 'crop_cut' : 'crop_' + (h % 2);
      case 'ore_rock': return RPG.state.harvested[o.id] === RPG.state.day ? 'ore_rock_empty' : 'ore_rock';
      case 'chest': return RPG.state.chests[o.chest] ? 'chest_open' : 'chest';
      case 'boss_seal': return 'seal_' + o.seal;
      default: return o.type;
    }
  }
  buildObjects() {
    const w = RPG.world, T = RPG.TILE, CH = 8 * T;
    const flat = { bridge_wood: -5000, bridge_stone: -5000, dock: -5000, boat: -5001, letter_spot: null };
    w.objects.forEach((o, i) => {
      const key = this.texFor(o, i);
      if (o.enemy) return; // bonecos de treino viram inimigos (ver spawnObjectEnemies)
      if (!this.textures.exists(key)) return;
      const img = this.add.image(o.x * T, o.y * T, key);
      if (o.type in flat && flat[o.type] !== null) { img.setOrigin(0.5, 0.5).setDepth(flat[o.type]); }
      else { img.setOrigin(0.5, 1).setDepth(o.y * T); }
      if (o.scale) img.setScale(o.scale);
      if (o.flip) img.setFlipX(true);
      if (o.type.startsWith('tree') || o.type === 'grass_tuft' || o.type === 'reeds' || o.type === 'crop' || o.type.startsWith('flowers') || o.type === 'bush') { img.sway = o.type.startsWith('tree') ? (o.type === 'tree_ancient' ? 0.006 : 0.016) : 0.06; img.ph = (o.x * 0.37 + o.y * 0.61); this.swayers.push(img); }
      if (o.type.startsWith('tree') || o.type === 'castle') img.fadeable = true;
      const rec = { img, def: o, i };
      this.objs.push(rec);
      if (img.height * (o.scale || 1) > 330 || img.width > 400) this.big.push(rec);
      else { const k = Math.floor(o.x * T / CH) + ',' + Math.floor(o.y * T / CH); if (!this.chunks.has(k)) this.chunks.set(k, []); this.chunks.get(k).push(rec); }
      if (['fountain', 'campfire', 'waterfall'].includes(o.type)) this.animated.push(rec);
      if (o.type === 'windmill') { rec.blades = this.add.image(o.x * T, o.y * T - 175, 'windmill_blades').setDepth(o.y * T + 1); rec.extra = [rec.blades]; this.animated.push(rec); }
      if (o.chest || o.harvest || o.gather || o.mine || o.inspect || o.text || o.pickup || o.seal) this.interactables.push(rec);
      if (o.type === 'moonherb' || o.type === 'crystal_dark' || o.type === 'letter_spot' || o.gather || o.harvest || o.mine) this.refreshObj(rec);
    });
  }
  refreshObj(rec) {
    const o = rec.def, s = RPG.state;
    if (o.gather || o.pickup) {
      let show = s.harvested[o.id || o.pickup] !== s.day;
      if (o.pickup) show = RPG.Quests.isActive('s05') && !RPG.Inv.count('carta_perdida') && !s.flags.carta_achada;
      if (o.night) show = show && this.ambient && this.ambient.isNight();
      if (o.requires === 'quest:m04') show = show && (RPG.Quests.isActive('m04')) && !s.harvested[o.id];
      rec.hidden = !show;
      rec.img.setVisible(show && rec.inView !== false);
    }
    if (o.harvest || o.mine) rec.img.setTexture(this.texFor(o, rec.i));
  }
  addObjLight(rec) {
    const o = rec.def, T = RPG.TILE, x = o.x * T, y = o.y * T;
    const L = { lamp: [0, -92, 150, 0xffd890, 0.3], campfire: [0, -24, 210, 0xff9a40, 1], fireplace: [0, -40, 220, 0xff9a40, 1], brazier: [0, -50, 170, 0xff9a40, 1], forge: [0, -50, 200, 0xff7a2a, 1], crystal_dark: [0, -30, 120, 0xb07aff, 0.3], crystal_blue: [0, -24, 110, 0x7adfff, 0.3], stalagmite: [0, -20, 60, 0x9a8aff, 0] }[o.type];
    if (L) this.ambient.addLight(x + L[0], y + L[1], L[2], L[3], L[4]);
  }
  addBuildingLights() {
    const T = RPG.TILE;
    for (const rec of this.objs) {
      const o = rec.def;
      if (/^house|tavern|smithy|barracks/.test(o.type) && o.type !== 'house_ruin') { this.ambient.addLight(o.x * T - (o.w || 4) * 12, o.y * T - 60, 110, 0xffc870, 0.2); this.ambient.addLight(o.x * T + (o.w || 4) * 12, o.y * T - 60, 110, 0xffc870, 0.2); }
      if (o.type === 'castle') for (const dx of [-300, 0, 300]) this.ambient.addLight(o.x * T + dx, o.y * T - 200, 200, 0xffd890, 0.2);
    }
  }
  cull(force) {
    const v = this.cameras.main.worldView, CH = 8 * RPG.TILE, M = CH;
    const cx0 = Math.floor((v.x - M) / CH), cy0 = Math.floor((v.y - M) / CH), cx1 = Math.floor((v.right + M) / CH), cy1 = Math.floor((v.bottom + M * 1.6) / CH);
    const key = cx0 + ',' + cy0 + ',' + cx1 + ',' + cy1;
    if (!force && key === this.cullKey) return;
    this.cullKey = key;
    const now = new Set();
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const k = cx + ',' + cy; if (this.chunks.has(k)) now.add(k); }
    const prev = this.visChunks || new Set(this.chunks.keys()); // na 1a vez, tudo comeca visivel
    for (const k of prev) if (!now.has(k)) for (const r of this.chunks.get(k)) { r.inView = false; r.img.setVisible(false); if (r.extra) r.extra.forEach((e) => e.setVisible(false)); }
    for (const k of now) for (const r of this.chunks.get(k)) { r.inView = true; r.img.setVisible(!r.hidden); if (r.extra) r.extra.forEach((e) => e.setVisible(true)); }
    this.visChunks = now;
    for (const r of this.big) { const vis = r.img.getBounds(); const on = Phaser.Geom.Rectangle.Overlaps(vis, new Phaser.Geom.Rectangle(v.x - 200, v.y - 200, v.width + 400, v.height + 400)); r.inView = on; r.img.setVisible(on); }
    this.visibleSwayers = this.swayers.filter((i) => i.visible);
  }
  // ---------------- NPCs ----------------
  createNPCs() {
    const me = RPG.state.charId;
    for (const id in RPG.NPCS) this.npcs.push(new RPG.NPC(this, id, RPG.NPCS[id]));
    // personagens jogaveis nao escolhidos so viram NPC se a opcao estiver ligada (desligada: so os 30 NPCs)
    if (RPG.PLAYABLE_AS_NPC) for (const id of RPG.CHAR_ORDER) if (id !== me) this.npcs.push(new RPG.NPC(this, id, { name: RPG.CHARACTERS[id].name, schedule: RPG.CHAR_NPC[id].schedule }));
    this.timers.marker = 0;
  }
  npcById(id) { return this.npcs.find((n) => n.id === id); }
  refreshNPCOverrides() {
    for (const n of this.npcs) { n.override = null; n.follow = false; }
    for (const id of RPG.Quests.activeList()) {
      const step = RPG.Quests.curStep(id); if (!step) continue;
      step.obj.forEach((o, i) => {
        const q = RPG.Quests.st(id);
        if (o.relocate && !q.prog[i]) { const n = this.npcById(RPG.resolveNpc(o.npc)); const L = RPG.world.LOC[o.relocate]; if (n) n.override = { tx: L.x + 1, ty: L.y + 1, act: 'stand' }; }
        if (o.type === 'escort' && !q.prog[i]) { const n = this.npcById(RPG.resolveNpc(o.npc)); if (n) n.follow = true; }
      });
    }
    // Zeca aceito: visita a taverna a noite
    if (RPG.state.flags.zeca_aceito) { const z = this.npcById('zombie'); if (z) z.schedule = [[7, 18, [118, 72], 'wander'], [18, 24, [170, 9], 'sit'], [0, 7, [118, 72], 'wander']]; }
    // Kael depois do acordo/luta com os Corvos: larga o acampamento e passa a viver na taverna
    if (RPG.state.flags.corvos && RPG.Quests.isDone('s06')) { const c = this.npcById('kael'); if (c) c.schedule = [[9, 23, [174, 9], 'sit'], [23, 9, [175, 11], 'sleep']]; }
    // romance: encontros, conjuge (rotina de casal / companhia) e dia do casamento
    RPG.Romance.applyOverrides(this);
  }
  // ---------------- camera ----------------
  setupCamera() {
    const cam = this.cameras.main, w = this.scale.width, h = this.scale.height;
    const short = Math.min(w, h), long = Math.max(w, h);
    // mostra ~12 tiles na menor dimensao (mais em telas largas)
    let zoom = short / (11.5 * RPG.TILE);
    zoom = Phaser.Math.Clamp(zoom, 0.55 * RPG.dpr, 3 * RPG.dpr);
    if (long / zoom > 30 * RPG.TILE) zoom = long / (30 * RPG.TILE);
    cam.setZoom(zoom);
    cam.startFollow(this.player.spr, false, 0.12, 0.12, 0, 20); cam.setRoundPixels(false);
    this.applyBounds();
  }
  applyBounds() {
    const cam = this.cameras.main, T = RPG.TILE, w = RPG.world;
    if (this.area === 'world') cam.setBounds(0, 0, w.W * T, w.H * T);
    else { const I = w.interiors[this.area]; const vw = cam.width / cam.zoom, vh = cam.height / cam.zoom; const bw = Math.max(I.w * T, vw), bh = Math.max(I.h * T, vh); cam.setBounds(I.x0 * T + I.w * T / 2 - bw / 2, I.y0 * T + I.h * T / 2 - bh / 2, bw, bh); }
  }
  // ---------------- eventos ----------------
  bindEvents() {
    this.handlers = {
      spawnGroup: (g, qid) => this.spawnGroup(g, qid),
      questStep: () => this.refreshNPCOverrides(),
      questDone: (id) => { this.refreshNPCOverrides(); if (id === 'm05') this.onChapterEnd(); },
      duel: (npc, qid, i) => this.startDuel(npc, qid, i),
      inv: () => { RPG.Quests.onInv(); this.player.refreshStats(); },
      stats: () => this.player.refreshStats(),
      settings: () => { const want = RPG.Shaders.enabled(); if (want && !this.atmos) RPG.Shaders.attach(this); else if (!want && this.atmos) RPG.Shaders.detach(this); },
      weather: () => { this.weatherToast(); this.weatherAudio(); this.updateMusic(); this.refreshNPCOverrides(); },
      used: () => this.player.playAction('item', 640),
      levelup: () => { this.player.refreshStats(); this.player.playAction('jump', 450); this.fx.ring(this.player.x, this.player.y - 20, 120, 0xffd84d); this.fx.burst(this.player.x, this.player.y - 40, 'spark', 10); },
      rest: () => this.rest(),
      escortDone: (id) => { const n = this.npcById(id); if (n) { n.follow = false; n.say('Obrigado(a)!... zzz', 2500); } },
    };
    for (const k in this.handlers) RPG.events.on(k, this.handlers[k]);
  }
  unbind() { for (const k in this.handlers) RPG.events.off(k, this.handlers[k]); }
  uiBlocking() { return RPG.UI.blocking(); }
  // ---------------- loop ----------------
  update(time, delta) {
    let dt = Math.min(delta, 50);
    const s = RPG.state;
    if (RPG.UI.paused()) {
      // mundo parado na conversa, mas o personagem com quem se fala reage (quadros de emocao, se tiver)
      for (const n of this.npcs) if (n.talking && (n.isChar || n.isSheet)) { n.playAnim(n.isSheet ? 'talk' : 'emote'); n.updateAnim(Math.min(delta, 50)); }
      // convidados de uma cena (casamento) continuam animados enquanto o dialogo corre
      for (const n of this.npcs) if (n.cutscene && !n.talking) { if (n.interactT > 0) n.interactT -= Math.min(delta, 50); n.playAnim(n.isSheet ? (n.interactT > 0 ? 'interact' : 'idle') : 'idle'); n.updateAnim(Math.min(delta, 50)); n.sync(time); }
      return;
    }
    if (this.hitstopT > 0) { this.hitstopT -= dt; dt *= 0.08; }
    const sec = dt / 1000;
    s.playtime += sec;
    // tempo do jogo: 1 segundo real = 2 minutos
    const prevH = Math.floor(s.time / 60);
    s.time += sec * 2;
    if (s.time >= 24 * 60) { s.time -= 24 * 60; s.day++; this.newDay(); }
    if (Math.floor(s.time / 60) !== prevH) this.hourTick();
    RPG.Input.updateKeyboard();
    this.player.update(dt, time);
    // NPCs longe da camera (ou em outra area) atualizam com menos frequencia: poupa CPU no celular
    const px = this.player.x, py = this.player.y;
    for (const n of this.npcs) {
      const far = !n.follow && !n.talking && (n.areaOf(n.x) !== this.area || Math.abs(n.x - px) > 1300 || Math.abs(n.y - py) > 1000);
      if (far) { n.lodAcc = (n.lodAcc || 0) + dt; if (n.lodAcc < 250) continue; n.update(Math.min(n.lodAcc, 400), time); n.lodAcc = 0; }
      else { n.lodAcc = 0; n.update(dt, time); }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) { const e = this.enemies[i]; if (e.dead) { this.enemies.splice(i, 1); continue; } const near = Math.abs(e.x - this.player.x) < 1400 && Math.abs(e.y - this.player.y) < 1000; if (near || e.boss) e.update(dt, time); e.setVisible(near && this.areaOfPoint(e.x, e.y) === this.area); }
    this.fx.update(dt);
    this.ground.update(dt);
    this.ambient.update(dt, time);
    this.wfx.update(dt, time);
    if (RPG.Shaders) RPG.Shaders.update(this, dt, time);
    // balanco da vegetacao (vento): mais forte com chuva, neve e tempestade
    const wind = { rain: 1.8, storm: 3, snow: 1.5 }[RPG.state.weather] || 1;
    if (this.visibleSwayers) for (const img of this.visibleSwayers) img.rotation = Math.sin(time * 0.0012 * wind + img.ph) * img.sway * wind + Math.sin(time * 0.0031 + img.ph * 2) * img.sway * 0.3;
    // capim e flores se curvam quando o jogador passa
    this.bendNear();
    this.animateObjects(time);
    this.fadeTrees();
    const T = this.timers;
    T.cull -= dt; if (T.cull <= 0) { T.cull = 120; this.cull(); }
    T.zone -= dt; if (T.zone <= 0) { T.zone = 500; this.checkZone(); }
    T.reach -= dt; if (T.reach <= 0) { T.reach = 250; RPG.Quests.checkReach(this.player.x / 48, this.player.y / 48); this.checkDoors(); RPG.Romance.tick(this); }
    T.marker -= dt; if (T.marker <= 0) { T.marker = 900; for (const n of this.npcs) n.updateMarker(); }
    T.chat -= dt; if (T.chat <= 0) { T.chat = 3500; this.npcChats(); }
    T.respawn -= dt; if (T.respawn <= 0) { T.respawn = 4000; for (const sp of this.spawners) this.fillSpawner(sp); }
    T.save -= dt; if (T.save <= 0) { T.save = 60000; if (RPG.Settings.data.autosave && this.player.state !== 'dead') this.savePos(), RPG.Save.save('auto'); }
    if (s.timer) { if (s.playtime > s.timer.end) RPG.Quests.failTimer(); }
    if (this.dodgedRecently > 0) this.dodgedRecently -= dt;
    this.updatePrompt();
    s.pos.x = this.player.x; s.pos.y = this.player.y;
    RPG.UI.hudUpdate(this);
  }
  savePos() { const s = RPG.state; s.pos.x = this.player.x; s.pos.y = this.player.y; }
  areaOfPoint(x, y) { return RPG.world.areaAt(Math.floor(x / 48), Math.floor(y / 48)); }
  animateObjects(time) {
    for (const r of this.animated) {
      if (!r.inView) continue;
      const t = r.def.type;
      if (t === 'fountain') r.img.setTexture('fountain_' + (Math.floor(time / 160) % 3));
      if (t === 'campfire') r.img.setTexture('campfire_' + (Math.floor(time / 110) % 3));
      if (t === 'waterfall') r.img.setTexture('waterfall_' + (Math.floor(time / 90) % 4));
      if (t === 'windmill') r.blades.rotation = time * 0.0007;
    }
    for (const r of this.interactables) if (r.def.type === 'crystal_dark' || r.def.type === 'moonherb') r.img.setAlpha(0.8 + Math.sin(time * 0.005) * 0.2);
  }
  bendNear() {
    const p = this.player; if (!p.moving || !this.visibleSwayers) return;
    for (const img of this.visibleSwayers) if (img.sway > 0.03 && Math.abs(img.x - p.x) < 26 && Math.abs(img.y - p.y) < 18) { img.rotation = (img.x < p.x ? -0.45 : 0.45); img.ph += 0.4; }
  }
  fadeTrees() {
    const p = this.player;
    if (!this.visibleSwayers) return;
    for (const r of this.big) if (r.img.fadeable) r.img.setAlpha(1);
    for (const img of this.visibleSwayers) {
      if (!img.fadeable) continue;
      const hgt = img.displayHeight, wid = img.displayWidth * 0.4;
      const behind = p.y < img.y - 4 && p.y > img.y - hgt * 0.95 && Math.abs(p.x - img.x) < wid;
      const target = behind ? 0.45 : 1;
      img.alpha += (target - img.alpha) * 0.2;
    }
  }
  // ---------------- tempo ----------------
  newDay() {
    RPG.state.relDay = {};
    for (const r of this.interactables) this.refreshObj(r);
    this.player.lastStandUsed = false;
    RPG.events.emit('toast', `Dia ${RPG.state.day}`, 'info');
    RPG.events.emit('newDay', RPG.state.day);
  }
  hourTick() {
    const s = RPG.state;
    for (const r of this.interactables) if (r.def.night || r.def.requires) this.refreshObj(r);
    // clima (sorteado conforme a estacao; a forma - chuva ou neve - depende da regiao)
    s.weatherT--;
    if (s.weatherT <= 0 && !RPG.Weather.forced) {
      const prev = s.weather + s.weatherLv; RPG.Weather.roll();
      if (s.weather + s.weatherLv !== prev) this.weatherToast();
    }
    this.weatherAudio();
    this.updateMusic();
    RPG.events.emit('hour', Math.floor(s.time / 60));
  }
  weatherToast() {
    const s = RPG.state, P = RPG.Weather.precipAt(this.zone);
    const t = P && P.type === 'snow' ? ['', 'Flocos de neve começam a cair...', 'Começou a nevar.', 'Uma nevasca cobre o vale!'][P.lv]
      : { clear: 'O céu abriu.', cloudy: 'Nuvens cobrem o vale.', fog: 'Uma neblina cobre o vale.', storm: 'Uma tempestade se aproxima! Trovões ao longe...', snow: 'Uma garoa fria cai sobre o vale.', rain: ['', 'Começou a garoar...', 'Começou a chover.', 'Chuva forte!'][s.weatherLv] }[s.weather];
    if (t) RPG.events.emit('toast', t, 'info');
  }
  // som da chuva (abafado dentro de casa: o telhado protege) e vento no frio/tempestade
  weatherAudio() {
    const W = RPG.Weather, zone = this.zone || W.zoneOf(this.player.tx, this.player.ty);
    const inside = this.area !== 'world', cave = this.area === 'cave';
    const P = W.precipAt(inside ? 'campos' : zone);
    RPG.Audio.rain(!!P && P.type === 'rain' && !cave, P ? P.lv : 0, inside);
    const windLv = inside ? 0 : P ? (P.type === 'snow' ? P.lv : P.storm ? 2 : 0) : (W.cold(zone) ? 1 : 0);
    RPG.Audio.wind && RPG.Audio.wind(windLv);
  }
  rest() {
    const s = RPG.state, st = RPG.Prog.stats();
    RPG.UI.fade(() => {
      if (s.time > 7 * 60) s.day++;
      s.time = 7 * 60; s.hp = st.maxHp; s.energy = st.maxEnergy; this.player.lastStandUsed = false;
      this.newDay(); RPG.Save.save('auto'); RPG.events.emit('toast', 'Você descansou. Vida e energia restauradas.', 'buff');
    });
  }
  // ---------------- zonas / musica ----------------
  checkZone() {
    const tx = this.player.tx, ty = this.player.ty;
    const z = RPG.world.zoneAt(tx, ty);
    if (z !== this.zone) {
      this.zone = z;
      if (!z.startsWith('int') && z !== 'void') {
        const zd = RPG.world.zones.find((q) => q.id === z);
        if (!RPG.state.discovered[z]) { RPG.state.discovered[z] = true; RPG.events.emit('banner', zd ? zd.name : z, 'Região descoberta'); RPG.Quests.onZone(z); RPG.Prog.addXp(15); }
        else RPG.events.emit('banner', zd ? zd.name : z);
      }
      this.updateMusic(); this.weatherAudio();
    }
  }
  updateMusic() {
    if (this.musicLock) return;
    const z = this.zone || '', night = this.ambient.isNight();
    let m = 'field';
    if (this.area === 'cave') m = 'cave';
    else if (this.area !== 'world') m = 'interior';
    else if (night) m = 'night';
    else if (z === 'aurelia' || z === 'vila') m = 'town';
    else if (z === 'floresta' || z === 'ruinas') m = 'forest';
    // inverno / regioes frias: musica propria (sinos e notas longas)
    if (this.area === 'world' && RPG.Weather.cold(z) && (m === 'field' || m === 'forest' || m === 'night' || (m === 'town' && RPG.Weather.season() === 'inverno' && night))) m = 'winter';
    if (this.inBattle) m = this.bossActive ? 'boss' : 'battle';
    RPG.Audio.music(m);
  }
  alertMusic(e) {
    if (e.def.ai === 'dummy') return;
    this.battleT = 6000;
    if (!this.inBattle) { this.inBattle = true; this.updateMusic(); }
    clearTimeout(this._battleTimer);
    this._battleTimer = setTimeout(() => this.checkBattleEnd(), 4000);
  }
  checkBattleEnd() {
    const chasing = this.enemies.some((e) => !e.dead && e.state !== 'idle' && e.state !== 'wander' && e.state !== 'return' && e.dist < 700);
    if (chasing) { this._battleTimer = setTimeout(() => this.checkBattleEnd(), 2500); return; }
    this.inBattle = false; this.bossActive = false; this.updateMusic();
  }
  // ---------------- portas ----------------
  checkDoors() {
    const p = this.player, w = RPG.world, tx = p.tx, ty = p.ty;
    if (p.state === 'dead' || this.transitioning) return;
    if (this.area === 'world') {
      const d = w.doors.find((dd) => dd.x === tx && dd.y === ty);
      if (d && RPG.Input.my < -0.3) this.useDoor(d);
    } else {
      const I = w.interiors[this.area];
      if (I && tx === I.exit.x && ty === I.exit.y && RPG.Input.my > 0.3) this.exitInterior(I);
    }
  }
  useDoor(d) {
    if (!d.interior) { RPG.events.emit('toast', `${d.label || 'Porta'}: trancada. Alguém ronca lá dentro...`, 'info'); this.player.y += 14; return; }
    const I = RPG.world.interiors[d.interior];
    this.transitioning = true; RPG.Audio.sfx('door');
    RPG.UI.fade(() => {
      this.player.x = I.exit.x * 48 + 24; this.player.y = (I.exit.y - 1) * 48 + 24; this.player.setFacing('up');
      this.area = d.interior; this.applyBounds(); this.cameras.main.centerOn(this.player.x, this.player.y);
      this.transitioning = false; this.zone = null; this.checkZone(); RPG.Quests.onEnter(d.interior);
      RPG.events.emit('banner', I.label); this.weatherAudio(); this.cull(true);
    });
  }
  exitInterior(I) {
    const d = I.door; this.transitioning = true; RPG.Audio.sfx('door');
    RPG.UI.fade(() => {
      this.player.x = d.x * 48 + 24; this.player.y = (d.y + 1) * 48 + 26; this.player.setFacing('down');
      this.area = 'world'; this.applyBounds(); this.cameras.main.centerOn(this.player.x, this.player.y);
      this.transitioning = false; this.zone = null; this.checkZone(); this.weatherAudio(); this.cull(true);
    });
  }
  // ---------------- interacao ----------------
  findInteractable() {
    const p = this.player; let best = null, bd = 64;
    const consider = (kind, x, y, ref, label, r = 64) => { const d = Math.hypot(p.x - x, p.y - y); if (d < Math.min(bd, r)) { bd = d; best = { kind, ref, label }; } };
    for (const n of this.npcs) if (!n.hidden && n.areaOf(n.x) === this.area) consider('npc', n.x, n.y, n, `Falar com ${n.name}`, 70);
    for (const r of this.interactables) {
      if (r.hidden || !r.inView) continue;
      const o = r.def, x = o.x * 48, y = o.y * 48 - 10;
      let label = null;
      if (o.chest) label = RPG.state.chests[o.chest] ? null : 'Abrir baú';
      else if (o.harvest) label = RPG.state.harvested[o.id] === RPG.state.day ? null : 'Colher trigo';
      else if (o.mine) label = RPG.state.harvested[o.id] === RPG.state.day ? null : 'Minerar';
      else if (o.gather) label = `Colher ${RPG.ITEMS[o.gather].name}`;
      else if (o.inspect) label = 'Examinar pedra rúnica';
      else if (o.text) label = 'Ler placa';
      else if (o.pickup) label = 'Pegar carta';
      else if (o.seal) label = RPG.Bosses.sealLabel(o.seal);
      if (label) consider('obj', x, y, r, label, 62);
    }
    if (this.area === 'world') for (const d of RPG.world.doors) consider('door', d.x * 48 + 24, d.y * 48 + 40, d, d.interior ? `Entrar: ${d.label}` : (d.label || 'Porta'), 50);
    else { const I = RPG.world.interiors[this.area]; if (I) consider('exit', I.exit.x * 48 + 24, I.exit.y * 48 + 10, I, 'Sair', 54); }
    return best;
  }
  updatePrompt() { this.prompt = this.uiBlocking() ? null : this.findInteractable(); RPG.UI.setPrompt(this.prompt ? this.prompt.label : null); }
  tryInteract() {
    const it = this.findInteractable(); if (!it) return;
    const p = this.player;
    if (it.kind === 'npc') { const n = it.ref; n.faceTo(p.x); p.setFacing(p.x < n.x ? 'right' : 'left'); RPG.UI.talkTo(n); return; }
    if (it.kind === 'door') return this.useDoor(it.ref);
    if (it.kind === 'exit') return this.exitInterior(it.ref);
    const r = it.ref, o = r.def, s = RPG.state;
    if (o.seal) return RPG.Bosses.offer(o.seal);
    p.state = 'interact'; p.stateT = 0; p.playAnim('interact', true);
    if (o.chest) {
      if (o.requires && !s.flags[o.requires]) { RPG.UI.say('Um selo de musgo mantém o baú fechado. Algo poderoso o protege...'); return; }
      s.chests[o.chest] = true; r.img.setTexture('chest_open'); RPG.Audio.sfx('chest');
      this.fx.burst(r.img.x, r.img.y - 30, 'spark', 8);
      for (const [id, n] of o.loot) if (n > 0) RPG.Inv.add(id, n);
      RPG.Quests.onChest(o.chest);
    } else if (o.harvest) {
      s.harvested[o.id] = s.day; r.img.setTexture('crop_cut'); RPG.Inv.add('trigo', 1); RPG.Audio.sfx('harvest'); this.fx.dust(r.img.x, r.img.y, 3);
    } else if (o.mine) {
      s.harvested[o.id] = s.day; r.img.setTexture('ore_rock_empty'); RPG.Inv.add(o.mine, RPG.util.randInt(1, 2)); RPG.Audio.sfx('mine'); this.fx.spark(r.img.x, r.img.y - 20, 0xffc080); this.shake(60, 0.003);
    } else if (o.gather) {
      if (o.night && !this.ambient.isNight()) { RPG.UI.say('Ela está fechada. Volte à noite.'); return; }
      s.harvested[o.id] = s.day; r.hidden = true; r.img.setVisible(false); RPG.Inv.add(o.gather, 1); RPG.Audio.sfx('harvest');
    } else if (o.inspect) {
      const lines = { runa1: 'As runas brilham... Você vê uma figura de manto cinzento enterrando um cristal escuro sob as raízes.', runa2: 'A pedra vibra. Imagens do Golem de Musgo, sereno, protegendo a floresta... até seus olhos ficarem roxos.', runa3: 'Um som de sino. Uma mão de prata desenhada na pedra. Depois, silêncio.' };
      const active = RPG.Quests.isActive('m03') && RPG.Quests.st('m03').step === 1;
      RPG.UI.say(active ? lines[o.inspect] : 'Runas antigas de Elúvia. Elas parecem esperar por alguém que saiba ouvi-las.');
      if (active) { RPG.Quests.onInspect(o.inspect); this.fx.ring(r.img.x, r.img.y - 30, 60, 0x8fffd0); RPG.Audio.sfx('magic'); }
    } else if (o.text) RPG.UI.say(o.text);
    else if (o.pickup) { RPG.Inv.add(o.pickup, 1); s.flags.carta_achada = true; r.hidden = true; r.img.setVisible(false); }
  }
  inWater(x, y) { const tx = Math.floor(x / 48), ty = Math.floor(y / 48); return tx < RPG.world.W && this.isWaterTile(tx, ty) && !RPG.world.block[ty * RPG.world.MW + tx]; }
  isWaterTile(tx, ty) { const w = RPG.world; if (tx >= w.W || ty >= w.H) return false; let n = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (w.vget(tx + dx, ty + dy) === RPG.TER.WATER) n++; return n >= 3; }
  // ---------------- combate ----------------
  nearestEnemy(x, y, r) { let best = null, bd = r; for (const e of this.enemies) { if (e.dead || e.def.ai === 'dummy' && r > 200) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd && this.areaOfPoint(e.x, e.y) === this.area) { bd = d; best = e; } } return best; }
  hitEnemies(h) {
    let hits = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (h.once) { if (e.hitBy[h.once]) continue; }
      const dx = e.x - h.x, dy = (e.y - 18 * e.def.size) - h.y, d = Math.hypot(dx, dy);
      if (d > h.range + e.radius) continue;
      if (h.arc < Math.PI) { const diff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - h.angle)); if (diff > h.arc && d > e.radius + 8) continue; }
      if (h.once) e.hitBy[h.once] = true;
      this.damageEnemy(e, h.dmg, { knock: h.knock, from: { x: h.x, y: h.y + 20 }, crit: h.crit, stun: h.stun });
      hits++;
    }
    if (hits) this.hitstop(hits > 1 ? 55 : 40);
    return hits;
  }
  clearOnce(tag) { for (const e of this.enemies) for (const k in e.hitBy) if (k.startsWith(tag)) delete e.hitBy[k]; }
  damageEnemy(e, dmg, o = {}) {
    if (e.dead) return 0;
    const crit = Math.random() < (o.crit || 0);
    let d = Math.max(1, Math.round(dmg * (crit ? 1.8 : 1) * (100 / (100 + e.def.def * 6)) * RPG.util.rand(0.9, 1.1)));
    if (e.B) { const m = e.dmgTaken(); if (m <= 0) { this.fx.number(e.x, e.y - e.spr.displayHeight - 4, 'imune', '#c9b8ff'); return 0; } d = Math.max(1, Math.round(d * m)); }
    e.hp -= d; e.flashT = 90; e.tintWarn = false; if (e.B) e.onDamaged(d);
    if (o.knock && o.from) { const a = Math.atan2(e.y - o.from.y, e.x - o.from.x); const k = o.knock * (e.boss ? 0.15 : 1) * (e.def.ai === 'dummy' ? 0 : 1); e.vx = Math.cos(a) * k; e.vy = Math.sin(a) * k; }
    if (o.stun) e.stun(o.stun);
    else if (e.state === 'windup' && !e.boss && Math.random() < 0.5) { e.state = 'recover'; e.stateT = 0; } // interrompe ataques
    this.fx.number(e.x, e.y - e.spr.displayHeight - 4, d, crit ? '#ffd84d' : '#ffffff', crit);
    this.fx.spark(e.x, e.y - e.spr.displayHeight * 0.5, crit ? 0xffd84d : 0xffffff, crit ? 1.4 : 1);
    RPG.Audio.sfx(crit ? 'crit' : 'hit');
    if (e.state === 'idle' || e.state === 'wander') { e.state = 'chase'; this.alertMusic(e); }
    if (e.duel && e.hp <= e.maxHp * 0.12) { this.endDuel(e, true); return d; }
    if (e.def.ai === 'dummy') { e.hp = e.maxHp; return d; }
    if (e.hp <= 0) this.killEnemy(e);
    return d;
  }
  killEnemy(e) {
    e.dead = true; RPG.Audio.sfx('enemyDie');
    const img = e.spr; this.tweens.add({ targets: [img], alpha: 0, scaleY: img.scaleY * 0.3, y: img.y + 10, duration: 350, onComplete: () => e.destroy() });
    e.shadow.destroy(); if (e.hpbar) e.hpbar.destroy();
    this.fx.puff(e.x, e.y - 20, 0xffffff);
    const D = e.def;
    if (D.xp) { RPG.Prog.addXp(D.xp); this.fx.number(e.x, e.y - 60, `+${D.xp} XP`, '#9be86b'); }
    if (D.gold[1]) RPG.Inv.add('gold', RPG.util.randInt(D.gold[0], D.gold[1]), true);
    for (const [it, ch] of D.drops) if (Math.random() < ch) RPG.Inv.add(it, 1);
    RPG.Quests.onKill(e.type);
    if (e.spawner) { e.spawner.dead++; e.spawner.alive = e.spawner.alive.filter((x) => x !== e); e.spawner.t = 0; }
    if (e.def.bossArt) RPG.Bosses.onKill(e);
    if (e.boss) { this.bossActive = false; RPG.events.emit('boss', null); this.shake(400, 0.015); this.hitstop(250); RPG.events.emit('banner', `${D.name} derrotado!`, 'Vitória'); if (e.type === 'golem') RPG.state.flags.golem_derrotado = 1; }
  }
  spawnEnemy(type, x, y, opts = {}) {
    const p = RPG.Path.nearestFree(Math.floor(x / 48), Math.floor(y / 48));
    if (p) { x = p[0] * 48 + 24; y = p[1] * 48 + 30; }
    const e = new RPG.Enemy(this, type, x, y, opts);
    const lvlBoost = Math.max(0, (RPG.state.level - 3) * 0.06);
    if (!e.boss && !e.duel && type !== 'boneco') { e.maxHp = Math.round(e.maxHp * (1 + lvlBoost)); e.hp = e.maxHp; e.levelBoost = lvlBoost * 0.6; }
    this.enemies.push(e);
    if (e.boss) { this.bossActive = true; this.inBattle = true; this.updateMusic(); RPG.events.emit('boss', e); }
    return e;
  }
  spawnGroup(g, qid) {
    const list = RPG.SPAWN_GROUPS[g]; if (!list) return;
    if (this.enemies.some((e) => e.group === g && !e.dead)) return;
    for (const [type, x, y] of list) this.spawnEnemy(type, x * 48 + 24, y * 48 + 24, { group: g, qid });
  }
  fillSpawner(sp, initial) {
    if (sp.night && !this.ambient.isNight() && !initial) return;
    if (sp.night && !this.ambient.isNight()) return;
    sp.t += 4000;
    const p = this.player; const far = Math.hypot(p.x - sp.x * 48, p.y - sp.y * 48) > 14 * 48;
    while (sp.alive.length < sp.n && (initial || (far && sp.t > 60000))) {
      const a = Math.random() * 6.28, r = Math.random() * sp.r;
      const e = this.spawnEnemy(sp.enemy, (sp.x + Math.cos(a) * r) * 48, (sp.y + Math.sin(a) * r) * 48, { spawner: sp });
      sp.alive.push(e); if (!initial) sp.t = 0;
    }
  }
  startDuel(npcId, qid, i) {
    const n = this.npcById(npcId); if (!n) return;
    n.setVisible(false); n.hidden = true; n.inDuel = true;
    const e = this.spawnEnemy('bandido', n.x, n.y, { duel: npcId });
    e.def = Object.assign({}, RPG.ENEMIES.bandido, { name: RPG.npcName(npcId), ai: 'duelist', size: 1, def: 6, boss: true, xp: 0, gold: [0, 0], drops: [] });
    e.boss = true; e.duelQ = [qid, i]; e.duelNpc = n; e.hpbar && e.hpbar.destroy(); e.hpbar = null;
    this.bossActive = true; this.inBattle = true; this.updateMusic(); RPG.events.emit('boss', e);
    RPG.events.emit('banner', 'Duelo!', `${RPG.npcName(npcId)} saca a lâmina`);
  }
  endDuel(e, won) {
    e.dead = true; e.destroy(); const n = e.duelNpc; n.inDuel = false; n.hidden = false; n.x = e.x; n.y = e.y; this.bossActive = false; RPG.events.emit('boss', null);
    if (won) { RPG.Audio.sfx('quest'); RPG.events.emit('banner', 'Vitória no duelo!'); RPG.Quests.duelWon(e.duelQ[0], e.duelQ[1]); }
    RPG.state.hp = Math.max(RPG.state.hp, 1);
  }
  onPlayerDeath() {
    const duel = this.enemies.find((e) => e.duel && !e.dead);
    for (const e of this.enemies) if (e.def.bossArt && !e.dead) e.bossReset(true);
    RPG.UI.deathScreen(() => {
      const s = RPG.state, st = RPG.Prog.stats();
      if (duel) { this.endDuel(duel, false); s.hp = st.maxHp; s.energy = st.maxEnergy; this.player.state = 'normal'; this.player.playAnim('idle'); RPG.events.emit('toast', 'Você perdeu o duelo. Tente de novo ao entardecer.', 'warn'); const q = RPG.Quests.st(duel.duelQ[0]); return; }
      const lost = Math.floor(s.gold * 0.1); s.gold -= lost;
      const town = RPG.state.discovered.aurelia && Math.hypot(this.player.x / 48 - 111, this.player.y / 48 - 48) < Math.hypot(this.player.x / 48 - 103, this.player.y / 48 - 97) ? [111, 51] : [103, 97];
      this.area = 'world'; this.player.x = town[0] * 48 + 24; this.player.y = town[1] * 48 + 24;
      s.hp = st.maxHp; s.energy = st.maxEnergy; s.time = (s.time + 6 * 60) % (24 * 60);
      this.player.state = 'normal'; this.player.iframes = 2000; this.player.playAnim('idle');
      this.player.playAction('knock', 700, true); // quem tem quadros de queda/recuperacao se levanta
      for (const e of this.enemies) if (e.group && !e.boss) { } // grupos de missao permanecem
      this.applyBounds(); this.cameras.main.centerOn(this.player.x, this.player.y); this.cull(true);
      RPG.events.emit('toast', `Você acordou em segurança. Perdeu ${lost} moedas.`, 'warn');
      this.inBattle = false; this.bossActive = false; RPG.events.emit('boss', null); this.updateMusic();
    });
  }
  onChapterEnd() { RPG.events.emit('banner', 'Capítulo 1 concluído!', 'A Sombra sobre Aurora'); }
  // ---------------- conversas entre NPCs ----------------
  npcChats() {
    const p = this.player;
    const near = this.npcs.filter((n) => !n.hidden && !n.chatting && !n.talking && !n.follow && n.areaOf(n.x) === this.area && Math.hypot(n.x - p.x, n.y - p.y) < 700);
    for (const c of RPG.NPC_CHATS) {
      const a = near.find((n) => n.id === c.a), b = near.find((n) => n.id === c.b);
      if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) > 170 || (c.last && Date.now() - c.last < 90000)) continue;
      c.last = Date.now(); a.chatting = b.chatting = true; a.faceTo(b.x); b.faceTo(a.x);
      c.lines.forEach(([who, text], i) => this.time.delayedCall(i * 2600, () => (who === 'a' ? a : b).say(text, 2500)));
      this.time.delayedCall(c.lines.length * 2600, () => { a.chatting = b.chatting = false; });
      return;
    }
  }
  shake(ms, i) { if (RPG.Settings.data.shake) this.cameras.main.shake(ms, i); }
  hitstop(ms) { this.hitstopT = Math.max(this.hitstopT, ms); }
};
