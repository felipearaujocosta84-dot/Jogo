import * as B from '../core/babylon.js';
import { AnimationController } from '../core/AnimationController.js';
import { lerpAngle, wrapAngle, clamp } from '../core/MathUtil.js';
import { MONSTER_MODELS } from './EnemyData.js';
import { bus } from '../core/EventBus.js';

// Inimigo com IA: permanece na sua área, patrulha, detecta, persegue, ataca (com as animações originais
// do modelo quando existem), defende, esquiva, recebe dano, morre e volta à origem quando perde a protagonista.
export class Enemy {
  constructor(game, lib, type, def, home, id) {
    this.game = game; this.type = type; this.def = def; this.home = home; this.id = id;
    this.model = MONSTER_MODELS[def.model];
    const tint = def.tint || null;
    this.inst = game.characters.instantiate(lib, `enemy_${id}`, tint ? { tint, variantKey: 'enemy_' + type } : {});
    this.inst.pivot.scaling.setAll(def.scale);
    this.inst.meshes.forEach((m) => game.shadowCasters?.add(m));
    this.anim = new AnimationController(this.inst.groups, this.model.anims);
    this.maxHp = def.hp; this.hp = def.hp; this.pos = new B.Vector3(home.x, 0, home.z); this.yaw = Math.random() * 6.28;
    this.state = 'idle'; this.t = 0; this.cd = 1; this.defendT = 0; this.alive = true; this.wander = null; this.summoned = false; this.taunted = false;
    this.pos.y = game.terrain.height(this.pos.x, this.pos.z);
    this.anim.play('idle');
    // aviso no chão antes de golpes sem animação (cogumelos) e golpes de área (pisão do Tirano)
    this.aura = B.MeshBuilder.CreateDisc(`aura_${id}`, { radius: 1, tessellation: 28 }, game.scene);
    this.aura.rotation.x = Math.PI / 2; this.aura.material = game.enemies.auraMat; this.aura.isPickable = false; this.aura.setEnabled(false);
    // escudo mágico só para quem não tem animação de defesa
    if (!this.anim.has('block')) {
      this.shield = B.MeshBuilder.CreateSphere(`shield_${id}`, { diameter: 1.9, segments: 8 }, game.scene);
      this.shield.material = game.enemies.shieldMat; this.shield.isPickable = false; this.shield.setEnabled(false); this.shield.parent = this.inst.pivot; this.shield.position.y = 0.6;
    }
    this.inst.pivot.position.copyFrom(this.pos);
  }
  get name() { return this.camp?.title || this.def.name; }
  dispose() { this.inst.meshes.forEach((m) => this.game.shadowCasters?.remove(m)); this.inst.dispose(); this.aura.dispose(); }
  setState(s) { this.state = s; this.t = 0; }

  update(dt, player) {
    const g = this.game; this.t += dt; this.cd -= dt; if (this.defendT > 0) this.defendT -= dt;
    this.shield?.setEnabled(this.defendT > 0);
    const d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    const fromHome = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
    const detect = this.def.detect * (player.sneaking ? 0.45 : 1) * (g.dayNight.isNight ? 0.85 : 1);
    const playerOk = player.state !== 'dead' && !player.swimming;
    let speed = 0, dir = null, animLocked = false;
    switch (this.state) {
      case 'idle': case 'patrol': {
        if (playerOk && d < detect) { this.alert(); break; }
        if (!this.wander || this.t > 7) { const a = Math.random() * 6.28, r = Math.random() * this.home.r; this.wander = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; this.t = Math.random() * 3; }
        const wd = Math.hypot(this.wander.x - this.pos.x, this.wander.z - this.pos.z);
        if (wd > 0.8 && this.t > 2.5) { dir = { x: (this.wander.x - this.pos.x) / wd, z: (this.wander.z - this.pos.z) / wd }; speed = 1.3; }
        break;
      }
      case 'taunt': animLocked = true; this.faceTo(player.pos, dt * 4); break;
      case 'alert': this.faceTo(player.pos, dt * 8); if (this.t > 0.45) this.setState('chase'); break;
      case 'chase': {
        if (!playerOk || fromHome > this.def.leash || d > detect * 2.2) { this.setState('return'); break; }
        if (this.cd <= 0 && d <= this.def.range * 0.9) { this.startAttack(d); break; }
        if (d > this.def.range * 0.65) { dir = { x: (player.pos.x - this.pos.x) / d, z: (player.pos.z - this.pos.z) / d }; speed = this.def.speed; }
        else this.faceTo(player.pos, dt * 8);
        break;
      }
      case 'windup': { // golpe de esporos (cogumelos)
        this.faceTo(player.pos, dt * 5);
        const k = this.t / this.def.windup; this.aura.scaling.setAll((0.3 + k * 0.7) * this.def.range); this.aura.material.alpha = 0.25 + k * 0.4;
        if (this.t >= this.def.windup) this.sporeStrike(player, d);
        break;
      }
      case 'attack': { // golpe com animação original
        animLocked = true; const atk = this.atk;
        if (this.t < atk.dur * 0.25) this.faceTo(player.pos, dt * 6);
        if (atk.aoe) { const k = clamp(this.t / (atk.hits[0] * atk.dur), 0, 1); this.aura.setEnabled(k < 1); this.aura.scaling.setAll(atk.range * (0.3 + 0.7 * k)); this.aura.material.alpha = 0.2 + 0.4 * k; }
        while (this.hitIdx < atk.hits.length && this.t >= atk.hits[this.hitIdx] * atk.dur) { this.hitIdx++; this.applyHit(player, atk); }
        if (this.t >= atk.dur - 0.05) { this.setState('recover'); this.anim.play('idle'); }
        break;
      }
      case 'recover': if (this.t > (this.def.attacks ? 0.35 : 0.6)) this.setState('chase'); break;
      case 'stagger': case 'block': case 'dodge': animLocked = true; break;
      case 'return': {
        if (fromHome < 1.5) { this.setState('idle'); this.taunted = false; break; }
        dir = { x: (this.home.x - this.pos.x) / fromHome, z: (this.home.z - this.pos.z) / fromHome }; speed = 2.6;
        this.hp = Math.min(this.maxHp, this.hp + dt * this.maxHp * 0.15);
        if (playerOk && d < detect * 0.6 && fromHome < this.def.leash * 0.6) this.setState('chase');
        break;
      }
      case 'dead': {
        this.anim.update(dt);
        const hasDeath = this.anim.has('death'); const start = hasDeath ? this.anim.duration('death') + 1.2 : 0;
        const k = clamp((this.t - start) / 1.2, 0, 1);
        if (!hasDeath || this.t > start) { this.inst.pivot.position.y = this.pos.y - k * 0.6; if (!hasDeath) this.inst.pivot.scaling.setAll(this.def.scale * (1 - k * 0.9)); }
        if (k >= 1) this.inst.pivot.setEnabled(false);
        return;
      }
    }
    if (!['windup', 'attack'].includes(this.state)) this.aura.setEnabled(false);
    if (dir) {
      this.yaw = lerpAngle(this.yaw, Math.atan2(dir.x, dir.z), Math.min(1, dt * 8));
      const p = { x: this.pos.x + dir.x * speed * dt, y: this.pos.y, z: this.pos.z + dir.z * speed * dt };
      g.collision.resolve(p, 0.4 * this.def.scale, { feetY: this.pos.y });
      if (isNaN(g.terrain.waterLevel(p.x, p.z)) && g.terrain.slope(p.x, p.z) < 0.5) { this.pos.x = p.x; this.pos.z = p.z; }
    }
    this.pos.y = g.terrain.height(this.pos.x, this.pos.z);
    if (!animLocked && this.state !== 'stagger') {
      if (speed > 2.5) this.anim.play('run', { speed: speed / 4.2 });
      else if (speed > 0.3) this.anim.play('walk', { speed: speed / 1.3 });
      else this.anim.play('idle');
    }
    this.anim.update(dt);
    this.inst.pivot.position.copyFrom(this.pos); this.inst.pivot.rotation.y = this.yaw;
    this.aura.position.set(this.pos.x, this.pos.y + 0.08, this.pos.z);
  }
  faceTo(p, k) { this.yaw = lerpAngle(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z), Math.min(1, k)); }

  alert() {
    bus.emit('sfx', 'alert');
    if (this.def.taunt && !this.taunted && this.anim.has('taunt')) {
      this.taunted = true; this.setState('taunt'); bus.emit('toast', `⚠️ ${this.name} desperta!`);
      this.anim.play('taunt', { restart: true, onEnd: () => { if (this.state === 'taunt') this.setState('chase'); } });
      return;
    }
    this.setState('alert');
  }
  startAttack(d) {
    if (!this.def.attacks) { this.setState('windup'); this.aura.setEnabled(true); return; }
    // escolhe um golpe compatível com a distância (pisão em área quando a protagonista está perto e a vida baixa)
    const opts = this.def.attacks.filter((a) => d <= a.range && this.anim.has(a.state));
    if (!opts.length) { this.cd = 0.3; return; }
    let atk = opts[Math.floor(Math.random() * opts.length)];
    const stomp = opts.find((a) => a.aoe); if (stomp && this.hp < this.maxHp * 0.6 && Math.random() < 0.45) atk = stomp;
    this.atk = { ...atk, dur: this.anim.duration(atk.state) }; this.hitIdx = 0;
    this.setState('attack'); this.anim.play(atk.state, { restart: true });
    bus.emit('sfx', 'swing');
  }
  applyHit(player, atk) {
    const d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    const front = Math.abs(wrapAngle(Math.atan2(player.pos.x - this.pos.x, player.pos.z - this.pos.z) - this.yaw)) < 1.2;
    if (atk.aoe) { this.game.effects.spores(this.pos.add(new B.Vector3(0, 0.3, 0)), atk.range * 0.6); this.game.camera.shake = 0.8; bus.emit('sfx', 'thunder'); }
    if (d <= atk.range + 0.3 && (front || atk.aoe)) player.takeHit(this.def.dmg * atk.mult * (0.85 + Math.random() * 0.3), this.pos);
    this.cd = this.def.cooldown * (0.7 + Math.random() * 0.6);
  }
  sporeStrike(player, d) {
    const g = this.game; this.aura.setEnabled(false);
    g.effects.spores(this.pos.add(new B.Vector3(0, 0.8, 0)), this.def.range);
    bus.emit('sfx', 'spore');
    if (d <= this.def.range + 0.3) player.takeHit(this.def.dmg * (0.85 + Math.random() * 0.3), this.pos);
    if (this.def.summon && !this.summoned && this.hp < this.maxHp * 0.5) { this.summoned = true; g.enemies.summon(this, this.def.summon, 2); bus.emit('toast', `${this.name} invoca ajudantes!`); }
    this.cd = this.def.cooldown * (0.8 + Math.random() * 0.4); this.setState('recover');
  }
  takeHit(dmg, from, crit) {
    if (!this.alive) return 0;
    const facing = Math.abs(wrapAngle(Math.atan2(from.x - this.pos.x, from.z - this.pos.z) - this.yaw)) < 1.3;
    const free = !['attack', 'windup', 'taunt'].includes(this.state);
    // esquiva (animação original) ou defesa
    if (free && facing && this.def.dodgeChance && Math.random() < this.def.dodgeChance && this.anim.has('dodge')) {
      this.setState('dodge'); this.anim.play('dodge', { restart: true, onEnd: () => { if (this.state === 'dodge') this.setState('chase'); } });
      this.game.effects.text(this.pos.add(new B.Vector3(0, 1.8 * this.def.scale, 0)), 'Esquivou!', 'blocked'); return 0;
    }
    if (this.defendT <= 0 && free && facing && Math.random() < this.def.defendChance) {
      this.defendT = 1.0;
      if (this.anim.has('block')) { this.setState('block'); this.anim.play('block', { restart: true, onEnd: () => { if (this.state === 'block') this.setState('chase'); } }); }
    }
    let blocked = false; if (this.defendT > 0 && facing) { dmg *= 0.3; blocked = true; }
    dmg = Math.round(dmg); this.hp -= dmg;
    const head = this.pos.add(new B.Vector3(0, 1.4 * this.def.scale, 0));
    this.game.effects.hit(head); this.game.effects.text(head, blocked ? `🛡 ${dmg}` : crit ? `${dmg}!` : `${dmg}`, blocked ? 'blocked' : crit ? 'crit' : '');
    bus.emit('sfx', blocked ? 'block' : 'hit');
    if (this.hp <= 0) { this.die(); return dmg; }
    if (this.def.summon && this.def.attacks && !this.summoned && this.hp < this.maxHp * 0.5) { this.summoned = true; this.game.enemies.summon(this, this.def.summon, 2); bus.emit('toast', `${this.name} chama reforços!`); }
    if (['idle', 'patrol', 'return', 'alert'].includes(this.state)) this.setState('chase');
    if (crit && !this.def.boss && free && this.anim.play('stagger', { restart: true })) { this.setState('stagger'); this.aura.setEnabled(false); setTimeout(() => { if (this.state === 'stagger') this.setState('chase'); }, 900); }
    return dmg;
  }
  die() {
    this.alive = false; this.setState('dead'); this.aura.setEnabled(false); this.shield?.setEnabled(false);
    if (this.anim.has('death')) this.anim.play('death', { restart: true });
    else this.anim.stopAll();
    this.game.effects.spores(this.pos.add(new B.Vector3(0, 0.6, 0)), 1.5);
    bus.emit('enemy:killed', { enemy: this, type: this.type });
  }
}
