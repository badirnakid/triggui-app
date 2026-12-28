#!/usr/bin/env node
/* 🎚️ A cuál de los tres botones le va cada libro nuevo (C1077, 27 de diciembre de 2026).
 *
 * Los libros de los tres botones de la app se escogieron a mano (scripts/puertas/listas.mjs). Un libro recién horneado no estaba en ninguna lista: llegaba por correo y por WhatsApp, y en los
 * botones no salía hasta que una sesión lo sumara. Ahora, cada vez que cambia el catálogo (🪟 Vitrina), este guion le pregunta a la IA por los que faltan y lo anota en
 * scripts/puertas/animos.json; scripts/catalogo.mjs lo pone en el catálogo de la app y pregunta.js lo enseña con los de su ánimo.
 *
 * La mano manda: los que están en listas.mjs no se preguntan, y para corregir a la IA se cambia su número en animos.json (1 poca energía, 2 la cabeza revuelta, 3 con ganas, 0 no sale en los
 * botones: sigue en el dado y en lo escrito). Si la IA no contesta, el libro espera a la siguiente vuelta y nada se detiene.
 *
 * Uso: node scripts/animo.mjs --contenido <contenido.json> --kids <contenido_kids.json>
 *      node scripts/animo.mjs --contenido … --kids … --prueba 45     no escribe: le pregunta por libros que ya están en las listas de a mano y dice en cuántos coincide
 */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { LIBROS, RESERVA, RESTO, CUENTOS, CUENTOS_RESERVA, CUENTOS_RESTO } from './puertas/listas.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)); export const ARCHIVO = path.join(AQUI, 'puertas', 'animos.json');
const DE_A_MANO = { adultos: [LIBROS, RESERVA, RESTO], kids: [CUENTOS, CUENTOS_RESERVA, CUENTOS_RESTO] }, HORA = 3600000;
/** Con qué nombre está un libro en las listas: el mismo de pregunta.js. */
export const clave = (b) => (b && b._slug) || String((b && b.titulo) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** El ánimo de cada libro que se escogió a mano. */
export function deAMano(cat) { const r = {}; for (const g of DE_A_MANO[cat]) for (const k of [1, 2, 3]) for (const x of g[k]) r[Array.isArray(x) ? x[0] : x] = k; return r; }
/** Los que todavía no están en ningún lado. */
export function faltan(cat, libros, datos) { const mano = deAMano(cat), ya = datos[cat] || {}; return libros.filter((b) => b && b.titulo && !mano[clave(b)] && !ya[clave(b)]); }

const DICE = {
  adultos: `Triggui le pregunta a una persona cómo llega hoy. Ella toca una de tres respuestas y Triggui le enseña un libro para mejorar un poquito su ánimo y que le den ganas de abrirlo en papel.
1 · Con cansancio: poca energía, un día gris, ganas de parar. Le va un libro que acompaña sin prisa: ternura, silencio, sentido, el cuerpo, hábitos chiquitos.
2 · Con mil cosas: la cabeza revuelta, pendientes, demasiadas decisiones. Le va un libro que aclara y ordena: elegir, simplificar, pensar mejor, conversar, soltar.
3 · Con ganas: energía, curiosidad, un buen día. Le va un libro que reta o abre una idea grande: construir, aprender, ciencia, negocios, deporte, vidas que inspiran, aventuras.

Ejemplos: 1, «Carta desde Japón», «El poder del ahora», «Tiende tu cama». 2, «Esencialismo», «En pocas palabras», «El obstáculo es el camino». 3, «El alquimista», «Grit», «El cisne negro».

pesa: true si a alguien que acaba de decir cómo se siente ese libro lo podría señalar o hacerlo sentir peor: el título le pone una etiqueta o un defecto a quien lo recibe; nombra una enfermedad, un trastorno, un medicamento o una dieta; o trata sobre todo de muerte, suicidio, guerra, violencia, abuso, o de un político o un partido. Ejemplos: «Ansiedad», «La dieta del alma», «Las intermitencias de la muerte». Un libro que enseña a vivir con lo difícil y deja mejor ánimo no pesa. Si dudas, true.`,
  kids: `Triggui le pregunta a una familia, en voz alta, cómo llegan hoy. Los niños (de 3 a 8 años) tocan uno de tres dibujos y Triggui les enseña un cuento para leer juntos.
1 · Con sueño o cansados: cuentos que calman, la noche, la ternura, cuidar a alguien.
2 · Con mucho adentro: cuentos que le ponen nombre a lo que se siente, un enredo que se resuelve, ser diferente y estar bien.
3 · Con ganas: aventura, risa, correr, inventar, animales valientes.

Ejemplos: 1, «Buenas noches, luna», «Adivina cuánto te quiero», «Corduroy». 2, «El monstruo de colores», «Donde viven los monstruos», «Olivia». 3, «El grúfalo», «Matilda», «Peter Pan».

pesa: true si el cuento acaba triste, si alguien muere o lo abandonan, si empieza por las burlas, si trae crueldad o algo que un niño pueda copiar y lastimarse, o si es para más grandes de 8 años. Ejemplos: «El príncipe feliz», «Orejas de mariposa». Si dudas, true.`
};
const EJEMPLOS = { adultos: ['carta-desde-japon', 'el-poder-del-ahora', 'tiende-tu-cama', 'esencialismo', 'en-pocas-palabras', 'el-obstaculo-es-el-camino', 'el-alquimista', 'grit', 'el-cisne-negro'], kids: ['buenas-noches-luna', 'adivina-cuanto-te-quiero', 'corduroy-el-osito', 'el-monstruo-de-colores', 'donde-viven-los-monstruos', 'olivia', 'el-grufalo', 'matilda', 'peter-pan'] };
const REGLA = '\n\nTe doy el libro con lo que Triggui escribió de él. Di primero, en una frase corta, qué le deja a quien lo lee (deja). Luego si pesa. Luego el número (animo) de la respuesta a la que le va mejor: decide por lo que deja al leerlo, no por el tema del título.';
const ESQUEMA = { type: 'json_schema', json_schema: { name: 'animo', strict: true, schema: { type: 'object', additionalProperties: false, required: ['deja', 'pesa', 'animo'], properties: { deja: { type: 'string' }, pesa: { type: 'boolean' }, animo: { type: 'integer', enum: [1, 2, 3] } } } } };
/** Lo que se le enseña a la IA de un libro: nada más lo que hace falta. */
export function ficha(b) { const s = b._csal && Array.isArray(b._csal.trigger_situations) ? b._csal.trigger_situations.slice(0, 5) : undefined; return { titulo: b.titulo, autor: b.autor || '', palabras: b.palabras || [], frases: b.frases || [], para_cuando: s }; }
/** { animo: 0 a 3, deja } o null si no se pudo. */
export async function preguntar(IA, cat, libro) {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await IA.chatCompat({ model: 'grande', messages: [{ role: 'system', content: DICE[cat] + REGLA }, { role: 'user', content: JSON.stringify(ficha(libro)) }], response_format: ESQUEMA });
      const j = JSON.parse((await r.json()).choices[0].message.content); if ([1, 2, 3].includes(j.animo) && typeof j.pesa === 'boolean') return { animo: j.pesa ? 0 : j.animo, deja: String(j.deja || '').replace(/\s+/g, ' ').trim().slice(0, 160) };
    } catch (e) { console.error('  ⚠️ ' + libro.titulo + ': ' + String((e && e.message) || e).slice(0, 160)); }
  }
  return null;
}
/** ¿El libro existe en inglés? El que se escribió en inglés, sí; de los demás, el que trae su edición. En la app en inglés no sale uno que solo existe en español. */
export const enIngles = (b) => !!b.edicion_en || /^en\b/i.test(String(b.idioma_original || ''));
export async function preparar({ catalogos, datos, IA, hoy, tope = 12 }) {
  const r = { nuevos: [], esperan: [], salieron: [] };
  for (const cat of ['adultos', 'kids']) {
    datos[cat] = datos[cat] || {}; const vivos = new Set(catalogos[cat].map(clave)), mano = deAMano(cat);
    for (const k of Object.keys(datos[cat])) if (mano[k] || (!vivos.has(k) && datos[cat][k].por !== 'a mano')) { delete datos[cat][k]; r.salieron.push(k); }   // alguien ya lo puso en una lista, o salió del catálogo; lo anotado a mano se queda
    for (const b of faltan(cat, catalogos[cat], datos).slice(0, tope)) {
      const d = IA ? await preguntar(IA, cat, b) : null; if (!d) { r.esperan.push(clave(b)); continue; }
      datos[cat][clave(b)] = { animo: d.animo, en: enIngles(b), deja: d.deja, por: 'IA, ' + hoy }; r.nuevos.push(clave(b) + ' → ' + d.animo);
    }
  }
  return r;
}
export const escrito = (d) => '{\n' + ['adultos', 'kids'].map((c) => ' ' + JSON.stringify(c) + ': {' + Object.keys(d[c] || {}).map((k) => '\n  ' + JSON.stringify(k) + ': ' + JSON.stringify(d[c][k])).join(',') + '\n }').join(',\n') + '\n}\n';

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; }, lee = (f) => JSON.parse(fs.readFileSync(f, 'utf8')).libros, catalogos = { adultos: lee(arg('contenido')), kids: lee(arg('kids')) };
  const lib = createRequire(import.meta.url)('../ia/ia.cjs'), IA = lib.hayLlave() ? lib : null, hoy = new Date(Date.now() - 6 * HORA).toISOString().slice(0, 10), datos = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
  if (!IA) console.log('::warning::Sin ' + lib.nombreLlave() + ': los libros nuevos esperan para salir en los botones.');
  if (process.argv.includes('--prueba')) {
    const n = Number(arg('prueba')) || 45, cuenta = {}, difieren = []; let van = 0, bien = 0; if (!IA) process.exit(1);
    for (const cat of ['adultos', 'kids']) {
      const mano = deAMano(cat), todos = catalogos[cat].filter((b) => mano[clave(b)] && !EJEMPLOS[cat].includes(clave(b))), pesan = catalogos[cat].filter((b) => datos[cat][clave(b)] && datos[cat][clave(b)].por === 'a mano');
      const muestra = [1, 2, 3].flatMap((k) => { const g = todos.filter((b) => mano[clave(b)] === k), c = Math.round(n / (cat === 'kids' ? 9 : 4.5)); return g.filter((b, i) => i % Math.max(1, Math.floor(g.length / c)) === 0).slice(0, c); }).concat(pesan);
      for (const b of muestra) { const quiere = mano[clave(b)] || 0, d = await preguntar(IA, cat, b); if (!d) continue; van++; const llave = cat + ' ' + quiere + '→' + d.animo; cuenta[llave] = (cuenta[llave] || 0) + 1; if (d.animo === quiere) bien++; else difieren.push(`${cat} · ${b.titulo}: a mano ${quiere}, IA ${d.animo} (${d.deja})`); }
    }
    console.log(`coinciden ${bien} de ${van}`); console.log(JSON.stringify(cuenta)); console.log(difieren.join('\n')); process.exit(0);
  }
  const antes = escrito(datos), r = await preparar({ catalogos, datos, IA, hoy }); if (escrito(datos) !== antes) fs.writeFileSync(ARCHIVO, escrito(datos));
  console.log('nuevos: ' + (r.nuevos.join(', ') || 'ninguno') + (r.salieron.length ? ' · salieron: ' + r.salieron.join(', ') : '') + (r.esperan.length ? ' · esperan: ' + r.esperan.join(', ') : '')); if (r.esperan.length && IA) console.log('::warning::Sin su ánimo todavía: ' + r.esperan.join(', '));
}
