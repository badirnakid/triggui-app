#!/usr/bin/env node
// 🕊️ Que un libro nuevo deje mejor a quien lo lee (28 de diciembre de 2026).
// El domingo 27 el motor horneó dos ediciones que nadie leyó antes de salir: «Juntos» preguntaba «¿Cuántas personas sabrían si hoy no apareces?», que podía ser el asunto del correo de un lunes, y
// «El patito feo» les decía a los niños que «huir también es una forma de buscar tu sitio». Un libro difícil cabe en Triggui; dejar a alguien solo con lo difícil, no. La regla la leen los prompts
// de triggui-content (prompts/constitution/); aquí se revisa lo que salió, sin modelo y sin costo:
//   · dentro del motor (build-contenido-nucleus.js): si algo pesa, se escribe otra vez diciéndole qué fue, como mucho dos veces;
//   · en la puerta de calidad del horno, ya con todo escrito: si algo pesa, la corrida falla y no se publica.
// A todos: nada que le pregunte a quien lee quién lo extrañaría, ni que lo dé por perdido. En Kids, además, lo de la hoja de la voz: sin sustos y sin nada que un niño pueda copiar y lastimarse.
// Uso en la puerta: node animo-cuidado.js <catálogo.json> [--kids]     lee los libros de la corrida de /tmp/triggui-batch.jsonl o /tmp/triggui-book.json, como puerta-calidad.py
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const TODOS = {
  es: /(?:si|cuando) (?:hoy |mañana |un día )?(?:no apareces|no aparecieras|desapareces|desaparecieras|faltaras|no estuvieras)|(?:qui[eé]n(?:es)?|cu[aá]nt[oa]s(?: personas)?|alguien|nadie)\b[^.?!]{0,40}(?:te extrañar[ií]an?|te echar[ií]an? de menos|notar[ií]an? tu ausencia|se dar[ií]an? cuenta de que no est[aá]s|sabr[ií]an? si)|mejor sin ti|no vale la pena (?:vivir|seguir)|quitar(?:te|se|me) la vida|acabar con todo|a nadie le importas?/i,
  en: /if you (?:disappeared|vanished|went quiet|were gone|weren't here|don't show up|didn't show up)|(?:who|how many people|anyone|no ?one|nobody)\b[^.?!]{0,40}(?:would notice|would miss you|notice you were gone)|better off without you|not worth (?:living|going on)|take (?:your|my|his|her) (?:own )?life|end it all|nobody cares about you/i,
};
const KIDS = {
  es: /(?<![\p{L}])(?:hu(?:ir|yo|yes?|yen|í|yó|yeron|yendo|ida)|escap(?:ar|arse|arme|arte|arnos)|fugar(?:se|me)?|(?:irse|irme|irte|largar(?:se|me)|me fui|se fue) de (?:la |su |mi |tu )?casa|abandon(?:o|a|an|ar|ad[oa]s?|aron|ó)|rechaz(?:o|a|an|ar|ad[oa]s?|aron)|burl(?:a|as|an|aban|arse|aron)|odi(?:o|a|an|ar|aba|aban)|mat(?:ar|ó|aron|arlo|arla)|muert[oae]s?|muere[ns]?(?! por(?![\p{L}]))|morir(?:se|me)?|murió|murieron|golpe(?:s|ar|aron|aban)|pegar(?:on|le|me)|sangre|cuchillos?|pistolas?|veneno|inútil|nadie (?:me|te|lo|la|los|las) (?:quiere|quiso|quería))(?![\p{L}])/iu,
  en: /\b(?:run(?:ning)? away|ran away|flee(?:ing)?|fled|escap(?:e|ed|ing) from|leav(?:e|ing) home|abandon(?:ed|ing|ment)?|reject(?:ed|ion|ing)?|mock(?:ed|ing)?|teas(?:ed?|ing)|bull(?:y|ied|ying)|hat(?:e|ed|es)|kill(?:ed|s|ing)?|dead|death|d(?:ie|ied|ies)|dying(?! to\b)|beaten|hit (?:me|him|her|them)|blood|kni(?:fe|ves)|guns?|poison(?:ed)?|useless|nobody (?:wants|wanted|loves|loved) (?:me|him|her|you|them))\b/i,
};
const sinSignos = (t) => String(t || '').replace(/\[\/?H\]/g, '').replace(/\s+/g, ' ').trim(), frase = (b) => (b && typeof b === 'object' ? b.phrase : b);
/** Lo que pesa en lo que escribió el motor: [{ campo, texto, pesa }]. contenido: lo que regresan extractContentES o extractContentEN; lang: 'es' | 'en'. */
export function loQuePesa(contenido, lang, kids) {
  const c = contenido || {}, l = lang === 'en' ? 'en' : 'es', card = c['card_' + l] || {}, reglas = kids ? [TODOS[l], KIDS[l]] : [TODOS[l]], r = [];
  const mira = (campo, t) => { const texto = sinSignos(t); for (const re of reglas) { const m = re.exec(texto); if (m) { r.push({ campo, texto, pesa: m[0] }); return; } } };
  (c['emotional_words_' + l] || []).forEach((t, i) => mira('palabra ' + (i + 1), t)); (c['edition_blocks_' + l] || []).forEach((b, i) => mira('frase ' + (i + 1), frase(b))); (c['og_phrases_' + l] || []).forEach((b, i) => mira('imagen ' + (i + 1), frase(b)));
  for (const k of ['titulo', 'parrafoTop', 'subtitulo', 'parrafoBot']) mira('tarjeta, ' + k, card[k]); return r;
}
/** Lo mismo, con el libro como queda en el catálogo. */
export const loQuePesaDelLibro = (b, kids) => ['es', 'en'].flatMap((l) => { const s = l === 'en' ? '_en' : ''; return loQuePesa({ ['emotional_words_' + l]: b['palabras' + s], ['edition_blocks_' + l]: b['frases' + s], ['og_phrases_' + l]: b['frases_og' + s], ['card_' + l]: b['tarjeta' + s] }, l, kids).map((x) => ({ ...x, lang: l })); });
/** Lo que se le dice al motor para que escriba otra vez. */
export function avisoDeLoQuePesa(lista, lang, kids) {
  if (!lista || !lista.length) return '';
  const citas = lista.slice(0, 8).map((x) => `- «${x.texto.slice(0, 160)}» (${x.pesa})`).join('\n');
  return lang === 'en'
    ? `\n\n═══ YOUR LAST DRAFT LEFT THE READER WORSE OFF ═══\nThese lines cannot go out:\n${citas}\nWrite everything again from another page of the same book: one where ${kids ? 'something delightful happens that a three-year-old would ask to hear again. No running away, rejection, mocking, abandonment, violence or death: not as an idea, and not as one of the four words' : 'someone does something about the hard thing. Never ask the reader who would miss them or who would notice they are gone'}.`
    : `\n\n═══ TU BORRADOR ANTERIOR DEJABA PEOR A QUIEN LO LEE ═══\nEstas líneas no pueden salir:\n${citas}\nEscribe todo otra vez desde otra página del mismo libro: una donde ${kids ? 'pase algo que dé gusto y que un niño de tres años pediría oír otra vez. Nada de huir, rechazo, burlas, abandono, golpes ni muerte: ni como idea, ni como una de las cuatro palabras' : 'alguien hace algo con lo difícil. Nunca le preguntes a quien lee quién lo extrañaría ni quién notaría que no está'}.`;
}
/** Si algo pesa, escribe otra vez, como mucho dos veces; si sigue pesando, truena: ese libro no sale. escribe(aviso) regresa lo mismo que extractContentES. */
export async function cuidaElAnimo(primero, lang, kids, escribe, dice = console.log) {
  let c = primero; const vueltas = [];
  for (let v = 1; v <= 3; v++) {
    const pesa = loQuePesa(c, lang, kids); if (!pesa.length) return { contenido: c, vueltas };
    const que = pesa.map((x) => `${x.campo}: «${x.pesa}»`).join('; '); if (v === 3) throw new Error(`ANIMO ${lang.toUpperCase()}: después de dos vueltas sigue pesando (${que}). El libro no sale así: se escribe a mano o se escoge otro.`);
    dice(`   🕊️  Ánimo ${lang.toUpperCase()}: pesa (${que}); se escribe otra vez (${v} de 2)`); const r = await escribe(avisoDeLoQuePesa(pesa, lang, kids)); vueltas.push(r); c = r.data;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cat, ...resto] = process.argv.slice(2), kids = resto.includes('--kids'), llano = (t) => String(t || '').normalize('NFKD').replace(/[^\x00-\x7F]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const dela = ['/tmp/triggui-batch.jsonl', '/tmp/triggui-book.json'].filter((f) => fs.existsSync(f)).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').concat(f.endsWith('.json') ? [fs.readFileSync(f, 'utf8')] : [])).flatMap((l) => { try { const o = JSON.parse(l); return o && o.titulo ? [o] : []; } catch { return []; } });
  if (!dela.length) { console.log('🕊️ ánimo: sin libros en la corrida (nada que revisar)'); process.exit(0); }
  const libros = JSON.parse(fs.readFileSync(cat, 'utf8')).libros || []; let mal = 0; const vistos = new Set();
  for (const o of dela) { const s = o.slug || llano(o.titulo); if (vistos.has(s)) continue; vistos.add(s); const b = libros.find((x) => x._slug === s) || libros.find((x) => llano(x.titulo) === llano(o.titulo)); if (!b) { console.log('🕊️ ánimo:', o.titulo, 'no está en el catálogo (lo dice la puerta de calidad)'); continue; }
    const r = loQuePesaDelLibro(b, kids); if (!r.length) { console.log('🕊️ ánimo: 🟢', b.titulo); continue; } mal++; console.log('🕊️ ánimo: 🔴', b.titulo); for (const x of r) console.log(`   ${x.lang} · ${x.campo} · «${x.pesa}» · ${x.texto.slice(0, 200)}`); }
  if (mal) { console.log('\n🔴 El texto deja peor a quien lo lee: no se publica. Se corrige a mano o se vuelve a correr.'); process.exit(1); }
}
