/* ══════════════════ 💳 STRIPE · los pagos de Triggui sin intervención (V1) ══════════════════
 * triggui.com/api/stripe recibe los avisos firmados de Stripe, se queda solo con los de Triggui (por su monto)
 * y los pasa aquí por el puente (doPost, action=stripe_puente, con la clave STRIPE_PUENTE_CLAVE):
 *
 *   alta        pago completado (o factura de alta pagada): la fila queda como miembro de $149
 *               (SUBSCRIBED_MEMBER) o de $129 (SUBSCRIBED_MEMBER_129), con su fecha.
 *               Si la fila no existe, se crea (source «stripe») y recibe la bienvenida con el libro de la
 *               semana. Si ya existía, recibe el correo «Ya eres miembro». Si dio permiso de WhatsApp
 *               («sí» en la columna WhatsApp), también la bienvenida por WhatsApp (una vez por número).
 *               El Completo y el Anual incluyen WhatsApp: su liga de pago pide el número con el texto del permiso,
 *               y con él se escribe el «sí» y sale la bienvenida (C823, stripeWa_). Ese número manda sobre el de la fila.
 *               Quien paga desde la página de Kids (o desde un correo Kids) entra en Kids, y desde la de adultos, en
 *               adultos: la liga de pago lleva su marca («kids-es», «adultos-en») en client_reference_id, y esa marca
 *               solo viene en el aviso de la sesión de pago. Por eso decide la sesión: si la factura del mismo pago llega
 *               antes, espera («en espera» en la hoja). Si la sesión no llega en 15 minutos (una suscripción hecha a mano
 *               en Stripe), la atiende stripeEnEspera_, con el siguiente aviso o con el envío de la mañana.
 *   renovacion  la factura del mes (o de un cambio de plan) pagada: se guarda el cliente de Stripe en la fila
 *               (así se encuentra cuando cancele); si cambió de plan, se corrige su tope; si no estaba como
 *               miembro, vuelve a serlo. Una baja del correo (UNSUBSCRIBED) no se toca: se le avisa a Badir.
 *               Un aviso atrasado de una suscripción ya cancelada no la revive.
 *   baja        la suscripción terminó, quedó sin pagar o se pausó: la fila deja de ser miembro
 *               (SUBSCRIBED_EXPIRED, con el motivo), así que ya no recibe correo ni WhatsApp.
 *   fallo       un cobro no pasó: aviso a Badir.
 *   ajeno       una suscripción nueva en Stripe con un monto que no es de Triggui (la cuenta también cobra los
 *               servicios de Trestme): no se toca la hoja; solo se le avisa a Badir, por si era de Triggui.
 *
 * Reglas:
 *   · Cada aviso se atiende una sola vez (hoja «Stripe eventos»); uno repetido contesta ok sin hacer nada.
 *   · Lo que no se puede resolver solo (sin correo, sin fila) le llega a Badir por correo, queda anotado
 *     y se contesta como definitivo: Stripe no lo repite.
 *   · Una falla a medio camino (hojas, correo) no se anota: se contesta como pasajera y Stripe repite el aviso.
 *     El reintento termina lo que faltó (el correo al cliente, la bienvenida, el aviso a Badir), porque el atajo
 *     «ya era miembro» solo vale cuando el alta de esa suscripción quedó anotada como ok.
 *
 * Columna «Stripe» (nace sola en la primera columna libre): «cus_… · sub_…».
 * Propiedad del script: STRIPE_PUENTE_CLAVE (la misma que en Vercel; 32 caracteres o más).
 * Usa del cartero: SHEET_NAME, UNSUBSCRIBE_COL, DIAG_EMAIL, REMITENTE_DISPLAY_NAME, REMITENTE_REPLY_TO,
 * parseEmailsFromCell, isRowUnsubscribed, enviarTrigguiAUno, recordSend, leerIdiomaFila y sanitizarNombre.
 * Y del módulo de WhatsApp: waHoja_, waColumna_, waLeerPermiso_, waPermisoPago_, waBienvenida_, waClaveTel_ y waIguales_.
 * 🌀 C843: al pagar, la clave de la Espiral (espiralAsegurarClave_ y espiralCorreo_ del cartero) va en «Ya eres miembro»,
 * también para quien no estaba en la hoja; al renovar, quien aún no tenía clave la recibe una vez.
 * ══════════════════════════════════════════════════════════════════════════════════════════ */

const STRIPE_HOJA_EVENTOS = "Stripe eventos";
const STRIPE_ENC_EVENTOS = ["Fecha", "Evento", "Tipo", "Cliente", "Suscripción", "Correo", "Resultado", "Detalle"];
const STRIPE_COL = "STRIPE";
const STRIPE_TIPOS = ["alta", "renovacion", "baja", "fallo", "ajeno"];
const STRIPE_MOTIVOS_BAJA = { cancelada: "canceló en Stripe", sin_pago: "quedó sin pagar en Stripe", pausada: "pausó en Stripe" };
const STRIPE_ESPERA = "en espera";
const STRIPE_ESPERA_MS = 15 * 60 * 1000;   // lo que se espera a la sesión de pago antes de atender el alta por su factura
const STRIPE_PLANES_CON_WHATSAPP = { "149": true };   // C823: el Completo y el Anual (los dos llegan como «149»); el de $129 no

/** doPost(action=stripe_puente). Devuelve { ok, error?, detalle? } para triggui.com/api/stripe. */
function stripePuente_(p) {
  const clave = String(PropertiesService.getScriptProperties().getProperty("STRIPE_PUENTE_CLAVE") || "");
  if (clave.length < 32 || !waIguales_(String((p && p.clave) || ""), clave)) return { ok: false, error: "clave" };
  if (String(p.tipo || "") === "clave") { try { return stripeClave_(p); } catch (e) { Logger.log("Stripe clave: " + (e && e.message)); return { ok: false, error: "" }; } }   // no es un aviso de Stripe: es la app, que pregunta
  const evento = String(p.evento || "");
  if (!/^evt_[A-Za-z0-9]{8,}$/.test(evento)) return { ok: false, error: "evento" };
  const tipo = String(p.tipo || "");
  if (STRIPE_TIPOS.indexOf(tipo) === -1) return { ok: false, error: "tipo" };
  const d = {
    tipo: tipo,
    evento: evento,
    email: String(p.email || "").trim().toLowerCase(),
    nombre: String(p.nombre || "").replace(/\s+/g, " ").trim().slice(0, 80),
    tel: String(p.tel || "").replace(/[^\d+]/g, "").slice(0, 20),
    cliente: /^cus_[A-Za-z0-9]{4,}$/.test(String(p.cliente || "")) ? String(p.cliente) : "",
    suscripcion: /^sub_[A-Za-z0-9]{4,}$/.test(String(p.suscripcion || "")) ? String(p.suscripcion) : "",
    plan: ["149", "129"].indexOf(String(p.plan || "")) !== -1 ? String(p.plan) : "otro",
    motivo: STRIPE_MOTIVOS_BAJA[String(p.motivo || "")] ? String(p.motivo) : "cancelada",
    monto: String(p.monto || "").replace(/[^\d.]/g, "").slice(0, 12),
    moneda: String(p.moneda || "").replace(/[^a-z]/gi, "").toUpperCase().slice(0, 3),
    intento: String(p.intento || "").replace(/\D/g, "").slice(0, 3),
    siguiente: String(p.siguiente || "").replace(/[^\d-]/g, "").slice(0, 10),
    origen: String(p.origen || "") === "factura" ? "factura" : "sesion",
    perfil: perfilNormal_(p.perfil),                       // «kids», «adultos» o "" (sin marca)
    idioma: p.idioma === "en" || p.idioma === "es" ? p.idioma : ""
  };
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) d.email = "";
  let bitacora, r;
  try {
    bitacora = waHoja_(STRIPE_HOJA_EVENTOS, STRIPE_ENC_EVENTOS);
    const previos = bitacora.getDataRange().getValues().slice(1);
    if (previos.some(function (f) { return String(f[1]) === evento; })) return { ok: true, repetido: true };
    if (tipo === "alta" && d.origen === "factura" && d.suscripcion && !stripeAltaAnotada_(previos, d.suscripcion)) r = stripeEsperar_(d);
    else if (tipo === "alta") r = stripeAlta_(d, previos);
    else if (tipo === "renovacion") r = stripeRenovacion_(d);
    else if (tipo === "baja") r = stripeBaja_(d);
    else if (tipo === "fallo") r = stripeFallo_(d);
    else r = stripeAjeno_(d);
  } catch (e) {
    Logger.log("Stripe " + tipo + " " + evento + ": " + (e && e.message));
    return { ok: false, error: "" };   // sin nombre de error: triggui.com lo toma como pasajero y Stripe lo repite
  }
  try {
    bitacora.appendRow([new Date(), evento, tipo, d.cliente, d.suscripcion, d.email, r.espera ? STRIPE_ESPERA : (r.ok ? "ok" : r.error), String(r.detalle || "").slice(0, 300)]);
  } catch (e) { Logger.log("Stripe: no pude anotar " + evento + ": " + (e && e.message)); }
  if (r.espera) return { ok: true, detalle: "en espera de la sesión de pago" };
  try { stripeEnEspera_(); } catch (e) { Logger.log("Stripe, altas en espera: " + (e && e.message)); }
  return r;
}

/** 🎟 C1164 (2 de enero de 2027): la app pregunta, por triggui.com/api/pase, si un teléfono es de quien paga. Con «k», por la clave de su Espiral; sin ella, por quien pagó en ese teléfono: su cliente de Stripe o su correo.
 *  Devuelve { ok, miembro, c }. «c» es la clave de su Espiral, y va solo si nació con ese pago (así lo anotó su alta): a quien ya tenía una no se le da por aquí, porque cualquiera puede pagar con un correo ajeno.
 *  Si su alta todavía no llega a la hoja: { ok: false, error: "espera" }. Solo lee: no escribe, no manda nada y no lo anota en la bitácora. */
function stripeClave_(p) {
  const data = stripeHoja_().getDataRange().getValues(), enc = data[0] || [], colK = espiralColumna_(null, enc, false), k = String(p.k || "").trim();
  if (k) {
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(k)) return { ok: false, error: "pedido" };
    return { ok: true, miembro: !!colK && data.slice(1).some(function (f) { const c = espiralLeerCelda_(f[colK - 1]).clave; return !!c && waIguales_(c.toUpperCase(), k.toUpperCase()) && stripeEsMiembro_(f[UNSUBSCRIBE_COL - 1]); }) };
  }
  const cliente = /^cus_[A-Za-z0-9]{4,}$/.test(String(p.cliente || "")) ? String(p.cliente) : "", email = String(p.email || "").trim().toLowerCase(), colS = waColumna_(enc, STRIPE_COL);
  const fila = (cliente && colS && stripeFilaPorCliente_(data, colS, cliente)) || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && stripeFilaPorCorreo_(data, email)) || 0;
  if (!fila) return { ok: false, error: "espera" };
  if (!stripeEsMiembro_(data[fila - 1][UNSUBSCRIBE_COL - 1])) return { ok: true, miembro: false, c: "" };
  const nacio = !!cliente && waHoja_(STRIPE_HOJA_EVENTOS, STRIPE_ENC_EVENTOS).getDataRange().getValues().some(function (f) { return String(f[2]) === "alta" && String(f[3]) === cliente && /Espiral: clave nueva/.test(String(f[7])); });
  return { ok: true, miembro: true, c: nacio && colK ? espiralLeerCelda_(data[fila - 1][colK - 1]).clave : "" };
}

/* ─────────────────────────────── a quien ya paga, el día que la app empieza a cobrar (C1164) ─────────────────────────────── */

/** Dice una sola cosa: para ti se abren todos. Su botón deja a ese teléfono reconocido: la liga lleva su clave después del #, que no viaja a ningún servidor. */
function appAbiertaCorreo_(op) {
  const n = sanitizarNombre(op.nombre || ""), en = op.lang === "en", kids = !!op.kids, c = TRIGGUI_STYLE_CONFIG, z = cajaTonos_(kids);
  const liga = "https://app.triggui.com/" + (kids ? "kids/" : "") + (en ? "?lang=en" : "") + (op.muestra ? "" : "#k=" + encodeURIComponent(String(op.clave || "")));   // la muestra de Badir no lleva clave
  const T = en ? {
    asunto: kids ? "For your family, the whole app is open" : "For you, the whole app is open", hola: n ? "Hi " + n + "," : "Hi,",
    dice: (kids ? "From today, the Triggui app opens one story free every Monday. For your family, they all open: " : "From today, the Triggui app opens one book free every Monday. For you, they all open: ") + "they come with your plan, and you keep paying the same.",
    caja: "Your app", toca: "Tap it once and your phone will know you.", boton: kids ? "Open our app" : "Open my app", pie: "For anything, just reply to this email."
  } : {
    asunto: kids ? "Para ustedes, la app se abre completa" : "Para ti, la app se abre completa", hola: n ? "Hola, " + n + ":" : "Hola:",
    dice: (kids ? "Desde hoy, la app de Triggui abre gratis un cuento cada lunes. Para ustedes se abren todos: " : "Desde hoy, la app de Triggui abre gratis un libro cada lunes. Para ti se abren todos: ") + "ya vienen en tu plan, y sigues pagando lo mismo.",
    caja: kids ? "Su app" : "Tu app", toca: kids ? "Tóquenla una vez y el teléfono ya los reconoce." : "Tócala una vez y tu teléfono ya te reconoce.", boton: kids ? "Abrir nuestra app" : "Abrir mi app", pie: "Para cualquier cosa, responde este correo."
  };
  const texto = ([T.hola, "", T.dice, "", T.toca, T.boton + ": " + liga, "", T.pie].join("\n") + piePlano_(en)).replace("{{AJUSTES}}", "").replace(/\s+$/, "\n");
  const cuerpo = parrafo_(_esc(T.hola)) + parrafo_(_esc(T.dice)) + `<div style="margin:0 0 22px 0;">` + cajaDeTriggui_(_esc(T.caja), _esc(T.toca),
    `<div style="font-size:0;line-height:1;"><a href="${_esc(liga)}" target="_blank" style="display:inline-block;margin:0 0 20px 0;padding:${kids ? "10px 22px" : "12px 24px"};background:${z.boton};color:#111111;${z.orilla}font-family:${c.sans};font-size:14px;line-height:1.25;font-weight:600;text-decoration:none;border-radius:999px;">${_esc(T.boton)}</a></div>`, kids) + "</div>" +
    parrafo_(_esc(T.pie), "font-size:14px;color:#5B6070;");
  return { asunto: T.asunto, texto: texto, html: cartaHTML_({ en: en, cuerpo: cuerpo }) };
}

/** Ensayo: cuenta a quién le llegaría y le manda a Badir las cuatro muestras, sin clave. No le escribe a nadie más. */
function appAbiertaEnsayo() { return appAbierta_(false); }
/** De verdad, solo con el go de Badir: a cada miembro con su clave, una vez. Se puede correr dos veces: a quien ya le llegó, no le llega otra vez. */
function appAbiertaEnviar() { return appAbierta_(true); }
function appAbierta_(enviar) {
  const sheet = stripeHoja_(), data = sheet.getDataRange().getValues(), enc = data[0] || [], colK = espiralColumna_(sheet, enc, false), P = PropertiesService.getScriptProperties(), ya = String(P.getProperty("APP_ABIERTA_YA") || "").split(",").filter(Boolean);
  const huella = function (e) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "app " + e).slice(0, 6).map(function (b) { return ("0" + ((b + 256) % 256).toString(16)).slice(-2); }).join(""); };
  const cuenta = { miembros: 0, listos: 0, sinClave: 0, yaLesLlego: 0, mandados: 0, pendientes: 0 }, manda = function (para, m) { MailApp.sendEmail(para, m.asunto, m.texto, { htmlBody: m.html, inlineImages: logoEnLinea_(), name: REMITENTE_DISPLAY_NAME, replyTo: REMITENTE_REPLY_TO }); };
  for (let i = 1; i < data.length; i++) {
    if (!stripeEsMiembro_(data[i][UNSUBSCRIBE_COL - 1])) continue; cuenta.miembros++; const clave = colK ? espiralLeerCelda_(data[i][colK - 1]).clave : "", correos = parseEmailsFromCell(data[i][2]);
    if (!clave || !correos.length) { cuenta.sinClave++; continue; } const h = huella(String(correos[0]).toLowerCase()); if (ya.indexOf(h) !== -1) { cuenta.yaLesLlego++; continue; } cuenta.listos++; if (!enviar) continue;
    if (MailApp.getRemainingDailyQuota() < correos.length + 3) { cuenta.pendientes++; continue; } let lang = "es"; try { lang = leerIdiomaFila(sheet, i + 1) || "es"; } catch (e) {}
    try { manda(correos.join(","), appAbiertaCorreo_({ nombre: correos.length > 1 ? "" : data[i][0], lang: lang, kids: perfilDeFila_(data[i], enc) === "kids", clave: clave })); ya.push(h); P.setProperty("APP_ABIERTA_YA", ya.join(",")); cuenta.mandados++; } catch (e) { cuenta.pendientes++; Logger.log("App abierta: fila " + (i + 1) + " sin correo: " + (e && e.message)); }
  }
  const dice = "Miembros: " + cuenta.miembros + ". " + (enviar ? "Les llegó: " + cuenta.mandados + ". Pendientes: " + cuenta.pendientes : "Les llegaría: " + cuenta.listos) + ". Ya les había llegado: " + cuenta.yaLesLlego + ". Sin clave o sin correo: " + cuenta.sinClave + ".";
  MailApp.sendEmail(DIAG_EMAIL, (enviar ? "La app, abierta para quien ya paga: " + cuenta.mandados : "Ensayo: la app, abierta para quien ya paga"), dice);
  if (!enviar) [[false, "es"], [true, "es"], [false, "en"], [true, "en"]].forEach(function (v) { const m = appAbiertaCorreo_({ nombre: "Badir", lang: v[1], kids: v[0], muestra: true }); m.asunto = "[Muestra] " + m.asunto; manda(DIAG_EMAIL, m); });
  Logger.log(dice); return cuenta;
}

/* ─────────────────────────────── la factura que llega antes que la sesión ─────────────────────────────── */

function stripeAltaAnotada_(previos, suscripcion) {
  return !!suscripcion && previos.some(function (f) {
    return String(f[2]) === "alta" && String(f[4]) === suscripcion && String(f[6]) === "ok";
  });
}

/** No hace nada todavía: deja en la hoja lo que hace falta para atender el alta después, si la sesión de pago no llega. */
function stripeEsperar_(d) {
  return { ok: true, espera: true, detalle: JSON.stringify({ plan: d.plan, monto: d.monto, moneda: d.moneda, nombre: d.nombre.slice(0, 60), tel: d.tel }) };
}

/** Las altas por factura que ya esperaron de más. La llaman el siguiente aviso de Stripe y el envío de la mañana
 *  (enviarTrigguiLunes): no hace falta otro activador. Si su sesión ya llegó, solo se anota. Devuelve cuántas atendió. */
function stripeEnEspera_(ahora) {
  const bitacora = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(STRIPE_HOJA_EVENTOS);
  if (!bitacora) return 0;
  const datos = bitacora.getDataRange().getValues();
  const t = (ahora || new Date()).getTime();
  let n = 0;
  for (let i = 1; i < datos.length; i++) {
    const f = datos[i];
    if (String(f[2]) !== "alta" || String(f[6]) !== STRIPE_ESPERA) continue;
    if (stripeAltaAnotada_(datos.slice(1), String(f[4]))) { bitacora.getRange(i + 1, 7, 1, 2).setValues([["ok, por su sesión", ""]]); continue; }
    if (f[0] instanceof Date && t - f[0].getTime() < STRIPE_ESPERA_MS) continue;
    let x = {};
    try { x = JSON.parse(String(f[7] || "{}")); } catch (e) {}
    const d = { tipo: "alta", evento: String(f[1]), email: String(f[5] || "").trim().toLowerCase(), cliente: String(f[3] || ""), suscripcion: String(f[4] || ""),
      nombre: String(x.nombre || ""), tel: String(x.tel || ""), plan: ["149", "129"].indexOf(String(x.plan)) !== -1 ? String(x.plan) : "otro",
      monto: String(x.monto || ""), moneda: String(x.moneda || ""), origen: "factura", perfil: "", idioma: "" };
    const r = stripeAlta_(d, datos.slice(1));
    bitacora.getRange(i + 1, 7, 1, 2).setValues([[r.ok ? "ok" : r.error, ("por su factura; " + String(r.detalle || "")).slice(0, 300)]]);
    datos[i][6] = r.ok ? "ok" : r.error;
    n++;
  }
  return n;
}

/* ─────────────────────────────── los avisos ─────────────────────────────── */

function stripeAlta_(d, previos) {
  if (!d.email) return stripeAvisar_({ ok: false, error: "sin_correo" },
    "Llegó un pago de Triggui sin correo (" + d.evento + "). Búscalo en Stripe y márcalo a mano.");
  const sheet = stripeHoja_();
  const data = sheet.getDataRange().getValues();
  const colS = stripeColumna_(sheet, data[0] || []);
  const estado = d.plan === "129" ? "SUBSCRIBED_MEMBER_129" : "SUBSCRIBED_MEMBER";
  const etiqueta = (d.plan === "129" ? "$129" : (d.monto === "1490.00" ? "$1,490 al año" : "$149")) + (d.perfil === "kids" ? ", Kids" : "");
  const marca = stripeMarca_(d);
  // Quien se apuntó por WhatsApp está en la hoja con su número y sin correo. Si paga con ese número es la misma persona: su fila se queda con el correo que puso, en lugar de nacer otra que Badir tenía que
  // borrar a mano (30 de diciembre de 2026).
  const porTel = stripeFilaPorCorreo_(data, d.email) ? 0 : stripeFilaPorTel_(data, d.tel, true), fila = porTel || stripeFilaPorCorreo_(data, d.email);
  if (porTel) {
    sheet.getRange(fila, 3).setValue(d.email); data[fila - 1][2] = d.email;
    if (!String(data[fila - 1][0] || "").trim() && d.nombre) { data[fila - 1][0] = d.nombre.split(" ")[0]; sheet.getRange(fila, 1).setValue(data[fila - 1][0]); }
  }
  const otro = d.plan === "otro" ? " El monto (" + d.monto + " " + d.moneda + ") no es de $149 ni de $129: la marqué como miembro de $149; revísalo." : "";

  if (!fila) {
    const partes = d.nombre.split(" ");
    sheet.appendRow([partes[0] || "", partes.slice(1).join(" "), d.email, d.tel ? "'" + d.tel : "", "stripe", new Date(),
      "", "", "", "", "", "", "", "", estado + " " + stripeHoy_() + " (pagó en Stripe)", ""]);
    const nueva = sheet.getLastRow();
    if (marca) sheet.getRange(nueva, colS).setValue(marca);
    const lang = d.idioma === "en" ? "en" : "es", kids = d.perfil === "kids";
    // Su idioma y su perfil van antes que la bienvenida: así el libro, el correo y el WhatsApp ya salen en el suyo.
    if (lang === "en") sheet.getRange(nueva, colIdioma(sheet)).setValue("en");
    if (kids) sheet.getRange(nueva, colPerfil_(sheet, true)).setValue("kids");
    const mismoTel = stripeFilaPorTel_(data, d.tel);
    const envio = enviarTrigguiAUno(d.email, nueva, partes[0] || "", { motivo: "pago" });
    const salio = !!(envio && envio.ok);
    if (salio) recordSend(sheet, nueva);
    const motivo = (envio && envio.reason) || "sin motivo";
    const waNueva = stripeWa_(sheet, nueva, d.tel, d, lang);
    const espNueva = stripeMiembroConEspiral_(sheet, nueva, d.email, partes[0] || "", lang, kids);
    return stripeAvisar_({ ok: true, detalle: "nueva fila " + nueva + (salio ? "; bienvenida" : "; sin bienvenida: " + motivo) + (waNueva ? "; " + waNueva : "") + "; " + espNueva.detalle },
      "Nuevo miembro de Triggui (" + etiqueta + "): " + d.email + ". No estaba en la hoja: quedó en la fila " + nueva +
      (salio ? " y le mandé la bienvenida con el libro de la semana." : ". No pude mandarle la bienvenida con el libro de la semana (" +
        motivo + "); le llega con el envío de la mañana.") + otro + (waNueva ? " " + waNueva + "." : "") + " " + espNueva.aviso +
      (mismoTel ? " Ese teléfono ya estaba en la fila " + mismoTel + " con otro correo: si es la misma persona, quita la fila que sobre." : ""));
  }

  const previo = String(data[fila - 1][UNSUBSCRIBE_COL - 1] || "").trim();
  const yaTieneEstado = stripeEsEstado_(previo, estado);
  const altaAnotada = stripeAltaAnotada_(previos, d.suscripcion);
  // La página donde pagó decide su perfil (la marca de su liga); sin marca, se queda el que tenía.
  const kidsAntes = perfilDeFila_(data[fila - 1], data[0] || []) === "kids";
  const kidsFila = d.perfil ? d.perfil === "kids" : kidsAntes;
  // Si cambia, su semana empieza de nuevo: lo que ya le llegó era del otro perfil y no le quita los de este.
  if (kidsFila !== kidsAntes) {
    sheet.getRange(fila, colPerfil_(sheet, true)).setValue(kidsFila ? "kids" : "adultos");
    sheet.getRange(fila, SENDS_WEEK_COL).setValue("");
  }
  if (yaTieneEstado && (altaAnotada || !d.suscripcion)) {
    if (marca && String(data[fila - 1][colS - 1] || "") !== marca) sheet.getRange(fila, colS).setValue(marca);
    return { ok: true, detalle: "ya era miembro" + (kidsFila !== kidsAntes ? "; pasó a " + (kidsFila ? "Kids" : "adultos") : "") };   // el mismo pago avisado dos veces (sesión y factura)
  }
  // Si ya tiene el estado (un intento anterior lo escribió y falló después), no se reescribe: se termina lo que faltó.
  if (!yaTieneEstado) sheet.getRange(fila, UNSUBSCRIBE_COL).setValue(estado + " " + stripeHoy_() + " (pagó en Stripe; era " + (previo.slice(0, 60) || "por WhatsApp") + ")");
  if (marca) sheet.getRange(fila, colS).setValue(marca);
  let lang = "es";
  try { lang = leerIdiomaFila(sheet, fila) || "es"; } catch (e) {}
  const esp = stripeMiembroConEspiral_(sheet, fila, d.email, String(data[fila - 1][0] || ""), lang, kidsFila);
  const correo = esp.correo;
  const waPago = stripeWa_(sheet, fila, data[fila - 1][3], d, lang);
  let whatsapp = waPago || "sin permiso de WhatsApp";
  if (!waPago) {
    const colWa = waColumna_(data[0] || [], WA_COL_PERMISO);
    if (colWa && waLeerPermiso_(data[fila - 1][colWa - 1]).si) whatsapp = "WhatsApp: " + waBienvenida_(data[fila - 1][3], lang, data[fila - 1][0], kidsFila ? "kids" : "adultos").motivo;
  }
  // Es la primera vez que hay a dónde mandarle un correo: su libro sale hoy, y no hasta el lunes o el jueves.
  if (porTel) { const envio = enviarTrigguiAUno(d.email, fila, String(data[fila - 1][0] || ""), { motivo: "pago" }); if (envio && envio.ok) recordSend(sheet, fila); }
  const paso = kidsFila !== kidsAntes ? (kidsFila ? "Pasó a Kids: pagó desde Kids" : "Pasó a adultos: pagó desde la página de adultos") : "";
  return stripeAvisar_({ ok: true, detalle: "fila " + fila + "; correo " + (correo ? "mandado" : "sin cuota") + "; " + whatsapp + "; " + esp.detalle + (paso ? "; " + paso : "") },
    "Nuevo miembro de Triggui (" + etiqueta + "): " + d.email + " (fila " + fila + ", antes «" + (previo || (porTel ? "solo WhatsApp" : "sin estado")) + "»)." + otro +
    (paso ? " " + paso + "." : "") +
    (correo ? "" : " No había cuota de correo para su «Ya eres miembro».") + (waPago ? " " + waPago + "." : "") + " " + esp.aviso);
}

/** C823 (13 de diciembre de 2026, go de Badir de las 08:23): el Completo ($149) y el Anual ($1,490) incluyen WhatsApp, y su liga de
 *  pago pide el número con el texto del permiso. Con ese número el «sí» queda escrito y sale la bienvenida (waPermisoPago_).
 *  21 de diciembre, 22:56 («que cuando paguen ya tengamos su whatsapp y con el sí»): el número que pone al pagar manda; si la
 *  fila tenía otro, se cambia y el aviso lo dice. El de $129 no incluye WhatsApp.
 *  Devuelve null cuando no aplica (otro plan, o Stripe no trajo número), para que el alta siga como antes. */
function stripeWa_(sheet, fila, telFila, d, lang) {
  if (!STRIPE_PLANES_CON_WHATSAPP[d.plan] || !d.tel) return null;
  const w = waPermisoPago_(sheet, fila, telFila, d.tel, lang);
  if (!w.permiso) return "WhatsApp: sin permiso (" + w.motivo + ")";
  return "WhatsApp: «sí» " + (w.motivo === "nuevo" ? "nuevo, por su pago" : "que ya tenía") +
    (w.telAntes ? ", con el número que puso al pagar (antes " + w.telAntes + ")" : "") + "; bienvenida " + ((w.bienvenida && w.bienvenida.motivo) || "sin dato");
}

function stripeRenovacion_(d) {
  const sheet = stripeHoja_();
  const data = sheet.getDataRange().getValues();
  const colS = stripeColumna_(sheet, data[0] || []);
  const fila = (d.cliente && stripeFilaPorCliente_(data, colS, d.cliente)) || (d.email && stripeFilaPorCorreo_(data, d.email)) || 0;
  if (!fila) return stripeAvisar_({ ok: false, error: "sin_fila" },
    "Se renovó una suscripción de Triggui y no encontré su fila: " + (d.email || "sin correo") + " (" + (d.cliente || "sin cliente") +
    "). Agrégala o corrige su correo en la hoja.");
  const previo = String(data[fila - 1][UNSUBSCRIBE_COL - 1] || "").trim();
  const marcaPrevia = String(data[fila - 1][colS - 1] || "");
  if (stripeEsEstado_(previo, "SUBSCRIBED_EXPIRED") && previo.indexOf("(" + STRIPE_MOTIVOS_BAJA.cancelada) !== -1 &&
      d.suscripcion && marcaPrevia.indexOf(d.suscripcion) !== -1) {
    return { ok: true, detalle: "fila " + fila + "; aviso atrasado de una suscripción cancelada" };   // no la revive
  }
  const marca = stripeMarca_(d);
  if (marca && marcaPrevia !== marca) sheet.getRange(fila, colS).setValue(marca);
  const quien = d.email || d.cliente;
  if (stripeEsMiembro_(previo)) {
    const es129 = stripeEsEstado_(previo, "SUBSCRIBED_MEMBER_129");
    if (d.plan === "otro" || (d.plan === "129") === es129) return { ok: true, detalle: "fila " + fila + "; sigue como miembro" + stripeEspiralSiFalta_(sheet, fila, data) };
    const nuevo = d.plan === "129" ? "SUBSCRIBED_MEMBER_129" : "SUBSCRIBED_MEMBER";
    sheet.getRange(fila, UNSUBSCRIBE_COL).setValue(nuevo + " " + stripeHoy_() + " (cambió de plan en Stripe; era " + previo.slice(0, 60) + ")");
    return stripeAvisar_({ ok: true, detalle: "fila " + fila + "; cambió a $" + d.plan + stripeEspiralSiFalta_(sheet, fila, data) },
      "Triggui: " + quien + " cambió de plan: ahora es miembro de $" + d.plan + " (fila " + fila + ").");
  }
  if (isRowUnsubscribed(data[fila - 1])) return stripeAvisar_({ ok: true, detalle: "fila " + fila + "; dada de baja del correo" },
    "Triggui: " + quien + " pagó su suscripción, pero se dio de baja del correo (fila " + fila + "). No le cambié nada: decide tú.");
  const estado = d.plan === "129" ? "SUBSCRIBED_MEMBER_129" : "SUBSCRIBED_MEMBER";
  sheet.getRange(fila, UNSUBSCRIBE_COL).setValue(estado + " " + stripeHoy_() + " (renovó en Stripe; era " + previo.slice(0, 60) + ")");
  return stripeAvisar_({ ok: true, detalle: "fila " + fila + "; vuelve a ser miembro" + stripeEspiralSiFalta_(sheet, fila, data) },
    "Triggui: " + quien + " pagó su suscripción y no estaba como miembro (fila " + fila + ", «" + (previo || "sin estado") + "»). Ya lo está.");
}

function stripeBaja_(d) {
  const sheet = stripeHoja_();
  const data = sheet.getDataRange().getValues();
  const colS = stripeColumna_(sheet, data[0] || []);
  const fila = (d.cliente && stripeFilaPorCliente_(data, colS, d.cliente)) || (d.email && stripeFilaPorCorreo_(data, d.email)) || 0;
  const que = STRIPE_MOTIVOS_BAJA[d.motivo];
  if (!fila) return stripeAvisar_({ ok: false, error: "sin_fila" },
    "Una suscripción en Stripe " + que.replace(" en Stripe", "") + " (" + (d.cliente || "sin cliente") + (d.email ? ", " + d.email : "") +
    ") y no está en la hoja de Triggui. Si era de Triggui, quítale el estado de miembro a mano; si es de Trestme, no hay nada que hacer.");
  const marcaPrevia = String(data[fila - 1][colS - 1] || "");
  const subPrevia = (/sub_[A-Za-z0-9]+/.exec(marcaPrevia) || [""])[0];
  if (d.suscripcion && subPrevia && subPrevia !== d.suscripcion) return stripeAvisar_({ ok: true, detalle: "fila " + fila + "; tiene otra suscripción" },
    "Triggui: la suscripción " + d.suscripcion + " de la fila " + fila + " " + que.replace(" en Stripe", "") + ", pero su suscripción vigente es otra (" +
    subPrevia + "). No le cambié nada.");
  const previo = String(data[fila - 1][UNSUBSCRIBE_COL - 1] || "").trim();
  if (/^UNSUBSCRIBED\b.*\(era SUBSCRIBED_MEMBER/i.test(previo)) {   // ya había detenido los correos; ahora también su plan
    sheet.getRange(fila, UNSUBSCRIBE_COL).setValue("UNSUBSCRIBED " + stripeHoy_() + " (" + que + ")");
    return stripeAvisar_({ ok: true, detalle: "fila " + fila + "; ya no es miembro (" + d.motivo + "); no recibía los correos" },
      "Triggui: " + (String(data[fila - 1][2] || "").trim() || d.cliente) + " ya no es miembro: " + que + " (fila " + fila + "). Ya había dejado de recibir los correos.");
  }
  if (!stripeEsMiembro_(previo)) return { ok: true, detalle: "fila " + fila + "; no era miembro" };
  sheet.getRange(fila, UNSUBSCRIBE_COL).setValue("SUBSCRIBED_EXPIRED " + stripeHoy_() + " (" + que + "; era " + previo.slice(0, 60) + ")");
  const correo = String(data[fila - 1][2] || "").trim();
  return stripeAvisar_({ ok: true, detalle: "fila " + fila + "; ya no es miembro (" + d.motivo + ")" },
    "Triggui: " + (correo || d.cliente) + " ya no es miembro: " + que + " (fila " + fila + "). Ya no le llega correo ni WhatsApp.");
}

function stripeFallo_(d) {
  const despues = /^\d{4}-\d{2}-\d{2}$/.test(d.siguiente) ? "Stripe lo vuelve a intentar el " + d.siguiente + "."
    : "Stripe no tiene otro intento programado: revísalo en Stripe.";
  return stripeAvisar_({ ok: true, detalle: "aviso a Badir" },
    "Triggui: no pasó el cobro de " + (d.email || d.cliente || "un cliente sin correo") + " (" + (d.monto || "?") + " " + (d.moneda || "") +
    (d.intento ? ", intento " + d.intento : "") + "). " + despues);
}

function stripeAjeno_(d) {
  return stripeAvisar_({ ok: true, detalle: "no es de Triggui: no se tocó la hoja" },
    "Llegó una suscripción nueva en Stripe por " + (d.monto || "?") + " " + (d.moneda || "") + " (" + (d.email || d.cliente || "sin correo") +
    "). No es un monto de Triggui, así que no toqué la hoja. Si es de Triggui (por ejemplo, un precio nuevo), agrega ese monto a " +
    "STRIPE_TRIGGUI_MONTOS en Vercel y márcala a mano.");
}

/* ─────────────────────────────── piezas pequeñas ─────────────────────────────── */

function stripeHoja_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error("No encuentro la hoja «" + SHEET_NAME + "».");
  return sheet;
}

/** La columna «Stripe»; si no existe, nace en la primera columna libre. */
function stripeColumna_(sheet, encabezados) {
  const col = waColumna_(encabezados, STRIPE_COL);
  if (col) return col;
  const nueva = Math.max(encabezados.length, sheet.getLastColumn()) + 1;
  sheet.getRange(1, nueva).setValue("Stripe");
  return nueva;
}

/** ¿Es ese estado exacto? «SUBSCRIBED_MEMBER» ($149) no incluye «SUBSCRIBED_MEMBER_129». */
function stripeEsEstado_(estadoFila, estado) {
  const e = String(estadoFila || "").trim().toUpperCase();
  if (e.indexOf(estado) !== 0) return false;
  return !(estado === "SUBSCRIBED_MEMBER" && e.indexOf("SUBSCRIBED_MEMBER_129") === 0);
}

/** ¿Es miembro, de $149 o de $129? (como isRowSubscribedMember del cartero) */
function stripeEsMiembro_(estadoFila) { return String(estadoFila || "").trim().toUpperCase().indexOf("SUBSCRIBED_MEMBER") === 0; }

function stripeMarca_(d) { return d.cliente ? d.cliente + (d.suscripcion ? " · " + d.suscripcion : "") : ""; }

function stripeFilaPorCorreo_(data, email) {
  for (let i = 1; i < data.length; i++) {
    if (parseEmailsFromCell(data[i][2]).some(function (e) { return String(e).toLowerCase() === email; })) return i + 1;
  }
  return 0;
}

/** La primera fila con ese teléfono (0 si ninguna): para avisar cuando alguien paga con otro correo. sinCorreo: solo si esa fila no trae correo, la de quien se apuntó por WhatsApp. */
function stripeFilaPorTel_(data, tel, sinCorreo) {
  const clave = waClaveTel_(tel);
  if (!clave) return 0;
  for (let i = 1; i < data.length; i++) if (waClaveTel_(data[i][3]) === clave && !(sinCorreo && parseEmailsFromCell(data[i][2]).length)) return i + 1;
  return 0;
}

function stripeFilaPorCliente_(data, colS, cliente) {
  for (let i = 1; i < data.length; i++) {
    if ((/cus_[A-Za-z0-9]+/.exec(String(data[i][colS - 1] || "")) || [""])[0] === cliente) return i + 1;
  }
  return 0;
}

function stripeHoy_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"); }

/** «Ya eres miembro»: corto, sin promesas de frecuencia, con su Espiral y su clave (C843; espiralCorreo_ del cartero).
 *  espiral: { clave, pausada, kids }. Devuelve false si no hay cuota de correo. */
function stripeCorreoMiembro_(email, nombre, lang, espiral) {
  if (MailApp.getRemainingDailyQuota() < 3) return false;
  const e = espiral || {};
  const m = espiralCorreo_({ nombre: nombre, lang: lang === "en" ? "en" : "es", kids: !!e.kids, clave: e.clave || "", pausada: !!e.pausada, motivo: "alta" });
  MailApp.sendEmail(email, m.asunto, m.texto, { htmlBody: m.html, inlineImages: logoEnLinea_(), name: REMITENTE_DISPLAY_NAME, replyTo: REMITENTE_REPLY_TO });
  return true;
}

/** 🌀 C843: al pagar, la fila queda con su clave de la Espiral y le llega «Ya eres miembro» con ella. Si el correo no sale
 *  (sin cuota), la clave nueva se borra: la manda después espiralClavesEnviar o la siguiente renovación, nunca una clave
 *  que nadie recibió. Devuelve { correo, detalle, aviso }. */
function stripeMiembroConEspiral_(sheet, fila, email, nombre, lang, kids) {
  const r = espiralAsegurarClave_(sheet, fila);
  const correo = stripeCorreoMiembro_(email, nombre, lang, { clave: r.clave, pausada: r.pausada, kids: kids });
  if (!correo && r.nueva) sheet.getRange(fila, r.col).setValue("");
  const detalle = r.pausada ? "Espiral: clave pausada" : (correo ? "Espiral: clave " + (r.nueva ? "nueva" : "que ya tenía") + " en «Ya eres miembro»" : "Espiral: sin cuota");
  const aviso = r.pausada ? "Su clave de la Espiral está pausada («off:»): su «Ya eres miembro» no la lleva."
    : (correo ? "Su «Ya eres miembro» lleva su clave de la Espiral" + (r.nueva ? " (nueva)." : " (la que ya tenía).")
      : "Su clave de la Espiral queda pendiente: la manda espiralClavesEnviar.");
  return { correo: correo, detalle: detalle, aviso: aviso };
}

/** 🌀 C843: a un miembro que aún no tiene clave (los de antes de C843), al renovar se le genera y se le manda, una vez.
 *  Devuelve el pedazo para el detalle del aviso ("" si ya la tenía o está pausada). */
function stripeEspiralSiFalta_(sheet, fila, data) {
  const correos = parseEmailsFromCell(data[fila - 1][2]);
  if (!correos.length) return "";
  const r = espiralAsegurarClave_(sheet, fila, correos[0]);
  if (!r.nueva) return "";
  let lang = "es";
  try { lang = leerIdiomaFila(sheet, fila) || "es"; } catch (e) {}
  const kids = perfilDeFila_(data[fila - 1], data[0] || []) === "kids";
  let ok = false;
  try { ok = espiralMandar_(correos.join(","), { nombre: correos.length > 1 ? "" : data[fila - 1][0], lang: lang, kids: kids, clave: r.clave, motivo: "clave" }); }
  catch (e) { ok = false; }
  if (!ok) { sheet.getRange(fila, r.col).setValue(""); return "; Espiral: sin cuota para su clave (la manda espiralClavesEnviar)"; }
  return "; Espiral: clave nueva mandada";
}

/** El aviso a Badir. Si no hay cuota de correo, queda en el registro y en la hoja «Stripe eventos». */
function stripeAvisar_(r, texto) {
  Logger.log("Stripe: " + texto);
  try { if (MailApp.getRemainingDailyQuota() > 0) MailApp.sendEmail(DIAG_EMAIL, "Triggui Stripe", texto); }
  catch (e) { Logger.log("Stripe: no pude avisar por correo: " + (e && e.message)); }
  return r;
}
