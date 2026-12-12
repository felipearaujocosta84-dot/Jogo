// Arvore de habilidades: 3 caminhos comuns + 1 caminho proprio de cada personagem.
// effect: modificadores passivos lidos em progression.js; active: habilidade usavel (slot 2/3)
RPG.SKILL_TREE = [
  { branch: 'Lâmina', color: '#ff7a59', nodes: [
    { id: 'l1', name: 'Fio Afiado', desc: '+10% de dano em todos os ataques.', lvl: 2, req: [], effect: { dmg: 0.10 } },
    { id: 'l2', name: 'Combo Fluido', desc: 'Libera o 4º golpe do combo (golpe de investida).', lvl: 3, req: ['l1'], effect: { combo4: 1 } },
    { id: 'l3', name: 'Golpe Giratório', desc: 'Habilidade ativa: giro que atinge ao redor (20 energia).', lvl: 5, req: ['l2'], active: 'whirl' },
    { id: 'l4', name: 'Execução', desc: '+15% de chance de crítico.', lvl: 7, req: ['l3'], effect: { crit: 0.15 } },
  ] },
  { branch: 'Guardião', color: '#5fb0ff', nodes: [
    { id: 'g1', name: 'Pele de Ferro', desc: '+25 de vida máxima.', lvl: 2, req: [], effect: { hp: 25 } },
    { id: 'g2', name: 'Contra-ataque', desc: 'Defesa perfeita atordoa o inimigo e devolve dano.', lvl: 3, req: ['g1'], effect: { parry: 1 } },
    { id: 'g3', name: 'Grito de Guerra', desc: 'Habilidade ativa: +40% defesa por 8s e empurra inimigos (25 energia).', lvl: 5, req: ['g2'], active: 'warcry' },
    { id: 'g4', name: 'Vontade Inabalável', desc: 'Uma vez por descanso, sobrevive a um golpe fatal.', lvl: 7, req: ['g3'], effect: { lastStand: 1 } },
  ] },
  { branch: 'Arcano', color: '#b98bff', nodes: [
    { id: 'a1', name: 'Fluxo', desc: '+25% de regeneração de energia.', lvl: 2, req: [], effect: { regen: 0.25 } },
    { id: 'a2', name: 'Foco', desc: 'Especial custa 20% menos energia.', lvl: 3, req: ['a1'], effect: { specialCost: 0.2 } },
    { id: 'a3', name: 'Onda Espiritual', desc: 'Habilidade ativa: explosão de energia ao redor (30 energia).', lvl: 5, req: ['a2'], active: 'spiritwave' },
    { id: 'a4', name: 'Ressonância', desc: 'Especial causa +35% de dano.', lvl: 7, req: ['a3'], effect: { specialDmg: 0.35 } },
  ] },
  { branch: 'Assinatura', color: '#ffd24d', own: true, nodes: [
    { id: 'c1', name: 'Despertar I', desc: 'Seu especial fica 25% mais forte.', lvl: 4, req: [], effect: { specialDmg: 0.25 } },
    { id: 'c2', name: 'Despertar II', desc: 'Seu especial ganha efeito extra próprio do personagem.', lvl: 6, req: ['c1'], effect: { specialPlus: 1 } },
    { id: 'c3', name: 'Despertar III', desc: '+10 em todos os atributos de base.', lvl: 9, req: ['c2'], effect: { allStats: 10 } },
  ] },
];

RPG.ACTIVE_SKILLS = {
  whirl: { name: 'Golpe Giratório', cost: 20, cd: 3 },
  warcry: { name: 'Grito de Guerra', cost: 25, cd: 12 },
  spiritwave: { name: 'Onda Espiritual', cost: 30, cd: 6 },
};

// Efeito extra do Despertar II por personagem
RPG.SPECIAL_PLUS = {
  hero: 'A onda atravessa e explode no fim.',
  rosa: 'Cura dobrada.',
  rosaboy: 'Dois giros extras.',
  sasifu: 'Fica invisível por 2s (inimigos perdem o alvo).',
  samurai: 'O corte deixa um rastro que causa dano contínuo.',
  zombie: 'Drena o dobro de vida.',
  sheep: 'Sono dura o dobro.',
  elf: '8 folhas em vez de 5.',
  marina: 'Anel maior e cura 35%.',
  brasa: 'Explosão maior e sem exaustão.',
  valeria: 'Defesa reforçada dura o dobro e o atordoamento também.',
};
