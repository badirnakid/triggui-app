// Las gemelas de la portada de la app. La app es una sola: public/index.html. Lo único que cambia entre adultos y Kids, y entre español e inglés, es lo que enseña la liga al compartirla
// (título, descripción e imagen): WhatsApp, Google y las redes lo leen antes de que la app abra, así que tiene que venir escrito en cada página. vercel.json sirve la que toca:
//   app.triggui.com → public/index.html · /kids/ → public/kids/index.html · /?lang=en → public/en/index.html · /kids/?lang=en → public/kids/en/index.html
// Correr después de cambiar public/index.html:  node scripts/gemelas.mjs      Solo comprobar (sale con 1 si alguna no va al día):  node scripts/gemelas.mjs --revisa
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
export const VISTAS = {
  es: { archivo: 'index.html', titulo: 'Triggui · Una señal para mejorar tu ánimo', corta: 'Una pregunta, un toque y un libro. Treinta segundos, gratis.',
    descripcion: 'Una pregunta, un toque y un libro para mejorar tu ánimo: cuatro palabras, cuatro frases y su tarjeta. Treinta segundos, gratis. También para niños.' },
  en: { archivo: 'en/index.html', titulo: 'Triggui · A signal to lift your mood', corta: 'One question, one tap and a book. Thirty seconds, free.',
    descripcion: 'One question, one tap and a book to lift your mood: four words, four lines and its card. Thirty seconds, free. Also for kids.' },
  'kids-es': { archivo: 'kids/index.html', titulo: 'Triggui Kids · Un cuento que abre un libro', corta: 'Una pregunta en voz alta, un toque y un cuento para leer con niños de 3 a 8 años.',
    descripcion: 'Una pregunta para hacerla en voz alta, un toque y un cuento para leer con niños de 3 a 8 años. Treinta segundos, gratis y sin anuncios.' },
  'kids-en': { archivo: 'kids/en/index.html', titulo: 'Triggui Kids · A story that opens a book', corta: 'A question to ask out loud, one tap and a story to read with kids from 3 to 8.',
    descripcion: 'A question to ask out loud, one tap and a story to read with kids from 3 to 8. Thirty seconds, free, with no ads.' }
};
export const imagen = (cual) => 'https://app.triggui.com/lunes/vista/' + cual + '.jpg';
const pone = (html, re, nuevo) => { const n = (html.match(new RegExp(re.source, 'g')) || []).length; if (n !== 1) throw new Error('En la portada, ' + re.source + ' sale ' + n + ' veces'); return html.replace(re, () => nuevo); };
/** La portada con la vista de una de las cuatro. Con la suya ('es'), public/index.html sale igual. */
export function gemela(html, cual) {
  const v = VISTAS[cual]; let h = html;
  h = pone(h, /<title>[^<]*<\/title>/, `<title>${v.titulo}</title>`);
  for (const [re, tag, texto] of [['meta name="description"', 'name="description"', v.descripcion], ['meta property="og:title"', 'property="og:title"', v.titulo], ['meta property="og:description"', 'property="og:description"', v.corta], ['meta property="og:image"', 'property="og:image"', imagen(cual)]])
    h = pone(h, new RegExp(`<${re} content="[^"]*">`), `<meta ${tag} content="${texto}">`);
  return h;
}
/** Las que no van al día con public/index.html: []. */
export function atrasadas() { const h = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'); return Object.entries(VISTAS).filter(([k, v]) => { const f = path.join(RAIZ, v.archivo); return !fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== gemela(h, k); }).map(([, v]) => 'public/' + v.archivo); }
export function escribe(html) { for (const [k, v] of Object.entries(VISTAS)) { const f = path.join(RAIZ, v.archivo); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, gemela(html, k)); } }
if (process.argv[1] && process.argv[1].endsWith('scripts/gemelas.mjs')) {
  if (process.argv.includes('--revisa')) { const mal = atrasadas(); console.log(mal.length ? '✘ No van al día (corre node scripts/gemelas.mjs): ' + mal.join(', ') : '✔ Las cuatro portadas de la app van al día'); process.exit(mal.length ? 1 : 0); }
  escribe(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8')); console.log('✔ Escritas:', Object.values(VISTAS).map((v) => 'public/' + v.archivo).join(', '));
}
