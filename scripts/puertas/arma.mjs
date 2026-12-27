// Arma public/puertas.json (la leen el Apps Script y el robot de WhatsApp) y public/puertas-sitio.json, puertas-sitio-en.json, puertas-sitio-kids.json y
// puertas-sitio-kids-en.json (la portada y la página de Kids de triggui.com en cada idioma: las preguntas y, de cada libro de las listas principales, su título, su
// autor, su frase y su imagen, como los manda el robot; al final, solo si no son 1, 2 y 4, las páginas donde se puede abrir en el chat). Correr, con triggui-content al lado (o CATALOGO=<contenido_manual.json> CATALOGO_KIDS=<contenido_kids.json>):
// Las listas de libros están en listas.mjs; aquí se acomodan con los que hoy se consiguen, y por eso también corre solo después de cada revisión de tiendas (vitrina.yml).
//   node scripts/puertas/arma.mjs [otra carpeta de salida]      y después node scripts/puertas/app.mjs (y scripts/puertas/imagenes.mjs correo, si cambió un texto)
import fs from 'node:fs'; import { PUERTAS } from './puertas.mjs'; import { C, tinta } from './bloques.mjs'; import { KIDS, CK, TINTA_K } from './kids.mjs'; import { HORAS } from './horas.mjs'; import { LIBROS, RESERVA, LIBROS_EN, RESERVA_EN, CUENTOS, CUENTOS_RESERVA, CUENTOS_EN, CUENTOS_RESERVA_EN, porTienda } from './listas.mjs';
const deKids = (k) => ({ ...KIDS[k], horas: HORAS[k].kids, en: { ...KIDS[k].en, horas: HORAS[k].kidsEn }, tonos: CK[k].map((c) => [c, c, TINTA_K]) });
const CATALOGO = [process.env.CATALOGO, new URL('../../../triggui-content/contenido_manual.json', import.meta.url).pathname, '/home/claude/triggui-content/contenido_manual.json'].filter(Boolean).find((f) => fs.existsSync(f));
const CATALOGO_KIDS = [process.env.CATALOGO_KIDS, CATALOGO && CATALOGO.replace(/[^/]+$/, 'contenido_kids.json')].filter(Boolean).find((f) => fs.existsSync(f)), L = CATALOGO && CATALOGO_KIDS ? [CATALOGO, CATALOGO_KIDS].map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).libros) : null;
const j = { version: 1, nota: 'Las puertas del lunes por WhatsApp (C1030). La puerta cambia; el gesto no: un toque, un libro. 1 = poca energía, 2 = la cabeza revuelta, 3 = con ganas. La leen el Apps Script (qué mandar) y triggui.com/api/wa (qué contestar). La arma scripts/puertas/arma.mjs y la cuida experiments/whatsapp/prueba-whatsapp.js.',
  puertas: Object.fromEntries(Object.entries(PUERTAS).map(([k, p]) => [k, { ...p, horas: HORAS[k].es, en: { ...p.en, horas: HORAS[k].en }, tonos: C[k].map((t) => [t[0], t[1], tinta(t)]), kids: deKids(k) }])), calendario: [{ lunes: '2026-12-28', puerta: 'como-llegas', regalo: 'frase' }, { lunes: '2027-01-04', puerta: 'clima', regalo: 'melodia' }, { lunes: '2027-01-11', puerta: 'cabeza', regalo: 'reto' }, { lunes: '2027-01-18', puerta: 'cancion', regalo: 'frase' }],
  regalos: ['frase', 'melodia', 'reto'], ...porTienda(LIBROS, RESERVA, L && L[0]), en: { libros: LIBROS_EN, reserva: RESERVA_EN },
  kids: { ...porTienda(CUENTOS, CUENTOS_RESERVA, L && L[1]), en: { libros: CUENTOS_EN, reserva: CUENTOS_RESERVA_EN } } };
// Dónde se abre un libro en un chat (C1059): al principio, a la mitad y casi al final. La misma regla del robot (triggui.com, api/wa.js, `lugares`) y del correo («Triggui Puertas», puLugares_):
// una palabra que pesa no se abre sin avisar. Las comparan scripts/prueba-wa.mjs y scripts/prueba-sitio.mjs, de triggui.com.
const PESAN = /ansiedad|sufrimiento|culpa|soledad|depresi|muerte|miedo|triste|anxiety|suffering|guilt|lonel|depress|death|fear|sad/i;
const lugares = (b, en) => { const p = [1, 2, 3, 4].filter((k) => !PESAN.test(String((en ? b.palabras_en : b.palabras)[k - 1]))); return [p[0], p.slice(1, -1)[0], p.length > 1 ? p[p.length - 1] : 0].filter(Boolean); };
const SALE = process.argv[2] ? process.argv[2].replace(/\/?$/, '/') : new URL('../../public/', import.meta.url).pathname;
fs.writeFileSync(SALE + 'puertas.json', JSON.stringify(j, null, 1).replace(/\[\s+("[^\]]*?")\s+\]/g, (m) => m.replace(/\s*\n\s*/g, ' ').replace('[ ', '[').replace(' ]', ']')).replace(/\[\s+("[a-z0-9-]+"),\s+(\d)(?:,\s+("[a-z0-9]+"))?\s+\]/g, (m, x, n, d) => '[' + x + ', ' + n + (d ? ', ' + d : '') + ']') + '\n');
if (!L) console.log('⚠️ sin triggui-content al lado: los cuatro puertas-sitio no se rehicieron'); else {
  // Los cuatro archivos tienen la misma forma: el sitio lee el suyo con el mismo código.
  const deCada = (en, kids) => {
    const ficha = ([s, f, d]) => { const b = L[kids ? 1 : 0].find((x) => x._slug === s), frases = (b && (en ? b.frases_en : b.frases)) || [], titulo = b && (en ? b.titulo_en : b.titulo); if (!frases[f] || !titulo) throw new Error('No está en el catálogo: ' + s); const h = lugares(b, en); return [s, titulo, b.autor, frases[f], d ? 'lunes/libros/' + (en ? 'en/' : '') + s + '.jpg' : (kids ? 'kids/' : '') + 't/' + s + (en ? '/og_en.jpg' : '/og.jpg'), ...(h.join() === '1,2,4' ? [] : [h])]; };
    const sitio = { version: 1, nota: 'La pregunta de la semana para ' + (kids ? 'triggui.com/kids' : 'la portada de triggui.com') + (en ? ' en inglés' : '') + '. La arma scripts/puertas/arma.mjs.', calendario: j.calendario.map(({ lunes, puerta }) => ({ lunes, puerta })),
      puertas: Object.fromEntries(Object.entries(kids ? KIDS : PUERTAS).map(([k, p]) => { const x = en ? p.en : p; return [k, [x.pregunta, x.toques, x.ecos]]; })), libros: Object.fromEntries(Object.entries(((en ? (kids ? j.kids : j).en : kids ? j.kids : j)).libros).map(([a, l]) => [a, l.map(ficha)])) };
    fs.writeFileSync(SALE + 'puertas-sitio' + (kids ? '-kids' : '') + (en ? '-en' : '') + '.json', JSON.stringify(sitio).replace(/,"(calendario|puertas|libros)"/g, ',\n"$1"') + '\n');
  };
  for (const kids of [false, true]) for (const en of [false, true]) deCada(en, kids);
}
