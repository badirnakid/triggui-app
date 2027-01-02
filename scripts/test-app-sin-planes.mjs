// La puerta de la Espiral, dentro y fuera de la app de las tiendas (23 de diciembre de 2026). App Store (3.1.1(a)) y Google Play (Pagos, 4) no
// permiten que la app lleve a otro pago, y las dos piden la política de privacidad dentro de la app.
//   · Dentro de la app (window.ReactNativeWebView): ninguna liga a triggui.com fuera de «Privacidad»; «¿No te llega?» dice el WhatsApp, sin liga.
//   · En un navegador: las ligas de siempre, y «Privacidad».
//   · /mi/ lleva a /espiral/ con todo lo que traía la liga: quien llega de su correo de miembro cae en el campo para poner su clave.
// Correr: NODE_PATH=<carpeta con playwright> node scripts/test-app-sin-planes.mjs [chromium,webkit,firefox]
import { conocida } from './casa/conocida.mjs';
import { sinLibro } from './libro/sin-libro.mjs'; import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url), pw = require('playwright');
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(RAIZ, u); if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port; let n = 0;
const mira = (p) => p.evaluate(() => { const v = (e) => { if (!e) return false; const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0; };
  const m = document.getElementById('puerta'), a = document.getElementById('ayudaClave'), x = document.getElementById('privacidadPuerta'); return { ligas: [...m.querySelectorAll('a[href]')].filter(v).map((e) => e.getAttribute('href')), ayuda: a && [a.tagName, v(a), a.textContent.trim(), a.getAttribute('href')], aviso: [v(x), x && x.textContent, x && x.getAttribute('href')], fuera: Math.max(...[...m.querySelectorAll('.puerta-card *')].filter(v).map((e) => e.getBoundingClientRect().right)) - innerWidth, bajo: x ? x.getBoundingClientRect().bottom : 0, alto: innerHeight, texto: m.innerText }; });
for (const motor of (process.argv[2] || 'chromium').split(',')) {
  const b = sinLibro(await pw[motor].launch());
  for (const dentro of [true, false]) for (const lang of ['es', 'en']) for (const ruta of ['/espiral/', '/mi/?utm_campaign=lunes_espiral_miembro', '/mi/?utm_campaign=kids_espiral_miembro']) for (const [w, h] of [[390, 844], [320, 568]]) {
    const c = await conocida(b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, locale: lang === 'en' ? 'en-US' : 'es-MX' })), p = await c.newPage(), errores = []; p.on('pageerror', (e) => errores.push(e.message));
    if (dentro) await c.addInitScript(() => { window.ReactNativeWebView = { postMessage() {} }; });
    await c.route((u) => u.origin !== base, (r) => (/script\.google\.com/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true}' }) : r.abort()));
    await p.goto(base + ruta, { waitUntil: 'load' }); await p.waitForURL(/\/espiral\//); await p.waitForTimeout(450); const que = `${motor} · ${dentro ? 'en la app' : 'en el navegador'} · ${lang} · ${ruta} · ${w}`, sitio = lang === 'en' ? 'https://triggui.com/en/privacy' : 'https://triggui.com/privacy';
    let m = await mira(p); assert.deepEqual(m.aviso, [true, lang === 'en' ? 'Privacy' : 'Privacidad', sitio], que + ': «Privacidad»'); assert.ok(m.bajo <= m.alto, `${que}: «Privacidad» queda ${Math.round(m.bajo - m.alto)} px abajo de la pantalla`);
    if (ruta === '/espiral/') { assert.deepEqual(m.ligas, ['/', sitio], que + ': sin clave, abrir un libro'); await p.click('#puertaSoy'); await p.waitForTimeout(150); m = await mira(p); }   // la clave está a un toque
    const alSitio = () => m.ligas.filter((u) => /triggui\.com/.test(u) && !/app\.triggui\.com/.test(u) && u !== sitio);
    if (dentro) assert.deepEqual(alSitio(), [], que + ': ligas al sitio'); else assert.deepEqual(alSitio(), ['https://triggui.com/' + (lang === 'en' ? 'en/' : '') + (/kids/.test(ruta) ? 'kids/' : '#espiral')], que + ': la liga a los planes, en su idioma');
    await p.click('#manijaClave'); await p.fill('#pideCorreo', 'prueba@example.com'); await p.click('#pideBtn'); await p.waitForFunction(() => { const a = document.getElementById('ayudaClave'); return a && !a.hidden; }, null, { timeout: 6000 }); m = await mira(p);
    if (dentro) { assert.equal(m.ayuda[0], 'SPAN', que); assert.equal(m.ayuda[3], null, que); assert.match(m.ayuda[2], /WhatsApp.*55 3239 4017/, que); assert.deepEqual(alSitio(), [], que + ': ligas al sitio con la clave pedida'); }
    else { assert.equal(m.ayuda[0], 'A', que); assert.match(m.ayuda[3], /^https:\/\/wa\.me\/5215532394017/, que); }
    assert.ok(m.ayuda[1], que + ': la ayuda no se ve'); assert.ok(m.fuera <= 0, `${que}: se sale ${m.fuera} px`); assert.deepEqual(errores, [], que + ': ' + errores.join(' · ')); n++; await c.close();
  }
  await b.close();
}
srv.close(); console.log(`🟢 la puerta de la Espiral dentro y fuera de la app: ${n} casos`);
