import * as B from '../core/babylon.js';
import { wrapAngle } from '../core/MathUtil.js';
import { Enemy } from './Enemy.js';
import { ENEMY_TYPES, CAMPS, MONSTER_MODELS } from './EnemyData.js';
import { bus } from '../core/EventBus.js';

export const NPC_MODEL_URL = 'assets/npcs/mushroom/mushroom_mobile.glb';

// Ativa acampamentos de inimigos por distância, controla respawn (em horas de jogo) e barras de vida.
export class EnemyManager {
  constructor(game) {
    this.game = game; this.active = new Map(); this.dead = {}; this.timer = 0; this.list = [];
    this.auraMat = new B.StandardMaterial('auraMat', game.scene); this.auraMat.diffuseColor = new B.Color3(0.7, 0.2, 1); this.auraMat.emissiveColor = new B.Color3(0.6, 0.2, 0.9); this.auraMat.alpha = 0.35; this.auraMat.disableLighting = true; this.auraMat.backFaceCulling = false;
    this.shieldMat = new B.StandardMaterial('shieldMat', game.scene); this.shieldMat.emissiveColor = new B.Color3(0.4, 0.7, 1); this.shieldMat.alpha = 0.25; this.shieldMat.disableLighting = true;
    this.barsEl = document.getElementById('enemyBars'); this.bars = [];
    bus.on('enemy:killed', (e) => this.onKilled(e));
  }
  // Modelos de criaturas carregados sob demanda (o do cogumelo já vem compartilhado com os NPCs)
  async init() { this.libs = {}; this.lib = await this.libFor('mushroom'); }
  libFor(model) {
    if (!this.libs[model]) { const m = MONSTER_MODELS[model]; const hd = this.game.settings.get('hdModels') && m.hd; this.libs[model] = this.game.characters.load(hd ? m.hd : m.url, { rootMotion: m.rootMotion }); }
    return this.libs[model];
  }
  // ---------- acampamentos das missões ----------
  get questCamps() { return this._questCamps || []; }
  setQuestCamps(list) {
    const ids = new Set(list.map((c) => c.id));
    for (const c of this.questCamps) if (!ids.has(c.id)) this.despawnCamp(c.id);
    this._questCamps = list;
  }
  campById(id) { return CAMPS.find((c) => c.id === id) || this.questCamps.find((c) => c.id === id); }
  revive(id) { if (this.dead[id]) delete this.dead[id]; }
  // ondas de inimigos (eventos de proteção): surgem na hora, já agressivos
  async spawnTemporary(camp) { await this.spawnCamp(camp); for (const e of this.active.get(camp.id) || []) { e.camp = camp; e.setState('chase'); } }
  campAlive(camp) { const d = this.dead[camp.id]; if (!d) return true; return this.game.totalHours() >= d.respawnAt; }

  update(dt, player) {
    this.timer -= dt;
    if (this.timer <= 0 && this.lib) {
      this.timer = 0.8;
      for (const camp of [...CAMPS, ...this.questCamps]) {
        const d = Math.hypot(player.pos.x - camp.x, player.pos.z - camp.z);
        const on = this.active.has(camp.id);
        if (!on && d < 90 && this.campAlive(camp) && !this.spawning?.has(camp.id)) {
          if (camp.quest && !this.game.quests.campAllowed(camp)) continue;
          this.spawnCamp(camp);
        } else if (on && d > 125) this.despawnCamp(camp.id);
      }
    }
    // durante cenas cinematográficas as criaturas ficam paradas
    if (!this.game.cinematics?.active) for (const e of this.list) e.update(dt, player);
    else for (const e of this.list) { e.anim.update(dt); }
    this._bars();
  }
  async spawnCamp(camp) {
    (this.spawning ||= new Set()).add(camp.id);
    try {
      const libs = {}; for (const t of new Set(camp.list)) libs[t] = await this.libFor(ENEMY_TYPES[t].model);
      if (this.active.has(camp.id)) return;
      const ens = camp.list.map((t, i) => {
        const a = i / camp.list.length * Math.PI * 2; const home = { x: camp.x + Math.cos(a) * 2, z: camp.z + Math.sin(a) * 2, r: camp.r };
        const e = new Enemy(this.game, libs[t], t, ENEMY_TYPES[t], home, `${camp.id}_${i}`); e.camp = camp; return e;
      });
      this.active.set(camp.id, ens); this._rebuild();
      if (ens.some((e) => e.def.boss)) bus.emit('boss', ens[0]);
    } catch (e) { console.error('Falha ao criar acampamento', camp.id, e); }
    finally { this.spawning.delete(camp.id); }
  }
  async summon(boss, type, n) {
    const lib = await this.libFor(ENEMY_TYPES[type].model);
    const ens = this.active.get(boss.camp.id); if (!ens) return;
    for (let i = 0; i < n; i++) { const e = new Enemy(this.game, lib, type, ENEMY_TYPES[type], { x: boss.pos.x + (i ? 3 : -3), z: boss.pos.z + 2, r: 6 }, `${boss.camp.id}_s${i}_${Date.now()}`); e.camp = boss.camp; e.summon = true; e.setState('chase'); ens.push(e); }
    this._rebuild();
  }
  despawnCamp(id) { const ens = this.active.get(id); if (!ens) return; ens.forEach((e) => e.dispose()); this.active.delete(id); this._rebuild(); }
  _rebuild() { this.list = [...this.active.values()].flat(); }
  onKilled({ enemy }) {
    const g = this.game; const def = enemy.def;
    g.progression.addXp(def.xp); g.progression.kills++;
    for (const [item, p, a, b] of def.loot) if (Math.random() < p) g.inventory.add(item, item === 'coins' ? Math.round(a + Math.random() * (b - a)) : 1);
    g.effects.text(enemy.pos.add(new B.Vector3(0, 2, 0)), `+${def.xp} XP`, 'xp');
    const camp = enemy.camp; const ens = this.active.get(camp.id) || [];
    if (ens.every((e) => !e.alive)) {
      if (!camp.id.startsWith('q_protect')) this.dead[camp.id] = { respawnAt: g.totalHours() + (camp.quest || camp.questCamp ? 1e9 : camp.respawnHours || 6) };
      if (camp.title) bus.emit('banner', { title: 'Chefe derrotado!', text: camp.title });
      if (!camp.id.startsWith('q_protect')) setTimeout(() => { if (this.active.get(camp.id) === ens && ens.every((e) => !e.alive)) this.despawnCamp(camp.id); }, 4000);
    }
  }
  nearestTarget(pos, range, yaw) {
    let best = null, bd = range;
    for (const e of this.list) {
      if (!e.alive) continue; const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z); if (d > bd) continue;
      if (Math.abs(wrapAngle(Math.atan2(e.pos.x - pos.x, e.pos.z - pos.z) - yaw)) > 1.6 && d > 2) continue;
      best = e; bd = d;
    }
    return best;
  }
  _bars() {
    const cam = this.game.scene.activeCamera; const eng = this.game.engine; const w = eng.getRenderWidth(), h = eng.getRenderHeight();
    const sx = window.innerWidth / w, sy = window.innerHeight / h; const tm = cam.getViewMatrix().multiply(cam.getProjectionMatrix()); const vp = cam.viewport.toGlobal(w, h);
    const p = this.game.player.pos; let i = 0;
    for (const e of this.list) {
      if (!e.alive || e.def.boss) continue; if (Math.hypot(e.pos.x - p.x, e.pos.z - p.z) > 22 || (e.state === 'idle' && e.hp >= e.maxHp)) continue;
      if (!this.bars[i]) { const el = document.createElement('div'); el.className = 'ebar'; el.innerHTML = '<i></i>'; this.barsEl.appendChild(el); this.bars[i] = el; }
      const el = this.bars[i++]; const sp = B.Vector3.Project(e.pos.add(new B.Vector3(0, 1.9 * e.def.scale, 0)), B.Matrix.IdentityReadOnly, tm, vp);
      if (sp.z < 0 || sp.z > 1) { el.style.display = 'none'; continue; }
      el.style.display = ''; el.style.transform = `translate(${sp.x * sx - 30}px, ${sp.y * sy}px)`; el.firstChild.style.width = `${Math.max(0, e.hp / e.maxHp * 100)}%`;
    }
    for (; i < this.bars.length; i++) this.bars[i].style.display = 'none';
    const boss = this.list.find((e) => e.def.boss && e.alive && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 40);
    this.game.hud?.setBoss(boss);
  }
  serialize() { return { dead: this.dead }; }
  restore(d) { if (d) this.dead = d.dead || {}; }
}
