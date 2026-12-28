/* 🛒 Triggui · tiendas.js · v5 (14 de noviembre de 2026: B417 las tiendas; BC56 las marcas UTM; 27 de diciembre de 2026: se mira en el momento, y Buscalibre y Amazon cuando
 * no lo tienen ni Casa del Libro ni Gandhi)
 *
 * A qué tienda manda cada botón. Es la única regla, y la usan la app, las ediciones y la liga del correo (/ir/).
 *
 *   Cada liga a una tienda lleva su marca, para que el Analytics de la tienda vea que la visita y la venta vienen
 *   de Triggui (BC56):
 *     utm_source=triggui · utm_medium=referral (email si viene del correo) · utm_campaign=comprar|descubre|explorar
 *     (el botón: «Comprar», 🔮 y «Explorar») · utm_content=<el libro> (su slug, si lo trae) · utm_term=<el lugar>
 *     (app, ninos, edicion, edicion-ninos, correo o whatsapp: «Quiero el libro» en el chat, 22 de diciembre de 2026).
 *   Las marcas que ya trajera una liga se cambian por estas (nunca se duplican). La misma marca, carácter por
 *   carácter, la ponen tienda_marca() de las ediciones (scripts/build-editions.py) y las ligas de respaldo de la
 *   app y de las ediciones cuando este archivo no llega.
 *
 *   En México (la zona horaria del teléfono es de México):
 *     · «Comprar» → Casa del Libro si tiene el libro físico con existencias; si no, Gandhi. Lo dice el campo
 *       «tienda_compra» de cada libro, que el horno revisa, y al pedir la liga se mira otra vez, en el momento
 *       (pregunta(), abajo). Si ninguna de las dos lo tiene, Buscalibre, con Amazon México al lado (Badir, 27 de
 *       diciembre de 2026, 20:23): se busca el título con su autor. Un libro sin marca, la búsqueda de Gandhi.
 *     · 🔮 → busca la palabra del momento en Casa del Libro.
 *     · «Explorar» → busca la palabra en Gandhi; en un libro que no tienen las dos, ese lugar es de Amazon (alLado()).
 *   Fuera de México:
 *     · «Comprar» → Amazon del país del lector (amazon.com donde no hay uno propio), en la sección de libros.
 *       La edición sale del idioma de la página: en inglés, el título en inglés; en español, el título en español.
 *     · 🔮 → busca la palabra en ese mismo Amazon.
 *     · «Explorar en Gandhi» no se muestra.
 *
 * Solo arma ligas a casadelibro.com.mx, www.gandhi.com.mx, www.buscalibre.com.mx y Amazon: una liga de los datos que apunte a otro
 * lado no se usa (así /ir/ nunca redirige a un sitio ajeno).
 */
(function (w) {
  'use strict';

  var ZONAS_MEXICO = {
    'America/Mexico_City': 1, 'America/Cancun': 1, 'America/Merida': 1, 'America/Monterrey': 1, 'America/Matamoros': 1,
    'America/Chihuahua': 1, 'America/Ciudad_Juarez': 1, 'America/Ojinaga': 1, 'America/Mazatlan': 1,
    'America/Bahia_Banderas': 1, 'America/Hermosillo': 1, 'America/Tijuana': 1, 'America/Ensenada': 1,
    'America/Santa_Isabel': 1, 'Mexico/General': 1, 'Mexico/BajaNorte': 1, 'Mexico/BajaSur': 1
  };

  // Identificadores de Afiliados de Amazon por dominio (van visibles en la liga; no son secretos).
  // Vacío mientras Badir no los dé: las ligas salen sin comisión. Amazon no los acepta en lo dirigido a niños ni en una app
  // que no haya aprobado (sus reglas, leídas el 27 de diciembre de 2026): en Kids y en la app instalada no van.
  var ETIQUETAS_AMAZON = {};
  // Lo que Buscalibre agregue a la liga de sus afiliados, por ejemplo { nombre: 'valor' }. Vacío mientras Badir no lo dé.
  var MARCA_BUSCALIBRE = {};

  function zonaHoraria() {
    try { return (Intl.DateTimeFormat().resolvedOptions().timeZone || '') + ''; } catch (e) { return ''; }
  }

  function enMexico() {
    var z = zonaHoraria();
    if (z) return ZONAS_MEXICO.hasOwnProperty(z);
    // Sin zona horaria (navegadores muy viejos): el idioma del teléfono.
    var l = '';
    try { l = (navigator.languages && navigator.languages.join(',')) || navigator.language || ''; } catch (e) {}
    return /(^|,)\s*[a-z]{2}-MX\b/i.test(l);
  }

  function amazonDominio(z) {
    z = z == null ? zonaHoraria() : z;
    if (/^(Europe\/Madrid|Atlantic\/Canary|Africa\/Ceuta)$/.test(z)) return 'amazon.es';
    if (/^Europe\/(London|Dublin|Belfast|Guernsey|Isle_of_Man|Jersey)$/.test(z)) return 'amazon.co.uk';
    if (/^Europe\/(Berlin|Vienna|Zurich|Busingen|Vaduz)$/.test(z)) return 'amazon.de';
    if (/^Europe\/(Paris|Monaco|Luxembourg)$/.test(z)) return 'amazon.fr';
    if (/^Europe\/Brussels$/.test(z)) return 'amazon.com.be';
    if (/^Europe\/(Rome|Vatican|San_Marino)$/.test(z)) return 'amazon.it';
    if (/^Europe\/Amsterdam$/.test(z)) return 'amazon.nl';
    if (/^Europe\/Stockholm$/.test(z)) return 'amazon.se';
    if (/^Europe\/Warsaw$/.test(z)) return 'amazon.pl';
    if (/^(Europe|Asia)\/Istanbul$/.test(z)) return 'amazon.com.tr';
    if (/^Brazil\//.test(z) || /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Araguaina|Maceio|Santarem|Noronha|Eirunepe)$/.test(z)) return 'amazon.com.br';
    if (/^Canada\//.test(z) || /^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Whitehorse|Dawson|Dawson_Creek|Fort_Nelson|Cambridge_Bay|Iqaluit|Rankin_Inlet|Resolute|Swift_Current|Atikokan|Creston|Inuvik|Yellowknife|Nipigon|Thunder_Bay|Rainy_River|Pangnirtung|Blanc-Sablon)$/.test(z)) return 'amazon.ca';
    if (/^Australia\//.test(z)) return 'amazon.com.au';
    if (/^(Asia\/Tokyo|Japan)$/.test(z)) return 'amazon.co.jp';
    if (/^Asia\/(Kolkata|Calcutta)$/.test(z)) return 'amazon.in';
    if (/^(Asia\/Singapore|Singapore)$/.test(z)) return 'amazon.sg';
    if (/^Asia\/Dubai$/.test(z)) return 'amazon.ae';
    if (/^Asia\/Riyadh$/.test(z)) return 'amazon.sa';
    return 'amazon.com';
  }

  // Un carácter partido (medio par sustituto) haría fallar encodeURIComponent: se cambia por «�», como hace Python.
  function bienFormado(s) {
    if (!/[\uD800-\uDFFF]/.test(s)) return s;
    var r = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF) {
        var d = s.charCodeAt(i + 1);
        if (d >= 0xDC00 && d <= 0xDFFF) { r += s.charAt(i) + s.charAt(i + 1); i++; } else { r += '\uFFFD'; }
      } else if (c >= 0xDC00 && c <= 0xDFFF) {
        r += '\uFFFD';
      } else {
        r += s.charAt(i);
      }
    }
    return r;
  }
  function enc(s) { return encodeURIComponent(bienFormado(String(s == null ? '' : s)).replace(/\s+/g, ' ').trim()); }

  // El título sin subtítulo. Es la misma regla, carácter por carácter, que tituloCorto() del horno
  // (experiments/nucleus/tiendas.mjs) y que tienda_titulo_corto() de las ediciones (scripts/build-editions.py).
  function esLetra(c) {
    return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || (c >= '\u00C0' && c <= '\u00FF');
  }

  function tituloCorto(t) {
    var s = String(t == null ? '' : t);
    // El separador sin «\s*» delante y luego hacia atrás sobre los espacios: el mismo corte, en tiempo lineal.
    var corte = s.search(/:|\s[-–—]\s|\(|\[|\|/);
    while (corte > 0 && /\s/.test(s.charAt(corte - 1))) corte--;
    // Una palabra de 4 letras o más seguida de «. », si está antes del separador.
    for (var i = s.indexOf('.'); i !== -1; i = s.indexOf('.', i + 1)) {
      if (!/\s/.test(s.charAt(i + 1))) continue;
      var j = i;
      while (j > 0 && esLetra(s.charAt(j - 1))) j--;
      if (i - j >= 4 && (corte < 0 || i < corte)) { corte = i; break; }
    }
    return (corte > 0 ? s.slice(0, corte) : s).trim();
  }

  function amazon(q, lugar, enMx) {
    var dom = enMx ? 'amazon.com.mx' : amazonDominio();
    var tag = esDeKids(lugar) || w.ReactNativeWebView ? '' : ETIQUETAS_AMAZON[dom];
    return 'https://www.' + dom + '/s?k=' + enc(q) + '&i=stripbooks' + (tag ? '&tag=' + encodeURIComponent(tag) : '');
  }

  function casaDelLibro(q) { return 'https://casadelibro.com.mx/search/?q=' + enc(q); }
  function gandhi(q) { return 'https://www.gandhi.com.mx/?query=' + enc(q); }
  function buscalibre(q) {
    var u = 'https://www.buscalibre.com.mx/libros/search?q=' + enc(q);
    for (var k in MARCA_BUSCALIBRE) if (Object.prototype.hasOwnProperty.call(MARCA_BUSCALIBRE, k)) u += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(MARCA_BUSCALIBRE[k]);
    return u;
  }

  var DOMINIO_DE = { casadelibro: /^https:\/\/casadelibro\.com\.mx\//, gandhi: /^https:\/\/www\.gandhi\.com\.mx\// };

  // 🔎 ¿Sigue ahí? El catálogo dice en qué tienda estaba el libro el día que se revisó, y una tienda lo agota o quita su página cualquier
  // día: el 27 de diciembre de 2026 un «Comprar» abrió un error 404. Al pedir la liga se le pregunta a triggui.com/api/tienda, que mira en
  // ese momento en las dos librerías. Si contesta, se avisa con el mismo evento con que llega este archivo, y la app y las páginas rehacen
  // su botón. Si no contesta, se queda la marca del catálogo. Solo en México: fuera, la liga ya es una búsqueda.
  var VIVO = 'https://triggui.com/api/tienda?b=', visto = {}, preguntado = {};
  function avisa() { try { w.dispatchEvent(new Event('trigguitiendas')); } catch (e) {} }
  // Pregunta una vez por libro; fn() cuando ya se sabe (o ya se sabe que no se va a saber).
  function pregunta(clave, fn) {
    fn = fn || function () {};
    if (!/^[a-z0-9-]{1,160}$/.test(String(clave || '')) || typeof w.fetch !== 'function' || preguntado[clave] === true) { fn(); return; }
    if (preguntado[clave]) { preguntado[clave].push(fn); return; }
    preguntado[clave] = [fn];
    var listo = function (d) {
      var l = preguntado[clave]; preguntado[clave] = true;
      if (d && d.ok && (d.tienda === 'ninguna' || (Object.prototype.hasOwnProperty.call(DOMINIO_DE, d.tienda) && DOMINIO_DE[d.tienda].test(String(d.url || ''))))) { visto[clave] = { tienda: d.tienda, url: String(d.url || '') }; avisa(); }
      for (var i = 0; i < l.length; i++) l[i]();
    };
    try { w.fetch(VIVO + clave).then(function (r) { return r.json(); }).then(listo, function () { listo(null); }); } catch (e) { listo(null); }
  }

  // 🏷️ BC56 · Las marcas UTM. Los lugares que se conocen; con otro (o sin ninguno), el de la página.
  var LUGARES = { 'app': 1, 'ninos': 1, 'edicion': 1, 'edicion-ninos': 1, 'correo': 1, 'whatsapp': 1 };

  function lugarDeLaPagina() {
    var p = '';
    try { p = String((w.location && w.location.pathname) || ''); } catch (e) {}
    if (/^\/kids\/t\//.test(p)) return 'edicion-ninos';
    if (/^\/t\//.test(p)) return 'edicion';
    if (/^\/kids(\/|$)/.test(p)) return 'ninos';
    if (/^\/ir(\/|$)/.test(p)) return 'correo';
    return 'app';
  }

  // La liga con sus marcas: las utm_ que ya trajera se quitan y van las de Triggui, siempre en el mismo orden.
  function marcar(url, boton, contenido, lugar) {
    var u = String(url == null ? '' : url);
    if (!/^https:\/\//.test(u)) return u;
    if (!LUGARES.hasOwnProperty(lugar)) lugar = lugarDeLaPagina();
    var resto = '';
    var g = u.indexOf('#');
    if (g >= 0) { resto = u.slice(g); u = u.slice(0, g); }
    var q = u.indexOf('?');
    var base = q >= 0 ? u.slice(0, q) : u;
    var partes = q >= 0 ? u.slice(q + 1).split('&') : [];
    var quedan = [];
    for (var i = 0; i < partes.length; i++) {
      if (partes[i] && !/^[uU][tT][mM]_/.test(partes[i])) quedan.push(partes[i]);
    }
    quedan.push('utm_source=triggui');
    quedan.push('utm_medium=' + (lugar === 'correo' ? 'email' : 'referral'));
    quedan.push('utm_campaign=' + enc(boton));
    var c = enc(contenido);
    if (c) quedan.push('utm_content=' + c);
    quedan.push('utm_term=' + lugar);
    return base + '?' + quedan.join('&') + resto;
  }

  // La tienda de un libro en México: lo que dijo la última mirada a las dos librerías o, si no se ha mirado, la marca del catálogo.
  function suMarca(libro, clave) { return clave && Object.prototype.hasOwnProperty.call(visto, clave) ? visto[clave] : libro && libro.tienda_compra; }
  // No lo tiene ninguna de las dos. «buscalibre»: así queda escrito en la página de un libro que se horneó sin tienda.
  function sinLibreria(tc) { return !!tc && (tc.tienda === 'ninguna' || tc.tienda === 'buscalibre'); }
  // Título y autor, para buscarlo en Buscalibre o en Amazon: el primer resultado es ese libro (visto en siete el 27 de diciembre de 2026).
  function tituloYAutor(libro, titulo) { return tituloCorto(titulo || libro.titulo) + ' ' + (libro.autor || ''); }

  // { url, tienda } del botón «Comprar». idioma: 'es' o 'en' (el de la página). lugar: dónde está el botón.
  // contenido: el libro en la marca (si no se da, su slug).
  function comprar(libro, idioma, mexico, lugar, contenido) {
    libro = libro || {};
    if (mexico == null) mexico = enMexico();
    if (contenido == null) contenido = libro._slug || '';
    var r;
    if (mexico) {
      var clave = String(contenido || ''), tc = suMarca(libro, clave);
      if (tc && Object.prototype.hasOwnProperty.call(DOMINIO_DE, tc.tienda) && DOMINIO_DE[tc.tienda].test(String(tc.url || ''))) {
        r = { url: String(tc.url), tienda: tc.tienda };
      } else if (sinLibreria(tc) && libro.titulo) {
        r = { url: buscalibre(tituloYAutor(libro)), tienda: 'buscalibre' };
      } else {
        r = { url: gandhi(tituloCorto(libro.titulo)), tienda: 'gandhi' };
      }
    } else {
      r = { url: amazon(tituloYAutor(libro, (idioma === 'en' && libro.titulo_en) || ''), lugar), tienda: 'amazon' };
    }
    r.url = marcar(r.url, 'comprar', contenido, lugar);
    if (mexico) pregunta(clave);   // si el libro ya no está ahí, avisa y esta misma función contesta otra liga
    return r;
  }

  // 🛒 ¿Hoy se consigue? Triggui escoge primero, entre los libros que tocan, los que se pueden comprar (Badir, 27 de diciembre de 2026: «siempre mande a
  // libros que sí hay»). En México, lo que dijo la última mirada a las dos librerías; sin marca, sí. Fuera, siempre: Amazon.
  function seConsigue(libro, mexico) {
    if (mexico == null) mexico = enMexico();
    if (!mexico) return true;
    var tc = suMarca(libro, String((libro && libro._slug) || ''));
    return !tc || Object.prototype.hasOwnProperty.call(DOMINIO_DE, tc.tienda);
  }

  // En Kids no se busca la palabra suelta: «galleta» llevaba a galleteros y «gorra», a gorras. Se abre el librero de los cuentos
  // (visto en las dos tiendas el 26 de diciembre de 2026: 433 libros ilustrados en una y 728 cuentos en la otra).
  var LIBRERO_KIDS = 'https://casadelibro.com.mx/ninos-0-12/libros-ilustrados/';
  function esDeKids(lugar) {
    if (!LUGARES.hasOwnProperty(lugar)) lugar = lugarDeLaPagina();
    return lugar === 'ninos' || lugar === 'edicion-ninos';
  }
  function cuentos() {
    var en = false;
    try { en = /^en/i.test(String((w.document && w.document.documentElement && w.document.documentElement.lang) || '')); } catch (e) {}
    return en ? 'children picture books' : 'cuentos infantiles';
  }

  // { url, tienda } del 🔮: la palabra del momento; en Kids, el librero de los cuentos.
  function explorar(palabra, mexico, lugar, contenido) {
    if (mexico == null) mexico = enMexico();
    var kids = esDeKids(lugar);
    var r = mexico ? { url: kids ? LIBRERO_KIDS : casaDelLibro(palabra), tienda: 'casadelibro' } : { url: amazon(kids ? cuentos() : palabra, lugar), tienda: 'amazon' };
    r.url = marcar(r.url, 'descubre', contenido, lugar);
    return r;
  }

  // { url, tienda } de «Explorar en Gandhi», o null fuera de México (el botón no se muestra).
  function explorarGandhi(palabra, mexico, lugar, contenido) {
    if (mexico == null) mexico = enMexico();
    return mexico ? { url: marcar(gandhi(esDeKids(lugar) ? 'cuentos infantiles' : palabra), 'explorar', contenido, lugar), tienda: 'gandhi' } : null;
  }

  // { url, tienda } del botón que va al lado: en México, «Explorar» en Gandhi; si al libro no lo tienen las dos librerías, ese mismo libro
  // en Amazon México, junto al de Buscalibre. Fuera de México, null: no se muestra.
  function alLado(libro, palabra, mexico, lugar, contenido) {
    if (mexico == null) mexico = enMexico();
    if (!mexico) return null;
    if (contenido == null) contenido = (libro && libro._slug) || '';
    if (libro && libro.titulo && sinLibreria(suMarca(libro, String(contenido || '')))) return { url: marcar(amazon(tituloYAutor(libro), lugar, true), 'comprar', contenido, lugar), tienda: 'amazon' };
    return explorarGandhi(palabra, true, lugar, contenido);
  }

  // Cómo se ve el botón de cada tienda: su logo, con su palabra, o su nombre. La misma cara en la app y en la página de cada libro.
  // al_lado: el botón que acompaña al de «Comprar».
  function cara(tienda, en, al_lado) {
    if (tienda === 'casadelibro' || tienda === 'gandhi') return { logo: this.logo[tienda], nombre: tienda === 'gandhi' ? 'Gandhi' : 'Casa del Libro', clase: 'logo-' + tienda, texto: al_lado ? (en ? 'Explore' : 'Explorar') : (en ? 'Buy' : 'Comprar') };
    if (tienda === 'buscalibre') return { logo: this.logo.buscalibre, nombre: 'Buscalibre', clase: 'logo-buscalibre', texto: '' };
    return { logo: '', nombre: 'Amazon', clase: '', texto: al_lado ? 'Amazon' : (en ? 'Buy on Amazon' : 'Comprar en Amazon') };
  }

  w.TrigguiTiendas = {
    version: 5,
    enMexico: enMexico,
    zonaHoraria: zonaHoraria,
    amazonDominio: amazonDominio,
    tituloCorto: tituloCorto,
    marcar: marcar,
    lugarDeLaPagina: lugarDeLaPagina,
    comprar: comprar,
    pregunta: pregunta,
    seConsigue: seConsigue,
    explorar: explorar,
    explorarGandhi: explorarGandhi,
    alLado: alLado,
    cara: cara,
    logo: { casadelibro: '/tiendas/casadellibro-blanco.png', gandhi: '/tiendas/gandhi-blanco.png', buscalibre: '/tiendas/buscalibre-blanco.png' }
  };

  // La app y las ediciones cargan este archivo sin detener la página («async»). Al llegar, avisa: las ediciones
  // rehacen entonces sus ligas con la regla completa (la app lo lee al abrir cada tarjeta).
  avisa();
})(window);
