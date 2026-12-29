#!/usr/bin/env node
/* 📖 Las páginas de los libros nuevos (C1090, 29 de diciembre de 2026).
 *
 * Las páginas de los 259 libros de diciembre se escribieron una por una (textos-adultos-*.txt y textos-kids.txt). Un libro recién horneado no trae las suyas y saldría contado con sus propias frases. Este
 * guion, que corre en 🪟 Vitrina cada vez que cambia el catálogo, se las pide a la IA con las mismas reglas, las revisa con el mismo revisor (arma.mjs) y las anota en textos-nuevos.txt o
 * textos-kids-nuevos.txt, donde se pueden corregir a mano como cualquier otra. Cada página tiene que decir de qué renglón de la ficha salió: si ese renglón no existe, no pasa.
 * Si la IA no contesta, o lo que escribe no pasa tres veces, el libro sale con sus propias frases y se vuelve a intentar en la siguiente vuelta: nada se detiene.
 *
 * Uso: node scripts/hojas/nuevas.mjs        después de scripts/catalogo.mjs y antes de scripts/hojas/arma.mjs
 */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { clave, lee, revisa, textos } from './arma.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(AQUI, '..', '..', 'public'), HORA = 3600000;
export const CASAS = [[false, 'catalogo.json', 'textos-nuevos.txt'], [true, 'catalogo-kids.json', 'textos-kids-nuevos.txt']];

const DICE = (kids) => `Triggui abre un libro y se lo cuenta a alguien en su teléfono, en treinta segundos. El scroll pasa las páginas: cada una es una sola línea grande sobre un color, con un dibujito. Al final, y solo al final, sale la portada. Quien lee no sabe qué libro es: se queda porque quiere saber qué sigue. No tiene que pensar, contestar ni hacer nada: solo pasar la página y disfrutar.
${kids ? 'Es para leerlo en voz alta con niños de 3 a 8 años. Sin sustos, sin moraleja dicha y sin tratarlos como tontos.' : 'Es para quien ama los libros y también para quien nunca tiene tiempo de leer.'}

Escribe de dos a cuatro páginas (casi siempre cuatro; tres si con tres basta), en español de México y en inglés natural, no traducido palabra por palabra.
· Cuenta UNA sola cosa concreta que está EN el libro: una escena, alguien a quien le pasó algo, un experimento, un detalle que se ve. No hables SOBRE el libro ni digas de qué trata.
· La primera página abre con algo que se ve. Las de en medio son cortas, a veces de tres palabras. La última da la vuelta o deja una sonrisa. Que mejore un poquito el ánimo.
· Cada página es una frase completa y termina en punto. Máximo ${kids ? 75 : 90} letras; lo mejor son de 15 a 60.
· Nada de títulos ni autores: ni el nombre del libro, ni el de quien lo escribió${kids ? ', ni el del personaje que sale en la portada' : ''}, ni palabras del título que lo delaten. Tampoco «este libro», «el autor», «la autora».
· Solo hechos que vengan en la ficha. No inventes nombres, números, fechas ni frases.
· Sin preguntas, sin órdenes, sin consejos, sin comillas, sin rayas, sin signos de admiración de más. No le digas a nadie cómo se siente ni qué debería hacer.
· Palabras de todos los días. Nada de «chispa», «fricción», «insight», «increíble», «transformar», «descubre», «viaje interior».
· En la última página, y solo en ella, marca entre asteriscos las dos a cinco palabras donde cae la vuelta: era para que nunca se creyera *más que nadie*.
· Un dibujito (un solo emoji) por página, el que mejor la pinta.
· Y la frase del final, la que va debajo de la portada: una idea del libro que se queda contigo, en menos de 85 letras, también con una sola marca entre asteriscos. No es pregunta ni tarea.

Ejemplo de tono (${kids ? 'Nadarín' : 'Rafa'}): ${kids ? '🐟 Un pez negro nadaba con muchos peces rojos. | 🌊 Los grandes se los querían comer. | 💡 Tuvo una idea: nadar juntos, en forma de pez gigante. | 👁️ Y él *fue el ojo*. Al final: Juntos eran un pez enorme, y Nadarín era *el ojo*.' : '🎾 De niño, después de entrenar, a él le tocaba barrer la cancha. | 👋 Los demás se iban. | 🧹 No era un castigo. | 🌱 Era para que nunca se creyera *más que nadie*. Al final: Se juega *un punto* a la vez, aunque sea la final.'}

En «fuente» copia, tal cual está en la ficha, el pedazo del que salió cada página (de 4 a 15 palabras seguidas, sin cambiar nada).`;
const TEXTOS = { type: 'array', items: { type: 'string' } };
const ESQUEMA = { type: 'json_schema', json_schema: { name: 'paginas', strict: true, schema: { type: 'object', additionalProperties: false, required: ['es', 'en', 'dibujos', 'fuente', 'final_es', 'final_en'], properties: { es: TEXTOS, en: TEXTOS, dibujos: TEXTOS, fuente: TEXTOS, final_es: { type: 'string' }, final_en: { type: 'string' } } } } };

/** Lo que se le enseña a la IA de un libro. */
export function ficha(b) {
  const t = b.tarjeta || {}, a = (b._nucleus || {}).book_grounding_anchors || {}, sin = (s) => String(s || '').replace(/\[\/?H\]/g, '').replace(/\s+/g, ' ').trim();
  return { titulo: b.titulo, titulo_en: b.titulo_en || '', autor: b.autor || '', historia: [t.parrafoTop, t.parrafoBot, t.subtitulo].map(sin).filter(Boolean), frases: [...(b.frases || []), ...(b.frases_og || [])].map(sin), del_libro: Object.values(a).flat(3).filter((x) => typeof x === 'string').map(sin).filter((x) => x.length > 12).slice(0, 40) };
}
const llano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Lo que está mal en lo que contestó, o [] si pasa. */
export function falla(k, b, j, kids, primeras) {
  const mal = [], todo = llano(JSON.stringify(ficha(b))), x = { donde: 'IA', d: (j.dibujos || []).map((s) => String(s).trim()), es: (j.es || []).map((s) => String(s).trim()), en: (j.en || []).map((s) => String(s).trim()), ees: String(j.final_es || '').trim(), een: String(j.final_en || '').trim() };
  mal.push(...revisa(k, x, b, kids).map((m) => m.replace(/^IA \S+: /, ''))); for (const [l, e] of [['final_es', x.ees], ['final_en', x.een]]) { if ((e.match(/\*/g) || []).length !== 2) mal.push(l + ': lleva una sola marca entre asteriscos'); if (e.replace(/\*/g, '').length > 95) mal.push(l + ': es larga'); if (/[?¿—–«»“”"]/.test(e)) mal.push(l + ': pregunta, raya o comillas'); if (!/[.!…]$/.test(e.replace(/\*/g, ''))) mal.push(l + ': no termina en punto'); }
  (j.fuente || []).forEach((f, i) => { const g = llano(f); if (g.length < 12 || !todo.includes(g)) mal.push(`la fuente de la página ${i + 1} no está en la ficha: «${String(f).slice(0, 80)}»`); }); if ((j.fuente || []).length !== x.es.length) mal.push('falta la fuente de alguna página');
  for (const l of ['es', 'en']) if (x[l][0] && primeras.has(l + llano(x[l][0]))) mal.push(l + ': esa primera página ya la tiene otro libro'); return { mal, x };
}
/** Sus páginas, revisadas; null si no salieron en tres intentos. */
export async function escribe(IA, b, kids, primeras, avisa = () => {}) {
  const k = clave(b), messages = [{ role: 'system', content: DICE(kids) }, { role: 'user', content: 'La ficha:\n' + JSON.stringify(ficha(b)) }];
  for (let i = 0; i < 3; i++) {
    try {
      const r = await IA.chatCompat({ model: 'grande', messages, response_format: ESQUEMA }), t = (await r.json()).choices[0].message.content, { mal, x } = falla(k, b, JSON.parse(t), kids, primeras); if (!mal.length) return x;
      avisa(`  ${k}, intento ${i + 1}: ${mal.slice(0, 4).join('; ')}`); messages.push({ role: 'assistant', content: t }, { role: 'user', content: 'Casi. Corrige esto y mándalo completo otra vez:\n· ' + mal.join('\n· ') });
    } catch (e) { avisa(`  ${k}, intento ${i + 1}: ${String((e && e.message) || e).slice(0, 160)}`); }
  }
  return null;
}
export const renglones = (k, x) => `@${k} ${x.d.join('')}\nes ${x.es.join(' | ')}\nen ${x.en.join(' | ')}\n=es ${x.ees}\n=en ${x.een}\n`;
export async function preparar({ IA, hoy, tope = 12, casas = CASAS, pub = PUB, aqui = AQUI, avisa = console.log }) {
  const r = { nuevos: [], esperan: [] };
  for (const [kids, de, a] of casas) {
    const L = JSON.parse(fs.readFileSync(path.join(pub, de), 'utf8')).libros, ya = lee(textos(kids, aqui)).r, primeras = new Set(Object.values(ya).flatMap((x) => ['es', 'en'].map((l) => l + llano((x[l] || [''])[0]))));
    for (const b of L.filter((b) => b && b.titulo && !ya[clave(b)]).slice(0, tope)) { const x = IA ? await escribe(IA, b, kids, primeras, avisa) : null; if (!x) { r.esperan.push(clave(b)); continue; } primeras.add('es' + llano(x.es[0])); primeras.add('en' + llano(x.en[0])); fs.appendFileSync(path.join(aqui, a), `# IA, ${hoy}\n` + renglones(clave(b), x)); r.nuevos.push(clave(b)); }
  }
  return r;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lib = createRequire(import.meta.url)('../../ia/ia.cjs'), IA = lib.hayLlave() ? lib : null; if (!IA) console.log('::warning::Sin ' + lib.nombreLlave() + ': los libros nuevos salen con sus propias frases.');
  const r = await preparar({ IA, hoy: new Date(Date.now() - 6 * HORA).toISOString().slice(0, 10) }); console.log('Páginas nuevas: ' + (r.nuevos.join(', ') || 'ninguna')); if (r.esperan.length) console.log('::warning::Salen con sus propias frases, y se vuelve a intentar en la siguiente vuelta: ' + r.esperan.join(', '));
}
