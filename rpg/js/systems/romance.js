// Sistema de romance: afinidade, presentes, eventos de coracao, encontros (passeios), declaracao,
// namoro, pedido de casamento, cerimonia com convidados e vida de casal (rotina, carinho, companhia).
// Tudo fica em RPG.state.romance e vai junto no salvamento normal.
RPG.Romance = (() => {
  const R = RPG.ROMANCE, U = RPG.util;
  const pick = U.pick;
  const day = () => RPG.state.day;
  const hour = () => (RPG.state.time / 60) % 24;
  const abs = () => RPG.state.day * 1440 + RPG.state.time;
  const name = (id) => RPG.npcName(id);
  const D = (id) => R.npcs[id];
  const P = (id) => R.types[D(id).type];
  const toast = (t, k = 'heart') => RPG.events.emit('toast', t, k);
  const sub = (t, o = {}) => String(t).replace(/\{spot\}/g, o.spot || '').replace(/\{partner\}/g, o.partner || '');
  const scene = () => RPG.scene;
  const npcObj = (id) => scene() && scene().npcById && scene().npcById(id);

  // ---------- estado ----------
  function S() {
    const s = RPG.state;
    if (!s.romance || !s.romance.n) s.romance = Object.assign({ n: {}, partner: null, spouse: null, engaged: null, wedding: null, date: null, appt: null, companion: false, mood: 70, lastSeen: 0, healT: 0, buffUntil: 0, anniv: 0, dinner: 0, giftDay: 0 }, s.romance || {});
    return s.romance;
  }
  function rs(id) {
    const r = S();
    return r.n[id] || (r.n[id] = { pts: 0, met: day(), ev: {}, dates: 0, datesD: 0, lastDate: -9, lastGift: -9, lastChat: -9, lastPraise: -9, hug: -9, kiss: -9, cool: 0, dayDating: null, declared: false, known: {}, ex: 0, talkDay: -9 });
  }
  const isRom = (id) => !!R.npcs[id] && !!RPG.NPCS[id];
  const eligible = () => !R.youngChars.includes(RPG.state.charId);
  function aff(id) { return U.clamp(Math.round(rs(id).pts + (RPG.state.rel[id] || 0) * 15), 0, 1000); }
  function hearts(id) { return Math.floor(aff(id) / 100); }
  function add(id, n, quiet) {
    if (!n) return;
    const before = hearts(id); const r = rs(id); r.pts += n;
    // nao deixa os pontos "escondidos" passarem muito do maximo
    const extra = aff(id) >= 1000 ? Math.max(0, r.pts + (RPG.state.rel[id] || 0) * 15 - 1100) : 0; r.pts -= extra;
    if (!quiet) toast(`${n > 0 ? '♥' : '💔'} Afinidade com ${name(id)} ${n > 0 ? '+' : ''}${n}`);
    const h = hearts(id); if (h > before) RPG.events.emit('banner', `${name(id)} — ${'♥'.repeat(h)}`, 'Afinidade aumentou');
    RPG.events.emit('romance');
  }
  function stage(id) {
    const r = S();
    if (r.spouse === id) return 'casados';
    if (r.engaged && r.engaged.npc === id) return 'noivos';
    if (r.partner === id) return 'namorando';
    const h = hearts(id);
    if (h >= 7 && rs(id).declared) return 'apaixonados';
    if (h >= 6) return 'proximos';
    if (h >= 3) return 'amigos';
    if (h >= 1) return 'conhecidos';
    return 'estranhos';
  }
  const STAGE_N = { estranhos: 'Desconhecido(a)', conhecidos: 'Conhecido(a)', amigos: 'Amigo(a)', proximos: 'Amigo(a) próximo(a)', apaixonados: 'Clima de romance', namorando: 'Namorando', noivos: 'Noivos', casados: 'Casados' };
  const committed = () => { const r = S(); return r.spouse || (r.engaged && r.engaged.npc) || r.partner || null; };

  // ---------- calendario (usado pelo aniversario de casamento) ----------
  const cal = () => RPG.Calendar ? RPG.Calendar.info(day()) : { season: 'primavera', dos: day(), year: 1, name: 'Primavera' };

  // ---------- efeitos ----------
  function ensureTex(sc) {
    if (sc.textures.exists('heart')) return;
    const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d');
    g.fillStyle = '#ff5c8a'; g.beginPath(); g.moveTo(12, 21); g.bezierCurveTo(1, 13, 2, 3, 8, 4); g.bezierCurveTo(10.5, 4.5, 12, 7, 12, 7); g.bezierCurveTo(12, 7, 13.5, 4.5, 16, 4); g.bezierCurveTo(22, 3, 23, 13, 12, 21); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(8, 8, 2.2, 1.6, -0.6, 0, 7); g.fill();
    sc.textures.addCanvas('heart', c);
  }
  function hearts3(x, y, n = 6) {
    const sc = scene(); if (!sc) return; ensureTex(sc);
    for (let k = 0; k < n; k++) {
      const i = sc.add.image(x + U.rand(-18, 18), y + U.rand(-6, 6), 'heart').setScale(U.rand(0.6, 1)).setDepth(99996);
      sc.tweens.add({ targets: i, y: i.y - U.rand(40, 80), x: i.x + U.rand(-20, 20), alpha: { from: 1, to: 0 }, duration: U.rand(900, 1500), delay: k * 90, ease: 'Sine.easeOut', onComplete: () => i.destroy() });
    }
  }
  function heartsOn(id, n) { const o = npcObj(id); if (o) hearts3(o.x, o.y - 70, n); const p = scene() && scene().player; if (p) hearts3(p.x, p.y - 70, Math.ceil((n || 6) / 2)); RPG.Audio.sfx('heart'); }
  function petals(x, y, n = 40) {
    const sc = scene(); if (!sc) return; const v = sc.cameras.main.worldView;
    for (let k = 0; k < n; k++) {
      const i = sc.add.image(U.rand(v.x, v.right), v.y - U.rand(10, 200), Math.random() < 0.7 ? 'petal' : 'heart').setDepth(99997).setScale(U.rand(0.6, 1.1)).setRotation(Math.random() * 6);
      sc.tweens.add({ targets: i, y: v.bottom + 40, x: i.x + U.rand(-120, 60), rotation: i.rotation + U.rand(-4, 4), duration: U.rand(2600, 4600), delay: U.rand(0, 1500), onComplete: () => i.destroy() });
    }
  }
  function fireworks(x, y) {
    const sc = scene(); if (!sc) return;
    const cols = [0xffd84d, 0xff7aa8, 0x8ad0ff, 0x9be86b, 0xffffff];
    for (let k = 0; k < 6; k++) sc.time.delayedCall(k * 380, () => { const fx = x + U.rand(-260, 260), fy = y - U.rand(160, 300), c = pick(cols); sc.fx.ring(fx, fy, 90, c); sc.fx.burst(fx, fy, 'spark', 10); RPG.Audio.sfx('firework'); });
  }

  // ---------- conversa diaria / presentes ----------
  function onChat(id) {
    if (!isRom(id)) return;
    const r = rs(id);
    if (r.lastChat !== day()) { r.lastChat = day(); add(id, 8, true); }
    if (S().spouse === id) { S().lastSeen = day(); S().mood = Math.min(100, S().mood + 6); }
  }
  function reactionOf(id, it) {
    const d = D(id);
    if (d.loves.includes(it)) return 'love';
    if (d.likes.includes(it)) return 'like';
    if (d.hates.includes(it)) return 'hate';
    return 'neutral';
  }
  function giftable(id) {
    const s = RPG.state, d = D(id), eq = Object.values(s.equip);
    return Object.keys(s.inv).filter((it) => { const I = RPG.ITEMS[it]; if (!I || I.type === 'quest' || eq.includes(it) || it === 'alianca' || it === 'alianca_casal') return false; return I.type === 'gift' || d.loves.includes(it) || d.likes.includes(it) || d.hates.includes(it); });
  }
  function gift(id, it) {
    const r = rs(id), per = P(id);
    if (r.lastGift === day()) return [per.giftLimit];
    RPG.Inv.remove(it, 1); r.lastGift = day();
    const o = npcObj(id); if (o) o.interactT = 1600;
    const rea = reactionOf(id, it); r.known[it] = rea;
    const pts = { love: 80, like: 45, neutral: 20, hate: -30 }[rea];
    if (rea === 'love') RPG.state.rel[id] = (RPG.state.rel[id] || 0) + 1;
    add(id, pts);
    if (rea === 'love' || rea === 'like') heartsOn(id, rea === 'love' ? 8 : 4);
    if (S().spouse === id) S().mood = U.clamp(S().mood + (rea === 'hate' ? -10 : 15), 0, 100);
    const txt = { love: per.giftLove, like: per.giftLike, neutral: per.giftNeutral, hate: per.giftHate }[rea];
    return [pick(txt)];
  }

  // ---------- saudacao conforme a etapa ----------
  function greet(id) {
    const r = S(), st = stage(id), L = R.lines, w = RPG.Weather;
    const out = [];
    if (st === 'casados') {
      const m = r.mood; r.lastSeen = day();
      // aniversario de casamento
      if (r.anniv === day() && !rs(id).ev['anniv' + day()]) {
        rs(id).ev['anniv' + day()] = 1;
        const yrs = cal().year - r.wedding.year;
        out.push(`Feliz aniversário de casamento, amor! ${yrs > 1 ? yrs + ' anos' : 'Um ano'} juntos... parece que foi ontem.`, `Eu guardei isto pra hoje. Abre!`,
          { a: [['_fn', () => { RPG.Inv.add('elixir', 1); RPG.Inv.add('colar_conchas', 1); add(id, 60, true); r.mood = 100; heartsOn(id, 12); return []; }]] },
          { s: 'player', t: 'Obrigado(a), meu amor. Feliz aniversário.' });
        return out;
      }
      out.push(pick(m >= 65 ? L.marriedHappy : m >= 35 ? L.marriedNormal : L.marriedSad));
      if (w && w.precipNow() === 'rain' && Math.random() < 0.4) out[0] = pick(L.rain);
      if (w && w.precipNow() === 'snow' && Math.random() < 0.5) out[0] = pick(L.snow);
      // presente do conjuge (uma vez por dia, se o humor estiver bom)
      if (r.giftDay !== day() && m >= 40 && Math.random() < 0.6) {
        r.giftDay = day(); const it = pick(['pao', 'ensopado', 'pocao_vida', 'pocao_energia', 'bolo_domingo', 'cha_flores', 'flor_aurora']);
        out.push(pick(L.spouseGift), { a: [['give', it, 1]] });
      }
      return out;
    }
    if (st === 'noivos') return [pick(L.greetEngaged)];
    if (st === 'namorando') return [pick(L.greetDating)];
    if (hearts(id) >= 5) return [pick(L.greetClose)];
    return null;
  }

  // ---------- eventos de coracao (disparam ao conversar) ----------
  function pendingEvent(npc) {
    const id = npc.id; if (!isRom(id)) return null;
    const r = rs(id), d = D(id), per = P(id), h = hearts(id), ev = r.ev, w = RPG.Weather;
    const S0 = S();
    if (S0.date && S0.date.npc === id) return null;
    // 2 coracoes: historia pessoal
    if (h >= 2 && !ev.e2) {
      ev.e2 = 1;
      return [`Ei, {player}... posso te contar uma coisa?`, ...d.story, { c: [{ t: 'Obrigado(a) por confiar em mim.', a: [['_fn', () => { add(id, 40); heartsOn(id, 4); return ['*sorri* Eu sabia que podia contar com você.']; }]] }, { t: 'Eu também tenho minhas cicatrizes.', a: [['_fn', () => { add(id, 50); return ['Então a gente se entende. Que bom ter você por perto.']; }]] }] }];
    }
    // 4 coracoes: convite para um passeio (o NPC convida)
    const busy = npc.activity === 'sleep';
    if (h >= 4 && ev.e2 && !ev.e4 && (ev.e4cool || 0) <= day() && hour() >= 8 && hour() < 19 && !busy && !S0.date) {
      const rainy = w && w.isWet();
      const spot = rainy && !R.spots[d.fav].indoor ? 'taverna' : d.fav;
      return [`{player}! Que bom que você apareceu. Eu estava pensando...`, sub(`Quer dar uma volta comigo até ${R.spots[spot].name}? Só nós dois.`),
        { c: [{ t: 'Vamos!', a: [['_fn', () => { ev.e4 = 1; startDate(id, spot, true); return [pick(per.dateYes)]; }]] },
          { t: 'Hoje não dá, desculpa.', a: [['_fn', () => { ev.e4cool = day() + 1; add(id, -5, true); return ['Ah... tudo bem. Fica pra próxima, então.']; }]] }] }];
    }
    // 6 coracoes: marca um encontro especial ao entardecer
    if (h >= 6 && ev.e4 && r.dates >= 1 && !ev.e6 && !S0.appt && !busy) {
      const today = hour() < 16, spot = d.fav;
      return [`{player}... eu queria te mostrar uma coisa. É importante pra mim.`, `Me encontra ${today ? 'hoje' : 'amanhã'} na ${R.spots[spot].name}, entre 17h e 20h?`,
        { c: [{ t: 'Estarei lá.', a: [['_fn', () => { ev.e6 = 'pending'; S0.appt = { npc: id, spot, day: today ? day() : day() + 1, from: 17, to: 20 }; toast(`📅 Encontro marcado com ${name(id)}: ${R.spots[spot].name}, 17h–20h`, 'quest'); refresh(); return ['*sorri* Vou contar as horas.']; }]] },
          { t: 'Não vou conseguir...', a: [['_fn', () => { add(id, -10, true); return ['Ah. Tudo bem. ...Outra vez, quem sabe.']; }]] }] }];
    }
    // 8 coracoes: personalidades alegres/romanticas se declaram primeiro
    if (eligible() && per.confessFirst && h >= 8 && ev.e6 === 'done' && !r.declared && !ev.e8 && r.dates >= 2 && !committed() && day() - r.met >= 5 && !busy) {
      ev.e8 = 1;
      return [`{player}, eu preciso falar uma coisa antes que eu perca a coragem.`, d.confess,
        { c: [{ t: '💗 Eu também gosto de você.', a: [['_fn', () => { r.declared = true; add(id, 50); heartsOn(id, 10); return ['Sério?! ...Então...', { c: askChoices(id, true) }]; }]] },
          { t: 'Eu gosto de você... como amigo(a).', a: [['_fn', () => { ev.friend = day(); add(id, -40); return ['Ah... entendi. Tudo bem. Eu... prefiro ter você como amigo(a) do que não ter. Obrigado(a) pela sinceridade.']; }]] }] }];
    }
    return null;
  }

  // ---------- encontros (passeios) ----------
  function dateBlock(id, spotId) {
    const npc = npcObj(id), per = P(id), sp = R.spots[spotId], w = RPG.Weather;
    const other = committed();
    if (other && other !== id) return [sub(R.lines.taken, { partner: name(other) })];
    if (rs(id).ex && day() - rs(id).ex < 7) return ['...Depois do que aconteceu? Não. Ainda não.'];
    if (rs(id).lastDate === day()) return ['Já passeamos hoje! Amanhã tem mais, prometo.'];
    if (npc && npc.activity === 'sleep') return ['*boceja* Agora não... está tarde. Amanhã?'];
    if (hour() < 7 || hour() >= 22) return ['Está tarde demais pra passear. Amanhã?'];
    if (!sp.indoor && w && w.isWet()) return ['Com esse tempo? Vamos acabar encharcados! Que tal a taverna?'];
    if (hearts(id) < 3 && !committed()) return [pick(per.dateNo)];
    return null;
  }
  function startDate(id, spotId, invited) {
    const r = S(); r.date = { npc: id, spot: spotId, until: abs() + 240, invited: !!invited };
    const n = npcObj(id); if (n) { n.follow = true; n.override = null; }
    toast(`💞 Encontro com ${name(id)}: leve até ${R.spots[spotId].name}`, 'quest');
  }
  function endDate(id) {
    const r = S(); if (r.date && r.date.npc === id) r.date = null;
    const n = npcObj(id); if (n && !(r.companion && r.spouse === id)) { n.follow = false; n.goalKey = null; n.arrived = false; }
  }
  const TOPIC_REPLY = {
    sonhos: { good: 'Meu sonho? ...Acho que estou começando a viver ele agora.', bad: 'Sonhos? Prefiro não falar disso hoje.', ok: 'Hm, nunca pensei muito nisso. Mas gostei da pergunta.' },
    piada: { good: 'HAHAHA! Para, minha barriga dói!', bad: '...Isso era pra ser engraçado?', ok: '*risadinha* Essa foi boa.' },
    elogio: { good: '*fica sem palavras e sorri*', bad: 'Hm. Elogios assim parecem ensaiados.', ok: 'Obrigado(a). Você também é especial.' },
    silencio: { good: '*encosta no seu ombro, em silêncio, por um bom tempo*', bad: '...Vai ficar calado(a) o passeio todo?', ok: '*olha a vista com você, tranquilo(a)*' },
    trabalho: { good: 'Ninguém nunca pergunta! Deixa eu te contar tudo...', bad: 'Trabalho? Num encontro? Sério?', ok: 'Tem dias bons e dias difíceis. Hoje é um dia bom.' },
  };
  function dateScene(id) {
    const r = S(), d = r.date, sp = R.spots[d.spot], per = P(id), h = hour(), rr = rs(id);
    const tod = h >= 17 && h < 20 ? 'dusk' : (h >= 20 || h < 5) ? 'night' : 'day';
    let score = 45;
    const fav = d.spot === D(id).fav; if (fav) score += 30;
    if (d.spot === 'colina' && tod === 'dusk') score += 20;
    if (d.spot === 'lago' && tod === 'night') score += 15;
    if (['namorando', 'noivos', 'casados'].includes(stage(id))) score += 10;
    endDate(id);
    const all = Object.keys(R.topics), liked = per.likesTopics;
    const opts = U.seeded(day() * 7 + id.length)(); // ordem estavel no dia
    const three = [pick(liked), per.hatesTopic, pick(all.filter((t) => !liked.includes(t) && t !== per.hatesTopic))].sort(() => (opts < 0.5 ? 1 : -1));
    const finish = (bonus, reply) => () => {
      score += bonus; rr.dates++; rr.lastDate = day(); if (r.partner === id || (r.engaged && r.engaged.npc === id)) rr.datesD++;
      if (r.spouse === id) { r.mood = Math.min(100, r.mood + 25); r.lastSeen = day(); }
      add(id, score); heartsOn(id, score >= 90 ? 10 : 5);
      return [reply, score >= 90 ? pick(per.dateGood) : pick(per.dateBad)];
    };
    return [`*${pick(sp[tod])}*`, fav ? 'Este é o meu lugar favorito no vale inteiro. Como você sabia?' : `${sp.name}... faz tempo que eu não vinha aqui.`,
      { c: three.map((t) => { const good = liked.includes(t), bad = t === per.hatesTopic; return { t: R.topics[t], a: [['_fn', finish(good ? 30 : bad ? -25 : 5, TOPIC_REPLY[t][good ? 'good' : bad ? 'bad' : 'ok'])]] }; }) }];
  }

  // ---------- declaracao / namoro / casamento ----------
  function askChoices(id, fromConfession) {
    return [{ t: '💐 Quer namorar comigo? (dar o Buquê)', req: { item: ['buque', 1] }, a: [['_fn', () => askOut(id)]] },
      { t: fromConfession ? 'Vamos com calma por enquanto.' : 'Deixa o pedido pra depois.', go: ['Tudo bem. Eu espero. *sorri*'] }];
  }
  function declare(id, style) {
    const r = rs(id), per = P(id), pref = { timida: 'sincera', serena: 'sincera', reservada: 'sincera', independente: 'sincera', romantica: 'poetica', alegre: 'divertida', ironica: 'divertida' }[D(id).type];
    if (style === pref) add(id, 30, true);
    if (hearts(id) < 8) { r.cool = day() + 2; add(id, -15, true); return [pick(per.declareSoon)]; }
    r.declared = true; heartsOn(id, 10);
    return [pick(per.declareYes), { c: askChoices(id) }];
  }
  function askOut(id) {
    const r = rs(id), per = P(id), S0 = S();
    const other = committed();
    if (other && other !== id) return [sub(R.lines.taken, { partner: name(other) })];
    const why = !r.declared ? 'Primeiro me diga o que você sente.' : hearts(id) < 8 ? 'Meu coração ainda não está pronto.' : day() - r.met < 5 ? 'A gente se conhece há tão pouco tempo...' : r.dates < 2 ? 'Quero passear mais vezes com você antes.' : null;
    if (why) { r.cool = day() + 1; return [pick(per.askNo), why]; }
    RPG.Inv.remove('buque', 1);
    S0.partner = id; r.dayDating = day(); r.datesD = 0;
    heartsOn(id, 14); RPG.Audio.sfx('quest');
    RPG.events.emit('banner', `Você e ${name(id)} estão namorando!`, '💞 Novo relacionamento');
    refresh(); save();
    return [pick(per.askYes)];
  }
  function propose(id) {
    const r = rs(id), per = P(id), S0 = S();
    const why = day() - (r.dayDating || day()) < 4 ? 'Estamos namorando há poucos dias...' : hearts(id) < 10 ? 'Eu te amo, mas meu coração ainda precisa de mais certeza.' : r.datesD < 2 ? 'Quero mais passeios com você como namorados antes disso.' : null;
    if (why) { r.cool = day() + 2; add(id, -10, true); return [{ s: 'player', t: 'Quer se casar comigo?' }, pick(per.proposeNo), why]; }
    S0.engaged = { npc: id, day: day() + 3, asked: day() };
    heartsOn(id, 16); RPG.Audio.sfx('quest');
    RPG.events.emit('banner', `${name(id)} aceitou!`, '💍 Noivado');
    toast(`💒 Casamento marcado: Dia ${day() + 3}, das 16h às 21h, na Praça da Fonte`, 'quest');
    refresh(); save();
    return [{ s: 'player', t: '*ajoelha e mostra a aliança* Quer se casar comigo?' }, pick(per.proposeYes), `O casamento vai ser daqui a três dias, no Dia ${day() + 3}, na Praça da Fonte! Das 16h às 21h. Não se atrase, hein!`];
  }
  function breakUp(id) {
    const S0 = S(), r = rs(id);
    if (S0.partner === id) S0.partner = null;
    if (S0.engaged && S0.engaged.npc === id) S0.engaged = null;
    r.declared = false; r.ex = day(); add(id, -300);
    refresh(); save();
    return [P(id).breakup];
  }

  // ---------- menu de relacionamento no dialogo ----------
  function choices(npc) {
    const id = npc.id; if (!isRom(id)) return [];
    const S0 = S(), r = rs(id), st = stage(id), h = hearts(id), per = P(id), out = [];
    if (S0.date && S0.date.npc === id) return [{ t: `📍 Cancelar o encontro (${R.spots[S0.date.spot].name})`, a: [['_fn', () => { endDate(id); add(id, -15, true); return ['Ah... tudo bem. Outro dia, então.']; }]] }];
    const sub2 = [];
    if (r.lastPraise !== day()) sub2.push({ t: '😊 Elogiar', a: [['_fn', () => { r.lastPraise = day(); add(id, 6, true); return [pick(per.praise)]; }]] });
    if (h >= 3 || committed() === id) {
      const spots = Object.keys(R.spots).map((k) => ({ t: `${R.spots[k].indoor ? '🏠' : '🌳'} ${R.spots[k].name}${k === D(id).fav && r.known.fav ? ' ★' : ''}`, a: [['_fn', () => { const no = dateBlock(id, k); if (no) return no; if (k === D(id).fav) r.known.fav = 1; startDate(id, k); return [pick(per.dateYes), `Então vamos! Me leva até ${R.spots[k].name}.`]; }]] }));
      sub2.push({ t: '🌸 Convidar para um passeio', go: ['Pra onde a gente vai?', { c: spots.concat([{ t: 'Deixa pra lá.' }]) }] });
    }
    if (['namorando', 'noivos', 'casados'].includes(st) || h >= 6) sub2.push({ t: '🤗 Abraçar', a: [['_fn', () => { if (r.hug === day()) return ['*ri* Mais um abraço? Tá bom, vem.']; r.hug = day(); add(id, 12, true); heartsOn(id, 5); if (S0.spouse === id) S0.mood = Math.min(100, S0.mood + 10); return [pick(per.hug)]; }]] });
    if (['namorando', 'noivos', 'casados'].includes(st)) sub2.push({ t: '💋 Dar um beijo', a: [['_fn', () => { if (r.kiss === day()) return ['*sorri* Guloso(a). Amanhã tem mais.']; r.kiss = day(); add(id, 15, true); heartsOn(id, 9); if (S0.spouse === id) S0.mood = Math.min(100, S0.mood + 15); return [pick(per.kiss)]; }]] });
    if (eligible() && !committed() && !r.declared && h >= 6 && r.ev.e6 === 'done' && (r.cool || 0) <= day() && !(r.ex && day() - r.ex < 7)) {
      sub2.push({ t: '💗 Declarar meu amor', go: [{ c: [
        { t: '"Eu gosto de você. De verdade, sem enfeites."', a: [['_fn', () => declare(id, 'sincera')]] },
        { t: '"Você é a estrela que guia meus dias."', a: [['_fn', () => declare(id, 'poetica')]] },
        { t: '"Acho que fui atingido(a) por um feitiço... o seu."', a: [['_fn', () => declare(id, 'divertida')]] },
        { t: '(Melhor não. Ainda não.)' }] }] });
    }
    if (eligible() && r.declared && st === 'apaixonados' && (r.cool || 0) <= day()) sub2.push(...askChoices(id).slice(0, 1));
    if (st === 'namorando' && (r.cool || 0) <= day()) sub2.push({ t: '💍 Pedir em casamento (Aliança)', req: { item: ['alianca', 1] }, a: [['_fn', () => propose(id)]] });
    if (st === 'noivos') sub2.push({ t: '💒 Sobre o casamento', go: [`Vai ser no Dia ${S0.engaged.day}, na Praça da Fonte, das 16h às 21h. O Ancião Barnabé vai celebrar!`, RPG.Inv.count('alianca') ? 'Não esquece a aliança, hein!' : 'Ei... você está com a aliança? Não perde ela!'] });
    if (st === 'casados') {
      sub2.push({ t: '☕ Como foi seu dia?', a: [['_fn', () => dailyTalk(id)]] });
      sub2.push(S0.companion ? { t: '🏡 Pode voltar pra casa', a: [['_fn', () => { setCompanion(false); return [pick(R.lines.companionEnd)]; }]] }
        : { t: '🚶 Vem passear comigo? (acompanhar)', a: [['_fn', () => { if (npc.activity === 'sleep') return ['*boceja* Amor, está tarde... amanhã eu vou com você.']; setCompanion(true); return [pick(R.lines.companionStart)]; }]] });
    }
    if (st === 'namorando' || st === 'noivos') sub2.push({ t: '💔 Terminar o relacionamento', go: ['O quê? Você quer... terminar?', { c: [{ t: 'Sim. Desculpa.', a: [['_fn', () => breakUp(id)]] }, { t: 'Não! Eu falei errado.', go: ['Ufa... Não me assusta assim!'] }] }] });
    sub2.push({ t: 'Voltar' });
    const hs = '♥'.repeat(h) + '♡'.repeat(10 - h);
    out.push({ t: `💞 Relacionamento (${hs})`, go: [`*${STAGE_N[st]}*`, { c: sub2 }] });
    return out;
  }
  function dailyTalk(id) {
    const S0 = S(), r = rs(id), n = npcObj(id);
    if (r.talkDay === day()) return ['Já te contei tudo hoje, bobo(a)! Mas pode ficar aqui comigo.'];
    r.talkDay = day(); S0.mood = Math.min(100, S0.mood + 10); add(id, 10, true);
    const h = hour(), act = n ? n.activity : 'stand';
    const L = [];
    L.push(act === 'work' ? 'Trabalhei bastante hoje. Mas pensei em você o tempo todo.' : h < 12 ? 'Acordei cedo e fiquei vendo você dormir. ...Brincadeira! Ou não.' : h < 18 ? 'Passei a tarde pela cidade. Todo mundo pergunta de você.' : 'O dia foi longo. O melhor é agora, com você.');
    // jantar a dois (a cada 7 dias de casados, a noite, na taverna)
    const sc = scene();
    if (S0.wedding && (day() - S0.wedding.day) % 7 === 0 && day() !== S0.wedding.day && h >= 18 && sc && sc.area === 'tavern' && S0.dinner !== day()) {
      S0.dinner = day(); S0.buffUntil = abs() + 360;
      L.push('Hoje faz mais uma semana de casados! Pedi o jantar especial do Paulo pra nós dois.', '*vocês jantam à luz de velas enquanto o Léo toca uma canção lenta*', { a: [['_fn', () => { heartsOn(id, 12); toast('Bênção do jantar a dois: +8% de força por 6 horas', 'buff'); RPG.events.emit('stats'); return []; }]] });
    } else if (S0.wedding && (day() - S0.wedding.day) % 7 === 0 && day() !== S0.wedding.day) L.push('Sabia que hoje faz mais uma semana de casados? Me encontra na taverna à noite pra gente jantar junto!');
    if (S0.mood < 35) L.push('Sinto sua falta, sabia? Passa mais tempo comigo...');
    return L;
  }
  function setCompanion(on) {
    const S0 = S(), n = npcObj(S0.spouse); S0.companion = !!on;
    if (n) { n.follow = !!on; n.goalKey = null; n.arrived = false; }
    if (on) toast(`${name(S0.spouse)} vai com você. Juntos: +10% de defesa e mais energia`, 'buff');
    RPG.events.emit('stats');
  }

  // ---------- cerimonia de casamento ----------
  function startCeremony() {
    const sc = scene(), S0 = S(), id = S0.engaged.npc, W = R.wedding;
    if (!sc || sc.ceremony) return; sc.ceremony = true;
    const T = 48, px = (x) => x * T + 24, py = (y) => y * T + 30;
    const free = (x, y) => { const f = RPG.Path.nearestFree(x, y, 3) || [x, y]; return [px(f[0]), py(f[1])]; };
    const guests = [];
    RPG.UI.fade(() => {
      const p = sc.player; p.x = px(110); p.y = py(49); p.setFacing('up'); p.playAnim('idle', true);
      const place = (nid, x, y, face) => { const n = npcObj(nid); if (!n) return null; n.inDuel = false; n.hidden = false; n.follow = false; n.cutscene = true; n.override = { tx: Math.floor(x / T), ty: Math.floor(y / T), act: 'stand' }; n.goalKey = n.override.tx + ',' + n.override.ty; n.arrived = true; n.activity = 'stand'; n.x = x; n.y = y; n.setFacing(face); n.finish(0, sc.time.now); return n; };
      place(id, px(112), py(49), 'up');
      place(W.officiant, px(111), py(47), 'down');
      const list = W.guestsFixed.filter((g) => g !== id && g !== W.officiant && RPG.NPCS[g]);
      // amigos com mais afinidade tambem vem
      const friends = Object.keys(RPG.NPCS).filter((g) => g !== id && g !== W.officiant && !list.includes(g) && (RPG.state.rel[g] || 0) >= 3).sort((a, b) => (RPG.state.rel[b] || 0) - (RPG.state.rel[a] || 0)).slice(0, 4);
      const all = list.concat(friends).slice(0, 14);
      const seats = [[107, 49], [115, 49], [106, 51], [108, 51], [114, 51], [116, 51], [109, 52], [113, 52], [107, 47], [115, 47], [105, 49], [117, 49], [110, 53], [112, 53]];
      all.forEach((g, k) => { const [x, y] = free(seats[k][0], seats[k][1]); const n = place(g, x, y, y > py(48) ? 'up' : (x < px(111) ? 'right' : 'left')); if (n) guests.push(n); });
      sc.cameras.main.centerOn(px(111), py(48));
      RPG.Audio.music('wedding');
      runCeremonyDialog(id, guests);
    });
  }
  function runCeremonyDialog(id, guests) {
    const sc = scene(), S0 = S(), W = R.wedding, off = W.officiant, d = D(id);
    const nO = npcObj(id), cx = 111 * 48 + 24, cy = 48 * 48;
    const cheer = () => guests.forEach((g, k) => sc.time.delayedCall(k * 120, () => { g.interactT = 1800; g.say(pick(W.cheer), 2600); }));
    const entries = [
      { s: off, t: W.speech[0] }, { s: off, t: W.speech[1] }, { s: off, t: W.speech[2] },
      { s: off, t: '{player}, quais são as suas palavras para quem você escolheu?' },
      { c: [
        { t: '"Prometo estar ao seu lado nos dias de sol e nos de tempestade."', go: [{ s: 'player', t: 'Prometo estar ao seu lado nos dias de sol e nos de tempestade.' }] },
        { t: '"Prometo fazer você sorrir todos os dias. Até nos difíceis."', go: [{ s: 'player', t: 'Prometo fazer você sorrir todos os dias. Até nos difíceis.' }] },
        { t: '"Você é a melhor aventura da minha vida."', go: [{ s: 'player', t: 'Você é a melhor aventura da minha vida. E eu quero vivê-la até o fim.' }] }] },
      { s: off, t: '{npc}, e as suas palavras?' },
      { s: id, t: d.vow },
      { s: off, t: 'Então chegou a hora da troca de alianças.' },
      { a: [['_fn', () => {
        const had = RPG.Inv.count('alianca') > 0;
        if (had) RPG.Inv.remove('alianca', 1);
        // as duas aliancas se encontram no ar
        const p = sc.player, a = sc.add.image(p.x, p.y - 40, 'ring').setTint(0xffd84d).setScale(0.12).setDepth(99996), b = sc.add.image(nO.x, nO.y - 40, 'ring').setTint(0xffd84d).setScale(0.12).setDepth(99996);
        sc.tweens.add({ targets: [a, b], x: (p.x + nO.x) / 2, y: p.y - 70, duration: 900, ease: 'Sine.easeInOut', onComplete: () => { sc.fx.ring((p.x + nO.x) / 2, p.y - 70, 60, 0xffd84d); sc.fx.burst((p.x + nO.x) / 2, p.y - 70, 'spark', 10); a.destroy(); b.destroy(); } });
        RPG.Audio.sfx('magic'); RPG.Inv.add('alianca_casal', 1, true);
        return had ? [{ s: 'player', t: '*coloca a aliança no dedo de {npc}*' }, { s: id, t: '*coloca a aliança no seu dedo, com as mãos tremendo*' }]
          : [{ s: id, t: 'Esqueceu a aliança?! ...Ainda bem que eu guardei uma reserva. Eu te conheço!' }, { s: id, t: '*coloca a aliança no seu dedo, rindo*' }];
      }]] },
      { s: off, t: 'Pelo poder que a Vila Trigal e o Vale de Aurora me deram... eu vos declaro casados!' },
      { s: off, t: 'Pode beijar!' },
      { a: [['_fn', () => {
        heartsOn(id, 18); petals(cx, cy, RPG.LOW ? 24 : 50); fireworks(cx, cy); cheer(); RPG.Audio.sfx('bells');
        sc.player.playAction && sc.player.playAction('jump', 450);
        return [];
      }]] },
      { s: id, t: '*beija você enquanto a praça inteira aplaude*' },
      { s: off, t: 'Vivam os noivos! Agora, festa! O Paulo prometeu ensopado pra todo mundo!' },
    ];
    RPG.UI.runDialog(entries, { npc: id }, () => finishWedding(id, guests));
  }
  function finishWedding(id, guests) {
    const sc = scene(), S0 = S(), c = cal();
    S0.spouse = id; S0.partner = null; S0.engaged = null; S0.mood = 100; S0.lastSeen = day();
    S0.wedding = { npc: id, day: day(), season: c.season, dos: c.dos, year: c.year };
    rs(id).ev.wedding = day(); add(id, 100, true);
    for (const g of guests) { g.cutscene = false; g.override = null; g.goalKey = null; g.arrived = false; }
    const n = npcObj(id); if (n) n.cutscene = false;
    sc.ceremony = false;
    RPG.events.emit('banner', `${RPG.CHARACTERS[RPG.state.charId].name} & ${name(id)}`, '💒 Recém-casados!');
    toast(`Bênção do casal: +5% de vida máxima. ${name(id)} agora tem uma rotina de casal.`, 'buff');
    toast('Equipe a Aliança do Casal (Acessório) para ganhar vida e energia.', 'item');
    RPG.events.emit('stats'); refresh(); save();
    if (sc.updateMusic) { sc.musicLock = false; sc.updateMusic(); }
  }

  // ---------- rotina de casado e encontros marcados ----------
  // Moradia: ainda nao existe casa do jogador. Quando existir, defina RPG.PLAYER_HOME = { x, y } (tiles)
  // e o conjuge passa a dormir la. Ate la, ele(a) continua dormindo na propria casa.
  function spouseSchedule(n) {
    const base = n.baseSchedule || (n.baseSchedule = n.def.schedule ? n.def.schedule.slice() : [[0, 24, [111, 46], 'wander']]);
    const sleep = (base.find((e) => e[3] === 'sleep') || base[base.length - 1])[2];
    const home = RPG.PLAYER_HOME ? [RPG.PLAYER_HOME.x, RPG.PLAYER_HOME.y] : sleep;
    const work = (base.find((e) => e[3] === 'work' || e[3] === 'wander' || e[3] === 'stand') || base[0])[2];
    const patrol0 = n.def.patrol && n.def.patrol[0];
    return [[6, 8, home, 'stand'], [8, 14, patrol0 || work, n.def.patrol ? 'stand' : 'work'], [14, 17, [113, 48], 'wander'], [17, 22, [170, 8], 'sit'], [22, 6, home, 'sleep']];
  }
  function applyOverrides(sc) {
    const S0 = S();
    if (S0.spouse) { const n = sc.npcById(S0.spouse); if (n) { if (!n.baseSchedule) n.baseSchedule = n.schedule; n.schedule = spouseSchedule(n); n.patrol = null; if (S0.companion) n.follow = true; } }
    if (S0.date) { const n = sc.npcById(S0.date.npc); if (n) n.follow = true; }
    if (S0.appt && S0.appt.day === day() && hour() >= S0.appt.from - 1 && hour() < S0.appt.to) { const n = sc.npcById(S0.appt.npc); const sp = R.spots[S0.appt.spot]; if (n && !n.follow) n.override = { tx: sp.x + 1, ty: sp.y + 1, act: 'stand' }; }
    // dia do casamento: noivo(a) e convidados se reunem na praca a partir das 15h
    if (S0.engaged && day() >= S0.engaged.day && hour() >= 15 && hour() < 21) {
      const W = R.wedding; let k = 0;
      for (const g of [S0.engaged.npc, W.officiant].concat(W.guestsFixed)) { const n = sc.npcById(g); if (!n || n.follow) continue; const a = (k++ / 12) * Math.PI * 2; n.override = { tx: 111 + Math.round(Math.cos(a) * 4), ty: 49 + Math.round(Math.sin(a) * 2.5), act: 'stand' }; }
    }
  }
  function refresh() { const sc = scene(); if (sc && sc.refreshNPCOverrides) sc.refreshNPCOverrides(); }
  function save() { if (RPG.Settings.data.autosave && scene() && scene().savePos) { scene().savePos(); RPG.Save.save('auto'); } }
  function nearSpot(sp, sc, extra = 1.5) {
    const p = sc.player, tx = p.x / 48, ty = p.y / 48;
    if (sp.indoor ? sc.area !== sp.indoor : sc.area !== 'world') return false;
    return Math.hypot(tx - sp.x, ty - sp.y) <= sp.r + extra;
  }
  // chamado 4x por segundo pela cena
  function tick(sc) {
    if (!RPG.state || RPG.UI.blocking() || sc.ceremony) return;
    const S0 = S(), p = sc.player;
    if (S0.date) {
      const d = S0.date, n = sc.npcById(d.npc), sp = R.spots[d.spot];
      if (abs() > d.until) { endDate(d.npc); add(d.npc, -20, true); toast(`${name(d.npc)} cansou de esperar e foi embora.`, 'warn'); if (n) n.say(R.lines.missedDate, 3000); }
      else if (n && nearSpot(sp, sc) && Math.hypot(n.x - p.x, n.y - p.y) < 220) { n.faceTo(p.x); p.setFacing(p.x < n.x ? 'right' : 'left'); n.talking = true; RPG.UI.runDialog(dateScene(d.npc), { npc: d.npc }, () => { n.talking = false; }); return; }
    }
    if (S0.appt) {
      const a = S0.appt, sp = R.spots[a.spot], n = sc.npcById(a.npc);
      if (day() > a.day || (day() === a.day && hour() >= a.to)) { S0.appt = null; const r = rs(a.npc); r.ev.e6 = undefined; add(a.npc, -30, true); toast(sub(R.lines.missedAppt, { spot: sp.name }).replace(/^/, `${name(a.npc)}: `), 'warn'); refresh(); }
      else if (day() === a.day && hour() >= a.from && n && nearSpot(sp, sc, 2.5) && Math.hypot(n.x - p.x, n.y - p.y) < 260) {
        S0.appt = null; n.faceTo(p.x); n.talking = true; const d = D(a.npc), r = rs(a.npc);
        RPG.UI.runDialog([`Você veio! Eu sabia que vinha.`, `*${pick(sp.dusk)}*`, ...d.special,
          { c: [{ t: 'É lindo. Obrigado(a) por me trazer aqui.', a: [['_fn', () => { r.ev.e6 = 'done'; add(a.npc, 80); heartsOn(a.npc, 12); return ['*sorri e segura sua mão por um instante*']; }]] },
            { t: '*segurar a mão de ' + name(a.npc) + '*', a: [['_fn', () => { r.ev.e6 = 'done'; add(a.npc, 90); heartsOn(a.npc, 12); return ['*fica vermelho(a), mas não solta*', 'Eu vou lembrar deste momento pra sempre.']; }]] }] }],
          { npc: a.npc }, () => { n.talking = false; refresh(); });
        return;
      }
    }
    if (S0.engaged) {
      const e = S0.engaged;
      if (day() > e.day || (day() === e.day && hour() >= 21)) {
        e.day = hour() >= 21 ? day() + 1 : day();
        add(e.npc, -40, true); toast(`💒 Você perdeu o casamento! ${name(e.npc)} remarcou para o Dia ${e.day}, 16h–21h.`, 'warn');
      } else if (day() === e.day && hour() >= 16 && hour() < 21 && sc.area === 'world' && Math.hypot(p.x / 48 - 111, p.y / 48 - 48) < 6.5) { startCeremony(); return; }
    }
    // conjuge acompanhando: ajuda quando a vida esta baixa
    if (S0.spouse && S0.companion) {
      const n = sc.npcById(S0.spouse); S0.healT -= 250;
      const st = RPG.Prog.stats();
      if (n && S0.healT <= 0 && RPG.state.hp > 0 && RPG.state.hp < st.maxHp * 0.3 && Math.hypot(n.x - p.x, n.y - p.y) < 300) {
        S0.healT = 90000; RPG.state.hp = Math.min(st.maxHp, RPG.state.hp + st.maxHp * 0.3); n.say(pick(R.lines.companionHeal), 2500); sc.fx.aura(p, 0x9be86b); RPG.Audio.sfx('heal');
      }
    }
  }
  function onNewDay() {
    const S0 = S();
    if (S0.spouse) {
      const miss = day() - (S0.lastSeen || day());
      S0.mood = U.clamp(S0.mood - (miss >= 2 ? 12 * (miss - 1) : 3), 0, 100);
      if (miss >= 3) add(S0.spouse, -10, true);
      const c = cal(), w = S0.wedding;
      if (w && c.season === w.season && c.dos === w.dos && c.year > w.year) { S0.anniv = day(); RPG.events.emit('banner', `Aniversário de casamento com ${name(S0.spouse)}`, '💍 Hoje é um dia especial'); }
    }
  }
  function applyStats(st) {
    const S0 = S(); if (!S0.spouse) return;
    st.maxHp = Math.round(st.maxHp * 1.05);
    const sc = scene(), n = sc && sc.npcById && sc.npcById(S0.spouse), p = sc && sc.player;
    const near = n && p && S0.companion && Math.hypot(n.x - p.x, n.y - p.y) < 400;
    if (near || (S0.companion && !p)) { st.def = Math.round(st.def * 1.1); st.regen *= 1.25; }
    if (RPG.state.equip.acc === 'alianca_casal' && near) st.maxEnergy += 10;
    if (S0.buffUntil > abs()) st.atk = Math.round(st.atk * 1.08);
  }
  // texto para o rastreador do HUD e seta do mapa
  function trackerText() {
    const S0 = S();
    if (S0.date) { const sp = R.spots[S0.date.spot]; return `💞 <b>Encontro com ${name(S0.date.npc)}</b>Leve até: ${sp.name} (até ${U.fmtTime(S0.date.until % 1440)})`; }
    if (S0.appt) return `💞 <b>Encontro marcado com ${name(S0.appt.npc)}</b>${R.spots[S0.appt.spot].name}, ${S0.appt.day === day() ? 'hoje' : 'amanhã'}, ${S0.appt.from}h–${S0.appt.to}h`;
    if (S0.engaged) return S0.engaged.day === day() ? `💒 <b>Casamento hoje!</b>Praça da Fonte, 16h–21h` : `💒 <b>Casamento com ${name(S0.engaged.npc)}</b>Dia ${S0.engaged.day}, Praça da Fonte`;
    return '';
  }
  function target() {
    const S0 = S();
    const sp = S0.date ? R.spots[S0.date.spot] : S0.appt && S0.appt.day === day() ? R.spots[S0.appt.spot] : S0.engaged && S0.engaged.day === day() ? R.spots.praca : null;
    if (!sp) return null;
    if (sp.indoor) { const I = RPG.world.interiors[sp.indoor]; return I && I.door ? [I.door.x, I.door.y] : null; }
    return [sp.x, sp.y];
  }

  // ---------- aba "Relacoes" do menu ----------
  function renderTab(b) {
    const S0 = S(), c = cal(), s = RPG.state;
    const ids = Object.keys(R.npcs).filter((id) => RPG.NPCS[id] && (S0.n[id] || (s.rel[id] || 0) > 0));
    const row = (id) => {
      const r = rs(id), h = hearts(id), st = stage(id), per = P(id), d = D(id);
      const known = Object.keys(r.known).filter((k) => k !== 'fav' && RPG.ITEMS[k]);
      const kn = known.length ? known.map((k) => `${{ love: '❤', like: '🙂', neutral: '•', hate: '✗' }[r.known[k]]} ${RPG.ITEMS[k].name}`).join(' • ') : 'Dê presentes para descobrir do que gosta.';
      let hint = '';
      if (st === 'casados') hint = `Humor: ${S0.mood >= 65 ? 'feliz 😊' : S0.mood >= 35 ? 'normal 🙂' : 'triste 😢'} • Casados desde o Dia ${S0.wedding.day}`;
      else if (st === 'noivos') hint = `Casamento no Dia ${S0.engaged.day}, Praça da Fonte (16h–21h)`;
      else if (st === 'namorando') hint = `Namorando desde o Dia ${r.dayDating} • Passeios como casal: ${r.datesD} • Para o pedido: 10 ♥, 4 dias de namoro, 2 passeios e uma Aliança`;
      else if (!eligible()) hint = 'Amizade (romance só para protagonistas adultos)';
      else if (!r.ev.e2) hint = 'Converse e dê presentes para se aproximar (evento aos 2 ♥).';
      else if (!r.ev.e4) hint = 'Aos 4 ♥, ' + name(id) + ' vai te convidar para um passeio.';
      else if (r.ev.e6 !== 'done') hint = 'Aos 6 ♥ (após um passeio), um encontro especial ao entardecer.';
      else if (!r.declared) hint = 'Declare seu amor quando sentir que é a hora (8 ♥ para ser correspondido).';
      else hint = 'Peça em namoro com um Buquê (8 ♥, 5 dias de convivência, 2 passeios).';
      return `<div class="relrow"><img src="${RPG.UI.portrait(id)}"><div><b>${name(id)}</b> <small>${RPG.NPCS[id].role} • ${h >= 2 ? per.label : '???'}</small><div class="hearts">${'♥'.repeat(h)}<i>${'♥'.repeat(10 - h)}</i></div><div class="st">${STAGE_N[st]}${d.fav && r.known.fav ? ` • Lugar favorito: ${R.spots[d.fav].name}` : ''}</div><div class="kn">${kn}</div><div class="hint">${hint}</div></div></div>`;
    };
    const fr = Object.keys(RPG.NPCS).filter((id) => !R.npcs[id] && (s.rel[id] || 0) > 0).sort((a, z) => (s.rel[z] || 0) - (s.rel[a] || 0));
    const wname = RPG.Weather ? RPG.Weather.label() : '';
    b.innerHTML = `<div class="relhead">📅 ${c.name}, dia ${c.dos} de ${RPG.Calendar ? RPG.Calendar.LEN : 10} • Ano ${c.year} ${wname ? '• ' + wname : ''}${S0.wedding ? ` • 💍 Aniversário de casamento: ${RPG.Calendar ? RPG.Calendar.NAMES[S0.wedding.season] : ''}, dia ${S0.wedding.dos}` : ''}</div>
      <div class="rellist">${ids.map(row).join('') || '<i>Converse com os moradores do vale para conhecê-los. Quem pode namorar: Lia, Theo, Helena, Tiago, Aurora, Morgana, Diana, Lucas, Léo, Faelan, Kael e Félix.</i>'}</div>
      ${fr.length ? `<h4 style="color:var(--gold);margin:12px 0 6px">Amizades</h4><div class="friends">${fr.map((id) => `<span>${name(id)} <b>${'♥'.repeat(Math.min(10, Math.floor((s.rel[id] || 0) * 15 / 100)))}</b></span>`).join('')}</div>` : ''}`;
  }

  function init(sc) {
    ensureTex(sc); S();
    if (!RPG.Romance._bound) {
      RPG.Romance._bound = true;
      RPG.events.on('newDay', onNewDay);
      RPG.events.on('hour', () => { if (RPG.scene) refresh(); });
    }
  }
  return { init, isRom, eligible, aff, hearts, stage, rs, S, add, onChat, gift, giftable, greet, pendingEvent, choices, tick, applyOverrides, applyStats, trackerText, target, renderTab, startCeremony, startDate, heartsOn, STAGE_N };
})();
