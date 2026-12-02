// =================================================================================================
// Controles físicos via Gamepad API (Xbox, PlayStation, controles Bluetooth/USB do Android).
// Usa o mapeamento "standard" (índices de botão abaixo). Detecta o tipo pelo identificador do controle
// para mostrar os ícones certos (A/B/X/Y ou ✕/○/□/△). Remapeável, com zona morta e sensibilidade.
// =================================================================================================
export const GP_ACTIONS = [
  { id: 'jump', label: 'Pular', def: 0 },
  { id: 'dodge', label: 'Esquivar', def: 1 },
  { id: 'interact', label: 'Interagir', def: 2 },
  { id: 'special', label: 'Ataque especial', def: 3 },
  { id: 'block', label: 'Bloquear', def: 4 },
  { id: 'attack', label: 'Atacar', def: 5 },
  { id: 'stealth', label: 'Modo furtivo', def: 6 },
  { id: 'potion', label: 'Usar poção', def: 7 },
  { id: 'map', label: 'Mapa', def: 8 },
  { id: 'pause', label: 'Pausar', def: 9 },
  { id: 'recenter', label: 'Centralizar câmera', def: 11 },
  { id: 'horse', label: 'Cavalo: montar/desmontar/chamar', def: 12 }
];
const GLYPHS = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS'],
  generic: ['A', 'B', 'X', 'Y', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home']
};
const TYPE_NAME = { xbox: 'Xbox', ps: 'PlayStation', generic: 'Controle' };
export function padType(id = '') {
  const s = id.toLowerCase();
  if (/xbox|xinput|045e|microsoft/.test(s)) return 'xbox';
  if (/054c|playstation|dualshock|dualsense|wireless controller|ps4|ps5|sony/.test(s)) return 'ps';
  return 'generic';
}

export class GamepadManager {
  constructor(settings) {
    this.settings = settings; this.index = null; this.type = 'generic'; this.name = '';
    this.prev = []; this.cur = []; this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.trig = { l: 0, r: 0 };
    this.lastActive = 0; this.listeners = new Set(); this.capture = null; this.navRepeat = {};
    window.addEventListener('gamepadconnected', (e) => this._connect(e.gamepad));
    window.addEventListener('gamepaddisconnected', (e) => { if (e.gamepad.index === this.index) { this.index = null; this._emit('disconnected', TYPE_NAME[this.type]); this._findPad(); } });
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _emit(kind, data) { for (const f of this.listeners) f(kind, data); }
  _connect(gp) {
    if (!gp || this.index !== null) return;
    this.index = gp.index; this.type = padType(gp.id); this.name = gp.id;
    this.prev = gp.buttons.map(() => false); this._emit('connected', TYPE_NAME[this.type]);
  }
  _findPad() { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) { this._connect(p); break; } }
  get connected() { return this.index !== null; }
  get map() { return { ...Object.fromEntries(GP_ACTIONS.map((a) => [a.id, a.def])), ...(this.settings.get('gpMap') || {}) }; }
  glyph(i) { return (GLYPHS[this.type] || GLYPHS.generic)[i] ?? `B${i}`; }
  glyphFor(action) { return this.glyph(this.map[action]); }
  typeName() { return TYPE_NAME[this.type]; }

  // lê o controle (chamado uma vez por quadro)
  poll() {
    if (!navigator.getGamepads) return;
    if (this.index === null) { this._findPad(); if (this.index === null) return; }
    const gp = navigator.getGamepads()[this.index];
    if (!gp || !gp.connected) { this.index = null; return; }
    this.prev = this.cur.length ? this.cur : gp.buttons.map(() => false);
    this.cur = gp.buttons.map((b) => b.pressed || b.value > 0.5);
    const dz = this.settings.get('gpDeadzone') ?? 0.18;
    const stick = (x, y) => { const m = Math.hypot(x, y); if (m < dz) return { x: 0, y: 0 }; const k = Math.min(1, (m - dz) / (1 - dz)) / m; return { x: x * k, y: y * k }; };
    const L = stick(gp.axes[0] || 0, gp.axes[1] || 0), R = stick(gp.axes[2] || 0, gp.axes[3] || 0);
    this.move = { x: L.x, y: -L.y }; this.look = { x: R.x, y: R.y };
    this.trig = { l: gp.buttons[6]?.value || 0, r: gp.buttons[7]?.value || 0 };
    const active = this.cur.some((b) => b) || Math.hypot(L.x, L.y) > 0 || Math.hypot(R.x, R.y) > 0;
    if (active) { this.lastActive = performance.now(); this._emit('active'); }
    if (this.capture) { const i = this.cur.findIndex((b, k) => b && !this.prev[k]); if (i >= 0 && i < 12) { const cb = this.capture; this.capture = null; cb(i); } }
    this.gp = gp;
  }
  pressed(i) { return !!this.cur[i] && !this.prev[i]; }
  held(i) { return !!this.cur[i]; }
  actionPressed(a) { return !this.capture && this.pressed(this.map[a]); }
  actionHeld(a) { return !this.capture && this.held(this.map[a]); }
  // direção de navegação de menus (D-pad ou analógico esquerdo), com repetição ao segurar
  nav() {
    const out = {}; const now = performance.now();
    const dirs = { up: this.held(12) || this.move.y > 0.6, down: this.held(13) || this.move.y < -0.6, left: this.held(14) || this.move.x < -0.6, right: this.held(15) || this.move.x > 0.6 };
    for (const [d, on] of Object.entries(dirs)) {
      const r = this.navRepeat[d];
      if (!on) { delete this.navRepeat[d]; continue; }
      if (!r) { this.navRepeat[d] = now + 380; out[d] = true; } else if (now > r) { this.navRepeat[d] = now + 110; out[d] = true; }
    }
    return out;
  }
  // aguarda o próximo botão pressionado (remapeamento)
  captureNext() { return new Promise((res) => { this.capture = res; }); }
  rumble(strength = 0.5, ms = 120) {
    if (!this.settings.get('gpVibration') && this.settings.get('gpVibration') !== undefined) return;
    try { this.gp?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 }); } catch { /* sem vibração */ }
  }
}

// Navegação por foco (D-pad/analógico) para qualquer tela: escolhe o elemento mais próximo na direção.
export class FocusNav {
  focusables(root) {
    if (!root) return [];
    return [...root.querySelectorAll('button:not([disabled]), input:not([disabled]), select, [data-focus]')].filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');
  }
  focusFirst(root) { const l = this.focusables(root); const pref = l.find((e) => e.classList.contains('primary') || e.classList.contains('quest')) || l[0]; pref?.focus({ preventScroll: false }); }
  move(root, dir) {
    const list = this.focusables(root); if (!list.length) return;
    const cur = list.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { this.focusFirst(root); return; }
    // controles deslizantes: esquerda/direita mudam o valor
    if (cur.type === 'range' && (dir === 'left' || dir === 'right')) { const st = parseFloat(cur.step) || 0.1; cur.value = Math.max(+cur.min, Math.min(+cur.max, +cur.value + (dir === 'right' ? st : -st))); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const r0 = cur.getBoundingClientRect(); const cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    let best = null, bs = Infinity;
    for (const el of list) {
      if (el === cur) continue; const r = el.getBoundingClientRect(); const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      const along = dx * v[0] + dy * v[1]; if (along <= 4) continue;
      const across = Math.abs(dx * v[1] - dy * v[0]); const score = along + across * 2.2;
      if (score < bs) { bs = score; best = el; }
    }
    (best || cur).focus(); best?.scrollIntoView?.({ block: 'nearest' });
  }
  activate(root) { const el = document.activeElement; if (el && root?.contains(el)) { if (el.tagName === 'SELECT') { el.selectedIndex = (el.selectedIndex + 1) % el.options.length; el.dispatchEvent(new Event('change', { bubbles: true })); } else el.click(); return true; } this.focusFirst(root); return false; }
}
