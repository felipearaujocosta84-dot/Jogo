// Missões principais, secundárias e de NPCs.
// Objetivos: talk(npc) | kill(enemy, count) | collect(item, count) | reach(x,z,r,label) | deliver(item, npc) | choice(npcs)
export const QUESTS = {
  main_arrival: {
    type: 'main', title: 'Um Novo Começo', giver: 'npc_001', auto: true,
    desc: 'Você chegou a Pedravale. A prefeita Isolda Varenne quer conhecê-la na praça central.',
    stages: [{ text: 'Fale com a prefeita Isolda na praça.', obj: [{ type: 'talk', npc: 'npc_001' }] }],
    done: 'Seja bem-vinda, {nome}. Pedravale precisa de alguém como você. Pegue esta espada de treino.',
    rewards: { xp: 40, coins: 20, items: { wood_sword: 1, bread: 2 } }
  },
  main_shadows: {
    type: 'main', title: 'Sombras na Floresta', giver: 'npc_001', requires: ['main_arrival'],
    offer: 'Criaturas corrompidas — esporos sombrios — saem da Floresta de Lúmen ao norte. Pode investigar e afastá-las?',
    desc: 'Investigue a Floresta Encantada ao norte da vila e derrote os esporos sombrios.',
    stages: [
      { text: 'Siga a estrada norte até a Floresta de Lúmen.', obj: [{ type: 'reach', x: 10, z: 300, r: 60, label: 'Floresta de Lúmen' }] },
      { text: 'Derrote 4 Esporos Sombrios.', obj: [{ type: 'kill', enemy: 'spore', count: 4 }] },
      { text: 'Volte e conte à prefeita Isolda.', obj: [{ type: 'talk', npc: 'npc_001' }] }
    ],
    done: 'Os esporos vêm de algo maior... O ermitão Fennel vive na floresta. Ele pode saber mais.',
    rewards: { xp: 120, coins: 60, items: { leather_armor: 1, potion: 2 }, affinity: { npc_001: 10 } }
  },
  main_hermit: {
    type: 'main', title: 'O Ermitão do Bosque', giver: 'npc_001', requires: ['main_shadows'],
    offer: 'Procure o ermitão Fennel, na cabana a leste da estrada norte, dentro da floresta.',
    desc: 'Encontre o ermitão Fennel na floresta e ajude-o.',
    stages: [
      { text: 'Encontre o Ermitão Fennel na floresta.', obj: [{ type: 'talk', npc: 'npc_008' }] },
      { text: 'Colete 3 Cogumelos Ametista na floresta.', obj: [{ type: 'collect', item: 'amethyst_cap', count: 3 }] },
      { text: 'Leve os cogumelos ao Ermitão Fennel.', obj: [{ type: 'deliver', item: 'amethyst_cap', count: 3, npc: 'npc_008' }] }
    ],
    done: 'A luz dos cogumelos revela a verdade: o Rei Micélio despertou nas Ruínas de Velharia.',
    rewards: { xp: 150, items: { potion: 2, ether: 1 }, affinity: { npc_008: 15 } }
  },
  main_heart: {
    type: 'main', title: 'Coração Corrompido', giver: 'npc_008', requires: ['main_hermit'],
    offer: 'O Rei Micélio está nas Ruínas de Velharia, a nordeste da floresta. Derrote-o e traga o Fragmento de Aurora que ele roubou.',
    desc: 'Derrote o Rei Micélio nas Ruínas de Velharia e decida o destino do Fragmento de Aurora.',
    stages: [
      { text: 'Derrote o Rei Micélio nas Ruínas de Velharia.', obj: [{ type: 'kill', enemy: 'boss', count: 1 }] },
      { text: 'Decida: entregar o Fragmento à prefeita Isolda (vila) ou ao Ermitão Fennel (floresta).', obj: [{ type: 'choice', item: 'aurora_shard', npcs: ['npc_001', 'npc_008'] }] }
    ],
    done: 'O Fragmento de Aurora encontrou seu guardião. Mas outros fragmentos estão espalhados pelo leste...',
    rewards: { xp: 400, coins: 200, items: { iron_sword: 1 } }
  },
  main_east: {
    type: 'main', title: 'Rumo a Hanamori', giver: 'npc_001', altGiver: 'npc_008', requires: ['main_heart'],
    offer: 'Os monges de Hanamori estudam os Fragmentos de Aurora. Siga a estrada leste, passando pelo Forte.',
    desc: 'Viaje até a Cidade de Hanamori e fale com o Monge Kenshin no santuário.',
    stages: [
      { text: 'Chegue à Cidade de Hanamori (leste).', obj: [{ type: 'reach', x: 470, z: 62, r: 70, label: 'Hanamori' }] },
      { text: 'Fale com o Monge Kenshin no santuário.', obj: [{ type: 'talk', npc: 'npc_009' }] }
    ],
    done: 'Um fragmento repousa no Templo de Itzaru, na selva do sudoeste. A exploradora Ixchel conhece o caminho.',
    rewards: { xp: 180, items: { tea: 3 } }
  },
  main_jungle: {
    type: 'main', title: 'O Templo de Itzaru', giver: 'npc_009', requires: ['main_east'],
    offer: 'Vá à Selva de Itzaru, no sudoeste, e procure a exploradora Ixchel no acampamento.',
    desc: 'Encontre Ixchel e explore a câmara do tesouro do templo.',
    stages: [
      { text: 'Encontre a exploradora Ixchel no acampamento da selva.', obj: [{ type: 'talk', npc: 'npc_011' }] },
      { text: 'Chegue à Câmara do Tesouro, ao sul da pirâmide.', obj: [{ type: 'reach', x: -530, z: -500, r: 12, label: 'Câmara do Tesouro' }] }
    ],
    done: 'O ídolo dourado guarda o segundo fragmento... (A história continua na próxima atualização!)',
    rewards: { xp: 300, coins: 150 }
  },
  // ---------- secundárias ----------
  side_ore: {
    type: 'side', title: 'Minério para a Forja', giver: 'npc_002', requires: ['main_arrival'],
    offer: 'Preciso de minério de ferro. Há veios nas rochas perto do Forte e nas montanhas. Traga 3 e forjo uma espada de verdade para você.',
    desc: 'Traga 3 Minérios de Ferro para Bruno Ferraz.',
    stages: [{ text: 'Colete 3 Minérios de Ferro (rochas brilhantes perto do Forte e da Gruta).', obj: [{ type: 'collect', item: 'iron_ore', count: 3 }] }, { text: 'Entregue o minério a Bruno.', obj: [{ type: 'deliver', item: 'iron_ore', count: 3, npc: 'npc_002' }] }],
    done: 'Olha só que belezura. Uma Espada de Ferro, recém-temperada!', rewards: { xp: 90, items: { iron_sword: 1 }, affinity: { npc_002: 15 } }
  },
  side_radish: {
    type: 'side', title: 'Colheita de Rabanetes', giver: 'npc_004',
    offer: 'Minhas costas não aguentam mais! Pode colher 5 rabanetes no campo a oeste do moinho?',
    desc: 'Colha 5 rabanetes para Marta.',
    stages: [{ text: 'Colha 5 rabanetes no campo da Marta.', obj: [{ type: 'collect', item: 'radish', count: 5 }] }, { text: 'Entregue os rabanetes a Marta.', obj: [{ type: 'deliver', item: 'radish', count: 5, npc: 'npc_004' }] }],
    done: 'Que mãos boas! Leve estes pães, foram assados hoje.', rewards: { xp: 60, coins: 35, items: { bread: 3 }, affinity: { npc_004: 15 } }
  },
  side_ale: {
    type: 'side', title: 'Entrega ao Forte', giver: 'npc_003',
    offer: 'O Capitão Rodrigo encomendou um barril da nossa melhor cerveja. Leva para mim? Siga a estrada leste até o Forte.',
    desc: 'Leve o barril de cerveja ao Capitão Rodrigo, no Forte de Rocha-Alta.', startItems: { ale_barrel: 1 },
    stages: [{ text: 'Entregue o barril ao Capitão Rodrigo no Forte.', obj: [{ type: 'deliver', item: 'ale_barrel', count: 1, npc: 'npc_007' }] }],
    done: 'Hah! O Tomé nunca falha. Diga a ele que pagamos em dobro.', rewards: { xp: 70, coins: 60, affinity: { npc_003: 10, npc_007: 10 } }
  },
  side_fish: {
    type: 'side', title: 'Peixe Fresco', giver: 'npc_005',
    offer: 'Os peixes andam ariscos, mas deixei caixotes no Posto de Pesca do lago. Traga 3 peixes e te dou minha velha lança de caça.',
    desc: 'Traga 3 peixes frescos para Joca.',
    stages: [{ text: 'Recolha 3 peixes nos caixotes do Lago Espelhado.', obj: [{ type: 'collect', item: 'fish', count: 3 }] }, { text: 'Entregue os peixes ao Joca.', obj: [{ type: 'deliver', item: 'fish', count: 3, npc: 'npc_005' }] }],
    done: 'Que belezura! Tome a lança — alcance maior, golpe mais seguro.', rewards: { xp: 70, items: { hunting_spear: 1 }, affinity: { npc_005: 15 } }
  },
  side_herbs: {
    type: 'side', title: 'Ervas para o Ensopado', giver: 'npc_006',
    offer: 'Meu ensopado precisa de Erva-Lúmen. Cresce na floresta, perto das samambaias. Traz 4 para mim?',
    desc: 'Colete 4 Ervas-Lúmen para Celeste.',
    stages: [{ text: 'Colete 4 Ervas-Lúmen na floresta.', obj: [{ type: 'collect', item: 'herb', count: 4 }] }, { text: 'Entregue as ervas a Celeste.', obj: [{ type: 'deliver', item: 'herb', count: 4, npc: 'npc_006' }] }],
    done: 'Sinta esse aroma! Dois ensopados por conta da casa.', rewards: { xp: 60, items: { stew: 2 }, affinity: { npc_006: 15 } }
  },
  side_patrol: {
    type: 'side', title: 'Patrulha da Estrada', giver: 'npc_014', requires: ['main_arrival'],
    offer: 'Esporos atacam viajantes na estrada a nordeste. Derrote 3 deles e a Guarda saberá recompensar.',
    desc: 'Derrote 3 esporos e volte ao Guarda Nuno.',
    stages: [{ text: 'Derrote 3 Esporos Sombrios.', obj: [{ type: 'kill', enemy: 'spore', count: 3 }] }, { text: 'Volte ao Guarda Nuno.', obj: [{ type: 'talk', npc: 'npc_014' }] }],
    done: 'Bom trabalho! Use esta insígnia com orgulho.', rewards: { xp: 90, coins: 30, items: { guard_badge: 1 }, affinity: { npc_014: 15 } }
  },
  side_tea: {
    type: 'side', title: 'O Chá da Floresta', giver: 'npc_010',
    offer: 'D-dizem que a Erva-Lúmen do oeste faz um chá maravilhoso... Poderia trazer 3?',
    desc: 'Traga 3 Ervas-Lúmen para Sayuri, em Hanamori.',
    stages: [{ text: 'Colete 3 Ervas-Lúmen.', obj: [{ type: 'collect', item: 'herb', count: 3 }] }, { text: 'Entregue as ervas a Sayuri.', obj: [{ type: 'deliver', item: 'herb', count: 3, npc: 'npc_010' }] }],
    done: 'Arigatou! Este chá é para você.', rewards: { xp: 100, items: { tea: 3 }, affinity: { npc_010: 20 } }
  },
  side_prayer: {
    type: 'side', title: 'Peregrinação ao Véu', giver: 'npc_012',
    offer: 'A Cachoeira do Véu, ao norte da floresta, é sagrada. Visite-a e traga notícias de sua pureza.',
    desc: 'Visite a Cachoeira do Véu e volte ao Padre Anselmo.',
    stages: [{ text: 'Visite a Cachoeira do Véu.', obj: [{ type: 'reach', x: -95, z: 510, r: 30, label: 'Cachoeira do Véu' }] }, { text: 'Volte ao Padre Anselmo.', obj: [{ type: 'talk', npc: 'npc_012' }] }],
    done: 'As águas ainda são puras. Santa Aurora seja louvada! Leve esta poção abençoada.', rewards: { xp: 80, items: { potion: 2 }, affinity: { npc_012: 15 } }
  }
};
// Favores gerados dinamicamente para habitantes comuns (missões de NPCs)
export const FAVOR_TEMPLATES = [
  { kind: 'fetch', item: 'fish', count: [1, 2], text: (n) => `Estou com vontade de peixe fresco. Me traz ${n}?` },
  { kind: 'fetch', item: 'radish', count: [2, 3], text: (n) => `Preciso de ${n} rabanetes para o jantar.` },
  { kind: 'fetch', item: 'herb', count: [1, 2], text: (n) => `Uma Erva-Lúmen curaria minha tosse... traz ${n}?` },
  { kind: 'fetch', item: 'bread', count: [1, 1], text: () => 'Não tive tempo de comprar pão hoje. Pode me trazer um?' },
  { kind: 'fetch', item: 'spore_essence', count: [1, 2], text: (n) => `Pesquiso a corrupção. Consegue ${n} Essência(s) de Esporo?` },
  { kind: 'deliver', text: (friend) => `Pode levar este recado ao(à) ${friend}? É importante!` }
];
