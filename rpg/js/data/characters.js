// Os 8 personagens da imagem de referencia + Lumi (folha de sprites propria). Sprites em assets/sprites/<id>.png
// Cada um tem atributos, especial, passiva, personalidade e falas proprias.
RPG.CHARACTERS = {
  hero: {
    id: 'hero', name: 'Ren', title: 'Protagonista (Menino)', color: '#d9d4c7', fx: 0xdfe6ff,
    desc: 'Um garoto de vila que acordou sem memória às margens do rio. Equilibrado e teimoso.',
    personality: 'determinado e gentil, fala pouco mas cumpre o que promete',
    base: { hp: 110, atk: 12, def: 8, spd: 100, energy: 100 },
    special: { id: 'crescent', name: 'Lâmina Crescente', cost: 30, desc: 'Lança uma onda cortante em linha reta.' },
    passive: 'Aprendiz Nato: +10% de experiência.',
    passiveKey: 'xp10',
  },
  rosa: {
    id: 'rosa', name: 'Momo', title: 'Garota (Rosa)', color: '#ff8fc2', fx: 0xff9ad5,
    desc: 'Aprendiz de espadachim, energética e competitiva. Acredita que sorrisos vencem batalhas.',
    personality: 'animada, fala rápido, adora apelidos e doces',
    base: { hp: 95, atk: 11, def: 7, spd: 112, energy: 110 },
    special: { id: 'heartmoon', name: 'Lua de Coração', cost: 32, desc: 'Arco lunar ao redor que corta e cura um pouco.' },
    passive: 'Ritmo: o 3º golpe do combo causa +25% de dano.',
    passiveKey: 'combo25',
  },
  rosaboy: {
    id: 'rosaboy', name: 'Piko', title: 'Menino (Rosa)', color: '#ff9fcf', fx: 0xffa6d8,
    desc: 'Irmão mais novo de Momo. Tímido, mas gira a espada como um furacão quando se assusta.',
    personality: 'tímido, educado, gagueja quando nervoso, adora livros de monstros',
    base: { hp: 100, atk: 12, def: 8, spd: 104, energy: 100 },
    special: { id: 'cyclone', name: 'Ciclone Rosado', cost: 34, desc: 'Gira várias vezes atingindo tudo ao redor.' },
    passive: 'Sorte de Principiante: +10% de chance de crítico.',
    passiveKey: 'crit10',
  },
  sasifu: {
    id: 'sasifu', name: 'Sasifu', title: 'Sasifu', color: '#c9b7ff', fx: 0xb89cff,
    desc: 'Andarilho de capuz de gato. Ágil, misterioso e sempre com fome.',
    personality: 'preguiçoso, sarcástico e misterioso; termina frases com reticências',
    base: { hp: 90, atk: 11, def: 6, spd: 122, energy: 105 },
    special: { id: 'shadowclaw', name: 'Garras do Crepúsculo', cost: 30, desc: 'Salta até o inimigo mais próximo e golpeia 3 vezes.' },
    passive: 'Passos de Gato: esquiva custa 40% menos energia.',
    passiveKey: 'dodgecheap',
  },
  samurai: {
    id: 'samurai', name: 'Kuro', title: 'Samurai', color: '#8fb8ff', fx: 0x8ad0ff,
    desc: 'Espadachim silencioso que viaja em busca de um rival digno. Golpes fortes, guarda baixa.',
    personality: 'sério, honrado, fala em frases curtas e formais',
    base: { hp: 100, atk: 15, def: 6, spd: 106, energy: 95 },
    special: { id: 'iaido', name: 'Iaijutsu: Lua Azul', cost: 36, desc: 'Avança cortando todos no caminho.' },
    passive: 'Lâmina Disciplinada: +15% de dano em ataques básicos.',
    passiveKey: 'atk15',
  },
  zombie: {
    id: 'zombie', name: 'Zeca', title: 'Zumbi', color: '#ff8a3d', fx: 0xff8a2a,
    desc: 'Um morto-vivo de bom coração que só quer ser aceito na cidade. Resistente e brincalhão.',
    personality: 'brincalhão, carente, faz piadas mórbidas e adora cozinhar',
    base: { hp: 135, atk: 11, def: 10, spd: 92, energy: 90 },
    special: { id: 'hunger', name: 'Fome Ardente', cost: 32, desc: 'Arco de chamas que drena vida dos inimigos.' },
    passive: 'Não-Morto: regenera vida lentamente.',
    passiveKey: 'regen',
  },
  sheep: {
    id: 'sheep', name: 'Nuvem', title: 'Ovelhinha', color: '#f2efe9', fx: 0xffffff,
    desc: 'Pastora com chifres de carneiro, sonolenta e doce. Sua canção faz monstros cochilarem.',
    personality: 'sonolenta, carinhosa, distraída; fala devagar e boceja',
    base: { hp: 105, atk: 9, def: 9, spd: 98, energy: 125 },
    special: { id: 'lullaby', name: 'Canção da Lã', cost: 35, desc: 'Nuvem de sono que atordoa inimigos e cura você.' },
    passive: 'Cochilo: regenera energia 30% mais rápido.',
    passiveKey: 'energy30',
  },
  elf: {
    id: 'elf', name: 'Lira', title: 'Elfa Verde', color: '#8fd16a', fx: 0x9be86b,
    desc: 'Guardiã da floresta, desconfia dos humanos mas protege todos os seres vivos.',
    personality: 'orgulhosa, protetora da natureza, irônica com quem corta árvores',
    base: { hp: 92, atk: 11, def: 7, spd: 115, energy: 110 },
    special: { id: 'leafstorm', name: 'Chuva de Folhas', cost: 30, desc: 'Dispara um leque de 5 folhas afiadas.' },
    passive: 'Filha da Floresta: +10% de velocidade.',
    passiveKey: 'spd10',
  },
  // Importada da folha de sprites oficial (assets/reference/lumi_referencia.png) por tools/import_sheet.py
  lumi: {
    id: 'lumi', pixelArt: true, name: 'Lumi', title: 'Maga Lunar (Ovelha)', color: '#cfd8ff', fx: 0xa9c4ff,
    desc: 'Pequena maga de cabelos brancos, chifres enrolados e rabinho de algodão. Guarda a luz da lua numa varinha de estrela.',
    personality: 'curiosa, educada e um pouco tímida; fala com carinho e se empolga com estrelas',
    base: { hp: 100, atk: 11, def: 8, spd: 106, energy: 120 },
    special: { id: 'lunarwave', name: 'Lua de Algodão', cost: 32, desc: 'Ergue a varinha e lança uma lua crescente que atravessa os inimigos.' },
    passive: 'Barreira de Luar: ao defender, recebe só 12% do dano e gasta menos energia.',
    passiveKey: 'moonguard',
  },
  // Trio recortado de assets/reference/trio_referencia.jpg por tools/import_trio.py (nomes originais do jogo;
  // para renomear, basta trocar name/title aqui)
  marina: {
    id: 'marina', name: 'Marina', title: 'Sacerdotisa das Águas', color: '#7fc8ff', fx: 0x78c8ff,
    desc: 'Sacerdotisa de cabelos azuis que jura ser abençoada pelas águas. Cura bem, se gaba melhor ainda.',
    personality: 'vaidosa, chorona e otimista; adora festas e elogios, mas tem um coração enorme',
    base: { hp: 105, atk: 10, def: 8, spd: 102, energy: 125 },
    special: { id: 'tidecall', name: 'Maré Sagrada', cost: 34, desc: 'Um anel de água sagrada explode ao redor: empurra inimigos e cura 20% da vida.' },
    passive: 'Bênção das Águas: poções curam 50% a mais.',
    passiveKey: 'potion50',
  },
  brasa: {
    id: 'brasa', name: 'Brasa', title: 'Maga Explosiva', color: '#ff7a4a', fx: 0xff7a3a,
    desc: 'Maga de chapéu enorme que só aprendeu um feitiço: a maior explosão que o vale já viu. Depois dela, precisa de um descanso.',
    personality: 'dramática, orgulhosa e teatral; anuncia cada feitiço com pose e nome completo',
    base: { hp: 85, atk: 10, def: 5, spd: 100, energy: 140 },
    special: { id: 'explosion', name: 'Explosão Suprema', cost: 60, desc: 'Concentra energia por um instante e detona uma explosão enorme à frente. Depois fica exausta (lenta) por 2,5s.' },
    passive: 'Chama Concentrada: o especial causa +30% de dano.',
    passiveKey: 'boom',
  },
  valeria: {
    id: 'valeria', name: 'Valéria', title: 'Cruzada Inabalável', color: '#ffb347', fx: 0xffc46a,
    desc: 'Cruzada de armadura que se joga na frente de qualquer golpe. Erra muitos ataques, mas nada a derruba.',
    personality: 'nobre e séria por fora, empolgada demais com perigo por dentro; protege os amigos a qualquer custo',
    base: { hp: 150, atk: 10, def: 13, spd: 90, energy: 95 },
    special: { id: 'bulwark', name: 'Muralha Sagrada', cost: 30, desc: 'Brada um desafio: atordoa e empurra quem está perto, cura 10% e aumenta a defesa por 6s.' },
    passive: 'Pele de Aço: recebe 20% menos dano.',
    passiveKey: 'iron',
  },
};
RPG.CHAR_ORDER = ['hero', 'rosa', 'rosaboy', 'sasifu', 'samurai', 'zombie', 'sheep', 'elf', 'lumi', 'marina', 'brasa', 'valeria'];

// Quadros da spritesheet (gerada por tools/build_sprites.py)
// Animacoes geradas por tools/animate_sprites.py: cada uma tem quadros por direcao
// (f = frente, s = lado (olhando para a direita; espelhado para a esquerda), b = costas).
RPG.ANIMS = (RPG.SPRITE_LAYOUT && RPG.SPRITE_LAYOUT.anims) || {};
// quadros de uma animacao para a direcao em que o ator olha
// Personagens importados de folha pronta (tools/import_sheet.py) tem tabela propria em charAnims.
RPG.animDef = function (name, cid) {
  const C = RPG.SPRITE_LAYOUT && RPG.SPRITE_LAYOUT.charAnims && RPG.SPRITE_LAYOUT.charAnims[cid];
  return (C ? C[name] : RPG.ANIMS[name]) || null;
};
RPG.animFrames = function (name, facing, cid) {
  const A = RPG.animDef(name, cid); if (!A) return null;
  const d = facing === 'up' ? 'b' : facing === 'left' || facing === 'right' ? 's' : 'f';
  return A[d] || (d === 'b' ? A.s : null) || A.f || A.s;
};
