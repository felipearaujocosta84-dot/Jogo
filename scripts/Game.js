import * as B from './core/babylon.js';
import { bus } from './core/EventBus.js';
import { SaveSystem } from './core/SaveSystem.js';
import { ModelLibrary } from './core/ModelLibrary.js';
import { CharacterLibrary } from './core/CharacterLibrary.js';
import { Audio } from './core/Audio.js';
import { CollisionWorld } from './world/Collision.js';
import { Terrain } from './world/Terrain.js';
import { Sky } from './world/Sky.js';
import { DayNight } from './world/DayNight.js';
import { Weather } from './world/Weather.js';
import { Water } from './world/Water.js';
import { Vegetation } from './world/Vegetation.js';
import { RegionManager } from './world/RegionManager.js';
import { Interactables } from './world/Interactables.js';
import { SPAWN, regionById } from './world/WorldLayout.js';
import { Player } from './player/Player.js';
import { Horse } from './player/Horse.js';
import { WeaponVisual } from './combat/WeaponVisual.js';
import { characterById } from './player/CharacterRegistry.js';
import { setPlayerName } from './quests/DialogueData.js';
import { ThirdPersonCamera } from './player/ThirdPersonCamera.js';
import { NpcManager } from './npcs/NpcManager.js';
import { buildNpcDatabase } from './npcs/NpcDatabase.js';
import { EnemyManager } from './combat/EnemyManager.js';
import { Combat } from './combat/Combat.js';
import { Effects } from './combat/Effects.js';
import { Progression } from './quests/Progression.js';
import { Inventory } from './quests/Inventory.js';
import { QuestSystem } from './quests/QuestSystem.js';
import { Dialogue } from './quests/Dialogue.js';
import { Input } from './ui/Input.js';
import { UI } from './ui/UI.js';
import { DialogueUI } from './ui/DialogueUI.js';
import { Minimap } from './ui/Minimap.js';
import { GamepadManager, FocusNav } from './ui/Gamepad.js';
import { PortraitStudio } from './ui/PortraitStudio.js';
import { Cinematics } from './quests/Cinematics.js';
import { QuestWorld } from './quests/QuestWorld.js';
import { QUESTS } from './quests/QuestData.js';

// Orquestra todos os sistemas do jogo.
export class Game {
  constructor(canvas, settings) {
    this.canvas = canvas; this.settings = settings; this.quality = settings.resolveQuality();
    this.paused = false; this.started = false; this.autosaveT = 90;
  }
  totalHours() { return (this.dayNight.day - 1) * 24 + this.dayNight.hour; }

  async start({ newGame, progress }) {
    const q = this.quality; const step = (p, t) => progress?.(p, t);
    step(0.02, 'Preparando o motor gráfico...');
    const engine = new B.Engine(this.canvas, q.id !== 'low', { stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, adaptToDeviceRatio: false, audioEngine: false });
    engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, q.maxDpr));
    this.engine = engine;
    const scene = new B.Scene(engine); this.scene = scene;
    scene.skipPointerMovePicking = true; scene.skipPointerDownPicking = true; scene.skipPointerUpPicking = true;
    scene.autoClearDepthAndStencil = true; scene.blockMaterialDirtyMechanism = true;
    scene.collisionsEnabled = false;
    this.audio = new Audio(this.settings); this.audio.unlock();
    bus.on('sfx', (n) => this.audio.play(n));

    step(0.06, 'Gerando o continente de Aurora...'); await tick();
    this.collision = new CollisionWorld();
    this.terrain = new Terrain(scene, q); this.terrain.generate();
    step(0.18, 'Pintando o terreno...'); await tick();
    this.terrain.buildMeshes();
    step(0.28, 'Céu, água e clima...'); await tick();
    this.sky = new Sky(scene); this.dayNight = new DayNight(scene, this.sky);
    this.weather = new Weather(scene, this.dayNight, q, this.audio);
    this.water = new Water(scene, this.terrain, this.collision);
    this._shadows();
    if (q.glow) { this.glow = new B.GlowLayer('glow', scene, { mainTextureRatio: 0.25, blurKernelSize: 16 }); this.glow.intensity = 0.55; }

    this.models = new ModelLibrary(scene); this.characters = new CharacterLibrary(scene);
    this.progression = new Progression(this); this.inventory = new Inventory(this);
    this.effects = new Effects(this); this.combat = new Combat(this);
    this.regions = new RegionManager(this);
    this.vegetation = new Vegetation(this);
    for (const f of this.regions.footprints()) this.vegetation.addExclusion(f.x, f.z, f.r);

    step(0.36, 'Carregando a protagonista e suas animações...'); await tick();
    this.player = new Player(this);
    // personagem escolhida na tela de seleção (o save guarda a escolha)
    const saved = newGame ? null : SaveSystem.load();
    this.character = characterById(saved?.character || this.settings.get('character'));
    setPlayerName(this.character.name);
    await this.player.load(this.character, !!this.settings.get('hdModels'));
    // cavalo de guerra (principal meio de locomoção) e arma visível na mão
    this.horse = new Horse(this); await this.horse.load(); this.horse.place(9, -33, 0.3);
    this.weapons = new WeaponVisual(this);
    step(0.48, 'Carregando vegetação...'); await tick();
    await this.vegetation.preload();

    // estado salvo
    const save = newGame ? null : SaveSystem.load();
    if (newGame) SaveSystem.clear();
    this.npcs = new NpcManager(this, buildNpcDatabase());
    this.quests = new QuestSystem(this);
    this.enemies = new EnemyManager(this);
    this.interactables = new Interactables(this);
    this.questWorld = new QuestWorld(this);
    if (save) this._restore(save);
    else { this.dayNight.hour = 8; this.player.spawn(SPAWN.x, SPAWN.z, SPAWN.yaw); }

    step(0.56, 'Despertando 120 habitantes...'); await tick();
    this.npcModelUrl = 'assets/npcs/mushroom/mushroom_mobile.glb';
    await this.npcs.init(); await this.enemies.init();
    this.quests.init(); this.questWorld.refresh();
    // kit de katanas entregue uma única vez (jogos novos e saves antigos)
    if (!this.quests.flags.katanaKit) { this.quests.flags.katanaKit = true; for (const k of ['katana_gw', 'katana_sk', 'katana_wh', 'katana_ht']) this.inventory.add(k, 1, true); setTimeout(() => bus.emit('toast', '🗡️ Kit de 4 katanas no inventário — equipe pelo menu'), 9000); }
    if (save?.horse) { this.horse.place(save.horse.x, save.horse.z, save.horse.yaw); if (save.horse.mounted) this.horse.mount(); }
    else setTimeout(() => bus.emit('toast', '🐴 Seu cavalo de guerra espera perto da entrada da vila (botão 🐴)'), 14000);
    this.weapons.refresh();

    step(0.66, 'Construindo a região inicial...'); await tick();
    this.camera = new ThirdPersonCamera(scene, this.terrain, this.collision, this.settings);
    this.camera.setMaxZ(q.viewDist + 300); this.camera.yaw = this.player.yaw;
    const startRegions = this._regionsNear(this.player.pos);
    let done = 0;
    await Promise.all(startRegions.map((def) => this.regions.load(def).then(() => step(0.66 + 0.22 * (++done / startRegions.length), 'Construindo a região inicial...'))));
    this.vegetation.update(0, this.player.pos);

    step(0.92, 'Preparando a interface...'); await tick();
    this.input = new Input(document.getElementById('hud'));
    this.dialogueUI = new DialogueUI(this.audio); this.dialogue = new Dialogue(this); this.dialogue.ui = this.dialogueUI;
    this.ui = new UI(this); this.hud = this.ui; this.minimap = new Minimap(this);
    this.gamepad = window.__gamepad || new GamepadManager(this.settings); this.focusNav = new FocusNav();
    this.gamepad.on((kind, name) => { if (kind === 'connected') { bus.emit('toast', `🎮 ${name} conectado`); this.input.setMode('gamepad'); this.ui.updatePrompts(); } if (kind === 'disconnected') { bus.emit('toast', `🎮 ${name} desconectado`); this.input.setMode('touch'); } });
    this.input.onMode = () => this.ui.updatePrompts();
    if (this.gamepad.connected) { this.input.setMode('gamepad'); this.ui.updatePrompts(); }
    this.portraits = new PortraitStudio(this);
    this.cinematics = new Cinematics(this); this.cinematics.restore(save?.scenes);
    bus.on('story:credits', () => this.ui.storyEnd());
    this.ui.updateTracker();
    bus.on('player:knockout', () => this._onKnockout());
    this.dayNight.update(0, this.player.pos); this.weather.update(0.016, this.camera.cam.position, 0);
    scene.blockMaterialDirtyMechanism = false;

    step(0.97, 'Compilando shaders...');
    await scene.whenReadyAsync();
    this.started = true; this.lastT = performance.now();
    engine.runRenderLoop(() => this._frame());
    window.addEventListener('resize', () => engine.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.saveGame(true); this.paused = true; } else if (!this.ui.menuOpen && !this.ui.pauseOpen) this.paused = false; });
    window.__game = this; window.__QUESTS = QUESTS; // depuração e testes automáticos
    step(1, 'Pronto!');
    // abertura da campanha num jogo novo; retratos do elenco principal são preparados em segundo plano
    if (!save) setTimeout(() => bus.emit('story:scene', { id: 'intro' }), 600);
    setTimeout(() => this.portraits.warmup(['mira', 'npc_001', 'npc_012', 'npc_002', 'npc_005', 'npc_007', 'npc_008']), 4000);
  }

  _regionsNear(p) { return regionDefsNear(p); }

  _shadows() {
    const q = this.quality; const sun = this.dayNight.sun;
    if (!q.shadows) { this.shadowCasters = null; return; }
    const sg = new B.ShadowGenerator(q.shadows, sun, true);
    sg.usePercentageCloserFiltering = true; sg.filteringQuality = q.id === 'high' ? B.ShadowGenerator.QUALITY_MEDIUM : B.ShadowGenerator.QUALITY_LOW;
    sg.bias = 0.0015; sg.normalBias = 0.02; sg.darkness = 0.35;
    sun.autoUpdateExtends = false; sun.autoCalcShadowZBounds = false;
    const D = q.shadowDist; sun.orthoLeft = -D; sun.orthoRight = D; sun.orthoTop = D; sun.orthoBottom = -D; sun.shadowMinZ = 1; sun.shadowMaxZ = 200;
    if (q.id !== 'high') sg.getShadowMap().refreshRate = 2; // sombras a 30 Hz na qualidade média
    this.shadowGen = sg;
    this.shadowCasters = { add: (m) => sg.addShadowCaster(m, false), remove: (m) => sg.removeShadowCaster(m, false) };
  }

  _frame() {
    const now = performance.now(); let dt = (now - this.lastT) / 1000;
    const cap = this.settings.get('fpsCap'); if (cap === 30 && dt < 1 / 31) return;
    this.lastT = now; dt = Math.min(dt, 0.05);
    try { this.update(dt); } catch (e) { console.error(e); }
    this.scene.render();
  }

  // alguma tela por cima do jogo (cena, diálogo, pausa, menu)?
  modalRoot() {
    if (this.cinematics?.active) return document.querySelector('#cineChoices button') ? document.getElementById('cineChoices') : null;
    if (this.dialogueUI.open) return document.getElementById('dialogue');
    if (this.ui.pauseOpen) return document.getElementById('pauseMenu');
    if (this.ui.menuOpen) return document.getElementById('gameMenu');
    return undefined;
  }
  // controle físico nos menus: D-pad/analógico navegam, A confirma, B volta, Start pausa/pula cena, LB/RB trocam abas
  _gamepadUI() {
    const gp = this.gamepad; if (!gp.connected) return;
    const modal = !!(this.cinematics.active || this.dialogueUI.open || this.ui.pauseOpen || this.ui.menuOpen);
    if (!modal) { if (gp.actionPressed('pause')) this.ui.openPause(); else if (gp.actionPressed('map')) this.ui.openMenu('map'); return; }
    const root = this.modalRoot();
    const nav = gp.nav(); for (const d of ['up', 'down', 'left', 'right']) if (nav[d] && root) this.focusNav.move(root, d);
    if (gp.pressed(0)) { if (this.cinematics.active && !root) this.cinematics.advance(); else this.focusNav.activate(root); }
    if (gp.pressed(1)) {
      if (this.cinematics.active) this.cinematics.advance();
      else if (this.dialogueUI.open) { if (this.dialogue.ag) this.dialogue.close(); else this.dialogueUI.hide(); }
      else if (this.ui.menuOpen) this.ui.closeMenu();
      else if (this.ui.pauseOpen) this.ui.closePause();
    }
    if (gp.actionPressed('pause')) { if (this.cinematics.active) this.cinematics.skip(); else if (this.ui.menuOpen) this.ui.closeMenu(); else if (this.ui.pauseOpen) this.ui.closePause(); }
    if (this.ui.menuOpen && (gp.pressed(4) || gp.pressed(5))) this.ui.cycleTab(gp.pressed(5) ? 1 : -1);
  }

  update(dt) {
    const inp = this.input; const gp = this.gamepad; gp.poll();
    const modal = !!(this.cinematics.active || this.dialogueUI.open || this.ui.pauseOpen || this.ui.menuOpen);
    inp.poll(dt, modal ? null : gp);
    if (gp.connected && performance.now() - gp.lastActive < 120) inp.setMode('gamepad');
    this._gamepadUI();
    if (inp.pressed('Escape')) { if (this.cinematics.active) this.cinematics.skip(); else if (this.ui.menuOpen) this.ui.closeMenu(); else if (this.dialogue.ag) this.dialogue.close(); else this.ui.togglePause(); }
    if (inp.pressed('KeyI')) this.ui.openMenu('inventory'); if (inp.pressed('KeyM')) this.ui.openMenu('map'); if (inp.pressed('KeyO')) this.ui.openMenu('journal'); if (inp.pressed('KeyC')) this.ui.openMenu('character');
    if (this.paused) { inp.endFrame(); return; }
    const cine = this.cinematics.active;
    if (cine && (inp.pressed('jump') || inp.pressed('interact'))) this.cinematics.advance(); // Espaço/E avançam a fala
    const talking = !!this.dialogue.ag || this.dialogueUI.open || !!cine;
    inp.enabled = !talking;
    this.dayNight.update(dt, this.player.pos);
    const p = this.player;
    p.update(dt, talking ? { move: { x: 0, y: 0 }, pressed: () => false, held: () => false } : inp, this.camera);
    // cavalo: quando montada ele move a protagonista; desmontado ele espera ou atende ao chamado
    const wasMounted = this.horse.mounted; // evita desmontar e remontar no mesmo quadro
    if (!talking && inp.pressed('horse')) this.horse.action();
    this.horse.update(dt, this.horse.mounted && !talking ? inp : { move: { x: 0, y: 0 }, pressed: () => false, held: () => false }, this.camera);
    if (this._wasMounted !== this.horse.mounted) { this._wasMounted = this.horse.mounted; document.body.classList.toggle('riding', this.horse.mounted); this.ui.updatePrompts(); }
    // a protagonista não atravessa NPCs ativos
    if (!this.horse.mounted) for (const ag of this.npcs.agents.values()) { const dx = p.pos.x - ag.pos.x, dz = p.pos.z - ag.pos.z; const d = Math.hypot(dx, dz); if (d < 0.7 && d > 1e-3) { p.pos.x = ag.pos.x + dx / d * 0.7; p.pos.z = ag.pos.z + dz / d * 0.7; } }
    if (cine) this.cinematics.update(dt);
    else { if (inp.pressed('recenter')) this.camera.yaw = p.yaw; this.camera.update(dt, p, inp.look, inp.zoom); }
    this.regions.update(dt, p.pos);
    this.vegetation.update(dt, p.pos);
    this.npcs.update(dt);
    this.enemies.update(dt, p);
    this.interactables.update(dt);
    this.questWorld.update(dt);
    this.quests.update(dt);
    this.progression.update(dt);
    this.effects.update(dt);
    this.water.update(dt, this.dayNight);
    this.weather.update(dt, this.camera.cam.position, dt * this.dayNight.speed);
    this.sky.update(now() / 1000);
    this.audio.ambient(dt, this.dayNight, this.weather.biome);
    // interação contextual (NPCs, objetos do mundo e objetos das missões)
    this.interactTarget = null;
    if (!talking && p.state === 'move') {
      const cands = [];
      const ag = this.npcs.nearestTalkable(p.pos); if (ag) cands.push({ d: Math.hypot(ag.pos.x - p.pos.x, ag.pos.z - p.pos.z), t: { kind: 'npc', ag, label: `Falar com ${ag.n.name.split(' ')[0]} (${ag.n.title})` } });
      const it = this.interactables.nearest(p.pos); if (it) { const o = it.it || it.fx; cands.push({ d: Math.hypot(o.x - p.pos.x, o.z - p.pos.z), t: it }); }
      const qo = this.questWorld.nearest(p.pos); if (qo) cands.push({ d: Math.hypot(qo.x - p.pos.x, qo.z - p.pos.z) - 0.5, t: qo });
      const hd = this.horse.dist(p.pos); if (hd < 3.2 && !wasMounted) cands.push({ d: hd, t: { kind: 'horse', label: 'Montar no cavalo' } });
      cands.sort((a, b) => a.d - b.d); this.interactTarget = cands[0]?.t || null;
      if (inp.pressed('interact') && this.interactTarget) {
        const t = this.interactTarget;
        if (t.kind === 'npc') { this.dialogue.open(t.ag); bus.emit('talked', t.ag.n.id); }
        else if (t.kind === 'quest') this.questWorld.use(t);
        else if (t.kind === 'horse') this.horse.mount();
        else this.interactables.use(t);
      }
    }
    if (this.horse.mounted) this.interactTarget = { kind: 'dismount', label: 'Desmontar' };
    this.weapons.update();
    this.ui.update(dt); this.minimap.update(dt);
    this.autosaveT -= dt; if (this.autosaveT <= 0) { this.autosaveT = 90; this.saveGame(true); }
    inp.endFrame();
  }

  _onKnockout() {
    const lost = Math.floor(this.inventory.coins * 0.1);
    setTimeout(() => this.ui.knockout(() => {
      this.inventory.coins -= lost; this.progression.hp = this.progression.maxHp * 0.6; this.progression.energy = this.progression.maxEnergy;
      const sp = this.lastRest || { x: -14, z: 11, yaw: 2.3 };
      this.player.reviveAt(sp.x, sp.z, sp.yaw); this.camera.yaw = sp.yaw;
      if (lost) bus.emit('toast', `Você perdeu ${lost} moedas.`);
    }), 1600);
  }
  rest(untilMorning) {
    this.ui.fade(untilMorning ? 'Dormindo...' : 'Descansando...', () => {
      const dn = this.dayNight; const h = untilMorning ? ((7 - dn.hour + 24) % 24 || 24) : 3;
      dn.hour += h; while (dn.hour >= 24) { dn.hour -= 24; dn.day++; }
      // simula a vila durante o descanso
      for (let i = 0; i < h * 4; i++) this.npcs.simulate(30, 0.25);
      this.progression.hp = this.progression.maxHp; this.progression.energy = this.progression.maxEnergy;
      this.lastRest = { x: this.player.pos.x, z: this.player.pos.z, yaw: this.player.yaw };
      this.saveGame();
    });
  }
  saveGame(silent) {
    if (!this.started) return;
    const ok = SaveSystem.save({
      character: this.character.id, player: this.player.serialize(), horse: this.horse.serialize(), time: { hour: this.dayNight.hour, day: this.dayNight.day }, weather: this.weather.serialize(),
      progression: this.progression.serialize(), inventory: this.inventory.serialize(), quests: this.quests.serialize(),
      npcs: this.npcs.serialize(), enemies: this.enemies.serialize(), world: this.interactables.serialize(), lastRest: this.lastRest,
      questWorld: this.questWorld.serialize(), scenes: this.cinematics?.serialize(), campaign: { mission: this.quests.currentCampaign(), progress: this.quests.campaignProgress() }
    });
    if (!silent) bus.emit('toast', ok ? '💾 Jogo salvo' : 'Não foi possível salvar');
  }
  _restore(s) {
    this.dayNight.hour = s.time?.hour ?? 8; this.dayNight.day = s.time?.day ?? 1;
    this.weather.restore(s.weather); this.progression.restore(s.progression); this.inventory.restore(s.inventory);
    this.quests.restore(s.quests); this.npcs.restore(s.npcs); this.enemies.restore(s.enemies); this.interactables.restore(s.world); this.questWorld.restore(s.questWorld);
    this.lastRest = s.lastRest || null;
    const p = s.player || SPAWN; this.player.spawn(p.x, p.z, p.yaw || 0); this.player.sneaking = !!p.sneaking;
  }
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const now = () => performance.now();
import { REGION_DEFS } from './world/RegionManager.js';
function regionDefsNear(p) { return REGION_DEFS.filter((d) => { const r = regionById[d.id]; return Math.hypot(p.x - r.x, p.z - r.z) < (r.loadRadius || 300) * 0.9; }); }
