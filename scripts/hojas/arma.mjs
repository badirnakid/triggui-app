// «Te abrí un libro» (C1090): las páginas de cada libro. Junta lo escrito a mano en scripts/hojas/textos-*.txt con el catálogo y arma public/paginas.json y public/paginas-kids.json: lo que leen la app,
// la página de cada libro, el robot, el correo y el sitio. Con ese archivo se puede contar un libro entero sin esperar el catálogo, que pesa veinte veces más.
//   node scripts/hojas/arma.mjs            revisa, arma y escribe
//   node scripts/hojas/arma.mjs --revisa   no escribe: dice qué está mal o qué no está al día, y sale con 1
// También deja un archivo por libro (public/paginas/<libro>.json y public/paginas-kids/<libro>.json, mil letras cada uno): a quien llega por la liga de un libro, la app le enseña su primera página con ese.
// Cada libro, en tres renglones (o cinco, si trae su propia frase del final):
//   @<libro> 🎾👋🧹🌱 ~caso    su nombre, un dibujito por página y su forma (FORMAS, abajo)
//   es De niño, … | Los demás se iban. | … *más que nadie*.      de dos a cuatro páginas; lo que va entre asteriscos, solo en la última, es lo que se subraya
//   en …                        las mismas páginas, en inglés
//   =es … / =en …               opcional: la frase que va debajo de la portada. Si no, la cuarta del libro
// Las reglas: se entiende a la primera (la primera página dice de quién habla, cada una es una oración completa y en orden, y la última dice la idea completa); lo cuenta Triggui con sus palabras, nunca entre comillas; una página no adelanta el título ni el autor; no habla del libro desde afuera; no pregunta ni deja tarea.
// Un libro sin escribir sale con sus propias frases (de(b), abajo): nunca se queda sin páginas. Los nuevos los escribe scripts/hojas/nuevas.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, '..', '..'), PUB = path.join(RAIZ, 'public');
/** Las maneras de contar un libro. Todas se entienden a la primera; lo que cambia es por dónde empieza y en qué acaba, para que nadie se aprenda la receta (Badir, 30 de diciembre de 2026, 09:14: «no quiero que sea tan rígida
 *  la regla que sea predecible, ah ya encontré el patrón, me da el inicio, el no sé qué y el final»). Ninguna pasa de TOPE del total, y en la lista del lunes nunca van dos iguales seguidas (mezcla). */
export const FORMAS = {
  caso: 'a alguien le pasa algo, y al final se sabe en qué acabó',
  final: 'empieza por el final: primero lo que acabó pasando, y luego cómo llegó ahí',
  idea: 'dice la idea desde la primera página, sin misterio, y luego la cuenta con algo que pasó',
  dato: 'empieza con un número o con un hecho que sorprende, y luego de dónde salió',
  cosa: 'el protagonista es una cosa, un lugar o un animal, no una persona',
  tu: 'le pasa a quien lee, de tú, con algo que a cualquiera le ha pasado',
  dos: 'dos cosas lado a lado: una sale de una manera y la otra de otra',
  lista: 'varias cosas seguidas en la primera página, y las demás dicen qué tienen que ver',
  imagina: 'empieza con la palabra Imagina, y pone enfrente algo que se ve',
  voz: 'empieza con algo que alguien dice, sin comillas y diciendo quién lo dice',
};
export const TOPE = { adultos: .45, kids: .6 };
/** La lista del lunes, con las formas repartidas parejo de principio a fin: el primero se queda primero, cada forma conserva su orden, y dos iguales no van seguidas mientras alcance. */
export function mezcla(lista, forma) {
  const N = lista.length, grupos = {}; lista.forEach((k) => (grupos[forma(k)] = grupos[forma(k)] || []).push(k)); const r = [], F = forma(lista[0]);
  const faltan = Object.entries(grupos).flatMap(([f, g]) => g.map((k, i) => [(i + (f === F ? 0 : .5)) * N / g.length, k])).sort((x, y) => x[0] - y[0] || lista.indexOf(x[1]) - lista.indexOf(y[1])).map((x) => x[1]);
  while (faltan.length) { const u = r.length ? forma(r[r.length - 1]) : '', i = faltan.findIndex((k) => forma(k) !== u); r.push(...faltan.splice(Math.max(0, i), 1)); } return r;
}
export const clave = (b) => (b && b._slug) || String((b && b.titulo) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const dibujos = (s) => [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(s.trim())].map((x) => x.segment).filter((x) => x.trim());

/** Lee los textos. { slug: { d:[…], f, es:[…], en:[…], ees, een, donde } } */
export function lee(archivos) {
  const r = {}, mal = [];
  for (const f of archivos) { let b = null, k = ''; fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => { const donde = path.basename(f) + ':' + (i + 1); if (!l.trim() || l.startsWith('#')) return;
    let m = /^@(\S+)\s+(.+?)(?:\s+~(\S+))?$/.exec(l); if (m) { k = m[1]; if (r[k]) mal.push(donde + ' repetido: ' + k); b = r[k] = { d: dibujos(m[2]), f: m[3], donde }; return; } m = /^(=?)(es|en) (.+)$/.exec(l); if (!m || !b) { mal.push(donde + ' no se entiende: ' + l.slice(0, 60)); return; }
    if (m[1]) b['e' + m[2]] = m[3].trim(); else b[m[2]] = m[3].split('|').map((x) => x.trim()); }); }
  return { r, mal };
}
const llano = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Palabras del título que no adelantan nada: son del tema y salen en cualquier plática
const COMUNES = new Set('como cosas about anyone before being business camino carta change contra cuando desde donde everything experiencias forma formas guia historia ideas libro life living lograr mejor mundo negocios nunca otra otras para people perder personal pequeno poder power primero propuestas quiero secreto secretos should siempre sobre start story tenido think tiempo todas todo todos together trabajar trabajo under vida viaje viento world never ever tener haces cambiar pequenas conversaciones importantes little night first years great house'.split(' '));
// Donde el nombre es parte del cuento y no se puede contar sin él, o la palabra es el tema: se revisó a mano
const PERMITE = { 'excelencia-interior': ['libro', 'book'], '365-days-with-self-discipline': ['libro'], 'como-la-vida-imita-al-ajedrez': ['ajedrez', 'chess'], 'juntos-el-poder-de-la-conexion-humana': ['lonely'], 'el-gato-que-amaba-los-libros': ['libros', 'books'], 'lecciones-de-liderazgo-creativo': ['disney'], 'el-tallador-del-diamante': ['diamond'], 'el-valor-del-silencio': ['silencio', 'silence'], 'tu-supercerebro': ['brain'] };
// En Kids el cuento se adivina antes de la portada, y es parte del juego: lo que no se adelanta es el nombre de quien sale en ella
const NOMBRES = new Set('alicia alice babá baba blancanieves caperucita cenicienta charlie cinderella clifford corduroy emil fancy frederick geronimo grufalo gruffalo heidi horton james jorge george junie karlsson kid matilda moomin mumin nadarin nancy nicolas nicholas olivia pan peter pippi pulgarcito stilton swimmy tutu'.split(' '));
// Que se entienda a la primera (Badir, 30 de diciembre de 2026, 00:10): la primera página dice de quién o de qué habla; nunca empieza con «él», «se» o «eso»
const SIN_QUIEN = { es: /^(el (?=(se|no|lo|la|le|ya|era|fue|es|tenia|iba|solo|tambien|nunca|siempre)\b)|ella|ellos|ellas|eso|esto|ese|esa|se|lo|le|les|me|te|nos|y|pero|asi|ya|tampoco|tambien|entonces)\b/, en: /^(he|she|they|that|this|and|but|so|then|his|her|their)\b/ };
/** Lo que está mal en un libro. */
export function revisa(k, x, b, kids) {
  const mal = [], tope = kids ? 80 : 96, di = (t) => mal.push(`${x.donde} ${k}: ${t}`); if (!x.es || !x.en) return [`${x.donde} ${k}: falta un idioma`];
  if (!FORMAS[x.f]) di(`su forma no es ninguna de ${Object.keys(FORMAS).join(', ')}: ${x.f}`);
  if (x.es.length !== x.en.length) di(`${x.es.length} páginas en español y ${x.en.length} en inglés`); if (x.es.length < 2 || x.es.length > 4) di('lleva de dos a cuatro páginas'); if (x.d.length !== x.es.length) di(`${x.d.length} dibujitos para ${x.es.length} páginas: ${x.d.join(' ')}`);
  for (const l of ['es', 'en']) { const P = x[l], todo = llano(P.join(' ').replace(/\*/g, '')), quien = llano([b.autor, l === 'en' ? b.titulo_en || b.titulo : b.titulo].join(' '));
    if (SIN_QUIEN[l].test(llano(P[0])) && !(x.f === 'tu' && /^te\b/.test(llano(P[0])))) di(`${l} 1: empieza sin decir de quién habla: ${P[0]}`);
    P.forEach((t, i) => { const limpio = t.replace(/\*/g, ''), n = (t.match(/\*/g) || []).length; if (n !== (i === P.length - 1 ? 2 : 0)) di(`${l} ${i + 1}: ${i === P.length - 1 ? 'la última lleva una sola marca' : 'solo la última va marcada'}`); if (/\*\s|\s\*[.!]?$|\*\*/.test(t.replace(/\*([^*]*)\*/, (m, a) => (/^\s|\s$/.test(a) ? '* ' : 'x')))) di(`${l} ${i + 1}: la marca lleva un espacio de más`);
      if (limpio.length > tope) di(`${l} ${i + 1}: ${limpio.length} letras (caben ${tope})`); if (!/[.!…]$/.test(limpio)) di(`${l} ${i + 1}: no termina en punto: ${limpio.slice(-20)}`); if (/[—–«»“”"]/.test(limpio)) di(`${l} ${i + 1}: raya o comillas`); if (/[?¿]/.test(limpio)) di(`${l} ${i + 1}: pregunta`); if (/\s{2}/.test(limpio)) di(`${l} ${i + 1}: dos espacios`); });
    if (!(PERMITE[k] || []).includes('libro') && /\b(este|el) libro\b|\bthis book\b|\bthe author\b|\bautor(a)?\b/.test(todo)) di(`${l}: habla del libro desde afuera`);
    for (const p of new Set(quien.match(/[a-z0-9]{4,}/g) || [])) if ((kids ? NOMBRES.has(p) : p.length > 4 && !COMUNES.has(p)) && !(PERMITE[k] || []).includes(p) && new RegExp('\\b' + p + '\\b').test(todo)) di(`${l}: adelanta «${p}»`); }
  return mal;
}
/** Las páginas de un libro que nadie ha escrito: sus propias frases, las que no preguntan ni dejan tarea. */
export function deSusFrases(b, l) {
  const F = (l === 'en' && Array.isArray(b.frases_en) && b.frases_en.length === 4 ? b.frases_en : b.frases) || [], N = ((b._nucleus || {})[l === 'en' ? 'edition_blocks_en' : 'edition_blocks_es']) || [], parte = (t) => { const m = /^(\S+)\s+([\s\S]+)$/.exec(String(t || '').trim()); return m && !/[\p{L}\p{N}]/u.test(m[1]) ? [m[1], m[2]] : ['📖', String(t || '').trim()]; };
  const P = F.slice(0, 3).filter((t) => t && !/\?\s*$/.test(t)), T = (P.length > 1 ? P : F.slice(0, 3)).map(parte), i = F.indexOf((P.length > 1 ? P : F.slice(0, 3))[T.length - 1]), m = (N[i] || {}).marca, u = T[T.length - 1]; if (u) { const a = m ? u[1].indexOf(m) : -1; u[1] = a >= 0 ? u[1].slice(0, a) + '*' + m + '*' + u[1].slice(a + m.length) : u[1].replace(/(\S+?)([.!…]?)$/, '*$1*$2'); } return T;
}
const conMarca = (t, m) => { const s = String(t || '').trim().replace(/^[^\p{L}\p{N}¿¡]+\s+/u, ''), i = m ? s.toLowerCase().indexOf(m.toLowerCase()) : -1; return i < 0 ? s : s.slice(0, i) + '*' + s.slice(i, i + m.length) + '*' + s.slice(i + m.length); };
const TAREA = /\?\s*\*?$|^\W*(escribe|toma|haz|busca|pon|respira|anota|deja|llama|di|cuenta|write|take|make|look|put|breathe|leave|call|tell)\b/i;
/** La frase del final: la suya si la trae escrita; si no, la cuarta del libro, con lo que se le subraya. A un libro que nadie ha escrito se le escoge una que no pregunte ni deje tarea. */
function eco(b, x, l) { const suya = x && x['e' + l]; if (suya) return suya; const en = l === 'en' && Array.isArray(b.frases_en) && b.frases_en.length === 4, F = en ? b.frases_en : b.frases, N = ((b._nucleus || {})[en ? 'edition_blocks_en' : 'edition_blocks_es'] || [])[3]; if (!x && TAREA.test(F[3])) { const og = (en && (b.frases_og_en || []).length ? b.frases_og_en : b.frases_og) || [], i = [0, 1, 2].find((i) => !TAREA.test(F[i])); const o = og.find((t) => t && !TAREA.test(t)); if (o || i !== undefined) return o ? conMarca(o, '') : conMarca(F[i], ''); } return conMarca(F[3], N && N.phrase === F[3] ? N.marca : ''); }
const portada = (p) => { const m = p && /\/portadas\/(.+\.640\.webp)$/.exec(p.src || ''); return m ? { i: m[1], z: [p.w, p.h] } : p && p.src ? { i: p.src, z: [p.w || 2, p.h || 3] } : {}; };
/** Un libro como lo leen todos: t, título; a, autor; c, colores; w, sus cuatro palabras; d, dibujitos; f, su forma; p, páginas; e, la frase del final; i y z, su portada; s, papel, tinta y acento. En mayúscula, lo de inglés. */
export function ficha(b, x) {
  const st = (b.tarjeta || {}).style || {}, es = x ? x.es : deSusFrases(b, 'es').map((y) => y[1]), en = x ? x.en : deSusFrases(b, 'en').map((y) => y[1]), n = Math.min(es.length, en.length), o = { t: b.titulo, T: b.titulo_en || b.titulo, a: b.autor, c: b.colores, w: b.palabras, W: b.palabras_en && b.palabras_en.length === 4 ? b.palabras_en : b.palabras, d: x ? x.d : deSusFrases(b, 'es').slice(0, n).map((y) => y[0]), ...(x && x.f ? { f: x.f } : {}), p: x ? es : es.slice(0, n), P: x ? en : en.slice(0, n), e: eco(b, x, 'es'), E: eco(b, x, 'en'), ...portada(b.portada_app), s: [st.paper, st.ink, st.accent] };
  const g = b.edicion_en; if (g) { const q = portada(g.portada_app), y = g.style || st; o.en = { c: g.colores || b.colores, ...q, s: [y.paper, y.ink, y.accent] }; } if (!x) o.x = 1; return o;
}
/** Los archivos de texto de una casa. */
export const textos = (kids, aqui = AQUI) => fs.readdirSync(aqui).filter((f) => (kids ? /^textos-kids.*\.txt$/ : /^textos-(adultos|nuevos).*\.txt$/).test(f)).sort().map((f) => path.join(aqui, f));
export const SALIDAS = [[false, 'catalogo.json', 'paginas.json'], [true, 'catalogo-kids.json', 'paginas-kids.json']];
/** Los del lunes por WhatsApp (lunes.txt): { adultos: […], kids: […] }, en su orden. */
export function delLunes(de = path.join(AQUI, 'lunes.txt')) { const r = { adultos: [], kids: [] }; let q = ''; for (const l of fs.readFileSync(de, 'utf8').split('\n').map((x) => x.trim())) { if (!l || l[0] === '#') continue; if (l[0] === '@') { q = l.slice(1); if (!r[q]) throw new Error('lunes.txt: no conozco @' + q); } else r[q].push(l); } return r; }
/** El de cada jueves (jueves.txt): { '2027-01-07': 'tiende-tu-cama', … }. */
export function delJueves(de = path.join(AQUI, 'jueves.txt')) {
  const r = {}; for (const l of fs.readFileSync(de, 'utf8').split('\n').map((x) => x.trim())) { if (!l || l[0] === '#') continue; const m = /^(\d{4}-\d\d-\d\d) ([a-z0-9-]+)$/.exec(l); if (!m || new Date(m[1] + 'T12:00:00Z').getUTCDay() !== 4) throw new Error('jueves.txt: no es un jueves con su libro: ' + l); if (r[m[1]]) throw new Error('jueves.txt: dos veces ' + m[1]); r[m[1]] = m[2]; } return r;
}
/** Arma los tres, y uno por libro. { archivos: {nombre: texto}, sueltas: {nombre: texto}, mal: […], sin: […], formas: { adultos: { caso: 77, … }, kids: {…} } } */
export function arma() {
  const archivos = {}, sueltas = {}, mal = [], sin = [], sobran = [], lunes = delLunes(), salen = { v: 1 }, formas = {}, deQue = {};
  for (const [kids, de, a] of SALIDAS) { const L = JSON.parse(fs.readFileSync(path.join(PUB, de), 'utf8')).libros, { r, mal: m } = lee(textos(kids)), libros = {}, primeras = {}; mal.push(...m);
    for (const b of L) { const k = clave(b), x = r[k]; if (x) { mal.push(...revisa(k, x, b, kids)); for (const l of ['es', 'en']) { const p = l + llano(x[l] ? x[l][0] : ''); if (primeras[p]) mal.push(`${x.donde} ${k}: empieza igual que ${primeras[p]}`); primeras[p] = k; } } else sin.push(k); libros[k] = ficha(b, x); if (x && TAREA.test(libros[k].e)) mal.push(`${k}: la frase del final pregunta o deja tarea: ${libros[k].e}`); }
    for (const k of Object.keys(r)) if (!libros[k]) sobran.push(k); archivos[a] = JSON.stringify({ v: 1, libros }) + '\n'; for (const [k, x] of Object.entries(libros)) sueltas[a.replace('.json', '/') + k + '.json'] = JSON.stringify({ v: 1, libros: { [k]: x } }) + '\n';
    const q = kids ? 'kids' : 'adultos', cuenta = (formas[q] = {}); for (const [k, x] of Object.entries(libros)) if (x.f) { cuenta[x.f] = (cuenta[x.f] || 0) + 1; if (lunes[q].includes(k)) deQue[k] = x.f; }
    const repe = lunes[q].filter((k, i) => lunes[q].indexOf(k) !== i), nadie = lunes[q].filter((k) => libros[k] && libros[k].x); if (repe.length) mal.push('lunes.txt: dos veces ' + repe.join(', ')); if (nadie.length) mal.push('lunes.txt: sin sus páginas escritas, ' + nadie.join(', '));
    sobran.push(...lunes[q].filter((k) => !libros[k]).map((k) => k + ' (lunes.txt)')); salen[q] = mezcla(lunes[q].filter((k) => libros[k]), (k) => deQue[k]); if (salen[q].length < 24) mal.push(`lunes.txt: quedan ${salen[q].length} de ${q}, y hacen falta veinticuatro`); }
  // Los que tienen su propia página de melodía o de video: el robot del WhatsApp solo puede mandar las de esos (C1094). De aquí salen el libro de la semana del video, el de la melodía y «Otro libro».
  const vigentes = (kids) => new Set(JSON.parse(fs.readFileSync(path.join(PUB, SALIDAS[+kids][1]), 'utf8')).libros.map((b) => b._slug).filter(Boolean)), con = (kids, que) => { const s = vigentes(kids); return salen[kids ? 'kids' : 'adultos'].filter((k) => s.has(k) && fs.existsSync(path.join(PUB, kids ? 'kids/t' : 't', k, que, 'index.html'))); };
  salen.video = con(false, 'video'); salen.melodia = con(false, 'pieza'); salen.melodia_kids = con(true, 'pieza');
  const adultos = JSON.parse(archivos['paginas.json']).libros, J = Object.entries(delJueves()); sobran.push(...J.filter(([, k]) => !adultos[k]).map(([d, k]) => `${k} (jueves.txt, ${d})`)); for (const [d, k] of J) if (adultos[k] && adultos[k].x) mal.push(`jueves.txt: ${d}, ${k} no tiene sus páginas escritas`);
  salen.jueves = Object.fromEntries(J.filter(([, k]) => adultos[k]));   // el aviso del jueves en la app de las tiendas
  salen.formas = deQue; archivos['lunes/paginas.json'] = JSON.stringify(salen) + '\n';   // con las formas, el robot no manda dos parecidos seguidos a la misma persona
  return { archivos, sueltas, mal, sin, sobran, formas };
}
if (process.argv[1] && process.argv[1].endsWith('hojas/arma.mjs')) {
  const { archivos, sueltas, mal, sin, sobran, formas } = arma(), revisar = process.argv.includes('--revisa'), casas = SALIDAS.map(([, , a]) => a.replace('.json', '')), viejas = casas.flatMap((c) => (fs.existsSync(path.join(PUB, c)) ? fs.readdirSync(path.join(PUB, c)) : []).map((f) => c + '/' + f)).filter((f) => !sueltas[f]);
  if (revisar) { mal.push(...viejas.map((f) => 'public/' + f + ' ya no es de ningún libro')); for (const [f, t] of Object.entries({ ...archivos, ...sueltas })) { const d = path.join(PUB, f); if (!fs.existsSync(d) || fs.readFileSync(d, 'utf8') !== t) mal.push('public/' + f + ' no está al día: node scripts/hojas/arma.mjs'); } }
  if (mal.length) { console.error(mal.join('\n') + '\n' + mal.length + ' por arreglar'); process.exit(1); } if (!revisar) { for (const f of viejas) fs.unlinkSync(path.join(PUB, f)); for (const c of casas) fs.mkdirSync(path.join(PUB, c), { recursive: true }); for (const [f, t] of Object.entries({ ...archivos, ...sueltas })) fs.writeFileSync(path.join(PUB, f), t); }
  console.log('Las páginas de cada libro: ' + Object.entries(archivos).map(([f, t]) => { const j = JSON.parse(t); return `${f}, ${j.libros ? Object.keys(j.libros).length : j.adultos.length + ' y ' + j.kids.length} libros${j.video ? ` (con video, ${j.video.length}; con melodía, ${j.melodia.length} y ${j.melodia_kids.length})` : ''}, ${Math.round(t.length / 1024)} K`; }).join('; ') + (sin.length ? `; con sus propias frases: ${sin.join(', ')}` : '; todas escritas') + (sobran.length ? `; ya no están en el catálogo: ${sobran.join(', ')}` : '') + `; y uno por libro, ${Object.keys(sueltas).length}.`);
  for (const [q, c] of Object.entries(formas)) { const n = Object.values(c).reduce((a, b) => a + b, 0), L = Object.entries(c).sort((a, b) => b[1] - a[1]); console.log(`Cómo se cuentan, ${q}: ` + L.map(([f, x]) => `${f} ${x} (${Math.round(x * 100 / n)} %)`).join(', ')); for (const [f, x] of L) if (x > n * TOPE[q]) console.log(`::warning::La forma «${f}» ya es ${Math.round(x * 100 / n)} % de ${q}: pasa del tope y se vuelve predecible.`); }
}
