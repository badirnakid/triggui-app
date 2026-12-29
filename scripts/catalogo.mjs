// El catálogo que baja la app, solo con lo que usa (C293, 27 de diciembre de 2026): public/catalogo.json y public/catalogo-kids.json, y public/compras.json, lo que hace falta para saber dónde se
// compra cada libro (lo lee triggui.com/api/tienda). El completo, contenido.json, sigue en triggui-content para el horno, las páginas, el correo y el WhatsApp; aquí no se escribe nada a mano.
// Y public/videos.json: los videos de cada libro que tiene, para verlos en la app y en su página (C1094, 29 de diciembre de 2026). La app lo pide solo cuando ya salió una portada.
// Va un libro por renglón y sin sangría: comprimido pesa menos de la tercera parte, sale del mismo dominio de la app y el teléfono solo lo vuelve a bajar cuando cambió.
//   node scripts/catalogo.mjs --contenido <contenido.json> --kids <contenido_kids.json> [--revisa]     --revisa no escribe: sale con 1 si no van al día
// Si la app empieza a leer otro campo, se agrega aquí: scripts/test-catalogo.mjs avisa cuando lee uno que no viene.
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { nombresDe, delCatalogo } from '../experiments/nucleus/tiendas.mjs'; import { clave as suClave, ARCHIVO as ANIMOS } from './animo.mjs';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };
const de = (o, ...ks) => { if (!o || typeof o !== 'object') return undefined; const r = {}; for (const k of ks) if (o[k] !== undefined && o[k] !== null) r[k] = o[k]; return r; }, lista = (l, f) => (Array.isArray(l) ? l.map(f) : undefined);
const animos = JSON.parse(fs.readFileSync(ANIMOS, 'utf8'));   // a cuál de los tres botones le va un libro que todavía no está en las listas de a mano (scripts/animo.mjs)
const FRASE = ['phrase', 'marca', 'rol_sinfonico', 'role_symphonic', 'eje_animo', 'mood_axis', 'eje_valor', 'value_axis'], TARJETA = ['titulo', 'parrafoTop', 'subtitulo', 'parrafoBot', 'marca', 'style'];
export function ligero(b, notas = animos) {
  const n = b._nucleus || {}, c = b._csal || {}, a = n.book_grounding_anchors, r = de(b, 'titulo', 'titulo_en', 'autor', 'tagline', 'dimension', 'punto', '_slug', 'portada', 'portada_url', 'portada_app', 'palabras', 'palabras_en', 'frases', 'frases_en', 'frases_og', 'frases_og_en', 'colores', 'textColors', 'fondo', 'tienda_compra', 'isbn', '_lens_compatibility');
  if (r.tienda_compra) { r.tienda_compra = { ...r.tienda_compra }; delete r.tienda_compra.revisado; }   // la fecha de la última mirada no la lee la app: con ella, la revisión de cada domingo cambiaba el catálogo entero aunque nada cambiara
  if (b.edicion_en) r.edicion_en = de(b.edicion_en, 'portada', 'portada_url', 'portada_app', 'colores', 'textColors', 'fondo', 'style');   // la edición en inglés del que aquí se vende traducido
  r.tarjeta = de(b.tarjeta, ...TARJETA); if (b.tarjeta_en) r.tarjeta_en = de(b.tarjeta_en, ...TARJETA);
  r._nucleus = { book_grounding_anchors: de(a, 'concepts', 'key_terms') }; for (const k of ['edition_blocks_es', 'edition_blocks_en', 'og_phrases_es', 'og_phrases_en']) if (n[k]) r._nucleus[k] = lista(n[k], (x) => (typeof x === 'string' ? x : de(x, ...FRASE)));
  r._csal = { ...de(c, 'trigger_situations', 'concept_tags', 'anti_patterns'), trigger_keywords: de(c.trigger_keywords, 'emociones', 'objetos', 'contextos', 'verbos'), bloques: lista(c.bloques, (x) => de(x, 'index', 'emoji_specific')) };
  if (b._musica && Array.isArray(b._musica.candidatos)) r._musica = { candidatos: b._musica.candidatos.map((x) => de(x, 'id', 'cancion', 'artista', 'album', 'pie', 'pie_en', 'link', 'art', 'preview', 'rol', 'armonia')) };
  const m = (notas[(b._curator_meta || {}).catalog_mode === 'kids' ? 'kids' : 'adultos'] || {})[suClave(b)]; if (m && m.animo) { r._animo = m.animo; if (m.en) r._animo_en = m.animo; }
  return JSON.parse(JSON.stringify(r));
}
export const escrito = (libros) => '{"libros":[\n' + libros.map((b) => JSON.stringify(ligero(b))).join(',\n') + '\n]}\n';
const llave = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** De cada libro, por la misma llave que lleva su liga de compra: [título, autor, isbn, tienda, liga] y, si se vende con otro nombre o con otra firma, [..., nombres, autor de la tienda]. */
export function compras(listas) {
  const r = {}; for (const b of listas.flat()) { const t = b.tienda_compra || {}, v = b.verified_identity || {}, k = b._slug || llave(b.titulo), isbn = [v.isbn13, v.isbn, b.isbn13, b.isbn].map((x) => String(x ?? '').replace(/\D/g, '')).find((x) => /^97[89]\d{10}$/.test(x)) || ''; if (!r[k]) { const n = nombresDe(delCatalogo(b)); r[k] = [b.titulo, b.autor || '', isbn, t.tienda || '', t.url || '', ...(n.length > 1 || n[0] !== b.titulo || b.autor_tienda ? [n] : []), ...(b.autor_tienda ? [b.autor_tienda] : [])]; } }
  // Las páginas publicadas de libros que ya no están en el catálogo también tienen su «Comprar»: su libro sale de la propia página.
  for (const d of ['t', 'kids/t']) { const D = path.join(RAIZ, d); if (fs.existsSync(D)) for (const k of fs.readdirSync(D)) { const f = path.join(D, k, 'index.html'); if (r[k] || !fs.existsSync(f)) continue; const h = fs.readFileSync(f, 'utf8'), m = /const state = (\{[\s\S]*?\});\n/.exec(h), a = /id="btnComprar" href="([^"]*)" data-tienda="([^"]*)"/.exec(h); if (!m || !a) continue;
    const s = JSON.parse(m[1]), u = a[1].replace(/&amp;/g, '&').split('?')[0], ficha = /\/productos\/|\/p$/.test(u); if (s.id === k && s.titulo && s.autor) r[k] = [s.titulo, s.autor, '', ficha ? a[2] : '', ficha ? u : '']; } }
  return '{\n' + Object.keys(r).sort().map((k) => JSON.stringify(k) + ':' + JSON.stringify(r[k])).join(',\n') + '\n}\n';
}
/** De cada libro con video, los que trae, en su orden: [id de YouTube, su renglón, su renglón en inglés, título, canal, minutos]. Los de la página de un libro que ya no está en el catálogo salen de ella. */
export function videos(libros) {
  const uno = (x) => [String(x.id), x.pie || '', x.pie_en || x.pie || '', x.titulo || '', x.canal || '', x.dur ? Math.max(1, Math.round(x.dur / 60)) : 0], r = {}; for (const b of libros) { const v = ((b._video || {}).candidatos || []).filter((x) => x && /^[\w-]{11}$/.test(x.id || '')).slice(0, 3); if (v.length) r[b._slug || llave(b.titulo)] = v.map(uno); }
  const D = path.join(RAIZ, 't'); if (fs.existsSync(D)) for (const k of fs.readdirSync(D)) { const f = path.join(D, k, 'video', 'index.html'); if (r[k] || libros.some((b) => b._slug === k) || !fs.existsSync(f)) continue; const m = /,V=(\[[\s\S]*?\]),vi=/.exec(fs.readFileSync(f, 'utf8')); if (m) r[k] = JSON.parse(m[1]).filter((x) => /^[\w-]{11}$/.test(x.id || '')).map(uno); }
  return '{\n' + Object.keys(r).sort().map((k) => JSON.stringify(k) + ':' + JSON.stringify(r[k])).join(',\n') + '\n}\n';
}
if (process.argv[1] && process.argv[1].endsWith('scripts/catalogo.mjs')) {
  const L = ['contenido', 'kids'].map((n) => JSON.parse(fs.readFileSync(arg(n), 'utf8')).libros), salen = { 'catalogo.json': escrito(L[0]), 'catalogo-kids.json': escrito(L[1]), 'compras.json': compras(L), 'videos.json': videos(L[0]) }, mal = [];
  for (const l of L) if (!l.length) throw new Error('un catálogo vacío no se publica');
  const K = (s) => Math.round(Buffer.byteLength(s) / 1024), B = (s) => Math.round(zlib.brotliCompressSync(s, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1024);
  for (const [f, s] of Object.entries(salen)) { const ruta = path.join(RAIZ, f); if (process.argv.includes('--revisa')) { if (!fs.existsSync(ruta) || fs.readFileSync(ruta, 'utf8') !== s) mal.push(f); } else { fs.writeFileSync(ruta, s); console.log(f, K(s) + ' K; comprimido', B(s) + ' K'); } }
  if (process.argv.includes('--revisa')) { console.log(mal.length ? '✘ No van al día: ' + mal.join(', ') : '✔ El catálogo de la app va al día'); process.exit(mal.length ? 1 : 0); }
}
