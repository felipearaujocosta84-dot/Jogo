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

  const Anim = {
    // ---------- modificadores de locomoção (antes das ações) ----------
    locomotion(r, N, st, a) {
      // movimento lateral: corpo de lado, pernas abrindo e cruzando
      const side = st.side || 0;
      if (Math.abs(side) > 0.25 && (st.speed || 0) > 0.6) {
        const k = U.clamp(Math.abs(side), 0, 1) * Math.sign(side);
        const s = Math.sin(r.phase);
        N.hiL.rotation.z = -0.28 * k * Math.max(0, s) - 0.05; N.hiR.rotation.z = 0.28 * -k * Math.max(0, -s) + 0.05;
        N.hiL.rotation.x *= 1 - Math.abs(k) * 0.6; N.hiR.rotation.x *= 1 - Math.abs(k) * 0.6;
        N.spine.rotation.z = -0.12 * k;
      }
      // aceleração (inclina para frente) e freada (inclina para trás, passos curtos)
      const acc = U.clamp(st.accel || 0, -12, 12);
      if (acc > 1) N.spine.rotation.x += 0.025 * acc;
      else if (acc < -1) { N.spine.rotation.x += 0.03 * acc; N.hiL.rotation.x *= 0.8; N.hiR.rotation.x *= 0.8; }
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
        case 'hurt': { // reação à falta: no chão segurando a perna
          rootX = 1.45; offY = 0.02;
          N.hiR.rotation.x = -1.2; N.knR.rotation.x = 1.9; N.hiL.rotation.x = -0.2;
          N.shL.rotation.x = -1.6; N.shR.rotation.x = -1.6; N.elL.rotation.x = -1.2; N.elR.rotation.x = -1.2;
          N.spine.rotation.x = -0.6 + Math.sin(st.time * 3) * 0.08;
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
