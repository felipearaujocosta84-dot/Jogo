import * as B from '../core/babylon.js';
import { clamp, lerp, lerpAngle, wrapAngle } from '../core/MathUtil.js';
import { AnimationController } from '../core/AnimationController.js';
import { CharacterLibrary } from '../core/CharacterLibrary.js';
import { PROTAGONIST_ANIMS, PROTAGONIST_ROOT_MOTION } from './PlayerAnimations.js';
import { RIDE_POSE } from './Horse.js';
import { bus } from '../core/EventBus.js';

export const PROTAGONIST_URL = 'assets/characters/protagonist/Meshy_AI_Little_Ram_Hugbot_20261201_animated_mixamo_All_animation.glb';
export const PROTAGONIST_MOBILE_URL = 'assets/characters/protagonist/protagonist_mobile.glb';

const WALK_SPEED = 1.7, RUN_SPEED = 5.0, SNEAK_SPEED = 1.3, SWIM_SPEED = 2.0, INJURED_SPEED = 1.1, RADIUS = 0.35;

// Protagonista controlada pelo jogador. Usa apenas o modelo e as animações originais do GLB.
export class Player {
  constructor(game) {
    this.game = game; this.scene = game.scene;
    this.pos = new B.Vector3(); this.yaw = 0; this.velY = 0; this.vel = new B.Vector3(); this.grounded = true;
    this.state = 'move'; this.stateT = 0; this.moving = false; this.speed = 0;
    this.swimming = false; this.sneaking = false; this.blocking = false; this.invuln = 0;
    this.lockTarget = null; this.hitDone = false; this.queueAttack = false; this.lastAttackTime = -9;
    this.dodgeDir = new B.Vector3(); this.rootPrev = { x: 0, z: 0 }; this.emote = null;
  }

  // def: entrada do CharacterRegistry (modelo GLB + mapeamento das animações originais)
  async load(def, hd = false) {
    this.def = def;
    const lib = await this.game.characters.load(hd && def.hdModel ? def.hdModel : def.model, { rootMotion: def.rootMotion || PROTAGONIST_ROOT_MOTION });
    this.lib = lib;
    this.inst = this.game.characters.instantiate(lib, 'protagonista');
    this.root = this.inst.pivot;
    this.inst.meshes.forEach((m) => { m.receiveShadows = true; this.game.shadowCasters?.add(m, true); });
    this.anim = new AnimationController(this.inst.groups, def.anims || PROTAGONIST_ANIMS);
    this.animNames = [...this.inst.groups.keys()];
    this.rightHand = this.inst.model.getDescendants(false).find((n) => n.name.endsWith('mixamorig:RightHand'));
    // pose de montaria: as pernas recebem uma rotação adicional depois da animação original (o tronco continua animado)
    const bones = this.inst.model.getDescendants(false);
    this.rideBones = Object.entries(RIDE_POSE).map(([name, [x, y, z]]) => ({ node: bones.find((n) => n.name.endsWith('mixamorig:' + name)), q: B.Quaternion.FromEulerAngles(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180) })).filter((b) => b.node);
    this.scene.onAfterAnimationsObservable.add(() => { if (!this.riding) return; for (const b of this.rideBones) if (b.node.rotationQuaternion) b.node.rotationQuaternion.multiplyInPlace(b.q); });
    this.anim.play('idle');
    return this;
  }

  get stats() { return this.game.progression; }
  get hp() { return this.stats.hp; }

  spawn(x, z, yaw = 0) {
    const p = { x, y: 0, z }; this.game.collision.resolve(p, RADIUS + 0.2); x = p.x; z = p.z;
    this.pos.set(x, this.groundAt(x, z), z); this.yaw = yaw; this.velY = 0; this.state = 'move';
    this.root.position.copyFrom(this.pos); this.root.rotation.set(0, yaw, 0);
  }
  groundAt(x, z) { return Math.max(this.game.terrain.height(x, z), this.game.collision.surfaceHeight(x, z)); }

  setState(s) { this.state = s; this.stateT = 0; this.fallbackEnd = 0; }
  // toca a animação de uma ação; se a personagem não tiver essa animação, a ação termina sozinha (não trava)
  _act(state, opts, endState, dur = 0.6) { const ok = this.anim.play(state, opts); if (!ok) this.fallbackEnd = dur; return ok; }

  update(dt, input, camera) {
    const st = this.stats; const g = this.game;
    // montada: o cavalo controla a posição (Horse.js); aqui só a animação do tronco continua
    if (this.state === 'mounted') { this.stateT += dt; if (this.invuln > 0) this.invuln -= dt; this.anim.play('idle'); this.anim.update(dt); this.moving = g.horse?.speed > 0.3; this.speed = g.horse?.speed || 0; return; }
    this.stateT += dt; if (this.invuln > 0) this.invuln -= dt;
    if (this.fallbackEnd && this.stateT > this.fallbackEnd && this.state !== 'dead') { this.setState('move'); this.blocking = false; }
    // ---- direção desejada relativa à câmera ----
    const fwd = camera.forward(); const right = new B.Vector3(fwd.z, 0, -fwd.x);
    const mv = right.scale(input.move.x).add(fwd.scale(input.move.y));
    const mag = Math.min(1, Math.hypot(input.move.x, input.move.y));
    const canAct = this.state === 'move' && !this.swimming;
    if (input.pressed('stealth')) { this.sneaking = !this.sneaking; bus.emit('toast', this.sneaking ? 'Modo furtivo ativado' : 'Modo furtivo desativado'); }

    // ---- ações ----
    if (canAct || (this.state === 'attack' && this.stateT > 0.5)) {
      if (input.pressed('attack')) this.startAttack();
    }
    if (canAct || this.state === 'attack') {
      if (input.pressed('dodge') && st.energy >= 18) this.startDodge(mag > 0.2 ? mv.normalize() : new B.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)));
    }
    if (canAct && input.pressed('jump') && st.energy >= 12) this.startJump(mag);
    if (canAct && input.pressed('special')) this.startSpecial();
    if (input.pressed('potion')) g.inventory.useBestHeal();
    if (canAct && input.held('block')) this.startBlock();
    if (this.state === 'block' && !input.held('block')) { this.anim.release(); this.setState('move'); this.blocking = false; }

    // ---- estados ----
    let desiredSpeed = 0, dirMove = null;
    switch (this.state) {
      case 'move': {
        if (mag > 0.12) {
          dirMove = mv.normalize();
          const injured = st.hp < st.maxHp * 0.3;
          if (this.swimming) desiredSpeed = SWIM_SPEED * Math.max(0.5, mag);
          else if (this.sneaking) desiredSpeed = SNEAK_SPEED;
          else if (injured) desiredSpeed = INJURED_SPEED;
          else if (mag > 0.72 && st.energy > 1 && !this.emote) desiredSpeed = RUN_SPEED;
          else desiredSpeed = lerp(0.8, WALK_SPEED, clamp(mag / 0.72, 0, 1));
          if (desiredSpeed === RUN_SPEED) st.useEnergy(dt * 4); 
        }
        break;
      }
      case 'attack': {
        // avanço curto no começo do golpe e impacto no quadro do soco
        if (this.stateT < 0.25) dirMove = new B.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), desiredSpeed = 1.4;
        if (!this.hitDone && this.stateT >= 0.36) { this.hitDone = true; g.combat.playerStrike(this); }
        break;
      }
      case 'dodge':
        // personagens cuja esquiva original não avança usam um impulso curto na direção escolhida
        if (this.def?.dodgeDash) { if (this.stateT < 0.42) { dirMove = this.dodgeDir; desiredSpeed = this.def.dodgeDash; } }
        else this._applyRootMotion('dodge', this.dodgeDir);
        break;
      case 'special': {
        this._applyRootMotion('push', new B.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)));
        if (!this.hitDone && this.stateT >= 0.55) { this.hitDone = true; g.combat.specialStrike(this); }
        break;
      }
      case 'jump': dirMove = new B.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); desiredSpeed = this.jumpSpeed; break;
      case 'hit': case 'action': case 'standup': case 'dead': case 'talk': break;
      case 'block': st.regenBlocked = true; break;
    }

    // ---- velocidade e rotação ----
    const accel = this.state === 'move' ? 10 : 6;
    const targetVel = dirMove ? dirMove.scale(desiredSpeed) : B.Vector3.Zero();
    this.vel = B.Vector3.Lerp(this.vel, targetVel, Math.min(1, dt * accel));
    if (this.state === 'move' && dirMove) this.yaw = lerpAngle(this.yaw, Math.atan2(dirMove.x, dirMove.z), Math.min(1, dt * 10));
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    this.moving = this.speed > 0.3;

    // ---- deslocamento com colisões ----
    const next = this.pos.add(this.vel.scale(dt));
    const curG = this.groundAt(this.pos.x, this.pos.z), nG = this.groundAt(next.x, next.z);
    const slope = g.terrain.slope(next.x, next.z);
    const surface = g.collision.surfaceHeight(next.x, next.z) > -Infinity;
    if (!surface && slope > 0.55 && nG > curG + 0.04 && !this.swimming) { next.x = this.pos.x; next.z = this.pos.z; } // íngreme demais
    if (!g.terrain.inBounds(next.x, next.z)) { next.x = this.pos.x; next.z = this.pos.z; }
    g.collision.resolve(next, RADIUS, { feetY: this.pos.y, ignoreLow: this.state === 'jump' });
    this.pos.x = next.x; this.pos.z = next.z;

    // ---- chão, gravidade e água ----
    const ground = this.groundAt(this.pos.x, this.pos.z);
    const wl = g.terrain.waterLevel(this.pos.x, this.pos.z);
    const depth = isNaN(wl) ? 0 : wl - ground;
    const wasSwimming = this.swimming;
    this.swimming = depth > 1.15 && this.state !== 'dead';
    if (this.swimming) {
      const moving = this.speed > 0.4; const targetY = wl - (moving ? 0.5 : 1.38);
      this.pos.y = lerp(this.pos.y, targetY, Math.min(1, dt * 5)); this.velY = 0; this.grounded = false;
      st.useEnergy(dt * (moving ? 2 : 0.6)); if (st.energy <= 0) st.damage(dt * 3);
      if (!wasSwimming) { this.setState('move'); this.sneaking = false; bus.emit('sfx', 'splash'); }
    } else {
      if (this.pos.y > ground + 0.05) { this.velY -= 24 * dt; this.pos.y += this.velY * dt; this.grounded = false; }
      if (this.pos.y <= ground + 0.05) { if (!this.grounded && this.velY < -14) st.damage(Math.round((-this.velY - 14) * 4)); this.pos.y = ground; this.velY = 0; this.grounded = true; }
      if (this.pos.y > ground + 0.05 && this.pos.y - ground < 0.6 && this.grounded) this.pos.y = ground; // descer degraus
    }

    // ---- animação de locomoção ----
    if (this.state === 'move') this._locomotionAnim(st);
    this.anim.update(dt);
    this.root.position.copyFrom(this.pos);
    this.root.rotation.y = this.yaw;
    if (this.state === 'move' && !this.swimming && this.speed < 0.3 && !this.blocking) st.regenBlocked = false;
  }

  _locomotionAnim(st) {
    const a = this.anim; const sp = this.speed;
    if (this.swimming) { a.play(sp > 0.4 ? 'swim' : 'swimIdle'); return; }
    if (sp < 0.3) { a.play(this.emote === 'strut' ? 'idle' : 'idle'); return; }
    if (this.emote === 'strut' && sp < 2.5) { a.play('strut', { speed: clamp(sp / 1.6, 0.6, 1.4) }); return; }
    if (this.sneaking) { a.play('sneak', { speed: clamp(sp / SNEAK_SPEED, 0.6, 1.3) }); return; }
    if (st.hp < st.maxHp * 0.3 && sp < 2) { a.play('injured'); return; }
    if (sp > 3.2) { a.play('run', { speed: clamp(sp / RUN_SPEED, 0.8, 1.2) }); return; }
    const spear = this.game.inventory?.weaponType() === 'spear';
    a.play(spear ? 'spearWalk' : 'walk', { speed: clamp(sp / WALK_SPEED, 0.6, 1.35) });
  }

  // Aplica o deslocamento de raiz original da animação (extraído do GLB) na direção da ação
  _applyRootMotion(state, dir) {
    const d = this.anim.def(state); const curve = d && this.lib.rootCurves[d.anim]; if (!curve) return;
    const r = CharacterLibrary.sampleRoot(curve, this.anim.frame());
    const dz = r.z - this.rootPrev.z; this.rootPrev = r;
    if (dz > 0) this.vel.set(0, 0, 0), this.pos.addInPlace(dir.scale(dz));
  }

  startAttack() {
    const st = this.stats; if (st.energy < 6) { bus.emit('toast', 'Sem energia!'); return; }
    st.useEnergy(6);
    // mira automática no inimigo mais próximo à frente (conforto no celular)
    const t = this.game.enemies?.nearestTarget(this.pos, 4.5, this.yaw);
    if (t) this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
    this.setState('attack'); this.hitDone = false; this.blocking = false;
    bus.emit('sfx', 'swing');
    this._act('attack', { restart: true, onEnd: () => { if (this.state === 'attack') this.setState('move'); } });
  }
  // Ataque especial: onda de choque em cone com a animação original Push_Forward_and_Stop
  startSpecial() {
    const st = this.stats; const now = performance.now();
    if (now < (this.specialReady || 0)) { bus.emit('toast', `Ataque especial em ${Math.ceil((this.specialReady - now) / 1000)} s`); return; }
    if (st.energy < 35) { bus.emit('toast', 'Energia insuficiente para o ataque especial'); return; }
    if (!this.anim.has('push')) return;
    st.useEnergy(35); this.specialReady = now + 6000;
    const t = this.game.enemies?.nearestTarget(this.pos, 6, this.yaw); if (t) this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
    this.setState('special'); this.hitDone = false; this.rootPrev = { x: 0, z: 0 }; this.blocking = false;
    bus.emit('sfx', 'swing');
    this._act('push', { restart: true, speed: 1.6, onEnd: () => { if (this.state === 'special') this.setState('move'); } });
  }
  startDodge(dir) {
    this.stats.useEnergy(18); this.dodgeDir = dir.clone(); this.yaw = Math.atan2(dir.x, dir.z);
    this.setState('dodge'); this.invuln = 0.75; this.blocking = false; this.rootPrev = { x: 0, z: 0 };
    bus.emit('sfx', 'dodge');
    this._act('dodge', { restart: true, onEnd: () => { if (this.state === 'dodge') this.setState('move'); } });
  }
  startJump(mag) {
    this.stats.useEnergy(12); this.jumpSpeed = Math.max(2.6, this.speed);
    this.setState('jump'); bus.emit('sfx', 'jump');
    this._act('jump', { restart: true, onEnd: () => { if (this.state === 'jump') this.setState('move'); } });
  }
  startBlock() {
    this.setState('block'); this.blocking = true;
    this.anim.play('block', { restart: true });
    setTimeout(() => { if (this.state === 'block') this.anim.hold(0.42); }, 260);
  }
  // Ação contextual com animação original (pegar item, colher). onDone ao final.
  doAction(kind, onDone) {
    if (this.state !== 'move' || this.swimming) return false;
    this.setState('action'); this.vel.set(0, 0, 0);
    const ok = this.anim.play(kind, { restart: true, onEnd: () => { this.setState('move'); onDone?.(); } });
    if (!ok) { this.setState('move'); onDone?.(); }
    return true;
  }
  faceTowards(x, z) { this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z); }

  takeHit(amount, from) {
    if (this.state === 'dead' || this.invuln > 0) return 0;
    const st = this.stats;
    if (this.blocking && from) {
      const toAtt = Math.atan2(from.x - this.pos.x, from.z - this.pos.z);
      if (Math.abs(wrapAngle(toAtt - this.yaw)) < 1.4 && st.energy > 0) { st.useEnergy(amount * 0.8); bus.emit('sfx', 'block'); amount *= 0.2; }
    }
    const dealt = st.damage(amount);
    this.game.camera.shake = Math.min(1, amount / 20); this.game.gamepad?.rumble(Math.min(1, 0.3 + amount / 30), 160);
    if (st.hp <= 0) { if (this.riding) this.game.horse?.dismount(true); this.knockout(); return dealt; }
    if (this.riding) return dealt; // montada: sem cambalear
    if (!this.blocking && amount >= 6 && this.state !== 'dodge') {
      this.setState('hit'); this.vel.set(0, 0, 0); this.invuln = 0.35;
      const hd = this.anim.def('hit'); const hg = hd && this.anim.groups.get(hd.anim);
      this._act('hit', { restart: true, to: hd?.cut != null && hg ? hg.from + hd.cut : undefined, onEnd: () => { if (this.state === 'hit') this.setState('move'); } }, null, 0.5);
    }
    return dealt;
  }
  knockout() {
    this.setState('dead'); this.blocking = false; this.vel.set(0, 0, 0);
    this.anim.play('knockout', { restart: true });
    bus.emit('player:knockout');
  }
  reviveAt(x, z, yaw) {
    this.spawn(x, z, yaw); this.setState('standup'); this.invuln = 3;
    this._act('standUp', { restart: true, fade: 0.01, onEnd: () => { this.setState('move'); } });
  }
  serialize() { return { x: this.pos.x, z: this.pos.z, yaw: this.yaw, sneaking: this.sneaking }; }
}
