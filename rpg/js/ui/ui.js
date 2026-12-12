// Interface em HTML: telas, HUD, minimapa, menus, dialogos, lojas e ferreiro.
RPG.UI = (() => {
  const $ = (id) => document.getElementById(id);
  const U = RPG.util;
  let menuOpen = null, dialogOpen = false, shopOpen = false, deathOpen = false, typing = null, onAdvance = null;
  let titleKeys = null, hudT = 0, mmT = 0, mmBase = null, bigBase = null, bossEnemy = null, selChar = 'hero', paradeTimer = null;
  const portrait = (id) => {
    if (id === 'player') id = RPG.state.charId;
    if (RPG.PORTRAIT_DATA[id]) return RPG.PORTRAIT_DATA[id];
    if (RPG.NPC_PORTRAIT && RPG.NPC_PORTRAIT[id]) return RPG.NPC_PORTRAIT[id]; // rosto recortado da folha original
    return RPG.Textures.npcPortrait(id);
  };
  // desenha um quadro do atlas recortado num canvas (titulo e selecao)
  const imgCache = {};
  function sheetImg(id) { if (!imgCache[id]) { imgCache[id] = new Image(); imgCache[id].src = RPG.SPRITE_DATA[id]; } return imgCache[id]; }
  function spriteCss(el, id, frame, scale) {
    const L = RPG.SPRITE_LAYOUT, f = L.frames[id][frame]; if (!f) return;
    if (el.tagName !== 'CANVAS') return;
    // desenha na densidade real da tela (sem borrar no celular); o tamanho em CSS continua o mesmo
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.round(L.cellW * scale), h = Math.round(L.cellH * scale), k = scale * dpr;
    if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); el.style.width = w + 'px'; el.style.height = h + 'px'; }
    const g = el.getContext('2d'), im = sheetImg(id); g.clearRect(0, 0, el.width, el.height);
    if (!im.complete) { im.onload = () => spriteCss(el, id, frame, scale); return; }
    const pixel = RPG.CHARACTERS[id] && RPG.CHARACTERS[id].pixelArt; // folha de pixel art (Lumi): ampliar sem suavizar
    g.imageSmoothingEnabled = !(pixel && k >= 1.9); g.imageSmoothingQuality = 'high';
    g.drawImage(im, f[0], f[1], f[2], f[3], f[4] * k, f[5] * k, f[2] * k, f[3] * k);
  }
  const animSeq = (id, name, dir) => RPG.animFrames(name, dir === 'b' ? 'up' : dir === 's' ? 'right' : 'down', id) || RPG.animFrames('idle', 'down', id);

  function toggleFs() {
    try { const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen; const r = !document.fullscreenElement ? f && f.call(el) : document.exitFullscreen(); if (r && r.catch) r.catch(() => toast('Tela cheia indisponível aqui.', 'warn')); } catch (e) { toast('Tela cheia indisponível aqui.', 'warn'); }
  }
  // ================= TELAS =================
  function loading(p, msg) { $('loadfill').style.width = Math.round(p * 100) + '%'; if (msg) $('loadmsg').textContent = msg; }
  // efeito ao pressionar os botoes do menu: onda de luz + leve atraso para o efeito aparecer
  function pressFx(btn, ev, go) {
    if (btn.disabled) return;
    const r = btn.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, sp = document.createElement('span');
    sp.className = 'ripple'; sp.style.width = sp.style.height = d + 'px';
    sp.style.left = ((ev && ev.clientX ? ev.clientX : r.left + r.width / 2) - r.left) + 'px'; sp.style.top = ((ev && ev.clientY ? ev.clientY : r.top + r.height / 2) - r.top) + 'px';
    btn.appendChild(sp); btn.classList.add('press'); setTimeout(() => { sp.remove(); btn.classList.remove('press'); }, 560);
    RPG.Audio.init(); RPG.Audio.sfx('click'); setTimeout(go, 170);
  }
  function showTitle() {
    $('loading').classList.add('hidden'); $('title').classList.remove('hidden');
    RPG.TitleBG.start($('titlebg'));
    // um unico heroi parado de costas no alto da colina nevada, olhando o vale (o ultimo personagem salvo)
    const latest = RPG.Save.latest(), m = latest && RPG.Save.meta(latest);
    const par = $('parade'); par.innerHTML = '';
    const hid = m && RPG.CHARACTERS[m.char] ? m.char : 'hero';
    const sc = Math.max(0.4, Math.min(1.3, window.innerHeight / 700));
    const d = document.createElement('canvas'); par.appendChild(d); par.title = RPG.CHARACTERS[hid].name;
    const e = { act: null, f: 0 };
    par.onclick = () => { if (e.act) return; e.act = [].concat(animSeq(hid, 'attack1', 'b'), animSeq(hid, 'attack2', 'b')); e.f = 0; RPG.Audio.init(); RPG.Audio.sfx('swing'); };
    const tick = () => {
      e.f++;
      if (e.act) { if (e.f >= e.act.length) { e.act = null; e.f = 0; } else { spriteCss(d, hid, e.act[e.f], sc); return; } }
      const seq = animSeq(hid, 'idle', 'b'); spriteCss(d, hid, seq[Math.floor(e.f / 3) % seq.length], sc);
    };
    tick(); clearInterval(paradeTimer); paradeTimer = setInterval(tick, 90);
    // menu em texto, com seta na opcao escolhida (mouse, toque ou teclado)
    const items = [...$('titlemenu').querySelectorAll('.mi')];
    const isApp = !!window.AndroidApp;
    $('btn-exit').style.display = isApp ? '' : 'none';
    $('btn-continue').disabled = !latest;
    $('cont-info').textContent = m ? `${RPG.CHARACTERS[m.char] ? RPG.CHARACTERS[m.char].name : ''} • Nv ${m.level} • Dia ${m.day}` : '';
    const vis = () => items.filter((b) => b.style.display !== 'none' && !b.disabled);
    const select = (b) => { items.forEach((x) => x.classList.toggle('sel', x === b)); };
    items.forEach((b, i) => {
      b.style.animationDelay = (0.45 + i * 0.08) + 's';
      b.onpointerenter = () => { if (!b.disabled) { select(b); } };
    });
    select(vis()[0]);
    const go = (b, fn) => (ev) => { select(b); RPG.Audio.init(); RPG.Audio.sfx('click'); b.classList.add('press'); setTimeout(() => { b.classList.remove('press'); fn(); }, 160); };
    $('btn-continue').onclick = go($('btn-continue'), () => { const st = RPG.Save.load(latest); if (st) startGame(st); });
    $('btn-new').onclick = go($('btn-new'), showSelect);
    $('btn-load').onclick = go($('btn-load'), openLoadList);
    $('btn-settings').onclick = go($('btn-settings'), openSettings);
    $('btn-about').onclick = go($('btn-about'), openAbout);
    $('btn-exit').onclick = go($('btn-exit'), () => { try { window.AndroidApp.exit(); } catch (err) { /* navegador: nada */ } });
    $('btn-fs').onclick = toggleFs;
    // teclado no titulo: setas/W/S escolhem, Enter/Espaco confirma
    if (!titleKeys) {
      titleKeys = (ev) => {
        if ($('title').classList.contains('hidden') || !$('settings').classList.contains('hidden') || !$('loadlist').classList.contains('hidden') || !$('about').classList.contains('hidden')) return;
        const v = vis(), cur = v.findIndex((b) => b.classList.contains('sel'));
        if (['ArrowDown', 's', 'S'].includes(ev.key)) { select(v[(cur + 1) % v.length]); ev.preventDefault(); }
        else if (['ArrowUp', 'w', 'W'].includes(ev.key)) { select(v[(cur - 1 + v.length) % v.length]); ev.preventDefault(); }
        else if (ev.key === 'Enter' || ev.key === ' ') { const b = v[cur]; if (b) { b.click(); ev.preventDefault(); } }
      };
      document.addEventListener('keydown', titleKeys);
    }
    document.addEventListener('pointerdown', () => { RPG.Audio.init(); if (!RPG.scene) RPG.Audio.music('title'); }, { once: true });
  }
  // tela "Sobre": o que e o jogo e os creditos
  function openAbout() {
    const box = $('about'); box.classList.remove('hidden');
    box.innerHTML = `<div class="win" style="height:auto;max-height:90%"><div class="head"><span class="tab on">Sobre</span><button class="x">✕</button></div><div class="body about">
      <h3>Crônicas de Aurora — A Sombra Sobre o Vale</h3>
      <p>RPG de ação 2D de fantasia medieval. Explore o Vale de Aurora, conheça os moradores, faça amizades e romances, enfrente monstros e descubra o que está por trás da sombra que caiu sobre o vale.</p>
      <p><b>Versão:</b> 0.3 — Capítulo 1 • romance e casamento, estações do ano, chuva, tempestade e neve.</p>
      <p><b>Feito com:</b> Phaser 3 (licença MIT) • fonte Cinzel (licença OFL) • músicas e efeitos sonoros sintetizados no próprio jogo.</p>
      <p style="opacity:.7;font-size:12px">Os saves ficam neste aparelho. Use o menu Sistema dentro do jogo para salvar em espaços manuais.</p>
    </div></div>`;
    const close = () => { box.classList.add('hidden'); RPG.Audio.sfx('close'); };
    box.querySelector('.x').onclick = close; box.onclick = (ev) => { if (ev.target === box) close(); };
  }
  // configuracoes a partir do titulo: graficos, audio, controles e jogo (mesmas opcoes do menu do jogo)
  function openSettings() {
    const S = RPG.Settings.data, box = $('settings'); box.classList.remove('hidden');
    const sel = (k, opts) => `<select data-s="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
    box.innerHTML = `<div class="win"><div class="head"><span class="tab on">Configurações</span><button class="x">✕</button></div><div class="body"><div class="setgrid">
      <h4>Gráficos</h4>
      <div class="setting">Qualidade ${sel('quality', [['auto', 'Automática'], ['high', 'Alta'], ['low', 'Leve (celular)']])}</div>
      <div class="setting">Shaders (luz e cor) ${sel('shaders', [['auto', 'Automático'], ['on', 'Ligados'], ['off', 'Desligados']])}</div>
      <div class="setting">Efeitos de clima ${sel('weatherFx', [['full', 'Completos'], ['low', 'Reduzidos'], ['off', 'Desligados']])}</div>
      <div class="setting">Tremor de tela <input type="checkbox" data-s="shake" ${S.shake ? 'checked' : ''}></div>
      <div class="setting">Mostrar FPS <input type="checkbox" data-s="showFps" ${S.showFps ? 'checked' : ''}></div>
      <div class="setting">Tela cheia <button class="btn small" id="set-fs">Alternar</button></div>
      <h4>Áudio</h4>
      <div class="setting">Música <input type="range" min="0" max="1" step="0.05" value="${S.music}" data-s="music"></div>
      <div class="setting">Efeitos <input type="range" min="0" max="1" step="0.05" value="${S.sfx}" data-s="sfx"></div>
      <h4>Controles</h4>
      <div class="setting">Controles de toque ${sel('touch', [['auto', 'Automático'], ['on', 'Sempre'], ['off', 'Desligado']])}</div>
      <div class="setting">Velocidade do texto ${sel('textSpeed', [['1', 'Lenta'], ['2', 'Normal'], ['3', 'Rápida']])}</div>
      <div class="setting">Salvamento automático <input type="checkbox" data-s="autosave" ${S.autosave ? 'checked' : ''}></div>
      <p style="grid-column:1/-1;font-size:11px;opacity:.65;margin:4px 0 0">Teclado: WASD/setas mover • Shift correr • J/Espaço atacar • K especial • L esquivar • F defender • E interagir • 1/2 habilidades • Q poção • I inventário • U missões • M mapa • Esc menu. No celular: joystick à esquerda e botões de ação à direita.</p>
      <p id="set-note" style="grid-column:1/-1;font-size:12px;color:var(--gold);margin:2px 0 0"></p>
    </div></div></div>`;
    const close = () => { box.classList.add('hidden'); RPG.Audio.sfx('close'); };
    box.querySelector('.x').onclick = close; box.onclick = (e) => { if (e.target === box) close(); };
    box.querySelectorAll('select[data-s]').forEach((el) => { el.value = String(S[el.dataset.s]); el.onchange = () => { S[el.dataset.s] = el.dataset.s === 'textSpeed' ? parseInt(el.value, 10) : el.value; RPG.Settings.save(); if (el.dataset.s === 'quality') $('set-note').textContent = 'A qualidade gráfica é aplicada ao recarregar o jogo.'; }; });
    box.querySelectorAll('input[type=range]').forEach((el) => el.oninput = () => { S[el.dataset.s] = parseFloat(el.value); RPG.Settings.save(); RPG.Audio.init(); RPG.events.emit('settings'); });
    box.querySelectorAll('input[type=checkbox]').forEach((el) => el.onchange = () => { S[el.dataset.s] = el.checked; RPG.Settings.save(); });
    $('set-fs').onclick = toggleFs;
  }
  function openLoadList() {
    const box = $('loadlist'); box.classList.remove('hidden');
    box.innerHTML = '<div class="win" style="height:auto;max-height:90%"><div class="head"><span class="tab on">Carregar jogo</span><button class="x">✕</button></div><div class="body saves"></div></div>';
    box.querySelector('.x').onclick = () => box.classList.add('hidden');
    const b = box.querySelector('.body');
    for (const s of RPG.Save.slots) {
      const m = RPG.Save.meta(s); const row = document.createElement('div'); row.className = 's';
      row.innerHTML = `<span><b>${s === 'auto' ? 'Automático' : 'Espaço ' + s}</b><br>${m ? `${RPG.CHARACTERS[m.char].name} • Nv ${m.level} • Dia ${m.day} • ${new Date(m.when).toLocaleString('pt-BR')}` : '<i>vazio</i>'}</span>`;
      if (m) { const btn = document.createElement('button'); btn.className = 'btn small gold'; btn.textContent = 'Carregar'; btn.onclick = () => { const st = RPG.Save.load(s); if (st) { box.classList.add('hidden'); startGame(st); } }; row.appendChild(btn); }
      b.appendChild(row);
    }
  }
  function showSelect() {
    $('title').classList.add('hidden'); $('select').classList.remove('hidden');
    const wrap = $('chars'); wrap.innerHTML = '';
    for (const id of RPG.CHAR_ORDER) {
      const c = RPG.CHARACTERS[id], el = document.createElement('div');
      el.className = 'card' + (id === selChar ? ' sel' : '');
      el.innerHTML = `<div class="face" style="background-image:url(${RPG.PORTRAIT_DATA[id]})"></div><div class="nm">${c.name}</div><div class="tt">${c.title}</div>`;
      el.onclick = () => { selChar = id; RPG.Audio.sfx('click'); wrap.querySelectorAll('.card').forEach((x) => x.classList.remove('sel')); el.classList.add('sel'); detail(); };
      wrap.appendChild(el);
    }
    detail();
    $('btn-start').onclick = () => { RPG.Audio.sfx('quest'); startGame(RPG.newState(selChar)); };
    $('btn-back').onclick = () => { $('select').classList.add('hidden'); showTitle(); };
  }
  let detailTimer;
  function detail() {
    const c = RPG.CHARACTERS[selChar], b = c.base;
    const max = { hp: 140, atk: 16, def: 11, spd: 125, energy: 130 };
    const row = (n, k) => `<div class="stat-row"><span>${n}</span><span class="b"><i style="width:${Math.round(b[k] / max[k] * 100)}%"></i></span><span>${b[k]}</span></div>`;
    $('detail').innerHTML = `<canvas class="anim" id="selanim"></canvas><div><h3>${c.name} <small style="font-size:13px;color:#cdb8f0">— ${c.title}</small></h3><p>${c.desc}</p>
      <div class="tag">Especial: ${c.special.name}</div><div class="tag">${c.passive}</div><p style="font-size:12px;opacity:.75">${c.special.desc}</p>
      ${row('Vida', 'hp')}${row('Força', 'atk')}${row('Defesa', 'def')}${row('Velocid.', 'spd')}${row('Energia', 'energy')}</div>`;
    const el = $('selanim'); let f = 0; const A = (n, d) => animSeq(selChar, n, d);
    const seq = [].concat(A('idle', 'f'), A('idle', 'f'), A('walk', 's'), A('walk', 's'), A('attack1', 's'), A('attack2', 's'), A('attack3', 's'), A('idle', 's'), A('special', 'f'), A('idle', 'f'), A('run', 'f'), A('run', 'f'));
    clearInterval(detailTimer); const tick = () => { spriteCss(el, selChar, seq[f++ % seq.length], 0.66); }; tick(); detailTimer = setInterval(tick, 95);
  }
  function startGame(state) {
    clearInterval(paradeTimer); clearInterval(detailTimer);
    $('settings').classList.add('hidden');
    RPG.state = state; RPG.state.charId = state.charId;
    ['title', 'select', 'loadlist'].forEach((i) => $(i).classList.add('hidden'));
    RPG.Audio.init();
    if (RPG.game.scene.isActive('World')) RPG.game.scene.stop('World');
    RPG.game.scene.start('World');
  }
  function enterGame() {
    $('hud').classList.remove('hidden');
    const touch = RPG.Input.isTouch();
    document.body.classList.toggle('touch-on', touch);
    $('touch').classList.toggle('hidden', !touch);
    if (touch && !RPG.Input._touchSetup) { RPG.Input.setupTouch(); RPG.Input._touchSetup = true; }
    $('hportrait').style.backgroundImage = `url(${RPG.PORTRAIT_DATA[RPG.state.charId]})`;
    buildMinimapBase();
    if (!RPG.state.flags.intro) { RPG.state.flags.intro = 1; setTimeout(() => banner('Vale de Aurora', 'Capítulo 1 — A Sombra sobre Aurora'), 600); }
  }

  // ================= HUD =================
  function hudUpdate(scene) {
    const now = performance.now();
    if (now - hudT < 90) return; hudT = now;
    const s = RPG.state, st = scene.player.stats;
    $('hp').style.width = (s.hp / st.maxHp * 100) + '%'; $('hplag').style.width = (s.hp / st.maxHp * 100) + '%';
    $('hpt').textContent = `${Math.ceil(s.hp)} / ${st.maxHp}`;
    $('en').style.width = (s.energy / st.maxEnergy * 100) + '%'; $('ent').textContent = `${Math.floor(s.energy)} / ${st.maxEnergy}`;
    $('xp').style.width = (s.xp / RPG.Prog.xpFor(s.level) * 100) + '%';
    $('hlv').textContent = s.level; $('hgold').textContent = `◉ ${s.gold}`;
    const C = RPG.Calendar.now(), wIcon = RPG.Weather.icon();
    $('clock').textContent = `${RPG.Calendar.ICON[C.season]} ${C.name} ${C.dos} • ${U.fmtTime(s.time)} ${scene.ambient.isNight() && wIcon === '☀' ? '☾' : wIcon}`;
    $('clock').title = `Dia ${s.day} • Ano ${C.year} • ${RPG.Weather.label()}`;
    if ((s.statPoints || s.skillPoints) && !$('hpoints')) { const b = document.createElement('div'); b.id = 'hpoints'; b.className = 'gold'; $('hbars').appendChild(b); }
    if ($('hpoints')) { const on = !!(s.statPoints || s.skillPoints); $('hpoints').textContent = on ? `✦ Pontos para distribuir (menu)` : ''; $('hud').classList.toggle('pts', on); }
    // rastreador de missao
    const tq = s.tracked && RPG.Quests.isActive(s.tracked) ? s.tracked : defaultTracked();
    const romT = RPG.Romance ? RPG.Romance.trackerText() : '';
    if (romT && !tq) { $('tracker').innerHTML = `<div class="romt">${romT}</div>`; $('tracker').classList.remove('hidden'); }
    else if (tq) {
      const step = RPG.Quests.curStep(tq);
      let objs = ''; if (step) step.obj.forEach((o, i) => { const t = RPG.Quests.objText(tq, i); if (t) objs += `<div class="o">• ${t}</div>`; });
      const timer = s.timer ? `<div class="t">⏱ ${Math.max(0, Math.ceil(s.timer.end - s.playtime))}s</div>` : '';
      $('tracker').innerHTML = (romT ? `<div class="romt">${romT}</div>` : '') + `<b>${RPG.Quests.title(tq)}</b>${step ? RPG.Quests.fmt(step.desc, tq) : ''}${objs}${timer}`;
      $('tracker').classList.remove('hidden');
    } else $('tracker').classList.add('hidden');
    // chefe
    if (bossEnemy && !bossEnemy.dead) { $('bossbar').classList.remove('hidden'); $('bossn').textContent = bossEnemy.def.name; $('bossf').style.width = Math.max(0, bossEnemy.hp / bossEnemy.maxHp * 100) + '%'; }
    else $('bossbar').classList.add('hidden');
    // recargas das habilidades
    const p = scene.player, act = RPG.Prog.activeSkills();
    const setCd = (el, ms, total) => { if (el) el.style.setProperty('--p', ms > 0 ? Math.round(ms / total * 100) + '%' : '0%'); };
    setCd($('cd-special'), p.cds.special || 0, 900);
    ['skill1', 'skill2'].forEach((k, i) => { const el = $('b-' + k); if (!el) return; const id = act[i]; el.style.opacity = id ? 1 : 0.35; el.querySelector('.ic').textContent = id ? { whirl: '🌀', warcry: '🛡', spiritwave: '✴' }[id] : '·'; setCd(el.querySelector('.cd'), id ? p.cds[id] || 0 : 0, id ? RPG.ACTIVE_SKILLS[id].cd * 1000 : 1); });
    $('b-special').style.opacity = s.energy >= st.specialCost ? 1 : 0.5;
    if (now - mmT > 250) { mmT = now; drawMinimap(scene); }
    if (RPG.Settings.data.showFps) $('fps').textContent = Math.round(RPG.game.loop.actualFps) + ' fps';
  }
  function setPrompt(label) {
    const el = $('prompt');
    if (!label) { el.classList.add('hidden'); $('b-interact') && $('b-interact').classList.add('off'); return; }
    el.classList.remove('hidden'); el.innerHTML = `<kbd>${RPG.Input.isTouch() ? '✋' : 'E'}</kbd>${label}`;
    $('b-interact') && $('b-interact').classList.remove('off');
  }
  function toast(text, kind = '', item) {
    const el = document.createElement('div'); el.className = 'toast ' + kind;
    el.innerHTML = (item ? `<img src="${RPG.Textures.itemIcon(item)}">` : '') + U.esc(text);
    const box = $('toasts'); box.appendChild(el); while (box.children.length > 5) box.firstChild.remove();
    setTimeout(() => el.remove(), 3100);
  }
  function banner(t1, t2) { const b = $('banner'); b.innerHTML = `${t2 ? `<div class="b2">${U.esc(t2)}</div>` : ''}<div class="b1">${U.esc(t1)}</div>`; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }

  // ================= MINIMAPA =================
  const TERCOL = ['#4f9a45', '#e6d29a', '#3f8ad0', '#7a5434', '#b48a5a', '#a8a4a0', '#7d7884'];
  function buildMinimapBase() {
    const w = RPG.world; if (mmBase) return;
    const c = document.createElement('canvas'); c.width = w.W * 3; c.height = w.H * 3; const g = c.getContext('2d');
    for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) { g.fillStyle = TERCOL[w.vget(x, y)]; g.fillRect(x * 3, y * 3, 3, 3); }
    for (const o of w.objects) {
      if (o.interior) continue;
      if (o.type.startsWith('tree')) { g.fillStyle = o.type === 'tree_autumn' ? '#a4552a' : '#2a5a32'; g.beginPath(); g.arc(o.x * 3, (o.y - 0.5) * 3, 2.2, 0, 7); g.fill(); }
      else if (/house|tavern|smithy|stable|barracks/.test(o.type)) { g.fillStyle = '#a0522d'; g.fillRect((o.x - o.w / 2) * 3, (o.y - o.h) * 3, o.w * 3, o.h * 3); }
      else if (o.type === 'castle') { g.fillStyle = '#5a6aa0'; g.fillRect(104 * 3, 19 * 3, 15 * 3, 8 * 3); }
      else if (/wall|tower|gate/.test(o.type)) { g.fillStyle = '#d0cbc4'; g.fillRect(Math.floor(o.x) * 3, (Math.floor(o.y) - 1) * 3, 3, 3); }
      else if (o.type === 'bridge_wood' || o.type === 'bridge_stone') { g.fillStyle = '#9a6a3e'; g.fillRect((o.x - 3.5) * 3, (o.y - 0.6) * 3, 21, 4); }
    }
    mmBase = c;
  }
  function drawMinimap(scene) {
    const cv = $('minimap'); const ctx = cv.getContext('2d'); const S = cv.width;
    const p = scene.player, tx = p.x / 48, ty = p.y / 48;
    ctx.fillStyle = '#1d1424'; ctx.fillRect(0, 0, S, S);
    ctx.save(); ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2, 0, 7); ctx.clip();
    if (scene.area === 'world') {
      const zoom = 2.2; // px de minimapa por tile
      const view = S / zoom;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(mmBase, (tx - view / 2) * 3, (ty - view / 2) * 3, view * 3, view * 3, 0, 0, S, S);
      const toM = (x, y) => [S / 2 + (x - tx) * zoom, S / 2 + (y - ty) * zoom];
      for (const n of scene.npcs) { if (n.hidden || n.areaOf(n.x) !== 'world') continue; const [mx, my] = toM(n.x / 48, n.y / 48); const mk = n.marker.text; ctx.fillStyle = mk === '!' ? '#ffd84d' : mk === '?' ? '#7dff9c' : n.isChar ? '#ff9ad5' : '#ffffff'; ctx.beginPath(); ctx.arc(mx, my, mk ? 3.5 : 2.2, 0, 7); ctx.fill(); }
      for (const e of scene.enemies) { if (e.dead || e.def.ai === 'dummy') continue; const [mx, my] = toM(e.x / 48, e.y / 48); ctx.fillStyle = e.boss ? '#ff2a2a' : '#ff6b6b'; ctx.fillRect(mx - 1.5, my - 1.5, 3, 3); }
      // objetivo rastreado
      const tgt = questTarget(); if (tgt) { let [mx, my] = toM(tgt[0], tgt[1]); const dx = mx - S / 2, dy = my - S / 2, d = Math.hypot(dx, dy); if (d > S / 2 - 8) { mx = S / 2 + dx / d * (S / 2 - 8); my = S / 2 + dy / d * (S / 2 - 8); } ctx.fillStyle = '#ffd24d'; ctx.strokeStyle = '#1d1424'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, my - 7); ctx.lineTo(mx + 5, my); ctx.lineTo(mx, my + 7); ctx.lineTo(mx - 5, my); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    } else {
      const I = RPG.world.interiors[scene.area]; if (I) {
        const z = Math.min(S / I.w, S / I.h) * 0.8; const ox = S / 2 - I.w * z / 2, oy = S / 2 - I.h * z / 2;
        for (let y = 0; y < I.h; y++) for (let x = 0; x < I.w; x++) { const t = RPG.world.itile[(I.y0 + y) * RPG.world.MW + I.x0 + x]; if (!t) continue; ctx.fillStyle = [0, '#9a6a3e', '#8a8590', '#2a1f2e', '#4a4252', '#231d2a', '#a02a3a', '#c9b48a', '#3a3244'][t]; ctx.fillRect(ox + x * z, oy + y * z, z + 0.5, z + 0.5); }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox + (tx - I.x0) * z, oy + (ty - I.y0) * z, 3, 0, 7); ctx.fill();
      }
    }
    // jogador
    if (scene.area === 'world') { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1d1424'; ctx.lineWidth = 2; ctx.beginPath(); const a = p.aim; ctx.moveTo(S / 2 + Math.cos(a) * 7, S / 2 + Math.sin(a) * 7); ctx.lineTo(S / 2 + Math.cos(a + 2.4) * 5, S / 2 + Math.sin(a + 2.4) * 5); ctx.lineTo(S / 2 + Math.cos(a - 2.4) * 5, S / 2 + Math.sin(a - 2.4) * 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  // sem missao escolhida: a principal tem prioridade
  function defaultTracked() { const a = RPG.Quests.activeList(), ord = ['main', 'npc', 'side', 'special', 'explore']; return a.sort((x, y) => ord.indexOf(RPG.QUESTS[x].cat) - ord.indexOf(RPG.QUESTS[y].cat))[0]; }
  // posicao (tiles) do objetivo atual, para setas no mapa
  function questTarget() {
    const rt = RPG.Romance && RPG.Romance.target(); if (rt) return rt;
    const s = RPG.state, id = s.tracked && RPG.Quests.isActive(s.tracked) ? s.tracked : defaultTracked();
    if (!id) return null; const step = RPG.Quests.curStep(id); if (!step) return null;
    for (let i = 0; i < step.obj.length; i++) {
      const o = step.obj[i]; if (RPG.Quests.st(id).prog[i] && o.type !== 'collect') continue;
      if (o.loc) { const L = RPG.world.LOC[o.loc]; return [L.x, L.y]; }
      if (o.npc) { const n = RPG.scene.npcById(RPG.resolveNpc(o.npc)); if (n) return toWorldPos(n.x / 48, n.y / 48); }
      if (o.type === 'kill') { const e = RPG.scene.enemies.find((q) => !q.dead && q.type === o.enemy && q.group); if (e) return [e.x / 48, e.y / 48]; }
      if (o.type === 'inspect') { const r = RPG.scene.objs.find((q) => q.def.inspect === o.id); if (r) return [r.def.x, r.def.y]; }
      if (o.type === 'chest') { const r = RPG.scene.objs.find((q) => q.def.chest === o.id); if (r) return [r.def.x, r.def.y]; }
      if (o.type === 'enter') { const I = RPG.world.interiors[o.interior]; return [I.door.x, I.door.y]; }
      if (o.type === 'collect') { const map = { cristal_sombrio: [44, 13], minerio_ferro: [64, 16], trigo: [86, 95], carta_perdida: [27.5, 99], erva_lua: [40, 75], cogumelo: [45, 60], presa_javali: [136, 76] }; if (map[o.item] && RPG.Inv.count(o.item) < o.n) return map[o.item]; }
      if (o.type === 'zone') { const L = { aurelia: [111, 44], vila: [102, 94], floresta: [45, 60], montanhas: [50, 14], ruinas: [14, 44], leste: [135, 80] }[o.zone]; if (L && !RPG.Quests.st(id).prog[i]) return L; }
    }
    return null;
  }
  // NPC dentro de interior: aponta para a porta
  function toWorldPos(x, y) { const a = RPG.world.areaAt(Math.floor(x), Math.floor(y)); if (a === 'world' || a === 'void') return [x, y]; const I = RPG.world.interiors[a]; return I && I.door ? [I.door.x, I.door.y] : [x, y]; }

  // ================= MENUS =================
  const TABS = [['inv', 'Inventário'], ['equip', 'Equipamento'], ['skills', 'Atributos e Habilidades'], ['quests', 'Diário de Missões'], ['rel', 'Relações'], ['map', 'Mapa'], ['system', 'Sistema']];
  let selItem = null;
  function openMenu(tab = 'inv') {
    if (dialogOpen || deathOpen) return;
    menuOpen = tab; RPG.Audio.sfx('open');
    const ov = $('menu'); ov.classList.remove('hidden');
    ov.innerHTML = `<div class="win"><div class="head">${TABS.map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}<button class="x">✕</button></div><div class="body" id="mbody"></div></div>`;
    ov.querySelectorAll('.tab').forEach((b) => b.onclick = () => { RPG.Audio.sfx('click'); openMenu(b.dataset.t); });
    ov.querySelector('.x').onclick = closeMenu;
    ov.onclick = (e) => { if (e.target === ov) closeMenu(); };
    ({ inv: tabInv, equip: tabEquip, skills: tabSkills, quests: tabQuests, rel: (el) => RPG.Romance.renderTab(el), map: tabMap, system: tabSystem })[tab]($('mbody'));
  }
  function closeMenu() { if (!menuOpen) return; menuOpen = null; $('menu').classList.add('hidden'); RPG.Audio.sfx('close'); RPG.Input.clear(); }
  function toggleMenu() { if (menuOpen) closeMenu(); else openMenu('inv'); }
  const TYPE_N = { weapon: 'Arma', armor: 'Armadura', acc: 'Acessório', potion: 'Consumível', material: 'Material', rare: 'Item raro', quest: 'Item de missão', gift: 'Presente' };
  function statLine(id) {
    const it = RPG.ITEMS[id], up = RPG.state.upgrades[id] || 0, parts = [];
    const n = { atk: 'Força', def: 'Defesa', spd: 'Velocidade', hp: 'Vida', energy: 'Energia', crit: 'Crítico %', heal: 'Cura', };
    for (const k in n) if (it[k]) parts.push(it[k] >= 9999 ? `${n[k]} total` : `${n[k]} ${it[k] > 0 ? '+' : ''}${k === 'heal' || k === 'crit' || it.type === 'potion' ? it[k] : Math.round(it[k] * (1 + up * 0.2) + ((k === 'atk' || k === 'def') ? up : 0))}`);
    return parts.join(' • ');
  }
  function tabInv(b) {
    const s = RPG.state, ids = Object.keys(s.inv).sort((a, c) => ['weapon', 'armor', 'acc', 'potion', 'gift', 'material', 'rare', 'quest'].indexOf(RPG.ITEMS[a].type) - ['weapon', 'armor', 'acc', 'potion', 'gift', 'material', 'rare', 'quest'].indexOf(RPG.ITEMS[c].type));
    if (!selItem || !s.inv[selItem]) selItem = ids[0];
    const eq = Object.values(s.equip);
    b.innerHTML = `<div class="cols"><div><div class="gold" style="margin-bottom:8px">◉ ${s.gold} moedas • ${ids.length} tipos de item</div><div class="grid">${ids.map((id) => `<div class="slot ${eq.includes(id) ? 'eq' : ''} ${id === selItem ? 'sel' : ''} ${RPG.ITEMS[id].rare ? 'rare' : ''}" data-id="${id}"><img src="${RPG.Textures.itemIcon(id)}"><span class="n">${s.inv[id]}</span></div>`).join('') || '<i>Inventário vazio.</i>'}</div></div><div class="info" id="iinfo"></div></div>`;
    b.querySelectorAll('.slot').forEach((el) => el.onclick = () => { selItem = el.dataset.id; RPG.Audio.sfx('click'); tabInv(b); });
    const inf = $('iinfo');
    if (selItem) {
      const it = RPG.ITEMS[selItem], up = s.upgrades[selItem];
      inf.innerHTML = `<img src="${RPG.Textures.itemIcon(selItem)}" style="width:56px;float:right"><h4>${it.name}${up ? ` +${up}` : ''}</h4><div class="ty">${TYPE_N[it.type]}${it.rare ? ' • Raro' : ''}</div><div class="st">${statLine(selItem)}</div><p>${it.desc}</p><div class="row" id="iact"></div>`;
      const act = $('iact');
      if (it.type === 'potion') { const btn = mk('Usar', 'gold', () => { RPG.Inv.use(selItem); tabInv(b); }); act.appendChild(btn); }
      if (['weapon', 'armor', 'acc'].includes(it.type)) act.appendChild(mk(eq.includes(selItem) ? 'Desequipar' : 'Equipar', 'gold', () => { RPG.Inv.equip(selItem); tabInv(b); }));
    } else inf.innerHTML = '<i>Selecione um item.</i>';
  }
  function mk(text, cls, fn) { const b = document.createElement('button'); b.className = 'btn small ' + (cls || ''); b.textContent = text; b.onclick = fn; return b; }
  function tabEquip(b) {
    const s = RPG.state, st = RPG.Prog.stats();
    const slot = (k, n) => { const id = s.equip[k]; return `<div class="slot ${id ? 'eq' : ''}" data-k="${k}">${id ? `<img src="${RPG.Textures.itemIcon(id)}"><b>${RPG.ITEMS[id].name}${s.upgrades[id] ? ' +' + s.upgrades[id] : ''}</b>` : `<span style="opacity:.6">${n}<br>(vazio)</span>`}</div>`; };
    const list = Object.keys(s.inv).filter((id) => ['weapon', 'armor', 'acc'].includes(RPG.ITEMS[id].type));
    b.innerHTML = `<div class="eqslots">${slot('weapon', 'Arma')}${slot('armor', 'Armadura')}${slot('acc', 'Acessório')}</div>
      <div class="cols"><div><h4 style="margin:0 0 6px;color:var(--gold)">Equipamentos na mochila</h4>${list.map((id) => `<div class="li"><img src="${RPG.Textures.itemIcon(id)}"><span>${RPG.ITEMS[id].name}${s.upgrades[id] ? ' +' + s.upgrades[id] : ''}<small>${TYPE_N[RPG.ITEMS[id].type]} • ${statLine(id)}</small></span><button class="btn small ${Object.values(s.equip).includes(id) ? '' : 'gold'}" data-id="${id}">${Object.values(s.equip).includes(id) ? 'Remover' : 'Equipar'}</button></div>`).join('') || '<i>Nenhum equipamento.</i>'}</div>
      <div class="info"><h4>${RPG.CHARACTERS[s.charId].name} — Nível ${s.level}</h4>
      <div class="st">Vida ${st.maxHp} • Energia ${st.maxEnergy}<br>Força ${st.atk} • Defesa ${st.def}<br>Velocidade ${st.spd} • Crítico ${Math.round(st.crit * 100)}%</div>
      <p style="font-size:12px">Especial: <b>${RPG.CHARACTERS[s.charId].special.name}</b> (${st.specialCost} energia)<br>${RPG.CHARACTERS[s.charId].passive}</p>
      <p style="font-size:12px;opacity:.7">Aprimoramentos são feitos com Bruno, o ferreiro de Aurélia.</p></div></div>`;
    b.querySelectorAll('button[data-id]').forEach((el) => el.onclick = () => { RPG.Inv.equip(el.dataset.id); tabEquip(b); });
  }
  function tabSkills(b) {
    const s = RPG.state, ch = RPG.CHARACTERS[s.charId];
    const A = [['str', 'Força', 'Aumenta o dano dos ataques.'], ['def', 'Defesa', 'Reduz dano e aumenta a vida.'], ['spd', 'Velocidade', 'Movimento mais rápido e mais crítico.'], ['energy', 'Energia', 'Mais energia e regeneração.']];
    b.innerHTML = `<div class="cols" style="grid-template-columns:280px 1fr"><div class="attrs"><h4 style="margin:0 0 8px;color:var(--gold)">Atributos — ${s.statPoints} ponto(s)</h4>${A.map(([k, n, d]) => `<div class="a"><span>${n}<small>${d}</small></span><b>${s.attrs[k]}</b><button class="btn small gold" data-a="${k}" ${s.statPoints ? '' : 'disabled'}>+</button></div>`).join('')}
      <p style="font-size:12px;opacity:.7">Cada nível dá 3 pontos de atributo e 1 ponto de habilidade.</p></div>
      <div><h4 style="margin:0 0 8px;color:var(--gold)">Árvore de Habilidades — ${s.skillPoints} ponto(s)</h4><div class="tree">${RPG.SKILL_TREE.map((br) => `<div class="branch"><h5 style="color:${br.color}">${br.own ? ch.special.name : br.branch}</h5>${br.nodes.map((n) => { const c = RPG.Prog.canLearn(n); return `<div class="node ${c === 'learned' ? 'on' : c === true ? 'can' : ''}" data-n="${n.id}"><span class="lv">Nv ${n.lvl}</span><b>${n.name}</b>${br.own && n.id === 'c2' ? RPG.SPECIAL_PLUS[s.charId] : n.desc}${c !== true && c !== 'learned' ? `<div style="opacity:.6;font-size:11px">${c}</div>` : ''}</div>`; }).join('')}</div>`).join('')}</div>
      <p style="font-size:12px;opacity:.7">Habilidades ativas aparecem nos botões 1 e 2 (teclas 1/2).</p></div></div>`;
    b.querySelectorAll('[data-a]').forEach((el) => el.onclick = () => { if (RPG.Prog.addAttr(el.dataset.a)) RPG.Audio.sfx('click'); tabSkills(b); });
    b.querySelectorAll('[data-n]').forEach((el) => el.onclick = () => { if (!RPG.Prog.learn(el.dataset.n)) RPG.Audio.sfx('error'); tabSkills(b); });
  }
  function tabQuests(b) {
    const s = RPG.state, act = RPG.Quests.activeList(), done = Object.keys(s.quests).filter((id) => s.quests[id].st === 'done');
    const impl = {}; for (const id in RPG.QUESTS) impl[RPG.QUESTS[id].cat] = (impl[RPG.QUESTS[id].cat] || 0) + 1;
    const qhtml = (id, isDone) => {
      const d = RPG.QUESTS[id], step = isDone ? null : RPG.Quests.curStep(id);
      let objs = ''; if (step) step.obj.forEach((o, i) => { const t = RPG.Quests.objText(id, i); if (t) objs += `<li>${t}</li>`; });
      const giver = RPG.npcName(RPG.Quests.giverOf(id));
      return `<div class="q ${isDone ? 'done' : ''} ${s.tracked === id ? 'tr' : ''}" data-q="${id}"><div class="c">${RPG.QUEST_CATS[d.cat]} • ${giver}${s.tracked === id ? ' • ★ rastreada' : ''}</div><h4>${RPG.Quests.title(id)} ${isDone ? '✔' : ''}</h4><p>${RPG.Quests.fmt(d.summary, id)}</p>${step ? `<p><b>Objetivo:</b> ${RPG.Quests.fmt(step.desc, id)}</p><ul>${objs}</ul>` : ''}${!isDone && d.rewards ? `<p style="font-size:12px;color:#9be86b">Recompensa: ${d.rewards.xp || 0} XP${d.rewards.gold ? ` • ${d.rewards.gold} moedas` : ''}${(d.rewards.items || []).map(([it, n]) => ` • ${RPG.ITEMS[it].name} x${n}`).join('')}</p>` : ''}</div>`;
    };
    b.innerHTML = `<div class="progress-note">Missões concluídas: <b>${done.length}</b> • Ativas: <b>${act.length}</b><br>${Object.keys(RPG.QUEST_CATS).map((c) => `${RPG.QUEST_CATS[c]}: ${impl[c] || 0}/${RPG.QUEST_TARGET[c]}`).join(' • ')}<br><span style="opacity:.7">Esta versão contém ${Object.keys(RPG.QUESTS).length} das 70 missões planejadas (Capítulo 1 — Vale de Aurora). Fale com NPCs marcados com <b style="color:var(--gold)">!</b> para receber novas missões.</span></div>
      <div class="quests"><h4 style="color:var(--gold);margin:4px 0 8px">Em andamento (toque para rastrear)</h4>${act.map((id) => qhtml(id)).join('') || '<i>Nenhuma missão ativa.</i>'}<h4 style="color:var(--gold);margin:14px 0 8px">Concluídas</h4>${done.map((id) => qhtml(id, true)).join('') || '<i>Nenhuma ainda.</i>'}</div>`;
    b.querySelectorAll('[data-q]').forEach((el) => el.onclick = () => { if (RPG.Quests.isActive(el.dataset.q)) { s.tracked = el.dataset.q; RPG.Audio.sfx('click'); tabQuests(b); } });
  }
  function tabMap(b) {
    b.innerHTML = `<canvas id="bigmap" width="600" height="480"></canvas><div style="font-size:12px;opacity:.8;margin-top:6px">◆ amarelo: objetivo rastreado • ● branco: você • ● rosa: personagens • ! missões • Regiões descobertas: ${Object.keys(RPG.state.discovered).length}/7</div>`;
    const c = $('bigmap'), g = c.getContext('2d'), w = RPG.world, sx = 600 / w.W, sy = 480 / w.H;
    g.drawImage(mmBase, 0, 0, 600, 480);
    // nevoa nas regioes nao descobertas
    g.fillStyle = 'rgba(20,14,30,0.55)';
    for (let y = 0; y < w.H; y += 2) for (let x = 0; x < w.W; x += 2) { const z = w.zoneAt(x, y); if (!RPG.state.discovered[z]) g.fillRect(x * sx, y * sy, sx * 2 + 0.5, sy * 2 + 0.5); }
    g.font = 'bold 12px Trebuchet MS'; g.textAlign = 'center';
    for (const k in w.LOC) { const L = w.LOC[k]; if (!L.label || L.x >= 160) continue; if (!RPG.state.discovered[w.zoneAt(L.x, L.y)]) continue; g.fillStyle = '#1d1424'; g.fillText(L.label, L.x * sx + 1, L.y * sy - 5); g.fillStyle = '#fff8ec'; g.fillText(L.label, L.x * sx, L.y * sy - 6); }
    for (const n of RPG.scene.npcs) { if (n.hidden) continue; const [x, y] = toWorldPos(n.x / 48, n.y / 48); if (n.marker.text === '!') { g.fillStyle = '#ffd84d'; g.font = 'bold 16px sans-serif'; g.fillText('!', x * sx, y * sy); } else if (n.isChar) { g.fillStyle = '#ff9ad5'; g.beginPath(); g.arc(x * sx, y * sy, 3, 0, 7); g.fill(); } }
    const t = questTarget(); if (t) { g.fillStyle = '#ffd24d'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(t[0] * sx, t[1] * sy - 9); g.lineTo(t[0] * sx + 6, t[1] * sy); g.lineTo(t[0] * sx, t[1] * sy + 9); g.lineTo(t[0] * sx - 6, t[1] * sy); g.closePath(); g.fill(); g.stroke(); }
    const p = RPG.scene.player; const [px, py] = toWorldPos(p.x / 48, p.y / 48); g.fillStyle = '#fff'; g.strokeStyle = '#1d1424'; g.lineWidth = 2; g.beginPath(); g.arc(px * sx, py * sy, 5, 0, 7); g.fill(); g.stroke();
  }
  function tabSystem(b) {
    const S = RPG.Settings.data;
    b.innerHTML = `<div class="cols" style="grid-template-columns:1fr 1fr"><div class="saves"><h4 style="color:var(--gold);margin:0 0 8px">Salvar / Carregar</h4><div id="slots"></div><p style="font-size:12px;opacity:.7">O jogo salva sozinho a cada minuto, ao concluir missões e ao descansar.</p></div>
      <div><h4 style="color:var(--gold);margin:0 0 8px">Configurações</h4>
      <div class="setting">Música <input type="range" min="0" max="1" step="0.05" value="${S.music}" data-s="music"></div>
      <div class="setting">Efeitos <input type="range" min="0" max="1" step="0.05" value="${S.sfx}" data-s="sfx"></div>
      <div class="setting">Qualidade gráfica <select data-s="quality"><option value="auto">Automática</option><option value="high">Alta</option><option value="low">Leve (celular)</option></select></div>
      <div class="setting">Shaders (luz e cor) <select data-s="shaders"><option value="auto">Automático</option><option value="on">Ligados</option><option value="off">Desligados</option></select></div>
      <div class="setting">Efeitos de clima <select data-s="weatherFx"><option value="full">Completos</option><option value="low">Reduzidos</option><option value="off">Desligados</option></select></div>
      <div class="setting">Controles de toque <select data-s="touch"><option value="auto">Automático</option><option value="on">Sempre</option><option value="off">Desligado</option></select></div>
      <div class="setting">Tremor de tela <input type="checkbox" data-s="shake" ${S.shake ? 'checked' : ''}></div>
      <div class="setting">Salvamento automático <input type="checkbox" data-s="autosave" ${S.autosave ? 'checked' : ''}></div>
      <div class="setting">Mostrar FPS <input type="checkbox" data-s="showFps" ${S.showFps ? 'checked' : ''}></div>
      <div class="row"><button class="btn small" id="fsbtn">Tela cheia</button><button class="btn small" id="titlebtn">Voltar ao título</button></div>
      <h4 style="color:var(--gold);margin:12px 0 6px">Clima e estações (teste)</h4>
      <div class="setting">Clima agora <select id="t-weather"><option value="">Automático</option><option value="clear">Céu limpo</option><option value="cloudy">Nublado</option><option value="fog">Neblina</option><option value="rain:1">Chuva fraca</option><option value="rain:2">Chuva moderada</option><option value="rain:3">Chuva forte</option><option value="storm:3">Tempestade</option><option value="snow:1">Neve fraca</option><option value="snow:2">Neve moderada</option><option value="snow:3">Nevasca</option></select></div>
      <div class="setting">Ir para a estação <select id="t-season"><option value="">—</option><option value="0">Primavera</option><option value="1">Verão</option><option value="2">Outono</option><option value="3">Inverno</option></select></div>
      <p style="font-size:11px;opacity:.6;margin:2px 0 0">A neve cai nas regiões frias (Montes Cinzentos) e em todo o vale no inverno; nas outras regiões a mesma nuvem traz chuva.</p>
      <p style="font-size:11px;opacity:.6;margin-top:10px">Teclado: WASD/setas mover • Shift correr • J/Espaço atacar • K especial • L esquivar • F defender (segure) • E interagir • 1/2 habilidades • Q poção • I inventário • U missões • M mapa • Esc menu</p></div></div>`;
    b.querySelectorAll('select[data-s]').forEach((el) => { el.value = S[el.dataset.s]; el.onchange = () => { S[el.dataset.s] = el.value; RPG.Settings.save(); if (el.dataset.s === 'touch') enterGame(); if (el.dataset.s === 'quality') toast('A qualidade muda ao reiniciar o jogo.', 'info'); }; });
    b.querySelectorAll('input[type=range]').forEach((el) => el.oninput = () => { S[el.dataset.s] = parseFloat(el.value); RPG.Settings.save(); });
    b.querySelectorAll('input[type=checkbox]').forEach((el) => el.onchange = () => { S[el.dataset.s] = el.checked; RPG.Settings.save(); if (el.dataset.s === 'showFps') $('fps').textContent = ''; });
    $('fsbtn').onclick = toggleFs;
    $('t-weather').value = RPG.Weather.forced || '';
    $('t-weather').onchange = (e) => { const v = e.target.value; RPG.Weather.forced = v || null; if (v) { const [w, lv] = v.split(':'); RPG.Weather.set(w, lv ? +lv : 0); } else { RPG.Weather.roll(); RPG.events.emit('weather'); } };
    $('t-season').onchange = (e) => { const v = e.target.value; if (v === '') return; const L = RPG.Calendar.LEN, c = RPG.Calendar.now(); RPG.state.day = ((c.year - 1) * 4 + (+v)) * L + 1 + Math.min(2, L - 1); if (+v === 3) RPG.state.climate.snowLow = Math.max(RPG.state.climate.snowLow, 0.2); RPG.scene.newDay(); RPG.events.emit('weather'); toast(`Agora é ${RPG.Calendar.now().name}.`, 'info'); };
    $('titlebtn').onclick = () => { RPG.scene.savePos(); RPG.Save.save('auto'); location.reload(); };
    const slots = $('slots');
    for (const sl of RPG.Save.slots) {
      const m = RPG.Save.meta(sl); const row = document.createElement('div'); row.className = 's';
      row.innerHTML = `<span><b>${sl === 'auto' ? 'Automático' : 'Espaço ' + sl}</b><br><small>${m ? `${RPG.CHARACTERS[m.char].name} • Nv ${m.level} • Dia ${m.day} • ${new Date(m.when).toLocaleString('pt-BR')}` : 'vazio'}</small></span>`;
      const r = document.createElement('div'); r.className = 'row'; r.style.marginTop = 0;
      if (sl !== 'auto') r.appendChild(mk('Salvar', 'gold', () => { RPG.scene.savePos(); if (RPG.Save.save(sl)) toast('Jogo salvo!', 'quest'); tabSystem(b); }));
      if (m) r.appendChild(mk('Carregar', '', () => { const st = RPG.Save.load(sl); if (st) { closeMenu(); startGame(st); } }));
      row.appendChild(r); slots.appendChild(row);
    }
  }

  // ================= DIALOGOS =================
  function tier(id) { const r = RPG.state.rel[id] || 0; return r >= 7 ? 3 : r >= 4 ? 2 : r >= 2 ? 1 : 0; }
  function talkTo(npc) {
    const id = npc.id, s = RPG.state; npc.talking = true;
    const end = () => { npc.talking = false; npc.updateMarker(); };
    const q = RPG.Quests.talkFor(id);
    if (q) return runDialog(q.dialog, { npc: id, qid: q.qid }, () => { if (q.done) q.done(); end(); });
    const rom = RPG.Romance && RPG.Romance.isRom(id);
    if (rom) { const ev = RPG.Romance.pendingEvent(npc); if (ev) return runDialog(ev, { npc: id }, end); }
    const isChar = npc.isChar, D = isChar ? RPG.CHAR_DIALOGUE[id] : npc.def;
    const night = RPG.scene.ambient.isNight();
    let greet;
    if (isChar && D.about[s.charId] && !s.relDay['about_' + id]) { greet = U.pick(D.about[s.charId]); s.relDay['about_' + id] = 1; }
    else if (isChar && night && Math.random() < 0.5) greet = U.pick(D.night);
    else if (isChar) greet = U.pick(D.greet[tier(id)]);
    else greet = U.pick(D.greet || ['Olá.']);
    const rg = rom ? RPG.Romance.greet(id) : null;
    const choices = [];
    choices.push({ t: '💬 Conversar', go: [{ a: [['_chat', id]] }] });
    if (rom) choices.push(...RPG.Romance.choices(npc));
    for (const qid of RPG.Quests.offersFor(id)) {
      const d = RPG.QUESTS[qid];
      choices.push({ t: `📜 ${RPG.Quests.title(qid)}`, go: (d.offer || [d.summary]).concat([{ c: [{ t: '✔ Aceitar missão', a: [['accept']], qid, go: ['Conto com você!'] }, { t: 'Agora não.', go: ['Tudo bem. Se mudar de ideia, estarei por aqui.'] }] }]), qid });
    }
    if (npc.def.shop) choices.push({ t: '🛒 Comprar e vender', a: [['shop', npc.def.shop]] });
    if (npc.def.smith) choices.push({ t: '⚒ Aprimorar equipamento', a: [['smith']] });
    if (npc.def.rest) choices.push({ t: '🛏 Alugar quarto e descansar (20 moedas)', req: { gold: 20 }, a: [['gold', -20], ['rest']] });
    if (npc.def.heal) choices.push({ t: '✚ Pedir uma bênção de cura', a: [['heal']], go: ['Pronto. Vá com a luz.'] });
    const gifts = rom ? RPG.Romance.giftable(id) : Object.keys(s.inv).filter((it) => RPG.ITEMS[it].type === 'gift' || (isChar && D.likes && D.likes.includes(it) && RPG.ITEMS[it].type !== 'quest'));
    if (gifts.length) choices.push({ t: '🎁 Dar um presente', go: [{ c: gifts.slice(0, rom ? 7 : 5).map((it) => ({ t: `${RPG.ITEMS[it].name} (x${s.inv[it]})`, a: [['_gift', id, it]] })).concat([{ t: 'Deixa pra lá.' }]) }] });
    choices.push({ t: 'Até mais!' });
    runDialog((rg || [greet]).concat([{ c: choices }]), { npc: id }, end);
  }
  function chatLine(id) {
    const s = RPG.state, D = RPG.CHAR_DIALOGUE[id] || RPG.NPCS[id];
    const pool = D.chat || D.greet; const k = 'chat_' + id; const i = (s.flags[k] || 0) % pool.length; s.flags[k] = i + 1;
    if (RPG.Romance) RPG.Romance.onChat(id);
    if (!s.relDay[id]) { s.relDay[id] = 1; s.rel[id] = (s.rel[id] || 0) + 1; if (RPG.CHARACTERS[id]) toast(`Amizade com ${RPG.npcName(id)} +1`, 'heart'); }
    return pool[i];
  }
  // executa uma lista de falas/escolhas/acoes
  function runDialog(entries, ctx, onEnd) {
    dialogOpen = true; RPG.Input.clear();
    const queue = entries.slice();
    const box = $('dialog'); box.classList.remove('hidden');
    const next = () => {
      if (!queue.length) { close(); return; }
      let e = queue.shift();
      if (typeof e === 'string') return showLine(ctx.npc, e);
      if (e.if && !RPG.Cond(e.if)) return next();
      if (e.a) { for (const a of e.a) act(a); if (!e.t && !e.c && !e.go) return next(); }
      if (e.go && !e.c) { queue.unshift(...e.go); if (!e.t) return next(); }
      if (e.t) return showLine(e.s || ctx.npc, e.t);
      if (e.c) return showChoices(e.c);
      next();
    };
    const act = (a) => {
      if (a[0] === '_chat') { queue.unshift(chatLine(a[1])); return; }
      if (a[0] === '_fn') { const r = a[1](ctx); if (Array.isArray(r) && r.length) queue.unshift(...r); return; }
      if (a[0] === '_gift' && RPG.Romance && RPG.Romance.isRom(a[1])) { queue.unshift(...RPG.Romance.gift(a[1], a[2])); return; }
      if (a[0] === '_gift') { const [, id, it] = a; const D = RPG.CHAR_DIALOGUE[id] || RPG.NPCS[id]; RPG.Inv.remove(it, 1); const nn = RPG.scene && RPG.scene.npcById && RPG.scene.npcById(id); if (nn) nn.interactT = 1600; const liked = D && D.likes && D.likes.includes(it); RPG.state.rel[id] = (RPG.state.rel[id] || 0) + (liked ? 2 : 1); toast(`Amizade com ${RPG.npcName(id)} +${liked ? 2 : 1}`, 'heart'); queue.unshift(liked && D.likeReply ? D.likeReply : 'Oh, obrigado(a)! Que gentileza.'); return; }
      RPG.Quests.doAction(a, ctx);
    };
    const showLine = (who, text) => {
      const isPlayer = who === 'player';
      const id = isPlayer ? RPG.state.charId : who;
      box.classList.toggle('player', isPlayer);
      box.querySelector('.pt').style.backgroundImage = `url(${portrait(id)})`;
      const role = RPG.CHARACTERS[id] ? RPG.CHARACTERS[id].title : (RPG.NPCS[id] && RPG.NPCS[id].role) || '';
      box.querySelector('.nm').innerHTML = `${U.esc(RPG.npcName(id))}<small>${U.esc(role)}</small>`;
      const full = RPG.Quests.fmt(text, ctx.qid, ctx.npc);
      const tx = box.querySelector('.tx'); tx.textContent = ''; box.querySelector('.ch').innerHTML = ''; box.querySelector('.nx').classList.remove('hidden');
      let i = 0; clearInterval(typing);
      const speed = [40, 24, 12][RPG.Settings.data.textSpeed - 1] || 24;
      typing = setInterval(() => { i += 1; tx.textContent = full.slice(0, i); if (i % 3 === 0) RPG.Audio.sfx('blip'); if (i >= full.length) { clearInterval(typing); typing = null; } }, speed);
      onAdvance = () => { if (typing) { clearInterval(typing); typing = null; tx.textContent = full; return; } next(); };
    };
    const showChoices = (choices) => {
      onAdvance = null; box.querySelector('.nx').classList.add('hidden');
      const ch = box.querySelector('.ch'); ch.innerHTML = '';
      choices.forEach((c, k) => {
        const b = document.createElement('button'); b.textContent = `${k + 1}. ${RPG.Quests.fmt(c.t, c.qid || ctx.qid, ctx.npc)}`;
        if (c.req && !RPG.Cond(c.req)) b.disabled = true;
        b.onclick = (ev) => { ev.stopPropagation(); RPG.Audio.sfx('click'); if (c.qid) ctx = Object.assign({}, ctx, { qid: c.qid }); if (c.a) for (const a of c.a) act(a); if (c.go) queue.unshift(...c.go); ch.innerHTML = ''; if (!shopOpen) next(); else { queue.length = 0; close(); } };
        ch.appendChild(b);
      });
      choiceButtons = Array.from(ch.querySelectorAll('button'));
    };
    const close = () => { clearInterval(typing); typing = null; dialogOpen = false; box.classList.add('hidden'); onAdvance = null; choiceButtons = null; RPG.Input.clear(); if (onEnd) onEnd(); };
    box.onclick = () => { if (onAdvance) onAdvance(); };
    next();
  }
  let choiceButtons = null;
  function say(text) { runDialog([{ s: 'player', t: text }], {}, null); }

  // ================= LOJA / FERREIRO =================
  function openShop(shopId) {
    shopOpen = true; const ov = $('menu'); ov.classList.remove('hidden'); RPG.Audio.sfx('open');
    const S = RPG.SHOPS[shopId];
    const render = () => {
      const s = RPG.state;
      const sellable = Object.keys(s.inv).filter((id) => RPG.ITEMS[id].type !== 'quest' && RPG.ITEMS[id].price > 0);
      ov.innerHTML = `<div class="win"><div class="head"><span class="tab on">${S.name}</span><span class="gold" style="margin-left:10px">◉ ${s.gold}</span><button class="x">✕</button></div><div class="body"><div class="shop">
        <div><h4>Comprar</h4>${S.stock.map((id) => `<div class="li"><img src="${RPG.Textures.itemIcon(id)}"><span>${RPG.ITEMS[id].name}<small>${statLine(id) || RPG.ITEMS[id].desc}</small></span><button class="btn small gold" data-b="${id}" ${s.gold < RPG.ITEMS[id].price ? 'disabled' : ''}>◉ ${RPG.ITEMS[id].price}</button></div>`).join('')}</div>
        <div><h4>Vender</h4>${sellable.map((id) => `<div class="li"><img src="${RPG.Textures.itemIcon(id)}"><span>${RPG.ITEMS[id].name} x${s.inv[id]}<small>${TYPE_N[RPG.ITEMS[id].type]}</small></span><button class="btn small" data-s="${id}">◉ ${RPG.Inv.sellPrice(id, shopId)}</button></div>`).join('') || '<i>Nada para vender.</i>'}</div></div></div></div>`;
      ov.querySelector('.x').onclick = closeShop;
      ov.querySelectorAll('[data-b]').forEach((b) => b.onclick = () => { if (RPG.Inv.buy(b.dataset.b)) toast(`Comprou ${RPG.ITEMS[b.dataset.b].name}`, 'item', b.dataset.b); render(); });
      ov.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => { if (!RPG.Inv.sell(b.dataset.s, shopId)) toast('Não dá para vender item equipado.', 'warn'); render(); });
    };
    render();
  }
  function openSmith() {
    if (!RPG.state.flags.forja_liberada) { runDialog(['A forja grande está fria. Sem minério, não aprimoro nada. Fala comigo sobre "Ferro e Fogo".'], { npc: 'bruno' }); return; }
    shopOpen = true; const ov = $('menu'); ov.classList.remove('hidden');
    const render = () => {
      const s = RPG.state; const eqs = Object.keys(s.inv).filter((id) => ['weapon', 'armor', 'acc'].includes(RPG.ITEMS[id].type));
      ov.innerHTML = `<div class="win"><div class="head"><span class="tab on">Forja do Bruno — Aprimoramentos</span><span class="gold" style="margin-left:10px">◉ ${s.gold}</span><button class="x">✕</button></div><div class="body">${eqs.map((id) => { const c = RPG.Inv.upgradeCost(id), can = RPG.Inv.canUpgrade(id); return `<div class="li"><img src="${RPG.Textures.itemIcon(id)}"><span>${RPG.ITEMS[id].name} +${s.upgrades[id] || 0}<small>${c ? `Próximo: ◉ ${c.gold} + ${Object.entries(c.mats).map(([m, n]) => `${RPG.ITEMS[m].name} ${RPG.Inv.count(m)}/${n}`).join(', ')}` : 'Nível máximo'}</small></span><button class="btn small gold" data-u="${id}" ${can === true ? '' : 'disabled'}>${can === true ? 'Aprimorar' : can}</button></div>`; }).join('') || '<i>Nenhum equipamento.</i>'}<p style="font-size:12px;opacity:.7">Cada nível aumenta os atributos do item em 20% (+1 em força/defesa).</p></div></div>`;
      ov.querySelector('.x').onclick = closeShop;
      ov.querySelectorAll('[data-u]').forEach((b) => b.onclick = () => { if (RPG.Inv.upgrade(b.dataset.u)) toast(`${RPG.ITEMS[b.dataset.u].name} aprimorado!`, 'quest', b.dataset.u); render(); });
    };
    render();
  }
  function closeShop() { shopOpen = false; $('menu').classList.add('hidden'); RPG.Audio.sfx('close'); RPG.Input.clear(); }

  // ================= OUTROS =================
  function fade(fn) { const f = $('fade'); f.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => f.classList.remove('on'), 80); }, 260); }
  function deathScreen(cb) {
    deathOpen = true;
    setTimeout(() => { $('death').classList.remove('hidden'); }, 900);
    $('btn-revive').onclick = () => { $('death').classList.add('hidden'); deathOpen = false; fade(cb); };
  }
  function handleKey(action) {
    if (dialogOpen) {
      if (['interact', 'attack'].includes(action) && onAdvance) { onAdvance(); return true; }
      if (choiceButtons && action === 'interact') { const b = choiceButtons.find((x) => !x.disabled); if (b) b.click(); return true; }
      return true;
    }
    if (shopOpen) { if (action === 'menu') closeShop(); return true; }
    if (menuOpen) { if (['menu', 'inv', 'map', 'journal'].includes(action)) { const want = { inv: 'inv', map: 'map', journal: 'quests' }[action]; if (want && want !== menuOpen) openMenu(want); else closeMenu(); } return true; }
    if (deathOpen) return true;
    if (!RPG.scene) return false;
    if (action === 'menu') { openMenu('inv'); return true; }
    if (action === 'inv') { openMenu('inv'); return true; }
    if (action === 'map') { openMenu('map'); return true; }
    if (action === 'journal') { openMenu('quests'); return true; }
    return false;
  }
  // teclas numericas escolhem opcoes do dialogo
  document.addEventListener('keydown', (e) => { if (dialogOpen && choiceButtons && /^[1-9]$/.test(e.key)) { const b = choiceButtons[parseInt(e.key, 10) - 1]; if (b && !b.disabled) b.click(); } });
  function init() {
    RPG.events.on('toast', toast);
    RPG.events.on('banner', banner);
    RPG.events.on('boss', (e) => { bossEnemy = e; });
    RPG.events.on('openShop', openShop);
    RPG.events.on('openSmith', openSmith);
    RPG.events.on('levelup', (l) => { banner(`Nível ${l}!`, 'Você ficou mais forte'); toast('+3 pontos de atributo, +1 ponto de habilidade', 'quest'); });
    RPG.events.on('questDone', (id) => { banner(RPG.Quests.title(id), 'Missão concluída'); });
    RPG.events.on('saved', (slot) => { if (slot === 'auto') { const el = $('savedot'); el.classList.remove('hidden'); setTimeout(() => el.classList.add('hidden'), 1500); } });
    $('minimap').onclick = () => openMenu('map');
    $('menu-btn').onclick = () => openMenu('inv');
    const mm = $('minimap'); mm.width = 200; mm.height = 200;
  }
  return {
    init, loading, showTitle, enterGame, hudUpdate, setPrompt, toast, banner, openMenu, closeMenu, toggleMenu,
    talkTo, runDialog, say, fade, deathScreen, handleKey, portrait,
    blocking: () => !!(menuOpen || dialogOpen || shopOpen || deathOpen),
    paused: () => !!(menuOpen || dialogOpen || shopOpen),
  };
})();
