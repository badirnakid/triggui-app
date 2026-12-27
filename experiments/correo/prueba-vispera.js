// Pruebas del aviso de la víspera (C831): la vista previa a Badir la tarde anterior a cada edición.
// Con dobles de Apps Script, sin red y sin Google, y con el reloj fijo en la zona del guion (America/Mexico_City).
// Uso: node experiments/correo/prueba-vispera.js
'use strict';
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');
const path = require('path');

const DIR = path.join(__dirname, '..', '..', 'apps-script');
const CARTERO = fs.readFileSync(path.join(DIR, 'Triggui Correos Semanales.js'), 'utf8');
const WHATSAPP = fs.readFileSync(path.join(DIR, 'Triggui WhatsApp.js'), 'utf8');
const RAW = 'https://raw.githubusercontent.com/badirnakid/triggui-content/main/';
const URL_MANUAL = RAW + 'contenido_manual.json', URL_KIDS = RAW + 'contenido_kids.json';
const ZONA = 'America/Mexico_City';

// Domingo 13 de diciembre de 2026, 19:05 de México (01:05 UTC del lunes); el miércoles 16, a la misma hora.
const DOMINGO_19 = Date.UTC(2026, 11, 14, 1, 5, 0);
const MIERCOLES_19 = Date.UTC(2026, 11, 17, 1, 5, 0);

const T = { titulo: 'Tarjeta', subtitulo: 'Sub', parrafoTop: 'Arriba.', parrafoBot: 'Abajo.', style: { accent: '#3355AA' } };
const libro = (titulo, autor, extra) => Object.assign({ titulo, autor, tarjeta: T, portada: 'https://portadas.ejemplo.com/x.jpg' }, extra || {});
const ADULTOS_NUEVA = libro('Principios', 'Ray Dalio', { _slug: 'principios', _edicion_numero: 125, _manual_generated_at: '2026-12-13T23:31:00.000Z' });   // 17:31
const KIDS_NUEVA = libro('Orejas de mariposa', 'Luisa Aguilar', { _slug: 'orejas-de-mariposa', _edicion_numero: 126, _manual_generated_at: '2026-12-13T22:30:00.000Z' });   // 16:30
const ADULTOS_VIEJA = libro('La ciencia del éxito', 'Napoleon Hill', { _slug: 'la-ciencia-del-exito', _edicion_numero: 124, _manual_generated_at: '2026-12-10T12:05:22.816Z' });
const KIDS_VIEJA = libro('James y el melocotón gigante', 'Roald Dahl', { _slug: 'james-y-el-melocoton-gigante', _edicion_numero: 120, _manual_generated_at: '2026-11-30T11:12:48.560Z' });

function partes(d, tz) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const o = {};
  f.formatToParts(new Date(d)).forEach(p => { o[p.type] = p.value; });
  if (o.hour === '24') o.hour = '00';
  return o;
}

function nuevoMundo(op) {
  op = op || {};
  const props = Object.assign({ BAJAS_SECRETO: 'x'.repeat(96) }, op.props || {});
  const enviados = [], avisos = [], bitacora = [], escrituras = [], perfiles = [], whatsapp = [], orden = [];
  let cuota = op.cuota === undefined ? 1000 : op.cuota;
  // Los encabezados de la hoja de verdad (como en prueba-segundo.js): con IDIOMA y PERFIL nada crea columnas.
  const ENC = ['Nombre', 'Apellido', 'Correo', 'Teléfono', 'Source', 'Fecha', '', '', '', 'Último libro', '', '', 'Fecha último', 'Edición', 'Estado', 'Envios', 'IDIOMA', 'WhatsApp', 'PERFIL', 'LIBROS'];
  const hoja = {
    getDataRange() { return { getValues: () => [ENC.slice()] }; },
    getLastRow() { return 1; },
    getLastColumn() { return ENC.length; },
    getRange(r, c, nr, nc) {
      if (r < 1) throw new Error('The starting row of the range is too small.');
      if (nr !== undefined) return { getValues: () => (r === 1 ? [ENC.slice(c - 1, c - 1 + nc)] : [new Array(nc).fill('')]) };
      return { getValue: () => (r === 1 ? (ENC[c - 1] || '') : ''), setValue: v => escrituras.push([r, c, v]) };
    },
  };
  const catalogos = { [URL_MANUAL]: op.adultos || [ADULTOS_NUEVA, ADULTOS_VIEJA], [URL_KIDS]: op.kids || [KIDS_NUEVA, KIDS_VIEJA] };
  const activadores = (op.activadores || []).map(f => ({ f, getHandlerFunction: () => f }));
  const ctx = {
    console,
    Logger: { log: m => bitacora.push(String(m)) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock() { return true; }, releaseLock() {} }) },
    Session: { getScriptTimeZone: () => ZONA },
    MailApp: { getRemainingDailyQuota: () => cuota, sendEmail: (para, asunto, texto) => { avisos.push({ para, asunto, texto }); orden.push('aviso'); cuota--; } },
    GmailApp: {
      sendEmail: (para, asunto, texto, opciones) => {
        enviados.push({ para, asunto, texto, html: opciones && opciones.htmlBody });
        orden.push('previa');
        cuota -= String(para).split(',').length;
      },
    },
    DriveApp: { getFilesByName: () => ({ hasNext: () => false }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => hoja }) },
    ScriptApp: {
      WeekDay: { MONDAY: 'MONDAY', WEDNESDAY: 'WEDNESDAY', THURSDAY: 'THURSDAY', SUNDAY: 'SUNDAY' },
      getProjectTriggers: () => activadores.slice(),
      deleteTrigger: t => activadores.splice(activadores.indexOf(t), 1),
      newTrigger: f => { const t = { f, getHandlerFunction: () => f }; const c = { timeBased: () => c, onWeekDay: d => { t.dia = d; return c; }, atHour: h => { t.hora = h; return c; }, create: () => { activadores.push(t); return t; } }; return c; },
    },
    Utilities: {
      Charset: { UTF_8: 'UTF-8' },
      computeHmacSha256Signature: (valor, llave) => Array.from(crypto.createHmac('sha256', Buffer.from(llave, 'utf8')).update(Buffer.from(valor, 'utf8')).digest(), b => (b > 127 ? b - 256 : b)),
      getUuid: () => crypto.randomUUID(),
      sleep: () => {},
      formatDate: (d, tz, fmt) => {
        const p = partes(d, tz);
        return fmt.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute);
      },
    },
    UrlFetchApp: {
      fetch: url => {
        if (catalogos[url]) {
          if ((op.fallan || []).indexOf(url) !== -1) return { getResponseCode: () => 500, getContentText: () => '' };
          return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ libros: catalogos[url] }) };
        }
        if (/^https:\/\/portadas\.ejemplo\.com\//.test(url)) return { getResponseCode: () => 404 };
        throw new Error('URL inesperada: ' + url);
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(CARTERO, ctx, { filename: 'cartero.js' });
  vm.runInContext(WHATSAPP, ctx, { filename: 'whatsapp.js' });
  // El correo armado y el WhatsApp de prueba, de mentira: se anota con qué perfil y qué libro se pidió cada uno.
  ctx.__perfil = (opciones, perfil) => perfiles.push({ perfil, libro: opciones && opciones.libro && opciones.libro.titulo });
  ctx.__wa = (lang, cat) => { whatsapp.push([lang, cat]); orden.push('whatsapp'); return op.waFalla ? { ok: false, codigo: 132001, detalle: 'plantilla no aprobada' } : { ok: true }; };
  vm.runInContext([
    'prepararEmailParaEnvio = function (opciones) {',
    '  __perfil(opciones, PERFIL_ENVIO_ACTUAL);',
    '  var l = (opciones && opciones.libro) || { titulo: "Del catálogo", autor: "x", tarjeta: { parrafoBot: "", style: {} } };',
    '  return { ok: true, libro: l, subject: "Edición · " + l.titulo, finalHTML: "<html><body><p>" + l.titulo + "</p></body></html>", finalPlain: l.titulo, inlineImages: {} };',
    '};',
    'waProbar_ = function (lang, cat) { return __wa(lang, cat); };',
  ].join('\n'), ctx);
  const fijo = op.hoy || DOMINGO_19;
  vm.runInContext('(function () { var D = Date, FIJO = ' + fijo + '; function F() { return arguments.length ? new (Function.prototype.bind.apply(D, [null].concat([].slice.call(arguments))))() : new D(FIJO); }' +
    ' F.prototype = D.prototype; F.now = function () { return FIJO; }; F.UTC = D.UTC; F.parse = D.parse; Date = F; })();', ctx);
  return { ctx, enviados, avisos, bitacora, escrituras, perfiles, whatsapp, orden, activadores, props };
}

let pruebas = 0;
function prueba(nombre, fn) {
  try { fn(); pruebas++; console.log('✔ ' + nombre); }
  catch (e) { console.log('✘ ' + nombre + '\n  ' + (e && e.stack || e)); process.exitCode = 1; }
}

prueba('el domingo, con todo nuevo y el WhatsApp prendido: dos correos de muestra, dos WhatsApp y el resumen al final', () => {
  const m = nuevoMundo({ props: { WA_ACTIVO: 'si' } });
  const r = m.ctx.avisoVispera({ triggerUid: 'x' });   // así lo llama el activador
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(m.enviados.map(e => [e.para, e.asunto]), [['badir@triggui.com', 'Edición · Principios'], ['badir@triggui.com', 'Edición · Orejas de mariposa']]);
  assert.deepStrictEqual(m.perfiles, [{ perfil: 'adultos', libro: 'Principios' }, { perfil: 'kids', libro: 'Orejas de mariposa' }]);
  assert.deepStrictEqual(m.whatsapp, [['es', 'adultos'], ['es', 'kids']]);
  assert.deepStrictEqual(m.orden, ['previa', 'previa', 'whatsapp', 'whatsapp', 'aviso'], 'el resumen sale al último, arriba en el buzón');
  assert.strictEqual(m.avisos.length, 1);
  const a = m.avisos[0];
  assert.strictEqual(a.para, 'badir@triggui.com');
  assert.strictEqual(a.asunto, 'Triggui: mañana sale «Principios» y, en Kids, «Orejas de mariposa»');
  assert.ok(a.texto.indexOf('Adultos: #125 «Principios», de Ray Dalio.\nPágina: https://app.triggui.com/t/principios/') !== -1, a.texto);
  assert.ok(a.texto.indexOf('Kids: #126 «Orejas de mariposa», de Luisa Aguilar.\nPágina: https://app.triggui.com/kids/t/orejas-de-mariposa/') !== -1, a.texto);
  assert.ok(/y a las 9 por WhatsApp/.test(a.texto));
  assert.ok(/Adultos: te llegó a tu WhatsApp de prueba; Kids: te llegó a tu WhatsApp de prueba/.test(a.texto), a.texto);
  assert.ok(a.texto.indexOf('te llegaron aparte (Adultos y Kids). Son de verdad: no toques «darme de baja» en ellos.') !== -1, a.texto);
  assert.ok(/a más tardar a las 6 de la mañana/.test(a.texto) && /🎬 Publicar ya el siguiente libro/.test(a.texto));
  assert.ok(a.texto.indexOf('https://github.com/badirnakid/triggui-app/actions/workflows/triggui.yml') !== -1);
  assert.strictEqual(m.escrituras.length, 0, 'la vista previa no toca la hoja');
  assert.strictEqual(r.correos, 3);
});

prueba('con la pregunta de los lunes prendida, el WhatsApp de prueba es la pregunta de mañana, la de adultos y la de Kids; la que Meta no ha aprobado, el libro de la semana', () => {
  const con = (adultos, kids) => { const m = nuevoMundo({ props: { WA_ACTIVO: 'si' } }), dias = []; m.ctx.__puerta = (d, k) => { dias.push([new Date(d).getTime(), !!k]); return k ? kids : adultos; }; vm.runInContext('var puMuestra_ = function (d, k) { return __puerta(d, k); };', m.ctx); m.ctx.avisoVispera(); return { m, dias }; };
  const a = con({ ok: true }, { ok: true }); assert.deepStrictEqual(a.dias, [[DOMINGO_19 + 864e5, false], [DOMINGO_19 + 864e5, true]], 'una vez cada una, con la fecha del lunes'); assert.deepStrictEqual(a.m.whatsapp, []); assert.ok(/Adultos: te llegó a tu WhatsApp de prueba; Kids: te llegó/.test(a.m.avisos[0].texto));
  assert.deepStrictEqual(con({ ok: true }, null).m.whatsapp, [['es', 'kids']]); assert.deepStrictEqual(con(null, { ok: true }).m.whatsapp, [['es', 'adultos']]); assert.deepStrictEqual(con(null, null).m.whatsapp, [['es', 'adultos'], ['es', 'kids']]);
  const c = con({ ok: false, codigo: 131026, detalle: 'no se pudo entregar' }, null); assert.deepStrictEqual(c.m.whatsapp, [['es', 'kids']]); assert.ok(/Adultos: no salió \(131026: no se pudo entregar\)/.test(c.m.avisos[0].texto), c.m.avisos[0].texto);
});

prueba('el miércoles no hay WhatsApp de prueba (el del jueves todavía no existe) ni se promete', () => {
  const del = (b, iso) => Object.assign({}, b, { _manual_generated_at: iso });
  const m = nuevoMundo({ hoy: MIERCOLES_19, props: { WA_ACTIVO: 'si' },
    adultos: [del(ADULTOS_NUEVA, '2026-12-16T23:31:00.000Z')], kids: [del(KIDS_NUEVA, '2026-12-16T22:30:00.000Z')] });
  m.ctx.avisoVispera();
  assert.deepStrictEqual(m.whatsapp, []);
  assert.strictEqual(m.enviados.length, 2);
  assert.ok(!/WhatsApp de prueba/.test(m.avisos[0].texto) && !/a las 9 por WhatsApp/.test(m.avisos[0].texto), m.avisos[0].texto);
});

prueba('el domingo con el WhatsApp apagado: no lo manda y lo dice', () => {
  const m = nuevoMundo();
  m.ctx.avisoVispera();
  assert.deepStrictEqual(m.whatsapp, []);
  assert.ok(/El WhatsApp de los lunes sigue apagado \(WA_ACTIVO\): no te mandé su prueba\./.test(m.avisos[0].texto), m.avisos[0].texto);
});

prueba('si Kids no salió: el asunto y la primera línea de Kids lo dicen, con la que sigue publicada y su fecha', () => {
  const m = nuevoMundo({ props: { WA_ACTIVO: 'si' }, kids: [KIDS_VIEJA] });
  m.ctx.avisoVispera();
  const a = m.avisos[0];
  assert.strictEqual(a.asunto, 'Triggui: ⚠️ no salió la edición de Kids para mañana');
  assert.ok(a.texto.indexOf('⚠️ Kids: no salió la edición de mañana (la publicada sigue siendo la anterior). La publicada es #120 «James y el melocotón gigante», de Roald Dahl, del 30/11 05:12.') !== -1, a.texto);
  assert.ok(/con el catálogo «kids»/.test(a.texto));
  assert.deepStrictEqual(m.enviados.map(e => e.asunto), ['Edición · Principios'], 'solo la muestra de la que sí salió');
  assert.deepStrictEqual(m.whatsapp, [['es', 'adultos']]);
});

prueba('si no salió ninguna: el asunto lo dice y no manda muestras', () => {
  const m = nuevoMundo({ adultos: [ADULTOS_VIEJA], kids: [KIDS_VIEJA] });
  const r = m.ctx.avisoVispera();
  assert.strictEqual(m.avisos[0].asunto, 'Triggui: ⚠️ no salió ninguna edición para mañana');
  assert.strictEqual(m.enviados.length, 0);
  assert.deepStrictEqual(Array.from(r.estado, s => s.nueva), [false, false]);
});

prueba('si un catálogo no se puede leer, lo dice con su motivo y el resto sigue', () => {
  const m = nuevoMundo({ fallan: [URL_KIDS] });
  m.ctx.avisoVispera();
  assert.ok(/⚠️ Kids: no salió la edición de mañana \(no pude leer el catálogo: HTTP 500\)\./.test(m.avisos[0].texto), m.avisos[0].texto);
  assert.strictEqual(m.enviados.length, 1);
});

prueba('si la muestra o el WhatsApp fallan, el resumen dice por qué', () => {
  const m = nuevoMundo({ props: { WA_ACTIVO: 'si' }, waFalla: true, cuota: 4 });
  m.ctx.avisoVispera();
  assert.strictEqual(m.enviados.length, 0);
  assert.ok(m.avisos[0].texto.indexOf('No te llegó la muestra de Adultos (sin cuota de correo hoy) ni la de Kids (sin cuota de correo hoy).') !== -1, m.avisos[0].texto);
  assert.ok(!/te llegaron aparte/.test(m.avisos[0].texto), 'no dice que llegaron si no llegaron');
  assert.ok(m.avisos[0].texto.indexOf('Adultos: no salió (132001: plantilla no aprobada); Kids: no salió (132001: plantilla no aprobada)') !== -1, m.avisos[0].texto);
});

prueba('una edición vieja de más de 8 horas no cuenta como la de mañana; una de hace 7, sí', () => {
  const hace = h => new Date(DOMINGO_19 - h * 3600 * 1000).toISOString();
  const m = nuevoMundo({ adultos: [libro('Siete', 'A', { _manual_generated_at: hace(7) })], kids: [libro('Nueve', 'B', { _manual_generated_at: hace(9) })] });
  const r = m.ctx.ensayoVispera();
  assert.deepStrictEqual(Array.from(r.estado, s => s.nueva), [true, false]);
  assert.strictEqual(r.estado[0].pagina, '', 'sin slug no hay página');
});

prueba('el ensayo no manda nada y dice lo que mandaría', () => {
  const m = nuevoMundo({ props: { WA_ACTIVO: 'si' } });
  const r = m.ctx.ensayoVispera();
  assert.strictEqual(r.ensayo, true);
  assert.deepStrictEqual([m.enviados.length, m.avisos.length, m.whatsapp.length], [0, 0, 0]);
  assert.strictEqual(r.asunto, 'Triggui: mañana sale «Principios» y, en Kids, «Orejas de mariposa»');
  assert.ok(/El domingo te manda también el WhatsApp de prueba/.test(r.texto));
});

prueba('la víspera prepara en Meta los botones de los libros que vienen y dice cuáles son; el ensayo solo los dice; si falla, el aviso sale igual', () => {
  const con = (m, truena) => { m.preparo = 0; m.ctx.__preparo = () => { m.preparo++; if (truena) throw new Error('sin red'); };
    vm.runInContext("waPrepararLibros = function () { __preparo(); }; waBotonesQueVienen_ = function () { return '· Juntos: ¿Qué nos acerca? (en revisión de Meta)'; };", m.ctx); return m; };
  const m = con(nuevoMundo());
  m.ctx.avisoVispera();
  assert.strictEqual(m.preparo, 1);
  assert.ok(m.avisos[0].texto.indexOf('Los botones de WhatsApp de los libros que vienen:\n· Juntos: ¿Qué nos acerca? (en revisión de Meta)\n') !== -1, m.avisos[0].texto);
  const e = con(nuevoMundo());
  assert.ok(/libros que vienen:\n· Juntos/.test(e.ctx.ensayoVispera().texto)); assert.strictEqual(e.preparo, 0, 'el ensayo no le manda nada a Meta');
  const f = con(nuevoMundo(), true);
  f.ctx.avisoVispera();
  assert.ok(f.avisos.length === 1 && !/libros que vienen/.test(f.avisos[0].texto));
});

prueba('el activador: domingo y miércoles a las 19, sin duplicarse y sin tocar los demás', () => {
  const m = nuevoMundo({ activadores: ['enviarTrigguiLunes', 'avisoVispera'] });
  m.ctx.instalarAvisoVispera();
  m.ctx.instalarAvisoVispera();
  const mios = m.activadores.filter(t => t.f === 'avisoVispera');
  assert.deepStrictEqual(mios.map(t => [t.dia, t.hora]), [['SUNDAY', 19], ['WEDNESDAY', 19]]);
  assert.ok(m.activadores.some(t => t.f === 'enviarTrigguiLunes'));
  m.ctx.quitarAvisoVispera();
  assert.deepStrictEqual(m.activadores.map(t => t.f), ['enviarTrigguiLunes']);
});

prueba('enviarTrigguiAUno: el perfil forzado vale solo sin fila y solo con «kids» o «adultos»; la bienvenida de siempre no cambia', () => {
  const m = nuevoMundo();
  m.ctx.enviarTrigguiAUno('badir@triggui.com', 0, 'Badir', { perfil: 'kids' });
  m.ctx.enviarTrigguiAUno('badir@triggui.com', 0, 'Badir', { perfil: 'otro' });
  m.ctx.enviarTrigguiAUno('badir@triggui.com', 0, 'Badir');
  assert.deepStrictEqual(m.perfiles.map(p => p.perfil), ['kids', 'adultos', 'adultos']);
  assert.strictEqual(m.escrituras.length, 0);
});

console.log(process.exitCode ? 'FALLÓ: ' + pruebas + ' pruebas pasadas.' : 'Todo en verde: ' + pruebas + ' pruebas pasadas.');
