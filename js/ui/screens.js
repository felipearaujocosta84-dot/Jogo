/* FOOTBALL CAREER 3D - interface: menus, criação, central da carreira, telas pré e pós-jogo */
(function (FC) {
  'use strict';
  const U = FC.U, esc = U.esc;
  const $ = (s) => document.querySelector(s);
  const C = () => FC.Career;

  // ---------- componentes ----------
  // escudo: personalizado (imagem ou desenho do usuário) ou distintivo genérico com as cores e a sigla (nenhum escudo oficial é usado)
  const badge = (c, size) => {
    if (!c) return '';
    const k = c.crest;
    if (k && k.img) return `<span class="badge img ${size || ''}"><img src="${esc(k.img)}" alt=""></span>`;
    if (k && k.shape) return `<span class="badge ${k.shape} ${size || ''}" style="--c1:${esc(k.c1)};--c2:${esc(k.c2)}"><i style="color:${esc(k.c3 || '#fff')}">${esc(k.text || c.short)}</i></span>`;
    return `<span class="badge ${size || ''}" style="--c1:${esc(c.c1)};--c2:${esc(c.c2)}"><i>${esc(c.short)}</i></span>`;
  };
  const stars = (v, max) => { const n = Math.max(1, Math.min(5, Math.round(v))); return `<span class="stars" aria-label="${n} de 5">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat((max || 5) - n)}</span>`; };
  const bar = (v, cls) => `<span class="bar ${cls || ''}"><i style="width:${Math.round(U.clamp(v, 0, 100))}%"></i></span>`;
  const ovrCls = (o) => (o >= 80 ? 'o-high' : o >= 70 ? 'o-mid' : o >= 60 ? 'o-low' : 'o-vlow');
  const top = (title, back, extra) => `<header class="topbar">${back ? `<button class="icon-btn" data-act="${back}" aria-label="Voltar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button>` : ''}<h2>${title}</h2>${extra || ''}</header>`;
  const natName = (n) => (FC.NATIONS[n] ? FC.NATIONS[n][0] : n);
  const leagueStars = (L) => stars(1 + (L.strength - 0.6) / 0.4 * 4);

  const UI = {
    current: null, params: null, h: {}, tab: 'inicio', tmpWorld: null, form: null,

    init() {
      this.root = $('#ui');
      this.root.addEventListener('click', (e) => {
        const el = e.target.closest('[data-act]');
        if (!el || !this.root.contains(el)) return;
        const act = el.dataset.act;
        FC.Audio.resume(); FC.Audio.click();
        const fn = this.h[act] || this.common[act];
        if (fn) fn.call(this, el, e);
      });
      this.root.addEventListener('change', (e) => {
        const el = e.target.closest('[data-chg]');
        if (!el) return;
        const fn = this.h[el.dataset.chg];
        if (fn) fn.call(this, el, e);
      });
      this.root.addEventListener('input', (e) => {
        const el = e.target.closest('[data-inp]');
        if (!el) return;
        const fn = this.h[el.dataset.inp];
        if (fn) fn.call(this, el, e);
      });
      $('#modal').addEventListener('click', (e) => {
        const el = e.target.closest('[data-m]');
        if (el && this.modalFn) { FC.Audio.click(); this.modalFn(el.dataset.m, el, e); }
      });
    },

    show(name, params) {
      if (name === 'hub' && FC.Career.save && FC.Career.save.mode === 'player' && FC.Career.save.user.retired) name = 'careerOver';
      const S = Screens[name];
      if (!S) return;
      this.current = name; this.params = params || {};
      this.h = S.on || {};
      this.root.className = 'ui screen-' + name;
      this.root.hidden = false;
      this.root.innerHTML = S.render.call(this, this.params);
      if (S.after) S.after.call(this, this.params);
      this.root.scrollTop = 0;
    },
    refresh() { if (this.current) this.show(this.current, this.params); },
    hide() { this.root.hidden = true; },

    modal(html, fn) {
      const m = $('#modal');
      m.innerHTML = `<div class="modal-card">${html}</div>`;
      m.hidden = false; this.modalFn = fn || null;
    },
    closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; this.modalFn = null; },
    confirm(text, yes, no) {
      const prev = this.modalFn, prevHtml = $('#modal').hidden ? null : $('#modal').innerHTML;
      this.modal(`<p class="confirm-text">${esc(text)}</p><div class="mbtns"><button class="btn primary" data-m="yes">Sim</button><button class="btn" data-m="no">Não</button></div>`, (a) => {
        if (a === 'yes') { this.closeModal(); yes(); } else { if (prevHtml) { $('#modal').innerHTML = prevHtml; this.modalFn = prev; } else this.closeModal(); if (no) no(); }
      });
    },
    toast(text, ms) {
      const t = $('#toast');
      t.textContent = text; t.classList.add('show');
      clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('show'), ms || 2600);
    },
    statsTable(st) {
      const rows = [['Posse de bola', st[0].poss + '%', st[1].poss + '%'], ['Finalizações', st[0].shots, st[1].shots], ['No gol', st[0].onT, st[1].onT], ['Passes certos', st[0].passOk + '/' + st[0].passes, st[1].passOk + '/' + st[1].passes], ['Faltas', st[0].fouls, st[1].fouls], ['Escanteios', st[0].corners, st[1].corners], ['Impedimentos', st[0].offsides, st[1].offsides], ['Cartões', st[0].yellow + 'A ' + st[0].red + 'V', st[1].yellow + 'A ' + st[1].red + 'V']];
      return `<table class="stats">${rows.map((r) => `<tr><td>${r[1]}</td><th>${r[0]}</th><td>${r[2]}</td></tr>`).join('')}</table>`;
    },

    common: {
      toMenu() { UI.show('menu'); },
      toHub() { UI.show('hub'); }
    }
  };

  // =====================================================================
  const Screens = {};

  // ---------- menu principal ----------
  Screens.menu = {
    render() {
      FC.View.menuMode && FC.View.mode !== 'menu' && FC.View.menuMode();
      const sum = FC.Storage.summary();
      const cont = sum ? `<button class="menu-item primary" data-act="continue"><b>Continuar carreira</b><small>${sum.mode === 'player' ? 'Carreira de Jogadora' : 'Carreira de Técnica'}${sum.year ? ' · temporada ' + sum.year : ''}</small></button>` : '';
      return `
      <div class="menu-wrap">
        <div class="brand">
          <svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="3"/><path d="M32 14l10 7-4 12H26l-4-12z" fill="currentColor"/><path d="M32 14V3M42 21l10-5M38 33l7 10M26 33l-7 10M22 21l-10-5" stroke="currentColor" stroke-width="3"/></svg>
          <h1>FOOTBALL<br>CAREER <em>3D</em></h1>
          <p class="tag">Futebol feminino · Carreira de Jogadora e de Técnica · versão ${FC.VERSION}</p>
        </div>
        <nav class="menu-list">
          ${cont}
          <button class="menu-item ${sum ? '' : 'primary'}" data-act="newCareer"><b>Nova carreira</b><small>Jogadora ou técnica</small></button>
          <button class="menu-item" data-act="quick"><b>Partida rápida</b><small>Amistoso entre dois clubes</small></button>
          <button class="menu-item" data-act="tournament"><b>Torneio</b><small>Mata-mata com 8 clubes</small></button>
          <button class="menu-item" data-act="settings"><b>Configurações</b><small>Gráficos, controles, som e partida</small></button>
          <button class="menu-item slim" data-act="fullscreen"><b>Tela cheia</b></button>
        </nav>
      </div>`;
    },
    on: {
      continue() {
        const save = FC.Storage.loadCareer();
        if (!save) { UI.toast('Não foi possível carregar a carreira salva.'); return; }
        C().use(save);
        UI.tab = 'inicio';
        UI.show('hub');
      },
      newCareer() {
        if (FC.Storage.hasCareer()) UI.confirm('Já existe uma carreira salva. Começar uma nova vai substituí-la quando você confirmar o clube. Continuar?', () => UI.show('mode'));
        else UI.show('mode');
      },
      quick() { if (FC.MatchSetup) FC.MatchSetup.open({ ctx: 'quick' }); else UI.show('quick'); },
      tournament() { UI.show('tournament'); },
      settings() { UI.show('settings', { back: 'menu' }); },
      fullscreen() { FC.App.fullscreen(); }
    }
  };

  // ---------- escolha do modo ----------
  Screens.mode = {
    render() {
      return `${top('Nova carreira', 'toMenu')}
      <div class="mode-grid">
        <button class="mode-card" data-act="player">
          <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="10" r="6" fill="currentColor"/><path d="M14 44l5-16-5-6 7-6h6l7 6-5 6 5 16" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="38" cy="40" r="4" fill="currentColor"/></svg>
          <h3>Carreira de Jogadora</h3>
          <p>Crie seu atleta, controle-o em campo, evolua atributos, receba propostas, seja convocada e conquiste prêmios.</p>
        </button>
        <button class="mode-card" data-act="manager">
          <svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="8" width="36" height="30" rx="2" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 8v30M6 23h36" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="23" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="14" cy="16" r="2" fill="currentColor"/><circle cx="14" cy="30" r="2" fill="currentColor"/><circle cx="33" cy="20" r="2" fill="currentColor"/></svg>
          <h3>Carreira de Técnica</h3>
          <p>Escale o time, defina táticas e instruções, faça substituições, negocie jogadoras e cumpra os objetivos da diretoria.</p>
        </button>
      </div>`;
    },
    on: {
      player() { UI.form = null; UI.show('editor', { mode: 'create', fresh: true }); },
      manager() { UI.form = null; UI.show('createManager'); }
    }
  };

  // ---------- criação do jogador ----------
  const POS_LIST = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LM', 'RM', 'LW', 'RW', 'ST'];
  const HAIR_NAMES = FC.Appearance ? FC.Appearance.HAIR : ['Coque', 'Rabo de cavalo', 'Curto', 'Tranças', 'Solto'];
  Screens.createPlayer = {
    render() {
      const f = UI.form = UI.form || { mode: 'player', name: FC.randomName(FC.rng, 'BRA'), age: 17, nat: 'BRA', pos: 'ST', look: { skin: 1, hairColor: 0, hair: 1, height: 1.7 }, seed: (Math.random() * 1e9) >>> 0 };
      const natOpts = Object.keys(FC.NATIONS).sort((a, b) => natName(a).localeCompare(natName(b))).map((n) => `<option value="${n}" ${n === f.nat ? 'selected' : ''}>${esc(natName(n))}</option>`).join('');
      return `${top('Crie sua jogadora', 'backMode')}
      <div class="create-layout">
        <form class="panel form" onsubmit="return false">
          <label>Nome<input id="cpName" maxlength="28" value="${esc(f.name)}" data-inp="name" autocomplete="off"></label>
          <div class="two">
            <label>Idade<select data-chg="age">${[16, 17, 18, 19, 20, 21].map((a) => `<option ${a === f.age ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
            <label>Nacionalidade<select data-chg="nat">${natOpts}</select></label>
          </div>
          <div class="field"><span>Posição</span><div class="chips">${POS_LIST.map((p) => `<button type="button" class="chip-btn ${p === f.pos ? 'sel' : ''}" data-act="pos" data-v="${p}" title="${FC.POS_NAMES[p]}">${FC.POS_SHORT[p]}</button>`).join('')}</div><small class="muted">${FC.POS_NAMES[f.pos]}</small></div>
          <div class="field"><span>Tom de pele</span><div class="chips">${FC.SKIN_TONES.map((c, i) => `<button type="button" class="swatch ${i === f.look.skin ? 'sel' : ''}" style="background:${c}" data-act="skin" data-v="${i}" aria-label="Tom ${i + 1}"></button>`).join('')}</div></div>
          <div class="field"><span>Cabelo</span><div class="chips">${HAIR_NAMES.map((n, i) => `<button type="button" class="chip-btn ${i === f.look.hair ? 'sel' : ''}" data-act="hair" data-v="${i}">${n}</button>`).join('')}</div>
            <div class="chips">${FC.HAIR_COLORS.map((c, i) => `<button type="button" class="swatch ${i === f.look.hairColor ? 'sel' : ''}" style="background:${c}" data-act="hairColor" data-v="${i}" aria-label="Cor ${i + 1}"></button>`).join('')}</div></div>
          <label>Altura: <b id="hgt">${f.look.height.toFixed(2).replace('.', ',')} m</b><input type="range" min="1.65" max="1.96" step="0.01" value="${f.look.height}" data-inp="height"></label>
          <button type="button" class="btn primary wide" data-act="next">Escolher liga e clube</button>
        </form>
        <div class="preview-space" aria-hidden="true"></div>
      </div>`;
    },
    after() { Screens.createPlayer.preview(); },
    preview() { const f = UI.form; FC.View.previewMode(f.look, { shirt: '#f2f2f2', sleeve: '#f2f2f2', shorts: '#1b1f2a', socks: '#f2f2f2' }); },
    on: {
      backMode() { UI.show('mode'); },
      name(el) { UI.form.name = el.value; },
      age(el) { UI.form.age = +el.value; },
      nat(el) { UI.form.nat = el.value; },
      pos(el) { UI.form.pos = el.dataset.v; UI.refresh(); },
      skin(el) { UI.form.look.skin = +el.dataset.v; UI.refresh(); },
      hair(el) { UI.form.look.hair = +el.dataset.v; UI.refresh(); },
      hairColor(el) { UI.form.look.hairColor = +el.dataset.v; UI.refresh(); },
      height(el) { UI.form.look.height = +el.value; $('#hgt').textContent = (+el.value).toFixed(2).replace('.', ',') + ' m'; Screens.createPlayer.preview(); },
      next() {
        const f = UI.form;
        f.name = ($('#cpName').value || '').trim();
        if (f.name.length < 3) { UI.toast('Digite um nome com pelo menos 3 letras.'); return; }
        UI.show('pickLeague');
      }
    }
  };

  // ---------- criação do treinador ----------
  Screens.createManager = {
    render() {
      const f = UI.form = UI.form && UI.form.mode === 'manager' ? UI.form : { mode: 'manager', name: FC.randomName(FC.rng, 'BRA'), age: 42, nat: 'BRA', seed: (Math.random() * 1e9) >>> 0 };
      const natOpts = Object.keys(FC.NATIONS).sort((a, b) => natName(a).localeCompare(natName(b))).map((n) => `<option value="${n}" ${n === f.nat ? 'selected' : ''}>${esc(natName(n))}</option>`).join('');
      return `${top('Crie sua técnica', 'backMode')}
      <div class="create-layout single">
        <form class="panel form" onsubmit="return false">
          <label>Nome<input id="cmName" maxlength="28" value="${esc(f.name)}" autocomplete="off"></label>
          <div class="two">
            <label>Idade<select data-chg="age">${[30, 35, 38, 42, 46, 50, 55, 60].map((a) => `<option ${a === f.age ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
            <label>Nacionalidade<select data-chg="nat">${natOpts}</select></label>
          </div>
          <p class="muted">Você começa com reputação baixa. Clubes grandes exigem mais da diretoria; clubes menores dão tempo para construir.</p>
          <button type="button" class="btn primary wide" data-act="next">Escolher liga e clube</button>
        </form>
      </div>`;
    },
    on: {
      backMode() { UI.show('mode'); },
      age(el) { UI.form.age = +el.value; },
      nat(el) { UI.form.nat = el.value; },
      next() {
        UI.form.name = ($('#cmName').value || '').trim();
        if (UI.form.name.length < 3) { UI.toast('Digite um nome com pelo menos 3 letras.'); return; }
        UI.show('pickLeague');
      }
    }
  };

  function tmpWorld() {
    const seed = UI.form.seed;
    const mode = UI.form.worldMode || (FC.WORLD_REAL ? 'real' : 'fictional');
    if (!UI.tmpWorld || UI.tmpWorld.seed !== seed || UI.tmpWorld.mode !== mode) UI.tmpWorld = FC.DB.createWorld(seed, 2026, { mode });
    return UI.tmpWorld;
  }

  // ---------- escolha de liga ----------
  Screens.pickLeague = {
    render() {
      const W = tmpWorld();
      const list = Object.values(W.leagues).filter((L) => !L.noLeague);
      return `${top('Escolha a liga', 'back')}
      <div class="list">${list.map((L) => `
        <button class="list-item" data-act="pick" data-id="${L.id}">
          <span class="cc">${L.country}</span>
          <span class="li-main"><b>${esc(L.name)}</b><small>${L.clubIds.length} clubes · ${L.tier === 2 ? 'segunda divisão' : 'primeira divisão'}</small></span>
          ${leagueStars(L)}
        </button>`).join('')}</div>`;
    },
    on: {
      back() { UI.show(UI.form.mode === 'player' ? 'editor' : 'createManager', UI.form.mode === 'player' ? { mode: 'create' } : undefined); },
      pick(el) { UI.form.league = el.dataset.id; UI.show('pickClub'); }
    }
  };

  // ---------- escolha de clube ----------
  Screens.pickClub = {
    render() {
      const W = tmpWorld(), f = UI.form;
      const L = W.leagues[f.league];
      const clubs = L.clubIds.map((id) => W.clubs[id]).sort((a, b) => b.rep - a.rep);
      const myOvr = f.mode === 'player' ? ({ 16: 55, 17: 57, 18: 59, 19: 61, 20: 62, 21: 63 }[f.age] || 59) : 0;
      return `${top(esc(L.name), 'back')}
      <p class="hint-line">${f.mode === 'player' ? 'Em clubes mais fortes você começa como reserva; em clubes menores tem mais chances de jogar.' : 'Clubes fortes exigem títulos. Clubes menores têm metas mais modestas.'}</p>
      <div class="list">${clubs.map((c) => {
        const avg = Math.round(FC.Season.clubLevel(W, c));
        let info;
        if (f.mode === 'player') {
          const gap = avg - myOvr;
          info = gap <= 6 ? '<span class="tag good">Chance de ser titular</span>' : gap <= 11 ? '<span class="tag mid">Disputa por posição</span>' : '<span class="tag low">Começa como reserva</span>';
        } else info = `<span class="tag">${U.fmtMoney(c.budget)} para contratações</span>`;
        return `<button class="list-item" data-act="pick" data-id="${c.id}">
          ${badge(c)}
          <span class="li-main"><b>${esc(c.name)}</b><small>Nível ${avg}${c.city ? ' · ' + esc(c.city) : ''} · ${esc(c.stadium)}${c.founded ? ' · fundado em ' + c.founded : ''}</small></span>
          <span class="li-side">${stars(c.rep / 20)}${info}</span>
        </button>`;
      }).join('')}</div>`;
    },
    on: {
      back() { UI.show('pickLeague'); },
      pick(el) {
        const W = tmpWorld(), c = W.clubs[el.dataset.id], f = UI.form;
        const text = f.mode === 'player' ? `Assinar com ${c.name}?` : `Assumir o comando do ${c.name}?`;
        UI.confirm(text, () => {
          FC.App.busy('Criando o mundo do futebol...');
          setTimeout(() => {
            const wm = f.worldMode || (FC.WORLD_REAL ? 'real' : 'fictional');
            if (f.mode === 'player') C().newPlayerCareer({ name: f.name, nick: f.nick, backPref: f.backPref, num: f.num, age: f.age, nat: f.nat, pos: f.pos, look: f.look, clubId: c.id, seed: f.seed, worldMode: wm });
            else C().newManagerCareer({ name: f.name, age: f.age, nat: f.nat, clubId: c.id, seed: f.seed, worldMode: wm });
            C().persist();
            UI.tmpWorld = null; UI.tab = 'inicio';
            FC.App.busy(false);
            UI.show('hub');
          }, 30);
        });
      }
    }
  };

  // ---------- central da carreira ----------
  const TABS_PLAYER = [['inicio', 'Início'], ['visual', 'Visual'], ['evolucao', 'Evolução'], ['elenco', 'Elenco'], ['calendario', 'Calendário'], ['tabela', 'Tabela'], ['estatisticas', 'Estatísticas'], ['transferencias', 'Transferências'], ['mundo', 'Mundo'], ['carreira', 'Carreira'], ['opcoes', 'Opções']];
  const TABS_MANAGER = [['inicio', 'Início'], ['escalacao', 'Escalação'], ['elenco', 'Elenco'], ['calendario', 'Calendário'], ['tabela', 'Tabela'], ['estatisticas', 'Estatísticas'], ['transferencias', 'Transferências'], ['mundo', 'Mundo'], ['carreira', 'Carreira'], ['opcoes', 'Opções']];

  function nextLabel() {
    const slot = C().slot();
    if (!slot) return 'Avançar';
    if (slot.t === 'END') return 'Encerrar temporada';
    const fx = C().userFixture();
    if (fx) {
      const [h, a] = FC.Season.fxTeams(fx);
      const tid = C().userTeamIdFor(slot);
      const opp = FC.DB.club(C().save.world, h === tid ? a : h);
      return 'Próximo jogo: ' + (opp ? opp.short : '');
    }
    return slot.t === 'INT' ? 'Avançar (data FIFA)' : 'Avançar semana';
  }

  Screens.hub = {
    render() {
      const s = C().save, W = s.world, club = C().userClub();
      if (FC.View.mode !== 'menu') FC.View.menuMode();
      if (s.mode === 'player' && FC.View.setShowcase) { const up = C().userPlayer(); if (up) { const k = FC.DB.kitsOf(club).home; FC.View.setShowcase(up.look, { shirt: k.shirt, sleeve: k.shirt, shorts: k.shorts, socks: k.socks }, { num: up.num, backName: FC.Appearance.backName(up) }); } }
      if (s.mode === 'player' && s.user.retired) return Screens.careerOver.render();
      const tabs = s.mode === 'player' ? TABS_PLAYER : TABS_MANAGER;
      if (!tabs.find((t) => t[0] === UI.tab)) UI.tab = 'inicio';
      const fired = s.mode === 'manager' && s.user.fired;
      const content = fired ? Tabs.fired() : (Tabs[UI.tab] ? Tabs[UI.tab]() : '');
      const slot = C().slot();
      return `
      <header class="hub-top">
        ${badge(club, 'lg')}
        <div class="hub-title"><b>${esc(club.name)}</b><small>${esc(W.leagues[club.leagueId].name)} · ${W.season.year}/${String(W.season.year + 1).slice(2)} · ${esc(C().slotLabel(slot))}</small></div>
        <button class="btn primary next-btn" data-act="advance" ${fired ? 'disabled' : ''}>${esc(nextLabel())}</button>
      </header>
      <nav class="tabs">${tabs.map((t) => `<button class="tab ${t[0] === UI.tab ? 'sel' : ''}" data-act="tab" data-v="${t[0]}">${t[1]}</button>`).join('')}</nav>
      <section class="tab-body">${content}</section>`;
    },
    on: {
      tab(el) { if (el.dataset.v === 'visual') { UI.show('editor', { mode: 'edit', fresh: true }); return; } UI.tab = el.dataset.v; UI.refresh(); },
      advance() { Flow.advance(); },
      // ações das abas
      up(el) { const err = C().upgradeAttr(el.dataset.k); if (err) UI.toast(err); else { C().persist(); UI.refresh(); } },
      training(el) { C().save.user.training = +el.dataset.v; C().persist(); UI.refresh(); },
      offer(el) { const msg = C().respondOffer(+el.dataset.i, el.dataset.v === '1'); if (msg) UI.toast(msg); UI.refresh(); },
      saleOffer(el) { const msg = C().respondSaleOffer(+el.dataset.i, el.dataset.v === '1'); if (msg) UI.toast(msg); UI.refresh(); },
      player(el) { Dialogs.player(+el.dataset.id); },
      tblComp(el) { UI.tblComp = el.value; UI.refresh(); },
      statComp(el) { UI.statComp = el.value; UI.refresh(); },
      formation(el) { const lu = C().save.user.lineup; const old = lu.formation; lu.formation = el.value; C().userClub().formation = el.value; if (old !== el.value) C().validateLineup(); C().persist(); UI.refresh(); },
      tactic(el) { C().userClub().tactics[el.dataset.k] = +el.value; C().persist(); },
      autoLineup() { const s = C().save; s.user.lineup = FC.DB.autoLineup(s.world, C().userClub(), s.user.lineup.formation); C().persist(); UI.toast('Escalação automática aplicada.'); UI.refresh(); },
      slot(el) {
        const k = el.dataset.k;
        if (!UI.selSlot || UI.selSlot === k) { UI.selSlot = UI.selSlot === k ? null : k; UI.refresh(); return; }
        Lineup.swap(UI.selSlot, k);
      },
      mkSearch() { UI.mk = { pos: $('#mkPos').value, max: +$('#mkMax').value, minOvr: +$('#mkOvr').value }; UI.refresh(); },
      bid(el) { Dialogs.bid(+el.dataset.id); },
      job(el) { C().acceptJob(el.dataset.id); UI.toast('Bem-vinda ao novo clube!'); UI.refresh(); },
      newCareer() { UI.show('mode'); },
      save() { const ok = C().persist(); UI.toast(ok ? 'Carreira salva neste aparelho.' : 'Não foi possível salvar (armazenamento indisponível).'); },
      settings() { UI.show('settings', { back: 'hub' }); },
      exportSave() { Dialogs.exportSave(); },
      importSave() { Dialogs.importSave(); },
      menu() { C().persist(); UI.show('menu'); },
      deleteCareer() { UI.confirm('Apagar a carreira salva? Isso não pode ser desfeito.', () => { FC.Storage.deleteCareer(); C().save = null; UI.show('menu'); }); },
      retire() { UI.confirm('Encerrar sua carreira de jogadora agora?', () => { C().save.user.retired = true; C().persist(); UI.show('careerOver'); }); }
    }
  };

  // ---------- conteúdo das abas ----------
  const Tabs = {
    inicio() {
      const s = C().save, W = s.world, u = s.user;
      const info = C().userFixture();
      let next = '';
      if (info) {
        const [h, a] = FC.Season.fxTeams(info);
        const hc = FC.DB.club(W, h), ac = FC.DB.club(W, a);
        next = `<div class="card next-card"><small>${esc(C().compName(info.comp))} · ${info.kind === 'league' ? 'Rodada ' + (info.round + 1) : FC.Season.cupRoundName(info.comp === 'cwc' ? 8 : 16, info.round)}</small>
          <div class="vs">${badge(hc, 'lg')}<span><b>${esc(hc.name)}</b><em>x</em><b>${esc(ac.name)}</b></span>${badge(ac, 'lg')}</div></div>`;
      } else next = `<div class="card next-card"><small>${esc(C().slotLabel(C().slot()))}</small><p class="muted">${C().slot() && C().slot().t === 'END' ? 'A temporada terminou. Avance para ver o resumo e os prêmios.' : 'Seu time não joga nesta etapa do calendário.'}</p></div>`;
      let me;
      if (s.mode === 'player') {
        const p = C().userPlayer();
        const club = W.clubs[p.clubId];
        me = `<div class="card me">
          <div class="me-ovr ${ovrCls(p.ovr)}"><b>${p.ovr}</b><small>GERAL</small></div>
          <div class="me-info"><b>${esc(p.name)}</b><small>${FC.POS_NAMES[p.pos]} · ${p.age} anos · ${esc(natName(p.nat))} · nº ${p.num}</small>
            <div class="kv"><span>Potencial</span><b>${p.pot}</b></div>
            <div class="kv"><span>Experiência</span>${bar(u.xp)}<b>${u.points} ponto(s)</b></div>
            <div class="kv"><span>Condição</span>${bar(p.fit, 'fit')}</div>
            <div class="kv"><span>Forma</span><b>${p.form > 0.6 ? 'Ótima' : p.form > 0 ? 'Boa' : p.form > -0.8 ? 'Regular' : 'Ruim'}</b></div>
            <div class="kv"><span>Contrato</span><b>até ${p.contract} · ${U.fmtMoney(p.wage)}/sem</b></div>
            <div class="kv"><span>Valor de mercado</span><b>${U.fmtMoney(p.value)}</b></div>
            ${p.injury > 0 ? `<p class="warn">Lesionado: ${p.injury} semana(s)</p>` : ''}${p.susp > 0 ? `<p class="warn">Suspenso: ${p.susp} jogo(s)</p>` : ''}
            ${u.pending ? `<p class="good-line">Transferência acertada: ${esc(W.clubs[u.pending.clubId].name)} ao fim da temporada</p>` : ''}
          </div>
          <div class="me-season"><div><b>${p.s.apps}</b><small>jogos</small></div><div><b>${p.s.goals}</b><small>gols</small></div><div><b>${p.s.assists}</b><small>assist.</small></div><div><b>${p.s.apps ? (p.s.rsum / p.s.apps).toFixed(1).replace('.', ',') : '-'}</b><small>nota</small></div></div>
        </div>`;
      } else {
        const club = C().userClub();
        me = `<div class="card me">
          <div class="me-info"><b>${esc(u.name)}</b><small>Técnica · ${esc(natName(u.nat))} · reputação ${Math.round(u.rep)}</small>
            <div class="kv"><span>Objetivo</span><b>${esc(u.objective.text)}</b></div>
            <div class="kv"><span>Confiança da diretoria</span>${bar(u.confidence, u.confidence < 30 ? 'bad' : 'fit')}<b>${u.confidence}%</b></div>
            <div class="kv"><span>Campanha</span><b>${u.record.w}V ${u.record.d}E ${u.record.l}D</b></div>
            <div class="kv"><span>Orçamento</span><b>${U.fmtMoney(club.budget)}</b></div>
            <div class="kv"><span>Folha salarial</span><b>${U.fmtMoney(FC.DB.wageBill(W, club))} / ${U.fmtMoney(club.wageBudget)} por semana</b></div>
            <div class="kv"><span>Janela de transferências</span><b>${C().windowOpen() ? 'Aberta' : 'Fechada'}</b></div>
          </div></div>`;
      }
      const pos = FC.Season.table(W, W.clubs[u.clubId].leagueId).findIndex((r) => r.id === u.clubId) + 1;
      return `<div class="grid2">${next}${me}</div>
        <div class="card"><h3>Situação</h3><p>${pos}º lugar em ${esc(W.leagues[W.clubs[u.clubId].leagueId].name)}</p></div>
        <div class="card inbox"><h3>Caixa de entrada</h3>${s.inbox.slice(0, 8).map((m) => `<div class="msg"><b>${esc(m.title)}</b><p>${esc(m.body)}</p></div>`).join('') || '<p class="muted">Sem mensagens.</p>'}</div>`;
    },

    evolucao() {
      const s = C().save, u = s.user, p = C().userPlayer();
      const keys = p.pos === 'GK' ? ['gk', 'pas', 'phy', 'pac'] : ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
      const w = FC.ATTR_WEIGHTS[p.pos];
      return `<div class="card"><h3>Atributos <small class="muted">${u.points} ponto(s) de evolução · geral ${p.ovr} · potencial ${p.pot}</small></h3>
        <p class="muted">Ganhe experiência jogando bem, treinando e sendo convocada. Cada 100 de experiência vira 1 ponto. Atributos mais importantes para ${FC.POS_NAMES[p.pos].toLowerCase()} pesam mais no geral.</p>
        ${keys.map((k) => { const cost = C().attrCost(p.attrs[k]); return `<div class="attr"><span class="an">${FC.ATTR_NAMES[k]}${w[k] ? ` <small>peso ${Math.round(w[k] * 100)}%</small>` : ''}</span>${bar(p.attrs[k], ovrCls(p.attrs[k]))}<b>${p.attrs[k]}</b><button class="btn small" data-act="up" data-k="${k}" ${u.points >= cost ? '' : 'disabled'}>+1 <small>(${cost})</small></button></div>`; }).join('')}
        <div class="kv"><span>Experiência</span>${bar(u.xp)}<b>${u.xp}/100</b></div></div>
        <div class="card"><h3>Treino semanal</h3>
          <div class="seg">${['Leve', 'Normal', 'Intenso'].map((n, i) => `<button class="seg-btn ${u.training === i ? 'sel' : ''}" data-act="training" data-v="${i}">${n}</button>`).join('')}</div>
          <p class="muted">${['Pouca experiência, risco mínimo de lesão.', 'Equilíbrio entre evolução e risco.', 'Mais experiência por semana, porém maior risco de lesão.'][u.training]}</p></div>`;
    },

    elenco() {
      const s = C().save, W = s.world, club = C().userClub();
      const ps = FC.DB.squad(W, club).sort((a, b) => FC.POSITIONS.indexOf(a.pos) - FC.POSITIONS.indexOf(b.pos) || b.ovr - a.ovr);
      const mgr = s.mode === 'manager';
      const xi = mgr && s.user.lineup ? s.user.lineup.xi : [];
      return `<div class="card"><h3>Elenco <small class="muted">${ps.length} jogadoras · média ${Math.round(FC.Season.clubAvg(W, club))}</small></h3>
        <div class="table-wrap"><table class="tbl squad"><thead><tr><th>Nº</th><th>Pos</th><th class="l">Nome</th><th>Idade</th><th>Geral</th><th>Cond.</th><th>Jogos</th><th>Gols</th><th class="r">Valor</th></tr></thead><tbody>
        ${ps.map((p) => `<tr class="${p.userControlled ? 'me-row' : ''} ${xi.indexOf(p.id) >= 0 ? 'starter' : ''}" data-act="player" data-id="${p.id}">
          <td>${p.num}</td><td><span class="pos-tag">${FC.POS_SHORT[p.pos]}</span></td><td class="l">${esc(p.name)} ${p.injury > 0 ? '<span class="st inj">lesão</span>' : ''}${p.susp > 0 ? '<span class="st sus">susp.</span>' : ''}${s.user.listed && s.user.listed.indexOf(p.id) >= 0 ? '<span class="st sale">à venda</span>' : ''}</td>
          <td>${p.age}</td><td><b class="${ovrCls(p.ovr)}">${p.ovr}</b></td><td>${p.fit}%</td><td>${p.s.apps}</td><td>${p.s.goals}</td><td class="r">${U.fmtMoney(p.value)}</td></tr>`).join('')}
        </tbody></table></div></div>`;
    },

    escalacao() {
      const s = C().save, W = s.world, club = C().userClub();
      const issues = C().validateLineup();
      const lu = s.user.lineup;
      const slots = FC.FORMATIONS[lu.formation];
      const tokens = slots.map((sl, i) => {
        const p = W.players[lu.xi[i]];
        const pen = p ? FC.positionPenalty(sl[0], p.pos) : 0;
        const x = 50 + sl[2] * 42, y = 88 - (sl[1] + 1) / 2 * 78;
        return `<button class="token ${UI.selSlot === 'x' + i ? 'sel' : ''} ${pen > 4 ? 'bad' : pen > 0 ? 'warn' : ''}" style="left:${x}%;top:${y}%" data-act="slot" data-k="x${i}"><b>${p ? p.ovr - pen : '-'}</b><span>${p ? esc(p.name.split(' ').slice(-1)[0]) : 'vazio'}</span><i>${FC.POS_SHORT[sl[0]]}</i></button>`;
      }).join('');
      const used = new Set(lu.xi.concat(lu.bench));
      const others = FC.DB.squad(W, club).filter((p) => !used.has(p.id)).sort((a, b) => b.ovr - a.ovr);
      const row = (p, k) => `<button class="row-btn ${UI.selSlot === k ? 'sel' : ''} ${!FC.DB.available(p) ? 'unav' : ''}" data-act="slot" data-id="${p.id}" data-k="${k}"><span class="pos">${FC.POS_SHORT[p.pos]}</span><span class="nm">${esc(p.name)}</span><span class="ovr ${ovrCls(p.ovr)}">${p.ovr}</span><span class="fit">${p.fit}%</span></button>`;
      const t = club.tactics;
      const sel = (k, labels) => `<select data-chg="tactic" data-k="${k}">${labels.map((l, i) => `<option value="${i}" ${t[k] === i ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
      return `<div class="lineup-layout">
        <div class="card"><div class="tac-row">
          <label>Formação<select data-chg="formation">${Object.keys(FC.FORMATIONS).map((f) => `<option ${f === lu.formation ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
          <label>Mentalidade${sel('mentality', ['Defensiva', 'Equilibrada', 'Ofensiva'])}</label>
          <label>Marcação${sel('marking', ['Por zona', 'Individual'])}</label>
          <label>Pressão${sel('pressing', ['Baixa', 'Média', 'Alta'])}</label>
          <button class="btn small" data-act="autoLineup">Escalação automática</button></div>
          <div class="pitch">${tokens}</div>
          <p class="muted">${UI.selSlot ? 'Agora toque na jogadora que vai ocupar essa vaga.' : 'Toque numa posição do campo (ou num reserva) e depois na jogadora para trocar.'} ${issues.length ? '<span class="warn">' + esc(issues.join('; ')) + '</span>' : ''}</p>
        </div>
        <div class="card"><h3>Reservas (banco)</h3>${lu.bench.map((id, i) => W.players[id] ? row(W.players[id], 'b' + i) : '').join('')}
          <h3>Não relacionados</h3>${others.map((p) => row(p, 'o' + p.id)).join('') || '<p class="muted">Todos relacionados.</p>'}</div>
      </div>`;
    },

    // calendario() e tabela() ficam em world-ui.js (competições do banco mundial)

    estatisticas() {
      const s = C().save, W = s.world, S = W.season;
      const myLg = W.clubs[s.user.clubId].leagueId;
      const comp = UI.statComp || myLg;
      const opts = Object.keys(S.leagues).map((id) => `<option value="${id}" ${id === comp ? 'selected' : ''}>${esc(W.leagues[id].name)}</option>`).join('') + Object.keys(S.comps).map((id) => `<option value="${id}" ${id === comp ? 'selected' : ''}>${esc(FC.Comps.name(W, id))}</option>`).join('');
      const scorers = S.leagues[comp] ? FC.Season.leagueScorers(W, comp, 15) : FC.Season.cupScorers(W, comp, 15);
      const assists = S.leagues[comp] ? FC.Season.topScorers(W, (p) => (p.clubId && W.clubs[p.clubId] && W.clubs[p.clubId].leagueId === comp ? p.s.assists : 0), 10) : [];
      const list = (arr, label) => `<table class="tbl"><thead><tr><th>#</th><th class="l">Jogadora</th><th class="l">Clube</th><th>${label}</th></tr></thead><tbody>${arr.map((o, i) => { const c = o.p.clubId && W.clubs[o.p.clubId]; return `<tr class="${o.p.userControlled ? 'me-row' : ''}"><td>${i + 1}</td><td class="l">${esc(o.p.name)}</td><td class="l">${c ? badge(c) + ' ' + esc(c.short) : '-'}</td><td><b>${o.g}</b></td></tr>`; }).join('') || '<tr><td colspan="4" class="muted">Ainda sem dados.</td></tr>'}</tbody></table>`;
      let mine = '';
      if (s.mode === 'player') { const p = C().userPlayer(); mine = `<div class="card"><h3>Suas estatísticas na temporada</h3><div class="me-season"><div><b>${p.s.apps}</b><small>jogos</small></div><div><b>${p.s.goals}</b><small>gols</small></div><div><b>${p.s.assists}</b><small>assistências</small></div><div><b>${p.s.motm}</b><small>melhor em campo</small></div><div><b>${p.s.yel}/${p.s.red}</b><small>cartões A/V</small></div><div><b>${p.intl.caps}</b><small>jogos pela seleção</small></div></div></div>`; }
      return `${mine}<div class="card"><div class="card-head"><h3>Artilharia</h3><select data-chg="statComp">${opts}</select></div><div class="grid2">${list(scorers, 'Gols')}${assists.length ? list(assists, 'Assist.') : ''}</div></div>`;
    },

    transferencias() {
      const s = C().save, W = s.world, u = s.user;
      if (s.mode === 'player') {
        const p = C().userPlayer();
        const offers = u.offers.map((o, i) => { const c = W.clubs[o.clubId]; return `<div class="offer">${badge(c)}<div><b>${o.renewal ? 'Renovação: ' : ''}${esc(c.name)}</b><small>${esc(W.leagues[c.leagueId].name)} · ${U.fmtMoney(o.wage)}/sem · ${o.years} ano(s)</small></div><button class="btn small primary" data-act="offer" data-i="${i}" data-v="1">Aceitar</button><button class="btn small" data-act="offer" data-i="${i}" data-v="0">Recusar</button></div>`; }).join('');
        return `<div class="card"><h3>Seu contrato</h3><div class="kv"><span>Clube</span><b>${esc(W.clubs[p.clubId].name)}</b></div><div class="kv"><span>Válido até</span><b>${p.contract}</b></div><div class="kv"><span>Salário</span><b>${U.fmtMoney(p.wage)} por semana</b></div><div class="kv"><span>Ganhos na carreira</span><b>${U.fmtMoney(u.money)}</b></div><div class="kv"><span>Valor de mercado</span><b>${U.fmtMoney(p.value)}</b></div>
          ${u.pending ? `<p class="good-line">Pré-contrato com ${esc(W.clubs[u.pending.clubId].name)}: mudança ao fim da temporada.</p>` : ''}</div>
          <div class="card"><h3>Propostas</h3>${offers || '<p class="muted">Nenhuma proposta no momento. Clubes observam seus jogos: propostas chegam no meio e no fim da temporada.</p>'}</div>`;
      }
      const club = C().userClub();
      const open = C().windowOpen();
      const saleOffers = u.offers.map((o, i) => { const p = W.players[o.pid], c = W.clubs[o.clubId]; if (!p || !c) return ''; return `<div class="offer">${badge(c)}<div><b>${esc(p.name)}</b><small>${esc(c.name)} oferece ${U.fmtMoney(o.amount)} (valor ${U.fmtMoney(p.value)})</small></div><button class="btn small primary" data-act="saleOffer" data-i="${i}" data-v="1">Vender</button><button class="btn small" data-act="saleOffer" data-i="${i}" data-v="0">Recusar</button></div>`; }).join('');
      const mk = UI.mk || { pos: '', max: club.budget, minOvr: 0 };
      const results = C().marketSearch({ pos: mk.pos || null, maxValue: mk.max || null, minOvr: mk.minOvr || null });
      const maxOpts = [1e6, 5e6, 10e6, 25e6, 50e6, 100e6, 300e6].map((v) => `<option value="${v}" ${mk.max === v ? 'selected' : ''}>${U.fmtMoney(v)}</option>`).join('') + `<option value="${club.budget}" ${mk.max === club.budget ? 'selected' : ''}>Meu orçamento (${U.fmtMoney(club.budget)})</option>`;
      return `<div class="card"><h3>Mercado <small class="muted">janela ${open ? 'aberta' : 'fechada'} · orçamento ${U.fmtMoney(club.budget)} · folha ${U.fmtMoney(FC.DB.wageBill(W, club))}/${U.fmtMoney(club.wageBudget)}</small></h3>
        ${open ? '' : '<p class="warn">A janela abre na pré-temporada (início) e no meio da temporada. Você pode pesquisar e planejar.</p>'}
        <div class="tac-row"><label>Posição<select id="mkPos"><option value="">Todas</option>${FC.POSITIONS.map((p) => `<option value="${p}" ${mk.pos === p ? 'selected' : ''}>${FC.POS_NAMES[p]}</option>`).join('')}</select></label>
        <label>Valor máximo<select id="mkMax">${maxOpts}</select></label>
        <label>Geral mínimo<select id="mkOvr">${[0, 60, 65, 70, 75, 80, 85].map((v) => `<option value="${v}" ${mk.minOvr === v ? 'selected' : ''}>${v || 'Qualquer'}</option>`).join('')}</select></label>
        <button class="btn small primary" data-act="mkSearch">Buscar</button></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Pos</th><th class="l">Jogadora</th><th>Idade</th><th>Geral</th><th class="l">Clube</th><th class="r">Valor</th><th></th></tr></thead><tbody>
        ${results.map((p) => { const c = p.clubId && W.clubs[p.clubId]; return `<tr><td><span class="pos-tag">${FC.POS_SHORT[p.pos]}</span></td><td class="l">${esc(p.name)}</td><td>${p.age}</td><td><b class="${ovrCls(p.ovr)}">${p.ovr}</b></td><td class="l">${c ? badge(c) + ' ' + esc(c.short) : 'Livre'}</td><td class="r">${U.fmtMoney(p.value)}</td><td><button class="btn small" data-act="bid" data-id="${p.id}" ${open ? '' : 'disabled'}>Proposta</button></td></tr>`; }).join('') || '<tr><td colspan="7" class="muted">Nenhuma jogadora encontrada com esses filtros.</td></tr>'}
        </tbody></table></div></div>
        <div class="card"><h3>Propostas recebidas</h3>${saleOffers || '<p class="muted">Coloque jogadoras à venda pelo Elenco para receber propostas (somente com a janela aberta).</p>'}</div>`;
    },

    carreira() {
      const s = C().save, W = s.world, u = s.user;
      const troph = (u.trophies || []).map((t) => `<li><b>${esc(t.name)}</b> <small>${t.year}</small></li>`).join('');
      const galBar = `<div class="card gal-bar"><button class="btn primary" data-act="trophyRoom">Galeria de troféus 3D</button><button class="btn" data-act="awardsList">Premiações mundiais</button><button class="btn" data-act="clubGallery">Galeria do clube</button>
        <small class="muted">${(u.awards || []).length} prêmio(s) · ${(u.nominations || []).length} indicação(ões)</small></div>`;
      if (s.mode === 'player') {
        const p = C().userPlayer();
        const aw = u.awards.map((t) => `<li><b>${esc(t.name)}</b> <small>${t.year}</small></li>`).join('');
        return `${galBar}<div class="grid2"><div class="card"><h3>Títulos</h3><ul class="troph">${troph || '<li class="muted">Nenhum título ainda.</li>'}</ul></div>
          <div class="card"><h3>Prêmios individuais</h3><ul class="troph">${aw || '<li class="muted">Nenhum prêmio ainda.</li>'}</ul></div></div>
          <div class="card"><h3>Histórico</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Ano</th><th class="l">Clube</th><th>Jogos</th><th>Gols</th><th>Assist.</th><th>Nota</th><th>Geral</th></tr></thead><tbody>
            ${u.history.map((h) => `<tr><td>${h.year}</td><td class="l">${esc(h.club)}</td><td>${h.apps}</td><td>${h.goals}</td><td>${h.assists}</td><td>${String(h.avg).replace('.', ',')}</td><td>${h.ovr}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Sua primeira temporada está em andamento.</td></tr>'}
          </tbody></table></div>
          <div class="kv"><span>Total na carreira</span><b>${p.car.apps + p.s.apps} jogos · ${p.car.goals + p.s.goals} gols · ${p.car.assists + p.s.assists} assistências</b></div>
          <div class="kv"><span>Seleção</span><b>${u.calls} convocação(ões) · ${p.intl.caps} jogos · ${p.intl.goals} gols</b></div>
          ${p.age >= 33 ? '<button class="btn danger small" data-act="retire">Encerrar carreira</button>' : ''}</div>`;
      }
      const jobs = (u.jobOffers || []).map((id) => { const c = W.clubs[id]; return `<div class="offer">${badge(c)}<div><b>${esc(c.name)}</b><small>${esc(W.leagues[c.leagueId].name)}</small></div><button class="btn small primary" data-act="job" data-id="${id}">Aceitar</button></div>`; }).join('');
      return `${galBar}<div class="grid2"><div class="card"><h3>Títulos</h3><ul class="troph">${troph || '<li class="muted">Nenhum título ainda.</li>'}</ul></div>
        <div class="card"><h3>Propostas de emprego</h3>${jobs || '<p class="muted">Nenhuma no momento.</p>'}</div></div>
        <div class="card"><h3>Histórico</h3><div class="table-wrap"><table class="tbl"><thead><tr><th>Ano</th><th class="l">Clube</th><th>Pos.</th><th>V-E-D</th><th class="l">Objetivo</th></tr></thead><tbody>
        ${u.history.map((h) => `<tr><td>${h.year}</td><td class="l">${esc(h.club)}</td><td>${h.pos}º</td><td>${h.w}-${h.d}-${h.l}</td><td class="l">${esc(h.objective)} ${h.met ? '<span class="st ok">cumprido</span>' : '<span class="st inj">não cumprido</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Primeira temporada em andamento.</td></tr>'}
        </tbody></table></div></div>`;
    },

    opcoes() {
      return `<div class="card opts"><h3>Opções</h3>
        <button class="btn" data-act="save">Salvar agora</button>
        <button class="btn" data-act="settings">Configurações</button>
        <button class="btn" data-act="exportSave">Copiar backup da carreira</button>
        <button class="btn" data-act="importSave">Restaurar backup</button>
        <button class="btn" data-act="menu">Menu principal</button>
        <button class="btn danger" data-act="deleteCareer">Apagar carreira</button>
        <p class="muted">A carreira é salva automaticamente neste aparelho após cada rodada, contratação e configuração.</p></div>`;
    },

    fired() {
      const s = C().save, W = s.world;
      const jobs = (s.user.jobOffers || []).map((id) => { const c = W.clubs[id]; return `<div class="offer">${badge(c)}<div><b>${esc(c.name)}</b><small>${esc(W.leagues[c.leagueId].name)}</small></div><button class="btn small primary" data-act="job" data-id="${id}">Aceitar</button></div>`; }).join('');
      return `<div class="card"><h3>Você foi demitida</h3><p>A diretoria encerrou seu trabalho. Escolha uma das propostas abaixo para continuar a carreira.</p>${jobs || '<p class="muted">Nenhum clube fez proposta.</p>'}<button class="btn" data-act="newCareer">Começar nova carreira</button></div>`;
    }
  };

  // ---------- escalação: troca de jogadores ----------
  const Lineup = {
    // chaves: x<i> = titular na posição i, b<i> = reserva i, o<id> = fora dos relacionados
    swap(ka, kb) {
      const s = C().save, lu = s.user.lineup, W = s.world;
      const get = (k) => (k[0] === 'x' ? lu.xi[+k.slice(1)] : k[0] === 'b' ? lu.bench[+k.slice(1)] : +k.slice(1));
      const set = (k, id) => { if (k[0] === 'x') lu.xi[+k.slice(1)] = id; else if (k[0] === 'b') lu.bench[+k.slice(1)] = id; };
      const a = get(ka), b = get(kb);
      UI.selSlot = null;
      if (ka[0] === 'o' && kb[0] === 'o') { UI.refresh(); return; }
      const incoming = [ka[0] !== 'o' ? b : null, kb[0] !== 'o' ? a : null];
      for (const id of incoming) if (id && W.players[id] && !FC.DB.available(W.players[id])) { UI.toast(W.players[id].name + ' está indisponível.'); UI.refresh(); return; }
      set(ka, b); set(kb, a);
      C().validateLineup(); C().persist(); UI.refresh();
    }
  };

  // ---------- diálogos ----------
  const Dialogs = {
    player(id) {
      const s = C().save, W = s.world, p = W.players[id];
      if (!p) return;
      const mgr = s.mode === 'manager' && p.clubId === s.user.clubId;
      const keys = p.pos === 'GK' ? ['gk', 'pas', 'phy', 'pac'] : ['pac', 'sho', 'pas', 'dri', 'def', 'phy'];
      const instr = s.user.instructions ? (s.user.instructions[p.id] || '') : '';
      const listed = s.user.listed && s.user.listed.indexOf(p.id) >= 0;
      UI.modal(`<h2>${esc(p.name)}</h2><p class="muted">${FC.POS_NAMES[p.pos]} · ${p.age} anos · ${esc(natName(p.nat))} · geral <b>${p.ovr}</b> · potencial ${p.pot}</p>
        ${keys.map((k) => `<div class="attr"><span class="an">${FC.ATTR_NAMES[k]}</span>${bar(p.attrs[k], ovrCls(p.attrs[k]))}<b>${p.attrs[k]}</b></div>`).join('')}
        <div class="kv"><span>Contrato</span><b>até ${p.contract} · ${U.fmtMoney(p.wage)}/sem</b></div><div class="kv"><span>Valor</span><b>${U.fmtMoney(p.value)}</b></div>
        <div class="kv"><span>Temporada</span><b>${p.s.apps} jogos · ${p.s.goals} gols · ${p.s.assists} assist.</b></div>
        ${mgr ? `<label class="field">Instrução individual<select id="pInstr"><option value="">Padrão da posição</option><option value="def" ${instr === 'def' ? 'selected' : ''}>Ficar mais atrás</option><option value="att" ${instr === 'att' ? 'selected' : ''}>Apoiar o ataque</option><option value="run" ${instr === 'run' ? 'selected' : ''}>Infiltrar nas costas da defesa</option><option value="mark" ${instr === 'mark' ? 'selected' : ''}>Marcação individual</option></select></label>` : ''}
        <div class="mbtns">${mgr ? `<button class="btn" data-m="list">${listed ? 'Retirar da lista de venda' : 'Colocar à venda'}</button><button class="btn danger" data-m="release">Dispensar</button>` : ''}<button class="btn primary" data-m="close">Fechar</button></div>`, (a) => {
        if (mgr) { const v = $('#pInstr') && $('#pInstr').value; if (v !== undefined) { if (v) s.user.instructions[p.id] = v; else delete s.user.instructions[p.id]; } }
        if (a === 'close') { UI.closeModal(); C().persist(); UI.refresh(); }
        else if (a === 'list') { if (listed) s.user.listed = s.user.listed.filter((x) => x !== p.id); else s.user.listed.push(p.id); C().persist(); UI.closeModal(); UI.toast(listed ? 'Retirado da lista.' : 'Colocado à venda. Propostas chegam com a janela aberta.'); UI.refresh(); }
        else if (a === 'release') UI.confirm(`Dispensar ${p.name}? A rescisão custa ${U.fmtMoney(p.wage * 10)}.`, () => { UI.toast(C().releasePlayer(p.id)); UI.refresh(); });
      });
    },
    bid(id) {
      const W = C().save.world, p = W.players[id], club = C().userClub();
      const seller = p.clubId && W.clubs[p.clubId];
      const steps = seller ? [0.9, 1.0, 1.15, 1.3, 1.5, 1.8] : [0];
      UI.modal(`<h2>Proposta por ${esc(p.name)}</h2><p class="muted">${seller ? esc(seller.name) : 'Sem clube'} · valor ${U.fmtMoney(p.value)} · seu orçamento ${U.fmtMoney(club.budget)}</p>
        <div class="mbtns">${steps.map((k) => { const v = Math.round(p.value * k / 1e4) * 1e4; return `<button class="btn ${v > club.budget ? 'off' : ''}" data-m="${v}">${seller ? U.fmtMoney(v) : 'Oferecer contrato (sem taxa)'}</button>`; }).join('')}<button class="btn" data-m="cancel">Cancelar</button></div>`, (a) => {
        if (a === 'cancel') { UI.closeModal(); return; }
        const r = C().makeBid(p.id, +a);
        UI.closeModal(); UI.toast(r.msg, 3500); if (r.ok) UI.refresh();
      });
    },
    exportSave() {
      const txt = FC.Storage.exportCareer();
      UI.modal(`<h2>Backup da carreira</h2><p class="muted">Copie o texto abaixo e guarde em um lugar seguro (notas, e-mail). Para restaurar, use "Restaurar backup".</p><textarea class="code" readonly id="bkTxt">${esc(txt.slice(0, 200))}...</textarea><p class="muted">${Math.round(txt.length / 1024)} KB</p><div class="mbtns"><button class="btn primary" data-m="copy">Copiar</button><button class="btn" data-m="close">Fechar</button></div>`, (a) => {
        if (a === 'copy') { (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => UI.toast('Backup copiado.')).catch(() => UI.toast('Não foi possível copiar automaticamente neste navegador.')); }
        else UI.closeModal();
      });
    },
    importSave() {
      UI.modal(`<h2>Restaurar backup</h2><p class="muted">Cole o texto do backup. A carreira atual será substituída.</p><textarea class="code" id="imTxt" placeholder="Cole aqui"></textarea><div class="mbtns"><button class="btn primary" data-m="ok">Restaurar</button><button class="btn" data-m="close">Cancelar</button></div>`, (a) => {
        if (a === 'ok') {
          try { const save = FC.Storage.importCareer($('#imTxt').value); C().use(save); UI.closeModal(); UI.toast('Carreira restaurada.'); UI.tab = 'inicio'; UI.show('hub'); }
          catch (e) { UI.toast('Backup inválido.'); }
        } else UI.closeModal();
      });
    }
  };

  // ---------- fluxo de jogo ----------
  const Flow = {
    advance() {
      const c = C();
      c.clearSeasonEndPhase();
      const slot = c.slot();
      if (!slot) return;
      if (slot.t === 'END') {
        FC.App.busy('Encerrando a temporada...');
        setTimeout(() => { const out = c.endSeason(); FC.App.busy(false); UI.show('seasonEnd', out); }, 30);
        return;
      }
      const info = c.prepareMatch();
      if (info) { UI.show('prematch', info); return; }
      FC.App.busy('Simulando a semana...');
      setTimeout(() => {
        const rep = c.advanceNoMatch();
        FC.App.busy(false);
        if (rep.fired) { UI.refresh(); return; }
        UI.toast(rep.lines && rep.lines.length ? rep.lines.join(' ') : 'Semana concluída.', 3200);
        UI.refresh();
      }, 30);
    },

    simulate(info) {
      FC.App.busy('Simulando a partida...');
      setTimeout(() => { const rep = C().simulateUserMatch(info); FC.App.busy(false); UI.show('postmatch', { info, rep }); }, 30);
    },

    play3D(info, extra) {
      extra = extra || {};
      const c = C(), s = c.save;
      if (!FC.App.has3D) { UI.toast('Gráficos 3D indisponíveis neste aparelho. A partida será simulada.'); Flow.simulate(info); return; }
      let enter = 0, pre = null;
      if (s.mode === 'player' && info.status.code === 'bench') {
        enter = c.benchDecision();
        if (!enter) { UI.toast('A comissão técnica não colocou você em campo desta vez.', 3200); Flow.simulate(info); return; }
      }
      let startScore = [0, 0];
      if (enter) {
        const W = s.world;
        const sim = FC.QuickSim.match(W, FC.makeRng((Math.random() * 1e9) | 0), FC.DB.club(W, info.hid), FC.DB.club(W, info.aid), { homeLineup: info.lineups[0], awayLineup: info.lineups[1], neutral: info.neutral });
        pre = sim.events.filter((e) => e.min < enter && e.pid !== s.user.pid);
        pre.forEach((e) => { startScore[e.side]++; });
      }
      const teams = c.engineTeams(info, enter);
      if (extra.apply) extra.apply(teams);
      if (FC.View.leaveSetup) FC.View.leaveSetup();
      const mgr = s.mode === 'manager';
      UI.hide();
      if (enter) FC.UI.toast(`Você entra em campo aos ${enter}'!`, 3000);
      try { FC.Game.start({
        kind: 'career', teams, lineups: info.lineups, userSide: info.userSide, knockout: !!info.knockout, env: extra.env,
        human: { mode: mgr ? 'none' : 'player', side: info.userSide }, startMinute: enter, startScore,
        manageSide: mgr ? info.userSide : null, manualSubsSide: mgr ? info.userSide : null, allowTakeControl: mgr,
        camMode: mgr ? 0 : null,
        onTactics: mgr ? (f, t) => { const club = c.userClub(); club.tactics = Object.assign({}, t); } : null,
        onEnd: (res) => {
          if (pre) res.events = pre.concat(res.events);
          const rep = c.finishUserMatch(info, res);
          UI.show('postmatch', { info, rep, played: true });
        }
      }); } catch (e) {
        FC.App.reportError(e, 'iniciar partida 3D');
        try { FC.Game.cleanup(); } catch (er) { /* */ }
        UI.show('prematch', info);
        UI.toast('Não foi possível abrir a partida em 3D. Você pode simular o resultado.', 4000);
      }
    }
  };
  UI.Flow = Flow;

  // ---------- pré-jogo ----------
  Screens.prematch = {
    render(info) {
      const s = C().save, W = s.world;
      const h = FC.DB.club(W, info.hid), a = FC.DB.club(W, info.aid);
      const names = (lu) => lu.xi.map((id) => W.players[id]).filter(Boolean).map((p) => `<li class="${p.userControlled ? 'me-row' : ''}"><span class="pos-tag">${FC.POS_SHORT[p.pos]}</span>${esc(p.name)} <small>${p.ovr}</small></li>`).join('');
      let status = '', canPlay = true;
      if (s.mode === 'player') {
        const st = info.status;
        status = `<p class="status st-${st.code}">Sua situação: <b>${esc(st.text)}</b>${st.code === 'bench' ? ' — se a comissão técnica chamar, você entra no 2º tempo.' : ''}</p>`;
        canPlay = st.code === 'start' || st.code === 'bench';
      }
      return `${top(esc(info.comp) + ' · ' + esc(info.round), 'toHub')}
      <div class="prematch">
        <div class="pm-teams">
          <div class="pm-team">${badge(h, 'xl')}<b>${esc(h.name)}</b><small>${info.neutral ? 'Campo neutro' : 'Mandante · ' + esc(h.stadium || '')}</small><ol>${names(info.lineups[0])}</ol></div>
          <div class="pm-vs">x</div>
          <div class="pm-team">${badge(a, 'xl')}<b>${esc(a.name)}</b><small>Visitante</small><ol>${names(info.lineups[1])}</ol></div>
        </div>
        ${status}
        <div class="pm-actions">
          ${canPlay && FC.App.has3D ? `<button class="btn primary big" data-act="play">${s.mode === 'manager' ? 'Comandar a partida em 3D' : 'Jogar partida em 3D'}</button>` : ''}
          <button class="btn ${canPlay && FC.App.has3D ? '' : 'primary big'}" data-act="sim">${canPlay ? 'Simular resultado' : 'Avançar (você não joga)'}</button>
          ${s.mode === 'manager' ? '<button class="btn" data-act="lineup">Ajustar escalação</button>' : ''}
        </div>
      </div>`;
    },
    on: {
      play() { if (FC.MatchSetup && FC.App.has3D) FC.MatchSetup.open({ ctx: 'career', info: UI.params }); else Flow.play3D(UI.params); },
      sim() { Flow.simulate(UI.params); },
      lineup() { UI.tab = 'escalacao'; UI.show('hub'); }
    }
  };

  // ---------- pós-jogo ----------
  Screens.postmatch = {
    render(o) {
      const s = C().save, W = s.world, info = o.info, rep = o.rep, res = rep.res;
      const h = FC.DB.club(W, info.hid), a = FC.DB.club(W, info.aid);
      const goals = (side) => res.events.filter((e) => e.side === side && e.type === 'goal').map((e) => `<li>${e.min}' ${e.pid && W.players[e.pid] ? esc(W.players[e.pid].name) : 'Gol contra'}${e.assist && W.players[e.assist] ? ' <small>(' + esc(W.players[e.assist].name) + ')</small>' : ''}</li>`).join('');
      const pen = res.pen !== undefined && res.hg === res.ag ? `<p class="muted">Decisão por pênaltis: venceu ${esc((res.pen === 0 ? h : a).name)}${res.pens ? ' (' + res.pens.score[0] + ' x ' + res.pens.score[1] + ')' : ''}</p>` : '';
      let mine = '';
      if (s.mode === 'player' && rep.rating !== undefined) mine = `<div class="card me-post"><div><b>${String(rep.rating).replace('.', ',')}</b><small>sua nota</small></div><div><b>${rep.goals}</b><small>gols</small></div><div><b>${rep.assists}</b><small>assist.</small></div><div><b>+${rep.xp}</b><small>experiência</small></div></div>`;
      if (s.mode === 'manager') mine = `<div class="card me-post"><div><b>${s.user.confidence}%</b><small>confiança</small></div><div><b>${s.user.record.w}-${s.user.record.d}-${s.user.record.l}</b><small>V-E-D</small></div></div>`;
      return `${top('Fim de jogo', null)}
      <div class="postmatch">
        <div class="final">${badge(h, 'xl')}<div class="fs"><b>${res.hg} - ${res.ag}</b><small>${esc(info.comp)}</small></div>${badge(a, 'xl')}</div>
        ${pen}
        <div class="grid2"><ul class="goals">${goals(0) || '<li class="muted">—</li>'}</ul><ul class="goals r">${goals(1) || '<li class="muted">—</li>'}</ul></div>
        ${mine}
        ${rep.lines && rep.lines.length ? `<div class="card">${rep.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
        ${res.stats && res.stats.length ? `<div class="card">${UI.statsTable(res.stats)}</div>` : ''}
        <button class="btn primary big" data-act="toHub">Continuar</button>
      </div>`;
    }
  };

  // ---------- fim de temporada ----------
  Screens.seasonEnd = {
    render(out) {
      const s = C().save, W = s.world, sum = out.summary;
      const champs = Object.keys(sum.champions).map((lg) => `<li>${esc(W.leagues[lg].name)}: <b>${esc(W.clubs[sum.champions[lg]].name)}</b></li>`).join('');
      const craque = sum.awards.find((a) => a.type === 'craque');
      return `${top('Temporada ' + out.year + ' encerrada', null)}
      <div class="season-end">
        <div class="card big-num"><b>${out.pos}º</b><small>posição final em ${esc(W.leagues[out.league].name)}</small></div>
        ${out.lines.length ? `<div class="card">${out.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
        ${out.awards.length ? `<div class="card gold"><h3>Seus prêmios</h3><ul>${out.awards.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
        ${craque && W.players[craque.pid] ? `<div class="card"><h3>Craque do Ano</h3><p>${esc(W.players[craque.pid].name)}</p></div>` : ''}
        <div class="card"><h3>Campeões</h3><ul class="champs">${champs}</ul></div>
        ${s.mode === 'player' && s.user.offers.length ? '<p class="good-line">Você recebeu propostas para a próxima temporada. Veja em Transferências.</p>' : ''}
        ${s.mode === 'manager' && s.user.jobOffers && s.user.jobOffers.length ? '<p class="good-line">Há propostas de emprego na aba Carreira.</p>' : ''}
        <button class="btn primary big" data-act="go">Começar a temporada ${W.year}</button>
      </div>`;
    },
    on: { go() { UI.tab = C().save.mode === 'player' && C().save.user.offers.length ? 'transferencias' : 'inicio'; UI.show('hub'); } }
  };

  Screens.careerOver = {
    render() {
      const s = C().save, p = C().userPlayer(), u = s.user;
      return `${top('Fim da carreira', null)}<div class="season-end"><div class="card big-num"><b>${p.car.goals}</b><small>gols em ${p.car.apps} jogos</small></div>
        <div class="card"><h3>Títulos</h3><ul>${(u.trophies || []).map((t) => `<li>${esc(t.name)} ${t.year}</li>`).join('') || '<li class="muted">Nenhum</li>'}</ul></div>
        <div class="card"><h3>Prêmios</h3><ul>${u.awards.map((t) => `<li>${esc(t.name)} ${t.year}</li>`).join('') || '<li class="muted">Nenhum</li>'}</ul></div>
        <button class="btn primary big" data-act="newC">Nova carreira</button><button class="btn" data-act="toMenu">Menu principal</button></div>`;
    },
    on: { newC() { UI.show('mode'); } }
  };

  // ---------- partida rápida ----------
  Screens.quick = {
    render() {
      const W = UI.quickWorld = UI.quickWorld || FC.DB.createWorld(4242, 2026);
      const byRep = (lg) => W.leagues[lg].clubIds.slice().sort((x, y) => W.clubs[y].rep - W.clubs[x].rep);
      const L1 = W.leagues.ENG1 ? 'ENG1' : Object.keys(W.leagues)[0], L2 = W.leagues.ESP1 ? 'ESP1' : Object.keys(W.leagues)[1];
      const q = UI.quick = UI.quick || { seed: 4242, h: byRep(L1)[0], a: byRep(L2)[0], lh: L1, la: L2, mode: 'team', side: 0 };
      const lgOpts = (sel) => Object.values(W.leagues).filter((L) => !L.noLeague || true).map((L) => `<option value="${L.id}" ${L.id === sel ? 'selected' : ''}>${esc(L.name)}</option>`).join('');
      const clubOpts = (lg, sel) => W.leagues[lg].clubIds.map((id) => W.clubs[id]).sort((x, y) => y.rep - x.rep).map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)} (${Math.round(FC.Season.clubLevel(W, c))})</option>`).join('');
      const hc = W.clubs[q.h], ac = W.clubs[q.a];
      return `${top('Partida rápida', 'toMenu')}
      <div class="quick">
        <div class="card q-team">${badge(hc, 'xl')}<label>Liga<select data-chg="lh">${lgOpts(q.lh)}</select></label><label>Mandante<select data-chg="h">${clubOpts(q.lh, q.h)}</select></label></div>
        <div class="card q-team">${badge(ac, 'xl')}<label>Liga<select data-chg="la">${lgOpts(q.la)}</select></label><label>Visitante<select data-chg="a">${clubOpts(q.la, q.a)}</select></label></div>
        <div class="card"><div class="seg">${[['team', 'Controlar time'], ['none', 'Assistir']].map((m) => `<button class="seg-btn ${q.mode === m[0] ? 'sel' : ''}" data-act="mode" data-v="${m[0]}">${m[1]}</button>`).join('')}</div>
          ${q.mode === 'team' ? `<div class="seg">${[[0, 'Jogar com o mandante'], [1, 'Jogar com o visitante']].map((m) => `<button class="seg-btn ${q.side === m[0] ? 'sel' : ''}" data-act="side" data-v="${m[0]}">${m[1]}</button>`).join('')}</div>` : ''}
          <button class="btn primary big" data-act="go">Começar partida</button></div>
      </div>`;
    },
    on: {
      lh(el) { UI.quick.lh = el.value; UI.quick.h = UI.quickWorld.leagues[el.value].clubIds[0]; UI.refresh(); },
      la(el) { UI.quick.la = el.value; UI.quick.a = UI.quickWorld.leagues[el.value].clubIds[1]; UI.refresh(); },
      h(el) { UI.quick.h = el.value; UI.refresh(); },
      a(el) { UI.quick.a = el.value; UI.refresh(); },
      mode(el) { UI.quick.mode = el.dataset.v; UI.refresh(); },
      side(el) { UI.quick.side = +el.dataset.v; UI.refresh(); },
      go() {
        const q = UI.quick, W = UI.quickWorld;
        if (!FC.App.has3D) { UI.toast('Gráficos 3D indisponíveis neste aparelho. Toque em "Tentar novamente" reabrindo o jogo.'); return; }
        if (q.h === q.a) { UI.toast('Escolha clubes diferentes.'); return; }
        FC.DB.ensureSquad(W, q.h); FC.DB.ensureSquad(W, q.a);
        const lh = FC.DB.autoLineup(W, W.clubs[q.h]), la = FC.DB.autoLineup(W, W.clubs[q.a]);
        const teams = [C().matchTeam(q.h, lh, { world: W }), C().matchTeam(q.a, la, { world: W })];
        UI.hide();
        try { FC.Game.start({
          kind: 'quick', teams, lineups: [lh, la], userSide: q.side, human: { mode: q.mode, side: q.side },
          manageSide: q.mode === 'team' ? q.side : 0, manualSubsSide: q.mode === 'team' ? q.side : null, allowTakeControl: q.mode === 'none',
          onEnd: (res) => {
            const info = { hid: q.h, aid: q.a, comp: 'Amistoso', fx: { kind: 'friendly' } };
            UI.show('quickResult', { res, W, info });
          }
        }); } catch (e) { FC.App.reportError(e, 'iniciar partida 3D'); try { FC.Game.cleanup(); } catch (er) { /* */ } UI.show('quick'); }
      }
    }
  };

  Screens.quickResult = {
    render(o) {
      const { res, W } = o; const h = W.clubs[o.info.hid], a = W.clubs[o.info.aid];
      const goals = (side) => res.log.filter((e) => e.type === 'goal' && e.side === side).map((e) => `<li>${e.min}' ${esc(e.name || '')}${e.own ? ' (contra)' : ''}</li>`).join('');
      return `${top('Fim de jogo', null)}<div class="postmatch"><div class="final">${badge(h, 'xl')}<div class="fs"><b>${res.hg} - ${res.ag}</b><small>Amistoso</small></div>${badge(a, 'xl')}</div>
        <div class="grid2"><ul class="goals">${goals(0) || '<li class="muted">—</li>'}</ul><ul class="goals r">${goals(1) || '<li class="muted">—</li>'}</ul></div>
        <div class="card">${UI.statsTable(res.stats)}</div>
        <div class="pm-actions"><button class="btn primary big" data-act="again">Jogar de novo</button><button class="btn" data-act="toMenu">Menu principal</button></div></div>`;
    },
    on: { again() { if (FC.MatchSetup) FC.MatchSetup.open({ ctx: 'quick' }); else UI.show('quick'); } }
  };

  // ---------- configurações ----------
  Screens.settings = {
    render(p) {
      const s = FC.settings;
      const seg = (key, opts) => `<div class="seg">${opts.map((o) => `<button class="seg-btn ${s[key] === o[0] ? 'sel' : ''}" data-act="set" data-k="${key}" data-v='${JSON.stringify(o[0])}'>${o[1]}</button>`).join('')}</div>`;
      return `${top('Configurações', 'back')}
      <div class="settings">
        <div class="card"><h3>Gráficos</h3>
          <div class="set-row"><span>Qualidade</span>${seg('quality', [['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta'], ['ultra', 'Ultra']])}</div>
          <div class="set-row"><span>Quadros por segundo</span>${seg('fps', [[30, '30'], [60, '60']])}</div>
          <div class="set-row"><span>Mostrar FPS</span>${seg('fpsMeter', [[false, 'Não'], [true, 'Sim']])}</div>
          <div class="set-row"><span>Sombras</span>${seg('shadows', [[0, 'Desligadas'], [1, 'Simples'], [2, 'Realistas']])}</div>
          <div class="set-row"><span>Horário das partidas</span>${seg('timeOfDay', [['auto', 'Tarde → noite'], ['day', 'Dia'], ['night', 'Noite']])}</div>
          <p class="muted">Baixa: celulares simples (resolução cheia da tela pela metade, sem efeitos). Média: antialiasing e grama com detalhe. Alta: mais resolução, sombras realistas e cores de cinema. Ultra: resolução total e sombras mais finas (celulares fortes). A resolução se ajusta sozinha se o jogo ficar pesado, mas nunca fica borrada demais. Textura do gramado e antialiasing do Alto/Ultra valem por completo após reabrir o jogo.</p></div>
        <div class="card"><h3>Partida</h3>
          <div class="set-row"><span>Duração</span>${seg('matchMinutes', [[4, '4 min'], [6, '6 min'], [10, '10 min'], [16, '16 min']])}</div>
          <div class="set-row"><span>Dificuldade</span>${seg('difficulty', [[0, 'Fácil'], [1, 'Normal'], [2, 'Difícil']])}</div>
          <div class="set-row"><span>Câmera inicial</span>${seg('camera', [[0, 'Transmissão'], [1, 'Jogadora'], [2, 'Panorâmica'], [3, 'Dinâmica']])}</div>
          <div class="set-row"><span>Zoom da câmera</span>${seg('camZoom', [[0.85, 'Perto'], [1, 'Normal'], [1.2, 'Longe']])}</div>
          <div class="set-row"><span>Assistência de passe</span>${seg('passAssist', [[0, 'Manual'], [1, 'Semi'], [2, 'Total']])}</div>
          <div class="set-row"><span>Troca automática de jogadora</span>${seg('autoSwitch', [[true, 'Ligada'], [false, 'Desligada']])}</div>
          <div class="set-row"><span>Radar</span>${seg('radar', [[true, 'Mostrar'], [false, 'Ocultar']])}</div></div>
        <div class="card"><h3>Controles e som</h3>
          <div class="set-row"><span>Tamanho dos botões</span>${seg('controlsScale', [[0.85, 'Pequeno'], [1, 'Médio'], [1.18, 'Grande'], [1.32, 'Muito grande']])}</div>
          <div class="set-row"><span>Transparência dos controles</span>${seg('controlsOpacity', [[0.45, 'Bem transparente'], [0.65, 'Média'], [0.8, 'Leve'], [1, 'Opaco']])}</div>
          <div class="set-row"><span>Zona morta do joystick</span>${seg('joyDead', [[0.06, 'Pequena'], [0.12, 'Média'], [0.2, 'Grande']])}</div>
          <div class="set-row"><span>Sensibilidade do joystick</span>${seg('joySens', [[0.8, 'Baixa (precisa)'], [1, 'Média'], [1.25, 'Alta (rápida)']])}</div>
          <div class="set-row"><span>Posição e tamanho dos botões</span><div class="seg"><button class="seg-btn" data-act="editCtl">Personalizar</button>${s.ctlLayout && Object.keys(s.ctlLayout).length ? '<button class="seg-btn" data-act="resetCtl">Restaurar padrão</button>' : ''}</div></div>
          <div class="set-row"><span>Vibração</span>${seg('vibrate', [[true, 'Ligada'], [false, 'Desligada']])}</div>
          <div class="set-row"><span>Volume</span>${seg('sound', [[0, 'Mudo'], [0.35, 'Baixo'], [0.7, 'Médio'], [1, 'Alto']])}</div>
          <p class="muted">Assistência de passe: Manual = a bola vai exatamente para onde o joystick aponta; Semi = escolhe o companheiro naquela direção; Total = escolhe a melhor companheira livre. Controles: os botões da direita mudam sozinhos — ATAQUE (chute, passe, enfiada, cruzar/lançar, drible, correr) quando seu time tem a bola e DEFESA (desarme, pressionar, cobertura, carrinho, trocar, correr) quando o adversário tem. Segure CHUTE ou PASSE para mais força (o anel mostra a força); toque rápido em DRIBLE faz finta/corte/pedalada conforme o marcador e segurar faz arrancada; PRESSIONAR e COBERTURA funcionam enquanto segura. Teclado: WASD/setas mover · Shift correr · K chute/desarme · J passe/pressionar · O enfiada/cobertura · L cruzar/carrinho · U drible/trocar · C câmera · P pausa</p></div>
      </div>`;
    },
    on: {
      back() { UI.show(UI.params.back === 'hub' && C().save ? 'hub' : 'menu'); },
      editCtl() { FC.Controls.show(false); FC.Controls.editLayout((saved) => { if (saved) UI.toast('Controles salvos.'); UI.refresh(); }); },
      resetCtl() { FC.settings.ctlLayout = {}; FC.Storage.saveSettings(FC.settings); FC.Controls.applyLayout(); UI.toast('Controles no lugar padrão.'); UI.refresh(); },
      set(el) {
        const k = el.dataset.k, v = JSON.parse(el.dataset.v);
        FC.settings[k] = v;
        FC.Storage.saveSettings(FC.settings);
        if (k === 'quality' || k === 'shadows') FC.View.applyQuality(FC.settings);
        if (k === 'sound') FC.Audio.setVolume(v);
        if (k === 'camera') FC.View.camMode = v;
        UI.refresh();
      }
    }
  };

  FC.UI = UI;
  FC.Screens = Screens;
  FC.Tabs = Tabs;
  FC.UIkit = { badge, stars, bar, ovrCls, top, natName, leagueStars, $, C, Dialogs };
  UI.tabsPlayer = TABS_PLAYER; UI.tabsManager = TABS_MANAGER;
})(window.FC = window.FC || {});
