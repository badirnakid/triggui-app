// El dibujo de cada puerta: tres bloques, como en la app. Correr: NODE_PATH=<carpeta con playwright> node scripts/puertas/dibuja.mjs si (escribe en public/lunes) o con otra carpeta.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { PUERTAS } from './puertas.mjs'; import { I, C, tinta as tintaDe } from './bloques.mjs';
const pw = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url)('playwright'), PUBLICO = new URL('../../public/lunes/', import.meta.url).pathname;
export function svg(clave) {
  const W = 352, H = 548, tinta = C[clave].map(tintaDe);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="628" viewBox="0 0 1200 628"><defs>${C[clave].map(([a, b], i) => `<linearGradient id="g${i}" x1=".1" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="l${i}" cx=".25" cy=".12" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>`).join('')}</defs><rect width="1200" height="628" fill="#08090D"/>` +
    [0, 1, 2].map((i) => { const x = 40 + i * (W + 32); return `<g transform="translate(${x} 40)"><style>.b${i} .t{fill:none;stroke:${tinta[i]};stroke-width:15;stroke-linecap:round;stroke-linejoin:round}.b${i} .r{fill:${tinta[i]}}.b${i} .gordo{stroke-width:30}.b${i} .ojo{fill:${C[clave][i][1]}}.b${i} .tapa{fill:${C[clave][i][0]}}.b${i} .tapa path{fill:${C[clave][i][1]}}</style><rect width="${W}" height="${H}" rx="58" fill="url(#g${i})"/><rect width="${W}" height="${H}" rx="58" fill="url(#l${i})"/><g class="b${i}" transform="translate(56 154)">${I[clave][i]}</g></g>`; }).join('') + '</svg>';
}
if (process.argv[2]) {
  const sale = process.argv[2] === 'si' ? PUBLICO.replace(/\/$/, '') : process.argv[2]; fs.mkdirSync(sale, { recursive: true }); const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 628 } });
  for (const k of Object.keys(PUERTAS)) { await p.setContent(`<style>*{margin:0}svg{display:block}</style>${svg(k)}`); await p.screenshot({ path: `${sale}/${k}.jpg`, type: 'jpeg', quality: 88 }); }
  await b.close(); console.log(fs.readdirSync(sale).map((f) => f + ' ' + Math.round(fs.statSync(sale + '/' + f).size / 1024) + 'K').join(' · '));
}
