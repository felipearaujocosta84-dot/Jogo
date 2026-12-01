import * as B from '../core/babylon.js';

// Efeitos de combate: faíscas de impacto, explosões de esporos, brilho de nível e números de dano (DOM).
export class Effects {
  constructor(game) {
    this.game = game; this.scene = game.scene; this.layer = document.getElementById('floaters'); this.floaters = [];
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.tex = new B.DynamicTexture('fxDot', c, this.scene, false); this.tex.update(); this.tex.hasAlpha = true;
    this.hitPS = this._ps('hitFx', 160, new B.Color4(1, 0.85, 0.4, 1), new B.Color4(1, 0.4, 0.1, 0.8), 0.12, 0.3, 0.25, 0.5, 6);
    this.sporePS = this._ps('sporeFx', 300, new B.Color4(0.7, 0.4, 1, 0.8), new B.Color4(0.3, 0.9, 0.4, 0.6), 0.3, 0.8, 0.5, 1.1, 3);
    this.glowPS = this._ps('glowFx', 200, new B.Color4(1, 0.95, 0.5, 1), new B.Color4(0.5, 0.8, 1, 0.8), 0.1, 0.25, 0.6, 1.4, 2);
    this.glowPS.gravity = new B.Vector3(0, 2, 0);
  }
  _ps(name, cap, c1, c2, s1, s2, l1, l2, power) {
    const ps = new B.ParticleSystem(name, cap, this.scene); ps.particleTexture = this.tex;
    ps.color1 = c1; ps.color2 = c2; ps.colorDead = new B.Color4(c2.r, c2.g, c2.b, 0);
    ps.minSize = s1; ps.maxSize = s2; ps.minLifeTime = l1; ps.maxLifeTime = l2; ps.emitRate = 0;
    ps.minEmitPower = power * 0.4; ps.maxEmitPower = power; ps.gravity = new B.Vector3(0, -4, 0);
    ps.createSphereEmitter(0.3); ps.blendMode = B.ParticleSystem.BLENDMODE_ADD; ps.emitter = B.Vector3.Zero(); ps.start();
    return ps;
  }
  burst(ps, pos, n) { ps.emitter = pos.clone(); ps.manualEmitCount = n; }
  hit(pos) { this.burst(this.hitPS, pos, 26); }
  spores(pos, radius = 2) { this.sporePS.createSphereEmitter(radius * 0.6); this.burst(this.sporePS, pos, Math.round(40 * radius)); }
  glow(pos, n = 50) { this.burst(this.glowPS, pos, n); }
  text(worldPos, txt, cls = '') {
    const el = document.createElement('div'); el.className = 'floater ' + cls; el.textContent = txt; this.layer.appendChild(el);
    this.floaters.push({ el, pos: worldPos.clone(), t: 0 });
  }
  update(dt) {
    const cam = this.scene.activeCamera; if (!cam) return;
    const eng = this.scene.getEngine(); const w = eng.getRenderWidth(), h = eng.getRenderHeight(); const sx = window.innerWidth / w, sy = window.innerHeight / h;
    const vm = cam.getViewMatrix(), pm = cam.getProjectionMatrix(); const tm = vm.multiply(pm); const vp = cam.viewport.toGlobal(w, h);
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i]; f.t += dt; f.pos.y += dt * 1.2;
      if (f.t > 1.1) { f.el.remove(); this.floaters.splice(i, 1); continue; }
      const p = B.Vector3.Project(f.pos, B.Matrix.IdentityReadOnly, tm, vp);
      if (p.z < 0 || p.z > 1) { f.el.style.display = 'none'; continue; }
      f.el.style.display = ''; f.el.style.transform = `translate(${p.x * sx}px, ${p.y * sy}px) translate(-50%,-50%)`; f.el.style.opacity = String(1 - Math.max(0, f.t - 0.6) / 0.5);
    }
  }
}
