// Ambiente Node para testar a lógica do jogo sem navegador
const fs = require('fs');
const path = require('path');
const vm = require('vm');
global.window = global;
const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { if (String(v).length > 5e6) throw new Error('QuotaExceeded'); store[k] = String(v); },
  removeItem: (k) => { delete store[k]; }
};
global.navigator = { hardwareConcurrency: 8, deviceMemory: 8 };
// testes reproduzíveis: Math.random com semente fixa (o jogo usa Math.random só para variações pequenas)
{ let s = 0x2f6b1d3 >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const root = path.join(__dirname, '..', 'js');
const files = ['core/util.js', 'data/world-women.js', 'data/names.js', 'data/appearance.js', 'data/leagues.js', 'data/formations.js', 'game/database.js', 'game/competitions.js', 'game/season.js', 'game/career.js', 'core/storage.js', 'game/weather.js', 'data/stadiums.js', 'game/awards.js'];
for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
module.exports = { FC: global.FC, store, load: (f) => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f }) };
