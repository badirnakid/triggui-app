// Pone «Te abrí un libro» en la app: escribe libro.css, dibujo.js y libro.js entre las marcas LIBRO de public/index.html y deja al día sus gemelas (scripts/gemelas.mjs).
// Correr después de tocar cualquiera de los tres: node scripts/libro/pon.mjs. Lo cuida scripts/test-te-abri-un-libro.mjs.
// Para quitarlo de la app y volver a los cuatro bloques: node scripts/libro/pon.mjs --apaga, y subir. Para una sola persona, en su navegador: app.triggui.com/?libro=no.
import fs from 'node:fs'; import vm from 'node:vm'; import { escribe } from '../gemelas.mjs';
const RAIZ = new URL('../../', import.meta.url).pathname, aqui = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim();
/** Con cuál libro se presenta Triggui la primera vez (la bienvenida, en libro.js): uno de adultos y uno de Kids, con sus páginas adentro de la app para no esperar a la red. */
export const PRIMEROS = { '': 'el-obstaculo-es-el-camino', '-kids': 'a-que-sabe-la-luna' };
const primeros = () => 'window.TrigguiPrimero = ' + JSON.stringify(Object.fromEntries(Object.entries(PRIMEROS).map(([m, c]) => { const f = JSON.parse(fs.readFileSync(RAIZ + 'public/paginas' + m + '.json', 'utf8')).libros[c]; if (!f || f.p.length !== 4 || f.d.length !== 4) throw new Error('El primer libro necesita su ficha con cuatro páginas: ' + c); return [m, { c, f }]; }))) + ';';
export const piezas = () => ({ CSS: '<style id="libro-css">\n' + aqui('libro.css') + '\n</style>', JS: '<script id="libro-js">\n' + primeros() + '\n' + aqui('dibujo.js') + '\n' + aqui('libro.js') + '\n</script>' });
if (process.argv[1] && process.argv[1].endsWith('libro/pon.mjs')) {
  for (const x of ['dibujo.js', 'libro.js', 'aviso.js']) new vm.Script(aqui(x), { filename: x });   // que se pueda leer, antes de ponerlo
  fs.writeFileSync(RAIZ + 'public/libro/aviso.js', aqui('aviso.js') + '\n');   // las láminas del aviso: se piden solo en la app de las tiendas
  const f = RAIZ + 'public/index.html', apaga = process.argv.includes('--apaga'); let h = fs.readFileSync(f, 'utf8');
  for (const [k, v] of Object.entries(apaga ? { CSS: '', JS: '' } : piezas())) { const re = new RegExp(`<!--LIBRO:${k}-->[\\s\\S]*?<!--/LIBRO:${k}-->`, 'g'); if ((h.match(re) || []).length !== 1) throw new Error('Falta la marca ' + k); h = h.replace(re, () => `<!--LIBRO:${k}-->${v}<!--/LIBRO:${k}-->`); }
  escribe(h); console.log(apaga ? 'Sin «Te abrí un libro»: quedan los cuatro bloques. La app:' : 'Te abrí un libro, en la app y sus gemelas:', Math.round(h.length / 1024), 'K');
}
