// Itens: armas, armaduras, acessorios, pocoes, materiais, raros e itens de missao.
// icon = desenho procedural (ver js/world/textures.js -> drawItemIcon)
RPG.ITEMS = {
  // Armas
  espada_madeira: { name: 'Espada de Treino', type: 'weapon', icon: 'sword', tint: '#a0743f', atk: 2, price: 20, desc: 'Madeira de carvalho. Melhor que nada.' },
  espada_ferro: { name: 'Espada de Ferro', type: 'weapon', icon: 'sword', tint: '#c9d2dc', atk: 6, price: 120, desc: 'Forjada em Aurélia. Confiável.' },
  lamina_vale: { name: 'Lâmina do Vale', type: 'weapon', icon: 'sword', tint: '#7fe0c8', atk: 10, spd: 4, price: 380, desc: 'Leve e afiada, com runas do vale.' },
  machado_lenhador: { name: 'Machado do Lenhador', type: 'weapon', icon: 'axe', tint: '#b9a07a', atk: 9, spd: -6, price: 200, desc: 'Pesado. Golpes lentos e brutais.' },
  adaga_crepusculo: { name: 'Adaga do Crepúsculo', type: 'weapon', icon: 'dagger', tint: '#b59cff', atk: 7, spd: 10, crit: 8, price: 340, desc: 'Encontrada num baú da cascata.' },
  katana_lua: { name: 'Katana da Lua Velada', type: 'weapon', icon: 'sword', tint: '#9fd0ff', atk: 14, crit: 5, price: 900, rare: true, desc: 'Presente de Kuro após o duelo.' },
  // Armaduras
  roupa_viagem: { name: 'Roupa de Viagem', type: 'armor', icon: 'armor', tint: '#a58a6a', def: 2, price: 25, desc: 'Confortável e remendada.' },
  gibao_couro: { name: 'Gibão de Couro', type: 'armor', icon: 'armor', tint: '#8a5a33', def: 5, price: 110, desc: 'Couro curtido com cuidado.' },
  cota_malha: { name: 'Cota de Malha', type: 'armor', icon: 'armor', tint: '#aab4c0', def: 9, spd: -4, price: 320, desc: 'Pesada, mas segura flechas.' },
  manto_musgo: { name: 'Manto de Musgo', type: 'armor', icon: 'armor', tint: '#5f9a4a', def: 11, hp: 30, price: 800, rare: true, desc: 'Tecido do coração do Golem.' },
  // Acessorios
  amuleto_vento: { name: 'Amuleto do Vento', type: 'acc', icon: 'amulet', tint: '#9fe6ff', spd: 8, price: 240, desc: 'Sopra ao seu favor.' },
  anel_brasa: { name: 'Anel de Brasa', type: 'acc', icon: 'ring', tint: '#ff8a4a', atk: 4, price: 260, desc: 'Esquenta quando há perigo.' },
  pingente_la: { name: 'Pingente de Lã', type: 'acc', icon: 'amulet', tint: '#fff6e6', energy: 25, price: 220, desc: 'Fofinho. Aumenta a energia.' },
  coracao_floresta: { name: 'Coração da Floresta', type: 'acc', icon: 'gem', tint: '#7dff9c', hp: 40, energy: 20, price: 1000, rare: true, desc: 'Pulsa como se estivesse vivo.' },
  // Tesouros dos chefes (primeira vitoria)
  machado_raiz: { name: 'Machado de Raiz Viva', type: 'weapon', icon: 'axe', tint: '#b0443a', atk: 17, hp: 25, spd: -4, price: 1200, rare: true, desc: 'Arrancado do Galhadeiro. A madeira ainda pulsa.' },
  armadura_ametista: { name: 'Couraça de Ametista', type: 'armor', icon: 'armor', tint: '#a35cff', def: 17, hp: 45, spd: -3, price: 1500, rare: true, desc: 'Lascas do Colosso, frias e quase inquebráveis.' },
  foice_espectral: { name: 'Foice Espectral', type: 'weapon', icon: 'axe', tint: '#5ab4ff', atk: 22, crit: 10, price: 1800, rare: true, desc: 'A lâmina do Ceifador Azul. Corta como gelo.' },
  coracao_brasa: { name: 'Coração de Brasa', type: 'acc', icon: 'gem', tint: '#ff6a1a', atk: 9, hp: 35, price: 2000, rare: true, desc: 'O núcleo de Ignarok. Nunca esfria.' },
  coroa_chifres: { name: 'Coroa de Chifres', type: 'acc', icon: 'ring', tint: '#b44cff', atk: 12, crit: 12, energy: 30, price: 2600, rare: true, desc: 'O selo de Morvanna. Sussurra à noite.' },
  // Consumiveis
  pocao_vida: { name: 'Poção de Vida', type: 'potion', icon: 'potion', tint: '#ff4d6d', heal: 50, price: 25, desc: 'Recupera 50 de vida.' },
  pocao_energia: { name: 'Poção de Energia', type: 'potion', icon: 'potion', tint: '#4db8ff', energy: 60, price: 25, desc: 'Recupera 60 de energia.' },
  elixir: { name: 'Elixir do Vale', type: 'potion', icon: 'potion', tint: '#ffd84d', heal: 9999, energy: 9999, price: 150, desc: 'Restaura tudo.' },
  ensopado: { name: 'Ensopado do Zeca', type: 'potion', icon: 'bowl', tint: '#d9823b', heal: 80, price: 40, desc: 'Cheiro estranho, gosto incrível.' },
  pao: { name: 'Pão Quentinho', type: 'potion', icon: 'bread', tint: '#e0a95a', heal: 20, price: 6, desc: 'Da padaria da Taverna.' },
  // Materiais
  madeira: { name: 'Madeira', type: 'material', icon: 'log', tint: '#8a5a33', price: 4, desc: 'Galhos firmes.' },
  minerio_ferro: { name: 'Minério de Ferro', type: 'material', icon: 'ore', tint: '#9aa3ad', price: 12, desc: 'Encontrado nas rochas da montanha.' },
  pele_lobo: { name: 'Pele de Lobo', type: 'material', icon: 'pelt', tint: '#5a5468', price: 14, desc: 'Grossa e quente.' },
  gel_slime: { name: 'Gel de Slime', type: 'material', icon: 'gel', tint: '#79e08a', price: 5, desc: 'Grudento. Usado em poções.' },
  erva: { name: 'Erva Medicinal', type: 'material', icon: 'herb', tint: '#6fcf5a', price: 6, desc: 'Cresce nas bordas da floresta.' },
  erva_lua: { name: 'Erva-lua', type: 'material', icon: 'herb', tint: '#a6f0ff', price: 20, desc: 'Só brilha (e pode ser colhida) à noite.' },
  trigo: { name: 'Trigo', type: 'material', icon: 'wheat', tint: '#e8c45a', price: 3, desc: 'Dourado, das fazendas da Vila Trigal.' },
  presa_javali: { name: 'Presa de Javali', type: 'material', icon: 'fang', tint: '#f1e6cc', price: 16, desc: 'Curva e afiada.' },
  osso: { name: 'Osso Antigo', type: 'material', icon: 'bone', tint: '#e6e0d0', price: 8, desc: 'Das ruínas.' },
  cristal_sombrio: { name: 'Cristal Sombrio', type: 'quest', icon: 'gem', tint: '#9b6bff', price: 0, desc: 'Pulsa com energia corrompida.' },
  cogumelo: { name: 'Cogumelo Saltitante', type: 'material', icon: 'mushroom', tint: '#ff6b5a', price: 7, desc: 'Ele pula quando você não olha.' },
  // Raros / missao
  fragmento_estelar: { name: 'Fragmento Estelar', type: 'rare', icon: 'star', tint: '#fff08a', price: 300, desc: 'Caiu do céu há muito tempo.' },
  carta_perdida: { name: 'Carta Lacrada', type: 'quest', icon: 'letter', tint: '#f3e3c3', price: 0, desc: 'Endereçada a "S.". Cheira a musgo e folhas.' },
  flor_aurora: { name: 'Flor da Aurora', type: 'gift', icon: 'flower', tint: '#ffb3d9', price: 15, desc: 'Ótimo presente.' },
  doce_mel: { name: 'Doce de Mel', type: 'gift', icon: 'candy', tint: '#ffc94d', price: 12, desc: 'A pequena Nina ama isso.' },
  mapa_antigo: { name: 'Mapa do Cartógrafo', type: 'quest', icon: 'letter', tint: '#e8d3a0', price: 0, desc: 'Ainda cheio de espaços vazios.' },
  // Romance e casamento
  buque: { name: 'Buquê de Flores', type: 'gift', icon: 'flower', tint: '#ff7aa8', price: 40, desc: 'Flores frescas amarradas com fita. Usado para pedir alguém em namoro.' },
  bolo_domingo: { name: 'Bolo de Domingo', type: 'gift', icon: 'bread', tint: '#f0b46a', price: 18, desc: 'O famoso bolo da Dona Célia. Todo mundo ama.' },
  livro_poemas: { name: 'Livro de Poemas', type: 'gift', icon: 'letter', tint: '#c9a0ff', price: 45, desc: 'Versos de amor de um poeta antigo de Elúvia.' },
  colar_conchas: { name: 'Colar de Conchas', type: 'gift', icon: 'amulet', tint: '#ffe0c8', price: 60, desc: 'Conchas do Lago Espelhado num cordão delicado.' },
  cha_flores: { name: 'Chá de Flores', type: 'gift', icon: 'potion', tint: '#ffc2e0', price: 14, desc: 'Perfumado e calmante. Ótimo presente.' },
  alianca: { name: 'Aliança de Casamento', type: 'rare', icon: 'ring', tint: '#ffd84d', price: 500, desc: 'Ouro do vale. Para pedir em casamento quem você ama (precisa estar namorando).' },
  alianca_casal: { name: 'Aliança do Casal', type: 'acc', icon: 'ring', tint: '#ffe98a', hp: 25, energy: 15, price: 0, rare: true, desc: 'Trocada no casamento. Dá mais força quando seu amor está por perto.' },
  medalha_contrabando: { name: 'Insígnia dos Corvos', type: 'quest', icon: 'ring', tint: '#444', price: 0, desc: 'Símbolo dos contrabandistas.' },
};

// Lojas
RPG.SHOPS = {
  ferreiro: { name: 'Forja do Bruno', stock: ['espada_ferro', 'machado_lenhador', 'lamina_vale', 'gibao_couro', 'cota_malha'], buyRate: 0.5 },
  mercado: { name: 'Mercado de Aurélia', stock: ['pocao_vida', 'pocao_energia', 'elixir', 'pao', 'amuleto_vento', 'anel_brasa', 'pingente_la', 'flor_aurora', 'doce_mel', 'buque', 'livro_poemas', 'colar_conchas', 'alianca'], buyRate: 0.5 },
  taverna: { name: 'Taverna do Javali Dourado', stock: ['pao', 'pocao_vida', 'ensopado', 'doce_mel', 'cha_flores'], buyRate: 0.4 },
  alquimia: { name: 'Bancada de Alquimia do Félix', stock: ['pocao_vida', 'pocao_energia', 'elixir', 'amuleto_vento', 'pingente_la'], buyRate: 0.55 },
  arena: { name: 'Arsenal da Arena (Dario)', stock: ['espada_madeira', 'espada_ferro', 'lamina_vale', 'gibao_couro', 'cota_malha', 'anel_brasa'], buyRate: 0.5 },
  vila: { name: 'Banca da Vila Trigal', stock: ['pao', 'pocao_vida', 'pocao_energia', 'roupa_viagem', 'flor_aurora', 'buque', 'bolo_domingo'], buyRate: 0.45 },
};

// Aprimoramento de equipamentos no ferreiro: nivel -> custo
RPG.UPGRADE_COST = [
  null,
  { gold: 40, mats: { minerio_ferro: 1 } },
  { gold: 90, mats: { minerio_ferro: 2, madeira: 2 } },
  { gold: 160, mats: { minerio_ferro: 3, pele_lobo: 2 } },
  { gold: 260, mats: { minerio_ferro: 4, presa_javali: 2 } },
  { gold: 400, mats: { minerio_ferro: 5, fragmento_estelar: 1 } },
];
