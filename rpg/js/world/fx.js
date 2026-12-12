// Efeitos visuais de combate e projeteis.
RPG.FX = class FX {
  constructor(scene) { this.s = scene; this.projectiles = []; this.trails = []; }
  slash(x, y, angle, scale = 1, tint = 0xffffff, flip) {
    const i = this.s.add.image(x, y, 'slash').setRotation(angle).setScale(scale * 0.75).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 60);
    if (flip) i.setFlipY(true);
    this.s.tweens.add({ targets: i, alpha: 0, scale: scale * 0.95, duration: 220, onComplete: () => i.destroy() });
  }
  ring(x, y, r, tint = 0xffffff) {
    const i = this.s.add.image(x, y, 'ring').setScale(0.2).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 60);
    this.s.tweens.add({ targets: i, scaleX: (r * 2) / 128, scaleY: (r * 2) / 128 * 0.7, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => i.destroy() });
  }
  spark(x, y, tint = 0xffffff, scale = 1) {
    const i = this.s.add.image(x, y, 'spark').setTint(tint).setScale(0.4 * scale).setRotation(Math.random() * 3).setBlendMode(Phaser.BlendModes.ADD).setDepth(99999);
    this.s.tweens.add({ targets: i, scale: 1.1 * scale, alpha: 0, angle: 60, duration: 200, onComplete: () => i.destroy() });
  }
  number(x, y, n, color = '#fff', big) {
    const t = this.s.add.text(x, y, String(n), { fontFamily: 'Trebuchet MS, sans-serif', fontSize: big ? '26px' : '19px', fontStyle: 'bold', color, stroke: '#1d1424', strokeThickness: 5 }).setOrigin(0.5).setDepth(100000);
    this.s.tweens.add({ targets: t, y: y - 36, alpha: { from: 1, to: 0 }, scale: { from: big ? 1.4 : 1.1, to: 0.9 }, duration: 800, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }
  dust(x, y, n = 3) {
    for (let k = 0; k < n; k++) {
      const i = this.s.add.image(x + RPG.util.rand(-10, 10), y - 2, 'dust').setScale(0.4).setAlpha(0.7).setDepth(y - 1);
      this.s.tweens.add({ targets: i, x: i.x + RPG.util.rand(-18, 18), y: y - RPG.util.rand(6, 18), scale: 0.9, alpha: 0, duration: 450, onComplete: () => i.destroy() });
    }
  }
  puff(x, y, tint) { for (let k = 0; k < 8; k++) { const i = this.s.add.image(x, y, 'dust').setTint(tint).setScale(0.6).setDepth(y + 50); this.s.tweens.add({ targets: i, x: x + Math.cos(k) * 40, y: y + Math.sin(k) * 30, alpha: 0, scale: 1.2, duration: 400, onComplete: () => i.destroy() }); } }
  blood(x, y) { for (let k = 0; k < 5; k++) { const i = this.s.add.image(x, y, 'dot').setTint(0xffffff).setScale(0.8).setDepth(y + 50); this.s.tweens.add({ targets: i, x: x + RPG.util.rand(-30, 30), y: y + RPG.util.rand(-30, 10), alpha: 0, duration: 300, onComplete: () => i.destroy() }); } }
  afterimage(a, tint = 0xffffff) {
    const s = a.spr; if (!s) return;
    const i = this.s.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setScale(s.scaleX, s.scaleY).setFlipX(s.flipX).setTintFill(tint).setAlpha(0.45).setDepth(s.depth - 1);
    this.s.tweens.add({ targets: i, alpha: 0, duration: 250, onComplete: () => i.destroy() });
  }
  aura(a, tint) {
    const i = this.s.add.image(a.x, a.y - 30, 'glow').setTint(tint).setScale(3).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD).setDepth(a.y + 40);
    this.s.tweens.add({ targets: i, scale: 5, alpha: 0, duration: 450, onComplete: () => i.destroy() });
  }
  // barreira de luar da Lumi (mesma lua crescente da folha), virada para quem atacou
  moonShield(a, ang) {
    const i = this.s.add.image(a.x + Math.cos(ang) * 22, a.y - 30 + Math.sin(ang) * 10, 'lumi_moon').setScale(0.3).setRotation(ang).setAlpha(0.95).setDepth(a.y + 45);
    this.s.tweens.add({ targets: i, scale: 0.38, alpha: 0, duration: 320, onComplete: () => i.destroy() });
  }
  // grande explosao (especial da Brasa): nucleo branco, bola de fogo, onda de choque, fumaca e brasas
  explosion(x, y, R) {
    const S = this.s, g = S.add.graphics().setDepth(y + 400), o = { p: 0 };
    S.tweens.add({ targets: o, p: 1, duration: 700, ease: 'Cubic.easeOut', onUpdate: () => {
      const p = o.p, a = 1 - p; g.clear();
      g.fillStyle(0x3a2a26, 0.35 * a).fillEllipse(x, y + 6, R * 2.1 * Math.min(1, p * 1.6), R * 1.3 * Math.min(1, p * 1.6));
      g.fillStyle(0xc0281a, 0.75 * a).fillEllipse(x, y - R * 0.25 * p, R * 1.9 * Math.min(1, p * 2), R * 1.5 * Math.min(1, p * 2));
      g.fillStyle(0xff8a20, 0.9 * a).fillEllipse(x, y - R * 0.3 * p, R * 1.4 * Math.min(1, p * 2.4), R * 1.15 * Math.min(1, p * 2.4));
      g.fillStyle(0xffe070, a).fillEllipse(x, y - R * 0.32 * p, R * 0.85 * Math.min(1, p * 3), R * 0.75 * Math.min(1, p * 3));
      if (p < 0.4) g.fillStyle(0xffffff, 1 - p / 0.4).fillEllipse(x, y - R * 0.3 * p, R * 0.5, R * 0.45);
      g.lineStyle(6 * a + 1, 0xfff0c0, a).strokeEllipse(x, y, R * 2.3 * p, R * 1.6 * p);
    }, onComplete: () => g.destroy() });
    const fl = S.add.image(x, y - 20, 'glow').setTint(0xffc060).setBlendMode(Phaser.BlendModes.ADD).setScale(2).setDepth(y + 401);
    S.tweens.add({ targets: fl, scale: R / 12, alpha: 0, duration: 500, onComplete: () => fl.destroy() });
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2, d = R * (0.3 + Math.random() * 0.8);
      const i = S.add.image(x, y - 20, k % 2 ? 'flame' : 'dust').setTint(k % 2 ? 0xffffff : 0x4a3a36).setScale(k % 2 ? 1.6 : 1.4).setDepth(y + 402);
      S.tweens.add({ targets: i, x: x + Math.cos(a) * d, y: y - 20 + Math.sin(a) * d * 0.6 - 30, alpha: 0, scale: k % 2 ? 0.6 : 3, duration: 700 + Math.random() * 400, ease: 'Cubic.easeOut', onComplete: () => i.destroy() });
    }
  }
  burst(x, y, tex, n = 8) {
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; const i = this.s.add.image(x, y, tex).setDepth(y + 80); this.s.tweens.add({ targets: i, x: x + Math.cos(a) * 70, y: y + Math.sin(a) * 50 - 20, alpha: 0, duration: 800, ease: 'Cubic.easeOut', onComplete: () => i.destroy() }); }
  }
  float(x, y, tex) { const i = this.s.add.image(x, y, tex).setDepth(y + 80); this.s.tweens.add({ targets: i, y: y - 30, x: x + 12, alpha: 0, duration: 900, onComplete: () => i.destroy() }); }
  warnCircle(x, y, r, ms) {
    const g = this.s.add.graphics().setDepth(y - 1500);
    const obj = { p: 0 };
    this.s.tweens.add({ targets: obj, p: 1, duration: ms, onUpdate: () => { g.clear(); g.fillStyle(0xff3030, 0.18 + obj.p * 0.2).fillEllipse(x, y, r * 2 * obj.p, r * 1.4 * obj.p); g.lineStyle(3, 0xff5050, 0.9).strokeEllipse(x, y, r * 2, r * 1.4); }, onComplete: () => g.destroy() });
  }
  trail(x, y, dmg) {
    const i = this.s.add.image(x, y - 10, 'glow').setTint(0x8ad0ff).setScale(1.2).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD).setDepth(y);
    this.trails.push({ x, y, dmg, t: 1500, img: i, tick: 0 });
  }
  projectile(o) {
    const img = this.s.add.image(o.x, o.y, o.tex).setScale(o.scale || 1).setRotation(o.angle).setDepth(o.y + 40);
    if (o.tint) img.setTint(o.tint);
    if (o.owner === 'player') img.setBlendMode(o.tex === 'crescent' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    o.img = img; o.vx = Math.cos(o.angle) * o.speed; o.vy = Math.sin(o.angle) * o.speed; o.hit = new Set(); o.groundY = o.y + 24;
    this.projectiles.push(o);
  }
  update(dt) {
    const sec = dt / 1000, s = this.s;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * sec; p.y += p.vy * sec; p.groundY += p.vy * sec; p.life -= dt;
      p.img.x = p.x; p.img.y = p.y; p.img.setDepth(p.groundY + 40);
      if (p.spin) p.img.rotation += sec * 14;
      const tx = Math.floor(p.x / 48), ty = Math.floor(p.groundY / 48);
      let dead = p.life <= 0;
      const w = RPG.world;
      if (!dead && (tx < 0 || ty < 0 || tx >= w.MW || ty >= w.MH || (w.block[ty * w.MW + tx] && !s.isWaterTile(tx, ty)))) dead = true;
      if (!dead && p.owner === 'player') {
        for (const e of s.enemies) {
          if (e.dead || p.hit.has(e)) continue;
          if (Math.hypot(e.x - p.x, (e.y - 20) - p.y) < 30 + e.radius) {
            p.hit.add(e); const dealt = s.damageEnemy(e, p.dmg, { knock: 140, from: { x: p.x - p.vx * 0.05, y: p.y - p.vy * 0.05 }, crit: s.player.stats.crit });
            if (p.drain && dealt) { const st = s.player.stats; RPG.state.hp = Math.min(st.maxHp, RPG.state.hp + dealt * p.drain); }
            if (!p.pierce) { dead = true; break; }
          }
        }
      } else if (!dead && p.owner === 'enemy') {
        const pl = s.player;
        if (Math.hypot(pl.x - p.x, (pl.y - 24) - p.y) < 22) { pl.takeHit(p.dmg, p.x - p.vx * 0.1, p.y - p.vy * 0.1, { knock: 160, source: p.src }); dead = true; }
      }
      if (dead) {
        if (p.explode) { this.ring(p.x, p.y, 90, 0xdfe6ff); s.hitEnemies({ x: p.x, y: p.y, angle: 0, range: 90, arc: Math.PI, dmg: p.explode, knock: 200, crit: 0 }); }
        else this.spark(p.x, p.y, 0xffffff, 0.6);
        p.img.destroy(); this.projectiles.splice(i, 1);
      }
    }
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i]; t.t -= dt; t.tick -= dt; t.img.setAlpha(Math.max(0, t.t / 1500) * 0.8);
      if (t.tick <= 0) { t.tick = 300; for (const e of s.enemies) if (!e.dead && Math.hypot(e.x - t.x, e.y - t.y) < 40) s.damageEnemy(e, t.dmg, { knock: 0, from: t }); }
      if (t.t <= 0) { t.img.destroy(); this.trails.splice(i, 1); }
    }
  }
  clear() { for (const p of this.projectiles) p.img.destroy(); this.projectiles = []; for (const t of this.trails) t.img.destroy(); this.trails = []; }
};
