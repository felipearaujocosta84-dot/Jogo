// Controlador de animações com transição suave (crossfade por pesos) entre AnimationGroups originais do GLB.
// Estados lógicos (idle, walk, attack...) são mapeados para nomes reais das animações;
// um estado sem animação correspondente (null) é ignorado com segurança — pronto para receber novas animações.
export class AnimationController {
  constructor(groups, map) {
    this.groups = groups; // Map nomeReal -> AnimationGroup
    this.map = map;       // { estado: { anim, loop, speed, from, to } | null }
    this.layers = [];
    this.current = null; this.state = null;
    this.paused = false;
  }
  has(state) { const d = this.map[state]; return !!(d && this.groups.get(d.anim)); }
  def(state) { return this.map[state]; }
  duration(state) {
    const d = this.map[state]; const g = d && this.groups.get(d.anim); if (!g) return 0;
    const fps = g.targetedAnimations[0]?.animation.framePerSecond || 30;
    return ((d.to ?? g.to) - (d.from ?? g.from)) / fps / (d.speed || 1);
  }

  play(state, opts = {}) {
    const d = this.map[state];
    if (!d) return false;
    const g = this.groups.get(d.anim);
    if (!g) return false;
    const loop = opts.loop ?? d.loop ?? true;
    const speed = opts.speed ?? d.speed ?? 1;
    const fade = Math.max(0.01, opts.fade ?? d.fade ?? 0.22);
    if (this.current && this.current.g === g && !opts.restart) {
      this.current.speed = speed; g.speedRatio = speed; this.state = state; this.current.onEnd = opts.onEnd || null;
      return true;
    }
    for (const l of this.layers) l.target = 0;
    let layer = this.layers.find((l) => l.g === g);
    const from = opts.from ?? d.from ?? g.from, to = opts.to ?? d.to ?? g.to;
    if (!layer) { layer = { g, w: 0 }; this.layers.push(layer); }
    else g.stop();
    g.start(loop, speed, from, to);
    g.weight = Math.max(layer.w, 0.0001);
    const fps = g.targetedAnimations[0]?.animation.framePerSecond || 30;
    Object.assign(layer, { target: 1, rate: 1 / fade, loop, speed, time: 0, from, to, fps, duration: (to - from) / fps / speed, onEnd: opts.onEnd || null, ended: false, endLead: Math.min(opts.endLead ?? 0.18, fade) });
    this.current = layer; this.state = state;
    return true;
  }

  // Congela a animação atual num quadro (ex.: postura de defesa mantida enquanto o botão está pressionado)
  hold(frameOffsetSeconds) {
    const l = this.current; if (!l) return;
    const f = l.from + frameOffsetSeconds * l.fps;
    l.g.goToFrame(Math.min(f, l.to)); l.g.pause(); l.held = true;
  }
  release() { const l = this.current; if (l && l.held) { l.g.play(l.loop); l.held = false; } }

  stateTime() { return this.current ? this.current.time : 0; }
  frame() { const l = this.current; return l ? l.from + Math.min(l.time * l.speed, (l.to - l.from) / l.fps) * l.fps : 0; }

  update(dt) {
    let total = 0;
    for (const l of this.layers) {
      if (l.w < l.target) l.w = Math.min(l.target, l.w + dt * l.rate);
      else if (l.w > l.target) l.w = Math.max(l.target, l.w - dt * (l.rate || 5));
      total += l.w;
    }
    for (let i = this.layers.length - 1; i >= 0; i--) {
      const l = this.layers[i];
      if (l.target === 0 && l.w <= 0.001) { l.g.stop(); this.layers.splice(i, 1); continue; }
      l.g.weight = total > 0 ? Math.max(0.0001, l.w / total) : 1;
    }
    const c = this.current;
    if (c && !c.held) {
      c.time += dt;
      if (!c.loop && !c.ended && c.time >= c.duration - c.endLead) {
        c.ended = true;
        const cb = c.onEnd; c.onEnd = null;
        if (cb) cb();
      }
    }
  }
  stopAll() { for (const l of this.layers) l.g.stop(); this.layers = []; this.current = null; this.state = null; }
}
