import * as B from '../core/babylon.js';
import { bus } from '../core/EventBus.js';
import { QUESTS } from './QuestData.js';
import { ITEMS } from './Items.js';

// =================================================================================================
// Mundo das missões: tudo o que uma missão coloca no mapa enquanto está ativa.
// - Coluna de luz sobre o objetivo atual (visível de longe) — guia a exploração.
// - Investigar/encontrar objeto (inspect), tesouros (treasure), enigmas de runas (puzzle),
//   proteger NPC contra ondas de inimigos (protect), acampamentos/chefes da missão (kill/boss).
// O estado (enigmas resolvidos, baús abertos) é salvo com o jogo.
// =================================================================================================
export class QuestWorld {
  constructor(game) {
    this.game = game; this.scene = game.scene; this.objects = new Map(); this.done = {}; this.puzzles = {}; this.protect = null; this.timer = 0;
    this._mats();
    this.beam = this._makeBeam(); this.beamTargets = [];
    bus.on('quest:stage', () => this.refresh());
    bus.on('quest:updated', () => this.refreshBeams());
    this.bar = document.getElementById('protectBar');
  }
  _mats() {
    const s = this.scene; const mk = (n, c, e, a = 1) => { const m = new B.StandardMaterial(n, s); m.diffuseColor = c; m.emissiveColor = e; m.specularColor = B.Color3.Black(); m.alpha = a; return m; };
    this.m = {
      beam: mk('qBeam', new B.Color3(1, 0.85, 0.4), new B.Color3(1, 0.8, 0.35), 0.28), orb: mk('qOrb', new B.Color3(1, 0.95, 0.6), new B.Color3(1, 0.85, 0.4)),
      stone: mk('qStone', new B.Color3(0.35, 0.37, 0.42), new B.Color3(0.02, 0.02, 0.04)), runeOff: mk('qRuneOff', new B.Color3(0.3, 0.35, 0.55), new B.Color3(0.1, 0.15, 0.4)),
      runeOn: mk('qRuneOn', new B.Color3(0.6, 0.95, 1), new B.Color3(0.4, 0.9, 1)), wood: mk('qWood', new B.Color3(0.45, 0.3, 0.16), new B.Color3(0.05, 0.03, 0.01)),
      gold: mk('qGold', new B.Color3(0.95, 0.75, 0.25), new B.Color3(0.35, 0.25, 0.05)), ring: mk('qRing', new B.Color3(0.4, 0.9, 1), new B.Color3(0.3, 0.8, 1), 0.45)
    };
    this.m.beam.disableLighting = true; this.m.beam.backFaceCulling = false; this.m.ring.disableLighting = true; this.m.ring.backFaceCulling = false;
  }
  _makeBeam() {
    const root = new B.TransformNode('questBeam', this.scene);
    const col = B.MeshBuilder.CreateCylinder('qbeamCol', { height: 60, diameterTop: 0.6, diameterBottom: 1.6, tessellation: 12, cap: B.Mesh.NO_CAP }, this.scene);
    col.position.y = 30; col.material = this.m.beam; col.parent = root; col.isPickable = false; col.applyFog = false;
    const gem = B.MeshBuilder.CreatePolyhedron('qbeamGem', { type: 1, size: 0.45 }, this.scene); gem.material = this.m.orb; gem.parent = root; gem.position.y = 3.2; gem.isPickable = false;
    root.setEnabled(false); this.beamGem = gem; return root;
  }
  refreshBeams() {
    const q = this.game.quests; const id = q.tracked || q.currentCampaign();
    this.beamTargets = id ? q.targets(id) : [];
  }

  // Recria os objetos das missões ativas conforme os objetivos da etapa atual
  refresh() {
    const q = this.game.quests; const want = new Map(); const camps = [];
    for (const id of q.active()) {
      const st = q.stage(id); if (!st) continue;
      st.obj.forEach((o, i) => {
        if (q.objDone(id, i)) return;
        if (o.type === 'inspect' || o.type === 'treasure') want.set(`${o.type}:${o.id}`, { quest: id, o });
        if (o.type === 'puzzle') o.stones.forEach((sd, k) => want.set(`rune:${o.id}:${k}`, { quest: id, o, k }));
        if (o.type === 'protect') want.set(`protect:${o.id}`, { quest: id, o });
        if ((o.type === 'kill' || o.type === 'boss') && o.camp) {
          if (typeof o.camp === 'object') camps.push({ ...o.camp, quest: id, questCamp: true });
          else this.game.enemies.revive(o.camp); // chefes fixos do mundo voltam se já tiverem sido derrotados
        }
      });
    }
    for (const [k, obj] of this.objects) if (!want.has(k)) { obj.dispose(); this.objects.delete(k); }
    for (const [k, w] of want) if (!this.objects.has(k)) this.objects.set(k, this._build(k, w));
    this.game.enemies.setQuestCamps(camps);
    if (this.protect && !want.has(`protect:${this.protect.o.id}`)) this._endProtect(false, true);
    this.refreshBeams();
  }
  _ground(x, z) { return this.game.terrain.height(x, z); }
  _build(key, w) {
    const s = this.scene; const o = w.o; const meshes = []; const root = new B.TransformNode(key, s);
    const add = (m) => { m.parent = root; m.isPickable = false; m.receiveShadows = true; this.game.shadowCasters?.add(m); meshes.push(m); return m; };
    let x = o.x, z = o.z, label = o.label, kind = key.split(':')[0];
    if (kind === 'inspect') {
      const ped = add(B.MeshBuilder.CreateCylinder('qped', { height: 0.5, diameterTop: 0.7, diameterBottom: 0.9, tessellation: 8 }, s)); ped.material = this.m.stone; ped.position.y = 0.25;
      const orb = add(B.MeshBuilder.CreateSphere('qorb', { diameter: 0.38, segments: 8 }, s)); orb.material = this.m.orb; orb.position.y = 1.0; root.metadata = { bob: orb };
    } else if (kind === 'treasure') {
      const box = add(B.MeshBuilder.CreateBox('qchest', { width: 1.1, height: 0.65, depth: 0.7 }, s)); box.material = this.m.wood; box.position.y = 0.33;
      const lid = add(B.MeshBuilder.CreateCylinder('qlid', { diameter: 0.7, height: 1.1, tessellation: 12, arc: 0.5 }, s)); lid.rotation.z = Math.PI / 2; lid.rotation.x = -Math.PI / 2; lid.material = this.m.gold; lid.position.y = 0.65;
      this.game.collision.addBox({ x, z, hx: 0.55, hz: 0.35, top: this._ground(x, z) + 0.8, low: true }, 'quest_' + key);
    } else if (kind === 'rune') {
      const sd = o.stones[w.k]; x = sd.x; z = sd.z; label = `${sd.glyph} ${sd.label}`;
      const p = add(B.MeshBuilder.CreateBox('qrune', { width: 0.9, height: 1.8, depth: 0.5 }, s)); p.material = this.m.stone; p.position.y = 0.9;
      const g = add(B.MeshBuilder.CreateBox('qglyph', { width: 0.5, height: 0.5, depth: 0.52 }, s)); g.position.y = 1.25;
      const st = this.puzzles[o.id] || (this.puzzles[o.id] = { step: 0 });
      g.material = o.order.indexOf(w.k) < st.step ? this.m.runeOn : this.m.runeOff; root.metadata = { glyph: g };
      this.game.collision.addBox({ x, z, hx: 0.45, hz: 0.25, top: this._ground(x, z) + 1.8 }, 'quest_' + key);
    } else if (kind === 'protect') {
      const ring = add(B.MeshBuilder.CreateTorus('qprot', { diameter: 18, thickness: 0.12, tessellation: 48 }, s)); ring.material = this.m.ring; ring.position.y = 0.15; label = `Proteger ${o.label}`;
    }
    root.position.set(x, this._ground(x, z), z);
    return { key, kind, w, x, z, label, root, dispose: () => { meshes.forEach((m) => { this.game.shadowCasters?.remove(m); m.dispose(); }); root.dispose(); this.game.collision.removeTag('quest_' + key); } };
  }

  // ---------- interação ----------
  nearest(pos, maxD = 2.4) {
    let best = null, bd = maxD;
    for (const ob of this.objects.values()) {
      if (ob.kind === 'protect') continue;
      const d = Math.hypot(ob.x - pos.x, ob.z - pos.z);
      if (d < bd) { bd = d; const verb = ob.kind === 'inspect' ? (ob.w.o.item ? 'Pegar' : 'Investigar') : ob.kind === 'treasure' ? 'Abrir' : 'Ativar'; best = { kind: 'quest', ob, label: `${verb}: ${ob.label}`, x: ob.x, z: ob.z }; }
    }
    return best;
  }
  use(t) {
    const g = this.game, ob = t.ob, o = ob.w.o;
    g.player.faceTowards(ob.x, ob.z);
    if (ob.kind === 'inspect') {
      g.player.doAction('pickup', () => {
        if (o.item) g.inventory.add(o.item, 1); else bus.emit('toast', `🔎 ${ob.label}`);
        g.effects.glow(new B.Vector3(ob.x, this._ground(ob.x, ob.z) + 1, ob.z), 40); bus.emit('sfx', 'pickup');
        g.quests.markObjective('inspect', o.id); if (o.scene) bus.emit('story:scene', { id: o.scene });
      });
    } else if (ob.kind === 'treasure') {
      g.player.doAction('pickup', () => {
        if (o.loot?.coins) g.inventory.add('coins', o.loot.coins);
        for (const [i, n] of Object.entries(o.loot?.items || {})) g.inventory.add(i, n);
        g.effects.glow(new B.Vector3(ob.x, this._ground(ob.x, ob.z) + 1, ob.z), 70); bus.emit('sfx', 'chest');
        g.quests.markObjective('treasure', o.id); if (o.scene) bus.emit('story:scene', { id: o.scene });
      });
    } else if (ob.kind === 'rune') this.activateRune(o, ob.w.k, ob);
  }
  // Enigma: as runas precisam ser ativadas na ordem certa; um erro desfaz a sequência
  activateRune(o, k, ob) {
    const st = this.puzzles[o.id] || (this.puzzles[o.id] = { step: 0 }); const g = this.game;
    if (o.order.indexOf(k) < st.step) return;
    if (o.order[st.step] === k) {
      st.step++; ob && (ob.root.metadata.glyph.material = this.m.runeOn); bus.emit('sfx', 'pickup');
      g.effects.glow(new B.Vector3(ob?.x ?? 0, this._ground(ob?.x ?? 0, ob?.z ?? 0) + 1.3, ob?.z ?? 0), 30);
      if (st.step >= o.order.length) { bus.emit('toast', '✨ Enigma resolvido!'); g.quests.markObjective('puzzle', o.id); if (o.scene) bus.emit('story:scene', { id: o.scene }); }
      else bus.emit('toast', `Runa ${st.step}/${o.order.length} ativada`);
    } else {
      st.step = 0; bus.emit('sfx', 'hurt'); bus.emit('toast', `A sequência se desfez... Pista: ${o.clue}`);
      for (const [key, x] of this.objects) if (key.startsWith(`rune:${o.id}:`)) x.root.metadata.glyph.material = this.m.runeOff;
    }
  }

  // ---------- proteção (ondas de inimigos contra um NPC) ----------
  _startProtect(ob) {
    const o = ob.w.o; this.protect = { o, ob, wave: 0, hp: o.hp, maxHp: o.hp, campId: null, waitT: 0 };
    bus.emit('banner', { title: `Proteja ${o.label}!`, text: `${o.waves.length} ondas de inimigos` }); this._nextWave();
  }
  _nextWave() {
    const pr = this.protect; const o = pr.o; const list = o.waves[pr.wave];
    pr.campId = `q_protect_${o.id}_${pr.wave}`;
    this.game.enemies.spawnTemporary({ id: pr.campId, x: o.x + 7, z: o.z + 5, r: 6, list, aggro: true });
    bus.emit('toast', `Onda ${pr.wave + 1}/${o.waves.length}`);
  }
  _endProtect(success, silent) {
    const pr = this.protect; if (!pr) return; this.protect = null; this.bar.style.display = 'none';
    if (pr.campId) this.game.enemies.despawnCamp(pr.campId);
    if (silent) return;
    if (success) { bus.emit('banner', { title: 'Protegido!', text: `${pr.o.label} está a salvo` }); this.game.quests.markObjective('protect', pr.o.id); }
    else { bus.emit('banner', { title: 'Falhou...', text: `${pr.o.label} foi ferido. Aproxime-se para tentar de novo.` }); this.retryAt = performance.now() + 6000; }
  }
  _updateProtect(dt) {
    const pr = this.protect; const g = this.game; const p = g.player.pos;
    const ens = g.enemies.active.get(pr.campId) || [];
    // inimigos perto do protegido causam dano a ele
    let near = 0; for (const e of ens) if (e.alive && Math.hypot(e.pos.x - pr.o.x, e.pos.z - pr.o.z) < 9) near++;
    pr.hp -= near * 3.2 * dt;
    // inimigos atacam a protagonista se ela estiver perto; senão vão até o protegido
    for (const e of ens) if (e.alive && e.state === 'idle') { e.home = { x: pr.o.x, z: pr.o.z, r: 3 }; e.setState('chase'); }
    this.bar.style.display = ''; this.bar.querySelector('b').textContent = `${pr.o.label} — onda ${pr.wave + 1}/${pr.o.waves.length}`; this.bar.querySelector('i').style.width = `${Math.max(0, pr.hp / pr.maxHp * 100)}%`;
    if (pr.hp <= 0) { this._endProtect(false); return; }
    if (Math.hypot(p.x - pr.o.x, p.z - pr.o.z) > 60) { this._endProtect(false); return; }
    if (ens.length && ens.every((e) => !e.alive)) {
      pr.waitT += dt; if (pr.waitT < 1.5) return; pr.waitT = 0;
      g.enemies.despawnCamp(pr.campId); pr.wave++;
      if (pr.wave >= pr.o.waves.length) this._endProtect(true); else this._nextWave();
    }
  }

  update(dt) {
    const g = this.game; const t = performance.now() / 1000; const p = g.player.pos;
    for (const ob of this.objects.values()) if (ob.root.metadata?.bob) ob.root.metadata.bob.position.y = 1.0 + Math.sin(t * 2.5) * 0.12;
    // coluna de luz sobre o objetivo mais próximo
    let best = null, bd = Infinity;
    for (const tg of this.beamTargets) { const d = Math.hypot(tg.x - p.x, tg.z - p.z); if (d < bd) { bd = d; best = tg; } }
    this.beam.setEnabled(!!best && bd > 6 && !g.cinematics?.active);
    if (best) { this.beam.position.set(best.x, this._ground(best.x, best.z), best.z); this.beamGem.rotation.y = t; this.m.beam.alpha = 0.18 + 0.1 * Math.sin(t * 2); }
    this.timer -= dt; if (this.timer <= 0) { this.timer = 0.6; this.refreshBeams(); }
    // eventos de proteção
    if (this.protect) this._updateProtect(dt);
    else if (!g.cinematics?.active && !(this.retryAt > performance.now())) for (const ob of this.objects.values()) if (ob.kind === 'protect' && Math.hypot(ob.x - p.x, ob.z - p.z) < 26) { this._startProtect(ob); break; }
  }
  serialize() { return { puzzles: this.puzzles }; }
  restore(d) { if (d) this.puzzles = d.puzzles || {}; }
}
export { QUESTS, ITEMS };
