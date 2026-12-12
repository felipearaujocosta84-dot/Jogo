// Falas dos personagens principais quando sao NPCs. Cada um tem a sua voz.
// greet[n] = por nivel de amizade (0 estranho, 1 conhecido, 2 amigo, 3 melhor amigo)
// about[idDoJogador] = falas especiais dependendo de QUEM o jogador escolheu
RPG.CHAR_DIALOGUE = {
  hero: {
    greet: [['...Oi. Você também ouve o rio cantar?', 'Prazer. Eu sou Ren. Não lembro de muita coisa além disso.'], ['Ei. Pescou alguma coisa hoje? Eu só pesquei uma bota.', 'Bom te ver.'], ['Sabia que eu ia te encontrar aqui. Sorte? Talvez.'], ['Você é a primeira lembrança boa que eu tenho. Sério.']],
    night: ['A taverna é barulhenta, mas é quente. Senta aí.', 'Não consigo dormir. Fico tentando lembrar de onde vim.'],
    chat: ['Acordei na margem do rio sem memória. O Ancião Bento diz que caí junto com uma estrela.', 'Treino com a espada todo dia. Parece que meu corpo lembra o que minha cabeça esqueceu.', 'Às vezes sonho com um castelo de cristal. Estranho, né?', 'Prometi a mim mesmo: se eu não sei quem fui, vou escolher quem quero ser.'],
    ambient: ['Hmm...', 'O rio está agitado hoje.', 'Mais um peixe que fugiu.'],
    likes: ['flor_aurora', 'pao'], likeReply: 'Pra mim? ...Obrigado. De verdade.',
    about: { rosa: ['A Momo me desafiou de novo hoje. Perdi. Ela comemorou por meia hora.'], samurai: ['Kuro... você luta como alguém que já perdeu algo importante.'], zombie: ['Zeca! Seu ensopado me deixou com a língua azul. Valeu a pena.'] },
  },
  rosa: {
    greet: [['Opa! Cara nova! Quer duelar? Não? Que tal agora? E agora?', 'Eu sou a Momo! Futura maior espadachim do Vale! Anota aí!'], ['Ei, ei! Lembra de mim? Claro que lembra, eu sou inesquecível!'], ['Parceiro(a)! Hoje eu treino, você treina, e depois doce! Combinado?'], ['Você é minha pessoa favorita do mundo. Depois do meu irmão. Empatado, vai.']],
    night: ['Zzz... hein? Não tava dormindo! Tava... meditando!', 'Mamãe diz que espadachim que dorme cedo acorda forte.'],
    chat: ['Sabia que eu dou 300 golpes por dia? Hoje dei 301! Recorde!', 'O Piko é meu irmão mais novo. Ele lê livros de monstros e eu bato nos monstros. Time perfeito!', 'Um dia eu vou vencer o Kuro. Ele nem sorri quando ganha! Que raiva!', 'Doce de mel do Tico é o melhor doce do UNIVERSO. Não discuta.', 'Quando a gente perde, tem que levantar rindo. Assim o perdedor é o chão!'],
    ambient: ['Hyah! Hyah!', 'Mais um! Mais um!', 'Cadê meu doce?'],
    likes: ['doce_mel', 'flor_aurora'], likeReply: 'AAAAH! É PRA MIM?! Você é o máximo! O MÁ-XI-MO!',
    about: { rosaboy: ['Maninho! Mamãe mandou você voltar antes do jantar! E levar pão!'], samurai: ['Kuro?! Duela comigo! Agora! ...Ele nunca aceita. Você aceita, né?'], sheep: ['Nuvem! Você dormiu no meio do treino de novo! Foi fofo, mas não pode!'], hero: ['Ren! Revanche amanhã! E dessa vez eu ganho... de novo!'] },
  },
  rosaboy: {
    greet: [['Ah! D-desculpa, não vi você aí. Eu sou o Piko...', 'V-você gosta de monstros? Quer dizer, de ler sobre eles?'], ['Oi! Hoje li sobre o Golem de Musgo. Ele é enorme!'], ['Sabe, perto de você eu quase não gaguejo.'], ['Você é tipo... meu herói. Mas não conta pra Momo, ela fica com ciúmes.']],
    night: ['A Momo ronca. Muito. Tipo um javali.', 'Estou lendo sob a vela... só mais um capítulo.'],
    chat: ['Slimes têm 97% de água e 3% de vontade de pular. Li num livro.', 'Lobos sombrios atacam em grupo. A dica é atacar o alfa primeiro!', 'A Momo é corajosa demais. Eu sou... cuidadoso. Alguém precisa ser.', 'Quando fico com medo eu giro a espada sem parar. Funciona, mas fico tonto.', 'O Mestre Orvalho me empresta livros. Ele tem cheiro de biblioteca.'],
    ambient: ['Hmm, página 142...', 'Que interessante...', 'Ah! Uma borboleta!'],
    likes: ['flor_aurora', 'cogumelo'], likeReply: 'P-pra mim? Vou guardar dentro do meu livro favorito!',
    about: { rosa: ['M-mana! Você esqueceu a espada em casa de novo...'], sasifu: ['Sasifu, seu capuz é de gato mesmo? Posso... tocar nas orelhas?'], elf: ['Lira! Pode me ensinar o nome das plantas de novo?'] },
  },
  sasifu: {
    greet: [['...Hm. Você tá no meu sol...', 'Sasifu. Só Sasifu... Sobrenome dá muito trabalho...'], ['Ah, você de novo... Trouxe peixe?...'], ['...Senta aí. O sol tá bom pra dois...'], ['...Se alguém te incomodar, me avisa. Eu acordo. Talvez...']],
    night: ['...A noite é a melhor hora. Tudo fica quieto...', '...Não tô acordado. Você tá sonhando...'],
    chat: ['...O capuz? É de gato. Não, não vou explicar...', '...Já fui ladrão. Agora sou só... um cara que gosta de lugares altos...', '...O peixe do mercado é bom. O do rio é melhor. Roubado é o melhor... brincadeira... talvez...', '...Sabe o que é bom? Não fazer nada. Pouca gente sabe fazer direito...', '...Os Corvos do Leste... já fiz negócio com eles. Não recomendo...'],
    ambient: ['...zzz...', '...hmm...', '...que preguiça...'],
    likes: ['pao', 'ensopado'], likeReply: '...Comida? Pra mim?... Tá. Agora somos amigos. É assim que funciona...',
    about: { zombie: ['...Zeca. Você cheira a ensopado e terra. Combinação estranha... gostei...'], samurai: ['...O samurai me olha como se eu fosse roubar a espada dele... eu não ia... hoje...'] },
  },
  samurai: {
    greet: [['...Kuro. Viajante. Busco um rival digno.', 'Sua postura é fraca. Mas seus olhos são fortes.'], ['Você voltou. Bom.'], ['Treinar ao seu lado é uma honra.'], ['Você é o rival que eu procurava. E o amigo que eu não procurava.']],
    night: ['A lâmina descansa. O espírito, não.', 'O pôr do sol na colina... silencioso. Como deve ser.'],
    chat: ['Uma espada não mente. Quem a empunha, sim.', 'Perdi meu mestre numa tempestade de cristal. Desde então, sigo o vento.', 'A garota de cabelo rosa me desafia todo dia. Ela é... persistente.', 'Velocidade sem foco é só vento. Foco sem velocidade é só pedra.', 'Ao entardecer, na Colina do Pôr do Sol, aceito duelos dos que forem dignos.'],
    ambient: ['...', 'Hm.', '*afia a lâmina*'],
    likes: ['katana_lua', 'pao'], likeReply: 'Um presente... Aceito. E não esquecerei.',
    about: { rosa: ['Momo. Seu golpe é rápido. Sua guarda é inexistente. Corrija.'], sasifu: ['Mantenha as mãos onde eu possa vê-las, gato.'], hero: ['Ren. Você esqueceu o passado, mas sua espada não.'] },
  },
  zombie: {
    greet: [['AAAH! Desculpa! Esqueço que eu assusto. Oi! Sou o Zeca! Ainda tenho todos os dedos, quer contar?', 'Calma, eu sou um zumbi vegetariano. Bom, quase.'], ['Ei, amigão! Seu cérebro tá seguro comigo! Hahaha... é piada.'], ['Você é a única pessoa que não sai correndo. Isso significa muito, sabia?'], ['Melhor amigo! Se eu tivesse coração batendo, ele bateria por você!']],
    night: ['A fogueira é minha amiga. Ela não grita quando me vê.', 'De noite os guardas ficam mais nervosos comigo. Fico aqui fora mesmo.'],
    chat: ['Não posso entrar na cidade. Os guardas dizem que "atrapalho o comércio". Ai.', 'Eu cozinhava antes de... você sabe. Morrer um pouquinho.', 'Meu ensopado de cogumelo saltitante é lendário! Pena que ninguém prova.', 'Pior parte de ser zumbi? O cheiro. Melhor parte? Não sentir frio!', 'Ei, se alguém perguntar, meu braço sempre foi dessa cor.'],
    ambient: ['Lálálá...', 'Hmm, falta sal...', 'Ninguém me ama... brincadeira! Eu me amo!'],
    likes: ['cogumelo', 'presa_javali', 'ensopado'], likeReply: 'Ingredientes!! Você me conhece MESMO! Vou te fazer um prato especial!',
    about: { sheep: ['Nuvem! Você é a única que dorme do meu lado sem medo. Bom, você dorme do lado de qualquer coisa.'], elf: ['A Lira diz que eu sou "matéria orgânica em transição". Achei bonito.'] },
  },
  sheep: {
    greet: [['Bééé... ah, desculpa... *boceja* oi... eu sou a Nuvem...', 'Quer deitar na grama também? Tá quentinha...'], ['Ah, é você... *sorri* ...bom dia... ou boa noite?'], ['Você tem cheiro de aventura... e de pão... gosto dos dois...'], ['Quando você está por perto, eu durmo melhor... é um elogio...']],
    night: ['Zzz... cinco ovelhas... seis... eu...', '...as estrelas parecem carneirinhos... né?'],
    chat: ['Eu cuido das ovelhas da vila... às vezes elas cuidam de mim...', 'Minha canção faz qualquer um dormir... até monstro... até eu...', 'Os chifres? Nasceram assim... a Dita disse que são fofos...', 'Uma vez dormi no pasto e acordei na Floresta... ninguém sabe como... nem eu...', 'Sabia que nuvens de verdade são feitas de água? ...eu sou feita de sono...'],
    ambient: ['*boceja*', 'Zzz...', 'Bééé...'],
    likes: ['flor_aurora', 'pao', 'doce_mel'], likeReply: 'Pra mim...? Vou dormir abraçando... obrigada...',
    about: { lumi: ['Lumi... você brilha igual à lua... dá sono bom...'], zombie: ['Zeca é quentinho... perto da fogueira dele...'], rosa: ['Momo grita muito... mas é um grito fofo...'] },
  },
  elf: {
    greet: [['Pare. Você está pisando num cogumelo de 200 anos. ...Brincadeira. São 180.', 'Sou Lira, guardiã desta floresta. Diga o que quer e não corte nada.'], ['Ah, o(a) humano(a) educado(a). Raridade.'], ['A floresta fala bem de você. Eu concordo... um pouco.'], ['Você é parte da floresta agora. Isso é o maior elogio que um elfo pode fazer.']],
    night: ['Os vagalumes são as estrelas da floresta. Não os assuste.', 'À noite a Árvore Anciã sonha. Fale baixo.'],
    chat: ['Humanos cortam árvores para fazer casas. Depois reclamam que não há sombra.', 'A Árvore Anciã tem mais de mil anos. Ela viu o reino nascer e vai ver o reino passar.', 'Algo está envenenando a floresta. Cristais escuros. Sinto o gosto nas raízes.', 'Os animais confiam em quem caminha devagar. Tente.', 'Já ouviu a floresta à noite? Ela sussurra. Por isso o nome, gênio.'],
    ambient: ['Shh. Ouça.', 'As folhas estão inquietas.', 'Hmph, humanos.'],
    likes: ['flor_aurora', 'erva_lua'], likeReply: 'Uma flor... colhida com respeito, espero. ...Obrigada.',
    about: { lumi: ['Lumi. Sua magia de luar faz as flores noturnas abrirem cedo. Pare. ...Ou não, ficou bonito.'], zombie: ['Morto-vivo. Tecnicamente você é adubo ambulante. Respeito isso.'], hero: ['Você... cheira a poeira de estrela. Interessante.'], rosaboy: ['Piko, a planta ali se chama Língua-de-Sapo. Não lamba.'] },
  },
  lumi: {
    greet: [['Ah! B-boa noite... quer dizer, bom dia! Eu sou a Lumi.', 'Desculpa, eu estava contando estrelas. De dia elas se escondem, mas eu sei onde estão.'], ['Oi de novo! Hoje a lua vai nascer cheia, sabia?'], ['Guardei um pouquinho de luar pra você. Tá aqui... na minha varinha.'], ['Quando você está perto, minha magia brilha mais. Acho que é porque fico feliz.']],
    night: ['Olha, olha! Aquela estrela piscou pra gente!', 'À noite minha varinha fica quentinha. É a lua dizendo oi.'],
    chat: ['Minha avó dizia que as ovelhas guardam sonhos na lã. Por isso eu durmo tão bem!', 'A lua crescente é a minha favorita. Ela parece um sorriso de lado.', 'Eu ainda erro alguns feitiços... ontem fiz chover purpurina na padaria.', 'Se você se machucar, me chama. Barreira de luar! ...Ela é pequenininha, mas funciona.', 'Meus chifres crescem em espiral. Toda primavera dou uma voltinha a mais!'],
    ambient: ['Brilha, brilha...', 'Hmm, cadê a lua?', '*ajeita o macacão*'],
    likes: ['erva_lua', 'flor_aurora', 'doce_mel'], likeReply: 'P-pra mim?! Vou guardar perto da janela, onde a lua bate. Obrigada!',
    about: { sheep: ['Nuvem! Outra ovelhinha! Vamos contar estrelas juntas hoje? ...Você já dormiu, né?'], elf: ['Lira, a erva-da-lua cresceu de novo no meu jardim! Você me ensina a secar?'], rosaboy: ['Piko, eu li no seu livro que as estrelas são sóis distantes. Que medo... e que lindo!'] },
  },
};

// Conversas entre NPCs (aparecem em baloes quando eles se encontram)
RPG.NPC_CHATS = [
  // Vila Trigal
  { a: 'joaquim', b: 'marta', lines: [['a', 'Marta, os slimes voltaram pro trigo!'], ['b', 'De novo? Eles adoram a nossa colheita.'], ['a', 'Pelo menos não comem a cevada.']] },
  { a: 'nina', b: 'barnabe', lines: [['a', 'Vovô, conta de novo a história da estrela que caiu?'], ['b', 'Depois do jantar, pequena.'], ['a', 'Você sempre dorme no meio!']] },
  { a: 'lia', b: 'celia', lines: [['a', 'Dona Célia, trouxe as flores da manhã!'], ['b', 'Lindas, Lia. Vou pôr na janela da venda.']] },
  { a: 'theo', b: 'lia', lines: [['a', 'Lia! Tem carta pra você!'], ['b', 'É do meu primo de Aurélia?'], ['a', 'Não sei, eu só entrego... mas tem cheiro de doce.']] },
  { a: 'theo', b: 'barnabe', lines: [['b', 'Alguma notícia da capital, Theo?'], ['a', 'O Capitão Victor dobrou a guarda no portão.'], ['b', 'Hmm. Tempos estranhos.']] },
  // Aurélia e castelo
  { a: 'aldric', b: 'elena', lines: [['a', 'Os cristais escuros já chegaram à floresta, Elena.'], ['b', 'Então precisamos de heróis, não de muralhas.']] },
  { a: 'merlin', b: 'aldric', lines: [['a', 'Majestade, as estrelas estão fora do lugar.'], ['b', 'Fale como gente, Merlin.'], ['a', '...Algo ruim está vindo.']] },
  { a: 'livia', b: 'elena', lines: [['a', 'Mãe, posso ir ao mercado sozinha?'], ['b', 'Com o Lucas por perto, pode.'], ['a', 'Ele fica me olhando o tempo todo!']] },
  { a: 'rafael', b: 'livia', lines: [['b', 'Rafael, você treinou com o Capitão de novo?'], ['a', 'E ganhei! ...Uma vez. De cinco.']] },
  { a: 'victor', b: 'rafael', lines: [['a', 'Guarda alta, Alteza!'], ['b', 'Está alta!'], ['a', 'Mais alta. Inimigo não espera.']] },
  { a: 'lucas', b: 'livia', lines: [['b', 'Lucas, relaxa, ninguém vai me sequestrar no jardim.'], ['a', 'É meu dever, Alteza.']] },
  // Taverna
  { a: 'paulo', b: 'leo', lines: [['a', 'Léo, toca aquela do javali dourado!'], ['b', 'Pela décima vez hoje?'], ['a', 'Os clientes pedem! ...Eu peço.']] },
  { a: 'theo', b: 'merlin', lines: [['a', 'Mestre Merlin, é verdade que o senhor tem 300 anos?'], ['b', 'Duzentos e oitenta e sete. Não me envelheça.']] },
  { a: 'leo', b: 'marco', lines: [['b', 'Mapeei a Ponte Velha hoje. Quase caí no rio.'], ['a', 'Isso dá uma balada! "O cartógrafo molhado"!']] },
  { a: 'otavio', b: 'kael', lines: [['a', 'Você não era dos Corvos?'], ['b', 'Era. Agora só bebo chá.'], ['a', '...Vou contar meu troco duas vezes.']] },
  // Natureza
  { a: 'faelan', b: 'sylvanus', lines: [['a', 'Guardião, as raízes do leste estão escurecendo.'], ['b', 'Eu sinto, Faelan. A floresta tem febre.']] },
];
