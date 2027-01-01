// El aviso a Bing (scripts/avisa-a-bing.mjs): manda las páginas de ayer y de hoy, nada más, y solo si hay. Sin red. Correr: node scripts/test-avisa-a-bing.mjs
import fs from 'node:fs'; import assert from 'node:assert/strict'; import { avisa, ayer, CASA, CLAVE, nuevas, PUERTA } from './avisa-a-bing.mjs';
const RAIZ = new URL('../', import.meta.url), lee = (f) => fs.readFileSync(new URL(f, RAIZ), 'utf8'), HOY = new Date('2027-01-07T16:43:00Z'); let n = 0; const di = (a, b, q) => { assert.deepEqual(a, b, q); n++; };
di(lee(`public/${CLAVE}.txt`), CLAVE, 'el archivo de la clave'); di(/^[0-9a-f]{32}$/.test(CLAVE), true); di(ayer(HOY), '2027-01-06'); di(ayer(new Date('2027-01-01T05:00:00Z')), '2026-12-31');
const MAPA = `<url><loc>${CASA}/</loc><lastmod>2027-01-07</lastmod></url><url><loc>${CASA}/t/uno/</loc><lastmod>2027-01-06</lastmod></url><url><loc>${CASA}/t/dos/</loc><lastmod>2027-01-05</lastmod></url><url><loc>https://otro.com/</loc><lastmod>2027-01-07</lastmod></url>`;
di(nuevas(MAPA, '2027-01-06'), [CASA + '/', CASA + '/t/uno/']);
const falso = (mapa, estado = 200) => { const l = []; return { l, pide: async (u, o = {}) => { l.push([u, o]); return o.method === 'POST' ? { status: estado, text: async () => 'no' } : { ok: true, status: 200, text: async () => mapa }; } }; };
{ const f = falso(MAPA); di(await avisa({ pide: f.pide, hoy: HOY }), 'Bing ya sabe de 2 páginas (200).'); const [u, o] = f.l[1]; di([u, o.method, JSON.parse(o.body)], [PUERTA, 'POST', { host: 'app.triggui.com', key: CLAVE, keyLocation: `${CASA}/${CLAVE}.txt`, urlList: [CASA + '/', CASA + '/t/uno/'] }]); }
{ const f = falso(MAPA); di(await avisa({ pide: f.pide, hoy: new Date('2027-02-01T00:00:00Z') }), 'Nada nuevo que contarle a Bing.'); di(f.l.length, 1); di(await avisa({ pide: f.pide, todo: true, ensayo: true }), 'Le contaría a Bing de 3 páginas.'); di(f.l.length, 2); }
await assert.rejects(avisa({ pide: falso(MAPA, 403).pide, hoy: HOY }), /Bing contestó 403/); n++;
{ const U = nuevas(lee('public/sitemap.xml'), '0000-00-00'); di([U.length > 200, U.every((u) => fs.existsSync(new URL('public' + new URL(u).pathname + 'index.html', RAIZ)))], [true, true]); di(lee('.github/workflows/vigia.yml').includes('node scripts/avisa-a-bing.mjs'), true, 'el vigía ya no lo corre'); }
console.log(`🟢 El aviso a Bing: ${n} comprobaciones`);
