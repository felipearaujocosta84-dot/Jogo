/* Entrada: teclado (2 jogadores), gamepad e controles virtuais de toque (Android).
   Todas as fontes viram o mesmo formato: { x, y, held:{...}, pressed:{...} }. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const BTN = ['a', 'b', 'k', 'g', 'd', 'f', 'c', 's', 'u', 't'];
  KA.BTN_NAMES = { a: 'SOCO', b: 'FORTE', k: 'KI', g: 'DEF', d: 'AVANÇO', f: 'VOAR', c: 'CARGA', s: 'ESPECIAL', u: 'SUPREMO', t: 'TRANSF.' };

  const KEYMAP = [
    { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
      a: ['KeyJ'], b: ['KeyK'], k: ['KeyL'], g: ['KeyH'], d: ['ShiftLeft'], f: ['Space'], c: ['KeyE'], s: ['KeyU'], u: ['KeyO'], t: ['KeyI'] },
    { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
      a: ['Numpad1', 'Comma'], b: ['Numpad2', 'Period'], k: ['Numpad3', 'Slash'], g: ['Numpad0', 'KeyM'], d: ['NumpadDecimal', 'ShiftRight'], f: ['NumpadEnter', 'Enter'],
      c: ['NumpadAdd', 'KeyN'], s: ['Numpad4', 'Semicolon'], u: ['Numpad5', 'Quote'], t: ['Numpad6', 'KeyB'] }
  ];
  const GPMAP = { a: [0], b: [1], k: [2], s: [3], g: [4], d: [5], c: [6], f: [7], t: [8], u: [11, 10] };

  const keys = {}, keysHit = {};
  const In = {
    touchActive: false, showTouch: 'auto', taps: [], pauseReq: false, lastSource: 'kb',
    slots: [mk(), mk()]
  };
  function mk() { return { x: 0, y: 0, held: {}, pressed: {}, prev: {} }; }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) keysHit[e.code] = true;
    keys[e.code] = true; In.lastSource = 'kb';
    if (e.code === 'Escape' || e.code === 'KeyP') In.pauseReq = true;
    KA.Audio && KA.Audio.init();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // ---------------- toque ----------------
  const TB = [ // botões virtuais (coordenadas lógicas 480x270)
    { id: 'a', x: 446, y: 232, r: 19, c: '#ff7a3a' },
    { id: 'b', x: 404, y: 250, r: 16, c: '#ff3a5a' },
    { id: 'k', x: 410, y: 210, r: 15, c: '#3ac8ff' },
    { id: 'g', x: 452, y: 188, r: 15, c: '#8aa0b8' },
    { id: 'd', x: 366, y: 236, r: 14, c: '#ffd23a' },
    { id: 'f', x: 364, y: 198, r: 13, c: '#a0ff6a' },
    { id: 'c', x: 456, y: 148, r: 12, c: '#ffe08a' },
    { id: 's', x: 420, y: 168, r: 12, c: '#c070ff' },
    { id: 'u', x: 384, y: 160, r: 12, c: '#ff4040' },
    { id: 't', x: 336, y: 170, r: 12, c: '#ffffff' }
  ];
  for (const b of TB) b.x = KA.W - (480 - b.x); // ancorados na borda direita
  In.TB = TB;
  const touch = { held: {}, stick: null, x: 0, y: 0 };
  const pointers = new Map();
  let canvas = null;

  function toLogical(cx, cy) {
    const r = canvas.getBoundingClientRect();
    return [(cx - r.left) / r.width * KA.W, (cy - r.top) / r.height * KA.H];
  }
  function btnAt(x, y) {
    let best = null, bd = 1e9;
    for (const b of TB) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < b.r * 1.35 && d < bd) { bd = d; best = b; }
    }
    return best;
  }
  const touchHit = {};
  function recompute() {
    touch.held = {};
    for (const p of pointers.values()) if (p.btn) { touch.held[p.btn] = true; touchHit[p.btn] = true; }
  }
  In.attach = function (cv) {
    canvas = cv;
    cv.addEventListener('pointerdown', (e) => {
      KA.Audio && KA.Audio.init();
      e.preventDefault();
      const [x, y] = toLogical(e.clientX, e.clientY);
      if (e.pointerType === 'touch') { In.touchActive = true; In.lastSource = 'touch'; }
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
      const p = { id: e.pointerId, sx: x, sy: y, x, y, btn: null, stick: false, tap: true };
      if (In.inBattle && In.touchVisible()) {
        if (Math.hypot(x - KA.W / 2, y - 40) < 14) { In.pauseReq = true; p.tap = false; }
        else if (x < 230 && y > 60) { p.stick = true; p.tap = false; touch.stick = { ox: x, oy: y, x, y, id: e.pointerId }; }
        else { const b = btnAt(x, y); if (b) { p.btn = b.id; p.tap = false; } }
      }
      pointers.set(e.pointerId, p); recompute();
    }, { passive: false });
    cv.addEventListener('pointermove', (e) => {
      const p = pointers.get(e.pointerId); if (!p) return;
      e.preventDefault();
      const [x, y] = toLogical(e.clientX, e.clientY);
      p.x = x; p.y = y;
      if (p.stick && touch.stick) {
        const s = touch.stick, dx = x - s.ox, dy = y - s.oy, d = Math.hypot(dx, dy), R = 30;
        if (d > R) { s.ox = x - dx / d * R; s.oy = y - dy / d * R; } // base acompanha o dedo
        s.x = x; s.y = y;
      } else if (p.btn) {
        const b = btnAt(x, y); if (b) p.btn = b.id;
      }
      if (Math.hypot(x - p.sx, y - p.sy) > 10) p.tap = false;
      recompute();
    }, { passive: false });
    const end = (e) => {
      const p = pointers.get(e.pointerId); if (!p) return;
      if (p.tap) In.taps.push({ x: p.x, y: p.y });
      if (p.stick) touch.stick = null;
      pointers.delete(e.pointerId); recompute();
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  In.touchVisible = function () {
    return In.showTouch === 'always' || (In.showTouch === 'auto' && In.touchActive);
  };

  // ---------------- leitura por quadro ----------------
  function gp(i) {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    let n = 0;
    for (const g of list) { if (g && g.connected) { if (n === i) return g; n++; } }
    return null;
  }
  const kd = (arr) => arr.some((c) => keys[c] || keysHit[c]);

  In.update = function (cpuSlots) {
    for (let s = 0; s < 2; s++) {
      const S = In.slots[s];
      S.prev = S.held; const held = {};
      let x = 0, y = 0;
      const km = KEYMAP[s];
      if (kd(km.left)) x -= 1; if (kd(km.right)) x += 1; if (kd(km.up)) y -= 1; if (kd(km.down)) y += 1;
      for (const b of BTN) if (kd(km[b])) held[b] = true;
      const g = gp(s);
      if (g) {
        const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
        if (Math.abs(ax) > 0.3) x = ax; if (Math.abs(ay) > 0.3) y = ay;
        const bt = (i) => g.buttons[i] && g.buttons[i].pressed;
        if (bt(14)) x = -1; if (bt(15)) x = 1; if (bt(12)) y = -1; if (bt(13)) y = 1;
        for (const b in GPMAP) if (GPMAP[b].some(bt)) held[b] = true;
        if (bt(9) && !In._gpStart) In.pauseReq = true;
        In._gpStart = bt(9);
        if (g.buttons.some((b) => b.pressed)) In.lastSource = 'pad';
      }
      if (s === 0) {
        if (touch.stick) {
          const st = touch.stick; let dx = (st.x - st.ox) / 26, dy = (st.y - st.oy) / 26;
          if (Math.abs(dx) < 0.25) dx = 0; if (Math.abs(dy) < 0.25) dy = 0;
          x = KA.clamp(dx, -1, 1); y = KA.clamp(dy, -1, 1);
        }
        for (const b in touch.held) held[b] = true;
        for (const b in touchHit) { held[b] = true; delete touchHit[b]; }
      }
      S.x = KA.clamp(x, -1, 1); S.y = KA.clamp(y, -1, 1); S.held = held;
      S.pressed = {};
      for (const b of BTN) if (held[b] && !S.prev[b]) S.pressed[b] = true;
    }
    // navegação de menu (teclado, gamepad e WASD/setas)
    const m = {};
    const K = (c) => keys[c] || keysHit[c];
    const edge = (name, down) => { if (down && !In['_m' + name]) m[name] = true; In['_m' + name] = down; };
    const g0 = gp(0);
    const gb = (i) => g0 && g0.buttons[i] && g0.buttons[i].pressed;
    const ga = (i, sgn) => g0 && (g0.axes[i] || 0) * sgn > 0.5;
    edge('up', K('ArrowUp') || K('KeyW') || gb(12) || ga(1, -1));
    edge('down', K('ArrowDown') || K('KeyS') || gb(13) || ga(1, 1));
    edge('left', K('ArrowLeft') || K('KeyA') || gb(14) || ga(0, -1));
    edge('right', K('ArrowRight') || K('KeyD') || gb(15) || ga(0, 1));
    edge('ok', K('Enter') || K('KeyJ') || K('Space') || K('NumpadEnter') || gb(0) || gb(9));
    edge('back', K('Escape') || K('Backspace') || K('KeyK') || gb(1));
    In.menu = m;
    for (const k in keysHit) delete keysHit[k];
  };
  In.consumeTaps = function () { const t = In.taps; In.taps = []; return t; };
  In.clearPause = function () { In.pauseReq = false; };

  In.drawTouch = function (ctx) {
    if (!In.touchVisible()) return;
    ctx.save();
    // joystick
    const st = touch.stick;
    const bx = st ? st.ox : 70, by = st ? st.oy : 205;
    ctx.globalAlpha = st ? 0.45 : 0.22;
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(bx, by, 32, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, 32, 0, 6.29); ctx.stroke();
    ctx.globalAlpha = st ? 0.8 : 0.4;
    ctx.fillStyle = '#e8eef8';
    ctx.beginPath(); ctx.arc(st ? st.x : bx, st ? st.y : by, 13, 0, 6.29); ctx.fill();
    // botões
    ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const b of TB) {
      const on = touch.held[b.id];
      ctx.globalAlpha = on ? 0.85 : 0.42;
      ctx.fillStyle = on ? b.c : 'rgba(10,12,24,0.8)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.fill();
      ctx.strokeStyle = b.c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.stroke();
      ctx.globalAlpha = on ? 1 : 0.9; ctx.fillStyle = on ? '#000' : '#fff';
      ctx.fillText(KA.BTN_NAMES[b.id], b.x, b.y + 0.5);
    }
    // pausa
    ctx.globalAlpha = 0.6; ctx.fillStyle = '#000'; const pc = KA.W / 2;
    ctx.beginPath(); ctx.arc(pc, 40, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(pc - 4, 36, 2.5, 8); ctx.fillRect(pc + 1.5, 36, 2.5, 8);
    ctx.restore();
  };

  KA.Input = In;
})();
