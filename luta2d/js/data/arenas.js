/* Arenas. As seis primeiras são desenhadas por código em js/game/cenarios.js (pixel art procedural).
 * As com "imagem" usam os cenários enviados (assets/arenas, ver tools/converter_arenas.py):
 * chao = linha da imagem (em pixels da imagem original) onde ficam os pés dos lutadores. */
window.ARENAS = [
  { id: 'cidadela', nome: 'Cidadela do Eclipse', descricao: 'Ruínas góticas sob a lua azul.', clima: 'neve',
    musica: { bpm: 112, tom: 45, escala: 'menor' } },
  { id: 'templo', nome: 'Templo Carmesim', descricao: 'Um pagode em chamas sob céu de sangue.', clima: 'brasas',
    musica: { bpm: 132, tom: 40, escala: 'frigio' } },
  { id: 'santuario', nome: 'Santuário Celeste', descricao: 'Colunas partidas acima das nuvens.', clima: 'penas',
    musica: { bpm: 104, tom: 50, escala: 'menor' } },
  { id: 'bambuzal', nome: 'Bambuzal ao Luar', descricao: 'Floresta de bambu e vagalumes à beira do rio.', clima: 'vagalumes',
    musica: { bpm: 120, tom: 43, escala: 'pentatonica' } },
  { id: 'circulo', nome: 'Círculo do Caos', descricao: 'Um selo arcano sobre rios de lava.', clima: 'cinzas',
    musica: { bpm: 138, tom: 38, escala: 'harmonica' } },
  { id: 'vila', nome: 'Vila Esquecida', descricao: 'Lanternas violetas e chuva eterna.', clima: 'chuva',
    musica: { bpm: 124, tom: 42, escala: 'menor' } },
  { id: 'cascata', nome: 'Cascata do Outono', descricao: 'Cachoeiras e um bordo vermelho sobre o vale enevoado.', clima: 'folhas',
    imagem: { chao: 205 }, neblina: '#cfe6ff', musica: { bpm: 108, tom: 47, escala: 'pentatonica' } },
  { id: 'planalto', nome: 'Planalto dos Titãs', descricao: 'Rochedos gigantes acima de um mar de nuvens.', clima: 'poeira',
    imagem: { chao: 444 }, neblina: '#ffe2a8', musica: { bpm: 140, tom: 45, escala: 'menor' } },
  { id: 'cemiterio', nome: 'Cemitério Estelar', descricao: 'Destroços de colossos sob um planeta azul.', clima: 'estrelas',
    imagem: { chao: 312 }, neblina: '#8a7aff', musica: { bpm: 126, tom: 38, escala: 'harmonica' } },
  { id: 'dojo', nome: 'Dojo das Lanternas', descricao: 'O sol da tarde entra pelo salão de treino.', clima: 'luz',
    imagem: { chao: 338 }, neblina: '#ffc890', musica: { bpm: 118, tom: 43, escala: 'pentatonica' } },
  { id: 'mercado', nome: 'Mercado do Dragão', descricao: 'Uma rua de barracas, letreiros e curiosos.', clima: 'nenhum',
    imagem: { chao: 364 }, neblina: '#ffe8c0', musica: { bpm: 132, tom: 48, escala: 'pentatonica' } },
  { id: 'castelo', nome: 'Castelo da Lua Verde', descricao: 'Andaimes em ruínas diante da lua esmeralda.', clima: 'vagalumes',
    imagem: { chao: 405 }, neblina: '#b8d870', musica: { bpm: 100, tom: 41, escala: 'frigio' } }
];
