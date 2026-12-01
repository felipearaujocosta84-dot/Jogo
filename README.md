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

## Organização

```
/assets/characters/protagonist   GLB original + versão mobile
/assets/npcs/mushroom            GLB original + versão mobile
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
- Armas equipadas alteram dano/alcance (e a lança troca a caminhada para Spear_Walk), mas ainda não há modelo 3D de arma na mão.
- O GLB da protagonista não tem animação de morte, nem os inimigos de ataque: o golpe deles é um efeito de esporos.
- Hanamori e a Selva estão montadas e exploráveis, mas com menos conteúdo (missões e população) que a vila; masmorra e gruta ainda não têm interior.
- Sombras dos prédios grandes entram inteiras no mapa de sombras (custo extra na qualidade média/alta).
- **Atenção à licença**: este repositório é público e contém os arquivos GLB dos pacotes. As licenças permitem
  distribuí-los dentro do jogo, mas proíbem redistribuí-los isoladamente; considere tornar o repositório privado.
