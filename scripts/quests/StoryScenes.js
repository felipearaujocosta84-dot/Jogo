// Roteiro das cenas cinematográficas.
// who: 'mira' (personagem jogável), id de NPC, 'malkor', 'kage', 'narrator'
// shot: 'establish' (plano aberto do local), 'wide' (os dois em cena), 'close' (rosto de quem fala), 'over' (sobre o ombro)
// anim: animação original a tocar (NPC: wave, bow, think, idle, drink; protagonista: idle, strut, pickup, block)
// choices: [{ label, set: { flag: valor }, affinity: { npc: n } }]   if: { flag: valor } mostra a fala só nessa condição
// actor: invoca uma figura temporária na cena (projeção do vilão)
export const SCENES = {
  intro: { focus: { x: 0, z: -30 }, lines: [
    { who: 'narrator', shot: 'establish', text: 'Há séculos, o Coração de Aurora iluminava todos os reinos. Numa noite sem estrelas, ele se partiu em fragmentos.' },
    { who: 'narrator', shot: 'establish', text: 'Desde então, o Micélio cresce nas sombras, e máquinas antigas voltam a andar.' },
    { who: 'mira', shot: 'close', anim: 'idle', text: 'Onde... estou? Não lembro de nada. Só desta marca brilhando no meu pulso.' },
    { who: 'mira', shot: 'over', text: 'Há uma vila logo adiante. Talvez alguém lá saiba quem eu sou.' }
  ] },
  c1_isolda: { lines: [
    { who: 'npc_001', shot: 'close', anim: 'wave', text: 'Uma forasteira! Sou Isolda Varenne, prefeita de Pedravale. Você chegou em boa hora... ou em má hora.' },
    { who: 'mira', shot: 'over', text: 'Acordei na estrada sem memória. Meu nome é {nome}. Só isso eu sei.' },
    { who: 'npc_001', shot: 'close', anim: 'think', text: 'Essa marca no seu pulso... Já vi desenhos assim nos vitrais da capela. Fique conosco. Tome esta espada de treino.' },
    { who: 'npc_001', shot: 'wide', anim: 'bow', text: 'E fale com o Padre Anselmo. Marcas iguais à sua surgiram pela vila esta noite.' }
  ] },
  c1_marks: { lines: [
    { who: 'npc_012', shot: 'close', anim: 'bow', text: 'Três marcas, e todas apontam para você. As escrituras chamam esse símbolo de "Selo da Guardiã".' },
    { who: 'mira', shot: 'over', text: 'Guardiã de quê?' },
    { who: 'npc_012', shot: 'close', anim: 'think', text: 'Da Aurora, minha filha. Mas a última Guardiã morreu há trezentos anos. Que Santa Aurora nos proteja.' }
  ] },
  c1_messenger: { lines: [
    { who: 'npc_005', shot: 'close', anim: 'wave', text: 'Ufa! Achei que ia virar adubo de cogumelo! Obrigado, {nome}!' },
    { who: 'npc_005', shot: 'close', anim: 'think', text: 'Escuta: no Forte de Rocha-Alta, os portões amanheceram abertos três noites seguidas. E ninguém viu os guardas.' },
    { who: 'mira', shot: 'wide', text: 'Portões não se abrem sozinhos. Vou até o Forte.' }
  ] },
  ch2: { focus: { x: 205, z: -120 }, lines: [{ who: 'narrator', shot: 'establish', text: 'Capítulo 2 — A Vila Esquecida. O Forte de Rocha-Alta guarda a estrada leste... e um segredo.' }] },
  c2_rodrigo: { lines: [
    { who: 'npc_007', shot: 'close', anim: 'idle', text: 'Portões abertos? Bobagem de pescador. Meus homens estão em patrulha.' },
    { who: 'mira', shot: 'over', text: 'Então por que há pegadas de metal saindo do seu Forte, Capitão?' },
    { who: 'npc_007', shot: 'close', anim: 'think', text: '...Faça o que quiser. Mas não encoste no meu portão.' }
  ] },
  c2_letter: { lines: [
    { who: 'mira', shot: 'close', anim: 'pickup', text: 'Uma carta com o selo do Forte... "Rodrigo: abra os portões por três noites e sua filha será curada da febre cinzenta. — M."' },
    { who: 'mira', shot: 'over', text: 'M.? Quem quer que seja, comprou o Capitão com a vida da filha dele.' }
  ] },
  c2_judgment: { lines: [
    { who: 'mira', shot: 'over', text: 'Encontrei sua carta, Rodrigo. "M." prometeu curar sua filha.' },
    { who: 'npc_007', shot: 'close', anim: 'think', text: 'Malkor... o Arauto Cinzento. A febre cinzenta é obra dele. Ele cria a doença e vende a cura. Eu não tinha escolha.' },
    { who: 'npc_007', shot: 'close', text: 'Faça o que achar justo, Guardiã.', choices: [
      { label: '🤝 Poupar Rodrigo — ele lutará ao nosso lado', set: { rodrigo: 'spared' }, affinity: { npc_007: 30, npc_001: -5 } },
      { label: '⚖️ Entregá-lo à justiça de Pedravale', set: { rodrigo: 'arrested' }, affinity: { npc_007: -30, npc_001: 15 } }
    ] },
    { who: 'npc_007', shot: 'close', anim: 'bow', if: { rodrigo: 'spared' }, text: 'Obrigado. Juro pela minha espada: quando Malkor vier, eu estarei lá.' },
    { who: 'npc_001', shot: 'wide', if: { rodrigo: 'arrested' }, text: 'A guarda levará o Capitão. Pedravale não perdoa traidores, mas cuidará da filha dele.' },
    { who: 'narrator', shot: 'wide', text: 'Um estrondo de metal ecoa no portão. A Sentinela de Malkor chegou.' }
  ] },
  ch3: { focus: { x: 20, z: 320 }, lines: [{ who: 'narrator', shot: 'establish', text: 'Capítulo 3 — A Floresta Proibida. Sob as raízes de Lúmen, a luz antiga ainda respira.' }] },
  c3_fennel: { lines: [
    { who: 'npc_008', shot: 'close', anim: 'think', text: 'A marca da Guardiã... Esperei a vida inteira para vê-la de novo.' },
    { who: 'mira', shot: 'over', text: 'Você sabe o que ela significa?' },
    { who: 'npc_008', shot: 'close', anim: 'bow', text: 'Significa que o Rei Micélio, nas Ruínas de Velharia, guarda um Fragmento de Aurora. Traga-me cogumelos ametista e eu despertarei o caminho.' }
  ] },
  c3_runes: { lines: [
    { who: 'narrator', shot: 'wide', text: 'As runas acendem em sequência. Um feixe de luz atravessa a floresta, apontando para as Ruínas de Velharia.' },
    { who: 'mira', shot: 'close', anim: 'strut', text: 'O caminho está aberto. Rei Micélio, aí vou eu.' }
  ] },
  c3_vision: { actor: { who: 'malkor', dist: 6 }, lines: [
    { who: 'malkor', shot: 'close', text: 'Então a Guardiã renasceu. Que adorável. Eu esperei trezentos anos por este reencontro.' },
    { who: 'mira', shot: 'over', anim: 'block', text: 'Você é Malkor. O homem por trás da febre cinzenta, dos autômatos, de tudo isso.' },
    { who: 'malkor', shot: 'close', text: 'Eu sou o crepúsculo que encerra a dor da luz. Procure os monges do Oriente, se quiser saber quem você foi. Eles mentiram para você antes.' }
  ] },
  ch4: { focus: { x: 470, z: 60 }, lines: [{ who: 'narrator', shot: 'establish', text: 'Capítulo 4 — O Reino Oriental. Sob as cerejeiras de Hanamori, um segredo de trezentos anos espera.' }] },
  c4_kenshin: { lines: [
    { who: 'npc_009', shot: 'close', anim: 'bow', text: 'Bem-vinda, viajante. Sinto o peso de uma pergunta antiga em você.' },
    { who: 'mira', shot: 'over', text: 'Malkor disse que os monges sabem quem eu fui.' },
    { who: 'npc_009', shot: 'close', anim: 'think', text: 'Respostas exigem calma. Participe da cerimônia do chá. Sayuri a preparará.' }
  ] },
  c4_tea_attack: { lines: [
    { who: 'npc_010', shot: 'close', anim: 'think', text: 'O chá está... espere. Ouve isso? Passos de metal!' },
    { who: 'mira', shot: 'wide', anim: 'block', text: 'Fique atrás de mim, Sayuri!' }
  ] },
  c4_kage: { actor: { who: 'kage', dist: 7 }, lines: [
    { who: 'kage', shot: 'close', text: 'Eu era o protetor deste castelo. Malkor me deu um corpo que não sente dor. Agora eu protejo o crepúsculo.' },
    { who: 'mira', shot: 'over', text: 'Ainda dá tempo de lembrar quem você era, Kage.' },
    { who: 'kage', shot: 'close', text: 'Lembrar dói. Lute.' }
  ] },
  c4_revelation: { lines: [
    { who: 'npc_009', shot: 'close', anim: 'bow', text: 'O Selo do Oriente reconhece você. Há trezentos anos, a Guardiã Aurélia selou Malkor... e morreu fazendo isso.' },
    { who: 'npc_009', shot: 'close', anim: 'think', text: 'Nós, monges, guardamos sua alma no selo até que um novo corpo nascesse. Você é ela, {nome}. Ou o que restou dela.' },
    { who: 'mira', shot: 'over', text: 'Então eu já enfrentei Malkor uma vez.', choices: [
      { label: '🔥 "E vou vencê-lo de novo."', set: { resolve: 'brave' }, affinity: { npc_009: 10 } },
      { label: '🌙 "Mas desta vez, quero sobreviver."', set: { resolve: 'hope' }, affinity: { npc_009: 10 } }
    ] },
    { who: 'npc_009', shot: 'close', text: 'O segundo fragmento está no Templo de Itzaru, na selva do sudoeste. Que a luz guie seus passos.' }
  ] },
  ch5: { focus: { x: -420, z: -380 }, lines: [{ who: 'narrator', shot: 'establish', text: 'Capítulo 5 — O Templo Perdido. A selva de Itzaru engoliu reis, exércitos... e um segundo fragmento.' }] },
  c5_ixchel: { lines: [
    { who: 'npc_011', shot: 'close', anim: 'wave', text: 'A Guardiã em pessoa! Sou Ixchel. Já perdi dois chapéus naquele templo — não pretendo perder um terceiro.' },
    { who: 'npc_011', shot: 'close', anim: 'think', text: 'Para abrir a Parede do Enigma, precisamos da Chave de Jade. Está na boca da Cabeça de Pedra, depois das armadilhas.' }
  ] },
  c5_wall: { lines: [{ who: 'narrator', shot: 'wide', text: 'Os glifos brilham e a parede treme. Dentro da pirâmide, algo enorme desperta.' }] },
  c5_tyrant: { lines: [
    { who: 'npc_011', shot: 'wide', anim: 'think', text: 'Aquilo não é uma estátua... É o Tirano de Itzaru! Cuidado com o pisão dele!' },
    { who: 'mira', shot: 'close', anim: 'block', text: 'Ixchel, para trás. Este é meu.' }
  ] },
  c5_twist: { lines: [
    { who: 'mira', shot: 'close', anim: 'pickup', text: 'O segundo fragmento... e uma carta. "Irmão, eu selarei Malkor com a Guardiã. Se eu falhar, perdoe-me. — Fennel."' },
    { who: 'mira', shot: 'over', text: 'Fennel... Malkor é irmão de Fennel? Ele sabia de tudo desde o começo!' }
  ] },
  ch6: { focus: { x: -95, z: 520 }, lines: [{ who: 'narrator', shot: 'establish', text: 'Capítulo 6 — O Último Confronto. No Pico do Véu, o crepúsculo eterno se prepara para cair.' }] },
  c6_isolda: { lines: [
    { who: 'npc_001', shot: 'close', anim: 'wave', text: '{nome}! Os vigias viram luzes cinzentas no Pico do Véu. Pedravale está com você.' },
    { who: 'npc_001', shot: 'close', anim: 'think', if: { shardTo: 'npc_001' }, text: 'O fragmento que você me confiou brilha mais forte a cada dia. Leve-o — será necessário.' },
    { who: 'npc_001', shot: 'close', anim: 'think', if: { rodrigo: 'spared' }, text: 'E Rodrigo voltou com seus homens. Diz que deve isso a você.' },
    { who: 'mira', shot: 'over', text: 'Antes de partir, preciso de respostas. Fennel tem muito a explicar.' }
  ] },
  c6_fennel: { lines: [
    { who: 'npc_008', shot: 'close', anim: 'think', text: 'Você encontrou minha carta. Sim. Malkor é meu irmão. Eu o ajudei a selar... e o ajudei a escapar, por fraqueza.' },
    { who: 'npc_008', shot: 'close', anim: 'bow', if: { shardTo: 'npc_008' }, text: 'Você confiou em mim o primeiro fragmento. Eu não o traí. Use-o para acabar com isso.' },
    { who: 'mira', shot: 'over', text: 'O que eu faço com você, Fennel?', choices: [
      { label: '💚 Perdoá-lo — todos merecem redenção', set: { fennel: 'forgiven' }, affinity: { npc_008: 25 } },
      { label: '🗡️ Exilá-lo da floresta', set: { fennel: 'exiled' }, affinity: { npc_008: -25, npc_001: 10 } }
    ] },
    { who: 'npc_008', shot: 'close', if: { fennel: 'forgiven' }, text: 'Então eu lutarei. Sei a fraqueza dele: a lâmina precisa da presa de um Tirano. Procure Bruno.' },
    { who: 'npc_008', shot: 'close', if: { fennel: 'exiled' }, text: 'Eu partirei. Mas ouça: a lâmina precisa da presa de um Tirano. Procure Bruno.' }
  ] },
  c6_blade: { lines: [
    { who: 'npc_002', shot: 'close', anim: 'think', text: 'Nunca forjei algo assim. O aço canta quando você o segura, {nome}.' },
    { who: 'mira', shot: 'over', anim: 'strut', text: 'A Lâmina da Aurora. Agora sim, Malkor.' }
  ] },
  c6_siege: { focus: { x: 0, z: -10 }, lines: [
    { who: 'narrator', shot: 'establish', text: 'Fumaça sobe de Pedravale. O exército de Malkor invadiu a praça.' },
    { who: 'npc_001', shot: 'close', anim: 'wave', text: '{nome}! Eles querem os fragmentos! Defenda a praça!' },
    { who: 'npc_007', shot: 'wide', if: { rodrigo: 'spared' }, text: 'Guarda do Forte, comigo! Pela Guardiã!' }
  ] },
  c6_malkor: { actor: { who: 'malkor', dist: 8, real: true }, lines: [
    { who: 'malkor', shot: 'establish', text: 'Trezentos anos, Aurélia. Ou devo chamá-la de {nome} agora?' },
    { who: 'mira', shot: 'over', anim: 'block', text: 'Chame como quiser. Hoje o crepúsculo termina.' },
    { who: 'malkor', shot: 'close', text: 'A luz só traz dor. Eu ofereço descanso eterno. Junte-se a mim, e ninguém mais sofrerá.', choices: [
      { label: '⚔️ "Nunca."', set: { final: 'defy' } },
      { label: '🕊️ "Ainda há tempo de parar, Malkor."', set: { final: 'mercy' } }
    ] },
    { who: 'malkor', shot: 'close', if: { final: 'mercy' }, text: 'Misericórdia? Fennel disse o mesmo, antes de me trair. Prepare-se!' },
    { who: 'malkor', shot: 'close', if: { final: 'defy' }, text: 'Então caia com a sua luz!' }
  ] },
  ending: { focus: { x: -95, z: 520 }, lines: [
    { who: 'narrator', shot: 'establish', text: 'Malkor cai de joelhos. Os fragmentos se erguem do chão e se unem nas mãos de {nome}.' },
    { who: 'mira', shot: 'close', anim: 'strut', text: 'O Coração de Aurora... está inteiro de novo.' },
    { who: 'narrator', shot: 'establish', if: { final: 'mercy' }, text: 'Diante da luz, Malkor chora. O Arauto Cinzento se torna apenas um velho sábio, e parte em silêncio para expiar seus erros.' },
    { who: 'narrator', shot: 'establish', if: { final: 'defy' }, text: 'A luz consome o Arauto Cinzento. Do crepúsculo eterno, resta apenas cinza levada pelo vento.' },
    { who: 'narrator', shot: 'establish', if: { fennel: 'forgiven' }, text: 'Fennel cuida do irmão nos anos seguintes. A floresta volta a respirar.' },
    { who: 'narrator', shot: 'establish', if: { rodrigo: 'spared' }, text: 'Rodrigo volta a comandar o Forte, e sua filha se cura com a luz da Aurora.' },
    { who: 'narrator', shot: 'establish', if: { rodrigo: 'arrested' }, text: 'Rodrigo cumpre sua pena; sua filha é criada pela vila, que a chama de "pequena aurora".' },
    { who: 'narrator', shot: 'establish', text: 'E {nome}, a Guardiã que voltou, continua a caminhar pelos Reinos de Aurora. Há sempre um novo horizonte.' },
    { who: 'narrator', shot: 'establish', text: 'FIM — Obrigado por jogar Reinos de Aurora. O mundo continua aberto para exploração.' }
  ] }
};
