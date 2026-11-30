/* FOOTBALL CAREER 3D - nacionalidades e nomes fictícios (editável)
   Jogo de futebol feminino: os prenomes são femininos. Os nomes são combinações aleatórias de nomes comuns;
   não representam jogadoras reais. */
(function (FC) {
  'use strict';

  // código: [nome em português, conjunto de nomes, cor da camisa, cor do calção, força média da seleção (0-100)]
  FC.NATIONS = {
    BRA: ['Brasil', 'br', '#f7d116', '#1d4fa0', 86],
    ARG: ['Argentina', 'es', '#7cc4f2', '#111111', 86],
    FRA: ['França', 'fr', '#1f3f8f', '#ffffff', 87],
    ENG: ['Inglaterra', 'en', '#ffffff', '#1b2a5c', 85],
    ESP: ['Espanha', 'es', '#c8102e', '#1b2a5c', 85],
    GER: ['Alemanha', 'de', '#ffffff', '#111111', 84],
    POR: ['Portugal', 'pt', '#9e1b32', '#0f6b3a', 84],
    NED: ['Holanda', 'nl', '#f36c21', '#ffffff', 82],
    ITA: ['Itália', 'it', '#1f5fbf', '#ffffff', 82],
    BEL: ['Bélgica', 'fr', '#c8102e', '#111111', 80],
    CRO: ['Croácia', 'hr', '#e8e8e8', '#1f3f8f', 79],
    URU: ['Uruguai', 'es', '#6cb4ee', '#111111', 79],
    COL: ['Colômbia', 'es', '#fcd116', '#1d3f8f', 78],
    MAR: ['Marrocos', 'ar', '#c1272d', '#0f6b3a', 78],
    MEX: ['México', 'es', '#0f6b3a', '#ffffff', 76],
    USA: ['Estados Unidos', 'en', '#ffffff', '#1b2a5c', 76],
    JPN: ['Japão', 'ja', '#1b2f7a', '#ffffff', 76],
    SEN: ['Senegal', 'wa', '#ffffff', '#0f8a3c', 75],
    CHI: ['Chile', 'es', '#d52b1e', '#1f3f8f', 72],
    NGA: ['Nigéria', 'wa', '#0f8a3c', '#ffffff', 73],
    KSA: ['Arábia Saudita', 'ar', '#ffffff', '#0f6b3a', 70],
    PAR: ['Paraguai', 'es', '#d52b1e', '#1f3f8f', 71]
  };

  FC.NAME_SETS = {
    br: {
      first: ['Ana', 'Beatriz', 'Larissa', 'Gabriela', 'Júlia', 'Mariana', 'Letícia', 'Camila', 'Bruna', 'Fernanda', 'Amanda', 'Isabela', 'Rafaela', 'Thaís', 'Tamires', 'Kerolin', 'Yasmin', 'Giovana', 'Luana', 'Bianca', 'Duda', 'Ludmila', 'Jaqueline', 'Vitória', 'Priscila', 'Raquel', 'Lorena', 'Manuela'],
      last: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Araújo', 'Barbosa', 'Rocha', 'Dias', 'Teixeira', 'Moreira', 'Cardoso', 'Nascimento', 'Freitas', 'Monteiro', 'Mendes', 'Batista', 'Campos', 'Vieira', 'Nogueira']
    },
    pt: {
      first: ['Inês', 'Beatriz', 'Carolina', 'Ana', 'Catarina', 'Mariana', 'Francisca', 'Joana', 'Diana', 'Kika', 'Andreia', 'Dolores', 'Tatiana', 'Matilde', 'Leonor', 'Sofia', 'Marta', 'Rita', 'Lúcia', 'Margarida'],
      last: ['Fernandes', 'Sousa', 'Pinto', 'Lopes', 'Correia', 'Cunha', 'Neves', 'Tavares', 'Matos', 'Antunes', 'Brito', 'Coelho', 'Faria', 'Leite', 'Magalhães', 'Pires', 'Quintas', 'Ramos', 'Seixas', 'Valente', 'Esteves', 'Pacheco']
    },
    en: {
      first: ['Lucy', 'Ella', 'Lauren', 'Georgia', 'Chloe', 'Jess', 'Alex', 'Millie', 'Keira', 'Hannah', 'Grace', 'Lotte', 'Beth', 'Emily', 'Sophie', 'Megan', 'Rachel', 'Jade', 'Mary', 'Niamh', 'Abbie', 'Olivia'],
      last: ['Smith', 'Walker', 'Clarke', 'Turner', 'Hughes', 'Wright', 'Baker', 'Hall', 'Bennett', 'Cooper', 'Mills', 'Harper', 'Fletcher', 'Webb', 'Shaw', 'Holmes', 'Barnes', 'Lambert', 'Doyle', 'Pearce', 'Morgan', 'Reid', 'Ward', 'Price']
    },
    es: {
      first: ['Laia', 'Aitana', 'Alexia', 'Irene', 'Salma', 'Olga', 'Mariona', 'Clàudia', 'Patricia', 'Teresa', 'Lucía', 'Sara', 'Paula', 'Jana', 'Ona', 'Vicky', 'Carla', 'Martina', 'Valentina', 'Camila', 'Daniela', 'Sofía'],
      last: ['García', 'Martínez', 'López', 'Sánchez', 'Romero', 'Torres', 'Díaz', 'Navarro', 'Molina', 'Ortega', 'Herrera', 'Medina', 'Castro', 'Vargas', 'Ruiz', 'Morales', 'Delgado', 'Suárez', 'Ibáñez', 'Rojas', 'Aguirre', 'Benítez', 'Paredes', 'Acosta']
    },
    it: {
      first: ['Martina', 'Giulia', 'Sara', 'Valentina', 'Arianna', 'Cristiana', 'Manuela', 'Elisa', 'Barbara', 'Lisa', 'Chiara', 'Michela', 'Federica', 'Alice', 'Benedetta', 'Giada', 'Aurora', 'Francesca', 'Emma', 'Elena'],
      last: ['Rossi', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa', 'Giordano', 'Rizzo', 'Lombardi', 'Moretti', 'Barbieri', 'Fontana', 'Santoro', 'Mariani', 'Ferri']
    },
    de: {
      first: ['Lena', 'Giulia', 'Klara', 'Lea', 'Sydney', 'Jule', 'Laura', 'Sjoeke', 'Linda', 'Selina', 'Felicitas', 'Sara', 'Alexandra', 'Ann-Katrin', 'Marina', 'Merle', 'Vivien', 'Lina', 'Nicole', 'Janina'],
      last: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Hoffmann', 'Schulz', 'Koch', 'Richter', 'Klein', 'Wolf', 'Neumann', 'Braun', 'Zimmermann', 'Krüger', 'Hartmann', 'Lange', 'Brandt', 'Vogel']
    },
    fr: {
      first: ['Wendie', 'Marie', 'Kadidiatou', 'Grace', 'Sakina', 'Selma', 'Sandie', 'Delphine', 'Clara', 'Élisa', 'Amel', 'Pauline', 'Manon', 'Léa', 'Inès', 'Chloé', 'Maëlle', 'Melvine', 'Kenza', 'Ève'],
      last: ['Martin', 'Bernard', 'Dubois', 'Durand', 'Lefèvre', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Garnier', 'Rousseau', 'Fournier', 'Girard', 'Bonnet', 'Mercier', 'Lambert', 'Faure', 'Chevalier', 'Blanc', 'Perrin', 'Gauthier', 'Masson']
    },
    nl: {
      first: ['Lieke', 'Vivianne', 'Jill', 'Daniëlle', 'Sherida', 'Jackie', 'Esmee', 'Victoria', 'Damaris', 'Lineth', 'Romée', 'Wieke', 'Fenna', 'Kerstin', 'Sanne', 'Lize', 'Marit', 'Femke', 'Iris'],
      last: ['de Jong', 'Jansen', 'de Vries', 'van Dijk', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'de Groot', 'Bos', 'Vos', 'Peters', 'Hendriks', 'van Leeuwen', 'Dekker', 'Brouwer', 'de Wit', 'Dijkstra', 'Kok', 'Verbeek']
    },
    ar: {
      first: ['Ghizlane', 'Fatima', 'Nouhaila', 'Ibtissam', 'Sanaa', 'Rosella', 'Salma', 'Hanane', 'Yasmin', 'Aya', 'Nour', 'Leila', 'Amina', 'Sara', 'Imane', 'Rania', 'Hiba', 'Malak', 'Zineb', 'Farah'],
      last: ['Al-Harbi', 'Al-Qahtani', 'Al-Dossari', 'Al-Shahrani', 'Al-Ghamdi', 'Al-Otaibi', 'Al-Zahrani', 'Benali', 'El Amrani', 'Bennani', 'Ouahbi', 'Tazi', 'Haddad', 'Mansour', 'Saidi', 'Belhaj', 'Rahimi', 'Idrissi', 'Chakir', 'Fassi']
    },
    hr: {
      first: ['Ana', 'Ivana', 'Petra', 'Lucija', 'Marija', 'Katarina', 'Jelena', 'Mia', 'Lea', 'Nika', 'Tena', 'Dora', 'Ema', 'Sara', 'Ivona', 'Maja'],
      last: ['Horvat', 'Kovačević', 'Babić', 'Marić', 'Jurić', 'Novak', 'Knežević', 'Vuković', 'Perić', 'Pavlović', 'Barišić', 'Matić', 'Šarić', 'Lončar', 'Grgić', 'Radić']
    },
    ja: {
      first: ['Yui', 'Hinata', 'Saki', 'Maika', 'Mina', 'Aoba', 'Fuka', 'Riko', 'Momoko', 'Hana', 'Kiko', 'Moeka', 'Yuka', 'Toko', 'Honoka', 'Miyabi'],
      last: ['Tanaka', 'Suzuki', 'Takahashi', 'Watanabe', 'Ito', 'Nakamura', 'Kobayashi', 'Kato', 'Yoshida', 'Yamada', 'Sasaki', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi', 'Mori']
    },
    wa: {
      first: ['Asisat', 'Rasheedat', 'Ajara', 'Michelle', 'Gabrielle', 'Barbra', 'Chiamaka', 'Uchenna', 'Halimatu', 'Esther', 'Grace', 'Racheal', 'Sandrine', 'Ngozi', 'Christabel', 'Ifeoma', 'Aminata', 'Fatou', 'Awa', 'Mariam'],
      last: ['Diop', 'Ndiaye', 'Sarr', 'Fall', 'Gueye', 'Mendy', 'Sow', 'Cissé', 'Okafor', 'Eze', 'Okonkwo', 'Adeyemi', 'Balogun', 'Nwosu', 'Ogunleye', 'Diallo', 'Touré', 'Kouyaté']
    }
  };

  Object.assign(FC.NAME_SETS, {
    tr: { first: ['Ece', 'Zeynep', 'Elif', 'Defne', 'Melike', 'Busem', 'Ebru', 'İpek', 'Kader', 'Didem', 'Selin', 'Yağmur', 'Derya', 'Seda', 'Gamze', 'Sevgi'],
      last: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt'] },
    gr: { first: ['Maria', 'Eleni', 'Katerina', 'Sofia', 'Georgia', 'Anastasia', 'Despoina', 'Vasiliki', 'Christina', 'Athina', 'Ioanna', 'Danai'],
      last: ['Papadopoulos', 'Georgiou', 'Nikolaidis', 'Karagiannis', 'Vlachos', 'Konstantinou', 'Ioannou', 'Dimitriou', 'Pappas', 'Antoniou', 'Makris', 'Theodorou'] },
    ko: { first: ['Ji-so', 'Min-a', 'Ga-eun', 'So-hyun', 'Yu-ri', 'Hye-ri', 'Seo-yeon', 'Ye-eun', 'Su-bin', 'Ji-yun', 'Hee-young', 'Chae-won'],
      last: ['Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang', 'Cho', 'Yoon', 'Jang', 'Lim', 'Han', 'Oh'] },
    zh: { first: ['Shanshan', 'Linyan', 'Jun', 'Lina', 'Ying', 'Mengyu', 'Xin', 'Rui', 'Yan', 'Wenjing', 'Lan', 'Mei', 'Thao', 'Huong', 'Putri', 'Siti'],
      last: ['Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Yang', 'Zhao', 'Huang', 'Zhou', 'Wu', 'Nguyen', 'Tran', 'Pham', 'Santoso', 'Pratama', 'Wijaya'] },
    sl: { first: ['Ewa', 'Natalia', 'Katarzyna', 'Tereza', 'Kateřina', 'Olha', 'Daryna', 'Andrea', 'Zsanett', 'Nikola', 'Mihaela', 'Ioana', 'Jelena', 'Lucie', 'Klára', 'Zuzana'],
      last: ['Nowak', 'Kowalski', 'Novák', 'Horváth', 'Popescu', 'Shevchenko', 'Kovalenko', 'Wiśniewski', 'Dvořák', 'Nagy', 'Ionescu', 'Bondarenko', 'Krejčí', 'Szabó', 'Lewandowski', 'Marin'] },
    nr: { first: ['Ada', 'Caroline', 'Fridolina', 'Stina', 'Pernille', 'Signe', 'Hanna', 'Kosovare', 'Johanna', 'Emma', 'Sveindís', 'Guro', 'Amalie', 'Linda', 'Frida', 'Tuva'],
      last: ['Hansen', 'Johansson', 'Nielsen', 'Andersen', 'Larsen', 'Karlsson', 'Pedersen', 'Olsen', 'Lindqvist', 'Berg', 'Halvorsen', 'Sigurdsson', 'Virtanen', 'Korhonen', 'Holm', 'Eriksen'] }
  });

  // seleções do banco mundial (nome, conjunto de nomes, cores, força e confederação)
  FC.CORE_NATIONS = Object.keys(FC.NATIONS);   // seleções do mundo fictício clássico
  FC.NATION_CONF = { BRA: 'CONMEBOL', ARG: 'CONMEBOL', URU: 'CONMEBOL', COL: 'CONMEBOL', CHI: 'CONMEBOL', PAR: 'CONMEBOL', MEX: 'CONCACAF', USA: 'CONCACAF',
    JPN: 'AFC', KSA: 'AFC', MAR: 'CAF', SEN: 'CAF', NGA: 'CAF' };
  ['FRA', 'ENG', 'ESP', 'GER', 'POR', 'NED', 'ITA', 'BEL', 'CRO'].forEach((k) => { FC.NATION_CONF[k] = 'UEFA'; });
  if (FC.WORLD_REAL && FC.WORLD_REAL.nations) {
    for (const k in FC.WORLD_REAL.nations) {
      const n = FC.WORLD_REAL.nations[k];
      FC.NATIONS[k] = [n[0], n[1], n[2], n[3], n[4]];
      FC.NATION_CONF[k] = n[5];
    }
  }

  FC.randomName = function (rng, nat) {
    const n = FC.NATIONS[nat] || FC.NATIONS.BRA;
    const set = FC.NAME_SETS[n[1]] || FC.NAME_SETS.br;
    return rng.pick(set.first) + ' ' + rng.pick(set.last);
  };

  // Tom de pele e cabelo predominantes por conjunto (apenas visual, aleatório)
  FC.randomLook = function (rng, nat) {
    const set = (FC.NATIONS[nat] || FC.NATIONS.BRA)[1];
    const skinW = {
      br: [2, 3, 3, 2], pt: [5, 3, 1, 1], en: [5, 2, 1, 2], es: [4, 3, 1, 1], it: [5, 3, 1, 0.5],
      de: [6, 2, 1, 1], fr: [3, 2, 2, 3], nl: [5, 2, 1, 2], ar: [1, 5, 3, 0.5], hr: [7, 1, 0, 0],
      ja: [2, 6, 0, 0], wa: [0, 0, 2, 8], tr: [3, 5, 1, 0.2], gr: [4, 4, 1, 0.2], ko: [2, 6, 0, 0], zh: [1, 6, 1, 0],
      sl: [8, 2, 0, 0.3], nr: [8, 1, 0, 0.6]
    }[set] || [3, 3, 2, 2];
    let r = rng() * skinW.reduce((a, b) => a + b, 0), skin = 0;
    for (let i = 0; i < 4; i++) { r -= skinW[i]; if (r <= 0) { skin = i; break; } }
    const hairColor = skin >= 2 ? 0 : rng.weighted([0, 1, 2, 3], (h) => [5, 3, set === 'de' || set === 'nl' || set === 'en' ? 2.5 : 0.6, 0.4][h]);
    return { skin, hairColor, hair: rng.int(0, 3), height: Math.round(rng.range(1.68, 1.94) * 100) / 100 };
  };
})(window.FC = window.FC || {});
