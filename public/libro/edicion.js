/* Lo arma scripts/libro/ediciones.mjs con edicion.js, dibujo.js y libro.js: no se edita aquí. */
(function () {
/* 📖 TE ABRÍ UN LIBRO, EN LA PÁGINA DE CADA LIBRO (/t/<libro>/ y /kids/t/<libro>/; C1076 y C1090, go de Badir del 27 y el 28 de diciembre de 2026). A esa página llegan las ligas del correo, del WhatsApp, de
   triggui.com, de la Espiral y de Google. Antes de esto enseñaba los cuatro bloques.
   Aquí solo va lo que libro.js le pide a la app y, en la página, se lo da la página: su libro (`state`), su tarjeta, su dado, su 😍, su Espiral y su tienda. El dibujo, los textos y los pasos son
   los mismos de la app. El librero también: vive en el mismo lugar del aparato, así que lo que abres aquí queda en tu librero de la app.
   Sirve igual en las páginas de antes (52, de libros que ya no están en el catálogo), que no traen ni telón, ni dado, ni 😍, ni inglés: ahí lo que falta no sale.
   Lo arma scripts/libro/ediciones.mjs en public/libro/edicion.js: se edita aquí, no allá. */
'use strict';
var html = document.documentElement, KIDS = /^\/kids\//.test(location.pathname), id = function (x) { return document.getElementById(x); };
if (typeof state === 'undefined' || !state || !html.classList.contains('libro-viene') || !getComputedStyle(html).getPropertyValue('--libro-css').trim()) { html.classList.remove('libro-viene'); return; }
var VIEJA = !id('tgCapa'); if (VIEJA) html.classList.add('libro-de-antes');

/* ---------- lo que en la página es distinto ---------- */
window.TrigguiLibroEn = {
  nombra: true,   // quien llega a la página de un libro ya sabe cuál es: su nombre va arriba. En la app es sorpresa
  busca: new URLSearchParams(location.search).get('utm_medium') === 'compartir' ? 'libro=' + state.id + '&de=amigo' : '',   // ?w=c: se la mandó alguien. La cabeza de la página ya lo cambió a utm_medium=compartir
  dice: { es: { volver: 'Ir a la pregunta de la semana' }, en: { volver: 'Go to the question of the week' } },
  compra: function () { var a = id('btnComprar'); return a && a.href && !/#$/.test(a.href) ? { url: a.href, tienda: a.getAttribute('data-tienda') || '' } : null; },   // la misma liga que la de su tarjeta
  idioma: id('tgLangPill') ? function () { id('tgLangPill').click(); } : false,   // el botón del libro aprieta el de la página. Las de antes no traen inglés: ahí no sale
  reabre: function (c) { location.href = (KIDS ? '/kids/' : '/') + '?libro=' + encodeURIComponent(c); }
};
window.TRIGGUI_MODE = KIDS ? 'kids' : 'adult';
window.TrigguiPregunta = window.TrigguiPregunta || { medida: function () { return { de: 'pagina' }; } };

/* ---------- lo que libro.js toma de la app ---------- */
var TriggguiI18n = { get lang() { return typeof tgLang !== 'undefined' && tgLang === 'en' && Array.isArray(state.frases_en) && state.frases_en.length === 4 ? 'en' : 'es'; } };
var track = function (que, x) { try { gtag('event', que, Object.assign({ contexto: 'edicion' }, x)); } catch (e) {} };
var getLocal = function (k, si) { try { var v = localStorage.getItem('triggui_' + k); return v ? JSON.parse(v) : si; } catch (e) { return si; } };
var __imgPortada = function (b, medida, falla) { var i = new Image(), suya = document.querySelector('#coverCTA img'), s = (typeof TG_COVER_SRC !== 'undefined' && TG_COVER_SRC) || (suya && suya.getAttribute('src')) || state.portada; if (!s) return null; i.decoding = 'async'; i.addEventListener('error', falla); i.src = s; return i; };
var revealed = true, grid = { children: [] }, portIdx = 0, render = function () {}, updateBadge = function () {}, saca = function (x, si) { return function () { var b = id(x); if (b && b.onclick) b.onclick(); else if (si) si(); }; };
var btnShare = { click: saca('tgLibro', function () { openOverlayFromBlocks(); }) }, btnEspiral = { onclick: saca('tgEsp', function () { location.href = '/espiral/'; }) }, miembro = function () { try { return !!(JSON.parse(localStorage.getItem('triggui_espiral_v1') || 'null') || {}).c; } catch (e) { return false; } };
/* 😍 Con clave, lo guarda la página, como siempre. Sin clave ya quedó en tu librero; aquí se deja en espera, por si un día entras con la tuya. Es el mismo renglón que deja la app (window.__miGuardarCombo). */
var btnLike = { onclick: function () {
  if (miembro()) { saca('tgLike')(); return; } if (VIEJA) return;
  try { var b = libro, c = new URLSearchParams({ accion: 'marcar', slug: state.id, catalogo: KIDS ? 'kids' : 'adulto', evento: 'combo', componente: 'combo', titulo: b.titulo, portada: state.portada || '', payload: JSON.stringify({ palabras: b.palabras, frases: b.frases, palabras_en: b.palabras_en || [], frases_en: b.frases_en || [], titulo_en: b.titulo_en, idioma: TriggguiI18n.lang, colores: b.colores, textColors: state.textColors || [], autor: b.autor, accent: b.tarjeta.style.accent || b.colores[1] }) }), a = JSON.parse(localStorage.getItem('triggui_pendiente_v1') || '[]'); a.push({ id: Date.now() + '-' + Math.floor(Math.random() * 1e5), q0: c.toString(), ts: Date.now() }); localStorage.setItem('triggui_pendiente_v1', JSON.stringify(a.slice(-10))); track('combo_pendiente', { book: b.titulo }); } catch (e) {}
} };
var btnOtro = { click: saca('tgDado', function () { fetch('/t/ediciones.json').then(function (r) { return r.json(); }).then(function (d) { var l = (d[KIDS ? 'kids' : 'adulto'] || []).filter(function (x) { return x && x !== state.id; }); if (l.length) location.href = (KIDS ? '/kids/t/' : '/t/') + l[Math.floor(Math.random() * l.length)] + '/'; }).catch(function () { location.href = KIDS ? '/kids/' : '/'; }); }) };
var BarraMagica = { openOverlay: function () { location.href = (KIDS ? '/kids/' : '/') + '?barra=1'; }, submit: function () {} };
var createFloatingHeart = function (x, y) { var h = document.createElement('div'); h.className = 'tg-heart'; h.textContent = ['❤️', '😍', '🔥'][Math.floor(Math.random() * 3)]; h.style.left = x + 'px'; h.style.top = y + 'px'; h.style.setProperty('--tx', (Math.random() - .5) * 60 + 'px'); document.body.appendChild(h); setTimeout(function () { h.remove(); }, 1200); };
var libro = (function () {
  var de = getComputedStyle(document.body), color = function (n) { return de.getPropertyValue(n).trim(); }, marcas = function (p) { return (p || []).filter(function (x) { return x && /^edition_block/.test(x.origin); }); };
  return { _slug: state.id, titulo: state._tes || state.titulo, titulo_en: state.titulo_en || '', autor: state.autor || '', palabras: state._pes || state.palabras, frases: state._fes || state.frases, palabras_en: state.palabras_en, frases_en: state.frases_en,
    colores: state.colores, tarjeta: { style: { accent: color('--accent'), paper: color('--card-paper'), ink: color('--card-ink') } }, _nucleus: { edition_blocks_es: marcas(state._bes || state.bocadoEcoPool), edition_blocks_en: marcas(state.bocadoEcoPool_en) }, _musica: { candidatos: state.musica || [] } };
})();
/* Al cerrar el libro, su música se calla, como en la app. */
window.__vinilo = window.__vinilo || { apaga: function () { var v = id('vinilo'); if (v && v.classList.contains('sonando')) id('vinNucleo').click(); } };

/* ---------- la página ---------- */
if (KIDS) html.setAttribute('data-mode', 'kids');
/* Cómo se llaman sus botones y su portada para quien los oye: en el idioma de la página, al abrir, al cambiarlo y cuando la música empieza o se calla. */
var nombres = function () { var en = TriggguiI18n.lang === 'en', v = id('vinilo'), pon = function (e, x) { if (e && e.getAttribute('aria-label') !== x) e.setAttribute('aria-label', x); };
  pon(v, en ? 'Music for this book' : 'Música de este libro'); pon(id('vinNucleo'), v && v.classList.contains('sonando') ? (en ? 'Pause' : 'Pausa') : (en ? 'Play 30 seconds' : 'Reproducir 30 segundos'));
  pon(id('tgDado'), KIDS ? (en ? 'Another story at random' : 'Otro cuento al azar') : (en ? 'Another book at random' : 'Otro libro al azar')); document.querySelectorAll('#coverCTA img, #silCover').forEach(function (i) { i.alt = (en && libro.titulo_en) || libro.titulo; }); };
html.lang = TriggguiI18n.lang; nombres(); if (id('vinilo')) new MutationObserver(nombres).observe(id('vinilo'), { attributes: true, attributeFilter: ['class'] });
var pastilla = id('tgLangPill'); if (pastilla) pastilla.addEventListener('click', function () { setTimeout(function () { html.lang = TriggguiI18n.lang; nombres(); }, 0); });

/* 🖍️ EL ACENTO DE UNA FRASE: la palabra o el grupo corto sin el cual la frase pierde su chiste (la sorpresa, la acción o la imagen). Lleva el color y la raya.
   Lo dice `marca`, que viene en el catálogo frase por frase; el lugar lo da el sentido, nunca la posición (Badir, 27 de diciembre de 2026, 00:30).
   Vive en scripts/acento/ y es el mismo en la app y en la página de cada libro. Sin marca (una copia vieja del catálogo), la última palabra con peso. */
window.TrigguiAcento = (function () {
  'use strict';
  var LETRA = /[\p{L}\p{N}]/u;
  var LIGERAS = ' a al algo ante así aún bajo cada casi como cómo con cual cuál cuando cuándo de del desde donde dónde e el él ella ellas ellos en entre era eres es esa esas ese eso esos esta está están estás este esto estos fue ha hace han has hasta hay hoy la las le les lo los más me mi mis mismo misma mucho muy nada ni no nos o otra otro para pero poco por porque pues que qué quien quién se sea ser si sí siempre sin sobre son su sus tan tanto te ti tiene todo todos tu tú tus un una uno unos y ya yo about again all am an and any are as at away be been but by can did do does down for from get had has have he her here him his how i if in into is it its just like me more most my never no not now of off on one or our out over she so some than that the their them then there these they this those to today too up us very was we were what when where which who why will with would you your yours ';
  // Las que no se quedan solas al final de un renglón: van con la palabra que sigue («los calcetines», «no recuerdas», «of the house»).
  var PEGAN = ' a al con de del e el en la las le les lo los me mi mis ni no nos o para por que se si sin su sus te tu tus u un una unas unos y an and at by for from her his i if in its my not of on or our the their to with your ';
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  /** Dónde está la marca, como palabra completa; -1 si no está. */
  function busca(t, m) {
    var a = t.toLowerCase(), b = m.toLowerCase(), i = -1; if (a.length !== t.length) a = t;
    while ((i = a.indexOf(b, i + 1)) >= 0) if (!(LETRA.test(a.charAt(i - 1)) && LETRA.test(b.charAt(0))) && !(LETRA.test(a.charAt(i + b.length)) && LETRA.test(b.charAt(b.length - 1)))) return i;
    return -1;
  }
  function conPeso(t) {
    var p = t.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [], k = p.length - 1; if (k < 0) return [0, t.length];
    while (k > 0 && LIGERAS.indexOf(' ' + p[k].toLowerCase() + ' ') >= 0) k--; if (!k && LIGERAS.indexOf(' ' + p[0].toLowerCase() + ' ') >= 0) k = p.length - 1;
    for (var i = 0, j = 0; j <= k; j++) i = t.indexOf(p[j], i) + (j < k ? p[j].length : 0);
    return [i, i + p[k].length];
  }
  /** [antes, el acento, después]. Los signos del final llevan el color solo si el acento cierra la frase, y los que abren, solo si la empieza. */
  function parte(texto, marca) {
    var t = String(texto || '').replace(/\s+/g, ' ').trim(), i = marca ? busca(t, String(marca)) : -1, j = i + String(marca || '').length;
    if (i < 0) { var c = conPeso(t); i = c[0]; j = c[1]; }
    if (!LETRA.test(t.slice(j))) j = t.length;
    if (!LETRA.test(t.slice(0, i))) while (i && '¿¡«“"('.indexOf(t.charAt(i - 1)) >= 0) i--;   // el dibujito del principio nunca es acento
    return [t.slice(0, i), t.slice(i, j), t.slice(j)];
  }
  /** Los pedazos que no se parten entre renglones, de atrás para adelante y de 18 letras o menos: una palabra ligera con la que sigue, el dibujito con la primera palabra y un acento de
      hasta 12 letras, sin contar sus signos. Uno que cruce la orilla del acento sin traerlo completo se corta ahí. [[primera, última], …] */
  function pedazos(ws, x, y, corto) {
    var r = [], e = ws.length - 1, s;
    while (e >= 0) { s = e; while (s > 0 && (ws[s - 1].pega || (corto && s > x && s <= y)) && ws[e].b - ws[s - 1].a <= 18) s--; r.unshift([s, e]); e = s - 1; }
    return r.reduce(function (l, q) { var a = q[0], b = q[1], c = a < x && b >= x && b < y ? x : a > x && a <= y && b > y ? y + 1 : 0; return l.concat(c ? [[a, c - 1], [c, b]] : [q]); }, []);
  }
  /** Escribe la frase en `el`, palabra por palabra, cada una con su turno (--n). Un signo pegado al acento (la coma de «tu cabeza, hoy») va con la tinta de la frase. */
  function pinta(el, texto, marca, color) {
    var p = parte(texto, marca), t = p.join(''), i = p[0].length, j = i + p[1].length, k = 0, x = -1, y = -1;
    var ws = t.split(' ').map(function (w, n) {
      var a = k, b = k + w.length, u = Math.max(a, i), v = Math.min(b, j), va = u < v, s = esc(w), solo = w.toLowerCase().replace(/[^\p{L}\p{N}'’]/gu, ''); k = b + 1;
      if (va) { if (x < 0) x = n; y = n; s = (u > a ? '<span class="tr-i">' + esc(t.slice(a, u)) + '</span>' : '') + esc(t.slice(u, v)) + (v < b ? '<span class="tr-i">' + esc(t.slice(v, b)) + '</span>' : ''); }
      return { a: a, b: b, pega: !solo || (LETRA.test(w.charAt(w.length - 1)) && PEGAN.indexOf(' ' + solo + ' ') >= 0), h: '<span class="tr-w" style="--n:' + n + '">' + s + '</span>' };
    });
    var h = pedazos(ws, x, y, p[1].replace(/[^\p{L}\p{N}'’ ]/gu, '').length <= 12).map(function (q) {
      var s = ''; for (var n = q[0]; n <= q[1]; n++) s += (n > q[0] ? ' ' : '') + (n === x && q[0] < x ? '<span class="tr-a">' : '') + ws[n].h + (n === y && q[0] < x ? '</span>' : '');
      if (q[0] >= x && q[0] <= y && q[1] > y) s = s.replace(ws[y].h, ws[y].h + '</span>').replace(ws[x].h, (q[0] === x ? '<span class="tr-a">' : '') + ws[x].h);
      if (q[1] > q[0]) s = '<span class="tr-j">' + s + '</span>';
      return (q[0] === x && q[1] <= y ? '<span class="tr-a">' : '') + s + (q[1] === y && q[0] >= x ? '</span>' : '');
    }).join(' ');
    el.classList.add('tr-f'); el.style.setProperty('--tr-n', ws.length); if (color) el.style.setProperty('--tr-c', color); el.innerHTML = h;
  }
  return { parte: parte, pinta: pinta };
})();
var TrigguiAcento = window.TrigguiAcento;

/* 📖 EL LIBRO CERRADO, DIBUJADO (C1059, 27 de diciembre de 2026). Un libro visto por el canto: sus hojas, pintadas en cuatro partes con sus cuatro colores, y se apartan bajo el dedo.
   Es el mismo dibujo en la app, en el WhatsApp, en el correo y en la liga que se manda: vive en scripts/libro/dibujo.js y triggui.com lleva una copia (la cuida su prueba).
   Dibuja sobre cualquier lienzo 2D. l: {c: sus cuatro colores, kids}; m: {W, cx, y0, h, w0, w1, chispa}, la medida; e: {o: qué tan apartadas van las hojas; u, v: dónde está el dedo;
   ab: qué tan abierto va; leidas: las partes que ya se leyeron; tinta: hasta dónde llegó la pintura del canto}. Contesta {fx, fy, p0, pw}: por dónde se abre. */
var LibroDibujo = (function () {
  'use strict';
  var F = (1 + Math.sqrt(5)) / 2, HOJAS = 112, azar = [], i;
  for (i = 0; i < HOJAS; i++) { var z = Math.sin(i * 127.1 + 11.7) * 43758.5453; azar.push(z - Math.floor(z)); }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mez(a, b, t) { return a.map(function (x, i) { return x + (b[i] - x) * t; }); }
  function css(c, a) { return 'rgba(' + c.map(function (x) { return Math.round(x); }).join(',') + ',' + (a === undefined ? 1 : a) + ')'; }
  function luz(c) { var f = function (v) { return (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }
  function suave(t) { return t * t * (3 - 2 * t); }
  function tope(x, a, b) { return Math.max(a, Math.min(b, x)); }
  var BLANCO = [255, 255, 255], NEGRO = [0, 0, 0], HUESO = [236, 230, 216], SIN = [58, 58, 66];
  /** En cuál de las cuatro partes cae u (0, la primera hoja; 1, la última). */
  function parte(u) { return tope(Math.floor(u * 4), 0, 3); }
  /** El color de la hoja que está en u, con la unión entre partes difuminada. */
  function tinte(cs, u) { var k = parte(u), f = u * 4 - k, m = .13; if (f > 1 - m && k < 3) return mez(cs[k], cs[k + 1], suave((f - 1 + m) / (2 * m))); if (f < m && k) return mez(cs[k - 1], cs[k], suave(.5 + f / (2 * m))); return cs[k]; }
  var guardados = {}, cuantos = 0;
  /** El color de cada hoja: el de su parte, con su grano; descolorida si ya se leyó, y sin pintar si la pintura todavía no llega. */
  function hojasDe(cs, leidas, tinta, kids) {
    var llave = cs.join() + '|' + leidas.join('') + '|' + Math.round(tinta * 60) + (kids ? 'k' : ''); if (guardados[llave]) return guardados[llave];
    if (++cuantos > 160) { guardados = {}; cuantos = 0; }
    return (guardados[llave] = azar.map(function (z, i) {
      var n = (i + .5) / HOJAS, leida = leidas.indexOf(parte(n)) >= 0, c = kids ? cs[parte(n)] : tinte(cs, n);
      if (leida) c = mez(c, kids ? BLANCO : HUESO, kids ? .74 : .62);
      if (tinta < 1) c = mez(kids ? BLANCO : SIN, c, tope((tinta * 1.25 - n) * 4 + 1, 0, 1));
      if (!kids) { c = mez(c, z > .5 ? BLANCO : NEGRO, Math.abs(z - .5) * .26); c = mez(c, NEGRO, .16 * (1 - Math.abs(2 * n - 1))); }
      return [c, css(c)];
    }));
  }
  function caja(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function pinta(g, l, m, e) {
    e = e || {};
    var kids = !!l.kids, cs = l.c.map(rgb), W = m.W, y0 = m.y0, h = m.h, cx = m.cx === undefined ? W / 2 : m.cx, ab = e.ab || 0, u = e.u === undefined ? .5 : e.u, v = e.v === undefined ? .5 : e.v, leidas = e.leidas || [], tinta = e.tinta === undefined ? 1 : e.tinta;
    var ap = suave(e.o || 0), tapa = Math.max(kids ? 8 : 6, h * (kids ? .036 : .024)), w = m.w0 + (m.w1 - m.w0) * ap, fuga = ab * ab * (3 - 2 * ab), izq = cx - w / 2 - fuga * W * .8, der = cx + w / 2 + fuga * W * .8, A = m.w1 * .135 * ap + fuga * W * .95, L = m.w1 * .15 + fuga * W;
    var p0 = izq + tapa, pw = der - izq - 2 * tapa, fx = p0 + u * pw, y1 = y0 + h, fy = y0 + v * h, kt = .82 - .5 * v, kb = .32 + .5 * v, base = cs.slice().sort(function (a, b) { return luz(a) - luz(b); })[0], pasta = kids ? cs[2] : mez(cs[2], NEGRO, .12), s, q, n;
    if (tinta < 1) { var falta = 1 - suave(tinta); pasta = mez(pasta, kids ? BLANCO : SIN, falta); base = mez(base, NEGRO, falta * .6); }
    var orla = Math.max(2.2, h * .0085), hojas = hojasDe(cs, leidas, tinta, kids), gr = Math.max(1, pw / HOJAS * .94);
    g.save(); g.globalAlpha = 1 - suave(tope((ab - .55) / .45, 0, 1)); g.lineJoin = 'round';
    // la sombra en la mesa
    var ys = y1 + h * .035;
    if (kids) { g.fillStyle = 'rgba(0,0,0,.09)'; g.beginPath(); g.ellipse(cx, ys + h * .012, (der - izq) * .56, h * .036, 0, 0, 7); g.fill(); }
    else { s = g.createRadialGradient(cx, ys, 0, cx, ys, w * .72); s.addColorStop(0, 'rgba(0,0,0,.75)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, ys * .93); g.scale(1, .07); g.fillStyle = s; g.fillRect(cx - W, y1 - w, 2 * W, 2 * w + h); g.restore(); }
    // el listón
    var lx = p0 + pw * .7 + A * .25, ly = y1 - 2, la = Math.max(5, h * (kids ? .03 : .02)), ll = h * .115; g.fillStyle = css(tinta < 1 ? mez(kids ? BLANCO : SIN, cs[1], suave(tinta)) : kids ? cs[1] : mez(cs[1], NEGRO, .08));
    g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + la, ly); g.lineTo(lx + la * 1.35, ly + ll); g.lineTo(lx + la * .75, ly + ll - la * .7); g.lineTo(lx + la * .1, ly + ll); g.closePath(); g.fill(); if (kids) { g.strokeStyle = '#000'; g.lineWidth = orla * .8; g.stroke(); }
    // las pastas
    var ceja = h * .018; [[izq, 1], [der - tapa, -1]].forEach(function (t) {
      var x = t[0], d = t[1], r = tapa * .5;
      if (kids) g.fillStyle = css(pasta); else { q = g.createLinearGradient(x, 0, x + tapa, 0); q.addColorStop(d > 0 ? 0 : 1, css(mez(pasta, BLANCO, .22))); q.addColorStop(d > 0 ? 1 : 0, css(mez(pasta, NEGRO, .35))); g.fillStyle = q; }
      caja(g, x, y0 - ceja, tapa, h + 2 * ceja, d > 0 ? [r, 1, 1, r] : [1, r, r, 1]); g.fill();
    });
    // adentro: donde se apartan, se ve el papel y su luz
    var holgura = function (sitio) { return fuga + (1 - fuga) * (1 - Math.exp(-Math.max(0, sitio) / (m.w1 * .07))); };
    g.fillStyle = kids ? css(mez(mez(base, BLANCO, .3), NEGRO, .1)) : css(mez(base, NEGRO, .55)); g.fillRect(p0, y0, pw, h);
    if (A > 1) {
      var cen = tinte(cs, u), boca = function (d, a, b) {
        var B = A * holgura(d < 0 ? fx - p0 : p0 + pw - fx);   // cerca de una pasta hay menos lugar: el papel no se asoma más que sus hojas
        if (kids) g.fillStyle = b; else { q = g.createLinearGradient(fx, 0, fx + d * B * 1.15, 0); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; }
        g.beginPath(); g.moveTo(fx, y0); g.lineTo(fx, y1); g.lineTo(fx + d * B * kb, y1); g.quadraticCurveTo(fx + d * B * 1.32, fy, fx + d * B * kt, y0); g.closePath(); g.fill();
      };
      boca(-1, css(mez(cen, [120, 104, 82], .55)), kids ? '#F1ECDD' : '#FFFDF6'); boca(1, css(mez(cen, [120, 104, 82], .4)), kids ? '#FFFDF4' : '#FBF6EA');
      if (kids) { g.strokeStyle = '#000'; g.lineWidth = orla * .7; g.beginPath(); g.moveTo(fx, y0); g.lineTo(fx, y1); g.stroke(); }
    }
    // las hojas, una por una
    var suelta = null; try { suelta = typeof Path2D === 'function' ? new Path2D() : null; } catch (x) {} var paso = kids ? 8 : 3; g.lineCap = 'butt';
    var hoja = function (k) {
      n = (k + .5) / HOJAS; var x = p0 + n * pw, d = x - fx, lado = d < 0 ? -1 : 1, cerca = Math.exp(-Math.abs(d) / L), emp = lado * A * cerca * holgura(lado < 0 ? x - p0 : p0 + pw - x), t = kids ? 0 : (azar[(k * 7) % HOJAS] - .5) * 1.6;
      return { x: x, emp: emp, cerca: cerca, t: t, quieta: Math.abs(emp) < .35 };
    }, traza = function (p, a) { p.moveTo(a.x + a.emp * kt, y0 + a.t); if (a.quieta) p.lineTo(a.x + a.emp * kb, y1 + a.t); else p.quadraticCurveTo(a.x + a.emp * 1.32, fy, a.x + a.emp * kb, y1 + a.t); };
    for (var k = 0; k < HOJAS; k++) {
      var a = hoja(k), luces = kids ? 0 : a.cerca * ap * .34; g.strokeStyle = luces > .02 ? css(mez(hojas[k][0], BLANCO, luces)) : hojas[k][1]; g.lineWidth = kids ? gr * 1.7 : gr * (1 + a.cerca * ap * .15);
      g.beginPath(); traza(g, a); g.stroke(); if (suelta && k % paso === (kids ? 4 : 0)) traza(suelta, a);
    }
    if (suelta) { g.strokeStyle = kids ? 'rgba(0,0,0,.34)' : 'rgba(0,0,0,.2)'; g.lineWidth = kids ? Math.max(1, orla * .36) : .6; g.stroke(suelta); }
    if (kids) {
      // la orilla negra: donde se abre, arriba, abajo y las dos pastas
      g.strokeStyle = '#000'; g.lineWidth = orla;
      if (A > 1) { g.beginPath(); var j = tope(Math.ceil(u * HOJAS - .5), 1, HOJAS - 1); traza(g, hoja(j - 1)); traza(g, hoja(j)); g.stroke(); }
      g.beginPath(); g.moveTo(p0, y0); g.lineTo(p0 + pw, y0); g.moveTo(p0, y1); g.lineTo(p0 + pw, y1); g.stroke();
      [[izq, 1], [der - tapa, -1]].forEach(function (t) { var r = tapa * .5; caja(g, t[0], y0 - ceja, tapa, h + 2 * ceja, t[1] > 0 ? [r, 1, 1, r] : [1, r, r, 1]); g.stroke(); });
      // las rayitas de sorpresa, como en un cómic
      if (ap > .05 && fuga < .5 && m.chispa !== 0) { g.lineCap = 'round'; g.globalAlpha *= ap * (1 - fuga * 2); var ch = m.chispa || h * .086, ry = y0 - 8 - h * .02 - ch / 2; [-1.62, -1, 1, 1.62].forEach(function (an) { var r0 = ch * .82, r1 = r0 + ch * .34 * ap; g.beginPath(); g.moveTo(fx + Math.sin(an) * r0, ry - Math.cos(an) * r0); g.lineTo(fx + Math.sin(an) * r1, ry - Math.cos(an) * r1); g.stroke(); }); }
    } else {
      // la luz que sale de adentro y sube hacia la palabra
      if (A > 1 && fuga < .5) {
        var ce = mez(tinte(cs, u), [255, 250, 235], .55), al = ap * (1 - fuga * 2); g.globalCompositeOperation = 'screen'; q = g.createRadialGradient(fx, fy, 0, fx, fy, h * .5); q.addColorStop(0, css(ce, .62 * al)); q.addColorStop(.35, css(ce, .22 * al)); q.addColorStop(1, css(ce, 0)); g.fillStyle = q; g.fillRect(p0, y0, pw, h);
        if (m.chispa !== 0) { q = g.createLinearGradient(0, y0, 0, y0 - h * .3); q.addColorStop(0, css(ce, .5 * al)); q.addColorStop(1, css(ce, 0)); g.fillStyle = q; var Ai = A * holgura(fx - p0), Ad = A * holgura(p0 + pw - fx);
        g.beginPath(); g.moveTo(fx - Ai * kt * 1.02, y0); g.lineTo(fx - Ai * kt * 1.02 - A * 1.2, y0 - h * .3); g.lineTo(fx + Ad * kt * 1.02 + A * 1.2, y0 - h * .3); g.lineTo(fx + Ad * kt * 1.02, y0); g.closePath(); g.fill(); } g.globalCompositeOperation = 'source-over';
      }
      // la luz de los bloques de la app, de arriba a la izquierda
      s = g.createRadialGradient(p0 + pw * .25, y0 + h * .08, 0, p0 + pw * .25, y0 + h * .08, h * .62); s.addColorStop(0, 'rgba(255,255,255,' + .26 * (1 - fuga) + ')'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(p0, y0, pw, h);
    }
    g.restore(); return { fx: fx, fy: fy, p0: p0, pw: pw };
  }
  /** Un color que se lee sobre negro. */
  function claro(h) { var c = rgb(h); for (var i = 0; i < 24 && luz(c) < .38; i++) c = mez(c, BLANCO, .1); return css(c); }
  /** Las palabras chicas se quedan con la que sigue: un renglón nunca acaba en «de» ni en «the». */
  var LIGERA = /^(a|al|con|de|del|e|el|en|la|las|le|les|lo|los|más|me|mi|mis|ni|no|nos|o|para|por|que|se|sí|si|sin|su|sus|te|tu|tus|u|un|una|unas|unos|y|ya|an|and|as|at|but|by|for|from|he|her|his|i|if|in|is|it|its|my|not|of|on|or|our|she|so|that|the|their|they|to|up|was|we|with|you|your)$/i;
  /** Otras que piden la que sigue («cada noche», «muy bien», «como de niño», «dos patos»), las que juntan («es el mapa») y cómo acaba un verbo: ahí sí se puede cortar antes. */
  var PIDE = /^(cada|muy|tan|mucho|mucha|muchos|muchas|poco|poca|pocos|pocas|casi|solo|otro|otra|otros|otras|mismo|misma|gran|buen|primer|este|esta|estos|estas|ese|esa|esos|esas|nuestro|nuestra|cuántos|cuántas|cuánto|cuánta|qué|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cien|mil|como|cómo|cuando|donde|dónde|mientras|porque|quien|aunque|hasta|desde|entre|sobre|hacia|durante|contra|each|every|all|very|too|this|these|those|no|other|same|two|three|four|five|six|seven|eight|nine|ten|twenty|hundred|thousand|how|what|when|where|while|who|which|because|until|into|about|over|under|after|before|during|between|through|across|than|like|only|just|can|could|would|should|did|does|had|has|have|been|never|always|still)$/i;
  var TODO = /^(todo (el|lo|un|este|ese|mi|tu|su)|toda (la|una|esta|esa|mi|tu|su)|todos (los|sus|mis|tus|estos|esos)|todas (las|sus|mis|tus|estas|esas)|uno que|nada más|más (de|que|bien)|(mejor|peor) que|igual de)$/i;
  var SUELTA = /^(ti|mí|él|ella|ellos|eso|esto|ahí|aquí|ayer|hoy|siempre|nunca|también|tampoco|después|entonces|it|him|them|then|now|today|again)$/i, CUELGA = /^(up|down|off|out|away|back|it|him|them|us)$/i, TRAS = /^(poco|poca|pocos|pocas|mucho|mucha|muchos|muchas|mismo|misma|casi|solo|only|just|still|always|never)$/i;
  var JUNTA = /^(es|era|eran|fue|son|soy|estoy|está|están|estaba|estaban|ser|hay|is|was|were|are|be|he's|she's|it's|they're|that's|there's|there|i'm|you're|we're|who's)$/i, VERBO = /.{2}(ó|é|aba|aban|ían?|aron|ieron|ando|iendo|[aei]r|arse|erse|irse|ed|ing)$/i, FIN = /[.;:?!…]["»”)]*$/;
  /** Los que van pegados a la de antes («un pez negro», «palomitas chicas»), y en inglés, «up» e «it» cuando cierran el verbo («woke up», «wrote it»): ahí se corta después, no antes. Igual «que sí» y «que no», cuando cierran la idea. */
  var VAPEGADO = /^((negr|blanc|roj|amarill|viej|viejit|nuev|pequeñ|chic|chiquit|famos|bonit|hermos|larg|flac|dorad|sencill|cansad|callad|tranquil|gastad|despostillad)[oa]s?|grandes?|enormes?|gris(es)?|azul(es)?|verdes?|elegantes?|feliz|felices|tristes?|mism[oa]s?)[.,:;]?$/i, EMPIEZA = /^(and|but|when|that|if|as|so|because|how|what|where|while|then|or|before|after|until|like|once)$/i;
  /** Un número va con lo que cuenta («ochenta años», «five minutes») y no se parte («cuarenta y cuatro», «a hundred and fifty»), y en inglés, «some grapes», «his own company», «the smallest one» (30 de diciembre de 2026). */
  function solo(p) { return String(p || '').replace(/[*.,:;!…]+/g, ''); }
  var NUMERO = /^(\d+|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci[a-zé]+|veint[a-zéóú]+|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|[a-z]+cientos|mil|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[a-z]+teen|(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(-[a-z]+)?|hundred|thousand)$/i, ALGO = /^(some|any|many|most|more|few|another|both|own)$/i, UNO = /^ones?[.,:;]?$/i;
  function cierra(a, b, antes) {
    if (/^(sí|no)$/i.test(a)) return /^que$/i.test(antes || '') && /^(a|con|de|en|para|por|sin|y)$/i.test(b);
    if (/^her$/i.test(a)) return LIGERA.test(b) || JUNTA.test(b) || EMPIEZA.test(b);
    return !!antes && !/[.,;:]$/.test(antes) && !EMPIEZA.test(antes) && (/^up$/i.test(a) || (/^it$/i.test(a) && ((LIGERA.test(b) && !JUNTA.test(b)) || /^(very|all|back|away|down|out|off)$/i.test(b))));
  }
  /** Los renglones de una página, para que se lea de corrido (29 de diciembre de 2026): se corta en la coma antes que a media idea, sin separar dos palabras que van juntas y sin dejar una sola en medio.
      w, las palabras; mide(texto), lo que ocupa con la letra a su tamaño; ancho, el de la caja; marca, [primera, última] palabra subrayada. Se prueban todos los cortes que caben, y la letra puede bajar
      hasta una séptima parte si con eso se lee mejor (y un poco más, si de otro modo quedaría mal). Contesta {t: el tamaño, de .7 a 1; r: [[desde, hasta], …]}, o null si no hay manera: una palabra no cabe. */
  function renglones(w, mide, ancho, marca) {
    var n = w.length, esp = mide(' '), m = w.map(mide), mejor = null, r = [], an = [], t, corte = w.map(function (a, j) {
      if (j === n - 1) return 0; var b = w[j + 1], c = FIN.test(a) ? -.35 : /,$/.test(a) ? -.22 : /^más$/i.test(a) && /^nada$/i.test(w[j - 1]) ? .05 : cierra(a, b, w[j - 1]) ? .1 : LIGERA.test(a) ? 2 : NUMERO.test(a) ? (LIGERA.test(b) && !(/^(y|and)$/i.test(b) && NUMERO.test(solo(w[j + 2]))) ? 0 : 1.1) : /^there$/i.test(a) && JUNTA.test(b) ? .7 : TODO.test(a + ' ' + b) ? .9 : PIDE.test(a) || (ALGO.test(a) && !LIGERA.test(b)) ? .55 : UNO.test(b) && !VERBO.test(a) ? .62 : JUNTA.test(a) ? .34 : CUELGA.test(b) ? .45 : VAPEGADO.test(b) ? .62 : /^her$/i.test(b) ? .18 : SUELTA.test(a) ? .08 : TRAS.test(b) ? .22 : /^(de|del|of)$/i.test(b) ? .14 : LIGERA.test(b) || PIDE.test(b) || TODO.test(b + ' ' + (w[j + 2] || '')) ? 0 : JUNTA.test(b) ? .06 : VERBO.test(b) ? .16 : .38;
      return c + (marca && j >= marca[0] && j < marca[1] ? .12 : 0);
    }), dentro = w.map(function (a, j) { return FIN.test(a) ? .75 : /,$/.test(a) ? .2 : /^(pero|cuando|porque|but|when|because)$/i.test(w[j + 1] || '') ? .12 : 0; });
    function califica() {
      var k = r.length, M = Math.max.apply(0, an), c = k * .06 + Math.max(0, k - 4) * .05 + (1 - t) * 2.5, i, j, x, solo;
      for (i = 0; i < k; i++) {
        x = 1 - an[i] / M; solo = r[i][1] - r[i][0] === 1; for (j = r[i][0]; j < r[i][1] - 1; j++) c += dentro[j];
        if (i === k - 1) { c += k > 1 ? x * x * .15 + (x > .65 ? .3 : 0) + (solo ? (x > .58 ? .25 : .08) : 0) : 0; continue; }
        j = r[i][1] - 1; c += corte[j] + x * x * (i ? .5 : .28) + (!i ? (solo && x > .6 ? .12 : 0) : solo ? (corte[j] < 0 ? .16 : x > .38 ? .8 : .08) : x > .5 ? .1 : 0);
      }
      if (!mejor || c < mejor.c - 1e-9) mejor = { c: c, t: t, r: r.map(function (q) { return q.slice(); }) };
    }
    function sigue(de, W) { for (var j = de, s = -esp; j < n; j++) { s += m[j] + esp; if (s > W || r.length > 6) return; r.push([de, j + 1]); an.push(s); if (j === n - 1) califica(); else sigue(j + 1, W); r.pop(); an.pop(); } }
    for (t = 1; t > .855 || (t > .7 && (!mejor || mejor.c > 1.8)); t -= .028) sigue(0, ancho / t);
    return mejor && { t: Math.round(mejor.t * 1000) / 1000, r: mejor.r };
  }
  /** Una línea con lo *subrayado* entre asteriscos. t: sin ellos; w: sus palabras; de: en qué letra empieza cada una; a y b: dónde va lo subrayado; marca: en qué palabras cae. */
  function linea(s) { var x = s.split('*'), t = x.join(''), a = x[0].length, b = a + (x[1] || '').length, w = t.split(' '), de = [], c = 0, marca = null; w.forEach(function (q, i) { de.push(c); if (b > a && c < b && c + q.length > a) marca = [marca ? marca[0] : i, i]; c += q.length + 1; }); return { t: t, w: w, de: de, a: a, b: b, marca: marca }; }
  return { F: F, LIGERA: LIGERA, renglones: renglones, linea: linea, HOJAS: HOJAS, azar: azar, rgb: rgb, mez: mez, css: css, luz: luz, suave: suave, tope: tope, parte: parte, tinte: tinte, claro: claro, pinta: pinta };
})();

/* 📖 TE ABRÍ UN LIBRO (C1090, go de Badir del 28 de diciembre de 2026, 23:08; antes, «Abre tu libro», C1059). La app solo le avisa: abre() cuando ya hay libro.
   · Son cuatro cosas, en este orden: el libro cerrado, que se abre donde quieras; sus páginas, que se pasan con el scroll, cada una con uno de sus colores; la página de papel, donde por fin sale la
     portada; y tu librero. Después de la portada, el scroll abre otro libro, hasta tres; luego, el librero.
   · Las páginas de cada libro viven en public/paginas.json y paginas-kids.json (scripts/hojas/arma.mjs). Un libro que no esté ahí se cuenta con sus propias frases.
   · Los cuatro bloques se siguen pintando debajo, con su portada, su música y su tarjeta: esta capa los tapa. Si algo de aquí falla, se quita sola y se ven ellos, como siempre.
   · ?libro=no enseña la app sin esta capa (la usan las pruebas de lo demás). ?libro=<libro> abre ya con ese libro cerrado. Con &de= (amigo, whatsapp, correo, sitio, redes) o &hoja=1 a 4, cae
     directo en su primera página, con el color de esa parte, sin esperar al catálogo. `de` dice de dónde viene.
   · Un libro se apunta y se cuenta cuando sale su portada, nunca antes. El librero y los guardados (😍) viven en el aparato de cada quien. Se mide que alguien abrió, llegó a la portada, siguió, mandó y
     cerró, y con cuál libro; nunca con cuál ánimo.
   · La puntita doblada, arriba a la derecha, quiere decir una sola cosa: hay otra página (C1094, idea de Badir del 29 de diciembre de 2026). El 📖 de la portada, que se toca y se lee su tarjeta.
   · Cada semana trae una sorpresa, la misma en todos lados (pieza, abajo): la historia, el video, la melodía y tu Espiral. Todo lo demás sigue a la mano: al tocar la portada están la tarjeta, la melodía y
     el video de ese libro. ?semana=video enseña desde hoy cómo se verá la del video.
   · Es el mismo en la página de cada libro (/t/<libro>/): lo que ahí es distinto lo dice EN, de scripts/libro/edicion.js. En la app, EN está vacío. */
window.TrigguiLibro = (function () {
  'use strict';
  var L = LibroDibujo, F = L.F, MARCA = '§libro:', CUANTOS = 3, QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var EN = window.TrigguiLibroEn || {}, ir = new URLSearchParams('busca' in EN ? EN.busca : location.search), pide = ir.get('libro') || '', pideHoja = Math.max(0, Math.min(4, Number(ir.get('hoja')) || 0)), viene = /^(amigo|whatsapp|correo|sitio|redes|aviso|atajo)$/.test(ir.get('de')) ? ir.get('de') : '';
  try { if (!pide) pide = sessionStorage.getItem('libro_ver') === 'no' ? 'no' : ''; else if (pide === 'no') sessionStorage.setItem('libro_ver', 'no'); } catch (e) {}
  /* Regresó de la página de pago (C1164). La cabecera de la página ya guardó su sesión y la quitó de la dirección. Pagó: el libro que esperaba se abre solo. Se arrepintió: el mismo libro, en su puerta. */
  var vuelve = ''; if (!('busca' in EN) && !pide) try { vuelve = guardado('triggui_pase').nuevo ? 'pago' : sessionStorage.getItem('triggui_vuelve') || ''; sessionStorage.removeItem('triggui_vuelve'); if (vuelve) pide = apunte('triggui_quiere' + suCasa()); if (!pide) vuelve = ''; else if (vuelve === 'pago') viene = 'pago'; } catch (e) {}
  var vivo = pide !== 'no'; if (!vivo) pide = ''; var alAzar = vivo && !pide && !('busca' in EN) && ir.get('abre') === 'uno', directo = alAzar || (!!pide && !!(viene || pideHoja));
  var HOJA = 'https://script.google.com/macros/s/AKfycby6OJhLRDItCPo6SonyFeX48mA4OqPEd84evMj_ektG7RT67VOL3CmYpr2QrfcKAKFN0w/exec';   // el Apps Script de los correos y el WhatsApp (el CARTERO de la Espiral), no el que cuida las claves
  var html = document.documentElement, raiz = null, $ = {}, E = { libro: null, abiertas: [], k: 0, vista: '', de: viene || 'app', nuevos: [], otra: false, reabre: '' };
  var M = { o: 0, meta: 0, u: .5, v: .5, uu: .5, vv: .5, ab: 0, abre: 0, tinta: 1, pinta: 0, k: -1, hoja: 0, antes: 0, corre: false, tocado: false, puesta: false, guia: 0, dedo: null, cuadros: 0, m: null };
  /* R, el rollo de páginas: P, las hojas en orden; L, los libros que trae; alto, lo que mide una pantalla; antes, la última a la que se llegó; movio, si ya la pasó la persona; espera, si todavía no llega el catálogo. */
  var nace = false;   // la primera vez (bienvenida, más abajo)
  var R = { P: [], L: [], alto: 1, antes: -1, movio: false, espera: false, cuarto: false, asoma: 0 };

  /* ---------- lo que dice ---------- */
  var T = {
    es: { primera: 'Treinta segundos.|Un libro.|Ábrelo donde quieras.', abre: 'Ábrelo donde quieras', mandar: 'Mándaselo a alguien', quiero: 'Lo quiero', abriendo: 'Abriendo…', cerrar: 'Cerrar el libro', nota: 'Lo cuenta Triggui, con sus palabras.', rotulo: '{t}, de {a}', encanto: 'Me encantó', guardado: 'Guardado en tu librero.', yaNo: 'Ya no está guardado.', noSale: 'Ese libro no abrió. Inténtalo en un momento.',
      librero: 'Tu librero', uno: 'Aquí se quedan los que abras.', pasaHoja: 'Pasa la página', dichoMe: 'Me encantó', dichoLee: 'Su tarjeta', varios: 'Ya tienes {n}.', manana: 'Mañana te toca otro.', lunes: 'Hasta el lunes.', papel: 'Ahora hazlo con uno de papel: el que tengas más cerca, ábrelo donde caiga y lee una línea.|¿Hace cuánto no hueles uno de papel? Toma el que tengas más cerca y ábrelo donde caiga.|Los de papel, además, huelen rico. Toma el que tengas más cerca y lee una línea.|Ahora uno de papel: pásale el pulgar de principio a fin y lee donde se detenga.', otro: 'Otro libro', espiral: 'Mi Espiral', juntos: 'Entre todos ya van {n} libros abiertos.',
      volver: 'Volver a la pregunta', mensaje: 'Te abrí un libro.', asi: 'Así le llega', alTocar: 'No le dice qué libro es: lo descubre al final.', whatsapp: 'Mandar por WhatsApp', copiar: 'Copiar la liga', copiado: 'Liga copiada. Pégala donde quieras.', noCopio: 'Mantén el dedo sobre la liga para copiarla.', luego: 'Ahora no',
      lienzo: 'El canto de un libro cerrado. Con las flechas pasas las hojas y con Entrar se abre ahí.', rollo: 'Las páginas del libro. Con las flechas las pasas.', puerta: 'Tu librero, {n}', libro1: '1 libro', libros: '{n} libros', abrirlo: 'Volver a abrir «{t}»', suyo: 'Guardado', portada: 'Portada de «{t}», de {a}. Abre su tarjeta',
      punta: 'Hay otro libro. Pasa la página', ninguno: 'Aquí se quedan los libros que abras.', suMelodia: 'Su melodía', suVideo: 'Su video', oye: 'Escuchar', calla: 'Pausa', mira: 'Ver', alLibro: 'Volver al libro', minutos: '{n} min', lunesOtro: 'El lunes te abro otro.', juevesOtro: 'El jueves te abro otro.', llegue: 'Que me llegue', firma: 'Ponlo en tu firma de correo', dias: 'lunes|jueves', avisoListo: 'Listo. El {d}, temprano.', avisoHora: 'Listo. El {d}, a esta hora.', formas: 'Te abrí un libro.|Página uno.|Así empieza este.', nuevo: 'Acaba de llegar.', regreso: 'Este te encantó 😍', yaNoAvises: 'Ya no me avises', avisaOtra: 'Avísame otra vez', sinAvisos: 'Listo, sin avisos.',
      pase: 'Tu siguiente libro ya está aquí.', paseDice: 'Ábrelo hoy, y los otros {n} cuando se te antojen. Lo dejas cuando quieras.', paga: 'Abrir todos por {p} al mes', paseTienda: 'Ábrelo hoy, y los otros {n} cuando se te antojen. Se renueva cada mes, y lo dejas cuando quieras en {t}.', restaura: 'Restaurar compra', terminos: 'Términos', privacidad: 'Privacidad', pendiente: 'Falta que la aprueben. En cuanto pase, se abren todos.', noSePudo: 'No se pudo completar. Inténtalo otra vez en un momento.', sinCompra: 'En esta cuenta no hay un plan de Triggui.', espera: 'Esperar al lunes, gratis', soy: 'Ya soy miembro', quedaUno: 'Esta semana te toca otro, gratis.', yaEres: 'Listo. Todos los libros son tuyos.' },
    en: { primera: 'Thirty seconds.|One book.|Open it anywhere.', abre: 'Open it anywhere', mandar: 'Send it to someone', quiero: 'I want it', abriendo: 'Opening…', cerrar: 'Close the book', nota: 'Triggui tells it in its own words.', rotulo: '{t}, by {a}', encanto: 'Loved it', guardado: 'Saved on your bookshelf.', yaNo: 'No longer saved.', noSale: 'That book did not open. Try again in a moment.',
      librero: 'Your bookshelf', uno: 'The ones you open stay here.', pasaHoja: 'Turn the page', dichoMe: 'I loved it', dichoLee: 'Its card', varios: 'You have {n}.', manana: 'Another one is waiting tomorrow.', lunes: 'See you Monday.', papel: 'Now do it with a paper one: grab the closest book, open it anywhere and read one line.|When did you last smell a paper one? Grab the closest book and open it anywhere.|Paper ones even smell good. Grab the closest one and read one line.|Now a paper one: run your thumb from first page to last and read where it stops.', otro: 'Another book', espiral: 'My Spiral', juntos: '{n} books opened by all of us so far.',
      volver: 'Back to the question', mensaje: 'I opened a book for you.', asi: 'This is what they get', alTocar: 'It doesn\'t say which book it is. They find out at the end.', whatsapp: 'Send on WhatsApp', copiar: 'Copy the link', copiado: 'Link copied. Paste it anywhere.', noCopio: 'Press and hold the link to copy it.', luego: 'Not now',
      lienzo: 'The edge of a closed book. Use the arrow keys to move through the pages and Enter to open it there.', rollo: 'The pages of the book. Use the arrow keys to turn them.', puerta: 'Your bookshelf, {n}', libro1: '1 book', libros: '{n} books', abrirlo: 'Open «{t}» again', suyo: 'Saved', portada: 'Cover of «{t}», by {a}. Opens its card',
      punta: 'There is another book. Turn the page', ninguno: 'The books you open stay here.', suMelodia: 'Its melody', suVideo: 'Its video', oye: 'Listen', calla: 'Pause', mira: 'Watch', alLibro: 'Back to the book', minutos: '{n} min', lunesOtro: 'Another one opens on Monday.', juevesOtro: 'Another one opens on Thursday.', llegue: 'Send it to me', firma: 'Put it in your email signature', dias: 'Monday|Thursday', avisoListo: 'Done. {d} morning.', avisoHora: 'Done. {d}, around this time.', formas: 'I opened a book for you.|Page one.|Here’s how this one starts.', nuevo: 'This one just arrived.', regreso: 'You loved this one 😍', yaNoAvises: 'No more notices', avisaOtra: 'Notify me again', sinAvisos: 'Done. No more notices.',
      pase: 'Your next book is here.', paseDice: 'Open it today, and the other {n} whenever you feel like it. Stop whenever you like.', paga: 'Open them all, {p} a month', paseTienda: 'Open it today, and the other {n} whenever you feel like it. It renews every month, and you can stop anytime in {t}.', restaura: 'Restore purchase', terminos: 'Terms', privacidad: 'Privacy', pendiente: 'It still needs approval. As soon as it goes through, they all open.', noSePudo: 'It did not go through. Try again in a moment.', sinCompra: 'There is no Triggui plan on this account.', espera: 'Wait for Monday, free', soy: 'I’m a member', quedaUno: 'You have another one this week, free.', yaEres: 'Done. Every book is yours.' }
  };
  var KIDS = {
    es: { primera: 'Treinta segundos.|Un cuento.|Ábrelo donde quieras.', cerrar: 'Cerrar el cuento', uno: 'Aquí se quedan los que abran.', varios: 'Ya tienen {n}.', encanto: 'Nos encantó', manana: 'Mañana les toca otro.', ninguno: 'Aquí se quedan los cuentos que abran.', dichoMe: 'Nos encantó', papel: 'Ahora háganlo con uno de papel: el que tengan más cerca, ábranlo donde caiga y lean una línea en voz alta.|¿Hace cuánto no huelen uno de papel? Tomen el que tengan más cerca y ábranlo donde caiga.|Los de papel, además, huelen rico. Tomen el que tengan más cerca y lean una línea en voz alta.|Ahora uno de papel: que el más chico le pase el pulgar, y lean donde se detenga.', otro: 'Otro cuento', mensaje: 'Te abrí un cuento.', avisoListo: 'Listo. El {d}, antes de dormir.', formas: 'Te abrí un cuento.|Página uno.|Así empieza este cuento.', nuevo: 'Llegó un cuento nuevo.', regreso: 'Este les encantó 😍', yaNoAvises: 'Ya no nos avises', avisaOtra: 'Avísanos otra vez', alTocar: 'No le dice cuál es: lo descubre al final.', rollo: 'Las páginas del cuento. Con las flechas las pasas.', punta: 'Hay otro cuento. Pasa la página', lunesOtro: 'El lunes les abro otro.', juevesOtro: 'El jueves les abro otro.', llegue: 'Que nos llegue',
      pase: 'Su siguiente cuento ya está aquí.', paseDice: 'Ábranlo hoy, y los otros {n} cuando se les antojen. Lo dejan cuando quieran.', paseTienda: 'Ábranlo hoy, y los otros {n} cuando se les antojen. Se renueva cada mes, y lo dejan cuando quieran en {t}.', soy: 'Somos miembros', quedaUno: 'Esta semana les toca otro, gratis.', yaEres: 'Listo. Todos los cuentos son suyos.' },
    en: { primera: 'Thirty seconds.|One story.|Open it anywhere.', cerrar: 'Close the story', ninguno: 'The stories you open stay here.', papel: 'Now do it with a paper one: grab the closest book, open it anywhere and read one line out loud.|When did you last smell a paper one? Grab the closest book and open it anywhere.|Paper ones even smell good. Grab the closest one and read one line out loud.|Now a paper one: let the littlest one run a thumb through it, and read where it stops.', otro: 'Another story', mensaje: 'I opened a story for you.', avisoListo: 'Done. {d}, before bed.', formas: 'I opened a story for you.|Page one.|Here’s how this story starts.', nuevo: 'A new story just arrived.', avisaOtra: 'Notify us again', alTocar: 'It doesn\'t say which one it is. They find out at the end.', rollo: 'The pages of the story. Use the arrow keys to turn them.', punta: 'There is another story. Turn the page', llegue: 'Send it to us',
      pase: 'Your next story is here.', soy: 'We’re members', yaEres: 'Done. Every story is yours.' }
  };
  function ingles() { return TriggguiI18n.lang === 'en'; }
  function kids() { return window.TRIGGUI_MODE === 'kids'; }
  function di(k, x) { var i = ingles() ? 'en' : 'es', s = (EN.dice && EN.dice[i][k]) || (kids() && KIDS[i][k]) || T[i][k]; return x ? s.replace(/\{(\w)\}/g, function (t, y) { return x[y]; }) : s; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function mide(que, x) { try { track(que, Object.assign({ book: E.libro ? E.libro.titulo : '', de: E.de }, x || {})); } catch (e) {} }

  /* ---------- lo que trae cada libro ---------- */
  /** Con qué nombre se guarda y se manda un libro: el de su página o, si no tiene, su título. */
  function clave(b) { return (b && b._slug) || String((b && b.titulo) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function titulo(b) { return (ingles() && b.titulo_en) || b.titulo; }
  function cuatro(b, k) { var en = ingles() && Array.isArray(b[k + '_en']) && b[k + '_en'].length === 4; return (en ? b[k + '_en'] : b[k]) || []; }
  /** Un dibujito va impreso con la tinta de su página (la letra «Tinta», scripts/casa/tinta.py): se le quita la marca que le pide al teléfono pintarlo a color. */
  function sinColor(e) { return String(e || '').replace(/\uFE0F/g, ''); }
  /** La página k: su palabra, su dibujito, su línea y lo que va marcado. */
  function pagina(b, k) {
    var t = String(cuatro(b, 'frases')[k] || '').trim(), m = /^(\S+)\s+([\s\S]+)$/.exec(t), d = !!m && !/[\p{L}\p{N}]/u.test(m[1]) && /[^\x00-\xFF\u2010-\u2026]/.test(m[1]), n = ((b._nucleus || {})[ingles() ? 'edition_blocks_en' : 'edition_blocks_es'] || [])[k];
    return { palabra: String(cuatro(b, 'palabras')[k] || ''), emoji: d ? sinColor(m[1]) : '', linea: d ? m[2] : t, marca: n && n.phrase === cuatro(b, 'frases')[k] ? n.marca : '' };
  }
  function sirve(b) { return !!(b && b.titulo && Array.isArray(b.colores) && b.colores.length === 4 && b.colores.every(function (c) { return /^#[0-9a-f]{6}$/i.test(c); }) && [0, 1, 2, 3].every(function (k) { var p = pagina(b, k); return p.palabra && p.linea; })); }
  /** De nueve de la noche a seis de la mañana los colores bajan, como con la luz del buró: menos brillo y más cálidos. No se anuncia. */
  var NOCHE = typeof window.__trigguiNoche === 'boolean' ? window.__trigguiNoche : (function (h) { return h >= 21 || h < 6; })(new Date().getHours()); if (NOCHE) html.classList.add('lt-noche');
  function buro(v, papel) { return NOCHE ? papel ? [v[0] * .92, v[1] * .87, v[2] * .78] : [v[0] * .85, v[1] * .8, v[2] * .74] : v; }
  function hex(c) { return '#' + c.map(function (x) { return ('0' + Math.round(x).toString(16)).slice(-2); }).join(''); }
  function contra(a, b) { a = L.luz(a) + .05; b = L.luz(b) + .05; return Math.max(a, b) / Math.min(a, b); }
  /** Lo oscurece lo justo para que se lea sobre el papel. */
  function seLee(c, papel, min) { for (var i = 0; i < 60 && contra(c, papel) < min; i++) c = L.mez(c, [0, 0, 0], .06); return c; }
  /** Los colores de la página, del libro: el papel, la tinta, lo marcado y los botones. Todo se lee, sea cual sea el libro. */
  function tintes(b, k) {
    var st = (b.tarjeta && b.tarjeta.style) || {}, ok = /^#[0-9a-f]{6}$/i, c = b.colores.map(L.rgb), B = [255, 255, 255], N = [0, 0, 0], papel = L.rgb(ok.test(st.paper) ? st.paper : '#F4EFE4'), tinta = L.rgb(ok.test(st.ink) ? st.ink : '#1A1712'), ac = L.rgb(ok.test(st.accent) ? st.accent : b.colores[1]), marca, lleno, t, r;
    if (L.luz(papel) < L.luz(tinta)) { t = papel; papel = tinta; tinta = t; }   // los que traen papel oscuro: aquí la página siempre es clara
    if (kids()) { papel = buro(B, true); tinta = N; marca = [255, 214, 10]; lleno = marca; }
    else {
      papel = buro(L.mez(papel, [255, 247, 230], .62), true); tinta = seLee(tinta, papel, 8); marca = L.mez(papel, L.mez(ac, B, .35), .5); for (t = 0; t < 40 && contra(tinta, marca) < 5.4; t++) marca = L.mez(marca, papel, .1);
      lleno = [c[2], c[3], c[1], c[0]].filter(function (x) { return L.luz(x) < .2; })[0] || c[3]; lleno = seLee(seLee(lleno, papel, 3.2), B, 4.6);   // el botón, siempre con letra blanca
    }
    r = { papel: hex(papel), tinta: hex(tinta), acento: hex(seLee(ac, papel, 4.7)), marca: hex(marca), lleno: hex(lleno), sobre: kids() ? '#000000' : '#ffffff', suave: hex(seLee(L.mez(papel, tinta, .72), papel, 4.7)), hilo: L.css(tinta, .36), orla: L.css(tinta, .62), velo: L.css(tinta, .08), parte: b.colores[k] };
    r['parte-tinta'] = contra(c[k], B) >= 4.5 ? '#ffffff' : '#000000'; c.forEach(function (x, i) { r['c' + (i + 1)] = b.colores[i]; }); return r;
  }
  function viste() {
    var o = $id('barraMagicaOverlay'), c = E.libro.colores, r = tintes(E.libro, E.k), s = html.style, k;
    for (k in r) s.setProperty('--lt-' + k, r[k]); s.setProperty('--lt-nombre', L.claro(c[0]));
    ['57', '42', '3d'].forEach(function (a, i) { s.setProperty('--lt-' + (i + 1), (o && o.classList.contains('pregunta-viva') && o.style.getPropertyValue('--tp-' + (i + 1))) || c[i] + a); });   // el cuarto es el de la pregunta
  }
  function $id(i) { return document.getElementById(i); }

  /* ---------- tu librero: vive en el aparato y no se pierde ---------- */
  function llave() { return 'triggui_librero' + (kids() ? '_kids' : ''); }
  function mios() { try { var a = JSON.parse(localStorage.getItem(llave()) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && x.c && x.t && Array.isArray(x.k) && x.k.length === 4; }) : []; } catch (e) { return []; } }
  function escribeMios(a) { try { localStorage.setItem(llave(), JSON.stringify(a.slice(-600))); } catch (e) {} }
  function mio(c) { return mios().filter(function (x) { return x.c === c; })[0]; }
  function hoy(q) { var d = q || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  /** Lo apunta cuando sale su portada: cerrar el libro solo lo enseña. h, las partes que ya abrió; g, si le encantó. */
  function apunta(l) {
    var a = mios(), b = l.b, x = a.filter(function (y) { return y.c === l.c; })[0]; if (!x) { x = { c: l.c }; a.push(x); E.nuevos.push(l.c); } x.t = b.titulo; x.e = b.titulo_en || ''; x.k = b.colores.slice(0, 4);
    x.h = (l === R.L[0] ? E.abiertas : [l.k]).concat(E.otra ? [] : x.h || []).filter(function (k, i, t) { return t.indexOf(k) === i; }); if (!x.d) x.d = hoy(); escribeMios(a); puerta(); if (APP && APP.raya) dile({ t: 'colores', c: x.k });   // la próxima vez, el subrayado con que abre la app trae los colores de este libro
  }
  /** 😍 Se queda guardado en tu librero, sin clave. Si además tiene clave de miembro, la app lo manda a su Espiral. Otro toque, y ya no. */
  function encanta(l, q) {
    if (!mio(l.c)) apunta(l); var a = mios(), x = a.filter(function (y) { return y.c === l.c; })[0]; if (!x) return; if (x.g) delete x.g; else x.g = 1; escribeMios(a); q._me.setAttribute('aria-pressed', String(!!x.g)); vibra(12, x.g ? 'guarda' : 'quita'); avisa(di(x.g ? 'guardado' : 'yaNo')); if (!x.g) return;
    var r = q._me.getBoundingClientRect(), n = document.querySelectorAll('.floating-heart').length, i; for (i = 0; i < 8; i++) createFloatingHeart(r.left + r.width / 2, r.top); [].slice.call(document.querySelectorAll('.floating-heart'), n).forEach(function (e) { e.style.zIndex = 700; }); if (!R.espera) btnLike.onclick();
  }
  /** La puerta del librero en la primera pantalla: tus últimos cinco lomos. */
  function puerta() {
    var b = $id('barraLibrero'), a = mios(); if (!b) return; b.classList.toggle('visible', vivo && a.length > 0); if (!a.length) return;
    b.innerHTML = '<span>' + a.slice(-4).map(function (x) { return '<i style="height:' + (12 + alto(x.c) * 4).toFixed(1) + 'px;--c:' + x.k[2] + ';--u:' + x.k[0] + '"></i>'; }).join('') + '</span><em>' + di('librero') + '</em><b>' + a.length + '</b>'; b.setAttribute('aria-label', di('puerta', { n: a.length === 1 ? di('libro1') : di('libros', { n: a.length }) }));
  }
  /** Cada libro tiene su estatura, siempre la misma: de 0 a 1. */
  function alto(c) { for (var h = 7, i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) % 9973; return (h % 101) / 100; }

  /* ---------- lo que se ve ---------- */
  function crea() {
    if (raiz) return; raiz = document.createElement('section'); raiz.id = 'libroT'; raiz.hidden = true; raiz.setAttribute('aria-label', 'Triggui');
    raiz.innerHTML = '<button type="button" class="lt-atras" data-q="atras"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>'
      + (EN.idioma === false ? '' : '<button type="button" class="lt-idioma" data-q="idioma" aria-label="Español, English"><span lang="es">Español</span><span lang="en">English</span></button>')
      + '<div class="lt-capa lt-fuera lt-mesa" data-q="mesa"><i class="lt-logo" aria-hidden="true"></i><canvas class="lt-hojas" data-q="hojas" tabindex="0" role="slider" aria-valuemin="1" aria-valuemax="4" aria-valuenow="2"></canvas><div class="lt-cabeza" data-q="cabeza"><p class="lt-nombre" data-q="nombre"></p><h2 data-q="tit" aria-live="polite"></h2><div class="lt-renglon" data-q="renglon1"></div></div><span class="lt-palabra" data-q="palabra" aria-hidden="true"></span><span class="lt-dibujito" data-q="dibujito" aria-hidden="true"></span><span class="lt-dedo" data-q="dedo"></span><i class="lt-pie" data-q="pie"></i><div class="lt-pase" data-q="pase"><p data-q="paseDice"></p><button type="button" class="lt-si" data-q="paga"></button><button type="button" data-q="espera"></button><button type="button" class="lt-ya-no" data-q="soy"></button><p class="lt-legal" data-q="legal" hidden><button type="button" data-q="restaura"></button><a data-q="terminos" target="_blank" rel="noopener"></a><a data-q="privacidad" href="https://triggui.com/privacy" target="_blank" rel="noopener"></a></p></div></div>'
      + '<div class="lt-capa lt-fuera lt-rollo" data-q="rollo" tabindex="-1" role="region"><div class="lt-escena"><div class="lt-tomo" data-q="tomo"></div></div></div>'
      + '<div class="lt-capa lt-fuera lt-librero" data-q="librero"><h2 data-q="titLibrero" tabindex="-1"></h2><p class="lt-cuantos" data-q="cuantos"></p><div class="lt-repisas" data-q="repisas"></div><p class="lt-papel" data-q="papel"></p><div class="lt-chips"><button type="button" class="lt-si" data-q="otro"></button><button type="button" data-q="espiral"></button></div><p class="lt-juntos" data-q="juntos"></p><a class="lt-firma" data-q="firma" href="https://triggui.com/firma/" hidden></a></div>'
      + '<div class="lt-capa lt-fuera lt-sobre" data-q="sobre" role="dialog" aria-modal="true" hidden><div><h3 data-q="asi"></h3><div class="lt-globo"><div class="lt-estampa" data-q="estampa"></div><p><b data-q="mensaje"></b><small data-q="alTocar"></small></p></div><div class="lt-vias"><a class="lt-si" data-q="whatsapp" href="https://wa.me/" target="_blank" rel="noopener noreferrer"></a><button type="button" data-q="copiar"></button><button type="button" class="lt-ya-no" data-q="luego"></button></div></div></div>'
      + '<p class="lt-aviso lt-fuera" data-q="aviso" role="status"></p><p class="lt-oculto" data-q="dicho" aria-live="polite"></p>';
    [].forEach.call(raiz.querySelectorAll('[data-q]'), function (e) { $[e.getAttribute('data-q')] = e; }); document.body.appendChild(raiz);
    var o = $id('barraMagicaOverlay'), b = document.createElement('button'); b.type = 'button'; b.id = 'barraLibrero'; if (o) o.appendChild(b); b.addEventListener('click', function () { verLibrero(true); }); $.barra = b;
    amarra();
  }
  /** Cambia de pantalla: la nueva entra y la otra se va. Son cuatro: la mesa (el libro cerrado), las hojas y la página de papel (las dos, en el rollo) y el librero. */
  /** De qué color se ve la orilla de arriba: manda lo que está hasta encima. Con él, el navegador del teléfono pinta su barra, y la app de las tiendas, que va de orilla a orilla, escoge si la hora se lee clara u oscura. */
  function deArriba() {
    var l = $id('preguntaLienzo'), k = kids(), cuarto = k ? '#ffffff' : '#050507', c; if (l && l.classList.contains('va') && !l.classList.contains('fuera')) return l.style.getPropertyValue('--a').trim() || cuarto;
    if (!raiz || raiz.hidden || $id('barraMagicaOverlay') && $id('barraMagicaOverlay').classList.contains('visible') && !raiz.classList.contains('lt-encima')) return conTarjeta() ? '#141413' : EN.busca === undefined ? cuarto : barra.era;
    if (conTarjeta() || html.classList.contains('lt-en-cine')) return '#141413'; c = /^(hojas|pagina)$/.test(E.vista) && !html.classList.contains('lt-ancho') && !(k && $.rollo.offsetTop > 0) ? (R.P[Math.max(0, R.antes)] || {})._color || cuarto : cuarto;   // en una tableta o una computadora, y en Kids de orilla a orilla, arriba de la hoja se ve el cuarto
    return html.classList.contains('lt-sobrepuesto') ? velado(c, k ? .5 : .85) : c;
  }
  /** Un color con un velo negro encima. */
  function velado(c, cuanto) { return '#' + [1, 3, 5].map(function (i) { return ('0' + Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - cuanto)).toString(16)).slice(-2); }).join(''); }
  function barra(tarda) { clearTimeout(barra.t); if (tarda) { barra.t = setTimeout(barra, tarda); return; } var m = barra.m || (barra.m = document.querySelector('meta[name="theme-color"]') || document.head.appendChild(el('meta'))), c; if (barra.era === undefined) barra.era = m.content || '#050507'; c = deArriba(); m.name = 'theme-color'; if (m.content !== c) m.content = c; html.style.setProperty('background-color', c, 'important'); }
  function va(v, foco) {
    var capa = v === 'hojas' || v === 'pagina' ? 'rollo' : v; E.vista = v; html.setAttribute('data-libro', v); if (capa !== 'rollo') barra(); html.classList.toggle('lt-ancho', innerWidth >= 700 && innerHeight >= 560); if (v !== 'pagina') html.classList.remove('lt-con-video', 'lt-hay-mas'); if (v === 'hojas' && $id('vinilo')) $id('vinilo').classList.remove('abierta'); if (capa !== 'rollo') { clearTimeout(R.asoma); html.classList.remove('lt-pasando'); } luz(false);
    ['mesa', 'rollo', 'librero'].forEach(function (c) { $[c].classList.toggle('lt-fuera', c !== capa); }); ponRenglon();
    if (foco) setTimeout(function () { try { if (E.vista === v) foco.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  /** El renglón de quien necesita que lo escuchen (TrigguiAyuda) se ve en la pantalla en la que está; mientras pasan las páginas, espera. */
  function ponRenglon() { var r = $id('renglonTriggui'), d = E.vista === 'pagina' ? (R.P[R.antes] || {})._renglon : E.vista === 'mesa' ? $.renglon1 : null; if (r && d && r.parentNode !== d) d.appendChild(r); }
  function sueltaRenglon() { var r = $id('renglonTriggui'); if (r && raiz && raiz.contains(r)) document.body.appendChild(r); }
  var tAviso = 0, tPase = 0; function avisa(t) { if (enLaPuerta(t)) return; $.aviso.textContent = t; $.aviso.classList.remove('lt-fuera'); html.classList.add('lt-avisando'); if (luz.va) luz(true); clearTimeout(tAviso); tAviso = setTimeout(sinAviso, 3400); }
  function sinAviso() { $.aviso.classList.add('lt-fuera'); html.classList.remove('lt-avisando'); }
  /** Con la puerta en la mesa, lo que se avisa se lee en su renglón, junto al botón que se tocó: arriba taparía el título. */
  function enLaPuerta(t) { if (!cerrado() || E.vista !== 'mesa') return false; var p = $.paseDice; if (luz.va) luz(true); p.style.minHeight = p.offsetHeight + 'px'; p.textContent = $.dicho.textContent = t; p.classList.add('lt-contesta'); clearTimeout(tPase); tPase = setTimeout(function () { if (cerrado()) ponPase(true); }, 5200); return true; }
  /** Si algo falla, esta capa se quita y quedan los cuatro bloques. */
  function falla(e) {
    vivo = false; try { console.error('[Triggui] libro:', e); track('libro_error', { message: String(e && e.message || e).slice(0, 80) }); } catch (x) {}
    try { sueltaRenglon(); cierraCine(); html.classList.remove('con-libro', 'libro-vivo', 'primera', 'lt-avisando', 'lt-ancho', 'lt-sobrepuesto', 'lt-pasando', 'lt-con-video', 'lt-hay-mas', 'lt-sin-luz'); html.removeAttribute('data-libro'); if (raiz) raiz.hidden = true; M.corre = false; puerta(); } catch (x) {}
  }
  function cuida(f) { return function () { if (!vivo) return; try { return f.apply(this, arguments); } catch (e) { falla(e); } }; }

  /* ---------- el sonido del papel: solo cuando tocas ---------- */
  var ac = null, ruido = null, ultimo = 0;
  function despierta() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); for (var d = ruido.getChannelData(0), i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume().catch(function () {}); } catch (e) { ac = null; } }
  function papel(fuerza, dura, de, a) {
    if (!ac || ac.state !== 'running') return;
    try { var t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = ruido; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + dura);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + dura * .18); g.gain.exponentialRampToValueAtTime(.0001, t + dura); n.connect(f); f.connect(g); g.connect(ac.destination); n.start(t, Math.random() * .4, dura + .02); } catch (e) {}
  }
  /** Lo que se siente en la mano. En la app de las tiendas cada cosa tiene su nombre y cada teléfono la dice con lo suyo (mobile/puente.js, rama tiendas-1.1); en un navegador, una vibración cortita, y sin `ms`, nada. */
  function vibra(ms, n) { try { if (n && APP && APP.siente) { dile({ t: 'toque', n: n }); return; } if (ms && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); } catch (e) {} }
  window.__siente = vibra;

  /* ---------- 1 · el libro cerrado ---------- */
  function conMusica(b) { var m = (b || E.libro)._musica; return !!(m && m.candidatos && m.candidatos.length); }
  /** Dónde va el libro: debajo de lo que se lee y arriba del vinilo; lo que sobra se reparte en la sección áurea. */
  function medida() {
    var W = $.mesa.clientWidth, H = $.mesa.clientHeight, cab = $.cabeza, techo = cab.offsetTop + cab.offsetHeight, alto = function (e, d) { return e.offsetHeight || Math.round(parseFloat(getComputedStyle(e).fontSize)) || d; }, dibujito = alto($.dibujito, 34); if (!W || !H) return null;   // sin texto todavía no miden nada: entonces manda su letra
    // acostado, la palabra y su dibujito van a la izquierda, debajo de lo que se lee
    if (H <= 500 && W > H) { var h0 = H - 34 - dibujito - 34, y = 13 + dibujito + 8, an1 = Math.min(W * .618 - 44, h0), cx = W * .691; if (cerrado()) cx = Math.min(W - 16 - an1 / 2, Math.max(cx, $.pase.offsetLeft + $.pase.offsetWidth + 12 + an1 / 2)); return { W: W, H: H, cx: cx, y0: y, h: h0 / 1.05, w0: h0 / F, w1: an1, techo: techo, alto: techo + 34, px: cab.offsetLeft, dibujito: 0, chispa: 0, acostado: true }; }
    var pie = cerrado() ? $.pase.offsetTop - 8 : conMusica() ? $.pie.offsetTop : $.pie.offsetTop + $.pie.offsetHeight, zona = cerrado() ? alto($.palabra, 37) * 1.05 + dibujito + 15 + Math.min(H * .5, 520) * .042 : L.tope(H * .15, dibujito + 58, 150), y0 = techo + zona, h = Math.max(cerrado() ? 90 : 110, Math.min((pie - 8 - y0) / 1.12, H * .5, 520, (W - 44) * F * .8)), sobra = Math.max(0, pie - 8 - y0 - h * 1.1); y0 += sobra * .382;
    return { W: W, H: H, cx: W / 2, y0: y0, h: h, w0: h / F, w1: Math.min(W - 44, h * .98), techo: techo, dibujito: dibujito, alto: techo + (y0 - dibujito - 10 - techo) * .52 };
  }
  function lienzo() {
    var c = $.hojas, W = c.clientWidth, H = c.clientHeight, px = Math.min(2, window.devicePixelRatio || 1); if (!W || !H) return null; var w = Math.round(W * px), h = Math.round(H * px); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    var g = c.getContext('2d'); g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, W, H); return g;
  }
  /** ¿Ya se ve? La pregunta y su color se van encima; hasta que se quitan, el libro espera para pintarse y para enseñar cómo se abre. */
  function descubierto() { if (EN.tapado) return !EN.tapado(); var o = $id('barraMagicaOverlay'), l = $id('preguntaLienzo'); return raiz.classList.contains('lt-encima') || !((o && o.classList.contains('visible')) || (l && l.classList.contains('va') && !l.classList.contains('fuera'))); }
  function anima() { if (!M.corre && vivo && E.vista === 'mesa') { M.corre = true; M.antes = 0; requestAnimationFrame(cuadro); } }
  function cuadro(t) { if (!M.corre || !vivo) { M.corre = false; return; } try { if (dibuja(t)) requestAnimationFrame(cuadro); else M.corre = false; } catch (e) { M.corre = false; falla(e); } }
  /** Un cuadro. Contesta si hace falta otro: con el libro quieto, no se dibuja. */
  function dibuja(t) {
    if (E.vista !== 'mesa' && !M.abre) return false; var g = lienzo(); if (!g) return true; M.cuadros++; var dt = Math.min(.05, (t - (M.antes || t)) / 1000), se = descubierto(); M.antes = t; if (!M.m) M.m = medida(); var m = M.m, b = E.libro; if (dt && M.pinta && !M.pulga) M.parejo = M.parejo ? M.parejo + (dt * 1000 - M.parejo) * .1 : dt * 1000;   // qué tan parejo va este teléfono, en milisegundos por cuadro
    if (M.nace && m) { if (nacer(g, m, b, t)) return true; M.nace = 0; M.pinta = t; M.pintado = true; M.pulgar = M.tocado ? 0 : t + 320; }
    if (se && !M.pinta) { M.pinta = t; if (!M.guia && !M.tocado && !QUIETO && E.abiertas.length === 0) M.pulgar = t + 1080; }
    M.tinta = QUIETO || M.pintado ? 1 : M.pinta ? L.tope((t - M.pinta) / 900, 0, 1) : 0; if (M.tinta === 1) M.pintado = true;
    if (M.pulgar && !M.tocado && t >= M.pulgar) pulgar(t); if (M.guia && !M.tocado) guia(t, m);
    var q = 1 - Math.exp(-dt * 13), r = 1 - Math.exp(-dt * 20); M.o += (M.meta - M.o) * q; M.u += (M.uu - M.u) * r; M.v += (M.vv - M.v) * r; if (QUIETO) { M.o = M.meta; M.u = M.uu; M.v = M.vv; }
    if (M.abre) M.ab = QUIETO ? 1 : L.tope((t - M.abre) / 640, 0, 1);
    var p = L.pinta(g, { c: b.colores, kids: kids() }, m, { o: M.o, u: M.u, v: M.v, ab: M.ab, leidas: E.abiertas, tinta: M.tinta }), k = L.parte(M.u), hoja = Math.floor(M.u * L.HOJAS);
    if (hoja !== M.hoja && M.o > .3 && (M.tocado || (M.pulga && !M.vez)) && t - ultimo > 16) { ultimo = t; papel(.05 + Math.min(.07, Math.abs(hoja - M.hoja) * .006), .045, 1700 + L.azar[Math.abs(hoja) % L.HOJAS] * 2600, 2600 + L.azar[Math.abs(hoja) % L.HOJAS] * 2400); } M.hoja = hoja;
    if (k !== M.k) { M.k = k; ponPalabra(k); if ((M.tocado || (M.pulga && !M.vez)) && M.o > .2) vibra(7, 'roce'); }
    var an = M.ancho / 2 + 18, x = m.acostado ? m.px + M.ancho / 2 : L.tope(p.fx, an, m.W - an), seVa = 1 - L.tope(M.ab / .28, 0, 1), ver = L.suave(L.tope((M.o - .15) / .5, 0, 1)) * seVa, y = m.alto - (1 - ver) * -10;
    $.cabeza.style.opacity = M.ab ? seVa : '';   // al abrirse, el título y la palabra se van antes de que llegue la página: en un iPad y en la computadora se quedaban a medio tapar (2 de enero de 2027)
    $.palabra.style.opacity = ver; $.palabra.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'; $.dibujito.style.opacity = ver; $.dibujito.style.transform = (m.acostado ? 'translate(' + (m.px + M.ancho + 13) + 'px,' + y + 'px) translate(0,-50%)' : 'translate(' + p.fx + 'px,' + (m.y0 - 8 - m.h * .02 + (1 - ver) * 26) + 'px) translate(-50%,-100%)') + ' scale(' + (.5 + ver * .5) + ')';
    if (M.abre && M.ab >= .16 && !M.puesta) { M.puesta = true; abreEn(E.k, p.fx, m.y0 + m.h / 2, m.w1 * .1, m.h * .5); }
    if (M.ab >= 1) return false;
    return !!(M.abre || M.tinta < 1 || !se || ((M.guia || M.pulgar) && !M.tocado) || M.dedo !== null || Math.abs(M.meta - M.o) > .002 || Math.abs(M.uu - M.u) > .0004 || Math.abs(M.vv - M.v) > .002);
  }
  /** La primera vez: una línea de luz con los cuatro colores crece del centro a las orillas, y luego se abre hacia arriba y hacia abajo: ya es el canto de un libro. Contesta si le falta. */
  function nacer(g, m, b, t) {
    if (M.nace === Infinity || performance.now() < (M.calla || 0)) return true; var s = (t - M.nace) / 1000, c = b.colores.map(L.rgb), cy = m.y0 + m.h / 2, a = L.tope((s - .2) / 1, 0, 1), ab = L.tope((s - 1.35) / 1.05, 0, 1); if (ab >= 1) return false; if (a <= 0) return true;
    a = 1 - Math.pow(1 - a, 3); var sube = 1 - Math.pow(1 - ab, 4), w = (m.W * .84 * a) * (1 - sube) + m.w0 * 1.02 * sube, x = m.cx - w / 2, luz = 1 - L.suave(L.tope((ab - .25) / .75, 0, 1)), q, i;
    if (ab > 0) { var h = 3 + (m.h - 3) * sube; g.save(); g.globalAlpha = L.tope(ab * 5, 0, 1); L.pinta(g, { c: b.colores, kids: kids() }, Object.assign({}, m, { y0: cy - h / 2, h: h }), { o: 0, u: .5, v: .5, leidas: [], tinta: 1 }); g.restore(); }
    if (luz > 0) {   // la línea y su resplandor: una luz redonda por cada color, aplastada, para que no tenga orillas
      var cada = w / 4, alto = 46 + sube * m.h * .55; g.save(); if (!kids()) g.globalCompositeOperation = 'screen';
      for (i = 0; i < 4; i++) { var xc = x + cada * (i + .5), r = cada * 1.25, co = L.mez(c[i], [255, 255, 255], .2); g.save(); g.translate(xc, cy); g.scale(1, alto / r); q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, L.css(co, .5 * luz)); q.addColorStop(.4, L.css(co, .16 * luz)); q.addColorStop(1, L.css(co, 0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
      q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, L.css(c[0], 0)); for (i = 0; i < 4; i++) q.addColorStop(.14 + i * .24, L.css(L.mez(c[i], [255, 255, 255], kids() ? 0 : .55), luz)); q.addColorStop(1, L.css(c[3], 0)); g.fillStyle = q; g.fillRect(x, cy - 1.25, w, 2.5); g.restore();
    }
    return true;
  }
  function ponPalabra(k) { var p = pagina(E.libro, k); $.palabra.textContent = p.palabra; $.dibujito.textContent = p.emoji; $.palabra.style.color = kids() ? '#000' : L.claro(E.libro.colores[k]); $.palabra.style.fontSize = ''; M.ancho = $.palabra.offsetWidth; $.hojas.setAttribute('aria-valuenow', k + 1); $.hojas.setAttribute('aria-valuetext', p.palabra);
    // Una palabra larga se hace chica: acostado, cabe con su dibujito antes del libro; parado, de orilla a orilla
    var m = M.m, hay = m ? (m.acostado ? m.cx - m.w1 / 2 - m.px - 23 - $.dibujito.offsetWidth : m.W - 36) : 0; if (hay > 0 && M.ancho > hay) { $.palabra.style.fontSize = Math.floor(parseFloat(getComputedStyle($.palabra).fontSize) * hay / M.ancho) + 'px'; M.ancho = $.palabra.offsetWidth; } }
  /* El pulgar (2 de enero de 2027): cuando alguien toma un libro, le pasa el pulgar por todas las hojas. Al llegar a la mesa, las de este se pasan solas de un jalón: salen sus cuatro palabras, una tras otra, con su ruido y un golpecito por cada
     una, y se cierra. Nadie lo explica: la mano ya sabe qué es. Si nadie lo toca, una vez más de regreso, callado, y descansa. Perfecto o nada: en el teléfono que no va parejo no sale, y queda el dedo de luz de siempre. */
  var PASADAS = [[2, 1], [2.3, -1]], DESPUES = 6200;   // cuánto dura cada una y para dónde va; y cuánto espera para la otra
  function pulgar(t) {
    var va = PASADAS[M.vez]; if (!M.pulga) { if (M.parejo > 22 || document.hidden) { sinPulgar(); sigueElDedo(t); return; } M.pulga = t; M.u = M.uu = va[1] > 0 ? .035 : .965; M.v = M.vv = .6; }
    var s = (t - M.pulga) / 1000, a = L.tope(s / va[0], 0, 1), u = (a < .12 ? a * a / .24 : a > .88 ? .88 - (1 - a) * (1 - a) / .24 : a - .06) / .88;   // parejo, y suave solo en las puntas: a cada palabra le toca lo mismo
    M.uu = .035 + .93 * (va[1] > 0 ? u : 1 - u); M.vv = .6 - .14 * Math.sin(a * Math.PI); M.meta = a < 1 ? .9 : 0; if (s < va[0] + .5) return;
    M.pulga = M.pulgar = 0; M.vez++; if (mios().length <= 2) sigueElDedo(t); else if (PASADAS[M.vez]) M.otra = setTimeout(function () { if (E.vista === 'mesa' && !M.tocado && !M.abre && !document.hidden) { M.pulgar = 1; anima(); } }, DESPUES);
  }
  function sinPulgar() { clearTimeout(M.otra); if (M.pulga && !M.tocado) M.meta = 0; M.pulga = M.pulgar = 0; }
  /** A quien apenas empieza, después del pulgar, el dedo de luz le enseña a abrirlo. */
  function sigueElDedo(t) { if (!cerrado() && !M.tocado) M.guia = t + (mios().length > 2 ? 3200 : 900); }
  /** Nadie ha tocado: un dedo de luz pasa por las hojas y enseña cómo se hace. Tres vueltas, y descansa. */
  function guia(t, m) {
    var s = (t - M.guia) / 1000; if (s < 0) return; var vuelta = s % 6.2, a = L.tope((vuelta - .35) / 3.1, 0, 1), si = vuelta < 3.9; M.uu = .1 + .8 * L.suave(a); M.vv = .56 + Math.sin(a * 5) * .05; M.meta = si ? .92 : 0;
    var op = si ? L.suave(L.tope(vuelta / .35, 0, 1)) * (1 - L.suave(L.tope((vuelta - 3.5) / .4, 0, 1))) : 0; $.dedo.style.opacity = op; $.dedo.style.transform = 'translate(' + (m.cx - m.w1 / 2 + M.u * m.w1) + 'px,' + (m.y0 + M.v * m.h) + 'px) translate(-50%,-50%)';
    if (s > 18.6) { M.guia = 0; M.tocado = false; M.meta = 0; M.uu = .5; M.vv = .5; $.dedo.style.opacity = 0; }
  }
  function sinGuia() { M.guia = 0; sinPulgar(); $.dedo.style.opacity = 0; }
  function ponTitulo() { $.tit.textContent = nace ? '' : di(cerrado() ? 'pase' : 'abre'); if (nace) di('primera').split('|').forEach(function (x, i) { var s = el('span', '', x); s.style.setProperty('--n', i); $.tit.append(s, ' '); }); }
  /** Lo que se lee arriba del libro. Cómo se abre lo enseña el dedo de luz. */
  function letrero() { $.nombre.textContent = EN.nombra ? titulo(E.libro).split(/:\s/)[0] : ''; ponTitulo(); $.hojas.setAttribute('aria-label', di('lienzo')); $.rollo.setAttribute('aria-label', di('rollo')); $.atras.setAttribute('aria-label', di('volver')); M.m = null; M.k = -1; }
  function mesa() { clearTimeout(M.otra); Object.assign(M, { o: 0, meta: 0, u: .5, v: .5, uu: .5, vv: .5, ab: 0, abre: 0, k: -1, antes: 0, tocado: false, puesta: false, soltando: false, guia: 0, pulgar: 0, vez: 0, parejo: 0, dedo: null, pinta: 0, pintado: E.abiertas.length > 0 }); $.cabeza.style.opacity = ''; sinGuia(); ponPase(!puedeOtro(clave(E.libro))); letrero(); va('mesa'); M.m = null; if (cerrado()) mide('puerta_vista', { total: mios().length }); anima(); }
  function donde(e) { var r = $.hojas.getBoundingClientRect(), m = M.m || (M.m = medida()); M.uu = L.tope((e.clientX - r.left - (m.cx - m.w1 / 2)) / m.w1, .012, .988); M.vv = L.tope((e.clientY - r.top - m.y0) / m.h, .08, .92); }
  /** Se soltó: ahí se abre. */
  function suelta() {
    if (M.abre || M.soltando) return; sinGuia(); if (cerrado()) { M.meta = 0; M.tocado = false; M.uu = M.vv = .5; vibra(0, 'tope'); $.paga.classList.remove('lt-mira'); void $.paga.offsetWidth; $.paga.classList.add('lt-mira'); return; }   // cerrado: no se abre, y se ve cuál es la puerta
    M.soltando = true; setTimeout(cuida(function () { if (M.abre || E.vista !== 'mesa') return; E.k = L.parte(M.uu); M.u = M.uu; M.abre = performance.now(); papel(.2, .42, 700, 3200); vibra(16, 'abre'); anima(); }), M.o < .55 ? 190 : 0); }

  /* ---------- 2 · sus páginas: el scroll las pasa ---------- */
  var H = {}, LIGERA = L.LIGERA;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  /** La puntita: lo que se toca se queda quieto; adentro, una pieza se dobla y otra respira. Dos movimientos en la misma pieza, y el teléfono la mueve a mano, cuadro por cuadro. */
  function dobla(e) { e.append(el('i')); return e; }
  function boton(c, q) { var b = el('button', c); b.type = 'button'; b.setAttribute('data-h', q); return b; }
  /** Las páginas de todos los libros: un archivo chico, aparte del catálogo. Se pide una vez por modo; si no llega, cada libro se cuenta con sus propias frases. */
  function deArchivo(p) { return p.then(function (r) { if (!r.ok) throw new Error('paginas ' + r.status); return r.json(); }).then(function (d) { return d.libros || {}; }); }
  function fichas() {
    var m = kids() ? '-kids' : ''; if (H[m]) return H[m].p; var x = H[m] = { r: {} };
    x.p = deArchivo(fetch('/paginas' + m + '.json')).then(function (r) { return (x.r = r); }, function () { delete H[m]; return {}; }); return x.p;
  }
  /** Quien llega por la liga de un libro no espera el archivo de todos: con el de ese libro (public/paginas/<libro>.json, mil letras), que la cabeza de la app ya pidió, sale su primera página. */
  var SUYA = {}; function suFicha(c) { var ya = window.__paginas; return ya && ya.c === c && ya.m === (kids() ? '-kids' : '') ? deArchivo(ya.p).then(function (r) { return (SUYA = r); }, fichas) : fichas(); }
  function ficha(c) { var x = H[kids() ? '-kids' : '']; return (x && x.r[c]) || SUYA[c] || null; }
  /** La sorpresa de la semana, la misma en la app, el WhatsApp y las redes: el primer lunes del mes, la historia; el segundo, el video; el tercero, la melodía; el cuarto, tu Espiral; si hay quinto, la historia. */
  var FIJA = window.__trigguiSemana || (/[?&]semana=(historia|video|melodia|espiral)\b/.exec(location.search) || [])[1] || '';
  function pieza(d) { if (FIJA && !d) return FIJA; d = d || new Date(); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7).getDate(); return ['historia', 'video', 'melodia', 'espiral', 'historia'][Math.ceil(d / 7) - 1]; }
  /** Los videos de cada libro (public/videos.json, de scripts/catalogo.mjs): se piden cuando hacen falta. En Kids no hay, y en la app de las tiendas tampoco: YouTube no se ve ahí adentro. */
  var V = null, pidiendo = null; function sinVideo() { return kids() || !!window.ReactNativeWebView; }
  function videos() { return pidiendo || (pidiendo = sinVideo() ? Promise.resolve({}) : fetch('/videos.json').then(function (r) { if (!r.ok) throw new Error('videos ' + r.status); return r.json(); }).then(function (d) { return (V = d || {}); }, function () { pidiendo = null; return {}; })); }
  function suVideo(b) { var v = !sinVideo() && V && V[clave(b)]; return v && v.length ? v : null; }
  function conMarca(p) { var i = p.marca ? p.linea.indexOf(p.marca) : -1; return i < 0 ? p.linea : p.linea.slice(0, i) + '*' + p.marca + '*' + p.linea.slice(i + p.marca.length); }
  /** Lo que cuenta un libro, en el idioma de ahora: d, sus dibujitos; p, sus páginas; e, lo que va debajo de la portada. Entre asteriscos, lo que se subraya. */
  function cuenta(b) {
    var f = ficha(clave(b)), en = ingles(), q; if (f && f.p.length) return { d: f.d, p: en ? f.P : f.p, e: en ? f.E : f.e };
    q = [0, 1, 2].map(function (k) { return pagina(b, k); }); f = q.filter(function (x) { return !/\?\s*$/.test(x.linea); }); if (f.length > 1) q = f;
    return { d: q.map(function (x) { return x.emoji || '📖'; }), p: q.map(function (x, i) { return i === q.length - 1 ? conMarca(x) : x.linea; }), e: conMarca(pagina(b, 3)) };
  }
  /** Las palabras chicas se quedan con la que sigue: un renglón nunca acaba en «de» ni en «the». */
  function junta(t, cabe) { var w = t.split(' '), r = [], e = w.length - 1, s, solo = function (x) { return x.replace(/\*/g, ''); }; for (; e >= 0; e = s - 1) { s = e; while (s > 0 && LIGERA.test(solo(w[s - 1])) && solo(w.slice(s - 1, e + 1).join(' ')).length <= cabe + (w[s - 1].length === 1)) s--; r.unshift(w.slice(s, e + 1).join('\u00a0')); } return r.join(' '); }
  /** Lo escribe, con lo marcado aparte. Si lo marcado es corto, no se parte en dos renglones. */
  function escribe(e, t, cabe) { var x = junta(t.replace(/\*([^*]+)\*/, function (m, a) { return '*' + (a.length <= cabe ? a.replace(/ /g, '\u00a0') : a) + '*'; }), cabe).split('*'); e._t = t; e.textContent = ''; e.append(x[0]); if (x[1]) e.append(el('mark', '', x[1]), x[2] || ''); return e; }
  /** Los renglones de una página, con la letra de verdad: los escoge L.renglones, para leerse de corrido. Si no hay manera, se queda como lo escribió escribe(). */
  function corta(l, orilla) {
    var s = getComputedStyle(l), z = parseFloat(s.fontSize), aire = parseFloat(s.letterSpacing) || 0, g = corta.g || (corta.g = document.createElement('canvas').getContext('2d')), x = L.linea(l._t), t = x.t, w = x.w, de = x.de, r; g.font = s.fontWeight + ' ' + z + 'px ' + s.fontFamily;
    r = L.renglones(w, function (q) { return g.measureText(q).width + aire * q.length; }, l.clientWidth - (orilla || 1), x.marca); if (!r) return; if (r.t < 1) l.style.fontSize = z * r.t + 'px'; l.textContent = '';
    r.r.forEach(function (q, i) { var d = de[q[0]], h = de[q[1] - 1] + w[q[1] - 1].length, p = Math.max(d, Math.min(x.a, h)), u = Math.max(p, Math.min(x.b, h)), dice = function (d, h) { return t.slice(d, h).replace(/ /g, '\u00a0'); }; if (i) l.append(' ', el('br')); if (p > d) l.append(dice(d, p)); if (u > p) l.append(el('mark', '', dice(p, u))); if (h > u) l.append(dice(u, h)); });
  }
  /** Un color y su letra. Si con blanca casi se lee, el color se hace un pelo más hondo hasta que se lea bien; si no, letra negra. */
  function acomoda(c, dia) { var v = dia ? L.rgb(c) : buro(L.rgb(c)), B = [255, 255, 255], i; if (contra(v, B) < 3.1) return [hex(v), '#000000']; for (i = 0; i < 30 && contra(v, B) < 4.55; i++) v = v.map(function (q) { return Math.floor(q * .98); }); return [hex(v), '#ffffff']; }
  /** En qué orden salen sus colores: primero el de la parte que te tocó; los demás, del más claro al más hondo. */
  function orden(c, k, n) { var r = [0, 1, 2, 3].filter(function (i) { return i !== k; }).sort(function (a, b) { return L.luz(L.rgb(c[b])) - L.luz(L.rgb(c[a])); }); return [k].concat(n > 3 ? r : n > 2 ? [r[0], r[2]] : [r[2]]).slice(0, n); }
  function medidaDe(t) { var n = t.replace(/\*/g, '').length; return n <= 26 ? 'corta' : n <= 46 ? 'media' : n > 70 ? 'larga' : 'justa'; }
  var CABE = { corta: 12, media: 13, justa: 15, larga: 17 };
  function deCuento(l, h, i, o) {
    var p = el('article', 'lt-p lt-cuento'), d = el('div', 'lt-p-in'), t = h.p[i], tam = medidaDe(t), c = acomoda(l.b.colores[o[i]]); p.style.setProperty('--f', c[0]); p.style.setProperty('--t', c[1]); p.style.setProperty('--q', h.p.length - i + 1); p._color = c[0]; p._dice = t.replace(/\*/g, '');
    if (i === 0 && l.palabra) p.append(el('p', 'lt-p-voz', l.palabra)); d.append(el('p', 'lt-p-e', sinColor(h.d[i])), escribe(el('p', 'lt-p-l ' + tam), t, CABE[tam])); d.firstChild.setAttribute('aria-hidden', 'true'); p.append(d, el('p', 'lt-p-n', String(i + 1)), dobla(el('span', 'lt-punta'))); p.style.setProperty('--rev', hex(L.mez(L.rgb(c[0]), [255, 255, 255], .26))); return p;
  }
  /* ---------- 3 · y al final, la portada, en su página de papel ---------- */
  function deFin(l, h) {
    var b = l.b, p = el('article', 'lt-p lt-pagina'), d = el('div', 'lt-fin'), tapa = el('div', 'lt-tapa'), resto = el('div', 'lt-resto'), mandos = el('div', 'lt-mandos'), a = el('div', 'lt-acciones'), r = tintes(b, l.k), t = titulo(b), k, quiero = el('a', 'lt-boton lt-quiero', di('quiero')), voz = l.linea === null ? null : pagina(b, l.linea);
    for (k in r) p.style.setProperty('--lt-' + k, r[k]); p.style.setProperty('--q', 1); p._color = r.papel;
    var port = boton('lt-portada', 'tarjeta'), me = boton('lt-me', 'me'); port.setAttribute('aria-label', di('portada', { t: t, a: b.autor })); me.textContent = '😍'; me.setAttribute('aria-label', di('encanto')); me.setAttribute('aria-pressed', String(!!(mio(l.c) || {}).g)); tapa.append(port);
    var lee = boton('lt-lee', 'tarjeta'), punta = dobla(boton('lt-punta', 'pasa')); lee.textContent = '📖'; lee.tabIndex = -1; lee.setAttribute('aria-hidden', 'true'); mandos.append(me, lee, el('i', 'lt-disco')); mandos.lastChild.hidden = !conMusica(b); resto.append(mandos); if (!R.L.length && EN.busca === undefined && !sabe('portada')) { p.classList.add('lt-primera'); p._dichos = el('div', 'lt-dichos'); p._dichos.setAttribute('aria-hidden', 'true'); [di('dichoMe'), di('dichoLee'), di('suMelodia')].forEach(function (x) { p._dichos.append(el('span', '', x)); }); resto.append(p._dichos); } punta.setAttribute('aria-label', di('punta')); p.style.setProperty('--rev', hex(L.mez(L.rgb(r.papel), [0, 0, 0], .075)));   // el 📖 hace lo mismo que la portada: es para que se vea que se toca
    if (voz) resto.append(el('p', 'lt-voz', voz.palabra)); else if (ingles() && b.titulo_en && b.titulo_en !== b.titulo && !b.__en) resto.append(el('p', 'lt-rotulo', di('rotulo', { t: b.titulo_en, a: b.autor })));   // en inglés, con la portada en español, su nombre
    var linea = voz ? (voz.emoji ? voz.emoji + ' ' : '') + conMarca(voz) : h.e; resto.append(escribe(el('p', 'lt-frase'), linea, 16)); p._dice = t + ', ' + b.autor + '. ' + linea.replace(/\*/g, '');
    var manda = boton('lt-boton lt-mandar', 'mandar'), cierra = boton('lt-cerrar', 'cerrar'); manda.textContent = di('mandar'); cierra.textContent = di('cerrar'); quiero.target = '_blank'; quiero.rel = 'noopener noreferrer'; quiero.setAttribute('data-h', 'quiero'); a.append(manda, quiero, cierra); resto.append(a, el('div', 'lt-renglon'), el('p', 'lt-nota', di('nota')));
    d.append(tapa, resto); p.append(d, punta); p._tapa = port; p._disco = mandos.lastChild; p._me = me; p._quiero = quiero; p._renglon = resto.querySelector('.lt-renglon'); return p;
  }
  /** La portada se pide cuando ya empezó su libro. Si no llega, sale una de letra, con su título. */
  function ponPortada(l) {
    var q = R.P[l.fin], b = l.b, im; if (!q || q._pedida) return; q._pedida = true;
    if (typeof __imgPortada !== 'function' && document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', cuida(function () { q._pedida = false; if (R.P[l.fin] === q) ponPortada(l); }), { once: true }); return; }   /* por una liga, el cuento empieza antes de que la app termine de cargar */
    var sin = function () { q._tapa.textContent = ''; q._tapa.classList.add('lt-sin'); q._tapa.append(el('span', '', titulo(b)), el('small', '', b.autor)); };
    im = typeof __imgPortada === 'function' ? __imgPortada(b, '270px', sin) : null; if (!im) { sin(); return; } im.alt = ''; im.addEventListener('load', function () { if (im.naturalWidth > 1 && !(b.portada_app && b.portada_app.w > 0)) { q._r = im.naturalWidth / im.naturalHeight; q._cabe = ''; cabe(q); } }); q._tapa.append(im);
  }
  /** Una página: si con esa letra una palabra no cabe a lo ancho, o el texto a lo alto, la letra baja hasta que quepa. */
  function cabeLinea(q) {
    var d = q.querySelector('.lt-p-in'), l = d.querySelector('.lt-p-l'), como = q.clientWidth + 'x' + q.clientHeight, t; if (!q.clientWidth || q._cabe === como) return; q._cabe = como; l.style.fontSize = ''; corta(l);
    for (t = parseFloat(getComputedStyle(l).fontSize); t > 20 && (l.scrollWidth > l.clientWidth + 1 || d.scrollHeight > d.clientHeight + 1); ) { t -= 1; l.style.fontSize = t + 'px'; }
  }
  /** Lo que mide la portada: toda la que quepa, sin pasarse. Si de plano no cabe todo, la frase baja de tamaño. */
  function cabe(q) {
    var d = q.firstChild, W = q.clientWidth, A = q.clientHeight, como = W + 'x' + A; if (!W || !A || q._cabe === como) return; q._cabe = como;
    var s = getComputedStyle(d), alto = A - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom), ancho = W - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), p = q._l.b.portada_app, r = q._r || (p && p.w > 0 && p.h > 0 ? p.w / p.h : 2 / 3), resto = d.lastChild, f = resto.querySelector('.lt-frase'), lado = s.flexDirection === 'row', h, t, aire = lado ? 0 : parseFloat(getComputedStyle(resto).marginTop) || 0; f.style.fontSize = f.style.maxWidth = ''; escribe(f, f._t, 16);
    for (t = parseFloat(getComputedStyle(f).fontSize); ; t--, f.style.fontSize = t + 'px') { h = lado ? alto - 14 : Math.min(alto - resto.offsetHeight - aire - 8, A * .47); if (t <= 15 || (lado ? resto.offsetHeight <= alto : h >= A * .25)) break; }
    f.style.width = '100%'; f.style.maxWidth = f.clientWidth + 'px'; corta(f, 5); while (lado && t > 13 && resto.offsetHeight > alto) { f.style.fontSize = --t + 'px'; corta(f, 5); } f.style.width = '';   // su frase, en renglones que se leen de corrido, como los de las páginas (C1104)
    if (!lado) h = Math.max(84, Math.min(alto - resto.offsetHeight - aire - 8, A * .47));
    h = Math.max(84, Math.min(h, (lado ? ancho * .36 : Math.min(ancho * .78, 290)) / r)); q._tapa.style.width = Math.round(h * r) + 'px'; q._tapa.style.height = Math.round(h) + 'px'; q.classList.toggle('lt-angosta', h * r < 118); if (q._l === (R.P[R.antes] || {})._l) lugarDelVinilo();
  }

  /* ---------- el rollo ---------- */
  function vacia() { R.P = []; R.L = []; R.antes = -1; R.cuarto = false; var r = $id('renglonTriggui'); if (r && $.tomo.contains(r)) $.renglon1.appendChild(r); $.tomo.textContent = ''; [].slice.call($.rollo.querySelectorAll('.lt-paso')).forEach(function (x) { x.remove(); }); }
  function pon(q, tipo, l) { q._tipo = tipo; q._l = l; q._a = el('i'); q._b = el('i'); q.append(q._a, q._b); q.style.zIndex = 400 - R.P.length; q.inert = true; R.P.push(q); $.tomo.append(q); $.rollo.append(el('div', 'lt-paso')); }
  /** Un libro más en el rollo. k, la parte del color con que empieza; palabra, la que escogió (si escogió); linea, la de esa parte, cuando es un libro que ya era suyo. */
  function agrega(b, k, x) {
    var h = cuenta(b), l = { b: b, c: clave(b), k: k, palabra: (x && x.palabra) || '', linea: x && typeof x.linea === 'number' ? x.linea : null, contado: !!(x && x.contado), de: R.P.length }, o = orden(b.colores, k, h.p.length), i;
    for (i = 0; i < h.p.length; i++) pon(deCuento(l, h, i, o), 'hojas', l); l.fin = R.P.length; pon(deFin(l, h), 'pagina', l); R.L.push(l); orillas(); return l;
  }
  /** Después del último, el cuarto: al llegar, los libros caen en tu librero. */
  function ponPuerta(b, k) { var q = el('div', 'lt-p lt-cuarto'); q._color = b.colores[k]; q._libro = b; pon(q, 'puerta', null); R.cuarto = true; orillas(); }   // o la mesa, con el que sigue cerrado: quien no es miembro ya abrió el suyo
  function ponCuarto() { var q = el('div', 'lt-p lt-cuarto'); q._color = ''; pon(q, 'cuarto', null); R.cuarto = true; orillas(); }
  /** Las orillas: a la derecha se asoma el color de cada página que falta en este libro, su papel y el libro que sigue. */
  function orillas() { R.P.forEach(function (q, k) { var o = [], j; if (!q._l) return; for (j = k + 1; j <= q._l.fin + 1 && j < R.P.length; j++) if (R.P[j]._color) o.push((j - k) * 4 + 'px 0 0 ' + R.P[j]._color); q.style.setProperty('--o', o.length ? o.join(',') : '0 0 #0000'); j = R.P[k + 1] && R.P[k + 1]._color; q.classList.toggle('lt-hay', !!j); if (j) q.style.setProperty('--sig', j); }); hayMas(); }
  /** En una pantalla baja, la puntita y el cambio de idioma caen en la misma esquina: el idioma se recorre. */
  function hayMas() { var q = R.P[R.antes]; html.classList.toggle('lt-hay-mas', !!q && q._tipo === 'pagina' && q.classList.contains('lt-hay')); }
  function parecidos(a, b) { a = L.rgb(a); b = L.rgb(b); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 150; }
  /** Los que siguen: del mismo ánimo que tu respuesta, y que no empiecen del mismo color que el de antes. Se escogen al abrir; en la página de un libro no hay más que ese. */
  function sigue() {
    if (R.cuarto || R.espera || !R.L.length) return; var s = []; try { s = EN.busca !== undefined ? [] : window.__trigguiDado.siguientes(12, R.L[0].b, E.de === 'app' ? '' : 'liga'); } catch (e) {} s = s.filter(function (b) { return sirve(b); }); if (pieza() === 'video') s = s.filter(suVideo).concat(s.filter(function (b) { return !suVideo(b); }));
    var tope = cobra() && !esMiembro() ? R.L.length + libres() : CUANTOS, b, k, u, i, j;
    while (R.L.length < CUANTOS && s.length) {
      u = R.P[R.L[R.L.length - 1].de]._color; b = null; k = 1; for (i = 0; i < s.length && !b; i++) for (j = 0; j < 3 && !b; j++) if (!parecidos(s[i].colores[[1, 0, 2][j]], u)) { b = s[i]; k = [1, 0, 2][j]; } b = b || s[0]; s.splice(s.indexOf(b), 1); if (R.L.some(function (l) { return l.c === clave(b); })) continue;
      if (R.L.length >= tope) { ponPuerta(b, k); return; } agrega(b, k);
    }
    ponCuarto();
  }
  function toca() { return Math.max(0, Math.min(R.P.length - 1, $.rollo.scrollTop / R.alto)); }
  /** Un cuadro: solo dos hojas existen a la vez, la de arriba y la que sigue. */
  function pinta() {
    if (!R.P.length) return; var p = toca(), i = QUIETO ? Math.round(p) : Math.floor(p + .002), t = QUIETO ? 0 : Math.max(0, p - i), k, q, giro;
    for (k = 0; k < R.P.length; k++) {
      q = R.P[k]; if (k !== i && k !== i + 1) { if (q.style.display) { q.style.display = ''; q.classList.remove('lt-arriba'); } continue; }
      if (!q.style.display) { q.style.display = 'block'; if (q._l) ponPortada(q._l); } if (q._tipo === 'pagina') cabe(q); else if (q._tipo === 'hojas') cabeLinea(q); q.classList.toggle('lt-arriba', k === i); giro = k === i && t > .002 ? -102 * t : 0; q.style.transform = giro ? 'rotateY(' + giro.toFixed(2) + 'deg)' : 'none';
      q._a.style.opacity = k === i ? (.55 * t).toFixed(3) : 0; q._b.style.opacity = k === i + 1 && t && !/^(cuarto|puerta)$/.test(q._tipo) ? (.42 * (1 - t)).toFixed(3) : 0;
      if (q._tapa) q._tapa.style.transform = k === i + 1 && t ? 'scale(' + (.84 + .16 * t).toFixed(3) + ')' : 'none';
    }
    var ya = Math.round(p), quieta = Math.abs(p - ya) < .06; html.classList.toggle('lt-pasando', !quieta); if (quieta && ya !== R.antes) llega(ya);
  }
  /** Ya se asentó una hoja. */
  function llega(n, callada) {
    var q = R.P[n], de = R.antes; R.antes = n; R.P.forEach(function (x, k) { x.inert = k !== n; }); q.classList.add('lt-llego'); $.dicho.textContent = q._dice || ''; if (q._tipo === 'cuarto') { cierra(); return; } if (q._tipo === 'puerta') { aLaPuerta(q._libro); return; } var l = q._l; barra(R.abriendo ? 300 : 0); if (E.vista !== q._tipo) va(q._tipo);
    if (R.movio && de >= 0 && n !== de) sabe('pasa', true); if (!callada && de >= 0) { papel(.13, .3, 900, 3000); if (q._tipo === 'pagina') vibra([8, 30, 12], 'portada'); else vibra(6, 'hoja'); } if (n === l.de && l !== R.L[0] && !l.visto) { l.visto = true; gasta(l.c); mide('libro_siguiente', { book: l.b.titulo, n: R.L.indexOf(l) + 1 }); }
    if (q._tipo === 'pagina') { sigue(); hayMas(); alFin(l); laSorpresa(l, q); if (q._dichos) ensenaLaPortada(q); } if (de >= 0 && n === de + 1 && R.P[de]._tipo === 'pagina' && R.movio) yaSabe(true); avisaQueSigue();
  }
  /** Ya pasó de una portada al libro que sigue: la puntita se queda, pero ya no se mueve sola. */
  function yaSabe(si) { try { if (si) localStorage.setItem('triggui_sabe_pasar', '1'); if (localStorage.getItem('triggui_sabe_pasar')) html.classList.add('lt-sabe'); } catch (e) {} }
  /** Lo de esta semana, en la portada: el video toma el lugar del vinilo, si ese libro trae; o el vinilo dice solo qué suena. Los videos se piden aquí, para que ya estén cuando toque la portada. */
  function laSorpresa(l, q) {
    var s = pieza(), aqui = function () { return R.P[R.antes] === q && E.vista === 'pagina'; };
    videos().then(cuida(function () { var v = s === 'video' && suVideo(l.b), b; if (v && !q._cine) { b = q._cine = boton('lt-me lt-cine', 'video'); b.textContent = '🎬'; b.setAttribute('aria-label', di('suVideo')); q._disco.parentNode.append(b); q._disco.hidden = !($id('vinilo') && $id('vinilo').classList.contains('sonando')); dichos(q); } if (aqui()) html.classList.toggle('lt-con-video', !!q._cine); ponPiezas(); }));
    if (s === 'melodia' && !l.sono && !R.espera) { l.sono = true; setTimeout(function () { var v = $id('vinilo'); if (aqui() && !conTarjeta() && v && v.classList.contains('on') && !v.classList.contains('sonando')) { v.classList.add('abierta'); setTimeout(function () { if (!v.classList.contains('sonando')) v.classList.remove('abierta'); }, 4200); } }, 1500); }
  }

  /* ---------- su melodía y su video, siempre a la mano: al pie de su tarjeta ---------- */
  /** El vinilo es el que suena. Cerrado, su primer toque lo abre: para callarlo así hacen falta dos. */
  function musica() { var v = $id('vinilo'), n = $id('vinNucleo'); if (!v || !n || !v.classList.contains('on')) return; if (v.classList.contains('sonando') && !v.classList.contains('abierta')) n.click(); n.click(); }
  /** El nombre de la canción y quién la toca, sin lo que va entre paréntesis (el año, la versión) y, si es largo, sin su catálogo: «Serenade No. 13 in G Major», no «…, K. 525 "Eine kleine…": II. Romanze». */
  function cancion() {
    var c = $id('viniloTit'), a = $id('viniloArt'), t = String((c && c.textContent) || '').replace(/\s*[(\[][^)\]]*[)\]]/g, '').replace(/\s*[(\[][^)\]]*$/, '').replace(/\s+[-–—]\s+.*$/, '').trim(), q = String((a && a.textContent) || '').split(/\s*[,&]\s*/)[0].trim();
    if (t.length > 44) t = t.split(/\s*(?:\/|"|“|«|:\s|;\s|,\s(?=(?:Op|No|BWV|RV|K)\b))/)[0].replace(/\s+(from|de|of)$/i, '').trim() || t; return t + (t && q ? ', ' + q : '');
  }
  function ponPiezas() {
    if (!conTarjeta() || !E.libro || !E.vista) return; var t = laTarjeta(), a = t.querySelector('.card-actions'), ya = t.querySelector('.lt-piezas'), b = E.libro, v = suVideo(b), vin = $id('vinilo'), hay = !!(vin && vin.classList.contains('on') && cancion()), que = clave(b) + di('oye') + !!v + hay, caja;
    if (!a || (ya && ya._que === que)) { suena(); return; } if (ya) ya.remove(); if (!hay && !v) return; caja = el('div', 'lt-piezas'); caja._que = que;
    var una = function (z, i, k, nombre, texto, verbo) { var c = acomoda(b.colores[k]), q = boton('lt-pieza', z); q.style.setProperty('--f', c[0]); q.style.setProperty('--t', c[1]); q.append(el('span', 'lt-z-i', i), el('span', 'lt-z-n', nombre), el('span', 'lt-z-t', texto), el('span', 'lt-z-v', verbo)); caja.append(q); };
    if (hay) una('melodia', '🎧', 1, di('suMelodia'), cancion(), di('oye')); if (v) una('video', '🎬', 2, di('suVideo'), v[0][ingles() ? 2 : 1] || v[0][3], di('mira'));
    caja.addEventListener('click', cuida(function (e) { var q = e.target.closest('[data-h]'); e.stopPropagation(); if (!q) return; if (q.getAttribute('data-h') === 'video') cine(b); else { musica(); vibra(12, 'toca'); } })); a.parentNode.insertBefore(caja, t.querySelector('.edicion-eyebrow') || a); suena();
    if (hay && !vin._oye) { vin._oye = true; new MutationObserver(function () { try { suena(); } catch (e) {} }).observe(vin, { attributes: true, attributeFilter: ['class'] }); }   // al arrancar, el vinilo todavía no existe
  }
  /** El botón de la melodía dice lo que hace: escuchar o pausa. */
  function suena() { var t = laTarjeta(), q = t && t.querySelector('.lt-pieza[data-h=melodia]'), v = $id('vinilo'), si = !!(v && v.classList.contains('sonando')); if (!q) return; q.setAttribute('aria-pressed', String(si)); q.querySelector('.lt-z-v').textContent = di(si ? 'calla' : 'oye'); if (cancion()) q.querySelector('.lt-z-t').textContent = cancion(); }
  /** El video se ve aquí mismo, encima de todo, y al cerrarlo se regresa a la misma página. Cada vez que lo abre sale el siguiente de los que trae ese libro, igual que en su página (/t/<libro>/video/). */
  function cine(b) {
    var v = suVideo(b), i = 0, k = 'tg_rot_v_' + clave(b), x, f, en = ingles(); if (!v) return; try { i = parseInt(localStorage.getItem(k) || '-1', 10); i = ((isNaN(i) ? -1 : i) + 1) % v.length; localStorage.setItem(k, String(i)); } catch (e) { i = 0; } x = v[i]; try { if (window.__vinilo) window.__vinilo.apaga(); } catch (e) {}
    if (!$.cine) { $.cine = el('section'); $.cine.id = 'libroCine'; $.cine.setAttribute('role', 'dialog'); $.cine.setAttribute('aria-modal', 'true'); $.cine.append(el('div', 'lt-cuadro'), el('p', 'lt-cine-t'), el('p', 'lt-cine-d'), boton('lt-cine-x', 'x')); document.body.appendChild($.cine); $.cine.addEventListener('click', function (e) { if (e.target === $.cine || e.target === $.cine.lastChild) cierraCine(); }); }
    var c = $.cine.children, r = acomoda(b.colores[2]); $.cine.style.setProperty('--f', r[0]); $.cine.style.setProperty('--t', r[1]); $.cine.setAttribute('aria-label', di('suVideo')); f = el('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(x[0]) + '?autoplay=1&playsinline=1&rel=0&modestbranding=1'; f.title = x[3] || di('suVideo'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    c[0].textContent = ''; c[0].append(f); c[1].textContent = x[en ? 2 : 1] || x[3] || ''; c[2].textContent = [x[4], x[5] ? di('minutos', { n: x[5] }) : ''].filter(Boolean).join(' · '); c[3].textContent = di('alLibro'); $.cine.hidden = false; html.classList.add('lt-en-cine'); barra(); $.foco = document.activeElement; c[3].focus({ preventScroll: true }); mide('video_play', { contexto: 'app', slug: clave(b), video: x[0], indice: i });
  }
  function cierraCine() { if (!$.cine || $.cine.hidden) return; $.cine.hidden = true; $.cine.firstChild.textContent = ''; html.classList.remove('lt-en-cine'); barra(); try { if ($.foco && $.foco.isConnected) $.foco.focus({ preventScroll: true }); } catch (e) {} }
  /** Salió la portada: este es ahora el libro de la app (su tarjeta, su música, su tienda y su 😍), y hasta aquí se apunta y se cuenta. */
  function alFin(l) {
    var q = R.P[l.fin]; E.libro = l.b; E.k = l.linea === null ? l.k : l.linea; viste(); ponRenglon(); ligaDeCompra(q); if (q._disco && !R.espera) q._disco.hidden = !conMusica(l.b); dichos(q); if (R.espera) { lugarDelVinilo(); return; }   // el catálogo viene en camino: cuando llegue, adopta() termina. «Lo quiero» ya lleva a su título en la librería; sin esto, un toque decía «Abriendo…» y no abría nada (2 de enero de 2027)
    if (!l.enApp || libro !== l.b) { l.enApp = true; if (libro !== l.b) { libro = l.b; try { render(); } catch (e) {} try { window.__trigguiDado.avanza(l.b); } catch (e) {} if (l.contado) enSilencio(revela); } }
    if (!l.contado) { l.contado = true; apunta(l); suma(l.b); revela(); try { TrigguiPregunta.visto(l.b); } catch (e) {} mide('portada_vista', { n: R.L.indexOf(l) + 1 }); } try { updateBadge(); } catch (e) {} ligaDeCompra(q); lugarDelVinilo();
  }
  /** La primera vez que sale su portada cuenta como abrir el libro: debajo se revelan los bloques, igual que cuando alguien los toca. */
  function revela() { try { if (!revealed && grid.children[portIdx]) grid.children[portIdx].click(); } catch (e) {} }
  function enSilencio(f) { window.__trigguiRestaurando = true; try { f(); } finally { window.__trigguiRestaurando = false; } }
  /** El vinilo es el de siempre; aquí va en la esquina de la portada. */
  function lugarDelVinilo() { var q = R.P[R.antes]; if (!q || !q._disco) return; var d = q._disco.getBoundingClientRect(), p = q.getBoundingClientRect(), s = html.style; if (!d.width) return; s.setProperty('--lt-vt', d.top + 'px'); s.setProperty('--lt-vr', (innerWidth - d.right) + 'px'); s.setProperty('--lt-vl', Math.max(8, p.left + 13) + 'px'); var c = q.querySelector('.lt-acciones').getBoundingClientRect(); s.setProperty('--lt-cl', c.left + 'px'); s.setProperty('--lt-cr', (innerWidth - c.right) + 'px'); }
  function mideRollo(n) { if (n === undefined) n = Math.round(toca()); R.alto = $.rollo.clientHeight || 1; raiz.style.setProperty('--lt-alto', R.alto + 'px'); if (!R.P.length) return; $.rollo.scrollTop = n * R.alto; R.P.forEach(function (q) { q._cabe = ''; }); pinta(); lugarDelVinilo(); }
  /** Pasa una página. Si algo la detiene a medio camino (en el iPhone, que llegue lo que sigue del libro mientras se desliza), se le pide otra vez: un toque nunca se queda sin su página. */
  function pasa(d) {
    if (!R.P.length) return; var n = Math.max(0, Math.min(R.P.length - 1, Math.round(toca()) + d)), P = R.P, v = 0, donde = -1;
    function aEsa() { $.rollo.scrollTo({ top: n * R.alto, behavior: QUIETO ? 'auto' : 'smooth' }); hastaQuieta(950); }
    /** Hasta que se quede quieta en su página. Un teléfono viejo la pasaba de largo, al libro que sigue (Android 11, 2 de enero de 2027). */
    function hastaQuieta(ms) { clearTimeout(R.vela); R.vela = setTimeout(function () { if (R.va !== n || R.P !== P || raiz.hidden || !/^(hojas|pagina)$/.test(E.vista)) { R.aSuHoja = null; return; } var ya = $.rollo.scrollTop; if (Math.abs(toca() - n) > .5 && v++ < 4) aEsa(); else if (Math.abs(ya - donde) > 1 && v < 9) { donde = ya; v += .5; hastaQuieta(320); } else R.aSuHoja = null; }, ms); }
    R.va = n; R.aSuHoja = aEsa; aEsa();
  }
  /** Si nadie se mueve, la página se levanta tantito, como cuando le entra aire. A quien nunca ha pasado una se le enseña antes, con el dedo de luz y una línea al pie. */
  function avisaQueSigue() {
    clearTimeout(R.asoma); var nuevo = !sabe('pasa'); if (R.movio || (QUIETO && !nuevo) || R.veces > 3) return;
    R.asoma = setTimeout(function () {
      var q = R.P[R.antes]; if (R.movio || !q || !/^(hojas|pagina)$/.test(E.vista) || !$.sobre.hidden || document.hidden || !q.animate) return; R.veces = (R.veces || 0) + 1; if (nuevo && q._tipo === 'hojas') ensenaAPasar(q);
      if (!QUIETO) q.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + (nuevo ? -26 : -19) + 'deg)' }, { transform: 'rotateY(0deg)' }], { duration: nuevo ? 1500 : 1150, easing: 'cubic-bezier(.45,0,.3,1)' }); avisaQueSigue();
    }, nuevo ? (R.veces ? 3600 : 1700) : 4800);
  }
  function movio() { R.movio = true; clearTimeout(R.asoma); var q = R.P[R.antes]; if (q && q._pista) q._pista.classList.remove('lt-si'); sinDedo(); }

  /* ---------- la primera vuelta: el dedo de luz te lleva (2 de enero de 2027) ---------- */
  /* El recorrido es su primer libro. Ni láminas que se pasan ni botones de «siguiente»: el mismo dedo de luz que enseña a abrirlo sale en cada momento nuevo, con una línea, solo si la persona se queda quieta y una sola vez. Son tres: pasar la
     página, los botones de la portada y escoger un color. Quien ya lo hizo, o ya tiene dos libros en su librero, no lo ve. */
  /** Lo que ya sabe. Con `ya`, se apunta. */
  function sabe(q, ya) { var l = apunte('triggui_guia').split(' ').filter(Boolean); if (ya && l.indexOf(q) < 0) { l.push(q); apunte('triggui_guia', l.join(' ')); } return l.indexOf(q) >= 0 || mios().length > 1; }
  /** El dedo va por los puntos [x, y, tamaño, luz, cuándo], con la tinta de donde anda. */
  function dedoVa(puntos, ms, tinta) {
    if (QUIETO) return; var d = $.lleva; if (!d) { d = $.lleva = el('i', 'lt-dedo'); d.id = 'dedoDeLuz'; d.setAttribute('aria-hidden', 'true'); document.body.append(d); addEventListener('pointerdown', sinDedo, { capture: true, passive: true }); } if (!d.animate) return; sinDedo(); var t = L.rgb(hexDe(tinta)); d.style.background = L.css(t, .2); d.style.boxShadow = '0 0 0 1.5px ' + L.css(t, .62);
    $.llevando = d.animate(puntos.map(function (p) { return { transform: 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,-50%) scale(' + p[2] + ')', opacity: p[3], offset: p[4] }; }), { duration: ms, easing: 'cubic-bezier(.45,0,.3,1)' });
  }
  function sinDedo() { if ($ && $.llevando) { $.llevando.cancel(); $.llevando = null; } }
  /** Un color de CSS, rgb() o #, en seis letras. */
  function hexDe(c) { var m = /(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(c); return m ? hex([+m[1], +m[2], +m[3]]) : /^#[0-9a-f]{6}$/i.test(c) ? c : '#FFFFFF'; }
  function ensenaAPasar(q) {
    if (!q._pista) { q._pista = el('p', 'lt-p-pista', di('pasaHoja')); q._pista.setAttribute('aria-hidden', 'true'); q.append(q._pista); void q._pista.offsetWidth; mide('guia', { paso: 'pasa' }); } q._pista.classList.add('lt-si');
    var r = q.getBoundingClientRect(), y = r.top + r.height * .74; dedoVa([[r.right - r.width * .12, y, .7, 0, 0], [r.right - r.width * .14, y, 1, 1, .14], [r.left + r.width * .46, y - 16, 1, 1, .56], [r.left + r.width * .4, y - 20, .8, 0, .72], [r.left + r.width * .4, y - 20, .8, 0, 1]], 1700, getComputedStyle(q).color);
  }
  /** Qué hace cada botón de la portada, debajo de cada uno: solo en el primer libro. El tercero puede ser su melodía o su video, o no haber. */
  function dichos(q) { var d = q._dichos && q._dichos.children[2]; if (!d) return; d.hidden = q._disco.hidden && !q._cine; d.textContent = di(q._cine ? 'suVideo' : 'suMelodia'); }
  function ensenaLaPortada(q) {
    if (sabe('portada')) return; sabe('portada', true); mide('guia', { paso: 'portada' }); [1500, 3900].forEach(function (ms) { setTimeout(function () { if (R.P[R.antes] !== q || E.vista !== 'pagina' || !$.sobre.hidden || document.hidden || conTarjeta() || q._me.getAttribute('aria-pressed') === 'true') return; toquecito(q._me, getComputedStyle(q._me).color); }, ms); });
  }
  /** El dedo de luz toca algo, sin tocarlo de verdad: en su centro o, si adentro dice algo (dentro), en el lugar libre que queda abajo, del tamaño que quepa. */
  function toquecito(b, tinta, dentro) {
    var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, z = 1, abajo; if (!r.width) return;
    if (dentro) { abajo = [].reduce.call(b.children, function (m, e) { var q = document.createRange(); q.selectNodeContents(e); return Math.max(m, (e.firstElementChild ? e : q).getBoundingClientRect().bottom); }, r.top); z = Math.min(1, (r.bottom - abajo - 7) / 52); if (z < .4) return; y = (abajo + r.bottom) / 2; }
    dedoVa([[x, y + (dentro ? 6 : 26) * z, 1.25 * z, 0, 0], [x, y, 1.15 * z, 1, .32], [x, y, .82 * z, 1, .5], [x, y, 1.5 * z, 0, .82], [x, y, 1.5 * z, 0, 1]], 1500, tinta);
    if (!QUIETO && b.animate) setTimeout(function () { b.animate([{ transform: 'scale(1)' }, { transform: dentro ? 'scale(.975)' : 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' }); }, 620);
  }
  /** La pregunta, la primera vez que la ve y solo mientras es lo que se ve: el dedo de luz toca el color de en medio, donde no hay nada escrito. La línea de abajo la pone la pregunta (scripts/puertas/pregunta.js). */
  function ensenaAEscoger() {
    clearTimeout(ensenaAEscoger.t); if (sabe('escoge') || QUIETO) return; var veces = 0, para = function () { clearTimeout(ensenaAEscoger.t); sinDedo(); }; if (!ensenaAEscoger.oye) { ensenaAEscoger.oye = true; addEventListener('pointerdown', para, { capture: true, passive: true }); }
    (function otraVuelta(ms) { ensenaAEscoger.t = setTimeout(function () { var b = document.querySelectorAll('#barraBloques button'), q = b[Math.floor(b.length / 2)], r = q && q.getBoundingClientRect(), e = r && r.width && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!e || !q.contains(e) || document.hidden) { if (++veces < 12) otraVuelta(900); return; } if (!ensenaAEscoger.dicho) { ensenaAEscoger.dicho = true; mide('guia', { paso: 'escoge' }); } toquecito(q, getComputedStyle(q).color, true); if (++veces < 15) otraVuelta(veces > 2 ? 9000 : 3800); }, ms); })(2300);
  }
  /** Pone el rollo en la pantalla, en la hoja n. Con x, y: se abre desde ahí. */
  function ponRollo(n, x, y, rx, ry) {
    var r = $.rollo, viene = x !== undefined && !QUIETO; r.classList.remove('lt-abre'); r.style.scrollBehavior = 'auto'; va(R.P[n]._tipo, r); mideRollo(n); R.abriendo = viene; if (R.antes !== n) llega(n, true); R.abriendo = false; r.style.scrollBehavior = '';
    if (viene) { r.style.setProperty('--x', x + 'px'); r.style.setProperty('--y', y + 'px'); r.style.setProperty('--rx', rx + 'px'); r.style.setProperty('--ry', ry + 'px'); void r.offsetWidth; r.classList.add('lt-abre'); setTimeout(function () { r.classList.remove('lt-abre'); }, 700); }
    $.mesa.classList.toggle('lt-fuera', !viene); if (viene) setTimeout(function () { if (E.vista !== 'mesa') $.mesa.classList.add('lt-fuera'); }, 640);
  }
  /** Se abrió, en la parte k. Un libro que ya era tuyo se abre en su página de papel, con la línea de esa parte; si no, en la primera página. */
  function abreEn(k, x, y, rx, ry) {
    var b = E.libro, otra = E.otra, l; if (E.abiertas.indexOf(k) < 0) E.abiertas.push(k); E.k = k; yaNacio(); R.movio = false; R.veces = 0; vacia(); l = agrega(b, k, { palabra: x === undefined || otra ? '' : pagina(b, k).palabra, linea: otra ? k : null }); gasta(l.c); ponRollo(otra ? l.fin : 0, x, y, rx, ry); setTimeout(cuida(function () { if (R.L[0] === l) sigue(); }), 720); suma(b); mide('hoja_abierta', { n: E.abiertas.length });
  }

  /* ---------- el primero es gratis, y uno cada lunes; los demás, para miembros (C1164, 2 de enero de 2027) ---------- */
  /* Todo pasa por puedeOtro. No se le cierra nunca: la liga que alguien mandó, un libro que ya es suyo, ni nada a quien ya paga. En la app de las tiendas no se cobra hasta que ella sepa cobrar (APP.cobra): ahí el pago va con la tienda.
     La puerta es la mesa de siempre, con el libro que sigue cerrado, lo que cuesta y dos salidas más: esperar al lunes, o decir que ya es miembro. */
  var COBRA = false, ENSAYO = (function () { try { if (ir.get('cobro')) sessionStorage.setItem('triggui_cobro', ir.get('cobro')); return sessionStorage.getItem('triggui_cobro') === 'si'; } catch (e) { return false; } })();
  /* En la app de las tiendas, el precio lo dice su tienda y ahí se paga: mientras no conteste, no hay puerta. Así nadie ve un botón que no abre. */
  var TIENDA = {};
  function cobra() { return EN.busca === undefined && (window.ReactNativeWebView ? !!(APP && APP.cobra && TIENDA.precio) : COBRA || ENSAYO); }
  function precio() { return TIENDA.precio ? TIENDA.precio.replace(/[.,]00(?=\D*$)/, '') : ingles() ? '$149 MXN' : '$149'; }
  function guardado(k) { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }
  /** Quien trae su clave (la de su Espiral: le llega al pagar), o acaba de pagar y su clave viene en camino. Si el servidor dice que esa clave ya no paga, deja de serlo. */
  function esMiembro() { var c = guardado('triggui_espiral_v1').c, m = guardado('triggui_miembro'); return (!!c && !(m.c === c && m.si === 0)) || Number(guardado('triggui_pase').hasta) > Date.now(); }
  function esteLunes() { var d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return hoy(d); }
  function libres() { return apunte('triggui_gratis' + suCasa()) === esteLunes() ? 0 : 1; }
  function puedeOtro(c) { return !cobra() || esMiembro() || !!mio(c) || E.liga === c || libres() > 0; }
  /** Abrió uno que no le mandaron y que no era suyo: es el de esta semana. */
  function gasta(c) { if (cobra() && !esMiembro() && !mio(c) && E.liga !== c) apunte('triggui_gratis' + suCasa(), esteLunes()); }
  function cerrado() { return html.classList.contains('lt-con-puerta'); }
  function ponPase(si) {
    clearTimeout(tPase); $.paseDice.style.minHeight = ''; $.paseDice.classList.remove('lt-contesta'); html.classList.toggle('lt-con-puerta', si); if (!si) return; var n = ((window.__TRIGGUI_DATA__ || {}).libros || []).filter(function (b) { return sirve(b) && !mio(clave(b)); }).length - 1;
    var t = !!TIENDA.precio, so = APP && APP.so; $.paseDice.textContent = di(t ? 'paseTienda' : 'paseDice', { n: Math.max(1, n), t: so === 'ios' ? 'App Store' : 'Google Play' }); $.paga.textContent = di('paga', { p: precio() }); $.espera.textContent = di('espera'); $.soy.textContent = di('soy');
    $.legal.hidden = !t; if (!t) return; $.restaura.textContent = di('restaura'); $.terminos.textContent = di('terminos'); $.privacidad.textContent = di('privacidad'); $.terminos.href = so === 'ios' ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' : 'https://triggui.com/' + (ingles() ? 'en/' : '') + 'privacy'; $.privacidad.href = 'https://triggui.com/' + (ingles() ? 'en/' : '') + 'privacy';
  }
  /** El libro que sigue, cerrado, en la mesa. */
  function aLaPuerta(b) { E.libro = b; E.k = 0; E.otra = false; E.abiertas = []; viste(); mesa(); }
  function paga() {
    mide('puerta_paga', { total: mios().length }); apunte('triggui_quiere' + suCasa(), clave(E.libro)); if (TIENDA.precio) { pagando(true); dile({ t: 'compra', k: kids() }); return; }
    location.href = 'https://triggui.com/api/pagar?a=app&de=' + (kids() ? 'kids' : 'adultos') + '-' + (ingles() ? 'en' : 'es');
  }
  /** Mientras la tienda contesta, el botón espera. Si no contesta nunca, a los noventa segundos vuelve. */
  var tPaga = 0; function pagando(si) { clearTimeout(tPaga); html.classList.toggle('lt-pagando', si); if (si) tPaga = setTimeout(function () { pagando(false); }, 90000); }
  /** Lo que dice la tienda del teléfono: cuánto cuesta, y si ya paga. Si no contestó, todo queda como estaba. Al comprar, el libro que esperaba se abre donde quiera. */
  function laTienda(x) {
    var p = guardado('triggui_pase'), paso = x.paso || '', antes = cobra(); TIENDA = { precio: String(x.precio || TIENDA.precio || ''), si: x.si }; if (paso) pagando(false);
    if (x.si === 1) { p.tienda = 1; p.hasta = Math.max(x.hasta || 0, Date.now()) + 4 * 864e5; guarda('triggui_pase', p); } else if (x.si === 0 && p.tienda) { delete p.tienda; p.hasta = 0; p.r = 0; guarda('triggui_pase', p); }   // cuatro días de más: lo que tarda un cobro que se atoró
    if (paso === 'comprada' && x.si) apunte('triggui_quiere' + suCasa(), ''); if (raiz && !raiz.hidden && E.vista === 'mesa' && E.libro && (cerrado() || (!antes && cobra() && E.abiertas.length === 0 && !M.tocado)) && cerrado() !== !puedeOtro(clave(E.libro))) mesa(); else if (raiz && cerrado()) ponPase(true);
    if (/^(comprada|restaurada)$/.test(paso) && x.si) avisa(di('yaEres')); else if (paso === 'pendiente') avisa(di('pendiente')); else if (paso === 'error') avisa(di('noSePudo')); else if (paso === 'restaurada') avisa(di('sinCompra'));
  }
  function espera() { mide('puerta_espera', { total: mios().length }); cierra(); }
  function soyMiembro() { mide('puerta_soy', { total: mios().length }); location.href = '/espiral/?' + (kids() ? 'de=kids&' : '') + 'utm_source=app&utm_medium=puerta&utm_campaign=espiral_miembro'; }
  function guarda(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /** Pagó y ya está de regreso, con su libro abierto: se le dice en una línea. */
  function avisaPago() { vuelve = ''; var x = guardado('triggui_pase'); delete x.nuevo; guarda('triggui_pase', x); apunte('triggui_quiere' + suCasa(), ''); mide('puerta_abierta', { total: mios().length }); setTimeout(cuida(function () { if (!raiz.hidden) avisa(di('yaEres')); }), 900); }
  /** Quién paga, sin preguntarle nada: se revisa una vez por semana, con la sesión con la que pagó en este teléfono o con la clave de su Espiral. Si no hay internet, o falla algo nuestro, todo queda como estaba: a quien paga no se le
   *  cierra por una falla. Quien acaba de pagar por primera vez recibe aquí mismo la clave de su Espiral; a quien ya tenía una, le llega solo a su correo. */
  function revisaMiembro() {
    var p = guardado('triggui_pase'), c = guardado('triggui_espiral_v1').c, m = guardado('triggui_miembro'), ya = Date.now(), SEMANA = 7 * 864e5, q = p.s && !(p.v && ya - (p.r || 0) < SEMANA) ? { s: p.s } : c && !(m.c === c && ya - (m.t || 0) < SEMANA) ? { k: c } : null;
    if (EN.busca !== undefined || (!p.s && !cobra()) || !q || navigator.onLine === false) return;
    fetch('https://triggui.com/api/pase', { method: 'POST', body: JSON.stringify(q) }).then(function (r) { return r.ok ? r.json() : null; }).then(cuida(function (r) {
      if (!r) return; if (q.k) { if (r.ok) guarda('triggui_miembro', { c: c, si: r.miembro ? 1 : 0, t: ya }); return; }
      if (!r.ok) { if (r.error === 'sin_pago' && !p.v) { try { localStorage.removeItem('triggui_pase'); } catch (e) {} } return; }
      if (!p.v && !p.c) try { gtag('event', 'purchase', { transaction_id: p.s.slice(-16), value: r.valor, currency: 'MXN', items: [{ item_id: 'completo', item_name: 'Triggui Completo', price: r.valor, quantity: 1 }], de: 'app' }); } catch (e) {}
      delete p.nuevo; p.v = 1; p.r = typeof r.miembro === 'boolean' ? ya : 0; p.hasta = r.miembro === false ? 0 : ya + 40 * 864e5; guarda('triggui_pase', p);   // sin respuesta de la hoja todavía: se vuelve a preguntar la próxima vez que abra
      if (r.c) { guarda('triggui_espiral_v1', { c: r.c }); guarda('triggui_miembro', { c: r.c, si: 1, t: ya }); }
    }), function () {});
  }
  /** Regresó de poner su clave, o de pagar: si ya puede, el libro que esperaba se abre donde quiera. */
  function yaPuede() { if (raiz && !raiz.hidden && E.vista === 'mesa' && cerrado() && puedeOtro(clave(E.libro))) mesa(); }

  /* ---------- quererlo y mandarlo ---------- */
  function compra() {
    var suya = EN.compra && EN.compra(); if (suya) return suya;
    var t = window.TrigguiTiendas, b = E.libro, lugar = kids() ? 'ninos' : 'app', c = b.tienda_compra || {}, u; if (t) return t.comprar(b, ingles() ? 'en' : 'es', t.enMexico(), lugar, clave(b));
    u = /^https:\/\/(casadelibro\.com\.mx|www\.gandhi\.com\.mx)\//.test(String(c.url || '')) ? String(c.url).split('?')[0].split('#')[0] : 'https://www.gandhi.com.mx/?query=' + encodeURIComponent(b.titulo);   // sin /tiendas.js: la tienda del libro o la búsqueda
    return { url: u + (u.indexOf('?') < 0 ? '?' : '&') + 'utm_source=triggui&utm_medium=referral&utm_campaign=comprar&utm_content=' + encodeURIComponent(clave(b)) + '&utm_term=' + lugar, tienda: /gandhi/.test(u) ? 'gandhi' : 'casadelibro' };
  }
  function ligaDeCompra(q) { q = q || R.P[(R.L[0] || {}).fin]; if (!E.libro || !q || !q._quiero) return; var c = compra(); q._quiero.href = c.url; q._quiero.setAttribute('data-tienda', c.tienda || ''); }
  /** La liga que se manda: en WhatsApp enseña la primera página, con el color de la tuya; al tocarla, cae ahí. No dice qué libro es. */
  function liga() { return 'https://triggui.com/' + (ingles() ? 'en/' : '') + (kids() ? 'kids/' : '') + 'l/' + clave(E.libro) + '/' + (E.k + 1); }
  function manda() {
    var u = liga(), t = di('mensaje');
    if (navigator.share) { navigator.share({ text: t, url: u }).then(function () { mide('hoja_mandada', { medio: 'sistema' }); }, function (e) { if (!e || e.name !== 'AbortError') sobre(u, t); }); return; }
    sobre(u, t);
  }
  function sobre(u, t) {
    var h = cuenta(E.libro), l = { b: E.libro, palabra: '' }, o = orden(E.libro.colores, E.k, h.p.length), i, x; $.asi.textContent = di('asi'); $.estampa.textContent = ''; for (i = h.p.length - 1; i >= 0; i--) { x = deCuento(l, h, i, o); x.style.zIndex = 9 - i; if (i) x.textContent = ''; $.estampa.append(x); }
    $.mensaje.textContent = t; $.alTocar.textContent = di('alTocar'); $.whatsapp.textContent = di('whatsapp'); $.copiar.textContent = di('copiar'); $.luego.textContent = di('luego'); $.sobre.setAttribute('aria-label', di('mandar'));
    // En la app de las tiendas, WhatsApp no se puede abrir desde aquí: su contenedor contestaría «Sin conexión». Ahí se copia la liga y se pega donde sea.
    var instalada = !!window.ReactNativeWebView; $.whatsapp.hidden = instalada; $.copiar.classList.toggle('lt-si', instalada); $.copiar.parentNode.classList.toggle('lt-solo', instalada);
    x = encodeURIComponent(t + ' ' + u); $.whatsapp.href = /iPhone|iPad|Android/i.test(navigator.userAgent) ? 'https://wa.me/?text=' + x : 'https://web.whatsapp.com/send?text=' + x; $.copiar.setAttribute('data-liga', t + ' ' + u);
    $.sobre.hidden = false; void $.sobre.offsetWidth; corta($.estampa.lastChild.querySelector('.lt-p-l')); $.sobre.classList.remove('lt-fuera'); html.classList.add('lt-sobrepuesto'); barra(); (instalada ? $.copiar : $.whatsapp).focus({ preventScroll: true });
  }
  function cierraSobre() { $.sobre.classList.add('lt-fuera'); html.classList.remove('lt-sobrepuesto'); barra(); setTimeout(function () { $.sobre.hidden = true; }, 420); $.rollo.focus({ preventScroll: true }); }
  function copia(t) {
    var bien = function () { cierraSobre(); avisa(di('copiado')); mide('hoja_mandada', { medio: 'copiar' }); }, viejo = function () { var a = document.createElement('textarea'), ok = false; a.value = t; a.style.cssText = 'position:fixed;opacity:0'; raiz.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); if (ok) bien(); else { $.alTocar.textContent = t; $.alTocar.style.userSelect = 'all'; avisa(di('noCopio')); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(bien, viejo); else viejo();
  }

  /* ---------- 4 · tu librero ---------- */
  function repisas(cae) {
    var a = mios(), libre = Math.min(680, innerWidth - 42) - 16, porFila = Math.max(4, Math.floor((libre + 5) / 47)), filas = [], h = '', i, en = ingles();
    for (i = 0; i < a.length; i += porFila) filas.unshift(a.slice(i, i + porFila)); if (!filas.length) filas.push([]);
    filas.forEach(function (f, n) {
      h += '<div class="lt-repisa">' + f.map(function (x) {
        var t = (en && x.e) || x.t, c = L.rgb(x.k[2]), claro = contra(c, [255, 255, 255]) < 4.5 && contra(c, [17, 17, 17]) >= 4.5, cayo = cae.indexOf(x.c), tag = 'button type="button" data-libro="' + esc(x.c) + '" aria-label="' + esc(di('abrirlo', { t: t })) + (x.g ? '. ' + di('suyo') : '') + '"';
        return '<' + tag + ' class="lt-lomo' + (cayo >= 0 ? ' lt-cae' : '') + (x.g ? ' lt-suyo' : '') + '" style="--tras:' + Math.max(0, cayo) * 180 + 'ms;--alto:' + Math.round(78 + alto(x.c) * 20) + '%;--c:' + x.k[2] + ';--u:' + x.k[0] + ';--v:' + x.k[1] + ';--k:' + (claro ? '#111' : '#fff') + ';--z:' + (t.length > 34 ? 10.5 : t.length > 20 ? 11.5 : 13) + 'px"><span>' + esc(t.split(/:\s/)[0]) + '</span></button>';
      }).join(''); if (n === 0) for (i = f.length; i < Math.min(porFila, Math.max(6, f.length + 1)); i++) h += '<i class="lt-hueco" aria-hidden="true" style="--alto:' + Math.round(74 + alto('h' + i) * 20) + '%;opacity:' + Math.max(.25, .9 - (i - f.length) * .15).toFixed(2) + '"></i>';
      h += '</div>';
    });
    $.repisas.innerHTML = h;
    // Un título largo se hace más chico para caber en su lomo; si ni así cabe, se corta
    var s = [].slice.call($.repisas.querySelectorAll('.lt-lomo span')), m = s.map(function (x) { var g = document.createRange(), l = x.parentNode; g.selectNodeContents(x); return [g.getBoundingClientRect().height, l.classList.contains('lt-suyo') ? x.clientHeight : l.clientHeight * .8, parseFloat(getComputedStyle(x).fontSize)]; });
    s.forEach(function (x, i) { if (m[i][1] && m[i][0] > m[i][1] - .5) x.style.fontSize = Math.max(9.5, Math.floor(m[i][2] * (m[i][1] - 1) / m[i][0] * 10) / 10) + 'px'; });
  }
  /* 🌍 El contador de todos (C1086, la regla de Badir del 28 de diciembre de 2026, 19:13): cuenta cada toque que abre un libro, aquí, en el WhatsApp, en el correo o en la página de un libro; uno por persona y por día
     aunque le toque tres veces. Empieza en 661, los que contó Analytics hasta ese día. El total de la API no se borra, pero trae de más: hasta el 22 de diciembre sumaba uno cada vez que alguien abría la app, y la noche del 31 al 1 de enero
     se le colaron 239 de nuestras propias pruebas. Lo de verdad, el 1 de enero de 2027: 774 libros cuando la API decía 17,162. De ahí sigue. */
  function deTodos(t) { return typeof t === 'number' && t >= 17162 ? t - 17162 + 774 : null; }
  /** Si este libro todavía no cuenta hoy en este aparato; de paso, lo apunta. */
  function deHoy(b) {
    try { var d = new Date().toLocaleDateString('en-CA'), v = JSON.parse(localStorage.getItem('triggui_abiertos_hoy') || 'null'), l = v && v.d === d && Array.isArray(v.l) ? v.l : [], c = clave(b); if (l.indexOf(c) >= 0) return false; localStorage.setItem('triggui_abiertos_hoy', JSON.stringify({ d: d, l: l.concat(c).slice(-60) })); } catch (e) {} return true;
  }
  /** Se abrió un libro: cuenta. Un robot no abre libros. */
  function suma(b) {
    if (navigator.webdriver || !deHoy(b)) return;
    try { fetch('https://triggui-api.vercel.app/api/increment', { cache: 'no-store', keepalive: true }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (!d || typeof d.total !== 'number') return; localStorage.setItem('triggui_global_total_cached', JSON.stringify(d.total)); updateBadge(); }).catch(function () {}); } catch (e) {}
  }
  /* ---------- 📱 la app de las tiendas, de la 1.1 en adelante (C1141) ---------- */
  /* Esa app pone window.__trigguiApp = { v, so, permiso } antes de que empiece la página, y contesta con TrigguiApp.llega({…}). `permiso` es lo que dice el teléfono: «falta», no se ha preguntado; «si»; «no». Las de antes no lo traen, y ahí
     nada de esto existe. Lo que la persona decidió vive en su aparato (triggui_avisos, «si» o «no»). Su código: rama tiendas-1.1, mobile/App.js. */
  var APP = null;
  function dile(x) { try { window.ReactNativeWebView.postMessage(JSON.stringify(x)); } catch (e) {} }
  /** La primera pantalla ya está dibujada: la presentación de la app se quita. */
  function yaSeVe() { if (APP) requestAnimationFrame(function () { requestAnimationFrame(function () { conLetra(function () { var r = suRaya(); dile(r ? { t: 'lista', raya: r } : { t: 'lista' }); }); }); }); }
  /* El subrayado con que abre la app no se va: llega. Si la pantalla tiene el suyo (la palabra de la pregunta; la primera vez, la línea de luz que se vuelve libro), la página le dice dónde, el de la app viaja hasta ahí, y al llegar
     la página lo recibe en su lugar. Solo en las apps que saben (__trigguiApp.raya); si la app no contesta, a los cuatro segundos la página dibuja el suyo, como siempre. */
  function conLetra(f) { var ya = 0, va = function () { if (!ya++) f(); }; setTimeout(va, 320); try { document.fonts.ready.then(va); } catch (e) { va(); } }   // medido con su letra, no con la de mientras
  var RAYA = null;
  function suRaya() {
    try {
      if (!APP || !APP.raya || QUIETO || RAYA) return null;
      if (html.classList.contains('lt-aguarda')) { var m = M.m = medida(); if (!m) return null; RAYA = 'nace'; return { x: m.cx - m.W * .42, y: m.y0 + m.h / 2, w: m.W * .84, nace: 1 }; }
      var o = $id('barraMagicaOverlay'), a = o && o.classList.contains('visible') && !kids() && (!raiz || raiz.hidden) ? o.querySelectorAll('#barraQuestion .tr-a') : [], q = a.length === 1 && a[0].getClientRects(), c; if (!q || q.length !== 1 || q[0].width < 20 || q[0].bottom > innerHeight) return null;
      c = (getComputedStyle(a[0]).getPropertyValue('--tr-c') || '').trim(); if (!/^#[0-9a-f]{6}$/i.test(c)) return null; RAYA = a[0]; RAYA.style.animation = 'none'; RAYA.style.backgroundSize = '0 1px'; setTimeout(function () { llegaLaRaya(0); }, 4000);
      return { x: q[0].left + q[0].width * .08, y: q[0].bottom - .5, w: q[0].width * .84, c: c };
    } catch (e) { return null; }
  }
  /** La primera pintura de la app la anuncia la pregunta (index.html). Si encima ya hay un libro o la bienvenida, lo anuncia esa pantalla cuando está completa (yaSeVe); y si no llegara a hacerlo, a los tres segundos y medio se anuncia igual. */
  window.__trigguiRaya = function (f) { if (raiz && !raiz.hidden) setTimeout(function () { f(null); }, 3500); else conLetra(function () { f(suRaya()); }); };
  /** La app dice que su subrayado ya salió para acá, y en cuántos milisegundos llega. */
  function llegaLaRaya(ms) {
    var r = RAYA; if (!r || r === 'ya') return; RAYA = 'ya'; if (r === 'nace') { naceYa(ms); return; }
    setTimeout(function () { r.style.transition = ms ? 'none' : 'background-size .6s cubic-bezier(.19,1,.22,1)'; r.style.backgroundSize = '84% 1px'; }, ms);
  }
  /** Lo que se apunta en su teléfono, y se lee. No sale de ahí. */
  function apunte(k, v) { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lista(k) { try { var l = JSON.parse(apunte(k) || '[]'); return Array.isArray(l) ? l.filter(Array.isArray) : []; } catch (e) { return []; } }
  /** Los avisos de adultos y los de Kids se piden, se ponen y se quitan aparte: quien pidió los suyos no los pierde por abrir un cuento. */
  function suCasa() { return kids() ? '_kids' : ''; }
  function decidio(v) { return apunte('triggui_avisos' + suCasa(), v); }
  function puedeAvisar() { return !!APP && APP.permiso !== 'no' && !decidio(); }
  /** A qué hora le llega: a la que pidió «Que me llegue»; si eran horas de dormir, temprano; y los cuentos de Kids, antes de dormir. Con los días se aprende la suya: si casi siempre abre Triggui a la misma hora, a esa. */
  var DE_DIA = [420, 1290];
  function minutos() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function elDia(q) { var d = q || new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); }
  /** Una por día, la primera. Cuando lo trajo el aviso no cuenta: diría la hora del aviso. */
  function apuntaLaHora() { if (viene === 'aviso') return; var k = 'triggui_horas' + suCasa(), l = lista(k); if (l.length && l[l.length - 1][0] === elDia()) return; l.push([elDia(), minutos()]); apunte(k, JSON.stringify(l.slice(-9))); }
  function laHora() {
    var l = lista('triggui_horas' + suCasa()).map(function (x) { return Number(x[1]) || 0; }).sort(function (a, b) { return a - b; }), m = l[Math.floor(l.length / 2)], pidio = Number(apunte('triggui_hora')) || 0;
    if (l.length >= 4 && l.filter(function (x) { return Math.abs(x - m) <= 75; }).length >= l.length * .7) return m < 300 ? DE_DIA[1] : Math.max(DE_DIA[0], Math.min(DE_DIA[1], m));   // a quien abre de madrugada no se le despierta: le llega en la noche
    return kids() ? 1166 : pidio >= DE_DIA[0] && pidio <= DE_DIA[1] ? pidio : 476;
  }
  /** Qué días: lunes y jueves, cuando Triggui abre libro en todos lados. Nunca hoy: hoy ya entró. Si entra, cada lunes y cada jueves, porque se ponen otra vez cada que abre; si no, cada vez más espaciados (el que sigue, el 2, el 3, el 5, el 8, el 13
   *  y el 21: unas diez semanas), y luego se calla: ofrece y suelta. */
  var TURNOS = [1, 2, 3, 5, 8, 13, 21], LAMINA = {};
  function elTurno(n) { var d = new Date(); d.setHours(12, 0, 0, 0); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() === 1 || d.getDay() === 4) n--; } return d; }
  /** Cuál turno es, contados desde siempre: uno por cada lunes y cada jueves. */
  function cualTurno(q) { var d = elDia(q); return Math.floor(d / 7) * 2 + (d % 7 >= 4 ? 1 : 0); }   // el día 0 fue jueves
  function queDia() { return elTurno(1).getDay() === 4 ? 1 : 0; }
  /** Lo que va en cada aviso: la primera página de un libro que no ha abierto.
   *   · Lunes: de los que mejor empiezan (los del WhatsApp del lunes), en un orden que es suyo; nadie lo adivina, y ponerlos otra vez no cambia el que sigue.
   *   · Jueves: el mismo que sale ese día en todos los canales (scripts/hojas/jueves.txt). El más cercano puede ser otro: uno que le encantó, al mes; o el que acaba de llegar.
   *  Tampoco empiezan siempre igual (comoEmpieza). Llevan sus otras páginas: con ellas, la app le pone adentro la segunda (y en Android, todas). */
  function susAvisos() {
    var k = kids(), en = ingles(), hora = laHora(), formas = di('formas').split('|'), mia = Number(apunte('triggui_semilla')) || 0, turnos = TURNOS.map(function (n) { var q = elTurno(n); q.setHours(0, hora, 0, 0); return q; }), uno = Number(apunte('triggui_uno' + suCasa())) || 0;
    if (!mia) apunte('triggui_semilla', String(mia = 1 + Math.floor(Math.random() * 1e6))); if (!uno) apunte('triggui_uno' + suCasa(), String(uno = cualTurno(turnos[0])));
    return Promise.all([fetch('/lunes/paginas.json').then(function (r) { return r.json(); }), fichas()]).then(function (r) {
      var F = r[1], todos = Object.keys(F), ya = {}, estan = {}, puso = {}, n = ((window.__TRIGGUI_DATA__ || {}).libros || []).map(function (b) { estan[clave(b)] = 1; }).length, pas = function (c) { var f = F[c], p = f && (en ? f.P : f.p); return p && p[0] ? p : null; };
      mios().forEach(function (x) { ya[x.c] = 1; }); LAMINA = {};
      var sirve = function (c) { return !!c && !puso[c] && !!pas(c) && (n < 30 || !!estan[c]); }, suyo = function (l) { return l.filter(function (c) { return !ya[c]; }).map(function (c) { return [alto(mia + c), c]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); };
      var mejores = (r[0][k ? 'kids' : 'adultos'] || []), fila = suyo(mejores).concat(suyo(todos.filter(function (c) { return !F[c].x && mejores.indexOf(c) < 0; }))), llegaron = recienLlegados(todos).filter(function (c) { return !ya[c]; }), primero = true, antes = -1;
      return turnos.map(function (q) {
        var jueves = q.getDay() === 4, que = jueves ? 'jueves' : 'lunes', c = '', f, p, v;
        if (jueves && primero) { primero = false; if ((c = elQueRegresa(q, sirve))) que = 'regreso'; else if (alto(mia + 'n' + cualTurno(q)) < .5 && (c = llegaron.filter(sirve)[0])) que = 'nuevo'; }
        if (!c && jueves && !k) { c = (r[0].jueves || {})[hoy(q)]; if (ya[c] || !sirve(c)) c = ''; }
        if (!c) c = fila.filter(sirve)[0]; if (!c) return null; puso[c] = 1; f = F[c]; p = pas(c); v = (en && f.en) || f; var w = comoEmpieza(cualTurno(q), uno, mia); if (w === antes) w = (w + 1) % 3; antes = que === 'regreso' || que === 'nuevo' ? -1 : w;
        return { t: que === 'regreso' || que === 'nuevo' ? di(que) : formas[w], x: liso(p[0]), u: '/' + (k ? 'kids/' : '') + '?libro=' + c + '&hoja=1&de=aviso&lang=' + (en ? 'en' : 'es') + '&utm_source=app&utm_medium=aviso&utm_campaign=' + que, d: q.getTime(), c: (v.c || [])[0] || '',
          i: en ? 'en' : 'es', p: p.map(liso), b: en ? f.T || f.t : f.t, a: f.a || '', g: APP && APP.laminas ? susLaminas(c, f, p.length) : [] };
      }).filter(Boolean);
    });
  }
  function liso(t) { return String(t).replace(/\*/g, '').replace(/\s+/g, ' ').trim(); }
  /** Cuál de las tres maneras de empezar le toca a ese turno. La primera vez, siempre «Te abrí un libro.»; de ahí, sin repetir la del turno anterior y sin una vuelta que se pueda adivinar. */
  function comoEmpieza(t, uno, mia) { for (var f = 0, i = uno + 1; i <= t && i < uno + 1200; i++) f = (f + 1 + (alto(mia + 'f' + i) < .5 ? 0 : 1)) % 3; return f; }
  /** Los que entraron a Triggui desde la última vez que vino: son nuevos una semana. La primera vez que viene, ninguno: todos le son nuevos. Van primero los que llegaron al último. */
  function recienLlegados(todos) {
    var k = 'triggui_conoce' + suCasa(), antes, ahora = {}, d = elDia(); try { antes = JSON.parse(apunte(k) || 'null'); } catch (e) {}
    todos.forEach(function (c) { ahora[c] = antes ? (c in antes ? antes[c] : d) : 0; }); apunte(k, JSON.stringify(ahora)); return todos.filter(function (c) { return ahora[c] && d - ahora[c] <= 7; });
  }
  /** Uno que le encantó regresa como al mes: una sola vez cada uno, y cuando mucho uno por mes. Ya puesto, no se cambia cada que entra; si ese jueves entró por su cuenta, se pasa al que sigue. */
  function elQueRegresa(q, sirve) {
    var k = 'triggui_regreso' + suCasa(), l = lista(k), u = l[l.length - 1], t = q.getTime(), edad = function (x) { return (t - new Date(x.d + 'T12:00:00').getTime()) / 864e5; }, x;
    if (u && u[1] > Date.now()) { x = mio(u[0]); if (x && x.g && sirve(u[0])) { u[1] = t; apunte(k, JSON.stringify(l)); return u[0]; } l.pop(); u = l[l.length - 1]; }
    if (u && t - u[1] < 27 * 864e5) return '';
    x = mios().filter(function (y) { return y.g && edad(y) >= 27 && !l.some(function (z) { return z[0] === y.c; }) && sirve(y.c); }).sort(function (a, b) { return Math.abs(edad(a) - 30) - Math.abs(edad(b) - 30); })[0];
    if (!x) return ''; l.push([x.c, t]); apunte(k, JSON.stringify(l.slice(-80))); return x.c;
  }
  /** Los nombres de sus láminas. En iPhone, la segunda página: la primera ya va escrita. En Android, el sello, cada página y la portada, en ese orden. Si cambia el texto, cambia el nombre y se pinta otra vez. */
  function susLaminas(c, f, n) {
    var en = ingles(), va = (en && f.en) || f, o = [1], h = 0, i, sal = JSON.stringify([en ? f.P : f.p, f.d, va.c, va.i, 1]); if (APP.so === 'android') { for (o = ['s'], i = 0; i < n; i++) o.push(i); o.push(va.i ? 'z' : ''); }
    for (i = 0; i < sal.length; i++) h = (h * 31 + sal.charCodeAt(i)) >>> 0;
    return o.map(function (x) { if (x === '') return ''; var m = (kids() ? 'kids.' : '') + c + '.' + (en ? 'en' : 'es') + '.' + h.toString(36) + '.' + x; LAMINA[m] = [f, x]; return m; });
  }
  /** La app dice cuáles no tiene; se pintan de una en una, mientras nadie toca la pantalla, y se le mandan. Al final vuelve a poner los avisos, ya con ellas. */
  function pintaLaminas(faltan) {
    faltan = (faltan || []).filter(function (m) { return LAMINA[m]; }); if (!faltan.length || pintaLaminas.va) return; pintaLaminas.va = true;
    var A, toco = 0, dedo = function () { toco = Date.now(); }, oye = ['touchstart', 'touchmove', 'scroll'], acaba = function () { pintaLaminas.va = false; oye.forEach(function (e) { removeEventListener(e, dedo, true); }); dile({ t: 'laminas' }); },
      sigue = function () { setTimeout(otraLamina, 120); }, manda = function (m, c, q) { if (!c) { sigue(); return; } c.toBlob(function (b) { var l = new FileReader(); l.onload = function () { dile({ t: 'lamina', n: m, i: String(l.result).split(',')[1] || '' }); sigue(); }; l.onerror = sigue; if (b) l.readAsDataURL(b); else sigue(); }, 'image/jpeg', q || .86); };
    function otraLamina() {
      if (!faltan.length) { acaba(); return; } if (Date.now() - toco < 1400) { setTimeout(otraLamina, 500); return; }   // está pasando páginas: que pase las suyas
      var m = faltan.shift(), f = LAMINA[m][0], x = LAMINA[m][1], en = ingles(), va = (en && f.en) || f, p = en ? f.P : f.p, o = orden(va.c, 0, p.length), img,
        de = function (i) { var c = acomoda(va.c[o[i]], true); return { f: c[0], t: c[1], sig: i < p.length - 1 ? acomoda(va.c[o[i + 1]], true)[0] : '#F8F3E8', d: sinColor(f.d[i % f.d.length]), x: p[i], n: i + 1, kids: kids() }; };
      try {
        if (x !== 'z') A.letras((p[x] || p[0]) + f.d.join('')).then(function () { if (x === 's') manda(m, A.sello(de(0)), .9); else manda(m, A.pagina(de(x), APP.so === 'android')); }).catch(sigue);
        else { img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async'; img.onload = function () { try { manda(m, A.portada({ f: '#F8F3E8', t: '#111111', kids: kids() }, img)); } catch (e) { sigue(); } }; img.onerror = sigue; img.src = /^https?:/.test(va.i) ? va.i : '/portadas/' + va.i; }
      } catch (e) { sigue(); }
    }
    oye.forEach(function (e) { addEventListener(e, dedo, { capture: true, passive: true }); });
    var g = el('script'); g.src = '/libro/aviso.js'; g.onload = function () { A = window.TrigguiLamina({ L: L, hex: hex, tam: medidaDe }); otraLamina(); }; g.onerror = function () { pintaLaminas.va = false; }; document.head.append(g);
  }
  /** «Que me llegue», en la app: el teléfono pregunta, y contesta en contesta(). */
  function pideAvisos() {
    if (APP.pidio) return; APP.pidio = true; var m = minutos(), deDia = m >= DE_DIA[0] && m <= DE_DIA[1]; if (!kids()) apunte('triggui_hora', String(m)); apunte('triggui_horas' + suCasa(), '[]'); APP.aEstaHora = !kids() && deDia;   // lo que se le promete es a esta hora: lo de antes se olvida
    mide('quiere_el_lunes', { total: mios().length, por: 'aviso' }); susAvisos().then(function (l) { dile({ t: 'avisame', l: l, k: kids() }); }).catch(function () { APP.pidio = false; });
  }
  function contesta(x) {
    if (x && x.tienda) laTienda(x.tienda); if (x && typeof x.raya === 'number') llegaLaRaya(x.raya); if (x && Array.isArray(x.faltan)) setTimeout(function () { pintaLaminas(x.faltan); }, 1200); if (!x || !x.permiso) return; var pidio = APP.pidio; APP.pidio = false; APP.permiso = x.permiso; if (!pidio) return;
    if (x.permiso === 'si') { decidio('si'); avisa(di(APP.aEstaHora ? 'avisoHora' : 'avisoListo', { d: di('dias').split('|')[queDia()] })); mide('aviso_prendido', { total: mios().length }); } if (raiz && E.vista === 'librero') librero([]);
  }
  function callaAvisos() { decidio('no'); dile({ t: 'calla', k: kids() }); avisa(di('sinAvisos')); mide('aviso_apagado'); librero([]); }
  /** Cerró su quinto libro y guardó alguno: buen momento para la pregunta de la tienda. Se pide una vez, y la tienda decide si la enseña. */
  function resena() { try { if (!APP || mios().length < 5 || !mios().some(function (x) { return x.g; }) || localStorage.getItem('triggui_resena')) return; localStorage.setItem('triggui_resena', '1'); setTimeout(function () { dile({ t: 'resena' }); }, 2600); } catch (e) {} }
  /** El botón de regresar de Android cierra lo que esté abierto, de arriba a abajo. Si no hay nada que cerrar, contesta que no, y la app hace lo suyo. */
  function regresa() {
    var o = $id('barraMagicaOverlay'); if (!raiz || raiz.hidden || (o && o.classList.contains('visible') && !raiz.classList.contains('lt-encima'))) return false;
    if ($.cine && !$.cine.hidden) cierraCine(); else if (!$.sobre.hidden) cierraSobre(); else if (conTarjeta() && window.closeCard) window.closeCard(); else if (E.nuevos.length) cierra(); else aLaPregunta(); return true;
  }
  /** Vive en la app. Casi siempre se sabe antes de empezar; en un teléfono sin actualizar la app lo dice tantito después, y entonces llama aquí.
   *  Cada vez que se abre, sus avisos se ponen otra vez: sin los que ya leyó y en el idioma en que está. */
  function esLaApp() {
    if (APP || !window.__trigguiApp) return; APP = window.__trigguiApp; window.TrigguiApp = { llega: cuida(contesta), atras: function () { try { return regresa(); } catch (e) { return false; } } };
    if (EN.busca === undefined) apuntaLaHora(); if (APP.permiso === 'si' && decidio() === 'si' && EN.busca === undefined) setTimeout(function () { susAvisos().then(function (l) { dile({ t: 'lunes', l: l, k: kids() }); }).catch(function () {}); }, 6000);
    if (raiz && E.vista === 'librero') librero([]);
  }
  window.__trigguiEsLaApp = cuida(esLaApp); esLaApp();
  /** Quien llega de un video, del sitio o de un amigo todavía no recibe nada: al cerrar el libro, una línea y un botón, en el lugar de los que había. Si no lo toca en tres veces, no se le vuelve a decir (E1).
   *  En la app de las tiendas de antes de la 1.1, nunca; en las de ahora, lo que se ofrece es el aviso del lunes. Ni a quien llegó de su correo o su WhatsApp del lunes, ni a quien ya tiene su clave. A quien le escribió al robot por primera vez (utm_content=quiero), sí: todavía no recibe nada. */
  function ofrece(cierra) {
    if ((window.ReactNativeWebView && !puedeAvisar()) || EN.busca !== undefined || (/^(whatsapp|correo|aviso)$/.test(E.de) && ir.get('utm_content') !== 'quiero') || raiz.classList.contains('lt-encima') || !mios().length) return false;
    try { if (localStorage.getItem('triggui_ya_pidio') || (JSON.parse(localStorage.getItem('triggui_espiral_v1') || 'null') || {}).c) return false; var q = 'triggui_le_ofreci' + (APP ? suCasa() : ''), v = Number(localStorage.getItem(q)) || 0; if (cierra) localStorage.setItem(q, String(++v)); return v > 0 && v <= 3; } catch (e) { return false; }
  }
  /** A quien llegó por un mensaje (de LinkedIn, o la respuesta de Instagram y Facebook: utm_medium=mensaje) ya se le dijo que es por WhatsApp: se le abre ahí, sin pedirle nombre ni correo (C1124). */
  function queMeLlegue() { if (APP) { pideAvisos(); return; } try { localStorage.setItem('triggui_ya_pidio', '1'); } catch (e) {} var mensaje = !kids() && ir.get('utm_medium') === 'mensaje'; mide('quiere_el_lunes', { total: mios().length, por: mensaje ? 'whatsapp' : 'sitio' }); location.href = 'https://triggui.com/' + (ingles() ? 'en/' : '') + (kids() ? 'kids/' : '') + (mensaje ? 'whatsapp' : '?utm_source=app&utm_medium=librero&utm_campaign=lunes#form'); }
  /** Lo último que se lee, y lo que se queda prendido: que vaya por uno de papel. La primera vez, lo de siempre; de ahí, una cada día, sin repetir la de ayer. A veces habla del olor, que aquí no hay: la mano y la nariz ya se acuerdan solas. */
  function suPapel() { var l = di('papel').split('|'), v = apunte('triggui_papel').split('|'), i = Number(v[1]) || 0; if (v[0] !== hoy()) { i = mios().length < 2 ? 0 : v[0] ? (i + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length : 1 + Math.floor(Math.random() * (l.length - 1)); if (mios().length) apunte('triggui_papel', hoy() + '|' + i); } return l[i] || l[0]; }
  function librero(cae) {
    var n = mios().length, g = null, o = ofrece(cae.length > 0); try { g = deTodos(getLocal('global_total_cached', null)); } catch (e) {} $.titLibrero.textContent = di('librero'); $.cuantos.textContent = n ? (n === 1 ? di('uno') + '\n' : di('varios', { n: n }) + ' ') + di(cobra() && !esMiembro() ? (libres() ? 'quedaUno' : 'lunesOtro') : o || (APP && decidio() === 'si') ? (APP && queDia() ? 'juevesOtro' : 'lunesOtro') : /^(whatsapp|correo|aviso)$/.test(E.de) ? 'lunes' : 'manana') : di('ninguno'); $.papel.textContent = suPapel(); $.otro.textContent = di('otro'); $.espiral.textContent = o ? di('llegue') : '🌀 ' + di('espiral'); $.espiral._va = o ? 'lunes' : '';
    $.juntos.textContent = typeof g === 'number' && g > 0 ? di('juntos', { n: g.toLocaleString(ingles() ? 'en-US' : 'es-MX') }) : ''; $.atras.setAttribute('aria-label', di('volver')); $.otro.hidden = !E.libro || raiz.classList.contains('lt-encima'); var suya = o || $.otro.hidden || pieza() === 'espiral'; $.espiral.classList.toggle('lt-si', suya); $.otro.classList.toggle('lt-si', !suya); repisas(cae);   // en la semana de tu Espiral, ella va primero
    var f = !kids() && !window.ReactNativeWebView && ir.get('utm_source') === 'firma', deCasa = raiz.classList.contains('lt-encima'), q = !APP || APP.permiso === 'no' ? '' : decidio() === 'si' && (E.de === 'aviso' || deCasa) ? 'yaNoAvises' : decidio() === 'no' && deCasa ? 'avisaOtra' : ''; $.firma.hidden = !f && !q; $.firma._aviso = q; if (q) { $.firma.textContent = di(q); $.firma.href = '#'; } if (f) { $.firma.textContent = di('firma'); $.firma.href = 'https://triggui.com/' + (ingles() ? 'en/signature/' : 'firma/') + '?utm_source=app&utm_medium=librero&utm_campaign=firma'; }   // a quien llegó por el libro de una firma de correo: también es para la suya (C1123)
  }
  /** Se cierra el libro: los que salieron en esta sentada caen en su lugar, uno por uno. */
  function cierra() { var cae = E.nuevos; E.nuevos = []; sinAviso(); try { if (window.__vinilo) window.__vinilo.apaga(); } catch (e) {} librero(cae); $.librero.scrollTop = 0; va('librero', $.titLibrero); luz(true); cae.forEach(function (c, i) { setTimeout(function () { papel(.16, .12, 260, 180); vibra(12, 'cae'); }, QUIETO ? 0 : 490 + i * 180); }); resena(); mide('libro_cerrado', { total: mios().length, n: R.L.filter(function (l) { return l.contado; }).length }); }
  /** Triggui se hace a un lado. Cerró su libro y se quedó quieto: la luz baja, y lo único que sigue prendido es «Ahora hazlo con uno de papel». Cualquier toque la sube. Solo al cerrar un libro; quien abre su librero para verlo lo ve completo.
   *  La app no se queda con nadie: trae el libro y se quita de en medio. */
  function luz(espera) { clearTimeout(luz.t); luz.va = !!espera; html.classList.remove('lt-sin-luz'); if (espera) luz.t = setTimeout(function () { if (vivo && E.vista === 'librero' && !document.hidden) html.classList.add('lt-sin-luz'); }, 11000); }
  /** Desde la primera pantalla: el librero encima, y de regreso a la pregunta. */
  function verLibrero(desde) { if (!vivo) return; crea(); raiz.hidden = false; raiz.inert = false; raiz.classList.toggle('lt-encima', !!desde); if (!E.libro) try { E.libro = libro; } catch (e) {} if (E.libro) viste(); html.classList.add('con-libro'); librero([]); $.librero.scrollTop = 0; va('librero', $.titLibrero); mide('librero_visto', { total: mios().length }); }
  /** Un libro de tu librero, otra vez: cerrado, con las partes que ya leíste descoloridas. Lo abres donde quieras, y sale la línea de esa parte. Ninguno se queda mudo (2 de enero de 2027): si el catálogo viene en camino, su lomo se
   *  asoma y se abre en cuanto llega; si ya salió del catálogo, se abre en su página. */
  function reabre(c, lomo) {
    if (EN.reabre) { EN.reabre(c); return; }
    var d = ((window.__TRIGGUI_DATA__ || {}).libros || []).concat(E.libro || []), b = d.filter(function (x) { return clave(x) === c; })[0], o = $id('barraMagicaOverlay');
    if (!b) {
      [].forEach.call($.repisas.querySelectorAll('[aria-busy]'), function (x) { x.removeAttribute('aria-busy'); }); if (lomo) lomo.setAttribute('aria-busy', 'true'); vibra(12, 'toca');
      if (!listo.ya) E.quiere = c; else aSuPagina(c, function () { if (lomo) lomo.removeAttribute('aria-busy'); avisa(di('noSale')); }); return;
    }
    E.quiere = '';
    libro = b; E.reabre = c; render(); try { if (window.__trigguiDado) window.__trigguiDado.reconstruir(b, ''); } catch (e) {} try { updateBadge(); } catch (e) {}
    if (raiz.classList.contains('lt-encima')) { html.classList.remove('mood-active'); if (o) { o.classList.remove('visible'); o.style.display = 'none'; } raiz.classList.remove('lt-encima'); } mide('libro_otra_vez'); abre();
  }

  /* ---------- entrar, salir y volver ---------- */
  /** Las páginas de este libro que ya leyó en este aparato. Si ya fueron las cuatro, empieza de nuevo. */
  function leidas(b) { var x = mio(clave(b)), h = x && Array.isArray(x.h) ? x.h.filter(function (k) { return k >= 0 && k < 4; }) : []; return h.length >= 4 ? [] : h; }
  /** Ya hay libro (`libro`, el de la app): sale cerrado. Si vino por una liga, ya en su primera página. */
  function abre() {
    if (!vivo) return; var b = null; try { b = libro; } catch (e) {} if (!b) return; crea();
    if (!sirve(b)) { fuera(); return; }   // un libro que no trae lo que va: los bloques, como siempre
    var c = clave(b), deLiga = !!pide && c === pide, otra = E.reabre === c; E.reabre = ''; if (deLiga && R.espera && R.L.length && R.L[0].c === c) { pide = ''; adopta(b); return; }   // ya lo está leyendo
    if (deLiga && !nace) E.liga = c; if (deLiga && nace) { pide = ''; R.espera = false; E.libro = b; raiz.inert = false; return; }   // la bienvenida: todavía no lo abre
    R.espera = false; E.libro = b; E.k = 0; E.nuevos = []; E.otra = otra; E.abiertas = otra ? leidas(b) : []; E.de = deLiga ? viene || 'liga' : deLaPregunta(); if (deLiga) pide = '';
    raiz.hidden = false; raiz.inert = false; html.classList.add('con-libro'); if (!$.sobre.hidden) { $.sobre.hidden = true; $.sobre.classList.add('lt-fuera'); html.classList.remove('lt-sobrepuesto'); } viste(); letrero(); if (deLiga && directo) { directo = false; fichas().then(cuida(function () { if (E.libro === b) porLiga(); })); return; } mesa();
    var ya = M.cuadros; setTimeout(function () { if (vivo && !document.hidden && E.vista === 'mesa' && M.cuadros === ya) requestAnimationFrame(function () { requestAnimationFrame(function () { if (vivo && E.vista === 'mesa' && M.cuadros === ya) falla(new Error('no pintó')); }); }); }, 2500);
  }
  /** WhatsApp no dice cuándo alguien toca un botón que es una liga. Por eso la del lunes trae una marca (m): la app le avisa a la hoja que ese mensaje se abrió, una vez, y la quita de la dirección,
   *  para que no viaje si alguien la copia. No dice quién es ni qué hizo después. */
  function dejaHuella() {
    var m = ir.get('m') || ''; if (EN.busca || viene !== 'whatsapp' || !/^[a-z0-9]{10,32}$/.test(m)) return;
    try { var u = new URL(location.href); u.searchParams.delete('m'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
    try { fetch(HOJA, { method: 'POST', mode: 'no-cors', keepalive: true, body: new URLSearchParams({ action: 'wa_abrio', m: m }) }).catch(function () {}); } catch (e) {}
  }
  /** Directo a su primera página. A quien le llegó en un mensaje, o la vio en una historia de las redes («Pasa la página»), ya la leyó ahí: se pasa sola. */
  function porLiga() { if (vuelve === 'pago') avisaPago(); E.abiertas = []; E.liga = clave(E.libro); abreEn(pideHoja ? pideHoja - 1 : 1); if (/^(amigo|whatsapp|correo|redes|aviso)$/.test(viene) && (!QUIETO || enPag > 1)) sePasa(); }
  /** En la app, el aviso trae más páginas adentro: quien ya las pasó ahí llega a la que sigue (&pag=3: la tercera; la última, su portada). */
  var enPag = viene === 'aviso' ? Math.max(0, Math.min(6, Number(ir.get('pag')) || 0)) : 0;
  /** Si la app todavía no está a la vista (en el teléfono, al tocar el aviso, la página carga antes de que se vea), espera a que lo esté. */
  function sePasa() { setTimeout(function () { if (R.movio || R.antes !== 0 || E.vista !== 'hojas') return; if (document.hidden) { document.addEventListener('visibilitychange', function () { sePasa(); }, { once: true }); return; } pasa(enPag > 1 ? Math.min(enPag - 1, (R.L[0] || {}).fin || 1) : 1); }, enPag > 1 ? 420 : 1100); }
  function PORTADAS(i) { return /^https?:/.test(i) ? i : 'https://app.triggui.com/portadas/' + i; }
  /** Un libro, con lo que trae su ficha: mientras llega el catálogo, basta. */
  function deFicha(c, f) {
    var en = ingles(), x = (en && f.en) || f, dice = function (p) { return [0, 1, 2, 3].map(function (k) { return f.d[k % f.d.length] + ' ' + p[Math.min(k, p.length - 1)].replace(/\*/g, ''); }); };
    return { _slug: c, titulo: f.t, titulo_en: f.T, autor: f.a, colores: x.c, palabras: f.w, palabras_en: f.W, frases: dice(f.p), frases_en: dice(f.P), tarjeta: { style: { paper: x.s[0], ink: x.s[1], accent: x.s[2] } }, __en: !!(en && f.en),
      portada_app: { src: PORTADAS(x.i), srcset: /^https?:/.test(x.i) ? '' : PORTADAS(x.i) + ' 640w, ' + PORTADAS(x.i.replace(/640(\.webp)$/, '1280$1')) + ' 1280w', w: x.z[0], h: x.z[1] } };
  }
  /** Llegó una liga: con el archivo de las páginas basta para empezar a contarlo; el catálogo, que pesa mucho más, llega después y lo completa. */
  function temprano() {
    var c = pide; raiz.classList.add('lt-encima'); raiz.hidden = false; html.classList.add('con-libro'); html.setAttribute('data-libro', 'hojas');
    suFicha(c).then(cuida(function (r) { var f = r[c]; fichas(); if (!f || pide !== c || R.L.length || E.libro) return;
      E.libro = deFicha(c, f);
      R.espera = true; E.de = viene || 'liga'; viste(); letrero(); porLiga(); yaSeVe(); }));
  }
  /** «Ábreme un libro», sin pasar por la app: desde el ícono, el panel de Android, Siri o el botón de acción del iPhone (?abre=uno). Uno de los que mejor empiezan, que no haya abierto en este teléfono; cuál, nadie lo sabe. */
  function cualquiera() {
    raiz.classList.add('lt-encima'); raiz.hidden = false; html.classList.add('con-libro'); html.setAttribute('data-libro', 'hojas');
    Promise.all([fetch('/lunes/paginas.json').then(function (r) { return r.json(); }), fichas()]).then(cuida(function (r) {
      var ya = {}, l = (r[0][kids() ? 'kids' : 'adultos'] || []).filter(function (c) { return r[1][c]; }), nuevos; mios().forEach(function (x) { ya[x.c] = 1; }); nuevos = l.filter(function (c) { return !ya[c]; }); if (nuevos.length) l = nuevos; if (!l.length) { fuera(); return; }
      pide = l[Math.floor(Math.random() * l.length)]; viene = 'atajo'; temprano(); if (listo.ya) listo();
    })).catch(cuida(function () { fuera(); yaSeVe(); }));
  }
  function adopta(b) { var l = R.L[0]; l.b = b; E.libro = b; raiz.inert = false; fichas().then(cuida(function () { if (R.L[0] !== l) return; R.espera = false; sigue(); if (E.vista === 'pagina') alFin(l); else ligaDeCompra(R.P[l.fin]); if (R.pide === l && R.P[R.antes] && R.P[R.antes]._l === l && E.vista === 'pagina' && $.sobre.hidden && !conTarjeta()) abreTarjeta(l); R.pide = null; })); }
  /** La tarjeta del libro. Si el catálogo viene en camino, se abre en cuanto llegue, si la persona sigue en la portada: un toque nunca se queda sin respuesta. */
  function abreTarjeta(l) { if (R.espera) { vibra(12, 'toca'); if (R.solo === l.c) aSuPagina(l.c); else R.pide = l; return; } try { if (window.__tarjetaPuedeAbrir && !window.__tarjetaPuedeAbrir()) return; } catch (x) {} btnShare.click(); }
  /* ---------- la primera vez: Triggui se presenta abriéndote un libro (C1140) ---------- */
  /* Sin láminas y sin botones de «siguiente». La línea de luz con que abre la app de las tiendas se vuelve el canto de un libro, y tres renglones dicen todo: «Treinta segundos. Un libro. Ábrelo donde quieras.» Lo que sigue ya es la
     app de verdad: se abre donde toques, y al final sale la portada. Solo a quien nunca la ha abierto y llegó sin la liga de un libro. Su libro viene aquí adentro (TrigguiPrimero, que escribe pon.mjs con public/paginas.json), así que
     no espera a la red. ?bienvenida=si la enseña otra vez; ?bienvenida=no, nunca. Quien la ve y se va sin abrir el libro la ve otra vez, hasta dos más. */
  function primero() { return (window.TrigguiPrimero || {})[kids() ? '-kids' : ''] || null; }
  function esNuevo() {
    if (!primero() || EN.busca !== undefined || pide) return false; var q = ir.get('bienvenida'); if (q) return q !== 'no'; if (/[?&](?!utm_|lang=|fbclid=|gclid=|igsh=|igshid=|v=|cobro=)[^=&]+/.test(location.search)) return false;
    try { var n = localStorage.getItem('triggui_bienvenida'); if (n) return n === 'vista1' || n === 'vista2'; return !localStorage.getItem('triggui_has_visited') && !mios().length && !sessionStorage.getItem('triggui_regreso'); } catch (e) { return false; }
  }
  function apuntaNuevo(v) { try { localStorage.setItem('triggui_bienvenida', v || 'vista' + (Number(String(localStorage.getItem('triggui_bienvenida')).slice(5)) + 1 || 1)); } catch (e) {} }
  function bienvenida() {
    var p = primero(), f = p.f, c = p.c; nace = true; pide = c; directo = false; E.de = 'bienvenida'; SUYA[c] = f; R.espera = true; E.libro = deFicha(c, f); E.abiertas = []; E.k = 0;
    raiz.classList.add('lt-encima'); raiz.classList.toggle('lt-ya', !APP && !window.ReactNativeWebView); raiz.hidden = false; html.classList.add('con-libro', 'lt-nace'); viste(); setTimeout(fichas, 900); apuntaNuevo(); mide('bienvenida');   // las páginas de los demás libros, cuando la bienvenida ya se ve: la suya viene aquí
    // En la app de las tiendas, la presentación de la app tapa los primeros segundos: se espera a que se quite, y la línea de luz es la misma que la suya
    var ya = performance.now(), aguarda = !!APP && !!APP.raya && !QUIETO, en = APP ? ya + 480 : window.ReactNativeWebView ? Math.max(ya + 650, 2600) : ya + 150; raiz.style.setProperty('--n0', ((en - ya) / 1000).toFixed(2) + 's'); mesa(); M.pinta = 1; M.guia = 0; M.nace = QUIETO ? 0 : en; if (QUIETO) M.pinta = 0; if (aguarda) { html.classList.add('lt-aguarda'); M.nace = Infinity; setTimeout(function () { if (html.classList.contains('lt-aguarda')) { RAYA = 'ya'; naceYa(1200); } }, 4200); } yaSeVe();
    try { var im = new Image(); im.src = PORTADAS(f.i); } catch (e) {}   // la portada, para que ya esté cuando llegue
  }
  /** El subrayado de la app llega en `ms` y ya es la línea de luz completa: la bienvenida empieza contando eso, y aquí no se dibuja otra mientras viene en camino. */
  function naceYa(ms) { var ya = performance.now(), en = ya + ms - 1200; raiz.style.setProperty('--n0', ((en - ya) / 1000).toFixed(2) + 's'); html.classList.remove('lt-aguarda'); M.nace = en; M.calla = ms < 1200 ? ya + ms - 20 : 0; anima(); }
  /** Ya la abrió: lo que sigue es la app de siempre. */
  function yaNacio() { if (!nace) return; nace = false; apuntaNuevo('si'); setTimeout(function () { html.classList.remove('lt-nace', 'primera'); ponTitulo(); M.m = null; }, 900); }
  function deLaPregunta() { try { return (window.TrigguiPregunta && TrigguiPregunta.medida().de) || 'app'; } catch (e) { return 'app'; } }
  /** Quita la capa y deja lo de abajo. */
  function fuera() { if (!raiz) return; sueltaRenglon(); raiz.hidden = true; raiz.classList.remove('lt-encima'); html.classList.remove('con-libro', 'primera', 'lt-avisando', 'lt-ancho', 'lt-sobrepuesto', 'lt-pasando', 'lt-con-video', 'lt-hay-mas'); html.removeAttribute('data-libro'); E.vista = ''; M.corre = false; clearTimeout(R.asoma); sinDedo(); barra(); luz(false); ensenaAEscoger(); }
  function aLaPregunta() {
    if (raiz.classList.contains('lt-encima')) { fuera(); var b = $id('barraLibrero'); if (b) b.focus({ preventScroll: true }); return; }
    track('lupa_reinvoke_clicked'); BarraMagica.openOverlay(true);
  }
  /** Al ir a la tienda o a la Espiral dentro de la app de las tiendas, la página se recarga: con esto regresa a la misma pantalla. */
  function foto() { if (!vivo || !E.vista || !raiz || raiz.hidden) return null; var l = (R.P[R.antes] || {})._l; return { v: E.vista === 'hojas' ? 'pagina' : E.vista, k: l && E.vista !== 'mesa' ? l.k : E.k, o: l ? l.linea : null, a: E.abiertas.slice(), de: E.de }; }
  function repone(x) {
    pide = '';   // regresó a donde estaba: la liga con la que llegó ya se abrió
    if (!vivo || !x || !/^(mesa|pagina|librero)$/.test(x.v)) return; try { crea(); if (!sirve(libro)) return; E.libro = libro; E.k = x.k || 0; E.abiertas = (x.a || []).slice(); E.de = x.de || 'app'; raiz.hidden = false; html.classList.add('con-libro'); viste(); letrero();
      if (x.v === 'librero') { librero([]); va('librero'); } else if (x.v === 'mesa') mesa(); else fichas().then(cuida(function () { vacia(); var l = agrega(E.libro, E.k, { linea: x.o, contado: true }); l.enApp = true; R.movio = true; ponRollo(l.fin); sigue(); })); } catch (e) { falla(e); }
  }
  /** Cambió el idioma: la misma pantalla, dicha en el otro. */
  function traduce() { puerta(); if (!vivo || !raiz || raiz.hidden || !E.libro) return; viste(); letrero(); if (E.vista === 'mesa') anima(); else if (E.vista === 'librero') librero([]); else if (R.P.length) rehace(); if (!$.sobre.hidden) sobre(liga(), di('mensaje')); }
  function rehace() {
    var n = R.antes, de = R.L.slice(), cuarto = R.cuarto; vacia(); de.forEach(function (x) { var l = agrega(x.b, x.k, { palabra: x.palabra ? pagina(x.b, x.k).palabra : '', linea: x.linea, contado: x.contado }); l.enApp = x.enApp; l.visto = x.visto; }); if (cuarto) ponCuarto(); ponRollo(Math.max(0, Math.min(n, R.P.length - (cuarto ? 2 : 1))));   // en su misma página; nunca en el cuarto. Con un solo libro, el que llegó por liga, la portada es la última: cambiar el idioma ahí regresaba una (2 de enero de 2027)
  }
  /** Ya hay catálogo. El libro de la liga entra como si lo hubiera escogido la pregunta, sin pasar por ella. */
  function listo() {
    listo.ya = true; if (!vivo) return; var q = E.quiere; E.quiere = ''; if (q && E.vista === 'librero' && !raiz.hidden) { pide = ''; reabre(q, $.repisas.querySelector('[aria-busy]')); return; }   // el que tocó en su librero mientras llegaba
    if (!pide) return; var d = (window.__TRIGGUI_DATA__ || {}).libros || [], hay = d.some(function (b) { return clave(b) === pide; }); if (vuelve === 'puerta') { vuelve = ''; d = d.filter(function (b) { return clave(b) === pide; })[0]; pide = ''; if (d && sirve(d)) { aLaPuerta(d); yaSeVe(); } else fuera(); return; } setTimeout(function () { try { history.replaceState(null, '', location.pathname); } catch (e) {} }, 5000);
    if (!hay && E.de === 'bienvenida') { R.solo = pide; pide = ''; return; }   // su primer libro salió del catálogo: se lee con su ficha, y su tarjeta es su página
    if (!hay) { aSuPagina(pide); pide = ''; return; } BarraMagica.submit(MARCA + pide); setTimeout(cuida(function () { if (!raiz || !raiz.classList.contains('lt-encima')) return; raiz.classList.remove('lt-encima'); if (E.vista === 'librero') librero([]); }), 1700);   // si ya lo cerró, su librero apenas ahora puede ofrecerle otro
  }
  /** Ese libro ya no está en el catálogo, pero su página sí (hay 60 así): ahí se abre. Si tampoco tiene página, la pregunta, como siempre. */
  function aSuPagina(c, siNo) {   // siNo: quien viene de su librero regresa a él; quien llegó por una liga, no tiene a dónde
    var va = '/' + (kids() ? 'kids/' : '') + 't/' + encodeURIComponent(c) + '/', w = (!siNo && { amigo: '?w=c', whatsapp: '?w=s', correo: '?w=e' }[viene]) || '', no = siNo || fuera, sigue = function (l) { if (!l.length) { no(); return; } fetch(l[0], { method: 'HEAD' }).then(function (r) { if (!r.ok) sigue(l.slice(1)); else if (siNo) location.assign(l[0]); else location.replace(l[0] + w); }, no); };
    sigue(ingles() ? [va + 'en/', va] : [va]);
  }
  function es(q) { return String(q || '').indexOf(MARCA) === 0; }
  function elegir(libros, q) { if (!es(q)) return null; var c = String(q).slice(MARCA.length); for (var i = 0; i < libros.length; i++) if (clave(libros[i]) === c) return { libro: libros[i], index: i, score: 1, reason: 'liga' }; return null; }

  function amarra() {
    var c = $.hojas, suave = cuida;
    c.addEventListener('pointerdown', suave(function (e) { if (M.abre || M.soltando || e.button > 0) return; e.preventDefault(); despierta(); try { c.setPointerCapture(e.pointerId); } catch (x) {} M.tocado = true; M.nace = M.nace ? 1 : 0; sinGuia(); M.dedo = e.pointerId; donde(e); if (M.o < .12) { M.u = M.uu; M.v = M.vv; } M.meta = 1; anima(); }));
    c.addEventListener('pointermove', suave(function (e) { if (M.abre || M.soltando) return; if (M.dedo === e.pointerId) donde(e); else if (e.pointerType === 'mouse' && M.dedo === null) { M.tocado = true; sinGuia(); donde(e); M.meta = .8; } else return; anima(); }));
    c.addEventListener('pointerup', suave(function (e) { if (M.dedo !== e.pointerId) return; M.dedo = null; despierta(); donde(e); suelta(); anima(); }));
    c.addEventListener('pointercancel', suave(function () { M.dedo = null; if (!M.abre) M.meta = 0; anima(); })); c.addEventListener('pointerleave', suave(function () { if (M.dedo === null && !M.abre && !M.soltando && M.tocado) { M.meta = 0; anima(); } }));
    c.addEventListener('keydown', suave(function (e) { if (M.abre || M.soltando) return; var s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (s) { e.preventDefault(); if (!M.tocado) { M.tocado = true; sinGuia(); M.uu = M.u = s > 0 ? .125 : .875; } else M.uu = (L.tope(L.parte(M.uu) + s, 0, 3) + .5) / 4; M.vv = .5; M.meta = 1; anima(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); despierta(); if (!M.tocado) { M.uu = M.u = .375; } M.tocado = true; M.meta = 1; suelta(); anima(); } }));
    $.atras.addEventListener('click', suave(aLaPregunta)); amarraRollo();
    ['pointerdown', 'click'].forEach(function (q) { document.addEventListener(q, function (e) { if (e.target.closest && e.target.closest('#barraBloques button,#barraPuerta,#libroT button')) despierta(); }, true); });   // el toque que trae un libro: sus hojas ya llegan con su ruido
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#barraSkip,#barraLangToggle,.lt-idioma')) vibra(0, 'cambia'); }, true);   // el idioma y de adultos a Kids: el clic de un interruptor
    if ($.idioma) $.idioma.addEventListener('click', suave(function () { var f = EN.idioma || window.__tgIdioma; if (f) f(); }));
    $.whatsapp.addEventListener('click', suave(function () { mide('hoja_mandada', { medio: 'whatsapp' }); setTimeout(cierraSobre, 300); })); $.copiar.addEventListener('click', suave(function () { copia($.copiar.getAttribute('data-liga')); })); $.luego.addEventListener('click', suave(cierraSobre)); $.sobre.addEventListener('click', suave(function (e) { if (e.target === $.sobre) cierraSobre(); }));
    $.paga.addEventListener('click', suave(paga)); $.espera.addEventListener('click', suave(espera)); $.soy.addEventListener('click', suave(soyMiembro)); $.restaura.addEventListener('click', suave(function () { pagando(true); dile({ t: 'restaura' }); })); addEventListener('pageshow', suave(yaPuede)); setTimeout(suave(revisaMiembro), 2600); document.addEventListener('visibilitychange', suave(yaPuede));
    $.otro.addEventListener('click', suave(function () { btnOtro.click(); })); $.firma.addEventListener('click', function (e) { if ($.firma._aviso) { e.preventDefault(); if ($.firma._aviso === 'yaNoAvises') callaAvisos(); else pideAvisos(); return; } mide('quiere_la_firma', { total: mios().length }); }); $.espiral.addEventListener('click', suave(function () { if ($.espiral._va) queMeLlegue(); else btnEspiral.onclick(); }));
    $.repisas.addEventListener('click', suave(function (e) { var b = e.target.closest('[data-libro]'); if (b) reabre(b.getAttribute('data-libro'), b); }));
    addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !raiz || raiz.hidden) return; if ($.cine && !$.cine.hidden) cierraCine(); else if (!$.sobre.hidden) cierraSobre(); else if (conTarjeta() && window.closeCard) window.closeCard(); });
    addEventListener('resize', suave(function () { if (!raiz || raiz.hidden) return; html.classList.toggle('lt-ancho', innerWidth >= 700 && innerHeight >= 560); barra(160); M.m = null; M.k = -1; if (E.vista === 'mesa') anima(); else if (E.vista === 'librero') repisas([]); else { mideRollo(Math.max(0, R.antes)); if (R.aSuHoja && R.va >= 0) R.aSuHoja(); } }));
    ['pointerdown', 'pointermove', 'wheel', 'touchmove', 'keydown', 'focusin'].forEach(function (k) { addEventListener(k, function () { if (luz.va) luz(true); }, { capture: true, passive: true }); }); document.addEventListener('visibilitychange', function () { if (luz.va) luz(true); });
    addEventListener('trigguitiendas', function () { try { ligaDeCompra(); } catch (e) {} });
    new MutationObserver(function () { setTimeout(suave(traduce), 0); }).observe(html, { attributes: true, attributeFilter: ['lang'] });
    new MutationObserver(function () { puerta(); fichas(); barra(); }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    // Con la pregunta o la tarjeta encima, el libro espera: ni se toca ni oye el teclado
    var o = $id('barraMagicaOverlay'), t = laTarjeta(), tapado = function () { if (raiz.hidden || raiz.classList.contains('lt-encima')) return; var tapa = (!!o && o.classList.contains('visible')) || conTarjeta(); if (tapa) ponPiezas(); if (raiz.inert === tapa) return; raiz.inert = tapa; if (tapa) M.corre = false; else anima(); };
    [[o, ['class']], [t, ['class', 'style']], [$id('preguntaLienzo'), ['class']]].forEach(function (x, i) { if (x[0]) new MutationObserver(function () { barra(x[0] === $id('preguntaLienzo') && x[0].classList.contains('crece') ? 200 : 0); if (i < 2) tapado(); }).observe(x[0], { attributes: true, attributeFilter: x[1] }); });
    var r = $id('renglonTriggui'); if (r) new MutationObserver(suave(function () { if (raiz.hidden) return; M.m = null; if (E.vista === 'mesa') anima(); else if (E.vista === 'pagina') { ponRenglon(); mideRollo(R.antes); } })).observe(r, { attributes: true, attributeFilter: ['class'], childList: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { M.m = null; if (raiz && !raiz.hidden && R.P.length && E.vista !== 'librero' && E.vista !== 'mesa') mideRollo(Math.max(0, R.antes)); });
    // La letra de las páginas se pide la primera vez que se usa: cuando llega, los renglones se escogen otra vez con ella, sin mover el rollo.
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', suave(function () { if (!raiz || raiz.hidden) return; if (E.vista === 'mesa') { M.m = null; M.k = -1; anima(); } else if (R.P.length) { R.P.forEach(function (q) { q._cabe = ''; }); pinta(); } }));
  }

  /** ¿Está abierta la tarjeta, encima de la página? En la página de cada libro es otra, la de siempre de ahí. */
  function laTarjeta() { return $id('tarjetaOverlay') || $id('revealOverlay'); }
  function conTarjeta() { var t = laTarjeta(); return !!t && (t.id === 'revealOverlay' ? t.style.pointerEvents === 'auto' : t.classList.contains('visible')); }
  /* El scroll, un toque, el dedo de lado, la rueda y las flechas: todo pasa la página. */
  function amarraRollo() {
    var r = $.rollo, falta = 0, x0 = 0, y0 = 0, suma = 0, ultima = 0, vuelta = 0, ve = function () { return !raiz.hidden && !raiz.inert && (E.vista === 'hojas' || E.vista === 'pagina') && $.sobre.hidden && !conTarjeta(); };
    r.addEventListener('scroll', function () { if (!falta) falta = requestAnimationFrame(function () { falta = 0; if (!vivo) return; try { if (E.vista === 'hojas' || E.vista === 'pagina') pinta(); } catch (e) { falla(e); } }); }, { passive: true });
    r.addEventListener('pointerdown', despierta); r.addEventListener('touchmove', movio, { passive: true }); r.addEventListener('touchstart', function (e) { R.va = -1; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    r.addEventListener('touchend', cuida(function (e) { var t = e.changedTouches[0], x = t.clientX - x0, y = t.clientY - y0; if (ve() && Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.6) { movio(); pasa(x < 0 ? 1 : -1); } }), { passive: true });
    // Con la rueda o el panel táctil de una computadora: un empujón, una página
    r.addEventListener('wheel', cuida(function (e) {
      if (e.ctrlKey || !ve()) return; e.preventDefault(); movio(); var y = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 600 : 1), ya = performance.now();
      if (ya - ultima > 180 || (vuelta && ya - vuelta > 620 && Math.abs(y) >= 60)) { suma = 0; vuelta = 0; } ultima = ya; if (vuelta) return; suma += y; if (Math.abs(suma) >= 24) { vuelta = ya; pasa(suma > 0 ? 1 : -1); }
    }), { passive: false });
    addEventListener('keydown', cuida(function (e) {
      var o = document.activeElement, va = /Down|Right| /.test(e.key) ? 1 : -1; if (raiz.hidden || e.altKey || e.ctrlKey || e.metaKey || !/^(Arrow(Down|Up|Left|Right)|Page(Down|Up)| )$/.test(e.key) || (o && o !== document.body && !raiz.contains(o)) || (e.key === ' ' && o && o.closest && o.closest('button,a'))) return;
      if (ve()) { e.preventDefault(); movio(); pasa(va); return; } if (conTarjeta()) { e.preventDefault(); o = $id('tarjetaCard'); if (o) o.scrollBy({ top: va * 120, behavior: 'smooth' }); }   // si no, el navegador deslizaría las páginas debajo de la tarjeta
    }));
    r.addEventListener('click', cuida(function (e) {
      var q = R.P[R.antes], b = e.target.closest('[data-h]'), l = q && q._l, que = b && b.getAttribute('data-h'); if (!q || !l) return; if (!b) { if (q._tipo === 'hojas') { movio(); pasa(1); } return; } if (!q.contains(b)) return; movio();
      if (que === 'pasa') pasa(1); else if (que === 'video') cine(l.b); else if (que === 'mandar') manda(); else if (que === 'cerrar') cierra(); else if (que === 'me') encanta(l, q); else if (que === 'tarjeta') abreTarjeta(l);
      else if (que === 'quiero') { if (b.getAttribute('data-va')) { e.preventDefault(); return; } b.setAttribute('data-va', '1'); b.textContent = di('abriendo'); vibra(15, 'toca'); try { if (document.body.classList.contains('webview')) window.__trigguiFotoTarjeta(true); } catch (x) {} mide('comprar_clicked', { tienda: b.getAttribute('data-tienda') || '' }); setTimeout(function () { b.removeAttribute('data-va'); b.textContent = di('quiero'); }, 4000); }
    }));
  }

  if (vivo) try { html.classList.add('libro-vivo'); crea(); puerta(); barra(); yaSabe(); if (pieza() === 'video') videos(); if (vuelve === 'puerta') { raiz.classList.add('lt-encima'); raiz.hidden = false; html.classList.add('con-libro'); html.setAttribute('data-libro', 'mesa'); fichas(); } else if (alAzar) cualquiera(); else if (directo && !EN.busca) { dejaHuella(); temprano(); } else if (esNuevo()) bienvenida(); else { fichas(); if (ir.get('ver') === 'librero' && EN.busca === undefined && mios().length) { verLibrero(true); yaSeVe(); try { history.replaceState(history.state, '', location.pathname); } catch (x) {} } } } catch (e) { falla(e); }
  if (!nace) html.classList.remove('primera');   // la pregunta de abajo solo se esconde mientras está la bienvenida
  return { vivo: function () { return vivo; }, sabe: function (q, ya) { try { return sabe(q, ya); } catch (e) { return true; } }, ensenaAEscoger: cuida(ensenaAEscoger), avisos: susAvisos, pieza: pieza, abre: cuida(abre), fuera: function () { try { fuera(); } catch (e) {} }, foto: foto, repone: repone, listo: cuida(listo), es: es, elegir: elegir, clave: clave, forma: function (b) { var f = b && ficha(clave(b)); return (f && f.f) || ''; }, tintes: tintes, pagina: pagina, cuenta: cuenta, orden: orden, acomoda: acomoda, junta: junta, deTodos: deTodos, deHoy: deHoy, pasa: function (d) { movio(); pasa(d); },
    /* Pone un libro en el rollo sin contarlo ni apuntarlo: lo usa scripts/test-te-abri-un-libro.mjs para medir todos. */
    monta: function (b, k, linea) { R.movio = true; E.libro = b; viste(); vacia(); agrega(b, k, { contado: true, linea: linea, palabra: pagina(b, k).palabra }).enApp = true; ponCuarto(); ponRollo(0); R.P.forEach(function (q) { q.style.display = 'block'; q.style.transform = 'none'; if (q._tipo === 'pagina') cabe(q); else if (q._tipo === 'hojas') cabeLinea(q); }); },
    estado: function () { return { vista: E.vista, k: E.k, abiertas: E.abiertas.slice(), titulo: E.libro && E.libro.titulo, de: E.de, corre: M.corre, m: M.m, cuadros: M.cuadros, hoja: R.antes, hojas: R.P.length, libros: R.L.map(function (l) { return { c: l.c, k: l.k, de: l.de, fin: l.fin, contado: l.contado }; }), espera: R.espera }; } };
})();

window.TrigguiLibro = TrigguiLibro; TrigguiLibro.abre(); html.classList.remove('libro-viene');
})();
