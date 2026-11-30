/* FOOTBALL CAREER 3D - controles touch no estilo do futebol mobile (eFootball) + teclado
   v8.0:
   - joystick 360° com resposta imediata, curva de sensibilidade ajustável e zona morta configurável
   - 7 botões que trocam sozinhos entre ATAQUE (passe, chute, enfiada, lançamento, cruzamento, drible, correr)
     e DEFESA (desarme, pressão, cobertura, carrinho, trocar jogadora, correr) conforme a posse da bola
   - vários dedos ao mesmo tempo (joystick + botões), cada dedo tem seu ponteiro; um botão não dispara duas vezes
   - proteções contra joystick "preso": soltar todos os dedos, perder o toque, trocar de app ou minimizar zera tudo
   - posição e tamanho de cada botão e do joystick personalizáveis (editor arrastável), salvos nas configurações */
(function (FC) {
  'use strict';
  const ICON = {
    shoot: '<path d="M4 18 L15 7" stroke-width="2.6"/><circle cx="17.5" cy="5.5" r="3.2"/><path d="M3 21h8" stroke-width="2"/>',
    pass: '<circle cx="6" cy="17" r="2.6"/><path d="M8.5 15.5 L18 7" stroke-width="2.4"/><path d="M13 6.5h5.5V12" stroke-width="2.4"/>',
    through: '<circle cx="5" cy="18" r="2.4"/><path d="M7 16 Q12 4 20 8" stroke-width="2.2"/><path d="M16 5l4 3-3.6 3.4" stroke-width="2.2"/>',
    long: '<circle cx="4.5" cy="18.5" r="2.3"/><path d="M6.5 16.5 Q12 -1 21 14" stroke-width="2.1" stroke-dasharray="2.6 2"/><path d="M21 14l-4-1M21 14l.6-4" stroke-width="2.1"/>',
    cross: '<circle cx="5" cy="17" r="2.4"/><path d="M7 15 Q11 1 20 11" stroke-width="2.2"/><path d="M20 11l-4.5-.5M20 11l-.4-4.5" stroke-width="2.2"/>',
    dribble: '<path d="M4 6 q4 4 0 8 q-4 4 0 8" stroke-width="2.2" transform="translate(4 -2)"/><circle cx="17" cy="16" r="3"/>',
    sprint: '<path d="M13 3l-6 10h5l-2 8 8-12h-5l2-6z" stroke-width="1.8"/>',
    tackle: '<path d="M4 19h9l5-6" stroke-width="2.4"/><circle cx="18.5" cy="7" r="3"/>',
    press: '<circle cx="12" cy="12" r="7.5" stroke-width="2"/><circle cx="12" cy="12" r="3"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" stroke-width="2"/>',
    cover: '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M3 20q4-7 8 0M13 20q4-7 8 0" stroke-width="2"/>',
    slide: '<path d="M3 15l7-2 9 4" stroke-width="2.6"/><circle cx="6" cy="8" r="2.6"/><path d="M3 20h18" stroke-width="1.6"/>',
    switch: '<path d="M4 8h13l-3-3M20 16H7l3 3" stroke-width="2.3"/>'
  };
  const LABEL = { shoot: 'CHUTE', pass: 'PASSE', through: 'ENFIADA', long: 'LANÇAMENTO', cross: 'CRUZAMENTO', dribble: 'DRIBLE', sprint: 'CORRER',
    tackle: 'DESARME', press: 'PRESSÃO', cover: 'COBERTURA', slide: 'CARRINHO', switch: 'TROCAR' };
  // posições (o mesmo lugar no ataque e na defesa: o polegar aprende os atalhos)
  const SLOTS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
  const ATTACK = { s1: 'shoot', s2: 'pass', s3: 'through', s4: 'long', s5: 'dribble', s6: 'sprint', s7: 'cross' };
  const DEFENSE = { s1: 'tackle', s2: 'press', s3: 'cover', s4: 'slide', s5: 'switch', s6: 'sprint', s7: null };
  const COLORS = {
    shoot: 'rgba(235, 80, 45, .74)', pass: 'rgba(40, 150, 80, .74)', through: 'rgba(40, 120, 170, .72)', long: 'rgba(20, 130, 130, .7)',
    cross: 'rgba(30, 105, 150, .7)', dribble: 'rgba(120, 70, 170, .7)', sprint: 'rgba(40, 32, 8, .66)', tackle: 'rgba(200, 40, 50, .76)',
    press: 'rgba(30, 90, 175, .78)', cover: 'rgba(60, 130, 200, .7)', slide: 'rgba(220, 120, 30, .72)', switch: 'rgba(90, 90, 100, .74)'
  };
  const HOLD = { shoot: 'power', pass: 'power', sprint: 'flag', press: 'flag', cover: 'flag', dribble: 'tapHold' };
  const KEYS = { KeyK: 's1', Space: 's1', KeyJ: 's2', KeyE: 's2', KeyO: 's3', KeyR: 's3', KeyI: 's4', KeyU: 's5', KeyQ: 's5', ShiftLeft: 's6', ShiftRight: 's6', KeyL: 's7' };
  const TAP = 0.2;   // até 0,2 s é toque rápido
  // layout padrão: centro de cada botão medido a partir do canto inferior direito (px, multiplicado pelo tamanho escolhido);
  // joystick: centro a partir do canto inferior esquerdo. Distâncias calculadas para nunca haver sobreposição (folga >= 8 px).
  const DEFAULT_LAYOUT = {
    s1: { x: 52, y: 70, s: 92 }, s2: { x: 147, y: 45, s: 82 }, s3: { x: 145, y: 129, s: 66 }, s4: { x: 236, y: 114, s: 70 },
    s5: { x: 53, y: 157, s: 62 }, s6: { x: 312, y: 66, s: 68 }, s7: { x: 236, y: 34, s: 70 },
    joy: { x: 92, y: 88, s: 140 }
  };
  // sensibilidade do joystick: expoente da curva (menor = responde mais cedo) e ganho (chega ao máximo antes do fim do curso)
  const SENS = { 0.8: { e: 1.3, g: 1 }, 1: { e: 1, g: 1.08 }, 1.25: { e: 0.78, g: 1.22 } };

  const C = {
    el: null, state: { jx: 0, jy: 0, mag: 0, sprint: false, press: false, cover: false }, raw: { x: 0, y: 0, mag: 0 },
    handler: null, keys: {}, joyId: null, joyOrigin: null, holds: {}, ctx: {}, enabled: false, mode: 'attack', dead: 0.12,
    layout: null, editing: false,

    init(container) {
      this.el = container;
      container.innerHTML = `
        <div class="joy-zone" id="joyZone"><div class="joy-base" id="joyBase"><div class="joy-dir" id="joyDir"></div><div class="joy-knob" id="joyKnob"></div></div></div>
        <div class="btn-cluster attack" id="btnCluster">${SLOTS.map((s) => `<button class="cbtn ${s}" data-slot="${s}" aria-label=""><svg viewBox="0 0 24 24" class="ic"></svg><span class="lb"></span><i class="ring"></i></button>`).join('')}
          <div class="mode-tag" id="modeTag">ATAQUE</div></div>`;
      const zone = container.querySelector('#joyZone');
      this.zone = zone;
      this.base = container.querySelector('#joyBase'); this.knob = container.querySelector('#joyKnob'); this.dirEl = container.querySelector('#joyDir');
      this.cluster = container.querySelector('#btnCluster'); this.modeTag = container.querySelector('#modeTag');
      this.btn = {};
      SLOTS.forEach((s) => { this.btn[s] = container.querySelector('.' + s); });
      zone.addEventListener('pointerdown', (e) => this.joyStart(e));
      zone.addEventListener('pointermove', (e) => this.joyMove(e));
      zone.addEventListener('pointerup', (e) => this.joyEnd(e));
      zone.addEventListener('pointercancel', (e) => this.joyEnd(e));
      zone.addEventListener('lostpointercapture', (e) => this.joyEnd(e));
      container.querySelectorAll('.cbtn').forEach((b) => {
        const slot = b.dataset.slot;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          if (this.editing) return this.editPick(slot, e);
          try { b.setPointerCapture(e.pointerId); } catch (er) { /* */ }
          this.down(slot, e.pointerId);
        });
        const up = (e) => { e.preventDefault(); e.stopPropagation(); if (this.editing) this.editEnd(e); else this.up(slot, e.pointerId); };
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
        b.addEventListener('contextmenu', (e) => e.preventDefault());
      });
      window.addEventListener('keydown', (e) => this.key(e, true));
      window.addEventListener('keyup', (e) => this.key(e, false));
      // proteções: o Android às vezes perde o "soltar" (dedo saindo pela borda, notificação, gesto do sistema)
      const allUp = (e) => { if (e.touches && e.touches.length === 0 && !this.editing) this.releaseAll(); };
      window.addEventListener('touchend', allUp, { passive: true });
      window.addEventListener('touchcancel', allUp, { passive: true });
      window.addEventListener('pointerup', (e) => { if (e.pointerId === this.joyId) this.joyEnd(e); }, true);
      window.addEventListener('pointercancel', (e) => { if (e.pointerId === this.joyId) this.joyEnd(e); }, true);
      window.addEventListener('blur', () => this.releaseAll());
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
      window.addEventListener('resize', () => this.applyLayout());
      this.applyMode('attack', true);
      this.applyLayout();
    },

    onAction(fn) { this.handler = fn; },
    emit(a, o) { if (this.enabled && !this.editing && this.handler) this.handler(a, o || {}); },
    vibrate(ms) { try { if (FC.settings && FC.settings.vibrate && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* */ } },

    show(on, scale) {
      this.enabled = on;
      this.el.hidden = !on && !this.editing;
      const s = FC.settings || {};
      this.el.style.setProperty('--cs', scale || s.controlsScale || 1);
      this.el.style.setProperty('--co', s.controlsOpacity != null ? s.controlsOpacity : 0.8);
      this.dead = s.joyDead != null ? s.joyDead : 0.12;
      this.applyLayout();
      if (!on) this.reset();
    },
    reset() {
      Object.assign(this.state, { jx: 0, jy: 0, mag: 0, sprint: false, press: false, cover: false });
      this.raw = { x: 0, y: 0, mag: 0 }; this.joyId = null; this.holds = {};
      if (this.el) this.el.querySelectorAll('.cbtn').forEach((b) => { b.classList.remove('on', 'charging'); b.style.removeProperty('--p'); });
      if (this.base) { this.base.classList.remove('active'); this.knob.style.transform = 'translate(0,0)'; this.dirEl.style.opacity = 0; this.placeJoy(); }
    },
    // todos os dedos saíram da tela: solta joystick e botões (os botões de força disparam como se tivessem sido soltos)
    releaseAll() {
      if (this.joyId != null) this.joyEnd({ pointerId: this.joyId });
      for (const slot of Object.keys(this.holds)) this.up(slot, this.holds[slot].pid);
      this.raw = { x: 0, y: 0, mag: 0 };
    },

    // ---------------- layout (posição e tamanho) ----------------
    cs() { return parseFloat(getComputedStyle(this.el).getPropertyValue('--cs')) || 1; },
    getLayout() {
      const user = (FC.settings && FC.settings.ctlLayout) || {};
      const L = {};
      for (const k in DEFAULT_LAYOUT) L[k] = Object.assign({}, DEFAULT_LAYOUT[k], user[k] || {});
      return L;
    },
    applyLayout() {
      if (!this.el) return;
      const L = this.layout = this.editLayoutData || this.getLayout();
      const cs = this.cs();
      let maxR = 0, maxTop = 0;
      for (const s of SLOTS) {
        const b = this.btn[s], o = L[s], d = o.s * cs;
        b.style.width = b.style.height = d + 'px';
        b.style.right = `calc(max(10px, var(--sr)) + ${(o.x * cs - d / 2).toFixed(1)}px)`;
        b.style.bottom = `calc(max(8px, var(--sb)) + ${(o.y * cs - d / 2).toFixed(1)}px)`;
        maxR = Math.max(maxR, o.x * cs + d / 2); maxTop = Math.max(maxTop, o.y * cs + d / 2);
        this.fitLabel(b);
      }
      this.modeTag.style.bottom = `calc(max(8px, var(--sb)) + ${(maxTop + 6).toFixed(0)}px)`;
      this.modeTag.style.right = 'max(14px, var(--sr))';
      // a área do joystick vai até perto dos botões (nunca por cima deles)
      const zw = Math.max(160, window.innerWidth - maxR - 34);
      this.zone.style.width = Math.min(zw, window.innerWidth * 0.6) + 'px';
      this.placeJoy();
    },
    placeJoy() {
      if (!this.base) return;
      const o = (this.layout || this.getLayout()).joy, cs = this.cs(), d = o.s * cs;
      this.base.style.width = this.base.style.height = d + 'px';
      this.base.style.left = `calc(max(18px, var(--sl)) + ${(o.x * cs).toFixed(1)}px)`;
      this.base.style.top = `calc(100% - max(14px, var(--sb)) - ${(o.y * cs).toFixed(1)}px)`;
      this.base.style.bottom = 'auto';
      this.el.style.setProperty('--jk', (d * 0.414).toFixed(1) + 'px');
    },
    fitLabel(b) {
      const lb = b.querySelector('.lb'); if (!lb) return;
      const d = parseFloat(b.style.width) || 70, n = Math.max(4, (lb.textContent || '').length);
      lb.style.fontSize = Math.min(d > 80 ? 13.5 : 11.5, (d * 0.86) / (n * 0.6)).toFixed(1) + 'px';
      lb.style.letterSpacing = n > 8 ? '-0.2px' : '';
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
        const b = this.btn[slot];
        const a = map[slot];
        // botão sem função neste modo: some (não fica um botão só de enfeite na tela)
        if (!a) {
          if (this.holds[slot]) this.up(slot, this.holds[slot].pid);
          b.dataset.on = 'x'; b.dataset.a = ''; b.classList.add('gone'); b.classList.remove('off'); continue;
        }
        b.classList.remove('gone');
        let label = LABEL[a], on = true, act = a;
        if (mode === 'attack') {
          if (ctx.restart) {
            on = ['shoot', 'pass', 'through', 'cross', 'long'].indexOf(a) >= 0 && ctx.restart !== 'wait';
            if (a === 'cross' && ctx.restart === 'throwin') label = 'LATERAL';
          } else if (!ctx.hasBall) {
            if (ctx.playerMode) {
              // carreira de jogadora: o time tem a bola, mas não você
              on = a === 'pass' || a === 'shoot' || a === 'through' || a === 'sprint';
              if (a === 'pass') label = 'PEDIR'; if (a === 'shoot') label = 'CHUTE DE 1ª'; if (a === 'through') label = 'PEDIR NA FRENTE';
            } else if (ctx.incoming) {
              // a bola está vindo para a sua jogadora: dá para apertar antes e jogar de primeira
              on = a !== 'dribble';
            } else {
              on = a === 'sprint' || a === 'dribble';
              if (a === 'dribble') { act = 'switch'; label = LABEL.switch; }
            }
          }
        } else if (ctx.playerMode && a === 'switch') on = false;
        if (a === 'sprint') on = !ctx.restart;
        b.dataset.a = act; b.dataset.on = on ? '1' : '0';
        b.classList.toggle('off', !on);
        b.style.setProperty('--bg', COLORS[act] || 'rgba(8,18,13,.6)');
        const lb = b.querySelector('.lb');
        if (lb.textContent !== label) { lb.textContent = label; this.fitLabel(b); }
        b.querySelector('.ic').innerHTML = ICON[act] || '';
        b.setAttribute('aria-label', label);
      }
    },

    down(slot, pid) {
      const b = this.btn[slot];
      if (!b || b.dataset.on !== '1') return;
      if (this.holds[slot]) return;   // o mesmo botão com dois dedos: só vale o primeiro (sem comando duplicado)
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
      const b = this.btn[slot];
      if (!h || (pid != null && h.pid != null && pid !== h.pid)) return;
      if (b) { b.classList.remove('on', 'charging'); b.style.removeProperty('--p'); }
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
        const h = this.holds[slot], t = (now - h.t0) / 1000, b = this.btn[slot];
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
      // resposta: a direção vira quase na hora (filtro curto só para tirar a tremedeira do dedo);
      // a intensidade sobe rápido e, ao soltar, vai a zero no mesmo quadro (a jogadora não "continua andando")
      const st = this.state, r = this.raw;
      if (r.mag > 0) {
        const kd = 1 - Math.exp(-45 * dt);
        let x = st.mag > 0.05 ? st.jx + (r.x - st.jx) * kd : r.x, y = st.mag > 0.05 ? st.jy + (r.y - st.jy) * kd : r.y;
        // virada brusca (mais de ~110°): segue o dedo direto, sem passar pelo meio
        if (st.mag > 0.05 && st.jx * r.x + st.jy * r.y < -0.35) { x = r.x; y = r.y; }
        const l = Math.hypot(x, y) || 1; st.jx = x / l; st.jy = y / l;
        st.mag = st.mag + (r.mag - st.mag) * (1 - Math.exp(-28 * dt));
      } else st.mag = 0;
    },

    key(e, down) {
      if (!this.enabled || this.editing) return;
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

    // ---------------- joystick ----------------
    // base fixa no canto; tocar longe da base a reposiciona (joystick flutuante dentro da área)
    joyRadius() { return (parseFloat(this.base.style.width) || 140) * 0.414; },
    curve(m) {
      const S = SENS[(FC.settings && FC.settings.joySens) || 1] || SENS[1];
      return Math.min(1, Math.pow(m, S.e) * S.g);
    },
    joyStart(e) {
      if (this.editing) return this.editPick('joy', e);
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
      if (this.editing) return this.editMove(e);
      if (e.pointerId !== this.joyId) return;
      const R = this.joyRadius();
      let dx = e.clientX - this.joyOrigin.x, dy = e.clientY - this.joyOrigin.y;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const m = Math.min(1, d / R);
      const mag = m < this.dead ? 0 : this.curve((m - this.dead) / (1 - this.dead));   // zona morta reescalonada + curva
      this.raw.mag = mag;
      if (d > 0) { this.raw.x = dx / d; this.raw.y = -dy / d; }
      this.dirEl.style.opacity = mag > 0 ? 1 : 0;
      this.dirEl.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`;
    },
    joyEnd(e) {
      if (this.editing) return this.editEnd(e);
      if (e.pointerId !== this.joyId) return;
      this.joyId = null; this.raw = { x: 0, y: 0, mag: 0 }; this.state.mag = 0;
      this.knob.style.transform = 'translate(0,0)'; this.dirEl.style.opacity = 0;
      this.base.classList.remove('active');
      this.placeJoy();
    },

    // ---------------- editor de posição e tamanho ----------------
    editLayout(onClose) {
      this.releaseAll();
      this.editing = true; this.editOnClose = onClose;
      this.editLayoutData = this.getLayout();
      this.el.hidden = false; this.el.classList.add('editing');
      this.ctx = {}; this.applyMode('attack', true);
      SLOTS.forEach((s) => { this.btn[s].classList.remove('off', 'gone'); this.btn[s].dataset.on = '1'; });
      this.applyLayout();
      const bar = document.createElement('div');
      bar.className = 'ctl-edit-bar';
      bar.innerHTML = `<b>Arraste o joystick e os botões. Toque num item para mudar o tamanho.</b>
        <span class="ctl-sel" id="ctlSel">Nada selecionado</span>
        <button data-e="minus">− Menor</button><button data-e="plus">+ Maior</button>
        <button data-e="reset">Restaurar padrão</button><button data-e="cancel">Cancelar</button><button data-e="save" class="ok">Salvar</button>`;
      this.el.appendChild(bar);
      this.editBar = bar;
      bar.addEventListener('pointerdown', (e) => e.stopPropagation());
      bar.addEventListener('click', (e) => {
        const a = e.target && e.target.dataset ? e.target.dataset.e : null;
        if (!a) return;
        const L = this.editLayoutData, sel = this.editSel;
        if ((a === 'minus' || a === 'plus') && sel) { const o = L[sel], lim = sel === 'joy' ? [90, 220] : [44, 140]; o.s = Math.max(lim[0], Math.min(lim[1], o.s + (a === 'plus' ? 6 : -6))); this.applyLayout(); this.editMark(); }
        if (a === 'reset') { this.editLayoutData = JSON.parse(JSON.stringify(DEFAULT_LAYOUT)); this.applyLayout(); this.editMark(); }
        if (a === 'cancel' || a === 'save') this.editClose(a === 'save');
      });
      window.addEventListener('pointermove', this._em = (e) => this.editMove(e), true);
      window.addEventListener('pointerup', this._eu = (e) => this.editEnd(e), true);
      window.addEventListener('pointercancel', this._eu, true);
    },
    editPick(id, e) {
      e.preventDefault();
      this.editSel = id;
      const L = this.editLayoutData, o = L[id];
      this.editDrag = { id, pid: e.pointerId, x0: e.clientX, y0: e.clientY, ox: o.x, oy: o.y };
      this.editMark();
    },
    editMove(e) {
      const d = this.editDrag;
      if (!this.editing || !d || e.pointerId !== d.pid) return;
      const cs = this.cs(), o = this.editLayoutData[d.id];
      const dx = (e.clientX - d.x0) / cs, dy = (e.clientY - d.y0) / cs;
      // botões: medidos a partir da direita/baixo; joystick: da esquerda/baixo
      o.x = d.id === 'joy' ? d.ox + dx : d.ox - dx; o.y = d.oy - dy;
      const W = window.innerWidth / cs, H = window.innerHeight / cs;
      o.x = Math.max(o.s / 2, Math.min(W - o.s / 2 - 20, o.x)); o.y = Math.max(o.s / 2, Math.min(H - o.s / 2 - 20, o.y));
      this.applyLayout(); this.editMark();
    },
    editEnd(e) { if (this.editDrag && (!e || e.pointerId === this.editDrag.pid)) this.editDrag = null; },
    editMark() {
      SLOTS.forEach((s) => this.btn[s].classList.toggle('sel', this.editSel === s));
      this.base.classList.toggle('sel', this.editSel === 'joy');
      const el = this.editBar && this.editBar.querySelector('#ctlSel');
      if (el) {
        const L = this.editLayoutData, s = this.editSel;
        el.textContent = !s ? 'Nada selecionado' : (s === 'joy' ? 'Joystick' : (this.btn[s].querySelector('.lb').textContent || s)) + ' · tamanho ' + Math.round(L[s].s);
      }
      // aviso de sobreposição
      const over = this.overlaps(this.editLayoutData);
      this.el.classList.toggle('overlap', over.length > 0);
      SLOTS.forEach((s) => this.btn[s].classList.toggle('bad', over.indexOf(s) >= 0));
    },
    overlaps(L) {
      const bad = [];
      for (let i = 0; i < SLOTS.length; i++) for (let j = i + 1; j < SLOTS.length; j++) {
        const a = L[SLOTS[i]], c = L[SLOTS[j]];
        if (Math.hypot(a.x - c.x, a.y - c.y) < (a.s + c.s) / 2 + 2) bad.push(SLOTS[i], SLOTS[j]);
      }
      return bad;
    },
    editClose(save) {
      if (save) {
        const L = this.editLayoutData, out = {};
        for (const k in L) { const d = DEFAULT_LAYOUT[k], o = L[k]; if (o.x !== d.x || o.y !== d.y || o.s !== d.s) out[k] = { x: Math.round(o.x), y: Math.round(o.y), s: Math.round(o.s) }; }
        FC.settings.ctlLayout = out;
        if (FC.Storage) FC.Storage.saveSettings(FC.settings);
      }
      window.removeEventListener('pointermove', this._em, true); window.removeEventListener('pointerup', this._eu, true); window.removeEventListener('pointercancel', this._eu, true);
      if (this.editBar) this.editBar.remove();
      this.editBar = null; this.editing = false; this.editLayoutData = null; this.editSel = null; this.editDrag = null;
      this.el.classList.remove('editing', 'overlap');
      SLOTS.forEach((s) => this.btn[s].classList.remove('sel', 'bad'));
      this.base.classList.remove('sel');
      this.ctxKey = null; this.applyMode(this.mode, true);
      this.el.hidden = !this.enabled;
      this.applyLayout();
      const cb = this.editOnClose; this.editOnClose = null;
      if (cb) cb(save);
    }
  };
  C.DEFAULT_LAYOUT = DEFAULT_LAYOUT;
  FC.Controls = C;
})(window.FC = window.FC || {});
