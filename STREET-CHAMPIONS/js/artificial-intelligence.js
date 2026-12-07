/* STREET CHAMPIONS — inteligência artificial do adversário.
   A IA "aperta botões" como um jogador: gera entradas (held/pressed) para o lutador controlado.
   Avalia distância, estado do rival, projéteis, vida e energia; aproxima-se, ataca, defende, pula,
   faz combos, usa especiais, recua, pune erros e adapta-se ao estilo e ao desempenho do jogador. */
'use strict';
(function (SC) {
  const LEVELS = {
    easy:   { react: 22, block: 0.22, combo: 0.28, special: 0.12, antiAir: 0.12, aggro: 0.45, punish: 0.1, throw: 0.06, jump: 0.06, mistake: 0.3 },
    normal: { react: 14, block: 0.5,  combo: 0.45, special: 0.3,  antiAir: 0.4,  aggro: 0.6,  punish: 0.4, throw: 0.12, jump: 0.08, mistake: 0.1 },
    hard:   { react: 7,  block: 0.78, combo: 0.8,  special: 0.45, antiAir: 0.72, aggro: 0.72, punish: 0.8, throw: 0.2,  jump: 0.08, mistake: 0.02 },
    boss:   { react: 5,  block: 0.85, combo: 0.9,  special: 0.6,  antiAir: 0.85, aggro: 0.8,  punish: 0.9, throw: 0.22, jump: 0.07, mistake: 0 },
  };
  const COMBOS = [
    ['LP', 'LP', 'HP'], ['LP', 'LK', 'HK'], ['LK', 'HP'], ['cLK', 'cHP'], ['cLP', 'cLK', 'cHK'],
    ['LP', 'HP', 'SP_F'], ['LK', 'HK'], ['LP', 'LP', 'SP_N'], ['cLP', 'cHP'], ['HP', 'HK'],
  ];
  // combos longos (estilo anime): lançador + super pulo (o combo aéreo é feito por reação), passo instantâneo
  const COMBOS_LONG = [
    ['LP', 'LK', 'HP', 'cHP', 'UP'], ['cLP', 'cLK', 'cHP', 'UP'], ['LP', 'LK', 'HP', 'HK'],
    ['LP', 'LK', 'HP', 'VANISH', 'LP', 'LK', 'HP', 'cHP', 'UP'], ['LK', 'HP', 'VANISH', 'HP', 'HK'], ['LP', 'HP', 'cHP', 'UP'],
  ];

  class AI {
    constructor(fighter, level) {
      this.f = fighter; this.level = level;
      this.p = Object.assign({}, LEVELS[level] || LEVELS.normal);
      this.queue = []; this.want = {}; this.wait = 0; this.idle = 0; this.cool = 0;
      this.skill = 0;                         // ajuste dinâmico de dificuldade (-0.25 .. +0.25)
      this.habits = { jumps: 0, blocks: 0, projectiles: 0, samples: 1 };
    }
    get P() { // parâmetros efetivos com a adaptação aplicada
      const s = this.skill, p = this.p;
      return {
        react: Math.max(4, Math.round(p.react * (1 - s))), block: SC.clamp(p.block + s * 0.5, 0.05, 0.95),
        combo: SC.clamp(p.combo + s * 0.5, 0.05, 0.95), special: p.special, aggro: p.aggro,
        antiAir: SC.clamp(p.antiAir + s * 0.4 + this.habits.jumps / this.habits.samples * 0.6, 0, 0.95),
        punish: SC.clamp(p.punish + s * 0.5, 0, 0.95),
        throw: SC.clamp(p.throw + this.habits.blocks / this.habits.samples * 0.5, 0, 0.6),
        jump: SC.clamp(p.jump + this.habits.projectiles / this.habits.samples * 0.8, 0, 0.5),
        mistake: Math.max(0, p.mistake - s * 0.3),
      };
    }
    onRoundEnd(aiWon) {
      // se a IA está massacrando o jogador, alivia; se está perdendo, aperta (apenas em Fácil/Normal)
      if (this.level === 'hard' || this.level === 'boss') return;
      this.skill = SC.clamp(this.skill + (aiWon ? -0.1 : 0.08), -0.25, 0.25);
    }

    press(btns, hold = 2, after = 0) { this.queue.push({ btns, hold, after }); }
    move(dir, frames) { this.queue.push({ btns: { [dir]: true }, hold: frames, after: 0 }); }
    pressMove(name, extra = {}) {
      const f = this.f, fwd = f.facing > 0 ? 'right' : 'left';
      const map = { LP: 'lp', LK: 'lk', HP: 'hp', HK: 'hk' };
      if (name === 'UP') { this.press(Object.assign({ up: true }, extra), 10, 0); return; }
      if (name === 'SUPER') { this.press(Object.assign({ super: true }, extra), 2, 0); return; }
      if (name === 'VANISH') { this.press(Object.assign({ block: true, [fwd]: true }, extra), 3, 0); return; }
      if (name.startsWith('SP_')) {
        const k = name[3];
        const b = { special: true }; if (k === 'F') b[fwd] = true; if (k === 'D') b.down = true;
        this.press(Object.assign(b, extra), 2, 0);
        return;
      }
      const crouch = name[0] === 'c';
      const btn = map[crouch ? name.slice(1) : name];
      if (crouch) this.press(Object.assign({ down: true }, extra), 2, 0);
      this.press(Object.assign({ [btn]: true }, crouch ? { down: true } : {}, extra), 2, 0);
    }
    combo(list) {
      const mv = this.f.moves;
      list.forEach((n, i) => {
        this.pressMove(n);
        const m = mv[n] || mv['sp_neutral'];
        if (i < list.length - 1) this.queue.push({ btns: n[0] === 'c' ? { down: true } : {}, hold: Math.max(3, (m.startup || 5) + (m.active || 3) - 1), after: 0 });
      });
    }

    update(m) {
      const f = this.f, o = m.other(f), I = f.input;
      const want = {};
      // observa hábitos do jogador
      if (m.frame % 30 === 0) {
        this.habits.samples++;
        if (o.state === 'jump') this.habits.jumps++;
        if (o.state === 'block' || o.state === 'crouchBlock') this.habits.blocks++;
        if (o.state === 'special' && o.move && o.move.type === 'projectile') this.habits.projectiles++;
        if (this.habits.samples > 40) { for (const k in this.habits) this.habits[k] *= 0.5; }
      }
      if (m.phase === 'finish' && m.finishWinner === f) {
        if (++this.wait > 50) want.special = (m.frame % 6) < 3;
        return this.apply(want);
      }
      if (m.phase !== 'fight') return this.apply(want);

      if (this.queue.length) {
        const q = this.queue[0];
        if (q.hold > 0) { Object.assign(want, q.btns); q.hold--; }
        else this.queue.shift();
        return this.apply(want);
      }
      const free = ['idle', 'walk', 'run', 'crouch', 'block', 'crouchBlock', 'land'].includes(f.state);
      // combo aéreo depois do super pulo: soco, chute, soco forte e a voadora que crava o rival no chão
      if (f.superJ && (f.state === 'jump' || (f.state === 'attack' && f.move && f.move.air))) {
        const near = Math.abs(o.y - f.y) < 140 && Math.abs(o.x - f.x) < 190 && o.state === 'airHit';
        const canNext = f.state === 'jump' ? near && f.airT > 3 : f.moveHit && f.move !== this.airLast;
        if (canNext && Math.random() < 0.85) {
          const seq = ['lp', 'lk', 'hp', 'hk'], i = this.airIdx = ((this.airIdx || 0) % 4);
          want[seq[i]] = true; this.airIdx = i + 1; this.airLast = f.move;
        }
        return this.apply(want);
      }
      if (!f.superJ) { this.airIdx = 0; this.airLast = null; }
      if (this.wait > 0) { this.wait--; Object.assign(want, this.hold || {}); return this.apply(want); }
      if (!free && f.state !== 'jump') return this.apply(want);

      const P = this.P;
      const dx = Math.abs(o.x - f.x);
      const dist = dx - (o.bw + f.bw) * 0.5;               // espaço livre entre os corpos
      const fwd = f.facing > 0 ? 'right' : 'left', back = f.facing > 0 ? 'left' : 'right';
      const oAtk = (o.state === 'attack' || o.state === 'special') && o.move;
      const oThreat = oAtk && o.stateTime < (o.move.startup + o.move.active + 2);
      const oRecover = oAtk && o.stateTime >= o.move.startup + o.move.active;
      const proj = m.projectiles.find((p) => p.owner === o && Math.sign(f.x - p.x) === Math.sign(p.vx) && Math.abs(f.x - p.x) < 380);
      const r = Math.random();
      const reach = (n) => { const mv = f.moves[n]; return mv && mv.tipX != null ? mv.tipX + (mv.lunge || 0) * 0.7 + 18 - o.bw * 0.5 : 90; };
      const inRange = (n) => dx < reach(n) + o.bw * 0.5 - 4 + 0;
      const wallBehind = f.facing > 0 ? f.x < m.bounds.l + 120 : f.x > m.bounds.r - 120;
      // pressão: apanhou ou defendeu muito nos últimos segundos
      this.pressure = (this.pressure || 0) * 0.985 + ((f.state === 'hit' || f.state === 'blockstun') ? 1 : 0);
      this.hold = null;

      // pulando: golpe aéreo quando chega perto
      if (f.state === 'jump') {
        if (dist < 150 && f.vy > -6 && Math.random() < 0.6) this.pressMove(SC.pick(['HK', 'HP', 'LK']));
        return this.apply(want);
      }
      // erros de propósito (fácil)
      if (Math.random() < P.mistake * 0.12) { this.wait = Math.round(P.react * 0.6); return this.apply(want); }

      // projétil vindo
      if (proj && Math.random() < 0.85) {
        const au = f.moves.sp_forward;
        if (au && au.projInvuln && f.energy >= au.cost && r < 0.25 + P.special) { this.pressMove('SP_F'); return this.apply(want); }
        if (r < P.block) { this.hold = { block: true }; this.wait = 14; }
        else if (r < P.block + P.jump + 0.15) { this.press({ up: true, [fwd]: true }, 4); }
        else if (f.energy >= (f.moves.sp_neutral.cost) && f.moves.sp_neutral.type === 'projectile') this.pressMove('SP_N');
        return this.apply(this.hold || want);
      }
      // rival atacando ao alcance: defender (alto/baixo), recuar ou trocar golpe
      if (oThreat && dist < 200) {
        if (Math.random() < P.block) {
          const low = o.move.level === 'low';
          this.hold = Object.assign({ block: true }, low ? { down: true } : {});
          this.wait = Math.max(6, Math.min(14, o.move.startup + o.move.active - o.stateTime + 3));
          this.afterBlock = true;
          return this.apply(this.hold);
        }
        if (Math.random() < 0.3 && inRange('LP')) { this.pressMove('LP'); return this.apply(want); }
        if (Math.random() < 0.3 && !wallBehind) { this.move(back, SC.randi(6, 12)); return this.apply(want); }
      }
      // anti-aéreo
      if (o.state === 'jump' && dist < 240 && (Math.sign(o.vx) === -f.facing || dist < 80)) {
        if (Math.random() < P.antiAir) {
          const rising = f.moves.sp_down.type === 'rising' && f.energy >= f.moves.sp_down.cost;
          if (rising && Math.random() < 0.5) this.pressMove('SP_D'); else this.pressMove('cHP');
          this.wait = 4; return this.apply(want);
        }
        if (Math.random() < 0.5) { if (wallBehind) this.move(fwd, 14); else this.move(back, 12); return this.apply(want); }
      }
      // punir: golpe do rival errou / aterrissou / atordoado; depois de defender, contra-atacar
      if ((oRecover || o.state === 'land' || o.state === 'dizzy' || this.afterBlock) && dist < 170 && Math.random() < P.punish + (this.afterBlock ? 0.2 : 0)) {
        this.afterBlock = false;
        if (inRange('LP') || inRange('LK')) { this.combo(this.pickCombo(f)); return this.apply(want); }
        if (inRange('HK')) { this.pressMove(Math.random() < 0.5 ? 'HK' : 'cHK'); return this.apply(want); }
        this.move(fwd, 6); return this.apply(want);
      }
      this.afterBlock = false;
      if (o.state === 'getup' || o.state === 'knockdown') {
        // espera o rival levantar na distância certa (pressão de "okizeme")
        if (dist > 70) this.move(fwd, SC.randi(6, 12)); else if (Math.random() < 0.4) { this.hold = { block: true }; this.wait = 8; }
        else this.move(back, 6);
        return this.apply(this.hold || want);
      }
      // sob pressão ou com pouca vida: ganha espaço (recuo rápido / anda para trás / pula para fora do canto)
      if ((this.pressure > 3.5 || (f.hp < f.maxHp * 0.3 && o.state === 'run')) && dist < 120 && Math.random() < 0.45) {
        this.pressure *= 0.4;
        if (wallBehind) this.press({ up: true, [fwd]: true }, 4);
        else if (Math.random() < 0.6) { this.press({ [back]: true }, 2); this.press({}, 2); this.press({ [back]: true }, 2); }
        else this.move(back, SC.randi(14, 24));
        return this.apply(want);
      }

      // energia cheia: super golpe quando o rival está ao alcance do avanço
      if (f.energy >= 100 && dist < 420 && o.grounded && !['knockdown', 'getup'].includes(o.state) && Math.random() < 0.05 + P.special * 0.12) {
        this.pressMove('SUPER'); this.wait = 20; return this.apply(want);
      }
      if (dist > 320) {
        // longe: aproxima (andando ou correndo), projétil, pulo, carrega energia ou passo instantâneo
        const sp = f.moves.sp_neutral;
        if (f.energy < 60 && dist > 420 && o.state !== 'special' && !proj && Math.random() < 0.12 + P.special * 0.25) { this.press({ block: true, special: true }, SC.randi(35, 80)); }
        else if (f.energy >= 40 && dist < 460 && Math.random() < P.combo * 0.08) { this.pressMove('VANISH'); this.queue.push({ btns: {}, hold: 8, after: 0 }); this.combo(['LP', 'LK', 'HP']); }
        else if (sp.type === 'projectile' && f.energy >= sp.cost && Math.random() < P.special * 0.5) { this.pressMove('SP_N'); this.wait = 12; }
        else if (Math.random() < P.jump * 0.6) this.press({ up: true, [fwd]: true }, 4);
        else if (Math.random() < 0.5) { this.press({ [fwd]: true }, 2); this.press({}, 2); this.move(fwd, SC.randi(18, 30)); }
        else this.move(fwd, SC.randi(16, 30));
      } else if (!inRange('HK') && !inRange('HP')) {
        // meia distância (footsies): entra e sai do alcance do rival, cutuca com chute longo, avança de surpresa
        const roll = Math.random();
        if (roll < 0.42 * (0.6 + P.aggro)) this.move(fwd, SC.randi(8, 18));
        else if (roll < 0.55) this.move(back, SC.randi(6, 12));
        else if (roll < 0.62 && reach('cHK') + 30 > dist) { this.move(fwd, 6); this.pressMove('cHK'); }
        else if (roll < 0.62 + P.special * 0.3) {
          const k = SC.pick(['SP_F', 'SP_N', 'SP_D']); const sp = f.moves[{ SP_F: 'sp_forward', SP_N: 'sp_neutral', SP_D: 'sp_down' }[k]];
          if (f.energy >= sp.cost) this.pressMove(k); else this.move(fwd, 12);
        } else if (roll < 0.7 + P.jump) this.press({ up: true, [fwd]: true }, 4);
        else { this.press({ [fwd]: true }, 2); this.press({}, 2); this.move(fwd, SC.randi(10, 16)); }
      } else {
        // ao alcance: agarra, faz combo, golpe isolado, ou defende/recua um pouco
        const roll = Math.random(), close = inRange('LP') && dist < 40;
        if (close && roll < P.throw * 1.5) this.press({ grab: true }, 2);
        else if (roll < P.throw * 1.5 + P.combo * P.aggro * 1.1 && (inRange('LP') || inRange('LK'))) this.combo(this.pickCombo(f));
        else if (roll < 0.72) {
          const opts = ['LP', 'LK', 'HP', 'HK', 'cLK', 'cHK', 'cLP'].filter((n) => inRange(n));
          this.pressMove(opts.length ? SC.pick(opts) : 'HK');
        } else if (roll < 0.86) { this.hold = { block: true, down: Math.random() < 0.3 }; this.wait = SC.randi(6, 12); }
        else if (!wallBehind) this.move(back, SC.randi(8, 14));
        else this.move(fwd, 8);
      }
      this.wait += SC.randi(0, Math.round(P.react * 0.5));
      return this.apply(this.hold || want);
    }
    pickCombo(f) {
      let c = SC.pick(Math.random() < this.P.combo * 0.7 ? COMBOS_LONG : COMBOS);
      if (c.includes('VANISH') && f.energy < 25) c = c.slice(0, c.indexOf('VANISH'));
      const needs = c.find((n) => n.startsWith('SP_'));
      if (needs) {
        const sp = f.moves[needs === 'SP_F' ? 'sp_forward' : 'sp_neutral'];
        if (f.energy < sp.cost) c = c.filter((n) => !n.startsWith('SP_'));
      }
      return c;
    }
    apply(want) {
      const I = this.f.input;
      for (const b of SC.Input.BTN) {
        const now = !!want[b];
        I.pressed[b] = now && !I.held[b];
        I.released[b] = !now && I.held[b];
        I.held[b] = now;
      }
    }
  }
  SC.AI = AI;
  SC.AI_LEVELS = LEVELS;
})(window.SC);
