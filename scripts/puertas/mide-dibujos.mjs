// Deja los dibujos de los bloques del mismo tamaño a la vista y con su centro en el centro (la tabla AJUSTE de bloques.mjs). Correr cuando se agregue o se cambie un dibujo:
//   NODE_PATH=<carpeta con playwright> node scripts/puertas/mide-dibujos.mjs            imprime la tabla nueva
//   NODE_PATH=<carpeta con playwright> node scripts/puertas/mide-dibujos.mjs revisa     comprueba la que está puesta (la usa scripts/test-pregunta-de-la-semana.mjs)
// Los de Kids, igual, con «kids» al final: mide-dibujos.mjs tabla kids (va en AJUSTE_K, kids.mjs) y mide-dibujos.mjs revisa kids.
// El lado largo de cada dibujo mide 220 de sus 240 unidades; los que pesan mucho (rellenos o de trazo doble), menos: MENOS. El centro que cuenta es el que se ve:
// 61.8 % el de su caja y 38.2 % el de su tinta.
import { createRequire } from 'node:module'; import { I as DE_ADULTOS, dibujo as deAdultos, F } from './bloques.mjs'; import { IK, dibujoK } from './kids.mjs';
const pw = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url)('playwright');
const KIDS = process.argv.includes('kids'), I = KIDS ? IK : DE_ADULTOS, dibujo = KIDS ? dibujoK : deAdultos, TRAZO = KIDS ? 16 / F : 16;
export const MENOS = KIDS ? { 'regalo 0': 206, 'animal 0': 210, 'animal 2': 212, 'como-llegas 1': 212, 'cafe 1': 208 } : { 'regalo 0': 176, 'cabeza 1': 204, 'animal 0': 204, 'animal 2': 212, 'como-llegas 0': 208, 'como-llegas 1': 212 }, largo = (k, i) => MENOS[k + ' ' + i] || 220;
export async function mide(p, dentro) {
  await p.setContent(`<style>*{margin:0}svg{display:block}.t{fill:none;stroke:#000;stroke-linecap:round;stroke-linejoin:round}.r{fill:#000}.gordo{stroke-width:30}.ojo,.tapa,.tapa path{fill:#000}.c{fill:#fff;stroke:#000;stroke-linecap:round;stroke-linejoin:round}.n{fill:#000}</style><svg width="960" height="960" viewBox="-40 -40 320 320" stroke-width="16">${dentro}</svg>`);
  return p.evaluate(async (png) => { const m = new Image(); m.src = 'data:image/png;base64,' + png; await m.decode(); const c = document.createElement('canvas'); c.width = c.height = 960; const g = c.getContext('2d'); g.drawImage(m, 0, 0); const d = g.getImageData(0, 0, 960, 960).data; let x0 = 960, y0 = 960, x1 = 0, y1 = 0, n = 0, sx = 0, sy = 0; for (let y = 0; y < 960; y++) for (let x = 0; x < 960; x++) { const v = 255 - d[(y * 960 + x) * 4]; if (v > 100) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); n++; sx += x + .5; sy += y + .5; } } const u = (v) => v / 3 - 40; return { ancho: (x1 - x0 + 1) / 3, alto: (y1 - y0 + 1) / 3, cx: (u((x0 + x1 + 1) / 2)) * .618034 + u(sx / n) * .381966, cy: (u((y0 + y1 + 1) / 2)) * .618034 + u(sy / n) * .381966 }; }, (await p.screenshot()).toString('base64'));
}
const que = process.argv[1] && process.argv[1].endsWith('mide-dibujos.mjs') ? process.argv[2] || 'tabla' : ''; if (que) {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 960, height: 960 } }), T = {}; let mal = 0;
  for (const k of Object.keys(I)) { T[k] = []; for (let i = 0; i < 3; i++) { if (!I[k][i]) { T[k].push(null); continue; }
    if (que === 'revisa') { const m = await mide(p, dibujo(k, i)), l = Math.max(m.ancho, m.alto); if (Math.abs(l - largo(k, i)) > 1.2 || Math.hypot(m.cx - 120, m.cy - 120) > .8) { mal++; console.log('✘', k, i, m); } continue; }
    let a = [1, 0, 0]; for (let v = 0; v < 6; v++) { const m = await mide(p, dibujo(k, i, a)), l = Math.max(m.ancho, m.alto), z = a[0] * (largo(k, i) - TRAZO) / (l - TRAZO), q = z / a[0]; a = [z, 120 - (120 - (120 - m.cx + a[1]) * 1) * 1, 120 - (120 - (120 - m.cy + a[2]) * 1) * 1]; a = [z, a[1] + (1 - q) * 120 - (1 - q) * a[1] * 0, a[2] + (1 - q) * 120]; }
    for (let v = 0; v < 4; v++) { const m = await mide(p, dibujo(k, i, a)); a = [a[0], a[1] + 120 - m.cx, a[2] + 120 - m.cy]; } T[k].push(a.map((x) => Math.round(x * 1000) / 1000)); } }
  await b.close(); if (que === 'revisa') { if (mal) process.exit(1); console.log('🟢 los dibujos, del mismo tamaño y en su centro'); } else console.log('export const AJUSTE' + (KIDS ? '_K' : '') + ' = {\n' + Object.entries(T).map(([k, v]) => `  '${k}': ${JSON.stringify(v)}`).join(',\n') + '\n};');
}
