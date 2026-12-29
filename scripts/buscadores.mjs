// Lo que Google ve en la página de cada libro (/t/<libro>/ y /kids/t/<libro>/) y en las de su melodía y su video. Nació el 29 de diciembre de 2026: al buscar «triggui» en español, Google enseñaba los libros en inglés.
//   1. EL IDIOMA. Una página se pone en inglés si el teléfono está en inglés. Los buscadores abren con el navegador en inglés, así que guardaban en inglés la dirección en español. A ellos, el idioma de la dirección.
//   2. LAS HERMANAS. La página en inglés nombraba a la española, pero la española no nombraba a la inglesa: Google pide que las dos se nombren, o no hace caso a ninguna.
// Los libros nuevos ya nacen así (scripts/build-editions.py y scripts/paginas_medios.py). Esto lo pone en las que ya existen; correrlo otra vez no cambia nada.
// Correr: node scripts/buscadores.mjs      Solo comprobar: node scripts/buscadores.mjs --revisa      Lo cuida scripts/test-buscadores.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
export const BUSCADOR = '/bot[/]|crawl|spider|inspectiontool|googleother|slurp/i';
const CAMBIOS = [
  ["return ((navigator.language||'es').slice(0,2)==='en') ? 'en' : 'es'; })();", `return (/^en/i.test(navigator.language||'es') && !${BUSCADOR}.test(navigator.userAgent)) ? 'en' : 'es'; })();`],   // la página del libro
  ["return ((navigator.language||'es').slice(0,2)==='en');})();", `return /^en/i.test(navigator.language||'es')&&!${BUSCADOR}.test(navigator.userAgent);})();`]                                     // su melodía y su video
];
export const hermanas = (url) => ['es', 'en', 'x-default'].map((l) => `<link rel="alternate" hreflang="${l}" href="${url}${l === 'en' ? 'en/' : ''}" />`).join('');
/** Todas las páginas que cuelgan de un libro. */
export function paginas() { const r = [], entra = (d) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, x.name); if (x.isDirectory()) entra(f); else if (x.name === 'index.html') r.push(f); } }; for (const b of ['t', 'kids/t']) entra(path.join(RAIZ, b)); return r.sort(); }
/** Una página, como debe ir. */
export function pon(html, archivo) {
  let h = html; for (const [a, b] of CAMBIOS) h = h.split(a).join(b);
  const m = /^((?:kids\/)?t\/[^/]+)\/index\.html$/.exec(path.relative(RAIZ, archivo).split(path.sep).join('/'));
  if (m && fs.existsSync(path.join(RAIZ, m[1], 'en/index.html')) && !h.includes('hreflang=')) { if (h.split('</head>').length !== 2) throw new Error(archivo + ': sin un solo </head>'); h = h.replace('</head>', () => hermanas('https://app.triggui.com/' + m[1] + '/') + '\n</head>'); }
  return h;
}
if (process.argv[1] && process.argv[1].endsWith('scripts/buscadores.mjs')) {
  const solo = process.argv.includes('--revisa'), T = paginas(); let n = 0; for (const f of T) { const h = fs.readFileSync(f, 'utf8'), v = pon(h, f); if (v !== h) { n++; if (!solo) fs.writeFileSync(f, v); } }
  console.log(solo ? (n ? `✘ ${n} páginas no van al día (corre node scripts/buscadores.mjs)` : `✔ Las ${T.length} páginas van al día`) : `✔ ${n} de ${T.length} páginas cambiaron`); process.exit(solo && n ? 1 : 0);
}
