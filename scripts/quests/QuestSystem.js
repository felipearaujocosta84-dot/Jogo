import { QUESTS, FAVOR_TEMPLATES } from './QuestData.js';
import { CAMPAIGN, CAMPAIGN_IDS, CHAPTERS } from './Campaign.js';
import { ITEMS } from './Items.js';
import { bus } from '../core/EventBus.js';
import { rng } from '../core/MathUtil.js';
import { hashId } from '../npcs/NpcRoutines.js';
import { PLAYER_NAME } from './DialogueData.js';

export const fillName = (t) => String(t || '').replaceAll('{nome}', PLAYER_NAME);
const COUNTED = ['kill', 'collect'];

// Sistema de missões: campanha (30 missões encadeadas em 6 capítulos), secundárias e favores de NPCs.
// Objetivos: talk, reach, inspect, treasure, puzzle, protect, kill, boss, collect, deliver, choice.
export class QuestSystem {
  constructor(game) {
    this.game = game; this.state = {}; this.favors = {}; this.flags = {}; this.tracked = null; this.timer = 0;
    this.chaptersDone = {}; this.campaignDone = false;
    bus.on('enemy:killed', ({ enemy, type }) => this.onKill(type, enemy));
    bus.on('item:gained', () => this.checkCollect());
  }
  // Começa a campanha (primeira missão) se ainda não começou
  init() {
    if (!this.state[CAMPAIGN_IDS[0]]) this.accept(CAMPAIGN_IDS[0], true, true);
    // saves antigos: garante que a próxima missão da campanha esteja ativa
    this.ensureCampaignNext();
  }
  status(id) {
    const s = this.state[id]; if (s) return s.status;
    const q = QUESTS[id]; return (q.requires || []).every((r) => this.state[r]?.status === 'done') ? 'available' : 'locked';
  }
  stage(id) { const s = this.state[id]; return s && s.status === 'active' ? QUESTS[id].stages[s.stage] : null; }
  active() { return Object.keys(this.state).filter((id) => this.state[id].status === 'active'); }
  currentCampaign() { return CAMPAIGN_IDS.find((id) => this.state[id]?.status === 'active') || null; }
  campaignProgress() { return CAMPAIGN_IDS.filter((id) => this.state[id]?.status === 'done').length; }
  offersFor(npcId) { return Object.keys(QUESTS).filter((id) => { const q = QUESTS[id]; if (q.campaign) return false; const st = this.status(id); return (q.giver === npcId || q.altGiver === npcId) && (st === 'available' || st === 'declined'); }); }

  accept(id, silent, noScene) {
    const q = QUESTS[id]; this.state[id] = { status: 'active', stage: 0, progress: q.stages[0].obj.map(() => 0) };
    if (q.startItems) for (const [it, n] of Object.entries(q.startItems)) this.game.inventory.add(it, n);
    if (!this.tracked || q.type === 'main') this.tracked = id;
    if (!silent) { bus.emit('banner', { title: q.campaign ? `Missão ${q.order}/30` : 'Nova missão', text: q.title }); bus.emit('sfx', 'quest'); }
    if (q.scenes?.start && !noScene) bus.emit('story:scene', { id: q.scenes.start });
    this.checkCollect(); bus.emit('quest:updated'); bus.emit('quest:stage', { id });
  }
  decline(id, npc) { this.state[id] = { status: 'declined' }; if (npc) npc.affinity = Math.max(0, npc.affinity - 5); bus.emit('quest:updated'); }
  reconsider(id) { delete this.state[id]; this.accept(id); }
  ensureCampaignNext() {
    if (this.currentCampaign()) return;
    const next = CAMPAIGN_IDS.find((id) => !this.state[id] && this.status(id) === 'available');
    if (next) this.accept(next, false);
  }

  // ---------- progresso ----------
  _bump(pred, by = 1) {
    let changed = false;
    for (const id of this.active()) {
      const st = this.stage(id); if (!st) continue;
      st.obj.forEach((o, i) => {
        if (this.objDone(id, i) || !pred(o)) return;
        this.state[id].progress[i] += by; changed = true;
        if (COUNTED.includes(o.type)) bus.emit('toast', `${QUESTS[id].title}: ${this.state[id].progress[i]}/${o.count}`);
      });
      this.tryAdvance(id);
    }
    if (changed) bus.emit('quest:updated');
    return changed;
  }
  onKill(type, enemy) {
    const campId = enemy?.camp?.id;
    this._bump((o) => {
      if (o.type === 'kill') return (o.enemy === type || o.enemy === 'any') && (!o.camp || o.camp.id === campId || o.anyCamp);
      if (o.type === 'boss') { const cid = typeof o.camp === 'string' ? o.camp : o.camp.id; return enemy?.def?.boss && cid === campId; }
      return false;
    });
  }
  // inspeção, tesouro, enigma, proteção concluídos no mundo (QuestWorld)
  markObjective(kind, objId) { return this._bump((o) => o.type === kind && o.id === objId); }
  checkCollect() {
    for (const id of this.active()) { const st = this.stage(id); if (!st) continue; st.obj.forEach((o, i) => { if (o.type === 'collect') this.state[id].progress[i] = Math.min(o.count, this.game.inventory.count(o.item)); }); this.tryAdvance(id); }
  }
  update(dt) {
    this.timer -= dt; if (this.timer > 0) return; this.timer = 0.5;
    const p = this.game.player.pos;
    for (const id of this.active()) { const st = this.stage(id); if (!st) continue; st.obj.forEach((o, i) => { if (o.type === 'reach' && !this.objDone(id, i) && Math.hypot(p.x - o.x, p.z - o.z) < o.r) { this.state[id].progress[i] = 1; bus.emit('toast', `📍 ${o.label}`); } }); this.tryAdvance(id); }
  }
  objDone(id, i) { const st = this.stage(id); if (!st) return true; const o = st.obj[i]; const v = this.state[id].progress[i]; return COUNTED.includes(o.type) ? v >= o.count : v >= 1; }
  tryAdvance(id) {
    const s = this.state[id]; if (!s || s.status !== 'active') return false;
    const st = QUESTS[id].stages[s.stage];
    if (!st.obj.every((_, i) => this.objDone(id, i))) return false;
    s.stage++;
    if (s.stage >= QUESTS[id].stages.length) { this.complete(id); return true; }
    s.progress = QUESTS[id].stages[s.stage].obj.map(() => 0);
    bus.emit('toast', `📜 ${fillName(QUESTS[id].stages[s.stage].text)}`); this.checkCollect(); bus.emit('quest:updated'); bus.emit('quest:stage', { id });
    return true;
  }
  complete(id) {
    const q = QUESTS[id]; this.state[id].status = 'done'; this.state[id].doneDay = this.game.dayNight.day; const g = this.game; const r = q.rewards || {};
    if (r.xp) g.progression.addXp(r.xp); if (r.coins) g.inventory.add('coins', r.coins);
    for (const [it, n] of Object.entries(r.items || {})) g.inventory.add(it, n);
    for (const [npc, a] of Object.entries(r.affinity || {})) { const n = g.npcs.byId.get(npc); if (n) n.affinity = Math.min(100, n.affinity + a); }
    const region = g.npcs.byId.get(q.giver || q.npcs?.[0])?.region;
    if (region) for (const n of g.npcs.npcs) if (n.region === region) n.affinity = Math.min(100, n.affinity + (q.type === 'main' ? 3 : 1));
    if (this.tracked === id) this.tracked = null;
    bus.emit('banner', { title: 'Missão concluída!', text: q.title }); bus.emit('sfx', 'quest_done');
    bus.emit('quest:stage', { id });
    if (q.scenes?.end) bus.emit('story:scene', { id: q.scenes.end });
    if (q.campaign) {
      // recompensa de capítulo ao concluir a última missão do capítulo
      const chapterIds = CAMPAIGN.filter((m) => m.chapter === q.chapter).map((m) => m.id);
      if (chapterIds.every((cid) => this.state[cid]?.status === 'done') && !this.chaptersDone[q.chapter]) {
        this.chaptersDone[q.chapter] = true; const ch = CHAPTERS[q.chapter - 1]; const cr = ch.reward;
        if (cr.xp) g.progression.addXp(cr.xp); if (cr.coins) g.inventory.add('coins', cr.coins);
        for (const [it, n] of Object.entries(cr.items || {})) g.inventory.add(it, n);
        setTimeout(() => bus.emit('banner', { title: `Capítulo ${q.chapter} concluído!`, text: ch.title }), 2200);
      }
      if (id === CAMPAIGN_IDS[CAMPAIGN_IDS.length - 1]) { this.campaignDone = true; bus.emit('story:complete'); }
      // libera e inicia a próxima missão da campanha
      setTimeout(() => { this.ensureCampaignNext(); bus.emit('quest:updated'); }, q.scenes?.end ? 400 : 2600);
    }
    if (!this.tracked) this.tracked = this.currentCampaign() || this.active()[0] || null;
    bus.emit('quest:updated');
    if (q.type === 'main') setTimeout(() => this.game.saveGame(true), 500);
  }

  // Objetivos resolvidos conversando com este NPC
  npcActions(npcId) {
    const out = [];
    for (const id of this.active()) {
      const st = this.stage(id); if (!st) continue;
      st.obj.forEach((o, i) => {
        if (this.objDone(id, i)) return;
        if (o.type === 'talk' && o.npc === npcId) out.push({ id, i, o, label: `💬 ${QUESTS[id].title}`, scene: o.scene });
        if (o.type === 'deliver' && o.npc === npcId) out.push({ id, i, o, label: `📦 Entregar ${o.count}× ${ITEMS[o.item].name}`, ok: this.game.inventory.count(o.item) >= o.count });
        if (o.type === 'choice' && o.npcs.includes(npcId) && this.game.inventory.count(o.item)) out.push({ id, i, o, label: `💠 Entregar o ${ITEMS[o.item].name}`, choice: true });
      });
    }
    return out;
  }
  resolveAction(a, npcId) {
    const s = this.state[a.id]; if (!s || s.status !== 'active') return false;
    if (a.o.type === 'deliver') { if (!this.game.inventory.remove(a.o.item, a.o.count)) return false; }
    if (a.o.type === 'choice') {
      this.game.inventory.remove(a.o.item, 1); this.flags.shardTo = npcId;
      for (const other of a.o.npcs) { const n = this.game.npcs.byId.get(other); if (n) n.affinity = Math.max(0, Math.min(100, n.affinity + (other === npcId ? 20 : -8))); }
      const region = this.game.npcs.byId.get(npcId)?.region;
      for (const n of this.game.npcs.npcs) if (n.region === region) n.affinity = Math.min(100, n.affinity + 4);
    }
    s.progress[a.i] = 1; this.tryAdvance(a.id); bus.emit('quest:updated'); return true;
  }
  // acampamentos de chefes de missão só aparecem quando a missão pede
  campAllowed(camp) { if (camp.questCamp) return true; return this.active().some((id) => this.stage(id)?.obj.some((o) => o.type === 'boss' && (o.camp === camp.id || o.camp?.id === camp.id))); }
  // NPCs da história esperam no local enquanto a missão precisa deles
  storyHold(npcId) {
    for (const id of this.active()) {
      const st = this.stage(id); if (!st) continue;
      for (const [i, o] of st.obj.entries()) if (!this.objDone(id, i) && (o.npc === npcId || o.npcs?.includes(npcId)) && ['talk', 'deliver', 'choice', 'protect'].includes(o.type)) return { quest: id, x: o.type === 'protect' ? o.x : null, z: o.type === 'protect' ? o.z : null };
    }
    return null;
  }
  // posições de objetivos atuais (marcadores no mapa e no mundo)
  targets(id = this.tracked) {
    const st = id && this.stage(id); if (!st) return [];
    const out = [];
    st.obj.forEach((o, i) => {
      if (this.objDone(id, i)) return;
      if (['reach', 'inspect', 'treasure', 'protect'].includes(o.type)) out.push({ x: o.x, z: o.z, label: o.label });
      else if (o.type === 'puzzle') out.push({ x: o.stones[0].x, z: o.stones[0].z, label: 'Enigma' });
      else if ((o.type === 'kill' || o.type === 'boss') && o.camp) { const c = typeof o.camp === 'string' ? this.game.enemies.campById(o.camp) : o.camp; if (c) out.push({ x: c.x, z: c.z, label: c.title || 'Inimigos' }); }
      for (const nid of o.npc ? [o.npc] : o.npcs || []) { const n = this.game.npcs.byId.get(nid); if (n) out.push({ x: n.state.x, z: n.state.z, label: n.name }); }
    });
    return out;
  }

  // ---------- favores de NPCs comuns ----------
  favorFor(npc) {
    const f = this.favors[npc.id]; if (f) return f;
    const day = this.game.dayNight.day; if (npc.key || npc.affinity < 42) return null;
    const R = rng((hashId(npc.id) + day * 977) >>> 0); if (R() > 0.4) return null;
    const t = FAVOR_TEMPLATES[Math.floor(R() * FAVOR_TEMPLATES.length)];
    if (t.kind === 'deliver') {
      const friendId = npc.relationships.friends.find((id) => id !== npc.id); const friend = friendId && this.game.npcs.byId.get(friendId); if (!friend) return null;
      return { kind: 'deliver', giver: npc.id, target: friend.id, text: t.text(friend.name), status: 'offer', day };
    }
    const n = t.count[0] + Math.floor(R() * (t.count[1] - t.count[0] + 1));
    return { kind: 'fetch', giver: npc.id, item: t.item, count: n, text: t.text(n), status: 'offer', day };
  }
  acceptFavor(npc, f) { f.status = 'active'; this.favors[npc.id] = f; bus.emit('toast', `Favor aceito: ${npc.name}`); bus.emit('quest:updated'); }
  favorReward(npc, extra = 0) { const g = this.game; g.inventory.add('coins', 12 + extra); g.progression.addXp(25); npc.affinity = Math.min(100, npc.affinity + 8); }
  activeFavors() { return Object.values(this.favors).filter((f) => f.status === 'active'); }

  serialize() { return { state: this.state, favors: this.favors, flags: this.flags, tracked: this.tracked, chaptersDone: this.chaptersDone, campaignDone: this.campaignDone }; }
  restore(d) {
    if (!d) return;
    // saves da versão anterior: missões principais antigas são descartadas (a campanha recomeça no capítulo 1)
    this.state = Object.fromEntries(Object.entries(d.state || {}).filter(([id]) => QUESTS[id]));
    this.favors = d.favors || {}; this.flags = d.flags || {}; this.tracked = QUESTS[d.tracked] ? d.tracked : null;
    this.chaptersDone = d.chaptersDone || {}; this.campaignDone = !!d.campaignDone;
  }
}
