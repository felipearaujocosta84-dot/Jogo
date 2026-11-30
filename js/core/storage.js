/* FOOTBALL CAREER 3D - salvamento local (localStorage) com formato compacto */
(function (FC) {
  'use strict';
  const KEY = 'fc3d.career.v1', BACKUP = 'fc3d.career.v1.bak', SETTINGS = 'fc3d.settings.v1';
  const S_FIELDS = ['apps', 'goals', 'assists', 'rsum', 'yel', 'red', 'cs', 'motm', 'lg'];
  const A_FIELDS = ['pac', 'sho', 'pas', 'dri', 'def', 'phy', 'gk'];

  function packPlayer(p) {
    return [p.id, p.name, p.nat, p.age, p.pos, p.ovr, p.pot, p.clubId || 0, p.userControlled ? p.look : FC.Appearance.pack(p.look), p.num, p.wage, p.contract, p.value,
      p.injury, p.susp, p.yel, Math.round(p.form * 100) / 100, p.fit, A_FIELDS.map((k) => p.attrs[k]), S_FIELDS.map((k) => (k === 'rsum' ? Math.round((p.s[k] || 0) * 10) / 10 : p.s[k] || 0)),
      [p.car.apps, p.car.goals, p.car.assists, p.car.trophies || 0], [p.intl.caps, p.intl.goals], p.userControlled ? 1 : 0,
      p.userControlled ? { nick: p.nick || '', backPref: p.backPref || 0 } : 0];
  }
  function unpackPlayer(a) {
    const s = {}; S_FIELDS.forEach((k, i) => { s[k] = a[19][i] || 0; });
    const attrs = {}; A_FIELDS.forEach((k, i) => { attrs[k] = a[18][i]; });
    const p = { id: a[0], name: a[1], nat: a[2], age: a[3], pos: a[4], ovr: a[5], pot: a[6], clubId: a[7] || null,
      look: FC.Appearance.unpack(a[8]), num: a[9], wage: a[10], contract: a[11], value: a[12],
      injury: a[13], susp: a[14], yel: a[15], form: a[16], fit: a[17], attrs, s,
      car: { apps: a[20][0], goals: a[20][1], assists: a[20][2], trophies: a[20][3] }, intl: { caps: a[21][0], goals: a[21][1] } };
    if (a[22]) p.userControlled = true;
    if (a[23]) { p.nick = a[23].nick; p.backPref = a[23].backPref; }
    return p;
  }

  function safeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { console.warn('Falha ao salvar', e); return false; } }
  function safeDel(k) { try { window.localStorage.removeItem(k); } catch (e) { /* ignora */ } }

  const Storage = {
    available() { try { const t = '__fc3d'; window.localStorage.setItem(t, '1'); window.localStorage.removeItem(t); return true; } catch (e) { return false; } },

    serialize(save) {
      const w = save.world;
      const players = Object.values(w.players).map(packPlayer);
      const copy = Object.assign({}, save, { world: Object.assign({}, w, { players: null, packed: players }) });
      return JSON.stringify(copy);
    },
    deserialize(str) {
      const o = JSON.parse(str);
      if (!o || !o.world || !o.world.packed) throw new Error('Arquivo de carreira inválido');
      const players = {};
      for (const a of o.world.packed) { const p = unpackPlayer(a); players[p.id] = p; }
      o.world.players = players; delete o.world.packed;
      return o;
    },

    saveCareer(save) {
      const str = Storage.serialize(save);
      const prev = safeGet(KEY);
      if (prev) safeSet(BACKUP, prev);
      const ok = safeSet(KEY, str);
      if (!ok) { safeDel(BACKUP); return safeSet(KEY, str); }
      return ok;
    },
    loadCareer() {
      for (const k of [KEY, BACKUP]) {
        const str = safeGet(k);
        if (!str) continue;
        try { return Storage.deserialize(str); } catch (e) { console.warn('Save corrompido em', k, e); }
      }
      return null;
    },
    hasCareer() { return !!safeGet(KEY); },
    deleteCareer() { safeDel(KEY); safeDel(BACKUP); },
    summary() {
      const str = safeGet(KEY); if (!str) return null;
      try {
        const m = str.match(/"mode":"(\w+)"/);
        const y = str.match(/"year":(\d+)/);
        return { mode: m ? m[1] : '?', year: y ? +y[1] : null, size: str.length };
      } catch (e) { return null; }
    },
    exportCareer() { return safeGet(KEY) || ''; },
    importCareer(str) {
      const o = Storage.deserialize(str.trim());
      Storage.saveCareer(o);
      return o;
    },

    defaults() {
      const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
      const lowEnd = typeof navigator !== 'undefined' && ((navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 4);
      return { passAssist: 1, fpsMeter: false, quality: mobile || lowEnd ? 'low' : 'medium', fps: 30, shadows: 1, matchMinutes: 6, difficulty: 1, timeOfDay: 'auto', camera: 0, sound: 0.7, controlsScale: 1, radar: true, autoSwitch: true, vibrate: true, crowd: true };
    },
    loadSettings() {
      const d = Storage.defaults();
      try {
        const s = Object.assign(d, JSON.parse(safeGet(SETTINGS) || '{}'));
        if (!s.v || s.v < 2) { s.quality = Storage.defaults().quality; s.v = 2; }
        return s;
      } catch (e) { return d; }
    },
    saveSettings(s) { return safeSet(SETTINGS, JSON.stringify(s)); }
  };
  FC.Storage = Storage;
})(window.FC = window.FC || {});
