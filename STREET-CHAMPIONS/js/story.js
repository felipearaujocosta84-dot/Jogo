/* STREET CHAMPIONS — Modo História: narrativa original, introdução cinematográfica,
   diálogos, rivalidades, desafios, chefe final e encerramentos individuais. */
'use strict';
(function (SC) {
  // estágios: 0 urbana, 1 templo, 2 castelo, 3 floresta, 4 subterrânea
  SC.STORY = {
    intro: [
      { text: 'Há mil anos, os mundos viviam separados por muralhas invisíveis. Ninjas das sombras, guerreiras do gelo, lutadores de fogo, samurais e titãs de pedra jamais se cruzavam.', scene: 'stars' },
      { text: 'Até que um ser feito de sombras — o REI SOMBRA — aprendeu a rasgar essas muralhas... e a copiar a forma de qualquer guerreiro que derrota.', scene: 'shadow' },
      { text: 'Para colecionar os mais fortes, ele convocou o maior torneio de todos os tempos: STREET CHAMPIONS.', scene: 'title' },
      { text: 'Guerreiros de mundos diferentes responderam ao chamado. Cada um com seu motivo. Cada um com sua fúria.', scene: 'lineup' },
      { text: 'O prêmio: um desejo sem limites. O preço da derrota: virar sombra para sempre.', scene: 'shadow2' },
      { text: 'Que comecem as lutas!', scene: 'title' },
    ],
    characters: {
      kairo: {
        prologue: 'Kairo cresceu no clã que treinava nas sombras dos telhados da cidade. Quando o clã inteiro virou sombra numa só noite, só restou um rastro: o convite do Street Champions. Ele apertou a faixa da cintura. "Vou buscar cada um de vocês de volta."',
        rival: 'akuma',
        chapters: [
          { opp: 'vex', stage: 0, pre: [['o', 'Um ninja de rua? Achei que vocês trabalhavam no escuro.'], ['p', 'Eu trabalho onde for preciso.'], ['o', 'Então tente acompanhar um raio!']] },
          { opp: 'golem', stage: 4, pre: [['o', 'PEQUENO. RÁPIDO. IRRELEVANTE.'], ['p', 'Montanhas também caem, se você acertar o ponto certo.'], ['o', 'TENTE.']] },
          { opp: 'akuma', stage: 1, rival: true, pre: [['o', 'O último do clã das sombras. Meu mestre me falou de vocês.'], ['p', 'Seu mestre ajudou o Rei Sombra a nos apagar, samurai.'], ['o', 'Meu mestre está perdido. Assim como eu.'], ['p', 'Então desembainhe. Eu vim pela verdade.']] },
          { opp: 'ragnar', stage: 3, challenge: { type: 'time', time: 45, text: 'DESAFIO: vença antes que o tempo acabe (45 segundos)!' }, pre: [['o', 'Você é rápido, garoto. Mas eu queimo tudo que é rápido.'], ['p', 'Fogo também precisa de ar. Eu sou o vento.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'O último ninja. Sua sombra será a peça que faltava.'], ['p', 'Você roubou o meu clã.'], ['b', 'Eu os guardei. Em mim. Junte-se a eles.'], ['p', 'Eu vim tirá-los daí. PUNHO DAS SOMBRAS!']] },
        ],
        ending: 'Quando o Rei Sombra caiu, centenas de sombras se desprenderam do seu corpo — e uma a uma voltaram a ter rosto. O clã de Kairo estava livre. Ele usou o desejo para que nenhuma sombra pudesse ser roubada outra vez, e voltou aos telhados da cidade, agora como guardião de quem anda à noite.',
      },
      nayara: {
        prologue: 'Nas geleiras do norte, o gelo eterno começou a derreter de dentro para fora, marcado por uma mancha escura. Nayara, guardiã glacial, ergueu as mãos e sentiu o frio responder. "Se a sombra quer calor, vai encontrar inverno."',
        rival: 'ragnar',
        chapters: [
          { opp: 'golem', stage: 4, pre: [['o', 'GELO. QUEBRA.'], ['p', 'Gelo também prende, gigante.'], ['o', 'NADA ME PRENDE.']] },
          { opp: 'akuma', stage: 1, pre: [['o', 'Sua lâmina é de gelo; a minha, de jade. Veremos qual corta mais fundo.'], ['p', 'Não procuro cortar, samurai. Procuro passar.']] },
          { opp: 'ragnar', stage: 3, rival: true, pre: [['o', 'A princesa do gelo! Vim derreter essa pose.'], ['p', 'Foi o seu fogo que abriu a fenda nas geleiras, Ragnar.'], ['o', 'Meu fogo é meu. Se ele ajudou a sombra, eu não sabia.'], ['p', 'Então prove apagando a chama comigo.']] },
          { opp: 'kairo', stage: 0, challenge: { type: 'hp', hpMul: 1.5, text: 'DESAFIO: o rival tem 50% a mais de vida!' }, pre: [['o', 'Você é forte. Mas a sombra está do meu lado da rua.'], ['p', 'A neve cobre todas as ruas.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'O frio que preserva. Com ele, minhas sombras nunca apodrecerão.'], ['p', 'O frio também congela o tempo. O seu acabou.'], ['b', 'Eu já sou você, guardiã.'], ['p', 'Então congele junto comigo. TEMPESTADE GLACIAL!']] },
        ],
        ending: 'O último golpe de Nayara transformou o Rei Sombra numa estátua de gelo que se partiu em mil cristais brilhantes. As geleiras voltaram a crescer. Ela usou o desejo para criar um inverno gentil, que protege em vez de matar — e, dizem, aceitou tomar um chá quente com Ragnar. Só um.',
      },
      ragnar: {
        prologue: 'Ragnar sempre lutou por dinheiro nos ringues subterrâneos. Até que seu fogo começou a sair escuro, com cheiro de sombra. "Alguém está mexendo na minha chama", rosnou, estalando os punhos. "E vai pagar caro."',
        rival: 'nayara',
        chapters: [
          { opp: 'kairo', stage: 0, pre: [['o', 'Seu fogo está escuro, Ragnar.'], ['p', 'Eu sei. Por isso estou aqui, ninja. Sai da frente.'], ['o', 'Só depois de ver se ele ainda é seu.']] },
          { opp: 'vex', stage: 4, pre: [['o', 'Fogo e raio. Isso vai fazer um barulho lindo.'], ['p', 'Barulho é comigo mesmo, faísca.']] },
          { opp: 'nayara', stage: 3, rival: true, pre: [['o', 'Você derreteu minha terra.'], ['p', 'Não fui eu! Alguém roubou o meu fogo!'], ['o', 'Então prove. Se a chama for sua, ela sobrevive ao meu inverno.'], ['p', 'Vai ver só, gelinho. PUNHO INFERNAL!']] },
          { opp: 'golem', stage: 1, challenge: { type: 'hp', hpMul: 1.5, text: 'DESAFIO: o rival tem 50% a mais de vida!' }, pre: [['o', 'FOGO. NÃO QUEIMA PEDRA.'], ['p', 'Pedra derrete, grandão. É só esquentar o bastante.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'Obrigado pelo fogo, lutador. Ele aquece minhas sombras.'], ['p', 'Então era você. Devolve o que é meu.'], ['b', 'Venha pegar.'], ['p', 'Com prazer. Vou te devolver em forma de explosão!']] },
        ],
        ending: 'O Punho Infernal de Ragnar atravessou o Rei Sombra e a chama escura se soltou, voltando a ser vermelha e viva. Ele recusou o desejo sem limites: "Não preciso de presente. Preciso de adversário." E saiu do torneio direto para as geleiras do norte, onde uma certa guardiã ainda lhe devia uma revanche.',
      },
      vex: {
        prologue: 'Vex nasceu durante uma tempestade e carrega a eletricidade nas veias. Quando os raios da cidade começaram a cair escuros, ela entendeu: alguém estava bebendo a tempestade. "Ninguém prende um raio", sorriu, faíscas nos cabelos.',
        rival: 'golem',
        chapters: [
          { opp: 'ragnar', stage: 0, pre: [['o', 'Você brilha demais, garota.'], ['p', 'E você esquenta de menos. Vamos ver quem queima primeiro.']] },
          { opp: 'akuma', stage: 1, pre: [['o', 'A tempestade não tem disciplina.'], ['p', 'A tempestade não precisa de disciplina, samurai. Precisa de espaço.']] },
          { opp: 'golem', stage: 4, rival: true, pre: [['o', 'TEMPESTADE. FAZ BARULHO.'], ['p', 'Você é o para-raios do Rei Sombra, Golem! Toda a minha energia vai para você!'], ['o', 'ELE MANDA. GOLEM OBEDECE.'], ['p', 'Então vou te dar energia demais. RUPTURA ELÉTRICA!']] },
          { opp: 'nayara', stage: 3, challenge: { type: 'time', time: 40, text: 'DESAFIO: vença em 40 segundos — seja um relâmpago!' }, pre: [['o', 'Calma. Até as tempestades congelam.'], ['p', 'Não as minhas!']] },
          { opp: 'boss', stage: 2, pre: [['b', 'A tempestade viva. Você vai iluminar meu reino para sempre.'], ['p', 'Você não aguenta nem uma descarga minha.'], ['b', 'Eu não aguento? Eu SOU você.'], ['p', 'Então sinta a sua própria tempestade!']] },
        ],
        ending: 'Vex descarregou toda a tempestade de uma vez e o Rei Sombra se apagou como uma lâmpada queimada. Os raios voltaram a cair brancos e ferozes. Ela usou o desejo para libertar o Golem do controle das sombras — e agora os dois patrulham a cidade: ela no céu, ele no chão.',
      },
      akuma: {
        prologue: 'Akuma serviu a um mestre que um dia desapareceu dentro de um portal escuro. Desde então, vaga sem senhor, com a lâmina de jade pesando na cintura. O convite do torneio trazia o selo do mestre. "Então é aqui que você está", sussurrou.',
        rival: 'kairo',
        chapters: [
          { opp: 'nayara', stage: 3, pre: [['o', 'Você carrega uma lâmina e uma tristeza, samurai.'], ['p', 'As duas são afiadas. Cuidado.']] },
          { opp: 'vex', stage: 0, pre: [['o', 'Ei, samurai sério! Sorria um pouco!'], ['p', 'Eu sorrirei quando encontrar meu mestre.'], ['o', 'Então vou te fazer sorrir mais cedo!']] },
          { opp: 'kairo', stage: 1, rival: true, pre: [['o', 'Seu mestre traiu o meu clã, Akuma.'], ['p', 'Meu mestre foi enganado. Eu vim descobrir por quem.'], ['o', 'Palavras não bastam.'], ['p', 'Então que a lâmina fale. DRAGÃO ESMERALDA!']] },
          { opp: 'golem', stage: 4, challenge: { type: 'hp', hpMul: 1.5, text: 'DESAFIO: o rival tem 50% a mais de vida!' }, pre: [['o', 'ESPADA. NÃO CORTA PEDRA.'], ['p', 'Uma lâmina com honra corta qualquer coisa.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'Pequeno samurai. Seu mestre está aqui dentro. Quer vê-lo?'], ['p', 'Liberte-o.'], ['b', 'Derrote-me... se conseguir cortar o próprio mestre.'], ['p', 'Mestre... perdoe-me. Mil Cortes do Dragão!']] },
        ],
        ending: 'Do corpo partido do Rei Sombra saiu a sombra do velho mestre, que tocou o ombro de Akuma e sorriu antes de desaparecer em paz. O samurai perdido encontrou seu caminho. Usou o desejo para reconstruir o templo do mestre — e deixou a porta aberta para Kairo, como sinal de paz entre os clãs.',
      },
      golem: {
        prologue: 'O Golem foi esculpido para proteger uma montanha sagrada. Mas uma voz escura passou a dar ordens dentro da sua cabeça de pedra. "LUTAR. VENCER. OBEDECER." Algo bem lá no fundo, porém, ainda lembrava da montanha.',
        rival: 'vex',
        chapters: [
          { opp: 'akuma', stage: 1, pre: [['o', 'Há algo preso dentro de você, gigante.'], ['p', 'GOLEM. NÃO SABE.'], ['o', 'Então eu vou descobrir.']] },
          { opp: 'ragnar', stage: 4, pre: [['o', 'Você vai ser meu saco de pancadas, grandão!'], ['p', 'SACO. NÃO. MONTANHA.']] },
          { opp: 'vex', stage: 0, rival: true, pre: [['o', 'Golem! Eu sei que você ainda está aí dentro!'], ['p', 'VOZ MANDA. GOLEM... OBEDECE.'], ['o', 'Então vou ter que te sacudir até você lembrar!'], ['p', 'TERREMOTO!']] },
          { opp: 'kairo', stage: 3, challenge: { type: 'time', time: 50, text: 'DESAFIO: vença em 50 segundos!' }, pre: [['o', 'Você é lento, gigante.'], ['p', 'MONTANHA. NÃO CORRE. MONTANHA ESPERA.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'Meu fiel soldado de pedra. Ajoelhe-se.'], ['p', '... NÃO.'], ['b', 'Você não tem vontade própria!'], ['p', 'GOLEM... LEMBRA. MONTANHA. LAR. VOCÊ... CAI!']] },
        ],
        ending: 'O último golpe do Golem rachou o chão do castelo e engoliu o Rei Sombra. A voz na cabeça de pedra se calou. Pela primeira vez, o Golem escolheu sozinho: usou o desejo para voltar para a montanha sagrada. Dizem que, hoje, flores crescem nas rachaduras dos seus ombros.',
      },
      rosa: {
        prologue: 'O Comandante Rosa comandava a tropa mais disciplinada da cidade. Numa noite, metade dos recrutas sumiu, deixando apenas sombras no chão do quartel. No mural, um convite: STREET CHAMPIONS. Ele ajeitou o boné do "M". "Tropa, ninguém fica para trás."',
        rival: 'kairo',
        chapters: [
          { opp: 'ragnar', stage: 4, pre: [['o', 'Um comandante de boné rosa? Isso aqui é um ringue, não um desfile.'], ['p', 'Disciplina vence força bruta, grandão.'], ['o', 'Então vamos ver quanto tempo dura a sua disciplina!']] },
          { opp: 'nayara', stage: 3, pre: [['o', 'Você luta com calor demais, comandante.'], ['p', 'E você com frio demais. Vamos achar o equilíbrio no soco.']] },
          { opp: 'kairo', stage: 0, rival: true, pre: [['o', 'Seus recrutas sumiram? Os meus também. O clã inteiro.'], ['p', 'Então somos iguais, ninja. Mas só um passa desta rodada.'], ['o', 'Não preciso de tropa para vencer.'], ['p', 'E eu não preciso de sombra. FURACÃO DO COMANDANTE!']] },
          { opp: 'golem', stage: 1, challenge: { type: 'hp', hpMul: 1.5, text: 'DESAFIO: o rival tem 50% a mais de vida!' }, pre: [['o', 'PEQUENO. ROSA. BARULHENTO.'], ['p', 'Recruta, ninguém fala assim com o comandante!']] },
          { opp: 'boss', stage: 2, pre: [['b', 'O comandante sem tropa. Seus soldados estão aqui dentro, sabia?'], ['p', 'Então vim buscar cada um deles.'], ['b', 'Eu me torno aquilo que derroto.'], ['p', 'Tropa... ATENÇÃO! PUNHO DO COMANDANTE!']] },
        ],
        ending: 'Quando o Rei Sombra caiu, os recrutas do Comandante Rosa saíram da escuridão em fila, batendo continência. Ele usou o desejo para que nenhum soldado jamais fosse esquecido — e transformou o velho quartel numa academia aberta, onde Kairo aparece toda semana para "treinar disciplina".',
      },
      caua: {
        prologue: 'Na roda da praça, o berimbau do Mestre Cauã tocava todo fim de tarde. Até o dia em que ele silenciou sozinho, e os capoeiristas da roda começaram a sumir um por um. Preso na cabaça do berimbau, um bilhete: STREET CHAMPIONS. Cauã apertou a corda verde e amarela. "A roda não para."',
        rival: 'nayara',
        chapters: [
          { opp: 'kairo', stage: 0, pre: [['o', 'Você dança enquanto luta?'], ['p', 'Ginga não é dança, irmão. É a arte de não estar onde o golpe chega.'], ['o', 'Então vamos ver se você some mais rápido que uma sombra.']] },
          { opp: 'golem', stage: 1, pre: [['o', 'PEQUENO. PULA. DEMAIS.'], ['p', 'Quanto maior, mais bonita é a rasteira, grandão!']] },
          { opp: 'nayara', stage: 3, rival: true, pre: [['o', 'Seus pés descalços não aguentam o meu gelo.'], ['p', 'Na roda, já joguei na chuva, no sol e na areia. Gelo é só mais um chão.'], ['o', 'Então tente não escorregar.'], ['p', 'Iê! Volta do mundo!']] },
          { opp: 'vex', stage: 4, challenge: { type: 'time', time: 50, text: 'DESAFIO: vença em 50 segundos!' }, pre: [['o', 'Rápido, hein? Eu sou o raio.'], ['p', 'E eu sou o vento que o raio não acerta.']] },
          { opp: 'boss', stage: 2, pre: [['b', 'Seus amigos da roda estão dentro de mim, capoeirista.'], ['p', 'Então hoje a roda vai ser aqui.'], ['b', 'Ninguém escapa da minha sombra.'], ['p', 'Quem ginga não fica parado pra sombra pegar. AÚ MARTELO!']] },
        ],
        ending: 'Com o Rei Sombra no chão, o berimbau voltou a tocar sozinho — e de cada nota saiu um capoeirista da roda. Cauã usou o desejo para que a roda da praça nunca mais silenciasse. Dizem que, aos sábados, até o Golem bate palma no ritmo.',
      },
    },
  };
})(window.SC);
