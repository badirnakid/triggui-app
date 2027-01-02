/* 🌀 TU ESPIRAL. Tus libros en una hélice: cada vuelta lleva trece, como un trimestre de lunes, y sube el diámetro entre φ. Es una sola, con clave o sin ella; la página (index.html) arma la lista en
   window.__PREVIEW_DATA__ y aquí se acomoda, se mueve y se abre. SVG y JavaScript, sin nada más, y solo se dibujan los que se ven. Nació de la espiral de los clientes de Trestme; aquí queda lo que Triggui usa. */
'use strict';
(function () {
  var PHI = (1 + Math.sqrt(5)) / 2, VUELTA = 13, PASO = Math.PI * 2 / VUELTA, VENTANA = VUELTA * 1.12, NS = 'http://www.w3.org/2000/svg', QUIETO = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var T = window.pvT || function (es) { return es; }, app = document.getElementById('app'), raiz = document.documentElement.style, lista = [], guardados = 0;
  var camK = 0, cx = 0, cxVa = 0, cy = 0, R = 140, RY = 46, dz = 22, vivos = {}, anillos = {}, focoK = -1, moviendo = false, tocado = 0, subiendo = false, piso = 1e9, techo = 0, techoVa = 0, lado = false;

  /* ---------- las piezas ---------- */
  function mk(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function el(id, html) { var e = document.createElement('div'); e.id = id; if (html) e.innerHTML = html; app.appendChild(e); return e; }
  var svg = mk('svg', { id: 'lienzo', 'aria-hidden': 'true' }), gHilo = mk('g', {}), gTinte = mk('g', {}), gAnillos = mk('g', {}), gNodos = mk('g', {}), gFiesta = mk('g', {}), hilos = [], tintes = []; app.appendChild(svg); [gHilo, gTinte, gAnillos, gNodos, gFiesta].forEach(function (g) { svg.appendChild(g); });
  var cuantos = el('hud-datos', '<p id="hud-pcap" role="status"></p>').firstChild, cima = el('cima', '<p class="c-senal"></p>'), frase = cima.firstChild;
  var foco = el('foco', '<div class="f-in"><div class="f-lienzo"><div class="f-abre" role="button" tabindex="0"><img class="f-portada" alt="" decoding="sync"></div><button id="f-check" class="f-check" type="button"></button></div></div>'), abreB = foco.querySelector('.f-abre'), portada = foco.querySelector('.f-portada'), corazon = foco.querySelector('#f-check');
  var flecha = function (d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }, flechas = el('flechas', '<button id="fl-arriba" type="button">' + flecha('M5 15l7-7 7 7') + '</button><button id="fl-abajo" type="button">' + flecha('M5 9l7 7 7-7') + '</button>'), aviso = el('toast'); aviso.setAttribute('role', 'status');

  /* ---------- dónde va cada uno ---------- */
  function mide() {
    var W = innerWidth, H = innerHeight; svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    // Acostado, en un teléfono o en una computadora: la hélice a la izquierda; su frase y su portada, a la derecha y a la misma altura que el libro de enfrente. De pie: la frase arriba, la hélice en medio y la portada abajo.
    var tira = W > H && H <= 500, bajo = portada, y0 = svg.getBoundingClientRect().top, alto; lado = tira || (W >= 700 && W >= H * 1.25); if (lado) bajo = document.getElementById('puenteGuardados') || portada; piso = bajo.getBoundingClientRect().top - y0;
    R = Math.min(Math.min(W, H) * .36, 190); cxVa = tira ? W * .27 : lado ? W / 2 - Math.min(W * .23, 270) : W / 2;
    // De pie mide 1.83 radios, de la orilla de abajo del libro de enfrente al más alto que se alcanza a ver, y cabe entera entre la frase, con dos renglones, y la portada: 12 de aire arriba y 34 abajo
    var dos = cima.getBoundingClientRect().top - y0 + 2.64 * (parseFloat(getComputedStyle(frase).fontSize) || 25) + 12;
    if (!lado) R = Math.min(R, (piso - 34 - dos) / 1.83); else if (!tira) R = Math.min(R, cxVa - 34);
    R = Math.max(100, R); RY = R * .34; dz = 2 * R / PHI / VUELTA; alto = (ALTO + 9) / 2 * 1.18 * Math.max(.78, Math.min(1.4, R / 140));
    cy = tira ? H * .44 : lado ? H * .6 - RY : Math.min(Math.max(H * .44, dos + 1.17 * R), piso - 34 - RY - alto); mideTecho(true);
    if (!moviendo) cx = cxVa; pide();
  }
  function lugar(k) { var a = (k - camK) * PASO, hondo = Math.cos(a); return { x: cx + R * Math.sin(a), y: cy - (k - camK) * dz + RY * hondo, hondo: hondo, s: .58 + .42 * (hondo + 1) / 2 }; }
  /** 1 enfrente y 0 en la orilla, con una curva suave. */
  function cerca(dk) { var t = Math.max(0, 1 - Math.abs(dk) / 13.5); return t * t * (3 - 2 * t); }
  /** La hélice no pasa por detrás de la portada ni de sus botones: lo que baja hasta ahí se pierde en lo negro. `y` es la orilla de arriba de cada cosa. */
  function seVe(y) { return Math.max(0, Math.min(1, (piso - 12 - y) / 30)); }
  /** Ni por detrás de la frase, tenga los renglones que tenga; ni, acostado, del renglón de arriba. `y` es la orilla de arriba de cada cosa. */
  function bajoLaFrase(y) { return Math.max(0, Math.min(1, (y - techo - 6) / 26)); }
  function mideTecho(ya) { techoVa = (lado ? cuantos : frase).getBoundingClientRect().bottom - svg.getBoundingClientRect().top; if (ya) techo = techoVa; pide(); }
  /* Lo que se ve de cada lugar del camino que sigue: el primero, claro; el último, apenas. Son ocho: con más, al dar la vuelta se encimaban. */
  var SIGUEN = 8; function loQueSigue(n) { return Math.max(0, 1 - Math.max(0, n - 1) / SIGUEN); }

  /* ---------- cada libro, con su portada chica (120 de ancho) sobre su color: mientras llega se ve el color, y si no llega, la de su tamaño ---------- */
  var ALTO = 68, recortes = 0;
  function caja(c, w, h, r) { return mk('rect', { 'class': c, x: (-w / 2).toFixed(1), y: (-h / 2).toFixed(1), width: w.toFixed(1), height: h.toFixed(1), rx: r }); }
  function elLibro(k) {
    var it = lista[k], z = it.z || [], w = Math.max(38, Math.min(56, ALTO * (z[0] > 0 && z[1] > 0 ? z[0] / z[1] : .66))), id = 'recorta' + (++recortes), g = mk('g', { 'class': 'nodo libro est-' + it.estado }), d = mk('g', { 'class': 'inner' }), corte = mk('clipPath', { id: id });
    var foto = mk('image', { 'class': 'n-foto', x: (-w / 2).toFixed(1), y: (-ALTO / 2).toFixed(1), width: w.toFixed(1), height: ALTO, preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#' + id + ')' }), luz = caja('n-luz', w + 9, ALTO + 9, 7), sombra = caja('n-sombra', w, ALTO, 3.5);
    g.style.setProperty('--c1', it.c1); g.style.setProperty('--c2', it.c2); g.appendChild(d); corte.appendChild(caja('', w, ALTO, 3.5)); [corte, luz, caja('n-base', w, ALTO, 3.5)].forEach(function (x) { d.appendChild(x); });
    foto.addEventListener('error', function () { if (it.portada && foto.getAttribute('href') !== it.portada) foto.setAttribute('href', it.portada); else foto.remove(); });
    if (it.mini || it.portada) { foto.setAttribute('href', it.mini || it.portada); d.appendChild(foto); } else { var sin = mk('text', { 'text-anchor': 'middle', dy: '0.35em', 'font-size': 22, 'font-family': 'Tinta', fill: '#fff' }); sin.textContent = '📖'; d.appendChild(sin); }
    d.appendChild(sombra); d.appendChild(caja('n-filo', w, ALTO, 3.5));
    var b = null, t; if (it.estado === 'resuelto') { b = mk('g', { 'class': 'n-badge', transform: 'translate(' + (w / 2 - 1).toFixed(1) + ' ' + (-ALTO / 2 + 1) + ')' }), t = mk('text', { 'text-anchor': 'middle', dy: '0.35em', 'font-size': 16 }); t.textContent = '😍'; b.appendChild(t); d.appendChild(b); }
    return { el: g, sombra: sombra, luz: luz, sello: b };
  }
  /* El camino que sigue: los lugares de los libros que todavía no abres. En el primero hay un «+»: ahí va el que sigue, y al tocarlo se abre otro. */
  function elHueco(k) { var g = mk('g', { 'class': 'nodo hueco' }), d = mk('g', { 'class': 'inner' }), primero = k === lista.length; g.appendChild(d); d.appendChild(caja('n-hueco' + (primero ? ' n-sigue' : ''), 45, ALTO, 3.5)); if (primero) d.appendChild(mk('path', { 'class': 'n-mas', d: 'M -7 0 H 7 M 0 -7 V 7' })); return { el: g, hueco: true }; }

  /* ---------- el dibujo ---------- */
  function trazo(a, b) { var d = ''; for (var t = a; t <= b + 1e-9; t += .22) { var p = lugar(t); d += (d ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); } return d; }
  /** El hilo que los une, por tramos: cada uno con su luz. */
  function hilo(cuales, grupo, a, b, como) {
    var i = 0; for (var t = a; t < b; t += .5) { var f = Math.min(b, t + .56), e = cuales[i], q = como((t + f) / 2); var ly = lugar((t + f) / 2).y; q.o *= seVe(ly) * bajoLaFrase(ly); if (!e) { e = mk('path', { fill: 'none', 'stroke-linecap': 'round' }); cuales.push(e); grupo.appendChild(e); } e.setAttribute('d', q.o < .004 ? '' : trazo(t, f)); e.setAttribute('stroke', q.c); e.setAttribute('stroke-width', q.w); e.setAttribute('opacity', q.o.toFixed(3)); i++; }
    for (; i < cuales.length; i++) cuales[i].setAttribute('d', '');
  }
  var pedido = false, tPinta = 0; function pide() { if (pedido) return; pedido = true; requestAnimationFrame(function () { pedido = false; pinta(); }); }
  function pinta() {
    if (!lista.length) return; var ahora = performance.now(), paso = Math.min(200, ahora - tPinta); tPinta = ahora; if (Math.abs(techoVa - techo) > .5) { techo += (techoVa - techo) * (1 - Math.exp(-paso / 67)); pide(); } else techo = techoVa; var ult = lista.length - 1, a = Math.max(-.45, camK - VENTANA - .6), b = camK + VENTANA + .6, ve = [], k, n;
    foco.style.setProperty('--dx', (cx - cxVa).toFixed(1) + 'px');
    hilo(hilos, gHilo, a, Math.min(ult + SIGUEN + .4, b), function (t) { return t > ult + .3 ? { c: '#fff', w: 1, o: .2 * loQueSigue(t - ult) } : { c: '#fff', w: 1.2, o: .03 + .17 * cerca(t - camK) }; });
    hilo(tintes, gTinte, a, Math.min(ult + .45, b), function (t) { var f = cerca(t - camK); return { c: 'var(--raya)', w: 1.4, o: .62 * f * f }; });
    var desde = Math.max(0, Math.ceil(camK - VENTANA)), hasta = Math.min(ult + SIGUEN, Math.floor(camK + VENTANA));
    for (k = desde; k <= hasta; k++) {
      n = vivos[k]; if (!n) { n = vivos[k] = k > ult ? elHueco(k) : elLibro(k); n.el.dataset.k = k; } var p = lugar(k), c = Math.min(1, Math.abs(k - camK)), f = cerca(k - camK), o; c = 1 - c * c * (3 - 2 * c);
      p.s *= Math.max(.78, Math.min(1.4, R / 140)) * (n.hueco ? 1 : 1 + .18 * c); n.el.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') scale(' + p.s.toFixed(3) + ')');
      if (n.hueco) o = loQueSigue(k - ult) * (.45 + .55 * (p.hondo + 1) / 2) * Math.pow(f, .3); else { o = Math.min(1, f * 5); n.luz.setAttribute('opacity', c.toFixed(3)); var claro = (.42 + .58 * (p.hondo + 1) / 2) * (.3 + .7 * f); n.sombra.setAttribute('opacity', (1 - claro).toFixed(3)); if (n.sello) n.sello.setAttribute('opacity', claro.toFixed(3)); }   // el de enfrente, un poco más grande y con su orilla prendida; los de atrás y los lejanos se oscurecen con su 😍, no se transparentan
      o *= seVe(p.y - ALTO / 2 * p.s) * bajoLaFrase(p.y - ALTO / 2 * p.s); n.el.setAttribute('opacity', o.toFixed(3)); n.el.style.visibility = o < .01 ? 'hidden' : ''; n.hondo = p.hondo; n.k = k; ve.push(n);
    }
    for (var j in vivos) if (j < desde || j > hasta) { if (vivos[j].el.parentNode) gNodos.removeChild(vivos[j].el); delete vivos[j]; }
    ve.sort(function (x, y) { return x.hondo - y.hondo; }); for (k = 0; k < ve.length; k++) gNodos.appendChild(ve[k].el);
    for (var v = 1, de = Math.ceil(lista.length / VUELTA); v <= de; v++) {
      var kb = v * VUELTA - .5, q = anillos[v]; if (Math.abs(kb - camK) > VENTANA) { if (q) { q.remove(); delete anillos[v]; } continue; } if (!q) { q = anillos[v] = mk('ellipse', { 'class': 'anillo' }); gAnillos.appendChild(q); }
      q.setAttribute('cx', cx); q.setAttribute('cy', cy - (kb - camK) * dz); q.setAttribute('rx', R); q.setAttribute('ry', RY); q.setAttribute('opacity', (Math.max(0, 1 - Math.abs(kb - camK) / VENTANA) * .9 * seVe(cy - (kb - camK) * dz + RY - 20) * bajoLaFrase(cy - (kb - camK) * dz - RY)).toFixed(3));
    }
    enfrente(); alumbra();
  }

  /* ---------- el de enfrente: su frase arriba y su portada abajo ---------- */
  /* La frase se lee de corrido: una palabra chica nunca se queda sola al final del renglón, y lo que el libro subraya va subrayado. */
  var CHICAS = /^(a|al|ante|con|cuando|de|del|el|en|entre|es|esa|ese|esta|este|hasta|la|las|le|les|lo|los|me|mi|muy|ni|no|o|para|por|que|se|si|sin|sobre|su|sus|te|tu|tus|un|una|unas|uno|unos|y|ya|más|the|an|and|as|at|but|by|for|from|if|in|into|is|it|its|my|not|of|on|or|our|so|than|that|to|we|when|with|you|your)$/i;
  function ponFrase(t) {
    t = String(t).trim().split(' ').reduce(function (r, w, i, a) { return r + w + (i === a.length - 1 ? '' : CHICAS.test(w.replace(/[*¿¡]/g, '')) ? '\u00a0' : ' '); }, ''); var p = t.split('*'); frase.textContent = p[0];
    if (p.length > 1) { var m = document.createElement('mark'); m.textContent = p[1]; frase.append(m, p.slice(2).join('')); }
  }
  /** Un libro que ya salió del catálogo llega sin su portada: sale una con su nombre, en su color. Antes no salía nada, ni había qué tocar (2 de enero de 2027). */
  function deLetras(it) {
    var t = String(it.titulo), r = [], c = /^#[0-9a-f]{6}$/i.test(it.c2) ? it.c2 : '#333333', k = window.lum && window.lum(c) > .36 ? '#0b0b0d' : '#ffffff', z, esc = function (x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    t.split(' \u00b7 ')[0].split(/:\s/)[0].split(/\s+/).forEach(function (w) { var u = r.length - 1; if (u >= 0 && (r[u] + ' ' + w).length <= 12) r[u] += ' ' + w; else r.push(w); }); r = r.slice(0, 6); z = Math.min(46, 256 / (.64 * Math.max.apply(0, r.map(function (x) { return x.length; }))));
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="480" viewBox="0 0 320 480"><rect width="320" height="480" fill="' + c + '"/><rect x="13" y="13" width="294" height="454" fill="none" stroke="' + k + '" stroke-opacity=".34" stroke-width="2"/><g fill="' + k + '" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="' + z.toFixed(1) + '" text-anchor="middle">' + r.map(function (x, i) { return '<text x="160" y="' + (240 + z * (.35 + (i - (r.length - 1) / 2) * 1.16)).toFixed(1) + '">' + esc(x) + '</text>'; }).join('') + '</g></svg>');
  }
  function alFrente() { return Math.max(0, Math.min(lista.length - 1, Math.round(camK))); }
  /* El librito de enfrente y su portada de abajo cambian en el mismo cuadro (2 de enero de 2027). Antes la grande se pedía al llegar: hasta que bajaba seguía la del libro anterior, y luego salía poco a poco. Ahora detrás va la chica, que la
     hélice ya tiene, y encima la grande en cuanto está. Las de junto, y la del libro al que vas, se piden antes de que lleguen; las que solo pasan, no. */
  var enMano = {}, tJunto = 0;
  function alista(it) { var u = it && it.portada, i; if (!u || enMano[u]) return; i = enMano[u] = new Image(); i.src = u; if (i.decode) i.decode().catch(function () { if (enMano[u] === i) delete enMano[u]; }); }
  function lasDeJunto() { var hay = {}, poco = (navigator.connection || {}).saveData, d, it; for (d = -4; d < 5; d++) { it = lista[focoK + d]; if (it && enMano[it.portada]) hay[it.portada] = enMano[it.portada]; } enMano = hay; (poco ? [0] : [0, 1, -1, 2, -2]).forEach(function (n) { alista(lista[focoK + n]); }); }
  function ponPortada(it) {
    var u = it.portada || deLetras(it), z = it.portada ? it.z || [] : [2, 3];
    portada.style.aspectRatio = z[0] > 0 && z[1] > 0 ? z[0] + ' / ' + z[1] : ''; abreB.style.backgroundImage = it.mini ? 'url("' + it.mini + '")' : 'none'; portada.src = u; yaEsta();
  }
  function yaEsta() { abreB.classList.toggle('llega', !(portada.complete && portada.naturalWidth)); }
  portada.addEventListener('load', yaEsta);
  /* Con la hélice corriendo la frase no se alcanza a leer (pasaban seis en un segundo) y se apaga; la portada no se va: pasa con su librito, con menos luz. Sale de la velocidad, sin relojes: cuando el último queda enfrente, la hélice ya frenó y todo está encendido. */
  var prisa = 0, kDe = 0, tDe = 0, luces = '', ritmo = 0;   // en libros por segundo. En un viaje que hace sola se sabe (ritmo); con el dedo, se mide
  function tramo(v, de, a) { return Math.max(0, Math.min(1, (v - de) / (a - de))); }
  function alumbra() {
    var t = performance.now(), dt = t - tDe, v = moviendo ? ritmo : Math.abs(camK - kDe) / dt * 1000; if (moviendo && v < prisa) prisa = v; else if (dt >= 4) prisa += (v - prisa) * (1 - Math.exp(-(v < prisa ? dt : Math.min(dt, 34)) / 30)); if (moviendo || dt >= 4) { kDe = camK; tDe = t; }
    var f = tramo(prisa, 9, 5).toFixed(2), p = (.34 + .66 * tramo(prisa, 15, 6)).toFixed(2); if (luces !== f + p) { luces = f + p; frase.style.opacity = f; foco.style.setProperty('--calma', f); foco.style.setProperty('--luz', p); } if (prisa > .5 && !moviendo) pide();
  }
  function enfrente() {
    var k = alFrente(), it = lista[k]; if (k === focoK || !it) return; var era = focoK; focoK = k; if (era >= 0 && tocado) vibra(4, 'roce');   // el clic de cada libro que pasa enfrente, como una perilla
    ponFrase(it.frase || it.hallazgo || ''); mideTecho(); ponPortada(it); clearTimeout(tJunto); tJunto = setTimeout(lasDeJunto, 120); abreB.setAttribute('aria-label', T('Abrir ', 'Open ') + it.titulo.replace(' · ', T(', de ', ', by ')));
    corazon.className = 'f-check' + (it.estado === 'resuelto' ? ' ya' : ''); corazon.setAttribute('aria-label', it.estado === 'resuelto' ? T('Quitarlo de guardados', 'Remove it from saved') : T('Guardarlo', 'Save it')); corazon.setAttribute('aria-pressed', String(it.estado === 'resuelto'));
    raiz.setProperty('--gold', it.c1 || '#fff'); raiz.setProperty('--gold-2', it.c2 || '#fff'); raiz.setProperty('--gold-t', window.lum && window.lum(it.c1) > .36 ? '#0b0b0d' : '#fff'); raiz.setProperty('--raya', window.clarito ? window.clarito(it.c1) : it.c1 || '#fff');
    try { dispatchEvent(new CustomEvent('tg:frente', { detail: it })); } catch (e) {}   // la radio se entera de quién está enfrente
  }

  /* ---------- cómo se mueve ---------- */
  function frena(t) { return 1 - Math.pow(1 - t, 3); }
  var viaje = 0; function lleva(a, dura, fin) { var de = camK, cx0 = cx, t0 = performance.now(), yo = ++viaje, v0 = Math.abs(a - de) * 3000 / dura; moviendo = true; ritmo = v0; alista(lista[Math.round(a)]); requestAnimationFrame(function paso(t) { if (yo !== viaje) return; var p = Math.max(0, Math.min(1, (t - t0) / dura)), e = frena(p); camK = de + (a - de) * e; cx = cx0 + (cxVa - cx0) * e; ritmo = v0 * (1 - p) * (1 - p); pinta(); if (p < 1) requestAnimationFrame(paso); else { moviendo = false; if (fin) fin(); } }); }
  function tope(k) { return Math.max(0, Math.min(lista.length - 1, Math.round(k))); }
  function ve(k, dura) { lleva(tope(k), dura || Math.min(920, 260 + 140 * Math.abs(tope(k) - camK))); }
  var PX = 110, VEL = .30, ROCE = .90, dedo = null, vel = 0;   // 110 px de dedo por libro; un empujón recorre pocos
  app.addEventListener('pointerdown', function (e) { if (e.button > 0 || e.target.closest('button,a')) return; try { app.setPointerCapture(e.pointerId); } catch (x) {} viaje++; moviendo = false; tocado = Date.now(); vel = 0; dedo = { x: e.clientX, y: e.clientY, k: camK, t: performance.now(), ly: e.clientY, lt: performance.now(), n: nodoEn(e.clientX, e.clientY) }; if (dedo.n) dedo.n.el.classList.add('pres'); svg.classList.add('arrastrando'); pide(); });
  app.addEventListener('pointermove', function (e) {
    if (!dedo) return; var ya = performance.now(), ult = lista.length - 1, q = dedo.k + (dedo.y - e.clientY) / PX, dt = ya - dedo.lt; if (dedo.n && Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) > 14) { dedo.n.el.classList.remove('pres'); dedo.n = null; }
    if ((q > ult || q < 0) && !dedo.topo) { dedo.topo = true; vibra(0, 'tope'); } else if (q < ult && q > 0) dedo.topo = false;
    if (q > ult) q = ult + .55 * (1 - 1 / (1 + (q - ult) * .8)); else if (q < 0) q = -.55 * (1 - 1 / (1 - q * .8));   // en las puntas se estira un poco y regresa, como una liga
    camK += (q - camK) * .62; if (dt > 0) vel = Math.max(-VEL, Math.min(VEL, (dedo.ly - e.clientY) / PX * Math.min(1, 16 / dt))); dedo.ly = e.clientY; dedo.lt = ya; tocado = Date.now(); pinta();
  });
  app.addEventListener('pointerup', function (e) {
    if (!dedo) return; var d = dedo, toque = Math.abs(e.clientY - d.y) < 14 && Math.abs(e.clientX - d.x) < 14 && performance.now() - d.t < 550; if (d.n) d.n.el.classList.remove('pres'); dedo = null; svg.classList.remove('arrastrando');
    if (!toque) { ve(camK + (performance.now() - d.lt < 90 ? vel * (ROCE / (1 - ROCE)) : 0)); return; }   // se calcula dónde frenaría y se va ahí de una vez, sin corregirse al final
    var r = portada.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { abre(alFrente()); return; } var n = nodoEn(e.clientX, e.clientY); if (n) toca(n.k); else ve(camK, 220);
  });
  app.addEventListener('pointercancel', function () { if (dedo && dedo.n) dedo.n.el.classList.remove('pres'); dedo = null; svg.classList.remove('arrastrando'); ve(camK, 260); });
  var rueda = 0, vaA = null, calma = 0; app.addEventListener('wheel', function (e) {
    e.preventDefault(); tocado = Date.now(); rueda += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1); if (Math.abs(rueda) >= PX * .45) { var n = Math.max(-3, Math.min(3, Math.trunc(rueda / (PX * .45)))); rueda = 0; vaA = tope((vaA === null ? Math.round(camK) : vaA) - n); lleva(vaA, 380, function () { vaA = null; }); }
    clearTimeout(calma); calma = setTimeout(function () { rueda = 0; if (!moviendo) ve(camK, 240); }, 220);
  }, { passive: false });
  addEventListener('keydown', function (e) { if (e.target.closest && e.target.closest('input') || (document.getElementById('puerta') || app).classList.contains('ver')) return; var d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { tocado = Date.now(); ve(Math.round(camK) + d, 300); } else if (e.key === 'End') ve(lista.length - 1, 500); else if (e.key === 'Home') ve(0, 500); });
  flechas.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { tocado = Date.now(); ve(Math.round(camK) + (b.id === 'fl-arriba' ? 1 : -1), 300); } });
  abreB.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abre(alFrente()); } });
  /** El libro que está en ese punto; si el dedo cayó junto, el más cercano. */
  function nodoEn(x, y) {
    var e = document.elementFromPoint(x, y), n = e && e.closest && e.closest('.nodo'), mejor = null, d0 = 27; if (e && e.closest && e.closest('#foco')) return null; if (n && vivos[n.dataset.k]) return vivos[n.dataset.k];
    for (var k in vivos) { var r = vivos[k].el.getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (d < d0) { d0 = d; mejor = vivos[k]; } } return mejor;
  }
  function toca(k) { if (k > lista.length) { ve(camK, 220); return; } if (k === lista.length) { vibra(12, 'toca'); location.href = window.conIdioma ? window.conIdioma(window.CASA || '/') : '/'; return; } if (k === alFrente()) abre(k); else ve(k, 420); }
  /** Se abre de una vez, en la app: lo que trae ya se ve ahí. */
  function abre(k) { var it = lista[k]; if (!it || !it.ver) return; vibra(18, 'abre'); try { gtag('event', 'espiral_abre_libro', { edicion: it.id }); } catch (e) {} location.href = it.ver; }

  /* ---------- 😍 ---------- */
  corazon.addEventListener('click', function () {
    var it = lista[alFrente()], si; if (!it) return; si = it.estado !== 'resuelto'; it.estado = si ? 'resuelto' : 'pendiente'; try { gtag('event', si ? 'senal_hecha' : 'senal_deshecha', { edicion: it.id }); } catch (e) {} if (si) { var r = corazon.getBoundingClientRect(); fiesta(r.left + r.width / 2, r.top + r.height / 2); vibra([12, 40, 18], 'guarda'); } else vibra(8, 'quita');
    try { window.__miaGuarda(it.id, si); } catch (e) {} avisa(si ? T('Guardado.', 'Saved.') : T('Ya no está guardado.', 'No longer saved.'), 1900); if (window.__soloSuyos && !si) { window.__pvRepinta(); return; } otra();
  });
  function otra() { focoK = -1; var t = tocado; tocado = 0; vivos = {}; gNodos.textContent = ''; cuenta(); pinta(); tocado = t; }
  function cuenta() {
    guardados = lista.filter(function (x) { return x.estado === 'resuelto'; }).length; var n = window.__soloSuyos ? guardados : lista.length, K = window.DE_KIDS;
    cuantos.textContent = window.__soloSuyos ? (n === 1 ? T('1 guardado', '1 saved') : n + T(' guardados', ' saved')) : window.__MIEMBRO ? n + (K ? (n === 1 ? T(' cuento', ' story') : T(' cuentos', ' stories')) : n === 1 ? T(' libro', ' book') : T(' libros', ' books')) : K ? (n === 1 ? T('1 cuento abierto', '1 story opened') : n + T(' cuentos abiertos', ' stories opened')) : n === 1 ? T('1 libro abierto', '1 book opened') : n + T(' libros abiertos', ' books opened');
  }
  var tAviso = 0; function avisa(t, dura) { aviso.textContent = t; aviso.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(function () { aviso.classList.remove('ver'); }, dura || 2600); }
  /** Como en la app (vibra, en scripts/libro/libro.js): en la de las tiendas cada cosa tiene su nombre; en un navegador, una vibración cortita. */
  function vibra(ms, n) { try { var a = window.__trigguiApp; if (n && a && a.siente) window.ReactNativeWebView.postMessage(JSON.stringify({ t: 'toque', n: n })); else if (ms && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function fiesta(x, y) { if (QUIETO) return; for (var i = 0; i < 22; i++) { var a = Math.PI * 2 * i / 22 + Math.random() * .5, d = 34 + Math.random() * 52, c = mk('circle', { r: 1.6 + Math.random() * 2.2, fill: ['var(--gold)', 'var(--gold-2)', '#fff'][i % 3] }); gFiesta.appendChild(c); c.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(1)', opacity: 1 }, { transform: 'translate(' + (x + Math.cos(a) * d) + 'px,' + (y + Math.sin(a) * d) + 'px) scale(.1)', opacity: 0 }], { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.16,.8,.3,1)', fill: 'both' }).onfinish = (function (e) { return function () { e.remove(); }; })(c); } }

  /* ---------- arranca y se repinta ---------- */
  function toma() { lista = (window.__PREVIEW_DATA__ || {}).insights || []; }
  /** Cambió el idioma, el filtro o llegaron más libros: lo mismo otra vez, con el que tenías enfrente todavía enfrente. */
  window.__pvRepinta = function () {
    var era = lista[alFrente()], va = -1; if (window.__construyeInsights) window.__PREVIEW_DATA__.insights = window.__construyeInsights(); toma(); if (era) lista.forEach(function (x, i) { if (x.id === era.id) va = i; }); viaje++; moviendo = false; camK = va >= 0 ? va : lista.length - 1; nombra(); otra(); if (subiendo && !tocado) { lleva(lista.length - 1, 1100, function () { subiendo = false; }); }
  };
  function nombra() { document.getElementById('fl-arriba').setAttribute('aria-label', T('Subir', 'Up')); document.getElementById('fl-abajo').setAttribute('aria-label', T('Bajar', 'Down')); }
  window.__espiralEstado = function () { return { camK: Math.round(camK * 100) / 100, n: lista.length, animando: moviendo, guardados: guardados }; }; window.__avisa = avisa;
  /* Para la radio: a qué libro llevar la hélice cuando la melodía pasa sola al de junto, si nadie la está moviendo */
  window.__espiral = { lienzo: foco.querySelector('.f-lienzo'), frente: function () { return lista[alFrente()]; }, lleva: function (id) { if (dedo || Date.now() - tocado < 4000) return; for (var i = 0; i < lista.length; i++) if (lista[i].id === id) { tocado = 0; ve(i, 1100); return; } } };
  addEventListener('resize', mide); toma(); nombra(); cuenta(); mide(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { mideTecho(true); }); var ult = lista.length - 1; if (ult < 0) return;
  if (QUIETO) { camK = ult; pinta(); } else { camK = Math.max(-.6, ult - 6); pinta(); subiendo = true; setTimeout(function () { if (!tocado) lleva(lista.length - 1, 1500, function () { subiendo = false; }); }, 250); }   // llega subiendo, del más viejo al último
})();
