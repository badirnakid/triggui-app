// La Espiral, dentro y fuera de la app de las tiendas (24 de diciembre de 2026). Google Play pregunta en su cuestionario de edades por todo lo que
// se alcanza desde la app, aunque no sea parte de ella, y por las charlas de YouTube nadie puede responder palabra por palabra.
//   · Dentro de la app (window.ReactNativeWebView): la hoja de un libro abre completa y sin video, nada le pide nada a YouTube, y la puerta no promete video.
//   · En un navegador: el video de siempre, y la puerta lo dice.
// Correr: NODE_PATH=<carpeta con playwright> node scripts/test-app-sin-videos.mjs [chromium,webkit,firefox]
import { conocida } from './casa/conocida.mjs';
import { sinLibro } from './libro/sin-libro.mjs'; import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url), pw = require('playwright');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(RAIZ, u); if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port; let n = 0;
const libro = (k) => ({ titulo: 'Libro ' + k, titulo_en: 'Book ' + k, autor: 'Autora', _slug: 'libro-' + k, _edicion_numero: k, _manual_generated_at: `2026-12-0${k}T12:00:00Z`, colores: ['#1F5C46', '#E8A838'], frases: ['Una frase larga de prueba.'], frases_en: ['A long test sentence.'],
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
    for (const ruta of ['/espiral/', '/mi/?utm_campaign=lunes_espiral_miembro']) { const { c, p, errores } = await abre(false); await p.goto(base + ruta, { waitUntil: 'load' }); await p.waitForTimeout(300);
      const espiral = ruta === '/espiral/'; if (espiral) await p.click('#puertaSoy'); const s = await p.$eval(espiral ? '#puerta .de-clave .sub' : '#puerta .sub', (e) => e.textContent); assert.equal(/video/i.test(s), !dentro, `${que} · ${ruta}: la puerta dice «${s}»`); assert.match(s, espiral ? (lang === 'en' ? /every week.*its melody/ : /cada semana.*su melod\u00eda/) : lang === 'en' ? /its card.*its melody/ : /su tarjeta.*su melod\u00eda/, que);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), que + ': se sale de lado'); assert.deepEqual(errores, [], que); n++; await c.close(); }
    const { c, p, errores, tubo } = await abre(true); await p.goto(base + '/espiral/', { waitUntil: 'load' }); await p.waitForSelector('#foco', { state: 'visible', timeout: 12000 }); await p.waitForTimeout(2600);
    const q = await p.$eval('#foco', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.35]; }); await p.mouse.click(...q); await p.waitForSelector('#hoja.ver', { timeout: 6000 }); await p.waitForTimeout(500);
    const m = await p.evaluate(() => { const g = document.getElementById('hoja'), v = g.querySelector('.h-video iframe'); return { video: v && v.src, con: g.classList.contains('con-video'), marcos: document.querySelectorAll('iframe').length, libro: (g.querySelector('.h-libro') || {}).textContent || '', idea: (g.querySelector('.h-frase') || {}).textContent || '', liga: (g.querySelector('.h-ver') || { getAttribute() {} }).getAttribute('href') }; });
    assert.match(m.libro, lang === 'en' ? /^Book \d/ : /^Libro \d/, que + ': el libro'); assert.match(m.idea, lang === 'en' ? /lands/ : /aterriza/, que + ': la idea'); assert.match(m.liga, /^\/t\/libro-\d\/$/, que + ': la edici\u00f3n');
    if (dentro) assert.deepEqual([m.video, m.con, m.marcos, tubo], [null, false, 0, []], que + ': no debe haber video'); else { assert.match(m.video || '', /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}\?/, que + ': falta el video'); assert.equal(m.con, true, que); assert.ok(tubo.length >= 1, que); }
    await p.click('#hoja .h-cierra'); await p.waitForFunction(() => !document.getElementById('hoja').classList.contains('ver')); assert.deepEqual(errores, [], que + ': ' + errores.join(' · ')); n++; await c.close();
  }
  await b.close();
}
srv.close(); console.log(`🟢 la Espiral dentro y fuera de la app: ${n} casos`);
