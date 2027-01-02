/* 🎵 LA RADIO DE TU ESPIRAL. Solo con clave: los libros de cada semana traen melodía. El botón va junto a la portada de enfrente y toca la de ese libro; si te quedas en otro, pasa a la suya, y cuando una termina sigue la del libro de junto
   y la hélice camina con ella. Son 30 segundos de cada una, los que da Apple Music. Nunca suena sin que lo toques. La carga index.html, después de la hélice (spiral.js). */
(function () {
  var E = window.__espiral, caja = E && E.lienzo; if (!caja || !window.__ediciones) return;
  var T = window.pvT || function (es) { return es; }, svg = function (c, d) { return '<svg class="' + c + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + d + '"/></svg>'; }, TOCA = 'M8 5.5v13l11-6.5z', CALLA = 'M7 5h3.4v14H7zM13.6 5H17v14h-3.6z';
  var btn = document.createElement('button'), bar = document.createElement('div'); btn.id = 'vinHelice'; btn.type = 'button'; btn.hidden = true; btn.innerHTML = '<i class="vhAro"></i>' + svg('vhPlay', TOCA) + svg('vhPause', CALLA); caja.appendChild(btn);
  bar.id = 'vinBarra'; bar.setAttribute('role', 'group'); bar.hidden = true; bar.innerHTML = '<button class="vhBtn" type="button">' + svg('vhPlay', TOCA) + svg('vhPause', CALLA) + '</button><img class="vhCov" alt=""><div class="vhMeta"><p class="vhTit"></p><p class="vhArt"></p></div><a class="vhLink" href="#" target="_blank" rel="noopener noreferrer" aria-label="Apple Music"><img alt="Apple Music"></a>'; document.body.appendChild(bar);
  var q = function (s) { return bar.querySelector(s); }, pausa = q('.vhBtn'), foto = q('.vhCov'), tit = q('.vhTit'), art = q('.vhArt'), liga = q('.vhLink'), sello = liga.firstChild; sello.onerror = function () { var s = document.createElement('span'); s.textContent = 'Apple Music'; sello.replaceWith(s); sello = null; };
  var hora = new Date().getHours(), GUSTO = hora < 6 || hora >= 19 ? ['resonar', 'aterrizar', 'profundizar', 'abrir'] : hora < 12 ? ['abrir', 'profundizar', 'aterrizar', 'resonar'] : ['profundizar', 'abrir', 'aterrizar', 'resonar'];
  var au = new Audio(), libros = [], de = {}, cual = -1, va = {}, oidas = {}, fallos = 0, baja = 0, cierra = 0, cambia = 0; au.preload = 'none';
  /* El nombre de la canción, limpio: sin la versión, el año ni con quién, que vienen entre paréntesis */
  function limpia(t) { t = String(t || ''); return t.replace(/\s*[(\[][^)\]]*[)\]]/g, '').replace(/\s*[(\[][^)\]]*$/, '').trim() || t; }
  function suya(i) { var l = libros[i]; return l && l.m[(va[l.n] || 0) % l.m.length]; }
  function suena(si) { document.body.classList.toggle('suena', si); var t = si ? T('Pausa', 'Pause') : T('Escuchar su melodía', 'Listen to its melody'); btn.setAttribute('aria-label', t); pausa.setAttribute('aria-label', t); bar.setAttribute('aria-label', T('La melodía de este libro', 'The melody of this book')); if (sello) sello.src = 'https://tools.applemediaservices.com/api/badges/listen-on-apple-music/badge/' + T('es-mx', 'en-us'); }
  function pinta() { var c = suya(cual); if (!c) return; tit.textContent = limpia(c.cancion); art.textContent = c.artista; liga.href = c.link || '#'; if (c.art) { foto.src = String(c.art).replace(/\/\d+x\d+bb\./, '/200x200bb.'); foto.hidden = false; } else foto.hidden = true; avanza(0); }
  function avanza(p) { document.documentElement.style.setProperty('--vh', (p * 360).toFixed(1) + 'deg'); }
  function muestra() { bar.hidden = false; void bar.offsetWidth; bar.classList.add('abierta'); document.body.classList.add('oye'); clearTimeout(cierra); cierra = setTimeout(esconde, 4200); }
  function esconde() { bar.classList.remove('abierta'); document.body.classList.remove('oye'); setTimeout(function () { if (!bar.classList.contains('abierta')) bar.hidden = true; }, 260); }
  function calla() { clearInterval(baja); baja = 0; clearTimeout(cambia); au.pause(); au.volume = 1; suena(false); }
  function toca() {
    var c = suya(cual), l = libros[cual]; if (!c) return; clearInterval(baja); baja = 0; au.volume = 1; if (au.src !== c.preview) au.src = c.preview; pinta(); muestra();
    au.play().then(function () { suena(true); fallos = 0; if (!oidas[c.id]) { oidas[c.id] = 1; try { gtag('event', 'musica_play', { contexto: 'helice', slug: l.c, cancion: c.cancion, artista: c.artista }); } catch (e) {} }
      try { navigator.mediaSession.metadata = new MediaMetadata({ title: limpia(c.cancion), artist: c.artista, album: l.t || 'Triggui', artwork: c.art ? [{ src: c.art, sizes: '600x600', type: 'image/jpeg' }] : [] }); navigator.mediaSession.setActionHandler('play', toca); navigator.mediaSession.setActionHandler('pause', calla); navigator.mediaSession.setActionHandler('nexttrack', sigue); } catch (e) {}
    }).catch(function () { suena(false); });
  }
  /** Terminó: sigue la del libro de junto, el de la semana anterior, y la hélice va con ella. La próxima vez que toque este, suena otra de las suyas. */
  function sigue() { var l = libros[cual]; if (!l) return; va[l.n] = (va[l.n] || 0) + 1; cual = (cual + 1) % libros.length; E.lleva(de[libros[cual].c]); toca(); }
  /** Se va bajando y sigue la otra. (En el iPhone el volumen no se mueve desde la página: ahí solo cambia.) */
  function funde(f, paso) { if (baja) return; var v = 1; baja = setInterval(function () { v -= paso; if (v <= 0) { clearInterval(baja); baja = 0; f(); } else au.volume = Math.max(0, v); }, 60); }
  au.addEventListener('timeupdate', function () { avanza(Math.min(1, au.currentTime / 30)); if (au.currentTime >= 28.4) funde(sigue, .05); }); au.addEventListener('ended', sigue); au.addEventListener('error', function () { if (!au.src) return; if (++fallos >= 4) { fallos = 0; calla(); } else sigue(); });
  function frente() { var x = E.frente(); for (var i = 0; x && i < libros.length; i++) if (libros[i].n === x.ed) return i; return -1; }
  /** Cambió el de enfrente. Callada, el botón solo sale si ese libro trae melodía. Sonando, si te quedas en él, pasa a la suya. */
  function alPasar() { var i = frente(), sonando = !au.paused; btn.hidden = i < 0 && !sonando; clearTimeout(cambia); if (i < 0) return; if (!sonando) { cual = i; pinta(); return; } if (i !== cual) cambia = setTimeout(function () { if (frente() === i && !au.paused) funde(function () { cual = i; toca(); }, .12); }, 900); }
  btn.addEventListener('click', function () { if (!au.paused) { calla(); esconde(); return; } var i = frente(); if (i >= 0) cual = i; toca(); });
  pausa.addEventListener('click', function () { if (au.paused) toca(); else { calla(); clearTimeout(cierra); cierra = setTimeout(esconde, 1600); } });
  addEventListener('tg:frente', alPasar); new MutationObserver(function () { suena(!au.paused); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.__ediciones.then(function (L) {
    libros = (L || []).map(function (b) { var m = ((b._musica || {}).candidatos || []).filter(function (c) { return c && c.preview; }), g = function (c) { var i = GUSTO.indexOf(c.rol); return i < 0 ? 9 : i; }; return { n: b._edicion_numero, c: b._slug, t: b.titulo, m: m.slice().sort(function (x, y) { return g(x) - g(y) || (y.armonia || 0) - (x.armonia || 0); }) }; }).filter(function (l) { return l.m.length; }).sort(function (x, y) { return y.n - x.n; });
    libros.forEach(function (l) { de[l.c] = 'MI-' + l.c; }); suena(false); alPasar();
  }).catch(function () {});
})();
