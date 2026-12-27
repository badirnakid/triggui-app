// Pone el acento de las frases en la app: escribe acento.css y acento.js entre las marcas ACENTO de public/index.html y deja al día sus gemelas. Las páginas de cada libro lo toman de los
// mismos dos archivos (scripts/build-editions.py). Correr después de tocarlos: node scripts/acento/pon.mjs. Lo cuida scripts/test-acento.mjs.
import fs from 'node:fs'; import { escribe } from '../gemelas.mjs';
const RAIZ = new URL('../../', import.meta.url).pathname, aqui = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim();
export const piezas = () => ({ CSS: '<style id="acento-css">\n' + aqui('acento.css') + '\n</style>', JS: '<script id="acento-js">\n' + aqui('acento.js') + '\n</script>' });
if (process.argv[1] && process.argv[1].endsWith('acento/pon.mjs')) {
  const f = RAIZ + 'public/index.html'; let h = fs.readFileSync(f, 'utf8');
  for (const [k, v] of Object.entries(piezas())) { const re = new RegExp(`<!--ACENTO:${k}-->[\\s\\S]*?<!--/ACENTO:${k}-->`, 'g'); if ((h.match(re) || []).length !== 1) throw new Error('Falta la marca ' + k); h = h.replace(re, () => `<!--ACENTO:${k}-->${v}<!--/ACENTO:${k}-->`); }
  escribe(h); console.log('El acento, en la app y sus gemelas');
}
