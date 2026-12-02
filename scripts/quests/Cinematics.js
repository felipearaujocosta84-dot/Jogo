import * as B from '../core/babylon.js';
import { bus } from '../core/EventBus.js';
import { SCENES } from './StoryScenes.js';
import { PLAYER_NAME } from './DialogueData.js';
import { ENEMY_TYPES, MONSTER_MODELS } from '../combat/EnemyData.js';
import { AnimationController } from '../core/AnimationController.js';

const $ = (id) => document.getElementById(id);
const fill = (t) => String(t).replaceAll('{nome}', PLAYER_NAME);
const VILLAINS = { malkor: 'Malkor, o Arauto Cinzento', kage: 'Kage, a Lâmina Sombria' };

// Cenas cinematográficas: câmera com enquadramentos próprios (plano aberto, close, sobre o ombro, plano geral),
// faixas de cinema, retratos, nome de quem fala, texto com digitação, escolhas e opção de pular.
export class Cinematics {
  constructor(game) {
    this.game = game; this.queue = []; this.active = null; this.seen = new Set();
    this.el = $('cine'); this.box = $('cineBox');
    bus.on('story:scene', ({ id }) => this.enqueue(id));
    this.box.addEventListener('click', (e) => { if (e.target.closest('button')) return; this.advance(); });
    $('cineSkip').addEventListener('click', (e) => { e.stopPropagation(); this.skip(); });
    this.camPos = new B.Vector3(); this.camTgt = new B.Vector3();
  }
  enqueue(id, force) {
    if (!SCENES[id] || (this.seen.has(id) && !force)) return Promise.resolve();
    return new Promise((res) => { this.queue.push({ id, res }); if (!this.active) this._next(); });
  }
  play(id) { return this.enqueue(id, true); }
  _next() {
    const it = this.queue.shift(); if (!it) return;
    const sc = SCENES[it.id]; const g = this.game;
    this.active = { id: it.id, sc, i: -1, res: it.res, t: 0, typed: 0, line: null };
    this.seen.add(it.id);
    if (g.horse?.mounted) g.horse.dismount(true); // cenas acontecem a pé
    g.input.reset(); g.player.vel?.set(0, 0, 0); if (g.player.state === 'move') g.player.setState('talk');
    if (g.dialogue?.ag) g.dialogue.close();
    if (g.ui?.menuOpen) g.ui.closeMenu();
    document.body.classList.add('cine'); this.el.classList.remove('hidden');
    const cam = g.camera.cam; this.camPos.copyFrom(cam.position); this.camTgt.copyFrom(g.camera.target);
    this.other = sc.lines.find((l) => l.who !== 'mira' && l.who !== 'narrator')?.who || null;
    if (sc.actor) this._spawnActor(sc.actor);
    this._line(0);
  }
  // figura temporária (projeção do vilão) para a cena
  async _spawnActor(a) {
    const g = this.game; const def = ENEMY_TYPES[a.who]; const p = g.player.pos; const yaw = g.player.yaw;
    if (a.real) { const e = g.enemies.list.find((x) => x.type === a.who && x.alive); if (e) { this.actorPos = e.pos; this.actorEnemy = e; return; } }
    const pos = new B.Vector3(p.x + Math.sin(yaw) * a.dist, 0, p.z + Math.cos(yaw) * a.dist); pos.y = g.terrain.height(pos.x, pos.z);
    this.actorPos = pos;
    try {
      const lib = await g.enemies.libFor(def.model);
      if (!this.active) return;
      const inst = g.characters.instantiate(lib, `cine_${a.who}`, def.tint ? { tint: def.tint, variantKey: 'enemy_' + a.who } : {});
      inst.pivot.position.copyFrom(pos); inst.pivot.scaling.setAll(def.scale); inst.pivot.rotation.y = Math.atan2(p.x - pos.x, p.z - pos.z);
      const anim = new AnimationController(inst.groups, MONSTER_MODELS[def.model].anims);
      anim.play('taunt', { onEnd: () => anim.play('idle') }) || anim.play('idle');
      this.actor = { inst, anim }; g.effects.spores(pos.add(new B.Vector3(0, 1, 0)), 2);
    } catch (e) { console.warn(e); }
  }
  _cond(l) { const f = this.game.quests.flags; return !l.if || Object.entries(l.if).every(([k, v]) => f[k] === v); }
  _line(i) {
    const a = this.active; const lines = a.sc.lines;
    while (i < lines.length && !this._cond(lines[i])) i++;
    if (i >= lines.length) { this._finish(); return; }
    a.i = i; const l = a.line = lines[i]; a.typed = 0; a.full = fill(l.text); a.t = 0;
    const g = this.game; const who = l.who;
    const name = who === 'mira' ? PLAYER_NAME : who === 'narrator' ? '' : VILLAINS[who] || g.npcs.byId.get(who)?.name || who;
    $('cineName').textContent = name; $('cineName').style.display = name ? '' : 'none';
    this.box.classList.toggle('narrator', who === 'narrator');
    const img = $('cinePortrait'); img.classList.remove('show'); img.removeAttribute('src');
    if (who !== 'narrator') g.portraits.get(who).then((url) => { if (url && this.active?.line === l) { img.src = url; img.classList.add('show'); } });
    $('cineText').textContent = ''; $('cineChoices').innerHTML = ''; $('cineHint').style.visibility = 'hidden';
    // animação original do personagem que fala (quando existe)
    if (l.anim) {
      if (who === 'mira') { const map = { idle: 'idle', strut: 'strut', pickup: 'pickup', block: 'block' }; g.player.anim.play(map[l.anim] || 'idle', { restart: true, loop: l.anim !== 'pickup' }); }
      else { const ag = g.npcs.agents.get(who); if (ag) ag.body.anim.play(l.anim, { restart: true, onEnd: () => ag.body.anim.play('idle') }); }
    }
    this._shot(l);
    bus.emit('sfx', 'ui');
  }
  _speakerPos(who) {
    const g = this.game;
    if (who === 'mira') return { p: g.player.pos, h: 1.45 };
    if (VILLAINS[who]) return { p: this.actorPos || g.player.pos, h: 1.5 * (ENEMY_TYPES[who]?.scale || 1) };
    const ag = g.npcs.agents.get(who); if (ag) return { p: ag.pos, h: 1.05 * ag.n.appearance.scale };
    return null;
  }
  // calcula o enquadramento da fala
  _shot(l) {
    const g = this.game; const a = this.active; const sc = a.sc; const shot = l.shot || 'close';
    const me = this._speakerPos('mira'); const otherKey = l.who === 'mira' ? this.other : l.who;
    const other = otherKey ? this._speakerPos(otherKey) : null;
    const head = (s) => new B.Vector3(s.p.x, s.p.y + s.h, s.p.z);
    let pos, tgt;
    if (shot === 'establish' || (!other && l.who !== 'mira' && shot !== 'close')) {
      const f = sc.focus || { x: me.p.x, z: me.p.z }; const fy = g.terrain.height(f.x, f.z);
      a.orbit = { cx: f.x, cz: f.z, y: fy, r: 26, h: 14, ang: Math.atan2(g.camera.cam.position.x - f.x, g.camera.cam.position.z - f.z) };
      return;
    }
    a.orbit = null;
    const S = l.who === 'mira' ? me : (this._speakerPos(l.who) || me); const L = l.who === 'mira' ? (other || me) : me;
    let dir = new B.Vector3(L.p.x - S.p.x, 0, L.p.z - S.p.z); if (dir.lengthSquared() < 0.01) dir = new B.Vector3(Math.sin(g.player.yaw), 0, Math.cos(g.player.yaw)); dir.normalize();
    const side = new B.Vector3(dir.z, 0, -dir.x);
    if (shot === 'close') { pos = head(S).add(dir.scale(l.who === 'mira' ? 2.8 : 1.8 + S.h * 0.35)).add(side.scale(0.55)); pos.y += 0.05; tgt = head(S); }
    else if (shot === 'over') { pos = head(L).add(dir.scale(-1.4)).add(side.scale(0.65)); pos.y += 0.25; tgt = head(S); if (L === S) pos = head(S).add(dir.scale(-2.2)).add(side.scale(0.8)); }
    else { const M = B.Vector3.Center(S.p, L.p); const d = Math.max(4, B.Vector3.Distance(S.p, L.p) * 1.6); pos = M.add(side.scale(d)).add(new B.Vector3(0, 2.2, 0)); tgt = M.add(new B.Vector3(0, 1.1, 0)); }
    const gy = g.terrain.height(pos.x, pos.z) + 0.4; if (pos.y < gy) pos.y = gy;
    a.target = { pos, tgt };
  }
  update(dt) {
    const a = this.active; if (!a) return;
    const g = this.game; a.t += dt;
    // digitação do texto
    if (a.typed < a.full.length) { a.typed = Math.min(a.full.length, a.typed + dt * 48); $('cineText').textContent = a.full.slice(0, Math.floor(a.typed)); if (a.typed >= a.full.length) this._typed(); }
    // câmera: interpola até o enquadramento, com leve movimento contínuo
    let pos, tgt;
    if (a.orbit) { const o = a.orbit; o.ang += dt * 0.06; pos = new B.Vector3(o.cx + Math.sin(o.ang) * o.r, o.y + o.h, o.cz + Math.cos(o.ang) * o.r); tgt = new B.Vector3(o.cx, o.y + 3, o.cz); }
    else if (a.target) { pos = a.target.pos.add(new B.Vector3(Math.sin(a.t * 0.4) * 0.08, Math.sin(a.t * 0.3) * 0.04, 0)); tgt = a.target.tgt; }
    if (pos) { const k = Math.min(1, dt * 3.2); this.camPos = B.Vector3.Lerp(this.camPos, pos, k); this.camTgt = B.Vector3.Lerp(this.camTgt, tgt, k); }
    const cam = g.camera.cam; cam.position.copyFrom(this.camPos); cam.setTarget(this.camTgt);
    this.actor?.anim.update(dt);
  }
  _typed() {
    const l = this.active.line;
    if (l.choices) {
      const box = $('cineChoices'); box.innerHTML = '';
      l.choices.forEach((c, k) => { const b = document.createElement('button'); b.className = 'dlg-opt quest'; b.textContent = c.label; b.addEventListener('click', (e) => { e.stopPropagation(); this.choose(k); }); box.appendChild(b); });
      this.game.focusNav?.focusFirst(box);
    } else $('cineHint').style.visibility = 'visible';
  }
  advance() {
    const a = this.active; if (!a) return;
    if (a.typed < a.full.length) { a.typed = a.full.length; $('cineText').textContent = a.full; this._typed(); return; }
    if (a.line.choices) return;
    this._line(a.i + 1);
  }
  choose(k) {
    const a = this.active; const c = a.line.choices?.[k]; if (!c) return;
    const g = this.game; Object.assign(g.quests.flags, c.set || {});
    for (const [npc, v] of Object.entries(c.affinity || {})) { const n = g.npcs.byId.get(npc); if (n) n.affinity = Math.max(0, Math.min(100, n.affinity + v)); }
    (g.quests.flags.choices ||= []).push({ scene: a.id, choice: c.label });
    bus.emit('sfx', 'quest'); this._line(a.i + 1);
  }
  // pula até a próxima escolha (escolhas nunca são puladas) ou até o fim
  skip() {
    const a = this.active; if (!a) return;
    const lines = a.sc.lines;
    for (let i = a.i + (a.line?.choices && a.typed >= a.full.length ? 0 : 1); i < lines.length; i++) {
      if (!this._cond(lines[i])) continue;
      if (lines[i].choices) { if (i !== a.i) this._line(i); a.typed = a.full.length; $('cineText').textContent = a.full; this._typed(); return; }
    }
    this._finish();
  }
  _finish() {
    const a = this.active; const g = this.game; if (!a) return;
    this.active = null;
    if (this.actor) { this.actor.inst.dispose(); this.actor = null; } this.actorPos = null; this.actorEnemy = null;
    document.body.classList.remove('cine'); this.el.classList.add('hidden');
    if (['talk', 'action'].includes(g.player.state)) g.player.setState('move');
    g.player.anim.play('idle');
    g.camera.yaw = g.player.yaw; g.camera.target.copyFrom(g.player.pos);
    a.res?.();
    if (a.id === 'ending') bus.emit('story:credits');
    if (this.queue.length) setTimeout(() => this._next(), 200);
  }
  serialize() { return [...this.seen]; }
  restore(list) { this.seen = new Set(list || []); }
}
