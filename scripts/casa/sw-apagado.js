/* El interruptor: en lugar de public/sw.js, suelta lo guardado en cada teléfono y deja la app como antes del 31 de diciembre de 2026 (sin abrir sin internet). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => /^triggui-(casa|portadas)-/.test(n)).map((n) => caches.delete(n)))).then(() => self.registration.unregister())); });
