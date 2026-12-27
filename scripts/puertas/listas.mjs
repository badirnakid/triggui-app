// Las listas de libros de la pregunta de la semana, escogidas a mano para cada ánimo: 1 poca energía, 2 la cabeza revuelta, 3 con ganas. La app las lleva como están aquí (app.mjs) y en el
// momento pone primero los que se consiguen; public/puertas.json, la del WhatsApp y el sitio (arma.mjs), las lleva ya acomodadas con porTienda().
// Los libros de cada ánimo: [libro, frase del texto (0 a 3 de sus `frases`), frase de la imagen]. La de la imagen es lo primero que se lee, así que tiene que
// levantar: si la que ya trae su imagen para compartir no va con ese ánimo, se dice cuál otra de las suyas («og2» = frases_og[2], «f3» = frases[3]) y
// libros.mjs la dibuja. Las dos frases dicen cosas distintas. Ningún título le pone una etiqueta a quien contesta (por eso no está «Ansiedad»):
// Triggui detona un momento, no diagnostica.
// Desde el 26 de diciembre de 2026, los que traían los textos del motor de antes llevan los suyos, escritos a mano en los dos idiomas (`_textos_a_mano`): su frase 0 abre y su imagen es la de su
// página. Salieron de las listas «Take Nothing Personally», que ninguna fuente encuentra (B230), y «Networking For Introverts», que lleva la portada de otro libro de su autora.
// Primero los que están en español y tienen su página en Casa del Libro o Gandhi: de «Quiero el libro» al libro físico hay un paso.
export const LIBROS = {
  1: [['carta-desde-japon', 0], ['el-gato-que-amaba-los-libros', 0], ['el-poder-del-ahora', 0], ['las-cuatro-puertas', 2], ['el-hombre-en-busca-de-sentido', 3, 'og3'], ['excelencia-interior', 0], ['tiende-tu-cama', 2]],
  2: [['esencialismo', 2], ['en-pocas-palabras', 3, 'f2'], ['el-obstaculo-es-el-camino', 0], ['12-reglas-para-vivir-un-antidoto-al-caos', 3, 'og3'], ['conciencia', 0]],
  3: [['el-alquimista', 0], ['principios', 1, 'og3'], ['la-ciencia-del-exito', 0], ['los-habitos-secretos-de-los-genios', 2, 'og3'], ['el-cisne-negro', 0], ['grit', 0], ['despertando-al-gigante-interior', 0], ['el-libro-de-elon', 0]]
};
// Los que siguen cuando a alguien ya le tocaron todos los de arriba.
export const RESERVA = {
  1: [['ganbatte', 0], ['frida-para-apasionados', 0], ['why-we-sleep', 0], ['the-last-lecture', 0], ['natural-questions', 0]],
  2: [['las-leyes-de-la-simplicidad', 0], ['the-next-conversation', 0], ['goodbye-things', 0], ['the-5-resets', 0], ['don-t-believe-everything-you-think', 0], ['the-algorithm', 0], ['too-soon-old-to-late-smart', 0]],
  3: [['rafa', 0], ['bruce-lee', 0], ['the-5-types-of-wealth', 0], ['a-thousand-brains', 0], ['what-we-owe-the-future', 0], ['words-that-work', 0], ['piensalo-otra-vez', 0]]
};
// En inglés, sus propias listas: las frases del catálogo no son la traducción una de otra, así que aquí se escogen otra vez, leídas en inglés. No están los que
// no tienen edición en inglés («Las cuatro puertas», «Frida para apasionados»). El segundo número es de `frases_en`; «og2», de `frases_og_en`, y «f3», de `frases_en`.
export const LIBROS_EN = {
  1: [['carta-desde-japon', 0], ['el-gato-que-amaba-los-libros', 0], ['el-poder-del-ahora', 0], ['tiende-tu-cama', 2], ['the-last-lecture', 0], ['excelencia-interior', 0]],
  2: [['esencialismo', 2, 'og2'], ['en-pocas-palabras', 3], ['el-obstaculo-es-el-camino', 0], ['12-reglas-para-vivir-un-antidoto-al-caos', 3, 'og2'], ['conciencia', 0], ['goodbye-things', 0], ['the-next-conversation', 0]],
  3: [['el-alquimista', 0], ['principios', 0, 'og3'], ['la-ciencia-del-exito', 0], ['los-habitos-secretos-de-los-genios', 2], ['el-libro-de-elon', 0], ['el-cisne-negro', 3], ['grit', 0], ['a-thousand-brains', 0], ['words-that-work', 0]]
};
export const RESERVA_EN = {
  1: [['why-we-sleep', 0], ['ganbatte', 0], ['el-hombre-en-busca-de-sentido', 3, 'og0'], ['natural-questions', 0]],
  2: [['the-5-resets', 0], ['don-t-believe-everything-you-think', 0], ['las-leyes-de-la-simplicidad', 0], ['the-algorithm', 0], ['too-soon-old-to-late-smart', 0]],
  3: [['despertando-al-gigante-interior', 0], ['what-we-owe-the-future', 0], ['the-5-types-of-wealth', 0], ['rafa', 0], ['bruce-lee', 0], ['piensalo-otra-vez', 0]]
};
// Los cuentos de Kids, de 3 a 8 años, escogidos para cada ánimo y con textos escritos para leerse en voz alta (26 de diciembre de 2026; `_textos_a_mano` en el catálogo).
// Todos tienen su página en kids/t/ y su portada de verdad. Los primeros están a la venta en Casa del Libro o en Gandhi (visto el 26 de diciembre de 2026); en la reserva, casi todos los que hoy no. El número es de sus `frases`. Su imagen es la de su página.
export const CUENTOS = {
  1: [['a-que-sabe-la-luna', 2], ['buenas-noches-luna', 3], ['adivina-cuanto-te-quiero', 3], ['frederick', 0], ['corduroy-el-osito', 3], ['la-pequena-locomotora-que-si-pudo', 3], ['el-pajaro-del-alma-1-edicion', 3]],
  2: [['el-monstruo-de-colores', 0], ['donde-viven-los-monstruos', 3], ['el-gato-ensombrerado', 0], ['olivia', 0], ['cuentos-de-la-selva', 1], ['el-principito', 0]],
  3: [['el-grufalo', 1], ['clifford-el-gran-perro-rojo', 0], ['la-pequena-oruga-glotona', 0], ['charlie-y-la-fabrica-de-chocolate', 0], ['peter-pan', 0], ['matilda', 0], ['el-gato-con-botas', 0]]
};
export const CUENTOS_RESERVA = {
  1: [['el-viento-en-los-sauces', 0], ['el-osito-polar', 0]],
  2: [['nadarin', 3], ['una-jirafa-y-media', 3], ['jorge-el-curioso', 0], ['el-reino-del-reves', 0]],
  3: [['james-y-el-melocoton-gigante', 2], ['pippi-calzaslargas', 0]]
};
// En inglés no está «El reino del revés», que no tiene edición en inglés, y de «¿A qué sabe la luna?» sale otra de sus frases.
export const CUENTOS_EN = { ...CUENTOS, 1: [['a-que-sabe-la-luna', 3], ...CUENTOS[1].slice(1)] };
export const CUENTOS_RESERVA_EN = { ...CUENTOS_RESERVA, 2: CUENTOS_RESERVA[2].filter((x) => x[0] !== 'el-reino-del-reves') };

/** Lo que se manda por WhatsApp y enseña el sitio, en español: el libro que hoy no tiene ninguna librería espera en la reserva (`tienda_compra`, que revisa el flujo 🛒 Tiendas; Badir, 27 de
 *  diciembre de 2026: «siempre mande a libros que sí hay»). Nadie sube de la reserva: ahí están los que traen el título en inglés. El Apps Script pide cuatro por ánimo: si quedaran menos, la
 *  lista de a mano se queda como está. */
export function porTienda(listas, reserva, libros) {
  if (!libros) return { libros: listas, reserva };
  const hay = ([s]) => { const b = libros.find((x) => x._slug === s); return !b || !b.tienda_compra || b.tienda_compra.tienda !== 'ninguna'; }, r = { libros: {}, reserva: {} };
  for (const a of Object.keys(listas)) { const si = listas[a].filter(hay), basta = si.length >= 4; r.libros[a] = basta ? si : listas[a]; r.reserva[a] = basta ? [...listas[a].filter((x) => !hay(x)), ...reserva[a]] : reserva[a]; }
  return r;
}
