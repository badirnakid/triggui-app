// Lo poquito que la app recuerda por su cuenta, sin la página: los colores del último libro, para el subrayado con que abre. Un archivo del teléfono; no sale de él.
import { Directory, File, Paths } from 'expo-file-system';

const archivo = () => new File(Paths.document, 'triggui.json');
export function recuerda() { try { const f = archivo(); return (f.exists && JSON.parse(f.textSync())) || {}; } catch { return {}; } }
export function guarda(x) { try { const f = archivo(), va = JSON.stringify({ ...recuerda(), ...x }); if (!f.exists) f.create(); f.write(va); } catch { /* la próxima */ } }

// Las láminas de los avisos: cada página de un libro, como imagen. Las pinta la página (scripts/libro/aviso.js de la app web) y aquí se guardan, para no pintarlas dos veces. Tampoco salen del teléfono.
const cajon = () => new Directory(Paths.document, 'laminas'), una = (n) => new File(cajon(), n + '.jpg');
export const esLamina = (n) => typeof n === 'string' && /^[a-z0-9][a-z0-9.-]{2,110}$/.test(n) && !n.includes('..');
export function hayLamina(n) { try { return una(n).exists; } catch { return false; } }
export function guardaLamina(n, b) {
  if (!esLamina(n) || typeof b !== 'string' || b.length < 400 || b.length > 900000) return false;
  try { cajon().create({ idempotent: true, intermediates: true }); const f = una(n); if (!f.exists) f.create(); f.write(b, { encoding: 'base64' }); return true; } catch { return false; }
}
/** Dónde está. Android la lee de ahí al dar el aviso. */
export const lugarDe = (n) => { try { return una(n).uri; } catch { return ''; } };
/** El iPhone se lleva la que se le da: se le entrega una copia. */
export function copiaDe(n, i) { try { const d = new Directory(Paths.cache, 'avisos'); d.create({ idempotent: true, intermediates: true }); const f = new File(d, `${n}.${i}.jpg`); if (f.exists) f.delete(); una(n).copy(f); return f.uri; } catch { return ''; } }
/** Las que ya no lleva ningún aviso de esa casa (adultos o Kids) se borran. */
export function soloEstas(nombres, casa) { try { if (!cajon().exists) return; for (const f of cajon().list()) if (f.name.startsWith('kids.') === (casa === 'kids') && !nombres.includes(f.name.replace(/\.jpg$/, ''))) f.delete(); } catch { /* la próxima */ } }
