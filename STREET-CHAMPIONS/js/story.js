/* STREET CHAMPIONS — Modo História: narrativa original, introdução cinematográfica,
   diálogos, rivalidades, desafios, chefe final e encerramentos individuais. */
'use strict';
(function (SC) {
  // estágios: 0 urbana, 1 templo, 2 castelo, 3 floresta, 4 subterrânea
  SC.STORY = {
    intro: [
      { text: 'Há mil anos, os mundos viviam separados por muralhas invisíveis. Encanadores, espíritos, deuses e heróis velozes jamais se cruzavam.', scene: 'stars' },
      { text: 'Até que um ser feito de sombras — o REI SOMBRA — aprendeu a rasgar essas muralhas... e a copiar a forma de qualquer guerreiro que derrota.', scene: 'shadow' },
      { text: 'Para colecionar os mais fortes, ele convocou o maior torneio de todos os tempos: STREET CHAMPIONS.', scene: 'title' },
      { text: 'Seis guerreiros de mundos diferentes responderam ao chamado. Cada um com seu motivo. Cada um com sua fúria.', scene: 'lineup' },
      { text: 'O prêmio: um desejo sem limites. O preço da derrota: virar sombra para sempre.', scene: 'shadow2' },
      { text: 'Que comecem as lutas!', scene: 'title' },
    ],
    characters: {
      mario: {
        prologue: 'Um convite em papel dourado caiu pelo cano da oficina de Mario Muscle. "Prove que é o mais forte de todos os mundos." Ele estalou os dedos. Finalmente, um desafio à altura.',
        rival: 'sonic',
        chapters: [
          { opp: 'shailu', stage: 3, pre: [['o', 'Shai... lu... shai. Você pisou em cogumelos sagrados, homem de bigode.'], ['p', 'Foi mal! Mas cogumelo, pra mim, é sinal de que vou ficar mais forte!']] },
          { opp: 'scooby', stage: 1, pre: [['o', 'Hmm... cheiro de massa com molho. Você trouxe lanche?'], ['p', 'Só trouxe punhos, cachorrão. Quer provar?'], ['o', 'Ruh-roh... mau humor de quem acordou cedo. Prepare-se.']] },
          { opp: 'sonic', stage: 0, rival: true, pre: [['o', 'Olha só quem apareceu! O velho rival dos meus tempos de videogame.'], ['p', 'Você sempre correu demais e pensou de menos.'], ['o', 'E você sempre pulou demais! Hoje eu provo quem é o número um.'], ['p', 'Então vem. Desta vez não tem bandeira no fim da fase.']] },
          { opp: 'verde', stage: 4, challenge: { type: 'time', time: 45, text: 'DESAFIO: vença antes que o tempo acabe (45 segundos)!' }, pre: [['o', 'V-você é o tal Mario? O Rei Sombra mandou eu te parar...'], ['p', 'Você não parece querer lutar, rapaz de verde.'], ['o', 'Não quero. Mas se eu perder rápido, ele vai achar que eu traí. Então lute sério!']] },
          { opp: 'boss', stage: 2, pre: [['b', 'Que músculos magníficos. Serão MEUS.'], ['p', 'Ei! Essa é a minha cara! Devolve!'], ['b', 'Eu me torno aquilo que derroto, encanador. Hoje, me torno você.'], ['p', 'Então vai descobrir como é levar um soco do Mario de verdade!']] },
        ],
        ending: 'Com o Rei Sombra derrotado, as muralhas entre os mundos se fecharam devagar. Mario Muscle recusou o desejo sem limites: pediu apenas que todos os canos do universo parassem de vazar. Dizem que, desde então, nenhum encanamento quebrou — e que ele abriu a academia "Punho de Tijolo", onde Sonic aparece toda semana para perder no braço de ferro.',
      },
      shailu: {
        prologue: 'A Floresta dos Cogumelos Azuis estava murchando. No centro dela, uma marca de sombra pulsava como um coração doente. Shailushai fechou os olhos, ajeitou o chapéu e partiu rumo ao torneio.',
        rival: 'scooby',
        chapters: [
          { opp: 'rosa', stage: 2, pre: [['o', 'Uma criatura azul de chapéu? A Tropa Psíquica não aceita mascotes.'], ['p', 'Shailushai... não sou mascote. Sou guardião.'], ['o', 'Então guarde isso: DOR!']] },
          { opp: 'mario', stage: 0, pre: [['o', 'Opa! Você parece um cogumelo que eu comeria para crescer!'], ['p', '... Por favor, não coma ninguém.'], ['o', 'Brincadeira! Mas a luta é séria!']] },
          { opp: 'scooby', stage: 1, rival: true, pre: [['o', 'Você... cheira a floresta. A floresta que eu ia transformar em churrasqueira.'], ['p', 'Então foi você que acordou faminto e drenou minha casa?'], ['o', 'Eu? Eu só cochilei em cima dela por uns séculos. O resto foi o Rei Sombra.'], ['p', 'Mesmo assim. Você me deve uma floresta.']] },
          { opp: 'sonic', stage: 3, challenge: { type: 'hp', hpMul: 1.5, text: 'DESAFIO: o rival tem 50% a mais de vida!' }, pre: [['o', 'Calma aí, azulzinho. Só existe espaço para UM herói azul neste torneio.'], ['p', 'Azul é a cor do céu. Tem espaço para todos.'], ['o', 'Bonito. Mas não!']] },
          { opp: 'boss', stage: 4, pre: [['b', 'O espírito da floresta. Sua essência vai alimentar minhas sombras por mil anos.'], ['p', 'Você drenou meus cogumelos. Agora vai sentir a raiz.'], ['b', 'Eu já sou você, criatura. Veja!'], ['p', 'Shai... lu... SHAI!']] },
        ],
        ending: 'Ao tocar o chão com a palma da mão, Shailushai devolveu à floresta toda a vida roubada pelo Rei Sombra. Cogumelos azuis brotaram até nas arenas do torneio. Ele usou o desejo para criar uma floresta em cada mundo, para que nenhum guerreiro jamais esquecesse de respirar fundo antes de lutar. Shailushai.',
      },
      rosa: {
        prologue: 'O Comandante Rosa ajustou as luvas diante de sua tropa. "O Rei Sombra acha que sou seu servo", disse. "Quando o torneio acabar, ele é que vai bater continência para mim."',
        rival: 'verde',
        chapters: [
          { opp: 'mario', stage: 0, pre: [['o', 'Você tem a minha cara, mas um uniforme horrível.'], ['p', 'Eu sou a versão de você que deu certo, encanador.'], ['o', 'Então vou te ensinar a desentupir esse ego!']] },
          { opp: 'sonic', stage: 3, pre: [['o', 'Uniforme rosa? Corajoso. Mas lento.'], ['p', 'Velocidade sem disciplina é só barulho, ouriço.'], ['o', 'Barulho? Escuta este: VUSH!']] },
          { opp: 'verde', stage: 4, rival: true, pre: [['o', 'Irmão. Ainda dá tempo de parar.'], ['p', 'Desertor! Você abandonou a tropa, a família e a mim.'], ['o', 'Eu abandonei a tirania. Você é que se perdeu.'], ['p', 'Então vamos resolver como gêmeos: no soco.']] },
          { opp: 'shailu', stage: 1, challenge: { type: 'time', time: 50, text: 'DESAFIO: vença em 50 segundos!' }, pre: [['o', 'Shailushai... sua mente está cheia de raiva.'], ['p', 'Minha mente é uma arma, criatura.'], ['o', 'Armas também enferrujam.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'Meu fiel comandante... achou mesmo que eu não sabia da sua traição?'], ['p', 'Saber não basta. Você precisa me deter.'], ['b', 'Eu não preciso. Vou VESTIR você.'], ['p', 'Ninguém veste o Comandante Rosa! TROPA, ATENÇÃO!']] },
        ],
        ending: 'O Comandante Rosa sentou-se no trono vazio do Rei Sombra... e, pela primeira vez, sentiu frio. Lembrou do irmão estendendo a mão. Usou o desejo para libertar os soldados da Tropa Psíquica e mandou um convite ao Comandante Verde: "Jantar em família. Sem socos. Talvez."',
      },
      scooby: {
        prologue: 'Depois de mil anos dormindo, o Deus Canino da Destruição abriu um olho. "Banquete infinito de biscoitos divinos para o campeão?" Abriu o outro. "Ruh-roh. Alguém vai se arrepender."',
        rival: 'shailu',
        chapters: [
          { opp: 'verde', stage: 3, pre: [['o', 'Um d-deus da destruição? Ninguém me avisou disso!'], ['p', 'Relaxa. Eu só destruo quem fica entre mim e a comida.'], ['o', 'E-eu estou entre você e a comida?'], ['p', 'Literalmente.']] },
          { opp: 'sonic', stage: 0, pre: [['o', 'Um cachorro deus? Aposto que você nem consegue me alcançar.'], ['p', 'Eu não preciso correr. O universo vem até mim.'], ['o', 'Isso foi... meio assustador.']] },
          { opp: 'shailu', stage: 3, rival: true, pre: [['o', 'Você dormiu em cima da minha floresta por séculos.'], ['p', 'Era fofinha. Muito musgo. Recomendo.'], ['o', 'O Rei Sombra usou seu sono para drenar a vida dela!'], ['p', 'Hmm. Isso me deixa... irritado. Mas primeiro, você.']] },
          { opp: 'mario', stage: 1, challenge: { type: 'hp', hpMul: 1.5, text: 'DESAFIO: o rival tem 50% a mais de vida!' }, pre: [['o', 'Ei, cachorrão! Dizem que você come planetas.'], ['p', 'Só os recheados.'], ['o', 'Então vai ter que mastigar ESTES músculos!']] },
          { opp: 'boss', stage: 4, pre: [['b', 'O deus que dorme. Seu poder será a joia da minha coleção.'], ['p', 'Você usou meu cochilo para roubar uma floresta... e cancelou meu banquete.'], ['b', 'Não existe banquete. Existe apenas SOMBRA.'], ['p', '... Agora você me deixou com fome DE VERDADE.']] },
        ],
        ending: 'Com um estalar de dedos, o Rei Sombra virou poeira de luz. O Deus Canino olhou para o desejo sem limites e pensou muito. Muito mesmo. Por três segundos. Então pediu: "Biscoitos. Para todos os mundos. Para sempre." E voltou a dormir — desta vez, longe de qualquer floresta.',
      },
      sonic: {
        prologue: 'Um boato correu mais rápido que o vento: no Street Champions existiria alguém mais veloz que Sonic Supremo. Ele girou um anel na ponta do dedo e sorriu. "Isso eu preciso ver."',
        rival: 'mario',
        chapters: [
          { opp: 'verde', stage: 4, pre: [['o', 'Você é rápido demais! Pode ir mais devagar?'], ['p', 'Devagar? Não conheço essa palavra.'], ['o', 'Então vou te ensinar com uma chama!']] },
          { opp: 'shailu', stage: 3, pre: [['o', 'Shailushai. A pressa é inimiga da vitória.'], ['p', 'E a lentidão é inimiga da diversão!'], ['o', 'Respire...'], ['p', 'Respirei. Vamos!']] },
          { opp: 'mario', stage: 0, rival: true, pre: [['o', 'De novo você, ouriço?'], ['p', 'Sempre eu! A rivalidade mais antiga dos videogames, lembra?'], ['o', 'Lembro que eu vendia mais.'], ['p', 'AH, É? Então vamos decidir isso AGORA!']] },
          { opp: 'scooby', stage: 1, challenge: { type: 'time', time: 40, text: 'DESAFIO: vença em 40 segundos — prove sua velocidade!' }, pre: [['o', 'Você é o mais rápido? Que cansativo.'], ['p', 'Cansativo é ficar parado!'], ['o', 'Eu sou um deus. Parado é o meu estado natural.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'Você queria encontrar alguém mais rápido que você? Aqui estou: VOCÊ, em sombra.'], ['p', 'Uma cópia? Que preguiça.'], ['b', 'Uma cópia sem limites. Sem cansaço. Sem medo.'], ['p', 'Sem estilo também. Bora!']] },
        ],
        ending: 'Sonic Supremo venceu a própria sombra correndo mais rápido do que a luz que a criava. Quando lhe ofereceram o desejo, ele já estava do outro lado do mundo. Voltou só para dizer: "Quero uma revanche contra o Mario. Toda semana. Para sempre." E sumiu de novo, deixando para trás um anel girando no ar.',
      },
      verde: {
        prologue: 'O Comandante Verde tremia ao ler o convite. Sabia que o irmão estaria lá. Sabia que o Rei Sombra também. Respirou fundo, vestiu o uniforme e disse para o espelho: "Desta vez, eu não fujo."',
        rival: 'rosa',
        chapters: [
          { opp: 'sonic', stage: 0, pre: [['o', 'Ei, Verde! Você parece nervoso.'], ['p', 'E-eu sempre pareço nervoso. É o meu estilo.'], ['o', 'Estilo legal! Mas vou vencer mesmo assim.']] },
          { opp: 'scooby', stage: 1, pre: [['o', 'Você tem cheiro de medo. E de pizza.'], ['p', 'O medo é meu. A pizza era do almoço.'], ['o', 'Hmm. Respeito.']] },
          { opp: 'rosa', stage: 4, rival: true, pre: [['o', 'O desertor voltou. Veio implorar perdão?'], ['p', 'Vim te tirar das garras do Rei Sombra, irmão.'], ['o', 'Ninguém me controla!'], ['p', 'Então prove. Lute comigo sem os poderes que ele te deu.']] },
          { opp: 'mario', stage: 3, challenge: { type: 'hp', hpMul: 1.5, text: 'DESAFIO: o rival tem 50% a mais de vida!' }, pre: [['o', 'Garoto, você tem coragem. Mas coragem precisa de músculo.'], ['p', 'E músculo precisa de cabeça. Vamos ver quem tem os dois.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'O covarde da família. O mais fácil de copiar.'], ['p', 'Eu tenho medo, sim. Mas é com medo que eu sei o que proteger.'], ['b', 'Bonitas palavras para alguém que vai virar sombra.'], ['p', 'CHAMA VERDE... ACENDA!']] },
        ],
        ending: 'O Comandante Verde derrotou o Rei Sombra e usou o desejo sem limites para libertar o irmão do controle das sombras. Os gêmeos voltaram para casa e, pela primeira vez em anos, riram juntos. O uniforme verde virou símbolo de coragem: não a de quem não tem medo, mas a de quem segue em frente mesmo tremendo.',
      },
    },
  };
})(window.SC);
