// Falas dos habitantes. Variam com personalidade, profissão, horário, clima, afinidade e decisões da protagonista.
// nome da personagem jogável atual (definido pela seleção de personagens)
export let PLAYER_NAME = 'Mira';
export function setPlayerName(n) { PLAYER_NAME = n; }
export const CHAT_LINES = {
  village: [
    ['Ouviu falar dos esporos na floresta?', 'Dizem que estão cada vez mais perto da estrada.', 'A prefeita vai ter que agir.'],
    ['O ensopado da Celeste hoje está divino.', 'Vou passar na taverna depois do trabalho!'],
    ['A colheita de rabanetes promete este ano.', 'Se a chuva ajudar, teremos fartura.', 'Que Santa Aurora nos ouça.'],
    ['O Bruno trabalhou na forja até tarde.', 'Encomenda do Forte, aposto.'],
    ['Viu a forasteira de chifres?', 'A Mira? Parece gente boa.', 'Tomara que fique na vila.'],
    ['O moinho rangeu a noite toda.', 'É o vento do norte chegando.'],
    ['Os peixes sumiram do lago.', 'O Joca diz que é a corrupção.', 'O Joca diz muita coisa...']
  ],
  japan: [
    ['As cerejeiras floresceram cedo.', 'Um bom presságio, dizem os monges.'],
    ['O lámen da barraca está melhor que nunca.', 'É o caldo de osso. Ferve a noite inteira.'],
    ['O dojo recebeu novos alunos.', 'Treinam desde o amanhecer.', 'Disciplina é tudo.'],
    ['Comerciantes do oeste falam de uma vila chamada Pedravale.', 'Talvez valha uma viagem.']
  ],
  castle: [['A muralha leste precisa de reparos.', 'Depois da patrulha, capitão.'], ['Os esporos testam nossas defesas.', 'Então mantenha a lança afiada.']],
  jungle: [['A pirâmide esconde algo sob a areia.', 'Ou alguém.'], ['Cuidado com os dardos no corredor sul.', 'Já perdi dois chapéus lá.']],
  forest: [['A floresta respira.', 'E às vezes suspira.']]
};
const TIME_GREET = (h) => (h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite');
export function greetingFor(npc, game) {
  const h = game.dayNight.hour; const a = npc.affinity; const p = npc.personality;
  if (npc.region === 'japan') return a > 65 ? `${PLAYER_NAME}-san! Que alegria!` : 'Konnichiwa!';
  if (game.weather.state === 'rain' || game.weather.state === 'storm') return p === 'rabugento' ? 'Que chuva miserável...' : `${TIME_GREET(h)}! Cuidado para não se molhar.`;
  if (a > 75) return `${PLAYER_NAME}! Minha heroína!`;
  if (p === 'rabugento') return a < 40 ? 'Hmpf.' : `${TIME_GREET(h)}.`;
  if (p === 'timido') return '...o-olá.';
  if (p === 'festeiro') return 'Ei! Bora pra taverna mais tarde?';
  return `${TIME_GREET(h)}, ${PLAYER_NAME}!`;
}
export const PROFESSION_TALK = {
  ferreiro: ['O aço de Pedravale é o melhor da região. Traga-me minério e verá.', 'Cuidado com essa lâmina — uma espada mal cuidada te trai na hora errada.'],
  comerciante: ['Tenho os melhores preços desta margem do rio!', 'Se encontrar ervas ou cogumelos raros, eu compro.'],
  agricultor: ['Os campos precisam de chuva, mas não de tempestade.', 'Rabanete bom é aquele que resiste ao puxão!'],
  guarda: ['Fique na estrada à noite. Os esporos gostam do escuro.', 'Patrulha tranquila hoje. Graças a Santa Aurora.'],
  cozinheiro: ['Ervas-lúmen deixam o ensopado com um brilho especial.', 'Com fome? A taverna serve até tarde.'],
  pescador: ['Os peixes andam ariscos desde que a floresta adoeceu.', 'O segredo é a paciência. E uma boa isca.'],
  artesao: ['Madeira da serraria, tecidos da Lia... tudo feito à mão.', 'Um bom trabalho leva tempo.'],
  estalajadeiro: ['Quarto, comida e histórias — temos de tudo!', 'Viajantes falam de templos dourados ao sudoeste.'],
  moleiro: ['O moinho não para enquanto o vento soprar.', 'Farinha fresca toda manhã!'],
  sacerdote: ['Santa Aurora protege quem caminha na luz.', 'A capela está sempre aberta aos cansados.'],
  lider: ['Pedravale precisa de gente corajosa.', 'Cada habitante conta. Inclusive você.'],
  cavaleiro: ['O Forte de Rocha-Alta guarda a estrada leste.', 'Treino todos os dias. O inimigo também.'],
  eremita: ['A floresta fala, se você souber ouvir.', 'Cogumelos ametista guardam a memória da luz.'],
  monge: ['A calma é a lâmina mais afiada.', 'O pagode guarda cinco luas — uma para cada virtude.'],
  samurai: ['Honra antes de tudo.', 'Venha ao dojo se quiser aprender a se defender.'],
  jp_comerciante: ['Doces, tecidos, chá... Hanamori tem de tudo!', 'Moedas do oeste são bem-vindas aqui.'],
  jp_artesao: ['Cada peça de cerâmica conta uma história.', 'A ponte vermelha foi pintada pelo meu avô.'],
  jp_estalajadeiro: ['Descanse na pousada, viajante.', 'O chá de hoje é de flor de cerejeira.'],
  jp_cozinheiro: ['O caldo ferve há doze horas!', 'Lámen quente cura qualquer tristeza.'],
  jardineiro: ['O jardim zen é varrido toda manhã.', 'As carpas sabem quando vai chover.'],
  jp_pescador: ['As carpas do jardim não são para pescar!', 'O rio do sul tem peixes enormes.'],
  explorador: ['A selva cobra caro de quem não presta atenção.', 'O ídolo dourado... dizem que está amaldiçoado.']
};
export const RUMORS = [
  'Dizem que há um bosque secreto a leste do lago da floresta, onde cogumelos brilham em círculo.',
  'Uma gruta nas montanhas a oeste guarda um baú esquecido.',
  'A Cachoeira do Véu, ao norte, é linda ao amanhecer.',
  'O Forte de Rocha-Alta treina guardas a leste da vila.',
  'Hanamori, a cidade das cerejeiras, fica depois do forte, seguindo a estrada leste.',
  'No sudoeste, além do Lago Espelhado, começa a Selva de Itzaru.'
];
