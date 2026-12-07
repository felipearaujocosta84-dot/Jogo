/* STREET CHAMPIONS — controles: teclado (1 ou 2 jogadores), gamepad e touchscreen multitoque para Android.
   Cada jogador recebe { held, pressed, released } com os botões:
   left right up down lp lk hp hk block special grab super pause */
'use strict';
(function (SC) {
  const BTN = ['left', 'right', 'up', 'down', 'lp', 'lk', 'hp', 'hk', 'block', 'special', 'grab', 'super', 'pause'];
  const blank = () => {
    const o = { held: {}, pressed: {}, released: {} };
    for (const b of BTN) { o.held[b] = false; o.pressed[b] = false; o.released[b] = false; }
    return o;
  };

  const KEYS_P1 = {
    KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
    KeyJ: 'lp', KeyK: 'lk', KeyU: 'hp', KeyI: 'hk', KeyL: 'block', KeyO: 'special', KeyH: 'grab', KeyY: 'super', Space: 'block',
    Escape: 'pause', KeyP: 'pause',
  };
  const KEYS_P2 = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    Numpad1: 'lp', Numpad2: 'lk', Numpad4: 'hp', Numpad5: 'hk', Numpad3: 'block', Numpad6: 'special', Numpad0: 'grab', Numpad7: 'super',
    Comma: 'lp', Period: 'lk', KeyM: 'hp', Slash: 'hk', ShiftRight: 'block', Semicolon: 'special', KeyN: 'grab', Quote: 'super',
  };

  const Input = SC.Input = {
    blank, BTN,
    players: [blank(), blank()],
    raw: { kb1: {}, kb2: {}, touch: {}, pad: [{}, {}] },
    twoPlayers: false,       // em Versus local, setas/numpad controlam o jogador 2
    enabled: true,

    init() {
      window.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        const k1 = KEYS_P1[e.code], k2 = KEYS_P2[e.code];
        if (k1) this.raw.kb1[k1] = true;
        if (k2) this.raw.kb2[k2] = true;
        if (k1 || k2) { if (SC.Game && SC.Game.scene === 'fight') e.preventDefault(); }
      });
      window.addEventListener('keyup', (e) => {
        const k1 = KEYS_P1[e.code], k2 = KEYS_P2[e.code];
        if (k1) this.raw.kb1[k1] = false;
        if (k2) this.raw.kb2[k2] = false;
      });
      window.addEventListener('blur', () => this.releaseAll());
    },
    releaseAll() {
      this.raw.kb1 = {}; this.raw.kb2 = {}; this.raw.touch = {};
      document.querySelectorAll('#touch .pressed').forEach((el) => el.classList.remove('pressed'));
      if (this.touchState) this.touchState.clear();
    },

    pollPads() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < 2; i++) {
        const p = pads && pads[i], r = {};
        if (p && p.connected) {
          const b = (n) => p.buttons[n] && p.buttons[n].pressed;
          const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
          r.left = b(14) || ax < -0.45; r.right = b(15) || ax > 0.45; r.up = b(12) || ay < -0.55; r.down = b(13) || ay > 0.55;
          r.lp = b(2); r.lk = b(0); r.hp = b(3); r.hk = b(1); r.block = b(4); r.special = b(5); r.grab = b(7); r.super = b(6); r.pause = b(9);
        }
        this.raw.pad[i] = r;
      }
    },

    // Chamado uma vez por quadro lógico
    update() {
      this.pollPads();
      const sources = [
        [this.raw.kb1, this.raw.touch, this.raw.pad[0], this.twoPlayers ? {} : this.raw.kb2],
        [this.twoPlayers ? this.raw.kb2 : {}, this.raw.pad[1]],
      ];
      for (let p = 0; p < 2; p++) {
        const st = this.players[p];
        for (const b of BTN) {
          const now = this.enabled && sources[p].some((s) => s[b]);
          st.pressed[b] = now && !st.held[b];
          st.released[b] = !now && st.held[b];
          st.held[b] = now;
        }
      }
    },

    // ---------- touchscreen ----------
    buildTouch(root) {
      root.innerHTML = `
        <div class="dpad" id="dpad">
          <div class="dp up" data-d="up">▲<small>PULO</small></div>
          <div class="dp left" data-d="left">◀</div>
          <div class="dp right" data-d="right">▶</div>
          <div class="dp down" data-d="down">▼<small>AGACHAR</small></div>
          <div class="dp-center"></div>
        </div>
        <div class="btns" id="btns">
          <div class="tb lp" data-b="lp">SOCO</div>
          <div class="tb hp" data-b="hp">SOCO<br>FORTE</div>
          <div class="tb lk" data-b="lk">CHUTE</div>
          <div class="tb hk" data-b="hk">CHUTE<br>FORTE</div>
          <div class="tb block" data-b="block">DEFESA</div>
          <div class="tb grab" data-b="grab">AGARRAR</div>
          <div class="tb special" data-b="special">ESPECIAL</div>
          <div class="tb super" data-b="super" id="superBtn">SUPER</div>
        </div>
        <div class="tb finish hidden" id="finishBtn" data-b="special">FINALIZAR!</div>`;
      const dpad = root.querySelector('#dpad');
      const ptr = this.touchState = new Map(); // pointerId -> {type:'dpad'|'btn', el}
      const setDir = (state) => {
        for (const d of ['up', 'down', 'left', 'right']) {
          this.raw.touch[d] = !!state[d];
          dpad.querySelector('.' + d).classList.toggle('pressed', !!state[d]);
        }
      };
      const dpadDirs = () => {
        const s = {};
        for (const p of ptr.values()) if (p.type === 'dpad') Object.assign(s, p.dirs);
        setDir(s);
      };
      const calcDirs = (x, y) => {
        const r = dpad.getBoundingClientRect();
        const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
        const dead = r.width * 0.12, dirs = {};
        const ang = Math.atan2(dy, dx), dist = Math.hypot(dx, dy);
        if (dist < dead) return dirs;
        // 8 direções; diagonais com fatia mais estreita para não pular sem querer
        const deg = ang * 180 / Math.PI;
        if (deg > -67.5 && deg < 67.5) dirs.right = true;
        if (deg > 112.5 || deg < -112.5) dirs.left = true;
        if (deg < -30 && deg > -150) dirs.up = true;
        if (deg > 35 && deg < 145) dirs.down = true;
        return dirs;
      };
      const btnAt = (x, y) => {
        const el = document.elementFromPoint(x, y);
        return el && el.closest ? el.closest('.tb') : null;
      };
      const refreshBtns = () => {
        const held = {};
        for (const p of ptr.values()) if (p.type === 'btn' && p.el) held[p.el.dataset.b] = true;
        root.querySelectorAll('.tb').forEach((el) => el.classList.toggle('pressed', !!held[el.dataset.b] && [...ptr.values()].some((p) => p.el === el)));
        for (const b of ['lp', 'lk', 'hp', 'hk', 'block', 'special', 'grab', 'super']) this.raw.touch[b] = !!held[b];
      };
      const down = (e) => {
        e.preventDefault();
        SC.Audio.unlock();
        const inDpad = e.target.closest && e.target.closest('#dpad');
        if (inDpad) { ptr.set(e.pointerId, { type: 'dpad', dirs: calcDirs(e.clientX, e.clientY) }); dpadDirs(); }
        else { const el = btnAt(e.clientX, e.clientY); if (el) { ptr.set(e.pointerId, { type: 'btn', el }); refreshBtns(); SC.vibrate(8); } }
        try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      };
      const move = (e) => {
        const p = ptr.get(e.pointerId); if (!p) return;
        e.preventDefault();
        if (p.type === 'dpad') { p.dirs = calcDirs(e.clientX, e.clientY); dpadDirs(); }
        else { const el = btnAt(e.clientX, e.clientY); if (el && el !== p.el) { p.el = el; refreshBtns(); SC.vibrate(6); } }
      };
      const up = (e) => {
        const p = ptr.get(e.pointerId); if (!p) return;
        ptr.delete(e.pointerId);
        if (p.type === 'dpad') dpadDirs(); else refreshBtns();
      };
      root.addEventListener('pointerdown', down, { passive: false });
      root.addEventListener('pointermove', move, { passive: false });
      root.addEventListener('pointerup', up);
      root.addEventListener('pointercancel', up);
      root.addEventListener('lostpointercapture', up);
      root.addEventListener('contextmenu', (e) => e.preventDefault());
      this.applyTouchSettings();
    },
    applyTouchSettings() {
      const root = document.getElementById('touch'); if (!root) return;
      const s = SC.Save.settings;
      root.style.setProperty('--touch-opacity', s.controlsOpacity);
      root.style.setProperty('--touch-scale', s.controlsScale);
    },
    isTouchDevice() { return 'ontouchstart' in window || navigator.maxTouchPoints > 0; },
  };
})(window.SC);
