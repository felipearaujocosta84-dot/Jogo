// Utilidades para montar regiões: orientação de fachadas e posicionamento.
export const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
export const P = (k, x, z, opts = {}) => ({ k, x, z, ...opts });
// Coloca um prédio em (x,z) com a fachada voltada para (tx,tz)
export const PF = (k, x, z, tx, tz, opts = {}) => ({ k, x, z, face: faceTo(x, z, tx, tz), ...opts });
