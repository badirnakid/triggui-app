/* ══════════════════ 📖 «TE ABRÍ UN LIBRO» (C1090) Y 🚪 LAS PUERTAS DEL LUNES (C1030) ══════════════════
 * Desde el lunes 4 de enero de 2027 (go de Badir del 28 de diciembre de 2026, 23:08) lo que sale cada lunes es «Te abrí un libro», la sección que empieza en paPreparar_. Lo de abajo, la pregunta
 * con tres botones, es lo que sale si Meta no ha aprobado esa plantilla, y lo que contesta a los mensajes que ya están en el teléfono de alguien.
 *
 * La puerta cambia; el gesto no: cada lunes una pregunta distinta con tres botones, un toque, un libro, y ahí termina. No es una
 * plática y no la contesta ninguna inteligencia artificial. Por dentro la pregunta siempre es la misma: 1, con poca energía; 2, con
 * la cabeza revuelta; 3, con ganas. Por eso, cada cuatro lunes, la persona ve su Espiral: cómo llegó y qué libro la encontró.
 *
 * De dónde sale todo: https://app.triggui.com/puertas.json (las preguntas, los botones, el calendario y los libros de cada ánimo).
 * Lo que manda este archivo es la pregunta, con el libro de cada botón ya escogido para esa persona (sin repetirle ninguno). Lo que
 * contesta el toque lo manda triggui.com/api/wa, y aquí se anota (waPuente_, tipo «puerta»).
 *
 * Quién la recibe: adultos y Kids, en español y en inglés, con la misma lista del lunes (waPersonas_). Cada quien la suya (puVista_): en inglés es la misma pregunta
 * dicha en inglés, con sus propios libros y frases; en Kids es la de los niños, para hacerla en voz alta, con sus cuentos y su dibujo. Cada una con su plantilla en
 * Meta: «triggui_puerta_clima» y «triggui_puerta_kids_clima», en es_MX y en en_US (C1042 y C1036; «todo es todo», Badir, 26 de diciembre de 2026, 18:52).
 * Candados:
 *   · Apagada mientras la propiedad WA_PUERTAS no diga «si»: el lunes sale como siempre.
 *   · Sin la plantilla aprobada por Meta, sin leer puertas.json o sin libros: el lunes sale como siempre.
 *   · Nunca pregunta otra cosa que la app, el correo, triggui.com y las redes esa semana: es la misma pregunta o el libro de la semana.
 *   · Una puerta por persona y por lunes («WA envíos», columna Edición: «puerta:clima:2027-01-25»).
 *   · Una respuesta por persona y por lunes; al segundo toque se le recuerda cuál fue, y ya.
 *   · Tope del mes: Meta regala 1,000 respuestas. A las 700 le llega un correo a Badir; a las 900 el robot deja de contestar y avisa.
 *
 * Lo que se corre a mano: puCrearPlantillas() (las manda a revisión de Meta), puProbarConmigo() (la de este lunes, solo a WA_PRUEBA_TEL),
 * puProbarMiEspiral() (la misma, como si fuera su cuarto lunes); las dos en inglés, en Kids y en Kids en inglés (puProbarEnIngles, puProbarMiEspiralEnIngles,
 * puProbarKids, puProbarMiEspiralKids, puProbarKidsEnIngles, puProbarMiEspiralKidsEnIngles); puProbarCorreo() (el correo del lunes que viene con su pregunta, solo a
 * Badir) y puProbarCorreoKids(); puEstado() y, con el go de Badir, puPrender() o puApagar().
 * ═══════════════════════════════════════════════════════════════════════ */

const PU_URL = "https://app.triggui.com/puertas.json";
const PU_EDICION = "puerta:";
const PU_PLANTILLA = "triggui_puerta_";
const PU_CUALES = [["es", false], ["en", false], ["es", true], ["en", true]];   // [idioma, si es de Kids]: las cuatro versiones de cada pregunta
const PU_PIE = { es: "Una señal para mejorar tu ánimo", en: "A signal to lift your mood", kids_es: "Un cuento que abre un libro", kids_en: "A story that opens a book" };
const PU_TOCA = { es: "Toca uno y mira qué libro te encuentra.", en: "Tap one and see which book finds you.",
  kids_es: "Toquen uno y miren qué cuento los encuentra.", kids_en: "Tap one and see which story finds you." };
const PU_ABRE = { es: "¡{{1}}! ", en: "Hi, {{1}}! ", kids_es: "¡{{1}}! Pregúntalo en voz alta:\n\n", kids_en: "Hi, {{1}}! Ask it out loud:\n\n" };
const PU_SALIDA = { es: "Cambios, una pausa o ya no recibirlos: escribe AJUSTES.", en: "Changes, a break or no more messages: write SETTINGS." };
/** Quien apenas empieza sabe quién le escribe: en sus dos primeros lunes, mientras no haya tocado nada (28 de diciembre de 2026: de los 18 que entraron ese lunes, a las tres horas
 *  14 no habían dado señal, y el mensaje no decía qué es Triggui). Va en el saludo, que es lo que cambia de persona a persona; la plantilla de Meta le pone lo demás:
 *  «¡Buenos días, Ana! Soy Triggui: ¡cada lunes, un libro para ti! ¿Cómo llegas hoy?». Corto a propósito: un mensaje con imagen enseña tres renglones antes de «Leer más», y la
 *  pregunta tiene que caber ahí. */
const PU_SE_PRESENTA = { es: "Soy Triggui: ¡cada lunes, un libro para ti", en: "I'm Triggui: a book for you, every Monday",
  kids_es: "Soy Triggui Kids: ¡cada lunes, un cuento para leer juntos", kids_en: "I'm Triggui Kids: a story to read together, every Monday" };
const PU_LUNES_CON_PRESENTACION = 2;
/** El ritmo de cada quien. Con señal, cada lunes. Quien lleva cuatro lunes entregados sin una sola señal (ni leído ni un toque) recibe uno de cada cuatro, la misma pregunta que todos; y si pasan
 *  tres de esos igual, descansa hasta que toque algo. No se le pregunta si sigue, no se le avisa y no se le reclama: a quien le ponen una condición se le despierta el orgullo, y dice que no
 *  aunque le guste (Badir, 28 de diciembre de 2026, 12:49). Triggui ofrece y suelta. A quien paga no le cambia nada: su lunes es parte de su plan. */
const PU_SIN_SENAL = 4;
const PU_UNO_DE_CADA = 4;
const PU_DESCANSA = 7;
const PU_SALUDO_DE_MUESTRA = { es: "Buenos días, Ana", en: "Ana" };
const PU_LUNES_POR_ESPIRAL = 4;
const PU_AVISO_DEL_MES = 700;
const PU_TOPE_DEL_MES = 900;
const PU_ANIMOS = { 1: "con poca energía", 2: "con la cabeza revuelta", 3: "con ganas" };

/* ─────────────────────────────── lo que se corre a mano ─────────────────────────────── */

/** Manda a revisión de Meta la plantilla de cada puerta que todavía no está. No repite ninguna. Es un envío a Meta: pide el go de Badir. */
function puCrearPlantillas() {
  const cfg = waConfig_(), datos = puDatos_();
  if (!cfg.token || !cfg.wabaId || !cfg.appId) return waAviso_("Faltan WA_TOKEN, WA_WABA_ID o WA_APP_ID.", false);
  if (!datos) return waAviso_("No pude leer " + PU_URL + ": no mandé ninguna plantilla.", false);
  const enMeta = waPlantillasEnMeta_(cfg);
  if (!enMeta) return waAviso_("No pude leer qué plantillas hay en Meta: no mandé ninguna, para no repetir.", false);
  const todas = [];
  PU_CUALES.forEach(function (c) { const v = puVista_(datos, c[0], c[1]); if (v) Object.keys(v.puertas).forEach(function (clave) { todas.push([c[0], clave, v.puertas[clave], c[1]]); }); });
  const r = todas.map(function (t) {
    const lang = t[0], clave = t[1], kids = t[3], nombre = puNombre_(clave, kids), ya = enMeta[nombre + "|" + cfg.idioma[lang]];
    if (ya) return { plantilla: nombre, idioma: lang, estado: ya, yaEstaba: true };
    try {
      const def = puDefinicion_(clave, t[2], lang, kids);
      const resp = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.wabaId) + "/message_templates", {
        method: "post", contentType: "application/json", muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token },
        payload: JSON.stringify(waDefinicion_(def, cfg, waSubirMuestra_(cfg, puImagen_(clave, kids)), [PU_SALUDO_DE_MUESTRA[lang]], "")) });
      let j = {};
      try { j = JSON.parse(resp.getContentText("UTF-8") || "{}"); } catch (e) {}
      const err = j.error || {};
      return { plantilla: nombre, idioma: lang, http: resp.getResponseCode(), estado: j.status || "", error: j.id ? "" :
        waLimpia_([err.code, err.error_subcode, err.error_user_title, err.error_user_msg || err.message || "sin detalle"].filter(Boolean).join(" · "), 260) };
    } catch (e) { return { plantilla: nombre, idioma: lang, estado: "", error: waLimpia_(e.message, 200) }; }
  });
  Logger.log("Puertas: " + JSON.stringify(r));
  return r;
}

/** La puerta de este lunes (o la primera del calendario), solo a WA_PRUEBA_TEL. */
function puProbarConmigo() { return puProbar_(1); }
/** La misma, como si fuera el cuarto lunes: al tocar un botón llega también la Espiral. */
function puProbarMiEspiral() { return puProbar_(PU_LUNES_POR_ESPIRAL); }
/** La de quien apenas empieza: la misma, y antes dice quién le escribe. */
function puProbarPrimerLunes() { return puProbar_(1, null, "es", false, true); }
/** Las dos, en inglés. */
function puProbarEnIngles() { return puProbar_(1, null, "en"); }
function puProbarMiEspiralEnIngles() { return puProbar_(PU_LUNES_POR_ESPIRAL, null, "en"); }
/** Las de Kids, en los dos idiomas. */
function puProbarKids() { return puProbar_(1, null, "es", true); }
function puProbarMiEspiralKids() { return puProbar_(PU_LUNES_POR_ESPIRAL, null, "es", true); }
function puProbarKidsEnIngles() { return puProbar_(1, null, "en", true); }
function puProbarMiEspiralKidsEnIngles() { return puProbar_(PU_LUNES_POR_ESPIRAL, null, "en", true); }
/** La muestra del domingo a las 19:00: «Te abrí un libro» o, si no está prendida o aprobada, la pregunta del lunes que viene, a WA_PRUEBA_TEL, para que Badir la toque antes que nadie. null si está apagada o si
 *  Meta no la ha aprobado: ese lunes sale el libro de la semana y es lo que le llega. La llama correrVispera_ («Triggui Correos Semanales»), con la de adultos y la de Kids. */
function puMuestra_(dia, kids) {
  const pagina = typeof paMuestra_ === "function" ? paMuestra_(kids) : null; if (pagina) return pagina;
  const cfg = waConfig_(), datos = puPrendida_() ? puDatos_() : null, enMeta = datos && cfg.token && cfg.wabaId ? waPlantillasEnMeta_(cfg) : null;
  return datos && puVista_(datos, "es", kids) && puDelLunes_(datos, puLunes_(dia), enMeta, cfg, "es", kids) ? puProbar_(1, dia, "es", kids) : null;
}
/** El correo de la semana, ya abierto en su primera página, con el libro de hoy y solo a Badir: para verlo en su buzón con días de sobra. El domingo a las 19:00 llegan solos los dos. */
function puProbarCorreo() { return puCorreoDeMuestra_("adultos"); }
function puProbarCorreoKids() { return puCorreoDeMuestra_("kids"); }
function puCorreoDeMuestra_(perfil) {
  const r = enviarTrigguiAUno(DIAG_EMAIL, 0, "Badir", { perfil: perfil });
  Logger.log("La muestra del correo " + (perfil === "kids" ? "de Kids " : "") + (r.ok ? "salió a Badir." : "no salió: " + r.reason)); return r;
}

/** Prende o apaga las puertas. Prendida, cada lunes sale la pregunta de esa semana si Meta ya la aprobó; si no, el libro de la semana, como siempre: por eso se
 *  puede prender mientras Meta revisa. Pide el go de Badir. */
function puPrender() {
  if (!puDatos_()) return waAviso_("No las prendí: no pude leer " + PU_URL + ".", false);
  PropertiesService.getScriptProperties().setProperty("WA_PUERTAS", "si"); return puEstado();
}
function puApagar() { PropertiesService.getScriptProperties().setProperty("WA_PUERTAS", "no"); return puEstado(); }

/** Cómo está todo: si está prendida, qué puertas aprobó Meta, cuál toca, cuántas respuestas van en el mes y cómo van las demás plantillas. Solo lee. */
function puEstado() {
  const cfg = waConfig_(), datos = puDatos_(), enMeta = (cfg.token && cfg.wabaId) ? waPlantillasEnMeta_(cfg) : null;
  const r = { prendida: puPrendida_(), respuestasDelMes: puCuenta_(0).ahora, puertas: {}, enIngles: {}, kids: {}, kidsEnIngles: {} };
  if (datos) {
    PU_CUALES.forEach(function (c) {
      const lang = c[0], kids = c[1], lugar = kids ? (lang === "en" ? "kidsEnIngles" : "kids") : (lang === "en" ? "enIngles" : "puertas");
      if (puVista_(datos, lang, kids)) Object.keys(datos.puertas).forEach(function (k) { r[lugar][k] = enMeta ? (enMeta[puNombre_(k, kids) + "|" + cfg.idioma[lang]] || "no está en Meta") : "no pude leer Meta"; });
    });
    const de = function (dias, lang, kids) {
      const dia = new Date(Date.now() + dias * 864e5), t = puVista_(datos, lang, kids) ? puDelLunes_(datos, puLunes_(dia), enMeta, cfg, lang, kids) : null, k = puDeLaSemana_(datos, dia);
      return t ? t.puerta + " · " + t.regalo : "la de siempre" + (k ? " (Meta no ha aprobado «" + k + "»)" : "");
    };
    r.esteLunes = de(0, "es"); r.elQueSigue = de(7, "es"); r.elQueSigueEnIngles = de(7, "en"); r.elQueSigueEnKids = de(7, "es", true); r.elQueSigueEnKidsEnIngles = de(7, "en", true);
  }
  r.pagina = paEstado_(cfg, enMeta);
  r.lasDemas = {};
  Object.keys(enMeta || {}).filter(function (k) { return k.indexOf(PU_PLANTILLA) !== 0 && !/_pagina(_|\|)/.test(k); }).sort().forEach(function (k) {
    (r.lasDemas[enMeta[k]] = r.lasDemas[enMeta[k]] || []).push(k.replace(/^triggui_/, ""));
  });
  Logger.log("Puertas: " + JSON.stringify(r));
  return r;
}

/* ─────────────────────────────── qué puerta toca y qué libro ─────────────────────────────── */

function puPrendida_() { return waSinAcentos_(waProp_("WA_PUERTAS", "")).toLowerCase() === "si"; }
function puNombre_(clave, kids) { return PU_PLANTILLA + (kids ? "kids_" : "") + String(clave).replace(/-/g, "_"); }
function puImagen_(clave, kids) { return WA_APP_BASE + "lunes/" + (kids ? "kids/" : "") + clave + ".jpg"; }

function puDefinicion_(clave, puerta, lang, kids) {
  const l = lang === "en" ? "en" : "es", v = (kids ? "kids_" : "") + l;
  return { uso: "puerta", cat: kids ? "kids" : "adultos", idioma: l, nombre: puNombre_(clave, kids), pie: PU_PIE[v], toques: puerta.toques,
    cuerpo: PU_ABRE[v] + puerta.pregunta + "\n\n" + PU_TOCA[v] + "\n\n" + PU_SALIDA[l] };
}

/** Las puertas de cada quien: en inglés y en Kids, cada pregunta con sus palabras y sus propias listas de libros (las frases del catálogo no son la traducción una de
 *  otra, y los cuentos son otros). El calendario y los regalos son los mismos. null si puertas.json no trae esa versión completa: entonces sale lo de siempre. */
function puVista_(datos, lang, kids) {
  const en = lang === "en";
  if (!en && !kids) return datos;
  const de = kids ? (en ? (datos.kids || {}).en : datos.kids) || {} : datos.en || {}, puertas = {};
  const bien = [1, 2, 3].every(function (e) { return Array.isArray((de.libros || {})[e]) && de.libros[e].length >= 4; }) && Object.keys(datos.puertas).every(function (k) {
    const todo = datos.puertas[k], suya = kids ? todo.kids || {} : todo, p = en ? suya.en : suya;
    if (!p || waLimpia_(p.pregunta).length <= 5 || !puToques_(p.toques)) return false;
    puertas[k] = Object.assign({}, todo, { pregunta: p.pregunta, toques: p.toques, ecos: p.ecos });
    return true;
  });
  return bien ? Object.assign({}, datos, { puertas: puertas, libros: de.libros, reserva: de.reserva || {} }) : null;
}
/** Tres botones que Meta acepta: de 2 a 25 letras, sin variables ni emojis. */
function puToques_(t) { return Array.isArray(t) && t.length === 3 && t.every(function (x) { return x.length >= 2 && x.length <= 25 && !/[{}*_~`\n]|\p{Extended_Pictographic}/u.test(x); }); }

/** Las puertas, revisadas: cada una con su pregunta y tres botones que Meta acepta. null si no se pudo leer o si algo no cuadra. */
function puDatos_() {
  try {
    const r = UrlFetchApp.fetch(PU_URL, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    const j = JSON.parse(r.getContentText("UTF-8") || "{}"), claves = Object.keys(j.puertas || {});
    const bien = claves.length && claves.every(function (k) {
      const p = j.puertas[k];
      return /^[a-z0-9-]{2,30}$/.test(k) && p && waLimpia_(p.pregunta).length > 5 && puToques_(p.toques);
    }) && [1, 2, 3].every(function (e) { return Array.isArray((j.libros || {})[e]) && j.libros[e].length >= 4; }) && Array.isArray(j.regalos) && j.regalos.length;
    return bien ? j : null;
  } catch (e) { return null; }
}

/** El lunes de la semana de esa fecha: «2027-01-04». Si el envío sigue el martes, es el mismo lunes. */
function puLunes_(fecha) {
  const hoy = Utilities.formatDate(fecha, Session.getScriptTimeZone(), "yyyy-MM-dd"), d = new Date(hoy + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** La pregunta de la semana de esa fecha, la misma que esa semana está en la app, en triggui.com y en las redes: la del calendario y, cuando se acaba,
 *  la que sigue en la lista. "" antes del primer lunes. La usa el correo del lunes; el WhatsApp, además, revisa que Meta la haya aprobado (puDelLunes_). */
function puDeLaSemana_(datos, fecha) {
  const lunes = puLunes_(fecha), cal = datos.calendario || [], claves = Object.keys(datos.puertas);
  if (!cal.length || lunes < cal[0].lunes) return "";
  const fijo = cal.filter(function (c) { return c.lunes === lunes && datos.puertas[c.puerta]; })[0];
  return fijo ? fijo.puerta : claves[Math.round((new Date(lunes + "T12:00:00Z") - new Date(cal[0].lunes + "T12:00:00Z")) / 604800000) % claves.length];
}

/** La puerta de ese lunes: la misma pregunta que esa semana está en la app, en el correo, en triggui.com y en las redes (puDeLaSemana_). Su regalo es el del
 *  calendario y, cuando se acaba, uno que se recorre en cada vuelta para que la misma puerta no traiga siempre lo mismo (algunas no van con todos: «¿Qué
 *  canción suena hoy en tu cabeza?» no lleva melodía). null si Meta no la ha aprobado: ese lunes sale el libro de la semana, nunca otra pregunta. */
function puDelLunes_(datos, lunes, enMeta, cfg, lang, kids) {
  const k = puDeLaSemana_(datos, new Date(lunes + "T12:00:00Z")), cal = datos.calendario || [];
  if (!k || !enMeta || enMeta[puNombre_(k, kids) + "|" + cfg.idioma[lang === "en" ? "en" : "es"]] !== "APPROVED") return null;
  const fijo = cal.filter(function (c) { return c.lunes === lunes && c.puerta === k; })[0];
  if (fijo) return { puerta: k, regalo: fijo.regalo };
  const semana = Math.round((new Date(lunes + "T12:00:00Z") - new Date(cal[0].lunes + "T12:00:00Z")) / 604800000), vuelta = Math.floor(semana / Object.keys(datos.puertas).length);
  const caben = datos.puertas[k].regalos || datos.regalos, regalo = datos.regalos[(semana + vuelta) % datos.regalos.length];
  return { puerta: k, regalo: caben.indexOf(regalo) !== -1 ? regalo : caben[0] };
}

/** Un número que siempre es el mismo para la misma persona, lunes y ánimo: así cada quien recibe otro libro con la misma respuesta. */
function puSemilla_(texto) { let h = 0; for (let i = 0; i < texto.length; i++) { h = ((h << 5) - h + texto.charCodeAt(i)) | 0; } return Math.abs(h); }

/** El libro de un ánimo para una persona: uno que esté en el catálogo y que no le haya llegado por aquí. Primero los de «libros» (en español y con
 *  librería en México), luego los de «reserva»; si ya los tuvo todos, vuelve a empezar. Devuelve su slug, o "" si no hay ninguno. */
function puLibroPara_(datos, animo, clave, lunes, tuvo, catalogo, fuera) {
  const de = function (listas) { return (((listas || {})[animo]) || []).map(function (x) { return x[0]; }).filter(function (s) { return catalogo[s] && fuera.indexOf(s) === -1; }); };
  const nuevo = function (s) { return !tuvo[s]; }, a = de(datos.libros), b = de(datos.reserva), na = a.filter(nuevo), nb = b.filter(nuevo);
  const lista = na.length ? na : (nb.length ? nb : (a.length ? a : b));
  return lista.length ? lista[puSemilla_(clave + "|" + lunes + "|" + animo) % lista.length] : "";
}

/** Lo que ya le llegó a cada quien por WhatsApp: { clave: { tuvo: { slug: true }, puertas: cuántas, lunes: cuántos, saludado: si tuvo bienvenida o prueba, toco: si ha tocado algo,
 *  ignorados: lunes que sí le llegaron desde su última señal, ultimo: cuándo salió el último que le llegó } }. Una sola lectura de las dos hojas. */
function puHistoria_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), h = {}, llego = {}, deW = {};
  const de = function (tel) { const c = waClaveTel_(tel); return h[c] || (h[c] = { tuvo: {}, puertas: 0, lunes: 0, saludado: false, toco: false, ignorados: 0, ultimo: 0, preguntas: 0, pregunto: 0, llegaron: 0, leyo: 0, abrio: 0, senal: 0, fuerte: 0, anterior: "", _t: 0, _w: [], _p: [], _l: {}, _a: {} }); };
  const cuando = function (f) { return f[0] && typeof f[0].getTime === "function" ? f[0].getTime() : 0; };
  const envios = ss.getSheetByName(WA_HOJA_ENVIOS), eventos = ss.getSheetByName(WA_HOJA_EVENTOS);
  if (envios) envios.getDataRange().getValues().slice(1).forEach(function (f) {
    if (String(f[7]) !== "aceptado") return;
    const ed = String(f[1]), x = de(f[2]), w = String(f[6] || ""), alMomento = ed === WA_EDICION_BIENVENIDA || ed === WA_EDICION_PRUEBA;
    if (alMomento) x.saludado = true; else { x.lunes++; x._w.push([cuando(f), w]); deW[w] = x; if (puPartes_(f[8])[0].indexOf(AP_PLANTILLA) === 0) x._p.push([cuando(f), w]); }
    if (ed.indexOf(PU_EDICION) === 0) x.puertas++;
    else { const s = ed.indexOf(PA_EDICION) === 0 ? puPartes_(f[8])[1] : alMomento ? puPartes_(f[8])[0] : ed; x.tuvo[s] = true; if (cuando(f) >= x._t) { x._t = cuando(f); x.anterior = s; } }
  });
  if (eventos) eventos.getDataRange().getValues().slice(1).forEach(function (f) {
    const tipo = String(f[1]), t = cuando(f), senal = function (x) { if (x && t > x.senal) x.senal = t; };
    if (tipo === "puerta") de(f[3]).tuvo[puPartes_(f[5])[0]] = true;
    if (tipo === "puerta" || tipo === "hoja" || tipo === "boton" || tipo === "abrio" || tipo === "apunta") { const x = de(f[3]); x.toco = true; x.fuerte = Math.max(x.fuerte, t); }
    if (tipo === "abrio") de(f[3])._a[String(f[2])] = true;
    if (["puerta", "hoja", "boton", "abrio", "ajustes", "pausa", "volver", "perfil", "apunta"].indexOf(tipo) !== -1) senal(de(f[3]));
    if (tipo === "estado") { const w = String(f[2]), v = String(f[4]); if (v === "delivered" || v === "read") llego[w] = true; if (v === "read" && deW[w]) { senal(deW[w]); deW[w]._l[w] = true; } }
  });
  Object.keys(h).forEach(function (c) {
    const x = h[c], suyos = x._w.filter(function (y) { return llego[y[1]]; });
    x.ignorados = suyos.filter(function (y) { return y[0] > x.senal; }).length;
    const pr = x._p.filter(function (y) { return llego[y[1]]; }); x.preguntas = pr.length; x.pregunto = pr.length ? Math.min.apply(null, pr.map(function (y) { return y[0]; })) : 0; x.llegaron = suyos.length; x.leyo = Object.keys(x._l).length; x.abrio = Object.keys(x._a).length;
    x.ultimo = suyos.reduce(function (m, y) { return Math.max(m, y[0]); }, 0);
    delete x._w; delete x._p; delete x._l; delete x._a; delete x._t;
  });
  return h;
}

/** Por qué hoy no le toca: "no contestó", se le preguntó dos lunes si quiere uno cada semana, y no contestó ni abrió nada; "al mes", va en uno de cada cuatro lunes; "descansa", ya van siete sin una señal; "", hoy le toca. Los tres días de holgura son de la continuación, que sale martes. */
function puHoyNo_(p, h, hoy) {
  if (p.miembro || p.fijo || !h) return "";
  if (apCalla_(p, h)) return "no contestó";
  if (h.ignorados < PU_SIN_SENAL) return "";
  if (h.ignorados >= PU_DESCANSA) return "descansa";
  return (hoy.getTime() - h.ultimo) / 864e5 < PU_UNO_DE_CADA * 7 - 3 ? "al mes" : "";
}

/* ─────────────────────────────── el mensaje ─────────────────────────────── */

/** «Buenos días, Ana», o «Buenos días» si el nombre no se entiende. En inglés, el nombre o «friend», como en la bienvenida: la plantilla ya dice «Hi». */
function puSaludo_(nombre, fecha, lang) {
  const hora = Number(Utilities.formatDate(fecha, Session.getScriptTimeZone(), "H"));
  const hola = hora >= 4 && hora < 12 ? "Buenos días" : (hora >= 12 && hora < 19 ? "Buenas tardes" : "Buenas noches");
  let n = "";
  try { n = String(sanitizarNombre(nombre) || "").trim().split(/\s+/)[0]; } catch (e) {}
  const suyo = /^\p{L}[\p{L}'’-]{1,19}$/u.test(n) ? n : "";
  return lang === "en" ? suyo || "friend" : hola + (suyo ? ", " + suyo : "");
}

/** Los libros que existen en un catálogo: { slug: true }. */
function puCatalogo_(kids) {
  const c = {};
  waLeerLibros_(kids ? WA_KIDS_URL : CONTENIDO_URL).forEach(function (b) { if (b && /^[a-z0-9-]{1,90}$/.test(String(b._slug || ""))) c[b._slug] = true; });
  return c;
}

/** Prepara el lunes con puerta. semanal: { adultos, kids }, el libro de la semana de cada catálogo, para no repetirlo. Devuelve una función que arma el mensaje de
 *  cada persona, o null si este lunes sale como siempre. El catálogo de Kids se lee solo si alguien lo recibe. */
function puPreparar_(cfg, enMeta, semanal, historia) {
  if (!puPrendida_() || !enMeta) return null;
  const datos = puDatos_();
  const lunes = puLunes_(new Date()), vista = {}, toca = {}, catalogo = {};
  if (datos) PU_CUALES.forEach(function (c) { const v = (c[1] ? "kids_" : "") + c[0]; vista[v] = puVista_(datos, c[0], c[1]); toca[v] = vista[v] ? puDelLunes_(datos, lunes, enMeta, cfg, c[0], c[1]) : null; });
  if (!Object.keys(toca).some(function (v) { return toca[v]; })) return null;
  return function (p) {
    const kids = p.cat === "kids", v = (kids ? "kids_" : "") + (p.lang === "en" ? "en" : "es"), suyo = (semanal || {})[p.cat];
    if (!toca[v]) return null;
    if (!catalogo[p.cat]) catalogo[p.cat] = puCatalogo_(kids);
    const h = historia[p.clave] || { tuvo: {}, puertas: 0, lunes: 0 };
    return puMensaje_(p, toca[v], lunes, (h.puertas % PU_LUNES_POR_ESPIRAL) + 1, vista[v], h.tuvo, catalogo[p.cat], suyo ? [suyo] : [], cfg, !h.saludado && !h.toco && h.lunes < PU_LUNES_CON_PRESENTACION);
  };
}

/** La carga de cada botón: «tp1|ánimo|puerta|regalo|libro|cuál de sus cuatro lunes», con «|en» si es en inglés y «|k» si es de Kids. La lee triggui.com/api/wa. */
function puMensaje_(p, toca, lunes, cual, datos, tuvo, catalogo, fuera, cfg, sePresenta) {
  const libros = [1, 2, 3].map(function (a) { return puLibroPara_(datos, a, p.clave, lunes, tuvo, catalogo, fuera); }), en = p.lang === "en", kids = p.cat === "kids";
  if (libros.some(function (s) { return !s; })) return null;
  const cargas = libros.map(function (s, i) { return ["tp1", i + 1, toca.puerta, toca.regalo, s, cual].concat(en ? ["en"] : [], kids ? ["k"] : []).join("|"); });
  if (cargas.some(function (c) { return c.length > 128; })) return null;
  const nombre = puNombre_(toca.puerta, kids), imagen = puImagen_(toca.puerta, kids), saludo = puSaludo_(p.nombre, new Date(), p.lang) + (sePresenta ? "! " + PU_SE_PRESENTA[(kids ? "kids_" : "") + (en ? "en" : "es")] : "");
  return { edicion: PU_EDICION + toca.puerta + ":" + lunes, nombre: nombre, imagen: imagen, cuerpo: {
    messaging_product: "whatsapp", recipient_type: "individual", to: p.tel, type: "template",
    template: { name: nombre, language: { code: cfg.idioma[en ? "en" : "es"] }, components: [
      { type: "header", parameters: [{ type: "image", image: { link: imagen } }] },
      { type: "body", parameters: [{ type: "text", text: saludo }] }
    ].concat(cargas.map(function (c, i) { return { type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload: c }] }; })) } } };
}

function puProbar_(cual, dia, lang, kids, sePresenta) {
  const l = lang === "en" ? "en" : "es", cfg = waConfig_(), todos = puDatos_(), datos = todos && puVista_(todos, l, kids), tel = waTel_(cfg.pruebaTel);
  if (!cfg.token || !cfg.numeroId || !tel) return waAviso_("Faltan WA_TOKEN, WA_NUMERO_ID o WA_PRUEBA_TEL.", false);
  if (!datos) return waAviso_("No pude leer " + PU_URL + ".", false);
  const hoy = puLunes_(dia || new Date()), inicio = ((datos.calendario || [])[0] || {}).lunes || hoy, lunes = hoy < inicio ? inicio : hoy;   // antes de empezar, la primera
  const enMeta = cfg.wabaId ? waPlantillasEnMeta_(cfg) : null, toca = puDelLunes_(datos, lunes, enMeta, cfg, l, kids);
  if (!toca) return waAviso_("Meta todavía no aprueba «" + puDeLaSemana_(datos, new Date(lunes + "T12:00:00Z")) + "»" + (kids ? " de Kids" : "") + (l === "en" ? " en inglés" : "") + ".", false);
  const clave = waClaveTel_(tel), m = puMensaje_({ tel: tel, clave: clave, nombre: "", cat: kids ? "kids" : "adultos", lang: l }, toca, lunes, cual, datos, {}, puCatalogo_(kids), [], cfg, sePresenta);
  if (!m) return waAviso_("No hay libros para esta puerta.", false);
  const r = waMandar_(cfg, m.cuerpo);
  Logger.log(r.ok ? "Listo: revisa tu WhatsApp y toca un botón." : "No salió: " + (r.codigo || r.http) + " · " + r.detalle);
  return r;
}

/* ─────────────────────────────── 📖 te abrí un libro (C1090) ─────────────────────────────── */

/* Llega una página ya abierta, «Te abrí un libro.» y un solo botón, «Pasa la página», que cae en la app: ahí el scroll pasa las demás y al final sale la portada. No pregunta nada, no hay nada que escribir y
 * no dice cuál libro es («no hagas pensar al usuario… sólo quiere dar scroll picar y disfrutar», Badir, 28 de diciembre de 2026, 22:01). Una sola plantilla sirve para todos los lunes: lo que cambia es la
 * imagen, que dibuja triggui.com/api/hoja. A cada quien le toca otro libro, que no le haya llegado por aquí, de los que mejor empiezan (lunes/paginas.json; triggui-app, scripts/hojas/lunes.txt).
 *   · Quien apenas empieza sabe quién le escribe: en sus dos primeros lunes, mientras no haya tocado nada, dice «Soy Triggui. Cada lunes te abro un libro.»
 *   · La bienvenida de quien paga y el mensaje de la prueba también llegan abiertos, con el libro de esta semana.
 *   · WhatsApp no avisa cuándo alguien toca un botón que es una liga: la liga lleva una marca y la app avisa que ese mensaje se abrió (paAbrio_). La marca es de ese mensaje y no dice de quién es.
 *   · Cada semana trae una sorpresa, la misma que la app y las redes (paPieza_): la historia, el video, la melodía o tu Espiral. Aquí es un botón más, debajo de «Pasa la página» (C1094, encargo de Badir del
 *     29 de diciembre de 2026, 08:23). Quien apenas empieza recibe primero sus dos lunes de presentación.
 *   · Apagada mientras la propiedad WA_PAGINA no diga «si». Si Meta no ha aprobado la plantilla, si no se puede leer la lista o si ya no le queda libro, le sale lo de antes: la pregunta y, si tampoco, el
 *     libro de la semana.
 * Lo que se corre a mano: paCrearPlantillas() las manda a revisión de Meta; paProbarConmigo(), paProbarVideo(), paProbarMelodia(), paProbarEspiral(), paProbarPrimerLunes(), paProbarBienvenida(),
 * paProbarPrueba(), paProbarUltimo(), paProbarSigue(), paProbarEnIngles(), paProbarKids() y paProbarKidsEnIngles(), solo a WA_PRUEBA_TEL; y, con el go de Badir, paPrender() y paApagar(). puEstado() dice cómo están. */
const PA_LISTA = "https://app.triggui.com/lunes/paginas.json";
const PA_FICHAS = { adultos: "https://app.triggui.com/paginas.json", kids: "https://app.triggui.com/paginas-kids.json" };
const PA_EDICION = "pagina:";
const PA_HOJA = 2;      // con cuál de sus cuatro colores empieza: el segundo siempre es de los más vivos (medido en los 259 libros)
const PA_TRAMO = 24;    // le toca uno de los primeros veinticuatro que le faltan: los que mejor empiezan, y no el mismo para todos
const PA_DICE = { es: ["Te abrí un libro.", "Pasa la página"], en: ["I opened a book for you.", "Turn the page"], kids_es: ["Te abrí un cuento.", "Pasa la página"], kids_en: ["I opened a story for you.", "Turn the page"] };
const PA_SE_PRESENTA = { es: "Soy Triggui. Cada lunes te abro un libro.", en: "I'm Triggui. Every Monday I open a book for you.",
  kids_es: "Soy Triggui Kids. Cada lunes te abro un cuento.", kids_en: "I'm Triggui Kids. Every Monday I open a story for you." };
/* {{1}} es el saludo de siempre: «Listo, Ana», o «Listo»; en inglés, el nombre o «friend». Dice «cada semana», sin día ni hora (Badir, 16 de noviembre de 2026, 21:32). */
const PA_BIENVENIDA = {
  es: "¡{{1}}! Ya estás en Triggui. Te abrí tu primer libro.\n\nCada semana te abro otro por aquí, y dos más llegan a tu correo.",
  en: "All set, {{1}}! You're in Triggui. I opened your first book.\n\nEvery week I open another one here, and two more go to your email.",
  kids_es: "¡{{1}}! Ya están en Triggui Kids. Les abrí su primer cuento.\n\nCada semana les abro otro por aquí, y dos más llegan a tu correo.",
  kids_en: "All set, {{1}}! You're in Triggui Kids. I opened your first story.\n\nEvery week I open another one here, and two more go to your email." };
const PA_PRUEBA = {
  es: "Te abrí tu primer libro.\n\nPor WhatsApp te mando solo este. Los que siguen llegan a tu correo: dos cada semana, 28 días gratis.",
  en: "I opened your first book.\n\nThis is the only one on WhatsApp. The next ones go to your email: two every week, free for 28 days.",
  kids_es: "Les abrí su primer cuento.\n\nPor WhatsApp les mando solo este. Los que siguen llegan a tu correo: dos cada semana, 28 días gratis.",
  kids_en: "I opened your first story.\n\nThis is the only one on WhatsApp. The next ones go to your email: two every week, free for 28 days." };

/* El último lunes de sus 28 días gratis (go de Badir del 30 de diciembre de 2026, 22:16: «ojalá quien diga que sí pues ya le llegué a su whatsapp no y se suscriba y pague?»). Es uno solo: su libro de siempre y cómo seguir. Dice el
 * precio y qué pasa si no sigue: nada. Antes se le acababan sin una palabra. El botón abre triggui.com/seguir, el pago del plan que trae el WhatsApp. */
const PA_ULTIMO = {
  es: "Te abrí un libro. Con este terminan tus 28 días gratis.\n\nPara que sigan llegando son $149 MXN al mes: uno cada lunes aquí, y dos más a la semana en tu correo. Y si no es el momento, no pasa nada: no se te cobra.",
  en: "I opened a book for you. This one ends your 28 free days.\n\nTo keep them coming, it's $149 MXN a month (about US$8): one every Monday here, and two more a week in your email. And if it's not the moment, that's fine: you won't be charged.",
  kids_es: "Les abrí un cuento. Con este terminan sus 28 días gratis.\n\nPara que sigan llegando son $149 MXN al mes: uno cada lunes aquí, y dos más a la semana en tu correo. Y si no es el momento, no pasa nada: no se les cobra.",
  kids_en: "I opened a story for you. This one ends your 28 free days.\n\nTo keep them coming, it's $149 MXN a month (about US$8): one every Monday here, and two more a week in your email. And if it's not the moment, that's fine: you won't be charged." };
/* Quien paga y ya llevaba sus lunes gratis: no es su primer libro. */
const PA_SIGUE = {
  es: "¡{{1}}! Sigues en Triggui. Te abrí otro libro.\n\nCada semana te abro uno por aquí, y dos más llegan a tu correo.",
  en: "All set, {{1}}! You're staying in Triggui. I opened another book for you.\n\nEvery week I open one here, and two more go to your email.",
  kids_es: "¡{{1}}! Siguen en Triggui Kids. Les abrí otro cuento.\n\nCada semana les abro uno por aquí, y dos más llegan a tu correo.",
  kids_en: "All set, {{1}}! You're staying in Triggui Kids. I opened another story for you.\n\nEvery week I open one here, and two more go to your email." };

/* La sorpresa de cada semana, por el lunes: el primero del mes, la historia (la plantilla de siempre); el segundo, el video; el tercero, la melodía; el cuarto, tu Espiral; si hay quinto, la historia. Es la misma cuenta
 * de la app (pieza, en triggui-app, scripts/libro/libro.js). Meta no deja poner emojis en los botones de una plantilla. */
const PA_PIEZAS = ["pagina", "video", "melodia", "espiral", "pagina"];
const PA_BOTON = { video: { es: "Su video", en: "Its video" }, melodia: { es: "Su melodía", en: "Its melody" }, espiral: { es: "Mi Espiral", en: "My Spiral" }, ultimo: { es: "Quiero seguir", en: "Keep them coming", kids_es: "Queremos seguir", kids_en: "Keep them coming" } };
const PA_ESPIRAL = { es: "Te abrí un libro.\n\nCada libro que abres se queda en tu Espiral.", en: "I opened a book for you.\n\nEvery book you open stays in your Spiral.",
  kids_es: "Te abrí un cuento.\n\nCada cuento que abren se queda en su Espiral.", kids_en: "I opened a story for you.\n\nEvery story you open stays in your Spiral." };
/** lunes: «2027-01-11». En Kids no hay video: esa semana va la historia. */
function paPieza_(lunes, kids) { const p = PA_PIEZAS[Math.ceil(Number(String(lunes).slice(8, 10)) / 7) - 1] || "pagina"; return kids && p === "video" ? "pagina" : p; }

/** Las plantillas: la de cada lunes («pagina») y las de su sorpresa («video», solo adultos; «melodia» y «espiral»), la de los dos primeros («hola») y las que salen al momento («bienvenida» y «prueba»), en adultos y
 *  Kids, en español y en inglés. Además, la del último lunes gratis («ultimo») y la de quien sigue («sigue»). */
function paDefiniciones_() {
  const r = [];
  PU_CUALES.forEach(function (c) {
    const l = c[0], kids = c[1], v = (kids ? "kids_" : "") + l, cola = kids ? "_kids" : "";
    [["pagina", "triggui_pagina" + cola, PA_DICE[v][0], PU_SALIDA[l]], ["hola", "triggui_pagina_hola" + cola, PA_SE_PRESENTA[v], PU_SALIDA[l]], ["pregunta", AP_PLANTILLA + cola, AP_PREGUNTA[v], PU_PIE[v]],
      ["bienvenida", "triggui_bienvenida_pagina" + cola, PA_BIENVENIDA[v], PU_SALIDA[l]], ["prueba", "triggui_prueba_pagina" + cola, PA_PRUEBA[v], PU_PIE[v]],
      ["melodia", "triggui_pagina_melodia" + cola, PA_DICE[v][0], PU_SALIDA[l]], ["espiral", "triggui_pagina_espiral" + cola, PA_ESPIRAL[v], PU_SALIDA[l]],
      ["ultimo", "triggui_ultimo_lunes" + cola, PA_ULTIMO[v], PU_SALIDA[l]], ["sigue", "triggui_sigue" + cola, PA_SIGUE[v], PU_SALIDA[l]]]
      .concat(kids ? [] : [["video", "triggui_pagina_video", PA_DICE[v][0], PU_SALIDA[l]]]).forEach(function (x) {
      r.push({ uso: x[0], cat: kids ? "kids" : "adultos", idioma: l, nombre: x[1], cuerpo: x[2], pie: x[3], toque: PA_DICE[v][1], boton: (PA_BOTON[x[0]] || {})[v] || (PA_BOTON[x[0]] || {})[l] || "", contesta: x[0] === "pregunta" ? AP_BOTONES[l] : null });
    });
  });
  return r;
}
function paDef_(uso, cat, lang) { return paDefiniciones_().filter(function (d) { return d.uso === uso && d.cat === (cat === "kids" ? "kids" : "adultos") && d.idioma === (lang === "en" ? "en" : "es"); })[0]; }
function paAprobada_(d, enMeta, cfg) { return !!d && !!enMeta && enMeta[d.nombre + "|" + cfg.idioma[d.idioma]] === "APPROVED"; }
function paPrendida_() { return waSinAcentos_(waProp_("WA_PAGINA", "")).toLowerCase() === "si"; }

/** v=3: cuando cambie el dibujo, cambia el número, porque WhatsApp y Gmail recuerdan cada imagen por su dirección. */
function paImagen_(slug, en, kids) { return "https://triggui.com/api/hoja?b=" + slug + "&p=" + PA_HOJA + (en ? "&i=en" : "") + (kids ? "&k=1" : "") + "&v=3"; }
/** Lo que va después de https://app.triggui.com/. de: por dónde viene («whatsapp» o «correo»); uso: lo que lee Analytics; marca: solo en WhatsApp. */
function paLiga_(slug, en, kids, de, uso, marca) {
  return (kids ? "kids/" : "") + "?libro=" + slug + "&hoja=" + PA_HOJA + "&de=" + de + "&lang=" + (en ? "en" : "es") + "&utm_source=" + (de === "correo" ? "triggui" : "whatsapp") + "&utm_medium=" + (de === "correo" ? "email" : "sala") +
    (de === "correo" ? "&utm_campaign=" : "&utm_content=") + uso + (marca ? "&m=" + marca : "");
}
/** El segundo botón. Su video y su melodía los manda el robot al tocarlo (triggui.com/api/wa, «tg1»); la Espiral es una liga que no cambia. */
function paCarga_(d, slug) { return ["tg1", d.uso, d.cat === "kids" ? "k" : "a", slug, d.idioma, 0, 0].join("|"); }
function paLigaEspiral_(kids) { return "https://app.triggui.com/espiral/?" + (kids ? "de=kids&" : "") + "utm_source=whatsapp&utm_medium=sala&utm_content=espiral"; }
/** A dónde lleva «Quiero seguir»: el pago del plan que trae el WhatsApp, en su idioma y su perfil (triggui.com, api/pagar.js). No cambia de una persona a otra. */
function paLigaSeguir_(kids, en) { return "https://triggui.com/" + (en ? "en/" : "") + (kids ? "kids/" : "") + "seguir"; }
/** ¿Es su último lunes gratis? El que sigue ya no le toca. lunes: «2027-01-25». */
function paUltimo_(p, lunes) { if (!p.hasta || p.miembro || p.fijo) return false; const d = new Date(lunes + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 7); return p.hasta < d.toISOString().slice(0, 10); }
function paMarca_() { return Utilities.getUuid().replace(/-/g, "").slice(0, 16); }

/** El mensaje de una persona con una de las plantillas. saludo: solo en la bienvenida y en la de quien sigue. */
function paCuerpo_(d, tel, slug, cfg, saludo, marca) {
  const en = d.idioma === "en", kids = d.cat === "kids";
  return { messaging_product: "whatsapp", recipient_type: "individual", to: tel, type: "template",
    template: { name: d.nombre, language: { code: cfg.idioma[d.idioma] }, components: [{ type: "header", parameters: [{ type: "image", image: { link: paImagen_(slug, en, kids) } }] }]
      .concat(d.uso === "bienvenida" || d.uso === "sigue" ? [{ type: "body", parameters: [{ type: "text", text: saludo }] }] : [])
      .concat([{ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: paLiga_(slug, en, kids, "whatsapp", d.uso === "hola" || d.uso === "pregunta" ? "pagina" : d.uso, marca) }] }])
      .concat(d.uso === "video" || d.uso === "melodia" ? [{ type: "button", sub_type: "quick_reply", index: "1", parameters: [{ type: "payload", payload: paCarga_(d, slug) }] }] : [])
      .concat(d.contesta ? [true, false].map(function (si, i) { return { type: "button", sub_type: "quick_reply", index: String(i + 1), parameters: [{ type: "payload", payload: apCarga_(si, d.cat, d.idioma) }] }; }) : []) } };
}

/** La lista de los lunes: { adultos: [slug…], kids: [slug…] }, los que mejor empiezan primero; y video, melodia y melodia_kids, los que además tienen esa página: el robot solo puede mandar las de esos. null si no
 *  se pudo leer. */
function paLista_() {
  try {
    const r = UrlFetchApp.fetch(PA_LISTA, { muteHttpExceptions: true }), j = r.getResponseCode() === 200 ? JSON.parse(r.getContentText("UTF-8") || "{}") : null;
    return j && ["adultos", "kids"].every(function (q) { return Array.isArray(j[q]) && j[q].length >= PA_TRAMO && j[q].every(function (s) { return /^[a-z0-9-]{1,90}$/.test(String(s)); }); }) ? [["video", "adultos"], ["melodia", "adultos"], ["melodia_kids", "kids"]].reduce(function (r, x) { r[x[0]] = (Array.isArray(j[x[0]]) ? j[x[0]] : []).filter(function (s) { return j[x[1]].indexOf(s) !== -1; }); return r; }, j) : null;
  } catch (e) { return null; }
}
/** De cuáles se escoge según el uso: los del video, los de la melodía o todos. */
function paDeCuales_(lista, uso, cat) { return uso === "video" ? lista.video : uso === "melodia" ? lista[cat === "kids" ? "melodia_kids" : "melodia"] : lista[cat]; }
/** El de esta persona este lunes: uno que no le haya llegado por aquí ni sea el de esta semana, que ya va en su correo. "" si ya los tuvo todos. formas: cómo se cuenta cada uno (lunes/paginas.json); anterior: el
 *  último que le llegó. Mientras haya de dónde, no le toca uno que se cuente igual: que nadie se aprenda la receta (Badir, 30 de diciembre de 2026). */
function paLibroPara_(lista, clave, lunes, tuvo, fuera, formas, anterior) {
  const suya = (formas || {})[anterior], todos = lista.filter(function (s) { return !tuvo[s] && fuera.indexOf(s) === -1; }), otros = suya ? todos.filter(function (s) { return formas[s] !== suya; }) : todos;
  const faltan = (otros.length ? otros : todos).slice(0, PA_TRAMO);
  return faltan.length ? faltan[puSemilla_(clave + "|" + lunes) % faltan.length] : "";
}
/** Prepara el lunes. semanal: { adultos, kids }, el libro de la semana de cada catálogo. Devuelve una función que arma el mensaje de cada persona, o null si este lunes sale lo de antes. */
function paPreparar_(cfg, enMeta, semanal, historia) {
  if (!paPrendida_() || !enMeta) return null;
  if (!paDefiniciones_().some(function (d) { return d.uso === "pagina" && paAprobada_(d, enMeta, cfg); })) return null;
  const lista = paLista_(), lunes = puLunes_(new Date());
  if (!lista) return null;
  return function (p) {
    const cat = p.cat === "kids" ? "kids" : "adultos", h = historia[p.clave] || { tuvo: {}, lunes: 0 }, nuevo = !h.saludado && !h.toco && h.lunes < PU_LUNES_CON_PRESENTACION;
    // Si está por un «sí» a mano, se le pregunta si quiere uno cada lunes («Triggui Apuntados»); si es su último lunes gratis, se le dice cómo seguir. Si no, la de su presentación, si apenas empieza; si no, la sorpresa de esta semana; y si Meta no la ha aprobado o ya no le queda libro que la traiga, la de siempre.
    let d = null, slug = "";
    [apPregunta_(p, h) ? "pregunta" : "", paUltimo_(p, lunes) ? "ultimo" : "", nuevo ? "hola" : paPieza_(lunes, cat === "kids"), "pagina"].filter(String).some(function (uso) { d = paDef_(uso, cat, p.lang); slug = paAprobada_(d, enMeta, cfg) ? paLibroPara_(paDeCuales_(lista, uso, cat), p.clave, lunes, h.tuvo, (semanal || {})[cat] ? [semanal[cat]] : [], lista.formas, h.anterior) : ""; return !!slug; });
    if (!slug) return null;
    const marca = paMarca_();
    return { edicion: PA_EDICION + lunes, nombre: d.nombre, imagen: paImagen_(slug, d.idioma === "en", cat === "kids"), detalle: slug + " · " + marca, cuerpo: paCuerpo_(d, p.tel, slug, cfg, "", marca) };
  };
}

/** Alguien abrió un mensaje: lo avisa la app con la marca de su liga (doPost, action=wa_abrio). Solo cuenta si esa marca salió de aquí; repetida en seis horas, una vez. No regresa nada de nadie. */
function paAbrio_(m) {
  const marca = String(m || "");
  if (!/^[a-z0-9]{10,32}$/.test(marca)) return { ok: false, error: "marca" };
  const cache = CacheService.getScriptCache(), k = "wa_abrio_" + marca;
  if (cache.get(k)) return { ok: true, repetido: true };
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(WA_HOJA_ENVIOS), n = hoja ? hoja.getLastRow() : 0, desde = Math.max(2, n - 2999);
  const f = (n < 2 ? [] : hoja.getRange(desde, 1, n - desde + 1, 9).getValues()).filter(function (x) { return puPartes_(x[8])[2] === marca && String(x[7]) === "aceptado"; })[0];
  if (!f) return { ok: false, error: "marca" };
  const partes = puPartes_(f[8]);
  waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "abrio", String(f[6]), "'" + waTel_(f[2]), "página", String(f[1]).indexOf(PA_EDICION) === 0 ? partes[1] : partes[0]]);
  cache.put(k, "1", 21600);
  return { ok: true };
}

/** Un renglón para el resumen de la noche: «Abrieron su libro: 12 de 46, la mitad en los primeros 20 minutos». */
function paResumen_(eventosDeHoy, wamidsDeHoy, enviados, salio) {
  const quien = {}, min = [];
  eventosDeHoy.forEach(function (f) { const w = String(f[2]); if (String(f[1]) !== "abrio" || wamidsDeHoy[w] === undefined || quien[w]) return; quien[w] = true; if (salio && salio[w]) min.push(Math.max(0, Math.round((f[0].getTime() - salio[w]) / 60000))); });
  const n = Object.keys(quien).length; min.sort(function (a, b) { return a - b; });
  return { n: n, texto: "Abrieron su libro: " + n + " de " + enviados + (n > 1 && min.length === n ? ", la mitad en los primeros " + (min[Math.floor((n - 1) / 2)] || 1) + " minutos" : "") + "." };
}

/** Las manda a revisión de Meta; no repite ninguna. Es un envío a Meta: pide el go de Badir (28 de diciembre de 2026, 23:08). */
function paCrearPlantillas() {
  const cfg = waConfig_(), lista = paLista_();
  if (!cfg.token || !cfg.wabaId || !cfg.appId) return waAviso_("Faltan WA_TOKEN, WA_WABA_ID o WA_APP_ID.", false);
  if (!lista) return waAviso_("No pude leer " + PA_LISTA + ": no mandé ninguna plantilla.", false);
  const enMeta = waPlantillasEnMeta_(cfg), subidas = {};
  if (!enMeta) return waAviso_("No pude leer qué plantillas hay en Meta: no mandé ninguna, para no repetir.", false);
  const r = paDefiniciones_().map(function (d) {
    const ya = enMeta[d.nombre + "|" + cfg.idioma[d.idioma]], base = { plantilla: d.nombre, idioma: d.idioma };
    if (ya) return Object.assign(base, { estado: ya, yaEstaba: true });
    try {
      const slug = paDeCuales_(lista, d.uso, d.cat)[0] || lista[d.cat][0], en = d.idioma === "en", kids = d.cat === "kids", imagen = paImagen_(slug, en, kids);
      if (!subidas[imagen]) subidas[imagen] = waSubirMuestra_(cfg, imagen);
      const x = waPideCrear_(cfg, paDefinicion_(d, cfg, subidas[imagen], paLiga_(slug, en, kids, "whatsapp", d.uso === "hola" || d.uso === "pregunta" ? "pagina" : d.uso, "0123456789abcdef")));
      return Object.assign(base, x);
    } catch (e) { return Object.assign(base, { estado: "", error: waLimpia_(e.message, 200) }); }
  });
  Logger.log("Te abrí un libro: " + JSON.stringify(r));
  return r;
}
/** La plantilla como la pide Meta: su imagen, su texto, su pie, el botón que pasa la página y, en las de la sorpresa, uno más. */
function paDefinicion_(d, cfg, handle, liga) {
  return { name: d.nombre, language: cfg.idioma[d.idioma], category: "MARKETING", components: [
    { type: "HEADER", format: "IMAGE", example: { header_handle: [handle] } },
    Object.assign({ type: "BODY", text: d.cuerpo }, /\{\{1\}\}/.test(d.cuerpo) ? { example: { body_text: [[d.idioma === "en" ? "Ana" : "Listo, Ana"]] } } : {}),
    { type: "FOOTER", text: d.pie },
    { type: "BUTTONS", buttons: [{ type: "URL", text: d.toque, url: "https://app.triggui.com/{{1}}", example: ["https://app.triggui.com/" + liga] }]
      .concat(d.uso === "espiral" || d.uso === "ultimo" ? [{ type: "URL", text: d.boton, url: d.uso === "ultimo" ? paLigaSeguir_(d.cat === "kids", d.idioma === "en") : paLigaEspiral_(d.cat === "kids") }] : d.boton ? [{ type: "QUICK_REPLY", text: d.boton }] : (d.contesta || []).map(function (t) { return { type: "QUICK_REPLY", text: t }; })) }
  ] };
}

function paPrender() {
  if (!paLista_()) return waAviso_("No la prendí: no pude leer " + PA_LISTA + ".", false);
  PropertiesService.getScriptProperties().setProperty("WA_PAGINA", "si"); return puEstado();
}
function paApagar() { PropertiesService.getScriptProperties().setProperty("WA_PAGINA", "no"); return puEstado(); }
function paEstado_(cfg, enMeta) {
  const r = { prendida: paPrendida_(), lista: null, plantillas: {} }, l = paLista_();
  r.estaSemana = paPieza_(puLunes_(new Date()), false);
  if (l) r.lista = { adultos: l.adultos.length, kids: l.kids.length, conVideo: l.video.length, conMelodia: l.melodia.length, conMelodiaKids: l.melodia_kids.length };
  paDefiniciones_().forEach(function (d) { r.plantillas[d.nombre + " " + d.idioma] = enMeta ? enMeta[d.nombre + "|" + cfg.idioma[d.idioma]] || "no está en Meta" : "no pude leer Meta"; });
  return r;
}

function paProbarConmigo() { return paProbar_("pagina", "adultos", "es"); }
function paProbarVideo() { return paProbar_("video", "adultos", "es"); }
function paProbarMelodia() { return paProbar_("melodia", "adultos", "es"); }
function paProbarEspiral() { return paProbar_("espiral", "adultos", "es"); }
function paProbarPrimerLunes() { return paProbar_("hola", "adultos", "es"); }
function paProbarPregunta() { return paProbar_("pregunta", "adultos", "es"); }
function paProbarPreguntaKids() { return paProbar_("pregunta", "kids", "es"); }
function paProbarUltimo() { return paProbar_("ultimo", "adultos", "es"); }
function paProbarUltimoKids() { return paProbar_("ultimo", "kids", "es"); }
function paProbarSigue() { return paProbar_("sigue", "adultos", "es"); }
function paProbarBienvenida() { return paProbar_("bienvenida", "adultos", "es"); }
function paProbarPrueba() { return paProbar_("prueba", "adultos", "es"); }
function paProbarEnIngles() { return paProbar_("pagina", "adultos", "en"); }
function paProbarKids() { return paProbar_("pagina", "kids", "es"); }
function paProbarKidsEnIngles() { return paProbar_("pagina", "kids", "en"); }
/** La del domingo a las 19:00, para que Badir la toque antes que nadie: null si está apagada o sin aprobar. */
function paMuestra_(kids) {
  const cfg = waConfig_(), enMeta = paPrendida_() && cfg.token && cfg.wabaId ? waPlantillasEnMeta_(cfg) : null, cat = kids ? "kids" : "adultos", manana = new Date(Date.now() + 864e5);   // la muestra sale el domingo; la semana que enseña empieza el lunes
  const uso = [apHayPreguntas_(kids) ? "pregunta" : "", paPieza_(puLunes_(manana), kids), "pagina"].filter(String).filter(function (u) { return paAprobada_(paDef_(u, cat, "es"), enMeta, cfg); })[0]; return uso ? paProbar_(uso, cat, "es", enMeta) : null;
}
function paProbar_(uso, cat, lang, leidas) {
  const cfg = waConfig_(), tel = waTel_(cfg.pruebaTel), d = paDef_(uso, cat, lang), lista = paLista_();
  if (!cfg.token || !cfg.numeroId || !tel) return waAviso_("Faltan WA_TOKEN, WA_NUMERO_ID o WA_PRUEBA_TEL.", false);
  if (!lista) return waAviso_("No pude leer " + PA_LISTA + ".", false);
  if (!paAprobada_(d, leidas || (cfg.wabaId ? waPlantillasEnMeta_(cfg) : null), cfg)) return waAviso_("Meta todavía no aprueba «" + d.nombre + "»" + (lang === "en" ? " en inglés" : "") + ".", false);
  const r = waMandar_(cfg, paCuerpo_(d, tel, (function (l) { return l[Math.floor(Date.now() / 864e5) % Math.min(PA_TRAMO, l.length)]; })(paDeCuales_(lista, uso, cat).length ? paDeCuales_(lista, uso, cat) : lista[cat]), cfg, lang === "en" ? "Badir" : "Listo, Badir", ""));
  Logger.log(r.ok ? "Listo: revisa tu WhatsApp y pasa la página." : "No salió: " + (r.codigo || r.http) + " · " + r.detalle);
  return r;
}

/* ──────────── en el correo ──────────── */

let PA_LEIDAS = {};   // las páginas de cada catálogo, una lectura por corrida
/** El renglón de un libro en paginas.json, o null. */
function paFicha_(slug, kids) {
  const q = kids ? "kids" : "adultos";
  if (PA_LEIDAS[q] === undefined) {
    PA_LEIDAS[q] = null;
    try { const r = UrlFetchApp.fetch(PA_FICHAS[q], { muteHttpExceptions: true }); if (r.getResponseCode() === 200) PA_LEIDAS[q] = JSON.parse(r.getContentText("UTF-8") || "{}").libros || null; } catch (e) { Logger.log("⚠️ Las páginas de los libros: " + e.message); }
  }
  const f = (PA_LEIDAS[q] || {})[slug];
  return f && Array.isArray(f.p) && f.p.length > 1 && Array.isArray(f.P) && f.P.length === f.p.length ? f : null;
}
/** Su libro, ya abierto: { asunto, vista, html, plano }. El asunto es la primera línea de su cuento, que cada vez es otra; la vista previa dice qué es; y la caja, la misma en todos los correos, trae esa página y
 *  un botón que cae en la app. Adultos, en el negro de la app; Kids, en su hoja blanca con orilla negra. Lo llama piezasDeFila_ («Triggui Correos Semanales»); vacío si el libro no tiene sus páginas. */
function paAbre_(libro, kids, en) {
  const nada = { asunto: "", vista: "", html: "", plano: "" }, slug = String((libro || {})._slug || ""), f = /^[a-z0-9-]{1,90}$/.test(slug) ? paFicha_(slug, kids) : null;
  if (!f) return nada;
  const c = TRIGGUI_STYLE_CONFIG, dice = PA_DICE[(kids ? "kids_" : "") + (en ? "en" : "es")], linea = String((en ? f.P : f.p)[0]).replace(/\*/g, ""), liga = "https://app.triggui.com/" + paLiga_(slug, en, kids, "correo", "te_abri_un_libro" + (kids ? "_kids" : ""), "");
  const z = cajaTonos_(kids);
  return { asunto: linea, vista: dice[0] + " " + dice[1] + ".",
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:8px 12px 13px 12px;">
      ${cajaDeTriggui_(dice[0], "", `<a href="${_esc(liga)}" target="_blank" style="display:block;color:${z.titulo};text-decoration:none;"><img src="${_esc(paImagen_(slug, en, kids))}" width="494" border="0" alt="${_esc(linea)}" style="display:block;width:100%;height:auto;border:0;border-radius:13px;color:${z.titulo};font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:32px;text-align:center;"></a>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin-top:13px;border-collapse:separate;"><tr><td align="center" valign="middle" bgcolor="${z.boton}" style="background:${z.boton};border-radius:15px;${kids ? "border:3px solid #000000;" : ""}padding:0;"><a href="${_esc(liga)}" target="_blank" style="display:block;padding:${kids ? 13 : 16}px 8px;font-family:${c.sans};font-size:16px;line-height:21px;font-weight:600;color:#111111;text-decoration:none;text-align:center;mso-line-height-rule:exactly;">${dice[1]}</a></td></tr></table>`, kids)}
    </td></tr>
  </table>`,
    plano: "\n" + dice[0] + "\n\n" + linea + "\n\n" + dice[1] + ": " + liga + "\n" };
}

/* ─────────────────────────────── el toque ─────────────────────────────── */

/** «el-alquimista · wamid.X · 3» → sus partes. */
function puPartes_(t) { return String(t == null ? "" : t).split(" · "); }

/** Lo que manda triggui.com/api/wa cuando alguien toca un botón: lo anota y contesta qué hacer.
 *  vez: 1, su libro; 2, se le recuerda cuál fue; 3 o más, nada. repetido: Meta repitió el mismo toque. tope: se acabó el mes.
 *  camino: en su cuarto lunes, los ánimos y los libros de sus últimos cuatro, del más viejo al de hoy. */
function puContesta_(p) {
  const tel = waTel_(p.tel), animo = String(p.animo || ""), puerta = String(p.puerta || ""), slug = String(p.slug || "");
  const wamid = String(p.wamid || "").slice(0, 200), toque = String(p.toque || "").slice(0, 200), cual = Number(p.cual) || 1;
  if (!tel || !/^[123]$/.test(animo) || !/^[a-z0-9-]{2,30}$/.test(puerta) || !/^[a-z0-9-]{1,90}$/.test(slug)) return { ok: false, error: "puerta" };
  const candado = LockService.getScriptLock();
  try { candado.waitLock(4000); } catch (e) { return { ok: false, error: "" }; }   // pasajero: el robot contesta con su libro y no pregunta más
  try {
    const clave = waClaveTel_(tel), hoja = waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS);
    const mias = hoja.getDataRange().getValues().slice(1).filter(function (f) { return String(f[1]) === "puerta" && waClaveTel_(f[3]) === clave; });
    const deEste = mias.filter(function (f) { return String(f[2]) === wamid; });
    if (toque && deEste.some(function (f) { return puPartes_(f[5])[1] === toque; })) return { ok: true, repetido: true, vez: deEste.length };
    if (puCuenta_(0).ahora >= PU_TOPE_DEL_MES) return { ok: true, tope: true };
    const vez = deEste.length + 1, conEspiral = vez === 1 && cual === PU_LUNES_POR_ESPIRAL;
    hoja.appendRow([new Date(), "puerta", wamid, "'" + tel, animo + " · " + puerta, slug + " · " + toque]);
    const r = { ok: true, vez: vez, primero: vez === 1 ? slug : puPartes_(deEste[0][5])[0] };
    if (conEspiral) {
      const vistos = {}, desde = Date.now() - (PU_LUNES_POR_ESPIRAL * 7 - 1) * 86400000;
      r.camino = mias.filter(function (f) {   // el primer toque de cada lunes, en las últimas cuatro semanas
        if (!f[0] || typeof f[0].getTime !== "function" || f[0].getTime() < desde || vistos[String(f[2])]) return false;
        vistos[String(f[2])] = true;
        return true;
      }).slice(-(PU_LUNES_POR_ESPIRAL - 1)).map(function (f) { return { a: puPartes_(f[4])[0], p: puPartes_(f[4])[1], s: puPartes_(f[5])[0] }; })
        .concat([{ a: animo, p: puerta, s: slug }]);
      const quien = puQuienEs_(clave);
      r.miembro = quien.miembro; r.nombre = quien.nombre;
    }
    puCuenta_(vez === 1 ? (conEspiral ? 3 : 1) : (vez === 2 ? 1 : 0));
    return r;
  } finally { candado.releaseLock(); }
}

/** Escogió dónde abrir su libro (C1059): se anota la página, no quién es ni cómo venía, y cuenta como una respuesta del mes. Cada lugar se contesta una vez. */
function puHoja_(p) {
  const tel = waTel_(p.tel), hoja = String(p.hoja || ""), slug = String(p.slug || ""), wamid = String(p.wamid || "").slice(0, 200), toque = String(p.toque || "").slice(0, 200);
  if (!tel || !/^[1-4]$/.test(hoja) || !/^[a-z0-9-]{1,90}$/.test(slug)) return { ok: false, error: "hoja" };
  const candado = LockService.getScriptLock();
  try { candado.waitLock(4000); } catch (e) { return { ok: false, error: "" }; }   // pasajero: su página sale igual
  try {
    const clave = waClaveTel_(tel), hojaDe = waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS);
    const deEste = hojaDe.getDataRange().getValues().slice(1).filter(function (f) { return String(f[1]) === "hoja" && String(f[2]) === wamid && waClaveTel_(f[3]) === clave; });
    if (deEste.some(function (f) { return (wamid && String(f[4]) === "página " + hoja) || (toque && puPartes_(f[5])[1] === toque); })) return { ok: true, repetido: true, vez: deEste.length };
    if (puCuenta_(0).ahora >= PU_TOPE_DEL_MES) return { ok: true, tope: true };
    hojaDe.appendRow([new Date(), "hoja", wamid, "'" + tel, "página " + hoja, slug + " · " + toque]);
    puCuenta_(1);
    return { ok: true, vez: deEste.length + 1 };
  } finally { candado.releaseLock(); }
}

/** Si ese número paga y cómo se llama (solo su primer nombre). */
function puQuienEs_(clave) {
  const r = { miembro: false, nombre: "" }, sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return r;
  sheet.getDataRange().getValues().slice(1).forEach(function (f) {
    if (waClaveTel_(f[3]) !== clave) return;
    if (String(f[UNSUBSCRIBE_COL - 1] || "").trim().toUpperCase().indexOf("SUBSCRIBED_MEMBER") === 0) r.miembro = true;
    if (!r.nombre) r.nombre = puSaludo_(f[0], new Date()).split(", ")[1] || "";
  });
  return r;
}

/** Suma n a las respuestas del mes (sin decir de quién son) y avisa a Badir al pasar de 700 y al llegar a 900. Con 0, solo lee. */
function puCuenta_(n) {
  const props = PropertiesService.getScriptProperties(), mes = waHoy_().slice(0, 7), a = String(props.getProperty("WA_CUENTA_DEL_MES") || "").split("|");
  const antes = a[0] === mes ? (parseInt(a[1], 10) || 0) : 0, ahora = antes + (Number(n) > 0 ? Math.floor(Number(n)) : 0);
  if (ahora === antes) return { antes: antes, ahora: ahora };
  props.setProperty("WA_CUENTA_DEL_MES", mes + "|" + ahora);
  if (antes < PU_AVISO_DEL_MES && ahora >= PU_AVISO_DEL_MES) waCorreo_("Triggui WhatsApp: van " + ahora + " respuestas este mes",
    "Meta regala 1,000 respuestas al mes y ya van " + ahora + ". Al llegar a " + PU_TOPE_DEL_MES + " el robot deja de contestar hasta el día 1, para que no te cobren.\n\nSi quieres que siga contestando, cada respuesta después de las 1,000 cuesta unos 16 centavos: dilo y se sube el tope.");
  if (antes < PU_TOPE_DEL_MES && ahora >= PU_TOPE_DEL_MES) waCorreo_("Triggui WhatsApp: el robot dejó de contestar hasta el día 1",
    "Se llegó a " + ahora + " respuestas este mes. Los mensajes del lunes siguen saliendo; lo que ya no sale es la respuesta a los botones, para que no te cobren.\n\nPara que siga, dilo y se sube el tope.");
  return { antes: antes, ahora: ahora };
}

/** Cuántos lunes faltan con una pregunta que nadie ha visto, sin contar el de esa fecha. */
function puQuedan_(datos, lunes) {
  const cal = datos.calendario || [], semana = cal.length ? Math.max(0, Math.round((new Date(lunes + "T12:00:00Z") - new Date(cal[0].lunes + "T12:00:00Z")) / 604800000)) : 0;
  return Math.max(0, Object.keys(datos.puertas).length - semana - 1);
}

/** El aviso para que nadie lleve la cuenta: cuando faltan cuatro lunes o menos, el resumen de la noche lo dice y dice cómo pedir los que siguen. */
function puAviso_(lunes) {
  const datos = puDatos_(), n = datos ? puQuedan_(datos, lunes) : 9;
  if (n > 4) return "";
  return (n > 1 ? "Quedan " + n + " lunes con pregunta nueva." : n ? "Queda un lunes con pregunta nueva." : "Las preguntas nuevas ya se acabaron: desde el próximo lunes se repiten, con otro regalo y otro libro.") +
    " Para hacer las que siguen, abre un chat de Triggui y escribe «sigue con C1035».";
}

/** Un renglón para el resumen de la noche: «Contestaron la pregunta: 9 de 28 (con poca energía 4 · con la cabeza revuelta 3 · con ganas 2)». */
function puResumen_(eventosDeHoy, wamidsDeHoy, enviados) {
  const cuenta = { 1: 0, 2: 0, 3: 0 }, vistos = {};
  eventosDeHoy.forEach(function (f) {
    const w = String(f[2]);
    if (String(f[1]) !== "puerta" || wamidsDeHoy[w] === undefined || vistos[w]) return;
    vistos[w] = true;
    cuenta[puPartes_(f[4])[0]]++;
  });
  const n = cuenta[1] + cuenta[2] + cuenta[3], hojas = eventosDeHoy.filter(function (f) { return String(f[1]) === "hoja"; }), quienes = {};
  hojas.forEach(function (f) { quienes[waClaveTel_(f[3])] = true; });
  return { n: n, cuenta: cuenta, abrieron: Object.keys(quienes).length, texto: "Contestaron la pregunta: " + n + " de " + enviados + (n ? " (" + [1, 2, 3].map(function (a) { return PU_ANIMOS[a] + " " + cuenta[a]; }).join(" · ") + ")" : "") +
    (hojas.length ? "\nAbrieron su libro: " + Object.keys(quienes).length + " (" + hojas.length + (hojas.length === 1 ? " página" : " páginas") + ")" : "") };
}
