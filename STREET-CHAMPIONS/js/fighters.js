/* STREET CHAMPIONS — personagens: dados (nome, biografia, atributos, especiais, finalização,
   quadros de animação) e a classe Fighter (física, estados e entrada). */
'use strict';
(function (SC) {
  /* Elenco oficial. Cada personagem usa os QUADROS DESENHADOS das folhas enviadas (tools/source),
     recortados por tools/build_sprites.py em assets/characters/<id>/sprites.png.
     anims: animação -> lista de quadros (nomes em SC.SPRITES[id].frames)
       f: quadros | fps: velocidade dos ciclos | hit: índice do quadro de impacto (golpes)
       rapid: alterna os quadros durante os quadros ativos (sequência de golpes)
     Animações sem quadro próprio usam o quadro indicado mais deslocamento/rotação do corpo inteiro
     (ver README: "animações que ainda precisam de assets"). */
  const A = (f, o = {}) => Object.assign({ f: Array.isArray(f) ? f : [f] }, o);
  SC.FIGHTERS = [
    {
      id: 'kairo', name: 'KAIRO', title: 'O Punho das Sombras',
      img: 'assets/characters/kairo/art.png',
      bio: 'Lutador de rua criado nos becos de uma cidade sem luz. Treinou sozinho até que a própria sombra passou a acompanhar seus golpes. ' +
        'Rápido e preciso, ataca em rajadas antes que o rival consiga reagir.',
      stats: { speed: 5, strength: 3, defense: 3, reach: 3 },
      rig: { height: 330, bodyH: 300, bodyW: 100, nat: 1 },
      colors: { energy: '#9b6bff', accent: '#c9a8ff', ui: '#6b3cff' },
      voicePitch: 1.05, victoryStyle: 'laugh', introStyle: 'dash', stage: 0,
      cine: { fx: 'shadow', enter: 'dash', line: 'Você não vai conseguir acompanhar meus movimentos.',
        enterF: { f: ['walk0', 'walk1'], fps: 16, land: ['guard'] }, present: ['front'],
        act: { f: ['jab0', 'jab1', 'jab0', 'jab1', 'guard', 'jab1'], fps: 9 }, sig: { f: ['kick', 'guard'], fps: 2.2 } },
      quote: 'Você nem viu de onde veio o golpe.',
      specials: {
        neutral: { name: 'Onda Sombria', desc: 'Dispara uma onda crescente de energia sombria.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 12, active: 2, recovery: 22, dmg: 62, proj: { style: 'shadow', speed: 10, r: 24, color: '#9b6bff', y: 0.62 }, sfx: 'energy' },
        forward: { name: 'Punho das Sombras', desc: 'Avança com uma sequência rápida de socos envoltos em sombra.', cost: 30, type: 'dash', anim: 'dash',
          startup: 8, active: 26, recovery: 18, dmg: 30, speed: 8, hits: 5, hitEvery: 5, launch: { vx: 8, vy: -8 }, color: '#9b6bff', sfx: 'whooshHeavy' },
        down: { name: 'Joelhada do Eclipse', desc: 'Salta com uma joelhada ascendente (antiaéreo).', cost: 25, type: 'rising', anim: 'rising',
          startup: 4, active: 12, recovery: 16, dmg: 90, hits: 1, rise: 17, color: '#9b6bff', sfx: 'whooshHeavy' },
      },
      finisher: { name: 'Eclipse Ascendente', type: 'starUppercut', desc: 'Um uppercut sombrio que lança o rival até sumir no céu.' },
      taunts: ['Mais rápido que a sua sombra.', 'Pisque e perdeu.', 'As ruas me ensinaram.'],
      anims: {
        idle: A(['idle0', 'idle1'], { fps: 2.5 }), walk: A(['walk0', 'idle0', 'walk1', 'idle1']), run: A(['walk0', 'walk1']),
        crouch: A('crouch'), block: A('guard'), jump: A(['knee', 'jumppunch']),
        LP: A(['jab0', 'jab1'], { hit: 1 }), HP: A(['guard', 'jab0', 'jab1'], { hit: 2 }), LK: A(['guard', 'knee'], { hit: 1 }), HK: A(['knee', 'kick'], { hit: 1 }),
        cLP: A('crouch'), cLK: A('crouch'), cHP: A(['crouch', 'jumppunch'], { hit: 1 }), cHK: A('crouch'),
        jLP: A('jumppunch'), jHP: A('jumppunch'), jLK: A(['knee', 'kick'], { hit: 1 }), jHK: A(['knee', 'kick'], { hit: 1 }),
        grab: A(['guard', 'jab1'], { hit: 1 }), hit: A('front'), victory: A(['front', 'guard'], { fps: 1.2 }), defeat: A('crouch'), intro: A('front'),
        sp_neutral: A(['guard', 'jab1'], { hit: 1 }), sp_forward: A(['jab0', 'jab1'], { rapid: true }), sp_down: A('knee'),
      },
    },
    {
      id: 'nayara', name: 'NAYARA', title: 'A Guerreira Glacial',
      img: 'assets/characters/nayara/art.png',
      bio: 'Última guardiã de um templo soterrado pelo gelo eterno. Controla o frio com a precisão de uma lâmina: ' +
        'congela os inimigos, ergue escudos de cristal e transforma o ar ao redor numa tempestade de neve.',
      stats: { speed: 4, strength: 3, defense: 4, reach: 4 },
      rig: { height: 330, bodyH: 300, bodyW: 96, nat: 1 },
      colors: { energy: '#7fd8ff', accent: '#bdeeff', ui: '#2f7dff' },
      voicePitch: 1.3, victoryStyle: 'salute', introStyle: 'teleport', stage: 2,
      cine: { fx: 'snow', enter: 'materialize', line: 'Prepare-se para congelar.',
        enterF: { f: ['tornado'], fps: 2, land: ['shield'] }, present: ['front'],
        act: { f: ['idle', 'cast', 'cast'], fps: 3 }, sig: { f: ['victory', 'block'], fps: 1.6 } },
      quote: 'O inverno não perdoa. Eu também não.',
      specials: {
        neutral: { name: 'Lança de Gelo', desc: 'Arremessa uma rajada de cristais de gelo.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 13, active: 2, recovery: 22, dmg: 64, proj: { style: 'sprite', sprite: 'iceball', speed: 9, r: 26, color: '#7fd8ff', y: 0.58 }, sfx: 'energy' },
        forward: { name: 'Tempestade Glacial', desc: 'Gira envolta numa nevasca: vários golpes e o rival fica congelado por um tempo.', cost: 35, type: 'dash', anim: 'spin',
          startup: 10, active: 28, recovery: 20, dmg: 34, speed: 5, hits: 4, hitEvery: 7, freeze: true, launch: { vx: 6, vy: -9 }, color: '#7fd8ff', sfx: 'spin' },
        down: { name: 'Estacas de Gelo', desc: 'Faz cristais de gelo brotarem do chão sob o rival (desvie andando).', cost: 30, type: 'lightning', anim: 'summon',
          startup: 12, active: 2, recovery: 26, dmg: 86, delay: 30, sprite: 'spikes', color: '#7fd8ff', sfx: 'energy' },
      },
      finisher: { name: 'Prisão Glacial', type: 'glacialTornado', desc: 'Uma nevasca giratória congela o rival e o arremessa ao céu.' },
      taunts: ['Esfrie a cabeça.', 'Gelo não sente medo.', 'Mais um floco na tempestade.'],
      anims: {
        idle: A('idle'), walk: A(['walk0', 'walk1']), run: A(['run0', 'run1', 'run2']), crouch: A('crouch'), block: A('block'), blockstun: A('shield'),
        jump: A(['knee', 'knee']),
        LP: A(['idle', 'punch'], { hit: 1 }), HP: A(['punch', 'punchice'], { hit: 1 }), LK: A(['idle', 'knee'], { hit: 1 }), HK: A(['knee', 'highkick'], { hit: 1 }),
        cLP: A('crouch'), cLK: A(['crouch', 'slide'], { hit: 1 }), cHP: A(['crouch', 'spinkick'], { hit: 1 }), cHK: A(['crouch', 'slide'], { hit: 1 }),
        jLP: A('punch'), jHP: A('punchice'), jLK: A(['knee', 'jumpkick'], { hit: 1 }), jHK: A(['knee', 'jumpkick'], { hit: 1 }),
        grab: A(['idle', 'grab'], { hit: 1 }), hit: A('hit'), knockdown: A('down', { lying: true }), getup: A(['down', 'kneel']),
        victory: A('victory'), defeat: A('kneel'), intro: A('front'),
        sp_neutral: A(['idle', 'cast'], { hit: 1 }), sp_forward: A('tornado'), sp_down: A(['punch', 'punchice'], { hit: 1 }),
      },
    },
    {
      id: 'ragnar', name: 'RAGNAR', title: 'O Punho de Fogo',
      img: 'assets/characters/ragnar/art.png',
      bio: 'Campeão invicto dos ringues subterrâneos de uma cidade vulcânica. Suas tatuagens queimam quando ele se enfurece, ' +
        'e cada soco carregado explode como lava. Lento para começar, devastador quando acerta.',
      stats: { speed: 2, strength: 5, defense: 4, reach: 3 },
      rig: { height: 345, bodyH: 315, bodyW: 116, nat: 1 },
      colors: { energy: '#ff6a1f', accent: '#ffb347', ui: '#e8322a' },
      voicePitch: 0.82, victoryStyle: 'flex', introStyle: 'drop', stage: 4,
      cine: { fx: 'fire', enter: 'walk', line: 'Vou acabar com essa luta!',
        enterF: { f: ['f4', 'f5', 'f6', 'f7', 'f8'], fps: 8, land: ['f1'] }, present: ['f1'],
        act: { f: ['f10', 'f10', 'f19', 'f19'], fps: 3.2 }, sig: { f: ['f29'], fps: 1 } },
      quote: 'Sentiu o calor? Isso foi só o aquecimento.',
      specials: {
        neutral: { name: 'Bola de Fogo', desc: 'Lança uma bola de fogo em linha reta.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 14, active: 2, recovery: 24, dmg: 76, proj: { style: 'sprite', sprite: 'fireball', speed: 8.5, r: 30, color: '#ff7a1f', y: 0.6 }, sfx: 'fire' },
        forward: { name: 'Punho Infernal', desc: 'Carrega o punho e avança com um soco que explode em chamas.', cost: 35, type: 'dash', anim: 'dash',
          startup: 18, active: 12, recovery: 24, dmg: 135, speed: 16, hits: 1, launch: { vx: 11, vy: -10 }, hitSprite: 'eruption', color: '#ff7a1f', sfx: 'fire' },
        down: { name: 'Chute Flamejante', desc: 'Chute ascendente em arco de fogo (antiaéreo).', cost: 30, type: 'rising', anim: 'rising',
          startup: 5, active: 12, recovery: 18, dmg: 98, hits: 1, rise: 15, color: '#ff7a1f', sfx: 'fire' },
      },
      finisher: { name: 'Inferno Final', type: 'psychoBlast', desc: 'Prende o rival numa esfera de fogo que explode.' },
      taunts: ['Queima, não é?', 'Meus punhos não esfriam.', 'Levanta. Eu ainda não terminei.'],
      anims: {
        idle: A(['f1', 'f2', 'f3', 'f2'], { fps: 4 }), walk: A(['f4', 'f5', 'f6', 'f7', 'f8']), run: A(['f6', 'f7']), crouch: A('f11'), block: A('f10'),
        jump: A(['f17', 'f17']),
        LP: A(['f17', 'f9'], { hit: 1 }), HP: A(['f10', 'f19'], { hit: 1 }), LK: A(['f17', 'f14'], { hit: 1 }), HK: A(['f17', 'f12'], { hit: 1 }),
        cLP: A(['f11', 'f18'], { hit: 1 }), cLK: A(['f11', 'f18'], { hit: 1 }), cHP: A(['f11', 'f19'], { hit: 1 }), cHK: A(['f11', 'f13'], { hit: 1 }),
        jLP: A('f19'), jHP: A('f19'), jLK: A('f14'), jHK: A('f12'),
        grab: A(['f17', 'f19'], { hit: 1 }), hit: A('f10'), knockdown: A('f20', { lying: true }), getup: A(['f20', 'f11']),
        victory: A('f29'), defeat: A('f11'),
        sp_neutral: A(['f10', 'f19'], { hit: 1 }), sp_forward: A(['f10', 'f19'], { hit: 1 }), sp_down: A('f15'),
      },
    },
    {
      id: 'vex', name: 'VEX', title: 'A Tempestade',
      img: 'assets/characters/vex/art.png',
      bio: 'Ninja que sobreviveu a um raio durante uma tempestade e passou a carregar a eletricidade no próprio corpo. ' +
        'Acrobática e imprevisível, conecta chutes rápidos com descargas elétricas.',
      stats: { speed: 5, strength: 3, defense: 3, reach: 4 },
      rig: { height: 325, bodyH: 298, bodyW: 92, nat: 1 },
      colors: { energy: '#b45cff', accent: '#e0b3ff', ui: '#7a2cff' },
      voicePitch: 1.35, victoryStyle: 'float', introStyle: 'teleport', stage: 1,
      cine: { fx: 'storm', enter: 'strike', line: 'Você nem vai me enxergar.',
        enterF: { f: ['f50', 'f41'], fps: 2.5, land: ['f30'] }, present: ['f30'],
        act: { f: ['f43', 'f52', 'f52'], fps: 3 }, sig: { f: ['f45', 'f31'], fps: 2.4 } },
      quote: 'O trovão chega depois. Eu chego antes.',
      specials: {
        neutral: { name: 'Orbe Elétrico', desc: 'Dispara uma esfera de eletricidade.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 12, active: 2, recovery: 22, dmg: 60, proj: { style: 'orb', speed: 10, r: 24, color: '#b45cff', y: 0.5 }, sfx: 'zap' },
        forward: { name: 'Ruptura Elétrica', desc: 'Desliza pelo chão numa sequência de golpes eletrificados.', cost: 30, type: 'dash', anim: 'dash',
          startup: 8, active: 22, recovery: 20, dmg: 32, speed: 10, hits: 4, hitEvery: 5, launch: { vx: 7, vy: -9 }, color: '#b45cff', sfx: 'zap' },
        down: { name: 'Raio da Tempestade', desc: 'Invoca um raio sobre o rival.', cost: 30, type: 'lightning', anim: 'summon',
          startup: 14, active: 2, recovery: 24, dmg: 90, delay: 26, sprite: 'bolt', color: '#c48bff', sfx: 'zap' },
      },
      finisher: { name: 'Sobrecarga', type: 'erase', desc: 'Uma descarga tão forte que o rival se desfaz em faíscas.' },
      taunts: ['Sentiu o choque?', 'Rápida demais pra você.', 'Tempestade não pede licença.'],
      anims: {
        idle: A(['f30', 'f31'], { fps: 2 }), walk: A(['f32a', 'f32b']), run: A(['f32a', 'f32b']), crouch: A('f38'), block: A('f31'),
        jump: A(['f37', 'f47']),
        LP: A(['f31', 'f52'], { hit: 1 }), HP: A(['f32b', 'f31', 'f52'], { hit: 2 }), LK: A(['f31', 'f45'], { hit: 1 }), HK: A(['f33', 'f36'], { hit: 1 }),
        cLP: A(['f38', 'f39'], { hit: 1 }), cLK: A(['f38', 'f39'], { hit: 1 }), cHP: A(['f38', 'f49'], { hit: 1 }), cHK: A(['f38', 'f40'], { hit: 1 }),
        jLP: A('f35'), jHP: A('f36'), jLK: A(['f37', 'f47'], { hit: 1 }), jHK: A(['f37', 'f36'], { hit: 1 }),
        grab: A(['f31', 'f52'], { hit: 1 }), hit: A('f31'), knockdown: A('f40', { lying: true }), getup: A(['f40', 'f38']),
        victory: A('f52'), defeat: A('f38'), intro: A('f41'),
        sp_neutral: A(['f38', 'f43'], { hit: 1 }), sp_forward: A(['f44', 'f52'], { rapid: true }), sp_down: A('f41'),
      },
    },
    {
      id: 'akuma', name: 'AKUMA', title: 'O Samurai Perdido',
      img: 'assets/characters/akuma/art.png',
      bio: 'Samurai que perdeu o mestre, o clã e o próprio nome. Vaga entre os mundos com uma lâmina tomada por energia esmeralda, ' +
        'buscando um adversário digno de devolver-lhe a honra. Seus cortes têm o maior alcance do torneio.',
      stats: { speed: 3, strength: 4, defense: 3, reach: 5 },
      rig: { height: 340, bodyH: 310, bodyW: 104, nat: 1 },
      colors: { energy: '#3cff9a', accent: '#9dffc9', ui: '#1f9a57' },
      voicePitch: 0.95, victoryStyle: 'salute', introStyle: 'rise', stage: 1,
      cine: { fx: 'jade', enter: 'walk', line: 'Minha lâmina decidirá seu destino.',
        enterF: { f: ['a2', 'a1'], fps: 2.6, land: ['a1'] }, present: ['a1'],
        act: { f: ['a3', 'a5', 'a5', 'a7', 'a6'], fps: 4 }, sig: { f: ['a13'], fps: 1 } },
      quote: 'A lâmina decide. Eu apenas a sigo.',
      specials: {
        neutral: { name: 'Onda Esmeralda', desc: 'Um corte à distância que lança uma onda de energia verde.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 13, active: 2, recovery: 22, dmg: 70, proj: { style: 'sprite', sprite: 'wave', speed: 10, r: 28, color: '#3cff9a', y: 0.45 }, sfx: 'whooshHeavy' },
        forward: { name: 'Dragão Esmeralda', desc: 'Avança com um corte que liberta um dragão de energia verde.', cost: 35, type: 'dash', anim: 'dash',
          startup: 12, active: 16, recovery: 22, dmg: 64, speed: 13, hits: 2, hitEvery: 8, launch: { vx: 10, vy: -10 }, fxSprite: 'dragon', color: '#3cff9a', sfx: 'whooshHeavy' },
        down: { name: 'Corte Ascendente', desc: 'Salta cortando para cima (antiaéreo).', cost: 30, type: 'rising', anim: 'rising',
          startup: 4, active: 12, recovery: 18, dmg: 96, hits: 1, rise: 16, color: '#3cff9a', sfx: 'whooshHeavy' },
      },
      finisher: { name: 'Mil Cortes do Dragão', type: 'greenRocket', desc: 'Atravessa o rival várias vezes num piscar de olhos e embainha a espada.' },
      taunts: ['Desembainhe sua coragem.', 'Um corte basta.', 'Sem honra, sem vitória.'],
      anims: {
        idle: A(['a1', 'a2'], { fps: 1.5 }), walk: A(['a2', 'a1']), run: A(['a10']), crouch: A('a8'), block: A('a3'), jump: A(['a9', 'a9']),
        LP: A(['a1', 'a3'], { hit: 1 }), HP: A(['a3', 'a4'], { hit: 1 }), LK: A(['a2', 'a6'], { hit: 1 }), HK: A(['a5', 'a7'], { hit: 1 }),
        cLP: A('a8'), cLK: A(['a8', 'a6'], { hit: 1 }), cHP: A(['a8', 'a5'], { hit: 1 }), cHK: A(['a8', 'a10'], { hit: 1 }),
        jLP: A('a9'), jHP: A('a9'), jLK: A(['a9', 'a11'], { hit: 1 }), jHK: A(['a9', 'a11'], { hit: 1 }),
        grab: A(['a2', 'a3'], { hit: 1 }), hit: A('a2'), getup: A('a8'), victory: A('a13'), defeat: A('a8'), intro: A('a13'),
        sp_neutral: A(['a3', 'a4'], { hit: 1 }), sp_forward: A(['a10', 'a11', 'a12'], { hit: 2 }), sp_down: A('a5'),
      },
    },
    {
      id: 'golem', name: 'GOLEM', title: 'O Destruidor',
      img: 'assets/characters/golem/art.png',
      bio: 'Uma montanha viva despertada por magma antigo. Lento e quase indestrutível, cada passo faz o chão tremer ' +
        'e cada golpe pesado abre fendas de lava na arena.',
      stats: { speed: 1, strength: 5, defense: 5, reach: 3 },
      rig: { height: 375, bodyH: 330, bodyW: 140, nat: 1 },
      colors: { energy: '#ff8a2a', accent: '#ffc070', ui: '#8a5a3a' },
      voicePitch: 0.6, victoryStyle: 'flex', introStyle: 'rise', stage: 3,
      cine: { fx: 'quake', enter: 'stomp', line: 'Você será esmagado!',
        enterF: { f: ['g6', 'g10'], fps: 2, land: ['g1'] }, present: ['g1'],
        act: { f: ['g4', 'g4', 'g13', 'g13'], fps: 2.4 }, sig: { f: ['g14'], fps: 1 } },
      quote: 'Montanhas não caem.',
      specials: {
        neutral: { name: 'Arremesso de Rocha', desc: 'Arranca uma rocha incandescente e a arremessa.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 18, active: 2, recovery: 24, dmg: 84, proj: { style: 'sprite', sprite: 'rock', speed: 8, r: 30, color: '#ff8a2a', y: 0.55 }, sfx: 'heavy' },
        forward: { name: 'Investida Rochosa', desc: 'Avança como uma avalanche e atropela o rival.', cost: 30, type: 'dash', anim: 'dash',
          startup: 14, active: 18, recovery: 24, dmg: 118, speed: 12, hits: 1, launch: { vx: 12, vy: -9 }, color: '#ff8a2a', sfx: 'stomp' },
        down: { name: 'Terremoto', desc: 'Salta e esmaga o chão: a onda sísmica derruba o rival (defenda agachado).', cost: 35, type: 'stomp', anim: 'stomp',
          startup: 8, active: 40, recovery: 26, dmg: 112, shock: true, shockSprite: 'spikes', color: '#ff8a2a', sfx: 'stomp' },
      },
      finisher: { name: 'Sepultura de Pedra', type: 'quakeCrush', desc: 'Esmaga o chão e cristais de rocha engolem o rival.' },
      taunts: ['Pequeno.', 'A montanha não se move por você.', 'Pó. Você vai virar pó.'],
      anims: {
        idle: A(['g1', 'g2', 'g3', 'g2'], { fps: 3 }), walk: A(['g6', 'g10']), run: A(['g6', 'g10']), crouch: A('g8'), block: A('g9'), jump: A(['g4', 'g4']),
        LP: A(['g4', 'g5'], { hit: 1 }), HP: A(['g4', 'g7'], { hit: 1 }), LK: A(['g9', 'g10'], { hit: 1 }), HK: A(['g4', 'g12'], { hit: 1 }),
        cLP: A('g8'), cLK: A(['g8', 'g11'], { hit: 1 }), cHP: A(['g8', 'g12'], { hit: 1 }), cHK: A(['g8', 'g11'], { hit: 1 }),
        jLP: A('g5'), jHP: A('g5'), jLK: A('g7'), jHK: A('g7'),
        grab: A(['g4', 'g5'], { hit: 1 }), hit: A('g9'), getup: A('g8'), victory: A('g14'), defeat: A('g8'), intro: A('g14'),
        sp_neutral: A(['g4', 'g7'], { hit: 1 }), sp_forward: A(['g6', 'g11'], { hit: 1 }), sp_down: A(['g4', 'g13']),
      },
    },
    {
      id: 'rosa', name: 'ROSA', title: 'O Comandante',
      img: 'assets/characters/rosa/art.png',
      bio: 'Comandante de uma tropa de elite que treina nos telhados da cidade. Boné rosa com o "M" da tropa, luvas brancas e ' +
        'tênis de corrida: luta com chutes altos, giros e socos carregados que explodem como estrelas.',
      stats: { speed: 4, strength: 4, defense: 3, reach: 4 },
      rig: { height: 335, bodyH: 305, bodyW: 104, nat: 1 },
      colors: { energy: '#ff4fc8', accent: '#ffd34d', ui: '#d6248f' },
      voicePitch: 0.92, victoryStyle: 'flex', introStyle: 'dash', stage: 2,
      cine: { fx: 'star', enter: 'dash', line: 'Atenção, recruta: a aula de combate vai começar!',
        enterF: { f: ['r11', 'r07', 'r08', 'r06'], fps: 12, land: ['r13', 'r01'] }, present: ['r01'],
        act: { f: ['r09', 'r14', 'r15', 'r15'], fps: 3.4 }, sig: { f: ['s04', 'r03', 's16'], fps: 1.8 } },
      quote: 'Missão cumprida. Próximo!',
      specials: {
        neutral: { name: 'Soco Estelar', desc: 'Um soco carregado que dispara uma explosão de energia em linha reta.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 13, active: 2, recovery: 22, dmg: 66, proj: { style: 'sprite', sprite: 'burst2', speed: 9.5, r: 28, color: '#ffd34d', y: 0.6 }, sfx: 'energy' },
        forward: { name: 'Furacão do Comandante', desc: 'Avança girando numa sequência de chutes.', cost: 30, type: 'dash', anim: 'dash',
          startup: 8, active: 26, recovery: 18, dmg: 34, speed: 9, hits: 3, hitEvery: 8, launch: { vx: 9, vy: -9 }, color: '#ff4fc8', sfx: 'spin' },
        down: { name: 'Punho do Comandante', desc: 'Carrega o punho e avança com um soco que explode em estrelas.', cost: 35, type: 'dash', anim: 'dash',
          startup: 16, active: 10, recovery: 22, dmg: 120, speed: 12, hits: 1, launch: { vx: 10, vy: -9 }, hitSprite: 'burst', color: '#ffd34d', sfx: 'heavy' },
      },
      finisher: { name: 'Explosão do Comandante', type: 'starUppercut', desc: 'Um uppercut carregado que lança o rival até sumir entre estrelas.' },
      taunts: ['Postura, recruta!', 'Isso foi um aquecimento.', 'Tropa, anotem esse golpe.'],
      anims: {
        // folha 1 (r01–r16) = golpes; folha 2 (s01–s16) = guarda, defesa, dano, queda, esquiva e vitória
        idle: A(['r01', 's08'], { fps: 2 }), walk: A(['r01', 's12', 's08', 's04'], { fps: 6 }), run: A(['r10', 'r11']),
        crouch: A('s05'), block: A('s07'), blockstun: A('s07'), jump: A(['r04', 'r06']), dodge: A('s10'),
        LP: A(['r01', 'r05'], { hit: 1 }), HP: A(['r09', 'r10'], { hit: 1 }), LK: A(['r04', 'r02'], { hit: 1 }), HK: A(['s03', 's02'], { hit: 1 }),
        cLP: A(['s05', 'r05'], { hit: 1 }), cLK: A(['s05', 'r02'], { hit: 1 }), cHP: A(['s05', 'r10'], { hit: 1 }), cHK: A(['r08', 'r07', 'r03'], { hit: 2 }),
        jLP: A('r05'), jHP: A('r10'), jLK: A(['r04', 's01'], { hit: 1 }), jHK: A(['r04', 'r06'], { hit: 1 }),
        grab: A(['r01', 'r05'], { hit: 1 }), hit: A('s14'), airHit: A('s11'), getup: A(['s15', 's13']),
        victory: A(['r16', 's16'], { fps: 1.5 }), defeat: A('s15'), intro: A('r16'),
        sp_neutral: A(['r14', 'r15'], { hit: 1 }), sp_forward: A(['r11', 'r07', 'r08', 'r06'], { rapid: true }), sp_down: A(['r14', 'r15'], { hit: 1 }),
      },
    },
    {
      id: 'caua', name: 'CAUÃ', title: 'O Mestre da Ginga',
      img: 'assets/characters/caua/art.png',
      bio: 'Capoeirista criado nas rodas de rua, de abadá branco e corda verde e amarela. Nunca para de gingar: ' +
        'esquiva rente ao chão, gira em aús e responde com armadas, bênçãos e rasteiras que derrubam qualquer um.',
      stats: { speed: 5, strength: 3, defense: 3, reach: 4 },
      rig: { height: 340, bodyH: 310, bodyW: 100, nat: 1 },
      colors: { energy: '#3ddc6a', accent: '#ffd23a', ui: '#1f9e4a' },
      voicePitch: 1.05, victoryStyle: 'salute', introStyle: 'dash', stage: 3,
      // entra dando aús (estrelas), mostra a ginga e a armada, termina na parada de mão
      cine: { fx: 'ginga', enter: 'walk', line: 'Na roda da capoeira, quem não ginga... cai!',
        enterF: { f: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'], fps: 6.5, land: ['b0'] }, present: ['b0'], hands: ['g0', 'g2'],
        act: { f: ['g0', 'g1', 'g2', 'g1', 'm1', 'm2', 'm3', 'm4'], fps: 5 }, sig: { f: ['a3', 'a4'], fps: 1.2 } },
      quote: 'Capoeira não se aprende: se joga.',
      specials: {
        neutral: { name: 'Armada', desc: 'Gira o corpo de costas e solta um chute circular com o calcanhar.', cost: 25, type: 'dash', anim: 'dash',
          startup: 10, active: 12, recovery: 18, dmg: 78, speed: 3, hits: 1, launch: { vx: 8, vy: -8 }, color: '#3ddc6a', sfx: 'whooshHeavy' },
        forward: { name: 'Aú Martelo', desc: 'Avança girando em estrelas (aús), passa por cima de projéteis e acerta com os pés por cima.', cost: 30, type: 'dash', anim: 'dash',
          startup: 8, active: 24, recovery: 18, dmg: 36, speed: 9, hits: 2, hitEvery: 12, projInvuln: true, launch: { vx: 9, vy: -9 }, color: '#ffd23a', sfx: 'spin' },
        down: { name: 'Rasteira', desc: 'Desce rente ao chão e varre as pernas do rival (defenda agachado).', cost: 30, type: 'dash', anim: 'dash',
          startup: 9, active: 10, recovery: 22, dmg: 92, speed: 9, hits: 1, level: 'low', knockdown: true, color: '#3ddc6a', sfx: 'whooshHeavy' },
      },
      // a ginga leva o corpo para a frente junto com o golpe: mais deslocamento nos golpes de pé (o desenho do punho fica perto do corpo)
      normals: { LP: { lunge: 30 }, HP: { lunge: 30, label: 'Galopante' }, HK: { lunge: 40 }, LK: { lunge: 22 }, cLP: { lunge: 18 }, cHP: { lunge: 26 } },
      finisher: { name: 'Martelo do Berimbau', type: 'starUppercut', desc: 'Uma sequência de giros que termina num martelo que lança o rival ao céu.' },
      taunts: ['Ginga, camará!', 'Iê! Volta do mundo!', 'Na roda, quem manda é o berimbau.'],
      anims: {
        // folhas: b = bênção, a = aú, r = rasteira / meia-lua, g = ginga, k = cocorinha, m = armada, x = grade de movimentos
        idle: A(['b0', 'b5'], { fps: 2 }), walk: A(['x0', 'x1', 'x2', 'x3'], { fps: 6 }), run: A(['x9', 'x2']),
        crouch: A('r1'), block: A('g5'), blockstun: A('g5'), jump: A(['x9', 'x16']), dodge: A('x6'),
        LP: A(['g1', 'g2'], { hit: 1 }), HP: A(['g0', 'x13', 'g2'], { hit: 1 }),   // galopante: golpe girando com a mão aberta (pose x13, de maior alcance)
        LK: A(['b1', 'b2', 'b3', 'b4'], { hit: 2 }), HK: A(['m1', 'm2', 'm3', 'm4', 'm5'], { hit: 3 }),
        cLP: A(['r1', 'r2'], { hit: 1 }), cLK: A(['r1', 'r3'], { hit: 1 }), cHP: A(['r2', 'r4'], { hit: 1 }), cHK: A(['r2', 'r3', 'r1'], { hit: 1 }),
        jLP: A('x10'), jHP: A('x11'), jLK: A('x10'), jHK: A(['x14', 'x15'], { hit: 1 }),
        grab: A(['g2', 'g1'], { hit: 1 }), hit: A('x16'), airHit: A('x19'), getup: A(['x17', 'x20']),
        victory: A(['a3', 'a4'], { fps: 1.5 }), defeat: A('k1'), intro: A('g4'),
        sp_neutral: A(['m1', 'm2', 'm3', 'm4'], { hit: 2 }), sp_forward: A(['a1', 'a2', 'a3', 'a4', 'x14'], { rapid: true }), sp_down: A(['r1', 'r2', 'r3', 'r4'], { hit: 2 }),
      },
    },
  ];  SC.fighterById = (id) => SC.FIGHTERS.find((f) => f.id === id);
  SC.rigs = {};
  SC.buildRigs = () => {
    for (const d of SC.FIGHTERS) {
      const img = SC.Loader.images['sheet:' + d.id];
      SC.rigs[d.id] = new SC.Rig(d, img || null);   // atlas carregado sob demanda (js/assets.js)
    }
  };

  const GRAV = 0.82;
  const SOFT = new Set(['idle', 'walk', 'run', 'crouch', 'block', 'crouchBlock', 'land', 'getup', 'victory', 'defeat_kneel', 'intro_idle', 'jump']);
  const XF = 6;
  const AIR_STATES = ['jump', 'airHit', 'airDash'];

  class Fighter {
    constructor(def, side, opts = {}) {
      this.def = def; this.side = side;
      this.rig = SC.rigs[def.id];
      this.boss = !!opts.boss;
      this.layer = this.boss || opts.shadow ? 'shadow' : 'img';   // shadow: cópia de sombra (campanha)
      const st = def.stats;
      this.power = (0.87 + st.strength * 0.05) * (opts.dmgMul || 1);
      this.defense = (0.88 + st.defense * 0.04);
      this.walkSpeed = 3.3 + st.speed * 0.45;     // px por quadro (60 Hz)
      this.maxHp = Math.round(1000 * (opts.hpMul || 1));
      this.moves = SC.Combat.buildMoves(def);
      this.input = SC.Input.blank();
      this.roundWins = 0;
      this.reset(side === 0 ? SC.STAGE_W / 2 - 260 : SC.STAGE_W / 2 + 260);
      this.measureReach();
    }
    // alcance real de cada golpe: posição da ponta do membro (punho/pé) no quadro de impacto
    measureReach() {
      if (!this.rig) return;
      const fake = { def: this.def, rig: this.rig, animT: 0, walkPhase: 0, walkDir: 0, y: SC.GROUND, vy: 0, flip: 0, airT: 5, airTotal: 43,
        H: this.H, hitstun: 0, hitstunMax: 1, crouching: false, x: 0 };
      for (const mv of Object.values(this.moves)) {
        if (mv.special || mv.grab) continue;
        fake.state = 'attack'; fake.move = mv; fake.stateTime = mv.startup + 1; fake.y = mv.air ? SC.GROUND - 120 : SC.GROUND;
        const tp = this.rig.tip(0, fake.y, 1, SC.Anim.targetPose(fake));
        mv.tipX = tp[0]; mv.tipY = (fake.y - tp[1]) / this.H;
      }
    }
    reset(x) {
      this.x = x; this.y = SC.GROUND; this.vx = 0; this.vy = 0; this.pushV = 0; this.buf = null;
      this.facing = this.side === 0 ? 1 : -1;
      this.hp = this.maxHp; this.hpTrail = this.maxHp;
      this.energy = this.energy == null ? 0 : this.energy;
      this.setState('idle');
      this.pose = SC.Anim.base(); this.animT = SC.randi(0, 100);
      this.hitstun = this.hitstunMax = 0; this.comboHits = 0; this.comboDmg = 0; this.juggle = 0;
      this.invuln = 0; this.crouching = false; this.stun = 0; this.dizzyUsed = false; this.frozen = 0;
      this.walkPhase = 0; this.walkDir = 0; this.history = []; this.trail = 0; this.forcedPose = null;
      this.flash = 0; this.flashLayer = 'white'; this.lastTap = { left: -99, right: -99 }; this.frame = 0;
      this.grabPressedAt = -99; this.chainCount = 0; this.hidden = false; this.koed = false; this.offstage = false; this.beat = null; this.cinePose = null;
      this.chaseT = 0; this.floatT = 0; this.slideV = 0; this.superJ = false; this.bounced = this.wallBounced = this.spiked = false;
    }
    get grounded() { return this.y >= SC.GROUND - 0.5; }
    get H() { return this.def.rig.bodyH; }
    get bw() { return this.def.rig.bodyW; }   // largura do corpo (caixas de colisão e empurrão)
    setState(s) { this.state = s; this.stateTime = 0; if (s !== 'attack' && s !== 'special') { this.move = null; this.chainCount = 0; } if (s !== 'super') this.flameAura = 0; }

    // ---- caixas ----
    hurtbox() {
      if (this.hidden) return null;
      const s = this.state;
      if (s === 'knockdown' || s === 'defeat_ko') return null;
      let h = this.H, w = this.bw;
      if (this.crouching || s === 'crouch' || s === 'crouchBlock' || s === 'getup') h *= 0.62;
      if (s === 'airHit') { h *= 0.55; w *= 1.4; }
      if (s === 'special' && this.move && this.move.anim === 'spinball') h *= 0.5;
      if (s === 'jump' && this.flip) h *= 0.7;
      return { x: this.x - w / 2, y: this.y - h, w, h };
    }
    pushbox() {
      const h = this.crouching ? this.H * 0.6 : this.H * 0.9;
      return { x: this.x - this.bw * 0.62, y: this.y - h, w: this.bw * 1.24, h };
    }

    face(opp) {
      if (Math.abs(opp.x - this.x) > 6) this.facing = opp.x > this.x ? 1 : -1;
    }
    // entrada com buffer: um toque vale por alguns quadros (o golpe sai assim que o lutador puder agir)
    // frozen: congelamento do impacto (hitstop) — o tempo do buffer não corre, então o toque não se perde
    recordInput(frozen) {
      if (!frozen) this.inFrame = (this.inFrame || 0) + 1;
      const I = this.input;
      for (const b of ['super', 'hp', 'hk', 'lp', 'lk', 'special', 'grab']) if (I.pressed[b]) { this.buf = { b, at: this.inFrame, down: !!I.held.down, up: !!I.held.up }; break; }      if (I.held.up) this.upAt = this.inFrame;
      if (this.facing > 0 ? I.pressed.right : I.pressed.left) this.fwdTap = { at: this.inFrame, block: !!I.held.block };
    }
    // DEFESA + toque para a frente (guardado no buffer, como os botões)
    vanishInput() { const t = this.fwdTap; return !!t && this.inFrame - t.at <= 8 && (t.block || this.input.held.block); }
    upBuf() { return this.inFrame - (this.upAt == null ? -99 : this.upAt) <= 10; }
    // baixo segurado agora ou no momento em que o botão do golpe foi apertado
    downNow() { return this.input.held.down || !!(this.buf && this.buf.down && this.inFrame - this.buf.at <= 8); }
    bp(b) { return this.input.pressed[b] || (this.buf && this.buf.b === b && this.inFrame - this.buf.at <= 8); }
    fwdHeld() { return this.facing > 0 ? this.input.held.right : this.input.held.left; }
    backHeld() { return this.facing > 0 ? this.input.held.left : this.input.held.right; }

    // ---- ciclo principal (chamado pela partida) ----
    update(m) {
      const opp = m.other(this);
      const I = this.input;
      this.frame++; this.animT++; this.stateTime++;
      if (this.invuln > 0) this.invuln--;
      if (this.chaseT > 0) this.chaseT--;
      if (this.auraT > 0 && m.phase !== 'presentation') this.auraT--;
      if (this.flash > 0) this.flash -= 0.12;
      if (this.frozen > 0) { this.frozen--; }
      if (this.stun > 0 && this.state !== 'dizzy') this.stun = Math.max(0, this.stun - 0.25);
      if (I.pressed.grab) this.grabPressedAt = this.frame;
      if (I.pressed.left) this.lastTapPrev = this.lastTap.left, this.dblLeft = this.frame - this.lastTap.left < 14, this.lastTap.left = this.frame;
      else this.dblLeft = false;
      if (I.pressed.right) this.dblRight = this.frame - this.lastTap.right < 14, this.lastTap.right = this.frame;
      else this.dblRight = false;
      const slow = this.frozen > 0 ? 0.55 : 1;

      switch (this.state) {
        case 'idle': case 'walk': case 'run': case 'crouch': case 'block': case 'crouchBlock':
          this.face(opp); this.neutral(m, opp, slow); break;
        case 'jumpSquat':
          if (this.stateTime >= 4) this.startJump(); break;
        case 'jump':
          if (!this.airDashed && this.airT > 4 && (this.dblRight || this.dblLeft)) {
            const d = this.dblRight ? 1 : -1;
            this.airDashed = true; this.setState('airDash'); this.vx = d * (11 + this.def.stats.speed * 0.6); this.vy = 0; this.flip = 0;
            m.fx.shockwave(this.x - d * 30, this.y - this.H * 0.5, this.def.colors.energy, 0.35); SC.Audio.sfx('whooshHeavy', { pitch: 1.2 });
            break;
          }
          this.airT++; this.air(m);
          if (this.state === 'jump' && this.canAirAttack()) this.tryAttack(m, true);
          break;
        case 'vanish': SC.Combat.updateVanish(this, m); break;
        case 'super': SC.Combat.updateSuper(this, m); break;
        case 'airDash':
          this.x += this.vx; this.vy = 0; this.trail = 3;
          if (this.stateTime % 2 === 0) m.fx.trail(this.x - this.facing * 30, this.y - this.H * 0.5, this.def.colors.energy, 12);
          if (this.stateTime >= 14) { this.vx *= 0.35; this.state = 'jump'; this.stateTime = 0; }
          break;
        case 'charge': {
          // carregando energia: segura DEFESA + ESPECIAL; solta qualquer um para parar
          const H = this.input.held;
          if (!(H.block && H.special)) { this.setState('idle'); break; }
          this.energy = Math.min(100, this.energy + (m.infiniteEnergy ? 0 : 0.62));
          this.auraT = Math.max(this.auraT || 0, 14);
          SC.Combat.chargeFx(this, m);
          break;
        }
        case 'land':
          this.face(opp); this.vx *= 0.7; this.x += this.vx;
          if (this.stateTime >= 5) this.setState('idle'); break;
        case 'attack': SC.Combat.updateAttack(this, m); break;
        case 'special': SC.Combat.updateSpecial(this, m); break;
        case 'hit': case 'blockstun':
          this.vx *= 0.8;
          if (--this.hitstun <= 0) { this.setState(this.crouching && this.input.held.down ? 'crouch' : 'idle'); this.endCombo(); }
          break;
        case 'airHit': {
          // flutua logo depois de um golpe no ar (malabarismo), depois cai com a gravidade normal
          this.airT++; this.vy += this.floatT > 0 ? GRAV * 0.45 : GRAV; if (this.floatT > 0) this.floatT--;
          this.x += this.vx; this.y += this.vy;
          // bate na parede com força: quica de volta (uma vez por combo)
          const L = m.bounds.l, Rb = m.bounds.r;
          if (!this.wallBounced && Math.abs(this.vx) > 5.5 && ((this.vx < 0 && this.x <= L + 4) || (this.vx > 0 && this.x >= Rb - 4))) {
            this.wallBounced = true; const wx = this.vx < 0 ? L : Rb;
            this.vx = -this.vx * 0.45; this.vy = Math.min(this.vy, -7); this.x = SC.clamp(this.x, L + 5, Rb - 5);
            m.fx.shockwave(wx, this.y - this.H * 0.5, '#ffffff', 0.8); m.fx.addShake(10); m.hitstop = Math.max(m.hitstop, 6);
            m.fx.dust(wx, this.y - this.H * 0.4, 6); SC.Audio.sfx('heavy', { pitch: 0.7 });
          }
          if (this.y >= SC.GROUND && this.vy > 0) {
            this.y = SC.GROUND;
            if (this.spiked && !this.bounced && !this.koed) {
              // cravado no chão: quica alto e pode continuar apanhando
              this.spiked = false; this.bounced = true; this.y = SC.GROUND - 1;
              this.vy = -13; this.vx = Math.sign(this.vx || -this.facing) * 0.6; this.airT = 0;
              m.fx.shockwave(this.x, SC.GROUND, '#ffffff', 1.1); m.fx.dust(this.x, SC.GROUND, 16); m.fx.addShake(12);
              m.hitstop = Math.max(m.hitstop, 5); SC.Audio.sfx('stomp', { vol: 0.8 });
              break;
            }
            // cai arrastando pelo chão quando vem com velocidade
            this.slideV = Math.abs(this.vx) > 2.5 ? this.vx * 0.85 : 0;
            this.vy = 0; this.vx = 0; this.spiked = false;
            m.fx.dust(this.x, SC.GROUND, 10); m.fx.addShake(5); SC.Audio.sfx('land');
            this.setState('knockdown'); this.knockT = this.koed ? 99999 : 36;
          }
          break;
        }
        case 'knockdown':
          this.endCombo();
          if (this.slideV) {
            this.x = SC.clamp(this.x + this.slideV, m.bounds.l, m.bounds.r); this.slideV *= 0.88;
            if (this.stateTime % 3 === 0) m.fx.dust(this.x - Math.sign(this.slideV) * 30, SC.GROUND, 2, -Math.sign(this.slideV));
            if (Math.abs(this.slideV) < 0.4) this.slideV = 0;
          }
          if (this.stateTime >= this.knockT && !this.koed) { this.setState('getup'); this.invuln = 30; }
          break;
        case 'getup': if (this.stateTime >= 26) { this.face(opp); this.setState('idle'); this.invuln = 6; } break;
        case 'dodge':
          this.x += this.dodgeDir * 7.5;
          if (this.stateTime >= this.dodgeTotal) this.setState('idle');
          break;
        case 'backdash':
          this.x += -this.facing * (9 - this.stateTime * 0.45);
          if (this.stateTime >= 16) this.setState('idle');
          break;
        case 'dizzy':
          if (this.stateTime % 22 === 0) SC.Audio.sfx('dizzy');
          if (this.stateTime >= this.dizzyT && !this.finishMe) { this.setState('idle'); this.stun = 0; }
          break;
        case 'throw': case 'grabbed': SC.Combat.updateThrow(this, m); break;
        default: break;
      }
      // empurrão residual (pushback de golpes)
      if (this.pushV) {
        this.x += this.pushV; this.pushV *= 0.86; if (Math.abs(this.pushV) < 0.2) this.pushV = 0;
        if (this.grounded && Math.abs(this.pushV) > 4 && this.frame % 3 === 0) m.fx.dust(this.x - Math.sign(this.pushV) * 20, SC.GROUND, 1, -Math.sign(this.pushV));
      }
      // escorregão/desaceleração quando sai da locomoção
      if (this.grounded && !['idle', 'walk', 'run', 'land', 'jumpSquat'].includes(this.state) && this.state !== 'attack' && this.vx) {
        this.vx *= 0.75; if (Math.abs(this.vx) < 0.15) this.vx = 0; else this.x += this.vx;
      }
      this.crouching = ['crouch', 'crouchBlock'].includes(this.state) || (this.state === 'attack' && this.move && this.move.crouch) ||
        (['hit', 'blockstun'].includes(this.state) && this.crouching);

      // rastro (afterimages)
      if (this.trail > 0) {
        this.trail--;
        if (this.frame % 2 === 0) { this.history.unshift({ x: this.x, y: this.y, facing: this.facing, pose: Object.assign({}, this.pose) }); }
      }
      if (this.history.length > 5 || (this.trail <= 0 && this.history.length && this.frame % 2 === 0)) this.history.pop();
      // desfoque de movimento: últimas posições quando o corpo ou o golpe se move rápido
      const mvF = this.move && (this.state === 'attack' || this.state === 'special') && this.stateTime >= this.move.startup - 2 && this.stateTime < this.move.startup + this.move.active + 2;
      const fast = Math.abs(this.x - (this._px == null ? this.x : this._px)) > 5.5 || mvF || this.state === 'airHit' || this.state === 'dodge';
      this._px = this.x;
      if (fast && this.pose.fr) { (this.blurHist = this.blurHist || []).unshift({ x: this.x, y: this.y, facing: this.facing, pose: Object.assign({}, this.pose) }); if (this.blurHist.length > 2) this.blurHist.pop(); }
      else if (this.blurHist && this.blurHist.length) this.blurHist.pop();

      // pose
      const prevFr = this.pose.fr, prevSt = this._drawSt;
      const old = prevFr ? Object.assign({}, this.pose) : null;
      const tgt = SC.Anim.targetPose(this);
      SC.Anim.blend(this.pose, tgt, SC.Anim.rateFor(this.state));
      // transição entre animações: ao trocar de estado (ex.: golpe → guarda, pouso → parado), o quadro anterior
      // some em ~6 quadros por cima do novo, em vez de um corte seco. Golpes, dano e quedas continuam instantâneos.
      if (this.xfade > 0) this.xfade--;
      if (old && prevSt && prevSt !== this.state && this.pose.fr !== prevFr && SOFT.has(this.state)) { this.xfadePose = old; this.xfade = XF; }
      this._drawSt = this.state;
    }

    endCombo() { this.comboHits = 0; this.juggle = 0; this.bounced = false; this.wallBounced = false; this.spiked = false; this.floatT = 0; }

    neutral(m, opp, slow) {
      const I = this.input, H = I.held;
      // ainda dá tempo de perseguir o rival lançado com o super pulo
      if (this.chaseT > 0 && this.upBuf() && SC.Combat.superJump(this, m)) return;
      // agarrão
      if (this.bp('grab') || (I.pressed.lp && H.lk) || (I.pressed.lk && H.lp)) { this.startMove(this.moves.grab); return; }
      // super golpe (energia cheia)
      if (this.bp('super') && SC.Combat.startSuper(this, m)) return;
      // carregar energia (DEFESA + ESPECIAL juntos)
      if (H.block && H.special && this.energy < 100) { this.vx = 0; this.setState('charge'); SC.Audio.sfx('charge', { pitch: 0.7 }); return; }
      // passo instantâneo: DEFESA + toque para a frente some e reaparece nas costas do rival (gasta energia)
      if (this.vanishInput() && SC.Combat.tryVanish(this, m, false)) { this.fwdTap = null; return; }
      // especial
      if (this.bp('special') && !H.block) {
        const key = H.down ? 'down' : this.fwdHeld() ? 'forward' : this.backHeld() ? 'down' : 'neutral';
        if (SC.Combat.trySpecial(this, key, m)) return;
      }
      if (this.tryAttack(m, false)) return;
      // esquiva (defesa + toque de direção) e recuo rápido (dois toques para trás)
      if (H.block && (I.pressed.left || I.pressed.right)) {
        this.dodgeDir = I.pressed.right ? 1 : -1; this.dodgeTotal = 20; this.invuln = 16;
        this.setState('dodge'); SC.Audio.sfx('whoosh'); m.fx.dust(this.x, SC.GROUND, 4); return;
      }
      const backDbl = this.facing > 0 ? this.dblLeft : this.dblRight;
      const fwdDbl = this.facing > 0 ? this.dblRight : this.dblLeft;
      if (backDbl && !H.block) { this.setState('backdash'); this.invuln = 8; SC.Audio.sfx('whoosh'); return; }
      if (H.up) { this.vx *= 0.5; this.jumpDir = this.fwdHeld() ? 1 : this.backHeld() ? -1 : 0; this.setState('jumpSquat'); return; }
      if (H.block) { this.vx = 0; this.setState(H.down ? 'crouchBlock' : 'block'); return; }
      if (H.down) { this.vx *= 0.6; this.x += this.vx; if (this.state !== 'crouch') this.setState('crouch'); return; }
      const fwd = this.fwdHeld(), back = this.backHeld();
      // velocidade com aceleração/desaceleração (sem "teleporte" de posição)
      const running = fwd && (this.state === 'run' || fwdDbl);
      const tv = fwd || back ? (fwd ? 1 : -1) * this.facing * (running ? this.walkSpeed * 2.1 : back ? this.walkSpeed * 0.82 : this.walkSpeed) * slow : 0;
      this.vx = SC.approach(this.vx, tv, tv ? (running ? 0.9 : 1.1) : 1.4);
      this.x += this.vx;
      if (fwd || back) {
        this.walkDir = fwd ? 1 : -1;
        const ph0 = Math.floor(this.walkPhase / Math.PI);
        this.walkPhase += Math.abs(this.vx) * (running ? 0.036 : 0.042) * (fwd ? 1 : -1);
        if (Math.floor(this.walkPhase / Math.PI) !== ph0) {   // passo: som e poeirinha a cada pé no chão
          const heavy = this.def.id === 'golem' || this.def.id === 'ragnar';
          SC.Audio.sfx('step', { vol: running ? 0.6 : 0.35, pitch: heavy ? 0.7 : 1 });
          if (running || heavy) m.fx.dust(this.x - this.facing * 10, SC.GROUND, heavy ? 3 : 1, -this.facing);
          if (this.def.id === 'golem') m.fx.addShake(2);
        }
        const st = running ? 'run' : 'walk';
        if (this.state !== st) this.setState(st);
        if (running) { this.trail = 2; if (this.frame % 14 === 0) m.fx.dust(this.x - this.facing * 30, SC.GROUND, 2, -this.facing); }
        if (Math.floor(this.walkPhase / Math.PI) !== Math.floor((this.walkPhase - 0.3) / Math.PI) && this.frame % 2) SC.Audio.sfx('step');
        return;
      }
      if (this.state !== 'idle') this.setState('idle');
    }

    tryAttack(m, air) {
      const H = this.input.held;
      let name = null;
      if (this.bp('hp')) name = 'HP'; else if (this.bp('hk')) name = 'HK'; else if (this.bp('lp')) name = 'LP'; else if (this.bp('lk')) name = 'LK';
      if (!name) return false;
      if (air) name = 'j' + name;
      else if (H.down) name = 'c' + name;
      if (air) this.airAttackUsed = (this.airAttackUsed || 0) + 1;
      this.startMove(this.moves[name]);
      return true;
    }
    canAirAttack() { return (this.airAttackUsed || 0) < 2 && this.airT > 3; }

    startMove(mv) {
      const air = !this.grounded;
      this.setState(mv.special ? 'special' : 'attack');
      this.move = mv; this.moveHit = false; this.buf = null; this.hitCount = 0; this.lastHitFrame = -99; this.hitVictims = 0;
      if (!air && !mv.special) this.vx = 0;
      if (mv.whiff !== false) SC.Audio.sfx(mv.heavy ? 'whooshHeavy' : 'whoosh', { pitch: 0.9 + Math.random() * 0.2 });
      if (Math.random() < 0.45 || mv.heavy) SC.Audio.voice(mv.heavy || mv.special ? 'heavy' : 'attack', this.def.voicePitch);
    }

    startJump() {
      this.vy = -17.5; this.vx = this.jumpDir * this.facing * (3.2 + this.def.stats.speed * 0.35);
      this.flip = this.jumpDir !== 0 ? this.jumpDir : 0; this.airT = 0; this.airTotal = 43; this.airAttackUsed = 0; this.airDashed = false;
      this.setState('jump'); SC.Audio.sfx('whoosh', { pitch: 0.7 });
    }
    air(m) {
      this.vy += GRAV; this.x += this.vx; this.y += this.vy;
      if (this.y >= SC.GROUND) {
        this.y = SC.GROUND; this.vy = 0; this.vx = 0; this.flip = 0; this.superJ = false;
        this.setState('land'); m.fx.dust(this.x, SC.GROUND, 4); SC.Audio.sfx('land');
      }
    }

    // ---- desenho ----
    draw(ctx, showBoxes) {
      if (!this.rig || this.offstage) return;
      // sombra: projetada pela luz da arena (js/lighting.js) ou oval simples fora da luta
      const LC = SC.Light && SC.Light.cur;
      if (this.hidden && this.state === 'vanish') return;
      if (LC) SC.Light.shadow(ctx, this, LC.lt, LC.lvl);
      else {
        const hgt = SC.GROUND - this.y, sw = this.rig.widthPx * 0.42 * Math.max(0.4, 1 - hgt / 500);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(this.x, SC.GROUND + 4, sw, sw * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (this.hidden) return;
      // desfoque de movimento (cópias do próprio desenho nas posições anteriores, bem transparentes)
      if (LC && LC.lvl >= 1 && this.blurHist && this.layer === 'img') {
        for (let i = this.blurHist.length - 1; i >= 0; i--) { const h = this.blurHist[i]; this.rig.draw(ctx, h.x, h.y, h.facing, h.pose, 'img', 0.2 - i * 0.08); }
      }
      // rastro
      for (let i = this.history.length - 1; i >= 0; i--) {
        const h = this.history[i];
        this.rig.draw(ctx, h.x, h.y, h.facing, h.pose, 'energy', 0.28 * (1 - i / 6));
      }
      // aura de chamas ao carregar energia (por trás do corpo)
      if (this.state === 'charge' || this.flameAura > 0) SC.drawFlameAura(ctx, this, this.state === 'charge' ? Math.min(1, this.stateTime / 12) : this.flameAura);
      // aura do chefe / energia cheia
      if (this.boss || this.auraT > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.25 + 0.1 * Math.sin(this.animT * 0.15);
        this.rig.draw(ctx, this.x + Math.sin(this.animT * 0.3) * 3, this.y, this.facing,
          Object.assign({}, this.pose, { sx: this.pose.sx * 1.04, sy: this.pose.sy * 1.03 }), 'energy', pulse);
        ctx.restore();
      }
      const P = this.pose;
      if (this.xfade > 0 && this.xfadePose) this.rig.draw(ctx, this.x, this.y, this.facing, this.xfadePose, this.layer, 0.6 * this.xfade / XF);
      if (LC && this.layer === 'img') {
        const boost = this.state === 'special' && this.move && this.stateTime < this.move.startup + this.move.active ? 0.35 : 0;
        SC.Light.drawLit(ctx, this.rig, this.x, this.y, this.facing, P, LC.lt, LC.lvl, SC.Light.nearest(this, LC.lights), boost + (LC.flash || 0));
      } else this.rig.draw(ctx, this.x, this.y, this.facing, P, this.layer);
      if (this.frozen > 0) this.rig.draw(ctx, this.x, this.y, this.facing, P, 'energy', 0.35);
      if (this.flash > 0) this.rig.draw(ctx, this.x, this.y, this.facing, P, this.flashLayer, Math.min(1, this.flash));
      if (this.state === 'dizzy') this.drawDizzy(ctx);
      if (showBoxes) this.drawBoxes(ctx);
    }
    drawDizzy(ctx) {
      const t = this.animT * 0.08, cx = this.x, cy = this.y - this.H - 14;
      for (let i = 0; i < 4; i++) {
        const a = t + i * Math.PI / 2;
        SC.drawStar(ctx, cx + Math.cos(a) * 46, cy + Math.sin(a) * 12, 11, a, i % 2 ? '#ffe066' : '#fff');
      }
    }
    drawBoxes(ctx) {
      ctx.lineWidth = 2;
      const hb = this.hurtbox();
      if (hb) { ctx.strokeStyle = this.invuln ? '#ffffff' : '#36ff6b'; ctx.strokeRect(hb.x, hb.y, hb.w, hb.h); }
      const pb = this.pushbox(); ctx.strokeStyle = '#ffd400'; ctx.setLineDash([4, 4]); ctx.strokeRect(pb.x, pb.y, pb.w, pb.h); ctx.setLineDash([]);
      const ab = SC.Combat.activeHitbox(this);
      if (ab) { ctx.fillStyle = 'rgba(255,30,30,0.35)'; ctx.fillRect(ab.x, ab.y, ab.w, ab.h); ctx.strokeStyle = '#ff2a2a'; ctx.strokeRect(ab.x, ab.y, ab.w, ab.h); }
    }
  }
  // aura de chamas desenhada por código: línguas de fogo subindo em volta do corpo, na cor de energia do lutador
  SC.drawFlameAura = (ctx, f, k) => {
    // várias línguas de fogo (gotas alongadas) em volta do corpo; mais altas no meio, balançando e piscando
    const t = f.animT, c = f.def.colors.energy, x = f.x, y = f.y + 6;
    const ww = Math.max(f.bw * 2.1, (f.rig && f.rig.widthPx ? f.rig.widthPx * 0.85 : 0)), hh = f.H * 1.12;
    const low = SC.Light && SC.Light.level() === 0, N = low ? 7 : 13;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let pass = 0; pass < (low ? 1 : 2); pass++) {
      const inner = pass === 1;
      for (let i = 0; i < N; i++) {
        const u = (i + 0.5) / N, ph = i * 2.39 + (inner ? 1.3 : 0);
        const bx = x + (u - 0.5) * ww * (inner ? 0.7 : 1);
        const dome = Math.sin(u * Math.PI);
        const flick = 0.82 + 0.18 * Math.sin(t * 0.45 + ph) + 0.08 * Math.sin(t * 1.3 + ph * 2);
        const th = hh * (0.72 + 0.48 * dome) * flick * (inner ? 0.8 : 1);
        const tw = ww / N * (inner ? 1.3 : 1.9);
        const sway = Math.sin(t * 0.22 + ph) * tw * 0.6;
        const g = ctx.createLinearGradient(0, y, 0, y - th);
        g.addColorStop(0, inner ? 'rgba(255,255,255,0.8)' : c); g.addColorStop(0.7, c); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = (inner ? 0.3 : 0.45) * k; ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(bx - tw * 0.5, y);
        ctx.quadraticCurveTo(bx - tw * 0.55 + sway * 0.3, y - th * 0.55, bx + sway, y - th);
        ctx.quadraticCurveTo(bx + tw * 0.55 + sway * 0.3, y - th * 0.55, bx + tw * 0.5, y);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  };
  Fighter.AIR_STATES = AIR_STATES;
  Fighter.GRAV = GRAV;
  SC.Fighter = Fighter;
})(window.SC);
