// Las imágenes de la pregunta de la semana fuera de la app, con los mismos dibujos, colores, textos y proporciones (la REGLA de bloques.mjs). Con NODE_PATH=<carpeta con playwright>:
//   node scripts/puertas/imagenes.mjs whatsapp           12 en public/lunes/<pregunta>.jpg (1200 x 628): el mensaje del lunes y el teléfono de triggui.com
//   node scripts/puertas/imagenes.mjs correo             36 en public/lunes/b/negro/<pregunta>-<1|2|3>.jpg (360 x 582): los tres colores del correo del lunes, que van sobre negro
//   Las de Kids, con AUDIENCIA=kids (public/lunes/kids/ y public/lunes/b/kids/, sobre blanco); el correo en inglés, con IDIOMA=en (public/lunes/b/negro/en/ y public/lunes/b/kids/en/):
//   su palabra va dibujada en la imagen. Las de adultos sobre blanco (public/lunes/b/ y public/lunes/b/en/) son las de antes del 28 de diciembre de 2026: se quedan para los correos que ya las traen. La de WhatsApp no lleva palabras y sirve en los dos idiomas.
//   node scripts/puertas/imagenes.mjs vista              2 en public/lunes/vista/<es|kids-es>.jpg (1200 x 630): lo que enseña la liga de la app al compartirla (scripts/gemelas.mjs)
//   node scripts/puertas/imagenes.mjs redes <carpeta> [preguntas]   publicación (1080 x 1350) e historia (1080 x 1920); el logo sale de triggui.com, al lado, o de LOGO=<trigguiletrasblanco.webp>; con DOBLE=1, al doble de tamaño, como van en Trello
// La letra es Archivo (archivo.woff2, licencia SIL OFL 1.1).
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { PUERTAS } from './puertas.mjs'; import { C, tinta, dibujo, F, REGLA, PINTA, TRAZOS } from './bloques.mjs'; import { KIDS, CK, TINTA_K, dibujoK, REGLA_K, TRAZOS_K } from './kids.mjs';
const pw = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url)('playwright'), AQUI = new URL('.', import.meta.url).pathname;
const n = (x) => Math.round(x * 1000) / 1000, LETRA = `@font-face{font-family:Archivo;font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync(AQUI + 'archivo.woff2').toString('base64')}) format('woff2')}`;
/** Un bloque de s de ancho y r veces s de alto. Con su palabra, el dibujo va al 38.2 % y la primera línea al 61.8 %; sin ella (WhatsApp la lleva en su botón), el dibujo va al centro. */
export const estilo = (s, r, solo, kids) => `.b{position:relative;box-sizing:border-box;width:${n(s)}px;height:${n(s * r)}px;border-radius:${n(s * REGLA.esquina)}px;color:var(--t);background:${kids ? `var(--a);box-shadow:inset 0 0 0 ${n(s * REGLA_K.orla)}px #000` : PINTA};font:600 ${n(s * REGLA.letra)}px/${REGLA.renglon} Archivo;letter-spacing:-.01em;text-align:center}.b svg{position:absolute;left:50%;top:${solo ? 50 : n(REGLA.arriba * 100)}%;width:${n(s * (kids && (solo || r > 1.8) ? REGLA_K.dibujok : REGLA.dibujo))}px;height:auto;transform:translate(-50%,-50%);overflow:visible}.b span{position:absolute;left:${n(s * REGLA.orilla)}px;right:${n(s * REGLA.orilla)}px;top:calc(${n(REGLA.abajo * 100)}% - ${REGLA.renglon / 2}em);text-wrap:balance}${kids ? TRAZOS_K : TRAZOS}`;
/** v: { kids, en }, para quién es la imagen; sin nada, adultos en español. */
export const dice = (k, v = {}) => { const p = v.kids ? KIDS[k] : PUERTAS[k]; return v.en ? p.en : p; };
export const bloque = (k, i, solo, v = {}) => { const [a, b] = v.kids ? [CK[k][i], CK[k][i]] : C[k][i], d = v.kids ? dibujoK(k, i) : dibujo(k, i); return `<div class="b" style="--a:${a};--b:${b};--t:${v.kids ? TINTA_K : tinta(C[k][i])}">${d ? `<svg viewBox="0 0 240 240">${d}</svg>` : ''}${solo ? '' : `<span>${dice(k, v).toques[i]}</span>`}</div>`; };
const pagina = (css, html) => `<!doctype html><meta charset="utf-8"><style>${LETRA}*{margin:0;padding:0}${css}</style>${html}`;

// WhatsApp: 1200 x 628, con el mismo aire entre los bloques y alrededor. De ahí sale el ancho: 3 bloques y 4 aires.
const SW = 1200 / (3 + 4 * REGLA.aire), AW = SW * REGLA.aire;
export const whatsapp = (k, v = {}) => pagina(estilo(SW, (628 - 2 * AW) / SW, true, v.kids) + `.f{display:flex;gap:${n(AW)}px;width:1200px;height:628px;box-sizing:border-box;padding:${n(AW)}px;background:${v.kids ? '#fff' : '#07080C'}}`, `<div class="f">${[0, 1, 2].map((i) => bloque(k, i, true, v)).join('')}</div>`);

// Correo: cada color por separado, F veces más alto que ancho, con las esquinas pintadas del color de su caja (negro en adultos, como en la app y en el WhatsApp; blanco en Kids): se
// ve igual donde el correo no redondea. Donde sí redondea, la esquina la corta el correo; la pintada es 6 px más chica para que ese corte caiga siempre sobre el color.
export const correo = (k, i, v = {}) => pagina(estilo(360, 582 / 360, false, v.kids) + `body{width:360px;height:582px;background:${v.kids ? '#fff' : '#08080C'}}.b{border-radius:${n(360 * REGLA.esquina - (v.kids ? 3 : 6))}px}.b span{left:${n(360 * REGLA.aire)}px;right:${n(360 * REGLA.aire)}px}.b span.dos{left:${n(360 * REGLA.orilla)}px;right:${n(360 * REGLA.orilla)}px}`, bloque(k, i, false, v)
  // la palabra, con el mismo aire a los lados que hay entre los bloques: la que no cabe se dice en dos renglones, y si pidiera tres, con el aire de la app
  + `<script>document.fonts.ready.then(()=>{const s=document.querySelector('span');s.classList.toggle('dos',s.offsetHeight>${n(360 * REGLA.letra * REGLA.renglon * 2.5)})})</script>`);

// Redes. Los bloques son los mismos en las dos piezas (F² de alto) y empiezan en la sección áurea de la página: 38.2 % de 1350 y de 1920. En la historia, todo cae
// dentro de lo que Instagram no tapa (250 px arriba y 340 abajo). La pregunta mide F⁻⁵ del ancho de la página y el cierre, F⁻¹·⁵ de la pregunta.
const SR = 272, HR = SR * F * F, PREG = 1080 * F ** -5, CIERRE = PREG * F ** -1.5;
// El color de la semana va en su acento (`acento` en puertas.mjs), con la misma regla de la app: scripts/acento/.
const W = {}; new Function('window', fs.readFileSync(AQUI + '../acento/acento.js', 'utf8'))(W);
const pregunta = (p) => { const [a, m, d] = W.TrigguiAcento.parte(p.pregunta, p.acento); return `${a.replace('¿Por qué ', '¿Por\u00a0qué\u00a0')}<em${m.length > 12 ? '' : ' class="j"'}>${m}</em>${d}`; };
const LOGO_EN = [process.env.LOGO, AQUI + '../../../triggui.com/trigguiletrasblanco.webp', '/home/claude/triggui.com/trigguiletrasblanco.webp'].filter(Boolean).find((f) => fs.existsSync(f)), LOGO = LOGO_EN ? fs.readFileSync(LOGO_EN).toString('base64') : '';
export const pieza = (k, alto) => { const c = C[k], y = alto * F ** -2, sube = y - 1350 * F ** -2, logo = sube + 1350 * F ** -2 * F ** -3, fin = y + HR, cierre = fin + (1350 - 1350 * F ** -2 - HR) / 2;
  return pagina(estilo(SR, F * F) + `.p{position:relative;width:1080px;height:${alto}px;overflow:hidden;font-family:Archivo;color:#fff;background:radial-gradient(90% ${n(46 * 1350 / alto)}% at 8% 0,${c[0][0]}57,transparent),radial-gradient(80% ${n(50 * 1350 / alto)}% at 104% 34%,${c[1][0]}42,transparent),radial-gradient(110% ${n(40 * 1350 / alto)}% at 30% 104%,${c[2][0]}3d,transparent),#050507}
    .p>*{position:absolute;left:50%;transform:translateX(-50%)}.p>img{top:${n(logo)}px;width:${n(1080 * F ** -3)}px;height:auto;transform:translate(-50%,-50%)}
    .q{top:${n(logo + 38)}px;height:${n(y - logo - 38)}px;width:980px;display:flex;flex-direction:column;align-items:center}.q::before{content:'';flex:${REGLA.abajo} 1 0}.q::after{content:'';flex:${REGLA.arriba} 1 0}
    h1{font-weight:500;font-size:${n(PREG)}px;line-height:1.06;letter-spacing:-.035em;text-align:center;text-wrap:balance}h1 em.j{white-space:nowrap}h1 em{font-style:normal;color:${c[2][0]}}
    .c{top:${n(y)}px;display:flex;gap:${n(SR * REGLA.aire)}px}.p>p{top:${n(cierre)}px;transform:translate(-50%,-50%);width:980px;font-weight:500;font-size:${n(CIERRE)}px;line-height:1.2;letter-spacing:-.01em;text-align:center;color:#ffffffd6}`,
  `<div class="p"><img src="data:image/webp;base64,${LOGO}"><div class="q"><h1>${pregunta(PUERTAS[k])}</h1></div><div class="c">${[0, 1, 2].map((i) => bloque(k, i)).join('')}</div><p>${alto === 1920 ? 'Toca uno en app.triggui.com' : k === 'regalo' ? '¿Cuál escoges?' : '¿Cuál eres hoy?'}</p></div>`); };

// La vista de la liga (WhatsApp, Google, LinkedIn…), 1200 x 630: la primera pantalla de la app en una imagen. La orilla, F⁻⁶ del ancho; los bloques, F² de alto, de orilla a orilla,
// y la pregunta en lo que queda. Siempre «¿Cómo llegas hoy?», la que se entiende sola: quien comparte la liga guarda una sola imagen para todas las semanas.
const LEMA = { es: 'Un toque y te encuentra un libro.', kids_es: 'Un toque y los encuentra un cuento.' };
export const vista = (v = {}) => { const k = 'como-llegas', c = C[k], W = 1200, H = 630, M = W * F ** -6, s = (H - 2 * M) / (F * F), ancho = s * (3 + 2 * REGLA.aire), x = W - M - ancho, col = x - 2 * M, Q = W * F ** -6 * 1.09;
  return pagina(estilo(s, F * F, false, v.kids) + `.v{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:Archivo;color:${v.kids ? '#000' : '#fff'};background:${v.kids ? '#fff' : `radial-gradient(70% 90% at 4% 0,${c[0][0]}57,transparent),radial-gradient(60% 90% at 100% 20%,${c[1][0]}42,transparent),radial-gradient(90% 70% at 26% 108%,${c[2][0]}3d,transparent),#050507`}}
    .v>*{position:absolute}.v>img{left:${n(M)}px;top:${n(M)}px;width:${n(W * F ** -4)}px;height:auto${v.kids ? ';filter:brightness(0)' : ''}}.b span{left:${n(s * REGLA.aire)}px;right:${n(s * REGLA.aire)}px}.c{left:${n(x)}px;top:${n(M)}px;display:flex;gap:${n(s * REGLA.aire)}px}
    .q{left:${n(M)}px;width:${n(col + M * F ** -2)}px;bottom:${n(M)}px}h1{font-weight:500;font-size:${n(Q)}px;line-height:1.06;letter-spacing:-.035em}h1 em{font-style:normal;${v.kids ? `background:linear-gradient(${CK[k][2]},${CK[k][2]}) 0 78%/100% 38% no-repeat;padding:0 .08em;margin:0 -.08em` : `color:${c[2][0]}`}}
    .q p{margin-top:${n(Q * F ** -1.5)}px;font-weight:500;font-size:${n(Q * F ** -1.5)}px;line-height:1.24;letter-spacing:-.01em;color:${v.kids ? '#000000b8' : '#ffffffc7'};text-wrap:balance}`,
  `<div class="v"><img src="data:image/webp;base64,${LOGO}"><div class="q"><h1>${pregunta(dice(k, v))}</h1><p>${LEMA[(v.kids ? 'kids_' : '') + 'es']}</p></div><div class="c">${[0, 1, 2].map((i) => bloque(k, i, false, v)).join('')}</div></div>`); };

const que = process.argv[1] && process.argv[1].endsWith('puertas/imagenes.mjs') ? process.argv[2] : ''; if (que) {
  const b = await pw.chromium.launch(), p = await b.newPage({ deviceScaleFactor: process.env.DOBLE ? 2 : 1 }), pesos = [], K = Object.keys(PUERTAS); const foto = async (html, w, h, f, q) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(html); await p.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode())))); await p.screenshot({ path: f, type: 'jpeg', quality: q }); pesos.push(fs.statSync(f).size); };
  const v = { kids: process.env.AUDIENCIA === 'kids', en: process.env.IDIOMA === 'en' };
  if (que === 'whatsapp') { const D = process.argv[3] ? process.argv[3].replace(/\/?$/, '/') : AQUI + '../../public/lunes/' + (v.kids ? 'kids/' : ''); fs.mkdirSync(D, { recursive: true }); for (const k of K) await foto(whatsapp(k, v), 1200, 628, `${D}${k}.jpg`, 90); }
  if (que === 'correo') { const D = AQUI + '../../public/lunes/b/' + (v.kids ? 'kids/' : 'negro/') + (v.en ? 'en/' : ''); fs.mkdirSync(D, { recursive: true }); for (const k of K) for (const i of [0, 1, 2]) await foto(correo(k, i, v), 360, 582, `${D}${k}-${i + 1}.jpg`, 88); }
  if (que === 'vista') { if (!LOGO) throw new Error('Falta LOGO=<trigguiletrasblanco.webp>'); const D = AQUI + '../../public/lunes/vista/'; fs.mkdirSync(D, { recursive: true }); for (const kids of [false, true]) await foto(vista({ kids }), 1200, 630, `${D}${kids ? 'kids-' : ''}es.jpg`, 90); }
  if (que === 'redes') { if (!LOGO) throw new Error('Falta LOGO=<trigguiletrasblanco.webp>'); const D = process.argv[3].replace(/\/?$/, '/'); fs.mkdirSync(D, { recursive: true }); for (const k of (process.argv[4] ? process.argv[4].split(',') : K)) { await foto(pieza(k, 1350), 1080, 1350, `${D}${k}-publicacion.jpg`, 92); await foto(pieza(k, 1920), 1080, 1920, `${D}${k}-historia.jpg`, 92); } }
  await b.close(); console.log(que + ':', pesos.length, 'imágenes,', Math.round(pesos.reduce((a, x) => a + x, 0) / 1024), 'K');
}
