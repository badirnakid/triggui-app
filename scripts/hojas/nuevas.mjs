#!/usr/bin/env node
/* 📖 Las páginas de los libros nuevos (C1090, 29 de diciembre de 2026).
 *
 * Las páginas de los 259 libros de diciembre se escribieron una por una (textos-adultos-*.txt y textos-kids.txt). Un libro recién horneado no trae las suyas y saldría contado con sus propias frases. Este
 * guion, que corre en 🪟 Vitrina cada vez que cambia el catálogo, se las pide a la IA con las mismas reglas, las revisa con el mismo revisor (arma.mjs) y las anota en textos-nuevos.txt o
 * textos-kids-nuevos.txt, donde se pueden corregir a mano como cualquier otra. Cada página tiene que decir de qué renglón de la ficha salió: si ese renglón no existe, no pasa.
 * Cada libro se cuenta de otra manera (30 de diciembre de 2026): le tocan las formas que menos han salido, nunca las de los dos últimos, y ve cómo se contaron los seis de antes para no empezar ni acabar igual.
 * Si la IA no contesta, o lo que escribe no pasa tres veces, el libro sale con sus propias frases y se vuelve a intentar en la siguiente vuelta: nada se detiene.
 *
 * Uso: node scripts/hojas/nuevas.mjs        después de scripts/catalogo.mjs y antes de scripts/hojas/arma.mjs
 */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { clave, FORMAS, lee, revisa, textos } from './arma.mjs';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(AQUI, '..', '..', 'public'), HORA = 3600000;
export const CASAS = [[false, 'catalogo.json', 'textos-nuevos.txt'], [true, 'catalogo-kids.json', 'textos-kids-nuevos.txt']];

const DICE = (kids) => `Triggui abre un libro y se lo cuenta a alguien en su teléfono, en treinta segundos. El scroll pasa las páginas: cada una es una sola línea grande sobre un color, con un dibujito. Al final, y solo al final, sale la portada. Quien lee no sabe qué libro es: se queda porque quiere saber cómo acaba. No tiene que pensar, adivinar, contestar ni hacer nada: solo pasar la página y disfrutar.
${kids ? 'Es para leerlo en voz alta con niños de 3 a 8 años. Sin sustos, sin moraleja dicha y sin tratarlos como tontos.' : 'Es para quien ama los libros y también para quien nunca tiene tiempo de leer.'}

LO PRIMERO: que se entienda a la primera, aunque quien lee vaya distraído o cansado. Si hay que leerlo dos veces o adivinar de qué habla, está mal, por bonito que suene.

LO SEGUNDO: que nadie se aprenda la receta. Cada libro se cuenta de otra manera: ni cómo empieza ni en qué acaba se tiene que poder adivinar. Abajo de la ficha vienen las formas que le tocan a este libro; escoge la que mejor le quede y ponla en «forma».

Escribe de dos a cuatro páginas (las que hagan falta: si con dos basta, son dos), en español de México y en inglés natural, no traducido palabra por palabra.
· Cuenta UNA sola cosa concreta que está EN el libro: una escena, alguien a quien le pasó algo, un experimento, un dato, un objeto, un lugar, un detalle que se ve. No hables SOBRE el libro ni digas de qué trata.
· La primera página se entiende sola: dice con todas sus letras de quién o de qué hablas. Nunca empieces con «él», «ella», «eso», «se» o un verbo sin decir antes quién.
· Cada página se entiende con la de antes, sin saltarse ningún paso.
· La última cierra de verdad, y no siempre igual: a veces con lo que pasó, a veces con lo que alguien dijo o hizo, a veces con la idea. No acabes con una lección ni con «ahí entendió que…»: la idea ya va en la frase del final. Si usaste una comparación, di con qué se compara. Que mejore un poquito el ánimo.
· Nada de acertijos, dobles sentidos, juegos de palabras, ironías ni frases a medias para hacerse el misterioso. Lo que engancha es querer saber cómo acaba, no descifrar qué dijiste.
· Cada página es una oración completa, con su verbo, y termina en punto. Máximo ${kids ? 75 : 90} letras; lo mejor son de 25 a 60.
· Nada de títulos ni autores: ni el nombre del libro, ni el de quien lo escribió${kids ? ', ni el del personaje que sale en la portada' : ''}, ni palabras del título que lo delaten. Tampoco «este libro», «el autor», «la autora».
· Solo hechos que vengan en la ficha. No inventes nombres, números, fechas ni frases.
· Sin preguntas, sin órdenes, sin consejos, sin comillas, sin rayas, sin signos de admiración de más. No le digas a nadie cómo se siente ni qué debería hacer.
· Léelas en voz alta antes de entregar. Si una se puede entender de dos maneras, cámbiale el orden o las palabras: «cargando tierra adentro algo» suena a que carga tierra.
· Palabras de todos los días, las que se dicen en voz alta. Nada de «chispa», «fricción», «insight», «increíble», «transformar», «descubre», «viaje interior».
· En la última página, y solo en ella, marca entre asteriscos las dos a siete palabras donde cae la idea: era para que nunca se creyera *más que nadie*.
· Un dibujito (un solo emoji) por página: lo que se ve en ESA página, no en la que sigue. Sin repetir.
· Y la frase del final, la que va debajo de la portada: otra idea del libro, dicha sin vueltas, en menos de 85 letras, también con una sola marca entre asteriscos. Se entiende sola, sin haber leído las páginas. No es pregunta ni tarea.

Antes de escribir, llena «idea»: qué se va a llevar quien lo lea, en una frase tan simple como si se la dijeras a un amigo distraído. Y en «quien_es» y «quien_en», de quién o de qué hablas, con las mismas palabras que salen en la primera página («un doctor», «a doctor»; «una taza», «a mug»; si le pasa a quien lee, «tú», «you»).

${kids ? `Así no: Lo mandaron a su cuarto sin cenar. | Ahí creció un bosque, y luego un mar. | Fue el rey de los que tienen garras. (No se sabe a quién mandaron, ni quiénes son los de las garras.)` : `Así no: Un barco puede llevar el mejor motor. | Sin un puerto escogido, da vueltas. | Primero se decide a dónde. (Suena bien, pero hay que leerlo dos veces y no dice qué tiene que ver contigo.)
Así no: Se bañó, se vistió y manejó hasta la oficina. | No se acuerda de nada de eso. | Alguien vino manejando, y no fue él. (No se sabe quién, y el final es un acertijo.)`}

En «fuente» copia, tal cual está en la ficha, el pedazo del que salió cada página (de 4 a 15 palabras seguidas, sin cambiar nada).`;
const TEXTOS = { type: 'array', items: { type: 'string' } };
const ESQUEMA = { type: 'json_schema', json_schema: { name: 'paginas', strict: true, schema: { type: 'object', additionalProperties: false, required: ['forma', 'idea', 'quien_es', 'quien_en', 'es', 'en', 'dibujos', 'fuente', 'final_es', 'final_en'], properties: { forma: { type: 'string', enum: Object.keys(FORMAS) }, idea: { type: 'string' }, quien_es: { type: 'string' }, quien_en: { type: 'string' }, es: TEXTOS, en: TEXTOS, dibujos: TEXTOS, fuente: TEXTOS, final_es: { type: 'string' }, final_en: { type: 'string' } } } } };

/** Lo que se le enseña a la IA de un libro. */
export function ficha(b) {
  const t = b.tarjeta || {}, a = (b._nucleus || {}).book_grounding_anchors || {}, sin = (s) => String(s || '').replace(/\[\/?H\]/g, '').replace(/\s+/g, ' ').trim();
  return { titulo: b.titulo, titulo_en: b.titulo_en || '', autor: b.autor || '', historia: [t.parrafoTop, t.parrafoBot, t.subtitulo].map(sin).filter(Boolean), frases: [...(b.frases || []), ...(b.frases_og || [])].map(sin), del_libro: Object.values(a).flat(3).filter((x) => typeof x === 'string').map(sin).filter((x) => x.length > 12).slice(0, 40) };
}
const VAGO = /^(el|ella|ellos|ellas|alguien|algo|eso|esto|nadie|uno|he|she|they|it|someone|somebody|something|one)$/;
const llano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Qué parte del total le toca a cada forma. El caso es el más natural y por eso el que más sale; con más de eso, se adivina. */
export const PARTE = { adultos: { caso: .36, cosa: .14, idea: .12, dato: .1, final: .1, tu: .07, dos: .05, lista: .03, imagina: .03 }, kids: { caso: .5, cosa: .18, voz: .1, lista: .08, dos: .05, tu: .05, dato: .04 } };
/** Las cinco formas de donde escoge un libro nuevo: ninguna de las dos últimas, y de las demás, las que van más atrás de su parte. r: lo ya escrito, en su orden. */
export function lesToca(r, kids) {
  const P = PARTE[kids ? 'kids' : 'adultos'], F = Object.values(r).map((x) => x.f).filter(Boolean), dos = F.slice(-2); return Object.keys(P).filter((f) => !dos.includes(f)).map((f) => [f, F.filter((x) => x === f).length / (F.length || 1) - P[f]]).sort((a, b) => a[1] - b[1]).slice(0, 5).map((x) => x[0]);
}
const seVe = (x) => x.es.map((t, i) => `${(x.d || [])[i] || ''} ${t}`.trim()).join(' | ') + (x.ees ? ` Al final: ${x.ees}` : ''), semilla = (s) => [...s].reduce((a, q) => (a * 31 + q.codePointAt(0)) >>> 0, 7);
/** Lo que se le dice de este libro: su ficha, las formas que le tocan, cada una con dos libros ya contados así (otros cada vez), y los seis de antes, para que no se le parezca a ninguno. */
export function encargo(b, r, kids) {
  const toca = lesToca(r, kids), k = clave(b), L = Object.values(r), una = (f) => { const M = L.filter((x) => x.f === f), i = semilla(k + f); return M.length ? [...new Set([M[i % M.length], M[(i + 1 + (i >>> 5) % Math.max(1, M.length - 1)) % M.length]])].map((x) => '\n  ' + seVe(x)).join('') : ''; };
  return { toca, texto: 'La ficha:\n' + JSON.stringify(ficha(b)) + '\n\nLas formas que le tocan a este libro, con libros ya contados así. Son para que veas la forma; no copies sus palabras:\n' + toca.map((f) => `· ${f}: ${FORMAS[f]}.${una(f)}`).join('\n') + (L.length ? '\n\nLos últimos que se contaron. El tuyo no puede empezar ni acabar como ninguno:\n' + L.slice(-6).map((x) => '· ' + seVe(x)).join('\n') : '') };
}
const empieza = (t) => llano(t).split(' ').slice(0, 2).join(' ');
/** Lo que está mal en lo que contestó, o [] si pasa. toca: las formas de donde podía escoger; antes: los últimos ya contados. */
export function falla(k, b, j, kids, primeras, toca = Object.keys(FORMAS), antes = []) {
  const mal = [], todo = llano(JSON.stringify(ficha(b))), x = { donde: 'IA', f: j.forma, d: (j.dibujos || []).map((s) => String(s).trim()), es: (j.es || []).map((s) => String(s).trim()), en: (j.en || []).map((s) => String(s).trim()), ees: String(j.final_es || '').trim(), een: String(j.final_en || '').trim() };
  mal.push(...revisa(k, x, b, kids).map((m) => m.replace(/^IA \S+: /, ''))); for (const [l, e] of [['final_es', x.ees], ['final_en', x.een]]) { if ((e.match(/\*/g) || []).length !== 2) mal.push(l + ': lleva una sola marca entre asteriscos'); if (e.replace(/\*/g, '').length > 95) mal.push(l + ': es larga'); if (/[?¿—–«»“”"]/.test(e)) mal.push(l + ': pregunta, raya o comillas'); if (!/[.!…]$/.test(e.replace(/\*/g, ''))) mal.push(l + ': no termina en punto'); }
  (j.fuente || []).forEach((f, i) => { const g = llano(f); if (g.length < 12 || !todo.includes(g)) mal.push(`la fuente de la página ${i + 1} no está en la ficha: «${String(f).slice(0, 80)}»`); }); if ((j.fuente || []).length !== x.es.length) mal.push('falta la fuente de alguna página');
  // Que no se adivine (Badir, 30 de diciembre de 2026, 09:14): la forma es de las que le tocan, y no empieza con las mismas palabras que los tres de antes
  if (FORMAS[x.f] && !toca.includes(x.f)) mal.push(`forma: «${x.f}» no le toca; escoge entre ${toca.join(', ')}`); if (/^imagin/.test(llano(x.es[0])) !== (x.f === 'imagina')) mal.push('forma: con «Imagina» empieza la forma imagina, y solo esa');
  if (antes.slice(-3).some((q) => empieza(q.es[0]) === empieza(x.es[0]))) mal.push(`es: otro de los tres últimos ya empieza con «${x.es[0].split(' ').slice(0, 2).join(' ')}»; empieza de otra manera`);
  // Que se entienda a la primera (Badir, 30 de diciembre de 2026, 00:10): la primera página dice de quién habla, con nombre y no con «él»
  for (const l of ['es', 'en']) { const q = llano(j['quien_' + l]), p = llano(x[l][0]); if (primeras.has(l + p)) mal.push(l + ': esa primera página ya la tiene otro libro'); if (x.f !== 'tu' && (q.length < 3 || VAGO.test(q) || !(' ' + p + ' ').includes(' ' + q + ' '))) mal.push(`quien_${l}: «${j['quien_' + l] || ''}» tiene que decir de quién o de qué hablas, con las mismas palabras de la primera página`); }
  return { mal, x };
}
/** Sus páginas, revisadas; null si no salieron en tres intentos. r: lo ya escrito, en su orden. */
export async function escribe(IA, b, kids, primeras, r = {}, avisa = () => {}) {
  const k = clave(b), { toca, texto } = encargo(b, r, kids), antes = Object.values(r), messages = [{ role: 'system', content: DICE(kids) }, { role: 'user', content: texto }];
  for (let i = 0; i < 3; i++) {
    try {
      const q = await IA.chatCompat({ model: 'grande', messages, response_format: ESQUEMA }), t = (await q.json()).choices[0].message.content, { mal, x } = falla(k, b, JSON.parse(t), kids, primeras, toca, antes); if (!mal.length) return x;
      avisa(`  ${k}, intento ${i + 1}: ${mal.slice(0, 4).join('; ')}`); messages.push({ role: 'assistant', content: t }, { role: 'user', content: 'Casi. Corrige esto y mándalo completo otra vez:\n· ' + mal.join('\n· ') });
    } catch (e) { avisa(`  ${k}, intento ${i + 1}: ${String((e && e.message) || e).slice(0, 160)}`); }
  }
  return null;
}
export const renglones = (k, x) => `@${k} ${x.d.join('')} ~${x.f}\nes ${x.es.join(' | ')}\nen ${x.en.join(' | ')}\n=es ${x.ees}\n=en ${x.een}\n`;
export async function preparar({ IA, hoy, tope = 12, casas = CASAS, pub = PUB, aqui = AQUI, avisa = console.log }) {
  const r = { nuevos: [], esperan: [] };
  for (const [kids, de, a] of casas) {
    const L = JSON.parse(fs.readFileSync(path.join(pub, de), 'utf8')).libros, ya = lee(textos(kids, aqui)).r, primeras = new Set(Object.values(ya).flatMap((x) => ['es', 'en'].map((l) => l + llano((x[l] || [''])[0]))));
    for (const b of L.filter((b) => b && b.titulo && !ya[clave(b)]).slice(0, tope)) { const x = IA ? await escribe(IA, b, kids, primeras, ya, avisa) : null; if (!x) { r.esperan.push(clave(b)); continue; } ya[clave(b)] = x; primeras.add('es' + llano(x.es[0])); primeras.add('en' + llano(x.en[0])); fs.appendFileSync(path.join(aqui, a), `# IA, ${hoy}\n` + renglones(clave(b), x)); r.nuevos.push(clave(b)); }
  }
  return r;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lib = createRequire(import.meta.url)('../../ia/ia.cjs'), IA = lib.hayLlave() ? lib : null; if (!IA) console.log('::warning::Sin ' + lib.nombreLlave() + ': los libros nuevos salen con sus propias frases.');
  const r = await preparar({ IA, hoy: new Date(Date.now() - 6 * HORA).toISOString().slice(0, 10) }); console.log('Páginas nuevas: ' + (r.nuevos.join(', ') || 'ninguna')); if (r.esperan.length) console.log('::warning::Salen con sus propias frases, y se vuelve a intentar en la siguiente vuelta: ' + r.esperan.join(', '));
}
