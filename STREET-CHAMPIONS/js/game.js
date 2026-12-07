/* STREET CHAMPIONS — partida (rounds, cronômetro, câmera 2D, HUD, KO, finalizações) e gerenciador do jogo
   (laço a 60 FPS com passo fixo, redimensionamento, pausa automática). */
'use strict';
(function (SC) {
  const FONT = "Impact, 'Arial Black', sans-serif";

  // anima o lutador sem ler entrada (usado nas finalizações)
  SC.Fighter.prototype.animateOnly = function () {
    this.animT++; this.stateTime++;
    if (this.flash > 0) this.flash -= 0.05;
    if (this.state === 'run') this.walkPhase += 0.32;
    if (this.trail > 0) { this.trail--; if (this.animT % 2 === 0) this.history.unshift({ x: this.x, y: this.y, facing: this.facing, pose: Object.assign({}, this.pose) }); }
    if (this.history.length > 5 || (this.trail <= 0 && this.history.length && this.animT % 2 === 0)) this.history.pop();
    SC.Anim.blend(this.pose, SC.Anim.targetPose(this), SC.Anim.rateFor(this.state));
  };

  class Match {
    constructor(cfg) {
      this.cfg = cfg;
      const s = SC.Save.settings;
      this.training = !!cfg.training;
      this.roundsToWin = cfg.roundsToWin || s.roundsToWin;
      this.roundTime = this.training ? Infinity : (cfg.timeLimit || s.roundTime);
      this.quality = SC.Game.quality;
      this.stage = SC.getStage(cfg.stage, this.quality);
      this.fx = new SC.Effects(); this.fx.setQuality(this.quality);
      const a = new SC.Fighter(SC.fighterById(cfg.p1.id), 0, cfg.p1);
      const b = new SC.Fighter(SC.fighterById(cfg.p2.id), 1, cfg.p2);
      this.fighters = [a, b];
      [cfg.p1, cfg.p2].forEach((pc, i) => {
        const f = this.fighters[i];
        f.isHuman = !pc.ai; f.label = pc.label || f.def.name; f.customLabel = !!pc.label;
        if (pc.ai) f.ai = new SC.AI(f, pc.ai);
        else f.input = SC.Input.players[pc.pad || 0];
      });
      this.projectiles = []; this.hazards = [];
      this.frame = 0; this.hitstop = 0; this.slow = 1; this.slowAcc = 0;
      this.round = 1; this.draws = 0;
      this.cam = { x: SC.STAGE_W / 2, y: SC.GROUND - 290, zoom: 1, shakeX: 0, shakeY: 0 };
      this.bounds = { l: 60, r: SC.STAGE_W - 60 };
      this.combo = [null, null];
      this.dummy = 'stand'; this.infiniteEnergy = this.training;
      this.stats = { maxCombo: 0, perfect: false };
      this.director = null;
      this.startRound(true);
    }
    other(f) { return f === this.fighters[0] ? this.fighters[1] : this.fighters[0]; }
    get humanSide() { return this.fighters[0].isHuman ? 0 : 1; }

    startRound(first) {
      const [a, b] = this.fighters;
      a.reset(SC.STAGE_W / 2 - 260); b.reset(SC.STAGE_W / 2 + 260);
      if (this.training) { a.energy = b.energy = 100; }
      this.projectiles.length = 0; this.hazards.length = 0; this.fx.clear();
      this.timer = this.roundTime * 60;
      this.phase = 'intro'; this.phaseT = 0; this.slow = 1;
      this.firstIntro = first;
      this.banner = null;
      this.cam.x = SC.STAGE_W / 2;
      if (first) { a.setState('intro'); b.setState('intro'); }
      this.director = null;
      this.cam.rot = 0; this.hudA = first ? 0 : 1;
      // apresentação cinematográfica antes da primeira luta (pode ser pulada ou desligada nas configurações)
      const pm = this.cfg.presentation || SC.Save.settings.presentations || 'full';
      this.pres = null;
      if (first && !this.training && pm !== 'off' && SC.Presentation) {
        this.pres = new SC.Presentation(this, pm);
        this.phase = 'presentation'; this.firstIntro = false;
        SC.Menus.showSkip && SC.Menus.showSkip(true);
      } else this.hudA = 1;
    }
    // enquadramento normal de combate (usado na volta da apresentação)
    combatCam() {
      const [a, b] = this.fighters, dist = Math.abs(a.x - b.x);
      const z = SC.clamp((SC.W - 160) / (dist + 560), 0.78, 1.12), halfW = SC.W / 2 / z;
      return { x: SC.clamp((a.x + b.x) / 2, halfW, SC.STAGE_W - halfW), y: SC.GROUND - 290 / z, z };
    }
    skipPresentation() {
      if (this.phase !== 'presentation' || !this.pres) return;
      this.pres.skip(); this.endPresentation();
    }
    endPresentation() {
      this.pres = null; SC.Menus.showSkip && SC.Menus.showSkip(false);
      for (const f of this.fighters) { f.offstage = false; f.cinePose = null; f.beat = null; if (f.state !== 'idle') f.setState('idle'); }
      this.spriteFx = []; this.cam.rot = 0;
      this.setPhase('intro'); this.firstIntro = false;
    }

    setPhase(p) { this.phase = p; this.phaseT = 0; }
    showBanner(text, sub, color = '#ffd34d', dur = 90, size = 110) { this.banner = { text, sub, color, t: 0, dur, size }; }

    // ---------- atualização ----------
    update() {
      this.frame++;
      this.stage.update();
      // soco de câmera e escurecimento da arena enquanto um especial é preparado (destaque do golpe)
      this.camKick = (this.camKick || 0) * 0.86;
      const sp = this.fighters.some((f) => f.state === 'special' && f.move && f.stateTime < f.move.startup + 4);
      const sup = this.fighters.find((f) => f.state === 'super' && f.superPh < 4);
      this.superFx = sup || null;
      this.dim = (this.dim || 0) + ((sup ? 0.62 : sp && SC.Light.level() > 0 ? 0.38 : 0) - (this.dim || 0)) * 0.18;
      // botão SUPER pulsando quando a energia do jogador 1 está cheia
      const hp1 = this.fighters.find((f) => f.isHuman);
      const ready = !!hp1 && (hp1.energy >= 100 || this.infiniteEnergy);
      if (this.frame % 6 === 0) { const el = document.getElementById('superBtn'); if (el && el.classList.contains('ready') !== ready) el.classList.toggle('ready', ready); }
      for (const f of this.fighters) if (f.ai) {
        if (this.training && f.side === 1 && this.dummy !== 'cpu') this.dummyInput(f); else f.ai.update(this);
      }
      // pausa pelo botão do controle
      for (const f of this.fighters) if (f.isHuman && f.input.pressed.pause && this.phase !== 'presentation') { SC.Menus.pause(); return; }

      for (const f of this.fighters) f.recordInput(this.hitstop > 0);   // buffer de entrada também durante o congelamento do impacto
      if (this.hitstop > 0) { this.hitstop--; this.fx.update(); this.updateCamera(); return; }
      if (this.slow > 1) { this.slowAcc++; if (this.slowAcc % this.slow) { this.fx.update(); this.updateCamera(); return; } }
      this.phaseT++;
      const [a, b] = this.fighters;

      switch (this.phase) {
        case 'presentation': {
          // ESPECIAL/SOCO de um jogador humano (ou pausa) pulam a apresentação
          if (this.pres.i > 0 || (this.pres.shots[0].t || 0) > 20) {
            for (const f of this.fighters) if (f.isHuman && f.input && (f.input.pressed.special || f.input.pressed.pause)) { this.skipPresentation(); break; }
          }
          if (this.phase === 'presentation' && this.pres.update()) this.endPresentation();
          break;
        }
        case 'intro': {
          this.hudA = Math.min(1, (this.hudA || 0) + 0.05);
          const T = this.firstIntro ? 60 : 0;
          if (this.firstIntro) { a.animateOnly(); b.animateOnly(); if (this.phaseT === 55) { a.setState('idle'); b.setState('idle'); } }
          else { a.animateOnly(); b.animateOnly(); }
          if (this.phaseT === T + 5) {
            const last = a.roundWins === this.roundsToWin - 1 && b.roundWins === this.roundsToWin - 1;
            const t = this.training ? 'TREINO' : last ? 'ROUND FINAL' : 'ROUND ' + this.round;
            this.showBanner(t, null, '#ffd34d', 70); SC.Audio.announce(this.training ? 'Treino' : last ? 'Round final' : 'Round ' + this.round);
            SC.Audio.sfx('bell');
          }
          // contagem regressiva 3 · 2 · 1 (fora do treino) e LUTEM!
          const C = this.training ? 0 : 72;
          if (C) for (let k = 0; k < 3; k++) if (this.phaseT === T + 72 + k * 24) {
            this.showBanner(String(3 - k), null, ['#7ad8ff', '#ffd34d', '#ff8a3a'][k], 22, 170); SC.Audio.sfx('bell', { pitch: 1.4 + k * 0.15, vol: 0.6 });
            this.camKick = 0.02;
          }
          if (this.phaseT === T + 75 + C) { this.showBanner('LUTEM!', null, '#ff4a3a', 45, 140); SC.Audio.announce('Lutem!'); SC.Audio.sfx('gong'); this.camKick = 0.05; this.fx.addShake(6); }
          if (this.phaseT >= T + 85 + C) this.setPhase('fight');
          break;
        }
        case 'fight': case 'ko': case 'finish':
          // super golpe: o rival fica congelado enquanto a energia é concentrada
          if (this.superFreeze > 0) this.superFreeze--;
          for (const f of this.fighters) if (!(this.superFreeze > 0 && this.superOwner && f !== this.superOwner)) f.update(this);
          SC.Combat.resolve(this);
          this.clampFighters();
          if (this.phase === 'fight') this.updateFight();
          else if (this.phase === 'ko') this.updateKO();
          else this.updateFinish();
          break;
        case 'finisher':
          a.animateOnly(); b.animateOnly();
          if (this.director.fn(++this.director.t, this.director.w, this.director.l, this, this.director)) this.endMatch(true);
          else if (SC.MoveFX) SC.MoveFX.finisher(this.director.t, this.director.w, this.director.l, this);
          SC.Combat.updateSpriteFx(this);   // efeitos desenhados também envelhecem durante a finalização
          this.slow = this.director.slow || 1;
          break;
        case 'roundEnd': case 'matchEnd':
          for (const f of this.fighters) {
            if (f.state === 'airHit' || f.state === 'knockdown') f.update(this); else f.animateOnly();
          }
          this.clampFighters();
          if (this.phase === 'roundEnd' && this.phaseT === 150) {
            this.round++; this.startRound(false);
          }
          if (this.phase === 'matchEnd' && this.phaseT === 210) this.finishMatch();
          break;
      }
      if (this.ghosts) this.ghosts = this.ghosts.filter((g) => ++g.t < g.life);
      // combos
      for (let i = 0; i < 2; i++) { const c = this.combo[i]; if (c && --c.t <= 0) this.combo[i] = null; }
      if (this.training) this.trainingTick();
      this.fx.update();
      if (this.banner && ++this.banner.t > this.banner.dur) this.banner = null;
      this.updateCamera();
      SC.Game.hype = this.phase !== 'fight' || this.combo.some((c) => c && c.hits >= 3);
    }

    updateFight() {
      if (this.timer !== Infinity) {
        this.timer--;
        if (this.timer <= 0) {
          this.timer = 0;
          const [a, b] = this.fighters;
          const w = a.hp === b.hp ? null : a.hp > b.hp ? a : b;
          this.showBanner('TEMPO!', null, '#ffffff', 80); SC.Audio.announce('Tempo!');
          this.roundOver(w, true);
        }
      }
    }
    onHit(att, vic, dmg, counter, ko) {
      const i = att.side;
      const heavy = (att.move && (att.move.heavy || att.move.special)) || counter || ko;
      if ((att.move && att.move.special) || ko || (counter && heavy)) this.stage.react(vic.x, ko ? 1.6 : 1);
      if (heavy && SC.Light.level() > 0) this.camKick = Math.max(this.camKick || 0, ko ? 0.07 : counter ? 0.05 : 0.03);
      const c = this.combo[i] && this.combo[i].victimHits <= vic.comboHits ? this.combo[i] : { hits: 0, dmg: 0 };
      c.hits = vic.comboHits; c.dmg = vic.comboDmg; c.t = 90; c.victimHits = vic.comboHits;
      this.combo[i] = c;
      if (c.hits > this.stats.maxCombo && att.isHuman) this.stats.maxCombo = c.hits;
      if (c.hits >= 3 && c.hits % 1 === 0) {
        const words = { 3: 'BOM!', 5: 'ÓTIMO!', 7: 'BRUTAL!', 9: 'INCRÍVEL!' };
        if (words[c.hits]) SC.Audio.announce(words[c.hits].replace('!', ''));
      }
      if (ko && this.phase === 'fight') {
        this.setPhase('ko'); this.koVictim = vic; this.koWinner = att; this.slow = 3;
        this.showBanner('K.O.', null, '#ff2a2a', 110, 170); SC.Audio.sfx('ko'); SC.Audio.announce('Nocaute!');
        this.fx.screenFlash('#ffffff', 1);
      }
    }
    updateKO() {
      if (this.phaseT === 50) this.slow = 1;
      const v = this.koVictim, w = this.koWinner;
      if (this.phaseT > 60 && v.state === 'knockdown') {
        const decisive = w.roundWins + 1 >= this.roundsToWin;
        const canFinish = decisive && !this.training && this.cfg.finishers !== false;
        if (canFinish) {
          w.roundWins++;
          v.koed = false; v.hp = 0; v.setState('getup');
          this.setPhase('finish'); this.finishWinner = w; this.finishLoser = v; v.finishMe = true;
          this.pendingDizzy = true;
        } else this.roundOver(w, false);
      }
    }
    updateFinish() {
      const v = this.finishLoser, w = this.finishWinner;
      if (this.pendingDizzy && v.state === 'idle') {
        this.pendingDizzy = false; v.setState('dizzy'); v.dizzyT = 99999; v.invuln = 99999;
        this.showBanner('FINALIZE-O!', w.isHuman ? 'aperte ESPECIAL' : null, '#ff2a2a', 120, 110); SC.Audio.announce('Finalize-o!');
        SC.Audio.sfx('gong'); this.finishTimer = 330;
        SC.Menus.showFinishButton(w.isHuman);
      }
      if (this.pendingDizzy) return;
      v.invuln = 99999; v.vx = 0;
      if (w.input.pressed.special && ['idle', 'walk', 'run', 'crouch', 'block', 'crouchBlock', 'land'].includes(w.state)) { this.startFinisher(w, v); return; }
      if (--this.finishTimer <= 0) {
        SC.Menus.showFinishButton(false);
        v.setState('defeat_ko'); v.invuln = 0;
        this.fx.dust(v.x, SC.GROUND, 12); SC.Audio.sfx('land');
        this.winner = w; this.setPhase('matchEnd'); w.setState('victory');
        this.showBanner(w.def.name + ' VENCE', null, w.def.colors.accent, 200, 76);
        SC.Audio.announce(w.def.name.toLowerCase() + ' vence');
      }
    }
    startFinisher(w, v) {
      SC.Menus.showFinishButton(false);
      const fin = w.def.finisher;
      this.director = {
        fn: SC.Finishers[fin.type], t: 0, w, l: v, slow: 1, orb: null, tornado: null,
        target: null,
        zoomOn: (x, y, z) => { this.director.target = { x, y, z }; },
        follow: (x, y, z) => { this.director.target = { x, y, z, snap: true }; },
      };
      v.invuln = 99999; v.finishMe = false; w.setState('idle');
      this.projectiles.length = 0; this.hazards.length = 0;
      this.setPhase('finisher');
      this.showBanner('FINALIZAÇÃO', fin.name.toUpperCase(), '#ff2a2a', 120, 70); this.banner.y = 0.2;
      SC.Audio.announce('Finalização! ' + fin.name);
      SC.Audio.sfx('gong');
      if (w.isHuman) { SC.Save.progress.finishers++; }
    }
    endMatch(byFinisher) {
      const w = this.director.w;
      this.winner = w; this.setPhase('matchEnd'); this.phaseT = 60;
      this.director.target = { x: w.x, y: w.y - 180, z: 1.15 };
      this.showBanner(w.def.name + ' VENCE', byFinisher ? 'FINALIZAÇÃO!' : null, w.def.colors.accent, 160, 76);
      SC.Audio.announce(w.def.name.toLowerCase() + ' vence');
    }
    roundOver(winner, timeUp) {
      const [a, b] = this.fighters;
      if (winner) winner.roundWins++;
      this.lastRoundWinner = winner;
      for (const f of this.fighters) {
        if (f === winner) { if (f.state !== 'airHit') f.setState('victory'); f.forcedPose = null; }
        else if (f.state !== 'knockdown' && f.state !== 'airHit') f.setState(timeUp ? 'defeat_kneel' : 'defeat_ko');
      }
      for (const f of this.fighters) if (f.ai) f.ai.onRoundEnd(f === winner);
      const over = a.roundWins >= this.roundsToWin || b.roundWins >= this.roundsToWin;
      if (!winner) { this.showBanner('EMPATE', null, '#ffffff', 120); this.draws++; if (this.draws >= 2) { a.roundWins++; } }
      if (over) { this.winner = winner; this.setPhase('matchEnd'); this.showBanner(winner.def.name + ' VENCE', winner.hp >= winner.maxHp ? 'VITÓRIA PERFEITA!' : null, winner.def.colors.accent, 200, 76); SC.Audio.announce(winner.def.name.toLowerCase() + ' vence'); }
      else {
        this.setPhase('roundEnd');
        if (winner) this.showBanner(winner.def.name + ' VENCE O ROUND', winner.hp >= winner.maxHp ? 'VITÓRIA PERFEITA!' : null, winner.def.colors.accent, 140, 60);
      }
      if (winner) this.stats.perfect = winner.hp >= winner.maxHp;
      if (winner) SC.Audio.voice('win', winner.def.voicePitch);
    }
    finishMatch() {
      const w = this.winner || this.fighters[0];
      const human = this.fighters[this.humanSide];
      const res = { winner: w, winnerSide: w.side, humanWon: w === human, stats: this.stats, fighters: this.fighters };
      if (!this.training && this.cfg.mode !== 'versus2p') {
        if (res.humanWon) SC.Save.progress.wins++; else SC.Save.progress.losses++;
        SC.Save.save();
      }
      this.done = true;
      if (this.cfg.onEnd) this.cfg.onEnd(res);
    }

    clampFighters() {
      const half = SC.W / 2 / 0.78 - 70;
      this.bounds.l = Math.max(70, this.cam.x - half); this.bounds.r = Math.min(SC.STAGE_W - 70, this.cam.x + half);
      const [a, b] = this.fighters;
      const maxSep = half * 2 - 40;
      if (Math.abs(a.x - b.x) > maxSep) {
        const mid = (a.x + b.x) / 2, s = Math.sign(b.x - a.x);
        a.x = mid - s * maxSep / 2; b.x = mid + s * maxSep / 2;
      }
      for (const f of this.fighters) if (f.state !== 'finisherPose') f.x = SC.clamp(f.x, this.bounds.l, this.bounds.r);
    }

    updateCamera() {
      const [a, b] = this.fighters, c = this.cam;
      if (this.phase === 'presentation') { c.shakeX = this.fx.shakeX; c.shakeY = this.fx.shakeY; return; }   // câmera do diretor da apresentação
      let tx = (a.x + b.x) / 2, dist = Math.abs(a.x - b.x);
      let tz = SC.clamp((SC.W - 160) / (dist + 560), 0.78, 1.12);
      const airY = Math.min(a.y, b.y);
      let ty = SC.GROUND - 290 / tz - Math.max(0, (SC.GROUND - airY) - 220) * 0.5;
      let rate = 0.1;
      if (this.director && this.director.target) {
        const t = this.director.target; tx = t.x; tz = t.z; ty = t.y; rate = t.snap ? 0.2 : 0.06;
      } else if (this.phase === 'ko' && this.koVictim) { tz = 1.08; }
      else if (this.superFx && this.superFx.superPh !== 1) { tz = Math.max(tz, 1.16); ty = SC.GROUND - 290 / tz; }
      const halfW = SC.W / 2 / c.zoom;
      if (!this.director) tx = SC.clamp(tx, halfW, SC.STAGE_W - halfW);
      c.x += (tx - c.x) * rate; c.zoom += (tz - c.zoom) * rate * 0.8; c.y += (ty - c.y) * rate;
      if (!this.director) c.y = Math.min(c.y, SC.GROUND - 290 / c.zoom);
      c.shakeX = this.fx.shakeX; c.shakeY = this.fx.shakeY;
    }

    // ---------- treino ----------
    dummyInput(f) {
      const want = {}, o = this.other(f);
      if (this.dummy === 'block') want.block = true;
      if (this.dummy === 'crouch') { want.down = true; want.block = true; }
      if (this.dummy === 'jump') want.up = this.frame % 70 < 2;
      if (this.dummy === 'stand' || this.dummy === 'block') { /* parado */ }
      void o;
      f.ai.apply(want);
    }
    trainingTick() {
      for (const f of this.fighters) {
        if (f.comboHits === 0 && f.state === 'idle' && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + 12);
        f.energy = this.infiniteEnergy ? 100 : f.energy;
      }
    }

    // ---------- desenho ----------
    render(ctx) {
      const c = this.cam;
      const rot = c.rot || 0;
      if (rot) {   // inclinação cinematográfica: gira a cena em torno do centro (com folga para não mostrar bordas)
        ctx.save(); ctx.translate(SC.W / 2, SC.H / 2); ctx.rotate(rot); const k = 1 + Math.abs(rot) * 1.6; ctx.scale(k, k); ctx.translate(-SC.W / 2, -SC.H / 2);
      }
      this.stage.drawBack(ctx, c);
      ctx.save();
      const zk = c.zoom * (1 + (this.camKick || 0));   // "soco" de câmera nos impactos fortes
      ctx.translate(SC.W / 2 + c.shakeX, SC.H / 2 + c.shakeY); ctx.scale(zk, zk); ctx.translate(-c.x, -c.y);
      this.stage.drawWorld(ctx, c);
      // iluminação: luz da arena + luzes dinâmicas (js/lighting.js)
      const L = SC.Light, lvl = L.level(), lights = lvl ? L.collect(this) : [];
      L.beginFrame();
      L.cur = { lt: L.of(this.stage), lvl, lights, flash: this.stage.flashT > 0 ? this.stage.flashT / 30 : 0 };
      if (this.dim > 0.01) { ctx.fillStyle = `rgba(0,0,0,${this.dim})`; ctx.fillRect(c.x - SC.W / c.zoom, c.y - SC.H / c.zoom, SC.W * 2 / c.zoom, SC.H * 2 / c.zoom); }
      if (this.superFx && this.dim > 0.05) SC.drawSuperLines(ctx, this.superFx, c, this.frame, this.dim / 0.62);
      if (this.pres && this.pres.bd) { ctx.save(); const rs = SC.Game.renderScale; ctx.setTransform(rs, 0, 0, rs, 0, 0); this.pres.drawBackdrop(ctx); ctx.restore(); }
      const [a, b] = this.fighters;
      // reflexo dos lutadores no chão molhado/polido
      const wet = this.stage.def.wet;
      if (wet && lvl >= 1) {
        ctx.save(); ctx.beginPath(); ctx.rect(c.x - SC.W / c.zoom, SC.GROUND + 2, SC.W * 2 / c.zoom, 180); ctx.clip();
        ctx.translate(0, SC.GROUND * 2 + 6); ctx.scale(1, -1);
        for (const f of this.fighters) if (!f.offstage && !f.hidden && f.rig.img) f.rig.draw(ctx, f.x, f.y, f.facing, f.pose, f.layer, wet * Math.max(0, 1 - (SC.GROUND - f.y) / 260));
        ctx.restore();
      }
      const order = (b.state === 'attack' || b.state === 'special' || b.state === 'throw') ? [a, b] : [b, a];
      const showBoxes = SC.Save.settings.showHitboxes || (this.training && this.showBoxes);
      // imagens que ficam para trás no passo instantâneo (somem em poucos quadros)
      if (this.ghosts) for (const g of this.ghosts) {
        const k = 1 - g.t / g.life;
        g.rig.draw(ctx, g.x, g.y, g.facing, g.pose, 'energy', 0.55 * k);
        g.rig.draw(ctx, g.x, g.y, g.facing, g.pose, 'img', 0.35 * k * k);
      }
      for (const f of order) f.draw(ctx, showBoxes);
      L.cur = null;
      L.drawGlows(ctx, lights, lvl);
      if (this.director) SC.drawFinisherExtras(ctx, this.director, this);
      else SC.drawFinisherExtras(ctx, {}, this);
      SC.Combat.drawProjectiles(ctx, this);
      this.fx.draw(ctx);
      ctx.restore();
      const bdA = this.pres && this.pres.bd ? this.pres.bd.a : 0;
      if (bdA < 0.9) this.stage.drawFront(ctx, c);
      L.grade(ctx, this.stage, lvl, 0);
      if (rot) ctx.restore();
      if (this.fx.flash > 0) { ctx.globalAlpha = this.fx.flash; ctx.fillStyle = this.fx.flashColor; ctx.fillRect(0, 0, SC.W, SC.H); ctx.globalAlpha = 1; }
      if (this.phase === 'finisher') {
        const k = Math.min(1, this.director.t / 20) * 70;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SC.W, k); ctx.fillRect(0, SC.H - k, SC.W, k);
      }
      if (this.pres) this.pres.draw(ctx);
      if (this.phase !== 'finisher' && this.phase !== 'presentation') {
        if (this.hudA < 1) { ctx.save(); ctx.globalAlpha = this.hudA; ctx.translate(0, -(1 - this.hudA) * 40); this.drawHUD(ctx); ctx.restore(); }
        else this.drawHUD(ctx);
      }
      this.drawBanner(ctx);
    }

    // HUD: barras inclinadas com moldura, rastro de dano, pulso de vida baixa, energia em 4 células, combos com nível
    drawHUD(ctx) {
      const W = SC.W, barW = Math.min(520, W * 0.37), top = 24, bh = 28, sk = 14;
      const poly = (x, y, w, h, left) => {   // paralelogramo inclinado para o centro da tela
        ctx.beginPath();
        if (left) { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - sk, y + h); ctx.lineTo(x - sk, y + h); }
        else { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w + sk, y + h); ctx.lineTo(x + sk, y + h); }
        ctx.closePath();
      };
      for (let i = 0; i < 2; i++) {
        const f = this.fighters[i], left = i === 0, acc = f.boss || f.layer === 'shadow' ? '#c07bff' : f.def.colors.accent;
        // tremor da barra quando leva dano
        if (f.hudHp == null) f.hudHp = f.hp;
        if (f.hp < f.hudHp) { f.hudShake = Math.min(10, (f.hudShake || 0) + (f.hudHp - f.hp) / 20); f.hudHp = f.hp; }
        f.hudShake = (f.hudShake || 0) * 0.85; f.hudHp = Math.max(f.hudHp, f.hp);
        const shx = f.hudShake > 0.3 ? (Math.random() - 0.5) * f.hudShake : 0, shy = f.hudShake > 0.3 ? (Math.random() - 0.5) * f.hudShake * 0.6 : 0;
        ctx.save(); ctx.translate(shx, shy);
        const x = left ? 112 : W - 112 - barW;
        // retrato com moldura angular
        const px = left ? 14 : W - 14 - 86;
        ctx.save(); ctx.beginPath(); ctx.moveTo(px + (left ? 0 : 10), top - 4); ctx.lineTo(px + 86 + (left ? 0 : 0), top - 4); ctx.lineTo(px + 86 - (left ? 10 : 0), top + 86); ctx.lineTo(px, top + 86); ctx.closePath();
        ctx.fillStyle = '#05030a'; ctx.fill(); ctx.clip();
        const por = f.rig.portrait(84);
        if (!left) { ctx.translate(px + 85, top - 2); ctx.scale(-1, 1); ctx.drawImage(por, 0, 0); } else ctx.drawImage(por, px + 1, top - 2);
        ctx.restore();
        if (f.boss || f.layer === 'shadow') { ctx.fillStyle = 'rgba(60,0,90,0.55)'; ctx.fillRect(px, top - 4, 86, 90); }
        ctx.strokeStyle = acc; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px + (left ? 0 : 10), top - 4); ctx.lineTo(px + 86, top - 4); ctx.lineTo(px + 86 - (left ? 10 : 0), top + 86); ctx.lineTo(px, top + 86); ctx.closePath(); ctx.stroke();
        // vida: fundo, rastro vermelho, vida atual, brilho
        const hpK = Math.max(0, f.hp / f.maxHp);
        f.hpTrail = Math.max(f.hp, f.hpTrail - f.maxHp * 0.004);
        const trK = f.hpTrail / f.maxHp;
        poly(x - 5, top - 5, barW + 10, bh + 10, left); ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fill();
        ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2; ctx.stroke();
        ctx.save(); poly(x, top, barW, bh, left); ctx.clip();
        ctx.fillStyle = '#3a0608'; ctx.fillRect(x - sk, top, barW + sk * 2, bh);
        const fill = (k, col) => { const w = (barW + sk) * k; ctx.fillStyle = col; if (left) ctx.fillRect(x + barW - w, top, w, bh); else ctx.fillRect(x, top, w, bh); };
        fill(trK, '#d8201a');
        const low = hpK <= 0.25, pulse = low ? 0.5 + 0.5 * Math.sin(this.frame * 0.25) : 0;
        const g = ctx.createLinearGradient(0, top, 0, top + bh);
        if (!low) { g.addColorStop(0, hpK > 0.5 ? '#fff6a0' : '#ffd070'); g.addColorStop(0.5, hpK > 0.5 ? '#f2c400' : '#ff9a1a'); g.addColorStop(1, hpK > 0.5 ? '#b88a00' : '#c25a00'); }
        else { g.addColorStop(0, '#ffe0a0'); g.addColorStop(0.5, `rgb(255,${90 + pulse * 110},${20 + pulse * 30})`); g.addColorStop(1, '#a03000'); }
        fill(hpK, g);
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x - sk, top + 2, barW + sk * 2, 6);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let s2 = 1; s2 < 10; s2++) ctx.fillRect(x + barW * s2 / 10, top + bh - 7, 2, 7);   // marcas de 10%
        ctx.restore();
        const glow = SC.Light.level() > 0;
        if (low) { ctx.save(); ctx.shadowColor = '#ff2a1a'; ctx.shadowBlur = glow ? 16 * pulse : 0; poly(x - 5, top - 5, barW + 10, bh + 10, left); ctx.strokeStyle = `rgba(255,60,40,${0.4 + 0.5 * pulse})`; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
        // nome em faixa
        ctx.font = `900 22px ${FONT}`; ctx.textAlign = left ? 'left' : 'right';
        const nm = f.customLabel ? f.label : f.boss ? 'REI SOMBRA (' + f.def.name + ')' : f.label;
        const nx = left ? x - 10 : x + barW + 10;
        ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(nm, nx, top + bh + 30);
        ctx.fillStyle = f.boss || f.layer === 'shadow' ? '#e7a6ff' : '#fff'; ctx.fillText(nm, nx, top + bh + 30);
        ctx.fillStyle = acc; ctx.fillRect(left ? nx : nx - ctx.measureText(nm).width, top + bh + 35, ctx.measureText(nm).width, 3);
        // vitórias de round (losangos)
        for (let r = 0; r < this.roundsToWin; r++) {
          const cx = left ? x + barW - 14 - r * 26 : x + 14 + r * 26, cy = top + bh + 20;
          ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx, cy + 10); ctx.lineTo(cx - 9, cy); ctx.closePath();
          ctx.fillStyle = r < f.roundWins ? '#ffd34d' : 'rgba(0,0,0,0.65)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        }
        // energia: 4 células (cada uma = 25%), célula cheia acende
        const ew = barW * 0.6, ex = left ? x + barW - ew - 40 : x + 40, ey = top + bh + 46, cw = ew / 4, eh = 13;
        const ek = f.energy / 100, lvl = Math.floor(f.energy / 25);
        for (let c = 0; c < 4; c++) {
          const ci = left ? 3 - c : c, cx0 = ex + ci * cw + 3;
          const k = SC.clamp(ek * 4 - c, 0, 1);
          ctx.save(); poly(cx0, ey, cw - 6, eh, left); ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fill(); ctx.clip();
          if (k > 0) {
            const eg = ctx.createLinearGradient(0, ey, 0, ey + eh); eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.4, f.def.colors.energy); eg.addColorStop(1, SC.hexA(f.def.colors.energy, 0.6));
            ctx.fillStyle = eg; ctx.globalAlpha = k >= 1 ? 1 : 0.55;
            if (left) ctx.fillRect(cx0 + (cw - 6) * (1 - k) - sk, ey, (cw - 6) * k + sk, eh); else ctx.fillRect(cx0, ey, (cw - 6) * k + sk, eh);
          }
          ctx.restore();
          if (k >= 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = f.def.colors.energy; ctx.shadowBlur = !glow ? 0 : f.energy >= 100 ? 10 + 6 * Math.sin(this.frame * 0.2) : 6; poly(cx0, ey, cw - 6, eh, left); ctx.strokeStyle = SC.hexA(f.def.colors.energy, 0.8); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); }
        }
        ctx.font = `900 20px ${FONT}`; ctx.textAlign = 'center'; const lx = left ? ex - 18 : ex + ew + 18;
        ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(lvl, lx, ey + 13); ctx.fillStyle = lvl ? '#cfe8ff' : '#556'; ctx.fillText(lvl, lx, ey + 13);
        ctx.restore();
        // combo: entra deslizando, nível por quantidade de golpes
        const cb = this.combo[i];
        if (cb && cb.hits >= 2) {
          const k = Math.min(1, cb.t / 12), cx = (left ? 30 : W - 30) + (left ? -1 : 1) * (1 - k) * 160, cy = SC.H * 0.38;
          const rank = cb.hits >= 12 ? ['LENDÁRIO', '#ff4af0'] : cb.hits >= 8 ? ['BRUTAL', '#ff4a3a'] : cb.hits >= 5 ? ['INCRÍVEL', '#ffa53a'] : cb.hits >= 3 ? ['ÓTIMO', '#7ad0ff'] : ['BOM', '#9effa0'];
          ctx.save(); ctx.globalAlpha = k; ctx.textAlign = left ? 'left' : 'right';
          const pop = 1 + Math.max(0, 0.35 - (90 - cb.t) * 0.05);   // "salta" a cada golpe novo
          ctx.translate(cx, cy); ctx.scale(pop, pop);
          ctx.font = `900 ${60 + Math.min(cb.hits, 12) * 2}px ${FONT}`; ctx.lineWidth = 8; ctx.strokeStyle = '#000';
          ctx.strokeText(cb.hits, 0, 0); const g2 = ctx.createLinearGradient(0, -60, 0, 0); g2.addColorStop(0, '#fff6b0'); g2.addColorStop(1, '#ffb020'); ctx.fillStyle = g2; ctx.fillText(cb.hits, 0, 0);
          const nw = ctx.measureText(cb.hits).width;
          ctx.font = `900 26px ${FONT}`; ctx.lineWidth = 5; const gx = left ? nw + 10 : -nw - 10;
          ctx.strokeText('GOLPES', gx, -6); ctx.fillStyle = '#fff'; ctx.fillText('GOLPES', gx, -6);
          ctx.font = `900 30px ${FONT}`; ctx.strokeText(rank[0], 0, 36); ctx.fillStyle = rank[1]; ctx.fillText(rank[0], 0, 36);
          ctx.font = `900 20px ${FONT}`; ctx.strokeText(cb.dmg + ' DE DANO', 0, 62); ctx.fillStyle = '#fff'; ctx.fillText(cb.dmg + ' DE DANO', 0, 62);
          const mul = Math.max(0.35, 1 - cb.hits * 0.1), mt = 'DANO x' + mul.toFixed(1).replace('.', ',');
          ctx.font = `900 17px ${FONT}`; ctx.strokeText(mt, 0, 84); ctx.fillStyle = '#ff9b6b'; ctx.fillText(mt, 0, 84);
          ctx.restore();
        }
      }
      // cronômetro em escudo
      const tx = W / 2;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(tx - 56, top - 8); ctx.lineTo(tx + 56, top - 8); ctx.lineTo(tx + 46, top + 52); ctx.lineTo(tx, top + 70); ctx.lineTo(tx - 46, top + 52); ctx.closePath();
      const tg = ctx.createLinearGradient(0, top - 8, 0, top + 70); tg.addColorStop(0, '#2a1a3a'); tg.addColorStop(1, '#07040c');
      ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = `900 48px ${FONT}`; ctx.textAlign = 'center';
      const secs = this.timer === Infinity ? '∞' : Math.ceil(this.timer / 60);
      const hurry = this.timer !== Infinity && this.timer < 600;
      ctx.fillStyle = hurry && this.frame % 30 < 15 ? '#ff4a3a' : '#fff';
      ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(secs, tx, top + 42); ctx.fillText(secs, tx, top + 42);
      ctx.restore();
      if (this.cfg.label) { ctx.font = `900 16px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(this.cfg.label, tx, top + 92); ctx.fillStyle = '#ffd34d'; ctx.fillText(this.cfg.label, tx, top + 92); }
      if (this.training) this.drawTrainingInfo(ctx);
    }
    drawTrainingInfo(ctx) {
      const p = this.fighters[1], h = this.fighters[0];
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(SC.W / 2 - 210, 118, 420, 60);
      ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
      const c = this.combo[0];
      ctx.fillText(`COMBO: ${c ? c.hits : 0} golpes · ${c ? c.dmg : 0} dano · recorde ${this.stats.maxCombo}`, SC.W / 2, 142);
      ctx.fillStyle = '#9fd8ff';
      ctx.fillText(`Boneco: ${{ stand: 'parado', block: 'defendendo', crouch: 'agachado defendendo', jump: 'pulando', cpu: 'CPU' }[this.dummy]} · Estado: ${h.state}`, SC.W / 2, 166);
      void p;
    }
    drawBanner(ctx) {
      const b = this.banner; if (!b) return;
      const k = b.t / b.dur, inK = Math.min(1, b.t / 8), outK = k > 0.85 ? (1 - k) / 0.15 : 1;
      const s = b.size * (1 + (1 - inK) * 0.6);
      ctx.save(); ctx.globalAlpha = Math.max(0, outK); ctx.textAlign = 'center';
      ctx.font = `900 ${s}px ${FONT}`;
      const y = SC.H * (b.y || 0.45);
      ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.strokeText(b.text, SC.W / 2, y);
      const g = ctx.createLinearGradient(0, y - s, 0, y); g.addColorStop(0, '#fff'); g.addColorStop(0.5, b.color); g.addColorStop(1, '#7a1a00');
      ctx.fillStyle = g; ctx.fillText(b.text, SC.W / 2, y);
      if (b.sub) { ctx.font = `900 ${s * 0.38}px ${FONT}`; ctx.lineWidth = 6; ctx.strokeText(b.sub, SC.W / 2, y + s * 0.55); ctx.fillStyle = '#fff'; ctx.fillText(b.sub, SC.W / 2, y + s * 0.55); }
      ctx.restore();
    }
  }
  SC.Match = Match;

  // ================= GERENCIADOR DO JOGO =================
  const Game = SC.Game = {
    canvas: null, ctx: null, scene: 'loading', match: null, paused: false, acc: 0, last: 0,
    quality: 'high', fps: 60, fpsAcc: 0, fpsN: 0, menuStage: null, menuT: 0, hype: false,

    init() {
      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.resize();
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { if (this.scene === 'fight' && !this.paused) SC.Menus.pause(); SC.Audio.suspend(); SC.Input.releaseAll(); SC.Save.save(); }
        else SC.Audio.resume();
      });
      window.addEventListener('pagehide', () => SC.Save.save());
      this.applyQuality();
      requestAnimationFrame((t) => this.loop(t));
    },
    applyQuality() {
      const q = SC.Save.settings.quality;
      if (q === 'auto') {
        const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
        this.quality = mem <= 2 || cores <= 4 ? 'medium' : 'high';
      } else this.quality = q;
      this.resize();
    },
    resize() {
      const vw = window.innerWidth, vh = window.innerHeight;
      const aspect = SC.clamp(vw / vh, 1.25, 2.4);
      SC.W = Math.round(720 * aspect);
      const maxDpr = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const scale = Math.min(vw / SC.W, vh / SC.H);
      this.canvas.width = Math.round(SC.W * scale * dpr);
      this.canvas.height = Math.round(SC.H * scale * dpr);
      this.canvas.style.width = Math.round(SC.W * scale) + 'px';
      this.canvas.style.height = Math.round(SC.H * scale) + 'px';
      this.renderScale = scale * dpr;
      document.body.classList.toggle('portrait', vh > vw);
    },

    loop(t) {
      requestAnimationFrame((tt) => this.loop(tt));
      const dt = Math.min(100, t - (this.last || t)); this.last = t;
      this.fpsAcc += dt; this.fpsN++;
      if (this.fpsAcc > 2000) { this.fps = 1000 * this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; this.autoTune(); }
      if (!this.paused) {
        this.acc += dt;
        let steps = 0;
        while (this.acc >= SC.STEP && steps < 4) { this.step(); this.acc -= SC.STEP; steps++; }
        if (steps === 4) this.acc = 0;
      }
      this.render();
    },
    autoTune() {
      if (SC.Save.settings.quality !== 'auto' || this.scene !== 'fight') return;
      if (this.fps < 40 && this.quality === 'low' && SC.Light.cap > 0) { SC.Light.cap--; return; }
      if (this.fps < 45 && this.quality !== 'low') { this.quality = this.quality === 'high' ? 'medium' : 'low'; this.resize(); if (this.match) this.match.fx.setQuality(this.quality); }
    },
    step() {
      SC.Input.update();
      if (this.scene === 'fight' && this.match && !this.match.done) this.match.update();
      else if (this.scene === 'menu' && this.menuStage) { this.menuStage.update(); this.menuT++; }
      if (this.scene === 'cinematic' && SC.Cinematic.active) SC.Cinematic.update();
      if (this.scene === 'cutscene' && SC.Cutscene.active) SC.Cutscene.update();
      if (SC.Menus.preview) SC.Menus.preview.update();
    },
    render() {
      const ctx = this.ctx;
      ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
      ctx.imageSmoothingEnabled = true;
      if (this.scene === 'fight' && this.match) this.match.render(ctx);
      else if (this.scene === 'cinematic') SC.Cinematic.render(ctx);
      else if (this.scene === 'cutscene') SC.Cutscene.render(ctx);
      else this.renderMenuBg(ctx);
    },
    renderMenuBg(ctx) {
      if (!this.menuStage) { ctx.fillStyle = '#0b0610'; ctx.fillRect(0, 0, SC.W, SC.H); return; }
      const t = this.menuT;
      const cam = { x: SC.STAGE_W / 2 + Math.sin(t * 0.002) * 300, y: SC.GROUND - 290 / 0.85, zoom: 0.85, shakeX: 0, shakeY: 0 };
      this.menuStage.drawBack(ctx, cam);
      ctx.save(); ctx.translate(SC.W / 2, SC.H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
      this.menuStage.drawWorld(ctx, cam); ctx.restore();
      this.menuStage.drawFront(ctx, cam);
      ctx.fillStyle = 'rgba(8,4,14,0.55)'; ctx.fillRect(0, 0, SC.W, SC.H);
    },
    setMenuStage(i) { this.menuStage = SC.getStage(i, 'low'); },

    startMatch(cfg) {
      if (SC.MenuVideo) SC.MenuVideo.hide();   // vídeo do menu não roda durante a luta
      SC.Input.twoPlayers = cfg.mode === 'versus2p';
      this.match = new SC.Match(cfg);
      this.scene = 'fight'; this.paused = false;
      SC.Menus.showFightUI(true);
      SC.Audio.playMusic(cfg.music || SC.STAGES[cfg.stage].music);
      SC.Audio.sfx('crowd');
    },
    quitMatch() {
      this.match = null; this.scene = 'menu'; this.paused = false;
      SC.Menus.showFightUI(false);
    },
  };
})(window.SC);
