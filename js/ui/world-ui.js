/* FOOTBALL CAREER 3D - interface do banco mundial: escolha de liga/clube, competições (grupos, fase de liga,
   mata-mata), aba Mundo (clubes, competições, rankings, histórico), página do clube e editor de uniformes/escudo */
(function (FC) {
  'use strict';
  const U = FC.U, esc = U.esc;
  const K = FC.UIkit, UI = FC.UI, Screens = FC.Screens, Tabs = FC.Tabs;
  const { badge, stars, top, natName, $, C } = K;
  const CONT = { EU: 'Europa', SA: 'América do Sul', NA: 'América do Norte e Central', AS: 'Ásia', AF: 'África', OC: 'Oceania' };
  const CONF_CONT = { UEFA: 'EU', CONMEBOL: 'SA', CONCACAF: 'NA', AFC: 'AS', CAF: 'AF', OFC: 'OC' };
  const countryCont = (W, c) => {
    const R = FC.WORLD_REAL && FC.WORLD_REAL.countries[c];
    if (R && R.cont) return R.cont;
    return CONF_CONT[FC.NATION_CONF[c]] || 'EU';
  };
  const teamOf = (W, id) => (id && id.indexOf('NAT_') === 0 ? FC.DB.nationClub(W, id.slice(4)) : W.clubs[id]);
  const tname = (W, id) => FC.Comps.teamName(W, id);

  // ---------- desenho do uniforme (camisa, calção e meião) ----------
  function kitSVG(k, label) {
    return `<figure class="kit"><svg viewBox="0 0 60 78" aria-hidden="true">
      <path d="M18 4 L8 9 L2 22 L10 26 L13 20 L13 44 L47 44 L47 20 L50 26 L58 22 L52 9 L42 4 Q30 12 18 4Z" fill="${esc(k.shirt)}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>
      <path d="M13 45 L47 45 L48 58 L32 58 L30 52 L28 58 L12 58Z" fill="${esc(k.shorts)}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>
      <rect x="15" y="60" width="9" height="16" rx="2" fill="${esc(k.socks)}" stroke="rgba(0,0,0,.35)"/><rect x="36" y="60" width="9" height="16" rx="2" fill="${esc(k.socks)}" stroke="rgba(0,0,0,.35)"/>
    </svg>${label ? `<figcaption>${esc(label)}</figcaption>` : ''}</figure>`;
  }
  FC.UIkit.kitSVG = kitSVG;

  // ---------- escolha de liga (mundo real agrupado por continente e país) ----------
  Screens.pickLeague = {
    render() {
      const f = UI.form;
      f.worldMode = f.worldMode || (FC.WORLD_REAL ? 'real' : 'fictional');
      const W = UI.tmpWorld && UI.tmpWorld.mode === f.worldMode && UI.tmpWorld.seed === f.seed ? UI.tmpWorld : (UI.tmpWorld = FC.DB.createWorld(f.seed, 2026, { mode: f.worldMode }));
      const modeSeg = FC.WORLD_REAL ? `<div class="seg">${[['real', 'Mundo real (clubes femininos reais)'], ['fictional', 'Mundo fictício (clássico)']].map((m) => `<button class="seg-btn ${f.worldMode === m[0] ? 'sel' : ''}" data-act="wmode" data-v="${m[0]}">${m[1]}</button>`).join('')}</div>` : '';
      let body;
      if (W.mode === 'real') {
        const cont = UI.pickCont = UI.pickCont || 'EU';
        const conts = Object.keys(CONT).filter((k) => Object.values(W.leagues).some((L) => countryCont(W, L.country) === k));
        const byCountry = {};
        Object.values(W.leagues).filter((L) => countryCont(W, L.country) === cont).forEach((L) => { (byCountry[L.country] = byCountry[L.country] || []).push(L); });
        body = `<div class="chips">${conts.map((k) => `<button class="chip-btn ${k === cont ? 'sel' : ''}" data-act="cont" data-v="${k}">${CONT[k]}</button>`).join('')}</div>
        ${Object.keys(byCountry).sort((a, b) => natName(a).localeCompare(natName(b))).map((c) => `<h4 class="grp-title">${esc(natName(c))}</h4><div class="list">${byCountry[c].sort((a, b) => a.tier - b.tier).map((L) => `
          <button class="list-item" data-act="pick" data-id="${L.id}">
            <span class="cc">${L.tier}ª</span>
            <span class="li-main"><b>${esc(L.name)}</b><small>${L.clubIds.length} clubes · dados da temporada ${esc(W.dataSeasons[L.id] || '')}</small></span>
            ${K.leagueStars(L)}
          </button>`).join('')}</div>`).join('')}
        <p class="muted small">Clubes, ligas, divisões e estádios: OpenFootball (domínio público). Elencos são gerados pelo jogo; escudos oficiais não são usados.</p>`;
      } else {
        const list = Object.values(W.leagues).filter((L) => !L.noLeague);
        body = `<div class="list">${list.map((L) => `
          <button class="list-item" data-act="pick" data-id="${L.id}">
            <span class="cc">${L.country}</span>
            <span class="li-main"><b>${esc(L.name)}</b><small>${L.clubIds.length} clubes · ${L.tier === 2 ? 'segunda divisão' : 'primeira divisão'}</small></span>
            ${K.leagueStars(L)}
          </button>`).join('')}</div>`;
      }
      return `${top('Escolha a liga', 'back')}${modeSeg}${body}`;
    },
    on: {
      back() { UI.show(UI.form.mode === 'player' ? 'editor' : 'createManager', UI.form.mode === 'player' ? { mode: 'create' } : undefined); },
      wmode(el) { UI.form.worldMode = el.dataset.v; UI.tmpWorld = null; UI.refresh(); },
      cont(el) { UI.pickCont = el.dataset.v; UI.refresh(); },
      pick(el) { UI.form.league = el.dataset.id; UI.show('pickClub'); }
    }
  };

  // ---------- competição: grupos / fase de liga / mata-mata ----------
  function compBody(W, cid, meId) {
    const S = W.season, inst = S.comps[cid];
    if (!inst) return '<p class="muted">Competição sem edição nesta temporada.</p>';
    const def = FC.Comps.def(W, cid);
    const parts = [];
    if (inst.winner) parts.push(`<p class="good-line">Campeão: ${badge(teamOf(W, inst.winner))} ${esc(tname(W, inst.winner))}</p>`);
    for (let si = inst.stages.length - 1; si >= 0; si--) {
      const St = inst.stages[si]; if (!St) continue;
      const sd = def.stages[si];
      if (St.type === 'ko') {
        for (let r = St.rounds.length - 1; r >= 0; r--) {
          const R = St.rounds[r]; if (!R) continue;
          parts.push(`<h4>${esc(R.name)}${St.legs[r] === 2 ? ' <small class="muted">(ida e volta)</small>' : ''}</h4>` + R.ties.map((t) => {
            const a = teamOf(W, t.a), b = teamOf(W, t.b);
            const legs = t.legs.map((m) => (m.done ? (m.h === t.a ? m.hg + '-' + m.ag : m.ag + '-' + m.hg) : 'x')).join(' / ');
            const pen = t.legs.find((m) => m.pen != null && m.done);
            const agg = t.agg && t.legs.length === 2 ? ` <small>(agr. ${t.agg[0]}-${t.agg[1]})</small>` : '';
            return `<div class="tie ${[t.a, t.b].indexOf(meId) >= 0 ? 'me-row' : ''} ${t.winner ? 'done' : ''}">${badge(a)}<span class="${t.winner === t.a ? 'win' : ''}">${esc(a.name)}</span><b>${legs}${agg}${pen && t.agg && t.agg[0] === t.agg[1] ? ' <small>pên.</small>' : ''}</b><span class="r ${t.winner === t.b ? 'win' : ''}">${esc(b.name)}</span>${badge(b)}</div>`;
          }).join('') + (R.byes && R.byes.length ? `<p class="muted small">${R.byes.length} clube(s) com folga nesta fase (cabeças de chave).</p>` : ''));
        }
      } else {
        const tabs = St.groups.map((g, gi) => FC.Comps.table(W, inst, si, gi));
        const adv = sd.type === 'swiss' ? 8 : sd.adv || 0;
        const title = St.type === 'qual' ? 'Eliminatórias' : St.name || 'Fase de grupos';
        parts.push(`<h4>${esc(title)}</h4><div class="${St.groups.length > 1 ? 'group-grid' : ''}">` + tabs.map((t, gi) => `<div class="table-wrap"><table class="tbl league small">
          ${St.groups.length > 1 ? `<caption>Grupo ${String.fromCharCode(65 + (gi % 26))}${gi >= 26 ? gi : ''}</caption>` : ''}
          <thead><tr><th>#</th><th class="l">Time</th><th>P</th><th>J</th><th>SG</th></tr></thead><tbody>
          ${t.map((r, i) => { const c = teamOf(W, r.id); const z = sd.type === 'swiss' ? (i < 8 ? 'z-up' : i < 24 && def.stages[1] && def.stages[1].from ? 'z-mid' : '') : (i < adv ? 'z-up' : ''); return `<tr class="${r.id === meId ? 'me-row' : ''} ${z}"><td>${i + 1}</td><td class="l">${badge(c)} ${esc(c.name)}</td><td><b>${r.pts}</b></td><td>${r.p}</td><td>${r.gf - r.ga}</td></tr>`; }).join('')}
          </tbody></table></div>`).join('') + '</div>');
      }
    }
    if (!inst.stages.length || parts.length === 0) parts.push('<p class="muted">A competição ainda não começou.</p>');
    return parts.join('');
  }
  FC.UIkit.compBody = compBody;

  // ---------- classificação (ligas e competições) ----------
  Tabs.tabela = function () {
    const s = C().save, W = s.world, S = W.season;
    const myLg = W.clubs[s.user.clubId].leagueId;
    const meId = s.user.clubId;
    const myNat = s.mode === 'player' ? 'NAT_' + C().userPlayer().nat : null;
    let comp = UI.tblComp || myLg;
    if (!S.leagues[comp] && !S.comps[comp]) comp = myLg;
    const mine = (cid) => S.comps[cid].teams.indexOf(meId) >= 0 || (myNat && S.comps[cid].teams.indexOf(myNat) >= 0);
    const compIds = Object.keys(S.comps).sort((a, b) => (mine(b) ? 1 : 0) - (mine(a) ? 1 : 0));
    const opts = `<optgroup label="Ligas">${Object.keys(S.leagues).map((id) => `<option value="${id}" ${id === comp ? 'selected' : ''}>${esc(W.leagues[id].name)}</option>`).join('')}</optgroup>
      <optgroup label="Competições">${compIds.map((id) => `<option value="${id}" ${id === comp ? 'selected' : ''}>${mine(id) ? '★ ' : ''}${esc(FC.Comps.name(W, id))}</option>`).join('')}</optgroup>`;
    let body;
    if (S.leagues[comp]) {
      const L = W.leagues[comp]; const t = FC.Season.table(W, comp); const n = t.length;
      body = `<div class="table-wrap"><table class="tbl league"><thead><tr><th>#</th><th class="l">Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th class="hide-s">Últimos</th></tr></thead><tbody>
        ${t.map((r, i) => { const c = W.clubs[r.id]; const zone = i === 0 ? 'z-champ' : (L.down && i >= n - L.down) ? 'z-down' : (L.up && i < L.up) ? 'z-up' : ''; return `<tr class="${r.id === meId ? 'me-row' : ''} ${zone}"><td>${i + 1}</td><td class="l"><span class="lnk" data-act="clubInfo" data-id="${r.id}">${badge(c)} ${esc(c.name)}</span></td><td><b>${r.pts}</b></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf - r.ga}</td><td class="hide-s form">${r.form.slice(-5).map((f) => `<i class="${f}">${f}</i>`).join('')}</td></tr>`; }).join('')}
        </tbody></table></div><p class="muted legend"><i class="z-champ"></i> campeão ${L.up ? '<i class="z-up"></i> acesso' : ''} ${L.down ? '<i class="z-down"></i> rebaixamento' : ''}</p>`;
    } else body = compBody(W, comp, S.comps[comp].kind === 'nation' ? myNat : meId);
    return `<div class="card"><div class="card-head"><h3>Classificação</h3><select data-chg="tblComp">${opts}</select></div>${body}</div>`;
  };

  // ---------- calendário ----------
  Tabs.calendario = function () {
    const s = C().save, W = s.world, S = W.season;
    const rows = [];
    S.slots.forEach((slot, i) => {
      if (slot.t === 'END') { rows.push({ i, label: 'Fim de temporada', txt: '' }); return; }
      if (slot.t === 'INT') { rows.push({ i, label: 'Data FIFA', txt: 'Convocações e amistosos' }); return; }
      const tid = C().userTeamIdFor(slot);
      if (!tid) return;
      const fxs = i < S.idx || slot.t === 'L' || i <= S.idx + 12 ? FC.Season.slotFixtures(W, slot, C().rng) : [];
      const fx = fxs.find((f) => FC.Season.fxTeams(f).indexOf(tid) >= 0);
      if (!fx) {
        if (slot.t === 'L') rows.push({ i, label: C().slotLabel(slot), txt: '—' });
        else if (slot.items.some((it) => S.comps[it.c] && S.comps[it.c].teams.indexOf(tid) >= 0 && i > S.idx)) {
          const it = slot.items.find((x) => S.comps[x.c].teams.indexOf(tid) >= 0);
          rows.push({ i, label: FC.Comps.name(W, it.c), txt: '<span class="muted">' + esc(FC.Comps.label(W, S.comps[it.c], it.s, it.md)) + ' — adversário a definir</span>' });
        }
        return;
      }
      const [h, a] = FC.Season.fxTeams(fx);
      const home = h === tid, opp = teamOf(W, home ? a : h);
      let res = '';
      if (fx.m.done) {
        const my = home ? fx.m.hg : fx.m.ag, op = home ? fx.m.ag : fx.m.hg;
        const r = my > op ? 'V' : my < op ? 'D' : 'E';
        res = `<span class="res ${r}">${my}-${op}${fx.m.pen != null && my === op ? ' (p)' : ''}</span>`;
      }
      const lab = fx.kind === 'league' ? C().compName(fx.comp) : FC.Comps.name(W, fx.comp) + ' · ' + FC.Comps.label(W, S.comps[fx.comp], fx.stage, fx.md);
      rows.push({ i, label: lab, txt: `${fx.m.neutral ? 'Neutro' : home ? 'Casa' : 'Fora'} x ${badge(opp)} ${esc(opp.name)}`, res });
    });
    return `<div class="card"><h3>Calendário ${S.year}/${String(S.year + 1).slice(2)}</h3><div class="cal">${rows.map((r) => `<div class="cal-row ${r.i === S.idx ? 'now' : r.i < S.idx ? 'past' : ''}"><small>${esc(r.label)}</small><span>${r.txt}</span>${r.res || ''}</div>`).join('')}</div></div>`;
  };

  // ---------- aba Mundo ----------
  const NOT_INCLUDED = [
    ['Segundas divisões femininas', 'Série A2 do Brasileirão Feminino, WSL 2, Segunda Federación etc. ainda não estão no banco: as ligas femininas do jogo não têm acesso nem rebaixamento.'],
    ['Outras ligas femininas', 'Damallsvenskan (Suécia), Liga BPI (Portugal), WE League (Japão), A-League Women e ligas sul-americanas: os clubes de copas continentais desses países existem como convidados, sem campeonato próprio.'],
    ['Champions femininas da AFC, CAF e OFC', 'Ainda sem clubes asiáticos, africanos e da Oceania no banco; a estrutura do catálogo já permite adicionar.'],
    ['Elencos reais', 'Os clubes e competições são reais, mas as jogadoras são geradas (nomes fictícios), para não usar nomes e imagens de atletas reais.'],
    ['Categorias de base, Jogos Olímpicos e estaduais', 'Precisam de elencos e dados que o jogo ainda não gera.']
  ];

  function nextEdition(W, def) {
    if (!def.when) return W.year + 1;
    for (let y = W.year + 1; y < W.year + 12; y++) if (def.when(y)) return y;
    return null;
  }

  Tabs.mundo = function () {
    const s = C().save, W = s.world, S = W.season;
    const sub = UI.worldTab = UI.worldTab || 'competicoes';
    const subs = [['competicoes', 'Competições'], ['clubes', 'Clubes'], ['rankings', 'Rankings'], ['historico', 'Campeões']];
    let body = '';
    if (sub === 'clubes') {
      const cont = UI.wCont = UI.wCont || countryCont(W, W.clubs[s.user.clubId].nat);
      const conts = Object.keys(CONT).filter((k) => Object.values(W.leagues).some((L) => countryCont(W, L.country) === k));
      const leagues = Object.values(W.leagues).filter((L) => !L.noLeague && countryCont(W, L.country) === cont).sort((a, b) => natName(a.country).localeCompare(natName(b.country)) || a.tier - b.tier);
      const lg = UI.wLeague && W.leagues[UI.wLeague] && countryCont(W, W.leagues[UI.wLeague].country) === cont ? UI.wLeague : (leagues[0] && leagues[0].id);
      const L = W.leagues[lg];
      body = `<div class="chips">${conts.map((k) => `<button class="chip-btn ${k === cont ? 'sel' : ''}" data-act="wCont" data-v="${k}">${CONT[k]}</button>`).join('')}</div>
        <label class="inline">Liga <select data-chg="wLeague">${leagues.map((x) => `<option value="${x.id}" ${x.id === lg ? 'selected' : ''}>${esc(natName(x.country))} — ${esc(x.name)}</option>`).join('')}</select></label>
        ${L ? `<div class="list">${L.clubIds.map((id) => W.clubs[id]).sort((a, b) => a.name.localeCompare(b.name)).map((c) => `<button class="list-item" data-act="clubInfo" data-id="${c.id}">${badge(c)}<span class="li-main"><b>${esc(c.name)}</b><small>${esc([c.city, c.stadium, c.founded ? 'fundado em ' + c.founded : ''].filter(Boolean).join(' · '))}</small></span><span class="li-side">${stars(c.rep / 20)}</span></button>`).join('')}</div>` : ''}`;
    } else if (sub === 'competicoes') {
      const defs = FC.Comps.defs(W);
      const groups = {};
      defs.forEach((d) => { const g = d.kind === 'nation' ? 'Seleções' : d.national ? 'Copas e supercopas nacionais' : ({ UEFA: 'Europa', CONMEBOL: 'América do Sul', CONCACAF: 'América do Norte e Central', AFC: 'Ásia', CAF: 'África', FIFA: 'Mundial' }[d.conf] || 'Outras'); (groups[g] = groups[g] || []).push(d); });
      const order = ['Europa', 'América do Sul', 'América do Norte e Central', 'Ásia', 'África', 'Mundial', 'Seleções', 'Copas e supercopas nacionais'];
      body = order.filter((g) => groups[g]).map((g) => `<h4 class="grp-title">${g}</h4><div class="list">${groups[g].map((d) => {
        const inst = S.comps[d.id];
        let status;
        if (inst) status = `<span class="tag good">Nesta temporada</span> ${esc(FC.Comps.status(W, inst))}`;
        else { const ny = nextEdition(W, d); status = ny ? `<span class="tag">Próxima edição: ${ny}/${String(ny + 1).slice(2)}</span>${d.id.indexOf('sup') === 0 || d.id === 'usc' || d.id === 'recopa' || d.id === 'icup' ? ' <small class="muted">(precisa de campeões da temporada anterior)</small>' : ''}` : '<span class="tag low">Sem edição prevista</span>'; }
        const last = (W.champions[d.id] || []).slice(-1)[0];
        return `<button class="list-item" data-act="${inst ? 'openComp' : 'noop'}" data-id="${d.id}"><span class="li-main"><b>${esc(FC.Comps.name(W, d.id))}</b><small>${status}${last ? ' · último campeão: ' + esc(tname(W, last.id)) + ' (' + last.year + ')' : ''}</small></span></button>`;
      }).join('')}</div>`).join('') + `<h4 class="grp-title">Ainda não incluídas (honestamente)</h4><div class="card inner">${NOT_INCLUDED.map((x) => `<p><b>${esc(x[0])}:</b> <span class="muted">${esc(x[1])}</span></p>`).join('')}</div>`;
    } else if (sub === 'rankings') {
      const which = UI.wRank = UI.wRank || 'clubes';
      const seg = `<div class="seg">${[['clubes', 'Clubes'], ['selecoes', 'Seleções']].map((m) => `<button class="seg-btn ${which === m[0] ? 'sel' : ''}" data-act="wRank" data-v="${m[0]}">${m[1]}</button>`).join('')}</div>`;
      if (which === 'clubes') {
        const list = Object.values(W.clubs).sort((a, b) => b.rep - a.rep || b.trophies.length - a.trophies.length).slice(0, 60);
        body = seg + `<div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th class="l">Clube</th><th class="l">País</th><th>Reputação</th><th>Títulos</th></tr></thead><tbody>${list.map((c, i) => `<tr class="${c.id === s.user.clubId ? 'me-row' : ''}"><td>${i + 1}</td><td class="l"><span class="lnk" data-act="clubInfo" data-id="${c.id}">${badge(c)} ${esc(c.name)}</span></td><td class="l">${esc(natName(c.nat))}</td><td><b>${c.rep}</b></td><td>${c.trophies.length}</td></tr>`).join('')}</tbody></table></div>`;
      } else {
        const list = Object.keys(FC.NATIONS).filter((n) => FC.NATION_CONF[n]).sort((a, b) => FC.Comps.nationPower(W, b) - FC.Comps.nationPower(W, a));
        const titles = (n) => Object.keys(W.champions).reduce((a, cid) => a + W.champions[cid].filter((e) => e.id === 'NAT_' + n).length, 0);
        body = seg + `<div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th class="l">Seleção</th><th class="l">Confederação</th><th>Força</th><th>Títulos</th></tr></thead><tbody>${list.map((n, i) => `<tr><td>${i + 1}</td><td class="l">${badge(FC.DB.nationClub(W, n))} ${esc(natName(n))}</td><td class="l">${esc(FC.NATION_CONF[n])}</td><td><b>${Math.round(FC.Comps.nationPower(W, n))}</b></td><td>${titles(n)}</td></tr>`).join('')}</tbody></table></div>`;
      }
    } else {
      const ids = Object.keys(W.champions).filter((id) => W.champions[id].length);
      body = ids.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th class="l">Competição</th><th class="l">Campeões</th></tr></thead><tbody>${ids.map((id) => {
        const nm = W.leagues[id] ? W.leagues[id].name : FC.Comps.name(W, id);
        return `<tr><td class="l">${esc(nm)}</td><td class="l">${W.champions[id].slice().reverse().map((e) => `${e.year}/${String(e.year + 1).slice(2)}: <b>${esc(tname(W, e.id))}</b>`).join(' · ')}</td></tr>`;
      }).join('')}</tbody></table></div>` : '<p class="muted">Os campeões aparecem aqui conforme as competições terminam.</p>';
    }
    return `<nav class="subtabs">${subs.map((t) => `<button class="subtab ${t[0] === sub ? 'sel' : ''}" data-act="wTab" data-v="${t[0]}">${t[1]}</button>`).join('')}</nav><div class="card">${body}</div>`;
  };

  Object.assign(Screens.hub.on, {
    wTab(el) { UI.worldTab = el.dataset.v; UI.refresh(); },
    wCont(el) { UI.wCont = el.dataset.v; UI.wLeague = null; UI.refresh(); },
    wLeague(el) { UI.wLeague = el.value; UI.refresh(); },
    wRank(el) { UI.wRank = el.dataset.v; UI.refresh(); },
    openComp(el) { UI.tblComp = el.dataset.id; UI.tab = 'tabela'; UI.refresh(); },
    noop() { UI.toast('Esta competição não acontece nesta temporada.'); },
    clubInfo(el) { UI.show('club', { id: el.dataset.id, back: 'hub' }); }
  });

  // ---------- página do clube ----------
  Screens.club = {
    render(o) {
      const W = C().save.world, c = W.clubs[o.id];
      if (!c) return `${top('Clube', 'back')}<p class="muted">Clube não encontrado.</p>`;
      const L = W.leagues[c.leagueId];
      const kits = FC.DB.kitsOf(c);
      const showSquad = UI.clubSquad === c.id;
      let squad = '';
      if (showSquad) {
        FC.DB.ensureSquad(W, c);
        const ps = FC.DB.squad(W, c).sort((a, b) => FC.POSITIONS.indexOf(a.pos) - FC.POSITIONS.indexOf(b.pos) || b.ovr - a.ovr);
        squad = `<div class="table-wrap"><table class="tbl"><thead><tr><th>Nº</th><th>Pos</th><th class="l">Jogadora</th><th>Idade</th><th class="l">País</th><th>Geral</th></tr></thead><tbody>${ps.map((p) => `<tr class="${p.userControlled ? 'me-row' : ''}"><td>${p.num}</td><td><span class="pos-tag">${FC.POS_SHORT[p.pos]}</span></td><td class="l">${esc(p.name)}</td><td>${p.age}</td><td class="l">${esc(natName(p.nat))}</td><td><b class="${K.ovrCls(p.ovr)}">${p.ovr}</b></td></tr>`).join('')}</tbody></table></div><p class="muted small">Elenco gerado pelo jogo (o banco aberto não traz elencos reais).</p>`;
      }
      const real = W.mode === 'real';
      return `${top(esc(c.name), 'back')}
      <div class="club-page">
        <div class="card club-head">${badge(c, 'xl')}<div>
          <h3>${esc(c.name)}</h3>
          <div class="kv"><span>País</span><b>${esc(natName(c.nat))}</b></div>
          ${c.city ? `<div class="kv"><span>Cidade</span><b>${esc(c.city)}</b></div>` : ''}
          <div class="kv"><span>Estádio</span><b>${esc(c.stadium)}${real && !c.stadiumKnown ? ' <small class="muted">(não informado no banco)</small>' : ''}</b></div>
          ${c.founded ? `<div class="kv"><span>Fundação</span><b>${c.founded}</b></div>` : ''}
          <div class="kv"><span>Liga</span><b>${esc(L ? L.name : '')}${L ? ' (' + L.tier + 'ª divisão)' : ''}</b></div>
          <div class="kv"><span>Identificador</span><b><code>${esc(c.id)}</code></b></div>
          <div class="kv"><span>Reputação</span><b>${c.rep}</b></div>
          ${real ? `<p class="muted small">${c.officialColors ? 'Cores do clube conforme o banco do jogo.' : 'Cores genéricas: este clube ainda não tem cores cadastradas — você pode definir as cores certas no editor.'} Escudo oficial não é usado; use um escudo próprio se quiser.</p>` : ''}
        </div></div>
        <div class="card"><div class="card-head"><h3>Uniformes</h3><button class="btn small" data-act="editKits">Editar uniformes e escudo</button></div>
          <div class="kits">${kitSVG(kits.home, 'Titular')}${kitSVG(kits.away, 'Reserva')}${kitSVG(kits.third, 'Alternativo')}</div>
          ${c.customKits || c.crest ? '<p class="muted small">Usando uniformes/escudo personalizados.</p>' : ''}</div>
        <div class="card"><h3>Títulos</h3>${c.trophies.length ? c.trophies.slice().reverse().map((t) => `<div class="kv"><span>${t.year}/${String(t.year + 1).slice(2)}</span><b>${esc(t.name)}</b></div>`).join('') : '<p class="muted">Nenhum título conquistado no jogo ainda.</p>'}</div>
        <div class="card"><div class="card-head"><h3>Elenco</h3>${showSquad ? '' : `<button class="btn small" data-act="squad">${c.full ? 'Ver elenco' : 'Carregar elenco'}</button>`}</div>${squad || `<p class="muted">${c.full ? '' : 'O elenco deste clube é carregado só quando necessário (economiza memória do celular).'}</p>`}</div>
      </div>`;
    },
    on: {
      back() { UI.clubSquad = null; UI.show(UI.params && UI.params.back || 'hub'); },
      squad() { UI.clubSquad = UI.params.id; C().persist(); UI.refresh(); },
      editKits() { UI.show('kitEditor', { id: UI.params.id, back: 'club' }); }
    }
  };

  // ---------- editor de uniformes e escudo personalizados ----------
  Screens.kitEditor = {
    render(o) {
      const W = C().save.world, c = W.clubs[o.id];
      const d = UI.kitDraft && UI.kitDraft.id === c.id ? UI.kitDraft : (UI.kitDraft = { id: c.id, kits: U.deepClone(FC.DB.kitsOf(c)), crest: U.deepClone(c.crest || { shape: 'shield', c1: c.c1, c2: c.c2, c3: '#ffffff', text: c.short }) });
      const kitRow = (k, label) => `<div class="kit-edit">${kitSVG(d.kits[k], label)}<div class="kit-cols">
        ${['shirt', 'shorts', 'socks'].map((part) => `<label>${{ shirt: 'Camisa', shorts: 'Calção', socks: 'Meião' }[part]}<input type="color" value="${esc(d.kits[k][part])}" data-chg="kitCol" data-k="${k}" data-p="${part}"></label>`).join('')}</div></div>`;
      const cr = d.crest;
      return `${top('Uniformes e escudo — ' + esc(c.name), 'back')}
      <div class="card"><h3>Uniformes</h3><div class="kits-edit">${kitRow('home', 'Titular')}${kitRow('away', 'Reserva')}${kitRow('third', 'Alternativo')}</div>
        <p class="muted small">O visitante usa automaticamente o uniforme que mais contrasta com o do mandante.</p></div>
      <div class="card"><h3>Escudo personalizado</h3>
        <div class="crest-edit">${badge(Object.assign({}, c, { crest: cr }), 'xl')}
        <div class="kit-cols">
          <label>Formato<select data-chg="crShape">${[['shield', 'Escudo'], ['circle', 'Círculo'], ['square', 'Quadrado']].map((x) => `<option value="${x[0]}" ${cr.shape === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>
          <label>Cor 1<input type="color" value="${esc(cr.c1 || c.c1)}" data-chg="crCol" data-p="c1"></label>
          <label>Cor 2<input type="color" value="${esc(cr.c2 || c.c2)}" data-chg="crCol" data-p="c2"></label>
          <label>Letras<input type="color" value="${esc(cr.c3 || '#ffffff')}" data-chg="crCol" data-p="c3"></label>
          <label>Sigla<input maxlength="4" value="${esc(cr.text || c.short)}" data-chg="crText"></label>
          <label>Imagem própria<input type="file" accept="image/*" data-chg="crImg"></label>
          ${cr.img ? '<button class="btn small" data-act="crNoImg">Remover imagem</button>' : ''}
        </div></div>
        <p class="muted small">Use somente imagens que você tem direito de usar. O jogo não inclui escudos oficiais.</p></div>
      <div class="row-btns"><button class="btn" data-act="reset">Voltar ao padrão</button><button class="btn primary" data-act="save">Salvar</button></div>`;
    },
    on: {
      back() { UI.kitDraft = null; UI.show(UI.params.back || 'club', { id: UI.params.id, back: 'hub' }); },
      kitCol(el) { UI.kitDraft.kits[el.dataset.k][el.dataset.p] = el.value; UI.refresh(); },
      crShape(el) { UI.kitDraft.crest.shape = el.value; delete UI.kitDraft.crest.img; UI.refresh(); },
      crCol(el) { UI.kitDraft.crest[el.dataset.p] = el.value; UI.refresh(); },
      crText(el) { UI.kitDraft.crest.text = el.value.toUpperCase().slice(0, 4); UI.refresh(); },
      crNoImg() { delete UI.kitDraft.crest.img; UI.refresh(); },
      crImg(el) {
        const f = el.files && el.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          const img = new Image();
          img.onload = () => {
            const cv = document.createElement('canvas'); cv.width = cv.height = 96;
            const g = cv.getContext('2d'); const s = Math.min(96 / img.width, 96 / img.height);
            g.drawImage(img, (96 - img.width * s) / 2, (96 - img.height * s) / 2, img.width * s, img.height * s);
            UI.kitDraft.crest.img = cv.toDataURL('image/png'); UI.refresh();
          };
          img.onerror = () => UI.toast('Não foi possível ler essa imagem.');
          img.src = rd.result;
        };
        rd.readAsDataURL(f);
      },
      reset() {
        const c = C().save.world.clubs[UI.params.id];
        delete c.customKits; delete c.crest; UI.kitDraft = null; C().persist(); UI.toast('Uniformes e escudo padrão restaurados.'); UI.refresh();
      },
      save() {
        const c = C().save.world.clubs[UI.params.id], d = UI.kitDraft;
        c.customKits = U.deepClone(d.kits);
        const def = { shape: 'shield', c1: c.c1, c2: c.c2, c3: '#ffffff', text: c.short };
        c.crest = JSON.stringify(d.crest) === JSON.stringify(def) ? null : U.deepClone(d.crest);
        if (!c.crest) delete c.crest;
        UI.kitDraft = null; C().persist(); UI.toast('Uniformes e escudo salvos. Valem nas partidas e nos menus.');
        UI.show('club', { id: c.id, back: 'hub' });
      }
    }
  };
})(window.FC = window.FC || {});
