// =================================================================================================
// MODO HISTÓRIA — "Reinos de Aurora: O Coração Partido"
// 6 capítulos × 5 missões = 30 missões principais, em sequência lógica (cada uma libera a seguinte).
//
// Sinopse: há séculos, o Coração de Aurora — a luz que mantém o mundo vivo — foi partido em fragmentos.
// Malkor, o Arauto Cinzento, um antigo sábio que deseja um crepúsculo eterno, espalha o Micélio (a corrupção
// dos cogumelos), desperta os autômatos nômades e comanda os Tiranos. A protagonista chega a Pedravale sem
// memória, com uma marca de luz no pulso — e descobre ser a última Guardiã da Aurora.
//
// Tipos de objetivo: talk, reach (explorar), inspect (investigar/encontrar objeto), treasure, puzzle (desafio),
// kill (com acampamento da missão), boss, protect (proteger NPC), collect, deliver, choice.
// {nome} é substituído pelo nome da personagem escolhida.
// =================================================================================================
export const CHAPTERS = [
  { n: 1, title: 'O Despertar', summary: 'Uma viajante sem memória chega a Pedravale no dia em que as sombras começam a se mover.', reward: { xp: 150, coins: 80, items: { potion: 2 } } },
  { n: 2, title: 'A Vila Esquecida', summary: 'Rastros na névoa levam a uma vila abandonada — e a um traidor dentro do Forte.', reward: { xp: 250, coins: 120, items: { chain_armor: 1 } } },
  { n: 3, title: 'A Floresta Proibida', summary: 'O ermitão guarda os segredos da floresta, e o Rei Micélio guarda o primeiro fragmento.', reward: { xp: 350, coins: 150, items: { ether: 2 } } },
  { n: 4, title: 'O Reino Oriental', summary: 'Em Hanamori, uma lâmina sombria ameaça o santuário, e os monges revelam quem {nome} realmente é.', reward: { xp: 450, coins: 200, items: { katana: 1 } } },
  { n: 5, title: 'O Templo Perdido', summary: 'Na selva de Itzaru, armadilhas, enigmas e um Tirano protegem o segundo fragmento — e uma verdade amarga.', reward: { xp: 550, coins: 250, items: { potion: 3 } } },
  { n: 6, title: 'O Último Confronto', summary: 'Com aliados reunidos e a Lâmina da Aurora forjada, {nome} enfrenta Malkor sob a Cachoeira do Véu.', reward: { xp: 800, coins: 500, items: { lumen_charm: 1 } } }
];

const M = (id, chapter, o) => ({ id, chapter, type: 'main', campaign: true, ...o });
export const CAMPAIGN = [
  // ------------------------------------------------------------------ CAPÍTULO 1 — O DESPERTAR
  M('c1_m1', 1, {
    title: 'Despertar na Estrada', location: { label: 'Vila de Pedravale', x: 0, z: 0 }, npcs: ['npc_001'], enemies: [],
    story: '{nome} desperta na estrada sul de Pedravale sem lembrar de nada — só uma marca de luz no pulso. A prefeita Isolda quer conhecer a forasteira.',
    stages: [
      { text: 'Siga até a praça de Pedravale.', obj: [{ type: 'reach', x: 0, z: -6, r: 14, label: 'Praça de Pedravale' }] },
      { text: 'Fale com a prefeita Isolda na praça.', obj: [{ type: 'talk', npc: 'npc_001', scene: 'c1_isolda' }] }
    ],
    rewards: { xp: 40, coins: 20, items: { wood_sword: 1, bread: 2 } }, scenes: { start: 'intro' }
  }),
  M('c1_m2', 1, {
    title: 'Ecos da Vila', location: { label: 'Praça e capela', x: 4, z: 20 }, npcs: ['npc_012'], enemies: [],
    story: 'Marcas idênticas à de {nome} apareceram pela vila durante a noite. O Padre Anselmo pede que ela investigue.',
    stages: [
      { text: 'Investigue as marcas de luz pela vila (0/3).', obj: [
        { type: 'inspect', id: 'mark1', x: 3, z: 5, label: 'Marca na fonte' },
        { type: 'inspect', id: 'mark2', x: 9, z: 48, label: 'Marca no pátio da capela' },
        { type: 'inspect', id: 'mark3', x: -30, z: 20, label: 'Marca no balcão da taverna' }] },
      { text: 'Conte ao Padre Anselmo o que descobriu.', obj: [{ type: 'talk', npc: 'npc_012', scene: 'c1_marks' }] }
    ],
    rewards: { xp: 70, items: { potion: 1 } }
  }),
  M('c1_m3', 1, {
    title: 'O Martelo de Ferraz', location: { label: 'Serraria', x: -133, z: 30 }, npcs: ['npc_002'], enemies: [],
    story: 'Bruno Ferraz pode forjar uma arma digna, mas perdeu seu martelo de família perto da serraria, no oeste.',
    stages: [
      { text: 'Encontre o martelo perdido perto da serraria.', obj: [{ type: 'inspect', id: 'hammer', x: -124, z: 24, label: 'Martelo de Ferraz', item: 'bruno_hammer' }] },
      { text: 'Devolva o martelo a Bruno, na forja.', obj: [{ type: 'deliver', item: 'bruno_hammer', count: 1, npc: 'npc_002' }] }
    ],
    rewards: { xp: 80, items: { leather_armor: 1 }, affinity: { npc_002: 10 } }
  }),
  M('c1_m4', 1, {
    title: 'Primeira Ameaça', location: { label: 'Estrada norte', x: 8, z: 150 }, npcs: ['npc_014'], enemies: ['Esporo Sombrio'],
    story: 'O Guarda Nuno avista esporos sombrios bloqueando a estrada norte. É hora de {nome} provar seu valor.',
    stages: [{ text: 'Derrote os esporos na estrada norte (0/4).', obj: [{ type: 'kill', enemy: 'spore', count: 4, camp: { id: 'q_c1_road', x: 8, z: 150, r: 9, list: ['spore', 'spore', 'spore', 'spore'] } }] }],
    rewards: { xp: 100, coins: 40 }
  }),
  M('c1_m5', 1, {
    title: 'O Mensageiro Ferido', location: { label: 'Estrada oeste', x: -95, z: -58 }, npcs: ['npc_005'], enemies: ['Esporo Sombrio', 'Fungo Venenoso'],
    story: 'Joca Anzol foi cercado por criaturas na estrada oeste enquanto trazia notícias do Forte. Proteja-o!',
    stages: [
      { text: 'Proteja Joca das ondas de criaturas.', obj: [{ type: 'protect', id: 'joca', npc: 'npc_005', x: -95, z: -58, label: 'Joca', hp: 100, waves: [['spore', 'spore'], ['spore', 'venom']] }] },
      { text: 'Ouça o que Joca tem a dizer.', obj: [{ type: 'talk', npc: 'npc_005', scene: 'c1_messenger' }] }
    ],
    rewards: { xp: 130, coins: 50, affinity: { npc_005: 15 } }
  }),
  // ------------------------------------------------------------------ CAPÍTULO 2 — A VILA ESQUECIDA
  M('c2_m1', 2, {
    title: 'Portões Abertos', location: { label: 'Forte de Rocha-Alta', x: 205, z: -110 }, npcs: ['npc_007'], enemies: [],
    story: 'Segundo Joca, os portões do Forte foram encontrados abertos três noites seguidas. O Capitão Rodrigo diz que não é nada.',
    stages: [
      { text: 'Vá até o Forte de Rocha-Alta (leste).', obj: [{ type: 'reach', x: 200, z: -100, r: 18, label: 'Forte de Rocha-Alta' }] },
      { text: 'Fale com o Capitão Rodrigo.', obj: [{ type: 'talk', npc: 'npc_007', scene: 'c2_rodrigo' }] }
    ],
    rewards: { xp: 120, coins: 30 }, scenes: { start: 'ch2' }
  }),
  M('c2_m2', 2, {
    title: 'Rastros na Névoa', location: { label: 'Campos ao sul do Forte', x: 80, z: -185 }, npcs: [], enemies: [],
    story: 'Pegadas metálicas saem do Forte em direção ao sudoeste, onde ninguém vai há gerações.',
    stages: [{ text: 'Siga os rastros (0/3).', obj: [
      { type: 'inspect', id: 'track1', x: 150, z: -165, label: 'Pegadas metálicas' },
      { type: 'inspect', id: 'track2', x: 80, z: -185, label: 'Engrenagem caída' },
      { type: 'inspect', id: 'track3', x: 15, z: -196, label: 'Rastro de óleo' }] }],
    rewards: { xp: 130 }
  }),
  M('c2_m3', 2, {
    title: 'A Vila Esquecida', location: { label: 'Vila Esquecida', x: -30, z: -205 }, npcs: [], enemies: ['Nômade Autômato'],
    story: 'Os rastros terminam numa vila abandonada desde a Grande Escuridão. Autômatos nômades montam guarda entre as ruínas.',
    stages: [
      { text: 'Explore a Vila Esquecida.', obj: [{ type: 'reach', x: -30, z: -205, r: 20, label: 'Vila Esquecida' }] },
      { text: 'Derrote os autômatos que guardam a vila (0/2).', obj: [{ type: 'kill', enemy: 'nomad', count: 2, camp: { id: 'q_c2_forgotten', x: -28, z: -210, r: 8, list: ['nomad', 'nomad'] } }] }
    ],
    rewards: { xp: 180, coins: 60, items: { potion: 1 } }
  }),
  M('c2_m4', 2, {
    title: 'O Diário do Traidor', location: { label: 'Vila Esquecida', x: -38, z: -197 }, npcs: [], enemies: [],
    story: 'Os autômatos guardavam algo: um baú com o selo do Forte.',
    stages: [{ text: 'Abra o baú selado na Vila Esquecida.', obj: [{ type: 'treasure', id: 'traitor_chest', x: -38, z: -197, label: 'Baú com o selo do Forte', loot: { coins: 80, items: { sealed_letter: 1 } }, scene: 'c2_letter' }] }],
    rewards: { xp: 150 }
  }),
  M('c2_m5', 2, {
    title: 'Julgamento no Forte', location: { label: 'Forte de Rocha-Alta', x: 205, z: -110 }, npcs: ['npc_007', 'npc_001'], enemies: ['Sentinela Nômade'],
    story: 'A carta prova que Rodrigo abriu os portões em troca da cura da filha, prometida por Malkor. {nome} precisa decidir seu destino.',
    stages: [
      { text: 'Confronte o Capitão Rodrigo com a carta.', obj: [{ type: 'talk', npc: 'npc_007', scene: 'c2_judgment' }] },
      { text: 'Derrote a Sentinela Nômade que ataca o portão.', obj: [{ type: 'boss', camp: { id: 'q_c2_sentinel', x: 192, z: -88, r: 6, list: ['sentinel', 'nomad'], title: 'Sentinela Nômade' } }] }
    ],
    rewards: { xp: 260, coins: 100 }
  }),
  // ------------------------------------------------------------------ CAPÍTULO 3 — A FLORESTA PROIBIDA
  M('c3_m1', 3, {
    title: 'O Ermitão', location: { label: 'Cabana do Ermitão', x: 46, z: 268 }, npcs: ['npc_008'], enemies: [],
    story: 'A carta mencionava "a luz que dorme sob as raízes". Só o Ermitão Fennel conhece a Floresta Proibida.',
    stages: [
      { text: 'Entre na Floresta de Lúmen.', obj: [{ type: 'reach', x: 10, z: 260, r: 40, label: 'Floresta de Lúmen' }] },
      { text: 'Encontre o Ermitão Fennel na cabana.', obj: [{ type: 'talk', npc: 'npc_008', scene: 'c3_fennel' }] }
    ],
    rewards: { xp: 150 }, scenes: { start: 'ch3' }
  }),
  M('c3_m2', 3, {
    title: 'Luz Ametista', location: { label: 'Floresta de Lúmen', x: 20, z: 340 }, npcs: ['npc_008'], enemies: ['Esporo Sombrio'],
    story: 'Cogumelos ametista guardam a memória da luz. Fennel precisa de três para despertar as runas do bosque.',
    stages: [
      { text: 'Colete 3 Cogumelos Ametista na floresta.', obj: [{ type: 'collect', item: 'amethyst_cap', count: 3 }] },
      { text: 'Leve os cogumelos ao Ermitão Fennel.', obj: [{ type: 'deliver', item: 'amethyst_cap', count: 3, npc: 'npc_008' }] }
    ],
    rewards: { xp: 170, items: { ether: 1 } }
  }),
  M('c3_m3', 3, {
    title: 'Runas do Bosque', location: { label: 'Bosque secreto', x: 150, z: 360 }, npcs: [], enemies: [],
    story: '"Da escuridão à luz, e de volta à escuridão": as fases da lua abrem o caminho até o Rei Micélio.',
    stages: [{ text: 'Ative as runas do bosque secreto na ordem das fases da lua.', obj: [{ type: 'puzzle', id: 'moon_runes', clue: 'Nova → Crescente → Cheia → Minguante',
      stones: [{ x: 158, z: 366, label: 'Runa da Lua Cheia', glyph: '🌕' }, { x: 143, z: 368, label: 'Runa da Lua Nova', glyph: '🌑' }, { x: 144, z: 352, label: 'Runa da Lua Minguante', glyph: '🌘' }, { x: 158, z: 353, label: 'Runa da Lua Crescente', glyph: '🌒' }],
      order: [1, 3, 0, 2], scene: 'c3_runes' }] }],
    rewards: { xp: 200 }
  }),
  M('c3_m4', 3, {
    title: 'Coração Corrompido', location: { label: 'Ruínas de Velharia', x: 112, z: 438 }, npcs: [], enemies: ['Rei Micélio', 'Esporo Sombrio'],
    story: 'O caminho das runas leva às Ruínas de Velharia, onde o Rei Micélio se alimenta do primeiro Fragmento de Aurora.',
    stages: [{ text: 'Derrote o Rei Micélio nas Ruínas de Velharia.', obj: [{ type: 'boss', camp: 'boss' }] }],
    rewards: { xp: 350, coins: 150, items: { iron_sword: 1 } }
  }),
  M('c3_m5', 3, {
    title: 'O Fragmento de Aurora', location: { label: 'Pedravale ou Cabana do Ermitão', x: 25, z: 140 }, npcs: ['npc_001', 'npc_008'], enemies: [],
    story: 'O fragmento pulsa nas mãos de {nome}. Quem deve guardá-lo: a prefeita Isolda, protegendo a vila, ou o Ermitão Fennel, que conhece seus segredos?',
    stages: [{ text: 'Decida: entregue o Fragmento a Isolda (vila) ou a Fennel (floresta).', obj: [{ type: 'choice', item: 'aurora_shard', npcs: ['npc_001', 'npc_008'] }] }],
    rewards: { xp: 250 }, scenes: { end: 'c3_vision' }
  }),
  // ------------------------------------------------------------------ CAPÍTULO 4 — O REINO ORIENTAL
  M('c4_m1', 4, {
    title: 'Rumo a Hanamori', location: { label: 'Cidade de Hanamori', x: 470, z: 62 }, npcs: ['npc_009'], enemies: [],
    story: 'Na visão, Malkor falou de "a guardiã que os monges esconderam". A resposta está em Hanamori, a leste.',
    stages: [
      { text: 'Viaje até Hanamori pela estrada leste.', obj: [{ type: 'reach', x: 400, z: 60, r: 40, label: 'Portal de Hanamori' }] },
      { text: 'Fale com o Monge Kenshin no santuário.', obj: [{ type: 'talk', npc: 'npc_009', scene: 'c4_kenshin' }] }
    ],
    rewards: { xp: 200, items: { tea: 2 } }, scenes: { start: 'ch4' }
  }),
  M('c4_m2', 4, {
    title: 'A Cerimônia do Chá', location: { label: 'Jardim das Carpas', x: 428, z: -38 }, npcs: ['npc_010'], enemies: [],
    story: 'Kenshin só falará após a cerimônia do chá. Sayuri precisa das folhas raras que crescem junto ao Jardim das Carpas.',
    stages: [
      { text: 'Colha as folhas de chá raro no Jardim das Carpas.', obj: [{ type: 'inspect', id: 'tea_leaves', x: 418, z: -30, label: 'Arbusto de chá raro', item: 'rare_tea' }] },
      { text: 'Entregue as folhas a Sayuri, na Casa de Chá.', obj: [{ type: 'deliver', item: 'rare_tea', count: 1, npc: 'npc_010' }] }
    ],
    rewards: { xp: 200, items: { tea: 3 }, affinity: { npc_010: 15 } }
  }),
  M('c4_m3', 4, {
    title: 'Sombras na Casa de Chá', location: { label: 'Casa de Chá', x: 440, z: 98 }, npcs: ['npc_010'], enemies: ['Nômade Autômato'],
    story: 'Durante a cerimônia, autômatos invadem a Casa de Chá atrás de Sayuri — a última que viu o selo do Oriente.',
    stages: [{ text: 'Proteja Sayuri na Casa de Chá.', obj: [{ type: 'protect', id: 'sayuri', npc: 'npc_010', x: 440, z: 98, label: 'Sayuri', hp: 120, waves: [['nomad'], ['nomad', 'spore'], ['nomad', 'nomad']] }] }],
    rewards: { xp: 260, coins: 90 }, scenes: { start: 'c4_tea_attack' }
  }),
  M('c4_m4', 4, {
    title: 'A Lâmina Sombria', location: { label: 'Castelo de Hanamori', x: 470, z: 158 }, npcs: [], enemies: ['Kage, a Lâmina Sombria'],
    story: 'Kage, um samurai consumido pelo Micélio e transformado em autômato, desafia {nome} no pátio do castelo.',
    stages: [{ text: 'Derrote Kage, a Lâmina Sombria, no pátio do castelo.', obj: [{ type: 'boss', camp: { id: 'q_c4_kage', x: 470, z: 156, r: 6, list: ['kage'], title: 'Kage, a Lâmina Sombria' } }] }],
    rewards: { xp: 380, coins: 160 }, scenes: { start: 'c4_kage' }
  }),
  M('c4_m5', 4, {
    title: 'A Revelação', location: { label: 'Pagode das Cinco Luas', x: 394, z: 122 }, npcs: ['npc_009'], enemies: [],
    story: 'No Pagode das Cinco Luas, Kenshin guarda o Selo do Oriente — e a verdade sobre a marca de {nome}.',
    stages: [
      { text: 'Investigue o altar do Pagode das Cinco Luas.', obj: [{ type: 'inspect', id: 'pagoda_altar', x: 394, z: 122, label: 'Altar do Pagode', item: 'east_seal' }] },
      { text: 'Fale com Kenshin sobre o Selo.', obj: [{ type: 'talk', npc: 'npc_009', scene: 'c4_revelation' }] }
    ],
    rewards: { xp: 300 }
  }),
  // ------------------------------------------------------------------ CAPÍTULO 5 — O TEMPLO PERDIDO
  M('c5_m1', 5, {
    title: 'A Exploradora', location: { label: 'Acampamento da selva', x: -325, z: -298 }, npcs: ['npc_011'], enemies: [],
    story: 'O Selo do Oriente aponta para a Selva de Itzaru. A exploradora Ixchel conhece cada armadilha do templo.',
    stages: [
      { text: 'Viaje à Selva de Itzaru (sudoeste).', obj: [{ type: 'reach', x: -320, z: -290, r: 35, label: 'Acampamento dos Exploradores' }] },
      { text: 'Fale com a exploradora Ixchel.', obj: [{ type: 'talk', npc: 'npc_011', scene: 'c5_ixchel' }] }
    ],
    rewards: { xp: 250 }, scenes: { start: 'ch5' }
  }),
  M('c5_m2', 5, {
    title: 'Trilha das Armadilhas', location: { label: 'Cabeça de Pedra', x: -362, z: -442 }, npcs: ['npc_011'], enemies: ['Fungo Venenoso'],
    story: 'A Chave de Jade, que abre o enigma do templo, foi escondida na boca da Cabeça de Pedra — depois do corredor de armadilhas.',
    stages: [
      { text: 'Chegue à entrada do templo.', obj: [{ type: 'reach', x: -404, z: -334, r: 12, label: 'Entrada do Templo' }] },
      { text: 'Encontre a Chave de Jade na Cabeça de Pedra.', obj: [{ type: 'inspect', id: 'jade_key', x: -362, z: -442, label: 'Boca da Cabeça de Pedra', item: 'jade_key' }] }
    ],
    rewards: { xp: 280, items: { potion: 1 } }
  }),
  M('c5_m3', 5, {
    title: 'O Enigma da Parede', location: { label: 'Parede do Enigma', x: -486, z: -458 }, npcs: [], enemies: [],
    story: 'Três glifos na parede: "O sol nasce, a lua o persegue, a serpente devora os dois".',
    stages: [{ text: 'Toque os glifos na ordem do enigma.', obj: [{ type: 'puzzle', id: 'wall_glyphs', clue: 'Sol → Lua → Serpente',
      stones: [{ x: -478, z: -452, label: 'Glifo da Serpente', glyph: '🐍' }, { x: -494, z: -452, label: 'Glifo do Sol', glyph: '☀️' }, { x: -486, z: -449, label: 'Glifo da Lua', glyph: '🌙' }],
      order: [1, 2, 0], scene: 'c5_wall' }] }],
    rewards: { xp: 300 }
  }),
  M('c5_m4', 5, {
    title: 'O Tirano de Itzaru', location: { label: 'Guardiões da Pirâmide', x: -432, z: -398 }, npcs: [], enemies: ['Tirano de Itzaru', 'Fungo Venenoso'],
    story: 'O enigma desperta o guardião da pirâmide: o Tirano de Itzaru, servo de Malkor.',
    stages: [{ text: 'Derrote o Tirano de Itzaru.', obj: [{ type: 'boss', camp: 'tyrant_jungle' }] }],
    rewards: { xp: 500, coins: 220 }, scenes: { start: 'c5_tyrant' }
  }),
  M('c5_m5', 5, {
    title: 'O Tesouro do Templo', location: { label: 'Câmara do Tesouro', x: -536, z: -500 }, npcs: [], enemies: [],
    story: 'Na Câmara do Tesouro repousa o segundo fragmento — e uma carta antiga assinada por um nome conhecido.',
    stages: [{ text: 'Abra o relicário na Câmara do Tesouro.', obj: [{ type: 'treasure', id: 'temple_reliquary', x: -536, z: -500, label: 'Relicário de Itzaru', loot: { coins: 200, items: { aurora_shard2: 1 } }, scene: 'c5_twist' }] }],
    rewards: { xp: 400 }
  }),
  // ------------------------------------------------------------------ CAPÍTULO 6 — O ÚLTIMO CONFRONTO
  M('c6_m1', 6, {
    title: 'Reunir Aliados', location: { label: 'Pedravale', x: 0, z: 0 }, npcs: ['npc_001', 'npc_008'], enemies: [],
    story: 'Malkor se esconde no Pico do Véu. {nome} volta a Pedravale para unir a vila — e encarar Fennel.',
    stages: [
      { text: 'Volte a Pedravale e fale com a prefeita Isolda.', obj: [{ type: 'talk', npc: 'npc_001', scene: 'c6_isolda' }] },
      { text: 'Confronte o Ermitão Fennel sobre a carta.', obj: [{ type: 'talk', npc: 'npc_008', scene: 'c6_fennel' }] }
    ],
    rewards: { xp: 300 }, scenes: { start: 'ch6' }
  }),
  M('c6_m2', 6, {
    title: 'A Lâmina da Aurora', location: { label: 'Forja de Ferraz', x: 22, z: 15 }, npcs: ['npc_002'], enemies: [],
    story: 'Só uma lâmina forjada com a Presa do Tirano e o ferro das montanhas pode tocar o Arauto Cinzento.',
    stages: [
      { text: 'Reúna 3 Minérios de Ferro.', obj: [{ type: 'collect', item: 'iron_ore', count: 3 }] },
      { text: 'Leve o minério e a Presa do Tirano a Bruno.', obj: [{ type: 'deliver', item: 'iron_ore', count: 3, npc: 'npc_002' }, { type: 'deliver', item: 'tyrant_fang', count: 1, npc: 'npc_002' }] }
    ],
    rewards: { xp: 400, items: { aurora_blade: 1 } }, scenes: { end: 'c6_blade' }
  }),
  M('c6_m3', 6, {
    title: 'Subida ao Véu', location: { label: 'Cachoeira do Véu', x: -95, z: 500 }, npcs: [], enemies: ['Tirano das Montanhas do Véu', 'Nômade Autômato'],
    story: 'O caminho para Malkor é guardado pelo último Tirano, nas margens da Cachoeira do Véu.',
    stages: [
      { text: 'Chegue à Cachoeira do Véu.', obj: [{ type: 'reach', x: -95, z: 480, r: 30, label: 'Cachoeira do Véu' }] },
      { text: 'Derrote o Tirano das Montanhas do Véu.', obj: [{ type: 'boss', camp: 'tyrant_north' }] }
    ],
    rewards: { xp: 550, coins: 250 }
  }),
  M('c6_m4', 6, {
    title: 'O Cerco de Pedravale', location: { label: 'Praça de Pedravale', x: 0, z: -6 }, npcs: ['npc_001'], enemies: ['Esporo Sombrio', 'Nômade Autômato', 'Fungo Venenoso'],
    story: 'Enquanto {nome} subia o Véu, Malkor lançou seu exército sobre Pedravale. Defenda a prefeita e a praça!',
    stages: [{ text: 'Defenda a prefeita Isolda na praça.', obj: [{ type: 'protect', id: 'siege', npc: 'npc_001', x: 0, z: -8, label: 'Isolda', hp: 160, waves: [['spore', 'spore', 'spore'], ['nomad', 'spore'], ['venom', 'nomad', 'nomad']] }] }],
    rewards: { xp: 600, coins: 300 }, scenes: { start: 'c6_siege' }
  }),
  M('c6_m5', 6, {
    title: 'Malkor, o Arauto Cinzento', location: { label: 'Margem da Cachoeira do Véu', x: -120, z: 480 }, npcs: [], enemies: ['Malkor, o Arauto Cinzento'],
    story: 'Sob a Cachoeira do Véu, Malkor espera com o poder do crepúsculo eterno. É o último confronto.',
    stages: [{ text: 'Derrote Malkor, o Arauto Cinzento.', obj: [{ type: 'boss', camp: { id: 'q_c6_malkor', x: -120, z: 480, r: 7, list: ['malkor'], title: 'Malkor, o Arauto Cinzento' } }] }],
    rewards: { xp: 1200, coins: 800, items: { aurora_heart: 1 } }, scenes: { start: 'c6_malkor', end: 'ending' }
  })
];
// encadeamento: cada missão exige a anterior
CAMPAIGN.forEach((m, i) => { if (i > 0) m.requires = [CAMPAIGN[i - 1].id]; m.order = i + 1; });
export const CAMPAIGN_IDS = CAMPAIGN.map((m) => m.id);
