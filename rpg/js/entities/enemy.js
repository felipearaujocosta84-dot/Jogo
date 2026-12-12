// Inimigos com IA por tipo: saltador, cuspidor, investida, corpo a corpo, arqueiro, carga, voador, chefe golem.
RPG.Enemy = class Enemy {
  constructor(scene, type, x, y, opts = {}) {
    const D = RPG.ENEMIES[type];
    this.scene = scene; this.type = type; this.def = D; this.x = x; this.y = y; this.z = 0;
    this.homeX = x; this.homeY = y; this.maxHp = D.hp; this.hp = D.hp;
    this.state = 'idle'; this.stateT = 0; this.cool = RPG.util.rand(500, 1500);
    this.vx = 0; this.vy = 0; this.radius = 12 * D.size; this.boss = !!D.boss; this.frameT = 0; this.frame = 0;
    this.stunT = 0; this.hitBy = {}; this.group = opts.group; this.qid = opts.qid; this.spawner = opts.spawner;
    this.duel = opts.duel; // personagem principal como duelista
    this.duelSheet = !!(this.duel && !RPG.CHARACTERS[this.duel]); // NPC com folha propria (ex.: Lucas)
    this.duelFx = this.duel ? (RPG.CHARACTERS[this.duel] ? RPG.CHARACTERS[this.duel].fx : 0xcfe0ff) : 0xffffff;
    if (this.duelSheet) {
      this.spr = scene.add.sprite(x, y, 'npcs_' + this.duel, '0_0').setOrigin(0.5, RPG.NPC_SHEET.feet / RPG.NPC_SHEET.fh).setScale(RPG.NPC_SHEET.scale);
      this.maxHp = this.hp = 380 + RPG.state.level * 30; this.radius = 11;
    } else if (this.duel) {
      this.spr = scene.add.sprite(x, y, 'char_' + this.duel, RPG.animFrames('idle', 'right', this.duel)[0]); const L = RPG.SPRITE_LAYOUT; this.spr.setOrigin(0.5, (L.cellH - 3) / L.cellH).setScale(0.5);
      this.maxHp = this.hp = 380 + RPG.state.level * 30; this.radius = 11;
    } else if (D.bossArt) {
      const B = RPG.BOSSES[type]; this.B = B;
      this.spr = scene.add.sprite(x, y, 'boss_' + type, 0).setOrigin(0.5, B.oy || 0.97);
      this.baseScale = B.dispH / RPG.BOSS_ART[type].h; this.spr.setScale(this.baseScale);
    } else {
      this.spr = scene.add.image(x, y, type === 'boneco' ? 'dummy' : `enemy_${type}_0`).setOrigin(0.5, 0.94);
      const s = type === 'golem' ? 1 : type === 'lobo_alfa' ? 0.75 : 0.62; this.spr.setScale(s); this.baseScale = s;
    }
    this.shadow = scene.add.image(x, y, 'shadow').setScale(0.6 * D.size, 0.6 * D.size).setAlpha(0.8);
    if (!this.boss && type !== 'boneco') this.hpbar = scene.add.graphics();
    if (type === 'boneco' && !this.duel) { this.spr.setScale(1); this.spr.setOrigin(0.5, 1); }
    this.dead = false;
  }
  get dist() { const p = this.scene.player; return Math.hypot(p.x - this.x, p.y - this.y); }
  stun(ms) { if (this.unstoppable) return; if (this.B) this.onStun(); if (this.boss) ms *= 0.4; this.stunT = ms; this.state = 'stunned'; this.stateT = 0; }
  update(dt, time) {
    if (this.dead) return;
    const p = this.scene.player, D = this.def, sec = dt / 1000;
    this.stateT += dt; this.cool -= dt; this.frameT += dt;
    if (this.flashT > 0) this.flashT -= dt;
    const d = this.dist;
    const canSee = p.state !== 'dead' && p.invisT <= 0 && !this.scene.uiBlocking();
    if (this.stunT > 0) { this.stunT -= dt; if (Math.random() < 0.03) this.scene.fx.float(this.x, this.y - 50, 'zzz'); if (this.stunT <= 0) this.state = 'chase'; this.knockStep(sec); this.render(time); return; }
    this.knockStep(sec);
    const ai = this.duel ? 'duelist' : D.ai;
    if (ai !== 'dummy') {
      // perde interesse se o jogador foge muito longe de casa
      const fromHome = Math.hypot(this.x - this.homeX, this.y - this.homeY);
      if (this.state !== 'return' && fromHome > 16 * 48 && !this.boss && !this.group) { this.state = 'return'; }
      if (this.state === 'return') { this.walkTo(this.homeX, this.homeY, D.spd * 1.2, sec); this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.2 * sec); if (fromHome < 30) this.state = 'idle'; this.render(time); return; }
      if ((this.state === 'idle' || this.state === 'wander') && canSee && d < D.sight) { this.state = 'chase'; if (this.type.startsWith('lobo') && Math.random() < 0.4) RPG.Audio.sfx('howl'); this.scene.alertMusic(this); }
    }
    this[ai](dt, sec, d, canSee, time);
    this.render(time);
  }
  knockStep(sec) {
    if (Math.abs(this.vx) > 1 || Math.abs(this.vy) > 1) { this.moveBy(this.vx * sec, this.vy * sec); this.vx *= 0.86; this.vy *= 0.86; }
  }
  moveBy(dx, dy) {
    const w = RPG.world, T = RPG.TILE, r = this.radius;
    const b = (px, py) => { const tx = Math.floor(px / T), ty = Math.floor(py / T); return tx < 0 || ty < 0 || tx >= w.MW || ty >= w.MH || w.block[ty * w.MW + tx] === 1; };
    const hit = (px, py) => b(px - r, py - 3) || b(px + r, py - 3) || b(px - r, py + 3) || b(px + r, py + 3);
    let blocked = false;
    if (dx) { if (!hit(this.x + dx, this.y) || this.flying) this.x += dx; else blocked = true; }
    if (dy) { if (!hit(this.x, this.y + dy) || this.flying) this.y += dy; else blocked = true; }
    return !blocked;
  }
  walkTo(tx, ty, sp, sec) {
    const a = Math.atan2(ty - this.y, tx - this.x); this.face = Math.cos(a);
    const ok = this.moveBy(Math.cos(a) * sp * sec, Math.sin(a) * sp * sec);
    if (!ok) this.moveBy(Math.cos(a + 1.2) * sp * sec, Math.sin(a + 1.2) * sp * sec); // contorna obstaculos simples
    this.moving = true;
  }
  wander(sec) {
    if (!this.wt || this.stateT > this.wt) { this.wt = RPG.util.rand(1200, 3000); this.stateT = 0; const a = Math.random() * 6.28; this.wdx = Math.cos(a); this.wdy = Math.sin(a); this.wstop = Math.random() < 0.4; }
    if (this.wstop) { this.moving = false; return; }
    if (Math.hypot(this.x - this.homeX, this.y - this.homeY) > 4 * 48) { this.wdx = Math.sign(this.homeX - this.x) * 0.7; this.wdy = Math.sign(this.homeY - this.y) * 0.7; }
    this.face = this.wdx; this.moving = this.moveBy(this.wdx * this.def.spd * 0.4 * sec, this.wdy * this.def.spd * 0.4 * sec);
  }
  telegraph() { this.flashT = 120; this.tintWarn = true; }
  strike(range, arc, mult = 1, knock = 220) {
    const p = this.scene.player; const a = Math.atan2(p.y - this.y, p.x - this.x);
    const diff = Math.abs(Phaser.Math.Angle.Wrap(a - this.aim));
    if (Math.hypot(p.x - this.x, p.y - this.y) < range + 12 && diff < arc) p.takeHit(this.atk() * mult, this.x, this.y, { knock, source: this });
  }
  atk() { return this.duel ? 13 + RPG.state.level * 2.2 : this.def.atk * (1 + (this.levelBoost || 0)); }
  // ---------------- IAs ----------------
  dummy() { this.moving = false; }
  hopper(dt, sec, d, see) {
    if (this.state === 'chase' || this.state === 'hop') {
      if (this.state === 'chase' && this.cool <= 0 && see) { this.state = 'hop'; this.stateT = 0; const p = this.scene.player; this.aim = Math.atan2(p.y - this.y, p.x - this.x); this.face = Math.cos(this.aim); }
      if (this.state === 'hop') {
        const t = this.stateT / 520; this.z = Math.sin(Math.min(1, t) * Math.PI) * 26;
        this.moveBy(Math.cos(this.aim) * this.def.spd * 2.2 * sec, Math.sin(this.aim) * this.def.spd * 2.2 * sec);
        if (t >= 1) { this.z = 0; this.state = 'chase'; this.cool = RPG.util.rand(500, 1100); if (d < 40) this.strike(40, Math.PI); this.scene.fx.dust(this.x, this.y, 2); }
      }
      if (d > this.def.sight * 1.6) this.state = 'idle';
    } else this.wander(sec);
  }
  spitter(dt, sec, d, see) {
    if (this.state === 'chase') {
      const p = this.scene.player;
      if (d < 120) this.walkTo(this.x - (p.x - this.x), this.y - (p.y - this.y), this.def.spd, sec);
      else if (d > 220) this.walkTo(p.x, p.y, this.def.spd, sec); else this.moving = false;
      if (this.cool <= 0 && see && d < 300) { this.cool = 2200; this.telegraph(); this.scene.time.delayedCall(350, () => { if (this.dead) return; const a = Math.atan2(p.y - this.y, p.x - this.x); this.scene.fx.projectile({ owner: 'enemy', tex: 'glob', x: this.x, y: this.y - 20, angle: a, speed: 260, life: 1500, dmg: this.atk(), src: this }); }); }
      if (d > this.def.sight * 1.6) this.state = 'idle';
    } else this.wander(sec);
  }
  lunger(dt, sec, d, see) {
    const p = this.scene.player;
    switch (this.state) {
      case 'chase':
        this.walkTo(p.x, p.y, this.def.spd, sec);
        if (d < (this.boss ? 150 : 120) && this.cool <= 0 && see) { this.state = 'windup'; this.stateT = 0; this.aim = Math.atan2(p.y - this.y, p.x - this.x); this.telegraph(); }
        if (d > this.def.sight * 1.8) this.state = 'idle';
        break;
      case 'windup': this.moving = false; if (this.stateT > (this.boss ? 420 : 340)) { this.state = 'lunge'; this.stateT = 0; this.hitDone = false; RPG.Audio.sfx('swing'); } break;
      case 'lunge':
        this.moveBy(Math.cos(this.aim) * this.def.spd * 3.6 * sec, Math.sin(this.aim) * this.def.spd * 3.6 * sec);
        if (!this.hitDone && d < this.def.range) { this.hitDone = true; this.strike(this.def.range + 10, Math.PI, 1, 260); }
        if (this.stateT > 320) { this.state = 'recover'; this.stateT = 0; this.cool = RPG.util.rand(700, 1300) * (this.boss ? 0.7 : 1); }
        break;
      case 'recover': this.moving = false; if (this.stateT > 450) this.state = 'chase'; break;
      default: this.wander(sec);
    }
  }
  melee(dt, sec, d, see) {
    const p = this.scene.player;
    switch (this.state) {
      case 'chase':
        if (d > this.def.range * 0.8) this.walkTo(p.x, p.y, this.def.spd, sec); else this.moving = false;
        if (d < this.def.range + 14 && this.cool <= 0 && see) { this.state = 'windup'; this.stateT = 0; this.aim = Math.atan2(p.y - this.y, p.x - this.x); this.telegraph(); }
        if (d > this.def.sight * 1.8) this.state = 'idle';
        break;
      case 'windup': this.moving = false; if (this.stateT > 420) { this.state = 'attack'; this.stateT = 0; this.scene.fx.slash(this.x + Math.cos(this.aim) * 20, this.y - 24, this.aim, 0.7, 0xff6b6b); RPG.Audio.sfx('swing'); this.strike(this.def.range + 8, 1.2); } break;
      case 'attack': if (this.stateT > 250) { this.state = 'recover'; this.stateT = 0; this.cool = RPG.util.rand(800, 1500); } break;
      case 'recover': this.moving = false; if (this.stateT > 400) this.state = 'chase'; break;
      default: this.wander(sec);
    }
  }
  duelist(dt, sec, d, see) {
    // duelista usa as animacoes do personagem principal
    const p = this.scene.player;
    switch (this.state) {
      case 'idle': case 'wander': this.state = 'chase'; break;
      case 'chase':
        if (d > 56) this.walkTo(p.x, p.y, 125, sec); else { this.moving = false; if (Math.random() < 0.02) { const a = Math.atan2(p.y - this.y, p.x - this.x) + Math.PI / 2; this.vx = Math.cos(a) * 260; this.vy = Math.sin(a) * 260; } }
        if (d < 80 && this.cool <= 0) { this.state = 'windup'; this.stateT = 0; this.aim = Math.atan2(p.y - this.y, p.x - this.x); this.telegraph(); this.combo = 0; }
        if (this.cool <= -2500 && d < 300) { this.state = 'dash'; this.stateT = 0; this.aim = Math.atan2(p.y - this.y, p.x - this.x); this.telegraph(); this.hitDone = false; }
        break;
      case 'windup': this.moving = false; if (this.stateT > 360) { this.state = 'attack'; this.stateT = 0; this.combo++; this.scene.fx.slash(this.x + Math.cos(this.aim) * 20, this.y - 24, this.aim, 0.9, this.duelFx); RPG.Audio.sfx('swing'); this.strike(70, 1.2, 1, 200); } break;
      case 'attack': if (this.stateT > 230) { if (this.combo < 3 && d < 90) { this.state = 'windup'; this.stateT = 200; this.aim = Math.atan2(p.y - this.y, p.x - this.x); } else { this.state = 'recover'; this.stateT = 0; this.cool = RPG.util.rand(700, 1300); } } break;
      case 'dash': if (this.stateT < 300) { if (this.stateT < 100) break; this.moveBy(Math.cos(this.aim) * 900 * sec, Math.sin(this.aim) * 900 * sec); this.scene.fx.afterimage(this, this.duelFx); if (!this.hitDone && d < 50) { this.hitDone = true; p.takeHit(this.atk() * 1.6, this.x, this.y, { knock: 300, source: this }); } } else { this.state = 'recover'; this.stateT = 0; this.cool = 1200; } break;
      case 'recover': this.moving = false; if (this.stateT > 500) this.state = 'chase'; break;
    }
  }
  archer(dt, sec, d, see) {
    const p = this.scene.player;
    switch (this.state) {
      case 'chase':
        if (d < 150) this.walkTo(this.x - (p.x - this.x), this.y - (p.y - this.y), this.def.spd, sec); else if (d > 260) this.walkTo(p.x, p.y, this.def.spd, sec); else this.moving = false;
        if (this.cool <= 0 && see && d < 330) { this.state = 'windup'; this.stateT = 0; this.telegraph(); }
        if (d > this.def.sight * 1.8) this.state = 'idle';
        break;
      case 'windup': this.moving = false; this.aim = Math.atan2(p.y - this.y, p.x - this.x); if (this.stateT > 550) { this.state = 'chase'; this.cool = RPG.util.rand(1600, 2400); RPG.Audio.sfx('arrow'); this.scene.fx.projectile({ owner: 'enemy', tex: 'arrow', x: this.x, y: this.y - 30, angle: this.aim, speed: 430, life: 1100, dmg: this.atk(), src: this, rotate: true }); } break;
      default: this.wander(sec);
    }
  }
  charger(dt, sec, d, see) {
    const p = this.scene.player;
    switch (this.state) {
      case 'chase':
        this.walkTo(p.x, p.y, this.def.spd * 0.8, sec);
        if (d < 240 && this.cool <= 0 && see) { this.state = 'windup'; this.stateT = 0; this.aim = Math.atan2(p.y - this.y, p.x - this.x); this.telegraph(); }
        if (d > this.def.sight * 1.8) this.state = 'idle';
        break;
      case 'windup': this.moving = false; if (Math.random() < 0.3) this.scene.fx.dust(this.x, this.y, 1); if (this.stateT > 620) { this.state = 'charge'; this.stateT = 0; this.hitDone = false; } break;
      case 'charge': {
        const ok = this.moveBy(Math.cos(this.aim) * this.def.spd * 4.2 * sec, Math.sin(this.aim) * this.def.spd * 4.2 * sec); this.moving = true;
        if (Math.random() < 0.4) this.scene.fx.dust(this.x, this.y, 1);
        if (!this.hitDone && d < 44) { this.hitDone = true; p.takeHit(this.atk() * 1.2, this.x, this.y, { knock: 380, source: this }); }
        if (!ok) { this.stun(900); this.scene.shake(80, 0.004); RPG.Audio.sfx('hit'); }
        else if (this.stateT > 750) { this.state = 'recover'; this.stateT = 0; this.cool = 1500; }
        break;
      }
      case 'recover': this.moving = false; if (this.stateT > 600) this.state = 'chase'; break;
      default: this.wander(sec);
    }
  }
  flyer(dt, sec, d, see, time) {
    this.flying = false; this.z = 18 + Math.sin(time * 0.01 + this.homeX) * 6;
    const p = this.scene.player;
    if (this.state === 'chase') {
      const a = Math.atan2(p.y - this.y, p.x - this.x) + Math.sin(time * 0.004 + this.homeY) * 1.2;
      this.moveBy(Math.cos(a) * this.def.spd * sec, Math.sin(a) * this.def.spd * sec); this.face = Math.cos(a); this.moving = true;
      if (d < 36 && this.cool <= 0) { this.cool = 1100; p.takeHit(this.atk(), this.x, this.y, { knock: 140, source: this }); }
      if (d > this.def.sight * 1.8) this.state = 'idle';
    } else this.wander(sec);
  }
  golem(dt, sec, d, see, time) {
    const p = this.scene.player, ratio = this.hp / this.maxHp, enr = ratio < 0.35 ? 1.4 : 1;
    switch (this.state) {
      case 'idle': case 'wander': case 'chase':
        this.state = 'chase';
        if (d > 90) this.walkTo(p.x, p.y, this.def.spd * enr, sec); else this.moving = false;
        if (this.cool <= 0) {
          const r = Math.random();
          if (d < 140 || r < 0.45) { this.state = 'slamWind'; this.stateT = 0; this.slamX = this.x; this.slamY = this.y; this.scene.fx.warnCircle(this.x, this.y, 130, 850 / enr); }
          else if (r < 0.85) { this.state = 'throw'; this.stateT = 0; this.telegraph(); }
          else if (ratio < 0.6 && !this.summoned) { this.summoned = true; this.state = 'summon'; this.stateT = 0; }
          else { this.state = 'slamWind'; this.stateT = 0; this.slamX = this.x; this.slamY = this.y; this.scene.fx.warnCircle(this.x, this.y, 130, 850); }
        }
        break;
      case 'slamWind': this.moving = false; this.z = Math.min(30, this.stateT / 20); if (this.stateT > 850 / enr) { this.z = 0; this.state = 'recover'; this.stateT = 0; this.cool = 1400 / enr; RPG.Audio.sfx('slam'); this.scene.shake(300, 0.012); this.scene.fx.ring(this.slamX, this.slamY - 10, 130, 0x9be86b); this.scene.fx.dust(this.slamX, this.slamY, 10); if (Math.hypot(p.x - this.slamX, p.y - this.slamY) < 140) p.takeHit(this.atk() * 1.3, this.slamX, this.slamY, { knock: 420, source: this }); } break;
      case 'throw': this.moving = false; if (this.stateT > 500) { this.state = 'recover'; this.stateT = 0; this.cool = 1300 / enr; const n = enr > 1 ? 5 : 3; for (let i = 0; i < n; i++) { const a = Math.atan2(p.y - this.y, p.x - this.x) + (i - (n - 1) / 2) * 0.28; this.scene.fx.projectile({ owner: 'enemy', tex: 'rockball', x: this.x, y: this.y - 80, angle: a, speed: 300, life: 1800, dmg: this.atk() * 0.8, src: this, spin: true }); } } break;
      case 'summon': this.moving = false; if (this.stateT > 700) { this.state = 'recover'; this.stateT = 0; this.cool = 1000; for (let i = 0; i < 4; i++) this.scene.spawnEnemy('slime', this.x + Math.cos(i * 1.57) * 90, this.y + Math.sin(i * 1.57) * 60, { group: 'golem_add' }); RPG.events.emit('toast', 'O Golem chamou ajuda!', 'warn'); } break;
      case 'recover': this.moving = false; if (this.stateT > 600) this.state = 'chase'; break;
    }
  }
  render(time) {
    if (this.def.bossArt) return this.renderBoss(time);
    const D = this.def; let frame = 0;
    if (this.duelSheet) {
      // a folha do NPC nao tem quadros de ataque: postura de "interagir" na preparacao/golpe, andar ao se mover
      const S = this.state, mv = this.moving || S === 'dash';
      const name = S === 'windup' || S === 'attack' ? 'interact' : mv ? 'walk' : 'idle';
      const facing = this.face !== undefined && this.face < 0 ? 'left' : 'right';
      if (name !== this.duelAnim) { this.duelAnim = name; this.frameT = 0; }
      const A = RPG.npcAnim(this.duel, name, facing);
      this.spr.setFrame(A.row + '_' + A.frames[Math.floor(this.frameT / (1000 / A.fps)) % A.frames.length]);
      this.spr.setFlipX(A.flip);
    } else if (this.duel) {
      const A = this.state === 'windup' ? 'attack3' : this.state === 'attack' ? (this.combo % 2 ? 'attack1' : 'attack2') : this.state === 'dash' ? 'dodge' : this.moving ? 'run' : 'idle';
      if (A !== this.duelAnim) { this.duelAnim = A; this.frameT = 0; }
      const AD = RPG.animDef(A, this.duel), fr = RPG.animFrames(A, 'right', this.duel), rate = AD.rate, k = Math.floor(this.frameT / (1000 / rate));
      // preparacao segura nos 2 primeiros quadros (aviso do golpe)
      const idx = A === 'attack3' ? Math.min(k, 1) : AD.loop ? k % fr.length : Math.min(k, fr.length - 1);
      this.spr.setFrame(fr[idx]);
      if (this.face !== undefined) this.spr.setFlipX(this.face < 0);
    } else if (this.type !== 'boneco') {
      if (D.ai === 'hopper' || D.ai === 'spitter') frame = this.state === 'hop' ? (this.z > 10 ? 2 : 1) : Math.floor(this.frameT / 300) % 2 ? 1 : 0;
      else if (D.ai === 'flyer') frame = Math.floor(this.frameT / 90) % 3;
      else if (this.moving || this.state === 'lunge' || this.state === 'charge') frame = 1 + Math.floor(this.frameT / 120) % 2;
      this.spr.setTexture(`enemy_${this.type}_${frame}`);
      if (this.face !== undefined && ['lobo', 'lobo_alfa', 'javali'].includes(this.type)) this.spr.setFlipX(this.face > 0);
      else if (this.face !== undefined) this.spr.setFlipX(this.face < 0);
      if (D.ai === 'golem') this.spr.setScale(this.baseScale * (1 + Math.sin(time * 0.004) * 0.015));
    }
    this.moving = false;
    this.spr.x = this.x; this.spr.y = this.y - this.z;
    this.spr.setDepth(this.y); this.shadow.setDepth(this.y - 2000);
    this.shadow.x = this.x; this.shadow.y = this.y + 1;
    if (this.flashT > 0) { if (this.tintWarn) this.spr.setTint(0xff7070); else this.spr.setTintFill(0xffffff); }
    else { this.tintWarn = false; if (this.stunT > 0) this.spr.setTint(0x9999ff); else this.spr.clearTint(); }
    if (this.hpbar) {
      this.hpbar.clear();
      if (this.hp < this.maxHp) {
        const w = 40, top = this.y - this.spr.displayHeight - 8 - this.z;
        this.hpbar.fillStyle(0x1d1424, 0.85).fillRoundedRect(this.x - w / 2 - 2, top - 2, w + 4, 8, 3);
        this.hpbar.fillStyle(0xff4d6d, 1).fillRoundedRect(this.x - w / 2, top, w * Math.max(0, this.hp / this.maxHp), 4, 2);
        this.hpbar.setDepth(this.y + 5000);
      }
    }
  }
  setVisible(v) { this.spr.setVisible(v); this.shadow.setVisible(v); if (this.hpbar) this.hpbar.setVisible(v); }
  destroy() { if (this.B) this.cleanup(); this.dead = true; this.spr.destroy(); this.shadow.destroy(); if (this.hpbar) this.hpbar.destroy(); }
};
