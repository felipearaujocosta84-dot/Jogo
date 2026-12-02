import { bus } from '../core/EventBus.js';
import { ITEMS } from '../quests/Items.js';
import { QUESTS } from '../quests/QuestData.js';
import { formatHour } from '../core/MathUtil.js';
import { QUALITY_PRESETS } from '../core/Settings.js';
import { PERSONALITIES } from '../npcs/NpcDatabase.js';
import { REGIONS } from '../world/WorldLayout.js';
import { CAMPAIGN, CHAPTERS } from '../quests/Campaign.js';
import { fillName } from '../quests/QuestSystem.js';
import { GP_ACTIONS } from './Gamepad.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// HUD, menus (inventário, mapa, diário, personagem, configurações), avisos e telas especiais.
export class UI {
  constructor(game) {
    this.game = game; this.toastQ = []; this.toastT = 0; this.menuOpen = false; this.tab = 'inventory'; this.fpsT = 0; this.region = null;
    bus.on('toast', (t) => this.toast(t));
    bus.on('banner', (b) => this.banner(b.title, b.text));
    bus.on('levelup', (lv) => { this.banner('Nível ' + lv + '!', 'Você ganhou 2 pontos de atributo'); game.audio.play('levelup'); game.effects.glow(game.player.pos.add({ x: 0, y: 1, z: 0 }), 90); });
    bus.on('quest:updated', () => this.updateTracker());
    bus.on('player:damaged', () => { const v = $('vignette'); v.classList.remove('flash'); void v.offsetWidth; v.classList.add('flash'); });
    $('btnMenu').addEventListener('click', () => this.openPause());
    $('menuClose').addEventListener('click', () => this.closeMenu());
    this.pauseOpen = false; this.journalTab = 'campaign'; this.journalSel = null;
    document.querySelectorAll('#pauseMenu [data-p]').forEach((b) => b.addEventListener('click', () => this.pauseAction(b.dataset.p, b)));
    document.querySelectorAll('#menuTabs [data-tab]').forEach((b) => b.addEventListener('click', () => { this.tab = b.dataset.tab; this.renderMenu(); game.audio.play('ui'); }));
    $('questTracker').addEventListener('click', () => { this.tab = 'journal'; this.openMenu(); });
    $('minimapWrap').addEventListener('click', () => { this.tab = 'map'; this.openMenu(); });
  }
  // ---------- HUD ----------
  update(dt) {
    const g = this.game, p = g.progression;
    $('hpFill').style.width = `${p.hp / p.maxHp * 100}%`; $('hpText').textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
    $('enFill').style.width = `${p.energy / p.maxEnergy * 100}%`;
    $('xpFill').style.width = `${p.xp / p.xpNext * 100}%`; $('lvl').textContent = p.level;
    $('coins').textContent = `🪙 ${g.inventory.coins}`;
    $('clock').textContent = `${g.weather.info.icon} ${formatHour(g.dayNight.hour)} · ${g.dayNight.phase} · Dia ${g.dayNight.day}`;
    // botão de interação contextual
    const it = g.interactTarget; const ib = $('btnInteract');
    ib.classList.toggle('ready', !!it); $('interactLabel').textContent = it ? it.label : '';
    // no modo controle o aviso de interação mostra o botão do controle
    const gpMode = document.body.classList.contains('gp-mode');
    $('gpPrompt').style.display = gpMode && it ? '' : 'none';
    if (gpMode && it) $('gpPrompt').innerHTML = `<kbd>${esc(g.gamepad.glyphFor('interact'))}</kbd> ${esc(it.label)}`;
    this.trackerT = (this.trackerT || 0) - dt; if (this.trackerT <= 0) { this.trackerT = 0.5; this.updateTracker(); }
    $('btnStealth').classList.toggle('on', g.player.sneaking);
    $('btnHorse').classList.toggle('on', !!g.horse?.mounted);
    // toasts
    this.toastT -= dt;
    if (this.toastT <= 0 && this.toastQ.length) { const el = $('toast'); el.textContent = this.toastQ.shift(); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); this.toastT = 1.6; }
    // região atual
    const r = this.currentRegion(); if (r !== this.region) { this.region = r; if (r) this.banner(r.name, '', 'region'); g.weather.biome = r?.biome || 'meadow'; }
    if (g.settings.get('showFps')) { this.fpsT -= dt; if (this.fpsT <= 0) { this.fpsT = 0.5; $('fps').textContent = `${g.engine.getFps().toFixed(0)} FPS · NPCs ativos ${g.npcs.agents.size}/${g.npcs.npcs.length}`; } }
    $('fps').style.display = g.settings.get('showFps') ? '' : 'none';
  }
  currentRegion() { const p = this.game.player.pos; let best = null, bd = Infinity; for (const r of REGIONS) { const d = Math.hypot(p.x - r.x, p.z - r.z); if (d < r.r && d / r.r < bd) { bd = d / r.r; best = r; } } return best; }
  toast(t) { if (this.toastQ.length < 5) this.toastQ.push(t); }
  banner(title, text, cls = '') {
    const el = $('banner'); el.className = 'banner ' + cls; el.innerHTML = `<b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}`;
    void el.offsetWidth; el.classList.add('show'); clearTimeout(this._bt); this._bt = setTimeout(() => el.classList.remove('show'), 2800);
  }
  updateTracker() {
    const g = this.game; const q = g.quests; const id = q.tracked || q.currentCampaign(); const el = $('questTracker');
    if (!id || q.status(id) !== 'active') { const favs = q.activeFavors(); el.innerHTML = favs.length ? `<b>🙏 Favores ativos: ${favs.length}</b>` : ''; el.style.display = favs.length ? '' : 'none'; return; }
    const Q = QUESTS[id]; const st = q.stage(id); const s = q.state[id];
    const objs = st.obj.map((o, i) => {
      const done = q.objDone(id, i); const prog = (o.type === 'kill' || o.type === 'collect') ? ` ${s.progress[i]}/${o.count}` : '';
      const lbl = o.label || (o.type === 'boss' ? (typeof o.camp === 'object' ? o.camp.title : 'Derrotar o chefe') : o.type === 'talk' || o.type === 'deliver' ? `${o.type === 'talk' ? 'Falar com' : 'Entregar a'} ${g.npcs.byId.get(o.npc)?.name || ''}` : o.type === 'puzzle' ? `Enigma — ${o.clue}` : '');
      return st.obj.length > 1 ? `<li class="${done ? 'ok' : ''}">${done ? '✓' : '•'} ${esc(lbl)}${prog}</li>` : prog ? `<li>${prog.trim()}</li>` : '';
    }).join('');
    const t = q.targets(id); const p = g.player.pos; let dist = '';
    if (t.length) { const d = Math.min(...t.map((x) => Math.hypot(x.x - p.x, x.z - p.z))); if (d > 8) dist = ` · ${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}`; }
    const head = Q.campaign ? `<small>Cap. ${Q.chapter} · Missão ${Q.order}/30${dist}</small>` : `<small>Secundária${dist}</small>`;
    el.style.display = ''; el.innerHTML = `${head}<b>${Q.type === 'main' ? '⭐' : '📜'} ${esc(Q.title)}</b><span>${esc(fillName(st.text))}</span>${objs ? `<ul>${objs}</ul>` : ''}`;
  }
  setBoss(e) {
    const el = $('bossBar'); if (!e) { el.style.display = 'none'; return; }
    el.style.display = ''; el.querySelector('b').textContent = e.name; el.querySelector('i').style.width = `${Math.max(0, e.hp / e.maxHp * 100)}%`;
  }
  // ---------- menu do jogo ----------
  openMenu(tab, fromPause = false) {
    if (this.game.cinematics?.active) return;
    if (tab) this.tab = tab; this.fromPause = fromPause; if (this.pauseOpen) this._hidePause();
    this.menuOpen = true; this.game.paused = true; $('gameMenu').classList.remove('hidden'); this.game.input.reset(); this.renderMenu(); this.game.audio.play('ui');
    if (document.body.classList.contains('gp-mode')) this.game.focusNav?.focusFirst($('gameMenu'));
  }
  closeMenu() { this.menuOpen = false; $('gameMenu').classList.add('hidden'); if (this.fromPause) { this.fromPause = false; this.openPause(); } else this.game.paused = false; }
  cycleTab(dir) { const tabs = ['inventory', 'map', 'journal', 'character', 'settings']; this.tab = tabs[(tabs.indexOf(this.tab) + dir + tabs.length) % tabs.length]; this.renderMenu(); this.game.focusNav?.focusFirst($('menuBody')); }
  // ---------- menu de pausa ----------
  openPause() {
    if (this.game.cinematics?.active || this.pauseOpen) return;
    if (this.game.dialogue?.ag) this.game.dialogue.close();
    this.pauseOpen = true; this.game.paused = true; this.game.input.reset(); $('pauseMenu').classList.remove('hidden');
    const q = this.game.quests; const cur = q.currentCampaign();
    $('pauseInfo').textContent = cur ? `Capítulo ${QUESTS[cur].chapter} — ${CHAPTERS[QUESTS[cur].chapter - 1].title} · Missão ${QUESTS[cur].order}/30: ${QUESTS[cur].title}` : q.campaignDone ? 'Campanha concluída — mundo livre para exploração' : '';
    const quit = $('pauseMenu').querySelector('[data-p="quit"]'); quit.textContent = 'Voltar ao menu principal'; quit.dataset.confirm = '';
    this.game.audio.play('ui'); this.game.focusNav?.focusFirst($('pauseMenu'));
  }
  _hidePause() { this.pauseOpen = false; $('pauseMenu').classList.add('hidden'); }
  closePause() { this._hidePause(); this.game.paused = false; }
  togglePause() { if (this.pauseOpen) this.closePause(); else this.openPause(); }
  pauseAction(a, btn) {
    const tabs = { quests: 'journal', inventory: 'inventory', character: 'character', settings: 'settings', map: 'map' };
    if (a === 'resume') this.closePause();
    else if (tabs[a]) this.openMenu(tabs[a], true);
    else if (a === 'save') { this.game.saveGame(); btn.textContent = 'Jogo salvo ✓'; setTimeout(() => { btn.textContent = 'Salvar jogo'; }, 1500); }
    else if (a === 'quit') { if (!btn.dataset.confirm) { btn.dataset.confirm = '1'; btn.textContent = 'Confirmar: salvar e sair?'; return; } this.game.saveGame(true); location.reload(); }
  }
  // ícones de comandos do controle na tela
  updatePrompts() {
    const g = this.game; const gp = g.gamepad; const el = $('gpHints'); if (!el) return;
    if (!gp?.connected) { el.innerHTML = ''; return; }
    const k = (a, l) => `<span><kbd>${esc(gp.glyphFor(a))}</kbd>${l}</span>`;
    el.innerHTML = g.horse?.mounted ? k('jump', 'Empinar') + k('interact', 'Desmontar') + k('horse', 'Cavalo') + k('pause', 'Pausa')
      : k('attack', 'Atacar') + k('jump', 'Pular') + k('dodge', 'Esquivar') + k('special', 'Especial') + k('block', 'Bloquear') + k('horse', 'Cavalo') + k('pause', 'Pausa');
  }
  // tela final da campanha
  storyEnd() {
    const g = this.game; const f = g.quests.flags; const el = $('storyEnd');
    const ch = (f.choices || []).map((c) => `<li>${esc(c.choice)}</li>`).join('');
    el.innerHTML = `<div class="se-box"><small>Reinos de Aurora</small><h2>Campanha concluída</h2><p>${esc(g.character?.name || 'Mira')} restaurou o Coração de Aurora.</p>
      <p>Nível ${g.progression.level} · ${g.progression.kills} inimigos derrotados · Dia ${g.dayNight.day}</p><h3>Suas escolhas</h3><ul>${ch || '<li>—</li>'}</ul>
      <button id="seContinue" class="primary">Continuar explorando</button></div>`;
    el.classList.remove('hidden'); this.game.paused = true;
    $('seContinue').addEventListener('click', () => { el.classList.add('hidden'); this.game.paused = false; });
    this.game.focusNav?.focusFirst(el);
  }
  renderMenu() {
    document.querySelectorAll('#menuTabs [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === this.tab));
    const body = $('menuBody'); const g = this.game;
    if (this.tab === 'inventory') body.innerHTML = this.invHtml();
    if (this.tab === 'map') { body.innerHTML = '<canvas id="fullMap" width="900" height="900"></canvas><p class="hint">⭐ objetivo · 🟡 NPCs importantes · seta azul = você</p>'; g.minimap.drawFull($('fullMap')); }
    if (this.tab === 'journal') body.innerHTML = this.journalHtml();
    if (this.tab === 'character') body.innerHTML = this.charHtml();
    if (this.tab === 'settings') body.innerHTML = this.settingsHtml();
    this.bindMenu(body);
  }
  invHtml() {
    const inv = this.game.inventory; const ids = Object.keys(inv.items);
    const eq = Object.entries(inv.equip).map(([s, id]) => `<div class="eq"><small>${{ weapon: 'Arma', armor: 'Armadura', accessory: 'Acessório' }[s]}</small>${id ? `${ITEMS[id].icon} ${esc(ITEMS[id].name)}` : '—'}</div>`).join('');
    const cells = ids.map((id) => { const it = ITEMS[id]; const equipped = Object.values(inv.equip).includes(id); const usable = ['consumable', 'weapon', 'armor', 'accessory'].includes(it.type);
      return `<div class="slot ${equipped ? 'equipped' : ''}"><span class="ico">${it.icon}</span><b>${esc(it.name)}</b><small>${esc(it.desc || '')}</small><span class="qty">×${inv.count(id)}</span>${usable ? `<button data-use="${id}">${it.type === 'consumable' ? 'Usar' : equipped ? 'Remover' : 'Equipar'}</button>` : ''}</div>`; }).join('');
    return `<div class="equip">${eq}<div class="eq"><small>Moedas</small>🪙 ${inv.coins}</div></div><div class="grid">${cells || '<p>Inventário vazio.</p>'}</div>`;
  }
  rewardText(r = {}) {
    const parts = []; if (r.xp) parts.push(`${r.xp} XP`); if (r.coins) parts.push(`${r.coins} 🪙`);
    for (const [it, n] of Object.entries(r.items || {})) parts.push(`${n}× ${ITEMS[it]?.icon || ''} ${ITEMS[it]?.name || it}`);
    return parts.join(' · ') || '—';
  }
  journalHtml() {
    const g = this.game; const q = g.quests; const t = this.journalTab;
    const tabs = `<div class="jr-tabs">${[['campaign', '📖 Campanha'], ['side', '📜 Secundárias'], ['favors', '🙏 Favores']].map(([k, l]) => `<button data-jt="${k}" class="${t === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (t === 'favors') {
      const favs = q.activeFavors().map((f) => { const n = g.npcs.byId.get(f.giver); const tx = f.kind === 'fetch' ? `Levar ${f.count}× ${ITEMS[f.item].name} para ${n.name}` : `Entregar recado de ${n.name} a ${g.npcs.byId.get(f.target).name}`; return `<li>🙏 ${esc(tx)}</li>`; }).join('');
      return tabs + `<ul>${favs || '<li>Nenhum favor ativo. Converse com os habitantes.</li>'}</ul>`;
    }
    if (t === 'side') {
      const rows = Object.entries(QUESTS).filter(([, Q]) => !Q.campaign).map(([id, Q]) => {
        const st = q.status(id); if (st === 'locked') return '';
        const label = { active: 'Em andamento', done: 'Concluída', available: 'Disponível', declined: 'Recusada' }[st];
        const stage = q.stage(id);
        return `<div class="quest ${st}"><h4>${st === 'done' ? '✔' : '📜'} ${esc(Q.title)} <small>${label}</small></h4><p>${esc(Q.desc)}</p>${stage ? `<p><b>Objetivo:</b> ${esc(stage.text)}</p>` : ''}${st === 'available' || st === 'declined' ? `<p><small>Fale com ${esc(g.npcs.byId.get(Q.giver)?.name || '')}</small></p>` : ''}<p><small>Recompensa: ${esc(this.rewardText(Q.rewards))}</small></p>${st === 'active' ? `<button data-track="${id}">${q.tracked === id ? 'Acompanhando' : 'Acompanhar'}</button>` : ''}</div>`;
      }).join('');
      return tabs + rows;
    }
    // campanha: capítulos e as 30 missões
    const doneN = q.campaignProgress(); const sel = this.journalSel || q.currentCampaign() || CAMPAIGN[CAMPAIGN.length - 1].id;
    let html = tabs + `<div class="jr-progress"><b>Campanha: ${doneN}/30 missões</b><div><i style="width:${doneN / 30 * 100}%"></i></div></div><div class="jr-cols"><div class="jr-list">`;
    for (const ch of CHAPTERS) {
      const ms = CAMPAIGN.filter((m) => m.chapter === ch.n); const chDone = ms.every((m) => q.status(m.id) === 'done');
      html += `<h4 class="jr-ch">${chDone ? '✔' : ''} Capítulo ${ch.n} — ${esc(ch.title)}</h4>`;
      for (const m of ms) { const st = q.status(m.id); const ic = { done: '✔', active: '▶', available: '◇', locked: '🔒' }[st] || '◇'; html += `<button class="jr-m ${st} ${m.id === sel ? 'sel' : ''}" data-qd="${m.id}">${ic} ${m.order}. ${esc(st === 'locked' ? m.title : m.title)}</button>`; }
    }
    html += `</div><div class="jr-detail">${this.missionDetail(sel)}</div></div>`;
    return html;
  }
  missionDetail(id) {
    const g = this.game; const q = g.quests; const m = QUESTS[id]; if (!m) return '';
    const st = q.status(id); const ch = CHAPTERS[m.chapter - 1];
    const label = { done: 'Concluída', active: 'Em andamento', available: 'Disponível', locked: 'Bloqueada' }[st];
    let objs = '';
    if (st === 'active') { const stage = q.stage(id); const s = q.state[id]; objs = `<p><b>Etapa ${s.stage + 1}/${m.stages.length}:</b> ${esc(fillName(stage.text))}</p><ul>` + stage.obj.map((o, i) => `<li class="${q.objDone(id, i) ? 'ok' : ''}">${q.objDone(id, i) ? '✓' : '•'} ${esc(o.label || { talk: 'Conversar', reach: 'Explorar', kill: 'Derrotar inimigos', boss: 'Derrotar o chefe', collect: 'Coletar', deliver: 'Entregar', choice: 'Decidir', puzzle: 'Resolver o enigma', protect: 'Proteger', inspect: 'Investigar', treasure: 'Encontrar o tesouro' }[o.type])}${(o.type === 'kill' || o.type === 'collect') ? ` (${s.progress[i]}/${o.count})` : ''}</li>`).join('') + '</ul>'; }
    else if (st === 'done') objs = '<ul>' + m.stages.map((x) => `<li class="ok">✓ ${esc(fillName(x.text))}</li>`).join('') + '</ul>';
    else { const prev = QUESTS[m.requires?.[0]]; objs = `<p><i>Conclua "${esc(prev?.title || '')}" para liberar.</i></p>`; }
    const npcs = (m.npcs || []).map((n) => g.npcs.byId.get(n)?.name).filter(Boolean).join(', ') || '—';
    return `<small>Capítulo ${m.chapter} — ${esc(ch.title)} · Missão ${m.order}/30 · ${label}</small><h3>${esc(m.title)}</h3>
      <p>${esc(st === 'locked' ? fillName(ch.summary) : fillName(m.story))}</p>
      <p><b>Local:</b> ${esc(m.location?.label || '—')} · <b>Personagens:</b> ${esc(npcs)} · <b>Inimigos:</b> ${esc((m.enemies || []).join(', ') || '—')}</p>
      ${objs}<p><b>Recompensa:</b> ${esc(this.rewardText(m.rewards))}</p>
      ${st === 'active' ? `<button data-track="${id}">${q.tracked === id ? 'Acompanhando' : 'Acompanhar'}</button>` : ''}`;
  }
  charHtml() {
    const g = this.game, p = g.progression;
    const attr = (k, label, desc) => `<div class="attr"><b>${label}: ${p.attr[k]}</b><small>${desc}</small>${p.points ? `<button data-attr="${k}">+</button>` : ''}</div>`;
    const known = g.npcs.npcs.filter((n) => n.flags.lastTalkDay !== undefined).sort((a, b) => b.affinity - a.affinity).slice(0, 12)
      .map((n) => `<li>${esc(n.name)} <small>${esc(n.title)} · ${PERSONALITIES[n.personality].label}</small> <span>${'❤'.repeat(Math.round(n.affinity / 20))}</span></li>`).join('');
    return `<div class="char"><h3>${g.character?.name || 'Mira'} — Nível ${p.level}</h3><p>XP ${p.xp}/${p.xpNext} · Pontos disponíveis: <b>${p.points}</b></p>
      <p>❤ Vida ${Math.ceil(p.hp)}/${p.maxHp} · ⚡ Energia ${Math.ceil(p.energy)}/${p.maxEnergy} · ⚔ Ataque ${p.attack} · 🛡 Defesa ${p.defense} · ☠ Inimigos derrotados ${p.kills}</p>
      ${attr('str', 'Força', '+3 de ataque por ponto')}${attr('vit', 'Vigor', '+10 de vida máxima e defesa')}${attr('agi', 'Agilidade', '+10 de energia máxima')}
      <h3>Emotes</h3><button data-emote="strut">${g.player.emote === 'strut' ? 'Parar de desfilar' : 'Desfilar (Confident Strut)'}</button>
      <h3>Relações</h3><ul class="rel">${known || '<li>Converse com os habitantes para conhecê-los.</li>'}</ul></div>`;
  }
  settingsHtml() {
    const s = this.game.settings; const q = s.get('quality');
    const opt = (v, l) => `<option value="${v}" ${q === v ? 'selected' : ''}>${l}</option>`;
    return `<div class="settings">
      <label>Qualidade gráfica <select data-set="quality">${opt('auto', 'Automática')}${Object.entries(QUALITY_PRESETS).map(([k, v]) => opt(k, v.name)).join('')}</select><small>Reinicie o jogo para aplicar.</small></label>
      <label>Sensibilidade da câmera <input type="range" min="0.3" max="2.5" step="0.1" value="${s.get('sensitivity')}" data-set="sensitivity"></label>
      <label>Distância da câmera <input type="range" min="3" max="8" step="0.2" value="${s.get('cameraDistance')}" data-set="cameraDistance"></label>
      <label><input type="checkbox" data-set="invertY" ${s.get('invertY') ? 'checked' : ''}> Inverter eixo vertical</label>
      <label>Volume <input type="range" min="0" max="1" step="0.05" value="${s.get('volume')}" data-set="volume"></label>
      <label><input type="checkbox" data-set="showFps" ${s.get('showFps') ? 'checked' : ''}> Mostrar FPS e NPCs ativos</label>
      <label>Limite de quadros <select data-set="fpsCap"><option value="60" ${s.get('fpsCap') == 60 ? 'selected' : ''}>60 FPS</option><option value="30" ${s.get('fpsCap') == 30 ? 'selected' : ''}>30 FPS (economia de bateria)</option></select></label>
      ${import.meta.env.VITE_NO_HD ? '' : `<label><input type="checkbox" data-set="hdModels" ${s.get('hdModels') ? 'checked' : ''}> Personagens com texturas originais 2K (mais memória; reinicie)</label>`}
      <h3>🎮 Controle (gamepad)</h3>
      <p>${this.game.gamepad?.connected ? `Conectado: <b>${esc(this.game.gamepad.typeName())}</b> <small>${esc(this.game.gamepad.name.slice(0, 60))}</small>` : 'Nenhum controle detectado. Conecte um controle Xbox, PlayStation, Bluetooth ou USB e pressione qualquer botão.'}</p>
      <label>Zona morta dos analógicos <input type="range" min="0.05" max="0.4" step="0.01" value="${s.get('gpDeadzone') ?? 0.18}" data-set="gpDeadzone"></label>
      <label>Sensibilidade do analógico direito <input type="range" min="0.3" max="2.5" step="0.1" value="${s.get('gpLookSens') ?? 1}" data-set="gpLookSens"></label>
      <label><input type="checkbox" data-set="gpVibration" ${s.get('gpVibration') === false ? '' : 'checked'}> Vibração</label>
      <div class="remap">${GP_ACTIONS.map((a) => `<div><span>${esc(a.label)}</span><button data-remap="${a.id}"><kbd>${esc(this.game.gamepad?.glyphFor(a.id) ?? a.def)}</kbd> Alterar</button></div>`).join('')}<button id="gpReset">Restaurar padrão</button></div>
      <div class="row"><button id="btnSave">💾 Salvar agora</button><button id="btnQuit">🏠 Salvar e sair para o menu</button></div></div>`;
  }
  bindMenu(body) {
    const g = this.game;
    body.querySelectorAll('[data-use]').forEach((b) => b.addEventListener('click', () => { g.inventory.use(b.dataset.use); this.renderMenu(); }));
    body.querySelectorAll('[data-track]').forEach((b) => b.addEventListener('click', () => { g.quests.tracked = b.dataset.track; this.updateTracker(); this.renderMenu(); }));
    body.querySelectorAll('[data-jt]').forEach((b) => b.addEventListener('click', () => { this.journalTab = b.dataset.jt; this.renderMenu(); this.game.focusNav?.focusFirst($('menuBody')); }));
    body.querySelectorAll('[data-qd]').forEach((b) => b.addEventListener('click', () => { this.journalSel = b.dataset.qd; const id = b.dataset.qd; this.renderMenu(); $('menuBody').querySelector(`[data-qd="${id}"]`)?.focus(); }));
    body.querySelectorAll('[data-remap]').forEach((b) => b.addEventListener('click', async () => {
      const gp = g.gamepad; if (!gp.connected) { b.textContent = 'Conecte um controle'; return; }
      b.textContent = 'Pressione um botão...'; const idx = await gp.captureNext();
      const map = { ...(g.settings.get('gpMap') || {}) }; const cur = gp.map; const action = b.dataset.remap;
      const other = Object.keys(cur).find((k) => cur[k] === idx && k !== action); if (other) map[other] = cur[action]; // troca para não duplicar
      map[action] = idx; g.settings.set('gpMap', map); this.updatePrompts(); this.renderMenu();
    }));
    body.querySelector('#gpReset')?.addEventListener('click', () => { g.settings.set('gpMap', {}); this.updatePrompts(); this.renderMenu(); });
    body.querySelectorAll('[data-attr]').forEach((b) => b.addEventListener('click', () => { g.progression.spend(b.dataset.attr); this.renderMenu(); }));
    body.querySelectorAll('[data-emote]').forEach((b) => b.addEventListener('click', () => { g.player.emote = g.player.emote === 'strut' ? null : 'strut'; this.renderMenu(); }));
    body.querySelectorAll('[data-set]').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset.set; const v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? parseFloat(el.value) : el.value;
      g.settings.set(k, k === 'fpsCap' ? parseInt(v) : v);
      if (k === 'volume') g.audio.setVolume(v); if (k === 'cameraDistance') g.camera.dist = v;
    }));
    $('btnSave')?.addEventListener('click', () => { g.saveGame(); });
    $('btnQuit')?.addEventListener('click', () => { g.saveGame(true); location.reload(); });
  }
  // ---------- telas especiais ----------
  restDialog(fx) {
    const g = this.game; const ag = { n: { name: fx.label.split('(')[0].trim(), title: 'Descanso', personality: 'amigavel', affinity: 100 } };
    g.dialogueUI.show({ name: 'Cama', title: fx.label, affinity: 100, text: 'Descansar recupera toda a vida e energia e salva o progresso.', options: [
      { label: '🌙 Dormir até o amanhecer', action: () => { g.rest(true); g.dialogueUI.hide(); } },
      { label: '⏳ Descansar 3 horas', action: () => { g.rest(false); g.dialogueUI.hide(); } },
      { label: 'Cancelar', action: () => g.dialogueUI.hide() }
    ] });
    void ag;
  }
  noticeBoard() {
    const g = this.game; const avail = Object.keys(QUESTS).filter((id) => g.quests.status(id) === 'available' && QUESTS[id].type === 'side');
    const lines = avail.map((id) => `• ${QUESTS[id].title} — fale com ${g.npcs.byId.get(QUESTS[id].giver)?.name}`).join('\n');
    g.dialogueUI.show({ name: 'Quadro de avisos', title: 'Praça de Pedravale', affinity: 100, text: lines || 'Nenhum aviso novo. Volte outro dia!', options: [{ label: 'Fechar', action: () => g.dialogueUI.hide() }] });
  }
  knockout(onDone) { const el = $('fade'); el.classList.add('on'); $('fadeText').textContent = 'Você desmaiou...'; setTimeout(() => { onDone(); setTimeout(() => { el.classList.remove('on'); $('fadeText').textContent = ''; }, 500); }, 2600); }
  fade(text, mid) { const el = $('fade'); el.classList.add('on'); $('fadeText').textContent = text; setTimeout(() => { mid(); setTimeout(() => { el.classList.remove('on'); $('fadeText').textContent = ''; }, 600); }, 1200); }
}
