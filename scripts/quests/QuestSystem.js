import { QUESTS, FAVOR_TEMPLATES } from './QuestData.js';
import { ITEMS } from './Items.js';
import { bus } from '../core/EventBus.js';
import { rng } from '../core/MathUtil.js';
import { hashId } from '../npcs/NpcRoutines.js';

// Sistema de missões: estado, objetivos, progresso, recompensas, escolhas e favores de NPCs comuns.
export class QuestSystem {
  constructor(game) {
    this.game = game; this.state = {}; this.favors = {}; this.flags = {}; this.tracked = null; this.timer = 0;
    bus.on('enemy:killed', ({ type }) => this.onKill(type));
    bus.on('item:gained', () => this.checkCollect());
  }
  init() { for (const [id, q] of Object.entries(QUESTS)) if (q.auto && !this.state[id]) this.accept(id, true); }
  status(id) {
    const s = this.state[id]; if (s) return s.status;
    const q = QUESTS[id]; return (q.requires || []).every((r) => this.state[r]?.status === 'done') ? 'available' : 'locked';
  }
  stage(id) { const s = this.state[id]; return s ? QUESTS[id].stages[s.stage] : null; }
  active() { return Object.keys(this.state).filter((id) => this.state[id].status === 'active'); }
  offersFor(npcId) { return Object.keys(QUESTS).filter((id) => { const q = QUESTS[id]; const st = this.status(id); return (q.giver === npcId || q.altGiver === npcId) && (st === 'available' || st === 'declined'); }); }
  accept(id, silent) {
    const q = QUESTS[id]; this.state[id] = { status: 'active', stage: 0, progress: q.stages[0].obj.map(() => 0) };
    if (q.startItems) for (const [it, n] of Object.entries(q.startItems)) this.game.inventory.add(it, n);
    if (!this.tracked || q.type === 'main') this.tracked = id;
    if (!silent) { bus.emit('banner', { title: 'Nova missão', text: q.title }); bus.emit('sfx', 'quest'); }
    this.checkCollect(); bus.emit('quest:updated');
  }
  decline(id, npc) { this.state[id] = { status: 'declined' }; if (npc) npc.affinity = Math.max(0, npc.affinity - 5); bus.emit('quest:updated'); }
  reconsider(id) { delete this.state[id]; this.accept(id); }

  onKill(type) {
    for (const id of this.active()) { const st = this.stage(id); st.obj.forEach((o, i) => { if (o.type === 'kill' && (o.enemy === type || o.enemy === 'any') && this.state[id].progress[i] < o.count) { this.state[id].progress[i]++; bus.emit('toast', `${QUESTS[id].title}: ${this.state[id].progress[i]}/${o.count}`); } }); this.tryAdvance(id); }
  }
  checkCollect() {
    for (const id of this.active()) { const st = this.stage(id); if (!st) continue; st.obj.forEach((o, i) => { if (o.type === 'collect') this.state[id].progress[i] = Math.min(o.count, this.game.inventory.count(o.item)); }); this.tryAdvance(id); }
  }
  update(dt) {
    this.timer -= dt; if (this.timer > 0) return; this.timer = 0.5;
    const p = this.game.player.pos;
    for (const id of this.active()) { const st = this.stage(id); st.obj.forEach((o, i) => { if (o.type === 'reach' && Math.hypot(p.x - o.x, p.z - o.z) < o.r) this.state[id].progress[i] = 1; }); this.tryAdvance(id); }
  }
  objDone(id, i) { const o = this.stage(id).obj[i]; const v = this.state[id].progress[i]; return o.type === 'kill' || o.type === 'collect' ? v >= o.count : v >= 1; }
  tryAdvance(id) {
    const s = this.state[id]; if (!s || s.status !== 'active') return false;
    const st = QUESTS[id].stages[s.stage];
    if (!st.obj.every((_, i) => this.objDone(id, i))) return false;
    s.stage++;
    if (s.stage >= QUESTS[id].stages.length) { this.complete(id); return true; }
    s.progress = QUESTS[id].stages[s.stage].obj.map(() => 0);
    bus.emit('toast', `📜 ${QUESTS[id].stages[s.stage].text}`); this.checkCollect(); bus.emit('quest:updated');
    return true;
  }
  complete(id) {
    const q = QUESTS[id]; this.state[id].status = 'done'; const g = this.game; const r = q.rewards || {};
    if (r.xp) g.progression.addXp(r.xp); if (r.coins) g.inventory.add('coins', r.coins);
    for (const [it, n] of Object.entries(r.items || {})) g.inventory.add(it, n);
    for (const [npc, a] of Object.entries(r.affinity || {})) { const n = g.npcs.byId.get(npc); if (n) n.affinity = Math.min(100, n.affinity + a); }
    // a vila inteira reage às missões concluídas
    for (const n of g.npcs.npcs) if (n.region === (g.npcs.byId.get(q.giver)?.region)) n.affinity = Math.min(100, n.affinity + (q.type === 'main' ? 3 : 1));
    if (this.tracked === id) this.tracked = this.active()[0] || null;
    bus.emit('banner', { title: 'Missão concluída!', text: q.title }); bus.emit('sfx', 'quest_done'); bus.emit('quest:updated');
    if (q.type === 'main') setTimeout(() => this.game.saveGame(true), 500);
  }
  // Objetivos que podem ser resolvidos conversando com este NPC
  npcActions(npcId) {
    const out = [];
    for (const id of this.active()) {
      const st = this.stage(id); st.obj.forEach((o, i) => {
        if (this.objDone(id, i)) return;
        if (o.type === 'talk' && o.npc === npcId) out.push({ id, i, o, label: `💬 ${QUESTS[id].title}` });
        if (o.type === 'deliver' && o.npc === npcId) out.push({ id, i, o, label: `📦 Entregar ${o.count}× ${ITEMS[o.item].name}`, ok: this.game.inventory.count(o.item) >= o.count });
        if (o.type === 'choice' && o.npcs.includes(npcId) && this.game.inventory.count(o.item)) out.push({ id, i, o, label: `💠 Entregar o ${ITEMS[o.item].name}`, choice: true });
      });
    }
    return out;
  }
  resolveAction(a, npcId) {
    const s = this.state[a.id];
    if (a.o.type === 'deliver') { if (!this.game.inventory.remove(a.o.item, a.o.count)) return false; }
    if (a.o.type === 'choice') {
      this.game.inventory.remove(a.o.item, 1); this.flags.shardTo = npcId;
      for (const other of a.o.npcs) { const n = this.game.npcs.byId.get(other); if (n) n.affinity = Math.max(0, Math.min(100, n.affinity + (other === npcId ? 20 : -8))); }
      const region = this.game.npcs.byId.get(npcId)?.region;
      for (const n of this.game.npcs.npcs) if (n.region === region) n.affinity = Math.min(100, n.affinity + 4);
    }
    s.progress[a.i] = 1; this.tryAdvance(a.id); return true;
  }
  campAllowed(camp) { return this.status(camp.quest) === 'active' && this.state[camp.quest].stage === 0; }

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

  serialize() { return { state: this.state, favors: this.favors, flags: this.flags, tracked: this.tracked }; }
  restore(d) { if (!d) return; this.state = d.state || {}; this.favors = d.favors || {}; this.flags = d.flags || {}; this.tracked = d.tracked || null; }
}
