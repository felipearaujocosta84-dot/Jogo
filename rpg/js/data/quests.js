// MISSOES — Capitulo 1: "A Sombra sobre Aurora" (Vale de Aurora)
// Meta do projeto: 70 missoes (15 principais, 20 secundarias, 15 exploracao, 10 NPC, 10 especiais).
// Esta versao implementa 21 missoes JOGAVEIS. As demais entram com as proximas regioes (ver README).
//
// Formato de dialogo: lista de entradas
//   'texto'                         fala do NPC dono da conversa
//   { s: 'player'|'npcId', t: '' }  fala de outro personagem
//   { c: [{ t, req?, a?, go? }] }   escolhas (req = condicao; a = acoes; go = falas seguintes)
//   { if: cond, t / go }            so aparece se a condicao for verdadeira
//   { a: [acoes] }                  acoes silenciosas
// Acoes: accept, decline, rel npc n, flag k v, give item n, take item n, gold n, xp n, spawn grupo, heal
// Um NPC pode ser [principal, alternativo]: se o principal for o personagem do jogador, usa o alternativo.
RPG.QUEST_CATS = { main: 'História Principal', side: 'Secundária', explore: 'Exploração', npc: 'Personagens', special: 'Desafio' };
RPG.QUEST_TARGET = { main: 15, side: 20, explore: 15, npc: 10, special: 10 };

RPG.QUESTS = {
  // ======================= HISTORIA PRINCIPAL =======================
  m01: { cat: 'main', title: 'O Despertar na Vila', giver: 'barnabe', auto: true,
    summary: 'Você acordou em Vila Trigal sem lembranças. O Ancião Barnabé quer conversar.',
    steps: [
      { desc: 'Fale com o Ancião Barnabé perto do poço da Vila Trigal.', obj: [{ type: 'talk', npc: 'barnabe', dialog: [
        'Ah, finalmente de pé! Três dias dormindo, {player}. Até as galinhas ficaram preocupadas.',
        { s: 'player', t: 'Onde... onde eu estou?' },
        'Vila Trigal, no Vale de Aurora. Joaquim te encontrou na margem do rio, logo depois que uma estrela caiu do céu. Brilhava como você.',
        { c: [
          { t: 'Uma estrela? Isso é sério?', go: ['Sério como a minha dor nas costas. Coisas estranhas andam acontecendo no Vale. Lobos sombrios, cristais escuros na floresta...'] },
          { t: 'Não me lembro de nada.', go: ['Memórias são como trigo: às vezes demoram pra brotar. Enquanto isso, viva novas.'] },
        ] },
        'Leve esta carta ao Capitão Victor, em Aurélia, ao norte pela estrada. Ela precisa saber dos lobos. E você precisa de um rumo.',
        'Tome, duas poções. Não beba as duas de uma vez, a última pessoa que fez isso cantou ópera por uma semana.',
        { a: [['give', 'pocao_vida', 2], ['give', 'espada_madeira', 1], ['give', 'roupa_viagem', 1]] },
      ] }] },
      { desc: 'Siga a estrada ao norte até Aurélia.', obj: [{ type: 'reach', loc: 'aurelia' }] },
      { desc: 'Entregue a carta ao Capitão Victor (campo de treino de manhã, praça à tarde, portão leste à noite).', obj: [{ type: 'talk', npc: 'victor', dialog: [
        'Uma carta do Barnabé? *lê* ...Lobos sombrios na Ponte Velha. Eu sabia.',
        'E você é o(a) famoso(a) "caído(a) da estrela". Tem cara de quem segura uma espada pelo lado certo. Mais ou menos.',
        { c: [
          { t: 'Posso ajudar com os lobos.', a: [['rel', 'victor', 1]], go: ['Gosto da atitude. Não morra, papelada de óbito é chata.'] },
          { t: 'Eu só vim entregar a carta.', go: ['Entregou. Agora, já que está aqui... a guarda está com poucos homens. Ajude e será pago.'] },
        ] },
      ] }] },
    ],
    rewards: { xp: 60, gold: 30 }, next: 'm02' },

  m02: { cat: 'main', title: 'Uivos na Ponte Velha', giver: 'victor', auto: true,
    summary: 'Lobos sombrios tomaram a Ponte Velha, a oeste de Aurélia. Um alfa com uma cicatriz lidera a matilha.',
    steps: [
      { desc: 'Derrote os Lobos Sombrios perto da Ponte Velha (oeste).', obj: [{ type: 'kill', enemy: 'lobo', n: 4, spawn: { group: 'lobos_ponte' } }] },
      { desc: 'O uivo do alfa ecoa... Derrote o Lobo Alfa Cicatriz!', obj: [{ type: 'kill', enemy: 'lobo_alfa', n: 1, spawn: { group: 'alfa_ponte' } }] },
      { desc: 'Volte e informe o Capitão Victor.', obj: [{ type: 'talk', npc: 'victor', dialog: [
        'Você derrubou o Cicatriz?! Esse lobo mordeu três dos meus guardas e um cavalo muito ofendido.',
        'Mas tem algo errado. Os olhos dele... brilhavam roxo. Lobos não brilham.',
        'Fique com esta espada de ferro. Você mereceu. E vá falar com o Mestre Merlin no castelo. Ele entende de coisas que brilham.',
      ] }] },
    ],
    rewards: { xp: 140, gold: 60, items: [['espada_ferro', 1]] }, next: 'm03' },

  m03: { cat: 'main', title: 'Sussurros de Elúvia', giver: 'merlin', auto: true,
    summary: 'O estudioso real suspeita que as Ruínas de Elúvia guardam a origem da corrupção.',
    steps: [
      { desc: 'Fale com o Mestre Merlin no Salão do Trono (castelo, norte da cidade; à noite ele vai à taverna).', obj: [{ type: 'talk', npc: 'merlin', dialog: [
        'Olhos roxos? Num lobo?! Fascinante! Quer dizer, terrível! Mas fascinante!',
        'Há três pedras rúnicas nas Ruínas de Elúvia, a oeste da Ponte Velha. Elas registram tudo que acontece ao redor, como um diário de pedra.',
        'Toque nelas e me conte o que viu. Ah, e se algo enorme e musguento se mexer... corra. Para cá. Com anotações.',
      ] }] },
      { desc: 'Examine as três pedras rúnicas nas Ruínas de Elúvia.', obj: [{ type: 'inspect', id: 'runa1', label: 'Pedra rúnica do oeste' }, { type: 'inspect', id: 'runa2', label: 'Pedra rúnica do leste' }, { type: 'inspect', id: 'runa3', label: 'Pedra rúnica do sul' }] },
      { desc: 'Conte ao Mestre Merlin o que você viu.', obj: [{ type: 'talk', npc: 'merlin', dialog: [
        'E então? E então?! Não me deixe nesse suspense, tenho pressão alta!',
        { s: 'player', t: 'As runas mostraram uma figura de manto cinzento enterrando cristais escuros... e o guardião de musgo acordando com olhos roxos.' },
        'Manto cinzento... a Mão Cinzenta? Achei que fosse lenda de taverna!',
        { c: [
          { t: 'Precisamos avisar o rei.', a: [['flag', 'avisou_rei', 1], ['rel', 'merlin', 1]], go: ['Concordo. Mas primeiro, prova. Ninguém acredita em estudioso sem prova. Nem eu.'] },
          { t: 'Vamos manter segredo por enquanto.', a: [['flag', 'segredo_mao', 1]], go: ['Hmm... prudente. Pânico na cidade seria pior que lobos. Que fique entre nós.'] },
        ] },
        'Os cristais devem estar alimentando a corrupção. A Caverna Eco, ao norte, tem veios de cristal. Comece por lá.',
      ] }] },
    ],
    rewards: { xp: 180, gold: 80, items: [['pocao_energia', 2]] }, next: 'm04' },

  m04: { cat: 'main', title: 'Ecos Sombrios', giver: 'merlin', auto: true,
    summary: 'Cristais sombrios cresceram nas profundezas da Caverna Eco. É preciso coletá-los como prova.',
    steps: [
      { desc: 'Entre na Caverna Eco (norte, depois da Árvore Anciã).', obj: [{ type: 'enter', interior: 'cave' }] },
      { desc: 'Colete 3 Cristais Sombrios dentro da caverna.', obj: [{ type: 'collect', item: 'cristal_sombrio', n: 3, spawn: { group: 'morcegos_caverna' } }] },
      { desc: 'Leve os cristais ao Rei Aldric no castelo.', obj: [{ type: 'deliver', npc: 'aldric', item: 'cristal_sombrio', n: 3, dialog: [
        'Então é verdade... Cristais que corrompem a própria terra.',
        { if: { flag: ['avisou_rei', 1] }, t: 'O Merlin me alertou, mas eu não quis acreditar. Perdoe a teimosia de um rei velho.' },
        { if: { flag: ['segredo_mao', 1] }, t: 'Por que ninguém me contou antes? ...Não importa. Agora eu sei.' },
        'Se o guardião das ruínas foi corrompido, ele vai atacar a floresta, depois a vila, depois Aurélia.',
        '{player}, em nome de Aurélia, peço: liberte o Golem de Musgo dessa maldição. Leve este fragmento estelar. Dizem que ele reage à luz que há em você.',
      ] }] },
    ],
    rewards: { xp: 240, gold: 120, items: [['fragmento_estelar', 1], ['elixir', 1]] }, next: 'm05' },

  m05: { cat: 'main', title: 'O Guardião de Musgo', giver: 'aldric', auto: true, req: { level: 4 },
    summary: 'O antigo guardião de Elúvia despertou corrompido. Só derrotando-o a floresta será salva.',
    steps: [
      { desc: 'Vá ao centro das Ruínas de Elúvia (recomendado: nível 5+).', obj: [{ type: 'reach', loc: 'ruinas' }] },
      { desc: 'Derrote o Golem de Musgo!', obj: [{ type: 'kill', enemy: 'golem', n: 1, spawn: { group: 'golem' } }] },
      { desc: 'Volte ao Rei Aldric.', obj: [{ type: 'talk', npc: 'aldric', dialog: [
        'A floresta respirou aliviada. Eu senti daqui, juro. Ou foi o chá.',
        'Mas o Merlin encontrou isto nas ruínas: um broche de prata em forma de mão. A Mão Cinzenta é real.',
        'Ela veio do outro lado dos Montes Cinzentos. Quando a neve derreter, a estrada para o norte se abrirá.',
        '{player}, Aurélia tem uma dívida com você. Descanse. O Vale precisa de você inteiro(a).',
        { a: [['flag', 'cap1_fim', 1], ['flag', 'golem_derrotado', 1]] },
        '— FIM DO CAPÍTULO 1 — O Capítulo 2 (Montes Cinzentos) está em desenvolvimento. Você pode continuar explorando e completando missões!',
      ] }] },
    ],
    rewards: { xp: 520, gold: 300 } },

  // ======================= SECUNDARIAS =======================
  s01: { cat: 'side', title: 'Pão de Cada Dia', giver: 'paulo', req: { quest: 'm01' },
    summary: 'A taverna está sem farinha e o ajudante do Paulo torceu o pé.',
    offer: ['Meu ajudante torceu o pé dançando em cima da mesa. Agora estou sem trigo pra pão!', 'Você pode colher 6 feixes nas plantações da Vila Trigal? Basta interagir com o trigo maduro.'],
    steps: [
      { desc: 'Colha 6 Trigos nas plantações da Vila Trigal.', obj: [{ type: 'collect', item: 'trigo', n: 6 }] },
      { desc: 'Entregue o trigo para Paulo na taverna.', obj: [{ type: 'deliver', npc: 'paulo', item: 'trigo', n: 6, dialog: ['Que cheiro de campo! Amanhã teremos pão. E hoje você janta de graça.', 'Leve alguns pães da fornada de ontem. Ainda estão... macios. Mais ou menos.'] }] },
    ],
    rewards: { xp: 70, gold: 40, items: [['pao', 3]], rel: [['paulo', 1]] } },

  s02: { cat: 'side', title: 'Ferro e Fogo', giver: 'bruno', req: { quest: 'm01' },
    summary: 'Bruno precisa de minério para reacender a forja grande e liberar aprimoramentos.',
    offer: ['Forja grande tá fria. Sem minério, sem fogo. Sem fogo, sem lâmina boa.', 'Traz 4 minérios de ferro da Encosta do Minério, ao norte. Use as rochas com veios laranja.'],
    steps: [
      { desc: 'Minere 4 Minérios de Ferro na Encosta do Minério (norte).', obj: [{ type: 'collect', item: 'minerio_ferro', n: 4 }] },
      { desc: 'Entregue o minério a Bruno na Forja.', obj: [{ type: 'deliver', npc: 'bruno', item: 'minerio_ferro', n: 4, dialog: ['*CLANG* Ouviu isso? É a forja dizendo obrigado.', 'Agora posso APRIMORAR seus equipamentos. Traz material e moedas que eu deixo tudo afiado.', { a: [['flag', 'forja_liberada', 1]] }] }] },
    ],
    rewards: { xp: 90, gold: 50, rel: [['bruno', 1]] } },

  s03: { cat: 'side', title: 'Gelatina na Plantação', giver: 'marta', req: { quest: 'm01' },
    summary: 'Slimes estão devorando o trigo da Marta.',
    offer: ['Slimes! Na MINHA plantação! Eles comem o trigo e deixam tudo grudento!', 'Espanta esses bichos pra mim? E traz um pouco do gel, eu uso pra fazer sabão.'],
    steps: [
      { desc: 'Derrote 6 Slimes nas plantações da vila.', obj: [{ type: 'kill', enemy: 'slime', n: 6, spawn: { group: 'slimes_fazenda' } }] },
      { desc: 'Leve 3 Géis de Slime para a Marta.', obj: [{ type: 'deliver', npc: 'marta', item: 'gel_slime', n: 3, dialog: ['Ah, que alívio! O Sr. Botão, meu espantalho, também agradece. Em silêncio, como sempre.'] }] },
    ],
    rewards: { xp: 100, gold: 45, items: [['pocao_vida', 2]], rel: [['marta', 1]] } },

  s04: { cat: 'side', title: 'Ervas ao Luar', giver: 'helena', req: { quest: 'm01' },
    summary: 'A curandeira precisa de ervas que só podem ser colhidas à noite.',
    offer: ['Estou preparando um elixir para as crianças da vila. Preciso de erva-lua e erva medicinal.', 'A erva-lua só brilha à noite, na floresta ao sul. De dia ela se esconde. Paciência é parte da cura.'],
    steps: [
      { desc: 'Colha 3 Ervas-lua (só à noite, floresta sul) e 3 Ervas Medicinais.', obj: [{ type: 'collect', item: 'erva_lua', n: 3 }, { type: 'collect', item: 'erva', n: 3 }] },
      { desc: 'Entregue as ervas à curandeira Helena (Casa de Cura, de dia).', obj: [{ type: 'deliver', npc: 'helena', item: 'erva_lua', n: 3, take2: ['erva', 3], dialog: ['Perfeitas. Colhidas com cuidado, dá pra sentir.', 'Fique com um elixir. E lembre-se: você também pode descansar.'] }] },
    ],
    rewards: { xp: 110, items: [['elixir', 1]], rel: [['helena', 1]] } },

  s05: { cat: 'side', title: 'Correspondência Extraviada', giver: 'theo', req: { quest: 'm01' },
    summary: 'Theo, o mensageiro, perdeu uma carta lacrada perto do Lago Espelhado.',
    offer: ['Ai, ai, ai. Perdi uma carta! Lacrada! Endereçada só com "S."!', 'Acho que caiu quando fugi de um ganso perto do Lago Espelhado. Margem sul. Me ajuda?'],
    steps: [
      { desc: 'Encontre a carta perdida na margem sul do Lago Espelhado.', obj: [{ type: 'collect', item: 'carta_perdida', n: 1 }] },
      { desc: 'Entregue a carta ao destinatário "S." (Theo acha que é {target}, na Árvore Anciã).', obj: [{ type: 'deliver', npc: 'sylvanus', item: 'carta_perdida', n: 1, dialog: [
        { c: [
          { t: 'Entregar a carta lacrada.', a: [['rel', '$npc', 1]], go: ['Uma carta... para um velho guardião de raízes? *lê devagar* ...É das dríades do norte. Elas estão bem. Obrigado, pequeno(a) viajante.'] },
          { t: '(Confessar) Eu li a carta antes...', a: [['flag', 'leu_carta', 1]], go: ['Leu? As folhas já tinham me contado. Mas você confessou, e isso a floresta não esquece.'] },
        ] },
      ] }] },
    ],
    rewards: { xp: 80, gold: 30, rel: [['theo', 1]] } },

  s06: { cat: 'side', title: 'Os Corvos do Leste', giver: 'victor', req: { quest: 'm02' },
    summary: 'Contrabandistas acampam no leste. O Capitão Victor quer saber o que estão tramando.',
    offer: ['Os Corvos do Leste estão contrabandeando armas. Preciso de alguém que não pareça guarda.', 'Vá ao acampamento deles, no extremo sudeste. Resolva do jeito que achar melhor. Só... resolva.'],
    steps: [
      { desc: 'Vá ao Acampamento dos Corvos (sudeste) e fale com o líder.', obj: [{ type: 'talk', npc: 'kael', dialog: [
        'Ora, ora. A guarda mandou um(a) aprendiz. Que fofo.',
        'Vendemos armas a quem paga. Ultimamente, alguém de manto cinzento paga MUITO bem.',
        { c: [
          { t: '[Lutar] Vocês vão sair do Vale. Agora.', a: [['flag', 'corvos', 'luta'], ['spawn', 'bandidos']], go: ['Corajoso(a). Burro(a), mas corajoso(a). PEGUEM!'] },
          { t: '[Pagar 100 moedas] Quanto custa a informação e a partida de vocês?', req: { gold: 100 }, a: [['gold', -100], ['flag', 'corvos', 'pago']], go: ['Finalmente alguém que fala minha língua. O manto cinzento nos pagou para levar cristais até a caverna. Vamos embora amanhã.'] },
          { t: '[Persuadir] A Mão Cinzenta vai trair vocês, e vocês sabem.', req: { any: [{ charIs: 'sasifu' }, { level: 5 }] }, a: [['flag', 'corvos', 'persuadido'], ['xp', 40]], go: ['...Tch. Você não está errado(a). Ninguém de manto cinzento paga sem cobrar depois. Vamos sumir. E aqui, leve isto, mostre ao seu capitão.', { a: [['give', 'medalha_contrabando', 1]] }] },
        ] },
      ] }] },
      { desc: 'Derrote os Corvos Contrabandistas.', skipUnless: ['corvos', 'luta'], obj: [{ type: 'kill', enemy: 'bandido', n: 4 }] },
      { desc: 'Relate o que aconteceu ao Capitão Victor.', obj: [{ type: 'talk', npc: 'victor', dialog: [
        { if: { flag: ['corvos', 'luta'] }, t: 'Você derrotou todos eles sozinho(a)? Vou precisar de mais celas. E de você no meu esquadrão.' },
        { if: { flag: ['corvos', 'pago'] }, t: 'Pagou? Hmpf. Não é o meu jeito, mas ninguém se feriu. A informação vale ouro. Literalmente, no seu caso.' },
        { if: { flag: ['corvos', 'persuadido'] }, t: 'Convenceu o Kael a largar os Corvos com palavras? E trouxe a insígnia? Impressionante. Raramente digo isso.' },
        'Cristais levados à caverna por ordem de um manto cinzento... Isso confirma tudo. Obrigado, {player}.',
      ] }] },
    ],
    rewards: { xp: 160, gold: 100, rel: [['victor', 1]] } },

  // ======================= EXPLORACAO =======================
  e01: { cat: 'explore', title: 'A Cascata Esquecida', giver: 'marco', req: { quest: 'm01' },
    summary: 'Marco, o cartógrafo, ouviu falar de um baú escondido ao lado de uma cascata nos Montes Cinzentos.',
    offer: ['Lenda local: um aventureiro escondeu um baú ao lado da Cascata Esquecida, onde o rio nasce.', 'Siga o rio para o norte até a montanha. Se encontrar, me conte! Pode ficar com o baú, eu só quero o desenho.'],
    steps: [
      { desc: 'Encontre a Cascata Esquecida (siga o rio ao norte).', obj: [{ type: 'reach', loc: 'cascata' }] },
      { desc: 'Abra o baú escondido perto da cascata.', obj: [{ type: 'chest', id: 'cascata' }] },
      { desc: 'Conte a Marco (campos a oeste de Aurélia; à noite, na taverna).', obj: [{ type: 'talk', npc: 'marco', dialog: ['Um baú de verdade?! Ah, minha lenda favorita era real! *desenha furiosamente*'] }] },
    ],
    rewards: { xp: 80, gold: 40 } },

  e02: { cat: 'explore', title: 'Olhos da Floresta', giver: 'faelan', req: { quest: 'm01' },
    summary: 'Visite os três lugares sagrados da Floresta Sussurrante para sentir a corrupção.',
    offer: ['A floresta tem três lugares que respiram mais forte: a Árvore Anciã, o Círculo de Pedras e o Lago Espelhado.', 'Visite os três. Ouça. Depois volte e me diga se a floresta está doente.'],
    steps: [
      { desc: 'Visite a Árvore Anciã, o Círculo de Pedras e o Lago Espelhado.', obj: [{ type: 'reach', loc: 'arvore_anciã' }, { type: 'reach', loc: 'circulo' }, { type: 'reach', loc: 'lago' }] },
      { desc: 'Volte e conte o que sentiu.', obj: [{ type: 'talk', npc: 'faelan', dialog: ['Então você também sentiu. As pedras estão frias e o lago não reflete as estrelas.', 'A floresta está doente, mas viva. Ainda há tempo. Obrigado(a) por escutar.'] }] },
    ],
    rewards: { xp: 120, gold: 60, items: [['pocao_energia', 2]] } },

  e03: { cat: 'explore', title: 'O Fundo do Eco', giver: 'marco', req: { quest: 'e01' },
    summary: 'Existe uma câmara no fundo da Caverna Eco que nenhum mapa registrou.',
    offer: ['Os mineiros falam de uma câmara no fundo da Caverna Eco, onde a voz volta... diferente.', 'Chegue lá e grite seu nome. Se ele voltar com outra voz, corra. Depois me conte.'],
    steps: [
      { desc: 'Alcance a Câmara do Eco, no ponto mais ao norte da caverna.', obj: [{ type: 'reach', loc: 'caverna_fundo' }] },
      { desc: 'Conte a Marco o que ouviu.', obj: [{ type: 'talk', npc: 'marco', dialog: [{ s: 'player', t: 'Gritei meu nome... e o eco respondeu com outro. "Aurora".' }, 'Aurora?! O nome antigo do vale... Arrepiei. Vou anotar com tinta especial. Tinta de arrepio.'] }] },
    ],
    rewards: { xp: 130, gold: 70 } },

  e04: { cat: 'explore', title: 'O Mapa do Cartógrafo', giver: 'marco', req: { quest: 'm01' },
    summary: 'Ajude Marco a completar o mapa do Vale de Aurora visitando cada região.',
    offer: ['Meu mapa do vale tem mais buraco que queijo. Visite cada região e eu preencho os espaços.', 'Aurélia, Vila Trigal, Floresta Sussurrante, Montes Cinzentos, Ruínas de Elúvia e os Campos do Leste.'],
    steps: [
      { desc: 'Descubra todas as regiões do Vale.', obj: [{ type: 'zone', zone: 'aurelia', label: 'Aurélia' }, { type: 'zone', zone: 'vila', label: 'Vila Trigal' }, { type: 'zone', zone: 'floresta', label: 'Floresta Sussurrante' }, { type: 'zone', zone: 'montanhas', label: 'Montes Cinzentos' }, { type: 'zone', zone: 'ruinas', label: 'Ruínas de Elúvia' }, { type: 'zone', zone: 'leste', label: 'Campos do Leste' }] },
      { desc: 'Leve suas anotações a Marco.', obj: [{ type: 'talk', npc: 'marco', dialog: ['Completo! Olhe só, o Vale inteiro! Vou batizar a trilha do norte com o seu nome. Talvez. Se o conselho deixar.'] }] },
    ],
    rewards: { xp: 160, gold: 100, items: [['amuleto_vento', 1]] } },

  // ======================= PERSONAGENS =======================
  n01: { cat: 'npc', title: 'O Banquete do Paulo', giver: 'paulo', req: { quest: 'm01' },
    summary: 'Paulo quer cozinhar um ensopado digno da mesa da Rainha Elena.',
    offer: [
      'A Rainha Elena vai escolher o cozinheiro do banquete da colheita. Se ela provar o meu ensopado, a taverna nunca mais fica vazia!',
      'Preciso de 3 Cogumelos Saltitantes (floresta e caverna) e 2 Presas de Javali (javalis dos campos do leste).',
    ],
    steps: [
      { desc: 'Consiga 3 Cogumelos Saltitantes e 2 Presas de Javali.', obj: [{ type: 'collect', item: 'cogumelo', n: 3 }, { type: 'collect', item: 'presa_javali', n: 2, spawn: { group: 'javalis_leste' } }] },
      { desc: 'Entregue os ingredientes ao Paulo na taverna.', obj: [{ type: 'deliver', npc: 'paulo', item: 'cogumelo', n: 3, take2: ['presa_javali', 2], dialog: ['*mexe o caldeirão* Hmm... uma pitada de coragem... um tiquinho de amizade... PRONTO!'] }] },
      { desc: 'Leve uma prova do ensopado à Rainha Elena, no castelo.', obj: [{ type: 'talk', npc: 'elena', dialog: [
        'Um ensopado da taverna do Paulo? *prova* ...',
        '...Pelos javalis dourados. É o melhor ensopado que já provei, e olhe que provo muitos.',
        { c: [
          { t: 'Então o Paulo cozinha no banquete?', a: [['flag', 'ensopado_aceito', 1], ['rel', 'elena', 1]], go: ['Cozinha! Diga a ele que o castelo espera por ele na colheita.'] },
          { t: 'Que tal uma Noite do Ensopado na taverna, com a Coroa?', a: [['flag', 'ensopado_aceito', 1], ['gold', 50]], go: ['Uma festa para o povo... gostei. Tome, para os preparativos.'] },
        ] },
      ] }] },
    ],
    rewards: { xp: 130, items: [['ensopado', 3]], rel: [['paulo', 2]] } },

  n02: { cat: 'npc', title: 'A Pequena Desgarrada', giver: 'barnabe', req: { quest: 'm02' },
    summary: 'Nina, a neta do Ancião Barnabé, seguiu borboletas até o Círculo de Pedras e não voltou.',
    offer: ['Minha neta Nina saiu atrás de borboletas e não voltou. Joaquim viu uma menina perto do Círculo de Pedras.', 'Traga ela de volta em segurança, por favor. A floresta anda perigosa.'],
    steps: [
      { desc: 'Procure Nina perto do Círculo de Pedras.', obj: [{ type: 'talk', npc: 'nina', relocate: 'circulo', dialog: [
        'Ah! Você me achou! Eu segui uma borboleta azul... e depois outra... e aí as pedras começaram a brilhar e eu fiquei com medo.',
        { s: 'player', t: 'Vamos voltar para a vila. Fique perto de mim.' },
        'Tá! Mas se aparecer lobo, você bate nele, tá?',
      ] }] },
      { desc: 'Escolte Nina de volta à Vila Trigal (sul).', obj: [{ type: 'escort', npc: 'nina', loc: 'vila' }] },
      { desc: 'Avise o Ancião Barnabé.', obj: [{ type: 'talk', npc: 'barnabe', dialog: ['Nina! Ah, que alívio! Você trouxe minha neta de volta inteirinha.', 'A floresta respeita quem cuida dos pequenos. Lembre-se disso.'] }] },
    ],
    rewards: { xp: 120, gold: 50, rel: [['nina', 2], ['barnabe', 1]] } },

  n03: { cat: 'npc', title: 'Duelo ao Entardecer', giver: 'lucas', req: { level: 4, quest: 'm02' },
    summary: 'Lucas, cavaleiro da guarda real, quer medir sua lâmina na Colina do Pôr do Sol.',
    offer: [
      'Dizem que você derrubou o alfa da Ponte Velha. Um cavaleiro precisa ver isso com os próprios olhos. Ao entardecer, na Colina do Pôr do Sol.',
      'Sem truques. Sem rancor. Só aço e vontade.',
    ],
    steps: [
      { desc: 'Vá à Colina do Pôr do Sol entre 16h e 20h e fale com o duelista.', obj: [{ type: 'duel', npc: 'lucas', time: [16, 20], relocate: 'colina' }] },
      { desc: 'Converse com Lucas depois do duelo.', obj: [{ type: 'talk', npc: 'lucas', dialog: [
        '...Você venceu. O Capitão Victor vai rir de mim por uma semana.',
        'Fique com esta katana. Um mestre do oriente a deixou com a guarda. Ela merece mãos melhores que as minhas.',
      ] }] },
    ],
    rewards: { xp: 200, items: [['katana_lua', 1]], rel: [['lucas', 2], ['victor', 1]] } },

  n04: { cat: 'npc', title: 'Um Presente para {target}', giver: 'theo', req: { quest: 'm01' },
    summary: '{target} anda tristonha desde que a geada queimou o canteiro dela. Um presente pode ajudar.',
    offer: ['A Lia anda tristonha. A geada queimou o canteiro de flores dela e ela nem quis sair de casa hoje.', 'Você podia dar um doce de mel ou uma flor da aurora pra ela? O Otávio vende doce no mercado e a flor cresce na colina.'],
    steps: [
      { desc: 'Dê um Doce de Mel ou uma Flor da Aurora para {target}.', obj: [{ type: 'gift', npc: 'lia', items: ['doce_mel', 'flor_aurora'] }] },
    ],
    rewards: { xp: 70, gold: 20, rel: [['lia', 2], ['theo', 1]] } },

  // ======================= DESAFIOS =======================
  x01: { cat: 'special', title: 'Arena dos Javalis', giver: 'dario', req: { level: 3 },
    summary: 'Sobreviva a três ondas de feras na arena de Dario.',
    offer: ['TRÊS ONDAS! JAVALIS FURIOSOS! E um lobo surpresa porque eu sou criativo!', 'Entre no centro da arena quando estiver pronto(a). Sem fugir! Bom, pode fugir, mas eu vou rir.'],
    steps: [
      { desc: 'Entre no centro da Arena dos Javalis.', obj: [{ type: 'reach', loc: 'arena' }] },
      { desc: 'Onda 1: derrote 2 javalis.', obj: [{ type: 'kill', enemy: 'javali', n: 2, spawn: { group: 'arena1' } }] },
      { desc: 'Onda 2: derrote 3 javalis.', obj: [{ type: 'kill', enemy: 'javali', n: 3, spawn: { group: 'arena2' } }] },
      { desc: 'Onda final: javalis e um lobo!', obj: [{ type: 'kill', enemy: 'javali', n: 2, spawn: { group: 'arena3' } }, { type: 'kill', enemy: 'lobo', n: 2 }] },
      { desc: 'Receba sua glória com Dario.', obj: [{ type: 'talk', npc: 'dario', dialog: ['GLÓRIAAAA! Você é o(a) novo(a) campeão(ã) da arena! Pegue o prêmio e um aperto de mão esmagador!'] }] },
    ],
    rewards: { xp: 220, gold: 150, items: [['anel_brasa', 1]] } },

  x02: { cat: 'special', title: 'Corrida Relâmpago', giver: 'leo', req: { quest: 'm01' },
    summary: 'Da fonte de Aurélia até a Árvore Anciã, contra o relógio. Léo quer uma balada sobre isso.',
    offer: [
      'Preciso de um herói para a minha nova balada: "A Corrida Relâmpago"! Da fonte até a Árvore Anciã em 55 segundos. Topa?',
      'Fale comigo de novo perto da fonte quando quiser começar. Correr ajuda (Shift ou empurre o joystick até o fim).',
    ],
    steps: [
      { desc: 'Fale novamente com Léo perto da fonte (8h às 18h) para começar.', obj: [{ type: 'talk', npc: 'leo', dialog: ['*dedilha o alaúde* Valendo... JÁ!', { a: [['timer', 55, 'arvore_anciã']] }] }] },
      { desc: 'Chegue à Árvore Anciã antes do tempo acabar!', obj: [{ type: 'race', loc: 'arvore_anciã' }] },
    ],
    rewards: { xp: 130, gold: 120, items: [['pocao_energia', 3]] } },

  x03: { cat: 'special', title: 'Os Cinco Selos', giver: 'merlin', req: { level: 5 },
    summary: 'Cinco selos antigos prendem criaturas terríveis pelo vale. Merlin quer saber se alguém consegue vencê-las.',
    offer: [
      'Meus cristais de vidência mostram cinco selos rachando pelo vale. Cada um prende uma criatura antiga.',
      'O Galhadeiro, perto da Árvore Anciã. O Colosso de Ametista, no Círculo de Pedras. O Ceifador Azul, na margem sul do Lago Espelhado. Ignarok, na Encosta do Minério. E Morvanna, nas Ruínas de Elúvia, que só desperta depois que o Golem cair.',
      'Toque num selo e a criatura desperta. São fortíssimas: círculos ROXOS não podem ser bloqueados, só esquivados. Se fugir da arena, ela volta a dormir.',
    ],
    steps: [
      { desc: 'Derrote os cinco chefes dos selos.', obj: [
        { type: 'boss', boss: 'galhadeiro', loc: 'selo_galhadeiro' }, { type: 'boss', boss: 'colosso', loc: 'selo_colosso' },
        { type: 'boss', boss: 'ceifador', loc: 'selo_ceifador' }, { type: 'boss', boss: 'ignarok', loc: 'selo_ignarok' },
        { type: 'boss', boss: 'morvanna', loc: 'selo_morvanna' }] },
      { desc: 'Conte a Merlin que os selos estão em paz.', obj: [{ type: 'talk', npc: 'merlin', dialog: ['Cinco selos... e você ainda está de pé. Vou escrever seu nome nos livros do reino. Tome, você mereceu cada um destes.'] }] },
    ],
    rewards: { xp: 2500, gold: 1500, items: [['elixir', 3], ['fragmento_estelar', 2]] } },
};

// Grupos de inimigos que as missoes fazem aparecer (posicoes em tiles)
RPG.SPAWN_GROUPS = {
  lobos_ponte: [['lobo', 38, 44], ['lobo', 40, 48], ['lobo', 37, 51], ['lobo', 42, 46], ['lobo', 24, 46]],
  alfa_ponte: [['lobo_alfa', 39, 47], ['lobo', 41, 49]],
  morcegos_caverna: [['morcego', 192, 22], ['morcego', 216, 24], ['morcego', 205, 22], ['morcego', 199, 30], ['esqueleto', 210, 28]],
  golem: [['golem', 14, 44]],
  slimes_fazenda: [['slime', 84, 89], ['slime', 88, 90], ['slime', 82, 100], ['slime', 90, 101], ['slime', 86, 102], ['slime', 116, 104], ['slime', 120, 102]],
  bandidos: [['bandido', 136, 104], ['bandido', 141, 99], ['bandido', 143, 105], ['bandido', 134, 101]],
  javalis_leste: [['javali', 134, 72], ['javali', 140, 76], ['javali', 138, 86]],
  arena1: [['javali', 126, 78], ['javali', 134, 82]],
  arena2: [['javali', 126, 78], ['javali', 134, 82], ['javali', 130, 77]],
  arena3: [['javali', 126, 78], ['javali', 134, 82], ['lobo', 127, 83], ['lobo', 133, 77]],
};

// Inimigos que vivem no mundo (renascem com o tempo)
RPG.WORLD_SPAWNS = [
  { enemy: 'slime', x: 70, y: 80, r: 8, n: 4 },
  { enemy: 'slime', x: 60, y: 100, r: 8, n: 3 },
  { enemy: 'slime_azul', x: 42, y: 85, r: 6, n: 3 },
  { enemy: 'lobo', x: 45, y: 60, r: 8, n: 3 },
  { enemy: 'lobo', x: 20, y: 30, r: 7, n: 3 },
  { enemy: 'goblin', x: 66, y: 32, r: 6, n: 3 },
  { enemy: 'goblin_arqueiro', x: 68, y: 28, r: 5, n: 2 },
  { enemy: 'javali', x: 136, y: 74, r: 8, n: 3 },
  { enemy: 'javali', x: 140, y: 90, r: 6, n: 2 },
  { enemy: 'esqueleto', x: 14, y: 44, r: 6, n: 2, night: true },
  { enemy: 'goblin', x: 50, y: 108, r: 6, n: 3 },
  { enemy: 'slime_azul', x: 25, y: 60, r: 6, n: 2 },
  { enemy: 'morcego', x: 200, y: 36, r: 8, n: 3 },
  { enemy: 'esqueleto', x: 212, y: 36, r: 5, n: 2 },
];
