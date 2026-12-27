// Arma public/puertas.json (la leen el Apps Script, el robot de WhatsApp y la app) y public/puertas-sitio.json, puertas-sitio-en.json, puertas-sitio-kids.json y
// puertas-sitio-kids-en.json (la portada y la página de Kids de triggui.com en cada idioma: las preguntas y, de cada libro de las listas principales, su título, su
// autor, su frase y su imagen, como los manda el robot). Correr, con triggui-content al lado (o CATALOGO=<contenido_manual.json> CATALOGO_KIDS=<contenido_kids.json>):
//   node scripts/puertas/arma.mjs [otra carpeta de salida]      y después node scripts/puertas/app.mjs (y scripts/puertas/imagenes.mjs correo, si cambió un texto)
import fs from 'node:fs'; import { PUERTAS } from './puertas.mjs'; import { C, tinta } from './bloques.mjs'; import { KIDS, CK, TINTA_K } from './kids.mjs';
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
// En inglés, sus propias listas: las frases del catálogo no son la traducción una de otra, así que aquí se escogen otra vez, leídas en inglés. No están los que
// no tienen edición en inglés («Las cuatro puertas», «Frida para apasionados»), los que en inglés dicen otra cosa que su ánimo («Excelencia interior», «Las leyes
// de la simplicidad», «Bruce Lee») ni los cuatro cuyo título en inglés está mal en el catálogo y se corrige en C1043 («En pocas palabras», «Los hábitos secretos
// de los genios», «Natural Questions» y «El libro de Elon»). El segundo número es de `frases_en`; «og2», de `frases_og_en`, y «f3», de `frases_en`.
const LIBROS_EN = {
  1: [['carta-desde-japon', 0, 'og3'], ['el-gato-que-amaba-los-libros', 0], ['el-poder-del-ahora', 1], ['tiende-tu-cama', 2], ['the-last-lecture', 0]],
  2: [['esencialismo', 2, 'og2'], ['el-obstaculo-es-el-camino', 1, 'og0'], ['12-reglas-para-vivir-un-antidoto-al-caos', 3, 'og2'], ['conciencia', 2], ['goodbye-things', 3], ['the-next-conversation', 0, 'og0']],
  3: [['el-alquimista', 0], ['principios', 0, 'og3'], ['la-ciencia-del-exito', 0], ['el-cisne-negro', 3], ['grit', 3], ['a-thousand-brains', 0], ['words-that-work', 0]]
};
const RESERVA_EN = {
  1: [['why-we-sleep', 2, 'f3'], ['ganbatte', 0, 'og3'], ['el-hombre-en-busca-de-sentido', 3, 'og0']],
  2: [['the-5-resets', 0], ['don-t-believe-everything-you-think', 1, 'og3'], ['take-nothing-personally', 0, 'f3'], ['the-algorithm', 2, 'og2']],
  3: [['despertando-al-gigante-interior', 3], ['what-we-owe-the-future', 0, 'og3'], ['the-5-types-of-wealth', 3, 'og2'], ['rafa', 2, 'og0'], ['networking-for-introverts', 0], ['piensalo-otra-vez', 3]]
};
// Los cuentos de Kids, de 3 a 8 años, escogidos para cada ánimo y con textos escritos para leerse en voz alta (26 de diciembre de 2026; `_textos_a_mano` en el catálogo).
// Todos tienen su página en kids/t/ y se consiguen en México; ninguno enseña la portada de una edición en otro idioma. El número es de sus `frases`. Su imagen es la de su página.
const CUENTOS = {
  1: [['a-que-sabe-la-luna', 2], ['buenas-noches-luna', 3], ['adivina-cuanto-te-quiero', 3], ['frederick', 0], ['el-osito-polar', 0], ['corduroy-el-osito', 3]],
  2: [['el-monstruo-de-colores', 0], ['donde-viven-los-monstruos', 3], ['una-jirafa-y-media', 3], ['nadarin', 3], ['jorge-el-curioso', 0], ['el-gato-ensombrerado', 0]],
  3: [['el-grufalo', 1], ['pippi-calzaslargas', 0], ['la-casa-del-arbol-magico', 0], ['clifford-el-gran-perro-rojo', 0], ['la-pequena-oruga-glotona', 0], ['charlie-y-la-fabrica-de-chocolate', 0]]
};
const CUENTOS_RESERVA = {
  1: [['el-pajaro-del-alma-1-edicion', 3], ['el-viento-en-los-sauces', 0], ['la-pequena-locomotora-que-si-pudo', 3], ['el-principito', 0]],
  2: [['olivia', 0], ['el-reino-del-reves', 0], ['cuentos-de-la-selva', 1]],
  3: [['peter-pan', 0], ['el-gato-con-botas', 0], ['matilda', 0], ['james-y-el-melocoton-gigante', 2]]
};
// En inglés no están «El reino del revés», que no tiene edición en inglés, ni «Cuentos de la selva», que en el catálogo no trae la suya.
const CUENTOS_EN = {
  1: [['a-que-sabe-la-luna', 3], ['buenas-noches-luna', 3], ['adivina-cuanto-te-quiero', 3], ['frederick', 0], ['el-osito-polar', 0], ['corduroy-el-osito', 3]],
  2: CUENTOS[2],
  3: CUENTOS[3]
};
const CUENTOS_RESERVA_EN = { 1: CUENTOS_RESERVA[1], 2: [['olivia', 0]], 3: CUENTOS_RESERVA[3] };
const deKids = (k) => ({ ...KIDS[k], tonos: CK[k].map((c) => [c, c, TINTA_K]) });
const j = { version: 1, nota: 'Las puertas del lunes por WhatsApp (C1030). La puerta cambia; el gesto no: un toque, un libro. 1 = poca energía, 2 = la cabeza revuelta, 3 = con ganas. La leen el Apps Script (qué mandar) y triggui.com/api/wa (qué contestar). La arma scripts/puertas/arma.mjs y la cuida experiments/whatsapp/prueba-whatsapp.js.',
  puertas: Object.fromEntries(Object.entries(PUERTAS).map(([k, p]) => [k, { ...p, tonos: C[k].map((t) => [t[0], t[1], tinta(t)]), kids: deKids(k) }])), calendario: [{ lunes: '2026-12-28', puerta: 'como-llegas', regalo: 'frase' }, { lunes: '2027-01-04', puerta: 'clima', regalo: 'melodia' }, { lunes: '2027-01-11', puerta: 'cabeza', regalo: 'reto' }, { lunes: '2027-01-18', puerta: 'cancion', regalo: 'frase' }],
  regalos: ['frase', 'melodia', 'reto'], libros: LIBROS, reserva: RESERVA, en: { libros: LIBROS_EN, reserva: RESERVA_EN },
  kids: { libros: CUENTOS, reserva: CUENTOS_RESERVA, en: { libros: CUENTOS_EN, reserva: CUENTOS_RESERVA_EN } } };
const SALE = process.argv[2] ? process.argv[2].replace(/\/?$/, '/') : new URL('../../public/', import.meta.url).pathname;
fs.writeFileSync(SALE + 'puertas.json', JSON.stringify(j, null, 1).replace(/\[\s+("[^\]]*?")\s+\]/g, (m) => m.replace(/\s*\n\s*/g, ' ').replace('[ ', '[').replace(' ]', ']')).replace(/\[\s+("[a-z0-9-]+"),\s+(\d)(?:,\s+("[a-z0-9]+"))?\s+\]/g, (m, x, n, d) => '[' + x + ', ' + n + (d ? ', ' + d : '') + ']') + '\n');
const CATALOGO = [process.env.CATALOGO, new URL('../../../triggui-content/contenido_manual.json', import.meta.url).pathname, '/home/claude/triggui-content/contenido_manual.json'].filter(Boolean).find((f) => fs.existsSync(f));
const CATALOGO_KIDS = [process.env.CATALOGO_KIDS, CATALOGO && CATALOGO.replace(/[^/]+$/, 'contenido_kids.json')].filter(Boolean).find((f) => fs.existsSync(f));
if (!CATALOGO || !CATALOGO_KIDS) console.log('⚠️ sin triggui-content al lado: los cuatro puertas-sitio no se rehicieron'); else {
  const L = [CATALOGO, CATALOGO_KIDS].map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).libros);
  // Los cuatro archivos tienen la misma forma: el sitio lee el suyo con el mismo código.
  const deCada = (en, kids) => {
    const ficha = ([s, f, d]) => { const b = L[kids ? 1 : 0].find((x) => x._slug === s), frases = (b && (en ? b.frases_en : b.frases)) || [], titulo = b && (en ? b.titulo_en : b.titulo); if (!frases[f] || !titulo) throw new Error('No está en el catálogo: ' + s); return [s, titulo, b.autor, frases[f], d ? 'lunes/libros/' + (en ? 'en/' : '') + s + '.jpg' : (kids ? 'kids/' : '') + 't/' + s + (en ? '/og_en.jpg' : '/og.jpg')]; };
    const sitio = { version: 1, nota: 'La pregunta de la semana para ' + (kids ? 'triggui.com/kids' : 'la portada de triggui.com') + (en ? ' en inglés' : '') + '. La arma scripts/puertas/arma.mjs.', calendario: j.calendario.map(({ lunes, puerta }) => ({ lunes, puerta })),
      puertas: Object.fromEntries(Object.entries(kids ? KIDS : PUERTAS).map(([k, p]) => { const x = en ? p.en : p; return [k, [x.pregunta, x.toques, x.ecos]]; })), libros: Object.fromEntries(Object.entries(kids ? (en ? CUENTOS_EN : CUENTOS) : en ? LIBROS_EN : LIBROS).map(([a, l]) => [a, l.map(ficha)])) };
    fs.writeFileSync(SALE + 'puertas-sitio' + (kids ? '-kids' : '') + (en ? '-en' : '') + '.json', JSON.stringify(sitio).replace(/,"(calendario|puertas|libros)"/g, ',\n"$1"') + '\n');
  };
  for (const kids of [false, true]) for (const en of [false, true]) deCada(en, kids);
}
