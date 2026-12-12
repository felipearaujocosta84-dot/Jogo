/* Rajadas de ki, esferas, ondas, lanças e raios (com choque de raios). */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const clamp = KA.clamp, rnd = KA.rnd;
  const EXP = { blast: 9, big: 16, ball: 32, spear: 20, meteor: 26, giant: 95, wave: 20, crescent: 22 };

  const Shots = {
    fire(B, owner, o) {
      const t = owner.opp, c = t.center();
      const s = Object.assign({ owner, t: 0, life: 120, homing: 0, r: 4, dead: false }, o);
      let tx = o.tx !== undefined ? o.tx : c.x, ty = o.ty !== undefined ? o.ty : c.y, tz = o.tz !== undefined ? o.tz : c.z;
      if (s.kind === 'wave') { s.vx = s.dirx * s.speed; s.vy = 0; s.vz = 0; }
      else {
        let dx = tx - s.x, dy = ty - s.y, dz = tz - s.z;
        if (s.kind !== 'meteor' && dx * owner.facing < 10) { dx = owner.facing * 40; } // nunca dispara para trás
        if (s.spread) dy += rnd(-1, 1) * s.spread * Math.abs(dx);
        const d = Math.hypot(dx, dy, dz) || 1;
        s.vx = dx / d * s.speed; s.vy = dy / d * s.speed; s.vz = dz / d * s.speed;
      }
      B.shots.push(s);
      return s;
    },

    beam(B, owner, o) {
      const t = owner.opp, c = t.center();
      const org = this.beamOrigin(owner);
      let dx = c.x - org.x, dy = c.y - org.y;
      if (dx * owner.facing < 20) dx = owner.facing * 20;
      let a = Math.atan2(dy, Math.abs(dx));
      a = clamp(a, -1.0, 1.0);
      const bm = Object.assign({ owner, t: 0, len: 0, done: false, fade: 0, hitT: 0, hitting: 0, clash: null, dx: Math.cos(a) * owner.facing, dy: Math.sin(a), oz: owner.z }, o);
      bm.cut = () => { if (!bm.clash) bm.done = true; };
      B.beams.push(bm);
      KA.Audio.play('beamFire');
      KA.Cam.shake(o.superBeam ? 8 : 4);
      return bm;
    },
    beamOrigin(f) { return { x: f.x + f.facing * 18 * f.sc, y: f.y + 27 * f.sc, z: f.z }; },

    update(B) {
      const FX = KA.FX;
      // ---------- projéteis ----------
      for (const s of B.shots) {
        if (s.dead) continue;
        s.t++;
        const tgt = s.owner.opp, c = tgt.center();
        if (s.homing && s.kind !== 'wave') {
          const dx = c.x - s.x, dy = c.y - s.y, dz = c.z - s.z, d = Math.hypot(dx, dy, dz) || 1;
          const sp = Math.hypot(s.vx, s.vy, s.vz);
          if ((dx * s.vx > 0 || s.kind === 'meteor') && !tgt.hidden) {
            s.vx += (dx / d * sp - s.vx) * s.homing; s.vy += (dy / d * sp - s.vy) * s.homing; s.vz += (dz / d * sp - s.vz) * s.homing * 2;
          }
        }
        if (s.kind === 'wave') { s.vz = clamp((tgt.z - s.z) * 0.06, -0.8, 0.8); }
        s.x += s.vx; s.y += s.vy; s.z += s.vz;
        // rastro
        if (s.kind === 'wave') {
          if (s.t % 2 === 0) { FX.debris(s.x, 0, s.z, 1, B.stage.groundCols, 1); FX.dust(s.x, s.z, 1, 1.2); }
          if (s.t % 6 === 0) B.stage.crater(s.x, s.z, 8);
        } else if (s.kind === 'meteor' || s.kind === 'ball' || s.kind === 'big') {
          if (s.t % 2 === 0) FX.add({ k: 'glow', x: s.x, y: s.y, z: s.z, life: 10, size: s.r * 4, color: s.color });
        } else if (s.kind === 'giant') {
          if (s.t % 3 === 0) FX.add({ k: 'spark', x: s.x + rnd(-s.r, s.r), y: s.y + rnd(-s.r, s.r), z: s.z, vx: -s.vx * 0.5, vy: rnd(-1, 1), life: 14, color: s.core, size: 2 });
          KA.Cam.shake(1.5);
          B.stage.blast(s.x, s.y, s.z, s.r * 0.8);
        }
        // acerto no alvo
        const ts = tgt.sc;
        const hitR = s.r + 10 * ts;
        const dxx = s.x - c.x, dyy = s.kind === 'wave' ? Math.max(0, tgt.y - 6) : (s.y - c.y) * 0.8, dzz = (s.z - c.z) * 1.6;
        if (Math.hypot(dxx, dyy, dzz) < hitR && !tgt.hidden && tgt.inv <= 0 && tgt.state !== 'ko') {
          const info = { dmg: s.dmg, type: 'ki', stun: 14, push: 1.6, dir: Math.sign(s.vx) || 1, noVanish: s.noVanish };
          if (s.kind === 'big') info.stun = 16;
          if (s.kind === 'ball') info.kb = [6, 4];
          if (s.kind === 'spear') info.kb = s.kb;
          if (s.kind === 'meteor') { info.stun = 24; info.push = 0.5; }
          if (s.kind === 'giant') { info.kb = [9, 6]; info.knockT = 40; }
          if (s.kind === 'wave') { info.kb = [2, 9]; }
          if (s.kind === 'crescent') { info.kb = [6.5, 2.5]; }
          const r = tgt.takeHit(s.owner, info);
          if (r !== 'miss' && r !== 'vanish') {
            if (r === 'hit') B.onHit(s.owner, tgt, s.kind === 'blast' ? 1 : 2);
            this.explode(B, s);
            if (s.kind !== 'spear') s.dead = true;
            else { s.pierced = true; s.dead = true; }
            continue;
          }
        }
        // chão / limites
        if (s.kind !== 'wave' && s.y < 0) { s.y = 0; this.explode(B, s); s.dead = true; continue; }
        if (s.t > s.life || s.x < -50 || s.x > KA.WORLD.w + 50 || s.y > KA.WORLD.ceil + 100) { s.dead = true; if (s.kind === 'giant') this.explode(B, s); continue; }
      }
      // choque entre projéteis
      for (let i = 0; i < B.shots.length; i++) {
        const a = B.shots[i]; if (a.dead || a.kind === 'wave') continue;
        for (let j = i + 1; j < B.shots.length; j++) {
          const b = B.shots[j]; if (b.dead || b.owner === a.owner || b.kind === 'wave') continue;
          if (Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 1.4) < a.r + b.r + 2) {
            const strong = (s) => s.kind === 'giant' || s.kind === 'spear';
            if (!strong(a)) { a.dead = true; this.explode(B, a, 0.6); }
            if (!strong(b)) { b.dead = true; this.explode(B, b, 0.6); }
          }
        }
      }
      B.shots = B.shots.filter((s) => !s.dead);

      // ---------- raios ----------
      for (const bm of B.beams) this.updateBeam(B, bm);
      this.checkClash(B);
      B.beams = B.beams.filter((b) => !(b.done && b.fade > 12));
    },

    explode(B, s, k) {
      const size = (EXP[s.kind] || 10) * (k || 1);
      KA.FX.explosion(s.x, s.y, s.z, size, s.color, s.core);
      if (size >= 16) { KA.Cam.shake(Math.min(14, size * 0.25)); KA.Audio.play(size > 60 ? 'bigExplode' : 'explode'); }
      else KA.Audio.play('hitL');
      if (s.y < 25 && size >= 16) B.stage.crater(s.x, s.z, Math.min(70, size * 0.9));
      if (size >= 16) B.stage.blast(s.x, s.y, s.z, size * 0.8);
      if (s.kind === 'giant') { KA.FX.screenFlash(1, '#ffffff'); B.hitstop = 8; KA.FX.ring(s.x, 2, s.z, 20, 10, s.core, 40); }
    },

    updateBeam(B, bm) {
      const f = bm.owner, tgt = f.opp;
      if (bm.done) { bm.fade++; return; }
      const okStates = ['special', 'super', 'clash'];
      if (!okStates.includes(f.state)) { bm.done = true; return; }
      const o = this.beamOrigin(f);
      bm.ox = o.x; bm.oy = o.y; bm.oz = f.z;
      if (bm.clash) return;
      bm.t++;
      bm.len = Math.min(1500, bm.len + 22);
      KA.Cam.shake(bm.superBeam ? 3 : 1.2);
      // chão
      if (bm.dy < -0.04) {
        const tg = bm.oy / -bm.dy;
        if (bm.len > tg) {
          bm.len = tg;
          if (bm.t % 5 === 0) { const gx = bm.ox + bm.dx * tg; KA.FX.impact(gx, 0, bm.oz, bm.width * 1.2, bm.color, bm.core); if (bm.t % 10 === 0) B.stage.crater(gx, bm.oz, bm.width * 1.4); B.stage.blast(gx, 0, bm.oz, bm.width * 1.5); }
        }
      }
      // alvo
      bm.hitting = Math.max(0, bm.hitting - 1);
      const c = tgt.center();
      const rx = c.x - bm.ox, ry = c.y - bm.oy;
      const along = rx * bm.dx + ry * bm.dy, perp = Math.abs(rx * bm.dy - ry * bm.dx);
      if (along > 0 && along < bm.len + 8 && perp < bm.width / 2 + 10 * tgt.sc && Math.abs(tgt.z - bm.oz) < 14 + bm.width * 0.4 && !tgt.hidden && tgt.inv <= 0 && !['ko', 'down', 'getup', 'transform'].includes(tgt.state)) {
        bm.len = Math.max(10, along - 4);
        bm.hitT++;
        if (bm.hitT % 5 === 1) {
          const r = tgt.takeHit(f, { dmg: bm.dmg, type: 'beam', stun: 14, push: 2.2, dir: Math.sign(bm.dx) });
          if (r === 'hit') { B.onHit(f, tgt, 1, true); bm.hitting = 12; }
          else if (r === 'block') bm.hitting = 0;
          KA.FX.impact(c.x - bm.dx * 6, c.y, c.z, bm.width * 1.3, bm.color, bm.core);
        }
        tgt.vx += bm.dx * 0.5; tgt.vy += bm.dy * 0.3;
        if (bm.hitting > 0 && tgt.state === 'hurt') tgt.stun = Math.max(tgt.stun, 8);
      } else if (bm.t % 4 === 0) {
        B.stage.blast(bm.ox + bm.dx * bm.len, bm.oy + bm.dy * bm.len, bm.oz, bm.width * 0.6);
      }
      // destrói projéteis inimigos no caminho
      for (const s of B.shots) {
        if (s.owner === f || s.dead) continue;
        const sx = s.x - bm.ox, sy = s.y - bm.oy;
        const al = sx * bm.dx + sy * bm.dy, pp = Math.abs(sx * bm.dy - sy * bm.dx);
        if (al > 0 && al < bm.len && pp < bm.width / 2 + s.r && s.kind !== 'giant') { s.dead = true; this.explode(B, s, 0.5); }
      }
      if (bm.t >= bm.life) {
        bm.done = true;
        if (bm.hitting > 0 && tgt.state !== 'ko') {
          tgt.takeHit(f, { dmg: bm.dmg * 3, kb: [8, 3], type: 'beam', dir: Math.sign(bm.dx), unblockable: false });
          KA.FX.explosion(c.x, c.y, c.z, bm.width * 2.2, bm.color, bm.core); KA.Audio.play('explode'); KA.Cam.shake(10);
          if (tgt.y < 30) B.stage.crater(tgt.x, tgt.z, bm.width * 1.6);
        }
      }
    },

    checkClash(B) {
      if (B.clash) { this.updateClash(B); return; }
      const L = B.beams.filter((b) => !b.done && !b.clash);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j];
        if (a.owner === b.owner || a.dx * b.dx >= 0 || Math.abs(a.oz - b.oz) > 26) continue;
        // interseção dos segmentos (plano x/y)
        const ax2 = a.ox + a.dx * a.len, ay2 = a.oy + a.dy * a.len, bx2 = b.ox + b.dx * b.len, by2 = b.oy + b.dy * b.len;
        const den = (a.dx * a.len) * (by2 - b.oy) - (a.dy * a.len) * (bx2 - b.ox);
        let hit = false, P = null;
        if (Math.abs(den) > 1e-6) {
          const t = ((b.ox - a.ox) * (by2 - b.oy) - (b.oy - a.oy) * (bx2 - b.ox)) / den;
          const u = ((b.ox - a.ox) * (ay2 - a.oy) - (b.oy - a.oy) * (ax2 - a.ox)) / den;
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { hit = true; P = [a.ox + (ax2 - a.ox) * t, a.oy + (ay2 - a.oy) * t]; }
        }
        // quase paralelos e frente a frente
        if (!hit && Math.abs(ay2 - by2) < (a.width + b.width) * 0.6 && (ax2 - bx2) * Math.sign(a.dx) >= 0 && Math.abs(a.oy - b.oy) < 60) {
          hit = true; P = [(ax2 + bx2) / 2, (ay2 + by2) / 2];
        }
        if (hit) {
          const total = Math.hypot(b.ox - a.ox, b.oy - a.oy) || 1;
          const fr = clamp(Math.hypot(P[0] - a.ox, P[1] - a.oy) / total, 0.15, 0.85);
          B.clash = { a, b, f: fr, t: 0, mash: [0, 0] };
          a.clash = b.clash = B.clash;
          for (const bm of [a, b]) { bm.owner.setState('clash'); }
          B.announce('CHOQUE DE PODER!  APERTE OS BOTÕES!', 90, '#ffffff');
          KA.Audio.play('explode'); KA.FX.screenFlash(0.5);
          return;
        }
      }
    },
    updateClash(B) {
      const C = B.clash, a = C.a, b = C.b;
      C.t++;
      const pa = a.owner.pow * (a.superBeam ? 1.6 : 1), pb = b.owner.pow * (b.superBeam ? 1.6 : 1);
      C.f += (pa - pb) * 0.0012 + (C.mash[a.owner.side] - C.mash[b.owner.side]) * 0.0065;
      C.mash = [0, 0];
      C.f = clamp(C.f, 0, 1);
      const px = a.ox + (b.ox - a.ox) * C.f, py = a.oy + (b.oy - a.oy) * C.f;
      a.len = Math.hypot(px - a.ox, py - a.oy); b.len = Math.hypot(px - b.ox, py - b.oy);
      a.dx = (px - a.ox) / (a.len || 1); a.dy = (py - a.oy) / (a.len || 1);
      b.dx = (px - b.ox) / (b.len || 1); b.dy = (py - b.oy) / (b.len || 1);
      C.px = px; C.py = py; C.pz = (a.oz + b.oz) / 2;
      KA.Cam.shake(3);
      if (C.t % 3 === 0) { const a2 = rnd(0, 6.28), s = rnd(2, 5); KA.FX.add({ k: 'spark', x: px, y: py, z: C.pz, vx: Math.cos(a2) * s, vy: Math.sin(a2) * s, life: 18, color: Math.random() < 0.5 ? a.color : b.color, size: 2 }); }
      if (C.t % 8 === 0) KA.Audio.play('clash');
      let winner = null, loser = null;
      if (C.f >= 0.94) { winner = a; loser = b; }
      else if (C.f <= 0.06) { winner = b; loser = a; }
      if (winner) {
        this.endClash(B);
        loser.done = true; loser.owner.setState('free');
        winner.owner.setState(winner.superBeam ? 'super' : 'special'); winner.owner.st = 999;
        winner.t = Math.max(0, winner.life - 45); winner.dmg *= 1.6;
        B.announce('VENCEU O CHOQUE!', 60, winner.color, winner.owner.side);
      } else if (C.t > 420) {
        this.endClash(B);
        a.done = b.done = true;
        KA.FX.explosion(px, py, C.pz, 90, '#ffffff', '#ffffff'); KA.FX.screenFlash(1);
        KA.Audio.play('bigExplode'); KA.Cam.shake(14);
        for (const f of [a.owner, b.owner]) { f.setState('free'); f.takeHit(f.opp, { dmg: 70, kb: [7, 4], type: 'ki', unblockable: true, noVanish: true, dir: f.x < px ? -1 : 1 }); }
        if (py < 40) B.stage.crater(px, C.pz, 60);
      }
    },
    endClash(B) { const C = B.clash; C.a.clash = C.b.clash = null; B.clash = null; },

    // ---------- desenho ----------
    drawBall(ctx, x, y, r, color, core, tick) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(KA.glow(color), x - r * 3, y - r * 3, r * 6, r * 6);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, 6.3); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, r * 0.12);
      for (let i = 0; i < 3; i++) {
        const a = tick * 0.15 + i * 2.1;
        ctx.beginPath(); ctx.arc(x, y, r * 0.5, a, a + 1.2); ctx.stroke();
      }
    },
    draw(ctx, cam, B) {
      const tick = B.tick;
      for (const s of B.shots) {
        const [sx, sy, sc] = cam.proj(s.x, s.y, s.z);
        const r = s.r * sc;
        if (s.kind === 'wave') {
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 6; i++) {
            const hh = (10 + Math.sin(tick * 0.6 + i) * 6) * sc * (1 - i / 7) * 2;
            const xx = sx - Math.sign(s.vx) * i * 5 * sc;
            ctx.fillStyle = i % 2 ? s.color : s.core; ctx.globalAlpha = 1 - i / 7;
            ctx.fillRect(xx - 2 * sc, sy - hh, 4 * sc, hh);
          }
          ctx.globalAlpha = 0.7; ctx.drawImage(KA.glow(s.color), sx - 24 * sc, sy - 30 * sc, 48 * sc, 40 * sc);
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        } else if (s.kind === 'crescent') { // lâmina de energia em meia-lua
          const ang = Math.atan2(-s.vy, s.vx);
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(KA.glow(s.color), -r * 2.2, -r * 2.4, r * 3.6, r * 4.8);
          for (let i = 0; i < 3; i++) { ctx.strokeStyle = i ? s.color : s.core; ctx.lineWidth = Math.max(1, (4 - i) * sc); ctx.globalAlpha = 1 - i * 0.3; ctx.beginPath(); ctx.arc(-r * (0.6 + i * 0.35), 0, r * 1.3, -1.15, 1.15); ctx.stroke(); }
          ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          if (B.tick % 2 === 0) KA.FX.add({ k: 'spark', x: s.x - Math.sign(s.vx) * 6, y: s.y + KA.rnd(-s.r, s.r), z: s.z, vx: -s.vx * 0.2, vy: KA.rnd(-0.5, 0.5), life: 12, color: s.color, size: 1 });
        } else if (s.kind === 'spear') {
          const ang = Math.atan2(-s.vy, s.vx);
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(KA.glow(s.color), -40 * sc, -10 * sc, 56 * sc, 20 * sc);
          ctx.fillStyle = s.color; ctx.fillRect(-36 * sc, -2.5 * sc, 40 * sc, 5 * sc);
          ctx.fillStyle = s.core; ctx.fillRect(-30 * sc, -1 * sc, 36 * sc, 2 * sc);
          ctx.beginPath(); ctx.moveTo(8 * sc, 0); ctx.lineTo(0, -4 * sc); ctx.lineTo(0, 4 * sc); ctx.fill();
          ctx.restore(); ctx.globalCompositeOperation = 'source-over';
        } else {
          if (s.kind === 'meteor') {
            ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = s.color; ctx.lineWidth = r * 1.2; ctx.globalAlpha = 0.6;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - s.vx * 4 * sc, sy + s.vy * 4 * sc); ctx.stroke();
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          }
          this.drawBall(ctx, sx, sy, Math.max(1.5, r), s.color, s.core, tick);
        }
      }
      for (const bm of B.beams) this.drawBeam(ctx, cam, bm, tick);
      if (B.clash) {
        const C = B.clash;
        const [cx, cy, sc] = cam.proj(C.px, C.py, C.pz);
        const r = (22 + Math.sin(tick * 0.8) * 4) * sc;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(KA.glow(C.a.color), cx - r * 3, cy - r * 3, r * 3, r * 6);
        ctx.drawImage(KA.glow(C.b.color), cx, cy - r * 3, r * 3, r * 6);
        ctx.drawImage(KA.glow('#ffffff'), cx - r * 2, cy - r * 2, r * 4, r * 4);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.7, 0, 6.3); ctx.fill();
      }
    },
    drawBeam(ctx, cam, bm, tick) {
      if (bm.ox === undefined) return;
      const [ox, oy, sc] = cam.proj(bm.ox, bm.oy, bm.oz);
      const [tx, ty] = cam.proj(bm.ox + bm.dx * bm.len, bm.oy + bm.dy * bm.len, bm.oz);
      const L = Math.hypot(tx - ox, ty - oy), ang = Math.atan2(ty - oy, tx - ox);
      const fade = bm.done ? Math.max(0, 1 - bm.fade / 12) : Math.min(1, bm.t / 4 + 0.3);
      const w = bm.width * sc * fade;
      if (w < 0.5) return;
      ctx.save(); ctx.translate(ox, oy); ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35; ctx.fillStyle = bm.color;
      ctx.fillRect(0, -w * 0.95, L, w * 1.9);
      ctx.globalAlpha = 1;
      // corpo ondulado
      const edge = bm.dark ? bm.core : bm.color;
      for (let x = 0; x < L; x += 3) {
        const hh = w * (0.5 + 0.08 * Math.sin(tick * 0.9 + x * 0.25) + 0.05 * Math.sin(tick * 1.7 - x * 0.11));
        ctx.fillStyle = edge; ctx.fillRect(x, -hh, 3.5, hh * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = bm.dark ? '#22003a' : bm.core;
      for (let x = 0; x < L; x += 3) {
        const hh = w * (0.24 + 0.05 * Math.sin(tick * 1.3 + x * 0.3));
        ctx.fillRect(x, -hh, 3.5, hh * 2);
      }
      // ponta e origem
      ctx.globalCompositeOperation = 'lighter';
      const tr = w * 1.5 + Math.sin(tick) * 2;
      ctx.drawImage(KA.glow(bm.color), L - tr * 1.6, -tr * 1.6, tr * 3.2, tr * 3.2);
      ctx.drawImage(KA.glow(bm.color), -w * 1.2, -w * 1.2, w * 2.4, w * 2.4);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = bm.dark ? '#22003a' : bm.core; ctx.beginPath(); ctx.arc(L, 0, tr * 0.6, 0, 6.3); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  };
  KA.Shots = Shots;
})();
