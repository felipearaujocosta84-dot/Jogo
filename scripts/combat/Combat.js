import { wrapAngle } from '../core/MathUtil.js';
import { bus } from '../core/EventBus.js';
import { ITEMS } from '../quests/Items.js';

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
      const w = g.inventory.equip.weapon && ITEMS[g.inventory.equip.weapon];
      const crit = Math.random() < 0.12 + (w?.crit || 0);
      const dmg = g.progression.attack * (0.85 + Math.random() * 0.3) * (crit ? 1.8 : 1);
      e.takeHit(dmg, player.pos, crit); hits++;
      // katana térmica: dano extra de queimadura
      if (w?.burn && e.alive) { const b = Math.round(dmg * w.burn); e.hp -= b; g.effects.text(e.pos.add(new player.pos.constructor(0.4, 1.8 * e.def.scale, 0)), `🔥${b}`, 'crit'); if (e.hp <= 0) e.die(); }
    }
    if (hits) { g.camera.shake = 0.25; bus.emit('player:hit', hits); g.gamepad?.rumble(0.35, 90); }
    return hits;
  }
  // onda de choque do ataque especial: cone largo, dano alto e empurrão
  specialStrike(player) {
    const g = this.game; let hits = 0; const B = player.pos.constructor;
    g.effects.glow(player.pos.add(new B(Math.sin(player.yaw) * 1.5, 1, Math.cos(player.yaw) * 1.5)), 80);
    for (const e of g.enemies.list) {
      if (!e.alive) continue; const dx = e.pos.x - player.pos.x, dz = e.pos.z - player.pos.z; const d = Math.hypot(dx, dz);
      if (d > 4.2 + 0.4 * e.def.scale || (Math.abs(wrapAngle(Math.atan2(dx, dz) - player.yaw)) > 1.1 && d > 1.5)) continue;
      e.takeHit(g.progression.attack * 2.3, player.pos, true);
      if (e.alive && !e.def.boss) { const k = 2.2 / Math.max(d, 0.5); e.pos.x += dx * k * 0.5; e.pos.z += dz * k * 0.5; }
      hits++;
    }
    g.camera.shake = 0.7; g.gamepad?.rumble(0.8, 220); bus.emit('sfx', 'hit');
    return hits;
  }
}
