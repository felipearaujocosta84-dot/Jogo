/* Roteiro do Modo História: "O Eclipse Carmesim". */
window.HISTORIA = {
  prologo: [
    { quem: null, texto: 'Há mil anos, a Coroa do Eclipse foi partida em seis fragmentos para que ninguém pudesse dominá-la.' },
    { quem: null, texto: 'Esta noite, a lua sangra. Os fragmentos despertaram... e chamaram seus portadores.' },
    { quem: null, texto: 'Seis guerreiros. Um único trono. Quem reunir os fragmentos decidirá o destino do mundo.' }
  ],
  motivacao: {
    cavaleiro: 'Meu reino caiu na escuridão. Com a Coroa, eu o reergo — ou o enterro de vez.',
    samurai: 'Meu clã foi traído e queimado. A Coroa me dará a vingança que o fogo prometeu.',
    anjo: 'Fui exilado do céu por tocar este poder. Vou terminar o que comecei.',
    ronin: 'Jurei proteger o selo da Coroa. Se ele se rompeu, a culpa também é minha.',
    bruxa: 'Ordem, reis, deuses... tudo arde igual. A Coroa será o meu fósforo.',
    sombra: 'Uma voz me chama pelo nome desde o eclipse. Preciso descobrir de quem ela é.'
  },
  // falas antes de cada luta: [desafiante, oponente]
  confronto: {
    cavaleiro: 'Seu fragmento. Agora. Ou arranco junto com a sua alma.',
    samurai: 'Mais um que caminha até a fogueira por vontade própria.',
    anjo: 'Não tenho prazer em ferir você. Mas também não vou hesitar.',
    ronin: 'Respire. Concentre-se. E então tente me acertar.',
    bruxa: 'Ah, que olhar sério! Vamos ver se ele derrete.',
    sombra: '...Você fala demais para quem vai cair em silêncio.'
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
    sombra: 'Kagetora arrancou o Eclipse de dentro de si. A voz se calou. Pela primeira vez, a sombra era só dele.'
  }
};
