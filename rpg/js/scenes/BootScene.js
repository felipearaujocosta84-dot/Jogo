// Cena de carregamento: sprites dos personagens, texturas procedurais, terreno e mapa.
RPG.BootScene = class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const ids = RPG.CHAR_ORDER.slice();
    const npcIds = Object.keys(RPG.NPC_SHEET_DATA || {});
    const artIds = Object.keys(RPG.BUILDING_ART || {});
    const natIds = Object.keys(RPG.NATURE_ART || {});
    const bossIds = Object.keys(RPG.BOSS_ART || {});
    const total = ids.length + npcIds.length + artIds.length + natIds.length + bossIds.length;
    let left = total;
    const step = (p, msg, fn) => new Promise((res, rej) => { RPG.UI.loading(p, msg); setTimeout(() => { try { fn(); res(); } catch (e) { rej(e); } }, 30); });
    const onAdd = (key) => {
      if (!key.startsWith('char_') && !key.startsWith('npcs_') && !key.startsWith('bart_') && !key.startsWith('natsrc_') && !key.startsWith('boss_')) return;
      if (key.startsWith('boss_')) { const A = RPG.BOSS_ART[key.slice(5)], T = this.textures.get(key); for (let i = 0; i < A.frames; i++) T.add(i, 0, (i % A.cols) * A.w, Math.floor(i / A.cols) * A.h, A.w, A.h); }
      left--; RPG.UI.loading(0.05 + 0.25 * (1 - left / total), 'Carregando personagens...');
      if (left === 0) { this.textures.off('addtexture', onAdd); this.buildAll(step); }
    };
    this.textures.on('addtexture', onAdd);
    for (const id of ids) this.textures.addBase64('char_' + id, RPG.SPRITE_DATA[id]);
    // folhas de sprite dos 30 NPCs (96x128 por quadro)
    for (const id of npcIds) this.textures.addBase64('npcs_' + id, RPG.NPC_SHEET_DATA[id]);
    // arte das casas (recortada da imagem de referencia)
    for (const id of artIds) this.textures.addBase64('bart_' + id, RPG.BUILDING_ART[id].src);
    // arvores, arbustos, pedras... (recortados da folha de vegetacao)
    for (const id of natIds) this.textures.addBase64('natsrc_' + id, RPG.NATURE_ART[id].src);
    for (const id of bossIds) this.textures.addBase64('boss_' + id, RPG.BOSS_ART[id].src);
    // efeitos extraidos de folhas importadas (ex.: lua crescente da Lumi)
    for (const k in (RPG.FX_DATA || {})) this.textures.addBase64(k, RPG.FX_DATA[k]);
  }
  async buildAll(step) {
    try {
      await step(0.32, 'Preparando animações...', () => { RPG.registerCharTextures(this); RPG.registerNpcSheets(this); });
      await step(0.4, 'Pintando árvores, casas e criaturas...', () => RPG.Textures.generate(this));
      await step(0.7, 'Criando o terreno...', () => RPG.Terrain.buildAtlases(this));
      await step(0.9, 'Erguendo o Vale de Aurora...', () => { RPG.world = RPG.buildWorld(); });
      RPG.UI.loading(1, 'Pronto!');
      setTimeout(() => RPG.UI.showTitle(), 150);
    } catch (e) {
      console.error(e);
      RPG.UI.loading(1, 'Erro ao carregar: ' + e.message);
    }
  }
};
