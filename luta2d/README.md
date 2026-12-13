# Lâminas do Eclipse — jogo de luta 2D

Jogo de luta 2D em pixel art, feito do zero com **HTML5 + CSS + JavaScript puro + Canvas 2D**.
Não depende de bibliotecas nem de build: é só abrir o `index.html` (de preferência por um servidor local).
É um projeto separado; o projeto de futebol 3D que já estava no repositório não foi alterado.

## Como jogar

```bash
cd luta2d
python3 -m http.server 8000
# abra http://localhost:8000 no navegador (no celular: http://IP-do-computador:8000)
```

Também abre com dois cliques no `index.html`, sem servidor. No Android, use o menu do Chrome
"Adicionar à tela inicial" para jogar em tela cheia, na horizontal.

## Personagens (todos vindos das folhas de sprites fornecidas)

| Personagem | Estilo | Especial | Investida | Golpe Supremo |
|---|---|---|---|---|
| Cavaleiro das Trevas (Kael Varn) | Tanque, golpes pesados | Estaca Glacial (surge sob o rival) | Rasgo Abissal | Lâmina do Abismo Glacial |
| Samurai de Fogo (Takeshi Homura) | Força | Bola de Fogo Homura | Avanço das Brasas | Inferno do Xogum |
| Anjo Caído (Seraphiel) | Aéreo (pulo triplo) | Pena Crescente | Mergulho Celeste | Julgamento das Asas Caídas |
| Ronin Mestre (Mestre Jinsei) | Velocidade | Onda Cortante | Corte da Correnteza | Dragão da Maré Azul |
| Bruxa do Caos (Vermília) | Ataque à distância (ki mais barato) | Estrela do Caos | Anel Carmesim | Cataclismo Carmesim |
| Ronin das Sombras (Kagetora) | Esquivas longas | Meia-Lua Violeta | Passo Fantasma | Lua Violeta Cortante |
| Elfa da Floresta (Lyrael) | Velocidade e pulo alto | Lâmina de Folhas | Dança das Folhas | Fúria da Árvore Ancestral |
| Cavaleiro Sombrio (Morvane) | Tanque, golpes pesados | Espinhos do Vazio (surgem sob o rival) | Meia-Lua do Juramento | Coroa de Chamas Negras |
| Guerreiro Lendário (Aldren) | Equilibrado, muito poder | Esfera Celeste | Mil Lâminas | Maré das Mil Lâminas |
| Guerreira (A Lâmina de Leque Vermelho) | Rápida, transforma-se | Leque Vermelho / Magia Azul (despertada) | Leque Giratório | Ataque Supremo (só despertada) |
| Elfa Azul (A Feiticeira do Gelo) | Magia de gelo | Estilhaços de Gelo | Cajado Giratório | Nevasca Suprema |
| Loira de Fogo (A Chama Dourada) | Equilibrada | Erupção de Chamas (sob o rival) | Espada Giratória | Chama Dourada Suprema |
| Coelhinha (A Pata Vermelha) | A mais rápida | Adagas Arremessadas | Adagas Giratórias | Dança das Adagas Vermelhas |
| Ceifador (O Coletor de Almas) | Alcance, pesado | Foice Arremessada | Foice Giratória | Colheita Espectral |
| Guerreira Laranja (A Espada em Chamas) | Força | Erupção de Chamas (sob o rival) | Espada Giratória | Espada em Chamas Suprema |
| Peregrino (O Portador da Luz) | Poder | Pilares de Luz | Cajado Giratório | Luz do Peregrino |
| Entidade Roxa (A Sombra Viva) | Tanque, lenta | Pilares Roxos (sob o rival) | Giro Sombrio | Sombra Viva Suprema |
| Samurai Vendada (A Lâmina Silenciosa) | Velocidade | Lâminas do Chão | Katana Giratória | Lâmina Silenciosa |
| Senhor de Terno (O Cavalheiro das Sombras) | Equilibrado | Lâminas de Sombra (sob o rival) | Giro da Capa | Cavalheiro das Sombras |

Os três últimos vêm da folha rotulada `sheet_d_rotulada_7.png` (idle, caminhada, corrida, pulo, defesa, ataque
leve, ataque pesado, combo, habilidade especial, dano, derrota e vitória). As outras linhas dessa folha
(Samurai, Anjo, Ronin, Bruxa) já estavam no jogo, vindas da primeira folha, e foram mantidas como estavam.

### Movimentação

- **Andar para frente** e **correr** (toque duplo na direção, ou joystick de toque empurrado até o fim).
- **Recuar** (andar para trás): o lutador continua **olhando para o rival** e recua com um ciclo próprio de
  passos (a caminhada tocada ao contrário, com o tronco inclinado para trás). Nos três personagens novos o
  ciclo de recuo também intercala a pose de guarda.
- **Correr para trás** (toque duplo para trás): recuo rápido, ainda de frente para o rival, com inclinação maior,
  poeira à frente dos pés e imagens residuais.
- Os quadros de andar, recuar e correr avançam pela **distância percorrida**, não pelo tempo:
  os passos ficam sincronizados com o deslocamento em qualquer velocidade.

## Sistema de combate

- **Vida** (1000) e **ki** em 3 barras (300). Especial = 50 de ki, investida = 100, golpe supremo = 200.
- **Combos**: ATQ, ATQ, ATQ (soco → chute → arma) → ARMA (pesado, derruba) → ESP (especial) → SUPER.
  O dano diminui aos poucos em combos longos.
- **Defesa** (segurar DEF): reduz o dano a uma pequena parte. **Defesa perfeita** (DEF no instante do golpe)
  atordoa o atacante e libera o contra-ataque.
- **Esquiva** (ESQ): rápida e com invencibilidade. **Esquiva perfeita** gera câmera lenta, e o próximo ATQ
  **teleporta às costas do rival** (contra-ataque).
- **Recuperação**: aperte ESQ ao cair no chão para levantar na hora.
- **Carregar ki**: segure ↓ (aura de energia).
- Projéteis que se encontram se anulam ("CHOQUE!"). Golpe acertado durante a preparação do rival vale "CONTRA!" (+20 % de dano).
- Pausa de impacto, tremor de tela, faíscas por elemento (gelo, fogo, luz, água, sombra) e câmera lenta no K.O.
- **Golpe Supremo** com câmera cinematográfica: zoom no lutador, faixas de cinema, retrato e nome do golpe.

## Modos

- **História** — "O Eclipse Carmesim": prólogo, cenas com diálogos entre cada luta, 4 rivais e um chefe final
  (Arauto do Eclipse) e um epílogo diferente para cada personagem.
- **Arcade** — 7 lutas com dificuldade crescente, pontuação e recorde salvo.
- **Jogador × CPU** — escolha seu lutador, o da CPU e a arena.
- **2 Jogadores** — no mesmo teclado, com dois controles ou no mesmo celular (cada um usa metade da tela).
- **Wi-Fi Local** — dois aparelhos na mesma rede Wi-Fi, sem internet: um cria a sala, o outro entra pelo código/IP
  (veja "Multiplayer na Wi-Fi" abaixo).
- **Treino** — boneco parado ou defendendo, vida e ki se recuperam sozinhos.
- 20 personagens e 19 arenas:
  - desenhadas por código: Cidadela do Eclipse, Templo Carmesim, Santuário Celeste, Bambuzal ao Luar, Círculo do Caos e Vila Esquecida;
  - feitas com os cenários enviados: Cascata do Outono, Planalto dos Titãs, Cemitério Estelar, Dojo das Lanternas,
    Mercado do Dragão e Castelo da Lua Verde. Os GIFs mantêm a animação original (cachoeira, nuvens, lua), e cada
    arena tem partículas próprias (folhas, poeira, estrelas, luz, vaga-lumes) e paralaxe com a câmera.
  - pacote de dezembro (7 cenários enviados): Clareira da Espada, Ponte do Dragão, Trono do Abismo, Geleira
    Silenciosa, Cidade Afundada, Ermo Cinzento e Portão da Chuva. Os GIFs em pixel art ampliada voltam ao tamanho
    original (vizinho mais próximo, sem perder pixels) e as faixas pretas de "cinema" são cortadas
    (`AJUSTES` em `tools/converter_arenas.py`); o Portão da Chuva (GIF reamostrado) é reduzido pela metade, com 1 a cada
    3 quadros. A arte da Ponte do Dragão é assinada por Kirokaze (a assinatura ficava na faixa preta cortada).
  - Os cenários com imagem carregam só quando são usados (no máximo 3 na memória); a tela de arenas usa miniaturas.
- **Música:** o tema enviado (`assets/musica/tema.mp3`) toca no título, nos menus e no resultado, e é a trilha das
  7 arenas novas (continua de onde estava ao entrar na luta). As outras arenas mantêm a trilha sintetizada.
  O volume segue "Volume da música" nas Configurações.

## Menu principal

Logo à esquerda, opções em lista com marcador em losango, e o grupo de heróis (retratos originais com contorno
vermelho) à direita, sobre fumaça vermelha animada com brasas. Navega com setas/W S, mouse, toque ou controle.
No app Android aparece também "Sair do jogo".

### Guerreira (pacote `adicionar-no-jogo-android`)

Importada por `tools/importar_guerreira.py` a partir das 24 folhas originais (`assets/source/guerreira/`,
quadros 224×256, pés em y=246) e do `animacoes.json`; nenhum sprite foi redesenhado. A lógica do
`PersonagemLuta.kt` foi recriada no motor JS (o APK é um WebView):

- combo encadeado mãos → chutes → leque (ATQ ×3); acerto só nos quadros de impacto (fase ativa do golpe);
- SUPER fora da forma despertada = transformação (`transformacao.png`, invulnerável), que deixa o dano ×1,25,
  troca o idle por `forma_despertada.png` e o especial pela magia azul (`combo3_magia.png`);
- já despertada, SUPER = Ataque Supremo (`ataque_supremo.png`), gastando 200 de ki (a barra de MP do jogo);
- vitória (`vitoria.png`) no fim do round, queda/levantar com `dano_queda.png`, revanche pelo menu de resultado;
- nome, título e cor vêm de `assets/personagens.json` (veja "Elenco Android" abaixo).

### Elenco Android (pacote `elenco-android`: 10 lutadores, 24 animações cada)

`tools/importar_elenco.py` importa os outros 9 lutadores das folhas originais (`assets/source/elenco/personagemN/`,
quadros 224×256, pés em y=246) e dos `animacoes.json` (fps/quadros); nenhum sprite foi redesenhado. Para cada um
ele gera o atlas com as 24 animações e calcula as fases dos golpes (a fase ativa são os quadros em que o golpe/efeito
mais avança). Algumas folhas desenham o lutador menor (raio do supremo/magia): essas animações ganham escala extra
e a âncora vai para as botas; quadros quebrados (lutador ausente ou duplicado) ficam fora da luta (lista `excluir`).

- **Nomes, títulos e cores:** edite `assets/personagens.json` (campos `nome`, `titulo`, `cor_apresentacao`) e gere
  o APK: o `construir_apk.py` regenera `js/data/elenco-config.js` a partir dele.
- **Luta:** ATQ ×3 = combo de mãos/garras → chutes → combo de arma (o do JSON); ARMA = fim do combo de mãos;
  ESP = golpe especial da folha (estilhaços, adagas, foice, pilares, lâminas; os de fogo/pilares roxos/lâminas de
  sombra surgem sob o rival); frente+ESP = golpe giratório; SUPER = transformação (dano ×1,25, ESP vira o combo de
  magia) e, já despertado, Ataque Supremo (200 de MP); ↓+ESP = poção (pega e bebe, +20% HP, 1 por round);
  ↓+ARMA = provocação (acenar, +30 MP); parado ~6 s = senta e cochila. A área de acerto vem do próprio quadro
  (o golpe desenhado), só nos quadros de impacto e à frente do lutador. O MP regenera devagar.
- **Arena:** antes de cada round um lutador faz a transformação e o outro a vitória; depois READY... e FIGHT!.
- **Seleção:** grade de 5 colunas com os 19 lutadores; a prévia do lutador do elenco passa pelas 24 animações.
- **Memória:** os atlas do elenco carregam só quando a luta é escolhida (durante a apresentação) e os que
  saem de uso são liberados (`G.sprites.garantir`).
- **Não usados na luta (só na prévia da seleção):** `caminhar_frente` e `caminhar_costas` (o jogo é de visão
  lateral) e as folhas de "vida" que estão em close-up ou com quadros duplicados em alguns lutadores
  (acenar, beber poção, sentar, dormir — nesses casos a provocação usa a vitória e a poção usa só o "pegar").

### Lâmina Lunar (pacote `dois-lutadores-android`)

Importada por `tools/importar_elenco.py` (`personagem12` → `lamina_lunar`), com as 24 animações e sem sprite novo.
Moveset próprio (lógica em `js/data/personagens.js`, `js/game/projeteis.js` e `js/game/lutador.js`):
ATQ ×3 = Dança das Lâminas (área dos dois lados do corpo) → Lâminas Orbitais (bumerangue que acerta na ida e na
volta) → Lança Lunar (área tirada do quadro); ARMA = Chuva de Lâminas (lâminas caem do céu à frente);
ESP = Onda Lunar (crescente); frente+ESP = Tornado Rosa; frente+ESQ perto do rival = some em pétalas e reaparece
nas costas dele; SUPER = Forma Despertada (dano ×1,25, ESP vira Lua Cheia) e depois Raio Lunar (200 de MP).
O **Cavaleiro Vazio** do mesmo pacote não foi incluído: a arte e os golpes reproduzem o protagonista de outro jogo.

### Apresentação de luta (estilo Dragon Ball Legends)

Antes de cada luta (`js/ui/apresentacao.js`): entrada do jogador 1 em tela cheia com faixa diagonal de título
e nome, entrada do oponente, tela VS dividida na diagonal e, já na arena, READY... e FIGHT!. Toque, clique ou
Enter/Esc pulam a apresentação. A Guerreira usa `conjurar_magia.png` grande nas entradas e `idle.png` no VS;
os outros personagens usam o retrato.

## Controles

| Ação | Jogador 1 | Jogador 2 | Controle | Toque |
|---|---|---|---|---|
| Mover / pular / carregar ki | A D / W / S | Setas | Analógico | Joystick |
| Andar / recuar (sempre de frente para o rival) | A D | ← → | Analógico | Joystick |
| Correr (para frente ou para trás) | toque duplo na direção | toque duplo | — | joystick até o fim |
| Ataque (soco/chute/arma) | J | Num1 / Delete | A | ATQ |
| Golpe pesado | K | Num2 / End | X | ARMA |
| Especial (frente + = investida) | L | Num3 / PgDn | B | ESP |
| Defesa | U | Num4 / Insert | LB / RB | DEF |
| Esquiva | I | Num5 / Home | LT / RT | ESQ |
| Golpe Supremo | O | Num6 / PgUp | Y | SUPER |
| Pausa | Esc / P | NumEnter | Start | ❚❚ |
| Voltar (menus) | Esc / Backspace | — | B / Select | — |

**Controle (gamepad) Bluetooth/USB:** no APK o controle é lido direto pelo Android (`MainActivity.dispatchKeyEvent`/
`dispatchGenericMotionEvent`, inclusive direcional "HAT" e gatilhos analógicos); no navegador usa a Gamepad API.
O 1º controle a ser usado é o Jogador 1 e o 2º é o Jogador 2 (no modo 2 Jogadores); contra a CPU qualquer controle
comanda o Jogador 1. Nos menus: direcional/analógico navega, A confirma, B ou Select volta, Start confirma/pausa.
Ao usar o controle, os botões de toque somem (opção "Controles de toque: automático"). O controle vibra quando o seu
lutador toma dano (mais forte em golpes pesados e no K.O.), se tiver motor de vibração e a opção Vibração estiver ligada.

Jogando sozinho, as setas e o teclado numérico também controlam o Jogador 1.

## Estrutura do projeto

```
luta2d/
├── index.html               telas do jogo (menus em HTML/CSS, luta em Canvas 2D)
├── manifest.webmanifest     instalação como app (tela cheia, horizontal)
├── css/style.css            visual dos menus, HUD de toque, telas de seleção/VS/história
├── assets/
│   ├── source/              folhas de sprites originais enviadas
│   ├── personagens/<id>/    sprites.png (atlas de quadros) e retrato.png de cada personagem
│   └── icones/              ícones do app
├── tools/extrair_sprites.py recorta a primeira folha e gera os atlas + js/data/sprites-data.js
├── tools/converter_arenas.py  converte os cenários enviados (assets/source/arenas) para assets/arenas
│                            e gera js/data/arenas-imagens.js (GIF animado vira grade de quadros)
├── tools/montar_titulo.py   monta assets/titulo/herois.png (arte do menu principal) a partir dos retratos
├── tools/importar_elenco.py    importa os 9 lutadores do elenco Android e gera js/data/sprites-elenco.js
│                            e js/data/elenco-config.js (de assets/personagens.json)
├── tools/importar_guerreira.py  importa a Guerreira (folhas + animacoes.json) e gera js/data/sprites-data-guerreira.js
├── tools/extrair_sprites_folha2.py  recorta Elfa, Cavaleiro Sombrio e Guerreiro Lendário da folha rotulada
│                            (sheet_d) e gera os atlas + js/data/sprites-data-2.js
└── js/
    ├── data/                sprites-data.js e sprites-data-2.js (gerados), personagens.js, arenas.js, historia.js
    ├── core/                base (config), audio (sons e música sintetizados), entrada (teclado/controle/toque),
    │                        sprites, particulas, camera
    ├── game/                lutador (estados e golpes), projeteis, ia (CPU), batalha (rounds e regras),
    │                        hud, cenarios (arenas em pixel art geradas por código)
    ├── ui/                  menus (fluxo de todos os modos), toque (controles virtuais)
    └── main.js              laço principal a 60 Hz, tela e carregamento
```

## Como os sprites foram montados

As animações usam **apenas os quadros das imagens enviadas** (folha `sheet_a_preto.png`, a que tem fundo preto
e os 6 personagens completos, com o mesmo estilo). O script `tools/extrair_sprites.py`:

1. remove o fundo e recorta cada quadro (caixas definidas por personagem e por linha da folha);
2. calcula a âncora dos pés de cada quadro, para os personagens não "escorregarem" entre quadros;
3. monta um atlas por personagem e grava as coordenadas em `js/data/sprites-data.js`.

Para refazer a extração (requer `pip install pillow numpy scipy`):

```bash
python3 tools/extrair_sprites.py            # gera os atlas
python3 tools/extrair_sprites.py --preview  # também gera assets/personagens/<id>/_conferencia.png
```

As folhas originais não têm quadros próprios para algumas ações (soco e chute separados, defesa, pulo,
vitória). Essas animações foram montadas com os quadros mais parecidos de cada personagem, mais efeitos por código:
escudo de energia na defesa, imagens residuais na esquiva, inclinação e esticada no pulo, brilho no impacto,
aura na vitória. O mapa quadro → animação de cada personagem fica em `js/data/personagens.js` e pode ser
ajustado ali. As outras duas folhas (rotulada e com nomes) ficam em `assets/source` como referência.

A folha `sheet_d_rotulada_7.png` é tratada por `tools/extrair_sprites_folha2.py` (mesmo uso, com `--preview`).
Cada quadro é recortado da sua coluna rotulada e recebe um nome pela animação (`idle0`, `andar2`, `combo3`...).
As linhas divisórias da folha e os rótulos de nome são apagados, e cada personagem ganha um atlas próprio
(sem misturar personagens). Como esses personagens foram desenhados menores na folha, `escalaSprite`
em `personagens.js` os ajusta à altura dos demais.

## Otimização para celular

- Lógica com passo fixo de 60 Hz e desenho na taxa da tela; resolução lógica de 288 linhas ampliada sem
  suavização (pixel art nítida) e densidade de pixels limitada a 2×.
- Cenários pré-desenhados em camadas e reaproveitados (paralaxe sem custo de redesenho).
- Limite de partículas ajustável (qualidade Alta / Média / Baixa).
- Áudio 100 % sintetizado: nenhum arquivo de som para baixar.
- Pausa automática ao trocar de app, tela cheia e trava na horizontal no primeiro toque, vibração nos impactos.

## Multiplayer na Wi-Fi (sem internet)

- **Host:** Wi-Fi Local → Criar sala. Aparece o **código** (3º e 4º números do IP: 192.168.1.37 → 1×256+37 = `293`)
  e o IP. O app abre um servidor TCP na porta 47777 (`android/src/.../Rede.java`).
- **Convidado:** Wi-Fi Local → digita o código (ou o IP completo) → Entrar. O código é completado com o início do IP
  do próprio aparelho, então os dois precisam estar na mesma rede (ou um conectado ao ponto de acesso do outro).
- **Lobby:** cada um escolhe o lutador, o host escolhe a arena e a luta começa quando os dois apertam Pronto.
- **Luta sincronizada (lockstep):** cada aparelho envia só os botões de cada quadro (3 quadros de atraso, ~50 ms);
  os dois simulam a mesma luta com as mesmas entradas e a mesma semente aleatória. A cada segundo o host manda um
  resumo do estado; se divergir, o convidado adota os valores do host. Se um pausa, o outro mostra "O OPONENTE PAUSOU".
- Depois da luta: Revanche (os dois aceitam), Voltar ao lobby ou Sair da sala. Queda da Wi-Fi é detectada em ~12 s.
- No navegador (PC), a sala funciona entre duas abas do mesmo navegador (BroadcastChannel), útil para testar.

## APK para Android

```bash
python3 android/construir_apk.py     # gera dist/LaminasDoEclipse.apk
```

O app (`android/src/.../MainActivity.java`) abre o jogo em uma WebView em tela cheia, na horizontal,
com a tela sempre acesa, lê controles Bluetooth/USB e abre a sala TCP da Wi-Fi local. O botão "voltar" do Android pausa a luta, volta nos menus e fecha o jogo na tela inicial.
Requer Android 7.0 ou mais novo.

O script não precisa do Android SDK: baixa do Maven Central as classes do Android (Robolectric `android-all`),
o compilador DEX (`dalvik-dx`) e a biblioteca oficial de assinatura (`apksig`), escreve o manifesto binário e o
`resources.arsc` por conta própria e assina o APK (esquema v2). Precisa de JDK 11+ e Python 3.

A chave de assinatura é criada em `android/chave/laminas.p12` (fora do git). Guarde esse arquivo: para instalar
uma versão nova por cima da antiga, o APK precisa ser assinado com a mesma chave. Com outra chave,
é preciso desinstalar o jogo antes. Para lançar uma versão nova, aumente `VERSAO_CODIGO` no script.
