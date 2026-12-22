#!/usr/bin/env node
/* 💬 Los botones de WhatsApp de los libros que vienen (22 de diciembre de 2026, encargo de Badir de las 7:23).
 *
 * El mensaje de la semana lleva botones con palabras de ESE libro: «¿Qué nos acerca?», «¿Cómo suena un abrazo?». Meta tiene que
 * aprobar esas palabras antes (hasta 24 horas), así que se escriben con días de anticipación: cada vez que un libro sale de su
 * lista, este guion prepara los DOS siguientes de lista-adultos.txt y de lista-kids.txt y los guarda en public/botones-wa.json
 * (app.triggui.com/botones-wa.json). De ahí los toma waPrepararLibros (Apps Script), que los manda a Meta. Si algo falla, el lunes
 * salen los botones de siempre: nada se detiene.
 *
 * Uso: node scripts/botones-wa.mjs [--raiz .] [--cuantos 2]     Sin llave de IA no escribe nada y sale en verde, con aviso.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const DIAS_QUE_SE_GUARDAN = 60;
const ACCIONES = { adultos: ["tarjeta", "melodia", "video"], kids: ["tarjeta", "melodia"] };
const LISTAS = { adultos: "lista-adultos.txt", kids: "lista-kids.txt" };

/** El mismo slug que pone el horno (build-contenido-nucleus.js). */
export const slug = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").substring(0, 60);

/** «Título | Autor» de cada línea útil, en orden, sin la marca «!» de los forzados. */
export function lineas(texto) {
  return String(texto || "").replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
    .map((l) => { const [titulo, autor] = l.replace(/^!\s*/, "").split("|").map((x) => x.trim()); return { titulo, autor: autor || "" }; }).filter((l) => l.titulo);
}

/** Por qué unos botones no sirven (vacío: sirven). Las reglas de Meta y las de la voz de Triggui. */
export function defectos(cat, ficha) {
  const d = [];
  for (const idioma of ["es", "en"]) {
    const f = (ficha && ficha[idioma]) || {};
    if (!String(f.titulo || "").trim()) d.push(idioma + ": falta el título");
    const textos = ACCIONES[cat].map((a) => String(f[a] || "").trim());
    textos.forEach((t, i) => {
      const donde = idioma + "." + ACCIONES[cat][i] + " («" + t + "»)";
      if (t.length < 3) d.push(donde + ": falta");
      if (t.length > 25) d.push(donde + ": tiene " + t.length + " caracteres y caben 25");
      if (/\p{Extended_Pictographic}/u.test(t)) d.push(donde + ": sin emojis");
      if (/[{}*_~`"«»—–]|https?:|\n/.test(t)) d.push(donde + ": sin comillas, rayas, asteriscos ni ligas");
      if (/\b(usted|ustedes)\b/i.test(t)) d.push(donde + ": de tú, nunca de usted");
      if (/\b(tarjeta|card)\b/i.test(t) && i !== 0) d.push(donde + ": solo el primero puede decir tarjeta");
    });
    if (new Set(textos.map((t) => t.toLowerCase())).size !== textos.length) d.push(idioma + ": hay dos botones iguales");
  }
  return d;
}

const REGLAS = (cat) => `Escribes los botones de un mensaje de WhatsApp de Triggui. Triggui manda cada semana un libro para mejorar el ánimo y dar ganas de abrirlo en papel. El mensaje trae el libro y sus botones:
- tarjeta: manda un texto corto con una idea del libro, en la voz del autor.
- melodia: manda 30 segundos de música que acompañan al libro.${cat === "kids" ? "" : "\n- video: manda un video corto que acompaña al libro."}

Reglas:
1. Cada botón es algo que LA PERSONA le dice a Triggui: al tocarlo se queda escrito en su chat como si ella lo hubiera escrito. En primera persona o como pregunta. Nada que le dé pena dejar escrito: ni tristezas, ni culpas, ni defectos suyos.
2. Tiene que salir de ESTE libro: un lugar, un personaje, una imagen o una pregunta que solo sea de él. Si el mismo botón sirve para otro libro, está mal.
3. Todavía no se escriben la tarjeta, la melodía ni el video. No prometas una escena, un dato o una persona que quizá no salga.
4. No cuentes el final ni una sorpresa del libro.
5. Máximo 25 caracteres, contando espacios y signos. Cuéntalos. Sin emojis, comillas ni rayas.
6. tarjeta da ganas de saber; melodia da ganas de oír (habla de sonido)${cat === "kids" ? "" : "; video da ganas de ver"}.
7. ${cat === "kids" ? "Hablan un papá o una mamá con sus niños de 3 a 8 años, en plural o como preguntaría un niño." : "Habla un adulto curioso, con calidez y sin solemnidad."}
8. Español de México, siempre de tú, nunca de usted. El inglés no es traducción literal: lo que se diría en inglés, con las mismas reglas.
9. titulo: el título del libro en cada idioma, sin subtítulo. En inglés, el título con que se publica en inglés.

Ejemplos que sí:
${cat === "kids"
    ? '- El patito feo: tarjeta «¿Qué le pasó al patito?», melodia «¿Cómo suena el lago?». En inglés: «Where is the duckling?», «How does a lake sound?».\n- El viento en los sauces: tarjeta «¿Quién vive en el río?», melodia «¿Cómo suena el río?». En inglés: «Who lives by the river?», «Let us hear the river».'
    : '- El Alquimista: tarjeta «Quiero mi señal», melodia «¿A qué suena el desierto?», video «Quiero ver ese viaje». En inglés: «I want my sign», «How does a desert sound?», «Show me that journey».\n- Juntos (Vivek Murthy, sobre la conexión humana): tarjeta «¿Qué nos acerca?», melodia «¿Cómo suena un abrazo?», video «Quiero verlo de cerca». En inglés: «What brings us closer?», «How does a hug sound?», «Show it to me up close».'}`;

const ESQUEMA = (cat) => {
  const idioma = { type: "object", additionalProperties: false, required: ["titulo", ...ACCIONES[cat]], properties: Object.fromEntries(["titulo", ...ACCIONES[cat]].map((k) => [k, { type: "string" }])) };
  return { type: "json_schema", json_schema: { name: "botones", strict: true, schema: { type: "object", additionalProperties: false, required: ["es", "en"], properties: { es: idioma, en: idioma } } } };
};

/** Pide los botones de un libro; si algo no cumple, lo dice y pide otra vez. null si no se pudo. */
export async function escribir(IA, cat, libro) {
  const mensajes = [{ role: "system", content: REGLAS(cat) }, { role: "user", content: JSON.stringify({ libro: libro.titulo, autor: libro.autor }) }];
  for (let intento = 0; intento < 3; intento++) {
    let ficha = null, crudo = "";
    try {
      const r = await IA.chatCompat({ model: "grande", messages: mensajes, response_format: ESQUEMA(cat) });
      crudo = (await r.json()).choices[0].message.content;
      ficha = JSON.parse(crudo);
    } catch (e) { console.error("  ⚠️ " + libro.titulo + ": " + String((e && e.message) || e).slice(0, 120)); continue; }
    const mal = defectos(cat, ficha);
    if (!mal.length) return ficha;
    console.log("  ↻ " + libro.titulo + ": " + mal.join("; "));
    mensajes.push({ role: "assistant", content: crudo }, { role: "user", content: "Corrige solo esto y regresa todo completo: " + mal.join("; ") });
  }
  return null;
}

export async function preparar({ raiz, cuantos, IA, hoy }) {
  const archivo = path.join(raiz, "public", "botones-wa.json");
  const datos = JSON.parse(fs.readFileSync(archivo, "utf8"));
  const antes = JSON.stringify(datos);
  const r = { nuevas: [], yaEstaban: [], sinEscribir: [], quitadas: [] };
  for (const cat of ["adultos", "kids"]) {
    datos[cat] = datos[cat] || {};
    for (const [k, f] of Object.entries(datos[cat])) {   // las de libros que ya salieron se quitan; Meta deja tener 250 plantillas
      const dias = (Date.parse(hoy + "T12:00:00Z") - Date.parse((f.fecha || "2000-01-01") + "T12:00:00Z")) / 86400000;
      if (dias > DIAS_QUE_SE_GUARDAN) { delete datos[cat][k]; r.quitadas.push(k); }
    }
    for (const libro of lineas(fs.readFileSync(path.join(raiz, LISTAS[cat]), "utf8")).slice(0, cuantos)) {
      const k = slug(libro.titulo);
      if (datos[cat][k]) { r.yaEstaban.push(k); continue; }
      const ficha = IA ? await escribir(IA, cat, libro) : null;
      if (!ficha) { r.sinEscribir.push(k); continue; }
      const recorta = (f) => Object.fromEntries(["titulo", ...ACCIONES[cat]].map((a) => [a, String(f[a]).trim()]));
      datos[cat][k] = { titulo: libro.titulo, autor: libro.autor, fecha: hoy, es: recorta(ficha.es), en: recorta(ficha.en) };
      r.nuevas.push(k);
    }
  }
  if (JSON.stringify(datos) !== antes) fs.writeFileSync(archivo, JSON.stringify(datos, null, 1) + "\n");
  return r;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  const raiz = path.resolve(arg("--raiz", "."));
  const lib = createRequire(import.meta.url)("../ia/ia.cjs");
  if (!lib.hayLlave()) console.log("::warning::Sin " + lib.nombreLlave() + ": no escribo botones; el lunes salen los de siempre.");
  const r = await preparar({ raiz, cuantos: Number(arg("--cuantos", 2)), IA: lib.hayLlave() ? lib : null, hoy: new Date(Date.now() - 6 * 3600000).toISOString().slice(0, 10) });
  console.log("nuevas: " + (r.nuevas.join(", ") || "ninguna") + " · ya estaban: " + (r.yaEstaban.join(", ") || "ninguna") +
    (r.sinEscribir.length ? " · sin escribir: " + r.sinEscribir.join(", ") : "") + (r.quitadas.length ? " · quitadas: " + r.quitadas.join(", ") : ""));
  if (r.sinEscribir.length && lib.hayLlave()) console.log("::warning::Sin botones propios: " + r.sinEscribir.join(", ") + ". Salen los de siempre.");
}
