// Gerenciador de missoes, condicoes e acoes de dialogo.
RPG.npcName = function (id) {
  if (RPG.CHARACTERS[id]) return RPG.CHARACTERS[id].name;
  if (RPG.NPCS[id]) return RPG.NPCS[id].name;
  return id;
};
// NPC recebe/mexe em algo: toca os quadros de "interagir" da folha dele
RPG.pokeNpc = function (id) { const n = RPG.scene && RPG.scene.npcById && RPG.scene.npcById(id); if (n) n.interactT = 1600; };
// [principal, alternativo] -> o primeiro que nao for o protagonista
RPG.resolveNpc = function (ref) {
  if (!Array.isArray(ref)) return ref;
  return ref.find((r) => r !== RPG.state.charId) || ref[ref.length - 1];
};

RPG.Cond = function (c) {
  if (!c) return true;
  const s = RPG.state;
  if (c.any) return c.any.some((x) => RPG.Cond(x));
  if (c.flag && s.flags[c.flag[0]] !== c.flag[1]) return false;
  if (c.gold && s.gold < c.gold) return false;
  if (c.item && RPG.Inv.count(c.item[0]) < c.item[1]) return false;
  if (c.charIs && s.charId !== c.charIs) return false;
  if (c.charNot && s.charId === c.charNot) return false;
  if (c.level && s.level < c.level) return false;
  if (c.rel && (s.rel[c.rel[0]] || 0) < c.rel[1]) return false;
  if (c.quest && !(s.quests[c.quest] && s.quests[c.quest].st === 'done')) return false;
  if (c.time) { const h = (s.time / 60) % 24; const [a, b] = c.time; if (a < b ? (h < a || h >= b) : (h < a && h >= b)) return false; }
  return true;
};

RPG.Quests = {
  def(id) { return RPG.QUESTS[id]; },
  st(id) { return RPG.state.quests[id]; },
  isActive(id) { const q = this.st(id); return q && q.st === 'active'; },
  isDone(id) { const q = this.st(id); return q && q.st === 'done'; },
  target(id) {
    const d = this.def(id);
    for (const step of d.steps) for (const o of step.obj) if (Array.isArray(o.npc)) return RPG.resolveNpc(o.npc);
    return null;
  },
  fmt(text, qid, npc) {
    const s = RPG.state;
    let t = String(text).replace(/\{player\}/g, RPG.CHARACTERS[s.charId].name);
    if (qid) { const tg = this.target(qid); if (tg) t = t.replace(/\{target\}/g, RPG.npcName(tg)); }
    if (npc) t = t.replace(/\{npc\}/g, RPG.npcName(npc));
    return t;
  },
  title(id) { return this.fmt(this.def(id).title, id); },
  reqOk(id) {
    const d = this.def(id);
    if (!d.req) return true;
    if (d.req.quest && !this.isDone(d.req.quest)) return false;
    if (d.req.level && RPG.state.level < d.req.level && !d.auto) return false;
    return true;
  },
  giverOf(id) { return RPG.resolveNpc(this.def(id).giver); },
  // missoes que este NPC pode oferecer agora
  offersFor(npc) {
    const out = [];
    for (const id in RPG.QUESTS) {
      const d = RPG.QUESTS[id];
      if (d.auto || this.st(id) || this.giverOf(id) !== npc || !this.reqOk(id)) continue;
      out.push(id);
    }
    return out;
  },
  start(id, silent) {
    if (this.st(id)) return;
    RPG.state.quests[id] = { st: 'active', step: 0, prog: [] };
    this.enterStep(id);
    if (!silent) { RPG.events.emit('toast', `Nova missão: ${this.title(id)}`, 'quest'); RPG.Audio.sfx('questStart'); }
    if (!RPG.state.tracked) RPG.state.tracked = id;
    RPG.events.emit('quests');
  },
  curStep(id) { const q = this.st(id); return q && q.st === 'active' ? this.def(id).steps[q.step] : null; },
  enterStep(id) {
    const q = this.st(id), d = this.def(id);
    // pula etapas condicionais
    while (q.step < d.steps.length && d.steps[q.step].skipUnless && RPG.state.flags[d.steps[q.step].skipUnless[0]] !== d.steps[q.step].skipUnless[1]) q.step++;
    if (q.step >= d.steps.length) return this.complete(id);
    const step = d.steps[q.step];
    q.prog = step.obj.map(() => 0);
    for (const o of step.obj) {
      if (o.spawn) RPG.events.emit('spawnGroup', o.spawn.group, id);
    }
    RPG.events.emit('questStep', id, step);
    this.checkPassive(id);
  },
  objDone(id, i) {
    const q = this.st(id), o = this.def(id).steps[q.step].obj[i];
    if (o.type === 'collect') return RPG.Inv.count(o.item) >= o.n;
    if (o.type === 'kill') return q.prog[i] >= o.n;
    if (o.type === 'boss') return !!(RPG.state.bosses && RPG.state.bosses[o.boss]);
    return q.prog[i] >= 1;
  },
  objText(id, i) {
    const q = this.st(id), o = this.def(id).steps[q.step].obj[i];
    const lbl = o.label || '';
    if (o.type === 'collect') return `${RPG.ITEMS[o.item].name}: ${Math.min(RPG.Inv.count(o.item), o.n)}/${o.n}`;
    if (o.type === 'kill') return `${RPG.ENEMIES[o.enemy].name}: ${Math.min(q.prog[i], o.n)}/${o.n}`;
    if (o.type === 'boss') { const ok = RPG.state.bosses && RPG.state.bosses[o.boss]; if (ok) q.prog[i] = 1; return `${RPG.ENEMIES[o.boss].name} ${ok ? '✔' : ''}`; }
    if (o.type === 'reach') return `${RPG.world.LOC[o.loc].label} ${q.prog[i] ? '✔' : ''}`;
    if (o.type === 'zone' || o.type === 'inspect') return `${lbl} ${q.prog[i] ? '✔' : ''}`;
    return '';
  },
  checkStep(id) {
    const q = this.st(id); if (!q || q.st !== 'active') return;
    const step = this.def(id).steps[q.step];
    if (step.obj.every((_, i) => this.objDone(id, i))) {
      q.step++;
      RPG.Audio.sfx('pickup');
      if (q.step >= this.def(id).steps.length) this.complete(id);
      else { this.enterStep(id); RPG.events.emit('toast', this.fmt(this.def(id).steps[q.step].desc, id), 'step'); }
    }
    RPG.events.emit('quests');
  },
  complete(id) {
    const q = this.st(id), d = this.def(id);
    q.st = 'done';
    const r = d.rewards || {};
    if (r.gold) RPG.Inv.add('gold', r.gold, true);
    if (r.items) for (const [it, n] of r.items) RPG.Inv.add(it, n, true);
    if (r.rel) for (const [npc, n] of r.rel) RPG.state.rel[npc] = (RPG.state.rel[npc] || 0) + n;
    RPG.events.emit('questDone', id);
    RPG.Audio.sfx('quest');
    if (r.xp) RPG.Prog.addXp(r.xp);
    if (RPG.state.tracked === id) RPG.state.tracked = this.activeList()[0] || null;
    if (d.next) setTimeout(() => this.startAuto(), 800);
    RPG.events.emit('quests');
    if (RPG.Settings.data.autosave) RPG.Save.save('auto');
  },
  startAuto() {
    for (const id in RPG.QUESTS) {
      const d = RPG.QUESTS[id]; if (!d.auto || this.st(id) || !this.reqOk(id)) continue;
      // missoes encadeadas so comecam quando a anterior termina
      const prev = Object.keys(RPG.QUESTS).find((k) => RPG.QUESTS[k].next === id);
      if (prev && !this.isDone(prev)) continue;
      this.start(id); if (d.cat === 'main') RPG.state.tracked = id;
    }
  },
  activeList() { return Object.keys(RPG.state.quests).filter((id) => RPG.state.quests[id].st === 'active'); },
  trackedTitle() { const t = RPG.state && RPG.state.tracked; return t && RPG.QUESTS[t] ? this.title(t) : ''; },
  // ---- gatilhos vindos do mundo ----
  each(fn) { for (const id of this.activeList()) { const step = this.curStep(id); if (step) step.obj.forEach((o, i) => fn(id, o, i)); } },
  onKill(enemy) { this.each((id, o, i) => { if (o.type === 'kill' && o.enemy === enemy) { this.st(id).prog[i]++; this.checkStep(id); } }); RPG.state.kills[enemy] = (RPG.state.kills[enemy] || 0) + 1; },
  mark(type, key, field) { this.each((id, o, i) => { if (o.type === type && o[field] === key && !this.st(id).prog[i]) { this.st(id).prog[i] = 1; this.checkStep(id); } }); },
  onInspect(idd) { this.mark('inspect', idd, 'id'); },
  onChest(idd) { this.mark('chest', idd, 'id'); },
  onZone(z) { this.mark('zone', z, 'zone'); },
  onEnter(interior) { this.mark('enter', interior, 'interior'); },
  onInv() { this.each((id, o) => { if (o.type === 'collect') this.checkStep(id); }); },
  checkPassive(id) {
    // objetivos que ja podem estar cumpridos (ex.: ja tem os itens, ja descobriu a zona)
    const step = this.curStep(id); if (!step) return;
    step.obj.forEach((o, i) => { if (o.type === 'zone' && RPG.state.discovered[o.zone]) this.st(id).prog[i] = 1; if (o.type === 'boss' && RPG.state.bosses && RPG.state.bosses[o.boss]) this.st(id).prog[i] = 1; });
    this.checkStep(id);
  },
  checkReach(tx, ty) {
    this.each((id, o, i) => {
      if ((o.type === 'reach' || o.type === 'race') && !this.st(id).prog[i]) {
        const L = RPG.world.LOC[o.loc];
        if (Math.hypot(tx - L.x, ty - L.y) <= Math.max(2.5, L.r * 0.6)) {
          if (o.type === 'race') { if (!RPG.state.timer) return; RPG.state.timer = null; RPG.events.emit('toast', 'Chegou a tempo!', 'quest'); }
          this.st(id).prog[i] = 1; this.checkStep(id);
        }
      }
      if (o.type === 'escort' && !this.st(id).prog[i]) {
        const L = RPG.world.LOC[o.loc], npc = RPG.resolveNpc(o.npc);
        const e = RPG.scene && RPG.scene.npcById(npc);
        if (e && Math.hypot(e.x / RPG.TILE - L.x, e.y / RPG.TILE - L.y) <= L.r + 1) { this.st(id).prog[i] = 1; this.checkStep(id); RPG.events.emit('escortDone', npc); }
      }
    });
  },
  // Retorna um dialogo de missao para este NPC (ou null)
  talkFor(npc) {
    for (const id of this.activeList()) {
      const step = this.curStep(id); if (!step) continue;
      for (let i = 0; i < step.obj.length; i++) {
        const o = step.obj[i]; if (this.st(id).prog[i]) continue;
        const who = o.npc ? RPG.resolveNpc(o.npc) : null; if (who !== npc) continue;
        if (o.type === 'talk') return { qid: id, dialog: o.dialog, done: () => { this.st(id).prog[i] = 1; this.checkStep(id); } };
        if (o.type === 'deliver') {
          const has = RPG.Inv.count(o.item) >= o.n && (!o.take2 || RPG.Inv.count(o.take2[0]) >= o.take2[1]);
          if (!has) return { qid: id, dialog: [`Ainda preciso de: ${RPG.ITEMS[o.item].name} x${o.n}${o.take2 ? `, ${RPG.ITEMS[o.take2[0]].name} x${o.take2[1]}` : ''}.`], done: null };
          return { qid: id, dialog: o.dialog, done: () => { RPG.pokeNpc(npc); RPG.Inv.remove(o.item, o.n); if (o.take2) RPG.Inv.remove(o.take2[0], o.take2[1]); this.st(id).prog[i] = 1; this.checkStep(id); } };
        }
        if (o.type === 'gift') {
          const it = o.items.find((x) => RPG.Inv.count(x) > 0);
          if (!it) return { qid: id, dialog: ['...', { s: 'player', t: '(Preciso de um Doce de Mel ou uma Flor da Aurora.)' }], done: null };
          const ch = RPG.CHAR_DIALOGUE[npc] || RPG.NPCS[npc];
          return { qid: id, dialog: [{ s: 'player', t: `Trouxe isto pra você: ${RPG.ITEMS[it].name}.` }, (ch && ch.likeReply) || 'Obrigado(a)!'], done: () => { RPG.pokeNpc(npc); RPG.Inv.remove(it, 1); this.st(id).prog[i] = 1; this.checkStep(id); } };
        }
        if (o.type === 'duel') {
          if (!RPG.Cond({ time: o.time })) return { qid: id, dialog: [`Volte entre ${o.time[0]}h e ${o.time[1]}h. O entardecer é a hora certa.`], done: null };
          return { qid: id, dialog: ['Pronto(a)? Que a melhor lâmina vença.', { c: [{ t: 'Pronto(a)!', a: [['duel', npc, id, i]] }, { t: 'Ainda não.' }] }], done: null };
        }
      }
    }
    return null;
  },
  duelWon(qid, i) { const q = this.st(qid); if (q && q.st === 'active') { q.prog[i] = 1; this.checkStep(qid); } },
  failTimer() {
    RPG.state.timer = null;
    this.each((id, o) => { if (o.type === 'race') { const q = this.st(id); q.step = Math.max(0, q.step - 1); this.enterStep(id); RPG.events.emit('toast', 'Tempo esgotado! Fale de novo com o desafiante para tentar outra vez.', 'warn'); } });
    RPG.events.emit('quests');
  },
  // ---- acoes de dialogo ----
  doAction(a, ctx = {}) {
    const s = RPG.state, [k, p1, p2, p3, p4] = a;
    const npcArg = (x) => (x === '$npc' ? ctx.npc : x);
    switch (k) {
      case 'accept': this.start(ctx.qid); break;
      case 'rel': { const n = npcArg(p1); s.rel[n] = (s.rel[n] || 0) + p2; if (p2 > 0) RPG.events.emit('toast', `Amizade com ${RPG.npcName(n)} aumentou`, 'heart'); break; }
      case 'flag': s.flags[p1] = p2; break;
      case 'give': RPG.Inv.add(p1, p2 || 1); break;
      case 'take': RPG.Inv.remove(p1, p2 || 1); break;
      case 'gold': s.gold += p1; RPG.Audio.sfx('coin'); RPG.events.emit('toast', `${p1 > 0 ? '+' : ''}${p1} moedas`, 'gold'); break;
      case 'xp': RPG.Prog.addXp(p1); break;
      case 'spawn': RPG.events.emit('spawnGroup', p1, ctx.qid); break;
      case 'heal': { const st = RPG.Prog.stats(); s.hp = st.maxHp; s.energy = st.maxEnergy; RPG.Audio.sfx('heal'); break; }
      case 'duel': RPG.events.emit('duel', p1, p2, p3); break;
      case 'timer': s.timer = { end: s.playtime + p1, loc: p2 }; RPG.events.emit('toast', `Valendo! ${p1} segundos!`, 'warn'); break;
      case 'shop': RPG.events.emit('openShop', p1); break;
      case 'smith': RPG.events.emit('openSmith'); break;
      case 'rest': RPG.events.emit('rest', p1); break;
    }
  },
};
