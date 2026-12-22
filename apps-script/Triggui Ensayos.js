/* ══════════════════ 🎭 ENSAYOS · la experiencia completa, solo a Badir (21 de diciembre de 2026) ══════════════════
 * Corren de verdad lo mismo que corre cuando alguien paga o se apunta a la prueba: la fila, su perfil, su idioma, su «sí»,
 * los correos y el WhatsApp. Pero a nombre de Badir: a su correo con «+ensayo-…» y a su número (WA_PRUEBA_TEL, que aquí no
 * se escribe en ningún registro). Sirven para ver lo mismo que ve la persona. Lo único que no ensayan es Stripe (la tarjeta
 * y su aviso firmado): eso se ve con un pago real.
 *
 *   ensayoPagoKids()     paga el Completo desde la página de Kids      ensayoPagoAdultos()     desde la de adultos
 *   ensayoPruebaKids()   se apunta en Kids con la casilla marcada      ensayoPruebaAdultos()   en la portada
 *   ensayoLimpiar()      quita de las hojas todo lo que dejaron los ensayos
 *
 * Mandan mensajes de verdad (a Badir): piden su go. Usan del cartero doPost, DIAG_EMAIL, SHEET_NAME y perfilDeFila_; de
 * Stripe, stripePuente_; y de WhatsApp, waProp_, waTel_, waClaveTel_ y waEstado.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */

function ensayoPagoKids() { return ensayoPago_("kids"); }
function ensayoPagoAdultos() { return ensayoPago_("adultos"); }
function ensayoPruebaKids() { return ensayoPrueba_("kids"); }
function ensayoPruebaAdultos() { return ensayoPrueba_("adultos"); }

function ensayoPago_(perfil) {
  const tel = ensayoTel_(), correo = ensayoCorreo_("pago-" + perfil), id = "ENSAYO" + Date.now();
  const r = stripePuente_({ clave: waProp_("STRIPE_PUENTE_CLAVE", ""), evento: "evt_" + id, tipo: "alta", origen: "sesion", perfil: perfil, idioma: "es",
    email: correo, nombre: "Badir Ensayo", tel: tel, cliente: "cus_" + id, suscripcion: "sub_" + id, plan: "149", monto: "149.00", moneda: "mxn" });
  return ensayoVer_(correo, r);
}

function ensayoPrueba_(perfil) {
  const tel = ensayoTel_(), correo = ensayoCorreo_("prueba-" + perfil);
  const salida = doPost({ parameter: { first_name: "Badir", last_name: "Ensayo", email: correo, phone: "+" + waTel_(tel), perfil: perfil, lang: "es", wa_ok: "1",
    source: "ensayo", website: "", t0: String(Date.now() - 60000), dt: "60000" } });
  return ensayoVer_(correo, JSON.parse(salida.getContent()));
}

function ensayoTel_() {
  const tel = waProp_("WA_PRUEBA_TEL", "");
  if (!waTel_(tel)) throw new Error("Falta WA_PRUEBA_TEL en las propiedades del script.");
  return tel;
}

/** badir@triggui.com → badir+ensayo-pago-kids@triggui.com: llega al mismo buzón. */
function ensayoCorreo_(que) { return String(DIAG_EMAIL).replace("@", "+ensayo-" + que + "@"); }

/** Cómo quedó: lo que contestó, la fila y el WhatsApp que salió. Sin teléfonos en el registro. */
function ensayoVer_(correo, respuesta) {
  const libro = SpreadsheetApp.getActiveSpreadsheet(), data = libro.getSheetByName(SHEET_NAME).getDataRange().getValues(), enc = data[0] || [];
  const f = data.filter(function (x) { return String(x[2]).toLowerCase() === correo; })[0];
  const de = function (nombre) { const c = columnaPorEncabezado_(enc, nombre); return c && f ? String(f[c - 1] || "") : ""; };
  const envios = libro.getSheetByName("WA envíos"), clave = waClaveTel_(waProp_("WA_PRUEBA_TEL", ""));
  const wa = envios ? envios.getDataRange().getValues().filter(function (x) { return waClaveTel_(x[2]) === clave; }).pop() : null;
  const r = { contesto: respuesta, fila: f ? { estado: String(f[UNSUBSCRIBE_COL - 1]), perfil: perfilDeFila_(f, enc), idioma: de("IDIOMA") || "es", whatsapp: de("WHATSAPP"),
    claveDeEspiral: !!de("ESPIRAL_CLAVE"), libroPorCorreo: String(f[9] || ""), edicion: String(f[13] || "") } : null,
    whatsapp: wa ? { edicion: String(wa[1]), que: String(wa[5]), idioma: String(wa[4]), resultado: String(wa[7]), libro: String(wa[8]) } : null,
    cuotaDeCorreo: MailApp.getRemainingDailyQuota() };
  Logger.log(JSON.stringify(r, null, 1));
  return r;
}

/** Quita lo que dejaron los ensayos: sus filas en la hoja, sus renglones en «Stripe eventos» y, en «WA envíos», los que
 *  salieron al momento al número de Badir (si se quedaran, su bienvenida de verdad ya no saldría). */
function ensayoLimpiar() {
  const libro = SpreadsheetApp.getActiveSpreadsheet(), clave = waClaveTel_(waProp_("WA_PRUEBA_TEL", ""));
  const usuario = String(DIAG_EMAIL).split("@")[0].toLowerCase() + "+ensayo-", dominio = "@" + String(DIAG_EMAIL).split("@")[1].toLowerCase();
  const quita = function (nombre, es) {
    const h = libro.getSheetByName(nombre);
    if (!h) return 0;
    const data = h.getDataRange().getValues();
    let n = 0;
    for (let i = data.length - 1; i >= 1; i--) if (es(data[i])) { h.deleteRow(i + 1); n++; }
    return n;
  };
  const r = {
    filas: quita(SHEET_NAME, function (f) { const c = String(f[2]).trim().toLowerCase(); return c.indexOf(usuario) === 0 && c.slice(-dominio.length) === dominio; }),
    stripe: quita("Stripe eventos", function (f) { return String(f[1]).indexOf("evt_ENSAYO") === 0; }),
    whatsapp: quita("WA envíos", function (f) { return (String(f[1]) === "bienvenida" || String(f[1]) === "prueba") && !!clave && waClaveTel_(f[2]) === clave; })
  };
  Logger.log("Ensayos quitados: " + JSON.stringify(r));
  return r;
}
