/* Cena de combate: rounds, colisões, cortes cinematográficos, HUD e pausa. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const W = KA.W, H = KA.H;

  // ---------- texto ----------
  KA.text = function (ctx, str, x, y, size, color, align, outline, font) {
    ctx.font = (font || 'bold ') + size + 'px ' + (KA.FONT || 'monospace');
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    if (outline !== false) {
      ctx.lineJoin = 'round'; ctx.strokeStyle = typeof outline === 'string' ? outline : '#100818';
      ctx.lineWidth = Math.max(2, size / 4); ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = color || '#fff'; ctx.fillText(str, x, y);
  };

  class Battle {
    constructor(cfg) {
      this.cfg = cfg;
      this.mode = cfg.mode;
      this.opts = { infKi: false, hitbox: false, dummy: 'idle', refill: true };
      if (this.mode === 'training') { this.opts.infKi = true; }
      this.stage = new KA.Stage(cfg.stage);
      const c1 = KA.charById(cfg.p1), c2 = KA.charById(cfg.p2);
      this.f = [new KA.Fighter(c1, 0), new KA.Fighter(c2, 1)];
      this.f[0].opp = this.f[1]; this.f[1].opp = this.f[0];
      for (const f of this.f) f.battle = this;
      if (cfg.p2HpMul) { this.f[1].maxHp = Math.round(this.f[1].maxHp * cfg.p2HpMul); }
      this.cpu = cfg.cpu || [false, true];
      this.level = cfg.level || 'normal';
      this.winsNeeded = this.mode === 'training' ? 99 : (cfg.rounds || 2);
      this.timeLimit = cfg.time === 0 || this.mode === 'training' ? 0 : (cfg.time || 99);
      this.round = 0;
      this.tick = 0;
      this.msgs = [];
      this.combo = [{ n: 0, t: 0 }, { n: 0, t: 0 }];
      this.paused = false; this.pauseSel = 0;
      this.stats = [{ maxCombo: 0, dmg: 0 }, { maxCombo: 0, dmg: 0 }];
      for (const f of this.f) { KA.Sprites.prewarm(f.ch, 0); }
      this.startRound();
      KA.Audio.music_play('battle');
    }

    startRound() {
      this.round++;
      this.shots = []; this.beams = []; this.clash = null; this.cine = null; this.hitstop = 0;
      KA.FX.clear();
      this.f[0].reset(680); this.f[1].reset(920);
      if (this.cfg.p2Form) { this.f[1].form = this.cfg.p2Form; this.f[1].ki = 300; }
      KA.Cam.reset(800); KA.Cam.focus = null;
      this.phase = 'intro'; this.phaseT = 0;
      this.timer = this.timeLimit * 60;
      this.msgs = [];
    }

    announce(text, dur, color, side) {
      if (side !== undefined) { this.msgs = this.msgs.filter((m) => m.side !== side); }
      this.msgs.push({ text, t: 0, dur: dur || 60, color: color || '#fff', side });
    }
    focus(f, zoom, dur) { KA.Cam.focus = f; KA.Cam.focusZoom = zoom; this.focusT = dur; }
    startCinematic(f) {
      this.cine = { f, t: 0, dur: 84, name: f.ch.super.name, color: f.ch.super.color };
      KA.Cam.focus = f; KA.Cam.focusZoom = 2.3;
      KA.Audio.play('cine'); KA.FX.screenFlash(0.7, '#ffffff');
      this.shots = this.shots.filter((s) => s.owner !== f.opp || s.kind === 'giant');
    }

    onHit(att, vic, power, isBeam) {
      const c = this.combo[att.side];
      c.n = vic.comboTaken; c.t = 70;
      this.stats[att.side].maxCombo = Math.max(this.stats[att.side].maxCombo, c.n);
      if (!isBeam) {
        const cc = vic.center();
        KA.FX.hit(cc.x - att.facing * 4, cc.y + KA.rnd(-6, 6), cc.z, power, power >= 3 ? '#ffe08a' : '#ffffff');
        KA.Cam.shake(power * 2);
        if (power >= 3) KA.FX.screenFlash(0.25);
      }
    }

    inputFor(s) {
      const f = this.f[s];
      if (this.mode === 'training' && s === 1) return KA.AI.think(f, this, this.level, this.opts.dummy === 'cpu' ? null : this.opts.dummy);
      if (this.cpu[s]) return KA.AI.think(f, this, this.level);
      return KA.Input.slots[s];
    }

    // ===================================================== atualização
    update() {
      const In = KA.Input;
      if (In.pauseReq) { In.clearPause(); if (this.phase !== 'end') { this.paused = !this.paused; this.pauseSel = 0; KA.Audio.play(this.paused ? 'ok' : 'back'); } }
      if (this.paused) { this.updatePause(); return; }
      this.tick++;
      this.stage.update();
      KA.FX.update();
      for (const m of this.msgs) m.t++;
      this.msgs = this.msgs.filter((m) => m.t < m.dur);
      for (const c of this.combo) if (c.t > 0) c.t--;

      if (this.cine) {
        const C = this.cine; C.t++;
        C.f.auraFx(); C.f.at++;
        if (C.t % 2 === 0) KA.FX.flame(C.f.x, C.f.y, C.f.z, C.color, '#ffffff', C.f.sc * 1.3);
        KA.Cam.update(this.f);
        if (C.t >= C.dur) { this.cine = null; KA.Cam.focus = null; }
        return;
      }
      if (this.focusT > 0 && --this.focusT === 0) KA.Cam.focus = null;
      if (this.hitstop > 0) { this.hitstop--; KA.Cam.update(this.f); return; }

      switch (this.phase) {
        case 'intro': this.updateIntro(); break;
        case 'fight': this.updateFight(); break;
        case 'ko': this.updateKO(); break;
        case 'end': this.phaseT++; this.updateFighters(true); break;
      }
      KA.Cam.update(this.f);
    }
    updateIntro() {
      this.phaseT++;
      if (this.phaseT === 10) { this.announce(this.mode === 'training' ? 'TREINAMENTO' : 'ROUND ' + this.round, 60, '#ffe08a'); KA.Audio.play('announce'); }
      if (this.phaseT === 30) for (const f of this.f) { const c = f.center(); KA.FX.add({ k: 'glow', x: c.x, y: c.y, z: c.z, life: 20, size: 60, color: f.ch.ki.color }); KA.FX.ring(f.x, 2, f.z, 8, 4, f.ch.ki.color, 20); }
      if (this.phaseT === 80) { this.announce('LUTE!', 45, '#ff6a3a'); KA.Audio.play('flash'); KA.Cam.shake(6); }
      this.updateFighters(true);
      if (this.phaseT >= 92) { this.phase = 'fight'; for (const f of this.f) f.setState('free'); }
    }
    updateFighters(idle) {
      const empty = { x: 0, y: 0, held: {}, pressed: {} };
      for (let s = 0; s < 2; s++) this.f[s].update(idle ? empty : this.inputFor(s));
    }
    updateFight() {
      const inputs = [this.inputFor(0), this.inputFor(1)];
      for (let s = 0; s < 2; s++) this.f[s].update(inputs[s]);
      KA.Shots.update(this);
      this.resolveMelee();
      this.separate();
      if (this.clash) {
        for (let s = 0; s < 2; s++) {
          const p = inputs[s].pressed;
          if (p.a || p.b || p.k || p.s) this.clash.mash[s] += 1;
        }
      }
      // treinamento: recarrega o boneco
      if (this.mode === 'training') {
        const d = this.f[1];
        if (this.opts.refill && d.state === 'free' && d.hp < d.maxHp) { d.refillT = (d.refillT || 0) + 1; if (d.refillT > 60) { d.hp = d.maxHp; d.hpLag = d.maxHp; d.refillT = 0; } }
        if (d.hp <= 0) d.hp = 1;
        if (this.f[0].hp <= 0) this.f[0].hp = 1;
        d.ki = Math.max(d.ki, 100);
      }
      // KO / tempo
      const ko = this.f.filter((f) => f.hp <= 0);
      if (ko.length && this.mode !== 'training') {
        const both = ko.length === 2;
        this.roundWinner = both ? -1 : (this.f[0].hp <= 0 ? 1 : 0);
        this.phase = 'ko'; this.phaseT = 0;
        this.announce(both ? 'DUPLO K.O.!' : 'K.O.!', 110, '#ff3a3a');
        KA.Audio.play('ko'); KA.FX.screenFlash(1, '#ffffff'); KA.Cam.shake(10);
        return;
      }
      if (this.timeLimit) {
        this.timer--;
        if (this.timer <= 0) {
          const p0 = this.f[0].hp / this.f[0].maxHp, p1 = this.f[1].hp / this.f[1].maxHp;
          this.roundWinner = Math.abs(p0 - p1) < 0.001 ? -1 : (p0 > p1 ? 0 : 1);
          this.phase = 'ko'; this.phaseT = 0;
          this.announce('TEMPO ESGOTADO!', 110, '#ffe08a'); KA.Audio.play('announce');
        }
      }
    }
    updateKO() {
      this.phaseT++;
      // câmera lenta
      if (this.phaseT < 70 ? this.phaseT % 3 === 0 : true) {
        this.updateFighters(true);
        KA.Shots.update(this);
      }
      if (this.phaseT === 130) {
        const w = this.roundWinner;
        if (w >= 0) {
          const wf = this.f[w];
          wf.wins++;
          if (wf.state !== 'knock' && wf.state !== 'ko') { wf.flying = false; wf.setState('win', 'win'); }
          this.announce(wf.ch.name + ' VENCE!', 100, '#ffffff');
        } else { this.f[0].wins++; this.f[1].wins++; this.announce('EMPATE', 100); }
      }
      if (this.phaseT === 240) {
        const done = this.f.some((f) => f.wins >= this.winsNeeded);
        if (done) {
          this.phase = 'end'; this.phaseT = 0;
          const winner = this.f[0].wins >= this.winsNeeded && this.f[1].wins >= this.winsNeeded ? (this.f[0].hp >= this.f[1].hp ? 0 : 1) : (this.f[0].wins >= this.winsNeeded ? 0 : 1);
          this.result = { winner, stats: this.stats, f: this.f };
          this.cfg.onEnd && this.cfg.onEnd(this.result);
        } else this.startRound();
      }
    }

    resolveMelee() {
      for (const a of this.f) {
        if (a.state !== 'atk' || a.atkHit) continue;
        const A = a.atkDef;
        if (a.st < A.act[0] || a.st >= A.act[1]) continue;
        const v = a.opp;
        if (Math.abs(a.z - v.z) > 14) continue;
        const hb = KA.hitbox(a), hu = KA.hurtbox(v);
        if (hb.x0 < hu.x1 && hb.x1 > hu.x0 && hb.y0 < hu.y1 && hb.y1 > hu.y0) {
          const r = v.takeHit(a, { dmg: A.dmg * a.pow, stun: A.stun, push: A.push, kb: A.kb, dir: a.facing, type: 'melee', hurt2: A.hurt2 });
          if (r === 'miss') continue;
          a.atkHit = true;
          if (r === 'hit') {
            this.onHit(a, v, A.pw);
            KA.Audio.play(A.sfx || 'hitM');
            this.hitstop = A.heavy ? 8 : 4;
            this.stats[a.side].dmg += A.dmg * a.pow;
          } else if (r === 'block') this.hitstop = 3;
        }
      }
    }
    separate() {
      const a = this.f[0], b = this.f[1];
      if (a.hidden || b.hidden || a.state === 'knock' || b.state === 'knock') return;
      const dx = b.x - a.x, min = 18 * (a.sc + b.sc) / 2;
      if (Math.abs(dx) < min && Math.abs(a.z - b.z) < 10 && Math.abs(a.y - b.y) < 36) {
        const push = (min - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1);
        a.x -= push; b.x += push;
      }
    }

    // ===================================================== pausa
    pauseItems() {
      const L = [{ id: 'resume', label: 'CONTINUAR' }, { id: 'restart', label: 'REINICIAR' }];
      if (this.mode === 'training') {
        L.push({ id: 'infKi', label: 'KI INFINITO: ' + (this.opts.infKi ? 'SIM' : 'NÃO') });
        L.push({ id: 'dummy', label: 'BONECO: ' + { idle: 'PARADO', guard: 'DEFENDE', cpu: 'CPU' }[this.opts.dummy] });
        L.push({ id: 'hitbox', label: 'HITBOXES: ' + (this.opts.hitbox ? 'SIM' : 'NÃO') });
        L.push({ id: 'refill', label: 'RECARREGAR VIDA: ' + (this.opts.refill ? 'SIM' : 'NÃO') });
      }
      L.push({ id: 'moves', label: 'LISTA DE COMANDOS' });
      L.push({ id: 'quit', label: 'SAIR PARA O MENU' });
      return L;
    }
    updatePause() {
      const m = KA.Input.menu, items = this.pauseItems();
      if (this.showMoves) { if (m.ok || m.back || KA.Input.consumeTaps().length) { this.showMoves = false; KA.Audio.play('back'); } return; }
      if (m.up) { this.pauseSel = (this.pauseSel + items.length - 1) % items.length; KA.Audio.play('menu'); }
      if (m.down) { this.pauseSel = (this.pauseSel + 1) % items.length; KA.Audio.play('menu'); }
      let act = m.ok ? items[this.pauseSel] : null;
      for (const t of KA.Input.consumeTaps()) {
        items.forEach((it, i) => { const y = 92 + i * 17; if (t.y > y - 8 && t.y < y + 8 && Math.abs(t.x - W / 2) < 100) { this.pauseSel = i; act = it; } });
      }
      if (m.back) { this.paused = false; return; }
      if (!act) return;
      KA.Audio.play('ok');
      switch (act.id) {
        case 'resume': this.paused = false; break;
        case 'restart': this.paused = false; this.f[0].wins = this.f[1].wins = 0; this.round = 0; this.stats = [{ maxCombo: 0, dmg: 0 }, { maxCombo: 0, dmg: 0 }]; this.startRound(); break;
        case 'infKi': this.opts.infKi = !this.opts.infKi; break;
        case 'dummy': this.opts.dummy = { idle: 'guard', guard: 'cpu', cpu: 'idle' }[this.opts.dummy]; break;
        case 'hitbox': this.opts.hitbox = !this.opts.hitbox; break;
        case 'refill': this.opts.refill = !this.opts.refill; break;
        case 'moves': this.showMoves = true; break;
        case 'quit': this.paused = false; this.cfg.onQuit && this.cfg.onQuit(); break;
      }
    }

    // ===================================================== desenho
    draw(ctx) {
      const cam = KA.Cam;
      this.stage.drawBack(ctx, cam, this.tick);
      KA.FX.draw(ctx, cam, false);
      const list = [];
      for (const p of this.stage.props) if (p.alive) list.push({ z: p.z - 0.5, p });
      for (const f of this.f) list.push({ z: f.z, f });
      list.sort((a, b) => a.z - b.z);
      for (const it of list) { if (it.p) this.stage.drawProp(ctx, cam, it.p); else it.f.draw(ctx, cam, this.opts.hitbox); }
      KA.Shots.draw(ctx, cam, this);
      KA.FX.draw(ctx, cam, true);
      this.stage.drawAmbient(ctx);
      if (KA.FX.flash > 0) { ctx.globalAlpha = Math.min(1, KA.FX.flash); ctx.fillStyle = KA.FX.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (this.cine) this.drawCine(ctx);
      else this.drawHUD(ctx);
      if (this.paused) this.drawPause(ctx);
    }

    drawCine(ctx) {
      const C = this.cine, t = C.t, f = C.f;
      // linhas de velocidade radiais
      ctx.save();
      ctx.globalAlpha = Math.min(0.55, t / 10);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.5; ctx.strokeStyle = C.color; ctx.lineWidth = 1;
      const [cx, cy] = KA.Cam.proj(f.x, f.y + 24, f.z);
      for (let i = 0; i < 40; i++) {
        const a = (i * 2.399 + t * 0.02) % 6.283, r0 = 60 + ((i * 37 + t * 9) % 80);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * 400, cy + Math.sin(a) * 400); ctx.stroke();
      }
      ctx.restore();
      // redesenha o lutador por cima do escurecimento
      f.draw(ctx, KA.Cam, false);
      // tarjas
      const bar = Math.min(28, t * 3);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
      // painel de corte com retrato
      if (t > 8) {
        const k = Math.min(1, (t - 8) / 10), slide = (1 - k) * -W;
        ctx.save(); ctx.translate(slide, 0);
        ctx.fillStyle = KA.hexA(C.color.length === 7 ? C.color : '#ffffff', 0.85);
        ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(W * 0.62, 40); ctx.lineTo(W * 0.55, 108); ctx.lineTo(0, 108); ctx.fill();
        ctx.fillStyle = '#100818';
        ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(W * 0.6, 44); ctx.lineTo(W * 0.54, 104); ctx.lineTo(0, 104); ctx.fill();
        ctx.imageSmoothingEnabled = false;
        const pr = KA.Sprites.portrait(f.ch, f.form);
        ctx.drawImage(pr, 10, 46, 56, 56);
        KA.text(ctx, f.ch.name, 76, 58, 10, C.color);
        KA.text(ctx, C.name, 76, 80, 17, '#ffffff', 'left', C.color);
        ctx.restore();
      }
    }

    drawHUD(ctx) {
      for (let s = 0; s < 2; s++) this.drawBars(ctx, this.f[s], s);
      // cronômetro
      const C = W / 2;
      ctx.fillStyle = 'rgba(10,6,20,0.7)'; ctx.fillRect(C - 14, 4, 28, 20);
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 1; ctx.strokeRect(C - 13.5, 4.5, 27, 19);
      KA.text(ctx, this.timeLimit ? String(Math.max(0, Math.ceil(this.timer / 60))) : '∞', C, 14.5, 13, '#ffffff', 'center');
      // vitórias
      if (this.mode !== 'training') for (let s = 0; s < 2; s++) for (let i = 0; i < Math.min(this.winsNeeded, 5); i++) {
        const x = s === 0 ? C - 22 - i * 8 : C + 22 + i * 8;
        ctx.fillStyle = i < this.f[s].wins ? '#ffd23a' : 'rgba(0,0,0,0.5)';
        ctx.beginPath(); ctx.arc(x, 28, 2.6, 0, 6.3); ctx.fill();
        ctx.strokeStyle = '#100818'; ctx.stroke();
      }
      // combos
      for (let s = 0; s < 2; s++) {
        const c = this.combo[s];
        if (c.t > 0 && c.n >= 2) {
          const x = s === 0 ? 14 : W - 14, a = s === 0 ? 'left' : 'right';
          const pop = c.t > 62 ? 1 + (c.t - 62) * 0.06 : 1;
          ctx.globalAlpha = Math.min(1, c.t / 15);
          KA.text(ctx, c.n + ' ', x, 74, 18 * pop, '#ffd23a', a);
          KA.text(ctx, 'GOLPES', x, 90, 8, '#ffffff', a);
          ctx.globalAlpha = 1;
        }
      }
      // mensagens
      let yy = 120;
      for (const m of this.msgs) {
        const k = Math.min(1, m.t / 6), out = m.dur - m.t < 10 ? (m.dur - m.t) / 10 : 1;
        ctx.globalAlpha = out;
        const size = m.side !== undefined ? 11 : (m.text.length > 18 ? 14 : 26);
        const x = m.side === undefined ? W / 2 : (m.side === 0 ? 120 : W - 120);
        const y = m.side === undefined ? yy : 52;
        KA.text(ctx, m.text, x, y, size * (2 - k), m.color, 'center');
        if (m.side === undefined) yy += size + 8;
        ctx.globalAlpha = 1;
      }
      // choque de raios
      if (this.clash) {
        const C = this.clash, a = C.a.owner.side === 0 ? C.f : 1 - C.f;
        const bx = C - 100;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx, 232, 200, 10);
        ctx.fillStyle = this.f[0].ch.special.color; ctx.fillRect(bx + 1, 233, 198 * a, 8);
        ctx.fillStyle = this.f[1].ch.special.color; ctx.fillRect(bx + 1 + 198 * a, 233, 198 * (1 - a), 8);
        ctx.fillStyle = '#fff'; ctx.fillRect(bx + 198 * a, 230, 2, 14);
        if (this.tick % 20 < 12) KA.text(ctx, 'APERTE!', C, 222, 12, '#ffffff', 'center');
      }
      if (this.mode === 'training') {
        const f = this.f[0];
        KA.text(ctx, 'ESTADO: ' + f.state.toUpperCase() + '   KI: ' + Math.floor(f.ki) + '   BONECO: ' + { idle: 'PARADO', guard: 'DEFENDE', cpu: 'CPU' }[this.opts.dummy], 8, H - 8, 6, '#ffffffaa', 'left');
      }
    }
    drawBars(ctx, f, s) {
      const left = s === 0;
      const X = left ? 34 : W - 34, dir = left ? 1 : -1;
      const bw = 168;
      // retrato
      const px = left ? 4 : W - 32;
      ctx.fillStyle = '#100818'; ctx.fillRect(px - 1, 3, 30, 30);
      ctx.fillStyle = KA.hexA(f.ch.ki.color, 0.4); ctx.fillRect(px, 4, 28, 28);
      ctx.save();
      if (!left) { ctx.translate(px * 2 + 28, 0); ctx.scale(-1, 1); }
      ctx.drawImage(KA.Sprites.portrait(f.ch, f.form), px, 4, 28, 28);
      ctx.restore();
      // vida
      const x0 = left ? X : X - bw;
      ctx.fillStyle = '#100818'; ctx.fillRect(x0 - 1, 5, bw + 2, 10);
      ctx.fillStyle = '#3a1a2a'; ctx.fillRect(x0, 6, bw, 8);
      const pl = Math.max(0, f.hpLag / f.maxHp), ph = Math.max(0, f.hp / f.maxHp);
      ctx.fillStyle = '#ff4a4a';
      if (left) ctx.fillRect(x0, 6, bw * pl, 8); else ctx.fillRect(x0 + bw * (1 - pl), 6, bw * pl, 8);
      const col = ph > 0.5 ? '#5aff6a' : ph > 0.25 ? '#ffd23a' : '#ff6a3a';
      ctx.fillStyle = col;
      if (left) ctx.fillRect(x0, 6, bw * ph, 8); else ctx.fillRect(x0 + bw * (1 - ph), 6, bw * ph, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      if (left) ctx.fillRect(x0, 6, bw * ph, 2); else ctx.fillRect(x0 + bw * (1 - ph), 6, bw * ph, 2);
      // ki (4 barras)
      const kw = 118, kx = left ? X : X - kw;
      ctx.fillStyle = '#100818'; ctx.fillRect(kx - 1, 17, kw + 2, 7);
      const full = Math.floor(f.ki / 100), part = (f.ki % 100) / 100;
      for (let i = 0; i < 4; i++) {
        const seg = (kw - 3) / 4, sx = left ? kx + i * (seg + 1) : kx + kw - (i + 1) * (seg + 1) + 1;
        ctx.fillStyle = '#20203a'; ctx.fillRect(sx, 18, seg, 5);
        const fill = i < full ? 1 : i === full ? part : 0;
        if (fill > 0) {
          ctx.fillStyle = i < full ? (f.fd.aura || f.ch.ki.color) : KA.hexA(f.ch.ki.color, 0.6);
          if (left) ctx.fillRect(sx, 18, seg * fill, 5); else ctx.fillRect(sx + seg * (1 - fill), 18, seg * fill, 5);
        }
      }
      KA.text(ctx, String(full), left ? kx + kw + 6 : kx - 6, 21, 9, f.fd.aura || f.ch.ki.color, 'center');
      // nome / forma
      KA.text(ctx, f.ch.name + (f.form ? '  ' + f.fd.name : ''), left ? X : X, 30, 7, f.form ? (f.fd.aura || '#fff') : '#ffffff', left ? 'left' : 'right');
      if (this.cpu[s] || (this.mode === 'training' && s === 1)) KA.text(ctx, 'CPU', left ? X + bw : X - bw, 30, 6, '#aaaaaa', left ? 'right' : 'left');
    }
    drawPause(ctx) {
      ctx.fillStyle = 'rgba(6,4,16,0.78)'; ctx.fillRect(0, 0, W, H);
      if (this.showMoves) { KA.drawMoveList(ctx, this.f[0].ch); return; }
      KA.text(ctx, 'PAUSA', W / 2, 60, 22, '#ffe08a', 'center');
      this.pauseItems().forEach((it, i) => {
        const y = 92 + i * 17, sel = i === this.pauseSel;
        if (sel) { ctx.fillStyle = 'rgba(255,224,138,0.18)'; ctx.fillRect(W / 2 - 100, y - 8, 200, 16); }
        KA.text(ctx, it.label, W / 2, y, 10, sel ? '#ffe08a' : '#ffffff', 'center');
      });
    }
  }

  KA.drawMoveList = function (ctx, ch) {
    KA.text(ctx, 'COMANDOS — ' + ch.name, W / 2, 22, 13, '#ffe08a', 'center');
    const L = [
      ['Mover', 'Esquerda/Direita; Cima/Baixo = profundidade (no chão) ou altitude (voando)'],
      ['VOAR', 'Decola / pousa. Voando, o movimento é livre em todas as direções'],
      ['SOCO x4', 'Combo de 4 golpes (soco, soco, chute, giratório)'],
      ['FORTE', 'Golpe que arremessa  |  Cima+FORTE: lançador  |  Baixo+FORTE no ar: meteoro'],
      ['SOCO → FORTE', 'Cancela o combo num golpe forte'],
      ['AVANÇO', 'Perseguição rápida até o rival. Com direção: esquiva lateral'],
      ['FORTE acertou → AVANÇO', 'Perseguição-relâmpago: aparece na frente do rival e golpeia (20 ki)'],
      ['DEF', 'Defende. Apertar no instante do golpe: DESVIO (some e reaparece atrás)'],
      ['KI', 'Rajada de energia (repita para metralhar)'],
      ['CARGA (segurar)', 'Carrega ki. 4 barras no máximo'],
      ['ESPECIAL', ch.special.name + ' (1 barra)'],
      ['SUPREMO', ch.super.name + ' — golpe cinematográfico (3 barras)'],
      ['TRANSF.', ch.forms.length > 1 ? ch.forms.slice(1).map((f) => f.name + ' (' + (f.cost / 100) + ' barras)').join(', ') : '—'],
      ['Choque de raios', 'Aperte SOCO/FORTE/KI sem parar para empurrar o raio']
    ];
    L.forEach((r, i) => {
      const y = 44 + i * 15;
      KA.text(ctx, r[0], W / 2 - 220, y, 7, '#ffd23a', 'left');
      KA.text(ctx, r[1], W / 2 - 100, y, 6, '#ffffff', 'left');
    });
    KA.text(ctx, 'Toque ou aperte qualquer botão para voltar', W / 2, H - 10, 6, '#aaaaaa', 'center');
  };

  KA.Battle = Battle;
})();
