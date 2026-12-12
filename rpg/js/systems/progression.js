// Atributos, experiencia, niveis, arvore de habilidades, inventario e equipamentos.
RPG.Prog = {
  xpFor(level) { return Math.floor(60 * Math.pow(level, 1.6)); },
  ch() { return RPG.CHARACTERS[RPG.state.charId]; },
  skillEffects() {
    const s = RPG.state, e = { dmg: 0, crit: 0, hp: 0, regen: 0, specialCost: 0, specialDmg: 0, combo4: 0, parry: 0, lastStand: 0, specialPlus: 0, allStats: 0 };
    for (const b of RPG.SKILL_TREE) for (const n of b.nodes) if (s.skills[n.id] && n.effect) for (const k in n.effect) e[k] += n.effect[k];
    return e;
  },
  equipStat(stat) {
    const s = RPG.state; let t = 0;
    for (const slot of ['weapon', 'armor', 'acc']) {
      const id = s.equip[slot]; if (!id) continue;
      const it = RPG.ITEMS[id]; const up = s.upgrades[id] || 0;
      if (it[stat]) t += it[stat] * (1 + up * 0.2) + (stat === 'atk' || stat === 'def' ? up : 0);
    }
    return t;
  },
  stats() {
    const s = RPG.state, b = this.ch().base, e = this.skillEffects(), pk = this.ch().passiveKey, a = s.attrs, L = s.level;
    const all = e.allStats;
    const st = {
      maxHp: Math.round(b.hp + (L - 1) * 12 + (a.def + all * 0.5) * 5 + e.hp + this.equipStat('hp')),
      atk: Math.round((b.atk + (L - 1) * 1.6 + (a.str + all * 0.3) * 2 + this.equipStat('atk')) * (1 + e.dmg)),
      def: Math.round(b.def + (L - 1) * 0.9 + (a.def + all * 0.3) * 1.6 + this.equipStat('def')),
      spd: Math.round((b.spd + (a.spd + all * 0.2) * 2.2 + this.equipStat('spd')) * (pk === 'spd10' ? 1.1 : 1)),
      maxEnergy: Math.round(b.energy + (a.energy + all * 0.3) * 6 + this.equipStat('energy')),
      crit: 0.05 + a.spd * 0.004 + e.crit + (pk === 'crit10' ? 0.1 : 0) + this.equipStat('crit') / 100,
      regen: 9 * (1 + a.energy * 0.04) * (1 + e.regen) * (pk === 'energy30' ? 1.3 : 1),
      specialCost: Math.round(this.ch().special.cost * (1 - e.specialCost)),
      specialDmg: (1 + e.specialDmg) * (pk === 'boom' ? 1.3 : 1),
      e,
    };
    if (RPG.Romance && RPG.state.romance) RPG.Romance.applyStats(st);
    return st;
  },
  addXp(n) {
    const s = RPG.state; if (this.ch().passiveKey === 'xp10') n = Math.round(n * 1.1);
    s.xp += n; RPG.events.emit('xp', n);
    let leveled = false;
    while (s.xp >= this.xpFor(s.level)) {
      s.xp -= this.xpFor(s.level); s.level++; s.statPoints += 3; s.skillPoints += 1; leveled = true;
    }
    if (leveled) { const st = this.stats(); s.hp = st.maxHp; s.energy = st.maxEnergy; RPG.events.emit('levelup', s.level); RPG.Audio.sfx('levelup'); }
  },
  addAttr(k) { const s = RPG.state; if (s.statPoints <= 0) return false; s.attrs[k]++; s.statPoints--; RPG.events.emit('stats'); return true; },
  canLearn(node) {
    const s = RPG.state;
    if (s.skills[node.id]) return 'learned';
    if (s.level < node.lvl) return `Requer nível ${node.lvl}`;
    for (const r of node.req) if (!s.skills[r]) return 'Requer a habilidade anterior';
    if (s.skillPoints <= 0) return 'Sem pontos de habilidade';
    return true;
  },
  learn(id) {
    for (const b of RPG.SKILL_TREE) for (const n of b.nodes) if (n.id === id && this.canLearn(n) === true) {
      RPG.state.skills[id] = true; RPG.state.skillPoints--; RPG.events.emit('stats'); RPG.Audio.sfx('magic'); return true;
    }
    return false;
  },
  activeSkills() {
    const out = [];
    for (const b of RPG.SKILL_TREE) for (const n of b.nodes) if (n.active && RPG.state.skills[n.id]) out.push(n.active);
    return out;
  },
};

RPG.Inv = {
  count(id) { return RPG.state.inv[id] || 0; },
  add(id, n = 1, silent) {
    if (id === 'gold') { RPG.state.gold += n; if (!silent) { RPG.events.emit('toast', `+${n} moedas`, 'gold'); RPG.Audio.sfx('coin'); } return; }
    if (!RPG.ITEMS[id]) return;
    RPG.state.inv[id] = (RPG.state.inv[id] || 0) + n;
    if (!silent) { RPG.events.emit('toast', `+${n} ${RPG.ITEMS[id].name}`, 'item', id); RPG.Audio.sfx('pickup'); }
    // equipa automaticamente se o espaco estiver vazio
    const slot = { weapon: 'weapon', armor: 'armor', acc: 'acc' }[RPG.ITEMS[id].type];
    if (slot && !RPG.state.equip[slot]) { this.equip(id); if (!silent) RPG.events.emit('toast', `${RPG.ITEMS[id].name} equipado`, 'info'); }
    RPG.events.emit('inv');
  },
  remove(id, n = 1) {
    const s = RPG.state; if ((s.inv[id] || 0) < n) return false;
    s.inv[id] -= n; if (s.inv[id] <= 0) delete s.inv[id];
    // se removeu o equipado e acabou, desequipa
    for (const k in s.equip) if (s.equip[k] === id && !s.inv[id]) s.equip[k] = null;
    RPG.events.emit('inv'); return true;
  },
  equip(id) {
    const it = RPG.ITEMS[id]; if (!it || !this.count(id)) return;
    const slot = { weapon: 'weapon', armor: 'armor', acc: 'acc' }[it.type]; if (!slot) return;
    RPG.state.equip[slot] = RPG.state.equip[slot] === id ? null : id;
    const st = RPG.Prog.stats(); RPG.state.hp = Math.min(RPG.state.hp, st.maxHp); RPG.state.energy = Math.min(RPG.state.energy, st.maxEnergy);
    RPG.events.emit('inv'); RPG.events.emit('stats'); RPG.Audio.sfx('click');
  },
  use(id) {
    const it = RPG.ITEMS[id]; if (!it || it.type !== 'potion' || !this.count(id)) return false;
    const st = RPG.Prog.stats(), s = RPG.state;
    if (it.heal) s.hp = Math.min(st.maxHp, s.hp + it.heal * (RPG.Prog.ch().passiveKey === 'potion50' ? 1.5 : 1));
    if (it.energy) s.energy = Math.min(st.maxEnergy, s.energy + it.energy);
    this.remove(id, 1); RPG.Audio.sfx('heal'); RPG.events.emit('used', id); RPG.events.emit('toast', `Usou ${it.name}`, 'item', id);
    return true;
  },
  bestPotion() {
    const s = RPG.state, st = RPG.Prog.stats();
    const order = s.hp < st.maxHp * 0.35 ? ['elixir', 'ensopado', 'pocao_vida', 'pao'] : ['pocao_vida', 'pao', 'ensopado', 'elixir'];
    return order.find((id) => this.count(id) > 0);
  },
  upgradeCost(id) { const lvl = (RPG.state.upgrades[id] || 0) + 1; return RPG.UPGRADE_COST[lvl] || null; },
  canUpgrade(id) {
    const c = this.upgradeCost(id); if (!c) return 'Nível máximo';
    if (RPG.state.gold < c.gold) return 'Moedas insuficientes';
    for (const m in c.mats) if (this.count(m) < c.mats[m]) return 'Faltam materiais';
    return true;
  },
  upgrade(id) {
    if (this.canUpgrade(id) !== true) return false;
    const c = this.upgradeCost(id); RPG.state.gold -= c.gold;
    for (const m in c.mats) this.remove(m, c.mats[m]);
    RPG.state.upgrades[id] = (RPG.state.upgrades[id] || 0) + 1;
    RPG.Audio.sfx('mine'); RPG.events.emit('stats'); RPG.events.emit('inv'); return true;
  },
  sellPrice(id, shop) { return Math.max(1, Math.floor(RPG.ITEMS[id].price * (RPG.SHOPS[shop] ? RPG.SHOPS[shop].buyRate : 0.4))); },
  buy(id) { const it = RPG.ITEMS[id]; if (RPG.state.gold < it.price) return false; RPG.state.gold -= it.price; this.add(id, 1, true); RPG.Audio.sfx('coin'); return true; },
  sell(id, shop) {
    const it = RPG.ITEMS[id]; if (!it || it.type === 'quest' || !this.count(id)) return false;
    const eqd = Object.values(RPG.state.equip).includes(id) && this.count(id) <= 1; if (eqd) return false;
    this.remove(id, 1); RPG.state.gold += this.sellPrice(id, shop); RPG.Audio.sfx('coin'); return true;
  },
};
