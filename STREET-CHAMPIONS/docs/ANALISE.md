# STREET CHAMPIONS — análise da estrutura (antes da atualização gráfica e cinematográfica)

Análise feita lendo o código antes de qualquer mudança. Serve de mapa para quem for continuar o projeto.

## Estrutura

| Arquivo | Papel |
|---|---|
| `js/core.js` | namespace `SC`, constantes (tela 720 px de altura, 60 Hz fixo), salvamento, carregador de imagens |
| `js/main.js` | inicialização: carregava **todos** os atlas de todos os lutadores no início |
| `js/fighters.js` | definição dos 8 lutadores (status, especiais, roteiro de apresentação `cine`, quadros por animação `anims`) e a classe `Fighter` (estados, física, desenho) |
| `js/animations.js` | `Rig` por quadros desenhados (atlas recortado das folhas) + transformação do corpo inteiro (posição/giro) por estado |
| `js/combat.js` | golpes, caixas de acerto presas à ponta do membro desenhado, projéteis, especiais, finalizações |
| `js/artificial-intelligence.js` | IA (níveis, adaptação, leitura de projéteis) |
| `js/intro.js` | diretor da apresentação antes da luta (planos de câmera, efeitos por estilo) |
| `js/game.js` | `Match` (fases, câmera, HUD, desenho) e `Game` (laço, qualidade, resolução) |
| `js/stages.js` | 5 arenas desenhadas por código com 2 camadas de parallax pré-renderizadas |
| `js/effects.js` | partículas com pool (faíscas, fumaça, fogo, raios, anéis, textos) |
| `js/movefx.js` | efeitos desenhados da folha de movimentos sincronizados com golpes |
| `js/audio.js` | Web Audio: trilhas procedurais por arena, efeitos sintetizados, vozes, tema em mp3 |
| `js/menus.js` | telas HTML (título, menu, seleção, resultados, história, galeria, configurações) e a introdução |
| `js/story.js` | modo história: 8 histórias individuais de 5 capítulos |

## Problemas encontrados

1. **Modo história**: cada capítulo era só a arte estática dos dois lutadores com caixas de texto (HTML), sem câmera, sem
   movimento, sem cenário. Não havia campanha única: eram 8 listas de 5 lutas quase independentes.
2. **Apresentação antes da luta**: a ordem dos planos rosto/detalhes era sorteada (não seguia a sequência pedida), não havia
   troca de provocações entre os dois, nem contagem regressiva; o Cauã usava o estilo de efeitos do Akuma (`jade`).
3. **Animação**: o "respirar" esticava o desenho na vertical (`sy`), o teletransporte e a entrada "rise" mudavam a proporção
   (`sx ≠ sy`); não havia cambaleio depois de golpes fortes, quique ao cair, nem diferença de postura andando para trás.
4. **Gráficos**: sombra era uma elipse fixa; sem luz da arena sobre os personagens, sem luz dinâmica dos especiais, sem
   desfoque de movimento, sem color grading; a câmera só tremia (sem "soco" de zoom nos impactos).
5. **Arenas**: duas camadas estáticas + alguns elementos; poucas partículas de clima; nenhuma reação aos golpes fortes.
6. **Áudio**: o tema em mp3 substituía todas as músicas (por pedido anterior), então as trilhas de cada arena, do chefe e da
   história nunca tocavam; sem passos durante a luta.
7. **Interface**: barras de vida/energia retangulares simples; telas de vitória/derrota iguais.
8. **Android**: os 8 atlas (até 2048×2810 px cada) eram decodificados no início — cerca de 20 MB de memória de imagem por
   lutador, todos ao mesmo tempo, além de deixar a abertura lenta.

## O que foi feito (resumo; detalhes no README)

- `js/assets.js`: carregamento sob demanda dos atlas (só os lutadores em uso) com descarte dos que saem de cena.
- `js/lighting.js`: luz por arena, sombras projetadas que seguem a luz, contorno de luz (rim light), iluminação dinâmica de
  especiais/projéteis/fogo, desfoque de movimento, escurecimento da arena nos especiais, color grading e "soco" de câmera.
  Tudo com 3 níveis (alta / média / baixa) e opção "Efeitos gráficos" nas configurações.
- `js/cutscene.js`: motor de cutscenes reutilizável (atores com os quadros reais, câmera, iluminação, clima, partículas,
  falas com gestos e legendas, cartões de capítulo).
- `js/campaign.js`: campanha "O Grande Torneio" com 22 capítulos (alianças, traições, chefes de sombra, cenas exclusivas).
- Apresentações refeitas na ordem pedida, com provocações e contagem regressiva; estilo próprio do Cauã.
- Animação sem esticar o desenho, cambaleio, quique na queda, passos e poeira.
- Arenas com clima, luz ambiente, elementos animados e reação a golpes fortes; músicas por arena, cutscene e chefe.
- HUD novo (barras, energia, combos) e telas de vitória/derrota.

## Limites honestos

Não foram criados desenhos novos: onde a folha de um lutador não tem um quadro (ex.: deitado no chão, expressões faciais
diferentes), o jogo usa o quadro desenhado mais próximo com movimento do corpo inteiro. A lista do que precisa ser
desenhado está em `docs/ASSETS_NECESSARIOS.md`.
