/* STREET CHAMPIONS — personagens: dados (nome, biografia, atributos, especiais, finalização,
   medidas da arte para o rig) e a classe Fighter (física, estados e entrada). */
'use strict';
(function (SC) {
  /* rig: medidas da arte recortada (frações da imagem)
       height: altura de desenho na arena  | bodyH: altura útil para caixas de colisão
       waist: altura da cintura (a partir do topo) | split: linha que separa costas/frente
       footX: ponto entre os pés | nat: 1 se a arte olha para a direita, -1 se olha para a esquerda
       armY: altura do braço/punho da frente (a partir do topo) | portrait: recorte do retrato */
  SC.FIGHTERS = [
    {
      id: 'mario', name: 'MARIO MUSCLE', title: 'O Martelo do Encanamento',
      img: 'assets/characters/mario.png',
      bio: 'Encanador que passou a vida carregando canos de aço e quebrando blocos de tijolo com as próprias mãos. ' +
        'Depois de salvar reinos inteiros, descobriu que seus punhos ficaram fortes demais para encanamentos comuns. ' +
        'Entra no torneio para provar que força bruta e coração valente vencem qualquer truque.',
      stats: { speed: 3, strength: 5, defense: 4 },
      rig: { height: 345, bodyH: 315, bodyW: 120, waist: 0.40, split: 0.52, footX: 0.55, nat: 1, armY: 0.53, armW: 0.16,
        portrait: { x: 0.52, y: 0.13, s: 0.26 } },
      colors: { energy: '#ff5a1f', accent: '#ffd34d', ui: '#e8322a' },
      voicePitch: 0.85, victoryStyle: 'flex', introStyle: 'drop', stage: 0,
      quote: 'Vamos nessa! Cada soco é um cano a menos para consertar!',
      specials: {
        neutral: { name: 'Bola de Fogo Gigante', desc: 'Lança uma bola de fogo enorme em linha reta.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 14, active: 2, recovery: 24, dmg: 82, proj: { style: 'fireball', speed: 9, r: 30, color: '#ff7a1f', y: 0.6 }, sfx: 'fire' },
        forward: { name: 'Soco Meteoro', desc: 'Avança em chamas com um soco devastador.', cost: 30, type: 'dash', anim: 'dash',
          startup: 10, active: 16, recovery: 20, dmg: 112, speed: 15, hits: 1, launch: { vx: 9, vy: -9 }, color: '#ff7a1f', sfx: 'fire' },
        down: { name: 'Pisão Terremoto', desc: 'Salta sobre o rival e esmaga o chão criando uma onda sísmica (defenda agachado).', cost: 35, type: 'stomp', anim: 'stomp',
          startup: 8, active: 40, recovery: 22, dmg: 104, shock: true, color: '#ffb347', sfx: 'stomp' },
      },
      finisher: { name: 'Uppercut Estelar', type: 'starUppercut', desc: 'Um uppercut tão forte que manda o rival para as estrelas.' },
      taunts: ['Mamma mia! Você vai sentir isso!', 'Já quebrei blocos mais duros que você.', 'Pode vir, estou só aquecendo!'],
    },
    {
      id: 'shailu', name: 'SHAILUSHAI', title: 'O Espírito Azul da Floresta',
      img: 'assets/characters/shailu.png',
      bio: 'Guardião ancestral da Floresta dos Cogumelos Azuis. Sob o chapéu de palha, esconde músculos forjados ' +
        'por séculos de meditação e uma bolsa com sementes mágicas. Quando uma sombra começou a drenar a vida da ' +
        'floresta, ele deixou o silêncio para lutar pela sua casa.',
      stats: { speed: 4, strength: 3, defense: 3 },
      rig: { height: 385, bodyH: 300, bodyW: 105, waist: 0.47, split: 0.5, footX: 0.49, nat: 1, armY: 0.26, armW: 0.2,
        portrait: { x: 0.47, y: 0.21, s: 0.27 } },
      colors: { energy: '#7fd8ff', accent: '#e9f6ff', ui: '#3fa7e0' },
      voicePitch: 1.35, victoryStyle: 'float', introStyle: 'rise', stage: 3,
      quote: 'Shai... lu... shai. A floresta decide quem cai.',
      specials: {
        neutral: { name: 'Esporos Gélidos', desc: 'Sopra uma nuvem de esporos congelantes que deixa o rival lento.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 13, active: 2, recovery: 22, dmg: 70, proj: { style: 'spores', speed: 6.5, r: 30, color: '#9be7ff', y: 0.62, freeze: true }, sfx: 'energy' },
        forward: { name: 'Teleporte Cogumelo', desc: 'Some numa nuvem de esporos e reaparece às costas do rival.', cost: 25, type: 'teleport', anim: 'teleport',
          startup: 10, active: 12, recovery: 20, dmg: 88, color: '#7fd8ff', sfx: 'teleport' },
        down: { name: 'Raio da Floresta', desc: 'Invoca um raio do céu sobre a posição do rival.', cost: 35, type: 'lightning', anim: 'summon',
          startup: 16, active: 4, recovery: 26, dmg: 112, delay: 26, color: '#bfe6ff', sfx: 'zap' },
      },
      finisher: { name: 'Transformação Cogumelo', type: 'mushroom', desc: 'Envolve o rival em esporos e o transforma num cogumelo.' },
      taunts: ['Shailushai...', 'O vento da floresta sussurra a sua derrota.', 'Respire fundo. Vai ser rápido.'],
    },
    {
      id: 'rosa', name: 'COMANDANTE ROSA', title: 'Líder da Tropa Psíquica',
      img: 'assets/characters/rosa.png',
      bio: 'Vindo de uma dimensão onde a ordem é tudo, o Comandante Rosa lidera a Tropa do Punho Psíquico. ' +
        'Serve ao Rei Sombra apenas enquanto lhe convém: seu verdadeiro plano é tomar o poder do torneio ' +
        'e governar todos os mundos. Seu único obstáculo é o próprio irmão gêmeo.',
      stats: { speed: 4, strength: 4, defense: 3 },
      rig: { height: 350, bodyH: 315, bodyW: 110, waist: 0.43, split: 0.5, footX: 0.55, nat: 1, armY: 0.2, armW: 0.16,
        portrait: { x: 0.47, y: 0.12, s: 0.25 } },
      colors: { energy: '#ff3fd0', accent: '#ffd23f', ui: '#d61f9b' },
      voicePitch: 0.95, victoryStyle: 'salute', introStyle: 'teleport', stage: 2,
      quote: 'Ajoelhe-se diante do poder psíquico!',
      specials: {
        neutral: { name: 'Esfera Psíquica', desc: 'Dispara uma esfera de energia psíquica.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 12, active: 2, recovery: 22, dmg: 84, proj: { style: 'psycho', speed: 8.5, r: 28, color: '#ff3fd0', y: 0.62 }, sfx: 'energy' },
        forward: { name: 'Torpedo Psíquico', desc: 'Voa girando envolto em energia, acertando várias vezes.', cost: 30, type: 'dash', anim: 'missile',
          startup: 12, active: 20, recovery: 20, dmg: 42, speed: 14, hits: 3, hitEvery: 6, launch: { vx: 8, vy: -8 }, color: '#ff3fd0', sfx: 'energy' },
        down: { name: 'Pisada do Comandante', desc: 'Salta e pisa na cabeça do rival (defenda em pé).', cost: 30, type: 'stomp', anim: 'stomp',
          startup: 6, active: 40, recovery: 18, dmg: 98, bounce: true, color: '#ff3fd0', sfx: 'whooshHeavy' },
      },
      finisher: { name: 'Explosão Psíquica', type: 'psychoBlast', desc: 'Prende o rival numa esfera psíquica e a detona.' },
      taunts: ['Ordem! Disciplina! Dor!', 'Você não passa de um soldado raso.', 'Meu poder psíquico é absoluto!'],
    },
    {
      id: 'scooby', name: 'SCOOBY DESTRUIDOR', title: 'O Deus Canino da Destruição',
      img: 'assets/characters/scooby.png',
      bio: 'Depois de mil anos de soneca, o Deus Canino da Destruição acordou com uma fome cósmica. ' +
        'Dizem que o prêmio do Street Champions é um banquete infinito de biscoitos divinos — e ele não pretende dividir. ' +
        'Preguiçoso, sarcástico e absurdamente poderoso: um dedo dele apaga planetas.',
      stats: { speed: 3, strength: 5, defense: 3 },
      rig: { height: 380, bodyH: 315, bodyW: 105, waist: 0.40, split: 0.55, footX: 0.52, nat: 1, armY: 0.2, armW: 0.15,
        portrait: { x: 0.38, y: 0.1, s: 0.2 } },
      colors: { energy: '#b46bff', accent: '#3fd6d0', ui: '#8a3fe0' },
      voicePitch: 0.75, victoryStyle: 'laugh', introStyle: 'teleport', stage: 1,
      quote: 'Ruh-roh... para VOCÊ.',
      specials: {
        neutral: { name: 'Esfera da Destruição', desc: 'Uma esfera lenta e pesada que acerta duas vezes.', cost: 25, type: 'projectile', anim: 'cast',
          startup: 16, active: 2, recovery: 26, dmg: 52, proj: { style: 'orb', speed: 5, r: 40, color: '#b46bff', y: 0.66, hits: 2 }, sfx: 'energy' },
        forward: { name: 'Garra Divina', desc: 'Avança num piscar de olhos com um golpe de garra.', cost: 25, type: 'dash', anim: 'claw',
          startup: 8, active: 10, recovery: 22, dmg: 96, speed: 22, hits: 1, color: '#b46bff', sfx: 'whooshHeavy' },
        down: { name: 'Raio Divino', desc: 'Dispara um feixe de energia que atravessa a arena.', cost: 40, type: 'beam', anim: 'beam',
          startup: 18, active: 30, recovery: 22, dmg: 34, hits: 4, hitEvery: 7, color: '#c48bff', sfx: 'beam' },
      },
      finisher: { name: 'Apagamento Divino', type: 'erase', desc: 'Um estalar de dedos e o rival vira poeira de luz.' },
      taunts: ['Tem biscoito aí? Não? Que pena para você.', 'Eu estava tirando um cochilo...', 'Destruir dá uma fome...'],
    },
    {
      id: 'sonic', name: 'SONIC SUPREMO', title: 'O Furacão Azul',
      img: 'assets/characters/sonic.png',
      bio: 'O ser mais rápido de todos os mundos resolveu que velocidade não basta: treinou até ganhar músculos de aço. ' +
        'Gira anéis de ouro na ponta do dedo enquanto provoca os rivais. Entrou no torneio porque ouviu dizer que ' +
        'existia alguém mais rápido do que ele — e isso ele não aceita.',
      stats: { speed: 5, strength: 3, defense: 2 },
      rig: { height: 348, bodyH: 300, bodyW: 105, waist: 0.48, split: 0.55, footX: 0.58, nat: -1, armY: 0.36, armW: 0.2,
        portrait: { x: 0.64, y: 0.14, s: 0.27 } },
      colors: { energy: '#3aa0ff', accent: '#ffd700', ui: '#1f6fe0' },
      voicePitch: 1.15, victoryStyle: 'spin', introStyle: 'dash', stage: 0,
      quote: 'Lento demais! Tenta de novo!',
      specials: {
        neutral: { name: 'Anel Lançado', desc: 'Arremessa um anel de ouro em alta velocidade.', cost: 20, type: 'projectile', anim: 'cast',
          startup: 9, active: 2, recovery: 18, dmg: 60, proj: { style: 'ring', speed: 15, r: 24, color: '#ffd700', y: 0.68 }, sfx: 'ring' },
        forward: { name: 'Spin Dash', desc: 'Enrola-se numa bola e dispara, acertando várias vezes.', cost: 30, type: 'dash', anim: 'spinball',
          startup: 12, active: 22, recovery: 16, dmg: 36, speed: 17, hits: 3, hitEvery: 6, launch: { vx: 7, vy: -10 }, color: '#3aa0ff', sfx: 'spin' },
        down: { name: 'Tornado Azul', desc: 'Sobe girando num tornado que lança o rival para o alto.', cost: 30, type: 'rising', anim: 'rising',
          startup: 5, active: 18, recovery: 16, dmg: 38, hits: 3, hitEvery: 5, rise: 17, color: '#3aa0ff', sfx: 'spin' },
      },
      finisher: { name: 'Furacão Supersônico', type: 'sonicTornado', desc: 'Corre em círculos tão rápido que cria um furacão.' },
      taunts: ['Lento demais!', 'Pisca e já era.', 'Quer apostar corrida? Ah, esquece.'],
    },
    {
      id: 'verde', name: 'COMANDANTE VERDE', title: 'O Desertor Esmeralda',
      img: 'assets/characters/verde.png',
      bio: 'Irmão gêmeo do Comandante Rosa e ex-oficial da Tropa do Punho Psíquico. Quando descobriu os planos do ' +
        'irmão e do Rei Sombra, desertou levando apenas o uniforme e sua chama verde. Mais cauteloso que o irmão, ' +
        'luta com técnica e coragem — mesmo tremendo por dentro.',
      stats: { speed: 4, strength: 3, defense: 4 },
      rig: { height: 355, bodyH: 318, bodyW: 110, waist: 0.43, split: 0.5, footX: 0.55, nat: 1, armY: 0.2, armW: 0.16,
        portrait: { x: 0.47, y: 0.12, s: 0.25 } },
      colors: { energy: '#3cff6a', accent: '#ffd23f', ui: '#1fae49' },
      voicePitch: 1.05, victoryStyle: 'salute', introStyle: 'drop', stage: 4,
      quote: 'Eu não fujo mais. Nem de você, irmão.',
      specials: {
        neutral: { name: 'Chama Verde', desc: 'Uma bola de fogo verde que quica pelo chão.', cost: 20, type: 'projectile', anim: 'cast',
          startup: 12, active: 2, recovery: 22, dmg: 66, proj: { style: 'greenfire', speed: 7, r: 24, color: '#3cff6a', y: 0.55, bounce: true }, sfx: 'fire' },
        forward: { name: 'Míssil Verde', desc: 'Carrega e se lança como um míssil de cabeça.', cost: 30, type: 'dash', anim: 'missile',
          startup: 18, active: 18, recovery: 24, dmg: 118, speed: 17, hits: 1, launch: { vx: 11, vy: -10 }, color: '#3cff6a', sfx: 'whooshHeavy' },
        down: { name: 'Super Salto', desc: 'Um uppercut flamejante que sobe e lança o rival.', cost: 30, type: 'rising', anim: 'rising',
          startup: 4, active: 12, recovery: 18, dmg: 100, hits: 1, rise: 18, color: '#3cff6a', sfx: 'fire' },
      },
      finisher: { name: 'Foguete Esmeralda', type: 'greenRocket', desc: 'Uma sequência de mísseis verdes que termina numa explosão.' },
      taunts: ['T-tá bom... eu consigo!', 'A chama verde não se apaga.', 'Não vou fugir desta vez!'],
    },
  ];
  SC.fighterById = (id) => SC.FIGHTERS.find((f) => f.id === id);
  SC.rigs = {};
  SC.buildRigs = () => {
    for (const d of SC.FIGHTERS) {
      const img = SC.Loader.images['char:' + d.id];
      if (img) SC.rigs[d.id] = new SC.Rig(d, img);
    }
  };

  const GRAV = 0.82;
  const AIR_STATES = ['jump', 'airHit'];

  class Fighter {
    constructor(def, side, opts = {}) {
      this.def = def; this.side = side;
      this.rig = SC.rigs[def.id];
      this.boss = !!opts.boss;
      this.layer = this.boss ? 'shadow' : 'img';
      const st = def.stats;
      this.power = (0.82 + st.strength * 0.07) * (opts.dmgMul || 1);
      this.defense = (0.82 + st.defense * 0.06);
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
        const tp = this.rig.tip(0, fake.y, 1, SC.Anim.targetPose(fake), mv.kind === 'kick' ? 'legF' : 'armF');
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
      this.grabPressedAt = -99; this.chainCount = 0; this.hidden = false; this.koed = false;
    }
    get grounded() { return this.y >= SC.GROUND - 0.5; }
    get H() { return this.def.rig.bodyH; }
    get bw() { return this.rig ? this.rig.bodyW + 34 : this.def.rig.bodyW; }   // largura do corpo (tronco da arte)
    setState(s) { this.state = s; this.stateTime = 0; if (s !== 'attack' && s !== 'special') { this.move = null; this.chainCount = 0; } }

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
    recordInput() {
      this.inFrame = (this.inFrame || 0) + 1;
      const I = this.input;
      for (const b of ['hp', 'hk', 'lp', 'lk', 'special', 'grab']) if (I.pressed[b]) { this.buf = { b, at: this.inFrame }; break; }
    }
    bp(b) { return this.input.pressed[b] || (this.buf && this.buf.b === b && this.inFrame - this.buf.at <= 8); }
    fwdHeld() { return this.facing > 0 ? this.input.held.right : this.input.held.left; }
    backHeld() { return this.facing > 0 ? this.input.held.left : this.input.held.right; }

    // ---- ciclo principal (chamado pela partida) ----
    update(m) {
      const opp = m.other(this);
      const I = this.input;
      this.frame++; this.animT++; this.stateTime++;
      if (this.invuln > 0) this.invuln--;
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
          this.airT++; this.air(m);
          if (this.state === 'jump' && this.canAirAttack()) this.tryAttack(m, true);
          break;
        case 'land':
          this.face(opp); this.vx *= 0.7; this.x += this.vx;
          if (this.stateTime >= 5) this.setState('idle'); break;
        case 'attack': SC.Combat.updateAttack(this, m); break;
        case 'special': SC.Combat.updateSpecial(this, m); break;
        case 'hit': case 'blockstun':
          this.vx *= 0.8;
          if (--this.hitstun <= 0) { this.setState(this.crouching && this.input.held.down ? 'crouch' : 'idle'); this.comboHits = 0; this.juggle = 0; }
          break;
        case 'airHit':
          this.airT++; this.vy += GRAV; this.x += this.vx; this.y += this.vy;
          if (this.y >= SC.GROUND && this.vy > 0) {
            this.y = SC.GROUND; this.vy = 0; this.vx = 0;
            m.fx.dust(this.x, SC.GROUND, 10); m.fx.addShake(5); SC.Audio.sfx('land');
            this.setState('knockdown'); this.knockT = this.koed ? 99999 : 36;
          }
          break;
        case 'knockdown':
          this.comboHits = 0; this.juggle = 0;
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

      // pose
      const tgt = SC.Anim.targetPose(this);
      SC.Anim.blend(this.pose, tgt, SC.Anim.rateFor(this.state));
    }

    neutral(m, opp, slow) {
      const I = this.input, H = I.held;
      // agarrão
      if (this.bp('grab') || (I.pressed.lp && H.lk) || (I.pressed.lk && H.lp)) { this.startMove(this.moves.grab); return; }
      // especial
      if (this.bp('special')) {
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
        this.walkPhase += Math.abs(this.vx) * (running ? 0.036 : 0.042) * (fwd ? 1 : -1);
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
      this.flip = this.jumpDir !== 0 ? this.jumpDir : 0; this.airT = 0; this.airTotal = 43; this.airAttackUsed = 0;
      this.setState('jump'); SC.Audio.sfx('whoosh', { pitch: 0.7 });
    }
    air(m) {
      this.vy += GRAV; this.x += this.vx; this.y += this.vy;
      if (this.y >= SC.GROUND) {
        this.y = SC.GROUND; this.vy = 0; this.vx = 0; this.flip = 0;
        this.setState('land'); m.fx.dust(this.x, SC.GROUND, 4); SC.Audio.sfx('land');
      }
    }

    // ---- desenho ----
    draw(ctx, showBoxes) {
      if (!this.rig) return;
      // sombra no chão
      const hgt = SC.GROUND - this.y;
      const sw = this.rig.widthPx * 0.42 * Math.max(0.4, 1 - hgt / 500);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(this.x, SC.GROUND + 4, sw, sw * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      if (this.hidden) return;
      // rastro
      for (let i = this.history.length - 1; i >= 0; i--) {
        const h = this.history[i];
        this.rig.draw(ctx, h.x, h.y, h.facing, h.pose, 'energy', 0.28 * (1 - i / 6));
      }
      // aura do chefe / energia cheia
      if (this.boss || this.auraT > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.25 + 0.1 * Math.sin(this.animT * 0.15);
        this.rig.draw(ctx, this.x + Math.sin(this.animT * 0.3) * 3, this.y, this.facing,
          Object.assign({}, this.pose, { sx: this.pose.sx * 1.04, sy: this.pose.sy * 1.03 }), 'energy', pulse);
        ctx.restore();
      }
      const P = this.pose;
      // spritesheet desenhado para esta animação (se cadastrado) tem prioridade sobre o rig articulado
      const sheet = this.def.sprites ? this.rig.sheetFrame(SC.Anim.animName(this), this.stateTime) : null;
      this.rig.draw(ctx, this.x, this.y, this.facing, P, this.layer, 1, sheet);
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
  Fighter.AIR_STATES = AIR_STATES;
  Fighter.GRAV = GRAV;
  SC.Fighter = Fighter;
})(window.SC);
