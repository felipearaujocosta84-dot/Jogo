// Entrada unificada: teclado + controles de toque (joystick virtual e botoes).
RPG.Input = {
  mx: 0, my: 0, run: false, defend: false,
  pressed: {}, // acoes de um toque so: attack, special, dodge, interact, skill1, skill2, potion, menu, map
  keyRun: false, touchRun: false,
  press(a) { this.pressed[a] = true; },
  take(a) { const v = this.pressed[a]; this.pressed[a] = false; return v; },
  clear() { this.pressed = {}; this.mx = this.my = 0; this.defend = false; },
  isTouch() {
    const t = RPG.Settings.data.touch;
    if (t === 'on') return true; if (t === 'off') return false;
    return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  },
  setupKeyboard(scene) {
    const K = Phaser.Input.Keyboard.KeyCodes;
    const k = scene.input.keyboard.addKeys({
      up: K.W, down: K.S, left: K.A, right: K.D, up2: K.UP, down2: K.DOWN, left2: K.LEFT, right2: K.RIGHT,
      run: K.SHIFT, defend: K.F, attack: K.J, attack2: K.SPACE, special: K.K, dodge: K.L, interact: K.E,
      skill1: K.ONE, skill2: K.TWO, potion: K.Q, menu: K.ESC, tab: K.TAB, map: K.M, inv: K.I, journal: K.U, enter: K.ENTER,
    }, false);
    this.keys = k;
    const map = { attack: 'attack', attack2: 'attack', special: 'special', dodge: 'dodge', interact: 'interact', skill1: 'skill1', skill2: 'skill2', potion: 'potion', menu: 'menu', tab: 'menu', map: 'map', inv: 'inv', journal: 'journal', enter: 'interact' };
    for (const name in map) k[name].on('down', () => { if (RPG.UI && RPG.UI.handleKey(map[name])) return; this.press(map[name]); });
    scene.input.keyboard.addCapture([K.SPACE, K.TAB, K.UP, K.DOWN, K.LEFT, K.RIGHT]);
  },
  updateKeyboard() {
    const k = this.keys; if (!k) return;
    let x = 0, y = 0;
    if (k.left.isDown || k.left2.isDown) x -= 1; if (k.right.isDown || k.right2.isDown) x += 1;
    if (k.up.isDown || k.up2.isDown) y -= 1; if (k.down.isDown || k.down2.isDown) y += 1;
    if (x || y || !this.touchActive) { const l = Math.hypot(x, y) || 1; this.mx = x / l; this.my = y / l; }
    this.keyRun = k.run.isDown;
    this.run = this.keyRun || this.touchRun;
    this.defend = k.defend.isDown || this.touchDefend;
  },
  // ----- toque (DOM) -----
  setupTouch() {
    const root = document.getElementById('touch');
    if (!root) return;
    const stick = document.getElementById('stick'), knob = document.getElementById('knob');
    let id = null, cx = 0, cy = 0;
    const R = () => stick.getBoundingClientRect().width / 2;
    const move = (t) => {
      let dx = t.clientX - cx, dy = t.clientY - cy; const r = R(), d = Math.hypot(dx, dy);
      if (d > r) { dx = dx / d * r; dy = dy / d * r; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const n = Math.min(1, d / r);
      if (n < 0.15) { this.mx = this.my = 0; } else { this.mx = dx / r; this.my = dy / r; const l = Math.hypot(this.mx, this.my); this.mx /= Math.max(1, l); this.my /= Math.max(1, l); }
      this.touchRun = n > 0.92;
    };
    const zone = document.getElementById('stickzone');
    zone.addEventListener('touchstart', (e) => {
      e.preventDefault(); const t = e.changedTouches[0]; id = t.identifier;
      const rect = zone.getBoundingClientRect();
      // joystick flutuante: aparece onde o dedo tocou
      stick.style.left = (t.clientX - rect.left) + 'px'; stick.style.top = (t.clientY - rect.top) + 'px';
      stick.classList.add('active'); cx = t.clientX; cy = t.clientY; this.touchActive = true; move(t);
    }, { passive: false });
    zone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) move(t); }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; this.mx = this.my = 0; this.touchRun = false; this.touchActive = false; knob.style.transform = ''; stick.classList.remove('active'); stick.style.left = ''; stick.style.top = ''; } };
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    root.querySelectorAll('[data-act]').forEach((b) => {
      const act = b.dataset.act;
      const down = (e) => { e.preventDefault(); RPG.Audio.init(); b.classList.add('down'); if (act === 'defend') this.touchDefend = true; else if (act === 'menu') RPG.UI.toggleMenu(); else if (act === 'map') RPG.UI.openMenu('map'); else this.press(act); };
      const up = (e) => { e.preventDefault(); b.classList.remove('down'); if (act === 'defend') this.touchDefend = false; };
      b.addEventListener('touchstart', down, { passive: false }); b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up);
      b.addEventListener('mousedown', down); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up);
    });
  },
};
