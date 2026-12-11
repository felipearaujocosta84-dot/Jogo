// Base: sprite animado + sombra + movimento com colisao em grade.
RPG.Actor = class Actor {
  constructor(scene, x, y, opts) {
    this.scene = scene; this.x = x; this.y = y; this.z = 0;
    this.kind = opts.kind; // 'char' (personagem principal) | 'villager' | 'critter'
    this.texKey = opts.tex; this.facing = 'down'; this.radius = opts.radius || 11;
    this.scaleBase = opts.scale || 0.5;
    this.shadow = scene.add.image(x, y, 'shadow').setScale(this.scaleBase * 1.2, this.scaleBase * 1.3).setAlpha(0.9);
    this.charId = this.kind === 'char' ? String(opts.tex).replace(/^char_/, '') : null;
    this.spr = scene.add.sprite(x, y, opts.tex, opts.frame !== undefined ? opts.frame : (this.kind === 'char' ? RPG.animFrames('idle', 'down', this.charId)[0] : this.kind === 'villager' ? 0 : undefined));
    if (this.kind === 'char') { const L = RPG.SPRITE_LAYOUT; this.spr.setOrigin(0.5, (L.cellH - 3) / L.cellH); }
    else this.spr.setOrigin(0.5, 0.95);
    this.spr.setScale(this.scaleBase);
    this.anim = null; this.animT = 0; this.animI = 0; this.animDone = false;
    this.bob = 0; this.moving = false; this.tint = null; this.flashT = 0; this.lean = 0;
    this.visibleArea = true;
  }
  playAnim(name, force) {
    if (this.kind !== 'char') { this.anim = name; return; }
    // animacao que este personagem nao tem -> equivalente mais proximo
    if (!RPG.animDef(name, this.charId)) name = ({ knock: 'fall', item: 'interact', emote: 'idle', expr: 'idle' })[name] || 'idle';
    if (this.anim === name && !force) return;
    this.anim = name; this.animT = 0; this.animI = 0; this.animDone = false;
    this.applyFrame();
  }
  applyFrame() {
    const fr = RPG.animFrames(this.anim, this.facing, this.charId); if (!fr) return;
    this.spr.setFrame(fr[Math.min(this.animI, fr.length - 1)]);
  }
  updateAnim(dt, speedMul = 1) {
    if (this.kind === 'char') {
      const A = RPG.animDef(this.anim, this.charId); if (!A) return;
      const n = RPG.animFrames(this.anim, this.facing, this.charId).length;
      this.animT += dt * speedMul;
      const fd = 1000 / A.rate;
      while (this.animT >= fd) {
        this.animT -= fd; this.animI++;
        if (this.animI >= n) { if (A.loop) this.animI = 0; else { this.animI = n - 1; this.animDone = true; } }
      }
      this.applyFrame();
    } else if (this.kind === 'villager') {
      // 0..2 frente, 3..5 costas
      const back = this.facing === 'up' ? 3 : 0;
      let f = 0;
      if (this.moving) { this.animT += dt; f = [1, 0, 2, 0][Math.floor(this.animT / 140) % 4]; }
      this.spr.setFrame(back + f);
    }
  }
  setFacing(dir) {
    const changed = this.facing !== dir;
    this.facing = dir;
    if (changed && this.kind === 'char' && this.anim) this.applyFrame();
    if (dir === 'left') this.spr.setFlipX(true); else if (dir === 'right') this.spr.setFlipX(false);
  }
  // movimento com colisao; retorna true se moveu
  move(dx, dy) {
    const w = RPG.world, T = RPG.TILE, r = this.radius;
    const blocked = (px, py) => {
      const tx = Math.floor(px / T), ty = Math.floor(py / T);
      if (tx < 0 || ty < 0 || tx >= w.MW || ty >= w.MH) return true;
      return w.block[ty * w.MW + tx] === 1;
    };
    const hit = (px, py) => blocked(px - r, py - 4) || blocked(px + r, py - 4) || blocked(px - r, py + 4) || blocked(px + r, py + 4);
    let moved = false;
    if (dx && !hit(this.x + dx, this.y)) { this.x += dx; moved = true; }
    if (dy && !hit(this.x, this.y + dy)) { this.y += dy; moved = true; }
    return moved;
  }
  sync(time) {
    // personagens principais ja tem o balanço desenhado nos quadros
    const bobY = this.kind === 'char' ? 0 : this.moving ? Math.abs(Math.sin(time * 0.012 * (this.running ? 1.5 : 1))) * 3 : Math.sin(time * 0.003) * 0.6;
    this.spr.x = this.x; this.spr.y = this.y - this.z - bobY;
    this.spr.rotation = this.lean;
    this.shadow.x = this.x; this.shadow.y = this.y + 1;
    this.shadow.setScale(this.scaleBase * 1.2 * (1 - this.z / 120), this.scaleBase * 1.3 * (1 - this.z / 120));
    const d = this.y;
    this.spr.setDepth(d); this.shadow.setDepth(d - 2000);
    if (this.flashT > 0) { this.flashT -= 16; this.spr.setTintFill(0xffffff); if (this.flashT <= 0) this.spr.clearTint(); }
    else if (this.tint) this.spr.setTint(this.tint);
  }
  flash(ms = 90) { this.flashT = ms; }
  setVisible(v) { this.spr.setVisible(v); this.shadow.setVisible(v); }
  destroy() { this.spr.destroy(); this.shadow.destroy(); if (this.label) this.label.destroy(); if (this.marker) this.marker.destroy(); if (this.hpbar) this.hpbar.destroy(); }
  get tx() { return Math.floor(this.x / RPG.TILE); }
  get ty() { return Math.floor(this.y / RPG.TILE); }
};

// Registra a spritesheet de cada personagem principal com quadros nomeados
RPG.registerCharTextures = function (scene) {
  // atlas recortado: cada quadro guarda o retangulo e o deslocamento dentro da celula fixa
  const L = RPG.SPRITE_LAYOUT;
  for (const id of RPG.CHAR_ORDER) {
    const tex = scene.textures.get('char_' + id), F = L.frames[id];
    for (const name in F) {
      const [x, y, w, h, ox, oy] = F[name];
      const fr = tex.add(name, 0, x, y, w, h);
      fr.setTrim(L.cellW, L.cellH, ox, oy, w, h);
    }
  }
};
