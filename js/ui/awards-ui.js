// Telas de premiação (v6.0): lista de prêmios por ano, cerimônia 3D, galeria de troféus,
// recordes pessoais e histórico de indicações (jogador, treinador e clube)
(function (FC) {
  'use strict';
  const U = FC.U, esc = U.esc, UI = FC.UI, Screens = FC.Screens, K = FC.UIkit;
  const C = () => FC.Career;
  const DEF = () => FC.Awards.DEF;
  const ORDER = ['goal', 'coach', 'boot', 'yashin', 'kopa', 'goldenboy', 'best', 'ballon'];
  const ICON_SVG = {
    ball: '<circle cx="12" cy="10" r="6"/><path d="M9 21h6M12 16v5"/>',
    boot: '<path d="M5 15h11l3 2v2H5zM7 15V8h4v7"/>',
    glove: '<path d="M7 20v-8l-2-3 2-1 2 3V5h2v6V4h2v7V5h2v8l-1 7z"/>',
    star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6L12 16l-5.4 3.3 1.3-6-4.5-4 6-.7z"/>',
    boy: '<path d="M7 4h10v4a5 5 0 0 1-10 0zM12 13v4M8 20h8"/>',
    cup: '<path d="M6 4h12v4a6 6 0 0 1-12 0zM4 5h2M18 5h2M12 14v4M8 21h8"/>'
  };
  const icon = (k) => `<svg class="aw-ic" viewBox="0 0 24 24">${ICON_SVG[k] || ICON_SVG.cup}</svg>`;
  const statLine = (st) => st ? `${st.apps} jogos · ${st.goals} gols · ${st.assists} assist. · nota ${String(st.avg).replace('.', ',')}${st.cs ? ' · ' + st.cs + ' sem sofrer gols' : ''}${st.sv ? ' · ' + st.sv + ' defesas' : ''}` : '';

  // ---------------- lista de premiações por ano ----------------
  Screens.awards = {
    render(params) {
      const W = C().save.world, hist = W.awards || [];
      if (!hist.length) return `${K.top('Premiações', 'hubBack')}<div class="card"><p class="muted">As premiações mundiais acontecem no fim de cada temporada.</p></div>`;
      const year = (params && params.year) || UI.awYear || hist[hist.length - 1].year;
      const R = hist.find((h) => h.year === year) || hist[hist.length - 1];
      const me = C().save.mode === 'player' ? C().save.user.pid : null;
      const nomRow = (n) => `<li class="${n.pid != null && n.pid === me || n.user ? 'me' : ''}"><span>${n.rank}º</span><b>${esc(n.name)}</b><small>${esc(n.clubName || '')}${n.desc ? ' · ' + esc(n.desc) : ''}</small><i>${n.pts}</i></li>`;
      const cards = R.list.map((a) => {
        if (a.leagues) return `<div class="aw-card"><header>${icon('cup')}<b>${esc(a.name)}</b></header><ul class="aw-noms">${a.leagues.map((l) => `<li class="${l.winner.pid === me ? 'me' : ''}"><span></span><b>${esc(l.winner.name)}</b><small>${esc(l.name)} · ${esc(l.winner.clubName)}</small><i></i></li>`).join('')}</ul></div>`;
        const d = DEF()[a.id] || {};
        const w = a.winner || {};
        return `<div class="aw-card ${d.major ? 'major' : ''}"><header>${icon(d.icon)}<b>${esc(a.name)}</b></header>
          <div class="aw-win ${w.pid != null && w.pid === me || w.user ? 'me' : ''}"><b>${esc(w.name || '')}</b><small>${esc(w.clubName || '')}${w.desc ? ' · ' + esc(w.desc) : ''}</small>${w.stats ? `<small>${statLine(w.stats)}</small>` : ''}</div>
          <ul class="aw-noms">${(a.nominees || []).slice(1, 5).map(nomRow).join('')}</ul>
          <p class="aw-vot">Critério: ${esc(a.voters || d.voters || '')}</p></div>`;
      }).join('');
      return `${K.top('Premiações ' + R.year, 'hubBack')}
        <div class="aw-years">${hist.map((h) => `<button class="seg-btn ${h.year === R.year ? 'sel' : ''}" data-act="awYear" data-v="${h.year}">${h.year}</button>`).join('')}
        ${FC.App.has3D && UI.lastCeremony && UI.lastCeremony.year === R.year ? '<button class="btn small primary" data-act="awCer">Assistir cerimônia 3D</button>' : ''}</div>
        <div class="aw-grid">${cards}</div>`;
    },
    on: {
      awYear(el) { UI.awYear = +el.dataset.v; UI.refresh(); },
      awCer() { startCeremony(UI.lastCeremony, () => UI.show('awards')); },
      hubBack() { UI.show(UI.awBack || 'hub'); }
    }
  };

  // ---------------- cerimônia ----------------
  // monta a fila de prêmios do palco a partir do resultado completo da temporada
  function ceremonyQueue(cer) {
    const s = C().save, W = s.world, me = s.mode === 'player' ? s.user.pid : null;
    const rng = FC.makeRng(cer.year * 13);
    const queue = [];
    const look = (n) => {
      if (n.pid != null && n.pid === me) return C().userPlayer().look;
      const p = n.pid != null && W.players[n.pid];
      return p && p.look ? p.look : FC.randomLook(rng, n.nat || 'BRA');
    };
    const ids = ORDER.slice();
    // prêmios em que o usuário ficou entre os indicados também vão ao palco
    for (const a of cer.list) if (ids.indexOf(a.id) < 0 && !a.leagues && (a.nominees || []).some((n) => (n.pid != null && n.pid === me) || n.user)) ids.unshift(a.id);
    for (const id of ids) {
      const a = cer.list.find((x) => x.id === id); if (!a || !a.winner) continue;
      const noms = (a.nominees || []).slice(0, 3);
      const mine = (a.nominees || []).find((n) => (n.pid != null && n.pid === me) || n.user);
      if (mine && noms.indexOf(mine) < 0) noms.push(mine);
      queue.push({ id, name: a.name, year: cer.year, icon: (DEF()[id] || {}).icon || 'cup', voters: a.voters, estimated: a.estimated,
        nominees: noms.map((n) => ({ name: n.name, clubName: n.clubName, desc: n.desc, stats: n.stats, pts: n.pts, rank: n.rank, user: (n.pid != null && n.pid === me) || !!n.user, look: look(n) })), winnerIdx: 0 });
    }
    return queue;
  }
  function startCeremony(cer, onDone) {
    if (!FC.App.has3D) { UI.toast('A cerimônia 3D precisa dos gráficos 3D.'); onDone(); return; }
    const q = ceremonyQueue(cer);
    if (!q.length) { onDone(); return; }
    UI.cer = { q, i: 0, onDone, cer };
    FC.View.enterStage();
    UI.show('ceremony');
    playNext();
  }
  function playNext() {
    const st = UI.cer; if (!st) return;
    if (st.i >= st.q.length) { finishCeremony(); return; }
    const aw = st.q[st.i];
    FC.Ceremony.onFlash = () => { const f = document.getElementById('cerFlash'); if (f) { f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); } };
    FC.Ceremony.start(FC.View, aw, () => { st.i++; setTimeout(playNext, 400); });
    st.phase = null; st.t0 = performance.now();
    tickUI();
  }
  function finishCeremony() {
    const st = UI.cer; UI.cer = null;
    FC.View.menuMode();
    if (st && st.onDone) st.onDone();
  }
  // a interface acompanha as fases do palco (indicados, suspense, vencedor, notícia)
  function tickUI() {
    const st = UI.cer; if (!st || UI.current !== 'ceremony') return;
    const Cm = FC.Ceremony, ph = Cm.phase, aw = st.q[st.i];
    const key = st.i + ':' + ph + ':' + (Cm.focusNominee || 0);
    if (key !== st.key) {
      st.key = key;
      const box = document.getElementById('cerBox');
      if (box && aw) {
        const W = aw.nominees[0];
        let html = '';
        if (ph === 'intro') html = `<div class="cer-title">${icon(aw.icon)}<b>${esc(aw.name)}</b><small>${aw.year} · ${esc(aw.voters || '')}</small></div>`;
        else if (ph === 'nominees') { const n = aw.nominees[Math.min(aw.nominees.length - 1, Cm.focusNominee || 0)]; html = `<div class="cer-nom"><small>Indicado${n.user ? ' — VOCÊ' : ''}</small><b>${esc(n.name)}</b><span>${esc(n.clubName || '')}${n.desc ? ' · ' + esc(n.desc) : ''}</span>${n.stats ? `<span>${statLine(n.stats)}</span>` : ''}</div>`; }
        else if (ph === 'suspense') html = '<div class="cer-sus">E o prêmio vai para...</div>';
        else if (ph === 'walk' || ph === 'trophy') html = `<div class="cer-win"><small>${esc(aw.name)}</small><b>${esc(W.name)}</b><span>${esc(W.clubName || '')}</span>${W.user ? '<em>VOCÊ VENCEU!</em>' : ''}</div>`;
        else if (ph === 'photos' || ph === 'done') {
          const others = aw.nominees.filter((n) => n.user && n !== W);
          html = `<div class="cer-news"><small>NOTÍCIA</small><b>${esc(W.name)} conquista ${/^(Bola|Chuteira|Escolha)/.test(aw.name) ? 'a' : 'o'} ${esc(aw.name)} ${aw.year}</b>${W.stats ? `<span>${statLine(W.stats)}</span>` : W.desc ? `<span>${esc(W.desc)}</span>` : ''}${others.length ? `<span class="cer-you">Você terminou em ${others[0].rank}º lugar.</span>` : ''}${aw.estimated ? '<span class="muted">Estimativa: competição simulada sem elencos carregados.</span>' : ''}</div>`;
        }
        box.innerHTML = html;
      }
      const cnt = document.getElementById('cerCount'); if (cnt) cnt.textContent = `${st.i + 1} / ${st.q.length}`;
    }
    requestAnimationFrame(tickUI);
  }
  Screens.ceremony = {
    render() {
      return `<div class="cer"><div class="cer-flash" id="cerFlash"></div>
        <header class="cer-top"><span class="cer-badge">PREMIAÇÃO</span><span id="cerCount"></span>
          <div class="cer-btns"><button class="btn small" data-act="cerSkip">Pular prêmio</button><button class="btn small" data-act="cerEnd">Encerrar</button></div></header>
        <div class="cer-box" id="cerBox"></div></div>`;
    },
    on: {
      cerSkip() { FC.Ceremony.skip(); },
      cerEnd() { if (UI.cer) { UI.cer.i = UI.cer.q.length; FC.Ceremony.active = false; finishCeremony(); } }
    }
  };

  // ---------------- galeria de troféus (jogador, treinador ou clube) ----------------
  function galleryItems(who, clubId) {
    const s = C().save, W = s.world, u = s.user, out = [];
    const def = DEF();
    if (who === 'club') {
      const c = W.clubs[clubId];
      (c.trophies || []).forEach((t) => out.push({ name: t.name, year: t.year, icon: 'cup', kind: 'Título' }));
      (c.awards || []).forEach((t) => out.push({ name: t.name, year: t.year, icon: 'cup', kind: 'Prêmio' }));
    } else {
      (u.awards || []).forEach((a) => { const id = a.id || (/Artilheiro/.test(a.name) ? 'boot' : /Craque/.test(a.name) ? 'ballon' : 'season'); out.push({ name: a.name, year: a.year, icon: (def[id] || {}).icon || 'star', kind: 'Prêmio individual', club: a.club, stats: a.stats, major: a.major }); });
      (u.trophies || []).forEach((t) => out.push({ name: t.name, year: t.year, icon: 'cup', kind: 'Título' }));
    }
    return out.sort((a, b) => (b.major ? 1 : 0) - (a.major ? 1 : 0) || b.year - a.year);
  }
  function records() {
    const s = C().save, u = s.user, out = [];
    if (s.mode === 'player') {
      const h = u.history || [], p = C().userPlayer();
      const best = (k) => h.reduce((b, x) => (x[k] > (b ? b[k] : -1) ? x : b), null);
      const g = best('goals'), a = best('assists'), r = best('avg');
      if (g) out.push(['Mais gols numa temporada', `${g.goals} (${g.year}, ${g.club})`]);
      if (a) out.push(['Mais assistências numa temporada', `${a.assists} (${a.year})`]);
      if (r) out.push(['Melhor nota média', `${String(r.avg).replace('.', ',')} (${r.year})`]);
      out.push(['Carreira', `${p.car.apps + p.s.apps} jogos · ${p.car.goals + p.s.goals} gols · ${p.car.assists + p.s.assists} assistências`]);
      out.push(['Seleção', `${p.intl.caps} jogos · ${p.intl.goals} gols`]);
    } else {
      const h = u.history || [];
      const tot = h.reduce((t, x) => ({ w: t.w + x.w, d: t.d + x.d, l: t.l + x.l }), { w: 0, d: 0, l: 0 });
      const games = tot.w + tot.d + tot.l;
      const bp = h.reduce((b, x) => (!b || x.pos < b.pos ? x : b), null);
      if (bp) out.push(['Melhor campanha', `${bp.pos}º (${bp.year}, ${bp.club})`]);
      out.push(['Jogos', games ? `${games} · ${tot.w}V ${tot.d}E ${tot.l}D (${Math.round(tot.w / games * 100)}% de vitórias)` : 'Primeira temporada']);
    }
    out.push(['Títulos', String((u.trophies || []).length)]);
    out.push(['Prêmios individuais', String((u.awards || []).length)]);
    const noms = u.nominations || [];
    out.push(['Indicações', `${noms.length} (${noms.filter((n) => n.won).length} vencidas)`]);
    return out;
  }
  Screens.trophyRoom = {
    render(params) {
      const s = C().save, W = s.world, who = (params && params.who) || (s.mode === 'player' ? 'player' : 'manager');
      const clubId = params && params.clubId;
      const items = galleryItems(who, clubId);
      UI.galItems = items;
      const sel = Math.min(UI.galSel || 0, Math.max(0, items.length - 1));
      const it = items[sel];
      const title = who === 'club' ? 'Galeria — ' + W.clubs[clubId].name : who === 'manager' ? 'Galeria da técnica' : 'Galeria de troféus';
      const noms = who === 'club' ? [] : (s.user.nominations || []).slice().reverse();
      return `<div class="gal">
        <header class="ms-top"><button class="ms-back" data-act="galBack" aria-label="Voltar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></button><div class="ms-title"><small>${items.length} conquista(s)</small><b>${esc(title)}</b></div>
          ${who !== 'club' && s.mode === 'player' ? `<button class="ms-ic" data-act="galClub"><span>Galeria do clube</span></button>` : ''}</header>
        <aside class="gal-list">${items.map((x, i) => `<button class="gal-it ${i === sel ? 'sel' : ''}" data-act="galSel" data-i="${i}">${icon(x.icon)}<span><b>${esc(x.name)}</b><small>${x.year}${x.club ? ' · ' + esc(x.club) : ''} · ${x.kind}</small></span></button>`).join('') || '<p class="muted">Nenhuma conquista ainda. Os prêmios saem no fim da temporada.</p>'}</aside>
        <aside class="gal-side">
          ${it ? `<div class="card gal-sel">${icon(it.icon)}<b>${esc(it.name)}</b><small>${it.year}${it.club ? ' · ' + esc(it.club) : ''}</small>${it.stats ? `<p>${statLine(it.stats)}</p>` : ''}</div>` : ''}
          ${who !== 'club' ? `<div class="card"><h3>Recordes pessoais</h3>${records().map((r) => `<div class="kv"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div>
          <div class="card"><h3>Indicações</h3><ul class="gal-noms">${noms.map((n) => `<li class="${n.won ? 'won' : ''}"><b>${esc(n.name)}</b><small>${n.year} · ${n.won ? 'VENCEU' : n.rank + 'º lugar'}${n.club ? ' · ' + esc(n.club) : ''}</small></li>`).join('') || '<li class="muted">Nenhuma indicação ainda.</li>'}</ul></div>` : ''}
        </aside></div>`;
    },
    after() {
      if (!FC.App.has3D || !FC.View.scene) return;
      try {
        if (FC.View.mode !== 'gallery' || UI.galKey !== JSON.stringify(UI.params)) { UI.galKey = JSON.stringify(UI.params); FC.View.enterStage(); FC.Ceremony.gallery(FC.View, UI.galItems || []); }
        FC.Ceremony.gallerySelect(UI.galSel || 0);
      } catch (e) { FC.App.reportError(e, 'galeria 3D'); }
    },
    on: {
      galSel(el) { UI.galSel = +el.dataset.i; UI.refresh(); },
      galBack() { UI.galSel = 0; UI.galKey = null; FC.View.menuMode(); UI.show(UI.galBackTo || 'hub'); },
      galClub() { UI.galSel = 0; UI.show('trophyRoom', { who: 'club', clubId: C().save.user.clubId }); }
    }
  };

  // ---------------- integração com o hub e o fim de temporada ----------------
  if (Screens.hub && Screens.hub.on) Object.assign(Screens.hub.on, {
    trophyRoom() { UI.galSel = 0; UI.galBackTo = 'hub'; UI.show('trophyRoom', { who: C().save.mode === 'player' ? 'player' : 'manager' }); },
    clubGallery() { UI.galSel = 0; UI.galBackTo = 'hub'; UI.show('trophyRoom', { who: 'club', clubId: C().save.user.clubId }); },
    awardsList() { UI.awBack = 'hub'; UI.awYear = null; UI.show('awards'); }
  });
  if (Screens.seasonEnd) {
    const r0 = Screens.seasonEnd.render;
    Screens.seasonEnd.render = function (out) {
      const html = r0.call(this, out);
      const cer = out && out.summary && out.summary.ceremony;
      if (!cer) return html;
      UI.lastCeremony = cer; UI.lastSeasonOut = out;
      const nom = (out.nominated || []).filter((n) => !/— /.test(n.name) || n.won);
      const bo = cer.list.find((a) => a.id === 'ballon');
      const extra = `<div class="card gold aw-se"><h3>Premiação mundial ${cer.year}</h3>
        ${bo ? `<p>Bola de Ouro Feminina: <b>${esc(bo.winner.name)}</b> (${esc(bo.winner.clubName)})</p>` : ''}
        ${nom.length ? `<ul>${nom.map((n) => `<li>${esc(n.name)}: ${n.won ? '<b>VENCEU</b>' : n.rank + 'º lugar'}</li>`).join('')}</ul>` : '<p class="muted">Você não foi indicado nesta temporada.</p>'}
        <div class="row">${FC.App.has3D ? '<button class="btn primary" data-act="seCer">Assistir à cerimônia 3D</button>' : ''}<button class="btn" data-act="seAw">Ver todos os prêmios</button></div></div>`;
      return html.replace('<div class="card"><h3>Campeões</h3>', extra + '<div class="card"><h3>Campeões</h3>');
    };
    Object.assign(Screens.seasonEnd.on, {
      seCer() { const out = UI.lastSeasonOut; startCeremony(UI.lastCeremony, () => UI.show('seasonEnd', out)); },
      seAw() { const out = UI.lastSeasonOut; UI.awBack = 'seasonEnd'; UI.awYear = UI.lastCeremony.year; UI.awBackParams = out; UI.show('awards'); }
    });
    // voltar das premiações para o resumo da temporada mantém os dados
    const back0 = Screens.awards.on.hubBack;
    Screens.awards.on.hubBack = function () { if (UI.awBack === 'seasonEnd') UI.show('seasonEnd', UI.awBackParams); else back0(); };
  }
  FC.AwardsUI = { startCeremony, ceremonyQueue };
})(window.FC = window.FC || {});
