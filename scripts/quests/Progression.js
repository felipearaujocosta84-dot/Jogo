import { bus } from '../core/EventBus.js';
import { clamp } from '../core/MathUtil.js';

// Vida, energia, experiência, níveis e atributos (Força, Vigor, Agilidade).
export class Progression {
  constructor(game) {
    this.game = game; this.level = 1; this.xp = 0; this.points = 0;
    this.attr = { str: 1, vit: 1, agi: 1 };
    this.hp = 100; this.energy = 100; this.regenBlocked = false; this.lastEnergyUse = 0;
    this.kills = 0;
  }
  get xpNext() { return Math.round(100 * Math.pow(this.level, 1.45)); }
  get maxHp() { return 90 + this.attr.vit * 10 + this.level * 6; }
  get maxEnergy() { return 90 + this.attr.agi * 10 + (this.game.inventory?.bonus('energyMax') || 0); }
  get attack() { return 6 + this.attr.str * 3 + this.level + (this.game.inventory?.bonus('atk') || 0); }
  get defense() { return Math.floor(this.attr.vit * 0.5) + (this.game.inventory?.bonus('def') || 0); }
  addXp(n) {
    this.xp += n; bus.emit('xp', n);
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext; this.level++; this.points += 2;
      this.hp = this.maxHp; this.energy = this.maxEnergy;
      bus.emit('levelup', this.level);
    }
  }
  spend(attr) { if (this.points <= 0 || !(attr in this.attr)) return false; this.points--; this.attr[attr]++; this.hp = Math.min(this.maxHp, this.hp + 10); bus.emit('stats'); return true; }
  damage(n) {
    const real = Math.max(1, Math.round(n - this.defense * 0.5));
    if (n <= 0) return 0;
    this.hp = clamp(this.hp - real, 0, this.maxHp); bus.emit('player:damaged', real); return real;
  }
  heal(n) { this.hp = clamp(this.hp + n, 0, this.maxHp); }
  useEnergy(n) { this.energy = clamp(this.energy - n, 0, this.maxEnergy); this.lastEnergyUse = performance.now(); }
  update(dt) {
    if (!this.regenBlocked && performance.now() - this.lastEnergyUse > 700) this.energy = clamp(this.energy + dt * 22, 0, this.maxEnergy);
    if (this.hp > 0 && this.hp < this.maxHp) this.hp = clamp(this.hp + dt * 0.8, 0, this.maxHp);
  }
  serialize() { return { level: this.level, xp: this.xp, points: this.points, attr: this.attr, hp: this.hp, energy: this.energy, kills: this.kills }; }
  restore(d) { if (!d) return; Object.assign(this, { level: d.level, xp: d.xp, points: d.points, hp: d.hp, energy: d.energy, kills: d.kills || 0 }); this.attr = { ...this.attr, ...d.attr }; }
}
