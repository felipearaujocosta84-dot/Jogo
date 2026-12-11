// Mundo vivo: ciclo dia/noite com iluminacao, clima, folhas caindo, vagalumes, borboletas, passaros, animais e nuvens.
RPG.Ambient = class Ambient {
  constructor(scene) {
    this.s = scene; const U = RPG.util;
    this.rt = null; this.rtW = 0; this.rtH = 0; this.lights = [];
    this.rain = []; this.leaves = []; this.flies = []; this.butterflies = []; this.birds = []; this.clouds = []; this.critters = []; this.motes = [];
    this.birdT = 3000; this.ambT = 0; this.weatherCheck = 0;
    // nuvens (sombras no chao)
    for (let i = 0; i < 6; i++) this.clouds.push(scene.add.image(U.rand(0, 150 * 48), U.rand(0, 120 * 48), 'glow').setTint(0x000000).setAlpha(0.1).setScale(U.rand(10, 16), U.rand(6, 9)).setDepth(90000));
    for (let i = 0; i < (RPG.LOW ? 12 : 26); i++) this.leaves.push(scene.add.image(0, 0, U.pick(['leaf_g', 'leaf_o', 'leaf_y', 'leaf_g', 'petal'])).setDepth(95000).setVisible(false));
    for (let i = 0; i < (RPG.LOW ? 16 : 34); i++) { const f = scene.add.image(0, 0, 'glow').setTint(0xd8ff7a).setScale(0.18).setBlendMode(Phaser.BlendModes.ADD).setDepth(96000).setVisible(false); f.ph = Math.random() * 6; this.flies.push(f); }
    for (let i = 0; i < (RPG.LOW ? 8 : 18); i++) { const m = scene.add.image(0, 0, 'glow').setTint(0xfff6c0).setScale(0.12).setBlendMode(Phaser.BlendModes.ADD).setDepth(96000).setVisible(false); m.ph = Math.random() * 6; this.motes.push(m); }
    for (let i = 0; i < 9; i++) { const b = scene.add.sprite(0, 0, 'butterfly_0').setDepth(94000).setVisible(false); b.ph = Math.random() * 6; b.setTint(U.pick([0xffffff, 0xaad4ff, 0xffe08a, 0xffb3d9])); this.butterflies.push(b); }
    for (let i = 0; i < (RPG.LOW ? 60 : 130); i++) this.rain.push(scene.add.image(0, 0, 'rain').setDepth(97000).setVisible(false).setRotation(0.18));
    this.splashes = []; for (let i = 0; i < (RPG.LOW ? 8 : 20); i++) this.splashes.push(scene.add.image(0, 0, 'splash').setDepth(-5000).setVisible(false));
    this.tintRect = scene.add.rectangle(0, 0, 10, 10, 0xff8040, 0).setOrigin(0).setDepth(98000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.glows = scene.add.layer().setDepth(98600);
    this.glowPool = [];
  }
  hour() { return (RPG.state.time / 60) % 24; }
  // 0 = dia pleno, 1 = noite profunda
  darkness() {
    const h = this.hour();
    if (h >= 7 && h < 17.5) return 0;
    if (h >= 17.5 && h < 20.5) return (h - 17.5) / 3 * 0.85;
    if (h >= 20.5 || h < 4.5) return 0.85;
    return 0.85 * (1 - (h - 4.5) / 2.5);
  }
  isNight() { const h = this.hour(); return h >= 19.5 || h < 5.5; }
  addLight(x, y, r, color = 0xffd890, flicker = 0) { this.lights.push({ x, y, r, color, flicker }); }
  ensureRT(w, h) {
    w = Math.ceil(w); h = Math.ceil(h);
    if (this.rt && this.rtW >= w && this.rtH >= h) return;
    if (this.rt) this.rt.destroy();
    this.rtW = w + 64; this.rtH = h + 64;
    this.rt = this.s.add.renderTexture(0, 0, this.rtW, this.rtH).setOrigin(0).setDepth(98500);
  }
  update(dt, time) {
    const s = this.s, cam = s.cameras.main, v = cam.worldView, U = RPG.util, sec = dt / 1000;
    const area = s.area, inCave = area === 'cave', interior = area !== 'world';
    const zone = s.zone;
    let dark = interior ? (inCave ? 0.92 : 0.15) : this.darkness();
    const raining = RPG.state.weather === 'rain' && !interior;
    if (raining) dark = Math.max(dark, 0.3);
    else if (RPG.state.weather === 'cloudy' && !interior) dark = Math.max(dark, 0.12);
    this.dark = dark;
    // tom do entardecer/amanhecer
    const h = this.hour();
    let tint = 0xffffff, tA = 0;
    if (!interior && h >= 16.5 && h < 20) { tint = 0xff9a5a; tA = Math.sin((h - 16.5) / 3.5 * Math.PI) * 0.5; }
    else if (!interior && h >= 5 && h < 7.5) { tint = 0xffb0d0; tA = Math.sin((h - 5) / 2.5 * Math.PI) * 0.4; }
    this.tintRect.setPosition(v.x - 32, v.y - 32).setSize(v.width + 64, v.height + 64);
    const tr = (tint >> 16) & 255, tg = (tint >> 8) & 255, tb = tint & 255, mixc = (a) => Math.round(255 + (a - 255) * tA);
    this.tintRect.fillColor = (mixc(tr) << 16) | (mixc(tg) << 8) | mixc(tb); this.tintRect.fillAlpha = tA > 0.01 ? 1 : 0;
    // iluminacao (escuridao com luzes recortadas)
    this.glowPool.forEach((g) => g.setVisible(false));
    if (dark > 0.02) {
      this.ensureRT(v.width, v.height);
      const rt = this.rt; rt.setVisible(true).setPosition(v.x - 32, v.y - 32);
      rt.clear(); rt.fill(inCave ? 0x05030a : 0x0b1030, dark);
      let gi = 0;
      // escala do pincel: desenha 'light' redimensionado via stamp
      const stamp = this._stamp || (this._stamp = this.s.make.image({ key: 'light', add: false }));
      const eraseScaled = (x, y, r, color, inten) => {
        const lx = x - (v.x - 32), ly = y - (v.y - 32);
        if (lx < -r || ly < -r || lx > this.rtW + r || ly > this.rtH + r) return;
        stamp.setScale((r * 2) / 256).setAlpha(Math.min(1, inten));
        rt.erase(stamp, lx, ly);
        if (dark > 0.25 && color) {
          let g = this.glowPool[gi]; if (!g) { g = this.s.add.image(0, 0, 'light').setBlendMode(Phaser.BlendModes.ADD); this.glows.add(g); this.glowPool.push(g); }
          gi++; g.setVisible(true).setPosition(x, y).setScale((r * 1.6) / 256).setTint(color).setAlpha(0.32 * dark);
        }
      };
      const p = s.player;
      eraseScaled(p.x, p.y - 30, inCave ? 230 : 150, null, inCave ? 1 : 0.7);
      for (const L of this.lights) {
        if (L.x < v.x - 300 || L.x > v.right + 300 || L.y < v.y - 300 || L.y > v.bottom + 300) continue;
        const fl = L.flicker ? 1 + Math.sin(time * 0.02 + L.x) * 0.06 * L.flicker + (Math.random() - 0.5) * 0.04 * L.flicker : 1;
        eraseScaled(L.x, L.y, L.r * fl, L.color, 1);
      }
      for (const f of this.flies) if (f.visible) eraseScaled(f.x, f.y, 26, null, 0.8);
    } else if (this.rt) this.rt.setVisible(false);
    // nuvens
    for (const cl of this.clouds) { cl.x += 14 * sec; cl.y += 5 * sec; if (cl.x > 152 * 48) cl.x = -400; if (cl.y > 122 * 48) cl.y = -300; cl.setVisible(!interior && RPG.state.weather !== 'rain'); }
    // chuva
    if (raining) {
      for (const r of this.rain) {
        if (!r.visible || r.y > v.bottom + 20) { r.setVisible(true); r.x = U.rand(v.x - 100, v.right + 40); r.y = U.rand(v.y - 300, v.y); r.vy = U.rand(700, 950); }
        r.x -= r.vy * 0.18 * sec; r.y += r.vy * sec;
        if (r.y > v.bottom - U.rand(0, v.height) && Math.random() < 0.02) { const sp = this.splashes.find((q) => !q.visible); if (sp) { sp.setVisible(true).setPosition(r.x, r.y).setScale(0.5).setAlpha(1); s.tweens.add({ targets: sp, scale: 1.3, alpha: 0, duration: 300, onComplete: () => sp.setVisible(false) }); } r.y = v.bottom + 100; }
      }
    } else for (const r of this.rain) if (r.visible) r.setVisible(false);
    const forest = !interior && (zone === 'floresta' || zone === 'ruinas');
    const night = this.isNight();
    // folhas caindo (floresta) / petalas
    for (const l of this.leaves) {
      if (!forest && !l.visible) continue;
      if (!l.visible || l.y > v.bottom + 20) { if (!forest) { l.setVisible(false); continue; } l.setVisible(true); l.x = U.rand(v.x, v.right + 100); l.y = U.rand(v.y - 200, v.y); l.ph = Math.random() * 6; l.vy = U.rand(30, 60); }
      l.ph += sec * 2; l.y += l.vy * sec; l.x += (Math.sin(l.ph) * 40 - 25) * sec; l.rotation = Math.sin(l.ph) * 1.2;
    }
    // vagalumes a noite / poeira de luz de dia na floresta
    for (const f of this.flies) {
      const want = night && !interior && zone !== 'aurelia';
      if (!want) { f.setVisible(false); continue; }
      if (!f.visible || Math.abs(f.x - s.player.x) > v.width || Math.abs(f.y - s.player.y) > v.height) { f.setVisible(true); f.x = U.rand(v.x, v.right); f.y = U.rand(v.y, v.bottom); f.hx = f.x; f.hy = f.y; }
      f.ph += sec; f.x = f.hx + Math.sin(f.ph * 0.7) * 40; f.y = f.hy + Math.cos(f.ph * 0.9) * 26; f.setAlpha(0.5 + Math.sin(f.ph * 3) * 0.5);
    }
    for (const m of this.motes) {
      const want = forest && !night && RPG.state.weather === 'clear';
      if (!want) { m.setVisible(false); continue; }
      if (!m.visible) { m.setVisible(true); m.x = U.rand(v.x, v.right); m.y = U.rand(v.y, v.bottom); m.hx = m.x; m.hy = m.y; }
      m.ph += sec * 0.6; m.x = m.hx + Math.sin(m.ph) * 30; m.y = m.hy - (m.ph * 10) % 80; m.setAlpha(Math.max(0, Math.sin(m.ph * 2)) * 0.7);
      if (m.ph > 20) { m.setVisible(false); m.ph = 0; }
    }
    // borboletas de dia
    for (const b of this.butterflies) {
      const want = !night && !interior && !raining && zone !== 'aurelia';
      if (!want) { b.setVisible(false); continue; }
      if (!b.visible || Math.hypot(b.x - s.player.x, b.y - s.player.y) > 700) { b.setVisible(true); b.x = s.player.x + U.rand(-500, 500); b.y = s.player.y + U.rand(-350, 350); b.hx = b.x; b.hy = b.y; }
      b.ph += sec; b.x = b.hx + Math.sin(b.ph * 0.8) * 60 + Math.sin(b.ph * 2.3) * 10; b.y = b.hy + Math.cos(b.ph * 0.6) * 40 - Math.abs(Math.sin(b.ph * 4)) * 8;
      b.setTexture(Math.floor(b.ph * 10) % 2 ? 'butterfly_0' : 'butterfly_1'); b.setDepth(b.y + 40);
      if (Math.hypot(b.x - s.player.x, b.y - s.player.y) < 50) { b.hx += (b.x - s.player.x) * 0.05; b.hy += (b.y - s.player.y) * 0.05; }
    }
    // passaros
    this.birdT -= dt;
    if (this.birdT <= 0 && !interior && !night) {
      this.birdT = U.rand(7000, 16000);
      const n = U.randInt(3, 6), fromLeft = Math.random() < 0.5, y0 = U.rand(v.y, v.bottom);
      for (let i = 0; i < n; i++) {
        const b = s.add.sprite(fromLeft ? v.x - 60 - i * 30 : v.right + 60 + i * 30, y0 + U.rand(-40, 40), 'bird_0').setDepth(99000).setScale(1.2);
        const sh = s.add.image(b.x, b.y + 120, 'shadow').setScale(0.25).setAlpha(0.4).setDepth(-4000);
        b.vx = (fromLeft ? 1 : -1) * U.rand(180, 230); b.ph = Math.random() * 6; b.sh = sh; b.setFlipX(!fromLeft);
        this.birds.push(b);
      }
      if (RPG.Audio.ready) RPG.Audio.ambient('birds');
    }
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i]; b.ph += sec * 10; b.x += b.vx * sec; b.y += Math.sin(b.ph * 0.3) * 0.5; b.setTexture(Math.floor(b.ph) % 2 ? 'bird_0' : 'bird_1');
      b.sh.x = b.x + 30; b.sh.y = b.y + 120;
      if (b.x < v.x - 400 || b.x > v.right + 400) { b.sh.destroy(); b.destroy(); this.birds.splice(i, 1); }
    }
    // sons ambientes
    this.ambT -= dt;
    if (this.ambT <= 0 && RPG.Audio.ready) { this.ambT = U.rand(2500, 6000); if (!interior) { if (night) RPG.Audio.ambient('crickets'); else if (forest && Math.random() < 0.6) RPG.Audio.ambient('birds'); } }
    this.updateCritters(dt, time);
  }
  // ---------- animais (cervos, coelhos, ovelhas) ----------
  initCritters() {
    const add = (type, x, y, home) => { const c = this.s.add.sprite(x, y, type + '_0').setOrigin(0.5, 0.92).setScale(type === 'deer' ? 0.8 : 0.9); c.type = type; c.homeX = x; c.homeY = y; c.home = home; c.t = 0; c.dir = 0; c.wait = 0; this.critters.push(c); };
    for (let i = 0; i < 7; i++) add('sheepcritter', (80 + Math.random() * 10) * 48, (107 + Math.random() * 5) * 48, 3);
    const spots = [[40, 70], [55, 85], [20, 55], [60, 40], [35, 30], [12, 100], [70, 105], [50, 52], [25, 78]];
    spots.forEach(([x, y], i) => { const p = RPG.Path.nearestFree(x, y); if (p) add(i % 3 === 0 ? 'deer' : 'rabbit', p[0] * 48 + 24, p[1] * 48 + 24, 5); });
  }
  updateCritters(dt) {
    const s = this.s, p = s.player, sec = dt / 1000, v = s.cameras.main.worldView;
    for (const c of this.critters) {
      const vis = s.area === 'world' && c.x > v.x - 100 && c.x < v.right + 100 && c.y > v.y - 100 && c.y < v.bottom + 100;
      c.setVisible(vis); if (!vis) continue;
      const d = Math.hypot(p.x - c.x, p.y - c.y);
      let sp = 0;
      if (d < (c.type === 'sheepcritter' ? 60 : 160) && c.type !== 'sheepcritter') { c.dir = Math.atan2(c.y - p.y, c.x - p.x); sp = c.type === 'rabbit' ? 200 : 170; c.wait = 0; }
      else {
        c.wait -= dt;
        if (c.wait <= 0) { c.wait = RPG.util.rand(1500, 4000); c.moveOn = Math.random() < 0.5; c.dir = Math.random() * 6.28; if (Math.hypot(c.x - c.homeX, c.y - c.homeY) > c.home * 48) c.dir = Math.atan2(c.homeY - c.y, c.homeX - c.x); }
        sp = c.moveOn ? (c.type === 'rabbit' ? 60 : 30) : 0;
      }
      if (sp) {
        const nx = c.x + Math.cos(c.dir) * sp * sec, ny = c.y + Math.sin(c.dir) * sp * sec;
        const tx = Math.floor(nx / 48), ty = Math.floor(ny / 48);
        if (!RPG.world.block[ty * RPG.world.MW + tx]) { c.x = nx; c.y = ny; } else c.dir += 2;
        c.t += dt; c.setTexture(c.type + '_' + (Math.floor(c.t / (c.type === 'rabbit' ? 120 : 200)) % 2)); c.setFlipX(Math.cos(c.dir) > 0);
        if (c.type === 'rabbit') c.y -= Math.abs(Math.sin(c.t * 0.02)) * 0.8;
      }
      c.setDepth(c.y);
    }
  }
};
