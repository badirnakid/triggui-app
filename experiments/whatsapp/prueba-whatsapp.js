#!/usr/bin/env node
/* Pruebas de apps-script/Triggui WhatsApp.js con dobles de Apps Script (sin red, sin Google, sin Meta).
 * Correr: node experiments/whatsapp/prueba-whatsapp.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ARCHIVO = path.join(__dirname, "..", "..", "apps-script", "Triggui WhatsApp.js");
const CODIGO = fs.readFileSync(ARCHIVO, "utf8");
const PUERTAS = fs.readFileSync(path.join(__dirname, "..", "..", "apps-script", "Triggui Puertas.js"), "utf8");   // C1030
const APUNTADOS = fs.readFileSync(path.join(__dirname, "..", "..", "apps-script", "Triggui Apuntados.js"), "utf8");   // 30 de diciembre de 2026
const PUERTAS_JSON = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "public", "puertas.json"), "utf8"));
// sanitizarNombre es del cartero (la usa también el correo): se toma el texto real de su función, no una copia.
const CARTERO = fs.readFileSync(path.join(__dirname, "..", "..", "apps-script", "Triggui Correos Semanales.js"), "utf8");
const SANITIZAR = (CARTERO.match(/function sanitizarNombre\(raw\) \{[\s\S]*?\n\}\n/) || [""])[0];
if (!SANITIZAR) throw new Error("No encontré sanitizarNombre en el cartero");
// C477: el perfil (sus constantes y funciones) también vive en el cartero: se toma su bloque real.
const PERFIL = (CARTERO.match(/\/\* 👧 C477: el perfil de cada persona[\s\S]*?\nfunction colPerfil_\(sheet, crear\) \{[\s\S]*?\n\}\n/) || [""])[0];
if (!PERFIL) throw new Error("No encontré el bloque del perfil en el cartero");
const CONTENIDO_URL = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/contenido_manual.json";
const KIDS_URL = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/contenido_kids.json";

const LIBRO_A = {
  _slug: "libro-de-prueba", titulo: "Libro de prueba", titulo_en: "Test book", autor: "Autora", _edicion_numero: 112,
  frases: ["🗺 Primera frase.", "🌓 Segunda\nfrase.", "✋ Tercera."], frases_en: ["First phrase.", "Second phrase."],
  tarjeta_en: { titulo: "x" },
  _musica: { candidatos: [{ cancion: "C1", artista: "A1", pie: "Pie 1", preview: "https://x/1" },
    { cancion: "C2", artista: "A2", pie: "Pie 2", preview: "https://x/2" }, { cancion: "C3", artista: "A3", pie: "", preview: null }] },
  _video: { candidatos: [{ id: "vid1", titulo: "V1" }, { id: "vid2", titulo: "V2" }] }
};
const LIBRO_K = {
  _slug: "cuento-de-prueba", titulo: "Cuento", _edicion_numero: 40, frases: ["K1", "K2"], tarjeta_en: null,
  _musica: { candidatos: [{ cancion: "KC", artista: "KA", pie: "KP", preview: "https://k" }] }, _video: { candidatos: [] }
};

const ENC = ["Nombre", "Apellido", "Email", "Teléfono", "", "", "", "", "", "", "", "", "", "", "Estado", "IDIOMA", "WhatsApp", "", "", "Trial"];
function fila(nombre, tel, estado, idioma, whatsapp, trial) {
  const f = new Array(20).fill("");
  f[0] = nombre; f[3] = tel; f[14] = estado; f[15] = idioma; f[16] = whatsapp; f[19] = trial || "";
  return f;
}
function filasBase() {
  return [ENC.slice(),
    fila("Ana", "55 1111 1111", "SUBSCRIBED", "es", "sí 2026-11-15"),
    fila("Bob", "+1 416 555 0101", "SUBSCRIBED", "en", "Sí"),
    fila("Carla", "5522222222", "SUBSCRIBED", "", "si kids"),
    fila("Dan", "5533333333", "UNSUBSCRIBED 2026-10-01", "es", "sí"),
    fila("Eva", "", "SUBSCRIBED", "es", "sí"),
    fila("Fer", "5544444444", "SUBSCRIBED", "es", ""),
    fila("Gil", "5555555555", "SUBSCRIBED", "es", "baja 2026-11-01"),
    fila("Hugo", "+52 1 55 1111 1111", "SUBSCRIBED", "es", "sí"),
    fila("Ines", "5566666666", "SUBSCRIBED_EXPIRED", "es", "sí"),
    fila("Juan", "123", "SUBSCRIBED", "es", "sí"),
    fila("Kim", "5577777777", "TRIAL", "es", "sí", "vencido"),
    fila("Luis", "5588888888", "SUBSCRIBED", "es", "sí ✔")];
}

function hojaFalsa(filas) {
  const h = {
    filas: filas.map(function (f) { return f.slice(); }), congeladas: 0,
    getDataRange: function () { return { getValues: function () { return h.filas.map(function (f) { return f.slice(); }); } }; },
    getRange: function (r, c, nr, nc) {
      return {
        getValue: function () { const v = (h.filas[r - 1] || [])[c - 1]; return v === undefined ? "" : v; },
        setValue: function (v) { while (h.filas.length < r) h.filas.push([]); h.filas[r - 1][c - 1] = v; },
        setValues: function (V) { if (V.length !== nr || V.some(function (f) { return f.length !== nc; })) throw new Error("El número de filas o de columnas no coincide"); V.forEach(function (f, i) { while (h.filas.length < r + i) h.filas.push([]); f.forEach(function (v, j) { h.filas[r - 1 + i][c - 1 + j] = typeof v === "string" ? v.replace(/^'/, "") : v; }); }); },
        clearContent: function () { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (h.filas[r - 1 + i]) h.filas[r - 1 + i][c - 1 + j] = ""; while (h.filas.length && h.filas[h.filas.length - 1].every(function (v) { return v === ""; })) h.filas.pop(); },
        getValues: function () {
          const out = [];
          for (let i = 0; i < (nr || 1); i++) {
            const f = [];
            for (let j = 0; j < (nc || 1); j++) { const v = (h.filas[r - 1 + i] || [])[c - 1 + j]; f.push(v === undefined ? "" : v); }
            out.push(f);
          }
          return out;
        }
      };
    },
    appendRow: function (f) { h.filas.push(f.slice()); },
    getLastRow: function () { return h.filas.length; },
    getLastColumn: function () { return Math.max.apply(null, [0].concat(h.filas.map(function (f) { return f.length; }))); },
    setFrozenRows: function (n) { h.congeladas = n; }
  };
  return h;
}

function resp(code, texto) { return { getResponseCode: function () { return code; }, getContentText: function () { return texto; } }; }

function entorno(opciones) {
  opciones = opciones || {};
  const props = Object.assign({}, opciones.props || {});
  const cache = {};
  const llamadas = [], correos = [], logs = [], activadores = [];
  const libroHojas = {
    hojas: { "Triggui Emails Prueba": hojaFalsa(opciones.filas || filasBase()) },
    getSheetByName: function (n) { return this.hojas[n] || null; },
    insertSheet: function (n) {
      const h = hojaFalsa([]);
      if (opciones.fallaEnLlamada) {   // la llamada número N a appendRow de esta hoja truena (la 1 es el encabezado)
        let veces = 0;
        const original = h.appendRow;
        h.appendRow = function (f) { veces++; if (veces === opciones.fallaEnLlamada) throw new Error("Servicio de hojas"); return original(f); };
      }
      this.hojas[n] = h;
      return h;
    }
  };
  let n = 0;
  const meta = opciones.meta || function () { return { code: 200, body: { messages: [{ id: "wamid.T" + n }] } }; };
  const sandbox = {
    console: console,
    SHEET_NAME: "Triggui Emails Prueba", UNSUBSCRIBE_COL: 15, CONTENIDO_URL: CONTENIDO_URL, DIAG_EMAIL: "diag@ejemplo.com",
    isRowUnsubscribed: function (row) { return String(row[14] || "").toUpperCase().startsWith("UNSUBSCRIBED"); },
    debeMarcarseExpired: function (row) { return row[19] === "vencido"; },
    colIdioma: function () { return 16; },
    leerIdiomaFila: function (sheet, rowIdx) { return String(sheet.getRange(rowIdx, 16).getValue() || "").toLowerCase() === "en" ? "en" : "es"; },
    PropertiesService: { getScriptProperties: function () { return {
      getProperty: function (k) { return props[k] === undefined ? null : props[k]; },
      setProperty: function (k, v) { props[k] = String(v); },
      deleteProperty: function (k) { delete props[k]; } }; } },
    CacheService: { getScriptCache: function () { return { get: function (k) { return cache[k] || null; }, put: function (k, v) { cache[k] = v; }, remove: function (k) { delete cache[k]; } }; } },
    SpreadsheetApp: { getActiveSpreadsheet: function () { return libroHojas; } },
    Utilities: { sleep: function () {}, getUuid: function () { return require("crypto").randomUUID(); }, formatDate: function (d, zona, forma) { return forma === "H" ? String(opciones.hora === undefined ? 9 : opciones.hora) : d.toISOString().slice(0, 10); } },
    LockService: { getScriptLock: function () { return { waitLock: function () { if (opciones.candado) throw new Error("ocupado"); }, releaseLock: function () {} }; } },
    Session: { getScriptTimeZone: function () { return "UTC"; } },
    MailApp: { sendEmail: function (to, asunto, texto) { correos.push({ to: to, asunto: asunto, texto: texto }); }, getRemainingDailyQuota: function () { return opciones.cuota === undefined ? 90 : opciones.cuota; } },
    Logger: { log: function (x) { logs.push(String(x)); } },
    ScriptApp: {
      WeekDay: { MONDAY: "MONDAY" },
      getProjectTriggers: function () { return activadores.slice(); },
      deleteTrigger: function (t) { activadores.splice(activadores.indexOf(t), 1); },
      newTrigger: function (f) {
        const t = { f: f, getHandlerFunction: function () { return f; } };
        const cadena = { timeBased: function () { return cadena; }, onWeekDay: function (d) { t.dia = d; return cadena; },
          atHour: function (h) { t.hora = h; return cadena; }, after: function (ms) { t.despues = ms; return cadena; },
          create: function () { activadores.push(t); return t; } };
        return cadena;
      }
    },
    UrlFetchApp: {
      fetch: function (url, o) {
        o = o || {};
        llamadas.push({ url: url, o: o });
        if (url === CONTENIDO_URL) return resp(200, JSON.stringify({ libros: [opciones.libroA || LIBRO_A].concat(opciones.catalogo || []) }));
        if (url === "https://app.triggui.com/puertas.json") return opciones.puertas ? resp(200, JSON.stringify(opciones.puertas)) : resp(404, "");
        if (/^https:\/\/app\.triggui\.com\/lunes\/(kids\/)?[a-z-]+\.jpg$/.test(url)) return { getResponseCode: function () { return opciones.sinDibujo ? 404 : 200; }, getBlob: function () { return { getBytes: function () { return [1, 2, 3]; } }; } };
        if (url === KIDS_URL) return resp(200, JSON.stringify({ libros: [opciones.libroK || LIBRO_K].concat(opciones.catalogoKids || []) }));
        if (/\/messages$/.test(url)) { n++; const r = meta(JSON.parse(o.payload), n); return resp(r.code, JSON.stringify(r.body)); }
        if (/\?fields=whatsapp_business_manager_messaging_limit$/.test(url)) {
          if (!opciones.escalon) throw new Error("sin red");
          return resp(200, JSON.stringify({ whatsapp_business_manager_messaging_limit: opciones.escalon, id: "1234567890" }));
        }
        if (/messaging_limit_tier/.test(url)) return resp(400, JSON.stringify({ error: { code: 100, message: "campo retirado" } }));
        if (/\?fields=quality_rating,status,health_status$/.test(url)) {   // C485: verde por defecto
          const pedida = Array.isArray(opciones.calidad) ? (opciones.calidad.length > 1 ? opciones.calidad.shift() : opciones.calidad[0]) : opciones.calidad;
          if (pedida === "sin red") throw new Error("sin red");
          const c = pedida || { code: 200, body: { quality_rating: "GREEN", status: "CONNECTED", id: "1234567890",
            health_status: { can_send_message: "AVAILABLE", entities: [] } } };
          return resp(c.code, JSON.stringify(c.body));
        }
        if (/\/uploads\?/.test(url)) return resp(200, JSON.stringify({ id: "upload:ABC" }));
        if (/\/upload:ABC$/.test(url)) return resp(200, JSON.stringify({ h: "HANDLE1" }));
        if (/^https:\/\/triggui\.com\/api\/hoja\?b=/.test(url)) { const c = opciones.sinHoja && opciones.sinHoja(url) || 200; return { getResponseCode: function () { return c; }, getBlob: function () { return { getBytes: function () { return [1, 2, 3]; } }; } }; }   // la página, dibujada
        if (url === "https://app.triggui.com/lunes/paginas.json") return opciones.lista ? resp(200, JSON.stringify(opciones.lista)) : resp(404, "");
        if (/^https:\/\/app\.triggui\.com\/paginas(-kids)?\.json$/.test(url)) return opciones.fichas ? resp(200, JSON.stringify({ v: 1, libros: opciones.fichas })) : resp(404, "");
        if (/\/og(_en)?\.jpg$/.test(url)) {
          const codigo = (opciones.ogFalta && url.indexOf(opciones.ogFalta) !== -1) ? 404 : 200;
          return { getResponseCode: function () { return codigo; }, getBlob: function () { return { getBytes: function () { return [1, 2, 3]; } }; } };
        }
        if (/\/message_templates\?fields=name,language,status&limit=200$/.test(url)) {   // la lista de lo que ya hay en Meta
          if (opciones.enMeta === "sin red") throw new Error("sin red");
          return resp(200, JSON.stringify({ data: (opciones.enMeta || []).map(function (x) { return { name: x[0], language: x[1], status: x[2] }; }) }));
        }
        if (/\/message_templates\?name=triggui_libro_[a-z0-9_]+$/.test(url) && o.method === "delete") return resp(200, JSON.stringify({ success: true }));
        if (/\/message_templates$/.test(url)) {
          const r = opciones.alta ? opciones.alta(JSON.parse(o.payload)) : { code: 200, body: { id: "tpl", status: "PENDING" } };
          return resp(r.code, JSON.stringify(r.body));
        }
        if (url === "https://app.triggui.com/botones-wa.json") {
          if (!opciones.botones) return resp(404, "");
          return resp(200, JSON.stringify(opciones.botones));
        }
        if (opciones.numero && /^https:\/\/graph\.facebook\.com\/v\d{2}\.\d\/\d+(\/register)?$/.test(url)) {
          if (opciones.numero === "sin red") throw new Error("sin red");
          const r = opciones.numero(url, JSON.parse(o.payload));
          return resp(r.code, JSON.stringify(r.body));
        }
        if (opciones.cuenta && /^https:\/\/graph\.facebook\.com\/v\d{2}\.\d\/\d+\/subscribed_apps$/.test(url)) {   // C462
          if (opciones.cuenta === "sin red") throw new Error("sin red");
          const r = opciones.cuenta(String(o.method || "get").toLowerCase());
          return resp(r.code, JSON.stringify(r.body));
        }
        if (opciones.menu && /^https:\/\/graph\.facebook\.com\/v\d{2}\.\d\/\d+(\?fields=conversational_automation|\/conversational_automation)$/.test(url)) {
          if (opciones.menu === "sin red") throw new Error("sin red");
          const r = opciones.menu(String(o.method || "get").toLowerCase(), o.payload ? JSON.parse(o.payload) : null);
          return resp(r.code, JSON.stringify(r.body));
        }
        throw new Error("URL inesperada: " + url);
      }
    }
  };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(SANITIZAR, ctx, { filename: "sanitizarNombre (cartero)" });
  vm.runInContext(PERFIL, ctx, { filename: "perfil (cartero)" });
  vm.runInContext(CODIGO, ctx, { filename: "Triggui WhatsApp.js" });
  vm.runInContext(PUERTAS, ctx, { filename: "Triggui Puertas.js" });
  vm.runInContext(APUNTADOS, ctx, { filename: "Triggui Apuntados.js" });
  return { ctx: ctx, props: props, llamadas: llamadas, correos: correos, logs: logs, activadores: activadores, hojas: libroHojas.hojas,
    run: function (expr) { return vm.runInContext(expr, ctx); } };
}

const mensajes = function (E) { return E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }); };
const plantillas = function (E) { return mensajes(E).map(function (m) { const t = JSON.parse(m.o.payload).template; return t.name; }); };
const HOY_TXT = new Date().toISOString().slice(0, 10);
const PROPS_OK = { WA_TOKEN: "TOKEN-DE-PRUEBA", WA_NUMERO_ID: "1234567890", WA_ACTIVO: "si", WA_PUENTE_CLAVE: "k".repeat(40) };

function semilla(clave, libro) {
  const s = String(clave) + "|" + String(libro._edicion_numero || "");
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return Math.abs(h);
}

let pasadas = 0;
function prueba(nombre, fn) {
  try { fn(); pasadas++; console.log("  ✔ " + nombre); }
  catch (e) { console.log("  ✘ " + nombre + "\n    " + (e && e.stack || e)); process.exitCode = 1; }
}

console.log("WhatsApp del lunes · Apps Script");

prueba("el permiso: sí, kids, baja y lo demás", function () {
  const E = entorno();
  const p = function (v) { return JSON.parse(JSON.stringify(E.ctx.waLeerPermiso_(v))); };
  assert.deepStrictEqual(p("sí"), { si: true, baja: false, kids: false });
  assert.deepStrictEqual(p("SÍ 2026-11-15"), { si: true, baja: false, kids: false });
  assert.deepStrictEqual(p("Sí, kids"), { si: true, baja: false, kids: true });
  assert.deepStrictEqual(p("si niños"), { si: true, baja: false, kids: true });
  assert.deepStrictEqual(p("baja 2026-11-20"), { si: false, baja: true, kids: false });
  assert.deepStrictEqual(p("sin permiso"), { si: false, baja: false, kids: false });
  assert.deepStrictEqual(p(""), { si: false, baja: false, kids: false });
  assert.deepStrictEqual(p(null), { si: false, baja: false, kids: false });
  assert.deepStrictEqual(p("no"), { si: false, baja: false, kids: false });
  assert.deepStrictEqual(p("si no contesta, quitar"), { si: false, baja: false, kids: false, raro: true });
  assert.deepStrictEqual(p("sí 15/11"), { si: true, baja: false, kids: false });
  assert.deepStrictEqual(p("Sí. 15/11/2026, kids"), { si: true, baja: false, kids: true });
  assert.deepStrictEqual(p("sí, por WhatsApp"), { si: false, baja: false, kids: false, raro: true });
});

prueba("los teléfonos: lada, México con y sin 1, 044 y salida internacional", function () {
  const E = entorno();
  const t = E.ctx.waTel_, c = E.ctx.waClaveTel_;
  assert.strictEqual(t("55 1111 1111"), "525511111111");
  assert.strictEqual(t("+52 1 55 1111 1111"), "5215511111111");
  assert.strictEqual(c("+52 1 55 1111 1111"), "525511111111");
  assert.strictEqual(c("5511111111"), "525511111111");
  assert.strictEqual(t("044 55 1111 1111"), "525511111111");
  assert.strictEqual(t("001 416 555 0101"), "14165550101");
  assert.strictEqual(t("+1 416 555 0101"), "14165550101");
  assert.strictEqual(t("123"), "");
  assert.strictEqual(t(""), "");
  assert.strictEqual(t("0123456789012"), "");
});

prueba("quiénes reciben: solo «sí», con la elegibilidad del lunes y sin repetidos", function () {
  const E = entorno();
  const L = JSON.parse(JSON.stringify(E.ctx.waPersonas_()));
  assert.deepStrictEqual(L.personas.map(function (p) { return [p.nombre, p.tel, p.lang, p.cat]; }), [
    ["Ana", "525511111111", "es", "adultos"], ["Bob", "14165550101", "en", "adultos"], ["Carla", "525522222222", "es", "kids"]]);
  assert.deepStrictEqual(L.resumen, { conSi: 9, sinTel: 1, telRaro: 1, eeuu: 0, baja: 1, pausa: 0, unsub: 1, expirados: 2, prueba: 0, terminaron: 0, repetidos: 1, lada52: 2, siSinEntender: 1, sinSi: 1, sinSiNuevas: 1, sinSiRenglones: [7] });
});

prueba("la cuenta de quien tiene celular y le falta su «sí»: aparte, los renglones recién puestos (nunca les ha llegado un correo); quien dijo que no, quien se dio de baja y quien no tiene celular, no", function () {
  const filas = filasBase().slice(0, 2), pon = function (tel, estado, wa, fecha) { const f = fila("X", tel, estado, "es", wa); f[12] = fecha || ""; filas.push(f); };
  pon("5510101010", "", ""); pon("5520202020", "", ""); pon("5530303030", "SUBSCRIBED", "", "2026-12-21"); pon("5540404040", "", "no"); pon("5550505050", "UNSUBSCRIBED 2026-10-01", ""); pon("", "", ""); pon("12", "", ""); pon("5560606060", "", "sí"); pon("5570707070", "", "x"); pon("5580808080", "", "sii");
  const r = JSON.parse(JSON.stringify(entorno({ filas: filas }).ctx.waPersonas_()));
  assert.deepStrictEqual([r.personas.length, r.resumen.conSi, r.resumen.sinSi, r.resumen.sinSiNuevas, r.resumen.sinSiRenglones], [2, 2, 6, 5, [3, 4, 5, 9, 11, 12]]);
});

prueba("si la hoja falla a medio envío, el aviso dice cuántos sí salieron", function () {
  const E = entorno({ props: PROPS_OK, fallaEnLlamada: 3 });
  const r = E.ctx.waEnviarLunes();
  assert.ok(/^Se interrumpió: salieron 2 de 3\./.test(r.aviso), r.aviso);
  assert.ok(/WA envíos/.test(r.aviso));
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 2);
  assert.strictEqual(E.correos.length, 1);
});

prueba("si falta la columna, el lunes no sale nada y avisa por correo (no truena)", function () {
  const filas = filasBase(); filas[0][16] = "Otra cosa";
  const E = entorno({ props: PROPS_OK, filas: filas });
  const r = E.ctx.waEnviarLunes();
  assert.strictEqual(r.ok, false);
  assert.ok(/Falta la columna «WhatsApp»/.test(r.aviso));
  assert.strictEqual(E.correos.length, 1);
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 0);
});

prueba("sin la imagen de la edición no sale nada", function () {
  const E = entorno({ props: PROPS_OK, ogFalta: "og_en.jpg" });
  const r = E.ctx.waEnviarLunes();
  assert.ok(/No encuentro la imagen/.test(r.aviso) && /og_en\.jpg/.test(r.aviso));
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 0);
  assert.strictEqual(E.correos.length, 1);
});

prueba("con la primera frase vacía no sale nada", function () {
  const E = entorno({ props: PROPS_OK, libroA: Object.assign({}, LIBRO_A, { frases: ["  ", "b"] }) });
  const r = E.ctx.waEnviarLunes();
  assert.ok(/primera frase/.test(r.aviso));
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 0);
  const F = entorno({ props: PROPS_OK, libroA: Object.assign({}, LIBRO_A, { frases_en: ["", "x"] }) });
  assert.ok(/primera frase/.test(F.ctx.waEnviarLunes().aviso));
});

prueba("sin la columna WhatsApp no sigue y lo dice", function () {
  const filas = filasBase(); filas[0][16] = "Otra cosa";
  const E = entorno({ filas: filas });
  assert.throws(function () { E.ctx.waPersonas_(); }, /Falta la columna «WhatsApp»/);
});

prueba("el ensayo arma todo y no manda nada ni escribe en la hoja", function () {
  const E = entorno({ props: PROPS_OK });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnsayo()));
  assert.strictEqual(r.personas, 3);
  assert.deepStrictEqual(r.porIdioma, { es: 2, en: 1 });
  assert.deepStrictEqual(r.porCatalogo, { adultos: 2, kids: 1 });
  assert.strictEqual(r.muestra.to, "52…11");
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 0);
  assert.ok(!E.hojas["WA envíos"] && !E.hojas["WA eventos"]);
  assert.strictEqual(E.correos.length, 0);
});

prueba("la plantilla de adultos en español: imagen, tres parámetros y tres botones con su carga", function () {
  const E = entorno({ props: PROPS_OK });
  const cfg = E.ctx.waConfig_();
  const p = { tel: "525511111111", clave: "525511111111", lang: "es", cat: "adultos" };
  const c = JSON.parse(JSON.stringify(E.ctx.waPayload_(p, LIBRO_A, cfg)));
  const s = semilla("525511111111", LIBRO_A), m = s % 2, v = Math.floor(s / 7) % 2;
  assert.strictEqual(c.template.name, "triggui_lunes");
  assert.strictEqual(c.template.language.code, "es_MX");
  assert.strictEqual(c.to, "525511111111");
  const comp = c.template.components;
  assert.deepStrictEqual(comp[0], { type: "header", parameters: [{ type: "image", image: { link: "https://app.triggui.com/t/libro-de-prueba/og.jpg" } }] });
  assert.deepStrictEqual(comp[1].parameters.map(function (x) { return x.text; }),
    ["Libro de prueba", "🗺 Primera frase.", "t/libro-de-prueba/?w=s&utm_content=lunes"]);
  assert.deepStrictEqual(comp.slice(2).map(function (b) { return [b.sub_type, b.index, b.parameters[0].payload]; }), [
    ["quick_reply", "0", "tg1|tarjeta|a|libro-de-prueba|es|" + m + "|" + v],
    ["quick_reply", "1", "tg1|melodia|a|libro-de-prueba|es|" + m + "|" + v],
    ["quick_reply", "2", "tg1|video|a|libro-de-prueba|es|" + m + "|" + v]]);
  assert.strictEqual(c._lang, "es");
});

prueba("en inglés: plantilla en_US, imagen og_en, título, frase y liga en inglés", function () {
  const E = entorno({ props: PROPS_OK });
  const c = JSON.parse(JSON.stringify(E.ctx.waPayload_({ tel: "14165550101", clave: "14165550101", lang: "en", cat: "adultos" }, LIBRO_A, E.ctx.waConfig_())));
  assert.strictEqual(c.template.language.code, "en_US");
  assert.strictEqual(c.template.components[0].parameters[0].image.link, "https://app.triggui.com/t/libro-de-prueba/og_en.jpg");
  assert.deepStrictEqual(c.template.components[1].parameters.map(function (x) { return x.text; }),
    ["Test book", "First phrase.", "t/libro-de-prueba/en/?w=s&utm_content=lunes"]);
  assert.ok(/\|en\|/.test(c.template.components[2].parameters[0].payload));
});

prueba("Niños: su plantilla, sus rutas y dos botones; sin video", function () {
  const E = entorno({ props: PROPS_OK });
  const c = JSON.parse(JSON.stringify(E.ctx.waPayload_({ tel: "525522222222", clave: "525522222222", lang: "es", cat: "kids" }, LIBRO_K, E.ctx.waConfig_())));
  assert.strictEqual(c.template.name, "triggui_lunes_ninos");
  assert.strictEqual(c.template.components[0].parameters[0].image.link, "https://app.triggui.com/kids/t/cuento-de-prueba/og.jpg");
  assert.strictEqual(c.template.components[1].parameters[2].text, "kids/t/cuento-de-prueba/?w=s&utm_content=lunes");
  assert.strictEqual(c.template.components.length, 4);
  assert.deepStrictEqual(c.template.components.slice(2).map(function (b) { return b.parameters[0].payload.split("|").slice(1, 3); }), [["tarjeta", "k"], ["melodia", "k"]]);
  assert.ok(/\|0\|0$/.test(c.template.components[2].parameters[0].payload));
});

prueba("si la edición no trae inglés, quien pidió inglés recibe la de español", function () {
  const E = entorno({ props: PROPS_OK });
  const sinEn = Object.assign({}, LIBRO_A, { tarjeta_en: null });
  const c = JSON.parse(JSON.stringify(E.ctx.waPayload_({ tel: "14165550101", clave: "14165550101", lang: "en", cat: "adultos" }, sinEn, E.ctx.waConfig_())));
  assert.strictEqual(c.template.language.code, "es_MX");
  assert.strictEqual(c.template.components[0].parameters[0].image.link, "https://app.triggui.com/t/libro-de-prueba/og.jpg");
  assert.strictEqual(c.template.components[1].parameters[2].text, "t/libro-de-prueba/?w=s&utm_content=lunes");
});

prueba("sin WA_ACTIVO no sale nada y avisa por correo", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_ACTIVO: "" }) });
  const r = E.ctx.waEnviarLunes();
  assert.strictEqual(r.ok, false);
  assert.ok(/WA_ACTIVO/.test(r.aviso));
  assert.strictEqual(E.llamadas.length, 0);
  assert.strictEqual(E.correos.length, 1);
});

prueba("el envío: tres plantillas, su bitácora, su correo; y la segunda vez no repite", function () {
  const E = entorno({ props: PROPS_OK });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.strictEqual(r.aceptados, 3);
  assert.strictEqual(r.errores, 0);
  const envios = E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); });
  assert.strictEqual(envios.length, 3);
  assert.ok(envios.every(function (l) { return l.url === "https://graph.facebook.com/v26.0/1234567890/messages"; }));
  assert.ok(envios.every(function (l) { return l.o.headers.Authorization === "Bearer TOKEN-DE-PRUEBA" && l.o.muteHttpExceptions === true; }));
  assert.ok(envios.every(function (l) { return JSON.parse(l.o.payload)._lang === undefined; }));
  const hoja = E.hojas["WA envíos"];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(hoja.filas[0])), ["Fecha", "Edición", "Teléfono", "Nombre", "Idioma", "Catálogo", "wamid", "Resultado", "Detalle"]);
  assert.deepStrictEqual(hoja.filas.slice(1).map(function (f) { return [f[1], f[2], f[4], f[5], f[6], f[7]]; }), [
    ["libro-de-prueba", "'525511111111", "es", "adultos", "wamid.T1", "aceptado"],
    ["libro-de-prueba", "'14165550101", "en", "adultos", "wamid.T2", "aceptado"],
    ["cuento-de-prueba", "'525522222222", "es", "kids", "wamid.T3", "aceptado"]]);
  assert.strictEqual(E.correos.length, 1);
  assert.ok(/3 de 3/.test(E.correos[0].asunto));
  const r2 = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.strictEqual(r2.aceptados, 0);
  assert.strictEqual(r2.yaTenian, 3);
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 3);
});

prueba("si pasan del tope salen los primeros del tope y el aviso dice cuántos quedaron fuera (C481)", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_TOPE: "2" }) });
  const r = E.ctx.waEnviarLunes();
  assert.strictEqual(r.aceptados, 2);
  assert.strictEqual(r.fueraDelTope, 1);
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 2);
  const aviso = E.correos.filter(function (c) { return /Fuera del tope/.test(c.texto); });
  assert.strictEqual(aviso.length, 1, JSON.stringify(E.correos.map(function (c) { return c.asunto; })));
  assert.ok(/Fuera del tope \(WA_TOPE, 2\): 1\. Salieron primero los que pagan/.test(aviso[0].texto));
});

prueba("los que pagan primero, y la prueba de 28 días sin WhatsApp los lunes (Badir, 18:54 del 16 de noviembre)", function () {
  const filas = [ENC.slice(),
    fila("Pia", "5512121212", "SUBSCRIBED_TRIAL 2026-11-10 09:00", "es", "sí"),
    fila("Quim", "5513131313", "", "es", "sí"),
    fila("Rosa", "5514141414", "SUBSCRIBED_MEMBER_129 2026-11-01", "es", "sí"),
    fila("Sol", "5515151515", "SUBSCRIBED_MEMBER 2026-11-01", "es", "sí")];
  const L = JSON.parse(JSON.stringify(entorno({ filas: filas }).ctx.waPersonas_()));
  assert.deepStrictEqual(L.personas.map(function (p) { return p.nombre; }), ["Rosa", "Sol", "Quim"]);
  assert.strictEqual(L.resumen.prueba, 1);
  const E = entorno({ filas: filas, props: Object.assign({}, PROPS_OK, { WA_TOPE: "2" }) });
  const r = E.ctx.waEnviarLunes();
  assert.strictEqual(r.aceptados, 2);
  assert.strictEqual(r.fueraDelTope, 1);
  const a = E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).map(function (l) { return JSON.parse(l.o.payload).to; });
  assert.deepStrictEqual(a, ["525514141414", "525515151515"]);
});

prueba("el error de una persona no detiene a las demás", function () {
  const E = entorno({ props: PROPS_OK, meta: function (c, n) {
    if (c.to === "14165550101") return { code: 400, body: { error: { code: 131026, message: "Message undeliverable" } } };
    return { code: 200, body: { messages: [{ id: "wamid.T" + n }] } };
  } });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.strictEqual(r.aceptados, 2);
  assert.strictEqual(r.errores, 1);
  assert.strictEqual(r.detenido, "");
  assert.strictEqual(E.hojas["WA envíos"].filas[2][7], "error 131026");
});

prueba("un error de token detiene el envío", function () {
  const E = entorno({ props: PROPS_OK, meta: function () { return { code: 401, body: { error: { code: 190, message: "Invalid OAuth access token" } } }; } });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.strictEqual(r.aceptados, 0);
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).length, 1);
  assert.ok(/^190 · /.test(r.detenido));
});

prueba("si todos los que tienen «sí» están en la prueba, el aviso lo dice así", function () {
  const filas = [ENC.slice(), fila("Pia", "5512121212", "SUBSCRIBED_TRIAL 2026-11-10 09:00", "es", "sí")];
  const r = entorno({ filas: filas, props: PROPS_OK }).ctx.waEnviarLunes();
  assert.ok(/los que lo tienen están en la prueba \(1\), que solo recibe un mensaje, al registrarse/.test(r.aviso), r.aviso);
});

prueba("los parámetros salen sin saltos de línea ni espacios de más, y con tope de largo", function () {
  const E = entorno();
  assert.strictEqual(E.ctx.waLimpia_("a\nb\t c     d  "), "a b c d");
  assert.strictEqual(E.ctx.waLimpia_("x".repeat(20), 10), "xxxxxxxxx…");
  assert.strictEqual(E.ctx.waLimpia_(null), "");
});

prueba("el puente: la clave, la baja, el estado, el 131050 y los botones", function () {
  const E = entorno({ props: PROPS_OK });
  const C = "k".repeat(40);
  assert.strictEqual(E.ctx.waPuente_({ clave: "mala", tipo: "baja", tel: "5215511111111" }).error, "clave");
  const corto = entorno({ props: Object.assign({}, PROPS_OK, { WA_PUENTE_CLAVE: "corta" }) });
  assert.strictEqual(corto.ctx.waPuente_({ clave: "corta", tipo: "baja", tel: "5215511111111" }).error, "clave");
  const b = JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "baja", tel: "5215511111111", motivo: "BAJA" })));
  assert.deepStrictEqual(b, { ok: true, filas: 2, error: "", lang: "es", perfil: "adultos", estado: "baja", hasta: "", correo: true, volveria: true, tuvo: false });
  const hoy = new Date().toISOString().slice(0, 10);
  const principal = E.hojas["Triggui Emails Prueba"];
  assert.strictEqual(principal.filas[1][16], "baja " + hoy + " · antes: sí 2026-11-15", "con lo que decía antes, para poder regresarla");
  assert.strictEqual(principal.filas[8][16], "baja " + hoy + " · antes: sí");
  assert.strictEqual(principal.filas[2][16], "Sí");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "baja", tel: "5299999999" }).error, "sin_fila");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "otro", estado: "read" }).error, "wamid");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "wamid.X", estado: "raro" }).error, "estado");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "wamid.X", estado: "read", tel: "14165550101" }).ok, true);
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "wamid.Y", estado: "failed", codigo: "131050", tel: "5522222222" }).ok, true);
  assert.strictEqual(principal.filas[3][16], "baja " + hoy + " (dejó de recibir marketing) · antes: si kids");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "boton", accion: "melodia", tel: "5215511111111", wamid: "wamid.T1", slug: "libro-de-prueba" }).ok, true);
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "boton", accion: "otra", tel: "5215511111111" }).error, "boton");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "nada" }).error, "tipo");
  const ev = E.hojas["WA eventos"].filas;
  assert.deepStrictEqual(ev.slice(1).map(function (f) { return [f[1], f[2], f[4], f[5]]; }), [
    ["baja", "", "BAJA", "2 fila(s)"], ["baja", "", "BAJA", "0 fila(s)"], ["estado", "wamid.X", "read", ""],
    ["estado", "wamid.Y", "failed", "131050 · "], ["boton", "wamid.T1", "melodia", "libro-de-prueba"]]);
});

prueba("el resumen de la noche junta envíos, estados, botones y bajas de hoy", function () {
  const E = entorno({ props: PROPS_OK });
  E.ctx.waEnviarLunes();
  const C = "k".repeat(40);
  E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "wamid.T1", estado: "delivered" });
  E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "wamid.T1", estado: "read" });
  E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "wamid.T2", estado: "delivered" });
  E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: "wamid.ZZ", estado: "read" });
  E.ctx.waPuente_({ clave: C, tipo: "boton", accion: "tarjeta", tel: "525511111111", wamid: "wamid.T1" });
  E.ctx.waPuente_({ clave: C, tipo: "baja", tel: "525522222222" });
  const r = JSON.parse(JSON.stringify(E.ctx.waResumenDelLunes()));
  assert.deepStrictEqual(r, { enviados: 3, entregados: 2, leidos: 1, fallidos: 0, sinNoticia: 1,
    botones: { tarjeta: 1, melodia: 0, video: 0, libro: 0 }, bajas: 1, bajasMenu: 0, pausas: 0, volvieron: 0, bienvenidas: 0, pruebas: 0,
    dijeronQueSi: 0, dijeronQueNo: 0, calidad: "verde · conectado · Meta: AVAILABLE", freno: "" });
  assert.ok(/Calidad del número ahora: verde · conectado · Meta: AVAILABLE\n/.test(E.correos[E.correos.length - 1].texto));
  assert.ok(!/Atención/.test(E.correos[E.correos.length - 1].texto));
  assert.ok(/el resumen del lunes/.test(E.correos[E.correos.length - 1].asunto));
  const F = entorno({ props: PROPS_OK });
  F.ctx.waHoja_("WA envíos", ["Fecha"]);
  assert.strictEqual(JSON.parse(JSON.stringify(F.ctx.waResumenDelLunes())).enviados, 0);
  assert.strictEqual(F.correos.length, 0, "si hoy no salió nada, no hay correo");
});

const EN_CUENTA = Object.assign({}, PROPS_OK, { WA_WABA_ID: "999", WA_APP_ID: "777" });
const altasEnMeta = function (E) { return E.llamadas.filter(function (l) { return /\/message_templates$/.test(l.url); }).map(function (l) { return JSON.parse(l.o.payload); }); };
const KIDS_EN = Object.assign({}, LIBRO_K, { titulo_en: "Tale", tarjeta_en: { titulo: "x" }, frases_en: ["KE1"] });
prueba("las doce plantillas de respaldo a Meta: lunes, prueba y bienvenida, de adultos y de Kids, en dos idiomas; cada imagen se sube una vez", function () {
  const sin = entorno({ props: PROPS_OK });
  assert.ok(/Faltan WA_TOKEN, WA_WABA_ID o WA_APP_ID/.test(sin.ctx.waCrearPlantillas().aviso));
  const E = entorno({ props: EN_CUENTA, libroK: KIDS_EN });
  const r = JSON.parse(JSON.stringify(E.ctx.waCrearPlantillas()));
  assert.deepStrictEqual(r.map(function (x) { return [x.plantilla, x.idioma, x.http, x.estado, x.error]; }), [
    ["triggui_lunes_v2", "es_MX"], ["triggui_lunes_v2", "en_US"], ["triggui_lunes_kids_v2", "es_MX"], ["triggui_lunes_kids_v2", "en_US"],
    ["triggui_prueba_v2", "es_MX"], ["triggui_prueba_v2", "en_US"], ["triggui_prueba_kids_v2", "es_MX"], ["triggui_prueba_kids_v2", "en_US"],
    ["triggui_bienvenida_v2", "es_MX"], ["triggui_bienvenida_v2", "en_US"], ["triggui_bienvenida_kids_v2", "es_MX"], ["triggui_bienvenida_kids_v2", "en_US"]
  ].map(function (x) { return x.concat([200, "PENDING", ""]); }));
  const todas = altasEnMeta(E);
  assert.ok(todas.every(function (d) { return d.category === "MARKETING"; }));
  const lunes = todas[0], bienv = todas[8];
  assert.deepStrictEqual(lunes.components, [
    { type: "HEADER", format: "IMAGE", example: { header_handle: ["HANDLE1"] } },
    { type: "BODY", text: "Tu libro de esta semana: *{{1}}*\n{{2}}\n\nÁbrelo aquí: https://app.triggui.com/{{3}}\n\n¿Cambios o una pausa? Escribe AJUSTES. Para dejar estos mensajes, escribe BAJA.",
      example: { body_text: [["Libro de prueba", "🗺 Primera frase.", "t/libro-de-prueba/?w=s&utm_content=lunes"]] } },
    { type: "FOOTER", text: "Su tarjeta, su melodía o su video: toca y te llega" },
    { type: "BUTTONS", buttons: [{ type: "QUICK_REPLY", text: "Quiero la tarjeta" }, { type: "QUICK_REPLY", text: "Quiero oír su melodía" }, { type: "QUICK_REPLY", text: "Quiero ver el video" }] }]);
  assert.strictEqual(todas[4].components[1].example.body_text[0][2], "t/libro-de-prueba/?w=s&utm_content=prueba");
  assert.deepStrictEqual(bienv.components[1].example, { body_text: [["Listo, Ana", "Libro de prueba"]] });
  assert.deepStrictEqual(bienv.components[3].buttons, [
    { type: "URL", text: "Abrir mi libro", url: "https://app.triggui.com/{{1}}", example: ["https://app.triggui.com/t/libro-de-prueba/?w=s&utm_content=bienvenida"] },
    { type: "URL", text: "Conocer la app", url: "https://app.triggui.com/?utm_source=whatsapp&utm_medium=bienvenida&utm_campaign=explorar" }]);
  assert.strictEqual(todas[10].components[3].buttons[1].url, "https://app.triggui.com/kids?utm_source=whatsapp&utm_medium=bienvenida&utm_campaign=explorar");
  assert.ok(/^https:\/\/app\.triggui\.com\/kids\/t\/cuento-de-prueba\//.test(todas[10].components[3].buttons[0].example[0]));
  assert.strictEqual(E.llamadas.filter(function (l) { return /\/uploads\?/.test(l.url); }).length, 4, "og y og_en de cada catálogo, una vez cada una");
  const sesion = E.llamadas.filter(function (l) { return /\/uploads\?/.test(l.url); })[0];
  assert.ok(/^https:\/\/graph\.facebook\.com\/v26\.0\/777\/uploads\?file_name=muestra\.jpg&file_length=3&file_type=image%2Fjpeg$/.test(sesion.url));
  const subida = E.llamadas.filter(function (l) { return /\/upload:ABC$/.test(l.url); })[0];
  assert.strictEqual(subida.o.headers.Authorization, "OAuth TOKEN-DE-PRUEBA");
  assert.strictEqual(subida.o.headers.file_offset, "0");
});

prueba("crear plantillas: no repite las que Meta ya tiene, dice cuál no trae inglés y no manda nada si no pudo leer la lista", function () {
  const ya = [["triggui_lunes_v2", "es_MX", "APPROVED"], ["triggui_lunes_v2", "en_US", "PENDING"], ["triggui_lunes_kids_v2", "es_MX", "REJECTED"]];
  const E = entorno({ props: EN_CUENTA, enMeta: ya });
  const r = JSON.parse(JSON.stringify(E.ctx.waCrearPlantillas()));
  assert.strictEqual(r.length, 12);
  assert.deepStrictEqual(r.filter(function (x) { return x.yaEstaba; }).map(function (x) { return x.estado; }), ["APPROVED", "PENDING", "REJECTED"]);
  assert.ok(altasEnMeta(E).every(function (d) { return d.name !== "triggui_lunes_v2"; }));
  const sinIngles = r.filter(function (x) { return x.error; });
  assert.deepStrictEqual(sinIngles.map(function (x) { return x.plantilla + "|" + x.idioma; }), ["triggui_lunes_kids_v2|en_US", "triggui_prueba_kids_v2|en_US", "triggui_bienvenida_kids_v2|en_US"], "el cuento de prueba no trae inglés");
  assert.ok(sinIngles.every(function (x) { return /no trae inglés: no mandé la de inglés/.test(x.error); }));
  const F = entorno({ props: EN_CUENTA, enMeta: "sin red" });
  assert.ok(/No pude leer qué plantillas hay en Meta/.test(F.ctx.waCrearPlantillas().aviso));
  assert.strictEqual(altasEnMeta(F).length, 0);
});

prueba("si Meta no acepta una plantilla, se dice con su código y su razón", function () {
  const E = entorno({ props: EN_CUENTA, alta: function () { return { code: 400, body: { error: { code: 100, error_subcode: 2388060, message: "Invalid parameter",
    error_user_title: "Formato de botón incorrecto", error_user_msg: "Los botones no pueden contener emojis." } } }; } });
  const uno = JSON.parse(JSON.stringify(E.ctx.waCrearPlantillas()))[0];
  assert.deepStrictEqual([uno.http, uno.id, uno.error], [400, "", "100 · 2388060 · Formato de botón incorrecto · Los botones no pueden contener emojis."]);
});

const REGLAS_META = function (d, donde) {
  const vars = (d.cuerpo.match(/\{\{\d+\}\}/g) || []).map(function (x) { return Number(x.replace(/\D/g, "")); });
  assert.deepStrictEqual(vars, vars.map(function (x, i) { return i + 1; }), donde + ": variables en orden");
  assert.ok(!/^\s*\{\{/.test(d.cuerpo) && !/\}\}\s*$/.test(d.cuerpo), donde + ": no empieza ni termina con variable");
  assert.ok(!/\}\}\s*\{\{/.test(d.cuerpo), donde + ": sin variables pegadas");
  assert.ok(d.cuerpo.length <= 1024 && d.pie.length <= 60, donde + ": largos");
  const botones = (d.toques || d.ligas);
  assert.ok(botones.length <= 3 && botones.every(function (b) { return b.length <= 25; }), donde + ": tres botones como mucho, de 25 letras");
  assert.strictEqual(new Set(botones).size, botones.length, donde + ": botones distintos");
  assert.ok(!/\p{Extended_Pictographic}/u.test(d.pie + botones.join("")), donde + ": sin emojis en el pie ni en los botones (los rechaza Meta)");
  assert.ok(!/[—–]/.test(d.cuerpo + d.pie + JSON.stringify(botones)), donde + ": sin rayas largas");
  assert.ok(!/BAJA|STOP/.test(d.pie), donde + ": la baja nunca va en el pie, arriba de los botones");
};

prueba("los textos de las plantillas cumplen las reglas de Meta y la voz de Triggui", function () {
  const E = entorno();
  const defs = JSON.parse(JSON.stringify(E.run("WA_PLANTILLAS")));
  assert.strictEqual(defs.length, 12);
  defs.forEach(function (d) {
    const donde = d.nombre + " " + d.idioma;
    REGLAS_META(d, donde);
    assert.strictEqual((d.cuerpo.match(/\{\{/g) || []).length, d.uso === "bienvenida" ? 2 : 3, donde + ": cuántos huecos");
    if (d.uso === "prueba") assert.ok(!/BAJA|STOP|AJUSTES|SETTINGS/.test(d.cuerpo) && /solo este|Only this one/.test(d.cuerpo), donde + ": es una sola y lo dice");
    else assert.ok(new RegExp(d.idioma === "en" ? "SETTINGS\\. To stop these messages, write STOP\\.$" : "AJUSTES\\. Para dejar estos mensajes, escribe BAJA\\.$").test(d.cuerpo), donde + ": la salida, al final del texto");
    if (d.uso === "bienvenida") assert.ok(!/lunes|monday|\d{1,2}:\d{2}|a las \d/i.test(d.cuerpo + d.pie), donde + ": sin «lunes» ni hora (Badir, 21:32 del 16 de noviembre)");
    assert.ok(!/usted|cronobio|edici[oó]n viva|chispa/i.test(d.cuerpo + d.pie), donde + ": la voz");
  });
  assert.strictEqual(new Set(defs.map(function (d) { return d.cuerpo + "|" + d.pie; })).size, defs.length, "ninguna repite cuerpo y pie");
});

const BOTONES = {
  adultos: { "libro-de-prueba": { titulo: "Libro de prueba", autor: "Autora", fecha: new Date().toISOString().slice(0, 10),
    es: { titulo: "Libro de prueba", tarjeta: "¿Qué nos acerca?", melodia: "¿Cómo suena un abrazo?", video: "Quiero verla" },
    en: { titulo: "Test book", tarjeta: "What brings us closer?", melodia: "How does a hug sound?", video: "Show me her" } } },
  kids: { "cuento-de-prueba": { titulo: "Cuento", fecha: new Date().toISOString().slice(0, 10),
    es: { titulo: "Cuento", tarjeta: "¿Qué le pasó al patito?", melodia: "¿Cómo suena el lago?" } } }
};
const LIBRO_A_META = ["triggui_libro_a_libro_de_prueba", "es_MX"], LIBRO_K_META = ["triggui_libro_k_cuento_de_prueba", "es_MX"];
const nombresYParametros = function (E) {
  return mensajes(E).map(function (m) { const t = JSON.parse(m.o.payload).template; return [t.name, t.language.code, t.components[1].parameters.map(function (x) { return x.text; }).length]; });
};

prueba("cada libro con sus botones: se manda a Meta su plantilla, con el título ya escrito, una sola vez y solo si su ficha sirve", function () {
  const E = entorno({ props: EN_CUENTA, botones: BOTONES });
  const r = JSON.parse(JSON.stringify(E.ctx.waPrepararLibros()));
  assert.deepStrictEqual(r.map(function (x) { return [x.plantilla, x.idioma, x.http]; }), [
    ["triggui_libro_a_libro_de_prueba", "es_MX", 200], ["triggui_libro_a_libro_de_prueba", "en_US", 200], ["triggui_libro_k_cuento_de_prueba", "es_MX", 200]]);
  const d = altasEnMeta(E)[0];
  assert.strictEqual(d.components[1].text, "Tu libro de esta semana: *Libro de prueba*\n{{1}}\n\nÁbrelo aquí: https://app.triggui.com/{{2}}\n\n¿Cambios o una pausa? Escribe AJUSTES. Para dejar estos mensajes, escribe BAJA.");
  assert.deepStrictEqual(d.components[1].example.body_text, [["🗺 Primera frase.", "t/libro-de-prueba/?w=s&utm_content=lunes"]]);
  assert.deepStrictEqual(d.components[3].buttons.map(function (b) { return b.text; }), ["¿Qué nos acerca?", "¿Cómo suena un abrazo?", "Quiero verla"]);
  const ya = entorno({ props: EN_CUENTA, botones: BOTONES, enMeta: [LIBRO_A_META.concat("PENDING"), ["triggui_libro_a_libro_de_prueba", "en_US", "APPROVED"], LIBRO_K_META.concat("APPROVED")] });
  ya.ctx.waPrepararLibros();
  assert.strictEqual(altasEnMeta(ya).length, 0, "ya estaban: no se repiten");
  const malas = JSON.parse(JSON.stringify(BOTONES));
  malas.adultos["libro-de-prueba"].es.video = "¿Qué nos acerca?";                     // repetido
  malas.adultos["libro-de-prueba"].en.tarjeta = "This button is far too long for Meta";   // no cabe
  malas.kids["cuento-de-prueba"].fecha = "2026-01-01";                                // vieja
  const M = entorno({ props: EN_CUENTA, botones: malas });
  M.ctx.waPrepararLibros();
  assert.strictEqual(altasEnMeta(M).length, 0, "una ficha que no sirve no llega a Meta");
  const V = entorno({ props: EN_CUENTA, botones: BOTONES, enMeta: [LIBRO_A_META.concat("APPROVED"), ["triggui_libro_a_un_libro_viejo", "es_MX", "APPROVED"], ["triggui_libro_a_un_libro_viejo", "en_US", "APPROVED"], ["triggui_lunes", "es_MX", "APPROVED"]] });
  V.ctx.waPrepararLibros();
  assert.deepStrictEqual(V.llamadas.filter(function (l) { return l.o.method === "delete"; }).map(function (l) { return l.url.split("?")[1]; }), ["name=triggui_libro_a_un_libro_viejo"], "quita solo las de libros que ya pasaron");
  const N = entorno({ props: EN_CUENTA });
  assert.ok(/salen los de siempre/.test(N.ctx.waPrepararLibros().aviso), "sin archivo no truena");
});

prueba("la víspera dice los botones de los libros que vienen, no los que ya salieron, y cómo van en Meta", function () {
  const b = JSON.parse(JSON.stringify(BOTONES));
  b.adultos.momo = { titulo: "Momo: o la extraña historia", fecha: HOY_TXT, es: { titulo: "Momo", tarjeta: "Regálame tiempo", melodia: "¿A qué suena la calma?", video: "Quiero ver a Momo" } };
  b.kids["el-patito-feo"] = { titulo: "El patito feo", fecha: HOY_TXT, es: { titulo: "El patito feo", tarjeta: "¿Qué le pasó al patito?", melodia: "¿Cómo suena el lago?" } };
  const E = entorno({ props: EN_CUENTA, botones: b, enMeta: [["triggui_libro_a_momo", "es_MX", "APPROVED"]] });
  assert.strictEqual(E.ctx.waBotonesQueVienen_(), "· Momo: Regálame tiempo · ¿A qué suena la calma? · Quiero ver a Momo (aprobados por Meta)\n" +
    "· El patito feo (Kids): ¿Qué le pasó al patito? · ¿Cómo suena el lago? (todavía no se mandan a Meta)");
  assert.strictEqual(entorno({ props: EN_CUENTA }).ctx.waBotonesQueVienen_(), "", "sin archivo, sin renglón");
});

prueba("el lunes sale la plantilla del libro si Meta la aprobó; si no, la de siempre; si tampoco, la de antes", function () {
  const con = function (enMeta, botones) { const E = entorno({ props: EN_CUENTA, enMeta: enMeta, botones: botones || BOTONES }); E.resumen = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes())); return E; };
  const v2 = [["triggui_lunes_v2", "es_MX", "APPROVED"], ["triggui_lunes_v2", "en_US", "APPROVED"], ["triggui_lunes_kids_v2", "es_MX", "APPROVED"]];
  const A = con(v2.concat([LIBRO_A_META.concat("APPROVED"), LIBRO_K_META.concat("PENDING")]));
  assert.deepStrictEqual(nombresYParametros(A), [["triggui_libro_a_libro_de_prueba", "es_MX", 2], ["triggui_lunes_v2", "en_US", 3], ["triggui_lunes_kids_v2", "es_MX", 3]]);
  assert.deepStrictEqual(A.resumen.plantillas, { triggui_libro_a_libro_de_prueba: 1, triggui_lunes_v2: 1, triggui_lunes_kids_v2: 1 });
  assert.ok(/Botones: los de este libro, 1 · los de siempre, 2\n/.test(A.correos[0].texto), A.correos[0].texto);
  assert.strictEqual(A.hojas["WA envíos"].filas[1][8], "triggui_libro_a_libro_de_prueba", "la hoja dice con cuál salió");
  const B = con([["triggui_lunes_v2", "es_MX", "PENDING"], ["triggui_lunes", "es_MX", "APPROVED"]]);
  assert.deepStrictEqual(nombresYParametros(B).map(function (x) { return x[0]; }), ["triggui_lunes", "triggui_lunes", "triggui_lunes_ninos"]);
  assert.ok(/los de antes, 3/.test(B.correos[0].texto));
  const C = con("sin red");
  assert.deepStrictEqual(nombresYParametros(C).map(function (x) { return x[0]; }), ["triggui_lunes", "triggui_lunes", "triggui_lunes_ninos"], "si no se pudo leer Meta, las de antes");
  assert.strictEqual(C.resumen.aceptados, 3);
});

prueba("si a la hora de mandar Meta no deja usar una plantilla, esa persona recibe la que sigue y nadie más la intenta", function () {
  const filas = filasBase().slice(0, 2).concat([fila("Zoe", "5512345678", "SUBSCRIBED", "es", "sí")]);
  const E = entorno({ props: EN_CUENTA, filas: filas, botones: BOTONES, enMeta: [LIBRO_A_META.concat("APPROVED"), ["triggui_lunes_v2", "es_MX", "APPROVED"]],
    meta: function (c, n) { return /^triggui_libro_/.test(c.template.name) ? { code: 400, body: { error: { code: 132015, message: "Template is paused" } } } : { code: 200, body: { messages: [{ id: "wamid.T" + n }] } }; } });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.deepStrictEqual([r.aceptados, r.errores, r.detenido], [2, 0, ""]);
  assert.deepStrictEqual(plantillas(E), ["triggui_libro_a_libro_de_prueba", "triggui_lunes_v2", "triggui_lunes_v2"]);
  assert.strictEqual(E.hojas["WA envíos"].filas.length, 3, "un renglón por persona");
});

prueba("el título sin subtítulo, y la ficha del libro aunque el horno le cambie el subtítulo", function () {
  const E = entorno();
  assert.strictEqual(E.ctx.waTituloCorto_("Juntos: El poder de la conexión humana"), "Juntos");
  assert.strictEqual(E.ctx.waTituloCorto_("El hombre en busca de sentido"), "El hombre en busca de sentido");
  assert.strictEqual(E.ctx.waTituloCorto_("Yo: un ensayo"), "Yo: un ensayo", "demasiado corto para decir algo solo");
  const fichas = { adultos: { "juntos-el-poder-de-la-conexion-humana": { titulo: "Juntos: El poder de la conexión humana" } }, kids: {} };
  const clave = function (libro) { const x = E.ctx.waFichaDe_(libro, "adultos", fichas); return x && x.clave; };
  assert.strictEqual(clave({ _slug: "juntos-el-poder-de-la-conexion-humana", titulo: "x" }), "juntos-el-poder-de-la-conexion-humana");
  assert.strictEqual(clave({ _slug: "juntos", titulo: "Juntos" }), "juntos-el-poder-de-la-conexion-humana");
  assert.strictEqual(clave({ _slug: "otro", titulo: "Juntas" }), null);
  assert.strictEqual(E.ctx.waNombreDeLibro_("kids", "el-nino-que-sabia-volar-y-otras-historias-de-la-abuela-larga"), "triggui_libro_k_el_nino_que_sabia_volar_y_otras_historias_de");
  assert.ok(/^triggui_[a-z0-9_]{1,60}$/.test(E.ctx.waNombreDeLibro_("adultos", "a".repeat(80))), "cabe en lo que el puente reconoce como nuestro");
});

prueba("AJUSTES: cómo está cada quien, la pausa de un mes y «fue sin querer»", function () {
  const E = entorno({ props: PROPS_OK }), C = "k".repeat(40), h = E.hojas["Triggui Emails Prueba"];
  const P = function (tipo, tel) { return JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: tipo, tel: tel }))); };
  const hasta = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  assert.deepStrictEqual(P("ajustes", "525522222222"), { filas: 1, lang: "es", perfil: "kids", estado: "lunes", hasta: "", correo: true, volveria: false, tuvo: false, ok: true, puedePerfil: false });
  assert.deepStrictEqual(P("ajustes", "5299999999"), { ok: false, filas: 0, error: "sin_fila" });
  const p = P("pausa", "525522222222");
  assert.deepStrictEqual([p.ok, p.cambiadas, p.estado, p.hasta, p.perfil], [true, 1, "pausa", hasta, "kids"]);
  assert.strictEqual(h.filas[3][16], "pausa hasta " + hasta + " · antes: si kids");
  assert.ok(E.ctx.waPersonas_().personas.every(function (x) { return x.nombre !== "Carla"; }), "en pausa no recibe");
  assert.strictEqual(E.ctx.waPersonas_().resumen.pausa, 1);
  P("pausa", "525522222222");
  assert.strictEqual(h.filas[3][16], "pausa hasta " + hasta + " · antes: si kids", "dos veces no anida");
  assert.deepStrictEqual([P("volver", "525522222222").estado, h.filas[3][16]], ["lunes", "si kids"]);
  P("baja", "525522222222"); P("baja", "525522222222");
  assert.strictEqual(h.filas[3][16], "baja " + HOY_TXT + " · antes: si kids", "dos bajas seguidas no pierden lo de antes");
  assert.strictEqual(E.ctx.waLeerPermiso_(h.filas[3][16]).kids, true, "su correo sigue siendo de Kids aunque deje el WhatsApp");
  assert.deepStrictEqual([P("volver", "525522222222").cambiadas, h.filas[3][16]], [1, "si kids"]);
  assert.strictEqual(P("volver", "525522222222").cambiadas, 0, "si ya volvió, no cambia nada");
  P("pausa", "5544444444");
  assert.strictEqual(h.filas[6][16], "", "quien no recibe los lunes no queda en pausa");
  assert.deepStrictEqual(E.hojas["WA eventos"].filas.slice(1).map(function (f) { return f[1] + " " + f[4]; }).slice(0, 4), ["ajustes lunes", "pausa pausa", "pausa pausa", "volver lunes"]);
});

prueba("la pausa termina sola: el día que dice, vuelve a recibir como antes", function () {
  const E = entorno(), p = function (v) { return JSON.parse(JSON.stringify(E.ctx.waLeerPermiso_(v))); };
  assert.deepStrictEqual(p("pausa hasta 2999-01-01 · antes: sí kids 2026-11-15"), { si: false, baja: false, kids: true, pausa: true, hasta: "2999-01-01" });
  assert.deepStrictEqual(p("pausa hasta 2020-01-01 · antes: sí kids 2026-11-15"), { si: true, baja: false, kids: true });
  assert.deepStrictEqual(p("pausa hasta 2020-01-01"), { si: false, baja: false, kids: false }, "sin lo de antes, no se inventa un permiso");
  assert.deepStrictEqual(p("baja 2026-12-22 · antes: sí kids"), { si: false, baja: true, kids: true });
  assert.deepStrictEqual(p("baja 2026-12-22 · antes: baja 2026-11-01"), { si: false, baja: true, kids: false });
});

prueba("los activadores: lunes a la hora pedida y a las 21; sin duplicar", function () {
  const E = entorno({ props: { WA_HORA: "8" } });
  E.ctx.waInstalarLunes();
  E.ctx.waInstalarLunes();
  assert.deepStrictEqual(E.activadores.map(function (t) { return [t.f, t.dia, t.hora]; }), [
    ["waEnviarLunes", "MONDAY", 8], ["waResumenDelLunes", "MONDAY", 21]]);
  const F = entorno({ props: { WA_HORA: "23" } });
  F.ctx.waInstalarLunes();
  assert.strictEqual(F.activadores[0].hora, 9);
  assert.strictEqual(F.ctx.waQuitarLunes().quitados, 2);
});

/* ─────────────── el flujo sin intervención (C463): bienvenida, permiso del formulario y límite de Meta ─────────────── */

const HOY = new Date().toISOString().slice(0, 10);

prueba("la bienvenida A: solo con WA_ACTIVO y WA_BIENVENIDA, una vez por número, con la edición, el saludo y sus dos ligas", function () {
  const apagada = entorno({ props: PROPS_OK });
  assert.strictEqual(apagada.ctx.waBienvenida_("+52 55 9999 0000", "es", "Ana").motivo, "apagada");
  assert.strictEqual(apagada.llamadas.length, 0);
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "sí" }) });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waBienvenida_("+52 55 9999 0000", "en"))), { ok: true, motivo: "mandada" });
  assert.deepStrictEqual(mensajes(E).map(function (l) { return JSON.parse(l.o.payload); }), [{ messaging_product: "whatsapp",
    recipient_type: "individual", to: "525599990000", type: "template", template: { name: "triggui_bienvenida_libro", language: { code: "en_US" },
      components: [
        { type: "header", parameters: [{ type: "image", image: { link: "https://app.triggui.com/t/libro-de-prueba/og_en.jpg" } }] },
        { type: "body", parameters: [{ type: "text", text: "friend" }, { type: "text", text: "Test book" }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "t/libro-de-prueba/en/?w=s&utm_content=bienvenida" }] }] } }]);
  assert.ok(E.llamadas.some(function (l) { return l.url === "https://app.triggui.com/t/libro-de-prueba/og_en.jpg"; }), "mira que la imagen exista");
  const f = E.hojas["WA envíos"].filas[1];
  assert.deepStrictEqual([f[1], f[2], f[3], f[4], f[5], f[7], f[8]], ["bienvenida", "'525599990000", "", "en", "bienvenida", "aceptado", "libro-de-prueba"]);
  const N = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" }) });
  N.ctx.waBienvenida_("5511112222", "es", "  maría josé ");
  N.ctx.waBienvenida_("5511113333", "es", "");
  N.ctx.waBienvenida_("5511114444", "es", "<script>");
  assert.deepStrictEqual(mensajes(N).map(function (l) { return JSON.parse(l.o.payload).template.components[1].parameters[0].text; }),
    ["Listo, María", "Listo", "Listo"], "el nombre pasa por sanitizarNombre; sin nombre, «¡Listo!»");
  assert.strictEqual(JSON.parse(mensajes(N)[0].o.payload).template.components[0].parameters[0].image.link, "https://app.triggui.com/t/libro-de-prueba/og.jpg");
  assert.strictEqual(N.hojas["WA envíos"].filas[1][3], "María");
  const S = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" }), ogFalta: "/og.jpg" });
  assert.strictEqual(S.ctx.waBienvenida_("5511115555", "es", "Ana").motivo, "sin_imagen");
  assert.strictEqual(mensajes(S).length, 0, "sin la imagen de la edición no sale");
  assert.deepStrictEqual(JSON.parse(JSON.stringify(S.hojas["WA envíos"].filas[1].slice(7))), ["error sin imagen", "https://app.triggui.com/t/libro-de-prueba/og.jpg"]);
  assert.strictEqual(S.ctx.waBienvenida_("5511115555", "es", "Ana").motivo, "sin_imagen", "un error no cuenta como enviada: se vuelve a intentar");
  assert.strictEqual(E.ctx.waBienvenida_("5215599990000", "es").motivo, "ya_la_tenia", "con el «1» viejo es el mismo número");
  assert.strictEqual(mensajes(E).length, 1);
  assert.strictEqual(E.ctx.waBienvenida_("123", "es").motivo, "tel");
  const F = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" }), meta: function () {
    return { code: 400, body: { error: { code: 132001, message: "Template name does not exist in the translation" } } }; } });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(F.ctx.waBienvenida_("5599990000", "es"))), { ok: false, motivo: "meta", codigo: 132001 });
  assert.strictEqual(F.hojas["WA envíos"].filas[1][7], "error 132001");
});

prueba("el permiso del formulario: columna nueva, «sí kids» se respeta, vuelve de «baja» y otro número no se toca", function () {
  const filas = [["Nombre", "Apellido", "Email", "Teléfono"], ["Ana", "", "a@x.com", "'+525511111111"],
    ["Bob", "", "b@x.com", ""], ["Cy", "", "c@x.com", "'+525533333333"]];
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" }), filas: filas });
  const h = E.hojas["Triggui Emails Prueba"];
  const P = function (fila, telFila, telForm, lang, recibe) {
    return JSON.parse(JSON.stringify(E.ctx.waPermisoFormulario_(h, fila, telFila, telForm, lang, recibe)));
  };
  const r1 = P(2, "'+525511111111", "+525511111111", "es", true);
  assert.deepStrictEqual([r1.permiso, r1.motivo, r1.mensaje.motivo], [true, "nuevo", "mandada"]);
  assert.strictEqual(h.filas[0][4], "WhatsApp", "nace en la primera columna libre");
  assert.strictEqual(h.filas[1][4], "sí prueba " + HOY, "pidió uno solo: no es permiso de los lunes");
  const r2 = P(3, "", "+14165550101", "en", true);
  assert.deepStrictEqual([r2.permiso, r2.mensaje.motivo], [true, "mandada"]);
  assert.strictEqual(h.filas[2][3], "'+14165550101", "sin teléfono en la fila, se escribe el del formulario");
  const r3 = P(4, "'+525533333333", "+525544444444", "es", true);
  assert.deepStrictEqual([r3.permiso, r3.motivo], [false, "otro_tel"]);
  assert.ok(!h.filas[3][4], "con otro número no se escribe nada");
  h.filas[1][4] = "sí kids";
  const r4 = P(2, "'+525511111111", "+5215511111111", "es", true);
  assert.deepStrictEqual([r4.motivo, r4.mensaje.motivo], ["ya_tenia", "ya_la_tenia"]);
  assert.strictEqual(h.filas[1][4], "sí kids");
  assert.deepStrictEqual(P(2, "'+525511111111", "+525511111111", "es", false), { permiso: false, motivo: "no_recibe" }, "si hoy no recibe, no se escribe ni se manda");
  assert.deepStrictEqual(mensajes(E).map(function (m) { return JSON.parse(m.o.payload).template.name; }), ["triggui_lunes", "triggui_lunes"], "la plantilla de los lunes, que no promete más");
  h.filas[3][3] = "'+525544444444"; h.filas[3][4] = "baja 2026-11-01";
  const r5 = P(4, "'+525544444444", "+525544444444", "es", true);
  assert.deepStrictEqual([r5.permiso, r5.motivo, r5.mensaje.motivo], [true, "nuevo", "mandada"]);
  assert.strictEqual(h.filas[3][4], "sí prueba " + HOY, "marcar la casilla es permiso nuevo");
  assert.strictEqual(P(2, "", "12", "es", true).motivo, "tel");
  assert.deepStrictEqual(mensajes(E).map(function (l) { const c = JSON.parse(l.o.payload); return [c.to, c.template.language.code]; }),
    [["525511111111", "es_MX"], ["14165550101", "en_US"], ["525544444444", "es_MX"]]);
  // El pago: su número manda, también sobre otro que hubiera, y su «sí» es el de los lunes.
  const G = function (fila, telFila, tel, lang) { return JSON.parse(JSON.stringify(E.ctx.waPermisoPago_(h, fila, telFila, tel, lang))); };
  const p1 = G(4, "'+525544444444", "+525500001234", "es");
  assert.deepStrictEqual([p1.permiso, p1.motivo, p1.telAntes, p1.bienvenida.motivo, h.filas[3][3], h.filas[3][4]], [true, "nuevo", "52…44", "mandada", "'+525500001234", "sí " + HOY]);
  h.filas[1][4] = "sí kids 2026-11-15";
  assert.deepStrictEqual([G(2, "'+525511111111", "+525511111111", "es").motivo, h.filas[1][4]], ["ya_tenia", "sí kids 2026-11-15"]);
  assert.deepStrictEqual([G(2, "'+525511111111", "+525500005678", "es").motivo, h.filas[1][4]], ["nuevo", "sí kids " + HOY], "cambia de número y sigue en Kids");
});

prueba("el límite de Meta: el campo de hoy en el nodo del número, los escalones y, si no se puede leer, 250", function () {
  [["TIER_250", 250], ["TIER_2K", 2000], ["TIER_10K", 10000], ["TIER_100K", 100000], ["TIER_1K", 1000]].forEach(function (x) {
    const E = entorno({ props: PROPS_OK, escalon: x[0] });
    const r = E.ctx.waLimiteMeta_(E.ctx.waConfig_());
    assert.deepStrictEqual([r.limite, r.escalon, r.leido], [x[1], x[0], true]);
  });
  const U = entorno({ props: PROPS_OK, escalon: "TIER_UNLIMITED" });
  assert.strictEqual(U.ctx.waLimiteMeta_(U.ctx.waConfig_()).limite, Infinity);
  const X = entorno({ props: PROPS_OK });
  const rx = X.ctx.waLimiteMeta_(X.ctx.waConfig_());
  assert.deepStrictEqual([rx.limite, rx.leido], [250, false]);
  const Y = entorno({ props: PROPS_OK, escalon: "TIER_RARO" });
  assert.strictEqual(Y.ctx.waLimiteMeta_(Y.ctx.waConfig_()).leido, false);
  const l = X.llamadas.filter(function (z) { return /messaging_limit/.test(z.url); })[0];
  assert.strictEqual(l.url, "https://graph.facebook.com/v26.0/1234567890?fields=whatsapp_business_manager_messaging_limit");
  assert.ok(!X.llamadas.some(function (z) { return /messaging_limit_tier/.test(z.url); }), "el campo retirado ya no se pide");
  assert.strictEqual(l.o.headers.Authorization, "Bearer TOKEN-DE-PRUEBA");
});

function filasMuchas(n) {
  const filas = [ENC.slice()];
  for (let i = 0; i < n; i++) filas.push(fila("P" + i, "55" + String(10000000 + i), "SUBSCRIBED", "es", "sí"));
  return filas;
}

prueba("lo que no cupo hoy sigue mañana: 90 % del límite, continuación a las 24 horas y sin repetir a nadie", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_TOPE: "100" }), escalon: "TIER_50", filas: filasMuchas(60) });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.deepStrictEqual([r.aceptados, r.pendientes, r.continua], [45, 15, true]);
  assert.deepStrictEqual(E.activadores.map(function (t) { return [t.f, t.despues]; }), [["waContinuarEnvio", 86400000]]);
  assert.deepStrictEqual(JSON.parse(E.props.WA_CONTINUACION).slugs, ["libro-de-prueba"]);
  assert.ok(/Límite de Meta hoy: 50 \(se usa 45\)/.test(E.correos[0].texto), E.correos[0].texto);
  assert.ok(/No cupieron hoy: 15\. Siguen mañana a esta hora, sin repetir a nadie\./.test(E.correos[0].texto));
  const mismoDia = JSON.parse(JSON.stringify(E.ctx.waContinuarEnvio())); assert.deepStrictEqual([mismoDia.aceptados, mismoDia.pendientes], [0, 15], "ese mismo día ya no cabe nadie: lo que salió cuenta para el límite de Meta");
  E.hojas["WA envíos"].filas.slice(1).forEach(function (f) { f[0] = new Date(f[0].getTime() - 864e5); });   // al día siguiente
  const r2 = JSON.parse(JSON.stringify(E.ctx.waContinuarEnvio()));
  assert.deepStrictEqual([r2.aceptados, r2.yaTenian, r2.pendientes, r2.continua], [15, 45, 0, false]);
  assert.strictEqual(E.activadores.length, 0, "sin pendientes no queda continuación");
  assert.strictEqual(E.props.WA_CONTINUACION, undefined);
  assert.strictEqual(mensajes(E).length, 60, "nadie recibió dos veces");
  assert.ok(/\(continuación\)/.test(E.correos[2].asunto));
});

prueba("la continuación se detiene si cambió la edición, si pasaron 6 días o si no sabe qué seguía, y avisa", function () {
  const ambas = ["cuento-de-prueba", "libro-de-prueba"];
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_CONTINUACION: JSON.stringify({ inicio: new Date().toISOString(), slugs: ["otra-edicion"] }) }), escalon: "TIER_250" });
  E.activadores.push({ f: "waContinuarEnvio", getHandlerFunction: function () { return "waContinuarEnvio"; } });
  const r = E.ctx.waContinuarEnvio();
  assert.ok(/^No seguí el envío: la edición cambió/.test(r.aviso), r.aviso);
  assert.strictEqual(mensajes(E).length, 0);
  assert.strictEqual(E.props.WA_CONTINUACION, undefined);
  assert.strictEqual(E.activadores.length, 0, "el activador que la llamó ya no está");
  assert.strictEqual(E.correos.length, 1);
  const viejo = new Date(Date.now() - 7 * 86400000).toISOString();
  const F = entorno({ props: Object.assign({}, PROPS_OK, { WA_CONTINUACION: JSON.stringify({ inicio: viejo, slugs: ambas }) }), escalon: "TIER_250" });
  assert.ok(/ya pasaron 6 días/.test(F.ctx.waContinuarEnvio().aviso));
  const G = entorno({ props: PROPS_OK, escalon: "TIER_250" });
  assert.ok(/no encontré qué edición/.test(G.ctx.waContinuarEnvio().aviso));
  const dos = new Date(Date.now() - 2 * 86400000).toISOString();
  const H = entorno({ props: Object.assign({}, PROPS_OK, { WA_CONTINUACION: JSON.stringify({ inicio: dos, slugs: ambas }) }), escalon: "TIER_250" });
  assert.strictEqual(JSON.parse(JSON.stringify(H.ctx.waContinuarEnvio())).aceptados, 3, "misma edición dentro de los 6 días: sigue");
});

prueba("el resumen de la noche no cuenta las bienvenidas como envío del lunes", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" }) });
  E.ctx.waBienvenida_("5599990000", "es");
  E.ctx.waEnviarLunes();
  const r = JSON.parse(JSON.stringify(E.ctx.waResumenDelLunes()));
  assert.deepStrictEqual([r.enviados, r.bienvenidas], [3, 1]);
  assert.ok(/Al momento, hoy: bienvenidas de pago 1 · mensajes de prueba 0/.test(E.correos[E.correos.length - 1].texto));
});

prueba("quitar los activadores también quita la continuación", function () {
  const E = entorno({ props: PROPS_OK });
  E.ctx.waInstalarLunes();
  assert.strictEqual(E.ctx.waProgramarContinuacion_(["libro-de-prueba"], false), true);
  assert.strictEqual(E.activadores.length, 3);
  assert.strictEqual(E.ctx.waQuitarLunes().quitados, 3);
  assert.strictEqual(E.props.WA_CONTINUACION, undefined);
});

/* ─────────────── el registro del número (133010 después de que Meta aprueba el nombre visible) ─────────────── */

const PIN = "482913";
const sinPin = function (E) {
  const todo = E.logs.join("\n") + JSON.stringify(E.correos);
  assert.ok(todo.indexOf(PIN) === -1, "el PIN nunca sale en el registro ni en un correo");
};

prueba("registrar el número: sin WA_PIN de seis dígitos no llama a Meta y lo dice", function () {
  [undefined, "12345", "1234567", "12a456", "   "].forEach(function (pin) {
    const props = Object.assign({}, PROPS_OK);
    if (pin !== undefined) props.WA_PIN = pin;
    const E = entorno({ props: props, numero: function () { throw new Error("no debía llamar"); } });
    const r = JSON.parse(JSON.stringify(E.ctx.waRegistrarNumero()));
    assert.strictEqual(r.ok, false);
    assert.strictEqual(E.llamadas.length, 0, "ni una llamada con WA_PIN " + JSON.stringify(pin));
    assert.ok(/Falta WA_PIN/.test(E.logs.join("\n")));
    assert.strictEqual(E.correos.length, 0);
  });
  const F = entorno({ props: { WA_PIN: PIN }, numero: function () { throw new Error("no debía llamar"); } });
  assert.strictEqual(JSON.parse(JSON.stringify(F.ctx.waRegistrarNumero())).ok, false);
  assert.strictEqual(F.llamadas.length, 0, "sin token ni número tampoco llama");
});

prueba("registrar el número: una llamada a /register con el PIN, y el PIN no sale en ningún lado", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_PIN: " " + PIN + " ", WA_VERSION: "v25.0" }),
    numero: function () { return { code: 200, body: { success: true } }; } });
  const r = JSON.parse(JSON.stringify(E.ctx.waRegistrarNumero()));
  assert.deepStrictEqual(r, { ok: true, pinCambiado: false, codigo: 0, http: 200 });
  assert.strictEqual(E.llamadas.length, 1);
  assert.strictEqual(E.llamadas[0].url, "https://graph.facebook.com/v25.0/1234567890/register");
  assert.strictEqual(E.llamadas[0].o.method, "post");
  assert.strictEqual(E.llamadas[0].o.headers.Authorization, "Bearer TOKEN-DE-PRUEBA");
  assert.deepStrictEqual(JSON.parse(E.llamadas[0].o.payload), { messaging_product: "whatsapp", pin: PIN });
  assert.ok(/Listo: el número quedó registrado\. Ahora corre waProbarConmigo\./.test(E.logs.join("\n")));
  assert.ok(JSON.stringify(r).indexOf(PIN) === -1, "lo que regresa no trae el PIN");
  sinPin(E);
});

prueba("registrar el número: si ya tenía otro PIN (133005), pone el tuyo y registra otra vez", function () {
  let registros = 0;
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_PIN: PIN }), numero: function (url, cuerpo) {
    if (/\/register$/.test(url)) {
      registros++;
      return registros === 1
        ? { code: 400, body: { error: { code: 133005, message: "Two step verification PIN mismatch for " + cuerpo.pin } } }
        : { code: 200, body: { success: true } };
    }
    assert.deepStrictEqual(cuerpo, { pin: PIN }, "el cambio de PIN manda solo el PIN");
    return { code: 200, body: { success: true } };
  } });
  const r = JSON.parse(JSON.stringify(E.ctx.waRegistrarNumero()));
  assert.deepStrictEqual(r, { ok: true, pinCambiado: true, codigo: 0, http: 200 });
  assert.deepStrictEqual(E.llamadas.map(function (l) { return l.url.replace("https://graph.facebook.com/v26.0/1234567890", "N"); }),
    ["N/register", "N", "N/register"]);
  assert.ok(/con tu PIN en lugar del que tenía/.test(E.logs.join("\n")));
  sinPin(E);
});

prueba("registrar el número: si no puede poner tu PIN, se detiene y lo dice sin el PIN", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_PIN: PIN }), numero: function (url, cuerpo) {
    if (/\/register$/.test(url)) return { code: 400, body: { error: { code: 133005, message: "PIN mismatch" } } };
    return { code: 400, body: { error: { code: 100, message: "Invalid parameter pin " + cuerpo.pin } } };
  } });
  const r = JSON.parse(JSON.stringify(E.ctx.waRegistrarNumero()));
  assert.deepStrictEqual(r, { ok: false, pinCambiado: false, codigo: 100, http: 400 });
  assert.strictEqual(E.llamadas.length, 2, "no vuelve a registrar");
  assert.ok(/no pude poner el tuyo: 100 · Invalid parameter pin ••••••/.test(E.logs.join("\n")));
  sinPin(E);
});

prueba("registrar el número: si cambió el PIN y el segundo registro falla, lo dice", function () {
  let registros = 0;
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_PIN: PIN }), numero: function (url) {
    if (/\/register$/.test(url)) {
      registros++;
      return registros === 1
        ? { code: 400, body: { error: { code: 133005, message: "PIN mismatch" } } }
        : { code: 400, body: { error: { code: 133015, message: "Wait a few minutes" } } };
    }
    return { code: 200, body: { success: true } };
  } });
  const r = JSON.parse(JSON.stringify(E.ctx.waRegistrarNumero()));
  assert.deepStrictEqual(r, { ok: false, pinCambiado: true, codigo: 133015, http: 400 });
  assert.strictEqual(E.llamadas.length, 3);
  assert.ok(/No se registró: 133015 · Wait a few minutes · Tu PIN ya quedó puesto en el número: la próxima corrida registra con él\./
    .test(E.logs.join("\n")));
  sinPin(E);
});

prueba("registrar el número: otro error no cambia el PIN; sin red tampoco truena", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_PIN: PIN }),
    numero: function () { return { code: 400, body: { error: { code: 133016, message: "Rate limit" } } }; } });
  const r = JSON.parse(JSON.stringify(E.ctx.waRegistrarNumero()));
  assert.deepStrictEqual(r, { ok: false, pinCambiado: false, codigo: 133016, http: 400 });
  assert.strictEqual(E.llamadas.length, 1, "solo el intento de registro");
  assert.ok(/No se registró: 133016 · Rate limit · Meta no acepta más registros de este número durante 72 horas\./.test(E.logs.join("\n")));
  assert.ok(!/Tu PIN ya quedó puesto/.test(E.logs.join("\n")), "no dice que cambió el PIN si no lo cambió");
  const F = entorno({ props: Object.assign({}, PROPS_OK, { WA_PIN: PIN }), numero: "sin red" });
  const s = JSON.parse(JSON.stringify(F.ctx.waRegistrarNumero()));
  assert.deepStrictEqual(s, { ok: false, pinCambiado: false, codigo: 0, http: 0 });
  assert.ok(/No se registró: HTTP 0 · Sin conexión con Meta: sin red/.test(F.logs.join("\n")));
  const G = entorno({ props: Object.assign({}, PROPS_OK, { WA_PIN: PIN }),
    numero: function () { return { code: 200, body: { error: { code: 1, message: "raro" } } }; } });
  assert.strictEqual(JSON.parse(JSON.stringify(G.ctx.waRegistrarNumero())).ok, false, "200 sin success no es registro");
  sinPin(E); sinPin(F); sinPin(G);
});

/* ─────────────── C485: la calidad del número y lo que avisa Meta ─────────────── */

const VERDE = { quality_rating: "GREEN", status: "CONNECTED", health_status: { can_send_message: "AVAILABLE", entities: [] } };
function con(cambios) { return JSON.parse(JSON.stringify(Object.assign({}, VERDE, cambios))); }

prueba("el semáforo: verde o sin calificación sale; amarilla, roja, otro estado, BLOCKED, desconocida o sin leer, no", function () {
  const E = entorno();
  const s = function (j) { return JSON.parse(JSON.stringify(E.ctx.waSemaforo_(j))); };
  assert.deepStrictEqual(s(VERDE), { leida: true, puede: true, calidad: "GREEN", estado: "CONNECTED", meta: "AVAILABLE", motivo: "", detalle: "" });
  assert.strictEqual(s(con({ quality_rating: "NA" })).puede, true, "número nuevo, sin calificación");
  assert.strictEqual(s(con({ quality_rating: "UNKNOWN" })).puede, true);
  assert.strictEqual(s(con({ quality_rating: "green" })).puede, true, "en minúsculas también");
  assert.strictEqual(s({ quality_rating: "GREEN" }).puede, true, "sin estado ni health_status: con verde sale");
  assert.deepStrictEqual([s(con({ quality_rating: "YELLOW" })).puede, s(con({ quality_rating: "YELLOW" })).motivo], [false, "la calidad del número es amarilla"]);
  assert.deepStrictEqual([s(con({ quality_rating: "RED" })).puede, s(con({ quality_rating: "RED" })).motivo], [false, "la calidad del número es roja"]);
  assert.strictEqual(s(con({ status: "FLAGGED" })).motivo, "el número no está conectado (FLAGGED)");
  assert.strictEqual(s(con({ status: "RESTRICTED" })).puede, false);
  const bloqueado = s(con({ health_status: { can_send_message: "BLOCKED", entities: [
    { entity_type: "WABA", can_send_message: "BLOCKED", errors: [{ error_code: 141010, error_description: "Falta el método de pago", possible_solution: "x" }] },
    { entity_type: "APP", can_send_message: "AVAILABLE" }] } }));
  assert.deepStrictEqual([bloqueado.puede, bloqueado.motivo, bloqueado.detalle], [false, "Meta tiene bloqueado el envío (BLOCKED)", "WABA: Falta el método de pago"]);
  const limitado = s(con({ health_status: { can_send_message: "LIMITED", entities: [{ entity_type: "PHONE_NUMBER", additional_info: ["Límite bajo"] }] } }));
  assert.deepStrictEqual([limitado.puede, limitado.meta, limitado.detalle], [true, "LIMITED", "PHONE_NUMBER: Límite bajo"]);
  assert.strictEqual(s({ status: "CONNECTED" }).motivo, "Meta no dijo la calidad del número");
  assert.strictEqual(s(con({ quality_rating: "PURPLE" })).motivo, "la calidad del número es «PURPLE», que no conozco");
  assert.deepStrictEqual([s(null).leida, s(null).puede, s(null).motivo], [false, false, "no pude leer la calidad del número en Meta"]);
  assert.strictEqual(s({ error: { code: 100, message: "x" } }).leida, false);
  assert.strictEqual(s("texto").leida, false);
  assert.strictEqual(E.ctx.waCalidadTexto_(E.ctx.waSemaforo_(con({ quality_rating: "NA" }))), "sin calificación todavía · conectado · Meta: AVAILABLE");
  assert.strictEqual(E.ctx.waCalidadTexto_(E.ctx.waSemaforo_(null)), "no se pudo leer");
  assert.strictEqual(E.ctx.waCalidadTexto_(null), "no se leyó");
});

prueba("la calidad se lee del nodo del número con sus tres campos y con el token", function () {
  const E = entorno({ props: PROPS_OK });
  E.ctx.waEnviarLunes();
  const l = E.llamadas.filter(function (x) { return /fields=quality_rating/.test(x.url); });
  assert.strictEqual(l.length, 1);
  assert.strictEqual(l[0].url, "https://graph.facebook.com/v26.0/1234567890?fields=quality_rating,status,health_status");
  assert.strictEqual(l[0].o.headers.Authorization, "Bearer TOKEN-DE-PRUEBA");
  assert.ok(/Calidad del número: verde · conectado · Meta: AVAILABLE\n/.test(E.correos[0].texto), E.correos[0].texto);
});

prueba("con la calidad amarilla, roja, bloqueada o sin leer, el lunes no sale nada y avisa; el ensayo la muestra", function () {
  const casos = [
    [{ code: 200, body: con({ quality_rating: "YELLOW" }) }, /la calidad del número es amarilla/],
    [{ code: 200, body: con({ quality_rating: "RED" }) }, /la calidad del número es roja/],
    [{ code: 200, body: con({ health_status: { can_send_message: "BLOCKED", entities: [{ entity_type: "WABA", errors: [{ error_code: 1, error_description: "Pago" }] }] } }) },
      /Meta tiene bloqueado el envío \(BLOCKED\)\. Calidad: verde · conectado · Meta: BLOCKED\. Meta dice: WABA: Pago\./],
    [{ code: 200, body: con({ health_status: { can_send_message: "BLOCKED", entities: [{ entity_type: "WABA", errors: [{ error_code: 1, error_description: "Falta el pago." }] }] } }) },
      /Meta dice: WABA: Falta el pago\. Revísalo/],
    [{ code: 200, body: con({ status: "FLAGGED" }) }, /el número no está conectado \(FLAGGED\)/],
    ["sin red", /no pude leer la calidad del número en Meta\. Calidad: no se pudo leer\./],
    [{ code: 500, body: { error: { code: 2, message: "Service unavailable" } } }, /no pude leer la calidad/],
    [{ code: 200, body: { status: "CONNECTED" } }, /Meta no dijo la calidad del número/]];
  casos.forEach(function (caso) {
    const E = entorno({ props: PROPS_OK, calidad: caso[0], escalon: "TIER_250" });
    const r = E.ctx.waEnviarLunes();
    assert.strictEqual(mensajes(E).length, 0, "no sale nada: " + JSON.stringify(caso[0]));
    assert.ok(caso[1].test(r.aviso), r.aviso);
    assert.ok(/^No salió nada: /.test(r.aviso) && / Revísalo en WhatsApp Manager\. Cuando esté resuelto, corre waEnviarLunes\(\): sale sin repetir a nadie\.$/.test(r.aviso), r.aviso);
    assert.ok(!/\.\./.test(r.aviso), "sin dos puntos seguidos: " + r.aviso);
    assert.strictEqual(E.correos.length, 1);
    assert.strictEqual(E.correos[0].asunto, "Triggui WhatsApp: no salió");
    assert.strictEqual(E.hojas["WA envíos"], undefined, "ni siquiera crea la hoja de envíos");
    assert.ok(!E.llamadas.some(function (x) { return /messaging_limit/.test(x.url); }), "ni lee el límite");
    const F = entorno({ props: PROPS_OK, calidad: caso[0], escalon: "TIER_250" });
    const ensayo = JSON.parse(JSON.stringify(F.ctx.waEnsayo()));
    assert.strictEqual(ensayo.calidad.puede, false);
    assert.ok(ensayo.muestra, "el ensayo arma la muestra igual");
    assert.strictEqual(mensajes(F).length + F.correos.length, 0, "el ensayo no manda ni avisa por correo");
  });
});

prueba("la lectura de la calidad se intenta dos veces; LIMITED sale y lo dice el correo", function () {
  const E = entorno({ props: PROPS_OK, calidad: ["sin red", { code: 200, body: VERDE }], escalon: "TIER_250" });
  assert.strictEqual(JSON.parse(JSON.stringify(E.ctx.waEnviarLunes())).aceptados, 3, "el segundo intento lee verde y sale");
  assert.strictEqual(E.llamadas.filter(function (x) { return /fields=quality_rating/.test(x.url); }).length, 2);
  const F = entorno({ props: PROPS_OK, calidad: [{ code: 500, body: { error: { code: 2, message: "x" } } }, { code: 200, body: { error: { code: 2, message: "x" } } }], escalon: "TIER_250" });
  assert.ok(/no pude leer la calidad/.test(F.ctx.waEnviarLunes().aviso), "dos lecturas fallidas: no sale");
  assert.strictEqual(F.llamadas.filter(function (x) { return /fields=quality_rating/.test(x.url); }).length, 2, "nunca más de dos");
  const G = entorno({ props: PROPS_OK, calidad: { code: 200, body: con({ health_status: { can_send_message: "LIMITED", entities: [] } }) }, escalon: "TIER_250" });
  assert.strictEqual(JSON.parse(JSON.stringify(G.ctx.waEnviarLunes())).aceptados, 3);
  assert.ok(/Calidad del número: verde · conectado · Meta: LIMITED\n/.test(G.correos[0].texto));
  const H = entorno({ props: PROPS_OK, escalon: "TIER_250" });
  H.ctx.waEnviarLunes();
  assert.strictEqual(H.llamadas.filter(function (x) { return /fields=quality_rating/.test(x.url); }).length, 1, "con la primera lectura buena, una sola");
});

prueba("una continuación con la calidad roja no sigue, se cancela y lo dice", function () {
  const ambas = ["cuento-de-prueba", "libro-de-prueba"];
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_CONTINUACION: JSON.stringify({ inicio: new Date().toISOString(), slugs: ambas }) }),
    calidad: { code: 200, body: con({ quality_rating: "RED" }) }, escalon: "TIER_250" });
  E.activadores.push({ f: "waContinuarEnvio", getHandlerFunction: function () { return "waContinuarEnvio"; } });
  const r = E.ctx.waContinuarEnvio();
  assert.ok(/la calidad del número es roja/.test(r.aviso) && / La continuación de esta edición quedó cancelada\.$/.test(r.aviso), r.aviso);
  assert.strictEqual(mensajes(E).length, 0);
  assert.strictEqual(E.props.WA_CONTINUACION, undefined);
  assert.strictEqual(E.activadores.length, 0);
});

prueba("el resumen de la noche dice la calidad y avisa si ya no es verde", function () {
  const op = { props: PROPS_OK };
  const E = entorno(op);
  E.ctx.waEnviarLunes();
  op.calidad = { code: 200, body: con({ quality_rating: "YELLOW" }) };
  const r = JSON.parse(JSON.stringify(E.ctx.waResumenDelLunes()));
  assert.strictEqual(r.calidad, "amarilla · conectado · Meta: AVAILABLE");
  const texto = E.correos[E.correos.length - 1].texto;
  assert.ok(/Calidad del número ahora: amarilla · conectado · Meta: AVAILABLE\nAtención: la calidad del número es amarilla\. Si sigue así a la hora del próximo envío, no sale nada y te aviso\./.test(texto), texto);
});

prueba("el puente, user_preferences: «stop» da de baja, «resume» se anota sin cambiar la columna", function () {
  const E = entorno({ props: PROPS_OK });
  const C = "k".repeat(40);
  const hoy = new Date().toISOString().slice(0, 10);
  const principal = E.hojas["Triggui Emails Prueba"];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "preferencia", tel: "5215511111111", valor: "stop" }))), { ok: true, filas: 2 });
  assert.strictEqual(principal.filas[1][16], "baja " + hoy + " (dejó de recibir marketing) · antes: sí 2026-11-15");
  assert.strictEqual(principal.filas[8][16], "baja " + hoy + " (dejó de recibir marketing) · antes: sí");
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "preferencia", tel: "5299999999", valor: "stop" }))), { ok: false, filas: 0, error: "sin_fila" });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "preferencia", tel: "14165550101", valor: "resume" }))), { ok: true, filas: 0 });
  assert.strictEqual(principal.filas[2][16], "Sí", "volver a aceptar no cambia la columna");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "preferencia", tel: "14165550101", valor: "otro" }).error, "preferencia");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "preferencia", tel: "", valor: "stop" }).error, "preferencia");
  assert.strictEqual(E.ctx.waPuente_({ clave: "mala", tipo: "preferencia", tel: "14165550101", valor: "stop" }).error, "clave");
  const ev = E.hojas["WA eventos"].filas;
  assert.deepStrictEqual(ev.slice(1).map(function (f) { return [f[1], f[3], f[4], f[5]]; }), [
    ["preferencia", "'5215511111111", "stop", "2 fila(s)"], ["preferencia", "'525299999999", "stop", "0 fila(s)"],
    ["preferencia", "'14165550101", "resume", "volvió a aceptar el marketing; su columna no cambia"]]);
  assert.strictEqual(E.correos.length, 0);
  E.ctx.waEnviarLunes();
  assert.strictEqual(JSON.parse(JSON.stringify(E.ctx.waResumenDelLunes())).bajasMenu, 1, "el resumen cuenta los «stop» de hoy que marcaron fila");
  assert.ok(/Dejaron el marketing desde el menú de WhatsApp: 1\n/.test(E.correos[E.correos.length - 1].texto));
  const F = entorno({ props: PROPS_OK });
  const una = { clave: C, tipo: "preferencia", tel: "5215511111111", valor: "stop", cuando: "1700000000" };
  assert.strictEqual(F.ctx.waPuente_(una).ok, true);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(F.ctx.waPuente_(una))), { ok: true, repetido: true }, "el mismo aviso otra vez: una sola vez");
  assert.strictEqual(F.ctx.waPuente_(Object.assign({}, una, { cuando: "1700000099" })).ok, true, "otro momento sí se atiende");
  assert.strictEqual(F.hojas["WA eventos"].filas.length, 3, "encabezado y dos filas");
});

prueba("el puente, message_template_status_update: correo si Meta pausa, desactiva o rechaza; solo plantillas nuestras", function () {
  const E = entorno({ props: PROPS_OK });
  const C = "k".repeat(40);
  const pausa = { clave: C, tipo: "plantilla", nombre: "triggui_lunes", idioma: "es_MX", evento: "PAUSED", motivo: "NONE",
    titulo: "FIRST_PAUSE", descripcion: "Your template has been paused\nfor 3 hours.", waba: "102290129340398" };
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waPuente_(pausa))), { ok: true });
  assert.strictEqual(E.correos.length, 1);
  assert.strictEqual(E.correos[0].asunto, "Triggui WhatsApp: la plantilla triggui_lunes (es_MX), pausada por Meta");
  assert.strictEqual(E.correos[0].texto, "Meta avisó PAUSED de la plantilla triggui_lunes en es_MX, de la cuenta 102290129340398.\n" +
    "Detalle: FIRST_PAUSE\nLo que dice Meta: Your template has been paused for 3 hours.\n\n" +
    "Mientras esté así, el envío del lunes se detiene en el primer mensaje y te avisa. Revísala en WhatsApp Manager › Plantillas de mensajes.");
  assert.strictEqual(JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: "triggui_bienvenida", idioma: "en_US", evento: "REJECTED", motivo: "PROMOTIONAL" }))).ok, true);
  assert.ok(/^Triggui WhatsApp: la plantilla triggui_bienvenida \(en_US\), rechazada por Meta$/.test(E.correos[1].asunto));
  assert.ok(/\nMotivo: PROMOTIONAL\n\nNo se puede usar hasta corregirla y mandarla a revisión otra vez\. Revísala/.test(E.correos[1].texto), E.correos[1].texto);
  assert.strictEqual(JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: "triggui_lunes", idioma: "es_MX", evento: "APPROVED" }))).ok, true);
  assert.strictEqual(E.correos.length, 2, "una aprobada se anota sin correo");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: "otra_marca", idioma: "es", evento: "PAUSED" }).error, "plantilla");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: "triggui_lunes", idioma: "es", evento: "RARO" }).error, "plantilla");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: "Triggui_Lunes", idioma: "es", evento: "PAUSED" }).error, "plantilla");
  assert.strictEqual(E.correos.length, 2);
  const ev = E.hojas["WA eventos"].filas.slice();
  const F = entorno({ props: PROPS_OK });
  const aviso = { clave: C, tipo: "plantilla", nombre: "triggui_bienvenida_libro", idioma: "es_MX", evento: "DISABLED", id: "806312974732579", cuando: "1731000000" };
  F.ctx.waPuente_(aviso);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(F.ctx.waPuente_(aviso))), { ok: true, repetido: true });
  assert.strictEqual(F.correos.length, 1, "el aviso repetido no manda otro correo");
  assert.ok(/\n\nMientras esté así, la bienvenida de quien paga no sale: queda como error en «WA envíos»\. Revísala/.test(F.correos[0].texto), F.correos[0].texto);
  F.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: "triggui_lunes_ninos", idioma: "es_MX", evento: "FLAGGED" });
  assert.ok(/\n\nSu calidad bajó: si no mejora, Meta puede pausarla\. Revísala/.test(F.correos[1].texto), F.correos[1].texto);
  F.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: "triggui_lunes", idioma: "es_MX", evento: "LOCKED" });
  assert.ok(/\n\nRevísala en WhatsApp Manager/.test(F.correos[2].texto), "sin frase de más cuando no hay nada que añadir");
  assert.deepStrictEqual(ev.slice(1).map(function (f) { return [f[1], f[4], f[5]]; }), [
    ["plantilla", "PAUSED", "triggui_lunes (es_MX) · NONE · FIRST_PAUSE · Your template has been paused for 3 hours."],
    ["plantilla", "REJECTED", "triggui_bienvenida (en_US) · PROMOTIONAL"],
    ["plantilla", "APPROVED", "triggui_lunes (es_MX)"]]);
});

// ── C477, paso 2: el perfil ──────────────────────────────────────────────────────────────────────────────
prueba("C477, quiénes reciben: el perfil de la fila decide adultos o Kids; sin perfil, un «sí kids» sigue contando", function () {
  const filas = filasBase();
  filas[0].push("PERFIL");      // columna 21
  filas[1][20] = "Kids";        // Ana: «sí» y perfil Kids → Kids
  filas[3][20] = "adultos";     // Carla: «si kids» y perfil adultos → adultos (el perfil escrito manda)
  const E = entorno({ props: PROPS_OK, filas: filas });
  const cat = {};
  E.run("waPersonas_()").personas.forEach(function (p) { cat[p.nombre] = p.cat; });
  assert.deepStrictEqual([cat.Ana, cat.Bob, cat.Carla], ["kids", "adultos", "adultos"]);
  const sinColumna = entorno({ props: PROPS_OK });
  const cat2 = {};
  sinColumna.run("waPersonas_()").personas.forEach(function (p) { cat2[p.nombre] = p.cat; });
  assert.strictEqual(cat2.Carla, "kids", "sin columna PERFIL, «si kids» es Kids, como antes");
});

prueba("C477, el puente: «kids» y «adultos» cambian el perfil de cada fila con ese número y contestan con la liga de su edición", function () {
  const C = "k".repeat(40);
  const apagado = entorno({ props: PROPS_OK });
  assert.strictEqual(apagado.ctx.waPuente_({ clave: C, tipo: "perfil", tel: "5215511111111", perfil: "kids" }).error, "apagado");
  assert.strictEqual(apagado.hojas["Triggui Emails Prueba"].filas[0].indexOf("PERFIL"), -1, "apagado no escribe nada");
  const E = entorno({ props: Object.assign({}, PROPS_OK, { PERFIL_ACTIVO: "sí" }) });
  assert.strictEqual(E.ctx.waPuente_({ clave: "mala", tipo: "perfil", tel: "5215511111111", perfil: "kids" }).error, "clave");
  const r = JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "perfil", tel: "5215511111111", perfil: "Kids", wamid: "wamid.P1" })));
  assert.deepStrictEqual(r, { ok: true, filas: 2, perfil: "kids", lang: "es", titulo: "Cuento",
    liga: "https://app.triggui.com/kids/t/cuento-de-prueba/?w=s&utm_content=perfil" });
  const h = E.hojas["Triggui Emails Prueba"];
  const col = h.filas[0].indexOf("PERFIL");
  assert.strictEqual(col, 20, "la columna nace en la primera libre");
  assert.deepStrictEqual([h.filas[1][col], h.filas[8][col], h.filas[2][col] || ""], ["kids", "kids", ""], "Ana y Hugo (el mismo número), Bob no");
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "perfil", tel: "5215511111111", perfil: "kids", wamid: "wamid.P1" }))),
    Object.assign({}, r, { repetido: true }), "el mismo mensaje repetido recibe la misma respuesta, sin volver a escribir");
  const en = JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: C, tipo: "perfil", tel: "+1 416 555 0101", perfil: "adultos", wamid: "wamid.P2" })));
  assert.deepStrictEqual(en, { ok: true, filas: 1, perfil: "adultos", lang: "en", titulo: "Test book",
    liga: "https://app.triggui.com/t/libro-de-prueba/en/?w=s&utm_content=perfil" });
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "perfil", tel: "5299999999", perfil: "kids", wamid: "wamid.P3" }).error, "sin_fila");
  assert.strictEqual(E.ctx.waPuente_({ clave: C, tipo: "perfil", tel: "5215511111111", perfil: "todos" }).error, "perfil");
  assert.deepStrictEqual(E.hojas["WA eventos"].filas.slice(1).map(function (f) { return [f[1], f[2], f[4], f[5]]; }),
    [["perfil", "wamid.P1", "kids", "2 fila(s)"], ["perfil", "wamid.P2", "adultos", "1 fila(s)"], ["perfil", "wamid.P3", "kids", "0 fila(s)"]]);
  assert.strictEqual(mensajes(E).length, 0, "el puente no manda mensajes: contesta /api/wa");
});

prueba("C477, la bienvenida A sigue al perfil: con Kids, la edición Kids, su imagen y su página", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" }) });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waBienvenida_("5599990000", "es", "Ana", "kids"))), { ok: true, motivo: "mandada" });
  const t = JSON.parse(mensajes(E)[0].o.payload).template;
  assert.strictEqual(t.components[0].parameters[0].image.link, "https://app.triggui.com/kids/t/cuento-de-prueba/og.jpg");
  assert.deepStrictEqual(t.components[1].parameters.map(function (p) { return p.text; }), ["Listo, Ana", "Cuento"]);
  assert.strictEqual(t.components[2].parameters[0].text, "kids/t/cuento-de-prueba/?w=s&utm_content=bienvenida");
  const f = E.hojas["WA envíos"].filas[1];
  assert.deepStrictEqual([f[1], f[5], f[8]], ["bienvenida", "bienvenida kids", "cuento-de-prueba"]);
  // El formulario le pasa el perfil de la fila: con PERFIL Kids, la bienvenida es Kids.
  const filas = [["Nombre", "Apellido", "Email", "Teléfono", "PERFIL"], ["Kim", "", "k@x.com", "'+525522220000", "kids"]];
  const F = entorno({ props: Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" }), filas: filas });
  const r = JSON.parse(JSON.stringify(F.ctx.waPermisoFormulario_(F.hojas["Triggui Emails Prueba"], 2, "'+525522220000", "+525522220000", "es", true)));
  assert.strictEqual(r.mensaje.motivo, "mandada");
  assert.strictEqual(JSON.parse(mensajes(F)[0].o.payload).template.name, "triggui_lunes_ninos");
  assert.strictEqual(JSON.parse(mensajes(F)[0].o.payload).template.components[0].parameters[0].image.link,
    "https://app.triggui.com/kids/t/cuento-de-prueba/og.jpg");
});

/* ─────────────── lo que sale al momento: el pago y la prueba (21 de diciembre de 2026) ─────────────── */

const AL_MOMENTO = Object.assign({}, PROPS_OK, { WA_BIENVENIDA: "si" });
const soloKidsSinAprobar = function (cuerpo) {
  return cuerpo.template.name === "triggui_bienvenida_kids" ? { code: 404, body: { error: { code: 132001, message: "Template name does not exist in the translation" } } }
    : { code: 200, body: { messages: [{ id: "wamid.K1" }] } };
};

prueba("«sí prueba» no es permiso de los lunes: no recibe el envío y se cuenta con la prueba", function () {
  const filas = [ENC.slice(), fila("Ana", "5511111111", "SUBSCRIBED_MEMBER", "es", "sí prueba 2026-12-21"), fila("Bob", "5522222222", "SUBSCRIBED_MEMBER", "es", "sí 2026-12-21")];
  const E = entorno({ filas: filas, props: PROPS_OK });
  const L = JSON.parse(JSON.stringify(E.ctx.waPersonas_()));
  assert.deepStrictEqual([L.personas.map(function (p) { return p.nombre; }), L.resumen.prueba, L.resumen.conSi, L.resumen.siSinEntender], [["Bob"], 1, 1, 0]);
  const lee = function (v) { return JSON.parse(JSON.stringify(E.ctx.waLeerPermiso_(v))); };
  assert.deepStrictEqual(lee("Sí, prueba 21/12/2026"), { si: false, baja: false, kids: false, prueba: true });
  assert.strictEqual(lee("sí prueba si contesta").raro, true, "lo que no se entiende no cuenta");
});

prueba("Kids que paga: su bienvenida; si Meta no la ha aprobado, la de los lunes de Kids; otro error no intenta la otra", function () {
  const E = entorno({ props: AL_MOMENTO, meta: soloKidsSinAprobar });
  assert.strictEqual(E.ctx.waBienvenida_("5599990000", "es", "Ana", "kids").motivo, "mandada");
  assert.deepStrictEqual(plantillas(E), ["triggui_bienvenida_kids", "triggui_lunes_ninos"]);
  const filas = E.hojas["WA envíos"].filas; assert.deepStrictEqual([filas.length, filas[1][1], filas[1][5], filas[1][7], filas[1][8]], [2, "bienvenida", "bienvenida kids", "aceptado", "cuento-de-prueba"]);
  const F = entorno({ props: AL_MOMENTO, meta: function () { return { code: 400, body: { error: { code: 131026, message: "Message undeliverable" } } }; } });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(F.ctx.waBienvenida_("5599990000", "es", "Ana", "kids"))), { ok: false, motivo: "meta", codigo: 131026 });
  assert.strictEqual(mensajes(F).length, 1);
});

prueba("nadie recibe el mismo libro dos veces: quien lo recibió al momento no lo recibe el lunes; quien ya lo tiene no lo recibe con su prueba", function () {
  const E = entorno({ props: AL_MOMENTO });
  assert.strictEqual(E.ctx.waBienvenida_("525511111111", "es", "Ana", "adultos").motivo, "mandada");
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.deepStrictEqual([r.personas, r.aceptados, r.yaTenian], [3, 2, 1], "pagó el domingo por la noche: el lunes ya lo tiene");
  assert.strictEqual(E.ctx.waPrueba_("14165550101", "en", "Bob", "adultos").motivo, "ya_la_tenia");
  assert.strictEqual(E.ctx.waPrueba_("525522222222", "es", "Carla", "kids").motivo, "ya_la_tenia");
  assert.strictEqual(E.ctx.waPrueba_("525599998888", "es", "Zoe", "adultos").motivo, "mandada");
  assert.strictEqual(E.ctx.waPrueba_("5215599998888", "es", "Zoe", "adultos").motivo, "ya_la_tenia", "la prueba es un solo mensaje por número");
  assert.strictEqual(E.ctx.waBienvenida_("525599998888", "es", "Zoe", "adultos").motivo, "mandada", "si después paga, sí recibe su bienvenida");
});

prueba("si no llegó la bienvenida de un pago o el mensaje de una prueba, Badir sabe a quién y por qué; los del lunes van en el resumen", function () {
  const E = entorno({ props: AL_MOMENTO }), C = "k".repeat(40);
  E.ctx.waBienvenida_("525511111111", "es", "Ana", "adultos"); E.ctx.waPrueba_("525599998888", "es", "Zoe", "adultos");
  const falla = function (wamid, codigo) { return E.ctx.waPuente_({ clave: C, tipo: "estado", wamid: wamid, estado: "failed", tel: "525511111111", codigo: codigo, detalle: "Message undeliverable" }); };
  falla("wamid.T1", "131026"); falla("wamid.T1", "131026");
  assert.strictEqual(E.correos.length, 1, "Meta repite el aviso: un solo correo");
  assert.ok(/no llegó la bienvenida de un pago/.test(E.correos[0].asunto) && /ese número no tiene WhatsApp o no acepta mensajes de empresas/.test(E.correos[0].texto) && /pídele el número bueno/.test(E.correos[0].texto), E.correos[0].texto);
  falla("wamid.T2", "131049");
  assert.ok(/el mensaje de una prueba/.test(E.correos[1].asunto) && /Su prueba sigue por correo/.test(E.correos[1].texto), E.correos[1].texto);
  E.ctx.waEnviarLunes(); const antes = E.correos.length;
  falla("wamid.T3", "131026"); assert.strictEqual(E.correos.length, antes, "uno del lunes no manda correo suelto");
  E.ctx.waResumenDelLunes(); const texto = E.correos[E.correos.length - 1].texto;
  assert.ok(/Fallidos: 1\n  · .+ \(termina en \d{4}\): ese número no tiene WhatsApp/.test(texto), texto);
  assert.ok(/bienvenidas de pago 1 · mensajes de prueba 1/.test(texto), texto);
});

prueba("C894, el resumen cuenta los botones de a quienes les salió hoy, después de que les salió: una prueba de la mañana no cuenta", function () {
  const E = entorno({ props: PROPS_OK }), C = "k".repeat(40), toca = function (tel) { E.ctx.waPuente_({ clave: C, tipo: "boton", accion: "tarjeta", tel: tel, wamid: "wamid.X" }); };
  toca("525511111111");   // antes del envío
  const evs = E.hojas["WA eventos"].filas; evs[1][0] = E.run("new Date(Date.now() - 3600000)");
  E.ctx.waEnviarLunes();
  toca("5215511111111"); toca("525577778888");   // Ana, con el «1» de antes; y alguien que no está en el envío
  assert.strictEqual(JSON.parse(JSON.stringify(E.ctx.waResumenDelLunes())).botones.tarjeta, 1);
});

prueba("waEstado dice cómo está todo sin enseñar ninguna clave; prender y apagar lo que sale al momento", function () {
  const E = entorno({ props: PROPS_OK });
  const r = JSON.parse(JSON.stringify(E.ctx.waEstado()));
  assert.deepStrictEqual([r.WA_ACTIVO, r.WA_BIENVENIDA, r.puestas.WA_TOKEN, r.puestas.WA_ADMIN_CLAVE], ["si", "(vacía)", true, false]);
  assert.ok(!/TOKEN-DE-PRUEBA|kkkk/.test(JSON.stringify(r) + E.logs.join("")), "ninguna clave en el registro");
  assert.strictEqual(E.ctx.waPrenderAlMomento().WA_BIENVENIDA, "si"); assert.strictEqual(E.ctx.waConfig_().bienvenida, true);
  assert.strictEqual(E.ctx.waApagarAlMomento().WA_BIENVENIDA, "no"); assert.strictEqual(E.ctx.waConfig_().bienvenida, false);
});

prueba("la prueba y la bienvenida salen con su plantilla nueva si Meta la aprobó; la prueba no usa los botones del libro", function () {
  const ok = [["triggui_prueba_v2", "es_MX", "APPROVED"], ["triggui_bienvenida_v2", "es_MX", "APPROVED"], ["triggui_bienvenida_kids_v2", "es_MX", "PENDING"], ["triggui_bienvenida_kids", "es_MX", "APPROVED"], LIBRO_A_META.concat("APPROVED")];
  const E = entorno({ props: Object.assign({}, EN_CUENTA, { WA_BIENVENIDA: "si" }), enMeta: ok, botones: BOTONES });
  assert.strictEqual(E.ctx.waPrueba_("525599998888", "es", "Zoe", "adultos").motivo, "mandada");
  assert.strictEqual(E.ctx.waBienvenida_("525599997777", "es", "Ana", "adultos").motivo, "mandada");
  assert.strictEqual(E.ctx.waBienvenida_("525599996666", "es", "Eva", "kids").motivo, "mandada");
  assert.deepStrictEqual(plantillas(E), ["triggui_prueba_v2", "triggui_bienvenida_v2", "triggui_bienvenida_kids"]);
  const t = JSON.parse(mensajes(E)[0].o.payload).template;
  assert.strictEqual(t.components[1].parameters[2].text, "t/libro-de-prueba/?w=s&utm_content=prueba");
});

prueba("lo que pasa si Meta detiene una de las nuevas: el aviso dice que nadie se queda sin su libro", function () {
  const E = entorno({ props: PROPS_OK }), C = "k".repeat(40);
  const avisa = function (nombre, evento) { E.ctx.waPuente_({ clave: C, tipo: "plantilla", nombre: nombre, idioma: "es_MX", evento: evento }); return E.correos[E.correos.length - 1].texto; };
  assert.ok(/Ese libro sale con los botones de siempre/.test(avisa("triggui_libro_a_juntos", "REJECTED")));
  assert.ok(/sale la de antes: nadie se queda sin su libro/.test(avisa("triggui_lunes_v2", "PAUSED"))); assert.ok(/sale la de antes: nadie se queda sin su libro/.test(avisa("triggui_bienvenida_pagina", "REJECTED")));
});

/* ─────────────── los avisos de una cuenta nueva (C462, 12 de diciembre de 2026) ─────────────── */

const CUENTA_OK = Object.assign({}, PROPS_OK, { WA_WABA_ID: "222333444555666", WA_APP_ID: "777888999000111" });
const sinToken = function (E, r) {
  const todo = E.logs.join("\n") + JSON.stringify(E.correos) + JSON.stringify(r);
  assert.ok(todo.indexOf("TOKEN-DE-PRUEBA") === -1, "el token nunca sale en el registro, en un correo ni en lo que regresa");
};
const soloCuenta = function (E) {
  assert.ok(E.llamadas.every(function (l) { return /\/subscribed_apps$/.test(l.url); }), "solo llama a la suscripción: no manda mensajes");
  assert.deepStrictEqual(Object.keys(E.hojas), ["Triggui Emails Prueba"], "no crea hojas");
  assert.strictEqual(E.correos.length, 0, "no manda correos");
};

prueba("C462, suscribir la app: sin token, cuenta o app no llama a Meta y lo dice", function () {
  ["WA_TOKEN", "WA_WABA_ID", "WA_APP_ID"].forEach(function (k) {
    const props = Object.assign({}, CUENTA_OK);
    delete props[k];
    const E = entorno({ props: props, cuenta: function () { throw new Error("no debía llamar"); } });
    const r = JSON.parse(JSON.stringify(E.ctx.waSuscribirApp()));
    assert.strictEqual(r.ok, false);
    assert.strictEqual(E.llamadas.length, 0, "ni una llamada sin " + k);
    assert.ok(/Faltan WA_TOKEN, WA_WABA_ID o WA_APP_ID\./.test(E.logs.join("\n")));
    soloCuenta(E);
  });
});

prueba("C462, suscribir la app: alta y lista, en ese orden, a la cuenta de WA_WABA_ID, y confirma la nuestra", function () {
  const E = entorno({ props: CUENTA_OK, cuenta: function (metodo) {
    return metodo === "post" ? { code: 200, body: { success: true } }
      : { code: 200, body: { data: [{ whatsapp_business_api_data: { link: "https://x.example", name: "Trestme Mensajes", id: "777888999000111" } }] } };
  } });
  const r = JSON.parse(JSON.stringify(E.ctx.waSuscribirApp()));
  assert.deepStrictEqual(r, { ok: true, suscrita: true, http: 200, codigo: 0, apps: [{ id: "777888999000111", nombre: "Trestme Mensajes" }] });
  assert.deepStrictEqual(E.llamadas.map(function (l) { return l.o.method + " " + l.url; }), [
    "post https://graph.facebook.com/v26.0/222333444555666/subscribed_apps",
    "get https://graph.facebook.com/v26.0/222333444555666/subscribed_apps"]);
  E.llamadas.forEach(function (l) {
    assert.strictEqual(l.o.headers.Authorization, "Bearer TOKEN-DE-PRUEBA");
    assert.strictEqual(l.o.payload, undefined, "no manda cuerpo");
  });
  assert.ok(/Listo: la app 777888999000111 quedó suscrita a los avisos de la cuenta 222333444555666\. Apps suscritas: Trestme Mensajes \(777888999000111\)\./
    .test(E.logs.join("\n")));
  soloCuenta(E);
  sinToken(E, r);
});

prueba("C462, suscribir la app: si Meta no la suscribe, no pide la lista y dice el código", function () {
  const E = entorno({ props: CUENTA_OK, cuenta: function (metodo) {
    assert.strictEqual(metodo, "post", "sin alta no pide la lista");
    return { code: 403, body: { error: { code: 200, message: "Permissions error" } } };
  } });
  const r = JSON.parse(JSON.stringify(E.ctx.waSuscribirApp()));
  assert.deepStrictEqual(r, { ok: false, suscrita: false, http: 403, codigo: 200, apps: [] });
  assert.strictEqual(E.llamadas.length, 1);
  assert.ok(/Meta no suscribió la app a la cuenta 222333444555666: 200 · Permissions error/.test(E.logs.join("\n")));
  soloCuenta(E);
  sinToken(E, r);
});

prueba("C462, suscribir la app: si la nuestra no aparece en la lista, no da el listo", function () {
  const E = entorno({ props: CUENTA_OK, cuenta: function (metodo) {
    return metodo === "post" ? { code: 200, body: { success: true } }
      : { code: 200, body: { data: [{ whatsapp_business_api_data: { name: "Otra app", id: "111" } }, {}, null] } };
  } });
  const r = JSON.parse(JSON.stringify(E.ctx.waSuscribirApp()));
  assert.deepStrictEqual(r, { ok: false, suscrita: true, http: 200, codigo: 0, apps: [{ id: "111", nombre: "Otra app" }] });
  const log = E.logs.join("\n");
  assert.ok(/la app 777888999000111 no aparece en la lista de la cuenta 222333444555666 \(Otra app \(111\)\): revisa que WA_TOKEN sea de esa app\./.test(log));
  assert.ok(!/Listo/.test(log));
  soloCuenta(E);
  sinToken(E, r);
});

prueba("C462, suscribir la app: sin red, o sin poder leer la lista, lo dice y no da el listo", function () {
  const E = entorno({ props: CUENTA_OK, cuenta: "sin red" });
  const r = JSON.parse(JSON.stringify(E.ctx.waSuscribirApp()));
  assert.deepStrictEqual(r, { ok: false, suscrita: false, http: 0, codigo: 0, apps: [] });
  assert.ok(/Meta no suscribió la app a la cuenta 222333444555666: HTTP 0 · Sin conexión con Meta: sin red/.test(E.logs.join("\n")));
  soloCuenta(E);
  sinToken(E, r);
  const F = entorno({ props: CUENTA_OK, cuenta: function (metodo) {
    return metodo === "post" ? { code: 200, body: { success: true } }
      : { code: 500, body: { error: { code: 2, message: "Service temporarily unavailable" } } };
  } });
  const s = JSON.parse(JSON.stringify(F.ctx.waSuscribirApp()));
  assert.deepStrictEqual(s, { ok: false, suscrita: true, http: 500, codigo: 2, apps: [] });
  const log = F.logs.join("\n");
  assert.ok(/Meta aceptó la suscripción de la cuenta 222333444555666, pero no pude leer la lista para confirmarla: 2 · Service temporarily unavailable\. Córrela otra vez\./.test(log));
  assert.ok(!/Listo/.test(log));
  soloCuenta(F);
  sinToken(F, s);
});

/* ─────────────── el menú del chat: los comandos y las respuestas listas (22 de diciembre de 2026) ─────────────── */

const MENU_OK = { WA_TOKEN: "TOKEN-DE-PRUEBA", WA_NUMERO_ID: "1234567890" };
const TRES = { prompts: ["Quiero mi libro", "Queremos un cuento", "I want my book"] };
const menuFalso = function (inicial, alEscribir) {   // un Meta de mentira que guarda lo que acepta
  let puesto = inicial;
  return function (metodo, cuerpo) {
    if (metodo === "get") return { code: 200, body: Object.assign({ id: "1234567890" }, puesto ? { conversational_automation: puesto } : {}) };
    const r = alEscribir ? alEscribir(cuerpo) : { code: 200, body: { success: true }, guarda: cuerpo };
    if (r.guarda) puesto = r.guarda;
    return r;
  };
};

prueba("el menú del chat: lo pone, manda los cuatro comandos y las cuatro respuestas, y lo vuelve a leer", function () {
  const E = entorno({ props: MENU_OK, menu: menuFalso(TRES) });
  const r = JSON.parse(JSON.stringify(E.ctx.waMenuDelChat()));
  assert.deepStrictEqual(r, { ok: true, cambio: true, http: 200, codigo: 0 });
  assert.deepStrictEqual(E.llamadas.map(function (l) { return (l.o.method || "get") + " " + l.url; }), [
    "get https://graph.facebook.com/v26.0/1234567890?fields=conversational_automation",
    "post https://graph.facebook.com/v26.0/1234567890/conversational_automation",
    "get https://graph.facebook.com/v26.0/1234567890?fields=conversational_automation"]);
  const cuerpo = JSON.parse(E.llamadas[1].o.payload);
  assert.deepStrictEqual(Object.keys(cuerpo), ["commands", "prompts"]);
  assert.deepStrictEqual(cuerpo.commands.map(function (c) { return c.command_name; }), ["libro", "cuento", "ajustes", "baja"]);
  assert.deepStrictEqual(cuerpo.prompts, ["Quiero mi libro", "Queremos un cuento", "I want my book", "We want a story"]);
  cuerpo.commands.forEach(function (c) {
    assert.ok(/^[a-z]{1,32}$/.test(c.command_name) && c.command_description.length <= 256, c.command_name);
    assert.ok(!/\p{Extended_Pictographic}/u.test(c.command_description), "sin emojis: Meta los rechaza");
  });
  assert.ok(cuerpo.prompts.length <= 4 && cuerpo.prompts.every(function (p) { return p.length <= 80 && !/\p{Extended_Pictographic}/u.test(p); }));
  assert.ok(/Listo: el menú del chat quedó con 4 comandos y 4 respuestas listas\. Antes, 0 comandos y 3 respuestas listas\./.test(E.logs.join("\n")));
  assert.strictEqual(E.correos.length, 0);
  assert.ok(!/TOKEN-DE-PRUEBA/.test(E.logs.join("\n") + JSON.stringify(r)), "el token no sale");
  const otra = JSON.parse(JSON.stringify(E.ctx.waMenuDelChat()));
  assert.deepStrictEqual(otra, { ok: true, cambio: false, http: 200, codigo: 0 }, "si ya está, no escribe");
  assert.strictEqual(E.llamadas.filter(function (l) { return l.o.method === "post"; }).length, 1);
});

prueba("el menú del chat: Meta puede regresar el comando con «/», y sigue siendo el mismo", function () {
  const E = entorno({ props: MENU_OK, menu: menuFalso(null, function (c) {
    return { code: 200, body: { success: true }, guarda: { prompts: c.prompts, commands: c.commands.map(function (x) {
      return { command_name: "/" + x.command_name, command_description: x.command_description }; }) } };
  }) });
  assert.strictEqual(E.ctx.waMenuDelChat().ok, true);
});

prueba("el menú del chat: si Meta no acepta, lo dice con su código y con lo que sigue puesto", function () {
  const E = entorno({ props: MENU_OK, menu: menuFalso(TRES, function () {
    return { code: 400, body: { error: { code: 131009, message: "Parameter value is not valid" } } }; }) });
  const r = JSON.parse(JSON.stringify(E.ctx.waMenuDelChat()));
  assert.deepStrictEqual(r, { ok: false, cambio: false, http: 400, codigo: 131009 });
  const log = E.logs.join("\n");
  assert.ok(/Meta no aceptó el menú del chat: 131009 · Parameter value is not valid\. Antes, 0 comandos y 3 respuestas listas; ahora, 0 comandos y 3 respuestas listas\./.test(log), log);
  assert.ok(!/Listo/.test(log));
});

prueba("el menú del chat: si Meta dice que sí y no lo guarda, no da el listo; sin poder leer, no escribe", function () {
  const E = entorno({ props: MENU_OK, menu: menuFalso(TRES, function () { return { code: 200, body: { success: true } }; }) });
  const r = JSON.parse(JSON.stringify(E.ctx.waMenuDelChat()));
  assert.strictEqual(r.ok, false);
  assert.ok(/Meta dijo que sí, pero al leerlo otra vez hay 0 comandos y 3 respuestas listas, no lo que pedí\. Córrela otra vez\./.test(E.logs.join("\n")));
  const F = entorno({ props: MENU_OK, menu: "sin red" });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(F.ctx.waMenuDelChat())), { ok: false, cambio: false, http: 0, codigo: 0 });
  assert.strictEqual(F.llamadas.length, 1, "no intenta escribir a ciegas");
  assert.ok(/No pude leer el menú del chat en Meta: HTTP 0 · Sin conexión con Meta: sin red\. No cambié nada\./.test(F.logs.join("\n")));
  const G = entorno({ props: { WA_TOKEN: "x" }, menu: function () { throw new Error("no debía llamar"); } });
  assert.strictEqual(G.ctx.waMenuDelChat().ok, false);
  assert.strictEqual(G.llamadas.length, 0);
});

/* ─────────────────────────────── las puertas del lunes (C1030) ─────────────────────────────── */

const LUNES = (function () { const d = new Date(HOY_TXT + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); })();
const TODOS = function (a) { return PUERTAS_JSON.libros[a].concat(PUERTAS_JSON.reserva[a]); };
const CATALOGO = [1, 2, 3].reduce(function (l, a) { return l.concat(TODOS(a).map(function (x) { return { _slug: x[0], titulo: x[0], frases: ["a", "b", "c", "d"] }; })); }, []);
const NOMBRE = function (k) { return "triggui_puerta_" + k.replace(/-/g, "_"); };
const APROBADAS = Object.keys(PUERTAS_JSON.puertas).map(function (k) { return [NOMBRE(k), "es_MX", "APPROVED"]; }).concat([["triggui_lunes_v2", "es_MX", "APPROVED"], ["triggui_lunes_v2", "en_US", "APPROVED"], ["triggui_lunes_kids_v2", "es_MX", "APPROVED"], ["triggui_lunes", "es_MX", "APPROVED"]]);
const PROPS_PU = Object.assign({ WA_PUERTAS: "sí", WA_WABA_ID: "999", WA_APP_ID: "888" }, PROPS_OK);
const DE_HOY = Object.assign({}, PUERTAS_JSON, { calendario: [{ lunes: LUNES, puerta: "clima", regalo: "melodia" }] });
const conPuertas = function (o) { return entorno(Object.assign({ props: PROPS_PU, enMeta: APROBADAS, puertas: DE_HOY, catalogo: CATALOGO }, o || {})); };
/* Kids: sus preguntas, sus cuentos y sus plantillas, en los dos idiomas. */
const CUENTOS = function (a, en) { const j = en ? PUERTAS_JSON.kids.en : PUERTAS_JSON.kids; return j.libros[a].concat(j.reserva[a]); };
const CATALOGO_KIDS = [1, 2, 3].reduce(function (l, a) { return l.concat(CUENTOS(a).map(function (x) { return { _slug: x[0], titulo: x[0], frases: ["a", "b", "c", "d"] }; })); }, []);
const DE_KIDS = function (lang) { return Object.keys(PUERTAS_JSON.puertas).map(function (k) { return ["triggui_puerta_kids_" + k.replace(/-/g, "_"), lang, "APPROVED"]; }); };
const cuerpos = function (E) { return mensajes(E).map(function (m) { return JSON.parse(m.o.payload); }); };
const cargasDe = function (m) { return m.template.components.filter(function (x) { return x.type === "button"; }).map(function (x) { return x.parameters[0].payload; }); };
const tocar = function (E, o) { return JSON.parse(JSON.stringify(E.ctx.waPuente_(Object.assign({ clave: PROPS_OK.WA_PUENTE_CLAVE, tipo: "puerta", tel: "5215511111111", animo: "1", puerta: "clima", slug: "why-we-sleep", wamid: "wamid.L1", toque: "wamid.t1", cual: "1" }, o || {})))); };

prueba("puertas.json: doce puertas con tres botones que Meta acepta, el calendario empieza el 28 de diciembre y cada libro existe con su página", function () {
  const j = PUERTAS_JSON, claves = Object.keys(j.puertas), dicho = {};
  assert.strictEqual(claves.length, 12);
  assert.deepStrictEqual(j.calendario.map(function (x) { return x.lunes; }), ["2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18"]);
  j.calendario.forEach(function (x) { assert.strictEqual(new Date(x.lunes + "T12:00:00Z").getUTCDay(), 1, x.lunes + " es lunes"); assert.ok(j.puertas[x.puerta] && j.regalos.indexOf(x.regalo) !== -1); });
  claves.forEach(function (k) {
    const p = j.puertas[k];
    assert.ok(/^¿|¿/.test(p.pregunta) && /\?$/.test(p.pregunta), k);
    assert.strictEqual(new Set(p.toques.map(function (t) { return t.toLowerCase(); })).size, 3, k);
    p.toques.forEach(function (t) { assert.ok(t.length <= 25 && !/[{}*_~`\n]|\p{Extended_Pictographic}/u.test(t), k + ": " + t); });
    assert.strictEqual(p.ecos.length, 3);
    (p.regalos || j.regalos).forEach(function (r) { assert.ok(j.regalos.indexOf(r) !== -1); });
    j.calendario.filter(function (x) { return x.puerta === k; }).forEach(function (x) { assert.ok((p.regalos || j.regalos).indexOf(x.regalo) !== -1, k + " no va con " + x.regalo); });
    p.toques.concat(p.ecos, p.pregunta).forEach(function (t) { assert.ok(!/—|terapia|suicid/i.test(t), t); assert.ok(!dicho[t], "repetido: " + t); dicho[t] = true; });
    assert.ok(fs.existsSync(path.join(__dirname, "..", "..", "public", "lunes", k + ".jpg")), "falta el dibujo de " + k);
  });
  [1, 2, 3].forEach(function (a) { assert.ok(j.libros[a].length >= 5, "alcanza para cuatro lunes seguidos con el mismo ánimo"); assert.ok(TODOS(a).length >= 12);
    j.libros[a].forEach(function (x) {   // el primero que se ofrece se puede comprar: su página lleva al producto, no a una búsqueda
      const liga = (fs.readFileSync(path.join(__dirname, "..", "..", "public", "t", x[0], "index.html"), "utf8").match(/id="btnComprar" href="([^"]+)"/) || [])[1] || "";
      assert.ok(/^https:\/\/casadelibro\.com\.mx\/productos\/[^?]+\?|^https:\/\/www\.gandhi\.com\.mx\/[^?]+\/p\?/.test(liga), x[0] + " sin librería: " + liga); });
    TODOS(a).forEach(function (x) { assert.ok(!dicho[x[0]], "libro repetido: " + x[0]); dicho[x[0]] = true; assert.ok(x[1] >= 0 && x[1] <= 3);
      if (x[2]) { assert.ok(/^(og|f)[0-3]$/.test(x[2]) && x[2] !== "f" + x[1], x[0] + ": la imagen dice otra cosa que el texto"); assert.ok(fs.existsSync(path.join(__dirname, "..", "..", "public", "lunes", "libros", x[0] + ".jpg")), x[0] + " sin su imagen"); }
    ["index.html", "og.jpg", "pieza/index.html"].forEach(function (f) { assert.ok(fs.existsSync(path.join(__dirname, "..", "..", "public", "t", x[0], f)), x[0] + " sin " + f); }); }); });
  for (let n = 2; n <= 4; n++) for (let i = 0; i < Math.pow(3, n); i++) { const k = i.toString(3).padStart(n, "0").replace(/\d/g, function (d) { return String(Number(d) + 1); }); assert.ok(fs.existsSync(path.join(__dirname, "..", "..", "public", "lunes", "espiral", k + ".jpg")), "falta la Espiral " + k); }
});

prueba("puertas.json en inglés: las doce, dichas en inglés, con botones que Meta acepta; sus listas, con libros que tienen su página, su imagen y su Espiral en inglés", function () {
  const j = PUERTAS_JSON, dicho = {}, pub = function () { return path.join.apply(null, [__dirname, "..", "..", "public"].concat([].slice.call(arguments))); };
  Object.keys(j.puertas).forEach(function (k) { const p = j.puertas[k].en; assert.ok(/\?$/.test(p.pregunta), k); assert.strictEqual(p.toques.length, 3); assert.strictEqual(p.ecos.length, 3);
    p.toques.forEach(function (t) { assert.ok(t.length <= 20 && !/[{}*_~`\n]|\p{Extended_Pictographic}/u.test(t), k + ": " + t); });
    p.toques.concat(p.ecos, p.pregunta).forEach(function (t) { assert.ok(!/[¿¡áéíóúñ—–’]|therapy|suicid/i.test(t), t); assert.ok(!dicho[t], "repetido: " + t); dicho[t] = true; }); });
  [1, 2, 3].forEach(function (a) { const l = j.en.libros[a].concat(j.en.reserva[a]); assert.ok(j.en.libros[a].length >= 5 && l.length >= 8, "alcanza para dos meses con el mismo ánimo");
    l.forEach(function (x) { assert.ok(!dicho[x[0]], "libro repetido: " + x[0]); dicho[x[0]] = true; assert.ok(x[1] >= 0 && x[1] <= 3); assert.ok(TODOS(a).some(function (y) { return y[0] === x[0]; }), x[0] + ": en español es de otro ánimo");
      if (x[2]) { assert.ok(/^(og|f)[0-3]$/.test(x[2]) && x[2] !== "f" + x[1], x[0]); assert.ok(fs.existsSync(pub("lunes", "libros", "en", x[0] + ".jpg")), x[0] + " sin su imagen en inglés"); }
      ["en/index.html", "og_en.jpg", "pieza/index.html"].forEach(function (f) { assert.ok(fs.existsSync(pub("t", x[0], f)), x[0] + " sin " + f); }); }); });
  for (let n = 2; n <= 4; n++) for (let i = 0; i < Math.pow(3, n); i++) { const k = i.toString(3).padStart(n, "0").replace(/\d/g, function (d) { return String(Number(d) + 1); }); assert.ok(fs.existsSync(pub("lunes", "espiral", "en", k + ".jpg")), "falta la Espiral en inglés " + k); }
});

const EN_INGLES = Object.keys(PUERTAS_JSON.puertas).map(function (k) { return [NOMBRE(k), "en_US", "APPROVED"]; });
prueba("la puerta en inglés: la misma pregunta en inglés, con sus libros; cada idioma sale cuando Meta aprueba el suyo", function () {
  const E = conPuertas({ enMeta: APROBADAS.concat(EN_INGLES) }), r = E.ctx.waEnviarLunes(), de = function (e, tel) { return cuerpos(e).filter(function (x) { return x.to === tel; })[0]; }, bob = de(E, "14165550101"), ana = de(E, "525511111111");
  assert.strictEqual(r.conPuerta, 2); assert.strictEqual(r.aceptados, 3); assert.deepStrictEqual([bob.template.name, bob.template.language.code, ana.template.language.code], ["triggui_puerta_clima", "en_US", "es_MX"]);
  assert.deepStrictEqual(bob.template.components[1].parameters, [{ type: "text", text: "Bob! I'm Triggui: a book for you, every Monday" }], "su primer lunes: se presenta"); assert.strictEqual(bob.template.components[0].parameters[0].image.link, "https://app.triggui.com/lunes/clima.jpg");
  cargasDe(bob).forEach(function (x, i) { const p = x.split("|"); assert.deepStrictEqual([p[0], p[1], p[2], p[3], p[5], p[6], p.length], ["tp1", String(i + 1), "clima", "melodia", "1", "en", 7]); assert.ok(PUERTAS_JSON.en.libros[i + 1].some(function (l) { return l[0] === p[4]; }), p[4]); assert.ok(x.length <= 128); });
  cargasDe(ana).forEach(function (x) { assert.strictEqual(x.split("|").length, 6, "en español, la carga de siempre"); });
  assert.strictEqual(E.hojas["WA envíos"].filas.filter(function (f) { return f[3] === "Bob"; })[0][1], "puerta:clima:" + LUNES);
  const soloEn = conPuertas({ enMeta: APROBADAS.map(function (x) { return /puerta/.test(x[0]) ? [x[0], x[1], "PENDING"] : x; }).concat(EN_INGLES) }); assert.strictEqual(soloEn.ctx.waEnviarLunes().conPuerta, 1); assert.deepStrictEqual([de(soloEn, "14165550101").template.name, de(soloEn, "525511111111").template.name], ["triggui_puerta_clima", "triggui_lunes_v2"]);
  const roto = Object.assign({}, DE_HOY, { en: { libros: {} } }), sin = conPuertas({ enMeta: APROBADAS.concat(EN_INGLES), puertas: roto }); assert.strictEqual(sin.ctx.waEnviarLunes().conPuerta, 1, "sin sus listas, el inglés sale como siempre y el español no se entera"); assert.strictEqual(de(sin, "14165550101").template.name, "triggui_lunes_v2");
});

prueba("la puerta: a los adultos en español les llega la pregunta con tres botones; a Kids y al inglés sin aprobar, lo de siempre", function () {
  const E = conPuertas(), r = E.ctx.waEnviarLunes(), m = cuerpos(E);
  assert.strictEqual(r.conPuerta, 1); assert.strictEqual(r.aceptados, 3);
  const ana = m.filter(function (x) { return x.to === "525511111111"; })[0], bob = m.filter(function (x) { return x.to === "14165550101"; })[0], carla = m.filter(function (x) { return x.to === "525522222222"; })[0];
  assert.strictEqual(ana.template.name, "triggui_puerta_clima"); assert.strictEqual(ana.template.language.code, "es_MX");
  assert.strictEqual(ana.template.components[0].parameters[0].image.link, "https://app.triggui.com/lunes/clima.jpg");
  assert.deepStrictEqual(ana.template.components[1].parameters, [{ type: "text", text: "Buenos días, Ana! Soy Triggui: ¡cada lunes, un libro para ti" }], "su primer lunes: se presenta");
  const c = cargasDe(ana); assert.strictEqual(c.length, 3);
  c.forEach(function (x, i) { const p = x.split("|"); assert.deepStrictEqual([p[0], p[1], p[2], p[3], p[5]], ["tp1", String(i + 1), "clima", "melodia", "1"]); assert.ok(PUERTAS_JSON.libros[i + 1].some(function (l) { return l[0] === p[4]; }), p[4]); assert.ok(x.length <= 128); });
  assert.strictEqual(bob.template.name, "triggui_lunes_v2"); assert.strictEqual(carla.template.name, "triggui_lunes_kids_v2");
  const f = E.hojas["WA envíos"].filas[1]; assert.strictEqual(f[1], "puerta:clima:" + LUNES); assert.strictEqual(f[8], "triggui_puerta_clima");
  assert.ok(/la pregunta de este lunes, 1/.test(E.correos[0].texto));
  const otra = E.ctx.waEnviarLunes(); assert.strictEqual(otra.yaTenian, 3); assert.strictEqual(mensajes(E).length, 3, "nadie la recibe dos veces");
});

prueba("puertas.json en Kids: las doce, dichas para un niño y en los dos idiomas, con botones que Meta acepta; sus cuentos, con su página, su imagen y su melodía; sus dibujos y su Espiral", function () {
  const j = PUERTAS_JSON, pub = function () { return path.join.apply(null, [__dirname, "..", "..", "public"].concat([].slice.call(arguments))); };
  [false, true].forEach(function (en) { const dicho = {};
    Object.keys(j.puertas).forEach(function (k) { const p = en ? j.puertas[k].kids.en : j.puertas[k].kids; assert.ok((en ? /^[^¿¡]+\?$/ : /¿[^?]+\?$/).test(p.pregunta), k); assert.ok(p.pregunta.length <= 40, k + ": se dice de un tirón");
      assert.strictEqual(p.toques.length, 3); assert.strictEqual(p.ecos.length, 3); assert.deepStrictEqual(j.puertas[k].kids.tonos.map(function (t) { return t[2]; }), ["#000000", "#000000", "#000000"]);
      p.toques.forEach(function (t) { assert.ok(t.length >= 2 && t.length <= 20 && !/[{}*_~`\n]|\p{Extended_Pictographic}/u.test(t), k + ": " + t); });
      p.toques.concat(p.ecos, p.pregunta).forEach(function (t) { assert.ok(!/[—–]|terapia|therapy|suicid|miedo|scar[ey]|muert|dead|die|ventana|window|tejado|rooftop/i.test(t), t); assert.ok(!dicho[t], "repetido: " + t); dicho[t] = true; });
      if (!en) assert.ok(fs.existsSync(pub("lunes", "kids", k + ".jpg")), "falta el dibujo de " + k); });
    const l = {}; [1, 2, 3].forEach(function (a) { const q = (en ? j.kids.en : j.kids).libros[a], todos = CUENTOS(a, en); assert.ok(q.length >= 4 && todos.length >= 7, "alcanza para casi dos meses con el mismo ánimo");   // primero los que hoy se consiguen (scripts/puertas/listas.mjs, porTienda); luego, la reserva
      if (!en) q.forEach(function (x) { const liga = (fs.readFileSync(pub("kids", "t", x[0], "index.html"), "utf8").match(/id="btnComprar" href="([^"]+)"/) || [])[1] || ""; assert.ok(/^https:\/\/casadelibro\.com\.mx\/productos\/[^?]+\?|^https:\/\/www\.gandhi\.com\.mx\/[^?]+\/p\?/.test(liga), x[0] + " sin librería: " + liga); });
      todos.forEach(function (x) { assert.ok(!l[x[0]], "cuento repetido: " + x[0]); l[x[0]] = true; assert.ok(x[1] >= 0 && x[1] <= 3); if (en) assert.ok(CUENTOS(a).some(function (y) { return y[0] === x[0]; }), x[0] + ": en español es de otro ánimo");
        (en ? ["en/index.html", "og_en.jpg", "tarjeta_en.png"] : ["index.html", "og.jpg", "tarjeta.png"]).concat("pieza/index.html", "pieza_og.jpg").forEach(function (f) { assert.ok(fs.existsSync(pub("kids", "t", x[0], f)), x[0] + " sin " + f); }); }); });
    for (let n = 2; n <= 4; n++) for (let i = 0; i < Math.pow(3, n); i++) { const k = i.toString(3).padStart(n, "0").replace(/\d/g, function (d) { return String(Number(d) + 1); }); assert.ok(fs.existsSync(pub.apply(null, ["lunes", "espiral", "kids"].concat(en ? ["en"] : [], k + ".jpg"))), "falta la Espiral de Kids " + k); } });
});

prueba("la puerta en Kids: a la familia le llega su pregunta, con sus cuentos y su dibujo, en su idioma; cada versión sale cuando Meta aprueba la suya", function () {
  const de = function (e, tel) { return cuerpos(e).filter(function (x) { return x.to === tel; })[0]; }, CARLA = "525522222222", BOB = "14165550101";
  const E = conPuertas({ enMeta: APROBADAS.concat(DE_KIDS("es_MX")), catalogoKids: CATALOGO_KIDS }), r = E.ctx.waEnviarLunes(), carla = de(E, CARLA);
  assert.strictEqual(r.conPuerta, 2); assert.strictEqual(r.aceptados, 3); assert.deepStrictEqual([carla.template.name, carla.template.language.code, de(E, "525511111111").template.name, de(E, BOB).template.name], ["triggui_puerta_kids_clima", "es_MX", "triggui_puerta_clima", "triggui_lunes_v2"]);
  assert.strictEqual(carla.template.components[0].parameters[0].image.link, "https://app.triggui.com/lunes/kids/clima.jpg"); assert.deepStrictEqual(carla.template.components[1].parameters, [{ type: "text", text: "Buenos días, Carla! Soy Triggui Kids: ¡cada lunes, un cuento para leer juntos" }], "su primer lunes: se presenta");
  cargasDe(carla).forEach(function (x, i) { const p = x.split("|"); assert.deepStrictEqual([p[0], p[1], p[2], p[3], p[5], p[6], p.length], ["tp1", String(i + 1), "clima", "melodia", "1", "k", 7]); assert.ok(PUERTAS_JSON.kids.libros[i + 1].some(function (l) { return l[0] === p[4]; }), p[4]); assert.ok(x.length <= 128); });
  const f = E.hojas["WA envíos"].filas.filter(function (x) { return x[3] === "Carla"; })[0]; assert.deepStrictEqual([f[1], f[5], f[8]], ["puerta:clima:" + LUNES, "kids", "triggui_puerta_kids_clima"]); assert.ok(/la pregunta de este lunes, 2/.test(E.correos[0].texto));
  assert.strictEqual(E.ctx.waEnviarLunes().yaTenian, 3); assert.strictEqual(mensajes(E).length, 3, "nadie la recibe dos veces");
  const filas = filasBase(); filas.forEach(function (x) { if (x[0] === "Carla") x[15] = "en"; }); const I = conPuertas({ filas: filas, enMeta: APROBADAS.concat(DE_KIDS("en_US")), catalogoKids: CATALOGO_KIDS }); assert.strictEqual(I.ctx.waEnviarLunes().conPuerta, 2); const c = de(I, CARLA);
  assert.deepStrictEqual([c.template.name, c.template.language.code, c.template.components[1].parameters[0].text], ["triggui_puerta_kids_clima", "en_US", "Carla! I'm Triggui Kids: a story to read together, every Monday"]); cargasDe(c).forEach(function (x, i) { const p = x.split("|"); assert.deepStrictEqual(p.slice(6), ["en", "k"]); assert.ok(PUERTAS_JSON.kids.en.libros[i + 1].some(function (l) { return l[0] === p[4]; }), p[4]); });
  const roto = conPuertas({ enMeta: APROBADAS.concat(DE_KIDS("es_MX")), catalogoKids: CATALOGO_KIDS, puertas: Object.assign({}, DE_HOY, { kids: {} }) }); assert.strictEqual(roto.ctx.waEnviarLunes().conPuerta, 1, "sin sus listas, Kids sale como siempre y los adultos no se enteran"); assert.strictEqual(de(roto, CARLA).template.name, "triggui_lunes_kids_v2");
  const sinLibros = conPuertas({ enMeta: APROBADAS.concat(DE_KIDS("es_MX")) }); assert.strictEqual(sinLibros.ctx.waEnviarLunes().conPuerta, 1); assert.strictEqual(de(sinLibros, CARLA).template.name, "triggui_lunes_kids_v2", "sin sus cuentos en el catálogo, lo de siempre");
  const semana = PUERTAS_JSON.kids.libros[1][0][0], S = conPuertas({ enMeta: APROBADAS.concat(DE_KIDS("es_MX")), catalogoKids: CATALOGO_KIDS, libroK: Object.assign({}, LIBRO_K, { _slug: semana }) }); S.ctx.waEnviarLunes(); assert.ok(cargasDe(de(S, CARLA)).every(function (x) { return x.split("|")[4] !== semana; }), "el cuento de la semana no se repite en la pregunta");
  const solo = conPuertas({ enMeta: APROBADAS }); solo.ctx.waEnviarLunes(); assert.strictEqual(solo.llamadas.filter(function (l) { return l.url === KIDS_URL; }).length, 1, "si Meta no ha aprobado la de Kids, su catálogo no se lee dos veces");
});

prueba("a la familia tampoco se le repite un cuento, y su cuarto lunes lo dice la carga", function () {
  const E = conPuertas({ enMeta: APROBADAS.concat(DE_KIDS("es_MX")), catalogoKids: CATALOGO_KIDS }), h = E.ctx.waHoja_("WA envíos", E.run("WA_ENC_ENVIOS")), tel = "'525522222222";
  ["2027-01-04", "2027-01-11", "2027-01-18"].forEach(function (d, i) { h.appendRow([new Date(), "puerta:x" + i + ":" + d, tel, "Carla", "es", "kids", "wamid.V" + i, "aceptado", ""]); });
  CUENTOS(1).slice(0, -1).forEach(function (x) { h.appendRow([new Date(), x[0], tel, "Carla", "es", "kids", "wamid.W" + x[0], "aceptado", ""]); });
  E.ctx.waEnviarLunes(); const c = cargasDe(cuerpos(E).filter(function (x) { return x.to === "525522222222"; })[0]).map(function (x) { return x.split("|"); });
  assert.strictEqual(c[0][4], CUENTOS(1).slice(-1)[0][0], "solo quedaba uno, de la reserva"); c.forEach(function (x) { assert.strictEqual(x[5], "4"); assert.strictEqual(x[6], "k"); });
});

prueba("la puerta apagada, sin aprobar, sin su archivo o sin su dibujo: el lunes no se rompe", function () {
  [[{ props: Object.assign({}, PROPS_PU, { WA_PUERTAS: "" }) }], [{ enMeta: APROBADAS.filter(function (x) { return !/puerta/.test(x[0]); }) }], [{ puertas: null }], [{ enMeta: "sin red" }],
    [{ puertas: Object.assign({}, DE_HOY, { puertas: { clima: { pregunta: "¿Qué clima traes?", toques: ["☀️ Sol", "Aire", "Nube"], ecos: [] } } }) }], [{ catalogo: [] }]].forEach(function (x, i) {
    const E = conPuertas(x[0]), r = E.ctx.waEnviarLunes();
    assert.strictEqual(r.conPuerta, 0, "caso " + i); assert.strictEqual(r.aceptados, 3, "caso " + i); assert.ok(plantillas(E).every(function (n) { return !/puerta/.test(n); }), "caso " + i);
  });
  const F = conPuertas({ sinDibujo: true }), f = F.ctx.waEnviarLunes(); assert.deepStrictEqual([f.conPuerta, f.aceptados], [0, 3]); assert.ok(plantillas(F).every(function (n) { return !/puerta/.test(n); }), "sin su dibujo, el libro de la semana");
  const G = conPuertas({ sinDibujo: true, ogFalta: "libro-de-prueba" }); assert.strictEqual(G.ctx.waEnviarLunes().ok, false); assert.strictEqual(mensajes(G).length, 0, "sin ninguna imagen no sale nada");
});

prueba("si Meta pausó la puerta a media mañana, a esa persona le llega el libro de la semana", function () {
  const E = conPuertas({ meta: function (b, n) { return /puerta/.test(b.template.name) ? { code: 400, body: { error: { code: 132015, message: "paused" } } } : { code: 200, body: { messages: [{ id: "wamid.T" + n }] } }; } });
  const r = E.ctx.waEnviarLunes(); assert.strictEqual(r.aceptados, 3); assert.strictEqual(r.errores, 0);
  const f = E.hojas["WA envíos"].filas.slice(1).filter(function (x) { return x[3] === "Ana"; }); assert.strictEqual(f.length, 1); assert.strictEqual(f[0][1], "libro-de-prueba");
});

prueba("cada lunes otra puerta, cada vuelta otro regalo, y nunca el mismo libro para la misma persona", function () {
  const E = conPuertas(), cfg = E.run("waConfig_()"), meta = {}; APROBADAS.forEach(function (x) { meta[x[0] + "|" + x[1]] = x[2]; });
  const cat = {}; CATALOGO.forEach(function (b) { cat[b._slug] = true; });
  const vistas = [], tuvo = {}; let anterior = "";
  for (let i = 0; i < 36; i++) {
    const lunes = new Date(Date.UTC(2026, 11, 28 + 7 * i, 12)).toISOString().slice(0, 10), t = E.ctx.puDelLunes_(PUERTAS_JSON, lunes, meta, cfg);
    assert.notStrictEqual(t.puerta, anterior, lunes); anterior = t.puerta; vistas.push(t.puerta + "+" + t.regalo);
    if (i < 12) { const s = E.ctx.puLibroPara_(PUERTAS_JSON, 1, "525511111111", lunes, tuvo, cat, []); assert.ok(!tuvo[s], "repitió " + s); tuvo[s] = true; }
  }
  assert.strictEqual(new Set(vistas.slice(0, 12).map(function (x) { return x.split("+")[0]; })).size, 12, "doce lunes, doce puertas");
  assert.ok(new Set(vistas).size >= 35, "casi nueve meses sin repetir la misma mezcla: " + new Set(vistas).size);
  assert.deepStrictEqual(vistas.slice(0, 4), ["como-llegas+frase", "clima+melodia", "cabeza+reto", "cancion+frase"]);
  assert.ok(!vistas.some(function (x) { return x === "cancion+melodia"; }), "«Una para bailar» con una melodía lenta desentona");
  const l = ["525511111111", "525522222222", "525533333333", "525544444444", "525555555555"].map(function (k) { return E.ctx.puLibroPara_(PUERTAS_JSON, 2, k, "2027-01-04", {}, cat, []); });
  assert.ok(new Set(l).size >= 3, "la misma respuesta no le da a todos el mismo libro: " + l.join(", "));
  assert.strictEqual(E.ctx.puLunes_(new Date("2027-01-05T18:00:00Z")), "2027-01-04"); assert.strictEqual(E.ctx.puLunes_(new Date("2027-01-10T18:00:00Z")), "2027-01-04"); assert.strictEqual(E.ctx.puLunes_(new Date("2027-01-11T18:00:00Z")), "2027-01-11");
});

prueba("lo que ya le llegó no se le repite, y el cuarto lunes lo dice la carga", function () {
  const E = conPuertas(); const h = E.ctx.waHoja_("WA envíos", E.run("WA_ENC_ENVIOS")), tel = "'525511111111";
  ["2027-01-04", "2027-01-11", "2027-01-18"].forEach(function (d, i) { h.appendRow([new Date(), "puerta:x" + i + ":" + d, tel, "Ana", "es", "adultos", "wamid.V" + i, "aceptado", ""]); });
  TODOS(1).slice(0, 11).forEach(function (x) { h.appendRow([new Date(), x[0], tel, "Ana", "es", "adultos", "wamid.W" + x[0], "aceptado", ""]); });
  E.ctx.waHoja_("WA eventos", E.run("WA_ENC_EVENTOS")).appendRow([new Date(), "puerta", "wamid.V0", tel, "2 · clima", PUERTAS_JSON.libros[2][0][0] + " · wamid.z"]);
  E.ctx.waEnviarLunes(); const c = cargasDe(cuerpos(E).filter(function (x) { return x.to === "525511111111"; })[0]).map(function (x) { return x.split("|"); });
  assert.strictEqual(c[0][4], TODOS(1)[11][0], "solo quedaba uno, de la reserva"); assert.notStrictEqual(c[1][4], PUERTAS_JSON.libros[2][0][0]); c.forEach(function (x) { assert.strictEqual(x[5], "4"); });
});

prueba("el saludo: por la hora y solo con un nombre que se entiende", function () {
  const s = function (hora, nombre) { return entorno({ hora: hora }).ctx.puSaludo_(nombre, new Date()); };
  assert.strictEqual(s(9, "Ana María López"), "Buenos días, Ana"); assert.strictEqual(s(13, "José"), "Buenas tardes, José"); assert.strictEqual(s(20, "Ñu"), "Buenas noches, Ñu"); assert.strictEqual(s(9, ""), "Buenos días"); assert.strictEqual(s(9, "5512345678"), "Buenos días");
  const i = function (nombre) { return entorno({ hora: 9 }).ctx.puSaludo_(nombre, new Date(), "en"); }; assert.deepStrictEqual([i("Bob Smith"), i(""), i("123")], ["Bob", "friend", "friend"]);
});

prueba("el toque: una respuesta por lunes, al segundo se le recuerda, al tercero nada; Meta repetido no cuenta", function () {
  const E = conPuertas(); let r = tocar(E); assert.deepStrictEqual(r, { ok: true, vez: 1, primero: "why-we-sleep" });
  r = tocar(E); assert.strictEqual(r.repetido, true);
  r = tocar(E, { toque: "wamid.t2", animo: "3", slug: "grit" }); assert.deepStrictEqual(r, { ok: true, vez: 2, primero: "why-we-sleep" });
  r = tocar(E, { toque: "wamid.t3" }); assert.strictEqual(r.vez, 3);
  assert.strictEqual(E.hojas["WA eventos"].filas.length, 4); assert.strictEqual(E.props.WA_CUENTA_DEL_MES, HOY_TXT.slice(0, 7) + "|2", "contó dos respuestas");
  assert.strictEqual(tocar(E, { wamid: "wamid.L2", toque: "wamid.t4" }).vez, 1, "otro lunes empieza de cero");
  [{ animo: "4" }, { puerta: "../x" }, { slug: "A B" }, { tel: "12" }].forEach(function (o) { assert.deepStrictEqual(tocar(E, Object.assign({ toque: "wamid.m" }, o)), { ok: false, error: "puerta" }); });
  assert.deepStrictEqual(tocar(conPuertas({ candado: true })), { ok: false, error: "" }); assert.strictEqual(tocar(E, { clave: "otra" }).error, "clave");
});

prueba("la Espiral: el camino de sus últimos cuatro lunes, del más viejo al de hoy, y si paga o no", function () {
  const filas = filasBase(); filas[1][14] = "SUBSCRIBED_MEMBER 2026-11-01"; const E = conPuertas({ filas: filas }), ev = E.ctx.waHoja_("WA eventos", E.run("WA_ENC_EVENTOS")), dias = function (n) { return new Date(Date.now() - n * 86400000); }, tel = "'5215511111111";
  [[40, "3 · mar", "rafa", "wamid.A"], [21, "1 · como-llegas", "why-we-sleep", "wamid.B"], [21, "3 · como-llegas", "grit", "wamid.B"], [14, "2 · cancion", "esencialismo", "wamid.C"], [7, "2 · cabeza", "goodbye-things", "wamid.D"]].forEach(function (x, i) { ev.appendRow([dias(x[0]), "puerta", x[3], tel, x[1], x[2] + " · wamid.q" + i]); });
  ev.appendRow([dias(7), "puerta", "wamid.D", "'525599999999", "1 · cabeza", "ganbatte · wamid.otro"]);
  const r = tocar(E, { wamid: "wamid.E", toque: "wamid.hoy", animo: "3", puerta: "clima", slug: "el-alquimista", cual: "4" });
  assert.deepStrictEqual(r.camino, [{ a: "1", p: "como-llegas", s: "why-we-sleep" }, { a: "2", p: "cancion", s: "esencialismo" }, { a: "2", p: "cabeza", s: "goodbye-things" }, { a: "3", p: "clima", s: "el-alquimista" }]);
  assert.strictEqual(r.miembro, true); assert.strictEqual(r.nombre, "Ana"); assert.strictEqual(E.props.WA_CUENTA_DEL_MES.split("|")[1], "3");
  const s = tocar(E, { wamid: "wamid.F", toque: "wamid.x", cual: "4", tel: "5533333333" }); assert.strictEqual(s.camino.length, 1); assert.strictEqual(s.miembro, false);
  assert.strictEqual(tocar(E, { wamid: "wamid.G", toque: "wamid.y", cual: "3" }).camino, undefined);
});

prueba("el tope del mes: un correo a las 700, otro a las 900 y ya no contesta; el mes que sigue empieza de cero", function () {
  const mes = HOY_TXT.slice(0, 7), E = conPuertas({ props: Object.assign({}, PROPS_PU, { WA_CUENTA_DEL_MES: mes + "|699" }) });
  assert.strictEqual(tocar(E).vez, 1); assert.strictEqual(E.correos.length, 1); assert.ok(/van 700/.test(E.correos[0].asunto));
  E.props.WA_CUENTA_DEL_MES = mes + "|899"; const c = E.ctx.waPuente_({ clave: PROPS_OK.WA_PUENTE_CLAVE, tipo: "cuenta", n: "2" }); assert.strictEqual(c.tope, true); assert.ok(/dejó de contestar/.test(E.correos[1].asunto)); assert.strictEqual(E.props.WA_CUENTA_DEL_MES, mes + "|901");
  assert.deepStrictEqual(tocar(E, { wamid: "wamid.L9", toque: "wamid.t9" }), { ok: true, tope: true }); assert.strictEqual(E.correos.length, 2);
  E.props.WA_CUENTA_DEL_MES = "2020-01|950"; assert.strictEqual(tocar(E, { wamid: "wamid.L9", toque: "wamid.t10" }).vez, 1); assert.strictEqual(E.props.WA_CUENTA_DEL_MES, mes + "|1");
});

prueba("el resumen de la noche dice cuántos contestaron y cómo llegaron", function () {
  const E = conPuertas(); E.ctx.waEnviarLunes(); const w = E.hojas["WA envíos"].filas.filter(function (f) { return f[3] === "Ana"; })[0][6];
  tocar(E, { wamid: w, toque: "wamid.a", animo: "2", slug: "esencialismo" }); tocar(E, { wamid: w, toque: "wamid.b", animo: "3" }); const r = E.ctx.waResumenDelLunes();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.puerta)), { salieron: 1, contestaron: 1, animos: { 1: 0, 2: 1, 3: 0 } });
  assert.ok(/Contestaron la pregunta: 1 de 1 \(con poca energía 0 · con la cabeza revuelta 1 · con ganas 0\)/.test(E.correos[E.correos.length - 1].texto));
});

prueba("nadie lleva la cuenta: el resumen avisa cuando quedan cuatro lunes con pregunta nueva, y dice cómo pedir más", function () {
  const E = conPuertas({ puertas: PUERTAS_JSON }), j = PUERTAS_JSON, lunes = function (n) { return new Date(Date.parse("2026-12-28T12:00:00Z") + n * 7 * 864e5).toISOString().slice(0, 10); };
  assert.deepStrictEqual([0, 6, 7, 10, 11, 12, 40].map(function (n) { return E.ctx.puQuedan_(j, lunes(n)); }), [11, 5, 4, 1, 0, 0, 0]);
  assert.strictEqual(E.ctx.puAviso_(lunes(0)), ""); assert.strictEqual(E.ctx.puAviso_(lunes(6)), ""); assert.ok(/^Quedan 4 lunes con pregunta nueva\. Para hacer/.test(E.ctx.puAviso_(lunes(7))));
  assert.ok(/^Queda un lunes/.test(E.ctx.puAviso_(lunes(10)))); assert.ok(/ya se acabaron/.test(E.ctx.puAviso_(lunes(11))));
  const mas = JSON.parse(JSON.stringify(j)); for (let i = 0; i < 12; i++) mas.puertas["nueva" + i] = j.puertas.mar;   // al sumar doce, siguen ellas y no se repite ninguna
  const meta = {}; Object.keys(mas.puertas).forEach(function (k) { meta[E.ctx.puNombre_(k) + "|es_MX"] = "APPROVED"; });
  assert.strictEqual(E.ctx.puQuedan_(mas, lunes(11)), 12); assert.strictEqual(E.ctx.puDelLunes_(mas, lunes(12), meta, { idioma: { es: "es_MX" } }).puerta, "nueva0"); assert.strictEqual(E.ctx.puDelLunes_(mas, lunes(23), meta, { idioma: { es: "es_MX" } }).puerta, "nueva11");
});

prueba("puEstado: dice cómo va cada puerta y las demás plantillas, sin mandar nada", function () {
  const E = conPuertas({ enMeta: [["triggui_puerta_clima", "es_MX", "APPROVED"], ["triggui_puerta_mar", "es_MX", "PENDING"], ["triggui_lunes_v2", "es_MX", "APPROVED"], ["triggui_libro_a_juntos", "es_MX", "REJECTED"]] }), r = E.ctx.puEstado();
  assert.strictEqual(r.puertas.clima, "APPROVED"); assert.strictEqual(r.puertas.mar, "PENDING"); assert.strictEqual(r.puertas.cafe, "no está en Meta"); assert.strictEqual(r.enIngles.clima, "no está en Meta"); assert.ok(/^la de siempre/.test(r.elQueSigueEnIngles)); assert.strictEqual(r.kids.clima, "no está en Meta"); assert.strictEqual(Object.keys(r.kidsEnIngles).length, 12); assert.ok(/^la de siempre/.test(r.elQueSigueEnKids) && /^la de siempre/.test(r.elQueSigueEnKidsEnIngles));
  const K = conPuertas({ enMeta: APROBADAS.concat(DE_KIDS("es_MX"), DE_KIDS("en_US")) }).ctx.puEstado(); assert.strictEqual(K.kids.clima, "APPROVED"); assert.strictEqual(K.kidsEnIngles.mar, "APPROVED"); assert.ok(!/^la de siempre/.test(K.elQueSigueEnKids), K.elQueSigueEnKids); assert.deepStrictEqual(Object.keys(K.lasDemas), ["APPROVED"]); assert.ok(!K.lasDemas.APPROVED.some(function (x) { return /puerta/.test(x); }));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.lasDemas)), { APPROVED: ["lunes_v2|es_MX"], REJECTED: ["libro_a_juntos|es_MX"] }); assert.strictEqual(mensajes(E).length, 0);
});

prueba("puPrender: se puede prender mientras Meta revisa y la pregunta entra sola cuando la aprueba; puApagar la quita, y el lunes sale como siempre", function () {
  const apagada = Object.assign({}, PROPS_PU, { WA_PUERTAS: "" }), sin = conPuertas({ props: apagada, enMeta: APROBADAS.map(function (x) { return /puerta/.test(x[0]) ? [x[0], x[1], "PENDING"] : x; }) }), r = sin.ctx.puPrender();
  assert.strictEqual(r.prendida, true); assert.strictEqual(r.esteLunes, "la de siempre (Meta no ha aprobado «clima»)"); assert.strictEqual(sin.ctx.waEnviarLunes().conPuerta, 0); assert.ok(plantillas(sin).every(function (n) { return !/puerta/.test(n); }));
  const nada = conPuertas({ props: apagada, puertas: null }); nada.ctx.puPrender(); assert.strictEqual(nada.ctx.puEstado().prendida, false, "sin su archivo no se prende");
  const E = conPuertas({ props: apagada }); assert.strictEqual(E.ctx.puEstado().prendida, false); assert.strictEqual(E.ctx.puPrender().prendida, true); assert.strictEqual(E.ctx.puEstado().esteLunes, "clima · melodia");
  assert.strictEqual(E.ctx.puApagar().prendida, false); assert.strictEqual(mensajes(E).length, 0); assert.strictEqual(E.ctx.waEnviarLunes().conPuerta, 0);
});

prueba("nunca pregunta otra cosa que la app: si Meta aprobó otras y no la de esa semana, sale el libro de la semana; y antes de empezar, ninguna", function () {
  const E = conPuertas({ enMeta: APROBADAS.map(function (x) { return x[0] === "triggui_puerta_clima" ? [x[0], x[1], "REJECTED"] : x; }) }), r = E.ctx.waEnviarLunes();
  assert.strictEqual(r.conPuerta, 0); assert.strictEqual(r.aceptados, 3); assert.ok(plantillas(E).every(function (n) { return !/puerta/.test(n); }));
  const cfg = E.run("waConfig_()"), todas = {}; APROBADAS.forEach(function (x) { todas[x[0] + "|" + x[1]] = x[2]; });
  assert.strictEqual(E.ctx.puDelLunes_(PUERTAS_JSON, "2026-12-21", todas, cfg), null, "la semana de antes, ninguna");
  const antes = conPuertas({ props: Object.assign({}, PROPS_PU, { WA_PRUEBA_TEL: "5215599999999" }), puertas: Object.assign({}, PUERTAS_JSON, { calendario: [{ lunes: "2099-01-05", puerta: "mar", regalo: "frase" }] }) }); assert.strictEqual(antes.ctx.waEnviarLunes().conPuerta, 0);
  const antesPrueba = antes.ctx.puProbarConmigo(); assert.ok(antesPrueba.ok, JSON.stringify(antesPrueba)); assert.ok(plantillas(antes).some(function (n) { return n === "triggui_puerta_mar"; }), "la prueba, antes de empezar, es la primera");
});

prueba("a revisión de Meta: cada puerta que falta, con su dibujo, su ejemplo y sin variables al principio ni al final; ninguna dos veces", function () {
  const altas = []; const E = conPuertas({ enMeta: [["triggui_puerta_clima", "es_MX", "APPROVED"]], alta: function (b) { altas.push(b); return { code: 200, body: { id: "t" + altas.length, status: "PENDING" } }; } });
  const r = E.ctx.puCrearPlantillas(); assert.strictEqual(r.length, 48); assert.strictEqual(altas.length, 47); assert.strictEqual(altas.filter(function (a) { return /^triggui_puerta_kids_/.test(a.name); }).length, 24, "las doce de Kids, en los dos idiomas"); assert.ok(!altas.some(function (a) { return a.name === "triggui_puerta_clima" && a.language === "es_MX"; })); assert.strictEqual(altas.filter(function (a) { return a.language === "en_US"; }).length, 24, "las doce en inglés, de adultos y de Kids");
  const cuerposVistos = {};
  altas.forEach(function (a) {
    const en = a.language === "en_US"; assert.strictEqual(a.category, "MARKETING"); assert.ok(en || a.language === "es_MX"); assert.ok(/^[a-z0-9_]{1,512}$/.test(a.name));
    const b = a.components.filter(function (x) { return x.type === "BODY"; })[0], p = a.components.filter(function (x) { return x.type === "FOOTER"; })[0], t = a.components.filter(function (x) { return x.type === "BUTTONS"; })[0].buttons;
    const kids = /^triggui_puerta_kids_/.test(a.name), abre = en ? "Hi, {{1}}! " + (kids ? "Ask it out loud:\n\n" : "") : "¡{{1}}! " + (kids ? "Pregúntalo en voz alta:\n\n" : ""), k = a.name.replace(/^triggui_puerta_(kids_)?/, "").replace(/_/g, "-"), suya = kids ? PUERTAS_JSON.puertas[k].kids : PUERTAS_JSON.puertas[k];
    const toca = kids ? (en ? "Tap one and see which story finds you." : "Toquen uno y miren qué cuento los encuentra.") : (en ? "Tap one and see which book finds you." : "Toca uno y mira qué libro te encuentra."), sale = en ? "Changes, a break or no more messages: write SETTINGS." : "Cambios, una pausa o ya no recibirlos: escribe AJUSTES.";
    assert.strictEqual(b.text, abre + (en ? suya.en : suya).pregunta + "\n\n" + toca + "\n\n" + sale); assert.deepStrictEqual(t.map(function (x) { return x.text; }), (en ? suya.en : suya).toques); assert.deepStrictEqual(b.example.body_text, [[en ? "Ana" : "Buenos días, Ana"]]);
    assert.strictEqual(p.text, kids ? (en ? "A story that opens a book" : "Un cuento que abre un libro") : (en ? "A signal to lift your mood" : "Una señal para mejorar tu ánimo"));
    assert.ok(!cuerposVistos[b.text]); cuerposVistos[b.text] = true; assert.ok(p.text.length <= 60); assert.strictEqual(t.length, 3); t.forEach(function (x) { assert.strictEqual(x.type, "QUICK_REPLY"); assert.ok(x.text.length <= 25); });
    assert.strictEqual(a.components[0].example.header_handle[0], "HANDLE1");
  });
  const dibujos = E.llamadas.filter(function (l) { return /\/lunes\//.test(l.url); }).map(function (l) { return l.url; }); assert.strictEqual(dibujos.filter(function (u) { return /\/lunes\/kids\/[a-z-]+\.jpg$/.test(u); }).length, 24, "cada una con su dibujo"); assert.strictEqual(dibujos.length, 47);
  const F = conPuertas({ enMeta: "sin red" }); assert.strictEqual(F.ctx.puCrearPlantillas().ok, false); assert.ok(!F.llamadas.some(function (l) { return /\/message_templates$/.test(l.url); }));
});

prueba("la prueba solo le llega a WA_PRUEBA_TEL, y la de la Espiral dice que es su cuarto lunes", function () {
  const E = conPuertas({ props: Object.assign({}, PROPS_PU, { WA_PRUEBA_TEL: "5512345678" }) }); assert.strictEqual(E.ctx.puProbarConmigo().ok, true); assert.strictEqual(E.ctx.puProbarMiEspiral().ok, true);
  const m = cuerpos(E); assert.deepStrictEqual(m.map(function (x) { return x.to; }), ["525512345678", "525512345678"]); assert.ok(/\|1$/.test(cargasDe(m[0])[0])); assert.ok(/\|4$/.test(cargasDe(m[1])[0])); assert.ok(!E.hojas["WA envíos"]);
  assert.strictEqual(entorno({ props: PROPS_PU }).ctx.puProbarConmigo().ok, false);
  assert.strictEqual(E.ctx.puProbarEnIngles().ok, false, "sin aprobar en inglés, no sale"); const I = conPuertas({ props: Object.assign({}, PROPS_PU, { WA_PRUEBA_TEL: "5512345678" }), enMeta: APROBADAS.concat(EN_INGLES) }); assert.ok(I.ctx.puProbarEnIngles().ok && I.ctx.puProbarMiEspiralEnIngles().ok); const w = cuerpos(I); assert.deepStrictEqual(w.map(function (x) { return x.to + " " + x.template.language.code; }), ["525512345678 en_US", "525512345678 en_US"]); assert.ok(/\|1\|en$/.test(cargasDe(w[0])[0]) && /\|4\|en$/.test(cargasDe(w[1])[0]));
  assert.strictEqual(E.ctx.puProbarKids().ok, false, "sin aprobar en Kids, no sale"); const K = conPuertas({ props: Object.assign({}, PROPS_PU, { WA_PRUEBA_TEL: "5512345678" }), enMeta: APROBADAS.concat(DE_KIDS("es_MX"), DE_KIDS("en_US")), catalogoKids: CATALOGO_KIDS });
  ["puProbarKids", "puProbarMiEspiralKids", "puProbarKidsEnIngles", "puProbarMiEspiralKidsEnIngles"].forEach(function (f) { assert.strictEqual(K.ctx[f]().ok, true, f); }); assert.deepStrictEqual(cuerpos(K).map(function (x) { return [x.to, x.template.name, x.template.language.code, cargasDe(x)[0].split("|").slice(5).join("|")].join(" "); }), ["525512345678 triggui_puerta_kids_clima es_MX 1|k", "525512345678 triggui_puerta_kids_clima es_MX 4|k", "525512345678 triggui_puerta_kids_clima en_US 1|en|k", "525512345678 triggui_puerta_kids_clima en_US 4|en|k"]);
});

prueba("la muestra del domingo: la pregunta del lunes que viene, solo al teléfono de prueba; apagada o sin aprobar, ninguna (y sale la del libro)", function () {
  const P = Object.assign({}, PROPS_PU, { WA_PRUEBA_TEL: "5512345678" }), dom = new Date("2027-01-04T01:05:00Z"), lun = new Date(dom.getTime() + 864e5);   // domingo 3 de enero, 19:05
  const E = conPuertas({ props: P, puertas: PUERTAS_JSON }); assert.strictEqual(E.ctx.puMuestra_(lun).ok, true); assert.deepStrictEqual(plantillas(E), ["triggui_puerta_clima"]); assert.deepStrictEqual(cuerpos(E).map(function (x) { return x.to; }), ["525512345678"]); assert.ok(!E.hojas["WA envíos"], "no se anota como envío");
  const antes = conPuertas({ props: P, puertas: PUERTAS_JSON }); assert.strictEqual(antes.ctx.puMuestra_(new Date("2026-12-29T01:05:00Z")).ok, true); assert.deepStrictEqual(plantillas(antes), ["triggui_puerta_como_llegas"], "el domingo 27, la del lunes 28");
  assert.strictEqual(E.ctx.puMuestra_(lun, true), null, "la de Kids, sin aprobar, ninguna"); const K = conPuertas({ props: P, puertas: PUERTAS_JSON, enMeta: APROBADAS.concat(DE_KIDS("es_MX")), catalogoKids: CATALOGO_KIDS }); assert.strictEqual(K.ctx.puMuestra_(lun, true).ok, true); assert.deepStrictEqual(plantillas(K), ["triggui_puerta_kids_clima"]);
  const off = conPuertas({ props: Object.assign({}, P, { WA_PUERTAS: "no" }), puertas: PUERTAS_JSON }); assert.strictEqual(off.ctx.puMuestra_(lun), null); assert.strictEqual(mensajes(off).length, 0);
  const sin = conPuertas({ props: P, puertas: PUERTAS_JSON, enMeta: APROBADAS.map(function (x) { return /puerta/.test(x[0]) ? [x[0], x[1], "PENDING"] : x; }) }); assert.strictEqual(sin.ctx.puMuestra_(lun), null); assert.strictEqual(mensajes(sin).length, 0);
});

prueba("la foto de un libro: el puente dice si quien la manda dirige Triggui, sin anotarlo ni decir su número (C1060)", function () {
  const C = "k".repeat(40), E = entorno({ props: Object.assign({}, PROPS_OK, { WA_PRUEBA_TEL: "55 1234 5678" }) }), pide = function (tel, k) { return JSON.parse(JSON.stringify(E.ctx.waPuente_({ clave: k || C, tipo: "director", tel: tel }))); };
  ["5215512345678", "525512345678", "5512345678"].forEach(function (t) { assert.deepStrictEqual(pide(t), { ok: true, es: true }, t); }); ["5215512345679", "", "1"].forEach(function (t) { assert.deepStrictEqual(pide(t), { ok: true, es: false }, t); });
  assert.strictEqual(pide("5215512345678", "mala").error, "clave"); assert.ok(JSON.stringify(E.hojas).indexOf("director") < 0, "no se anota");
  assert.strictEqual(entorno({ props: PROPS_OK }).ctx.waPuente_({ clave: C, tipo: "director", tel: "" }).es, false, "sin número de pruebas, nadie");
});

prueba("abre tu libro: el lugar que escogió se anota una vez, cuenta para el mes, y el resumen dice cuántos lo abrieron (C1059)", function () {
  const C = "k".repeat(40), E = conPuertas({ props: Object.assign({}, PROPS_PU, PROPS_OK) }), pide = function (x) { return JSON.parse(JSON.stringify(E.ctx.waPuente_(Object.assign({ clave: C, tipo: "hoja", tel: "5215511112222", wamid: "wamid.A", toque: "wamid.T1", hoja: 2, slug: "grit" }, x)))); };
  const antes = E.ctx.puCuenta_(0).ahora; assert.deepStrictEqual(pide({}), { ok: true, vez: 1 }); assert.deepStrictEqual(pide({}), { ok: true, repetido: true, vez: 1 }, "Meta repite el aviso"); assert.strictEqual(pide({ toque: "wamid.T2" }).repetido, true, "el mismo lugar otra vez"); assert.deepStrictEqual(pide({ toque: "wamid.T3", hoja: 4 }), { ok: true, vez: 2 }); assert.deepStrictEqual(pide({ tel: "5215533334444", toque: "wamid.T4" }), { ok: true, vez: 1 }, "otra persona");
  { const S = conPuertas({ props: Object.assign({}, PROPS_PU, PROPS_OK) }), sin = function (toque) { return JSON.parse(JSON.stringify(S.ctx.waPuente_({ clave: C, tipo: "hoja", tel: "5215511112222", wamid: "", toque: toque, hoja: 2, slug: "grit" }))); }; assert.strictEqual(sin("wamid.S1").vez, 1); assert.strictEqual(sin("wamid.S1").repetido, true); assert.strictEqual(sin("wamid.S2").repetido, undefined, "sin saber de qué mensaje viene, no se calla"); }
  assert.strictEqual(E.ctx.puCuenta_(0).ahora - antes, 3, "cuenta las que se contestaron"); ["5", "0", "x", ""].forEach(function (h) { assert.strictEqual(pide({ hoja: h, toque: "wamid.X" }).error, "hoja"); }); assert.strictEqual(pide({ slug: "../x", toque: "wamid.X" }).error, "hoja"); assert.strictEqual(pide({ tel: "" }).error, "hoja"); assert.strictEqual(pide({ clave: "mala" }).error, "clave");
  const filas = E.hojas["WA eventos"].filas || E.hojas["WA eventos"], mias = JSON.parse(JSON.stringify(filas)).filter(function (f) { return f && f[1] === "hoja"; }); assert.strictEqual(mias.length, 3); assert.ok(!/ánimo|cansancio|ganas/.test(JSON.stringify(mias)), "no se anota cómo venía");
  const r = E.ctx.puResumen_(mias, {}, 27); assert.strictEqual(r.abrieron, 2); assert.ok(/\nAbrieron su libro: 2 \(3 páginas\)$/.test(r.texto), r.texto); assert.ok(!/Abrieron/.test(E.ctx.puResumen_([], {}, 27).texto));
  const lleno = conPuertas({ props: Object.assign({}, PROPS_PU, PROPS_OK) }); lleno.ctx.puCuenta_(900); assert.strictEqual(lleno.ctx.waPuente_({ clave: C, tipo: "hoja", tel: "5215511112222", wamid: "wamid.A", toque: "wamid.T1", hoja: 1, slug: "grit" }).tope, true, "a las 900, se calla");
});

prueba("cómo va el lunes: cuenta sin nombres ni teléfonos, compara a los mismos minutos y no manda correo", function () {
  const E = entorno({ props: PROPS_OK }), D = E.ctx.Date || Date, a = function (dia, min) { return new D(new Date(dia + "T15:42:00Z").getTime() + min * 60000); };
  const env = [], ev = [], sale = function (dia, min, tel, w, cat, ed) { env.push([a(dia, min), ed || "puerta:llegas", "'" + tel, "Nombre Secreto", "es", cat || "adultos", w, "aceptado", "x"]); };
  sale("2026-12-21", 0, "5215500000001", "wamid.V1"); sale("2026-12-21", 0, "5215500000002", "wamid.V2"); sale("2026-12-21", 1, "5215500000003", "wamid.VB", "", "bienvenida");
  sale("2026-12-28", 0, "5215500000001", "wamid.H1"); sale("2026-12-28", 0, "5215500000002", "wamid.H2"); sale("2026-12-28", 0, "5215500000004", "wamid.H3", "kids"); sale("2026-12-28", 0, "5215500000005", "wamid.H4"); env.push([a("2026-12-28", 0), "x", "'5215500000006", "N", "es", "adultos", "", "error 131026", "x"]);
  const e = function (dia, min, tipo, w, tel, valor, det) { ev.push([a(dia, min), tipo, w, tel ? "'" + tel : "", valor, det || ""]); };
  e("2026-12-21", 5, "estado", "wamid.V1", "", "delivered"); e("2026-12-21", 6, "estado", "wamid.V1", "", "read"); e("2026-12-21", 300, "estado", "wamid.V2", "", "read"); e("2026-12-21", 400, "boton", "wamid.zz", "5215500000002", "tarjeta");
  e("2026-12-28", -90, "boton", "wamid.pp", "5215500000001", "tarjeta");   // una prueba de antes del envío
  e("2026-12-28", 1, "estado", "wamid.H1", "", "delivered"); e("2026-12-28", 9, "estado", "wamid.H1", "", "read"); e("2026-12-28", 10, "puerta", "wamid.H1", "5215500000001", "2 · llegas", "grit · wamid.t1"); e("2026-12-28", 12, "puerta", "wamid.H1", "5215500000001", "3 · llegas", "grit · wamid.t2");
  e("2026-12-28", 11, "hoja", "wamid.q1", "5215500000001", "página 1", "grit · t"); e("2026-12-28", 13, "hoja", "wamid.q1", "5215500000001", "página 2", "grit · t"); e("2026-12-28", 14, "boton", "wamid.q2", "5215500000001", "libro", "grit");
  e("2026-12-28", 2, "estado", "wamid.H2", "", "failed", "131049 · límite"); e("2026-12-28", 30, "puerta", "wamid.H3", "5215500000004", "1 · llegas", "luna · t"); e("2026-12-28", 3, "estado", "wamid.H4", "", "delivered"); e("2026-12-28", 40, "baja", "", "5215500000005", "BAJA"); e("2026-12-28", 41, "baja", "", "5215599999999", "BAJA");
  const r = JSON.parse(JSON.stringify(E.ctx.waLunes_(env, ev, a("2026-12-28", 120), function (f, forma) { return forma === "H" ? String(f.getUTCHours() - 6) : forma === "H:mm" ? (f.getUTCHours() - 6) + ":" + String(f.getUTCMinutes()).padStart(2, "0") : f.toISOString().slice(0, 10); })));
  assert.deepStrictEqual(r.map(function (x) { return [x.dia, x.hora, x.minutos]; }), [["2026-12-21", "9:42", 120], ["2026-12-28", "9:42", 120]]);
  const hoy = r[1].va; assert.deepStrictEqual(hoy.todos, { salieron: 4, llegaron: 3, leyeron: 1, vieron: 2, fallaron: 1, contestaron: 2, abrieron: 1 }, "quien contesta sin aviso de leído, lo vio");
  assert.deepStrictEqual(hoy.nuevos, { salieron: 2, llegaron: 2, leyeron: 0, vieron: 1, fallaron: 0, contestaron: 1, abrieron: 0 }); assert.strictEqual(hoy.kids.contestaron, 1);
  assert.deepStrictEqual([hoy.animos, hoy.aLaMitad, hoy.paginas, hoy.botones, hoy.porque, hoy.leyeronPorHora, hoy.bajas, r[1].total], [{ 1: 1, 2: 1 }, 10, 2, { libro: 1 }, { 131049: 1 }, { 9: 1 }, 1, undefined], "cuenta su primer toque; la prueba de la mañana y la baja de quien no estaba, no");
  assert.deepStrictEqual([r[0].va.todos.leyeron, r[0].total.todos.leyeron, r[0].total.botones.tarjeta, r[0].va.todos.salieron], [1, 2, 1, 2], "el lunes pasado, a los mismos minutos y completo; la bienvenida no cuenta");
  assert.ok(!/Secreto|55000000|wamid/.test(JSON.stringify(r)), "ni nombres ni teléfonos"); assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.waLunes_([], [], new Date(), function () { return ""; }))), []);
  e("2026-12-21", 3, "estado", "wamid.V2", "", "failed", "131026 · no"); const g = JSON.parse(JSON.stringify(E.ctx.waGente_(env, ev.concat([[a("2026-12-28", 2), "estado", "wamid.H2", "", "failed", "131026 · no"]]), function (f) { return f.toISOString().slice(0, 10); })));
  assert.deepStrictEqual(g, { porLunes: { 1: { personas: 2, sinSenal: 1 }, 2: { personas: 2, sinSenal: 0 } }, numeroSinWhatsApp: 1 }, "quien leyó o tocó alguna vez da señal; el número sin WhatsApp, dos lunes"); assert.ok(!/55000000|wamid/.test(JSON.stringify(g)));
  E.ctx.waEnviarLunes(); const antes = E.correos.length, hoyR = JSON.parse(JSON.stringify(E.ctx.waComoVa())); assert.strictEqual(E.correos.length, antes, "no manda correo"); assert.strictEqual(hoyR[0].va.todos.salieron, 3);
});

prueba("quien apenas empieza sabe quién le escribe: sus dos primeros lunes, mientras no toque nada; a los demás, la pregunta sola", function () {
  const tel = "525511111111", saluda = function (envios, eventos) { const E = conPuertas(), D = function (dias) { return new Date(Date.now() - dias * 864e5); };
    const he = E.ctx.waHoja_("WA envíos", ["Fecha", "Edición", "Teléfono", "Nombre", "Idioma", "Catálogo", "wamid", "Resultado", "Detalle"]), hv = E.ctx.waHoja_("WA eventos", ["Fecha", "Tipo", "wamid", "Teléfono", "Valor", "Detalle"]);
    envios.forEach(function (x) { he.appendRow([D(x[0]), x[1], "'" + tel, "Ana", "es", "adultos", "wamid.p" + x[0], x[2] || "aceptado", x[3] || ""]); }); eventos.forEach(function (x) { hv.appendRow([D(x[0]), x[1], "wamid.q", "'" + tel, "1 · clima", "grit · wamid.t"]); });
    E.ctx.waEnviarLunes(); return cuerpos(E).filter(function (x) { return x.to === tel; })[0].template.components[1].parameters[0].text; };
  const sola = "Buenos días, Ana", dice = sola + "! Soy Triggui: ¡cada lunes, un libro para ti";
  assert.strictEqual(saluda([], []), dice, "nunca le ha llegado nada"); assert.strictEqual(saluda([[7, "puerta:como-llegas:2026-12-28"]], []), dice, "le llegó uno y no tocó nada"); assert.strictEqual(saluda([[7, "puerta:como-llegas:2026-12-28", "error 131049"]], []), dice, "el que no salió no cuenta");
  assert.strictEqual(saluda([[14, "principios"], [7, "juntos"]], []), sola, "su tercer lunes"); assert.strictEqual(saluda([[7, "puerta:como-llegas:2026-12-28"]], [[7, "puerta"]]), sola, "ya contestó una"); assert.strictEqual(saluda([[7, "juntos"]], [[6, "boton"]]), sola, "ya tocó un botón"); assert.strictEqual(saluda([[3, "bienvenida", "aceptado", "grit"]], []), sola, "ya tuvo su bienvenida"); assert.strictEqual(saluda([[3, "prueba", "aceptado", "grit"]], []), sola, "ya tuvo el mensaje de su prueba");
  const E = conPuertas(), P = E.ctx, abre = vm.runInContext("PU_ABRE", P), se = vm.runInContext("PU_SE_PRESENTA", P); ["es", "en", "kids_es", "kids_en"].forEach(function (v) { const en = /en$/.test(v), todo = abre[v].replace("{{1}}", (en ? "Ana" : sola) + "! " + se[v]); assert.ok(!/\n|  /.test(se[v]) && !/[—–]|!!|¡¡/.test(todo), todo); assert.strictEqual((todo.match(/¡/g) || []).length, en ? 0 : (todo.match(/!/g) || []).length, "cada ¡ con su !: " + todo); assert.ok(todo.split("\n")[0].length <= 102, "tres renglones de 34 letras: " + todo); });
  Object.keys(PUERTAS_JSON.puertas).forEach(function (k) { const todo = abre.es.replace("{{1}}", dice) + PUERTAS_JSON.puertas[k].pregunta; assert.ok(todo.length <= 102, "la pregunta cabe antes de «Leer más»: " + todo.length + " · " + todo); });
  assert.strictEqual(abre.es.replace("{{1}}", dice) + "¿Cómo llegas hoy?", "¡Buenos días, Ana! Soy Triggui: ¡cada lunes, un libro para ti! ¿Cómo llegas hoy?");
});

prueba("el resumen dice cuántos lunes lleva sin llegarle a un número que no tiene WhatsApp", function () {
  const E = entorno({ props: PROPS_OK }), D = function (dias) { return new Date(Date.now() - dias * 864e5); }, he = E.ctx.waHoja_("WA envíos", ["Fecha", "Edición", "Teléfono", "Nombre", "Idioma", "Catálogo", "wamid", "Resultado", "Detalle"]), hv = E.ctx.waHoja_("WA eventos", ["Fecha", "Tipo", "wamid", "Teléfono", "Valor", "Detalle"]);
  he.appendRow([D(7), "juntos", "'525511111111", "Ana", "es", "adultos", "wamid.V1", "aceptado", ""]); hv.appendRow([D(7), "estado", "wamid.V1", "", "failed", "131026 · no"]);
  E.ctx.waEnviarLunes(); const w = E.hojas["WA envíos"].filas.filter(function (f) { return /^wamid\.T/.test(String(f[6])); }).reduce(function (o, f) { o[String(f[2]).replace(/\D/g, "")] = f[6]; return o; }, {});
  E.ctx.waPuente_({ clave: PROPS_OK.WA_PUENTE_CLAVE, tipo: "estado", wamid: w["525511111111"], estado: "failed", codigo: "131026" }); E.ctx.waPuente_({ clave: PROPS_OK.WA_PUENTE_CLAVE, tipo: "estado", wamid: w["14165550101"], estado: "failed", codigo: "131026" });
  E.ctx.waResumenDelLunes(); const x = E.correos[E.correos.length - 1].texto; assert.strictEqual((x.match(/ese número no tiene WhatsApp/g) || []).length, 2); assert.strictEqual((x.match(/\(van 2 lunes: corrige su celular en la hoja o bórralo de la columna D\)/g) || []).length, 1, x);
});

const ENC_E = ["Fecha", "Edición", "Teléfono", "Nombre", "Idioma", "Catálogo", "wamid", "Resultado", "Detalle"], ENC_V = ["Fecha", "Tipo", "wamid", "Teléfono", "Valor", "Detalle"];
/* historia: [[hace cuántos días, edición, estado de Meta]]; señales: [[hace cuántos días, tipo, valor]]. Regresa el mensaje de Ana de hoy (null si no salió) y el entorno. */
const conHistoria = function (historia, senales, o) {
  const tel = "525511111111", E = conPuertas(Object.assign({ enMeta: APROBADAS.concat(EN_INGLES) }, o || {})), D = function (d) { return new Date(Date.now() - d * 864e5); }, he = E.ctx.waHoja_("WA envíos", ENC_E), hv = E.ctx.waHoja_("WA eventos", ENC_V);
  historia.forEach(function (x, i) { const w = "wamid.a" + i; he.appendRow([D(x[0]), x[1], "'" + tel, "Ana", "es", "adultos", w, "aceptado", "x"]); if (x[2]) hv.appendRow([D(x[0] - .01), "estado", w, "", x[2], x[2] === "failed" ? "131049 · tope" : ""]); if (x[2] === "read") hv.appendRow([D(x[0] - .02), "estado", w, "", "delivered", ""]); });
  (senales || []).forEach(function (x) { hv.appendRow([D(x[0]), x[1], "wamid.s", "'" + tel, x[2] || "", ""]); });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes())), m = cuerpos(E).filter(function (x) { return x.to === tel; })[0] || null; return { E: E, r: r, m: m, que: m ? m.template.name : null };
};
const lunes = function (dias, estado) { return dias.map(function (d) { return [d, "puerta:x:" + d, estado === undefined ? "delivered" : estado]; }); };
prueba("el ritmo de cada quien: tras cuatro lunes entregados sin una señal, uno al mes; tras tres de esos, descanso; al tocar algo, cada lunes otra vez", function () {
  const x = conHistoria(lunes([28, 21, 14, 7])), q = "triggui_puerta_clima", sale = function (h, s, o) { return conHistoria(h, s, o).que; };
  assert.strictEqual(x.m, null, "ya van cuatro: hoy no"); assert.deepStrictEqual([x.r.descansan, x.r.personas, x.r.aceptados], [1, 2, 2]);
  assert.strictEqual(sale(lunes([21, 14, 7])), q, "con tres, cada lunes"); assert.strictEqual(sale(lunes([35, 28, 21, 14])), null, "a las dos semanas, no"); assert.strictEqual(sale(lunes([42, 35, 28, 21])), null, "a las tres, tampoco"); assert.strictEqual(sale(lunes([49, 42, 35, 28])), q, "a las cuatro semanas, sí");
  assert.strictEqual(sale(lunes([47, 40, 33, 26])), q, "si el último salió en la continuación del miércoles, también"); assert.strictEqual(sale(lunes([77, 70, 63, 56, 28])), q, "uno al mes: el segundo"); assert.strictEqual(sale(lunes([77, 70, 63, 56, 28, 21])), null);
  const siete = lunes([140, 133, 126, 119, 91, 63, 35]); assert.strictEqual(sale(siete), null, "siete sin una señal: descansa, aunque ya pasó el mes"); assert.strictEqual(sale(siete.slice(1)), q, "con seis, todavía le llega el del mes");
  assert.strictEqual(sale(siete, [[2, "boton", "tarjeta"]]), q, "tocó algo: cada lunes otra vez"); [["puerta", "1"], ["hoja", "página 1"], ["ajustes", "lunes"], ["pausa", "pausa"], ["volver", "lunes"], ["perfil", "adultos"]].forEach(function (s) { assert.strictEqual(sale(lunes([28, 21, 14, 7]), [[5, s[0], s[1]]]), q, s[0] + " es señal"); });
  assert.strictEqual(sale(lunes([28, 21, 14]).concat(lunes([7], "read"))), q, "leyó el último"); assert.strictEqual(sale(lunes([35], "read").concat(lunes([28, 21, 14, 7]))), null, "leyó hace cinco y ya no");
  assert.strictEqual(sale(lunes([28, 21, 14]).concat(lunes([7], "failed"))), q, "el que Meta frenó no cuenta"); assert.strictEqual(sale(lunes([28, 21, 14, 7], "")), q, "lo que no consta que llegó, tampoco"); assert.strictEqual(sale([]), q, "quien apenas llega");
  const c = entorno({ props: PROPS_OK }).ctx; assert.strictEqual(c.puHoyNo_({ miembro: true }, { ignorados: 30, ultimo: Date.now() }, new Date()), "", "a quien paga no le cambia nada"); assert.strictEqual(c.puHoyNo_({}, undefined, new Date()), "");
  const T = conHistoria(lunes([28, 21, 14, 7]), [], { props: Object.assign({}, PROPS_PU, { WA_TOPE: "2" }) }); assert.deepStrictEqual([T.r.aceptados, T.r.fueraDelTope], [2, 0], "quien hoy descansa no ocupa lugar en el tope");
  assert.strictEqual(conHistoria(lunes([28, 21, 14, 7]), [], { props: PROPS_OK }).m, null, "también cuando el lunes sale con el libro de la semana, sin pregunta");
});
prueba("Triggui ofrece y suelta: a quien le toca uno al mes le llega lo mismo que a todos, sin preguntarle si sigue ni decirle qué pasa si no contesta; a Badir sí le llega quiénes son", function () {
  const x = conHistoria(lunes([49, 42, 35, 28])); assert.deepStrictEqual(x.m.template.components.filter(function (c) { return c.type === "body"; }), [{ type: "body", parameters: [{ type: "text", text: "Buenos días, Ana" }] }]); assert.ok(cargasDe(x.m).every(function (c) { return /^tp1\|/.test(c); }), "los tres botones de la pregunta");
  const y = conHistoria(lunes([28, 21, 14, 7])).E.correos[0].texto; assert.ok(/Salieron: 2 de 2\n/.test(y) && /Hoy no les tocaba: 1\. Llevan 4 lunes o más sin dar señal y les llega uno al mes; en cuanto tocan algo, vuelven a cada lunes\.\n  · Ana[^\n]* \(termina en 1111\)\n/.test(y), y);
  const z = conHistoria(lunes([140, 133, 126, 119, 91, 63, 35])).E.correos[0].texto; assert.ok(/  · Ana[^\n]* \(termina en 1111\): ya son 7 o más; descansa hasta que toque algo\n/.test(z), z);
  const PRESION = /\bsi no (me |nos )?(contest|respond|toc|elig|abr)|\bdejo de escribir|\bif you don'?t (answer|reply|respond|tap)/i, c = entorno({ props: PROPS_OK }).ctx; Object.keys(PUERTAS_JSON.puertas).forEach(function (k) { assert.ok(!PRESION.test(JSON.stringify(PUERTAS_JSON.puertas[k])), k); });
  assert.strictEqual(typeof c.puCrearSigues, "undefined", "no hay plantilla que pregunte si se sigue escribiendo");
});
prueba("si a nadie le toca, no sale nada y lo dice", function () {
  const E = conPuertas({ enMeta: APROBADAS.concat(EN_INGLES) }); E.ctx.puHoyNo_ = function () { return "al mes"; }; const r = E.ctx.waEnviarLunes(); assert.strictEqual(cuerpos(E).length, 0); assert.ok(/Hoy no le toca a nadie: los \d+ que tienen «sí» llevan 4 lunes o más sin dar señal y van en uno al mes\./.test(JSON.stringify(r) + JSON.stringify(E.correos)), JSON.stringify(r));
});

/* ─────────────── 📖 «Te abrí un libro» (C1090, 28 de diciembre de 2026) ─────────────── */

const FS = require("fs"), RUTA = require("path").join(__dirname, "..", "..", "public"), LISTA = JSON.parse(FS.readFileSync(RUTA + "/lunes/paginas.json", "utf8")), FICHAS = Object.assign({}, JSON.parse(FS.readFileSync(RUTA + "/paginas.json", "utf8")).libros, JSON.parse(FS.readFileSync(RUTA + "/paginas-kids.json", "utf8")).libros);
const PA_TODAS = ["triggui_pagina", "triggui_pagina_hola", "triggui_bienvenida_pagina", "triggui_prueba_pagina"].reduce(function (l, n) { return l.concat([[n, "es_MX"], [n, "en_US"], [n + "_kids", "es_MX"], [n + "_kids", "en_US"]]); }, []).map(function (x) { return x.concat("APPROVED"); });
const PROPS_PA = Object.assign({}, PROPS_PU, { WA_PAGINA: "Sí" });
const conPaginas = function (o) { return conPuertas(Object.assign({ props: PROPS_PA, enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS), lista: LISTA, fichas: FICHAS }, o || {})); };
const LIGA_PA = /^(kids\/)?\?libro=([a-z0-9-]{1,90})&hoja=2&de=whatsapp&lang=(es|en)&utm_source=whatsapp&utm_medium=sala&utm_content=(pagina|bienvenida|prueba)(?:&m=([a-z0-9]{16}))?$/;
const suLiga = function (m) { const b = m.template.components.filter(function (c) { return c.type === "button"; }); assert.strictEqual(b.length, 1, "un solo botón"); assert.deepStrictEqual([b[0].sub_type, b[0].index], ["url", "0"]); const x = LIGA_PA.exec(b[0].parameters[0].text); assert.ok(x, b[0].parameters[0].text); return { kids: !!x[1], libro: x[2], lang: x[3], uso: x[4], marca: x[5] || "" }; };

prueba("te abrí un libro: las treinta y ocho plantillas dicen lo que se le enseñó a Badir, cumplen las reglas de Meta y ninguna se repite", function () {
  const E = entorno({ props: EN_CUENTA, lista: LISTA }), l = JSON.parse(vm.runInContext("JSON.stringify(paDefiniciones_())", E.ctx)); assert.strictEqual(l.length, 38); const vistas = {}, de = function (uso, cat, idioma) { return l.filter(function (d) { return d.uso === uso && d.cat === cat && d.idioma === idioma; })[0]; };
  assert.deepStrictEqual([de("pagina", "adultos", "es"), de("pagina", "adultos", "en"), de("pagina", "kids", "es"), de("pagina", "kids", "en")].map(function (d) { return [d.nombre, d.cuerpo, d.toque, d.pie]; }), [["triggui_pagina", "Te abrí un libro.", "Pasa la página", "Cambios, una pausa o ya no recibirlos: escribe AJUSTES."], ["triggui_pagina", "I opened a book for you.", "Turn the page", "Changes, a break or no more messages: write SETTINGS."],
    ["triggui_pagina_kids", "Te abrí un cuento.", "Pasa la página", "Cambios, una pausa o ya no recibirlos: escribe AJUSTES."], ["triggui_pagina_kids", "I opened a story for you.", "Turn the page", "Changes, a break or no more messages: write SETTINGS."]]);
  assert.strictEqual(de("hola", "adultos", "es").cuerpo, "Soy Triggui. Cada lunes te abro un libro.");
  l.forEach(function (d) { const q = d.nombre + " " + d.idioma, n = (d.cuerpo.match(/\{\{\d\}\}/g) || []).length; assert.ok(/^triggui_[a-z0-9_]{1,60}$/.test(d.nombre) && d.cuerpo.length <= 1024 && [...d.pie].length <= 60 && [...d.toque].length <= 25 && !/\p{Extended_Pictographic}|[*_~{}]/u.test(d.pie + d.toque), q); assert.strictEqual(n, /^(bienvenida|sigue)$/.test(d.uso) ? 1 : 0, q); assert.ok(!/^\{\{|\}\}$/.test(d.cuerpo), q); assert.ok(!vistas[d.cuerpo + d.pie + d.boton], q + ": repetida"); vistas[d.cuerpo + d.pie + d.boton] = true; assert.ok([...d.boton].length <= 25 && !/\p{Extended_Pictographic}|[*_~{}]/u.test(d.boton) && !!d.boton === /video|melodia|espiral|ultimo/.test(d.uso), q + ": su segundo botón"); assert.ok(!/ — |\busted\b/.test(d.cuerpo) && /\?/.test(d.cuerpo) === (d.uso === "pregunta"), q + ": ni raya, ni usted, y solo pregunta la que es para eso"); if (d.idioma === "en") assert.ok(!/[¿¡áéíóúñ]/.test(d.cuerpo + d.pie + d.toque), q); });
  const r = JSON.parse(JSON.stringify(E.ctx.paCrearPlantillas())); assert.strictEqual(r.length, 38); assert.ok(r.every(function (x) { return x.http === 200 && x.estado === "PENDING" && !x.error; }), JSON.stringify(r)); const a = altasEnMeta(E); assert.strictEqual(a.length, 38); assert.strictEqual(E.llamadas.filter(function (x) { return /\/uploads\?/.test(x.url); }).length, 4, "una imagen por versión");
  assert.deepStrictEqual(a[0], { name: "triggui_pagina", language: "es_MX", category: "MARKETING", components: [{ type: "HEADER", format: "IMAGE", example: { header_handle: ["HANDLE1"] } }, { type: "BODY", text: "Te abrí un libro." }, { type: "FOOTER", text: "Cambios, una pausa o ya no recibirlos: escribe AJUSTES." },
    { type: "BUTTONS", buttons: [{ type: "URL", text: "Pasa la página", url: "https://app.triggui.com/{{1}}", example: ["https://app.triggui.com/?libro=" + LISTA.adultos[0] + "&hoja=2&de=whatsapp&lang=es&utm_source=whatsapp&utm_medium=sala&utm_content=pagina&m=0123456789abcdef"] }] }] });
  assert.deepStrictEqual(a.filter(function (d) { return d.components[1].example; }).map(function (d) { return d.name; }), ["triggui_bienvenida_pagina", "triggui_sigue", "triggui_bienvenida_pagina", "triggui_sigue", "triggui_bienvenida_pagina_kids", "triggui_sigue_kids", "triggui_bienvenida_pagina_kids", "triggui_sigue_kids"]);
  const F = entorno({ props: EN_CUENTA, lista: LISTA, enMeta: PA_TODAS.slice(0, 5) }); assert.strictEqual(JSON.parse(JSON.stringify(F.ctx.paCrearPlantillas())).filter(function (x) { return x.yaEstaba; }).length, 5); assert.strictEqual(altasEnMeta(F).length, 33, "no repite las que ya están");
  assert.ok(/No pude leer/.test(entorno({ props: EN_CUENTA }).ctx.paCrearPlantillas().aviso)); assert.ok(/Faltan WA_TOKEN/.test(entorno({ props: PROPS_OK, lista: LISTA }).ctx.paCrearPlantillas().aviso));
});
prueba("te abrí un libro: cada lunes, a cada quien uno distinto, ya abierto, con un solo botón que cae en la app; sin preguntar nada y sin decir cuál es; en la hoja queda qué libro y su marca", function () {
  const E = conPaginas(), r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes())), m = cuerpos(E); assert.deepStrictEqual([r.aceptados, r.conPagina, r.conPuerta], [3, 3, 0]); assert.strictEqual(m.length, 3);
  const [ana, bob, carla] = ["525511111111", "14165550101", "525522222222"].map(function (t) { return m.filter(function (x) { return x.to === t; })[0]; }), l = [ana, bob, carla].map(suLiga);
  assert.deepStrictEqual([ana, bob, carla].map(function (x) { return x.template.name + " " + x.template.language.code; }), ["triggui_pagina_hola es_MX", "triggui_pagina_hola en_US", "triggui_pagina_hola_kids es_MX"], "apenas empiezan: saben quién les escribe");
  assert.deepStrictEqual(l.map(function (x) { return [x.kids, x.lang, x.uso]; }), [[false, "es", "pagina"], [false, "en", "pagina"], [true, "es", "pagina"]]); assert.ok(LISTA.adultos.slice(0, 24).indexOf(l[0].libro) >= 0 && LISTA.adultos.slice(0, 24).indexOf(l[1].libro) >= 0 && LISTA.kids.slice(0, 24).indexOf(l[2].libro) >= 0);
  assert.deepStrictEqual([ana, bob, carla].map(function (x) { return x.template.components[0].parameters[0].image.link; }), ["https://triggui.com/api/hoja?b=" + l[0].libro + "&p=2&v=3", "https://triggui.com/api/hoja?b=" + l[1].libro + "&p=2&i=en&v=3", "https://triggui.com/api/hoja?b=" + l[2].libro + "&p=2&k=1&v=3"]);
  assert.ok(m.every(function (x) { return !x.template.components.some(function (c) { return c.type === "body"; }); }), "sin variables en el texto"); assert.strictEqual(new Set(l.map(function (x) { return x.marca; })).size, 3); assert.ok(l.every(function (x) { return x.marca.length === 16; }));
  const f = E.hojas["WA envíos"].getDataRange().getValues().slice(1); assert.deepStrictEqual(f.map(function (x) { return [x[1], x[7]]; }), f.map(function () { return ["pagina:" + LUNES, "aceptado"]; })); assert.deepStrictEqual(f.map(function (x) { return x[8]; }).sort(), [ana, bob, carla].map(function (x, i) { return x.template.name + " · " + l[i].libro + " · " + l[i].marca; }).sort());
  assert.ok(/«Pasa la página», 3/.test(E.correos[E.correos.length - 1].texto), E.correos[E.correos.length - 1].texto); const antes = mensajes(E).length; E.ctx.waEnviarLunes(); assert.strictEqual(mensajes(E).length, antes, "una por persona y por lunes, aunque se corra dos veces");
});
prueba("te abrí un libro: nunca dos veces el mismo libro, ni el de esta semana, que ya va en su correo; al tercer lunes, o si ya tocó algo, dice solo «Te abrí un libro.»; cuando los tuvo todos, sale la pregunta", function () {
  const c = conPaginas().ctx, tuvo = {}, vistos = []; for (let i = 0; i < LISTA.adultos.length; i++) { const s = c.paLibroPara_(LISTA.adultos, "525511111111", "2027-01-" + i, tuvo, ["rafa"]); if (!s) break; assert.ok(!tuvo[s] && s !== "rafa"); tuvo[s] = true; vistos.push(s); } assert.strictEqual(vistos.length, LISTA.adultos.length - 1); assert.strictEqual(c.paLibroPara_(LISTA.adultos, "525511111111", "2028-01-01", tuvo, ["rafa"]), "");
  const quienes = {}; for (let i = 0; i < 46; i++) quienes[c.paLibroPara_(LISTA.adultos, "5255" + (10000000 + i * 7919), "2027-01-04", {}, [])] = true; assert.ok(Object.keys(quienes).length >= 15, "entre 46 personas, " + Object.keys(quienes).length + " libros");
  const con = function (filas, eventos, o) { const E = conPaginas(o), he = E.ctx.waHoja_("WA envíos", E.run("WA_ENC_ENVIOS")), hv = E.ctx.waHoja_("WA eventos", E.run("WA_ENC_EVENTOS")); filas.forEach(function (x, i) { he.appendRow([new Date(Date.now() - (i + 1) * 7 * 864e5), x[0], "'525511111111", "Ana", "es", "adultos", "wamid.h" + i, "aceptado", x[1]]); }); (eventos || []).forEach(function (x) { hv.appendRow([new Date(Date.now() - 6 * 864e5), x, "wamid.h0", "'525511111111", "", ""]); }); E.ctx.waEnviarLunes(); return cuerpos(E).filter(function (x) { return x.to === "525511111111"; })[0]; };
  assert.strictEqual(con([["puerta:x:1", "x"]]).template.name, "triggui_pagina_hola"); assert.strictEqual(con([["puerta:x:1", "x"], ["puerta:x:2", "x"]]).template.name, "triggui_pagina"); assert.strictEqual(con([["puerta:x:1", "x"]], ["abrio"]).template.name, "triggui_pagina", "abrir un libro también es una señal"); assert.strictEqual(con([["bienvenida", "rafa · pagina · 0123456789abcdef"]]).template.name, "triggui_pagina", "ya tuvo su bienvenida");
  const casi = LISTA.adultos.filter(function (s) { return s !== "sapiens-de-animales-a-dioses"; }).map(function (s) { return ["pagina:2026-01-01", "triggui_pagina · " + s + " · 0123456789abcdef"]; }); assert.strictEqual(suLiga(con(casi, ["abrio"])).libro, "sapiens-de-animales-a-dioses", "el único que le falta"); assert.strictEqual(con(casi.concat([["pagina:2026-01-01", "triggui_pagina · sapiens-de-animales-a-dioses · 0123456789abcdef"]]), ["abrio"]).template.name, "triggui_puerta_clima", "ya los tuvo todos");
});
/* La sorpresa de la semana (C1094, 29 de diciembre de 2026) */
const PA_NUEVAS = [["triggui_pagina_video", "es_MX"], ["triggui_pagina_video", "en_US"]].concat(["triggui_pagina_melodia", "triggui_pagina_espiral"].reduce(function (l, n) { return l.concat([[n, "es_MX"], [n, "en_US"], [n + "_kids", "es_MX"], [n + "_kids", "en_US"]]); }, [])).map(function (x) { return x.concat("APPROVED"); });
prueba("la sorpresa de la semana: historia, video, melodía y Espiral, por el lunes; en Kids no hay video; la app y el WhatsApp cuentan igual", function () {
  const c = conPaginas().ctx, app = FS.readFileSync(RUTA + "/../scripts/libro/libro.js", "utf8"), suya = /function pieza\(d\) \{[^\n]*\n/.exec(app)[0], pieza = vm.runInNewContext("var FIJA = ''; " + suya + "; pieza"), dice = { historia: "pagina", video: "video", melodia: "melodia", espiral: "espiral" };
  assert.deepStrictEqual(["2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01", "2027-03-29"].map(function (d) { return c.paPieza_(d, false); }), ["espiral", "pagina", "video", "melodia", "espiral", "pagina", "pagina"]); assert.deepStrictEqual(["2027-01-11", "2027-01-18", "2027-01-25"].map(function (d) { return c.paPieza_(d, true); }), ["pagina", "melodia", "espiral"]);
  for (let i = 0; i < 160; i++) { const d = new Date(Date.UTC(2026, 11, 28 + i * 7)), t = d.toISOString().slice(0, 10); [0, 3, 6].forEach(function (mas) { assert.strictEqual(dice[pieza(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + mas, 12))], c.paPieza_(t, false), t + " +" + mas); }); }
});
prueba("la sorpresa de la semana: un botón más, y solo uno; su video y su melodía los manda el robot; la Espiral se abre; el del video sale de los que traen video; sin aprobar o sin libros, la de siempre; quien apenas empieza, su presentación", function () {
  const va = function (pieza, o, filas) { const E = conPaginas(Object.assign({ enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS, PA_NUEVAS) }, o || {})); E.ctx.paPieza_ = function (l, kids) { return kids && pieza === "video" ? "pagina" : pieza; }; const he = E.ctx.waHoja_("WA envíos", E.run("WA_ENC_ENVIOS")), hv = E.ctx.waHoja_("WA eventos", E.run("WA_ENC_EVENTOS"));
    ["525511111111", "14165550101", "525522222222"].forEach(function (t, i) { hv.appendRow([new Date(Date.now() - 6 * 864e5), "abrio", "wamid.h" + i, "'" + t, "", ""]); }); (filas || []).forEach(function (x, i) { he.appendRow([new Date(Date.now() - 7 * 864e5), "pagina:2026-01-01", "'525511111111", "Ana", "es", "adultos", "wamid.v" + i, "aceptado", "triggui_pagina_video · " + x + " · 0123456789abcdef"]); });
    E.ctx.waEnviarLunes(); const m = cuerpos(E); return ["525511111111", "14165550101", "525522222222"].map(function (t) { return m.filter(function (x) { return x.to === t; })[0].template; }); };
  const botones = function (t) { return t.components.filter(function (c) { return c.type === "button"; }); }, libro = function (t) { return LIGA_PA2.exec(botones(t)[0].parameters[0].text)[2]; }, LIGA_PA2 = /^(kids\/)?\?libro=([a-z0-9-]{1,90})&hoja=2&de=whatsapp&lang=(es|en)&utm_source=whatsapp&utm_medium=sala&utm_content=(pagina|video|melodia|espiral)&m=([a-z0-9]{16})$/;
  const v = va("video"); assert.deepStrictEqual(v.map(function (t) { return t.name + " " + t.language.code; }), ["triggui_pagina_video es_MX", "triggui_pagina_video en_US", "triggui_pagina_kids es_MX"]); assert.deepStrictEqual(v.slice(0, 2).map(function (t) { return [botones(t).map(function (b) { return b.sub_type + b.index; }), botones(t)[1].parameters]; }), [["es", v[0]], ["en", v[1]]].map(function (x) { return [["url0", "quick_reply1"], [{ type: "payload", payload: "tg1|video|a|" + libro(x[1]) + "|" + x[0] + "|0|0" }]]; })); assert.ok(LISTA.video.length >= 20 && v.slice(0, 2).every(function (t) { return LISTA.video.indexOf(libro(t)) >= 0; })); assert.strictEqual(botones(v[2]).length, 1);
  const m = va("melodia"); assert.deepStrictEqual(m.map(function (t) { return [t.name, botones(t)[1].parameters[0].payload]; }), [["triggui_pagina_melodia", "a", "es"], ["triggui_pagina_melodia", "a", "en"], ["triggui_pagina_melodia_kids", "k", "es"]].map(function (x, i) { return [x[0], "tg1|melodia|" + x[1] + "|" + libro(m[i]) + "|" + x[2] + "|0|0"]; }));
  assert.ok(LISTA.melodia.length >= 20 && LISTA.melodia_kids.length >= 20 && LISTA.melodia.indexOf(libro(m[0])) >= 0 && LISTA.melodia_kids.indexOf(libro(m[2])) >= 0, "de los que tienen su página de melodía"); LISTA.video.concat(LISTA.melodia).forEach(function (s) { assert.ok(FS.existsSync(RUTA + "/t/" + s + "/pieza/index.html"), s); });
  const e = va("espiral"); assert.deepStrictEqual(e.map(function (t) { return [t.name, botones(t).length]; }), [["triggui_pagina_espiral", 1], ["triggui_pagina_espiral", 1], ["triggui_pagina_espiral_kids", 1]], "la liga de la Espiral no cambia: no va en el envío");
  assert.deepStrictEqual(va("video", { enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS) }).map(function (t) { return t.name; }), ["triggui_pagina", "triggui_pagina", "triggui_pagina_kids"], "sin aprobar, la de siempre"); const ya = va("video", {}, LISTA.video)[0]; assert.strictEqual(ya.name, "triggui_pagina"); assert.ok(LISTA.video.indexOf(libro(ya)) < 0, "ya tuvo todos los del video"); assert.deepStrictEqual(va("video", { lista: { v: 1, adultos: LISTA.adultos, kids: LISTA.kids } }).map(function (t) { return t.name; }), ["triggui_pagina", "triggui_pagina", "triggui_pagina_kids"], "una lista de antes, sin videos");
  const N = conPaginas({ enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS, PA_NUEVAS) }); N.ctx.paPieza_ = function () { return "melodia"; }; N.ctx.waEnviarLunes(); assert.ok(plantillas(N).every(function (x) { return /_hola/.test(x); }), "quien apenas empieza, su presentación");
  const A = entorno({ props: EN_CUENTA, lista: LISTA }); A.ctx.paCrearPlantillas(); const a = altasEnMeta(A), de = function (n, l) { return a.filter(function (d) { return d.name === n && d.language === l; })[0].components; }; assert.deepStrictEqual(de("triggui_pagina_video", "es_MX")[3].buttons.map(function (b) { return [b.type, b.text]; }), [["URL", "Pasa la página"], ["QUICK_REPLY", "Su video"]]); assert.ok(de("triggui_pagina_video", "es_MX")[3].buttons[0].example[0].indexOf("libro=" + LISTA.video[0] + "&") > 0);
  assert.deepStrictEqual([de("triggui_pagina_espiral", "es_MX")[1].text, de("triggui_pagina_espiral", "es_MX")[3].buttons[1], de("triggui_pagina_espiral_kids", "en_US")[1].text, de("triggui_pagina_espiral_kids", "en_US")[3].buttons[1]], ["Te abrí un libro.\n\nCada libro que abres se queda en tu Espiral.", { type: "URL", text: "Mi Espiral", url: "https://app.triggui.com/espiral/?utm_source=whatsapp&utm_medium=sala&utm_content=espiral" }, "I opened a story for you.\n\nEvery story you open stays in your Spiral.", { type: "URL", text: "My Spiral", url: "https://app.triggui.com/espiral/?de=kids&utm_source=whatsapp&utm_medium=sala&utm_content=espiral" }]);
});
prueba("te abrí un libro: apagada, sin aprobar, sin su lista o sin su imagen sale la pregunta; si Meta la detiene a media mañana, también; el lunes no se rompe", function () {
  [[{ props: PROPS_PU }], [{ enMeta: APROBADAS.concat(EN_INGLES) }], [{ enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS.map(function (x) { return [x[0], x[1], "PENDING"]; })) }], [{ lista: null }], [{ lista: { adultos: ["uno"], kids: ["dos"] } }], [{ sinHoja: function () { return 302; } }], [{ sinHoja: function () { return 403; } }]].forEach(function (x, i) { const E = conPaginas(x[0]), r = E.ctx.waEnviarLunes(); assert.strictEqual(r.conPagina, 0, "caso " + i); assert.strictEqual(r.aceptados, 3, "caso " + i); assert.ok(plantillas(E).filter(function (n) { return /puerta_clima/.test(n); }).length >= 2, "caso " + i + ": " + plantillas(E)); });
  // Una imagen que tarda en contestar bien: insiste.
  let veces = 0; const L = conPaginas({ sinHoja: function () { return veces++ % 2 ? 200 : 403; } }); assert.strictEqual(L.ctx.waEnviarLunes().conPagina, 3);
  // Sin la de presentación, la de siempre; sin la de inglés, a quien lee en inglés le sale su pregunta.
  const S = conPaginas({ enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS.filter(function (x) { return !/hola/.test(x[0]) && x[1] === "es_MX"; })) }); S.ctx.waEnviarLunes(); assert.deepStrictEqual(plantillas(S).sort(), ["triggui_pagina", "triggui_pagina_kids", "triggui_puerta_clima"]);
  const P = conPaginas({ meta: function (c) { return /pagina/.test(c.template.name) ? { code: 400, body: { error: { code: 132015, message: "Template is paused" } } } : { code: 200, body: { messages: [{ id: "wamid.P" + Math.random() }] } }; } }), r = P.ctx.waEnviarLunes(); assert.strictEqual(r.aceptados, 3); assert.ok(P.hojas["WA envíos"].getDataRange().getValues().slice(1).filter(function (x) { return x[7] === "aceptado"; }).every(function (x) { return /^puerta:clima:|^cuento-de-prueba$/.test(x[1]); }));
});
prueba("te abrí un libro: la app avisa que un mensaje se abrió, con la marca de su liga; cuenta como señal, una sola vez, y una marca inventada no hace nada", function () {
  const E = conPaginas(); E.ctx.waEnviarLunes(); const m = cuerpos(E).filter(function (x) { return x.to === "525511111111"; })[0], x = suLiga(m), ev = function () { return E.hojas["WA eventos"] ? E.hojas["WA eventos"].getDataRange().getValues().slice(1).filter(function (f) { return f[1] === "abrio"; }) : []; };
  for (const mala of ["", null, "0123456789abcdef", "<x>", x.marca.toUpperCase(), x.marca + "x".repeat(20)]) { assert.strictEqual(E.ctx.paAbrio_(mala).ok, false, String(mala)); } assert.strictEqual(ev().length, 0);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.ctx.paAbrio_(x.marca))), { ok: true }); assert.strictEqual(E.ctx.paAbrio_(x.marca).repetido, true); assert.strictEqual(ev().length, 1); assert.deepStrictEqual(JSON.parse(JSON.stringify(ev()[0].slice(1).map(function (y) { return String(y).replace(/^'/, ""); }))), ["abrio", E.hojas["WA envíos"].getDataRange().getValues().slice(1).filter(function (f) { return /1111$/.test(f[2]); })[0][6], "525511111111", "página", x.libro]);
  const h = E.ctx.puHistoria_()["525511111111"] || E.ctx.puHistoria_()[Object.keys(E.ctx.puHistoria_())[0]]; assert.ok(h.toco && h.tuvo[x.libro] && h.ignorados === 0 && h.lunes === 1 && h.puertas === 0, JSON.stringify(h));
  const r = E.ctx.waResumenDelLunes(); assert.deepStrictEqual(JSON.parse(JSON.stringify(r.pagina)), { salieron: 3, abrieron: 1 }); assert.ok(/\n\nAbrieron su libro: 1 de 3\.\n/.test(E.correos[E.correos.length - 1].texto), E.correos[E.correos.length - 1].texto); assert.ok(!/Contestaron la pregunta/.test(E.correos[E.correos.length - 1].texto));
  const v = E.ctx.waComoVa().slice(-1)[0].va; assert.strictEqual(v.todos.abrieron, 1); assert.ok(!/5511111111|Ana/.test(JSON.stringify(v)), "sin nombres ni teléfonos");
});
prueba("te abrí un libro: la bienvenida de quien paga y el mensaje de la prueba llegan ya abiertos, con el libro de esta semana; si Meta no la aprueba o ese libro no tiene páginas, la de antes", function () {
  const P = Object.assign({}, EN_CUENTA, { WA_BIENVENIDA: "si" }), dos = [["triggui_prueba_v2", "es_MX", "APPROVED"], ["triggui_bienvenida_v2", "es_MX", "APPROVED"]], G = Object.assign({}, LIBRO_A, { _slug: "grit" }), M = Object.assign({}, KIDS_EN, { _slug: "matilda" }), pon = function (o) { return entorno(Object.assign({ props: P, enMeta: PA_TODAS.concat(dos), libroA: G, libroK: M, fichas: FICHAS, lista: LISTA }, o || {})); };
  const E = pon(); assert.strictEqual(E.ctx.waBienvenida_("525599997777", "es", "ana maría", "adultos").motivo, "mandada"); assert.strictEqual(E.ctx.waPrueba_("525599998888", "es", "Zoe", "adultos").motivo, "mandada"); assert.strictEqual(E.ctx.waBienvenida_("14165550101", "en", "", "kids").motivo, "mandada"); assert.strictEqual(E.ctx.waPrueba_("525599996666", "es", "Eva", "kids").motivo, "mandada");
  assert.deepStrictEqual(plantillas(E), ["triggui_bienvenida_pagina", "triggui_prueba_pagina", "triggui_bienvenida_pagina_kids", "triggui_prueba_pagina_kids"]); const m = cuerpos(E), l = m.map(suLiga); assert.deepStrictEqual(l.map(function (x) { return [x.libro, x.kids, x.lang, x.uso]; }), [["grit", false, "es", "bienvenida"], ["grit", false, "es", "prueba"], ["matilda", true, "en", "bienvenida"], ["matilda", true, "es", "prueba"]]);
  assert.deepStrictEqual(m.map(function (x) { const b = x.template.components.filter(function (c) { return c.type === "body"; })[0]; return b ? b.parameters[0].text : ""; }), ["Listo, Ana", "", "friend", ""]); assert.strictEqual(m[2].template.components[0].parameters[0].image.link, "https://triggui.com/api/hoja?b=matilda&p=2&i=en&k=1&v=3");
  assert.strictEqual(E.ctx.waBienvenida_("525599997777", "es", "Ana", "adultos").motivo, "ya_la_tenia"); assert.strictEqual(E.ctx.waPrueba_("525599997777", "es", "Ana", "adultos").motivo, "ya_la_tenia", "ya tiene ese libro"); assert.strictEqual(E.ctx.paAbrio_(l[0].marca).ok, true); assert.strictEqual(E.hojas["WA eventos"].getDataRange().getValues().slice(-1)[0][5], "grit");
  for (const o of [{ enMeta: dos }, { fichas: {} }, { fichas: null }, { sinHoja: function () { return 302; } }]) { const F = pon(o); F.ctx.waBienvenida_("525599997777", "es", "Ana", "adultos"); F.ctx.waPrueba_("525599998888", "es", "Zoe", "adultos"); assert.deepStrictEqual(plantillas(F), ["triggui_bienvenida_v2", "triggui_prueba_v2"], JSON.stringify(o)); }
});
prueba("te abrí un libro: la prueba y la muestra del domingo solo le llegan a WA_PRUEBA_TEL; se prende y se apaga; puEstado dice cómo van", function () {
  const P = Object.assign({}, PROPS_PA, { WA_PRUEBA_TEL: "5212220000000" }), E = conPaginas({ props: P }); ["paProbarConmigo", "paProbarPrimerLunes", "paProbarBienvenida", "paProbarPrueba", "paProbarEnIngles", "paProbarKids", "paProbarKidsEnIngles"].forEach(function (k) { assert.strictEqual(E.ctx[k]().ok, true, k); }); E.ctx.puMuestra_(new Date(), false); E.ctx.puMuestra_(new Date(), true);
  const m = cuerpos(E); assert.strictEqual(m.length, 9); assert.ok(m.every(function (x) { return x.to === E.ctx.waTel_("5212220000000"); })); assert.ok(m.every(function (x) { return !suLiga(x).marca; }), "sin marca: no se cuenta"); assert.deepStrictEqual(plantillas(E).slice(-2), ["triggui_pagina", "triggui_pagina_kids"]); assert.ok(!E.hojas["WA envíos"], "no se anota");
  const F = conPaginas({ props: Object.assign({}, P, { WA_PAGINA: "" }), enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS, PA_NUEVAS) }); assert.strictEqual(F.ctx.paMuestra_(false), null); F.ctx.puMuestra_(new Date(), false); assert.deepStrictEqual(plantillas(F), ["triggui_puerta_clima"], "apagada, la muestra es la pregunta"); const e = F.ctx.paPrender(); assert.strictEqual(e.pagina.prendida, true); assert.deepStrictEqual(JSON.parse(JSON.stringify(e.pagina.lista)), { adultos: LISTA.adultos.length, kids: LISTA.kids.length, conVideo: LISTA.video.length, conMelodia: LISTA.melodia.length, conMelodiaKids: LISTA.melodia_kids.length }); assert.strictEqual(Object.keys(e.pagina.plantillas).length, 38); assert.strictEqual(e.pagina.estaSemana, F.ctx.paPieza_(LUNES, false)); assert.ok(Object.keys(e.pagina.plantillas).every(function (k) { return e.pagina.plantillas[k] === (/^triggui_(lunes_si|ultimo_lunes|sigue)/.test(k) ? "no está en Meta" : "APPROVED"); })); assert.ok(!JSON.stringify(e.lasDemas).includes("pagina")); assert.strictEqual(F.ctx.paApagar().pagina.prendida, false);
  // La muestra del domingo enseña la sorpresa de la semana que empieza al día siguiente, y las de prueba también traen su botón
  const S = conPaginas({ props: P, enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS, PA_NUEVAS) }); ["paProbarVideo", "paProbarMelodia", "paProbarEspiral"].forEach(function (k) { assert.strictEqual(S.ctx[k]().ok, true, k); }); assert.deepStrictEqual(cuerpos(S).map(function (x) { return [x.template.name, x.template.components.filter(function (c) { return c.sub_type === "quick_reply"; }).map(function (c) { return c.parameters[0].payload.split("|").slice(0, 3).join("|"); }).join()]; }), [["triggui_pagina_video", "tg1|video|a"], ["triggui_pagina_melodia", "tg1|melodia|a"], ["triggui_pagina_espiral", ""]]); const lunesQueSigue = S.ctx.puLunes_(new Date(Date.now() + 864e5)); S.ctx.paMuestra_(false); S.ctx.paMuestra_(true); assert.deepStrictEqual(plantillas(S).slice(-2), [["", false], ["_kids", true]].map(function (x) { const u = S.ctx.paPieza_(lunesQueSigue, x[1]); return "triggui_pagina" + (u === "pagina" ? "" : "_" + u) + x[0]; }));
  const N = conPaginas({ props: P, enMeta: APROBADAS }); assert.ok(/Meta todavía no aprueba «triggui_pagina»/.test(N.ctx.paProbarConmigo().aviso)); assert.strictEqual(mensajes(N).length, 0);
});

/* ─────────────── ✋ Apuntarse con un toque, y cómo va cada quien (30 de diciembre de 2026) ─────────────── */

const PA_SI = ["triggui_lunes_si", "triggui_lunes_si_kids"].reduce(function (l, n) { return l.concat([[n, "es_MX", "APPROVED"], [n, "en_US", "APPROVED"]]); }, []);
const conSi = function (o) { return conPaginas(Object.assign({ enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS, PA_NUEVAS, PA_SI) }, o || {})); };
const EN = function (dias) { return new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10); }, HASTA = EN(28), CLAVE = "k".repeat(40);
const P_ = function (E, d) { return JSON.parse(JSON.stringify(E.ctx.waPuente_(Object.assign({ clave: CLAVE }, d)))); };
/** Una hoja con esta gente: [nombre, teléfono, estado, idioma, columna WhatsApp]. */
const gente = function (l) { return [ENC.slice()].concat(l.map(function (x) { return fila.apply(null, x); })); };
/** Lunes ya mandados: { tel, hace (días), plantilla, estado, eventos: [tipo…] }. */
const pasado = function (E, l) {
  const he = E.ctx.waHoja_("WA envíos", E.run("WA_ENC_ENVIOS")), hv = E.ctx.waHoja_("WA eventos", E.run("WA_ENC_EVENTOS"));
  l.forEach(function (x, i) { const w = "wamid.p" + i, t = Date.now() - x.hace * 864e5; he.appendRow([new Date(t), "pagina:x" + x.hace, "'" + x.tel, "N" + i, "es", "adultos", w, "aceptado", (x.plantilla || "triggui_pagina") + " · " + (x.libro || "libro-" + i) + " · 0123456789abcde" + (i % 10)]);
    (x.estado === undefined ? ["delivered"] : [].concat(x.estado)).filter(Boolean).forEach(function (s) { hv.appendRow([new Date(t + 6e4), "estado", w, "'" + x.tel, s.split(" ")[0], s.split(" ")[1] || ""]); }); (x.eventos || []).forEach(function (s) { const q = s.split("|"); hv.appendRow([new Date(t + 12e4), q[0], w, "'" + x.tel, q[1] || "", q[2] || ""]); }); });
};

prueba("apuntarse: la columna entiende «sí fijo» y «sí … hasta …»; cuando pasa ese día, termina; lo que no se entiende sigue sin contar", function () {
  const c = entorno().ctx, L = function (v) { return JSON.parse(JSON.stringify(c.waLeerPermiso_(v))); };
  assert.deepStrictEqual([L("sí fijo"), L("Sí, fijo"), L("sí kids fija 2026-12-30")], [{ si: true, baja: false, kids: false, fijo: true }, { si: true, baja: false, kids: false, fijo: true }, { si: true, baja: false, kids: true, fijo: true }]);
  assert.deepStrictEqual([L("sí " + HOY_TXT + " hasta " + HASTA), L("sí kids " + HOY_TXT + " hasta " + HOY_TXT)], [{ si: true, baja: false, kids: false, hasta: HASTA }, { si: true, baja: false, kids: true, hasta: HOY_TXT }], "el último día todavía le llega");
  assert.deepStrictEqual(L("sí 2026-01-01 hasta 2026-01-29"), { si: false, baja: false, kids: false, termino: true }); assert.strictEqual(L("sí hasta mañana").raro, true); assert.strictEqual(L("sí si no contesta, quitar").raro, true);
  assert.deepStrictEqual(L("pausa hasta " + EN(9) + " · antes: sí " + HOY_TXT + " hasta " + HASTA), { si: false, baja: false, kids: false, pausa: true, hasta: EN(9) }); assert.strictEqual(L("pausa hasta 2026-01-01 · antes: sí 2025-12-20 hasta " + HASTA).hasta, HASTA, "al acabar la pausa sigue como estaba");
});
prueba("apuntarse: primero quien paga, luego los fijos, luego quien dijo que sí; a quien tocó el botón le llega aunque haya dejado el correo, y cuando terminan sus 28 días ya no", function () {
  const E = entorno({ filas: gente([["Mano", "5510000001", "", "es", "sí"], ["Toco", "5510000002", "UNSUBSCRIBED 2026-10-01", "es", "sí " + HOY_TXT + " hasta " + HASTA], ["Fija", "5510000003", "", "es", "sí fijo"], ["Paga", "5510000004", "SUBSCRIBED_MEMBER 2026-12-01", "es", "sí 2026-12-01"], ["Prueba", "5510000005", "SUBSCRIBED_TRIAL 2026-12-20", "es", "sí " + HOY_TXT + " hasta " + HASTA], ["Ya", "5510000006", "", "es", "sí 2026-01-01 hasta 2026-01-29"], ["Dejó", "5510000007", "UNSUBSCRIBED 2026-10-01", "es", "sí"]]) }), L = JSON.parse(JSON.stringify(E.ctx.waPersonas_()));
  assert.deepStrictEqual(L.personas.map(function (p) { return p.nombre; }), ["Paga", "Fija", "Toco", "Prueba", "Mano"]); assert.deepStrictEqual([L.resumen.terminaron, L.resumen.unsub], [1, 1]);
});
prueba("apuntarse: la pregunta del lunes dice lo que se le enseñó a Badir, abre un libro y trae «Sí, cada lunes» y «No, gracias»; así la pide Meta y así se manda", function () {
  const E = conSi({ props: Object.assign({}, PROPS_PA, { WA_WABA_ID: "999", WA_APP_ID: "777" }), enMeta: PA_TODAS }), l = JSON.parse(vm.runInContext("JSON.stringify(paDefiniciones_())", E.ctx)).filter(function (d) { return d.uso === "pregunta"; });
  assert.deepStrictEqual(l.map(function (d) { return [d.nombre, d.cuerpo, d.toque, d.contesta.join(" / ")]; }), [["triggui_lunes_si", "Soy Triggui. Te abrí un libro.\n\n¿Quieres uno cada lunes? Los primeros 28 días son gratis.", "Pasa la página", "Sí, cada lunes / No, gracias"], ["triggui_lunes_si", "I'm Triggui. I opened a book for you.\n\nWould you like one every Monday? The first 28 days are free.", "Turn the page", "Yes, every Monday / No, thanks"],
    ["triggui_lunes_si_kids", "Soy Triggui Kids. Les abrí un cuento.\n\n¿Quieren uno cada lunes? Los primeros 28 días son gratis.", "Pasa la página", "Sí, cada lunes / No, gracias"], ["triggui_lunes_si_kids", "I'm Triggui Kids. I opened a story for you.\n\nWould you like one every Monday? The first 28 days are free.", "Turn the page", "Yes, every Monday / No, thanks"]]);
  l.forEach(function (d) { assert.ok(d.contesta.every(function (t) { return [...t].length <= 20 && !/\p{Extended_Pictographic}|[*_~{}]/u.test(t); }), "caben en un botón: " + d.contesta); assert.ok(!/contest|si no /i.test(d.cuerpo), "ni una condición (Badir, 28 de diciembre de 2026)"); });
  E.ctx.paCrearPlantillas(); const a = altasEnMeta(E).filter(function (d) { return /_lunes_si/.test(d.name); }); assert.strictEqual(a.length, 4); assert.deepStrictEqual(a[0].components[3].buttons.map(function (b) { return [b.type, b.text]; }), [["URL", "Pasa la página"], ["QUICK_REPLY", "Sí, cada lunes"], ["QUICK_REPLY", "No, gracias"]]);
  const F = conSi({ filas: gente([["Mano", "5510000001", "", "es", "sí"], ["Kid", "5510000002", "", "en", "sí kids"], ["Fija", "5510000003", "", "es", "sí fijo"], ["Paga", "5510000004", "SUBSCRIBED_MEMBER 2026-12-01", "es", "sí"], ["Toco", "5510000005", "", "es", "sí " + HOY_TXT + " hasta " + HASTA]]) }), r = JSON.parse(JSON.stringify(F.ctx.waEnviarLunes())), de = function (n) { return cuerpos(F).filter(function (x) { return x.to === "52551000000" + n; })[0].template; };
  assert.deepStrictEqual([r.aceptados, r.preguntamos, de(1).name, de(3).name, de(4).name, de(5).name], [5, 2, "triggui_lunes_si", "triggui_pagina_hola", "triggui_pagina_hola", "triggui_pagina_hola"]); assert.ok(/_si/.test(de(2).name));
  const b = de(1).components.filter(function (x) { return x.type === "button"; }); assert.deepStrictEqual(b.map(function (x) { return [x.sub_type, x.index]; }), [["url", "0"], ["quick_reply", "1"], ["quick_reply", "2"]]); assert.deepStrictEqual(b.slice(1).map(function (x) { return x.parameters[0].payload; }), ["tgs|si|a|es|l", "tgs|no|a|es|l"]); assert.ok(/&utm_content=pagina&m=[a-z0-9]{16}$/.test(b[0].parameters[0].text));
  assert.ok(/Se les preguntó si quieren uno cada lunes: 2\n/.test(F.correos.pop().texto));
});
prueba("apuntarse: se pregunta dos lunes; si en los dos no contesta ni abre su libro, ya no le llega y Badir se entera de quién es; si lo abrió, le sigue llegando; haberlo leído no alcanza; los que no le llegaron no cuentan", function () {
  const uno = function (l, col) { const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", col || "sí"], ["Bob", "5510000002", "", "es", "sí fijo"]]) }); pasado(E, l.map(function (x) { return Object.assign({ tel: "525511111111", plantilla: "triggui_lunes_si" }, x); })); E.ctx.waEnviarLunes(); const m = cuerpos(E).filter(function (x) { return x.to === "525511111111"; })[0]; return [m ? m.template.name : "", E]; };
  assert.strictEqual(uno([])[0], "triggui_lunes_si"); assert.strictEqual(uno([{ hace: 7 }])[0], "triggui_lunes_si"); const [n, E] = uno([{ hace: 7, estado: ["delivered", "read"] }, { hace: 14 }]); assert.strictEqual(n, ""); assert.ok(/Ya no les llega: 1\. Se les preguntó dos lunes si quieren uno cada semana, y no contestaron ni abrieron su libro\. Si quieres dejar a alguien, escribe «sí fijo» en su columna\.\n  · Ana \(termina en 1111\)\n/.test(E.correos.pop().texto));
  assert.ok(/^triggui_pagina/.test(uno([{ hace: 7 }, { hace: 14, eventos: ["abrio"] }])[0]), "abrió su libro: le interesa"); assert.strictEqual(uno([{ hace: 7 }, { hace: 14, estado: "" }])[0], "triggui_lunes_si", "la que no le llegó no se la contamos"); assert.ok(/^triggui_pagina/.test(uno([{ hace: 7 }, { hace: 14 }], "sí fijo")[0]), "los fijos, siempre");
});
prueba("apuntarse: a los fijos les llega cada lunes aunque nunca den señal; a los demás, después de cuatro, uno al mes", function () {
  const cinco = [7, 14, 21, 28, 35].map(function (d) { return { hace: d }; }), va = function (col) { const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", col], ["Bob", "5510000002", "", "es", "sí fijo"]]) }); pasado(E, cinco.map(function (x) { return Object.assign({ tel: "525511111111" }, x); })); E.ctx.waEnviarLunes(); return cuerpos(E).some(function (x) { return x.to === "525511111111"; }); };
  assert.deepStrictEqual([va("sí fijo"), va("sí " + HOY_TXT + " hasta " + HASTA)], [true, false]);
});
prueba("apuntarse: «Sí, cada lunes» deja 28 días en su columna y anota de dónde vino; quien paga, los fijos y quien ya había dicho que sí no cambian; quien se dio de baja puede volver; los 28 días no empiezan dos veces", function () {
  const E = conSi({ filas: gente([["Mano", "5510000001", "", "es", "sí"], ["Paga", "5510000002", "SUBSCRIBED_MEMBER 2026-12-01", "es", "sí 2026-12-01"], ["Fija", "5510000003", "", "es", "sí fijo"], ["Ya", "5510000004", "", "es", "sí 2026-01-01 hasta 2026-01-29"], ["Baja", "5510000005", "", "en", "baja 2026-12-01 · antes: sí"], ["Kid", "5510000006", "", "es", "sí kids"], ["Una", "5510000007", "SUBSCRIBED_TRIAL 2026-12-20", "es", "sí prueba 2026-12-20"]]) }), h = E.hojas["Triggui Emails Prueba"], si = function (n, o) { return P_(E, Object.assign({ tipo: "apunta", tel: "521551000000" + n, perfil: "adultos", lang: "es", de: "l", wamid: "wamid.s" + n }, o)); }, nuevo = "sí " + HOY_TXT + " hasta " + HASTA;
  assert.deepStrictEqual(si(1), { ok: true, hasta: HASTA, ya: false, nuevo: false, perfil: "adultos", lang: "es" }); assert.strictEqual(h.filas[1][16], nuevo); assert.deepStrictEqual([si(2).ya, si(2).hasta, h.filas[2][16], si(3).ya, h.filas[3][16]], [true, "", "sí 2026-12-01", true, "sí fijo"]);
  assert.deepStrictEqual(si(4), { ok: false, error: "ya_tuvo", lang: "es" }); assert.strictEqual(h.filas[4][16], "sí 2026-01-01 hasta 2026-01-29"); assert.deepStrictEqual([si(5).lang, h.filas[5][16]], ["en", nuevo]); assert.deepStrictEqual([si(6).perfil, h.filas[6][16]], ["kids", "sí kids " + HOY_TXT + " hasta " + HASTA]); si(7); assert.strictEqual(h.filas[7][16], nuevo);
  assert.strictEqual(si(1).repetido, true, "Meta repitió el aviso"); assert.strictEqual(si(1, { wamid: "wamid.otro" }).ya, true, "lo volvió a tocar: no gana días"); assert.strictEqual(h.filas.length, 8, "ni un renglón de más");
  const ev = E.hojas["WA eventos"].filas.slice(1).filter(function (f) { return f[1] === "apunta"; }); assert.deepStrictEqual(ev.slice(0, 4).map(function (f) { return [f[4], f[5]]; }), [["sí", "lunes · antes: sí"], ["ya estaba", "lunes"], ["ya estaba", "lunes"], ["ya tuvo sus 28 días", "lunes"]].filter(function (x, i) { return i < 4; }));
  assert.strictEqual(P_(E, { tipo: "ajustes", tel: "5215510000001" }).hasta, HASTA, "AJUSTES sabe hasta cuándo");
});
prueba("apuntarse: a quien paga un plan con WhatsApp no se le acaba: ni si tocó el botón antes de pagar, ni si vuelve después de una baja; el Básico no lo trae, y tiene sus 28 días", function () {
  const E = conSi({ filas: gente([["Pagó", "5510000001", "SUBSCRIBED_MEMBER 2027-01-10", "es", "sí " + HOY_TXT + " hasta " + HASTA], ["Volvió", "5510000002", "SUBSCRIBED_MEMBER 2026-12-01", "es", "baja 2026-12-20 · antes: sí 2026-12-01"], ["Básico", "5510000003", "SUBSCRIBED_MEMBER_129 2026-12-01", "es", ""], ["Terminó", "5510000004", "SUBSCRIBED_MEMBER 2027-01-10", "es", "sí kids 2026-01-01 hasta 2026-01-29"], ["Paga", "5510000005", "SUBSCRIBED_MEMBER 2026-12-01", "es", "sí 2026-12-01"]]) }), h = E.hojas["Triggui Emails Prueba"], si = function (n) { return P_(E, { tipo: "apunta", tel: "521551000000" + n, perfil: "adultos", lang: "es", de: "c", wamid: "wamid.p" + n }); };
  assert.deepStrictEqual([1, 2, 3, 4, 5].map(function (n) { const r = si(n); return [r.ok, r.ya, r.hasta, h.filas[n][16]]; }), [[true, false, "", "sí " + HOY_TXT], [true, false, "", "sí " + HOY_TXT], [true, false, HASTA, "sí " + HOY_TXT + " hasta " + HASTA], [true, false, "", "sí kids " + HOY_TXT], [true, true, "", "sí 2026-12-01"]]);
  const F = entorno({ props: PROPS_OK, filas: gente([["Ana", "5511111111", "SUBSCRIBED_MEMBER 2027-01-10", "es", "sí " + HOY_TXT + " hasta " + HASTA], ["Fija", "5510000002", "", "es", "sí fijo"]]) }), g = F.hojas["Triggui Emails Prueba"]; assert.strictEqual(F.ctx.waPermisoPago_(g, 2, "5511111111", "+5215511111111", "es").motivo, "ya_tenia"); assert.strictEqual(g.filas[1][16], "sí " + HOY_TXT, "pagó: su «sí» ya no tiene fecha"); F.ctx.waPermisoPago_(g, 3, "5510000002", "+5215510000002", "es"); assert.strictEqual(g.filas[2][16], "sí fijo");
});
prueba("apuntarse: quien no estaba en la hoja nace con un renglón sin correo, con su nombre limpio, y el lunes le llega; en inglés y en Kids, también", function () {
  const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí fijo"]]) }), h = E.hojas["Triggui Emails Prueba"];
  assert.deepStrictEqual(P_(E, { tipo: "apunta", tel: "5215599990001", perfil: "adultos", lang: "es", de: "a", nombre: "=HYPERLINK(\"http://x\")\n Zoé 🌻", wamid: "wamid.n1" }), { ok: true, hasta: HASTA, ya: false, nuevo: true, perfil: "adultos", lang: "es" });
  assert.deepStrictEqual([h.filas[2][0], h.filas[2][2], h.filas[2][3], h.filas[2][4], h.filas[2][14], h.filas[2][16]], ["HYPERLINK(\"http://x\") Zoé 🌻", "", "'5215599990001", "whatsapp anuncio", "", "sí " + HOY_TXT + " hasta " + HASTA]); assert.ok(!/^[=+\-@]/.test(h.filas[2][0]));
  P_(E, { tipo: "apunta", tel: "14165550199", perfil: "kids", lang: "en", de: "c", nombre: "Sam", wamid: "wamid.n2" }); assert.deepStrictEqual([h.filas[3][4], h.filas[3][15], h.filas[3][16], h.filas[3][20]], ["whatsapp", "en", "sí kids " + HOY_TXT + " hasta " + HASTA, "kids"]); assert.strictEqual(h.filas[0][20], "PERFIL");
  E.ctx.waEnviarLunes(); assert.deepStrictEqual(cuerpos(E).map(function (x) { return [x.to, x.template.language.code, /kids/.test(x.template.name)]; }), [["525511111111", "es_MX", false], ["5215599990001", "es_MX", false], ["14165550199", "en_US", true]]);
  assert.deepStrictEqual(P_(E, { tipo: "baja", tel: "5215599990001" }).filas, 1, "y se puede ir cuando quiera"); assert.strictEqual(P_(E, { tipo: "apunta", tel: "abc" }).error, "tel");
});
prueba("apuntarse desde el chat: se le ofrece una vez cada siete días, y no a quien ya le llega ni a quien ya tuvo sus 28 días; un «sí» o un «no» escritos valen solo si se le preguntó", function () {
  const E = conSi({ filas: gente([["Llega", "5510000001", "", "es", "sí"], ["Ya", "5510000002", "", "es", "sí 2026-01-01 hasta 2026-01-29"], ["Nada", "5510000003", "", "es", ""]]) }), ofrece = function (t) { return P_(E, { tipo: "ofrece", tel: t }).preguntar; }, dice = function (t, v, w) { return P_(E, { tipo: "respuesta", tel: t, valor: v, wamid: w, lang: "es", de: "c" }); };
  assert.deepStrictEqual([ofrece("5215510000001"), ofrece("5215510000002"), ofrece("5215510000003"), ofrece("5215510000003"), ofrece("5215599990009")], [false, false, true, false, true]); assert.strictEqual(dice("5215599990008", "si", "wamid.r1").error, "sin_pregunta");
  assert.strictEqual(E.ctx.waOfrece_("5215510000003").preguntar, false); const s = dice("5215599990009", "si", "wamid.r2"); assert.deepStrictEqual([s.ok, s.hice, s.nuevo, s.hasta], [true, "si", true, HASTA]); assert.strictEqual(dice("5215599990009", "si", "wamid.r3").error, "sin_pregunta", "ya contestó"); const n = dice("5215510000003", "no", "wamid.r4"); assert.deepStrictEqual([n.ok, n.hice, n.filas], [true, "no", 1]); assert.strictEqual(E.hojas["Triggui Emails Prueba"].filas[3][16], "baja " + HOY_TXT + " (No, gracias)"); assert.strictEqual(dice("5215510000003", "quizá", "wamid.r5").error, "sin_pregunta");
  const V = conSi({ filas: gente([["No", "5510000004", "", "es", ""], ["Baja", "5510000005", "", "es", "baja 2026-10-01 · antes: sí"]]) }), hv = V.ctx.waHoja_("WA eventos", V.run("WA_ENC_EVENTOS")), dijo = function (tel, tipo, hace, valor) { hv.appendRow([new Date(Date.now() - hace * 864e5), tipo, "", "'" + tel, valor || "", ""]); }; dijo("5215510000004", "baja", 60, "No, gracias"); assert.deepStrictEqual(["5215510000004", "5215510000005"].map(function (t) { return V.ctx.waOfrece_(t).preguntar; }), [false, false], "a quien dijo que no, o se dio de baja, no se le vuelve a preguntar"); dijo("5215510000004", "volver", 30); assert.strictEqual(V.ctx.waOfrece_("5215510000004").preguntar, true, "si después regresó, sí");
  const F = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí"]]) }); pasado(F, [{ tel: "525511111111", hace: 2, plantilla: "triggui_lunes_si" }]); assert.strictEqual(P_(F, { tipo: "respuesta", tel: "5215511111111", valor: "si", wamid: "w1" }).ok, true, "contestó escribiendo la pregunta del lunes"); const G = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí"]]) }); pasado(G, [{ tel: "525511111111", hace: 9, plantilla: "triggui_lunes_si" }]); assert.strictEqual(P_(G, { tipo: "respuesta", tel: "5215511111111", valor: "no", wamid: "w1" }).error, "sin_pregunta", "de hace nueve días");
  assert.deepStrictEqual([P_(E, { tipo: "anuncio", tel: "5215599990010", anuncio: "1202<b>", titulo: "Un gato  en\nuna caja", clic: "ARAk-_9;x", wamid: "wamid.a1" }), P_(E, { tipo: "anuncio", tel: "5215599990010", anuncio: "1202", wamid: "wamid.a1" })], [{ ok: true }, { ok: true, repetido: true }]); assert.deepStrictEqual(E.hojas["WA eventos"].filas.filter(function (f) { return f[1] === "anuncio"; }).map(function (f) { return [f[4], f[5]]; }), [["1202b", "Un gato en una caja · ARAk-_9x"]]);
});
prueba("cómo va cada quien: «WA semanas» cuenta personas, no mensajes, y conserva la calidad de antes; «WA personas» dice qué ha hecho cada una y qué le toca, sin su número completo", function () {
  const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí"], ["Bob", "5510000002", "", "es", "sí fijo"], ["Cam", "5510000003", "", "es", "baja 2026-12-29"], ["Dan", "5510000004", "", "es", "sí 2026-01-01 hasta 2026-01-29"], ["Eva", "5510000005", "SUBSCRIBED_MEMBER 2026-12-01", "es", "sí"], ["Fer", "5510000006", "", "es", ""]]) });
  pasado(E, [{ tel: "525511111111", hace: 14, eventos: ["abrio", "boton|melodia"] }, { tel: "525510000002", hace: 14, estado: ["delivered", "read"] }, { tel: "525510000003", hace: 14, estado: "failed 131026" }, { tel: "525511111111", hace: 7, estado: ["read", "delivered"], eventos: ["apunta|sí|lunes"] }, { tel: "525510000002", hace: 7, estado: "" }, { tel: "525510000003", hace: 7, eventos: ["baja|BAJA|1 fila(s)"] }]);
  const r = JSON.parse(JSON.stringify(E.ctx.waTablas("verde"))), s = JSON.parse(JSON.stringify(E.hojas["WA semanas"].filas)), p = JSON.parse(JSON.stringify(E.hojas["WA personas"].filas)); assert.strictEqual(r.semanas, 2); assert.deepStrictEqual(s[0], JSON.parse(vm.runInContext("JSON.stringify(AP_ENC_SEMANAS)", E.ctx)));
  assert.deepStrictEqual(s.slice(1).map(function (f) { return f.slice(1); }), [[3, 2, 2, 1, 1, 0, 0, 0, 1, "1: ese número no tiene WhatsApp o no acepta mensajes de empresas", "", .08], [3, 2, 1, 0, 1, 1, 0, 1, 0, "", "verde", .08]]);
  assert.deepStrictEqual(p.slice(1).map(function (f) { return [f[0], f[1], f[3], f[4], f[5], f[6], f[7], f[9]]; }), [["Ana", "1111", 2, 2, 1, 1, "sí", "se le pregunta si quiere"], ["Bob", "0002", 2, 1, 1, 0, "no", "le llega, fijo"], ["Cam", "0003", 2, 1, 0, 0, "no", "nada: se dio de baja"], ["Dan", "0004", 0, 0, 0, 0, "no", "nada: terminaron sus 28 días"], ["Eva", "0005", 0, 0, 0, 0, "no", "le llega, paga"]]);
  assert.ok(!/\d{6,}/.test(JSON.stringify(p.map(function (f) { return f.slice(0, 2); }))), "sin el número completo"); E.ctx.waTablas("amarilla"); assert.deepStrictEqual(E.hojas["WA semanas"].filas.slice(1).map(function (f) { return f[11]; }), ["", "amarilla"]); assert.strictEqual(E.hojas["WA personas"].filas.length, 6, "se rehacen, no se suman");
  E.hojas["WA semanas"].filas[1][11] = "la de antes"; E.hojas["Triggui Emails Prueba"].filas.splice(4, 2); E.ctx.waTablas("roja"); assert.deepStrictEqual(E.hojas["WA semanas"].filas.slice(1).map(function (f) { return f[11]; }), ["la de antes", "roja"], "la calidad de los lunes de antes se conserva"); assert.deepStrictEqual(E.hojas["WA personas"].filas.slice(1).map(function (f) { return f[0]; }), ["Ana", "Bob", "Cam"], "quien ya no está en la hoja no se queda en la tabla");
});
prueba("el freno: si se van tres o más y son 5 % o más, el lunes que sigue solo sale a quien dijo que sí, a quien paga, a los fijos y a quien ha dado señal; Badir se entera las dos veces", function () {
  const s = function (seFueron, llegaron) { return conSi().ctx.apFreno_([{ dia: "2026-12-28", seFueron: seFueron, llegaron: llegaron }]); }; assert.deepStrictEqual([s(2, 10), s(3, 61), conSi().ctx.apFreno_([])], ["", "", ""]); assert.strictEqual(s(3, 60), "el lunes 2026-12-28 se fueron 3 de 60");
  const E = conSi({ filas: gente([["Callada", "5510000001", "", "es", "sí"], ["Lee", "5510000002", "", "es", "sí"], ["Fija", "5510000003", "", "es", "sí fijo"], ["Toco", "5510000004", "", "es", "sí " + HOY_TXT + " hasta " + HASTA]]) });
  pasado(E, [{ tel: "525510000001", hace: 7 }, { tel: "525510000002", hace: 7, estado: ["delivered", "read"] }].concat(["5", "6", "7"].map(function (n) { return { tel: "52551000000" + n, hace: 7, eventos: ["baja|BAJA|1 fila(s)"] }; }))); const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes()));
  assert.deepStrictEqual([r.frenados, cuerpos(E).map(function (x) { return x.to.slice(-1); }).sort()], [1, ["2", "3", "4"]]); assert.ok(/El freno está puesto: el lunes \d{4}-\d{2}-\d{2} se fueron 3 de 5\. A 1 que no han dicho que sí ni han dado señal, hoy no les salió\.\n/.test(E.correos.pop().texto));
  const van = mensajes(E).length; E.ctx.waEnviarLunes(); assert.strictEqual(mensajes(E).length, van, "si ese mismo día se corre otra vez, el freno sigue puesto");
  const F = conSi({ filas: gente([["A", "5510000001", "", "es", "sí"], ["B", "5510000002", "", "es", "sí"], ["C", "5510000003", "", "es", "sí"]]) }); F.ctx.waEnviarLunes(); ["1", "2", "3"].forEach(function (n) { P_(F, { tipo: "baja", tel: "521551000000" + n }); }); const q = JSON.parse(JSON.stringify(F.ctx.waResumenDelLunes())); assert.ok(/se fueron 3 de 3|se fueron 3 de 0/.test(q.freno), q.freno); assert.ok(/Se puso el freno: /.test(F.correos.pop().texto));
});
prueba("el freno no cuenta los «No, gracias»: se les preguntó y contestaron; en la tabla y en el resumen van aparte de quien se fue", function () {
  const F = conSi({ filas: gente([["A", "5510000001", "", "es", "sí"], ["B", "5510000002", "", "es", "sí"], ["C", "5510000003", "", "es", "sí"], ["D", "5510000004", "", "es", "sí"]]) }); F.ctx.waEnviarLunes(); ["1", "2", "3"].forEach(function (n) { P_(F, { tipo: "baja", tel: "521551000000" + n, motivo: "No, gracias" }); }); P_(F, { tipo: "baja", tel: "5215510000004" });
  const r = JSON.parse(JSON.stringify(F.ctx.waResumenDelLunes())), t = F.correos.pop().texto, s = F.hojas["WA semanas"].filas[1]; assert.deepStrictEqual([r.freno, r.dijeronQueNo, r.bajas, s[7], s[8]], ["", 3, 1, 3, 1]); assert.ok(/\n\nA 4 se les preguntó si quieren uno cada lunes\. «Sí, cada lunes»: 0\. «No, gracias»: 3\.\n/.test(t) && /\nBajas: 1\n/.test(t), t); assert.strictEqual(F.hojas["Triggui Emails Prueba"].filas[1][16], "baja " + HOY_TXT + " (No, gracias) · antes: sí");
});
prueba("el resumen de la noche dice cuántos dijeron que sí y dónde ver a cada quien; si las tablas fallan, el resumen sale igual", function () {
  const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí"], ["Bob", "5510000002", "", "es", "sí"]]) }); E.ctx.waEnviarLunes(); P_(E, { tipo: "apunta", tel: "5215511111111", wamid: "wamid.k", de: "l", lang: "es", perfil: "adultos" }); const r = JSON.parse(JSON.stringify(E.ctx.waResumenDelLunes())), t = E.correos.pop().texto; assert.strictEqual(r.dijeronQueSi, 1); assert.ok(/A 2 se les preguntó si quieren uno cada lunes\. «Sí, cada lunes»: 1\. «No, gracias»: 0\./.test(t) && /la pestaña «WA personas»/.test(t), t);
  const F = conSi(); F.ctx.waEnviarLunes(); F.ctx.waTablas = function () { throw new Error("hoja llena"); }; F.ctx.waResumenDelLunes(); assert.ok(/No pude rehacer las tablas: hoja llena/.test(F.correos.pop().texto));
});
prueba("la muestra del domingo enseña la pregunta si al día siguiente hay a quién hacérsela; paProbarPregunta solo le llega a Badir", function () {
  const P = Object.assign({}, PROPS_PA, { WA_PRUEBA_TEL: "5212220000000" }), E = conSi({ props: P, filas: gente([["Ana", "5511111111", "", "es", "sí"]]) }); E.ctx.paMuestra_(false); E.ctx.paMuestra_(true); assert.ok(E.ctx.paProbarPregunta().ok && E.ctx.paProbarPreguntaKids().ok); const m = cuerpos(E); assert.ok(m.every(function (x) { return x.to === E.ctx.waTel_("5212220000000"); })); assert.deepStrictEqual([m[0].template.name, m[2].template.name, m[3].template.name], ["triggui_lunes_si", "triggui_lunes_si", "triggui_lunes_si_kids"]); assert.ok(!/_si/.test(m[1].template.name), "en Kids no hay a quién preguntarle");
  const F = conSi({ props: P, filas: gente([["Ana", "5511111111", "", "es", "sí fijo"]]) }); F.ctx.paMuestra_(false); assert.ok(!/_si/.test(cuerpos(F)[0].template.name));
});
prueba("que nadie se aprenda la receta: a la misma persona no le tocan dos seguidos que se cuenten igual, mientras haya de dónde", function () {
  const c = conSi().ctx, formas = LISTA.formas; assert.ok(LISTA.adultos.concat(LISTA.kids).every(function (s) { return formas[s]; })); let iguales = 0, van = 0;
  for (let q = 0; q < 30; q++) { const tuvo = {}; let u = ""; for (let i = 0; i < 24; i++) { const s = c.paLibroPara_(LISTA.adultos, "5255" + (10000000 + q * 7919), "2027-01-" + i, tuvo, [], formas, u); assert.ok(s && !tuvo[s]); if (u) { van++; if (formas[s] === formas[u]) iguales++; } tuvo[s] = true; u = s; } } assert.strictEqual(iguales, 0, iguales + " de " + van);
  const solo = LISTA.adultos.filter(function (s) { return formas[s] === "caso"; }).slice(0, 2); assert.strictEqual(c.paLibroPara_(solo, "525511111111", "2027-01-04", { [solo[0]]: true }, [], formas, solo[0]), solo[1], "si solo queda uno, sale ese");
  const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí fijo"]]) }); pasado(E, [{ tel: "525511111111", hace: 14, libro: "rafa" }, { tel: "525511111111", hace: 7, libro: "bruce-lee" }]); assert.strictEqual(E.ctx.puHistoria_()["525511111111"].anterior, "bruce-lee"); E.ctx.waEnviarLunes(); const s = /libro=([a-z0-9-]+)/.exec(JSON.stringify(cuerpos(E)[0]))[1]; assert.notStrictEqual(formas[s], formas["bruce-lee"]);
});

prueba("Estados Unidos: Meta no entrega ahí el mensaje del lunes, así que no se le manda ni se le ofrece; lo demás del +1, sí (Badir, 30 de diciembre de 2026, 21:11)", function () {
  const c = conSi().ctx; assert.deepStrictEqual(["+1 (512) 555-0101", "13055551234", "19175550101", "14165550101", "15145550101", "18095550101", "17875550101", "5215512345678", "5512345678", "34612345678", "", null].map(function (t) { return c.waEsEEUU_(t); }), [true, true, true, false, false, false, false, false, false, false, false, false]);
  const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí"], ["Tex", "15125550101", "", "en", "sí"], ["Tor", "14165550101", "", "en", "sí"]]) }), r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes())); assert.deepStrictEqual([r.aceptados, r.filtros.eeuu, cuerpos(E).map(function (x) { return x.to; }).sort()], [2, 1, ["14165550101", "525511111111"]]); assert.ok(/\nEn Estados Unidos: 1\. Meta no entrega ahí este mensaje; a quien dejó su correo le llega por correo\.\n/.test(E.correos.pop().texto));
  const O = conSi({ filas: gente([["Ana", "5511111111", "", "es", ""]]) }), antes = O.hojas["Triggui Emails Prueba"].filas.length; assert.deepStrictEqual([P_(O, { tipo: "ofrece", tel: "15125550101" }), P_(O, { tipo: "ofrece", tel: "14165550101" })], [{ ok: true, preguntar: true, eeuu: true }, { ok: true, preguntar: true, eeuu: false }]);
  assert.deepStrictEqual(P_(O, { tipo: "apunta", tel: "15125550101", wamid: "wamid.us", de: "c", lang: "en", perfil: "adultos" }), { ok: false, error: "eeuu", lang: "en" }); assert.strictEqual(O.hojas["Triggui Emails Prueba"].filas.length, antes, "no nace un renglón que no va a recibir nada");
  const hoja = O.ctx.SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Triggui Emails Prueba"), van = mensajes(O).length; assert.deepStrictEqual(JSON.parse(JSON.stringify(O.ctx.waPermisoFormulario_(hoja, 2, "", "+15125550101", "en", true))), { permiso: false, motivo: "eeuu" }); const p = JSON.parse(JSON.stringify(O.ctx.waPermisoPago_(hoja, 2, "", "+15125550101", "en"))); assert.deepStrictEqual([p.permiso, p.bienvenida], [true, { ok: false, motivo: "no: Meta no la entrega en Estados Unidos" }]); assert.strictEqual(mensajes(O).length, van, "nada sale a un número de allá");
});
prueba("el tope es 250 si nadie lo cambia; waQuienes cuenta por dónde entraron, sin un nombre ni un número", function () {
  const E = conSi({ filas: gente([["Ana", "5511111111", "", "es", "sí"], ["Beto", "5510000002", "", "es", "sí fijo"], ["Caro", "5510000003", "", "es", "sí " + HOY_TXT + " hasta " + HASTA], ["Paga", "5510000004", "SUBSCRIBED_MEMBER_149 2026-11-10 09:00", "es", "sí"], ["Tex", "15125550101", "", "en", "sí"]]) }); delete E.props.WA_TOPE; assert.strictEqual(E.ctx.waConfig_().tope, 250);
  const f = E.hojas["Triggui Emails Prueba"].filas; f[3][4] = "whatsapp"; f[3][5] = new Date(); const q = JSON.parse(JSON.stringify(E.ctx.waQuienes())), t = JSON.stringify(q); assert.deepStrictEqual([q.lunes, q.tope, q.eeuu, q.por, Object.values(q.altas), Object.keys(q.altas)[0].slice(10)], [4, 250, 1, { paga: 1, fijo: 1, "dijo que sí": 1, "a mano, sin confirmar": 1 }, [1], " · whatsapp · con número"]); assert.ok(!/Ana|Beto|Caro|Paga"|Tex|\d{8}/.test(t), t);
});

/* ─────────────── 💳 del último lunes gratis al pago, cada alta con su correo, y el envío que no cabe en seis minutos (30 de diciembre de 2026, 22:16) ─────────────── */

const PA_FIN = ["triggui_ultimo_lunes", "triggui_sigue"].reduce(function (l, n) { return l.concat([[n, "es_MX"], [n, "en_US"], [n + "_kids", "es_MX"], [n + "_kids", "en_US"]]); }, []).map(function (x) { return x.concat("APPROVED"); });
const conFin = function (o) { return conSi(Object.assign({ enMeta: APROBADAS.concat(EN_INGLES, PA_TODAS, PA_NUEVAS, PA_SI, PA_FIN) }, o || {})); };
/** Días que faltan para el domingo de esta semana (hoy, si es domingo): con esa fecha o antes, este es su último lunes. */
const ALDOMINGO = (7 - ((new Date().getUTCDay() + 6) % 7) - 1);

prueba("el último lunes gratis: le llega su libro de siempre y cómo seguir, con el precio y sin apuro; a quien le quedan lunes, a quien paga y a los fijos, no", function () {
  const E = conFin({ filas: gente([["Acaba", "5510000001", "", "es", "sí 2026-12-01 hasta " + EN(ALDOMINGO)], ["Le queda", "5510000002", "", "es", "sí " + HOY_TXT + " hasta " + EN(ALDOMINGO + 1)], ["Paga", "5510000003", "SUBSCRIBED_MEMBER 2026-12-01", "es", "sí 2026-12-01 hasta " + EN(ALDOMINGO)], ["Fija", "5510000004", "", "es", "sí fijo"], ["Kid", "5510000005", "", "es", "sí kids 2026-12-01 hasta " + HOY_TXT], ["Bob", "+1 416 555 0106", "", "en", "sí 2026-12-01 hasta " + HOY_TXT]]) });
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes())), de = function (tel) { return cuerpos(E).filter(function (x) { return x.to === tel; })[0].template; }; assert.deepStrictEqual([r.aceptados, r.ultimos], [6, 3]);
  assert.deepStrictEqual(["525510000001", "525510000002", "525510000003", "525510000004", "525510000005", "14165550106"].map(function (t) { return de(t).name.replace(/^triggui_pagina.*/, "de siempre"); }), ["triggui_ultimo_lunes", "de siempre", "de siempre", "de siempre", "triggui_ultimo_lunes_kids", "triggui_ultimo_lunes"]);
  const b = de("525510000001").components.filter(function (x) { return x.type === "button"; }); assert.deepStrictEqual([b.length, b[0].sub_type, /&utm_content=ultimo&m=[a-z0-9]{16}$/.test(b[0].parameters[0].text)], [1, "url", true], "la liga de «Quiero seguir» no cambia: no viaja como dato");
  assert.ok(/Hoy fue su último lunes gratis, y se les dijo cómo seguir por \$149 al mes: 3\. Si alguien paga, te llega un correo\.\n/.test(E.correos[E.correos.length - 1].texto)); assert.ok(/Botones: «Pasa la página», 6$/m.test(E.correos[E.correos.length - 1].texto), E.correos[E.correos.length - 1].texto);
  const sin = conSi({ filas: gente([["Acaba", "5510000001", "", "es", "sí 2026-12-01 hasta " + HOY_TXT]]) }); sin.ctx.waEnviarLunes(); assert.ok(/^triggui_pagina/.test(cuerpos(sin)[0].template.name), "mientras Meta no la apruebe, le llega su libro de siempre");
});
prueba("el último lunes gratis: lo que dice, en los dos idiomas y en Kids; así la pide Meta, con su liga para pagar", function () {
  const E = conFin({ props: Object.assign({}, PROPS_PA, { WA_WABA_ID: "999", WA_APP_ID: "777" }), enMeta: [] }), l = JSON.parse(vm.runInContext("JSON.stringify(paDefiniciones_())", E.ctx)), de = function (uso) { return l.filter(function (d) { return d.uso === uso; }).map(function (d) { return d.cuerpo; }); };
  assert.strictEqual(de("ultimo")[0], "Te abrí un libro. Con este terminan tus 28 días gratis.\n\nPara que sigan llegando son $149 MXN al mes: uno cada lunes aquí, y dos más a la semana en tu correo. Y si no es el momento, no pasa nada: no se te cobra.");
  de("ultimo").forEach(function (t) { assert.ok(/\$149 MXN/.test(t) && !/última oportunidad|último aviso|hurry|last chance|contest/i.test(t), "sin apuro: " + t); }); assert.ok(de("sigue").every(function (t) { return !/primer|first/i.test(t); }), "no es su primer libro");
  E.ctx.paCrearPlantillas(); const a = altasEnMeta(E).filter(function (d) { return /ultimo/.test(d.name); }); assert.deepStrictEqual(a.map(function (d) { return [d.name, d.language, d.components[3].buttons.map(function (b) { return [b.type, b.text, b.url.replace(/\?libro.*|\{\{1\}\}/, "")].join(" "); }).join(" | ")]; }), [
    ["triggui_ultimo_lunes", "es_MX", "URL Pasa la página https://app.triggui.com/ | URL Quiero seguir https://triggui.com/seguir"], ["triggui_ultimo_lunes", "en_US", "URL Turn the page https://app.triggui.com/ | URL Keep them coming https://triggui.com/en/seguir"],
    ["triggui_ultimo_lunes_kids", "es_MX", "URL Pasa la página https://app.triggui.com/ | URL Queremos seguir https://triggui.com/kids/seguir"], ["triggui_ultimo_lunes_kids", "en_US", "URL Turn the page https://app.triggui.com/ | URL Keep them coming https://triggui.com/en/kids/seguir"]]);
});
prueba("quien paga y ya llevaba sus lunes gratis recibe «Sigues en Triggui», no «tu primer libro»; quien apenas llega, su bienvenida de siempre", function () {
  const G = Object.assign({}, LIBRO_A, { _slug: "grit" }), pon = function (col, o) { return conFin(Object.assign({ props: Object.assign({}, PROPS_PA, { WA_BIENVENIDA: "si", WA_WABA_ID: "999", WA_APP_ID: "777" }), libroA: G, fichas: FICHAS, filas: gente([["Ana", "5510000001", "SUBSCRIBED_MEMBER 2027-01-10", "es", col]]) }, o || {})); }, paga = function (E, tel) { E.ctx.waPermisoPago_(E.hojas["Triggui Emails Prueba"], 2, "5510000001", tel || "+5215510000001", "es"); return plantillas(E).join(); };
  assert.strictEqual(paga(pon("sí " + HOY_TXT + " hasta " + HASTA)), "triggui_sigue"); assert.strictEqual(paga(pon("sí 2026-01-01 hasta 2026-01-29")), "triggui_sigue", "pagó después de que se le acabaron"); assert.strictEqual(paga(pon("")), "triggui_bienvenida_pagina"); assert.strictEqual(paga(pon("sí " + HOY_TXT + " hasta " + HASTA), "+5215599999999"), "triggui_bienvenida_pagina", "con otro número es otra persona");
  assert.strictEqual(paga(pon("sí " + HOY_TXT + " hasta " + HASTA, { enMeta: PA_TODAS })), "triggui_bienvenida_pagina", "mientras Meta no la apruebe, la de siempre");
  const E = pon("sí " + HOY_TXT + " hasta " + HASTA); paga(E); const m = cuerpos(E)[0].template; assert.strictEqual(m.components.filter(function (c) { return c.type === "body"; })[0].parameters[0].text, "Listo, Ana"); assert.strictEqual(E.hojas["Triggui Emails Prueba"].filas[1][16], "sí " + HOY_TXT, "y ya no se le acaba");
});
prueba("el mismo número en dos filas: vale la de quien paga, y a nadie que paga se le dice que se le acaban sus días", function () {
  const E = conFin({ filas: gente([["Por WhatsApp", "5510000001", "", "es", "sí 2026-12-01 hasta " + HOY_TXT], ["Pagó", "+5215510000001", "SUBSCRIBED_MEMBER 2026-12-20", "es", "sí 2026-12-20"], ["Otra", "5510000002", "", "es", "sí fijo"]]) }), L = JSON.parse(JSON.stringify(E.ctx.waPersonas_())); assert.deepStrictEqual([L.personas.map(function (p) { return [p.nombre, p.miembro]; }), L.resumen.repetidos], [[["Pagó", true], ["Otra", false]], 1]);
  E.ctx.waEnviarLunes(); assert.strictEqual(cuerpos(E).length, 2); assert.ok(plantillas(E).every(function (n) { return !/ultimo/.test(n); }));
});
prueba("más gente de la que cabe en seis minutos: se detiene a tiempo, sigue sola en un minuto y no le repite a nadie; el límite de Meta cuenta lo de todo el día", function () {
  const E = entorno({ props: Object.assign({}, PROPS_OK, { WA_TOPE: "250" }), escalon: "TIER_250", filas: filasMuchas(240) }); E.run("var __r = Date.now, __av = 0; Date.now = function () { return __r() + __av; };"); E.ctx.Utilities.sleep = function () { E.run("__av += 2000"); };   // cada mensaje tarda dos segundos
  const r = JSON.parse(JSON.stringify(E.ctx.waEnviarLunes())); assert.ok(r.aceptados > 100 && r.aceptados < 130, String(r.aceptados)); assert.deepStrictEqual([r.sinTiempo, r.pendientes, r.continua], [240 - r.aceptados, 0, true]); assert.deepStrictEqual(E.activadores.map(function (t) { return [t.f, t.despues]; }), [["waContinuarEnvio", 60000]]); assert.ok(new RegExp("Faltan " + r.sinTiempo + ": siguen en un minuto, sin repetir a nadie\\.").test(E.correos[0].texto));
  let vueltas = 0; while (E.activadores.length && E.activadores[0].despues === 60000 && vueltas < 6) { E.run("__av = 0"); E.ctx.waContinuarEnvio(); vueltas++; } const van = mensajes(E).map(function (m) { return JSON.parse(m.o.payload).to; }); assert.strictEqual(new Set(van).size, van.length, "nadie dos veces"); assert.strictEqual(van.length, 225, "el 90 % de lo que Meta deja en un día"); assert.deepStrictEqual(E.activadores.map(function (t) { return t.despues; }), [86400000], "los quince que faltan, mañana");
});
prueba("cada alta le avisa a Badir en ese momento: quién, por dónde llegó y cuántos van hoy; no por quien ya estaba, y si quedan pocos correos del día no le quita el suyo a nadie", function () {
  const E = conFin({ filas: gente([["Ana", "5511111111", "", "es", "sí fijo"], ["Mano", "5510000002", "", "es", "sí"]]) }), si = function (tel, o) { return P_(E, Object.assign({ tipo: "apunta", tel: tel, perfil: "adultos", lang: "es", de: "k", wamid: "wamid." + tel + (o || {}).de }, o)); }, c = E.correos;
  assert.deepStrictEqual(si("5215599990001", { nombre: "ana maría" }), { ok: true, hasta: HASTA, ya: false, nuevo: true, perfil: "adultos", lang: "es" }); assert.deepStrictEqual([c[0].to, c[0].asunto, c[0].texto], ["diag@ejemplo.com", "Triggui: Ana se apuntó", "Ana quiere un libro cada lunes en su WhatsApp. Es gratis hasta el " + HASTA + ". Llegó por LinkedIn.\n\nEs la primera persona de hoy. Con esta persona, ya son 3 las que reciben los lunes por WhatsApp."]); assert.strictEqual(E.hojas["Triggui Emails Prueba"].filas[3][4], "whatsapp linkedin");
  si("5215599990002", { de: "a", perfil: "kids" }); assert.deepStrictEqual([c[1].asunto, c[1].texto.split("\n\n")], ["Triggui: alguien se apuntó", ["Alguien quiere un cuento cada lunes en su WhatsApp. Es gratis hasta el " + HASTA + ". Llegó por un anuncio.", "Hoy van 2. Con esta persona, ya son 4 las que reciben los lunes por WhatsApp."]]); si("5215510000002", { de: "l" }); assert.ok(/Contestó el mensaje del lunes\./.test(c[2].texto)); si("5211111111111".replace("11111111111", "5511111111"), { de: "c" }); si("5215599990001", { wamid: "wamid.otra" }); assert.strictEqual(c.length, 3, "quien ya estaba no es un alta");
  const F = conFin({ cuota: 7, filas: gente([["Ana", "5511111111", "", "es", "sí fijo"]]) }); assert.strictEqual(P_(F, { tipo: "apunta", tel: "5215599990001", perfil: "adultos", lang: "es", de: "c", wamid: "wamid.q" }).ok, true); assert.strictEqual(F.correos.length, 0); assert.strictEqual(F.props.ALTAS_DEL_DIA.split("|")[1], "1", "pero se cuenta, y el siguiente lo dice"); F.ctx.MailApp.sendEmail = function () { throw new Error("cuota"); }; F.ctx.MailApp.getRemainingDailyQuota = function () { return 50; }; assert.strictEqual(P_(F, { tipo: "apunta", tel: "5215599990003", perfil: "adultos", lang: "es", de: "c", wamid: "wamid.z" }).ok, true, "si el correo truena, el alta queda");
  const G = conFin(), f = function (p, r) { G.ctx.apAvisaFormulario_(p, r); const x = G.correos.pop(); return [x.asunto, x.texto.split("\n")[0]]; }; assert.deepStrictEqual(f({ first_name: "LUIS", utm_source: "linkedin", utm_medium: "boletin", utm_campaign: "roca" }, { result: "new", wa: true, perfil: "adultos" }), ["Triggui: Luis se apuntó", "Luis se apuntó a los 28 días gratis de Triggui por correo. También pidió su primer libro por WhatsApp. Llegó por linkedin / boletin / roca."]); assert.deepStrictEqual(f({}, { result: "reactivated", wa: false, perfil: "kids" }), ["Triggui: alguien se apuntó", "Alguien volvió: recibe otra vez Triggui Kids por correo. Llegó por triggui.com."]);
});
prueba("a quien ya tuvo sus 28 días y pide otro libro, el robot le dice cómo seguir: una vez cada siete días, y nunca a quien dijo que no", function () {
  const E = conFin({ filas: gente([["Ya", "5510000002", "", "es", "sí 2026-01-01 hasta 2026-01-29"], ["Llega", "5510000003", "", "es", "sí"]]) }), o = function (t) { return JSON.parse(JSON.stringify(E.ctx.waOfrece_(t))); }; assert.deepStrictEqual([o("5215510000002"), o("5215510000002"), o("5215510000003")], [{ ok: true, preguntar: false, tuvo: true }, { ok: true, preguntar: false }, { ok: true, preguntar: false }]);
});
prueba("el vigía: por el puente, solo fechas, qué está programado y qué mensajes no tiene Meta aprobados; el día del WhatsApp se anota cuando algo salió, y un ensayo no lo anota", function () {
  const E = conFin({ filas: gente([["Ana", "5510000001", "", "es", "sí fijo"]]) }), salud = function () { return JSON.parse(JSON.stringify(P_(E, { tipo: "salud" }))); }; ["enviarTrigguiLunes", "waEnviarLunes"].forEach(function (f) { E.activadores.push({ f: f, getHandlerFunction: function () { return f; } }); });
  E.ctx.waEnsayo(); assert.strictEqual(salud().whatsapp, ""); E.ctx.waEnviarLunes(); E.props.ULTIMO_CORREO_DIA = "2026-12-28"; assert.deepStrictEqual(salud(), { ok: true, correo: "2026-12-28", whatsapp: HOY_TXT, activadores: ["enviarTrigguiLunes", "waEnviarLunes"], plantillas: [] });
  const deMeta = function (o) { return JSON.parse(JSON.stringify(P_(conFin(o), { tipo: "salud" }))).plantillas; }; assert.deepStrictEqual(deMeta({ enMeta: [["uno", "es_MX", "APPROVED"], ["dos", "es_MX", "PENDING"], ["tres", "en_US", "PAUSED"]] }), ["dos es_MX PENDING", "tres en_US PAUSED"], "los que Meta no tiene aprobados"); assert.strictEqual(deMeta({ enMeta: "sin red" }), null, "si no se pudo saber, no se inventa");
  assert.strictEqual(E.ctx.waPuente_({ clave: "otra", tipo: "salud" }).ok, false); assert.ok(!/55100/.test(JSON.stringify(salud())), "nada de personas");
});
prueba("«WA personas» dice quién está en su último lunes, y a quién ya no le toca el próximo", function () {
  const E = conFin({ filas: gente([["Acaba antes", "5510000001", "", "es", "sí 2026-12-01 hasta " + EN(ALDOMINGO)], ["Último", "5510000002", "", "es", "sí 2026-12-01 hasta " + EN(ALDOMINGO + 3)], ["Le quedan", "5510000003", "", "es", "sí 2026-12-01 hasta " + EN(ALDOMINGO + 20)]]) }); E.ctx.waTablas("verde"); const p = JSON.parse(JSON.stringify(E.hojas["WA personas"].filas)).slice(1).map(function (f) { return f[9]; });
  assert.deepStrictEqual(p, ["nada: sus 28 días terminan el " + EN(ALDOMINGO), "le llega: es el último de sus 28 días, con cómo seguir", "le llega, gratis hasta el " + EN(ALDOMINGO + 20)]);
});

console.log((process.exitCode ? "FALLÓ" : "Todo en verde") + ": " + pasadas + " pruebas pasadas.");
