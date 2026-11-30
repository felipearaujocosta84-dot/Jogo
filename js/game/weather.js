/* FOOTBALL CAREER 3D - clima da partida e umidade do gramado (v6.0)
   Lógica pura (sem gráficos): o motor da partida usa a umidade para a física e a cena 3D usa
   a intensidade da chuva, as nuvens e os raios para o visual.
   - rain: intensidade da chuva agora (0-1)      - cloud: cobertura de nuvens (0-1)
   - wet: umidade do gramado (0-1 = 0-100%), sobe com a intensidade e a duração da chuva e seca devagar
   - dynamic: a chuva pode começar, aumentar, diminuir e parar durante o jogo */
(function (FC) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TYPES = [
    { id: 'clear', label: 'Céu limpo', rain: 0, cloud: 0.05 },
    { id: 'cloudy', label: 'Nublado', rain: 0, cloud: 0.85 },
    { id: 'light', label: 'Chuva fraca', rain: 0.3, cloud: 0.9 },
    { id: 'moderate', label: 'Chuva moderada', rain: 0.6, cloud: 0.95 },
    { id: 'heavy', label: 'Chuva forte', rain: 0.85, cloud: 1 },
    { id: 'storm', label: 'Tempestade', rain: 1, cloud: 1, storm: true }
  ];
  const byId = {}; TYPES.forEach((t) => { byId[t.id] = t; });
  // taxas em segundos de jogo (90 min = 5400 s)
  const WET_RATE = 0.0008;     // chuva forte (1.0) enxarca o gramado em ~21 min de jogo
  const DRY_RATE = 0.00007;    // sem chuva o gramado seca devagar
  const RAIN_RATE = 0.0014;    // a chuva muda de intensidade em ~12 min de jogo

  function typeOf(rain, cloud, storm) {
    if (storm && rain > 0.75) return byId.storm;
    if (rain >= 0.75) return byId.heavy;
    if (rain >= 0.45) return byId.moderate;
    if (rain >= 0.08) return byId.light;
    return cloud > 0.5 ? byId.cloudy : byId.clear;
  }

  const Weather = {
    TYPES,
    // o: { type: id de TYPES, dynamic: bool, seed, wet (umidade inicial opcional) }
    create(o) {
      o = o || {};
      const T = byId[o.type] || byId.clear;
      const rng = FC.makeRng(o.seed || 7);
      const W = { rain: T.rain, cloud: T.cloud, storm: !!T.storm, target: T.rain, tCloud: T.cloud, dynamic: !!o.dynamic, rng, next: 0, flash: 0, log: [] };
      // se já chovia antes do jogo, o gramado começa úmido
      W.wet = o.wet != null ? clamp(o.wet, 0, 1) : clamp(T.rain * 0.45, 0, 1);
      W.type = typeOf(W.rain, W.cloud, W.storm).id;
      W.next = W.dynamic ? 360 + rng() * 900 : Infinity;
      return W;
    },
    // avança o clima em segundos de jogo; devolve o novo tipo quando muda
    step(W, gdt) {
      if (!W) return null;
      if (W.dynamic) {
        W.next -= gdt;
        if (W.next <= 0) {
          const r = W.rng();
          // começa, aumenta, diminui ou para
          if (W.target < 0.05) W.target = r < 0.55 ? 0.25 + W.rng() * 0.6 : 0;
          else if (r < 0.3) W.target = 0;
          else if (r < 0.65) W.target = clamp(W.target + 0.25 + W.rng() * 0.3, 0, 1);
          else W.target = clamp(W.target - 0.25 - W.rng() * 0.2, 0, 1);
          W.storm = W.target > 0.8 && W.rng() < 0.4;
          W.tCloud = W.target > 0.05 ? 0.9 + W.target * 0.1 : (W.rng() < 0.5 ? 0.7 : 0.2);
          W.next = 420 + W.rng() * 1100;
        }
        const d = W.target - W.rain, st = RAIN_RATE * gdt;
        W.rain = Math.abs(d) <= st ? W.target : W.rain + Math.sign(d) * st;
        W.cloud += clamp(W.tCloud - W.cloud, -st, st);
      }
      W.wet = clamp(W.wet + (W.rain > 0.02 ? WET_RATE * W.rain * (0.6 + 0.4 * W.rain) : -DRY_RATE) * gdt, 0, 1);
      const t = typeOf(W.rain, W.cloud, W.storm).id;
      if (t !== W.type) { const old = W.type; W.type = t; W.log.push({ from: old, to: t, wet: Math.round(W.wet * 100) }); return t; }
      return null;
    },
    label(W) { return (byId[W.type] || byId.clear).label; },
    typeLabel(id) { return (byId[id] || byId.clear).label; },
    pct(W) { return Math.round((W ? W.wet : 0) * 100); },
    typeOf
  };
  FC.Weather = Weather;
})(window.FC = window.FC || {});
