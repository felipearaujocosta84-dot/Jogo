# Conjuntos de movimentos por personagem

Gerado por `node tools/moves_report.cjs`. **Desenhados/ideal** = quadros desenhados que a animação usa / quadros de uma animação completa
(preparo, impacto, retorno; ciclo de andar etc.). **Vagas** = nomes a cadastrar em `tools/sprites_config.json` para completar a animação:
depois de `python3 tools/build_sprites.py` o jogo passa a usá-los sozinho. Nada foi inventado para preencher as vagas: até chegarem
quadros novos, a animação continua com os quadros desenhados que existem.

As poses da folha de movimentos (`tools/source/moves_sheet.png`) estão separadas em `assets/characters/<id>/moves/` como **referência**
(traço e resolução diferentes dos lutadores do jogo, ~90 px de altura); os **efeitos** dessa folha estão no jogo.

## KAIRO — O Punho das Sombras

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 2/4, walk 4/6, run 2/6, crouch 1/1, jump 2/3, intro 1/2, victory 2/2, defeat 1/1 | idle@2 idle@3 walk@4 walk@5 run@2 run@3 run@4 run@5 jump@2 intro@1 | — | guarda1, guarda2, guarda3, guarda4 |
| Socos | LP 2/3, HP 3/3, cLP 1/3, cHP 2/3, grab 2/2 | LP@2 cLP@1 cLP@2 cHP@2 | — | soco_preparo, jab, direto |
| Chutes | LK 2/3, HK 2/3, cLK 1/3, cHK 1/3 | LK@2 HK@2 cLK@1 cLK@2 cHK@1 cHK@2 | — | chute_alto, chute_frontal, chute_lateral |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 2/2, jHK 2/2 | jLP@1 jHP@1 | — | — |
| Defesa | block 1/1, blockstun 0/1 | blockstun@0 | — | guarda_fechada |
| Esquivas | dodge 0/2, backdash 0/2 | dodge@0 dodge@1 backdash@0 backdash@1 | — | avanco_sombrio |
| Especiais | sp_neutral 2/3, sp_forward 2/3, sp_down 1/3 | sp_neutral@2 sp_forward@2 sp_down@1 sp_down@2 | shadowClone | forma_sombria1, forma_sombria2, forma_sombria3 |
| Projéteis | — | — | shadowSlash, shadowCrescent | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 0/2, knockdown 0/1, getup 0/3 | hit@1 airHit@0 airHit@1 knockdown@0 getup@0 getup@1 getup@2 | shadowRing, shadowDebris | — |
| Finalizações | — | — | shadowVortex, shadowBurst | — |

Quadros: **44 de 82** (54%).

## NAYARA — A Guerreira Glacial

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 1/4, walk 2/6, run 3/6, crouch 1/1, jump 1/3, intro 1/2, victory 1/2, defeat 1/1 | idle@1 idle@2 idle@3 walk@2 walk@3 walk@4 walk@5 run@3 run@4 run@5 jump@1 jump@2 intro@1 victory@1 | — | guarda1, guarda2, guarda3 |
| Socos | LP 2/3, HP 2/3, cLP 1/3, cHP 2/3, grab 2/2 | LP@2 HP@2 cLP@1 cLP@2 cHP@2 | — | soco_gelo, direto1, direto2, soco_baixo |
| Chutes | LK 2/3, HK 2/3, cLK 2/3, cHK 2/3 | LK@2 HK@2 cLK@2 cHK@2 | — | chute_gelo, avanco_chute |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 2/2, jHK 2/2 | jLP@1 jHP@1 | — | salto |
| Defesa | block 1/1, blockstun 1/1 | — | — | — |
| Esquivas | dodge 0/2, backdash 0/2 | dodge@0 dodge@1 backdash@0 backdash@1 | — | passo_lateral |
| Especiais | sp_neutral 2/3, sp_forward 1/3, sp_down 2/3 | sp_neutral@2 sp_forward@1 sp_forward@2 sp_down@2 | iceCrystals | lanca_gelo, corte_gelo |
| Projéteis | — | — | iceComet, iceCrescent | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 0/2, knockdown 1/1, getup 2/3 | hit@1 airHit@0 airHit@1 getup@2 | snowflake, iceSpikes | — |
| Finalizações | — | — | iceBlock, iceDragon | — |

Quadros: **45 de 82** (55%).

## RAGNAR — O Punho de Fogo

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 3/4, walk 5/6, run 2/6, crouch 1/1, jump 1/3, intro 0/2, victory 1/2, defeat 1/1 | idle@3 walk@5 run@2 run@3 run@4 run@5 jump@1 jump@2 intro@0 intro@1 victory@1 | — | guarda1, guarda2, postura |
| Socos | LP 2/3, HP 2/3, cLP 2/3, cHP 2/3, grab 2/2 | LP@2 HP@2 cLP@2 cHP@2 | — | soco_fogo, cruzado, direto1, direto2, gancho, soco_explosao |
| Chutes | LK 2/3, HK 2/3, cLK 2/3, cHK 2/3 | LK@2 HK@2 cLK@2 cHK@2 | — | chute_alto, chute_frontal |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 1/2, jHK 1/2 | jLP@1 jHP@1 jLK@1 jHK@1 | — | voadora, chute_saltando, giro_aereo |
| Defesa | block 1/1, blockstun 0/1 | blockstun@0 | — | — |
| Esquivas | dodge 0/2, backdash 0/2 | dodge@0 dodge@1 backdash@0 backdash@1 | — | rolamento |
| Especiais | sp_neutral 2/3, sp_forward 2/3, sp_down 1/3 | sp_neutral@2 sp_forward@2 sp_down@1 sp_down@2 | fireWall | roda_fogo, aura_fogo |
| Projéteis | — | — | fireArc, fireArc2 | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 0/2, knockdown 1/1, getup 2/3 | hit@1 airHit@0 airHit@1 getup@2 | fireBlast | aterrissagem |
| Finalizações | — | — | fireEruption | — |

Quadros: **46 de 82** (56%).

## VEX — A Tempestade

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 2/4, walk 2/6, run 2/6, crouch 1/1, jump 2/3, intro 1/2, victory 1/2, defeat 1/1 | idle@2 idle@3 walk@2 walk@3 walk@4 walk@5 run@2 run@3 run@4 run@5 jump@2 intro@1 victory@1 | — | guarda1, guarda2, guarda3, postura |
| Socos | LP 2/3, HP 3/3, cLP 2/3, cHP 2/3, grab 2/2 | LP@2 cLP@2 cHP@2 | — | direto1, direto2, soco_raio, soco_alto |
| Chutes | LK 2/3, HK 2/3, cLK 2/3, cHK 2/3 | LK@2 HK@2 cLK@2 cHK@2 | — | chute_baixo, avanco_chute, chute_longo |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 2/2, jHK 2/2 | jLP@1 jHP@1 | — | salto, chute_aereo |
| Defesa | block 1/1, blockstun 0/1 | blockstun@0 | — | recuo, guarda_baixa |
| Esquivas | dodge 0/2, backdash 0/2 | dodge@0 dodge@1 backdash@0 backdash@1 | — | investida |
| Especiais | sp_neutral 2/3, sp_forward 2/3, sp_down 1/3 | sp_neutral@2 sp_forward@2 sp_down@1 sp_down@2 | boltRing | aura_raio, tempestade |
| Projéteis | — | — | boltSwirl | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 0/2, knockdown 1/1, getup 2/3 | hit@1 airHit@0 airHit@1 getup@2 | boltBurst | — |
| Finalizações | — | — | boltRush | — |

Quadros: **47 de 82** (57%).

## AKUMA — O Samurai Perdido

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 2/4, walk 2/6, run 1/6, crouch 1/1, jump 1/3, intro 1/2, victory 1/2, defeat 1/1 | idle@2 idle@3 walk@2 walk@3 walk@4 walk@5 run@1 run@2 run@3 run@4 run@5 jump@1 jump@2 intro@1 victory@1 | — | guarda1, postura1, postura2 |
| Socos | LP 2/3, HP 2/3, cLP 1/3, cHP 2/3, grab 2/2 | LP@2 HP@2 cLP@1 cLP@2 cHP@2 | — | corte_baixo, corte1, corte2, corte_largo |
| Chutes | LK 2/3, HK 2/3, cLK 2/3, cHK 2/3 | LK@2 HK@2 cLK@2 cHK@2 | — | golpe_giro, golpe_alto |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 2/2, jHK 2/2 | jLP@1 jHP@1 | — | salto_corte |
| Defesa | block 1/1, blockstun 0/1 | blockstun@0 | — | — |
| Esquivas | dodge 0/2, backdash 0/2 | dodge@0 dodge@1 backdash@0 backdash@1 | — | investida |
| Especiais | sp_neutral 2/3, sp_forward 3/3, sp_down 1/3 | sp_neutral@2 sp_down@1 sp_down@2 | jadeStream | ataque_espada, chama_jade, aura_jade |
| Projéteis | — | — | jadeCrescent, jadeWave | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 0/2, knockdown 0/1, getup 1/3 | hit@1 airHit@0 airHit@1 knockdown@0 getup@1 getup@2 | steelSlash, jadeSpike | — |
| Finalizações | — | — | jadeDragon | fera_sombria |

Quadros: **42 de 82** (51%).

## GOLEM — O Destruidor

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 3/4, walk 2/6, run 2/6, crouch 1/1, jump 1/3, intro 1/2, victory 1/2, defeat 1/1 | idle@3 walk@2 walk@3 walk@4 walk@5 run@2 run@3 run@4 run@5 jump@1 jump@2 intro@1 victory@1 | — | guarda1, guarda2, postura_forca |
| Socos | LP 2/3, HP 2/3, cLP 1/3, cHP 2/3, grab 2/2 | LP@2 HP@2 cLP@1 cLP@2 cHP@2 | — | soco_investida, soco_chao |
| Chutes | LK 2/3, HK 2/3, cLK 2/3, cHK 2/3 | LK@2 HK@2 cLK@2 cHK@2 | — | pisao |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 1/2, jHK 1/2 | jLP@1 jHP@1 jLK@1 jHK@1 | — | salto |
| Defesa | block 1/1, blockstun 0/1 | blockstun@0 | — | bola_rocha, agachado |
| Esquivas | dodge 0/2, backdash 0/2 | dodge@0 dodge@1 backdash@0 backdash@1 | — | avanco, avanco2 |
| Especiais | sp_neutral 2/3, sp_forward 2/3, sp_down 2/3 | sp_neutral@2 sp_forward@2 sp_down@2 | rockPillar, rockSpikes | — |
| Projéteis | — | — | boulder, rockShard | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 0/2, knockdown 0/1, getup 1/3 | hit@1 airHit@0 airHit@1 knockdown@0 getup@1 getup@2 | magmaRock, magmaBurst | caido |
| Finalizações | — | — | magmaPile, rockField | — |

Quadros: **42 de 82** (51%).

## ROSA — O Comandante

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 2/4, walk 4/6, run 2/6, crouch 1/1, jump 2/3, intro 1/2, victory 2/2, defeat 1/1 | idle@2 idle@3 walk@4 walk@5 run@2 run@3 run@4 run@5 jump@2 intro@1 | — | — |
| Socos | LP 2/3, HP 2/3, cLP 2/3, cHP 2/3, grab 2/2 | LP@2 HP@2 cLP@2 cHP@2 | — | — |
| Chutes | LK 2/3, HK 2/3, cLK 2/3, cHK 3/3 | LK@2 HK@2 cLK@2 | — | — |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 2/2, jHK 2/2 | jLP@1 jHP@1 | — | — |
| Defesa | block 1/1, blockstun 1/1 | — | — | — |
| Esquivas | dodge 1/2, backdash 0/2 | dodge@1 backdash@0 backdash@1 | — | — |
| Especiais | sp_neutral 2/3, sp_forward 4/3, sp_down 2/3 | sp_neutral@2 sp_down@2 | — | — |
| Projéteis | — | — | — | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 1/2, knockdown 0/1, getup 2/3 | hit@1 airHit@1 knockdown@0 getup@2 | — | — |
| Finalizações | — | — | — | — |

Quadros: **54 de 82** (66%).

## CAUÃ — O Mestre da Ginga

| Categoria | Animações (desenhados/ideal) | Vagas para quadros novos | Efeitos no jogo | Referências |
|---|---|---|---|---|
| Combate (postura, andar, correr, pular) | idle 2/4, walk 4/6, run 2/6, crouch 1/1, jump 2/3, intro 1/2, victory 2/2, defeat 1/1 | idle@2 idle@3 walk@4 walk@5 run@2 run@3 run@4 run@5 jump@2 intro@1 | — | — |
| Socos | LP 2/3, HP 3/3, cLP 2/3, cHP 2/3, grab 2/2 | LP@2 cLP@2 cHP@2 | — | — |
| Chutes | LK 4/3, HK 5/3, cLK 2/3, cHK 3/3 | cLK@2 | — | — |
| Ataques aéreos | jLP 1/2, jHP 1/2, jLK 1/2, jHK 2/2 | jLP@1 jHP@1 jLK@1 | — | — |
| Defesa | block 1/1, blockstun 1/1 | — | — | — |
| Esquivas | dodge 1/2, backdash 0/2 | dodge@1 backdash@0 backdash@1 | — | — |
| Especiais | sp_neutral 4/3, sp_forward 5/3, sp_down 4/3 | — | — | — |
| Projéteis | — | — | — | — |
| Impactos (levar golpe, cair, levantar) | hit 1/2, airHit 1/2, knockdown 0/1, getup 2/3 | hit@1 airHit@1 knockdown@0 getup@2 | — | — |
| Finalizações | — | — | — | — |

Quadros: **58 de 82** (71%).

