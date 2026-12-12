/* Telas: título, menu principal, seleção de lutadores e arenas, história, opções, resultados. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};
  const W = KA.W, H = KA.H;
  const T = (...a) => KA.text(...a);

  // ---------- configurações salvas ----------
  const DEF = { level: 'normal', rounds: 2, time: 99, sound: true, music: true, touch: 'auto', story: 0 };
  KA.settings = Object.assign({}, DEF);
  try { Object.assign(KA.settings, JSON.parse(localStorage.getItem('arenaki') || '{}')); } catch (e) { /* sem armazenamento */ }
  KA.saveSettings = () => { try { localStorage.setItem('arenaki', JSON.stringify(KA.settings)); } catch (e) { /* ok */ } };
  KA.applySettings = () => { KA.Audio.enabled = KA.settings.sound; KA.Audio.music = KA.settings.music; KA.Input.showTouch = KA.settings.touch; };

  // ---------- utilitários de menu ----------
  function listMenu(scene, items, y0, gap, w) {
    const m = KA.Input.menu;
    if (m.up) { scene.sel = (scene.sel + items.length - 1) % items.length; KA.Audio.play('menu'); }
    if (m.down) { scene.sel = (scene.sel + 1) % items.length; KA.Audio.play('menu'); }
    let act = null;
    if (m.ok) act = items[scene.sel];
    for (const t of KA.Input.consumeTaps()) {
      items.forEach((it, i) => { const y = y0 + i * gap; if (Math.abs(t.y - y) < gap / 2 && Math.abs(t.x - W / 2) < w / 2) { scene.sel = i; act = it; } });
      if (t.x < 50 && t.y < 30) scene.backTap = true;
    }
    return act;
  }
  function drawList(ctx, items, sel, y0, gap, w, size) {
    items.forEach((it, i) => {
      const y = y0 + i * gap, s = i === sel;
      ctx.fillStyle = s ? 'rgba(255,200,90,0.22)' : 'rgba(10,8,24,0.55)';
      ctx.fillRect(W / 2 - w / 2, y - gap / 2 + 2, w, gap - 4);
      if (s) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 1; ctx.strokeRect(W / 2 - w / 2 + 0.5, y - gap / 2 + 2.5, w - 1, gap - 5); }
      T(ctx, typeof it === 'string' ? it : it.label, W / 2, y, size || 10, s ? '#ffe08a' : '#ffffff', 'center');
    });
  }
  function backButton(ctx) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(4, 4, 40, 18); T(ctx, '‹ VOLTAR', 24, 13, 6, '#fff', 'center'); }
  function wantsBack(scene) { const b = KA.Input.menu.back || scene.backTap; scene.backTap = false; if (b) KA.Audio.play('back'); return b; }

  // fundo animado compartilhado pelos menus
  let bgStage = null, bgT = 0;
  function menuBack(ctx, dim) {
    if (!bgStage) bgStage = new KA.Stage('sky');
    bgT++;
    const cam = KA.Cam;
    cam.x = 800 + Math.sin(bgT / 400) * 200; cam.yw = -120 - Math.sin(bgT / 300) * 30; cam.zoom = 1; cam.sx = cam.sy = 0;
    bgStage.update();
    bgStage.drawBack(ctx, cam, bgT);
    bgStage.drawAmbient(ctx);
    ctx.fillStyle = 'rgba(8,4,24,' + (dim === undefined ? 0.45 : dim) + ')'; ctx.fillRect(0, 0, W, H);
  }
  KA.menuBack = menuBack;
  function drawSprite(ctx, ch, form, anim, t, x, y, scale, flip) {
    const S = KA.Sprites, img = S.get(ch, form, anim, S.frameAt(anim, t));
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -S.OX * scale, -S.OY * scale, S.SW * scale, S.SH * scale);
    ctx.restore();
  }
  KA.drawSprite = drawSprite;
  function logo(ctx, y, t) {
    const pulse = 1 + Math.sin(t / 20) * 0.03;
    ctx.save(); ctx.translate(W / 2, y); ctx.scale(pulse, pulse);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6;
    ctx.drawImage(KA.glow('#ff7a1a'), -150, -50, 300, 100);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    T(ctx, 'ARENA KI', 0, 0, 40, '#ffd23a', 'center', '#3a0a00');
    T(ctx, 'FÚRIA CELESTE', 0, 30, 13, '#ffffff', 'center', '#3a0a00');
    ctx.restore();
  }

  // =====================================================================
  class Title {
    constructor() { this.t = 0; KA.Audio.music_play('menu'); }
    update() {
      this.t++;
      const m = KA.Input.menu, taps = KA.Input.consumeTaps();
      if (m.ok || taps.length) { KA.Audio.init(); KA.Audio.play('ok'); KA.Audio.music_play('menu'); KA.Game.go(new MainMenu()); }
    }
    draw(ctx) {
      menuBack(ctx, 0.25);
      const R = KA.ROSTER, t = this.t;
      // lutadores voando pela tela
      R.forEach((ch, i) => {
        const x = ((t * (0.6 + i * 0.15) + i * 130) % (W + 160)) - 80;
        const y = 150 + Math.sin(t / 40 + i * 1.7) * 30 + (i % 2) * 40;
        drawSprite(ctx, ch, Math.floor(t / 300 + i) % ch.forms.length, 'flyF', t, x, y, 1.2, false);
      });
      logo(ctx, 80, t);
      if (t % 60 < 40) T(ctx, KA.Input.touchActive ? 'TOQUE PARA COMEÇAR' : 'APERTE ENTER OU TOQUE', W / 2, 220, 10, '#ffffff', 'center');
      T(ctx, 'personagens e arte originais • gerados em pixel art', W / 2, H - 8, 6, '#ffffffaa', 'center');
    }
  }

  class MainMenu {
    constructor() { this.sel = 0; this.t = 0; this.items = [
      { id: 'story', label: 'MODO HISTÓRIA' }, { id: 'cpu', label: 'CONTRA CPU' }, { id: 'vs', label: 'VERSUS (2 JOGADORES)' },
      { id: 'training', label: 'TREINAMENTO' }, { id: 'demo', label: 'CPU x CPU (DEMONSTRAÇÃO)' }, { id: 'options', label: 'OPÇÕES' }, { id: 'help', label: 'CONTROLES' }]; }
    update() {
      this.t++;
      const a = listMenu(this, this.items, 96, 21, 220);
      if (wantsBack(this)) { KA.Game.go(new Title()); return; }
      if (!a) return;
      KA.Audio.play('ok');
      switch (a.id) {
        case 'story': KA.Game.go(new StoryMenu()); break;
        case 'cpu': case 'vs': case 'training': case 'demo': KA.Game.go(new CharSelect(a.id)); break;
        case 'options': KA.Game.go(new Options()); break;
        case 'help': KA.Game.go(new Help()); break;
      }
    }
    draw(ctx) {
      menuBack(ctx);
      logo(ctx, 40, this.t);
      drawList(ctx, this.items, this.sel, 96, 21, 220, 10);
      backButton(ctx);
    }
  }

  // =====================================================================
  class CharSelect {
    constructor(mode, story) {
      this.mode = mode; this.t = 0;
      this.cur = [0, 1]; this.locked = [false, false];
      this.picking = 0; // no modo CPU o P1 escolhe os dois
      this.form = [0, 0];
    }
    update() {
      this.t++;
      const R = KA.ROSTER, n = R.length;
      const two = this.mode === 'vs';
      // P1 (teclado/gamepad/toque) controla o lado que está escolhendo; P2 controla o seu lado no versus
      const m = KA.Input.menu;
      const side = two ? 0 : this.picking;
      if (!this.locked[side]) {
        if (m.left) { this.cur[side] = (this.cur[side] + n - 1) % n; this.form[side] = 0; KA.Audio.play('menu'); }
        if (m.right) { this.cur[side] = (this.cur[side] + 1) % n; this.form[side] = 0; KA.Audio.play('menu'); }
        if (m.up || m.down) { const c = R[this.cur[side]]; this.form[side] = (this.form[side] + (m.up ? 1 : c.forms.length - 1)) % c.forms.length; KA.Audio.play('menu'); }
        if (m.ok) this.lock(side);
      }
      if (two) {
        const p2 = KA.Input.slots[1];
        if (!this.locked[1]) {
          if (p2.pressed.a || p2.pressed.f) this.lock(1);
          this._p2x = this._p2x || 0;
          const dx = Math.round(p2.x);
          if (dx !== this._p2x && dx !== 0) { this.cur[1] = (this.cur[1] + n + dx) % n; KA.Audio.play('menu'); }
          this._p2x = dx;
        } else if (p2.pressed.b) this.locked[1] = false;
      }
      for (const t of KA.Input.consumeTaps()) {
        if (t.x < 50 && t.y < 30) { this.backTap = true; continue; }
        for (let i = 0; i < n; i++) {
          const cx = this.cardX(i);
          if (Math.abs(t.x - cx) < 22 && Math.abs(t.y - 236) < 24) {
            const sd = two ? (this.locked[0] ? 1 : 0) : this.picking;
            if (this.cur[sd] === i && !this.locked[sd]) this.lock(sd); else if (!this.locked[sd]) { this.cur[sd] = i; this.form[sd] = 0; KA.Audio.play('menu'); }
          }
        }
        // trocar forma tocando no lutador grande
        for (let s = 0; s < 2; s++) {
          const x = s === 0 ? 96 : W - 96;
          if (Math.abs(t.x - x) < 50 && t.y > 60 && t.y < 190 && !this.locked[s]) { const c = R[this.cur[s]]; this.form[s] = (this.form[s] + 1) % c.forms.length; KA.Audio.play('menu'); }
        }
      }
      if (wantsBack(this)) {
        if (two && (this.locked[0] || this.locked[1])) { this.locked = [false, false]; }
        else if (!two && this.picking === 1) { this.picking = 0; this.locked[0] = false; }
        else KA.Game.go(new MainMenu());
        return;
      }
      if (this.locked[0] && this.locked[1]) {
        this.doneT = (this.doneT || 0) + 1;
        if (this.doneT > 30) KA.Game.go(new StageSelect(this.mode, R[this.cur[0]].id, R[this.cur[1]].id));
      }
    }
    lock(side) {
      this.locked[side] = true; KA.Audio.play('ok');
      if (this.mode !== 'vs' && side === 0) { this.picking = 1; if (this.cur[1] === this.cur[0]) this.cur[1] = (this.cur[0] + 1) % KA.ROSTER.length; }
    }
    cardX(i) { return W / 2 + (i - (KA.ROSTER.length - 1) / 2) * 46; }
    draw(ctx) {
      menuBack(ctx, 0.55);
      const R = KA.ROSTER;
      const title = { cpu: 'CONTRA CPU', vs: 'VERSUS', training: 'TREINAMENTO', demo: 'CPU x CPU' }[this.mode];
      T(ctx, 'ESCOLHA OS LUTADORES — ' + title, W / 2, 14, 10, '#ffe08a', 'center');
      for (let s = 0; s < 2; s++) {
        const ch = R[this.cur[s]], x = s === 0 ? 96 : W - 96;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5;
        ctx.drawImage(KA.glow(ch.forms[this.form[s]].aura || ch.ki.color), x - 70, 40, 140, 150);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        drawSprite(ctx, ch, this.form[s], this.locked[s] ? 'win' : 'idle', this.t, x, 178, 2.0, s === 1);
        const lab = s === 0 ? 'J1' : (this.mode === 'vs' ? 'J2' : (this.mode === 'training' ? 'BONECO' : 'CPU'));
        T(ctx, lab, x, 32, 9, s === 0 ? '#5ab0ff' : '#ff5a5a', 'center');
        T(ctx, ch.name, x, 44, 15, '#ffffff', 'center');
        T(ctx, ch.title, x, 57, 7, '#ffd23a', 'center');
        if (ch.forms.length > 1) T(ctx, '▲▼ forma: ' + ch.forms[this.form[s]].name, x, 188, 6, '#ffffffcc', 'center');
        // atributos
        const st = ch.stats, bars = [['VIDA', st.hp / 1300], ['FORÇA', st.pow / 1.3], ['DEFESA', st.def / 1.3], ['VELOC.', st.spd / 1.3]];
        const bx = s === 0 ? W / 2 - 90 : W / 2 + 16;
        bars.forEach((b, i) => {
          const y = 76 + i * 13;
          T(ctx, b[0], bx, y, 6, '#ffffff', 'left');
          ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(bx, y + 4, 70, 4);
          ctx.fillStyle = ch.ki.color; ctx.fillRect(bx, y + 4, 70 * Math.min(1, b[1]), 4);
        });
        T(ctx, 'ESP: ' + ch.special.name, bx, 134, 5, '#ffffffcc', 'left');
        T(ctx, 'SUP: ' + ch.super.name, bx, 143, 5, '#ffffffcc', 'left');
        if (this.locked[s]) T(ctx, 'PRONTO!', x, 120, 14, '#5aff6a', 'center');
      }
      // cartões
      R.forEach((ch, i) => {
        const x = this.cardX(i), y = 236;
        ctx.fillStyle = '#100818'; ctx.fillRect(x - 20, y - 20, 40, 40);
        ctx.fillStyle = KA.hexA(ch.ki.color, 0.35); ctx.fillRect(x - 19, y - 19, 38, 38);
        ctx.drawImage(KA.Sprites.portrait(ch, 0), x - 18, y - 18, 36, 36);
        for (let s = 0; s < 2; s++) if (this.cur[s] === i) {
          ctx.strokeStyle = s === 0 ? '#5ab0ff' : '#ff5a5a'; ctx.lineWidth = 2;
          const o = s * 3; ctx.strokeRect(x - 21 - o, y - 21 - o, 42 + o * 2, 42 + o * 2);
        }
      });
      const hint = this.mode === 'vs' ? 'J1: ◄► e ENTER   •   J2: setas e 1/vírgula' : (this.picking === 0 ? 'Escolha o SEU lutador' : 'Agora escolha o ADVERSÁRIO');
      T(ctx, hint, W / 2, 205, 7, '#ffffff', 'center');
      backButton(ctx);
    }
  }

  class StageSelect {
    constructor(mode, p1, p2) {
      this.mode = mode; this.p1 = p1; this.p2 = p2; this.sel = 0; this.t = 0;
      this.thumbs = KA.STAGES.map((s) => makeThumb(s.id));
    }
    update() {
      this.t++;
      const m = KA.Input.menu, n = KA.STAGES.length + 1;
      if (m.left) { this.sel = (this.sel + n - 1) % n; KA.Audio.play('menu'); }
      if (m.right) { this.sel = (this.sel + 1) % n; KA.Audio.play('menu'); }
      let go = m.ok;
      for (const t of KA.Input.consumeTaps()) {
        if (t.x < 50 && t.y < 30) { this.backTap = true; continue; }
        for (let i = 0; i < n; i++) { const [x, y] = this.pos(i); if (Math.abs(t.x - x) < 52 && Math.abs(t.y - y) < 34) { if (this.sel === i) go = true; this.sel = i; KA.Audio.play('menu'); } }
      }
      if (wantsBack(this)) { KA.Game.go(new CharSelect(this.mode)); return; }
      if (go) {
        KA.Audio.play('ok');
        let sid = this.sel < KA.STAGES.length ? KA.STAGES[this.sel].id : KA.STAGES[(Math.random() * KA.STAGES.length) | 0].id;
        startBattle({ mode: this.mode, p1: this.p1, p2: this.p2, stage: sid });
      }
    }
    pos(i) { return [W / 2 + ((i % 3) - 1) * 120, 92 + Math.floor(i / 3) * 84]; }
    draw(ctx) {
      menuBack(ctx, 0.6);
      T(ctx, 'ESCOLHA A ARENA', W / 2, 18, 13, '#ffe08a', 'center');
      const n = KA.STAGES.length + 1;
      for (let i = 0; i < n; i++) {
        const [x, y] = this.pos(i), s = i === this.sel;
        ctx.fillStyle = s ? '#ffd23a' : '#100818'; ctx.fillRect(x - 52, y - 32, 104, 64);
        if (i < KA.STAGES.length) ctx.drawImage(this.thumbs[i], x - 50, y - 30, 100, 56);
        else { ctx.fillStyle = '#20183a'; ctx.fillRect(x - 50, y - 30, 100, 56); T(ctx, '?', x, y - 4, 26, '#ffffff', 'center'); }
        T(ctx, i < KA.STAGES.length ? KA.STAGES[i].name : 'ALEATÓRIA', x, y + 34, 6.5, s ? '#ffe08a' : '#ffffff', 'center');
      }
      backButton(ctx);
    }
  }
  const thumbCache = {};
  function makeThumb(id) {
    if (thumbCache[id]) return thumbCache[id];
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const st = new KA.Stage(id);
    const cam = { x: 800, yw: -80, zoom: 0.8, sx: 0, sy: 0, px: KA.Cam.px, py: KA.Cam.py, proj: KA.Cam.proj };
    st.drawBack(x, cam, 0);
    for (const p of st.props) if (p.alive) st.drawProp(x, cam, p);
    thumbCache[id] = c;
    return c;
  }

  function startBattle(cfg) {
    const s = KA.settings;
    const full = Object.assign({
      cpu: cfg.mode === 'vs' ? [false, false] : cfg.mode === 'demo' ? [true, true] : [false, true],
      level: s.level, rounds: s.rounds, time: s.time,
      onEnd: (res) => setTimeout(() => KA.Game.go(cfg.story ? new StoryResult(cfg, res) : new Results(cfg, res)), 900),
      onQuit: () => KA.Game.go(cfg.story ? new StoryMenu() : new MainMenu())
    }, cfg);
    const b = new KA.Battle(full);
    KA.Game.go(b);
  }
  KA.startBattle = startBattle;

  class Results {
    constructor(cfg, res) { this.cfg = cfg; this.res = res; this.sel = 0; this.t = 0; KA.Audio.music_play('menu');
      this.items = [{ id: 'again', label: 'REVANCHE' }, { id: 'chars', label: 'TROCAR LUTADORES' }, { id: 'menu', label: 'MENU PRINCIPAL' }]; }
    update() {
      this.t++;
      const a = listMenu(this, this.items, 196, 19, 180);
      if (wantsBack(this)) { KA.Game.go(new MainMenu()); return; }
      if (!a) return;
      KA.Audio.play('ok');
      if (a.id === 'again') startBattle(this.cfg);
      else if (a.id === 'chars') KA.Game.go(new CharSelect(this.cfg.mode));
      else KA.Game.go(new MainMenu());
    }
    draw(ctx) {
      menuBack(ctx, 0.6);
      const w = this.res.f[this.res.winner], l = this.res.f[1 - this.res.winner];
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6;
      ctx.drawImage(KA.glow(w.fd.aura || w.ch.ki.color), W / 2 - 200, 20, 200, 200);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      drawSprite(ctx, w.ch, w.form, 'win', this.t, W / 2 - 100, 180, 2.6, false);
      const who = this.cfg.mode === 'vs' ? 'JOGADOR ' + (this.res.winner + 1) : (this.res.winner === 0 && this.cfg.mode !== 'demo' ? 'VOCÊ' : 'CPU');
      T(ctx, 'VITÓRIA!', W / 2 + 90, 40, 26, '#ffd23a', 'center');
      T(ctx, w.ch.name + ' (' + who + ')', W / 2 + 90, 66, 11, '#ffffff', 'center');
      const st = this.res.stats;
      T(ctx, 'Maior combo: ' + st[this.res.winner].maxCombo + ' golpes', W / 2 + 90, 92, 8, '#ffffff', 'center');
      T(ctx, 'Vida restante: ' + Math.round(w.hp / w.maxHp * 100) + '%', W / 2 + 90, 106, 8, '#ffffff', 'center');
      T(ctx, 'Rounds: ' + w.wins + ' x ' + l.wins, W / 2 + 90, 120, 8, '#ffffff', 'center');
      T(ctx, '"' + victoryLine(w.ch.id) + '"', W / 2 + 90, 146, 7, '#ffe08a', 'center');
      drawList(ctx, this.items, this.sel, 196, 19, 180, 9);
    }
  }
  function victoryLine(id) {
    return { shin: 'O vento escolheu o vencedor.', valdrak: 'Ajoelhe-se diante do abismo.', akagane: 'A ordem foi cumprida.', seraph: 'Nem o céu me deteve.', kagero: 'Sete lâminas, nenhuma piedade.', rubi: 'Queimou? Era só o aquecimento!' }[id] || 'Vitória!';
  }

  // =====================================================================
  KA.STORY = [
    { p2: 'rubi', stage: 'sky', level: 'easy', title: 'CAPÍTULO 1 — A MAGA DO TEMPLO',
      pre: [['shin', 'O Templo Celeste... dizem que o cavaleiro sombrio passou por aqui.'], ['rubi', 'Ninguém entra no templo sem passar pelo meu fogo, espadachim!'], ['shin', 'Então terei que atravessar as chamas.']],
      post: [['rubi', 'Sua lâmina é rápida... O cavaleiro que você procura? Um samurai de lâminas o enfrentou na cidade.'], ['shin', 'Obrigado. Guarde esse fogo para ele.']] },
    { p2: 'kagero', stage: 'ruins', level: 'normal', title: 'CAPÍTULO 2 — SETE LÂMINAS',
      pre: [['kagero', 'Um ronin com uma única espada? Eu carrego sete.'], ['shin', 'Uma basta, se for a certa.'], ['kagero', 'Palavras bonitas. Mostre com o aço!']],
      post: [['kagero', 'Hah... minha oitava derrota. O cavaleiro esmagou esta cidade e seguiu para o planalto. O general rubro guarda o caminho.']] },
    { p2: 'akagane', stage: 'canyon', level: 'normal', title: 'CAPÍTULO 3 — O GENERAL RUBRO',
      pre: [['akagane', 'Alto. Minhas ordens são: ninguém passa.'], ['shin', 'Ordens de quem? Seu exército não existe mais.'], ['akagane', 'Então lutarei por todos eles!']],
      post: [['akagane', 'Você... tem razão. Lutei por fantasmas. O cavaleiro foi para a Geleira, guiado por um anjo de asa negra.']] },
    { p2: 'seraph', stage: 'glacier', level: 'normal', title: 'CAPÍTULO 4 — A ASA NEGRA',
      pre: [['seraph', 'Volte, humano. O que dorme no abismo não pode ser vencido.'], ['shin', 'Você o ajudou?'], ['seraph', 'Eu o libertei... e preciso saber se alguém é digno de detê-lo.']],
      post: [['seraph', 'Digno. Ele espera por você no Templo Celeste. Que sua lâmina não trema.'], ['shin', 'Ela nunca tremeu.']] },
    { p2: 'valdrak', stage: 'sky', level: 'hard', p2Form: 1, p2HpMul: 1.35, title: 'CAPÍTULO FINAL — O DESPERTAR DO ABISMO',
      pre: [['valdrak', 'O ronin da vila queimada. Veio morrer junto dos seus.'], ['shin', '(Que pressão absurda... a espada dele engole a luz!)'], ['shin', 'Vim terminar o que você começou. VALDRAK!']],
      post: [['valdrak', 'Impossível... uma lâmina comum... partiu o abismo...'], ['shin', 'Não existe lâmina comum. Existe quem nunca desiste.'], ['rubi', 'Shin! Você conseguiu! O céu está limpo de novo!']] }
  ];

  class StoryMenu {
    constructor() { this.sel = Math.min(KA.settings.story, KA.STORY.length - 1); this.t = 0; KA.Audio.music_play('menu'); }
    update() {
      this.t++;
      const items = KA.STORY.map((c, i) => ({ i, label: i <= KA.settings.story ? c.title : '???  (bloqueado)' }));
      const a = listMenu(this, items, 70, 24, 300);
      if (wantsBack(this)) { KA.Game.go(new MainMenu()); return; }
      if (a && a.i <= KA.settings.story) { KA.Audio.play('ok'); KA.Game.go(new Dialogue(a.i, 'pre')); }
      else if (a) KA.Audio.play('back');
    }
    draw(ctx) {
      menuBack(ctx, 0.55);
      T(ctx, 'MODO HISTÓRIA — A JORNADA DE SHIN', W / 2, 24, 11, '#ffe08a', 'center');
      T(ctx, 'Capítulos liberados: ' + Math.min(KA.STORY.length, KA.settings.story + 1) + '/' + KA.STORY.length, W / 2, 42, 7, '#ffffff', 'center');
      const items = KA.STORY.map((c, i) => (i <= KA.settings.story ? c.title : '???  (bloqueado)'));
      drawList(ctx, items, this.sel, 70, 24, 300, 8);
      backButton(ctx);
    }
  }

  class Dialogue {
    constructor(ch, part) {
      this.ch = ch; this.part = part; this.line = 0; this.t = 0; this.ci = 0;
      this.chap = KA.STORY[ch]; this.lines = this.chap[part];
      this.stage = new KA.Stage(this.chap.stage);
    }
    update() {
      this.t++; this.ci += 1.2;
      const m = KA.Input.menu, taps = KA.Input.consumeTaps();
      const cur = this.lines[this.line][1];
      if (m.back) { KA.Game.go(new StoryMenu()); return; }
      if (m.ok || taps.length) {
        if (this.ci < cur.length) { this.ci = cur.length; return; }
        this.line++; this.ci = 0; KA.Audio.play('menu');
        if (this.line >= this.lines.length) {
          if (this.part === 'pre') {
            const c = this.chap;
            startBattle({ mode: 'story', story: true, chapter: this.ch, p1: 'shin', p2: c.p2, stage: c.stage, level: c.level, p2Form: c.p2Form, p2HpMul: c.p2HpMul, rounds: 2, cpu: [false, true] });
          } else {
            if (this.ch + 1 >= KA.STORY.length) KA.Game.go(new Ending());
            else KA.Game.go(new Dialogue(this.ch + 1, 'pre'));
          }
        }
      }
    }
    draw(ctx) {
      const cam = { x: 800, yw: -60, zoom: 1, sx: 0, sy: 0, px: KA.Cam.px, py: KA.Cam.py, proj: KA.Cam.proj };
      this.stage.update(); this.stage.drawBack(ctx, cam, this.t); this.stage.drawAmbient(ctx);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H);
      T(ctx, this.chap.title, W / 2, 16, 10, '#ffe08a', 'center');
      const [who, text] = this.lines[this.line];
      const ch = KA.charById(who);
      const left = who === 'shin';
      const form = who === this.chap.p2 && this.chap.p2Form ? this.chap.p2Form : 0;
      drawSprite(ctx, KA.charById('shin'), 0, left ? 'idle' : 'intro', this.t, 110, 190, 2.4, false);
      if (who !== 'shin') drawSprite(ctx, ch, form, 'idle', this.t, W - 110, 190, 2.4, true);
      else if (this.chap.p2) drawSprite(ctx, KA.charById(this.chap.p2), form, 'intro', this.t, W - 110, 190, 2.4, true);
      // caixa de texto
      ctx.fillStyle = 'rgba(8,6,20,0.88)'; ctx.fillRect(20, 196, W - 40, 66);
      ctx.strokeStyle = ch.ki.color; ctx.lineWidth = 1; ctx.strokeRect(20.5, 196.5, W - 41, 65);
      ctx.drawImage(KA.Sprites.portrait(ch, form), 26, 202, 32, 32);
      T(ctx, ch.name, 64, 206, 9, ch.ki.color, 'left');
      wrap(ctx, text.slice(0, Math.floor(this.ci)), 64, 222, W - 100, 12, 8);
      if (this.ci >= text.length && this.t % 40 < 25) T(ctx, '▼', W - 32, 252, 8, '#fff', 'center');
    }
  }
  function wrap(ctx, str, x, y, maxW, lh, size) {
    ctx.font = 'bold ' + size + 'px ' + (KA.FONT || 'monospace');
    const words = str.split(' '); let line = '', yy = y;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { T(ctx, line, x, yy, size, '#fff', 'left'); line = w; yy += lh; }
      else line = test;
    }
    if (line) T(ctx, line, x, yy, size, '#fff', 'left');
  }

  class StoryResult {
    constructor(cfg, res) { this.cfg = cfg; this.res = res; this.t = 0; this.sel = 0;
      this.win = res.winner === 0;
      if (this.win) { KA.settings.story = Math.max(KA.settings.story, Math.min(KA.STORY.length - 1, cfg.chapter + 1)); if (cfg.chapter + 1 >= KA.STORY.length) KA.settings.storyDone = true; KA.saveSettings(); }
      this.items = this.win ? [{ id: 'next', label: 'CONTINUAR' }] : [{ id: 'retry', label: 'TENTAR DE NOVO' }, { id: 'menu', label: 'VOLTAR' }];
    }
    update() {
      this.t++;
      const a = listMenu(this, this.items, 200, 20, 180);
      if (!a) return;
      KA.Audio.play('ok');
      if (a.id === 'next') KA.Game.go(new Dialogue(this.cfg.chapter, 'post'));
      else if (a.id === 'retry') startBattle(this.cfg);
      else KA.Game.go(new StoryMenu());
    }
    draw(ctx) {
      menuBack(ctx, 0.6);
      const f = this.res.f[0];
      drawSprite(ctx, f.ch, f.form, this.win ? 'win' : 'down', this.t, W / 2, 150, 2.6, false);
      T(ctx, this.win ? 'CAPÍTULO CONCLUÍDO!' : 'DERROTA...', W / 2, 40, 20, this.win ? '#ffd23a' : '#ff5a5a', 'center');
      drawList(ctx, this.items, this.sel, 200, 20, 180, 9);
    }
  }
  class Ending {
    constructor() { this.t = 0; }
    update() { this.t++; const taps = KA.Input.consumeTaps(); if ((KA.Input.menu.ok || taps.length) && this.t > 60) KA.Game.go(new MainMenu()); }
    draw(ctx) {
      menuBack(ctx, 0.4);
      logo(ctx, 50, this.t);
      KA.ROSTER.forEach((ch, i) => drawSprite(ctx, ch, ch.forms.length - 1, 'win', this.t + i * 7, W / 2 - 185 + i * 74, 200, 1.6, i > 2));
      T(ctx, 'FIM — OBRIGADO POR JOGAR!', W / 2, 104, 13, '#ffffff', 'center');
      T(ctx, 'Shin derrotou o Cavaleiro do Abismo.', W / 2, 122, 8, '#ffe08a', 'center');
    }
  }

  // =====================================================================
  class Options {
    constructor() { this.sel = 0; }
    items() {
      const s = KA.settings;
      return [
        { id: 'level', label: 'DIFICULDADE CPU: ' + KA.AI_NAMES[s.level] },
        { id: 'rounds', label: 'ROUNDS PARA VENCER: ' + s.rounds },
        { id: 'time', label: 'TEMPO DO ROUND: ' + (s.time ? s.time + 's' : '∞') },
        { id: 'sound', label: 'SOM: ' + (s.sound ? 'LIGADO' : 'DESLIGADO') },
        { id: 'music', label: 'MÚSICA: ' + (s.music ? 'LIGADA' : 'DESLIGADA') },
        { id: 'touch', label: 'CONTROLES DE TOQUE: ' + { auto: 'AUTOMÁTICO', always: 'SEMPRE', never: 'NUNCA' }[s.touch] },
        { id: 'full', label: 'TELA CHEIA' },
        { id: 'reset', label: 'APAGAR PROGRESSO DA HISTÓRIA' },
        { id: 'back', label: 'VOLTAR' }
      ];
    }
    update() {
      const items = this.items(), m = KA.Input.menu;
      let a = listMenu(this, items, 50, 22, 280);
      if (!a && (m.left || m.right)) a = items[this.sel];
      if (wantsBack(this)) { KA.Game.go(new MainMenu()); return; }
      if (!a) return;
      const s = KA.settings, cyc = (arr, v) => arr[(arr.indexOf(v) + 1) % arr.length];
      switch (a.id) {
        case 'level': s.level = cyc(KA.AI_LEVELS, s.level); break;
        case 'rounds': s.rounds = cyc([1, 2, 3], s.rounds); break;
        case 'time': s.time = cyc([60, 99, 0], s.time); break;
        case 'sound': s.sound = !s.sound; break;
        case 'music': s.music = !s.music; break;
        case 'touch': s.touch = cyc(['auto', 'always', 'never'], s.touch); break;
        case 'full': KA.Game.fullscreen(); break;
        case 'reset': s.story = 0; break;
        case 'back': KA.Game.go(new MainMenu()); break;
      }
      KA.applySettings(); KA.saveSettings(); KA.Audio.play('ok');
    }
    draw(ctx) {
      menuBack(ctx, 0.6);
      T(ctx, 'OPÇÕES', W / 2, 22, 15, '#ffe08a', 'center');
      drawList(ctx, this.items(), this.sel, 50, 22, 280, 8.5);
      backButton(ctx);
    }
  }

  class Help {
    constructor() { this.page = 0; }
    update() {
      const m = KA.Input.menu, taps = KA.Input.consumeTaps();
      if (m.left || m.right || m.ok || taps.some((t) => !(t.x < 50 && t.y < 30))) { this.page = (this.page + 1) % 3; KA.Audio.play('menu'); }
      if (m.back || taps.some((t) => t.x < 50 && t.y < 30)) { KA.Audio.play('back'); KA.Game.go(new MainMenu()); }
    }
    draw(ctx) {
      menuBack(ctx, 0.75);
      if (this.page === 2) { KA.drawMoveList(ctx, KA.ROSTER[0]); backButton(ctx); return; }
      if (this.page === 0) {
        T(ctx, 'CONTROLES — TECLADO', W / 2, 20, 12, '#ffe08a', 'center');
        const rows = [['', 'JOGADOR 1', 'JOGADOR 2'], ['Mover', 'W A S D', 'Setas'], ['Soco', 'J', 'Num1 ou ,'], ['Forte', 'K', 'Num2 ou .'], ['Ki (rajada)', 'L', 'Num3 ou /'], ['Defesa', 'H', 'Num0 ou M'],
          ['Avanço', 'Shift esq.', 'Num. ou Shift dir.'], ['Voar', 'Espaço', 'Enter'], ['Carregar ki', 'E', 'Num+ ou N'], ['Especial', 'U', 'Num4 ou ;'], ['Supremo', 'O', 'Num5 ou \''], ['Transformar', 'I', 'Num6 ou B'], ['Pausa', 'Esc / P', '']];
        rows.forEach((r, i) => { const y = 42 + i * 15; T(ctx, r[0], W / 2 - 150, y, 7.5, '#ffd23a', 'left'); T(ctx, r[1], W / 2 - 10, y, 7.5, '#fff', 'center'); T(ctx, r[2], W / 2 + 120, y, 7.5, '#fff', 'center'); });
      } else {
        T(ctx, 'CONTROLES — CELULAR E GAMEPAD', W / 2, 20, 12, '#ffe08a', 'center');
        const L = ['TOQUE (Android): joystick no lado esquerdo da tela (aparece onde você tocar).',
          'Botões à direita: SOCO, FORTE, KI, DEF, AVANÇO, VOAR, CARGA, ESPECIAL, SUPREMO, TRANSF.',
          'Botão de pausa no topo, abaixo do cronômetro.', '',
          'GAMEPAD: A soco • B forte • X ki • Y especial • LB defesa • RB avanço',
          'LT carregar • RT voar • Select transformar • R3 supremo • Start pausa', '',
          'DICA: segure DEF e aperte no instante exato do golpe para SUMIR e aparecer atrás do rival.',
          'DICA: depois de um FORTE que arremessa, aperte AVANÇO para a perseguição-relâmpago!'];
        L.forEach((l, i) => T(ctx, l, W / 2 - 216, 48 + i * 16, 6.5, '#ffffff', 'left'));
      }
      T(ctx, 'Toque / ENTER: próxima página (' + (this.page + 1) + '/3)', W / 2, H - 10, 6.5, '#aaaaaa', 'center');
      backButton(ctx);
    }
  }

  KA.Scenes = { Title, MainMenu, CharSelect, StageSelect, Results, StoryMenu, Dialogue, Options, Help };
})();
