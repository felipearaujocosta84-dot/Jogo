import * as B from '../core/babylon.js';

// Cúpula do céu com gradiente, sol, lua, estrelas e nuvens procedurais (um único shader barato).
B.Effect.ShadersStore.auroraSkyVertexShader = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 vDir;
void main(){ vDir = normalize(position); gl_Position = worldViewProjection * vec4(position,1.0); gl_Position.z = gl_Position.w*0.9999; }`;
B.Effect.ShadersStore.auroraSkyFragmentShader = `
precision highp float;
varying vec3 vDir;
uniform vec3 zenith; uniform vec3 horizon; uniform vec3 groundCol; uniform vec3 sunDir; uniform vec3 sunCol;
uniform float stars; uniform float clouds; uniform float time; uniform float cloudBright;
float h(vec3 p){ p=fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453), b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5453);
  float c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5453), d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5453);
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=n2(p)*a; p*=2.03; a*=0.5; } return s; }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(horizon, zenith, pow(clamp(y,0.0,1.0), 0.55));
  col = mix(col, groundCol, smoothstep(0.0,-0.25,y));
  float sd = max(dot(d, sunDir), 0.0);
  col += sunCol * (pow(sd, 900.0)*6.0 + pow(sd, 14.0)*0.35 + pow(sd,3.0)*0.12) * step(-0.05, sunDir.y+0.1);
  // lua (oposta ao sol)
  float md = max(dot(d, -sunDir), 0.0);
  col += vec3(0.85,0.9,1.0) * pow(md, 1500.0) * 2.5 * stars;
  col += vec3(0.25,0.3,0.45) * pow(md, 30.0) * 0.25 * stars;
  // estrelas
  if (stars > 0.01 && y > 0.0) { vec3 p = floor(d*220.0); float s = h(p); col += vec3(step(0.9975, s)) * stars * (0.6+0.4*sin(time*2.0+s*50.0)) * smoothstep(0.0,0.3,y); }
  // nuvens
  if (y > 0.0) {
    vec2 uv = d.xz / (y + 0.12) * 1.6 + vec2(time*0.012, time*0.004);
    float c = fbm(uv);
    float cov = smoothstep(1.0 - clouds*0.85 - 0.15, 1.05 - clouds*0.5, c);
    vec3 cc = mix(vec3(cloudBright), sunCol*0.9+vec3(0.15), pow(sd,6.0)*0.6);
    col = mix(col, cc, cov * smoothstep(0.0, 0.18, y) * 0.92);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export class Sky {
  constructor(scene) {
    this.mesh = B.MeshBuilder.CreateSphere('sky', { diameter: 1600, segments: 16, sideOrientation: B.Mesh.BACKSIDE }, scene);
    this.mesh.infiniteDistance = true; this.mesh.isPickable = false; this.mesh.applyFog = false;
    const mat = new B.ShaderMaterial('skyMat', scene, { vertex: 'auroraSky', fragment: 'auroraSky' }, {
      attributes: ['position'], uniforms: ['worldViewProjection', 'zenith', 'horizon', 'groundCol', 'sunDir', 'sunCol', 'stars', 'clouds', 'time', 'cloudBright']
    });
    mat.backFaceCulling = false; mat.disableDepthWrite = true; mat.fogEnabled = false;
    this.mesh.material = mat; this.mesh.renderingGroupId = 0;
    this.mat = mat;
    this.u = { zenith: new B.Color3(), horizon: new B.Color3(), groundCol: new B.Color3(0.2, 0.22, 0.2), sunDir: new B.Vector3(0, 1, 0), sunCol: new B.Color3(1, 1, 1), stars: 0, clouds: 0.3, cloudBright: 1 };
  }
  update(time) {
    const m = this.mat, u = this.u;
    m.setColor3('zenith', u.zenith); m.setColor3('horizon', u.horizon); m.setColor3('groundCol', u.groundCol);
    m.setVector3('sunDir', u.sunDir); m.setColor3('sunCol', u.sunCol);
    m.setFloat('stars', u.stars); m.setFloat('clouds', u.clouds); m.setFloat('time', time); m.setFloat('cloudBright', u.cloudBright);
  }
}
