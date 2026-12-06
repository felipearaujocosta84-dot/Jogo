# STREET CHAMPIONS: arte e áudio que ainda precisam ser produzidos

Nenhum desenho novo foi inventado nesta atualização. Quando a folha de um lutador não tem um quadro, o jogo reaproveita o
quadro desenhado mais próximo e mexe o corpo inteiro (deslocar, girar ou recuar), sem esticar e sem mudar as proporções.
Esta lista diz exatamente o que falta para que cada movimento tenha o seu próprio desenho.

Levantamento feito no código (`def.anims` de cada lutador em `js/fighters.js` e quadros em `js/sprites-data.js`).

## Regras para as novas folhas (para encaixarem sem retrabalho)

- **Escala:** a mesma da folha atual de cada lutador, com os pés na mesma linha de base e o mesmo ponto de apoio (meio dos pés).
- **Personagem:** a mesma aparência, roupa e proporção do desenho original. Fundo transparente, sem sombra no chão (o jogo desenha a sombra).
- **Nomes:** um quadro por célula, numerados em sequência. Depois de recortados, os quadros entram em `js/sprites-data.js` e na lista `anims` do lutador.
- **Quantidade:** de 3 a 6 quadros por ação. Golpes precisam de preparação, impacto e recuperação.

## 1. Quadros que faltam em todos os 8 lutadores

| Ação | Quadros por lutador | Hoje o jogo usa |
|---|---|---|
| Andar para trás (`walkBack`) | 4–6 | o ciclo de andar para frente tocado ao contrário, com o corpo inclinado para trás |
| Golpe forte recebido (`hitHeavy`) | 2–3 | o quadro de dano leve com cambaleio do corpo inteiro |
| Provocação (`taunt`) | 3–4 | os quadros de apresentação (`present`) |
| Corrida curta (`dash`) | 2–3 | os quadros de correr |
| Expressões de rosto para as cutscenes (raiva, surpresa, alegria, tristeza) | 1 por expressão (busto) | os quadros de corpo inteiro mais parecidos (apresentação, vitória, derrota, dano) |
| Falando (boca aberta/fechada, busto) | 2 | o corpo balança levemente a cada sílaba |

### Retratos de rosto (close-ups)

Os quadros de piscar e de olhos brilhando (`assets/characters/<id>/portrait_half.png`, `portrait_closed.png` e
`portrait_glow.png`) foram **derivados do retrato original** com `tools/make_blink.py`: a pálpebra é feita copiando a pele
do próprio retrato e o brilho pinta só a área do olho. Não são desenhos novos. Funcionam, mas um artista faria melhor:

| Lutador | Hoje | Seria melhor |
|---|---|---|
| Kairo, Ragnar, Cauã | piscar + brilho derivados | olho semicerrado e fechado desenhados à mão |
| Nayara, Vex | piscar + brilho derivados (o olho fechado fica um pouco “oval” de perto) | olho fechado desenhado à mão |
| Akuma (máscara), Golem (olhos de pedra), Rosa (óculos) | só brilho | não piscam; pode ficar assim |

Se um desenho à mão for colocado com o mesmo nome e o mesmo tamanho do `portrait.png`, o jogo usa ele no lugar.

## 2. Lacunas de cada lutador

| Lutador | Sem desenho próprio | Ações com só 1 quadro (pedem 3–5 quadros) |
|---|---|---|
| Kairo | caído no chão (`knockdown`), levantar (`getup`), golpe no ar recebido (`airHit`), esquiva (`dodge`) | agachado, defesa, socos e chutes agachado e no ar, dano, derrota, apresentação, especial ▼ |
| Nayara | golpe no ar recebido, esquiva | parada (idle), agachada, defesa, dano, caída, vitória, derrota, apresentação, especial ▶ |
| Ragnar | apresentação (`intro`), golpe no ar recebido, esquiva | agachado, defesa, golpes no ar, dano, caído, vitória, derrota, especial ▼ |
| Vex | golpe no ar recebido, esquiva | agachada, defesa, socos no ar, dano, caída, vitória, derrota, apresentação, especial ▼ |
| Akuma | caído no chão, golpe no ar recebido, esquiva | corrida, agachado, defesa, socos no ar, dano, levantar, vitória, derrota, apresentação, especial ▼ |
| Golem | caído no chão, golpe no ar recebido, esquiva | agachado, defesa, golpes no ar, dano, levantar, vitória, derrota, apresentação |
| Rosa | caído no chão | agachado, defesa, esquiva, socos no ar, dano, dano no ar, derrota, apresentação |
| Cauã | caído no chão | agachado, defesa, esquiva, golpes no ar, dano, dano no ar, derrota, apresentação |

Para quem não tem quadro de caído, a cutscene gira o quadro de dano em 90°. Na luta, é o quadro de dano com o corpo
inteiro tombado. Esse é o item mais visível da lista.

## 3. Efeitos desenhados (folha `effects.png`)

| Lutador | Efeitos hoje | Falta |
|---|---|---|
| Cauã | 0 (usa partículas do motor) | rastro da meia-lua, poeira do aú, onda da armada, impacto do martelo |
| Rosa | 2 | estrela do Soco Estelar em 3–4 quadros, vento do Furacão |
| Vex | 6 | orbe elétrico em giro (4 quadros), descarga no chão |
| Kairo | 7 | onda sombria crescendo (4 quadros) |
| Todos | — | Rei Sombra: portal desenhado e fumaça própria (hoje desenhados por código) |

## 4. Cenários

As arenas são desenhadas por código, com camadas de parallax. Para trocar por arte, basta colocar os arquivos em
`assets/backgrounds/<arena>_far.png`, `_mid.png` e `_near.png` (2400×720, PNG transparente). Para as cenas da campanha
seriam bem-vindos:

- o salão do trono do Rei Sombra (capítulos 21 e 22, hoje usam o castelo);
- o "templo de memória" dentro do troféu (capítulo 19, hoje usa o templo escurecido);
- a praça da roda de capoeira (capítulos 7 e 18, hoje usam a arena urbana).

## 5. Áudio

| Arquivo | Onde entra | Hoje |
|---|---|---|
| `assets/sounds/music_city.mp3` … `music_underground.mp3` | trilha de cada arena | trilha procedural por arena |
| `music_story.mp3`, `music_tension.mp3`, `music_sad.mp3`, `music_boss.mp3`, `music_ending.mp3` | cutscenes, traição, chefe, final | trilhas procedurais |
| `line:<lutador>` (uma fala por lutador) | apresentação e falas | voz do sistema (Android/Chrome) com o timbre do lutador |
| Falas da campanha (dublagem, cerca de 260 falas) | cutscenes | voz do sistema + legenda |
| Passos por tipo de chão (pedra, terra, metal, água) | passos na luta e nas cenas | um passo sintetizado |
| Gritos de golpe por lutador (3 por lutador) | golpes e especiais | voz sintetizada por formantes |

Os arquivos são registrados em `SC.AUDIO_FILES` (`js/audio.js`), por exemplo `'music:city': 'assets/sounds/music_city.mp3'`.
Quando o arquivo existe, ele substitui o som procedural automaticamente.
