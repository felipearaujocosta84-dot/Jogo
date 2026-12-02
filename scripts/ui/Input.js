// Entrada unificada: joystick virtual (lado esquerdo), botões de ação (lado direito),
// arrastar para girar a câmera, e teclado/mouse para testes no computador.
export class Input {
  constructor(root) {
    this.root = root; this.move = { x: 0, y: 0 }; this.look = { dx: 0, dy: 0 };
    this.down = new Set(); this.pressedSet = new Set(); this.keys = new Set(); this.enabled = true;
    this.joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 }; this.lookPtr = null;
    this._buildJoystick(); this._bindButtons(); this._bindKeys(); this._bindLook();
    this.mode = 'touch'; this.gpHeld = new Set();
    // alternância automática: tocar na tela volta para a interface de toque
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.setMode('touch'); }, true);
  }
  // 'touch' mostra joystick/botões; 'gamepad' esconde e mostra os ícones do controle
  setMode(m) {
    if (this.mode === m) return; this.mode = m;
    document.body.classList.toggle('gp-mode', m === 'gamepad');
    if (m === 'gamepad') { this.joy.x = this.joy.y = 0; this.joy.id = null; this.joyEls.knob.style.transform = ''; this.joyEls.base.classList.remove('active'); }
    this.onMode?.(m);
  }
  _buildJoystick() {
    const zone = document.getElementById('joyZone'); const base = document.getElementById('joyBase'); const knob = document.getElementById('joyKnob');
    this.joyEls = { zone, base, knob };
    const R = 56;
    const start = (e) => {
      if (this.joy.id !== null || !this.enabled) return;
      this.joy.id = e.pointerId; zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      this.joy.ox = e.clientX; this.joy.oy = e.clientY;
      base.style.left = `${e.clientX - rect.left}px`; base.style.top = `${e.clientY - rect.top}px`; base.classList.add('active');
      move(e); e.preventDefault();
    };
    const move = (e) => {
      if (e.pointerId !== this.joy.id) return;
      let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy; const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joy.x = dx / R; this.joy.y = -dy / R;
    };
    const end = (e) => {
      if (e.pointerId !== this.joy.id) return;
      this.joy.id = null; this.joy.x = this.joy.y = 0; knob.style.transform = ''; base.classList.remove('active');
    };
    zone.addEventListener('pointerdown', start); zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  }
  _bindButtons() {
    this.root.querySelectorAll('[data-btn]').forEach((el) => {
      const name = el.dataset.btn;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!this.enabled) return; el.setPointerCapture(e.pointerId); el.classList.add('pressed'); this.down.add(name); this.pressedSet.add(name); navigator.vibrate?.(8); });
      const up = (e) => { el.classList.remove('pressed'); this.down.delete(name); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    });
  }
  _bindLook() {
    const area = document.getElementById('lookZone');
    area.addEventListener('pointerdown', (e) => { if (this.lookPtr !== null) return; this.lookPtr = { id: e.pointerId, x: e.clientX, y: e.clientY }; area.setPointerCapture(e.pointerId); });
    area.addEventListener('pointermove', (e) => { const p = this.lookPtr; if (!p || p.id !== e.pointerId) return; this.look.dx += e.clientX - p.x; this.look.dy += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; });
    const end = (e) => { if (this.lookPtr && this.lookPtr.id === e.pointerId) this.lookPtr = null; };
    area.addEventListener('pointerup', end); area.addEventListener('pointercancel', end);
    area.addEventListener('wheel', (e) => { this.zoom = (this.zoom || 0) + Math.sign(e.deltaY); }, { passive: true });
  }
  _bindKeys() {
    const map = { KeyJ: 'attack', KeyK: 'block', KeyL: 'dodge', Space: 'jump', KeyE: 'interact', KeyQ: 'stealth', KeyF: 'attack', ShiftLeft: 'walk', KeyH: 'horse', KeyR: 'special' };
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      this.keys.add(e.code); const b = map[e.code];
      if (b && !e.repeat) { this.down.add(b); this.pressedSet.add(b); }
      if (['KeyI', 'KeyM', 'Escape', 'KeyC', 'KeyO'].includes(e.code) && !e.repeat) this.pressedSet.add(e.code);
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); const b = map[e.code]; if (b) this.down.delete(b); });
    window.addEventListener('blur', () => { this.keys.clear(); this.down.clear(); });
  }
  pressed(name) { return this.pressedSet.has(name); }
  held(name) { return this.down.has(name); }
  // Chamado uma vez por quadro (antes da lógica): consolida teclado + joystick
  poll(dt = 0.016, gp = null) {
    let x = this.mode === 'gamepad' ? 0 : this.joy.x, y = this.mode === 'gamepad' ? 0 : this.joy.y;
    // controle físico: analógico esquerdo move, direito gira a câmera, botões viram ações
    for (const a of this.gpHeld) this.down.delete(a); this.gpHeld.clear();
    if (gp?.connected && this.enabled) {
      x += gp.move.x; y += gp.move.y;
      const sens = gp.settings.get('gpLookSens') ?? 1; const inv = gp.settings.get('invertY') ? -1 : 1;
      this.look.dx += gp.look.x * 520 * sens * dt; this.look.dy += gp.look.y * 330 * sens * dt * inv;
      for (const a of ['jump', 'dodge', 'interact', 'special', 'block', 'attack', 'stealth', 'potion', 'recenter', 'horse']) {
        if (gp.actionPressed(a)) this.pressedSet.add(a);
        if (gp.actionHeld(a)) { this.down.add(a); this.gpHeld.add(a); }
      }
    }
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1; if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1; if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    const keyboard = this.keys.size > 0;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    if (keyboard && this.held('walk')) { x *= 0.5; y *= 0.5; }
    this.move.x = this.enabled ? x : 0; this.move.y = this.enabled ? y : 0;
  }
  endFrame() { this.pressedSet.clear(); this.look.dx = 0; this.look.dy = 0; this.zoom = 0; }
  reset() { this.down.clear(); this.pressedSet.clear(); this.joy.x = this.joy.y = 0; this.joy.id = null; this.joyEls.knob.style.transform = ''; this.joyEls.base.classList.remove('active'); }
}
