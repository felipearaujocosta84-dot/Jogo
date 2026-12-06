/* STREET CHAMPIONS — conjuntos de movimentos por personagem.
   1) SC.MOVE_CATEGORIES: as 10 categorias (combate, socos, chutes, ataques aéreos, defesa, esquivas, especiais,
      projéteis, impactos, finalizações) e quais animações (def.anims) pertencem a cada uma.
   2) SC.MOVEFX: efeitos desenhados da folha de movimentos (tools/moves_config.json → effects.png) por personagem,
      organizados pelas mesmas categorias, e o momento do golpe em que cada um aparece.
   3) SC.MoveFX: sincroniza esses efeitos com os golpes (quadro ativo do golpe, acerto, especiais, finalização).
   4) Vagas de quadros: cada animação tem uma quantidade ideal de quadros (preparo / impacto / retorno, ciclo de
      andar etc.). O que falta vira uma vaga com nome fixo "<animação>@<n>" (ex.: HK@0, HK@1, HK@2). Basta cadastrar
      quadros com esses nomes em tools/sprites_config.json e rodar tools/build_sprites.py: o Rig passa a usá-los
      sozinho, sem mexer no código. SC.MoveFX.report() lista o que existe e o que falta por personagem. */
'use strict';
(function (SC) {
  const CATS = SC.MOVE_CATEGORIES = [
    { id: 'combate', name: 'Combate (postura, andar, correr, pular)', anims: ['idle', 'walk', 'run', 'crouch', 'jump', 'intro', 'victory', 'defeat'] },
    { id: 'socos', name: 'Socos', anims: ['LP', 'HP', 'cLP', 'cHP', 'grab'] },
    { id: 'chutes', name: 'Chutes', anims: ['LK', 'HK', 'cLK', 'cHK'] },
    { id: 'aereos', name: 'Ataques aéreos', anims: ['jLP', 'jHP', 'jLK', 'jHK'] },
    { id: 'defesa', name: 'Defesa', anims: ['block', 'blockstun'] },
    { id: 'esquivas', name: 'Esquivas', anims: ['dodge', 'backdash'] },
    { id: 'especiais', name: 'Especiais', anims: ['sp_neutral', 'sp_forward', 'sp_down'] },
    { id: 'projeteis', name: 'Projéteis', anims: [] },
    { id: 'impactos', name: 'Impactos (levar golpe, cair, levantar)', anims: ['hit', 'airHit', 'knockdown', 'getup'] },
    { id: 'finalizacoes', name: 'Finalizações', anims: [] },
  ];
  // quadros desenhados ideais por animação (para uma animação completa, sem interpolar poses)
  const IDEAL = {
    idle: 4, walk: 6, run: 6, crouch: 1, jump: 3, intro: 2, victory: 2, defeat: 1,
    LP: 3, HP: 3, cLP: 3, cHP: 3, grab: 2, LK: 3, HK: 3, cLK: 3, cHK: 3, jLP: 2, jHP: 2, jLK: 2, jHK: 2,
    block: 1, blockstun: 1, dodge: 2, backdash: 2, sp_neutral: 3, sp_forward: 3, sp_down: 3,
    hit: 2, airHit: 2, knockdown: 1, getup: 3,
  };

  /* Efeitos por personagem. Chaves = nomes no atlas effects.png (gerados de tools/moves_config.json).
     swing: rastro no quadro ativo dos golpes fortes | impact: no ponto do acerto | ground: no chão quando o rival
     é derrubado/lançado | cast: ao iniciar especial | proj: visual do projétil | muzzle: na saída do projétil |
     dash: imagem residual nas investidas | finisher: [aura do vencedor, golpe final] */
  const FX = SC.MOVEFX = {
    kairo: { swing: 'shadowSlash', impact: 'shadowRing', ground: 'shadowDebris', cast: 'shadowClone', proj: 'shadowCrescent', dash: 'shadowClone',
      finisher: ['shadowVortex', 'shadowBurst'] },
    nayara: { swing: 'iceCrescent', impact: 'snowflake', ground: 'iceSpikes', cast: 'iceCrystals', muzzle: 'iceComet', finisher: ['iceBlock', 'iceDragon'] },
    ragnar: { swing: 'fireArc2', swingUp: 'fireArc', impact: 'fireBlast', ground: 'fireWall', cast: 'fireWall', finisher: ['fireWall', 'fireEruption'] },
    vex: { swing: 'boltSwirl', impact: 'boltRing', ground: 'boltBurst', cast: 'boltRing', dash: 'boltRush', dashScale: 0.32, finisher: ['boltBurst', 'boltRush'] },
    akuma: { swing: 'steelSlash', swingHeavy: 'jadeCrescent', impact: 'jadeSpike', ground: 'jadeSpike', cast: 'jadeStream', muzzle: 'jadeWave',
      finisher: ['jadeStream', 'jadeDragon'] },
    golem: { impact: 'magmaRock', ground: 'magmaBurst', cast: 'rockPillar', stomp: 'rockSpikes', finisher: ['magmaPile', 'rockField'] },
  };

  const has = (f, n) => n && f.rig && f.rig.data.effects && f.rig.data.effects[n];
  const spawn = (m, f, n, x, y, o) => { if (has(f, n)) SC.Combat.spriteFx(m, f, n, x, y, o); };

  const MF = SC.MoveFX = {
    set(f) { return FX[f.def.id] || {}; },

    // chamado a cada quadro da luta: efeitos presos ao tempo do golpe
    update(m) {
      for (const f of m.fighters) {
        const mv = f.move, t = f.stateTime, S = MF.set(f);
        if (!mv) continue;
        if (f.state === 'attack' && t === mv.startup && !mv.grab) {
          // golpes fortes: rastro de energia no quadro ativo, na ponta do golpe
          const name = mv.heavy ? (S.swingHeavy || S.swing) : null;
          if (name) {
            const tp = f.rig.tip(f.x, f.y, f.facing, f.pose);
            const up = mv.name === 'cHP' || mv.name === 'jHK';
            spawn(m, f, up && S.swingUp ? S.swingUp : name, tp[0] - f.facing * 20, tp[1], { life: 14, scale: 0.42, flip: f.facing, vx: f.facing * 1.5 });
          }
        }
        if (f.state === 'special') {
          if (t === 1 && S.cast) {
            const ground = ['fireWall', 'iceCrystals', 'rockPillar'].includes(S.cast);
            spawn(m, f, S.cast, f.x - f.facing * 10, ground ? f.y + 6 : f.y - f.H * 0.5,
              { life: mv.startup + 14, scale: ground ? 0.42 : 0.5, anchor: ground ? 'bottom' : 'center', flip: f.facing });
          }
          if (t === mv.startup) {
            if (mv.type === 'projectile' && S.muzzle) {
              spawn(m, f, S.muzzle, f.x + f.facing * 110, f.y - f.H * (mv.proj ? mv.proj.y : 0.6), { life: 16, scale: 0.5, flip: f.facing, vx: f.facing * 4 });
            }
            if (mv.type === 'rising' && (S.swingUp || S.swing)) spawn(m, f, S.swingUp || S.swing, f.x + f.facing * 40, f.y - f.H * 0.6, { life: 18, scale: 0.55, follow: f, dx: 40 });
          }
          if (mv.type === 'dash' && S.dash && t >= mv.startup && t < mv.startup + mv.active && (t - mv.startup) % 6 === 0) {
            spawn(m, f, S.dash, f.x - f.facing * 60, f.y + 4, { life: 12, scale: S.dashScale || 0.5, anchor: 'bottom', flip: f.facing });
          }
          if (mv.type === 'stomp' && S.stomp && f.state === 'special' && f.grounded && t > mv.startup + 2 && !f._stompFx) {
            f._stompFx = true;
            for (const dx of [-150, 150]) spawn(m, f, S.stomp, f.x + dx, SC.GROUND + 6, { life: 34, anchor: 'bottom', scale: 0.5, flip: Math.sign(dx) });
          }
        } else f._stompFx = false;
      }
    },

    // chamado em cada acerto (Combat.applyHit)
    onHit(att, vic, mv, m, px, py, launched, ko) {
      const S = MF.set(att);
      if ((mv.heavy || mv.special || ko) && S.impact) {
        spawn(m, att, S.impact, px, py, { life: mv.special || ko ? 22 : 16, scale: mv.special || ko ? 0.55 : 0.4, flip: att.facing });
      }
      if ((launched || mv.knockdown) && S.ground && (mv.special || mv.heavy || ko)) {
        spawn(m, att, S.ground, vic.x, SC.GROUND + 6, { life: 28, anchor: 'bottom', scale: 0.45, flip: att.facing });
      }
    },

    // projéteis desenhados: personagem sem sprite de projétil próprio usa o da folha de movimentos
    projSprite(f) { const S = MF.set(f); return has(f, S.proj) ? S.proj : null; },

    // finalização: aura do vencedor no início e o efeito final quando o golpe decisivo acontece
    finisher(t, w, l, m) {
      const S = MF.set(w); if (!S.finisher) return;
      if (t === 20) spawn(m, w, S.finisher[0], w.x, SC.GROUND + 6, { life: 70, anchor: 'bottom', scale: 0.55, flip: w.facing });
      if (t === 95) {
        spawn(m, w, S.finisher[1] || S.finisher[0], l.x, SC.GROUND + 6, { life: 80, anchor: 'bottom', scale: 0.7, flip: w.facing });
        m.fx.addShake(10);
      }
    },

    // ---------- vagas de quadros e relatório ----------
    slotsFor(def, anim) {
      const a = def.anims && def.anims[anim];
      const drawn = a ? [...new Set(a.f)].length : 0, need = IDEAL[anim] || 1;
      const out = [];
      for (let i = drawn; i < need; i++) out.push(anim + '@' + i);
      return { drawn, need, missing: out };
    },
    report(id) {
      const def = SC.fighterById(id), S = FX[id] || {}, eff = (SC.SPRITES[id] && SC.SPRITES[id].effects) || {};
      return CATS.map((c) => {
        const anims = c.anims.map((n) => Object.assign({ anim: n, frames: def.anims && def.anims[n] ? def.anims[n].f : [] }, MF.slotsFor(def, n)));
        const fx = Object.keys(eff).filter((n) => eff[n].c === c.id);
        return { id: c.id, name: c.name, anims, effects: fx, used: Object.values(S).flat().filter((n) => fx.includes(n)) };
      });
    },
  };

  // Rig: quadros "<animação>@<n>" cadastrados no atlas substituem a lista daquela animação (vaga preenchida)
  SC.applyFrameSlots = (def) => {
    const fr = (SC.SPRITES[def.id] || {}).frames || {}, groups = {};
    for (const k of Object.keys(fr)) { const mm = /^(\w+)@(\d+)$/.exec(k); if (mm) (groups[mm[1]] = groups[mm[1]] || [])[+mm[2]] = k; }
    for (const [anim, list] of Object.entries(groups)) {
      // "<anim>@<n>" ocupa a posição n da animação; as demais posições continuam com os quadros que já existiam
      const old = (def.anims && def.anims[anim]) || { f: [] };   // animação nova: só os quadros cadastrados
      const f = old.f.slice();
      list.forEach((k, i) => { if (k) f[i] = k; });
      const fill = f.filter(Boolean);
      def.anims[anim] = Object.assign({}, old, { f: fill, hit: old.hit != null ? Math.min(old.hit, fill.length - 1) : (fill.length >= 3 ? 1 : undefined) });
    }
  };
})(window.SC = window.SC || {});
