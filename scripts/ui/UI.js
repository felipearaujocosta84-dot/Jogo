import { bus } from '../core/EventBus.js';
import { ITEMS } from '../quests/Items.js';
import { QUESTS } from '../quests/QuestData.js';
import { formatHour } from '../core/MathUtil.js';
import { QUALITY_PRESETS } from '../core/Settings.js';
import { PERSONALITIES } from '../npcs/NpcDatabase.js';
import { REGIONS } from '../world/WorldLayout.js';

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
    $('btnMenu').addEventListener('click', () => this.openMenu());
    $('menuClose').addEventListener('click', () => this.closeMenu());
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
    $('btnStealth').classList.toggle('on', g.player.sneaking);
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
    const q = this.game.quests; const id = q.tracked; const el = $('questTracker');
    if (!id || q.status(id) !== 'active') { const favs = q.activeFavors(); el.innerHTML = favs.length ? `<b>🙏 Favores ativos: ${favs.length}</b>` : ''; el.style.display = favs.length ? '' : 'none'; return; }
    const st = q.stage(id); const s = q.state[id];
    const prog = st.obj.map((o, i) => (o.type === 'kill' || o.type === 'collect') ? ` (${s.progress[i]}/${o.count})` : '').join('');
    el.style.display = ''; el.innerHTML = `<b>${QUESTS[id].type === 'main' ? '⭐' : '📜'} ${esc(QUESTS[id].title)}</b><span>${esc(st.text)}${prog}</span>`;
  }
  setBoss(e) {
    const el = $('bossBar'); if (!e) { el.style.display = 'none'; return; }
    el.style.display = ''; el.querySelector('b').textContent = e.name; el.querySelector('i').style.width = `${Math.max(0, e.hp / e.maxHp * 100)}%`;
  }
  // ---------- menu do jogo ----------
  openMenu(tab) { if (tab) this.tab = tab; this.menuOpen = true; this.game.paused = true; $('gameMenu').classList.remove('hidden'); this.game.input.reset(); this.renderMenu(); this.game.audio.play('ui'); }
  closeMenu() { this.menuOpen = false; this.game.paused = false; $('gameMenu').classList.add('hidden'); }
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
  journalHtml() {
    const q = this.game.quests; const sections = { main: [], side: [] }; const done = [];
    for (const [id, Q] of Object.entries(QUESTS)) {
      const st = q.status(id); if (st === 'locked') continue;
      if (st === 'done') { done.push(`<li>✔ ${esc(Q.title)}</li>`); continue; }
      if (st !== 'active') continue;
      const stage = q.stage(id); const s = q.state[id];
      const objs = stage.obj.map((o, i) => `<li class="${q.objDone(id, i) ? 'ok' : ''}">${esc(stage.text)}${(o.type === 'kill' || o.type === 'collect') ? ` (${s.progress[i]}/${o.count})` : ''}</li>`).join('');
      sections[Q.type].push(`<div class="quest ${q.tracked === id ? 'tracked' : ''}"><h4>${Q.type === 'main' ? '⭐' : '📜'} ${esc(Q.title)}</h4><p>${esc(Q.desc)}</p><ul>${objs}</ul><button data-track="${id}">${q.tracked === id ? 'Acompanhando' : 'Acompanhar'}</button></div>`);
    }
    const favs = q.activeFavors().map((f) => { const n = this.game.npcs.byId.get(f.giver); const t = f.kind === 'fetch' ? `Levar ${f.count}× ${ITEMS[f.item].name} para ${n.name}` : `Entregar recado de ${n.name} a ${this.game.npcs.byId.get(f.target).name}`; return `<li>🙏 ${esc(t)}</li>`; }).join('');
    return `<h3>Missões principais</h3>${sections.main.join('') || '<p>Nenhuma ativa.</p>'}<h3>Missões secundárias</h3>${sections.side.join('') || '<p>Converse com os habitantes para encontrar missões.</p>'}<h3>Favores de NPCs</h3><ul>${favs || '<li>Nenhum favor ativo.</li>'}</ul><h3>Concluídas</h3><ul>${done.join('') || '<li>—</li>'}</ul>`;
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
      <div class="row"><button id="btnSave">💾 Salvar agora</button><button id="btnQuit">🏠 Salvar e sair para o menu</button></div></div>`;
  }
  bindMenu(body) {
    const g = this.game;
    body.querySelectorAll('[data-use]').forEach((b) => b.addEventListener('click', () => { g.inventory.use(b.dataset.use); this.renderMenu(); }));
    body.querySelectorAll('[data-track]').forEach((b) => b.addEventListener('click', () => { g.quests.tracked = b.dataset.track; this.updateTracker(); this.renderMenu(); }));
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
