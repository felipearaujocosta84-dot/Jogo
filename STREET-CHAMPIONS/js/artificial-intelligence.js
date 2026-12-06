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
      if (this.wait > 0) { this.wait--; Object.assign(want, this.hold || {}); return this.apply(want); }
      if (!free && f.state !== 'jump') return this.apply(want);

      const P = this.P;
      const dist = Math.abs(o.x - f.x) - (o.bw + f.bw) * 0.5;
      const fwd = f.facing > 0 ? 'right' : 'left', back = f.facing > 0 ? 'left' : 'right';
      const oAtk = (o.state === 'attack' || o.state === 'special') && o.move;
      const oThreat = oAtk && o.stateTime < (o.move.startup + o.move.active + 2);
      const oRecover = oAtk && o.stateTime >= o.move.startup + o.move.active;
      const proj = m.projectiles.find((p) => p.owner === o && Math.sign(f.x - p.x) === Math.sign(p.vx) && Math.abs(f.x - p.x) < 380);
      const r = Math.random();
      this.hold = null;

      // pulando: ataque aéreo ao se aproximar
      if (f.state === 'jump') {
        if (dist < 120 && f.vy > -4 && Math.random() < 0.5) this.pressMove(SC.pick(['HK', 'HP', 'LK']));
        return this.apply(want);
      }
      // erros de propósito (fácil)
      if (Math.random() < P.mistake * 0.15) { this.wait = P.react; return this.apply(want); }

      // projétil vindo
      if (proj && Math.random() < 0.85) {
        if (r < P.block) { this.hold = { block: true }; this.wait = 18; }
        else if (r < P.block + P.jump + 0.15) { this.press({ up: true, [fwd]: true }, 4); }
        else if (f.energy >= (f.moves.sp_neutral.cost) && f.moves.sp_neutral.type === 'projectile') this.pressMove('SP_N');
        return this.apply(this.hold || want);
      }
      // rival atacando perto: defender ou trocar golpe
      if (oThreat && dist < 190) {
        if (Math.random() < P.block) {
          const low = o.move.level === 'low';
          this.hold = Object.assign({ block: true }, low ? { down: true } : {}); this.wait = Math.max(10, P.react);
          return this.apply(this.hold);
        }
        if (Math.random() < 0.25 && dist < 110) { this.pressMove('LP'); return this.apply(want); }
      }
      // anti-aéreo
      if (o.state === 'jump' && dist < 230 && Math.sign(o.vx) === -f.facing) {
        if (Math.random() < P.antiAir) {
          const rising = f.moves.sp_down.type === 'rising' && f.energy >= f.moves.sp_down.cost;
          if (rising && Math.random() < 0.5) this.pressMove('SP_D'); else this.pressMove('cHP');
          this.wait = 4; return this.apply(want);
        }
        if (Math.random() < 0.4) { this.hold = { block: true }; this.wait = 16; return this.apply(this.hold); }
      }
      // punir erro / rival caído levantando / atordoado
      if ((oRecover || o.state === 'land' || o.state === 'dizzy' || o.state === 'getup') && dist < 150 && Math.random() < P.punish) {
        if (o.state === 'getup') { this.hold = { block: true }; this.wait = 8; return this.apply(this.hold); }
        this.combo(this.pickCombo(f)); return this.apply(want);
      }
      // vida baixa e rival agressivo: recuar
      if (f.hp < f.maxHp * 0.25 && o.state === 'run' && Math.random() < 0.3) {
        this.press({ [back]: true }, 2); this.press({}, 2); this.press({ [back]: true }, 2); this.wait = 10; return this.apply(want);
      }

      if (dist > 300) {
        const sp = f.moves.sp_neutral;
        if (sp.type === 'projectile' && f.energy >= sp.cost && Math.random() < P.special * 0.6) { this.pressMove('SP_N'); this.wait = 20; }
        else if (Math.random() < P.jump) this.press({ up: true, [fwd]: true }, 4);
        else if (Math.random() < 0.45) { this.press({ [fwd]: true }, 2); this.press({}, 2); this.move(fwd, SC.randi(18, 34)); }
        else this.move(fwd, SC.randi(14, 30));
      } else if (dist > 110) {
        const roll = Math.random();
        if (roll < P.aggro * 0.45) this.move(fwd, SC.randi(8, 18));
        else if (roll < P.aggro * 0.45 + 0.12) this.pressMove(SC.pick(['LK', 'HK', 'cLK']));
        else if (roll < P.aggro * 0.45 + 0.12 + P.special * 0.35) {
          const k = SC.pick(['SP_F', 'SP_N', 'SP_D']); const sp = f.moves[{ SP_F: 'sp_forward', SP_N: 'sp_neutral', SP_D: 'sp_down' }[k]];
          if (f.energy >= sp.cost) this.pressMove(k); else this.move(fwd, 12);
        } else if (roll < 0.85) { this.move(back, SC.randi(6, 14)); }
        else if (Math.random() < P.jump * 2) this.press({ up: true, [fwd]: true }, 4);
        else { this.hold = { block: true }; this.wait = 12; }
      } else {
        const roll = Math.random();
        if (roll < P.throw) this.press({ grab: true }, 2);
        else if (roll < P.throw + P.combo) this.combo(this.pickCombo(f));
        else if (roll < P.throw + P.combo + 0.25) this.pressMove(SC.pick(['LP', 'LK', 'cLK', 'HP', 'cHK']));
        else if (roll < 0.9) { this.hold = { block: true }; this.wait = SC.randi(8, 16); }
        else this.move(back, SC.randi(8, 14));
      }
      this.wait += SC.randi(0, P.react);
      return this.apply(this.hold || want);
    }
    pickCombo(f) {
      let c = SC.pick(COMBOS);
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
