/* STREET CHAMPIONS — combate: dados dos golpes (frame data), caixas de acerto, combos e cancelamentos,
   bloqueio alto/baixo, contra-ataques, agarrões, atordoamento, empurrões, projéteis, especiais e finalizações. */
'use strict';
(function (SC) {
  const GRAV = 0.82;

  /* lunge: quanto o corpo avança durante o golpe (px)
     hx: alcance horizontal de reserva (o alcance real vem da ponta do membro na pose de impacto) à frente do centro (px) | hy: faixa de altura (fração da altura do corpo, a partir dos pés)
     level: mid | low (defender agachado) | overhead (defender em pé) */
  const NORMALS = {
    LP:  { label: 'Soco fraco', lunge: 8, anim: 'jab', startup: 4, active: 3, recovery: 8, dmg: 28, hx: [20, 108], hy: [0.6, 0.84], hitstun: 15, blockstun: 9, push: 5, stun: 6, kind: 'punch', cancel: ['LP', 'LK', 'HP', 'HK'] },
    HP:  { label: 'Soco forte', lunge: 28, anim: 'straight', startup: 7, active: 4, recovery: 16, dmg: 62, hx: [20, 128], hy: [0.56, 0.84], hitstun: 21, blockstun: 13, push: 11, stun: 14, kind: 'punch', heavy: true, cancel: ['HK'] },
    LK:  { label: 'Chute fraco', lunge: 12, anim: 'kickLow', startup: 5, active: 3, recovery: 11, dmg: 36, hx: [20, 128], hy: [0.22, 0.52], hitstun: 16, blockstun: 10, push: 6, stun: 7, kind: 'kick', cancel: ['HP', 'HK'] },
    HK:  { label: 'Chute forte', lunge: 24, anim: 'kickHigh', startup: 9, active: 4, recovery: 19, dmg: 74, hx: [25, 148], hy: [0.5, 0.88], hitstun: 22, blockstun: 14, push: 13, stun: 16, kind: 'kick', heavy: true, launch: { vx: 6, vy: -8 } },
    cLP: { label: 'Soco agachado', lunge: 5, anim: 'cJab', startup: 4, active: 3, recovery: 7, dmg: 24, hx: [20, 104], hy: [0.3, 0.52], hitstun: 14, blockstun: 8, push: 5, stun: 5, kind: 'punch', crouch: true, cancel: ['cLP', 'cLK', 'cHP'] },
    cLK: { label: 'Chute baixo', lunge: 12, anim: 'cKick', startup: 5, active: 3, recovery: 10, dmg: 28, hx: [20, 130], hy: [0, 0.18], hitstun: 15, blockstun: 9, push: 6, stun: 6, kind: 'kick', crouch: true, level: 'low', cancel: ['cHP', 'cHK'] },
    cHP: { label: 'Uppercut (lança)', lunge: 10, anim: 'uppercut', startup: 6, active: 5, recovery: 22, dmg: 82, hx: [0, 92], hy: [0.45, 1.2], hitstun: 24, blockstun: 14, push: 6, stun: 18, kind: 'punch', heavy: true, crouch: true, launch: { vx: 3, vy: -16 } },
    cHK: { label: 'Rasteira', lunge: 22, anim: 'sweep', startup: 8, active: 4, recovery: 22, dmg: 55, hx: [20, 160], hy: [0, 0.16], hitstun: 20, blockstun: 12, push: 8, stun: 12, kind: 'kick', heavy: true, crouch: true, level: 'low', knockdown: true },
    jLP: { label: 'Soco aéreo', anim: 'airPunch', startup: 5, active: 6, recovery: 6, dmg: 42, hx: [10, 100], hy: [-0.08, 0.45], hitstun: 17, blockstun: 10, push: 6, stun: 8, kind: 'punch', air: true, level: 'overhead', cancel: ['jLK', 'jHP', 'jHK'] },
    jHP: { label: 'Soco aéreo forte', anim: 'airPunch', startup: 7, active: 6, recovery: 9, dmg: 62, hx: [10, 112], hy: [-0.12, 0.45], hitstun: 20, blockstun: 12, push: 8, stun: 12, kind: 'punch', air: true, heavy: true, level: 'overhead' },
    jLK: { label: 'Chute aéreo', anim: 'airKick', startup: 5, active: 7, recovery: 6, dmg: 46, hx: [15, 118], hy: [-0.1, 0.32], hitstun: 17, blockstun: 10, push: 6, stun: 8, kind: 'kick', air: true, level: 'overhead', cancel: ['jHP', 'jHK'] },
    jHK: { label: 'Voadora', anim: 'airKick', startup: 8, active: 7, recovery: 9, dmg: 70, hx: [15, 132], hy: [-0.15, 0.32], hitstun: 21, blockstun: 12, push: 9, stun: 12, kind: 'kick', air: true, heavy: true, level: 'overhead' },
    grab: { label: 'Agarrão', lunge: 14, anim: 'grab', startup: 5, active: 3, recovery: 22, dmg: 110, hx: [0, 96], hy: [0.4, 0.8], grab: true, kind: 'punch', whiff: false },
  };
  SC.NORMALS = NORMALS;

  const Combat = SC.Combat = {
    buildMoves(def) {
      const moves = {};
      const reach = def.rig.bodyW / 110;
      for (const [k, v] of Object.entries(NORMALS)) {
        moves[k] = Object.assign({ name: k, level: 'mid', hitstop: v.heavy ? 8 : 4 }, v,
          { hx: [v.hx[0] * reach, v.hx[1] * (0.85 + reach * 0.15)] });
        // ajustes por lutador (ex.: deslocamento extra de quem golpeia andando, como a ginga da capoeira)
        if (def.normals && def.normals[k]) Object.assign(moves[k], def.normals[k]);
      }
      for (const [key, sp] of Object.entries(def.specials)) {
        moves['sp_' + key] = Object.assign({ key, special: true, heavy: true, hitstop: 9, hitstun: 24, blockstun: 16, push: 12, stun: 16, level: 'mid', kind: 'special' }, sp,
          { name: sp.name });
      }
      return moves;
    },

    // ---------- golpes normais ----------
    updateAttack(f, m) {
      const mv = f.move, t = f.stateTime;
      if (!f.grounded || mv.air) {
        f.vy += GRAV; f.x += f.vx; f.y += f.vy;
        if (f.y >= SC.GROUND) {
          f.y = SC.GROUND; f.vy = 0; f.vx = 0; f.flip = 0;
          f.setState('land'); m.fx.dust(f.x, SC.GROUND, 4); SC.Audio.sfx('land'); return;
        }
      }
      // o corpo avança junto com o golpe (preparação + impacto), depois freia
      if (f.grounded && mv.lunge && t < mv.startup + mv.active) {
        const n = mv.startup + mv.active, k = (t + 0.5) / n;
        f.x += f.facing * mv.lunge * (Math.sin(Math.PI * k) * Math.PI / 2) / n;
      }
      // rastro de movimento do membro que golpeia
      if (t >= mv.startup - 1 && t < mv.startup + mv.active && !mv.grab && f.rig && m.fx) {
        const tp = Combat.limbTip(f);
        if (tp) {
          if (f.lastTip) m.fx.swipe && m.fx.swipe(f.lastTip[0], f.lastTip[1], tp[0], tp[1], mv.heavy ? 26 : 16, mv.kind === 'kick' ? '#fff3c4' : '#ffffff');
          f.lastTip = tp;
        }
      } else f.lastTip = null;
      if (mv.grab && t === mv.startup) Combat.tryThrow(f, m);
      if (f.state !== 'attack') return;
      const total = mv.startup + mv.active + mv.recovery;
      // cancelamentos (combos encadeados) após acertar ou ser bloqueado
      if (f.moveHit && t >= mv.startup) {
        const I = { hp: f.bp('hp'), hk: f.bp('hk'), lp: f.bp('lp'), lk: f.bp('lk'), special: f.bp('special') };
        if (I.special) {
          const H = f.input.held;
          const key = H.down ? 'down' : f.fwdHeld() ? 'forward' : f.backHeld() ? 'down' : 'neutral';
          if (f.grounded && Combat.trySpecial(f, key, m)) return;
        }
        if (mv.cancel) {
          let nx = I.hp ? 'HP' : I.hk ? 'HK' : I.lp ? 'LP' : I.lk ? 'LK' : null;
          if (nx) {
            if (mv.air) nx = 'j' + nx; else if (mv.crouch || f.input.held.down) nx = (f.input.held.down ? 'c' : '') + nx;
            if (mv.cancel.includes(nx) && f.chainCount < 4) {
              f.chainCount++; f.startMove(f.moves[nx]); return;
            }
          }
        }
      }
      if (t >= total) {
        f.chainCount = 0;
        if (!f.grounded) { f.state = 'jump'; f.stateTime = 0; f.move = null; } else f.setState(mv.crouch && f.input.held.down ? 'crouch' : 'idle');
      }
    },

    activeHitbox(f) {
      const mv = f.move;
      if (!mv || (f.state !== 'attack' && f.state !== 'special')) return null;
      const t = f.stateTime;
      let hx = mv.hx, hy = mv.hy;
      if (mv.special) {
        const s = mv.startup, a = mv.active;
        switch (mv.type) {
          case 'dash': if (t < s || t >= s + a) return null; hx = [-10, 95]; hy = mv.anim === 'spinball' || mv.level === 'low' ? [0, 0.5] : [0.25, 0.85]; break;
          case 'rising': if (t < s || t >= s + a) return null; hx = [-55, 75]; hy = [0.1, 1.15]; break;
          case 'stomp': if (f.grounded || f.vy <= 0 || f.stateTime < s + 4) return null; hx = [-70, 70]; hy = [-0.2, 0.3]; break;
          case 'teleport': if (t < s + a || t >= s + a + 6) return null; hx = [10, 118]; hy = [0.35, 0.85]; break;
          default: return null;
        }
        if (mv.hits > 1) { if (f.hitCount >= mv.hits || t - f.lastHitFrame < (mv.hitEvery || 6)) return null; }
        else if (f.moveHit) return null;
      } else {
        if (mv.grab) return null;
        if (t < mv.startup || t >= mv.startup + mv.active || f.moveHit) return null;
        // caixa de acerto presa ao punho/pé desenhado: só acerta quando o membro alcança o rival
        const tp = mv.anim === 'uppercut' ? null : Combat.limbTip(f);   // uppercut: caixa alta própria (antiaéreo)
        if (tp) {
          const r = (mv.heavy ? 30 : 24) * (0.8 + (f.def.stats.reach || 3) * 0.07), back = f.x + f.facing * f.bw * 0.2, front = tp[0] + f.facing * r;
          let top = tp[1] - r * 1.3, bot = tp[1] + r * 1.3;
          if (mv.level === 'low') bot = Math.max(bot, f.y);
          return { x: Math.min(back, front), y: top, w: Math.abs(front - back), h: bot - top };
        }
      }
      const x0 = f.x + f.facing * hx[0], x1 = f.x + f.facing * hx[1];
      const top = f.y - hy[1] * f.H, bot = f.y - hy[0] * f.H;
      return { x: Math.min(x0, x1), y: top, w: Math.abs(x1 - x0), h: bot - top };
    },

    // efeitos desenhados da folha do personagem (explosões, dragão, cristais...) usados como partículas
    spriteFx(m, f, name, x, y, o = {}) {
      if (!f.rig || !f.rig.data.effects || !f.rig.data.effects[name]) return;
      (m.spriteFx || (m.spriteFx = [])).push(Object.assign({ rig: f.rig, name, x, y, t: 0, life: 24, scale: 1, flip: f.facing, anchor: 'center', vx: 0 }, o));
    },
    limbTip(f) {
      if (!f.rig || !f.move) return null;
      return f.rig.tip(f.x, f.y, f.facing, SC.Anim.targetPose(f));
    },

    // ---------- especiais ----------
    trySpecial(f, key, m) {
      const sp = f.moves['sp_' + key];
      if (!sp) return false;
      if (f.energy < sp.cost && !m.infiniteEnergy) {
        if (f.isHuman) { m.fx.text('SEM ENERGIA', f.x, f.y - f.H - 30, '#8fd4ff', 26, 40); SC.Audio.sfx('menuBack'); }
        return false;
      }
      if (!m.infiniteEnergy) f.energy -= sp.cost;
      f.startMove(sp); f.spawned = false; f.landedSpecial = false;
      SC.Audio.voice('special', f.def.voicePitch);
      SC.Audio.sfx('charge', { pitch: 1.2 });
      m.fx.text(sp.name.toUpperCase(), f.x, f.y - f.H - 40, f.def.colors.energy, 24, 55, -0.6);
      m.onSpecial && m.onSpecial(f, sp);
      return true;
    },

    updateSpecial(f, m) {
      const sp = f.move, t = f.stateTime, s = sp.startup, a = sp.active, r = sp.recovery;
      const opp = m.other(f), col = sp.color || f.def.colors.energy;
      const handY = f.y - f.H * (sp.proj ? sp.proj.y : 0.62);
      if (t < s && t % 2 === 0) m.fx.charge(f.x + f.facing * 50, handY, col);
      switch (sp.type) {
        case 'projectile':
          if (t === s) {
            const p = sp.proj;
            const ms = !p.sprite && SC.MoveFX ? SC.MoveFX.projSprite(f) : null;   // projétil desenhado da folha de movimentos
            m.projectiles.push({ owner: f, x: f.x + f.facing * 70, y: handY, vx: f.facing * p.speed, vy: 0, r: p.r, style: ms ? 'sprite' : p.style, color: p.color, sprite: p.sprite || ms, spriteScale: ms ? 0.42 : null, rig: f.rig,
              move: sp, hits: p.hits || 1, hitCount: 0, lastHit: -99, life: 220, bounce: p.bounce, freeze: p.freeze, t: 0 });
            SC.Audio.sfx(sp.sfx || 'energy'); m.fx.energyBurst(f.x + f.facing * 70, handY, p.color, 10, 6);
          }
          break;
        case 'dash':
          if (t >= s && t < s + a) {
            f.x += f.facing * sp.speed * (1 - (t - s) / a * 0.3); f.trail = 3;
            if (t === s) {
              SC.Audio.sfx(sp.sfx || 'whooshHeavy');
              if (sp.fxSprite) Combat.spriteFx(m, f, sp.fxSprite, f.x + f.facing * 120, f.y - f.H * 0.55, { life: a + 10, follow: f, dx: 150, scale: 1.1 });
            }
            if (t % 2 === 0) m.fx.trail(f.x - f.facing * 20, f.y - f.H * (sp.anim === 'spinball' ? 0.25 : 0.55), col, 14);
          }
          break;
        case 'rising':
          if (t === s) { f.vy = -sp.rise; f.vx = f.facing * 3; f.y -= 1; SC.Audio.sfx(sp.sfx || 'spin'); }
          if (t >= s) {
            f.vy += GRAV; f.x += f.vx; f.y += f.vy; f.trail = 2;
            if (t < s + a) m.fx.trail(f.x, f.y - f.H * 0.5, col, 18);
            if (f.y >= SC.GROUND && t > s + 2) { f.y = SC.GROUND; f.vy = 0; f.vx = 0; f.setState('land'); f.stateTime = -r + 5; return; }
            return; // termina ao pousar
          }
          break;
        case 'stomp':
          if (t === s) {
            const dx = SC.clamp((opp.x - f.x) / 38, -11, 11);
            f.vx = dx; f.vy = -19; f.y -= 1; SC.Audio.sfx('whooshHeavy');
          }
          if (t > s) {
            f.vy += GRAV * (f.vy > 0 ? 1.25 : 1); f.x += f.vx; f.y += f.vy; f.trail = 2;
            if (f.y >= SC.GROUND) {
              f.y = SC.GROUND; f.vy = 0; f.vx = 0;
              if (sp.shock) {
                m.hazards.push({ type: 'shock', owner: f, x: f.x, life: 6, w: 290, move: Object.assign({}, sp, { level: 'low', launch: { vx: 5, vy: -10 } }), done: false });
                m.fx.shockwave(f.x, SC.GROUND, col, 1.5); m.fx.addShake(16); SC.Audio.sfx('stomp');
                if (sp.shockSprite) for (const dx of [-110, 110]) Combat.spriteFx(m, f, sp.shockSprite, f.x + dx, SC.GROUND + 6, { life: 34, anchor: 'bottom', flip: Math.sign(dx), scale: 0.9 });
              } else { m.fx.dust(f.x, SC.GROUND, 8); SC.Audio.sfx('land'); }
              f.setState('land'); f.stateTime = -r + 5; return;
            }
            if (sp.bounce && f.moveHit && !f.bounced) { f.bounced = true; f.vy = -13; f.vx = -f.facing * 4; }
            return;
          }
          f.bounced = false;
          break;
        case 'teleport':
          if (t === s) { f.hidden = true; f.invuln = a + 2; m.fx.smoke(f.x, f.y - f.H * 0.5, 10, col, 26); SC.Audio.sfx('teleport'); }
          if (t === s + a) {
            const nx = SC.clamp(opp.x - opp.facing * 95, m.bounds.l + 40, m.bounds.r - 40);
            f.x = nx; f.hidden = false; f.facing = opp.x > f.x ? 1 : -1;
            m.fx.smoke(f.x, f.y - f.H * 0.5, 10, col, 26); m.fx.energyBurst(f.x, f.y - f.H * 0.5, col, 14, 7);
          }
          break;
        case 'lightning':
          if (t === s) {
            m.hazards.push({ type: 'lightning', owner: f, x: opp.x, t: 0, delay: sp.delay, life: sp.delay + 8, move: sp, done: false, color: col, sprite: sp.sprite, rig: f.rig });
            m.fx.energyBurst(f.x, f.y - f.H, col, 12, 6);
          }
          break;
        case 'beam':
          if (t === s) { m.hazards.push({ type: 'beam', owner: f, life: a, t: 0, move: sp, hits: 0, last: -99, color: col }); SC.Audio.sfx('beam'); }
          break;
        default: break;
      }
      if (t >= s + a + r) { f.hidden = false; f.setState('idle'); }
    },

    // ---------- agarrões ----------
    tryThrow(f, m) {
      const v = m.other(f);
      const dist = Math.abs(v.x - f.x) - (f.bw + v.bw) * 0.5;
      v.face(f);
      const ok = ['idle', 'walk', 'run', 'crouch', 'block', 'crouchBlock', 'attack', 'land', 'jumpSquat', 'blockstun'].includes(v.state);
      if (dist > 48 || !v.grounded || v.invuln > 0 || !ok || v.hidden) return;
      if (v.frame - v.grabPressedAt < 10 || (v.state === 'attack' && v.move && v.move.grab)) {
        const d = f.x < v.x ? 1 : -1;
        f.setState('blockstun'); f.hitstun = 14; v.setState('blockstun'); v.hitstun = 14;
        f.pushV = -d * 9; v.pushV = d * 9;
        m.fx.text('ESCAPOU!', (f.x + v.x) / 2, f.y - f.H - 20, '#8fd4ff', 32, 45); SC.Audio.sfx('block'); return;
      }
      f.setState('throw'); v.setState('grabbed'); f.victim = v; v.thrower = f; v.forcedPose = SC.Anim.base();
      v.comboHits = 0;
      SC.Audio.sfx('grab'); SC.Audio.voice('grab', f.def.voicePitch);
      m.fx.text('AGARRÃO!', (f.x + v.x) / 2, f.y - f.H - 20, '#ffd34d', 30, 40);
    },
    updateThrow(f, m) {
      if (f.state === 'grabbed') { if (f.stateTime > 80) f.setState('idle'); return; }
      const v = f.victim, t = f.stateTime;
      if (!v || v.state !== 'grabbed') { if (t > 40) f.setState('idle'); return; }
      const fp = v.forcedPose;
      if (t < 14) {
        const k = t / 14;
        v.x = SC.lerp(v.x, f.x + f.facing * (f.bw + v.bw) * 0.42, 0.3); v.y = SC.GROUND - 50 * k;
        fp.rot = -0.4 * k; fp.pivot = 'center'; fp.lean = -0.2;
      } else if (t < 30) {
        const k = (t - 14) / 16, ang = k * Math.PI;
        v.x = f.x + f.facing * Math.cos(ang) * 85; v.y = SC.GROUND - 50 - Math.sin(ang) * 150;
        fp.rot = -0.4 - k * Math.PI; fp.pivot = 'center';
        if (t % 3 === 0) m.fx.trail(v.x, v.y - v.H * 0.4, f.def.colors.energy, 12);
      } else if (t === 30) {
        v.y = SC.GROUND - 10; v.forcedPose = null; v.setState('idle'); v.invuln = 0;
        const mv = Object.assign({}, f.moves.grab, { unblockable: true, knockdown: true, heavy: true, hitstop: 10, stun: 20 });
        Combat.applyHit(f, v, mv, m, { x: v.x, y: SC.GROUND - 40 });
        if (v.state === 'airHit') { v.vx = -f.facing * 3.5; v.vy = -6; }
        m.fx.shockwave(v.x, SC.GROUND, '#fff', 1); m.fx.addShake(14); SC.Audio.sfx('throw');
      }
      if (t >= 44) f.setState('idle');
    },

    // ---------- aplicação de golpe ----------
    applyHit(att, vic, mv, m, point) {
      if (vic.invuln > 0 || vic.hidden || vic.state === 'grabbed' || vic.state === 'knockdown' || vic.koed) return null;
      if (vic.state === 'airHit' && vic.juggle >= 5) return null;
      const dir = att.x < vic.x ? 1 : vic.x < att.x ? -1 : att.facing;
      const blocking = ['block', 'crouchBlock', 'blockstun'].includes(vic.state) && vic.grounded && vic.facing === -dir;
      const levelOk = mv.level === 'low' ? vic.crouching : mv.level === 'overhead' ? !vic.crouching : true;
      const px = point ? point.x : (att.x + vic.x) / 2, py = point ? point.y : vic.y - vic.H * 0.6;
      if (blocking && levelOk && !mv.unblockable) {
        const chip = mv.special ? mv.dmg * 0.12 * att.power : 0;
        vic.hp = Math.max(m.training ? 1 : 1, vic.hp - chip);
        vic.setState('blockstun'); vic.hitstun = mv.blockstun || 10; vic.pushV = dir * (mv.push || 6) * 0.9;
        if (Combat.nearWall(vic, m, dir)) att.pushV = -dir * (mv.push || 6) * 0.7;
        vic.energy = Math.min(100, vic.energy + 3); att.energy = Math.min(100, att.energy + 1.5);
        m.fx.blockSpark(px, py, dir); SC.Audio.sfx('block');
        m.hitstop = Math.max(m.hitstop, 5);
        att.moveHit = true;
        m.onBlock && m.onBlock(att, vic, mv);
        return 'block';
      }
      const counter = (vic.state === 'attack' || vic.state === 'special') && vic.move && vic.stateTime <= vic.move.startup;
      const scaling = Math.max(0.35, 1 - vic.comboHits * 0.1);
      let dmg = Math.round(mv.dmg * att.power / vic.defense * scaling * (counter ? 1.25 : 1) * (m.dmgScale || 1));
      if (vic.state === 'dizzy') { vic.finishMe = false; }
      vic.hp -= dmg;
      if (m.training && vic.hp < 1) vic.hp = 1;
      vic.comboHits++; vic.comboDmg += dmg;
      att.energy = Math.min(100, att.energy + dmg * 0.11);
      vic.energy = Math.min(100, vic.energy + dmg * 0.07);
      vic.stun += (mv.stun || 8) * (counter ? 1.5 : 1);
      att.moveHit = true; att.hitCount = (att.hitCount || 0) + 1; att.lastHitFrame = att.stateTime;
      const air = !vic.grounded || vic.state === 'airHit';
      let launch = mv.launch || (counter && mv.heavy && !mv.special ? { vx: 5, vy: -9 } : null);
      if (mv.hits > 1 && att.hitCount < mv.hits) launch = null; // multi-golpe só lança no último
      const ko = vic.hp <= 0;
      if (ko) { vic.hp = 0; launch = { vx: 8, vy: -13 }; vic.koed = true; }
      if (launch || air || mv.knockdown) {
        vic.setState('airHit'); vic.airT = 0; vic.forcedPose = null;
        vic.vx = dir * (launch ? launch.vx : mv.knockdown ? 2 : 3.5);
        vic.vy = launch ? launch.vy : mv.knockdown ? -4 : -6.5;
        if (!vic.grounded && air && !launch) vic.vy = Math.min(vic.vy, -5);
        vic.y = Math.min(vic.y, SC.GROUND - 1);
        vic.juggle++; vic.spinHit = !!mv.special || ko;
      } else {
        const wasCrouch = vic.crouching;
        vic.setState('hit'); vic.crouching = wasCrouch;
        vic.hitstun = vic.hitstunMax = (mv.hitstun || 15) + (counter ? 5 : 0); vic.hitHeavy = !!mv.heavy;
        vic.pushV = dir * (mv.push || 6);
        if (Combat.nearWall(vic, m, dir)) att.pushV = -dir * (mv.push || 6) * 0.7;
      }
      if (!ko && vic.stun >= 100 && !vic.dizzyUsed && vic.state === 'hit' && !m.training) {
        vic.pendingDizzy = true;
      }
      if (mv.freeze || (mv.proj && mv.proj.freeze)) vic.frozen = 120;
      vic.flash = 1; vic.flashLayer = counter ? 'red' : 'white';
      if (mv.hitSprite) Combat.spriteFx(m, att, mv.hitSprite, vic.x, SC.GROUND + 4, { life: 30, anchor: 'bottom', scale: 0.8 });
      const power = mv.special ? 2 : mv.heavy ? 1.5 : 0.9;
      m.fx.hitSpark(px, py, dir, power, mv.color || (mv.kind === 'kick' ? '#fff0a0' : '#ffe27a'));
      if (SC.MoveFX) SC.MoveFX.onHit(att, vic, mv, m, px, py, !!launch || air, ko);
      m.fx.addShake(mv.special ? 9 : mv.heavy ? 6 : 2.5);
      if (ko) { m.fx.screenFlash('#fff', 0.9); }
      SC.Audio.sfx(mv.special || mv.grab ? 'heavy' : mv.heavy ? 'heavy' : mv.kind === 'kick' ? 'kick' : 'punch', { pitch: 0.9 + Math.random() * 0.2 });
      if (ko) SC.Audio.voice('ko', vic.def.voicePitch);
      else if (Math.random() < (mv.heavy ? 0.7 : 0.3)) SC.Audio.voice('hurt', vic.def.voicePitch);
      m.hitstop = Math.max(m.hitstop, ko ? 22 : (mv.hitstop || 5) + (counter ? 3 : 0));
      SC.vibrate(mv.heavy || mv.special ? 35 : 15);
      if (counter) { m.fx.text('CONTRA-ATAQUE!', vic.x, vic.y - vic.H - 30, '#ff5a5a', 30, 50); SC.Audio.sfx('counter'); }
      m.onHit && m.onHit(att, vic, dmg, counter, ko);
      return 'hit';
    },

    nearWall(f, m, dir) {
      return (dir > 0 && f.x > m.bounds.r - 60) || (dir < 0 && f.x < m.bounds.l + 60);
    },

    // ---------- resolução por quadro (chamada pela partida) ----------
    resolve(m) {
      const [a, b] = m.fighters;
      // golpes corpo a corpo
      for (const [att, vic] of [[a, b], [b, a]]) {
        const hb = Combat.activeHitbox(att);
        if (!hb) continue;
        const hu = vic.hurtbox();
        if (hu && SC.rectsOverlap(hb, hu)) {
          const pt = { x: (Math.max(hb.x, hu.x) + Math.min(hb.x + hb.w, hu.x + hu.w)) / 2, y: (Math.max(hb.y, hu.y) + Math.min(hb.y + hb.h, hu.y + hu.h)) / 2 };
          Combat.applyHit(att, vic, att.move, m, pt);
        }
      }
      Combat.updateProjectiles(m);
      Combat.updateHazards(m);
      Combat.updateSpriteFx(m);
      if (SC.MoveFX) SC.MoveFX.update(m);
      // atordoamento depois do hitstun
      for (const f of m.fighters) {
        if (f.pendingDizzy && f.state !== 'hit' && f.state !== 'airHit') {
          f.pendingDizzy = false;
          if (f.grounded && f.hp > 0 && !f.koed) {
            f.setState('dizzy'); f.dizzyT = 110; f.dizzyUsed = true;
            m.fx.text('ATORDOADO!', f.x, f.y - f.H - 40, '#ffe066', 34, 60);
            SC.Audio.announce('Atordoado!');
          }
        }
      }
      Combat.separate(m);
    },

    separate(m) {
      const [a, b] = m.fighters;
      if (a.hidden || b.hidden || a.state === 'grabbed' || b.state === 'grabbed') return;
      const pa = a.pushbox(), pb = b.pushbox();
      if (!(pa.y < pb.y + pb.h && pa.y + pa.h > pb.y)) return;
      const minD = (pa.w + pb.w) / 2, d = b.x - a.x, ad = Math.abs(d);
      if (ad >= minD) return;
      const push = (minD - ad) / 2;
      const s = d === 0 ? (a.side === 0 ? 1 : -1) : Math.sign(d);
      a.x -= s * push; b.x += s * push;
      // se alguém está na parede, o outro é empurrado
      const L = m.bounds.l, R = m.bounds.r;
      for (const [f, o] of [[a, b], [b, a]]) {
        if (f.x < L) { o.x += L - f.x; f.x = L; }
        if (f.x > R) { o.x -= f.x - R; f.x = R; }
      }
    },

    // ---------- projéteis ----------
    updateProjectiles(m) {
      const P = m.projectiles;
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.t++; p.life--;
        p.x += p.vx;
        if (p.bounce) { p.vy += 0.5; p.y += p.vy; if (p.y > SC.GROUND - p.r) { p.y = SC.GROUND - p.r; p.vy = -8.5; m.fx.dust(p.x, SC.GROUND, 2); } }
        if (p.t % 2 === 0) m.fx.trail(p.x - p.vx, p.y, p.color, p.r * 0.5);
        let dead = p.life <= 0 || p.x < m.bounds.l - 300 || p.x > m.bounds.r + 300;
        // colisão entre projéteis
        for (let j = 0; j < P.length && !dead; j++) {
          const q = P[j];
          if (q !== p && q.owner !== p.owner && Math.abs(q.x - p.x) < p.r + q.r && Math.abs(q.y - p.y) < p.r + q.r) {
            m.fx.explosion((p.x + q.x) / 2, (p.y + q.y) / 2, 0.6, p.color); SC.Audio.sfx('explosion');
            q.life = 0; dead = true;
          }
        }
        const v = m.other(p.owner), hu = v.hurtbox();
        // golpes que passam por cima de projéteis (ex.: aú da capoeira) do início até o fim da parte ativa
        const over = v.state === 'special' && v.move && v.move.projInvuln && v.stateTime < v.move.startup + v.move.active;
        if (!dead && hu && !over && p.t - p.lastHit > 8) {
          const cx = SC.clamp(p.x, hu.x, hu.x + hu.w), cy = SC.clamp(p.y, hu.y, hu.y + hu.h);
          if ((cx - p.x) ** 2 + (cy - p.y) ** 2 < p.r * p.r) {
            const res = Combat.applyHit(p.owner, v, Object.assign({}, p.move, { hits: p.hits }), m, { x: p.x, y: p.y });
            if (res) {
              p.hitCount++; p.lastHit = p.t;
              if (p.hitCount >= p.hits || res === 'block') { dead = true; m.fx.energyBurst(p.x, p.y, p.color, 20, 9); }
              else { p.vx *= 0.3; }
            }
          }
        }
        if (dead) P.splice(i, 1);
        else if (p.hitCount > 0 && p.hitCount < p.hits) p.vx = SC.approach(p.vx, Math.sign(p.vx) * p.move.proj.speed, 0.3);
      }
    },

    updateHazards(m) {
      const H = m.hazards;
      for (let i = H.length - 1; i >= 0; i--) {
        const h = H[i]; h.t = (h.t || 0) + 1; h.life--;
        const v = m.other(h.owner);
        if (h.type === 'lightning') {
          if (h.t === h.delay) {
            if (h.sprite !== 'spikes') {
              m.fx.lightning(h.x + SC.rand(-20, 20), -200, h.x, SC.GROUND, h.color, 14, 7);
              m.fx.lightning(h.x + SC.rand(-40, 40), -200, h.x, SC.GROUND, '#ffffff', 10, 4);
            }
            m.fx.explosion(h.x, SC.GROUND - 20, 0.7, h.color); m.fx.screenFlash('#dff4ff', 0.6); SC.Audio.sfx(h.sprite === 'spikes' ? 'heavy' : 'zap');
            if (h.sprite) Combat.spriteFx(m, h.owner, h.sprite, h.x, SC.GROUND + 6, { life: 30, anchor: 'bottom', scale: h.sprite === 'bolt' ? 1.2 : 0.95 });
          }
          if (h.t >= h.delay && h.t < h.delay + 5 && !h.done) {
            const hu = v.hurtbox();
            if (hu && SC.rectsOverlap({ x: h.x - 60, y: -500, w: 120, h: SC.GROUND + 500 }, hu)) {
              if (Combat.applyHit(h.owner, v, Object.assign({}, h.move, { launch: { vx: 3, vy: -12 } }), m, { x: h.x, y: v.y - v.H * 0.6 })) h.done = true;
            }
          }
        } else if (h.type === 'shock') {
          const hu = v.hurtbox();
          if (!h.done && hu && SC.rectsOverlap({ x: h.x - h.w / 2, y: SC.GROUND - 50, w: h.w, h: 50 }, hu)) {
            if (Combat.applyHit(h.owner, v, h.move, m, { x: v.x, y: SC.GROUND - 30 })) h.done = true;
          }
        } else if (h.type === 'beam') {
          const f = h.owner;
          if (f.state !== 'special' || !f.move || f.move.type !== 'beam') { h.life = 0; }
          h.x0 = f.x + f.facing * 70; h.x1 = f.x + f.facing * 900; h.y = f.y - f.H * 0.66;
          if (h.t % 3 === 0) m.fx.trail(SC.lerp(h.x0, h.x1, Math.random()), h.y + SC.rand(-12, 12), h.color, 10);
          const hu = v.hurtbox();
          if (hu && h.hits < h.move.hits && h.t - h.last >= h.move.hitEvery) {
            const r = { x: Math.min(h.x0, h.x1), y: h.y - 26, w: Math.abs(h.x1 - h.x0), h: 52 };
            if (SC.rectsOverlap(r, hu)) {
              const last = h.hits === h.move.hits - 1;
              const res = Combat.applyHit(f, v, Object.assign({}, h.move, { launch: last ? { vx: 9, vy: -9 } : null, hits: 1 }), m, { x: v.x - f.facing * 20, y: h.y });
              if (res) { h.hits++; h.last = h.t; }
            }
          }
        }
        if (h.life <= 0) H.splice(i, 1);
      }
    },

    drawProjectiles(ctx, m) {
      const t = m.frame;
      for (const p of m.projectiles) {
        ctx.save(); ctx.translate(p.x, p.y);
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 1.8);
        g.addColorStop(0, '#fff'); g.addColorStop(0.35, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        if (p.style === 'sprite' && p.rig && p.rig.data.effects[p.sprite]) {
          ctx.restore(); ctx.save(); ctx.translate(p.x, p.y);
          p.rig.drawEffect(ctx, p.sprite, 0, 0, p.spriteScale || (p.sprite === 'wave' ? 0.9 : 1), Math.sign(p.vx) || 1, 1, p.sprite === 'rock' ? t * 0.15 * Math.sign(p.vx) : 0);
        } else if (p.style === 'shadow') {
          ctx.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 6; i++) { const a = t * 0.3 + i; ctx.globalAlpha = 0.5; ctx.fillStyle = i % 2 ? '#2a0b4d' : p.color; ctx.beginPath(); ctx.arc(Math.cos(a) * p.r * 0.5 - Math.sign(p.vx) * i * 6, Math.sin(a) * p.r * 0.4, p.r * (0.9 - i * 0.1), 0, Math.PI * 2); ctx.fill(); }
          ctx.globalAlpha = 1; ctx.fillStyle = '#120420'; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#d9c2ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.6, 0, Math.PI * 2); ctx.stroke();
        } else if (p.style === 'ring') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.rotate(t * 0.5); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 0.3)));
          ctx.lineWidth = 7; ctx.strokeStyle = '#ffd700'; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 2; ctx.strokeStyle = '#fff8c0'; ctx.beginPath(); ctx.arc(0, 0, p.r - 2, 0, Math.PI * 2); ctx.stroke();
        } else if (p.style === 'spores') {
          for (let i = 0; i < 9; i++) {
            const a = t * 0.15 + i * 0.7, rr = p.r * (0.4 + 0.6 * ((i * 37) % 10) / 10);
            ctx.globalAlpha = 0.8; ctx.fillStyle = i % 3 ? '#bfefff' : '#ffffff';
            ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a * 1.3) * rr * 0.7, 5 + (i % 3) * 3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.r * 1.6, 0, Math.PI * 2); ctx.fill();
        } else {
          const wob = 1 + 0.1 * Math.sin(t * 0.6);
          ctx.beginPath(); ctx.arc(0, 0, p.r * 1.8 * wob, 0, Math.PI * 2); ctx.fill();
          if (p.style === 'fireball' || p.style === 'greenfire') {
            for (let i = 0; i < 5; i++) {
              const a = Math.PI + (i - 2) * 0.35 * Math.sign(p.vx);
              ctx.fillStyle = p.color; ctx.globalAlpha = 0.6;
              ctx.beginPath(); ctx.arc(-Math.sign(p.vx) * (p.r * 0.9 + i * 3), Math.sin(t * 0.5 + i) * p.r * 0.4, p.r * (0.7 - i * 0.1), 0, Math.PI * 2); ctx.fill();
              void a;
            }
          }
          if (p.style === 'orb' || p.style === 'psycho') {
            ctx.globalAlpha = 0.9; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, p.r * (0.6 + i * 0.2), t * 0.2 + i * 2, t * 0.2 + i * 2 + 2); ctx.stroke(); }
          }
          ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      // perigos (raio: aviso no chão; feixe)
      for (const h of m.hazards) {
        if (h.type === 'lightning' && h.t < h.delay) {
          const k = h.t / h.delay;
          ctx.save(); ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(h.t * 0.4));
          ctx.strokeStyle = h.color; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(h.x, SC.GROUND + 2, 60 * (1.4 - k * 0.4), 12, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        } else if (h.type === 'beam' && h.x0 != null) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const w = 24 + Math.sin(h.t * 0.8) * 6;
          const g = ctx.createLinearGradient(0, h.y - w, 0, h.y + w);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, h.color); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(Math.min(h.x0, h.x1), h.y - w, Math.abs(h.x1 - h.x0), w * 2);
          ctx.fillStyle = '#fff'; ctx.fillRect(Math.min(h.x0, h.x1), h.y - w * 0.2, Math.abs(h.x1 - h.x0), w * 0.4);
          ctx.beginPath(); ctx.arc(h.x0, h.y, w * 1.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      // efeitos desenhados (sprites das folhas)
      const SF = m.spriteFx || [];
      for (let i = SF.length - 1; i >= 0; i--) {
        const e = SF[i];
        if (e.follow) { e.x = e.follow.x + e.follow.facing * e.dx; e.flip = e.follow.facing; }
        const k = e.t / e.life, alpha = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
        const grow = e.anchor === 'bottom' ? Math.min(1, 0.4 + k * 3) : 1;
        ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1, grow); e.rig.drawEffect(ctx, e.name, 0, 0, e.scale, e.flip, alpha, 0, e.anchor); ctx.restore();
      }
    },
    updateSpriteFx(m) {
      const SF = m.spriteFx || [];
      for (let i = SF.length - 1; i >= 0; i--) { const e = SF[i]; e.t++; e.x += e.vx; if (e.t >= e.life) SF.splice(i, 1); }
    },
  };

  /* ================= FINALIZAÇÕES ================= */
  // Cada finalização é um roteiro por quadros. w = vencedor, l = perdedor, d = diretor (câmera, textos).
  const F = SC.Finishers = {};
  const dirTo = (w, l) => (l.x > w.x ? 1 : -1);
  function approach(w, l, t, dist, until) {
    const d = dirTo(w, l); const tx = l.x - d * dist;
    w.facing = d;
    if (t < until) { w.x = SC.lerp(w.x, tx, 0.18); w.state = 'run'; w.walkPhase += 0.32; w.trail = 2; }
    else if (w.state === 'run') { w.x = tx; w.setState('idle'); }
  }
  function launchLoser(l, vx, vy, spin) { l.setState('finisherPose'); l.fvx = vx; l.fvy = vy; l.fspin = spin || 0; l.forcedPose = SC.Anim.base(); l.forcedPose.pivot = 'center'; }
  function physLoser(l, g = 0.6) { l.x += l.fvx; l.y += l.fvy; l.fvy += g; l.forcedPose.rot += l.fspin; }

  F.starUppercut = (t, w, l, m, d) => {
    const c = w.def.colors.energy, c2 = w.def.colors.accent;
    approach(w, l, t, 110, 22);
    if (t === 24) { w.setState('finisherPose'); w.forcedPose = Object.assign(SC.Anim.base(), { crouch: 0.9, lean: 0.25 }); SC.Audio.sfx('charge'); d.zoomOn(w.x, w.y - 160, 1.45); }
    if (t > 24 && t < 58) { m.fx.charge(w.x + w.facing * 40, w.y - w.H * 0.4, c); if (t % 6 === 0) m.fx.sparkles(w.x, w.y - 120, c, 2, 50); }
    if (t === 58) {
      Object.assign(w.forcedPose, { crouch: 0, arm: 0.6, armY: 0.08, sy: 1.15, oy: -40, lean: -0.1 });
      launchLoser(l, w.facing * 1.5, -34, -0.35);
      m.fx.explosion(l.x, l.y - l.H * 0.7, 1.2, c); m.fx.screenFlash('#fff', 1); SC.Audio.sfx('explosion'); SC.Audio.voice('heavy', w.def.voicePitch);
      d.slow = 3;
    }
    if (t > 58 && t < 150) { physLoser(l, 0.25); d.follow(l.x, Math.max(l.y - 150, -700), 1.2); if (t % 2) m.fx.trail(l.x, l.y - 100, c, 18); }
    if (t === 90) d.slow = 1;
    if (t === 150) { l.hidden = true; d.zoomOn(w.x, SC.GROUND - 600, 0.9); }
    if (t === 165) { m.fx.sparkles(l.x, -320, c2, 1, 1); m.fx.spawn({ type: 'star', x: l.x, y: SC.GROUND - 700, life: 50, size: 60, color: c2, additive: true, vr: 0.2 }); SC.Audio.sfx('twinkle'); }
    if (t === 215) { d.zoomOn(w.x, w.y - 180, 1.25); w.setState('victory'); w.forcedPose = null; }
    return t > 260;
  };

  F.quakeCrush = (t, w, l, m, d) => {
    const c = w.def.colors.energy;
    approach(w, l, t, 230, 20);
    if (t === 22) { w.setState('finisherPose'); w.forcedPose = Object.assign(SC.Anim.base(), { arm: 1 }); d.zoomOn((w.x + l.x) / 2, l.y - 170, 1.3); SC.Audio.sfx('charge', { pitch: 0.6 }); l.setState('finisherPose'); l.forcedPose = SC.Anim.base(); }
    if (t === 40) { w.forcedPose = Object.assign(SC.Anim.base(), { crouch: 1 }); m.fx.shockwave(w.x, SC.GROUND, c, 2); m.fx.addShake(20); SC.Audio.sfx('stomp'); }
    if (t > 40 && t < 100 && t % 8 === 0) {
      const k = (t - 40) / 60, x = SC.lerp(w.x, l.x, k);
      Combat.spriteFx(m, w, 'spikes', x, SC.GROUND + 6, { life: 40, anchor: 'bottom', scale: 0.6 + k * 0.5 }); m.fx.dust(x, SC.GROUND, 6); m.fx.addShake(8);
    }
    if (t === 100) { Combat.spriteFx(m, w, 'spikes2', l.x, SC.GROUND + 8, { life: 90, anchor: 'bottom', scale: 1.5 }); m.fx.explosion(l.x, SC.GROUND - 60, 1.4, c); SC.Audio.sfx('explosion'); m.fx.screenFlash('#ffd9a8', 0.8); launchLoser(l, 0, -26, 0.25); }
    if (t > 100 && t < 160) { physLoser(l, 0.9); if (l.y > SC.GROUND - 20 && t > 115) { l.hidden = true; m.fx.smoke(l.x, SC.GROUND - 40, 14, 'rgba(120,100,90,1)', 30); } }
    if (t === 175) { w.setState('victory'); w.forcedPose = null; d.zoomOn(w.x, w.y - 180, 1.2); }
    return t > 240;
  };

  F.psychoBlast = (t, w, l, m, d) => {
    const c = w.def.colors.energy;
    approach(w, l, t, 260, 20);
    if (t === 22) { w.setState('finisherPose'); w.forcedPose = Object.assign(SC.Anim.base(), { arm: 0.9, lean: 0.2 }); SC.Audio.sfx('charge'); d.zoomOn((w.x + l.x) / 2, l.y - 180, 1.3); l.setState('finisherPose'); l.forcedPose = SC.Anim.base(); }
    if (t > 22 && t < 85) {
      l.y = SC.GROUND - Math.min(90, (t - 22) * 2); l.forcedPose.rot = Math.sin(t * 0.3) * 0.15; l.forcedPose.pivot = 'center';
      d.orb = { x: l.x, y: l.y - l.H * 0.5, r: 40 + (t - 22) * 2.4, color: c };
      if (t % 3 === 0) m.fx.charge(l.x, l.y - l.H * 0.5, c);
    }
    if (t === 85) {
      d.orb = null; m.fx.explosion(l.x, l.y - l.H * 0.5, 2, c); m.fx.screenFlash('#ffd0f4', 1); SC.Audio.sfx('explosion');
      launchLoser(l, w.facing * 24, -12, 0.3);
    }
    if (t > 85 && t < 160) { physLoser(l, 0.35); d.follow(SC.clamp(l.x, 0, SC.STAGE_W), l.y - 150, 1); if (t % 2) m.fx.trail(l.x, l.y - 100, c, 16); }
    if (t === 125) { m.fx.explosion(l.x, SC.GROUND - 100, 1.3, '#ff9b2f'); SC.Audio.sfx('explosion'); l.hidden = true; }
    if (t === 170) { d.zoomOn(w.x, w.y - 180, 1.2); w.setState('victory'); w.forcedPose = null; }
    return t > 240;
  };

  F.erase = (t, w, l, m, d) => {
    const c = w.def.colors.energy;
    approach(w, l, t, 240, 18);
    if (t === 20) { w.setState('finisherPose'); w.forcedPose = Object.assign(SC.Anim.base(), { arm: 0.8, lean: 0.12 }); d.zoomOn(l.x, l.y - 170, 1.45); SC.Audio.sfx('gong'); l.setState('finisherPose'); l.forcedPose = SC.Anim.base(); }
    if (t > 40 && t < 140) {
      l.flash = Math.min(1, (t - 40) / 30); l.flashLayer = 'energy';
      const k = SC.clamp((t - 70) / 60, 0, 1);
      l.forcedPose.alpha = 1 - k; l.forcedPose.sy = 1 + k * 0.1;
      for (let i = 0; i < 3; i++) m.fx.spawn({ type: 'orb', x: l.x + SC.rand(-50, 50), y: l.y - SC.rand(0, l.H), vx: SC.rand(-1, 1), vy: SC.rand(-4, -1.5), life: 40, size: SC.rand(2, 5), color: i ? c : '#ffffff', additive: true, drag: 0.98 });
      if (t === 70) SC.Audio.sfx('energy', { pitch: 0.5 });
      if (t % 9 === 0) { m.fx.lightning(l.x + SC.rand(-60, 60), l.y - l.H - 120, l.x + SC.rand(-30, 30), l.y - SC.rand(0, l.H), c, 10, 4); SC.Audio.sfx('zap', { pitch: 1.2 }); }
    }
    if (t === 140) { l.hidden = true; m.fx.energyBurst(l.x, l.y - l.H * 0.5, c, 30, 10); }
    if (t === 170) { w.setState('victory'); w.forcedPose = null; d.zoomOn(w.x, w.y - 180, 1.2); }
    return t > 240;
  };

  F.glacialTornado = (t, w, l, m, d) => {
    const c = w.def.colors.energy;
    if (t === 1) { d.zoomOn(l.x, l.y - 200, 1.1); l.setState('finisherPose'); l.forcedPose = SC.Anim.base(); l.forcedPose.pivot = 'center'; }
    if (t < 110) {
      const a = t * 0.45, rad = 140;
      w.x = l.x + Math.cos(a) * rad; w.facing = Math.sin(a) > 0 ? -1 : 1; w.state = 'run'; w.walkPhase += 0.6; w.trail = 3;
      if (t % 10 === 0) SC.Audio.sfx('whoosh', { pitch: 1.3 });
      d.tornado = { x: l.x, k: Math.min(1, t / 60), color: c, t };
      if (t > 40) { l.y = SC.GROUND - (t - 40) * 2.5; l.forcedPose.rot = (t - 40) * 0.3; l.flash = 0.6; l.flashLayer = 'energy'; }
      if (t % 4 === 0) m.fx.spawn({ type: 'orb', x: l.x + SC.rand(-120, 120), y: SC.GROUND - SC.rand(0, 420), vx: SC.rand(-3, 3), vy: SC.rand(-2, 0), life: 30, size: SC.rand(3, 6), color: '#eaf8ff', additive: true });
    }
    if (t === 110) { w.setState('finisherPose'); w.forcedPose = Object.assign(SC.Anim.base(), { arm: 0.2 }); w.x = l.x - w.facing * 220; launchLoser(l, 0, -22, 0.5); SC.Audio.sfx('spin'); }
    if (t > 110 && t < 170) { physLoser(l, 0.1); d.tornado.k = Math.max(0, d.tornado.k - 0.03); d.follow(l.x, l.y - 100, 1); }
    if (t === 170) { l.hidden = true; d.tornado = null; m.fx.spawn({ type: 'star', x: l.x, y: SC.GROUND - 650, life: 40, size: 50, color: w.def.colors.accent, additive: true, vr: 0.2 }); SC.Audio.sfx('twinkle'); }
    if (t === 185) { d.zoomOn(w.x, w.y - 180, 1.2); w.setState('victory'); w.forcedPose = null; }
    return t > 250;
  };

  F.greenRocket = (t, w, l, m, d) => {
    const c = w.def.colors.energy;
    if (t === 1) { d.zoomOn(l.x, l.y - 170, 1.15); l.setState('finisherPose'); l.forcedPose = SC.Anim.base(); w.setState('finisherPose'); w.forcedPose = Object.assign(SC.Anim.base(), { fr: w.rig.anim('run').f[0] }); }
    if (t < 100) {
      const pass = Math.floor(t / 25), k = (t % 25) / 25, dir = pass % 2 ? -1 : 1;
      w.x = l.x + dir * SC.lerp(-320, 320, k); w.facing = dir; w.trail = 3;
      if (t % 2 === 0) m.fx.trail(w.x - dir * 30, w.y - 140, c, 18);
      if (t % 25 === 12) {
        m.fx.hitSpark(l.x, l.y - l.H * 0.6, dir, 2, c); m.fx.addShake(8); SC.Audio.sfx('heavy');
        l.flash = 1; l.forcedPose.lean = -0.3 * dir * l.facing; l.forcedPose.rot = 0.1 * dir;
      }
    }
    if (t === 100) { w.x = l.x - l.facing * 330; w.facing = l.x > w.x ? 1 : -1; SC.Audio.sfx('charge'); w.forcedPose = Object.assign(SC.Anim.base(), { fr: w.rig.anim('HP').f[w.rig.anim('HP').f.length - 1] }); }
    if (t > 100 && t < 125) m.fx.charge(w.x, w.y - 140, c);
    if (t === 125) {
      m.fx.explosion(l.x, l.y - l.H * 0.5, 1.6, c); m.fx.screenFlash(w.def.colors.accent, 0.9); SC.Audio.sfx('explosion');
      w.x = l.x - w.facing * 60; launchLoser(l, w.facing * 6, -9, 0.25);
    }
    if (t > 125 && t < 190) {
      physLoser(l, 0.05); const k = (t - 125) / 65;
      l.forcedPose.sx = l.forcedPose.sy = 1 - 0.9 * k; if (t % 2) m.fx.trail(l.x, l.y - 60 * (1 - k), c, 10 * (1 - k) + 2);
    }
    if (t === 190) { l.hidden = true; m.fx.spawn({ type: 'star', x: l.x, y: l.y - 30, life: 45, size: 40, color: w.def.colors.accent, additive: true, vr: 0.25 }); SC.Audio.sfx('twinkle'); }
    if (t === 200) { w.setState('victory'); w.forcedPose = null; d.zoomOn(w.x, w.y - 180, 1.2); }
    return t > 270;
  };

  // desenha extras das finalizações (esfera, tornado)
  SC.drawFinisherExtras = (ctx, d, m) => {
    if (d.orb) {
      const o = d.orb; ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(o.x, o.y, o.r * 0.2, o.x, o.y, o.r);
      g.addColorStop(0, 'rgba(255,255,255,0.1)'); g.addColorStop(0.8, o.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.7; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (d.tornado) {
      const T = d.tornado; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = T.color; ctx.lineWidth = 4;
      for (let i = 0; i < 14; i++) {
        const y = SC.GROUND - i * 40, r = (40 + i * 14) * T.k;
        ctx.globalAlpha = 0.5 * T.k; ctx.beginPath(); ctx.ellipse(T.x, y, r, r * 0.25, 0, T.t * 0.3 + i, T.t * 0.3 + i + 4); ctx.stroke();
      }
      ctx.restore();
    }
  };
})(window.SC);
