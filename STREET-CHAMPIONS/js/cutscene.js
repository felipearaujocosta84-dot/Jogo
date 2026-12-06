/* STREET CHAMPIONS — motor de cutscenes 2D (reutilizável por todos os capítulos).
   Uma cena é uma lista de comandos executados em ordem. Os atores são os próprios lutadores, desenhados com os
   QUADROS ORIGINAIS das folhas (sem esticar), dentro de uma arena real, com câmera, luz, sombras, clima e partículas.

   Comandos (arrays: [nome, ...argumentos]):
     ['bg', arena, { weather: 'rain'|'snow'|'embers'|'fog'|'petals'|'ash', dark: 0..1, tint: cor }]
     ['actor', nome, idLutador, x, { facing, mood, shadow: true (versão sombra), alpha, look: id (Rei Sombra copiando) }]
     ['walk', nome, x, { run, wait }]          anda/corre até x com o ciclo de andar/correr desenhado
     ['face', nome, 1|-1|outroAtor]           vira para o lado / para outro ator
     ['mood', nome, humor]                      calm, angry, happy, sad, shock, power, think, bow, ready
     ['say', nome, texto, { mood, cam }]        fala com legenda, gestos de cabeça/corpo, câmera alternando quem fala
     ['caption', texto]                         narração em tela de cinema
     ['cam', modo, { on, with, dur, cut, x, z }] wide, two, medium, close, hands, feet, ots, low, pan, establish, follow
     ['attack', nome, golpe, { target, wait }]  executa o golpe com os quadros do golpe (LP, HP, LK, HK, sp_neutral...)
     ['hit', nome, { by, heavy }] · ['fall', nome] · ['rise', nome] · ['jump', nome, x] · ['dash', nome, x]
     ['fx', tipo, { on, x, y, color, ... }]   flash, shake, lightning, smoke, burst, aura, portal, explosion,
                                               shockwave, quake, sprite, sfx, sparks
     ['shadowify', nome] / ['restore', nome] / ['vanish', nome] / ['appear', nome]
     ['light', { dark, spot, tint }] · ['weather', tipo] · ['music', trilha] · ['title', texto, sub] · ['wait', quadros]
     ['fade', 'out'|'in'] · ['cut'] (corte seco com quadro preto) */
'use strict';
(function (SC) {
  const FONT = "Impact, 'Arial Black', sans-serif";
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

  // ---------------- ator ----------------
  class Actor {
    constructor(sc, name, id, x, o = {}) {
      this.sc = sc; this.name = name;
      const look = o.look || (id === 'boss' ? 'kairo' : id);
      this.def = SC.fighterById(look); this.rig = SC.rigs[look]; this.id = id;
      this.boss = id === 'boss' || !!o.boss;
      this.display = o.label || (this.boss ? 'REI SOMBRA' : this.def.name);
      this.color = this.boss ? '#d68cff' : this.def.colors.accent;
      this.x = x; this.y = SC.GROUND; this.facing = o.facing || 1;
      this.layer = o.shadow || this.boss ? 'shadow' : 'img';
      this.alpha = o.alpha == null ? 1 : o.alpha; this.alphaT = this.alpha;
      this.scale = o.scale || 1;   // escala UNIFORME (mantém as proporções), usada só para o Rei Sombra gigante
      this.t = SC.randi(0, 60); this.mood = o.mood || 'calm'; this.setMood(this.mood);
      this.pose = SC.Anim.base(); this.hidden = false; this.offstage = false;
      this.ox = 0; this.oy = 0; this.rot = 0; this.white = 0; this.aura = null; this.talk = 0; this.gest = null;
      this.H = this.def.rig.bodyH;
    }
    frames(name) { const a = this.rig.anim(name); return a ? a.f : this.rig.anim('idle').f; }
    cine(k) { return (this.def.cine && this.def.cine[k]) || null; }
    // humor → quadros desenhados do próprio lutador (expressões e posturas que existem nas folhas)
    setMood(m) {
      this.mood = m; const C = this.def.cine || {};
      const has = (n) => this.rig.has(n);
      let f = null, fps = 2;
      switch (m) {
        case 'angry': f = has('intro') ? this.frames('intro') : (C.present || null); break;
        case 'happy': f = this.frames('victory'); fps = 1.5; break;
        case 'sad': case 'bow': f = this.frames(has('defeat') ? 'defeat' : 'crouch').slice(0, 1); break;
        case 'shock': f = this.frames('hit').slice(0, 1); break;
        case 'power': f = (C.act && C.act.f.slice(-2)) || this.frames('sp_neutral'); fps = 3; break;
        case 'ready': f = this.frames(has('intro') ? 'intro' : 'idle'); break;
        case 'think': f = C.hands || C.present || null; fps = 1; break;
        case 'down': f = this.frames(has('knockdown') ? 'knockdown' : 'hit').slice(0, 1); break;
        default: f = C.present || null;
      }
      if (!f || !f.length) f = this.frames('idle');
      this.loopF = f.filter((x) => this.rig.frame(x)); this.loopFps = fps;
      if (m === 'down' && !this.rig.has('knockdown')) { this.lie = 1; } else this.lie = 0;
      if (m === 'shock') this.gesture('shock'); if (m === 'angry') this.gesture('angry'); if (m === 'happy') this.gesture('laugh');
      if (m === 'bow') this.gesture('bow');
    }
    gesture(g) { this.gest = { g, t: 0 }; }
    play(frames, dur, onImpact, hitIdx) { this.once = { f: frames, dur, t: 0, onImpact, hit: hitIdx == null ? Math.floor(frames.length / 2) : hitIdx, fired: false }; }
    get busy() { return !!(this.once || this.walk || this.jumpS); }

    update() {
      this.t++;
      this.alpha += (this.alphaT - this.alpha) * 0.08;
      if (this.white > 0) this.white -= 0.06;
      if (this.aura && this.aura.dur && --this.aura.dur <= 0) this.aura = null;
      if (this.shadowK != null) { this.shadowK = Math.min(1, this.shadowK + 0.02); if (this.shadowK >= 1) { this.layer = this.toLayer; this.shadowK = null; } }
      const sc = this.sc;
      // andar / correr até o alvo
      if (this.walk) {
        const w = this.walk, d = w.x - this.x, sp = w.run ? 9 : 3.6;
        this.facing = d > 0 ? 1 : -1;
        if (Math.abs(d) <= sp) { this.x = w.x; this.walk = null; if (w.face) this.facing = w.face; }
        else {
          this.x += Math.sign(d) * sp; w.ph += sp * (w.run ? 0.036 : 0.042);
          if (Math.floor(w.ph / Math.PI) !== w.step) { w.step = Math.floor(w.ph / Math.PI); SC.Audio.sfx('step'); if (w.run) sc.fx.dust(this.x - this.facing * 20, SC.GROUND, 1, -this.facing); }
        }
      }
      if (this.jumpS) {
        const j = this.jumpS; j.t++; const k = Math.min(1, j.t / j.dur);
        this.x = lerp(j.x0, j.x1, k); this.y = SC.GROUND - Math.sin(k * Math.PI) * j.h;
        if (k >= 1) { this.jumpS = null; this.y = SC.GROUND; sc.fx.dust(this.x, SC.GROUND, 6); SC.Audio.sfx('land'); }
      }
      if (this.once) {
        const o = this.once; o.t++;
        const i = Math.min(o.f.length - 1, Math.floor(o.t / o.dur * o.f.length));
        if (!o.fired && i >= o.hit) { o.fired = true; if (o.onImpact) o.onImpact(); }
        if (o.t >= o.dur) this.once = null;
      }
      // gestos de cabeça e corpo (movimento do corpo inteiro sobre os quadros desenhados)
      let ox = 0, oy = 0, rot = 0;
      const br = Math.sin(this.t * 0.07);
      oy = -1.6 * (0.5 + 0.5 * br);
      if (this.talk > 0) { this.talk--; oy -= Math.abs(Math.sin(this.t * 0.42)) * 3; rot += Math.sin(this.t * 0.16) * 0.012; }
      if (this.gest) {
        const g = this.gest, t = ++g.t, d = Math.max(0, 1 - t / 40);
        switch (g.g) {
          case 'nod': rot += Math.sin(t * 0.4) * 0.035 * d; break;
          case 'shake': ox += Math.sin(t * 0.7) * 6 * d; break;
          case 'angry': ox += this.facing * 8 * d; rot += this.facing * 0.03 * d; oy -= Math.abs(Math.sin(t * 0.8)) * 3 * d; break;
          case 'laugh': oy -= Math.abs(Math.sin(t * 0.5)) * 6 * d; break;
          case 'shock': ox -= this.facing * 18 * Math.min(1, t / 6) * d; rot -= this.facing * 0.05 * d; break;
          case 'bow': rot += this.facing * 0.12 * Math.sin(Math.min(1, t / 40) * Math.PI); break;
          case 'power': ox += Math.sin(t * 1.6) * 1.5; break;
        }
        if (t > 60) this.gest = null;
      }
      if (this.hitK > 0) { this.hitK--; ox -= this.facing * 26 * Math.sin(this.hitK / 18 * Math.PI) ; rot -= this.facing * 0.06 * (this.hitK / 18); }
      this.ox = lerp(this.ox, ox, 0.35); this.oy = lerp(this.oy, oy, 0.35); this.rot = lerp(this.rot, rot, 0.35);
    }
    frame() {
      if (this.once) { const o = this.once; return o.f[Math.min(o.f.length - 1, Math.floor(o.t / o.dur * o.f.length))]; }
      if (this.jumpS) { const J = this.frames('jump'); return J[this.jumpS.t < this.jumpS.dur / 2 ? 0 : J.length - 1]; }
      if (this.walk) {
        const an = this.walk.run && this.rig.has('run') ? this.rig.anim('run') : this.rig.anim('walk'), n = an.f.length;
        return an.f[Math.floor(this.walk.ph / (Math.PI * 2) * n * (n > 2 ? 1 : 2)) % n];
      }
      const L = this.loopF; return L[Math.floor(this.t * this.loopFps / 60) % L.length];
    }
    buildPose() {
      const P = this.pose; Object.assign(P, SC.Anim.base());
      P.fr = this.frame(); P.ox = this.ox; P.oy = this.oy; P.rot = this.rot; P.alpha = this.alpha;
      if (this.lie) { P.rot = -Math.PI / 2; P.pivot = 'center'; P.oy = this.rig.drawH * 0.5 - this.rig.bodyW * 0.55; }
      if (this.scale !== 1) { P.sx = P.sy = this.scale; }
      return P;
    }
    draw(ctx, lt, lvl) {
      if (this.alpha <= 0.01 || !this.rig.img) return;
      const P = this.buildPose();
      SC.Light.shadow(ctx, this, lt, lvl);
      if (this.aura || this.boss) {
        const col = this.aura ? this.aura.color : '#b04aff', k = 0.3 + 0.12 * Math.sin(this.t * 0.15);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        this.rig.draw(ctx, this.x + Math.sin(this.t * 0.3) * 3, this.y, this.facing, Object.assign({}, P, { sx: P.sx * 1.04, sy: P.sy * 1.03 }), 'energy', k * this.alpha);
        ctx.restore();
        if (this.t % 3 === 0) this.sc.fx.spawn({ type: this.boss ? 'smoke' : 'orb', x: this.x + SC.rand(-50, 50), y: this.y - SC.rand(20, this.H * this.scale), vy: -SC.rand(0.5, 1.5), life: 40, size: this.boss ? SC.rand(10, 20) : SC.rand(2, 4), grow: 0.2, color: this.boss ? 'rgba(40,0,60,1)' : col, additive: !this.boss, alpha: 0.5 });
      }
      if (this.shadowK != null) {   // transição para sombra (capturado) ou de volta
        this.rig.draw(ctx, this.x, this.y, this.facing, P, this.fromLayer, 1 - this.shadowK);
        this.rig.draw(ctx, this.x, this.y, this.facing, P, this.toLayer, this.shadowK);
      } else if (this.layer === 'img' && this.alpha > 0.98) SC.Light.drawLit(ctx, this.rig, this.x, this.y, this.facing, P, lt, lvl, null, 0);
      else this.rig.draw(ctx, this.x, this.y, this.facing, P, this.layer, this.alpha);
      if (this.white > 0) this.rig.draw(ctx, this.x, this.y, this.facing, P, 'white', Math.min(1, this.white));
    }
    head() { const fr = this.rig.frame(this.pose.fr || this.frame()); return this.y - fr.h * this.rig.S * this.scale * 0.88; }
  }

  // ---------------- player ----------------
  const CS = SC.Cutscene = {
    active: false,

    play(script, opts = {}) {
      const ids = new Set();
      for (const c of script) if (c[0] === 'actor') { ids.add(c[2] === 'boss' ? (c[4] && c[4].look) || 'kairo' : (c[4] && c[4].look) || c[2]); }
      SC.withFighters([...ids], () => this.start(script, opts));
    },

    start(script, opts) {
      if (SC.MenuVideo) SC.MenuVideo.hide();
      this.script = script; this.pc = 0; this.opts = opts; this.onDone = opts.onDone;
      this.actors = {}; this.order = []; this.t = 0; this.wait = 0; this.block = null;
      this.cam = { x: SC.STAGE_W / 2, y: SC.GROUND - 300, zoom: 1, rot: 0, shakeX: 0, shakeY: 0 };
      this.camT = null; this.follow = null;
      this.fx = new SC.Effects(); this.fx.setQuality(SC.Game.quality);
      this.spriteFx = []; this.projectiles = []; this.hazards = []; this.frame = 0;
      this.dark = 0; this.darkT = 0; this.spot = null; this.tint = null; this.weather = null; this.portals = [];
      this.dlg = null; this.caption = null; this.title = null; this.fadeA = 1; this.fadeT = 0; this.bars = 1; this.lastSpeaker = null;
      this.setStage(opts.stage || 0);
      if (opts.music) SC.Audio.playMusic(opts.music);
      this.active = true; SC.Game.scene = 'cutscene';
      const ui = document.getElementById('ui'); ui.innerHTML = ''; ui.className = '';
      const tap = document.createElement('div'); tap.className = 'cine-tap';
      tap.onclick = () => this.tap();
      const skip = document.createElement('button'); skip.className = 'btn small skip'; skip.textContent = 'PULAR CENA ▶▶';
      skip.onclick = (e) => { e.stopPropagation(); this.finish(); };
      tap.appendChild(skip); ui.appendChild(tap);
      this.run();
    },
    setStage(i) { this.stageIdx = i; this.stage = SC.getStage(i, SC.Game.quality === 'low' ? 'low' : 'medium'); },

    finish() {
      if (!this.active) return;
      this.active = false; SC.Audio.stopLine && SC.Audio.stopLine();
      SC.Game.scene = 'menu'; document.getElementById('ui').innerHTML = '';
      const cb = this.onDone; this.onDone = null; if (cb) cb();
    },

    tap() {
      const b = this.block;
      if (!b) return;
      if ((b.type === 'say' || b.type === 'caption') && b.chars < b.text.length) { b.chars = b.text.length; return; }
      if (b.type === 'say' || b.type === 'caption') { b.done = true; SC.Audio.sfx('menuMove'); }
    },

    A(n) { return this.actors[n]; },

    // executa comandos até encontrar um que bloqueia
    run() {
      while (this.active && !this.block && this.pc < this.script.length) {
        const c = this.script[this.pc++];
        try { this.exec(c); } catch (e) { console.warn('cutscene', c, e); }
      }
      if (this.active && !this.block && this.pc >= this.script.length) {
        this.block = { type: 'end', t: 0 };
      }
    },

    exec(c) {
      const [op, a, b, d] = c, o = c[c.length - 1] && typeof c[c.length - 1] === 'object' && !Array.isArray(c[c.length - 1]) ? c[c.length - 1] : {};
      switch (op) {
        case 'bg': this.setStage(a); if (b && b.weather) this.weather = b.weather; if (b && b.dark != null) this.dark = this.darkT = b.dark; if (b && b.tint) this.tint = b.tint; break;
        case 'actor': { const ac = new Actor(this, a, b, d, o); this.actors[a] = ac; this.order.push(ac); break; }
        case 'clear': this.actors = {}; this.order = []; this.portals = []; this.lastSpeaker = null; this.spriteFx = []; break;
        case 'remove': { const ac = this.A(a); if (ac) { this.order.splice(this.order.indexOf(ac), 1); delete this.actors[a]; } break; }
        case 'walk': { const ac = this.A(a); ac.walk = { x: b, run: !!o.run, ph: 0, step: 0, face: o.face }; if (o.wait) this.block = { type: 'until', fn: () => !ac.walk }; break; }
        case 'face': { const ac = this.A(a); ac.facing = typeof b === 'string' ? (this.A(b).x > ac.x ? 1 : -1) : b; break; }
        case 'mood': this.A(a).setMood(b); break;
        case 'gesture': this.A(a).gesture(b); break;
        case 'say': this.say(a, b, o); break;
        case 'caption': this.block = { type: 'caption', text: a, chars: 0, t: 0 }; SC.Audio.sfx('whoosh', { pitch: 0.5 }); break;
        case 'cam': this.camera(a, o); if (o.wait) this.block = { type: 'wait', n: o.dur || 40 }; break;
        case 'wait': this.block = { type: 'wait', n: a }; break;
        case 'title': this.title = { text: a, sub: b || '', t: 0 }; SC.Audio.sfx('gong'); break;
        case 'music': SC.Audio.playMusic(a); break;
        case 'weather': this.weather = a; break;
        case 'light': if (a.dark != null) this.darkT = a.dark; if ('spot' in a) this.spot = a.spot; if ('tint' in a) this.tint = a.tint; break;
        case 'fade': this.fadeT = a === 'out' ? 1 : 0; this.block = { type: 'until', fn: () => Math.abs(this.fadeA - this.fadeT) < 0.02 }; break;
        case 'cut': this.fx.screenFlash('#000', 1); break;
        case 'attack': this.attack(a, b, o); break;
        case 'hit': this.hit(this.A(a), o); break;
        case 'fall': { const ac = this.A(a); ac.setMood('down'); this.fx.dust(ac.x, SC.GROUND, 12); this.fx.addShake(8); SC.Audio.sfx('land'); SC.Audio.voice('ko', ac.def.voicePitch); break; }
        case 'rise': { const ac = this.A(a); ac.play(this.A(a).frames('getup'), 30); ac.setMood(o.mood || 'calm'); break; }
        case 'jump': { const ac = this.A(a); ac.jumpS = { x0: ac.x, x1: b, t: 0, dur: o.dur || 40, h: o.h || 220 }; ac.facing = b > ac.x ? 1 : -1; SC.Audio.sfx('whoosh'); if (o.wait !== false) this.block = { type: 'until', fn: () => !ac.jumpS }; break; }
        case 'dash': { const ac = this.A(a); ac.walk = { x: b, run: true, ph: 0, step: 0 }; this.fx.dust(ac.x, SC.GROUND, 6, -ac.facing); SC.Audio.sfx('whoosh'); if (o.wait) this.block = { type: 'until', fn: () => !ac.walk }; break; }
        case 'shadowify': case 'restore': {
          const ac = this.A(a); ac.fromLayer = ac.layer; ac.toLayer = op === 'shadowify' ? 'shadow' : 'img'; ac.shadowK = 0;
          if (op === 'shadowify') { this.fx.smoke(ac.x, ac.y - ac.H * 0.5, 18, 'rgba(30,0,50,1)', 40); SC.Audio.sfx('portal'); }
          else { this.fx.energyBurst(ac.x, ac.y - ac.H * 0.5, '#ffffff', 26, 9); this.fx.screenFlash('#ffffff', 0.6); SC.Audio.sfx('twinkle'); }
          break;
        }
        case 'vanish': { const ac = this.A(a); ac.alphaT = 0; this.fx.smoke(ac.x, ac.y - ac.H * 0.5, 14, o.color || 'rgba(30,10,50,1)', 34); SC.Audio.sfx('teleport'); break; }
        case 'appear': { const ac = this.A(a); ac.alphaT = 1; if (o.fast) ac.alpha = 1; this.fx.smoke(ac.x, ac.y - ac.H * 0.5, 14, o.color || 'rgba(30,10,50,1)', 34); SC.Audio.sfx('teleport'); break; }
        case 'fx': this.effect(a, o); break;
        case 'sfx': SC.Audio.sfx(a, o); break;
        default: break;
      }
    },

    say(name, text, o) {
      const ac = this.A(name);
      if (o.mood) ac.setMood(o.mood);
      else if (ac.mood !== 'calm' && !['angry', 'sad', 'shock', 'happy', 'power', 'think', 'bow', 'down'].includes(ac.mood)) ac.setMood('calm');
      if (o.gesture) ac.gesture(o.gesture); else if (!ac.gest) ac.gesture(SC.pick(['nod', 'nod', 'shake', null]) || 'nod');
      // câmera: plano e contraplano (sobre o ombro) entre quem fala e quem escuta
      if (o.cam !== false && !this.holdCam) {
        const others = this.order.filter((x) => x !== ac && x.alpha > 0.3);
        const other = others.sort((p, q) => Math.abs(p.x - ac.x) - Math.abs(q.x - ac.x))[0];
        if (typeof o.cam === 'string') this.camera(o.cam, { on: name, with: other && other.name });
        else if (this.lastSpeaker !== name) this.camera(other && Math.abs(other.x - ac.x) < 700 ? 'ots' : 'medium', { on: name, with: other && other.name, dur: 26 });
      }
      this.lastSpeaker = name;
      for (const x of this.order) x.talk = 0;
      this.block = { type: 'say', who: ac, text, chars: 0, t: 0 };
      SC.Audio.line && SC.Audio.line(ac.def.id, text, ac.boss ? 0.55 : ac.def.voicePitch);
    },

    attack(name, mv, o) {
      const ac = this.A(name), tg = o.target ? this.A(o.target) : null;
      const an = ac.rig.anim(mv) || ac.rig.anim('HP'), hit = an.hit != null ? an.hit : Math.floor(an.f.length / 2);
      const dur = o.dur || (mv.startsWith('sp_') ? 34 : mv[1] === 'K' || mv === 'HK' ? 26 : 20);
      if (tg) ac.facing = tg.x > ac.x ? 1 : -1;
      if (mv.startsWith('sp_')) { ac.aura = { color: ac.def.colors.energy, dur: dur + 10 }; SC.Audio.sfx('charge'); }
      SC.Audio.voice('attack', ac.def.voicePitch);
      ac.play(an.f, dur, () => {
        const fr = ac.frame(), tp = ac.rig.tip(ac.x, ac.y, ac.facing, Object.assign(ac.buildPose(), { fr }));
        this.fx.swipe(ac.x - ac.facing * 30, ac.y - ac.H * 0.6, tp[0], tp[1], 18, mv.startsWith('sp_') ? ac.def.colors.energy : '#ffffff');
        SC.Audio.sfx(mv.startsWith('sp_') ? 'energy' : 'whooshHeavy');
        if (mv.startsWith('sp_')) this.fx.energyBurst(tp[0], tp[1], ac.def.colors.energy, 20, 9);
        if (tg) this.hit(tg, { by: name, heavy: mv[0] === 'H' || mv.startsWith('sp_'), x: tp[0], y: tp[1] });
      }, hit);
      if (o.wait !== false) this.block = { type: 'until', fn: () => !ac.once };
    },
    hit(ac, o) {
      const by = o.by ? this.A(o.by) : null;
      if (by) ac.facing = by.x > ac.x ? 1 : -1;
      ac.setMood('shock'); ac.hitK = 18; ac.white = 0.9;
      const x = o.x != null ? o.x : ac.x - ac.facing * 10, y = o.y != null ? o.y : ac.y - ac.H * 0.6;
      this.fx.hitSpark(x, y, -ac.facing, o.heavy ? 1.6 : 1, by ? by.def.colors.energy : '#ffe27a');
      this.fx.addShake(o.heavy ? 12 : 6); this.camKick = o.heavy ? 0.05 : 0.025;
      SC.Audio.sfx(o.heavy ? 'heavy' : 'punch'); SC.Audio.voice('hurt', ac.def.voicePitch);
      this.stage.react && o.heavy && this.stage.react(ac.x, 0.7);
      setTimeout(() => { if (ac.mood === 'shock') ac.setMood(o.after || 'calm'); }, 700);
    },

    effect(type, o) {
      const ac = o.on ? this.A(o.on) : null;
      const x = o.x != null ? o.x : ac ? ac.x : this.cam.x, y = o.y != null ? o.y : ac ? ac.y - ac.H * (o.h || 0.55) : SC.GROUND - 200;
      const col = o.color || (ac ? ac.def.colors.energy : '#ffffff');
      switch (type) {
        case 'flash': this.fx.screenFlash(o.color || '#ffffff', o.v || 0.8); break;
        case 'shake': this.fx.addShake(o.v || 12); break;
        case 'lightning':
          this.fx.lightning(x + SC.rand(-40, 40), SC.GROUND - 1000, x, SC.GROUND - (o.ground ? 0 : 200), '#e8ddff', 18, 9);
          this.fx.lightning(x, SC.GROUND - 1000, x + SC.rand(-30, 30), SC.GROUND - 100, '#ffffff', 12, 4);
          this.fx.screenFlash('#efe6ff', 0.85); this.fx.addShake(10); this.stage.flashT = 18; SC.Audio.sfx('thunder'); break;
        case 'smoke': this.fx.smoke(x, y, o.n || 14, o.color || 'rgba(40,20,60,1)', o.size || 32); break;
        case 'burst': this.fx.energyBurst(x, y, col, o.n || 24, o.speed || 9); SC.Audio.sfx('energy'); break;
        case 'aura': if (ac) ac.aura = o.off ? null : { color: col, dur: o.dur || 0 }; if (!o.off) SC.Audio.sfx('charge', { pitch: 0.8 }); break;
        case 'portal': this.portals.push({ x, y: o.y != null ? o.y : SC.GROUND - 220, r: 0, rT: o.r || 150, t: 0, life: o.life || 240, color: o.color || '#8b3aff' }); SC.Audio.sfx('portal'); break;
        case 'closeportals': for (const p of this.portals) p.life = Math.min(p.life, p.t + 30); break;
        case 'explosion': this.fx.explosion(x, y, o.scale || 1, col); SC.Audio.sfx('explosion'); break;
        case 'shockwave': this.fx.shockwave(x, SC.GROUND, col, o.size || 1.4); SC.Audio.sfx('stomp'); break;
        case 'quake': this.fx.addShake(o.v || 16); for (let i = 0; i < 6; i++) this.fx.dust(x + SC.rand(-300, 300), SC.GROUND, 4); SC.Audio.sfx('stomp', { pitch: 0.7 }); break;
        case 'sparks': this.fx.sparkles(x, y, col, o.n || 14, o.spread || 90); SC.Audio.sfx('twinkle'); break;
        case 'sprite': if (ac || o.by) { const who = o.by ? this.A(o.by) : ac; SC.Combat.spriteFx(this, who, o.name, x + (o.dx || 0) * who.facing, (o.y != null ? o.y : who.y + (o.dy || 0)), { life: o.life || 50, scale: o.scale || 0.8, anchor: o.anchor || 'bottom', flip: who.facing }); } break;
        case 'sfx': SC.Audio.sfx(o.name, o); break;
        default: break;
      }
    },

    // ---------- câmera ----------
    camera(mode, o = {}) {
      const ac = o.on ? this.A(o.on) : null, w = o.with ? this.A(o.with) : null;
      const vis = this.order.filter((x) => x.alpha > 0.2 || x.alphaT > 0.2);
      const hOf = (x) => x.H * x.scale * 1.08;
      let T;
      switch (mode) {
        case 'establish': { const x0 = o.x != null ? o.x : SC.STAGE_W / 2 - 420; T = { x: o.x1 != null ? o.x1 : x0 + 700, y: SC.GROUND - 360, z: 0.82, r: 0 }; this.cam.x = x0; this.cam.y = SC.GROUND - 330; this.cam.zoom = 0.8; o.dur = o.dur || 160; break; }
        case 'wide': case 'two': {
          const L = mode === 'two' && ac && w ? [ac, w] : vis;
          if (!L.length) { T = { x: SC.STAGE_W / 2, y: SC.GROUND - 300, z: 0.9 }; break; }
          const xs = L.map((x) => x.x), span = Math.max(...xs) - Math.min(...xs), hm = Math.max(...L.map(hOf));
          const z = SC.clamp((SC.W * (mode === 'two' ? 0.8 : 0.72)) / (span + (mode === 'two' ? 420 : 560)), 0.62, mode === 'two' ? 1.45 : 1.15);
          T = { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: SC.GROUND - Math.max(hm * 0.55, 300 / z), z: o.z || z, r: 0 };
          break;
        }
        case 'medium': T = { x: ac.x + ac.facing * 60, y: ac.y - hOf(ac) * 0.5, z: (o.z || 1.32) / ac.scale, r: (o.tilt || 0) }; break;
        case 'close': T = { x: ac.x + ac.facing * hOf(ac) * 0.05, y: ac.head() - 10, z: (o.z || 2.45) / ac.scale, r: o.tilt || 0 }; break;
        case 'hands': T = { x: ac.x + ac.facing * 40, y: ac.y - hOf(ac) * 0.45, z: o.z || 2.0, r: 0 }; break;
        case 'feet': T = { x: ac.x, y: SC.GROUND - 70, z: o.z || 1.9, r: 0 }; break;
        case 'low': T = { x: ac.x + ac.facing * 40, y: ac.y - hOf(ac) * 0.42, z: o.z || 1.3, r: (o.tilt != null ? o.tilt : -0.03 * ac.facing) }; break;
        case 'ots': {
          if (!w) return this.camera('medium', o);
          T = { x: lerp(ac.x, w.x, 0.3), y: ac.y - hOf(ac) * 0.55, z: o.z || 1.38, r: 0.008 * (ac.x < w.x ? 1 : -1) };
          break;
        }
        case 'pan': T = { x: o.x1, y: o.y || this.cam.y, z: o.z || this.cam.zoom, r: 0 }; break;
        case 'follow': this.follow = ac; T = null; break;
        case 'up': T = { x: ac.x, y: ac.y - hOf(ac) * 1.2, z: o.z || 0.95, r: 0 }; break;   // olha para o alto (portal/céu)
        default: T = { x: this.cam.x, y: this.cam.y, z: this.cam.zoom, r: 0 };
      }
      if (mode !== 'follow') this.follow = null;
      if (!T) return;
      if (o.cut) { this.cam.x = T.x; this.cam.y = T.y; this.cam.zoom = T.z; this.cam.rot = T.r || 0; this.camT = null; this.fx.screenFlash('#000', 0.5); return; }
      this.camT = { from: { x: this.cam.x, y: this.cam.y, z: this.cam.zoom, r: this.cam.rot || 0 }, to: T, t: 0, dur: o.dur || 40 };
    },

    // ---------- atualização ----------
    update() {
      if (!this.active) return;
      this.t++; this.frame++;
      this.stage.update();
      for (const a of this.order) a.update();
      this.fx.update(); SC.Combat.updateSpriteFx(this);
      this.camKick = (this.camKick || 0) * 0.86;
      this.dark += (this.darkT - this.dark) * 0.05;
      this.fadeA += (this.fadeT - this.fadeA) * 0.09; if (Math.abs(this.fadeA - this.fadeT) < 0.01) this.fadeA = this.fadeT;
      if (this.title) { this.title.t++; if (this.title.t > 190) this.title = null; }
      for (let i = this.portals.length - 1; i >= 0; i--) { const p = this.portals[i]; p.t++; p.r = lerp(p.r, p.t < p.life - 30 ? p.rT : 0, 0.06); if (p.t >= p.life) this.portals.splice(i, 1); else if (p.t % 4 === 0) this.fx.spawn({ type: 'smoke', x: p.x + SC.rand(-p.r, p.r), y: p.y + SC.rand(-p.r, p.r) * 0.6, vx: 0, vy: 0, life: 40, size: SC.rand(10, 20), grow: -0.1, color: 'rgba(30,0,50,1)', alpha: 0.4 }); }
      this.updateWeather();
      // câmera
      const c = this.cam;
      if (this.camT) {
        const T = this.camT; T.t++; const k = ease(Math.min(1, T.t / T.dur));
        c.x = lerp(T.from.x, T.to.x, k); c.y = lerp(T.from.y, T.to.y, k); c.zoom = lerp(T.from.z, T.to.z, k); c.rot = lerp(T.from.r, T.to.r || 0, k);
        if (T.t >= T.dur) this.camT = null;
      } else if (this.follow) { const f = this.follow; c.x = lerp(c.x, f.x + f.facing * 60, 0.08); }
      c.shakeX = this.fx.shakeX; c.shakeY = this.fx.shakeY;
      // bloqueio atual
      const b = this.block;
      if (b) {
        b.t = (b.t || 0) + 1;
        let done = false;
        if (b.type === 'wait') done = b.t >= b.n;
        else if (b.type === 'until') done = b.fn() || b.t > 600;
        else if (b.type === 'say' || b.type === 'caption') {
          if (b.t % 2 === 0 && b.chars < b.text.length) { b.chars = Math.min(b.text.length, b.chars + 1); if (b.type === 'say') { b.who.talk = 8; if (b.chars % 3 === 0) SC.Audio.blip && SC.Audio.blip(b.who.def.voicePitch); } }
          done = b.done || (b.chars >= b.text.length && b.t > b.text.length * 2 + 150);
        } else if (b.type === 'end') { if (b.t === 1) this.fadeT = 1; done = this.fadeA > 0.97; if (done) { this.block = null; this.finish(); return; } }
        if (done) { this.block = null; this.run(); }
      }
    },
    updateWeather() {
      const w = this.weather; if (!w) return;
      const c = this.cam, L = SC.Light.level(), x0 = c.x - SC.W / c.zoom * 0.6, x1 = c.x + SC.W / c.zoom * 0.6, top = c.y - SC.H / c.zoom * 0.6;
      const n = L >= 2 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        if (w === 'snow' && this.t % 2 === 0) this.fx.spawn({ type: 'orb', x: SC.rand(x0, x1), y: top, vx: SC.rand(-0.6, 0.3), vy: SC.rand(1.2, 2.2), drag: 1, life: 260, size: SC.rand(1.5, 3.5), color: '#ffffff', alpha: 0.85 });
        if (w === 'embers' && this.t % 2 === 0) this.fx.spawn({ type: 'orb', x: SC.rand(x0, x1), y: SC.GROUND + 10, vx: SC.rand(-0.5, 0.5), vy: SC.rand(-2.4, -1), life: 180, size: SC.rand(1.5, 3), color: '#ff8a2a', additive: true, drag: 1 });
        if (w === 'ash' && this.t % 3 === 0) this.fx.spawn({ type: 'orb', x: SC.rand(x0, x1), y: top, vx: SC.rand(-0.3, 0.3), vy: SC.rand(0.5, 1.1), life: 400, size: SC.rand(1.5, 3), color: '#6a6070', alpha: 0.7, drag: 1 });
        if (w === 'petals' && this.t % 6 === 0) this.fx.spawn({ type: 'leaf', x: SC.rand(x0, x1), y: top, vx: SC.rand(0.4, 1.4), vy: SC.rand(0.7, 1.4), life: 420, size: 6, color: SC.pick(['#ff9fc0', '#ffd0e0', '#f2a65a']), vr: 0.05, drag: 1, alpha: 0.9 });
      }
    },

    // ---------- desenho ----------
    render(ctx) {
      if (!this.stage) return;
      const c = this.cam, rot = c.rot || 0, lvl = SC.Light.level(), lt = SC.Light.of(this.stage);
      if (rot) { ctx.save(); ctx.translate(SC.W / 2, SC.H / 2); ctx.rotate(rot); const k = 1 + Math.abs(rot) * 1.6; ctx.scale(k, k); ctx.translate(-SC.W / 2, -SC.H / 2); }
      this.stage.drawBack(ctx, c);
      ctx.save();
      const z = c.zoom * (1 + (this.camKick || 0));
      ctx.translate(SC.W / 2 + c.shakeX, SC.H / 2 + c.shakeY); ctx.scale(z, z); ctx.translate(-c.x, -c.y);
      this.stage.drawWorld(ctx, c);
      for (const p of this.portals) this.drawPortal(ctx, p);
      SC.Light.beginFrame();
      const list = this.order.slice().sort((p, q) => (p.speaking ? 1 : 0) - (q.speaking ? 1 : 0));
      const half = SC.W / (2 * c.zoom) + 260;   // fora do enquadramento: não desenha (economia no celular)
      for (const a of list) if (Math.abs(a.x - c.x) < half + a.H * (a.scale - 1)) a.draw(ctx, lt, lvl);
      SC.Combat.drawProjectiles(ctx, this);
      this.fx.draw(ctx);
      ctx.restore();
      this.stage.drawFront(ctx, c);
      if (this.weather === 'rain') this.drawRain(ctx);
      if (this.weather === 'fog') this.drawFog(ctx);
      // luz da cena: escuridão com foco num personagem, tingimento
      if (this.dark > 0.01) {
        ctx.save(); ctx.fillStyle = `rgba(2,0,8,${this.dark})`; ctx.fillRect(0, 0, SC.W, SC.H);
        const s = this.spot && this.A(this.spot);
        if (s) {
          const sx = (s.x - c.x) * c.zoom + SC.W / 2, sy = (s.y - s.H * 0.5 - c.y) * c.zoom + SC.H / 2, r = s.H * c.zoom * 0.9;
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r);
          g.addColorStop(0, `rgba(255,240,220,${this.dark * 0.45})`); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
        }
        ctx.restore();
      }
      if (this.tint) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = this.tint; ctx.fillRect(0, 0, SC.W, SC.H); ctx.restore(); }
      SC.Light.grade(ctx, this.stage, lvl, 0);
      if (rot) ctx.restore();
      if (this.fx.flash > 0) { ctx.globalAlpha = this.fx.flash; ctx.fillStyle = this.fx.flashColor; ctx.fillRect(0, 0, SC.W, SC.H); ctx.globalAlpha = 1; }
      // tarjas de cinema e interface
      const bh = 66 * this.bars;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SC.W, bh); ctx.fillRect(0, SC.H - bh, SC.W, bh);
      if (this.title) this.drawTitle(ctx);
      const b = this.block;
      if (b && b.type === 'say') this.drawDialog(ctx, b);
      if (b && b.type === 'caption') this.drawCaption(ctx, b);
      if (this.fadeA > 0.005) { ctx.fillStyle = `rgba(0,0,0,${this.fadeA})`; ctx.fillRect(0, 0, SC.W, SC.H); }
    },
    drawPortal(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        ctx.strokeStyle = SC.hexA(p.color, 0.35 - i * 0.05); ctx.lineWidth = 10 - i;
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * (1 - i * 0.12), p.r * 0.62 * (1 - i * 0.12), 0, p.t * 0.05 * (i % 2 ? 1 : -1) + i, p.t * 0.05 * (i % 2 ? 1 : -1) + i + 4.6); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r); g.addColorStop(0, 'rgba(5,0,12,0.95)'); g.addColorStop(0.75, 'rgba(30,0,60,0.8)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, 7); ctx.fill();
      ctx.restore();
    },
    drawRain(ctx) {
      const t = this.t; ctx.save(); ctx.strokeStyle = 'rgba(180,200,255,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < 110; i++) { const x = (i * 97 + t * 7) % (SC.W + 100) - 50, y = (i * 53 + t * 24) % (SC.H + 60) - 30; ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 24); }
      ctx.stroke(); ctx.restore();
    },
    drawFog(ctx) {
      ctx.save(); ctx.globalAlpha = 0.18;
      for (let i = 0; i < 3; i++) {
        const y = SC.H - 140 - i * 60, off = (this.t * (0.3 + i * 0.15) + i * 400) % (SC.W + 800) - 400;
        const g = ctx.createLinearGradient(0, y - 70, 0, y + 70); g.addColorStop(0, 'rgba(200,200,230,0)'); g.addColorStop(0.5, 'rgba(200,200,230,1)'); g.addColorStop(1, 'rgba(200,200,230,0)');
        ctx.fillStyle = g; ctx.fillRect(off - 400, y - 70, 1300, 140); ctx.fillRect(off - 400 - SC.W - 800, y - 70, 1300, 140);
      }
      ctx.restore();
    },
    drawTitle(ctx) {
      const T = this.title, t = T.t, a = Math.min(1, t / 20) * Math.min(1, (190 - t) / 25);
      if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'left';
      const x = 70 - (1 - Math.min(1, t / 20)) * 60, y = SC.H * 0.36;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, y - 70, SC.W * 0.62, 120);
      ctx.fillStyle = '#ffd34d'; ctx.fillRect(0, y + 50, SC.W * 0.62 * Math.min(1, t / 30), 4);
      ctx.font = `26px ${FONT}`; ctx.fillStyle = '#ffd34d'; ctx.fillText(T.sub.toUpperCase(), x, y - 34);
      ctx.font = `64px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.strokeText(T.text.toUpperCase(), x, y + 30);
      ctx.fillStyle = '#fff'; ctx.fillText(T.text.toUpperCase(), x, y + 30);
      ctx.restore();
    },
    drawDialog(ctx, b) {
      const ac = b.who, W = SC.W, H = SC.H, bw = Math.min(1100, W - 80), bx = (W - bw) / 2, by = H - 186, bh = 140;
      const left = ac.x <= this.cam.x;
      ctx.save();
      ctx.fillStyle = 'rgba(6,4,14,0.86)'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = ac.color; ctx.fillRect(bx, by, bw, 4);
      // retrato de quem fala (versão sombra para o Rei Sombra)
      const ps = 118, px = left ? bx + 12 : bx + bw - ps - 12, py = by + 11;
      const por = SC.portraitVar(ac.rig, SC.blinkKind(this.t, ac.t), ps);   // o retrato pisca de vez em quando
      ctx.save(); if (!left) { ctx.translate(px + ps, py); ctx.scale(-1, 1); ctx.drawImage(por, 0, 0); } else ctx.drawImage(por, px, py); ctx.restore();
      if (ac.boss || ac.layer === 'shadow') { ctx.fillStyle = 'rgba(40,0,70,0.75)'; ctx.fillRect(px, py, ps, ps); }
      ctx.strokeStyle = ac.color; ctx.lineWidth = 3; ctx.strokeRect(px, py, ps, ps);
      const tx = left ? px + ps + 22 : bx + 24, tw = bw - ps - 60;
      ctx.textAlign = 'left'; ctx.font = `28px ${FONT}`; ctx.fillStyle = ac.color; ctx.fillText(ac.display, tx, by + 38);
      ctx.font = '600 25px system-ui, sans-serif'; ctx.fillStyle = '#fff';
      wrap(ctx, b.text.slice(0, b.chars), tx, by + 74, tw, 31);
      if (b.chars >= b.text.length && (b.t >> 4) % 2) { ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(bx + bw - 30, by + bh - 24); ctx.lineTo(bx + bw - 16, by + bh - 24); ctx.lineTo(bx + bw - 23, by + bh - 14); ctx.fill(); }
      ctx.restore();
    },
    drawCaption(ctx, b) {
      // narração: no centro com a tela vazia; embaixo (como legenda de cinema) quando há personagens em cena
      const low = this.order.some((a) => a.alpha > 0.3), cy = low ? SC.H - 150 : SC.H * 0.5;
      ctx.save(); ctx.textAlign = 'center';
      const g = ctx.createLinearGradient(0, cy - 90, 0, cy + 90); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, 'rgba(0,0,0,0.62)'); g.addColorStop(0.75, 'rgba(0,0,0,0.62)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, cy - 90, SC.W, 180);
      ctx.font = 'italic 600 30px Georgia, serif'; ctx.fillStyle = '#f4ead2';
      wrap(ctx, b.text.slice(0, b.chars), SC.W / 2, cy - 12, SC.W * 0.75, 40);
      ctx.restore();
    },
  };
  function wrap(ctx, text, x, y, maxW, lh) {
    const words = text.split(' '); let line = '', yy = y;
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
    ctx.fillText(line, x, yy);
  }
  SC.CutsceneActor = Actor;
})(window.SC);
