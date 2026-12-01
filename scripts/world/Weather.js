import * as B from '../core/babylon.js';
import { clamp, lerp } from '../core/MathUtil.js';

// Clima dinâmico: limpo, nublado, chuva, tempestade (com relâmpagos) e névoa.
// Cada região tem tendência própria (selva chove mais, floresta tem mais névoa).
export const WEATHER = {
  clear:  { name: 'Céu limpo', icon: '☀️', clouds: 0.25, dim: 0,    rain: 0,   fog: 0.0016 },
  cloudy: { name: 'Nublado',   icon: '⛅', clouds: 0.7,  dim: 0.35, rain: 0,   fog: 0.0022 },
  rain:   { name: 'Chuva',     icon: '🌧️', clouds: 0.95, dim: 0.7,  rain: 0.7, fog: 0.0036 },
  storm:  { name: 'Tempestade', icon: '⛈️', clouds: 1.0,  dim: 0.85, rain: 1.0, fog: 0.0045 },
  fog:    { name: 'Névoa',     icon: '🌫️', clouds: 0.55, dim: 0.3,  rain: 0,   fog: 0.011 }
};
const BIAS = {
  meadow: { clear: 5, cloudy: 3, rain: 2, storm: 0.6, fog: 1 },
  forest: { clear: 3, cloudy: 3, rain: 2, storm: 0.5, fog: 3 },
  jungle: { clear: 2, cloudy: 2, rain: 4, storm: 1.5, fog: 2 },
  japan:  { clear: 5, cloudy: 3, rain: 2, storm: 0.5, fog: 1.5 },
  mountain: { clear: 3, cloudy: 3, rain: 1, storm: 1, fog: 3 }
};

export class Weather {
  constructor(scene, dayNight, quality, audio) {
    this.scene = scene; this.dn = dayNight; this.quality = quality; this.audio = audio;
    this.state = 'clear'; this.timer = 0; this.nextChange = 3; // horas de jogo
    this.cur = { clouds: 0.25, dim: 0, rain: 0, fog: 0.0016 };
    this.biome = 'meadow';
    scene.fogMode = B.Scene.FOGMODE_EXP2; scene.fogDensity = 0.0016;
    this.rainSys = this._makeRain();
    this.thunderTimer = 5;
  }
  _makeRain() {
    const scene = this.scene;
    const ps = new B.ParticleSystem('rain', this.quality.rainDrops, scene);
    const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 64); grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(1, 'rgba(220,230,255,0.85)');
    g.fillStyle = grad; g.fillRect(3, 0, 2, 64);
    ps.particleTexture = new B.DynamicTexture('rainTex', c, scene, false); ps.particleTexture.update();
    ps.particleTexture.hasAlpha = true;
    this.rainEmitter = new B.TransformNode('rainEmitter', scene);
    ps.emitter = B.Vector3.Zero();
    ps.minEmitBox = new B.Vector3(-22, 14, -22); ps.maxEmitBox = new B.Vector3(22, 18, 22);
    // gotas nascem num anel ao redor da câmera (nunca coladas nela, o que viraria uma "parede" esticada)
    ps.startPositionFunction = (wm, pos) => {
      const a = Math.random() * Math.PI * 2, d = 3 + Math.sqrt(Math.random()) * 19; const c = this.rainCenter || B.Vector3.Zero();
      pos.set(c.x + Math.cos(a) * d, c.y + 12 + Math.random() * 5, c.z + Math.sin(a) * d);
    };
    ps.direction1 = new B.Vector3(-1.5, -28, -0.5); ps.direction2 = new B.Vector3(1.5, -32, 0.5);
    ps.minSize = 0.05; ps.maxSize = 0.08; ps.minScaleY = 9; ps.maxScaleY = 14;
    ps.minLifeTime = 0.6; ps.maxLifeTime = 0.75; ps.emitRate = 0; ps.updateSpeed = 0.016;
    ps.billboardMode = B.ParticleSystem.BILLBOARDMODE_Y;
    ps.color1 = new B.Color4(0.8, 0.85, 1, 0.55); ps.color2 = new B.Color4(0.7, 0.75, 0.9, 0.4); ps.colorDead = new B.Color4(0.7, 0.75, 0.9, 0);
    ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
    ps.start();
    return ps;
  }
  set(state) { if (WEATHER[state]) { this.state = state; this.timer = 0; this.nextChange = 2 + Math.random() * 5; } }
  get info() { return WEATHER[this.state]; }

  update(dt, camPos, gameHoursDelta) {
    this.timer += gameHoursDelta;
    if (this.timer > this.nextChange) {
      const bias = BIAS[this.biome] || BIAS.meadow; const total = Object.values(bias).reduce((a, b) => a + b, 0);
      let r = Math.random() * total; let pick = 'clear';
      for (const [k, v] of Object.entries(bias)) { r -= v; if (r <= 0) { pick = k; break; } }
      this.set(pick);
    }
    const t = WEATHER[this.state]; const k = clamp(dt * 0.15, 0, 1);
    for (const key of ['clouds', 'dim', 'rain']) this.cur[key] = lerp(this.cur[key], t[key], k);
    this.cur.fog = lerp(this.cur.fog, t.fog * (this.biome === 'forest' ? 1.25 : 1), k);
    this.dn.weatherDim = this.cur.dim; this.dn.sky.u.clouds = this.cur.clouds;
    this.scene.fogDensity = this.cur.fog * (this.dn.isNight ? 1.25 : 1);
    this.rainSys.emitRate = this.cur.rain * this.quality.rainDrops * 1.3;
    this.rainCenter = camPos;
    if (this.audio) this.audio.setRain(this.cur.rain);
    if (this.state === 'storm') {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) { this.dn.lightning = 1; this.thunderTimer = 6 + Math.random() * 14; setTimeout(() => this.audio?.play('thunder'), 400 + Math.random() * 1500); }
    }
  }
  serialize() { return { state: this.state, timer: this.timer, next: this.nextChange }; }
  restore(d) { if (d && WEATHER[d.state]) { this.state = d.state; this.timer = d.timer || 0; this.nextChange = d.next || 3; Object.assign(this.cur, WEATHER[d.state]); } }
}
