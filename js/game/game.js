/* FOOTBALL CAREER 3D - controlador da partida em 3D: liga motor + cena + HUD + controles + áudio */
(function (FC) {
  'use strict';
  const U = FC.U;
  const $ = (s) => document.querySelector(s);

  const MSG = {
    corner: 'Escanteio', goalkick: 'Tiro de meta', throw: 'Lateral'
  };

  const Game = {
    match: null, opts: null, hud: null, radarT: 0, msgT: 0, ended: false, ctrlLabel: '',

    // ---------------- início ----------------
    start(o) {
      const s = FC.settings;
      this.opts = o;
      this.ended = false;
      const m = new FC.Match({
        teams: o.teams, halfSeconds: (s.matchMinutes || 6) * 30, difficulty: s.difficulty, seed: (Math.random() * 1e9) | 0,
        human: Object.assign({}, o.human), startMinute: o.startMinute || 0, startScore: o.startScore || [0, 0], knockout: !!o.knockout,
        autoSwitch: s.autoSwitch, passAssist: s.passAssist == null ? 1 : s.passAssist, manualSubsSide: o.manualSubsSide, manualSubs: o.manualSubs, intro: !o.startMinute,
        weather: FC.Weather ? FC.Weather.create({ type: Game.weatherType(o.env), dynamic: !!(o.env && o.env.dynamic), seed: (Math.random() * 1e9) | 0 }) : null
      });
      this.match = m;
      FC.View.startMatch(m, o.teams, o.env);
      FC.View.camMode = o.camMode != null ? o.camMode : (s.camera || 0);
      this.buildHud();
      FC.Controls.show(m.human.mode !== 'none', s.controlsScale);
      if (FC.Audio.atmosphere) FC.Audio.atmosphere(o.env && o.env.importance);
      FC.Audio.startCrowd();
      document.body.classList.add('in-match');
    },

    buildHud() {
      const m = this.match, t = this.opts.teams;
      const hud = $('#hud');
      hud.hidden = false;
      hud.innerHTML = `
        <div class="score">
          <span class="chip" style="background:${U.esc(t[0].c1)}"></span><b>${U.esc(t[0].short)}</b>
          <span class="sc" id="hsc">0 - 0</span>
          <b>${U.esc(t[1].short)}</b><span class="chip" style="background:${U.esc(t[1].c1)}"></span>
          <span class="clock" id="hclock">0'</span>
        </div>
        <div class="hud-top-right">
          <button class="hbtn" id="hCam" aria-label="Trocar câmera"><svg viewBox="0 0 24 24"><path d="M4 7h3l2-2h6l2 2h3v12H4z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/></svg><span id="hCamName"></span></button>
          <button class="hbtn" id="hPause" aria-label="Pausar"><svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" fill="currentColor"/><rect x="14" y="5" width="4" height="14" fill="currentColor"/></svg></button>
        </div>
        <canvas id="radar" width="168" height="110"></canvas>
        <div class="hmsg" id="hmsg"></div>
        <div class="hnarr" id="hnarr"></div>
        <div class="hhint" id="hhint"></div>
        <div class="hplayer" id="hplayer"><span id="hpname"></span><div class="stam"><div id="hpstam"></div></div></div>
        <button class="hskip" id="hskip">Pular entrada</button>
        <div class="htoggle" id="htoggle" hidden><button class="hbtn wide" id="hTake">Assumir controle</button></div>`;
      $('#hCam').onclick = () => this.cycleCam();
      $('#hPause').onclick = () => this.pause();
      $('#hskip').onclick = () => { m.skipIntro(); };
      const tg = $('#htoggle');
      if (this.opts.allowTakeControl) { tg.hidden = false; $('#hTake').onclick = () => this.toggleControl(); }
      $('#radar').hidden = !FC.settings.radar;
      $('#hCamName').textContent = FC.View.camName();
      this.lastScore = ''; this.lastClock = ''; this.lastHint = null; this.lastStam = -1;
      this.el = { sc: $('#hsc'), clock: $('#hclock'), msg: $('#hmsg'), skip: $('#hskip'), hint: $('#hhint'), pl: $('#hplayer'), pname: $('#hpname'), stam: $('#hpstam') };
    },

    cycleCam() { FC.View.cycleCamera(); $('#hCamName').textContent = FC.View.camName(); FC.settings.camera = FC.View.camMode; FC.Storage.saveSettings(FC.settings); },

    toggleControl() {
      const m = this.match;
      if (m.human.mode === 'none') { m.human.mode = 'team'; m.human.side = this.opts.userSide; m.findUser(); $('#hTake').textContent = 'Apenas assistir'; this.say('Você assumiu o controle do time', 1.6); }
      else { m.human.mode = 'none'; m.ctrl = null; $('#hTake').textContent = 'Assumir controle'; }
      FC.Controls.show(m.human.mode !== 'none', FC.settings.controlsScale);
    },

    say(text, dur, big) {
      const el = $('#hmsg'); if (!el) return;
      el.textContent = text; el.className = 'hmsg show' + (big ? ' big' : '');
      this.msgT = dur || 1.6;
    },

    // ---------------- laço ----------------
    tick(dt) {
      const m = this.match;
      if (!m || this.ended) return;
      FC.Controls.tick(dt);
      const st = FC.Controls.state;
      if (m.human.mode !== 'none') {
        const w = FC.View.screenToWorld(st.jx, st.jy);
        m.input.x = w.x * (st.mag > 0 ? 1 : 0); m.input.z = w.z * (st.mag > 0 ? 1 : 0); m.input.mag = st.mag; m.input.sprint = st.sprint;
        m.input.press = st.press; m.input.cover = st.cover;
        const p = m.ctrl, b = m.ball, side = m.human.side != null ? m.human.side : (p ? p.tIdx : 0);
        // posse automática: ataque quando o time tem a bola (ou ela vai para um companheiro), defesa quando o adversário tem
        const teamHasBall = !!(b.owner && b.owner.tIdx === side);
        const looseOurs = !b.owner && ((b.receiver && b.receiver.tIdx === side) || (b.lastTeam === side && m.time - b.kickT < 1.5));
        const wide = !!(p && p.hasBall && Math.abs(p.z) > 14 && m.rel(p.team, p.x) > 12);
        const incoming = !!(p && !p.hasBall && !b.owner && (b.receiver === p || (looseOurs && Math.hypot(b.x - p.x, b.z - p.z) < 6)));
        FC.Controls.setContext({ hasBall: !!(p && p.hasBall), teamHasBall, looseOurs, wide, incoming, playerMode: m.human.mode === 'player',
          restart: m.state === 'restart' && m.restart && m.restart.taker === p ? m.restart.type : (m.state === 'restart' && m.restart && m.restart.team === side ? 'wait' : null) });
      }
      m.update(dt * (FC.settings.gameSpeed || 1));
      for (const e of m.drain()) this.onEvent(e);
      this.updateHud(dt);
      if (m.state === 'halftime' && !this.htShown) { this.htShown = true; this.showHalftime(); }
      if (m.state === 'fulltime' && !this.ended) this.finish();
    },

    // narração em texto (sem voz): frases curtas no rodapé da tela
    // tipo de clima a partir da escolha da tela de seleção
    weatherType(env) {
      if (!env) return 'clear';
      if (env.weatherType) return env.weatherType;
      if (env.weather === 'cloudy') return 'cloudy';
      if (env.weather === 'storm') return 'storm';
      if (env.weather === 'rain') return env.rain >= 0.9 ? 'heavy' : env.rain >= 0.5 ? 'moderate' : 'light';
      return 'clear';
    },
    narrate(e) {
      if (!FC.settings.narration) return;
      const t = this.opts.teams, tn = (s) => (t[s] ? t[s].name : '');
      const pick = (a) => a[(Math.random() * a.length) | 0];
      let txt = null;
      switch (e.type) {
        case 'goal': txt = pick(['Que gol! ', 'É gol! ', 'Balançou a rede! ']) + (e.name ? e.name + (e.own ? ', contra,' : '') + ' marca' : 'Gol') + (e.own ? '.' : ' para o ' + tn(e.side) + '.'); break;
        case 'save': txt = pick(['Grande defesa da goleira!', 'A goleira aparece bem!', 'Defesaça!']); break;
        case 'post': txt = pick(['Na trave! Por muito pouco!', 'Explodiu no poste!']); break;
        case 'penalty': txt = 'Pênalti marcado! Momento decisivo.'; break;
        case 'card': txt = e.card === 'Y' ? 'Cartão amarelo para ' + e.name + '.' : 'Vermelho! ' + e.name + ' está fora do jogo.'; break;
        case 'offside': txt = pick(['Bandeira levantada: impedimento.', 'Estava adiantada. Impedimento.']); break;
        case 'injury': txt = e.name + ' sente e pede atendimento.'; break;
        case 'sub': txt = 'Mexida no time: entra ' + e.inName + '.'; break;
        case 'weather': txt = { clear: 'A chuva parou e o céu abriu.', cloudy: 'A chuva parou. Céu fechado sobre o estádio.', light: 'Começa a cair uma chuva fina.', moderate: 'A chuva aumenta. Gramado ficando pesado.', heavy: 'Chuva forte! O gramado está encharcado.', storm: 'Tempestade! Raios sobre o estádio.' }[e.kind] + ' (gramado ' + e.wet + '% úmido)'; break;
        case 'slip': txt = pick(['Escorregou! ', 'Perdeu o equilíbrio no gramado molhado! ']) + e.name + ' vai ao chão.'; break;
        case 'badTouch': txt = 'A bola molhada escapou do domínio de ' + e.name + '.'; break;
        case 'whistle': txt = e.kind === 'half' ? 'Fim do primeiro tempo.' : e.kind === 'end' ? 'Apita a árbitra! Fim de jogo.' : null; break;
        default: break;
      }
      if (!txt) return;
      const el = $('#hnarr'); if (!el) return;
      el.textContent = txt; el.classList.add('show');
      clearTimeout(this.narrT); this.narrT = setTimeout(() => el.classList.remove('show'), 3400);
    },

    onEvent(e) {
      const A = FC.Audio, m = this.match, t = this.opts.teams;
      this.narrate(e);
      switch (e.type) {
        case 'whistle': A.whistle(e.kind); break;
        case 'kick': A.kick(e.power || 0.5); break;
        case 'goal': {
          const own = e.own ? ' (contra)' : '';
          this.say('GOL! ' + (e.name || '') + own, 3.2, true);
          A.cheer(1); A.net();
          FC.Stadium.cheer(FC.View.stadium);
          if (FC.Crowd) FC.Crowd.react(FC.View.stadium, 'goal', e.side == null ? (m.ball.x > 0 ? 0 : 1) : e.side);
          FC.Stadium.pulseNet(FC.View.stadium, m.ball.x > 0 ? 1 : 0);
          FC.Controls.vibrate(e.user ? [60, 40, 120] : 40);
          break;
        }
        case 'save': {
          this.say(e.catch ? 'Defesa da goleira' : 'Defesa! Rebote', 1.3); A.ooh();
          const gt = m.teams.find((t) => t.players.some((p) => p.id === e.pid)); const att = gt ? 1 - gt.idx : m.ball.lastTeam;
          if (FC.Crowd && att >= 0) FC.Crowd.react(FC.View.stadium, 'miss', att); if (A.groan) A.groan(0.5);
          break;
        }
        case 'post': this.say('Na trave!', 1.4); A.post(); if (FC.Crowd && m.ball.lastTeam >= 0) FC.Crowd.react(FC.View.stadium, 'miss', m.ball.lastTeam); if (A.groan) A.groan(0.8); break;
        case 'penalty': this.say('PÊNALTI!', 2.2, true); A.cheer(0.5); break;
        case 'foul': this.say('Falta' + (e.name ? ' de ' + e.name : ''), 1.4); break;
        case 'card': this.say((e.card === 'Y' ? 'Cartão amarelo — ' : 'Cartão vermelho — ') + e.name, 2.2); break;
        case 'offside': this.say('Impedimento', 1.5); break;
        case 'out':
          if (MSG[e.kind]) this.say(MSG[e.kind], 1.1);
          if (e.kind === 'goalkick' && m.ball.shot && FC.Crowd) { FC.Crowd.react(FC.View.stadium, 'miss', m.ball.lastTeam >= 0 ? m.ball.lastTeam : 0); if (A.groan) A.groan(0.45); }
          break;
        case 'injury': this.say(e.name + ' sentiu uma lesão', 2); break;
        case 'sub': this.say('Substituição: sai ' + e.outName + ', entra ' + e.inName, 2.4); break;
        case 'userSentOff': this.say('Você foi expulsa!', 3, true); FC.Controls.show(false); break;
        case 'callPass': this.say('Pediu a bola!', 0.8); break;
        case 'net': A.net(); break;
        case 'bounce': if (e.splash) FC.Stadium.splash(FC.View.stadium, m.ball.x, m.ball.z, Math.round(6 + 12 * e.splash), true); break;
        case 'weather': this.say(FC.Weather.typeLabel(e.kind) + ' · gramado ' + e.wet + '%', 2.2); break;
        case 'slip': if (e.user) this.say('Você escorregou!', 1.4); break;
        case 'block': this.say('Bloqueio!', 1); break;
        default: break;
      }
    },

    updateHud(dt) {
      const m = this.match;
      const sc = m.score[0] + ' - ' + m.score[1];
      const E = this.el;
      if (sc !== this.lastScore) {
        E.sc.textContent = sc; this.lastScore = sc;
        const t = this.opts.teams;
        try { FC.Stadium.setScreen(FC.View.stadium, { home: t[0], away: t[1], score: sc, venue: FC.View.envVenueName || '' }); } catch (er) { /* telão é decorativo */ }
      }
      const min = Math.min(m.clock / 60, 999);
      const base = m.half === 1 ? 45 : 90;
      const ext = min > base ? ` +${Math.floor(min - base) + 1}` : '';
      const ck = (min > base ? base + "'" : Math.floor(min) + "'") + ext;
      if (ck !== this.lastClock) { E.clock.textContent = ck; this.lastClock = ck; }
      if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) E.msg.className = 'hmsg'; }
      const sk = m.state !== 'intro'; if (E.skip.hidden !== sk) E.skip.hidden = sk;
      // dica de bola parada
      const hint = E.hint;
      let h = '';
      if (m.state === 'restart' && m.restart && m.restart.waitingHuman && m.ctrl === m.restart.taker) {
        h = { throwin: 'Lateral: aponte com o joystick e toque PASSE (curto) ou LANÇAR', corner: 'Escanteio: toque CRUZAR para a área ou PASSE curto', freekick: 'Falta: segure CHUTE para chutar ao gol, ou PASSE / LANÇAR', penalty: 'Pênalti: mire com o joystick e segure CHUTE', kickoff: 'Saída de bola: toque PASSE', goalkick: 'Tiro de meta: PASSE ou LANÇAR' }[m.restart.type] || '';
      }
      if (this.lastHint !== h) { hint.textContent = h; hint.classList.toggle('show', !!h); this.lastHint = h; }
      // jogador controlado
      const p = m.ctrl && m.human.mode !== 'none' ? m.ctrl : null;
      if (E.pl.hidden !== !p) E.pl.hidden = !p;
      if (p) {
        const label = p.num + '  ' + p.name;
        if (label !== this.ctrlLabel) { E.pname.textContent = label; this.ctrlLabel = label; }
        const st = Math.round(p.stamina * 100);
        if (st !== this.lastStam) { E.stam.style.width = st + '%'; this.lastStam = st; }
      }
      // radar
      this.radarT += dt;
      if (FC.settings.radar && this.radarT > 0.15) { this.radarT = 0; this.drawRadar(); }
    },

    drawRadar() {
      const c = $('#radar'); if (!c) return;
      const ctx = c.getContext('2d');
      const W = c.width, Hh = c.height, m = this.match;
      ctx.clearRect(0, 0, W, Hh);
      ctx.fillStyle = 'rgba(8,30,18,0.72)'; ctx.fillRect(0, 0, W, Hh);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
      const pad = 5, sx = (W - pad * 2) / 105, sz = (Hh - pad * 2) / 68;
      ctx.strokeRect(pad, pad, W - pad * 2, Hh - pad * 2);
      ctx.beginPath(); ctx.moveTo(W / 2, pad); ctx.lineTo(W / 2, Hh - pad); ctx.stroke();
      ctx.strokeRect(pad, Hh / 2 - 20.16 * sz, 16.5 * sx, 40.32 * sz); ctx.strokeRect(W - pad - 16.5 * sx, Hh / 2 - 20.16 * sz, 16.5 * sx, 40.32 * sz);
      const k = FC.View.kits;
      const toX = (x) => W / 2 + x * sx, toY = (z) => Hh / 2 - z * sz;
      for (const t of m.teams) for (const p of t.players) {
        if (p.sentOff) continue;
        ctx.fillStyle = p.isGK ? k.gk[t.idx].shirt : (t.idx === 0 ? k.home.shirt : k.away.shirt);
        ctx.beginPath(); ctx.arc(toX(p.x), toY(p.z), p === m.ctrl && m.human.mode !== 'none' ? 4.2 : 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = p === m.ctrl && m.human.mode !== 'none' ? '#ffe14d' : 'rgba(0,0,0,0.6)'; ctx.lineWidth = p === m.ctrl ? 2 : 1; ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(toX(m.ball.x), toY(m.ball.z), 2.4, 0, Math.PI * 2); ctx.fill();
    },

    // ---------------- pausa / intervalo / táticas ----------------
    pause() {
      const m = this.match; if (!m || this.ended) return;
      m.paused = true;
      FC.Controls.show(false);
      const canManage = this.opts.manageSide != null;
      FC.UI.modal(`
        <h2>Partida pausada</h2>
        <div class="mbtns">
          <button class="btn primary" data-m="resume">Continuar</button>
          <button class="btn" data-m="cam">Câmera: <span id="pcam">${FC.View.camName()}</span></button>
          ${canManage ? '<button class="btn" data-m="tactics">Tática e substituições</button>' : ''}
          <button class="btn" data-m="sound">Som: <span id="psound">${Math.round(FC.settings.sound * 100)}%</span></button>
          <button class="btn danger" data-m="quit">Encerrar partida</button>
        </div>`, (act) => {
        if (act === 'resume') { FC.UI.closeModal(); this.resume(); }
        else if (act === 'cam') { this.cycleCam(); $('#pcam').textContent = FC.View.camName(); }
        else if (act === 'tactics') this.showTactics(() => this.pause());
        else if (act === 'sound') { const v = [0, 0.35, 0.7, 1]; const i = (v.indexOf(FC.settings.sound) + 1) % v.length; FC.settings.sound = v[i] === undefined ? 0.7 : v[i]; FC.Audio.setVolume(FC.settings.sound); FC.Storage.saveSettings(FC.settings); $('#psound').textContent = Math.round(FC.settings.sound * 100) + '%'; }
        else if (act === 'quit') {
          FC.UI.confirm('Encerrar a partida agora? ' + (this.opts.kind === 'career' ? 'O tempo restante será simulado.' : 'O resultado não será salvo.'), () => { FC.UI.closeModal(); this.abandon(); });
        }
      });
    },

    resume() {
      const m = this.match; if (!m) return;
      m.paused = false;
      FC.Controls.show(m.human.mode !== 'none' && !(m.human.mode === 'player' && !m.ctrl), FC.settings.controlsScale);
    },

    showHalftime() {
      const m = this.match, t = this.opts.teams, st = m.teamStats();
      FC.Controls.show(false);
      const canManage = this.opts.manageSide != null;
      FC.UI.modal(`
        <h2>Intervalo</h2>
        <div class="ht-score"><b>${U.esc(t[0].name)}</b><span>${m.score[0]} - ${m.score[1]}</span><b>${U.esc(t[1].name)}</b></div>
        ${FC.UI.statsTable(st)}
        <div class="mbtns">
          <button class="btn primary" data-m="go">Iniciar 2º tempo</button>
          ${canManage ? '<button class="btn" data-m="tactics">Tática e substituições</button>' : ''}
        </div>`, (act) => {
        if (act === 'go') { FC.UI.closeModal(); this.htShown = false; m.resumeSecondHalf(); this.resume(); this.htShown = true; }
        else if (act === 'tactics') this.showTactics(() => this.showHalftime());
      });
    },

    showTactics(back) {
      const m = this.match, side = this.opts.manageSide, t = m.teams[side];
      const render = () => {
        const on = m.active(t).map((p) => `<button class="row-btn ${this.subOut === p.id ? 'sel' : ''}" data-m="out" data-id="${p.id}"><span class="pos">${FC.POS_SHORT[p.role] || p.role}</span><span class="nm">${U.esc(p.name)}</span><span class="stam-mini"><i style="width:${Math.round(p.stamina * 100)}%"></i></span></button>`).join('');
        const bench = t.bench.map((b) => `<button class="row-btn ${this.subIn === b.id ? 'sel' : ''}" data-m="in" data-id="${b.id}"><span class="pos">${FC.POS_SHORT[b.pos]}</span><span class="nm">${U.esc(b.name)}</span><span class="ovr">${b.ovr}</span></button>`).join('') || '<p class="muted">Sem reservas</p>';
        const forms = Object.keys(FC.FORMATIONS).map((f) => `<option ${f === t.formation ? 'selected' : ''}>${f}</option>`).join('');
        const sel = (key, labels) => labels.map((l, i) => `<option value="${i}" ${t.tactics[key] === i ? 'selected' : ''}>${l}</option>`).join('');
        FC.UI.modal(`
          <h2>Tática e substituições</h2>
          <div class="tac-row">
            <label>Formação<select id="tf">${forms}</select></label>
            <label>Mentalidade<select id="tm">${sel('mentality', ['Defensiva', 'Equilibrada', 'Ofensiva'])}</select></label>
            <label>Marcação<select id="tk">${sel('marking', ['Por zona', 'Individual'])}</select></label>
            <label>Pressão<select id="tp">${sel('pressing', ['Baixa', 'Média', 'Alta'])}</select></label>
          </div>
          <p class="muted">Substituições restantes: <b>${t.subsLeft}</b>. Toque em quem sai e depois em quem entra.</p>
          <div class="subs"><div><h3>Em campo</h3>${on}</div><div><h3>Reservas</h3>${bench}</div></div>
          <div class="mbtns"><button class="btn primary" data-m="back">Voltar</button></div>`, (act, el) => {
          if (act === 'out') { this.subOut = +el.dataset.id; this.trySub(t, side); render(); }
          else if (act === 'in') { this.subIn = +el.dataset.id; this.trySub(t, side); render(); }
          else if (act === 'back') { this.subOut = this.subIn = null; back(); }
        });
        const apply = () => {
          const f = $('#tf').value;
          if (f !== t.formation) { t.formation = f; t.slots = FC.FORMATIONS[f]; t.players.forEach((p) => { if (!p.isGK) { p.role = t.slots[p.slot][0]; p.group = FC.POS_GROUP[p.role]; p.wide = ['LB', 'RB', 'LM', 'RM', 'LW', 'RW'].indexOf(p.role) >= 0; } }); }
          t.tactics.mentality = +$('#tm').value; t.tactics.marking = +$('#tk').value; t.tactics.pressing = +$('#tp').value;
          if (this.opts.onTactics) this.opts.onTactics(t.formation, t.tactics);
        };
        ['#tf', '#tm', '#tk', '#tp'].forEach((s) => { $(s).onchange = apply; });
      };
      render();
    },

    trySub(t, side) {
      if (this.subOut == null || this.subIn == null) return;
      const m = this.match;
      const outP = t.players.find((p) => p.id === this.subOut && !p.sentOff);
      const inD = t.bench.find((b) => b.id === this.subIn);
      if (!outP || !inD) return;
      if (t.subsLeft <= 0) { FC.UI.toast('Sem substituições restantes'); return; }
      if (outP.isGK !== (inD.pos === 'GK')) { FC.UI.toast(outP.isGK ? 'Troque a goleira por outra goleira' : 'Goleira só entra no lugar da goleira'); this.subIn = null; return; }
      m.substitute(side, outP, inD);
      this.subOut = this.subIn = null;
    },

    // ---------------- fim ----------------
    abandon() {
      const m = this.match;
      // simula o restante do jogo rapidamente
      if (this.opts.kind === 'career') {
        const saveHuman = m.human.mode;
        m.human.mode = 'none'; m.ctrl = null; m.paused = false;
        let guard = 0;
        while (m.state !== 'fulltime' && guard++ < 400000) { m.update(1 / 60 * 6); if (m.state === 'halftime') m.resumeSecondHalf(); if (m.state === 'intro') m.skipIntro(); m.drain(); }
        m.human.mode = saveHuman;
        this.finish();
      } else { this.cleanup(); FC.UI.show('menu'); }
    },

    finish() {
      if (this.ended) return;
      this.ended = true;
      const m = this.match;
      FC.Controls.show(false);
      FC.Audio.whistle('end'); FC.Audio.stopCrowd();
      const res = m.result(this.opts.lineups || [{ formation: m.teams[0].formation, xi: m.teams[0].players.map((p) => p.id), bench: [] }, { formation: m.teams[1].formation, xi: m.teams[1].players.map((p) => p.id), bench: [] }]);
      res.stats = m.teamStats();
      res.log = m.log.slice();
      res.pens = m.pen;
      const done = this.opts.onEnd;
      setTimeout(() => { this.cleanup(); if (done) done(res, m); }, 1800);
    },

    cleanup() {
      FC.UI.closeModal();
      FC.Controls.show(false);
      $('#hud').hidden = true; $('#hud').innerHTML = '';
      document.body.classList.remove('in-match');
      FC.Audio.stopCrowd();
      FC.View.endMatch();
      this.match = null; this.htShown = false;
    },

    onError(e) { if (!this._errShown) { this._errShown = true; FC.App.reportError(e, 'laço do jogo'); } }
  };
  FC.Game = Game;
})(window.FC = window.FC || {});
