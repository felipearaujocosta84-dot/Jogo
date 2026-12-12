// Shader de pos-processamento (WebGL) da camera: cor ambiente conforme horario/estacao/clima,
// nevoa atmosferica, raios de sol, vinheta (profundidade) e clarao dos relampagos.
// So mexe na COR de cada pixel (nao desfoca nada): a pixel art continua nitida.
// Desligavel em Configuracoes > Graficos > Shaders. Sem WebGL (canvas), o jogo segue sem ele.
RPG.Shaders = (() => {
  const FRAG = `
precision mediump float;
uniform sampler2D uMainSampler;
varying vec2 outTexCoord;
uniform float uTime, uSat, uContrast, uVig, uFlash, uRays, uFog, uLite;
uniform vec3 uTint, uFogCol;
uniform vec2 uRes, uScroll;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 uv = outTexCoord;
  vec4 c = texture2D(uMainSampler, uv);
  vec3 col = c.rgb;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSat);
  col = (col - 0.5) * uContrast + 0.5;
  col *= uTint;
  // y de cima para baixo na tela
  float sy = 1.0 - uv.y;
  // nevoa: manchas que andam com a camera (ficam presas ao mundo) e mais densas no alto da tela
  if (uFog > 0.001) {
    vec2 p = uv * uRes / 260.0 + uScroll / 260.0;
    float n = uLite > 0.5 ? 0.6 : noise(p + vec2(uTime * 0.03, 0.0)) * 0.65 + noise(p * 2.3 - vec2(0.0, uTime * 0.02)) * 0.35;
    float f = uFog * (0.45 + 0.55 * n) * (0.75 + 0.25 * (1.0 - sy));
    col = mix(col, uFogCol, clamp(f, 0.0, 0.85));
  }
  // raios de sol: faixas diagonais suaves que se movem devagar
  if (uRays > 0.001) {
    float b = sin((uv.x * 1.3 + sy * 0.9) * 10.0 + uTime * 0.12) * 0.5 + 0.5;
    b *= sin((uv.x * 0.7 - sy * 0.4) * 6.0 - uTime * 0.07) * 0.5 + 0.5;
    col += vec3(1.0, 0.93, 0.7) * smoothstep(0.35, 1.0, b) * uRays * 0.16 * (1.0 - sy * 0.6);
  }
  // vinheta: bordas um pouco mais escuras dao profundidade
  vec2 d = uv - 0.5; col *= 1.0 - uVig * dot(d, d) * 1.5;
  col += vec3(0.85, 0.9, 1.0) * uFlash;
  gl_FragColor = vec4(col, c.a);
}`;
  let Cls = null, cur = { tint: [1, 1, 1], sat: 1, con: 1, vig: 0.3, fog: 0, fogCol: [0.8, 0.84, 0.9], rays: 0, flash: 0 };
  function define() {
    if (Cls || !Phaser.Renderer || !Phaser.Renderer.WebGL || !Phaser.Renderer.WebGL.Pipelines.PostFXPipeline) return Cls;
    Cls = class AtmosFX extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
      constructor(game) { super({ game, name: 'AtmosFX', fragShader: FRAG }); this.u = cur; this.t0 = 0; }
      onPreRender() {
        const u = this.u, cam = RPG.scene && RPG.scene.cameras.main;
        this.set1f('uTime', (performance.now() / 1000) % 1000);
        this.set3f('uTint', u.tint[0], u.tint[1], u.tint[2]);
        this.set1f('uSat', u.sat); this.set1f('uContrast', u.con); this.set1f('uVig', u.vig);
        this.set1f('uFog', u.fog); this.set3f('uFogCol', u.fogCol[0], u.fogCol[1], u.fogCol[2]);
        this.set1f('uRays', u.rays); this.set1f('uFlash', u.flash); this.set1f('uLite', RPG.LOW ? 1 : 0);
        this.set2f('uRes', this.renderer.width, this.renderer.height);
        this.set2f('uScroll', cam ? cam.scrollX * cam.zoom : 0, cam ? -cam.scrollY * cam.zoom : 0);
      }
    };
    return Cls;
  }
  function enabled() {
    const q = RPG.Settings.data.shaders;
    if (q === false || q === 'off') return false;
    if (q === 'auto' || q === undefined) return !RPG.LOW;
    return true;
  }
  function attach(scene) {
    const r = scene.game.renderer;
    if (!r || r.type !== Phaser.WEBGL || !enabled() || !define()) return false;
    try {
      if (!r.pipelines.postPipelineClasses.has('AtmosFX')) r.pipelines.addPostPipeline('AtmosFX', Cls);
      scene.cameras.main.setPostPipeline('AtmosFX'); scene.atmos = true; return true;
    } catch (e) { console.warn('shader indisponivel', e); return false; }
  }
  function detach(scene) { try { scene.cameras.main.removePostPipeline('AtmosFX'); } catch (e) { } scene.atmos = false; }
  const lerp = RPG.util.lerp, lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  // calcula a "receita" de cor do momento e suaviza a transicao
  function update(scene, dt) {
    if (!scene.atmos) return;
    const st = RPG.state, h = (st.time / 60) % 24, area = scene.area, W = RPG.Weather, season = RPG.Calendar.now().season;
    let tint = [1.02, 1.01, 0.98], sat = 1.08, con = 1.04, vig = 0.32, fog = 0, fogCol = [0.84, 0.88, 0.93], rays = 0;
    if (area === 'cave') { tint = [0.92, 0.92, 1.06]; sat = 0.85; vig = 0.6; }
    else if (area !== 'world') { tint = [1.04, 1.0, 0.94]; sat = 1.02; vig = 0.42; }
    else {
      // horario
      if (h >= 20 || h < 4.5) { tint = [0.8, 0.86, 1.08]; sat = 0.78; vig = 0.5; fogCol = [0.18, 0.22, 0.34]; }
      else if (h < 7) { const k = (h - 4.5) / 2.5; tint = lerp3([0.8, 0.86, 1.08], [1.06, 0.98, 0.96], k); sat = lerp(0.78, 1.02, k); fogCol = [0.9, 0.82, 0.86]; }
      else if (h >= 17 && h < 20) { const k = (h - 17) / 3; tint = lerp3([1.07, 0.98, 0.9], [0.8, 0.86, 1.08], Math.max(0, k * 1.4 - 0.4)); sat = lerp(1.12, 0.8, k); fogCol = [0.95, 0.78, 0.68]; }
      // estacao
      if (season === 'inverno') { tint = [tint[0] * 0.97, tint[1] * 0.99, tint[2] * 1.05]; sat *= 0.82; }
      else if (season === 'outono') { tint = [tint[0] * 1.04, tint[1] * 1.0, tint[2] * 0.93]; sat *= 1.04; }
      else if (season === 'verao') { tint = [tint[0] * 1.02, tint[1] * 1.01, tint[2] * 0.97]; sat *= 1.06; }
      // clima
      const P = W.precipAt(scene.zone);
      if (P) { sat *= P.storm ? 0.62 : 0.8; tint = [tint[0] * 0.94, tint[1] * 0.97, tint[2] * 1.03]; con *= 0.97; }
      else if (st.weather === 'cloudy') sat *= 0.9;
      fog = (scene.wfx ? scene.wfx.fogAmt || 0 : 0) * 0.32;
      if (P && P.type === 'snow') { fog = Math.max(fog, P.lv * 0.08); fogCol = h >= 20 || h < 5 ? [0.3, 0.34, 0.45] : [0.88, 0.92, 0.98]; }
      // raios de sol entre as arvores (floresta, dia limpo) e luz baixa no amanhecer/entardecer
      const clear = st.weather === 'clear';
      if (clear && (scene.zone === 'floresta' || scene.zone === 'ruinas') && h >= 7 && h < 18) rays = 0.9;
      else if (clear && ((h >= 6 && h < 8.5) || (h >= 16.5 && h < 18.8))) rays = 0.55;
    }
    const k = Math.min(1, dt / 600);
    cur.tint = lerp3(cur.tint, tint, k); cur.sat = lerp(cur.sat, sat, k); cur.con = lerp(cur.con, con, k); cur.vig = lerp(cur.vig, vig, k);
    cur.fog = lerp(cur.fog, fog, k); cur.fogCol = lerp3(cur.fogCol, fogCol, k); cur.rays = lerp(cur.rays, rays, k);
    cur.flash = scene.wfx ? scene.wfx.flash * 0.22 : 0;
  }
  return { attach, detach, update, enabled };
})();
