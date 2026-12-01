import * as B from '../core/babylon.js';

// Vento na vegetação: desloca os vértices no shader proporcionalmente à altura (base parada, topo balança).
// Funciona com materiais Standard e PBR, inclusive com thin instances. Custo: poucas instruções por vértice.
export class WindPlugin extends B.MaterialPluginBase {
  static time = 0;
  static gust = 1;
  constructor(material, strength = 0.02) {
    super(material, 'AuroraWind', 200, { AURORA_WIND: false });
    this.strength = strength;
    this._enable(true);
  }
  static apply(material, strength) {
    if (!material || material.pluginManager?.getPlugin('AuroraWind')) return;
    try { new WindPlugin(material, strength); } catch (e) { console.warn('Vento indisponível neste material', e); }
  }
  getClassName() { return 'WindPlugin'; }
  isCompatible(lang) { return lang === B.ShaderLanguage.GLSL; }
  prepareDefines(defines) { defines.AURORA_WIND = true; }
  getUniforms() {
    return {
      ubo: [{ name: 'windTime', size: 1, type: 'float' }, { name: 'windStrength', size: 1, type: 'float' }],
      vertex: '#ifdef AURORA_WIND\nuniform float windTime;\nuniform float windStrength;\n#endif\n'
    };
  }
  bindForSubMesh(ubo) { ubo.updateFloat('windTime', WindPlugin.time); ubo.updateFloat('windStrength', this.strength * WindPlugin.gust); }
  getCustomCode(type) {
    if (type !== 'vertex') return null;
    return {
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
#ifdef AURORA_WIND
  float wh = max(positionUpdated.y, 0.0);
  float wph = worldPos.x * 0.13 + worldPos.z * 0.09;
  float wsw = sin(windTime * 1.6 + wph) * 0.65 + sin(windTime * 3.7 + wph * 2.3) * 0.35;
  worldPos.xz += vec2(0.8, 0.6) * (wsw * windStrength * wh * wh);
#endif
`
    };
  }
}
