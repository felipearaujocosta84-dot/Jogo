/* Roteiro do Modo História: "O Eclipse Carmesim". */
window.HISTORIA = {
  prologo: [
    { quem: null, texto: 'Há mil anos, a Coroa do Eclipse foi partida em nove fragmentos para que ninguém pudesse dominá-la.' },
    { quem: null, texto: 'Esta noite, a lua sangra. Os fragmentos despertaram... e chamaram seus portadores.' },
    { quem: null, texto: 'Nove guerreiros. Um único trono. Quem reunir os fragmentos decidirá o destino do mundo.' }
  ],
  motivacao: {
    cavaleiro: 'Meu reino caiu na escuridão. Com a Coroa, eu o reergo — ou o enterro de vez.',
    samurai: 'Meu clã foi traído e queimado. A Coroa me dará a vingança que o fogo prometeu.',
    anjo: 'Fui exilado do céu por tocar este poder. Vou terminar o que comecei.',
    ronin: 'Jurei proteger o selo da Coroa. Se ele se rompeu, a culpa também é minha.',
    bruxa: 'Ordem, reis, deuses... tudo arde igual. A Coroa será o meu fósforo.',
    sombra: 'Uma voz me chama pelo nome desde o eclipse. Preciso descobrir de quem ela é.',
    elfa: 'O eclipse está secando a floresta ancestral. Se a Coroa é a causa, eu a arranco do mundo.',
    sombrio: 'Quebrei meu juramento para salvar um rei que me traiu. Com a Coroa, nenhum juramento me prenderá.',
    lendario: 'Dizem que só uma lenda pode carregar a Coroa sem se perder. Vim descobrir se as histórias sobre mim são verdade.',
    guerreira: 'O leque vermelho da minha mestra foi roubado na noite do eclipse. Onde estiver a Coroa, ele estará.'
  },
  // falas antes de cada luta: [desafiante, oponente]
  confronto: {
    cavaleiro: 'Seu fragmento. Agora. Ou arranco junto com a sua alma.',
    samurai: 'Mais um que caminha até a fogueira por vontade própria.',
    anjo: 'Não tenho prazer em ferir você. Mas também não vou hesitar.',
    ronin: 'Respire. Concentre-se. E então tente me acertar.',
    bruxa: 'Ah, que olhar sério! Vamos ver se ele derrete.',
    sombra: '...Você fala demais para quem vai cair em silêncio.',
    elfa: 'Cada árvore que caiu esta noite pede justiça. Comece a correr.',
    sombrio: 'Ajoelhe-se ou seja quebrado. Para mim, tanto faz.',
    lendario: 'Sem truques, sem pressa. Só a sua lâmina e a minha.',
    guerreira: 'Respire fundo. Quando o leque abrir, já terá acabado.'
  },
  chefe: {
    padrao: 'sombra',
    alternativo: 'cavaleiro',
    nome: 'Arauto do Eclipse',
    antes: [
      { quem: 'chefe', texto: 'Cinco fragmentos... e você os trouxe até mim. Obrigado, portador.' },
      { quem: 'jogador', texto: 'Então era você quem sussurrava no escuro.' },
      { quem: 'chefe', texto: 'Eu sou o Eclipse. Este corpo é apenas a minha lâmina. Entregue o último fragmento!' }
    ]
  },
  final: {
    cavaleiro: 'Kael ergueu a Coroa e a congelou no coração da cidadela. Nenhum rei voltará a usá-la — nem ele.',
    samurai: 'Homura queimou a Coroa nas chamas do templo. Das cinzas, seu clã renasceu sob um novo sol.',
    anjo: 'Seraphiel devolveu a luz da Coroa ao céu. As portas se abriram... e ele escolheu ficar na Terra.',
    ronin: 'Mestre Jinsei selou a Coroa no fundo do rio. Voltou a caminhar, um pouco mais leve.',
    bruxa: 'Vermília colocou a Coroa... e riu. O mundo não acabou. Ainda. Ela tem planos melhores.',
    sombra: 'Kagetora arrancou o Eclipse de dentro de si. A voz se calou. Pela primeira vez, a sombra era só dele.',
    elfa: 'Lyrael plantou a Coroa sob a árvore ancestral. As raízes a envolveram, e a floresta voltou a respirar.',
    sombrio: 'Morvane quebrou a Coroa sobre o joelho. Sem juramento e sem rei, ele finalmente escolheu a quem servir: ninguém.',
    lendario: 'Aldren deixou a Coroa no altar do santuário e seguiu caminhando. A lenda ganhou mais um capítulo — e ele, um pouco de paz.',
    guerreira: 'A Guerreira recuperou o leque vermelho e o abriu diante da Coroa. Com um único giro, o eclipse se partiu.'
  }
};

// falas dos lutadores do elenco Android (definidas em personagens.js, que carrega antes)
(function () {
  const H = window.HISTORIA, P = window.PERSONAGENS;
  for (const id in P) {
    const h = P[id].historia; if (!h) continue;
    if (h.motivacao && !H.motivacao[id]) H.motivacao[id] = h.motivacao;
    if (h.confronto && !H.confronto[id]) H.confronto[id] = h.confronto;
    if (h.final && !H.final[id]) H.final[id] = h.final;
  }
})();
