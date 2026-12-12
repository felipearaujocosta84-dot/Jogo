/* Elenco original. Cada lutador: aparência (gerada em pixel art), atributos,
   especial (custa 1 barra de ki), supremo cinematográfico (3 barras) e transformações. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};

  KA.ROSTER = [
    {
      id: 'kaien', name: 'KAIEN', title: 'O Punho de Brasa',
      scale: 1, build: 1, hair: 'spiky', sleeves: 'short', band: true, under: true,
      colors: { skin: '#f0b088', top: '#c8283a', bottom: '#5a5f72', belt: '#20202c', boots: '#2b2b3a', accent: '#f4f4f4', under: '#22222e', hair: '#3a2418' },
      stats: { hp: 1000, pow: 1.0, def: 1.0, spd: 1.0 },
      ki: { color: '#ff8a2a', core: '#fff1c2' },
      special: { type: 'beam', name: 'LANÇA SOLAR', color: '#ff7b1c', core: '#fff4d0', width: 12, dmg: 9 },
      super: { type: 'megaBeam', name: 'SOL NASCENTE', color: '#ff5a10', core: '#fffbe8', width: 30, dmg: 15 },
      forms: [
        { name: 'BASE', hair: '#3a2418' },
        { name: 'BRASA', hair: '#ff6a1a', aura: '#ff7a1a', aura2: '#ffd36a', pow: 1.22, spd: 1.1, cost: 200, drain: 0.1, spike: 1.25, pull: 0.25, eye: '#c01810' },
        { name: 'BRASA SOLAR', hair: '#fff2c4', aura: '#ffe08a', aura2: '#ffffff', pow: 1.42, spd: 1.2, cost: 300, drain: 0.17, spike: 1.45, pull: 0.35, spark: '#fff7a0', eye: '#e04010' }
      ],
      story: 'Lutador errante que busca o lendário Torneio dos Céus.'
    },
    {
      id: 'ryuka', name: 'RYUKA', title: 'A Corrente Veloz',
      scale: 0.94, build: 0.88, hair: 'pony', sleeves: 'none', under: false, chest: 0.95,
      colors: { skin: '#f6c7a2', top: '#1c9c9a', bottom: '#eae6dc', belt: '#1a3c66', boots: '#1a3c66', accent: '#1a3c66', hair: '#1e1a2a' },
      stats: { hp: 900, pow: 0.92, def: 0.92, spd: 1.22 },
      ki: { color: '#3ae0ff', core: '#e8ffff' },
      special: { type: 'volley', name: 'COMETAS GÊMEOS', color: '#2ad8ff', core: '#effeff', count: 8, dmg: 30 },
      super: { type: 'meteor', name: 'CHUVA DE ESTRELAS', color: '#3ae0ff', core: '#ffffff', count: 16, dmg: 52 },
      forms: [
        { name: 'BASE', hair: '#1e1a2a' },
        { name: 'MARÉ', hair: '#3ff2e6', aura: '#38e6ff', aura2: '#d8ffff', pow: 1.2, spd: 1.18, cost: 200, drain: 0.1, eye: '#0a6aa0' }
      ],
      story: 'Mestra das técnicas de velocidade, treinada nas cachoeiras do norte.'
    },
    {
      id: 'gorran', name: 'GORRAN', title: 'O Colosso',
      scale: 1.18, build: 1.25, hair: 'mohawk', sleeves: 'none', pads: true, chest: 1.12,
      colors: { skin: '#a8724c', top: '#5f6a2c', bottom: '#5a3a26', belt: '#2a1a12', boots: '#2a1a12', accent: '#8a8f98', pad: '#9a9fa8', hair: '#c62a20' },
      stats: { hp: 1250, pow: 1.2, def: 1.15, spd: 0.82 },
      ki: { color: '#7dff3a', core: '#efffd8' },
      special: { type: 'quake', name: 'TERREMOTO', color: '#9aff4a', core: '#ffffff', dmg: 120 },
      super: { type: 'giantBall', name: 'ESMAGA-PLANETAS', color: '#6aff2a', core: '#f4ffe0', dmg: 380 },
      forms: [
        { name: 'BASE', hair: '#c62a20' },
        { name: 'FÚRIA', hair: '#ff9a1a', aura: '#ff3a1a', aura2: '#ffb04a', pow: 1.25, spd: 1.1, cost: 200, drain: 0.1, grow: 1.08, spike: 1.4, eye: '#ffde3a' }
      ],
      story: 'Gladiador das montanhas. Quer provar que força bruta vence qualquer técnica.'
    },
    {
      id: 'vex', name: 'VEX', title: 'Príncipe do Vazio',
      scale: 1.02, build: 0.98, hair: 'long', sleeves: 'long', pads: true, gloves: true,
      colors: { skin: '#e2c4c8', top: '#232846', bottom: '#2c2f4a', belt: '#8a3adc', boots: '#e8e8f0', accent: '#e8e8f0', pad: '#8a3adc', hair: '#e6e6ee' },
      stats: { hp: 1000, pow: 1.08, def: 0.98, spd: 1.04 },
      ki: { color: '#b45aff', core: '#f6e8ff' },
      special: { type: 'spear', name: 'LANÇA DO VAZIO', color: '#c060ff', core: '#ffffff', dmg: 140 },
      super: { type: 'megaBeam', name: 'CANHÃO ECLIPSE', color: '#8a2aff', core: '#f8eaff', width: 32, dmg: 15, dark: true },
      forms: [
        { name: 'BASE', hair: '#e6e6ee' },
        { name: 'ABISMO', hair: '#d0204a', aura: '#7a1aff', aura2: '#ff3a8a', pow: 1.28, spd: 1.12, cost: 200, drain: 0.1, spike: 1.2, pull: 0.15, eye: '#ff2a4a' }
      ],
      story: 'Herdeiro de um império destruído. Busca o poder absoluto a qualquer preço.'
    },
    {
      id: 'tenji', name: 'TENJI', title: 'Sombra Relâmpago',
      scale: 0.98, build: 0.92, hair: 'short', sleeves: 'long', scarf: true, mask: true,
      colors: { skin: '#e8b890', top: '#3a3f48', bottom: '#2c3038', belt: '#b02030', boots: '#1c1e24', accent: '#7a808c', scarf: '#c8202e', hair: '#c8ccd8' },
      stats: { hp: 950, pow: 0.98, def: 0.95, spd: 1.15 },
      ki: { color: '#5ab0ff', core: '#eef6ff' },
      special: { type: 'teleport', name: 'PASSO FANTASMA', color: '#5ab0ff', core: '#ffffff', dmg: 110 },
      super: { type: 'rush', name: 'MIL SOMBRAS', color: '#4aa0ff', core: '#ffffff', dmg: 38 },
      forms: [
        { name: 'BASE', hair: '#c8ccd8' },
        { name: 'RELÂMPAGO', hair: '#5ac8ff', aura: '#3a90ff', aura2: '#e0f4ff', pow: 1.2, spd: 1.2, cost: 200, drain: 0.1, spike: 1.35, pull: 0.2, spark: '#bfe8ff', eye: '#2a6aff' }
      ],
      story: 'Ninja sem clã. Ninguém nunca viu seu rosto — nem o seu golpe.'
    }
  ];
  KA.charById = (id) => KA.ROSTER.find((c) => c.id === id) || KA.ROSTER[0];
})();
