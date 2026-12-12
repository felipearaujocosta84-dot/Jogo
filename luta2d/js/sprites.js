/* Gerador de sprites em pixel art: cada quadro de animação é rasterizado a partir
   de um esqueleto (pose), com contorno, sombreamento automático e paleta por personagem.
   Os quadros ficam em cache: depois do primeiro uso, desenhar é só um drawImage. */
(function () {
  'use strict';
  const KA = window.KA = window.KA || {};

  const SW = 124, SH = 112, OX = 62, OY = 104;   // tamanho do quadro e origem (pés)
  const M = new Uint8Array(SW * SH);          // material por pixel
  const D = new Uint8Array(SW * SH);          // 1 = pixel de membro de trás (mais escuro)
  let dark = 0;

  const MAT = { OUT: 1, SKIN: 2, TOP: 3, BOT: 4, BELT: 5, BOOT: 6, HAIR: 7, ACC: 8, EYE: 9, UNDER: 10, SCARF: 11, WHITE: 12, PAD: 13, METAL: 14, GLOW: 15, CAPE: 16, WING: 17, WING2: 18, GOLD: 19 };
  const NOSHADE = { 9: 1, 12: 1, 15: 1 };

  // ---------- rasterização ----------
  function set(x, y, m) {
    if (x < 0 || y < 0 || x >= SW || y >= SH) return;
    const i = y * SW + x; M[i] = m; D[i] = dark;
  }
  function disc(cx, cy, r, m) {
    const R = Math.ceil(r) + 1, rr = r * r + 0.3 * r;
    const fx = cx - Math.floor(cx), fy = cy - Math.floor(cy);
    const bx = Math.floor(cx), by = Math.floor(cy);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const dx = x + 0.5 - fx, dy = y + 0.5 - fy;
      if (dx * dx + dy * dy <= rr) set(bx + x, by + y, m);
    }
  }
  function thick(a, b, r0, r1, m) {
    if (r1 === undefined) r1 = r0;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(d * 1.6));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      disc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r0 + (r1 - r0) * t, m);
    }
  }
  function poly(pts, m) {
    let minY = 1e9, maxY = -1e9;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    minY = Math.max(0, Math.floor(minY)); maxY = Math.min(SH - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
          xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) set(x, y, m);
      }
    }
  }

  // ---------- cores ----------
  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function tri(hex) {
    hex = hex || '#808080';
    const b = hexRgb(hex);
    return [mix(b, [255, 250, 235], 0.32), b, mix(b, [20, 14, 40], 0.42)];
  }
  function palette(ch, form) {
    const c = ch.colors, f = ch.forms[form] || ch.forms[0];
    const p = [];
    p[MAT.SKIN] = tri(c.skin); p[MAT.TOP] = tri(c.top); p[MAT.BOT] = tri(c.bottom);
    p[MAT.BELT] = tri(c.belt); p[MAT.BOOT] = tri(c.boots); p[MAT.HAIR] = tri(f.hair || c.hair);
    p[MAT.ACC] = tri(c.accent); p[MAT.UNDER] = tri(c.under || c.accent); p[MAT.SCARF] = tri(c.scarf || c.accent);
    p[MAT.PAD] = tri(c.pad || c.accent);
    p[MAT.METAL] = tri(f.blade || c.blade || '#c8d0dc');
    const g = hexRgb(f.glow || c.glow || '#ffffff'); p[MAT.GLOW] = [g, g, g];
    p[MAT.CAPE] = tri(f.cape || c.cape || c.top);
    p[MAT.WING] = tri(f.wing || c.wing || '#f0ece0'); p[MAT.WING2] = tri(f.wing2 || c.wing2 || '#3a3a44');
    p[MAT.GOLD] = tri(c.gold || '#e0b040');
    const e = hexRgb(f.eye || '#18121e'); p[MAT.EYE] = [e, e, e];
    p[MAT.WHITE] = [[255, 255, 255], [255, 255, 255], [255, 255, 255]];
    return p;
  }
  const OUTLINE = [22, 14, 28];

  function finalize(pal, ctx) {
    const img = ctx.createImageData(SW, SH), d = img.data;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const i = y * SW + x, m = M[i], o = i * 4;
      if (m) {
        let s = 1;
        if (!NOSHADE[m]) {
          const up = y > 0 ? M[i - SW] : 0, dn = y < SH - 1 ? M[i + SW] : 0;
          const rt = x < SW - 1 ? M[i + 1] : 0, lf = x > 0 ? M[i - 1] : 0;
          if (D[i]) s = 2;
          else if (up === 0 || rt === 0) s = 0;
          else if (dn === 0 || lf === 0) s = 2;
          else if (up !== m && up !== MAT.EYE) s = 2; // sombra logo abaixo de outra peça
        }
        const c = pal[m][s];
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      } else {
        const n = (x > 0 && M[i - 1]) || (x < SW - 1 && M[i + 1]) || (y > 0 && M[i - SW]) || (y < SH - 1 && M[i + SW]);
        if (n) { d[o] = OUTLINE[0]; d[o + 1] = OUTLINE[1]; d[o + 2] = OUTLINE[2]; d[o + 3] = 255; }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // ---------- esqueleto ----------
  const RAD = Math.PI / 180;
  const dv = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  const BASE = { t: 8, h: 0, a1: 55, e1: 150, a2: 25, e2: 135, l1: 22, k1: 4, l2: -18, k2: -8, rot: 0, air: 0, y: 0, x: 0, hw: 0, m: 0, eye: 0, palm: 0 };

  function joints(ch, form, p) {
    const s = ch.scale * (ch.forms[form] && ch.forms[form].grow || 1);
    const L = { thigh: 10 * s, shin: 11 * s, torso: 13 * s, upper: 7 * s, fore: 7.2 * s, head: 5.5 * s };
    const J = {};
    J.hip = [0, 0];
    const ta = 180 - p.t;
    J.sh = add(J.hip, mul(dv(ta), L.torso));
    const hu = dv(180 - (p.t + p.h));
    J.head = add(J.sh, mul(hu, 2.4 * s + L.head));
    J.u = hu; J.f = [-hu[1], hu[0]];
    J.tu = dv(ta); J.tp = [-J.tu[1], J.tu[0]];
    J.el1 = add(J.sh, mul(dv(p.a1), L.upper)); J.ha1 = add(J.el1, mul(dv(p.e1), L.fore));
    const sb = add(J.sh, [-1 * s, 0.5]);
    J.sb = sb;
    J.el2 = add(sb, mul(dv(p.a2), L.upper)); J.ha2 = add(J.el2, mul(dv(p.e2), L.fore));
    J.kn1 = add(J.hip, mul(dv(p.l1), L.thigh)); J.ft1 = add(J.kn1, mul(dv(p.k1), L.shin)); J.to1 = add(J.ft1, mul(dv(p.k1 + 90), 3.2 * s));
    const hb = [-1, 0];
    J.hb = hb;
    J.kn2 = add(hb, mul(dv(p.l2), L.thigh)); J.ft2 = add(J.kn2, mul(dv(p.k2), L.shin)); J.to2 = add(J.ft2, mul(dv(p.k2 + 90), 3.2 * s));
    // rotação global (queda, giro)
    if (p.rot) {
      const c = Math.cos(p.rot * RAD), sn = Math.sin(p.rot * RAD);
      const rp = (q) => [q[0] * c - q[1] * sn, q[0] * sn + q[1] * c];
      for (const k in J) J[k] = rp(J[k]);
    }
    // posicionamento
    let ox = OX + p.x, oy;
    if (p.air) oy = OY - 21 * s - p.y;
    else {
      let maxY = -1e9;
      const pts = [[J.ft1, 2], [J.ft2, 2], [J.to1, 1.5], [J.to2, 1.5], [J.kn1, 3], [J.kn2, 3], [J.head, L.head], [J.ha1, 2], [J.ha2, 2], [J.sh, 4], [J.hip, 4]];
      for (const [q, r] of pts) maxY = Math.max(maxY, q[1] + r);
      oy = OY - maxY;
    }
    for (const k of ['hip', 'sh', 'head', 'el1', 'ha1', 'el2', 'ha2', 'kn1', 'ft1', 'to1', 'kn2', 'ft2', 'to2', 'sb', 'hb']) {
      J[k] = [J[k][0] + ox, J[k][1] + oy];
    }
    J.s = s;
    return J;
  }

  // ---------- partes do corpo ----------
  function arm(ch, J, sh, el, ha, p, front) {
    const b = ch.build * J.s, sl = ch.sleeves;
    const upperMat = sl === 'none' ? MAT.SKIN : MAT.TOP;
    if (sl === 'short') { thick(sh, lerp(sh, el, 0.6), 2.5 * b, 2.3 * b, MAT.TOP); thick(lerp(sh, el, 0.6), el, 2.1 * b, 2 * b, MAT.SKIN); }
    else thick(sh, el, 2.4 * b, 2.1 * b, upperMat);
    thick(el, ha, 2.1 * b, 1.8 * b, sl === 'long' ? MAT.TOP : MAT.SKIN);
    thick(lerp(el, ha, 0.68), lerp(el, ha, 0.9), 2.1 * b, 2.1 * b, MAT.ACC);
    if (p.palm && front) {
      const dir = [ha[0] - el[0], ha[1] - el[1]], n = Math.hypot(dir[0], dir[1]) || 1;
      thick(ha, add(ha, mul([dir[0] / n, dir[1] / n], 2.2)), 2.4 * b, 1.6 * b, ch.gloves ? MAT.ACC : MAT.SKIN);
    } else disc(ha[0], ha[1], 2.35 * b, ch.gloves ? MAT.ACC : MAT.SKIN);
  }
  function leg(ch, J, hp, kn, ft, to) {
    const b = ch.build * J.s;
    const lw = ch.legW || 1;
    thick(hp, kn, 3.3 * b * lw, 3.1 * b * lw, MAT.BOT);
    thick(kn, ft, 3.0 * b * lw, 2.4 * b * (lw > 1 ? 1.25 : 1), MAT.BOT);
    if (ch.kneePad) disc(kn[0], kn[1], 2.4 * b, MAT.PAD);
    thick(lerp(kn, ft, 0.55), ft, 2.6 * b, 2.6 * b, MAT.BOOT);
    thick(ft, to, 2.2 * b, 1.7 * b, MAT.BOOT);
  }
  function torso(ch, J) {
    const s = J.s, b = ch.build;
    const hw = 4.2 * b * s, sw = 5.8 * b * s * (ch.chest || 1);
    const tp = J.tp;
    const h = J.hip, sh = J.sh;
    const chestF = add(lerp(h, sh, 0.62), mul(tp, sw + 0.6 * s));
    poly([add(h, mul(tp, hw)), chestF, add(sh, mul(tp, sw)), add(sh, mul(tp, -sw * 0.9)), add(h, mul(tp, -hw))], MAT.TOP);
    // gola / camiseta de baixo
    if (ch.under) poly([add(sh, mul(tp, sw * 0.7)), add(sh, mul(tp, -sw * 0.1)), add(lerp(sh, h, 0.38), mul(tp, sw * 0.45))], MAT.UNDER);
    // faixa
    thick(add(h, mul(tp, hw + 0.5)), add(h, mul(tp, -hw - 0.5)), 1.5 * s, 1.5 * s, MAT.BELT);
    if (ch.vest) poly([add(lerp(h, sh, 0.35), mul(tp, sw * 0.95)), add(sh, mul(tp, sw * 0.9)), add(sh, mul(tp, -sw * 0.6)), add(lerp(h, sh, 0.35), mul(tp, -hw))], MAT.UNDER);
    if (ch.core) { const c = add(lerp(h, sh, 0.72), mul(tp, sw * 0.55)); disc(c[0], c[1], 1.8 * s, MAT.GLOW); }
    if (ch.pads) {
      disc(sh[0], sh[1], 3.6 * s * b, MAT.PAD);
      if (ch.spikes) for (const a of [-50, -15, 20]) { const d = rotv(J.tu, a); poly([add(sh, mul(rotv(d, -70), 2.5 * s)), add(sh, mul(d, 8 * s)), add(sh, mul(rotv(d, 70), 2.5 * s))], MAT.PAD); }
    }
    if (ch.collar) thick(add(sh, mul(tp, -sw * 0.8)), add(sh, mul(tp, sw * 0.8)), 2.2 * s, 2.2 * s, MAT.ACC);
  }
  // casaco / saia de armadura sobre as coxas
  function coat(ch, J) {
    const s = J.s, len = ch.coat.len || 1, hw = 4.6 * ch.build * s;
    const tp = J.tp, h = J.hip, down = [-J.tu[0], -J.tu[1]];
    const kf = J.kn1, kb = J.kn2;
    const lowF = add(lerp(h, kf, len * 1.15), mul(tp, 2.5 * s)), lowB = add(lerp(J.hb, kb, len * 1.15), mul(tp, -3.5 * s));
    const mid = add(add(h, mul(down, 13 * s * len)), mul(tp, -1));
    poly([add(h, mul(tp, hw)), lowF, mid, lowB, add(h, mul(tp, -hw - 0.5))], ch.coat.mat === 'pad' ? MAT.PAD : ch.coat.mat === 'under' ? MAT.UNDER : MAT.TOP);
  }
  // capa esfarrapada atrás do corpo
  function cape(ch, J, p, fidx) {
    const s = J.s, back = [-J.tp[0], -J.tp[1]], down = [-J.tu[0], -J.tu[1]];
    const wind = Math.min(1, (p.hw || 0) / 45) * 0.8 + 0.18 + (fidx % 2) * 0.05;
    const d = [down[0] * (1 - wind) + back[0] * wind, down[1] * (1 - wind) + back[1] * wind];
    const n = Math.hypot(d[0], d[1]); d[0] /= n; d[1] /= n;
    const L = 34 * s * (ch.capeLen || 1);
    const A = add(J.sh, mul(back, 1.5 * s)), B = add(J.sh, mul(back, -1.5 * s));
    const C = add(add(A, mul(d, L)), mul(back, 9 * s)), D = add(B, mul(d, L * 0.8));
    const pts = [B, A, add(lerp(A, C, 0.5), mul(back, 3 * s)), C];
    for (let i = 1; i < 6; i++) { const q = lerp(C, D, i / 6); pts.push(add(q, mul(d, (i % 2 ? -5 : 1) * s))); }
    pts.push(D);
    poly(pts, MAT.CAPE);
  }
  // asas (a de trás escura, a da frente clara)
  function wings(ch, J, p, fidx) {
    const s = J.s, back = [-J.tp[0], -J.tp[1]], up = J.tu;
    const flap = [0, 12, 4, -10][fidx % 4] + (p.air ? 8 : 0);
    const base = add(lerp(J.sh, J.hip, 0.2), mul(back, 2 * s));
    for (const [mat, off, sz, rot0] of [[MAT.WING2, [2, -3], 1.0, 28], [MAT.WING, [-2, 0], 1.1, -6]]) {
      dark = mat === MAT.WING2 ? 1 : 0;
      const a = add(base, [off[0] * s, off[1] * s]);
      const arm = rotv(add(mul(up, 0.8), mul(back, 0.6)), -flap + rot0);
      const tip = add(a, mul(arm, 26 * s * sz));
      const pts = [a, tip];
      for (let i = 0; i <= 6; i++) {
        const q = lerp(tip, a, i / 6);
        const fl = (5 + (6 - i) * 3.4) * s * sz;
        const dir = rotv([-J.tu[0] * 0.8 + back[0] * 0.5, -J.tu[1] * 0.8 + back[1] * 0.5], -flap * 0.5);
        pts.push(add(q, mul(dir, fl * (i % 2 ? 0.8 : 1))));
      }
      poly(pts, mat);
    }
    dark = 0;
  }
  // armas na mão da frente
  function weapon(ch, J, p) {
    const W = ch.weapon, s = J.s, h = J.ha1;
    let dir = rotv(dv(p.w !== undefined ? p.w : p.e1 - 10), p.rot || 0);
    const perp = [-dir[1], dir[0]];
    const at = (k) => add(h, mul(dir, k * s));
    if (W === 'staff') {
      thick(at(-15), at(22), 1.1 * s, 1.1 * s, MAT.ACC);
      poly([add(at(22), mul(perp, 1.6 * s)), at(30), add(at(22), mul(perp, -1.6 * s))], MAT.METAL);
      disc(at(-15)[0], at(-15)[1], 1.6 * s, MAT.GLOW); disc(at(21)[0], at(21)[1], 1.5 * s, MAT.GLOW);
      return;
    }
    const spec = { greatsword: [36, 2.7, 1.9, 5, 6], katana: [25, 1.15, 0.9, 6, 2], sword: [24, 1.6, 1.1, 5, 4] }[W];
    const [len, w0, w1, hilt, guard] = spec;
    thick(at(-hilt), at(0), 1 * s, 1 * s, ch.weapon === 'sword' ? MAT.GOLD : MAT.ACC);
    if (W === 'katana') disc(at(1)[0], at(1)[1], 1.6 * s, MAT.GOLD);
    else thick(add(at(1), mul(perp, guard * s * 0.6)), add(at(1), mul(perp, -guard * s * 0.6)), 1.1 * s, 1.1 * s, ch.weapon === 'sword' ? MAT.GOLD : MAT.METAL);
    let tip = at(len);
    if (W === 'katana') { const mid = at(len * 0.55); tip = add(at(len), mul(perp, 1.6 * s)); thick(at(2), mid, w0 * s, w0 * s, MAT.METAL); thick(mid, tip, w0 * s, w1 * 0.6 * s, MAT.METAL); thick(at(3), tip, 0.4, 0.4, MAT.GLOW); }
    else { thick(at(2), tip, w0 * s, w1 * s, MAT.METAL); if (ch.bladeGlow) thick(at(4), at(len - 3), 0.6 * s, 0.4 * s, MAT.GLOW); }
  }
  function hpt(J, phi, r) { // ponto na cabeça em coordenadas polares locais (0 = cima, +90 = frente)
    const c = Math.cos(phi * RAD), s = Math.sin(phi * RAD);
    return [J.head[0] + (J.u[0] * c + J.f[0] * s) * r, J.head[1] + (J.u[1] * c + J.f[1] * s) * r];
  }
  function spikes(J, list, r, grow, pull) {
    for (const [phi0, len, w] of list) {
      const phi = phi0 * (1 - pull);
      poly([hpt(J, phi - w, r * 0.9), hpt(J, phi, r + len * grow), hpt(J, phi + w, r * 0.9)], MAT.HAIR);
    }
  }
  function cap(J, r, from, to) {
    const pts = [];
    for (let a = from; a <= to; a += 10) pts.push(hpt(J, a, r + 0.8));
    pts.push(hpt(J, 72, r * 0.55));
    pts.push([J.head[0] + J.u[0] * 0.15 * r + J.f[0] * 0.1 * r, J.head[1] + J.u[1] * 0.15 * r + J.f[1] * 0.1 * r]);
    pts.push(hpt(J, -150, r * 0.5));
    poly(pts, MAT.HAIR);
  }
  const STYLES = {
    spiky: [[-15, 8, 16], [15, 9, 14], [45, 7, 14], [-45, 8, 14], [-75, 7, 14], [-105, 6, 13], [72, 4, 13]],
    long: [[-5, 6, 16], [25, 5, 14], [-35, 8, 14], [-65, 11, 14], [-95, 13, 13], [-122, 12, 12], [62, 4, 13]],
    mohawk: [[0, 7, 11], [-28, 7, 11], [26, 5, 10], [-55, 6, 10], [50, 3, 9]],
    short: [[-10, 5, 15], [20, 5, 14], [-40, 5, 14], [-70, 5, 14], [-100, 4, 13], [58, 4, 13]],
    pony: [[60, 3, 14], [35, 2, 14]],
    mage: [[-5, 3, 18], [28, 3, 16], [55, 3, 12], [-40, 3, 16], [-75, 3, 16]]
  };
  function hairBack(ch, J, p, fidx, form) {
    const r = 5.5 * J.s, st = ch.hair;
    const sway = p.hw + (fidx % 2) * 5;
    if (st === 'pony') {
      const a = hpt(J, -70, r * 0.9);
      const back = [-J.f[0], -J.f[1]];
      const dir1 = rotv(back, -(50 - sway * 0.5)), dir2 = rotv(back, -(75 - sway));
      const m1 = add(a, mul(dir1, 6 * J.s)), e = add(m1, mul(dir2, 8 * J.s));
      thick(a, m1, 2.7 * J.s, 2.3 * J.s, MAT.HAIR);
      thick(m1, e, 2.3 * J.s, 1.2 * J.s, MAT.HAIR);
    }
    if (st === 'mage') { // cabelo longo caindo nas costas
      const back = [-J.f[0], -J.f[1]];
      for (const [ph, ln, k] of [[-60, 13, 0], [-95, 15, 6], [-130, 12, 12]]) {
        const a = hpt(J, ph, r * 0.9);
        const d = rotv(back, -(70 - sway * 0.6 + k));
        thick(a, add(a, mul(d, ln * J.s)), 2.6 * J.s, 1.2 * J.s, MAT.HAIR);
      }
    }
    if (ch.scarf) {
      const a = lerp(J.sh, J.head, 0.25);
      const back = [-J.f[0], -J.f[1]];
      const w = (fidx % 3) * 6;
      const d1 = rotv(back, -(30 - sway * 0.8 + w)), d2 = rotv(back, -(45 - sway + w * 1.5));
      const m1 = add(a, mul(d1, 8 * J.s)), e = add(m1, mul(d2, 9 * J.s));
      thick(a, m1, 1.8 * J.s, 1.6 * J.s, MAT.SCARF);
      thick(m1, e, 1.6 * J.s, 1.1 * J.s, MAT.SCARF);
    }
  }
  function rotv(v, deg) { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }

  function head(ch, J, p, fidx, form) {
    const s = J.s, r = 5.5 * s, f = ch.forms[form] || ch.forms[0];
    thick(J.sh, J.head, 2.1 * s, 2.1 * s, MAT.SKIN);
    disc(J.head[0], J.head[1], r, MAT.SKIN);
    if (ch.head && ch.head !== 'hair') { headgear(ch, J, p, fidx, form, r); return; }
    const grow = f.spike || 1, pull = f.pull || 0;
    const st = ch.hair;
    if (st !== 'mohawk') cap(J, r, -150, 60);
    else poly([hpt(J, -40, r + 0.6), hpt(J, 0, r + 1), hpt(J, 40, r + 0.6), hpt(J, 10, r * 0.4)], MAT.HAIR);
    spikes(J, STYLES[st] || STYLES.short, r, grow, pull);
    if (ch.band) { // faixa na testa com pontas
      thick(hpt(J, 62, r * 0.98), hpt(J, -115, r * 0.98), 1.1 * s, 1.1 * s, MAT.ACC);
      const a = hpt(J, -115, r), back = [-J.f[0], -J.f[1]];
      const sway = p.hw + (fidx % 2) * 8;
      thick(a, add(a, mul(rotv(back, -(35 - sway)), 6 * s)), 1.1 * s, 0.7 * s, MAT.ACC);
    }
    if (ch.mask) {
      poly([hpt(J, 92, r * 1.05), hpt(J, 150, r * 1.02), hpt(J, -160, r * 0.9), hpt(J, -110, r * 0.5)], MAT.SCARF);
    }
    // olho + sobrancelha
    const e = [J.head[0] + J.f[0] * 2.5 * s - J.u[0] * 0.3, J.head[1] + J.f[1] * 2.5 * s - J.u[1] * 0.3];
    const ex = Math.round(e[0]), ey = Math.round(e[1]);
    if (p.eye === 1) { set(ex, ey, MAT.EYE); set(ex - 1, ey, MAT.EYE); }       // fechado (dor)
    else { set(ex, ey, MAT.EYE); set(ex, ey - 1, MAT.WHITE); set(ex, ey + 1, MAT.EYE); if (s > 1.05) set(ex + 1, ey, MAT.EYE); }
    set(ex - 1, ey - 2, MAT.HAIR); set(ex, ey - 2, MAT.HAIR); set(ex + 1, ey - 1, MAT.HAIR);
    if (p.m && !ch.mask) {
      const mo = [J.head[0] + J.f[0] * 3.2 * s - J.u[0] * 2.4 * s, J.head[1] + J.f[1] * 3.2 * s - J.u[1] * 2.4 * s];
      set(Math.round(mo[0]), Math.round(mo[1]), MAT.EYE); set(Math.round(mo[0]), Math.round(mo[1]) + 1, MAT.EYE);
    }
  }

  function faceEye(J, s, p, glow) {
    const e = [J.head[0] + J.f[0] * 2.6 * s - J.u[0] * 0.3, J.head[1] + J.f[1] * 2.6 * s - J.u[1] * 0.3];
    const ex = Math.round(e[0]), ey = Math.round(e[1]);
    if (glow) { set(ex, ey, MAT.GLOW); set(ex + 1, ey, MAT.GLOW); set(ex - 2, ey, MAT.GLOW); return [ex, ey]; }
    if (p.eye === 1) { set(ex, ey, MAT.EYE); set(ex - 1, ey, MAT.EYE); }
    else { set(ex, ey, MAT.EYE); set(ex, ey - 1, MAT.WHITE); set(ex, ey + 1, MAT.EYE); }
    return [ex, ey];
  }
  function headgear(ch, J, p, fidx, form, r) {
    const s = J.s, H = J.head, u = J.u, f = J.f;
    const P = (a, k) => hpt(J, a, r * k);
    const off = (pt, ku, kf) => [pt[0] + u[0] * ku * r + f[0] * kf * r, pt[1] + u[1] * ku * r + f[1] * kf * r];
    switch (ch.head) {
      case 'helm': { // elmo fechado com coroa de espinhos, viseira luminosa e penacho
        const back = [-f[0], -f[1]], sway = p.hw + (fidx % 2) * 8;
        const a = P(-35, 1.05);
        const d1 = rotv(back, -(18 - sway * 0.6)), m1 = add(a, mul(d1, 9 * s)), d2 = rotv(back, -(30 - sway)), e = add(m1, mul(d2, 10 * s));
        thick(a, m1, 2.4 * s, 2 * s, MAT.SCARF); thick(m1, e, 2 * s, 0.8 * s, MAT.SCARF);
        disc(H[0], H[1], r * 1.05, MAT.PAD);
        poly([P(70, 1.1), P(120, 1.05), P(150, 0.7), off(H, -0.2, 0.3)], MAT.PAD);
        for (const [a2, l] of [[-10, 6], [20, 5], [-40, 6], [48, 3]]) poly([P(a2 - 12, 0.9), P(a2, 1 + l / 5.5), P(a2 + 12, 0.9)], MAT.PAD);
        thick(off(H, 0.05, 0.25), off(H, 0.05, 1.0), 0.6, 0.6, MAT.EYE);
        faceEye(J, s, p, true);
        break;
      }
      case 'kabuto': { // elmo de samurai com crista dourada e máscara
        disc(H[0], H[1], r, MAT.SKIN);
        poly([P(-150, 1.1), P(-100, 1.25), P(-40, 1.15), P(20, 1.12), P(75, 1.05), off(H, 0.05, 0.6), off(H, -0.3, -0.4), P(-170, 1.4)], MAT.PAD);
        poly([P(-120, 1.2), P(-160, 1.7), off(H, -1.2, -1.4), P(-100, 1.3)], MAT.PAD);
        const c0 = P(55, 1.05);
        thick(c0, add(c0, mul(rotv(u, 35), 9 * s)), 1 * s, 0.6 * s, MAT.GOLD);
        thick(c0, add(c0, mul(rotv(u, -15), 10 * s)), 1 * s, 0.6 * s, MAT.GOLD);
        poly([P(100, 1.05), P(160, 1.0), off(H, -0.6, -0.2), off(H, -0.15, 0.35)], MAT.SCARF);
        faceEye(J, s, p, true);
        break;
      }
      case 'hood': { // capuz com rosto em sombra
        disc(H[0] + u[0] * 0.15 * r, H[1] + u[1] * 0.15 * r, r * 1.3, MAT.CAPE);
        poly([P(-170, 1.3), P(-120, 1.5), off(H, -1.9, -1.3), off(H, -1.6, 0.2)], MAT.CAPE);
        poly([P(-5, 1.3), P(10, 1.75), P(35, 1.2)], MAT.CAPE);
        disc(H[0] + f[0] * 0.5 * r - u[0] * 0.1 * r, H[1] + f[1] * 0.5 * r - u[1] * 0.1 * r, r * 0.68, MAT.EYE);
        if (form > 0) faceEye(J, s, p, true);
        break;
      }
      case 'jingasa': // chapéu de ferro achatado
      case 'straw': { // chapéu de palha cônico
        disc(H[0], H[1], r, MAT.SKIN);
        cap(J, r, -150, 20);
        poly([P(-120, 1.0), P(-170, 1.5), off(H, -1.3, -0.6), P(-90, 1.0)], MAT.HAIR);
        faceEye(J, s, p, false);
        const eb = [J.head[0] + J.f[0] * 2.6 * s - J.u[0] * 2.2, J.head[1] + J.f[1] * 2.6 * s - J.u[1] * 2.2];
        set(Math.round(eb[0]) - 1, Math.round(eb[1]), MAT.HAIR); set(Math.round(eb[0]), Math.round(eb[1]), MAT.HAIR);
        if (ch.head === 'straw') poly([off(H, 0.2, 2.2), off(H, 0.2, -2.1), off(H, 1.75, -0.1)], MAT.GOLD);
        else poly([off(H, 0.35, 1.75), off(H, 0.35, -1.7), off(H, 0.95, -0.9), off(H, 1.2, 0.2), off(H, 0.95, 1.0)], MAT.ACC);
        if (p.m) { const mo = [H[0] + f[0] * 3.2 * s - u[0] * 2.4 * s, H[1] + f[1] * 3.2 * s - u[1] * 2.4 * s]; set(Math.round(mo[0]), Math.round(mo[1]), MAT.EYE); }
        break;
      }
    }
  }

  function drawPose(ch, form, p, fidx) {
    M.fill(0); D.fill(0); dark = 0;
    const J = joints(ch, form, p);
    if (ch.wings) wings(ch, J, p, fidx);
    if (ch.cape) cape(ch, J, p, fidx);
    hairBack(ch, J, p, fidx, form);
    dark = 1;
    arm(ch, J, J.sb, J.el2, J.ha2, p, false);
    leg(ch, J, J.hb, J.kn2, J.ft2, J.to2);
    dark = 0;
    torso(ch, J);
    leg(ch, J, J.hip, J.kn1, J.ft1, J.to1);
    if (ch.coat) coat(ch, J);
    head(ch, J, p, fidx, form);
    if (ch.weapon) weapon(ch, J, p);
    arm(ch, J, J.sh, J.el1, J.ha1, p, true);
    return J;
  }

  // ---------- animações (poses-chave, personagem virado para a direita) ----------
  const P = (o) => Object.assign({}, BASE, o);
  const F = (o, t) => ({ pose: P(o), t: t });
  const fly = { air: 1, t: 14, l1: 32, k1: -18, l2: 6, k2: -26 };
  const A = {
    idle: { loop: 1, f: [F({}, 9), F({ l1: 26, k1: -2, l2: -14, k2: -14, a1: 58, e1: 146 }, 9), F({ l1: 29, k1: -6, l2: -11, k2: -18, a1: 60, e1: 143, t: 10 }, 9), F({ l1: 26, k1: -2, l2: -14, k2: -14, a1: 58, e1: 146 }, 9)] },
    walk: { loop: 1, f: [F({ t: 12, l1: 30, k1: 8, l2: -24, k2: -12 }, 6), F({ t: 12, l1: 10, k1: -22, l2: -6, k2: -2 }, 6), F({ t: 12, l1: -18, k1: -24, l2: 24, k2: 10 }, 6), F({ t: 12, l1: -2, k1: -4, l2: 8, k2: -24 }, 6)] },
    back: { loop: 1, f: [F({ t: 0, l1: 18, k1: 0, l2: -22, k2: -14 }, 7), F({ t: 0, l1: 2, k1: -18, l2: -10, k2: -4 }, 7), F({ t: 0, l1: -14, k1: -18, l2: 16, k2: 6 }, 7), F({ t: 0, l1: 6, k1: -4, l2: 2, k2: -20 }, 7)] },
    fly: { loop: 1, f: [F(Object.assign({}, fly, { y: 0 }), 12), F(Object.assign({}, fly, { y: 1, k1: -22 }), 12)] },
    flyF: { loop: 1, f: [F({ air: 1, t: 48, a1: 72, e1: 125, a2: -20, e2: -30, l1: -18, k1: -42, l2: -34, k2: -55, hw: 30 }, 8), F({ air: 1, t: 50, a1: 74, e1: 122, a2: -24, e2: -34, l1: -22, k1: -46, l2: -36, k2: -58, hw: 40 }, 8)] },
    flyU: { loop: 1, f: [F({ air: 1, t: 2, h: -15, a1: 20, e1: 40, a2: 10, e2: 30, l1: 6, k1: -6, l2: -6, k2: -16, hw: 25 }, 8), F({ air: 1, t: 2, h: -15, a1: 22, e1: 44, a2: 12, e2: 34, l1: 8, k1: -10, l2: -8, k2: -18, hw: 35 }, 8)] },
    flyD: { loop: 1, f: [F({ air: 1, t: 22, h: 15, a1: 120, e1: 160, a2: 110, e2: 150, l1: 40, k1: 0, l2: 20, k2: -20 }, 8), F({ air: 1, t: 24, h: 15, a1: 124, e1: 164, a2: 112, e2: 152, l1: 42, k1: -4, l2: 22, k2: -22 }, 8)] },
    dash: { loop: 1, f: [F({ air: 1, t: 68, h: 10, a1: -40, e1: -58, a2: -52, e2: -70, l1: -48, k1: -62, l2: -60, k2: -74, hw: 55 }, 4), F({ air: 1, t: 70, h: 10, a1: -44, e1: -62, a2: -56, e2: -74, l1: -52, k1: -66, l2: -62, k2: -76, hw: 65 }, 4)] },
    jump: { f: [F({ air: 1, t: 10, a1: 70, e1: 160, a2: 40, e2: 150, l1: 50, k1: -30, l2: 20, k2: -50 }, 99)] },
    jab: { f: [F({ t: 12, a1: 70, e1: 115 }, 3), F({ t: 16, a1: 90, e1: 90, a2: 18, e2: 150, l1: 28 }, 6), F({ t: 12, a1: 72, e1: 125 }, 6)] },
    jab2: { f: [F({ t: 6, a2: -10, e2: 60, a1: 50, e1: 150 }, 3), F({ t: 20, a2: 92, e2: 92, a1: 30, e1: 150, l1: 30, k1: 6, l2: -26 }, 6), F({ t: 14, a2: 60, e2: 120 }, 6)] },
    kick: { f: [F({ t: 0, l1: 60, k1: 20, a1: 40, e1: 130, a2: -10, e2: 60 }, 4), F({ t: -12, l1: 96, k1: 96, l2: -6, k2: -4, a1: 30, e1: 110, a2: -25, e2: 30 }, 7), F({ t: 0, l1: 50, k1: 10, a1: 40, e1: 130 }, 7)] },
    spin: { f: [F({ t: 20, rot: 0, l1: 40, k1: -40, a1: -20, e1: 30, w: 200 }, 4), F({ t: -24, l1: 122, k1: 112, l2: -8, k2: -6, a1: 60, e1: 95, a2: 40, e2: 100, hw: 30, w: 92 }, 8), F({ t: -6, l1: 60, k1: 20, a1: 30, e1: 120 }, 9)] },
    heavy: { f: [F({ t: -12, a1: 150, e1: 175, a2: 50, e2: 140, l1: 18, k1: 0, l2: -24, k2: -14, w: 205 }, 7), F({ t: 36, a1: 96, e1: 96, a2: -30, e2: -10, l1: 46, k1: 10, l2: -44, k2: -22, m: 1, w: 115 }, 8), F({ t: 24, a1: 80, e1: 110, a2: 0, e2: 60, l1: 36, k1: 6, l2: -34, k2: -18 }, 10)] },
    launch: { f: [F({ t: 24, a1: 20, e1: 70, a2: 30, e2: 120, l1: 44, k1: -24, l2: -30, k2: -34, w: 40 }, 6), F({ t: -6, h: -12, a1: 172, e1: 176, a2: 10, e2: 60, l1: 12, k1: 2, l2: -12, k2: -18, m: 1 }, 8), F({ t: 0, a1: 140, e1: 160, l1: 16, k1: 0 }, 10)] },
    spike: { f: [F({ air: 1, t: 10, a1: 168, e1: 172, a2: 160, e2: 166, l1: 40, k1: -20, l2: 10, k2: -30, w: 190 }, 6), F({ air: 1, t: 44, a1: 70, e1: 50, a2: 60, e2: 40, l1: -10, k1: -30, l2: -20, k2: -40, m: 1, w: 55 }, 8), F({ air: 1, t: 30, a1: 60, e1: 80, a2: 50, e2: 70, l1: 20, k1: -20, l2: 0, k2: -30 }, 10)] },
    rush: { f: [F({ air: 1, t: 50, a1: -30, e1: 0, a2: 40, e2: 120, l1: -30, k1: -50, l2: -50, k2: -70, hw: 40 }, 5), F({ air: 1, t: 56, a1: 92, e1: 92, a2: -40, e2: -30, l1: -30, k1: -50, l2: -50, k2: -70, m: 1, hw: 50 }, 9), F({ air: 1, t: 30, a1: 80, e1: 120, l1: 0, k1: -30, l2: -20, k2: -40 }, 10)] },
    guard: { loop: 1, f: [F({ t: 4, h: 6, a1: 78, e1: 168, a2: 66, e2: 160, l1: 30, k1: -8, l2: -22, k2: -18 }, 30)] },
    guardA: { loop: 1, f: [F({ air: 1, t: 4, h: 6, a1: 78, e1: 168, a2: 66, e2: 160, l1: 34, k1: -20, l2: 4, k2: -30 }, 30)] },
    hurt: { f: [F({ t: -22, h: -16, a1: 20, e1: -12, a2: -36, e2: -44, l1: 26, k1: 6, l2: -20, k2: -12, m: 1, eye: 1 }, 6), F({ t: -14, h: -8, a1: 30, e1: 10, a2: -20, e2: -30, eye: 1 }, 30)] },
    hurt2: { f: [F({ t: 30, h: 18, a1: 120, e1: 150, a2: 100, e2: 130, l1: 10, k1: -10, l2: -20, k2: -20, m: 1, eye: 1 }, 6), F({ t: 24, h: 10, a1: 100, e1: 130, a2: 90, e2: 120, eye: 1 }, 30)] },
    tumble: { loop: 1, f: [F({ air: 1, rot: 0, t: -30, h: -20, a1: 150, e1: 170, a2: -60, e2: -80, l1: 40, k1: 0, l2: 10, k2: -20, m: 1, eye: 1, hw: 30 }, 4), F({ air: 1, rot: -70, t: -30, h: -20, a1: 150, e1: 170, a2: -60, e2: -80, l1: 40, k1: 0, l2: 10, k2: -20, m: 1, eye: 1 }, 4), F({ air: 1, rot: -140, t: -30, h: -20, a1: 150, e1: 170, a2: -60, e2: -80, l1: 40, k1: 0, l2: 10, k2: -20, eye: 1 }, 4), F({ air: 1, rot: -210, t: -30, h: -20, a1: 150, e1: 170, a2: -60, e2: -80, l1: 40, k1: 0, l2: 10, k2: -20, eye: 1 }, 4), F({ air: 1, rot: -280, t: -30, h: -20, a1: 150, e1: 170, a2: -60, e2: -80, l1: 40, k1: 0, l2: 10, k2: -20, eye: 1 }, 4)] },
    launched: { loop: 1, f: [F({ air: 1, rot: -50, t: -20, h: -30, a1: 160, e1: 175, a2: 140, e2: 160, l1: 20, k1: 0, l2: -10, k2: -10, m: 1, eye: 1, hw: 40 }, 8), F({ air: 1, rot: -56, t: -20, h: -30, a1: 166, e1: 178, a2: 146, e2: 164, l1: 24, k1: 4, l2: -14, k2: -14, m: 1, eye: 1, hw: 50 }, 8)] },
    down: { loop: 1, f: [F({ rot: -90, t: -5, h: -10, a1: 150, e1: 160, a2: 120, e2: 150, l1: 10, k1: 0, l2: -6, k2: -2, eye: 1 }, 60)] },
    getup: { f: [F({ t: 40, h: 10, a1: 110, e1: 100, a2: 120, e2: 110, l1: 90, k1: -10, l2: -60, k2: -90 }, 8), F({ t: 20, a1: 60, e1: 130, l1: 50, k1: -20, l2: -30, k2: -40 }, 8)] },
    charge: { loop: 1, f: [F({ t: -2, h: -10, a1: -18, e1: 0, a2: 22, e2: 6, l1: 36, k1: 2, l2: -34, k2: -2, m: 1, hw: 20 }, 4), F({ t: -4, h: -12, a1: -22, e1: -4, a2: 26, e2: 10, l1: 37, k1: 2, l2: -35, k2: -2, m: 1, hw: 30 }, 4)] },
    chargeA: { loop: 1, f: [F({ air: 1, t: -2, h: -10, a1: -18, e1: 0, a2: 22, e2: 6, l1: 20, k1: -10, l2: -14, k2: -20, m: 1, hw: 20 }, 4), F({ air: 1, t: -4, h: -12, a1: -22, e1: -4, a2: 26, e2: 10, l1: 22, k1: -12, l2: -16, k2: -22, m: 1, hw: 30 }, 4)] },
    blast: { f: [F({ t: 10, a1: 60, e1: 80, a2: 20, e2: 130, palm: 1 }, 3), F({ t: 14, a1: 92, e1: 92, a2: 10, e2: 120, palm: 1, l1: 30 }, 6), F({ t: 10, a1: 75, e1: 110 }, 5)] },
    blastA: { f: [F(Object.assign({}, fly, { a1: 60, e1: 80, palm: 1 }), 3), F(Object.assign({}, fly, { t: 18, a1: 92, e1: 92, a2: 10, e2: 120, palm: 1 }), 6), F(Object.assign({}, fly, { a1: 75, e1: 110 }), 5)] },
    beamC: { loop: 1, f: [F({ t: -10, h: 4, a1: -62, e1: -24, a2: -58, e2: -20, l1: 40, k1: 6, l2: -40, k2: -10, palm: 1, m: 1 }, 5), F({ t: -12, h: 4, a1: -64, e1: -26, a2: -60, e2: -22, l1: 41, k1: 6, l2: -41, k2: -10, palm: 1, m: 1 }, 5)] },
    beamF: { loop: 1, f: [F({ t: 18, a1: 93, e1: 91, a2: 88, e2: 87, l1: 46, k1: 16, l2: -42, k2: -22, palm: 1, m: 1, hw: 25 }, 4), F({ t: 19, a1: 94, e1: 92, a2: 89, e2: 88, l1: 47, k1: 16, l2: -43, k2: -22, palm: 1, m: 1, hw: 32 }, 4)] },
    beamCA: { loop: 1, f: [F({ air: 1, t: -10, h: 4, a1: -62, e1: -24, a2: -58, e2: -20, l1: 30, k1: -10, l2: -20, k2: -30, palm: 1, m: 1 }, 5), F({ air: 1, t: -12, h: 4, a1: -64, e1: -26, a2: -60, e2: -22, l1: 31, k1: -11, l2: -21, k2: -31, palm: 1, m: 1 }, 5)] },
    beamFA: { loop: 1, f: [F({ air: 1, t: 18, a1: 93, e1: 91, a2: 88, e2: 87, l1: 10, k1: -20, l2: -20, k2: -40, palm: 1, m: 1, hw: 25 }, 4), F({ air: 1, t: 19, a1: 94, e1: 92, a2: 89, e2: 88, l1: 11, k1: -21, l2: -21, k2: -41, palm: 1, m: 1, hw: 32 }, 4)] },
    raise: { loop: 1, f: [F({ air: 1, t: -6, h: -14, a1: 172, e1: 176, w: 178, a2: 165, e2: 172, l1: 20, k1: -10, l2: -12, k2: -22, palm: 1, m: 1, hw: 20 }, 6), F({ air: 1, t: -7, h: -15, a1: 174, e1: 178, w: 180, a2: 167, e2: 174, l1: 21, k1: -11, l2: -13, k2: -23, palm: 1, m: 1, hw: 28 }, 6)] },
    throw: { f: [F({ air: 1, t: 36, h: 10, a1: 110, e1: 110, a2: 100, e2: 100, l1: 30, k1: -10, l2: -30, k2: -50, palm: 1, m: 1 }, 30)] },
    power: { loop: 1, f: [F({ t: -6, h: -24, a1: 40, e1: -40, a2: -30, e2: 40, l1: 34, k1: 0, l2: -34, k2: 0, m: 1, hw: 30 }, 3), F({ t: -8, h: -26, a1: 44, e1: -44, a2: -34, e2: 44, l1: 35, k1: 0, l2: -35, k2: 0, m: 1, hw: 40 }, 3)] },
    win: { f: [F({ t: 0, h: -6, a1: 168, e1: 176, w: 180, a2: 20, e2: 60, l1: 14, k1: 0, l2: -12, k2: -4, m: 1 }, 12), F({ t: 0, h: -8, a1: 170, e1: 178, w: 182, a2: 22, e2: 62, l1: 14, k1: 0, l2: -12, k2: -4 }, 999)] },
    intro: { f: [F({ t: 2, h: 4, a1: 40, e1: 150, a2: 35, e2: 145, l1: 12, k1: 0, l2: -12, k2: 0 }, 999)] },
    vanish: { f: [F({ air: 1, t: 30, a1: 60, e1: 100, a2: 20, e2: 60, l1: 20, k1: -30, l2: -20, k2: -40 }, 99)] }
  };
  // tempos acumulados
  for (const k in A) { let tot = 0; for (const fr of A[k].f) { fr.start = tot; tot += fr.t; } A[k].total = tot; }

  function frameAt(name, tick) {
    const a = A[name]; if (!a) return 0;
    let t = tick;
    if (a.loop) t = tick % a.total; else if (t >= a.total) return a.f.length - 1;
    for (let i = a.f.length - 1; i >= 0; i--) if (t >= a.f[i].start) return i;
    return 0;
  }

  // ---------- cache ----------
  const cache = new Map();
  function makeCanvas(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function get(ch, form, name, idx, flash) {
    const key = ch.id + '|' + form + '|' + name + '|' + idx + (flash ? '|' + flash : '');
    let c = cache.get(key);
    if (c) return c;
    if (flash) {
      const base = get(ch, form, name, idx);
      c = makeCanvas(SW, SH);
      const x = c.getContext('2d');
      x.drawImage(base, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = flash; x.fillRect(0, 0, SW, SH);
    } else {
      const a = A[name] || A.idle;
      const fr = a.f[Math.min(idx, a.f.length - 1)];
      c = makeCanvas(SW, SH);
      drawPose(ch, form, fr.pose, idx);
      finalize(palette(ch, form), c.getContext('2d'));
    }
    cache.set(key, c);
    return c;
  }
  // retrato: rosto ampliado a partir do quadro "intro"
  const pcache = new Map();
  function portrait(ch, form) {
    const key = ch.id + '|' + form;
    if (pcache.has(key)) return pcache.get(key);
    const p = P({ t: 2, h: 0, a1: 40, e1: 150, a2: 35, e2: 145, l1: 12, k1: 0, l2: -12, k2: 0 });
    M.fill(0); D.fill(0);
    const J = drawPose(ch, form, p, 0);
    const full = makeCanvas(SW, SH); finalize(palette(ch, form), full.getContext('2d'));
    const c = makeCanvas(28, 28), x = c.getContext('2d');
    x.drawImage(full, Math.round(J.head[0] - 14), Math.round(J.head[1] - 15), 28, 28, 0, 0, 28, 28);
    pcache.set(key, c);
    return c;
  }
  function prewarm(ch, form) {
    for (const k in A) for (let i = 0; i < A[k].f.length; i++) get(ch, form, k, i);
  }

  KA.Sprites = { SW, SH, OX, OY, anims: A, frameAt, get, portrait, prewarm, cacheSize: () => cache.size };
})();
