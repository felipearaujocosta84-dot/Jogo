/* FOOTBALL CAREER 3D - biblioteca de animações procedurais extras + sistema inteligente:
   - novas ações (dribles, passes, finalizações, defesa, goleiro, reações, aquecimento)
   - modificadores de locomoção (movimento lateral, aceleração/desaceleração, marcação, proteção da bola)
   - IK de duas articulações para o pé encontrar a bola no momento do chute
   - transição suave (blend) entre animações
   Tudo é calculado a partir do estado físico do jogador e da bola enviado pelo motor da partida. */
(function (FC) {
  'use strict';
  const U = FC.U;
  const ease = (x) => { x = U.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const bell = (u, a, b) => (u <= a || u >= b ? 0 : Math.sin(Math.PI * (u - a) / (b - a)));
  const ROT = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'shR', 'elR', 'hiL', 'knL', 'hiR', 'knR'];

  // pernas: duas articulações resolvidas para o pé ficar num ponto (x lateral, z frente) a uma altura abaixo do quadril
  function legTo(H, K, L1, L2, fx, fz, h) {
    const d = U.clamp(Math.hypot(fx, fz, h), 0.2, L1 + L2 - 0.004);
    const alpha = Math.acos(U.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const knee = Math.PI - Math.acos(U.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const pitch = Math.atan2(fz, h);
    // abertura lateral aplicada antes da flexão (ordem de rotação do Babylon): x do pé = componente vertical da perna * sen(z)
    const vert = Math.max(0.2, L1 * Math.cos(alpha) + L2 * Math.cos(knee - alpha));
    H.rotation.x = -(pitch + alpha); K.rotation.x = knee;
    H.rotation.z = U.clamp(Math.asin(U.clamp(fx / vert, -0.9, 0.9)), -0.7, 0.7);
    return pitch + alpha;
  }

  const Anim = {
    // ---------- passada pela velocidade real (caminhada -> corrida -> sprint, em qualquer direção) ----------
    // cada perna alterna apoio (pé parado no chão enquanto o corpo passa: sem deslizar) e balanço (pé volta à frente)
    // o quadril sobe/desce para o pé de apoio tocar exatamente o chão (IK de pé + ajuste da pelve)
    gait(r, N, st) {
      const dt = st.dt || 0.016;
      const vl = st.vl || { x: 0, z: st.speed || 0 };
      const s = Math.hypot(vl.x, vl.z);
      const B = r.B || { legs: 1 };
      const L1 = 0.45 * B.legs, L2 = 0.43 * B.legs, ankleH = 0.075 * B.legs;
      const acc = U.clamp(st.accel || 0, -12, 12);
      // comprimento do ciclo (2 passos) e fração de apoio: misturados continuamente pela velocidade
      let C = (0.9 + 0.45 * s) * U.clamp(1 + acc * 0.022, 0.78, 1.1);
      if (st.withBall) C *= 0.86;
      // tempo de contato real: o pé no chão percorre no máximo ~95% da perna (corrida tem contato curto e fase de voo)
      const duty0 = s < 1.6 ? 0.62 : s < 4 ? U.lerp(0.62, 0.36, (s - 1.6) / 2.4) : U.lerp(0.36, 0.22, U.clamp((s - 4) / 4.5, 0, 1));
      const duty = Math.min(duty0, 0.95 * (L1 + L2) / C);
      r.ph01 = ((r.ph01 || 0) + (s > 0.05 ? s * dt / C : 0)) % 1;
      r.phase = r.ph01 * Math.PI * 2;
      const runK = U.clamp((s - 1.8) / 3, 0, 1), sprK = U.clamp((s - 6) / 3, 0, 1);
      const T = C / Math.max(s, 0.05), Tst = duty * T;
      const Dx = vl.x * Tst, Dz = vl.z * Tst;                    // deslocamento do pé (relativo ao quadril) durante o apoio
      const liftH = 0.07 + 0.12 * runK + 0.1 * sprK;
      const Lmax = (L1 + L2) * 0.985;
      // 1) onde cada pé está (frente/lado) e a que altura do chão
      const feet = [];
      for (const off of [0, 0.5]) {
        const ph = (r.ph01 + off) % 1;
        if (ph < duty) {
          const t = ph / duty;   // pousa perto do corpo (42% à frente) e sai bem atrás (58%)
          feet.push({ stance: true, t, fx: Dx * (0.45 - t), fz: Dz * (0.45 - t), up: 0 });
        } else {
          const t = (ph - duty) / (1 - duty), e = t * t * (3 - 2 * t);
          const over = 1 + 0.1 * runK;
          feet.push({ stance: false, t, fx: Dx * (-0.55 + over * e), fz: Dz * (-0.55 + over * e), up: Math.sin(Math.PI * t) * liftH });
        }
      }
      // 2) altura da pelve: o pé de apoio alcança o chão (a pelve desce o necessário; nada de pé flutuando)
      let P = null;
      for (const f of feet) if (f.stance) {
        const reach = Math.sqrt(Math.max(0.01, Lmax * Lmax - f.fx * f.fx - f.fz * f.fz));
        const want = (L1 + L2) * (0.975 - 0.06 * runK * Math.sin(Math.PI * f.t));
        const h = Math.max((L1 + L2) * 0.8, Math.min(want, reach));
        P = P == null ? h : Math.min(P, h);
      }
      if (P == null) P = (r._P || (L1 + L2) * 0.95) + 0.012 * runK;   // voo da corrida: corpo sobe um pouco
      r._P = P;
      // 3) rotação natural da pelve (o quadril da perna que vai à frente avança) e IK no referencial da pelve
      const yaw = U.clamp((feet[0].fz - feet[1].fz) * (0.22 + 0.1 * runK), -0.3, 0.3);
      N.hips.rotation.y = -yaw;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const pitch = [];
      [[N.hiR, N.knR, 0.1], [N.hiL, N.knL, -0.1]].forEach(([H, K, hx0], i) => {
        const f = feet[i];
        // pé no espaço da raiz: embaixo da posição nominal do quadril + deslocamento da passada
        const wx = hx0 + f.fx, wz = f.fz;
        // para o espaço da pelve girada (-yaw em torno de Y) e relativo à articulação do quadril
        const px = wx * cy + wz * sy - hx0, pz = -wx * sy + wz * cy;
        const knee = f.stance ? 0 : (0.16 * runK + 0.1 * sprK) * Math.sin(Math.PI * Math.min(1, f.t * 1.6));
        pitch.push(legTo(H, K, L1, L2, px, pz, P - f.up - knee));
      });
      N.hips.position.y = ankleH + 0.03 + P;
      // tronco: inclinação pela velocidade/aceleração; rotação da pelve e contra-rotação do peito
      const fwd = vl.z / Math.max(s, 0.01);
      N.spine.rotation.x = (0.03 + 0.035 * s * Math.max(0, fwd) + acc * 0.02 - (fwd < -0.3 ? 0.08 : 0)) * (st.withBall ? 1.25 : 1);
      N.chest.rotation.y = yaw * 1.4;
      N.spine.rotation.z = -U.clamp(vl.x / Math.max(s, 1), -1, 1) * 0.1;
      // braços sincronizados com a perna oposta; cotovelo dobra mais com a velocidade
      const armK = 0.55 + 0.45 * runK + 0.25 * sprK;
      N.shL.rotation.x = -pitch[0] * armK * Math.abs(fwd) * 0.9; N.shR.rotation.x = -pitch[1] * armK * Math.abs(fwd) * 0.9;
      const elb = -(0.3 + 1.0 * runK + 0.35 * sprK);
      N.elL.rotation.x = elb + Math.min(0, N.shL.rotation.x) * 0.3; N.elR.rotation.x = elb + Math.min(0, N.shR.rotation.x) * 0.3;
      N.shL.rotation.z = -0.1 - 0.08 * runK - (st.withBall ? 0.15 : 0); N.shR.rotation.z = 0.1 + 0.08 * runK + (st.withBall ? 0.15 : 0);
      N.head.rotation.x = -N.spine.rotation.x * 0.7 + (st.withBall ? 0.18 : 0);
      // condução: o pé que vai tocar a bola empurra para frente no instante do toque
      if (st.withBall && st.touch != null) {
        const w = st.touch < 0.18 ? Math.sin(Math.PI * st.touch / 0.18) : 0;
        if (w > 0) { const H = st.touchFoot > 0 ? N.hiR : N.hiL, K = st.touchFoot > 0 ? N.knR : N.knL; H.rotation.x -= 0.45 * w; K.rotation.x = Math.max(0.1, K.rotation.x - 0.4 * w); }
      }
    },

    // ---------- modificadores (antes das ações) ----------
    locomotion(r, N, st, a) {
      // marcação (defensor de frente para o atacante): base baixa e de lado
      if (st.jockey && (st.speed || 0) < 4.5) {
        N.hips.position.y = r.hipY - 0.08; N.knL.rotation.x += 0.45; N.knR.rotation.x += 0.45;
        N.hiL.rotation.x -= 0.25; N.hiR.rotation.x -= 0.25; N.spine.rotation.x += 0.22;
        N.shL.rotation.z -= 0.25; N.shR.rotation.z += 0.25; N.elL.rotation.x = -0.6; N.elR.rotation.x = -0.6;
      }
      // proteção da bola: braço afastando o marcador, tronco inclinado
      if (st.shield) {
        const sd = st.shield;
        const arm = sd > 0 ? N.shR : N.shL;
        arm.rotation.z = sd * 0.9; arm.rotation.x = -0.35;
        N.spine.rotation.z = -sd * 0.16; N.spine.rotation.x += 0.12;
        N.hips.position.y = r.hipY - 0.04;
      }
    },

    // ---------- ações novas ----------
    action(r, N, an, u, st, a) {
      let offR = 0, offY = 0, rootX = null, rootZ = null;
      const lf = r.look && r.look.foot === 'E';
      const H1 = lf ? N.hiL : N.hiR, K1 = lf ? N.knL : N.knR, H2 = lf ? N.hiR : N.hiL, K2 = lf ? N.knR : N.knL;
      const sg = lf ? -1 : 1;
      switch (an.type) {
        // ----- dribles -----
        case 'stepover': { // pedalada: a perna passa por cima da bola duas vezes
          const side = an.side || 1;
          for (const [i, leg] of [[0, N.hiL], [1, N.hiR]]) {
            const w = bell(u, i * 0.35, i * 0.35 + 0.5);
            leg.rotation.x = -0.55 * w; leg.rotation.z = (i ? 1 : -1) * 0.5 * w;
            (i ? N.knR : N.knL).rotation.x = 0.9 * w;
          }
          N.spine.rotation.z = Math.sin(u * Math.PI * 2) * 0.22 * side; N.spine.rotation.x = 0.18;
          N.shL.rotation.z = -0.55; N.shR.rotation.z = 0.55;
          N.hips.position.y = r.hipY - 0.06;
          break;
        }
        case 'cut': { // corte: planta o pé de apoio e muda de direção com a parte interna/externa
          const side = an.side || 1;
          const w = bell(u, 0, 0.7);
          const leg = side > 0 ? N.hiL : N.hiR, kn = side > 0 ? N.knL : N.knR;
          leg.rotation.x = -0.5 * w; leg.rotation.z = -side * 0.55 * w; kn.rotation.x = 0.8 * w;
          N.spine.rotation.z = side * 0.3 * w; N.spine.rotation.x = 0.25 * w;
          rootZ = -side * 0.18 * w;
          N.shL.rotation.z = -0.4 - 0.4 * w; N.shR.rotation.z = 0.4 + 0.4 * w;
          N.hips.position.y = r.hipY - 0.07 * w;
          break;
        }
        case 'feint': { // finta de corpo: ombro cai para um lado e sai para o outro
          const side = an.side || 1;
          const e = Math.sin(Math.PI * 2 * u);
          N.spine.rotation.z = side * 0.35 * e; N.chest.rotation.y = side * 0.3 * e;
          N.shL.rotation.z = -0.5 + 0.3 * e; N.shR.rotation.z = 0.5 + 0.3 * e;
          N.knL.rotation.x += 0.35; N.knR.rotation.x += 0.35; N.hips.position.y = r.hipY - 0.05;
          rootZ = side * 0.12 * e;
          break;
        }
        case 'speedDribble': { // condução em velocidade: toque longo com a parte de fora
          const w = bell(u, 0.1, 0.55);
          H1.rotation.x = -0.6 * w; K1.rotation.x = 0.6 * w; H1.rotation.z = sg * 0.2 * w;
          N.spine.rotation.x = 0.3;
          break;
        }
        // ----- domínio -----
        case 'trap': { // parada com domínio: sola do pé sobre a bola
          const w = bell(u, 0, 1);
          H1.rotation.x = -0.55 * w; K1.rotation.x = 0.75 * w; H1.rotation.z = 0;
          K2.rotation.x = 0.3 * w; N.spine.rotation.x = -0.05 * w; N.head.rotation.x = 0.3 * w;
          N.shL.rotation.z = -0.35; N.shR.rotation.z = 0.35;
          break;
        }
        case 'controlRun': { // domínio em corrida: toque amortecido sem perder a passada (somado à passada)
          const w = bell(u, 0, 1);
          H1.rotation.x -= 0.3 * w; K1.rotation.x = Math.max(0.15, K1.rotation.x - 0.3 * w); N.head.rotation.x += 0.25 * w;
          break;
        }
        case 'controlStand': { // domínio parado: parte interna do pé recebe e amortece
          const w = bell(u, 0, 1);
          H1.rotation.x = -0.35 * w; H1.rotation.z = -sg * 0.35 * w; K1.rotation.x = 0.5 * w; K2.rotation.x = 0.25 * w;
          N.head.rotation.x = 0.3 * w; N.shL.rotation.z = -0.4; N.shR.rotation.z = 0.4;
          break;
        }
        case 'chestControl': { // domínio no peito
          const w = bell(u, 0, 1);
          N.spine.rotation.x = -0.35 * w; N.chest.rotation.x = -0.2 * w; N.head.rotation.x = 0.25 * w;
          N.shL.rotation.z = -0.9 * w; N.shR.rotation.z = 0.9 * w; N.knL.rotation.x += 0.25 * w; N.knR.rotation.x += 0.25 * w;
          break;
        }
        // ----- passes e finalizações -----
        case 'heel': { // passe de calcanhar: perna vai para trás
          const w = bell(u, 0.1, 0.8);
          H1.rotation.x = 0.85 * w; K1.rotation.x = 1.2 * w; N.spine.rotation.x = 0.25 * w;
          N.head.rotation.y = sg * 0.6 * w; N.shL.rotation.z = -0.4; N.shR.rotation.z = 0.4;
          break;
        }
        case 'volley': { // voleio: corpo inclinado para o lado, perna alta e esticada
          const h = U.clamp((an.hit || 0.2) / an.dur, 0.15, 0.6);
          const w = u < h ? ease(u / h) : 1 - ease((u - h) / (1 - h)) * 0.8;
          rootZ = -sg * 0.55 * w;
          H1.rotation.x = u < h ? 0.4 * w : U.lerp(0.4, -1.5, ease((u - h) / (1 - h) * 2));
          H1.rotation.z = sg * 0.6 * w; K1.rotation.x = u < h ? 1.0 : 0.15;
          N.shL.rotation.z = -1.1 * w; N.shR.rotation.z = 1.1 * w; N.spine.rotation.z = sg * 0.3 * w;
          break;
        }
        case 'bicycle': { // bicicleta: corpo deita de costas no ar, pernas em tesoura
          const w = bell(u, 0, 1);
          rootX = 1.6 * ease(Math.min(1, u * 1.6)) * (1 - ease((u - 0.75) / 0.25));
          offY = 0.85 * bell(u, 0, 0.8);
          const sc = Math.sin(u * Math.PI * 2.2);
          H1.rotation.x = -1.9 * Math.max(0, sc) - 0.4; H2.rotation.x = -1.2 + 0.9 * Math.max(0, sc);
          K1.rotation.x = 0.2; K2.rotation.x = 0.9;
          N.shL.rotation.z = -1.4 * w; N.shR.rotation.z = 1.4 * w;
          break;
        }
        case 'chip': { // cobertura: pé por baixo da bola, pouco movimento de perna
          const h = U.clamp((an.hit || 0.15) / an.dur, 0.15, 0.6);
          const w = u < h ? ease(u / h) : 1 - ease((u - h) / (1 - h));
          H1.rotation.x = u < h ? 0.45 * w : -0.55 * w; K1.rotation.x = u < h ? 0.9 * w : 0.25;
          N.spine.rotation.x = -0.12 * w; N.shL.rotation.z = -0.5; N.shR.rotation.z = 0.5;
          break;
        }
        case 'cross': { // cruzamento: corpo abre, perna cruza o corpo
          const h = U.clamp((an.hit || 0.13) / an.dur, 0.15, 0.6);
          const w = u < h ? ease(u / h) : 1 - ease((u - h) / (1 - h)) * 0.8;
          H1.rotation.x = u < h ? 0.7 * w : U.lerp(0.7, -1.2, (u - h) / (1 - h)); H1.rotation.z = -sg * 0.35 * w;
          K1.rotation.x = u < h ? 1.2 * w : 0.2; N.spine.rotation.x = -0.18 * w; N.chest.rotation.y = -sg * 0.35 * w;
          (lf ? N.shL : N.shR).rotation.z = sg * 1.0 * w;
          break;
        }
        // ----- defesa -----
        case 'block': { // bloqueio: corpo de lado, braços para trás, perna estendida
          const w = bell(u, 0, 1);
          N.hiL.rotation.z = -0.5 * w; N.knL.rotation.x = 0.3 * w; N.spine.rotation.x = 0.2 * w;
          N.shL.rotation.x = 0.6 * w; N.shR.rotation.x = 0.6 * w; N.shL.rotation.z = 0.1; N.shR.rotation.z = -0.1;
          N.head.rotation.y = 0.4 * w; offY = 0.1 * w;
          break;
        }
        case 'stretch': { // interceptação: estica a perna para cortar o passe
          const side = an.side || 1;
          const w = bell(u, 0, 1);
          const leg = side > 0 ? N.hiR : N.hiL;
          leg.rotation.z = side * 0.75 * w; leg.rotation.x = -0.4 * w; (side > 0 ? N.knR : N.knL).rotation.x = 0.1;
          (side > 0 ? N.knL : N.knR).rotation.x = 0.8 * w; N.hips.position.y = r.hipY - 0.12 * w;
          N.spine.rotation.z = -side * 0.25 * w; N.shL.rotation.z = -0.7 * w; N.shR.rotation.z = 0.7 * w;
          break;
        }
        case 'shoulder': { // disputa física: ombro com ombro
          const side = an.side || 1;
          const w = bell(u, 0, 1);
          N.spine.rotation.z = side * 0.28 * w; N.chest.rotation.y = -side * 0.2 * w;
          (side > 0 ? N.shR : N.shL).rotation.z = side * 0.25 * w;
          N.knL.rotation.x += 0.3 * w; N.knR.rotation.x += 0.3 * w; rootZ = side * 0.15 * w;
          break;
        }
        case 'stumble': { // recuperação de equilíbrio depois de um choque
          const w = bell(u, 0, 1);
          rootX = 0.35 * Math.sin(u * Math.PI * 2) * (1 - u);
          N.shL.rotation.z = -1.3 * w; N.shR.rotation.z = 1.3 * w; N.shL.rotation.x = -0.5 * w;
          N.hiL.rotation.x = -0.5 * bell(u, 0.1, 0.6); N.knL.rotation.x = 0.7 * bell(u, 0.1, 0.6);
          break;
        }
        // ----- goleiro -----
        case 'save1': case 'save2': case 'punch': { // defesa com uma mão / duas mãos / espalmada
          const side = an.side || 1, high = !!an.high;
          const e = ease(Math.min(1, u / 0.3)) * (1 - ease((u - 0.75) / 0.25));
          rootZ = -side * (high ? 1.0 : 1.35) * e; offR = side * (high ? 1.1 : 1.4) * e;
          offY = (high ? 0.75 : 0.3) * bell(u, 0, 0.6);
          const reach = side > 0 ? N.shR : N.shL, other = side > 0 ? N.shL : N.shR;
          reach.rotation.z = side * 2.85 * e; (side > 0 ? N.elR : N.elL).rotation.x = an.type === 'punch' ? -0.6 * bell(u, 0.15, 0.45) : -0.05;
          if (an.type === 'save2') { other.rotation.z = side * 2.4 * e; other.rotation.x = -0.4 * e; }
          else other.rotation.z = -side * 0.5 * e;
          N.hiL.rotation.z = -0.2 * e; N.hiR.rotation.z = 0.2 * e; N.knL.rotation.x = 0.35 * e; N.knR.rotation.x = 0.25 * e;
          break;
        }
        case 'penaltyReady': { // goleiro no pênalti: base baixa, braços abertos, balanço
          const sway = Math.sin(st.time * 5) * 0.08;
          N.hips.position.y = r.hipY - 0.1; N.knL.rotation.x = 0.6; N.knR.rotation.x = 0.6; N.hiL.rotation.x = -0.35; N.hiR.rotation.x = -0.35;
          N.hiL.rotation.z = -0.15; N.hiR.rotation.z = 0.15;
          N.shL.rotation.z = -1.1 + sway; N.shR.rotation.z = 1.1 + sway; N.spine.rotation.x = 0.25; rootZ = sway;
          break;
        }
        case 'rush': { // saída do gol: corre baixo com os braços à frente
          N.spine.rotation.x = 0.45; N.shL.rotation.x = -0.9; N.shR.rotation.x = -0.9; N.elL.rotation.x = -0.4; N.elR.rotation.x = -0.4;
          N.hips.position.y -= 0.05;
          break;
        }
        case 'claim': { // defesa de cruzamento: salto com os braços acima da cabeça
          const w = bell(u, 0, 1);
          offY = 0.55 * w; N.shL.rotation.x = -2.9 * w; N.shR.rotation.x = -2.9 * w; N.elL.rotation.x = -0.4; N.elR.rotation.x = -0.4;
          N.hiR.rotation.x = -1.1 * w; N.knR.rotation.x = 1.4 * w; N.spine.rotation.x = -0.1 * w;
          break;
        }
        case 'gkpunt': { // reposição com os pés: solta a bola e chuta no ar
          const w = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.55) * 0.7;
          H1.rotation.x = u < 0.45 ? 0.6 * w : U.lerp(0.6, -1.7, ease((u - 0.45) / 0.3)); K1.rotation.x = u < 0.45 ? 1.0 * w : 0.1;
          (lf ? N.shR : N.shL).rotation.x = -1.1 * (u < 0.4 ? 1 : 0.3); N.spine.rotation.x = -0.18;
          break;
        }
        // ----- outras -----
        case 'kneeSlide': { // comemoração: deslizando de joelhos
          N.hips.position.y = r.hipY - 0.45; N.hiL.rotation.x = 0.3; N.hiR.rotation.x = 0.3; N.knL.rotation.x = 1.7; N.knR.rotation.x = 1.7;
          N.spine.rotation.x = -0.4; N.head.rotation.x = -0.4; N.shL.rotation.z = -2.0; N.shR.rotation.z = 2.0; N.shL.rotation.x = -0.3; N.shR.rotation.x = -0.3;
          break;
        }
        case 'airplane': { // comemoração: aviãozinho
          N.shL.rotation.z = -1.55; N.shR.rotation.z = 1.55; N.shL.rotation.x = 0; N.shR.rotation.x = 0; N.elL.rotation.x = 0; N.elR.rotation.x = 0;
          rootZ = Math.sin(st.time * 3) * 0.3;
          break;
        }
        case 'fist': { // comemoração: soco no ar
          const k = Math.abs(Math.sin(st.time * 6));
          N.shR.rotation.x = -2.6 - 0.3 * k; N.elR.rotation.x = -0.9 + 0.6 * k; N.shL.rotation.x = 0.3; N.elL.rotation.x = -1.4;
          offY = 0.12 * k;
          break;
        }
        case 'protest': { // discussão com o árbitro: braços abertos, mãos para cima
          const k = Math.sin(st.time * 4);
          N.shL.rotation.z = -1.0 - 0.2 * k; N.shR.rotation.z = 1.0 + 0.2 * k; N.shL.rotation.x = -0.6; N.shR.rotation.x = -0.6;
          N.elL.rotation.x = -1.0; N.elR.rotation.x = -1.0; N.spine.rotation.x = -0.1; N.head.rotation.x = -0.1 + 0.08 * k;
          break;
        }
        case 'hurt': { // reação à falta: no chão segurando a perna; no fim levanta apoiando um joelho (v8.0)
          if (u < 0.76) {
            rootX = 1.45 * ease(Math.min(1, u / 0.12)); offY = 0.02;
            N.hiR.rotation.x = -1.2; N.knR.rotation.x = 1.9; N.hiL.rotation.x = -0.2;
            N.shL.rotation.x = -1.6; N.shR.rotation.x = -1.6; N.elL.rotation.x = -1.2; N.elR.rotation.x = -1.2;
            N.spine.rotation.x = -0.6 + Math.sin(st.time * 3) * 0.08;
          } else {
            const k = ease((u - 0.76) / 0.24), kn = Math.sin(Math.PI * Math.min(1, 0.5 + k * 0.5));
            rootX = 1.45 * (1 - k) * 0.6;
            N.hips.position.y = r.hipY - 0.42 * kn; N.hiL.rotation.x = -0.15 * kn; N.knL.rotation.x = 1.75 * kn; N.hiR.rotation.x = -1.2 * kn; N.knR.rotation.x = 1.45 * kn;
            N.spine.rotation.x = 0.5 * kn; N.shL.rotation.x = N.shR.rotation.x = -0.6 * kn;
          }
          break;
        }
        case 'warmup': { // aquecimento: polichinelo e alongamento alternados
          const ph = (st.time * 1.6 + (r.id % 7)) % 4;
          if (ph < 2) {
            const k = Math.abs(Math.sin(ph * Math.PI * 1.5));
            N.shL.rotation.z = -2.7 * k; N.shR.rotation.z = 2.7 * k; N.hiL.rotation.z = -0.3 * k; N.hiR.rotation.z = 0.3 * k; offY = 0.12 * k;
          } else {
            const k = ease((ph - 2) / 0.6) * (1 - ease((ph - 3.4) / 0.6));
            N.spine.rotation.x = 1.0 * k; N.shL.rotation.x = -1.0 * k; N.shR.rotation.x = -1.0 * k; N.hiL.rotation.z = -0.35 * k; N.hiR.rotation.z = 0.35 * k;
          }
          break;
        }
        // ----- apresentação (tela de seleção de clubes) -----
        case 'pHips': case 'pCross': case 'pBall': case 'pClap': case 'pHold': case 'pLift': case 'pWave': case 'pTalk': {
          const tt = st.time, br = Math.sin(tt * 1.7);               // respiração
          N.spine.rotation.x = 0.03 * br - 0.04; N.chest.rotation.x = -0.025 * br;
          N.neck.rotation.y = Math.sin(tt * 0.37) * 0.22; N.neck.rotation.x = -0.05 + Math.sin(tt * 0.29) * 0.04;
          N.hips.rotation.y = Math.sin(tt * 0.31) * 0.06; offY = 0.006 * br;
          N.hiL.rotation.z = -0.09; N.hiR.rotation.z = 0.09; N.hiL.rotation.x = 0.02; N.hiR.rotation.x = -0.03; N.knL.rotation.x = 0.06; N.knR.rotation.x = 0.03;
          if (an.type === 'pHips') {               // mãos na cintura
            N.shL.rotation.set(0.45, 0.7, -0.7 - 0.02 * br); N.shR.rotation.set(0.45, -0.7, 0.7 + 0.02 * br);
            N.elL.rotation.set(-1.8, 0, 0); N.elR.rotation.set(-1.8, 0, 0);
          } else if (an.type === 'pCross') {       // braços cruzados
            N.shL.rotation.set(0.05, 1.25, -0.25 - 0.015 * br); N.shR.rotation.set(0.1, -1.25, 0.25 + 0.015 * br);
            N.elL.rotation.set(-2.1, 0, 0); N.elR.rotation.set(-2.0, 0, 0);
          } else if (an.type === 'pClap') {        // aplaude a torcida
            const k = Math.abs(Math.sin(tt * 4.2));
            N.shL.rotation.set(-1.05, -0.35 + 0.18 * k, -0.15); N.shR.rotation.set(-1.05, 0.35 - 0.18 * k, 0.15);
            N.elL.rotation.set(-1.1, 0, 0); N.elR.rotation.set(-1.1, 0, 0);
          } else if (an.type === 'pHold') {        // segura o troféu na frente do peito
            N.shL.rotation.set(-0.55, 1.0, -0.3); N.shR.rotation.set(-0.55, -1.0, 0.3);
            N.elL.rotation.set(-1.45, 0, 0); N.elR.rotation.set(-1.45, 0, 0);
          } else if (an.type === 'pLift') {        // ergue o troféu acima da cabeça (comemoração)
            const k = Math.sin(tt * 3.2) * 0.12;
            N.shL.rotation.set(-0.25, 0, -2.75 + k); N.shR.rotation.set(-0.25, 0, 2.75 - k);
            N.elL.rotation.set(-0.35, 0, 0); N.elR.rotation.set(-0.35, 0, 0);
            N.spine.rotation.x = -0.12; N.neck.rotation.x = -0.25; offY = Math.abs(Math.sin(tt * 3.2)) * 0.05;
          } else if (an.type === 'pWave') {        // acena para o público
            N.shR.rotation.set(-0.2 + Math.sin(tt * 6) * 0.25, 0, 2.3); N.elR.rotation.set(-0.7, 0, 0);
            N.shL.rotation.set(0, 0, -0.12); N.elL.rotation.set(-0.2, 0, 0);
          } else if (an.type === 'pTalk') {        // apresentador gesticulando
            N.shR.rotation.set(-0.8 + Math.sin(tt * 2.1) * 0.15, -0.3, 0.25); N.elR.rotation.set(-0.9 + Math.sin(tt * 2.7) * 0.2, 0, 0);
            N.shL.rotation.set(-0.35, 0.6, -0.2); N.elL.rotation.set(-1.5, 0, 0);
          } else {                                 // braços soltos, balanço leve
            N.shL.rotation.set(0.05 * br, 0, -0.12); N.shR.rotation.set(-0.05 * br, 0, 0.12);
            N.elL.rotation.set(-0.25, 0, 0); N.elR.rotation.set(-0.25, 0, 0);
          }
          break;
        }
        default: return null;
      }
      return { offR, offY, rootX, rootZ };
    },

    // ---------- IK: leva o pé do chute até a bola no instante do contato ----------
    kickIK(r, N, an, u, st) {
      if (!st.ballLocal || !an || ['pass', 'shoot', 'longpass', 'volley', 'chip', 'cross', 'heel', 'gkpunt'].indexOf(an.type) < 0) return;
      const h = an.hit != null ? U.clamp(an.hit / an.dur, 0.1, 0.8) : 0.35;
      const w = bell(u, h - 0.16, h + 0.14);
      if (w <= 0.01) return;
      const lf = r.look && r.look.foot === 'E';
      const H = lf ? N.hiL : N.hiR, K = lf ? N.knL : N.knR;
      const B = r.B || { legs: 1 };
      const L1 = 0.45 * B.legs, L2 = 0.43 * B.legs;
      const hipX = lf ? -0.1 : 0.1, hipY = N.hips.position.y - 0.03;
      const bl = st.ballLocal;   // bola no espaço do jogador (x: direita, y: altura, z: frente), na escala do modelo
      const dx = bl.x - hipX, dy = bl.y + 0.06 - hipY, dz = bl.z;
      const d = U.clamp(Math.hypot(dy, dz), 0.25, L1 + L2 - 0.01);
      // duas articulações no plano lateral: ângulo até a bola + abertura da coxa (lei dos cossenos)
      const phi = Math.atan2(dz, -dy);                                   // 0 = perna reta para baixo; >0 = para frente
      const alpha = Math.acos(U.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
      const knee = Math.PI - Math.acos(U.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
      H.rotation.x = U.lerp(H.rotation.x, -(phi + alpha), w);           // rotação negativa = perna para frente
      K.rotation.x = U.lerp(K.rotation.x, U.clamp(knee, 0, 2.2), w);
      H.rotation.z = U.lerp(H.rotation.z, U.clamp(Math.atan2(dx, Math.max(0.2, -dy)), -0.6, 0.6), w);
    },

    // ---------- transição suave entre animações ----------
    blend(r, N, st) {
      const key = st.anim ? st.anim.type + ':' + (st.anim._id || (st.anim._id = Math.random())) : 'loco';
      const dt = st.dt || 0.016;
      if (r._bKey !== undefined && r._bKey !== key && r._last) { r._bFrom = r._last; r._bT = 0; r._bDur = st.anim ? 0.08 : 0.18; }
      r._bKey = key;
      if (r._bFrom && r._bT < r._bDur) {
        r._bT += dt;
        const k = ease(r._bT / r._bDur);
        for (const j of ROT) {
          const f = r._bFrom[j], rot = N[j].rotation;
          rot.x = U.lerp(f[0], rot.x, k); rot.y = U.lerp(f[1], rot.y, k); rot.z = U.lerp(f[2], rot.z, k);
        }
        N.hips.position.y = U.lerp(r._bFrom.hy, N.hips.position.y, k);
      } else r._bFrom = null;
      const snap = r._last || (r._last = {});
      for (const j of ROT) { const rot = N[j].rotation; const s = snap[j] || (snap[j] = [0, 0, 0]); s[0] = rot.x; s[1] = rot.y; s[2] = rot.z; }
      snap.hy = N.hips.position.y;
    }
  };
  FC.AnimLib = Anim;
})(window.FC = window.FC || {});
