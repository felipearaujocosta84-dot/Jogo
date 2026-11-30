/* FOOTBALL CAREER 3D - controles touch no estilo do futebol mobile (eFootball) + teclado
   - joystick fixo no canto inferior esquerdo (360°, zona morta configurável, resposta suavizada)
   - 6 botões no canto inferior direito que trocam sozinhos entre ATAQUE e DEFESA conforme a posse da bola
   - toque rápido x segurar: chute e passe com força pela duração; drible contextual; pressão/cobertura enquanto segura
   - vários toques ao mesmo tempo (cada dedo tem seu próprio ponteiro); tocar nos botões nunca move o joystick */
(function (FC) {
  'use strict';
  const ICON = {
    shoot: '<path d="M4 18 L15 7" stroke-width="2.6"/><circle cx="17.5" cy="5.5" r="3.2"/><path d="M3 21h8" stroke-width="2"/>',
    pass: '<circle cx="6" cy="17" r="2.6"/><path d="M8.5 15.5 L18 7" stroke-width="2.4"/><path d="M13 6.5h5.5V12" stroke-width="2.4"/>',
    through: '<circle cx="5" cy="18" r="2.4"/><path d="M7 16 Q12 4 20 8" stroke-width="2.2"/><path d="M16 5l4 3-3.6 3.4" stroke-width="2.2"/>',
    cross: '<circle cx="5" cy="17" r="2.4"/><path d="M7 15 Q11 1 20 11" stroke-width="2.2"/><path d="M20 11l-4.5-.5M20 11l-.4-4.5" stroke-width="2.2"/>',
    dribble: '<path d="M4 6 q4 4 0 8 q-4 4 0 8" stroke-width="2.2" transform="translate(4 -2)"/><circle cx="17" cy="16" r="3"/>',
    sprint: '<path d="M13 3l-6 10h5l-2 8 8-12h-5l2-6z" stroke-width="1.8"/>',
    tackle: '<path d="M4 19h9l5-6" stroke-width="2.4"/><circle cx="18.5" cy="7" r="3"/>',
    press: '<circle cx="12" cy="12" r="7.5" stroke-width="2"/><circle cx="12" cy="12" r="3"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" stroke-width="2"/>',
    cover: '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M3 20q4-7 8 0M13 20q4-7 8 0" stroke-width="2"/>',
    slide: '<path d="M3 15l7-2 9 4" stroke-width="2.6"/><circle cx="6" cy="8" r="2.6"/><path d="M3 20h18" stroke-width="1.6"/>',
    switch: '<path d="M4 8h13l-3-3M20 16H7l3 3" stroke-width="2.3"/>'
  };
  const LABEL = { shoot: 'CHUTE', pass: 'PASSE', through: 'ENFIADA', cross: 'CRUZAR', dribble: 'DRIBLE', sprint: 'CORRER', tackle: 'DESARME', press: 'PRESSIONAR', cover: 'COBERTURA', slide: 'CARRINHO', switch: 'TROCAR' };
  // posições (mesmo lugar no ataque e na defesa: o polegar aprende os atalhos)
  const SLOTS = ['s1', 's2', 's3', 's4', 's5', 's6'];
  const ATTACK = { s1: 'shoot', s2: 'pass', s3: 'through', s4: 'cross', s5: 'dribble', s6: 'sprint' };
  const DEFENSE = { s1: 'tackle', s2: 'press', s3: 'cover', s4: 'slide', s5: 'switch', s6: 'sprint' };
  const HOLD = { shoot: 'power', pass: 'power', sprint: 'flag', press: 'flag', cover: 'flag', dribble: 'tapHold' };
  const KEYS = { KeyO: 's3', KeyJ: 's2', KeyK: 's1', KeyL: 's4', KeyI: 's4', KeyU: 's5', Space: 's1', KeyQ: 's5', ShiftLeft: 's6', ShiftRight: 's6', KeyE: 's2', KeyR: 's3' };
  const TAP = 0.2;   // até 0,2 s é toque rápido

  const C = {
    el: null, state: { jx: 0, jy: 0, mag: 0, sprint: false, press: false, cover: false }, raw: { x: 0, y: 0, mag: 0 },
    handler: null, keys: {}, joyId: null, joyOrigin: null, holds: {}, ctx: {}, enabled: false, mode: 'attack', dead: 0.12,

    init(container) {
      this.el = container;
      container.innerHTML = `
        <div class="joy-zone" id="joyZone"><div class="joy-base" id="joyBase"><div class="joy-dir" id="joyDir"></div><div class="joy-knob" id="joyKnob"></div></div></div>
        <div class="btn-cluster attack" id="btnCluster">${SLOTS.map((s) => `<button class="cbtn ${s}" data-slot="${s}" aria-label=""><svg viewBox="0 0 24 24" class="ic"></svg><span class="lb"></span><i class="ring"></i></button>`).join('')}
          <div class="mode-tag" id="modeTag">ATAQUE</div></div>`;
      const zone = container.querySelector('#joyZone');
      this.base = container.querySelector('#joyBase'); this.knob = container.querySelector('#joyKnob'); this.dirEl = container.querySelector('#joyDir');
      this.cluster = container.querySelector('#btnCluster'); this.modeTag = container.querySelector('#modeTag');
      zone.addEventListener('pointerdown', (e) => this.joyStart(e));
      zone.addEventListener('pointermove', (e) => this.joyMove(e));
      zone.addEventListener('pointerup', (e) => this.joyEnd(e));
      zone.addEventListener('pointercancel', (e) => this.joyEnd(e));
      container.querySelectorAll('.cbtn').forEach((b) => {
        const slot = b.dataset.slot;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          try { b.setPointerCapture(e.pointerId); } catch (er) { /* */ }
          this.down(slot, e.pointerId);
        });
        const up = (e) => { e.preventDefault(); e.stopPropagation(); this.up(slot, e.pointerId); };
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        b.addEventListener('contextmenu', (e) => e.preventDefault());
      });
      window.addEventListener('keydown', (e) => this.key(e, true));
      window.addEventListener('keyup', (e) => this.key(e, false));
      this.applyMode('attack', true);
    },

    onAction(fn) { this.handler = fn; },
    emit(a, o) { if (this.enabled && this.handler) this.handler(a, o || {}); },
    vibrate(ms) { try { if (FC.settings && FC.settings.vibrate && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* */ } },

    show(on, scale) {
      this.enabled = on;
      this.el.hidden = !on;
      const s = FC.settings || {};
      this.el.style.setProperty('--cs', scale || s.controlsScale || 1);
      this.el.style.setProperty('--co', s.controlsOpacity != null ? s.controlsOpacity : 0.8);
      this.dead = s.joyDead != null ? s.joyDead : 0.12;
      if (!on) this.reset();
    },
    reset() {
      Object.assign(this.state, { jx: 0, jy: 0, mag: 0, sprint: false, press: false, cover: false });
      this.raw = { x: 0, y: 0, mag: 0 }; this.joyId = null; this.holds = {};
      if (this.el) this.el.querySelectorAll('.cbtn').forEach((b) => { b.classList.remove('on', 'charging'); b.style.removeProperty('--p'); });
      if (this.base) { this.base.classList.remove('active'); this.knob.style.transform = 'translate(0,0)'; }
    },

    // troca automática ataque/defesa pela posse da bola (com aviso visual)
    setContext(ctx) {
      const key = JSON.stringify(ctx);
      if (key === this.ctxKey) return;
      this.ctxKey = key; this.ctx = ctx;
      const mode = ctx.restart || ctx.hasBall || ctx.teamHasBall || ctx.looseOurs ? 'attack' : 'defense';
      this.applyMode(mode);
    },
    applyMode(mode, force) {
      const ctx = this.ctx || {};
      const changed = mode !== this.mode;
      this.mode = mode;
      const map = mode === 'attack' ? ATTACK : DEFENSE;
      this.cluster.classList.toggle('attack', mode === 'attack'); this.cluster.classList.toggle('defense', mode === 'defense');
      this.modeTag.textContent = mode === 'attack' ? 'ATAQUE' : 'DEFESA';
      if (changed && !force) { this.cluster.classList.remove('swap'); void this.cluster.offsetWidth; this.cluster.classList.add('swap'); }
      for (const slot of SLOTS) {
        const b = this.cluster.querySelector('.' + slot);
        const a = map[slot];
        let label = LABEL[a], on = true, act = a;
        if (mode === 'attack') {
          if (ctx.restart) { on = ['shoot', 'pass', 'through', 'cross'].indexOf(a) >= 0; if (a === 'cross' && ctx.restart === 'throwin') label = 'LATERAL'; }
          else if (!ctx.hasBall) {
            // carreira de jogador: o time tem a bola, mas não você
            if (ctx.playerMode) { on = a === 'pass' || a === 'shoot' || a === 'through' || a === 'sprint'; if (a === 'pass') label = 'PEDIR'; if (a === 'shoot') label = 'CHUTE DE 1ª'; if (a === 'through') label = 'PEDIR NA FRENTE'; }
            else on = a === 'sprint' || a === 'dribble';
            if (!ctx.playerMode && a === 'dribble') { act = 'switch'; label = LABEL.switch; }
          } else if (a === 'cross' && !ctx.wide) label = 'LANÇAR';
        } else if (ctx.playerMode && a === 'switch') on = false;
        if (a === 'sprint') on = !ctx.restart;
        b.dataset.a = act; b.dataset.on = on ? '1' : '0';
        b.classList.toggle('off', !on);
        b.querySelector('.lb').textContent = label;
        b.querySelector('.ic').innerHTML = ICON[act] || '';
        b.setAttribute('aria-label', label);
      }
    },

    down(slot, pid) {
      const b = this.cluster.querySelector('.' + slot);
      if (!b || b.dataset.on !== '1') return;
      FC.Audio && FC.Audio.resume();
      const a = b.dataset.a;
      this.vibrate(10);
      b.classList.add('on');
      const kind = HOLD[a];
      this.holds[slot] = { a, t0: performance.now(), pid, fired: false };
      if (kind === 'flag') { this.state[a] = true; if (a !== 'sprint') this.emit(a + 'On'); return; }
      if (kind === 'power') { b.classList.add('charging'); return; }
      if (kind === 'tapHold') return;   // decide no soltar (ou ao passar do tempo de toque)
      this.emit(a);
    },
    up(slot, pid) {
      const h = this.holds[slot];
      const b = this.cluster.querySelector('.' + slot);
      if (b) { b.classList.remove('on', 'charging'); b.style.removeProperty('--p'); }
      if (!h || (pid != null && h.pid != null && pid !== h.pid)) return;
      delete this.holds[slot];
      const kind = HOLD[h.a], t = (performance.now() - h.t0) / 1000;
      if (kind === 'flag') { this.state[h.a] = false; if (h.a !== 'sprint') this.emit(h.a + 'Off'); return; }
      if (kind === 'power') { this.emit(h.a, { power: C.power(h.a, t), tap: t < TAP }); return; }
      if (kind === 'tapHold' && !h.fired) this.emit(h.a, { hold: false });
    },
    // força: toque rápido = colocado/normal; segurar aumenta até o máximo
    power(a, t) {
      if (a === 'shoot') return t < 0.18 ? 0.25 : Math.min(1, 0.3 + (t - 0.18) / 0.8 * 0.7);
      return t < TAP ? null : Math.min(1, 0.35 + (t - TAP) / 0.7 * 0.65);
    },

    tick(dt) {
      dt = dt || 1 / 60;
      const now = performance.now();
      for (const slot in this.holds) {
        const h = this.holds[slot], t = (now - h.t0) / 1000, b = this.cluster.querySelector('.' + slot);
        if (HOLD[h.a] === 'power') {
          const p = C.power(h.a, t);
          b.style.setProperty('--p', p == null ? 0 : p);
          if (t > 1.7) this.up(slot, h.pid);
        } else if (HOLD[h.a] === 'tapHold' && !h.fired && t > 0.28) { h.fired = true; this.emit(h.a, { hold: true }); this.vibrate(18); }
      }
      // teclado
      const k = this.keys;
      const kx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
      const ky = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      if (this.joyId == null && (kx || ky)) { const l = Math.hypot(kx, ky); this.raw = { x: kx / l, y: ky / l, mag: 1 }; }
      else if (this.joyId == null && this.keyMoved) this.raw = { x: 0, y: 0, mag: 0 };
      this.keyMoved = !!(kx || ky);
      // resposta suave: direção e intensidade se aproximam do comando (sem tranco), soltar para rápido
      const st = this.state, r = this.raw;
      const kk = 1 - Math.exp(-(r.mag > st.mag ? 22 : 30) * dt);
      if (r.mag > 0) {
        let x = st.mag > 0.05 ? st.jx + (r.x - st.jx) * kk : r.x, y = st.mag > 0.05 ? st.jy + (r.y - st.jy) * kk : r.y;
        const l = Math.hypot(x, y) || 1; st.jx = x / l; st.jy = y / l;
      }
      st.mag = st.mag + (r.mag - st.mag) * kk;
      if (r.mag === 0 && st.mag < 0.04) st.mag = 0;
    },

    key(e, down) {
      if (!this.enabled) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) >= 0) e.preventDefault();
      const was = this.keys[code];
      this.keys[code] = down;
      const slot = KEYS[code];
      if (slot && down && !was) this.down(slot, 'k' + code);
      if (slot && !down) this.up(slot, 'k' + code);
      if (down && !was && code === 'KeyC') this.emit('camera');
      if (down && !was && (code === 'KeyP' || code === 'Escape')) this.emit('pause');
    },

    // joystick: base fixa no canto; tocar longe da base a reposiciona (joystick flutuante dentro da área)
    joyRadius() { return 58 * (parseFloat(getComputedStyle(this.el).getPropertyValue('--cs')) || 1); },
    joyStart(e) {
      if (this.joyId != null) return;
      e.preventDefault();
      FC.Audio && FC.Audio.resume();
      this.joyId = e.pointerId;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      const zr = e.currentTarget.getBoundingClientRect(), br = this.base.getBoundingClientRect();
      const cx = br.left + br.width / 2, cy = br.top + br.height / 2;
      const R = this.joyRadius();
      if (Math.hypot(e.clientX - cx, e.clientY - cy) > R * 1.5) {
        this.base.style.left = (e.clientX - zr.left) + 'px'; this.base.style.top = (e.clientY - zr.top) + 'px'; this.base.style.bottom = 'auto';
        this.joyOrigin = { x: e.clientX, y: e.clientY };
      } else this.joyOrigin = { x: cx, y: cy };
      this.base.classList.add('active');
      this.joyMove(e);
    },
    joyMove(e) {
      if (e.pointerId !== this.joyId) return;
      const R = this.joyRadius();
      let dx = e.clientX - this.joyOrigin.x, dy = e.clientY - this.joyOrigin.y;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const m = Math.min(1, d / R);
      const mag = m < this.dead ? 0 : (m - this.dead) / (1 - this.dead);   // zona morta reescalonada
      this.raw.mag = mag;
      if (d > 0) { this.raw.x = dx / d; this.raw.y = -dy / d; }
      this.dirEl.style.opacity = mag > 0 ? 1 : 0;
      this.dirEl.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`;
    },
    joyEnd(e) {
      if (e.pointerId !== this.joyId) return;
      this.joyId = null; this.raw = { x: 0, y: 0, mag: 0 };
      this.knob.style.transform = 'translate(0,0)'; this.dirEl.style.opacity = 0;
      this.base.classList.remove('active');
      this.base.style.removeProperty('left'); this.base.style.removeProperty('top'); this.base.style.removeProperty('bottom');
    }
  };
  FC.Controls = C;
})(window.FC = window.FC || {});
