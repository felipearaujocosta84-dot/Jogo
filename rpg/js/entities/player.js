// Jogador: movimento, corrida, combo de ataques, especial do personagem, esquiva, bloqueio/parry, habilidades.
RPG.Player = class Player extends RPG.Actor {
  constructor(scene, x, y, charId) {
    super(scene, x, y, { kind: 'char', tex: 'char_' + charId, scale: 0.5, radius: 11 });
    this.charId = charId; this.ch = RPG.CHARACTERS[charId];
    this.state = 'normal'; this.stateT = 0; this.aim = Math.PI / 2;
    this.combo = 0; this.comboQueued = false; this.hitDone = false;
    this.iframes = 0; this.defendT = 0; this.cds = {}; this.buffDef = 0; this.invisT = 0;
    this.lastStandUsed = false; this.stepT = 0; this.playAnim('idle');
    this.dodgeVec = [0, 0];
  }
  get stats() { return this._stats || (this._stats = RPG.Prog.stats()); }
  refreshStats() { this._stats = RPG.Prog.stats(); }
  update(dt, time) {
    const s = RPG.state, I = RPG.Input, st = this.stats, sec = dt / 1000;
    this.stateT += dt; if (this.iframes > 0) this.iframes -= dt; if (this.buffDef > 0) this.buffDef -= dt; if (this.invisT > 0) this.invisT -= dt; if (this.slowT > 0) this.slowT -= dt;
    for (const k in this.cds) if (this.cds[k] > 0) this.cds[k] -= dt;
    if (this.state !== 'dead') {
      s.energy = Math.min(st.maxEnergy, s.energy + st.regen * sec * (this.state === 'defend' ? 0.3 : 1));
      if (this.ch.passiveKey === 'regen' && s.hp > 0) s.hp = Math.min(st.maxHp, s.hp + 1.2 * sec);
    }
    this.moving = false; this.running = false; this.lean *= 0.85;
    const blocked = this.scene.uiBlocking();
    if (blocked) { I.clear(); }
    switch (this.state) {
      case 'normal': case 'defend': this.updateNormal(dt, time, blocked); break;
      case 'attack': this.updateAttack(dt); break;
      case 'special': this.updateSpecial(dt); break;
      case 'dodge': this.updateDodge(dt); break;
      case 'hurt': if (this.stateT > 260) this.toNormal(); else this.move(this.knock[0] * sec, this.knock[1] * sec); break;
      case 'interact': if (this.stateT > (this.interactDur || 300)) { this.interactDur = 0; this.toNormal(); } break;
      case 'dead': break;
    }
    this.spr.setAlpha(this.invisT > 0 ? 0.35 : (this.iframes > 0 && this.state !== 'dodge' && Math.floor(time / 60) % 2 ? 0.55 : 1));
    this.updateAnim(dt, this.running ? 1.2 : 1);
    this.sync(time);
  }
  toNormal() { this.state = 'normal'; this.stateT = 0; this.combo = 0; this.idleT = 0; this.playAnim('idle'); }
  aimDir() { return [Math.cos(this.aim), Math.sin(this.aim)]; }
  // acao curta que trava o movimento (beber pocao, comemorar, levantar). only: so se o personagem tiver a animacao
  playAction(name, dur, only) {
    if (only && !RPG.animDef(name, this.charId)) return;
    if (!['normal', 'defend', 'interact'].includes(this.state)) return;
    this.state = 'interact'; this.stateT = 0; this.interactDur = dur; this.playAnim(name, true);
  }
  updateNormal(dt, time, blocked) {
    const I = RPG.Input, st = this.stats, sec = dt / 1000;
    let mx = I.mx, my = I.my;
    const defending = I.defend && !blocked;
    if (defending && this.state !== 'defend') { this.state = 'defend'; this.defendT = 0; this.playAnim('defend'); }
    if (!defending && this.state === 'defend') { this.state = 'normal'; }
    if (this.state === 'defend') this.defendT += dt;
    if (mx || my) {
      this.aim = Math.atan2(my, mx);
      const run = I.run && this.state !== 'defend';
      const sp = st.spd * 1.25 * (run ? 1.6 : 1) * (this.state === 'defend' ? 0.4 : 1) * (this.scene.inWater(this.x, this.y) ? 0.6 : 1) * (this.slowT > 0 ? 0.45 : 1);
      this.moving = this.move(mx * sp * sec, my * sp * sec);
      this.running = run;
      const dir = Math.abs(mx) > Math.abs(my) * 0.8 ? (mx < 0 ? 'left' : 'right') : (my < 0 ? 'up' : 'down');
      this.setFacing(dir);
      this.lean = 0; this.idleT = 0;
      if (this.state !== 'defend') this.playAnim(run ? 'run' : 'walk');
      this.stepT += dt; if (this.stepT > (run ? 230 : 330)) { this.stepT = 0; RPG.Audio.sfx('step'); if (run) this.scene.fx.dust(this.x, this.y); }
    } else if (this.state !== 'defend') {
      // parada por muito tempo: quem tem quadros de expressao (Lumi) brinca com elas
      this.idleT = (this.idleT || 0) + dt;
      if (this.idleT > 8000 && RPG.animDef('expr', this.charId)) {
        if (this.anim !== 'expr') this.playAnim('expr'); else if (this.animDone) { this.idleT = 0; this.playAnim('idle'); }
      } else this.playAnim('idle');
    }
    if (blocked) return;
    if (I.take('attack')) return this.startAttack();
    if (I.take('special')) return this.startSpecial();
    if (I.take('dodge')) return this.startDodge();
    if (I.take('interact')) { this.scene.tryInteract(); return; }
    if (I.take('potion')) { const p = RPG.Inv.bestPotion(); if (p) RPG.Inv.use(p); else { RPG.events.emit('toast', 'Sem poções!', 'warn'); RPG.Audio.sfx('error'); } }
    if (I.take('skill1')) this.useSkill(0);
    if (I.take('skill2')) this.useSkill(1);
  }
  // ---------- Ataque basico com combo ----------
  startAttack() {
    const max = RPG.Prog.skillEffects().combo4 ? 4 : 3;
    const now = this.scene.time.now;
    const chain = this.state === 'attack' || (this.lastAttackEnd && now - this.lastAttackEnd < 320);
    this.combo = chain && this.combo < max ? this.combo + 1 : 1;
    this.state = 'attack'; this.stateT = 0; this.hitDone = false; this.comboQueued = false;
    this.autoAim();
    this.playAnim(['attack1', 'attack1', 'attack2', 'attack3', 'attack2'][this.combo] || 'attack1', true);
    RPG.Audio.sfx(this.combo >= 3 ? 'swing2' : 'swing');
  }
  autoAim() {
    // mira assistida (importante no celular): vira para o inimigo mais proximo na frente
    const e = this.scene.nearestEnemy(this.x, this.y, 150);
    if (e) { const a = Math.atan2(e.y - 10 - this.y, e.x - this.x); const diff = Math.abs(Phaser.Math.Angle.Wrap(a - this.aim)); if (diff < 1.6 || (!RPG.Input.mx && !RPG.Input.my)) this.aim = a; }
    const d = RPG.util.angleDir(this.aim); this.setFacing(d === 'up' ? 'up' : d === 'down' ? 'down' : d);
  }
  updateAttack(dt) {
    const dur = this.combo === 4 ? 380 : this.combo === 3 ? 360 : 280;
    const st = this.stats, [ax, ay] = this.aimDir();
    if (this.stateT < 120) this.move(ax * (this.combo === 4 ? 520 : 140) * dt / 1000, ay * (this.combo === 4 ? 520 : 140) * dt / 1000);
    if (!this.hitDone && this.stateT > 70) {
      this.hitDone = true;
      const big = this.combo >= 3;
      let mult = [0, 1, 1.05, 1.5, 1.8][this.combo];
      if (this.ch.passiveKey === 'combo25' && this.combo === 3) mult *= 1.25;
      if (this.ch.passiveKey === 'atk15') mult *= 1.15;
      const range = big ? 78 : 64, arc = big ? 1.5 : 1.1;
      this.scene.fx.slash(this.x + ax * 22, this.y - 26 + ay * 16, this.aim, big ? 1.15 : 0.9, this.ch.fx, this.combo % 2 === 0);
      this.scene.hitEnemies({ x: this.x, y: this.y - 20, angle: this.aim, range, arc, dmg: st.atk * mult, knock: big ? 260 : 120, crit: st.crit });
    }
    if (RPG.Input.take('attack') && this.stateT > dur * 0.35) this.comboQueued = true;
    if (RPG.Input.take('dodge')) { this.comboQueued = false; return this.startDodge(); }
    if (this.stateT >= dur) {
      if (this.comboQueued) { this.comboQueued = false; this.startAttack(); }
      else { this.state = 'normal'; this.stateT = 0; this.lastAttackEnd = this.scene.time.now; this.playAnim('idle'); }
    }
  }
  // ---------- Esquiva ----------
  startDodge() {
    const cost = this.ch.passiveKey === 'dodgecheap' ? 9 : 15;
    if (RPG.state.energy < cost) { RPG.events.emit('toast', 'Energia insuficiente', 'warn'); return; }
    RPG.state.energy -= cost;
    const I = RPG.Input; let dx = I.mx, dy = I.my;
    if (!dx && !dy) { [dx, dy] = this.aimDir(); dx = -dx; dy = -dy; }
    const l = Math.hypot(dx, dy) || 1; this.dodgeVec = [dx / l, dy / l];
    this.state = 'dodge'; this.stateT = 0; this.iframes = 320; this.playAnim('dodge', true);
    RPG.Audio.sfx('dodge'); this.scene.fx.dust(this.x, this.y, 5);
    this.scene.dodgedRecently = 400;
  }
  updateDodge(dt) {
    const sp = 520 * (1 - this.stateT / 260) + 120;
    this.move(this.dodgeVec[0] * sp * dt / 1000, this.dodgeVec[1] * sp * dt / 1000);
    this.z = Math.sin(Math.min(1, this.stateT / 240) * Math.PI) * 10;
    if (this.stateT % 50 < 17) this.scene.fx.afterimage(this);
    if (this.stateT > 250) { this.z = 0; this.toNormal(); }
  }
  // ---------- Especial do personagem ----------
  startSpecial() {
    const st = this.stats, s = RPG.state;
    if (s.energy < st.specialCost) { RPG.events.emit('toast', 'Energia insuficiente para o especial', 'warn'); RPG.Audio.sfx('error'); return; }
    if ((this.cds.special || 0) > 0) return;
    s.energy -= st.specialCost; this.cds.special = 900;
    this.autoAim();
    this.state = 'special'; this.stateT = 0; this.specialFired = false; this.specialTicks = 0; this.boomAt = null;
    this.playAnim('special', true); RPG.Audio.sfx('special');
    this.scene.fx.aura(this, this.ch.fx);
    if (this.ch.special.id === 'iaido') this.iframes = 500;
  }
  updateSpecial(dt) {
    const sc = this.scene, st = this.stats, id = this.ch.special.id, [ax, ay] = this.aimDir();
    const plus = RPG.Prog.skillEffects().specialPlus > 0;
    const D = st.atk * st.specialDmg;
    const t = this.stateT;
    if (id === 'cyclone') {
      const ticks = plus ? 6 : 4;
      this.lean = Math.sin(t * 0.05) * 0.3; this.setFacing(Math.floor(t / 70) % 2 ? 'left' : 'right');
      const I = RPG.Input; this.move(I.mx * 90 * dt / 1000, I.my * 90 * dt / 1000);
      if (t > this.specialTicks * 150 && this.specialTicks < ticks) { this.specialTicks++; sc.fx.ring(this.x, this.y - 20, 90, this.ch.fx); sc.fx.slash(this.x, this.y - 24, t * 0.02, 1.2, this.ch.fx); RPG.Audio.sfx('swing2'); sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 92, arc: Math.PI, dmg: D * 0.9, knock: 120, crit: st.crit }); }
      if (t > ticks * 150 + 120) this.toNormal();
      return;
    }
    if (id === 'iaido') {
      if (t < 200) {
        const sp = 1300; const before = [this.x, this.y]; this.move(ax * sp * dt / 1000, ay * sp * dt / 1000);
        sc.fx.afterimage(this, 0x8ad0ff);
        sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 60, arc: Math.PI, dmg: D * 2.6, knock: 60, crit: st.crit + 0.2, once: 'iaido' + this.cds.special });
        if (plus && Math.random() < 0.5) sc.fx.trail(before[0], before[1], D * 0.4);
      } else if (!this.specialFired) { this.specialFired = true; sc.fx.slash(this.x, this.y - 24, this.aim, 1.6, 0x8ad0ff); sc.shake(120, 0.006); sc.clearOnce('iaido'); }
      if (t > 420) this.toNormal();
      return;
    }
    if (id === 'shadowclaw') {
      if (!this.specialFired) {
        this.specialFired = true;
        const e = sc.nearestEnemy(this.x, this.y, 320);
        if (e) { const a = Math.atan2(e.y - this.y, e.x - this.x); this.x = e.x + Math.cos(a) * 30; this.y = e.y + Math.sin(a) * 14; this.aim = a + Math.PI; sc.fx.puff(this.x, this.y - 20, 0x6a4a9a); }
        if (plus) this.invisT = 2000;
      }
      if (t > this.specialTicks * 110 + 60 && this.specialTicks < 3) { this.specialTicks++; sc.fx.slash(this.x + Math.cos(this.aim) * 20, this.y - 26, this.aim + (this.specialTicks - 2) * 0.6, 1, 0xb89cff, this.specialTicks % 2); RPG.Audio.sfx('swing'); sc.hitEnemies({ x: this.x, y: this.y - 20, angle: this.aim, range: 80, arc: 1.4, dmg: D * 1.0, knock: 60, crit: st.crit + 0.15 }); }
      if (t > 480) this.toNormal();
      return;
    }
    if (id === 'lunarwave') {
      // Lumi: ergue a varinha (quadros 1-3 da folha) e solta a lua crescente no ultimo quadro
      if (!this.specialFired && t > 250 && t < 270) sc.fx.ring(this.x, this.y - 30, 46, 0xa9c4ff);
      if (!this.specialFired && t > 360) {
        this.specialFired = true;
        const moon = (a, sc2, dmg) => sc.fx.projectile({ owner: 'player', tex: 'lumi_moon', x: this.x + Math.cos(a) * 26, y: this.y - 30, angle: a, speed: 520, life: 850, dmg, pierce: true, scale: sc2 });
        moon(this.aim, 0.5, D * 2.1);
        if (plus) { moon(this.aim - 0.42, 0.34, D * 0.9); moon(this.aim + 0.42, 0.34, D * 0.9); }
        sc.fx.burst(this.x, this.y - 40, 'spark', 6); RPG.Audio.sfx('magic');
      }
      if (t > 620) this.toNormal();
      return;
    }
    if (id === 'explosion') {
      // Brasa: concentra (~0,9s) com o alvo marcado no chao, detona e fica exausta
      const R = plus ? 190 : 150;
      if (!this.boomAt) {
        this.boomAt = [this.x + ax * 180, this.y + ay * 180];
        const g = sc.add.graphics().setDepth(this.boomAt[1] - 1500), o = { p: 0 }, [bx, by] = this.boomAt;
        sc.tweens.add({ targets: o, p: 1, duration: 900, onUpdate: () => { g.clear(); g.fillStyle(0xff7a2a, 0.12 + o.p * 0.22).fillEllipse(bx, by, R * 2 * o.p, R * 1.4 * o.p); g.lineStyle(3, 0xffb040, 0.6 + o.p * 0.4).strokeEllipse(bx, by, R * 2, R * 1.4); }, onComplete: () => g.destroy() });
      }
      if (t < 900 && t > this.specialTicks * 180) { this.specialTicks++; sc.fx.ring(this.x, this.y - 30, 30 + this.specialTicks * 6, 0xff7a3a); }
      if (!this.specialFired && t >= 900) {
        this.specialFired = true; const [bx, by] = this.boomAt;
        sc.fx.explosion(bx, by, R); sc.fx.ring(bx, by, R * 1.15, 0xff6a20);
        sc.hitEnemies({ x: bx, y: by - 20, angle: 0, range: R, arc: Math.PI, dmg: D * 5, knock: 380, crit: st.crit });
        sc.shake(420, 0.018); sc.hitstop(80); RPG.Audio.sfx('slam'); RPG.Audio.sfx('thunder');
        if (!plus) { this.slowT = 2500; RPG.events.emit('toast', 'Brasa está exausta...', 'warn'); }
      }
      if (t > 1250) { this.boomAt = null; this.toNormal(); }
      return;
    }
    // especiais de disparo unico
    if (!this.specialFired && t > 160) {
      this.specialFired = true;
      if (id === 'crescent') sc.fx.projectile({ owner: 'player', tex: 'crescent', x: this.x + ax * 20, y: this.y - 24, angle: this.aim, speed: 560, life: 800, dmg: D * 2.2, pierce: true, tint: 0xdfe6ff, scale: 0.9, explode: plus ? D * 1.2 : 0 });
      if (id === 'heartmoon') { sc.fx.ring(this.x, this.y - 20, 120, 0xff9ad5); sc.fx.burst(this.x, this.y - 30, 'heart', 12); sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 120, arc: Math.PI, dmg: D * 2.0, knock: 200, crit: st.crit }); RPG.state.hp = Math.min(st.maxHp, RPG.state.hp + st.maxHp * (plus ? 0.2 : 0.1)); RPG.Audio.sfx('heal'); }
      if (id === 'hunger') { for (let i = -2; i <= 2; i++) sc.fx.projectile({ owner: 'player', tex: 'flame', x: this.x, y: this.y - 24, angle: this.aim + i * 0.22, speed: 380, life: 380, dmg: D * 0.6, tint: 0xffffff, scale: 1.3, drain: plus ? 0.6 : 0.3, pierce: true }); sc.fx.slash(this.x + ax * 20, this.y - 26, this.aim, 1.4, 0xff8a2a); }
      if (id === 'lullaby') { sc.fx.ring(this.x, this.y - 20, 160, 0xffffff); sc.fx.burst(this.x, this.y - 40, 'note', 10); sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 160, arc: Math.PI, dmg: D * 0.5, knock: 0, stun: plus ? 6000 : 3000, crit: 0 }); RPG.state.hp = Math.min(st.maxHp, RPG.state.hp + st.maxHp * 0.15); RPG.Audio.sfx('sleep'); }
      if (id === 'tidecall') {
        const R = plus ? 175 : 140;
        sc.fx.ring(this.x, this.y - 20, R * 0.6, 0xffffff); sc.fx.ring(this.x, this.y - 20, R, 0x6ac8ff); sc.fx.ring(this.x, this.y - 20, R * 1.1, 0x2f7fe0);
        sc.fx.puff(this.x, this.y - 10, 0x8fd8ff); sc.fx.burst(this.x, this.y - 30, 'spark', 10);
        sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: R, arc: Math.PI, dmg: D * 1.7, knock: 300, crit: st.crit });
        RPG.state.hp = Math.min(st.maxHp, RPG.state.hp + st.maxHp * (plus ? 0.35 : 0.2)); this.slowT = 0; RPG.Audio.sfx('splash'); RPG.Audio.sfx('heal');
      }
      if (id === 'bulwark') {
        this.buffDef = plus ? 12000 : 6000;
        sc.fx.ring(this.x, this.y - 20, 150, 0xffc46a); sc.fx.ring(this.x, this.y - 20, 100, 0xffffff); sc.fx.spark(this.x, this.y - 40, 0xffe0a0, 2);
        sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 150, arc: Math.PI, dmg: D * 1.0, knock: 300, stun: plus ? 3000 : 1500, crit: 0 });
        RPG.state.hp = Math.min(st.maxHp, RPG.state.hp + st.maxHp * 0.1);
        sc.shake(180, 0.008); RPG.Audio.sfx('slam'); RPG.events.emit('toast', 'Defesa +40%!', 'buff');
      }
      if (id === 'leafstorm') { const n = plus ? 8 : 5; for (let i = 0; i < n; i++) { const a = this.aim + (i - (n - 1) / 2) * (0.9 / (n - 1)); sc.fx.projectile({ owner: 'player', tex: 'leaf_fx', x: this.x, y: this.y - 24, angle: a, speed: 620, life: 600, dmg: D * 1.2, tint: 0xffffff, scale: 1.3, spin: true }); } RPG.Audio.sfx('arrow'); }
    }
    if (t > 480) this.toNormal();
  }
  // ---------- Habilidades da arvore ----------
  useSkill(slot) {
    const list = RPG.Prog.activeSkills(); const id = list[slot];
    if (!id) { RPG.events.emit('toast', 'Aprenda habilidades ativas na Árvore de Habilidades (menu).', 'warn'); return; }
    const def = RPG.ACTIVE_SKILLS[id], s = RPG.state, st = this.stats, sc = this.scene;
    if ((this.cds[id] || 0) > 0) { RPG.events.emit('toast', `${def.name} recarregando...`, 'warn'); return; }
    if (s.energy < def.cost) { RPG.events.emit('toast', 'Energia insuficiente', 'warn'); return; }
    s.energy -= def.cost; this.cds[id] = def.cd * 1000;
    this.playAnim('special', true); this.state = 'interact'; this.stateT = 0;
    if (id === 'whirl') { sc.fx.ring(this.x, this.y - 20, 85, this.ch.fx); for (let i = 0; i < 4; i++) sc.fx.slash(this.x, this.y - 24, i * Math.PI / 2, 1.1, this.ch.fx); sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 88, arc: Math.PI, dmg: st.atk * 1.4, knock: 220, crit: st.crit }); RPG.Audio.sfx('swing2'); }
    if (id === 'warcry') { this.buffDef = 8000; sc.fx.ring(this.x, this.y - 20, 130, 0x5fb0ff); sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 130, arc: Math.PI, dmg: 1, knock: 420, crit: 0 }); sc.shake(150, 0.006); RPG.Audio.sfx('slam'); RPG.events.emit('toast', 'Defesa +40%!', 'buff'); }
    if (id === 'spiritwave') { sc.fx.ring(this.x, this.y - 20, 160, 0xb98bff); sc.fx.ring(this.x, this.y - 20, 110, 0xffffff); sc.hitEnemies({ x: this.x, y: this.y - 20, angle: 0, range: 160, arc: Math.PI, dmg: st.atk * 1.8 * st.specialDmg, knock: 180, crit: st.crit }); RPG.Audio.sfx('magic'); }
  }
  // ---------- Receber dano ----------
  takeHit(dmg, fx, fy, opts = {}) {
    if (this.state === 'dead' || this.iframes > 0) return false;
    const s = RPG.state, st = this.stats;
    if (this.state === 'defend' && !opts.pierce) {
      const a = Math.atan2(fy - this.y, fx - this.x);
      // parry: defesa iniciada ha pouco tempo
      if (this.defendT < 220) {
        RPG.Audio.sfx('parry'); this.scene.fx.spark(this.x, this.y - 30, 0xffffff, 1.6); this.scene.hitstop(90);
        RPG.events.emit('toast', 'Defesa perfeita!', 'buff');
        if (opts.source && opts.source.stun) { opts.source.stun(1200); if (RPG.Prog.skillEffects().parry) this.scene.damageEnemy(opts.source, st.atk * 1.2, { knock: 200, from: this }); }
        return false;
      }
      const moonGuard = this.ch.passiveKey === 'moonguard';
      dmg *= moonGuard ? 0.12 : 0.25; s.energy = Math.max(0, s.energy - (moonGuard ? 4 : 6));
      if (moonGuard) this.scene.fx.moonShield(this, a); RPG.Audio.sfx('block'); this.scene.fx.spark(this.x + Math.cos(a) * 14, this.y - 30, 0x9fd0ff);
      if (s.energy <= 0) { this.state = 'normal'; RPG.events.emit('toast', 'Guarda quebrada!', 'warn'); }
    }
    const def = st.def * (this.buffDef > 0 ? 1.4 : 1);
    let d = Math.max(1, Math.round(dmg * (100 / (100 + def * 4)) * RPG.util.rand(0.9, 1.1) * (this.ch.passiveKey === 'iron' ? 0.8 : 1)));
    s.hp -= d;
    this.scene.fx.number(this.x, this.y - 70, d, '#ff6b6b');
    // a Brasa nao e interrompida enquanto concentra a explosao (so leva o dano)
    const charging = this.state === 'special' && this.ch.special.id === 'explosion' && !this.specialFired;
    if (this.state !== 'defend' && !charging) {
      const a = Math.atan2(this.y - fy, this.x - fx); this.knock = [Math.cos(a) * (opts.knock || 220), Math.sin(a) * (opts.knock || 220)];
      this.state = 'hurt'; this.stateT = 0; this.playAnim('hurt', true);
    }
    this.iframes = 600; this.flash(120); RPG.Audio.sfx('hurt');
    this.scene.shake(110, 0.005); this.scene.fx.blood(this.x, this.y - 30);
    if (s.hp <= 0) {
      if (RPG.Prog.skillEffects().lastStand && !this.lastStandUsed) { this.lastStandUsed = true; s.hp = 1; RPG.events.emit('toast', 'Vontade Inabalável!', 'buff'); return true; }
      s.hp = 0; this.die();
    }
    return true;
  }
  die() {
    this.state = 'dead'; this.stateT = 0; this.playAnim('fall', true); RPG.Audio.sfx('playerDie');
    this.scene.onPlayerDeath();
  }
};
