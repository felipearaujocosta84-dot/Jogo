/* FOOTBALL CAREER 3D - catálogo de aparência do personagem (editor e geração aleatória).
   Cada opção aqui altera de verdade o modelo 3D (ver js/render/humanoid.js). */
(function (FC) {
  'use strict';
  const U = FC.U;

  const A = {
    SKIN: ['#f3d2b3', '#e8b98f', '#d19a6c', '#a8714a', '#7d4e30', '#55331d'],
    HAIR_COLORS: ['#15100c', '#3b2416', '#6b4325', '#a57444', '#d8b679', '#8e2f15', '#9a9a9a', '#f0f0ee'],
    EYE_COLORS: ['#2b1a10', '#5a3a1e', '#3f6a3a', '#3b6fa8', '#6b6b6b'],
    KIT_COLORS: ['#f2f2f2', '#151515', '#c8102e', '#1d4fa0', '#0f7a3c', '#f2c200', '#ff7a00', '#6a1b9a', '#7cc4f2', '#ad1457'],
    BOOT_COLORS: ['#151515', '#f2f2f2', '#ff4d2e', '#ffd23f', '#2ecc71', '#1d8cff', '#ff3d9a', '#8e44ad', '#c0c0c0', '#00d1c1'],
    ACC_COLORS: ['#f2f2f2', '#151515', '#c8102e', '#1d4fa0', '#ffd23f', '#2ecc71', '#ff7a00', '#ff3d9a'],

    FACE: ['Oval', 'Redondo', 'Alongado', 'Quadrado', 'Fino'],
    EYES: ['Normais', 'Grandes', 'Pequenos', 'Puxados'],
    BROWS: ['Finas', 'Normais', 'Grossas', 'Arqueadas'],
    NOSE: ['Pequeno', 'Médio', 'Grande', 'Largo', 'Fino'],
    MOUTH: ['Fina', 'Média', 'Larga', 'Carnuda'],
    EARS: ['Pequenas', 'Médias', 'Grandes', 'De abano'],
    BEARD: ['Sem barba', 'Por fazer', 'Cavanhaque', 'Bigode', 'Bigode e cavanhaque', 'Barba curta', 'Barba cheia'],
    // penteados das jogadoras (cada um existe de verdade no modelo 3D: ver js/render/female.js; "Solto" é o cabelo
    // comprido do próprio modelo; nos outros as mechas compridas somem e entra a peça do penteado)
    HAIR: ['Coque', 'Rabo de cavalo', 'Curto', 'Tranças', 'Solto'],
    HAIR_GROUP: { curtos: [2], medios: [0], longos: [1, 3, 4] },
    BUILD: ['Magro', 'Normal', 'Atlético', 'Forte'],
    SLEEVES: ['Manga curta', 'Manga longa'],
    SHORTS: ['Normal', 'Curto', 'Longo'],
    SOCKS: ['Meião alto', 'Abaixo do joelho', 'Meião baixo'],
    BOOTS: ['Clássica', 'Moderna', 'Cano alto'],
    WRIST: ['Nenhuma', 'Pulso esquerdo', 'Pulso direito', 'Os dois'],
    COMPRESSION: ['Nenhuma', 'Mangas nos braços'],
    BACK: ['Sobrenome', 'Apelido', 'Nome completo'],

    defaults() {
      return {
        skin: 2, hairColor: 0, hair: 1, height: 1.68, weight: 60, build: 1, muscle: 50, legs: 100, torso: 100, shoulders: 100,
        face: 0, eyes: 0, eyeColor: 0, brows: 1, nose: 1, mouth: 1, ears: 1, beard: 0,
        sleeves: 0, shortsLen: 0, socks: 0, kit: { shirt: '#f2f2f2', shorts: '#151515', socks: '#f2f2f2' },
        bootModel: 0, bootColor: '#151515', bootColor2: '#f2f2f2',
        gloves: 0, glovesColor: '#151515', wrist: 0, wristColor: '#f2f2f2', headband: 0, headbandColor: '#151515',
        compression: 0, compressionColor: '#151515', captain: 0, tape: 0, tapeColor: '#f2f2f2', foot: 'D'
      };
    },

    // completa aparências antigas (salvas antes do editor) com valores padrão
    normalize(l) {
      const d = A.defaults();
      const o = Object.assign(d, l || {});
      o.kit = Object.assign(A.defaults().kit, (l && l.kit) || {});
      // compatibilidade: tons de pele antigos (0-3) viraram 6 tons
      if (l && l.skinV !== 2 && typeof l.skin === 'number' && l.skin <= 3 && !l.v2) o.skin = [0, 2, 3, 5][l.skin];
      o.v2 = 1;
      o.height = U.clamp(+o.height || 1.68, 1.5, 1.92);
      o.weight = U.clamp(+o.weight || 60, 45, 90);
      o.hair = ((o.hair | 0) % 5 + 5) % 5;   // saves antigos (10 cortes) viram um dos 5 penteados femininos
      o.beard = 0;
      o.muscle = U.clamp(+o.muscle, 0, 100); o.legs = U.clamp(+o.legs || 100, 90, 110);
      o.torso = U.clamp(+o.torso || 100, 90, 110); o.shoulders = U.clamp(+o.shoulders || 100, 90, 115);
      return o;
    },

    // aparência aleatória para os jogadores gerados pelo jogo (variedade realista)
    random(rng, nat) {
      const set = (FC.NATIONS[nat] || FC.NATIONS.BRA)[1];
      const skinW = {
        br: [1, 2, 3, 2, 2, 1.5], pt: [3, 3, 2, 1, 0.5, 0.2], en: [5, 2, 1, 1, 1, 1], es: [2, 4, 3, 1, 0.5, 0.2], it: [3, 4, 2, 0.5, 0.2, 0.1],
        de: [6, 2, 1, 0.5, 0.5, 0.5], fr: [2, 2, 1, 1.5, 1.5, 2], nl: [5, 2, 1, 0.5, 1, 1], ar: [0.5, 2, 4, 2, 0.5, 0.2], hr: [7, 2, 0.5, 0, 0, 0],
        ja: [2, 6, 1, 0, 0, 0], wa: [0, 0, 0.3, 1, 3, 6], tr: [2, 4, 3, 0.5, 0.1, 0], gr: [3, 4, 2, 0.3, 0.1, 0],
        ko: [2, 6, 1, 0, 0, 0], zh: [1, 5, 3, 0.5, 0, 0], sl: [7, 2, 0.5, 0.1, 0.1, 0.1], nr: [8, 1, 0.3, 0.2, 0.3, 0.3]
      }[set] || [2, 2, 2, 2, 1, 1];
      let r = rng() * skinW.reduce((a, b) => a + b, 0), skin = 0;
      for (let i = 0; i < 6; i++) { r -= skinW[i]; if (r <= 0) { skin = i; break; } }
      const dark = skin >= 4;
      const hairColor = dark || set === 'ja' || set === 'ar' || set === 'ko' || set === 'zh' ? rng.weighted([0, 1], (h) => (h ? 1 : 5)) : rng.weighted([0, 1, 2, 3, 4, 5], (h) => [4, 3, 2, 1.2, set === 'de' || set === 'nl' || set === 'en' || set === 'hr' || set === 'nr' || set === 'sl' ? 2 : 0.4, 0.3][h]);
      const hair = rng.weighted([0, 1, 2, 3, 4], (h) => (dark ? [3, 3, 2, 3, 2] : [3, 4, 2, 1.5, 3])[h]);
      const height = Math.round(U.clamp(1.69 + rng.gauss() * 0.065, 1.55, 1.86) * 100) / 100;
      return {
        skin, hairColor, hair, height, weight: Math.round(U.clamp(height * height * rng.range(19.5, 23.5), 48, 80)),
        build: rng.weighted([0, 1, 2, 3], (b) => [1, 4, 3, 1][b]), muscle: rng.int(30, 75), legs: rng.int(96, 104), torso: 100, shoulders: rng.int(96, 106),
        face: rng.int(0, 4), eyes: rng.int(0, 3), eyeColor: dark ? 0 : rng.weighted([0, 1, 2, 3], (e) => [4, 3, 1, 1][e]), brows: rng.int(0, 3),
        nose: rng.int(0, 4), mouth: rng.int(0, 3), ears: rng.weighted([0, 1, 2, 3], (e) => [2, 5, 2, 0.5][e]),
        beard: 0, foot: rng() < 0.22 ? 'E' : 'D',
        socks: rng() < 0.75 ? 0 : rng.int(1, 2), bootModel: rng.int(0, 2), bootColor: rng.pick(A.BOOT_COLORS), bootColor2: rng.pick(['#151515', '#f2f2f2']),
        sleeves: rng() < 0.12 ? 1 : 0, wrist: rng() < 0.15 ? rng.int(1, 3) : 0, wristColor: '#f2f2f2', headband: rng() < 0.04 ? 1 : 0, v2: 1
      };
    },

    // campos guardados de forma compacta para os ~5.700 jogadores gerados
    PACK: ['skin', 'hairColor', 'hair', 'height', 'beard', 'face', 'build', 'nose', 'foot', 'weight', 'brows', 'ears', 'mouth', 'eyes', 'socks', 'bootModel', 'bootColor', 'sleeves', 'wrist', 'eyeColor'],
    pack(l) { return A.PACK.map((k) => (l[k] === undefined ? null : l[k])); },
    unpack(a) {
      if (!Array.isArray(a)) return a;
      const o = {};
      A.PACK.forEach((k, i) => { if (a[i] !== null && a[i] !== undefined) o[k] = a[i]; });
      if (a.length <= 4) delete o.v2; else o.v2 = 1;
      return o;
    },

    backName(p) {
      const pref = p.backPref || 0;
      if (pref === 1 && p.nick) return p.nick;
      if (pref === 2) return p.name;
      const parts = String(p.name || '').split(' ');
      return parts.length > 1 ? parts.slice(1).join(' ') : parts[0];
    }
  };
  FC.Appearance = A;
  // compatibilidade com o código existente
  FC.randomLook = function (rng, nat) { return A.random(rng, nat); };
})(window.FC = window.FC || {});
