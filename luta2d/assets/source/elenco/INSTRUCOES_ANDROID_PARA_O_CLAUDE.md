# Tarefa para o Claude: adicionar o elenco completo (10 lutadores) ao jogo Android

Integre os 10 lutadores dos arquivos anexos ao meu jogo de luta
Android já feito, sem quebrar nada do que já funciona. Não gere
sprites novos: use os PNGs exatamente como estão.

## Arquivos
- `assets/personagens.json` — elenco: id, nome, título, cor da
  apresentação, pasta, prefixo de drawable e combo de arma de cada um.
- `assets/personagem/` até `assets/personagem10/` — 24 spritesheets
  por lutador (240 no total), frame 224x256, fundo transparente,
  frames em uma linha (esquerda p/ direita), pés em y=246.
  Frames = largura do PNG / 224. Lado virado p/ direita; espelhar
  p/ esquerda. Cada pasta tem seu `animacoes.json` (frames/FPS/loop).
- Os PNGs vão só em `assets/` (sem cópia em drawable, para o ZIP
  caber no limite de 30 MB). Se preferir drawable, copie de
  `assets/<lutador>/` para `res/drawable-nodpi/` com o prefixo do
  `personagens.json`.
- `PersonagemLuta.kt` — classe de referência da máquina de estados;
  generalize para carregar qualquer lutador pelo id/pasta.

## O que adicionar
1. Tela de seleção com os 10 lutadores (nome/título/cor do JSON).
2. Apresentação de luta estilo Dragon Ball Legends antes de cada
   luta: entrada de cada lutador em tela cheia com a cor dele,
   faixa diagonal de nome/título, tela VS dividida na diagonal,
   READY... e FIGHT! na arena. Pulável com toque.
3. Luta usando as animações de cada um: idle, caminhar (frente,
   costas, lado), correr, pulo, combos (mãos/garras, chutes,
   magia e o combo de arma indicado no JSON), conjurar, defesa,
   dano, vitória, transformação, forma despertada, supremo (só
   transformado, gasta MP), acenar, sentar, interagir, poção, dormir.
4. Combos encadeáveis, hitbox só nos frames de impacto, dano maior
   transformado, barras de HP/MP, timer, contador de hits, K.O.
   com vitória/queda e revanche.
5. Nomes/títulos configuráveis pelo personagens.json.
6. Gere o APK atualizado e diga como testar cada lutador.
