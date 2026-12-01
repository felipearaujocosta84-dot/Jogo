import { rng } from '../core/MathUtil.js';

// Cadastro de todos os habitantes (121 NPCs). Cada um tem identidade, profissão, personalidade, casa,
// local de trabalho, rotina, necessidades, relacionamentos, localização e estado — salvos individualmente.
const MALE = ['Bruno', 'Tomé', 'Joca', 'Rodrigo', 'Anselmo', 'Nuno', 'Afonso', 'Bento', 'Caio', 'Duarte', 'Elias', 'Fausto', 'Gaspar', 'Henrique', 'Inácio', 'Jácome', 'Lourenço', 'Martim', 'Nicolau', 'Osório', 'Pedro', 'Quirino', 'Rui', 'Sancho', 'Teobaldo', 'Urbano', 'Vasco', 'Zacarias', 'Álvaro', 'Brás', 'Cosme', 'Damião', 'Estêvão', 'Gonçalo', 'Lopo', 'Mem', 'Pero', 'Simão', 'Tristão', 'Vicente'];
const FEMALE = ['Isolda', 'Marta', 'Celeste', 'Lia', 'Beatriz', 'Catarina', 'Dulce', 'Elvira', 'Filipa', 'Guiomar', 'Helena', 'Inês', 'Joana', 'Leonor', 'Mafalda', 'Nádia', 'Olívia', 'Paula', 'Rosa', 'Sancha', 'Teresa', 'Urraca', 'Violante', 'Branca', 'Constança', 'Aldonça', 'Brites', 'Clara', 'Ermelinda', 'Flor', 'Graça', 'Isaura', 'Luzia', 'Mécia', 'Orraca', 'Petronilha'];
const SURN = ['Ferraz', 'Barril', 'Sementeira', 'Anzol', 'Panela', 'Muralha', 'Pedravale', 'Carvalho', 'Moleiro', 'Ribeiro', 'Fontes', 'Lameira', 'Vinhal', 'Castro', 'Teixo', 'Serrano', 'Couto', 'Gaio', 'Pinhal', 'Rocha', 'Valente', 'Seixas', 'Cardoso', 'Mourão', 'Baldaia', 'Torres', 'Freixo', 'Azevedo'];
const JP_M = ['Kenshin', 'Haruto', 'Ren', 'Daichi', 'Takumi', 'Sora', 'Kaito', 'Hiroshi', 'Isamu', 'Jiro', 'Makoto', 'Noboru', 'Riku', 'Shin', 'Tadashi'];
const JP_F = ['Sayuri', 'Hana', 'Yui', 'Aiko', 'Emi', 'Haruka', 'Kaede', 'Mei', 'Nanami', 'Rin', 'Sakura', 'Tomoe', 'Yuki', 'Akane', 'Chiyo'];
const JP_SURN = ['Tanaka', 'Mori', 'Sato', 'Kobayashi', 'Yamada', 'Inoue', 'Kato', 'Fujita', 'Ishikawa', 'Nakamura', 'Okada', 'Shimizu', 'Takeda'];
const JG = ['Ixchel', 'Tupac', 'Nayeli', 'Itzel', 'Amaru', 'Coatl'];

export const PERSONALITIES = {
  amigavel: { label: 'Amigável', social: 0.8, diligence: 0.6, temper: 0.2 },
  rabugento: { label: 'Rabugento', social: 0.25, diligence: 0.7, temper: 0.8 },
  timido: { label: 'Tímido', social: 0.3, diligence: 0.6, temper: 0.3 },
  falante: { label: 'Falante', social: 0.95, diligence: 0.4, temper: 0.3 },
  trabalhador: { label: 'Trabalhador', social: 0.45, diligence: 0.95, temper: 0.4 },
  curioso: { label: 'Curioso', social: 0.65, diligence: 0.5, temper: 0.3 },
  festeiro: { label: 'Festeiro', social: 0.9, diligence: 0.35, temper: 0.4 },
  devoto: { label: 'Devoto', social: 0.5, diligence: 0.7, temper: 0.2 },
  corajoso: { label: 'Corajoso', social: 0.55, diligence: 0.75, temper: 0.55 }
};
// Profissões: rótulos, local de trabalho, tipo de animação, horário e cor de identificação
export const PROFESSIONS = {
  ferreiro: { label: ['Ferreiro', 'Ferreira'], work: ['forge'], anim: 'work_forge', hours: [7, 17.5], tint: [0.85, 0.7, 0.6], shop: 'forge' },
  comerciante: { label: ['Comerciante', 'Comerciante'], work: ['market_produce', 'market_cloth', 'market_fish', 'merchant_wagon'], anim: 'work_market', hours: [8, 18], tint: [1, 0.92, 0.7], shop: 'general' },
  agricultor: { label: ['Agricultor', 'Agricultora'], work: ['farm1', 'farm2', 'farm3'], anim: 'work_farm', hours: [6, 17], tint: [0.8, 1, 0.7] },
  guarda: { label: ['Guarda', 'Guarda'], work: ['gate_south', 'gate_east', 'plaza', 'village_north'], anim: 'work_guard', hours: [7, 19], tint: [0.7, 0.8, 1] },
  cozinheiro: { label: ['Cozinheiro', 'Cozinheira'], work: ['tavern', 'feast'], anim: 'work_serve', hours: [9, 22], tint: [1, 0.85, 0.85], indoorWork: 0.6 },
  pescador: { label: ['Pescador', 'Pescadora'], work: ['fishing', 'dock', 'lake_shore'], anim: 'work_fish', hours: [5, 15], tint: [0.65, 0.9, 1], shop: 'fish' },
  artesao: { label: ['Artesão', 'Artesã'], work: ['sawmill', 'market_cloth', 'stable', 'mill'], anim: 'work_craft', hours: [8, 18], tint: [0.95, 0.8, 1] },
  estalajadeiro: { label: ['Estalajadeiro', 'Estalajadeira'], work: ['bar', 'tavern'], anim: 'work_serve', hours: [10, 23.5], tint: [1, 0.75, 0.6], shop: 'tavern' },
  moleiro: { label: ['Moleiro', 'Moleira'], work: ['mill'], anim: 'work_craft', hours: [6, 16], tint: [1, 1, 0.85] },
  sacerdote: { label: ['Sacerdote', 'Sacerdotisa'], work: ['chapel'], anim: 'work_pray', hours: [6, 19], tint: [1, 1, 1] },
  lider: { label: ['Prefeito', 'Prefeita'], work: ['plaza'], anim: 'work_lead', hours: [8, 18], tint: [1, 0.9, 1] },
  cavaleiro: { label: ['Cavaleiro', 'Cavaleira'], work: ['castle_train', 'castle_watch1', 'castle_watch2', 'castle_gate', 'archery'], anim: 'work_train', hours: [6, 18], tint: [0.75, 0.75, 0.9] },
  eremita: { label: ['Ermitão', 'Ermitã'], work: ['hermit', 'forest_clearing', 'forest_lake'], anim: 'work_craft', hours: [7, 18], tint: [0.7, 0.9, 0.7] },
  monge: { label: ['Monge', 'Monja'], work: ['shrine', 'pagoda', 'zen', 'fox_shrine'], anim: 'work_pray', hours: [5, 18], tint: [1, 0.85, 0.65] },
  samurai: { label: ['Samurai', 'Samurai'], work: ['dojo', 'jp_gate', 'jp_castle'], anim: 'work_train', hours: [6, 18], tint: [0.9, 0.7, 0.7] },
  jp_comerciante: { label: ['Comerciante', 'Comerciante'], work: ['jp_market', 'jp_snack', 'jp_ramen'], anim: 'work_market', hours: [8, 20], tint: [1, 0.85, 0.9], shop: 'japan' },
  jp_artesao: { label: ['Artesão', 'Artesã'], work: ['jp_market', 'jp_street2', 'koi', 'jp_bridge'], anim: 'work_craft', hours: [8, 18], tint: [0.95, 0.9, 1] },
  jp_estalajadeiro: { label: ['Estalajadeiro', 'Estalajadeira'], work: ['jp_inn', 'jp_tea', 'jp_bath'], anim: 'work_serve', hours: [9, 23], tint: [1, 0.8, 0.75], shop: 'japan' },
  jp_cozinheiro: { label: ['Cozinheiro', 'Cozinheira'], work: ['jp_ramen', 'jp_tea'], anim: 'work_serve', hours: [10, 22], tint: [1, 0.9, 0.8] },
  jardineiro: { label: ['Jardineiro', 'Jardineira'], work: ['jp_garden', 'zen', 'koi'], anim: 'work_farm', hours: [6, 16], tint: [0.8, 1, 0.8] },
  jp_pescador: { label: ['Pescador', 'Pescadora'], work: ['koi', 'jp_bridge'], anim: 'work_fish', hours: [5, 14], tint: [0.7, 0.85, 1] },
  explorador: { label: ['Explorador', 'Exploradora'], work: ['jg_camp', 'jg_dock', 'jg_lookout', 'temple_entrance'], anim: 'work_craft', hours: [6, 18], tint: [0.95, 0.85, 0.65], shop: 'camp' }
};

// NPCs-chave (missões e história)
const KEY_NPCS = [
  { id: 'npc_001', name: 'Isolda Varenne', f: 1, prof: 'lider', pers: 'corajoso', home: 'house_t1', work: 'plaza', region: 'village', key: true },
  { id: 'npc_002', name: 'Bruno Ferraz', f: 0, prof: 'ferreiro', pers: 'trabalhador', home: 'house_t2', work: 'forge', region: 'village', key: true },
  { id: 'npc_003', name: 'Tomé Barril', f: 0, prof: 'estalajadeiro', pers: 'festeiro', home: 'tavern', work: 'bar', region: 'village', key: true },
  { id: 'npc_004', name: 'Marta Sementeira', f: 1, prof: 'agricultor', pers: 'amigavel', home: 'house_c2', work: 'farm1', region: 'village', key: true },
  { id: 'npc_005', name: 'Joca Anzol', f: 0, prof: 'pescador', pers: 'falante', home: 'house_c3', work: 'fishing', region: 'village', key: true },
  { id: 'npc_006', name: 'Celeste Panela', f: 1, prof: 'cozinheiro', pers: 'amigavel', home: 'house_c1', work: 'feast', region: 'village', key: true },
  { id: 'npc_007', name: 'Capitão Rodrigo Muralha', f: 0, prof: 'cavaleiro', pers: 'rabugento', home: 'barracks1', work: 'castle_gate', region: 'castle', key: true },
  { id: 'npc_008', name: 'Ermitão Fennel', f: 0, prof: 'eremita', pers: 'curioso', home: 'hermit', work: 'hermit', region: 'forest', key: true },
  { id: 'npc_009', name: 'Monge Kenshin', f: 0, prof: 'monge', pers: 'devoto', home: 'jp_inn', work: 'shrine', region: 'japan', key: true },
  { id: 'npc_010', name: 'Sayuri Tanaka', f: 1, prof: 'jp_estalajadeiro', pers: 'timido', home: 'jp_tea', work: 'jp_tea', region: 'japan', key: true },
  { id: 'npc_011', name: 'Ixchel', f: 1, prof: 'explorador', pers: 'corajoso', home: 'jg_camp', work: 'jg_camp', region: 'jungle', key: true },
  { id: 'npc_012', name: 'Padre Anselmo', f: 0, prof: 'sacerdote', pers: 'devoto', home: 'house_t3', work: 'chapel', region: 'village', key: true },
  { id: 'npc_013', name: 'Lia Tecelã', f: 1, prof: 'comerciante', pers: 'falante', home: 'house_t4', work: 'market_cloth', region: 'village', key: true },
  { id: 'npc_014', name: 'Guarda Nuno', f: 0, prof: 'guarda', pers: 'corajoso', home: 'house_c4', work: 'gate_south', region: 'village', key: true }
];
// Quantidade de NPCs gerados por profissão/região (além dos NPCs-chave)
const GEN = [
  ['village', 'ferreiro', 1], ['village', 'comerciante', 5], ['village', 'agricultor', 12], ['village', 'guarda', 6], ['village', 'cozinheiro', 2],
  ['village', 'pescador', 4], ['village', 'artesao', 9], ['village', 'estalajadeiro', 1], ['village', 'moleiro', 2], ['village', 'comerciante', 5],
  ['village', 'agricultor', 7], ['castle', 'cavaleiro', 9],
  ['japan', 'samurai', 5], ['japan', 'jp_comerciante', 6], ['japan', 'jp_artesao', 5], ['japan', 'jp_estalajadeiro', 3], ['japan', 'jp_cozinheiro', 2],
  ['japan', 'jardineiro', 3], ['japan', 'monge', 2], ['japan', 'jp_pescador', 2],
  ['village', 'artesao', 4], ['village', 'guarda', 2], ['village', 'comerciante', 2], ['village', 'pescador', 2],
  ['jungle', 'explorador', 5]
];
// Casas por região: [tag, capacidade]
export const HOMES = {
  village: [['house_t1', 4], ['house_t2', 4], ['house_t3', 4], ['house_t4', 4], ['tavern', 6], ['stable', 1], ['mill', 2],
    ...Array.from({ length: 10 }, (_, i) => [`house_c${i + 1}`, 5])],
  castle: [['barracks1', 5], ['barracks2', 5]],
  japan: [['jp_house1', 5], ['jp_house2', 5], ['jp_house3', 5], ['jp_house4', 5], ['jp_tea', 2], ['jp_inn', 8]],
  jungle: [['jg_camp', 6]], forest: [['hermit', 1]]
};

export function buildNpcDatabase() {
  const R = rng(20261201); const list = []; const used = new Set();
  const occupancy = {}; for (const reg in HOMES) for (const [h] of HOMES[reg]) occupancy[h] = 0;
  const nameFor = (region, f) => {
    for (let t = 0; t < 50; t++) {
      let n;
      if (region === 'japan') n = `${R.pick(f ? JP_F : JP_M)} ${R.pick(JP_SURN)}`;
      else if (region === 'jungle') n = `${R.pick(JG)} ${R.pick(['Kan', 'Yax', 'Balam', 'Ek', 'Chel'])}`;
      else n = `${R.pick(f ? FEMALE : MALE)} ${R.pick(SURN)}`;
      if (!used.has(n)) { used.add(n); return n; }
    }
    return `Habitante ${list.length + 1}`;
  };
  const pickHome = (region) => {
    const opts = HOMES[region].filter(([h, cap]) => occupancy[h] < cap);
    const [h] = opts.length ? R.pick(opts) : R.pick(HOMES[region]); occupancy[h]++; return h;
  };
  const mk = (o) => {
    const prof = PROFESSIONS[o.prof]; const pers = PERSONALITIES[o.pers];
    const shift = (R() - 0.5) * 1.2;
    const night = o.prof === 'guarda' && R() < 0.35;
    const wake = night ? 14 : Math.max(4.5, prof.hours[0] - 1 + shift * 0.5);
    return {
      id: o.id, name: o.name, female: !!o.f, region: o.region, profession: o.prof,
      title: prof.label[o.f ? 1 : 0], personality: o.pers, traits: { ...pers },
      home: o.home, work: o.work,
      schedule: night
        ? { wake, workStart: 18, lunch: 23, workEnd: 5.5, sleep: 7, night: true }
        : { wake, workStart: prof.hours[0] + shift * 0.4, lunch: 12 + R() * 1, workEnd: prof.hours[1] + shift * 0.5, sleep: Math.min(23.8, 21 + R() * 2 + (o.pers === 'festeiro' ? 1 : 0)) },
      needs: { hunger: 60 + R() * 40, thirst: 60 + R() * 40, energy: 70 + R() * 30, social: 40 + R() * 60 },
      relationships: { friends: [], family: [], rival: null },
      affinity: o.key ? 50 : 40 + Math.round(R() * 20),
      appearance: { model: 'mushroom', scale: 0.92 + R() * 0.2, tint: prof.tint.map((c) => Math.min(1, c * (0.92 + R() * 0.16))) },
      key: !!o.key,
      state: { activity: 'idle', target: null, x: null, z: null, indoor: false, until: 0, poi: null },
      flags: {}
    };
  };
  for (const k of KEY_NPCS) { used.add(k.name); occupancy[k.home] = (occupancy[k.home] || 0) + 1; list.push(mk(k)); }
  let n = list.length + 1;
  for (const [region, prof, count] of GEN) {
    for (let i = 0; i < count; i++) {
      const f = R() < 0.5 ? 1 : 0; const works = PROFESSIONS[prof].work;
      const pers = R.pick(Object.keys(PERSONALITIES));
      list.push(mk({ id: `npc_${String(n++).padStart(3, '0')}`, name: nameFor(region, f), f, prof, pers, home: pickHome(region), work: R.pick(works), region }));
    }
  }
  // famílias (mesma casa) e amizades (mesma região, afinidade de personalidade)
  const byHome = {}; list.forEach((p) => (byHome[p.home] ||= []).push(p));
  for (const arr of Object.values(byHome)) for (const p of arr) p.relationships.family = arr.filter((q) => q !== p).map((q) => q.id);
  for (const p of list) {
    const same = list.filter((q) => q !== p && q.region === p.region);
    const nf = 2 + Math.floor(p.traits.social * 3);
    for (let i = 0; i < nf && same.length; i++) { const q = R.pick(same); if (!p.relationships.friends.includes(q.id)) p.relationships.friends.push(q.id); }
    if (R() < 0.25) p.relationships.rival = R.pick(same).id;
  }
  return list;
}
