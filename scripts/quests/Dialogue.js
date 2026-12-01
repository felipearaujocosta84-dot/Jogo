import { QUESTS } from './QuestData.js';
import { ITEMS, SHOPS } from './Items.js';
import { PROFESSIONS, PERSONALITIES } from '../npcs/NpcDatabase.js';
import { PROFESSION_TALK, RUMORS, greetingFor, PLAYER_NAME } from './DialogueData.js';
import { bus } from '../core/EventBus.js';

// Árvore de diálogo gerada dinamicamente para cada NPC (missões, favores, comércio, presentes, conversa).
export class Dialogue {
  constructor(game) { this.game = game; this.ui = null; this.ag = null; }
  open(ag) {
    const g = this.game; this.ag = ag; const n = ag.n;
    g.npcs.beginTalk(ag); g.player.setState('talk'); g.player.faceTowards(ag.pos.x, ag.pos.z);
    n.flags.lastTalkDay ??= -1;
    this.show(this.root());
  }
  close() {
    if (!this.ag) return; this.game.npcs.endTalk(this.ag); this.ag = null; this.game.player.setState('move'); this.ui.hide();
  }
  header() { const n = this.ag.n; return { name: n.name, title: `${n.title} · ${PERSONALITIES[n.personality].label}`, affinity: n.affinity }; }
  show(node) { if (!this.ag) return; this.ui.show({ ...this.header(), ...node }); }
  say(text, back = true) { this.show({ text, options: back ? [{ label: 'Voltar', action: () => this.show(this.root()) }] : [{ label: 'Até logo', action: () => this.close() }] }); }

  root() {
    const g = this.game, n = this.ag.n, q = g.quests;
    let text = this.reaction(n);
    const options = [];
    // objetivos de missão resolvidos com este NPC
    for (const a of q.npcActions(n.id)) options.push({ label: a.label, cls: 'quest', action: () => this.questAction(a) });
    // missões oferecidas
    for (const id of q.offersFor(n.id)) options.push({ label: `📜 ${QUESTS[id].title}${q.status(id) === 'declined' ? ' (reconsiderar)' : ''}`, cls: 'quest', action: () => this.offer(id) });
    // favores
    const fav = q.favorFor(n);
    if (fav && fav.status === 'offer') options.push({ label: '🙏 Pedir um favor?', cls: 'quest', action: () => this.favor(fav) });
    if (fav && fav.status === 'active' && fav.kind === 'fetch') options.push({ label: `📦 Entregar ${fav.count}× ${ITEMS[fav.item].name}`, cls: 'quest', action: () => this.finishFetch(fav) });
    for (const f of q.activeFavors()) if (f.kind === 'deliver' && f.target === n.id) options.push({ label: `✉️ Entregar recado de ${g.npcs.byId.get(f.giver).name}`, cls: 'quest', action: () => this.finishDeliver(f) });
    options.push({ label: '💬 Conversar', action: () => this.chat() });
    const shop = PROFESSIONS[n.profession].shop; if (shop) options.push({ label: '🪙 Comerciar', action: () => this.trade(shop) });
    const gifts = ['fish', 'herb', 'amethyst_cap', 'bread', 'tea', 'radish'].filter((i) => g.inventory.count(i));
    if (gifts.length) options.push({ label: '🎁 Presentear', action: () => this.gift(gifts) });
    options.push({ label: '👋 Até logo', action: () => this.close() });
    return { text, options };
  }
  reaction(n) {
    const g = this.game, f = g.quests.flags;
    if (f.shardTo && (n.id === 'npc_001' || n.id === 'npc_008')) {
      if (f.shardTo === n.id) return n.id === 'npc_001' ? `Graças ao fragmento, a luz protege Pedravale. Obrigada, ${PLAYER_NAME}.` : 'A floresta respira melhor com o fragmento aqui. Fez a escolha sábia.';
      return n.id === 'npc_001' ? 'Você confiou o fragmento ao ermitão... Respeito sua escolha, mas a vila esperava mais.' : 'O fragmento ficou com a prefeita. Espero que saibam guardá-lo.';
    }
    if (n.affinity < 25) return 'O que você quer? Estou ocupado.';
    const s = n.state; const act = g.npcs.activityLabel(n).toLowerCase();
    const base = greetingFor(n, g);
    const needs = n.needs.hunger < 30 ? ' Estou morrendo de fome...' : n.needs.energy < 25 ? ' Que cansaço...' : '';
    return `${base} ${s.activity === 'work' ? 'Estou no trabalho, mas tenho um minuto.' : `(${act})`}${needs}`;
  }
  questAction(a) {
    const g = this.game; const q = QUESTS[a.id];
    if (a.o.type === 'deliver' && !a.ok) { this.say(`Ainda não. Preciso de ${a.o.count}× ${ITEMS[a.o.item].name}.`); return; }
    // conversas da história viram cenas cinematográficas
    if (a.scene) { const npcId = this.ag.n.id; this.close(); g.cinematics.play(a.scene).then(() => g.quests.resolveAction(a, npcId)); return; }
    const wasLast = g.quests.state[a.id].stage === q.stages.length - 1;
    g.quests.resolveAction(a, this.ag.n.id);
    const done = g.quests.status(a.id) === 'done';
    this.show({ text: done && wasLast ? (q.done ? q.done.replace('{nome}', PLAYER_NAME) : `Missão "${q.title}" concluída!`) : `Obrigado! ${g.quests.stage(a.id)?.text || ''}`, options: [{ label: 'Continuar', action: () => this.show(this.root()) }] });
  }
  offer(id) {
    const g = this.game; const q = QUESTS[id]; const n = this.ag.n;
    this.show({ text: q.offer || q.desc, options: [
      { label: '✅ Aceitar', cls: 'quest', action: () => { if (g.quests.status(id) === 'declined') g.quests.reconsider(id); else g.quests.accept(id); n.affinity = Math.min(100, n.affinity + 3); this.say('Conto com você!'); } },
      { label: '❌ Recusar', action: () => { g.quests.decline(id, n); this.say(n.personality === 'rabugento' ? 'Tsc. Eu sabia.' : 'Que pena... Se mudar de ideia, estarei por aqui.'); } }
    ] });
  }
  favor(f) {
    const n = this.ag.n;
    this.show({ text: f.text, options: [
      { label: '✅ Claro!', cls: 'quest', action: () => { this.game.quests.acceptFavor(n, f); this.say('Muito obrigado!'); } },
      { label: '❌ Agora não', action: () => { f.status = 'declined'; this.game.quests.favors[n.id] = f; n.affinity = Math.max(0, n.affinity - 2); this.say('Tudo bem...'); } }
    ] });
  }
  finishFetch(f) {
    const g = this.game, n = this.ag.n;
    if (!g.inventory.remove(f.item, f.count)) { this.say(`Ainda preciso de ${f.count}× ${ITEMS[f.item].name}.`); return; }
    f.status = 'done'; g.quests.favorReward(n, f.count * 4); bus.emit('quest:updated'); this.say('Você é um anjo! Tome, pela ajuda.');
  }
  finishDeliver(f) {
    const g = this.game, n = this.ag.n; const giver = g.npcs.byId.get(f.giver);
    f.status = 'done'; g.quests.favorReward(giver); n.affinity = Math.min(100, n.affinity + 4); bus.emit('quest:updated');
    this.say(`Um recado de ${giver.name}? Obrigado por trazer, ${PLAYER_NAME}!`);
  }
  chat() {
    const g = this.game, n = this.ag.n; const lines = PROFESSION_TALK[n.profession] || ['...'];
    const day = g.dayNight.day; let text = lines[Math.floor(Math.random() * lines.length)];
    if (Math.random() < 0.4) text += ' ' + RUMORS[Math.floor(Math.random() * RUMORS.length)];
    const friend = n.relationships.friends[0] && g.npcs.byId.get(n.relationships.friends[0]);
    if (friend && Math.random() < 0.3) text += ` Ah, e se vir ${friend.name}, mande lembranças!`;
    if (n.flags.lastTalkDay !== day) { n.flags.lastTalkDay = day; n.affinity = Math.min(100, n.affinity + 3); }
    this.say(text);
  }
  trade(shopId) {
    const g = this.game; const inv = g.inventory;
    const opts = SHOPS[shopId].map((id) => ({ label: `${ITEMS[id].icon} ${ITEMS[id].name} — ${ITEMS[id].price} 🪙`, disabled: inv.coins < ITEMS[id].price, action: () => { if (inv.buy(id)) bus.emit('sfx', 'coin'); this.trade(shopId); } }));
    const sellable = Object.keys(inv.items).filter((id) => ITEMS[id].type === 'material' && (ITEMS[id].sell || ITEMS[id].price));
    if (sellable.length) opts.push({ label: '💰 Vender materiais', action: () => this.sell(shopId) });
    opts.push({ label: 'Voltar', action: () => this.show(this.root()) });
    this.show({ text: `Você tem ${inv.coins} 🪙. O que vai levar?`, options: opts });
  }
  sell(shopId) {
    const inv = this.game.inventory;
    const opts = Object.keys(inv.items).filter((id) => ITEMS[id].type === 'material').map((id) => ({ label: `${ITEMS[id].icon} ${ITEMS[id].name} ×${inv.count(id)} — vende por ${ITEMS[id].sell ?? Math.floor(ITEMS[id].price / 2)} 🪙`, action: () => { inv.sell(id); bus.emit('sfx', 'coin'); this.sell(shopId); } }));
    opts.push({ label: 'Voltar', action: () => this.trade(shopId) });
    this.show({ text: `Você tem ${inv.coins} 🪙.`, options: opts });
  }
  gift(list) {
    const g = this.game, n = this.ag.n;
    const opts = list.map((id) => ({ label: `${ITEMS[id].icon} ${ITEMS[id].name}`, action: () => {
      g.inventory.remove(id, 1); const loved = (n.profession.includes('cozinheiro') && ['herb', 'fish'].includes(id)) || (n.profession === 'eremita' && id === 'amethyst_cap') || (n.region === 'japan' && id === 'tea');
      n.affinity = Math.min(100, n.affinity + (loved ? 12 : 5)); this.say(loved ? 'Isso é perfeito! Muito obrigado!' : 'Que gentileza! Obrigado.');
    } }));
    opts.push({ label: 'Voltar', action: () => this.show(this.root()) });
    this.show({ text: 'O que você quer dar?', options: opts });
  }
}
