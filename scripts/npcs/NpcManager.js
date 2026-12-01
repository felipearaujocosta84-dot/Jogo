import * as B from '../core/babylon.js';
import { lerpAngle, rng, clamp } from '../core/MathUtil.js';
import { AnimationController } from '../core/AnimationController.js';
import { NPC_ANIMS, NPC_ROOT_MOTION, ACTIVITY_ANIMS } from './NpcAnimations.js';
import { decideActivity, hashId, ACTIVITY_LABEL } from './NpcRoutines.js';
import { PROFESSIONS } from './NpcDatabase.js';
import { RegionManager } from '../world/RegionManager.js';
import { FARMS, regionById } from '../world/WorldLayout.js';
import { bus } from '../core/EventBus.js';
import { CHAT_LINES, greetingFor } from '../quests/DialogueData.js';

// Modelos de habitantes registrados. Para adicionar diversidade (rostos, cabelos, roupas, corpos),
// basta registrar novos GLBs aqui e definir appearance.model no cadastro do NPC.
export const NPC_MODELS = {
  mushroom: { url: 'assets/npcs/mushroom/mushroom_mobile.glb', hd: 'assets/npcs/mushroom/Npc_AI_Mushroom_Sprite_20261201_animated_mixamo_All_animation.glb', anims: NPC_ANIMS }
};
const WALK = 1.35, SIM_SPEED = 3.5;

// Gerenciador central: TODOS os NPCs existem como dados e seguem suas rotinas (simulação simplificada);
// apenas os mais próximos ganham um corpo 3D animado (limite por qualidade gráfica), reaproveitado de um pool.
export class NpcManager {
  constructor(game, records) {
    this.game = game; this.npcs = records; this.byId = new Map(records.map((n) => [n.id, n]));
    this.agents = new Map(); this.pool = []; this.libs = {}; this.simTimer = 0; this.actTimer = 0; this.creating = false;
    this.pois = RegionManager.staticPois();
    this.bubbleLayer = document.getElementById('bubbles'); this.bubbles = [];
  }
  async init() {
    for (const [k, m] of Object.entries(NPC_MODELS)) this.libs[k] = await this.game.characters.load(this.game.settings.get('hdModels') ? m.hd : m.url, { rootMotion: NPC_ROOT_MOTION });
    const now = this.game.totalHours();
    for (const n of this.npcs) if (n.state.x == null) { this.chooseNext(n, now); const p = this.targetPos(n); n.state.x = p.x; n.state.z = p.z; n.state.arrived = true; if (n.state.indoorPlanned) n.state.indoor = true; }
  }

  // ---------- localização ----------
  poi(tag) { return this.pois[tag]; }
  targetPos(n) {
    const st = n.state; if (st.tx != null) return { x: st.tx, z: st.tz };
    return { x: n.state.x ?? 0, z: n.state.z ?? 0 };
  }
  _resolvePoint(n, tag, activity) {
    const p = this.pois[tag]; const R = rng((hashId(n.id) ^ hashId(tag + activity)) >>> 0);
    if (!p) { const reg = regionById[n.region]; return { x: reg.x + (R() - 0.5) * 20, z: reg.z + (R() - 0.5) * 20 }; }
    // campos de cultivo: ponto aleatório dentro do campo
    const fi = ['farm1', 'farm2', 'farm3'].indexOf(tag);
    if (fi >= 0) { const f = FARMS[fi]; const lx = (R() - 0.5) * (f.w - 4), lz = (R() - 0.5) * (f.d - 4); return { x: f.x + lx * Math.cos(f.rot) + lz * Math.sin(f.rot), z: f.z - lx * Math.sin(f.rot) + lz * Math.cos(f.rot) }; }
    const spread = activity === 'socialize' ? 4 : ['shop', 'eat', 'drink'].includes(activity) ? 2.6 : activity === 'work' ? 1.8 : 3;
    const a = R() * Math.PI * 2, d = 0.8 + R() * spread;
    // espalha à frente da fachada (lado de fora do prédio)
    if (p.face !== undefined) { const fa = p.face + (R() - 0.5) * 2.2; return { x: p.x + Math.sin(fa) * d * 0.9, z: p.z + Math.cos(fa) * d * 0.9 }; }
    return { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d };
  }
  chooseNext(n, now) {
    const hour = now % 24, day = Math.floor(now / 24);
    // NPCs importantes para a missão atual esperam no local da história (não dormem nem entram em casa)
    const hold = this.game.quests?.storyHold(n.id);
    if (hold) {
      const st = n.state; let x, z;
      if (hold.x != null) { x = hold.x + 1.5; z = hold.z + 1.5; }
      else if (!st.indoor && st.activity !== 'sleep' && st.x != null && st.activity === 'story') { x = st.tx ?? st.x; z = st.tz ?? st.z; }
      else { const p = this._resolvePoint(n, n.work, 'work'); x = p.x; z = p.z; }
      Object.assign(st, { activity: 'story', poi: n.work, anims: 'work_lead', endAbs: now + 0.4, indoorPlanned: false, indoor: false, tx: x, tz: z });
      if (st.x == null || Math.hypot(st.x - x, st.z - z) > 0.5) st.arrived = false;
      const ag = this.agents.get(n.id); if (ag && !st.arrived) ag.repath = true;
      return;
    }
    const act = decideActivity(n, hour, day);
    const st = n.state; const dur = ((act.until - hour + 24) % 24) || 0.5;
    st.activity = act.activity; st.poi = act.poi; st.anims = act.anims || null; st.endAbs = now + Math.max(0.25, dur);
    st.indoorPlanned = !!act.indoor; st.arrived = false; st.indoor = false;
    const pt = act.indoor ? (this.pois[act.poi] || this._resolvePoint(n, act.poi, act.activity)) : this._resolvePoint(n, act.poi, act.activity);
    st.tx = pt.x; st.tz = pt.z;
    const ag = this.agents.get(n.id); if (ag) ag.repath = true;
  }

  // ---------- simulação de todos (barata) ----------
  simulate(dtReal, dtHours) {
    const now = this.game.totalHours();
    for (const n of this.npcs) {
      const s = n.state; const need = n.needs;
      if (s.activity === 'sleep') need.energy = Math.min(100, need.energy + dtHours * 12); else need.energy = Math.max(0, need.energy - dtHours * 3.5);
      need.hunger = Math.max(0, need.hunger - dtHours * 5); need.thirst = Math.max(0, need.thirst - dtHours * 7);
      if (s.activity === 'socialize' && s.arrived) need.social = Math.min(100, need.social + dtHours * 30); else need.social = Math.max(0, need.social - dtHours * 4);
      if (['eat', 'home'].includes(s.activity) && s.arrived) { need.hunger = Math.min(100, need.hunger + dtHours * 90); need.thirst = Math.min(100, need.thirst + dtHours * 40); }
      if (s.activity === 'drink' && s.arrived) need.thirst = Math.min(100, need.thirst + dtHours * 120);
      if (s.talking) continue;
      if (now >= s.endAbs || (n.key && s.activity !== 'story' && this.game.quests?.storyHold(n.id))) this.chooseNext(n, now);
      if (this.agents.has(n.id)) continue;
      // deslocamento simplificado (sem corpo 3D)
      if (!s.arrived) {
        const dx = s.tx - s.x, dz = s.tz - s.z; const d = Math.hypot(dx, dz); const step = SIM_SPEED * dtReal;
        if (d <= step) { s.x = s.tx; s.z = s.tz; s.arrived = true; s.indoor = s.indoorPlanned; }
        else { s.x += dx / d * step; s.z += dz / d * step; }
      }
    }
  }

  // ---------- ativação por distância ----------
  updateActivation() {
    const p = this.game.player.pos; const q = this.game.quality; const R = q.npcRadius, max = q.maxNpcs;
    const cand = [];
    for (const n of this.npcs) {
      const s = n.state; if (s.indoor) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z); const active = this.agents.has(n.id);
      if (d > (active ? R * 1.15 : R)) continue;
      // fora da grade de navegação (ex.: cabana do ermitão) o NPC anda em linha reta
      cand.push({ n, d: d - (active ? 6 : 0) });
    }
    cand.sort((a, b) => a.d - b.d);
    const keep = new Set(cand.slice(0, max).map((c) => c.n.id));
    for (const [id, ag] of this.agents) if (!keep.has(id) && !ag.n.state.talking) this.release(ag);
    for (const c of cand.slice(0, max)) if (!this.agents.has(c.n.id)) { this.activate(c.n); break; } // 1 por vez
  }
  activate(n) {
    let body = this.pool.find((b) => b.model === n.appearance.model);
    if (body) this.pool.splice(this.pool.indexOf(body), 1);
    else body = this._createBody(n.appearance.model);
    const lib = this.libs[n.appearance.model];
    // material por profissão (compartilhado entre NPCs da mesma profissão)
    const prof = PROFESSIONS[n.profession]; const key = `npc_${n.profession}`;
    let mat = lib.materialVariants.get(key);
    if (!mat) { const base = body.baseMat; mat = base.clone(base.name + key); if (mat.albedoColor) mat.albedoColor = new B.Color3(...prof.tint); lib.materialVariants.set(key, mat); }
    body.inst.meshes.forEach((m) => { if (m.material) m.material = mat; });
    body.inst.pivot.setEnabled(true); body.inst.pivot.scaling.setAll(n.appearance.scale);
    const s = n.state; const y = this.game.terrain.height(s.x, s.z);
    body.inst.pivot.position.set(s.x, y, s.z);
    body.inst.meshes.forEach((m) => this.game.shadowCasters?.add(m));
    const ag = { n, body, pos: new B.Vector3(s.x, y, s.z), yaw: s.yaw ?? 0, path: null, pi: 0, repath: !s.arrived, mode: s.arrived ? 'act' : 'walk', animT: 0, greetT: -999, chat: null };
    this.agents.set(n.id, ag);
    if (ag.mode === 'act') this._actAnim(ag, true); else body.anim.play('walk');
  }
  _createBody(model) {
    const lib = this.libs[model]; const id = `npcBody_${this.agents.size + this.pool.length}_${Date.now() % 100000}`;
    const inst = this.game.characters.instantiate(lib, id);
    const anim = new AnimationController(inst.groups, NPC_MODELS[model].anims);
    inst.meshes.forEach((m) => { m.receiveShadows = false; });
    return { model, inst, anim, baseMat: inst.meshes.find((m) => m.material)?.material };
  }
  release(ag) {
    const s = ag.n.state; s.x = ag.pos.x; s.z = ag.pos.z; s.yaw = ag.yaw;
    if (ag.chat) this._endChat(ag);
    ag.body.anim.stopAll(); ag.body.inst.pivot.setEnabled(false);
    ag.body.inst.meshes.forEach((m) => this.game.shadowCasters?.remove(m));
    this.pool.push(ag.body); this.agents.delete(ag.n.id);
  }

  // ---------- NPCs ativos ----------
  update(dt) {
    const g = this.game; const dtH = dt * g.dayNight.speed;
    this.simTimer += dt; if (this.simTimer > 0.5) { this.simulate(this.simTimer, this.simTimer * g.dayNight.speed); this.simTimer = 0; }
    this.actTimer -= dt; if (this.actTimer <= 0) { this.actTimer = 0.35; this.updateActivation(); }
    const pp = g.player.pos;
    for (const ag of this.agents.values()) this._updateAgent(ag, dt, pp);
    this._updateBubbles(dt);
  }
  _updateAgent(ag, dt, pp) {
    const n = ag.n, s = n.state, g = this.game, anim = ag.body.anim;
    ag.animT -= dt; ag.greetT -= dt;
    const dPlayer = Math.hypot(pp.x - ag.pos.x, pp.z - ag.pos.z);
    if (s.talking) { this._face(ag, pp, dt); anim.update(dt); this._sync(ag); return; }
    if (ag.repath) {
      ag.repath = false; const nav = g.regions.navFor(ag.pos.x, ag.pos.z);
      ag.path = nav ? nav.findPath(ag.pos.x, ag.pos.z, s.tx, s.tz) : null;
      if (!ag.path) ag.path = [[s.tx, s.tz]];
      ag.pi = 0; ag.mode = 'walk'; anim.play('walk'); if (ag.chat) this._endChat(ag);
    }
    if (ag.mode === 'walk') {
      const tgt = ag.path[ag.pi]; const dx = tgt[0] - ag.pos.x, dz = tgt[1] - ag.pos.z; const d = Math.hypot(dx, dz);
      const late = g.weather.cur.rain > 0.5 && !s.indoorPlanned ? 1.9 : 1;
      const sp = WALK * late;
      if (d < 0.35) { ag.pi++; if (ag.pi >= ag.path.length) this._arrive(ag); }
      else {
        let vx = dx / d * sp, vz = dz / d * sp;
        // desvia da protagonista
        if (dPlayer < 1.2) { vx += (ag.pos.x - pp.x) / dPlayer * 1.2; vz += (ag.pos.z - pp.z) / dPlayer * 1.2; }
        ag.pos.x += vx * dt; ag.pos.z += vz * dt; ag.yaw = lerpAngle(ag.yaw, Math.atan2(vx, vz), Math.min(1, dt * 8));
        anim.play(late > 1 ? 'run' : 'walk', { speed: late > 1 ? 0.75 : 1 });
      }
    } else if (ag.mode === 'act') {
      // cumprimenta a protagonista quando ela se aproxima
      if (dPlayer < 4 && ag.greetT < -60 && n.affinity >= 35 && !ag.chat && Math.random() < 0.02 + n.traits.social * 0.03) {
        ag.greetT = 0; const kind = n.affinity > 70 ? 'bow' : 'wave';
        anim.play(kind, { restart: true, onEnd: () => this._actAnim(ag, true) });
        this.say(ag, greetingFor(n, g), 3); ag.animT = 4;
        ag.faceTarget = { x: pp.x, z: pp.z };
      }
      if (ag.faceTarget) this._face(ag, ag.faceTarget, dt);
      if (ag.animT <= 0) this._actAnim(ag);
      if (s.activity === 'socialize' && !ag.chat && Math.random() < dt * 0.5) this._tryChat(ag);
      if (ag.chat) this._chatTick(ag, dt);
    }
    ag.pos.y = Math.max(g.terrain.height(ag.pos.x, ag.pos.z), g.collision.surfaceHeight(ag.pos.x, ag.pos.z));
    anim.update(dt); this._sync(ag);
  }
  _sync(ag) { const p = ag.body.inst.pivot; p.position.copyFrom(ag.pos); p.rotation.y = ag.yaw; ag.n.state.x = ag.pos.x; ag.n.state.z = ag.pos.z; }
  _face(ag, t, dt) { ag.yaw = lerpAngle(ag.yaw, Math.atan2(t.x - ag.pos.x, t.z - ag.pos.z), Math.min(1, dt * 5)); }
  _arrive(ag) {
    const s = ag.n.state; s.arrived = true;
    if (s.indoorPlanned) { s.indoor = true; this.release(ag); return; }
    ag.mode = 'act'; ag.faceTarget = null;
    const poi = this.pois[s.poi];
    if (poi?.building || poi?.face !== undefined) ag.faceTarget = { x: poi.building?.x ?? poi.x, z: poi.building?.z ?? poi.z };
    if (s.poi === 'plaza' || s.activity === 'socialize') ag.faceTarget = null;
    this._actAnim(ag, true);
  }
  _actAnim(ag, force) {
    const s = ag.n.state; const list = ACTIVITY_ANIMS[s.anims] || ACTIVITY_ANIMS.wander;
    const R = Math.random; const pick = list[Math.floor(R() * list.length)];
    if (!ag.body.anim.play(pick)) ag.body.anim.play('idle');
    ag.animT = 6 + R() * 8;
  }

  // ---------- conversas entre NPCs ----------
  _tryChat(ag) {
    for (const o of this.agents.values()) {
      if (o === ag || o.chat || o.mode !== 'act' || o.n.state.activity !== 'socialize') continue;
      if (Math.hypot(o.pos.x - ag.pos.x, o.pos.z - ag.pos.z) > 5) continue;
      const lines = CHAT_LINES[ag.n.region] || CHAT_LINES.village; const R = Math.random;
      const topic = lines[Math.floor(R() * lines.length)];
      const chat = { a: ag, b: o, lines: topic, i: 0, t: 0 }; ag.chat = chat; o.chat = chat;
      ag.faceTarget = o.pos; o.faceTarget = ag.pos; return;
    }
  }
  _chatTick(ag, dt) {
    const c = ag.chat; if (c.a !== ag) return; c.t -= dt;
    if (c.t <= 0) {
      if (c.i >= c.lines.length) { this._endChat(ag); return; }
      const speaker = c.i % 2 === 0 ? c.a : c.b; this.say(speaker, c.lines[c.i], 3.2);
      speaker.body.anim.play(c.i % 3 === 2 ? 'bow' : c.i % 2 ? 'think' : 'idle', { onEnd: () => speaker.body.anim.play('idle') });
      c.i++; c.t = 3.4;
      c.a.n.needs.social = Math.min(100, c.a.n.needs.social + 6); c.b.n.needs.social = Math.min(100, c.b.n.needs.social + 6);
    }
  }
  _endChat(ag) { const c = ag.chat; if (!c) return; c.a.chat = null; c.b.chat = null; c.a.faceTarget = null; c.b.faceTarget = null; }

  // ---------- balões de fala ----------
  say(ag, text, dur = 3) {
    let b = this.bubbles.find((x) => x.ag === ag);
    if (!b) { const el = document.createElement('div'); el.className = 'bubble'; this.bubbleLayer.appendChild(el); b = { el, ag, t: 0 }; this.bubbles.push(b); }
    b.el.textContent = text; b.t = dur;
  }
  _updateBubbles(dt) {
    const cam = this.game.scene.activeCamera; const eng = this.game.engine; const w = eng.getRenderWidth(), h = eng.getRenderHeight();
    const sx = window.innerWidth / w, sy = window.innerHeight / h; const tm = cam.getViewMatrix().multiply(cam.getProjectionMatrix()); const vp = cam.viewport.toGlobal(w, h);
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i]; b.t -= dt;
      if (b.t <= 0 || !this.agents.has(b.ag.n.id)) { b.el.remove(); this.bubbles.splice(i, 1); continue; }
      const p = B.Vector3.Project(b.ag.pos.add(new B.Vector3(0, 2.0 * b.ag.n.appearance.scale, 0)), B.Matrix.IdentityReadOnly, tm, vp);
      const far = Math.hypot(b.ag.pos.x - this.game.player.pos.x, b.ag.pos.z - this.game.player.pos.z) > 22;
      if (p.z < 0 || p.z > 1 || far) { b.el.style.display = 'none'; continue; }
      b.el.style.display = ''; b.el.style.transform = `translate(${p.x * sx}px, ${p.y * sy}px) translate(-50%, -100%)`;
    }
  }

  // ---------- interação com a protagonista ----------
  nearestTalkable(pos, maxD = 2.8) {
    let best = null, bd = maxD;
    for (const ag of this.agents.values()) { const d = Math.hypot(ag.pos.x - pos.x, ag.pos.z - pos.z); if (d < bd) { bd = d; best = ag; } }
    return best;
  }
  beginTalk(ag) {
    const n = ag.n; n.state.talking = true; ag.faceTarget = null; if (ag.chat) this._endChat(ag);
    ag.body.anim.play(n.affinity > 65 ? 'bow' : 'wave', { restart: true, onEnd: () => ag.body.anim.play('idle') });
  }
  endTalk(ag) { const n = ag.n; n.state.talking = false; if (this.agents.has(n.id)) { ag.mode = n.state.arrived ? 'act' : 'walk'; if (!n.state.arrived) ag.repath = true; this._actAnim(ag); } }
  activityLabel(n) { return ACTIVITY_LABEL[n.state.talking ? 'talk' : n.state.arrived ? n.state.activity : 'commute'] || ''; }

  serialize() {
    const o = {};
    for (const n of this.npcs) { const s = n.state; o[n.id] = { s: { x: s.x, z: s.z, yaw: s.yaw, activity: s.activity, poi: s.poi, anims: s.anims, endAbs: s.endAbs, indoor: s.indoor, indoorPlanned: s.indoorPlanned, arrived: s.arrived, tx: s.tx, tz: s.tz }, n: n.needs, a: n.affinity, f: n.flags }; }
    return o;
  }
  restore(d) {
    if (!d) return;
    for (const n of this.npcs) { const r = d[n.id]; if (!r) continue; Object.assign(n.state, r.s, { talking: false }); Object.assign(n.needs, r.n); n.affinity = r.a ?? n.affinity; n.flags = r.f || {}; }
  }
}
