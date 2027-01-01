/* 📴 Triggui sin internet: se prepara cuando la app ya abrió y el teléfono no está ocupado. Todo lo hace public/sw.js. ?sw=no no lo prende. */
(function () {
  if (!('serviceWorker' in navigator) || /[?&]sw=no\b/.test(location.search) || !/^(https:|http:\/\/(127\.0\.0\.1|localhost))/.test(location.href)) return;
  var luego = window.requestIdleCallback || function (f) { setTimeout(f, 1); };
  function prende() {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function () { return navigator.serviceWorker.ready; }).then(function () {
      var c = navigator.connection || {}; if (c.saveData || /2g|3g/.test(c.effectiveType || '')) return;   // las portadas de los libros que siguen, solo si no le cuesta
      setTimeout(function () { luego(function () { try { var s = window.__trigguiDado && typeof libro !== 'undefined' && libro ? window.__trigguiDado.siguientes(12, libro, '') : []; s.forEach(function (b) { var u = b.portada_app && b.portada_app.src; if (u && new URL(u, location.href).origin === location.origin) fetch(u, { priority: 'low' }).catch(function () {}); }); } catch (e) {} }); }, 9000);
    }).catch(function () {});
  }
  if (document.readyState === 'complete') setTimeout(function () { luego(prende); }, 2500); else addEventListener('load', function () { setTimeout(function () { luego(prende); }, 2500); });
})();
