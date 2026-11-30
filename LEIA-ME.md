# FOOTBALL CAREER 3D — versão 1.1 beta

Jogo de futebol 3D para Android com **Carreira de Jogador** e **Carreira de Treinador**, feito com Babylon.js, JavaScript, HTML5 e CSS3. Todos os clubes, jogadores, patrocinadores e competições são **fictícios** (os nomes podem ser trocados no banco de dados editável).

---

## 1. Como jogar no Android

**Opção A — mais fácil (sem instalar nada):** abra o link da versão publicada no Chrome do celular, deite o celular e toque em **Tela cheia** no menu. Na primeira abertura é preciso internet para baixar o motor 3D (cerca de 7 MB).

Se algo der errado, o jogo mostra o motivo na tela (com o detalhe técnico e um botão **Copiar detalhes**) e oferece **Continuar sem 3D**: menus e carreiras funcionam e as partidas são simuladas. Envie um print dessa mensagem para correção.

**Opção B — rodar a partir dos arquivos em um computador da mesma rede Wi-Fi:**
1. No computador, abra um terminal dentro da pasta `football-career-3d`.
2. Rode `python -m http.server 8080` (ou `npx serve .`).
3. No celular, abra `http://IP-DO-COMPUTADOR:8080` no Chrome.

> Abrir o `index.html` direto pelo gerenciador de arquivos do Android não funciona bem: o Chrome bloqueia arquivos locais. Use a opção A, B ou o APK.

**Opção C — gerar o APK (aplicativo instalável, funciona sem internet):**
1. Instale no computador: Node.js 20+, Android Studio (com o SDK do Android) e Java 17.
2. Na pasta do projeto rode, um de cada vez:
   - `npm install`
   - `npx cap add android` (só na primeira vez)
   - `npm run android` (copia o jogo para `www/`, baixa o Babylon.js para uso offline e abre o Android Studio)
3. No arquivo `android/app/src/main/AndroidManifest.xml`, dentro da tag `<activity ...>`, adicione `android:screenOrientation="sensorLandscape"` para travar na horizontal.
4. No Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**. O APK fica em `android/app/build/outputs/apk/debug/`.

---

## 2. Estrutura de pastas

```
football-career-3d/
├── index.html              página principal
├── manifest.json           dados para instalar como app (tela cheia, horizontal)
├── css/style.css           visual da interface, HUD e controles touch
├── js/
│   ├── core/               utilidades, salvamento (localStorage) e sons
│   ├── data/               BANCO DE DADOS EDITÁVEL: ligas, clubes, nomes, formações
│   ├── game/               mundo, temporada, carreira e controlador da partida
│   ├── match/engine.js     motor da partida: física, regras e inteligência artificial
│   ├── render/             estádio 3D, modelos humanos, animações e câmeras
│   ├── ui/                 telas, menus e controles touch
│   └── main.js             inicialização
├── assets/                 ícones e arquivos opcionais (modelos GLB, sons)
│   └── config.js           onde você informa os arquivos opcionais
├── libs/                   coloque aqui o babylon.js para funcionar offline
├── tests/                  testes automáticos (carreira e motor da partida)
├── tools/preparar-apk.js   prepara a pasta www/ para o APK
├── package.json            comandos do projeto
└── capacitor.config.json   configuração do APK
```

---

## 3. Controles

**Touch (celular deitado):** joystick à esquerda (aparece onde você tocar) e botões à direita.

| Botão | Com a bola | Sem a bola |
|---|---|---|
| PASSE | passe curto rasteiro para o companheiro na direção do joystick | Carreira de jogador: PEDIR a bola |
| CHUTE | toque = chute colocado; segure = chute forte (barra de força) | Carreira de jogador: CHUTE DE 1ª (pede a bola e finaliza de primeira) |
| LANÇAR | passe longo pelo alto, caindo onde o companheiro vai estar | — |
| ENFIADA | passe em profundidade: a bola vai no espaço à frente do atacante, que dispara para alcançá-la | — |
| CRUZAR | cruzamento para a área (na lateral: cobra o lateral) | — |
| DRIBLE | finta para o lado | — |
| DESARME | — | desarme em pé (perto) ou carrinho (de longe) |
| CORRER | segure para correr | segure para correr |
| TROCAR | — | troca para o jogador mais perto da bola |

**Assistência de passe** (Opções): *Total* escolhe o melhor companheiro perto da direção indicada; *Semi* só considera quem está bem na direção do joystick; *Manual* manda a bola exatamente para onde o joystick aponta. Nenhum passe é mirado em adversários; a bola sai com velocidade física (sem teletransporte) e o receptor corre para recebê-la.

Bolas paradas: quando é a sua cobrança aparece uma dica no topo. Pênalti e falta: mire com o joystick e segure CHUTE.
Teclado (computador): WASD/setas, Shift correr, J passe, K chute, L lançar, O enfiada, I cruzar, U drible, Espaço desarme, Q trocar, C câmera, P pausa.

---

## 4. O que está implementado de verdade nesta versão

**Partida 3D 11 contra 11**
- Física própria da bola: gravidade, resistência do ar, efeito (curva), quique, rolagem, colisão com traves, travessão e rede.
- Passe curto, lançamento, cruzamento, chute colocado e chute forte, cabeceio, condução, drible (finta), desarme em pé, carrinho, cutucada na bola.
- Regras: saída de bola, lateral, escanteio, tiro de meta, falta, pênalti, impedimento (no momento do passe), cartão amarelo e vermelho (expulsão tira o jogador de campo), lesão com substituição, acréscimos, intervalo com troca de lado, pênaltis em mata-mata.
- Inteligência artificial: formações, linhas por fase (ataque/defesa), marcação por zona e individual, pressão, cobertura, linhas de passe, infiltrações, decisão de passe por risco, chute, cruzamento, drible, afastar a bola, substituições por cansaço.
- Goleiros: posicionamento no ângulo, saída no 1x1, defesa com mergulho conforme tempo de reação e alcance, encaixe ou rebote, reposição com a mão ou chute.
- Cansaço (estamina), dificuldade Fácil/Normal/Difícil, troca automática de jogador.
- 3 câmeras: Transmissão, Jogador e Panorâmica (botão no canto superior direito), mais câmera de entrada em campo e de comemoração.
- HUD: placar, relógio, radar, mensagens de lance, nome e fôlego do jogador controlado, pausa, tática e substituições durante o jogo e no intervalo.

**Gráficos**
- Estádio procedural: gramado com listras e linhas oficiais (105 x 68 m), traves com redes que balançam no gol, quatro arquibancadas de dois anéis com torcida nas cores dos times (pula nos gols), placas de LED animadas, túnel de entrada, bancos, refletores, céu dinâmico com nuvens em movimento e passagem de tarde para noite durante a partida.
- Modelos humanos articulados (17 articulações) com rosto, cabelo (4 estilos), tom de pele, altura e uniformes; goleiros com luvas; árbitro e dois assistentes que acompanham a linha de impedimento.
- Animações procedurais sincronizadas com o motor: caminhada, corrida (passada pela velocidade), parada, inclinação nas curvas, passe, chute, lançamento, cabeçada com salto, carrinho, desarme, drible, mergulho do goleiro, encaixe, reposição, lateral, comemoração, queda e entrada em campo.
- Sombras simples (baratas) ou realistas, qualidade gráfica e 30/60 quadros configuráveis.

**Editor de personagem (carreira de jogador)**: tela com o jogador em 3D que gira 360° (arraste, botões de giro, giro automático e zoom no rosto). Toda mudança aparece na hora no modelo.
- Identidade: nome, sobrenome, apelido, idade, nacionalidade, posição, pé dominante (o chute usa a perna certa).
- Rosto: 6 tons de pele, 5 formatos de rosto, olhos (formato e 5 cores), sobrancelhas, nariz, boca, orelhas, 7 tipos de barba e bigode.
- Cabelo: 10 cortes (curtos, médios, longos, careca, black power, rabo de cavalo etc.) e 8 cores.
- Corpo: altura (1,60–2,00 m), peso, tipo físico, musculatura, pernas, tronco e ombros.
- Uniforme: manga curta ou longa, tamanho do calção, 3 tipos de meião, número da camisa e nome nas costas (sobrenome, apelido ou completo). Nas partidas oficiais as cores seguem o uniforme do clube; as cores personalizadas valem nos menus e no editor.
- Chuteiras: 3 modelos e duas cores. Acessórios: luvas, munhequeira, faixa de cabeça, mangas de compressão, fita no meião e braçadeira de capitão.
- O visual é salvo na carreira, aparece igual nas partidas (com nome e número nas costas) e pode ser mudado depois pela aba **Visual** do menu da carreira, sem perder evolução, contrato, estatísticas e histórico.

**Carreira de jogador**: criação pelo editor acima, escolha de liga e clube, titular/reserva conforme desempenho (entra no 2º tempo quando reserva), controle do próprio atleta, experiência e pontos de evolução por atributo (limitados pelo potencial), treino leve/normal/intenso, salário e contrato, renovação, propostas de outros clubes (meio e fim da temporada), convocações em datas FIFA, Copa Mundial de Seleções a cada 4 anos (jogável), lesões, suspensões, prêmios (artilheiro, melhor da liga, Craque do Ano), títulos, histórico de temporadas e aposentadoria.

**Carreira de treinador**: criação, escolha de clube, elenco com detalhes, escalação de titulares e reservas em campo tático, 6 formações, mentalidade, marcação e pressão, instruções individuais, substituições e mudanças táticas durante a partida (ou assumir o controle do time), mercado com filtros e propostas, venda de jogadores, dispensa, orçamento e folha salarial, janelas de transferência, objetivos da diretoria, confiança, reputação, demissão e propostas de emprego.

**Ligas e competições (fictícias, editáveis)**: Brasil Série A e B, Inglaterra 1ª e 2ª divisão, Espanha, Itália, Alemanha, França, Portugal, Holanda, Arábia Saudita e Estados Unidos (248 clubes, cerca de 5.700 jogadores), mais clubes convidados sul-americanos. Pontos corridos, mata-mata, calendário, classificação com zonas, artilharia, assistências, acesso e rebaixamento. Copas continentais (equivalentes à Champions, Europa League, Libertadores e Sul-Americana), Mundial de Clubes e Copa Mundial de Seleções. Os outros jogos são simulados estatisticamente.

**Salvamento**: automático no aparelho após cada rodada, contratação e mudança de configuração, com cópia de segurança. Backup manual por texto (Opções → Copiar backup / Restaurar backup).

## 5. Simplificações desta versão (honestamente)
- Os modelos humanos são feitos em código (sem arquivo GLB). Cada opção do editor tem peça 3D própria, mas o rosto é estilizado (olhos, nariz, boca e orelhas simples, sem textura de pele). Rostos realistas dependem de um modelo GLB com morph targets (veja assets/models/LEIA-ME.txt).
- Em qualidade Baixa, os outros jogadores em campo aparecem sem os detalhes do rosto (o seu jogador sempre aparece completo). O sistema para modelos GLB com esqueleto e animações está pronto, mas só é ativado quando você colocar o arquivo (veja a seção 6).
- Sons são sintetizados pelo próprio jogo (apito, chute, torcida, trave, rede). Dá para trocar por MP3.
- Copas continentais em mata-mata de jogo único (16 times). Não há fase de grupos nem jogos de ida e volta. A liga dos EUA é por pontos corridos, sem playoffs.
- Transferências do jogador do usuário para outra liga acontecem ao fim da temporada.
- Os gráficos não foram ajustados olhando a tela de um celular real: o motor 3D foi verificado por testes automáticos de código, mas o visual (iluminação, proporções, animações) precisa ser conferido por você no aparelho.

## 6. Arquivos externos opcionais
O editor também funciona com GLB: malhas e morph targets nomeados `hair_3`, `beard_2`, `face_1`, `muscle` etc. seguem as escolhas do editor (detalhes em `assets/models/LEIA-ME.txt`).

Edite `assets/config.js` depois de colocar os arquivos:
- **Modelo de jogador**: `assets/models/player.glb` — formato GLB, eixo Y para cima, 1,80 m de altura, de frente para +Z, origem nos pés, com esqueleto e animações nomeadas em inglês ou português (Idle/Parado, Walk/Caminhada, Run/Corrida, Sprint, Kick/Chute, Pass/Passe, Header/Cabeceio, Tackle/Desarme, Slide/Carrinho, Dive/Defesa, Throw/Lateral, Celebrate/Comemoração, Fall/Queda). Materiais chamados Shirt/Camisa, Shorts/Calcao, Socks/Meia e Skin/Pele recebem as cores do time e do jogador.
- **Sons** (MP3): `assets/audio/apito.mp3`, `chute.mp3`, `torcida.mp3` (em loop) e `gol.mp3`.
- **Offline sem APK**: baixe https://cdn.jsdelivr.net/npm/babylonjs@8.22.2/babylon.js, salve como `libs/babylon.js` e mude `localBabylon` para `true` em `assets/config.js`.

## 7. Como editar o banco de dados
- Ligas e clubes: `js/data/leagues.js` (nome, sigla de 3 letras, duas cores; a ordem define a força inicial). Se você tiver licença para usar nomes oficiais, troque aqui.
- Nomes e nacionalidades: `js/data/names.js`. Formações: `js/data/formations.js`.
- Depois de editar, comece uma nova carreira para ver as mudanças.

## 8. Como testar
- Testes automáticos (precisa Node.js): `npm run testar` — simula 3 temporadas de carreira de jogador e 2 de treinador, 7 partidas completas e 20 tentativas de cada tipo de passe (curto, longo e em profundidade), com recepção e interceptação, do motor verificando física, regras e travamentos.
- Teste manual sugerido: Partida rápida → Pular entrada → mover, passar, chutar, trocar câmera, pausar, fazer substituição → intervalo → fim de jogo. Depois: Nova carreira de jogador → Avançar → Jogar partida 3D → Continuar → fechar o navegador → Continuar carreira.

## 9. Próximas etapas sugeridas
1. Ajustes visuais no aparelho (proporções, cores, iluminação) a partir dos seus prints.
2. Modelos GLB com animações capturadas (Mixamo ou similar) usando o sistema já pronto.
3. Fase de grupos e ida e volta nas copas continentais; playoffs da liga dos EUA.
4. Replay do gol e câmera lenta.
5. Narração e sons gravados.
6. Treinos interativos (minijogos) na carreira de jogador.
7. Mais formações, bolas paradas ensaiadas e perfis táticos por clube.
8. Editor de clubes e escudos dentro do jogo.
