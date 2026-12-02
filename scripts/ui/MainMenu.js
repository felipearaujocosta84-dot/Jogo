import * as B from '../core/babylon.js';
import { CHARACTERS, characterById } from '../player/CharacterRegistry.js';
import { QUALITY_PRESETS } from '../core/Settings.js';
import { SaveSystem } from '../core/SaveSystem.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------------------------------------------
// Palco 3D do menu: cena escura e atmosférica com a personagem selecionada (modelo GLB real, animações
// originais), luz de recorte fria, luz principal quente, névoa e partículas de luz flutuando.
// ------------------------------------------------------------------------------------------------
class MenuStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: false, audioEngine: false });
    this.engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 1.5));
    const s = this.scene = new B.Scene(this.engine);
    s.clearColor = new B.Color4(0.012, 0.028, 0.05, 1);
    s.fogMode = B.Scene.FOGMODE_EXP2; s.fogDensity = 0.08; s.fogColor = new B.Color3(0.012, 0.028, 0.05); s.fogDensity = 0.16;
    s.skipPointerMovePicking = true;
    this.cam = new B.ArcRotateCamera('menuCam', Math.PI / 2 + 0.3, 1.4, 4.2, new B.Vector3(0, 0.95, 0), s);
    this.cam.minZ = 0.1; this.cam.fov = 0.7;
    const hemi = new B.HemisphericLight('mh', new B.Vector3(0, 1, 0), s); hemi.intensity = 0.25; hemi.diffuse = new B.Color3(0.4, 0.55, 0.8); hemi.groundColor = new B.Color3(0.02, 0.03, 0.05);
    const key = new B.DirectionalLight('mk', new B.Vector3(0.5, -0.6, -0.8), s); key.intensity = 1.6; key.diffuse = new B.Color3(1, 0.82, 0.6);
    const rim = new B.DirectionalLight('mr', new B.Vector3(-0.7, -0.25, 0.9), s); rim.intensity = 2.6; rim.diffuse = new B.Color3(0.35, 0.75, 1);
    const fill = new B.PointLight('mf', new B.Vector3(-1.5, 0.6, 1.8), s); fill.intensity = 0.6; fill.diffuse = new B.Color3(0.4, 0.3, 0.9);
    // chão de pedra escura que some na névoa
    const ground = B.MeshBuilder.CreateDisc('mground', { radius: 9, tessellation: 48 }, s); ground.rotation.x = Math.PI / 2;
    const gm = new B.PBRMaterial('mgm', s); gm.albedoColor = new B.Color3(0.03, 0.045, 0.06); gm.metallic = 0; gm.roughness = 1; gm.specularIntensity = 0.2; ground.material = gm;
    // círculo de runas brilhantes sob a personagem
    const ring = B.MeshBuilder.CreateTorus('mring', { diameter: 1.6, thickness: 0.025, tessellation: 64 }, s); ring.position.y = 0.01;
    const rm = new B.StandardMaterial('mrm', s); rm.emissiveColor = new B.Color3(0.3, 0.8, 1); rm.disableLighting = true; ring.material = rm; this.ring = ring;
    // partículas de luz (vaga-lumes / esporos luminosos)
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(160,220,255,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new B.DynamicTexture('mdot', c, s, false); tex.update(); tex.hasAlpha = true;
    const ps = new B.ParticleSystem('mps', 160, s); ps.particleTexture = tex; ps.emitter = new B.Vector3(0, 0.2, 0);
    ps.minEmitBox = new B.Vector3(-3, 0, -2); ps.maxEmitBox = new B.Vector3(3, 2.5, 2);
    ps.color1 = new B.Color4(0.5, 0.85, 1, 0.9); ps.color2 = new B.Color4(1, 0.8, 0.5, 0.7); ps.colorDead = new B.Color4(0.3, 0.6, 1, 0);
    ps.minSize = 0.02; ps.maxSize = 0.07; ps.minLifeTime = 3; ps.maxLifeTime = 7; ps.emitRate = 22; ps.gravity = new B.Vector3(0, 0.05, 0);
    ps.direction1 = new B.Vector3(-0.1, 0.15, -0.1); ps.direction2 = new B.Vector3(0.1, 0.35, 0.1); ps.minEmitPower = 0.1; ps.maxEmitPower = 0.3;
    ps.blendMode = B.ParticleSystem.BLENDMODE_ADD; ps.start();
    this.glow = new B.GlowLayer('mglow', s, { mainTextureRatio: 0.35 }); this.glow.intensity = 0.8;
    this.t = 0; this.cache = new Map(); this.current = null; this.offsetX = 0;
    this.engine.runRenderLoop(() => {
      const dt = this.engine.getDeltaTime() / 1000; this.t += dt;
      // leve movimento de câmera (parallax "respirando")
      this.cam.alpha = Math.PI / 2 + 0.3 + Math.sin(this.t * 0.15) * 0.06;
      this.cam.target.x = this.offsetX + Math.sin(this.t * 0.2) * 0.03;
      this.ring.rotation.y += dt * 0.3; rm.emissiveColor.set(0.25 + Math.sin(this.t * 1.5) * 0.08, 0.7, 1);
      s.render();
    });
    this._resize = () => this.engine.resize(); window.addEventListener('resize', this._resize);
  }
  // enquadramento: personagem à direita no menu principal, centralizada na seleção
  frame(mode) { this.offsetX = mode === 'main' ? 0.85 : 0.55; this.cam.radius = mode === 'main' ? 3.1 : 3.4; }
  async setCharacter(def) {
    if (this.current?.def.id === def.id) return this.current;
    if (this.current) this.current.root.setEnabled(false);
    let e = this.cache.get(def.id);
    if (!e) {
      const c = await B.LoadAssetContainerAsync(def.model, this.scene);
      const inst = c.instantiateModelsToScene((n) => `menu_${def.id}_${n}`, false, { doNotInstantiate: true });
      const root = inst.rootNodes[0]; const groups = new Map(inst.animationGroups.map((g) => { g.stop(); return [g.name.replace(`menu_${def.id}_`, ''), g]; }));
      // altura do modelo pelo osso do topo da cabeça (enquadra o retrato de qualquer personagem Mixamo)
      const top = root.getDescendants(false).find((n) => n.name.endsWith('HeadTop_End'));
      let h = 1.67; if (top) { root.computeWorldMatrix(true); top.computeWorldMatrix(true); h = top.getAbsolutePosition().y - root.getAbsolutePosition().y; }
      e = { def, root, groups, h: h > 0.4 && h < 4 ? h : 1.67 }; this.cache.set(def.id, e);
    }
    e.root.setEnabled(true); this.current = e; this.play(def.menu?.idle || 'Idle_4');
    return e;
  }
  play(name, loop = true) {
    const e = this.current; if (!e) return;
    for (const g of e.groups.values()) g.stop();
    (e.groups.get(name) || [...e.groups.values()][0])?.start(loop, 1);
  }
  celebrate() {
    const e = this.current; if (!e) return; const n = e.def.menu?.select;
    if (n && e.groups.has(n)) { this.play(n, true); clearTimeout(this._ct); this._ct = setTimeout(() => this.play(e.def.menu?.idle || 'Idle_4'), 2700); }
  }
  // retrato 2D gerado a partir do próprio modelo 3D (para personagens sem arte própria)
  async portrait() {
    const r = this.cam.radius, tx = this.cam.target.clone(); const h = this.current?.h || 1.67; this.cam.radius = 1.5 * h / 1.67; this.cam.target.set(0, h * 0.78, 0);
    const url = await B.Tools.CreateScreenshotUsingRenderTargetAsync(this.engine, this.cam, { width: 256, height: 256 });
    this.cam.radius = r; this.cam.target.copyFrom(tx); return url;
  }
  dispose() { window.removeEventListener('resize', this._resize); this.engine.stopRenderLoop(); this.scene.dispose(); this.engine.dispose(); }
}

// ------------------------------------------------------------------------------------------------
// Partículas 2D sobre o menu (poeira de luz subindo) — leves e sem interferir na leitura dos botões.
// ------------------------------------------------------------------------------------------------
function startDust(canvas) {
  const ctx = canvas.getContext('2d'); let run = true; const P = [];
  const resize = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; }; resize(); window.addEventListener('resize', resize);
  for (let i = 0; i < 55; i++) P.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.8, v: 0.004 + Math.random() * 0.01, a: Math.random() * 6.28 });
  const tick = () => {
    if (!run) return; const w = canvas.width, h = canvas.height; ctx.clearRect(0, 0, w, h);
    for (const p of P) {
      p.y -= p.v / 60; p.a += 0.01; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const x = (p.x + Math.sin(p.a) * 0.01) * w, y = p.y * h; const al = 0.15 + 0.35 * Math.abs(Math.sin(p.a * 2));
      ctx.fillStyle = `rgba(170,215,255,${al})`; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.28); ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  tick();
  return () => { run = false; window.removeEventListener('resize', resize); };
}

// ------------------------------------------------------------------------------------------------
// Menu principal (START, NEW GAME, CONTINUE, CHARACTER SELECT, OPTIONS, CREDITS, EXIT)
// ------------------------------------------------------------------------------------------------
export class MainMenu {
  constructor({ settings, onStart, gamepad, focusNav }) {
    this.settings = settings; this.onStart = onStart; this.screen = 'main'; this.gamepad = gamepad; this.focusNav = focusNav;
    this.selected = characterById(settings.get('character')).id;
  }
  async init() {
    this.stage = new MenuStage($('menuCanvas'));
    this.stopDust = startDust($('menuDust'));
    this.stage.frame('main');
    // arte de destaque opcional (ilustração própria/licenciada em assets/textures/menu-hero.png)
    fetch('assets/textures/menu-hero.png', { method: 'HEAD' }).then((r) => { if (r.ok && (r.headers.get('content-type') || '').startsWith('image')) { $('heroArt').src = 'assets/textures/menu-hero.png'; $('mainMenu').classList.add('has-art'); } }).catch(() => {});
    this.stage.setCharacter(characterById(this.selected)).then(() => $('mainMenu').classList.add('ready')).catch((e) => console.warn(e));
    this.bind(); this.refresh();
    this._gpLoop();
  }
  // controle físico no menu: D-pad/analógico navegam, A confirma, B volta
  _gpLoop() {
    const gp = this.gamepad; if (!gp) return;
    gp.on((kind, name) => { if (kind === 'connected') { $('menuToast').textContent = `🎮 ${name} conectado — use o D-pad e A para navegar`; $('menuToast').classList.add('show'); setTimeout(() => $('menuToast').classList.remove('show'), 2500); this.focusNav.focusFirst(this.root()); } });
    const tick = () => {
      if (this.disposed) return;
      gp.poll();
      if (gp.connected) {
        const root = this.root(); const nav = gp.nav();
        for (const d of ['up', 'down', 'left', 'right']) if (nav[d]) { document.body.classList.add('gp-mode'); this.focusNav.move(root, d); }
        if (gp.pressed(0)) { document.body.classList.add('gp-mode'); this.focusNav.activate(root); }
        if (gp.pressed(1) && this.screen !== 'main') { this.show('main'); this.focusNav.focusFirst(this.root()); }
      }
      requestAnimationFrame(tick);
    };
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.remove('gp-mode'); }, true);
    tick();
  }
  root() { return $(`menu-${this.screen}`); }
  refresh() {
    const has = SaveSystem.has();
    $('mContinue').disabled = !has; $('mContinue').classList.toggle('dim', !has);
    $('menuVersion').textContent = `v0.6 · ${characterById(this.selected).name}`;
  }
  bind() {
    const go = (id, fn) => $(id).addEventListener('click', () => { this.click(); fn(); });
    go('mStart', () => this.start(!SaveSystem.has()));
    go('mNew', () => { if (SaveSystem.has() && !confirm('Começar um novo jogo apagará o progresso salvo. Continuar?')) return; this.start(true); });
    go('mContinue', () => this.start(false));
    go('mSelect', () => this.openSelect());
    go('mOptions', () => this.openOptions());
    go('mCredits', () => this.show('credits'));
    go('mExit', () => this.exit());
    document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { this.click(); this.show('main'); }));
    go('csConfirm', () => { this.settings.set('character', this.preview); this.selected = this.preview; this.stage.celebrate(); this.refresh(); setTimeout(() => this.show('main'), 900); });
  }
  click() { try { navigator.vibrate?.(6); } catch { /* */ } }
  show(name) {
    this.screen = name;
    for (const s of ['main', 'select', 'options', 'credits']) $(`menu-${s}`).classList.toggle('hidden', s !== name);
    $('mainMenu').dataset.screen = name;
    if (document.body.classList.contains('gp-mode')) setTimeout(() => this.focusNav?.focusFirst($(`menu-${name}`)), 50);
    this.stage.frame(name === 'select' ? 'select' : 'main');
    if (name === 'main') this.stage.setCharacter(characterById(this.selected));
  }
  async openSelect() {
    this.show('select'); this.preview = this.selected;
    const list = $('csList'); list.innerHTML = '';
    for (const c of CHARACTERS) {
      const b = document.createElement('button'); b.className = 'cs-card' + (c.locked ? ' locked' : '') + (c.id === this.preview ? ' active' : '');
      b.innerHTML = `<span class="cs-portrait">${c.portrait ? `<img src="${esc(c.portrait)}" alt="">` : c.locked ? '🔒' : '<i></i>'}</span><span class="cs-name">${esc(c.name)}</span>`;
      b.disabled = !!c.locked; b.dataset.id = c.id;
      b.addEventListener('click', () => { this.click(); this.pick(c.id); });
      list.appendChild(b);
    }
    await this.pick(this.preview);
    // retrato gerado do modelo 3D quando a personagem não tem arte própria
    for (const c of CHARACTERS) {
      if (c.locked || c.portrait) continue;
      const card = list.querySelector(`[data-id="${c.id}"] .cs-portrait i`); if (!card || card.dataset.done) continue;
      try { await this.stage.setCharacter(c); const url = await this.stage.portrait(); card.outerHTML = `<img src="${url}" alt="">`; } catch (e) { console.warn(e); }
    }
    await this.stage.setCharacter(characterById(this.preview)); // volta para a personagem em destaque
  }
  async pick(id) {
    const c = CHARACTERS.find((x) => x.id === id); if (!c || c.locked) return;
    this.preview = id;
    document.querySelectorAll('.cs-card').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
    $('csName').textContent = c.name; $('csTitle').textContent = c.title; $('csDesc').textContent = c.description;
    const st = c.stats || {}; const bar = (l, v) => `<div class="cs-stat"><span>${l}</span><b style="--v:${(v || 0) * 20}%"></b></div>`;
    $('csStats').innerHTML = bar('Força', st.str) + bar('Vigor', st.vit) + bar('Agilidade', st.agi);
    await this.stage.setCharacter(c); this.stage.celebrate();
  }
  openOptions() {
    this.show('options'); const s = this.settings; const q = s.get('quality');
    const qs = ['auto', 'low', 'medium', 'high'].map((k) => `<button class="opt ${q === k ? 'on' : ''}" data-q="${k}">${k === 'auto' ? `Auto (${s.resolveQuality().name})` : QUALITY_PRESETS[k].name}</button>`).join('');
    $('optBody').innerHTML = `
      <label class="row"><span>Qualidade gráfica</span><div class="opts">${qs}</div></label>
      <label class="row"><span>Volume</span><input type="range" min="0" max="1" step="0.05" value="${s.get('volume')}" data-k="volume"></label>
      <label class="row"><span>Sensibilidade da câmera</span><input type="range" min="0.3" max="2.5" step="0.1" value="${s.get('sensitivity')}" data-k="sensitivity"></label>
      <label class="row"><span>Limite de quadros</span><div class="opts"><button class="opt ${s.get('fpsCap') == 60 ? 'on' : ''}" data-fps="60">60</button><button class="opt ${s.get('fpsCap') == 30 ? 'on' : ''}" data-fps="30">30 (bateria)</button></div></label>
      <label class="row"><span>Inverter eixo vertical</span><input type="checkbox" data-k="invertY" ${s.get('invertY') ? 'checked' : ''}></label>
      <label class="row"><span>Mostrar FPS</span><input type="checkbox" data-k="showFps" ${s.get('showFps') ? 'checked' : ''}></label>`;
    $('optBody').querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { s.set('quality', b.dataset.q); this.openOptions(); }));
    $('optBody').querySelectorAll('[data-fps]').forEach((b) => b.addEventListener('click', () => { s.set('fpsCap', parseInt(b.dataset.fps)); this.openOptions(); }));
    $('optBody').querySelectorAll('[data-k]').forEach((el) => el.addEventListener('change', () => s.set(el.dataset.k, el.type === 'checkbox' ? el.checked : parseFloat(el.value))));
  }
  async exit() {
    try {
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.isNativePlatform()) { const { App } = await import('@capacitor/app'); await App.exitApp(); return; }
    } catch { /* navegador */ }
    window.close();
    $('menuToast').textContent = 'Você já pode fechar esta aba. Até a próxima aventura!'; $('menuToast').classList.add('show');
  }
  start(newGame) { this.onStart(newGame); }
  dispose() { this.disposed = true; this.stopDust?.(); this.stage?.dispose(); }
}
