# FOOTBALL CAREER 3D — versão 9.1 beta (futebol feminino)

Jogo de **futebol feminino** 3D para Android com **Carreira de Jogadora** e **Carreira de Técnica**, feito com Babylon.js, JavaScript, HTML5 e CSS3.

**Novo na 9.1 — personagem jogável extra na Carreira de Jogadora (seção 3g):** na criação da carreira, a aba **Atleta** deixa escolher entre a Jogadora personalizável (como antes) e a **Purple Glory**, personagem 3D própria com aparência, uniforme e animações do arquivo enviado. Exclusiva da sua carreira: não aparece nos clubes nem nos outros modos.

**Novo na 9.0 — novo modelo de todas as jogadoras (seção 3f):** titulares, reservas, goleiras, adversárias e arbitragem usam o modelo enviado em FBX (Meshy AI + esqueleto e animações Mixamo), convertido para GLB sem Blender por `tools/fbx2glb.py`. Caminhada, corrida, arrancada e giro usam as animações reais do arquivo; as ações de futebol que o arquivo não traz continuam com as animações do jogo.

**Novo na 7.0 — transformação completa em futebol feminino (seção 3d):** todas as atletas do jogo são mulheres (titulares, reservas, goleiras, adversárias e a arbitragem), com um modelo 3D feminino recebendo todas as animações do jogo (desde a 9.0, o modelo do FBX Meshy/Mixamo — seção 3f). Cada jogadora tem tom de pele, cabelo (coque, rabo de cavalo, curto ou tranças), cor dos olhos, formato do rosto, altura (1,55–1,86 m) e porte próprios. Banco de dados trocado por clubes e competições **femininos reais** de 2026/27: Brasileirão Feminino A1, WSL, Liga F, Frauen-Bundesliga, Première Ligue, Serie A Women, NWSL, Liga MX Femenil, Women's Champions League, Women's Europa Cup, Libertadores Femenina, Concacaf W Champions Cup, FIFA Women's Champions Cup, Mundial de Clubes Feminino, Copa do Mundo Feminina (Brasil 2027), EURO feminina e demais torneios de seleções. Nomes femininos, textos no feminino e prêmios femininos (Bola de Ouro Feminina, The Best, Golden Girl, Kopa e Yashin femininos).

**Novo na 6.0:** estádios com arquitetura própria (12 estádios reais modelados por parâmetros + um estádio gerado para cada outro clube), torcida 3D com bandeiras, bandeirão, mosaico, palmas, comemoração e cânticos, clima dinâmico com 6 tipos (até tempestade com raios) que muda durante o jogo, umidade do gramado de 0 a 100% que altera a física, 21 premiações mundiais com votação simulada, cerimônia 3D, galeria de troféus, recordes e notícias (seção 3c).

**Novo na 5.0:** tela cinematográfica de seleção de clubes antes de cada partida (seção 3b): estádio 3D ao fundo com telão, dois jogadores 3D do elenco (mandante à esquerda, visitante à direita) com poses de apresentação e respiração, troca independente de clube por país, liga, busca e lista, uniformes principal/reserva/terceiro com cores e número personalizáveis, estádio, horário (dia/tarde/noite) e clima (sol, nublado, chuva fraca/média/forte), ajustes da partida, e a tela seguinte com escalações, banco, capitão e estratégia. Também: modo **Torneio** (mata-mata com 8 clubes) e **narração em texto** durante a partida.

**Novo na 4.0:** passada realista pela velocidade (sem deslizar), condução com toques na bola e controles no estilo do futebol mobile com troca automática ataque/defesa (seção 3).

**Novo na 3.0:** banco mundial com **clubes reais** (606 clubes, 32 ligas de 23 países, com divisões, cidades e estádios) vindos do OpenFootball (dados abertos de domínio público), **catálogo de competições reais** (Champions League, Libertadores, Copa do Mundo, copas nacionais etc.) com formatos configuráveis, **corpo dos jogadores com esqueleto e pele (skinning)**, **novas animações** com transições suaves e IK do pé na bola, e **suporte a modelos GLB realistas** (padrão Mixamo) que recebem todas as animações do jogo.
Os **jogadores** dos elencos continuam sendo gerados pelo jogo (o banco aberto não traz elencos e o uso de nomes reais de atletas depende de licença). **Escudos oficiais não são usados**: cada clube tem um distintivo genérico e você pode criar ou enviar o seu. O mundo fictício clássico continua disponível.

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

## 2b. Banco mundial e atualização por temporada
- `js/data/world-real.js` é **gerado** pelo importador `tools/importar-openfootball.py` a partir de github.com/openfootball (domínio público, CC0). Não edite à mão.
- Para atualizar (nova temporada, acessos e rebaixamentos, estádios): em um computador com git e Python 3, rode `python3 tools/importar-openfootball.py` na pasta do projeto. Ele baixa os dados, descarta clubes duplicados entre divisões, aplica rebaixamentos quando a divisão de baixo ainda está com dados da temporada anterior e grava o arquivo novo. Depois rode `npm run testar`.
- `tools/dados-extras.json` (editável) guarda: nomes em português das ligas e países, federações, força de cada liga, regras de acesso/rebaixamento, seleções (122), **cores dos clubes** e apelidos. Para incluir uma liga nova basta acrescentá-la ali (código do OpenFootball, ex.: `ch.1`) e rodar o importador.
- Cada clube tem: identificador único, nome oficial, nome curto, sigla, país, cidade, estádio, ano de fundação (quando o banco informa), cores, divisão e liga. Uniformes titular, reserva e alternativo são gerados só com as cores (nenhum desenho oficial é copiado).
- Para não pesar no celular, **os elencos são carregados sob demanda**: no início só os clubes do país da sua carreira têm jogadores; os outros são simulados pela força do clube e ganham elenco quando você joga contra eles, abre a página do clube ou recebe proposta. O salvamento fica em torno de 0,8 a 1 MB.

## 3. Controles (4.0 — estilo futebol mobile)

**Joystick** fixo no canto inferior esquerdo (360°). Se você tocar longe dele, ele vai para onde o dedo está. Resposta suavizada e **zona morta configurável**.

**Botões no canto inferior direito**: mudam sozinhos conforme a posse da bola (etiqueta ATAQUE/DEFESA). As posições são as mesmas nos dois modos.

| Posição | ATAQUE (seu time com a bola) | DEFESA (adversário com a bola) |
|---|---|---|
| Grande à direita | **CHUTE** — toque = colocado; segure = mais força (anel amarelo) | **DESARME** em pé |
| Grande embaixo | **PASSE** — toque = força automática; segure = mais forte e mais longe | **PRESSIONAR** — enquanto segura, seu jogador corre no portador |
| Acima do passe | **ENFIADA** (no espaço à frente do companheiro) | **COBERTURA** — enquanto segura, um companheiro também pressiona |
| À esquerda | **CRUZAR** (perto da linha de fundo) / **LANÇAR** (no resto do campo) | **CARRINHO** |
| Acima do chute | **DRIBLE** — toque = corte/finta/pedalada conforme o marcador; segure = arrancada | **TROCAR** jogador (inteligente; toques seguidos passam para o próximo) |
| Superior esquerda | **CORRER** (enquanto segura) | **CORRER** |

Na carreira de jogador, quando seu time tem a bola mas não é você: PEDIR, CHUTE DE 1ª e PEDIR NA FRENTE (pede a enfiada).
Vários dedos funcionam ao mesmo tempo (joystick + correr + passe, por exemplo), e tocar nos botões nunca mexe o joystick.
Em **Configurações**: tamanho dos botões, transparência dos controles, zona morta do joystick e zoom da câmera.
Teclado: WASD/setas mover · Shift correr · K chute/desarme · J passe/pressionar · O enfiada/cobertura · L cruzar/carrinho · U drible/trocar · C câmera · P pausa.

**Movimento e animação (4.0)**: a passada é calculada pela velocidade e pela direção reais do jogador. Caminhada, corrida e sprint se misturam continuamente (comprimento do passo, tempo de contato com o chão, flexão do joelho, inclinação e balanço dos braços). Funciona também correndo de lado e de costas. Cada pé fica parado no chão durante o apoio (IK das pernas) e a pelve sobe e desce para o pé tocar o chão. Medido no navegador: o pé desliza de 2% a 3% do deslocamento ao caminhar, correr, dar sprint e recuar (na versão 3.0 eram de 65% a 250%); de lado, cerca de 14%. A pelve gira com a passada, o tronco inclina na aceleração e nas curvas e os braços acompanham a perna oposta. **Com a bola**: a bola vai à frente a cada toque, alternando os pés, com toques mais longos quanto mais rápido; há domínio parado, em corrida e no peito, e parada com a sola. Passe e chute saem em movimento: a perna de apoio continua a passada.

**Câmera (4.0)**: segue a bola por uma mola amortecida, sem trancos, antecipando para onde ela vai e enquadrando também o jogador que você controla. Abre um pouco em bolas longas e perto da área e tem zoom configurável (perto, normal, longe). As 3 câmeras continuam.

## 3b. Seleção de clubes (5.0)
- **Onde aparece:** Partida rápida (amistoso), Torneio e antes de "Jogar partida em 3D" na carreira (jogador e treinador).
- **Tela 1 — confronto:** estádio 3D ao fundo (telão com o nome do estádio, torcida com as cores dos clubes), os dois jogadores em destaque (o melhor jogador de linha do time; na carreira de jogador, você). Cada lado mostra escudo, nome, liga, país, nível, jogador de destaque e os botões **Trocar clube** e **Uniforme**.
  - *Trocar clube*: filtra por país e liga, busca por nome/cidade, lista com escudo, nome, uniforme, jogador de destaque e nível. Todos os 606 clubes do banco mundial. Trocar um lado nunca muda o outro (só o uniforme **automático** do visitante se ajusta para não confundir as cores; depois que você escolhe o uniforme, ele fica fixo).
  - *Uniforme*: principal, reserva ou terceiro, cores de camisa, calção, meias e número, e "Ver costas" para conferir o número. Atualiza o jogador 3D na hora. As cores personalizadas valem para a partida.
  - *Barra inferior*: Estádio (6 opções no amistoso), Horário, Clima, Dificuldade, Duração e (no amistoso) quem você controla. *Ajustes*: duração, dificuldade, velocidade do jogo, assistência, câmera, gráficos, som e narração.
- **Tela 2 — PRÓXIMO:** escalações dos dois times, formação, titulares, reservas, capitão (botão C, a braçadeira aparece no jogador) e estratégia (mentalidade, pressão, marcação), com os uniformes confirmados. Toque num jogador e depois em outro para trocar. **INICIAR PARTIDA** começa o jogo com tudo o que foi escolhido.
- **Carreira:** os clubes ficam travados (o confronto vem do calendário) e o estádio é o do jogo. Treinador edita escalação e tática (fica salvo no clube); jogador só vê a escalação definida pelo técnico. Horário, clima e uniformes podem ser escolhidos.
- **Torneio:** escolha o seu clube; entram mais 7 da primeira divisão com nível parecido. Quartas, semifinal e final em campo neutro, empate vai para os pênaltis. Os outros jogos são simulados; você pode jogar em 3D ou simular a sua partida.

## 3c. Estádios, clima e premiações (6.0)
**Estádios** (`js/data/stadiums.js` + construtor em `js/render/stadium.js`)
- Cada estádio é descrito por parâmetros: forma do anel (retangular, cantos abertos/fechados, oval), distância do gramado, perfil de cada arquibancada (número de anéis, profundidade, inclinação, camarotes, balanço do anel de cima), cobertura (anel contínuo, balanço, membrana, transparência, ondulação), fachada (almofadas iluminadas, lâminas de aço, vidro, tijolo, painéis, nervuras de concreto), telões (anel 360°, atrás dos gols, nos cantos), refletores (na cobertura ou em torres), pista de atletismo, corte do gramado e elementos próprios (torres, arcos, treliças, cabos).
- **Modelados (aproximações a partir de características públicas, sem logotipos nem modelos licenciados):** Santiago Bernabéu, Anfield, Allianz Arena, Parc des Princes, Emirates Stadium, MHPArena, Stade Louis II, Estadio Carlos Tartiere, Estádio Municipal do Legia Varsóvia, Portman Road, MKM Stadium e CBS Arena. Ficam ligados aos clubes (Real Madrid, Liverpool, Bayern, PSG, Arsenal, Stuttgart, Monaco, Real Oviedo, Ipswich, Hull, Coventry). O Legia não está no banco (não há liga polonesa), então o estádio aparece só como opção no amistoso.
- **Genéricos:** todos os outros clubes recebem um estádio gerado só para eles (tamanho pela força/divisão do clube, forma, anéis, cobertura, fachada e cores diferentes); não é o mesmo estádio com outra textura.
- Para adicionar estádios: copie um bloco em `js/data/stadiums.js` e coloque o id do clube em `clubs`.
- Otimização: um estádio por vez, montado sob demanda (50–140 ms), peças estáticas unidas por material, menos amostras e sem detalhes finos em qualidade Baixa; a parte alta da arquibancada principal some quando a câmera está dentro dela.

**Torcida** (`js/render/crowd.js`): torcedores 3D nas primeiras fileiras (500 / 1.400 / 2.800 conforme a qualidade, desenhados em 3 chamadas com instâncias), o resto da arquibancada continua em textura. Comemoração pulando no gol, braços para cima na chance perdida, palmas rítmicas com cântico sintetizado, bandeiras balançando, bandeirão em jogos importantes e mosaico no início de jogos decisivos. O público e a frequência dos cânticos variam com a importância do jogo (amistoso, liga, mata-mata, final).

**Clima** (`js/game/weather.js`): céu limpo, nublado, chuva fraca, moderada, forte e tempestade (raios e trovões). Com "Mudança de clima: durante o jogo", a chuva começa, aumenta, diminui e para. A umidade do gramado vai de 0 a 100%: sobe conforme a intensidade e a duração da chuva e seca devagar. Visual: partículas de chuva (inclinadas na tempestade), gramado mais escuro e brilhante, poças com brilho, respingos nos pés e no quique da bola, uniformes e pele mais escuros e brilhantes, céu, nuvens, neblina e luz adaptados.

**Física do gramado molhado** (`js/match/engine.js`): a bola desliza mais e freia nas poças, quica mais baixo e escorrega para a frente; mudança brusca de direção perde aderência; escorregões só em viradas bruscas em velocidade, com chance que depende da umidade, velocidade, ângulo, cansaço e habilidade (cerca de 2–3 por jogo com o gramado encharcado, nenhum no seco); carrinhos vão mais longe; o domínio fica mais difícil; goleiros encaixam menos e soltam mais bolas. Sem chuva a física é a mesma de antes (testado).

**Premiações** (`js/game/awards.js`): o jogo agora registra minutos, gols decisivos, defesas, jogos sem sofrer gols, desarmes, interceptações, números em Champions, Libertadores e Copa do Mundo e candidatos a gol do ano. No fim da temporada saem 21 prêmios: Bola de Ouro, The Best, Golden Boy, Troféu Kopa, Troféu Yashin, Chuteira de Ouro, Melhor jogador da temporada, melhor atacante, meio-campista, defensor e goleiro, melhor jovem, melhor assistente, melhor jogador de cada liga, melhor da Champions, da Libertadores e da Copa do Mundo, gol do ano, treinador do ano, clube do ano e escolha da torcida. Cada um tem critério próprio e, quando faz sentido, votação simulada (jornalistas de 100 países, técnicos, capitães, ex-vencedores, torcedores), cada eleitor com gosto e preferência de nacionalidade diferentes. O overall pesa pouco.
- **Cerimônia 3D:** palco com telão, refletores, plateia, apresentador, indicados (o seu jogador sobe ao palco quando indicado), suspense, anúncio, caminhada do vencedor, entrega do troféu, fotos com flashes, confete e notícia. Se você vence, ergue o troféu acima da cabeça (os outros vencedores seguram no peito).
- **Galeria:** aba Carreira → "Galeria de troféus 3D" (pedestais com os troféus, recordes pessoais, histórico de indicações), "Premiações mundiais" (todos os prêmios por ano com indicados, pontos e critério) e "Galeria do clube". Funciona para jogador, treinador e clube.
- **Notícias:** as manchetes usam os números reais da temporada simulada.

## 3d. Futebol feminino (7.0)

**Personagens.** Desde a 9.0 todas as pessoas em campo usam o modelo `assets/models/jogadora/jogadora.glb` — ver a seção 3f. O modelo anterior (v7/v8) foi removido do projeto.

**Banco de dados** (`js/data/world-women.js`, gerado por `tools/gerar-mundo-feminino.js`; o banco masculino `world-real.js` ficou só como cópia de segurança e não é carregado):

| Liga | Clubes | Temporada |
|---|---|---|
| Brasileirão Feminino A1 | 20 (com Vasco, Atlético-PI, Minas Brasília e Itabirito, promovidos da A2 2026) | 2027 |
| Barclays Women's Super League | 14 | 2026-27 |
| Liga F Moeve | 16 | 2026-27 |
| Google Pixel Frauen-Bundesliga | 14 | 2026-27 |
| Arkema Première Ligue | 12 (com RC Lens no lugar do Dijon) | 2026-27 |
| Serie A Women Athora | 12 | 2026-27 |
| NWSL | 16 (com Boston Legacy e Denver Summit) | 2026 |
| Liga MX Femenil | 18 | 2026-27 |

Mais 27 clubes "convidados" (Häcken, Benfica, OH Leuven, HB Køge, Austria Wien, Servette, Colo-Colo, Boca Juniors, Dragonas IDV, Olimpia etc.) que disputam as copas continentais sem campeonato próprio. Na primeira temporada, a Women's Champions League usa os **18 clubes reais da fase de liga 2026/27** e a Libertadores Femenina os **16 clubes reais de 2026**. Força das seleções pelo ranking FIFA feminino (posições depois da 30ª são estimativas).

**Competições** (`js/game/competitions.js`, lista `CATALOG`): UWCL (fase de liga com 18, playoffs e mata-mata), Women's Europa Cup, Libertadores Femenina (sede única), Concacaf W Champions Cup, FIFA Women's Champions Cup (anos sem Mundial de Clubes), Mundial de Clubes Feminino (16 clubes, 2028), Copa do Mundo Feminina (32 seleções em 2027 no Brasil; 48 a partir de 2031) com eliminatórias, EURO feminina 2029 (Alemanha), Women's Nations League, Copa América Femenina, WAFCON, Copa da Ásia Feminina, W Gold Cup, copas nacionais (Copa do Brasil Feminina, Women's FA Cup, Copa de la Reina, DFB-Pokal Frauen, Coupe de France, Coppa Italia) e supercopas. Para **adicionar uma competição**, acrescente um item ao `CATALOG` (id, nome, confederação, `entrants` e `stages`); para mudar o formato por edição use `stagesFor(ano)`.

**Carreiras:** Carreira de Jogadora (contratos, transferências, evolução, convocações, prêmios e histórico) e Carreira de Técnica (contratações, tática, escalação, finanças e competições) — os mesmos sistemas da versão anterior, agora com os textos no feminino.

**Ainda não incluído:** segundas divisões femininas (as ligas não têm acesso/rebaixamento), ligas da Suécia/Portugal/Japão/Austrália e da América do Sul fora do Brasil como campeonatos jogáveis, Champions femininas da AFC/CAF/OFC, elencos com nomes reais de atletas (as jogadoras são geradas).

## 3e. Qualidade e jogabilidade (8.0)

**Controles** (`js/ui/controls.js`): 7 botões que trocam sozinhos — ataque: CHUTE, PASSE, ENFIADA, LANÇAMENTO, CRUZAMENTO, DRIBLE, CORRER; defesa: DESARME, PRESSÃO, COBERTURA, CARRINHO, TROCAR, CORRER (o 7º botão some na defesa, não fica botão de enfeite). Joystick 360° com resposta imediata: ao soltar o dedo o comando zera no mesmo quadro e a jogadora freia forte (parada em ~0,5 s a partir do sprint, antes 0,75 s; virada de 180° em 0,7 s, antes 0,95 s). Sensibilidade ajustável (Baixa/Média/Alta) além da zona morta. Vários dedos ao mesmo tempo, sem comando duplicado. Proteções contra joystick preso (toque cancelado pelo Android, troca de app, todos os dedos fora da tela). Apertar PASSE/CHUTE/etc. antes de a bola chegar guarda o comando por 0,7 s e joga de primeira. Editor em Configurações → "Personalizar": arrastar joystick e botões, mudar o tamanho de cada um, aviso se encostarem, salvar ou restaurar o padrão.

**Animações**: corrigido um erro na transferência das animações para o esqueleto da jogadora (ordem das rotações) que deixava braços e pernas alguns graus tortos e muito tortos em poses grandes — agora o modelo segue exatamente a pose calculada. A cabeça recebe a orientação completa (antes, virar o rosto saía como pescoço torto) e a jogadora acompanha a bola com o olhar. Pés planos no chão e naturais no ar (ponta para baixo na saída do passo e no chute). Corpo vira para o alvo durante a preparação do passe/chute. Chute colocado (parte interna, pouco balanço) diferente do chute forte (balanço amplo e impulso); passe curto de parte interna com o pé virado; lançamento com o corpo para trás. Giro de corpo puxado pelo tronco e cabeça. Queda com levantada real (mãos no chão, um joelho, levanta), levantada depois do carrinho, da falta e do mergulho da goleira.

**IA**: companheiras próximas da portadora procuram espaço livre testando vários pontos (linha de passe limpa, longe das marcadoras, sem impedimento); espaçamento entre companheiras longe da jogada; desvio de quem está no caminho (sem empurra-empurra). Em 24 partidas de teste: acerto de passe 63% → 66%, chutes 8,9 → 9,3 por jogo, sem jogadoras presas nem sobrepostas.

**Câmeras**: Transmissão (TV, ~36 m de campo na tela: jogadoras cerca de 2× maiores), Jogadora, Panorâmica e a nova Dinâmica (mais baixa, aproxima nas disputas e abre em bolas longas). O zoom é calculado pelo enquadramento em metros para qualquer formato de tela; troca de câmera com transição suave.

**Gráficos** (níveis Baixa, Média, Alta e Ultra): a resolução agora é uma fração da tela física com piso mínimo — antes, no celular, o jogo desenhava a 593×267 e caía até 410×184 (imagem borrada); agora no mínimo 640 px de largura (Baixa) até a resolução cheia (Ultra). Antialiasing FXAA a partir da Média e MSAA no Alta/Ultra; cores com contraste e curva de cinema (ACES) no Alta/Ultra; sombras realistas de 1024/2048. Gramado com manchas naturais de cor, folhas visíveis de perto e linhas nítidas (textura 2048 também no Baixo). Sombra suave da bola. Mais precisão de profundidade (plano distante 2600 → 1200).

**Desempenho**: animação de jogadoras longe da câmera atualizada a cada 2–3 quadros e pausada fora da tela (−40% de processamento de animação medido); estrutura do estádio congelada; 4 partidas seguidas sem acúmulo de malhas, materiais ou texturas.

**Limitações honestas** (na 8.0): as animações eram todas procedurais (calculadas pelo jogo) — a 9.0 passou a usar os clipes reais do novo modelo na locomoção (seção 3f). Os testes de FPS foram em Chrome com renderização por software, não num celular real — o ajuste automático de resolução cuida de celulares mais fracos.

## 3f. Novo modelo das jogadoras (9.0)

**Arquivo de origem:** `fontes-modelos/jogadora_meshy_mixamo.fbx` (FBX binário 7.4 enviado: Meshy AI, esqueleto Mixamo de 28 ossos, 5 animações). Não vai para o APK; fica no projeto para refazer a conversão.

**Conversão FBX → GLB sem Blender** (`tools/fbx2glb.py` + `tools/fbx_parse.py`, Python puro com numpy/Pillow):
`python3 tools/fbx2glb.py fontes-modelos/jogadora_meshy_mixamo.fbx assets/models/jogadora/jogadora.glb`
- Preserva: malha (9.029 pontos → 16.867 vértices com as costuras de UV, 18.207 triângulos), normais, UV, pele com até 4 ossos por vértice (todos os pontos têm peso), esqueleto Mixamo com os nomes originais (`mixamorig:Hips`… `mixamorig:RightToe_End` + `headfront`), material e a textura embutida, e **as 5 animações com os nomes originais** (Running 0,63 s, Walking 1,03 s, Idle_Step_Turn_Left 1,0 s, Standard_Forward_Charge_inplace 0,63 s, Thoughtful_Walk 4,7 s), amostradas a 30 quadros/s.
- Corrige: escala (o FBX está em centímetros com raiz ×100 → a raiz do GLB recebe 0,01: 1,70 m), orientação (Y para cima, como pede o glTF; a rotação −90° da "Armature" vinda do Blender fica no nó) e ossos (as matrizes de bind saem da BindPose do FBX; os campos Transform/TransformLink do cluster vieram na convenção do Blender e davam a malha 100× menor — corrigido e testado no Babylon).
- **Incompatibilidades encontradas no FBX (explicadas, não escondidas):**
  1. **Não há textura de cor.** O FBX só traz uma normal map (2048 px, reduzida para 1024 px no GLB). Sem cor, o modelo seria cinza. Solução: `tools/mascaras-jogadora.py` separa camisa, calção, meião, chuteira, pele e cabelo pela geometria (altura, braços, espessura das mechas por raio) e grava máscaras no espaço UV; o jogo pinta tudo com as cores do time e do visual da jogadora. O relevo das dobras vem da normal map (sombreamento em `jogadora_detail.jpg`, normal map de verdade no Alto/Ultra).
  2. **O rosto é liso**: a malha não tem olhos, boca nem ossos faciais. Olhos, sobrancelhas e lábios são pintados pela posição no rosto. Por isso nariz, boca e orelhas não têm ajuste no editor com este modelo (as opções somem e aparece um aviso — não ficam botões sem efeito); formato do rosto muda a proporção da cabeça; olhos (tamanho e cor) e sobrancelhas funcionam.
  3. **Não existe um "Idle" puro nem "Turn Right"**: o clipe é "Idle_Step_Turn_Left" (parada + passo girando 86° para a esquerda). A pose parada é o primeiro quadro desse clipe; o clipe inteiro é usado no giro para a esquerda sem sair do lugar. Giro para a direita usa a pose parada (o clipe não foi espelhado nem inventado).
  4. **Running e Walking vieram "no lugar"** (sem deslocamento). A velocidade natural foi medida pelo pé de apoio (caminhada 1,42 m/s, corrida 4,85 m/s) para o clipe tocar na velocidade certa e o pé não deslizar.
  5. Malha única de 18 mil triângulos (o modelo anterior tinha ~4 mil) e atlas de UV muito fragmentado (13 mil vértices de costura), o que impede reduzir a malha sem estragar a pintura do uniforme — não há nível de detalhe reduzido.

**No jogo** (`js/render/clips.js`, `js/render/humanoid.js`, `js/render/female.js`):
- O GLB é carregado **uma vez**; cada jogadora é uma cópia com esqueleto próprio. Os quadros dos clipes são lidos para tabelas compartilhadas — nenhuma cópia de AnimationGroup por jogadora (testado: 0 grupos em campo).
- Locomoção com os clipes reais: parada → Walking → Running → Charge (arrancada), misturados pela velocidade do motor, passada sincronizada (mesmo pé à frente) e velocidade do clipe ajustada à da jogadora; giro parado para a esquerda com Idle_Step_Turn_Left (o giro do quadril sai do clipe: quem gira é o motor). A cabeça acompanha a bola por cima do clipe.
- **Ações de futebol** (passe, chute, cruzamento, drible, desarme, carrinho, cabeceio, defesa e reposição da goleira, lateral, comemoração, queda, aquecimento), andar de costas/de lado, marcação e proteção da bola: **o FBX não tem esses clipes**, então continuam com as animações que o jogo já calculava (procedurais, aplicadas ao esqueleto Mixamo por retargeting), com transição suave de ~0,15 s entre clipe e ação. Nenhuma animação de futebol foi inventada como se fosse do arquivo.
- **Pronto para clipes futuros**: a tabela `SLOTS` em `js/render/clips.js` já tem os papéis runBall (correr com bola), pass, longpass, shoot, skill (drible), tackle, slide, header, dive/catch (goleira), throw, celebrate e fall. Se um GLB futuro trouxer clipes com esses nomes (ex.: "Soccer_Pass", "Header", "Goalkeeper_Diving_Save"), eles passam a ser usados automaticamente no lugar da animação procedural.
- Uniformes de cada time (camisa, calção, meião, chuteira), goleiras e arbitragem com cores próprias, número e nome nas costas, braçadeira de capitã. Visual de cada jogadora: tom de pele, cor do cabelo, olhos (cor e tamanho), sobrancelhas, formato do rosto, altura e porte. Penteados: **Solto** (o cabelo comprido do modelo), **Curto** (as mechas compridas somem), **Rabo de cavalo**, **Tranças** e **Coque**.

**Testes (Chrome com Babylon real):** partida com os dois times completos — 25/25 pessoas no modelo novo com clipes, ossos mudando em todas ao mesmo tempo, troca de jogadora controlada, 6 substituições (inclusive goleiras) entrando com o modelo, uniformes diferentes, GLB baixado uma vez, segunda partida sem acúmulo de malhas/esqueletos/texturas, sem erros (`tests/e2e_jogadoras_v9.js`). Processamento de animação por quadro: 3,7–4,1 ms (8.0, procedural) → 1,1–1,4 ms (9.0, clipes). Desenho: o modelo tem 4,5× mais triângulos; no Chrome com renderização por software a partida ficou ~18% mais lenta que na 8.0. **Não foi testado em celular real** — o ajuste automático de resolução continua ativo.

Para trocar o modelo de novo: converta o FBX com `tools/fbx2glb.py`, gere as máscaras com `tools/mascaras-jogadora.py` (os limites de cada região estão no início do arquivo, em metros) e aponte `playerModel` em `assets/config.js`.

## 3g. Personagens da Carreira de Jogadora (9.1)

**Sistema** (`js/render/characters.js`, lista `LIST`): cada personagem tem a própria pasta, arquivo, esqueleto, materiais, texturas e animações. O arquivo só é baixado quando a carreira ou a tela de criação precisa dele (uma vez; as cópias reaproveitam o mesmo carregamento). A escolha fica em `look.char` da sua atleta e é salva com a carreira. Saves antigos não têm `char` → continuam com a Jogadora personalizável.

**Onde aparece:** tela de criação (aba **Atleta**, com o modelo 3D girando 360° — arrastar ou botões), aba Visual da carreira (dá para trocar depois), tela inicial da carreira, apresentação antes do jogo, partidas da carreira (só a sua atleta) e cerimônias de prêmios. **Não aparece:** menu principal, partida rápida, torneio e atletas dos clubes (testado: nessas telas o arquivo nem é carregado). Todas as outras jogadoras, a arbitragem e a Jogadora personalizável continuam iguais.

**Purple Glory** (`assets/models/personagens/purple-glory/purple_glory.glb`):
- Origem: `fontes-modelos/purple_glory_meshy_mixamo.glb` (GLB enviado, 10 MB, fica fora do APK). Para o celular, `tools/otimizar-glb.py` recomprimiu só as texturas: cor 2048 px em JPEG (rosto nítido), normal map e metal/rugosidade 1024 px → 4,0 MB. Malha (15,8 mil triângulos), esqueleto Mixamo de 28 ossos, material e animações copiados sem alteração.
- Aparência original do arquivo (rosto, cabelo roxo, corpo, uniforme e chuteiras). O jogo **não pinta** esse modelo: ela usa o uniforme do arquivo em qualquer clube. Na aba Atleta só a altura muda o modelo; as opções de rosto/cabelo/uniforme/chuteiras/acessórios mostram um aviso (valem para a Jogadora personalizável).
- AnimationGroups reais do arquivo e onde cada uma entra:
  | Clipe | Uso no jogo |
  |---|---|
  | Walking (1,03 s) | caminhada (velocidade natural medida: 1,4 m/s) |
  | Running (0,63 s) | corrida (4,6 m/s) |
  | run_fast_9_inplace (0,63 s) | arrancada/sprint |
  | BackLeft_run_inplace (0,80 s) | correr de costas |
  | Chute (2,97 s) | passe, lançamento e chute — o instante do contato do clipe (detectado pelo pé mais rápido, pé direito) coincide com o contato na física; o deslocamento do clipe é retirado (quem move é o motor) |
  | Sprint_and_Sudden_Stop (2,0 s) | freada brusca depois de um sprint (só o trecho da parada) |
  | run_fast_10 (0,80 s) | guardado, sem uso (o run_fast_9 já cobre a arrancada) |
- **O arquivo não tem clipe "parado"**: a pose parada é o primeiro quadro do clipe Chute (em pé). Também não tem cabeceio, drible, desarme, carrinho, goleira, lateral, comemoração nem queda — essas ações usam as animações do jogo aplicadas ao esqueleto dela (mesmo sistema da seção 3f), com transição suave. Jogadora canhota: o clipe Chute é com o pé direito (não foi espelhado).
- Observação: a textura do arquivo traz escudos e marcas reais (uniforme branco com patrocinador). Foi mantida como enviada, como pedido; se o APK for publicado, vale trocar por um uniforme sem marcas.

**Adicionar outra personagem:** copie o GLB para `assets/models/personagens/<nome>/` (passe por `tools/otimizar-glb.py`) e acrescente um item em `LIST` com `dir`, `file` e o mapa `clips.slots` (papel → nome exato da AnimationGroup). Teste: `tests/e2e_personagem_v91.js`.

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

**Ligas e mundos**: ao criar a carreira você escolhe **Mundo real** (32 ligas reais de 23 países, 606 clubes, agrupadas por continente) ou **Mundo fictício** (o mundo clássico das versões anteriores, 248 clubes). Os dois usam o mesmo motor de competições descrito acima. Os jogos que não são seus são simulados estatisticamente.

**Salvamento**: automático no aparelho após cada rodada, contratação e mudança de configuração, com cópia de segurança. Backup manual por texto (Opções → Copiar backup / Restaurar backup).

**Competições (3.0)** — motor genérico com regras por competição: pontos corridos, fase de liga (modelo suíço da Champions), fase de grupos com melhores terceiros, mata-mata em jogo único ou ida e volta (agregado e pênaltis), final única em campo neutro, folgas para cabeças de chave, sorteio por potes, classificação, artilharia, acesso/rebaixamento, vagas continentais pela tabela e histórico de campeões.
- Europa: UEFA Champions League, Europa League, Conference League, Supercopa da UEFA.
- América do Sul: Libertadores, Sul-Americana, Recopa.
- América do Norte e Central: Concacaf Champions Cup, Leagues Cup.
- Ásia: AFC Champions League Elite e Two. África: CAF Champions League e Confederation Cup.
- Mundial: Copa Intercontinental (anual) e Copa do Mundo de Clubes (a cada 4 anos).
- Copas nacionais de 22 países (FA Cup, Copa del Rey, DFB-Pokal, Coppa Italia, Copa do Brasil, Copa Argentina...) e supercopas (a partir da 2ª temporada, quando já existem campeão da liga e da copa; Espanha e Itália com 4 clubes).
- Seleções: Copa do Mundo (48 seleções; 2030 com as sedes classificadas), eliminatórias, Eurocopa 2028 com eliminatórias, Copa América 2028 (10 da CONMEBOL + 6 da CONCACAF), Copa Africana de Nações (2027, 2028 e depois a cada 4 anos), Copa da Ásia 2027, Copa Ouro e Liga das Nações (Liga A).
- Na aba **Mundo**: catálogo de competições (o que acontece nesta temporada, próxima edição, último campeão), catálogo de clubes por continente/país/liga, página de cada clube (cidade, estádio, fundação, uniformes, títulos, elenco), rankings de clubes e seleções e histórico de campeões. Também há o **editor de uniformes e escudo** de qualquer clube (cores dos 3 uniformes, escudo desenhado ou imagem sua).

**Jogadores 3D e animações (3.0)**
- Corpo contínuo gerado em código com **esqueleto de 12 ossos e skinning** (pesos suaves nas articulações), mãos com 5 dedos, proporções do editor, e o uniforme pintado por região na própria malha (1 desenho por jogador). Rosto, cabelo e chuteiras são peças presas aos ossos.
- Animações novas: pedalada, corte, finta de corpo, condução em velocidade, passe de calcanhar, passe/finalização de primeira, cruzamento, voleio, bicicleta, cobertura (com trajetória própria), bloqueio, interceptação esticando a perna, disputa de ombro, recuperação de equilíbrio, goleiro com defesa de uma mão, duas mãos, espalmada, postura no pênalti, saída do gol, defesa de cruzamento e reposição com os pés, 4 comemorações, reação à falta (no chão), discussão com o árbitro e aquecimento.
- Sistema de animação: transição suave (blend) entre animações, velocidade da passada pela velocidade real, inclinação em curvas, aceleração e freada, movimento lateral, postura de marcação, proteção da bola, **IK de duas articulações** que leva o pé até a posição real da bola no instante do chute, e escolha da animação pela situação (altura da bola, posição do goleiro, direção do companheiro, velocidade).
- **Modelos GLB realistas com retargeting**: um GLB com esqueleto humano (nomes do Mixamo, Unreal ou Blender) recebe todas essas animações, sincronizadas com a bola, sem precisar de arquivos de animação. Veja a seção 6.

## 5. Simplificações desta versão (honestamente)
- **Realismo dos jogadores:** o corpo gerado em código é contínuo e articulado, mas é estilizado (sem texturas de pele, músculos esculpidos ou expressões faciais). Jogadores realistas (rosto detalhado, cabelo modelado, tecido, mãos esculpidas) **dependem de um modelo GLB feito por artista** — o jogo já está pronto para recebê-lo (seção 6). O arquivo `assets/models/teste-mixamo.glb` é só um boneco de teste do sistema, não um modelo final.
- **Dados reais:** ligas sem dados abertos atuais (Saudi Pro League, K League, Suíça, Dinamarca e outras), futebol feminino, base, Jogos Olímpicos e estaduais ainda não entram. Ligas inferiores usam a temporada anterior do banco com os rebaixamentos aplicados. Com só 3 países sul-americanos e 3 africanos no banco, Libertadores, Sul-Americana e as copas africanas redistribuem as vagas entre esses países (a Sul-Americana usa 16 clubes). A AFC Champions League Elite tem só a região Leste (falta a Oeste). MLS e Liga MX sem playoffs.
- **Eliminatórias** de seleções usam grupos simplificados por confederação. Seleções sem jogadores carregados são simuladas pela força.
- No **jogo de volta** jogado em 3D, se o agregado empatar, os pênaltis são simulados (no jogo único há disputa de pênaltis).
- Cores cadastradas para cerca de 350 clubes; os outros recebem cores genéricas (editáveis no editor de uniformes).
- Os modelos humanos são feitos em código (sem arquivo GLB). Cada opção do editor tem peça 3D própria, mas o rosto é estilizado (olhos, nariz, boca e orelhas simples, sem textura de pele). Rostos realistas dependem de um modelo GLB com morph targets (veja assets/models/LEIA-ME.txt).
- Em qualidade Baixa, os outros jogadores em campo aparecem sem os detalhes do rosto (o seu jogador sempre aparece completo). O sistema para modelos GLB com esqueleto e animações está pronto, mas só é ativado quando você colocar o arquivo (veja a seção 6).
- Sons são sintetizados pelo próprio jogo (apito, chute, torcida, trave, rede). Dá para trocar por MP3.
- Copas continentais em mata-mata de jogo único (16 times). Não há fase de grupos nem jogos de ida e volta. A liga dos EUA é por pontos corridos, sem playoffs.
- Transferências do jogador do usuário para outra liga acontecem ao fim da temporada.
- Os gráficos não foram ajustados olhando a tela de um celular real: o motor 3D foi verificado por testes automáticos de código, mas o visual (iluminação, proporções, animações) precisa ser conferido por você no aparelho.

- **Estádios (6.0):** os estádios reais são aproximações procedurais (formato, anéis, cobertura, fachada e telões), não réplicas fotográficas nem modelos licenciados; não há logotipos. Túnel e bancos usam o mesmo desenho em todos. Reflexos no gramado molhado são brilho especular e poças brilhantes (não há espelhamento em tempo real, que pesaria demais no celular).
- **Torcida (6.0):** só as primeiras fileiras são pessoas 3D (bonecos simples); o resto é textura. Cânticos são sons sintetizados (sem gravações reais).
- **Premiações (6.0):** não há futebol feminino no banco, então as versões femininas dos prêmios ainda não se aplicam. Minutos são estimados (titular 90, reserva 25). Em partidas simuladas, defesas, desarmes e interceptações são estimados pelo simulador; nas partidas jogadas em 3D são os números reais. Gols do ano de partidas simuladas têm o tipo do gol gerado pelo simulador; os jogados em 3D usam a distância real do chute. Quando os participantes de uma competição não têm elenco carregado (por exemplo, Libertadores numa carreira na Europa), o melhor jogador é uma estimativa a partir do campeão e isso aparece escrito.
- **Seleção de clubes (5.0):** os 6 estádios usam a mesma estrutura 3D — mudam o nome no telão, a cor da cobertura e a torcida; não são réplicas de estádios reais. O telão mostra siglas e cores (sem escudos oficiais). A narração é só em texto (sem voz gravada). Escudos são distintivos genéricos (o editor de escudo continua disponível). Os jogadores em destaque usam o corpo feito em código; com um GLB realista eles passam a usar esse modelo.

## 6. Arquivos externos opcionais
**Jogadores realistas (GLB):** coloque o arquivo em `assets/models/` e escreva o nome em `assets/config.js` (`playerModel: 'player.glb'`). Funciona com personagens do **Mixamo** (exporte em FBX e converta para GLB no Blender: Arquivo → Exportar → glTF 2.0 binário) ou qualquer GLB com esqueleto humano. O jogo reconhece os ossos pelo nome, alinha a frente e a altura sozinho e aplica todas as animações do jogo por retargeting. Em qualidade Baixa só o seu jogador usa o GLB (LOD por qualidade); níveis de detalhe extras dentro do GLB (extensão MSFT_lod) também são usados. Use texturas de até 1024 px para o celular.
O editor também funciona com GLB: malhas e morph targets nomeados `hair_3`, `beard_2`, `face_1`, `muscle` etc. seguem as escolhas do editor (detalhes em `assets/models/LEIA-ME.txt`).

Edite `assets/config.js` depois de colocar os arquivos:
- **Modelo de jogador**: `assets/models/player.glb` — formato GLB, eixo Y para cima, 1,80 m de altura, de frente para +Z, origem nos pés, com esqueleto e animações nomeadas em inglês ou português (Idle/Parado, Walk/Caminhada, Run/Corrida, Sprint, Kick/Chute, Pass/Passe, Header/Cabeceio, Tackle/Desarme, Slide/Carrinho, Dive/Defesa, Throw/Lateral, Celebrate/Comemoração, Fall/Queda). Materiais chamados Shirt/Camisa, Shorts/Calcao, Socks/Meia e Skin/Pele recebem as cores do time e do jogador.
- **Sons** (MP3): `assets/audio/apito.mp3`, `chute.mp3`, `torcida.mp3` (em loop) e `gol.mp3`.
- **Offline sem APK**: baixe https://cdn.jsdelivr.net/npm/babylonjs@8.22.2/babylon.js, salve como `libs/babylon.js` e mude `localBabylon` para `true` em `assets/config.js`.

## 7. Como editar o banco de dados
- Mundo real: edite `tools/dados-extras.json` (ligas, força, acesso/rebaixamento, cores, nomes em português) e rode o importador (seção 2b). Formatos e vagas das competições: `js/game/competitions.js` (cada competição tem participantes, fases, ida e volta, datas e regras próprias).
- Mundo fictício: `js/data/leagues.js` (nome, sigla de 3 letras, duas cores; a ordem define a força inicial).
- Nomes e nacionalidades: `js/data/names.js`. Formações: `js/data/formations.js`.
- Depois de editar, comece uma nova carreira para ver as mudanças.

## 8. Como testar
- Testes automáticos (precisa Node.js): `npm run testar` — confere o banco mundial (ligas, clubes, duplicados), simula 3 temporadas de carreira de jogador e 2 de treinador no mundo real com todas as competições (cada uma precisa terminar com campeão), o mundo fictício, a migração de saves antigos, salvamento/carregamento compacto, 7 partidas completas, os controles touch em partida real (vários dedos, corrida, sprint, passe e chute em movimento, troca ataque/defesa, pressão, cobertura, carrinho, troca de jogador, drible e 5 tamanhos de tela — `tests/e2e_controles.js`) e 20 tentativas de cada tipo de passe (curto, longo e em profundidade), com recepção e interceptação, do motor verificando física, regras e travamentos.
- Testes da 6.0: `tests/test_weather.js` (umidade, clima dinâmico, atrito, poças, quique, escorregões, carrinhos, domínio) e `tests/test_awards.js` (estatísticas, 21 prêmios, critérios, votação, notícias, histórico e salvamento) rodam no `npm run testar`; no navegador, `tests/e2e_premios.js` (12 estádios, cerimônia, usuário erguendo o troféu, galeria, recarga do save).
- Testes da tela de seleção: `tests/e2e_selecao.js` (troca independente de clubes, busca, uniformes no 3D, estádio, horário, chuva, ajustes, escalação, capitão, tática, início da partida e carreira de jogador travada) e `tests/e2e_torneio.js` (chave, chuva na partida e campeão).
- Teste manual sugerido: Partida rápida → (escolher clubes e uniformes) → PRÓXIMO → INICIAR PARTIDA → Pular entrada → mover, passar, chutar, trocar câmera, pausar, fazer substituição → intervalo → fim de jogo. Depois: Nova carreira de jogador → Avançar → Jogar partida 3D → Continuar → fechar o navegador → Continuar carreira.

## 9. Próximas etapas sugeridas
1. Modelo GLB realista do jogador (Mixamo ou artista): o retargeting já está pronto — basta o arquivo.
2. Ajustes visuais no aparelho (proporções, cores, iluminação) a partir dos seus prints.
3. Mais ligas no banco quando o OpenFootball publicar (Arábia Saudita, Coreia, Suíça, Dinamarca...).
4. Futebol feminino e categorias de base (precisa de fonte de dados e de elencos sub-17/sub-20/sub-23).
5. Playoffs da MLS e Apertura/Clausura da Liga MX.
6. Replay do gol, câmera lenta, narração e sons gravados.
