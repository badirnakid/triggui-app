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
