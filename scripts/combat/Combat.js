import { wrapAngle } from '../core/MathUtil.js';
import { bus } from '../core/EventBus.js';

// Regras de combate: alcance, arco de acerto, crítico e dano da protagonista.
export class Combat {
  constructor(game) { this.game = game; }
  playerStrike(player) {
    const g = this.game; const reach = 2.2 + g.inventory.weaponReach(); let hits = 0;
    for (const e of g.enemies.list) {
      if (!e.alive) continue;
      const dx = e.pos.x - player.pos.x, dz = e.pos.z - player.pos.z; const d = Math.hypot(dx, dz);
      if (d > reach + 0.4 * e.def.scale) continue;
      if (Math.abs(wrapAngle(Math.atan2(dx, dz) - player.yaw)) > 0.95 && d > 1.2) continue;
      const crit = Math.random() < 0.12;
      const dmg = g.progression.attack * (0.85 + Math.random() * 0.3) * (crit ? 1.8 : 1);
      e.takeHit(dmg, player.pos, crit); hits++;
    }
    if (hits) { g.camera.shake = 0.25; bus.emit('player:hit', hits); }
    return hits;
  }
}
