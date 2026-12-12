# A Sombra Sobre o Vale — Crônicas de Aurora (RPG 2D de fantasia medieval anime)

RPG de ação 2D com visão de cima, feito em **HTML5 + CSS + JavaScript** com **Phaser 3.90** (incluído em `vendor/`).
Roda no navegador do PC e do celular Android (toque e teclado).

## Como jogar

- **Mais simples:** abra `rpg/index.html` no navegador (funciona até direto do arquivo, `file://`, porque nenhum recurso é carregado por rede).
- **Recomendado (servidor local):**
  ```bash
  cd rpg
  python3 -m http.server 8080
  # abra http://localhost:8080 (no celular: http://IP-DO-PC:8080 na mesma rede Wi-Fi)
  ```

### Controles

| Ação | Teclado | Toque |
|---|---|---|
| Mover / correr | WASD ou setas / Shift | joystick (arrastar até a borda = correr) |
| Atacar (combo) | J ou Espaço | ⚔ |
| Especial do personagem | K | ✦ |
| Esquiva (invencível por instantes) | L | 💨 |
| Defender (segurar) / aparar no tempo certo | F | 🛡 |
| Interagir / falar | E ou Enter | ✋ |
| Habilidades ativas | 1 / 2 | botões pequenos |
| Poção | Q | 🧪 |
| Menu / Inventário / Missões / Mapa | Esc / I / U / M | ☰ e toque no minimapa |

## O que já está pronto (Capítulo 1)

- **12 personagens jogáveis**: os 8 da imagem de referência (Ren, Momo, Piko, Sasifu, Kuro, Zeca, Nuvem, Lira) + **Lumi**, a maga lunar ovelha da folha de sprites própria, + o trio da v0.3.5 (**Marina, Brasa e Valéria**), com tela de seleção animada.
  Cada um tem atributos, especial e passiva próprios. (Os não escolhidos não aparecem mais como NPCs: o mundo agora é povoado só pelos 30 NPCs abaixo. Para trazê-los de volta, ligue `RPG.PLAYABLE_AS_NPC = true` em `js/data/npcs.js`.)
- **Animações dos personagens** (geradas por `tools/animate_sprites.py` a partir da arte da referência, com cabeça, tronco, braços e pernas animados separadamente): parado, andar e correr em 3 direções (frente, lado, costas, 6 quadros cada), 3 golpes de combo diferentes com arma e rastro (5–6 quadros), especial com aura, defesa, esquiva rolando, dano, queda, pulo e interação. Cada personagem tem a sua arma: espada (Ren), varinha de coração (Momo), adaga (Piko), garras (Sasifu), katana (Kuro), punhos (Zeca), cajado de pastor (Nuvem) e lâmina de folha (Lira).
- **Lumi (folha de pixel art oficial)**: importada por `tools/import_sheet.py` direto de `assets/reference/lumi_referencia.png`, **quadro a quadro, em escala 1:1** (sem esticar, sem redesenhar; só a paleta é reduzida a 256 cores para o arquivo ficar leve). Cada quadro é ancorado pelos pés (linha de chão da seção da folha, para manter os quiques do pulo/corrida) e pelo centro da cabeça. Animações usadas no jogo:
  parado (frente/lado/costas), andar (5 quadros), correr (4), ataques 1-2-3 do combo (quadros do "Ataque Básico"; o chute voador foi espelhado para olhar para o mesmo lado dos outros), especial/magia (varinha + habilidade + lua crescente), defesa, esquiva (rolamento), dano, morte, queda e recuperação (ao reviver), pulo (ao subir de nível), interação, uso de item (ao beber poção), emoções (quando alguém conversa com ela como NPC) e expressões (quando fica parada por um tempo).
  A **lua crescente** da folha foi separada e virou o projétil do especial *Lua de Algodão* e a barreira da passiva *Barreira de Luar*.
- **Mundo aberto do Vale de Aurora** (150×120 tiles): Cidade Real de Aurélia (muralhas, 3 portões, castelo, mercado com bancas, ferreiro, taverna, clínica, casas, estábulo, quartel, praça com chafariz, postes de luz), Vila Trigal (fazendas, moinho, pasto), floresta densa, rio com ponte de madeira e de pedra, lago, cascata, montanhas, caverna com masmorra, Ruínas de Elúvia, acampamento de caçadores, acampamento de bandidos, arena, cais.
- **Interiores acessíveis:** taverna, forja, casas, clínica, castelo e a Caverna do Eco (masmorra).
- **Grama detalhada** (`js/world/terrain.js`), feita para rodar bem no celular:
  - **Chão:** uma textura de grama de 8×8 tiles com 64 variações, então quase não se percebe repetição. Ela tem manchas de tom (verde escuro, claro, amarelado e azulado), sombras suaves, milhares de fiapos (escuros embaixo, pontas claras), touceiras, trevos, florzinhas, folhas caídas e pedrinhas.
  - **Beiradas:** uma franja de fiapos nasce na borda da grama e invade um pouco a terra e as estradas, deixando a transição natural sem cobrir o caminho.
  - **Tufos com vento:** tufos baixos e médios, capim alto nas campinas e tufos com flores (brancas, amarelas, rosas e azuis). Eles balançam com uma onda de vento, ficam mais fortes na chuva e se abrem quando o jogador passa.
  - **Desempenho:** são desenhados com um Blitter (um único lote, sem objetos individuais) e só no que a câmera vê, em torno de 250 tufos na tela, com 0,02 ms por atualização. No modo gráfico "Leve", a densidade cai pela metade. Os tufos ficam sempre no nível do chão, abaixo de personagens, construções e objetos.
- **Ambiente vivo:** árvores balançando, folhas caindo, borboletas, pássaros, coelhos, cervos, ovelhas, vagalumes à noite, partículas de luz, ciclo dia/noite com iluminação dinâmica (lampiões, fogueiras, janelas), nuvens, chuva com respingos, água animada. A vegetação não some ao mover a câmera (culling por blocos com margem).
- **30 NPCs com folhas de sprite próprias** (`assets/npcs/<id>.png`, as imagens originais enviadas, sem alteração). Substituíram todos os NPCs antigos (Bento, Isolda, Brom, Orvalho, Rosalva, Clara, os moradores e guardas genéricos etc.). Cada um tem nome (aparece acima da cabeça quando você chega perto e no diálogo, com a profissão), retrato (o rosto recortado da própria folha), personalidade, profissão, casa, rotina por horário, falas próprias, conversas entre eles e, quando faz sentido, loja, missão ou serviço:

  | Onde | NPCs |
  |---|---|
  | Vila Trigal | Theo (mensageiro), Lia (florista), Nina (neta do ancião), Ancião Barnabé, Dona Célia (venda da vila) |
  | Plantações da vila | Joaquim e Marta (agricultores) |
  | Aurélia (praça e mercado) | Otávio (mercado), Félix (alquimia), Léo (bardo, na fonte de dia e na taverna à noite), Capitão Victor (treino de manhã, praça à tarde, portão à noite), Lucas (cavaleiro, patrulha a frente do castelo) |
  | Forja / Casa de Cura / Taverna | Bruno (ferreiro e aprimoramentos), Helena (curandeira), Paulo (cozinheiro, quarto para descansar) |
  | Castelo | Rei Aldric, Rainha Elena, Princesa Lívia (jardim do castelo de dia), Príncipe Rafael (treina de manhã), Mestre Merlin (mago real) |
  | Campos e arredores | Marco (cartógrafo, oeste de Aurélia), Dario (mestre da arena e armeiro), Tiago (lenhador, orla da floresta), Kael (acampamento dos Corvos) |
  | Natureza | Faelan (elfo, floresta), Sylvanus (Árvore Anciã), Aurora (Círculo de Pedras), Thorin (Encosta do Minério), Diana (acampamento do caçador), Morgana (Lago Espelhado, só à noite) |

  Animações tiradas da folha (9 linhas de 96×128): parado, andar para baixo/cima/lados, falar (enquanto você conversa com ele), dormir (quem dorme dentro de um interior aparece dormindo; quem dorme numa casa trancada some, como se tivesse entrado), interagir (de vez em quando, e quando recebe um presente/entrega) e trabalhar.
- **Diálogos com escolhas**, retratos e efeito de digitação, em português.
- **Combate em tempo real:** combo de 3–4 golpes, especiais diferentes por personagem, esquiva com invencibilidade, defesa e aparar, críticos, empurrão, números de dano, tremor e congelamento de impacto, 11 tipos de inimigo com IAs diferentes, 2 chefes (Lobo Alfa e Golem de Musgo) e duelos contra personagens.
- **Progressão:** XP e níveis, 3 pontos de atributo por nível (força, defesa, velocidade, energia), árvore de habilidades com 4 ramos (15 nós), habilidades ativas, aprimoramento de equipamentos no ferreiro (+1 a +5).
- **Itens:** armas, armaduras, acessórios, poções, materiais, itens raros, baús, coleta de ervas, mineração, colheita, lojas com compra e venda, moedas.
- **Menu principal** (`js/ui/titlebg.js` + `css/style.css`): painel escuro vertical à esquerda com o título e as opções em texto (Continuar, Novo Jogo, Carregar, Configurações, Sobre e, no app Android, Sair). A opção escolhida ganha uma seta ▸; dá para usar mouse, toque ou setas + Enter. À direita, uma cena pintada por código: vale nevado ao entardecer, pinheiros nevados em camadas com neblina, o castelo do reino ao longe e neve caindo em três profundidades. O último personagem salvo aparece de costas no alto da colina, e tocar nele faz ele dar um golpe. O título usa a fonte Cinzel (licença OFL, embutida em `css/fonts.css`).
- **Controles de toque:** os botões se ajustam à altura da tela (menores no celular deitado).
- **Interface completa:** título, seleção, barras de vida/energia/XP, nível, moedas, relógio e clima, minimapa com marcadores, rastreador de missão, inventário, equipamento, atributos e habilidades, diário de missões, mapa grande com névoa de exploração, configurações, salvar/carregar.
- **Salvamento:** automático (a cada minuto, ao concluir missões, ao descansar e ao minimizar) + 3 espaços manuais (localStorage).
- **Áudio:** efeitos e músicas sintetizados em tempo real (WebAudio), diferentes para campo, floresta, cidade, noite, caverna, batalha, chefe e interiores.

## Novidades da versão 0.3 — Romance, casamento, clima e estações

### Romance e amizade (`js/data/romance.js`, `js/systems/romance.js`)
- **12 NPCs que podem namorar:** Lia, Theo, Helena, Tiago, Aurora, Morgana, Diana, Lucas, Léo, Faelan, Kael e Félix. Cada um tem personalidade (tímida, alegre, serena, irônica, independente, romântica ou reservada), lugar favorito, presentes que ama, gosta e odeia, uma história própria e falas diferentes para cada fase.
- **Afinidade em corações (0–10):** sobe conversando (uma vez por dia), com presentes (um por dia: amado +80, gostado +45, neutro +20, odiado −30), em encontros e em eventos. Cai se você faltar a um encontro ou deixar o NPC esperando. Os outros moradores continuam com a amizade normal.
- **Fases:** desconhecidos → conhecidos → amigos → amigos próximos → interesse → namorando → noivos → casados. Nada é instantâneo: cada fase pede corações, dias de convivência e encontros.
- **Eventos de coração:** com 2 corações o NPC conta a própria história; com 4, convida para um passeio; com 6, marca um encontro ao entardecer no lugar favorito (se você faltar, ele fica chateado); com 8, os alegres e românticos se declaram primeiro, e você aceita ou recusa.
- **Encontros:** em 8 lugares especiais (Praça da Fonte, Colina do Pôr do Sol, Lago, Árvore Antiga, Círculo de Pedras, Pasto, Cascata e Taverna), com descrição diferente de dia, ao entardecer e à noite. O NPC acompanha você até lá. Os assuntos escolhidos dão mais ou menos pontos conforme a personalidade.
- **Declaração e namoro:** declaração sincera, poética ou divertida (8 corações). O pedido de namoro precisa de um **Buquê de Flores** e o NPC pode recusar se ainda for cedo.
- **Aba "Relações" no menu:** corações, fase, o que você já descobriu (presentes e lugar favorito), uma dica do próximo passo e o calendário.

### Casamento e vida de casal
- **Pedido:** precisa da **Aliança de Noivado** (Mercado, 500 moedas), 10 corações, alguns dias de namoro e dois encontros como namorados. O NPC pode recusar se for cedo.
- **Cerimônia:** marcada para 3 dias depois, na Praça da Fonte, das 16h às 21h. Os convidados (amigos do casal e moradores) se reúnem e o Ancião Barnabé celebra. A cerimônia tem votos dos dois, troca de alianças (você recebe a **Aliança do Casal**, um acessório), beijo, corações, pétalas, fogos, sinos e música própria. Se você perder o dia, o casamento é remarcado e o NPC fica magoado.
- **Registro:** o casamento fica salvo (com quem, data e estação) e aparece na aba Relações.
- **Aniversário de casamento:** todo ano, na mesma data, há um evento especial com presente.
- **Vida de casal com efeito real:**
  - conversa diária (o humor do cônjuge muda com a atenção que você dá; depois de 3 dias sem falar com ele, a afinidade também cai);
  - abraço, beijo e presentes nos dois sentidos (o cônjuge às vezes dá um item);
  - jantar semanal na taverna (+8% de ataque no dia);
  - casado: +5% de vida máxima;
  - o cônjuge pode **acompanhar você**: +10% de defesa, regeneração mais rápida e uma cura de emergência quando a vida fica baixa;
  - o cônjuge tem rotina própria (trabalho, passeio, taverna, casa).
- **Separação:** é possível terminar o namoro ou o noivado. A afinidade cai bastante.
- **Personagens jovens:** os protagonistas descritos como crianças (Herói, Rosa e o menino da Rosa) só fazem a parte de amizade. As opções de romance não aparecem para eles.

### Clima, estações e efeitos (`js/world/weather.js`, `js/world/shaders.js`)
- **Calendário:** 4 estações de 10 dias (primavera, verão, outono e inverno), mostradas no relógio do HUD. As cores mudam aos poucos ao longo da estação:
  - grama, água e copas das árvores;
  - folhas laranjas no outono e flores na primavera;
  - geada e neve nas árvores e telhados no inverno.
- **Clima dinâmico por estação e região:** céu limpo, nublado, névoa, chuva (fraca, moderada, forte), tempestade e neve. Nas montanhas, a neve aparece fora do verão; no inverno, em todo o vale.
- **Chuva:** gotas inclinadas pelo vento, poças que aparecem aos poucos e secam depois, ondinhas no rio e nos lagos, respingos ao pisar nas poças, céu mais escuro e som de chuva (abafado dentro das casas). Telhados protegem: dentro de casa não chove.
- **Tempestade:** relâmpagos com clarão, raios desenhados e trovões perto e longe, com tremor de tela.
- **Neve:** flocos animados, neve que se acumula aos poucos no chão (e derrete fora do inverno), árvores e telhados nevados, pegadas na neve, respiração visível no frio, lago com tom frio (sem congelar), poças viram gelo, NPCs com **cachecol** e música de inverno com sinos.
- **NPCs reagem:** comentam o tempo e, com chuva forte, tempestade ou nevasca, vão para casa ou para a taverna (quem está em missão continua no lugar).
- **Iluminação e atmosfera:**
  - um shader WebGL de pós-processamento: cor por hora do dia, névoa de profundidade, raios de sol e vinheta;
  - sombras que mudam de direção e tamanho com o sol;
  - reflexos na água, névoa na floresta e escuridão à noite com luz de tochas e janelas;
  - sem borrar a pixel art.
- **Configurações** (título e menu Sistema):
  - **Shaders:** automático, ligado ou desligado (o automático desliga em aparelhos fracos);
  - **Efeitos do clima:** completo, reduzido ou desligado (reduzido usa menos partículas).
- **Testes rápidos** (menu → Sistema): escolher o clima (chuva 1–3, tempestade, neve, nevasca…) e pular para uma estação.

## Novidades da versão 0.3.3: menu pergaminho, ficha de status, natureza e barra de vida

- **Menu em pergaminho:**
  - papel com textura, moldura de madeira, vinhas nos cantos e abas coloridas em forma de pasta: Missões, Habilidades, Itens, Equipar, Status, Relações, Mapa e Sistema;
  - as abas antigas (itens, equipamentos, relações, mapa, sistema) continuam com o mesmo conteúdo, agora no estilo papel.
- **Aba Missões:**
  - lista com ícone por categoria, resumo, progresso (ex.: 3/5) e ★ na missão rastreada;
  - painel de detalhes com objetivos e botão **Rastrear**;
  - **mapa da área**: recorte do mapa centrado no objetivo, com nomes dos lugares, o objetivo (◆ !) e você (●).
- **Aba Habilidades:**
  - atributos com ícones e botão **+**;
  - árvore em grade de ícones: dourado = aprendida, verde pulsando = pode aprender, cinza = bloqueada;
  - ao tocar num ícone, um cartão mostra os detalhes e o botão **Aprender**.
- **Aba Status (nova)**, uma ficha do personagem:
  - personagem grande e animado;
  - **radar hexagonal** de Força, Defesa, Velocidade, Energia, Vida e Crítico;
  - barras de EXP, Vida e Energia; nível, moedas, pontos e dia;
  - habilidades aprendidas e habilidades equipadas (1, 2 e o especial K).
- **Barra de vida nova** (`tools/import_hpbar.py` → `js/data/uiArt.js`):
  - coração com moldura de pedra recortados da imagem enviada (`assets/reference/barra_vida.jpg`);
  - o preenchimento vermelho diminui, e à direita aparece a moldura rachada;
  - o coração racha em 4 estágios (acima de 66%, 33%, acima de 0, zero) e pulsa com vida baixa.
- **Natureza nova** (`tools/import_nature.py` → `assets/nature/` e `js/data/natureArt.js`):
  - 55 recortes da folha enviada (`assets/reference/vegetacao.jpg`): 12 árvores (carvalho, outono, pinheiro, salgueiro, bonsai, cerejeira, frutífera, florida…), arbustos, samambaias, plantas, 7 pedras, toco, troncos, cogumelos e cercas;
  - o mapa usa as árvores, arbustos, pedras, tocos e cogumelos novos, sorteados para variar;
  - no outono e no inverno, as árvores mudam de cor e ganham neve automaticamente.

## Novidades da versão 0.3.4: os Chefes dos Selos

Cinco chefes novos, com a **mesma aparência das imagens enviadas**. `tools/import_bosses.py` recorta o fundo cinza (na Morvanna, a parede de tijolos) e gera `assets/bosses/` e `js/data/bossArt.js`. O Galhadeiro veio num GIF de 24 quadros, e todos viraram a animação de caminhada dele.

**Como funciona:**
- Cada chefe dorme num **selo** (pedra com runa colorida), marcado no mapa. Toque no selo (E) para despertá-lo; o jogo mostra o nível recomendado.
- A luta acontece numa **arena** em volta do selo. Se você fugir para longe ou morrer, o chefe volta a dormir com a vida cheia.
- **Avisos no chão:** vermelho pode ser defendido (F); **roxo não pode ser defendido, só esquivado (L)**.
- **Primeira vitória:** um tesouro único, mais um Elixir, XP e moedas. A revanche dá 25% da XP e 40% das moedas.
- Acima do nível recomendado, o chefe fica mais forte (+8% de vida e dano por nível), para continuar difícil.
- **Missão "Os Cinco Selos"** (Desafio, com o Mestre Merlin, a partir do nível 5): derrotar os cinco. Chefes vencidos antes de aceitar a missão já contam.

| Chefe | Onde | Nível | Ataques | Tesouro |
|---|---|---|---|---|
| **Galhadeiro**, o Devorador de Raízes | Árvore Anciã | 6 | combo de garras, raízes que prendem (deixam lento), linha de raízes que puxa você; fase 2: salto esmagador com espinheiros e cura pelas raízes (cause 5% da vida dele para interromper e atordoar) | Machado de Raiz Viva |
| **Colosso de Ametista** | Círculo de Pedras | 8 | pisão em área (roxo), linhas de cristal em leque, punho de cristal que explode em estilhaços; fases 2 e 3: investida e **3 Pilares de Ametista** que reduzem o dano nele em 85% até serem quebrados | Couraça de Ametista |
| **Ceifador Azul** | margem sul do Lago Espelhado | 10 | foice larga, some e reaparece pelas costas, almas teleguiadas, mãos do lago em linha (roxo); fase 2: dois ecos fantasmas atacam junto; 15% mais forte à noite | Foice Espectral |
| **Ignarok**, o Coração de Brasa | Encosta do Minério | 12 | garras que deixam lava, sopro de fogo que segue você, chuva de meteoros (roxo), pisão com poças de lava; fase 2: anel de fogo (esquive na hora certa) e aura de calor; fase 3: tudo mais rápido | Coração de Brasa |
| **Morvanna**, a Rainha dos Chifres | Ruínas de Elúvia (depois do Golem) | 14 | leques de sombra, golpe de cauda, pilares de trevas (roxo), teletransporte; fase 2: espiral de projéteis e esqueletos; fase 3: **Eclipse** (a arena encolhe, fora do círculo queima, e a energia escorre) | Coroa de Chifres |

## Novidades da versão 0.3.5: três novas personagens jogáveis

As três garotas da imagem enviada (`assets/reference/trio_referencia.jpg`) agora podem ser escolhidas no Novo Jogo. `tools/import_trio.py` recorta cada uma do fundo preto, reduz para a escala de pixel do jogo e gera o retrato. Depois, `tools/animate_sprites.py` cria as animações: parado, andar, correr, 3 golpes, especial, defesa, esquiva, dano, queda, pulo e interagir, de frente, de lado e de costas.

| Personagem | Arma | Especial | Passiva |
|---|---|---|---|
| **Marina**, Sacerdotisa das Águas | cajado de gota d'água | **Maré Sagrada** (34 de energia): um anel de água empurra e fere quem está perto, cura 20% da sua vida e tira a lentidão | Bênção das Águas: poções curam 50% a mais |
| **Brasa**, Maga Explosiva | cajado de gema vermelha | **Explosão Suprema** (60 de energia): concentra por ~1s, sem ser interrompida, com o alvo marcado no chão, e detona uma explosão enorme à frente (5× o dano). Depois fica exausta (lenta) por 2,5s | Chama Concentrada: o especial causa +30% de dano |
| **Valéria**, Cruzada Inabalável | espadão | **Muralha Sagrada** (30 de energia): atordoa e empurra quem está perto, cura 10% e dá +40% de defesa por 6s | Pele de Aço: recebe 20% menos dano |

- **Despertar II** (árvore de habilidades): Marina cura 35% com um anel maior; a explosão da Brasa fica maior e sem exaustão; a defesa e o atordoamento da Valéria duram o dobro.
- **Atributos:** Brasa tem pouca vida e defesa, mas muita energia. Valéria tem a maior vida e defesa do jogo, mas é a mais lenta. Marina fica no meio, com energia alta.
- A tela de seleção foi reorganizada para 12 cartas: 6 por linha no PC, 1 linha no celular deitado e 6 por linha no celular em pé.

## O que ainda NÃO está pronto (honestamente)

- **Moradia do jogador:** ainda não existe casa própria, então o cônjuge não "muda para a sua casa": ele mantém a casa dele, com a rotina de casado. O código já tem o gancho (`RPG.PLAYER_HOME` em `js/systems/romance.js`): quando houver casa, a rotina passa a usá-la.
- **Roupas de inverno:** as folhas dos NPCs não têm roupas de frio desenhadas. O jogo pinta um cachecol sobre cada quadro, seguindo a silhueta, e soma respiração visível e falas de frio. Casacos completos dependem de folhas novas.
- **Android:** testado em navegador com emulação de celular, não num aparelho real. Se ficar pesado, use Shaders "desligado" e Efeitos do clima "reduzido".
- **Missões: 21 de 70 implementadas** (5 principais, 6 secundárias, 4 de exploração, 4 de personagens, 2 desafios). O diário mostra a contagem por categoria. As outras 49 dependem das próximas regiões.
- **Regiões e cidades:** só existe a 1ª região (Vale de Aurora) com 1 cidade grande (Aurélia) e 1 vila. As outras 2 cidades grandes e as regiões seguintes (ex.: Montes Cinzentos) ainda não foram feitas.
- **Personagens:** a imagem enviada tem **8** personagens (não 10) + a Lumi, que veio numa folha separada. Se houver mais, envie a folha que eles entram no mesmo sistema (`tools/import_sheet.py`).
- **Limites da Lumi:** a folha só tem uma vista de costas parada (`idle_3`), então andar/correr para cima usa a vista de lado; andar para baixo usa os quadros 3/4 da caminhada (a folha não tem caminhada de frente). A esquerda é a direita espelhada. Os quadros "Habilidade" 3 a 5 da folha não foram usados porque os efeitos azuis cobrem o corpo e não dá para separá-los sem apagar cabelo; o especial usa os quadros 1 e 2 dessa seção. O quadro 3 da Defesa (com a barreira) também ficou de fora: a barreira é desenhada por cima no jogo. A folha tem ~145px de altura por personagem, então a Lumi fica um pouco menor que os outros (é o tamanho original dela).
- **Limites das folhas dos 30 NPCs (não inventei quadros):**
  - **Trabalhar:** só 4 folhas têm quadros de trabalho de verdade na linha 6: Marta (cesta), Bruno (bigorna; as colunas 1 e 5 vêm cortadas na folha e foram puladas), Tiago (machado; a coluna 5 é uma pose sentada e ficou de fora) e Léo (alaúde). Nas outras 26, essa linha é uma cópia da caminhada lateral (ou uma vista de costas). Por isso esses NPCs ficam na animação "parado" enquanto trabalham.
  - **Direções:** as folhas não seguem o mesmo padrão nas linhas laterais. Conferi uma por uma e anotei em `sheet.side` (`js/data/npcs.js`). Quando a folha só tem um lado, o outro é espelhado. A do Kael só tem um lado verdadeiro. Na do Thorin, as duas linhas laterais são vistas de costas, então de lado ele usa a caminhada de frente.
  - **Duelo:** o Lucas (missão "Duelo ao Entardecer") não tem quadros de ataque na folha. No duelo ele usa a pose de "interagir" para preparar e golpear, mais o efeito de corte do jogo.
- **Limites das animações:** elas são feitas animando partes recortadas de um único desenho de frente de cada personagem. A **vista de lado** é esse desenho de frente levemente virado (não existe arte de perfil na referência) e a **vista de costas** foi gerada cobrindo o rosto com a cor do cabelo. As armas são desenhos originais provisórios. Tudo pode ser trocado por quadros desenhados à mão no mesmo formato de atlas.
- **Arte do cenário, inimigos e moradores** é original e procedural (desenhada por código), feita para ser substituída por arte final. **Exceção: as casas** usam os desenhos da imagem enviada (`assets/reference/casas_referencia.jpg`). Os 6 modelos (casa de palha grande, casa de palha, casa em ruínas, casa azul grande, casa azul e galpão) foram recortados por `tools/import_buildings.py` para `assets/buildings/` e embutidos em `js/data/buildingArt.js`. `js/data/buildings.js` diz qual modelo cada construção usa: taverna = casa azul grande; forja e estábulo = galpão; quartel = casa azul com telhado de ardósia; casa do Barnabé = casa de palha grande; uma casa da Vila Trigal virou a casa abandonada (ruína). A porta de cada desenho fica sobre a porta de verdade. Algumas portas mudaram 1 ou 2 tiles para o lado; interiores, colisões e caminhos continuam iguais. No inverno, os telhados ganham neve automaticamente. A imagem é JPEG e pequena, então as casas ficam um pouco suaves quando ampliadas: com os arquivos PNG originais, é só rodar o script de novo.
- **Limites da arte nova (v0.3.3):**
  - os pisos isométricos da folha de natureza não foram usados, porque o mapa do jogo é visto de cima (top-down) e eles não encaixam na grade;
  - a base de grama isométrica embaixo de cada árvore foi apagada no recorte;
  - as imagens enviadas são JPEG pequenos, então a arte fica um pouco suave quando ampliada; com PNGs originais, é só rodar os scripts de novo;
  - verifique se você tem direito de usar essas artes num jogo publicado.
- **Animação dos chefes:** só o Galhadeiro tem quadros de verdade (o GIF de caminhada; ao atacar ele usa os quadros de braços abertos). Os outros quatro vieram como **uma imagem parada cada**, então ganharam vida com respiração, inclinação ao preparar e golpear, brilho, partículas próprias (brasas, almas, faíscas de cristal, fumaça) e tremor de tela. Com folhas de animação desenhadas, é só trocar no `import_bosses.py`.
- **Equilíbrio dos chefes:** testado com scripts (cada chefe desperta, ataca, muda de fase, morre, dá a recompensa e volta a dormir se você fugir). Não foi testado por uma pessoa jogando de verdade. Se ficar difícil ou fácil demais, ajuste `hp`, `atk` e `rec` em `RPG.BOSSES` (`js/entities/boss.js`).
- **Nomes e direitos do trio (v0.3.5):** as três personagens da imagem lembram muito personagens de um anime conhecido. Por isso elas entraram com **nomes, títulos e histórias originais** (Marina, Brasa, Valéria) e não com os nomes do anime. A **aparência** é a da imagem enviada, que parece ser fan art. Antes de publicar o jogo, confirme se você tem direito de usar essa arte. Para trocar os nomes, edite `name` e `title` em `js/data/characters.js`.
- **Limites das animações do trio:** a imagem tem só uma pose de frente de cada uma, e nenhuma está em pose neutra: Marina com a mão na boca, Brasa segurando o chapéu, Valéria com as mãos no peito. Separar os braços rasgaria o desenho. Então os braços ficam presos ao corpo nessa pose, e a arma aparece na mão à frente do peito e gira nos golpes. O sobretudo longo da Valéria cobre as pernas, então ela só mexe a parte de baixo ao andar. As vistas de lado e de costas seguem o mesmo método dos outros (desenho de frente virado; costas pintadas com a cor do cabelo). Os cajados e o espadão são desenhos originais. Com folhas de animação desenhadas, elas entram no mesmo atlas.
- **Áudio** é sintetizado; ainda não há arquivos de música gravados.

## APK para Android

`android/` tem um app Android mínimo: uma WebView em tela cheia, deitada (paisagem), com o jogo dentro do APK (`assets/www`). Os saves ficam no armazenamento do app, e o botão **voltar** abre ou fecha o menu do jogo. Funciona sem internet.

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openjdk-17-jdk python3-pil
android/build_apk.sh saida.apk
```

A primeira execução cria a chave de assinatura `android/release.keystore` (senha padrão `aurora123`; dá para trocar com as variáveis `KEYSTORE` e `KS_PASS`). **Guarde essa chave**: para instalar uma versão nova por cima da antiga, sem perder os saves, o APK tem que ser assinado com a mesma chave. Ela não vai para o git. Para lançar uma versão nova, aumente `versionCode` em `android/AndroidManifest.xml`.

## Estrutura

```
rpg/
├── index.html              página do jogo
├── css/style.css           toda a interface (HUD, menus, diálogos, controles de toque)
├── vendor/phaser.min.js    Phaser 3.90 (licença MIT em vendor/PHASER_LICENSE.md)
├── assets/
│   ├── reference/          imagem de referência original dos personagens
│   ├── sprites/<id>.png    atlas de animação de cada personagem + atlas.json
│   ├── portraits/<id>.png  retratos para diálogos e seleção
│   └── npcs/<id>.png       folhas originais dos 30 NPCs (embutidas em js/data/npcSheets.js)
├── css/fonts/              fontes Cinzel (OFL) — embutidas em css/fonts.css
├── android/              app Android (WebView), build_apk.sh e make_icon.py (ícone)
├── tools/
│   ├── extract_frames.py   recorta os quadros da imagem de referência
│   ├── build_sprites.py    gera os retratos
│   ├── animate_sprites.py  gera todas as animações (rig de partes) e js/data/spriteData.js
│   ├── import_sheet.py     importa a Lumi da folha de pixel art (quadros 1:1, tabela de animações própria)
│   └── import_npcs.py      copia as folhas dos NPCs para assets/npcs e gera js/data/npcSheets.js
└── js/
    ├── core/namespace.js   utilidades, ruído, eventos
    ├── data/               personagens, itens, inimigos, habilidades, NPCs, diálogos, missões, sprites embutidos
    ├── systems/            salvamento, áudio, progressão/inventário, missões, entrada (teclado/toque)
    ├── world/              geração do mapa, terreno, texturas procedurais, ambiente, efeitos, pathfinding
    ├── entities/           ator base, jogador, inimigos, NPCs
    ├── scenes/             BootScene (carregamento) e WorldScene (jogo)
    ├── ui/ui.js            telas, HUD, menus, diálogos, lojas
    └── main.js             configuração do Phaser e resolução
```

## Como trocar assets provisórios

- **Animações dos personagens:** para gerar de novo (ou depois de ajustar poses em `anim_defs`):
  ```bash
  python3 tools/extract_frames.py assets/reference/personagens_referencia.png /tmp/frames
  python3 tools/animate_sprites.py /tmp/frames --preview /tmp/previa   # GIFs de cada animação para conferir
  ```
  Para usar quadros desenhados à mão: monte `assets/sprites/<id>.png` com os mesmos nomes de quadro (`walk_s0`, `attack1_f2`...) e as posições em `assets/sprites/atlas.json` (`[x, y, largura, altura, deslocX, deslocY]` dentro da célula de 220×196, pés a 3px do fundo) e rode `python3 tools/animate_sprites.py --embed-only`, que regenera `js/data/spriteData.js` (embutido para abrir até via `file://`).
- **Retratos:** substitua `assets/portraits/<id>.png` e rode `python3 tools/animate_sprites.py --embed-only`.
- **Personagem vinda de folha de sprites pronta (como a Lumi):** ajuste as seções/quadros no topo de `tools/import_sheet.py` (`SECT`, `ANIMS`) e rode `python3 tools/import_sheet.py --preview /tmp/previa`. Ele grava `assets/sprites/<id>.png`, os quadros em `atlas.json` (`frames.<id>`) e a tabela de animações própria (`charAnims.<id>`), que o jogo usa no lugar da tabela comum. Rodar `animate_sprites.py` de novo preserva esses personagens.
- **Cenário/inimigos/moradores:** são gerados em `js/world/textures.js` com chaves como `tree_oak0` e `enemy_slime_0`. Para usar uma imagem, na `BootScene`, depois de `RPG.Textures.generate`, remova a procedural (`this.textures.remove('tree_oak0')`) e adicione a sua com a mesma chave (`this.textures.addBase64(...)` ou `addImage`).
- **Efeitos sonoros:** `RPG.Audio.loadFile('hit', 'assets/audio/hit.ogg')` troca um efeito sintetizado por um arquivo (precisa de servidor local, não funciona em `file://`). Trocar as **músicas** por arquivos ainda não está implementado.

## Como adicionar conteúdo

- **Missão nova:** adicione um objeto em `js/data/quests.js` (`RPG.QUESTS`). Tipos de objetivo: `talk`, `reach`, `kill`, `collect`, `inspect`, `enter`, `deliver`, `chest`, `zone`, `escort`, `duel`, `gift`, `race`.
- **NPC novo:** salve a folha (576×1152, 6×9 quadros de 96×128) em `assets/npcs/<id>.png`, acrescente o id na lista `IDS` de `tools/import_npcs.py` e rode `python3 tools/import_npcs.py`. Depois crie a entrada em `js/data/npcs.js` com `sheet: { side, work }`, a rotina por horário (`schedule`) ou patrulha (`patrol`) e as falas.
- **Inimigo novo:** `js/data/enemies.js` + desenho em `textures.js` (`makeEnemies`).
- **Item novo:** `js/data/items.js`.
