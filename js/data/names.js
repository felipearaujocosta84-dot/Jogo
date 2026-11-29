/* FOOTBALL CAREER 3D - nacionalidades e nomes fictícios (editável)
   Os nomes são combinações aleatórias de nomes comuns; não representam jogadores reais. */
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
      first: ['Lucas', 'Gabriel', 'Matheus', 'Rafael', 'Thiago', 'Bruno', 'Felipe', 'Gustavo', 'Vinícius', 'Caio', 'Diego', 'Rodrigo', 'Igor', 'Leandro', 'Danilo', 'Murilo', 'Renan', 'Wesley', 'Everton', 'Júnior', 'Heitor', 'Davi', 'Enzo', 'Arthur', 'Pedro', 'João', 'Anderson', 'Marcos'],
      last: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Araújo', 'Barbosa', 'Rocha', 'Dias', 'Teixeira', 'Moreira', 'Cardoso', 'Nascimento', 'Freitas', 'Monteiro', 'Mendes', 'Batista', 'Campos', 'Vieira', 'Nogueira']
    },
    pt: {
      first: ['João', 'Tiago', 'Rúben', 'Diogo', 'André', 'Nuno', 'Rui', 'Gonçalo', 'Bernardo', 'Francisco', 'Miguel', 'Pedro', 'Ricardo', 'Hugo', 'Vasco', 'Duarte', 'Tomás', 'Afonso', 'Martim', 'Rafael'],
      last: ['Fernandes', 'Sousa', 'Pinto', 'Lopes', 'Correia', 'Cunha', 'Neves', 'Tavares', 'Matos', 'Antunes', 'Brito', 'Coelho', 'Faria', 'Leite', 'Magalhães', 'Pires', 'Quintas', 'Ramos', 'Seixas', 'Valente', 'Esteves', 'Pacheco']
    },
    en: {
      first: ['James', 'Jack', 'Harry', 'Oliver', 'George', 'Charlie', 'Thomas', 'Mason', 'Ethan', 'Callum', 'Ryan', 'Lewis', 'Kyle', 'Jordan', 'Tyler', 'Connor', 'Liam', 'Nathan', 'Owen', 'Daniel', 'Josh', 'Reece'],
      last: ['Smith', 'Walker', 'Clarke', 'Turner', 'Hughes', 'Wright', 'Baker', 'Hall', 'Bennett', 'Cooper', 'Mills', 'Harper', 'Fletcher', 'Webb', 'Shaw', 'Holmes', 'Barnes', 'Lambert', 'Doyle', 'Pearce', 'Morgan', 'Reid', 'Ward', 'Price']
    },
    es: {
      first: ['Pablo', 'Álvaro', 'Sergio', 'Javier', 'Iker', 'Adrián', 'Marcos', 'Mateo', 'Nicolás', 'Santiago', 'Facundo', 'Lautaro', 'Joaquín', 'Emiliano', 'Agustín', 'Julián', 'Andrés', 'Cristian', 'Héctor', 'Raúl', 'Óscar', 'Gonzalo'],
      last: ['García', 'Martínez', 'López', 'Sánchez', 'Romero', 'Torres', 'Díaz', 'Navarro', 'Molina', 'Ortega', 'Herrera', 'Medina', 'Castro', 'Vargas', 'Ruiz', 'Morales', 'Delgado', 'Suárez', 'Ibáñez', 'Rojas', 'Aguirre', 'Benítez', 'Paredes', 'Acosta']
    },
    it: {
      first: ['Marco', 'Luca', 'Giorgio', 'Federico', 'Alessandro', 'Lorenzo', 'Matteo', 'Andrea', 'Davide', 'Simone', 'Riccardo', 'Nicolò', 'Gianluca', 'Stefano', 'Paolo', 'Fabio', 'Emanuele', 'Tommaso', 'Pietro', 'Filippo'],
      last: ['Rossi', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa', 'Giordano', 'Rizzo', 'Lombardi', 'Moretti', 'Barbieri', 'Fontana', 'Santoro', 'Mariani', 'Ferri']
    },
    de: {
      first: ['Lukas', 'Leon', 'Jonas', 'Felix', 'Maximilian', 'Paul', 'Niklas', 'Tim', 'Jan', 'Florian', 'Kai', 'Julian', 'Moritz', 'Fabian', 'Tobias', 'Sebastian', 'Mats', 'Timo', 'Nico', 'Benedikt'],
      last: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Hoffmann', 'Schulz', 'Koch', 'Richter', 'Klein', 'Wolf', 'Neumann', 'Braun', 'Zimmermann', 'Krüger', 'Hartmann', 'Lange', 'Brandt', 'Vogel']
    },
    fr: {
      first: ['Hugo', 'Antoine', 'Théo', 'Lucas', 'Kylian', 'Mathis', 'Raphaël', 'Adrien', 'Clément', 'Bastien', 'Maxime', 'Yanis', 'Nathan', 'Florian', 'Romain', 'Jules', 'Benoît', 'Aurélien', 'Rayan', 'Moussa'],
      last: ['Martin', 'Bernard', 'Dubois', 'Durand', 'Lefèvre', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Garnier', 'Rousseau', 'Fournier', 'Girard', 'Bonnet', 'Mercier', 'Lambert', 'Faure', 'Chevalier', 'Blanc', 'Perrin', 'Gauthier', 'Masson']
    },
    nl: {
      first: ['Daan', 'Sem', 'Thijs', 'Jesse', 'Bram', 'Lars', 'Ruben', 'Stijn', 'Joep', 'Luuk', 'Tim', 'Wout', 'Jasper', 'Niels', 'Koen', 'Milan', 'Teun', 'Siem', 'Floris', 'Gijs'],
      last: ['de Jong', 'Jansen', 'de Vries', 'van Dijk', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'de Groot', 'Bos', 'Vos', 'Peters', 'Hendriks', 'van Leeuwen', 'Dekker', 'Brouwer', 'de Wit', 'Dijkstra', 'Kok', 'Verbeek']
    },
    ar: {
      first: ['Mohammed', 'Abdullah', 'Faisal', 'Salem', 'Yasser', 'Saud', 'Fahad', 'Nawaf', 'Hamza', 'Youssef', 'Achraf', 'Hakim', 'Sofiane', 'Ilyas', 'Karim', 'Omar', 'Ayoub', 'Bilal', 'Tariq', 'Ziad'],
      last: ['Al-Harbi', 'Al-Qahtani', 'Al-Dossari', 'Al-Shahrani', 'Al-Ghamdi', 'Al-Otaibi', 'Al-Zahrani', 'Benali', 'El Amrani', 'Bennani', 'Ouahbi', 'Tazi', 'Haddad', 'Mansour', 'Saidi', 'Belhaj', 'Rahimi', 'Idrissi', 'Chakir', 'Fassi']
    },
    hr: {
      first: ['Luka', 'Ivan', 'Marko', 'Josip', 'Ante', 'Mateo', 'Nikola', 'Domagoj', 'Petar', 'Filip', 'Mario', 'Dario', 'Tomislav', 'Bruno', 'Karlo', 'Lovro'],
      last: ['Horvat', 'Kovačević', 'Babić', 'Marić', 'Jurić', 'Novak', 'Knežević', 'Vuković', 'Perić', 'Pavlović', 'Barišić', 'Matić', 'Šarić', 'Lončar', 'Grgić', 'Radić']
    },
    ja: {
      first: ['Takumi', 'Kaoru', 'Daichi', 'Ritsu', 'Hiroki', 'Kenta', 'Yuto', 'Sota', 'Haruto', 'Ren', 'Kaito', 'Shota', 'Takehiro', 'Ao', 'Junya', 'Wataru'],
      last: ['Tanaka', 'Suzuki', 'Takahashi', 'Watanabe', 'Ito', 'Nakamura', 'Kobayashi', 'Kato', 'Yoshida', 'Yamada', 'Sasaki', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi', 'Mori']
    },
    wa: {
      first: ['Moussa', 'Ibrahima', 'Cheikh', 'Pape', 'Mamadou', 'Ismaila', 'Sadio', 'Chinedu', 'Emeka', 'Samuel', 'Victor', 'Ademola', 'Kelechi', 'Wilfred', 'Babacar', 'Ousmane', 'Alhassan', 'Tunde'],
      last: ['Diop', 'Ndiaye', 'Sarr', 'Fall', 'Gueye', 'Mendy', 'Sow', 'Cissé', 'Okafor', 'Eze', 'Okonkwo', 'Adeyemi', 'Balogun', 'Nwosu', 'Ogunleye', 'Diallo', 'Touré', 'Kouyaté']
    }
  };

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
      ja: [2, 6, 0, 0], wa: [0, 0, 2, 8]
    }[set] || [3, 3, 2, 2];
    let r = rng() * skinW.reduce((a, b) => a + b, 0), skin = 0;
    for (let i = 0; i < 4; i++) { r -= skinW[i]; if (r <= 0) { skin = i; break; } }
    const hairColor = skin >= 2 ? 0 : rng.weighted([0, 1, 2, 3], (h) => [5, 3, set === 'de' || set === 'nl' || set === 'en' ? 2.5 : 0.6, 0.4][h]);
    return { skin, hairColor, hair: rng.int(0, 3), height: Math.round(rng.range(1.68, 1.94) * 100) / 100 };
  };
})(window.FC = window.FC || {});
