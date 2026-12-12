/* Lutador: máquina de estados, movimento livre (chão, profundidade e voo), combos,
   esquivas, defesa perfeita (sumiço), carga de ki, especiais, supremos e transformações. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const S = () => KA.Sprites;
  const clamp = KA.clamp, rnd = KA.rnd;
  const GRAV = 0.42;

  // hb: [início à frente, altura do centro, largura, altura] em px do sprite (escala 1)
  const ATK = {
    jab: { anim: 'jab', len: 15, act: [3, 7], dmg: 30, stun: 18, push: 1.4, hb: [4, 30, 18, 12], next: 'jab2', canc: 8, lunge: 1.6, sfx: 'hitL', pw: 1 },
    jab2: { anim: 'jab2', len: 15, act: [3, 7], dmg: 32, stun: 18, push: 1.6, hb: [4, 30, 18, 12], next: 'kick', canc: 8, lunge: 1.6, sfx: 'hitL', pw: 1, hurt2: 1 },
    kick: { anim: 'kick', len: 18, act: [4, 9], dmg: 40, stun: 20, push: 2, hb: [4, 26, 22, 14], next: 'spin', canc: 10, lunge: 1.8, sfx: 'hitM', pw: 1 },
    spin: { anim: 'spin', len: 21, act: [4, 10], dmg: 58, kb: [7.5, 2.6], hb: [2, 32, 24, 18], canc: 12, lunge: 2, sfx: 'hitH', pw: 2, heavy: 1 },
    heavy: { anim: 'heavy', len: 25, act: [7, 13], dmg: 72, kb: [9, 1.4], hb: [4, 28, 24, 16], canc: 14, lunge: 3, sfx: 'hitH', pw: 3, heavy: 1 },
    launch: { anim: 'launch', len: 24, act: [6, 12], dmg: 62, kb: [1.6, 9.5], hb: [0, 36, 20, 24], canc: 14, lunge: 1.5, sfx: 'hitH', pw: 3, heavy: 1 },
    spike: { anim: 'spike', len: 24, act: [6, 12], dmg: 74, kb: [2, -11], hb: [0, 18, 24, 28], canc: 14, lunge: 1.5, sfx: 'hitH', pw: 3, heavy: 1 },
    rush: { anim: 'rush', len: 24, act: [4, 12], dmg: 82, kb: [9.5, 1.2], hb: [4, 28, 26, 18], canc: 14, lunge: 4, sfx: 'hitH', pw: 3, heavy: 1 },
    chase: { anim: 'heavy', len: 22, act: [3, 10], dmg: 60, kb: [9.5, 2.5], hb: [-2, 28, 28, 22], canc: 12, lunge: 2, sfx: 'hitH', pw: 3, heavy: 1 },
    tele: { anim: 'spin', len: 24, act: [3, 10], dmg: 110, kb: [9, 3], hb: [-2, 30, 28, 22], canc: 99, lunge: 2, sfx: 'hitH', pw: 3, heavy: 1, special: 1 }
  };
  KA.ATK = ATK;

  class Fighter {
    constructor(ch, side) {
      this.ch = ch; this.side = side;
      this.maxHp = ch.stats.hp; this.kiMax = 400;
      this.wins = 0;
      this.reset(side === 0 ? 650 : 950);
    }
    reset(x) {
      this.x = x; this.y = 0; this.z = 0; this.vx = this.vy = this.vz = 0;
      this.facing = this.side === 0 ? 1 : -1;
      this.hp = this.maxHp; this.hpLag = this.maxHp; this.ki = 100; this.form = 0;
      this.flying = false; this.state = 'intro'; this.st = 0; this.anim = 'intro'; this.at = 0;
      this.inv = 0; this.stun = 0; this.guardT = 99; this.flashT = 0; this.hidden = false;
      this.atkDef = null; this.atkName = ''; this.atkHit = false; this.buf = { a: 0, b: 0, d: 0, k: 0 };
      this.chaseCount = 0; this.beam = null; this.ballR = 0; this.chargeBall = 0;
      this.dash = null; this.lockBy = null; this.rush = null; this.knockT = 0; this.wasFlying = false;
      this.comboTaken = 0; this.dmgTaken = 0; this.aiMem = {};
    }
    get fd() { return this.ch.forms[this.form] || this.ch.forms[0]; }
    get pow() { return this.ch.stats.pow * (this.fd.pow || 1); }
    get spd() { return this.ch.stats.spd * (this.fd.spd || 1); }
    get sc() { return this.ch.scale * (this.fd.grow || 1); }
    airborne() { return this.flying || this.y > 0.5; }
    center() { return { x: this.x, y: this.y + 24 * this.sc, z: this.z }; }
    hand() { return { x: this.x + this.facing * 15 * this.sc, y: this.y + 30 * this.sc, z: this.z }; }
    setState(s, anim) { this.state = s; this.st = 0; if (anim) this.setAnim(anim, true); }
    setAnim(a, restart) { if (this.anim !== a || restart) { this.anim = a; this.at = 0; } }
    isFree() { return this.state === 'free'; }
    canAct() { return this.state === 'free' || this.state === 'guard' || this.state === 'charge'; }
    faceOpp() { if (Math.abs(this.opp.x - this.x) > 2) this.facing = this.opp.x >= this.x ? 1 : -1; }

    // ===================================================== atualização
    update(inp) {
      const B = this.battle;
      this.st++; this.at++;
      if (this.inv > 0) this.inv--;
      if (this.flashT > 0) this.flashT--;
      this.guardT++;
      for (const k in this.buf) if (this.buf[k] > 0) this.buf[k]--;
      if (inp.pressed.g) this.guardT = 0;
      if (inp.pressed.a) this.buf.a = 9;
      if (inp.pressed.b) this.buf.b = 9;
      if (inp.pressed.d) this.buf.d = 10;
      if (inp.pressed.k) this.buf.k = 9;
      // dreno da transformação
      if (this.form > 0 && this.state !== 'transform' && this.state !== 'ko') {
        if (!B.opts.infKi) this.ki -= this.fd.drain || 0.1;
        if (this.ki <= 0) { this.ki = 0; this.revert(); }
      }
      if (B.opts.infKi && this.side === 0) this.ki = this.kiMax;
      this.auraFx();
      const h = this['s_' + this.state];
      if (h) h.call(this, inp);
      if (this.state !== 'knock') this.physics();
      this.hpLag += (this.hp - this.hpLag) * 0.04;
      if (this.hpLag < this.hp) this.hpLag = this.hp;
    }

    physics() {
      const W = KA.WORLD;
      const noGrav = this.flying || this.state === 'locked' || this.state === 'vanish' || (this.state === 'super' && this.flying);
      if (!noGrav && (this.y > 0 || this.vy > 0)) this.vy -= GRAV;
      this.x += this.vx; this.y += this.vy; this.z += this.vz;
      if (this.x < 40) { this.x = 40; this.vx = 0; }
      if (this.x > W.w - 40) { this.x = W.w - 40; this.vx = 0; }
      this.z = clamp(this.z, W.zMin, W.zMax);
      if (this.y > W.ceil) { this.y = W.ceil; this.vy = Math.min(0, this.vy); }
      if (this.y < 0) {
        const hard = this.vy < -4;
        this.y = 0; this.vy = 0;
        if (this.flying) { /* pairando rente ao chão */ }
        else if (hard && (this.state === 'free' || this.state === 'hurt')) { KA.FX.dust(this.x, this.z, 5); KA.Audio.play('land'); }
      }
    }

    // ===================================================== ações a partir do estado livre
    actions(inp) {
      const p = inp.pressed, h = inp.held;
      if (p.t && this.canTransform()) { this.startTransform(); return true; }
      if (p.u && this.ki >= 300) { this.startSuper(); return true; }
      if (p.s && this.ki >= 100) { this.startSpecial(); return true; }
      if (p.d) { this.startDash(inp); return true; }
      if (p.a) { this.startAtk('jab'); return true; }
      if (p.b) { this.startAtk(this.heavyVariant(inp)); return true; }
      if (p.k && this.ki >= 10) { this.startBlast(); return true; }
      if (p.f) this.toggleFly();
      if (h.g) { this.setState('guard'); return true; }
      if (h.c && this.ki < this.kiMax) { this.setState('charge'); KA.Audio.play('charge'); return true; }
      return false;
    }
    heavyVariant(inp) {
      if (inp.y < -0.5) return 'launch';
      if (inp.y > 0.5 && this.airborne() && this.y > 12) return 'spike';
      return 'heavy';
    }
    toggleFly() {
      if (!this.flying) {
        this.flying = true; this.vy = 4.6;
        if (this.y <= 0.5) { KA.FX.dust(this.x, this.z, 8, 1.2); KA.FX.ring(this.x, 1, this.z, 6, 2.5, '#ffffff', 14); }
        KA.Audio.play('whoosh');
      } else {
        this.flying = false; KA.Audio.play('whoosh');
      }
    }

    s_clash() { this.vx = this.vy = this.vz = 0; this.setAnim(this.airborne() ? 'beamFA' : 'beamF'); }
    s_intro() { this.vx = this.vz = 0; this.setAnim('intro'); }
    s_win() { this.vx *= 0.8; this.vz *= 0.8; this.setAnim('win'); }

    s_free(inp) {
      this.faceOpp();
      this.chaseCount = 0;
      if (this.actions(inp)) return;
      const s = this.spd, o = this.opp;
      if (this.flying) {
        this.vx += (inp.x * 2.5 * s - this.vx) * 0.2;
        this.vy += (-inp.y * 2.3 * s - this.vy) * 0.2;
        const dz = o.z - this.z;
        this.vz += (clamp(dz * 0.05, -0.9, 0.9) - this.vz) * 0.2;
        if (this.y <= 0.5 && inp.y > 0.5) this.flying = false;
        if (Math.abs(inp.x) > 0.3 && inp.x * this.facing > 0) this.setAnim('flyF');
        else if (inp.y < -0.4) this.setAnim('flyU');
        else if (inp.y > 0.4) this.setAnim('flyD');
        else this.setAnim('fly');
      } else if (this.y <= 0.5) {
        this.vx += (inp.x * 1.9 * s - this.vx) * 0.35;
        this.vz += (inp.y * 1.25 * s - this.vz) * 0.35;
        const moving = Math.abs(inp.x) > 0.2 || Math.abs(inp.y) > 0.2;
        this.setAnim(moving ? (inp.x * this.facing < -0.2 ? 'back' : 'walk') : 'idle');
      } else {
        this.vx += (inp.x * 1.9 * s - this.vx) * 0.06;
        this.setAnim('jump');
      }
    }

    // ----------------------------------------------- golpes corpo a corpo
    startAtk(name) {
      const A = ATK[name];
      this.atkDef = A; this.atkName = name; this.atkHit = false;
      this.setState('atk', A.anim);
      this.faceOpp();
      if (name !== 'chase' && name !== 'tele') this.autoAlign(0.6);
      KA.Audio.play('whoosh');
    }
    autoAlign(k) { // alinhamento automático (altura e profundidade) para os golpes conectarem
      const o = this.opp, d = Math.abs(o.x - this.x);
      if (d < 70) {
        this.vz += clamp((o.z - this.z) * 0.25, -3, 3) * k;
        if (this.flying || o.airborne()) { this.flying = this.flying || o.y > 10; this.vy += clamp((o.y - this.y) * 0.2, -4, 4) * k; }
      }
    }
    s_atk(inp) {
      const A = this.atkDef;
      if (this.st === A.act[0]) {
        this.vx = this.facing * A.lunge * this.spd;
        if (this.ch.weapon) { const c = this.center(); KA.FX.add({ k: 'slash', x: c.x + this.facing * 8 * this.sc, y: c.y + 4, z: this.z + 0.6, life: 9, size: (16 + A.hb[2] * 0.6) * (this.ch.reach || 1) * this.sc, flip: this.facing < 0, heavy: A.heavy, color: this.fd.glow || this.ch.colors.glow || '#ffffff', up: this.atkName === 'launch' ? 1 : this.atkName === 'spike' ? -1 : 0 }); }
      }
      this.vx *= 0.82; this.vz *= 0.8;
      if (this.flying) this.vy *= 0.8;
      if (this.st >= A.canc) {
        const o = this.opp;
        if (this.buf.d && this.atkHit && A.heavy && o.state === 'knock' && this.chaseCount < 2 && this.ki >= 20) { this.vanishChase(); return; }
        if (this.buf.a && A.next) { this.buf.a = 0; this.startAtk(A.next); return; }
        if (this.buf.b && !A.heavy) { this.buf.b = 0; this.startAtk(this.heavyVariant(inp)); return; }
        if (this.buf.k && this.ki >= 10 && this.atkHit) { this.buf.k = 0; this.startBlast(); return; }
        if (inp.pressed.s && this.ki >= 100 && this.atkHit) { this.startSpecial(); return; }
        if (inp.pressed.u && this.ki >= 300 && this.atkHit) { this.startSuper(); return; }
      }
      if (this.st >= A.len) this.setState('free');
    }
    vanishChase() {
      const o = this.opp;
      this.ki -= 20; this.chaseCount++;
      KA.FX.add({ k: 'glow', x: this.x, y: this.y + 24, z: this.z, life: 8, size: 40, color: '#ffffff' });
      KA.Audio.play('vanish');
      const dir = Math.sign(o.vx) || -this.facing;
      this.x = clamp(o.x + o.vx * 6 + dir * 26, 50, KA.WORLD.w - 50);
      this.y = Math.max(0, o.y + o.vy * 6); this.z = o.z;
      this.flying = this.y > 2 || o.wasFlying;
      this.vx = this.vy = 0;
      this.facing = o.x + o.vx * 6 >= this.x ? 1 : -1;
      KA.FX.add({ k: 'glow', x: this.x, y: this.y + 24, z: this.z, life: 8, size: 40, color: '#ffffff' });
      KA.FX.ring(this.x, this.y + 24, this.z, 4, 3, '#ffffff', 10);
      this.startAtk('chase');
      this.inv = 6;
    }

    // ----------------------------------------------- avanço / esquiva
    startDash(inp) {
      const dirIn = Math.abs(inp.x) > 0.3 || Math.abs(inp.y) > 0.3;
      const fwdOnly = inp.x * this.facing > 0.3 && Math.abs(inp.y) < 0.35;
      this.ki = Math.max(0, this.ki - 3);
      if (dirIn && !fwdOnly) {
        let dx = inp.x, dy = 0, dz = 0;
        if (this.flying) dy = -inp.y; else dz = inp.y;
        const n = Math.hypot(dx, dy, dz) || 1;
        this.dash = { home: false, vx: dx / n * 7, vy: dy / n * 7, vz: dz / n * 4.5 };
        this.inv = 11;
        KA.Audio.play('vanish');
      } else {
        this.dash = { home: true };
        KA.Audio.play('dash');
      }
      this.setState('dash', this.airborne() || this.dash.home ? 'dash' : 'jump');
      KA.FX.ring(this.x, this.y + 20, this.z, 5, 3, '#ffffff', 10);
    }
    s_dash(inp) {
      const d = this.dash, o = this.opp;
      if (this.st % 3 === 0) KA.FX.after(this.sprite(), this.x, this.y, this.z, this.facing < 0, '#fff', 10);
      if (d.home) {
        const tgtAir = o.airborne() && o.y > 6;
        if (tgtAir && !this.flying) this.flying = true;
        const dx = o.x - this.x, dy = (this.flying ? o.y - this.y : 0), dz = o.z - this.z;
        const dist = Math.hypot(dx, dy, dz * 2);
        const sp = 7.5 * this.spd;
        this.vx = dx / dist * sp; this.vy = dy / dist * sp; this.vz = clamp(dz * 0.2, -2, 2);
        this.facing = dx >= 0 ? 1 : -1;
        this.setAnim('dash');
        if (Math.random() < 0.6) KA.FX.line(this.x - this.facing * 10, this.y + rnd(5, 40), this.z, this.vx, -this.vy, '#ffffff');
        if (inp.pressed.a || this.buf.a) { this.buf.a = 0; this.vx *= 0.6; this.startAtk('rush'); return; }
        if (inp.pressed.b) { this.vx *= 0.5; this.startAtk(this.heavyVariant(inp)); return; }
        if (dist < 30 * this.sc || (!inp.held.d && this.st > 22) || this.st > 75) {
          this.vx *= 0.3; this.vy *= 0.3; this.setState('free');
        }
      } else {
        this.vx = d.vx; this.vy = d.vy; this.vz = d.vz;
        if (!this.flying) this.vy = Math.max(0, d.vy);
        if (this.st >= 14) { this.vx *= 0.3; this.vy *= 0.3; this.vz = 0; this.setState('free'); }
      }
    }

    // ----------------------------------------------- defesa, carga, rajada
    s_guard(inp) {
      this.faceOpp();
      this.vx *= 0.8; this.vz *= 0.8; if (this.flying) this.vy *= 0.8;
      this.setAnim(this.airborne() ? 'guardA' : 'guard');
      if (this.stun > 0) { this.stun--; return; }
      if (inp.pressed.d) { this.startDash(inp); return; }
      if (!inp.held.g) this.setState('free');
    }
    s_charge(inp) {
      this.vx *= 0.8; this.vz *= 0.8; if (this.flying) this.vy *= 0.8;
      this.setAnim(this.airborne() ? 'chargeA' : 'charge');
      this.ki = Math.min(this.kiMax, this.ki + 1.4);
      if (this.st % 14 === 0) KA.Audio.play('charge');
      if (this.st % 6 === 0 && !this.airborne()) KA.FX.dust(this.x + rnd(-20, 20), this.z, 1, 1.5);
      if (this.st % 10 === 0 && !this.airborne()) KA.FX.debris(this.x + rnd(-30, 30), 0, this.z, 1, ['#a08a70', '#7a6a5a'], 0.5);
      KA.Cam.shake(0.8);
      if (!inp.held.c || this.ki >= this.kiMax) { this.setState('free'); return; }
      if (inp.pressed.g) { this.setState('guard'); }
    }
    startBlast() {
      this.ki -= 10;
      this.setState('blast', this.airborne() ? 'blastA' : 'blast');
      this.faceOpp();
    }
    s_blast(inp) {
      this.vx *= 0.8; this.vz *= 0.8; if (this.flying) this.vy *= 0.8;
      if (this.st === 3) {
        const h = this.hand();
        KA.Shots.fire(this.battle, this, { kind: 'blast', x: h.x, y: h.y, z: h.z, speed: 6.5, r: 4, dmg: 22 * this.pow, color: this.ch.ki.color, core: this.ch.ki.core, homing: 0.06, life: 120 });
        KA.Audio.play('blast');
      }
      if (this.st >= 7 && this.buf.k && this.ki >= 10) { this.buf.k = 0; this.startBlast(); return; }
      if (this.st >= 7 && (this.buf.a || this.buf.b || this.buf.d)) { this.setState('free'); this.actions(inp); return; }
      if (this.st >= 14) this.setState('free');
    }

    // ----------------------------------------------- dano recebido
    takeHit(src, info) {
      const B = this.battle;
      if (this.inv > 0 || this.hidden || this.state === 'down' || this.state === 'getup' || this.state === 'ko' || this.state === 'transform') return 'miss';
      const dir = info.dir || (src.x <= this.x ? 1 : -1);
      const facingSrc = (src.x - this.x) * this.facing >= 0 || info.type !== 'melee';
      // defesa
      if (this.state === 'guard' && facingSrc && !info.unblockable) {
        if (this.guardT <= 7 && info.type !== 'beam' && this.ki >= 20 && !info.noVanish) { this.vanishCounter(src); return 'vanish'; }
        this.hp -= info.dmg * 0.1; this.ki = Math.max(0, this.ki - info.dmg * 0.12);
        this.vx = dir * Math.min(5, (info.push || 1.5) + (info.kb ? 2.5 : 0));
        this.stun = 8;
        const c = this.center();
        KA.FX.hit(c.x - dir * 8, c.y, c.z, 1, '#8ad8ff');
        KA.Audio.play('block');
        if (this.ki <= 0 && info.kb) { // defesa quebrada
          this.stun = 0; this.setState('hurt', 'hurt2'); this.stun = 40;
          KA.FX.hit(c.x, c.y + 6, c.z, 2, '#ff4040'); B.announce('DEFESA QUEBRADA!', 50, '#ff6a6a');
        }
        if (this.hp <= 0) { this.hp = 1; }
        return 'block';
      }
      // dano real
      const scale = Math.max(0.35, 1 - 0.07 * this.comboTaken);
      const dmg = info.dmg * scale / this.ch.stats.def;
      this.hp -= dmg; this.dmgTaken += dmg;
      this.comboTaken++;
      src.ki = Math.min(src.kiMax, src.ki + dmg * 0.12);
      this.ki = Math.min(this.kiMax, this.ki + dmg * 0.07);
      this.flashT = 6;
      this.beam && this.beam.cut && this.beam.cut();
      if (this.lockBy && info.type !== 'rush') { /* travado pelo supremo */ }
      const dead = this.hp <= 0;
      if (dead) this.hp = 0;
      if (info.lock) { this.setState('locked', Math.random() < 0.5 ? 'hurt' : 'hurt2'); this.vx = this.vy = this.vz = 0; return 'hit'; }
      if (info.kb || dead) {
        const kb = info.kb || [6, 4];
        this.wasFlying = this.flying || this.y > 30;
        this.vx = kb[0] * dir; this.vy = kb[1]; this.vz = 0;
        if (this.y <= 0.5 && this.vy < 0) this.vy = 3;
        this.knockT = info.knockT || 26;
        this.setState('knock', kb[1] > 7 ? 'launched' : 'tumble');
        if (dead) this.knockT = 999;
      } else {
        this.setState('hurt', info.hurt2 ? 'hurt2' : 'hurt');
        this.stun = info.stun || 16;
        this.vx = dir * (info.push || 1.5);
      }
      return 'hit';
    }
    vanishCounter(src) {
      this.ki -= 20;
      KA.FX.add({ k: 'glow', x: this.x, y: this.y + 24, z: this.z, life: 8, size: 36, color: '#ffffff' });
      for (let i = 0; i < 6; i++) KA.FX.line(this.x, this.y + rnd(5, 40), this.z, rnd(-4, 4), rnd(-2, 2), '#ffffff');
      const behind = src.x - src.facing * 28;
      this.x = clamp(behind, 50, KA.WORLD.w - 50); this.y = src.y; this.z = src.z;
      this.flying = src.airborne() && src.y > 4;
      this.vx = this.vy = 0;
      this.facing = src.x >= this.x ? 1 : -1;
      this.setState('vanish', this.airborne() ? 'fly' : 'idle');
      this.inv = 14; this.hidden = true;
      KA.Audio.play('vanish');
      this.battle.announce('DESVIO!', 30, '#bfe8ff', this.side);
    }
    s_vanish() {
      this.vx = this.vy = 0;
      if (this.st === 6) { this.hidden = false; KA.FX.ring(this.x, this.y + 24, this.z, 4, 2.5, '#ffffff', 10); }
      if (this.st >= 10) this.setState('free');
    }
    s_hurt(inp) {
      this.vx *= 0.88; this.vz *= 0.8; if (this.flying) this.vy *= 0.8;
      if (--this.stun <= 0) { this.comboTaken = 0; this.setState('free'); }
    }
    s_locked() { this.vx = this.vy = this.vz = 0; if (this.st % 8 === 0) this.setAnim(this.anim === 'hurt' ? 'hurt2' : 'hurt', true); if (this.st > 200) this.setState('free'); }
    s_knock(inp) {
      const W = KA.WORLD;
      this.x += this.vx; this.y += this.vy; this.z += this.vz;
      this.vx *= 0.955;
      if (this.wasFlying && this.knockT < 900) { this.vy *= 0.93; if (this.vy > 0) this.vy -= 0.12; }
      else this.vy -= 0.36;
      if (this.st % 2 === 0 && Math.abs(this.vx) + Math.abs(this.vy) > 5) KA.FX.line(this.x, this.y + 20, this.z, this.vx, -this.vy, '#ffffff');
      this.battle.stage.checkFighter(this);
      // paredes invisíveis do mapa
      if (this.x < 40 || this.x > W.w - 40) {
        this.x = clamp(this.x, 40, W.w - 40);
        if (Math.abs(this.vx) > 4) { KA.Cam.shake(6); KA.FX.dust(this.x, this.z, 8, 1.5); KA.FX.debris(this.x, this.y + 10, this.z, 8, ['#888', '#666'], 1); KA.Audio.play('crash'); }
        this.vx = -this.vx * 0.25;
      }
      this.z = clamp(this.z, W.zMin, W.zMax);
      if (this.y > W.ceil) { this.y = W.ceil; this.vy = -Math.abs(this.vy) * 0.3; }
      // recuperação no ar
      if (this.st > this.knockT && this.hp > 0 && (this.wasFlying || this.y > 50)) {
        this.flying = true; this.vx *= 0.3; this.vy = 0; this.inv = 12; this.comboTaken = 0;
        KA.FX.ring(this.x, this.y + 24, this.z, 5, 3, '#ffffff', 12);
        KA.Audio.play('whoosh');
        this.setState('free', 'fly'); return;
      }
      if (this.y <= 0) {
        this.y = 0;
        if (this.vy < -4.5) { // impacto forte: quica e abre cratera
          const pw = Math.min(30, -this.vy * 2.8);
          this.battle.stage.crater(this.x, this.z, pw);
          KA.FX.dust(this.x, this.z, 12, 2); KA.FX.debris(this.x, 2, this.z, 10, this.battle.stage.groundCols, 1.2);
          KA.Cam.shake(Math.min(10, pw * 0.4)); KA.Audio.play('crash');
          this.vy = -this.vy * 0.4; this.vx *= 0.6; this.wasFlying = false;
        } else {
          this.vy = 0; this.vx *= 0.5; this.flying = false;
          KA.FX.dust(this.x, this.z, 6, 1.2); KA.Audio.play('land');
          if (this.hp <= 0) { this.setState('ko', 'down'); }
          else this.setState('down', 'down');
        }
      }
    }
    s_down(inp) {
      this.vx *= 0.8; this.vz = 0; this.flying = false;
      const any = inp.pressed.a || inp.pressed.b || inp.pressed.g || inp.pressed.f || inp.pressed.d;
      if (this.st >= 40 || (this.st > 16 && any)) { this.comboTaken = 0; this.setState('getup', 'getup'); this.inv = 18; }
    }
    s_getup() { this.vx = 0; if (this.st >= 16) { this.inv = 8; this.setState('free'); } }
    s_ko() { this.vx *= 0.85; this.flying = false; this.setAnim('down'); }

    // ----------------------------------------------- transformação
    canTransform() {
      const nf = this.ch.forms[this.form + 1];
      return nf && this.ki >= (nf.cost || 200) && (this.state === 'free' || this.state === 'charge');
    }
    startTransform() {
      this.setState('transform', 'power');
      this.vx = this.vy = this.vz = 0;
      KA.Audio.play('transform');
      this.battle.focus(this, 1.9, 60);
    }
    s_transform() {
      this.vx = this.vy = this.vz = 0;
      const nf = this.ch.forms[this.form + 1] || this.fd;
      const c = this.center();
      if (this.st < 46) {
        KA.Cam.shake(1 + this.st / 20);
        if (this.st % 2 === 0) KA.FX.flame(this.x, this.y, this.z, nf.aura || '#fff', nf.aura2 || '#fff', this.sc * 1.4);
        if (this.st % 5 === 0) KA.FX.bolt(this.x + rnd(-14, 14), this.y + rnd(10, 40), this.z, nf.aura2 || '#fff', 20);
        if (this.st % 8 === 0 && !this.airborne()) KA.FX.debris(this.x + rnd(-40, 40), 0, this.z, 2, this.battle.stage.groundCols, 0.8);
        if (this.st % 4 === 0) this.flashT = 2;
      }
      if (this.st === 46) {
        this.form++;
        this.ki -= 100;
        KA.FX.screenFlash(0.9, '#ffffff');
        KA.FX.explosion(c.x, c.y, c.z, 50, this.fd.aura, '#ffffff');
        KA.FX.ring(c.x, 2, c.z, 10, 7, this.fd.aura2 || '#fff', 30);
        if (!this.airborne()) this.battle.stage.crater(this.x, this.z, 26);
        this.battle.stage.blast(this.x, this.y, this.z, 50);
        KA.Cam.shake(12); KA.Audio.play('bigExplode');
        this.battle.announce(this.fd.name + '!', 70, this.fd.aura || '#fff', this.side);
        const o = this.opp;
        if (Math.abs(o.x - this.x) < 80 && Math.abs(o.y - this.y) < 60 && o.state !== 'ko') o.takeHit(this, { dmg: 10, kb: [6, 2], type: 'ki', unblockable: true, noVanish: true });
      }
      if (this.st >= 70) this.setState('free');
    }
    revert() {
      if (this.form === 0) return;
      this.form = 0;
      const c = this.center();
      KA.FX.add({ k: 'glow', x: c.x, y: c.y, z: c.z, life: 20, size: 60, color: '#ffffff' });
      KA.FX.dust(this.x, this.z, 6);
      this.battle.announce('FORMA DESFEITA', 40, '#aaaaaa', this.side);
    }
    auraFx() {
      const f = this.fd, B = this.battle;
      const charging = this.state === 'charge' || this.state === 'transform';
      const col = f.aura || this.ch.ki.color, col2 = f.aura2 || this.ch.ki.core;
      if ((f.aura || charging) && !this.hidden && this.state !== 'ko') {
        const n = charging ? 3 : 1;
        if (charging || B.tick % 2 === 0) for (let i = 0; i < n; i++) KA.FX.flame(this.x, this.y, this.z, col, col2, this.sc * (charging ? 1.3 : 1));
        if (f.spark && B.tick % 9 === 0) KA.FX.bolt(this.x + rnd(-12, 12), this.y + rnd(8, 40), this.z, f.spark, 16);
      }
    }

    // ----------------------------------------------- especiais e supremos
    startSpecial() {
      const sp = this.ch.special;
      this.ki -= 100;
      this.faceOpp();
      this.setState('special', this.airborne() ? 'beamCA' : 'beamC');
      this.spec = sp; this.quaked = false;
      this.battle.announce(sp.name, 60, sp.color, this.side);
      if (sp.type === 'beam' || sp.type === 'spear') KA.Audio.play('beamCharge');
    }
    s_special(inp) {
      const sp = this.spec, o = this.opp;
      this.vx *= 0.8; this.vz *= 0.8; if (this.flying) this.vy *= 0.8;
      if (this.st < 20) this.faceOpp();
      switch (sp.type) {
        case 'beam': {
          if (this.st < 32) { this.chargeBall = this.st / 32; this.gatherFx(sp.color); }
          if (this.st === 32) {
            this.chargeBall = 0;
            this.setAnim(this.airborne() ? 'beamFA' : 'beamF');
            this.beam = KA.Shots.beam(this.battle, this, { width: sp.width, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, life: 75 });
          }
          if (this.st > 32 && (!this.beam || this.beam.done)) { this.beam = null; if (this.st > 33) this.endMove(10); }
          break;
        }
        case 'volley': {
          const n = sp.count, t0 = 6, gap = 6;
          if (this.st >= t0 && this.st < t0 + n * gap && (this.st - t0) % gap === 0) {
            this.setAnim(this.airborne() ? 'blastA' : 'blast', true);
            const h = this.hand();
            KA.Shots.fire(this.battle, this, { kind: 'big', x: h.x, y: h.y + rnd(-6, 6), z: h.z, speed: 6, r: 6, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, homing: 0.1, life: 150, spread: 0.35 });
            KA.Audio.play('blast');
          }
          if (this.st >= t0 + n * gap + 10) this.endMove(0);
          break;
        }
        case 'quake': {
          if (!this.airborne()) {
            if (this.st === 1) this.setAnim('launch', true);
            if (this.st === 2) this.vy = 5;
            if (this.st > 2 && this.st < 14) this.vy = Math.min(this.vy, 3);
            if (this.st === 14) { this.vy = -8; this.setAnim('spike', true); }
            if (this.st > 14 && this.y <= 0 && !this.quaked) {
              this.quaked = true;
              KA.Shots.fire(this.battle, this, { kind: 'wave', x: this.x + this.facing * 16, y: 0, z: this.z, speed: 5.2, r: 12, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, life: 90, dirx: this.facing });
              this.battle.stage.crater(this.x, this.z, 24); KA.FX.dust(this.x, this.z, 14, 2.4); KA.FX.debris(this.x, 0, this.z, 16, this.battle.stage.groundCols, 1.4);
              KA.Cam.shake(10); KA.Audio.play('explode');
            }
            if (this.st > 40 || (this.quaked && this.st > 30)) { this.quaked = false; this.endMove(0); }
          } else {
            if (this.st === 1) this.setAnim('raise', true);
            if (this.st < 22) { this.ballR = this.st / 22 * 10; }
            if (this.st === 22) {
              this.ballR = 0; this.setAnim('throw', true);
              KA.Shots.fire(this.battle, this, { kind: 'ball', x: this.x, y: this.y + 52 * this.sc, z: this.z, speed: 4.6, r: 10, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, homing: 0.05, life: 160 });
              KA.Audio.play('blast');
            }
            if (this.st > 40) this.endMove(0);
          }
          break;
        }
        case 'crescent': {
          if (this.st === 1) this.setAnim(this.airborne() ? 'spike' : 'heavy', true);
          if (this.st < 10) this.gatherFx(sp.color);
          if (this.st === 12) {
            const c = this.center();
            KA.Shots.fire(this.battle, this, { kind: 'crescent', x: c.x + this.facing * 16, y: c.y + 2, z: this.z, speed: 8.5, r: 11, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, homing: 0.025, life: 110 });
            KA.FX.add({ k: 'slash', x: c.x + this.facing * 10, y: c.y + 4, z: this.z + 0.6, life: 10, size: 40 * this.sc, flip: this.facing < 0, heavy: 1, color: sp.color });
            KA.Audio.play('beamFire'); KA.Cam.shake(4);
          }
          if (this.st > 30) this.endMove(0);
          break;
        }
        case 'spear': {
          if (this.st < 16) this.gatherFx(sp.color);
          if (this.st === 16) {
            this.setAnim(this.airborne() ? 'blastA' : 'blast', true);
            const h = this.hand();
            KA.Shots.fire(this.battle, this, { kind: 'spear', x: h.x, y: h.y, z: h.z, speed: 13, r: 5, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, homing: 0.02, life: 80, kb: [7, 2] });
            KA.Audio.play('beamFire');
          }
          if (this.st > 34) this.endMove(0);
          break;
        }
        case 'teleport': {
          if (this.st === 1) { this.hidden = true; this.inv = 20; KA.Audio.play('vanish'); KA.FX.add({ k: 'glow', x: this.x, y: this.y + 24, z: this.z, life: 10, size: 40, color: sp.color }); }
          if (this.st === 12) {
            const dir = o.facing;
            this.x = clamp(o.x - dir * 26, 50, KA.WORLD.w - 50); this.y = o.y; this.z = o.z;
            this.flying = o.airborne() && o.y > 4; this.vx = this.vy = 0;
            this.facing = o.x >= this.x ? 1 : -1; this.hidden = false;
            KA.FX.ring(this.x, this.y + 24, this.z, 4, 3, sp.color, 12);
            this.startAtk('tele'); this.atkDef = Object.assign({}, ATK.tele, { dmg: sp.dmg });
          }
          break;
        }
      }
    }
    gatherFx(color) {
      if (this.battle.tick % 2) return;
      const h = this.hand(), a = rnd(0, 6.28), r = 26;
      KA.FX.add({ k: 'spark', x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, z: h.z, vx: -Math.cos(a) * 2.2, vy: -Math.sin(a) * 2.2, life: 11, color, size: 1 });
    }
    endMove(rec) { this.setState(rec ? 'recover' : 'free'); this.recT = rec; }
    s_recover() { this.vx *= 0.8; this.vz *= 0.8; if (this.flying) this.vy *= 0.8; if (this.st >= (this.recT || 8)) this.setState('free'); }

    startSuper() {
      this.ki -= 300;
      this.faceOpp();
      this.vx = this.vy = this.vz = 0;
      this.setState('super', this.ch.super.type === 'megaBeam' ? (this.airborne() ? 'beamCA' : 'beamC') : 'power');
      this.sup = this.ch.super; this.rush = null;
      this.battle.startCinematic(this);
    }
    s_super(inp) {
      const sp = this.sup, o = this.opp, B = this.battle;
      if (B.cine) return; // congelado durante o corte cinematográfico
      this.vx *= 0.85; this.vz *= 0.85; if (this.flying) this.vy *= 0.85;
      switch (sp.type) {
        case 'megaBeam': {
          if (this.st < 18) { this.faceOpp(); this.chargeBall = 0.6 + this.st / 30; this.gatherFx(sp.color); KA.Cam.shake(2); }
          if (this.st === 18) {
            this.chargeBall = 0;
            this.setAnim(this.airborne() ? 'beamFA' : 'beamF');
            this.beam = KA.Shots.beam(B, this, { width: sp.width, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, life: 120, superBeam: true, dark: sp.dark });
            KA.FX.screenFlash(0.6, sp.core);
          }
          if (this.st > 18 && (!this.beam || this.beam.done)) { this.beam = null; this.endMove(16); }
          break;
        }
        case 'meteor': {
          if (this.st === 1) { this.flying = true; this.setAnim('raise', true); }
          if (this.st < 20) this.vy = 3;
          const n = sp.count, t0 = 22, gap = 6;
          if (this.st >= t0 && this.st < t0 + n * gap && (this.st - t0) % gap === 0) {
            const tx = o.x + rnd(-36, 36), tz = clamp(o.z + rnd(-8, 8), -30, 30);
            KA.Shots.fire(B, this, { kind: 'meteor', x: tx + rnd(-60, 60), y: Math.max(o.y, 0) + 230, z: tz, tx, ty: Math.max(0, o.y + rnd(-10, 20)), tz, speed: 8, r: 7, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, homing: 0.04, life: 120, noVanish: true });
            KA.Audio.play('blast');
          }
          if (this.st > t0 + n * gap + 30) this.endMove(0);
          break;
        }
        case 'giantBall': {
          if (this.st === 1) { this.flying = true; this.setAnim('raise', true); }
          if (this.st < 70) {
            this.vy = this.st < 25 ? 1.6 : 0;
            this.ballR = 4 + this.st / 70 * 30;
            KA.Cam.shake(1.5 + this.st / 30);
            const bp = { x: this.x, y: this.y + 52 * this.sc + this.ballR, z: this.z };
            if (this.st % 2 === 0) { const a = rnd(0, 6.28), r = this.ballR + 30; KA.FX.add({ k: 'spark', x: bp.x + Math.cos(a) * r, y: bp.y + Math.sin(a) * r, z: bp.z, vx: -Math.cos(a) * 3, vy: -Math.sin(a) * 3, life: 10, color: sp.color, size: 2 }); }
            if (this.st % 9 === 0) KA.FX.debris(this.x + rnd(-80, 80), 0, this.z + rnd(-10, 10), 2, B.stage.groundCols, 1.2);
          }
          if (this.st === 70) {
            this.faceOpp();
            const r = this.ballR; this.ballR = 0; this.setAnim('throw', true);
            KA.Shots.fire(B, this, { kind: 'giant', x: this.x, y: this.y + 52 * this.sc + r, z: this.z, speed: 3.6, r, dmg: sp.dmg * this.pow, color: sp.color, core: sp.core, homing: 0.05, life: 260, unblockable: false, noVanish: true });
            KA.Audio.play('beamFire');
          }
          if (this.st > 96) this.endMove(0);
          break;
        }
        case 'rush': {
          const R = this.rush;
          if (!R) {
            if (this.st === 1) this.setAnim('dash', true);
            const dx = o.x - this.x, dy = o.y - this.y, dz = o.z - this.z, d = Math.hypot(dx, dy, dz * 2);
            this.flying = o.airborne() || this.flying;
            this.vx = dx / d * 11; this.vy = dy / d * 11; this.vz = clamp(dz * 0.3, -3, 3);
            this.facing = dx >= 0 ? 1 : -1;
            if (this.st % 2 === 0) KA.FX.after(this.sprite(), this.x, this.y, this.z, this.facing < 0, sp.color, 12);
            if (d < 30 && o.state !== 'ko' && o.inv <= 0 && !o.hidden && o.state !== 'down' && o.state !== 'getup') {
              this.rush = { t: 0, n: 0 }; this.vx = this.vy = this.vz = 0;
              o.takeHit(this, { dmg: 10, type: 'rush', lock: true, unblockable: true, noVanish: true });
              o.lockBy = this; this.flying = true; o.flying = true;
              KA.Cam.shake(5);
            } else if (this.st > 45) { this.vx *= 0.2; this.vy *= 0.2; this.endMove(10); }
          } else {
            R.t++;
            this.vx = this.vy = this.vz = 0;
            if (R.t % 8 === 0 && R.n < 10) {
              R.n++;
              const side = R.n % 2 ? -1 : 1;
              const oldX = this.x, oldY = this.y;
              this.x = clamp(o.x + side * 22 * (R.n % 3 === 0 ? -1 : 1), 45, KA.WORLD.w - 45);
              this.y = Math.max(0, o.y + [0, 14, -10, 6][R.n % 4]); this.z = o.z;
              this.facing = o.x >= this.x ? 1 : -1;
              KA.FX.after(this.sprite(), oldX, oldY, this.z, this.facing > 0, sp.color, 16);
              this.setAnim(['jab', 'kick', 'jab2', 'spin', 'heavy'][R.n % 5], true); this.at = 4;
              const c = o.center();
              KA.FX.hit(c.x, c.y, c.z, 2, sp.core);
              KA.Audio.play(R.n % 2 ? 'hitM' : 'hitH'); KA.Cam.shake(4);
              o.takeHit(this, { dmg: sp.dmg * this.pow, type: 'rush', lock: true, unblockable: true, noVanish: true });
              B.hitstop = 3;
            }
            if (R.n >= 10 && R.t > 92) {
              this.setAnim('heavy', true); this.at = 7;
              o.lockBy = null;
              o.takeHit(this, { dmg: 120 * this.pow, kb: [10, 5], type: 'rush', unblockable: true, noVanish: true, knockT: 40 });
              const c = o.center();
              KA.FX.explosion(c.x, c.y, c.z, 46, sp.color, sp.core); KA.FX.screenFlash(0.8, '#fff');
              KA.Audio.play('bigExplode'); KA.Cam.shake(12); B.hitstop = 10;
              this.rush = null; this.endMove(20);
            }
          }
          break;
        }
      }
    }

    // ===================================================== desenho
    sprite(flash) {
      const fi = S().frameAt(this.anim, this.at);
      return S().get(this.ch, this.form, this.anim, fi, flash);
    }
    draw(ctx, cam, debug) {
      const [sx, sy, sc] = cam.proj(this.x, this.y, this.z);
      const [gx, gy] = cam.proj(this.x, 0, this.z);
      // sombra no chão
      const hs = Math.max(0.25, 1 - this.y / 260);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.32 * hs) + ')';
      ctx.beginPath(); ctx.ellipse(gx, gy, 11 * sc * hs * this.sc, 3 * sc * hs, 0, 0, 6.3); ctx.fill();
      if (this.hidden) return;
      const f = this.fd;
      // brilho da aura
      if (f.aura || this.state === 'charge' || this.state === 'transform') {
        const col = (this.state === 'transform' ? (this.ch.forms[this.form + 1] || f).aura : f.aura) || this.ch.ki.color;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5 + 0.15 * Math.sin(this.battle.tick / 3);
        const s = (this.state === 'charge' || this.state === 'transform' ? 90 : 64) * sc * this.sc;
        ctx.drawImage(KA.glow(col), sx - s / 2, sy - 24 * sc * this.sc - s / 2, s, s);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      const flash = this.flashT > 0 ? (this.flashT % 2 ? '#ffffff' : null) : null;
      const img = this.sprite(flash);
      const SP = S();
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy));
      if (this.facing < 0) ctx.scale(-1, 1);
      if (this.inv > 0 && this.state === 'free' && this.battle.tick % 4 < 2) ctx.globalAlpha = 0.6;
      ctx.drawImage(img, -SP.OX * sc, -SP.OY * sc, SP.SW * sc, SP.SH * sc);
      ctx.restore();
      // energia nas mãos / esfera sobre a cabeça
      if (this.chargeBall > 0) {
        const h = this.state === 'special' || this.state === 'super' ? { x: this.x - this.facing * 10 * this.sc, y: this.y + 20 * this.sc, z: this.z } : this.hand();
        const [hx, hy] = cam.proj(h.x, h.y, h.z);
        const col = (this.state === 'super' ? this.sup : this.spec || this.ch.special).color;
        const r = (4 + this.chargeBall * 10) * sc;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(KA.glow(col), hx - r * 2, hy - r * 2, r * 4, r * 4);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, r * 0.4, 0, 6.3); ctx.fill();
      }
      if (this.ch.handFire && !this.ballR) { // chama na mão da maga
        const h = this.hand(), [hx, hy] = cam.proj(h.x + this.facing * 2, h.y + 3, h.z);
        const col = this.fd.aura || this.ch.ki.color, r = (5 + Math.sin(this.battle.tick * 0.5)) * sc;
        ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(KA.glow(col), hx - r * 2, hy - r * 2, r * 4, r * 4); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fff4c0'; ctx.fillRect(Math.round(hx - sc), Math.round(hy - sc), Math.ceil(2 * sc), Math.ceil(2 * sc));
        if (this.battle.tick % 4 === 0) KA.FX.flame(h.x + this.facing * 2 - this.x + this.x, h.y - 6, h.z, col, '#ffe080', 0.15);
      }
      if (this.ballR > 0) {
        const col = (this.state === 'super' ? this.sup : this.spec || this.ch.special);
        const [bx, by] = cam.proj(this.x, this.y + 52 * this.sc + this.ballR, this.z);
        KA.Shots.drawBall(ctx, bx, by, this.ballR * sc, col.color, col.core, this.battle.tick);
      }
      if (debug) {
        ctx.strokeStyle = '#00ff00'; ctx.lineWidth = 1;
        ctx.strokeRect(sx - 9 * sc * this.sc, sy - 44 * sc * this.sc, 18 * sc * this.sc, 44 * sc * this.sc);
        if (this.state === 'atk') {
          const A = this.atkDef, b = KA.hitbox(this);
          ctx.strokeStyle = this.st >= A.act[0] && this.st < A.act[1] ? '#ff0000' : '#ff8888';
          const [x0, y0] = cam.proj(b.x0, b.y1, this.z), [x1, y1] = cam.proj(b.x1, b.y0, this.z);
          ctx.strokeRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), y1 - y0);
        }
      }
    }
  }

  KA.hitbox = function (f) {
    const A = f.atkDef, s = f.sc;
    const rw = A.hb[2] * (f.ch.reach || 1);
    const xa = f.x + f.facing * A.hb[0] * s, xb = f.x + f.facing * (A.hb[0] + rw) * s;
    return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: f.y + (A.hb[1] - A.hb[3] / 2) * s, y1: f.y + (A.hb[1] + A.hb[3] / 2) * s };
  };
  KA.hurtbox = function (f) {
    const s = f.sc, low = f.state === 'down' || f.state === 'ko' || f.state === 'knock';
    return { x0: f.x - 10 * s, x1: f.x + 10 * s, y0: f.y, y1: f.y + (low ? 26 : 46) * s };
  };
  KA.Fighter = Fighter;
})();
