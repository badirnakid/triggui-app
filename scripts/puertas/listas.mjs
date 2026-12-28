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

// El resto del catálogo, repartido por ánimo (27 de diciembre de 2026, con «Abre tu libro»): salen cuando ya le tocaron los de arriba, para que cada día haya uno nuevo. Los escogí leyendo sus
// cuatro palabras y sus cuatro frases. Se nombran por su página o, si no tienen, por su título hecho clave. No están los que traen en el título una etiqueta, una enfermedad o un tema que pesa
// («Ansiedad», «El prozac de Séneca», «La inflamación de la mente», «La dieta del alma», «Eutanasia para vivir», «Las intermitencias de la muerte»), ni uno de un político («Think Big…»), ni «Networking
// For Introverts», por su portada: esos siguen en el dado y en lo escrito. La app los lleva; el WhatsApp, el correo y el sitio, no.
export const RESTO = {
  1: ['juntos-el-poder-de-la-conexion-humana', 'reducir-el-efecto-de-las-ondas-electromagneticas-facilmente', 'supercomunicadores', 'despertar-a-la-sabiduria-del-corazon', 'buda-una-guia-ilustrada', 'the-1-dad-book-be-the-best-dad-you-can-be-in-1-hour', 'amor-libertad-y-soledad', 'las-6-hormonas-que-van-a-revolucionar-tu-vida', 'el-monje-que-vendio-su-ferrari', 'evolucion-de-la-conciencia', 'wu-wei-la-via-del-no-actuar-o-como-seguir-el-ritmo-natural-de-la-vida', 'encuentro', 'el-mundo-exterior-no-existe', 'el-maestro-de-los-maestros', 'espejos-del-tiempo', 'piensa-como-un-monje', 'el-gran-nervio', 'ceo-human', 'escribir-desde-la-experiencia', 'las-casualidades-no-existen', 'las-siete-leyes-espirituales-del-exito', 'the-gifts-of-imperfection', 'los-dos-hemisferios-de-lucca', 'parafernalia', 'opcion-b', 'quien-eres-tu-y-que-haces-aqui', 'el-poder-del-pensamiento-alfa', 'lovemarks-the-future-beyond-brands', 'meditacion-con-colores', 'tengo-algo-que-contarte', '4-minutos-para-crecer', 'suficiente'],
  2: ['situated', 'a-random-walk-down-wall-street', '101-reflexiones-que-cambiaran-tu-forma-de-pensar', 'el-camino-del-director-experiencias-y-estrategias-en-direccion-empresarial', 'el-poder-de-la-concentracion-absoluta', 'el-paraiso-es-tu-casa', 'el-efecto-checklist', 'seis-sombreros-para-pensar', 'el-lecho-de-procusto', 'hit-refresh', 'el-poder-de-la-integridad', 'se-tu-propio-ceo', 'pitch-perfect-how-to-say-it-right-the-first-time-every-time', 'piensa-como-un-filosofo-griego', 'el-hombre-mas-inteligente-de-la-historia', 'unshakeable-your-financial-freedom-playbook', 'adaptarse-a-la-marea', 'que-te-sobre-dinero', 'el-tallador-del-diamante', 'hay-tiempo', 'el-sistema-clockwork', 'etica-para-amador', 'el-poder-de-los-habitos', 'el-valor-del-silencio', 'en-la-cabeza-de-steve-jobs-la-mente-detras-de-apple', 'la-vida-secreta-del-cerebro', 'amar-lo-que-es', 'el-viaje-al-poder-de-la-mente', 'la-lentitud-como-metodo', 'mindfulness-para-runners', 'habla-menos-actua-mas', 'metahumano', 'un-ano-para-cambiar-el-chip', 'psychonomics', 'simplify-how-the-best-businesses-in-the-world-succeed', 'una-nueva-tierra', 'como-la-vida-imita-al-ajedrez', 'como-ganarle-al-estres'],
  3: ['superintelligence', 'the-importance-of-being-little', '365-days-with-self-discipline', 'live-from-cupertino', 'el-secreto-de-la-negociacion-como-improvisar-acuerdos-en-un-mundo-caotico', 'lecciones-de-liderazgo-creativo', 'que-hace-alguien-como-tu-en-un-lugar-como-este', 'el-pensamiento-estrategico', 'detalles-importantes-163-formas-de-alcanzar-la-excelencia', 'hay-que-tener-mas-huevos-que-esperanza', 'maestria', 'bluefishing-the-art-of-making-things-happen', 'las-conferencias-de-edimburgo', 'esto-es-personal-como-aprovechar-el-poder-de-la-conexion-para-negociar-sin-miedo', 'the-pursuit-of-happyness', 'crea-una-guia-poco-ortodoxa-para-hacer-cosas-que-marquen-la-diferencia', '101-experiencias-de-filosofia-cotidiana', 'el-club-de-las-5-de-la-manana', 'tu-supercerebro', 'superpoderes-del-exito-para-gente-normal', 'las-leyes-del-exito', 'ruge-o-espera-a-ser-devorado', 'que-buen-consejo', 'pinceladas-de-100-lideres-empresariales', 'los-secretos-de-steve-jobs', 'designer-s-color-manual-the-complete-guide-to-color-theory-and-application', 'max-your-brain-the-complete-visual-programme', 'visual-intelligence-sharpen-your-perception-change-your-life', 'awakening-the-warrior-within-secrets-of-personal-safety-and-inner-security', 'contagioso', 'steve-jobs-la-biografia-ilustrada', 'superaprendizaje-transpersonal', 'einstein-his-life-and-universe', 'como-aprender-la-excelencia', 'dialogos-de-platon', 'diario-emprendedor', 'el-cuerpo-habla', 'rompe-con-tu-zona-de-confort-52-propuestas-para-tomar-las-riendas-de-tu-vida', 'nonzero', 'sapiens-de-animales-a-dioses', 'la-vaca', 'elon-musk', 'despierta-tu-heroe-interior-7-pasos-para-una-vida-de-exito-y-significado', 'el-pensamiento-practico', 'small-data-las-pequenas-pistas-que-revelan-grandes-tendencias', 'pequeno-cerdo-capitalista-inversiones', 'aprender-a-fluir', 'una-actitud-de-huevos', 'las-25-leyes-biblicas-para-el-exito', 'el-camino-al-exito', 'que-tan-alto-quiere-llegar', 'trabaja-duro-trabaja-con-astucia', 'la-ola-que-viene', 'conversaciones-de-fisica-con-mi-perro', 'the-only-book-you-will-ever-need-on-branding', 'guerra-de-titanes-apple-y-google-la-rivalidad-que-inicio-una-revolucion', 'the-creator-s-code-the-six-essential-skills-of-extraordinary-entrepreneurs', 'how-to-really-use-linkedin', 'crea-y-divaga', 'que-es-la-fisica-cuantica', 'the-meaning-revolution-the-power-of-transcendent-leadership', 'there-are-no-accidents-synchronicity-and-the-stories-of-our-lives', 'en-tu-unica-vida-de-que-no-te-quieres-perder', 'el-libro-de-los-5-anillos', 'beneath-the-surface', 'el-lider-que-no-tenia-cargo', 'can-t-hurt-me', 'el-arte-de-hacer-preguntas-el-metodo-socratico-para-triunfar-en-la-vida-y-en-los-negocios', 'suscritos', 'vendele-a-la-mente-no-a-la-gente']
};
// En inglés, los mismos, menos los que solo existen en español (o de los que no me consta su edición en inglés).
const SOLO_ES = new Set(['reducir-el-efecto-de-las-ondas-electromagneticas-facilmente', 'el-camino-del-director-experiencias-y-estrategias-en-direccion-empresarial', 'que-hace-alguien-como-tu-en-un-lugar-como-este', 'el-pensamiento-estrategico', 'despertar-a-la-sabiduria-del-corazon', 'hay-que-tener-mas-huevos-que-esperanza', 'el-paraiso-es-tu-casa', 'se-tu-propio-ceo', 'superpoderes-del-exito-para-gente-normal', 'ruge-o-espera-a-ser-devorado', 'evolucion-de-la-conciencia', 'adaptarse-a-la-marea', 'que-te-sobre-dinero', 'encuentro', 'pinceladas-de-100-lideres-empresariales', 'el-mundo-exterior-no-existe', 'superaprendizaje-transpersonal', 'diario-emprendedor', 'rompe-con-tu-zona-de-confort-52-propuestas-para-tomar-las-riendas-de-tu-vida', 'pequeno-cerdo-capitalista-inversiones', 'escribir-desde-la-experiencia', 'las-casualidades-no-existen', 'una-actitud-de-huevos', 'el-camino-al-exito', 'parafernalia', 'un-ano-para-cambiar-el-chip', 'quien-eres-tu-y-que-haces-aqui', 'el-poder-del-pensamiento-alfa', 'meditacion-con-colores', 'tengo-algo-que-contarte', 'en-tu-unica-vida-de-que-no-te-quieres-perder', '4-minutos-para-crecer', 'suficiente', 'como-ganarle-al-estres', 'vendele-a-la-mente-no-a-la-gente', 'mindfulness-para-runners', 'el-valor-del-silencio', 'el-gran-nervio', 'la-lentitud-como-metodo', 'el-viaje-al-poder-de-la-mente', 'antologia-poetica-para-ninos', 'tutu-maramba']);
const sinSolos = (r) => Object.fromEntries(Object.entries(r).map(([k, l]) => [k, l.filter((s) => !SOLO_ES.has(s))]));
export const RESTO_EN = sinSolos(RESTO);
// Los cuentos que faltaban. No están «Orejas de mariposa» (empieza por las burlas) ni los dos de Wilde que acaban tristes: siguen en el dado.
export const CUENTOS_RESTO = {
  1: ['la-sastreria-de-gloucester', 'blancanieves-y-los-siete-enanitos', 'antologia-poetica-para-ninos', 'la-bella-durmiente-original', 'la-familia-mumin', 'el-ruisenor-del-emperador', 'la-reina-de-las-nieves', 'el-arbol-generoso', 'ricitos-de-oro-y-los-tres-osos', 'las-mil-y-una-noches-para-ninos', 'heidi'],
  2: ['el-patito-feo', 'emil-de-lonneberga', 'el-pequeno-nicolas', 'la-hormiga-y-la-cigarra', 'pulgarcito', 'alicia-en-el-pais-de-las-maravillas', 'te-quiero-casi-siempre', 'junie-b-jones', 'la-gran-fabrica-de-las-palabras', 'los-tres-cerditos', 'el-cuervo-y-el-zorro', 'el-soldadito-de-plomo', 'horton-escucha-a-quien'],
  3: ['si-le-das-una-galletita-a-un-raton', 'cenicienta-original', 'cat-kid-comic-club', 'el-zorro-y-las-uvas', 'fantastico-sr-fox', 'fancy-nancy', 'lobos-en-las-paredes', 'karlsson-en-el-tejado', 'el-libro-de-la-selva', 'geronimo-stilton-aventuras', 'caperucita-roja', 'la-casa-del-arbol-magico', 'donde-el-camino-se-corta', 'ali-baba-y-los-cuarenta-ladrones', 'el-flautista-de-hamelin', 'el-sastrecillo-valiente', 'tutu-maramba']
};
export const CUENTOS_RESTO_EN = sinSolos(CUENTOS_RESTO);

/** Lo que se manda por WhatsApp y enseña el sitio, en español: el libro que hoy no tiene ninguna librería espera en la reserva (`tienda_compra`, que revisa el flujo 🛒 Tiendas; Badir, 27 de
 *  diciembre de 2026: «siempre mande a libros que sí hay»). Nadie sube de la reserva: ahí están los que traen el título en inglés. El Apps Script pide cuatro por ánimo: si quedaran menos, la
 *  lista de a mano se queda como está. */
export function porTienda(listas, reserva, libros) {
  if (!libros) return { libros: listas, reserva };
  const hay = ([s]) => { const b = libros.find((x) => x._slug === s); return !b || !b.tienda_compra || b.tienda_compra.tienda !== 'ninguna'; }, r = { libros: {}, reserva: {} };
  for (const a of Object.keys(listas)) { const si = listas[a].filter(hay), basta = si.length >= 4; r.libros[a] = basta ? si : listas[a]; r.reserva[a] = basta ? [...listas[a].filter((x) => !hay(x)), ...reserva[a]] : reserva[a]; }
  return r;
}
