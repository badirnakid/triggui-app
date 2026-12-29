/* 📖 ABRE TU LIBRO (C1059). La app solo le avisa: abre() cuando ya hay libro; él pone el libro cerrado, la página que te tocó y tu librero.
   · Los cuatro bloques se siguen pintando debajo, con su portada, su música y su tarjeta: esta capa los tapa. Si algo de aquí falla, se quita sola y se ven ellos, como siempre.
   · ?libro=no enseña la app sin esta capa (la usan las pruebas de lo demás). ?libro=<libro> abre ya con ese libro cerrado: es la liga que se le manda a un amigo; con &hoja=1 a 4, ya en esa
     página: la usan el WhatsApp, el correo y el teléfono de triggui.com. `de` dice de dónde viene.
   · Se mide que alguien abrió, siguió, mandó y cerró, y con cuál libro; nunca con cuál ánimo. El librero vive en el aparato de cada quien.
   · Es el mismo en la página de cada libro (/t/<libro>/): lo que ahí es distinto lo dice EN, de scripts/libro/edicion.js. En la app, EN está vacío. */
window.TrigguiLibro = (function () {
  'use strict';
  var L = LibroDibujo, F = L.F, MARCA = '§libro:', QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches, RATON = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var EN = window.TrigguiLibroEn || {}, ir = new URLSearchParams('busca' in EN ? EN.busca : location.search), pide = ir.get('libro') || '', pideHoja = Math.max(0, Math.min(4, Number(ir.get('hoja')) || 0)), viene = /^(amigo|whatsapp|correo|sitio|redes)$/.test(ir.get('de')) ? ir.get('de') : '';
  try { if (!pide) pide = sessionStorage.getItem('libro_ver') === 'no' ? 'no' : ''; else if (pide === 'no') sessionStorage.setItem('libro_ver', 'no'); } catch (e) {}
  var vivo = pide !== 'no'; if (!vivo) pide = '';
  var html = document.documentElement, raiz = null, $ = {}, E = { libro: null, abiertas: [], k: 0, vista: '', de: viene || 'app', amigo: false, nuevo: '', duda: '', trajo: '', dioGracias: false };
  var M = { o: 0, meta: 0, u: .5, v: .5, uu: .5, vv: .5, ab: 0, abre: 0, tinta: 1, pinta: 0, k: -1, hoja: 0, antes: 0, corre: false, tocado: false, puesta: false, guia: 0, dedo: null, cuadros: 0, solo: 0, m: null };

  /* ---------- lo que dice ---------- */
  var T = {
    es: { abre: 'Ábrelo donde quieras', como: 'Pasa el dedo por las hojas y suelta donde una palabra te llame.', raton: 'Pasa por las hojas y haz clic donde una palabra te llame.', otra: 'Ábrelo en otra parte', queda: 'Te queda una página: la que todavía tiene color.', quedan: 'Te quedan {n} páginas: las que todavía tienen color.',
      amigo: '¿Y a ti qué te toca?', delAmigo: 'El mismo libro que le tocó a quien te lo mandó. Ábrelo donde quieras.', toco: 'Te tocó', de: 'de {a}', trata: '¿De qué trata?', mandar: 'Mandársela a alguien', quiero: 'Quiero el libro', abriendo: 'Abriendo…', mas: 'Otra página', todas: 'Ya son todas', cerrar: 'Cerrar el libro',
      nota: 'Las líneas las escribe Triggui a partir de cada libro.', librero: 'Tu librero', uno: 'Ya tienes uno.', varios: 'Ya tienes {n}.', manana: 'Mañana te toca otro.', papel: 'Ahora hazlo con uno de papel: el que tengas más cerca, ábrelo donde caiga y lee una línea.', otro: 'Otro libro', encanto: 'Me encantó', espiral: 'Mi Espiral', juntos: 'Entre todos ya van {n} libros abiertos.',
      volver: 'Volver a la pregunta', mensaje: 'A mí me tocó esta página. ¿A ti cuál?', aVer: 'Ábrelo donde quieras. A ver con qué te sale.', contesto: 'Te contestó', conOtra: 'Te contestó con otra pregunta', conTarea: 'Te contestó con tarea', otraDuda: 'Otra pregunta', loAbre: 'Alguien lo está abriendo por ti…', gracias: 'Darle las gracias', graciasYa: 'Le llegó tu «gracias».', mensajeTrajo: 'Pregunté «{q}», alguien abrió un libro por mí y mira qué le salió.', mensajeDuda: 'Le pregunté a un libro «{q}» y mira con qué me salió.', asi: 'Así le llega', alTocar: 'Al tocarla, le sale el mismo libro cerrado, para que escoja dónde abrirlo.', whatsapp: 'Mandar por WhatsApp', copiar: 'Copiar la liga', copiado: 'Liga copiada. Pégala donde quieras.', noCopio: 'Mantén el dedo sobre la liga para copiarla.', luego: 'Ahora no',
      lienzo: 'El canto de un libro cerrado. Con las flechas pasas las hojas y con Entrar se abre ahí.', puerta: 'Tu librero, {n}', libro1: '1 libro', libros: '{n} libros', abrirlo: 'Volver a abrir «{t}»', portada: 'Portada de «{t}». Abre su tarjeta' },
    en: { abre: 'Open it anywhere', como: 'Run your finger along the pages and let go where a word calls you.', raton: 'Move across the pages and click where a word calls you.', otra: 'Open it somewhere else', queda: 'One page left: the one that still has color.', quedan: '{n} pages left: the ones that still have color.',
      amigo: 'Which one do you get?', delAmigo: 'The same book your friend got. Open it anywhere.', toco: 'You got', de: 'by {a}', trata: 'What\'s it about?', mandar: 'Send it to someone', quiero: 'I want the book', abriendo: 'Opening…', mas: 'Another page', todas: 'That\'s all four', cerrar: 'Close the book',
      nota: 'Triggui writes these lines from each book.', librero: 'Your bookshelf', uno: 'You have one.', varios: 'You have {n}.', manana: 'Another one is waiting tomorrow.', papel: 'Now do it with a paper one: grab the closest book, open it anywhere and read one line.', otro: 'Another book', encanto: 'Loved it', espiral: 'My Spiral', juntos: '{n} books opened by all of us so far.',
      volver: 'Back to the question', mensaje: 'I got this page. Which one do you get?', aVer: 'Open it anywhere. Let\'s see what it comes up with.', contesto: 'It answered', conOtra: 'It answered with a question', conTarea: 'It answered with homework', otraDuda: 'Ask again', loAbre: 'Someone is opening it for you…', gracias: 'Say thanks', graciasYa: 'They got your thanks.', mensajeTrajo: 'I asked “{q}”, someone opened a book for me, and look what came up.', mensajeDuda: 'I asked a book “{q}” and look what it came up with.', asi: 'This is what they get', alTocar: 'When they tap it, the same closed book comes up, so they choose where to open it.', whatsapp: 'Send on WhatsApp', copiar: 'Copy the link', copiado: 'Link copied. Paste it anywhere.', noCopio: 'Press and hold the link to copy it.', luego: 'Not now',
      lienzo: 'The edge of a closed book. Use the arrow keys to move through the pages and Enter to open it there.', puerta: 'Your bookshelf, {n}', libro1: '1 book', libros: '{n} books', abrirlo: 'Open «{t}» again', portada: 'Cover of «{t}». Opens its card' }
  };
  var KIDS = {
    es: { delAmigo: 'El mismo cuento que le tocó a quien se los mandó. Ábrelo donde quieras.', quiero: 'Quiero el cuento', cerrar: 'Cerrar el cuento', nota: 'Las líneas las escribe Triggui a partir de cada cuento.', papel: 'Ahora háganlo con uno de papel: el que tengan más cerca, ábranlo donde caiga y lean una línea en voz alta.', otro: 'Otro cuento', mensaje: 'Nos tocó esta página. ¿A ustedes cuál?' },
    en: { delAmigo: 'The same story your friend got. Open it anywhere.', nota: 'Triggui writes these lines from each story.', papel: 'Now do it with a paper one: grab the closest book, open it anywhere and read one line out loud.', otro: 'Another story', mensaje: 'We got this page. Which one do you get?' }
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
  /** La página k: su palabra, su dibujito, su línea y lo que va marcado. */
  function pagina(b, k) {
    var t = String(cuatro(b, 'frases')[k] || '').trim(), m = /^(\S+)\s+([\s\S]+)$/.exec(t), d = !!m && !/[\p{L}\p{N}]/u.test(m[1]) && /[^\x00-\xFF\u2010-\u2026]/.test(m[1]), n = ((b._nucleus || {})[ingles() ? 'edition_blocks_en' : 'edition_blocks_es'] || [])[k];
    return { palabra: String(cuatro(b, 'palabras')[k] || ''), emoji: d ? m[1] : '', linea: d ? m[2] : t, marca: n && n.phrase === cuatro(b, 'frases')[k] ? n.marca : '' };
  }
  /** ¿Cómo contesta esa página? Con otra pregunta, con algo que hacer o, nada más, contesta. */
  function como(p) { return /\?$/.test(p.linea) ? 'conOtra' : /^(Hoy también|Antes de (hablar|abrir|saltar)) /.test(p.linea) ? 'contesto' : /^(Siente|Hoy,|Toma|Pon|Ponle|Ponte|Haz|Hazle|Abre|Mira|Escribe|Escríbel[ae]|Escríbele|Camina|Marca|Llama|Echa|Suelta|Respira|Pasa|Deja|Recoge|Baja|Escoge|Di|Levántate|Levanta|Mueve|Practica|Tacha|Tira|Toca|Cuéntale|Invita|Siéntate|Acuéstate|Repite|Lávate|Sacude|Busca|Agáchate|Sírvete|Sirve|Dibuja|Pregunta|Pregúntale|Pregúntate|Quítale|Explícale|Anota|Cierra|Hoy|Mañana|Antes de|En tu próxima|Resuelve|Huele|Saca|Piensa en|Prende|Borra|Apunta|Ayuda|Sonríele|Fíjate|Repasa|Baila|Párate|Cambia|Limpia|Lee|Mete|Date|La próxima vez|Después de un|A cada persona|Acuérdate) /.test(p.linea) ? 'conTarea' : 'contesto'; }
  function sirve(b) { return !!(b && b.titulo && Array.isArray(b.colores) && b.colores.length === 4 && b.colores.every(function (c) { return /^#[0-9a-f]{6}$/i.test(c); }) && [0, 1, 2, 3].every(function (k) { var p = pagina(b, k); return p.palabra && p.linea; })); }
  function hex(c) { return '#' + c.map(function (x) { return ('0' + Math.round(x).toString(16)).slice(-2); }).join(''); }
  function contra(a, b) { a = L.luz(a) + .05; b = L.luz(b) + .05; return Math.max(a, b) / Math.min(a, b); }
  /** Lo oscurece lo justo para que se lea sobre el papel. */
  function seLee(c, papel, min) { for (var i = 0; i < 60 && contra(c, papel) < min; i++) c = L.mez(c, [0, 0, 0], .06); return c; }
  /** Los colores de la página, del libro: el papel, la tinta, lo marcado y los botones. Todo se lee, sea cual sea el libro. */
  function tintes(b, k) {
    var st = (b.tarjeta && b.tarjeta.style) || {}, ok = /^#[0-9a-f]{6}$/i, c = b.colores.map(L.rgb), B = [255, 255, 255], N = [0, 0, 0], papel = L.rgb(ok.test(st.paper) ? st.paper : '#F4EFE4'), tinta = L.rgb(ok.test(st.ink) ? st.ink : '#1A1712'), ac = L.rgb(ok.test(st.accent) ? st.accent : b.colores[1]), marca, lleno, t, r;
    if (L.luz(papel) < L.luz(tinta)) { t = papel; papel = tinta; tinta = t; }   // los que traen papel oscuro: aquí la página siempre es clara
    if (kids()) { papel = B; tinta = N; marca = [255, 214, 10]; lleno = marca; }
    else {
      papel = L.mez(papel, [255, 247, 230], .62); tinta = seLee(tinta, papel, 8); marca = L.mez(papel, L.mez(ac, B, .35), .5); for (t = 0; t < 40 && contra(tinta, marca) < 5.4; t++) marca = L.mez(marca, papel, .1);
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
  /** Lo apunta desde la primera página que abre: cerrar el libro solo lo enseña. */
  function apunta() {
    var a = mios(), c = clave(E.libro), x = a.filter(function (y) { return y.c === c; })[0];
    if (!x) { x = { c: c }; a.push(x); E.nuevo = c; } x.t = E.libro.titulo; x.e = E.libro.titulo_en || ''; x.k = E.libro.colores.slice(0, 4); x.h = E.abiertas.slice(); if (!x.d) x.d = new Date().toISOString().slice(0, 10); escribeMios(a); puerta();
  }
  /** La puerta del librero en la primera pantalla: tus últimos cinco lomos. */
  function puerta() {
    var b = $id('barraLibrero'), a = mios(); if (!b) return; b.classList.toggle('visible', vivo && a.length > 0); if (!a.length) return;
    b.innerHTML = '<span>' + a.slice(-4).map(function (x) { return '<i style="height:' + (12 + alto(x.c) * 4).toFixed(1) + 'px;--c:' + x.k[2] + ';--u:' + x.k[0] + '"></i>'; }).join('') + '</span><b>' + a.length + '</b>'; b.setAttribute('aria-label', di('puerta', { n: a.length === 1 ? di('libro1') : di('libros', { n: a.length }) }));
  }
  /** Cada libro tiene su estatura, siempre la misma: de 0 a 1. */
  function alto(c) { for (var h = 7, i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) % 9973; return (h % 101) / 100; }

  /* ---------- lo que se ve ---------- */
  function crea() {
    if (raiz) return; raiz = document.createElement('section'); raiz.id = 'libroT'; raiz.hidden = true; raiz.setAttribute('aria-label', 'Triggui');
    raiz.innerHTML = '<button type="button" class="lt-atras" data-q="atras"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>'
      + '<div class="lt-capa lt-fuera lt-mesa" data-q="mesa"><canvas class="lt-hojas" data-q="hojas" tabindex="0" role="slider" aria-valuemin="1" aria-valuemax="4" aria-valuenow="2"></canvas><div class="lt-cabeza" data-q="cabeza"><p class="lt-nombre" data-q="nombre"></p><h2 data-q="tit" aria-live="polite"></h2><p class="lt-como" data-q="como"></p><div class="lt-renglon" data-q="renglon1"></div></div><span class="lt-palabra" data-q="palabra" aria-hidden="true"></span><span class="lt-chispa" data-q="chispa" aria-hidden="true"></span><span class="lt-dedo" data-q="dedo"></span><i class="lt-pie" data-q="pie"></i></div>'
      + '<article class="lt-capa lt-fuera lt-pagina" data-q="pagina"><div class="lt-cornisa"><span class="lt-voz" data-q="voz"></span><i class="lt-disco" data-q="disco"></i></div><p class="lt-frase" data-q="frase" tabindex="-1"></p>'
      + '<div class="lt-tocado"><button type="button" class="lt-portada" data-q="portada"></button><div><small data-q="toco"></small><strong data-q="titulo"></strong><small data-q="autor"></small><button type="button" class="lt-trata" data-q="trata"></button></div></div>'
      + '<div class="lt-acciones" data-q="acciones"><button type="button" class="lt-boton lt-mandar" data-q="mandar"></button><a class="lt-boton lt-quiero" data-q="quiero" target="_blank" rel="noopener noreferrer"></a><button type="button" class="lt-boton lt-otra" data-q="mas"></button><button type="button" class="lt-cerrar" data-q="cerrar"></button><div class="lt-renglon" data-q="renglon2"></div><p class="lt-nota" data-q="nota"></p></div></article>'
      + '<div class="lt-capa lt-fuera lt-librero" data-q="librero"><h2 data-q="titLibrero" tabindex="-1"></h2><p class="lt-cuantos" data-q="cuantos"></p><div class="lt-repisas" data-q="repisas"></div><p class="lt-papel" data-q="papel"></p><div class="lt-chips"><button type="button" class="lt-si" data-q="otro"></button><button type="button" data-q="encanto"></button><button type="button" data-q="espiral"></button></div><p class="lt-juntos" data-q="juntos"></p></div>'
      + '<div class="lt-capa lt-fuera lt-sobre" data-q="sobre" role="dialog" aria-modal="true" hidden><div><h3 data-q="asi"></h3><div class="lt-globo"><div class="lt-estampa" data-q="estampa"></div><p><b data-q="mensaje"></b><small data-q="alTocar"></small></p></div><div class="lt-vias"><a class="lt-si" data-q="whatsapp" target="_blank" rel="noopener noreferrer"></a><button type="button" data-q="copiar"></button><button type="button" class="lt-ya-no" data-q="luego"></button></div></div></div>'
      + '<p class="lt-aviso lt-fuera" data-q="aviso" role="status"></p>';
    [].forEach.call(raiz.querySelectorAll('[data-q]'), function (e) { $[e.getAttribute('data-q')] = e; }); document.body.appendChild(raiz);
    var o = $id('barraMagicaOverlay'), b = document.createElement('button'); b.type = 'button'; b.id = 'barraLibrero'; if (o) o.appendChild(b); b.addEventListener('click', function () { verLibrero(true); }); $.barra = b;
    amarra();
  }
  /** Cambia de pantalla: la nueva entra y la otra se va. */
  function va(v, foco) {
    E.vista = v; html.setAttribute('data-libro', v); html.classList.toggle('lt-ancho', innerWidth >= 700 && innerHeight >= 560);
    ['mesa', 'pagina', 'librero'].forEach(function (c) { $[c].classList.toggle('lt-fuera', c !== v); }); ponRenglon();
    if (foco) setTimeout(function () { try { if (E.vista === v) foco.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  /** El renglón de quien necesita que lo escuchen (TrigguiAyuda) se ve en la pantalla en la que está. */
  function ponRenglon() { var r = $id('renglonTriggui'), d = E.vista === 'pagina' ? $.renglon2 : $.renglon1; if (r && d && r.parentNode !== d) d.appendChild(r); }
  function sueltaRenglon() { var r = $id('renglonTriggui'); if (r && raiz && raiz.contains(r)) document.body.appendChild(r); }
  var tAviso = 0; function avisa(t) { $.aviso.textContent = t; $.aviso.classList.remove('lt-fuera'); clearTimeout(tAviso); tAviso = setTimeout(function () { $.aviso.classList.add('lt-fuera'); }, 3400); }
  /** Si algo falla, esta capa se quita y quedan los cuatro bloques. */
  function falla(e) {
    vivo = false; try { console.error('[Triggui] libro:', e); track('libro_error', { message: String(e && e.message || e).slice(0, 80) }); } catch (x) {}
    try { sueltaRenglon(); html.classList.remove('con-libro', 'libro-vivo', 'lt-ancho', 'lt-sobrepuesto'); html.removeAttribute('data-libro'); if (raiz) raiz.hidden = true; M.corre = false; puerta(); } catch (x) {}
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
  function vibra(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ---------- 1 · el libro cerrado ---------- */
  function conMusica() { var m = E.libro._musica; return !!(m && m.candidatos && m.candidatos.length); }
  /** Dónde va el libro: debajo de lo que se lee y arriba del vinilo; lo que sobra se reparte en la sección áurea. */
  function medida() {
    var W = $.mesa.clientWidth, H = $.mesa.clientHeight, cab = $.cabeza, techo = cab.offsetTop + cab.offsetHeight, chispa = $.chispa.offsetHeight || 34; if (!W || !H) return null;
    // acostado, la palabra y su dibujito van a la izquierda, debajo de lo que se lee
    if (H <= 500 && W > H) { var h0 = H - 34 - chispa - 34, y = 13 + chispa + 8; return { W: W, H: H, cx: W * .691, y0: y, h: h0 / 1.05, w0: h0 / F, w1: Math.min(W * .618 - 44, h0), techo: techo, alto: techo + 34, px: cab.offsetLeft, chispa: 0, acostado: true }; }
    var pie = conMusica() ? $.pie.offsetTop : $.pie.offsetTop + $.pie.offsetHeight, zona = L.tope(H * .15, chispa + 58, 150), y0 = techo + zona, h = Math.max(110, Math.min((pie - 8 - y0) / 1.1, H * .5, 520, (W - 44) * F * .8)), sobra = Math.max(0, pie - 8 - y0 - h * 1.1); y0 += sobra * .382;
    return { W: W, H: H, cx: W / 2, y0: y0, h: h, w0: h / F, w1: Math.min(W - 44, h * .98), techo: techo, chispa: chispa, alto: techo + (y0 - chispa - 10 - techo) * .52 };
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
    if (E.vista !== 'mesa' && !M.abre) return false; var g = lienzo(); if (!g) return true; M.cuadros++; var dt = Math.min(.05, (t - (M.antes || t)) / 1000), se = descubierto(); M.antes = t; if (!M.m) M.m = medida(); var m = M.m, b = E.libro;
    if (se && !M.pinta) { M.pinta = t; if (!M.guia && !M.tocado && !QUIETO && E.abiertas.length === 0 && !M.solo) M.guia = t + (mios().length > 2 ? 4200 : 1500); }
    M.tinta = QUIETO || M.pintado ? 1 : M.pinta ? L.tope((t - M.pinta) / 900, 0, 1) : 0; if (M.tinta === 1) M.pintado = true;
    if (M.solo && E.trajo && se && M.pintado && !M.abre && !QUIETO) {
      var ss = (t - M.pinta - 600) / 1000, aa = (M.solo - .5) / 4, llega = L.suave(L.tope((ss - 2.1) / .9, 0, 1));
      if (ss > 0) { M.meta = 1; M.uu = (.5 + .37 * Math.sin(ss * 2.4)) * (1 - llega) + aa * llega; M.vv = .56 + Math.sin(ss * 3.1) * .05; $.dedo.style.opacity = L.suave(L.tope(ss / .4, 0, 1)) * (1 - L.suave(L.tope((ss - 3.1) / .3, 0, 1))); $.dedo.style.transform = 'translate(' + (m.cx - m.w1 / 2 + M.u * m.w1) + 'px,' + (m.y0 + M.v * m.h) + 'px) translate(-50%,-50%)'; if (ss > 3.4) { M.solo = 0; $.dedo.style.opacity = 0; suelta(true); } }
    } else if (M.solo && se && M.pintado && !M.abre && t > M.pinta + 700) { M.uu = (M.solo - .5) / 4; if (M.o < .02) M.u = M.uu; M.meta = 1; if (M.o > .93) { M.solo = 0; suelta(true); } }
    if (M.guia && !M.tocado) guia(t, m);
    var q = 1 - Math.exp(-dt * 13), r = 1 - Math.exp(-dt * 20); M.o += (M.meta - M.o) * q; M.u += (M.uu - M.u) * r; M.v += (M.vv - M.v) * r; if (QUIETO) { M.o = M.meta; M.u = M.uu; M.v = M.vv; }
    if (M.abre) M.ab = QUIETO ? 1 : L.tope((t - M.abre) / 640, 0, 1);
    var p = L.pinta(g, { c: b.colores, kids: kids() }, m, { o: M.o, u: M.u, v: M.v, ab: M.ab, leidas: E.abiertas, tinta: M.tinta }), k = L.parte(M.u), hoja = Math.floor(M.u * L.HOJAS);
    if (hoja !== M.hoja && M.o > .3 && M.tocado && t - ultimo > 16) { ultimo = t; papel(.05 + Math.min(.07, Math.abs(hoja - M.hoja) * .006), .045, 1700 + L.azar[Math.abs(hoja) % L.HOJAS] * 2600, 2600 + L.azar[Math.abs(hoja) % L.HOJAS] * 2400); } M.hoja = hoja;
    if (k !== M.k) { M.k = k; ponPalabra(k); if (M.tocado && M.o > .2) vibra(7); }
    var an = M.ancho / 2 + 18, x = m.acostado ? m.px + M.ancho / 2 : L.tope(p.fx, an, m.W - an), ver = L.suave(L.tope((M.o - .15) / .5, 0, 1)) * (1 - M.ab), y = m.alto - (1 - ver) * -10;
    $.palabra.style.opacity = ver; $.palabra.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'; $.chispa.style.opacity = ver; $.chispa.style.transform = (m.acostado ? 'translate(' + (m.px + M.ancho + 13) + 'px,' + y + 'px) translate(0,-50%)' : 'translate(' + p.fx + 'px,' + (m.y0 - 8 - m.h * .02 + (1 - ver) * 26) + 'px) translate(-50%,-100%)') + ' scale(' + (.5 + ver * .5) + ')';
    if (M.abre && M.ab >= .16 && !M.puesta) { M.puesta = true; ponPagina(p.fx, m.y0 + m.h / 2, m.w1 * .1, m.h * .5); }
    if (M.ab >= 1) return false;
    return !!(M.abre || M.solo || M.tinta < 1 || !se || (M.guia && !M.tocado) || M.dedo !== null || Math.abs(M.meta - M.o) > .002 || Math.abs(M.uu - M.u) > .0004 || Math.abs(M.vv - M.v) > .002);
  }
  function ponPalabra(k) { var p = pagina(E.libro, k); $.palabra.textContent = p.palabra; $.chispa.textContent = p.emoji; $.palabra.style.color = kids() ? '#000' : L.claro(E.libro.colores[k]); $.palabra.style.fontSize = ''; M.ancho = $.palabra.offsetWidth; $.hojas.setAttribute('aria-valuenow', k + 1); $.hojas.setAttribute('aria-valuetext', p.palabra);
    // Una palabra larga se hace chica: acostado, cabe con su dibujito antes del libro; parado, de orilla a orilla
    var m = M.m, hay = m ? (m.acostado ? m.cx - m.w1 / 2 - m.px - 23 - $.chispa.offsetWidth : m.W - 36) : 0; if (hay > 0 && M.ancho > hay) { $.palabra.style.fontSize = Math.floor(parseFloat(getComputedStyle($.palabra).fontSize) * hay / M.ancho) + 'px'; M.ancho = $.palabra.offsetWidth; } }
  /** Nadie ha tocado: un dedo de luz pasa por las hojas y enseña cómo se hace. Tres vueltas, y descansa. */
  function guia(t, m) {
    var s = (t - M.guia) / 1000; if (s < 0) return; var vuelta = s % 6.2, a = L.tope((vuelta - .35) / 3.1, 0, 1), si = vuelta < 3.9; M.uu = .1 + .8 * L.suave(a); M.vv = .56 + Math.sin(a * 5) * .05; M.meta = si ? .92 : 0;
    var op = si ? L.suave(L.tope(vuelta / .35, 0, 1)) * (1 - L.suave(L.tope((vuelta - 3.5) / .4, 0, 1))) : 0; $.dedo.style.opacity = op; $.dedo.style.transform = 'translate(' + (m.cx - m.w1 / 2 + M.u * m.w1) + 'px,' + (m.y0 + M.v * m.h) + 'px) translate(-50%,-50%)';
    if (s > 18.6) { M.guia = 0; M.tocado = false; M.meta = 0; M.uu = .5; M.vv = .5; $.dedo.style.opacity = 0; }
  }
  function sinGuia() { M.guia = 0; $.dedo.style.opacity = 0; }
  /** Lo que se lee arriba del libro. */
  function letrero() {
    var q = 4 - E.abiertas.length, otra = E.abiertas.length > 0; $.nombre.textContent = EN.nombra ? titulo(E.libro).split(/:\s/)[0] : ''; $.tit.textContent = otra ? di('otra') : E.amigo ? di('amigo') : di('abre'); $.como.textContent = otra ? (q === 1 ? di('queda') : di('quedan', { n: q })) : E.amigo ? di('delAmigo') : di(RATON ? 'raton' : 'como');
    $.cabeza.classList.toggle('lt-duda', !!E.duda); $.cabeza.classList.toggle('lt-larga', E.duda.length > 34); if (E.duda) { $.nombre.textContent = ''; $.tit.textContent = E.duda; $.como.textContent = di(E.trajo ? 'loAbre' : 'aVer'); }
    $.hojas.setAttribute('aria-label', di('lienzo')); $.atras.setAttribute('aria-label', di('volver')); M.m = null; M.k = -1;
  }
  function mesa(solo) { Object.assign(M, { o: 0, meta: 0, u: .5, v: .5, uu: .5, vv: .5, ab: 0, abre: 0, k: -1, antes: 0, tocado: false, puesta: false, soltando: false, guia: 0, dedo: null, solo: solo || 0, pinta: 0, pintado: E.abiertas.length > 0 }); sinGuia(); letrero(); va('mesa'); M.m = null; anima(); }
  function donde(e) { var r = $.hojas.getBoundingClientRect(), m = M.m || (M.m = medida()); M.uu = L.tope((e.clientX - r.left - (m.cx - m.w1 / 2)) / m.w1, .012, .988); M.vv = L.tope((e.clientY - r.top - m.y0) / m.h, .08, .92); }
  /** Se soltó: ahí se abre. */
  function suelta(ya) { if (M.abre || M.soltando) return; sinGuia(); M.soltando = true; setTimeout(cuida(function () { if (M.abre || E.vista !== 'mesa') return; E.k = L.parte(M.uu); M.u = M.uu; M.abre = performance.now(); papel(.2, .42, 700, 3200); vibra(16); anima(); }), !ya && M.o < .55 ? 190 : 0); }

  /* ---------- 2 · la página que te tocó ---------- */
  function ponPagina(x, y, rx, ry) {
    var p = $.pagina, r = p.getBoundingClientRect(), q = raiz.getBoundingClientRect(), nueva = E.abiertas.indexOf(E.k) < 0; if (nueva) E.abiertas.push(E.k); escribe();
    p.classList.remove('lt-abre', 'lt-ya'); if (x === undefined || QUIETO) p.classList.add('lt-ya'); else { p.style.setProperty('--x', (x - (r.left - q.left)) + 'px'); p.style.setProperty('--y', (y - (r.top - q.top)) + 'px'); p.style.setProperty('--rx', rx + 'px'); p.style.setProperty('--ry', ry + 'px'); void p.offsetWidth; p.classList.add('lt-abre'); }
    p.scrollTop = 0; va('pagina', $.frase); $.mesa.classList.remove('lt-fuera'); setTimeout(function () { if (E.vista === 'pagina') $.mesa.classList.add('lt-fuera'); }, 640); lugarDelVinilo();
    if (nueva) { apunta(); revela(); mide('hoja_abierta', { n: E.abiertas.length }); }
  }
  /** Lo que dice la página, en el idioma de ahora. */
  function escribe() {
    var b = E.libro, k = E.k, p = pagina(b, k), quedan = 4 - E.abiertas.length, n = p.linea.split(/\s+/).length + 1, t = titulo(b); viste();
    $.voz.textContent = E.duda || p.palabra; $.pagina.classList.toggle('lt-conduda', !!E.duda); TrigguiAcento.pinta($.frase, (p.emoji ? p.emoji + ' ' : '') + p.linea, p.marca, ''); $.pagina.style.setProperty('--ficha', (.32 + n * .05 + 1.1) + 's');
    $.toco.textContent = E.trajo || di(E.duda ? como(p) : 'toco'); $.titulo.textContent = t; $.titulo.classList.toggle('lt-largo', t.length > 40); $.autor.textContent = di('de', { a: b.autor }); $.trata.textContent = di('trata'); $.portada.setAttribute('aria-label', di('portada', { t: t })); ponPortada(b);
    $.mandar.textContent = di(E.trajo && !E.dioGracias ? 'gracias' : 'mandar'); $.quiero.textContent = di('quiero'); $.mas.textContent = E.duda ? di('otraDuda') : quedan ? di('mas') : di('todas'); $.mas.disabled = !quedan && !E.duda; $.cerrar.textContent = di('cerrar'); $.nota.textContent = di('nota'); ligaDeCompra(); cabe();
  }
  function ponPortada(b) {
    var de = clave(b) + (b.__en ? '.en' : ''), im; if ($.portada.getAttribute('data-de') === de) return; $.portada.setAttribute('data-de', de); $.portada.textContent = ''; $.pagina.classList.remove('lt-sin');
    im = typeof __imgPortada === 'function' ? __imgPortada(b, '89px', function () { $.pagina.classList.add('lt-sin'); }) : null; if (!im) { $.pagina.classList.add('lt-sin'); return; } im.alt = ''; if (b.portada_app && b.portada_app.w > 0 && b.portada_app.h > 0) im.style.aspectRatio = b.portada_app.w + '/' + b.portada_app.h;   // su lugar, desde antes de que llegue
    im.addEventListener('load', cabe); $.portada.appendChild(im);
  }
  /** La línea baja de tamaño hasta que todo cabe sin deslizar. */
  function cabe() { var f = $.frase, p = $.pagina; if (raiz.hidden || !p.clientHeight) return; f.style.fontSize = ''; var a = $.acciones, pie = parseFloat(getComputedStyle(p).paddingBottom) || 0, sobra = function () { return Math.max(a.offsetTop + a.offsetHeight, f.offsetTop + f.offsetHeight) + pie > p.clientHeight + 1; };   // con offsetTop: lo que todavía viene subiendo no cuenta
    for (var t = parseFloat(getComputedStyle(f).fontSize); sobra() && t > 20; ) { t -= 1; f.style.fontSize = t + 'px'; } if (E.vista === 'pagina') lugarDelVinilo(); }
  /** El vinilo es el de siempre; aquí va junto a la palabra. */
  function lugarDelVinilo() { var d = $.disco.getBoundingClientRect(), p = $.pagina.getBoundingClientRect(), s = html.style; if (!d.width) return; s.setProperty('--lt-vt', (d.top + $.pagina.scrollTop) + 'px'); s.setProperty('--lt-vr', (innerWidth - d.right) + 'px'); s.setProperty('--lt-vl', Math.max(8, p.left + 13) + 'px'); }
  /** La primera página cuenta como abrir el libro: debajo se revelan los bloques, igual que cuando alguien los toca. */
  function revela() { try { if (!revealed && grid.children[portIdx]) grid.children[portIdx].click(); } catch (e) {} }

  /* ---------- quererlo y mandarlo ---------- */
  function compra() {
    var suya = EN.compra && EN.compra(); if (suya) return suya;
    var t = window.TrigguiTiendas, b = E.libro, lugar = kids() ? 'ninos' : 'app', c = b.tienda_compra || {}, u; if (t) return t.comprar(b, ingles() ? 'en' : 'es', t.enMexico(), lugar, clave(b));
    u = /^https:\/\/(casadelibro\.com\.mx|www\.gandhi\.com\.mx)\//.test(String(c.url || '')) ? String(c.url).split('?')[0].split('#')[0] : 'https://www.gandhi.com.mx/?query=' + encodeURIComponent(b.titulo);   // sin /tiendas.js: la tienda del libro o la búsqueda
    return { url: u + (u.indexOf('?') < 0 ? '?' : '&') + 'utm_source=triggui&utm_medium=referral&utm_campaign=comprar&utm_content=' + encodeURIComponent(clave(b)) + '&utm_term=' + lugar, tienda: /gandhi/.test(u) ? 'gandhi' : 'casadelibro' };
  }
  function ligaDeCompra() { if (!E.libro || !$.quiero) return; var c = compra(); $.quiero.href = c.url; $.quiero.setAttribute('data-tienda', c.tienda || ''); }
  /** La liga que se manda: en WhatsApp enseña la página que te tocó y, al tocarla, sale el mismo libro cerrado. */
  function liga() { return 'https://triggui.com/' + (ingles() ? 'en/' : '') + (kids() ? 'kids/' : '') + 'l/' + clave(E.libro) + '/' + (E.k + 1); }
  function dicho() { return E.duda ? di(E.trajo ? 'mensajeTrajo' : 'mensajeDuda', { q: E.duda }) : di('mensaje'); }
  /** Un toque, y a quien abrió el libro le llega un gracias. Nada más: aquí no se platica. */
  function gracias() { E.dioGracias = true; var r = $.mandar.getBoundingClientRect(); vibra(12); try { for (var i = 0; i < 9; i++) createFloatingHeart(r.left + r.width / 2, r.top); } catch (e) {} avisa(di('graciasYa')); mide('gracias'); setTimeout(cuida(function () { $.mandar.textContent = di('mandar'); }), 900); }
  function manda() {
    var u = liga(), t = dicho();
    if (navigator.share) { navigator.share({ text: t, url: u }).then(function () { mide('hoja_mandada', { medio: 'sistema' }); }, function (e) { if (!e || e.name !== 'AbortError') sobre(u, t); }); return; }
    sobre(u, t);
  }
  function sobre(u, t) {
    var p = pagina(E.libro, E.k), i = p.marca ? p.linea.indexOf(p.marca) : -1; $.asi.textContent = di('asi'); $.estampa.innerHTML = '<b aria-hidden="true">' + esc(p.emoji) + '</b><span>' + (i < 0 ? esc(p.linea) : esc(p.linea.slice(0, i)) + '<mark>' + esc(p.marca) + '</mark>' + esc(p.linea.slice(i + p.marca.length))) + '</span>';
    $.mensaje.textContent = t; $.alTocar.textContent = di('alTocar'); $.whatsapp.textContent = di('whatsapp'); $.copiar.textContent = di('copiar'); $.luego.textContent = di('luego'); $.sobre.setAttribute('aria-label', di('mandar'));
    // En la app de las tiendas, WhatsApp no se puede abrir desde aquí: su contenedor contestaría «Sin conexión». Ahí se copia la liga y se pega donde sea.
    var instalada = !!window.ReactNativeWebView; $.whatsapp.hidden = instalada; $.copiar.classList.toggle('lt-si', instalada); $.copiar.parentNode.classList.toggle('lt-solo', instalada);
    var x = encodeURIComponent(t + ' ' + u); $.whatsapp.href = /iPhone|iPad|Android/i.test(navigator.userAgent) ? 'https://wa.me/?text=' + x : 'https://web.whatsapp.com/send?text=' + x; $.copiar.setAttribute('data-liga', t + ' ' + u);
    $.sobre.hidden = false; void $.sobre.offsetWidth; $.sobre.classList.remove('lt-fuera'); html.classList.add('lt-sobrepuesto'); (instalada ? $.copiar : $.whatsapp).focus({ preventScroll: true });
  }
  function cierraSobre() { $.sobre.classList.add('lt-fuera'); html.classList.remove('lt-sobrepuesto'); setTimeout(function () { $.sobre.hidden = true; }, 420); $.mandar.focus({ preventScroll: true }); }
  function copia(t) {
    var bien = function () { cierraSobre(); avisa(di('copiado')); mide('hoja_mandada', { medio: 'copiar' }); }, viejo = function () { var a = document.createElement('textarea'), ok = false; a.value = t; a.style.cssText = 'position:fixed;opacity:0'; raiz.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); if (ok) bien(); else { $.alTocar.textContent = t; $.alTocar.style.userSelect = 'all'; avisa(di('noCopio')); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(bien, viejo); else viejo();
  }

  /* ---------- 3 · tu librero ---------- */
  function repisas(cae) {
    var a = mios(), libre = Math.min(680, innerWidth - 42) - 16, porFila = Math.max(4, Math.floor((libre + 5) / 47)), filas = [], h = '', i, en = ingles(), hoy = {}, d = (window.__TRIGGUI_DATA__ || {}).libros || []; d.concat(E.libro || []).forEach(function (b) { hoy[clave(b)] = b; });
    for (i = 0; i < a.length; i += porFila) filas.unshift(a.slice(i, i + porFila)); if (!filas.length) filas.push([]);
    filas.forEach(function (f, n) {
      h += '<div class="lt-repisa">' + f.map(function (x) {
        var t = (en && x.e) || x.t, c = L.rgb(x.k[2]), claro = contra(c, [255, 255, 255]) < 4.5 && contra(c, [17, 17, 17]) >= 4.5, toca = EN.reabre || hoy[x.c], tag = toca ? 'button type="button" data-libro="' + esc(x.c) + '" aria-label="' + esc(di('abrirlo', { t: t })) + '"' : 'div title="' + esc(t) + '"';
        return '<' + tag + ' class="lt-lomo' + (x.c === cae ? ' lt-cae' : '') + '" style="--alto:' + Math.round(78 + alto(x.c) * 20) + '%;--c:' + x.k[2] + ';--u:' + x.k[0] + ';--v:' + x.k[1] + ';--k:' + (claro ? '#111' : '#fff') + ';--z:' + (t.length > 34 ? 10.5 : t.length > 20 ? 11.5 : 13) + 'px"><span>' + esc(t.split(/:\s/)[0]) + '</span></' + (toca ? 'button' : 'div') + '>';
      }).join(''); if (n === 0) for (i = f.length; i < Math.min(porFila, Math.max(6, f.length + 1)); i++) h += '<i class="lt-hueco" aria-hidden="true" style="--alto:' + Math.round(74 + alto('h' + i) * 20) + '%;opacity:' + Math.max(.25, .9 - (i - f.length) * .15).toFixed(2) + '"></i>';
      h += '</div>';
    });
    $.repisas.innerHTML = h;
  }
  function librero(cae) {
    var n = mios().length, g = null; try { g = getLocal('global_total_cached', null); } catch (e) {} $.titLibrero.textContent = di('librero'); $.cuantos.textContent = (n === 1 ? di('uno') : di('varios', { n: n })) + ' ' + di('manana'); $.papel.textContent = di('papel'); $.otro.textContent = di('otro'); $.encanto.textContent = '😍 ' + di('encanto'); $.espiral.textContent = '🌀 ' + di('espiral');
    $.juntos.textContent = typeof g === 'number' && g > 0 ? di('juntos', { n: g.toLocaleString(ingles() ? 'en-US' : 'es-MX') }) : ''; $.atras.setAttribute('aria-label', di('volver')); $.encanto.hidden = $.otro.hidden = !E.libro || raiz.classList.contains('lt-encima'); repisas(cae);
  }
  function cierra() { var c = clave(E.libro), cae = E.nuevo === c ? c : ''; E.nuevo = ''; try { if (window.__vinilo) window.__vinilo.apaga(); } catch (e) {} librero(cae); $.librero.scrollTop = 0; va('librero', $.titLibrero); if (cae) setTimeout(function () { papel(.16, .12, 260, 180); vibra(12); }, QUIETO ? 0 : 490); mide('libro_cerrado', { total: mios().length }); }
  /** Desde la primera pantalla: el librero encima, y de regreso a la pregunta. */
  function verLibrero(desde) { if (!vivo) return; crea(); raiz.hidden = false; raiz.inert = false; raiz.classList.toggle('lt-encima', !!desde); if (!E.libro) try { E.libro = libro; } catch (e) {} if (E.libro) viste(); html.classList.add('con-libro'); librero(''); $.librero.scrollTop = 0; va('librero', $.titLibrero); mide('librero_visto', { total: mios().length }); }
  /** Un libro de tu librero, otra vez: con las páginas que ya leíste descoloridas. */
  function reabre(c) {
    if (EN.reabre) { EN.reabre(c); return; }
    var d = ((window.__TRIGGUI_DATA__ || {}).libros || []).concat(E.libro || []), b = d.filter(function (x) { return clave(x) === c; })[0]; if (!b) return; var o = $id('barraMagicaOverlay');
    libro = b; E.amigo = false; render(); try { if (window.__trigguiDado) window.__trigguiDado.reconstruir(b, ''); } catch (e) {} try { updateBadge(); } catch (e) {}
    if (raiz.classList.contains('lt-encima')) { html.classList.remove('mood-active'); if (o) { o.classList.remove('visible'); o.style.display = 'none'; } raiz.classList.remove('lt-encima'); } mide('libro_otra_vez'); abre();
  }

  /* ---------- entrar, salir y volver ---------- */
  /** Las páginas de este libro que ya leyó en este aparato. Si ya fueron las cuatro, empieza de nuevo. */
  function leidas(b) { var x = mio(clave(b)), h = x && Array.isArray(x.h) ? x.h.filter(function (k) { return k >= 0 && k < 4; }) : []; return h.length >= 4 ? [] : h; }
  /** Ya hay libro (`libro`, el de la app): sale cerrado. */
  /** `x.duda` es lo que le preguntaron: el libro sale con esa pregunta arriba y ninguna página leída. */
  function abre(x) {
    if (!vivo) return; var b = null; try { b = libro; } catch (e) {} if (!b) return; crea();
    if (!sirve(b)) { fuera(); return; }   // un libro que no trae sus cuatro páginas: los bloques, como siempre
    var deLiga = pide && clave(b) === pide; E.libro = b; E.k = 0; E.nuevo = ''; E.amigo = !!(deLiga && viene === 'amigo' && !pideHoja); E.abiertas = deLiga && pideHoja ? leidas(b).filter(function (k) { return k !== pideHoja - 1; }) : leidas(b); E.de = deLiga ? viene || 'liga' : deLaPregunta(); E.duda = x && typeof x.duda === 'string' ? x.duda : ''; if (E.duda) E.abiertas = []; E.trajo = x && typeof x.trajo === 'string' ? x.trajo : ''; E.dioGracias = false;
    raiz.hidden = false; raiz.inert = false; html.classList.add('con-libro'); if (!$.sobre.hidden) { $.sobre.hidden = true; $.sobre.classList.add('lt-fuera'); html.classList.remove('lt-sobrepuesto'); } viste(); mesa(deLiga ? pideHoja : E.trajo ? L.tope(Math.floor(x.hoja) || 1, 1, 4) : 0); if (deLiga) { pide = ''; pideHoja = 0; }
    var ya = M.cuadros; setTimeout(function () { if (vivo && !document.hidden && E.vista === 'mesa' && M.cuadros === ya) requestAnimationFrame(function () { requestAnimationFrame(function () { if (vivo && E.vista === 'mesa' && M.cuadros === ya) falla(new Error('no pintó')); }); }); }, 2500);
  }
  function deLaPregunta() { try { return (window.TrigguiPregunta && TrigguiPregunta.medida().de) || 'app'; } catch (e) { return 'app'; } }
  /** Quita la capa y deja lo de abajo. */
  function fuera() { if (!raiz) return; sueltaRenglon(); raiz.hidden = true; raiz.classList.remove('lt-encima'); html.classList.remove('con-libro', 'lt-ancho', 'lt-sobrepuesto'); html.removeAttribute('data-libro'); E.vista = ''; M.corre = false; }
  function aLaPregunta() {
    if (raiz.classList.contains('lt-encima')) { fuera(); var b = $id('barraLibrero'); if (b) b.focus({ preventScroll: true }); return; }
    track('lupa_reinvoke_clicked'); BarraMagica.openOverlay(true);
  }
  /** Al ir a la tienda o a la Espiral dentro de la app de las tiendas, la página se recarga: con esto regresa a la misma pantalla. */
  function foto() { return vivo && E.vista && raiz && !raiz.hidden ? { v: E.vista, k: E.k, a: E.abiertas.slice(), de: E.de } : null; }
  function repone(x) { if (!vivo || !x || !/^(mesa|pagina|librero)$/.test(x.v)) return; try { crea(); if (!sirve(libro)) return; E.libro = libro; E.k = x.k || 0; E.abiertas = (x.a || []).slice(); E.de = x.de || 'app'; raiz.hidden = false; html.classList.add('con-libro'); viste(); if (x.v === 'pagina') { E.vista = 'pagina'; ponPagina(); } else if (x.v === 'librero') { librero(''); va('librero'); } else mesa(0); } catch (e) { falla(e); } }
  /** Cambió el idioma: la misma pantalla, dicha en el otro. */
  function traduce() { puerta(); if (!vivo || !raiz || raiz.hidden || !E.libro) return; viste(); if (E.vista === 'mesa') { letrero(); anima(); } else if (E.vista === 'pagina') { $.pagina.classList.add('lt-ya'); escribe(); } else librero(''); if (!$.sobre.hidden) sobre(liga(), dicho()); }
  /** La liga que manda un amigo, el WhatsApp o el correo: el libro sale en cuanto llega el catálogo, sin pasar por la pregunta. */
  function listo() {
    if (!vivo || !pide) return; var d = (window.__TRIGGUI_DATA__ || {}).libros || [], hay = d.some(function (b) { return clave(b) === pide; }); setTimeout(function () { try { history.replaceState(null, '', location.pathname); } catch (e) {} }, 5000);
    if (!hay) { aSuPagina(pide); pide = ''; return; } BarraMagica.submit(MARCA + pide); setTimeout(function () { if (raiz) raiz.classList.remove('lt-encima'); }, 1700);
  }
  /** Ese libro ya no está en el catálogo, pero su página sí (hay 60 así): ahí se abre. Si tampoco tiene página, la pregunta, como siempre. */
  function aSuPagina(c) {
    var va = '/' + (kids() ? 'kids/' : '') + 't/' + encodeURIComponent(c) + '/', w = { amigo: '?w=c', whatsapp: '?w=s', correo: '?w=e' }[viene] || '', sigue = function (l) { if (!l.length) { fuera(); return; } fetch(l[0], { method: 'HEAD' }).then(function (r) { if (r.ok) location.replace(l[0] + w); else sigue(l.slice(1)); }, fuera); };
    sigue(ingles() ? [va + 'en/', va] : [va]);
  }
  function es(q) { return String(q || '').indexOf(MARCA) === 0; }
  function elegir(libros, q) { if (!es(q)) return null; var c = String(q).slice(MARCA.length); for (var i = 0; i < libros.length; i++) if (clave(libros[i]) === c) return { libro: libros[i], index: i, score: 1, reason: 'liga' }; return null; }

  function amarra() {
    var c = $.hojas, suave = cuida;
    c.addEventListener('pointerdown', suave(function (e) { if (M.abre || M.soltando || e.button > 0) return; e.preventDefault(); despierta(); if (M.solo && E.trajo) return; try { c.setPointerCapture(e.pointerId); } catch (x) {} M.solo = 0; M.tocado = true; sinGuia(); M.dedo = e.pointerId; donde(e); if (M.o < .12) { M.u = M.uu; M.v = M.vv; } M.meta = 1; anima(); }));
    c.addEventListener('pointermove', suave(function (e) { if (M.abre || M.soltando || (M.solo && E.trajo)) return; if (M.dedo === e.pointerId) donde(e); else if (e.pointerType === 'mouse' && M.dedo === null) { M.solo = 0; M.tocado = true; sinGuia(); donde(e); M.meta = .8; } else return; anima(); }));
    c.addEventListener('pointerup', suave(function (e) { if (M.dedo !== e.pointerId) return; M.dedo = null; despierta(); donde(e); suelta(); anima(); }));
    c.addEventListener('pointercancel', suave(function () { M.dedo = null; if (!M.abre) M.meta = 0; anima(); })); c.addEventListener('pointerleave', suave(function () { if (M.dedo === null && !M.abre && !M.soltando && M.tocado) { M.meta = 0; anima(); } }));
    c.addEventListener('keydown', suave(function (e) { if (M.abre || M.soltando || (M.solo && E.trajo)) return; var s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (s) { e.preventDefault(); M.solo = 0; if (!M.tocado) { M.tocado = true; sinGuia(); M.uu = M.u = s > 0 ? .125 : .875; } else M.uu = (L.tope(L.parte(M.uu) + s, 0, 3) + .5) / 4; M.vv = .5; M.meta = 1; anima(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); despierta(); if (!M.tocado) { M.uu = M.u = .375; } M.tocado = true; M.meta = 1; suelta(); anima(); } }));
    $.atras.addEventListener('click', suave(aLaPregunta)); $.mandar.addEventListener('click', suave(function () { if (E.trajo && !E.dioGracias) gracias(); else manda(); })); $.cerrar.addEventListener('click', suave(cierra));
    $.mas.addEventListener('click', suave(function () { if (E.duda) { aLaPregunta(); return; } mide('libro_otra_pagina'); mesa(0); setTimeout(function () { try { $.hojas.focus({ preventScroll: true }); } catch (e) {} }, 60); }));
    var tarjeta = suave(function () { try { if (window.__tarjetaPuedeAbrir && !window.__tarjetaPuedeAbrir()) return; } catch (e) {} btnShare.click(); }); $.trata.addEventListener('click', tarjeta); $.portada.addEventListener('click', tarjeta);
    $.quiero.addEventListener('click', suave(function (e) { var a = $.quiero; if (a.getAttribute('data-va')) { e.preventDefault(); return; } a.setAttribute('data-va', '1'); a.textContent = di('abriendo'); vibra(15); try { if (document.body.classList.contains('webview')) window.__trigguiFotoTarjeta(true); } catch (x) {} mide('comprar_clicked', { tienda: a.getAttribute('data-tienda') || '' }); setTimeout(function () { a.removeAttribute('data-va'); a.textContent = di('quiero'); }, 4000); }));
    $.whatsapp.addEventListener('click', suave(function () { mide('hoja_mandada', { medio: 'whatsapp' }); setTimeout(cierraSobre, 300); })); $.copiar.addEventListener('click', suave(function () { copia($.copiar.getAttribute('data-liga')); })); $.luego.addEventListener('click', suave(cierraSobre)); $.sobre.addEventListener('click', suave(function (e) { if (e.target === $.sobre) cierraSobre(); }));
    $.otro.addEventListener('click', suave(function () { btnOtro.click(); })); $.espiral.addEventListener('click', suave(function () { btnEspiral.onclick(); }));
    $.encanto.addEventListener('click', suave(function () { var r = $.encanto.getBoundingClientRect(), n = document.querySelectorAll('.floating-heart').length; for (var i = 0; i < 8; i++) createFloatingHeart(r.left + r.width / 2, r.top); [].slice.call(document.querySelectorAll('.floating-heart'), n).forEach(function (x) { x.style.zIndex = 700; }); btnLike.onclick(); }));
    $.repisas.addEventListener('click', suave(function (e) { var b = e.target.closest('[data-libro]'); if (b) reabre(b.getAttribute('data-libro')); }));
    $.pagina.addEventListener('scroll', function () { if (E.vista === 'pagina') html.style.setProperty('--lt-vt', $.disco.getBoundingClientRect().top + 'px'); }, { passive: true });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && raiz && !raiz.hidden && !$.sobre.hidden) cierraSobre(); });
    addEventListener('resize', suave(function () { if (!raiz || raiz.hidden) return; html.classList.toggle('lt-ancho', innerWidth >= 700 && innerHeight >= 560); M.m = null; M.k = -1; if (E.vista === 'mesa') anima(); else if (E.vista === 'pagina') cabe(); else repisas(''); }));
    addEventListener('trigguitiendas', function () { try { ligaDeCompra(); } catch (e) {} });
    new MutationObserver(function () { setTimeout(suave(traduce), 0); }).observe(html, { attributes: true, attributeFilter: ['lang'] });
    new MutationObserver(puerta).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    var o = $id('barraMagicaOverlay'); if (o) new MutationObserver(function () { if (raiz.hidden || raiz.classList.contains('lt-encima')) return; var tapa = o.classList.contains('visible'); raiz.inert = tapa; if (tapa) M.corre = false; else anima(); }).observe(o, { attributes: true, attributeFilter: ['class'] });
    var r = $id('renglonTriggui'); if (r) new MutationObserver(suave(function () { if (raiz.hidden) return; M.m = null; if (E.vista === 'mesa') anima(); else if (E.vista === 'pagina') cabe(); })).observe(r, { attributes: true, attributeFilter: ['class'], childList: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { M.m = null; if (E.vista === 'pagina') cabe(); });
  }

  if (vivo) try {
    html.classList.add('libro-vivo'); crea(); puerta();
    if (pide && !EN.busca) { raiz.classList.add('lt-encima'); raiz.hidden = false; html.classList.add('con-libro'); E.amigo = viene === 'amigo' && !pideHoja; var gris = kids() ? '#EDEDF2' : '#3A3A42'; E.libro = { titulo: ' ', colores: [gris, gris, gris, gris], palabras: ['', '', '', ''], frases: ['', '', '', ''], _musica: { candidatos: [1] } }; Object.assign(M, { pinta: 0, pintado: false }); letrero(); va('mesa'); anima(); }
  } catch (e) { falla(e); }
  return { vivo: function () { return vivo; }, abre: cuida(abre), fuera: function () { try { fuera(); } catch (e) {} }, foto: foto, repone: repone, listo: cuida(listo), es: es, elegir: elegir, clave: clave, tintes: tintes, pagina: pagina, estado: function () { return { vista: E.vista, k: E.k, abiertas: E.abiertas.slice(), titulo: E.libro && E.libro.titulo, de: E.de, corre: M.corre, m: M.m, cuadros: M.cuadros }; } };
})();
