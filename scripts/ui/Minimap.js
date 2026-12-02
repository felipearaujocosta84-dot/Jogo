import { WORLD_HALF, REGIONS } from '../world/WorldLayout.js';
import { QUESTS } from '../quests/QuestData.js';

// Minimapa (canto superior direito) e mapa completo, desenhados a partir da textura do terreno.
export class Minimap {
  constructor(game) {
    this.game = game; this.canvas = document.getElementById('minimap'); this.ctx = this.canvas.getContext('2d'); this.timer = 0;
    const src = game.terrain.mapCanvas; const S = 512; const c = document.createElement('canvas'); c.width = c.height = S;
    c.getContext('2d').drawImage(src, 0, 0, S, S); this.base = c;
  }
  w2m(x, z, S) { return [(x + WORLD_HALF) / (WORLD_HALF * 2) * S, (WORLD_HALF - z) / (WORLD_HALF * 2) * S]; }
  questTargets() {
    const g = this.game; const out = []; const id = g.quests.tracked; if (!id) return out;
    const st = g.quests.stage(id); if (!st) return out;
    st.obj.forEach((o, i) => {
      if (g.quests.objDone(id, i)) return;
      if (o.type === 'reach') out.push([o.x, o.z]);
      const npcIds = o.npc ? [o.npc] : o.npcs || [];
      for (const nid of npcIds) { const n = g.npcs.byId.get(nid); if (n) out.push([n.state.x, n.state.z]); }
      if (o.type === 'kill' && o.enemy === 'boss') out.push([112, 438]);
    });
    if (!out.length) { const giver = g.npcs.byId.get(QUESTS[id].giver); if (giver && st.obj.some((o) => o.type === 'kill' || o.type === 'collect')) { /* sem alvo fixo */ } }
    return out;
  }
  update(dt) {
    this.timer -= dt; if (this.timer > 0) return; this.timer = 0.15;
    const g = this.game; const ctx = this.ctx; const W = this.canvas.width; const p = g.player.pos;
    const zoom = 6; const S = 512 * zoom; const [px, py] = this.w2m(p.x, p.z, S);
    ctx.save(); ctx.clearRect(0, 0, W, W); ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(this.base, (px - W / 2) / zoom, (py - W / 2) / zoom, W / zoom, W / zoom, 0, 0, W, W);
    const toM = (x, z) => { const [mx, my] = this.w2m(x, z, S); return [mx - px + W / 2, my - py + W / 2]; };
    for (const ag of g.npcs.agents.values()) { const [x, y] = toM(ag.pos.x, ag.pos.z); ctx.fillStyle = ag.n.key ? '#ffd34d' : '#e8f0ff'; ctx.beginPath(); ctx.arc(x, y, ag.n.key ? 3.2 : 2.2, 0, 7); ctx.fill(); }
    if (g.horse?.loaded && !g.horse.mounted) { const [x, y] = toM(g.horse.pos.x, g.horse.pos.z); ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🐴', x, y + 5); }
    for (const e of g.enemies.list) { if (!e.alive) continue; const [x, y] = toM(e.pos.x, e.pos.z); ctx.fillStyle = '#ff4a4a'; ctx.beginPath(); ctx.arc(x, y, e.def.boss ? 5 : 2.6, 0, 7); ctx.fill(); }
    for (const [tx, tz] of this.questTargets()) {
      let [x, y] = toM(tx, tz); const dx = x - W / 2, dy = y - W / 2; const d = Math.hypot(dx, dy); const R = W / 2 - 8;
      if (d > R) { x = W / 2 + dx / d * R; y = W / 2 + dy / d * R; }
      ctx.fillStyle = '#ffcf33'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    // seta da protagonista (aponta para onde ela olha; o mapa fica com o norte para cima)
    ctx.save(); ctx.translate(W / 2, W / 2); ctx.rotate(g.player.yaw); ctx.fillStyle = '#4fd1ff'; ctx.strokeStyle = '#002'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, W / 2, W / 2 - 1.5, 0, 7); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', W / 2, 14);
  }
  drawFull(canvas) {
    const g = this.game; const ctx = canvas.getContext('2d'); const S = canvas.width;
    ctx.drawImage(this.base, 0, 0, S, S);
    ctx.font = `bold ${Math.round(S / 45)}px sans-serif`; ctx.textAlign = 'center';
    for (const r of REGIONS) { const [x, y] = this.w2m(r.x, r.z, S); ctx.fillStyle = 'rgba(0,0,0,0.55)'; const w = ctx.measureText(r.name).width + 10; ctx.fillRect(x - w / 2, y - S / 60 - 4, w, S / 40 + 4); ctx.fillStyle = '#fff'; ctx.fillText(r.name, x, y); }
    for (const n of g.npcs.npcs) { if (!n.key || n.state.indoor) continue; const [x, y] = this.w2m(n.state.x, n.state.z, S); ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
    for (const [tx, tz] of this.questTargets()) { const [x, y] = this.w2m(tx, tz, S); ctx.fillStyle = '#ffcf33'; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.stroke(); }
    const [px, py] = this.w2m(g.player.pos.x, g.player.pos.z, S);
    ctx.save(); ctx.translate(px, py); ctx.rotate(g.player.yaw); ctx.fillStyle = '#4fd1ff'; ctx.strokeStyle = '#002'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
