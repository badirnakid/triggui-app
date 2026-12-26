// Los tres bloques de cada puerta: sus iconos, sus colores y su proporción. Los usan app.mjs (la app), imagenes.mjs (WhatsApp, el correo y las redes) y espiral.mjs.
// Cada icono vive en una caja de 240 x 240 centrada en su bloque. t = trazo del color del icono; r = relleno.
const reloj = (h, m) => { const a = (g, l) => [120 + l * Math.sin(g * Math.PI / 180), 120 - l * Math.cos(g * Math.PI / 180)].map((x) => x.toFixed(1)); const [x1, y1] = a((h % 12) * 30 + m / 2, 46), [x2, y2] = a(m * 6, 70); return `<circle class="t" cx="120" cy="120" r="96"/><path class="t" d="M120 120 L${x1} ${y1} M120 120 L${x2} ${y2}"/><circle class="r" cx="120" cy="120" r="9"/>`; };
const taza = (x, y, s, humo) => `<g transform="translate(${x} ${y}) scale(${s})"${s < .7 ? ` stroke-width="${Math.round(145 / s) / 10}"` : ''}><path class="t" d="M20 70 H150 V120 A50 50 0 0 1 100 170 H70 A50 50 0 0 1 20 120 Z M150 84 H164 A24 24 0 0 1 164 132 H148"/>${humo ? '<path class="t" d="M58 44 C46 30 70 20 58 4 M110 44 C98 30 122 20 110 4"/>' : ''}</g>`;
const ventana = (x, y) => `<path class="t" d="M${x} ${y} h112 a14 14 0 0 1 14 14 v70 a14 14 0 0 1 -14 14 h-112 a14 14 0 0 1 -14 -14 v-70 a14 14 0 0 1 14 -14 Z"/>`;
const rayos = (cx, cy, r1, r2, n) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n - Math.PI / 2; return `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)} L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(cy + r2 * Math.sin(a)).toFixed(1)}`; }).join(' ');
const espiral = (() => { let d = ''; for (let i = 0; i <= 150; i++) { const a = i / 150 * 2 * Math.PI * 2.75, r = 8 + 88 * i / 150; d += (i ? 'L' : 'M') + (120 + r * Math.cos(a)).toFixed(1) + ' ' + (120 + r * Math.sin(a)).toFixed(1) + ' '; } return d; })();
const luna = 'M150 34 A92 92 0 1 0 210 150 A74 74 0 0 1 150 34 Z';
const melena = (() => { let d = ''; const n = 12; for (let i = 0; i < n; i++) { const a0 = i * 2 * Math.PI / n, a1 = (i + 1) * 2 * Math.PI / n, p = (a) => `${(120 + 88 * Math.cos(a)).toFixed(1)} ${(120 + 88 * Math.sin(a)).toFixed(1)}`; d += (i ? '' : `M${p(a0)} `) + `A24 24 0 0 1 ${p(a1)} `; } return d + 'Z'; })();
export const I = {
  'como-llegas': [`<path class="t" d="${luna}"/>`, `<path class="t" d="${espiral}"/>`, `<circle class="t" cx="120" cy="120" r="42"/><path class="t" d="${rayos(120, 120, 70, 102, 8)}"/>`],
  'cancion': ['<path class="t" d="M14 120 C50 60 84 60 120 120 S190 180 226 120"/>', '<path class="t" d="M14 74 q17.7 -44 35.3 0 t35.3 0 t35.3 0 t35.3 0 t35.3 0 t35.3 0 M14 120 q26.5 44 53 0 t53 0 t53 0 t53 0 M14 166 q13.3 -40 26.5 0 t26.5 0 t26.5 0 t26.5 0 t26.5 0 t26.5 0 t26.5 0 t26.5 0"/>', '<path class="t" d="M30 150 V198 M75 92 V198 M120 44 V198 M165 112 V198 M210 70 V198"/>'],
  'cabeza': ['<path class="r" d="M120 14 C131 14 137 30 137 48 V92 L226 146 V170 L137 144 V192 L164 212 V230 L120 218 L76 230 V212 L103 192 V144 L14 170 V146 L103 92 V48 C103 30 109 14 120 14 Z"/>', ventana(84, 36) + ventana(56, 72) + `<g class="tapa">${ventana(28, 108)}</g>` + '<path class="t" d="M14 138 H140"/>', '<path class="t" d="M14 170 H226 M60 170 A60 60 0 0 1 180 170"/><path class="t" d="M120 84 V54 M52 112 L31 91 M188 112 L209 91"/>'],
  'clima': ['<path class="t" d="M74 184 A46 46 0 0 1 66 93 A62 62 0 0 1 184 92 A47 47 0 0 1 176 184 Z"/>', '<path class="t" d="M14 92 H140 A32 32 0 1 0 108 60 M14 132 H188 A34 34 0 1 1 154 166 M14 172 H100"/>', `<circle class="r" cx="120" cy="120" r="50"/><path class="t" d="${rayos(120, 120, 78, 108, 12)}"/>`],
  'cafe': [taza(0, 84, .62) + taza(118, 84, .62) + taza(59, -22, .62), taza(30, 26, 1), taza(30, 40, 1, true)],
  'color': ['', '', ''],
  'pila': ['<rect class="t" x="14" y="70" width="188" height="100" rx="22"/><path class="t" d="M222 104 V136"/><rect class="r" x="34" y="90" width="22" height="60" rx="6"/>', '<path class="t" d="M88 70 H36 A22 22 0 0 0 14 92 V148 A22 22 0 0 0 36 170 H72 M138 70 H180 A22 22 0 0 1 202 92 V148 A22 22 0 0 1 180 170 H122 M222 104 V136"/><path class="r" d="M126 42 L70 128 H106 L92 198 L150 108 H113 Z"/>', '<rect class="t" x="14" y="70" width="188" height="100" rx="22"/><path class="t" d="M222 104 V136"/><rect class="r" x="34" y="90" width="148" height="60" rx="8"/>'],
  'animal': ['<circle class="t" cx="56" cy="62" r="28"/><circle class="t" cx="184" cy="62" r="28"/><path class="tapa" d="M120 40 A84 84 0 1 0 120 208 A84 84 0 1 0 120 40 Z"/><circle class="t" cx="120" cy="124" r="84"/><path class="t" d="M72 112 q14 14 28 0 M140 112 q14 14 28 0"/><ellipse class="r" cx="120" cy="146" rx="17" ry="12"/><path class="t" d="M120 158 V172"/>', '<path class="r" d="M66 86 C80 66 106 66 118 84 C150 100 158 140 128 182 C124 150 104 134 84 120 C70 112 62 100 66 86 Z"/><path class="t" d="M66 88 L8 74 M126 180 L150 226 M126 180 L128 228"/><path class="t" d="M112 96 C130 50 172 24 226 20 C222 66 178 104 134 116"/><circle class="ojo" cx="88" cy="88" r="6"/>', `<path class="t" d="${melena}"/><circle class="t" cx="120" cy="120" r="58"/><circle class="r" cx="99" cy="108" r="7"/><circle class="r" cx="141" cy="108" r="7"/><path class="r" d="M106 126 H134 L120 142 Z"/><path class="t" d="M120 142 V150 M102 150 q9 12 18 0 q9 12 18 0"/>`],
  'mar': ['<circle class="r" cx="120" cy="66" r="38"/><path class="t" d="M14 132 H226 M62 172 H178 M96 210 H144"/>', '<path class="t" d="M10 92 C40 92 46 48 78 48 C102 48 108 70 96 84 M96 92 C126 92 132 48 164 48 C188 48 194 70 182 84 M182 92 H230 M10 150 q36.7 -44 73.4 0 t73.4 0 t73.4 0 M10 196 q36.7 -44 73.4 0 t73.4 0 t73.4 0"/>', '<path class="r" d="M112 20 V150 H30 Z"/><path class="t" d="M134 44 V150 H206 Z"/><path class="t" d="M22 178 H218 L190 216 H50 Z"/>'],
  'camino': ['<path class="t" d="M14 210 L118 74 L150 112 L226 210 Z"/><path class="t" d="M118 74 V18 L160 34 L118 50"/>', '<path class="t" d="M14 196 H112 C190 196 206 84 134 84 C74 84 82 176 142 176 C186 176 204 150 226 118"/><path class="r" d="M236 88 L230 136 L198 112 Z"/>', '<path class="t" d="M30 214 L96 26 M210 214 L144 26 M120 40 V66 M120 98 V130 M120 164 V206"/>'],
  'hora': [reloj(3, 0), `${reloj(6, 0)}`, reloj(10, 0)],
  'regalo': ['<path class="t gordo" d="M84 46 V194 M156 46 V194"/>', '<path class="t" d="M24 62 L42 80 L72 44 M24 122 L42 140 L72 104 M24 182 L42 200 L72 164 M108 66 H218 M108 126 H218 M108 186 H218"/>', '<path class="t" d="M96 120 H220 M168 64 L224 120 L168 176"/><path class="t" d="M14 78 H70 M14 120 H58 M14 162 H70"/>']
};
// Frío para poca energía, caliente para la cabeza revuelta, brillante para las ganas. Cada puerta con sus tonos.
export const C = {
  'como-llegas': [['#3A6BFF', '#1B2A9E'], ['#FF5C7A', '#C2185B'], ['#FFE14D', '#FFA62B']], 'cancion': [['#7C5CFF', '#33208F'], ['#FF7A45', '#D62F4B'], ['#B8F24A', '#35C46A']],
  'cabeza': [['#2FA8F5', '#12479C'], ['#FF4FA3', '#A3159A'], ['#FFD24A', '#FF9447']], 'clima': [['#6E8BB8', '#33487A'], ['#F2694E', '#B22C5E'], ['#FFE866', '#FFB52E']],
  'cafe': [['#5A6BD8', '#2B2F78'], ['#F0705A', '#A83248'], ['#FFD777', '#F2994A']], 'color': [['#3D8BFF', '#1546D6'], ['#FF5A4E', '#D3152F'], ['#FFE94A', '#FFC21A']],
  'pila': [['#4C7DF0', '#24308E'], ['#FF6A5C', '#C7255A'], ['#A6F05A', '#2FB65A']], 'animal': [['#6D6BD6', '#322E80'], ['#FF6F91', '#C0297A'], ['#FFD85A', '#F59A35']],
  'mar': [['#2B7FD6', '#10346F'], ['#F4645F', '#9B2468'], ['#7FF0C8', '#23B79B']], 'camino': [['#5677E0', '#28357F'], ['#FF7B54', '#C4314F'], ['#D6F25A', '#6CC24A']],
  'hora': [['#4A4FC4', '#1C1E5E'], ['#FF6B4A', '#C42A3E'], ['#FFE36A', '#FFAF3F']], 'regalo': [['#3F9BE8', '#1C4DA0'], ['#F55F8D', '#A62A86'], ['#FFDB4F', '#FF9F2F']]
};
export const luz = (h) => { const n = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * n[0] + .7152 * n[1] + .0722 * n[2]; };
// La tinta que se lee sobre cada bloque.
export const tinta = ([a, b]) => (luz(a) + luz(b)) / 2 > .36 ? '#14120B' : '#FFFFFF';

// LA PROPORCIÓN (26 de diciembre de 2026; Badir: «todo áureo, matemático, geométrico»). Los tres bloques se ven iguales en la app, en WhatsApp, en el correo, en
// triggui.com y en las redes porque todo sale de su lado corto (s) y del número áureo, F. Nadie escribe estas medidas a mano: las toman de aquí app.mjs
// (la app) e imagenes.mjs (lo demás), y scripts/test-pregunta-de-la-semana.mjs las mide en pantalla.
//   · El aire entre bloques, F⁻⁵. La esquina, F⁻³. El dibujo cabe en un círculo de dos esquinas (2·F⁻³). La letra, F⁻⁴. El trazo, F⁻⁷ (16 de las 240 unidades del dibujo).
//   · El centro del dibujo va en la sección áurea de arriba (38.2 % del alto) y la primera línea de la palabra en la de abajo (61.8 %): las tres palabras empiezan a la misma altura.
//   · El alto es F, F² o 2F veces el ancho, según quepa.
export const F = (1 + Math.sqrt(5)) / 2;
export const REGLA = { aire: F ** -5, esquina: F ** -3, dibujo: 2 * F ** -3 * 240 / 220, letra: F ** -4, renglon: 1.146, orilla: F ** -6, arriba: F ** -2, abajo: F ** -1 };
export const AJUSTE = {
  'como-llegas': [[1.043,-2.747,-8.914],[1.112,-3.6,-7.285],[1,-0.004,0.009]],
  'cancion': [[0.962,4.537,4.539],[0.961,4.997,4.571],[1.133,-20.701,-25.331]],
  'cabeza': [[1.018,-2.199,-9.425],[0.959,15.052,0.686],[0.962,4.527,3.102]],
  'clima': [[1.079,-13.751,-9.947],[0.981,3.572,4.936],[0.944,6.665,6.666]],
  'cafe': [[0.929,6.102,17.138],[1.214,-41.411,-54.01],[1.214,-40.2,-39.15]],
  'color': [null,null,null],
  'pila': [[0.981,7.944,2.309],[0.979,5.221,2.627],[0.981,6.356,2.307]],
  'animal': [[1.022,-2.609,-1.994],[0.934,5.21,11.6],[0.99,1.218,0.591]],
  'mar': [[0.962,4.53,2.621],[0.926,8.62,-2.64],[1.041,-4.412,-15.285]],
  'camino': [[0.962,3.732,-0.52],[0.955,-1.157,-16.661],[1.083,-10.01,-10.553]],
  'hora': [[1.061,-7.986,-5.719],[1.061,-7.275,-6.44],[1.063,-6.944,-5.559]],
  'regalo': [[0.988,1.481,1.499],[1.05,-5.318,-9.24],[0.971,3.862,3.429]]
};
/** El dibujo de un bloque, a su tamaño y en su centro: 240 × 240, con el trazo de 16 después de escalar. */
export const dibujo = (k, i, a = (AJUSTE[k] || [])[i] || [1, 0, 0]) => I[k][i] ? `<g transform="translate(${a[1]} ${a[2]}) scale(${a[0]})" stroke-width="${Math.round(16000 / a[0]) / 1000}">${I[k][i]}</g>` : '';
/** La luz y el color de un bloque: la misma en todos lados. */
export const PINTA = 'radial-gradient(120% 60% at 25% 8%,rgba(255,255,255,.28),rgba(255,255,255,0) 54%),linear-gradient(158deg,var(--a),var(--b) 66%)';
export const TRAZOS = '.t{fill:none;stroke:var(--t);stroke-linecap:round;stroke-linejoin:round}.r{fill:var(--t)}.gordo{stroke-width:30}.ojo{fill:var(--b)}.tapa{fill:var(--a)}.tapa path{fill:var(--b)}';
