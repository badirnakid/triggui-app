// Le cuenta a Bing (y a los buscadores que usan IndexNow) qué páginas son nuevas o cambiaron, a la mañana siguiente, para que no tengan que venir a buscarlas. Nació el 1 de enero de 2027.
//   node scripts/avisa-a-bing.mjs           las que el mapa del sitio, en vivo, marca con fecha de ayer o de hoy (UTC)
//   node scripts/avisa-a-bing.mjs --todo    todas
//   node scripts/avisa-a-bing.mjs --ensayo  solo dice cuántas; no manda nada
// Corre cada mañana con el vigía. La clave no es un secreto: es el archivo que demuestra que el sitio es nuestro (public/<clave>.txt).
import { fileURLToPath } from 'node:url';
export const CASA = 'https://app.triggui.com', CLAVE = '6850806f1c16946c42e3fdbda1b8d138', PUERTA = 'https://api.indexnow.org/indexnow';
/** Las páginas del mapa con fecha desde ese día. */
export const nuevas = (mapa, desde) => [...mapa.matchAll(/<loc>([^<]+)<\/loc><lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/g)].filter((x) => x[2] >= desde && x[1].startsWith(CASA + '/')).map((x) => x[1]);
export const ayer = (hoy = new Date()) => new Date(hoy.getTime() - 864e5).toISOString().slice(0, 10);
export async function avisa({ todo = false, ensayo = false, pide = fetch, hoy } = {}) {
  const r = await pide(CASA + '/sitemap.xml', { cache: 'no-store' }); if (!r.ok) throw new Error('el mapa del sitio contestó ' + r.status);
  const urlList = nuevas(await r.text(), todo ? '0000-00-00' : ayer(hoy)); if (!urlList.length) return 'Nada nuevo que contarle a Bing.'; if (ensayo) return `Le contaría a Bing de ${urlList.length} páginas.`;
  const s = await pide(PUERTA, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(CASA).host, key: CLAVE, keyLocation: `${CASA}/${CLAVE}.txt`, urlList: urlList.slice(0, 10000) }) });
  if (s.status !== 200 && s.status !== 202) throw new Error('Bing contestó ' + s.status + ': ' + (await s.text()).slice(0, 200)); return `Bing ya sabe de ${urlList.length} páginas (${s.status}).`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) avisa({ todo: process.argv.includes('--todo'), ensayo: process.argv.includes('--ensayo') }).then(console.log, (e) => { console.error('✘ ' + e.message); process.exit(1); });
