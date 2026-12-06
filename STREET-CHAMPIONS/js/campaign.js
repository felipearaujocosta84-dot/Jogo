/* STREET CHAMPIONS — Campanha "O GRANDE TORNEIO" (modo história principal).
   22 capítulos em 4 atos + abertura e epílogo, contados com o motor de cutscenes (js/cutscene.js).
   Cada capítulo tem: 1) cena de abertura (arena + cartão do capítulo), 2) diálogo, 3) desenvolvimento,
   4) apresentação do adversário, 5) luta (com apresentação e provocações próprias), 6) cena pós-luta, 7) gancho.
   Arenas: 0 urbana, 1 templo, 2 castelo, 3 floresta, 4 subterrânea. */
'use strict';
(function (SC) {
  const HX = 760, OX = 1140;   // posições padrão: herói à esquerda, adversário à direita

  // abertura de capítulo: plano geral da arena, cartão de título, herói entra
  const open = (ch) => [
    ['bg', ch.stage, { weather: ch.weather, dark: ch.dark || 0 }],
    ['actor', 'H', ch.hero, ch.heroX || 300, { facing: 1 }],
    ['cam', 'establish', { x: 560, x1: 1100, dur: 200 }],
    ['fade', 'in'],
    ['title', ch.title, `Capítulo ${ch.n} · ${ch.act}`],
    ['walk', 'H', HX, { wait: true }],
    ['cam', 'medium', { on: 'H', dur: 40 }],
  ];
  // apresentação do adversário: plano baixo, nome e efeito do estilo
  const reveal = (who, line) => [
    ['cam', 'low', { on: who, dur: 34 }], ['wait', 20],
    ['fx', 'burst', { on: who }], ['mood', who, 'ready'],
    ['cam', 'close', { on: who, dur: 30 }],
    ...(line ? [['say', who, line, { cam: false, mood: 'angry' }]] : [['wait', 50]]),
    ['cam', 'two', { on: 'H', with: who, dur: 34, wait: true }],
  ];
  // gancho para o próximo capítulo
  const hook = (text, extra = []) => [...extra, ['caption', text]];

  const ACTS = ['Ato I · O Chamado', 'Ato II · Alianças', 'Ato III · Traição', 'Ato IV · O Rei Sombra'];

  const CH = [
    // ================= ATO I =================
    { n: 1, act: ACTS[0], title: 'A Noite das Sombras', hero: 'kairo', opp: 'vex', stage: 0, weather: 'rain',
      intro: [
        ['caption', 'Cidade baixa. Meia-noite. Os telhados onde o clã das sombras treinava estão vazios há três luas.'],
        ['mood', 'H', 'think'], ['say', 'H', 'Nenhum rastro. Só as marcas no chão... sombras sem dono.', { mood: 'sad' }],
        ['fx', 'lightning', { x: 1250 }], ['actor', 'O', 'vex', 1700, { facing: -1, alpha: 0 }],
        ['appear', 'O', { color: 'rgba(120,180,255,1)' }], ['fx', 'sparks', { on: 'O', color: '#7ad0ff' }],
        ['walk', 'O', OX, { wait: true }], ['face', 'H', 'O'],
        ['say', 'O', 'Procurando sombras numa noite de tempestade? Que poético.', { mood: 'happy' }],
        ['say', 'H', 'Você estava lá quando o meu clã sumiu. Eu vi os seus raios.', { mood: 'angry' }],
        ['say', 'O', 'Eu caçava o mesmo que você, ninja. Mas ninguém me interroga sem antes me alcançar.'],
      ],
      reveal: 'Vex, a Tempestade. Tente acompanhar um raio!',
      taunts: ['Eu sigo até o raio.', 'Então corra, sombra!'],
      post: [
        ['mood', 'O', 'down'], ['cam', 'two', { on: 'H', with: 'O' }], ['wait', 40], ['rise', 'O'],
        ['say', 'O', 'Tá bom, tá bom... Os raios da cidade estão caindo escuros. Alguém está bebendo a tempestade.', { mood: 'sad' }],
        ['say', 'H', 'A mesma coisa que levou o meu clã.', { mood: 'think' }],
        ['say', 'O', 'Os rastros descem para o ringue clandestino, debaixo da cidade. Eu vou na frente.', { mood: 'calm' }],
        ['dash', 'O', 2000],
      ],
      hook: 'No subterrâneo, um fogo que nunca foi escuro começa a queimar preto...' },

    { n: 2, act: ACTS[0], title: 'Fogo Escuro', hero: 'vex', opp: 'ragnar', stage: 4, weather: 'embers',
      intro: [
        ['caption', 'Arena subterrânea. O público grita o nome do campeão invicto dos ringues clandestinos.'],
        ['actor', 'O', 'ragnar', OX, { facing: -1, mood: 'power' }], ['fx', 'aura', { on: 'O', color: '#5a1a7a', dur: 200 }],
        ['cam', 'medium', { on: 'O' }], ['fx', 'explosion', { on: 'O', color: '#7a2aff' }],
        ['say', 'O', 'Minha chama... por que ela sai PRETA?!', { mood: 'shock' }],
        ['face', 'H', 'O'], ['say', 'H', 'Porque alguém está bebendo ela. Igual faz com os meus raios.', { mood: 'think' }],
        ['say', 'O', 'Ninguém mexe no fogo de Ragnar! Se foi você, faísca, eu te apago agora.', { mood: 'angry' }],
      ],
      reveal: 'Ragnar, o Punho de Fogo. Vai queimar!',
      taunts: ['Raio corta fogo, grandão.', 'Fogo engole raio no café da manhã!'],
      post: [
        ['mood', 'O', 'sad'], ['fx', 'smoke', { on: 'O', color: 'rgba(60,0,90,1)', n: 20 }],
        ['say', 'O', 'A fumaça escura... saiu de mim quando você me acertou.', { mood: 'shock' }],
        ['say', 'H', 'Foi isso que apagou o meu raio. Uma sombra que gruda em quem tem poder.'],
        ['say', 'O', 'Então eu vou atrás da dona do gelo. Se alguém sabe esfriar isso, é ela.', { mood: 'calm' }],
        ['walk', 'O', 2000],
      ],
      hook: 'Na floresta, as geleiras derretem de dentro para fora, marcadas por uma mancha escura...' },

    { n: 3, act: ACTS[0], title: 'Inverno Derretido', hero: 'nayara', opp: 'ragnar', stage: 3, weather: 'snow',
      intro: [
        ['caption', 'Floresta Misteriosa. A neve cai sobre cogumelos azuis — e derrete antes de tocar o chão.'],
        ['mood', 'H', 'power'], ['fx', 'aura', { on: 'H', color: '#9be8ff', dur: 120 }],
        ['say', 'H', 'O gelo eterno está chorando. Alguém trouxe calor demais para cá.', { mood: 'sad' }],
        ['actor', 'O', 'ragnar', 2000, { facing: -1 }], ['walk', 'O', OX, { wait: true }], ['face', 'H', 'O'],
        ['say', 'O', 'Ei, princesa do gelo! Preciso de ajuda com uma... chama escura.', { mood: 'calm' }],
        ['say', 'H', 'Ajuda? Foi o seu fogo que abriu a fenda nas geleiras, Ragnar!', { mood: 'angry' }],
        ['say', 'O', 'Se ajudou a sombra, eu não sabia! Mas ninguém me chama de culpado sem luta.', { mood: 'angry' }],
      ],
      reveal: 'Rival: Ragnar. O fogo que derrete o inverno.',
      taunts: ['O seu fogo acaba aqui.', 'Vou derreter essa pose!'],
      post: [
        ['mood', 'O', 'down'], ['wait', 30], ['rise', 'O', { mood: 'sad' }],
        ['say', 'H', 'Seu fogo está mais fraco. A sombra está se alimentando de você.', { mood: 'think' }],
        ['say', 'O', 'Então me ajuda a esfriar essa coisa, gelo. Uma trégua.', { mood: 'calm' }],
        ['say', 'H', '...Uma trégua. Mas só até o fim do torneio.', { mood: 'calm', gesture: 'nod' }],
        ['fx', 'sparks', { on: 'H', color: '#9be8ff' }],
      ],
      hook: 'No templo, um samurai sem mestre encontra um selo que conhece muito bem...' },

    { n: 4, act: ACTS[0], title: 'O Selo de Jade', hero: 'akuma', opp: 'nayara', stage: 1, weather: 'petals',
      intro: [
        ['caption', 'Templo Antigo. O selo de jade do Mestre Ryuzen brilha no convite do torneio.'],
        ['mood', 'H', 'think'], ['cam', 'hands', { on: 'H' }], ['wait', 50],
        ['say', 'H', 'O selo do meu mestre. Ele desapareceu num portal escuro... e agora me convida a lutar.', { mood: 'sad' }],
        ['fx', 'portal', { x: 1300, r: 110, life: 150 }], ['cam', 'up', { on: 'H', dur: 30 }], ['wait', 50],
        ['actor', 'O', 'nayara', 1300, { facing: -1, alpha: 0 }], ['appear', 'O', { color: 'rgba(180,240,255,1)' }],
        ['walk', 'O', OX, { wait: true }], ['face', 'H', 'O'],
        ['say', 'O', 'Samurai. A sombra que derreteu o meu gelo tem a mesma marca do seu selo.', { mood: 'angry' }],
        ['say', 'H', 'Então você acha que eu sirvo a ela.', { mood: 'calm' }],
        ['say', 'O', 'Acho que você vai me mostrar com a lâmina.'],
      ],
      reveal: 'Nayara, a Guerreira Glacial.',
      taunts: ['Minha lâmina não mente.', 'Gelo também corta, samurai.'],
      post: [
        ['say', 'O', 'Sua lâmina é honesta. Você não serve à sombra.', { mood: 'calm' }],
        ['say', 'H', 'Ainda não. Mas o meu mestre... talvez sirva.', { mood: 'sad', gesture: 'bow' }],
        ['fx', 'lightning', { x: 1500 }],
        ['say', 'O', 'Então procure o ninja das sombras. Ele caça a mesma coisa que você.'],
      ],
      hook: 'Um ninja e um samurai. O clã apagado e o mestre perdido. Os dois caminhos se cruzam no templo...' },

    { n: 5, act: ACTS[0], title: 'Ninja e Samurai', hero: 'kairo', opp: 'akuma', stage: 1, weather: 'petals',
      intro: [
        ['actor', 'O', 'akuma', OX, { facing: -1, mood: 'think' }],
        ['cam', 'two', { on: 'H', with: 'O' }],
        ['say', 'O', 'O último do clã das sombras. Meu mestre me falou de vocês.', { mood: 'calm' }],
        ['say', 'H', 'Seu mestre, Ryuzen, estava no telhado na noite em que o meu clã sumiu.', { mood: 'angry' }],
        ['say', 'O', 'Mentira. Ele nunca trairia um clã de guerreiros.', { mood: 'angry' }],
        ['say', 'H', 'Então desembainhe. Eu vim pela verdade.'],
      ],
      reveal: 'Rival: Akuma, o Samurai Perdido.',
      taunts: ['Pela verdade!', 'Pela honra do meu mestre!'],
      post: [
        ['mood', 'O', 'bow'],
        ['say', 'O', 'Você luta como alguém que perdeu tudo. Eu conheço esse golpe.', { mood: 'sad' }],
        ['say', 'H', 'Me ajude a encontrar o Ryuzen. Se ele for inocente, eu peço perdão.'],
        ['say', 'O', 'E se for culpado... eu mesmo o enfrento. Tem a minha palavra.', { mood: 'calm', gesture: 'nod' }],
        ['fx', 'flash', { color: '#fff' }], ['wait', 10],
        ['caption', 'Naquela noite, um sino tocou em todas as arenas ao mesmo tempo.'],
      ],
      hook: 'No castelo, o anfitrião do torneio finalmente mostra o rosto.' },

    { n: 6, act: ACTS[0], title: 'A Cerimônia', hero: 'rosa', opp: 'golem', stage: 2, weather: 'rain', dark: 0.2,
      intro: [
        ['caption', 'Castelo Medieval. Todos os lutadores convocados assistem à cerimônia de abertura.'],
        ['actor', 'K', 'kairo', 300, { facing: 1 }], ['actor', 'V', 'vex', 470, { facing: 1 }],
        ['cam', 'wide', { dur: 50 }],
        ['fx', 'lightning', { x: 1000 }], ['fx', 'portal', { x: 1000, y: 330, r: 170, life: 420 }],
        ['actor', 'B', 'boss', 1000, { facing: -1, look: 'kairo', alpha: 0, label: 'REI SOMBRA' }],
        ['appear', 'B'], ['cam', 'low', { on: 'B', dur: 40 }], ['music', 'boss'],
        ['say', 'B', 'Bem-vindos, guerreiros de todos os mundos. Eu sou o anfitrião. O REI SOMBRA.', { mood: 'power' }],
        ['say', 'B', 'O vencedor ganha um desejo sem limites. Os derrotados... me emprestam a sua sombra.', { mood: 'happy' }],
        ['say', 'H', 'Os meus recrutas! Foi você que levou a minha tropa!', { mood: 'angry' }],
        ['say', 'B', 'Lute e talvez os veja de novo, Comandante. Comece pelo meu guardião de pedra.'],
        ['vanish', 'B'], ['fx', 'closeportals'], ['music', 'story'],
        ['actor', 'O', 'golem', 1800, { facing: -1 }], ['fx', 'quake', { x: 1300 }], ['walk', 'O', OX, { wait: true }],
        ['say', 'O', 'LUTAR. VENCER. OBEDECER.', { mood: 'angry' }],
      ],
      reveal: 'Golem, o Destruidor — guardião do Rei Sombra.',
      taunts: ['Tropa, ninguém fica para trás!', 'OBEDECER.'],
      post: [
        ['mood', 'O', 'sad'], ['fx', 'smoke', { on: 'O', color: 'rgba(40,0,70,1)' }],
        ['say', 'O', 'A... MONTANHA. EU... LEMBRO... DA MONTANHA.', { mood: 'think' }],
        ['say', 'H', 'Tem alguém aí dentro. Aguenta firme, gigante. Eu volto por você.', { mood: 'calm' }],
        ['vanish', 'O'],
      ],
      hook: 'Na praça da cidade, o berimbau que silenciou volta a tocar sozinho...' },

    // ================= ATO II =================
    { n: 7, act: ACTS[1], title: 'A Roda', hero: 'caua', opp: 'rosa', stage: 0,
      intro: [
        ['caption', 'Praça da cidade, fim de tarde. A roda de capoeira está vazia — só o berimbau, no chão.'],
        ['mood', 'H', 'sad'], ['fx', 'sfx', { name: 'berimbau' }],
        ['say', 'H', 'Meus alunos sumiram um por um. Só deixaram esse bilhete: Street Champions.', { mood: 'sad' }],
        ['actor', 'O', 'rosa', 2000, { facing: -1 }], ['walk', 'O', OX, { run: true, wait: true }], ['face', 'H', 'O'],
        ['say', 'O', 'Civil! Esta área está sob investigação. Meus recrutas desapareceram aqui perto.', { mood: 'angry' }],
        ['say', 'H', 'Os seus também? Então a gente procura a mesma sombra, Comandante.', { mood: 'calm' }],
        ['say', 'O', 'Eu não trabalho com quem não conheço. Mostre do que é capaz.', { mood: 'ready' }],
        ['say', 'H', 'Na roda, quem não ginga... cai! Vem jogar.', { mood: 'happy' }],
      ],
      reveal: 'Comandante Rosa.',
      taunts: ['Vem pra roda!', 'Em formação!'],
      post: [
        ['mood', 'O', 'happy'],
        ['say', 'O', 'Disciplina e liberdade. Gostei de você, mestre. Estou dentro.', { mood: 'happy' }],
        ['say', 'H', 'Então tá formada a nossa roda. Quem quiser lutar contra a sombra, entra.', { mood: 'happy' }],
        ['fx', 'sfx', { name: 'atabaque' }], ['fx', 'sparks', { x: 950, color: '#ffd34d' }],
        ['caption', 'Nascia ali a aliança que os lutadores chamariam de "A Roda".'],
      ],
      hook: 'No subterrâneo, Vex encontra uma pedra que se lembra de tudo...' },

    { n: 8, act: ACTS[1], title: 'Pedra que Lembra', hero: 'vex', opp: 'golem', stage: 4, weather: 'embers',
      intro: [
        ['actor', 'O', 'golem', OX, { facing: -1, mood: 'down' }],
        ['say', 'H', 'O guardião do Rei Sombra... caído aqui embaixo, sozinho?', { mood: 'think' }],
        ['rise', 'O', { mood: 'angry' }], ['fx', 'quake', { on: 'O' }],
        ['say', 'O', 'VOZ ESCURA. MANDA. LUTAR.', { mood: 'angry' }],
        ['say', 'H', 'A voz está dentro de você. Uma descarga bem dada pode calar ela.', { mood: 'power' }],
        ['fx', 'aura', { on: 'H', color: '#7ad0ff', dur: 90 }],
      ],
      reveal: 'Golem — a pedra que esqueceu.',
      taunts: ['Vou sacudir essa cabeça de pedra!', 'ESMAGAR.'],
      post: [
        ['fx', 'lightning', { on: 'O', x: OX, ground: true }], ['mood', 'O', 'think'],
        ['say', 'O', 'O SILÊNCIO... A VOZ... PAROU.', { mood: 'shock' }],
        ['say', 'O', 'EU ERA... O GUARDIÃO DA MONTANHA. O REI SOMBRA... ROUBOU MINHA VONTADE.', { mood: 'sad' }],
        ['say', 'H', 'Bem-vindo de volta, grandão. A Roda precisa de alguém que não cai.', { mood: 'happy' }],
      ],
      hook: 'Na floresta, a trégua entre o gelo e o fogo é posta à prova contra o relógio.' },

    { n: 9, act: ACTS[1], title: 'Duelo no Gelo', hero: 'ragnar', opp: 'nayara', stage: 3, weather: 'snow', time: 50,
      intro: [
        ['actor', 'O', 'nayara', OX, { facing: -1, mood: 'think' }],
        ['say', 'O', 'A sombra no seu fogo cresce quando você luta com raiva. Precisamos expulsá-la.', { mood: 'think' }],
        ['say', 'H', 'E como se expulsa uma sombra?', { mood: 'calm' }],
        ['say', 'O', 'Rápido. Antes que ela perceba. Você tem cinquenta segundos para me vencer.', { mood: 'ready' }],
        ['say', 'H', 'Cinquenta? Eu preciso de dez!', { mood: 'happy' }],
      ],
      reveal: 'DESAFIO: vença Nayara em 50 segundos.',
      taunts: ['Dez segundos, gelo!', 'Mostre, então.'],
      post: [
        ['fx', 'smoke', { on: 'H', color: 'rgba(40,0,70,1)', n: 24 }], ['fx', 'flash'],
        ['actor', 'S', 'ragnar', 1500, { facing: -1, shadow: true, alpha: 0, label: 'SOMBRA DE RAGNAR' }], ['appear', 'S'],
        ['say', 'S', 'Você me expulsou... mas eu tenho a sua força agora.', { mood: 'angry' }],
        ['say', 'H', 'Ela saiu de mim e virou uma cópia!', { mood: 'shock' }],
        ['dash', 'S', 2100],
      ],
      hook: 'A sombra de Ragnar fugiu para o subterrâneo. Nayara vai atrás dela.' },

    { n: 10, act: ACTS[1], title: 'Sombra de Fogo', hero: 'nayara', opp: 'ragnar', oppShadow: true, oppLabel: 'SOMBRA DE RAGNAR', stage: 4, weather: 'ash', dark: 0.25,
      intro: [
        ['actor', 'O', 'ragnar', OX, { facing: -1, shadow: true, label: 'SOMBRA DE RAGNAR' }],
        ['fx', 'aura', { on: 'O', color: '#7a2aff', dur: 120 }],
        ['say', 'O', 'Fogo escuro não derrete, guardiã. Ele CONSOME.', { mood: 'power' }],
        ['say', 'H', 'Você não é o Ragnar. É só o que sobrou da raiva dele.', { mood: 'calm' }],
        ['say', 'O', 'E raiva é tudo o que eu preciso!', { mood: 'angry' }],
      ],
      reveal: 'Sombra de Ragnar — cópia do Rei Sombra.',
      taunts: ['Inverno para a sua chama!', 'Vou queimar até o seu gelo!'],
      post: [
        ['fx', 'burst', { on: 'O', color: '#9be8ff' }], ['vanish', 'O'],
        ['actor', 'R', 'ragnar', 1800, { facing: -1 }], ['walk', 'R', 1250, { run: true, wait: true }],
        ['say', 'R', 'Nayara! Você acabou com aquilo sozinha?', { mood: 'shock' }],
        ['say', 'H', 'Sua chama está limpa agora. Não a perca de novo.', { mood: 'happy' }],
        ['say', 'R', 'Eu te devo uma. Um chá quente, talvez.', { mood: 'happy' }],
      ],
      hook: 'As sombras copiam quem derrotam. A Roda precisa treinar — e rápido.' },

    { n: 11, act: ACTS[1], title: 'A Aliança', hero: 'caua', opp: 'kairo', stage: 3, weather: 'petals',
      intro: [
        ['actor', 'O', 'kairo', OX, { facing: -1 }], ['actor', 'R', 'rosa', 1500, { facing: -1 }], ['actor', 'G', 'golem', 1700, { facing: -1 }],
        ['cam', 'wide'],
        ['say', 'R', 'Situação: as sombras copiam cada golpe que veem. Precisamos de golpes que elas não conhecem.', { mood: 'think' }],
        ['say', 'H', 'Então ninguém luta igual duas vezes. Kairo, joga comigo. Sem regras de clã.', { mood: 'happy' }],
        ['say', 'O', 'Treino de verdade, mestre? Não vou pegar leve.', { mood: 'ready' }],
        ['say', 'H', 'Se pegar leve, a roda te come!', { mood: 'happy' }],
      ],
      reveal: 'Treino: Kairo, o Punho das Sombras.',
      taunts: ['Ginga, ninja!', 'Mostra o que a roda ensina.'],
      post: [
        ['say', 'O', 'Nunca vi um corpo se mover assim. Até a minha sombra ficou confusa.', { mood: 'happy' }],
        ['say', 'H', 'É a ginga. Ela não tem forma. Não dá pra copiar o que não para.', { mood: 'happy' }],
        ['fx', 'lightning', { x: 1300 }], ['fx', 'sfx', { name: 'heartbeat' }],
        ['actor', 'A', 'akuma', 2000, { facing: -1 }], ['walk', 'A', 1500, { wait: true }],
        ['say', 'A', 'Encontrei o rastro do meu mestre. Ele está no templo. Eu vou sozinho.', { mood: 'think' }],
      ],
      hook: 'No templo, Akuma reencontra o Mestre Ryuzen — ou o que restou dele.' },

    { n: 12, act: ACTS[1], title: 'O Mestre', hero: 'akuma', opp: 'akuma', oppShadow: true, oppLabel: 'MESTRE RYUZEN', stage: 1, weather: 'fog', dark: 0.3,
      intro: [
        ['caption', 'O templo está em silêncio. Até o vento parou.'],
        ['fx', 'portal', { x: OX, r: 130, life: 200 }], ['wait', 30],
        ['actor', 'O', 'akuma', OX, { facing: -1, shadow: true, alpha: 0, label: 'MESTRE RYUZEN' }], ['appear', 'O'],
        ['light', { spot: 'O' }],
        ['say', 'O', 'Akuma. Meu melhor aluno. Você cresceu.', { mood: 'calm' }],
        ['say', 'H', 'Mestre! O senhor... virou sombra?', { mood: 'shock' }],
        ['say', 'O', 'Eu servi ao Rei Sombra para salvar este templo. Fui eu que entreguei o clã de Kairo.', { mood: 'sad' }],
        ['say', 'H', 'Não... não pode ser.', { mood: 'sad' }],
        ['say', 'O', 'Prove que aprendeu algo. Me liberte.', { mood: 'ready' }],
        ['light', { spot: null }],
      ],
      reveal: 'Sombra do Mestre Ryuzen.',
      taunts: ['Perdoe-me, mestre.', 'Não peça perdão. Lute.'],
      post: [
        ['mood', 'O', 'bow'],
        ['say', 'O', 'Bom... O Rei Sombra prometeu me devolver se você se juntar a ele. Não aceite.', { mood: 'sad' }],
        ['fx', 'smoke', { on: 'O', n: 24 }], ['vanish', 'O'],
        ['say', 'H', 'Ele prometeu... me devolver o meu mestre.', { mood: 'think' }],
        ['fx', 'lightning', { x: 1000 }], ['light', { dark: 0.45 }],
        ['actor', 'B', 'boss', 1500, { facing: -1, look: 'akuma', alpha: 0 }], ['appear', 'B'],
        ['say', 'B', 'Basta uma sombra, samurai. A do ninja. E o seu mestre volta.', { mood: 'power' }],
        ['say', 'H', '...', { mood: 'think' }],
      ],
      hook: 'No castelo, a Roda se reúne. Um deles já escolheu um lado.' },

    // ================= ATO III =================
    { n: 13, act: ACTS[2], title: 'Traição', hero: 'kairo', opp: 'akuma', stage: 2, weather: 'rain', dark: 0.2,
      intro: [
        ['actor', 'O', 'akuma', OX, { facing: -1, mood: 'think' }], ['actor', 'C', 'caua', 400, { facing: 1 }],
        ['say', 'H', 'Akuma, você encontrou o seu mestre? O que ele disse?', { mood: 'calm' }],
        ['say', 'O', 'Disse que foi ele quem entregou o seu clã.', { mood: 'sad' }],
        ['say', 'H', 'Então... eu estava certo.', { mood: 'shock' }],
        ['say', 'O', 'E o Rei Sombra me devolve o mestre em troca da sua sombra. Me perdoe, Kairo.', { mood: 'angry' }],
        ['say', 'C', 'Akuma, não! É isso que ele quer!', { mood: 'shock' }],
        ['music', 'tension'],
      ],
      reveal: 'Akuma — o aliado que se voltou.',
      taunts: ['Você me deu a sua palavra!', 'Palavras não trazem mestres de volta.'],
      lossOK: true,
      post: [
        ['mood', 'H', 'down'], ['cam', 'two', { on: 'H', with: 'O' }],
        ['fx', 'portal', { x: 1000, y: 320, r: 160, life: 260 }],
        ['actor', 'B', 'boss', 1000, { facing: -1, look: 'kairo', alpha: 0 }], ['appear', 'B'],
        ['say', 'B', 'Obrigado, samurai. Mesmo vencido, ele já estava cansado o suficiente.', { mood: 'happy' }],
        ['shadowify', 'H'], ['fx', 'shake', { v: 14 }], ['wait', 60],
        ['say', 'O', 'Kairo! Não... você prometeu me devolver o mestre!', { mood: 'shock' }],
        ['say', 'B', 'Eu prometi. Eu menti. Eu sou o Rei Sombra.', { mood: 'happy' }],
        ['vanish', 'B'], ['vanish', 'H'], ['fx', 'closeportals'], ['music', 'sad'],
        ['mood', 'O', 'sad'], ['cam', 'close', { on: 'O' }], ['wait', 70],
      ],
      hook: 'A sombra de Kairo foi levada. E Akuma ficou sozinho na chuva.' },

    { n: 14, act: ACTS[2], title: 'Sem Sombra', hero: 'vex', opp: 'akuma', stage: 2, weather: 'rain', dark: 0.15,
      intro: [
        ['actor', 'O', 'akuma', OX, { facing: 1, mood: 'sad' }],
        ['say', 'H', 'TRAIDOR! O Kairo virou sombra por sua causa!', { mood: 'angry' }],
        ['face', 'O', 'H'], ['say', 'O', 'Eu sei. Eu mereço cada raio que você tem.', { mood: 'sad' }],
        ['say', 'H', 'Então aguenta todos!', { mood: 'power' }], ['fx', 'aura', { on: 'H', color: '#7ad0ff', dur: 80 }],
      ],
      reveal: 'Akuma — o traidor.',
      taunts: ['Isso é pelo Kairo!', 'Faça o que precisa fazer.'],
      post: [
        ['mood', 'O', 'bow'],
        ['say', 'O', 'Eu não vou fugir. Vou trazer o Kairo de volta, nem que custe a minha própria sombra.', { mood: 'sad', gesture: 'bow' }],
        ['say', 'H', 'Palavras de novo, samurai?', { mood: 'angry' }],
        ['say', 'O', 'Desta vez, com a lâmina na sua frente. Vigie-me, se quiser.', { mood: 'calm' }],
        ['say', 'H', '...Eu vou vigiar. De perto.', { mood: 'think' }],
      ],
      hook: 'Na cidade, os recrutas perdidos começam a voltar — como sombras.' },

    { n: 15, act: ACTS[2], title: 'Furacão', hero: 'rosa', opp: 'kairo', oppShadow: true, oppLabel: 'SOMBRA DE KAIRO', stage: 0, weather: 'rain', dark: 0.3,
      intro: [
        ['caption', 'Cidade baixa. Dezenas de sombras andam pelos telhados, em formação.'],
        ['say', 'H', 'São os meus recrutas... marchando para o Rei Sombra.', { mood: 'sad' }],
        ['actor', 'O', 'kairo', 1800, { facing: -1, shadow: true, label: 'SOMBRA DE KAIRO' }],
        ['jump', 'O', OX, { h: 300 }], ['fx', 'shockwave', { on: 'O', color: '#8b3aff' }],
        ['say', 'O', 'Comandante. Eu conheço todos os seus golpes agora.', { mood: 'angry' }],
        ['say', 'H', 'Kairo, você está aí dentro? Tropa, ninguém fica para trás!', { mood: 'angry' }],
      ],
      reveal: 'Sombra de Kairo.',
      taunts: ['Volta pra tropa, soldado!', 'Eu não tenho mais tropa.'],
      post: [
        ['mood', 'O', 'down'], ['wait', 30],
        ['say', 'O', 'Comandante... o troféu... não é prêmio. É uma jaula.', { mood: 'sad' }],
        ['say', 'H', 'Kairo! Fala comigo, soldado!', { mood: 'shock' }],
        ['vanish', 'O'],
        ['say', 'H', 'Ele ainda está lá dentro. Ainda dá para salvar.', { mood: 'power' }],
      ],
      hook: 'Na floresta, o Golem vai atrás da verdade sobre o troféu.' },

    { n: 16, act: ACTS[2], title: 'A Verdade do Troféu', hero: 'golem', opp: 'nayara', oppShadow: true, oppLabel: 'SOMBRA DE NAYARA', stage: 3, weather: 'fog', dark: 0.2,
      intro: [
        ['say', 'H', 'O TROFÉU. EU GUARDEI O TROFÉU. EU SEI O QUE TEM DENTRO.', { mood: 'think' }],
        ['actor', 'N', 'nayara', 400, { facing: 1 }],
        ['say', 'N', 'Golem? O que tem dentro do troféu?', { mood: 'think' }],
        ['say', 'H', 'TODAS AS SOMBRAS. O DESEJO É MENTIRA. O VENCEDOR VIRA... A PRÓXIMA PRISÃO.', { mood: 'sad' }],
        ['say', 'N', 'Então quem ganhar o torneio alimenta o Rei Sombra para sempre!', { mood: 'shock' }],
        ['fx', 'portal', { x: OX, r: 120, life: 160 }], ['actor', 'O', 'nayara', OX, { facing: -1, shadow: true, alpha: 0, label: 'SOMBRA DE NAYARA' }], ['appear', 'O'],
        ['say', 'O', 'O guardião fala demais. Pedra quebra com frio.', { mood: 'angry' }],
        ['say', 'N', 'Ela tem os meus golpes... de antes da trégua!', { mood: 'shock' }],
      ],
      reveal: 'Sombra de Nayara.',
      taunts: ['PEDRA NÃO ESQUECE MAIS.', 'Congele e se parta.'],
      post: [
        ['fx', 'burst', { on: 'O', color: '#9be8ff' }], ['vanish', 'O'],
        ['say', 'N', 'Precisamos contar para todos. Não vamos ganhar o torneio. Vamos quebrar o troféu.', { mood: 'power' }],
        ['say', 'H', 'O TROFÉU FICA NO SUBTERRÂNEO. GUARDADO PELA CHAMA DE RAGNAR.', { mood: 'think' }],
      ],
      hook: 'No subterrâneo, Akuma pede a Ragnar algo que custa caro: confiança.' },

    { n: 17, act: ACTS[2], title: 'Redenção', hero: 'akuma', opp: 'ragnar', stage: 4, weather: 'embers',
      intro: [
        ['actor', 'O', 'ragnar', OX, { facing: -1, mood: 'angry' }],
        ['say', 'O', 'O samurai traidor no MEU ringue. Saia antes que eu te queime.', { mood: 'angry' }],
        ['say', 'H', 'Preciso chegar ao troféu. É lá que a sombra do Kairo está presa.', { mood: 'calm' }],
        ['say', 'O', 'E por que eu confiaria em você?', { mood: 'angry' }],
        ['say', 'H', 'Não confie. Lute. Se eu vencer sem usar a lâmina por trás, me deixe passar.', { mood: 'ready' }],
      ],
      reveal: 'Ragnar — o guardião da chama.',
      taunts: ['Pela redenção.', 'Prove com fogo!'],
      post: [
        ['say', 'O', 'Você podia ter me acertado pelas costas. Não acertou.', { mood: 'think' }],
        ['say', 'H', 'Nunca mais.', { mood: 'calm', gesture: 'bow' }],
        ['say', 'O', 'Então passe. E traga aquele ninja de volta inteiro.', { mood: 'calm', gesture: 'nod' }],
        ['fx', 'explosion', { x: 1500, color: '#ff8a2a' }], ['fx', 'sfx', { name: 'boom' }],
      ],
      hook: 'Enquanto isso, a sombra de Vex dança na praça vazia — no ritmo do berimbau.' },

    { n: 18, act: ACTS[2], title: 'A Roda Final', hero: 'caua', opp: 'vex', oppShadow: true, oppLabel: 'SOMBRA DE VEX', stage: 0, weather: 'rain', dark: 0.25,
      intro: [
        ['actor', 'O', 'vex', OX, { facing: -1, shadow: true, label: 'SOMBRA DE VEX' }],
        ['actor', 'V', 'vex', 400, { facing: 1 }],
        ['say', 'V', 'Ela tem a minha cara... e os meus raios, só que pretos.', { mood: 'shock' }],
        ['say', 'H', 'Deixa comigo. Sombra não ginga. Vou mostrar.', { mood: 'happy' }],
        ['fx', 'sfx', { name: 'berimbau' }], ['mood', 'H', 'power'],
        ['say', 'O', 'Eu copio tudo, capoeirista.', { mood: 'angry' }],
        ['say', 'H', 'Copia isso, então.', { mood: 'happy' }],
      ],
      reveal: 'Sombra de Vex.',
      taunts: ['Iê, volta do mundo!', 'Eu copio tudo.'],
      post: [
        ['fx', 'burst', { on: 'O', color: '#ffd34d' }], ['vanish', 'O'],
        ['say', 'V', 'Ela não conseguia prever um movimento seu!', { mood: 'happy' }],
        ['say', 'H', 'A ginga não tem forma. E o Kairo aprendeu ela no treino.', { mood: 'think' }],
        ['say', 'V', 'Então... a sombra dele também aprendeu. Ele pode lutar por dentro!', { mood: 'shock' }],
      ],
      hook: 'No templo, Kairo acorda num lugar sem luz — de frente para si mesmo.' },

    // ================= ATO IV =================
    { n: 19, act: ACTS[3], title: 'Despertar', hero: 'kairo', opp: 'kairo', oppShadow: true, oppLabel: 'SOMBRA DE KAIRO', stage: 1, weather: 'fog', dark: 0.55,
      intro: [
        ['caption', 'Dentro do troféu. Um templo de memória, sem céu e sem chão.'],
        ['light', { spot: 'H' }], ['mood', 'H', 'down'], ['wait', 40], ['rise', 'H', { mood: 'think' }],
        ['say', 'H', 'Onde eu... Este é o templo do Akuma. Mas está tudo escuro.', { mood: 'think' }],
        ['actor', 'O', 'kairo', OX, { facing: -1, shadow: true, alpha: 0, label: 'SOMBRA DE KAIRO' }], ['appear', 'O'],
        ['say', 'O', 'Eu sou o que você deixou para trás. A raiva. A vingança.', { mood: 'angry' }],
        ['say', 'H', 'Então eu te pego de volta. Mas do meu jeito.', { mood: 'ready' }],
        ['fx', 'sfx', { name: 'berimbau' }],
        ['caption', 'Lá fora, muito longe, um berimbau tocava.'],
      ],
      reveal: 'Sombra de Kairo — o espelho.',
      taunts: ['Você é parte de mim. Volta!', 'Eu sou o que restou.'],
      post: [
        ['restore', 'O'], ['wait', 30], ['vanish', 'O', { color: 'rgba(255,255,255,1)' }],
        ['fx', 'flash', { v: 1 }], ['light', { dark: 0, spot: null }], ['music', 'story'],
        ['say', 'H', 'Eu sinto... o meu clã. Eles estão aqui, todos. Eu consigo abrir isso por dentro!', { mood: 'power' }],
        ['fx', 'aura', { on: 'H', color: '#c07bff', dur: 120 }],
      ],
      hook: 'Do lado de fora, os portões do castelo se abrem. A Roda marcha para a batalha final.' },

    { n: 20, act: ACTS[3], title: 'Os Portões', hero: 'ragnar', opp: 'golem', oppShadow: true, oppLabel: 'SOMBRA DO GOLEM', stage: 2, weather: 'rain', dark: 0.2,
      intro: [
        ['actor', 'N', 'nayara', 520, { facing: 1 }], ['actor', 'C', 'caua', 360, { facing: 1 }], ['actor', 'G', 'golem', 200, { facing: 1 }],
        ['cam', 'wide'],
        ['say', 'H', 'Os portões do castelo. Estão guardados por...', { mood: 'think' }],
        ['actor', 'O', 'golem', 1800, { facing: -1, shadow: true, label: 'SOMBRA DO GOLEM' }],
        ['fx', 'quake', { x: 1500 }], ['walk', 'O', OX, { wait: true }],
        ['say', 'G', 'EU. A SOMBRA QUE O REI TIROU DE MIM.', { mood: 'sad' }],
        ['say', 'H', 'Grandão, deixa essa comigo. Vai abrir caminho com os outros.', { mood: 'power' }],
        ['fx', 'aura', { on: 'H', color: '#ff8a2a', dur: 80 }],
      ],
      reveal: 'Sombra do Golem.',
      taunts: ['Pedra derrete, sabia?', 'ESMAGAR.'],
      post: [
        ['fx', 'explosion', { on: 'O', color: '#ff8a2a' }], ['vanish', 'O'],
        ['say', 'H', 'Portões abertos! Vamos, Roda!', { mood: 'happy' }],
        ['walk', 'C', 1300], ['walk', 'N', 1400], ['walk', 'G', 1200, { wait: true }],
      ],
      hook: 'No salão do trono, o Rei Sombra espera. E Akuma chegou primeiro.' },

    { n: 21, act: ACTS[3], title: 'O Rei Sombra', hero: 'akuma', opp: 'akuma', oppBoss: true, stage: 2, weather: 'ash', dark: 0.35, music: 'boss',
      intro: [
        ['fx', 'portal', { x: OX, y: 300, r: 190, life: 600 }],
        ['actor', 'O', 'boss', OX, { facing: -1, look: 'akuma', alpha: 0 }], ['appear', 'O'], ['music', 'boss'],
        ['say', 'O', 'O samurai que vendeu o amigo. Veio pegar o seu prêmio?', { mood: 'happy' }],
        ['say', 'H', 'Vim pagar a minha dívida. Devolva o Kairo e o Mestre Ryuzen.', { mood: 'angry' }],
        ['say', 'O', 'Eu já sou você, samurai. Como vai vencer a si mesmo?', { mood: 'power' }],
        ['say', 'H', 'Do jeito que o meu mestre ensinou: sem medo de perder.', { mood: 'ready' }],
      ],
      reveal: 'CHEFE: Rei Sombra.',
      taunts: ['Pelo Kairo. Pelo mestre.', 'Eu me torno aquilo que derroto.'],
      post: [
        ['fx', 'shake', { v: 20 }], ['fx', 'flash'], ['mood', 'O', 'shock'],
        ['say', 'O', 'Impossível... uma sombra está me rasgando POR DENTRO!', { mood: 'shock' }],
        ['fx', 'burst', { on: 'O', color: '#c07bff', n: 40 }],
        ['actor', 'K', 'kairo', 1350, { facing: -1, alpha: 0 }], ['appear', 'K', { color: 'rgba(255,255,255,1)' }],
        ['say', 'K', 'Eu disse que viria buscar cada um de vocês de volta.', { mood: 'power' }],
        ['say', 'H', 'Kairo! Me perdoe...', { mood: 'sad', gesture: 'bow' }],
        ['say', 'K', 'Depois. Agora, ele está mudando de forma.', { mood: 'ready' }],
        ['vanish', 'O'], ['fx', 'quake', { x: 1000, v: 24 }], ['music', 'tension'],
      ],
      hook: 'O Rei Sombra abandona as cópias e revela a sua forma verdadeira.' },

    { n: 22, act: ACTS[3], title: 'Forma Verdadeira', hero: 'kairo', opp: 'golem', oppBoss: true, oppLabel: 'REI SOMBRA — FORMA VERDADEIRA', hpMul: 1.6, stage: 2, weather: 'ash', dark: 0.4, music: 'boss',
      intro: [
        ['actor', 'A', 'akuma', 520, { facing: 1 }], ['actor', 'C', 'caua', 340, { facing: 1 }], ['actor', 'V', 'vex', 180, { facing: 1 }],
        ['fx', 'portal', { x: 1300, y: 260, r: 240, life: 900 }], ['fx', 'lightning', { x: 1300 }],
        ['actor', 'O', 'boss', 1300, { facing: -1, look: 'golem', alpha: 0, scale: 1.18, label: 'REI SOMBRA' }], ['appear', 'O'],
        ['cam', 'up', { on: 'O', dur: 60, wait: true }], ['music', 'boss'],
        ['say', 'O', 'CHEGA DE MÁSCARAS. EU SOU TODAS AS SOMBRAS QUE ENGOLI.', { mood: 'power' }],
        ['say', 'H', 'E eu sou todos que você tentou apagar.', { mood: 'ready' }],
        ['say', 'C', 'A roda tá formada, Kairo! A gente segura as sombras menores!', { mood: 'happy' }],
        ['say', 'A', 'Vá. Desta vez eu cuido das suas costas.', { mood: 'calm', gesture: 'nod' }],
        ['walk', 'H', 960, { wait: true }],
      ],
      reveal: 'CHEFE FINAL: Rei Sombra, forma verdadeira.',
      taunts: ['PUNHO DAS SOMBRAS!', 'VOCÊ SERÁ A MINHA ÚLTIMA SOMBRA.'],
      post: [
        ['fx', 'shake', { v: 26 }], ['fx', 'explosion', { on: 'O', color: '#c07bff', scale: 2 }], ['fx', 'flash', { v: 1 }],
        ['vanish', 'O'], ['fx', 'closeportals'], ['wait', 50],
      ],
      hook: '' },
  ];

  // ---------- cenas especiais: abertura e epílogo ----------
  const PROLOGUE = [
    ['bg', 2, { weather: 'rain', dark: 0.5 }],
    ['cam', 'establish', { x: 500, x1: 1300, dur: 260 }], ['fade', 'in'], ['music', 'story'],
    ['caption', 'Há mil anos, os mundos viviam separados por muralhas invisíveis.'],
    ['fx', 'lightning', { x: 1000 }], ['fx', 'portal', { x: 1000, y: 320, r: 180, life: 500 }],
    ['actor', 'B', 'boss', 1000, { facing: -1, look: 'kairo', alpha: 0 }], ['appear', 'B'], ['light', { spot: 'B' }],
    ['cam', 'low', { on: 'B', dur: 60, wait: true }],
    ['caption', 'Até que um ser feito de sombras aprendeu a rasgar essas muralhas — e a copiar qualquer guerreiro que derrota.'],
    ['say', 'B', 'Os mais fortes de todos os mundos. Eu vou colecionar cada um.', { mood: 'power' }],
    ['title', 'O Grande Torneio', 'Street Champions'],
    ['vanish', 'B'], ['fx', 'closeportals'], ['light', { dark: 0, spot: null }], ['wait', 160],
    ['clear'],
    // apresentação individual dos lutadores em suas terras
    ...present('kairo', 0, 'rain', 'Kairo, o Punho das Sombras. O clã inteiro virou sombra numa noite.'),
    ...present('vex', 0, null, 'Vex, a Tempestade. Os raios da cidade começaram a cair escuros.'),
    ...present('nayara', 3, 'snow', 'Nayara, a Guerreira Glacial. O gelo eterno derrete de dentro para fora.'),
    ...present('ragnar', 4, 'embers', 'Ragnar, o Punho de Fogo. A sua chama começou a sair preta.'),
    ...present('akuma', 1, 'petals', 'Akuma, o Samurai Perdido. O seu mestre sumiu num portal escuro.'),
    ...present('golem', 3, 'fog', 'Golem, o Destruidor. Uma voz escura dá ordens dentro da pedra.'),
    ...present('rosa', 0, null, 'Comandante Rosa. Metade da tropa sumiu, deixando só sombras no chão.'),
    ...present('caua', 0, null, 'Mestre Cauã. O berimbau silenciou e os alunos da roda desapareceram.'),
    ['caption', 'Todos receberam o mesmo convite. O prêmio: um desejo sem limites. O preço da derrota: virar sombra para sempre.'],
  ];
  function present(id, stage, weather, text) {
    return [
      ['clear'], ['bg', stage, { weather, dark: 0 }], ['actor', 'P', id, 950, { facing: 1, mood: 'ready' }],
      ['cam', 'feet', { on: 'P', cut: true }], ['cam', 'close', { on: 'P', dur: 70 }],
      ['fx', 'burst', { on: 'P' }], ['mood', 'P', 'power'], ['wait', 30],
      ['cam', 'medium', { on: 'P', dur: 30 }], ['caption', text], ['mood', 'P', 'happy'], ['wait', 30],
    ];
  }

  const EPILOGUE = [
    ['bg', 1, { weather: 'petals' }], ['fade', 'in'], ['music', 'ending'],
    ['actor', 'K', 'kairo', 700, { facing: 1 }], ['actor', 'A', 'akuma', 1150, { facing: -1 }],
    ['cam', 'establish', { x: 600, x1: 950, dur: 200 }],
    ['caption', 'O troféu se partiu em mil pedaços. E de cada pedaço saiu uma sombra que voltou a ter rosto.'],
    ['fx', 'sparks', { x: 950, y: 350, color: '#ffffff', n: 40 }], ['fx', 'flash'],
    ['actor', 'M', 'akuma', 1500, { facing: -1, alpha: 0, label: 'MESTRE RYUZEN' }], ['appear', 'M', { color: 'rgba(255,255,255,1)' }],
    ['walk', 'M', 1350, { wait: true }],
    ['say', 'M', 'Kairo. Eu entreguei o seu clã por medo. Nenhuma palavra paga isso.', { mood: 'sad', gesture: 'bow' }],
    ['say', 'K', 'Eles estão livres. O senhor também. Isso é o que importa agora.', { mood: 'calm' }],
    ['say', 'A', 'Mestre... bem-vindo de volta.', { mood: 'happy', gesture: 'bow' }],
    ['clear'], ['bg', 0, {}],
    ['actor', 'C', 'caua', 600, { facing: 1, mood: 'happy' }], ['actor', 'R', 'rosa', 860, { facing: -1, mood: 'happy' }],
    ['actor', 'V', 'vex', 1120, { facing: -1 }], ['actor', 'G', 'golem', 1380, { facing: -1 }],
    ['cam', 'wide'], ['fx', 'sfx', { name: 'berimbau' }],
    ['say', 'R', 'Tropa completa. Ninguém ficou para trás.', { mood: 'happy' }],
    ['say', 'C', 'E a roda tá cheia de novo. Quem quiser jogar, entra!', { mood: 'happy' }],
    ['say', 'G', 'EU VOLTO PARA A MONTANHA. MAS A RODA... É MINHA MONTANHA TAMBÉM.', { mood: 'happy' }],
    ['clear'], ['bg', 3, { weather: 'snow' }],
    ['actor', 'N', 'nayara', 800, { facing: 1 }], ['actor', 'F', 'ragnar', 1100, { facing: -1 }], ['cam', 'two', { on: 'N', with: 'F' }],
    ['say', 'F', 'Então... aquele chá quente ainda está de pé?', { mood: 'happy' }],
    ['say', 'N', 'Só se você não derreter a xícara.', { mood: 'happy' }],
    ['clear'], ['bg', 0, { weather: 'rain' }], ['actor', 'K', 'kairo', 950, { facing: 1 }],
    ['cam', 'low', { on: 'K' }],
    ['caption', 'Kairo usou o desejo para que nenhuma sombra pudesse ser roubada outra vez.'],
    ['title', 'Fim', 'Street Champions · O Grande Torneio'], ['wait', 160],
  ];

  // monta as cenas de antes e depois da luta de um capítulo
  function preScene(ch) {
    const s = [...open(ch), ...ch.intro];
    if (!s.some((c) => c[0] === 'actor' && c[1] === 'O')) s.push(['actor', 'O', ch.opp, OX, { facing: -1 }]);
    s.push(['face', 'H', 'O'], ...reveal('O', ch.reveal), ['fx', 'flash', { color: '#fff', v: 0.6 }]);
    return s;
  }
  function postScene(ch) {
    const s = [['bg', ch.stage, { weather: ch.weather, dark: ch.dark || 0 }],
      ['actor', 'H', ch.hero, HX, { facing: 1, mood: 'happy' }],
      ['actor', 'O', ch.oppBoss ? 'boss' : ch.opp, OX, { facing: -1, mood: 'down', shadow: ch.oppShadow, look: ch.oppBoss ? ch.opp : undefined, label: ch.oppLabel, scale: ch.n === 22 ? 1.18 : 1 }],
      ['cam', 'two', { on: 'H', with: 'O', cut: true }], ['fade', 'in'], ...ch.post];
    // coadjuvantes que a cena pós-luta usa e que só foram criados antes da luta: entram no mesmo lugar
    const made = new Set(s.filter((c) => c[0] === 'actor').map((c) => c[1])), cast = [];
    for (const c of ch.post) {
      if (c[0] === 'actor' || made.has(c[1])) continue;
      const def = ch.intro.find((x) => x[0] === 'actor' && x[1] === c[1]);
      if (def) { cast.push(def); made.add(c[1]); }
    }
    s.splice(3, 0, ...cast);
    if (ch.hook) s.push(...hook(ch.hook));
    return s;
  }

  // ---------- fluxo da campanha ----------
  const prog = () => {
    const P = SC.Save.progress;
    if (!P.campaign) P.campaign = { chapter: 0, done: [], seenPrologue: false };
    return P.campaign;
  };
  const CAMP = SC.Campaign = {
    CH, PROLOGUE, EPILOGUE, preScene, postScene, prog,
    start() {
      const p = prog();
      if (!p.seenPrologue) { this.prologue(() => this.next()); return; }
      this.next();
    },
    prologue(then) {
      const p = prog();
      SC.Cutscene.play(PROLOGUE, { stage: 2, music: 'story', onDone: () => { p.seenPrologue = true; SC.Save.save(); then(); } });
    },
    next() { const p = prog(); if (p.chapter >= CH.length) SC.Menus.campaignMenu(); else this.chapter(p.chapter); },
    chapter(i) {
      const ch = CH[i];
      SC.Save.data.session = { mode: 'campaign', chapter: i }; SC.Save.save();
      SC.Cutscene.play(preScene(ch), { stage: ch.stage, music: ch.music || 'story', onDone: () => this.fight(i) });
    },
    fight(i) {
      const ch = CH[i], diff = SC.Save.settings.difficulty;
      const ai = ch.oppBoss ? 'boss' : i >= 12 ? (diff === 'easy' ? 'normal' : 'hard') : diff;
      const cfg = {
        mode: 'story', p1: { id: ch.hero }, stage: ch.stage, label: `CAPÍTULO ${ch.n} · ${ch.title.toUpperCase()}`,
        p2: { id: ch.opp, ai, boss: !!ch.oppBoss, shadow: !!ch.oppShadow, label: ch.oppLabel, hpMul: ch.hpMul || (ch.oppBoss ? 1.3 : 1), dmgMul: ch.oppBoss ? 1.1 : 1 },
        timeLimit: ch.time, music: ch.music, taunts: ch.taunts,
      };
      cfg.onEnd = (res) => {
        SC.Game.quitMatch();
        if (res.humanWon || ch.lossOK) this.after(i, res);
        else SC.Menus.results(res, [['TENTAR DE NOVO', () => this.fight(i), 'primary'], ['VER A CENA DE NOVO', () => this.chapter(i)], ['MENU', () => SC.Menus.main(), 'back']],
          ch.time ? `<p>DESAFIO: vença antes que o tempo acabe (${ch.time} s).</p>` : '');
      };
      SC.Menus.fight(cfg);
    },
    after(i, res) {
      const ch = CH[i], p = prog();
      if (!p.done.includes(ch.n)) p.done.push(ch.n);
      p.chapter = Math.max(p.chapter, i + 1);
      SC.Save.data.session = p.chapter < CH.length ? { mode: 'campaign', chapter: p.chapter } : null;
      SC.Save.save();
      SC.Cutscene.play(postScene(ch), { stage: ch.stage, music: ch.music === 'boss' ? 'tension' : 'story', onDone: () => {
        if (i === CH.length - 1) SC.Cutscene.play(EPILOGUE, { stage: 1, music: 'ending', onDone: () => SC.Menus.campaignEnd() });
        else SC.Menus.chapterDone(ch, res, () => this.chapter(i + 1));
      } });
    },
  };
})(window.SC);
