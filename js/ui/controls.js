/* FOOTBALL CAREER 3D - controles touch (joystick virtual + botões) e teclado */
(function (FC) {
  'use strict';
  const BTN = [
    { a: 'shoot', label: 'CHUTE', cls: 'big b-shoot', hold: true },
    { a: 'pass', label: 'PASSE', cls: 'big b-pass' },
    { a: 'long', label: 'LANÇAR', cls: 'mid b-long' },
    { a: 'through', label: 'ENFIADA', cls: 'mid b-through' },
    { a: 'cross', label: 'CRUZAR', cls: 'mid b-cross' },
    { a: 'dribble', label: 'DRIBLE', cls: 'mid b-dribble' },
    { a: 'tackle', label: 'DESARME', cls: 'mid b-tackle' },
    { a: 'sprint', label: 'CORRER', cls: 'mid b-sprint', hold: true },
    { a: 'switch', label: 'TROCAR', cls: 'small b-switch' }
  ];
  const KEYS = { KeyO: 'through', KeyJ: 'pass', KeyK: 'shoot', KeyL: 'long', KeyI: 'cross', KeyU: 'dribble', Space: 'tackle', KeyQ: 'switch', ShiftLeft: 'sprint', ShiftRight: 'sprint' };

  const C = {
    el: null, state: { jx: 0, jy: 0, mag: 0, sprint: false }, handler: null, keys: {}, joyId: null, joyOrigin: null,
    shootStart: 0, charging: false, ctx: {}, enabled: false,

    init(container) {
      this.el = container;
      container.innerHTML = `
        <div class="joy-zone" id="joyZone"><div class="joy-base" id="joyBase"><div class="joy-knob" id="joyKnob"></div></div><div class="joy-hint">mover</div></div>
        <div class="btn-cluster">${BTN.map((b) => `<button class="cbtn ${b.cls}" data-a="${b.a}"><span>${b.label}</span></button>`).join('')}</div>
        <div class="power" id="powerBar"><div id="powerFill"></div><span>força</span></div>`;
      const zone = container.querySelector('#joyZone');
      this.base = container.querySelector('#joyBase'); this.knob = container.querySelector('#joyKnob');
      zone.addEventListener('pointerdown', (e) => this.joyStart(e));
      zone.addEventListener('pointermove', (e) => this.joyMove(e));
      zone.addEventListener('pointerup', (e) => this.joyEnd(e));
      zone.addEventListener('pointercancel', (e) => this.joyEnd(e));
      container.querySelectorAll('.cbtn').forEach((b) => {
        const a = b.dataset.a;
        const def = BTN.find((x) => x.a === a);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { /* */ } b.classList.add('on'); this.down(a, def); });
        const up = (e) => { e.preventDefault(); b.classList.remove('on'); this.up(a, def); };
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        b.addEventListener('contextmenu', (e) => e.preventDefault());
      });
      window.addEventListener('keydown', (e) => this.key(e, true));
      window.addEventListener('keyup', (e) => this.key(e, false));
      this.power = container.querySelector('#powerBar'); this.powerFill = container.querySelector('#powerFill');
    },

    onAction(fn) { this.handler = fn; },
    emit(a, o) { if (this.enabled && this.handler) this.handler(a, o || {}); },
    vibrate(ms) { try { if (FC.settings && FC.settings.vibrate && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* */ } },

    show(on, scale) {
      this.enabled = on;
      this.el.hidden = !on;
      this.el.style.setProperty('--cs', scale || 1);
      if (!on) this.reset();
    },
    reset() { this.state.jx = this.state.jy = this.state.mag = 0; this.state.sprint = false; this.joyId = null; this.charging = false; if (this.power) this.power.classList.remove('show'); if (this.base) this.base.classList.remove('active'); },

    // contexto: com bola / sem bola / modo carreira de jogador
    setContext(ctx) {
      const key = JSON.stringify(ctx);
      if (key === this.ctxKey) return;
      this.ctxKey = key; this.ctx = ctx;
      this.el.querySelectorAll('.cbtn').forEach((b) => {
        const a = b.dataset.a;
        let on = true, label = BTN.find((x) => x.a === a).label;
        if (ctx.restart) { on = ['pass', 'long', 'cross', 'shoot', 'through'].indexOf(a) >= 0; if (a === 'cross' && ctx.restart === 'throwin') label = 'LATERAL'; }
        else if (ctx.hasBall) on = ['tackle', 'switch'].indexOf(a) < 0;
        else {
          on = ['tackle', 'switch', 'sprint'].indexOf(a) >= 0 || (ctx.playerMode && (a === 'pass' || a === 'shoot'));
          if (ctx.playerMode && a === 'pass') label = 'PEDIR';
          if (ctx.playerMode && a === 'shoot') label = 'CHUTE DE 1ª';
        }
        if (a === 'switch' && ctx.playerMode) on = false;
        if (a === 'sprint') on = !ctx.restart;
        b.classList.toggle('off', !on);
        b.querySelector('span').textContent = label;
      });
    },

    down(a, def) {
      FC.Audio && FC.Audio.resume();
      this.vibrate(12);
      if (a === 'sprint') { this.state.sprint = true; return; }
      if (a === 'shoot') { this.charging = true; this.shootStart = performance.now(); this.power.classList.add('show'); return; }
      this.emit(a);
    },
    up(a) {
      if (a === 'sprint') { this.state.sprint = false; return; }
      if (a === 'shoot' && this.charging) {
        this.charging = false; this.power.classList.remove('show');
        const t = (performance.now() - this.shootStart) / 1000;
        const power = t < 0.18 ? 0.25 : Math.min(1, 0.3 + t / 0.9 * 0.7);
        this.emit('shoot', { power });
      }
    },
    tick() {
      if (this.charging) {
        const t = (performance.now() - this.shootStart) / 1000;
        const p = t < 0.18 ? 0.25 : Math.min(1, 0.3 + t / 0.9 * 0.7);
        this.powerFill.style.width = Math.round(p * 100) + '%';
        if (t > 1.6) this.up('shoot');
      }
      // teclado
      const k = this.keys;
      let kx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
      let ky = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      if (this.joyId == null && (kx || ky)) { const l = Math.hypot(kx, ky); this.state.jx = kx / l; this.state.jy = ky / l; this.state.mag = 1; }
      else if (this.joyId == null && this.keyMoved) { this.state.jx = this.state.jy = this.state.mag = 0; }
      this.keyMoved = !!(kx || ky);
    },

    key(e, down) {
      if (!this.enabled) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) >= 0) e.preventDefault();
      const was = this.keys[code];
      this.keys[code] = down;
      const a = KEYS[code];
      if (a && down && !was) this.down(a, BTN.find((b) => b.a === a));
      if (a && !down) this.up(a);
      if (down && !was && code === 'KeyC') this.emit('camera');
      if (down && !was && (code === 'KeyP' || code === 'Escape')) this.emit('pause');
    },

    joyStart(e) {
      if (this.joyId != null) return;
      e.preventDefault();
      FC.Audio && FC.Audio.resume();
      this.joyId = e.pointerId;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      const r = e.currentTarget.getBoundingClientRect();
      this.joyOrigin = { x: e.clientX, y: e.clientY };
      this.base.style.left = (e.clientX - r.left) + 'px'; this.base.style.top = (e.clientY - r.top) + 'px';
      this.base.classList.add('active');
      this.joyMove(e);
    },
    joyMove(e) {
      if (e.pointerId !== this.joyId) return;
      const R = 56 * (parseFloat(getComputedStyle(this.el).getPropertyValue('--cs')) || 1);
      let dx = e.clientX - this.joyOrigin.x, dy = e.clientY - this.joyOrigin.y;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const mag = Math.min(1, d / R);
      this.state.mag = mag < 0.12 ? 0 : mag;
      this.state.jx = d > 0 ? dx / Math.max(d, 1e-3) : 0;
      this.state.jy = d > 0 ? -dy / Math.max(d, 1e-3) : 0;
    },
    joyEnd(e) {
      if (e.pointerId !== this.joyId) return;
      this.joyId = null; this.state.mag = 0; this.state.jx = this.state.jy = 0;
      this.knob.style.transform = 'translate(0,0)';
      this.base.classList.remove('active');
    }
  };
  FC.Controls = C;
})(window.FC = window.FC || {});
