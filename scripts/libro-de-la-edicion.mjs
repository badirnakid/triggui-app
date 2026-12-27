/**
 * libro-de-la-edicion.mjs — 🎯 El libro de ESTA edición, nunca «el primero del catálogo» (C837).
 *
 * build-tarjeta-png.js y build-og-image.js dibujaban `contenido.libros[0]`. En una tanda, cada libro
 * se dibujaba con el texto del primero: el 6 de septiembre de 2026, 16 tarjetas Kids (y sus imágenes
 * para compartir, en español y en inglés) salieron con el texto de «Si le das una galletita a un ratón»
 * sobre la portada de otro libro. build-editions.py lo había arreglado en su V14 con find_libro_by_meta;
 * esta es su réplica exacta para los dibujos, con la misma regla y en el mismo orden:
 *   1. el `slug` (o el `id`) del libro es el slug de la edición;
 *   2. título y autor iguales (espacios normalizados, sin distinguir mayúsculas: el casefold de Python);
 *   3. solo el título: si hay uno, ese; si hay varios, el primero con `_edicion_numero`, y si ninguno
 *      lo tiene, el primero de ellos.
 * Sin coincidencia devuelve null y quien llama aborta: jamás se dibuja otro libro por descarte.
 */

// normalize() de find_libro_by_meta: re.sub(r"\s+", " ", str(s or "")).strip().casefold()
// Los espacios son los de str.isspace() de Python (no los de \s de JavaScript, que incluye U+FEFF y no U+0085);
// el casefold es toLowerCase() más lo que casefold pliega de más en textos latinos y griegos.
const ESPACIO = "[\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]";
const TRAMOS = new RegExp(ESPACIO + "+", "g");
const BORDES = new RegExp("^" + ESPACIO + "+|" + ESPACIO + "+$", "g");
const PLIEGUES = [["ß", "ss"], ["ſ", "s"], ["ς", "σ"], ["µ", "μ"], ["ŉ", "ʼn"],
  ["ﬀ", "ff"], ["ﬁ", "fi"], ["ﬂ", "fl"], ["ﬃ", "ffi"], ["ﬄ", "ffl"], ["ﬅ", "st"], ["ﬆ", "st"]];
export function plegar(s) {
  let t = String(s || "").replace(TRAMOS, " ").replace(BORDES, "").toLowerCase();
  for (const [de, a] of PLIEGUES) t = t.split(de).join(a);
  return t;
}

export function libroDeLaEdicion(libros, bookMeta) {
  const L = (Array.isArray(libros) ? libros : []).filter((l) => l && typeof l === "object");
  const m = bookMeta && typeof bookMeta === "object" ? bookMeta : {};
  const slug = String(m.slug || "").trim();
  const titulo = plegar(m.titulo);
  const autor = plegar(m.autor);

  if (slug) {
    for (const l of L) {
      if (l.slug && l.slug === slug) return l;
      if (l.id && l.id === slug) return l;
    }
  }
  if (titulo && autor) {
    for (const l of L) if (plegar(l.titulo) === titulo && plegar(l.autor) === autor) return l;
  }
  if (titulo) {
    const iguales = L.filter((l) => plegar(l.titulo) === titulo);
    if (iguales.length === 1) return iguales[0];
    if (iguales.length > 1) return iguales.find((l) => Number.isInteger(l._edicion_numero)) || iguales[0];
  }
  return null;
}

/** El libro con la edición del idioma que se dibuja (27 dic 2026). El que en México se vende traducido enseña esa edición en español; en inglés, la suya, que viene en
 *  `edicion_en`: su portada y sus colores. La misma regla que __edicionDelIdioma en la app. `__en` avisa que su portada se guarda aparte (portada-en.jpg). */
export function enSuEdicion(libro, lang = process.env.TRIGGUI_LANG) {
  const e = String(lang || "es").toLowerCase() === "en" && libro && libro.edicion_en;
  if (!e) return libro;
  const { style, ...suyo } = e, r = Object.assign({}, libro, suyo, { __en: true });
  for (const t of ["tarjeta", "tarjeta_base", "tarjeta_presentacion", "tarjeta_en", "tarjeta_base_en", "tarjeta_presentacion_en"]) if (r[t] && typeof r[t] === "object") r[t] = Object.assign({}, r[t], { style: Object.assign({}, r[t].style, style) });
  return r;
}

// Para los dos dibujos: el libro o un mensaje claro y salida 1.
export function libroOAbortar(contenido, bookMeta, ruta, que) {
  const libro = libroDeLaEdicion(contenido?.libros, bookMeta);
  if (!libro) {
    const quien = bookMeta?.titulo || bookMeta?.slug || "(sin título)";
    console.error(`❌ «${quien}» no está en ${ruta}: no dibujo ${que} con el texto de otro libro (C837).`);
    process.exit(1);
  }
  return libro;
}
