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
js/animations.js               rig 2D articulado por partes (tronco, braços, pernas) + suporte a spritesheets
js/parts-data.js               pivôs/pontas das partes de cada personagem (gerado por tools/build_parts.py)
js/fighters.js                 dados dos 6 personagens e classe Fighter (física e estados)
js/combat.js                   golpes e frame data, colisões, combos, defesa, agarrões, projéteis, finalizações
js/controls.js                 teclado (1 ou 2 jogadores), gamepad e touchscreen multitoque
js/artificial-intelligence.js  IA (Fácil, Normal, Difícil, Chefe) com adaptação
js/stages.js                   5 arenas 2D com parallax, animações, iluminação e efeitos
js/story.js                    roteiro do Modo História
js/game.js                     partida (rounds, câmera, HUD, KO, finalizações) e laço a 60 FPS
js/menus.js                    menus, seleção, VS, resultados, pausa, história, arcade, torneio, treino
js/main.js                     inicialização
assets/characters/             artes recortadas (fundo removido), <id>/ com as 5 partes do rig, reference/ com os originais
tools/build_parts.py           recorta as partes a partir de tools/parts_config.json (Python + Pillow + NumPy + SciPy + OpenCV)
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
Cada personagem foi recortado em **5 partes da própria arte** — tronco+cabeça, braço da frente, braço de trás, perna da frente
e perna de trás — e o tronco foi preenchido por baixo dos membros. As partes **não são esticadas nem fatiadas**: só giram nas
articulações (ombro e quadril), o tronco inclina na bacia e a pelve desce sozinha para manter o pé de apoio no chão.
Cada estado tem pose-chave própria com transição suave: parado em guarda (respirando), andar para frente/trás, correr, pular,
cair, aterrissar, agachar, soco fraco/forte, chute fraco/forte, golpes agachados e aéreos, defesa, agarrão, especiais,
reação a golpe, arremessado, queda, levantar, vitória e derrota. Como os membros são peças rígidas (sem cotovelo/joelho
desenhados), o resultado é animação de recorte ("cutout"), **não** animação quadro a quadro.

Movimento e combate: andar/correr com aceleração e freio, corpo avança junto com cada golpe, recuo deslizante ao ser atingido,
caixa de colisão do corpo baseada na largura real do tronco (sem atravessar o rival), **caixa de acerto presa ao punho/pé desenhado**
(o golpe só acerta se o membro alcança o rival), rastro de movimento no membro, buffer de comandos (~8 quadros, inclusive
durante o congelamento do impacto) para combos como SOCO → SOCO FORTE → CHUTE FORTE, contador de golpes com multiplicador de dano.

**Spritesheets (prioridade quando existirem):** cadastre em `def.sprites` do personagem (`js/fighters.js`), por exemplo
`sprites: { idle: { src: 'assets/characters/mario/idle.png', frames: 8, fps: 10 }, HP: { src: '...', frames: 6, fps: 20, loop: false } }`.
Uma tira horizontal por animação, quadros de mesma largura, pés na base. Os nomes seguem `SC.Anim.animName`
(idle, walk, run, jump, fall, land, crouch, LP, HP, LK, HK, cLP..., grab, sp_neutral..., block, hit, knockback, knockdown, getup,
victory, defeat). O carregamento e o desenho (`Rig.sheetFrame` / `Rig.drawSheet`) já estão prontos; animações sem folha continuam no rig.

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
