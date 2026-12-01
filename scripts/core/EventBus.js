// Barramento de eventos simples para desacoplar sistemas (missões, UI, NPCs, combate).
export class EventBus {
  constructor() { this.map = new Map(); }
  on(evt, fn) { if (!this.map.has(evt)) this.map.set(evt, new Set()); this.map.get(evt).add(fn); return () => this.off(evt, fn); }
  off(evt, fn) { this.map.get(evt)?.delete(fn); }
  emit(evt, data) { const s = this.map.get(evt); if (s) for (const fn of [...s]) { try { fn(data); } catch (e) { console.error('[evento]', evt, e); } } }
}
export const bus = new EventBus();
