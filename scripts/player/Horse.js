import * as B from '../core/babylon.js';
import { AnimationController } from '../core/AnimationController.js';
import { clamp, lerp, lerpAngle, wrapAngle } from '../core/MathUtil.js';
import { bus } from '../core/EventBus.js';

// =================================================================================================
// Cavalo (Warhorse Lite, Literock Studios) — principal meio de locomoção.
// Animações ORIGINAIS do GLB (verificadas no arquivo, todas "no lugar"): idle_loop, walk_loop, canter_loop, rear.
// O arquivo não tem trote nem galope separados:
//   passo  = walk_loop (1,0×)        ~2,3 m/s
//   trote  = walk_loop acelerado     ~4,8 m/s (mesma animação em ritmo mais rápido)
//   galope = canter_loop             ~10,5 m/s (gasta energia; sem energia volta ao trote)
//   empinar = rear (botão de pular)
// A cavaleira é posicionada no osso "saddle_socket" do esqueleto do cavalo.
// =================================================================================================
export const HORSE_URL = 'assets/mounts/warhorse/warhorse_mobile.glb';
export const HORSE_HD_URL = 'assets/mounts/warhorse/source/Warhorse_Lite.glb';
export const HORSE_ANIMS = {
  idle: { anim: 'idle_loop', loop: true, fade: 0.3 },
  walk: { anim: 'walk_loop', loop: true, fade: 0.3 },
  trot: { anim: 'walk_loop', loop: true, speed: 1.8, fade: 0.25 },
  gallop: { anim: 'canter_loop', loop: true, fade: 0.25 },
  rear: { anim: 'rear', loop: false, fade: 0.15 }
};
const GAITS = { walk: 2.3, trot: 4.8, gallop: 10.5 };
// pose de montaria da protagonista: rotações adicionais (graus) aplicadas às pernas depois da animação original
export const RIDE_POSE = { LeftUpLeg: [-35, 0, -50], RightUpLeg: [-35, 0, 50], LeftLeg: [75, 0, 0], RightLeg: [75, 0, 0] };
const SEAT_DY = -0.85; // altura do quadril da protagonista em relação ao osso da sela

export class Horse {
  constructor(game) {
    this.game = game; this.pos = new B.Vector3(); this.yaw = 0; this.speed = 0; this.pitch = 0;
    this.mounted = false; this.coming = false; this.gait = 'idle'; this.rearing = false; this.loaded = false;
  }
  async load() {
    const g = this.game;
    const lib = await g.characters.load(g.settings.get('hdModels') ? HORSE_HD_URL : HORSE_URL);
    this.inst = g.characters.instantiate(lib, 'cavalo');
    this.root = this.inst.pivot;
    this.inst.meshes.forEach((m) => { m.receiveShadows = true; g.shadowCasters?.add(m); });
    this.anim = new AnimationController(this.inst.groups, HORSE_ANIMS);
    this.socket = this.inst.model.getDescendants(false).find((n) => n.name.endsWith('saddle_socket'));
    this.anim.play('idle'); this.loaded = true;
    return this;
  }
  place(x, z, yaw = 0) {
    this.pos.set(x, this.game.terrain.height(x, z), z); this.yaw = yaw; this.speed = 0;
    this.root.position.copyFrom(this.pos); this.root.rotation.y = yaw;
  }
  dist(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }

  // ---------- montar / desmontar / chamar ----------
  mount() {
    const g = this.game, p = g.player; if (this.mounted || !this.loaded) return;
    if (p.state !== 'move' || p.swimming) return;
    this.mounted = true; this.coming = false; p.riding = true; p.sneaking = false; p.blocking = false; p.vel.set(0, 0, 0);
    p.setState('mounted'); p.anim.play('idle', { fade: 0.2 });
    g.effects.glow(this.pos.add(new B.Vector3(0, 1.6, 0)), 25); bus.emit('sfx', 'jump'); bus.emit('toast', '🐴 Montada — empurre o joystick até o fim para galopar');
    if (g.camera) g.camera.yaw = this.yaw;
  }
  dismount(silent) {
    const g = this.game, p = g.player; if (!this.mounted) return;
    this.mounted = false; p.riding = false; this.speed = 0; this.gait = 'idle'; this.anim.play('idle');
    // desce pelo lado esquerdo (ou direito, se bloqueado)
    const side = (s) => ({ x: this.pos.x + Math.cos(this.yaw) * 1.5 * s, z: this.pos.z - Math.sin(this.yaw) * 1.5 * s });
    let spot = side(-1); if (g.collision.blocked(spot.x, spot.z, 0.4) || !isNaN(g.terrain.waterLevel(spot.x, spot.z))) spot = side(1);
    p.spawn(spot.x, spot.z, this.yaw); p.setState('move');
    if (!silent) bus.emit('sfx', 'jump');
  }
  call() {
    if (this.mounted) return;
    const p = this.game.player.pos; const d = this.dist(p);
    if (d < 5) { bus.emit('toast', '🐴 O cavalo já está ao seu lado'); return; }
    // muito longe: o cavalo aparece a uma distância próxima (como um assobio que ele ouve de longe)
    if (d > 260) { const a = Math.random() * 6.28; this.place(p.x + Math.cos(a) * 45, p.z + Math.sin(a) * 45, 0); }
    this.coming = true; bus.emit('toast', '🐴 Você assobiou — o cavalo está vindo'); bus.emit('sfx', 'alert');
  }
  // ação única de contexto (botão 🐴 / D-pad ↑): desmontar, montar ou chamar
  action() {
    if (this.mounted) this.dismount();
    else if (this.dist(this.game.player.pos) < 4) this.mount();
    else this.call();
  }

  // ---------- movimento ----------
  update(dt, input, camera) {
    if (!this.loaded) return;
    const g = this.game; let desired = 0, dir = null;
    if (this.mounted) {
      const st = g.progression;
      if (input.pressed('interact')) { this.dismount(); return; }
      if (input.pressed('jump') && !this.rearing && this.speed < 6) {
        this.rearing = true; this.speed = 0; bus.emit('sfx', 'alert');
        this.anim.play('rear', { restart: true, onEnd: () => { this.rearing = false; } });
      }
      const fwd = camera.forward(); const right = new B.Vector3(fwd.z, 0, -fwd.x);
      const mv = right.scale(input.move.x).add(fwd.scale(input.move.y)); const mag = Math.min(1, Math.hypot(input.move.x, input.move.y));
      if (mag > 0.15 && !this.rearing) {
        dir = mv.normalize();
        this.gait = mag > 0.85 && st.energy > 2 ? 'gallop' : mag > 0.55 ? 'trot' : 'walk';
        desired = GAITS[this.gait] * (this.gait === 'walk' ? clamp(mag / 0.55, 0.6, 1) : 1);
        if (this.gait === 'gallop') st.useEnergy(dt * 3.5);
      }
    } else if (this.coming) {
      const p = g.player.pos; const d = this.dist(p);
      if (d < 3.5) { this.coming = false; bus.emit('toast', '🐴 Seu cavalo chegou'); }
      else { dir = new B.Vector3(p.x - this.pos.x, 0, p.z - this.pos.z).normalize(); this.gait = d > 25 ? 'gallop' : 'trot'; desired = GAITS[this.gait]; }
    }
    // curva limitada (cavalo não gira no lugar) e aceleração suave
    if (dir) {
      const target = Math.atan2(dir.x, dir.z); const diff = wrapAngle(target - this.yaw);
      const rate = this.speed > 7 ? 1.9 : this.speed > 3 ? 2.6 : 3.2;
      this.yaw += clamp(diff, -rate * dt, rate * dt);
      if (Math.abs(diff) > 2.2 && this.speed > 4) desired *= 0.5; // desacelera em curvas fechadas
    }
    this.speed = lerp(this.speed, desired, Math.min(1, dt * (desired > this.speed ? 1.6 : 3.2)));
    if (this.speed < 0.05 && !dir) this.speed = 0;
    if (this.speed > 0.01) {
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      const next = { x: this.pos.x + fx * this.speed * dt, y: this.pos.y, z: this.pos.z + fz * this.speed * dt };
      const ground = (x, z) => Math.max(g.terrain.height(x, z), g.collision.surfaceHeight(x, z));
      const nose = { x: next.x + fx * 1.2, z: next.z + fz * 1.2 };
      const wl = g.terrain.waterLevel(nose.x, nose.z); const deep = !isNaN(wl) && wl - g.terrain.height(nose.x, nose.z) > 1.0;
      const steep = g.collision.surfaceHeight(nose.x, nose.z) === -Infinity && g.terrain.slope(nose.x, nose.z) > 0.5 && ground(nose.x, nose.z) > this.pos.y + 0.05;
      const blockedNose = g.collision.blocked(nose.x, nose.z, 0.5, this.pos.y + 0.8);
      if (deep || steep || blockedNose || !g.terrain.inBounds(next.x, next.z)) { this.speed *= 0.2; if (this.mounted && (deep || blockedNose)) this.speed = 0; }
      else {
        g.collision.resolve(next, 0.75, { feetY: this.pos.y, height: 2 });
        this.pos.x = next.x; this.pos.z = next.z;
      }
    }
    // altura do chão e inclinação do corpo conforme o terreno
    const gh = Math.max(g.terrain.height(this.pos.x, this.pos.z), g.collision.surfaceHeight(this.pos.x, this.pos.z));
    this.pos.y = lerp(this.pos.y, gh, Math.min(1, dt * 12));
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const hf = g.terrain.height(this.pos.x + fx * 1.1, this.pos.z + fz * 1.1), hb = g.terrain.height(this.pos.x - fx * 1.1, this.pos.z - fz * 1.1);
    this.pitch = lerp(this.pitch, clamp(Math.atan2(hb - hf, 2.2), -0.35, 0.35), Math.min(1, dt * 6));
    // animação pela velocidade real
    if (!this.rearing) {
      if (this.speed < 0.3) this.anim.play('idle');
      else if (this.speed < 3.4) this.anim.play('walk', { speed: clamp(this.speed / GAITS.walk, 0.6, 1.3) });
      else if (this.speed < 7.5) this.anim.play('trot', { speed: clamp(this.speed / GAITS.trot * 1.8, 1.2, 2.1) });
      else this.anim.play('gallop', { speed: clamp(this.speed / GAITS.gallop, 0.8, 1.2) });
    }
    this.anim.update(dt);
    this.root.position.copyFrom(this.pos); this.root.rotation.set(this.pitch, this.yaw, 0);
    if (this.mounted) this._seatRider();
  }
  // posiciona a protagonista sobre o osso da sela
  _seatRider() {
    const p = this.game.player; this.root.computeWorldMatrix(true); this.socket.computeWorldMatrix(true);
    const s = this.socket.getAbsolutePosition();
    p.pos.set(s.x, s.y + (p.def?.seatDy ?? SEAT_DY), s.z); p.yaw = this.yaw;
    p.root.position.copyFrom(p.pos); p.root.rotation.set(this.pitch * 0.6, this.yaw, 0);
  }
  serialize() { return { x: this.pos.x, z: this.pos.z, yaw: this.yaw, mounted: this.mounted }; }
}
