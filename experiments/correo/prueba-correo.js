// Pruebas de lo que ve cada persona en su correo (22 de diciembre de 2026): el orden, su única caja, sus ajustes, su saludo
// según el momento, el inglés, la voz de la casa y el correo del último día de la prueba. Con dobles de Apps Script: sin red
// y sin Google. Carga el cartero y el módulo de WhatsApp juntos, como en el proyecto.
// Uso: node experiments/correo/prueba-correo.js
'use strict';
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');
const path = require('path');

const DIR = path.join(__dirname, '..', '..', 'apps-script');
const CODIGO = ['Triggui Correos Semanales.js', 'Triggui WhatsApp.js', 'Triggui Apuntados.js', 'Triggui Ensayos.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8'));
const RAIZ = 'https://raw.githubusercontent.com/badirnakid/triggui-content/main/';
const SECRETO = 'x'.repeat(96);
const firmados = buf => Array.from(buf, b => (b > 127 ? b - 256 : b));
const haceDias = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const DIAS28 = d => 'SUBSCRIBED_TRIAL ' + haceDias(28 - d) + ' 09:00';   // una prueba a la que le quedan d días

const frases = (idioma, base) => ['abrir', 'profundizar', 'aterrizar', 'resonar'].map((r, i) => Object.assign({ phrase: base + ' ' + (i + 1) + '.' }, idioma === 'es' ? { rol_sinfonico: r } : { role_symphonic: r }));
const tarjeta = (t, a, b, c) => ({ titulo: t, subtitulo: a, parrafoTop: b, parrafoBot: c, style: { accent: '#E8C24A' } });   // un acento claro, que hay que oscurecer
function libro(n, slug, titulo, tituloEn, extra) {
  return Object.assign({ titulo, titulo_en: tituloEn, autor: 'Ana Ruiz', _slug: slug, _edicion_numero: n, portada: 'https://img.example/' + slug + '.jpg',
    colores: ['#1D2D5F', '#2D2F9B', '#9862D0', '#D5A9E4'], textColors: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#1A1A1A'],
    tarjeta: tarjeta('La tarjeta de ' + titulo, '¿Y si fuera hoy?', 'Uno. [H]Lo que importa está delante[/H]. Dos.', 'Tres. [H]Basta con empezar[/H].'),
    tarjeta_en: tarjeta('The card of ' + tituloEn, 'What if it were today?', 'One. [H]What matters is in front of you[/H]. Two.', 'Three. [H]It is enough to begin[/H].'),
    _nucleus: { edition_blocks_es: frases('es', 'Frase del bloque'), og_phrases_es: frases('es', 'Frase de la imagen'), edition_blocks_en: frases('en', 'Block phrase'), og_phrases_en: frases('en', 'Image phrase') },
    _musica: { candidatos: [{ cancion: 'Le onde (Remastered)', preview: 'https://x/a.m4a' }] }, _video: { candidatos: [{ id: 'abc', titulo: 'Ana Ruiz — A short talk | TV (1999)' }] } }, extra || {});
}
const MANUAL = [130, 129, 128, 127, 126, 125, 124, 123, 122, 121].map((n, i) => libro(n, 'libro-' + n, 'Libro ' + n, 'Book ' + n, i === 9 ? { portada: '' } : {}));
const KIDS = [130, 129, 128].map(n => libro(n, 'cuento-' + n, 'Cuento ' + n, 'Story ' + n, { _video: {} }));

const ENC = ['Nombre', 'Apellido', 'Correo', 'Teléfono', 'Source', 'Fecha', '', '', '', 'Último libro', '', '', 'Fecha último', 'Edición', 'Estado', 'Envios', 'IDIOMA', 'WhatsApp', 'PERFIL', 'LIBROS'];
function fila(nombre, correo, estado, op) {
  op = op || {};
  const f = new Array(ENC.length).fill('');
  f[0] = nombre; f[2] = correo; f[14] = estado || ''; f[16] = op.idioma || 'es'; f[17] = op.whatsapp || ''; f[18] = op.perfil || ''; f[19] = op.libros || '';
  if (op.ultimo !== null) { f[9] = op.ultimo || 'Otro libro'; const d = new Date(Date.now() - 10 * 86400000); f[12] = d; f[15] = d.toISOString(); }
  return f;
}
function mundo(filas, op) {
  op = op || {};
  const props = Object.assign({ BAJAS_SECRETO: SECRETO, PERFIL_ACTIVO: 'sí' }, op.props || {});
  const enviados = [], avisos = [], bitacora = [], datos = [ENC.slice()].concat(filas.map(f => f.slice()));
  let cuota = op.cuota === undefined ? 1000 : op.cuota;
  const hoja = {
    getDataRange: () => ({ getValues: () => datos.map(f => f.slice()) }), getLastRow: () => datos.length, getLastColumn: () => Math.max(...datos.map(f => f.length)),
    deleteRow: r => { datos.splice(r - 1, 1); }, appendRow: f => { datos.push(f.slice()); },
    getRange: (r, c, nr, nc) => nr !== undefined
      ? { getValues: () => datos.slice(r - 1, r - 1 + nr).map(f => Array.from({ length: nc }, (_, j) => (f[c - 1 + j] === undefined ? '' : f[c - 1 + j]))) }
      : { getValue: () => (datos[r - 1] && datos[r - 1][c - 1] !== undefined ? datos[r - 1][c - 1] : ''),
          setValue: v => { while (datos.length < r) datos.push([]); while (datos[r - 1].length < c) datos[r - 1].push(''); datos[r - 1][c - 1] = v; } },
  };
  const json = { 'contenido_manual.json': MANUAL, 'contenido_kids.json': KIDS, 'contenido.json': [] };
  const ctx = {
    console, Logger: { log: m => bitacora.push(String(m)) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
    Session: { getScriptTimeZone: () => 'UTC' },
    ContentService: { MimeType: { JSON: 'json', TEXT: 'text' }, createTextOutput: t => ({ texto: t, setMimeType() { return this; } }) },
    MailApp: { getRemainingDailyQuota: () => cuota, sendEmail: (para, asunto, texto) => { avisos.push({ para, asunto, texto }); cuota--; } },
    GmailApp: { sendEmail: (para, asunto, texto, o) => { if (op.falla && op.falla(para, asunto)) throw new Error('falló'); enviados.push({ para, asunto, texto, html: o && o.htmlBody }); cuota -= String(para).split(',').length; } },
    DriveApp: { getFilesByName: () => ({ hasNext: () => false }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => hoja, insertSheet: () => hoja }) },
    Utilities: {
      Charset: { UTF_8: 'UTF-8' }, getUuid: () => crypto.randomUUID(), sleep() {},
      computeHmacSha256Signature: (v, k) => firmados(crypto.createHmac('sha256', Buffer.from(k, 'utf8')).update(Buffer.from(v, 'utf8')).digest()),
      formatDate: (d, tz, f) => { const x = new Date(d).toISOString(); return f.replace('yyyy', x.slice(0, 4)).replace('MM', x.slice(5, 7)).replace('dd', x.slice(8, 10)).replace('HH', x.slice(11, 13)).replace('mm', x.slice(14, 16)); },
    },
    UrlFetchApp: { fetch: url => {
      const a = url.indexOf(RAIZ) === 0 ? url.slice(RAIZ.length) : '';
      if (json[a]) { if (op.sinCatalogos) return { getResponseCode: () => 500, getContentText: () => '' }; return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ libros: json[a] }) }; }
      return { getResponseCode: () => 404, getContentText: () => '' };
    } },
  };
  vm.createContext(ctx);
  CODIGO.forEach((c, i) => vm.runInContext(c, ctx, { filename: 'codigo-' + i + '.js' }));
  vm.runInContext('Math.random = function () { return ' + (op.azar === undefined ? 0.2 : op.azar) + '; };', ctx);
  return { ctx, datos, enviados, avisos, bitacora, hoja, props, correr: () => { ctx.enviarTrigguiLunes(); return enviados; } };
}
/** El correo de la semana de una sola persona. */
function correoDe(estado, op, opMundo) {
  const m = mundo([fila('Sol', 'sol@ejemplo.com', estado, op)], opMundo); m.correr();
  const e = m.enviados.filter(x => !/28 días|28 free days|last free day|último día/.test(x.asunto + x.texto.slice(0, 90)))[0];
  assert.ok(e, estado + ': no salió · ' + m.bitacora.slice(-3).join(' | '));
  return e;
}
/** Lo que se lee: sin estilos, sin etiquetas y sin direcciones. */
const visible = h => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(style|title)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&[lr]dquo;/g, '"').replace(/&zwj;/g, '').replace(/[\u200C\u00A0]/g, ' ').replace(/\s+/g, ' ');
const sinLigas = t => t.replace(/https?:\/\/\S+/g, ' ');
const ligas = e => [...(e.html.replace(/&amp;/g, '&') + ' ' + e.texto).matchAll(/https:\/\/[^"\s<)]+/g)].map(x => x[0]);

let pruebas = 0;
function prueba(nombre, fn) {
  try { fn(); pruebas++; console.log('✔ ' + nombre); }
  catch (e) { console.log('✘ ' + nombre + '\n  ' + (e && e.stack || e)); process.exitCode = 1; }
}

const TIPOS = { completo: 'SUBSCRIBED_MEMBER 2026-11-01', basico: 'SUBSCRIBED_MEMBER_129 2026-11-01', prueba20: DIAS28(20), prueba5: DIAS28(5), gratis: 'SUBSCRIBED_FREE', regreso: 'RESUSCRITO', base: '' };
const TODOS = []; for (const [t, estado] of Object.entries(TIPOS)) for (const perfil of ['', 'kids']) for (const idioma of ['es', 'en']) TODOS.push([t + (perfil ? ' kids' : '') + ' ' + idioma, estado, { perfil, idioma }]);

prueba('primero el libro: nada de idioma, ventas ni ajustes antes de la tarjeta (solo el aviso, con siete días o menos)', () => {
  for (const [nombre, estado, op] of TODOS) {
    const e = correoDe(estado, op), en = op.idioma === 'en', t = (en ? 'The card of ' + (op.perfil ? 'Story' : 'Book') : 'La tarjeta de ' + (op.perfil ? 'Cuento' : 'Libro')) + ' 130';
    for (const x of [e.html, e.texto]) {
      const donde = x.indexOf(t, x.indexOf(t) + 5);   // la primera vez es el «Y más abajo, su tarjeta»
      assert.ok(donde > 0, nombre + ': la tarjeta');
      const antes = x.slice(0, donde), despues = x.slice(donde);
      assert.ok(!/triggui\.com\/(idioma|perfil|entendido)|billing\.stripe/.test(antes), nombre + ': ajustes antes de la tarjeta');
      assert.strictEqual(/buy\.stripe|planes/.test(antes), nombre.indexOf('prueba5') === 0, nombre + ': venta antes de la tarjeta');
      assert.ok(/triggui\.com\/idioma/.test(despues) && /triggui\.com\/entendido/.test(despues), nombre + ': los ajustes, al final');
    }
    assert.ok(!/\{\{|\}\}|\[\/?H\]|undefined|null/.test(e.html + e.texto), nombre + ': ' + (/.{30}(\{\{|\[\/?H\]|undefined|null).{30}/.exec(e.html + e.texto) || [''])[0]);
  }
});

prueba('una sola caja por persona, y es la suya', () => {
  const titulos = { completo: ['Tu Espiral', 'La Espiral de tu familia', 'Your Spiral', "Your family's Spiral"], basico: ['Tu Espiral', 'La Espiral de tu familia', 'Your Spiral', "Your family's Spiral"],
    prueba20: ['Te quedan 20 días gratis', 'Te quedan 20 días gratis', '20 free days left', '20 free days left'], prueba5: ['Te quedan 5 días gratis', 'Te quedan 5 días gratis', 'You have 5 free days left', 'You have 5 free days left'],
    gratis: ['¿Y si te llegan dos a la semana?', '¿Y si te llegan dos a la semana?', 'How about two a week?', 'How about two a week?'], regreso: ['¿Y si te llegan dos a la semana?', '¿Y si te llegan dos a la semana?', 'How about two a week?', 'How about two a week?'],
    base: ['Bajar la app de Triggui es gratis', 'Bajar Triggui Kids es gratis', 'Downloading the Triggui app is free', 'Downloading Triggui Kids is free'] };
  const todas = new Set(Object.values(titulos).flat().map(t => t.replace(/\d+/, 'N')));
  for (const [nombre, estado, op] of TODOS) {
    const e = correoDe(estado, op), tipo = nombre.split(' ')[0], suya = titulos[tipo][(op.idioma === 'en' ? 2 : 0) + (op.perfil ? 1 : 0)];
    const cajas = [...e.html.matchAll(/font-size:18px;line-height:1\.35;font-weight:600[^>]*>([^<]*)</g)].map(x => x[1].replace(/&#39;/g, "'"));
    assert.deepStrictEqual(cajas, [suya], nombre);
    const enTexto = e.texto.split('\n').filter(l => todas.has(l.replace(/\d+/, 'N')));
    assert.deepStrictEqual(enTexto, [suya], nombre + ' (texto)');
  }
});

prueba('a quien paga no se le vende nada: su Espiral, «Mi plan» con su correo y, en Básico, cómo pasar a Completo contestando', () => {
  for (const [estado, basico] of [[TIPOS.completo, false], [TIPOS.basico, true]]) for (const perfil of ['', 'kids']) for (const idioma of ['es', 'en']) {
    const e = correoDe(estado, { perfil, idioma, whatsapp: 'sí 2026-11-15' });
    assert.ok(!/buy\.stripe|#planes/.test(e.html + e.texto), estado);
    assert.ok(ligas(e).filter(u => u.indexOf('https://billing.stripe.com/p/login/') === 0).every(u => new URL(u).searchParams.get('prefilled_email') === 'sol@ejemplo.com') && /billing\.stripe/.test(e.html) && /billing\.stripe/.test(e.texto), estado);
    assert.ok(e.html.indexOf(idioma === 'en' ? '>My plan<' : '>Mi plan<') !== -1);
    assert.strictEqual(/Contesta este correo y te pasamos a Completo|Reply to this email and we'll move you to Complete/.test(e.texto), basico, estado);
  }
  assert.ok(!/billing\.stripe/.test(correoDe(TIPOS.prueba20).html), 'quien no paga no tiene «Mi plan»');
});

prueba('dejar de recibirlos: la liga dice idioma y si paga; al miembro la respuesta le avisa que su plan sigue, y a Badir también', () => {
  const liga = e => new URL(ligas(e).find(u => /\/entendido\?/.test(u))).searchParams;
  assert.deepStrictEqual([liga(correoDe(TIPOS.completo)).get('m'), liga(correoDe(TIPOS.completo)).get('l'), liga(correoDe(DIAS28(20))).get('m'), liga(correoDe(TIPOS.basico, { idioma: 'en' })).get('l')], ['1', null, null, 'en']);
  const baja = estado => { const m = mundo([fila('Sol', 'sol@ejemplo.com', estado)]), q = liga(correoDe(estado)); const r = JSON.parse(m.ctx.manejarUnsubscribe('sol@ejemplo.com', q.get('token'), 'json').texto); return [r, m.datos[1][14], m.avisos]; };
  const [r, estado, avisos] = baja(TIPOS.completo);
  assert.deepStrictEqual(r, { ok: true, first_name: 'Sol', miembro: true }); assert.ok(/^UNSUBSCRIBED .* \(era SUBSCRIBED_MEMBER 2026-11-01\)$/.test(estado), estado);
  assert.ok(avisos.length === 1 && avisos[0].para === 'badir@triggui.com' && /sigue cobrándose/.test(avisos[0].texto));
  const [r2, e2, a2] = baja(DIAS28(20)); assert.deepStrictEqual([r2, a2.length], [{ ok: true, first_name: 'Sol' }, 0]); assert.ok(/^UNSUBSCRIBED [\d-]+ [\d:]+$/.test(e2), e2);
});

prueba('la prueba, día por día: de 28 a 8, cuántos quedan y los planes; de 7 a 2, el aviso con su liga; el último, ni caja ni aviso', () => {
  for (let d = 28; d >= 1; d--) {
    const e = correoDe(DIAS28(d)), v = visible(e.html), aviso = /Seguir con Completo · \$149 al mes/.test(v), planes = /Ver los planes/.test(v);
    assert.deepStrictEqual([planes, aviso], [d >= 8, d >= 2 && d <= 7], 'quedan ' + d);
    assert.strictEqual(new RegExp('Te quedan ' + d + ' días gratis').test(v), d >= 2, 'quedan ' + d);
    if (aviso) { assert.ok(/o con Básico, uno a la semana: \$129 al mes/.test(v)); assert.strictEqual(ligas(e).filter(u => /buy\.stripe/.test(u) && new URL(u).searchParams.get('prefilled_email') === 'sol@ejemplo.com').length, 4); }
  }
  const kids = correoDe(DIAS28(12), { perfil: 'kids' }); assert.ok(/https:\/\/triggui\.com\/kids\?[^"]*#planes/.test(kids.html) && /Espiral de tu familia/.test(kids.html));
  const en = correoDe(DIAS28(12), { idioma: 'en' }); assert.ok(/https:\/\/triggui\.com\/en\/\?[^"]*#planes/.test(en.html));
  const ek = correoDe(DIAS28(12), { idioma: 'en', perfil: 'kids' }); assert.ok(/https:\/\/triggui\.com\/en\/kids\?[^"]*#planes/.test(ek.html));
});

prueba('al gratis se le dice qué cambia; si ya recibe el WhatsApp de los lunes, no se le ofrece', () => {
  const sin = correoDe('SUBSCRIBED_FREE'), con = correoDe('SUBSCRIBED_FREE', { whatsapp: 'sí 2026-11-15' });
  assert.ok(/otro libro cada jueves y uno más cada lunes por WhatsApp\. Y tu Espiral, en cualquier teléfono\./.test(visible(sin.html)));
  assert.ok(/otro libro cada jueves\. Y tu Espiral, en cualquier teléfono\./.test(visible(con.html)));
  for (const e of [sin, con]) assert.ok(/buy\.stripe\.com\/8x2dRb4Zw6YkcuIbzf24003/.test(e.html) && !/7sYeVfgIebeAbqEdHn24007/.test(e.html));
});

prueba('la voz de la casa: sin emojis, sin rayas largas y sin las palabras que ya no se usan, en el HTML y en el texto', () => {
  const NO = /[\u2013\u2014]|[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}]|chispa|barra mágica|magic bar|periodo|momento exacto|exact moment|señales|valor en 30|una edición viva|Cancelar suscripción|\+?52 1 ?55|155 3239|Sigue bajando|Prefer English/iu;
  for (const [nombre, estado, op] of TODOS) {
    const e = correoDe(estado, op);
    for (const x of [visible(e.html), sinLigas(e.texto).replace(/─/g, ''), e.asunto]) assert.ok(!NO.test(x), nombre + ': ' + (x.match(new RegExp('.{0,30}(?:' + NO.source + ').{0,30}', 'iu')) || [''])[0]);
    assert.ok(/WhatsApp (\+52 )?55 3239 4017/.test(visible(e.html)) && /wa\.me\/5215532394017/.test(e.html), nombre);
  }
});

prueba('el inglés es inglés: ni una palabra de la casa en español (menos la liga para cambiar), y con «MXN» en cada precio', () => {
  for (const [nombre, estado, op] of TODOS.filter(x => x[2].idioma === 'en')) {
    const e = correoDe(estado, op);
    for (const x of [visible(e.html), sinLigas(e.texto)]) {
      const y = x.replace('Leer en español', '');
      assert.ok(!/[áéíóúñ¿¡«»]|\b(tu|tus|libro|libros|semana|gratis|dejar|cambiar|días|cuento|cuentos|abrir|ver|al mes|aquí)\b/i.test(y), nombre + ': ' + (y.match(/.{0,30}([áéíóúñ¿¡«»]|\b(tu|tus|libro|libros|semana|gratis|dejar|cambiar|cuento|abrir|ver)\b).{0,30}/i) || [''])[0]);
      for (const p of x.match(/\$[\d,]+[^$]{0,6}/g) || []) assert.ok(/MXN/.test(p), nombre + ': ' + p);
    }
    assert.ok(/<html lang="en">/.test(e.html));
  }
});

prueba('las cuatro frases del correo (asunto, vista previa, apertura y cierre) nunca se repiten', () => {
  for (const azar of [0, 0.2, 0.5, 0.8, 0.99]) for (const idioma of ['es', 'en']) {
    const e = correoDe(TIPOS.completo, { idioma }, { azar }), otras = [...e.html.matchAll(/(Frase del bloque|Frase de la imagen|Block phrase|Image phrase) \d\./g)].map(x => x[0]);
    assert.strictEqual(otras.length, 3, otras.join(' · '));
    assert.strictEqual(new Set(otras.concat(e.asunto)).size, 4, e.asunto + ' · ' + otras.join(' · '));
  }
});

prueba('lo resaltado lleva su puntuación dentro, y el texto plano va sin marcas y en su idioma', () => {
  const e = correoDe(TIPOS.completo);
  assert.ok(/>Lo que importa está delante\.<\/span> Dos\./.test(e.html) && />Basta con empezar\.<\/span>/.test(e.html), 'el punto, dentro del color');
  assert.ok(/Uno\. Lo que importa está delante\. Dos\./.test(e.texto) && /EDICIÓN · #130/.test(e.texto) && /De Ana Ruiz/.test(e.texto));
  const i = correoDe(TIPOS.completo, { idioma: 'en' });
  assert.ok(/One\. What matters is in front of you\. Two\./.test(i.texto) && /EDITION · #130/.test(i.texto) && /By Ana Ruiz/.test(i.texto) && !/Lo que importa/.test(i.texto));
});

prueba('todo se lee: botones y ligas con contraste de al menos 4.5, con cualquier color de libro', () => {
  const { ctx } = mundo([]); let semilla = 7; const azar = () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) {
    const h = '#' + [0, 0, 0].map(() => Math.floor(azar() * 256).toString(16).padStart(2, '0')).join('');
    for (const fondo of ['#FFFFFF', '#F7F7F8', ctx.mixHex(h, '#FFFFFF', 0.09)]) assert.ok(ctx._contrast(ctx.tintaLegible_(h, fondo), fondo) >= 4.5, h + ' sobre ' + fondo);
    assert.ok(ctx._contrast('#FFFFFF', ctx.tintaLegible_(h, '#FFFFFF')) >= 4.5, 'el botón ' + h);
  }
  assert.strictEqual(ctx.tintaLegible_('', '#FFFFFF'), '#1A1A1A');
  assert.ok(ctx._contrast('#5B6070', '#FFFFFF') >= 4.5 && ctx._contrast('#5B6070', '#F7F7F8') >= 4.5 && ctx._contrast('#4A4A4A', '#F7F7F8') >= 4.5);
});

prueba('las puertas: cuatro, con su verbo; tres, con la del libro a lo ancho; y los títulos, limpios y en dos renglones', () => {
  const a = correoDe(TIPOS.completo), k = correoDe(TIPOS.completo, { perfil: 'kids' }), v = visible(a.html);
  for (const x of ['Tu libro Libro 130, Ana Ruiz Abrir', 'Su melodía Le onde Escuchar', 'Su video Ana Ruiz: A short talk: TV Ver', 'Kids Un cuento para leer juntos Abrir', 'Y más abajo, su tarjeta: «La tarjeta de Libro 130»']) assert.ok(v.indexOf(x) !== -1, x + ' · ' + v.slice(0, 700));
  assert.ok(!/colspan="2" valign="top"/.test(a.html) && /colspan="2" valign="top"/.test(k.html), 'sin video quedan tres: la del cuento ocupa el renglón');
  const { ctx } = mundo([]);
  for (const [t, r] of [['El hombre en busca de sentido', 'El hombre en busca de sentido'], ['Adagietto from Symphony No. 5 in C-Sharp Minor', 'Adagietto from Symphony No. 5…'], ['Principios', 'Principios'], ['The Cure for Loneliness with U.S. Surgeon General Vivek Murthy', 'The Cure for Loneliness…'], ['', '']]) assert.strictEqual(ctx.enDosRenglones_(t, 21), r);
  const largo = ctx.enDosRenglones_('Cómo ganar amigos e influir sobre las personas de hoy', 21); assert.strictEqual(largo, 'Cómo ganar amigos e influir…');
});

prueba('cada momento tiene su saludo: alta, pago, regreso, cambio de perfil y de idioma, y el segundo de la semana', () => {
  const T = DIAS28(28), dice = (motivo, estado, op, idioma) => { const m = mundo([fila('sol', 'sol@ejemplo.com', estado, op)]); const r = m.ctx.enviarTrigguiAUno('sol@ejemplo.com', 2, 'sol', { motivo }); assert.ok(r.ok, r.reason); const t = m.enviados[0].texto.split('\n'); assert.ok(/^Frase del bloque 2|^Block phrase 2|^\S.+$/.test(t[0]) && t[1] === '', 'primero la vista previa y un renglón en blanco: ' + t.slice(0, 3)); return t.slice(2, 4).join(' '); };
  assert.strictEqual(dice('alta', T), 'Hola, Sol: Qué gusto tenerte aquí. Este es tu primer libro. Durante 28 días te llegan dos a la semana, lunes y jueves, gratis.');
  assert.strictEqual(dice('alta', T, { perfil: 'kids' }), 'Hola, Sol: Qué gusto tenerte aquí. Este es el primer cuento para leer juntos. Durante 28 días te llegan dos a la semana, lunes y jueves, gratis.');
  assert.strictEqual(dice('alta', T, { idioma: 'en' }), 'Hi Sol, Good to have you here. This is your first book. For 28 days you get two a week, Monday and Thursday, free.');
  assert.ok(/Desde ahora te llegan dos a la semana, lunes y jueves\.$/.test(dice('pago', TIPOS.completo)) && /Desde ahora te llega uno cada lunes\.$/.test(dice('pago', TIPOS.basico)));
  assert.ok(/Qué gusto que vuelvas\. Este es tu libro de esta semana\.$/.test(dice('regreso', T)));
  assert.ok(/Listo: desde hoy te llega Triggui Kids\. Este es el cuento de esta semana\.$/.test(dice('cambio', T, { perfil: 'kids' })));
  assert.ok(/Done: from today Triggui comes to you in English\. Here's your book of the week\.$/.test(dice('idioma', T, { idioma: 'en' })));
  assert.ok(/Este es tu segundo libro de la semana\.$/.test(dice('segundo', T)));
});

prueba('de verdad, por el formulario: la bienvenida saluda como primera vez, y quien vuelve o cambia de página, como tal', () => {
  const alta = (m, extra) => JSON.parse(m.ctx.doPost({ parameter: Object.assign({ email: 'sol@ejemplo.com', first_name: 'Sol', phone: '', source: 'x', t0: String(Date.now() - 9000), dt: '9000' }, extra) }).texto);
  const nueva = mundo([]); assert.strictEqual(alta(nueva).result, 'new'); assert.ok(/Este es tu primer libro\./.test(nueva.enviados[0].texto) && /Te quedan 28 días gratis/.test(nueva.enviados[0].texto));
  const vieja = mundo([fila('Sol', 'sol@ejemplo.com', '')]); assert.strictEqual(alta(vieja).result, 'new'); assert.ok(/Este es tu primer libro\./.test(vieja.enviados[0].texto));
  const vuelve = mundo([fila('Sol', 'sol@ejemplo.com', 'UNSUBSCRIBED ' + haceDias(2))]); assert.strictEqual(alta(vuelve).result, 'reactivated'); assert.ok(/Qué gusto que vuelvas\./.test(vuelve.enviados[0].texto));
  const cambia = mundo([fila('Sol', 'sol@ejemplo.com', DIAS28(20))]); assert.strictEqual(alta(cambia, { perfil: 'kids' }).result, 'cambio'); assert.ok(/Listo: desde hoy te llega Triggui Kids\./.test(cambia.enviados[0].texto));
});

prueba('la víspera (sin fila) lleva saludo, puertas y ajustes, y ninguna caja', () => {
  const m = mundo([]); const r = m.ctx.enviarTrigguiAUno('badir@triggui.com', 0, 'Badir', { libro: KIDS[0], perfil: 'kids' }); assert.ok(r.ok, r.reason);
  const v = visible(m.enviados[0].html); assert.ok(/Badir/.test(v) && !/Este es el cuento de esta semana/.test(v) && /El cuento Cuento 130/.test(v) && /Dejar de recibir estos correos/.test(v)); assert.ok(!/font-size:19px/.test(m.enviados[0].html));
});

// ── El último día de la prueba ─────────────────────────────────────────────────────────────────────────────────
const slugs = a => a.map(b => b._slug + ',t:' + b.titulo.toLowerCase().replace(/\s+/g, '-')).join(',');
prueba('el último día: un correo con los libros que le llegaron, en orden y con su página, y los tres planes con su correo', () => {
  const m = mundo([fila('Sol', 'sol@ejemplo.com', DIAS28(1), { libros: slugs(MANUAL.slice(0, 5).reverse()) })]);
  const r = m.ctx.enviarUltimosDias_(m.hoja); assert.deepStrictEqual([r.tocan, r.enviados, r.errores], [1, 1, 0]);
  const e = m.enviados[0], v = visible(e.html);
  assert.strictEqual(e.asunto, 'Los libros que te encontraron en estos 28 días');
  assert.ok(/Hoy terminan tus 28 días gratis\. En este tiempo te encontraron estos libros:/.test(v) && /no se te cobra y dejamos de escribirte/.test(v), v);
  assert.deepStrictEqual([...e.html.matchAll(/app\.triggui\.com\/t\/(libro-\d+)\/\?w=e/g)].map(x => x[1]), ['libro-126', 'libro-127', 'libro-128', 'libro-129', 'libro-130']);
  assert.deepStrictEqual([...e.html.matchAll(/<img src="https:\/\/img\.example\/(libro-\d+)\.jpg"[^>]*alt="([^"]+)"/g)].map(x => x[2]), ['Libro 126', 'Libro 127', 'Libro 128', 'Libro 129', 'Libro 130']);
  for (const p of ['8x2dRb4Zw6YkcuIbzf24003', '7sYeVfgIebeAbqEdHn24007', '00w7sN2Ro96s0M0fPv24004']) assert.ok(ligas(e).filter(u => u.indexOf(p) !== -1).length === 2 && ligas(e).filter(u => u.indexOf(p) !== -1).every(u => new URL(u).searchParams.get('prefilled_email') === 'sol@ejemplo.com' && new URL(u).searchParams.get('client_reference_id') === 'adultos-es'), p);
  const c = m.datos[0].indexOf('FIN_PRUEBA'); assert.ok(c > 0 && m.datos[1][c] === new Date().toISOString().slice(0, 10));
  assert.strictEqual(m.ctx.enviarUltimosDias_(m.hoja).tocan, 0, 'una sola vez'); assert.strictEqual(m.enviados.length, 1);
});

prueba('el último día, a quién sí y a quién no: por días, y nunca a miembros, a la base, a vencidos ni a bajas', () => {
  const toca = estado => { const m = mundo([fila('Sol', 'sol@ejemplo.com', estado)]); return m.ctx.enviarUltimosDias_(m.hoja).enviados; };
  for (let d = 28; d >= -5; d--) assert.strictEqual(toca(DIAS28(d)), d <= 1 && d >= -2 ? 1 : 0, 'quedan ' + d);
  for (const e of [TIPOS.completo, TIPOS.basico, '', 'SUBSCRIBED_FREE', 'RESUSCRITO', 'SUBSCRIBED_EXPIRED ' + haceDias(1) + ' (era ' + DIAS28(0) + ')', 'UNSUBSCRIBED ' + haceDias(1)]) assert.strictEqual(toca(e), 0, e);
  const tarde = mundo([fila('Sol', 'sol@ejemplo.com', DIAS28(0), { libros: 'libro-130' })]); tarde.ctx.enviarUltimosDias_(tarde.hoja);
  assert.ok(/Terminaron tus 28 días gratis\. En este tiempo te encontró este libro:/.test(tarde.enviados[0].texto) && /Sigue siendo tuyo/.test(tarde.enviados[0].texto));
});

prueba('el último día en Kids, en inglés, sin historia, con varios correos y sin catálogos', () => {
  const de = (f, op) => { const m = mundo([f], op); m.ctx.enviarUltimosDias_(m.hoja); assert.strictEqual(m.enviados.length, 1, m.bitacora.join(' | ')); return m.enviados[0]; };
  const k = de(fila('Sol', 'sol@ejemplo.com', DIAS28(1), { perfil: 'kids', libros: 'cuento-129,cuento-130' }));
  assert.ok(k.asunto === 'Los cuentos que llegaron a tu casa en estos 28 días' && /app\.triggui\.com\/kids\/t\/cuento-129\//.test(k.html) && /client_reference_id=kids-es/.test(k.html) && /Espiral de tu familia/.test(k.html));
  const i = de(fila('Sol', 'sol@ejemplo.com', DIAS28(1), { idioma: 'en', libros: 'libro-129' }));
  assert.ok(i.asunto === 'The books that found you in these 28 days' && /app\.triggui\.com\/t\/libro-129\/en\//.test(i.html) && /this book found you:/.test(i.texto) && /Book 129, by Ana Ruiz/.test(i.texto) && !/[áéíóúñ¿¡]/.test(sinLigas(i.texto).replace('Leer en español', '')));
  const s = de(fila('Sol', 'sol@ejemplo.com', DIAS28(1), { ultimo: null })); assert.ok(s.asunto === 'Hoy es tu último día gratis en Triggui' && /Si quieres que los libros te sigan encontrando:/.test(s.texto) && !/<img(?! src="cid:logoTriggui")/.test(s.html));
  const j = de(fila('Sol', 'sol@ejemplo.com', DIAS28(1), { ultimo: 'Libro 127' })); assert.ok(/libro-127/.test(j.html), 'sin historia, al menos el último');
  const v = de(fila('Sol', 'a@x.com, b@x.com', DIAS28(1))); assert.ok(v.para === 'a@x.com,b@x.com' && /^Hola:/.test(v.texto) && !/Sol/.test(v.texto));
  assert.ok(/Hoy es tu último día gratis/.test(de(fila('Sol', 'sol@ejemplo.com', DIAS28(1), { libros: 'libro-129' }), { sinCatalogos: true }).asunto), 'sin catálogos sale igual, sin portadas');
});

prueba('el último día: si falla o no hay cuota, no queda marcado y sale a la siguiente; y nunca tumba el envío de la mañana', () => {
  const f = () => fila('Sol', 'sol@ejemplo.com', DIAS28(1), { libros: 'libro-129' });
  const m = mundo([f()], { falla: (p, a) => /28 días/.test(a) }); const r = m.ctx.enviarUltimosDias_(m.hoja); assert.deepStrictEqual([r.enviados, r.errores], [0, 1]); assert.strictEqual(m.datos[0].indexOf('FIN_PRUEBA'), -1);
  const q = mundo([f()], { cuota: 3 }); const rq = q.ctx.enviarUltimosDias_(q.hoja); assert.deepStrictEqual([rq.enviados, rq.pendientes], [0, 1]);
  const t = mundo([f(), fila('Ana', 'ana@ejemplo.com', TIPOS.completo)]); vm.runInContext('enviarUltimosDias_ = function () { throw new Error("x"); };', t.ctx); t.correr(); assert.strictEqual(t.enviados.length, 2);
});

prueba('la mañana completa del último día: su correo especial y el libro de esa semana, sin aviso repetido; al día siguiente, vencida y en silencio', () => {
  const m = mundo([fila('Sol', 'sol@ejemplo.com', DIAS28(1), { libros: 'libro-128' })]); m.correr();
  assert.deepStrictEqual(m.enviados.map(e => /28 días/.test(e.asunto)), [true, false]); assert.ok(!/buy\.stripe|días gratis/.test(m.enviados[1].html));
  assert.ok(/^SUBSCRIBED_TRIAL/.test(m.datos[1][14])); assert.ok(/libro-130/.test(m.datos[1][19]), 'y el de hoy queda en su historia');
  const d = mundo([(() => { const f = m.datos[1].slice(); f[14] = DIAS28(0); return f; })()]); d.datos[0] = m.datos[0].slice(); d.correr();
  assert.strictEqual(d.enviados.length, 0); assert.ok(/^SUBSCRIBED_EXPIRED/.test(d.datos[1][14]));
});

prueba('las muestras para Badir: ocho correos, solo a él, sin lugares vacíos y sin tocar la hoja; y el interruptor de los perfiles', () => {
  const m = mundo([fila('Sol', 'sol@ejemplo.com', DIAS28(1))], { props: { PERFIL_ACTIVO: '' } }), antes = JSON.stringify(m.datos);
  const r = [...m.ctx.ensayoCorreos(), ...m.ctx.ensayoUltimoDia()]; assert.ok(r.length === 8 && r.every(x => /: mandada$/.test(x)), r.join('\n'));
  assert.ok(m.enviados.length === 8 && m.enviados.every(e => e.para === 'badir@triggui.com' && /^\[Muestra: /.test(e.asunto) && !/\{\{|undefined/.test(e.html + e.texto)));
  assert.deepStrictEqual(m.enviados.slice(0, 4).map(e => (/font-size:18px;line-height:1\.35;font-weight:600[^>]*>([^<]*)</.exec(e.html) || [])[1]), ['Te quedan 20 días gratis', 'Te quedan 5 días gratis', 'Tu Espiral', 'La Espiral de tu familia']);
  assert.strictEqual(JSON.stringify(m.datos), antes);
  assert.ok(!/triggui\.com\/perfil/.test(m.enviados[0].html)); assert.deepStrictEqual(JSON.parse(JSON.stringify(m.ctx.perfilPrender())), { perfilActivo: true }); assert.strictEqual(m.props.PERFIL_ACTIVO, 'si');
  m.ctx.ensayoCorreos(); assert.ok(/triggui\.com\/perfil/.test(m.enviados[8].html)); assert.strictEqual(m.ctx.perfilApagar().perfilActivo, false);
});

prueba('los correos que no traen libro van en el mismo papel: la letra de Triggui, un solo botón, el logo y la misma casa al final; en Kids, amarillo con orilla negra; sin emojis', () => {
  const m = mundo([fila('Sol', 'sol@ejemplo.com', DIAS28(1), { libros: 'libro-129' })]), en = (l, k) => vm.runInContext(`IDIOMA_ENVIO_ACTUAL = '${l}'; PERFIL_ENVIO_ACTUAL = '${k ? 'kids' : 'adultos'}';`, m.ctx);
  for (const l of ['es', 'en']) for (const k of [false, true]) { en(l === 'es' ? 'en' : 'es', k); const alta = m.ctx.espiralCorreo_({ nombre: 'Sol', lang: l, kids: k, clave: 'ABCD234567', motivo: 'alta' }), clave = m.ctx.espiralCorreo_({ nombre: 'Sol', lang: l, kids: k, clave: 'ABCD234567', motivo: 'clave' }), pausada = m.ctx.espiralCorreo_({ nombre: 'Sol', lang: l, kids: k, clave: 'ABCD234567', pausada: true, motivo: 'alta' }); en(l, k); const fin = m.ctx.ultimoDiaCorreo_({ nombre: 'Sol', correo: 'sol@ejemplo.com', hoy: true, libros: [{ titulo: 'Uno', autor: 'Ana', portada: 'https://img.example/1.jpg', acento: '#E8C24A', u: 'https://app.triggui.com/t/uno/?w=e' }] });
    for (const x of [alta, clave, pausada, fin]) { const v = visible(x.html); assert.ok(x.html.includes('cid:logoTriggui') && /triggui\.com · @triggui · WhatsApp (\+52 )?55 3239 4017/.test(v) && x.texto.includes('triggui.com · @triggui · WhatsApp ' + (l === 'en' ? '+52 ' : '') + '55 3239 4017'), l + k); assert.ok(!/Noto Serif|#7B61FF|#5B45D6|undefined|\{\{/.test(x.html + x.texto) && !/\p{Extended_Pictographic}|[—–]/u.test(v + x.texto.replace(/─/g, '')), l + k + v.slice(0, 200)); assert.ok(l === 'es' || !/[áéíóúñ¿¡]/.test(v.replace('Leer en español', '')), v); }
    for (const x of [alta, clave]) assert.ok(x.html.includes('ABCD234567') && x.html.includes(k ? 'background:#FFD60A;color:#111111;border:2px solid #000000;' : 'background:#FFFFFF;color:#111111;') && x.html.includes(k ? 'border:3px solid #000000;' : 'background:#08080C;') && /carita de corazones|heart-eyes face/.test(visible(x.html)), 'su Espiral, en la caja de Triggui');
    assert.ok(!pausada.html.includes('ABCD234567') && !/background:#08080C/.test(pausada.html), 'pausada: sin caja y sin clave'); assert.ok(fin.html.includes(k ? 'background:#FFD60A;color:#000000;border:2px solid #000000;' : 'background:' + m.ctx.tintaLegible_('#E8C24A', '#FFFFFF') + ';color:#FFFFFF;'), 'el botón del último día'); }
});

prueba('el día 29 de una prueba es «vencida», no «sin fecha»', () => {
  const { ctx } = mundo([]), q = d => ctx.trialDiasRestantes(fila('x', 'x@x.com', DIAS28(d)));
  assert.deepStrictEqual([q(28), q(1), q(0), q(-1), q(-2), ctx.trialDiasRestantes(fila('x', 'x@x.com', 'SUBSCRIBED_FREE'))], [28, 1, 0, -2, -2, -1]);
  assert.strictEqual(ctx.debeMarcarseExpired(fila('x', 'x@x.com', DIAS28(-1))), true); assert.strictEqual(ctx.debeMarcarseExpired(fila('x', 'x@x.com', 'SUBSCRIBED_FREE')), false);
});

console.log(process.exitCode ? 'FALLÓ: ' + pruebas + ' pruebas pasadas.' : 'Todo en verde: ' + pruebas + ' pruebas pasadas.');
