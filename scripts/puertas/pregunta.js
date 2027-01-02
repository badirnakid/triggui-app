/* 🚪 LA PREGUNTA DE LA SEMANA (C1036). Todo vive aquí; la app solo le pregunta. Si algo falla, no hay pregunta y la app es la de siempre.
   · Sus textos, colores y libros salen de public/puertas.json, el mismo archivo del WhatsApp y del correo, que empiezan el primer lunes de su calendario
     (28 de diciembre de 2026). La app, desde el sábado 26, con esa misma pregunta (go de Badir: «desde ya»).
   · Adultos y Kids, en español y en inglés: la misma semana para todos. Kids tiene la suya, dicha para niños, con sus colores, sus dibujos y sus cuentos (P.puertas[x].k y P.kids);
     el inglés vive en `en` de cada una.
   · ?pregunta=clima enseña esa pregunta cuando sea; ?pregunta=no, la app sin pregunta (la usan las pruebas de lo demás). ?pregunta=clima&toque=2 abre ya con su respuesta: lo usan el correo y las redes.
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
  /** La pregunta que toca: la del calendario y, cuando se acaba, la que sigue en la lista. La misma cuenta que hace el WhatsApp (puDelLunes_). Antes del primer lunes, la primera. */
  function deLaSemana(l) {
    var claves = Object.keys(P.puertas), cal = P.calendario, ini = cal[0].lunes;
    if (ver === 'no') return ''; if (ver && P.puertas[ver]) return ver;
    if (l < ini) return cal[0].puerta;
    for (var i = 0; i < cal.length; i++) if (cal[i].lunes === l) return cal[i].puerta;
    return claves[Math.max(0, Math.round((Date.parse(l) - Date.parse(ini)) / 6048e5)) % claves.length];
  }
  function vale() { return !!clave; }
  function kids() { return window.TRIGGUI_MODE === 'kids'; }
  function ingles() { return TriggguiI18n.lang === 'en'; }
  /** Esa pregunta, como toca en esta pantalla: la de adultos o la de Kids. c, sus colores y sus dibujos, los mismos en los dos idiomas. */
  function mia(k) { return kids() ? P.puertas[k].k : P.puertas[k]; }
  /** Lo que dice en el idioma de la app: q, la pregunta; t, los bloques; e, las respuestas. */
  function dice(k) { return ingles() ? mia(k).en : mia(k); }
  /** Quien prefiere escribir lo prefiere en su lista: que los adultos escriban no le quita la pregunta a Kids. */
  function escribeAqui() { return 'pregunta_escribe' + (kids() ? '_kids' : ''); }
  /** Lo que contesta al tocar: lo de esta hora, si lo tiene (scripts/puertas/horas.mjs); si no, lo de siempre. */
  function eco(c, k) { var x = dice(c), h = new Date().getHours(), d = (x.h || {})[h >= 5 && h < 12 ? 'm' : h >= 12 && h < 19 ? 't' : 'n']; return (d && d[k - 1]) || x.e[k - 1]; }
  function nombre(k) { return (kids() ? 'kids-' : '') + k; }   // con el que se mide
  function hayLibros() { var d = window.__TRIGGUI_DATA__; return !!(d && d.libros && d.libros.length); }
  function dibujo(c) { return '<svg class="tp-ico" viewBox="0 0 240 240" aria-hidden="true">' + c[3] + '</svg>'; }
  function tonos(e, c) { e.style.setProperty('--a', c[0]); e.style.setProperty('--b', c[1]); e.style.setProperty('--t', c[2]); }

  /** La medida de los bloques en esta pantalla: el alto es 2F, F² (o √5, 2 o F) veces el ancho, el mayor que quepa; en una pantalla ancha y baja, F² y más angostos. */
  function mide() {
    var o = $('barraMagicaOverlay'), d = o && o.querySelector('.barra-magica-inner'), b = $('barraBloques'); if (!b || !d || !d.clientHeight || !o.classList.contains('con-pregunta')) return;
    var F = (1 + Math.sqrt(5)) / 2, aire = Math.pow(F, -5), W = d.clientWidth, H = d.clientHeight, px = window.devicePixelRatio || 1, s, r, acostado = innerHeight <= 500;
    if (acostado) { s = Math.min(H - 126, W / (3 * F + 2 * aire)); r = 1 / F; }
    else {
      [].forEach.call(d.children, function (n) { var c = getComputedStyle(n); if (n !== b && c.display !== 'none') H -= n.offsetHeight + parseFloat(c.marginTop) + parseFloat(c.marginBottom); });
      s = W / (3 + 2 * aire); r = [2 * F, F * F, Math.sqrt(5), 2, F].filter(function (x) { return x * s <= H; })[0] || 0;
      if (r < F * F && H / (F * F) >= 96) { r = F * F; s = H / r; } else if (!r) { r = F; s = H / r; }
    }
    var fino = function (x) { return Math.floor(x * px) / px + 'px'; }, corto = Math.floor(s * px) / px, e = b.style;
    e.setProperty('--dk', !acostado && r < 1.8 ? String(2 * Math.pow(F, -3) * 12 / 11) : '');   // Kids: en el bloque más bajo, el dibujo mide lo que en adultos, para no tapar la palabra
    e.setProperty('--s', corto + 'px'); e.setProperty('--bw', acostado ? fino(corto * F) : corto + 'px'); e.setProperty('--bh', acostado ? corto + 'px' : fino(corto * r));
  }

  /** Pone o quita la pregunta en la primera pantalla. La llama applyStrings, en cada apertura y en cada cambio de idioma. */
  function vestir() {
    var o = $('barraMagicaOverlay'), b = $('barraBloques'), p = $('barraPuerta'); if (!o || !b || !p) return;
    var v = vale(), con = v && !escribe, x = v && mia(clave), en = ingles(), llave = clave + (kids() ? '.k' : '') + (en ? '.en' : '');
    o.classList.toggle('pregunta-viva', v); o.classList.toggle('con-pregunta', con);
    if (!v) return;
    if (b.getAttribute('data-clave') !== llave) {
      b.setAttribute('data-clave', llave); b.textContent = '';
      dice(clave).t.forEach(function (t, i) { var n = document.createElement('button'); n.type = 'button'; tonos(n, x.c[i]); if (x.c[i][2] === '#FFFFFF') n.setAttribute('data-claro', ''); n.innerHTML = dibujo(x.c[i]) + '<span>' + esc(t) + '</span>'; n.addEventListener('click', function () { toca(clave, i + 1, n); }); b.appendChild(n); });
    }
    // La primera vez que la ve, esa línea dice qué pasa al tocar un color, y el dedo de luz lo enseña (libro.js, «la primera vuelta»). Después, la de siempre
    var T = window.TrigguiLibro, guia = con && !!(T && T.vivo && T.vivo() && T.sabe && !T.sabe('escoge'));
    p.textContent = guia ? (kids() ? (en ? 'Tap one and I open a story for you.' : 'Toquen uno y les abro un cuento.') : en ? 'Tap one and I open a book for you.' : 'Toca uno y te abro un libro.') : escribe ? (en ? 'or tap this week\'s question' : 'o toca la pregunta de la semana') : (en ? 'or write it in your own words' : 'o escríbelo con tus palabras');
    p.classList.toggle('es-guia', guia); p.disabled = guia; if (guia) try { T.ensenaAEscoger(); } catch (e) {}
    [['c', x.c[2][0]], ['t', x.c[2][2]], ['1', x.c[0][0] + '57'], ['2', x.c[1][0] + '42'], ['3', x.c[2][0] + '3d']].forEach(function (v) { o.style.setProperty('--tp-' + v[0], v[1]); });   // el acento y el fondo de su pantalla
    if (con) mide();
  }
  /** Vuelve a escribir la pregunta con su entrada de siempre: al pasar de los bloques a escribir, y entre adultos y Kids. */
  function reescribe() {
    try { BarraMagica.entraPregunta(); } catch (e) {}
  }
  function cambiaDePuerta() {
    escribe = !escribe; guarda(escribeAqui(), escribe ? lunes() : ''); reescribe();
    if (escribe) { try { track('pregunta_escribe', { puerta: nombre(clave) }); } catch (e) {} var i = $('barraInput'); if (i) i.focus(); }
    else { var b = $('barraBloques').firstChild; if (b) b.focus({ preventScroll: true }); }
  }

  /** Tocó un bloque: su color llena la pantalla con lo primero que contesta Triggui y, debajo, empieza la entrega de siempre. */
  function toca(c, k, desde) {
    if (ocupado) return; ocupado = true; try { TrigguiLibro.sabe('escoge', true); } catch (e) {} cual = nombre(c); if (window.__siente) __siente(0, 'escoge');
    var x = mia(c), l = $('preguntaLienzo'), s = l.style; clearTimeout(reloj);
    tonos(l, x.c[k - 1]); l.innerHTML = dibujo(x.c[k - 1]) + '<p>' + esc(eco(c, k)) + '</p>';
    if (desde) { var r = desde.getBoundingClientRect(); s.setProperty('--x0', r.left + 'px'); s.setProperty('--y0', r.top + 'px'); s.setProperty('--x1', (innerWidth - r.right) + 'px'); s.setProperty('--y1', (innerHeight - r.bottom) + 'px'); s.setProperty('--esq', getComputedStyle(desde).borderTopLeftRadius); }
    l.className = 'va'; if (desde) { viaja(desde, l); l.className = 'va crece'; } t0 = Date.now(); pendiente = MARCA + k + '.' + (++cuenta); vigila = setTimeout(quitar, 15000);
    var espera = window.__TRIGGUI_CAMBIO_LISTO__;   // acaba de cambiar entre adultos y Kids, y el otro catálogo todavía está llegando
    if (espera) espera.then(function (ok) { if (ok) entrega(); else quitar(); }); else if (hayLibros()) entrega();
  }
  /** De dónde sale el dibujo: su lugar y su tamaño en el bloque, contra los que tendrá en la pantalla. */
  function viaja(desde, l) {
    var a = desde.querySelector('svg'), z = l.querySelector('svg'); if (!a || !z) return; a = a.getBoundingClientRect(); z = z.getBoundingClientRect(); if (!z.width) return;
    l.style.setProperty('--dx', (a.left + a.width / 2 - z.left - z.width / 2) + 'px'); l.style.setProperty('--dy', (a.top + a.height / 2 - z.top - z.height / 2) + 'px'); l.style.setProperty('--dz', String(a.width / z.width));
  }
  function entrega() {
    if (!pendiente) return; var q = pendiente; pendiente = ''; clearTimeout(vigila);
    var va = function () { try { BarraMagica.submit(q); } catch (e) { quitar(); } }, o = $('barraMagicaOverlay');
    if (o.classList.contains('visible') && document.documentElement.classList.contains('mood-active')) va(); else { try { BarraMagica.openOverlay(true); } catch (e) {} setTimeout(va, 60); }
    reloj = setTimeout(quitar, Math.max(400, DURA - (Date.now() - t0)));
  }
  function quitar() {
    pendiente = ''; clearTimeout(vigila); ocupado = false; var l = $('preguntaLienzo'); if (!l || !l.classList.contains('va')) return;
    l.classList.add('fuera'); reloj = setTimeout(function () { l.className = ''; l.textContent = ''; }, 720);
  }

  function es(q) { return String(q || '').indexOf(MARCA) === 0; }
  /** Con qué nombre está cada libro en las listas: el de su página o, si no tiene, su título hecho clave (el mismo de «Abre tu libro»). */
  function clave_(b) { return (b && b._slug) || String((b && b.titulo) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  /** ¿Hoy se puede comprar? (public/tiendas.js). Mientras ese archivo no llega, sí. */
  function hay(b) { try { return !window.TrigguiTiendas || !TrigguiTiendas.seConsigue || TrigguiTiendas.seConsigue(b); } catch (e) { return true; } }
  /** Los libros de ese ánimo que están en el catálogo, sin repetir en este aparato. Primero los que hoy se consiguen y no traen ninguna palabra que pese; luego los demás.
   *  Cuando ya le tocaron los de las listas, sigue el resto del catálogo de ese ánimo: cada día hay uno nuevo.
   *  Un libro recién horneado todavía no está en ninguna lista: trae su ánimo en el catálogo (scripts/animo.mjs) y sale en cuanto se acaban los escogidos a mano, antes que el resto.
   *  En inglés, los de sus propias listas: los que se consiguen en inglés y cuyas frases en inglés van con el ánimo. En Kids, sus cuentos. */
  function lista(libros, k) {
    var en = {}; libros.forEach(function (b, i) { if (b) en[clave_(b)] = i; });
    var de = function (g) { return ((g || {})[k] || []).filter(function (s) { return en[s] !== undefined; }); }, m = kids() ? P.kids : P, g = ingles() ? m.en : m, a = de(g.libros), r = de(g.reserva), z = de(g.resto), vistos = lee('pregunta_vistos') || [], de_lista = {}, suyo = ingles() ? '_animo_en' : '_animo';
    [m, m.en].forEach(function (x) { [x.libros, x.reserva, x.resto].forEach(function (y) { [1, 2, 3].forEach(function (q) { ((y || {})[q] || []).forEach(function (s) { de_lista[s] = 1; }); }); }); });
    var n = Object.keys(en).filter(function (s) { return Number(libros[en[s]][suyo]) === Number(k) && !de_lista[s]; });
    var ligero = function (s) { return !(libros[en[s]].palabras || []).some(function (w) { return LENTAS.test(w); }); }, nuevo = function (s) { return vistos.indexOf(s) < 0; };
    var revuelve = function (g) { g = g.slice(); for (var i = g.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = g[i]; g[i] = g[j]; g[j] = t; } return g; };
    var todos = a.concat(r, n, z), venta = function (s) { return hay(libros[en[s]]); }, falta = function (s) { return !venta(s); }, a1 = revuelve(a.filter(ligero).filter(nuevo)), r1 = revuelve(r.filter(ligero).filter(nuevo)), n1 = n.filter(ligero).filter(nuevo), z1 = revuelve(z.filter(ligero).filter(nuevo));
    var orden = a1.filter(venta).concat(r1.filter(venta), n1.filter(venta), z1.filter(venta), a1.filter(falta), r1.filter(falta), n1.filter(falta), z1.filter(falta), revuelve(todos.filter(function (s) { return !ligero(s); }).filter(nuevo)));
    return orden.concat(todos.filter(function (s) { return !nuevo(s); }).sort(function (x, y) { return vistos.indexOf(x) - vistos.indexOf(y); })).map(function (s) { return en[s]; });
  }
  /** De qué ánimo es un libro: el de su lista o el que trae. Si no está en ninguna, el de en medio. */
  function animoDe(b) { var s = clave_(b), m = kids() ? P.kids : P, g = ingles() ? m.en : m, k; for (k = 1; k <= 3; k++) if ([g.libros, g.reserva, g.resto].some(function (y) { return ((y || {})[k] || []).indexOf(s) >= 0; })) return k; return Number(b[ingles() ? '_animo_en' : '_animo']) || 2; }
  /** Lo que el filtro pregunta primero. Contesta lo mismo las veces que le pregunten por el mismo toque; null si no es un toque o no hay libros de la lista. */
  function elegir(libros, q) {
    if (!es(q)) return null;
    var i = hecho && hecho.q === q ? libros.indexOf(hecho.libro) : -1; if (i >= 0) return i === hecho.index ? hecho : Object.assign({}, hecho, { index: i });
    try {
      var l = lista(libros, Number(String(q).charAt(MARCA.length))); if (!l.length) return null;
      hecho = { q: q, libro: libros[l[0]], index: l[0], score: 1, reason: 'pregunta', otros: l.slice(1).map(function (i) { return libros[i]; }) };
      var v = (lee('pregunta_vistos') || []).filter(function (s) { return s !== clave_(hecho.libro); }); v.push(clave_(hecho.libro)); guarda('pregunta_vistos', v.slice(-300));
      return hecho;
    } catch (e) { return null; }
  }
  /** Los que siguen en el dado: del mismo ánimo. Con un solo libro (la app arma así las frases de la entrada) contesta ese: la frase, los bloques y la tarjeta son del mismo libro. */
  function otros(libros, q, n) { if (!es(q)) return null; if (libros.length === 1) return libros; var h = elegir(libros, q); return h ? h.otros.filter(function (b) { return libros.indexOf(b) >= 0; }).slice(0, n) : null; }

  try {
    clave = deLaSemana(lunes()); escribe = !!clave && !toque && lee(escribeAqui()) === lunes();
    vestir();
    $('barraPuerta').addEventListener('click', cambiaDePuerta);
    addEventListener('resize', mide); if (window.ResizeObserver) new ResizeObserver(mide).observe($('barraMagicaOverlay').querySelector('.barra-magica-inner')); if (document.fonts && document.fonts.ready) document.fonts.ready.then(mide);
    var modo = window.TRIGGUI_MODE;   // de adultos a Kids, y de regreso: otra pregunta, otros bloques
    new MutationObserver(function () { if (modo === window.TRIGGUI_MODE) return; modo = window.TRIGGUI_MODE; escribe = !!clave && lee(escribeAqui()) === lunes(); vestir(); try { BarraMagica.rotarPregunta(); } catch (e) {} reescribe(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
    if (toque >= 1 && toque <= 3 && vale()) { toca(clave, toque); setTimeout(function () { try { history.replaceState(null, '', location.pathname); } catch (e) {} }, 5000); }   // viene de un correo o de una red: ya tocó
    if (ver && !toque) { try { sessionStorage.setItem('pregunta_ver', ver); } catch (e) {} }
  } catch (e) { clave = ''; }
  return {
    texto: function () { try { return vale() && !escribe ? dice(clave).q : ''; } catch (e) { return ''; } }, acento: function () { return dice(clave).a; }, vestir: function () { try { vestir(); } catch (e) {} }, es: es, elegir: elegir, otros: otros, quitar: quitar, animoDe: animoDe,
    /* ✍️ para lo escrito (public/entiende.js): los libros de un ánimo, y el que ya salió */ lista: function (libros, k) { try { return lista(libros, k); } catch (e) { return []; } }, visto: function (b) { try { var v = (lee('pregunta_vistos') || []).filter(function (s) { return s !== clave_(b); }); v.push(clave_(b)); guarda('pregunta_vistos', v.slice(-300)); } catch (e) {} },
    listo: function () { if (pendiente && hayLibros()) entrega(); }, medida: function () { return { puerta: cual, de: /mail/i.test(medio) ? 'correo' : /social/i.test(medio) ? 'redes' : 'app' }; }
  };
})();
