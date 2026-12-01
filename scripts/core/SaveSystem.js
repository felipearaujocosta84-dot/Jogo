// Salvamento do progresso no armazenamento local do navegador (funciona offline no Android).
const KEY = 'aurora_save_v1';
export const SaveSystem = {
  has() { try { return !!localStorage.getItem(KEY); } catch { return false; } },
  load() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { console.warn('Save corrompido', e); return null; } },
  save(data) {
    try { localStorage.setItem(KEY, JSON.stringify({ ...data, savedAt: Date.now(), version: 1 })); return true; }
    catch (e) { console.warn('Falha ao salvar', e); return false; }
  },
  clear() { try { localStorage.removeItem(KEY); } catch { /* ignora */ } }
};
