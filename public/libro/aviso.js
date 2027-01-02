/* Las láminas de los avisos, en la app de las tiendas (2 de enero de 2027). Cada página de un libro, como imagen: su color, su dibujito impreso y su letra, pintada aquí mismo, en el teléfono, sin pedirle nada a nadie.
   En iPhone va de pie (4:3): la primera página es lo que dice el aviso y la segunda se asoma adentro; la miniatura es su dibujito. En Android va acostada (2:1), y ahí mismo se pasan todas, de la primera a la portada.
   Lo pide libro.js solo cuando la app sabe recibirlas (__trigguiApp.laminas). Fuente: scripts/libro/aviso.js; lo pone scripts/libro/pon.mjs. */
window.TrigguiLamina = function (A) {
  var L = A.L, W = 1200;
  function lienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  /** El papel: su color; en adultos, la sombra del lomo; en Kids, plano y con su orilla negra. Y la esquina doblada, con el color de la que sigue. */
  function papel(g, w, h, p, orilla) {
    g.fillStyle = p.f; g.fillRect(0, 0, w, h); var s, d = Math.round(h * .17);
    if (p.kids) { g.strokeStyle = '#000'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }
    else { s = g.createLinearGradient(0, 0, w * .2, 0); s.addColorStop(0, 'rgba(0,0,0,.32)'); s.addColorStop(.16, 'rgba(0,0,0,.12)'); s.addColorStop(.38, 'rgba(0,0,0,.03)'); s.addColorStop(.56, 'rgba(255,255,255,.11)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w * .2, h); }
    if (!orilla || !p.sig) return;
    g.fillStyle = p.sig; g.beginPath(); g.moveTo(w - d, 0); g.lineTo(w, 0); g.lineTo(w, d); g.closePath(); g.fill();
    s = g.createLinearGradient(w - d, d, w - d / 2, d / 2); s.addColorStop(0, A.hex(L.mez(L.rgb(p.f), [255, 255, 255], .34))); s.addColorStop(.7, A.hex(L.mez(L.rgb(p.f), [255, 255, 255], .2))); s.addColorStop(1, A.hex(L.mez(L.rgb(p.f), [0, 0, 0], .12)));
    g.save(); g.shadowColor = 'rgba(0,0,0,.34)'; g.shadowBlur = 16; g.shadowOffsetX = -5; g.shadowOffsetY = 7; g.fillStyle = s; g.beginPath(); g.moveTo(w - d, 0); g.lineTo(w - d, d * .84); g.quadraticCurveTo(w - d, d, w - d * .84, d); g.lineTo(w, d); g.closePath(); g.fill(); g.restore();
  }
  /** Su dibujito, con la tinta de la página, centrado en (x, y). */
  function dibujo(g, e, x, y, z, tinta) { g.fillStyle = tinta; g.font = '400 ' + z + 'px ' + css('--tinta'); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; var m = g.measureText(e), a = m.actualBoundingBoxAscent || z * .8, b = m.actualBoundingBoxDescent || z * .1; g.fillText(e, x, y + (a - b) / 2); g.textAlign = 'left'; }
  /** Su línea, con los mismos renglones y el mismo subrayado que en la app. Devuelve cuánto mide de alto. */
  function renglones(g, t, ancho, z) {
    var x = L.linea(t), aire = -.012, mide = function (q) { g.letterSpacing = '0px'; return g.measureText(q).width + aire * z * q.length; }, r; g.font = '500 ' + z + 'px ' + css('--libro'); r = L.renglones(x.w, mide, ancho, x.marca); if (!r) return null;
    if (r.t < 1) { z = z * r.t; g.font = '500 ' + z + 'px ' + css('--libro'); }
    return { z: z, t: x, r: r.r, alto: r.r.length * z * 1.2 };
  }
  function escribe(g, x0, y0, p, tinta) {
    var z = p.z, x = p.t, aire = -.012 * z; g.fillStyle = tinta; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '500 ' + z + 'px ' + css('--libro');
    p.r.forEach(function (q, i) {
      var d = x.de[q[0]], h = x.de[q[1] - 1] + x.w[q[1] - 1].length, y = y0 + z * .94 + i * z * 1.2, s = x.t.slice(d, h), en = function (n) { return g.measureText(x.t.slice(d, n)).width + aire * (n - d); }, a = Math.max(d, Math.min(x.a, h)), b = Math.max(a, Math.min(x.b, h)), cx = x0, j;
      if ('letterSpacing' in g) { g.letterSpacing = aire + 'px'; g.fillText(s, x0, y); g.letterSpacing = '0px'; } else for (j = 0; j < s.length; j++) { g.fillText(s[j], cx, y); cx = x0 + g.measureText(s.slice(0, j + 1)).width + aire * (j + 1); }
      if (b > a) g.fillRect(x0 + en(a), y + z * .13, en(b) - en(a), Math.max(3, z * .055));
    });
  }
  var TAM = { corta: 1.21, media: 1.1, justa: 1, larga: .87 };
  /** La página p, de pie (iPhone) o acostada (Android). */
  function pagina(p, acostada) {
    var H = acostada ? 600 : 900, c = lienzo(W, H), g = c.getContext('2d'), q, z; papel(g, W, H, p, true); g.fillStyle = p.t;
    if (acostada) { z = 74 * TAM[A.tam(p.x)]; q = renglones(g, p.x, W - 108 - 204 - 56 - 92, z); dibujo(g, p.d, 108 + 102, H / 2, 196, p.t); if (q) escribe(g, 108 + 204 + 56, (H - q.alto) / 2, q, p.t); }
    else { z = 92 * TAM[A.tam(p.x)]; q = renglones(g, p.x, W - 132 - 110, z); dibujo(g, p.d, 250, 228, 228, p.t); if (q) escribe(g, 132, 392, q, p.t); }   // el dibujito, siempre en el mismo lugar: la app recorta ahí la miniatura (mobile/App.js, thumbnailClipArea)
    g.fillStyle = p.t; g.font = '500 44px ' + css('--libro'); g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText(String(p.n), W - 52, H - 44); g.textAlign = 'left'; return c;
  }
  /** El dibujito de la primera página, sobre su color: lo que se ve junto al aviso cerrado, en Android. */
  function sello(p) { var c = lienzo(288, 288), g = c.getContext('2d'); g.fillStyle = p.f; g.fillRect(0, 0, 288, 288); dibujo(g, p.d, 144, 144, 168, p.t); return c; }
  /** Y al final, su portada, sobre la página de papel. */
  function portada(p, img) { var c = lienzo(W, 600), g = c.getContext('2d'), s = Math.min(520 / img.naturalHeight, 620 / img.naturalWidth), w = img.naturalWidth * s, h = img.naturalHeight * s, x = (W - w) / 2, y = (600 - h) / 2; papel(g, W, 600, p, false); g.save(); g.shadowColor = 'rgba(0,0,0,.36)'; g.shadowBlur = 34; g.shadowOffsetY = 14; g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.restore(); g.drawImage(img, x, y, w, h); return c; }
  return { pagina: pagina, sello: sello, portada: portada, letras: function (t) { var f = document.fonts; return f && f.load ? Promise.all([f.load('500 92px "Playfair Display"', t), f.load('200px Tinta', t)]).catch(function () {}) : Promise.resolve(); } };
};
