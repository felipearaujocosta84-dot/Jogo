/* FOOTBALL CAREER 3D - EDITOR DE PERSONAGEM (carreira de jogador)
   Cada alteração atualiza o modelo 3D na hora. Usado na criação e depois na aba "Visual". */
(function (FC) {
  'use strict';
  const U = FC.U, esc = U.esc, AP = FC.Appearance;
  const UI = FC.UI, Screens = FC.Screens;
  const $ = (s) => document.querySelector(s);
  const POS_LIST = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LM', 'RM', 'LW', 'RW', 'ST'];
  const CATS = [['atleta', 'Atleta'], ['id', 'Identidade'], ['rosto', 'Rosto'], ['cabelo', 'Cabelo'], ['corpo', 'Corpo'], ['uniforme', 'Uniforme'], ['chuteiras', 'Chuteiras'], ['acess', 'Acessórios']];

  const Ed = {
    st: null,

    // estado inicial: nova carreira ou edição do jogador atual
    begin(mode) {
      if (mode === 'edit') {
        const p = FC.Career.userPlayer();
        const club = FC.Career.userClub();
        const parts = p.name.split(' ');
        Ed.st = { mode, cat: 'atleta', look: AP.normalize(JSON.parse(JSON.stringify(p.look))), first: parts[0], last: parts.slice(1).join(' '), nick: p.nick || '', backPref: p.backPref || 0,
          age: p.age, nat: p.nat, pos: p.pos, num: p.num, club: { shirt: club.c1, shorts: club.c2, socks: club.c1 }, kitView: 'clube' };
      } else {
        const name = FC.randomName(FC.rng, 'BRA').split(' ');
        const look = AP.normalize({ skin: 2, hair: 1, hairColor: 0, height: 1.68 });
        Ed.st = { mode, cat: 'atleta', look, first: name[0], last: name.slice(1).join(' '), nick: '', backPref: 0, age: 17, nat: 'BRA', pos: 'ST', num: 9, kitView: 'apres' };
      }
    },

    kit() {
      const s = Ed.st, k = s.kitView === 'clube' && s.club ? s.club : s.look.kit;
      return { shirt: k.shirt, sleeve: k.shirt, shorts: k.shorts, socks: k.socks };
    },

    fullName() { return (Ed.st.first.trim() + ' ' + Ed.st.last.trim()).trim(); },

    preview() {
      const s = Ed.st;
      FC.View.previewMode(s.look, Ed.kit(), { num: s.num, backName: AP.backName({ name: Ed.fullName(), nick: s.nick, backPref: s.backPref }), detail: true });
    },

    // ---------- controles ----------
    chips(key, labels, values) {
      const cur = Ed.get(key);
      return `<div class="chips">${labels.map((l, i) => { const v = values ? values[i] : i; return `<button type="button" class="chip-btn ${cur === v ? 'sel' : ''}" data-act="edSet" data-k="${key}" data-v='${JSON.stringify(v)}'>${esc(l)}</button>`; }).join('')}</div>`;
    },
    swatches(key, colors, asIndex) {
      const cur = Ed.get(key);
      return `<div class="chips">${colors.map((c, i) => { const v = asIndex ? i : c; return `<button type="button" class="swatch ${cur === v ? 'sel' : ''}" style="background:${c}" data-act="edSet" data-k="${key}" data-v='${JSON.stringify(v)}' aria-label="Cor ${i + 1}"></button>`; }).join('')}</div>`;
    },
    slider(key, min, max, step, fmt) {
      const v = Ed.get(key);
      return `<label class="ed-slider"><span>${fmt(v)}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-inp="edRange" data-k="${key}"></label>`;
    },
    get(key) {
      const s = Ed.st;
      if (key.indexOf('kit.') === 0) return s.look.kit[key.slice(4)];
      if (key.indexOf('st.') === 0) return s[key.slice(3)];
      return s.look[key];
    },
    set(key, v) {
      const s = Ed.st;
      if (key.indexOf('kit.') === 0) { s.look.kit[key.slice(4)] = v; s.kitView = 'apres'; }
      else if (key.indexOf('st.') === 0) s[key.slice(3)] = v;
      else s.look[key] = v;
    },
    group(title, html, note) { return `<div class="ed-group"><h4>${title}</h4>${html}${note ? `<small class="muted">${note}</small>` : ''}</div>`; },

    // personagem própria escolhida? (aparência vem do arquivo, não do editor)
    custom() { const c = Ed.st && Ed.st.look.char; return !!(c && FC.Characters && FC.Characters.isCustom(c)); },
    panel() {
      const s = Ed.st, L = s.look, G = Ed.group;
      const edit = s.mode === 'edit';
      const CH = FC.Characters;
      if (Ed.custom() && ['rosto', 'cabelo', 'chuteiras', 'acess'].indexOf(s.cat) >= 0) {
        return `<p class="hint-line">${esc(CH.get(L.char).name)} usa a aparência original do modelo 3D (rosto, cabelo, corpo, uniforme e chuteiras do arquivo). Estas opções valem para a Jogadora personalizável — escolha-a na aba Atleta para usá-las.</p>`;
      }
      switch (s.cat) {
        case 'atleta': {
          const cur = L.char && CH.isCustom(L.char) ? L.char : 'padrao';
          return `<p class="hint-line">Escolha a sua atleta. Gire o modelo arrastando a tela ou com os botões.</p><div class="ch-list">` + CH.LIST.map((c) => {
            const e = CH.entry(c.id), st = !c.file ? '' : e && e.container ? '' : e && e.error ? ' · não carregou' : e && e.promise ? ' · carregando…' : '';
            return `<button type="button" class="list-item ch-card ${cur === c.id ? 'sel' : ''}" data-act="edChar" data-v="${c.id}">
              <span class="li-main"><b>${esc(c.name)}${cur === c.id ? ' ✓' : ''}</b><small>${esc(c.desc)}${st}</small></span></button>`;
          }).join('') + '</div>' + (cur !== 'padrao' ? G('Altura', Ed.slider('height', 1.5, 1.92, 0.01, (v) => v.toFixed(2).replace('.', ',') + ' m'), 'O modelo é redimensionado para a altura escolhida.') : '');
        }
        case 'id': {
          const natOpts = Object.keys(FC.NATIONS).sort((a, b) => FC.NATIONS[a][0].localeCompare(FC.NATIONS[b][0])).map((n) => `<option value="${n}" ${n === s.nat ? 'selected' : ''}>${esc(FC.NATIONS[n][0])}</option>`).join('');
          return `<div class="two"><label>Nome<input id="edFirst" maxlength="16" value="${esc(s.first)}" data-inp="edText" data-k="first" autocomplete="off"></label>
            <label>Sobrenome<input id="edLast" maxlength="18" value="${esc(s.last)}" data-inp="edText" data-k="last" autocomplete="off"></label></div>
            <label>Apelido <small class="muted">(opcional)</small><input maxlength="14" value="${esc(s.nick)}" data-inp="edText" data-k="nick" autocomplete="off"></label>
            ${edit ? `<p class="muted">Idade ${s.age} · ${esc(FC.NATIONS[s.nat][0])} · ${FC.POS_NAMES[s.pos]}. Idade, nacionalidade e posição ficam fixas depois que a carreira começa.</p>` : `
            <div class="two"><label>Idade<select data-chg="edSel" data-k="st.age">${[16, 17, 18, 19, 20, 21].map((a) => `<option value="${a}" ${a === s.age ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
            <label>Nacionalidade<select data-chg="edSel" data-k="st.nat">${natOpts}</select></label></div>
            ${G('Posição', `<div class="chips">${POS_LIST.map((p) => `<button type="button" class="chip-btn ${p === s.pos ? 'sel' : ''}" data-act="edSet" data-k="st.pos" data-v='"${p}"' title="${FC.POS_NAMES[p]}">${FC.POS_SHORT[p]}</button>`).join('')}</div>`, FC.POS_NAMES[s.pos])}`}
            ${G('Pé dominante', Ed.chips('foot', ['Direito', 'Esquerdo'], ['D', 'E']), 'Muda a perna usada nas animações de passe e chute.')}`;
        }
        case 'rosto':
          // v9.0: o modelo 3D das jogadoras não tem nariz, boca e orelhas separados (o rosto é uma peça só, sem ossos faciais):
          // essas opções só aparecem quando o jogo usa o corpo gerado por código, onde elas mudam o modelo de verdade
          if (FC.ModelLibrary && FC.ModelLibrary.light) {
            return G('Tom de pele', Ed.swatches('skin', AP.SKIN, true)) + G('Formato do rosto', Ed.chips('face', AP.FACE), 'Muda a proporção da cabeça.') +
              G('Olhos', Ed.chips('eyes', AP.EYES) + Ed.swatches('eyeColor', AP.EYE_COLORS, true)) + G('Sobrancelhas', Ed.chips('brows', AP.BROWS)) +
              `<p class="hint-line">Nariz, boca e orelhas: o modelo 3D das jogadoras não tem essas partes separadas, então não há ajuste para elas.</p>`;
          }
          return G('Tom de pele', Ed.swatches('skin', AP.SKIN, true)) + G('Formato do rosto', Ed.chips('face', AP.FACE)) + G('Olhos', Ed.chips('eyes', AP.EYES) + Ed.swatches('eyeColor', AP.EYE_COLORS, true)) +
            G('Sobrancelhas', Ed.chips('brows', AP.BROWS)) + G('Nariz', Ed.chips('nose', AP.NOSE)) + G('Boca', Ed.chips('mouth', AP.MOUTH)) + G('Orelhas', Ed.chips('ears', AP.EARS));
        case 'cabelo': {
          const grp = (ids) => `<div class="chips">${ids.map((i) => `<button type="button" class="chip-btn ${L.hair === i ? 'sel' : ''}" data-act="edSet" data-k="hair" data-v="${i}">${AP.HAIR[i]}</button>`).join('')}</div>`;
          return G('Penteado', grp([4, 0, 1, 2, 3]), 'Solto (cabelo comprido do modelo), coque, rabo de cavalo, curto ou tranças — cada um muda o modelo 3D.') + G('Cor do cabelo', Ed.swatches('hairColor', AP.HAIR_COLORS, true), 'A cor também vale para as sobrancelhas.');
        }
        case 'corpo':
          if (Ed.custom()) return G('Altura', Ed.slider('height', 1.5, 1.92, 0.01, (v) => v.toFixed(2).replace('.', ',') + ' m')) + `<p class="hint-line">Peso, tipo físico e proporções: a personagem mantém o corpo original do modelo.</p>`;
          return G('Altura', Ed.slider('height', 1.5, 1.92, 0.01, (v) => v.toFixed(2).replace('.', ',') + ' m')) + G('Peso', Ed.slider('weight', 45, 90, 1, (v) => v + ' kg')) +
            G('Tipo físico', Ed.chips('build', AP.BUILD)) + G('Musculatura', Ed.slider('muscle', 0, 100, 1, (v) => v + '%')) +
            G('Proporções', `${Ed.slider('legs', 90, 110, 1, (v) => 'Pernas ' + v + '%')}${Ed.slider('torso', 90, 110, 1, (v) => 'Tronco ' + v + '%')}${Ed.slider('shoulders', 90, 115, 1, (v) => 'Ombros ' + v + '%')}`);
        case 'uniforme':
          if (Ed.custom()) return `<p class="hint-line">A personagem usa o uniforme original do modelo em todas as telas e partidas (as cores do clube não mudam o modelo).</p>` +
            G('Número da camisa', `<div class="num-pick"><button type="button" class="btn small" data-act="edNum" data-v="-1">−</button><b>${s.num}</b><button type="button" class="btn small" data-act="edNum" data-v="1">+</button></div>`, 'Número no elenco e na súmula (o número pintado no modelo é o do arquivo).') +
            G('Nome nas costas', Ed.chips('st.backPref', AP.BACK, [0, 1, 2]), 'Como o seu nome aparece nas escalações.');
          return G('Visualizar', `<div class="seg">${(s.club ? [['clube', 'Uniforme do clube'], ['apres', 'Uniforme personalizado']] : [['apres', 'Uniforme personalizado']]).map((o) => `<button type="button" class="seg-btn ${s.kitView === o[0] ? 'sel' : ''}" data-act="edSet" data-k="st.kitView" data-v='"${o[0]}"'>${o[1]}</button>`).join('')}</div>`, 'Nas partidas oficiais você usa as cores do seu clube; as cores personalizadas aparecem no menu e no editor.') +
            G('Camisa', Ed.swatches('kit.shirt', AP.KIT_COLORS) + Ed.chips('sleeves', AP.SLEEVES)) + G('Calção', Ed.swatches('kit.shorts', AP.KIT_COLORS) + Ed.chips('shortsLen', AP.SHORTS)) +
            G('Meião', Ed.swatches('kit.socks', AP.KIT_COLORS) + Ed.chips('socks', AP.SOCKS)) +
            G('Número da camisa', `<div class="num-pick"><button type="button" class="btn small" data-act="edNum" data-v="-1">−</button><b>${s.num}</b><button type="button" class="btn small" data-act="edNum" data-v="1">+</button></div>`, edit ? 'Se um companheiro já usa o número, vocês trocam.' : '') +
            G('Nome nas costas', Ed.chips('st.backPref', AP.BACK, [0, 1, 2]), 'Gire o personagem para ver as costas.');
        case 'chuteiras':
          return G('Modelo', Ed.chips('bootModel', AP.BOOTS)) + G('Cor principal', Ed.swatches('bootColor', AP.BOOT_COLORS)) + G('Cor do solado', Ed.swatches('bootColor2', AP.BOOT_COLORS));
        case 'acess':
          return G('Luvas', Ed.chips('gloves', ['Sem luvas', 'Com luvas']) + (L.gloves ? Ed.swatches('glovesColor', AP.ACC_COLORS) : '')) +
            G('Munhequeiras', Ed.chips('wrist', AP.WRIST) + (L.wrist ? Ed.swatches('wristColor', AP.ACC_COLORS) : '')) +
            G('Faixa de cabeça', Ed.chips('headband', ['Sem faixa', 'Com faixa']) + (L.headband ? Ed.swatches('headbandColor', AP.ACC_COLORS) : '')) +
            G('Mangas de compressão', Ed.chips('compression', AP.COMPRESSION) + (L.compression ? Ed.swatches('compressionColor', AP.ACC_COLORS) : ''), L.sleeves === 1 ? 'Ficam escondidas pela manga longa.' : '') +
            G('Fita no meião', Ed.chips('tape', ['Sem fita', 'Com fita']) + (L.tape ? Ed.swatches('tapeColor', AP.ACC_COLORS) : ''), L.socks !== 0 ? 'Aparece com o meião alto.' : '') +
            G('Braçadeira de capitã', Ed.chips('captain', ['Não', 'Sim']));
        default: return '';
      }
    },

    renderPanel() {
      const el = $('#edOpts'); if (!el) return;
      const top = el.scrollTop;
      el.innerHTML = Ed.panel();
      el.scrollTop = top;
      document.querySelectorAll('.ed-cats .tab').forEach((b) => b.classList.toggle('sel', b.dataset.v === Ed.st.cat));
    }
  };

  Screens.editor = {
    render(p) {
      if (!Ed.st || p.fresh) Ed.begin(p.mode || 'create');
      const s = Ed.st;
      return `<header class="topbar"><button class="icon-btn" data-act="edBack" aria-label="Voltar"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button>
        <h2>${s.mode === 'edit' ? 'Editar personagem' : 'Crie sua jogadora'}</h2>
        <button class="btn primary ed-done" data-act="edDone">${s.mode === 'edit' ? 'Salvar visual' : 'Escolher liga e clube'}</button></header>
      <div class="editor-layout">
        <div class="panel ed-panel">
          <nav class="tabs ed-cats">${CATS.map((c) => `<button class="tab ${c[0] === s.cat ? 'sel' : ''}" data-act="edCat" data-v="${c[0]}">${c[1]}</button>`).join('')}</nav>
          <div class="ed-opts" id="edOpts">${Ed.panel()}</div>
        </div>
        <div class="preview-space" id="edView">
          <div class="ed-view-btns">
            <button class="btn small" data-act="edRot" data-v="-1" aria-label="Girar para a esquerda"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 7H4V3M4.5 7A8 8 0 1 1 4 13" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>
            <button class="btn small" data-act="edAuto">${FC.View.preview.auto ? 'Parar giro' : 'Girar'}</button>
            <button class="btn small" data-act="edRot" data-v="1" aria-label="Girar para a direita"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M16 7h4V3M19.5 7A8 8 0 1 0 20 13" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>
            <button class="btn small" data-act="edFocus">${FC.View.preview.focus === 'face' ? 'Corpo inteiro' : 'Aproximar rosto'}</button>
          </div>
          <p class="ed-hint">Arraste para girar 360°</p>
        </div>
      </div>`;
    },
    after() {
      Ed.preview();
      const v = $('#edView');
      if (v) {
        let drag = null;
        v.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = e.clientX; FC.View.preview.auto = false; try { v.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
        v.addEventListener('pointermove', (e) => { if (drag == null) return; FC.View.preview.yaw += (e.clientX - drag) * 0.012; drag = e.clientX; });
        const end = () => { drag = null; };
        v.addEventListener('pointerup', end); v.addEventListener('pointercancel', end);
      }
    },
    on: {
      edCat(el) { Ed.st.cat = el.dataset.v; Ed.renderPanel(); },
      edChar(el) {
        const id = el.dataset.v;
        if (id === 'padrao') delete Ed.st.look.char; else Ed.st.look.char = id;
        Ed.renderPanel(); Ed.preview();
        if (id !== 'padrao') FC.Characters.ensure(id).then((e) => { if (!Ed.st) return; if (!e) UI.toast('Não foi possível carregar a personagem; a jogadora padrão continua disponível.'); Ed.renderPanel(); Ed.preview(); });
      },
      edSet(el) {
        const k = el.dataset.k, v = JSON.parse(el.dataset.v);
        Ed.set(k, v);
        if (k === 'st.nat' && Ed.st.mode === 'create') { /* mantém o nome digitado */ }
        Ed.renderPanel(); Ed.preview();
      },
      edSel(el) { const k = el.dataset.k; Ed.set(k, k === 'st.age' ? +el.value : el.value); Ed.renderPanel(); },
      edText(el) { Ed.st[el.dataset.k] = el.value; if (el.dataset.k !== 'first' || true) { clearTimeout(Ed.tT); Ed.tT = setTimeout(Ed.preview, 400); } },
      edRange(el) {
        const k = el.dataset.k, v = +el.value;
        Ed.set(k, v);
        const lbl = el.parentElement.querySelector('span');
        if (lbl) lbl.textContent = k === 'height' ? v.toFixed(2).replace('.', ',') + ' m' : k === 'weight' ? v + ' kg' : k === 'muscle' ? v + '%' : (k === 'legs' ? 'Pernas ' : k === 'torso' ? 'Tronco ' : 'Ombros ') + v + '%';
        clearTimeout(Ed.rT); Ed.rT = setTimeout(Ed.preview, 60);
      },
      edNum(el) { Ed.st.num = ((Ed.st.num - 1 + +el.dataset.v + 99) % 99) + 1; Ed.renderPanel(); Ed.preview(); },
      edRot(el) { FC.View.preview.auto = false; FC.View.preview.yaw += +el.dataset.v * Math.PI / 4; UI.refreshEdButtons(); },
      edAuto() { FC.View.preview.auto = !FC.View.preview.auto; UI.refreshEdButtons(); },
      edFocus() { FC.View.preview.focus = FC.View.preview.focus === 'face' ? 'body' : 'face'; UI.refreshEdButtons(); },
      edBack() {
        if (Ed.st.mode === 'edit') { Ed.st = null; UI.show('hub'); } else UI.show('mode');
      },
      edDone() {
        const s = Ed.st;
        const name = Ed.fullName();
        if (s.first.trim().length < 2 || name.length < 3) { UI.toast('Digite nome e sobrenome.'); s.cat = 'id'; Ed.renderPanel(); return; }
        if (s.mode === 'edit') {
          FC.Career.applyAppearance({ name, nick: s.nick, backPref: s.backPref, look: s.look, num: s.num });
          UI.toast('Visual salvo. Evolução, contrato e estatísticas foram mantidos.');
          Ed.st = null; UI.tab = 'inicio'; UI.show('hub');
          return;
        }
        UI.form = { mode: 'player', name, nick: s.nick, backPref: s.backPref, age: s.age, nat: s.nat, pos: s.pos, num: s.num, look: JSON.parse(JSON.stringify(s.look)), seed: (UI.form && UI.form.mode === 'player' && UI.form.seed) || (Math.random() * 1e9) >>> 0 };
        UI.show('pickLeague');
      }
    }
  };

  UI.refreshEdButtons = function () {
    const b = document.querySelectorAll('.ed-view-btns .btn');
    if (b[1]) b[1].textContent = FC.View.preview.auto ? 'Parar giro' : 'Girar';
    if (b[3]) b[3].textContent = FC.View.preview.focus === 'face' ? 'Corpo inteiro' : 'Aproximar rosto';
  };
  FC.Editor = Ed;
})(window.FC = window.FC || {});
