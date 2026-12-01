/* FOOTBALL CAREER 3D - animações REAIS do modelo das jogadoras (v9.0)
   Usa os clipes que vieram no FBX do Meshy/Mixamo (convertido por tools/fbx2glb.py): Running, Walking,
   Idle_Step_Turn_Left, Standard_Forward_Charge_inplace (e Thoughtful_Walk, guardado mas sem uso em campo).

   - O arquivo é carregado UMA vez; os quadros de cada clipe são copiados para tabelas (Float32Array) compartilhadas
     por todas as jogadoras. Cada jogadora só guarda a sua fase e os pesos: nada de AnimationGroup por jogadora.
   - Locomoção: parada (pose inicial do clipe de idle) -> caminhada -> corrida -> arrancada (Charge), misturadas pela
     velocidade real, com a passada sincronizada (mesmo pé à frente nos dois clipes) e a velocidade do clipe
     ajustada à do motor (o pé não desliza). O deslocamento do clipe (root motion) é retirado: quem move a jogadora
     é o motor da partida.
   - Giro parado: Idle_Step_Turn_Left quando a jogadora gira para a esquerda sem sair do lugar (o giro do quadril
     é retirado do clipe; quem gira o corpo é o motor). Não existe "Turn Right" no arquivo: o giro para a direita usa
     a pose parada (o clipe NÃO é espelhado nem inventado).
   - Ações de futebol (passe, chute, drible, desarme, carrinho, cabeceio, defesa da goleira, comemoração...):
     o arquivo NÃO tem esses clipes. Elas continuam com as animações procedurais que o jogo já tinha (js/render/anims.js,
     aplicadas ao esqueleto por retargeting). SLOTS abaixo já está pronto: se um GLB futuro trouxer um clipe com um
     desses nomes, ele passa a ser usado automaticamente no lugar da versão procedural. */
(function (FC) {
  'use strict';
  const U = FC.U;

  // nome do papel -> pedaços de nome de clipe aceitos (minúsculas; o primeiro que existir no arquivo é usado)
  const SLOTS = {
    idle: ['idle_breath', 'breathing_idle', 'idle'],
    walk: ['walking', 'walk'],
    run: ['running', 'run'],
    sprint: ['charge', 'sprint'],
    turnL: ['turn_left', 'turnleft'],
    turnR: ['turn_right', 'turnright'],
    // ---- prontos para clipes futuros (hoje não existem no arquivo -> animação procedural) ----
    runBall: ['dribble_run', 'running_with_ball', 'run_ball'],
    pass: ['soccer_pass', 'pass'],
    longpass: ['long_pass', 'soccer_pass', 'pass'],
    shoot: ['soccer_shot', 'shot', 'shoot', 'kick'],
    skill: ['dribble', 'soccer_dribble'],
    tackle: ['tackle', 'soccer_tackle'],
    slide: ['slide_tackle', 'slide'],
    header: ['header', 'soccer_header'],
    dive: ['goalkeeper_diving_save', 'diving_save', 'goalkeeper_save', 'dive'],
    catch: ['goalkeeper_catch', 'catch'],
    throw: ['throw_in', 'throw'],
    celebrate: ['celebration', 'celebrate', 'victory', 'cheer'],
    fall: ['falling', 'fall', 'knocked_down']
  };
  // ações que usam um clipe de ação único (o tempo da ação no motor = tempo do clipe)
  const ACTION_SLOTS = ['pass', 'longpass', 'shoot', 'skill', 'tackle', 'slide', 'header', 'dive', 'catch', 'throw', 'celebrate', 'fall'];

  const canon = (name) => String(name || '').replace(/^(glb|chr)\d+_/, '').replace(/^.*[:|]/, '').toLowerCase();
  const Q = () => BABYLON.Quaternion;

  // quaternions em arrays: [x, y, z, w]
  function nlerpInto(o, oi, a, ai, b, bi, t) {
    let bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
    if (a[ai] * bx + a[ai + 1] * by + a[ai + 2] * bz + a[ai + 3] * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
    const x = a[ai] + (bx - a[ai]) * t, y = a[ai + 1] + (by - a[ai + 1]) * t, z = a[ai + 2] + (bz - a[ai + 2]) * t, w = a[ai + 3] + (bw - a[ai + 3]) * t;
    const l = Math.hypot(x, y, z, w) || 1;
    o[oi] = x / l; o[oi + 1] = y / l; o[oi + 2] = z / l; o[oi + 3] = w / l;
  }
  function qmulArr(a, b) {     // a*b, arrays [x,y,z,w]
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  function rotV(q, v) { const Qq = new (Q())(q[0], q[1], q[2], q[3]); const o = new BABYLON.Vector3(); v.rotateByQuaternionToRef(Qq, o); return o; }

  const Clips = {
    SLOTS, ACTION_SLOTS,
    lib: null,

    // ---------- carregamento: uma vez por arquivo ----------
    // cfg (opcional, personagens da carreira): { slots: {papel: 'NomeExatoDoClipe'}, idle: {clip, frame},
    // actions: ['Chute', ...] (clipes de ação: o deslocamento fica parado no quadro do contato), main: false }
    build(container, cfg) {
      cfg = cfg || {};
      if (cfg.main !== false) this.lib = null;
      const groups = (container && container.animationGroups) || [];
      if (!groups.length) return null;
      const skel = container.skeletons && container.skeletons[0];
      // ossos: nós ligados ao esqueleto (mesma ordem em todas as cópias)
      const nodes = [];
      if (skel) for (const b of skel.bones) { const tn = b.getTransformNode && b.getTransformNode(); if (tn) nodes.push(tn); }
      if (!nodes.length) return null;
      const names = nodes.map((n) => canon(n.name));
      const hipsI = names.indexOf('hips');
      const rest = new Float32Array(nodes.length * 4);
      nodes.forEach((n, i) => { const q = n.rotationQuaternion || BABYLON.Quaternion.FromEulerVector(n.rotation); rest.set([q.x, q.y, q.z, q.w], i * 4); });
      const hipsRest = hipsI >= 0 ? nodes[hipsI].position.clone() : null;
      const lib = { names, hipsI, rest, hipsRest, clips: {}, slots: {}, nodes, id: cfg.id || 'principal' };
      // eixo "para cima" no espaço do pai da bacia (para separar o deslocamento horizontal e o giro)
      let up = new BABYLON.Vector3(0, 1, 0), parentScale = 1;
      if (hipsI >= 0 && nodes[hipsI].parent) {
        const Wp = nodes[hipsI].parent.computeWorldMatrix(true);
        const inv = Wp.clone().invert();
        up = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 1, 0), inv).normalize();
        parentScale = BABYLON.Vector3.TransformNormal(up, Wp).length();
      }
      lib.up = up;
      // altura do modelo em repouso (para converter velocidades em "alturas por segundo")
      let top = 0, bot = 1e9;
      for (const n of nodes) { n.computeWorldMatrix(true); const y = n.getAbsolutePosition().y; top = Math.max(top, y); bot = Math.min(bot, y); }
      lib.height = Math.max(0.1, top - bot);
      for (const g of groups) {
        const c = this._readGroup(g, lib, nodes);
        if (c) lib.clips[g.name] = c;
      }
      // papéis
      const names2 = Object.keys(lib.clips);
      if (cfg.slots) { for (const k in cfg.slots) if (lib.clips[cfg.slots[k]]) lib.slots[k] = cfg.slots[k]; }
      else for (const slot in SLOTS) {
        for (const t of SLOTS[slot]) {
          const hit = names2.find((n) => n.toLowerCase().replace(/[\s-]+/g, '_').indexOf(t) >= 0);
          if (hit) { lib.slots[slot] = hit; break; }
        }
      }
      // o arquivo atual não tem idle "puro": "Idle_Step_Turn_Left" é parada + passo de giro. A pose parada é o
      // primeiro quadro desse clipe (sem movimento inventado); o clipe inteiro é o giro para a esquerda.
      if (lib.slots.idle && lib.slots.idle === lib.slots.turnL) lib.idleStatic = true;
      // personagem sem clipe de parada: a pose parada é um quadro real de outro clipe (ex.: início do chute)
      if (cfg.idle && lib.clips[cfg.idle.clip]) { lib.slots.idle = cfg.idle.clip; lib.idleStatic = true; lib.idleU = cfg.idle.u || 0; }
      const actions = cfg.actions || [];
      // clipes de ação: quadro do contato (pé mais rápido) antes de mexer no deslocamento
      for (const k of actions) if (lib.clips[k]) this._contact(lib.clips[k], lib, nodes);
      // root motion: velocidade natural de cada clipe de locomoção e retirada do deslocamento/giro
      for (const k in lib.clips) this._rootMotion(lib.clips[k], lib, parentScale, k === lib.slots.turnL, actions.indexOf(k) >= 0 || k === lib.slots.stop);
      // sincronia da passada: em que fase cada clipe tem o pé esquerdo mais à frente
      for (const s of ['walk', 'run', 'sprint', 'runBall', 'back']) if (lib.slots[s]) lib.clips[lib.slots[s]].ph0 = this._footPhase(lib.clips[lib.slots[s]], lib, nodes);
      // a arrancada "in place" não tem deslocamento: velocidade estimada pela da corrida (passada mais longa e rápida)
      const run = lib.slots.run && lib.clips[lib.slots.run];
      const spr = lib.slots.sprint && lib.clips[lib.slots.sprint];
      if (spr && !(spr.vH > 0.05) && run) spr.vH = run.vH * 1.25 * run.dur / spr.dur;
      if (cfg.main !== false) this.lib = lib;
      // restaura a pose de repouso do arquivo-fonte (o FK de análise mexeu nos nós)
      nodes.forEach((n, i) => { n.rotationQuaternion = new BABYLON.Quaternion(rest[i * 4], rest[i * 4 + 1], rest[i * 4 + 2], rest[i * 4 + 3]); });
      if (hipsRest) nodes[hipsI].position.copyFrom(hipsRest);
      return lib;
    },

    _readGroup(g, lib, nodes) {
      const byNode = new Map(nodes.map((n, i) => [n, i]));
      let nk = 0, fps = 60, t0 = Infinity, t1 = -Infinity;
      const tracks = [];
      for (const ta of g.targetedAnimations) {
        const i = byNode.get(ta.target); if (i == null) continue;
        const a = ta.animation, keys = a.getKeys();
        if (!keys.length) continue;
        fps = a.framePerSecond || fps;
        t0 = Math.min(t0, keys[0].frame); t1 = Math.max(t1, keys[keys.length - 1].frame);
        nk = Math.max(nk, keys.length);
        tracks.push({ i, prop: a.targetProperty, keys });
      }
      if (!tracks.length) return null;
      const N = nk, B = nodes.length;
      const rot = new Float32Array(N * B * 4), has = new Uint8Array(B);
      const pos = new Float32Array(N * 3);
      // começa com a pose de repouso (ossos sem trilha ficam parados)
      for (let f = 0; f < N; f++) rot.set(lib.rest, f * B * 4);
      for (let f = 0; f < N && lib.hipsRest; f++) pos.set([lib.hipsRest.x, lib.hipsRest.y, lib.hipsRest.z], f * 3);
      const span = (t1 - t0) || 1;
      const sampleAt = (keys, fr) => {      // valor da trilha no quadro fr (linear)
        if (fr <= keys[0].frame) return keys[0].value;
        const L = keys.length; if (fr >= keys[L - 1].frame) return keys[L - 1].value;
        let lo = 0, hi = L - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (keys[m].frame <= fr) lo = m; else hi = m; }
        const a = keys[lo], b = keys[hi], u = (fr - a.frame) / ((b.frame - a.frame) || 1);
        if (a.value instanceof BABYLON.Quaternion) return BABYLON.Quaternion.Slerp(a.value, b.value, u);
        return BABYLON.Vector3.Lerp(a.value, b.value, u);
      };
      for (const tr of tracks) {
        for (let f = 0; f < N; f++) {
          const fr = t0 + span * f / (N - 1);
          const v = sampleAt(tr.keys, fr);
          if (tr.prop === 'rotationQuaternion') { rot.set([v.x, v.y, v.z, v.w], (f * B + tr.i) * 4); has[tr.i] = 1; }
          else if (tr.prop === 'position' && tr.i === lib.hipsI) pos.set([v.x, v.y, v.z], f * 3);
        }
      }
      return { name: g.name, N, B, rot, pos, has, dur: span / fps, vH: 0, ph0: 0 };
    },

    // tira o deslocamento horizontal (e, no giro, o giro do quadril); mede a velocidade natural em alturas/s
    _rootMotion(c, lib, parentScale, stripYaw, fixH) {
      const hi = lib.hipsI; if (hi < 0) return;
      const up = lib.up, N = c.N, B = c.B;
      const p0 = new BABYLON.Vector3(c.pos[0], c.pos[1], c.pos[2]);
      const pl = new BABYLON.Vector3(c.pos[(N - 1) * 3], c.pos[(N - 1) * 3 + 1], c.pos[(N - 1) * 3 + 2]);
      const d = pl.subtract(p0); const dh = d.subtract(up.scale(BABYLON.Vector3.Dot(d, up)));
      c.vH = dh.length() * parentScale / lib.height / (c.dur || 1);      // alturas do modelo por segundo
      if (fixH) {
        // ação (chute, freada): a bacia não avança na horizontal (quem move a jogadora é o motor), só sobe e desce;
        // o tempo em que o corpo para de avançar marca o fim da arrancada (clipe de freada)
        // horizontal = a da pose de repouso (a jogadora fica centrada na posição dada pelo motor)
        const hr = lib.hipsRest || new BABYLON.Vector3(c.pos[0], c.pos[1], c.pos[2]);
        const pr = hr.subtract(up.scale(BABYLON.Vector3.Dot(hr, up)));
        let prev = null, stopF = -1;
        for (let f = 0; f < N; f++) {
          const p = new BABYLON.Vector3(c.pos[f * 3], c.pos[f * 3 + 1], c.pos[f * 3 + 2]);
          if (prev) { const v = p.subtract(prev); const sp = v.subtract(up.scale(BABYLON.Vector3.Dot(v, up))).length() * parentScale * (N - 1) / (c.dur || 1); if (sp > 1.0) stopF = f; }
          prev = p;
          const q = pr.add(up.scale(BABYLON.Vector3.Dot(p, up)));
          c.pos[f * 3] = q.x; c.pos[f * 3 + 1] = q.y; c.pos[f * 3 + 2] = q.z;
        }
        c.stopU = stopF > 0 ? stopF / (N - 1) : 0.5;
        c.action = true;
        return;
      }
      for (let f = 0; f < N; f++) {
        const p = new BABYLON.Vector3(c.pos[f * 3], c.pos[f * 3 + 1], c.pos[f * 3 + 2]);
        let q = p.subtract(dh.scale(f / Math.max(1, N - 1)));
        if (stripYaw) { const rel = q.subtract(p0); q = p0.add(up.scale(BABYLON.Vector3.Dot(rel, up))); }
        c.pos[f * 3] = q.x; c.pos[f * 3 + 1] = q.y; c.pos[f * 3 + 2] = q.z;
      }
      if (!stripYaw) return;
      // giro do quadril em torno do "para cima" (relativo ao quadro 0) sai do clipe: o motor é quem gira a jogadora
      const q0 = Array.from(c.rot.subarray(hi * 4, hi * 4 + 4));
      const axes = [new BABYLON.Vector3(1, 0, 0), new BABYLON.Vector3(0, 1, 0), new BABYLON.Vector3(0, 0, 1)];
      let ax = axes[0], best = 2;
      for (const a of axes) { const v = rotV(q0, a); const k = Math.abs(BABYLON.Vector3.Dot(v, up)); if (k < best) { best = k; ax = a; } }
      const flat = (v) => v.subtract(up.scale(BABYLON.Vector3.Dot(v, up))).normalize();
      const v0 = flat(rotV(q0, ax));
      let total = 0;
      for (let f = 0; f < N; f++) {
        const o = (f * B + hi) * 4;
        const qf = Array.from(c.rot.subarray(o, o + 4));
        const v = flat(rotV(qf, ax));
        const psi = Math.atan2(BABYLON.Vector3.Dot(up, BABYLON.Vector3.Cross(v0, v)), BABYLON.Vector3.Dot(v0, v));
        if (f === N - 1) total = psi;
        const s = Math.sin(-psi / 2), cq = Math.cos(-psi / 2);
        const qa = [up.x * s, up.y * s, up.z * s, cq];
        c.rot.set(qmulArr(qa, qf), o);
      }
      c.turn = total;           // quanto o clipe girava (rad)
      c.turnRate = Math.abs(total) / (c.dur || 1);
    },

    // fase (0..1) em que o pé esquerdo está mais à frente, por cinemática direta nos nós do arquivo-fonte
    _footPhase(c, lib, nodes) {
      const li = lib.names.indexOf('leftfoot'), ri = lib.names.indexOf('rightfoot'), la = lib.names.indexOf('leftarm'), ra = lib.names.indexOf('rightarm');
      if (li < 0 || ri < 0) return 0;
      const B = c.B; let best = -1e9, bf = 0;
      // frente do modelo: perpendicular ao ombro direito-esquerdo, na horizontal
      let fwd = null; const feet = [];
      for (let f = 0; f < c.N; f++) {
        this._applyFrame(c, f, nodes, lib.hipsI);
        nodes[lib.hipsI].computeWorldMatrix(true);
        for (const n of nodes) n.computeWorldMatrix(true);
        if (!fwd) {
          const rgt = nodes[ra].getAbsolutePosition().subtract(nodes[la].getAbsolutePosition()); rgt.y = 0; rgt.normalize();
          fwd = new BABYLON.Vector3(-rgt.z, 0, rgt.x);
        }
        const pL = nodes[li].getAbsolutePosition(), pR = nodes[ri].getAbsolutePosition();
        const s = BABYLON.Vector3.Dot(pL.subtract(pR), fwd);
        if (s > best) { best = s; bf = f; }
        feet.push([BABYLON.Vector3.Dot(pL, fwd), pL.y, BABYLON.Vector3.Dot(pR, fwd), pR.y]);
      }
      // clipe "no lugar" (sem deslocamento da bacia): a velocidade sai do pé de apoio — enquanto o pé está no chão,
      // ele anda para trás em relação ao corpo exatamente na velocidade em que o corpo avança
      if (!(c.vH > 0.05) && c.N > 4) {
        const dtf = c.dur / (c.N - 1); let sum = 0, n = 0;
        for (const k of [0, 2]) {
          const ymin = Math.min(...feet.map((q) => q[k + 1]));
          for (let f = 0; f < c.N; f++) {
            const f2 = (f + 1) % c.N;
            if (feet[f][k + 1] < ymin + 0.025 && feet[f2][k + 1] < ymin + 0.025) { const v = Math.abs(feet[f2][k] - feet[f][k]) / dtf; if (v > 0.05) { sum += v; n++; } }
          }
        }
        if (n) c.vH = sum / n / lib.height;
        c.vFromFeet = !!n;
      }
      return bf / Math.max(1, c.N - 1);
    },
    // quadro do contato de um clipe de chute: maior velocidade de um pé em relação à bacia
    _contact(c, lib, nodes) {
      const li = lib.names.indexOf('leftfoot'), ri = lib.names.indexOf('rightfoot'), hi = lib.hipsI;
      if (li < 0 || ri < 0 || hi < 0) { c.hitU = 0.5; return; }
      const P = [];
      for (let f = 0; f < c.N; f++) {
        this._applyFrame(c, f, nodes, hi);
        for (const n of nodes) n.computeWorldMatrix(true);
        const h = nodes[hi].getAbsolutePosition();
        P.push([nodes[li].getAbsolutePosition().subtract(h), nodes[ri].getAbsolutePosition().subtract(h)]);
      }
      let best = 0, bf = 0, side = 'D';
      const dt = c.dur / Math.max(1, c.N - 1);
      for (let f = 1; f < c.N; f++) for (const k of [0, 1]) { const v = P[f][k].subtract(P[f - 1][k]).length() / dt; if (v > best) { best = v; bf = f; side = k ? 'D' : 'E'; } }
      c.hitU = bf / Math.max(1, c.N - 1); c.kickFoot = side; c.footSpeed = best;
    },
    _applyFrame(c, f, nodes, hipsI) {
      const B = c.B, o = f * B * 4;
      for (let i = 0; i < B; i++) {
        const n = nodes[i]; if (!n.rotationQuaternion) n.rotationQuaternion = new BABYLON.Quaternion();
        n.rotationQuaternion.set(c.rot[o + i * 4], c.rot[o + i * 4 + 1], c.rot[o + i * 4 + 2], c.rot[o + i * 4 + 3]);
      }
      if (hipsI >= 0) nodes[hipsI].position.set(c.pos[f * 3], c.pos[f * 3 + 1], c.pos[f * 3 + 2]);
    },

    // amostra o clipe no tempo normalizado u (0..1) dentro de out (B*4) e outP (3)
    sample(c, u, out, outP) {
      const N = c.N, B = c.B;
      u = ((u % 1) + 1) % 1;
      const x = u * (N - 1), f0 = Math.floor(x), f1 = Math.min(N - 1, f0 + 1), t = x - f0;
      const a = f0 * B * 4, b = f1 * B * 4;
      for (let i = 0; i < B; i++) nlerpInto(out, i * 4, c.rot, a + i * 4, c.rot, b + i * 4, t);
      if (outP) { outP[0] = U.lerp(c.pos[f0 * 3], c.pos[f1 * 3], t); outP[1] = U.lerp(c.pos[f0 * 3 + 1], c.pos[f1 * 3 + 1], t); outP[2] = U.lerp(c.pos[f0 * 3 + 2], c.pos[f1 * 3 + 2], t); }
    },
    // acumula w * (clipe em u) em acc (média ponderada de quaternions alinhados ao primeiro)
    _acc(st, c, u, w) {
      if (w <= 0.001) return;
      this.sample(c, u, st.tmp, st.tmpP);
      const acc = st.acc, B = c.B;
      if (st.accW === 0) { acc.set(st.tmp); st.accP.set(st.tmpP); for (let i = 0; i < B * 4; i++) acc[i] *= w; for (let k = 0; k < 3; k++) st.accP[k] *= w; st.accW = w; return; }
      for (let i = 0; i < B; i++) {
        const o = i * 4; const s = (acc[o] * st.tmp[o] + acc[o + 1] * st.tmp[o + 1] + acc[o + 2] * st.tmp[o + 2] + acc[o + 3] * st.tmp[o + 3]) < 0 ? -w : w;
        acc[o] += st.tmp[o] * s; acc[o + 1] += st.tmp[o + 1] * s; acc[o + 2] += st.tmp[o + 2] * s; acc[o + 3] += st.tmp[o + 3] * s;
      }
      for (let k = 0; k < 3; k++) st.accP[k] += st.tmpP[k] * w;
      st.accW += w;
    },

    // ---------- por jogadora ----------
    bind(r, lib) {
      const L = lib || this.lib; if (!L) return null;
      const all = r.inst.root.getDescendants ? r.inst.root.getDescendants(false) : [];
      const by = new Map(); for (const n of all) if (n.name) by.set(canon(n.name), n);
      const nodes = L.names.map((n) => by.get(n) || null);
      if (nodes.some((n) => !n)) return null;
      for (const n of nodes) if (!n.rotationQuaternion) n.rotationQuaternion = BABYLON.Quaternion.FromEulerVector(n.rotation);
      const B = nodes.length;
      r.clip = {
        L, nodes, B, w: 0, ph: Math.random(), tu: 0, act: null,
        tmp: new Float32Array(B * 4), tmpP: new Float32Array(3), acc: new Float32Array(B * 4), accP: new Float32Array(3), accW: 0,
        proc: new Float32Array(B * 4), procP: new Float32Array(3), mode: 'clip', lookQ: new BABYLON.Quaternion()
      };
      return r.clip;
    },
    has(slot, L) { L = L || this.lib; return !!(L && L.slots[slot]); },
    clip(slot, L) { L = L || this.lib; return L && L.slots[slot] ? L.clips[L.slots[slot]] : null; },
    // a jogadora pode usar só clipes neste quadro? (senão: animação procedural do jogo, com transição suave)
    wants(st, r) {
      const L = r && r.clip ? r.clip.L : this.lib;
      const an = st.anim;
      if (an) return !!this.clip(an.type, L) && ACTION_SLOTS.indexOf(an.type) >= 0;
      if (r && r.clip && r.clip.stopT != null) return true;
      if (st.gkReady || st.holding || st.overhead || st.jockey || st.shield) return false;
      const sp = st.speed || 0;
      if (sp > 0.6 && st.vl) {      // de lado: os clipes só andam para a frente (ou para trás, se houver clipe de costas)
        if (st.vl.z < -0.6 * sp && this.clip('back', L)) return Math.abs(st.vl.x) < 0.8 * sp;
        if (st.vl.z < 0.55 * sp || Math.abs(st.vl.x) > Math.max(1.1, 0.5 * sp)) return false;
      }
      return true;
    },
    // pose de locomoção/ação por clipes em r.clip.acc (+ bacia em accP). Devolve false se não houver clipes.
    pose(r, st) {
      const C = r.clip, L = C && C.L; if (!L || !C) return false;
      const clip = (k) => this.clip(k, L);
      const dt = st.dt || 0.016, sp = st.speed || 0;
      const H = (r.look && r.look.height) || 1.75;
      C.accW = 0;
      const an = st.anim;
      // freada depois de arrancada (só se o personagem tiver clipe de freada): toca o fim do clipe uma vez
      const stopC = clip('stop');
      if (stopC && !an) {
        if (C.stopT == null && (C.lastSp || 0) > 5.8 && sp < 2.2 && (C.lastSp - sp) / Math.max(dt, 1e-3) > 6) C.stopT = 0;
        if (C.stopT != null) { C.stopT += dt; if (C.stopT >= (1 - stopC.stopU) * stopC.dur || sp > 2.5) C.stopT = null; }
      } else C.stopT = null;
      C.lastSp = sp;
      if (an && clip(an.type) && ACTION_SLOTS.indexOf(an.type) >= 0) {
        // clipe de ação (só se existir no arquivo): o tempo da ação no motor percorre o clipe.
        // Clipe de chute: o contato do clipe coincide com o instante do contato no motor (an.hit)
        const c = clip(an.type);
        let u = U.clamp(an.t / (an.dur || 1), 0, 0.999);
        if (c.hitU != null) {
          const hE = U.clamp(an.hit != null ? an.hit / an.dur : 0.35, 0.1, 0.9);
          const w0 = Math.max(0, c.hitU - 0.55 / c.dur), w1 = Math.min(0.999, c.hitU + 0.6 / c.dur);
          u = u < hE ? U.lerp(w0, c.hitU, u / hE) : U.lerp(c.hitU, w1, (u - hE) / (1 - hE));
        }
        this._acc(C, c, u, 1);
      } else if (C.stopT != null) {
        this._acc(C, stopC, U.clamp(stopC.stopU + C.stopT / stopC.dur, 0, 0.999), 1);
      } else if (clip('back') && st.vl && sp > 0.6 && st.vl.z < -0.6 * sp) {
        const bk = clip('back');
        C.ph = (C.ph + dt * U.clamp(sp / Math.max(0.3, (bk.vH || 0) * H), 0.55, 1.8) / (bk.dur || 1)) % 1;
        this._acc(C, bk, C.ph + bk.ph0, 1);
      } else {
        const walk = clip('walk'), run = clip('run'), spr = clip('sprint'), idle = clip('idle'), tl = clip('turnL');
        const rb = st.withBall && clip('runBall');
        const vNat = (c) => Math.max(0.3, (c && c.vH || 0) * H);
        const ss = (a, b, x) => { const t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
        const wIdle = 1 - ss(0.12, 0.7, sp), mv = 1 - wIdle, fr = ss(2.3, 3.4, sp), fs = spr ? ss(6.0, 7.2, sp) : 0;
        let wWalk = mv * (1 - fr), wRun = mv * fr * (1 - fs), wSpr = mv * fr * fs;
        if (!walk) { wRun += wWalk; wWalk = 0; }
        if (!run) { wWalk += wRun; wRun = 0; }
        // fase comum da passada (um ciclo = 2 passos)
        let rate = 0;
        const add = (c, w) => { if (c && w > 0) rate += w * U.clamp(sp / vNat(c), 0.55, 1.8) / (c.dur || 1); };
        add(walk, wWalk); add(rb || run, wRun); add(spr, wSpr);
        const wm = wWalk + wRun + wSpr;
        if (wm > 0.001) C.ph = (C.ph + dt * rate / wm) % 1;
        // giro parado para a esquerda (turnRate negativo = virando para a esquerda no motor)
        const tr = st.turn || 0;
        let wTurn = 0;
        if (tl && sp < 0.8 && tr < -1.2) { wTurn = U.clamp((-tr - 1.2) / 1.5, 0, 1) * wIdle; C.tu = (C.tu + dt * U.clamp(-tr / (tl.turnRate || 2), 0.6, 1.6) / (tl.dur || 1)) % 1; }
        else C.tu = 0;
        if (wIdle > 0.001) {
          if (wTurn > 0.001) this._acc(C, tl, C.tu, wIdle * wTurn);
          if (wIdle * (1 - wTurn) > 0.001) this._acc(C, idle || walk || run, L.idleStatic || !idle ? (L.idleU || 0) : (st.time || 0) / (idle.dur || 1), wIdle * (1 - wTurn));
        }
        if (walk) this._acc(C, walk, C.ph + walk.ph0, wWalk);
        if (run) this._acc(C, rb || run, C.ph + (rb || run).ph0, wRun);
        if (spr) this._acc(C, spr, C.ph + spr.ph0, wSpr);
      }
      if (C.accW <= 0) return false;
      const B = C.B, acc = C.acc;
      for (let i = 0; i < B; i++) { const o = i * 4; const l = Math.hypot(acc[o], acc[o + 1], acc[o + 2], acc[o + 3]) || 1; acc[o] /= l; acc[o + 1] /= l; acc[o + 2] /= l; acc[o + 3] /= l; }
      for (let k = 0; k < 3; k++) C.accP[k] /= C.accW;
      return true;
    },
    // escreve nos ossos: clipe puro, procedural puro (já escrito) ou mistura
    write(r, w) {
      const C = r.clip, L = C.L, B = C.B;
      for (let i = 0; i < B; i++) {
        const q = C.nodes[i].rotationQuaternion, o = i * 4;
        if (w >= 0.999) q.set(C.acc[o], C.acc[o + 1], C.acc[o + 2], C.acc[o + 3]);
        else { C.tmp[0] = q.x; C.tmp[1] = q.y; C.tmp[2] = q.z; C.tmp[3] = q.w; nlerpInto(C.tmp, 0, C.tmp, 0, C.acc, o, w); q.set(C.tmp[0], C.tmp[1], C.tmp[2], C.tmp[3]); }
      }
      if (L.hipsI >= 0) {
        const p = C.nodes[L.hipsI].position;
        if (w >= 0.999) p.set(C.accP[0], C.accP[1], C.accP[2]);
        else p.set(U.lerp(p.x, C.accP[0], w), U.lerp(p.y, C.accP[1], w), U.lerp(p.z, C.accP[2], w));
      }
    },
    // volta todos os ossos para a pose de repouso (antes da animação procedural, que só mexe nos ossos principais)
    reset(r) {
      const C = r.clip, L = C.L;
      for (let i = 0; i < C.B; i++) C.nodes[i].rotationQuaternion.set(L.rest[i * 4], L.rest[i * 4 + 1], L.rest[i * 4 + 2], L.rest[i * 4 + 3]);
      if (L.hipsI >= 0 && L.hipsRest) C.nodes[L.hipsI].position.copyFrom(L.hipsRest);
    },
    // olhar para a bola por cima do clipe (giro da cabeça e do pescoço em torno do "para cima" do mundo)
    look(r, st) {
      if (st.look == null || st.anim) return;
      const C = r.clip, L = C.L;
      const ly = U.clamp(st.look, -1.3, 1.3);
      r._look = r._look == null ? ly : r._look + (ly - r._look) * Math.min(1, (st.dt || 0.016) * 6);
      const hi = L.names.indexOf('head'), ni = L.names.indexOf('neck');
      for (const [i, k] of [[ni, 0.25], [hi, 0.5]]) {
        if (i < 0) continue;
        const n = C.nodes[i], par = n.parent; if (!par) continue;
        let ang = U.clamp(r._look * k, -0.7, 0.7); if (Math.abs(ang) < 0.01) continue;
        // eixo vertical do mundo no espaço do pai do osso (o jogo gira para +x com ângulo positivo);
        // se o espaço do pai é espelhado (conversão glTF -> Babylon), o sentido do giro se inverte
        const W = par.computeWorldMatrix(true);
        if (W.determinant() < 0) ang = -ang;
        const ax = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 1, 0), W.clone().invert()).normalize();
        BABYLON.Quaternion.RotationAxisToRef(ax, ang, C.lookQ);
        C.lookQ.multiplyToRef(n.rotationQuaternion, n.rotationQuaternion);
      }
    }
  };
  FC.Clips = Clips;
})(window.FC = window.FC || {});
