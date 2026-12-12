// Estado do jogo + salvamento (localStorage). Autosave periodico + 3 espacos manuais.
RPG.newState = function (charId) {
  const ch = RPG.CHARACTERS[charId];
  return {
    v: 1, charId, level: 1, xp: 0, statPoints: 0, skillPoints: 0,
    attrs: { str: 0, def: 0, spd: 0, energy: 0 }, skills: {},
    hp: ch.base.hp, energy: ch.base.energy, gold: 20,
    inv: {}, equip: { weapon: null, armor: null, acc: null }, upgrades: {},
    pos: { x: 101 * RPG.TILE, y: 96 * RPG.TILE }, facing: 'down',
    time: 8 * 60, day: 1, weather: 'clear', weatherT: 0,
    quests: {}, flags: {}, rel: {}, relDay: {}, chests: {}, harvested: {}, discovered: {},
    kills: {}, playtime: 0, romance: {}, climate: { wet: 0, snowLow: 0, snowHigh: 0 }, weatherLv: 1, quickSlots: ['whirl', 'spiritwave'], timer: null, bosses: {},
  };
};

RPG.Save = {
  KEY: 'aurora_rpg_save_',
  slots: ['auto', '1', '2', '3'],
  save(slot = 'auto') {
    if (!RPG.state) return false;
    try {
      const s = RPG.state;
      const data = JSON.stringify(s);
      localStorage.setItem(this.KEY + slot, data);
      localStorage.setItem(this.KEY + slot + '_meta', JSON.stringify({
        char: s.charId, level: s.level, day: s.day, time: s.time, when: Date.now(), playtime: s.playtime,
        quest: RPG.Quests ? RPG.Quests.trackedTitle() : '',
      }));
      RPG.events.emit('saved', slot);
      return true;
    } catch (e) { console.warn('Falha ao salvar', e); return false; }
  },
  load(slot = 'auto') {
    try {
      const raw = localStorage.getItem(this.KEY + slot);
      if (!raw) return null;
      const st = JSON.parse(raw);
      // migracao simples: garante campos novos
      const base = RPG.newState(st.charId);
      for (const k in base) if (st[k] === undefined) st[k] = base[k];
      return st;
    } catch (e) { console.warn('Save corrompido', e); return null; }
  },
  meta(slot) { try { return JSON.parse(localStorage.getItem(this.KEY + slot + '_meta')); } catch (e) { return null; } },
  has(slot) { try { return !!localStorage.getItem(this.KEY + slot); } catch (e) { return false; } },
  any() { return this.slots.some((s) => this.has(s)); },
  latest() {
    let best = null, bt = 0;
    for (const s of this.slots) { const m = this.meta(s); if (m && m.when > bt) { bt = m.when; best = s; } }
    return best;
  },
  remove(slot) { try { localStorage.removeItem(this.KEY + slot); localStorage.removeItem(this.KEY + slot + '_meta'); } catch (e) { } },
};

RPG.Settings = {
  KEY: 'aurora_rpg_settings',
  data: { music: 0.5, sfx: 0.7, quality: 'auto', showFps: false, touch: 'auto', autosave: true, textSpeed: 2, shake: true, shaders: 'auto', weatherFx: 'full' },
  load() { try { Object.assign(this.data, JSON.parse(localStorage.getItem(this.KEY) || '{}')); } catch (e) { } return this.data; },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { } RPG.events.emit('settings'); },
};
RPG.Settings.load();
