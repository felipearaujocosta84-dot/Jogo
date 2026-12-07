# STREET CHAMPIONS

Jogo de luta 2D (HTML5 + JavaScript + Canvas 2D) para navegadores Android, com 7 lutadores feitos a partir das artes enviadas.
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
js/animations.js               rig por quadros: escolhe o quadro de cada estado, ancora no chão, ponta do golpe, efeitos
js/sprites-data.js             posição/âncora/ponta de cada quadro nos atlas (gerado por tools/build_sprites.py)
js/fighters.js                 dados dos 8 personagens (atributos, golpes, especiais, animações) e classe Fighter
js/combat.js                   golpes e frame data, colisões, combos, defesa, agarrões, projéteis, finalizações
js/controls.js                 teclado (1 ou 2 jogadores), gamepad e touchscreen multitoque
js/artificial-intelligence.js  IA (Fácil, Normal, Difícil, Chefe) com adaptação
js/stages.js                   5 arenas 2D com parallax, animações, iluminação e efeitos
js/intro.js                    apresentação cinematográfica antes da luta (diretor de câmera, efeitos, nomes, falas)
js/story.js                    roteiro do Modo História (prólogo, 5 capítulos, rival e final de cada personagem)
js/game.js                     partida (rounds, câmera, HUD, KO, finalizações) e laço a 60 FPS
js/menus.js                    menus, seleção, VS, resultados, pausa, história, arcade, torneio, treino
js/main.js                     inicialização e carregamento
js/assets.js                   carregamento sob demanda dos atlas (só os lutadores em cena; descarta os antigos)
js/lighting.js                 luz 2D: sombras projetadas, luz no corpo, contorno de luz, luzes dinâmicas, color grading
js/cutscene.js                 motor de cutscenes (atores com os quadros originais, câmera, falas, clima, efeitos)
js/campaign.js                 campanha "O Grande Torneio": abertura, 22 capítulos em 4 atos, epílogo
docs/ANALISE.md                análise da estrutura e dos problemas encontrados antes da atualização
docs/ASSETS_NECESSARIOS.md     lista exata da arte e do áudio que ainda precisam ser produzidos
assets/characters/<id>/        kairo, nayara, ragnar, vex, akuma, golem, rosa, caua — cada um com:
    sprites.png                  atlas com TODOS os quadros de combate recortados da folha (fundo transparente)
    effects.png                  efeitos desenhados na folha (gelo, fogo, raio, dragão, rochas...) quando existem
    portrait.png                 retrato 256×256 (HUD e seleção)
    art.png                      arte grande (tela VS, perfil)
tools/source/                  as 4 folhas originais enviadas
tools/sprites_config.json      retângulo de cada quadro/efeito/retrato nas folhas
tools/build_sprites.py         recorta, remove fundo, ancora e empacota (Python + Pillow + NumPy + SciPy)
assets/backgrounds|effects|sounds|music|interface/
```

## Personagens
| Personagem | Vel/Força/Resist./Alcance | Especiais (ESPECIAL · ▶+ESPECIAL · ▼+ESPECIAL) | Finalização |
|---|---|---|---|
| KAIRO — O Punho das Sombras | 5/3/3/3 | Onda Sombria · **Punho das Sombras** (sequência rápida de 5 golpes) · Joelhada do Eclipse | Eclipse Ascendente |
| NAYARA — A Guerreira Glacial | 4/3/4/4 | Lança de Gelo · **Tempestade Glacial** (congela por 2 s) · Estacas de Gelo | Tornado Glacial |
| RAGNAR — O Punho de Fogo | 2/5/4/3 | Bola de Fogo · **Punho Infernal** (soco carregado com explosão) · Chute Flamejante | Inferno Final |
| VEX — A Tempestade | 5/3/3/4 | Orbe Elétrico · **Ruptura Elétrica** (sequência de golpes elétricos) · Raio da Tempestade | Sobrecarga |
| AKUMA — O Samurai Perdido | 3/4/3/5 | Onda Esmeralda · **Dragão Esmeralda** (corte com energia verde) · Corte Ascendente | Mil Cortes do Dragão |
| GOLEM — O Destruidor | 1/5/5/3 | Arremesso de Rocha · Investida Rochosa · **Terremoto** (impacto no chão) | Sepultura de Pedra |
| ROSA — O Comandante | 4/4/3/4 | Soco Estelar · **Furacão do Comandante** (giro com chutes) · **Punho do Comandante** (soco carregado com explosão) | Explosão do Comandante |
| CAUÃ — O Mestre da Ginga (capoeira) | 5/3/3/4 | Armada · **Aú Martelo** (estrelas que passam por cima de projéteis) · **Rasteira** (baixa: defenda agachado) | Martelo do Berimbau |

Força multiplica o dano, Resistência reduz o dano recebido, Velocidade muda andar/correr/pulo e Alcance aumenta o raio da caixa
de acerto. A largura do corpo (empurrão/colisão) e a altura vêm do tamanho real de cada arte (Golem é o maior).

## Modo História
**O Grande Torneio** (campanha principal, `js/campaign.js`): abertura com o Rei Sombra e a apresentação de cada lutador na
sua arena; 22 capítulos em 4 atos (O Chamado, Alianças, Traição, O Rei Sombra) e epílogo. Rivalidades (Nayara × Ragnar,
Kairo × Akuma), a aliança "A Roda", a traição de Akuma, cópias de sombra dos heróis, o Mestre Ryuzen, a revelação do troféu
e dois chefes (Rei Sombra e a forma verdadeira). Cada capítulo: cena de abertura → diálogo → desenvolvimento → apresentação
do adversário → luta (com provocações próprias na apresentação) → cena pós-luta → gancho do próximo. Os capítulos liberados
podem ser revistos no menu de capítulos; o progresso é salvo.

**Histórias individuais**: as 8 histórias de 5 capítulos de antes continuam disponíveis no mesmo menu.

### Motor de cutscenes (`js/cutscene.js`)
Uma cena é uma lista de comandos (`actor`, `walk`, `say`, `cam`, `attack`, `hit`, `fall`, `fx`, `shadowify`, `light`,
`weather`, `title`, `caption`…; a lista completa está no início do arquivo). Os atores são os lutadores desenhados pelos
quadros originais, sem esticar: falam com gesto de cabeça/corpo, mudam de humor (quadros de apresentação, vitória,
derrota, dano), andam, correm, saltam, golpeiam e caem, sobre a arena de verdade, com sombra projetada e luz. Câmera: plano
geral, dois planos, sobre o ombro, rosto, mãos, pés, contra-plongée e panorâmica. Ainda há chuva, neve, brasas, cinzas,
pétalas, névoa, portais, raios, tremores, foco de luz, tarjas de cinema, narração e o botão PULAR CENA.

## Gráficos
- **Luz por arena** (`js/lighting.js`): sombra projetada do próprio desenho no chão, na direção da luz; luz e sombra no
  corpo; contorno de luz; brilho dos especiais, projéteis e fogo iluminando os lutadores e o chão; desfoque de movimento;
  a arena escurece durante especiais; "soco" de câmera nos impactos; reflexo no chão molhado; color grading.
- **Arenas** reagem aos golpes fortes (neon pisca, lanternas balançam, poeira, folhas, faíscas) e têm primeiro plano com parallax.
- **Configurações → Efeitos gráficos:** Completos / Reduzidos / Mínimos (para celulares fracos). Em qualidade automática,
  se o FPS cair, o jogo reduz a luz sozinho.
- **Memória:** só os atlas dos lutadores em cena ficam carregados (até 4; 3 em qualidade baixa).

## Apresentação cinematográfica
Antes da primeira luta de cada partida (fora do Treino), sempre nesta ordem: a arena aparece → a câmera mostra o lutador 1
entrando → close no rosto → close nas mãos e na postura → movimentos característicos → pose com o nome → o mesmo para o
lutador 2 → troca de provocações (um de cada vez, com legenda) → frente a frente (VS) → os dois assumem a guarda → 3, 2, 1 →
LUTEM! Há tarjas de cinema, cortes, zoom, panorâmicas, leve inclinação e tremor nos impactos.

**Estilo anime** (cortes secos e planos curtos):
- **Quadro de rosto:** depois da entrada, o retrato do próprio lutador aparece em tela cheia, em pixels nítidos, sobre linhas de foco na cor dele. Em seguida corta para uma faixa só com os olhos.
- **Close com fundo trocado:** no close do rosto, a arena vira um fundo de linhas de foco.
- **Carregamento:** a aura sobe, partículas e pedras flutuam, há um anel de poeira nos pés e raios em volta do corpo, sobre um campo de energia. Termina numa explosão de luz com onda de choque, e a arena reage.
- **Quadro de impacto:** dois ou três quadros em negativo preto e branco nos cortes fortes.
- **Nuvem de poeira:** cobre a tela no pouso de quem entra caindo, correndo ou pisando forte.

Os olhos de cada retrato são enquadrados por `EYES`, em `js/intro.js`.

**Retratos que piscam:** o rosto pisca no quadro de rosto e nas caixas de fala das cutscenes. Na faixa dos olhos, os olhos
acendem na cor da energia do lutador, com um clarão. Os quadros extras (`portrait_half.png`, `portrait_closed.png` e
`portrait_glow.png`) são edições do próprio retrato, geradas por `tools/make_blink.py` (`python3 tools/make_blink.py`).
Akuma, Golem e Rosa só têm o olho brilhando. Se algum desses arquivos faltar, o jogo usa o retrato normal.

| Lutador | Entrada | Movimento de personalidade | Pose característica | Fala |
|---|---|---|---|---|
| Kairo | corrida rápida com rastro e fumaça de sombra | sequência de socos com sombra nos punhos | chute → guarda | “Você não vai conseguir acompanhar meus movimentos.” |
| Nayara | surge num tornado de gelo, neve e cristais ao redor | lança uma esfera de gelo | braço erguido → guarda, estacas de gelo | “Prepare-se para congelar.” |
| Ragnar | caminha entre chamas | fecha os punhos, carrega e solta um soco com erupção de fogo | flexão com anel de fogo | “Vou acabar com essa luta!” |
| Vex | cai como um raio, vórtice elétrico | palma elétrica com descargas | chute ágil → guarda, raio | “Você nem vai me enxergar.” |
| Akuma | caminha com a katana, névoa verde | ergue a espada e corta (corte de energia verde) | aura de jade, espiral verde no chão | “Minha lâmina decidirá seu destino.” |
| Rosa | entra girando com rastros cor-de-rosa | prepara e solta o soco com explosão de estrelas | chute alto → braços erguidos | “Atenção, recruta: a aula de combate vai começar!” |
| Cauã | entra gingando | aú (estrela) | armada | “Na roda da capoeira, quem não ginga... cai!” |
| Golem | passos pesados: cada pisada treme a tela e racha o chão; a câmera começa nos pés e abre para mostrar o tamanho | soco no chão com estacas de pedra | erupção de lava | “Você será esmagado!” |

- **Pular:** botão PULAR ▶▶, ou ESPECIAL/pausa de um jogador humano.
- **Configurações:** Apresentação dos lutadores Completa (~14 s), Curta (~6 s) ou Desligada; Falas dos lutadores com voz
  do sistema + legenda, ou só legenda.
- **Dublagem real:** coloque o arquivo e registre em `SC.AUDIO_FILES`, ex.: `'line:kairo': 'assets/sounds/kairo_intro.mp3'`
  (o jogo usa o arquivo no lugar da voz do sistema).
- **Quadros:** as apresentações usam poses da folha diferentes das usadas no combate (ex.: tornado, vórtice, katana
  erguida, flexão) e as tocam em sequência. Como as folhas não trazem animações próprias de entrada, cada etapa é uma
  sequência curta de poses existentes + efeitos, não uma animação quadro a quadro. O roteiro fica em `cine` de cada
  lutador (`js/fighters.js`): `enterF` (entrada), `present` (close), `act` (personalidade), `sig` (pose característica).
  Para usar animações completas quando existirem, recorte os quadros novos (veja "Como adicionar quadros novos") e liste-os
  nesses campos, ex.: `enterF: { f: ['entra0', 'entra1', 'entra2', ...], fps: 12 }`.

## Controles
- **Touch:** direcional à esquerda (◀ ▶, ▲ pulo, ▼ agachar, diagonais deslizando o dedo); à direita SOCO, SOCO FORTE, CHUTE, CHUTE FORTE, DEFESA, AGARRAR, ESPECIAL e SUPER (acende dourado com a energia cheia). Multitoque, dá para deslizar entre botões.
- **Teclado J1:** WASD mover · J soco · U soco forte · K chute · I chute forte · L/Espaço defesa · O especial · H agarrar · Y super · Esc pausa.
- **Teclado J2 (Versus local):** setas · Numpad 1/4/2/5 golpes · 3 defesa · 6 especial · 0 agarrar · 7 super.
- **Gamepad:** padrão (X/Y socos, A/B chutes, LB defesa, RB especial, RT agarrar, LT super).
- Mecânicas: combos encadeados, cancelamento em especial, uppercut lançador + golpes aéreos (juggle), contra-ataque,
  defesa alta/baixa, esquiva (DEFESA + direção), recuo rápido (◀◀), corrida (▶▶), agarrão com escape, atordoamento, empurrão na parede.

### Luta no estilo anime (combos longos)
Inspirado no ritmo dos jogos de luta de anime: combos longos, perseguição no ar e golpes que atravessam a tela.

| Movimento | Como fazer | O que acontece |
|---|---|---|
| Sequência encadeada | Soco → Chute → Soco forte → Chute forte / ▼ Soco forte | cada golpe que acerta pode ser cancelado num mais forte (até 7 seguidos); dentro do combo o rival recua menos e o corpo acompanha |
| Super pulo | ▲ logo depois do uppercut (▼ + Soco forte) acertar | salta até a altura do rival lançado, já de frente |
| Combo aéreo | no ar: Soco → Chute → Soco forte → Chute forte | os dois ficam suspensos a cada golpe; até 5 golpes no ar |
| Cravada no chão | Chute forte no fim do combo aéreo | o rival desce com força, quica no chão e o combo continua |
| Quique na parede | golpes que lançam com força perto da parede | o rival bate na parede e volta (uma vez por combo) |
| Queda arrastando | qualquer queda com velocidade | o corpo escorrega pelo chão levantando poeira |
| Passo instantâneo | DEFESA + ▶ (15 de energia; no meio do combo, 25) | some e reaparece nas costas do rival, deixando a imagem para trás; no meio do combo o rival fica suspenso para continuar |
| Dash aéreo | no ar: ▶ ▶ ou ◀ ◀ | avanço reto no ar com rastro (uma vez por pulo) |
| Carregar energia | segure DEFESA + ESPECIAL | aura de chamas na cor do lutador, pedrinhas subindo, chão tremendo; enche a energia em ~3 s (fica vulnerável) |
| Super golpe | SUPER com a energia cheia | a arena escurece com raios de energia, o rival congela, o lutador avança e, se acertar, faz uma rajada de ~20 golpes aparecendo em volta do rival, terminando num golpe que explode e lança longe (~280 de dano; pode ser defendido no avanço) |

Os nomes dos supers ficam em `SUPER_NAMES` (`js/combat.js`). Todos os golpes da rajada usam os quadros desenhados de cada
lutador (soco, chute, uppercut, voadora, rasteira), sem esticar nada. A IA também usa tudo isso: lançador + super pulo +
combo aéreo, passo instantâneo no meio do combo, carrega energia quando está longe e solta o super quando o rival está ao alcance.

## Sobre as animações (leia)
As 4 imagens enviadas são **folhas de poses**: cada uma tem de 12 a 24 poses soltas de cada personagem, não sequências
completas quadro a quadro. Cada pose foi recortada da folha **sem redesenho** (mesma roupa, cor, cabelo e proporção), com o
fundo removido, ancorada pelos pés e colocada no atlas `sprites.png`. O jogo mostra, para cada estado, a pose da folha que
corresponde a ele (ex.: preparo → impacto → retorno de um soco usando 2 poses). Entre as poses só há transformações do
corpo inteiro (inclinação, respiração, recuo, queda); **nenhum quadro intermediário foi inventado**. O resultado é animação
por poses-chave, mais "dura" que uma animação completa de 8–12 quadros por golpe.

Animações que **ainda precisam de assets próprios** (hoje usam a pose mais próxima da folha):
- **Kairo:** levando golpe, caindo/no chão, levantando, vitória, derrota, defesa (usa a guarda), golpes agachados (só 1 pose
  agachada), pulo neutro, efeitos dos especiais (sombra/aura são efeitos do motor, não da folha).
- **Nayara:** a mais completa; faltam quadros intermediários de andar/correr e um pulo próprio.
- **Ragnar:** levando golpe (usa a defesa), pulo, derrota.
- **Vex:** defesa e levando golpe (usam a guarda), derrota, corrida própria.
- **Akuma:** levando golpe, caindo/no chão, chutes (a folha só tem golpes de espada), derrota.
- **Golem:** caindo/no chão, chutes, levando golpe (usa a defesa), derrota. Algumas poses (g5, g8, g13) encostam em outras poses
  na folha e ficaram com a borda cortada.
- **Rosa** (folha de 16 poses, fundo branco removido; poses r01–r16 lidas da esquerda para a direita, de cima para baixo):
  guarda r01 · socos r05, r09→r10 (avanço) · chute frontal r02 · chute alto r03 (é um chute para trás; usado no chute
  giratório) · chute voador r06 · giro r07, r08, r11 · esquiva r12 · defesa/agachado r13 · preparo do especial r14 ·
  especial r15 (explosões amarelas viraram os efeitos `burst`/`burst2`) · vitória r16. Tiras por categoria em
  `assets/characters/rosa/poses/` (geradas por `tools/export_pose_strips.py`; não entram no APK).
  **Segunda folha** (`rosa_sheet2.png`, poses s01–s16; s01, s02, s03, s07, s10, s14 e s15 estavam desenhadas olhando para a
  esquerda e foram espelhadas pela opção `flip` do `extraSheets`): guarda/respiração s08 · andar r01→s12→s08→s04 ·
  agachado s05 (base dos golpes agachados) · defesa s07 · chute alto s03→s02 · joelhada no ar s01 · esquiva s10 (rolamento e
  passo para trás) · levando golpe s14 · arremessada no ar s11 · levantando s15→s13 · derrota s15 · vitória r16↔s16.
  Ainda faltam: deitada no chão (o nocaute gira a pose de dano), corrida própria, pulo próprio (usa r04/r06), s06 e s09
  (chute alto alternativo e recuo) estão catalogadas mas sem uso. A marca "Dola AI" das imagens não é usada.
- **Cauã** (capoeira; 7 folhas de fundo branco, `tools/source/caua_1..7.png`): b = bênção (b0–b5), a = aú (a0–a5), r = rasteira /
  meia-lua (r0–r5), g = ginga (g0–g6), k = cocorinha (k0–k5), m = armada (m0–m5), x = grade de movimentos (x0–x20; a grade
  vinha em escala menor e foi ampliada 2,85× para ficar do mesmo tamanho; pedaços de poses vizinhas foram limpos com `clear`/`solo`).
  Uso: guarda b0↔b5 · andar x0–x3 (ginga) · soco fraco g1→g2 · galopante (soco forte) g0→x13 · bênção (chute fraco) b1–b4 ·
  armada (chute forte e especial) m1–m5 · golpes agachados r1–r4 (cocorinha, meia-lua, rasteira) · esquiva x6 (negativa) ·
  defesa g5 · pulo x9/x16 · golpes aéreos x10, x11, x14→x15 · levando golpe x16 · lançado x19 · levantando x17→x20 ·
  derrota k1 (cocorinha) · vitória a3↔a4 (parada de mão) · aú martelo a1–a4→x14.
  Ainda faltam: deitado no chão (o nocaute gira a pose de dano), corrida própria (usa x9/x2), projétil e efeitos próprios
  (não há desenhos de energia nas folhas; o Cauã não tem projétil). Como as poses de soco ficam com a mão perto do corpo,
  os golpes do Cauã têm mais deslocamento para a frente (`normals` em `js/fighters.js`), como na ginga.
- **Todos:** quadros intermediários (antecipação, impacto, recuperação) de cada golpe; animação de andar com ciclo completo.

**Como adicionar quadros novos:** coloque a folha em `tools/source/`, cadastre o retângulo de cada quadro em
`tools/sprites_config.json` (`frames: { nome: [x0, y0, x1, y1] }`), rode `python3 tools/build_sprites.py` e liste os
quadros na animação desejada em `anims` do personagem (`js/fighters.js`), ex.: `hit: A(['hit0', 'hit1', 'hit2'], { fps: 14 })`.
Nomes de animação: idle, walk, run, jump, crouch, block, blockstun, LP, HP, LK, HK, cLP, cHP, cLK, cHK, jLP, jHP, jLK, jHK, grab,
hit, knockdown, getup, victory, defeat, intro, sp_neutral, sp_forward, sp_down. Para golpes, a primeira metade dos quadros é
o preparo e a última é o impacto; a caixa de acerto vai para a ponta (pixel mais à frente) do quadro de impacto.

Movimento e combate: andar/correr com aceleração e freio, corpo avança junto com cada golpe, recuo deslizante ao ser atingido,
caixa de colisão do corpo baseada na largura real do personagem (sem atravessar o rival), **caixa de acerto na ponta do
punho/pé/espada desenhado**, buffer de comandos (~8 quadros, inclusive durante o congelamento do impacto) para combos,
contador de golpes com multiplicador de dano.

## Conjuntos de movimentos (folha de movimentos)

A folha `tools/source/moves_sheet.png` (6 painéis: Kairo, Nayara, Ragnar, Vex, Akuma, Golem) foi separada por personagem e
categoria — **combate, socos, chutes, ataques aéreos, defesa, esquivas, especiais, projéteis, impactos e finalizações**.
Recortes em `tools/moves_config.json`.

- **Efeitos → no jogo.** 37 efeitos (cortes de sombra, gelo, fogo, raios, ondas de jade, rochas e magma) entram no
  `effects.png` de cada lutador (guardados em 2x e ampliados no desenho, para economizar memória no Android) e são
  sincronizados pelos golpes em `js/movefx.js`: rastro no quadro ativo dos golpes fortes, efeito no ponto do acerto,
  efeito no chão quando o rival é lançado, aura ao iniciar especial, saída do projétil, imagem residual nas investidas,
  e efeitos de abertura e de golpe final nas finalizações. O Kairo, que não tinha projétil desenhado, ganhou a onda crescente.
- **Poses → referência.** As poses dessa folha têm ~90 px de altura (os quadros do jogo têm 160–460 px) e o traço é
  diferente (rosto, cabelo, roupa e, no Golem, o corpo inteiro): usá-las como quadros trocaria a aparência dos lutadores.
  Ficam separadas e alinhadas pelos pés em `assets/characters/<id>/moves/<categoria>.png` + `index.json`
  (`python3 tools/build_moves.py`), como guia para desenhar os quadros que faltam. Não vão para o APK.
- **Vagas de quadros.** Cada animação tem uma quantidade ideal de quadros; o que falta vira uma vaga com nome fixo
  `<animação>@<n>` (ex.: `HK@2` = 3º quadro do chute forte, `dodge@0` = 1º quadro da esquiva). Cadastre o recorte com esse
  nome em `tools/sprites_config.json`, rode `python3 tools/build_sprites.py`, e o jogo passa a usá-lo naquela posição, sem
  mexer no código. A lista completa do que existe e do que falta está em **`docs/MOVIMENTOS.md`**
  (`node tools/moves_report.cjs` com o jogo servido em `localhost:8765`).
- **Transições.** Ao trocar de animação (golpe → guarda, pouso → parado, levantar → guarda etc.) o quadro anterior some em
  6 quadros por cima do novo, em vez de um corte seco; golpes, dano e quedas continuam instantâneos.

## Vídeo do menu

`assets/interface/menu.mp4` (H.264, 40 s, sem a tela final do TikTok) toca em loop, **sem som**, atrás da tela de título e
do menu principal, que agora usa uma coluna lateral translúcida para deixar o vídeo à mostra. Pode ser desligado em
Configurações → "Vídeo no menu". Para trocar, substitua o arquivo. No APK o vídeo fica sem compressão e é servido com
suporte a `Range` (necessário para o player do WebView repetir o vídeo).
O vídeo usa cenas de filmes de terceiros: serve para uso pessoal; para publicar o jogo, troque por um vídeo próprio.

## Trilha sonora

A trilha do jogo são 4 músicas em `assets/music/` (`musica1.mp3` a `musica4.mp3`, volume igualado em −14 LUFS). Elas tocam em
sequência em todas as telas (menu, seleção, história e lutas): quando uma acaba, começa a próxima, e depois da quarta volta
para a primeira. Trocar de tela não reinicia a música. A ordem fica em `SC.PLAYLIST` (`js/audio.js`); para pôr mais músicas,
coloque o arquivo na pasta e acrescente o caminho na lista. Só a faixa atual e a próxima ficam carregadas na memória.

Fora as músicas, os sons são sintetizados em tempo real: passos, berimbau, atabaque, trovão, portal, batida de coração, além dos golpes. Para usar arquivos reais, preencha
`SC.AUDIO_FILES` em `js/audio.js` (ex.: `punch: 'assets/sounds/punch.mp3'`).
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
