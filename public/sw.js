/* 📴 TRIGGUI SIN INTERNET (C1140, 31 de diciembre de 2026). Antes, sin conexión, salía una pantalla blanca. Ahora abre igual: la app, sus páginas y las portadas que ya se vieron viven en el teléfono.
   · Con internet no cambia nada: la app y los libros se piden siempre a la red, y lo guardado solo entra si la red no contesta (o tarda más de cuatro segundos). Nadie se queda con una versión vieja.
   · Lo que nunca cambia de contenido (las portadas, que llevan su huella en el nombre) sale de lo guardado, sin esperar.
   · No guarda nada de otro dominio ni nada de nadie: ni claves, ni correos, ni lo que se escribe.
   · Para apagarlo en todos los teléfonos: cambiar este archivo por scripts/casa/sw-apagado.js y subir. Cada teléfono lo suelta la próxima vez que abre. */
const CASA = 'triggui-casa-1', PORTADAS = 'triggui-portadas-1', ESPERA = 4000, CUANTAS = 90;
const PRIMERO = ['/', '/kids/', '/espiral/', '/paginas.json', '/paginas-kids.json', '/letra/jakarta.woff2', '/letra/fraunces.woff2', '/letra/playfair.woff2', '/letra/tinta.woff2', '/letra/fredoka.woff2', '/trigguiletras2.png', '/trigguiletrasblanco2.png', '/tiendas.js', '/entiende.js', '/css/triggui-kids-overlay.css', '/espiral/spiral.js', '/espiral/spiral.triggui.css', '/espiral/logo-triggui.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CASA).then((c) => Promise.all(PRIMERO.map((u) => c.add(u).catch(() => {}))))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => /^triggui-(casa|portadas)-/.test(n) && n !== CASA && n !== PORTADAS).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
/** Con qué nombre se guarda: la dirección sin lo que va después del «?». */
const nombre = (u) => u.origin + u.pathname;
const guarda = (donde, k, r) => { if (r && r.ok && r.type === 'basic') { const copia = r.clone(); caches.open(donde).then((c) => c.put(k, copia)).catch(() => {}); } return r; };
/** La red primero; si no contesta a tiempo, lo guardado. Si tampoco hay, se espera a la red. */
function laRed(e, u, si) {
  const k = nombre(u), red = fetch(e.request).then((r) => guarda(CASA, k, r)); e.waitUntil(red.catch(() => {}));
  const ya = () => caches.match(k).then((r) => r || (si ? caches.match(si) : undefined));
  return Promise.race([red.catch(() => null), new Promise((ok) => setTimeout(ok, ESPERA, null))]).then((r) => r || ya().then((g) => g || red));
}
async function laPortada(e, u) {
  const k = nombre(u), ya = await caches.match(k); if (ya) return ya; const r = await fetch(e.request); if (r.ok && r.type === 'basic') { const c = await caches.open(PORTADAS); await c.put(k, r.clone()); e.waitUntil(c.keys().then((l) => Promise.all(l.slice(0, Math.max(0, l.length - CUANTAS)).map((x) => c.delete(x))))); } return r;
}
/** Lo guardado ahora, y lo de la red para la próxima. */
function lasDos(e, u) { const k = nombre(u), red = fetch(e.request).then((r) => guarda(CASA, k, r)); e.waitUntil(red.catch(() => {})); return caches.match(k).then((r) => r || red); }
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || q.headers.has('range')) return; const u = new URL(q.url); if (u.origin !== self.location.origin || u.pathname === '/sw.js') return;
  if (q.mode === 'navigate') { const kids = u.pathname.startsWith('/kids'); e.respondWith(laRed(e, u, /^\/(kids\/?)?(t\/.*)?$/.test(u.pathname) ? self.location.origin + (kids ? '/kids/' : '/') : '')); return; }
  if (u.pathname.startsWith('/portadas/')) { e.respondWith(laPortada(e, u)); return; }
  if (/\.(json|js|css)$/.test(u.pathname)) { e.respondWith(laRed(e, u)); return; }
  if (/\.(woff2|png|webp|jpg|svg|ico)$/.test(u.pathname) && !/\/og\.(png|jpg)$/.test(u.pathname)) e.respondWith(lasDos(e, u));
});
