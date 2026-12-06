# STREET CHAMPIONS

Jogo de luta 2D (HTML5 + JavaScript + Canvas 2D) para navegadores Android, com 6 lutadores feitos a partir das artes enviadas.
Não usa 3D, WebGL, Babylon.js ou Three.js. Não precisa de build: são arquivos estáticos.

## Como rodar
- **No PC:** dentro desta pasta, rode `python3 -m http.server 8080` e abra `http://localhost:8080`.
- **No celular Android:** sirva a pasta pela rede (mesmo comando, abra `http://IP-DO-PC:8080` no Chrome) ou publique em qualquer hospedagem estática.
  Toque na tela de título: o jogo entra em tela cheia e trava na horizontal (quando o navegador permite).
- **APK:** a pasta já é um app web pronto para Capacitor/Cordova (copie o conteúdo para `www/`). `manifest.json` já pede tela cheia e paisagem.

## Estrutura
```
index.html, style.css, manifest.json
js/core.js                     constantes, utilitários, salvamento (localStorage), carregador
js/audio.js                    efeitos e músicas sintetizados (Web Audio), gritos, narrador, volumes
js/effects.js                  partículas, faíscas, explosões, raios, ondas de choque, tremor de câmera
js/animations.js               rig 2D por faixas (deforma a arte original) + suporte a spritesheets
js/fighters.js                 dados dos 6 personagens e classe Fighter (física e estados)
js/combat.js                   golpes e frame data, colisões, combos, defesa, agarrões, projéteis, finalizações
js/controls.js                 teclado (1 ou 2 jogadores), gamepad e touchscreen multitoque
js/artificial-intelligence.js  IA (Fácil, Normal, Difícil, Chefe) com adaptação
js/stages.js                   5 arenas 2D com parallax, animações, iluminação e efeitos
js/story.js                    roteiro do Modo História
js/game.js                     partida (rounds, câmera, HUD, KO, finalizações) e laço a 60 FPS
js/menus.js                    menus, seleção, VS, resultados, pausa, história, arcade, torneio, treino
js/main.js                     inicialização
assets/characters/             artes recortadas (fundo removido) + reference/ com os originais
assets/backgrounds|effects|sounds|music|interface/
```

## Personagens
| Personagem | Especiais (ESPECIAL / ▶+ESPECIAL / ▼+ESPECIAL) | Finalização |
|---|---|---|
| Mario Muscle | Bola de Fogo Gigante · Soco Meteoro · Pisão Terremoto | Uppercut Estelar |
| Shailushai | Esporos Gélidos · Teleporte Cogumelo · Raio da Floresta | Transformação Cogumelo |
| Comandante Rosa | Esfera Psíquica · Torpedo Psíquico · Pisada do Comandante | Explosão Psíquica |
| Scooby Destruidor | Esfera da Destruição · Garra Divina · Raio Divino | Apagamento Divino |
| Sonic Supremo | Anel Lançado · Spin Dash · Tornado Azul | Furacão Supersônico |
| Comandante Verde | Chama Verde · Míssil Verde · Super Salto | Foguete Esmeralda |

## Controles
- **Touch:** direcional à esquerda (◀ ▶, ▲ pulo, ▼ agachar, diagonais deslizando o dedo); à direita SOCO, SOCO FORTE, CHUTE, CHUTE FORTE, DEFESA, AGARRAR, ESPECIAL. Multitoque, dá para deslizar entre botões.
- **Teclado J1:** WASD mover · J soco · U soco forte · K chute · I chute forte · L/Espaço defesa · O especial · H agarrar · Esc pausa.
- **Teclado J2 (Versus local):** setas · Numpad 1/4/2/5 golpes · 3 defesa · 6 especial · 0 agarrar.
- **Gamepad:** padrão (X/Y socos, A/B chutes, LB defesa, RB especial, gatilho agarrar).
- Mecânicas: combos encadeados, cancelamento em especial, uppercut lançador + golpes aéreos (juggle), contra-ataque,
  defesa alta/baixa, esquiva (DEFESA + direção), recuo rápido (◀◀), corrida (▶▶), agarrão com escape, atordoamento, empurrão na parede.

## Sobre as animações (leia)
As imagens enviadas são **estáticas**. Não existem quadros desenhados à mão neste projeto.
O jogo anima a arte original por **deformação 2D articulada**: a figura é fatiada em faixas e separada em lado da frente/costas
e pernas; cada pose desloca, inclina, estica ou comprime essas faixas (respiração, caminhada com pernas alternadas, soco com
o braço da frente avançando, chute com a perna da frente subindo, agachamento, giros, quedas, etc.), sempre com as cores,
roupas e proporções da arte original. O resultado é fluido, mas não é o mesmo que animação quadro a quadro.

**Para animação profissional quadro a quadro**, coloque spritesheets e registre-os em `def.sprites` do personagem
(`js/fighters.js`). Formato previsto: uma tira horizontal por animação (`assets/characters/<id>/<anim>.png`, quadros de mesma
largura, base dos pés alinhada). A estrutura de desenho (`Rig.drawSheet`) já existe; o vínculo dos quadros ao estado ainda precisa
ser ligado quando as folhas forem entregues.

## Áudio
Todos os sons e músicas são sintetizados em tempo real (não há arquivos de áudio no projeto). Para usar arquivos reais, preencha
`SC.AUDIO_FILES` em `js/audio.js` (ex.: `punch: 'assets/sounds/punch.mp3'`, `'music:city': 'assets/music/city.mp3'`).
O narrador usa a voz do sistema (Speech Synthesis) quando disponível.

## Progresso salvo
Configurações, capítulos do Modo História, arcades concluídos, torneios e o modo em andamento (Arcade/Torneio/História) ficam no
`localStorage` — fechar a página não perde o progresso; o menu mostra **CONTINUAR**.

## APK Android
- APK pronto: `dist/street-champions.apk` (Android 6.0+). Instalação: copie para o celular, abra o arquivo e permita
  "instalar apps desconhecidos" para o app usado (Arquivos/Chrome).
- O app é um WebView nativo em tela cheia e paisagem, que serve o jogo de `assets/www` por uma origem https local
  (o progresso salvo funciona normalmente). O botão voltar do Android pausa a luta / volta no menu.
- Para gerar de novo após mudar o jogo: `android/build-apk.sh` (sem Gradle; requisitos listados no topo do script).
  A chave `android/street-champions.keystore` (senha `streetchampions`) precisa ser a mesma em todas as versões,
  senão o Android não deixa atualizar o app instalado. Para publicar numa loja, gere uma chave própria e guarde-a em segredo.
