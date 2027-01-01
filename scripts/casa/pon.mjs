// Pone la casa en la app y en tu Espiral: escribe letra.css y casa.css (en la Espiral, espiral.css) entre las marcas CASA de public/index.html y deja al día sus gemelas (scripts/gemelas.mjs).
// Correr después de tocar cualquiera de los dos: node scripts/casa/pon.mjs. Lo cuida scripts/test-la-casa.mjs.
// Las marcas son tres: LETRA, en la cabeza (las letras y sus papeles); CSS, al final de los estilos (cómo se ve cada pieza), y JS, al pie (abrir sin internet).
import fs from 'node:fs'; import { escribe } from '../gemelas.mjs';
const RAIZ = new URL('../../', import.meta.url).pathname, aqui = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim();
/** Las dos que se ven primero se piden desde el principio: así la pregunta no cambia de letra a media vista. */
const ANTES = ['jakarta', 'fraunces'].map((n) => `<link rel="preload" as="font" type="font/woff2" href="/letra/${n}.woff2" crossorigin>`).join('');
export const piezas = () => ({ LETRA: ANTES + '\n<style id="letra-css">\n' + aqui('letra.css') + '\n</style>', CSS: '<style id="casa-css">\n' + aqui('casa.css') + '\n</style>', JS: '<script id="casa-js">\n' + aqui('casa.js') + '\n</script>' });
/** Tu Espiral lleva las mismas letras y lo suyo (espiral.css). */
export const deLaEspiral = () => ({ LETRA: piezas().LETRA, CSS: '<style id="casa-css">\n' + aqui('espiral.css') + '\n</style>' });
if (process.argv[1] && process.argv[1].endsWith('casa/pon.mjs')) {
  const f = RAIZ + 'public/index.html'; let h = fs.readFileSync(f, 'utf8');
  for (const [k, v] of Object.entries(piezas())) { const re = new RegExp(`<!--CASA:${k}-->[\\s\\S]*?<!--/CASA:${k}-->`, 'g'); if ((h.match(re) || []).length !== 1) throw new Error('Falta la marca CASA:' + k); h = h.replace(re, () => `<!--CASA:${k}-->${v}<!--/CASA:${k}-->`); }
  escribe(h);
  for (const [fe, q] of [['public/espiral/index.html', deLaEspiral()], ['public/mi/index.html', { LETRA: piezas().LETRA }]].map(([x, y]) => [RAIZ + x, y])) { let e = fs.readFileSync(fe, 'utf8');
  for (const [k, v] of Object.entries(q)) { const re = new RegExp(`<!--CASA:${k}-->[\\s\\S]*?<!--/CASA:${k}-->`, 'g'); if ((e.match(re) || []).length !== 1) throw new Error('En ' + fe + ' falta la marca CASA:' + k); e = e.replace(re, () => `<!--CASA:${k}-->${v}<!--/CASA:${k}-->`); }
  fs.writeFileSync(fe, e); }
  console.log('La casa, en la app, sus gemelas, tu Espiral y tus guardados:', Math.round(h.length / 1024), 'K');
}
