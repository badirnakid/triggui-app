// La Espiral, dentro y fuera de la app de las tiendas (24 de diciembre de 2026). Google Play pregunta en su cuestionario de edades por todo lo que
// se alcanza desde la app, aunque no sea parte de ella, y por las charlas de YouTube nadie puede responder palabra por palabra.
//   · Dentro de la app (window.ReactNativeWebView): la puerta no promete video.
//   · En un navegador: la puerta lo dice.
//   · En los dos: la hélice no trae videos ni hoja de por medio (desde la 1.1); la portada abre el libro.
// Correr: NODE_PATH=<carpeta con playwright> node scripts/test-app-sin-videos.mjs [chromium,webkit,firefox]
import { conocida } from './casa/conocida.mjs';
import { sinLibro } from './libro/sin-libro.mjs'; import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url), pw = require('playwright');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(RAIZ, u); if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port; let n = 0;
const libro = (k) => ({ titulo: 'Libro ' + k, titulo_en: 'Book ' + k, autor: 'Autora', _slug: 'libro-' + k, _edicion_numero: k, _manual_generated_at: `2026-12-0${k}T12:00:00Z`, colores: ['#1F5C46', '#E8A838', '#7A1F3D', '#F2E6CF'], frases: ['Una frase larga de prueba.'], frases_en: ['A long test sentence.'],
  _nucleus: { edition_blocks_es: [], edition_blocks_en: [], og_phrases_es: [{ rol_sinfonico: 'aterrizar', phrase: 'Una idea que aterriza.' }], og_phrases_en: [{ rol_sinfonico: 'aterrizar', phrase: 'An idea that lands.' }] },
  _video: { candidatos: ['abrir', 'profundizar'].map((rol, i) => ({ id: `video${k}${i}-_aaa`.slice(0, 11), rol, idioma: 'en', titulo: 'Charla', pie: 'Una charla.', pie_en: 'A talk.' })) } });
const datos = JSON.stringify({ libros: [1, 2, 3].map(libro) });
for (const motor of (process.argv[2] || 'chromium').split(',')) {
  const b = sinLibro(await pw[motor].launch());
  for (const dentro of [true, false]) for (const lang of ['es', 'en']) for (const [w, h] of [[390, 844], [320, 568], [820, 1180]]) {
    const que = `${motor} · ${dentro ? 'en la app' : 'en el navegador'} · ${lang} · ${w}`, abre = async (miembro) => {
      const c = await conocida(b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, locale: lang === 'en' ? 'en-US' : 'es-MX' })), p = await c.newPage(), errores = [], tubo = []; p.on('pageerror', (e) => errores.push(e.message));
      if (dentro) await c.addInitScript(() => { window.ReactNativeWebView = { postMessage() {} }; });
      if (miembro) await c.addInitScript(() => { try { localStorage.setItem('triggui_espiral_v1', '{"c":"PRUEBA123"}'); } catch (e) {} });
      await c.route((u) => u.origin !== base, (r) => { const u = r.request().url(), si = (t, x) => r.fulfill({ status: 200, contentType: t, headers: { 'access-control-allow-origin': '*' }, body: x });
        if (/youtu/.test(u)) { tubo.push(u); return si('text/html', '<!doctype html><title>video</title>'); }
        if (/contenido_manual\.json/.test(u)) return si('application/json', datos); if (/script\.google\.com/.test(u)) return si('application/json', '{"ok":true,"senales":[],"estrellas":[]}'); return r.abort(); });
      return { c, p, errores, tubo }; };
    for (const ruta of ['/espiral/', '/mi/?utm_campaign=lunes_espiral_miembro']) { const { c, p, errores } = await abre(false); await p.goto(base + ruta, { waitUntil: 'load' }); await p.waitForURL(/\/espiral\//); await p.waitForTimeout(400);
      if (ruta === '/espiral/') await p.click('#puertaSoy'); const s = await p.$eval('#puerta .de-clave .sub', (e) => e.textContent); assert.equal(/video/i.test(s), !dentro, `${que} · ${ruta}: la puerta dice «${s}»`); assert.match(s, lang === 'en' ? /every week.*its melody/ : /cada semana.*su melod/, que);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), que + ': se sale de lado'); assert.deepEqual(errores, [], que); n++; await c.close(); }
    // Con clave: la portada abre su libro de una vez, sin hoja de por medio, y la hélice nunca le pide nada a YouTube. El video de cada libro está al pie de su tarjeta, y solo en un navegador (test-la-sorpresa-de-la-semana.mjs).
    const { c, p, errores, tubo } = await abre(true); await p.goto(base + '/espiral/', { waitUntil: 'load' }); await p.waitForFunction(() => window.__espiralEstado && __espiralEstado().n === 3 && document.body.classList.contains('adentro'), null, { timeout: 12000 }); await p.waitForTimeout(2400);
    assert.deepEqual([await p.evaluate(() => document.querySelectorAll('iframe,#hoja').length), tubo], [0, []], que + ': no debe haber video'); const va = await p.evaluate(() => __espiral.frente().ver); assert.match(va, /^\/\?libro=libro-\d$/, que); await p.locator('.f-abre').focus(); await p.keyboard.press('Enter'); await p.waitForURL(/\?libro=/, { timeout: 9000 }); assert.deepEqual(errores, [], que + ': ' + errores.join(' · ')); n++; await c.close();
  }
  await b.close();
}
srv.close(); console.log(`🟢 la Espiral dentro y fuera de la app: ${n} casos`);
