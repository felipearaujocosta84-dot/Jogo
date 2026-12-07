/* STREET CHAMPIONS — interface: título, menu principal, seleção de personagens e arenas, tela VS,
   resultados, pausa, lista de golpes, galeria de personagens, configurações, Modo História, Arcade,
   Versus, Torneio, Treinamento e a introdução cinematográfica. */
'use strict';
(function (SC) {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DIFF = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil' };
  const STAT = { speed: 'Velocidade', strength: 'Força', defense: 'Resistência', reach: 'Alcance' };

  // arte do personagem (imagem original) olhando para a direção pedida
  function art(def, faceRight = true, boss = false, cls = 'art') {
    const img = el('img', cls); img.src = def.img; img.alt = def.name; img.draggable = false;
    const flip = (def.rig.nat > 0) !== faceRight;
    if (flip) img.style.transform = 'scaleX(-1)';
    if (boss) img.classList.add('shadow-boss');
    return img;
  }
  function statBars(def) {
    return Object.entries(STAT).map(([k, n]) => `<div class="stat"><span>${n}</span><i>${'<b></b>'.repeat(def.stats[k])}${'<u></u>'.repeat(5 - def.stats[k])}</i></div>`).join('');
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------------- prévia animada (canvas) ----------------
  class Preview {
    constructor(canvas, def, opts = {}) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.setDef(def, opts.boss);
      this.anim = opts.anim || 'intro'; this.loop = 0;
    }
    setDef(def, boss) {
      this.def = def; this.rig = SC.rigs[def.id]; this.boss = boss;
      this.d = { def, rig: this.rig, state: 'intro', stateTime: 0, animT: 0, walkPhase: 0, walkDir: 1, y: SC.GROUND, vy: 0, flip: 0, airT: 0, airTotal: 43,
        H: def.rig.bodyH, hitstun: 0, hitstunMax: 1, move: null, pose: SC.Anim.base(), dodgeDir: 1, dodgeTotal: 20, crouching: false, x: 0 };
      this.fx = new SC.Effects(); this.fx.max = 80;
      this.setAnim('intro');
    }
    setAnim(a) { this.anim = a; this.t = 0; this.apply(); }
    apply() {
      const d = this.d, mv = SC.Combat.buildMoves(this.def);
      d.stateTime = 0; d.y = SC.GROUND; d.vy = 0; d.flip = 0; d.move = null; d.forcedPose = null;
      const map = {
        intro: 'intro', idle: 'idle', walk: 'walk', run: 'run', crouch: 'crouch', block: 'block', victory: 'victory',
        defeat: 'defeat_kneel', knockdown: 'knockdown', getup: 'getup',
      };
      switch (this.anim) {
        case 'jump': case 'fall': d.state = 'jump'; d.vy = this.anim === 'fall' ? 0 : -17.5; d.flip = this.anim === 'jump' ? 1 : 0; d.airT = 0; if (this.anim === 'fall') d.y = SC.GROUND - 190; break;
        case 'punch': case 'HP': d.state = 'attack'; d.move = mv.HP; break;
        case 'LP': d.state = 'attack'; d.move = mv.LP; break;
        case 'LK': d.state = 'attack'; d.move = mv.LK; break;
        case 'kick': case 'HK': d.state = 'attack'; d.move = mv.HK; break;
        case 'grab': d.state = 'attack'; d.move = mv.grab; break;
        case 'land': d.state = 'land'; break;
        case 'heavy': d.state = 'attack'; d.move = mv.cHP; break;
        case 'special': { const k = ['neutral', 'forward', 'down'][this.loop % 3]; d.state = 'special'; d.move = mv['sp_' + k]; break; }
        case 'hit': d.state = 'hit'; d.hitstun = d.hitstunMax = 22; d.hitHeavy = true; break;
        case 'knockback': d.state = 'airHit'; d.vy = -12; d.airT = 0; d.spinHit = false; break;
        default: d.state = map[this.anim] || 'idle';
      }
    }
    update() {
      const d = this.d; d.animT++; d.stateTime++; this.t++;
      if (d.state === 'walk') d.walkPhase += 0.17; if (d.state === 'run') d.walkPhase += 0.32;
      if (d.state === 'jump' || d.state === 'airHit') {
        d.vy += 0.82; d.y += d.vy; d.airT++;
        if (d.y >= SC.GROUND) { d.y = SC.GROUND; d.vy = 0; this.next(30); }
      }
      if (d.state === 'hit' && --d.hitstun <= 0) this.next(20);
      if ((d.state === 'attack' || d.state === 'special') && d.move) {
        const m = d.move, total = m.startup + m.active + m.recovery;
        if (d.state === 'special' && d.stateTime < m.startup && d.stateTime % 2 === 0) this.fx.charge(20, SC.GROUND - d.H * 0.6, this.def.colors.energy);
        if (d.stateTime === m.startup) { this.fx.energyBurst(70, SC.GROUND - d.H * 0.6, d.state === 'special' ? this.def.colors.energy : '#ffe27a', 12, 6); }
        if (d.stateTime >= total + 25) { this.loop++; this.apply(); }
      }
      if (['intro'].includes(d.state) && d.stateTime > 70) { d.state = 'idle'; }
      if (d.state === 'land' && d.stateTime > 40) d.stateTime = 0;
      if (['knockdown', 'getup', 'defeat_kneel', 'block', 'crouch'].includes(d.state) && d.stateTime > 110) { this.apply(); }
      if (this.pending && --this.pending <= 0) { this.pending = 0; this.apply(); }
      SC.Anim.blend(d.pose, SC.Anim.targetPose(d), SC.Anim.rateFor(d.state));
      this.fx.update();
      this.render();
    }
    next(delay) { if (!this.pending) this.pending = delay; }
    render() {
      const c = this.canvas, ctx = this.ctx, r = this.rig; if (!r) return;
      if (!r.img) { SC.Assets.load(this.def.id); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); return; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
      const s = c.height / (r.drawH * 1.35);
      ctx.setTransform(s, 0, 0, s, c.width / 2, c.height - 18 * s - SC.GROUND * s);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, SC.GROUND + 4, r.widthPx * 0.4, 12, 0, 0, 7); ctx.fill();
      if (this.boss) { ctx.globalCompositeOperation = 'lighter'; r.draw(ctx, 0, this.d.y, 1, Object.assign({}, this.d.pose, { sx: this.d.pose.sx * 1.04 }), 'energy', 0.3); ctx.globalCompositeOperation = 'source-over'; }
      r.draw(ctx, 0, this.d.y, 1, this.d.pose, this.boss ? 'shadow' : 'img');
      if (this.d.state === 'hit' && this.d.hitstun > 16) r.draw(ctx, 0, this.d.y, 1, this.d.pose, 'white', 0.6);
      this.fx.draw(ctx);
    }
  }

  // ---------------- introdução cinematográfica ----------------
  const Cinematic = SC.Cinematic = {
    active: false,
    play(slides, onDone) {
      this.slides = slides; this.i = 0; this.t = 0; this.chars = 0; this.onDone = onDone; this.active = true;
      SC.Game.scene = 'cinematic'; SC.Audio.playMusic('story');
      const ui = $('#ui'); ui.innerHTML = '';
      const skip = el('button', 'btn small skip', 'PULAR ▶▶'); skip.onclick = (e) => { e.stopPropagation(); this.finish(); };
      const tap = el('div', 'cine-tap'); tap.onclick = () => this.advance();
      tap.appendChild(skip); ui.appendChild(tap);
    },
    advance() {
      const s = this.slides[this.i];
      if (this.chars < s.text.length) { this.chars = s.text.length; return; }
      this.i++; this.t = 0; this.chars = 0;
      SC.Audio.sfx('menuMove');
      if (this.i >= this.slides.length) this.finish();
    },
    finish() { if (!this.active) return; this.active = false; SC.Game.scene = 'menu'; if (this.onDone) this.onDone(); },
    update() {
      this.t++;
      const s = this.slides[this.i]; if (!s) return;
      if (this.t % 2 === 0 && this.chars < s.text.length) this.chars++;
      if (this.chars >= s.text.length && this.t > s.text.length * 2 + 150) this.advance();
      if (this.t === 1 && s.scene === 'title') SC.Audio.sfx('gong');
    },
    render(ctx) {
      const s = this.slides[this.i] || this.slides[this.slides.length - 1], t = this.t, W = SC.W, H = SC.H;
      ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, W, H);
      const fade = Math.min(1, t / 30);
      ctx.save(); ctx.globalAlpha = fade;
      const ids = SC.FIGHTERS.map((f) => f.id);
      if (s.scene === 'stars' || s.scene === 'title') {
        for (let i = 0; i < 160; i++) {
          const x = (i * 137.5 + t * (0.2 + (i % 5) * 0.15)) % W, y = (i * 71.3) % H;
          ctx.fillStyle = `rgba(255,255,255,${0.3 + (i % 7) / 10})`; ctx.fillRect(x, y, i % 3 + 1, i % 3 + 1);
        }
        if (s.scene === 'stars') {
          [0.2, 0.5, 0.8].forEach((fx, i) => { const g = ctx.createRadialGradient(W * fx, H * 0.4, 10, W * fx, H * 0.4, 180); g.addColorStop(0, ['#ff5a1f55', '#7fd8ff55', '#ff3fd055'][i]); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); });
        } else drawLogo(ctx, W / 2, H * 0.42, 1 + Math.max(0, 1 - t / 25) * 0.6);
      } else if (s.scene === 'shadow' || s.scene === 'shadow2') {
        const g = ctx.createRadialGradient(W / 2, H * 0.5, 20, W / 2, H * 0.5, W * 0.6); g.addColorStop(0, '#3a0a5a'); g.addColorStop(1, '#05030a');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        if (s.scene === 'shadow') {
          const r = SC.rigs[ids[Math.floor(t / 40) % ids.length]];
          const P = SC.Anim.base(); P.breath = 0.02 * Math.sin(t * 0.08); P.sx = P.sy = 1.2;
          ctx.globalCompositeOperation = 'lighter'; r.draw(ctx, W / 2, H * 0.78, 1, Object.assign({}, P, { sx: 1.25, sy: 1.24 }), 'energy', 0.25); ctx.globalCompositeOperation = 'source-over';
          r.draw(ctx, W / 2, H * 0.78, 1, P, 'shadow');
        } else {
          ids.forEach((id, i) => { const r = SC.rigs[id]; const P = SC.Anim.base(); P.sx = P.sy = 0.75; r.draw(ctx, W * (0.12 + i * 0.152), H * 0.76, i < 3 ? 1 : -1, P, t > 90 ? 'shadow' : 'img', 1); });
        }
      } else if (s.scene === 'lineup') {
        ids.forEach((id, i) => {
          const r = SC.rigs[id], k = SC.clamp((t - i * 12) / 25, 0, 1); if (k <= 0) return;
          const x = W * (0.1 + i * 0.16), P = SC.Anim.base(); P.sx = P.sy = 0.8; P.breath = 0.015 * Math.sin(t * 0.08 + i); P.oy = (1 - SC.ease.outCubic(k)) * 80;
          const g = ctx.createRadialGradient(x, H * 0.45, 10, x, H * 0.45, 200); g.addColorStop(0, SC.FIGHTERS[i].colors.energy + '66'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(x - 200, 0, 400, H);
          r.draw(ctx, x, H * 0.8, i < 3 ? 1 : -1, P, 'img', k);
        });
      }
      ctx.restore();
      // texto
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, H - 130, W, 130);
      ctx.font = "700 26px 'Trebuchet MS', sans-serif"; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      wrapText(ctx, s.text.slice(0, this.chars), W / 2, H - 88, W * 0.8, 34);
      ctx.font = "700 14px 'Trebuchet MS', sans-serif"; ctx.fillStyle = '#aaa'; ctx.fillText('toque para avançar', W / 2, H - 12);
    },
  };
  function wrapText(ctx, text, x, y, maxW, lh) {
    const words = text.split(' '); let line = '', yy = y;
    for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = test; }
    ctx.fillText(line, x, yy);
  }
  function drawLogo(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.textAlign = 'center';
    ctx.font = "900 96px Impact, 'Arial Black', sans-serif"; ctx.lineWidth = 14; ctx.strokeStyle = '#000';
    const g = ctx.createLinearGradient(0, -80, 0, 10); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffb020'); g.addColorStop(1, '#b3300a');
    ctx.strokeText('STREET', 0, -20); ctx.fillStyle = g; ctx.fillText('STREET', 0, -20);
    ctx.font = "900 72px Impact, 'Arial Black', sans-serif";
    const g2 = ctx.createLinearGradient(0, 0, 0, 70); g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, '#ff3a2a');
    ctx.strokeText('CHAMPIONS', 0, 60); ctx.fillStyle = g2; ctx.fillText('CHAMPIONS', 0, 60);
    ctx.restore();
  }

  // ================= VÍDEO DE FUNDO DO MENU =================
  // assets/interface/menu.mp4 toca em loop, sem som, atrás da tela de título e do menu principal
  // (a trilha do jogo continua tocando por cima). Pode ser desligado em Configurações.
  const MV = SC.MenuVideo = {
    v: null, on: false, failed: false, src: 'assets/interface/menu.mp4',
    enabled() { return SC.Save.settings.menuVideo !== false && !this.failed; },
    make() {
      if (this.v) return this.v;
      const v = this.v = document.createElement('video');
      v.id = 'menuVideo'; v.src = this.src; v.loop = true; v.preload = 'auto'; v.muted = true; v.defaultMuted = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.disablePictureInPicture = true;
      v.addEventListener('error', () => { this.failed = true; this.hide(); });
      $('#stage').insertBefore(v, $('#ui'));
      return v;
    },
    show() {
      if (!this.enabled()) { this.hide(); return; }
      const v = this.make(); this.on = true; v.classList.remove('hidden');
      const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
    },
    hide() { if (this.v) { this.v.pause(); this.v.classList.add('hidden'); } this.on = false; },
  };

  // ================= MENUS =================
  const M = SC.Menus = {
    preview: null, stack: [],

    screen(cls, html) {
      this.preview = null;
      const ui = $('#ui'); ui.innerHTML = ''; ui.className = '';
      const s = el('div', 'screen ' + cls, html); ui.appendChild(s);
      if (cls === 'title' || cls === 'main') MV.show(); else MV.hide();
      requestAnimationFrame(() => { const b = s.querySelector('.menu-list button, button.primary'); if (b && !SC.Input.isTouchDevice()) b.focus(); });
      return s;
    },
    btn(parent, label, fn, cls = '') {
      const b = el('button', 'btn ' + cls, label);
      b.onclick = (e) => { e.stopPropagation(); SC.Audio.unlock(); SC.Audio.sfx(cls.includes('back') ? 'menuBack' : 'menuOk'); fn(); };
      b.onpointerenter = () => SC.Audio.sfx('menuMove');
      parent.appendChild(b); return b;
    },

    // ---------- título ----------
    title() {
      SC.Game.scene = 'menu'; SC.Game.setMenuStage(SC.randi(0, 4));
      const s = this.screen('title', `
        <div class="logo"><span class="l1">STREET</span><span class="l2">CHAMPIONS</span></div>
        <div class="title-art"></div>
        <div class="press">TOQUE PARA COMEÇAR</div>
        <div class="foot">Jogo de luta 2D · v2.4</div>`);
      const ta = s.querySelector('.title-art');
      SC.FIGHTERS.forEach((d, i) => { const a = art(d, i < 3); a.style.setProperty('--i', i); ta.appendChild(a); });
      // com mais lutadores a fila pode passar da largura da tela: reduz a altura até caber
      const fit = () => { if (!ta.isConnected) return removeEventListener('resize', fit);
        let h = 60; ta.style.setProperty('--h', h + 'vh');
        for (let k = 0; k < 3; k++) { const w = ta.scrollWidth, W = innerWidth * 0.98; if (w <= W) break; h *= W / w; ta.style.setProperty('--h', h.toFixed(1) + 'vh'); } };
      ta.querySelectorAll('img').forEach((im) => im.complete || im.addEventListener('load', fit));
      addEventListener('resize', fit); fit();
      s.onclick = () => {
        SC.Audio.unlock(); SC.Audio.sfx('select');
        M.goFullscreen();
        if (!SC.Save.progress.introSeen) {
          SC.Save.progress.introSeen = true; SC.Save.save();
          SC.withFighters(SC.FIGHTERS.map((f) => f.id), () => Cinematic.play(SC.STORY.intro, () => M.main()));
        } else M.main();
      };
    },
    goFullscreen() {
      const d = document.documentElement;
      try {
        if (!document.fullscreenElement && d.requestFullscreen && SC.Input.isTouchDevice()) {
          d.requestFullscreen({ navigationUI: 'hide' }).then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
        }
      } catch (e) { /* */ }
    },

    // ---------- menu principal ----------
    main() {
      SC.Game.scene = 'menu'; SC.Audio.playMusic('menu');
      if (!SC.Game.menuStage) SC.Game.setMenuStage(0);
      // coluna estreita à esquerda (o resto da tela fica livre para o vídeo de fundo)
      const s = this.screen('main', `<div class="main-col">
          <div class="logo small"><span class="l1">STREET</span><span class="l2">CHAMPIONS</span></div>
          <div class="menu-list"></div><div class="menu-sep"></div><div class="menu-list sub"></div>
        </div><div class="record"></div>`);
      const L = s.querySelector('.menu-list'), L2 = s.querySelector('.menu-list.sub');
      const sess = SC.Save.data.session;
      if (sess) this.btn(L, '▶ CONTINUAR ' + ({ arcade: 'ARCADE', tournament: 'TORNEIO', story: 'HISTÓRIA', campaign: 'CAMPANHA' }[sess.mode] || ''), () => M.resume(sess), 'gold');
      this.btn(L, 'JOGAR', () => M.quickPlay(), 'hero');
      this.btn(L, 'MODO HISTÓRIA', () => M.storyHub());
      this.btn(L, 'ARCADE', () => M.arcadeSelect());
      this.btn(L, 'VERSUS', () => M.versusSelect());
      this.btn(L, 'TORNEIO', () => M.tournamentSelect());
      this.btn(L, 'TREINAMENTO', () => M.trainingSelect());
      this.btn(L2, 'PERSONAGENS', () => M.roster());
      this.btn(L2, 'CONFIGURAÇÕES', () => M.settings(() => M.main()));
      const p = SC.Save.progress;
      s.querySelector('.record').innerHTML = `Vitórias <b>${p.wins}</b> · Derrotas <b>${p.losses}</b> · Finalizações <b>${p.finishers}</b> · ` +
        `Histórias <b>${Object.values(p.story).filter((x) => x.completed).length}/${SC.FIGHTERS.length}</b> · Torneios <b>${p.tournamentsWon}</b>`;
    },
    resume(sess) {
      if (sess.mode === 'arcade') M.arcadeNext();
      else if (sess.mode === 'tournament') M.tournamentBracket();
      else if (sess.mode === 'story') M.storyChapter(sess.char);
      else if (sess.mode === 'campaign') SC.Campaign.chapter(sess.chapter);
    },

    // ---------- seleção de personagem ----------
    select(opts) {
      const s = this.screen('select', `
        <div class="sel-head"><h2>${esc(opts.title || 'ESCOLHA SEU LUTADOR')}</h2><div class="sel-step"></div></div>
        <div class="sel-body">
          <div class="sel-card p1"><canvas width="360" height="460"></canvas><div class="info"></div></div>
          <div class="sel-grid"></div>
          <div class="sel-card p2"><canvas width="360" height="460"></canvas><div class="info"></div></div>
        </div>
        <div class="sel-foot"></div>`);
      const grid = s.querySelector('.sel-grid'), foot = s.querySelector('.sel-foot');
      const cards = [s.querySelector('.p1'), s.querySelector('.p2')];
      const previews = cards.map((c) => new Preview(c.querySelector('canvas'), SC.FIGHTERS[0]));
      const st = { step: 0, pick: [opts.p1 || null, null], cursor: 0, diff: opts.diff || SC.Save.settings.difficulty, p2Human: false };
      const two = !!opts.pickP2;
      if (!two) cards[1].classList.add('hidden');
      const multi = { tick: () => { previews.forEach((p, i) => { if (!cards[i].classList.contains('hidden')) p.update(); }); } };
      M.preview = { update: () => multi.tick() };
      const showInfo = (i, def) => {
        previews[i].setDef(def); previews[i].setAnim('intro');
        cards[i].querySelector('.info').innerHTML = `<h3 style="color:${def.colors.accent}">${esc(def.name)}</h3><em>${esc(def.title)}</em>${statBars(def)}
          <div class="sp">${Object.values(def.specials).map((x) => '◆ ' + esc(x.name) + '<small>' + esc(x.desc || '') + '</small>').join('')}</div>`;
        cards[i].style.setProperty('--c', def.colors.ui);
      };
      SC.FIGHTERS.forEach((d, idx) => {
        const b = el('button', 'portrait');
        b.style.setProperty('--c', d.colors.ui);
        const pc = SC.rigs[d.id].portrait(160); const im = el('img'); im.src = pc.toDataURL(); b.appendChild(im);
        b.appendChild(el('span', '', esc(d.name)));
        if (opts.badge) { const bd = opts.badge(d); if (bd) b.appendChild(el('i', 'badge', bd)); }
        b.onpointerenter = () => { if (!SC.Input.isTouchDevice()) hover(idx); };
        b.onfocus = () => hover(idx);
        b.onclick = () => choose(idx);
        grid.appendChild(b);
      });
      const hover = (idx) => { st.cursor = idx; showInfo(st.step, SC.FIGHTERS[idx]); mark(); };
      const mark = () => grid.querySelectorAll('.portrait').forEach((b, i) => {
        b.classList.toggle('c1', st.pick[0] === SC.FIGHTERS[i].id || (st.step === 0 && st.cursor === i));
        b.classList.toggle('c2', st.pick[1] === SC.FIGHTERS[i].id || (st.step === 1 && st.cursor === i));
      });
      const stepText = () => { s.querySelector('.sel-step').textContent = st.step === 0 ? 'JOGADOR 1: escolha seu lutador' : (st.p2Human ? 'JOGADOR 2: escolha seu lutador' : 'Escolha o ADVERSÁRIO (CPU)'); };
      const choose = (idx) => {
        const id = SC.FIGHTERS[idx].id;
        SC.Audio.sfx('select'); SC.Audio.voice('win', SC.FIGHTERS[idx].voicePitch);
        st.pick[st.step] = id; showInfo(st.step, SC.FIGHTERS[idx]); previews[st.step].setAnim('victory');
        if (two && st.step === 0) { st.step = 1; cards[1].classList.remove('hidden'); hover((idx + 1) % 6); stepText(); renderFoot(); return; }
        mark(); renderFoot(true);
      };
      const renderFoot = (ready) => {
        foot.innerHTML = '';
        this.btn(foot, '◀ VOLTAR', () => { if (two && st.step === 1) { st.step = 0; st.pick[1] = null; cards[1].classList.add('hidden'); stepText(); renderFoot(); mark(); } else (opts.back || M.main)(); }, 'back');
        if (opts.showDiff) {
          const d = el('div', 'seg');
          Object.entries(DIFF).forEach(([k, n]) => { const b = el('button', 'segb' + (st.diff === k ? ' on' : ''), n); b.onclick = () => { st.diff = k; SC.Audio.sfx('menuMove'); renderFoot(ready); }; d.appendChild(b); });
          foot.appendChild(d);
        }
        if (opts.allow2P && st.step === 0) {
          const t = el('button', 'segb' + (st.p2Human ? ' on' : ''), st.p2Human ? 'J2: HUMANO (teclado/controle)' : 'J2: CPU');
          t.onclick = () => { st.p2Human = !st.p2Human; renderFoot(ready); }; foot.appendChild(t);
        }
        if (ready) this.btn(foot, 'CONFIRMAR ▶', () => opts.done(st.pick[0], st.pick[1], { diff: st.diff, p2Human: st.p2Human }), 'primary');
      };
      if (opts.p1) { const i = SC.FIGHTERS.findIndex((f) => f.id === opts.p1); st.step = two ? 1 : 0; showInfo(0, SC.FIGHTERS[i]); if (two) { cards[1].classList.remove('hidden'); hover((i + 1) % 6); } }
      else hover(0);
      stepText(); renderFoot(!two && !!st.pick[0]);
      SC.Audio.playMusic('select');
    },

    // ---------- seleção de arena ----------
    stageSelect(done, back) {
      const s = this.screen('stages', `<h2>ESCOLHA A ARENA</h2><div class="stage-grid"></div><div class="sel-foot"></div>`);
      const g = s.querySelector('.stage-grid');
      SC.STAGES.forEach((st, i) => {
        const b = el('button', 'stage-card');
        const th = SC.getStage(i, 'low').thumb(320, 180); th.className = 'thumb'; b.appendChild(th);
        b.appendChild(el('b', '', esc(st.name))); b.appendChild(el('small', '', esc(st.desc)));
        b.onclick = () => { SC.Audio.sfx('select'); done(i); };
        g.appendChild(b);
      });
      const r = el('button', 'stage-card random', '<div class="thumb q">?</div><b>ALEATÓRIA</b><small>Deixe o destino escolher.</small>');
      r.onclick = () => { SC.Audio.sfx('select'); done(SC.randi(0, SC.STAGES.length - 1)); };
      g.appendChild(r);
      this.btn(s.querySelector('.sel-foot'), '◀ VOLTAR', back || (() => M.main()), 'back');
    },

    // ---------- tela VS ----------
    versus(cfg, then) {
      const a = SC.fighterById(cfg.p1.id), b = SC.fighterById(cfg.p2.id);
      const s = this.screen('vs', `<div class="vs-side l"></div><div class="vs-mid"><div class="vs">VS</div><div class="vs-stage">${esc(SC.STAGES[cfg.stage].name)}</div>${cfg.label ? `<div class="vs-label">${esc(cfg.label)}</div>` : ''}</div><div class="vs-side r"></div>`);
      const L = s.querySelector('.l'), R = s.querySelector('.r');
      L.style.setProperty('--c', a.colors.ui); R.style.setProperty('--c', cfg.p2.boss ? '#5a1a8a' : b.colors.ui);
      L.appendChild(art(a, true)); L.appendChild(el('h3', '', esc(a.name)));
      R.appendChild(art(b, false, cfg.p2.boss)); R.appendChild(el('h3', '', esc(cfg.p2.boss ? 'REI SOMBRA' : b.name)));
      SC.Audio.sfx('select'); SC.Audio.announce(a.name.toLowerCase() + ' contra ' + (cfg.p2.boss ? 'Rei Sombra' : b.name.toLowerCase()));
      let gone = false; const go = () => { if (gone) return; gone = true; then(); };
      s.onclick = go; setTimeout(go, 2600);
    },

    // ---------- iniciar luta ----------
    fight(cfg) {
      // pré-carrega a arena antes de mostrar a luta
      SC.withFighters([cfg.p1.id, cfg.p2.id], () => M.versus(cfg, () => { $('#ui').innerHTML = ''; SC.Game.startMatch(cfg); }));
    },

    // ---------- resultados ----------
    results(res, buttons, extra = '') {
      SC.Game.quitMatch();
      const w = res.winner.def;
      SC.Audio.playMusic(res.humanWon ? 'victory' : 'story');
      // telas diferentes: vitória (raios dourados, brilho) e derrota (tons frios, o seu lutador abatido ao fundo)
      const won = res.humanWon, wf = res.winner, lf = (res.fighters || []).find((f) => f !== wf);
      const wname = wf.customLabel ? wf.label : wf.boss ? 'REI SOMBRA' : w.name;
      const hpPct = Math.round(Math.max(0, wf.hp / wf.maxHp) * 100);
      const s = this.screen('results ' + (won ? 'win' : 'lose'), `<div class="res-rays"></div><div class="res-art"></div><div class="res-info">
        <h2 data-t="${won ? 'VITÓRIA!' : 'DERROTA'}">${won ? 'VITÓRIA!' : 'DERROTA'}</h2>
        <h3 style="color:${wf.boss || wf.layer === 'shadow' ? '#e7a6ff' : w.colors.accent}">${esc(wname)} VENCE</h3>
        <p class="quote">“${esc(wf.boss || wf.layer === 'shadow' ? 'Sua forma agora me pertence...' : w.quote)}”</p>
        <div class="res-stats"><div><b>${res.stats.maxCombo}</b><small>maior combo</small></div><div><b>${hpPct}%</b><small>vida restante</small></div>
          <div><b>${wf.roundWins || 1}</b><small>rounds</small></div>${res.stats.perfect && won ? '<div class="gold"><b>★</b><small>perfeito</small></div>' : ''}</div>
        ${extra}<div class="res-btns"></div></div>`);
      const ra = s.querySelector('.res-art');
      if (!won && lf) { const a2 = art(lf.def, false, false, 'art loser'); ra.appendChild(a2); }
      ra.appendChild(art(w, true, wf.boss || wf.layer === 'shadow', 'art big'));
      SC.Audio.sfx(won ? 'bell' : 'gong');
      const B = s.querySelector('.res-btns');
      buttons.forEach(([l, fn, c]) => this.btn(B, l, fn, c || ''));
    },

    // ---------- JOGAR (luta rápida) ----------
    quickPlay(p1) {
      this.select({ title: 'LUTA RÁPIDA', p1, done: (id) => {
        const opp = SC.pick(SC.FIGHTERS.filter((f) => f.id !== id)).id;
        const cfg = { mode: 'quick', p1: { id }, p2: { id: opp, ai: SC.Save.settings.difficulty }, stage: SC.randi(0, 4) };
        cfg.onEnd = (res) => M.results(res, [['PRÓXIMA LUTA', () => M.quickPlayAgain(id)], ['REVANCHE', () => M.fight(Object.assign({}, cfg))], ['PERSONAGENS', () => M.quickPlay()], ['MENU', () => M.main(), 'back']]);
        M.fight(cfg);
      } });
    },
    quickPlayAgain(id) {
      const opp = SC.pick(SC.FIGHTERS.filter((f) => f.id !== id)).id;
      const cfg = { mode: 'quick', p1: { id }, p2: { id: opp, ai: SC.Save.settings.difficulty }, stage: SC.randi(0, 4) };
      cfg.onEnd = (res) => M.results(res, [['PRÓXIMA LUTA', () => M.quickPlayAgain(id)], ['REVANCHE', () => M.fight(Object.assign({}, cfg))], ['MENU', () => M.main(), 'back']]);
      M.fight(cfg);
    },

    // ---------- VERSUS ----------
    versusSelect() {
      this.select({ title: 'VERSUS', pickP2: true, showDiff: true, allow2P: true, done: (a, b, o) => {
        M.stageSelect((stage) => {
          const cfg = { mode: o.p2Human ? 'versus2p' : 'versus', p1: { id: a, label: o.p2Human ? 'J1 · ' + SC.fighterById(a).name : null }, p2: o.p2Human ? { id: b, pad: 1, label: 'J2 · ' + SC.fighterById(b).name } : { id: b, ai: o.diff }, stage };
          cfg.onEnd = (res) => M.results(res, [['REVANCHE', () => M.fight(Object.assign({}, cfg))], ['TROCAR PERSONAGENS', () => M.versusSelect()], ['MENU', () => M.main(), 'back']]);
          M.fight(cfg);
        }, () => M.versusSelect());
      } });
    },

    // ---------- TREINAMENTO ----------
    trainingSelect() {
      this.select({ title: 'TREINAMENTO', pickP2: true, done: (a, b) => {
        const cfg = { mode: 'training', training: true, p1: { id: a }, p2: { id: b, ai: 'normal' }, stage: SC.randi(0, 4), label: 'TREINO' };
        cfg.onEnd = () => M.trainingSelect();
        SC.withFighters([cfg.p1.id, cfg.p2.id], () => { $('#ui').innerHTML = ''; SC.Game.startMatch(cfg); });
        SC.Game.match.dummy = 'stand';
      } });
    },

    // ---------- ARCADE ----------
    arcadeSelect() {
      this.select({ title: 'ARCADE', showDiff: true, badge: (d) => SC.Save.progress.arcadeCleared[d.id] ? '★' : '', done: (id, _, o) => {
        const ladder = shuffle(SC.FIGHTERS.filter((f) => f.id !== id).map((f) => f.id));
        SC.Save.data.session = { mode: 'arcade', char: id, ladder, idx: 0, diff: o.diff, stages: ladder.map(() => SC.randi(0, 4)) };
        SC.Save.save(); M.arcadeNext();
      } });
    },
    arcadeNext() {
      const S = SC.Save.data.session;
      const s = this.screen('ladder', `<h2>ARCADE · ${esc(SC.fighterById(S.char).name)}</h2><div class="tower"></div><div class="sel-foot"></div>`);
      const T = s.querySelector('.tower');
      const list = S.ladder.concat(['BOSS']);
      list.forEach((id, i) => {
        const boss = id === 'BOSS', d = SC.fighterById(boss ? S.char : id);
        const row = el('div', 'tier' + (i < S.idx ? ' done' : i === S.idx ? ' now' : '') + (boss ? ' boss' : ''));
        const im = el('img'); im.src = SC.rigs[d.id].portrait(96).toDataURL(); if (boss) im.className = 'shadow-boss'; row.appendChild(im);
        row.appendChild(el('span', '', `${i + 1}. ${esc(boss ? 'REI SOMBRA' : d.name)}`));
        T.appendChild(row);
      });
      const F = s.querySelector('.sel-foot');
      this.btn(F, '◀ MENU', () => M.main(), 'back');
      this.btn(F, 'LUTAR ▶', () => {
        const boss = S.idx >= S.ladder.length;
        const cfg = { mode: 'arcade', p1: { id: S.char }, p2: boss ? { id: S.char, ai: 'boss', boss: true, hpMul: 1.35, dmgMul: 1.1 } : { id: S.ladder[S.idx], ai: S.diff },
          stage: boss ? 4 : S.stages[S.idx], music: boss ? 'boss' : undefined, label: boss ? 'CHEFE FINAL' : `LUTA ${S.idx + 1} DE ${S.ladder.length + 1}` };
        cfg.onEnd = (res) => {
          if (res.humanWon) {
            S.idx++; SC.Save.save();
            if (S.idx > S.ladder.length) {
              SC.Save.progress.arcadeCleared[S.char] = true; SC.Save.data.session = null; SC.Save.save();
              M.results(res, [['MENU', () => M.main()]], '<p class="gold big">ARCADE CONCLUÍDO! ★</p>');
            } else M.results(res, [['CONTINUAR ▶', () => M.arcadeNext(), 'primary'], ['MENU', () => M.main(), 'back']]);
          } else M.results(res, [['TENTAR DE NOVO', () => M.fight(Object.assign({}, cfg)), 'primary'], ['DESISTIR', () => { SC.Save.data.session = null; SC.Save.save(); M.main(); }, 'back']], '<p>CONTINUAR?</p>');
        };
        M.fight(cfg);
      }, 'primary');
    },

    // ---------- TORNEIO ----------
    tournamentSelect() {
      this.select({ title: 'TORNEIO', showDiff: true, done: (id, _, o) => {
        // chave de 8: você + até 7 rivais; vagas que sobrarem viram guerreiros-sombra
        const others = shuffle(SC.FIGHTERS.filter((f) => f.id !== id).map((f) => ({ id: f.id }))).slice(0, 7);
        const shadows = shuffle(SC.FIGHTERS.map((f) => f.id)).slice(0, Math.max(0, 7 - others.length)).map((x) => ({ id: x, boss: true }));
        const ents = shuffle([{ id, you: true }].concat(others, shadows));
        SC.Save.data.session = { mode: 'tournament', char: id, diff: o.diff, rounds: [ents], round: 0 };
        SC.Save.save(); M.tournamentBracket();
      } });
    },
    tournamentBracket() {
      const S = SC.Save.data.session;
      const names = ['QUARTAS DE FINAL', 'SEMIFINAL', 'FINAL'];
      const s = this.screen('bracket', `<h2>TORNEIO STREET CHAMPIONS</h2><div class="brk"></div><div class="sel-foot"></div>`);
      const B = s.querySelector('.brk');
      for (let r = 0; r < 4; r++) {
        const col = el('div', 'brk-col'); col.appendChild(el('h4', '', r < 3 ? names[r] : 'CAMPEÃO'));
        const ents = S.rounds[r] || [];
        const n = 8 >> r;
        for (let i = 0; i < n; i++) {
          const e = ents[i]; const cell = el('div', 'brk-cell' + (e && e.you ? ' you' : ''));
          if (e) { const d = SC.fighterById(e.id); const im = el('img'); im.src = SC.rigs[d.id].portrait(64).toDataURL(); if (e.boss) im.className = 'shadow-boss'; cell.appendChild(im); cell.appendChild(el('span', '', esc(e.boss ? 'SOMBRA ' + d.name.split(' ')[0] : d.name))); }
          else cell.appendChild(el('span', 'tbd', '???'));
          col.appendChild(cell);
        }
        B.appendChild(col);
      }
      const F = s.querySelector('.sel-foot');
      this.btn(F, '◀ MENU', () => M.main(), 'back');
      const cur = S.rounds[S.round];
      const youIdx = cur.findIndex((e) => e.you);
      if (S.round >= 3 || youIdx < 0) {
        const champ = S.round >= 3 ? S.rounds[3][0] : null;
        if (champ && champ.you) { SC.Save.progress.tournamentsWon++; }
        SC.Save.data.session = null; SC.Save.save();
        s.querySelector('h2').textContent = champ && champ.you ? 'VOCÊ É O CAMPEÃO!' : 'ELIMINADO DO TORNEIO';
        return;
      }
      const opp = cur[youIdx ^ 1];
      this.btn(F, `LUTAR: ${names[S.round]} ▶`, () => {
        const cfg = { mode: 'tournament', p1: { id: S.char }, p2: { id: opp.id, ai: opp.boss ? 'hard' : S.diff, boss: opp.boss, hpMul: opp.boss ? 1.2 : 1 },
          stage: SC.randi(0, 4), label: names[S.round] + ' DO TORNEIO' };
        cfg.onEnd = (res) => {
          const next = [];
          for (let i = 0; i < cur.length; i += 2) {
            const a = cur[i], b = cur[i + 1];
            if (a.you || b.you) next.push(res.humanWon ? (a.you ? a : b) : (a.you ? b : a));
            else { const pa = M.power(a), pb = M.power(b); next.push(Math.random() < pa / (pa + pb) ? a : b); }
          }
          S.rounds[S.round + 1] = next; S.round++; SC.Save.save();
          M.results(res, [['VER CHAVEAMENTO ▶', () => M.tournamentBracket(), 'primary']]);
        };
        M.fight(cfg);
      }, 'primary');
    },
    power(e) { const s = SC.fighterById(e.id).stats; return s.speed + s.strength + s.defense + (e.boss ? 4 : 0); },

    // ---------- MODO HISTÓRIA ----------
    // escolha: campanha "O Grande Torneio" (cutscenes) ou as histórias individuais (8 x 5 capítulos)
    storyHub() {
      SC.Audio.playMusic('story');
      const C = SC.Campaign, p = C.prog(), n = C.CH.length;
      const s = this.screen('story-hub', `<h2>MODO HISTÓRIA</h2><div class="hub">
        <div class="hub-card camp"><h3>O GRANDE TORNEIO</h3><p>Campanha cinematográfica: ${n} capítulos em 4 atos, com todos os lutadores, alianças, traições e chefes.</p>
          <div class="hub-bar"><i style="width:${Math.round(p.done.length / n * 100)}%"></i></div><small>${p.done.length}/${n} capítulos</small><div class="res-btns"></div></div>
        <div class="hub-card ind"><h3>HISTÓRIAS INDIVIDUAIS</h3><p>A jornada de cada lutador em 5 capítulos, com rival, desafios e final próprio.</p><div class="res-btns"></div></div>
      </div><div class="sel-foot"></div>`);
      const [b1, b2] = s.querySelectorAll('.res-btns');
      this.btn(b1, p.chapter > 0 && p.chapter < n ? `CONTINUAR · CAP. ${p.chapter + 1} ▶` : 'COMEÇAR ▶', () => C.start(), 'primary');
      this.btn(b1, 'CAPÍTULOS', () => M.campaignMenu());
      this.btn(b2, 'ESCOLHER LUTADOR ▶', () => M.storySelect());
      this.btn(s.querySelector('.sel-foot'), '◀ VOLTAR', () => M.main(), 'back');
    },
    campaignMenu() {
      SC.Audio.playMusic('story');
      const C = SC.Campaign, p = C.prog();
      const s = this.screen('campaign', `<h2>O GRANDE TORNEIO</h2><div class="ch-list"></div><div class="sel-foot"></div>`);
      const L = s.querySelector('.ch-list');
      let act = '';
      C.CH.forEach((ch, i) => {
        if (ch.act !== act) { act = ch.act; L.appendChild(el('div', 'ch-act', esc(act))); }
        const open = i <= p.chapter, done = p.done.includes(ch.n), h = SC.fighterById(ch.hero), o = SC.fighterById(ch.opp);
        const b = el('button', 'ch-item' + (open ? '' : ' locked') + (done ? ' done' : ''));
        const ph = el('img'); ph.src = SC.rigs[ch.hero].portrait(56).toDataURL(); b.appendChild(ph);
        b.appendChild(el('span', 'ch-txt', `<b>${ch.n}. ${esc(open ? ch.title : '???')}</b><span class="vsl"><i style="color:${h.colors.accent}">${esc(h.name)}</i> vs <i class="${ch.oppShadow || ch.oppBoss ? 'shadow' : ''}">${esc(open ? (ch.oppLabel || (ch.oppBoss ? 'REI SOMBRA' : o.name)) : '???')}</i></span>`));
        b.appendChild(el('span', 'ch-st', done ? '★' : open ? '▶' : '🔒'));
        if (open) b.onclick = () => { SC.Audio.sfx('menuOk'); C.chapter(i); };
        L.appendChild(b);
      });
      const f = s.querySelector('.sel-foot');
      if (p.seenPrologue) this.btn(f, 'VER ABERTURA', () => C.prologue(() => M.campaignMenu()));
      if (p.done.includes(C.CH.length)) this.btn(f, 'VER EPÍLOGO', () => SC.Cutscene.play(C.EPILOGUE, { stage: 1, music: 'ending', onDone: () => M.campaignMenu() }));
      this.btn(f, '◀ VOLTAR', () => M.storyHub(), 'back');
      const cur = L.querySelectorAll('.ch-item')[Math.min(p.chapter, C.CH.length - 1)]; if (cur) cur.scrollIntoView({ block: 'center' });
    },
    chapterDone(ch, res, next) {
      SC.Audio.playMusic('victory');
      const st = res.stats || {}, h = SC.fighterById(ch.hero);
      const s = this.screen('chapter-done', `<div class="cd-art"></div><div class="cd-info"><small>${esc(ch.act)}</small><h2>CAPÍTULO ${ch.n} CONCLUÍDO</h2>
        <h3 style="color:${h.colors.accent}">${esc(ch.title)}</h3><p class="cd-stats">${res.humanWon ? 'VITÓRIA' : 'A HISTÓRIA SEGUE...'}${st.maxCombo ? ` · maior combo ${st.maxCombo}` : ''}${st.perfect ? ' · PERFEITO' : ''}</p>
        <div class="res-btns"></div></div>`);
      s.querySelector('.cd-art').appendChild(art(h, true, false, 'art big'));
      this.btn(s.querySelector('.res-btns'), 'PRÓXIMO CAPÍTULO ▶', next, 'primary');
      this.btn(s.querySelector('.res-btns'), 'CAPÍTULOS', () => M.campaignMenu());
      this.btn(s.querySelector('.res-btns'), 'MENU', () => M.main(), 'back');
    },
    campaignEnd() {
      SC.Audio.playMusic('ending');
      const s = this.screen('story-text ending', `<div class="st-box"><h2>O GRANDE TORNEIO</h2><h4>CAMPANHA CONCLUÍDA ★</h4>
        <p>Todas as sombras voltaram a ter rosto. Obrigado por jogar!</p><div class="credits">STREET CHAMPIONS</div><div class="res-btns"></div></div>`);
      this.btn(s.querySelector('.res-btns'), 'CAPÍTULOS', () => M.campaignMenu(), 'primary');
      this.btn(s.querySelector('.res-btns'), 'MENU PRINCIPAL', () => M.main(), 'back');
    },
    storySelect() {
      this.select({ title: 'HISTÓRIAS INDIVIDUAIS', back: () => M.storyHub(), badge: (d) => { const p = SC.Save.progress.story[d.id]; return p ? (p.completed ? '★' : `${p.chapter}/5`) : ''; },
        done: (id) => {
          const p = SC.Save.progress.story[id];
          if (p && p.completed) p.chapter = 0;
          SC.Save.data.session = { mode: 'story', char: id }; SC.Save.save();
          if (!p || p.chapter === 0) M.storyPrologue(id); else M.storyChapter(id);
        } });
    },
    storyPrologue(id) {
      const d = SC.fighterById(id), st = SC.STORY.characters[id];
      SC.Audio.playMusic('story');
      const s = this.screen('story-text', `<div class="st-art"></div><div class="st-box"><h2 style="color:${d.colors.accent}">${esc(d.name)}</h2><h4>PRÓLOGO</h4><p></p><div class="res-btns"></div></div>`);
      s.querySelector('.st-art').appendChild(art(d, true, false, 'art big'));
      typewriter(s.querySelector('p'), st.prologue);
      this.btn(s.querySelector('.res-btns'), 'COMEÇAR ▶', () => M.storyChapter(id), 'primary');
      this.btn(s.querySelector('.res-btns'), '◀ VOLTAR', () => M.storySelect(), 'back');
    },
    storyChapter(id) {
      const st = SC.STORY.characters[id];
      const prog = SC.Save.progress.story[id] || (SC.Save.progress.story[id] = { chapter: 0, completed: false });
      const idx = Math.min(prog.chapter, st.chapters.length - 1), ch = st.chapters[idx];
      const boss = ch.opp === 'boss', oppId = boss ? id : ch.opp;
      M.dialogue(id, oppId, boss, ch.pre, `CAPÍTULO ${idx + 1}${ch.rival ? ' · RIVAL' : boss ? ' · CHEFE FINAL' : ''}`, () => {
        const go = () => {
          const cfg = { mode: 'story', p1: { id }, stage: ch.stage, label: `CAPÍTULO ${idx + 1}`,
            p2: { id: oppId, ai: boss ? 'boss' : (idx >= 2 ? (SC.Save.settings.difficulty === 'easy' ? 'normal' : 'hard') : SC.Save.settings.difficulty), boss, hpMul: boss ? 1.35 : ch.challenge && ch.challenge.hpMul || 1, dmgMul: boss ? 1.1 : 1 },
            timeLimit: ch.challenge && ch.challenge.time, music: boss ? 'boss' : undefined };
          cfg.onEnd = (res) => {
            if (res.humanWon) {
              prog.chapter = idx + 1;
              if (prog.chapter >= st.chapters.length) { prog.completed = true; SC.Save.data.session = null; SC.Save.save(); M.storyEnding(id); return; }
              SC.Save.save();
              M.results(res, [['PRÓXIMO CAPÍTULO ▶', () => M.storyChapter(id), 'primary'], ['MENU', () => M.main(), 'back']]);
            } else M.results(res, [['TENTAR DE NOVO', () => M.storyChapter(id), 'primary'], ['MENU', () => M.main(), 'back']], ch.challenge ? `<p>${esc(ch.challenge.text)}</p>` : '');
          };
          M.fight(cfg);
        };
        if (ch.challenge) M.challengeCard(ch.challenge.text, go); else go();
      });
    },
    challengeCard(text, then) {
      const s = this.screen('challenge', `<h2>DESAFIO</h2><p>${esc(text)}</p><div class="res-btns"></div>`);
      SC.Audio.sfx('gong');
      this.btn(s.querySelector('.res-btns'), 'ACEITAR ▶', then, 'primary');
    },
    dialogue(pid, oid, boss, lines, title, then) {
      const pd = SC.fighterById(pid), od = SC.fighterById(oid);
      SC.Audio.playMusic(boss ? 'boss' : 'story');
      const s = this.screen('dialogue', `<div class="dl-title">${esc(title)}</div><div class="dl-l"></div><div class="dl-r"></div>
        <div class="dl-box"><h3></h3><p></p><small>toque para continuar</small></div><button class="btn small skip">PULAR ▶▶</button>`);
      s.querySelector('.dl-l').appendChild(art(pd, true));
      s.querySelector('.dl-r').appendChild(art(od, false, boss));
      let i = -1, tw = null;
      const nextLine = () => {
        if (tw && !tw.done) { tw.finish(); return; }
        i++;
        if (i >= lines.length) { then(); return; }
        const [who, text] = lines[i];
        const isP = who === 'p';
        s.querySelector('.dl-l').classList.toggle('dim', !isP);
        s.querySelector('.dl-r').classList.toggle('dim', isP);
        const name = isP ? pd.name : who === 'b' ? 'REI SOMBRA' : od.name;
        const h = s.querySelector('h3'); h.textContent = name; h.style.color = isP ? pd.colors.accent : who === 'b' ? '#d68cff' : od.colors.accent;
        s.querySelector('.dl-box').classList.toggle('right', !isP);
        tw = typewriter(s.querySelector('p'), text);
        SC.Audio.voice('attack', isP ? pd.voicePitch : who === 'b' ? 0.55 : od.voicePitch);
      };
      s.onclick = nextLine;
      s.querySelector('.skip').onclick = (e) => { e.stopPropagation(); then(); };
      nextLine();
    },
    storyEnding(id) {
      const d = SC.fighterById(id), st = SC.STORY.characters[id];
      SC.Audio.playMusic('victory');
      const s = this.screen('story-text ending', `<div class="st-art"></div><div class="st-box"><h2 style="color:${d.colors.accent}">${esc(d.name)}</h2><h4>FINAL</h4><p></p>
        <div class="credits">STREET CHAMPIONS · história concluída ★</div><div class="res-btns"></div></div>`);
      s.querySelector('.st-art').appendChild(art(d, true, false, 'art big'));
      typewriter(s.querySelector('p'), st.ending);
      this.btn(s.querySelector('.res-btns'), 'MENU PRINCIPAL', () => M.main(), 'primary');
    },

    // ---------- PERSONAGENS (galeria) ----------
    roster(sel = 0) {
      const s = this.screen('roster', `<div class="ro-list"></div><div class="ro-view"><canvas width="420" height="520"></canvas><div class="ro-anims"></div></div><div class="ro-info"></div>
        <div class="sel-foot"></div>`);
      const list = s.querySelector('.ro-list'), info = s.querySelector('.ro-info'), anims = s.querySelector('.ro-anims');
      const pv = new Preview(s.querySelector('canvas'), SC.FIGHTERS[sel]);
      M.preview = pv;
      const show = (i) => {
        const d = SC.FIGHTERS[i]; pv.setDef(d); pv.setAnim('intro');
        list.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
        info.innerHTML = `<h2 style="color:${d.colors.accent}">${esc(d.name)}</h2><em>${esc(d.title)}</em><p>${esc(d.bio)}</p>${statBars(d)}
          <h4>Habilidades especiais</h4>${Object.entries(d.specials).map(([k, x]) => `<div class="mv"><b>${esc(x.name)}</b> <span class="cmd">${{ neutral: 'ESPECIAL', forward: '▶ + ESPECIAL', down: '▼ + ESPECIAL' }[k]}</span> <span class="cost">${x.cost}% energia</span><br><small>${esc(x.desc)}</small></div>`).join('')}
          <h4>Finalização</h4><div class="mv"><b>${esc(d.finisher.name)}</b><br><small>${esc(d.finisher.desc)}</small></div>`;
      };
      SC.FIGHTERS.forEach((d, i) => { const b = el('button', 'ro-item'); const im = el('img'); im.src = SC.rigs[d.id].portrait(72).toDataURL(); b.appendChild(im); b.appendChild(el('span', '', esc(d.name))); b.onclick = () => { SC.Audio.sfx('menuMove'); show(i); }; list.appendChild(b); });
      SC.Anim.LIST.concat([['intro', 'Apresentação']]).forEach(([k, n]) => {
        const b = el('button', 'chip', n); b.onclick = () => { pv.loop = 0; pv.setAnim(k); anims.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b)); }; anims.appendChild(b);
      });
      show(sel);
      this.btn(s.querySelector('.sel-foot'), '◀ VOLTAR', () => M.main(), 'back');
      SC.Audio.playMusic('select');
    },

    // ---------- CONFIGURAÇÕES ----------
    settings(back, inGame) {
      const S = SC.Save.settings;
      const s = this.screen('settings' + (inGame ? ' overlay' : ''), `<h2>CONFIGURAÇÕES</h2><div class="set-grid"></div><div class="sel-foot"></div>`);
      const g = s.querySelector('.set-grid');
      const range = (key, label, min, max, step, after) => {
        const row = el('label', 'set', `<span>${label}</span>`);
        const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = S[key];
        const v = el('b', '', Math.round(S[key] * (max <= 1.5 ? 100 : 1)) + (max <= 1.5 ? '%' : ''));
        i.oninput = () => { S[key] = parseFloat(i.value); v.textContent = Math.round(S[key] * (max <= 1.5 ? 100 : 1)) + (max <= 1.5 ? '%' : ''); if (after) after(); SC.Save.save(); };
        row.appendChild(i); row.appendChild(v); g.appendChild(row);
      };
      const choice = (key, label, opts, after) => {
        const row = el('div', 'set', `<span>${label}</span>`); const seg = el('div', 'seg');
        opts.forEach(([val, n]) => { const b = el('button', 'segb' + (S[key] === val ? ' on' : ''), n); b.onclick = () => { S[key] = val; seg.querySelectorAll('.segb').forEach((x) => x.classList.toggle('on', x === b)); SC.Audio.sfx('menuMove'); if (after) after(); SC.Save.save(); }; seg.appendChild(b); });
        row.appendChild(seg); g.appendChild(row);
      };
      range('music', 'Música', 0, 1, 0.05, () => SC.Audio.applyVolumes());
      range('sfx', 'Efeitos sonoros', 0, 1, 0.05, () => { SC.Audio.applyVolumes(); SC.Audio.sfx('punch'); });
      range('voice', 'Vozes e narrador', 0, 1, 0.05, () => SC.Audio.applyVolumes());
      choice('announcer', 'Narrador', [[true, 'Ligado'], [false, 'Desligado']]);
      choice('charVoices', 'Falas dos lutadores', [[true, 'Voz + legenda'], [false, 'Só legenda']]);
      if (!inGame) {
        choice('menuVideo', 'Vídeo no menu', [[true, 'Ligado'], [false, 'Desligado']]);
        choice('presentations', 'Apresentação dos lutadores', [['full', 'Completa'], ['short', 'Curta'], ['off', 'Desligada']]);
        choice('difficulty', 'Dificuldade da CPU', Object.entries(DIFF));
        choice('roundTime', 'Tempo do round', [[60, '60s'], [99, '99s'], [150, '150s']]);
        choice('roundsToWin', 'Rounds para vencer', [[1, '1'], [2, '2'], [3, '3']]);
      }
      choice('quality', 'Qualidade gráfica', [['auto', 'Automática'], ['high', 'Alta'], ['medium', 'Média'], ['low', 'Baixa']], () => SC.Game.applyQuality());
      choice('effects', 'Efeitos gráficos (luz, sombras, reflexos)', [['full', 'Completos'], ['reduced', 'Reduzidos'], ['off', 'Mínimos']]);
      range('controlsOpacity', 'Opacidade dos botões', 0.2, 1, 0.05, () => SC.Input.applyTouchSettings());
      range('controlsScale', 'Tamanho dos botões', 0.75, 1.35, 0.05, () => SC.Input.applyTouchSettings());
      choice('vibration', 'Vibração', [[true, 'Ligada'], [false, 'Desligada']]);
      choice('showHitboxes', 'Mostrar caixas de colisão', [[false, 'Não'], [true, 'Sim']]);
      const F = s.querySelector('.sel-foot');
      this.btn(F, '◀ VOLTAR', back, 'back');
      if (!inGame) this.btn(F, 'APAGAR PROGRESSO', () => { if (confirm('Apagar todo o progresso salvo?')) { SC.Save.reset(); SC.Audio.applyVolumes(); M.main(); } }, 'danger');
    },

    // ---------- LISTA DE GOLPES ----------
    moveListHTML(def) {
      const N = SC.NORMALS;
      const rows = [
        ['Soco fraco', 'SOCO', 'J', N.LP.dmg], ['Soco forte', 'SOCO FORTE', 'U', N.HP.dmg], ['Chute fraco', 'CHUTE', 'K', N.LK.dmg], ['Chute forte (lança)', 'CHUTE FORTE', 'I', N.HK.dmg],
        ['Uppercut (lançador)', '▼ + SOCO FORTE', 'S + U', N.cHP.dmg], ['Rasteira (derruba)', '▼ + CHUTE FORTE', 'S + I', N.cHK.dmg], ['Chute baixo (defender agachado)', '▼ + CHUTE', 'S + K', N.cLK.dmg],
        ['Golpes aéreos (defender em pé)', 'no ar + botão', 'no ar + botão', N.jHK.dmg], ['Agarrão', 'AGARRAR (ou SOCO+CHUTE)', 'H', N.grab.dmg], ['Escapar do agarrão', 'AGARRAR no momento', 'H', '-'],
        ['Defesa alta / baixa', 'DEFESA (+ ▼)', 'L / Espaço', '-'], ['Esquiva com invencibilidade', 'DEFESA + ◀ ou ▶', 'L + A/D', '-'], ['Recuo rápido', '◀ ◀', 'A A', '-'], ['Corrida', '▶ ▶ (segure)', 'D D', '-'],
        ['Super pulo (persegue o rival lançado)', '▲ logo depois do uppercut', 'W', '-'], ['Dash aéreo', 'no ar: ▶ ▶ ou ◀ ◀', 'no ar: D D', '-'],
        ['Passo instantâneo (aparece nas costas; também no meio do combo)', 'DEFESA + ▶', 'L + D', '15–25 de energia'],
        ['Carregar energia (com aura)', 'segure DEFESA + ESPECIAL', 'segure L + O', '-'],
        ['SUPER GOLPE (rajada de ~20 golpes)', 'SUPER (energia cheia)', 'Y', '~280'],
      ];
      const sp = Object.entries(def.specials).map(([k, x]) => [x.name, { neutral: 'ESPECIAL', forward: '▶ + ESPECIAL', down: '▼ + ESPECIAL' }[k], { neutral: 'O', forward: 'D + O', down: 'S + O' }[k], x.dmg * (x.hits || x.proj && x.proj.hits || 1) + ` · ${x.cost}%`]);
      const tr = (r) => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`;
      return `<table class="moves"><tr><th>Golpe</th><th>Touch</th><th>Teclado</th><th>Dano</th></tr>${rows.map(tr).join('')}
        <tr class="sec"><td colspan="4">ESPECIAIS (consomem energia)</td></tr>${sp.map(tr).join('')}
        <tr class="sec"><td colspan="4">FINALIZAÇÃO: ${esc(def.finisher.name)} — quando aparecer “FINALIZE-O!”, aperte ESPECIAL</td></tr>
        <tr class="sec"><td colspan="4">SUPER: ${esc(SC.SUPER_NAMES[def.id] || 'Super golpe')} — com a energia cheia, aperte SUPER</td></tr>
        <tr class="sec"><td colspan="4">COMBOS: Soco → Chute → Soco forte → ▼Soco forte (lança) → ▲ super pulo → no ar: Soco → Chute → Soco forte → Chute forte (crava no chão e o rival quica) · no meio do combo: DEFESA + ▶ (passo instantâneo) e continue · qualquer golpe que acerte → ESPECIAL</td></tr></table>`;
    },

    // ---------- interface da luta ----------
    showFightUI(on) {
      const t = $('#touch'), p = $('#pauseBtn');
      if (on) {
        if (!t.dataset.built) { SC.Input.buildTouch(t); t.dataset.built = '1'; }
        const touch = SC.Input.isTouchDevice();
        t.classList.toggle('hidden', !touch); p.classList.remove('hidden');
        $('#ui').className = 'fighting';
        history.pushState({ fight: 1 }, '');
      } else {
        t.classList.add('hidden'); p.classList.add('hidden'); M.showFinishButton(false); M.showSkip(false);
        SC.Input.releaseAll();
      }
    },
    // botão de pular a apresentação cinematográfica
    showSkip(on) {
      let b = $('#skipCine');
      if (!b) {
        b = document.createElement('button'); b.id = 'skipCine'; b.className = 'btn small hidden'; b.textContent = 'PULAR ▶▶';
        b.onclick = (e) => { e.stopPropagation(); SC.Audio.sfx('menuOk'); if (SC.Game.match) SC.Game.match.skipPresentation(); };
        $('#stage').appendChild(b);
      }
      b.classList.toggle('hidden', !on);
      document.body.classList.toggle('cine', !!on);
    },
    showFinishButton(on) {
      const b = $('#finishBtn'); if (!b) return;
      b.classList.toggle('hidden', !on);
      if (on && !SC.Input.isTouchDevice()) { /* teclado: tecla O */ }
    },

    // ---------- pausa ----------
    pause() {
      const G = SC.Game; if (G.scene !== 'fight' || G.paused || !G.match) return;
      G.paused = true; document.body.classList.add('paused'); SC.Input.releaseAll(); SC.Audio.sfx('menuBack');
      const m = G.match;
      const ui = $('#ui'); ui.className = 'fighting';
      const s = el('div', 'screen pause overlay', `<h2>PAUSA</h2><div class="menu-list"></div>`);
      ui.innerHTML = ''; ui.appendChild(s);
      const L = s.querySelector('.menu-list');
      const resume = () => { ui.innerHTML = ''; document.body.classList.remove('paused'); G.paused = false; G.last = performance.now(); };
      this.btn(L, 'CONTINUAR', resume, 'primary');
      this.btn(L, 'LISTA DE GOLPES', () => {
        const human = m.fighters[m.humanSide];
        const o = el('div', 'screen movelist overlay', `<h2>${esc(human.def.name)} · GOLPES</h2><div class="ml">${M.moveListHTML(human.def)}</div><div class="sel-foot"></div>`);
        ui.innerHTML = ''; ui.appendChild(o); this.btn(o.querySelector('.sel-foot'), '◀ VOLTAR', () => { G.paused = false; M.pause(); }, 'back');
      });
      if (m.training) {
        const modes = [['stand', 'Parado'], ['block', 'Defendendo'], ['crouch', 'Agachado'], ['jump', 'Pulando'], ['cpu', 'CPU']];
        const row = el('div', 'seg'); modes.forEach(([k, n]) => { const b = el('button', 'segb' + (m.dummy === k ? ' on' : ''), 'Boneco: ' + n); b.onclick = () => { m.dummy = k; row.querySelectorAll('.segb').forEach((x) => x.classList.toggle('on', x === b)); }; row.appendChild(b); });
        L.appendChild(row);
        this.btn(L, m.showBoxes ? 'OCULTAR CAIXAS DE COLISÃO' : 'MOSTRAR CAIXAS DE COLISÃO', () => { m.showBoxes = !m.showBoxes; resume(); });
        this.btn(L, m.infiniteEnergy ? 'ENERGIA INFINITA: SIM' : 'ENERGIA INFINITA: NÃO', () => { m.infiniteEnergy = !m.infiniteEnergy; resume(); });
        this.btn(L, 'REPOSICIONAR', () => { m.startRound(false); m.setPhase('fight'); resume(); });
      } else this.btn(L, 'REINICIAR LUTA', () => { resume(); const cfg = m.cfg; G.quitMatch(); M.fight(cfg); });
      this.btn(L, 'CONFIGURAÇÕES', () => M.settings(() => { G.paused = false; M.pause(); }, true));
      this.btn(L, 'SAIR PARA O MENU', () => { document.body.classList.remove('paused'); G.quitMatch(); ui.className = ''; M.main(); }, 'back');
    },
  };

  function typewriter(p, text) {
    p.textContent = ''; let i = 0;
    const o = { done: false, finish() { clearInterval(iv); p.textContent = text; o.done = true; } };
    const iv = setInterval(() => { i += 2; p.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(iv); o.done = true; } }, 28);
    return o;
  }

  // teclado / controle nos menus: setas movem o foco, Enter confirma, Esc volta
  window.addEventListener('keydown', (e) => {
    if (SC.Game.scene === 'fight' && !SC.Game.paused) return;
    const btns = [...document.querySelectorAll('#ui button:not([disabled])')].filter((b) => b.offsetParent);
    if (!btns.length) return;
    const i = btns.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(e.code)) { e.preventDefault(); btns[(i + 1) % btns.length].focus(); SC.Audio.sfx('menuMove'); }
    if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(e.code)) { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); SC.Audio.sfx('menuMove'); }
    if (e.code === 'KeyJ' && i >= 0) btns[i].click();
    if (e.code === 'Escape' && SC.Game.paused && document.querySelector('.pause .primary')) { document.querySelector('.pause .primary').click(); return; }
    if (e.code === 'Escape') { const b = btns.find((x) => x.classList.contains('back')); if (b) b.click(); }
  });
  // botão "voltar" do Android: pausa a luta
  window.addEventListener('popstate', () => { if (SC.Game.scene === 'fight') { M.pause(); history.pushState({ fight: 1 }, ''); } });

  SC.Preview = Preview;
})(window.SC);
