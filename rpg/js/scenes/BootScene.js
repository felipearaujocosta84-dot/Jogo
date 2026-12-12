// Cena de carregamento: sprites dos personagens, texturas procedurais, terreno e mapa.
RPG.BootScene = class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const ids = RPG.CHAR_ORDER.slice();
    const npcIds = Object.keys(RPG.NPC_SHEET_DATA || {});
    let left = ids.length + npcIds.length;
    const step = (p, msg, fn) => new Promise((res, rej) => { RPG.UI.loading(p, msg); setTimeout(() => { try { fn(); res(); } catch (e) { rej(e); } }, 30); });
    const onAdd = (key) => {
      if (!key.startsWith('char_') && !key.startsWith('npcs_')) return;
      left--; RPG.UI.loading(0.05 + 0.25 * (1 - left / (ids.length + npcIds.length)), 'Carregando personagens...');
      if (left === 0) { this.textures.off('addtexture', onAdd); this.buildAll(step); }
    };
    this.textures.on('addtexture', onAdd);
    for (const id of ids) this.textures.addBase64('char_' + id, RPG.SPRITE_DATA[id]);
    // folhas de sprite dos 30 NPCs (96x128 por quadro)
    for (const id of npcIds) this.textures.addBase64('npcs_' + id, RPG.NPC_SHEET_DATA[id]);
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
