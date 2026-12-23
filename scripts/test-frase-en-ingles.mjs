// La frase que sale al contestar: en inglés salía siempre el subtítulo de la tarjeta, porque su rol venía en inglés («open») y la app busca «abrir».
// Aquí se corre la parte de la app que junta y elige frases, con el catálogo de verdad, y se cuenta quién gana. node scripts/test-frase-en-ingles.mjs [ruta de contenido.json]
import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'); const kids = fs.readFileSync(new URL('../public/kids/index.html', import.meta.url), 'utf8');
const saca = (s, de, a) => { const i = s.indexOf(de), j = s.indexOf(a, i); if (i < 0 || j < 0) throw new Error('no encuentro ' + de); return s.slice(i, j); };
let mal = 0; const di = (ok, t) => { console.log((ok ? '✔ ' : '✘ ') + t); if (!ok) mal++; };
di(html === kids, 'la app de adultos y la de Kids son el mismo archivo');
const trozo = saca(html, 'var ROL_COMUN', '// 🎼 C6 v12 — rolForSlot');
const libros = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).libros : [{ titulo: 'Prueba', _nucleus: {
  edition_blocks_en: ['open', 'deepen', 'land', 'resonate'].map(r => ({ phrase: 'A line for the moment to ' + r, role_symphonic: r, mood_axis: .5 })), edition_blocks_es: ['abrir', 'profundizar', 'aterrizar', 'resonar'].map(r => ({ phrase: 'Una frase para el momento de ' + r, rol_sinfonico: r, eje_animo: .5 })), og_phrases_en: [], og_phrases_es: [] },
  tarjeta: { subtitulo: '¿Un subtítulo de la tarjeta?' }, tarjeta_en: { subtitulo: 'A subtitle from the card?' } }];
for (const lang of ['es', 'en']) {
  const c = vm.createContext({ TriggguiI18n: { lang }, TOP_K: 5, getTopKCandidates: l => l, cleanText: t => String(t).trim() }); vm.runInContext(trozo, c); let conRol = 0, sinRol = 0; const roles = new Set();
  for (const b of libros) for (const x of vm.runInContext('buildPhrasePool', c)([b], '')) { if (x.origin === 'subtitulo') continue; if (x.rol_sinfonico) { conRol++; roles.add(x.rol_sinfonico); } else sinRol++; }
  di([...roles].sort().join() === 'abrir,aterrizar,profundizar,resonar', `${lang}: ${conRol} frases con un rol que la app entiende (${[...roles].sort().join(', ')}), ${sinRol} sin rol`);
}
process.exit(mal ? 1 : 0);
