import { rng } from '../core/MathUtil.js';
import { PROFESSIONS } from './NpcDatabase.js';

// Decide a próxima atividade de um NPC a partir do horário, da rotina, das necessidades e da personalidade.
// Retorna { activity, poi, indoor, until, anims } — usado tanto para NPCs visíveis quanto simulados.
const inRange = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
const LEISURE = {
  village: { eat: ['feast', 'tavern', 'market_produce'], drink: ['bar', 'feast', 'well'], social: ['plaza', 'plaza_bench1', 'plaza_bench2', 'plaza_bench3', 'bar', 'feast', 'chapel_yard'], shop: ['market_produce', 'market_cloth', 'market_fish', 'merchant_wagon'], pray: ['chapel'], walk: ['village_north', 'village_west', 'well', 'gate_east'] },
  castle: { eat: ['castle_yard'], drink: ['castle_yard'], social: ['castle_yard', 'barracks1'], shop: ['armory'], pray: ['castle_yard'], walk: ['castle_watch1', 'castle_watch2'] },
  japan: { eat: ['jp_ramen', 'jp_tea', 'jp_snack'], drink: ['jp_tea', 'jp_ramen'], social: ['jp_plaza', 'jp_street1', 'jp_street3', 'festival', 'jp_garden'], shop: ['jp_market', 'jp_snack'], pray: ['shrine', 'fox_shrine', 'pagoda'], walk: ['jp_street2', 'koi', 'jp_bridge', 'zen'] },
  jungle: { eat: ['jg_camp'], drink: ['jg_camp'], social: ['jg_camp'], shop: ['jg_camp'], pray: ['temple_entrance'], walk: ['jg_dock', 'jg_path1', 'jg_lookout'] },
  forest: { eat: ['hermit'], drink: ['forest_lake'], social: ['forest_clearing'], shop: ['hermit'], pray: ['forest_clearing'], walk: ['forest_lake', 'forest_path'] }
};

export function decideActivity(npc, hour, day) {
  const s = npc.schedule; const n = npc.needs; const t = npc.traits; const L = LEISURE[npc.region] || LEISURE.village;
  const R = rng((hashId(npc.id) + day * 131 + Math.floor(hour * 2) * 17) >>> 0);
  const prof = PROFESSIONS[npc.profession];
  const end = (h) => Math.min(h, 24);
  // sono
  if (s.night ? inRange(hour, s.sleep, s.wake) : (hour >= s.sleep || hour < s.wake)) {
    const until = s.night ? s.wake : (hour >= s.sleep ? s.wake + 24 : s.wake);
    return { activity: 'sleep', poi: npc.home, indoor: true, until: until % 24 };
  }
  // necessidades urgentes fora do horário de sono
  if (n.energy < 15) return { activity: 'rest', poi: npc.home, indoor: true, until: (hour + 1.5) % 24 };
  if (n.hunger < 25) return { activity: 'eat', poi: R.pick(L.eat), until: (hour + 0.7) % 24, anims: 'eat' };
  if (n.thirst < 25) return { activity: 'drink', poi: R.pick(L.drink), until: (hour + 0.5) % 24, anims: 'drink' };
  // café da manhã em casa
  if (!s.night && inRange(hour, s.wake, s.wake + 0.6)) return { activity: 'home', poi: npc.home, indoor: true, until: s.wake + 0.6 };
  // trabalho (com pausa de almoço)
  const working = s.night ? inRange(hour, s.workStart, s.workEnd) : inRange(hour, s.workStart, s.workEnd);
  if (working) {
    if (!s.night && inRange(hour, s.lunch, s.lunch + 0.8)) {
      return R() < 0.5 + t.social * 0.3 ? { activity: 'eat', poi: R.pick(L.eat), until: s.lunch + 0.8, anims: 'eat' } : { activity: 'home', poi: npc.home, indoor: true, until: s.lunch + 0.8 };
    }
    // diligência: preguiçosos fazem pausas curtas
    if (R() > 0.35 + t.diligence * 0.65) return { activity: 'drink', poi: R.pick(L.drink), until: (hour + 0.4) % 24, anims: 'drink' };
    const indoor = prof.indoorWork && R() < prof.indoorWork;
    return { activity: 'work', poi: npc.work, indoor: !!indoor, until: Math.min(end(s.night ? 24 : s.workEnd), hour + 1.5 + R() * 1.5) % 24.0001, anims: prof.anim };
  }
  // tempo livre: personalidade decide
  const r = R(); const evening = hour >= 18;
  if (n.social < 45 || r < t.social * 0.55) return { activity: 'socialize', poi: R.pick(L.social), until: (hour + 0.8 + R()) % 24, anims: 'socialize' };
  if (npc.personality === 'devoto' && r < 0.75) return { activity: 'pray', poi: R.pick(L.pray), until: (hour + 0.7) % 24, anims: 'pray' };
  if (npc.personality === 'festeiro' && evening) return { activity: 'drink', poi: R.pick(L.drink), until: (hour + 1.2) % 24, anims: 'drink' };
  if (!evening && r < 0.7) return { activity: 'shop', poi: R.pick(L.shop), until: (hour + 0.6) % 24, anims: 'shop' };
  if (['guarda', 'cavaleiro', 'samurai'].includes(npc.profession) && r < 0.8) return { activity: 'exercise', poi: npc.work, until: (hour + 0.8) % 24, anims: 'exercise' };
  if (r < 0.85) return { activity: 'wander', poi: R.pick(L.walk), until: (hour + 0.5) % 24, anims: 'wander' };
  return { activity: 'rest', poi: npc.home, indoor: true, until: (hour + 1) % 24 };
}
export function hashId(id) { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const ACTIVITY_LABEL = { sleep: 'Dormindo', home: 'Em casa', rest: 'Descansando', eat: 'Comendo', drink: 'Bebendo', work: 'Trabalhando', socialize: 'Conversando', pray: 'Orando', shop: 'Fazendo compras', exercise: 'Treinando', wander: 'Passeando', commute: 'A caminho', talk: 'Falando com você', idle: 'Parado', story: 'Esperando por você' };
