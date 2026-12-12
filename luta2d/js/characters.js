/* Elenco: seis lutadores baseados nos designs enviados pelo jogador (cavaleiro sombrio,
   samurai rubro, guerreiro alado, samurai das lâminas, maga do fogo e ronin).
   Cada um é reconstruído em pixel art animada pelo gerador de sprites. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};

  KA.ROSTER = [
    {
      id: 'shin', name: 'SHIN', title: 'O Ronin do Chapéu de Palha',
      scale: 1, build: 0.98, head: 'straw', hair: 'short', sleeves: 'long', legW: 1.55, weapon: 'katana', reach: 1.3, bladeGlow: true,
      colors: { skin: '#e8b890', top: '#262c52', bottom: '#20264a', belt: '#d0882a', boots: '#5a3a24', accent: '#d0882a', hair: '#141420', gold: '#b48a4c', blade: '#bfe6ff', glow: '#7ac8ff' },
      stats: { hp: 1000, pow: 1.02, def: 1.0, spd: 1.05 },
      ki: { color: '#5ab0ff', core: '#eef6ff' },
      special: { type: 'teleport', name: 'CORTE RELÂMPAGO', color: '#6ab8ff', core: '#ffffff', dmg: 115 },
      super: { type: 'rush', name: 'MIL CORTES DO VENTO', color: '#5ab0ff', core: '#ffffff', dmg: 36 },
      forms: [
        { name: 'BASE' },
        { name: 'TEMPESTADE', aura: '#3a90ff', aura2: '#e0f4ff', pow: 1.22, spd: 1.15, cost: 200, drain: 0.1, spark: '#bfe8ff', blade: '#eaf8ff', glow: '#ffffff' }
      ],
      story: 'Espadachim sem mestre. Viaja em busca do cavaleiro que destruiu sua vila.'
    },
    {
      id: 'valdrak', name: 'VALDRAK', title: 'O Cavaleiro do Abismo',
      scale: 1.12, build: 1.18, head: 'helm', sleeves: 'long', gloves: true, pads: true, spikes: true, core: true, kneePad: true,
      cape: true, capeLen: 1.05, weapon: 'greatsword', reach: 1.55, bladeGlow: true,
      colors: { skin: '#2a3150', top: '#1e2a4a', bottom: '#18203a', belt: '#0e1426', boots: '#151b32', accent: '#2a3a68', pad: '#27365e', scarf: '#c41e2a', cape: '#1a2c4c', blade: '#2c4070', glow: '#6ad8ff' },
      stats: { hp: 1200, pow: 1.18, def: 1.15, spd: 0.86 },
      ki: { color: '#3ab8ff', core: '#e8faff' },
      special: { type: 'crescent', name: 'LÂMINA LUNAR', color: '#3ac0ff', core: '#eafcff', dmg: 95 },
      super: { type: 'megaBeam', name: 'RUÍNA DO ABISMO', color: '#2a7aff', core: '#dff6ff', width: 32, dmg: 15 },
      forms: [
        { name: 'BASE' },
        { name: 'DESPERTAR', aura: '#2a6aff', aura2: '#8ae8ff', pow: 1.28, spd: 1.12, cost: 200, drain: 0.1, grow: 1.05, glow: '#d8ffff', cape: '#3a1020', spark: '#9ae8ff' }
      ],
      story: 'Um cavaleiro morto que voltou do abismo. Sua espada consome a luz.'
    },
    {
      id: 'akagane', name: 'AKAGANE', title: 'O Samurai Rubro',
      scale: 1.05, build: 1.12, head: 'kabuto', sleeves: 'long', gloves: true, pads: true, kneePad: true,
      coat: { mat: 'pad', len: 0.75 }, weapon: 'staff', reach: 1.45,
      colors: { skin: '#2a2228', top: '#c42434', bottom: '#1c1c26', belt: '#3a2a40', boots: '#7a2020', accent: '#2a1c18', pad: '#e03444', scarf: '#a01e2c', gold: '#ffcc2a', blade: '#d8d8e0', glow: '#ff9a20' },
      stats: { hp: 1100, pow: 1.1, def: 1.1, spd: 0.92 },
      ki: { color: '#ff7a1a', core: '#fff0c0' },
      special: { type: 'quake', name: 'LANÇA SÍSMICA', color: '#ff8a2a', core: '#fff4d0', dmg: 120 },
      super: { type: 'meteor', name: 'CHUVA DE LANÇAS', color: '#ff6a1a', core: '#fff0c0', count: 16, dmg: 50 },
      forms: [
        { name: 'BASE' },
        { name: 'ONI', aura: '#ff2a1a', aura2: '#ffb04a', pow: 1.25, spd: 1.1, cost: 200, drain: 0.1, glow: '#ff3a2a' }
      ],
      story: 'General de um exército extinto. Ainda obedece a uma ordem que ninguém lembra.'
    },
    {
      id: 'seraph', name: 'SERAPH', title: 'O Anjo Caído',
      scale: 1.06, build: 1.02, head: 'hood', sleeves: 'long', gloves: true, pads: true, wings: true, kneePad: true,
      coat: { mat: 'under', len: 0.95 }, weapon: 'sword', reach: 1.35,
      colors: { skin: '#3a3a44', top: '#4c4c58', bottom: '#33333c', belt: '#2a2a30', boots: '#2e2e36', accent: '#5a5a66', pad: '#6a6a78', under: '#4a3a5c', cape: '#3e3e48', wing: '#efe6d2', wing2: '#3a3a46', blade: '#20202a', gold: '#e0b040', glow: '#fff0c0' },
      stats: { hp: 980, pow: 1.04, def: 1.0, spd: 1.08 },
      ki: { color: '#f4e8c8', core: '#ffffff' },
      special: { type: 'spear', name: 'LANÇA DE LUZ', color: '#ffe8a8', core: '#ffffff', dmg: 140 },
      super: { type: 'megaBeam', name: 'JUÍZO CELESTE', color: '#b090ff', core: '#ffffff', width: 30, dmg: 15, dark: true },
      forms: [
        { name: 'BASE' },
        { name: 'ARCANJO', aura: '#fff0c0', aura2: '#c0a0ff', pow: 1.24, spd: 1.15, cost: 200, drain: 0.1, wing2: '#fff6e0', glow: '#ffe080' }
      ],
      story: 'Expulso do céu por ter uma asa negra. Quer provar que ainda é digno.'
    },
    {
      id: 'kagero', name: 'KAGERO', title: 'O Samurai das Lâminas',
      scale: 0.98, build: 0.95, head: 'jingasa', hair: 'short', sleeves: 'long', legW: 1.45, vest: true, weapon: 'katana', reach: 1.3, bladeGlow: true,
      colors: { skin: '#e0b090', top: '#22305a', under: '#a03a2a', bottom: '#26346a', belt: '#c8d0e0', boots: '#1c2238', accent: '#4a5c90', hair: '#1a1828', gold: '#c09040', blade: '#d8f0ff', glow: '#9ae0ff' },
      stats: { hp: 950, pow: 0.98, def: 0.95, spd: 1.2 },
      ki: { color: '#7ad0ff', core: '#f0fcff' },
      special: { type: 'crescent', name: 'CORTE GÉLIDO', color: '#8ae0ff', core: '#ffffff', dmg: 85 },
      super: { type: 'rush', name: 'DANÇA DAS SETE LÂMINAS', color: '#7ad0ff', core: '#ffffff', dmg: 38 },
      forms: [
        { name: 'BASE' },
        { name: 'LÂMINA GÉLIDA', aura: '#5ad8ff', aura2: '#ffffff', pow: 1.2, spd: 1.2, cost: 200, drain: 0.1, blade: '#ffffff', glow: '#e8ffff', spark: '#d8f8ff' }
      ],
      story: 'Carrega sete espadas, uma para cada mestre que derrotou.'
    },
    {
      id: 'rubi', name: 'RUBI', title: 'A Maga Escarlate',
      scale: 0.93, build: 0.86, hair: 'mage', sleeves: 'long', collar: true, coat: { mat: 'top', len: 1.05 }, handFire: true,
      colors: { skin: '#f4d0b8', top: '#c02a2a', under: '#c8c0b0', bottom: '#2a2a34', belt: '#4a2a20', boots: '#a02020', accent: '#e8e0d0', hair: '#c81e28' },
      stats: { hp: 900, pow: 1.0, def: 0.9, spd: 1.1 },
      ki: { color: '#ff7a1a', core: '#fff2b0' },
      special: { type: 'volley', name: 'CHAMAS GÊMEAS', color: '#ff6a1a', core: '#fff2a0', count: 8, dmg: 30 },
      super: { type: 'giantBall', name: 'SOL CARMESIM', color: '#ff4a10', core: '#fff4c0', dmg: 360 },
      forms: [
        { name: 'BASE' },
        { name: 'FÊNIX', hair: '#ffb030', aura: '#ff5a10', aura2: '#ffe060', pow: 1.25, spd: 1.12, cost: 200, drain: 0.1, eye: '#ff8a00' }
      ],
      story: 'Aprendiz que roubou o grimório proibido. O fogo responde à sua raiva.'
    }
  ];
  KA.charById = (id) => KA.ROSTER.find((c) => c.id === id) || KA.ROSTER[0];
})();
