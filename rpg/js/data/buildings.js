// Qual desenho (recortado da imagem de referencia, ver js/data/buildingArt.js) cada tipo de construcao usa.
// w = largura do terreno ocupado (tiles), igual ao do mapa. A porta de verdade (a que leva ao interior)
// e alinhada com a porta do desenho: houseLayout diz quantos tiles a porta fica deslocada do centro.
RPG.HOUSE_STYLE = {
  tavern:        { art: 'casa_azul_grande', w: 7 },
  smithy:        { art: 'galpao', w: 6 },
  house_red:     { art: 'casa_palha', w: 5 },
  house_blue:    { art: 'casa_azul', w: 5 },
  house_green:   { art: 'casa_palha_grande', w: 4 },
  house_village: { art: 'casa_palha', w: 4 },
  house_big:     { art: 'casa_palha_grande', w: 4 },
  house_ruin:    { art: 'casa_ruina', w: 4 },
  stable:        { art: 'galpao', w: 5 },
  barracks:      { art: 'casa_azul', w: 5, roof: 'slate' },
};
// escala do desenho, deslocamento da porta em tiles (inteiro) e o ajuste fino em px
RPG.houseLayout = function (type) {
  const st = RPG.HOUSE_STYLE[type], A = st && RPG.BUILDING_ART && RPG.BUILDING_ART[st.art];
  if (!A) return null;
  const T = 48, s = (st.w * T + 22) / A.w;
  const doorPx = (A.door - A.w / 2) * s, dT = Math.round(doorPx / T);
  return { art: st.art, A, s, dT, roof: st.roof };
};
