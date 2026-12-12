# ARENA KI: FÚRIA CELESTE

Jogo de luta 2D em pixel art com **voo livre, perseguições em alta velocidade, rajadas de ki,
choques de raios, transformações e golpes supremos cinematográficos** — inspirado no estilo de
jogabilidade dos jogos de luta aérea em arena. Feito em JavaScript puro (Canvas 2D), sem
dependências, roda no navegador do PC e do Android e pode ser instalado como app (PWA).

> Os lutadores, as animações, os efeitos e as arenas são desenhados pelo próprio código
> (sprites em pixel art gerados a partir de esqueletos/poses), com base nos designs enviados.

## Como jogar

- **No PC:** abra `luta2d/index.html` no navegador (funciona direto do arquivo).
- **No Android (recomendado):** sirva a pasta por HTTP e abra no Chrome do celular — por exemplo
  `cd luta2d && python3 -m http.server 8080` e acesse `http://IP-DO-PC:8080` na mesma rede.
  No menu do Chrome escolha **"Adicionar à tela inicial"/"Instalar app"**: o jogo abre em tela
  cheia, na horizontal, e funciona offline.
- **APK nativo (opcional):** com Node e Android Studio instalados:
  ```bash
  npm i -D @capacitor/cli @capacitor/core @capacitor/android
  npx cap init "Arena Ki" com.arenaki.jogo --web-dir luta2d
  npx cap add android && npx cap copy && npx cap open android   # gerar o APK pelo Android Studio
  ```

## Modos

| Modo | Descrição |
|---|---|
| História | 5 capítulos com diálogos (a jornada de Shin até o chefe final Valdrak na forma DESPERTAR). Progresso salvo. |
| Contra CPU | Escolha seu lutador, o adversário e a arena. 3 níveis de dificuldade. |
| Versus | 2 jogadores no mesmo aparelho (teclado/gamepads). |
| Treinamento | Ki infinito, boneco parado/defendendo/CPU, hitboxes visíveis, vida recarregável, lista de comandos. |
| CPU x CPU | Demonstração. |

## Sistema de combate

- **Movimento livre:** horizontal, **profundidade** (no chão, cima/baixo anda para o fundo/frente)
  e **voo em todas as direções** (botão VOAR decola/pousa). Combate no chão e no ar.
- **Avanço (perseguição):** segure AVANÇO para disparar em direção ao rival (persegue em 3D).
  Com direção, vira **esquiva** rápida com invencibilidade.
- **Combos:** SOCO ×4 (soco, soco, chute, giratório); SOCO→FORTE cancela num golpe forte;
  Cima+FORTE lança para o alto; Baixo+FORTE no ar crava no chão (abre cratera).
- **Perseguição-relâmpago:** depois de um golpe forte que arremessa, aperte AVANÇO para aparecer na
  frente do rival em pleno voo e golpeá-lo de volta (até 2 vezes por combo, 20 de ki).
- **Defesa e desvio:** segure DEF. Apertar DEF no instante exato do golpe faz o lutador **sumir e
  reaparecer atrás** do atacante. Defender gasta ki; sem ki, golpes fortes quebram a defesa.
- **Ki:** 4 barras. CARGA (segurar) recarrega com aura, poeira e pedras subindo.
  KI dispara rajadas (repita para metralhar). ESPECIAL = 1 barra, SUPREMO = 3 barras.
- **Choque de raios:** quando dois raios se encontram, ambos apertam os botões sem parar para empurrar.
- **Transformações** com animação, explosão de energia, mudança de cabelo/olhos, aura permanente,
  mais força e velocidade (o ki vai sendo drenado; ao zerar, a forma se desfaz).
- **Supremos cinematográficos:** a ação congela, a câmera dá zoom, tarjas pretas, linhas de
  velocidade e painel com retrato e nome do golpe.

## Lutadores

Os seis lutadores foram reconstruídos em pixel art animada a partir dos designs enviados
(cavaleiro sombrio, samurai rubro, guerreiro alado, samurai das lâminas, maga do fogo e ronin).
Cada um tem armadura, chapéu ou capuz, capa, asas ou casaco e arma próprios, e todas as
animações (andar, voar, golpes, dano, carga, raios, vitória…) são geradas a partir do esqueleto.

| Lutador | Arma / estilo | Especial | Supremo | Transformação |
|---|---|---|---|---|
| **Shin** — O Ronin do Chapéu de Palha | katana, equilibrado | Corte Relâmpago (teleporte + corte) | Mil Cortes do Vento | Tempestade |
| **Valdrak** — O Cavaleiro do Abismo | espada gigante, lento e forte | Lâmina Lunar (meia-lua de energia) | Ruína do Abismo (mega-raio) | Despertar |
| **Akagane** — O Samurai Rubro | lança, resistente | Lança Sísmica (onda pelo chão) | Chuva de Lanças | Oni |
| **Seraph** — O Anjo Caído | espada negra e asas | Lança de Luz | Juízo Celeste (raio) | Arcanjo |
| **Kagero** — O Samurai das Lâminas | katana, muito rápido | Corte Gélido (meia-lua) | Dança das Sete Lâminas | Lâmina Gélida |
| **Rubi** — A Maga Escarlate | magia de fogo | Chamas Gêmeas (rajada de bolas de fogo) | Sol Carmesim (esfera gigante) | Fênix |

## Arenas (com destruição)

Planalto Rochoso, Cidade em Ruínas, Templo Celeste e Geleira Eterna — céu que escurece com a
altitude, camadas com paralaxe, partículas de ambiente (poeira, brasas, pétalas, neve).
Rochas, prédios, carros, pilares e cristais **quebram** quando alguém é arremessado contra eles
ou atingido por explosões; impactos e raios **abrem crateras permanentes** no chão.

## Controles

**Teclado — Jogador 1:** WASD mover • J soco • K forte • L ki • H defesa • Shift avanço •
Espaço voar • E carregar • U especial • O supremo • I transformar • Esc pausa

**Teclado — Jogador 2:** setas • Num1/`,` soco • Num2/`.` forte • Num3/`/` ki • Num0/M defesa •
Num./Shift dir. avanço • Enter voar • Num+/N carregar • Num4/`;` especial • Num5/`'` supremo • Num6/B transformar

**Gamepad:** A soco • B forte • X ki • Y especial • LB defesa • RB avanço • LT carregar • RT voar •
Select transformar • R3 supremo • Start pausa

**Toque (Android):** joystick flutuante à esquerda; 10 botões à direita (SOCO, FORTE, KI, DEF,
AVANÇO, VOAR, CARGA, ESPECIAL, SUPREMO, TRANSF.); pausa no topo. Os menus também funcionam por toque.

## Estrutura

```
luta2d/
  index.html        página do jogo (largura lógica se adapta à proporção da tela)
  manifest.json     PWA (instalação no Android, tela cheia, horizontal)
  sw.js             cache offline
  icons/            ícones do app
  js/sprites.js     gerador de sprites em pixel art (esqueleto, contorno, sombreamento, cache) e animações
  js/characters.js  elenco: aparência, atributos, especiais, supremos, transformações
  js/fighter.js     máquina de estados do lutador: movimento, voo, combos, esquivas, especiais
  js/shots.js       rajadas, esferas, ondas, lanças, raios e choque de raios
  js/battle.js      rounds, colisões, cortes cinematográficos, HUD, pausa
  js/stage.js       arenas, paralaxe, crateras e objetos destrutíveis
  js/fx.js          câmera dinâmica e partículas (faíscas, explosões, aura, poeira, destroços)
  js/ai.js          CPU (fácil / normal / difícil)
  js/input.js       teclado, gamepad e controles de toque
  js/audio.js       efeitos sonoros e música sintetizados (WebAudio)
  js/menus.js       título, menus, seleção, história, opções, resultados
  tests/smoke.cjs   teste automático (Playwright)
```

## Testes

```bash
node luta2d/tests/smoke.cjs     # requer o pacote playwright com Chromium
```
Roda uma luta CPU x CPU (dificuldade difícil) para cada lutador em arenas diferentes e verifica
que não há erros de JavaScript, que os golpes conectam, que há dano e que a luta termina em K.O.
