import { ITEMS } from './Items.js';
import { bus } from '../core/EventBus.js';

// Inventário (itens empilháveis), moedas e equipamentos (arma, armadura, acessório).
export class Inventory {
  constructor(game) { this.game = game; this.items = {}; this.coins = 25; this.equip = { weapon: null, armor: null, accessory: null }; }
  count(id) { return this.items[id] || 0; }
  add(id, n = 1, silent = false) {
    if (id === 'coins') { this.coins += n; if (!silent) bus.emit('toast', `+${n} 🪙`); bus.emit('inventory'); return; }
    if (!ITEMS[id]) return console.warn('item desconhecido', id);
    this.items[id] = (this.items[id] || 0) + n;
    if (!silent) bus.emit('toast', `+${n} ${ITEMS[id].icon} ${ITEMS[id].name}`);
    bus.emit('item:gained', { id, n }); bus.emit('inventory');
  }
  remove(id, n = 1) {
    if (id === 'coins') { if (this.coins < n) return false; this.coins -= n; bus.emit('inventory'); return true; }
    if (this.count(id) < n) return false;
    this.items[id] -= n; if (this.items[id] <= 0) { delete this.items[id]; for (const s in this.equip) if (this.equip[s] === id) this.equip[s] = null; }
    bus.emit('inventory'); return true;
  }
  use(id) {
    const it = ITEMS[id]; if (!it || !this.count(id)) return false;
    if (it.type === 'consumable') {
      const p = this.game.progression; if (it.heal) p.heal(it.heal); if (it.energy) p.energy = Math.min(p.maxEnergy, p.energy + it.energy);
      this.remove(id, 1); bus.emit('toast', `Usou ${it.icon} ${it.name}`); bus.emit('sfx', 'drink'); return true;
    }
    if (['weapon', 'armor', 'accessory'].includes(it.type)) {
      const slot = it.type; this.equip[slot] = this.equip[slot] === id ? null : id;
      bus.emit('toast', this.equip[slot] ? `Equipou ${it.icon} ${it.name}` : `Removeu ${it.name}`); bus.emit('equip', slot); bus.emit('inventory'); return true;
    }
    return false;
  }
  // atalho do controle: usa a melhor cura disponível
  useBestHeal() {
    const order = ['potion', 'stew', 'tea', 'bread']; const id = order.find((i) => this.count(i));
    if (!id) { bus.emit('toast', 'Nenhum item de cura'); return false; }
    return this.use(id);
  }
  bonus(stat) { let s = 0; for (const id of Object.values(this.equip)) if (id && ITEMS[id][stat]) s += ITEMS[id][stat]; return s; }
  weaponType() { const w = this.equip.weapon; return w ? ITEMS[w].weapon : null; }
  weaponReach() { const w = this.equip.weapon; return w ? (ITEMS[w].reach || 0) : 0; }
  buy(id) { const it = ITEMS[id]; if (!it?.price || this.coins < it.price) return false; this.coins -= it.price; this.add(id, 1); return true; }
  sell(id) { const it = ITEMS[id]; const v = it?.sell ?? Math.floor((it?.price || 0) / 2); if (!v || !this.count(id) || it.type === 'quest') return false; this.remove(id, 1); this.coins += v; bus.emit('inventory'); return v; }
  serialize() { return { items: this.items, coins: this.coins, equip: this.equip }; }
  restore(d) { if (!d) return; this.items = { ...d.items }; this.coins = d.coins ?? 25; this.equip = { ...this.equip, ...d.equip }; }
}
