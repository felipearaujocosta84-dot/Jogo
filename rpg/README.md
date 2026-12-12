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

## O que já está pronto (versão 0.1 — Capítulo 1)

- **9 personagens jogáveis**: os 8 da imagem de referência (Ren, Momo, Piko, Sasifu, Kuro, Zeca, Nuvem, Lira) + **Lumi**, a maga lunar ovelha da folha de sprites própria, com tela de seleção animada.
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
- **Menu principal** (`js/ui/titlebg.js` + `css/style.css`): fundo ilustrado pintado por código, com um reino ao entardecer (céu, sol, nuvens, montanhas, castelo com janelas acesas e bandeiras, vila, lago, floresta e névoa) e animação leve: estrelas, raios de sol, vagalumes e brilho no lago. O título usa a fonte Cinzel (licença OFL, embutida em `css/fonts.css`). Os 9 personagens aparecem com animação parada, desenhados na densidade real da tela (sem borrar); tocar em um faz ele dar um golpe. Os 4 botões têm moldura dourada, efeito de onda ao tocar e entrada animada. No celular deitado, os botões ficam em 2×2.
- **Interface completa:** título, seleção, barras de vida/energia/XP, nível, moedas, relógio e clima, minimapa com marcadores, rastreador de missão, inventário, equipamento, atributos e habilidades, diário de missões, mapa grande com névoa de exploração, configurações, salvar/carregar.
- **Salvamento:** automático (a cada minuto, ao concluir missões, ao descansar e ao minimizar) + 3 espaços manuais (localStorage).
- **Áudio:** efeitos e músicas sintetizados em tempo real (WebAudio), diferentes para campo, floresta, cidade, noite, caverna, batalha, chefe e interiores.

## O que ainda NÃO está pronto (honestamente)

- **Missões: 21 de 70 implementadas** (5 principais, 6 secundárias, 4 de exploração, 4 de personagens, 2 desafios). O diário mostra a contagem por categoria. As outras 49 dependem das próximas regiões.
- **Regiões e cidades:** só existe a 1ª região (Vale de Aurora) com 1 cidade grande (Aurélia) e 1 vila. As outras 2 cidades grandes e as regiões seguintes (ex.: Montes Cinzentos) ainda não foram feitas.
- **Personagens:** a imagem enviada tem **8** personagens (não 10) + a Lumi, que veio numa folha separada. Se houver mais, envie a folha que eles entram no mesmo sistema (`tools/import_sheet.py`).
- **Limites da Lumi:** a folha só tem uma vista de costas parada (`idle_3`), então andar/correr para cima usa a vista de lado; andar para baixo usa os quadros 3/4 da caminhada (a folha não tem caminhada de frente). A esquerda é a direita espelhada. Os quadros "Habilidade" 3 a 5 da folha não foram usados porque os efeitos azuis cobrem o corpo e não dá para separá-los sem apagar cabelo; o especial usa os quadros 1 e 2 dessa seção. O quadro 3 da Defesa (com a barreira) também ficou de fora: a barreira é desenhada por cima no jogo. A folha tem ~145px de altura por personagem, então a Lumi fica um pouco menor que os outros (é o tamanho original dela).
- **Limites das folhas dos 30 NPCs (não inventei quadros):**
  - **Trabalhar:** só 4 folhas têm quadros de trabalho de verdade na linha 6: Marta (cesta), Bruno (bigorna; as colunas 1 e 5 vêm cortadas na folha e foram puladas), Tiago (machado; a coluna 5 é uma pose sentada e ficou de fora) e Léo (alaúde). Nas outras 26, essa linha é uma cópia da caminhada lateral (ou uma vista de costas). Por isso esses NPCs ficam na animação "parado" enquanto trabalham.
  - **Direções:** as folhas não seguem o mesmo padrão nas linhas laterais. Conferi uma por uma e anotei em `sheet.side` (`js/data/npcs.js`). Quando a folha só tem um lado, o outro é espelhado. A do Kael só tem um lado verdadeiro. Na do Thorin, as duas linhas laterais são vistas de costas, então de lado ele usa a caminhada de frente.
  - **Duelo:** o Lucas (missão "Duelo ao Entardecer") não tem quadros de ataque na folha. No duelo ele usa a pose de "interagir" para preparar e golpear, mais o efeito de corte do jogo.
- **Limites das animações:** elas são feitas animando partes recortadas de um único desenho de frente de cada personagem. A **vista de lado** é esse desenho de frente levemente virado (não existe arte de perfil na referência) e a **vista de costas** foi gerada cobrindo o rosto com a cor do cabelo. As armas são desenhos originais provisórios. Tudo pode ser trocado por quadros desenhados à mão no mesmo formato de atlas.
- **Arte do cenário, inimigos e moradores** é original e procedural (desenhada por código), feita para ser substituída por arte final.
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
