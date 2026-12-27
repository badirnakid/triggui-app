// Pone la pregunta de la semana en la primera pantalla de la app: escribe pregunta.css, pregunta.js y lo que necesita de public/puertas.json entre las marcas de
// public/index.html, y deja su gemela de Kids idéntica. Correr después de arma.mjs: node scripts/puertas/app.mjs. Lo cuida scripts/test-pregunta-de-la-semana.mjs.
import fs from 'node:fs'; import { C, tinta, dibujo, F, REGLA, PINTA, TRAZOS } from './bloques.mjs'; import { CK, TINTA_K, dibujoK, REGLA_K, TRAZOS_K } from './kids.mjs';
const RAIZ = new URL('../../', import.meta.url).pathname, aqui = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim();
const enIngles = (p) => ({ q: p.en.pregunta, a: p.en.acento || 0, t: p.en.toques, e: p.en.ecos });
export function datos() {
  const j = JSON.parse(fs.readFileSync(RAIZ + 'public/puertas.json', 'utf8')), solo = (x) => Object.fromEntries(Object.entries(x).map(([a, l]) => [a, l.map((b) => b[0])]));
  return { calendario: j.calendario.map(({ lunes, puerta }) => ({ lunes, puerta })), puertas: Object.fromEntries(Object.entries(j.puertas).map(([k, p]) => [k, { q: p.pregunta, t: p.toques, e: p.ecos, en: enIngles(p), c: C[k].map((t, i) => [t[0], t[1], tinta(t), dibujo(k, i)]),
    k: { q: p.kids.pregunta, t: p.kids.toques, e: p.kids.ecos, en: enIngles(p.kids), c: CK[k].map((c, i) => [c, c, TINTA_K, dibujoK(k, i)]) } }])), libros: solo(j.libros), reserva: solo(j.reserva), en: { libros: solo(j.en.libros), reserva: solo(j.en.reserva) },
    kids: { libros: solo(j.kids.libros), reserva: solo(j.kids.reserva), en: { libros: solo(j.kids.en.libros), reserva: solo(j.kids.en.reserva) } } };
}
const MEDIDAS = { ...REGLA, ...REGLA_K, f: F, f2: F * F, tres: 3 + 2 * REGLA.aire, pinta: PINTA, trazos: TRAZOS.replace(/(^|\})\./g, '$1.tp-ico .'), trazosk: TRAZOS_K.replace(/(^|\})\./g, '$1html[data-mode="kids"] .tp-ico .') };
const conMedidas = (css) => css.replace(/\{([a-z]\w*)\}/g, (t, k) => { if (!(k in MEDIDAS)) throw new Error('No hay medida ' + t); return typeof MEDIDAS[k] === 'number' ? String(Math.round(MEDIDAS[k] * 1e6) / 1e6) : MEDIDAS[k]; });
export function piezas() { return { CSS: '<style id="pregunta-css">\n' + conMedidas(aqui('pregunta.css')) + '\n</style>', JS: '<script id="pregunta-js">\n' + aqui('pregunta.js').replace('/*DATOS*/null', () => JSON.stringify(datos()).replace(/<\//g, '<\\/')) + '\n</script>' }; }
if (process.argv[1] && process.argv[1].endsWith('puertas/app.mjs')) {
  const f = RAIZ + 'public/index.html'; let h = fs.readFileSync(f, 'utf8');
  for (const [k, v] of Object.entries(piezas())) { const re = new RegExp(`<!--PREGUNTA:${k}-->[\\s\\S]*?<!--/PREGUNTA:${k}-->`, 'g'); if ((h.match(re) || []).length !== 1) throw new Error('Falta la marca ' + k); h = h.replace(re, () => `<!--PREGUNTA:${k}-->${v}<!--/PREGUNTA:${k}-->`); }
  fs.writeFileSync(f, h); fs.writeFileSync(RAIZ + 'public/kids/index.html', h); console.log('La app y su gemela, con', Object.keys(datos().puertas).length, 'preguntas:', Math.round(h.length / 1024), 'K');
}
