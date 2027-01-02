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
