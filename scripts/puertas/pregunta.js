/* 🚪 LA PREGUNTA DE LA SEMANA (C1036). Todo vive aquí; la app solo le pregunta. Si algo falla, no hay pregunta y la app es la de siempre.
   · Sus textos, colores y libros salen de public/puertas.json, el mismo archivo del WhatsApp y del correo. Empieza el primer lunes de su calendario.
   · Adultos en español. Kids e inglés siguen con su primera pantalla.
   · ?pregunta=clima enseña esa pregunta cuando sea (así se ve antes de que empiece); ?pregunta=no, la app sin pregunta (la usan las pruebas de lo demás). ?pregunta=clima&toque=2 abre ya con su respuesta: lo usan el correo y las redes.
   · De quien toca solo se mide que tocó y en cuál pregunta, nunca cuál bloque. Los libros que ya le salieron se recuerdan en su aparato, para no repetirle. */
window.TrigguiPregunta = (function () {
  'use strict';
  var P = /*DATOS*/null, MARCA = '§pregunta', DURA = 1500, LENTAS = /ansiedad|sufrimiento|culpa|soledad|depresi|muerte/i;
  var ir = new URLSearchParams(location.search), ver = ir.get('pregunta') || '', toque = Number(ir.get('toque')) || 0, medio = ir.get('utm_medium') || '';
  var clave = '', cual = '', escribe = false, pendiente = '', cuenta = 0, t0 = 0, vigila = 0, ocupado = false, hecho = null, reloj = 0;
  try { if (!ver && !toque) ver = sessionStorage.getItem('pregunta_ver') || ''; } catch (e) {}
  function $(id) { return document.getElementById(id); }
  function lee(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function guarda(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  /** El lunes de esta semana, con la hora del teléfono: «2027-01-11». */
  function lunes() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  /** La pregunta que toca: la del calendario y, cuando se acaba, la que sigue en la lista. La misma cuenta que hace el WhatsApp (puDelLunes_). "" antes de empezar. */
  function deLaSemana(l) {
    var claves = Object.keys(P.puertas), cal = P.calendario, ini = cal[0].lunes;
    if (ver === 'no') return ''; if (ver && P.puertas[ver]) return ver;
    if (l < ini && !ver) return '';
    for (var i = 0; i < cal.length; i++) if (cal[i].lunes === l) return cal[i].puerta;
    return claves[Math.max(0, Math.round((Date.parse(l) - Date.parse(ini)) / 6048e5)) % claves.length];
  }
  function vale() { return !!clave && window.TRIGGUI_MODE !== 'kids' && TriggguiI18n.lang !== 'en'; }
  function hayLibros() { var d = window.__TRIGGUI_DATA__; return !!(d && d.libros && d.libros.length); }
  function dibujo(c) { return '<svg class="tp-ico" viewBox="0 0 240 240" aria-hidden="true">' + c[3] + '</svg>'; }
  function tonos(e, c) { e.style.setProperty('--a', c[0]); e.style.setProperty('--b', c[1]); e.style.setProperty('--t', c[2]); }

  /** Pone o quita la pregunta en la primera pantalla. La llama applyStrings, en cada apertura y en cada cambio de idioma. */
  function vestir() {
    var o = $('barraMagicaOverlay'), b = $('barraBloques'), p = $('barraPuerta'); if (!o || !b || !p) return;
    var v = vale(), con = v && !escribe, x = P.puertas[clave];
    o.classList.toggle('pregunta-viva', v); o.classList.toggle('con-pregunta', con);
    if (!v) return;
    if (b.getAttribute('data-clave') !== clave) {
      b.setAttribute('data-clave', clave); b.textContent = '';
      x.t.forEach(function (t, i) { var n = document.createElement('button'); n.type = 'button'; tonos(n, x.c[i]); if (x.c[i][2] === '#FFFFFF') n.setAttribute('data-claro', ''); n.innerHTML = dibujo(x.c[i]) + '<span>' + esc(t) + '</span>'; n.addEventListener('click', function () { toca(clave, i + 1, n); }); b.appendChild(n); });
    }
    p.textContent = escribe ? 'o toca la pregunta de la semana' : 'o escríbelo con tus palabras';
    [['c', x.c[2][0]], ['t', x.c[2][2]], ['1', x.c[0][0] + '57'], ['2', x.c[1][0] + '42'], ['3', x.c[2][0] + '3d']].forEach(function (v) { o.style.setProperty('--tp-' + v[0], v[1]); });   // el acento y el fondo de su pantalla
  }
  /** Vuelve a escribir la pregunta con su entrada de siempre: al pasar de los bloques a escribir, y de adultos a Kids. */
  function reescribe() {
    try { BarraMagica.applyStrings(); } catch (e) {}
    var w = document.querySelectorAll('#barraQuestion .bm-w'); [].forEach.call(w, function (e) { e.style.animation = 'none'; }); void $('barraQuestion').offsetWidth; [].forEach.call(w, function (e) { e.style.animation = ''; });
  }
  function cambiaDePuerta() {
    escribe = !escribe; guarda('pregunta_escribe', escribe ? lunes() : ''); reescribe();
    if (escribe) { try { track('pregunta_escribe', { puerta: clave }); } catch (e) {} var i = $('barraInput'); if (i) i.focus(); }
    else { var b = $('barraBloques').firstChild; if (b) b.focus({ preventScroll: true }); }
  }

  /** Tocó un bloque: su color llena la pantalla con lo primero que contesta Triggui y, debajo, empieza la entrega de siempre. */
  function toca(c, k, desde) {
    if (ocupado) return; ocupado = true; cual = c;
    var x = P.puertas[c], l = $('preguntaLienzo'), s = l.style; clearTimeout(reloj);
    tonos(l, x.c[k - 1]); l.innerHTML = dibujo(x.c[k - 1]) + '<p>' + esc(x.e[k - 1]) + '</p>';
    if (desde) { var r = desde.getBoundingClientRect(); s.setProperty('--x0', r.left + 'px'); s.setProperty('--y0', r.top + 'px'); s.setProperty('--x1', (innerWidth - r.right) + 'px'); s.setProperty('--y1', (innerHeight - r.bottom) + 'px'); }
    l.className = desde ? 'va crece' : 'va'; t0 = Date.now(); pendiente = MARCA + k + '.' + (++cuenta); vigila = setTimeout(quitar, 15000);
    var espera = window.__TRIGGUI_CAMBIO_LISTO__;   // venía de Kids y el catálogo de adultos todavía está llegando
    if (espera) espera.then(function (ok) { if (ok) entrega(); else quitar(); }); else if (hayLibros()) entrega();
  }
  function entrega() {
    if (!pendiente) return; var q = pendiente; pendiente = ''; clearTimeout(vigila);
    var va = function () { try { BarraMagica.submit(q); } catch (e) { quitar(); } }, o = $('barraMagicaOverlay');
    if (o.classList.contains('visible') && document.documentElement.classList.contains('mood-active')) va(); else { try { BarraMagica.openOverlay(true); } catch (e) {} setTimeout(va, 60); }
    reloj = setTimeout(quitar, Math.max(400, DURA - (Date.now() - t0)));
  }
  function quitar() {
    pendiente = ''; clearTimeout(vigila); ocupado = false; var l = $('preguntaLienzo'); if (!l || !l.classList.contains('va')) return;
    l.classList.add('fuera'); reloj = setTimeout(function () { l.className = ''; l.textContent = ''; }, 600);
  }

  function es(q) { return String(q || '').indexOf(MARCA) === 0; }
  /** Los libros de ese ánimo que están en el catálogo, sin repetir en este aparato. Primero los que tienen librería en México y ninguna palabra que pese; luego los demás. */
  function lista(libros, k) {
    var en = {}; libros.forEach(function (b, i) { if (b && b._slug) en[b._slug] = i; });
    var de = function (g) { return ((g || {})[k] || []).filter(function (s) { return en[s] !== undefined; }); }, a = de(P.libros), r = de(P.reserva), vistos = lee('pregunta_vistos') || [];
    var ligero = function (s) { return !(libros[en[s]].palabras || []).some(function (w) { return LENTAS.test(w); }); }, nuevo = function (s) { return vistos.indexOf(s) < 0; };
    var revuelve = function (g) { g = g.slice(); for (var i = g.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = g[i]; g[i] = g[j]; g[j] = t; } return g; };
    var todos = a.concat(r), orden = revuelve(a.filter(ligero).filter(nuevo)).concat(revuelve(r.filter(ligero).filter(nuevo)), revuelve(todos.filter(function (s) { return !ligero(s); }).filter(nuevo)));
    return orden.concat(todos.filter(function (s) { return !nuevo(s); }).sort(function (x, y) { return vistos.indexOf(x) - vistos.indexOf(y); })).map(function (s) { return en[s]; });
  }
  /** Lo que el filtro pregunta primero. Contesta lo mismo las veces que le pregunten por el mismo toque; null si no es un toque o no hay libros de la lista. */
  function elegir(libros, q) {
    if (!es(q)) return null;
    var i = hecho && hecho.q === q ? libros.indexOf(hecho.libro) : -1; if (i >= 0) return i === hecho.index ? hecho : Object.assign({}, hecho, { index: i });
    try {
      var l = lista(libros, Number(String(q).charAt(MARCA.length))); if (!l.length) return null;
      hecho = { q: q, libro: libros[l[0]], index: l[0], score: 1, reason: 'pregunta', otros: l.slice(1).map(function (i) { return libros[i]; }) };
      var v = (lee('pregunta_vistos') || []).filter(function (s) { return s !== hecho.libro._slug; }); v.push(hecho.libro._slug); guarda('pregunta_vistos', v.slice(-60));
      return hecho;
    } catch (e) { return null; }
  }
  /** Los que siguen en el dado: del mismo ánimo. Con un solo libro (la app arma así las frases de la entrada) contesta ese: la frase, los bloques y la tarjeta son del mismo libro. */
  function otros(libros, q, n) { if (!es(q)) return null; if (libros.length === 1) return libros; var h = elegir(libros, q); return h ? h.otros.filter(function (b) { return libros.indexOf(b) >= 0; }).slice(0, n) : null; }

  try {
    clave = deLaSemana(lunes()); escribe = !!clave && !toque && lee('pregunta_escribe') === lunes();
    vestir();
    $('barraPuerta').addEventListener('click', cambiaDePuerta);
    new MutationObserver(function () { var o = $('barraMagicaOverlay'), antes = o.classList.contains('con-pregunta'); vestir(); if (antes !== o.classList.contains('con-pregunta')) reescribe(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
    if (toque >= 1 && toque <= 3 && vale()) { toca(clave, toque); setTimeout(function () { try { history.replaceState(null, '', location.pathname); } catch (e) {} }, 5000); }   // viene de un correo o de una red: ya tocó
    if (ver && !toque) { try { sessionStorage.setItem('pregunta_ver', ver); } catch (e) {} }
  } catch (e) { clave = ''; }
  return {
    texto: function () { try { return vale() && !escribe ? P.puertas[clave].q : ''; } catch (e) { return ''; } }, vestir: function () { try { vestir(); } catch (e) {} }, es: es, elegir: elegir, otros: otros, quitar: quitar,
    listo: function () { if (pendiente && hayLibros()) entrega(); }, medida: function () { return { puerta: cual, de: /mail/i.test(medio) ? 'correo' : /social/i.test(medio) ? 'redes' : 'app' }; }
  };
})();
