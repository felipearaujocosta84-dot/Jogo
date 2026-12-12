// Base: sprite animado + sombra + movimento com colisao em grade.
RPG.Actor = class Actor {
  constructor(scene, x, y, opts) {
    this.scene = scene; this.x = x; this.y = y; this.z = 0;
    this.kind = opts.kind; // 'char' (personagem principal) | 'villager' | 'critter'
    this.texKey = opts.tex; this.facing = 'down'; this.radius = opts.radius || 11;
    this.scaleBase = opts.scale || 0.5;
    this.shadow = scene.add.image(x, y, 'shadow').setScale(this.scaleBase * 1.2, this.scaleBase * 1.3).setAlpha(0.9);
    this.charId = this.kind === 'char' ? String(opts.tex).replace(/^char_/, '') : null;
    this.sheetId = this.kind === 'sheet' ? String(opts.tex).replace(/^npcs_/, '') : null;
    this.spr = scene.add.sprite(x, y, opts.tex, opts.frame !== undefined ? opts.frame : (this.kind === 'char' ? RPG.animFrames('idle', 'down', this.charId)[0] : this.kind === 'sheet' ? '0_0' : this.kind === 'villager' ? 0 : undefined));
    if (this.kind === 'char') { const L = RPG.SPRITE_LAYOUT; this.spr.setOrigin(0.5, (L.cellH - 3) / L.cellH); }
    else if (this.kind === 'sheet') this.spr.setOrigin(0.5, RPG.NPC_SHEET.feet / RPG.NPC_SHEET.fh);
    else this.spr.setOrigin(0.5, 0.95);
    this.spr.setScale(this.scaleBase);
    this.anim = null; this.animT = 0; this.animI = 0; this.animDone = false;
    this.bob = 0; this.moving = false; this.tint = null; this.flashT = 0; this.lean = 0;
    this.visibleArea = true;
  }
  playAnim(name, force) {
    if (this.kind !== 'char') { if (this.anim !== name || force) this.animT = 0; this.anim = name; return; }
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
    } else if (this.kind === 'sheet') {
      // NPC com folha de 9 linhas: a linha/colunas certas para a acao e a direcao
      const A = RPG.npcAnim(this.sheetId, this.anim || 'idle', this.facing);
      this.animT += dt * speedMul;
      const k = Math.floor(this.animT / (1000 / A.fps)) % A.frames.length;
      this.spr.setFrame(A.row + '_' + A.frames[k]);
      if (this.spr.flipX !== A.flip) this.spr.setFlipX(A.flip);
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
    if (this.kind === 'sheet') return; // a folha ja tem as direcoes (espelhamento decidido em RPG.npcAnim)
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
    const bobY = this.kind === 'char' || this.kind === 'sheet' ? 0 : this.moving ? Math.abs(Math.sin(time * 0.012 * (this.running ? 1.5 : 1))) * 3 : Math.sin(time * 0.003) * 0.6;
    this.spr.x = this.x; this.spr.y = this.y - this.z - bobY;
    this.spr.rotation = this.lean;
    // sombra suave que acompanha o sol (mais longa de manha e a tarde, fraca com chuva)
    const sun = RPG.sun || { dx: 0, sx: 1, a: 0.9 };
    this.shadow.x = this.x + sun.dx * (1 - this.z / 120); this.shadow.y = this.y + 1;
    this.shadow.setScale(this.scaleBase * 1.2 * sun.sx * (1 - this.z / 120), this.scaleBase * 1.3 * (1 - this.z / 120)).setAlpha(sun.a);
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
// Folhas dos NPCs: quadros nomeados "linha_coluna", filtro nitido (pixel art)
RPG.registerNpcSheets = function (scene) {
  const S = RPG.NPC_SHEET;
  for (const id in (RPG.NPC_SHEET_DATA || {})) {
    const tex = scene.textures.get('npcs_' + id);
    for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) tex.add(r + '_' + c, 0, c * S.fw, r * S.fh, S.fw, S.fh);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    RPG.NPC_PORTRAIT[id] = RPG.npcPortraitFromSheet(tex.getSourceImage());
  }
};
// retrato do dialogo: o rosto recortado do quadro parado (0_0) da propria folha, ampliado sem borrar
RPG.NPC_PORTRAIT = {};
RPG.npcPortraitFromSheet = function (img) {
  const S = RPG.NPC_SHEET, c = document.createElement('canvas'); c.width = S.fw; c.height = S.fh;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, S.fw, S.fh, 0, 0, S.fw, S.fh);
  const d = g.getImageData(0, 0, S.fw, S.fh).data, op = (x, y) => d[(y * S.fw + x) * 4 + 3] > 40;
  let top = 0; while (top < S.fh - 1 && ![...Array(S.fw).keys()].some((x) => op(x, top))) top++;
  // centro horizontal da cabeca (parte de cima da figura)
  let sx = 0, n = 0;
  for (let y = top; y < Math.min(S.fh, top + 36); y++) for (let x = 0; x < S.fw; x++) if (op(x, y)) { sx += x; n++; }
  const cx = n ? sx / n : S.fw / 2, side = 58;
  const x0 = Math.max(0, Math.min(S.fw - side, Math.round(cx - side / 2))), y0 = Math.max(0, top - 4);
  const o = document.createElement('canvas'); o.width = o.height = 116;
  const og = o.getContext('2d'); og.imageSmoothingEnabled = false;
  og.drawImage(img, x0, y0, side, side, 0, 0, 116, 116);
  return o.toDataURL();
};
// linha, colunas, velocidade e espelhamento de uma acao de NPC (ver campo sheet em js/data/npcs.js)
RPG.npcAnimCache = {};
RPG.npcAnim = function (id, name, facing) {
  const key = id + '|' + name + '|' + facing;
  const hit = RPG.npcAnimCache[key]; if (hit) return hit;
  const S = (RPG.NPCS[id] && RPG.NPCS[id].sheet) || {};
  const all6 = [0, 1, 2, 3, 4, 5], f4 = [0, 1, 2, 3];
  let A;
  if (name === 'walk') {
    if (facing === 'up') A = { row: 2, frames: all6, fps: 10, flip: false };
    else if (facing === 'left' || facing === 'right') {
      const L = facing === 'left';
      A = ({ LR: { row: L ? 3 : 4, flip: false }, RL: { row: L ? 4 : 3, flip: false }, R3: { row: 3, flip: L }, L3: { row: 3, flip: !L }, R4: { row: 4, flip: L }, F: { row: 1, flip: false } })[S.side || 'LR'];
      A = { row: A.row, flip: A.flip, frames: all6, fps: 10 };
    } else A = { row: 1, frames: all6, fps: 10, flip: false };
  } else if (name === 'work' && S.work) A = { row: 6, frames: S.work, fps: 8, flip: false };
  else if (name === 'talk') A = { row: 5, frames: f4, fps: 6, flip: false };
  else if (name === 'sleep') A = { row: 7, frames: f4, fps: 2, flip: false };
  else if (name === 'interact') A = { row: 8, frames: f4, fps: 6, flip: false };
  else A = { row: 0, frames: f4, fps: 4, flip: false }; // parado (e "trabalhando" quando a folha nao tem esses quadros)
  return (RPG.npcAnimCache[key] = A);
};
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
