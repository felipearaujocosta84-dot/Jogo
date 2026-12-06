/* STREET CHAMPIONS — cenários 2D desenhados por código: fundo em camadas com parallax,
   elementos animados, iluminação e efeitos ambientais. Cada arena tem música própria.
   Para usar arte própria, coloque imagens em assets/backgrounds/ e preencha `images` da arena
   ({ far: 'assets/backgrounds/city_far.png', mid: '...' }) — elas substituem as camadas geradas. */
'use strict';
(function (SC) {
  const YTOP = -300, LH = 940; // a camada cobre do topo (y = -300) até o chão
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const G = () => SC.GROUND;

  function grad(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function glow(ctx, x, y, r, color, a = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }

  // ---------------- definição das arenas ----------------
  const STAGES = [
    { id: 'city', name: 'Arena Urbana', desc: 'Um beco iluminado por neon no coração da metrópole.', music: 'city', wet: 0.2, near: 'city', react: 'neon',
      sky: [[0, '#1b0b33'], [0.55, '#5a1f5c'], [1, '#ff7a4a']], light: 'rgba(255,90,180,0.10)', floor: ['#2a2530', '#121016'],
      far(ctx, w, R) {
        glow(ctx, w * 0.7, -120, 120, 'rgba(255,230,200,0.9)'); ctx.fillStyle = '#ffeacc'; ctx.beginPath(); ctx.arc(w * 0.7, -120, 46, 0, 7); ctx.fill();
        for (let layer = 0; layer < 2; layer++) {
          let x = 0;
          while (x < w) {
            const bw = 60 + R() * 120, bh = 200 + R() * (layer ? 260 : 380), y = G() - 120 - bh + layer * 60;
            ctx.fillStyle = layer ? '#1d1430' : '#140d24'; ctx.fillRect(x, y, bw, G() - y);
            if (R() < 0.3) { ctx.fillRect(x + bw * 0.45, y - 40, 4, 40); ctx.fillStyle = '#ff3355'; ctx.fillRect(x + bw * 0.45 - 2, y - 44, 8, 6); }
            ctx.fillStyle = layer ? 'rgba(255,214,120,0.75)' : 'rgba(255,200,120,0.45)';
            for (let wy = y + 12; wy < G() - 140; wy += 18) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (R() < 0.35) ctx.fillRect(wx, wy, 7, 9);
            x += bw + R() * 10;
          }
        }
      },
      mid(ctx, w, R) {
        let x = -40;
        while (x < w) {
          const bw = 220 + R() * 160, bh = 380 + R() * 220, y = G() - 60 - bh;
          ctx.fillStyle = grad(ctx, 0, y, 0, G(), [[0, '#3a2a48'], [1, '#1c1424']]); ctx.fillRect(x, y, bw, G() - y);
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
          for (let by = y + 20; by < G() - 60; by += 22) { ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + bw, by); ctx.stroke(); }
          for (let wy = y + 40; wy < G() - 160; wy += 90) for (let wx = x + 25; wx < x + bw - 50; wx += 70) {
            ctx.fillStyle = R() < 0.5 ? '#ffcf7a' : '#2a2238'; ctx.fillRect(wx, wy, 34, 46);
            ctx.strokeStyle = '#120c18'; ctx.lineWidth = 4; ctx.strokeRect(wx, wy, 34, 46);
          }
          // escada de incêndio
          if (R() < 0.6) {
            ctx.strokeStyle = '#120c18'; ctx.lineWidth = 3;
            for (let fy = y + 120; fy < G() - 120; fy += 110) { ctx.strokeRect(x + bw * 0.3, fy, 90, 6); ctx.beginPath(); ctx.moveTo(x + bw * 0.3, fy + 6); ctx.lineTo(x + bw * 0.3 + 90, fy + 100); ctx.stroke(); }
          }
          x += bw + 20 + R() * 40;
        }
        // grafites e cerca
        ctx.font = '900 64px Impact, sans-serif';
        [['STREET', '#ff3fd0'], ['CHAMPS', '#3cff6a'], ['K.O.', '#ffd700'], ['FIGHT!', '#3aa0ff']].forEach(([t, c], i) => {
          ctx.save(); ctx.translate(180 + i * w / 4.2, G() - 120); ctx.rotate(-0.08); ctx.lineWidth = 8; ctx.strokeStyle = '#000';
          ctx.strokeText(t, 0, 0); ctx.fillStyle = c; ctx.fillText(t, 0, 0); ctx.restore();
        });
        ctx.strokeStyle = 'rgba(160,160,180,0.55)'; ctx.lineWidth = 2;
        for (let fx = 0; fx < w; fx += 18) { ctx.beginPath(); ctx.moveTo(fx, G() - 230); ctx.lineTo(fx + 120, G() - 60); ctx.moveTo(fx + 120, G() - 230); ctx.lineTo(fx, G() - 60); ctx.stroke(); }
        ctx.fillStyle = '#16121c'; ctx.fillRect(0, G() - 236, w, 8);
        for (let px = 0; px < w; px += 300) ctx.fillRect(px, G() - 240, 10, 180);
      },
      neon: [[0.18, -40, '#ff3fd0', 'BAR'], [0.46, -10, '#3aa0ff', '24H'], [0.78, -60, '#3cff6a', 'GYM']],
      dynamic(ctx, st, t, cam) {
        // letreiros de neon piscando
        for (const [fx, y, c, txt] of st.neon) {
          const on = (Math.sin(t * 0.05 + fx * 10) > -0.85 || (t % 7 < 3)) && !(st.shock > 0.25 && (t + fx * 9) % 6 < 3);
          const x = fx * SC.STAGE_W;
          ctx.font = '900 54px Impact, sans-serif'; ctx.textAlign = 'center';
          ctx.globalAlpha = on ? 1 : 0.25; ctx.shadowColor = c; ctx.shadowBlur = on ? 24 : 0;
          ctx.fillStyle = c; ctx.fillText(txt, x, G() - 330 + y); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
        drawCrowd(ctx, t, '#0b0810', 26);
        // vapor do bueiro
        if (t % 6 === 0) st.fxAmbient.spawn({ type: 'smoke', x: SC.STAGE_W * 0.33 + SC.rand(-20, 20), y: G() + 6, vx: SC.rand(-0.3, 0.3), vy: -1.2, life: 80, size: 14, grow: 0.5, color: 'rgba(220,220,240,1)', alpha: 0.18, drag: 1 });
      },
      floorDeco(ctx, x0, x1) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        for (let x = Math.floor(x0 / 160) * 160; x < x1; x += 160) ctx.fillRect(x, G() + 40, 80, 6);
        ctx.fillStyle = '#0d0b10'; ctx.beginPath(); ctx.ellipse(SC.STAGE_W * 0.33, G() + 8, 40, 7, 0, 0, 7); ctx.fill();
      },
    },
    { id: 'temple', name: 'Templo Antigo', desc: 'Ruínas sagradas ao pôr do sol, onde mestres treinam há mil anos.', music: 'temple', wet: 0.1, near: 'temple', react: 'dust',
      sky: [[0, '#2b1a4d'], [0.5, '#c0533a'], [1, '#ffcf6b']], light: 'rgba(255,170,60,0.10)', floor: ['#8a6b4a', '#4b3826'],
      far(ctx, w, R) {
        glow(ctx, w * 0.5, 60, 260, 'rgba(255,220,140,0.85)'); ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(w * 0.5, 60, 80, 0, 7); ctx.fill();
        for (let l = 0; l < 3; l++) {
          ctx.fillStyle = ['#6b3a4f', '#4e2a42', '#331c33'][l]; ctx.beginPath(); ctx.moveTo(0, G());
          for (let x = 0; x <= w; x += 40) ctx.lineTo(x, G() - 180 - l * -40 - Math.abs(Math.sin(x * 0.004 + l * 2)) * (260 - l * 60) - R() * 20);
          ctx.lineTo(w, G()); ctx.fill();
        }
        // pagode distante
        const px = w * 0.3, py = G() - 330; ctx.fillStyle = '#26142a';
        for (let i = 0; i < 4; i++) { const ww = 140 - i * 26; ctx.fillRect(px - ww / 2 + 10, py - i * 50, ww - 20, 40); ctx.beginPath(); ctx.moveTo(px - ww / 2 - 20, py - i * 50); ctx.lineTo(px + ww / 2 + 20, py - i * 50); ctx.lineTo(px, py - i * 50 - 28); ctx.fill(); }
      },
      mid(ctx, w, R) {
        // escadaria e colunas
        ctx.fillStyle = '#5b4632'; ctx.fillRect(0, G() - 90, w, 90);
        for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#6e5640' : '#5f4a36'; ctx.fillRect(0, G() - 90 + i * 22, w, 22); }
        for (let x = 60; x < w; x += 360) {
          ctx.fillStyle = grad(ctx, x, 0, x + 70, 0, [[0, '#8f7458'], [0.5, '#c9a57b'], [1, '#7a614a']]);
          ctx.fillRect(x, G() - 560, 70, 470);
          ctx.fillStyle = '#a3845f'; ctx.fillRect(x - 14, G() - 580, 98, 26); ctx.fillRect(x - 10, G() - 110, 90, 22);
          ctx.strokeStyle = 'rgba(60,40,20,0.4)'; ctx.lineWidth = 2;
          for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 12 + k * 15, G() - 552); ctx.lineTo(x + 12 + k * 15, G() - 112); ctx.stroke(); }
          if (R() < 0.6) { ctx.fillStyle = 'rgba(60,110,50,0.8)'; for (let v = 0; v < 6; v++) { ctx.beginPath(); ctx.ellipse(x + R() * 70, G() - 560 + v * 30 + R() * 20, 14, 7, R() * 3, 0, 7); ctx.fill(); } }
        }
        // estátua de guerreiro
        const sx = w * 0.5; ctx.fillStyle = '#7d6a55';
        ctx.fillRect(sx - 80, G() - 190, 160, 100);
        ctx.beginPath(); ctx.ellipse(sx, G() - 300, 70, 110, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(sx, G() - 430, 40, 0, 7); ctx.fill();
        ctx.fillRect(sx - 120, G() - 370, 240, 30);
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(sx + 20, G() - 300, 40, 100, 0, 0, 7); ctx.fill();
        // viga com lanternas
        ctx.fillStyle = '#5a1e14'; ctx.fillRect(0, G() - 640, w, 26);
      },
      dynamic(ctx, st, t) {
        for (let i = 0; i < 9; i++) {
          const x = 120 + i * 210, sw = Math.sin(t * 0.03 + i) * (0.12 + st.shock * 0.5), y0 = G() - 614;
          ctx.save(); ctx.translate(x, y0); ctx.rotate(sw);
          ctx.strokeStyle = '#2a120c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.stroke();
          ctx.fillStyle = '#d8322a'; ctx.beginPath(); ctx.ellipse(0, 64, 18, 26, 0, 0, 7); ctx.fill();
          ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 64, 60, 'rgba(255,170,80,0.5)', 0.6 + 0.1 * Math.sin(t * 0.2 + i));
          ctx.globalCompositeOperation = 'source-over'; ctx.restore();
        }
        for (const x of [260, SC.STAGE_W - 260]) torch(ctx, st, x, G() - 150, t);
        if (t % 9 === 0) st.fxAmbient.spawn({ type: 'leaf', x: SC.rand(0, SC.STAGE_W), y: -40, vx: SC.rand(0.5, 1.8), vy: SC.rand(0.8, 1.6), life: 400, size: 6, color: SC.pick(['#ff9fc0', '#ffd0e0', '#f2a65a']), vr: 0.05, drag: 1, alpha: 0.9 });
        lightRays(ctx, t, 'rgba(255,220,150,0.06)');
      },
      floorDeco(ctx, x0, x1) {
        ctx.strokeStyle = 'rgba(40,25,10,0.35)'; ctx.lineWidth = 2;
        for (let x = Math.floor(x0 / 120) * 120; x < x1; x += 120) { ctx.beginPath(); ctx.moveTo(x, G()); ctx.lineTo(x - 60, G() + 120); ctx.stroke(); }
        for (let y = G() + 30; y < G() + 140; y += 34) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
      },
    },
    { id: 'castle', name: 'Castelo Medieval', desc: 'O pátio de uma fortaleza durante uma tempestade.', music: 'castle', wet: 0.22, near: 'castle', react: 'dust',
      sky: [[0, '#05070f'], [0.6, '#1b2540'], [1, '#39456a']], light: 'rgba(120,150,255,0.08)', floor: ['#4a4a52', '#22222a'],
      far(ctx, w, R) {
        glow(ctx, w * 0.25, -100, 140, 'rgba(220,230,255,0.6)'); ctx.fillStyle = '#e6ecff'; ctx.beginPath(); ctx.arc(w * 0.25, -100, 50, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(30,36,60,0.9)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(R() * w, -150 + R() * 200, 220, 40, 0, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#121626'; ctx.beginPath(); ctx.moveTo(0, G());
        for (let x = 0; x <= w; x += 50) ctx.lineTo(x, G() - 160 - Math.sin(x * 0.003) * 80 - R() * 20); ctx.lineTo(w, G()); ctx.fill();
        // castelo no morro
        const cx = w * 0.62, cy = G() - 260; ctx.fillStyle = '#0c0f1c';
        ctx.fillRect(cx - 220, cy - 120, 440, 140);
        [[-220, 260], [-90, 330], [60, 300], [200, 250]].forEach(([dx, h]) => {
          ctx.fillRect(cx + dx - 26, cy - h + 20, 52, h); ctx.beginPath(); ctx.moveTo(cx + dx - 34, cy - h + 20); ctx.lineTo(cx + dx + 34, cy - h + 20); ctx.lineTo(cx + dx, cy - h - 50); ctx.fill();
        });
        ctx.fillStyle = 'rgba(255,200,90,0.8)'; for (let i = 0; i < 14; i++) ctx.fillRect(cx - 200 + R() * 400, cy - 240 + R() * 220, 6, 10);
      },
      mid(ctx, w, R) {
        const wy = G() - 420;
        ctx.fillStyle = grad(ctx, 0, wy, 0, G(), [[0, '#545a6e'], [1, '#2c3040']]); ctx.fillRect(0, wy, w, G() - wy);
        for (let x = 0; x < w; x += 70) { ctx.fillRect(x, wy - 40, 44, 40); }
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
        for (let y = wy; y < G(); y += 34) { const off = ((y / 34) % 2) * 40; for (let x = -off; x < w; x += 80) ctx.strokeRect(x, y, 80, 34); }
        // portão
        const gx = w * 0.5; ctx.fillStyle = '#16121a'; ctx.beginPath(); ctx.moveTo(gx - 120, G()); ctx.lineTo(gx - 120, G() - 220); ctx.arc(gx, G() - 220, 120, Math.PI, 0); ctx.lineTo(gx + 120, G()); ctx.fill();
        ctx.strokeStyle = '#4b3a2a'; ctx.lineWidth = 6; for (let x = gx - 110; x < gx + 120; x += 28) { ctx.beginPath(); ctx.moveTo(x, G() - 300); ctx.lineTo(x, G()); ctx.stroke(); }
        for (let y = G() - 260; y < G(); y += 40) { ctx.beginPath(); ctx.moveTo(gx - 118, y); ctx.lineTo(gx + 118, y); ctx.stroke(); }
      },
      banners: [0.15, 0.35, 0.65, 0.85],
      dynamic(ctx, st, t) {
        for (let i = 0; i < st.banners.length; i++) {
          const x = st.banners[i] * SC.STAGE_W, y = G() - 400;
          ctx.fillStyle = i % 2 ? '#7a1020' : '#1d3a8a'; ctx.beginPath(); ctx.moveTo(x - 40, y);
          for (let k = 0; k <= 10; k++) ctx.lineTo(x + 40 + Math.sin(t * 0.08 + k * 0.6 + i) * k * 1.4, y + k * 22);
          ctx.lineTo(x, y + 250); ctx.lineTo(x - 40 + Math.sin(t * 0.08 + i) * 10, y + 220); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#e2b13c'; ctx.beginPath(); ctx.arc(x + Math.sin(t * 0.08 + 5 + i) * 6, y + 90, 18, 0, 7); ctx.fill();
        }
        for (const x of [SC.STAGE_W * 0.25, SC.STAGE_W * 0.75]) torch(ctx, st, x, G() - 260, t);
        // relâmpago periódico
        if (st.flashT > 0) st.flashT--;
        if (t % 420 === 200) { st.flashT = 18; SC.Audio.sfx('explosion', { vol: 0.4 }); }
      },
      front(ctx, st, t, cam) { rain(ctx, cam, t, 'rgba(170,190,255,0.35)'); if (st.flashT > 0) { ctx.fillStyle = `rgba(220,230,255,${st.flashT / 30})`; ctx.fillRect(0, 0, SC.W, SC.H); } },
      floorDeco(ctx, x0, x1) {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
        for (let y = G() + 10, r = 0; y < G() + 160; y += 26, r++) for (let x = Math.floor(x0 / 60) * 60 + (r % 2) * 30; x < x1; x += 60) ctx.strokeRect(x, y, 60, 26);
        ctx.fillStyle = 'rgba(140,160,220,0.12)'; for (let x = Math.floor(x0 / 340) * 340; x < x1; x += 340) { ctx.beginPath(); ctx.ellipse(x + 100, G() + 70, 90, 12, 0, 0, 7); ctx.fill(); }
      },
    },
    { id: 'forest', name: 'Floresta Misteriosa', desc: 'Cogumelos azuis brilham entre árvores milenares.', music: 'forest', wet: 0.06, near: 'forest', react: 'leaves',
      sky: [[0, '#020a14'], [0.6, '#0a2a33'], [1, '#164a4a']], light: 'rgba(80,220,255,0.07)', floor: ['#1e3a2a', '#0b1a12'],
      far(ctx, w, R) {
        glow(ctx, w * 0.55, -60, 220, 'rgba(180,255,240,0.5)'); ctx.fillStyle = '#d9fff5'; ctx.beginPath(); ctx.arc(w * 0.55, -60, 70, 0, 7); ctx.fill();
        for (let l = 0; l < 3; l++) {
          ctx.fillStyle = ['#0d2a2e', '#0a2126', '#06171b'][l];
          for (let x = -40; x < w; x += 70 + R() * 60) {
            const h = 380 + R() * 260 - l * 40, tw = 26 + R() * 20;
            ctx.fillRect(x, G() - h, tw, h);
            ctx.beginPath(); ctx.ellipse(x + tw / 2, G() - h, 90 + R() * 50, 120 + R() * 60, 0, 0, 7); ctx.fill();
          }
        }
      },
      mid(ctx, w, R) {
        for (let x = 0; x < w; x += 300 + R() * 200) {
          const tw = 90 + R() * 70;
          ctx.fillStyle = grad(ctx, x, 0, x + tw, 0, [[0, '#1a120c'], [0.5, '#3b2a1c'], [1, '#160f0a']]);
          ctx.beginPath(); ctx.moveTo(x - 30, G()); ctx.quadraticCurveTo(x + 10, G() - 60, x + 10, G() - 200); ctx.lineTo(x + 10, YTOP);
          ctx.lineTo(x + tw - 10, YTOP); ctx.lineTo(x + tw - 10, G() - 200); ctx.quadraticCurveTo(x + tw - 10, G() - 60, x + tw + 30, G()); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
          for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + 20 + k * (tw - 40) / 4, YTOP); ctx.lineTo(x + 20 + k * (tw - 40) / 4 + R() * 6, G() - 60); ctx.stroke(); }
          ctx.strokeStyle = 'rgba(40,120,70,0.7)'; ctx.lineWidth = 4;
          for (let v = 0; v < 3; v++) { const vx = x + R() * tw; ctx.beginPath(); ctx.moveTo(vx, YTOP); ctx.quadraticCurveTo(vx + 30, G() - 500, vx - 10, G() - 300 - R() * 200); ctx.stroke(); }
        }
        ctx.fillStyle = '#0f2a1a'; for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, G()); ctx.lineTo(x + 12, G() - 30 - R() * 30); ctx.lineTo(x + 24, G()); ctx.fill(); }
      },
      shrooms: Array.from({ length: 14 }, (_, i) => [(i + 0.5) / 14 + (i % 3) * 0.01, 0.6 + (i * 7 % 5) / 8]),
      dynamic(ctx, st, t) {
        for (let i = 0; i < st.shrooms.length; i++) {
          const [fx, s] = st.shrooms[i], x = fx * SC.STAGE_W, y = G() - 4, k = 0.7 + 0.3 * Math.sin(t * 0.04 + i);
          ctx.fillStyle = '#d8e8e8'; ctx.fillRect(x - 5 * s, y - 34 * s, 10 * s, 34 * s);
          ctx.fillStyle = `rgba(70,190,255,${0.7 + 0.3 * k})`; ctx.beginPath(); ctx.ellipse(x, y - 34 * s, 28 * s, 18 * s, 0, Math.PI, 0); ctx.fill();
          ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 36 * s, 70 * s, 'rgba(60,180,255,0.5)', k); ctx.globalCompositeOperation = 'source-over';
        }
        if (t % 5 === 0) st.fxAmbient.spawn({ type: 'orb', x: SC.rand(0, SC.STAGE_W), y: G() - SC.rand(20, 400), vx: SC.rand(-0.6, 0.6), vy: SC.rand(-0.6, 0.3), life: 160, size: 2.5, color: '#d9ff7a', additive: true, drag: 1 });
      },
      front(ctx, st, t, cam) {
        ctx.save(); ctx.globalAlpha = 0.16;
        for (let i = 0; i < 3; i++) {
          const y = SC.H - 120 - i * 50, off = (t * (0.3 + i * 0.15) + i * 400) % (SC.W + 800) - 400;
          ctx.fillStyle = grad(ctx, 0, y - 60, 0, y + 60, [[0, 'rgba(180,240,230,0)'], [0.5, 'rgba(180,240,230,1)'], [1, 'rgba(180,240,230,0)']]);
          ctx.fillRect(off - 400, y - 60, 1200, 120); ctx.fillRect(off - 400 - SC.W - 800, y - 60, 1200, 120);
        }
        ctx.restore();
      },
      floorDeco(ctx, x0, x1) {
        ctx.fillStyle = 'rgba(80,140,80,0.25)';
        for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) { ctx.beginPath(); ctx.ellipse(x + 20, G() + 20 + (x % 120) / 3, 24, 5, 0, 0, 7); ctx.fill(); }
      },
    },
    { id: 'underground', name: 'Arena Subterrânea', desc: 'Um ringue clandestino numa caverna de lava.', music: 'underground', wet: 0.12, near: 'underground', react: 'sparks',
      sky: [[0, '#060304'], [0.6, '#1a0806'], [1, '#3a1206']], light: 'rgba(255,90,30,0.10)', floor: ['#3a2a24', '#140c0a'],
      far(ctx, w, R) {
        ctx.fillStyle = '#120807'; ctx.fillRect(0, YTOP, w, G() - YTOP);
        ctx.strokeStyle = 'rgba(255,110,30,0.85)'; ctx.lineWidth = 3;
        for (let i = 0; i < 26; i++) { let x = R() * w, y = YTOP + R() * 500; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += R() * 40 - 20; y += 20 + R() * 30; ctx.lineTo(x, y); } ctx.stroke(); }
        ctx.fillStyle = '#1e0e0a'; for (let x = 0; x < w; x += 60 + R() * 60) { ctx.beginPath(); ctx.moveTo(x, YTOP); ctx.lineTo(x + 30 + R() * 20, YTOP + 120 + R() * 160); ctx.lineTo(x + 60, YTOP); ctx.fill(); }
        // arquibancadas
        for (let r = 0; r < 5; r++) { ctx.fillStyle = r % 2 ? '#2a1612' : '#22110e'; ctx.fillRect(0, G() - 360 + r * 50, w, 50); }
        for (let r = 0; r < 5; r++) for (let x = 0; x < w; x += 26) { ctx.fillStyle = `hsl(${R() * 40},${20 + R() * 30}%,${8 + R() * 10}%)`; ctx.beginPath(); ctx.arc(x + R() * 10, G() - 370 + r * 50, 10, 0, 7); ctx.fill(); }
      },
      mid(ctx, w, R) {
        // grade da jaula
        ctx.strokeStyle = 'rgba(150,150,160,0.55)'; ctx.lineWidth = 2;
        for (let x = 0; x < w; x += 22) { ctx.beginPath(); ctx.moveTo(x, G() - 300); ctx.lineTo(x + 140, G() - 40); ctx.moveTo(x + 140, G() - 300); ctx.lineTo(x, G() - 40); ctx.stroke(); }
        ctx.fillStyle = '#2b2b31'; ctx.fillRect(0, G() - 306, w, 12); ctx.fillRect(0, G() - 46, w, 12);
        for (let x = 0; x < w; x += 260) { ctx.fillStyle = '#3a3a44'; ctx.fillRect(x, G() - 320, 16, 290); }
        ctx.fillStyle = '#ffcf3f'; ctx.font = '900 46px Impact, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('STREET CHAMPIONS · UNDERGROUND', w / 2, G() - 330);
      },
      dynamic(ctx, st, t) {
        for (let i = 0; i < 5; i++) {
          const x = (i + 0.5) / 5 * SC.STAGE_W, sw = Math.sin(t * 0.025 + i * 1.3) * (0.18 + st.shock * 0.5);
          ctx.save(); ctx.translate(x, -260); ctx.rotate(sw);
          ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 200); ctx.stroke();
          ctx.fillStyle = '#333'; ctx.beginPath(); ctx.moveTo(-30, 200); ctx.lineTo(30, 200); ctx.lineTo(16, 180); ctx.lineTo(-16, 180); ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = grad(ctx, 0, 200, 0, 880, [[0, 'rgba(255,220,150,0.28)'], [1, 'rgba(255,220,150,0)']]);
          ctx.beginPath(); ctx.moveTo(-26, 200); ctx.lineTo(26, 200); ctx.lineTo(180, 880); ctx.lineTo(-180, 880); ctx.fill();
          ctx.globalCompositeOperation = 'source-over'; ctx.restore();
        }
        drawCrowd(ctx, t, '#070303', 30);
        if (t % 3 === 0) st.fxAmbient.spawn({ type: 'orb', x: SC.rand(0, SC.STAGE_W), y: G() + 10, vx: SC.rand(-0.5, 0.5), vy: SC.rand(-2.5, -1), life: 150, size: SC.rand(1.5, 3), color: '#ff8a2a', additive: true, drag: 1 });
      },
      floorDeco(ctx, x0, x1, t) {
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3;
        for (let x = Math.floor(x0 / 50) * 50; x < x1; x += 50) { ctx.beginPath(); ctx.moveTo(x, G()); ctx.lineTo(x, G() + 200); ctx.stroke(); }
        const k = 0.5 + 0.5 * Math.sin((t || 0) * 0.05);
        ctx.fillStyle = `rgba(255,90,20,${0.15 + 0.12 * k})`; ctx.fillRect(x0, G() + 130, x1 - x0, 80);
      },
    },
  ];

  // ---------- primeiro plano (parallax mais rápido que a luta, escuro e desfocado pela distância) ----------
  const NEAR = {
    city: [[0.08, (c, h) => { c.fillRect(-14, -h, 28, h); c.fillRect(-60, -h, 120, 14); c.globalAlpha = 0.5; c.fillStyle = '#ffd9a0'; c.beginPath(); c.ellipse(46, -h + 18, 18, 8, 0, 0, 7); c.fill(); }],
      [0.92, (c, h) => { c.fillRect(-14, -h, 28, h); }]],
    temple: [[0.1, (c, h) => { c.fillRect(-70, -h, 140, h); c.fillRect(-90, -h, 180, 40); }], [0.9, (c, h) => { c.fillRect(-70, -h, 140, h); c.fillRect(-90, -h, 180, 40); }]],
    castle: [[0.12, (c, h) => { c.fillRect(-80, -h, 160, h); for (let y = -h; y < 0; y += 60) c.fillRect(-90, y, 180, 8); }],
      [0.95, (c, h) => { c.fillRect(-60, -h, 120, h); }]],
    forest: [[0.05, (c, h) => { c.fillRect(-60, -h, 120, h); c.beginPath(); c.arc(30, -h * 0.6, 90, 0, 7); c.fill(); }],       [0.93, (c, h) => { c.fillRect(-50, -h, 100, h); c.beginPath(); c.arc(-30, -h * 0.7, 80, 0, 7); c.fill(); }]],
    underground: [[0.02, (c, h) => { c.fillRect(-20, -h, 40, h); for (let y = -h; y < 0; y += 50) c.fillRect(-20, y, 300, 4); }], [0.98, (c, h) => { c.fillRect(-20, -h, 40, h); for (let y = -h; y < 0; y += 50) c.fillRect(-280, y, 300, 4); }]],
  };
  function drawNear(ctx, st, cam) {
    const list = NEAR[st.def.near]; if (!list || SC.Light.level() < 1) return;
    const f = 1.45, z = cam.zoom * 1.1;
    ctx.save(); ctx.fillStyle = 'rgba(4,2,8,0.92)';
    for (const [fx, draw] of list) {
      const wx = fx * SC.STAGE_W, sx = (wx - cam.x) * z * f + SC.W / 2 + cam.shakeX * 1.4;
      if (sx < -400 || sx > SC.W + 400) continue;
      ctx.save(); ctx.translate(sx, SC.H + 30 + cam.shakeY * 1.4); ctx.scale(z, z);
      const hype = SC.Game && SC.Game.hype && st.def.near === 'underground' ? Math.abs(Math.sin(st.t * 0.3 + fx * 9)) * 14 : 0;
      ctx.translate(0, -hype); ctx.fillStyle = 'rgba(4,2,8,0.92)'; draw(ctx, 900); ctx.restore();
    }
    ctx.restore();
  }

  function drawCrowd(ctx, t, color, n) {
    ctx.fillStyle = color;
    const step = SC.STAGE_W / n;
    for (let i = 0; i < n; i++) {
      const x = i * step + (i % 3) * 13, b = Math.abs(Math.sin(t * 0.09 + i * 1.7)) * (SC.Game && SC.Game.hype ? 14 : 5);
      const y = G() - 64 - b;
      ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill();
      ctx.fillRect(x - 18, y + 12, 36, 60);
      if (i % 4 === 0) { ctx.fillRect(x + 12, y - 30 - b, 7, 34); }
    }
  }
  function torch(ctx, st, x, y, t) {
    ctx.fillStyle = '#2a1d14'; ctx.fillRect(x - 6, y, 12, 60); ctx.fillRect(x - 14, y - 6, 28, 10);
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y - 20, 120, 'rgba(255,150,50,0.45)', 0.8 + 0.2 * Math.sin(t * 0.3));
    ctx.globalCompositeOperation = 'source-over';
    if (t % 2 === 0) st.fxAmbient.spawn({ type: 'fire', x: x + SC.rand(-6, 6), y: y - 8, vx: SC.rand(-0.4, 0.4), vy: SC.rand(-2.4, -1.2), life: 18, size: SC.rand(6, 10), grow: -0.35, color: '#ff8a2a', additive: true, drag: 0.98 });
  }
  function lightRays(ctx, t, color) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const x = 200 + i * 380 + Math.sin(t * 0.01 + i) * 30;
      ctx.beginPath(); ctx.moveTo(x, -300); ctx.lineTo(x + 90, -300); ctx.lineTo(x + 360, G()); ctx.lineTo(x + 140, G()); ctx.fill();
    }
    ctx.restore();
  }
  function rain(ctx, cam, t, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 97 + t * 7) % (SC.W + 100) - 50, y = (i * 53 + t * 22) % (SC.H + 60) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 22);
    }
    ctx.stroke();
  }

  // ---------------- construção e desenho ----------------
  class Stage {
    constructor(def, quality) {
      this.def = def; this.id = def.id; this.name = def.name; this.music = def.music;
      this.t = 0; this.flashT = 0; this.shock = 0; this.neon = def.neon; this.banners = def.banners; this.shrooms = def.shrooms;
      this.fxAmbient = new SC.Effects(); this.fxAmbient.max = quality === 'low' ? 60 : 140;
      const scale = quality === 'low' ? 0.55 : quality === 'medium' ? 0.75 : 1;
      this.layers = [
        { f: 0.15, c: null, draw: def.far, seed: 11 },
        { f: 0.5, c: null, draw: def.mid, seed: 23 },
      ];
      for (const L of this.layers) {
        L.w = Math.round(SC.STAGE_W * L.f + 2200);
        const imgKey = def.images && def.images[L === this.layers[0] ? 'far' : 'mid'];
        L.c = SC.makeCanvas(L.w * scale, LH * scale);
        const ctx = L.c.getContext('2d');
        ctx.scale(scale, scale); ctx.translate(0, -YTOP);
        if (imgKey && SC.Loader.images[imgKey]) ctx.drawImage(SC.Loader.images[imgKey], 0, YTOP, L.w, LH);
        else L.draw.call(this, ctx, L.w, rng(L.seed + def.id.length * 7));
        L.scale = scale;
      }
      // vinheta
      this.vignette = SC.makeCanvas(256, 144);
      const v = this.vignette.getContext('2d');
      const g = v.createRadialGradient(128, 72, 40, 128, 72, 150);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
      v.fillStyle = g; v.fillRect(0, 0, 256, 144);
    }

    // desenha o fundo em coordenadas de tela, com parallax
    drawBack(ctx, cam) {
      const d = this.def;
      ctx.fillStyle = grad(ctx, 0, 0, 0, SC.H, d.sky); ctx.fillRect(0, 0, SC.W, SC.H);
      for (const L of this.layers) {
        const z = cam.zoom;
        const sx = (0 - (cam.x * L.f + L.w / 2 - SC.STAGE_W / 2 * L.f)) * z + SC.W / 2 + cam.shakeX * L.f;
        const sy = (YTOP - cam.y) * z + SC.H / 2 + cam.shakeY * L.f;
        ctx.drawImage(L.c, sx, sy, L.w * z, LH * z);
      }
    }
    // chão e elementos animados (já dentro da transformação de câmera)
    drawWorld(ctx, cam) {
      this.cam = cam;
      const d = this.def, x0 = cam.x - SC.W / cam.zoom, x1 = cam.x + SC.W / cam.zoom;
      ctx.fillStyle = grad(ctx, 0, SC.GROUND, 0, SC.GROUND + 260, [[0, d.floor[0]], [1, d.floor[1]]]);
      ctx.fillRect(x0, SC.GROUND, x1 - x0, 400);
      ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x0, SC.GROUND, x1 - x0, 3);
      if (d.floorDeco) d.floorDeco(ctx, x0, x1, this.t);
      if (d.dynamic) d.dynamic(ctx, this, this.t, cam);
      this.fxAmbient.draw(ctx);
    }
    // camada à frente dos lutadores, iluminação e vinheta (coordenadas de tela)
    drawFront(ctx, cam) {
      const d = this.def;
      drawNear(ctx, this, cam);
      if (d.front) d.front(ctx, this, this.t, cam);
      ctx.fillStyle = d.light; ctx.fillRect(0, 0, SC.W, SC.H);
      ctx.drawImage(this.vignette, 0, 0, SC.W, SC.H);
    }
    update() { this.t++; this.fxAmbient.update(); this.shock *= 0.94; }

    // golpes fortes sacodem a arena: poeira caindo, faíscas, folhas, neon piscando, público vibrando
    react(x, power = 1) {
      this.shock = Math.min(1, this.shock + 0.45 * power);
      const fx = this.fxAmbient, n = Math.round((SC.Light.level() >= 2 ? 10 : 5) * power), cam = this.cam;
      const top = cam ? cam.y - SC.H / 2 / cam.zoom : SC.GROUND - 600;
      if (SC.Game) { SC.Game.hype = true; clearTimeout(this._hype); this._hype = setTimeout(() => { SC.Game.hype = false; }, 1600); }
      for (let i = 0; i < n; i++) {
        const px = x + SC.rand(-500, 500);
        switch (this.def.react) {
          case 'sparks': fx.spawn({ type: 'orb', x: px, y: top + SC.rand(0, 60), vx: SC.rand(-1, 1), vy: SC.rand(1, 4), g: 0.25, life: 70, size: SC.rand(1.5, 3), color: '#ffcf6a', additive: true, drag: 0.99 }); break;
          case 'leaves': fx.spawn({ type: 'leaf', x: px, y: top + SC.rand(0, 80), vx: SC.rand(-1.5, 1.5), vy: SC.rand(0.6, 1.6), life: 260, size: 6, color: SC.pick(['#3a8a4a', '#6fbf5a', '#2f6f3a']), vr: 0.06, drag: 1, alpha: 0.9 }); break;
          case 'neon': fx.spawn({ type: 'orb', x: px, y: top + SC.rand(0, 40), vx: SC.rand(-0.6, 0.6), vy: SC.rand(2, 4), g: 0.2, life: 60, size: SC.rand(1.2, 2.4), color: SC.pick(['#ff7ae0', '#7ad8ff']), additive: true, drag: 0.99 }); break;
          default: fx.spawn({ type: 'debris', x: px, y: top + SC.rand(0, 40), vx: SC.rand(-0.5, 0.5), vy: SC.rand(0, 2), g: 0.35, life: 90, size: SC.rand(2, 4), color: '#5c5048', vr: 0.2, rot: 0, drag: 1 });
        }
      }
      for (let i = 0; i < 2 + n / 2; i++) fx.spawn({ type: 'smoke', x: x + SC.rand(-120, 120), y: SC.GROUND + 4, vx: SC.rand(-2, 2), vy: -SC.rand(0.4, 1.2), life: 50, size: SC.rand(14, 24), grow: 0.4, color: 'rgba(150,140,130,1)', alpha: 0.3, drag: 0.96 });
    }

    thumb(w, h) {
      const c = SC.makeCanvas(w, h), x = c.getContext('2d');
      const save = { W: SC.W, H: SC.H };
      x.scale(w / 1280, h / 720); SC.W = 1280; SC.H = 720;
      const cam = { x: SC.STAGE_W / 2, y: SC.GROUND - 290 / 0.8, zoom: 0.8, shakeX: 0, shakeY: 0 };
      this.drawBack(x, cam);
      x.save(); x.translate(640, 360); x.scale(0.8, 0.8); x.translate(-cam.x, -cam.y); this.drawWorld(x, cam); x.restore();
      this.drawFront(x, cam);
      SC.W = save.W; SC.H = save.H;
      return c;
    }
  }

  SC.STAGES = STAGES;
  SC.Stage = Stage;
  SC.stageCache = {};
  SC.getStage = (i, quality) => {
    const key = i + ':' + quality;
    if (!SC.stageCache[key]) {
      // mantém no máximo 2 arenas em memória (celulares intermediários)
      const keys = Object.keys(SC.stageCache);
      if (keys.length >= 2) delete SC.stageCache[keys[0]];
      SC.stageCache[key] = new Stage(STAGES[i], quality);
    }
    return SC.stageCache[key];
  };
})(window.SC);
