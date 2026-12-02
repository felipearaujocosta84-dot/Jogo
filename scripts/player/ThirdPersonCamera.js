import * as B from '../core/babylon.js';
import { clamp, lerp, lerpAngle } from '../core/MathUtil.js';

// Câmera em terceira pessoa: orbita a protagonista, segue com suavização, evita atravessar terreno e prédios
// e se realinha atrás dela quando o jogador anda sem mexer na câmera.
export class ThirdPersonCamera {
  constructor(scene, terrain, collision, settings) {
    this.scene = scene; this.terrain = terrain; this.collision = collision; this.settings = settings;
    this.cam = new B.TargetCamera('cam', new B.Vector3(0, 10, -10), scene);
    this.cam.minZ = 0.15; this.cam.fov = 0.95;
    this.yaw = 0; this.pitch = 0.32; this.dist = settings.get('cameraDistance'); this.curDist = this.dist;
    this.target = new B.Vector3(); this.idleLook = 0; this.shake = 0;
    scene.activeCamera = this.cam;
  }
  setMaxZ(v) { this.cam.maxZ = v; }
  update(dt, player, look, zoom) {
    const sens = 0.0055 * this.settings.get('sensitivity');
    const inv = this.settings.get('invertY') ? -1 : 1;
    if (look.dx || look.dy) this.idleLook = 0; else this.idleLook += dt;
    this.yaw += look.dx * sens; this.pitch = clamp(this.pitch + look.dy * sens * 0.8 * inv, -0.25, 1.15);
    if (zoom) this.dist = clamp(this.dist + zoom * 0.6, 2.5, 9);
    const riding = !!player.riding; const gallop = riding && player.speed > 7;
    // realinha atrás da personagem ao andar
    if (player.moving && this.idleLook > (riding ? 0.8 : 1.2) && !player.lockOn) this.yaw = lerpAngle(this.yaw, player.yaw, Math.min(1, dt * (riding ? 1.6 : 0.9)));
    if (player.lockTarget) this.yaw = lerpAngle(this.yaw, Math.atan2(player.lockTarget.x - player.pos.x, player.lockTarget.z - player.pos.z), Math.min(1, dt * 2.5));
    // montada: câmera mais alta e mais afastada (o cavalo ocupa a tela), um pouco mais aberta no galope
    const desired = player.pos.add(new B.Vector3(0, player.swimming ? 0.9 : riding ? 1.55 : 1.35, 0));
    this.riderK = (this.riderK || 0) + ((riding ? 1 : 0) - (this.riderK || 0)) * Math.min(1, dt * 3);
    this.target = B.Vector3.Lerp(this.target, desired, Math.min(1, dt * 12));
    if (B.Vector3.DistanceSquared(this.target, desired) > 25) this.target.copyFrom(desired);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const dir = new B.Vector3(Math.sin(this.yaw) * cp, -sp, Math.cos(this.yaw) * cp);
    // colisão da câmera: avança do alvo até a distância desejada
    const want = this.dist * (1 + this.riderK * 0.45);
    let free = want; const step = 0.25;
    for (let d = 0.6; d <= want; d += step) {
      const p = this.target.subtract(dir.scale(d));
      if (p.y < this.terrain.height(p.x, p.z) + 0.35 || this.collision.blocked(p.x, p.z, 0.55, p.y)) { free = Math.max(0.8, d - step); break; }
    }
    this.curDist = free < this.curDist ? lerp(this.curDist, free, Math.min(1, dt * 20)) : lerp(this.curDist, free, Math.min(1, dt * 3));
    const pos = this.target.subtract(dir.scale(this.curDist));
    const gh = this.terrain.height(pos.x, pos.z) + 0.3; if (pos.y < gh) pos.y = gh;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3); pos.x += (Math.random() - 0.5) * this.shake * 0.3; pos.y += (Math.random() - 0.5) * this.shake * 0.3; }
    this.cam.position.copyFrom(pos);
    this.cam.setTarget(this.target);
    const aspect = this.scene.getEngine().getAspectRatio(this.cam);
    this.fovK = (this.fovK || 0) + ((gallop ? 1 : 0) - (this.fovK || 0)) * Math.min(1, dt * 2);
    this.cam.fov = (aspect < 1 ? 1.2 : 0.95) + this.fovK * 0.1;
  }
  forward() { return new B.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
}
