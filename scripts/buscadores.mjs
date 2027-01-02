// Lo que Google ve en la página de cada libro (/t/<libro>/ y /kids/t/<libro>/) y en las de su melodía y su video. Nació el 29 de diciembre de 2026: al buscar «triggui» en español, Google enseñaba los libros en inglés.
//   1. EL IDIOMA. Una página se pone en inglés si el teléfono está en inglés. Los buscadores abren con el navegador en inglés, así que guardaban en inglés la dirección en español. A ellos, el idioma de la dirección.
//   2. LAS HERMANAS. La página en inglés nombraba a la española, pero la española no nombraba a la inglesa: Google pide que las dos se nombren, o no hace caso a ninguna. A quien busca en otro idioma («x-default»), la inglesa (2 de enero de 2027).
//   3. LA FICHA. Qué libro es, quién lo escribió y de quién es la página, dicho como lo leen Google, Bing y los asistentes que contestan preguntas (schema.org). 1 de enero de 2027.
// Los libros nuevos ya nacen así (scripts/build-editions.py y scripts/paginas_medios.py). Esto lo pone en las que ya existen; correrlo otra vez no cambia nada.
// Correr: node scripts/buscadores.mjs      Solo comprobar: node scripts/buscadores.mjs --revisa      Lo cuida scripts/test-buscadores.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
export const BUSCADOR = '/bot[/]|crawl|spider|inspectiontool|googleother|slurp/i';
/** El idioma de quien llega, la primera vez: español a quien lo habla o habla algo cercano; a los demás, el que tengan en su lista; y si ninguno, inglés. Es la misma cuenta de la app (TriggguiI18n.detectLang), la Espiral y los dos guiones que hacen páginas nuevas. Hasta el 2 de enero de 2027, un teléfono en alemán o en japonés abría en español. */
export const IDIOMA = "(function(n){var l=n.languages&&n.languages.length?n.languages:[n.language||'es'],i,m;if(/^(es|pt|ca|gl|eu|gn|qu|ay)(?![a-z])/i.test(l[0]))return 'es';for(i=0;i<l.length;i++)if((m=/^(es|en)(?![a-z])/i.exec(l[i])))return m[1].toLowerCase();return 'en';})(navigator)";
const CAMBIOS = [
  ["return ((navigator.language||'es').slice(0,2)==='en') ? 'en' : 'es'; })();", `return ${BUSCADOR}.test(navigator.userAgent) ? 'es' : ${IDIOMA}; })();`],   // la página del libro
  [`return (/^en/i.test(navigator.language||'es') && !${BUSCADOR}.test(navigator.userAgent)) ? 'en' : 'es'; })();`, `return ${BUSCADOR}.test(navigator.userAgent) ? 'es' : ${IDIOMA}; })();`],
  ["return ((navigator.language||'es').slice(0,2)==='en');})();", `return !${BUSCADOR}.test(navigator.userAgent)&&${IDIOMA}==='en';})();`],                    // su melodía y su video
  [`return /^en/i.test(navigator.language||'es')&&!${BUSCADOR}.test(navigator.userAgent);})();`, `return !${BUSCADOR}.test(navigator.userAgent)&&${IDIOMA}==='en';})();`]
];
export const hermanas = (url) => ['es', 'en', 'x-default'].map((l) => `<link rel="alternate" hreflang="${l}" href="${url}${l === 'es' ? '' : 'en/'}" />`).join('');
/** Todas las páginas que cuelgan de un libro. */
export function paginas() { const r = [], entra = (d) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, x.name); if (x.isDirectory()) entra(f); else if (x.name === 'index.html') r.push(f); } }; for (const b of ['t', 'kids/t']) entra(path.join(RAIZ, b)); return r.sort(); }
const FICHA = /<script type="application\/ld\+json">[\s\S]*?<\/script>\n/g, CANONICA = /<link rel="canonical" href="([^"]+)" \/>\n/;
/** La ficha de un libro. La misma cuenta está en scripts/build-editions.py (ficha_para_buscadores), para los que nacen. */
export function ficha({ url, lang, titulo, otro, autor, imagen }) {
  const a = (autor || '').trim(), quien = !a || /^an[oó]nimo$/i.test(a) ? null : a.includes(',') ? a : a.split(' y ').map((name) => ({ '@type': 'Person', name })), libro = { '@type': 'Book', name: titulo };
  if (otro && otro !== titulo) libro.alternateName = otro; if (quien) libro.author = Array.isArray(quien) && quien.length === 1 ? quien[0] : quien;
  const o = { '@context': 'https://schema.org', '@type': 'WebPage', '@id': url, url, name: titulo, inLanguage: lang, image: imagen, isPartOf: { '@type': 'WebSite', '@id': 'https://app.triggui.com/#sitio', name: 'Triggui', url: 'https://app.triggui.com/' }, publisher: { '@type': 'Organization', '@id': 'https://triggui.com/#org', name: 'Triggui', url: 'https://triggui.com/' }, about: libro };
  return '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
}
/** Lo que la página ya sabe de su libro. */
export function datos(h) {
  const c = CANONICA.exec(h), s = /const state = (\{.*\});?\n/.exec(h), g = /<meta property="og:image" content="([^"]+)" \/>/.exec(h); if (!c || !s || !g) return null;
  const e = JSON.parse(s[1]), en = /<html lang="en"/.test(h); return { url: c[1], lang: en ? 'en' : 'es', titulo: (en && e.titulo_en) || e.titulo, otro: en ? e.titulo : e.titulo_en, autor: e.autor, imagen: g[1] };
}
/** Una página, como debe ir. */
export function pon(html, archivo) {
  let h = html; for (const [a, b] of CAMBIOS) h = h.split(a).join(b); h = h.replace(/(hreflang="x-default" href="https:\/\/app\.triggui\.com\/(?:kids\/)?t\/[^"/]+\/)"/g, '$1en/"');
  const corta = path.relative(RAIZ, archivo).split(path.sep).join('/'), m = /^((?:kids\/)?t\/[^/]+)\/index\.html$/.exec(corta);
  if (/^(?:kids\/)?t\/[^/]+\/(?:en\/)?index\.html$/.test(corta)) { const d = datos(h); if (!d) throw new Error(archivo + ': no dice qué libro es'); h = h.replace(FICHA, '').replace(CANONICA, (x) => x + ficha(d) + '\n'); }
  if (m && fs.existsSync(path.join(RAIZ, m[1], 'en/index.html')) && !h.includes('hreflang=')) { if (h.split('</head>').length !== 2) throw new Error(archivo + ': sin un solo </head>'); h = h.replace('</head>', () => hermanas('https://app.triggui.com/' + m[1] + '/') + '\n</head>'); }
  return h;
}
if (process.argv[1] && process.argv[1].endsWith('scripts/buscadores.mjs')) {
  const solo = process.argv.includes('--revisa'), T = paginas(); let n = 0; for (const f of T) { const h = fs.readFileSync(f, 'utf8'), v = pon(h, f); if (v !== h) { n++; if (!solo) fs.writeFileSync(f, v); } }
  console.log(solo ? (n ? `✘ ${n} páginas no van al día (corre node scripts/buscadores.mjs)` : `✔ Las ${T.length} páginas van al día`) : `✔ ${n} de ${T.length} páginas cambiaron`); process.exit(solo && n ? 1 : 0);
}
