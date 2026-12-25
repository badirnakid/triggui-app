// Arma public/puertas.json. Correr: node scripts/puertas/arma.mjs
import fs from 'node:fs'; import { PUERTAS } from './puertas.mjs';
// Libro y frase (0 a 3) para cada ánimo, escogidos a mano de las ediciones con página, melodía e inglés. Ningún título que le ponga una etiqueta a quien
// contesta (por eso no está «Ansiedad»): Triggui detona un momento, no diagnostica.
// La frase no repite la que ya trae la imagen del libro (frases_og).
// Primero los que están en español y tienen su página en Casa del Libro o Gandhi: de «Quiero el libro» al libro físico hay un paso.
const LIBROS = {
  1: [['carta-desde-japon', 0], ['el-gato-que-amaba-los-libros', 2], ['el-poder-del-ahora', 2], ['las-cuatro-puertas', 0], ['el-hombre-en-busca-de-sentido', 3], ['excelencia-interior', 3], ['tiende-tu-cama', 2]],
  2: [['esencialismo', 0], ['en-pocas-palabras', 2], ['el-obstaculo-es-el-camino', 1], ['12-reglas-para-vivir-un-antidoto-al-caos', 3], ['conciencia', 2]],
  3: [['el-alquimista', 0], ['principios', 1], ['la-ciencia-del-exito', 0], ['los-habitos-secretos-de-los-genios', 2], ['el-cisne-negro', 0], ['grit', 2], ['despertando-al-gigante-interior', 2], ['el-libro-de-elon', 2]]
};
// Los que siguen cuando a alguien ya le tocaron todos los de arriba.
const RESERVA = {
  1: [['ganbatte', 0], ['frida-para-apasionados', 2], ['why-we-sleep', 0], ['the-last-lecture', 2], ['natural-questions', 0]],
  2: [['las-leyes-de-la-simplicidad', 3], ['the-next-conversation', 1], ['goodbye-things', 1], ['the-5-resets', 3], ['don-t-believe-everything-you-think', 1], ['take-nothing-personally', 3], ['the-algorithm', 2]],
  3: [['rafa', 2], ['bruce-lee', 1], ['the-5-types-of-wealth', 2], ['a-thousand-brains', 0], ['what-we-owe-the-future', 3], ['words-that-work', 0], ['networking-for-introverts', 2], ['piensalo-otra-vez', 1]]
};
const j = { version: 1, nota: 'Las puertas del lunes por WhatsApp (C1030). La puerta cambia; el gesto no: un toque, un libro. 1 = poca energía, 2 = la cabeza revuelta, 3 = con ganas. La leen el Apps Script (qué mandar) y triggui.com/api/wa (qué contestar). La arma scripts/puertas/arma.mjs y la cuida experiments/whatsapp/prueba-whatsapp.js.',
  puertas: PUERTAS, calendario: [{ lunes: '2027-01-04', puerta: 'como-llegas', regalo: 'frase' }, { lunes: '2027-01-11', puerta: 'clima', regalo: 'melodia' }, { lunes: '2027-01-18', puerta: 'cabeza', regalo: 'reto' }, { lunes: '2027-01-25', puerta: 'cancion', regalo: 'frase' }],
  regalos: ['frase', 'melodia', 'reto'], libros: LIBROS, reserva: RESERVA };
fs.writeFileSync(process.argv[2] || new URL('../../public/puertas.json', import.meta.url), JSON.stringify(j, null, 1).replace(/\[\s+("[^\]]*?")\s+\]/g, (m) => m.replace(/\s*\n\s*/g, ' ').replace('[ ', '[').replace(' ]', ']')).replace(/\[\s+("[a-z0-9-]+"),\s+(\d)\s+\]/g, '[$1, $2]') + '\n');
