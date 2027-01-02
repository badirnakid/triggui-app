#!/usr/bin/env node
/* Pruebas del flujo sin intervención (C463) en el Apps Script, con dobles de Apps Script (sin red, sin Google, sin Meta):
 *   · el puente de Stripe (apps-script/Triggui Stripe.js): altas, renovaciones, bajas, cobros fallidos y avisos repetidos;
 *   · el alta del formulario con la casilla de WhatsApp y la página en inglés (doPost del cartero).
 * Carga los tres archivos reales en un mismo contexto, como Apps Script; solo enviarTrigguiAUno (el correo con el
 * libro de la semana) es un doble.   Correr: node experiments/stripe/prueba-stripe.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const crypto = require("crypto");

const RAIZ = path.join(__dirname, "..", "..", "apps-script");
const ARCHIVOS = ["Triggui Correos Semanales.js", "Triggui WhatsApp.js", "Triggui Puertas.js", "Triggui Apuntados.js", "Triggui Stripe.js", "Triggui Ensayos.js"];   // los seis viven en el mismo proyecto
const HOY = new Date().toISOString().slice(0, 10);
const CLAVE = "s".repeat(40);
const ENC = ["Nombre", "Apellido", "Email", "Teléfono", "Source", "Fecha", "UTM Source", "UTM Medium", "UTM Campaign",
  "Libro", "Autor", "Frases", "Fecha envío", "Edición", "Status", "Envíos semana", "IDIOMA", "WhatsApp"];

function fila(nombre, email, tel, estado, idioma, whatsapp) {
  const f = new Array(18).fill("");
  f[0] = nombre; f[2] = email; f[3] = tel; f[14] = estado; f[16] = idioma || ""; f[17] = whatsapp || "";
  return f;
}
function filasBase() {
  return [ENC.slice(),
    fila("Ana", "a@x.com", "'+525511111111", "SUBSCRIBED_TRIAL " + HOY + " 10:00", "", "sí 2026-11-10"),
    fila("Bob", "b@x.com", "'+14165550101", "SUBSCRIBED_MEMBER", "en", ""),
    fila("Cy", "c@x.com", "", "UNSUBSCRIBED 2026-10-01", "", ""),
    fila("Di", "d@x.com", "'+525544444444", "SUBSCRIBED_EXPIRED 2026-11-01 (era SUBSCRIBED_TRIAL 2026-10-01)", "", "sí"),
    fila("Eve", "e@x.com, e2@x.com", "'+525555555555", "SUBSCRIBED_MEMBER_129 2026-10-01", "", "")];
}

function hojaFalsa(filas, opciones) {
  opciones = opciones || {};
  const h = {
    filas: filas.map(function (f) { return f.slice(); }), congeladas: 0,
    getDataRange: function () {
      if (opciones.truena) throw new Error("Servicio de hojas: tiempo agotado");
      return { getValues: function () { return h.filas.map(function (f) { return f.slice(); }); } };
    },
    getRange: function (r, c, nr, nc) {
      return {
        getValue: function () { const v = (h.filas[r - 1] || [])[c - 1]; return v === undefined ? "" : v; },
        setValue: function (v) { while (h.filas.length < r) h.filas.push([]); h.filas[r - 1][c - 1] = v; },
        setValues: function (m) { m.forEach(function (x, i) { while (h.filas.length < r + i) h.filas.push([]); x.forEach(function (v, j) { h.filas[r - 1 + i][c - 1 + j] = v; }); }); },
        setNumberFormat: function (f) { h.formatos = h.formatos || {}; h.formatos[r + ":" + c] = f; return this; },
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
    deleteRow: function (r) { h.filas.splice(r - 1, 1); },
    getLastRow: function () { return h.filas.length; },
    getLastColumn: function () { return Math.max.apply(null, [0].concat(h.filas.map(function (f) { return f.length; }))); },
    setFrozenRows: function (n) { h.congeladas = n; }
  };
  return h;
}

function resp(code, texto) { return { getResponseCode: function () { return code; }, getContentText: function () { return texto; } }; }

function entorno(opciones) {
  opciones = opciones || {};
  const props = Object.assign({ STRIPE_PUENTE_CLAVE: CLAVE, WA_TOKEN: "TOKEN-DE-PRUEBA", WA_NUMERO_ID: "1234567890",
    WA_ACTIVO: "si", WA_BIENVENIDA: "si" }, opciones.props || {});
  const correos = [], logs = [], llamadas = [], librosMandados = [];
  const cache = new Map();   // C843: el tope de la puerta de la Espiral (solo con opciones.cache)
  let cuota = opciones.cuota === undefined ? 90 : opciones.cuota;
  let falloYa = false;
  const libro = {
    hojas: { "Triggui Emails Prueba": hojaFalsa(opciones.filas || filasBase(), { truena: opciones.truena }) },
    getSheetByName: function (n) { return this.hojas[n] || null; },
    insertSheet: function (n) { this.hojas[n] = hojaFalsa([]); return this.hojas[n]; }
  };
  let n = 0;
  const sandbox = {
    console: console,
    Logger: { log: function (x) { logs.push(String(x)); } },
    PropertiesService: { getScriptProperties: function () { return {
      getProperty: function (k) { return props[k] === undefined ? null : props[k]; },
      setProperty: function (k, v) { props[k] = String(v); }, deleteProperty: function (k) { delete props[k]; } }; } },
    SpreadsheetApp: { getActiveSpreadsheet: function () { return libro; } },
    LockService: { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: function (s) { return { contenido: s, setMimeType: function () { return this; }, getContent: function () { return s; } }; } },
    Utilities: { sleep: function () {}, formatDate: function (d) { return new Date(d).toISOString().slice(0, 10); },
      getUuid: function () { return crypto.randomUUID(); }, DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" },
      computeDigest: function (alg, valor) { return Array.from(crypto.createHash("sha256").update(Buffer.from(String(valor), "utf8")).digest(), function (b) { return b > 127 ? b - 256 : b; }); } },
    Session: { getScriptTimeZone: function () { return "UTC"; } },
    MailApp: {
      getRemainingDailyQuota: function () { return cuota; },
      sendEmail: function (to, asunto, texto, o) {
        if (opciones.fallaCorreoA && to === opciones.fallaCorreoA && !falloYa) { falloYa = true; throw new Error("Servicio de correo: tiempo agotado"); }
        cuota--; correos.push({ to: to, asunto: asunto, texto: texto, o: o || {} });
      }
    },
    CacheService: { getScriptCache: function () {
      if (!opciones.cache) return { get: function () { return null; }, put: function () {}, remove: function () {} };
      return { get: function (k) { return cache.has(k) ? cache.get(k) : null; }, put: function (k, v) { cache.set(k, String(v)); }, remove: function (k) { cache.delete(k); } };
    } },
    UrlFetchApp: {
      fetch: function (url, o) {
        llamadas.push({ url: url, o: o || {} });
        if (/\/messages$/.test(url)) {
          const plantilla = JSON.parse((o && o.payload) || "{}").template.name;
          if (plantilla === "triggui_bienvenida_kids" && !opciones.kidsAprobada) return resp(404, JSON.stringify({ error: { code: 132001, message: "Template name does not exist in the translation" } }));
          n++; return resp(200, JSON.stringify({ messages: [{ id: "wamid.B" + n }] }));
        }
        if (/\/contenido_kids\.json$/.test(url)) return resp(200, JSON.stringify({ libros: [{ _slug: "cuento-de-la-semana", titulo: "Cuento de la semana",
          titulo_en: "Story of the week", frases: ["Un cuento."], frases_en: ["A story."], tarjeta_en: { titulo: "x" }, _edicion_numero: 114 }] }));
        if (/^https:\/\/app\.triggui\.com\/kids\/t\/cuento-de-la-semana\/og(_en)?\.jpg$/.test(url)) return resp(200, "");
        // La bienvenida A (C484) lleva la edición de esta semana y mira que su imagen exista.
        if (/\/contenido_manual\.json$/.test(url)) return resp(200, JSON.stringify({ libros: [{ _slug: "libro-de-la-semana", titulo: "Libro de la semana",
          titulo_en: "Book of the week", frases: ["Una frase."], frases_en: ["A phrase."], tarjeta_en: { titulo: "x" }, _edicion_numero: 113 }] }));
        if (/^https:\/\/app\.triggui\.com\/t\/libro-de-la-semana\/og(_en)?\.jpg$/.test(url)) return resp(200, "");
        throw new Error("URL inesperada: " + url);
      }
    }
  };
  const ctx = vm.createContext(sandbox);
  ARCHIVOS.forEach(function (a) { vm.runInContext(fs.readFileSync(path.join(RAIZ, a), "utf8"), ctx, { filename: a }); });
  // El correo con el libro de la semana es otra pieza (y otra prueba): aquí solo se anota a quién y con qué fila.
  ctx.enviarTrigguiAUno = function (email, rowIdx, nombre) {
    librosMandados.push([email, rowIdx, nombre]);
    return opciones.libroFalla ? { ok: false, reason: "Sin quota Gmail (restantes: 2)" } : { ok: true, libro: "L", edicion: 1 };
  };
  return { ctx: ctx, props: props, correos: correos, logs: logs, llamadas: llamadas, librosMandados: librosMandados, hojas: libro.hojas,
    principal: libro.hojas["Triggui Emails Prueba"], run: function (e) { return vm.runInContext(e, ctx); } };
}

const J = function (x) { return JSON.parse(JSON.stringify(x)); };
const avisosABadir = function (E) { return E.correos.filter(function (c) { return c.to === "badir@triggui.com"; }); };
const alClient = function (E, email) { return E.correos.filter(function (c) { return c.to === email; }); };
const mensajes = function (E) { return E.llamadas.filter(function (l) { return /\/messages$/.test(l.url); }).map(function (l) { return JSON.parse(l.o.payload); }); };
let folio = 0;
const ev = function () { folio++; return "evt_PRUEBA" + String(folio).padStart(6, "0"); };
function puente(E, datos) { return J(E.ctx.stripePuente_(Object.assign({ clave: CLAVE, evento: ev() }, datos))); }
function doPost(E, params) { return JSON.parse(E.ctx.doPost({ parameter: params }).contenido); }
const formulario = function (extra) {
  return Object.assign({ first_name: "Zoe", last_name: "Rojas", email: "z@x.com", phone: "+525599998888", source: "triggui_god_v18k_form",
    website: "", t0: String(Date.now() - 6000) }, extra || {});
};

let pasadas = 0;
function prueba(nombre, fn) {
  try { fn(); pasadas++; console.log("  ✔ " + nombre); }
  catch (e) { console.log("  ✘ " + nombre + "\n    " + (e && e.stack || e)); process.exitCode = 1; }
}

console.log("Flujo sin intervención · Apps Script (Stripe y el formulario)");

prueba("la clave del puente: sin propiedad, corta o equivocada, no entra; y valida evento y tipo", function () {
  assert.strictEqual(J(entorno({ props: { STRIPE_PUENTE_CLAVE: null } }).ctx.stripePuente_({ clave: "", evento: ev(), tipo: "fallo" })).error, "clave");
  assert.strictEqual(J(entorno({ props: { STRIPE_PUENTE_CLAVE: "corta" } }).ctx.stripePuente_({ clave: "corta", evento: ev(), tipo: "fallo" })).error, "clave");
  const E = entorno();
  assert.strictEqual(J(E.ctx.stripePuente_({ clave: "x".repeat(40), evento: ev(), tipo: "fallo" })).error, "clave");
  assert.strictEqual(puente(E, { evento: "evt_x", tipo: "fallo" }).error, "evento");
  assert.strictEqual(puente(E, { tipo: "otra" }).error, "tipo");
  assert.strictEqual(E.correos.length, 0);
  assert.ok(!E.hojas["Stripe eventos"], "nada se anota sin clave ni con datos malos");
});

prueba("alta de quien estaba en prueba: miembro de $149, columna Stripe, «Ya eres miembro», WhatsApp de bienvenida y aviso", function () {
  const E = entorno();
  const r = puente(E, { tipo: "alta", email: "A@X.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149.00", moneda: "mxn" });
  assert.strictEqual(r.ok, true);
  const f = E.principal.filas[1];
  assert.strictEqual(f[14], "SUBSCRIBED_MEMBER " + HOY + " (pagó en Stripe; era SUBSCRIBED_TRIAL " + HOY + " 10:00)");
  assert.strictEqual(E.principal.filas[0][18], "Stripe", "la columna nace en la primera libre");
  assert.strictEqual(f[18], "cus_ANA123 · sub_ANA123");
  const c = alClient(E, "a@x.com");
  assert.strictEqual(c.length, 1);
  assert.strictEqual(c[0].asunto, "Ya eres miembro de Triggui");
  assert.ok(/^Hola, Ana:\n\nTu suscripción de Triggui ya está activa: tus libros te llegan cada semana\./.test(c[0].texto) &&
    /app\.triggui\.com\/espiral\//.test(c[0].texto));
  assert.ok(!/dos libros|2 por semana/i.test(c[0].texto), "no promete frecuencia");
  assert.deepStrictEqual([c[0].o.name, c[0].o.replyTo], [E.run("REMITENTE_DISPLAY_NAME"), E.run("REMITENTE_REPLY_TO")]);
  assert.deepStrictEqual(mensajes(E).map(function (m) { return [m.to, m.template.name, m.template.language.code, m.template.components[1].parameters[0].text]; }),
    [["525511111111", "triggui_bienvenida_libro", "es_MX", "Listo, Ana"]], "la bienvenida A con el nombre de la fila");
  const b = avisosABadir(E);
  assert.strictEqual(b.length, 1);
  assert.ok(/Nuevo miembro de Triggui \(\$149\): a@x\.com \(fila 2/.test(b[0].texto), b[0].texto);
  const bit = E.hojas["Stripe eventos"].filas;
  assert.deepStrictEqual(J(bit[0]), ["Fecha", "Evento", "Tipo", "Cliente", "Suscripción", "Correo", "Resultado", "Detalle"]);
  assert.deepStrictEqual([bit[1][2], bit[1][3], bit[1][4], bit[1][5], bit[1][6]], ["alta", "cus_ANA123", "sub_ANA123", "a@x.com", "ok"]);
});

prueba("el mismo aviso dos veces no hace nada; el mismo pago por sesión y por factura tampoco duplica", function () {
  const E = entorno();
  const id = ev();
  const datos = { clave: CLAVE, evento: id, tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" };
  assert.strictEqual(J(E.ctx.stripePuente_(datos)).ok, true);
  assert.deepStrictEqual(J(E.ctx.stripePuente_(datos)), { ok: true, repetido: true });
  const r = puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" });
  assert.deepStrictEqual(r, { ok: true, detalle: "ya era miembro" });
  assert.strictEqual(alClient(E, "a@x.com").length, 1);
  assert.strictEqual(avisosABadir(E).length, 1);
  assert.strictEqual(mensajes(E).length, 1);
});

prueba("alta de alguien que no estaba en la hoja: fila nueva de $129 con su teléfono, libro de la semana y aviso", function () {
  const E = entorno();
  const r = puente(E, { tipo: "alta", email: "nueva@x.com", nombre: "  ZOE   ROJAS PEREZ ", tel: "+52 55 9999 8888",
    cliente: "cus_NUEVA1", suscripcion: "sub_NUEVA1", plan: "129", monto: "129", moneda: "mxn" });
  assert.strictEqual(r.ok, true);
  const f = E.principal.filas[6];
  assert.deepStrictEqual([f[0], f[1], f[2], f[3], f[4], f[14]], ["ZOE", "ROJAS PEREZ", "nueva@x.com", "'+525599998888", "stripe",
    "SUBSCRIBED_MEMBER_129 " + HOY + " (pagó en Stripe)"]);
  assert.strictEqual(f[18], "cus_NUEVA1 · sub_NUEVA1");
  assert.deepStrictEqual(E.librosMandados, [["nueva@x.com", 7, "ZOE"]]);
  assert.ok(String(f[15]).length > 10, "el envío quedó registrado en la columna P");
  assert.ok(/Nuevo miembro de Triggui \(\$129\): nueva@x\.com\. No estaba en la hoja: quedó en la fila 7/.test(avisosABadir(E)[0].texto));
  assert.strictEqual(mensajes(E).length, 0, "pagar no es permiso de WhatsApp");
});

prueba("un monto que no es de $149 ni de $129 queda como $149 y se le avisa a Badir; sin correo, solo aviso", function () {
  const E = entorno();
  assert.strictEqual(puente(E, { tipo: "alta", email: "d@x.com", cliente: "cus_DI1234", plan: "otro", monto: "100.00", moneda: "mxn" }).ok, true);
  assert.ok(E.principal.filas[4][14].indexOf("SUBSCRIBED_MEMBER " + HOY) === 0);
  assert.ok(/no es de \$149 ni de \$129/.test(avisosABadir(E)[0].texto));
  const r = puente(E, { tipo: "alta", email: "", cliente: "cus_SIN123", plan: "149" });
  assert.deepStrictEqual([r.ok, r.error], [false, "sin_correo"]);
  assert.ok(/sin correo/.test(avisosABadir(E)[1].texto));
});

prueba("cambio de plan y correo en inglés: de $129 a $149, y quien tiene IDIOMA en inglés recibe «You're a Triggui member»", function () {
  const E = entorno();
  puente(E, { tipo: "alta", email: "e2@x.com", cliente: "cus_EVE123", suscripcion: "sub_EVE2", plan: "149" });
  assert.ok(E.principal.filas[5][14].indexOf("SUBSCRIBED_MEMBER " + HOY + " (pagó en Stripe; era SUBSCRIBED_MEMBER_129") === 0);
  puente(E, { tipo: "alta", email: "b@x.com", cliente: "cus_BOB123", suscripcion: "sub_BOB2", plan: "149" });
  const c = alClient(E, "b@x.com")[0];
  assert.strictEqual(c.asunto, "You're a Triggui member");
  assert.ok(/^Hi Bob,\n\nYour Triggui subscription is active: your books arrive every week\./.test(c.texto));
  assert.strictEqual(alClient(E, "e@x.com, e2@x.com").length + alClient(E, "e2@x.com").length, 1);
});

prueba("renovación: guarda el cliente, no molesta a nadie si sigue como miembro, devuelve a una prueba vencida y respeta una baja", function () {
  const E = entorno();
  assert.deepStrictEqual(puente(E, { tipo: "renovacion", email: "e2@x.com", cliente: "cus_EVE123", suscripcion: "sub_EVE1", plan: "129" }),
    { ok: true, detalle: "fila 6; sigue como miembro; Espiral: clave nueva mandada" }, "C843: el miembro sin clave la recibe al renovar");
  assert.strictEqual(E.principal.filas[5][18], "cus_EVE123 · sub_EVE1");
  assert.strictEqual(E.correos.length, 1);
  assert.deepStrictEqual([E.correos[0].to, E.correos[0].asunto], ["e@x.com,e2@x.com", "Tu Espiral de Triggui: tu clave de miembro"]);
  assert.ok(E.correos[0].texto.indexOf("#k=" + E.principal.filas[5][19]) !== -1 && /^[2-9A-HJ-NP-Z]{10}$/.test(E.principal.filas[5][19]));
  assert.ok(/^Hola:\n\nComo miembro de Triggui, tu Espiral es tuya/.test(E.correos[0].texto), "dos correos en la fila: sin nombre");
  assert.deepStrictEqual(puente(E, { tipo: "renovacion", email: "e2@x.com", cliente: "cus_EVE123", suscripcion: "sub_EVE1", plan: "129" }),
    { ok: true, detalle: "fila 6; sigue como miembro" }, "la siguiente renovación ya no le escribe");
  assert.strictEqual(E.correos.length, 1);
  const r = puente(E, { tipo: "renovacion", email: "d@x.com", cliente: "cus_DI1234", plan: "149" });
  assert.strictEqual(r.detalle, "fila 5; vuelve a ser miembro; Espiral: clave nueva mandada");
  assert.ok(E.principal.filas[4][14].indexOf("SUBSCRIBED_MEMBER " + HOY + " (renovó en Stripe; era SUBSCRIBED_EXPIRED") === 0);
  assert.strictEqual(puente(E, { tipo: "renovacion", email: "c@x.com", cliente: "cus_CY1234", plan: "149" }).detalle, "fila 4; dada de baja del correo");
  assert.ok(E.principal.filas[3][14].indexOf("UNSUBSCRIBED") === 0, "una baja del correo no se toca");
  const s = puente(E, { tipo: "renovacion", email: "nadie@x.com", cliente: "cus_NADIE1", plan: "149" });
  assert.deepStrictEqual([s.ok, s.error], [false, "sin_fila"]);
  assert.strictEqual(avisosABadir(E).length, 3);
  assert.deepStrictEqual(E.correos.filter(function (c) { return c.to !== "badir@triggui.com"; }).map(function (c) { return c.to; }), ["e@x.com,e2@x.com", "d@x.com"],
    "la renovación solo le escribe, una vez, a quien aún no tenía su clave de la Espiral (nunca a una baja ni a una fila que no existe)");
});

prueba("baja: por el cliente guardado deja de ser miembro; con otra suscripción vigente o sin fila, no toca nada y avisa", function () {
  const E = entorno();
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" });
  assert.strictEqual(puente(E, { tipo: "baja", cliente: "cus_ANA123", suscripcion: "sub_VIEJA9" }).detalle, "fila 2; tiene otra suscripción");
  assert.ok(E.principal.filas[1][14].indexOf("SUBSCRIBED_MEMBER") === 0);
  assert.strictEqual(puente(E, { tipo: "baja", cliente: "cus_ANA123", suscripcion: "sub_ANA123" }).detalle, "fila 2; ya no es miembro (cancelada)");
  assert.ok(E.principal.filas[1][14].indexOf("SUBSCRIBED_EXPIRED " + HOY + " (canceló en Stripe; era SUBSCRIBED_MEMBER " + HOY) === 0);
  assert.strictEqual(E.ctx.waPersonas_().personas.filter(function (p) { return p.fila === 2; }).length, 0, "ya no recibe WhatsApp los lunes");
  assert.strictEqual(E.ctx.getCapSemanal(E.principal.filas[1]), 0, "ni correo");
  const s = puente(E, { tipo: "baja", cliente: "cus_NADIE1", suscripcion: "sub_NADIE1" });
  assert.deepStrictEqual([s.ok, s.error], [false, "sin_fila"]);
  assert.ok(/Una suscripción en Stripe canceló \(cus_NADIE1\) y no está en la hoja de Triggui\. Si era de Triggui, quítale el estado de miembro a mano; si es de Trestme, no hay nada que hacer\./
    .test(avisosABadir(E).slice(-1)[0].texto), avisosABadir(E).slice(-1)[0].texto);
  assert.ok(/a@x\.com ya no es miembro: canceló en Stripe \(fila 2\)/.test(avisosABadir(E).slice(-2)[0].texto));
});

prueba("quien paga y detuvo los correos: si vuelve por el formulario recupera su plan, sin pagar otra vez; si canceló en Stripe, ya no", function () {
  const E = entorno(), f = E.principal.filas[1];
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "129" });
  f[14] = "UNSUBSCRIBED " + HOY + " (era " + f[14].slice(0, 60) + ")"; f[15] = "";
  const r = doPost(E, formulario({ email: "a@x.com" }));
  assert.strictEqual(r.result, "reactivated"); assert.strictEqual(f[14], "SUBSCRIBED_MEMBER_129 " + HOY + " (volvió; su plan seguía activo)");
  f[14] = "UNSUBSCRIBED " + HOY + " (era " + f[14].slice(0, 60) + ")";
  assert.strictEqual(puente(E, { tipo: "baja", cliente: "cus_ANA123", suscripcion: "sub_ANA123" }).detalle, "fila 2; ya no es miembro (cancelada); no recibía los correos");
  assert.strictEqual(f[14], "UNSUBSCRIBED " + HOY + " (canceló en Stripe)"); assert.ok(/ya no es miembro: canceló en Stripe \(fila 2\)\. Ya había dejado de recibir los correos\./.test(avisosABadir(E).slice(-1)[0].texto));
  assert.notStrictEqual(doPost(E, formulario({ email: "a@x.com" })).result, undefined); assert.ok(!/^SUBSCRIBED_MEMBER/.test(f[14]), "cancelado su plan, volver no lo regala: " + f[14]);
});

prueba("baja sin pago o pausada: deja de ser miembro con su motivo, y si después paga, vuelve; un aviso atrasado de una cancelada no la revive", function () {
  const E = entorno();
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" });
  assert.strictEqual(puente(E, { tipo: "baja", motivo: "sin_pago", cliente: "cus_ANA123", suscripcion: "sub_ANA123" }).detalle, "fila 2; ya no es miembro (sin_pago)");
  assert.ok(E.principal.filas[1][14].indexOf("SUBSCRIBED_EXPIRED " + HOY + " (quedó sin pagar en Stripe; era SUBSCRIBED_MEMBER") === 0);
  assert.strictEqual(puente(E, { tipo: "renovacion", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" }).detalle, "fila 2; vuelve a ser miembro");
  assert.ok(E.principal.filas[1][14].indexOf("SUBSCRIBED_MEMBER " + HOY + " (renovó en Stripe; era SUBSCRIBED_EXPIRED") === 0);
  puente(E, { tipo: "baja", motivo: "pausada", cliente: "cus_ANA123", suscripcion: "sub_ANA123" });
  assert.ok(E.principal.filas[1][14].indexOf("SUBSCRIBED_EXPIRED " + HOY + " (pausó en Stripe;") === 0);
  const F = entorno();
  puente(F, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" });
  puente(F, { tipo: "baja", cliente: "cus_ANA123", suscripcion: "sub_ANA123" });
  const tarde = puente(F, { tipo: "renovacion", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" });
  assert.strictEqual(tarde.detalle, "fila 2; aviso atrasado de una suscripción cancelada");
  assert.ok(F.principal.filas[1][14].indexOf("SUBSCRIBED_EXPIRED") === 0, "sigue fuera");
  const nueva = puente(F, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA999", plan: "129" });
  assert.strictEqual(nueva.ok, true, "una suscripción nueva sí la vuelve a hacer miembro");
  assert.ok(F.principal.filas[1][14].indexOf("SUBSCRIBED_MEMBER_129 " + HOY) === 0);
});

prueba("renovación con cambio de plan: corrige el tope y avisa; un monto «otro» no cambia nada", function () {
  const E = entorno();
  assert.strictEqual(puente(E, { tipo: "renovacion", email: "e2@x.com", cliente: "cus_EVE123", suscripcion: "sub_EVE1", plan: "149" }).detalle, "fila 6; cambió a $149; Espiral: clave nueva mandada");
  assert.ok(E.principal.filas[5][14].indexOf("SUBSCRIBED_MEMBER " + HOY + " (cambió de plan en Stripe; era SUBSCRIBED_MEMBER_129") === 0);
  assert.strictEqual(E.ctx.getCapSemanal(E.principal.filas[5]), 2);
  assert.ok(/e2@x\.com cambió de plan: ahora es miembro de \$149 \(fila 6\)/.test(avisosABadir(E)[0].texto));
  assert.strictEqual(puente(E, { tipo: "renovacion", email: "b@x.com", cliente: "cus_BOB123", plan: "129" }).detalle, "fila 3; cambió a $129; Espiral: clave nueva mandada");
  assert.strictEqual(E.ctx.getCapSemanal(E.principal.filas[2]), 1);
  assert.strictEqual(puente(E, { tipo: "renovacion", email: "b@x.com", cliente: "cus_BOB123", plan: "otro" }).detalle, "fila 3; sigue como miembro");
});

prueba("una suscripción con un monto que no es de Triggui solo avisa a Badir; no toca la hoja", function () {
  const E = entorno();
  const antes = J(E.principal.filas);
  const r = puente(E, { tipo: "ajeno", email: "cliente@trestme.com", cliente: "cus_TRES12", suscripcion: "sub_TRES12", monto: "5500.00", moneda: "mxn" });
  assert.deepStrictEqual(r, { ok: true, detalle: "no es de Triggui: no se tocó la hoja" });
  assert.deepStrictEqual(J(E.principal.filas), antes);
  assert.ok(/Llegó una suscripción nueva en Stripe por 5500\.00 MXN \(cliente@trestme\.com\)\. No es un monto de Triggui/.test(avisosABadir(E)[0].texto));
  assert.strictEqual(E.correos.length, 1, "al cliente no le llega nada");
});

prueba("cobro fallido: aviso a Badir con monto, intento y fecha del siguiente; nada cambia en la hoja", function () {
  const E = entorno();
  const antes = J(E.principal.filas);
  assert.strictEqual(puente(E, { tipo: "fallo", email: "b@x.com", cliente: "cus_BOB123", monto: "149.00", moneda: "mxn", intento: "2", siguiente: "2026-11-20" }).ok, true);
  assert.ok(/no pasó el cobro de b@x\.com \(149\.00 MXN, intento 2\)\. Stripe lo vuelve a intentar el 2026-11-20\./.test(avisosABadir(E)[0].texto));
  assert.deepStrictEqual(J(E.principal.filas), antes);
  puente(E, { tipo: "fallo", email: "b@x.com", monto: "149.00", moneda: "mxn", intento: "4" });
  assert.ok(/intento 4\)\. Stripe no tiene otro intento programado: revísalo en Stripe\./.test(avisosABadir(E)[1].texto), "sin fecha no promete otro intento");
});

prueba("si la hoja falla antes de escribir, contesta como pasajera y no se anota", function () {
  const E = entorno({ truena: true });
  const id = ev();
  const r = J(E.ctx.stripePuente_({ clave: CLAVE, evento: id, tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", plan: "149" }));
  assert.deepStrictEqual(r, { ok: false, error: "" });
  assert.strictEqual(E.hojas["Stripe eventos"].filas.length, 1, "solo el encabezado: no quedó como atendido");
  assert.strictEqual(E.correos.length, 0);
});

prueba("una falla a medio camino (el estado ya escrito, el correo truena): el reintento del mismo aviso termina lo que faltó", function () {
  const E = entorno({ fallaCorreoA: "a@x.com" });
  const datos = { clave: CLAVE, evento: ev(), tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" };
  assert.deepStrictEqual(J(E.ctx.stripePuente_(datos)), { ok: false, error: "" }, "pasajero: Stripe lo repite");
  const estado = E.principal.filas[1][14];
  assert.ok(estado.indexOf("SUBSCRIBED_MEMBER " + HOY + " (pagó en Stripe; era SUBSCRIBED_TRIAL") === 0, "el estado sí quedó escrito");
  assert.strictEqual(E.hojas["Stripe eventos"].filas.length, 1, "no quedó como atendido");
  assert.deepStrictEqual([alClient(E, "a@x.com").length, avisosABadir(E).length, mensajes(E).length], [0, 0, 0]);
  const r = J(E.ctx.stripePuente_(datos));   // el mismo aviso, otra vez
  assert.strictEqual(r.ok, true);
  assert.strictEqual(E.principal.filas[1][14], estado, "el estado no se reescribe: conserva lo que era antes");
  assert.deepStrictEqual([alClient(E, "a@x.com").length, avisosABadir(E).length, mensajes(E).length], [1, 1, 1], "correo, aviso y bienvenida: una vez cada uno");
  assert.strictEqual(E.hojas["Stripe eventos"].filas[1][6], "ok");
  assert.deepStrictEqual(J(E.ctx.stripePuente_(datos)), { ok: true, repetido: true }, "ya atendido");
  const F = entorno({ fallaCorreoA: "a@x.com" });   // y la factura de alta, con otro aviso, después de la falla de la sesión
  F.ctx.stripePuente_({ clave: CLAVE, evento: ev(), tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" });
  assert.strictEqual(puente(F, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" }).ok, true);
  assert.deepStrictEqual([alClient(F, "a@x.com").length, avisosABadir(F).length], [1, 1], "la factura termina lo que la sesión no pudo");
  assert.deepStrictEqual(puente(F, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" }),
    { ok: true, detalle: "ya era miembro" }, "y desde ahí, el atajo vale");
});

prueba("fila nueva cuyo libro de bienvenida no salió: el aviso a Badir lo dice, no lo da por hecho", function () {
  const E = entorno({ libroFalla: true });
  puente(E, { tipo: "alta", email: "nueva@x.com", nombre: "Zoe Rojas", cliente: "cus_NUEVA1", suscripcion: "sub_NUEVA1", plan: "149" });
  const aviso = avisosABadir(E)[0].texto;
  assert.ok(/No pude mandarle la bienvenida con el libro de la semana \(Sin quota Gmail \(restantes: 2\)\); le llega con el envío de la mañana\./.test(aviso), aviso);
  assert.ok(!/le mandé la bienvenida/.test(aviso));
  assert.ok(!E.principal.filas[6][15], "sin envío no se registra en la columna P");
});

prueba("sin cuota de correo no truena: la fila queda como miembro y el detalle lo dice", function () {
  const E = entorno({ cuota: 0 });
  const r = puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149" });
  assert.strictEqual(r.ok, true);
  assert.ok(/correo sin cuota/.test(r.detalle));
  assert.ok(E.principal.filas[1][14].indexOf("SUBSCRIBED_MEMBER") === 0);
});

prueba("doPost: action=stripe_puente pasa por el puente con su clave", function () {
  const E = entorno();
  assert.strictEqual(doPost(E, { action: "stripe_puente", clave: "mala", evento: ev(), tipo: "fallo" }).error, "clave");
  assert.strictEqual(doPost(E, { action: "stripe_puente", clave: CLAVE, evento: ev(), tipo: "fallo", email: "b@x.com" }).ok, true);
});

const EN_LA_HOJA = function (E, i) { const f = E.principal.filas[i]; return { estado: f[14], idioma: f[16] || "", wa: f[17] || "", perfil: (E.principal.filas[0].indexOf("PERFIL") < 0 ? "" : f[E.principal.filas[0].indexOf("PERFIL")]) || "" }; };
const deQue = function (E) { return mensajes(E).map(function (m) { return [m.to, m.template.name, m.template.language.code]; }); };

prueba("prueba nueva con la casilla y en inglés: fila en inglés, «sí prueba» y UN mensaje al momento, la plantilla de los lunes", function () {
  const E = entorno();
  const r = doPost(E, formulario({ wa_ok: "1", lang: "en", perfil: "adultos" }));
  assert.deepStrictEqual(r, { first_name: "Zoe", result: "new", correo: true, wa: true, perfil: "adultos" });
  const f = E.principal.filas[6];
  assert.deepStrictEqual([f[2], f[3], f[14].indexOf("SUBSCRIBED_TRIAL"), f[16], f[17]], ["z@x.com", "'+525599998888", 0, "en", "sí prueba " + HOY]);
  assert.deepStrictEqual(E.librosMandados, [["z@x.com", 7, "Zoe"]]);
  assert.deepStrictEqual(deQue(E), [["525599998888", "triggui_lunes", "en_US"]], "no la bienvenida, que promete uno cada semana");
  assert.ok(/utm_content=prueba$/.test(mensajes(E)[0].template.components[1].parameters[2].text), "con su propia marca para medir");
  assert.deepStrictEqual(J(E.hojas["WA envíos"].filas[1].slice(1, 2).concat(E.hojas["WA envíos"].filas[1].slice(5, 9))), ["prueba", "prueba", "wamid.B1", "aceptado", "libro-de-la-semana"]);
});

prueba("prueba nueva desde Kids con la casilla: perfil Kids antes de la bienvenida, y su mensaje es el de Kids", function () {
  const E = entorno();
  const r = doPost(E, formulario({ wa_ok: "1", perfil: "kids", source: "triggui_kids_form" }));
  assert.deepStrictEqual([r.result, r.wa, r.perfil], ["new", true, "kids"]);
  assert.deepStrictEqual(EN_LA_HOJA(E, 6), { estado: "SUBSCRIBED_TRIAL " + HOY, idioma: "", wa: "sí prueba " + HOY, perfil: "kids" });
  assert.deepStrictEqual(deQue(E), [["525599998888", "triggui_lunes_ninos", "es_MX"]]);
});

prueba("formulario nuevo sin la casilla: solo correo, y en español; si el correo no sale, lo dice", function () {
  const E = entorno();
  assert.deepStrictEqual(doPost(E, formulario()), { first_name: "Zoe", result: "new", correo: true, wa: false, perfil: "adultos" });
  const f = E.principal.filas[6];
  assert.deepStrictEqual([f[16] || "", f[17] || ""], ["", ""]);
  assert.strictEqual(mensajes(E).length, 0);
  assert.strictEqual(doPost(entorno({ libroFalla: true }), formulario()).correo, false);
});

prueba("con el WhatsApp apagado la prueba entra igual y no dice que le llegó", function () {
  const E = entorno({ props: { WA_BIENVENIDA: "" } });
  const r = doPost(E, formulario({ wa_ok: "1" }));
  assert.deepStrictEqual([r.result, r.wa, E.principal.filas[6][17]], ["new", false, "sí prueba " + HOY]);
});

prueba("ya recibe y llena el formulario: un solo mensaje si marcó la casilla; con otro número no se toca; su «sí» de siempre se queda", function () {
  const E = entorno();
  const filas = E.principal.filas;
  assert.deepStrictEqual(doPost(E, formulario({ email: "b@x.com", phone: "+14165550101", wa_ok: "1", perfil: "adultos" })), { first_name: "Zoe", result: "already_active", correo: false, wa: true, perfil: "adultos" });
  assert.strictEqual(filas[2][17], "sí prueba " + HOY);
  assert.strictEqual(doPost(E, formulario({ email: "b@x.com", phone: "+14165550101", wa_ok: "1" })).wa, false, "es uno solo: la segunda vez no sale otro");
  const eve = doPost(E, formulario({ email: "e@x.com", phone: "+525500000000", wa_ok: "1" }));
  assert.deepStrictEqual([eve.result, eve.wa, filas[5][3], filas[5][17]], ["already_active", false, "'+525555555555", ""], "con otro número no se toca");
  assert.deepStrictEqual([doPost(E, formulario({ email: "a@x.com", phone: "+525511111111", wa_ok: "1" })).wa, filas[1][17]], [true, "sí 2026-11-10"], "un «sí» de antes es más amplio y se queda");
  assert.deepStrictEqual(deQue(E), [["14165550101", "triggui_lunes", "en_US"], ["525511111111", "triggui_lunes", "es_MX"]]);
  assert.strictEqual(E.librosMandados.length, 0, "ya recibe: no se le manda otro correo");
});

prueba("su prueba ya terminó: lo dice, no manda nada y la hoja no cambia", function () {
  const E = entorno();
  const antes = J(E.principal.filas);
  assert.deepStrictEqual(doPost(E, formulario({ email: "d@x.com", phone: "+525544444444", wa_ok: "1" })), { first_name: "Zoe", result: "trial_ended", correo: false, wa: false, perfil: "adultos" });
  E.principal.filas[1][14] = "SUBSCRIBED_TRIAL 2026-06-01 10:00"; antes[1][14] = "SUBSCRIBED_TRIAL 2026-06-01 10:00";   // vencida y sin marcar todavía
  assert.strictEqual(doPost(E, formulario({ email: "a@x.com", phone: "+525511111111", wa_ok: "1" })).result, "trial_ended");
  assert.deepStrictEqual(J(E.principal.filas), antes);
  assert.deepStrictEqual([mensajes(E).length, E.librosMandados.length], [0, 0]);
});

prueba("de la base vieja o de una baja de esos correos: empieza su prueba hoy, con los datos, el idioma y el perfil que acaba de dar", function () {
  const E = entorno({ filas: filasBase().concat([fila("Viejo", "v@x.com", "'+525500001111", "", "", "")]) });
  const r = doPost(E, formulario({ email: "v@x.com", phone: "+525533334444", wa_ok: "1", lang: "en", perfil: "kids" }));
  assert.deepStrictEqual([r.result, r.correo, r.wa, r.perfil], ["new", true, true, "kids"]);
  assert.deepStrictEqual([E.principal.filas[6][0], E.principal.filas[6][1], E.principal.filas[6][3]], ["Zoe", "Rojas", "'+525533334444"]);
  assert.deepStrictEqual(EN_LA_HOJA(E, 6), { estado: "SUBSCRIBED_TRIAL " + HOY + " (ya estaba en la base)", idioma: "en", wa: "sí prueba " + HOY, perfil: "kids" });
  const c = doPost(E, formulario({ email: "c@x.com", phone: "+525533333333", wa_ok: "1" }));   // de baja desde octubre, sin origen: nunca tuvo prueba
  assert.deepStrictEqual([c.result, c.correo, c.wa], ["reactivated", true, true]);
  assert.strictEqual(E.principal.filas[3][14], "SUBSCRIBED_TRIAL " + HOY + " (volvió " + HOY + "; era UNSUBSCRIBED 2026-10-01)");
  assert.strictEqual(E.run('getCapSemanal(' + JSON.stringify(J(E.principal.filas[3])) + ')'), 2, "dos por semana, como promete la página");
});

prueba("de baja, pero vino del formulario: su prueba sigue con su fecha si no han pasado 28 días; si ya pasaron, a los planes", function () {
  const hace = function (dias) { return new Date(Date.now() - dias * 86400000); };
  const E = entorno();
  const cy = E.principal.filas[3]; cy[4] = "triggui_god_v18k_form"; cy[5] = hace(10); cy[14] = "UNSUBSCRIBED " + HOY;
  E.ctx.__f = cy[5]; cy[5] = E.run("new Date(__f.getTime())");   // una fecha del mismo mundo que el guion, como en Google
  assert.strictEqual(doPost(E, formulario({ email: "c@x.com", phone: "+525533333333" })).result, "reactivated");
  assert.ok(cy[14].indexOf("SUBSCRIBED_TRIAL " + hace(10).toISOString().slice(0, 10) + " (volvió ") === 0, cy[14]);
  const F = entorno(); const c2 = F.principal.filas[3]; c2[4] = "triggui_god_v18k_form"; F.ctx.__f = hace(40); c2[5] = F.run("new Date(__f.getTime())"); c2[14] = "UNSUBSCRIBED 2026-11-20";
  assert.strictEqual(doPost(F, formulario({ email: "c@x.com" })).result, "trial_ended"); assert.strictEqual(c2[14], "UNSUBSCRIBED 2026-11-20", "su baja se queda");
  const G = entorno(); const c3 = G.principal.filas[3]; c3[15] = new Date().toISOString();   // esta semana ya le llegó
  assert.strictEqual(doPost(G, formulario({ email: "c@x.com" })).result, "reactivated_capped"); assert.strictEqual(G.librosMandados.length, 0);
});

prueba("ya recibe adultos y se apunta en Kids (o al revés): su perfil cambia y le llega la de hoy, sin contar en su semana", function () {
  const E = entorno();
  const r = doPost(E, formulario({ email: "e2@x.com", phone: "+525555555555", perfil: "kids", wa_ok: "1" }));
  assert.deepStrictEqual([r.result, r.correo, r.wa, r.perfil], ["cambio", true, true, "kids"]);
  assert.strictEqual(EN_LA_HOJA(E, 5).perfil, "kids"); assert.ok(!E.principal.filas[5][15], "no cuenta en su semana: el jueves le sigue tocando");
  assert.strictEqual(E.principal.filas[5][14], "SUBSCRIBED_MEMBER_129 2026-10-01", "su plan no cambia");
  assert.deepStrictEqual(deQue(E), [["525555555555", "triggui_lunes_ninos", "es_MX"]]);
  assert.strictEqual(doPost(E, formulario({ email: "e2@x.com", phone: "+525555555555", perfil: "kids" })).result, "already_active");
  assert.deepStrictEqual([doPost(E, formulario({ email: "e2@x.com", perfil: "adultos" })).result, EN_LA_HOJA(E, 5).perfil], ["cambio", "adultos"]);
  assert.strictEqual(doPost(E, formulario({ email: "e2@x.com" })).result, "already_active", "una página vieja, sin perfil, no cambia nada");
});

prueba("si el alta truena, la página lo sabe y a Badir le llega quién fue; un puente que truena no manda ese aviso", function () {
  const E = entorno({ truena: true });
  assert.deepStrictEqual(doPost(E, formulario()), { result: "error" });
  const a = avisosABadir(E); assert.strictEqual(a.length, 1); assert.ok(/no se pudo guardar/.test(a[0].asunto) && /z@x\.com/.test(a[0].texto) && /tiempo agotado/.test(a[0].texto));
});

prueba("el portón antibot no escribe nada aunque venga la casilla", function () {
  const E = entorno();
  const antes = J(E.principal.filas);
  assert.strictEqual(doPost(E, formulario({ wa_ok: "1", website: "spam" })).result, "new");
  assert.strictEqual(doPost(E, formulario({ wa_ok: "1", t0: String(Date.now()) })).result, "new");
  assert.deepStrictEqual(J(E.principal.filas), antes);
  assert.strictEqual(mensajes(E).length, 0);
});

/* ─────────────── C823 (13 de diciembre de 2026): el Completo y el Anual incluyen WhatsApp ─────────────── */

prueba("C823, alta nueva del Completo con número: fila nueva con «sí» de hoy y la bienvenida por WhatsApp a ese número", function () {
  const E = entorno();
  const r = puente(E, { tipo: "alta", email: "nueva@x.com", nombre: "Zoe Rojas", tel: "+52 55 9999 8888",
    cliente: "cus_NUEVA2X", suscripcion: "sub_NUEVA2X", plan: "149", monto: "149", moneda: "mxn" });
  assert.strictEqual(r.ok, true);
  const f = E.principal.filas[6];
  assert.deepStrictEqual([f[2], f[3], f[14], f[17]], ["nueva@x.com", "'+525599998888", "SUBSCRIBED_MEMBER " + HOY + " (pagó en Stripe)", "sí " + HOY]);
  assert.deepStrictEqual(mensajes(E).map(function (m) { return [m.to, m.template.name, m.template.language.code]; }),
    [["525599998888", "triggui_bienvenida_libro", "es_MX"]]);
  assert.ok(/; WhatsApp: «sí» nuevo, por su pago; bienvenida mandada; Espiral: clave nueva en «Ya eres miembro»$/.test(r.detalle), r.detalle);
  assert.ok(/WhatsApp: «sí» nuevo, por su pago; bienvenida mandada\. Su «Ya eres miembro» lleva su clave de la Espiral \(nueva\)\.$/.test(avisosABadir(E)[0].texto), avisosABadir(E)[0].texto);
});

prueba("C823, el Anual ($1,490 llega como «149») también; sin número de Stripe no hay «sí», y el de $129 tampoco con número", function () {
  const E = entorno();
  puente(E, { tipo: "alta", email: "anual@x.com", nombre: "Ana Anual", tel: "+525588887777", cliente: "cus_ANUAL1", suscripcion: "sub_ANUAL1", plan: "149", monto: "1490", moneda: "mxn" });
  const sinTel = puente(E, { tipo: "alta", email: "sintel@x.com", nombre: "Sin Tel", tel: "", cliente: "cus_SINTEL1", suscripcion: "sub_SINTEL1", plan: "149" });
  const basico = puente(E, { tipo: "alta", email: "basico@x.com", nombre: "Bas Ico", tel: "+525577776666", cliente: "cus_BASICO1", suscripcion: "sub_BASICO1", plan: "129" });
  const viejo = puente(E, { tipo: "alta", email: "viejo@x.com", nombre: "Vie Jo", tel: "+525566665555", cliente: "cus_VIEJO1", suscripcion: "sub_VIEJO1", plan: "otro", monto: "100", moneda: "mxn" });
  const filas = E.principal.filas;
  assert.deepStrictEqual([6, 7, 8, 9].map(function (i) { return filas[i][17] || ""; }), ["sí " + HOY, "", "", ""],
    "el Anual con número sí; sin número, el de $129 y el plan viejo, no");
  assert.ok(!/WhatsApp/.test(sinTel.detalle + basico.detalle + viejo.detalle), "donde no aplica, el alta sigue como antes");
  assert.deepStrictEqual(mensajes(E).map(function (m) { return m.to; }), ["525588887777"]);
});

prueba("C823, quien ya estaba: con el mismo número, «sí» y bienvenida; sin teléfono o con otro, queda el que puso al pagar, y el aviso lo dice", function () {
  const E = entorno();
  const filas = E.principal.filas;
  // Bob ya era miembro de $149 sin «sí»; paga otra suscripción con su mismo número.
  const rb = puente(E, { tipo: "alta", email: "b@x.com", tel: "+1 416 555 0101", cliente: "cus_BOB222", suscripcion: "sub_BOB222", plan: "149" });
  assert.strictEqual(filas[2][17], "sí " + HOY);
  assert.ok(/WhatsApp: «sí» nuevo, por su pago; bienvenida mandada/.test(rb.detalle), rb.detalle);
  // Cy no tenía teléfono (y estaba de baja del correo): pagar lo hace miembro y su número de Stripe queda en la fila.
  const rc = puente(E, { tipo: "alta", email: "c@x.com", tel: "+525533332222", cliente: "cus_CY2222", suscripcion: "sub_CY2222", plan: "149" });
  assert.deepStrictEqual([filas[3][3], filas[3][17]], ["'+525533332222", "sí " + HOY]);
  assert.ok(/bienvenida mandada/.test(rc.detalle), rc.detalle);
  // Eve tenía otro número en su fila: el que pone al pagar, con el texto del permiso, es el bueno.
  const re = puente(E, { tipo: "alta", email: "e2@x.com", tel: "+525500000000", cliente: "cus_EVE222", suscripcion: "sub_EVE222", plan: "149" });
  assert.deepStrictEqual([filas[5][3], filas[5][17]], ["'+525500000000", "sí " + HOY]);
  assert.ok(/con el número que puso al pagar \(antes 52…55\); bienvenida mandada/.test(re.detalle), re.detalle);
  assert.ok(avisosABadir(E).some(function (c) { return /e2@x\.com[\s\S]*antes 52…55/.test(c.texto); }));
  assert.deepStrictEqual(mensajes(E).map(function (m) { return [m.to, m.template.language.code]; }),
    [["14165550101", "en_US"], ["525533332222", "es_MX"], ["525500000000", "es_MX"]], "Bob en inglés por su IDIOMA; Cy y Eve en español");
});

prueba("C823, quien ya tenía «sí» paga el Completo: no se reescribe ni se repite la bienvenida; una baja de WhatsApp no la tumba un pago sin número", function () {
  const E = entorno();
  const filas = E.principal.filas;
  puente(E, { tipo: "alta", email: "a@x.com", tel: "+525511111111", cliente: "cus_ANA222", suscripcion: "sub_ANA222", plan: "149" });
  assert.strictEqual(filas[1][17], "sí 2026-11-10", "su «sí» de antes se queda como estaba");
  assert.strictEqual(mensajes(E).length, 1, "una sola bienvenida");
  puente(E, { tipo: "alta", email: "a@x.com", tel: "+525511111111", cliente: "cus_ANA333", suscripcion: "sub_ANA333", plan: "149" });
  assert.strictEqual(mensajes(E).length, 1, "la bienvenida es una vez por número");
  filas[2][17] = "baja 2026-12-01";
  puente(E, { tipo: "alta", email: "b@x.com", tel: "", cliente: "cus_BOB333", suscripcion: "sub_BOB333", plan: "149" });
  assert.strictEqual(filas[2][17], "baja 2026-12-01", "sin número de Stripe no hay permiso nuevo");
});

prueba("C823, con la bienvenida apagada el «sí» se escribe igual y el aviso dice que la bienvenida está apagada", function () {
  const E = entorno({ props: { WA_BIENVENIDA: "" } });
  const r = puente(E, { tipo: "alta", email: "nueva@x.com", nombre: "Zoe Rojas", tel: "+525599998888", cliente: "cus_NUEVA3X", suscripcion: "sub_NUEVA3X", plan: "149" });
  assert.strictEqual(E.principal.filas[6][17], "sí " + HOY);
  assert.strictEqual(mensajes(E).length, 0);
  assert.ok(/bienvenida apagada; Espiral: clave nueva en «Ya eres miembro»$/.test(r.detalle), r.detalle);
});

/* ─────────────── 21 de diciembre de 2026: «si fue desde kids pues le llega kids» ─────────────── */

prueba("paga nuevo desde Kids: la fila nace en Kids antes de su bienvenida; correo, clave y WhatsApp de Kids", function () {
  const E = entorno();
  let perfilAlMandar = ""; const real = E.ctx.enviarTrigguiAUno;
  E.ctx.enviarTrigguiAUno = function (email, rowIdx, nombre) { perfilAlMandar = E.ctx.leerPerfilFila_(E.principal, rowIdx); return real(email, rowIdx, nombre); };
  const r = puente(E, { tipo: "alta", origen: "sesion", perfil: "kids", idioma: "es", email: "mama@x.com", nombre: "Zoe Rojas", tel: "+525599998888", cliente: "cus_KIDS01", suscripcion: "sub_KIDS01", plan: "149", monto: "149.00", moneda: "mxn" });
  assert.strictEqual(r.ok, true); assert.strictEqual(perfilAlMandar, "kids", "el perfil va antes que el libro");
  assert.deepStrictEqual(EN_LA_HOJA(E, 6), { estado: "SUBSCRIBED_MEMBER " + HOY + " (pagó en Stripe)", idioma: "", wa: "sí " + HOY, perfil: "kids" });
  assert.ok(/cuentos de Triggui Kids/.test(alClient(E, "mama@x.com")[0].texto), "su «Ya eres miembro» habla de Kids");
  assert.deepStrictEqual(deQue(E), [["525599998888", "triggui_bienvenida_kids", "es_MX"], ["525599998888", "triggui_lunes_ninos", "es_MX"]], "sin aprobar la suya, sale la de los lunes de Kids");
  assert.ok(/utm_content=bienvenida$/.test(mensajes(E)[1].template.components[1].parameters[2].text));
  assert.strictEqual(E.hojas["WA envíos"].filas.length, 2, "un solo renglón: le llegó uno");
  assert.ok(/Nuevo miembro de Triggui \(\$149, Kids\)/.test(avisosABadir(E)[0].texto));
  const F = entorno({ kidsAprobada: true });
  puente(F, { tipo: "alta", perfil: "kids", idioma: "en", email: "mom@x.com", nombre: "Zoe", tel: "+14165550199", cliente: "cus_KIDS02", suscripcion: "sub_KIDS02", plan: "149", monto: "1490.00", moneda: "mxn" });
  assert.deepStrictEqual(deQue(F), [["14165550199", "triggui_bienvenida_kids", "en_US"]], "aprobada, sale sola; y en inglés, porque pagó desde la página en inglés");
  assert.deepStrictEqual([EN_LA_HOJA(F, 6).idioma, EN_LA_HOJA(F, 6).perfil], ["en", "kids"]); assert.ok(/\$1,490 al año, Kids/.test(avisosABadir(F)[0].texto));
});

prueba("quien ya estaba: la página donde paga decide; sin marca, se queda el suyo", function () {
  const E = entorno(); E.principal.filas[1][15] = new Date().toISOString() + "," + new Date().toISOString();   // ya recibió dos de adultos esta semana
  const r = puente(E, { tipo: "alta", perfil: "kids", idioma: "es", email: "a@x.com", tel: "+525511111111", cliente: "cus_ANA777", suscripcion: "sub_ANA777", plan: "149" });
  assert.strictEqual(E.principal.filas[1][15], "", "su semana de Kids empieza de nuevo: mañana temprano le llega el suyo");
  assert.strictEqual(EN_LA_HOJA(E, 1).perfil, "kids"); assert.ok(/Pasó a Kids: pagó desde Kids/.test(r.detalle), r.detalle);
  assert.ok(/Espiral de tu familia/.test(alClient(E, "a@x.com")[0].texto));
  puente(E, { tipo: "alta", email: "a@x.com", tel: "", cliente: "cus_ANA778", suscripcion: "sub_ANA778", plan: "129" });
  assert.strictEqual(EN_LA_HOJA(E, 1).perfil, "kids", "sin marca, no cambia");
  puente(E, { tipo: "alta", perfil: "adultos", email: "a@x.com", tel: "", cliente: "cus_ANA779", suscripcion: "sub_ANA779", plan: "149" });
  assert.strictEqual(EN_LA_HOJA(E, 1).perfil, "adultos");
});

prueba("la factura llega antes que la sesión: espera; la sesión da de alta en Kids una sola vez y la factura queda resuelta", function () {
  const E = entorno();
  const pago = { email: "mama@x.com", nombre: "Zoe Rojas", tel: "+525599998888", cliente: "cus_CARR01", suscripcion: "sub_CARR01", plan: "149", monto: "149.00", moneda: "mxn" };
  const f = puente(E, Object.assign({ tipo: "alta", origen: "factura" }, pago));
  assert.deepStrictEqual(f, { ok: true, detalle: "en espera de la sesión de pago" }, "y no cuenta de más hacia afuera");
  assert.strictEqual(E.principal.filas.length, 6, "todavía nada en la hoja"); assert.strictEqual(E.correos.length + mensajes(E).length, 0);
  puente(E, Object.assign({ tipo: "alta", origen: "sesion", perfil: "kids", idioma: "es" }, pago));
  assert.deepStrictEqual([E.principal.filas.length, EN_LA_HOJA(E, 6).perfil, alClient(E, "mama@x.com").length, E.librosMandados.length], [7, "kids", 1, 1]);
  assert.deepStrictEqual(E.hojas["Stripe eventos"].filas.slice(1).map(function (x) { return x[6]; }), ["ok, por su sesión", "ok"]);
  E.run("stripeEnEspera_(new Date(Date.now() + 86400000))");
  assert.deepStrictEqual([E.principal.filas.length, E.librosMandados.length], [7, 1], "sin repetir nada");
});

prueba("la sesión nunca llega (una suscripción hecha a mano): pasados 15 minutos entra por su factura, con todo", function () {
  const E = entorno();
  puente(E, { tipo: "alta", origen: "factura", email: "mano@x.com", nombre: "Mano Rojas", tel: "+525566667777", cliente: "cus_MANO01", suscripcion: "sub_MANO01", plan: "149", monto: "149.00", moneda: "mxn" });
  assert.strictEqual(E.run("stripeEnEspera_()"), 0, "recién llegada, todavía espera"); assert.strictEqual(E.principal.filas.length, 6);
  assert.strictEqual(E.run("stripeEnEspera_(new Date(Date.now() + 16 * 60000))"), 1);
  assert.deepStrictEqual([E.principal.filas[6][2], E.principal.filas[6][3], E.principal.filas[6][17]], ["mano@x.com", "'+525566667777", "sí " + HOY]);
  const b = E.hojas["Stripe eventos"].filas[1]; assert.strictEqual(b[6], "ok"); assert.ok(/^por su factura; nueva fila 7; bienvenida/.test(b[7]), b[7]);
  assert.strictEqual(E.run("stripeEnEspera_(new Date(Date.now() + 90 * 60000))"), 0, "una sola vez");
  const tarde = puente(E, { tipo: "alta", origen: "sesion", perfil: "kids", email: "mano@x.com", tel: "+525566667777", cliente: "cus_MANO01", suscripcion: "sub_MANO01", plan: "149" });
  assert.strictEqual(tarde.detalle, "ya era miembro; pasó a Kids", "si la sesión llega tarde, solo corrige su perfil"); assert.strictEqual(EN_LA_HOJA(E, 6).perfil, "kids");
});

prueba("paga con otro correo y el mismo teléfono de una fila: entra, y a Badir se le dice en qué fila ya estaba", function () {
  const E = entorno();
  puente(E, { tipo: "alta", email: "otro@x.com", nombre: "Ana", tel: "+52 1 55 1111 1111", cliente: "cus_DOBLE1", suscripcion: "sub_DOBLE1", plan: "149" });
  assert.ok(/Ese teléfono ya estaba en la fila 2 con otro correo/.test(avisosABadir(E)[0].texto), avisosABadir(E)[0].texto);
});

prueba("quien se apuntó por WhatsApp y paga con ese número se queda en su misma fila, con su correo; le llega su libro ese día y «Sigues en Triggui»; Badir no tiene que borrar nada", function () {
  const hasta = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), solo = function (nombre, wa) { return fila(nombre, "", "'5215599990001", "", "es", wa); }, filas = filasBase().concat([solo("Zoe", "sí 2026-12-31 hasta " + hasta)]), E = entorno({ filas: filas }), n = filas.length;
  const r = puente(E, { tipo: "alta", email: "zoe@x.com", nombre: "Zoe Ruiz", tel: "+52 55 9999 0001", cliente: "cus_WHATS1", suscripcion: "sub_WHATS1", plan: "149" }), f = E.principal.filas[n - 1];
  assert.strictEqual(r.ok, true); assert.strictEqual(E.principal.filas.length, n, "ni una fila de más"); assert.deepStrictEqual([f[0], f[2], f[14].slice(0, 17), f[17]], ["Zoe", "zoe@x.com", "SUBSCRIBED_MEMBER", "sí " + HOY]); assert.deepStrictEqual(E.librosMandados, [["zoe@x.com", n, "Zoe"]], "su primer correo sale hoy");
  assert.strictEqual(alClient(E, "zoe@x.com").length, 1, "y «Ya eres miembro»"); const a = avisosABadir(E); assert.strictEqual(a.length, 1); assert.ok(/Nuevo miembro de Triggui \(\$149\): zoe@x\.com \(fila \d+, antes «solo WhatsApp»\)\./.test(a[0].texto) && !/quita la fila/.test(a[0].texto), a[0].texto);
  // la factura del mismo pago, el mes que sigue y la baja encuentran esa misma fila
  puente(E, { tipo: "renovacion", email: "zoe@x.com", cliente: "cus_WHATS1", suscripcion: "sub_WHATS1", plan: "149" }); puente(E, { tipo: "baja", motivo: "cancelada", cliente: "cus_WHATS1", suscripcion: "sub_WHATS1" }); assert.strictEqual(E.principal.filas.length, n); assert.ok(/^SUBSCRIBED_EXPIRED/.test(E.principal.filas[n - 1][14]));
  // ya se le habían acabado los 28 días y no tenía nombre: también; y si el Básico, sin WhatsApp, igual es su fila
  const F = entorno({ filas: filasBase().concat([solo("", "sí 2026-01-01 hasta 2026-01-29")]) }); puente(F, { tipo: "alta", email: "nuevo@x.com", nombre: "Leo Paz", tel: "5599990001", cliente: "cus_WHATS2", suscripcion: "sub_WHATS2", plan: "149" }); const g = F.principal.filas[n - 1]; assert.deepStrictEqual([g[0], g[2], g[17], F.principal.filas.length], ["Leo", "nuevo@x.com", "sí " + HOY, n]);
});

prueba("los ensayos corren lo de verdad a nombre de Badir y se limpian sin tocar lo demás; el teléfono no sale en el registro", function () {
  const E = entorno({ props: { WA_PRUEBA_TEL: "525587654321" } });
  const antes = J(E.principal.filas);
  const p = J(E.run("ensayoPagoKids()"));
  assert.deepStrictEqual([p.fila.perfil, p.fila.whatsapp, p.fila.claveDeEspiral, p.whatsapp.que, p.whatsapp.resultado, p.whatsapp.libro], ["kids", "sí " + HOY, true, "bienvenida kids", "aceptado", "cuento-de-la-semana"]);
  assert.ok(p.fila.estado.indexOf("SUBSCRIBED_MEMBER ") === 0);
  const q = J(E.run("ensayoPruebaAdultos()"));
  assert.deepStrictEqual([q.contesto.result, q.contesto.wa, q.fila.perfil, q.fila.whatsapp, q.whatsapp.que], ["new", true, "adultos", "sí prueba " + HOY, "prueba"]);
  assert.ok(E.correos.concat(E.librosMandados.map(function (l) { return { to: l[0] }; })).every(function (c) { return /^badir(\+ensayo-[a-z-]+)?@triggui\.com$/.test(c.to); }), "todo le llega a él");
  assert.ok(!/87654321/.test(E.logs.join(" ")), "su teléfono no sale en el registro");
  assert.deepStrictEqual(J(E.run("ensayoLimpiar()")), { filas: 2, stripe: 1, whatsapp: 2 });
  assert.deepStrictEqual(J(E.principal.filas).slice(1).map(function (f) { return f.slice(0, 18); }), antes.slice(1), "las filas de los demás quedan igual");
  assert.deepStrictEqual([E.hojas["Stripe eventos"].filas.length, E.hojas["WA envíos"].filas.length], [1, 1]);
});

// ═════════════════════════ 🌀 C843 · la Espiral de cada miembro ═════════════════════════
const colDe = function (E, nombre) { return E.principal.filas[0].indexOf(nombre); };
const claveDe = function (E, fila) { const v = E.principal.filas[fila - 1][colDe(E, "espiral_clave")]; return v === undefined ? "" : v; };
const FORMA = /^[2-9A-HJ-NP-Z]{10}$/;
function conPerfil(filas, perfiles) {   // agrega la columna PERFIL al final, con el perfil de cada fila (1-based)
  const f = filas.map(function (x) { return x.slice(); });
  f[0].push("PERFIL");
  for (let i = 1; i < f.length; i++) f[i][18] = perfiles[i + 1] || "";
  return f;
}

prueba("C843, al pagar quien estaba en prueba: «Ya eres miembro» lleva su clave, su liga y su botón; la clave queda escrita como texto", function () {
  const E = entorno();
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149.00", moneda: "mxn" });
  const col = colDe(E, "espiral_clave");
  assert.ok(col > 0, "la columna «espiral_clave» nace sola, escrita como la busca la bóveda");
  const clave = claveDe(E, 2);
  assert.ok(FORMA.test(clave), clave);
  assert.strictEqual(E.principal.formatos["2:" + (col + 1)], "@", "la celda queda como texto");
  const c = alClient(E, "a@x.com");
  assert.strictEqual(c.length, 1);
  assert.strictEqual(c[0].asunto, "Ya eres miembro de Triggui");
  assert.ok(c[0].texto.indexOf("Tu suscripción de Triggui ya está activa: tus libros te llegan cada semana.\n\nY tu Espiral ya es tuya:") !== -1, c[0].texto);
  assert.ok(c[0].texto.indexOf("Entra a tu Espiral: https://app.triggui.com/espiral/#k=" + clave + "\nTu clave de miembro: " + clave + "\nGuárdala:") !== -1, c[0].texto);
  assert.ok(c[0].o.htmlBody.indexOf('href="https://app.triggui.com/espiral/#k=' + clave + '"') !== -1 && c[0].o.htmlBody.indexOf("Entrar a mi Espiral") !== -1 &&
    c[0].o.htmlBody.indexOf(">" + clave + "<") !== -1, "el HTML trae el botón y la clave");
  assert.ok(!/[—–]/.test(c[0].texto), "sin rayas largas");
  assert.ok(/Su «Ya eres miembro» lleva su clave de la Espiral \(nueva\)\./.test(avisosABadir(E)[0].texto), avisosABadir(E)[0].texto);
});

prueba("C843, Kids e inglés: la Espiral de la familia, en su idioma", function () {
  const filas = conPerfil(filasBase(), { 2: "kids", 3: "kids" });
  filas[1][14] = "SUBSCRIBED_TRIAL " + HOY + " 10:00";
  const E = entorno({ filas: filas });
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149", moneda: "mxn" });
  const es = alClient(E, "a@x.com")[0];
  assert.ok(es.texto.indexOf("los cuentos de Triggui Kids les llegan cada semana.") !== -1 && es.texto.indexOf("Y la Espiral de tu familia ya es tuya:") !== -1 &&
    es.texto.indexOf("toquen la carita de corazones en la app de Kids y se guarda") !== -1 && es.texto.indexOf("Entra a la Espiral de tu familia: https://app.triggui.com/mi/#k=") !== -1, es.texto);
  assert.ok(es.o.htmlBody.indexOf("Entrar a nuestra Espiral") !== -1 && es.o.htmlBody.indexOf('href="https://app.triggui.com/mi/#k=') !== -1,
    "Kids entra a los guardados de la familia, no a la hélice de las ediciones de adultos");
  puente(E, { tipo: "renovacion", email: "b@x.com", cliente: "cus_BOB123", plan: "149" });   // Bob: miembro, Kids y en inglés, sin clave
  const en = alClient(E, "b@x.com")[0];
  assert.strictEqual(en.asunto, "Your family's Triggui Spiral: your member key");
  assert.ok(en.texto.indexOf("Hi Bob,\n\nAs a Triggui member, your family's Spiral is yours:") === 0 && en.texto.indexOf("Open your family's Spiral: https://app.triggui.com/mi/#k=" + claveDe(E, 3)) !== -1, en.texto);
});

prueba("C843, quien no estaba en la hoja también recibe «Ya eres miembro» con su clave, además del libro de la semana", function () {
  const E = entorno();
  puente(E, { tipo: "alta", email: "nueva@x.com", nombre: "Zoe Rojas", cliente: "cus_NUEVA1", suscripcion: "sub_NUEVA1", plan: "149", monto: "149", moneda: "mxn" });
  assert.deepStrictEqual(E.librosMandados, [["nueva@x.com", 7, "Zoe"]]);
  const c = alClient(E, "nueva@x.com");
  assert.strictEqual(c.length, 1);
  assert.strictEqual(c[0].asunto, "Ya eres miembro de Triggui");
  assert.ok(FORMA.test(claveDe(E, 7)) && c[0].texto.indexOf("#k=" + claveDe(E, 7)) !== -1);
});

prueba("C843, una clave que ya existe no se cambia; una pausada («off:») no se toca ni se manda; el mismo pago dos veces no escribe de nuevo", function () {
  const filas = filasBase().map(function (f) { return f.slice(); });
  filas[0].push("Stripe", "espiral_clave");
  filas[1][19] = "MIRA234QUE"; filas[5][19] = "off:EVEPAUSA";
  const E = entorno({ filas: filas });
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149", moneda: "mxn" });
  assert.strictEqual(claveDe(E, 2), "MIRA234QUE");
  assert.ok(alClient(E, "a@x.com")[0].texto.indexOf("#k=MIRA234QUE") !== -1);
  assert.ok(/clave de la Espiral \(la que ya tenía\)/.test(avisosABadir(E)[0].texto));
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149", moneda: "mxn" });
  assert.strictEqual(alClient(E, "a@x.com").length, 1, "el mismo pago avisado dos veces no repite el correo");
  E.principal.filas[5][14] = "SUBSCRIBED_TRIAL " + HOY + " 10:00";
  puente(E, { tipo: "alta", email: "e@x.com", cliente: "cus_EVE123", suscripcion: "sub_EVE9", plan: "149", monto: "149", moneda: "mxn" });
  assert.strictEqual(claveDe(E, 6), "off:EVEPAUSA", "la pausada no se toca");
  const eve = alClient(E, "e@x.com")[0];
  assert.ok(eve && eve.texto.indexOf("#k=") === -1 && eve.texto.indexOf("Espiral") === -1, "sin Espiral en su «Ya eres miembro»");
  assert.ok(/clave de la Espiral está pausada/.test(avisosABadir(E).slice(-1)[0].texto));
});

prueba("C843, sin cuota para «Ya eres miembro», la clave nueva no se queda: nadie tiene una clave que no recibió", function () {
  const E = entorno({ cuota: 2 });
  const r = puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149", moneda: "mxn" });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(claveDe(E, 2), "");
  assert.ok(/Espiral: sin cuota/.test(r.detalle), r.detalle);
});

prueba("C843, el ensayo cuenta y solo le escribe a Badir (el resumen y cuatro muestras); de verdad, cada miembro sin clave recibe la suya una sola vez", function () {
  const E = entorno();
  const antes = J(E.principal.filas);
  const cta = J(E.ctx.espiralClavesEnsayo());
  assert.deepStrictEqual(J(E.principal.filas), antes, "el ensayo no toca la hoja");
  assert.deepStrictEqual([cta.miembros, cta.conClave, cta.sinClave], [2, 0, 2]);
  assert.ok(E.correos.every(function (c) { return c.to === "badir@triggui.com"; }));
  assert.deepStrictEqual(E.correos.map(function (c) { return c.asunto; }), ["🌀 Ensayo de la Espiral: 2 miembros sin clave",
    "[Muestra] Tu Espiral de Triggui: tu clave de miembro", "[Muestra] La Espiral de tu familia en Triggui: tu clave de miembro",
    "[Muestra] Your Triggui Spiral: your member key", "[Muestra] Your family's Triggui Spiral: your member key"]);
  assert.ok(E.correos[0].texto.indexOf("Cuota de correo que queda hoy, ya sin los cinco correos de este ensayo: 85 ") !== -1, E.correos[0].texto);
  assert.ok(E.correos.slice(1).every(function (c) { return c.texto.indexOf("EJEMPLO234") !== -1 && c.texto.indexOf("#k=") === -1 && c.o.htmlBody.indexOf("#k=") === -1; }),
    "las muestras llevan la clave de ejemplo, nunca una de verdad, y su liga no la lleva (no le cambia a Badir la suya)");
  const r = J(E.ctx.espiralClavesEnviar());
  assert.strictEqual(r.mandados, 2);
  assert.deepStrictEqual(E.correos.filter(function (c) { return c.to !== "badir@triggui.com"; }).map(function (c) { return [c.to, c.asunto]; }),
    [["b@x.com", "Your Triggui Spiral: your member key"], ["e@x.com,e2@x.com", "Tu Espiral de Triggui: tu clave de miembro"]]);
  assert.ok(FORMA.test(claveDe(E, 3)) && FORMA.test(claveDe(E, 6)) && claveDe(E, 3) !== claveDe(E, 6));
  assert.strictEqual(claveDe(E, 2), "", "la prueba no es miembro: no recibe clave");
  assert.strictEqual(claveDe(E, 4), "", "la baja no recibe clave");
  const otra = J(E.ctx.espiralClavesEnviar());
  assert.strictEqual(otra.mandados, 0, "la segunda corrida no le escribe a nadie");
});

prueba("C843, la corrida masiva no escribe en una fila que se movió (el envío semanal borra repetidas): esa queda para la siguiente", function () {
  const E = entorno();
  const mandar = E.ctx.MailApp.sendEmail;
  let movida = false;
  E.ctx.MailApp.sendEmail = function (to) {
    mandar.apply(this, arguments);
    if (to === "b@x.com" && !movida) { movida = true; E.principal.filas.splice(1, 1); }   // se borra la fila 2 (Ana): todas suben una
  };
  const r = J(E.ctx.espiralClavesEnviar());
  assert.strictEqual(r.mandados, 1);
  assert.strictEqual(r.pendientes, 1, "Eve ya no estaba en la fila 6: no se escribió nada ahí");
  const col = E.principal.filas[0].indexOf("espiral_clave") + 1;
  const claves = E.principal.filas.slice(1).map(function (f) { return [f[2], String(f[col - 1] || "")]; });
  assert.deepStrictEqual(claves.filter(function (c) { return c[1]; }).map(function (c) { return c[0]; }), ["b@x.com"], "solo Bob tiene clave, en su propia fila");
  assert.ok(/Quedan 1 para la siguiente corrida/.test(avisosABadir(E).slice(-1)[0].texto));
  const otra = J(E.ctx.espiralClavesEnviar());
  assert.strictEqual(otra.mandados, 1);
  assert.ok(FORMA.test(String(E.principal.filas[4][col - 1])) && E.principal.filas[4][2] === "e@x.com, e2@x.com", "la siguiente corrida se la da a Eve, en su fila nueva");
});

prueba("C843, si un correo de clave no sale, su clave nueva se borra (en la corrida masiva y en la puerta) y la siguiente vez sí llega", function () {
  const E = entorno({ fallaCorreoA: "b@x.com" });
  const r = J(E.ctx.espiralClavesEnviar());
  assert.deepStrictEqual([r.mandados, r.pendientes], [1, 1]);
  assert.strictEqual(claveDe(E, 3), "", "Bob no recibió su correo: su clave no se queda");
  assert.ok(FORMA.test(claveDe(E, 6)));
  const otra = J(E.ctx.espiralClavesEnviar());
  assert.deepStrictEqual([otra.mandados, otra.pendientes], [1, 0]);
  assert.ok(FORMA.test(claveDe(E, 3)) && alClient(E, "b@x.com")[0].texto.indexOf("#k=" + claveDe(E, 3)) !== -1);
  const P = entorno({ fallaCorreoA: "b@x.com", cache: true });
  assert.deepStrictEqual(doPost(P, { action: "espiral_reenviar", email: "b@x.com", website: "", dt: "5000" }), { ok: true });
  assert.strictEqual(claveDe(P, 3), "", "desde la puerta, tampoco se queda una clave que no salió");
});

prueba("C844, el antibot del formulario mide con el reloj del teléfono: un reloj adelantado ya no deja fuera a nadie", function () {
  const E = entorno();
  const hay = function (correo) { return E.principal.filas.some(function (f) { return String(f[2]).toLowerCase() === correo; }); };
  const adelantado = String(Date.now() + 5 * 60 * 1000);   // un teléfono con el reloj 5 minutos adelantado
  assert.strictEqual(doPost(E, formulario({ email: "antes@x.com", t0: adelantado })).result, "new");
  assert.strictEqual(hay("antes@x.com"), false, "así se perdía: «new» en pantalla y ninguna fila (la página vieja, sin «dt»)");
  assert.strictEqual(doPost(E, formulario({ email: "reloj@x.com", t0: adelantado, dt: "8000" })).result, "new");
  assert.strictEqual(hay("reloj@x.com"), true, "con «dt», el mismo teléfono entra");
  assert.strictEqual(doPost(E, formulario({ email: "rapido@x.com", dt: "1200" })).result, "new");
  assert.strictEqual(hay("rapido@x.com"), false, "menos de 3 segundos con la página abierta: máquina");
  assert.strictEqual(doPost(E, formulario({ email: "sint0@x.com", t0: "", dt: "9000" })).result, "new");
  assert.strictEqual(hay("sint0@x.com"), false, "sin «t0» sigue siendo máquina, aunque traiga «dt»");
  assert.strictEqual(doPost(E, formulario({ email: "raro@x.com", dt: "-5" })).result, "new");
  assert.strictEqual(hay("raro@x.com"), true, "un «dt» que no es número se ignora y se mide como antes (aquí, 6 segundos)");
  assert.strictEqual(doPost(E, formulario({ email: "trampa@x.com", website: "http://spam", dt: "9000" })).result, "new");
  assert.strictEqual(hay("trampa@x.com"), false);
});

prueba("C843, la puerta pide la clave: al miembro le llega; a quien no lo es, nada; la respuesta es siempre la misma, con antibot y tope", function () {
  const E = entorno({ cache: true });
  const pide = function (extra) { return doPost(E, Object.assign({ action: "espiral_reenviar", email: "B@x.com", website: "", dt: "6000" }, extra || {})); };
  assert.deepStrictEqual(pide(), { ok: true });
  assert.strictEqual(alClient(E, "b@x.com").length, 1);
  assert.ok(FORMA.test(claveDe(E, 3)) && alClient(E, "b@x.com")[0].texto.indexOf("#k=" + claveDe(E, 3)) !== -1);
  assert.deepStrictEqual(pide(), { ok: true });
  assert.strictEqual(alClient(E, "b@x.com").length, 1, "el mismo correo no la recibe otra vez antes de 10 minutos");
  assert.deepStrictEqual(pide({ email: "a@x.com" }), { ok: true });
  assert.deepStrictEqual(pide({ email: "nadie@x.com" }), { ok: true });
  assert.deepStrictEqual(pide({ email: "e2@x.com", website: "http://spam" }), { ok: true });
  assert.deepStrictEqual(pide({ email: "e2@x.com", dt: "800" }), { ok: true });
  assert.deepStrictEqual(pide({ email: "e2@x.com", dt: "" }), { ok: true });
  assert.strictEqual(E.correos.filter(function (c) { return c.to !== "b@x.com"; }).length, 0, "ni la prueba, ni un desconocido, ni un robot reciben nada");
  assert.deepStrictEqual(pide({ email: " E2@X.com " }), { ok: true });
  const aEve = alClient(E, "e2@x.com");
  assert.strictEqual(aEve.length, 1, "la clave va solo al correo que la pidió, no a todos los de su celda");
  assert.ok(FORMA.test(claveDe(E, 6)) && aEve[0].texto.indexOf("#k=" + claveDe(E, 6)) !== -1);
  assert.strictEqual(alClient(E, "e@x.com, e2@x.com").length + alClient(E, "e@x.com,e2@x.com").length, 0);
  assert.deepStrictEqual(pide({ email: "no-es-correo" }), { ok: false, error: "correo" });
});

prueba("C843, la clave: 10 signos del alfabeto sin 0/O ni 1/I, todas distintas, y todo el alfabeto en uso", function () {
  const E = entorno();
  const vistas = new Set(), signos = new Set();
  for (let i = 0; i < 2000; i++) { const k = E.ctx.espiralClaveNueva_(); assert.ok(FORMA.test(k), k); vistas.add(k); k.split("").forEach(function (s) { signos.add(s); }); }
  assert.strictEqual(vistas.size, 2000);
  assert.strictEqual(signos.size, 32);
});

// Qué Espiral lleva cada correo de la semana, y lo demás que ve cada persona: experiments/correo/prueba-correo.js (22 de diciembre de 2026).
prueba("«Ya eres miembro» lleva «Mi plan» (el portal de Stripe) y ningún emoji; la clave mandada después, no", function () {
  const E = entorno(); E.run('IDIOMA_ENVIO_ACTUAL = "es";');
  ["es", "en"].forEach(function (lang) { [false, true].forEach(function (kids) {
    const alta = E.ctx.espiralCorreo_({ nombre: "Ana", lang: lang, kids: kids, clave: "ABCDEFGHJK", motivo: "alta" }), clave = E.ctx.espiralCorreo_({ nombre: "Ana", lang: lang, kids: kids, clave: "ABCDEFGHJK", motivo: "clave" });
    assert.ok(alta.html.indexOf(E.run("URL_MI_PLAN")) !== -1 && alta.texto.indexOf(E.run("URL_MI_PLAN")) !== -1 && alta.html.indexOf(lang === "en" ? ">My plan<" : ">Mi plan<") !== -1, lang);
    assert.ok(clave.html.indexOf("billing.stripe.com") === -1);
    [alta, clave].forEach(function (m) { assert.ok(!/[\u{1F000}-\u{1FAFF}\u2014\u2013]/u.test(m.asunto + m.texto + m.html), m.texto); });
  }); });
});

prueba("C1164, la app pregunta si un teléfono es de quien paga: solo lee, y la clave va solo si nació con ese pago", function () {
  const E = entorno(), pide = function (q) { return E.ctx.stripePuente_(Object.assign({ clave: CLAVE, tipo: "clave" }, q)); }, foto = function () { return JSON.stringify([E.principal.filas || E.principal.datos || null, E.correos || null]); };
  assert.strictEqual(JSON.stringify(pide({ cliente: "cus_ANA123", email: "nadie@x.com" })), JSON.stringify({ ok: false, error: "espera" }), "su alta todavía no llega");
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149.00", moneda: "mxn" }); const clave = claveDe(E, 2), antes = foto();
  assert.strictEqual(JSON.stringify(pide({ cliente: "cus_ANA123", email: "a@x.com" })), JSON.stringify({ ok: true, miembro: true, c: clave }), "recién pagó: su clave nueva");
  assert.strictEqual(JSON.stringify(pide({ cliente: "cus_OTRO99", email: "A@X.com " })), JSON.stringify({ ok: true, miembro: true, c: "" }), "por su correo se sabe que paga, pero la clave no sale");
  assert.strictEqual(JSON.stringify(pide({ k: clave.toLowerCase() })), JSON.stringify({ ok: true, miembro: true })); assert.strictEqual(JSON.stringify(pide({ k: "NOEXISTE99" })), JSON.stringify({ ok: true, miembro: false })); assert.strictEqual(pide({ k: "a b" }).error, "pedido");
  assert.strictEqual(E.ctx.stripePuente_({ clave: "otra", tipo: "clave", k: clave }).error, "clave", "sin la clave del puente, nada"); assert.strictEqual(foto(), antes, "no escribió nada ni mandó nada");
  puente(E, { tipo: "baja", motivo: "cancelada", cliente: "cus_ANA123", suscripcion: "sub_ANA123" }); assert.strictEqual(JSON.stringify(pide({ cliente: "cus_ANA123", email: "a@x.com" })), JSON.stringify({ ok: true, miembro: false, c: "" }), "dejó de pagar"); assert.strictEqual(pide({ k: clave }).miembro, false);
});
prueba("C1164, quien ya tenía su Espiral y paga de nuevo: se sabe que paga, y su clave le llega solo a su correo", function () {
  const E = entorno(); puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149.00", moneda: "mxn" }); puente(E, { tipo: "baja", motivo: "cancelada", cliente: "cus_ANA123", suscripcion: "sub_ANA123" });
  puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA777", suscripcion: "sub_ANA777", plan: "149", monto: "149.00", moneda: "mxn" });
  assert.strictEqual(JSON.stringify(E.ctx.stripePuente_({ clave: CLAVE, tipo: "clave", cliente: "cus_ANA777", email: "a@x.com" })), JSON.stringify({ ok: true, miembro: true, c: "" }));
});

prueba("C1164, a quien ya paga: el ensayo solo le escribe a Badir; de verdad, a cada miembro con su clave, una vez", function () {
  const E = entorno(); puente(E, { tipo: "alta", email: "a@x.com", cliente: "cus_ANA123", suscripcion: "sub_ANA123", plan: "149", monto: "149.00", moneda: "mxn" }); const clave = claveDe(E, 2), antes = E.correos.length;
  let c = E.ctx.appAbiertaEnsayo(); const ens = E.correos.slice(antes); assert.ok(ens.length === 5 && ens.every(function (m) { return m.to === E.run("DIAG_EMAIL"); }), "solo a Badir"); assert.ok(!ens.some(function (m) { return /#k=/.test(m.texto + m.o.htmlBody); }), "sin clave"); assert.ok(c.listos >= 1 && c.mandados === 0);
  ens.slice(1).forEach(function (m) { assert.ok(!/[\u{1F000}-\u{1FAFF}\u2014\u2013]/u.test(m.asunto + m.texto) && !/undefined|null/.test(m.texto + m.o.htmlBody), m.texto); }); assert.ok(/Para ti se abren todos: ya vienen en tu plan, y sigues pagando lo mismo\./.test(ens[1].texto), ens[1].texto);
  const n = E.correos.length; c = E.ctx.appAbiertaEnviar(); const van = E.correos.slice(n).filter(function (m) { return m.to !== E.run("DIAG_EMAIL"); }), suyo = van.filter(function (m) { return m.to === "a@x.com"; }); assert.strictEqual(suyo.length, 1); assert.ok(suyo[0].texto.indexOf("https://app.triggui.com/#k=" + clave) !== -1 && suyo[0].o.htmlBody.indexOf("https://app.triggui.com/#k=" + clave) !== -1, suyo[0].texto); assert.strictEqual(van.length, c.mandados);
  const d = E.correos.length; c = E.ctx.appAbiertaEnviar(); assert.strictEqual(E.correos.slice(d).filter(function (m) { return m.to !== E.run("DIAG_EMAIL"); }).length, 0, "no llega dos veces"); assert.ok(c.yaLesLlego >= 1);
});

console.log((process.exitCode ? "FALLÓ" : "Todo en verde") + ": " + pasadas + " pruebas pasadas.");
