// Configurações persistentes do jogador e predefinições de qualidade gráfica.
const KEY = 'aurora_settings_v1';
const DEFAULTS = { quality: 'auto', sensitivity: 1, invertY: false, showFps: false, volume: 0.7, music: 0.5, hdModels: false, fpsCap: 60, cameraDistance: 5.2 };

export const QUALITY_PRESETS = {
  low:    { name: 'Baixa', hwScale: 1.0, maxDpr: 1.0, shadows: 0,    shadowDist: 0,  maxNpcs: 8,  npcRadius: 45, vegDensity: 0.45, vegRange: 0.6, terrainTex: 1024, rainDrops: 500,  glow: false, viewDist: 380 },
  medium: { name: 'Média', hwScale: 1.0, maxDpr: 1.5, shadows: 1024, shadowDist: 40, maxNpcs: 14, npcRadius: 60, vegDensity: 0.8,  vegRange: 0.85, terrainTex: 1024, rainDrops: 1000, glow: false, viewDist: 520 },
  high:   { name: 'Alta',  hwScale: 1.0, maxDpr: 2.0, shadows: 2048, shadowDist: 55, maxNpcs: 22, npcRadius: 75, vegDensity: 1.0,  vegRange: 1.0, terrainTex: 2048, rainDrops: 1800, glow: true,  viewDist: 700 }
};

export class Settings {
  constructor() {
    this.data = { ...DEFAULTS };
    try { Object.assign(this.data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* armazenamento indisponível */ }
    if (import.meta.env.VITE_NO_HD) this.data.hdModels = false; // APK leva só as versões mobile
  }
  get(k) { return this.data[k]; }
  set(k, v) { this.data[k] = v; try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignora */ } }
  resolveQuality() {
    let q = this.data.quality;
    if (q === 'auto') {
      const mem = navigator.deviceMemory || 4; const cores = navigator.hardwareConcurrency || 4;
      const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
      q = !mobile ? 'high' : (mem >= 6 && cores >= 8 ? 'medium' : 'low');
    }
    return { id: q, ...QUALITY_PRESETS[q] };
  }
}
export const settings = new Settings();
