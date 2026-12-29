#!/usr/bin/env node
// La voz de Triggui, la misma en la app, la Espiral, la página del libro, los correos y WhatsApp (22 dic 2026, encargo de Badir de las
// 7:23: máxima congruencia). Lo que se lee en pantalla no usa palabras que ya se retiraron. El documento: «La voz de Triggui», en el
// Cerebro (temas/triggui/documentos/2026-12-22_la-voz-de-triggui.md). El sitio tiene la suya: triggui.com/scripts/prueba-sitio.mjs.
// Correr: node scripts/test-voz.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVOS = ["public/index.html", "public/mi/index.html", "public/espiral/index.html", "public/espiral/spiral.js", "public/radio.js", "scripts/build-editions.py", "scripts/paginas_medios.py", "scripts/templates/og-pieza.html", "scripts/templates/og-video.html",
  "apps-script/Triggui Correos Semanales.js", "apps-script/Triggui WhatsApp.js", "apps-script/Triggui Puertas.js", "apps-script/Triggui Stripe.js", "apps-script/Triggui Ensayos.js"];
const NO = [
  [/\bchispas?\b|\bsparks?\b/i, "«chispa» se retiró: idea, señal o libro"], [/fricci[oó]n|\bfriction\b/i, "jerga: «fricción»"], [/micro-?h[aá]bito|micro-?habit/i, "jerga: «micro-hábito»"], [/\binsights?\b/i, "jerga: «insight»"],
  [/\bsin tarjeta\b|\bno card\b/i, "es ambiguo: «sin datos de pago»"], [/\busted\b|\bustedes\b(?! cuál)/i, "se habla de tú (de ustedes, solo a la familia: «¿A ustedes cuál?»)"], [/(^|[^\wáéíóúñ/])([Tt]u|[Mm]i|[Ll]a) espiral\b|\b([Yy]our|[Mm]y) spiral\b/, "«Tu Espiral» lleva mayúscula"],
  [/\bracha acumulada\b/i, "es «Tu racha»"], [/suscr[ií]bete por \$|quiero suscribirme/i, "sin venta dentro de la app"], [/edici[oó]n viva|living edition/i, "para el cliente es «el libro»"], [/\bcombos?\b/i, "para el cliente son «los que te gustaron»"], [/ — /, "sin rayas largas"],
  // 28 de diciembre de 2026, 12:30, decisión de Badir: Triggui no proyecta duda ni miedo, y tampoco exagera; dice solo lo que es, con un toque de optimismo sano. El respeto va en la regla (dejar de escribir), no en el tono.
  [/\bno s[eé] si (te|les|lo|la|esto|est[aá]s)\b|\bno (quiero|queremos|quisiera) (ser|molestar|abrumar|insistir|quitarte)\b|\bperd[oó]n(a|ar|en)? (por|que|la)\b|\bdisculpa|\blamentamos\b|\blo sentimos\b|\bojal[aá] (te|les)\b|\besper(o|amos) que (te|les) (guste|sirva)|\b(te|los) extra[ñn]a(mos|ba)|\bsigues ah[ií]\b|\bno te vayas\b|\bqu[eé] (pena|l[aá]stima)\b|\bdejo de escribirte\b|\bno te molesto\b|\bcan't tell if\b|\bnot sure if\b|\bdon't want to (be|bother)\b|\bsorry\b|\bapologi[sz]e|\bhope you (like|enjoy)\b|\bmiss you\b|\bsad to see you\b/i, "proyecta duda: di qué trae y para qué sirve"],
  // Mismo día, 12:49: una condición, un reclamo o una prisa le despiertan el orgullo a quien lee, y dice que no aunque le guste. Lo que pasa después se dice cuando lo pregunta o cuando le quita un miedo (que no se le cobra).
  [/\bsi no (me |nos |lo |la )?(contest|respond|toc[ao]|elig|abre|abren|dices|dicen)|\bno (me |nos |lo |la )?(has|han) (contestado|abierto|tocado|le[ií]do|respondido)|\bllevas (\S+ ){0,3}sin\b|\bhace (\S+ ){0,3}que no\b|(?<![\wáéíóúñ])[uú]ltim[ao] (oportunidad|aviso|llamada)|\bno te (lo |la |los |las )?(vayas a )?(pierdas|perder)\b|\bvas a perder\b|\bdate prisa\b|\bap[uú]rate\b|\bs[oó]lo por hoy\b|\bantes de que (se acabe|sea tarde)|\bde lo contrario\b|\btienes que (contestar|responder|elegir|decidir)|\bif you don'?t (answer|reply|respond|tap|choose)|\byou haven'?t (answered|opened|replied|read|tapped)|\blast (chance|call)\b|\bfinal notice\b|\bdon'?t miss\b|\bhurry up\b|\bonly today\b|\bbefore it'?s too late|\bor else\b/i, "condiciona, reclama o apura: ofrece y suelta"],
  [/\bincre[ií]bles?\b|\bespectacular|\brevolucionari[oa]|\bcambiar[aá] tu vida|\bte va a cambiar la vida|\bel mejor (libro|producto) del\b|\bgarantizad[oa]|\bamazing\b|\bincredible\b|\blife-changing\b|\bchange your life\b/i, "exagera: solo lo que es"]
];
// Lo que no lee el cliente: comentarios, avisos de la consola, registros y nombres internos.
const sinComentarios = (s, py) => s.replace(/<!--[\s\S]*?-->/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ").replace(py ? /(^|\n)[ \t]*#[^\n]*/g : /(^|[^:"'`\\])\/\/[^\n]*/g, "$1 ").replace(/"""[\s\S]{0,4000}?"""/g, (d) => (/<(html|div|style|script|p|span|button)\b/i.test(d) ? d : " "))
  .replace(/(console\.\w+|Logger\.log|print|track|gtag|errores\.push|log)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, " ");
const texto = (t) => t.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&([aeiou])acute;/gi, (_, v) => ({ a: "á", e: "é", i: "í", o: "ó", u: "ú" })[v.toLowerCase()]).replace(/&ntilde;/g, "ñ");
const DE_ADENTRO = [/^\/_vercel\//, /^Triggui Email · Espejo de la Edición Viva$/, /\$\.\w+\.style\b/];   // una dirección, el nombre interno del estilo del correo y un pedazo de código entre dos textos
let malas = 0, vistos = 0;
for (const f of ARCHIVOS) {
  const s = sinComentarios(fs.readFileSync(path.join(RAIZ, f), "utf8"), f.endsWith(".py")), trozos = [];
  for (const m of s.matchAll(/'((?:[^'\\\n]|\\.){4,600})'|"((?:[^"\\\n]|\\.){4,600})"|`((?:[^`\\]|\\.){4,2000})`|>([^<>{}\n]{4,400})</g)) { const t = texto(m[1] || m[2] || m[3] || m[4]); if (/[a-záéíóúñ]{2,}[ .,]+[a-záéíóúñ]{1,}/i.test(t) && !/^[\w-]+(\s[\w-]+)*$/.test(t.replace(/[áéíóúñ]/gi, "")) || />|<|[áéíóúñ¿¡]/.test(t)) if (!DE_ADENTRO.some((r) => r.test(t))) trozos.push(t); }
  vistos += trozos.length;
  for (const t of trozos) for (const [re, por] of NO) { const m = re.exec(t); if (m) { malas++; console.log(`✘ ${f}: ${por}\n    «${t.slice(Math.max(0, m.index - 40), m.index + 70).replace(/\s+/g, " ")}»`); } }
}
// Las páginas con que se cuenta cada libro, y la frase que va debajo de su portada (C1090, 29 de diciembre de 2026).
for (const f of ["public/paginas.json", "public/paginas-kids.json"]) for (const [k, x] of Object.entries(JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8")).libros)) for (const t of [...x.p, ...x.P, x.e, x.E]) { vistos++; const l = t.replace(/\*/g, ""); for (const [re, por] of NO) { const m = re.exec(l); if (m) { malas++; console.log(`✘ ${f}, ${k}: ${por}\n    «${l}»`); } } }
// Los pies de las melodías y de los videos (27 de diciembre de 2026: 843 hablaban de crítico, «una pieza que evoca conexión»; uno decía «conversa con el tagline»). Dicen algo que se ve, se oye o se hace.
// Los videos no van en el catálogo ligero: se leen del catálogo completo, junto con las dos reservas («cajón de emergencia»). Si el catálogo está a la mano y no se vio ni un video, la prueba falla: no estaría mirando.
const CRITICO = /\bevoca|\binvita[a-z]* a\b|\bresuena|\bresonando|\bideal para\b|\bperfecta? para (?:la|acompa)|\baporta\b|\btransmite|\batm[oó]sfera|\btagline\b|elegida a mano|sin robar|\bevokes?\b|\binvites? (?:to|reflection)|\bresonat|\bideal for\b|\bbrings a sense| [—–] /i;
const CRITICO_VIDEO = /\bexplora[n]?\b|\breflexion|\bcomparte[n]?\b|\bprofundiza|la importancia de|\bofrece[n]?\b|\baborda\b|\bluminosa\b|esta edici[oó]n|\bexplores?\b|\breflects?\b|\bshares?\b|\bdelves?\b|the importance of|this edition/i;
const DE = [process.env.CATALOGO && path.dirname(process.env.CATALOGO), path.join(RAIZ, "..", "triggui-content"), path.join(RAIZ, "triggui-content")].filter(Boolean).find((d) => fs.existsSync(path.join(d, "contenido.json")));
const lee = (f) => JSON.parse(fs.readFileSync(f, "utf8")), FUENTES = ["public/catalogo.json", "public/catalogo-kids.json"].map((f) => lee(path.join(RAIZ, f)).libros);
if (DE) { FUENTES.push(...["contenido.json", "contenido_kids.json"].map((f) => lee(path.join(DE, f)).libros)); for (const [f, campo] of [["video_emergencia.json", "_video"], ["musica_emergencia.json", "_musica"]]) FUENTES.push(Object.entries(lee(path.join(DE, f)).ejes).map(([eje, C]) => ({ titulo: `la reserva, ${eje}`, [campo]: { candidatos: C } }))); }
// «En ocho minutos» dice los mismos que enseña la página del video.
const NUM = ["", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiún", "veintidós", "veintitrés", "veinticuatro", "veinticinco"];
const NUM_EN = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "twenty-one", "twenty-two", "twenty-three", "twenty-four", "twenty-five"];
// Con horas también: «una hora y veinte minutos». De media hora para arriba se redondea al decirlo: vale una diferencia de tres.
const otrosMinutos = (c, k) => { const t = c[k] || "", es = k === "pie", m = (es ? /([a-záéíóúñ]+) minutos?\b/i : /([a-z]+(?:-[a-z]+)?)[ -]minutes?\b/i).exec(t), n = m ? (es ? NUM : NUM_EN).indexOf(m[1].toLowerCase()) : -1, h = (es ? /\b(una|dos|tres) horas? (?:y|con) [a-záéíóúñ]+ minutos/i : /\b(an|one|two|three) hours? and [a-z-]+ minutes/i).exec(t);
  const dice = n + (h ? 60 * ({ una: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3 })[h[1].toLowerCase()] : 0), son = Math.max(1, Math.round(c.dur / 60)); return c.dur && n > 0 && !/menos de|under a/i.test(t) && (dice < 30 ? dice !== son : Math.abs(dice - son) > 3); };
let pies = 0, videos = 0; for (const L of FUENTES) for (const b of L) for (const [campo, tope] of [["_musica", 90], ["_video", 110]]) { const C = (b[campo] && b[campo].candidatos) || [], ya = new Set();
  for (const c of C) for (const k of ["pie", "pie_en"]) { const t = c[k] || ""; pies++; if (campo === "_video") videos++; const m = CRITICO.exec(t) || (campo === "_video" && CRITICO_VIDEO.exec(t)), r = campo === "_video" && otrosMinutos(c, k); if (!t || m || r || t.length > tope || ya.has(t)) { malas++; console.log(`✘ ${b.titulo}, «${c.cancion || c.titulo}»: ${!t ? "sin " + k : m ? "habla de crítico" : r ? `dice otros minutos (son ${Math.max(1, Math.round(c.dur / 60))})` : t.length > tope ? "muy largo" : "repetido en el mismo libro"}\n    «${t}»`); } ya.add(t); } }
if (DE && !videos) { malas++; console.log("✘ no se vio ni un pie de video: la prueba no está mirando donde debe"); }
vistos += pies;
if (malas) { console.log(`🔴 ${malas} frases fuera de la voz`); process.exit(1); }
console.log(`🟢 la voz de Triggui, en ${ARCHIVOS.length} archivos y ${vistos} textos${DE ? `; ${videos / 2} videos, con sus pies` : ""}`);
