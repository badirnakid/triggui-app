// Las piezas del plan de publicaciones de Triggui (Trello, Facebook e Instagram) que no son la pregunta de la semana: misma letra, mismo fondo, mismos colores y misma proporción
// (la REGLA de ../puertas/bloques.mjs). Aquí el bloque de color se vuelve un libro. Con NODE_PATH=<carpeta con playwright> y triggui.com al lado (de ahí sale el logo):
//   node scripts/redes/piezas.mjs <carpeta> [nombre]     por cada lámina, su publicación (2160 x 2700) y su historia (2160 x 3840): <nombre>-01.jpg, <nombre>-01-historia.jpg…
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { C, tinta, F, REGLA, PINTA, TRAZOS } from '../puertas/bloques.mjs';
const pw = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url)('playwright'), AQUI = new URL('.', import.meta.url).pathname;
const n = (x) => Math.round(x * 1000) / 1000, LETRA = `@font-face{font-family:Archivo;font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync(AQUI + '../puertas/archivo.woff2').toString('base64')}) format('woff2')}`;
const LOGO_EN = [process.env.LOGO, AQUI + '../../../triggui.com/trigguiletrasblanco.webp', '/home/claude/triggui.com/trigguiletrasblanco.webp'].filter(Boolean).find((f) => fs.existsSync(f)), LOGO = LOGO_EN ? fs.readFileSync(LOGO_EN).toString('base64') : '';
const rayos = (cx, cy, r1, r2, k, g = -90) => Array.from({ length: k }, (_, i) => { const a = (i * 360 / k + g) * Math.PI / 180; return `M${n(cx + r1 * Math.cos(a))} ${n(cy + r1 * Math.sin(a))} L${n(cx + r2 * Math.cos(a))} ${n(cy + r2 * Math.sin(a))}`; }).join(' ');

/** Los dibujos, en su caja de 240 x 240 y con el trazo de 16 de siempre. */
const D = {
  gratitud: `<path class="t" d="M120 163 C68 131 64 97 86 84 C102 75 115 84 120 97 C125 84 138 75 154 84 C176 97 172 131 120 163 Z"/><path class="t" d="${rayos(120, 120, 80, 106, 8)}"/>`,
  brote: '<path class="t" d="M18 218 H222 M120 218 V150"/><path class="t" d="M120 166 C82 166 62 144 62 110 C98 110 120 130 120 166 Z M120 150 C120 118 140 98 176 96 C176 130 154 150 120 150 Z"/>',
  flor: `<path class="t" d="M18 218 H222 M120 218 V92"/><path class="t" d="M120 198 C88 198 70 180 70 152 C100 152 120 168 120 198 Z M120 170 C120 142 138 126 168 124 C168 154 150 170 120 170 Z"/><circle class="t" cx="120" cy="50" r="28"/><path class="t" d="${rayos(120, 50, 48, 63, 8)}"/>`
};
const svg = (d) => `<svg viewBox="0 0 240 240"><g stroke-width="16">${D[d]}</g></svg>`;

// Lo que dice y dibuja cada lámina. Las palabras son las del «Copy in» de su tarjeta; en `titulo`, lo que va entre dos | lleva el color de la semana: la palabra o el grupo corto sin
// el que la frase se queda sin decir lo suyo, esté donde esté (Badir, 27 de diciembre de 2026, 00:30).
export const PIEZAS = {
  'cierra-el-ano': [
    { tonos: 'como-llegas', titulo: 'Cierra el año con |gratitud| por lo vivido', libro: 'cerrado', paginas: [{ d: 'gratitud', p: '2026', c: C['hora'][0] }], alt: 'Un libro cerrado de color azul noche que dice 2026, con un corazón con rayos de sol en la portada y un separador amarillo. Arriba: «Cierra el año con gratitud por lo vivido».' },
    { tonos: 'como-llegas', titulo: 'Y por la persona en la que |te estás convirtiendo|', libro: 'abierto', paginas: [{ d: 'brote', p: '2026', c: C['hora'][0] }, { d: 'flor', p: '2027', c: C['como-llegas'][2] }], cierre: 'Que nunca te pasen desapercibidas tus propias victorias.', alt: 'Un libro abierto: en la página izquierda, azul, un brote y el año 2026; en la derecha, amarilla, una flor abierta como sol y el año 2027. Arriba: «Y por la persona en la que te estás convirtiendo». Abajo: «Que nunca te pasen desapercibidas tus propias victorias».' }
  ]
};

const pagina = (h) => (x, i) => `<div class="b" style="--a:${x.c[0]};--b:${x.c[1]};--t:${tinta(x.c)}">${svg(x.d)}<span>${x.p}</span></div>`;
/** Una lámina. El libro empieza en la sección áurea de la página (38.2 % de 1350 y de 1920), y su página es un rectángulo áureo: el dibujo al 38.2 % y la palabra al 61.8 %. */
export const lamina = (z, alto) => { const c = C[z.tonos], y = alto * F ** -2, sube = y - 1350 * F ** -2, logo = sube + 1350 * F ** -2 * F ** -3, abierto = z.libro === 'abierto';
  const s = abierto ? 380 : 420, h = s * F, fin = y + h, esq = s * REGLA.esquina * (abierto ? F ** -.5 : 1), hoja = s * F ** -8, LET = 1080 * F ** -5 * F ** -.25, [t1, t2, t3 = ''] = z.titulo.split('|'), k = 1350 / alto;
  const css = `${LETRA}*{margin:0;padding:0;box-sizing:border-box}.p{position:relative;width:1080px;height:${alto}px;overflow:hidden;font-family:Archivo;color:#fff;background:radial-gradient(90% ${n(46 * k)}% at 8% 0,${c[0][0]}57,transparent),radial-gradient(80% ${n(50 * k)}% at 104% 34%,${c[1][0]}42,transparent),radial-gradient(110% ${n(40 * k)}% at 30% 104%,${c[2][0]}3d,transparent),#050507}
.p>*{position:absolute;left:50%;transform:translateX(-50%)}.p>img{top:${n(logo)}px;width:${n(1080 * F ** -3)}px;height:auto;transform:translate(-50%,-50%)}
.q{top:${n(logo + 38)}px;height:${n(y - logo - 38)}px;width:1000px;display:flex;flex-direction:column;align-items:center}.q::before{content:'';flex:${REGLA.abajo} 1 0}.q::after{content:'';flex:${REGLA.arriba} 1 0}
h1{font-weight:500;font-size:${n(LET)}px;line-height:1.06;letter-spacing:-.035em;text-align:center;text-wrap:balance}h1 em{font-style:normal;color:${c[2][0]}}
.l{top:${n(y)}px;display:flex;filter:drop-shadow(0 ${n(hoja * 3)}px ${n(hoja * 6)}px rgba(0,0,0,.5))}
.b{position:relative;width:${n(s)}px;height:${n(h)}px;color:var(--t);background:${PINTA};font:600 ${n(s * REGLA.letra * F ** .5)}px/${REGLA.renglon} Archivo;letter-spacing:-.02em;text-align:center;overflow:hidden}
.b svg{position:absolute;left:50%;top:38.197%;width:${n(s * REGLA.dibujo * F ** .25)}px;height:auto;transform:translate(-50%,-50%);overflow:visible}.b span{position:absolute;left:0;right:0;top:calc(61.803% - ${REGLA.renglon / 2}em + .5em);font-variant-numeric:lining-nums}${TRAZOS}
.b::after{content:'';position:absolute;inset:0;pointer-events:none}`;
  const cerrado = `.l::before{content:'';position:absolute;left:${n(hoja * 1.2)}px;right:${n(-hoja)}px;top:${n(hoja)}px;bottom:${n(-hoja)}px;border-radius:${n(esq * F ** -2)}px ${n(esq)}px ${n(esq)}px ${n(esq * F ** -2)}px;background:repeating-linear-gradient(90deg,#F7F1E3 0 2px,#DDD3BD 2px 4px)}
.b{border-radius:${n(esq * F ** -2)}px ${n(esq)}px ${n(esq)}px ${n(esq * F ** -2)}px}.b svg{left:${n(50 + 50 * REGLA.aire * .5)}%}.b span{left:${n(100 * REGLA.aire * .5)}%}
.b::after{background:linear-gradient(90deg,rgba(0,0,0,.28) 0,rgba(0,0,0,.05) ${n(REGLA.aire * 100 * .8)}%,rgba(0,0,0,.34) ${n(REGLA.aire * 100)}%,rgba(255,255,255,.16) ${n(REGLA.aire * 100 + .9)}%,rgba(255,255,255,0) ${n(REGLA.aire * 100 + 3)}%)}
.c{position:absolute;top:calc(100% - ${n(hoja)}px);left:${n(100 * F ** -1)}%;width:${n(s * REGLA.aire * F ** .5)}px;height:${n(s * F ** -3)}px;background:linear-gradient(180deg,${c[2][1]},${c[2][0]} 45%);clip-path:polygon(0 0,100% 0,100% 100%,50% 76%,0 100%);z-index:-1}`;
  const doble = `.b:first-child{border-radius:${n(esq)}px 0 0 ${n(esq)}px}.b:last-child{border-radius:0 ${n(esq)}px ${n(esq)}px 0}.b:first-child::after{background:linear-gradient(270deg,rgba(0,0,0,.42) 0,rgba(0,0,0,.12) 7%,rgba(0,0,0,0) 20%)}.b:last-child::after{background:linear-gradient(90deg,rgba(120,60,0,.42) 0,rgba(120,60,0,.12) 7%,rgba(0,0,0,0) 20%)}
.l::before{content:'';position:absolute;left:${n(hoja)}px;right:${n(hoja)}px;top:${n(hoja * 2)}px;bottom:${n(-hoja)}px;border-radius:${n(esq)}px;background:linear-gradient(90deg,#CFC6B1,#F7F1E3 48%,#9C927C 50%,#F7F1E3 52%,#D9CFB8)}`;
  const pie = z.cierre ? `.p>p{top:${n(fin + (sube + 1350 - fin) * F ** -1 * .82)}px;transform:translate(-50%,-50%);width:900px;font-weight:600;font-size:${n(1080 * F ** -5 * F ** -1.25)}px;line-height:1.2;letter-spacing:-.015em;text-align:center;text-wrap:balance;color:${c[2][0]}}` : '';
  return `<!doctype html><meta charset="utf-8"><style>${css}${abierto ? doble : cerrado}${pie}</style><div class="p"><img src="data:image/webp;base64,${LOGO}"><div class="q"><h1>${t1}<em>${t2}</em>${t3}</h1></div><div class="l">${z.paginas.map(pagina(h)).join('')}${abierto ? '' : '<i class="c"></i>'}</div>${z.cierre ? `<p>${z.cierre}</p>` : ''}</div>`; };

if (process.argv[1] && process.argv[1].endsWith('redes/piezas.mjs')) { if (!LOGO) throw new Error('Falta LOGO=<trigguiletrasblanco.webp>'); const DE = process.argv[2].replace(/\/?$/, '/'); fs.mkdirSync(DE, { recursive: true }); const b = await pw.chromium.launch();
  for (const [k, l] of Object.entries(PIEZAS).filter(([k]) => !process.argv[3] || k === process.argv[3])) for (const [i, z] of l.entries()) for (const [h, fin] of [[1350, ''], [1920, '-historia']]) { const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: 2 }); await p.setContent(lamina(z, h)); await p.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map((x) => x.decode())))); const f = `${DE}${k}-0${i + 1}${fin}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 93 }); console.log(f.split('/').pop(), Math.round(fs.statSync(f).size / 1024) + ' K'); await p.close(); }
  await b.close(); }
