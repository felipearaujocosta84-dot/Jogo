/* Gera js/data/world-women.js — banco de dados do futebol FEMININO (mesma estrutura de FC.WORLD_REAL).
   Uso: node tools/gerar-mundo-feminino.js
   Fontes (pesquisadas em 30/11/2026):
   - Barclays WSL 2026-27, Liga F 2026-27, Google Pixel Frauen-Bundesliga 2026-27 e Arkema Première Ligue 2026-27 (Wikipedia / FFF)
   - Serie A Women Athora 2026-27 (calendário oficial), NWSL 2026 (16 clubes, com Boston Legacy e Denver Summit)
   - Brasileirão Feminino A1 2027 (20 clubes: 16 que ficaram + Vasco, Atlético-PI, Minas Brasília e Itabirito; CBF/Agência Brasil)
   - Liga MX Femenil Apertura 2026 (18 clubes; Atlante no lugar do Mazatlán)
   - UEFA Women's Champions League 2026-27 (18 clubes da fase de liga, UEFA.com)
   - CONMEBOL Libertadores Femenina 2026 (16 clubes, Quito)
   - Ranking FIFA feminino (lista de jun/2026 publicada pela FA; posições depois da 30ª são estimativas)
   Cores e estádios: cores tradicionais dos clubes (sem desenhos oficiais); estádio só quando conhecido.
   Ordem da "última tabela": real quando conhecida (Brasil 2026), senão uma ordem estimada pela força recente. */
'use strict';
const fs = require('fs');
const path = require('path');
global.window = global; global.FC = {};
require(path.join(__dirname, '..', 'js', 'data', 'world-real.js'));
const MEN = FC.WORLD_REAL;

// ---------- seleções: força pelo ranking FIFA feminino ----------
const RANK = {
  ESP: 1, USA: 2, GER: 3, ENG: 4, SWE: 5, BRA: 6, JPN: 7, FRA: 8, CAN: 9, NED: 11, ITA: 12, DEN: 13, NOR: 14, AUS: 15,
  ISL: 16, CHN: 17, BEL: 18, COL: 19, AUT: 20, KOR: 21, POR: 22, SUI: 23, FIN: 24, SCO: 25, IRL: 26, POL: 27, MEX: 29, ARG: 30,
  // a partir daqui: estimativas
  WAL: 31, CZE: 32, NZL: 33, UKR: 35, NGA: 36, VIE: 37, SRB: 38, CRC: 39, CHI: 40, JAM: 41, SVN: 42, NIR: 43, HUN: 44, THA: 45,
  TUR: 46, SVK: 47, ROU: 48, CRO: 49, PAR: 50, UZB: 51, RSA: 52, VEN: 53, PAN: 54, MAR: 56, HAI: 57, CMR: 58, ECU: 60, GRE: 61,
  CIV: 62, URU: 63, ZAM: 64, PER: 66, BIH: 67, GHA: 68, IRN: 69, ISR: 70, ALG: 71, JOR: 72, ALB: 74, BUL: 75, GUA: 77, TUN: 78,
  MLI: 80, EQG: 82, HON: 84, SEN: 85, MNE: 86, KOS: 90, MAS: 92, SLV: 93, EGY: 98, IND: 65, IDN: 104, BHR: 105, BOL: 107,
  CPV: 110, COD: 111, LUX: 113, UAE: 116, TJK: 117, GEO: 118, MKD: 120, KGZ: 121, UGA: 122, ZIM: 123, GUI: 124, TAN: 125,
  LBN: 126, BFA: 130, GAB: 131, ANG: 132, KEN: 135, PLE: 136, MOZ: 140, BEN: 141, SYR: 145, IRQ: 150, QAT: 152, KSA: 160,
  OMA: 162, KUW: 170, COM: 171, SDN: 175, MTN: 180
};
const strOf = (r) => Math.round(r <= 30 ? 91 - 0.55 * (r - 1) : Math.max(44, 75 - 0.24 * (r - 30)));
const nations = {};
for (const k in MEN.nations) {
  const n = MEN.nations[k].slice();
  n[4] = strOf(RANK[k] || 100);
  nations[k] = n;
}
// seleções que só existem no futebol feminino de alto nível (não estavam na base masculina)
const extraNations = { PHI: ['Filipinas', 'zh', '#0038a8', '#ffffff', 'AFC'], TPE: ['China Taipé', 'zh', '#0b3a8f', '#ffffff', 'AFC'],
  PRK: ['Coreia do Norte', 'ko', '#ed1c27', '#ffffff', 'AFC'], MWI: ['Malawi', 'wa', '#ce1126', '#000000', 'CAF'] };
const extraRank = { PHI: 39, TPE: 42, PRK: 10, MWI: 70 };
for (const k in extraNations) { const e = extraNations[k]; nations[k] = [e[0], e[1], e[2], e[3], strOf(extraRank[k]), e[4]]; }

// ---------- clubes ----------
const clubs = {};
const leagues = [];
const lastTables = {};
// [id, nome completo, nome curto, sigla, cidade, estádio|null, cor1|null, cor2|null]
function league(def, rows) {
  const ids = [];
  for (const r of rows) {
    const [id, name, short, abbr, city, stadium, c1, c2, country] = r;
    const d = { name, dataName: name, short, abbr, country: country || def.country, league: def.id, city: city || '' };
    if (stadium) d.stadium = stadium;
    if (c1) d.colors = [c1, c2 || '#ffffff'];
    clubs[id] = d; ids.push(id);
  }
  leagues.push(Object.assign({ tier: 1, up: 0, down: 0, upper: null, lower: null }, def, { clubs: ids }));
  lastTables[def.id] = { season: def.prev || 'estimada', order: ids.slice() };
}

league({ id: 'ENG1W', code: 'en.w1', name: 'Barclays Women\'s Super League', country: 'ENG', season: '2026-27', prev: '2025-26 (ordem estimada; Manchester City campeão)', strength: 0.95, wealth: 1.0 }, [
  ['wen-man-city', 'Manchester City Women', 'Manchester City', 'MCI', 'Manchester', 'Academy Stadium', '#6cabdd', '#ffffff'],
  ['wen-chelsea', 'Chelsea FC Women', 'Chelsea', 'CHE', 'Londres', 'Stamford Bridge', '#034694', '#ffffff'],
  ['wen-arsenal', 'Arsenal Women', 'Arsenal', 'ARS', 'Londres', 'Emirates Stadium', '#c8102e', '#ffffff'],
  ['wen-man-united', 'Manchester United Women', 'Manchester United', 'MUN', 'Leigh', 'Leigh Sports Village', '#da291c', '#ffffff'],
  ['wen-aston-villa', 'Aston Villa Women', 'Aston Villa', 'AVL', 'Birmingham', 'Villa Park', '#670e36', '#95bfe5'],
  ['wen-brighton', 'Brighton & Hove Albion Women', 'Brighton', 'BHA', 'Crawley', 'Broadfield Stadium', '#0057b8', '#ffffff'],
  ['wen-london-city', 'London City Lionesses', 'London City', 'LCL', 'Bromley', 'Hayes Lane', null, null],
  ['wen-tottenham', 'Tottenham Hotspur Women', 'Tottenham', 'TOT', 'Leyton', 'Brisbane Road', '#ffffff', '#132257'],
  ['wen-liverpool', 'Liverpool FC Women', 'Liverpool', 'LIV', 'St Helens', 'BrewDog Stadium', '#c8102e', '#ffffff'],
  ['wen-everton', 'Everton Women', 'Everton', 'EVE', 'Liverpool', 'Goodison Park', '#003399', '#ffffff'],
  ['wen-west-ham', 'West Ham United Women', 'West Ham', 'WHU', 'Dagenham', 'Victoria Road', '#7a263a', '#1bb1e7'],
  ['wen-birmingham', 'Birmingham City Women', 'Birmingham City', 'BIR', 'Birmingham', 'St Andrew\'s', '#0000ff', '#ffffff'],
  ['wen-crystal-palace', 'Crystal Palace Women', 'Crystal Palace', 'CRY', 'Sutton', 'Gander Green Lane', '#1b458f', '#c4122e'],
  ['wen-charlton', 'Charlton Athletic Women', 'Charlton', 'CHA', 'Londres', 'The Valley', '#d4021d', '#ffffff']
]);

league({ id: 'ESP1W', code: 'es.w1', name: 'Liga F Moeve', country: 'ESP', season: '2026-27', prev: '2025-26 (ordem estimada; Barcelona campeão)', strength: 0.93, wealth: 0.72 }, [
  ['wes-barcelona', 'FC Barcelona Femení', 'Barcelona', 'BAR', 'Sant Joan Despí', 'Estadi Johan Cruyff', '#a50044', '#004d98'],
  ['wes-real-madrid', 'Real Madrid Femenino', 'Real Madrid', 'RMA', 'Madri', 'Estadio Alfredo Di Stéfano', '#ffffff', '#1d1d5c'],
  ['wes-atletico', 'Atlético de Madrid Femenino', 'Atlético de Madrid', 'ATM', 'Madri', null, '#cb3524', '#ffffff'],
  ['wes-real-sociedad', 'Real Sociedad Femenino', 'Real Sociedad', 'RSO', 'San Sebastián', 'Instalaciones de Zubieta', '#0067b1', '#ffffff'],
  ['wes-athletic', 'Athletic Club Femenino', 'Athletic Club', 'ATH', 'Bilbao', 'Instalaciones de Lezama', '#ee2523', '#ffffff'],
  ['wes-madrid-cff', 'Madrid CFF', 'Madrid CFF', 'MCF', 'Madri', null, null, null],
  ['wes-sevilla', 'Sevilla FC Femenino', 'Sevilla', 'SEV', 'Sevilha', null, '#ffffff', '#d4021d'],
  ['wes-tenerife', 'Costa Adeje Tenerife', 'Tenerife', 'TEN', 'Tenerife', null, '#ffffff', '#1d4fa0'],
  ['wes-granada', 'Granada CF Femenino', 'Granada', 'GRA', 'Granada', null, '#c8102e', '#ffffff'],
  ['wes-deportivo', 'Deportivo Abanca', 'Deportivo', 'DEP', 'A Coruña', null, '#1c4c96', '#ffffff'],
  ['wes-espanyol', 'RCD Espanyol Femenino', 'Espanyol', 'ESP', 'Barcelona', null, '#007fc8', '#ffffff'],
  ['wes-valencia', 'VCF Femenino', 'Valencia', 'VAL', 'Valência', null, '#ffffff', '#111111'],
  ['wes-eibar', 'SD Eibar Femenino', 'Eibar', 'EIB', 'Eibar', null, '#9b1b30', '#1d4fa0'],
  ['wes-badalona', 'Badalona Women', 'Badalona', 'BDN', 'Palamós', 'Palamós Costa Brava', null, null],
  ['wes-logrono', 'DUX Logroño', 'Logroño', 'LOG', 'Logroño', null, null, null],
  ['wes-alaves', 'Deportivo Alavés Gloriosas', 'Alavés', 'ALA', 'Vitoria-Gasteiz', null, '#1d4fa0', '#ffffff']
]);

league({ id: 'GER1W', code: 'de.w1', name: 'Google Pixel Frauen-Bundesliga', country: 'GER', season: '2026-27', prev: '2025-26 (ordem estimada; Bayern campeão)', strength: 0.91, wealth: 0.66 }, [
  ['wde-bayern', 'FC Bayern München Frauen', 'Bayern München', 'FCB', 'Munique', 'FC Bayern Campus', '#dc052d', '#ffffff'],
  ['wde-wolfsburg', 'VfL Wolfsburg Frauen', 'Wolfsburg', 'WOB', 'Wolfsburg', 'AOK Stadion', '#65b32e', '#ffffff'],
  ['wde-frankfurt', 'Eintracht Frankfurt Frauen', 'Eintracht Frankfurt', 'SGE', 'Frankfurt', 'Stadion am Brentanobad', '#e1000f', '#111111'],
  ['wde-hoffenheim', 'TSG Hoffenheim Frauen', 'Hoffenheim', 'TSG', 'Hoffenheim', 'Dietmar-Hopp-Stadion', '#1961b5', '#ffffff'],
  ['wde-leverkusen', 'Bayer 04 Leverkusen Frauen', 'Leverkusen', 'B04', 'Leverkusen', 'Ulrich-Haberland-Stadion', '#e32221', '#111111'],
  ['wde-freiburg', 'SC Freiburg Frauen', 'Freiburg', 'SCF', 'Freiburg', 'Dreisamstadion', '#e2001a', '#111111'],
  ['wde-bremen', 'SV Werder Bremen Frauen', 'Werder Bremen', 'SVW', 'Bremen', 'Weserstadion Platz 11', '#1d9053', '#ffffff'],
  ['wde-leipzig', 'RB Leipzig Frauen', 'RB Leipzig', 'RBL', 'Leipzig', 'Sportanlage Gontardweg', '#ffffff', '#dd0741'],
  ['wde-koln', '1. FC Köln Frauen', 'Köln', 'KOE', 'Colônia', 'Franz-Kremer-Stadion', '#ffffff', '#ed1c24'],
  ['wde-hamburg', 'Hamburger SV Frauen', 'Hamburger SV', 'HSV', 'Hamburgo', 'Volksparkstadion', '#ffffff', '#0a3f86'],
  ['wde-union', '1. FC Union Berlin Frauen', 'Union Berlin', 'FCU', 'Berlim', 'Stadion An der Alten Försterei', '#eb1923', '#ffffff'],
  ['wde-nurnberg', '1. FC Nürnberg Frauen', 'Nürnberg', 'FCN', 'Nuremberg', 'Max-Morlock-Stadion', '#ad1732', '#111111'],
  ['wde-stuttgart', 'VfB Stuttgart Frauen', 'Stuttgart', 'VFB', 'Stuttgart', 'Gazi-Stadion auf der Waldau', '#ffffff', '#e32219'],
  ['wde-mainz', '1. FSV Mainz 05 Frauen', 'Mainz 05', 'M05', 'Mainz', 'Bruchwegstadion', '#c3141e', '#ffffff']
]);

league({ id: 'FRA1W', code: 'fr.w1', name: 'Arkema Première Ligue', country: 'FRA', season: '2026-27', prev: '2025-26 (ordem estimada; OL Lyonnes campeão, Paris FC vice)', strength: 0.89, wealth: 0.55 }, [
  ['wfr-ol-lyonnes', 'OL Lyonnes', 'OL Lyonnes', 'OLL', 'Lyon', 'Groupama OL Training Center', '#ffffff', '#1d3f8f'],
  ['wfr-paris-fc', 'Paris FC Féminines', 'Paris FC', 'PFC', 'Paris', null, '#1d3f8f', '#ffffff'],
  ['wfr-psg', 'Paris Saint-Germain Féminines', 'Paris Saint-Germain', 'PSG', 'Paris', 'Campus PSG', '#004170', '#da291c'],
  ['wfr-fleury', 'FC Fleury 91', 'Fleury', 'FLE', 'Fleury-Mérogis', null, null, null],
  ['wfr-nantes', 'FC Nantes Féminines', 'Nantes', 'NAN', 'Nantes', null, '#fce300', '#00843d'],
  ['wfr-montpellier', 'Montpellier HSC Féminines', 'Montpellier', 'MHS', 'Montpellier', null, '#ff7f00', '#1d3f8f'],
  ['wfr-marseille', 'Olympique de Marseille Féminines', 'Marseille', 'OM', 'Marselha', null, '#ffffff', '#2faee0'],
  ['wfr-le-havre', 'Havre AC Féminines', 'Le Havre', 'HAC', 'Le Havre', null, '#7cc4f2', '#0b2a5b'],
  ['wfr-strasbourg', 'RC Strasbourg Alsace Féminines', 'Strasbourg', 'RCS', 'Estrasburgo', null, '#009fe3', '#ffffff'],
  ['wfr-toulouse', 'Toulouse FC Féminines', 'Toulouse', 'TFC', 'Toulouse', null, '#5b2c83', '#ffffff'],
  ['wfr-saint-malo', 'US Saint-Malo', 'Saint-Malo', 'USM', 'Saint-Malo', null, null, null],
  ['wfr-lens', 'RC Lens Féminines', 'Lens', 'RCL', 'Lens', null, '#ffd700', '#e2001a']
]);

league({ id: 'ITA1W', code: 'it.w1', name: 'Serie A Women Athora', country: 'ITA', season: '2026-27', prev: '2025-26 (ordem estimada; Roma campeã, Inter vice)', strength: 0.86, wealth: 0.5 }, [
  ['wit-roma', 'AS Roma Women', 'Roma', 'ROM', 'Roma', 'Stadio Tre Fontane', '#8e1f2f', '#f0bc42'],
  ['wit-inter', 'FC Internazionale Women', 'Inter', 'INT', 'Milão', 'Arena Civica Gianni Brera', '#0068a8', '#111111'],
  ['wit-juventus', 'Juventus Women', 'Juventus', 'JUV', 'Turim', null, '#ffffff', '#111111'],
  ['wit-fiorentina', 'ACF Fiorentina Femminile', 'Fiorentina', 'FIO', 'Florença', null, '#5b2c83', '#ffffff'],
  ['wit-milan', 'AC Milan Women', 'Milan', 'MIL', 'Milão', 'Vismara PUMA House of Football', '#fb090b', '#111111'],
  ['wit-lazio', 'SS Lazio Women', 'Lazio', 'LAZ', 'Roma', null, '#87d8f7', '#ffffff'],
  ['wit-sassuolo', 'US Sassuolo Femminile', 'Sassuolo', 'SAS', 'Sassuolo', null, '#00a752', '#111111'],
  ['wit-napoli', 'Napoli Women', 'Napoli', 'NAP', 'Nápoles', null, '#12a0d7', '#ffffff'],
  ['wit-como-women', 'Como Women', 'Como Women', 'COW', 'Como', null, '#ffffff', '#1d4fa0'],
  ['wit-como-1907', 'Como 1907 Women', 'Como 1907', 'COM', 'Como', null, '#1d3f8f', '#ffffff'],
  ['wit-parma', 'Parma Calcio Women', 'Parma', 'PAR', 'Parma', null, '#ffd200', '#1b2f7a'],
  ['wit-ternana', 'Ternana Women', 'Ternana', 'TER', 'Terni', null, '#e30613', '#00843d']
]);

league({ id: 'BRA1W', code: 'br.w1', name: 'Brasileirão Feminino A1', country: 'BRA', season: '2027', prev: '2026 (tabela real da 1ª fase; São Paulo campeão, Corinthians vice)', strength: 0.82, wealth: 0.3 }, [
  ['wbr-sao-paulo', 'São Paulo FC', 'São Paulo', 'SAO', 'São Paulo', 'Estádio Marcelo Portugal Gouvêa', '#ffffff', '#c8102e'],
  ['wbr-corinthians', 'SC Corinthians Paulista', 'Corinthians', 'COR', 'São Paulo', 'Parque São Jorge', '#ffffff', '#111111'],
  ['wbr-palmeiras', 'SE Palmeiras', 'Palmeiras', 'PAL', 'São Paulo', null, '#006437', '#ffffff'],
  ['wbr-ferroviaria', 'Associação Ferroviária de Esportes', 'Ferroviária', 'FER', 'Araraquara', 'Arena da Fonte Luminosa', '#7b1b28', '#ffffff'],
  ['wbr-flamengo', 'CR Flamengo', 'Flamengo', 'FLA', 'Rio de Janeiro', null, '#c8102e', '#111111'],
  ['wbr-bahia', 'EC Bahia', 'Bahia', 'BAH', 'Salvador', null, '#ffffff', '#0047ab'],
  ['wbr-cruzeiro', 'Cruzeiro EC', 'Cruzeiro', 'CRU', 'Belo Horizonte', null, '#0047ab', '#ffffff'],
  ['wbr-gremio', 'Grêmio FBPA', 'Grêmio', 'GRE', 'Porto Alegre', null, '#0d80bf', '#111111'],
  ['wbr-internacional', 'SC Internacional', 'Internacional', 'INT', 'Porto Alegre', null, '#e2001a', '#ffffff'],
  ['wbr-bragantino', 'Red Bull Bragantino', 'RB Bragantino', 'RBB', 'Bragança Paulista', null, '#ffffff', '#e30613'],
  ['wbr-fluminense', 'Fluminense FC', 'Fluminense', 'FLU', 'Rio de Janeiro', null, '#870a28', '#00613c'],
  ['wbr-santos', 'Santos FC', 'Santos', 'SAN', 'Santos', null, '#ffffff', '#111111'],
  ['wbr-atletico-mg', 'Clube Atlético Mineiro', 'Atlético-MG', 'CAM', 'Belo Horizonte', null, '#111111', '#ffffff'],
  ['wbr-mixto', 'Mixto EC', 'Mixto', 'MIX', 'Cuiabá', null, '#111111', '#ffffff'],
  ['wbr-juventude', 'EC Juventude', 'Juventude', 'JUV', 'Caxias do Sul', null, '#00843d', '#ffffff'],
  ['wbr-america-mg', 'América FC (MG)', 'América-MG', 'AME', 'Belo Horizonte', null, '#00843d', '#111111'],
  // promovidos da Série A2 2026
  ['wbr-vasco', 'CR Vasco da Gama', 'Vasco', 'VAS', 'Rio de Janeiro', 'São Januário', '#ffffff', '#111111'],
  ['wbr-itabirito', 'Itabirito FC', 'Itabirito', 'ITA', 'Itabirito', null, null, null],
  ['wbr-minas-brasilia', 'Minas Brasília', 'Minas Brasília', 'MBR', 'Brasília', null, null, null],
  ['wbr-atletico-pi', 'Atlético Piauiense', 'Atlético-PI', 'API', 'Teresina', 'Lindolfo Monteiro', null, null]
]);

league({ id: 'USA1W', code: 'us.w1', name: 'NWSL', country: 'USA', season: '2026', prev: '2025 (ordem estimada; Gotham campeão)', strength: 0.9, wealth: 0.8 }, [
  ['wus-kc-current', 'Kansas City Current', 'KC Current', 'KCC', 'Kansas City', 'CPKC Stadium', '#cf3339', '#62cbc9'],
  ['wus-washington-spirit', 'Washington Spirit', 'Washington Spirit', 'WAS', 'Washington', 'Audi Field', '#111111', '#d22e3a'],
  ['wus-orlando-pride', 'Orlando Pride', 'Orlando Pride', 'ORL', 'Orlando', 'Inter&Co Stadium', '#633492', '#ffffff'],
  ['wus-gotham', 'Gotham FC', 'Gotham FC', 'GOT', 'Harrison', 'Sports Illustrated Stadium', '#111111', '#a8d8ea'],
  ['wus-portland-thorns', 'Portland Thorns FC', 'Portland Thorns', 'POR', 'Portland', 'Providence Park', '#9b1b30', '#111111'],
  ['wus-san-diego-wave', 'San Diego Wave FC', 'San Diego Wave', 'SDW', 'San Diego', 'Snapdragon Stadium', '#032e62', '#21c6d9'],
  ['wus-seattle-reign', 'Seattle Reign FC', 'Seattle Reign', 'SEA', 'Seattle', 'Lumen Field', '#002244', '#ffd100'],
  ['wus-racing-louisville', 'Racing Louisville FC', 'Racing Louisville', 'LOU', 'Louisville', 'Lynn Family Stadium', '#c5b4e3', '#14002f'],
  ['wus-nc-courage', 'North Carolina Courage', 'NC Courage', 'NCC', 'Cary', 'WakeMed Soccer Park', '#ab0033', '#00205b'],
  ['wus-angel-city', 'Angel City FC', 'Angel City', 'ACFC', 'Los Angeles', 'BMO Stadium', '#111111', '#ec6c72'],
  ['wus-houston-dash', 'Houston Dash', 'Houston Dash', 'HOU', 'Houston', 'Shell Energy Stadium', '#ff6b00', '#8ab7e9'],
  ['wus-bay-fc', 'Bay FC', 'Bay FC', 'BAY', 'San José', 'PayPal Park', '#111111', '#e1251b'],
  ['wus-chicago-stars', 'Chicago Stars FC', 'Chicago Stars', 'CHI', 'Chicago', 'SeatGeek Stadium', '#41b6e6', '#c8102e'],
  ['wus-utah-royals', 'Utah Royals FC', 'Utah Royals', 'UTA', 'Sandy', 'America First Field', '#fdb71a', '#1d3f8f'],
  ['wus-boston-legacy', 'Boston Legacy FC', 'Boston Legacy', 'BOS', 'Boston', null, null, null],
  ['wus-denver-summit', 'Denver Summit FC', 'Denver Summit', 'DEN', 'Denver', null, null, null]
]);

league({ id: 'MEX1W', code: 'mx.w1', name: 'Liga Femenil BBVA (Liga MX Femenil)', country: 'MEX', season: '2026-27', prev: 'ordem estimada', strength: 0.8, wealth: 0.45 }, [
  ['wmx-tigres', 'Tigres UANL Femenil', 'Tigres', 'TIG', 'Monterrey', 'Estadio Universitario', '#fdb913', '#00427a'],
  ['wmx-america', 'Club América Femenil', 'América', 'AME', 'Cidade do México', null, '#ffd500', '#002b5c'],
  ['wmx-monterrey', 'Rayadas de Monterrey', 'Monterrey', 'MTY', 'Monterrey', null, '#00205b', '#ffffff'],
  ['wmx-pachuca', 'Pachuca Femenil', 'Pachuca', 'PAC', 'Pachuca', 'Estadio Hidalgo', '#002b5c', '#ffffff'],
  ['wmx-toluca', 'Toluca Femenil', 'Toluca', 'TOL', 'Toluca', null, '#d71920', '#ffffff'],
  ['wmx-guadalajara', 'Chivas Femenil', 'Guadalajara', 'GDL', 'Guadalajara', null, '#c8102e', '#ffffff'],
  ['wmx-cruz-azul', 'Cruz Azul Femenil', 'Cruz Azul', 'CAZ', 'Cidade do México', null, '#0047ab', '#ffffff'],
  ['wmx-pumas', 'Pumas UNAM Femenil', 'Pumas', 'PUM', 'Cidade do México', null, '#0b2a5b', '#c59d4f'],
  ['wmx-atlas', 'Atlas Femenil', 'Atlas', 'ATS', 'Guadalajara', null, '#c8102e', '#111111'],
  ['wmx-santos-laguna', 'Santos Laguna Femenil', 'Santos Laguna', 'SAN', 'Torreón', null, '#00843d', '#ffffff'],
  ['wmx-leon', 'Club León Femenil', 'León', 'LEO', 'León', null, '#046a38', '#ffffff'],
  ['wmx-tijuana', 'Xolos de Tijuana Femenil', 'Tijuana', 'TIJ', 'Tijuana', null, '#c8102e', '#111111'],
  ['wmx-juarez', 'FC Juárez Femenil', 'Juárez', 'JUA', 'Ciudad Juárez', null, null, null],
  ['wmx-necaxa', 'Necaxa Femenil', 'Necaxa', 'NEC', 'Aguascalientes', null, '#d2001f', '#ffffff'],
  ['wmx-queretaro', 'Querétaro Femenil', 'Querétaro', 'QRO', 'Querétaro', null, '#002b7f', '#111111'],
  ['wmx-puebla', 'Puebla Femenil', 'Puebla', 'PUE', 'Puebla', null, '#ffffff', '#003da5'],
  ['wmx-san-luis', 'Atlético San Luis Femenil', 'Atlético San Luis', 'ASL', 'San Luis Potosí', null, '#d2001f', '#ffffff'],
  ['wmx-atlante', 'Atlante Femenil', 'Atlante', 'ATL', 'Cidade do México', null, '#c8102e', '#1d3f8f']
]);

// clubes de países sem liga simulada (participam das copas continentais; não têm campeonato próprio no jogo)
league({ id: 'EURW', code: 'eu.w', name: 'Europa — clubes convidados', country: 'SWE', tier: 0, noLeague: true, season: '2026-27', strength: 0.82, wealth: 0.35 }, [
  ['wse-hacken', 'BK Häcken', 'Häcken', 'HAC', 'Gotemburgo', 'Bravida Arena', '#ffd700', '#111111', 'SWE'],
  ['wse-rosengard', 'FC Rosengård', 'Rosengård', 'ROS', 'Malmö', null, '#00a3e0', '#ffffff', 'SWE'],
  ['wpt-benfica', 'SL Benfica', 'Benfica', 'SLB', 'Lisboa', null, '#e20e0e', '#ffffff', 'POR'],
  ['wpt-sporting', 'Sporting CP', 'Sporting', 'SCP', 'Lisboa', null, '#008057', '#ffffff', 'POR'],
  ['wbe-oh-leuven', 'OH Leuven Women', 'OH Leuven', 'OHL', 'Leuven', null, '#ffffff', '#c8102e', 'BEL'],
  ['wdk-hb-koge', 'HB Køge Women', 'HB Køge', 'HBK', 'Køge', null, '#003da5', '#ffffff', 'DEN'],
  ['wat-austria-wien', 'FK Austria Wien Frauen', 'Austria Wien', 'FAK', 'Viena', null, '#5b2c83', '#ffffff', 'AUT'],
  ['wch-servette', 'Servette FC Chênois Féminin', 'Servette FCCF', 'SFC', 'Genebra', null, '#8e1f2f', '#ffffff', 'SUI'],
  ['wnl-twente', 'FC Twente Vrouwen', 'Twente', 'TWE', 'Enschede', null, '#e30613', '#ffffff', 'NED'],
  ['wnl-ajax', 'Ajax Vrouwen', 'Ajax', 'AJA', 'Amsterdã', null, '#ffffff', '#d2122e', 'NED'],
  ['wno-brann', 'SK Brann Kvinner', 'Brann', 'BRA', 'Bergen', null, '#e30613', '#ffffff', 'NOR'],
  ['wcz-slavia', 'SK Slavia Praha', 'Slavia Praha', 'SLA', 'Praga', null, '#e30613', '#ffffff', 'CZE']
]);
league({ id: 'SAMW', code: 'sa.w', name: 'América do Sul — clubes convidados', country: 'ARG', tier: 0, noLeague: true, season: '2026', strength: 0.66, wealth: 0.15 }, [
  ['war-boca', 'Boca Juniors', 'Boca Juniors', 'BOC', 'Buenos Aires', null, '#003da5', '#ffd100', 'ARG'],
  ['war-belgrano', 'Club Atlético Belgrano', 'Belgrano', 'BEL', 'Córdoba', null, '#7cc4f2', '#ffffff', 'ARG'],
  ['war-river', 'River Plate', 'River Plate', 'RIV', 'Buenos Aires', null, '#ffffff', '#c8102e', 'ARG'],
  ['wco-santa-fe', 'Independiente Santa Fe', 'Santa Fe', 'SFE', 'Bogotá', null, '#c8102e', '#ffffff', 'COL'],
  ['wco-cali', 'Deportivo Cali', 'Deportivo Cali', 'CAL', 'Cali', null, '#00843d', '#ffffff', 'COL'],
  ['wcl-colo-colo', 'Colo-Colo', 'Colo-Colo', 'CCO', 'Santiago', null, '#ffffff', '#111111', 'CHI'],
  ['wcl-u-chile', 'Universidad de Chile', 'U de Chile', 'UCH', 'Santiago', null, '#0033a0', '#c8102e', 'CHI'],
  ['wec-dragonas', 'Dragonas IDV', 'Dragonas IDV', 'IDV', 'Sangolquí', null, '#111111', '#0047ab', 'ECU'],
  ['wec-ldu', 'Liga de Quito (Guerreras Albas)', 'LDU Quito', 'LDU', 'Quito', null, '#ffffff', '#c8102e', 'ECU'],
  ['wpy-olimpia', 'Club Olimpia', 'Olimpia', 'OLI', 'Assunção', null, '#ffffff', '#111111', 'PAR'],
  ['wpy-libertad', 'Club Libertad', 'Libertad', 'LIB', 'Assunção', null, '#ffffff', '#111111', 'PAR'],
  ['wuy-nacional', 'Club Nacional de Football', 'Nacional', 'NAC', 'Montevidéu', null, '#ffffff', '#1d3f8f', 'URU'],
  ['wpe-universitario', 'Universitario de Deportes', 'Universitario', 'UNI', 'Lima', null, '#f5e6c8', '#9b1b30', 'PER'],
  ['wbo-bolivar', 'Club Bolívar', 'Bolívar', 'BOL', 'La Paz', null, '#7cc4f2', '#ffffff', 'BOL'],
  ['wve-caracas', 'Caracas FC', 'Caracas', 'CAR', 'Caracas', null, '#c8102e', '#ffffff', 'VEN']
]);

const countries = {};
for (const L of leagues) for (const id of L.clubs) { const c = clubs[id].country; if (!countries[c] && MEN.countries[c]) countries[c] = MEN.countries[c]; }
for (const c of ['SWE', 'POR', 'BEL', 'DEN', 'AUT', 'SUI', 'NED', 'NOR', 'CZE', 'ARG', 'COL', 'CHI', 'ECU', 'PAR', 'URU', 'PER', 'BOL', 'VEN']) {
  if (!countries[c] && nations[c]) countries[c] = { name: nations[c][0], conf: nations[c][5], fed: '—', cont: MEN.confederations[nations[c][5]][1] };
}

// participantes reais das copas continentais na temporada inicial
const initial = {
  ucl: ['wes-barcelona', 'wfr-ol-lyonnes', 'wen-chelsea', 'wde-bayern', 'wen-arsenal', 'wfr-psg', 'wes-real-madrid', 'wit-juventus', 'wse-hacken',
    'wit-roma', 'wpt-benfica', 'wfr-paris-fc', 'wen-man-city', 'wbe-oh-leuven', 'wdk-hb-koge', 'wat-austria-wien', 'wit-inter', 'wch-servette'],
  lib: ['wbr-corinthians', 'wcl-colo-colo', 'wve-caracas', 'wco-cali', 'wec-dragonas', 'war-belgrano', 'wpe-universitario', 'wbr-palmeiras',
    'wbr-cruzeiro', 'wec-ldu', 'wbo-bolivar', 'wpy-olimpia', 'wco-santa-fe', 'wpy-libertad', 'wuy-nacional', 'wcl-u-chile']
};

const out = {
  source: 'Futebol feminino — clubes e ligas reais das temporadas 2026/2027 (Wikipedia, UEFA, CONMEBOL, CBF, FFF, DFB, ligas oficiais). Elencos são fictícios.',
  generated: '2026-11-30', women: true,
  countries, leagues, clubs, lastTables, nations, confederations: MEN.confederations, continents: MEN.continents, initial
};
const file = path.join(__dirname, '..', 'js', 'data', 'world-women.js');
fs.writeFileSync(file, '/* FOOTBALL CAREER 3D - banco de dados do futebol FEMININO (gerado por tools/gerar-mundo-feminino.js; edite o gerador).\n' +
  '   Substitui o banco masculino (js/data/world-real.js continua no projeto só como cópia de segurança e não é carregado). */\n' +
  '(function (FC) {\n  FC.WORLD_REAL = ' + JSON.stringify(out) + ';\n  FC.WORLD_WOMEN = FC.WORLD_REAL;\n})(window.FC = window.FC || {});\n');
console.log('ok', leagues.length, 'ligas', Object.keys(clubs).length, 'clubes', Object.keys(nations).length, 'seleções', fs.statSync(file).size, 'bytes');
