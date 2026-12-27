// Lo que se subraya en un libro nuevo, escogido por lo que dice y no por su lugar (Badir, 27 de diciembre de 2026, 00:30). Aprendió de las 3,554 frases y las 257 tarjetas marcadas a mano ese día
// (`marca` y [H] en contenido.json y contenido_kids.json): los pesos están en realce.json y los vuelve a sacar «entrena». Lo escrito a mano siempre manda: aquí solo se llena lo que falta.
//   node scripts/acento/realce.mjs llena <contenido.json> [otro.json …] [--ya]     las marcas que falten, y el subrayado de las tarjetas de los libros que no están escritos a mano; sin --ya, solo dice
//   node scripts/acento/realce.mjs entrena <contenido.json> <contenido_kids.json>  mide (diez partes: aprende de nueve y se prueba en la otra) y escribe realce.json
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), PESOS = path.join(AQUI, 'realce.json');
const GRAM = new Set(' a al algo ante antes así aún aunque bajo cada casi como cómo con contra cual cuál cuando cuándo de del desde después donde dónde dos e el él ella ellas ellos en entonces entre era eran eres es esa esas ese eso esos esta está están estás este esto estos fue ha hace hacer hacia han has hasta hay hoy la las le les lo los luego más me menos mi mientras mis mismo misma mucho muy nada nadie ni no nos nunca o otra otro para pero poco por porque pues que qué quien quién se sea ser si sí siempre sin sobre solo son su sus también tan tanto te ti tiene toda todas todo todos tu tú tus u un una uno unos va vez y ya yo about after again all almost always am an and any anyone are as at away back be because been before but by can could did do does don\'t down each every everybody everything for from get got had has have he her here him his how i if in instead into is isn\'t it it\'s its just let like made make me more most much my never no nobody not nothing now of off on once one only or other our out over own she so some someone something sometimes still than that that\'s the their them then there these they thing this those through to today too two until up us very was we were what when where which while who why will with without would you you\'re your '.trim().split(/\s+/));
const limpia = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}'’]/gu, '').replace(/’/g, "'"), cubo = (x, ...l) => l.findIndex((y) => x <= y), clase = (w) => !w ? 'x' : GRAM.has(w) ? w : /\d/.test(w) ? '#' : '*';
const cola3 = (w) => GRAM.has(w) || !w ? '' : w.slice(-2);
/** La frase sin su dibujito, en palabras: w, como se ve; k, limpia; fin, el signo con que cierra. */
export const palabras = (t) => String(t).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\u{1F3FB}-\u{1F3FF}\s]+/u, '').replace(/\s+/g, ' ').trim().split(' ').map((w) => ({ w, k: limpia(w), fin: (/[.,;:!?…]+["”»)]*$/.exec(w) || [''])[0].charAt(0), abre: /^[¿¡«“"(]/.test(w) }));
/** Los acentos posibles de una frase: de una a seis palabras seguidas, dentro de una misma oración. */
export function posibles(ws) { const r = []; for (let s = 0; s < ws.length; s++) for (let e = s; e < Math.min(ws.length, s + 6); e++) { if (e > s && /[.;:!?…]/.test(ws[e - 1].fin)) break; if (ws.slice(s, e + 1).some((x) => x.k && !GRAM.has(x.k)) || e === s) r.push([s, e]); } return r; }
function rasgos(ws, s, e, l) {
  const n = ws.length, a = ws[s - 1], b = ws[e + 1], p = ws[s], u = ws[e], q = e - s + 1, dentro = ws.slice(s, e + 1), con = dentro.filter((x) => !GRAM.has(x.k)), o = (i) => { let c = 0; for (let j = 0; j < i; j++) if (/[.;:!?…]/.test(ws[j].fin)) c++; return c; }, mia = o(s), oraciones = o(n - 1) + 1, ini = !a || /[.;:!?…]/.test(a.fin), fin = !!/[.;:!?…]/.test(u.fin) || !b, preg = ws.slice(e).find((x) => /[.!?…]/.test(x.fin))?.fin === '?';
  const f = ['n' + q, 'c' + con.length, 'L' + cubo(con.reduce((t, x) => t + x.k.length, 0), 4, 7, 10, 14, 19, 99), 'p' + cubo(s / n, 0, .2, .4, .6, .8, 1), 'i' + ini, 'f' + fin, 'if' + ini + fin, 'o' + Math.min(mia, 3) + '/' + Math.min(oraciones, 4), 'uo' + (mia === oraciones - 1) + fin, 'q' + preg, 'qf' + preg + fin, 'P' + clase(p.k), 'U' + clase(u.k), 'A' + (a ? clase(a.k) + (a.fin || '') : '^'), 'B' + (b ? clase(b.k) : '$') + (u.fin || ''), 'Af' + (a ? a.fin || '-' : '^'), 'Uf' + (u.fin || '-'), 'PU' + clase(p.k) + '_' + clase(u.k), 'Pc' + cola3(p.k), 'Uc' + cola3(u.k), 'AP' + (a ? clase(a.k) : '^') + '_' + clase(p.k), 'coma' + dentro.slice(0, -1).some((x) => x.fin), 'may' + dentro.some((x, i) => (i + s > 0) && !(i + s && /[.!?…]/.test(ws[i + s - 1].fin)) && /^\p{Lu}/u.test(x.w)), 'N' + cubo(n, 5, 8, 11, 15, 99) + 'q' + q];
  for (const x of con) f.push('w' + x.k.replace(/(es|s)$/, '')); return f.map((x) => l + x);
}
/** Los subrayados posibles de un párrafo: cada oración y, de las que llevan coma, punto y coma o dos puntos, cada pedazo. [texto, oración, de cuántas, entera] */
export function trozos(p) {
  const t = String(p).replace(/\[\/?H\]/g, '').replace(/\s+/g, ' ').trim(), os = t.split(/(?<=[.!?…]["”»)]?)\s+(?=[\p{Lu}¿¡«“"(\d])/u), r = [];
  os.forEach((o, i) => { r.push([o, i, os.length, true, i ? os[i - 1] : '']); const cs = o.split(/(?<=[,;:])\s+/); if (cs.length > 1) for (let a = 0; a < cs.length; a++) for (let b = a; b < cs.length; b++) if (b - a < cs.length - 1) { const c = cs.slice(a, b + 1).join(' ').replace(/[,;:]$/, ''); if (c.split(' ').length >= 3) r.push([c, i, os.length, false, a ? cs[a - 1] : i ? os[i - 1] : '', a === 0, b === cs.length - 1]); } });
  return r.filter((x) => x[0].split(' ').length <= 20);
}
function rasgosT([t, i, n, entera, antes, abre, cierra], cual, l) {
  const ws = palabras(t), q = ws.length, inv = /^(Abre|Abran|Open|Lee |Lean|Read|Siéntate|Siéntense|Sit |Acérquense)/.test(t);
  const f = ['n' + cubo(q, 3, 5, 7, 9, 11, 13, 16, 99), 'i' + Math.min(i, 5), 'r' + cubo(i / Math.max(1, n - 1), 0, .34, .67, .99, 1), 'u' + (i === n - 1), 'e' + entera, 'ec' + entera + !!abre + !!cierra, 'P' + clase(ws[0].k), 'P2' + clase(ws[0].k) + '_' + clase((ws[1] || {}).k), 'U' + cola3(ws[q - 1].k), 'tu' + ws.some((x) => /^(tú|tu|tus|te|ti|contigo|you|your)$/.test(x.k)), 'no' + ws.some((x) => /^(no|nadie|nada|nunca|not|never|nobody|nothing|don't|doesn't|isn't|didn't)$/.test(x.k)), 'may' + ws.some((x, j) => j && /^\p{Lu}/u.test(x.w)), 'num' + ws.some((x) => /\d/.test(x.k)), 'inv' + inv, 'preg' + /\?/.test(t), 'a:' + /:$/.test(antes || ''), 'es' + ws.some((x) => /^(es|son|is|are|it's)$/.test(x.k)), 'N' + n + 'i' + i];
  for (const x of ws) f.push('w' + x.k); return f.map((x) => l + cual + x);
}
const puntos = (W, f) => { let t = 0; for (const x of f) t += W[x] || 0; return t; }, mejor = (l, de) => l.reduce((a, x) => { const p = de(x); return p > a[1] ? [x, p] : a; }, [null, -Infinity])[0];
/** El acento de una frase suelta. */
export function acento(frase, l, W = JSON.parse(fs.readFileSync(PESOS, 'utf8')).frases) { const ws = palabras(frase), [s, e] = mejor(posibles(ws), ([s, e]) => puntos(W, rasgos(ws, s, e, l))); return ws.slice(s, e + 1).map((x) => x.w).join(' ').replace(/^[¿¡«“"(]+|[.,;:!?…"”»)]+$/g, ''); }
/** El párrafo con su subrayado, el signo adentro. */
export function subraya(parrafo, cual, l, W = JSON.parse(fs.readFileSync(PESOS, 'utf8')).tarjetas) { const t = String(parrafo).replace(/\[\/?H\]/g, '').replace(/\s+/g, ' ').trim(), l0 = trozos(t); if (!l0.length) return parrafo; const h = mejor(l0, (x) => puntos(W, rasgosT(x, cual, l)))[0], i = t.indexOf(h); let j = i + h.length; while (/[.,;:!?…]/.test(t.charAt(j))) j++; return t.slice(0, i) + '[H]' + t.slice(i, j) + '[/H]' + t.slice(j); }

const [que, ...args] = process.argv[1] && process.argv[1].endsWith('acento/realce.mjs') ? process.argv.slice(2) : [];
const F = { es: 'tarjeta', en: 'tarjeta_en' };
if (que === 'entrena') {
  const FR = [], TA = [], igual = (a, b) => limpia(a.replace(/\s/g, '')) === limpia(b.replace(/\s/g, '')); let fuera = 0;
  for (const f of args.filter((x) => !x.startsWith('--'))) for (const b of JSON.parse(fs.readFileSync(f, 'utf8')).libros) for (const l of ['es', 'en']) {
    const t = b[F[l]], v = new Set(); for (const x of [...b._nucleus['edition_blocks_' + l], ...b._nucleus['og_phrases_' + l], { phrase: t.subtitulo, marca: t.marca }]) { if (v.has(x.phrase) || !x.marca) continue; v.add(x.phrase); const ws = palabras(x.phrase), C = posibles(ws), g = C.findIndex(([s, e]) => igual(ws.slice(s, e + 1).map((y) => y.w).join(' '), x.marca)); if (g < 0) { fuera++; continue; } FR.push({ libro: b.titulo, C: C.map(([s, e]) => rasgos(ws, s, e, l)), g, C0: C, t: x.phrase }); }
    for (const [cual, c] of [['T', 'parrafoTop'], ['B', 'parrafoBot']]) { const h = (/\[H\]([\s\S]*?)\[\/H\]/.exec(t[c]) || [])[1]; if (!h) continue; const C = trozos(t[c]), g = C.findIndex((x) => igual(x[0], h)); if (g < 0) { fuera++; continue; } TA.push({ libro: b.titulo, C: C.map((x) => rasgosT(x, cual, l)), g, t: C.map((x) => x[0]) }); } }
  /** Aprende a escoger: el puntaje de lo marcado, por arriba del de los demás (regresión logística por grupos, Adagrad, con freno L2). */
  const aprende = (D, vueltas, paso, freno) => { const W = {}, G = {}; let s = 7; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647; const orden = D.map((_, i) => i); for (let v = 0; v < vueltas; v++) { for (let i = orden.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; } for (const d of orden) { const { C, g } = D[d], p = C.map((f) => puntos(W, f)), m = Math.max(...p), z = p.map((x) => Math.exp(x - m)), t = z.reduce((a, x) => a + x, 0), dif = {}; C.forEach((f, i) => { const y = (i === g ? 1 : 0) - z[i] / t; if (Math.abs(y) > 1e-4) for (const x of f) dif[x] = (dif[x] || 0) + y; }); for (const x in dif) { const y = dif[x] - freno * (W[x] || 0); G[x] = (G[x] || 1e-6) + y * y; W[x] = (W[x] || 0) + paso * y / Math.sqrt(G[x]); } } } return W; };
  const libros = [...new Set(FR.map((x) => x.libro))], parte = Object.fromEntries(libros.map((b, i) => [b, i % 10]));
  const mide = (D, cfg, toca) => { let bien = 0, pisa = 0, n = 0; for (let k = 0; k < 10; k++) { const W = aprende(D.filter((x) => parte[x.libro] !== k), ...cfg); for (const x of D) if (parte[x.libro] === k) { n++; const i = mejor(x.C.map((_, i) => i), (i) => puntos(W, x.C[i])); if (i === x.g) bien++; if (toca(x, i)) pisa++; } } return [bien / n, pisa / n, n]; };
  const pc = (x) => Math.round(100 * x) + ' %', cfgF = [12, .12, .02], cfgT = [14, .1, .03];
  if (!args.includes('--rapido')) { const f = mide(FR, cfgF, (x, i) => { const [a, b] = x.C0[i], [c, d] = x.C0[x.g]; return Math.min(b, d) >= Math.max(a, c); }), t = mide(TA, cfgT, (x, i) => x.t[i].includes(x.t[x.g]) || x.t[x.g].includes(x.t[i]));
    const ult = FR.filter((x) => { const [, b] = x.C0[x.g], n = Math.max(...x.C0.map((y) => y[1])) + 1, k = n <= 4 ? 1 : 2; return x.C0[x.g][0] === n - k && b === n - 1; }).length / FR.length;
    console.log(`frases ${f[2]}: la misma marca ${pc(f[0])}, la misma o encimada ${pc(f[1])} (por el lugar, como antes: ${pc(ult)}); párrafos ${t[2]}: el mismo subrayado ${pc(t[0])}, el mismo o parte de él ${pc(t[1])}; fuera de los posibles ${fuera}`); }
  const poda = (W) => Object.fromEntries(Object.entries(W).map(([k, v]) => [k, Math.round(v * 100) / 100]).filter(([, v]) => Math.abs(v) >= .1).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(PESOS, JSON.stringify({ nota: 'Los pesos de scripts/acento/realce.mjs: lo escribe «entrena».', frases: poda(aprende(FR, ...cfgF)), tarjetas: poda(aprende(TA, ...cfgT)) }) + '\n'); console.log('realce.json', Math.round(fs.statSync(PESOS).size / 1024) + ' K');
}
if (que === 'llena') {
  const P = JSON.parse(fs.readFileSync(PESOS, 'utf8')), YA = args.includes('--ya'), W = {}; new Function('window', fs.readFileSync(path.join(AQUI, 'acento.js'), 'utf8'))(W);
  const color = (s) => s.replace(/([\u203C-\u{1FBFF}])(?!\uFE0F|[\u{1F3FB}-\u{1F3FF}])/gu, (c) => (/^\p{Emoji}$/u.test(c) && !/^\p{Emoji_Presentation}$/u.test(c) ? c + '\uFE0F' : c));   // ✍ y ✂ salen en blanco y negro sin su selector de color
  const esta = (t, m) => !!m && W.TrigguiAcento.parte(t, m)[1].toLowerCase().includes(m.toLowerCase());
  for (const f of args.filter((x) => !x.startsWith('--'))) {
    const crudo = fs.readFileSync(f, 'utf8'), d = JSON.parse(crudo), nuevos = []; let marcas = 0, colores = 0, tarjetas = 0;
    for (const b of d.libros || []) { let suyas = 0; const n = b._nucleus || {};
      for (const c of ['frases', 'frases_en', 'frases_og', 'frases_og_en']) if (Array.isArray(b[c])) b[c] = b[c].map((s) => { const q = color(String(s)); if (q !== s) colores++; return q; });
      for (const l of ['es', 'en']) {
        for (const c of ['edition_blocks_', 'og_phrases_']) for (const x of n[c + l] || []) if (x && typeof x.phrase === 'string') { const q = color(x.phrase); if (q !== x.phrase) { x.phrase = q; colores++; } if (!esta(x.phrase, x.marca)) { x.marca = acento(x.phrase, l, P.frases); suyas++; } }
        const s = l === 'en' ? '_en' : ''; for (const k of ['tarjeta', 'tarjeta_base', 'tarjeta_presentacion']) { const t = b[k + s]; if (!t) continue; if (t.subtitulo && !esta(t.subtitulo, t.marca)) { t.marca = acento(t.subtitulo, l, P.frases); suyas++; }
          if (!b._marcas) for (const [cual, c] of [['T', 'parrafoTop'], ['B', 'parrafoBot']]) if (t[c]) { const q = subraya(t[c], cual, l, P.tarjetas); if (q !== t[c]) { t[c] = q; tarjetas++; } } } }
      if (suyas || !b._marcas) { nuevos.push(b.titulo); if (!b._marcas) b._marcas = 'guion'; } marcas += suyas; }
    console.log(`${path.basename(f)}: ${nuevos.length} libros con marcas del guion (por revisar a mano)${nuevos.length ? ': ' + nuevos.slice(0, 8).join(' · ') : ''}; ${marcas} marcas, ${tarjetas} párrafos y ${colores} dibujitos`);
    if (YA && (marcas || tarjetas || colores || nuevos.length)) { const s = (/^\{\r?\n( +)/.exec(crudo) || [, ''])[1].length; fs.writeFileSync(f, JSON.stringify(d, null, s) + (crudo.endsWith('\n') ? '\n' : '')); }
  }
}
