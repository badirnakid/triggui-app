// La imagen de los libros cuya frase para compartir no va con el ánimo de su puerta: la misma plantilla (scripts/build-og-image.js) con otra de sus frases,
// la que dice arma.mjs. Escribe en public/lunes/libros. Correr desde la raíz: node scripts/puertas/libros.mjs <contenido_manual.json> [un libro]
// En inglés, con las listas y las frases en inglés: IDIOMA=en node scripts/puertas/libros.mjs … (escribe en public/lunes/libros/en).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const RAIZ = new URL('../../', import.meta.url).pathname, P = JSON.parse(fs.readFileSync(RAIZ + 'public/puertas.json', 'utf8')), cat = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).libros;
const EN = process.env.IDIOMA === 'en', Q = EN ? P.en : P, sale = RAIZ + 'public/lunes/libros/' + (EN ? 'en/' : ''), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'libros-')); fs.mkdirSync(sale, { recursive: true });
const quita = (t) => String(t || '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim(); let mal = 0;
for (const [slug, , de] of [Q.libros, Q.reserva].flatMap((x) => [1, 2, 3].flatMap((a) => x[a])).filter((x) => x[2] && (!process.argv[3] || x[0] === process.argv[3]))) {
  const b = structuredClone(cat.find((x) => x._slug === slug)), frase = (/^og/.test(de) ? (EN ? b.frases_og_en : b.frases_og) : (EN ? b.frases_en : b.frases))[Number(de.slice(-1))];
  if (quita(frase).length > 78) { mal++; console.log('✘', slug, 'la frase no cabe:', quita(frase).length); continue; }
  b[EN ? 'frases_og_en' : 'frases_og'] = ['', frase]; delete b._musica; fs.mkdirSync(path.join(tmp, slug)); fs.copyFileSync(RAIZ + 'public/t/' + slug + '/portada.jpg', path.join(tmp, slug, 'portada.jpg'));
  fs.writeFileSync(path.join(tmp, 'uno.json'), JSON.stringify({ libros: [b] })); fs.writeFileSync('/tmp/triggui-book.json', JSON.stringify({ titulo: b.titulo, autor: b.autor || '', slug, portada: b.portada_url || b.portada || '' }));
  const r = spawnSync('node', ['scripts/build-og-image.js'], { cwd: RAIZ, env: { ...process.env, TRIGGUI_EDICION_JSON: path.join(tmp, 'uno.json'), TRIGGUI_OUT_BASE: tmp, TRIGGUI_LANG: EN ? 'en' : 'es' }, encoding: 'utf8', timeout: 120000 });
  const h = (/Headline: (.*)/.exec(r.stdout || '') || [])[1] || '', hecha = path.join(tmp, slug, EN ? 'og_en.jpg' : 'og.jpg'), bien = r.status === 0 && quita(h).replace(/["«»]/g, '') === quita(frase) && fs.existsSync(hecha);
  if (bien) fs.copyFileSync(hecha, sale + slug + '.jpg'); else { mal++; console.log((r.stdout || '').slice(-600), (r.stderr || '').slice(-400)); }
  console.log(bien ? '✔' : '✘', slug, '|', h);
}
fs.rmSync(tmp, { recursive: true, force: true }); process.exitCode = mal ? 1 : 0;
