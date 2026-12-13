# Prompt para o Claude — adicionar o elenco completo ao jogo de luta Android

Claude, vou anexar um ZIP chamado `elenco-completo-android-claude.zip`
com o elenco completo do meu jogo de luta Android: 10 lutadores,
24 animações cada, 240 animações no total. Quero que você adicione
todos eles ao meu jogo já feito, sem quebrar nada do que já funciona
e sem gerar nenhum sprite novo. Use os PNGs exatamente como estão.

## O que tem no ZIP
- `assets/personagens.json` — o elenco: id, nome, título, cor da
  apresentação, pasta, prefixo de drawable e combo de arma de cada
  lutador. Leia os dados daqui em vez de inventar valores.
- `assets/personagem/` até `assets/personagem10/` — as spritesheets
  de cada lutador. Formato: frame 224x256 px, fundo transparente,
  frames em uma linha só, da esquerda para a direita, pés em y=246.
  Número de frames = largura do PNG / 224. As animações de lado são
  viradas para a direita; espelhe para a esquerda.
- Cada pasta tem um `animacoes.json` com frames, FPS e loop de cada
  animação daquele lutador.
- `res/drawable-nodpi/` — os mesmos PNGs com prefixo por lutador
  (guerreira_, elfa_, fogo_, coelha_, ceifador_, laranja_,
  peregrino_, sombra_, samurai_, senhor_), caso prefira drawable.
- `PersonagemLuta.kt` — classe de referência da máquina de estados;
  generalize para carregar qualquer lutador pelo id/pasta.

## O elenco
1. GUERREIRA — A Lâmina de Leque Vermelho (combo de arma: leque)
2. ELFA AZUL — A Feiticeira do Gelo (cajado de gelo)
3. LOIRA DE FOGO — A Chama Dourada (espada de chamas)
4. COELHINHA — A Pata Vermelha (adagas vermelhas)
5. CEIFADOR — O Coletor de Almas (foice espectral; ele flutua)
6. GUERREIRA LARANJA — A Espada em Chamas (espada dourada)
7. PEREGRINO — O Portador da Luz (cajado-lanterna)
8. ENTIDADE ROXA — A Sombra Viva (braços enormes/esmagamento)
9. SAMURAI VENDADA — A Lâmina Silenciosa (katana)
10. SENHOR DE TERNO — O Cavalheiro das Sombras (lâmina da bengala)

## O que eu quero que você faça
1. **Tela de seleção de personagem** com os 10 lutadores, usando
   nome, título e cor do `personagens.json` e o sprite idle de cada
   um como retrato. Dá pra escolher o lutador do jogador e o rival
   (ou rival aleatório, se o jogo já tiver esse padrão).
2. **Apresentação de luta estilo Dragon Ball Legends** antes de cada
   luta: entrada de cada lutador em tela cheia com a cor dele,
   linhas de velocidade, sprite grande conjurando e faixa diagonal
   com nome e título; depois a tela VS dividida na diagonal com os
   dois frente a frente e o "VS" dourado explodindo no centro; por
   fim, na arena, um faz a transformação, o outro a vitória, aparece
   "READY..." e depois "FIGHT!" com zoom. Pulável com qualquer toque.
3. **A luta usando as animações de cada lutador**: idle, caminhar
   (frente, costas, lado), correr, pulo, combo de mãos/garras,
   combo de chutes, combo de magia, combo de arma (o indicado no
   JSON), conjurar, defesa/esquiva, dano/queda, vitória,
   transformação, forma despertada, ataque supremo, acenar, sentar,
   interagir, beber poção e dormir.
4. **Regras da luta**: combos encadeáveis (mãos -> chutes -> arma),
   hitbox só nos frames de impacto e na frente do lutador,
   transformação alterna para a forma despertada e aumenta o dano,
   supremo só transformado e gastando MP, magia gastando MP, poção
   curando, barras de HP/MP dos dois, timer, contador de hits,
   K.O. com animação de vitória da vencedora e de queda da
   perdedora, e revanche.
5. **Controles seguindo o padrão que o jogo já usa** (botões na tela
   e/ou teclado). Se não houver padrão, use: mover, pular, defesa,
   correr, combo1, combo2, arma, magia, transformar, supremo.
6. **Nomes e títulos configuráveis** pelo `personagens.json`, sem
   espalhar nome fixo pelo código.
7. No fim, **gere o APK atualizado**, me entregue o projeto/APK e um
   resumo do que mudou e de como testar cada lutador. Se alguma
   parte não der pra fazer na engine atual, me diga o que faltou e
   por quê, em vez de deixar quebrado.

Comece lendo o `INSTRUCOES_ANDROID_PARA_O_CLAUDE.md` e o
`assets/personagens.json` dentro do ZIP.
