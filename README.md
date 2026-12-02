# Reinos de Aurora

RPG de fantasia medieval em mundo aberto 3D, feito com **Babylon.js + JavaScript + HTML + CSS** (Vite),
pensado para rodar no navegador de **celulares Android** (na horizontal).

Protagonista: **Mira** — modelo `Meshy_AI_Little_Ram_Hugbot_20261201_animated_mixamo_All_animation.glb`
com suas animações originais. Habitantes: modelo `Npc_AI_Mushroom_Sprite_20261201_animated_mixamo_All_animation.glb`.

## Como rodar

```bash
npm install
npm run dev        # abre em http://localhost:5173 (e no IP da rede, para testar no celular)
npm run build      # gera /dist (copia /assets junto)
npm run preview    # serve o /dist
```

### APK Android

O jogo é empacotado como app Android com **Capacitor** (pasta `/android`): tela cheia imersiva, sempre na horizontal,
tela não apaga durante o jogo, funciona offline (todos os assets vão dentro do APK; os GLBs originais 2K ficam de fora).

- **Automático:** a cada push, o GitHub Actions (`.github/workflows/android-apk.yml`) compila o APK e o publica na
  release **`apk-mais-recente`** do repositório (e como artefato da execução).
- **Local** (precisa de JDK 21 e Android SDK): `npm run apk` → `android/app/build/outputs/apk/debug/app-debug.apk`.
- Instalação: baixe o APK no celular, toque nele e permita "instalar apps de fontes desconhecidas".
- É um APK *debug* (assinado com chave de teste). Para a Play Store será preciso gerar um AAB assinado com chave própria.

No celular pelo navegador: abra o endereço de rede mostrado pelo Vite, toque em **Novo jogo** (entra em tela cheia).
No computador: WASD move, mouse arrasta a câmera, J/F ataca, K defende, L esquiva, Espaço pula, E interage,
Q modo furtivo, I inventário, M mapa, O diário, C personagem, Esc menu.

---

## Etapa 0 — Análise dos arquivos (feita antes de programar)

### Modelos animados (verificado no arquivo, não presumido)

| | Protagonista (Little Ram Hugbot) | NPC (Mushroom Sprite) |
|---|---|---|
| Malha | 1 malha, 14.838 vértices, pele (skin) | 1 malha, 19.521 vértices, pele (skin) |
| Material | PBR: cor, normal, metal/rugosidade (PNG 2048², ~9 MB) | idem (~9,5 MB) |
| Esqueleto | Mixamo, **28 ossos** | Mixamo, **28 ossos, mesmos nomes** → esqueletos compatíveis |
| Animações | **20** | **10** |

**Animações da protagonista** (e uso no jogo — ver `scripts/player/PlayerAnimations.js`):
Idle_4 (parada), Walking (andar), Running (correr), Injured_Walk (pouca vida), Sneaky_Walk_inplace (furtivo),
Spear_Walk (andar com lança equipada), Right_Uppercut_from_Guard (ataque), Sword_Parry_Backward (defesa, mantida
no quadro de guarda), slide_light (esquiva), Parkour_Vault_with_Roll_inplace (pulo / transpor obstáculo baixo),
Face_Punch_Reaction_1 (dano e nocaute), Stand_Up1 (levantar ao reaparecer), Male_Bend_Over_Pick_Up (pegar itens,
abrir baús), Pull_Radish (colher), Swim_Forward / Swim_Idle (nadar), Confident_Strut (emote "Desfilar").
Reservadas sem uso nesta versão: Push_Forward_and_Stop, Walk_Turn_Right_Female, open_door_3.

**Animações dos NPCs** (ver `scripts/npcs/NpcAnimations.js`): Walking, Running, Hand_on_Hip_Gesture (parado/vigiando),
Confused_Scratch (pensar/trabalhar), Big_Wave_Hello (acenar), Gentlemans_Bow (reverência/oração),
Stand_and_Drink (comer/beber), Female_Walk_Pick_Put_In_Pocket (colher/comprar), push_up e situps (treino).

**Root motion** detectado (deslocamento do osso Hips): slide_light (5,27 m), Swim_Forward (1,74 m),
open_door_3, Walk_Turn_Right_Female, Push_Forward_and_Stop e Female_Walk_Pick_Put_In_Pocket (NPC).
Essas animações são convertidas para "no lugar" ao carregar e a curva original é guardada; a esquiva usa
essa curva para mover a personagem exatamente como a animação foi criada.

**Animações que NÃO existem** (estados `null`, prontos para receber arquivos futuros, sem improviso):
ataque pesado/arco e morte da protagonista; ataque, defesa e morte das criaturas; dormir, sentar, martelar,
cozinhar e pescar dos NPCs (esses NPCs ficam "dentro" das casas/prédios e continuam sendo simulados).

### Pacotes de cenário

| Pacote | Conteúdo | Formato | Licença |
|---|---|---|---|
| medieval-village.zip | 26 GLB low-poly (taverna, moinho, capela, ferraria, estábulo, castelo...) | cores sólidas, 4–14 materiais, sem texturas, em *studs* | Shuriken Studio: uso livre em jogos; proibido redistribuir os modelos isoladamente |
| japanese-town.zip | 25 GLB (pagode, santuário, dojo, casa de chá, castelo, jardins...) | idem (+2 JPG no jardim de carpas) | idem |
| jungle-temple.zip | 25 GLB (pirâmide, entrada, cachoeira, armadilhas, tesouro...) | idem | idem |
| enchanted-wilds-free-forest | 12 GLB texturizados (árvores, arbustos, pedras, cogumelos...) | PBR, cor JPEG + normal/MR PNG, em metros | Enchanted Wilds License: uso livre em jogos; proibida revenda/redistribuição como pacote |

Créditos e licenças também aparecem no menu inicial do jogo.

---

## Otimizações aplicadas aos assets (sem substituir modelos)

Ferramentas em `tools/asset-pipeline/`.
- **Personagens**: malha, esqueleto e as 20/10 animações intactos; texturas 2K PNG → WebP (1024 protagonista, 512 NPC):
  16 MB → 3,6 MB e 15 MB → 3,4 MB. Os arquivos originais ficam ao lado e podem ser usados em
  *Configurações → Personagens com texturas originais 2K*.
- **Kits Shuriken**: hierarquia achatada, cores sólidas gravadas como cores de vértice e 1 material compartilhado
  (ex.: cabana com 289 sub-malhas → 1). Escala 0,3 m por stud.
- **Floresta**: texturas reduzidas + 3 a 4 níveis de **LOD** gerados (ex.: árvore 7.867 → 717 → 228 → 62 triângulos),
  com a cor da textura gravada nos vértices dos LODs.

Resultado medido (cena da vila, qualidade média): **1.084 → 155 draw calls**; floresta densa: 90 draw calls /
~374 mil triângulos; qualidade baixa: 48 draw calls / ~194 mil triângulos.

---

## O que está implementado (primeira versão jogável)

1. **Menu inicial** (continuar, novo jogo, qualidade gráfica, créditos/licenças), tela de carregamento com progresso, tela cheia + horizontal.
2. **Protagonista GLB** com as animações originais, **transições suaves** (crossfade por pesos), root motion extraído.
3. **Câmera em terceira pessoa** com suavização, colisão com terreno/prédios/árvores e realinhamento automático.
4. **Joystick virtual** flutuante (esquerda), botões grandes (direita): atacar, defender, esquivar, pular, interagir (contextual, com rótulo) e modo furtivo. Arrastar a tela gira a câmera.
5. **Vila de Pedravale** com os 26 modelos do kit medieval (os militares no Forte de Rocha-Alta, vizinho): praça com fonte, mercado (3 bancas + carroça), taverna, ferraria, capela, 14 casas, estábulo, moinho, serraria, campos de cultivo, estradas, lampiões, colisões e pontos de interação.
6. **120 NPCs cadastrados** (`scripts/npcs/NpcDatabase.js`), cada um com nome, id, profissão (22 tipos: ferreiros, comerciantes, agricultores, guardas, cozinheiros, pescadores, artesãos, estalajadeiros, moleiros, monges, samurais, exploradores...), personalidade (9 tipos), casa, local de trabalho, rotina, necessidades (fome, sede, energia, social), família/amigos/rival, afinidade com a protagonista, localização e estado.
7. **Gerenciador de NPCs** (`NpcManager.js`): todos simulados o tempo todo (rotina + necessidades + deslocamento simplificado); só os mais próximos ganham corpo 3D (limite 8/14/22 por qualidade, raio 45/60/75 m, histerese, pool de corpos reutilizados, 1 ativação por vez). Caminhos com A* numa grade de navegação por região. Conversas entre NPCs com balões de fala, cumprimentos à protagonista, desvio, corrida na chuva. Estado individual salvo. Novos modelos de habitantes: registrar em `NPC_MODELS`.
8. **Rotinas ligadas ao relógio**: acordar, café em casa, trabalho, almoço, pausas, lazer conforme personalidade (taverna, praça, mercado, capela, treino), dormir; guardas com turno noturno.
9. **Floresta Encantada** explorável (vegetação procedural densa em células com LOD por instância, cabana do ermitão, ruínas, lago, gruta com baú, bosque secreto, Cachoeira do Véu).
10. **Interação com NPCs**: diálogo com afinidade (♥), conversa/rumores, missões, favores, comércio (compra e venda), presentes. As falas reagem a horário, clima, personalidade, afinidade e decisões.
11. **Missões**: 6 principais encadeadas (com uma escolha que muda reações), 8 secundárias e **favores gerados para habitantes comuns** (buscar itens, levar recados). Diário, rastreador na tela e marcador no minimapa.
12. **Salvamento**: automático (90 s, ao sair do app, ao concluir missão principal), manual e ao dormir. Inclui o estado de todos os 120 NPCs.

Além disso: **combate** (ataque com mira assistida, defesa, esquiva com invulnerabilidade, críticos, inimigos com IA de patrulha/detecção/perseguição/ataque/defesa/retorno à origem, chefe com invocação, barras de vida, números de dano, nocaute e reaparecimento), **progressão** (XP, níveis, atributos Força/Vigor/Agilidade, equipamentos arma/armadura/acessório com bônus), **inventário** com 25 itens, **coleta** (rabanetes, ervas, cogumelos, minério, peixes), baús, camas (dormir/salvar), quadro de avisos, armadilhas na selva, **natação**, **ciclo de dia e noite** (amanhecer, dia, pôr do sol, noite com estrelas e lua), **clima** (limpo, nublado, chuva, tempestade com relâmpagos, névoa) com tendência por região, **água animada**, cachoeira com névoa, pontes, **Cidade de Hanamori** (25 modelos japoneses) e **Selva de Itzaru** (25 modelos do templo), mapa completo, minimapa, configurações (qualidade, sensibilidade, inverter eixo, volume, limite de FPS, contador de FPS) e sons sintetizados.

---

## Atualização v0.2 — menu, seleção de personagens, monstros e vegetação

### Novos modelos analisados (antes da integração)

| | Tyrant (`mostro_Tyrant_..._All_animation.glb`) | Hooded Nomad Bot (`Hooded_Nomad_Bot_optimized.glb`) |
|---|---|---|
| Malha / material | 12.247 vértices (15.119 tri), 1 PBR, texturas PNG 4K (~25 MB) | 17.323 vértices (20.440 tri), 1 PBR, normal PNG + cor/MR JPEG |
| Esqueleto | Mixamo 28 ossos (compatível com os demais) | Mixamo 28 ossos |
| Dimensões | 1,7 m (pose T) — usado em escala 1,9 como chefe | 1,7 m |
| Animações | 19: Walking, Running, Attack, Punch_Combo, Double_Combo_Attack, Angry_Ground_Stomp_1, Roundhouse_Kick, Lunge_Roundhouse_Kick, Reaping_Swing, Block3, Roll_Dodge, Jump_with_Arms_Open, Parkour_Vault, Swim_Forward, Stand_and_Drink, Male_Bend_Over_Pick_Up, 3 de arma/arco | 16: Walking, Running, Punch_Combo(_1), Axe_Spin_Attack, Step_in_High_Kick, Sweeping_Kick, Lunge_Spin_Kick, Roundhouse_Kick, Flying_Fist_Kick, Double_Combo_Attack, Block1, Stand_Dodge_2, Basic_Jump, Walk_Forward_While_Shooting, **dying_backwards** |
| Babylon.js | glTF 2.0 padrão, sem extensões: compatível | idem |
| Faltam no arquivo | idle e morte (usa guarda lenta e dissolução) | idle (usa guarda lenta) |

Versões mobile (WebP 1024, animações intactas): 31 MB → 2,7 MB e 10 MB → 2,8 MB. Originais em `assets/monsters/*/source/`
(ficam fora do APK). Mapeamento em `scripts/combat/EnemyData.js`.

**Comportamento**: área de origem, patrulha, detecção (reduzida no modo furtivo), perseguição, golpes com as animações
originais e impacto sincronizado, defesa (Block), esquiva (Dodge), dano, morte (dying_backwards no Nômade), retorno e
regeneração ao perder a protagonista. O **Tirano** é chefe de região: rugido ao despertar, pisão em área, barra de chefe.

**Distribuição** (cada região com sua fauna): cogumelos na floresta; Nômades nas Ruínas do norte, na Gruta do Eco,
nas montanhas a leste, no penhasco da cachoeira e na selva; Tiranos na Selva de Itzaru (junto aos guardiões da pirâmide)
e nas montanhas do Véu.

### Vegetação densa e permanente
- Árvores visíveis **até o horizonte** (LOD3 agrupado num lote global por espécie); camadas de vegetação:
  árvores grandes/jovens, arbustos, samambaias, grama (modelo + tufos procedurais), **4 tipos de flores**, cogumelos,
  pedras com musgo, troncos caídos, tocos, palmeiras e plantas da selva, cerejeiras em Hanamori, **juncos nas margens**.
- **Clareiras, bosques fechados e manchas de flores** por mapas de ruído; trilhas e estradas livres; árvores afundadas
  no terreno inclinado (sem flutuar); nada nasce dentro de construções ou de outros troncos.
- **Sem sumiços**: LOD com histerese, plantas pequenas diminuem gradualmente no limite do alcance, células com margem
  ampla de descarregamento.
- **Bugs corrigidos**: (1) limites de mundo das instâncias não eram recalculados → frustum culling escondia grupos ao
  girar a câmera; (2) clones com thin instances compartilhando geometria disputavam o estado de vértices da GPU →
  triângulos gigantes (afetava plantações e a cabana usada em duas regiões). Agora a vegetação usa 1 malha por
  espécie/LOD para o mundo todo e grupos repetidos ganham geometria própria.
- **Vento** nas folhas, grama e flores (plugin de material no shader, mais forte com chuva).
- Custo medido na floresta (qualidade média): ~95 draw calls.

### Menu e seleção de personagens
- Menu 16:9 no estilo da referência: painel preto à esquerda, título grande, palco 3D atmosférico à direita com a
  personagem (modelo GLB real e animações originais), luz de recorte, névoa, partículas, raios de luz e poeira.
- Opções: START (continua ou começa), NEW GAME, CONTINUE, CHARACTER SELECT, OPTIONS, CREDITS, EXIT (fecha o app no Android).
- Seleção: retrato (gerado do próprio modelo 3D quando não há arte), nome, descrição, atributos, CONFIRM/BACK; a escolha vai
  para o save. Novas personagens: `scripts/player/CharacterRegistry.js` (cada uma com seu GLB e mapeamento de animações).
- **Arte de destaque**: a imagem de referência enviada (fan art de Lumine, de Genshin Impact, de outro artista) **não foi
  incorporada** por ser personagem e arte de terceiros. Para usar uma ilustração própria ou licenciada, salve-a como
  `assets/textures/menu-hero.png` — o menu passa a exibi-la automaticamente à direita.
- Botão "voltar" do Android: no jogo abre/fecha o menu; no menu volta à tela anterior.

---

## Atualização v0.3 — Modo História, 30 missões, cinemáticas e gamepad

### Campanha "O Coração Partido" (`scripts/quests/Campaign.js`, `StoryScenes.js`)
A protagonista acorda sem memória em Pedravale e descobre ser a última **Guardiã da Aurora**. Vilão principal:
**Malkor, o Arauto Cinzento** (cria a febre cinzenta, desperta os autômatos e comanda os Tiranos). Aliados: Isolda, Bruno,
Joca, Padre Anselmo, Capitão Rodrigo, Ermitão Fennel, Monge Kenshin, Sayuri e Ixchel. Reviravoltas: o Capitão vendeu o
Forte para salvar a filha; a protagonista é a reencarnação da Guardiã Aurélia; Fennel é irmão de Malkor.

| Capítulo | Missões | Chefe / destaque |
|---|---|---|
| 1 — O Despertar | 1–5 | investigar marcas, encontrar o martelo, esporos, proteger Joca |
| 2 — A Vila Esquecida | 6–10 | rastros, Vila Esquecida, carta do traidor, julgamento (escolha), **Sentinela Nômade** |
| 3 — A Floresta Proibida | 11–15 | Ermitão, cogumelos, enigma das runas lunares, **Rei Micélio**, destino do fragmento (escolha) |
| 4 — O Reino Oriental | 16–20 | Hanamori, cerimônia do chá, proteger Sayuri, **Kage, a Lâmina Sombria**, revelação (escolha) |
| 5 — O Templo Perdido | 21–25 | Ixchel, trilha das armadilhas, enigma dos glifos, **Tirano de Itzaru**, relicário |
| 6 — O Último Confronto | 26–30 | perdoar/exilar Fennel (escolha), Lâmina da Aurora, **Tirano do Véu**, cerco de Pedravale, **Malkor** (escolha final) |

Cada missão tem nome, história, local, NPCs, inimigos, objetivos, recompensas e condição de conclusão; cada uma só libera
após a anterior; cada capítulo concluído dá recompensa extra. Tipos de objetivo: conversar, explorar, investigar/encontrar
objeto, tesouro, enigma, derrotar monstros, chefe, proteger NPC (ondas), coletar, entregar, escolha. O final muda conforme
as escolhas (Rodrigo, fragmento, Fennel, Malkor). As 8 missões secundárias e os favores continuam.

No mundo: coluna de luz sobre o objetivo, marcador no minimapa, distância no rastreador, NPCs da história esperam no local,
acampamentos/chefes surgem quando a missão pede (chefes já derrotados no mundo livre voltam para a missão).

### Cinemáticas (`Cinematics.js`, `PortraitStudio.js`)
Faixas de cinema, plano aberto/close/sobre o ombro/plano geral, retratos gerados dos próprios modelos 3D, nome, texto com
digitação, toque/A para avançar, escolhas, **Pular** (botão, Esc ou Start — escolhas nunca são puladas), animações
originais dos personagens, projeção do vilão.

### Gamepad (`scripts/ui/Gamepad.js`)
Gamepad API com mapeamento padrão; detecta **Xbox**, **PlayStation** (DualShock/DualSense, "Wireless Controller") e
controles **Bluetooth/USB genéricos** do Android, mostrando os ícones certos (A/B/X/Y ou ✕/○/□/△). Analógico esquerdo move,
direito gira a câmera; A/✕ pula, B/○ esquiva, X/□ interage, Y/△ ataque especial, RB/R1 ataca, LB/L1 bloqueia, LT/L2 furtivo,
RT/R2 usa poção, Start/Options pausa, View/Share abre o mapa, R3 centraliza a câmera, D-pad navega nos menus (LB/RB trocam
abas). Zona morta radial, sensibilidade, vibração e remapeamento (sem botões duplicados) em Configurações. Ao usar o controle
a interface de toque some; ao tocar na tela ela volta. Reconexão automática.
Novo **ataque especial** usa a animação original `Push_Forward_and_Stop` (onda de choque em cone), também com botão ✨ no toque.

### Menu de pausa, diário e salvamento
Pausa: Continuar, Missões, Inventário, Personagem, Mapa, Configurações, Salvar jogo, Voltar ao menu principal — tudo
navegável pelo controle. Diário com abas Campanha (capítulos, 30 missões, status, história, local, personagens, inimigos,
objetivos, recompensas), Secundárias e Favores. O save guarda progresso da campanha, missão atual, missões concluídas,
escolhas, cenas vistas, enigmas, inventário, nível e posição.

### Testes executados
- **Campanha completa automatizada**: um roteiro joga as 30 missões usando os sistemas reais (diálogos, cenas, interações,
  combate, enigmas, proteção), salva na missão 12, recarrega pelo CONTINUE e conclui até o final — todas concluídas em ordem.
- **Gamepad simulado** (Gamepad API com perfis Xbox 045e, PlayStation 054c e Bluetooth genérico): movimento, câmera, zona
  morta, todas as ações, pausa, navegação, abas, voltar, remapeamento, desconexão/reconexão e alternância toque↔controle.
- **Ainda não testado em hardware real**: controles físicos e aparelho Android.

## Atualização v0.4 — Cavalo e katanas

### Cavalo (`scripts/player/Horse.js`) — "Warhorse Lite" (Literock Studios)
Arquivo analisado antes da integração: esqueleto de 39 ossos com `saddle_socket` (sela, 1,67 m) e estribos, 9.916
triângulos, olha para +Z, ~2,5 m de comprimento. Animações **originais** (todas no lugar, sem deslocamento da raiz):
`idle_loop` (4 s), `walk_loop` (1,2 s), `canter_loop` (0,67 s) e `rear` (2,5 s). Versão mobile em
`assets/mounts/warhorse/warhorse_mobile.glb` (texturas WebP 1024, 1,1 MB); original intacto em `source/`.
- **Montar/desmontar**: botão 🐴 (toque), D-pad ↑ (controle), tecla H, ou "Montar no cavalo" no botão de interação.
  Montada, interagir (✋ / X / □ / E) desmonta pelo lado livre; o cavalo **fica parado no mundo** onde foi deixado.
- **Chamar**: o mesmo botão longe do cavalo faz ele vir galopando (se estiver a mais de 260 m, ele surge a ~45 m).
- **Marchas pelo joystick**: leve = passo (`walk_loop`, ~2,3 m/s), médio = trote (`walk_loop` acelerado 1,8×,
  ~4,8 m/s — o arquivo **não tem animação de trote**), até o fim = galope (`canter_loop`, ~10,5 m/s, gasta energia).
  Pular (A / ✕ / espaço) empina (`rear`). Curvas com raio limitado, desacelera em curvas fechadas, inclina no terreno,
  é barrado por paredes, água funda e encostas íngremes.
- **Na sela**: a protagonista é presa ao osso `saddle_socket` (Δ medido < 0,1 m em todas as marchas). O GLB dela não tem
  animação de montaria, então a pose é a animação original de parada **mais** um ajuste de rotação nas pernas
  (coxas abertas, joelhos dobrados) aplicado depois da animação — nenhuma animação foi substituída.
- **Câmera** em terceira pessoa mais alta e afastada montada, realinha mais rápido e abre um pouco no galope.
- Golpe que nocauteia derruba do cavalo; cenas de história desmontam automaticamente; posição do cavalo e
  "estava montada" vão para o save (CONTINUE volta montada). Ícone 🐴 no minimapa quando desmontada.

### Katanas (`scripts/combat/WeaponVisual.js`) — "anime-mecha-katana-kit"
O kit traz 4 katanas num só arquivo; `tools/asset-pipeline/katana_split.mjs` separa cada uma (1–2 malhas, texturas
WebP 512, ~100–125 KB). Original intacto em `assets/weapons/katanas/source/`.
| Item | Ataque | Extra | Preço (loja de Hanamori) |
|---|---|---|---|
| Katana do Vento Cinza (`katana_gw`) | +15 | — | 240 |
| Katana Sukashi (`katana_sk`) | +17 | +10% crítico | 280 |
| Katana do Punho Branco (`katana_wh`) | +19 | — | 320 |
| Katana Térmica (`katana_ht`) | +21 | queimadura: +25% do dano em 🔥 | 380 |
- O kit é entregue uma vez ao carregar o jogo (também em saves antigos); equipar/desequipar no Inventário.
- A arma aparece na **mão direita** (osso `RightHand`), com encaixe conferido nas poses de parada, corrida e golpe;
  um rastro de luz acompanha a ponta durante ataques (laranja na térmica). Bônus de dano, crítico e alcance entram no combate.

### Testes executados (v0.4)
Montar pelo botão de interação, pelo 🐴 (toque) e pelo D-pad ↑ (controle Xbox simulado); passo/trote/galope pelo
joystick e pelo analógico (velocidade, marcha e animação conferidas); empinar; desmontar e o cavalo permanecer no lugar;
chamar a 60 m; nocaute montada; salvar montada e CONTINUE; 4 katanas equipadas/na mão/desequipadas; queimadura da
térmica; regressão de combate, coleta, colheita, natação, nocaute, rotinas, save e campanha completa (30 missões).

## Atualização v0.6 — Tora, personagem jogável (Tyrant)

O arquivo enviado (`mostro_Tyrant_..._All_animation.glb`) é idêntico (mesmo MD5) ao do chefe Tyrant que já estava no
projeto; modelo e 19 animações originais são reaproveitados, sem duplicar nem alterar o chefe. Registrada como
**Tora, a Tirana Rebelde** (`TYRANT_PLAYER_ANIMS` em `PlayerAnimations.js`):
| Estado | Animação original | Observação |
|---|---|---|
| parado | `Block3` lenta | o arquivo não tem animação de parado |
| andar / correr / nadar | `Walking` / `Running` / `Swim_Forward` | |
| ataque | `Punch_Combo` (0–0,9 s) | primeiro soco do combo |
| especial | `Angry_Ground_Stomp_1` (0–0,9 s) | pisão = onda de choque |
| esquiva | `Roll_Dodge` | rolamento com o deslocamento original (3,4 m) |
| pulo | `Jump_with_Arms_Open` (1,17–2,6 s) | |
| dano | `Walk_Backward_with_Gun_inplace` (0–0,6 s) | não há reação a dano no arquivo |
| nocaute / levantar | `Male_Bend_Over_Pick_Up` (0,6–1,5 s / 1,5–2,7 s) | não há morte no arquivo |
| pegar / colher | `Male_Bend_Over_Pick_Up` | |
| emote | `Walk_Forward_with_Bow_Aimed` | |

Altura na sela ajustada (`seatDy`, quadril 0,97 m). Retratos da seleção enquadrados pela altura do osso da cabeça.
O ataque especial agora usa a velocidade definida no mapeamento de cada personagem (Mira e Nyx mantêm 1,6×).

## Atualização v0.5 — Nyx, personagem jogável (Hooded Nomad Bot)

O arquivo enviado (`Hooded_Nomad_Bot_optimized.glb`) é idêntico (mesmo MD5) ao que já estava no projeto para o monstro
Nômade, então o mesmo modelo e as mesmas 16 animações originais são reaproveitados — nada foi duplicado nem substituído,
e os Nômades inimigos continuam iguais. Registrada em `CharacterRegistry.js` como **Nyx, a Nômade Desperta**
(aparece na tela CHARACTER SELECT ao lado da Mira, com retrato gerado do próprio modelo).

Mapeamento (`NOMAD_PLAYER_ANIMS` em `PlayerAnimations.js`), só com animações do arquivo:
| Estado | Animação original | Observação |
|---|---|---|
| parado | `Block1` lenta | o arquivo não tem animação de parado (mesma escolha do monstro) |
| andar / correr | `Walking` / `Running` | furtivo, ferida e nado usam `Walking` mais lenta (não há nado) |
| ataque | `Step_in_High_Kick` | |
| especial | `Lunge_Spin_Kick` | investida giratória com o deslocamento original de raiz |
| esquiva | `Stand_Dodge_2` (0–1 s) | a animação recua no lugar: o deslocamento vem de um impulso curto |
| pulo | `Basic_Jump` (1,45–3,0 s) | trecho do impulso até a aterrissagem |
| dano | `Stand_Dodge_2` (0–0,6 s) | |
| nocaute | `dying_backwards` | |
| levantar / pegar / colher | trechos de `Block1` | o arquivo não tem essas animações |
| emote | `Walk_Forward_While_Shooting` | |

Mesmo esqueleto Mixamo da Mira: katanas na mão e pose de montaria funcionam; a altura na sela foi ajustada
(`seatDy`, quadril 0,65 m contra 0,87 m da Mira). O `Player` ficou à prova de animações ausentes: se uma personagem não
tiver a animação de uma ação, a ação termina sozinha em vez de travar.

## Organização

```
/assets/characters/protagonist   GLB original + versão mobile
/assets/npcs/mushroom            GLB original + versão mobile
/assets/mounts/warhorse          cavalo (mobile + original em source/)
/assets/weapons/katanas          4 katanas separadas (+ kit original em source/)
/assets/environments/...         4 regiões (com LICENSE/README de cada pacote) + LODs da floresta
/assets/textures, /assets/audio  reservados (texturas e sons atuais são gerados por código)
/scripts/core      motor: carregadores, animação, configurações, salvamento, áudio, eventos
/scripts/player    protagonista, mapeamento de animações, câmera
/scripts/npcs      cadastro, rotinas, animações, gerenciador
/scripts/world     terreno, água, céu, dia/noite, clima, vegetação, colisões, navegação, regiões
/scripts/combat    combate, inimigos, efeitos
/scripts/quests    itens, inventário, progressão, missões, diálogos
/scripts/ui        entrada (joystick/botões), HUD, menus, minimapa, diálogo, CSS
/tools/asset-pipeline  scripts que geram os assets otimizados
```

## Problemas conhecidos / próximos passos

- Testado em Chromium (Playwright, viewport 915×412 com toque e renderização por software): carrega sem erros,
  andar/correr/atacar/defender/esquivar/pular/nadar/coletar/conversar/missões/salvar verificados.
  **Ainda falta medir FPS real num aparelho Android** — os números acima são de draw calls/triângulos.
- O pacote JavaScript tem 6,2 MB (1,35 MB gzip) porque importa o Babylon inteiro; dá para reduzir com imports seletivos.
- Só as katanas têm modelo 3D na mão; as demais armas alteram dano/alcance sem modelo visível.
- O cavalo não tem animação de trote própria (usa `walk_loop` acelerado) e a protagonista não tem animação de montaria (pose ajustada nas pernas).
- O GLB da protagonista não tem animação de morte, nem os inimigos de ataque: o golpe deles é um efeito de esporos.
- Hanamori e a Selva estão montadas e exploráveis, mas com menos conteúdo (missões e população) que a vila; masmorra e gruta ainda não têm interior.
- Sombras dos prédios grandes entram inteiras no mapa de sombras (custo extra na qualidade média/alta).
- **Atenção à licença**: este repositório é público e contém os arquivos GLB dos pacotes. As licenças permitem
  distribuí-los dentro do jogo, mas proíbem redistribuí-los isoladamente; considere tornar o repositório privado.
