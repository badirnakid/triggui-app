/* ══════════════════ 🎭 ENSAYOS · la experiencia completa, solo a Badir (21 de diciembre de 2026) ══════════════════
 * Corren de verdad lo mismo que corre cuando alguien paga o se apunta a la prueba: la fila, su perfil, su idioma, su «sí»,
 * los correos y el WhatsApp. Pero a nombre de Badir: a su correo con «+ensayo-…» y a su número (WA_PRUEBA_TEL, que aquí no
 * se escribe en ningún registro). Sirven para ver lo mismo que ve la persona. Lo único que no ensayan es Stripe (la tarjeta
 * y su aviso firmado): eso se ve con un pago real.
 *
 *   ensayoPagoKids()     paga el Completo desde la página de Kids      ensayoPagoAdultos()     desde la de adultos
 *   ensayoPruebaKids()   se apunta en Kids con la casilla marcada      ensayoPruebaAdultos()   en la portada
 *   ensayoLimpiar()      quita de las hojas todo lo que dejaron los ensayos
 *   ensayoCorreos()      el correo de esta semana como lo ve cada quien (cuatro muestras, con una fila inventada)
 *   ensayoUltimoDia()    el correo del último día de la prueba (adultos y Kids, en español y en inglés)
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

/** El correo de esta semana como lo ven cuatro personas distintas. Filas inventadas: no toca la hoja ni la semana de nadie. */
function ensayoCorreos() {
  const dia = function (n) { return Utilities.formatDate(new Date(Date.now() - n * 86400000), Session.getScriptTimeZone(), "yyyy-MM-dd"); };
  return ensayoMuestras_([["prueba, le quedan 20 días", "SUBSCRIBED_TRIAL " + dia(8), "adultos", "es"], ["prueba, le quedan 5 días", "SUBSCRIBED_TRIAL " + dia(23), "adultos", "es"],
    ["miembro de Completo", "SUBSCRIBED_MEMBER " + dia(30), "adultos", "es"], ["Kids, miembro", "SUBSCRIBED_MEMBER " + dia(30), "kids", "es"]].map(function (q) {
      return { que: q[0], perfil: q[2], idioma: q[3], arma: function () {
        const base = prepararEmailParaEnvio(), fila = [];
        if (!base.ok) throw new Error(base.reason);
        for (let i = 0; i < SENDS_WEEK_COL; i++) fila.push("");
        fila[0] = "Badir"; fila[2] = DIAG_EMAIL; fila[UNSUBSCRIBE_COL - 1] = q[1];
        const p = piezasDeFila_({ fila: fila, enc: [], correo: DIAG_EMAIL, nombre: "Badir", libro: base.libro, vista: base.vista });
        return { asunto: p.asunto || base.subject, texto: ponerPiezas_(base.finalPlain, p.plano), html: ponerPiezas_(base.finalHTML, p.html), imagenes: base.inlineImages };
      } };
    }));
}

/** El correo del último día, con los libros más recientes de cada catálogo. */
function ensayoUltimoDia() {
  const cats = cargarCatalogosSegundo_(), indice = indiceDeLibros_(cats);
  return ensayoMuestras_([["adultos", "es"], ["kids", "es"], ["adultos", "en"], ["kids", "en"]].map(function (q) {
    return { que: "último día, " + q[0] + ", " + (q[1] === "en" ? "inglés" : "español"), perfil: q[0], idioma: q[1], arma: function () {
      const fichas = (q[0] === "kids" ? cats.kids : cats.manual).filter(function (b) { return b && b._slug; }).slice(0, FIN_PRUEBA_LIBROS).map(fichaLibro_).reverse();
      return ultimoDiaCorreo_({ nombre: "Badir", correo: DIAG_EMAIL, hoy: true, libros: librosRecibidos_([fichas.join(",")], [LIBROS_HEADER], indice, q[1] === "en") });
    } };
  }));
}

function ensayoMuestras_(muestras) {
  const sv = [IDIOMA_ENVIO_ACTUAL, PERFIL_ENVIO_ACTUAL, EMAIL_ENVIO_ACTUAL], r = [];
  muestras.forEach(function (m) {
    try {
      if (MailApp.getRemainingDailyQuota() < 12) throw new Error("poca cuota de correo hoy");   // deja lugar a las altas y a los pagos de hoy
      IDIOMA_ENVIO_ACTUAL = m.idioma; PERFIL_ENVIO_ACTUAL = m.perfil; EMAIL_ENVIO_ACTUAL = DIAG_EMAIL;
      const c = m.arma(), op = { htmlBody: c.html.replace(/\{\{[A-Z_]+\}\}/g, ""), name: REMITENTE_DISPLAY_NAME, replyTo: REMITENTE_REPLY_TO };
      op.inlineImages = c.imagenes || logoEnLinea_();
      GmailApp.sendEmail(DIAG_EMAIL, "[Muestra: " + m.que + "] " + c.asunto, c.texto.replace(/\{\{[A-Z_]+\}\}/g, ""), op);
      r.push(m.que + ": mandada");
    } catch (e) { r.push(m.que + ": no salió (" + e.message + ")"); }
  });
  IDIOMA_ENVIO_ACTUAL = sv[0]; PERFIL_ENVIO_ACTUAL = sv[1]; EMAIL_ENVIO_ACTUAL = sv[2];
  Logger.log(r.join("\n"));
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
