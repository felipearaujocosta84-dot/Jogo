// NPC com rotina diaria (horarios), caminhos A*, portas entre interior/exterior,
// reacoes ao jogador, baloes de fala, marcadores de missao e modo "seguir" (escolta).
RPG.NPC = class NPC extends RPG.Actor {
  constructor(scene, id, def) {
    const isChar = !!RPG.CHARACTERS[id];
    // NPCs com folha propria (assets/npcs/<id>.png): 9 linhas de animacao
    const isSheet = !isChar && !!(def.sheet && RPG.NPC_SHEET_DATA && RPG.NPC_SHEET_DATA[id]);
    const tex = isChar ? 'char_' + id : isSheet ? 'npcs_' + id : def.critter ? def.critter + '_0' : 'npc_' + (def.lookKey || id);
    super(scene, 0, 0, { kind: isChar ? 'char' : isSheet ? 'sheet' : def.critter ? 'critter' : 'villager', tex, scale: isChar ? 0.5 : isSheet ? RPG.NPC_SHEET.scale : def.critter ? 0.9 : 0.85, radius: 9 });
    this.id = id; this.def = def; this.isChar = isChar; this.isSheet = isSheet; this.interactT = 0; this.name = def.name || RPG.npcName(id);
    this.schedule = def.schedule; this.patrol = def.patrol; this.wanderC = def.wander;
    this.path = null; this.target = null; this.activity = 'stand'; this.hidden = false; this.follow = false;
    this.talkCool = 0; this.bubbleT = 0; this.greetCool = 0; this.chatting = false; this.patrolI = 0; this.waitT = 0;
    this.speed = isChar ? 95 : 80;
    if (isChar || isSheet) this.playAnim('idle');
    const start = this.currentGoal();
    const p = RPG.Path.nearestFree(start.tx, start.ty) || [start.tx, start.ty];
    this.x = p[0] * 48 + 24; this.y = p[1] * 48 + 30;
    this.marker = scene.add.text(0, 0, '', { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '26px', fontStyle: 'bold', color: '#ffd84d', stroke: '#1d1424', strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(99990);
    this.nameTag = scene.add.text(0, 0, this.name, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '12px', color: '#fff', stroke: '#1d1424', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(99989).setAlpha(0);
  }
  areaOf(x) { return RPG.world.areaAt(Math.floor(x / 48), Math.floor(this.y / 48)); }
  currentGoal() {
    const h = (RPG.state.time / 60) % 24;
    if (this.override) return this.override;
    if (this.patrol) { const [x, y] = this.patrol[this.patrolI % this.patrol.length]; return { tx: x, ty: y, act: 'patrol' }; }
    if (this.wanderC) { const [x, y] = this.wanderC; return { tx: x, ty: y, act: 'wander', r: this.wanderC[2] }; }
    for (const [a, b, pos, act] of this.schedule) {
      const inR = a < b ? h >= a && h < b : h >= a || h < b;
      if (inR) {
        const g = { tx: pos[0], ty: pos[1], act };
        // chuva moderada/forte ou nevasca: vai para casa (ou para a taverna) se abrigar
        if (RPG.Weather && RPG.Weather.wantsShelter(this, g)) return RPG.Weather.shelterFor(this);
        return g;
      }
    }
    const [, , pos, act] = this.schedule[0]; return { tx: pos[0], ty: pos[1], act };
  }
  update(dt, time) {
    const sc = this.scene, p = sc.player, sec = dt / 1000;
    if (this.inDuel) { this.hidden = true; this.setVisible(false); this.marker.setVisible(false); this.nameTag.setVisible(false); return; } // virou o duelista
    this.talkCool -= dt; this.greetCool -= dt; this.waitT -= dt; if (this.interactT > 0) this.interactT -= dt;
    if (this.bubble) { this.bubbleT -= dt; if (this.bubbleT <= 0) { this.bubble.destroy(); this.bubble = null; } }
    this.moving = false;
    const goal = this.currentGoal();
    // modo seguir (escolta)
    if (this.follow) {
      const d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d > 600 || this.areaOf(this.x) !== sc.area) { this.x = p.x - 30; this.y = p.y + 10; }
      else if (d > 60) this.stepToward(p.x, p.y, Math.min(170, d * 2), sec);
      this.finish(dt, time); return;
    }
    if (this.talking) { this.moving = false; this.faceTo(p.x); this.finish(dt, time); return; }
    const goalKey = goal.tx + ',' + goal.ty;
    if (goalKey !== this.goalKey) { this.goalKey = goalKey; this.path = null; this.arrived = false; this.hidden = false; }
    const far = Math.hypot(p.x - this.x, p.y - this.y) > 1100 || this.areaOf(this.x) !== sc.area;
    if (!this.arrived) {
      // longe da camera: simplifica (teleporta para o destino)
      if (far && (this.areaOf(goal.tx * 48) !== sc.area || Math.hypot(p.x - goal.tx * 48, p.y - goal.ty * 48) > 1100)) {
        const f = RPG.Path.nearestFree(goal.tx, goal.ty); if (f) { this.x = f[0] * 48 + 24; this.y = f[1] * 48 + 30; }
        this.arrived = true; this.onArrive(goal);
      } else this.travel(goal, sec);
    } else this.doActivity(goal, dt, sec, time);
    // reacao ao jogador
    const d = Math.hypot(p.x - this.x, p.y - this.y);
    if (d < 120 && !this.hidden && this.areaOf(this.x) === sc.area) {
      if (!this.moving) this.faceTo(p.x);
      if (this.greetCool <= 0 && d < 90 && !this.chatting && Math.random() < 0.02) { this.greetCool = 25000; this.say(this.ambientLine(), 2600); }
    }
    this.finish(dt, time);
  }
  ambientLine() {
    const st = RPG.state, rel = st.rel[this.id] || 0;
    if (this.isChar) { const D = RPG.CHAR_DIALOGUE[this.id]; if (rel >= 2 && Math.random() < 0.4) return `Oi, ${RPG.CHARACTERS[st.charId].name}!`; return RPG.util.pick(D.ambient); }
    const P = RPG.Weather && RPG.Weather.precipAt(RPG.world.zoneAt(this.tx, this.ty));
    if (P && Math.random() < 0.5) return RPG.util.pick(RPG.Weather.LINES[P.type]);
    return RPG.util.pick(this.def.ambient || this.def.lines || ['...']);
  }
  travel(goal, sec) {
    const sc = this.scene;
    const myArea = this.areaOf(this.x), goalArea = RPG.world.areaAt(goal.tx, goal.ty);
    let tx = goal.tx, ty = goal.ty;
    if (myArea !== goalArea) {
      // atravessa porta: interior -> saida ; mundo -> porta do interior
      if (myArea !== 'world') { const I = RPG.world.interiors[myArea]; tx = I.exit.x; ty = I.exit.y; }
      else { const I = RPG.world.interiors[goalArea]; tx = I.door.x; ty = I.door.y; }
      if (this.tx === tx && this.ty === ty) {
        if (myArea !== 'world') { const I = RPG.world.interiors[myArea]; this.x = I.door.x * 48 + 24; this.y = (I.door.y + 1) * 48 + 20; }
        else { const I = RPG.world.interiors[goalArea]; this.x = I.exit.x * 48 + 24; this.y = (I.exit.y - 1) * 48 + 20; }
        this.path = null; return;
      }
    }
    if (!this.path || this.pathGoal !== tx + ',' + ty) {
      this.pathGoal = tx + ',' + ty;
      this.path = RPG.Path.find(this.tx, this.ty, tx, ty, 6000) || [];
      if (!this.path.length && (this.tx !== tx || this.ty !== ty)) { // sem caminho: teleporta
        const f = RPG.Path.nearestFree(tx, ty); if (f) { this.x = f[0] * 48 + 24; this.y = f[1] * 48 + 30; }
      }
    }
    if (this.path.length) {
      const [nx, ny] = this.path[0]; const px = nx * 48 + 24, py = ny * 48 + 30;
      if (this.stepToward(px, py, this.speed, sec)) this.path.shift();
    } else if (myArea === goalArea) { this.arrived = true; this.onArrive(goal); }
  }
  stepToward(px, py, sp, sec) {
    const dx = px - this.x, dy = py - this.y, d = Math.hypot(dx, dy);
    if (d < 4) return true;
    const st = Math.min(d, sp * sec);
    this.x += dx / d * st; this.y += dy / d * st; this.moving = true;
    this.setFacing(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
    return false;
  }
  onArrive(goal) {
    this.activity = goal.act; this.homeX = this.x; this.homeY = this.y;
    if ((goal.act === 'sleep' || goal.act === 'shelter') && RPG.world.areaAt(goal.tx, goal.ty) === 'world' && !this.isChar && !this.def.critter) this.hidden = true; // entrou em casa
    // de vez em quando mexe em algo do lugar (quadros de "interagir" da folha)
    if (this.isSheet && goal.act !== 'sleep' && goal.act !== 'patrol' && Math.random() < 0.15) this.interactT = 1400;
    if (goal.act === 'patrol') { this.patrolI++; this.waitT = RPG.util.rand(800, 2500); this.goalKey = null; }
  }
  doActivity(goal, dt, sec, time) {
    const act = goal.act;
    if (act === 'wander' && !this.chatting) {
      if (this.waitT <= 0) {
        if (!this.wTarget) { const r = (goal.r || 3) * 48; const a = Math.random() * 6.28, rr = Math.random() * r; const tx = Math.floor((goal.tx * 48 + Math.cos(a) * rr) / 48), ty = Math.floor((goal.ty * 48 + Math.sin(a) * rr) / 48); const f = RPG.Path.nearestFree(tx, ty, 2); if (f) this.wTarget = [f[0] * 48 + 24, f[1] * 48 + 30]; else this.waitT = 1000; }
        if (this.wTarget) {
          const tile = RPG.world.block[Math.floor(this.wTarget[1] / 48) * RPG.world.MW + Math.floor(this.wTarget[0] / 48)];
          const nextX = this.x + Math.sign(this.wTarget[0] - this.x) * 12, nextY = this.y + Math.sign(this.wTarget[1] - this.y) * 6;
          const blk = RPG.world.block[Math.floor(nextY / 48) * RPG.world.MW + Math.floor(nextX / 48)];
          if (tile || blk || this.stepToward(this.wTarget[0], this.wTarget[1], this.speed * 0.55, sec)) { this.wTarget = null; this.waitT = RPG.util.rand(1500, 5000); }
        }
      }
    } else if (act === 'patrol') {
      if (this.waitT <= 0) this.arrived = false;
    } else if (act === 'work' && this.isChar) {
      if (Math.floor(time / 900) % 3 === 0) this.playAnim('attack1'); else this.playAnim('idle');
    } else if (act === 'sleep' && !this.hidden && !this.isSheet && Math.random() < 0.01) this.scene.fx.float(this.x + 10, this.y - 60, 'zzz');
    else if (this.isSheet && (act === 'stand' || act === 'work' || act === 'sit') && this.interactT <= 0 && Math.random() < sec * 0.012) this.interactT = 1400;
  }
  faceTo(x) { if (Math.abs(x - this.x) > 6) this.setFacing(x < this.x ? 'left' : 'right'); if (this.facing === 'up') this.facing = 'down'; }
  say(text, ms = 3000) {
    if (this.bubble) this.bubble.destroy();
    this.bubble = this.scene.add.text(this.x, this.y - 100, text, { fontFamily: 'Trebuchet MS, sans-serif', fontSize: '14px', color: '#2a1d2e', backgroundColor: '#fff8ec', padding: { x: 8, y: 5 }, wordWrap: { width: 190 }, align: 'center' }).setOrigin(0.5, 1).setDepth(99995);
    this.bubbleT = ms;
  }
  finish(dt, time) {
    const sc = this.scene;
    const inArea = this.areaOf(this.x) === sc.area;
    const vis = !this.hidden && inArea;
    this.setVisible(vis); this.marker.setVisible(vis); this.nameTag.setVisible(vis);
    if (this.isChar) {
      if (!['work'].includes(this.activity) || this.moving) {
        if (this.moving) this.playAnim('walk');
        else if (this.activity === 'sleep' && this.arrived) this.playAnim('fall');
        else if (this.talking) this.playAnim('emote'); // quem tem quadros de emocao reage na conversa
        else if (!(this.activity === 'work' && this.arrived)) this.playAnim('idle');
      }
    } else if (this.isSheet) {
      // folha do NPC: andar (4 direcoes), falar, dormir, interagir, trabalhar ou parado
      let a = 'idle';
      if (this.moving) a = 'walk';
      else if (this.talking) a = 'talk';
      else if (this.activity === 'sleep' && this.arrived) a = 'sleep';
      else if (this.interactT > 0) a = 'interact';
      else if (this.activity === 'work' && this.arrived) a = 'work';
      this.playAnim(a);
    } else if (this.kind === 'critter') { if (this.moving) { this.animT += dt; this.spr.setTexture(this.def.critter + '_' + (Math.floor(this.animT / 200) % 2)); } this.spr.setFlipX(this.facing === 'right'); }
    this.updateAnim(dt);
    this.sync(time);
    const top = this.y - (this.isChar ? 92 : this.isSheet ? RPG.NPC_SHEET.top : 96);
    this.marker.setPosition(this.x, top - 4 + Math.sin(time * 0.006) * 3);
    this.nameTag.setPosition(this.x, top + 8);
    const d = Math.hypot(sc.player.x - this.x, sc.player.y - this.y);
    this.nameTag.setAlpha(d < 140 ? 1 : 0);
    if (this.bubble) { this.bubble.setPosition(this.x, top - (this.marker.text ? 26 : 2)); this.bubble.setVisible(vis); }
  }
  updateMarker() {
    const id = this.id;
    let m = '';
    if (RPG.Quests.talkFor(id) && RPG.Quests.talkFor(id).done) m = '?';
    else if (RPG.Quests.offersFor(id).length) m = '!';
    else if (RPG.Quests.talkFor(id)) m = '…';
    this.marker.setText(m);
    this.marker.setColor(m === '?' ? '#7dff9c' : '#ffd84d');
  }
  destroy() { super.destroy(); this.nameTag.destroy(); if (this.bubble) this.bubble.destroy(); }
};
