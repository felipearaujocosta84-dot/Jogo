import * as B from '../core/babylon.js';
import { clamp, lerp } from '../core/MathUtil.js';

// Ciclo de dia e noite: 1 minuto real = 1 hora no jogo (dia completo em 24 minutos).
// Fases: amanhecer (5h-7h), dia (7h-17h), pôr do sol (17h-19h), noite (19h-5h).
const C = (r, g, b) => new B.Color3(r / 255, g / 255, b / 255);
const KEYS = [
  { h: 0,  zen: C(6, 10, 26),    hor: C(18, 26, 48),   sun: C(70, 90, 140),  sunI: 0.22, hemiS: C(50, 62, 100),  hemiG: C(14, 16, 24), hemiI: 0.42, fog: C(16, 22, 38),   stars: 1 },
  { h: 4.6, zen: C(10, 16, 38),  hor: C(30, 38, 62),   sun: C(80, 96, 140),  sunI: 0.22, hemiS: C(56, 66, 104),  hemiG: C(16, 18, 26), hemiI: 0.42, fog: C(24, 30, 48),   stars: 0.9 },
  { h: 5.8, zen: C(60, 84, 140), hor: C(240, 150, 110), sun: C(255, 160, 110), sunI: 0.7, hemiS: C(170, 140, 150), hemiG: C(60, 50, 48), hemiI: 0.55, fog: C(200, 150, 140), stars: 0.2 },
  { h: 7.5, zen: C(70, 130, 210), hor: C(190, 215, 240), sun: C(255, 236, 210), sunI: 1.5, hemiS: C(190, 210, 240), hemiG: C(90, 84, 66), hemiI: 0.7, fog: C(186, 208, 232), stars: 0 },
  { h: 12, zen: C(56, 120, 214),  hor: C(178, 210, 240), sun: C(255, 248, 232), sunI: 1.8, hemiS: C(200, 218, 245), hemiG: C(96, 90, 70), hemiI: 0.72, fog: C(184, 206, 232), stars: 0 },
  { h: 16.5, zen: C(64, 118, 200), hor: C(200, 210, 228), sun: C(255, 232, 196), sunI: 1.55, hemiS: C(196, 206, 230), hemiG: C(96, 86, 66), hemiI: 0.68, fog: C(196, 206, 222), stars: 0 },
  { h: 18.2, zen: C(60, 70, 130), hor: C(250, 130, 70),  sun: C(255, 130, 60),  sunI: 0.9, hemiS: C(190, 130, 120), hemiG: C(70, 50, 40), hemiI: 0.55, fog: C(210, 130, 100), stars: 0.1 },
  { h: 19.6, zen: C(20, 26, 60),  hor: C(70, 60, 90),   sun: C(110, 110, 160), sunI: 0.3, hemiS: C(80, 80, 120),  hemiG: C(20, 20, 28), hemiI: 0.45, fog: C(40, 40, 64),   stars: 0.7 },
  { h: 24, zen: C(6, 10, 26),     hor: C(18, 26, 48),   sun: C(70, 90, 140),  sunI: 0.22, hemiS: C(50, 62, 100),  hemiG: C(14, 16, 24), hemiI: 0.42, fog: C(16, 22, 38),   stars: 1 }
];

export class DayNight {
  constructor(scene, sky) {
    this.scene = scene; this.sky = sky;
    this.hour = 8; this.day = 1; this.speed = 1 / 60; // horas por segundo real
    this.hemi = new B.HemisphericLight('hemi', new B.Vector3(0.2, 1, 0.1), scene);
    this.sun = new B.DirectionalLight('sun', new B.Vector3(-0.4, -1, 0.3), scene);
    this.sun.position = new B.Vector3(40, 80, -30);
    this.sun.shadowMinZ = 1; this.sun.shadowMaxZ = 220;
    this.fogColor = new B.Color3(); this.cur = {};
    this.weatherDim = 0; this.weatherFogTint = 0;
    this.lightning = 0;
  }
  get phase() { const h = this.hour; return h >= 5 && h < 7 ? 'Amanhecer' : h >= 7 && h < 17 ? 'Dia' : h >= 17 && h < 19 ? 'Pôr do sol' : 'Noite'; }
  get isNight() { return this.hour >= 19.5 || this.hour < 5.5; }
  sample() {
    const h = this.hour; let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) if (h >= KEYS[i].h && h <= KEYS[i + 1].h) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = (h - a.h) / (b.h - a.h || 1);
    const o = {};
    for (const k of ['zen', 'hor', 'sun', 'hemiS', 'hemiG', 'fog']) o[k] = B.Color3.Lerp(a[k], b[k], t);
    for (const k of ['sunI', 'hemiI', 'stars']) o[k] = lerp(a[k], b[k], t);
    return o;
  }
  update(dt, target) {
    this.hour += dt * this.speed;
    if (this.hour >= 24) { this.hour -= 24; this.day++; }
    const s = this.sample(); this.cur = s;
    // direção do sol (nasce no leste às 6h, se põe no oeste às 18h); à noite a luz direcional vira luar
    const ang = (this.hour - 6) / 12 * Math.PI;
    const sunDir = new B.Vector3(Math.cos(ang) * 0.8, Math.sin(ang), 0.35).normalize();
    const lightDir = sunDir.y > 0.08 ? sunDir : new B.Vector3(-sunDir.x * 0.6, Math.max(0.35, -sunDir.y), 0.4).normalize();
    this.sun.direction = lightDir.scale(-1);
    if (target) this.sun.position = target.add(lightDir.scale(90));
    const dim = 1 - this.weatherDim * 0.65;
    this.sun.diffuse = s.sun; this.sun.intensity = s.sunI * dim * (sunDir.y > 0.08 ? 1 : 0.8);
    this.sun.specular = s.sun.scale(0.4);
    this.hemi.diffuse = s.hemiS; this.hemi.groundColor = s.hemiG; this.hemi.intensity = s.hemiI * (1 - this.weatherDim * 0.35) + this.lightning * 2.5;
    const grey = new B.Color3(0.55, 0.58, 0.62).scale(Math.max(0.25, s.sunI / 1.8));
    const fog = B.Color3.Lerp(s.fog, grey, this.weatherDim * 0.8);
    this.scene.fogColor.copyFrom(fog); this.fogColor.copyFrom(fog);
    const u = this.sky.u;
    u.zenith.copyFrom(B.Color3.Lerp(s.zen, grey.scale(0.9), this.weatherDim * 0.8));
    u.horizon.copyFrom(B.Color3.Lerp(s.hor, fog, 0.25 + this.weatherDim * 0.6));
    u.groundCol.copyFrom(fog.scale(0.7));
    u.sunDir.copyFrom(sunDir); u.sunCol.copyFrom(s.sun.scale(1 - this.weatherDim * 0.7));
    u.stars = s.stars * (1 - this.weatherDim); u.cloudBright = clamp(0.35 + s.sunI * 0.4, 0.2, 1) * (1 - this.weatherDim * 0.35);
    this.scene.ambientColor = s.hemiG.scale(0.6);
    this.scene.clearColor = new B.Color4(fog.r, fog.g, fog.b, 1);
    if (this.lightning > 0) this.lightning = Math.max(0, this.lightning - dt * 4);
  }
}
