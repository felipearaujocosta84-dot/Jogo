# Crônicas de Aurora — RPG 2D de fantasia medieval anime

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

- **8 personagens jogáveis** tirados da imagem de referência (Ren, Momo, Piko, Sasifu, Kuro, Zeca, Nuvem, Lira), com tela de seleção animada.
  Cada um tem atributos, especial e passiva próprios. Os não escolhidos continuam no mundo como NPCs com rotina, falas e missões.
- **Animações dos personagens** (da referência): parado, andar, correr, ataque em 3 quadros, especial, defesa, esquiva, dano, queda/morte, pulo, interagir.
- **Mundo aberto do Vale de Aurora** (150×120 tiles): Cidade Real de Aurélia (muralhas, 3 portões, castelo, mercado com bancas, ferreiro, taverna, clínica, casas, estábulo, quartel, praça com chafariz, postes de luz), Vila Trigal (fazendas, moinho, pasto), floresta densa, rio com ponte de madeira e de pedra, lago, cascata, montanhas, caverna com masmorra, Ruínas de Elúvia, acampamento de caçadores, acampamento de bandidos, arena, cais.
- **Interiores acessíveis:** taverna, forja, casas, clínica, castelo e a Caverna do Eco (masmorra).
- **Ambiente vivo:** árvores balançando, folhas caindo, borboletas, pássaros, coelhos, cervos, ovelhas, vagalumes à noite, partículas de luz, ciclo dia/noite com iluminação dinâmica (lampiões, fogueiras, janelas), nuvens, chuva com respingos, água animada. A vegetação não some ao mover a câmera (culling por blocos com margem).
- **NPCs** com nome, personalidade, retrato, rotina por horário (trabalham, passeiam, dormem, entram em casas), guardas patrulhando, moradores andando, conversas entre NPCs, reações ao jogador, sistema de amizade e presentes.
- **Diálogos com escolhas**, retratos e efeito de digitação, em português.
- **Combate em tempo real:** combo de 3–4 golpes, especiais diferentes por personagem, esquiva com invencibilidade, defesa e aparar, críticos, empurrão, números de dano, tremor e congelamento de impacto, 11 tipos de inimigo com IAs diferentes, 2 chefes (Lobo Alfa e Golem de Musgo) e duelos contra personagens.
- **Progressão:** XP e níveis, 3 pontos de atributo por nível (força, defesa, velocidade, energia), árvore de habilidades com 4 ramos (15 nós), habilidades ativas, aprimoramento de equipamentos no ferreiro (+1 a +5).
- **Itens:** armas, armaduras, acessórios, poções, materiais, itens raros, baús, coleta de ervas, mineração, colheita, lojas com compra e venda, moedas.
- **Interface completa:** título, seleção, barras de vida/energia/XP, nível, moedas, relógio e clima, minimapa com marcadores, rastreador de missão, inventário, equipamento, atributos e habilidades, diário de missões, mapa grande com névoa de exploração, configurações, salvar/carregar.
- **Salvamento:** automático (a cada minuto, ao concluir missões, ao descansar e ao minimizar) + 3 espaços manuais (localStorage).
- **Áudio:** efeitos e músicas sintetizados em tempo real (WebAudio), diferentes para campo, floresta, cidade, noite, caverna, batalha, chefe e interiores.

## O que ainda NÃO está pronto (honestamente)

- **Missões: 21 de 70 implementadas** (5 principais, 6 secundárias, 4 de exploração, 4 de personagens, 2 desafios). O diário mostra a contagem por categoria. As outras 49 dependem das próximas regiões.
- **Regiões e cidades:** só existe a 1ª região (Vale de Aurora) com 1 cidade grande (Aurélia) e 1 vila. As outras 2 cidades grandes e as regiões seguintes (ex.: Montes Cinzentos) ainda não foram feitas.
- **Personagens:** a imagem enviada tem **8** personagens (não 10). Se houver mais 2, envie a imagem que eles entram no mesmo sistema.
- **Animações provisórias:** a imagem de referência só mostra os personagens de frente/lado. A **vista de costas** (andar para cima) foi gerada automaticamente cobrindo o rosto com a cor do cabelo, e a vista lateral é o mesmo sprite espelhado. Estão marcadas como provisórias para serem trocadas por desenhos definitivos.
- **Arte do cenário, inimigos e moradores** é original e procedural (desenhada por código), feita para ser substituída por arte final.
- **Áudio** é sintetizado; ainda não há arquivos de música gravados.

## Estrutura

```
rpg/
├── index.html              página do jogo
├── css/style.css           toda a interface (HUD, menus, diálogos, controles de toque)
├── vendor/phaser.min.js    Phaser 3.90 (licença MIT em vendor/PHASER_LICENSE.md)
├── assets/
│   ├── reference/          imagem de referência original dos personagens
│   ├── sprites/<id>.png    folhas de sprites (166×196 por quadro) + layout.json
│   └── portraits/<id>.png  retratos para diálogos e seleção
├── tools/
│   ├── extract_frames.py   recorta os quadros da imagem de referência
│   └── build_sprites.py    monta as folhas de sprites e gera js/data/spriteData.js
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

- **Sprites dos personagens:** substitua `assets/sprites/<id>.png` mantendo o layout de `assets/sprites/layout.json` (8 colunas, quadros de 166×196, na ordem listada em `frames`; `back0..back2` são a vista de costas). Depois rode:
  ```bash
  python3 tools/build_sprites.py --embed-only
  ```
  Isso regenera `js/data/spriteData.js` (os sprites ficam embutidos para o jogo abrir até via `file://`).
- **Retratos:** substitua `assets/portraits/<id>.png` e rode o mesmo comando.
- **Cenário/inimigos/moradores:** são gerados em `js/world/textures.js` com chaves como `tree_oak0`, `enemy_slime_0`, `npc_bento`. Para usar uma imagem, na `BootScene`, depois de `RPG.Textures.generate`, remova a procedural (`this.textures.remove('tree_oak0')`) e adicione a sua com a mesma chave (`this.textures.addBase64(...)` ou `addImage`).
- **Efeitos sonoros:** `RPG.Audio.loadFile('hit', 'assets/audio/hit.ogg')` troca um efeito sintetizado por um arquivo (precisa de servidor local, não funciona em `file://`). Trocar as **músicas** por arquivos ainda não está implementado.

## Como adicionar conteúdo

- **Missão nova:** adicione um objeto em `js/data/quests.js` (`RPG.QUESTS`). Tipos de objetivo: `talk`, `reach`, `kill`, `collect`, `inspect`, `enter`, `deliver`, `chest`, `zone`, `escort`, `duel`, `gift`, `race`.
- **NPC novo:** `js/data/npcs.js` (aparência, rotina por horário, falas).
- **Inimigo novo:** `js/data/enemies.js` + desenho em `textures.js` (`makeEnemies`).
- **Item novo:** `js/data/items.js`.
