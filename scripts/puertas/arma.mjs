// Arma public/puertas.json. Correr: node scripts/puertas/arma.mjs
import fs from 'node:fs'; import { PUERTAS } from './puertas.mjs';
// Los libros de cada ánimo: [libro, frase del texto (0 a 3 de sus `frases`), frase de la imagen]. La de la imagen es lo primero que se lee, así que tiene que
// levantar: si la que ya trae su imagen para compartir no va con ese ánimo, se dice cuál otra de las suyas («og2» = frases_og[2], «f3» = frases[3]) y
// libros.mjs la dibuja. Las dos frases dicen cosas distintas. Ningún título le pone una etiqueta a quien contesta (por eso no está «Ansiedad»):
// Triggui detona un momento, no diagnostica.
// Primero los que están en español y tienen su página en Casa del Libro o Gandhi: de «Quiero el libro» al libro físico hay un paso.
const LIBROS = {
  1: [['carta-desde-japon', 0], ['el-gato-que-amaba-los-libros', 0], ['el-poder-del-ahora', 2, 'og2'], ['las-cuatro-puertas', 2], ['el-hombre-en-busca-de-sentido', 3, 'og3'], ['excelencia-interior', 2, 'f3'], ['tiende-tu-cama', 2]],
  2: [['esencialismo', 2], ['en-pocas-palabras', 3, 'f2'], ['el-obstaculo-es-el-camino', 1, 'og0'], ['12-reglas-para-vivir-un-antidoto-al-caos', 3, 'og3'], ['conciencia', 2]],
  3: [['el-alquimista', 0], ['principios', 1, 'og3'], ['la-ciencia-del-exito', 0], ['los-habitos-secretos-de-los-genios', 2, 'og3'], ['el-cisne-negro', 0], ['grit', 2, 'og2'], ['despertando-al-gigante-interior', 2], ['el-libro-de-elon', 2]]
};
// Los que siguen cuando a alguien ya le tocaron todos los de arriba.
const RESERVA = {
  1: [['ganbatte', 3], ['frida-para-apasionados', 2], ['why-we-sleep', 3], ['the-last-lecture', 2], ['natural-questions', 0]],
  2: [['las-leyes-de-la-simplicidad', 3], ['the-next-conversation', 1, 'og0'], ['goodbye-things', 1], ['the-5-resets', 0], ['don-t-believe-everything-you-think', 1], ['take-nothing-personally', 3, 'og2'], ['the-algorithm', 2, 'og2']],
  3: [['rafa', 2, 'og0'], ['bruce-lee', 1, 'og3'], ['the-5-types-of-wealth', 2], ['a-thousand-brains', 0], ['what-we-owe-the-future', 3, 'og3'], ['words-that-work', 0], ['networking-for-introverts', 2], ['piensalo-otra-vez', 1, 'og2']]
};
const j = { version: 1, nota: 'Las puertas del lunes por WhatsApp (C1030). La puerta cambia; el gesto no: un toque, un libro. 1 = poca energía, 2 = la cabeza revuelta, 3 = con ganas. La leen el Apps Script (qué mandar) y triggui.com/api/wa (qué contestar). La arma scripts/puertas/arma.mjs y la cuida experiments/whatsapp/prueba-whatsapp.js.',
  puertas: PUERTAS, calendario: [{ lunes: '2027-01-04', puerta: 'como-llegas', regalo: 'frase' }, { lunes: '2027-01-11', puerta: 'clima', regalo: 'melodia' }, { lunes: '2027-01-18', puerta: 'cabeza', regalo: 'reto' }, { lunes: '2027-01-25', puerta: 'cancion', regalo: 'frase' }],
  regalos: ['frase', 'melodia', 'reto'], libros: LIBROS, reserva: RESERVA };
fs.writeFileSync(process.argv[2] || new URL('../../public/puertas.json', import.meta.url), JSON.stringify(j, null, 1).replace(/\[\s+("[^\]]*?")\s+\]/g, (m) => m.replace(/\s*\n\s*/g, ' ').replace('[ ', '[').replace(' ]', ']')).replace(/\[\s+("[a-z0-9-]+"),\s+(\d)(?:,\s+("[a-z0-9]+"))?\s+\]/g, (m, x, n, d) => '[' + x + ', ' + n + (d ? ', ' + d : '') + ']') + '\n');
