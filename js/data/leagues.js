/* FOOTBALL CAREER 3D - BANCO DE DADOS EDITÁVEL DE LIGAS E CLUBES
   Todos os clubes são FICTÍCIOS. Para editar: altere nomes, siglas (3 letras) e cores.
   Ordem dos clubes = força inicial (o primeiro é o mais forte).
   Formato do clube: [nome, sigla, cor principal, cor secundária, (nacionalidade opcional)]
   strength = nível técnico da liga (0-1); wealth = poder financeiro (0-1)
   down/lower e up/upper = rebaixamento e acesso entre divisões.
   Se você tiver licença para usar nomes oficiais, pode trocá-los aqui. */
(function (FC) {
  'use strict';
  FC.LEAGUES = [
    {
      id: "BRA1", name: "Brasil — Série A", country: "BRA", tier: 1, strength: 0.8, wealth: 0.45, down: 4, lower: "BRA2",
      clubs: [
        ["Grêmio Vale Dourado","VDO","#c8102e","#ffffff"],
        ["Clube Atlético Porto Celeste","PCE","#ff7a00","#111111"],
        ["Esporte Clube Serra Alta","SAL","#5d4037","#ffd54f"],
        ["Sport Club Bela Aurora","BAU","#c62828","#1d4fa0"],
        ["Associação Aguaverde","AGU","#f2c200","#111111"],
        ["Real Itamirim","ITA","#2e7d32","#f2c200"],
        ["Atlético Cajuína","CAJ","#37474f","#ff7043"],
        ["União Lagoa Funda","LFU","#1d4fa0","#ffffff"],
        ["Ferroviário Monte Azul","MAZ","#0b2a5b","#f2c200"],
        ["Ribeirão Negro Futebol Clube","RNE","#1565c0","#f2c200"],
        ["Grêmio Santa Clara do Sul","SCS","#ffeb3b","#0f7a3c"],
        ["Clube Atlético Nova Esperança","NES","#ffffff","#c8102e"],
        ["Esporte Clube Pedra Lisa","PLI","#e53935","#111111"],
        ["Sport Club Campo Largo","CLA","#7cc4f2","#0b2a5b"],
        ["Associação Araguaçu","ARA","#0f7a3c","#ffffff"],
        ["Real Boa Vista do Norte","BVN","#7f1d1d","#7dd3fc"],
        ["Atlético Tabuleiro","TAB","#ad1457","#ffffff"],
        ["União Coroado","COR","#004d40","#e0f2f1"],
        ["Ferroviário Jacarandá","JAC","#6a1b9a","#ffffff"],
        ["Iguaraçu Futebol Clube","IGU","#00838f","#ffffff"]
      ]
    },
    {
      id: "BRA2", name: "Brasil — Série B", country: "BRA", tier: 2, strength: 0.66, wealth: 0.18, up: 4, upper: "BRA1",
      clubs: [
        ["Grêmio Mangueiral","MAN","#9e9d24","#111111"],
        ["Clube Náutico Ouro Velho","OVE","#111111","#ffffff"],
        ["Esporte Clube Itacema","ITA","#ffffff","#0b2a5b"],
        ["Sociedade Esportiva Poranga","POR","#ffffff","#111111"],
        ["Operário Juremal","JUR","#c8102e","#ffffff"],
        ["Independente Barra Funda","BFU","#ff7a00","#111111"],
        ["Atlético Campina Verde","CVE","#5d4037","#ffd54f"],
        ["União Buritizal","BUR","#c62828","#1d4fa0"],
        ["América de Coqueiral","COQ","#f2c200","#111111"],
        ["Baía Serena FC","BSE","#2e7d32","#f2c200"],
        ["Grêmio Sertão Novo","SNO","#37474f","#ff7043"],
        ["Clube Náutico Areia Branca","ABR","#1d4fa0","#ffffff"],
        ["Esporte Clube Pinheiral","PIN","#0b2a5b","#f2c200"],
        ["Sociedade Esportiva Guaraci","GUA","#1565c0","#f2c200"],
        ["Operário Taquaral","TAQ","#ffeb3b","#0f7a3c"],
        ["Independente Maracaí","MAR","#ffffff","#c8102e"],
        ["Atlético Rio Pardo","RPA","#e53935","#111111"],
        ["União Alvorada","ALV","#7cc4f2","#0b2a5b"],
        ["América de Paranoá","PAR","#0f7a3c","#ffffff"],
        ["Brejo Alto FC","BAL","#7f1d1d","#7dd3fc"]
      ]
    },
    {
      id: "ENG1", name: "Inglaterra — 1ª Divisão", country: "ENG", tier: 1, strength: 1, wealth: 1, down: 3, lower: "ENG2",
      clubs: [
        ["Kingsbridge Town","KIN","#ad1457","#ffffff"],
        ["Eastmoor County","EAS","#004d40","#e0f2f1"],
        ["Westford Rovers","WES","#6a1b9a","#ffffff"],
        ["Thornbury Albion","THO","#00838f","#ffffff"],
        ["Ravensworth United","RAV","#9e9d24","#111111"],
        ["Oakhaven Athletic","OAK","#111111","#ffffff"],
        ["Millbrook FC","MIL","#ffffff","#0b2a5b"],
        ["Stonebridge City","STO","#ffffff","#111111"],
        ["Redcastle Town","RED","#c8102e","#ffffff"],
        ["Blackmere County","BLA","#ff7a00","#111111"],
        ["Whitcliffe Rovers","WHI","#5d4037","#ffd54f"],
        ["Larkford Albion","LAR","#c62828","#1d4fa0"],
        ["Hollowell United","HOL","#f2c200","#111111"],
        ["Fairhaven Athletic","FAI","#2e7d32","#f2c200"],
        ["Ironbridge FC","IRO","#37474f","#ff7043"],
        ["Coldwater City","COL","#1d4fa0","#ffffff"],
        ["Ashby Heath Town","AHE","#0b2a5b","#f2c200"],
        ["Brightwell County","BRI","#1565c0","#f2c200"],
        ["Kestrel Bay Rovers","KBA","#ffeb3b","#0f7a3c"],
        ["Glenmouth Albion","GLE","#ffffff","#c8102e"]
      ]
    },
    {
      id: "ENG2", name: "Inglaterra — 2ª Divisão", country: "ENG", tier: 2, strength: 0.74, wealth: 0.35, up: 3, upper: "ENG1",
      clubs: [
        ["Pembury Athletic","PEM","#e53935","#111111"],
        ["Crowhurst Borough","CRO","#7cc4f2","#0b2a5b"],
        ["Elmstead Rovers","ELM","#0f7a3c","#ffffff"],
        ["Foxley Wanderers","FOX","#7f1d1d","#7dd3fc"],
        ["Greystone United","GRE","#ad1457","#ffffff"],
        ["Highcombe City","HIG","#004d40","#e0f2f1"],
        ["Lowther FC","LOW","#6a1b9a","#ffffff"],
        ["Norwick Town","NOR","#00838f","#ffffff"],
        ["Quarry Hill Athletic","QHI","#9e9d24","#111111"],
        ["Rosewood Borough","ROS","#111111","#ffffff"],
        ["Saltmarsh Rovers","SAL","#ffffff","#0b2a5b"],
        ["Tunford Wanderers","TUN","#ffffff","#111111"],
        ["Wexley United","WEX","#c8102e","#ffffff"],
        ["Yarrow City","YAR","#ff7a00","#111111"],
        ["Coppergate FC","COP","#5d4037","#ffd54f"],
        ["Haverford Town","HAV","#c62828","#1d4fa0"],
        ["Bramley Athletic","BRA","#f2c200","#111111"],
        ["Northam Borough","NOA","#2e7d32","#f2c200"],
        ["Marlow Vale Rovers","MVA","#37474f","#ff7043"],
        ["Hartwell Wanderers","HAR","#1d4fa0","#ffffff"],
        ["Dunmore United","DUN","#0b2a5b","#f2c200"],
        ["Easton Park City","EPA","#1565c0","#f2c200"],
        ["Fenwick FC","FEN","#ffeb3b","#0f7a3c"],
        ["Gilford Town","GIL","#ffffff","#c8102e"]
      ]
    },
    {
      id: "ESP1", name: "Espanha — 1ª Divisão", country: "ESP", tier: 1, strength: 0.97, wealth: 0.8,
      clubs: [
        ["UD Valdemora","VAL","#e53935","#111111"],
        ["Deportivo Puerto Alto","PAL","#7cc4f2","#0b2a5b"],
        ["Sierra Blanca CF","SBL","#0f7a3c","#ffffff"],
        ["SD Castellar","CAS","#7f1d1d","#7dd3fc"],
        ["Real Montevalle","MON","#ad1457","#ffffff"],
        ["Atlético Riberas","RIB","#004d40","#e0f2f1"],
        ["Racing Almenara","ALM","#6a1b9a","#ffffff"],
        ["CD Torrealta","TOR","#00838f","#ffffff"],
        ["UD Villaclara","VIL","#9e9d24","#111111"],
        ["Deportivo San Lorenzo del Mar","SLM","#111111","#ffffff"],
        ["Peñarroja CF","PEN","#ffffff","#0b2a5b"],
        ["SD Navaluz","NAV","#ffffff","#111111"],
        ["Real Los Olivos","LOL","#c8102e","#ffffff"],
        ["Atlético Campoverde","CAM","#ff7a00","#111111"],
        ["Racing Fuentesol","FUE","#5d4037","#ffd54f"],
        ["CD Aldeanueva","ALD","#c62828","#1d4fa0"],
        ["UD Marbena","MAR","#f2c200","#111111"],
        ["Deportivo Vegalta","VEG","#2e7d32","#f2c200"],
        ["Robledo CF","ROB","#37474f","#ff7043"],
        ["SD Costa Dorada","CDO","#1d4fa0","#ffffff"]
      ]
    },
    {
      id: "ITA1", name: "Itália — 1ª Divisão", country: "ITA", tier: 1, strength: 0.95, wealth: 0.7,
      clubs: [
        ["Virtus Montefiore","MON","#0b2a5b","#f2c200"],
        ["Atletico Valdoro","VAL","#1565c0","#f2c200"],
        ["Castelbruno Calcio","CAS","#ffeb3b","#0f7a3c"],
        ["FC Portonovo","POR","#ffffff","#c8102e"],
        ["AC Sanvito","SAN","#e53935","#111111"],
        ["Sporting Rocca Alta","RAL","#7cc4f2","#0b2a5b"],
        ["SS Pietrabella","PIE","#0f7a3c","#ffffff"],
        ["US Lagomare","LAG","#7f1d1d","#7dd3fc"],
        ["Virtus Borgoverde","BOR","#ad1457","#ffffff"],
        ["Atletico Terralba","TER","#004d40","#e0f2f1"],
        ["Cortevecchia Calcio","COR","#6a1b9a","#ffffff"],
        ["FC Fiumara","FIU","#00838f","#ffffff"],
        ["AC Montecalvo","MOA","#9e9d24","#111111"],
        ["Sporting Serravalle","SER","#111111","#ffffff"],
        ["SS Acquaviva","ACQ","#ffffff","#0b2a5b"],
        ["US Campobello","CAM","#ffffff","#111111"],
        ["Virtus Torrenova","TOR","#c8102e","#ffffff"],
        ["Atletico Belcastro","BEL","#ff7a00","#111111"],
        ["Marina Grande Calcio","MGR","#5d4037","#ffd54f"],
        ["FC Collebianco","COL","#c62828","#1d4fa0"]
      ]
    },
    {
      id: "GER1", name: "Alemanha — 1ª Divisão", country: "GER", tier: 1, strength: 0.95, wealth: 0.75,
      clubs: [
        ["SC Neuburg","NEU","#f2c200","#111111"],
        ["Union Altenstein","ALT","#2e7d32","#f2c200"],
        ["VfB Rotbach","ROT","#37474f","#ff7043"],
        ["Eintracht Lindenfeld","LIN","#1d4fa0","#ffffff"],
        ["FC Waldheim","WAL","#0b2a5b","#f2c200"],
        ["TSV Eichstadt","EIC","#1565c0","#f2c200"],
        ["Fortuna Grünwald","GRU","#ffeb3b","#0f7a3c"],
        ["SV Hochberg","HOC","#ffffff","#c8102e"],
        ["SC Schwarzach","SCH","#e53935","#111111"],
        ["Union Bergheim","BER","#7cc4f2","#0b2a5b"],
        ["VfB Kesselbach","KES","#0f7a3c","#ffffff"],
        ["Eintracht Sonnenfeld","SON","#7f1d1d","#7dd3fc"],
        ["FC Ostermark","OST","#ad1457","#ffffff"],
        ["TSV Steinau","STE","#004d40","#e0f2f1"],
        ["Fortuna Falkenrode","FAL","#6a1b9a","#ffffff"],
        ["SV Weißbach","WEI","#00838f","#ffffff"],
        ["SC Rheinfurt","RHE","#9e9d24","#111111"],
        ["Union Nordholz","NOR","#111111","#ffffff"]
      ]
    },
    {
      id: "FRA1", name: "França — 1ª Divisão", country: "FRA", tier: 1, strength: 0.9, wealth: 0.6,
      clubs: [
        ["RC Saint-Aubin","SAU","#ffffff","#0b2a5b"],
        ["FC Montclair","MON","#ffffff","#111111"],
        ["RC Valbonne","VAL","#c8102e","#ffffff"],
        ["FC Belleville","BEL","#ff7a00","#111111"],
        ["RC Clairmont","CLA","#5d4037","#ffd54f"],
        ["FC Fontaine-Rouge","FRO","#c62828","#1d4fa0"],
        ["RC Lacroix","LAC","#f2c200","#111111"],
        ["FC Beaumarais","BEA","#2e7d32","#f2c200"],
        ["RC Port-Vallon","PVA","#37474f","#ff7043"],
        ["FC Val-d'Orée","VDX","#1d4fa0","#ffffff"],
        ["RC Mont-Lucie","MLU","#0b2a5b","#f2c200"],
        ["FC Sainte-Marine","SMA","#1565c0","#f2c200"],
        ["RC Villeroy","VIL","#ffeb3b","#0f7a3c"],
        ["FC Brissac","BRI","#ffffff","#c8102e"],
        ["RC Châteaubleu","CHA","#e53935","#111111"],
        ["FC Haute-Rive","HRI","#7cc4f2","#0b2a5b"],
        ["RC Corbières","COR","#0f7a3c","#ffffff"],
        ["FC Rochemer","ROC","#7f1d1d","#7dd3fc"]
      ]
    },
    {
      id: "POR1", name: "Portugal — 1ª Divisão", country: "POR", tier: 1, strength: 0.84, wealth: 0.4,
      clubs: [
        ["União de Vila Nova do Rio","VNR","#ad1457","#ffffff"],
        ["Atlético de Ribamar","RIB","#004d40","#e0f2f1"],
        ["Desportivo de Alcoforado","ALC","#6a1b9a","#ffffff"],
        ["Vitória de Monte Real","MRE","#00838f","#ffffff"],
        ["Sporting Santa Luzia","SLU","#9e9d24","#111111"],
        ["Académico de Torre Alta","TAL","#111111","#ffffff"],
        ["CD Fonte Nova","FNO","#ffffff","#0b2a5b"],
        ["Ponte da Serra FC","PSE","#ffffff","#111111"],
        ["União de Castelo Verde","CVE","#c8102e","#ffffff"],
        ["Atlético de Póvoa Clara","PCL","#ff7a00","#111111"],
        ["Desportivo de Lagos Velhos","LVE","#5d4037","#ffd54f"],
        ["Vitória de Valongo Alto","VAL","#c62828","#1d4fa0"],
        ["Sporting Barreiras","BAR","#f2c200","#111111"],
        ["Académico de Cabo Dourado","CDO","#2e7d32","#f2c200"],
        ["CD Aldeia Grande","AGR","#37474f","#ff7043"],
        ["Serra do Mar FC","SMA","#1d4fa0","#ffffff"],
        ["União de Quinta Nova","QNO","#0b2a5b","#f2c200"],
        ["Atlético de Ribeira Funda","RFU","#1565c0","#f2c200"]
      ]
    },
    {
      id: "NED1", name: "Holanda — 1ª Divisão", country: "NED", tier: 1, strength: 0.82, wealth: 0.4,
      clubs: [
        ["Rapid Havendam","HAV","#ffeb3b","#0f7a3c"],
        ["SC Nieuwmeer","NIE","#ffffff","#c8102e"],
        ["Rapid Oosterveld","OOS","#e53935","#111111"],
        ["SC Westerhaven","WES","#7cc4f2","#0b2a5b"],
        ["Rapid Bloemstad","BLO","#0f7a3c","#ffffff"],
        ["SC Dijkhoven","DIJ","#7f1d1d","#7dd3fc"],
        ["Rapid Groenburg","GRO","#ad1457","#ffffff"],
        ["SC Molendorp","MOL","#004d40","#e0f2f1"],
        ["Rapid Zuidwijk","ZUI","#6a1b9a","#ffffff"],
        ["SC Brugwaard","BRU","#00838f","#ffffff"],
        ["Rapid Lindenhof","LIN","#9e9d24","#111111"],
        ["SC Waterland","WAT","#111111","#ffffff"],
        ["Rapid Kaasdam","KAA","#ffffff","#0b2a5b"],
        ["SC Vennhuizen","VEN","#ffffff","#111111"],
        ["Rapid Hoogeveld","HOO","#c8102e","#ffffff"],
        ["SC Dorpsmeer","DOR","#ff7a00","#111111"],
        ["Rapid Sterrenburg","STE","#5d4037","#ffd54f"],
        ["SC Polderwijk","POL","#c62828","#1d4fa0"]
      ]
    },
    {
      id: "KSA1", name: "Arábia Saudita — 1ª Divisão", country: "KSA", tier: 1, strength: 0.8, wealth: 0.9,
      clubs: [
        ["Al-Wadi SC","WAD","#f2c200","#111111"],
        ["Al-Nakheel SC","NAK","#2e7d32","#f2c200"],
        ["Al-Saqr SC","SAQ","#37474f","#ff7043"],
        ["Al-Rimal SC","RIM","#1d4fa0","#ffffff"],
        ["Al-Najm SC","NAJ","#0b2a5b","#f2c200"],
        ["Al-Bahr SC","BAH","#1565c0","#f2c200"],
        ["Al-Sahel SC","SAH","#ffeb3b","#0f7a3c"],
        ["Al-Jabal SC","JAB","#ffffff","#c8102e"],
        ["Al-Waha SC","WAH","#e53935","#111111"],
        ["Al-Qamar SC","QAM","#7cc4f2","#0b2a5b"],
        ["Al-Shams SC","SHA","#0f7a3c","#ffffff"],
        ["Al-Burj SC","BUR","#7f1d1d","#7dd3fc"],
        ["Al-Ward SC","WAR","#ad1457","#ffffff"],
        ["Al-Nour SC","NOU","#004d40","#e0f2f1"],
        ["Al-Sukoon SC","SUK","#6a1b9a","#ffffff"],
        ["Al-Rayah SC","RAY","#00838f","#ffffff"],
        ["Al-Hilm SC","HIL","#9e9d24","#111111"],
        ["Al-Diyar SC","DIY","#111111","#ffffff"]
      ]
    },
    {
      id: "USA1", name: "Estados Unidos — Liga Principal", country: "USA", tier: 1, strength: 0.76, wealth: 0.55,
      clubs: [
        ["Bay City United","BCI","#ffffff","#0b2a5b"],
        ["Harbor United","HAR","#ffffff","#111111"],
        ["Mesa Verde United","MVE","#c8102e","#ffffff"],
        ["Lakeshore United","LAK","#ff7a00","#111111"],
        ["Pine Valley United","PVA","#5d4037","#ffd54f"],
        ["Red Rock United","RRO","#c62828","#1d4fa0"],
        ["Sun Coast United","SCO","#f2c200","#111111"],
        ["Twin Rivers United","TRI","#2e7d32","#f2c200"],
        ["Golden Plains United","GPL","#37474f","#ff7043"],
        ["Granite Peak United","GPE","#1d4fa0","#ffffff"],
        ["Silver Lake United","SLA","#0b2a5b","#f2c200"],
        ["Cedar Falls United","CFA","#1565c0","#f2c200"],
        ["Blue Ridge United","BRI","#ffeb3b","#0f7a3c"],
        ["Desert Hawks United","DHA","#ffffff","#c8102e"],
        ["Ocean Park United","OPA","#e53935","#111111"],
        ["Prairie Fire United","PFI","#7cc4f2","#0b2a5b"],
        ["Northwoods United","NOR","#0f7a3c","#ffffff"],
        ["Canyon City United","CCI","#7f1d1d","#7dd3fc"]
      ]
    },
    {
      id: "SAM", name: "Convidados Sul-Americanos", country: "ARG", tier: 0, strength: 0.78, wealth: 0.25, noLeague: true,
      clubs: [
        ["Club Atlético Pampa Alta","PAL","#ad1457","#ffffff","ARG"],
        ["Deportivo Río Seco","RSE","#004d40","#e0f2f1","ARG"],
        ["Sportivo Las Lomas","LLO","#6a1b9a","#ffffff","ARG"],
        ["Atlético Villa Serena","VSE","#00838f","#ffffff","ARG"],
        ["Racing de Puerto Sur","PUE","#9e9d24","#111111","ARG"],
        ["Unión del Valle","VAL","#111111","#ffffff","ARG"],
        ["Atlético Rambla","RAM","#ffffff","#0b2a5b","URU"],
        ["Club Sauce Verde","SVE","#ffffff","#111111","URU"],
        ["Montaña FC","MON","#c8102e","#ffffff","URU"],
        ["Deportivo Cafetero","CAF","#ff7a00","#111111","COL"],
        ["Atlético Llanos","LLA","#5d4037","#ffd54f","COL"],
        ["Unión Andina","AND","#c62828","#1d4fa0","COL"],
        ["Real Caribe","CAR","#f2c200","#111111","COL"],
        ["Deportes Cordillera","COR","#2e7d32","#f2c200","CHI"],
        ["Club Austral","AUS","#37474f","#ff7043","CHI"],
        ["Club Atlético Ybytú","YBY","#1d4fa0","#ffffff","PAR"]
      ]
    }
  ];

  // Competições continentais e internacionais (nomes genéricos, editáveis)
  FC.COMPETITIONS = {
    eu1: { name: 'Copa dos Campeões da Europa', short: 'CCE', region: 'EU', size: 16,
      slots: { ENG1: 3, ESP1: 3, ITA1: 3, GER1: 3, FRA1: 2, POR1: 1, NED1: 1 } },
    eu2: { name: 'Copa Europa', short: 'CEU', region: 'EU', size: 16,
      slots: { ENG1: 3, ESP1: 3, ITA1: 2, GER1: 2, FRA1: 2, POR1: 2, NED1: 2 } },
    sa1: { name: 'Taça Continental Sul-Americana', short: 'TCS', region: 'SA', size: 16,
      slots: { BRA1: 8, SAM: 8 } },
    sa2: { name: 'Copa Sul-Americana de Clubes', short: 'CSA', region: 'SA', size: 16,
      slots: { BRA1: 8, SAM: 8 } },
    cwc: { name: 'Mundial de Clubes', short: 'MUN', size: 8 },
    wc: { name: 'Copa Mundial de Seleções', short: 'CMS', size: 16, everyYears: 4, firstYear: 2026 }
  };
})(window.FC = window.FC || {});
