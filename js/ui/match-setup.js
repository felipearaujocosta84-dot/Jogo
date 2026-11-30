// Tela cinematográfica de seleção de clubes (v5.0)
// Usada no amistoso, no torneio e antes das partidas da carreira (jogador e treinador).
// Fluxo: seleção (clubes, uniformes, estádio, horário, clima, ajustes) → PRÓXIMO → escalações → INICIAR PARTIDA
(function (FC) {
  'use strict';
  const U = FC.U, esc = U.esc;
  const UI = FC.UI, Screens = FC.Screens;
  const K = FC.UIkit;
  const C = () => FC.Career;

  // ---------- estádios (geometria única; muda nome, telão, cobertura e torcida) ----------
  // estádios: casa do mandante, casa do visitante, os estádios reais do catálogo e dois neutros
  const NEUTRAL = [['nacional', 'Estádio Nacional'], ['arena', 'Arena Metropolitana']];
  function venueList(S) {
    const W = S.W, St = FC.Stadiums;
    const h = St.forClub(W, club(W, S.sides[0].id)), a = St.forClub(W, club(W, S.sides[1].id));
    const out = [{ id: 'home', def: h, crowd: 'home', label: 'Casa do mandante' }, { id: 'away', def: a, crowd: 'away', label: 'Casa do visitante' }];
    St.list().forEach((d) => { if (d.id !== h.id && d.id !== a.id) out.push({ id: 'r-' + d.id, def: d, crowd: 'mixed', label: d.city + ' · ' + Math.round(d.capacity / 1000) + ' mil lugares' }); });
    NEUTRAL.forEach((n) => out.push({ id: n[0], def: St.neutral(n[0], n[1]), crowd: 'mixed', label: 'Campo neutro' }));
    return out;
  }
  const TODS = [['day', 'Dia'], ['afternoon', 'Tarde'], ['night', 'Noite']];
  const WEATHERS = [['sun', 0, 'Céu limpo'], ['cloudy', 0, 'Nublado'], ['rain', 0.35, 'Chuva fraca'], ['rain', 0.65, 'Chuva moderada'], ['rain', 1, 'Chuva forte'], ['storm', 1, 'Tempestade']];
  const PALETTE = ['#ffffff', '#111111', '#c8102e', '#e35205', '#f2c300', '#0a7a3d', '#0b9bd8', '#13307a', '#5b2c83', '#7a0f2a', '#9aa1a8', '#e9c9a0'];
  const PARTS = [['shirt', 'Camisa'], ['shorts', 'Calção'], ['socks', 'Meias'], ['num', 'Número']];
  const KIT_NAMES = { home: 'Principal', away: 'Reserva', third: 'Terceiro' };

  const dist = (a, b) => U.colorDistance(a, b);
  const club = (W, id) => FC.DB.club(W, id);
  const ms = () => UI.ms;

  // ---------- dados de cada lado ----------
  function autoAwayKit(W, hs, aid) {
    const hk = kitOf(W, hs);
    const ka = FC.DB.kitsOf(club(W, aid));
    for (const k of ['home', 'away', 'third']) if (ka[k] && dist(hk.shirt, ka[k].shirt) >= 0.45) return k;
    return 'away';
  }
  function kitOf(W, sd) {
    const base = FC.DB.kitsOf(club(W, sd.id))[sd.kit] || FC.DB.kitsOf(club(W, sd.id)).home;
    const k = Object.assign({}, base, sd.custom || {});
    k.sleeve = k.shirt;
    return k;
  }
  function newSide(W, id, lineup) {
    const c = club(W, id);
    if (c && !c.isNation) FC.DB.ensureSquad(W, c);
    const lu = lineup || FC.DB.autoLineup(W, c);
    return { id, kit: 'home', custom: null, lineup: lu, captain: defaultCaptain(W, lu), tactics: Object.assign({ mentality: 1, marking: 0, pressing: 1 }, c.tactics || {}) };
  }
  function defaultCaptain(W, lu) {
    let best = null;
    for (const id of lu.xi) { const p = W.players[id]; if (p && (!best || p.ovr + p.age * 0.3 > best.ovr + best.age * 0.3)) best = p; }
    return best ? best.id : null;
  }
  // jogador que representa o clube na tela (o melhor do time titular; na carreira de jogador, você)
  function repPlayer(W, sd, i) {
    const S = ms();
    if (S.ctx === 'career' && C().save.mode === 'player' && i === S.info.userSide) { const me = C().userPlayer(); if (me) return me; }
    const ids = (sd.lineup && sd.lineup.xi.length ? sd.lineup.xi : FC.DB.squad(W, club(W, sd.id)).map((p) => p.id));
    let best = null;
    for (const id of ids) { const p = W.players[id]; if (p && p.pos !== 'GK' && (!best || p.ovr > best.ovr)) best = p; }
    return best || W.players[ids[0]] || null;
  }
  function venueOf(S) {
    const W = S.W;
    if (S.ctx === 'career') {
      const h = club(W, S.info.hid);
      const def = S.info.neutral ? FC.Stadiums.neutral('nacional', 'Estádio Nacional') : FC.Stadiums.forClub(W, h);
      return { id: 'fixed', def, name: def.name, roof: def.roof.color, crowd: S.info.neutral ? 'mixed' : 'home', label: S.info.neutral ? 'Campo neutro' : 'Casa do mandante' };
    }
    const L = venueList(S), v = L.find((x) => x.id === S.venue) || L[0];
    return Object.assign({}, v, { name: v.def.name, roof: v.def.roof.color });
  }
  // público conforme a importância da partida (0-1)
  function attendanceOf(S) {
    if (S.ctx === 'career') {
      const i = S.info, comp = String(i.comp || '') + ' ' + String(i.round || '');
      if (/final/i.test(comp) && !/semi|quartas|oitavas/i.test(comp)) return 1;
      if (i.knockout) return 0.97;
      if (i.fx && i.fx.kind === 'friendly') return 0.62;
      return 0.84 + Math.min(0.12, (club(S.W, i.hid).rep || 50) / 800);
    }
    if (S.ctx === 'tournament') return [0.82, 0.92, 1][S.tour.round] || 0.9;
    return 0.72;
  }
  function envOf(S) {
    const v = venueOf(S), W = S.W;
    const h = club(W, S.sides[0].id), a = club(W, S.sides[1].id);
    const hc = { c1: h.c1, c2: h.c2 }, ac = { c1: a.c1, c2: a.c2 };
    const crowd = v.crowd === 'away' ? { home: ac, away: hc } : v.crowd === 'mixed' ? { home: hc, away: ac } : { home: hc, away: ac };
    const att = attendanceOf(S);
    return { tod: S.env.tod, weather: S.env.weather, rain: S.env.rain, dynamic: S.env.dynamic, venue: { home: crowd.home, away: crowd.away, stadium: v.def, attendance: att }, venueName: v.name, neutral: v.crowd !== 'home', importance: att, stadiumId: v.def.id };
  }

  // ---------- 3D ----------
  function sync3D() {
    const S = ms();
    if (!S || !FC.App.has3D || !FC.View.scene) return;
    try {
      const W = S.W;
      const sides = S.sides.map((sd, i) => {
        const p = repPlayer(W, sd, i);
        const look = Object.assign({}, (p && p.look) || {}, p && sd.captain === p.id ? { captain: 1 } : {});
        return { look, kit: kitOf(W, sd), num: p ? p.num : 10, backName: p ? FC.Appearance.backName(p) : '', turn: !!(S.panel && S.panel.kind === 'kit' && S.panel.side === i && S.panel.back), pose: i === 0 ? 'pHips' : 'pCross' };
      });
      const env = envOf(S);
      const h = club(W, S.sides[0].id), a = club(W, S.sides[1].id);
      FC.View.setupMode({ sides, hidePlayers: S.page === 'lineups', env, venue: env.venue, screen: { home: { c1: h.c1, c2: h.c2, short: h.short }, away: { c1: a.c1, c2: a.c2, short: a.short }, venue: env.venueName } });
    } catch (e) { FC.App.reportError(e, 'cena da seleção de clubes'); }
  }

  // ---------- abertura ----------
  // o: { ctx: 'quick' | 'career' | 'tournament', info (carreira), tour (torneio) }
  function open(o) {
    const prev = UI.ms;
    let S;
    if (o.ctx === 'career') {
      const W = C().save.world, info = o.info;
      S = { ctx: 'career', W, info, lock: [true, true] };
      S.sides = [newSide(W, info.hid, info.lineups[0]), newSide(W, info.aid, info.lineups[1])];
      S.human = { side: info.userSide };
    } else if (o.ctx === 'tournament') {
      const T = o.tour, W = T.W, m = T.next;
      S = { ctx: 'tournament', W, tour: T, lock: [true, true] };
      S.sides = [newSide(W, m.h, m.h === T.user ? T.lineup : null), newSide(W, m.a, m.a === T.user ? T.lineup : null)];
      const us = m.h === T.user ? 0 : 1;
      S.sides[us].tactics = Object.assign({}, T.tactics || S.sides[us].tactics);
      if (T.kits && T.kits.pick) { S.sides[us].kit = T.kits.pick; S.sides[us].custom = T.kits.custom; }
      S.human = { mode: 'team', side: us };
      S.venue = 'nacional';
    } else {
      const W = UI.quickWorld = UI.quickWorld || FC.DB.createWorld(4242, 2026);
      if (prev && prev.ctx === 'quick' && prev.W === W) S = prev;
      else {
        const top = (lg) => (W.leagues[lg] ? W.leagues[lg].clubIds.slice().sort((x, y) => W.clubs[y].rep - W.clubs[x].rep)[0] : null);
        const ids = Object.keys(W.clubs);
        const hid = top('ENG1') || ids[0], aid = top('ESP1') || ids[1];
        S = { ctx: 'quick', W, lock: [false, false], sides: [newSide(W, hid), newSide(W, aid)], human: { mode: 'team', side: 0 }, venue: 'home' };
      }
    }
    if (S !== prev) {
      // visitante começa com o uniforme automático (contraste com o mandante), a menos que seja o seu time no torneio já com uniforme escolhido
      const vis = S.sides[1], mine = S.ctx === 'tournament' && S.human.side === 1 && S.tour.kits;
      if (!mine) { vis.kit = autoAwayKit(S.W, S.sides[0], vis.id); vis.custom = null; vis.kitAuto = true; }
    }
    S.env = S.env || UI.msEnv || { tod: 'night', weather: 'sun', rain: 0 };
    S.panel = null; S.page = 'setup'; S.sel = null; S.shown = false;
    UI.ms = S;
    UI.show('matchSetup');
  }

  const ctxTitle = (S) => S.ctx === 'career' ? [S.info.comp, S.info.round] : S.ctx === 'tournament' ? ['Torneio', S.tour.roundName()] : ['Amistoso', 'Partida rápida'];
  const editable = (S, i) => S.ctx === 'quick' ? true : S.ctx === 'tournament' ? i === S.human.side : (C().save.mode === 'manager' && i === S.info.userSide);

  // ---------- painéis ----------
  function sideHtml(S, i) {
    const W = S.W, sd = S.sides[i], c = club(W, sd.id), L = W.leagues[c.leagueId];
    const p = repPlayer(W, sd, i), k = kitOf(W, sd);
    const lvl = Math.round(FC.Season.clubLevel(W, c));
    return `<section class="ms-side ${i ? 'r' : 'l'}">
      <div class="ms-tag">${i ? 'VISITANTE' : 'MANDANTE'}${S.ctx !== 'quick' && i === S.human.side ? ' · VOCÊ' : ''}${S.ctx === 'quick' && S.human.mode === 'team' && S.human.side === i ? ' · VOCÊ' : ''}</div>
      <div class="ms-crest">${K.badge(c, 'xl')}</div>
      <h2 class="ms-name ${c.name.length > 22 ? 'xlong' : c.name.length > 15 ? 'long' : ''}">${esc(c.name)}</h2>
      <p class="ms-sub">${esc(L ? L.name : (c.isNation ? 'Seleção' : ''))}${c.nat ? ' · ' + esc(K.natName(c.nat)) : ''}</p>
      <div class="ms-meta">${K.stars(U.clamp((lvl - 45) / 9, 1, 5))}<span>Nível ${lvl}</span></div>
      ${p ? `<p class="ms-rep"><b>${p.num}</b> ${esc(p.name)} <small>${FC.POS_SHORT[p.pos]} · ${p.ovr}</small></p>` : ''}
      <div class="ms-btns">
        <button class="ms-btn ${S.lock[i] ? 'locked' : ''}" data-act="msClub" data-side="${i}"><svg viewBox="0 0 24 24"><path d="M4 7h13l-3-3M20 17H7l3 3" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>${S.lock[i] ? 'Clube definido' : 'Trocar clube'}</button>
        <button class="ms-btn kit" data-act="msKitOpen" data-side="${i}"><span class="ms-kitchip" style="--k1:${esc(k.shirt)};--k2:${esc(k.shorts)}"></span>Uniforme · ${KIT_NAMES[sd.kit]}${sd.custom ? '*' : ''}</button>
      </div>
    </section>`;
  }

  function clubListHtml(S, side, P) {
    const W = S.W, q = (P.q || '').trim().toLowerCase();
    let list = Object.values(W.clubs).filter((c) => !c.isNation && W.leagues[c.leagueId]);
    if (P.country) list = list.filter((c) => W.leagues[c.leagueId].country === P.country);
    if (P.league) list = list.filter((c) => c.leagueId === P.league);
    if (q) list = list.filter((c) => (c.name + ' ' + (c.city || '') + ' ' + c.short).toLowerCase().indexOf(q) >= 0);
    list.sort((x, y) => (W.leagues[x.leagueId].tier - W.leagues[y.leagueId].tier) || (y.rep - x.rep));
    const total = list.length;
    list = list.slice(0, 40);
    const other = S.sides[side ? 0 : 1].id;
    const rows = list.map((c) => {
      FC.DB.ensureSquad(W, c);
      const best = FC.DB.squad(W, c).filter((p) => p.pos !== 'GK').sort((a, b) => b.ovr - a.ovr)[0];
      const k = FC.DB.kitsOf(c).home;
      const cur = S.sides[side].id === c.id;
      return `<button class="ms-club ${cur ? 'sel' : ''} ${c.id === other ? 'dim' : ''}" data-act="msPickClub" data-id="${esc(c.id)}">
        ${K.badge(c, 'sm')}<span class="mc-nm"><b>${esc(c.name)}</b><small>${esc(W.leagues[c.leagueId].name)} · ${esc(K.natName(W.leagues[c.leagueId].country))}</small></span>
        <span class="mc-kit"><span class="ms-kitchip" style="--k1:${esc(k.shirt)};--k2:${esc(k.shorts)}"></span></span>
        <span class="mc-rep">${best ? esc(best.name) + ' <i>' + best.ovr + '</i>' : ''}</span>
        <span class="mc-lv">${Math.round(FC.Season.clubLevel(W, c))}</span></button>`;
    }).join('');
    return (rows || '<p class="muted">Nenhum clube encontrado.</p>') + (total > 40 ? `<p class="muted">Mostrando 40 de ${total}. Filtre por país, liga ou nome.</p>` : '');
  }

  function panelHtml(S) {
    const P = S.panel; if (!P) return '';
    const W = S.W;
    const close = '<button class="ms-x" data-act="msClose" aria-label="Fechar">✕</button>';
    if (P.kind === 'club') {
      const countries = [...new Set(Object.values(W.leagues).map((L) => L.country))].sort((a, b) => K.natName(a).localeCompare(K.natName(b)));
      const leagues = Object.values(W.leagues).filter((L) => !P.country || L.country === P.country).sort((a, b) => a.country.localeCompare(b.country) || a.tier - b.tier);
      return `<div class="ms-panel ${P.side ? 'r' : 'l'}"><header><b>${P.side ? 'Escolher visitante' : 'Escolher mandante'}</b>${close}</header>
        <div class="ms-filters">
          <select data-chg="msCountry"><option value="">Todos os países</option>${countries.map((n) => `<option value="${esc(n)}" ${n === P.country ? 'selected' : ''}>${esc(K.natName(n))}</option>`).join('')}</select>
          <select data-chg="msLeague"><option value="">Todas as ligas</option>${leagues.map((L) => `<option value="${esc(L.id)}" ${L.id === P.league ? 'selected' : ''}>${esc(L.name)}</option>`).join('')}</select>
          <input type="search" data-inp="msSearch" placeholder="Buscar clube ou cidade" value="${esc(P.q || '')}" autocomplete="off">
        </div>
        <div class="ms-list" id="msList">${clubListHtml(S, P.side, P)}</div></div>`;
    }
    if (P.kind === 'kit') {
      const sd = S.sides[P.side], kits = FC.DB.kitsOf(club(W, sd.id)), cur = kitOf(W, sd);
      return `<div class="ms-panel ${P.side ? 'r' : 'l'} kitp"><header><b>Uniforme · ${esc(club(W, sd.id).name)}</b>${close}</header>
        <div class="ms-kits">${['home', 'away', 'third'].map((k) => `<button class="ms-kitopt ${sd.kit === k ? 'sel' : ''}" data-act="msKit" data-v="${k}">${K.kitSVG(kits[k], KIT_NAMES[k])}</button>`).join('')}</div>
        ${PARTS.map((pp) => `<div class="ms-colors"><span>${pp[1]}</span><div>${PALETTE.map((c) => `<button class="sw ${String(cur[pp[0]] || '').toLowerCase() === c ? 'sel' : ''}" style="background:${c}" data-act="msKitColor" data-part="${pp[0]}" data-c="${c}" aria-label="${pp[1]} ${c}"></button>`).join('')}</div></div>`).join('')}
        <div class="ms-row"><button class="btn small" data-act="msTurn">${P.back ? 'Ver de frente' : 'Ver costas (número)'}</button><button class="btn small" data-act="msKitReset" ${sd.custom ? '' : 'disabled'}>Restaurar cores</button></div>
        <p class="muted">As cores personalizadas valem para esta partida. ${dist(kitOf(W, S.sides[0]).shirt, kitOf(W, S.sides[1]).shirt) < 0.35 ? '<b class="warn">Atenção: as camisas dos dois times estão parecidas.</b>' : ''}</p></div>`;
    }
    if (P.kind === 'stadium') {
      const fixed = S.ctx === 'career';
      const v = venueOf(S);
      return `<div class="ms-panel c"><header><b>Estádio</b>${close}</header>
        ${fixed ? `<p class="ms-note">Na carreira o local é o do calendário: <b>${esc(v.name)}</b>. Você pode mudar horário e clima.</p>` : `<div class="ms-venues">${venueList(S).map((x) => `<button class="ms-venue ${(S.venue || 'home') === x.id ? 'sel' : ''}" data-act="msVenue" data-v="${x.id}"><b>${esc(x.def.name)}</b><small>${esc(x.label)}${x.def.generic ? '' : ' · modelado'}</small><i style="background:${x.def.accent || x.def.roof.color}"></i></button>`).join('')}</div>`}
        <div class="ms-row2"><span>Horário</span><div class="seg">${TODS.map((t) => `<button class="seg-btn ${S.env.tod === t[0] ? 'sel' : ''}" data-act="msTod" data-v="${t[0]}">${t[1]}</button>`).join('')}</div></div>
        <div class="ms-row2"><span>Mudança de clima</span><div class="seg"><button class="seg-btn ${S.env.dynamic ? 'sel' : ''}" data-act="msDyn" data-v="1">Durante o jogo</button><button class="seg-btn ${!S.env.dynamic ? 'sel' : ''}" data-act="msDyn" data-v="0">Fixo</button></div></div>
        <div class="ms-row2"><span>Clima</span><div class="seg">${WEATHERS.map((w, i) => `<button class="seg-btn ${S.env.weather === w[0] && (w[0] !== 'rain' || Math.abs(S.env.rain - w[1]) < 0.01) ? 'sel' : ''}" data-act="msWeather" data-v="${i}">${w[2]}</button>`).join('')}</div></div>
        <p class="muted">"Modelado" = arquitetura própria feita a partir das características do estádio real (aproximação, sem logotipos). Os demais clubes têm estádio gerado só para eles.</p></div>`;
    }
    if (P.kind === 'settings') {
      const s = FC.settings;
      const seg = (key, opts) => `<div class="seg">${opts.map((o) => `<button class="seg-btn ${s[key] === o[0] ? 'sel' : ''}" data-act="msSet" data-k="${key}" data-v='${JSON.stringify(o[0])}'>${o[1]}</button>`).join('')}</div>`;
      return `<div class="ms-panel c wide"><header><b>Ajustes da partida</b>${close}</header><div class="ms-set">
        <div class="ms-row2"><span>Duração</span>${seg('matchMinutes', [[4, '4 min'], [6, '6 min'], [10, '10 min'], [16, '16 min']])}</div>
        <div class="ms-row2"><span>Dificuldade</span>${seg('difficulty', [[0, 'Fácil'], [1, 'Normal'], [2, 'Difícil']])}</div>
        <div class="ms-row2"><span>Velocidade do jogo</span>${seg('gameSpeed', [[0.85, 'Lenta'], [1, 'Normal'], [1.15, 'Rápida']])}</div>
        <div class="ms-row2"><span>Assistência</span>${seg('passAssist', [[0, 'Manual'], [1, 'Semi'], [2, 'Total']])}</div>
        <div class="ms-row2"><span>Câmera</span>${seg('camera', [[0, 'Transmissão'], [1, 'Jogadora'], [2, 'Panorâmica'], [3, 'Dinâmica']])}</div>
        <div class="ms-row2"><span>Gráficos</span>${seg('quality', [['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta'], ['ultra', 'Ultra']])}</div>
        <div class="ms-row2"><span>Som</span>${seg('sound', [[0, 'Mudo'], [0.35, 'Baixo'], [0.7, 'Médio'], [1, 'Alto']])}</div>
        <div class="ms-row2"><span>Narração</span>${seg('narration', [[true, 'Em texto'], [false, 'Desligada']])}</div>
        <p class="muted">A narração é escrita na tela (sem voz). Mudanças de qualidade gráfica valem por completo após reabrir o jogo.</p></div></div>`;
    }
    return '';
  }

  function barHtml(S) {
    const s = FC.settings, v = venueOf(S);
    const tod = TODS.find((t) => t[0] === S.env.tod) || TODS[2];
    const wi = WEATHERS.findIndex((w) => w[0] === S.env.weather && (w[0] !== 'rain' || Math.abs(S.env.rain - w[1]) < 0.01));
    const ctl = S.ctx === 'quick' ? `<button class="ms-opt" data-act="msControl"><small>Controle</small><b>${S.human.mode === 'none' ? 'Assistir' : S.human.side ? 'Visitante' : 'Mandante'}</b></button>` : '';
    return `<footer class="ms-bar">
      <button class="ms-opt" data-act="msPanel" data-v="stadium"><small>Estádio</small><b>${esc(v.name)}</b></button>
      <button class="ms-opt" data-act="msCycleTod"><small>Horário</small><b>${tod[1]}</b></button>
      <button class="ms-opt" data-act="msCycleWeather"><small>Clima${S.env.dynamic ? ' · muda' : ''}</small><b>${WEATHERS[Math.max(0, wi)][2]}</b></button>
      <button class="ms-opt" data-act="msCycleSet" data-k="difficulty"><small>Dificuldade</small><b>${['Fácil', 'Normal', 'Difícil'][s.difficulty] || 'Normal'}</b></button>
      <button class="ms-opt" data-act="msCycleSet" data-k="matchMinutes"><small>Duração</small><b>${s.matchMinutes || 6} min</b></button>
      ${ctl}
      <button class="ms-next" data-act="msNext">PRÓXIMO<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></button>
    </footer>`;
  }

  // ---------- página 2: escalações ----------
  function teamCard(S, i) {
    const W = S.W, sd = S.sides[i], c = club(W, sd.id), lu = sd.lineup, ed = editable(S, i), k = kitOf(W, sd);
    const slots = FC.FORMATIONS[lu.formation] || [];
    const t = sd.tactics;
    const sel = (key, labels) => ed ? `<select data-chg="msTactic" data-side="${i}" data-k="${key}">${labels.map((l, j) => `<option value="${j}" ${t[key] === j ? 'selected' : ''}>${l}</option>`).join('')}</select>` : `<b>${labels[t[key]] || ''}</b>`;
    const row = (id, key, role) => {
      const p = W.players[id]; if (!p) return '';
      const isSel = S.sel && S.sel.side === i && S.sel.k === key;
      return `<div class="ml-row ${isSel ? 'sel' : ''} ${p.id === (C().save && C().save.mode === 'player' && C().save.user.pid) ? 'me' : ''}">
        <button class="ml-p" ${ed ? `data-act="msSlot" data-side="${i}" data-k="${key}"` : 'disabled'}><span class="pos-tag">${role ? FC.POS_SHORT[role] : FC.POS_SHORT[p.pos]}</span><span class="nm">${esc(p.name)}</span><span class="ovr">${p.ovr}</span></button>
        ${key[0] === 'x' ? (ed ? `<button class="ml-cap ${sd.captain === id ? 'on' : ''}" data-act="msCap" data-side="${i}" data-id="${id}" aria-label="Capitão">C</button>` : (sd.captain === id ? '<span class="ml-cap on">C</span>' : '')) : ''}</div>`;
    };
    return `<section class="ml-card">
      <header>${K.badge(c, 'sm')}<b>${esc(c.name)}</b>${K.kitSVG(k)}</header>
      <div class="ml-tac">
        <label>Formação${ed ? `<select data-chg="msFormation" data-side="${i}">${Object.keys(FC.FORMATIONS).map((f) => `<option ${f === lu.formation ? 'selected' : ''}>${f}</option>`).join('')}</select>` : `<b>${esc(lu.formation)}</b>`}</label>
        <label>Mentalidade${sel('mentality', ['Defensiva', 'Equilibrada', 'Ofensiva'])}</label>
        <label>Pressão${sel('pressing', ['Baixa', 'Média', 'Alta'])}</label>
        <label>Marcação${sel('marking', ['Por zona', 'Individual'])}</label>
      </div>
      <h4>Titulares</h4>${lu.xi.map((id, j) => row(id, 'x' + j, slots[j] && slots[j][0])).join('')}
      <h4>Reservas</h4>${lu.bench.map((id, j) => row(id, 'b' + j)).join('') || '<p class="muted">—</p>'}
    </section>`;
  }

  Screens.matchSetup = {
    render() {
      const S = ms();
      if (!S) return '';
      const [t1, t2] = ctxTitle(S);
      if (S.page === 'lineups') {
        const ed = [0, 1].some((i) => editable(S, i));
        return `<div class="ms ml">
          <header class="ms-top"><button class="ms-back" data-act="msBack" aria-label="Voltar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></button>
            <div class="ms-title"><small>${esc(t1)}</small><b>Escalações e estratégia</b></div></header>
          <div class="ml-grid">${teamCard(S, 0)}${teamCard(S, 1)}</div>
          <footer class="ms-bar ml-bar"><p class="muted">${ed ? (S.sel ? 'Agora toque na jogadora que vai trocar de lugar.' : 'Toque numa jogadora e depois em outro para trocar (titular ↔ reserva). "C" escolhe a capitã.') : 'Na carreira de jogadora a escalação é definida pela comissão técnica.'}</p>
            <button class="ms-next go" data-act="msStart">INICIAR PARTIDA<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg></button></footer>
        </div>`;
      }
      const intro = !S.shown; S.shown = true;
      return `<div class="ms ${intro ? 'intro' : ''} ${S.panel ? 'has-panel' : ''}">
        <header class="ms-top">
          <button class="ms-back" data-act="msExit" aria-label="Voltar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></button>
          <div class="ms-title"><small>${esc(t1)}</small><b>${esc(t2)}</b></div>
          <button class="ms-ic" data-act="msPanel" data-v="settings"><svg viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.5 3.5-2.1-.6-.5-1.3 1-1.9-1.6-1.6-1.9 1-1.3-.5L13.5 3h-3l-.6 2.1-1.3.5-1.9-1-1.6 1.6 1 1.9-.5 1.3-2.1.6v3l2.1.6.5 1.3-1 1.9 1.6 1.6 1.9-1 1.3.5.6 2.1h3l.6-2.1 1.3-.5 1.9 1 1.6-1.6-1-1.9.5-1.3 2.1-.6z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span>Ajustes</span></button>
        </header>
        ${sideHtml(S, 0)}${sideHtml(S, 1)}
        <div class="ms-center"><div class="ms-vs">VS</div></div>
        ${barHtml(S)}
        ${panelHtml(S)}
      </div>`;
    },
    after() { sync3D(); },
    on: {
      msExit() {
        const S = ms();
        FC.View.menuMode && FC.App.has3D && FC.View.menuMode();
        if (S.ctx === 'career') UI.show('prematch', S.info);
        else if (S.ctx === 'tournament') UI.show('tournament');
        else UI.show('menu');
      },
      msPanel(el) { const S = ms(); S.panel = S.panel && S.panel.kind === el.dataset.v ? null : { kind: el.dataset.v }; UI.refresh(); },
      msClose() { ms().panel = null; UI.refresh(); },
      msClub(el) {
        const S = ms(), i = +el.dataset.side;
        if (S.lock[i]) { UI.toast(S.ctx === 'career' ? 'Na carreira o confronto é definido pelo calendário — os clubes não podem ser trocados.' : 'No torneio o adversário é definido pela chave.', 3200); return; }
        const c = club(S.W, S.sides[i].id);
        S.panel = { kind: 'club', side: i, country: S.W.leagues[c.leagueId].country, league: c.leagueId, q: '' };
        UI.refresh();
      },
      msCountry(el) { const P = ms().panel; P.country = el.value; P.league = ''; UI.refresh(); },
      msLeague(el) { const P = ms().panel; P.league = el.value; if (el.value) P.country = ms().W.leagues[el.value].country; UI.refresh(); },
      msSearch(el) { const S = ms(), P = S.panel; P.q = el.value; const box = document.getElementById('msList'); if (box) box.innerHTML = clubListHtml(S, P.side, P); },
      msPickClub(el) {
        const S = ms(), P = S.panel, id = el.dataset.id, i = P.side;
        if (S.sides[i ? 0 : 1].id === id) { UI.toast('Esse clube já está do outro lado. Escolha outro.'); return; }
        S.sides[i] = newSide(S.W, id);
        // o outro lado não muda. Exceção combinada: se o uniforme do visitante ainda está no automático
        // (ninguém escolheu), ele troca para não ficar igual ao do mandante.
        const vis = S.sides[1];
        if (i === 1) vis.kitAuto = true;
        if (vis.kitAuto) {
          const k = autoAwayKit(S.W, S.sides[0], vis.id);
          if (k !== vis.kit) { vis.kit = k; if (i === 0) UI.toast('Uniforme automático do visitante ajustado para não confundir com o mandante.', 2600); }
        }
        S.panel = null;
        UI.refresh();
      },
      msKitOpen(el) { const S = ms(), i = +el.dataset.side; S.panel = S.panel && S.panel.kind === 'kit' && S.panel.side === i ? null : { kind: 'kit', side: i, back: false }; UI.refresh(); },
      msKit(el) { const S = ms(), sd = S.sides[S.panel.side]; sd.kit = el.dataset.v; sd.custom = null; sd.kitAuto = false; UI.refresh(); },
      msKitColor(el) { const S = ms(), sd = S.sides[S.panel.side]; sd.kitAuto = false; sd.custom = Object.assign({}, sd.custom || {}, { [el.dataset.part]: el.dataset.c }); UI.refresh(); },
      msKitReset() { const S = ms(); S.sides[S.panel.side].custom = null; UI.refresh(); },
      msTurn() { const P = ms().panel; P.back = !P.back; UI.refresh(); },
      msDyn(el) { const S = ms(); S.env.dynamic = el.dataset.v === '1'; UI.msEnv = S.env; UI.refresh(); },
      msVenue(el) { ms().venue = el.dataset.v; UI.refresh(); },
      msTod(el) { const S = ms(); S.env.tod = el.dataset.v; UI.msEnv = S.env; UI.refresh(); },
      msWeather(el) { const S = ms(), w = WEATHERS[+el.dataset.v]; S.env.weather = w[0]; S.env.rain = w[1]; UI.msEnv = S.env; UI.refresh(); },
      msCycleTod() { const S = ms(); const i = TODS.findIndex((t) => t[0] === S.env.tod); S.env.tod = TODS[(i + 1) % TODS.length][0]; UI.msEnv = S.env; UI.refresh(); },
      msCycleWeather() { const S = ms(); const i = WEATHERS.findIndex((w) => w[0] === S.env.weather && (w[0] !== 'rain' || Math.abs(S.env.rain - w[1]) < 0.01)); const w = WEATHERS[(i + 1) % WEATHERS.length]; S.env.weather = w[0]; S.env.rain = w[1]; UI.msEnv = S.env; UI.refresh(); },
      msCycleSet(el) {
        const k = el.dataset.k, s = FC.settings;
        const opts = k === 'difficulty' ? [0, 1, 2] : [4, 6, 10, 16];
        const i = opts.indexOf(s[k]); s[k] = opts[(i + 1) % opts.length];
        FC.Storage.saveSettings(s); UI.refresh();
      },
      msSet(el) {
        const k = el.dataset.k, v = JSON.parse(el.dataset.v);
        FC.settings[k] = v; FC.Storage.saveSettings(FC.settings);
        if (k === 'quality') FC.View.applyQuality(FC.settings);
        if (k === 'sound') FC.Audio.setVolume(v);
        if (k === 'camera') FC.View.camMode = v;
        UI.refresh();
      },
      msControl() { const h = ms().human; if (h.mode === 'none') { h.mode = 'team'; h.side = 0; } else if (h.side === 0) h.side = 1; else h.mode = 'none'; UI.refresh(); },
      msNext() { const S = ms(); S.panel = null; S.page = 'lineups'; S.sel = null; UI.refresh(); },
      msBack() { const S = ms(); S.page = 'setup'; S.shown = false; S.sel = null; UI.refresh(); },
      msSlot(el) {
        const S = ms(), i = +el.dataset.side, k = el.dataset.k;
        if (!S.sel || S.sel.side !== i) { S.sel = { side: i, k }; UI.refresh(); return; }
        if (S.sel.k === k) { S.sel = null; UI.refresh(); return; }
        const lu = S.sides[i].lineup;
        const ref = (key) => key[0] === 'x' ? [lu.xi, +key.slice(1)] : [lu.bench, +key.slice(1)];
        const [a1, j1] = ref(S.sel.k), [a2, j2] = ref(k);
        const tmp = a1[j1]; a1[j1] = a2[j2]; a2[j2] = tmp;
        if (lu.xi.indexOf(S.sides[i].captain) < 0) S.sides[i].captain = defaultCaptain(S.W, lu);
        S.sel = null; saveCareerSide(S, i); UI.refresh();
      },
      msCap(el) { const S = ms(), sd = S.sides[+el.dataset.side]; const id = sd.lineup.xi.find((x) => String(x) === el.dataset.id); if (id != null) sd.captain = id; UI.refresh(); },
      msFormation(el) {
        const S = ms(), i = +el.dataset.side, sd = S.sides[i];
        const lu = FC.DB.autoLineup(S.W, club(S.W, sd.id), el.value);
        sd.lineup.formation = lu.formation; sd.lineup.xi = lu.xi; sd.lineup.bench = lu.bench;
        if (lu.xi.indexOf(sd.captain) < 0) sd.captain = defaultCaptain(S.W, sd.lineup);
        saveCareerSide(S, i); UI.refresh();
      },
      msTactic(el) { const S = ms(), i = +el.dataset.side; S.sides[i].tactics[el.dataset.k] = +el.value; saveCareerSide(S, i); UI.refresh(); },
      msStart() { start(); }
    }
  };

  // treinador na carreira: escalação e tática ficam salvas no clube
  function saveCareerSide(S, i) {
    if (S.ctx !== 'career' || C().save.mode !== 'manager' || i !== S.info.userSide) return;
    const s = C().save, sd = S.sides[i], u = s.user.lineup;
    if (u && u !== sd.lineup) { u.formation = sd.lineup.formation; u.xi = sd.lineup.xi.slice(); u.bench = sd.lineup.bench.slice(); }
    const cl = C().userClub(); cl.formation = sd.lineup.formation; cl.tactics = Object.assign({}, cl.tactics || {}, sd.tactics);
    C().persist();
  }

  // aplica uniforme, capitão e tática escolhidos nos times da partida
  function applyChoices(S, teams) {
    teams.forEach((t, i) => {
      const sd = S.sides[i];
      t.kitPick = sd.kit; t.kitCustom = sd.custom ? Object.assign({}, sd.custom) : null;
      t.tactics = Object.assign({}, t.tactics, sd.tactics);
      for (const p of t.players.concat(t.bench || [])) if (p.id === sd.captain) p.look = Object.assign({}, p.look, { captain: 1 });
    });
  }

  function start() {
    const S = ms(), W = S.W;
    if (!FC.App.has3D) { UI.toast('Gráficos 3D indisponíveis neste aparelho.'); return; }
    const env = envOf(S);
    UI.msEnv = S.env;
    if (S.ctx === 'career') {
      UI.Flow.play3D(S.info, { env, apply: (teams) => applyChoices(S, teams) });
      return;
    }
    const lu = S.sides.map((sd) => ({ formation: sd.lineup.formation, xi: sd.lineup.xi.slice(), bench: sd.lineup.bench.slice() }));
    const teams = S.sides.map((sd, i) => C().matchTeam(sd.id, lu[i], { world: W }));
    applyChoices(S, teams);
    const hm = S.human;
    FC.View.leaveSetup();
    UI.hide();
    try {
      FC.Game.start({
        kind: S.ctx, teams, lineups: lu, userSide: hm.side, human: { mode: hm.mode, side: hm.side }, knockout: S.ctx === 'tournament', env,
        manageSide: hm.mode === 'team' ? hm.side : 0, manualSubsSide: hm.mode === 'team' ? hm.side : null, allowTakeControl: hm.mode === 'none',
        onEnd: (res) => {
          if (S.ctx === 'tournament') {
            const T = S.tour, us = hm.side;
            T.tactics = Object.assign({}, S.sides[us].tactics); T.kits = { pick: S.sides[us].kit, custom: S.sides[us].custom };
            T.userResult(res); UI.show('tournament'); return;
          }
          const info = { hid: S.sides[0].id, aid: S.sides[1].id, comp: 'Amistoso', fx: { kind: 'friendly' } };
          UI.show('quickResult', { res, W, info });
        }
      });
    } catch (e) {
      FC.App.reportError(e, 'iniciar partida 3D');
      try { FC.Game.cleanup(); } catch (er) { /* */ }
      open({ ctx: S.ctx, tour: S.tour });
    }
  }

  // =====================================================================
  // Torneio: mata-mata de 8 clubes (quartas, semifinal e final) em campo neutro
  // =====================================================================
  const ROUNDS = ['Quartas de final', 'Semifinal', 'Final'];
  const Tour = {
    create(W, userId) {
      const me = club(W, userId);
      const lvl = FC.Season.clubLevel(W, me);
      const pool = Object.values(W.clubs).filter((c) => !c.isNation && c.id !== userId && W.leagues[c.leagueId] && W.leagues[c.leagueId].tier === 1)
        .map((c) => ({ c, d: Math.abs(FC.Season.clubLevel(W, c) - lvl) + Math.random() * 8 })).sort((a, b) => a.d - b.d).slice(0, 7).map((x) => x.c.id);
      const ids = [userId].concat(pool);
      for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      ids.forEach((id) => FC.DB.ensureSquad(W, id));
      const T = Object.create(Tour.proto);
      Object.assign(T, { W, user: userId, round: 0, rounds: [ids.map((id, i) => i % 2 ? null : { h: id, a: ids[i + 1], res: null }).filter(Boolean)], out: false, champion: null });
      T.lineup = FC.DB.autoLineup(W, me); T.tactics = Object.assign({ mentality: 1, marking: 0, pressing: 1 }, me.tactics || {});
      T.next = T.userMatch();
      return T;
    },
    proto: {
      roundName() { return ROUNDS[this.round] || ''; },
      userMatch() { return (this.rounds[this.round] || []).find((m) => m.h === this.user || m.a === this.user) || null; },
      userResult(res) {
        const m = this.userMatch();
        m.res = { hg: res.hg, ag: res.ag, pens: res.pens || null, played: true };
        this.finishRound();
      },
      winner(m) { const r = m.res; if (r.hg !== r.ag) return r.hg > r.ag ? m.h : m.a; if (r.pens) return r.pens[0] > r.pens[1] ? m.h : m.a; return r.pen === 0 ? m.h : m.a; },
      finishRound() {
        const W = this.W, rng = FC.makeRng((Math.random() * 1e9) | 0);
        for (const m of this.rounds[this.round]) if (!m.res) {
          const r = FC.QuickSim.match(W, rng, club(W, m.h), club(W, m.a), { neutral: true, knockout: true });
          let pens = null;
          if (r.hg === r.ag) { const a = 3 + rng.int(0, 2); const b = a + (rng() < 0.5 ? 1 : -1); pens = r.pen === 1 ? [Math.min(a, b), Math.max(a, b)] : [Math.max(a, b), Math.min(a, b)]; }
          m.res = { hg: r.hg, ag: r.ag, pens };
        }
        const win = this.rounds[this.round].map((m) => this.winner(m));
        if (win.indexOf(this.user) < 0) this.out = true;
        if (win.length === 1) { this.champion = win[0]; this.next = null; return; }
        const nx = []; for (let i = 0; i < win.length; i += 2) nx.push({ h: win[i], a: win[i + 1], res: null });
        this.rounds.push(nx); this.round++;
        if (this.out) { while (!this.champion) this.finishRound(); }
        this.next = this.out ? null : this.userMatch();
      }
    }
  };

  Screens.tournament = {
    render() {
      const T = UI.tour, W = T ? T.W : (UI.quickWorld = UI.quickWorld || FC.DB.createWorld(4242, 2026));
      if (!T) {
        const P = UI.tourPick = UI.tourPick || { side: 0, country: 'ENG', league: 'ENG1', q: '' };
        const fake = { W, sides: [{ id: P.sel || '' }, { id: '' }] };
        const countries = [...new Set(Object.values(W.leagues).map((L) => L.country))].sort((a, b) => K.natName(a).localeCompare(K.natName(b)));
        const leagues = Object.values(W.leagues).filter((L) => !P.country || L.country === P.country);
        return `${K.top('Torneio', 'toMenu')}
        <div class="tour-pick card"><p>Mata-mata com 8 clubes da primeira divisão, em campo neutro: quartas, semifinal e final. Empates vão para os pênaltis. Escolha o seu clube:</p>
          <div class="ms-filters"><select data-chg="tpCountry"><option value="">Todos os países</option>${countries.map((n) => `<option value="${esc(n)}" ${n === P.country ? 'selected' : ''}>${esc(K.natName(n))}</option>`).join('')}</select>
          <select data-chg="tpLeague"><option value="">Todas as ligas</option>${leagues.map((L) => `<option value="${esc(L.id)}" ${L.id === P.league ? 'selected' : ''}>${esc(L.name)}</option>`).join('')}</select>
          <input type="search" data-inp="tpSearch" placeholder="Buscar clube" value="${esc(P.q)}" autocomplete="off"></div>
          <div class="ms-list" id="msList">${clubListHtml(fake, 0, P).replace(/msPickClub/g, 'tpPick')}</div></div>`;
      }
      const name = (id) => esc(club(W, id).name);
      const col = T.rounds.map((r, ri) => `<div class="tour-col"><h4>${ROUNDS[ri]}</h4>${r.map((m) => {
        const w = m.res ? T.winner(m) : null;
        const sc = m.res ? `${m.res.hg} - ${m.res.ag}${m.res.pens ? ` <small>(pên. ${m.res.pens[0]}-${m.res.pens[1]})</small>` : ''}` : 'x';
        return `<div class="tour-m ${m.h === T.user || m.a === T.user ? 'me' : ''}"><span class="${w === m.h ? 'w' : ''}">${K.badge(club(W, m.h), 'sm')}${name(m.h)}</span><b>${sc}</b><span class="${w === m.a ? 'w' : ''}">${K.badge(club(W, m.a), 'sm')}${name(m.a)}</span></div>`;
      }).join('')}</div>`).join('');
      const msg = T.champion ? (T.champion === T.user ? `<p class="tour-msg win">🏆 Campeão! ${name(T.user)} venceu o torneio.</p>` : `<p class="tour-msg">${T.out ? 'Seu clube foi eliminado. ' : ''}Campeão: <b>${name(T.champion)}</b>.</p>`) : '';
      return `${K.top('Torneio', 'toMenu')}<div class="tour">${msg}<div class="tour-bracket">${col}</div>
        <div class="pm-actions">${T.next ? `<button class="btn primary big" data-act="tpPlay">Jogar ${ROUNDS[T.round]}</button><button class="btn" data-act="tpSim">Simular minha partida</button>` : ''}<button class="btn" data-act="tpNew">Novo torneio</button></div></div>`;
    },
    on: {
      tpCountry(el) { const P = UI.tourPick; P.country = el.value; P.league = ''; UI.refresh(); },
      tpLeague(el) { const P = UI.tourPick; P.league = el.value; if (el.value) P.country = UI.quickWorld.leagues[el.value].country; UI.refresh(); },
      tpSearch(el) { const P = UI.tourPick; P.q = el.value; const box = document.getElementById('msList'); if (box) box.innerHTML = clubListHtml({ W: UI.quickWorld, sides: [{ id: '' }, { id: '' }] }, 0, P).replace(/msPickClub/g, 'tpPick'); },
      tpPick(el) { UI.tour = Tour.create(UI.quickWorld, el.dataset.id); UI.refresh(); },
      tpPlay() { open({ ctx: 'tournament', tour: UI.tour }); },
      tpSim() {
        const T = UI.tour, m = T.next, W = T.W;
        const r = FC.QuickSim.match(W, FC.makeRng((Math.random() * 1e9) | 0), club(W, m.h), club(W, m.a), { neutral: true, knockout: true });
        const pens = r.hg === r.ag ? (r.pen === 1 ? [3, 4] : [4, 3]) : null;
        T.userResult({ hg: r.hg, ag: r.ag, pens });
        UI.refresh();
      },
      tpNew() { UI.tour = null; UI.refresh(); }
    }
  };

  FC.MatchSetup = { open, venueList, Tour, kitOf, envOf };
})(window.FC = window.FC || {});
