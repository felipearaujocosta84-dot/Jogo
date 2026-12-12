// CHEFES DOS SELOS — 5 chefes com arte propria (js/data/bossArt.js, recortada das imagens enviadas),
// arena, fases e ataques diferentes. Tocar no selo da arena desperta o chefe; fugir da arena o faz dormir de novo.
// Avisos: circulo/linha VERMELHA = pode defender (F); ROXA = nao da para defender, so esquivar (L).
RPG.BOSSES = {
  galhadeiro: { name: 'Galhadeiro', title: 'O Devorador de Raízes', place: 'Selo do Galhadeiro', arena: [51, 31], r: 8, rec: 6,
    color: 0xc0503a, face: 1, dispH: 205, hp: 2600, atk: 30, def: 8, spd: 96, xp: 900, gold: [300, 400], reward: 'machado_raiz', phases: [0.5],
    lore: 'Raízes velhas se mexem sob o selo. Algo com chifres de galho espera, faminto.' },
  colosso: { name: 'Colosso de Ametista', title: 'A Montanha que Anda', place: 'Selo do Colosso', arena: [59, 66], r: 8, rec: 8,
    color: 0xa64cff, face: 0, dispH: 220, hp: 4200, atk: 38, def: 16, spd: 62, xp: 1300, gold: [450, 600], reward: 'armadura_ametista', phases: [0.66, 0.33],
    lore: 'As pedras do círculo vibram em roxo. Um coração de cristal bate devagar, muito fundo.' },
  ceifador: { name: 'Ceifador Azul', title: 'O Guardião das Almas do Lago', place: 'Selo do Ceifador', arena: [12, 103], r: 8, rec: 10,
    color: 0x4aa8ff, face: -1, dispH: 205, hp: 3600, atk: 44, def: 10, spd: 118, xp: 1700, gold: [600, 800], reward: 'foice_espectral', phases: [0.5],
    lore: 'A água em volta do selo está gelada e parada. Uma foice brilha embaixo da superfície.' },
  ignarok: { name: 'Ignarok', title: 'O Coração de Brasa', place: 'Selo de Ignarok', arena: [63, 18], r: 8, rec: 12,
    color: 0xff6a1a, face: 0, dispH: 225, hp: 5000, atk: 50, def: 14, spd: 88, xp: 2400, gold: [800, 1000], reward: 'coracao_brasa', phases: [0.5, 0.2],
    lore: 'A rocha do selo está quente como brasa. Lá dentro, algo ri em labaredas.' },
  morvanna: { name: 'Morvanna', title: 'A Rainha dos Chifres', place: 'Selo de Morvanna', arena: [17, 42], r: 8, rec: 14,
    color: 0xb44cff, face: 0, dispH: 195, hp: 6000, atk: 56, def: 14, spd: 100, xp: 3200, gold: [1000, 1300], reward: 'coroa_chifres', phases: [0.6, 0.25], req: 'golem_derrotado',
    lore: 'Um selo de prata e sombra. Uma voz doce chama o seu nome de dentro das ruínas.' },
};
for (const id in RPG.BOSSES) {
  const B = RPG.BOSSES[id]; B.id = id;
  RPG.ENEMIES[id] = { name: B.name, hp: B.hp, atk: B.atk, def: B.def, spd: B.spd, xp: B.xp, gold: B.gold, ai: 'b_' + id, range: 100, sight: 2000, size: 2.3, boss: true, bossArt: true, drops: [] };
}
RPG.ENEMIES.pilar_ametista = { name: 'Pilar de Ametista', hp: 170, atk: 0, def: 4, spd: 0, xp: 15, gold: [0, 0], ai: 'pylon', range: 0, sight: 0, size: 1.3, drops: [] };

RPG.Bosses = {
  active() { return RPG.scene && RPG.scene.enemies.find((e) => e.B && !e.dead); },
  sealLabel(id) {
    const B = RPG.BOSSES[id];
    if (this.active()) return null;
    return RPG.state.bosses && RPG.state.bosses[id] ? `Desafiar de novo: ${B.name}` : `Tocar o selo: ${B.name}`;
  },
  offer(id) {
    const B = RPG.BOSSES[id], s = RPG.state; s.bosses = s.bosses || {};
    if (B.req && !s.flags[B.req]) { RPG.UI.say('O selo está frio e mudo. Uma força maior ainda o tranca... talvez o guardião das ruínas.'); return; }
    const again = s.bosses[id], warn = s.level < B.rec ? ` Seu nível é ${s.level}: isso vai ser MUITO perigoso.` : '';
    RPG.UI.runDialog([{ s: 'player', t: B.lore }, { s: 'player', t: `${B.name}, ${B.title}. Nível recomendado: ${B.rec}.${warn}${again ? ' (revanche: recompensa menor)' : ''}` },
      { c: [{ t: again ? '⚔ Desafiar de novo' : '⚔ Romper o selo', a: [['_fn', () => { setTimeout(() => this.awaken(id), 80); return []; }]] }, { t: 'Ainda não.' }] }], {}, null);
  },
  awaken(id) {
    const sc = RPG.scene, B = RPG.BOSSES[id]; if (this.active()) return;
    const x = B.arena[0] * 48 + 24, y = B.arena[1] * 48 + 24;
    const e = sc.spawnEnemy(id, x, y - 30);
    const L = RPG.state.level, m = 1 + Math.max(0, L - B.rec) * 0.08, again = RPG.state.bosses[id];
    e.maxHp = e.hp = Math.round(B.hp * m); e.levelBoost = m - 1;
    e.def = Object.assign({}, e.def, again ? { xp: Math.round(B.xp * 0.25), gold: [Math.round(B.gold[0] * 0.4), Math.round(B.gold[1] * 0.4)] } : {});
    e.bossInit();
    RPG.events.emit('banner', B.name, B.title); RPG.Audio.sfx('slam'); sc.shake(600, 0.01);
  },
  onKill(e) {
    const s = RPG.state, B = e.B, first = !s.bosses[B.id];
    s.bosses[B.id] = (s.bosses[B.id] || 0) + 1;
    e.cleanup();
    const sc = RPG.scene; for (let i = 0; i < 4; i++) sc.time.delayedCall(i * 160, () => sc.fx.ring(e.x, e.y - 40, 90 + i * 50, B.color));
    sc.fx.burst(e.x, e.y - 60, 'spark', 14);
    if (first) { RPG.Inv.add(B.reward, 1); RPG.Inv.add('elixir', 1); RPG.events.emit('toast', `Tesouro: ${RPG.ITEMS[B.reward].name}!`, 'quest'); }
    for (const id of RPG.Quests.activeList()) RPG.Quests.checkPassive(id);
    // ajudantes invocados somem junto
    for (const a of sc.enemies) if (!a.dead && a.group === 'boss_add') { a.dead = true; a.destroy(); }
    if (RPG.Settings.data.autosave) setTimeout(() => RPG.Save.save('auto'), 1200);
  },
  // ---------- texturas procedurais dos efeitos e dos selos ----------
  makeTextures(scene) {
    const T = scene.textures;
    const mk = (key, w, h, fn) => { if (T.exists(key)) return; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); T.addCanvas(key, c); };
    const rad = (g, x, y, r, stops) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); for (const [k, c] of stops) gr.addColorStop(k, c); return gr; };
    mk('b_fireball', 44, 44, (g) => { g.fillStyle = rad(g, 22, 22, 22, [[0, '#fff6c0'], [0.3, '#ffc23a'], [0.65, 'rgba(255,90,20,.85)'], [1, 'rgba(255,60,0,0)']]); g.fillRect(0, 0, 44, 44); });
    mk('b_soul', 40, 40, (g) => { g.fillStyle = rad(g, 20, 20, 20, [[0, '#ffffff'], [0.25, '#9fe0ff'], [0.6, 'rgba(60,150,255,.8)'], [1, 'rgba(30,90,255,0)']]); g.fillRect(0, 0, 40, 40); });
    mk('b_shadow', 36, 36, (g) => { g.fillStyle = rad(g, 18, 18, 18, [[0, '#ffd8ff'], [0.25, '#d070ff'], [0.6, 'rgba(110,30,190,.9)'], [1, 'rgba(40,0,80,0)']]); g.fillRect(0, 0, 36, 36); g.fillStyle = '#1a0628'; g.beginPath(); g.arc(18, 18, 4, 0, 7); g.fill(); });
    mk('b_crystal', 26, 46, (g) => { g.fillStyle = '#5a1f9a'; g.beginPath(); g.moveTo(13, 0); g.lineTo(25, 18); g.lineTo(13, 46); g.lineTo(1, 18); g.closePath(); g.fill(); g.fillStyle = '#c27bff'; g.beginPath(); g.moveTo(13, 3); g.lineTo(20, 18); g.lineTo(13, 38); g.closePath(); g.fill(); g.fillStyle = '#f2dcff'; g.fillRect(12, 8, 2, 14); });
    mk('b_root', 44, 64, (g) => { g.fillStyle = '#3a0f0c'; g.beginPath(); g.moveTo(8, 64); g.quadraticCurveTo(6, 30, 26, 2); g.quadraticCurveTo(22, 34, 36, 64); g.closePath(); g.fill(); g.fillStyle = '#8a2e24'; g.beginPath(); g.moveTo(14, 62); g.quadraticCurveTo(13, 34, 25, 8); g.quadraticCurveTo(20, 36, 28, 62); g.closePath(); g.fill(); g.fillStyle = '#d9b07a'; g.fillRect(19, 30, 3, 10); });
    mk('b_pillar', 54, 150, (g) => { const gr = g.createLinearGradient(0, 0, 54, 0); gr.addColorStop(0, 'rgba(80,0,140,0)'); gr.addColorStop(0.3, 'rgba(150,60,255,.85)'); gr.addColorStop(0.5, '#f0d8ff'); gr.addColorStop(0.7, 'rgba(150,60,255,.85)'); gr.addColorStop(1, 'rgba(80,0,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 54, 150); });
    mk('b_lava', 100, 64, (g) => { g.fillStyle = rad(g, 50, 32, 50, [[0, '#fff0a0'], [0.35, '#ff9a20'], [0.7, 'rgba(200,40,0,.85)'], [1, 'rgba(120,10,0,0)']]); g.save(); g.scale(1, 0.64); g.beginPath(); g.arc(50, 50, 50, 0, 7); g.fill(); g.restore(); });
    mk('b_bramble', 100, 64, (g) => { g.save(); g.scale(1, 0.64); g.fillStyle = 'rgba(40,8,6,.55)'; g.beginPath(); g.arc(50, 50, 48, 0, 7); g.fill(); g.restore(); g.strokeStyle = '#7a221a'; g.lineWidth = 4; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.beginPath(); g.moveTo(50, 32); g.quadraticCurveTo(50 + Math.cos(a + 0.5) * 30, 32 + Math.sin(a + 0.5) * 16, 50 + Math.cos(a) * 46, 32 + Math.sin(a) * 28); g.stroke(); } g.fillStyle = '#d9b07a'; for (let i = 0; i < 12; i++) g.fillRect(12 + (i * 37) % 76, 14 + (i * 23) % 36, 3, 3); });
    mk('b_bolt_ring', 128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); });
    // pilar de ametista (inimigo destrutivel do Colosso)
    for (let f = 0; f < 3; f++) mk('enemy_pilar_ametista_' + f, 56, 96, (g) => {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(28, 90, 22, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#3a1b5a'; g.beginPath(); g.moveTo(28, 4); g.lineTo(46, 30); g.lineTo(40, 90); g.lineTo(16, 90); g.lineTo(10, 30); g.closePath(); g.fill();
      g.fillStyle = '#8f3ee8'; g.beginPath(); g.moveTo(28, 8); g.lineTo(40, 31); g.lineTo(28, 86); g.closePath(); g.fill();
      g.fillStyle = '#e8c8ff'; g.fillRect(26, 18 + f * 4, 3, 24);
    });
    // selos: pedra antiga com runa na cor do chefe
    for (const id in RPG.BOSSES) {
      const c = '#' + RPG.BOSSES[id].color.toString(16).padStart(6, '0');
      mk('seal_' + id, 96, 84, (g) => {
        g.save(); g.translate(48, 66); g.scale(1, 0.42);
        g.fillStyle = 'rgba(20,14,30,.55)'; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.fill();
        g.strokeStyle = c; g.lineWidth = 5; g.shadowColor = c; g.shadowBlur = 12; g.beginPath(); g.arc(0, 0, 38, 0, 7); g.stroke();
        g.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); g.lineTo(Math.cos(a + 2.1) * 24, Math.sin(a + 2.1) * 24); g.stroke(); }
        g.restore();
        g.fillStyle = '#4a4552'; g.beginPath(); g.moveTo(38, 70); g.lineTo(40, 22); g.lineTo(48, 8); g.lineTo(56, 22); g.lineTo(58, 70); g.closePath(); g.fill();
        g.fillStyle = '#6c6676'; g.beginPath(); g.moveTo(48, 10); g.lineTo(55, 23); g.lineTo(56, 68); g.lineTo(48, 68); g.closePath(); g.fill();
        g.strokeStyle = c; g.lineWidth = 2.5; g.shadowColor = c; g.shadowBlur = 8; g.beginPath(); g.moveTo(48, 28); g.lineTo(48, 52); g.moveTo(42, 36); g.lineTo(54, 44); g.moveTo(54, 36); g.lineTo(42, 44); g.stroke();
      });
    }
  },
};

// ======================================================================
// Comportamento comum dos chefes (acrescentado a RPG.Enemy)
// ======================================================================
Object.assign(RPG.Enemy.prototype, {
  bossInit() {
    const B = this.B, sc = this.scene;
    this.cx = B.arena[0] * 48 + 24; this.cy = B.arena[1] * 48 + 24;
    this.q = []; this.hz = []; this.shots = []; this.warns = []; this.extra = []; this.phase = 0; this.awayT = 0; this.partT = 0;
    this.state = 'intro'; this.stateT = 0; this.pose = null; this.poseT = 0; this.walkT = 0; this.cool = 900; this.lastAtk = null;
    this.aura = sc.add.image(this.x, this.y, 'glow').setTint(B.color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.spr.setAlpha(0);
    this.light = { x: this.x, y: this.y - 80, r: 230, color: B.color, flicker: 0.08 }; sc.ambient.lights.push(this.light); // visivel a noite
    sc.fx.ring(this.x, this.y - 10, 160, B.color); sc.fx.burst(this.x, this.y - 40, 'spark', 10);
  },
  dmgTaken() {
    if (this.state === 'intro' || this.vanished) return 0;
    if (this.pylonShield && this.extraAlive('pilar_ametista')) return 0.15;
    return 1;
  },
  onStun() { this.clearQueue(); this.dash = null; this.pose = null; this.vanished = false; this.spr.setAlpha(1); this.channel = null; },
  onDamaged(d) { if (this.channel) { this.channel.taken += d; } },
  extraAlive(type) { return this.scene.enemies.some((e) => !e.dead && e.type === type && e.group === 'boss_add'); },
  clearQueue() { this.q.length = 0; for (const w of this.warns) w.destroy(); this.warns.length = 0; },
  later(ms, fn) { this.q.push({ t: ms, fn }); },
  setPose(name, ms) { this.pose = name; this.poseT = 0; this.poseMs = ms || 400; },
  cleanup() {
    if (this.cleaned) return; this.cleaned = true;
    this.clearQueue();
    for (const h of this.hz) h.img.destroy(); this.hz.length = 0;
    for (const s of this.shots) s.img.destroy(); this.shots.length = 0;
    for (const x of this.extra) x.destroy(); this.extra.length = 0;
    if (this.light) { const L = this.scene.ambient.lights, i = L.indexOf(this.light); if (i >= 0) L.splice(i, 1); }
    if (this.aura) this.aura.destroy(); if (this.tether) this.tether.destroy(); if (this.dark) this.dark.destroy(); if (this.wall) this.wall.destroy();
    if (this.scene.player) this.scene.player.slowT = 0;
    const fo = this.scene.cameras.main.followOffset; this.scene.tweens.add({ targets: fo, x: 0, y: 20, duration: 900 });
  },
  bossReset(silent) {
    if (this.dead) return;
    const sc = this.scene; this.cleanup(); this.dead = true;
    for (const a of sc.enemies) if (!a.dead && a.group === 'boss_add') { a.dead = true; a.destroy(); }
    sc.tweens.add({ targets: this.spr, alpha: 0, duration: 600, onComplete: () => this.destroy() }); this.shadow.setVisible(false);
    sc.bossActive = false; sc.inBattle = false; RPG.events.emit('boss', null); sc.updateMusic();
    if (!silent) RPG.events.emit('toast', `${this.B.name} recua para o selo e volta a dormir.`, 'warn');
  },
  pAng() { const p = this.scene.player; return Math.atan2(p.y - this.y, p.x - this.x); },
  // ---------- avisos ----------
  warnCircle(x, y, r, ms, pierce) {
    const g = this.scene.add.graphics().setDepth(y - 1500), col = pierce ? 0xc04cff : 0xff3030, o = { p: 0 };
    this.warns.push(g);
    this.scene.tweens.add({ targets: o, p: 1, duration: ms, onUpdate: () => { g.clear(); g.fillStyle(col, 0.16 + o.p * 0.22).fillEllipse(x, y, r * 2 * o.p, r * 1.4 * o.p); g.lineStyle(3, col, 0.95).strokeEllipse(x, y, r * 2, r * 1.4); },
      onComplete: () => { g.destroy(); const i = this.warns.indexOf(g); if (i >= 0) this.warns.splice(i, 1); } });
  },
  warnLine(x, y, ang, len, w, ms, pierce) {
    const g = this.scene.add.graphics().setDepth(y - 1500), col = pierce ? 0xc04cff : 0xff3030, o = { p: 0 };
    this.warns.push(g); const c = Math.cos(ang), s = Math.sin(ang), nx = -s * w / 2, ny = c * w / 2;
    const poly = (L) => [{ x: x + nx, y: y + ny }, { x: x + c * L + nx, y: y + s * L + ny }, { x: x + c * L - nx, y: y + s * L - ny }, { x: x - nx, y: y - ny }];
    this.scene.tweens.add({ targets: o, p: 1, duration: ms, onUpdate: () => { g.clear(); g.fillStyle(col, 0.22).fillPoints(poly(len * o.p), true); g.lineStyle(2, col, 0.9).strokePoints(poly(len), true); },
      onComplete: () => { g.destroy(); const i = this.warns.indexOf(g); if (i >= 0) this.warns.splice(i, 1); } });
  },
  warnCone(x, y, ang, range, arc, ms, pierce) {
    const g = this.scene.add.graphics().setDepth(y - 1500), col = pierce ? 0xc04cff : 0xff3030, o = { p: 0 };
    this.warns.push(g);
    const draw = (R) => { const pts = [{ x, y }]; for (let i = 0; i <= 12; i++) { const a = ang - arc + (i / 12) * arc * 2; pts.push({ x: x + Math.cos(a) * R, y: y + Math.sin(a) * R }); } return pts; };
    this.scene.tweens.add({ targets: o, p: 1, duration: ms, onUpdate: () => { g.clear(); g.fillStyle(col, 0.2).fillPoints(draw(range * o.p), true); g.lineStyle(2, col, 0.9).strokePoints(draw(range), true); },
      onComplete: () => { g.destroy(); const i = this.warns.indexOf(g); if (i >= 0) this.warns.splice(i, 1); } });
  },
  // ---------- acertos ----------
  hurtPlayer(mult, fx, fy, o = {}) {
    const p = this.scene.player; if (p.state === 'dead') return false;
    const hit = p.takeHit(this.atk() * mult, fx, fy, { knock: o.knock || 240, source: o.noParry ? null : this, pierce: o.pierce });
    if (o.slow && p.iframes > 0 && p.state === 'hurt') p.slowT = o.slow;
    return hit;
  },
  hitCircle(x, y, r, mult, o) { const p = this.scene.player; if (Math.hypot(p.x - x, (p.y - y) / 0.7) < r + 10) this.hurtPlayer(mult, x, y, o); },
  hitCone(x, y, ang, range, arc, mult, o) {
    const p = this.scene.player, d = Math.hypot(p.x - x, p.y - y);
    if (d < range + 12 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(p.y - y, p.x - x) - ang)) < arc) this.hurtPlayer(mult, x, y, o);
  },
  hitLine(x, y, ang, len, w, mult, o) {
    const p = this.scene.player, dx = p.x - x, dy = p.y - y, c = Math.cos(ang), s = Math.sin(ang), along = dx * c + dy * s, side = Math.abs(-dx * s + dy * c);
    if (along > -10 && along < len && side < w / 2 + 12) this.hurtPlayer(mult, x - c * 20, y - s * 20, o);
  },
  // ---------- zonas de perigo, tiros proprios ----------
  hazard(x, y, r, life, mult, tex, o = {}) {
    const img = this.scene.add.image(x, y, tex).setDepth(y - 1400).setScale(r * 2 / this.scene.textures.get(tex).getSourceImage().width).setAlpha(0);
    if (o.add) img.setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({ targets: img, alpha: o.alpha || 0.9, duration: 250 });
    this.hz.push({ x, y, r, life, t: life, mult, tick: 300, img, pierce: o.pierce !== false, slow: o.slow });
  },
  shoot(o) {
    const img = this.scene.add.image(o.x, o.y, o.tex).setScale(o.scale || 1).setBlendMode(o.add === false ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD).setDepth(o.y + 80);
    this.shots.push(Object.assign({ vx: Math.cos(o.angle) * o.speed, vy: Math.sin(o.angle) * o.speed, life: 3000, r: 18, img, t: 0, gy: o.y + 30 }, o));
  },
  bossTick(dt, sec, d, time) {
    const sc = this.scene, p = sc.player, B = this.B;
    // fila de acoes agendadas (para com o jogo pausado)
    for (let i = this.q.length - 1; i >= 0; i--) { const a = this.q[i]; a.t -= dt; if (a.t <= 0) { this.q.splice(i, 1); if (!this.dead) a.fn(); if (this.dead) return true; } }
    for (let i = this.hz.length - 1; i >= 0; i--) {
      const h = this.hz[i]; h.t -= dt; h.tick -= dt;
      if (h.t < 400) h.img.setAlpha(Math.max(0, h.t / 400) * 0.9);
      if (h.tick <= 0 && Math.hypot(p.x - h.x, (p.y - h.y) / 0.7) < h.r) { h.tick = 500; this.hurtPlayer(h.mult, h.x, h.y, { knock: 60, pierce: h.pierce, slow: h.slow, noParry: true }); }
      if (h.t <= 0) { h.img.destroy(); this.hz.splice(i, 1); }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.t += dt; s.life -= dt;
      if (s.home && s.t > (s.delay || 0)) { const want = Math.atan2(p.y - 24 - s.y, p.x - s.x), cur = Math.atan2(s.vy, s.vx), sp = Math.hypot(s.vx, s.vy); const na = cur + Phaser.Math.Clamp(Phaser.Math.Angle.Wrap(want - cur), -s.home * sec, s.home * sec); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; }
      if (!s.home || s.t > (s.delay || 0)) { s.x += s.vx * sec; s.y += s.vy * sec; }
      s.img.x = s.x; s.img.y = s.y; s.img.setDepth(s.y + 80); if (s.spin) s.img.rotation += sec * 8;
      let end = s.life <= 0;
      if (!end && Math.hypot(p.x - s.x, p.y - 24 - s.y) < s.r + 8) { this.hurtPlayer(s.mult, s.x - s.vx * 0.1, s.y - s.vy * 0.1, { knock: 160, pierce: s.pierce, noParry: true }); end = true; }
      if (end) { if (s.onEnd) s.onEnd(s); else sc.fx.spark(s.x, s.y, B.color, 0.7); s.img.destroy(); this.shots.splice(i, 1); }
    }
    // jogador saiu da arena: o chefe volta a dormir
    const away = Math.hypot(p.x - this.cx, p.y - this.cy) > (B.r + 4) * 48 || sc.area !== 'world';
    this.awayT = away ? this.awayT + dt : 0;
    if (this.awayT > 2500) { this.bossReset(); return true; }
    // fases
    const ratio = this.hp / this.maxHp;
    if (this.phase < B.phases.length && ratio <= B.phases[this.phase] && this.state !== 'intro') {
      this.phase++; this.clearQueue(); this.dash = null; this.vanished = false; this.spr.setAlpha(1);
      this.state = 'roar'; this.stateT = 0; this.unstoppable = true; this.setPose('roar', 1200);
      RPG.Audio.sfx('slam'); sc.shake(700, 0.012); sc.fx.ring(this.x, this.y - 30, 200, B.color); sc.fx.ring(this.x, this.y - 30, 280, 0xffffff);
      RPG.events.emit('toast', `${B.name} fica furioso!`, 'warn');
      if (this.onPhase) this.onPhase(this.phase);
    }
    // intro e rugido
    if (this.state === 'intro') { this.spr.setAlpha(Math.min(1, this.stateT / 1200)); this.moving = false; if (this.stateT > 1500) { this.state = 'chase'; this.stateT = 0; } return true; }
    if (this.state === 'roar') { this.moving = false; if (this.stateT > 1300) { this.state = 'chase'; this.stateT = 0; this.unstoppable = false; this.cool = 300; } return true; }
    // investida em andamento
    if (this.dash) {
      this.dash.t -= dt; this.moveBy(this.dash.vx * sec, this.dash.vy * sec); this.moving = true;
      if (this.dash.trail && Math.random() < 0.5) sc.fx.afterimage(this, B.color);
      if (!this.dash.hit && Math.hypot(p.x - this.x, p.y - this.y) < this.dash.r) { this.dash.hit = true; this.hurtPlayer(this.dash.mult, this.x, this.y, { knock: 420, pierce: this.dash.pierce }); }
      if (this.dash.t <= 0) { const f = this.dash.end; this.dash = null; if (f) f(); }
    }
    // presa a arena
    const fx = this.x - this.cx, fy = this.y - this.cy, fd = Math.hypot(fx, fy), R = B.r * 48;
    if (fd > R) { this.x = this.cx + fx / fd * R; this.y = this.cy + fy / fd * R; }
    if (this.state === 'act') { this.moving = this.moving || false; if (this.stateT > this.actMs) { this.state = 'recover'; this.stateT = 0; } return true; }
    if (this.state === 'recover') { this.moving = false; if (this.stateT > (this.recMs || 500)) { this.state = 'chase'; this.stateT = 0; } return true; }
    return false;
  },
  // inicia um ataque: trava o chefe por "ms"
  act(ms, rec) { this.state = 'act'; this.stateT = 0; this.actMs = ms; this.recMs = rec || (520 - this.phase * 110); },
  chaseStep(sec, d, keep = 70, mul = 1) {
    const p = this.scene.player;
    if (d > keep) this.walkTo(p.x, p.y, this.def.spd * mul * (1 + this.phase * 0.12), sec); else this.moving = false;
  },
  pick(list) { // [nome, peso, condicao]
    const valid = list.filter((it) => it[2] !== false); let ok = valid.filter((it) => it[0] !== this.lastAtk); if (!ok.length) ok = valid;
    let tot = ok.reduce((a, b) => a + b[1], 0), r = Math.random() * tot;
    for (const it of ok) { r -= it[1]; if (r <= 0) { this.lastAtk = it[0]; return it[0]; } }
    return ok[0][0];
  },
  particles(time) {
    const sc = this.scene, B = this.B; this.partT -= 16;
    if (this.partT > 0 || this.state === 'intro') return; this.partT = RPG.LOW ? 160 : 70;
    const h = this.spr.displayHeight, w = this.spr.displayWidth, x = this.x + RPG.util.rand(-w * 0.35, w * 0.35), y = this.y - this.z - RPG.util.rand(h * 0.05, h * 0.8);
    const id = B.id;
    const tex = id === 'galhadeiro' ? 'dust' : id === 'morvanna' && Math.random() < 0.5 ? 'dust' : id === 'ignarok' || id === 'colosso' ? 'dot' : 'glow';
    const tint = id === 'galhadeiro' ? 0x6a1e18 : id === 'morvanna' ? (tex === 'dust' ? 0x1a0b26 : 0xc070ff) : id === 'ignarok' ? (Math.random() < 0.5 ? 0xffc23a : 0xff5a10) : id === 'colosso' ? 0xd28cff : 0x6ac4ff;
    const i = sc.add.image(x, y, tex).setTint(tint).setScale(tex === 'glow' ? 0.25 : tex === 'dot' ? 0.7 : 0.5).setDepth(this.y + 5).setAlpha(0.9);
    if (tex !== 'dust') i.setBlendMode(Phaser.BlendModes.ADD);
    const rise = id === 'galhadeiro' ? -RPG.util.rand(10, 30) : RPG.util.rand(30, 70);
    sc.tweens.add({ targets: i, y: y - rise, x: x + RPG.util.rand(-14, 14), alpha: 0, scale: i.scale * 1.4, duration: RPG.util.rand(700, 1200), onComplete: () => i.destroy() });
  },
  renderBoss(time) {
    const B = this.B, s = this.spr, p = this.scene.player, k = this.baseScale;
    this.poseT += 16;
    let sx = 1, sy = 1, rot = 0, oy = 0;
    const br = Math.sin(time * 0.0032); sy += br * 0.018; sx -= br * 0.01;
    const face = Math.sign(p.x - this.x) || 1; this.leanDir = face;
    if (this.pose === 'wind') { const t = Math.min(1, this.poseT / this.poseMs); sy -= 0.07 * t; sx += 0.05 * t; rot = -face * 0.09 * t; }
    else if (this.pose === 'strike') { const t = Math.max(0, 1 - this.poseT / 260); sy += 0.07 * t; sx -= 0.03 * t; rot = face * 0.13 * t; if (this.poseT > 300) this.pose = null; }
    else if (this.pose === 'roar') { const t = Math.sin(Math.min(1, this.poseT / 1200) * Math.PI); sy += 0.08 * t; sx += 0.06 * t; rot = Math.sin(time * 0.06) * 0.03 * t; }
    else if (this.pose === 'cast') { sy += 0.03 + Math.sin(time * 0.02) * 0.015; }
    if (this.moving) oy = Math.abs(Math.sin(time * 0.011)) * 4;
    if (B.id === 'ceifador') this.z = 16 + Math.sin(time * 0.003) * 7;
    // quadros: o Galhadeiro tem 24 quadros de caminhada (GIF enviado)
    if (RPG.BOSS_ART[B.id].frames > 1) {
      if (this.moving || this.dash) { this.walkT += 16 * (this.dash ? 2.2 : 1); s.setFrame(Math.floor(this.walkT / 120) % 24); oy = 0; }
      else if (this.pose === 'wind' || this.pose === 'roar') s.setFrame(6);
      else if (this.pose === 'strike') s.setFrame(8);
      else s.setFrame(Math.floor(time / 600) % 2 ? 0 : 1);
    }
    if (B.face) s.setFlipX(face !== B.face);
    s.setScale(k * sx, k * sy).setRotation(rot);
    s.x = this.x; s.y = this.y - this.z - oy; s.setDepth(this.y);
    if (!this.vanished && this.state !== 'intro') s.setAlpha(1);
    this.shadow.x = this.x; this.shadow.y = this.y + 1; this.shadow.setDepth(this.y - 2000).setScale(0.6 * this.def.size * 1.3, 0.6 * this.def.size * 0.9);
    if (this.light) { this.light.x = this.x; this.light.y = this.y - s.displayHeight * 0.45; }
    this.aura.x = this.x; this.aura.y = this.y - s.displayHeight * 0.45 - this.z; this.aura.setDepth(this.y - 1);
    const warn = this.pose === 'wind' || this.pose === 'cast' || this.pose === 'roar';
    this.aura.setScale(s.displayWidth / 64 * 1.1, s.displayHeight / 64 * 0.9).setAlpha(this.vanished ? 0 : (warn ? 0.45 : 0.16) + Math.sin(time * 0.004) * 0.06);
    if (this.flashT > 0) { if (this.tintWarn) s.setTint(0xff7070); else s.setTintFill(0xffffff); }
    else if (this.stunT > 0) s.setTint(0x9999ff);
    else if (this.channel) s.setTint(0x9cff9c);
    else s.clearTint();
    // camera: enquadra o jogador e o chefe juntos (o chefe e alto e fica acima do jogador)
    const fo = this.scene.cameras.main.followOffset, mx = (p.x - this.x) * 0.5, my = (p.y - (this.y - s.displayHeight * 0.45)) * 0.5;
    fo.x += (Phaser.Math.Clamp(mx, -220, 220) - fo.x) * 0.06; fo.y += (Phaser.Math.Clamp(my, -170, 170) + 20 - fo.y) * 0.06;
    if (this.tetherDraw) this.tetherDraw(time);
    this.particles(time);
    this.moving = false;
  },
  pylon() { this.moving = false; },

  // ====================================================================
  // GALHADEIRO — garras, raizes que prendem, salto, cura pelas raizes
  // ====================================================================
  b_galhadeiro(dt, sec, d, see, time) {
    if (this.bossTick(dt, sec, d, time)) return;
    const p = this.scene.player, sc = this.scene;
    this.chaseStep(sec, d, 80);
    this.healCool = (this.healCool || 18000) - dt;
    if (this.cool > 0) return;
    const a = this.pick([['claws', 4, d < 150], ['roots', 3], ['grab', 2, d > 140], ['leap', 3, this.phase >= 1], ['heal', 2, this.phase >= 1 && this.healCool <= 0 && this.hp < this.maxHp * 0.45]]);
    this.cool = (1400 - this.phase * 350) * RPG.util.rand(0.8, 1.2);
    if (a === 'claws') {
      const n = this.phase ? 4 : 3; this.act(n * 520 + 200);
      for (let i = 0; i < n; i++) this.later(i * 520, () => {
        const ang = this.pAng(); this.aim = ang; this.setPose('wind', 360); this.warnCone(this.x, this.y - 6, ang, 125, 1.05, 360);
        this.later(360, () => { this.setPose('strike'); this.moveBy(Math.cos(ang) * 26, Math.sin(ang) * 26); sc.fx.slash(this.x + Math.cos(ang) * 50, this.y - 60, ang, 1.5, 0xd04a3a, i % 2); RPG.Audio.sfx('swing'); this.hitCone(this.x, this.y, ang, 125, 1.05, 1.0); });
      });
    } else if (a === 'roots') {
      const n = 3 + this.phase * 2; this.act(n * 420 + 700); this.setPose('cast', n * 420 + 600);
      for (let i = 0; i < n; i++) this.later(i * 420, () => {
        const x = p.x, y = p.y; this.warnCircle(x, y, 70, 750);
        this.later(750, () => { this.rootBurst(x, y); this.hitCircle(x, y, 70, 1.25, { slow: 1400 }); });
      });
    } else if (a === 'grab') {
      const ang = this.pAng(); this.act(1300); this.setPose('wind', 650); this.warnLine(this.x, this.y, ang, 460, 50, 650);
      this.later(650, () => {
        this.setPose('strike'); RPG.Audio.sfx('slam');
        for (let i = 1; i <= 8; i++) this.later(i * 40, () => this.rootBurst(this.x + Math.cos(ang) * i * 56, this.y + Math.sin(ang) * i * 56, true));
        const pl = this.scene.player, dx = pl.x - this.x, dy = pl.y - this.y, al = dx * Math.cos(ang) + dy * Math.sin(ang), side = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
        if (al > 0 && al < 460 && side < 37 && pl.iframes <= 0 && this.hurtPlayer(0.9, this.x, this.y, { slow: 2000 })) {
          pl.knock = [-Math.cos(ang) * 520, -Math.sin(ang) * 520]; RPG.events.emit('toast', 'As raízes puxam você!', 'warn');
        }
      });
    } else if (a === 'leap') {
      const tx = p.x, ty = p.y; this.act(1500, 700); this.setPose('wind', 500); this.warnCircle(tx, ty, 115, 1000, true);
      this.later(450, () => { this.vanished = true; sc.tweens.add({ targets: this, z: 260, duration: 300, ease: 'Quad.easeOut' }); this.spr.setAlpha(0.5); });
      this.later(800, () => { this.x = tx; this.y = ty; });
      this.later(1000, () => {
        this.z = 0; this.vanished = false; this.spr.setAlpha(1); this.setPose('strike'); RPG.Audio.sfx('slam'); sc.shake(350, 0.014); sc.fx.dust(tx, ty, 12); sc.fx.ring(tx, ty - 10, 115, 0xc0503a);
        this.hitCircle(tx, ty, 115, 1.6, { pierce: true, knock: 380 });
        for (let i = 0; i < 4; i++) { const aa = i * Math.PI / 2 + 0.6; this.rootBurst(tx + Math.cos(aa) * 120, ty + Math.sin(aa) * 84); this.hazard(tx + Math.cos(aa) * 120, ty + Math.sin(aa) * 84, 44, 5000, 0.3, 'b_bramble', { slow: 1200 }); }
      });
    } else if (a === 'heal') {
      this.healCool = 25000; this.act(3200, 300); this.setPose('cast', 3200);
      this.channel = { taken: 0 }; RPG.events.emit('toast', 'O Galhadeiro suga a força das raízes! Ataque para interromper!', 'warn');
      for (let i = 1; i <= 6; i++) this.later(i * 500, () => {
        if (!this.channel) return;
        if (this.channel.taken >= this.maxHp * 0.05) { this.channel = null; this.clearQueue(); this.stunT = 0; this.unstoppable = false; this.stun(5000); RPG.events.emit('toast', 'Você interrompeu! Ele está atordoado!', 'buff'); return; }
        const h = Math.round(this.maxHp * 0.02); this.hp = Math.min(this.maxHp, this.hp + h); sc.fx.number(this.x, this.y - 200, '+' + h, '#7dff9c');
        this.rootBurst(this.x + RPG.util.rand(-90, 90), this.y + RPG.util.rand(-50, 50), true);
        if (i === 6) this.channel = null;
      });
    }
  },
  rootBurst(x, y, small) {
    const sc = this.scene, n = small ? 1 : 3;
    for (let k = 0; k < n; k++) {
      const i = sc.add.image(x + RPG.util.rand(-22, 22), y + RPG.util.rand(-6, 10), 'b_root').setOrigin(0.5, 1).setScale(small ? 0.8 : RPG.util.rand(0.9, 1.3), 0.1).setDepth(y + 20).setFlipX(Math.random() < 0.5);
      sc.tweens.add({ targets: i, scaleY: small ? 0.8 : 1.2, duration: 120, ease: 'Back.easeOut', yoyo: true, hold: 500, onComplete: () => i.destroy() });
    }
    sc.fx.dust(x, y, 3);
  },

  // ====================================================================
  // COLOSSO DE AMETISTA — pisao, linhas de cristal, punho, investida, pilares-escudo
  // ====================================================================
  b_colosso(dt, sec, d, see, time) {
    if (this.bossTick(dt, sec, d, time)) return;
    const p = this.scene.player, sc = this.scene;
    this.chaseStep(sec, d, 100);
    if (this.cool > 0) return;
    const a = this.pick([['slam', 4, d < 190], ['spikes', 3], ['fist', 3, d > 160], ['charge', 3, this.phase >= 1 && d > 150]]);
    this.cool = (1700 - this.phase * 380) * RPG.util.rand(0.85, 1.2);
    if (a === 'slam') {
      const ms = 1050 - this.phase * 150; this.act(ms + 500, 700); this.setPose('wind', ms); this.warnCircle(this.x, this.y, 175, ms, true);
      const x = this.x, y = this.y;
      this.later(ms, () => {
        this.setPose('strike'); RPG.Audio.sfx('slam'); sc.shake(450, 0.016); sc.fx.ring(x, y - 10, 175, 0xa64cff); sc.fx.dust(x, y, 14);
        this.hitCircle(x, y, 175, 1.7, { pierce: true, knock: 460 });
        for (let i = 0; i < 8; i++) { const aa = i / 8 * Math.PI * 2; this.crystalAt(x + Math.cos(aa) * 150, y + Math.sin(aa) * 105); }
      });
    } else if (a === 'spikes') {
      const base = this.pAng(), lines = this.phase >= 2 ? 5 : 3; this.act(1700); this.setPose('wind', 800);
      for (let l = 0; l < lines; l++) {
        const ang = base + (l - (lines - 1) / 2) * 0.38; this.warnLine(this.x, this.y, ang, 520, 46, 800);
        for (let i = 1; i <= 9; i++) this.later(800 + i * 55, () => { const x = this.x + Math.cos(ang) * i * 58, y = this.y + Math.sin(ang) * i * 58; this.crystalAt(x, y); if (i === 1) { this.setPose('strike'); RPG.Audio.sfx('mine'); } });
        this.later(850, () => this.hitLine(this.x, this.y, ang, 520, 46, 1.15));
      }
    } else if (a === 'fist') {
      this.act(1100); this.setPose('wind', 600);
      this.later(600, () => {
        this.setPose('strike'); RPG.Audio.sfx('swing');
        const n = this.phase ? 2 : 1;
        for (let j = 0; j < n; j++) this.shoot({ x: this.x, y: this.y - 120, angle: this.pAng() + (j - (n - 1) / 2) * 0.4, speed: 330, tex: 'b_crystal', scale: 1.8, mult: 1.2, r: 26, life: 1600, spin: true, add: false,
          onEnd: (s) => { RPG.Audio.sfx('hit'); sc.fx.ring(s.x, s.y, 60, 0xa64cff); for (let i = 0; i < 8; i++) this.shoot({ x: s.x, y: s.y, angle: i / 8 * Math.PI * 2, speed: 240, tex: 'b_crystal', scale: 0.8, mult: 0.55, r: 12, life: 900, add: false, onEnd: () => {} }); } });
      });
    } else if (a === 'charge') {
      const ang = this.pAng(); this.act(1500, 900); this.setPose('wind', 700); this.warnLine(this.x, this.y, ang, 560, 90, 700, true);
      this.later(700, () => { this.setPose('strike'); RPG.Audio.sfx('slam'); this.dash = { vx: Math.cos(ang) * 880, vy: Math.sin(ang) * 880, t: 620, r: 70, mult: 1.5, pierce: true, trail: true, end: () => { sc.shake(250, 0.01); sc.fx.dust(this.x, this.y, 10); } }; });
    }
  },
  crystalAt(x, y) {
    const sc = this.scene, i = sc.add.image(x, y, 'b_crystal').setOrigin(0.5, 1).setScale(1.3, 0.1).setDepth(y + 10).setRotation(RPG.util.rand(-0.25, 0.25));
    sc.tweens.add({ targets: i, scaleY: 1.5, duration: 110, ease: 'Back.easeOut', yoyo: true, hold: 600, onComplete: () => i.destroy() });
  },
  // nas fases 1 e 2, tres pilares de ametista protegem o Colosso (dano -85% ate quebrar)
  onPhase(ph) {
    const B = this.B, sc = this.scene;
    if (B.id === 'colosso') {
      this.pylonShield = true;
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + ph; sc.spawnEnemy('pilar_ametista', this.cx + Math.cos(a) * 270, this.cy + Math.sin(a) * 200, { group: 'boss_add' }); }
      RPG.events.emit('banner', 'Pilares de Ametista', 'Quebre os pilares para ferir o Colosso');
      if (!this.tether) this.tether = sc.add.graphics();
      this.tetherDraw = (time) => {
        const g = this.tether; g.clear(); g.setDepth(this.y + 2);
        const ps = sc.enemies.filter((e) => !e.dead && e.type === 'pilar_ametista');
        if (!ps.length) { this.pylonShield = false; return; }
        for (const e of ps) { g.lineStyle(3 + Math.sin(time * 0.02) * 1.5, 0xc27bff, 0.75).lineBetween(e.x, e.y - 60, this.x, this.y - 110); }
        g.lineStyle(4, 0xc27bff, 0.5).strokeEllipse(this.x, this.y - 100, 190, 230);
      };
    } else if (B.id === 'morvanna') {
      if (ph === 1) this.summonAdds();
      if (ph === 2) {
        RPG.events.emit('banner', 'Eclipse', 'A arena se fecha. Fique perto de Morvanna!');
        this.dark = sc.add.rectangle(0, 0, 4000, 4000, 0x14061f, 0.38).setOrigin(0).setScrollFactor(0).setDepth(90000);
        this.wall = sc.add.graphics().setDepth(this.cy - 1500); this.wallR = 0;
        sc.tweens.add({ targets: this, wallR: 1, duration: 2000 });
      }
    } else if (B.id === 'ignarok' && ph === 2) RPG.events.emit('banner', 'Fúria Vulcânica', 'Ignarok queima mais rápido');
  },

  // ====================================================================
  // CEIFADOR AZUL — foice larga, teleporte pelas costas, almas teleguiadas, maos do lago, ecos na fase 2
  // ====================================================================
  b_ceifador(dt, sec, d, see, time) {
    if (this.bossTick(dt, sec, d, time)) return;
    const p = this.scene.player, sc = this.scene;
    if (this.baseBoost === undefined) this.baseBoost = this.levelBoost || 0;
    this.levelBoost = this.baseBoost + (sc.ambient.isNight() ? 0.15 : 0);
    this.chaseStep(sec, d, 95);
    if (this.cool > 0) return;
    const a = this.pick([['sweep', 4, d < 170], ['blink', 3], ['orbs', 3], ['hands', 3, d > 120]]);
    this.cool = (1300 - this.phase * 300) * RPG.util.rand(0.8, 1.2);
    const sweep = (x, y, ang, delay, main) => {
      this.warnCone(x, y, ang, 140, 1.25, delay);
      this.later(delay, () => { if (main) this.setPose('strike'); sc.fx.slash(x + Math.cos(ang) * 60, y - 50, ang, 2, 0x6ac4ff); RPG.Audio.sfx('swing'); this.hitCone(x, y, ang, 140, 1.25, 1.3); });
    };
    if (a === 'sweep') {
      const ang = this.pAng(); this.act(1100); this.setPose('wind', 520); sweep(this.x, this.y, ang, 520, true);
      if (this.phase >= 1) for (const off of [2.1, -2.1]) { // ecos: copias fantasmas atacam de outros lados
        const ex = p.x + Math.cos(ang + Math.PI + off) * 120, ey = p.y + Math.sin(ang + Math.PI + off) * 90;
        const img = sc.add.image(ex, ey, 'boss_ceifador', 0).setOrigin(0.5, 0.97).setScale(this.baseScale * 0.85).setTintFill(0x6ac4ff).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(ey).setFlipX(p.x > ex === (this.B.face < 0));
        this.extra.push(img); sc.tweens.add({ targets: img, alpha: 0.55, duration: 250, yoyo: true, hold: 500, onComplete: () => { img.destroy(); const k = this.extra.indexOf(img); if (k >= 0) this.extra.splice(k, 1); } });
        sweep(ex, ey, Math.atan2(p.y - ey, p.x - ex), 650, false);
      }
    } else if (a === 'blink') {
      this.act(1500); this.vanished = true; RPG.Audio.sfx('magic');
      sc.tweens.add({ targets: this.spr, alpha: 0, duration: 300 }); sc.fx.puff(this.x, this.y - 40, 0x6ac4ff);
      this.later(500, () => {
        const pl = this.scene.player, back = pl.aim + Math.PI;
        let nx = pl.x + Math.cos(back) * 95, ny = pl.y + Math.sin(back) * 70;
        const dd = Math.hypot(nx - this.cx, ny - this.cy); if (dd > this.B.r * 48) { nx = pl.x - Math.cos(back) * 95; ny = pl.y - Math.sin(back) * 70; }
        this.x = nx; this.y = ny; this.warnCircle(pl.x, pl.y, 95, 520);
        this.vanished = false; this.spr.setAlpha(0.2); sc.tweens.add({ targets: this.spr, alpha: 1, duration: 250 }); sc.fx.puff(nx, ny - 40, 0x6ac4ff); this.setPose('wind', 520);
        const tx = pl.x, ty = pl.y;
        this.later(520, () => { this.setPose('strike'); sc.fx.slash(tx, ty - 30, Math.atan2(ty - this.y, tx - this.x), 2.2, 0x9fe0ff); RPG.Audio.sfx('swing'); this.hitCircle(tx, ty, 95, 1.45); });
      });
    } else if (a === 'orbs') {
      const n = this.phase ? 6 : 4; this.act(900); this.setPose('cast', 800); RPG.Audio.sfx('magic');
      for (let i = 0; i < n; i++) { const aa = i / n * Math.PI * 2; this.later(i * 90, () => this.shoot({ x: this.x + Math.cos(aa) * 60, y: this.y - 110 + Math.sin(aa) * 40, angle: aa, speed: 175, tex: 'b_soul', scale: 1.1, mult: 0.7, r: 16, life: 5200, home: 2.0, delay: 650 })); }
    } else if (a === 'hands') {
      const ang = this.pAng(), n = 7 + this.phase * 2; this.act(n * 130 + 800); this.setPose('cast', n * 130 + 600);
      for (let i = 0; i < n; i++) this.later(i * 130, () => {
        const x = this.x + Math.cos(ang) * (70 + i * 64), y = this.y + Math.sin(ang) * (50 + i * 46);
        this.warnCircle(x, y, 58, 620, true);
        this.later(620, () => { const g = sc.add.image(x, y, 'glow').setTint(0x4aa8ff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.6, 3).setOrigin(0.5, 0.9).setDepth(y + 20); sc.tweens.add({ targets: g, alpha: 0, scaleY: 4, duration: 450, onComplete: () => g.destroy() }); this.hitCircle(x, y, 58, 1.1, { pierce: true }); });
      });
    }
  },

  // ====================================================================
  // IGNAROK — garras de brasa, sopro de fogo, chuva de meteoros, poças de lava, anel de fogo, aura de calor
  // ====================================================================
  b_ignarok(dt, sec, d, see, time) {
    if (this.bossTick(dt, sec, d, time)) return;
    const p = this.scene.player, sc = this.scene;
    // aura de calor (fase 1+): perto dele, queima aos poucos
    if (this.phase >= 1) { this.heatT = (this.heatT || 0) - dt; if (this.heatT <= 0 && d < 95) { this.heatT = 800; this.hurtPlayer(0.22, this.x, this.y, { knock: 120, pierce: true, noParry: true }); } }
    this.chaseStep(sec, d, 90);
    if (this.cool > 0) return;
    const a = this.pick([['claw', 4, d < 160], ['breath', 3, d < 330], ['meteors', 3], ['slam', 2], ['nova', 3, this.phase >= 1]]);
    this.cool = (1500 - this.phase * 330) * RPG.util.rand(0.8, 1.2);
    if (a === 'claw') {
      this.act(1350);
      for (let i = 0; i < 2; i++) this.later(i * 600, () => {
        const ang = this.pAng(); this.setPose('wind', 420); this.warnCone(this.x, this.y, ang, 135, 1.0, 420);
        this.later(420, () => { this.setPose('strike'); sc.fx.slash(this.x + Math.cos(ang) * 55, this.y - 70, ang, 1.7, 0xff7a2a, i % 2); RPG.Audio.sfx('swing'); this.hitCone(this.x, this.y, ang, 135, 1.0, 1.2); if (i === 1) this.hazard(this.x + Math.cos(ang) * 90, this.y + Math.sin(ang) * 60, 46, 4000, 0.3, 'b_lava'); });
      });
    } else if (a === 'breath') {
      let ang = this.pAng(); this.act(2400, 600); this.setPose('wind', 650); this.warnCone(this.x, this.y - 10, ang, 300, 0.5, 650);
      for (let i = 0; i < 12; i++) this.later(650 + i * 140, () => {
        const want = this.pAng(); ang += Phaser.Math.Clamp(Phaser.Math.Angle.Wrap(want - ang), -0.09, 0.09); this.setPose('cast', 300);
        if (i % 3 === 0) RPG.Audio.sfx('special');
        for (let j = -1; j <= 1; j++) this.shoot({ x: this.x + Math.cos(ang) * 40, y: this.y - 120, angle: ang + j * 0.16 + RPG.util.rand(-0.05, 0.05), speed: 380, tex: 'b_fireball', scale: 1.1, mult: 0.42, r: 18, life: 750 });
      });
    } else if (a === 'meteors') {
      const n = [6, 9, 12][this.phase]; this.act(1000, 400); this.setPose('cast', 900); RPG.Audio.sfx('magic');
      for (let i = 0; i < n; i++) this.later(i * 140, () => {
        const pl = this.scene.player, x = i === 0 ? pl.x : pl.x + RPG.util.rand(-230, 230), y = i === 0 ? pl.y : pl.y + RPG.util.rand(-160, 160);
        this.warnCircle(x, y, 62, 1150, true);
        const m = sc.add.image(x + 160, y - 520, 'b_fireball').setScale(1.8).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 200);
        sc.tweens.add({ targets: m, x, y: y - 10, duration: 1150, ease: 'Quad.easeIn', onComplete: () => m.destroy() });
        this.later(1150, () => { sc.fx.ring(x, y - 6, 62, 0xff7a2a); sc.fx.dust(x, y, 4); RPG.Audio.sfx('hit'); this.hitCircle(x, y, 62, 1.3, { pierce: true }); this.hazard(x, y, 44, 3500, 0.3, 'b_lava'); });
      });
    } else if (a === 'slam') {
      const x = this.x, y = this.y; this.act(1600, 700); this.setPose('wind', 900); this.warnCircle(x, y, 150, 900);
      this.later(900, () => { this.setPose('strike'); RPG.Audio.sfx('slam'); sc.shake(400, 0.014); sc.fx.ring(x, y - 10, 150, 0xff5a10); this.hitCircle(x, y, 150, 1.5, { knock: 420 });
        for (let i = 0; i < 6; i++) { const aa = i / 6 * Math.PI * 2 + 0.3; this.hazard(x + Math.cos(aa) * 175, y + Math.sin(aa) * 125, 50, 6000, 0.35, 'b_lava'); } });
    } else if (a === 'nova') {
      this.act(2300, 800); this.setPose('roar', 1400); RPG.events.emit('toast', 'Anel de fogo! Esquive na hora certa (L)!', 'warn');
      const x = this.x, y = this.y;
      this.later(750, () => {
        RPG.Audio.sfx('special'); const ring = sc.add.image(x, y - 10, 'b_bolt_ring').setTint(0xff6a1a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.1).setDepth(y + 200);
        const o = { r: 20 }, hitDone = { v: false };
        sc.tweens.add({ targets: o, r: 470, duration: 1400, ease: 'Sine.easeOut', onUpdate: () => {
          ring.setScale(o.r * 2 / 128, o.r * 2 / 128 * 0.7).setAlpha(1 - o.r / 520);
          const pl = sc.player, dd = Math.hypot(pl.x - x, (pl.y - y) / 0.7);
          if (!hitDone.v && !this.dead && Math.abs(dd - o.r) < 30) { hitDone.v = true; this.hurtPlayer(1.4, x, y, { pierce: true, knock: 300, noParry: true }); }
        }, onComplete: () => ring.destroy() });
        this.extra.push(ring);
      });
    }
  },

  // ====================================================================
  // MORVANNA — leque de sombras, espiral, cauda, pilares de trevas, teleporte, invocacao, eclipse
  // ====================================================================
  b_morvanna(dt, sec, d, see, time) {
    if (this.bossTick(dt, sec, d, time)) return;
    const p = this.scene.player, sc = this.scene;
    if (this.wall) { // eclipse: fora do circulo de 5 tiles queima
      const R = (this.B.r - (this.B.r - 5) * this.wallR) * 48; this.wall.clear().lineStyle(6, 0xb44cff, 0.8).strokeEllipse(this.cx, this.cy, R * 2, R * 1.5).fillStyle(0xb44cff, 0.06).fillEllipse(this.cx, this.cy, R * 2, R * 1.5);
      this.wallT = (this.wallT || 0) - dt; if (this.wallT <= 0 && Math.hypot(p.x - this.cx, (p.y - this.cy) / 0.75) > R) { this.wallT = 600; this.hurtPlayer(0.35, this.cx, this.cy, { knock: 200, pierce: true, noParry: true }); }
      RPG.state.energy = Math.max(0, RPG.state.energy - 2 * sec);
    }
    this.chaseStep(sec, d, 160, 0.8);
    if (this.cool > 0) return;
    const a = this.pick([['bolts', 4], ['spiral', 3, this.phase >= 1], ['tail', 3, d < 140], ['pillars', 3], ['teleport', 2, d < 220], ['summon', 1, this.phase >= 1 && !this.extraAlive('esqueleto')]]);
    this.cool = (1300 - this.phase * 280) * RPG.util.rand(0.8, 1.2);
    const fan = (n, spread, speed) => { const base = this.pAng(); for (let i = 0; i < n; i++) this.shoot({ x: this.x, y: this.y - 120, angle: base + (i - (n - 1) / 2) * spread, speed, tex: 'b_shadow', scale: 1.2, mult: 0.65, r: 15, life: 2600 }); RPG.Audio.sfx('magic'); };
    if (a === 'bolts') {
      this.act(1400); this.setPose('cast', 1300);
      this.later(350, () => fan(this.phase ? 7 : 5, 0.22, 300)); this.later(900, () => fan(this.phase ? 6 : 4, 0.26, 330));
    } else if (a === 'spiral') {
      this.act(2900, 600); this.setPose('cast', 2800); let rot = Math.random() * 6;
      for (let i = 0; i < 22; i++) this.later(200 + i * 120, () => { rot += 0.32; for (let k = 0; k < 3; k++) this.shoot({ x: this.x, y: this.y - 110, angle: rot + k * Math.PI * 2 / 3, speed: 205, tex: 'b_shadow', scale: 1, mult: 0.5, r: 13, life: 3200 }); if (i % 4 === 0) RPG.Audio.sfx('magic'); });
    } else if (a === 'tail') {
      this.act(1000); this.setPose('wind', 480); this.warnCircle(this.x, this.y, 135, 480);
      this.later(480, () => { this.setPose('strike'); sc.fx.ring(this.x, this.y - 20, 135, 0x2a1040); sc.fx.slash(this.x, this.y - 30, 0, 2.4, 0xb44cff); RPG.Audio.sfx('swing'); this.hitCircle(this.x, this.y, 135, 1.4, { knock: 380 }); });
    } else if (a === 'pillars') {
      const n = 4 + this.phase; this.act(n * 380 + 900); this.setPose('cast', n * 380 + 700);
      for (let i = 0; i < n; i++) this.later(i * 380, () => {
        const x = sc.player.x, y = sc.player.y; this.warnCircle(x, y, 60, 760, true);
        this.later(760, () => { const c = sc.add.image(x, y + 6, 'b_pillar').setOrigin(0.5, 1).setBlendMode(Phaser.BlendModes.ADD).setScale(1.1, 0.2).setDepth(y + 30); sc.tweens.add({ targets: c, scaleY: 1.2, duration: 120, yoyo: true, hold: 300, onComplete: () => c.destroy() }); RPG.Audio.sfx('hit'); this.hitCircle(x, y, 60, 1.3, { pierce: true }); });
      });
    } else if (a === 'teleport') {
      this.act(900, 200); this.vanished = true; sc.fx.puff(this.x, this.y - 50, 0xb44cff); this.spr.setAlpha(0); RPG.Audio.sfx('magic');
      this.later(450, () => {
        let best = null; for (let k = 0; k < 8; k++) { const aa = Math.random() * 6.28, r = RPG.util.rand(150, this.B.r * 48 - 40), x = this.cx + Math.cos(aa) * r, y = this.cy + Math.sin(aa) * r * 0.8; const dd = Math.hypot(x - sc.player.x, y - sc.player.y); if (!best || dd > best[2]) best = [x, y, dd]; }
        this.x = best[0]; this.y = best[1]; this.vanished = false; this.spr.setAlpha(1); sc.fx.puff(this.x, this.y - 50, 0xb44cff); this.cool = 200;
      });
    } else if (a === 'summon') this.summonAdds();
  },
  summonAdds() {
    const sc = this.scene; this.act(900); this.setPose('cast', 900); RPG.Audio.sfx('magic');
    RPG.events.emit('toast', 'Morvanna ergue os mortos das ruínas!', 'warn');
    for (let i = 0; i < 2; i++) { const a = this.pAng() + (i ? 1.2 : -1.2); this.later(500, () => { const e = sc.spawnEnemy('esqueleto', this.x + Math.cos(a) * 110, this.y + Math.sin(a) * 80, { group: 'boss_add' }); e.state = 'chase'; e.levelBoost = Math.max(e.levelBoost || 0, 0.5); sc.fx.puff(e.x, e.y - 20, 0xb44cff); }); }
  },
});
