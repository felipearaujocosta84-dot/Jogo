/* FOOTBALL CAREER 3D - inicialização do aplicativo, diagnóstico de erros e modo sem 3D */
(function (FC) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const App = {
    has3D: false, stage: 'iniciando', errors: [], skipped: false, loadTimer: null, entered: false,

    async start() {
      window.addEventListener('error', (ev) => { if (ev && (ev.error || ev.message)) this.reportError(ev.error || ev.message, this.stage); });
      window.addEventListener('unhandledrejection', (ev) => this.reportError(ev.reason, this.stage));
      try {
        this.stage = 'preparando a interface';
        FC.settings = FC.Storage.loadSettings();
        FC.UI.init();
        FC.Controls.init($('#controls'));
        FC.Controls.onAction((a, o) => App.onAction(a, o));
        this.orientation();
        window.addEventListener('resize', () => this.orientation());
        document.addEventListener('visibilitychange', () => { if (document.hidden && FC.Game.match && !FC.Game.match.paused && !FC.Game.ended) FC.Game.pause(); });
        const unlock = () => { try { FC.Audio.init(FC.settings.sound); FC.Audio.resume(); } catch (e) { /* sem áudio */ } };
        window.addEventListener('pointerdown', unlock, { passive: true });
      } catch (e) { this.fatal(e); return; }
      if (!FC.Storage.available()) setTimeout(() => FC.UI.toast('Atenção: este navegador bloqueou o armazenamento local. A carreira não será salva.', 6000), 1500);

      // ---- motor 3D ----
      this.stage = 'baixando o motor 3D';
      const t0 = Date.now();
      let src = '', idx = 0, total = 0;
      const paint = () => {
        const s = Math.round((Date.now() - t0) / 1000);
        this.loading('Carregando motor 3D (Babylon.js)...', `${src ? 'Fonte ' + idx + ' de ' + total + ' · ' : ''}${s}s`, s >= 20);
      };
      paint();
      this.loadTimer = setInterval(paint, 1000);
      try {
        await FC.Loader.loadBabylon((s, i, n) => { src = s; idx = i; total = n; paint(); });
      } catch (e) { clearInterval(this.loadTimer); if (!this.skipped) this.fail3D(e, 'download'); return; }
      clearInterval(this.loadTimer);
      if (this.skipped) return;
      this.stage = 'verificando WebGL';
      if (!this.webglOk()) { this.fail3D(new Error('WebGL indisponível'), 'webgl'); return; }
      this.stage = 'construindo o estádio 3D';
      this.loading('Construindo o estádio...', 'Babylon.js ' + (window.BABYLON && BABYLON.Engine && BABYLON.Engine.Version ? BABYLON.Engine.Version : ''));
      await new Promise((r) => setTimeout(r, 40));
      try {
        FC.View.init($('#render'), FC.settings);
        this.has3D = true;
      } catch (e) { console.error(e); this.fail3D(e, 'cena'); return; }
      this.stage = 'menu';
      // modelo 3D das jogadoras: espera carregar (com limite de tempo) antes de montar o menu
      this.stage = 'carregando as jogadoras';
      this.loading('Carregando as jogadoras...', '');
      try { await Promise.race([FC.ModelLibrary.tryLoad(FC.View.scene), new Promise((r) => setTimeout(r, 20000))]); } catch (e) { /* usa o corpo feito em código */ }
      if (FC.View.showcase && !FC.View.showcase.glb && FC.ModelLibrary.available) { FC.Humanoid.dispose(FC.View.showcase); FC.View.showcase = null; if (FC.View.mode === 'menu') FC.View.menuMode(); }
      this.enterMenu();
    },

    enterMenu() {
      if (this.entered) return;
      this.entered = true;
      clearInterval(this.loadTimer);
      this.loading(null);
      this.stage = 'menu';
      FC.UI.show('menu');
      if (!this.has3D) setTimeout(() => FC.UI.toast('Modo sem gráficos 3D: menus e carreiras funcionam; as partidas são simuladas.', 5000), 400);
    },

    skip3D() { this.skipped = true; this.has3D = false; this.enterMenu(); },

    fail3D(e, kind) {
      const msg = e && e.message ? e.message : String(e);
      const why = kind === 'webgl' ? 'Seu navegador não liberou o WebGL (gráficos 3D). Atualize o Chrome e o "Android System WebView" na Play Store, ou ative a aceleração de hardware.'
        : kind === 'download' ? 'O motor 3D não pôde ser baixado. Verifique a internet e tente de novo. Se abriu pelo app do Claude, tente abrir o link no Chrome.'
          : 'O motor 3D foi baixado, mas houve um erro ao montar a cena.';
      const el = $('#loading');
      el.hidden = false;
      el.innerHTML = `<div class="load-box"><h1>FOOTBALL CAREER <em>3D</em></h1>
        <p class="err">Os gráficos 3D não iniciaram.</p><p>${esc(why)}</p>
        <p class="tech">Detalhe técnico (${esc(this.stage)}): ${esc(msg)}</p>
        <div class="load-btns"><button class="btn primary" onclick="location.reload()">Tentar novamente</button><button class="btn" id="go2d">Continuar sem 3D</button></div></div>`;
      $('#go2d').onclick = () => this.skip3D();
      this.errors.push(this.stage + ': ' + msg);
    },

    fatal(e) {
      const el = $('#loading');
      el.hidden = false;
      el.innerHTML = `<div class="load-box"><h1>FOOTBALL CAREER <em>3D</em></h1><p class="err">Erro ao iniciar o jogo.</p><p class="tech">${esc(this.stage)}: ${esc(e && e.message ? e.message : e)}</p><button class="btn primary" onclick="location.reload()">Tentar novamente</button></div>`;
    },

    // mostra erros na tela para o jogador poder enviar um print
    reportError(err, where) {
      let msg = err && err.message ? err.message : String(err);
      if (!msg || msg === 'undefined') return;
      if (/ResizeObserver loop/.test(msg)) return;
      const line = err && err.stack ? String(err.stack).split('\n').slice(1, 3).map((l) => l.trim().replace(/^at /, '')).join(' | ') : '';
      const text = `${where || this.stage}: ${msg}${line ? ' — ' + line : ''}`;
      if (this.errors.indexOf(text) >= 0) return;
      this.errors.push(text);
      console.error('[FC3D]', text);
      const box = $('#errbox');
      box.hidden = false;
      box.innerHTML = `<b>Ocorreu um erro</b><p>${this.errors.slice(-4).map(esc).join('<br>')}</p><div><button class="btn small" id="errCopy">Copiar detalhes</button><button class="btn small" id="errClose">Fechar</button></div>`;
      $('#errClose').onclick = () => { box.hidden = true; };
      $('#errCopy').onclick = () => {
        const all = `Football Career 3D ${FC.VERSION}\n${navigator.userAgent}\nBabylon: ${window.BABYLON && BABYLON.Engine ? BABYLON.Engine.Version : 'não carregado'} (${FC.Loader.source || '-'})\n` + this.errors.join('\n');
        (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(all) : Promise.reject()).then(() => FC.UI.toast('Detalhes copiados.')).catch(() => FC.UI.toast('Copie tirando um print desta tela.'));
      };
    },

    webglOk() {
      try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
    },

    loading(text, sub, showSkip) {
      const el = $('#loading');
      if (!text) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = `<div class="load-box"><h1>FOOTBALL CAREER <em>3D</em></h1><div class="spinner"></div><p>${esc(text)}</p>${sub ? `<small>${esc(sub)}</small>` : ''}
        ${showSkip ? '<p class="muted small-note">Está demorando? A primeira abertura baixa cerca de 7 MB.</p><button class="btn" id="skip3d">Abrir sem gráficos 3D</button>' : ''}</div>`;
      const b = $('#skip3d'); if (b) b.onclick = () => this.skip3D();
    },

    busy(text) {
      const el = $('#busy');
      if (!text) { el.hidden = true; return; }
      el.hidden = false; el.innerHTML = `<div class="spinner"></div><p>${esc(text)}</p>`;
    },

    onAction(a, o) {
      const m = FC.Game.match;
      if (!m) return;
      if (a === 'camera') { FC.Game.cycleCam(); return; }
      if (a === 'pause') { FC.Game.pause(); return; }
      m.press(a, o);
    },

    orientation() {
      const portrait = window.innerHeight > window.innerWidth * 1.05 && Math.min(window.innerWidth, window.innerHeight) < 700;
      document.body.classList.toggle('portrait', portrait);
    },

    async fullscreen() {
      try {
        const el = document.documentElement;
        if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
        if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
      } catch (e) { FC.UI.toast('Tela cheia não disponível aqui. No Android, abra no Chrome e use "Adicionar à tela inicial".'); }
    }
  };
  FC.App = App;
  window.addEventListener('DOMContentLoaded', () => App.start());
})(window.FC = window.FC || {});
