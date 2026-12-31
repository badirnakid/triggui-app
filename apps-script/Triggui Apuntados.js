/* ══════════════════ ✋ APUNTARSE CON UN TOQUE, Y CÓMO VA CADA QUIEN ══════════════════
 * Encargo de Badir, 30 de diciembre de 2026, 09:14: «ok go» al botón para apuntarse; «ya yo decido a quien dejo y a quien no»; «que midamos perfectamente cada particula de sus reacciones en
 * whatsapp»; «quiero una reputacion impecable con meta».
 *
 *   · A quien está en la lista porque Badir le puso «sí» a mano se le pregunta: «¿Quieres uno cada lunes?», con tres botones: pasar la página, «Sí, cada lunes» y «No, gracias». Dos lunes, cuando mucho.
 *     Con «Sí», su columna queda «sí 2027-01-04 hasta 2027-02-01»: 28 días gratis, los mismos del correo. Con «No», queda de baja. Si en los dos no contesta ni abre su libro, ya no le llega.
 *   · «sí fijo»: lo escribe Badir. A esa persona le llega siempre, sin preguntarle y sin fecha.
 *   · Quien le escribe a Triggui (o llega de un anuncio) ve la misma pregunta después de su libro, y con un toque queda en la hoja: un renglón nuevo, sin correo, con su nombre de WhatsApp y su número.
 *   · «WA semanas»: un renglón por lunes, con lo que pasó. «WA personas»: un renglón por persona, con qué ha hecho y qué le toca el próximo lunes. Se rehacen solas cada lunes a las 21:00; waTablas() las rehace a mano.
 *   · El freno (apFreno_): si un lunes se van tres personas o más, y son 5 % o más de a quienes les llegó, el siguiente solo sale a quien dijo que sí, a quien paga, a los fijos y a quien ha dado señal.
 *     Es una regla de la casa, más dura que la de Meta: así el aviso llega antes que su castigo. Un «No, gracias» no lo mueve: se le preguntó y contestó, que es lo sano; lo que cuida es a quien se va sin que le pregunten.
 *
 * Lo llaman: waPuente_ (lo que toca la gente), waPersonas_, puHoyNo_ y paPreparar_ (a quién y qué), y waResumenDelLunes (las dos tablas).
 * ═══════════════════════════════════════════════════════════════════════════════════════════ */

const AP_DIAS = 28;
const AP_PREGUNTAS = 2;            // dos lunes se le pregunta
const AP_ESPERA_DIAS = 7;          // a quien escribe no se le vuelve a preguntar antes de siete días; y un «sí» escrito a mano vale si se le preguntó en los últimos siete
const AP_FRENO = { personas: 3, parte: .05 };
const AP_USD = .0397;              // lo que cobra Meta en México por un mensaje de marketing entregado (leído el 30 de diciembre de 2026)
const AP_PLANTILLA = "triggui_lunes_si";
/* Lo que pregunta. Dice que son 28 días gratis: nadie se entera después (la esencia: deseo sí, trampa no). */
const AP_PREGUNTA = {
  es: "Soy Triggui. Te abrí un libro.\n\n¿Quieres uno cada lunes? Los primeros 28 días son gratis.",
  en: "I'm Triggui. I opened a book for you.\n\nWould you like one every Monday? The first 28 days are free.",
  kids_es: "Soy Triggui Kids. Les abrí un cuento.\n\n¿Quieren uno cada lunes? Los primeros 28 días son gratis.",
  kids_en: "I'm Triggui Kids. I opened a story for you.\n\nWould you like one every Monday? The first 28 days are free." };
const AP_BOTONES = { es: ["Sí, cada lunes", "No, gracias"], en: ["Yes, every Monday", "No, thanks"] };
const AP_HOJA_SEMANAS = "WA semanas", AP_HOJA_PERSONAS = "WA personas";
const AP_ENC_SEMANAS = ["Lunes", "Salieron", "Les llegó", "Lo leyeron", "Abrieron su libro", "Tocaron o escribieron", "Dijeron: sí, cada lunes", "Dijeron: no, gracias", "Se fueron", "No les llegó", "Por qué no les llegó", "Calidad del número", "Costó (USD)"];
const AP_ENC_PERSONAS = ["Nombre", "Termina en", "Qué dice su columna", "Le han salido", "Le llegaron", "Leyó", "Abrió su libro", "Tocó o escribió", "Su última señal", "El próximo lunes"];

/** «tgs|si|a|es|l»: lo que trae cada botón. si o no; a o k; es o en; de dónde: l, el lunes; c, el chat; a, un anuncio. Y k, sin botón: quien llega de triggui.com/si, la liga que se le contesta en LinkedIn a quien dijo que sí. */
function apCarga_(si, cat, lang) { return ["tgs", si ? "si" : "no", cat === "kids" ? "k" : "a", lang === "en" ? "en" : "es", "l"].join("|"); }

/** ¿Hay que saber si quiere? Solo a quien está por un «sí» a mano: ni quien paga, ni los fijos, ni quien ya dijo que sí. */
function apPorConfirmar_(p) { return !p.miembro && !p.fijo && !p.hasta; }
/** ¿Hoy se le pregunta? */
function apPregunta_(p, h) { return apPorConfirmar_(p) && ((h || {}).preguntas || 0) < AP_PREGUNTAS; }
/** Se le preguntó dos lunes, y no contestó ni abrió su libro ni tocó nada desde la primera: ya no le llega. Haberlo leído no alcanza. */
function apCalla_(p, h) { return apPorConfirmar_(p) && ((h || {}).preguntas || 0) >= AP_PREGUNTAS && !(h.fuerte > h.pregunto); }
/** ¿Este lunes hay a quién preguntarle, en adultos o en Kids? */
function apHayPreguntas_(kids) { const h = puHistoria_(); return waPersonas_().personas.some(function (p) { return (p.cat === "kids") === !!kids && apPregunta_(p, h[p.clave]); }); }

function apMas_(dias) { return Utilities.formatDate(new Date(Date.now() + dias * 86400000), Session.getScriptTimeZone(), "yyyy-MM-dd"); }

/* ─────────────────────────────── lo que toca la gente ─────────────────────────────── */

/** El nombre que alguien se puso en WhatsApp: una línea, sin nada que la hoja pueda tomar por fórmula. */
function apNombre_(t) { return waLimpia_(String(t == null ? "" : t).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/^[\s=+\-@'"]+/, ""), 60); }

/** Tocó «Sí, cada lunes». Su renglón queda «sí AAAA-MM-DD hasta AAAA-MM-DD»; si su número no está en la hoja, nace uno. Quien paga un plan con WhatsApp, los fijos y quien ya había dicho que sí se quedan como estaban; si quien paga
 *  se había dado de baja, vuelve, sin fecha. Quien ya tuvo sus 28 días no los empieza otra vez: { ok: false, error: "ya_tuvo" }. El mismo mensaje repetido recibe la misma respuesta. */
function waApunta_(p, tel) {
  if (!tel) return { ok: false, error: "tel" };
  if (waEsEEUU_(tel)) return { ok: false, error: "eeuu", lang: p.lang === "en" ? "en" : "es" };   // no se le promete un lunes que Meta no entrega: el robot le ofrece el correo
  const wamid = String(p.wamid || "").slice(0, 200), guardada = waRespuestaGuardada_(wamid);
  if (guardada) return Object.assign(guardada, { repetido: true });
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return { ok: false, error: "" };
  const clave = waClaveTel_(tel), col = waColumnaPermiso_(sheet), data = sheet.getDataRange().getValues(), colP = waColumna_(data[0] || [], PERFIL_HEADER);
  const pideKids = perfilNormal_(p.perfil) === "kids", hoy = waHoy_(), hasta = apMas_(AP_DIAS), de = { l: "lunes", c: "chat", a: "anuncio", k: "linkedin" }[p.de] || "chat";
  const dice = function (kids) { return "sí " + (kids ? "kids " : "") + hoy + " hasta " + hasta; };
  let filas = 0, tuvo = false, antes = "", queda = null, lang = p.lang === "en" ? "en" : "es";
  for (let i = 1; i < data.length; i++) {
    if (waClaveTel_(data[i][3]) !== clave) continue;
    filas++;
    const v = data[i][col - 1], q = waLeerPermiso_(v), kids = q.kids || perfilDeValores_(colP ? data[i][colP - 1] : "", v) === "kids";
    if (filas === 1) { try { lang = leerIdiomaFila(sheet, i + 1) === "en" ? "en" : "es"; } catch (e) {} }
    const paga = /^SUBSCRIBED_MEMBER(?!_129)/i.test(String(data[i][UNSUBSCRIBE_COL - 1] || "").trim());   // Completo o Anual: el WhatsApp es parte de su plan y no se le acaba
    if (q.si && (q.fijo || paga !== !!q.hasta)) { queda = queda || { ya: true, hasta: q.hasta || "", kids: kids }; continue; }
    if (q.termino && !paga) { tuvo = true; continue; }
    antes = antes || waLimpia_(v, 60);
    sheet.getRange(i + 1, col).setValue(paga ? "sí " + (kids ? "kids " : "") + hoy : dice(kids));
    queda = { ya: false, hasta: paga ? "" : hasta, kids: kids };
  }
  if (!filas) {
    const f = new Array(16).fill(""); f[0] = apNombre_(p.nombre); f[3] = "'" + tel; f[4] = de === "anuncio" || de === "linkedin" ? "whatsapp " + de : "whatsapp"; f[5] = new Date();
    sheet.appendRow(f);
    const fila = sheet.getLastRow();
    sheet.getRange(fila, col).setValue(dice(pideKids));
    if (lang === "en") { try { sheet.getRange(fila, colIdioma(sheet)).setValue("en"); } catch (e) { Logger.log("Apuntarse: no pude marcar inglés: " + e.message); } }
    if (pideKids) { try { sheet.getRange(fila, colPerfil_(sheet, true)).setValue("kids"); } catch (e) { Logger.log("Apuntarse: no pude marcar Kids: " + e.message); } }
    queda = { ya: false, hasta: hasta, kids: pideKids, nuevo: true };
  }
  const r = queda ? { ok: true, hasta: queda.hasta, ya: queda.ya, nuevo: !!queda.nuevo, perfil: queda.kids ? "kids" : "adultos", lang: lang } : { ok: false, error: tuvo ? "ya_tuvo" : "", lang: lang };
  waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "apunta", wamid, "'" + tel, r.ok ? (r.ya ? "ya estaba" : "sí") : "ya tuvo sus 28 días", de + (r.nuevo ? " · nuevo" : antes ? " · antes: " + antes : "")]);
  waGuardarRespuesta_(wamid, r);
  if (r.ok && !r.ya) {
    let nombre = ""; try { nombre = sanitizarNombre(p.nombre) || ""; } catch (e) {}
    const conSi = {}; data.slice(1).forEach(function (f) { if (waLeerPermiso_(f[col - 1]).si && waTel_(f[3])) conSi[waClaveTel_(f[3])] = true; }); conSi[clave] = true;
    apAvisa_(nombre, (nombre || "Alguien") + " quiere un " + (r.perfil === "kids" ? "cuento" : "libro") + " cada lunes en su WhatsApp." + (r.hasta ? " Es gratis hasta el " + r.hasta + "." : "") + " " +
      { lunes: "Contestó el mensaje del lunes.", chat: "Le escribió a Triggui.", anuncio: "Llegó por un anuncio.", linkedin: "Llegó por LinkedIn." }[de], "Con esta persona, ya son " + Object.keys(conSi).length + " las que reciben los lunes por WhatsApp.");
  }
  return r;
}

/** Un correo a Badir cada vez que alguien se apunta (C1129; su sí del 30 de diciembre de 2026, 22:16; un día antes preguntó «¿alguien más se suscribió y no lo sé?»): quién, por dónde llegó y cuántos van hoy. Los pagos ya
 *  avisaban («Triggui Stripe»). Gmail deja cien correos al día y los de la gente van primero: si quedan menos de ocho, este no sale, y el siguiente trae la cuenta completa. Nunca truena ni detiene un alta. */
const AP_CORREOS_LIBRES = 8;
function apAvisa_(nombre, que, cuantos) {
  try {
    const props = PropertiesService.getScriptProperties(), hoy = waHoy_(), a = String(props.getProperty("ALTAS_DEL_DIA") || "").split("|"), n = (a[0] === hoy ? parseInt(a[1], 10) || 0 : 0) + 1;
    props.setProperty("ALTAS_DEL_DIA", hoy + "|" + n);
    if (MailApp.getRemainingDailyQuota() < AP_CORREOS_LIBRES) return false;
    MailApp.sendEmail(DIAG_EMAIL, "Triggui: " + (nombre || "alguien") + " se apuntó", que + "\n\n" + (n === 1 ? "Es la primera persona de hoy." : "Hoy van " + n + ".") + (cuantos ? " " + cuantos : ""));
    return true;
  } catch (e) { Logger.log("Aviso de un alta: " + e.message); return false; }
}
/** El alta del formulario, dicha en una línea. Lo llama doPost cuando la hoja ya quedó. */
function apAvisaFormulario_(params, r) {
  let nombre = ""; try { nombre = sanitizarNombre(params.first_name) || ""; } catch (e) {}
  const u = [params.utm_source, params.utm_medium, params.utm_campaign].map(function (x) { return waLimpia_(x, 40); }).filter(String).join(" / ");
  return apAvisa_(nombre, (nombre || "Alguien") + (/^reactivated/.test(r.result) ? " volvió: recibe otra vez " : " se apuntó a los 28 días gratis de ") + (r.perfil === "kids" ? "Triggui Kids" : "Triggui") + " por correo." + (r.wa ? " También pidió su primer libro por WhatsApp." : "") + " Llegó por " + (u || "triggui.com") + ".", "");
}

/** Después de abrirle su libro a quien escribió: ¿le pregunta si quiere uno cada lunes? No, si ya le llega o está en pausa, si ya tuvo sus 28 días, si alguna vez dijo que no o se dio de baja, o si se le preguntó en los
 *  últimos siete días. Si sí, queda anotado que se le preguntó. A quien ya tuvo sus 28 días no se le ofrecen otra vez: tuvo, para que el robot le diga cómo seguir. */
function waOfrece_(tel) {
  if (!tel) return { ok: false, error: "tel" };
  const clave = waClaveTel_(tel), e = waComoEsta_(clave), q = apPregunto_(clave);
  const callado = ["lunes", "pausa", "baja"].indexOf(e.estado) !== -1 || q.no || q.cuando;
  if (callado || e.tuvo) {
    if (callado) return { ok: true, preguntar: false };
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "pregunta", "", "'" + tel, "¿quieres seguir?", "chat"]);
    return { ok: true, preguntar: false, tuvo: true };   // el robot le dice el plan que trae los lunes, una vez cada siete días cuando mucho
  }
  waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "pregunta", "", "'" + tel, "¿quieres uno cada lunes?", "chat"]);
  return { ok: true, preguntar: true, eeuu: waEsEEUU_(tel) };   // eeuu: la misma pregunta, pero por correo
}

/** { cuando: la última vez que se le preguntó en los últimos siete días, o 0; contesto: si desde entonces dijo que sí o que no; no: si lo último que dijo, alguna vez, fue que no }. Cuenta el mensaje del lunes que pregunta y la
 *  pregunta del chat. */
function apPregunto_(clave) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), desde = Date.now() - AP_ESPERA_DIAS * 86400000, esFecha = function (x) { return !!x && typeof x.getTime === "function"; };
  const lee = function (n) { const h = ss.getSheetByName(n); return h ? h.getDataRange().getValues().slice(1) : []; };
  let cuando = 0;
  lee(WA_HOJA_ENVIOS).forEach(function (f) { if (esFecha(f[0]) && f[0].getTime() > desde && String(f[7]) === "aceptado" && String(f[8]).indexOf(AP_PLANTILLA) === 0 && waClaveTel_(f[2]) === clave) cuando = Math.max(cuando, f[0].getTime()); });
  let dijo = 0, no = false;
  lee(WA_HOJA_EVENTOS).forEach(function (f) {
    if (!esFecha(f[0]) || waClaveTel_(f[3]) !== clave) return;
    const tipo = String(f[1]), t = f[0].getTime();
    if (tipo === "pregunta" && t > desde) cuando = Math.max(cuando, t);
    if ((tipo === "apunta" || tipo === "volver" || tipo === "baja" || (tipo === "preferencia" && String(f[4]) === "stop")) && t >= dijo) { dijo = t; no = tipo === "baja" || tipo === "preferencia"; }
  });
  return { cuando: cuando, contesto: !!cuando && dijo >= cuando, no: no };
}

/** Contestó escribiendo «sí» o «no» en lugar de tocar el botón: solo vale si se le preguntó. */
function waRespuesta_(p, tel) {
  if (!tel) return { ok: false, error: "tel" };
  const valor = p.valor === "si" ? "si" : p.valor === "no" ? "no" : "", guardada = waRespuestaGuardada_(String(p.wamid || "").slice(0, 200));
  if (guardada) return Object.assign(guardada, { repetido: true });
  const q = apPregunto_(waClaveTel_(tel));
  if (!valor || !q.cuando || q.contesto) return { ok: false, error: "sin_pregunta" };
  if (valor === "si") return Object.assign(waApunta_(p, tel), { hice: "si" });
  const n = waMarcarBaja_(waClaveTel_(tel), AP_BOTONES.es[1]);
  waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "baja", String(p.wamid || "").slice(0, 200), "'" + tel, AP_BOTONES.es[1], n + " fila(s)"]);
  const r = Object.assign(waComoEsta_(waClaveTel_(tel)), { ok: true, hice: "no", filas: n });
  waGuardarRespuesta_(String(p.wamid || "").slice(0, 200), r);
  return r;
}

/** Llegó de un anuncio: se anota de cuál, para saber cuáles traen a quien se apunta. clic: el identificador que da Meta (ctwa_clid); se guarda por si un día se le avisa a Meta quién se apuntó, que hoy no se hace. */
function waAnuncio_(p, tel) {
  if (!tel) return { ok: false, error: "tel" };
  const visto = waYaVisto_(p.wamid ? "an|" + String(p.wamid).slice(0, 200) : "");
  if (visto.antes) return { ok: true, repetido: true };
  waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "anuncio", String(p.wamid || "").slice(0, 200), "'" + tel, String(p.anuncio || "").replace(/[^\w-]/g, "").slice(0, 60),
    [waLimpia_(p.titulo, 80), String(p.clic || "").replace(/[^\w-]/g, "").slice(0, 400)].filter(String).join(" · ")]);
  visto.marcar();
  return { ok: true };
}

/* ─────────────────────────────── las dos tablas ─────────────────────────────── */

/** Lo que pasó cada lunes, contado por persona: { dia, salieron, llegaron, leyeron, abrieron, tocaron, si, no, seFueron, fallaron, porque }. Lo de cada lunes se cuenta hasta el siguiente. Sin nombres ni números. */
function apSemanas_(envios, eventos) {
  const dias = {}, deW = {}, esFecha = function (x) { return !!x && typeof x.getTime === "function"; };
  envios.forEach(function (f) {
    if (!esFecha(f[0]) || String(f[7]) !== "aceptado" || !f[6] || [WA_EDICION_BIENVENIDA, WA_EDICION_PRUEBA].indexOf(String(f[1])) !== -1) return;
    const d = puLunes_(f[0]), k = waClaveTel_(f[2]), x = dias[d] = dias[d] || { dia: d, t: f[0].getTime(), q: {} };   // lo que no cupo el lunes sale el martes y es del mismo lunes
    x.t = Math.min(x.t, f[0].getTime()); x.q[k] = x.q[k] || {}; deW[String(f[6])] = { x: x, k: k };
  });
  const lista = Object.keys(dias).sort().map(function (d) { return dias[d]; });
  lista.forEach(function (x, i) { x.fin = lista[i + 1] ? lista[i + 1].t : Infinity; });
  const rango = { sent: 1, delivered: 2, read: 3, failed: 4 };
  eventos.forEach(function (f) {
    if (!esFecha(f[0])) return;
    const tipo = String(f[1]), valor = String(f[4]), m = deW[String(f[2])], t = f[0].getTime(), k = m ? m.k : waClaveTel_(f[3]), x = m ? m.x : lista.filter(function (y) { return t >= y.t && t < y.fin; })[0], q = x && x.q[k];
    if (!q) return;
    if (tipo === "estado" && m) { if ((rango[valor] || 0) > (rango[q.estado] || 0)) q.estado = valor; if (valor === "failed") { q.porque = (/^\d+/.exec(String(f[5] || "")) || ["sin código"])[0]; if (q.porque === "131050") q.fue = true; } }
    else if (tipo === "abrio") { q.abrio = true; q.toco = true; }
    else if (["puerta", "hoja", "boton", "ajustes", "perfil", "volver", "pausa"].indexOf(tipo) !== -1) q.toco = true;
    else if (tipo === "apunta") { q.toco = true; if (valor === "sí") q.si = true; }
    else if (tipo === "baja" && valor === AP_BOTONES.es[1]) { q.toco = true; q.no = true; }
    else if (tipo === "baja" || (tipo === "preferencia" && valor === "stop")) q.fue = true;
  });
  return lista.map(function (x) {
    const Q = Object.keys(x.q).map(function (k) { return x.q[k]; }), n = function (g) { return Q.filter(g).length; }, porque = {};
    Q.forEach(function (q) { if (q.estado === "failed") porque[q.porque] = (porque[q.porque] || 0) + 1; });
    return { dia: x.dia, salieron: Q.length, llegaron: n(function (q) { return q.estado === "delivered" || q.estado === "read" || q.toco; }), leyeron: n(function (q) { return q.estado === "read" || q.toco; }), abrieron: n(function (q) { return q.abrio; }),
      tocaron: n(function (q) { return q.toco; }), si: n(function (q) { return q.si; }), no: n(function (q) { return q.no; }), seFueron: n(function (q) { return q.fue; }), fallaron: n(function (q) { return q.estado === "failed"; }), porque: porque };
  });
}

/** El freno: el último lunes se fueron tres o más, y son 5 % o más de a quienes les llegó. Devuelve por qué, o "". */
function apFreno_(semanas) {
  const u = semanas[semanas.length - 1];
  if (!u || u.seFueron < AP_FRENO.personas || u.seFueron < u.llegaron * AP_FRENO.parte) return "";
  return "el lunes " + u.dia + " se fueron " + u.seFueron + " de " + u.llegaron;
}
/** Con el freno puesto, a quién sí le sale. */
function apPasaElFreno_(p, h, hoy) { return !apPorConfirmar_(p) || (!!h && !!h.senal && hoy.getTime() - h.senal < 28 * 86400000); }

/** Un renglón por cada persona que tiene algo en la columna WhatsApp y un número: qué ha hecho y qué le toca. */
function apPersonas_(data, historia, hoy, fecha) {
  const col = waColumna_(data[0] || [], WA_COL_PERMISO), vistos = {}, r = [], proximo = puLunes_(new Date(hoy.getTime() + 7 * 86400000));
  for (let i = 1; col && i < data.length; i++) {
    const v = String(data[i][col - 1] == null ? "" : data[i][col - 1]).trim(), tel = waTel_(data[i][3]), k = waClaveTel_(tel);
    if (!v || !tel || vistos[k]) continue;
    vistos[k] = true;
    const q = waLeerPermiso_(v), h = historia[k] || {}, p = { miembro: /^SUBSCRIBED_MEMBER/i.test(String(data[i][UNSUBSCRIBE_COL - 1] || "").trim()), fijo: q.fijo, hasta: q.hasta }, no = q.si ? puHoyNo_(p, historia[k], hoy) : "";
    const toca = q.baja ? "nada: se dio de baja" : q.pausa ? "nada: en pausa hasta el " + q.hasta : q.prueba ? "nada: pidió uno solo" : q.termino ? "nada: terminaron sus 28 días" : q.raro ? "nada: no entiendo su columna" : !q.si ? "nada" : q.hasta && !p.miembro && q.hasta < proximo ? "nada: sus 28 días terminan el " + q.hasta :
      no === "no contestó" ? "nada: se le preguntó dos lunes, y no contestó ni abrió su libro" : no === "descansa" ? "nada: lleva " + h.ignorados + " sin dar señal" : no === "al mes" ? "nada: le toca uno al mes" : apPregunta_(p, h) ? "se le pregunta si quiere" : "le llega" + (q.hasta && paUltimo_(p, proximo) ? ": es el último de sus 28 días, con cómo seguir" : q.hasta ? ", gratis hasta el " + q.hasta : q.fijo ? ", fijo" : p.miembro ? ", paga" : "");
    r.push([apNombre_(data[i][0]) || "Sin nombre", "'" + tel.slice(-4), v, h.lunes || 0, h.llegaron || 0, h.leyo || 0, h.abrio || 0, h.toco ? "sí" : "no", h.senal ? fecha(new Date(h.senal), "yyyy-MM-dd") : "", toca]);
  }
  return r;
}

/** Cuántos reciben el lunes, por dónde entraron y quién llegó en los últimos días, sin un nombre ni un número. Solo lee. (Badir, 30 de diciembre de 2026, 21:11: «¿alguien más se suscribió y no lo sé?»). Quiénes son, en «WA personas». */
function waQuienes() {
  const data = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME).getDataRange().getValues(), L = waPersonas_(), tz = Session.getScriptTimeZone(), desde = apMas_(-14), r = { lunes: L.personas.length, tope: waConfig_().tope, eeuu: L.resumen.eeuu, por: {}, altas: {} };
  const suma = function (o, k) { o[k] = (o[k] || 0) + 1; }, fuente = function (f) { return waLimpia_(f[4], 40) || "a mano"; }, dia = function (v) { return v && typeof v.getTime === "function" ? Utilities.formatDate(v, tz, "yyyy-MM-dd") : String(v || "").slice(0, 10) || "sin fecha"; };
  L.personas.forEach(function (p) { suma(r.por, (p.miembro ? "paga" : p.fijo ? "fijo" : p.hasta ? "dijo que sí" : "a mano, sin confirmar") + (p.lang === "en" ? ", en inglés" : "")); });
  data.slice(1).forEach(function (f) { const d = dia(f[5]); if (d >= desde && d !== "sin fecha") suma(r.altas, d + " · " + fuente(f) + (String(f[3] || "").replace(/\D/g, "") ? " · con número" : "")); });
  r.sinFecha = data.slice(1).filter(function (f) { return dia(f[5]) === "sin fecha" && (f[0] || f[3]); }).length;
  Logger.log("Quiénes: " + JSON.stringify(r, null, 1));
  return r;
}

/** Rehace «WA semanas» y «WA personas». calidad: cómo quedó el número hoy; la de los lunes de antes se conserva. */
function waTablas(calidad) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), tz = Session.getScriptTimeZone(), fecha = function (f, forma) { return Utilities.formatDate(f, tz, forma); };
  const lee = function (n) { const h = ss.getSheetByName(n); return h ? h.getDataRange().getValues().slice(1) : []; };
  const semanas = apSemanas_(lee(WA_HOJA_ENVIOS), lee(WA_HOJA_EVENTOS)), hoja = waHoja_(AP_HOJA_SEMANAS, AP_ENC_SEMANAS), antes = {};
  const dia = function (x) { return x && typeof x.getTime === "function" ? fecha(x, "yyyy-MM-dd") : String(x || ""); };
  hoja.getDataRange().getValues().slice(1).forEach(function (f) { antes[dia(f[0])] = String(f[AP_ENC_SEMANAS.indexOf("Calidad del número")] || ""); });
  const filas = semanas.map(function (x, i) {
    return ["'" + x.dia, x.salieron, x.llegaron, x.leyeron, x.abrieron, x.tocaron, x.si, x.no, x.seFueron, x.fallaron, Object.keys(x.porque).map(function (c) { return x.porque[c] + ": " + waPorQueNo_(c, ""); }).join("; "),
      (i === semanas.length - 1 && typeof calidad === "string" && calidad) || antes[x.dia] || "", Math.round(x.llegaron * AP_USD * 100) / 100];
  });
  apEscribe_(hoja, AP_ENC_SEMANAS, filas);
  const gente = ss.getSheetByName(SHEET_NAME), personas = gente ? apPersonas_(gente.getDataRange().getValues(), puHistoria_(), new Date(), fecha) : [];
  apEscribe_(waHoja_(AP_HOJA_PERSONAS, AP_ENC_PERSONAS), AP_ENC_PERSONAS, personas);
  const r = { semanas: filas.length, personas: personas.length, toca: personas.reduce(function (s, f) { const t = String(f[9]).split(",")[0]; s[t] = (s[t] || 0) + 1; return s; }, {}), freno: apFreno_(semanas) };
  Logger.log("Tablas: " + JSON.stringify(r));
  return r;
}
/** Escribe la tabla completa de una vez y borra lo que sobraba abajo. */
function apEscribe_(hoja, enc, filas) {
  const habia = hoja.getLastRow();
  hoja.getRange(1, 1, 1, enc.length).setValues([enc]);
  if (filas.length) hoja.getRange(2, 1, filas.length, enc.length).setValues(filas);
  if (habia > filas.length + 1) hoja.getRange(filas.length + 2, 1, habia - filas.length - 1, enc.length).clearContent();
}
