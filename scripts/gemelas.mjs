// Las gemelas de la portada de la app. La app es una sola: public/index.html. Lo único que cambia en la de Kids, public/kids/index.html, es lo que enseña la liga al compartirla (título,
// descripción, imagen y su dirección para Google): WhatsApp, Google y las redes lo leen antes de que la app abra, así que tiene que venir escrito en la página. Vercel sirve cada una por su carpeta.
// En inglés, app.triggui.com/?lang=en enseña la misma vista: lo que va después del «?» no cambia el archivo que Vercel entrega. Las páginas de cada libro sí tienen la suya en inglés (/t/<libro>/en/).
// Correr después de cambiar public/index.html:  node scripts/gemelas.mjs      Solo comprobar (sale con 1 si no va al día):  node scripts/gemelas.mjs --revisa
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
export const VISTAS = {
  es: { archivo: 'index.html', titulo: 'Triggui · Una señal para mejorar tu ánimo', corta: 'Un toque y se abre un libro. Treinta segundos, gratis.',
    descripcion: 'Un toque y se abre un libro para mejorar tu ánimo. Pasas sus páginas y al final sale la portada. Treinta segundos, gratis. También para niños.' },
  'kids-es': { archivo: 'kids/index.html', titulo: 'Triggui Kids · Un cuento que abre un libro', corta: 'Un toque y se abre un cuento para leer con niños de 3 a 8 años.',
    descripcion: 'Un toque y se abre un cuento para leer en voz alta con niños de 3 a 8 años. Al final sale la portada. Treinta segundos, gratis y sin anuncios.' }
};
export const imagen = (cual) => 'https://app.triggui.com/lunes/vista/' + cual + '.jpg';
const pone = (html, re, nuevo) => { const n = (html.match(new RegExp(re.source, 'g')) || []).length; if (n !== 1) throw new Error('En la portada, ' + re.source + ' sale ' + n + ' veces'); return html.replace(re, () => nuevo); };
/** La portada con su vista. Con la suya ('es'), public/index.html sale igual. */
export function gemela(html, cual) {
  const v = VISTAS[cual]; let h = html;
  h = pone(h, /<title>[^<]*<\/title>/, `<title>${v.titulo}</title>`);
  for (const [re, tag, texto] of [['meta name="description"', 'name="description"', v.descripcion], ['meta property="og:title"', 'property="og:title"', v.titulo], ['meta property="og:description"', 'property="og:description"', v.corta], ['meta property="og:image"', 'property="og:image"', imagen(cual)]])
    h = pone(h, new RegExp(`<${re} content="[^"]*">`), `<meta ${tag} content="${texto}">`);
  h = pone(h, /<meta name="theme-color" content="[^"]*">/, `<meta name="theme-color" content="${cual === 'kids-es' ? '#ffffff' : '#050507'}">`);   // la barra del teléfono, del color del cuarto: en Kids es blanco
  return pone(h, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="https://app.triggui.com/${v.archivo.replace('index.html', '')}">`);   // la app también contesta en triggui-app.vercel.app: para Google, la buena es esta
}
/** Las que no van al día con public/index.html: []. */
export function atrasadas() { const h = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'); return Object.entries(VISTAS).filter(([k, v]) => { const f = path.join(RAIZ, v.archivo); return !fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== gemela(h, k); }).map(([, v]) => 'public/' + v.archivo); }
export function escribe(html) { for (const [k, v] of Object.entries(VISTAS)) { const f = path.join(RAIZ, v.archivo); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, gemela(html, k)); } }
if (process.argv[1] && process.argv[1].endsWith('scripts/gemelas.mjs')) {
  if (process.argv.includes('--revisa')) { const mal = atrasadas(); console.log(mal.length ? '✘ No van al día (corre node scripts/gemelas.mjs): ' + mal.join(', ') : '✔ Las dos portadas de la app van al día'); process.exit(mal.length ? 1 : 0); }
  escribe(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8')); console.log('✔ Escritas:', Object.values(VISTAS).map((v) => 'public/' + v.archivo).join(', '));
}
