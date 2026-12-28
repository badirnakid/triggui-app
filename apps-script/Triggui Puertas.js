/* ══════════════════ 🚪 LAS PUERTAS DEL LUNES (C1030) ══════════════════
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
/** «¿Seguimos?»: a quien lleva cuatro lunes entregados sin una sola señal (ni leído ni un toque) se le pregunta, una vez y en lugar de la pregunta de la semana. Si dice que sí, no se
 *  le vuelve a preguntar en doce; si pide una pausa o ya no quiere, entra al camino de AJUSTES, que ya existía; si no contesta, no se le escribe más hasta que dé una señal (el botón
 *  sigue sirviendo). A quien paga no: es parte de su plan. Sin la plantilla aprobada por Meta, nada cambia: a nadie se le calla sin haberle preguntado.
 *  El respeto está en la regla, no en el tono: el texto dice qué trae Triggui y para qué sirve, sin dudar de sí mismo, sin pedir perdón y sin exagerar (Badir, 28 de diciembre de 2026). */
const PU_SIGUES = "sigues:";
const PU_SIGUES_PLANTILLA = "triggui_sigues";
const PU_SILENCIO = 4;
const PU_SILENCIO_CON_SI = 12;
const PU_SIGUES_DICE = {
  es: { cuerpo: "¡{{1}}! Cada lunes te traigo treinta segundos que le suman a tu día: una pregunta, un toque y un libro.\n\n¿Seguimos?\n\nSi no contestas, hacemos una pausa. Para volver, toca «Sí, sigamos» cuando quieras.",
    toques: ["Sí, sigamos", "Un mes de pausa", "Ya no"] },
  en: { cuerpo: "Hi, {{1}}! Every Monday I bring you thirty seconds that add something good to your day: one question, one tap and a book.\n\nShall we keep going?\n\nIf you don't answer, we'll take a break. To come back, tap «Yes, keep going» whenever you like.",
    toques: ["Yes, keep going", "Pause one month", "No, thanks"] },
  kids_es: { cuerpo: "¡{{1}}! Cada lunes les traigo un momento para leer juntos: una pregunta en voz alta, un toque y un cuento.\n\n¿Seguimos?\n\nSi no contestan, hacemos una pausa. Para volver, toquen «Sí, sigamos» cuando quieran.",
    toques: ["Sí, sigamos", "Un mes de pausa", "Ya no"] },
  kids_en: { cuerpo: "Hi, {{1}}! Every Monday I bring you a moment to read together: one question out loud, one tap and a story.\n\nShall we keep going?\n\nIf you don't answer, we'll take a break. To come back, tap «Yes, keep going» whenever you like.",
    toques: ["Yes, keep going", "Pause one month", "No, thanks"] }
};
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
/** La muestra del domingo a las 19:00: la pregunta del lunes que viene, a WA_PRUEBA_TEL, para que Badir la toque antes que nadie. null si está apagada o si
 *  Meta no la ha aprobado: ese lunes sale el libro de la semana y es lo que le llega. La llama correrVispera_ («Triggui Correos Semanales»), con la de adultos y la de Kids. */
function puMuestra_(dia, kids) {
  const cfg = waConfig_(), datos = puPrendida_() ? puDatos_() : null, enMeta = datos && cfg.token && cfg.wabaId ? waPlantillasEnMeta_(cfg) : null;
  return datos && puVista_(datos, "es", kids) && puDelLunes_(datos, puLunes_(dia), enMeta, cfg, "es", kids) ? puProbar_(1, dia, "es", kids) : null;
}
/** El correo del lunes que viene, con su pregunta y el libro de hoy, solo a Badir: para verlo en su buzón con días de sobra. El domingo a las 19:00 llegan solos los dos. */
function puProbarCorreo() { return puCorreoDeMuestra_("adultos"); }
function puProbarCorreoKids() { return puCorreoDeMuestra_("kids"); }
function puCorreoDeMuestra_(perfil) {
  const r = enviarTrigguiAUno(DIAG_EMAIL, 0, "Badir", { perfil: perfil, pregunta: new Date(Date.now() + 7 * 864e5) });
  Logger.log("Puertas: la muestra del correo " + (perfil === "kids" ? "de Kids " : "") + (r.ok ? "salió a Badir." : "no salió: " + r.reason)); return r;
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
  r.lasDemas = {};
  Object.keys(enMeta || {}).filter(function (k) { return k.indexOf(PU_PLANTILLA) !== 0; }).sort().forEach(function (k) {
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
 *  ignorados: lunes que sí le llegaron desde su última señal, dijoSi: si pidió que se le siguiera escribiendo, preguntado: si lo último que le llegó fue esa pregunta } }.
 *  Una sola lectura de las dos hojas. */
function puHistoria_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), h = {};
  const de = function (tel) { const c = waClaveTel_(tel); return h[c] || (h[c] = { tuvo: {}, puertas: 0, lunes: 0, saludado: false, toco: false, ignorados: 0, dijoSi: false, preguntado: false, _w: [], _senal: 0 }); }, llego = {}, deW = {};
  const envios = ss.getSheetByName(WA_HOJA_ENVIOS), eventos = ss.getSheetByName(WA_HOJA_EVENTOS);
  if (envios) envios.getDataRange().getValues().slice(1).forEach(function (f) {
    if (String(f[7]) !== "aceptado") return;
    const ed = String(f[1]);
    const alMomento = ed === WA_EDICION_BIENVENIDA || ed === WA_EDICION_PRUEBA;
    if (alMomento) de(f[2]).saludado = true; else { const x = de(f[2]), w = String(f[6] || ""); x.lunes++; x._w.push([f[0] && typeof f[0].getTime === "function" ? f[0].getTime() : 0, w, ed]); deW[w] = x; }
    if (ed.indexOf(PU_EDICION) === 0) de(f[2]).puertas++;
    else de(f[2]).tuvo[alMomento ? String(f[8]) : ed] = true;
  });
  if (eventos) eventos.getDataRange().getValues().slice(1).forEach(function (f) {
    const tipo = String(f[1]), cuando = f[0] && typeof f[0].getTime === "function" ? f[0].getTime() : 0, senal = function (x) { if (x && cuando > x._senal) x._senal = cuando; };
    if (tipo === "puerta") de(f[3]).tuvo[puPartes_(f[5])[0]] = true;
    if (tipo === "puerta" || tipo === "hoja" || tipo === "boton") de(f[3]).toco = true;
    if (tipo === "boton" && String(f[4]) === "sigue") de(f[3]).dijoSi = true;
    if (["puerta", "hoja", "boton", "ajustes", "pausa", "volver", "perfil"].indexOf(tipo) !== -1) senal(de(f[3]));
    if (tipo === "estado") { const w = String(f[2]), v = String(f[4]); if (v === "delivered" || v === "read") llego[w] = true; if (v === "read") senal(deW[w]); }
  });
  Object.keys(h).forEach(function (c) {
    const x = h[c], ultimo = x._w[x._w.length - 1];
    x.ignorados = x._w.filter(function (y) { return y[0] > x._senal && llego[y[1]]; }).length;
    x.preguntado = !!ultimo && ultimo[2].indexOf(PU_SIGUES) === 0 && ultimo[0] > x._senal && !!llego[ultimo[1]];
    delete x._w; delete x._senal;
  });
  return h;
}

/** Qué toca con quien no da señal: "callado", ya se le preguntó si seguimos y no contestó; "pregunta", toca preguntarle; "", lo de siempre. */
function puSilencio_(p, h) {
  if (p.miembro) return "";
  if (h.preguntado) return "callado";
  return (h.ignorados || 0) >= (h.dijoSi ? PU_SILENCIO_CON_SI : PU_SILENCIO) ? "pregunta" : "";
}

function puNombreSigues_(kids) { return PU_SIGUES_PLANTILLA + (kids ? "_kids" : ""); }

/** «¿Seguimos?», con sus tres botones. Los dos últimos son los de AJUSTES, que el robot ya sabe contestar. */
function puMensajeSigues_(p, lunes, cfg) {
  const kids = p.cat === "kids", l = p.lang === "en" ? "en" : "es", fin = "|" + l + (kids ? "|k" : ""), nombre = puNombreSigues_(kids);
  return { edicion: PU_SIGUES + lunes, nombre: nombre, imagen: "", cuerpo: {
    messaging_product: "whatsapp", recipient_type: "individual", to: p.tel, type: "template",
    template: { name: nombre, language: { code: cfg.idioma[l] }, components: [
      { type: "body", parameters: [{ type: "text", text: puSaludo_(p.nombre, new Date(), p.lang) }] }
    ].concat(["sigue", "pausa", "baja"].map(function (a, i) { return { type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload: "tga|" + a + fin }] }; })) } } };
}

/** Manda a revisión de Meta «¿Seguimos?»: la de adultos y la de Kids, en los dos idiomas. No repite ninguna. Es un envío a Meta: pide el go de Badir. */
function puCrearSigues() {
  const cfg = waConfig_();
  if (!cfg.token || !cfg.wabaId) return waAviso_("Faltan WA_TOKEN o WA_WABA_ID.", false);
  const enMeta = waPlantillasEnMeta_(cfg);
  if (!enMeta) return waAviso_("No pude leer qué plantillas hay en Meta: no mandé ninguna, para no repetir.", false);
  const r = PU_CUALES.map(function (c) {
    const l = c[0], v = (c[1] ? "kids_" : "") + l, nombre = puNombreSigues_(c[1]), ya = enMeta[nombre + "|" + cfg.idioma[l]], d = PU_SIGUES_DICE[v];
    if (ya) return { plantilla: nombre, idioma: l, estado: ya, yaEstaba: true };
    try {
      const resp = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.wabaId) + "/message_templates", {
        method: "post", contentType: "application/json", muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token },
        payload: JSON.stringify({ name: nombre, language: cfg.idioma[l], category: "MARKETING", components: [
          { type: "BODY", text: d.cuerpo, example: { body_text: [[PU_SALUDO_DE_MUESTRA[l]]] } }, { type: "FOOTER", text: PU_PIE[v] },
          { type: "BUTTONS", buttons: d.toques.map(function (x) { return { type: "QUICK_REPLY", text: x }; }) }] }) });
      let j = {};
      try { j = JSON.parse(resp.getContentText("UTF-8") || "{}"); } catch (e) {}
      const err = j.error || {};
      return { plantilla: nombre, idioma: l, http: resp.getResponseCode(), estado: j.status || "", error: j.id ? "" : waLimpia_([err.code, err.error_subcode, err.error_user_title, err.error_user_msg || err.message || "sin detalle"].filter(Boolean).join(" · "), 260) };
    } catch (e) { return { idioma: l, estado: "", error: waLimpia_(e.message, 200) }; }
  });
  Logger.log("Sigues: " + JSON.stringify(r));
  return r;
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

/* ─────────────────────────────── abre tu libro, en el correo (C1059) ─────────────────────────────── */

/** Dónde se puede abrir un libro, con la página que toca: los mismos tres lugares del robot de WhatsApp (triggui.com, api/wa.js, `lugares`), que tampoco abren una página
 *  con una palabra que pesa: aquí no se ve antes de tocar. Regresa [[página, español, inglés]]; menos de dos, si al libro le falta algo. */
const PU_PESAN = /ansiedad|sufrimiento|culpa|soledad|depresi|muerte|miedo|triste|anxiety|suffering|guilt|lonel|depress|death|fear|sad/i;
function puLugares_(libro, en) {
  const p = en ? libro.palabras_en : libro.palabras, llena = function (l) { return Array.isArray(l) && l.length === 4 && l.every(function (x) { return !!String(x || "").trim(); }); };
  if (!/^[a-z0-9-]{1,90}$/.test(String(libro._slug || "")) || !llena(p) || !llena(en ? libro.frases_en : libro.frases) || !llena(libro.colores)) return [];
  const n = [1, 2, 3, 4].filter(function (k) { return !PU_PESAN.test(String(p[k - 1])); }), medio = n.slice(1, -1)[0];
  return [[n[0], "Al principio", "At the start"], [medio, "A la mitad", "In the middle"], [n.length > 1 ? n[n.length - 1] : 0, "Casi al final", "Near the end"]].filter(function (x) { return !!x[0]; });
}
/** El libro de la semana, cerrado, con los lugares donde se puede abrir: { html, plano }. Va después del saludo. Cada lugar abre la app en esa página, y el libro, la app con el libro cerrado,
 *  para pasarle el dedo. Adultos, en el negro de la app; Kids, en su hoja blanca con orilla negra. Lo llama piezasDeFila_ («Triggui Correos Semanales»); vacío si al libro le falta algo. */
function puAbre_(libro, kids, en) {
  const l = puLugares_(libro || {}, en);
  if (l.length < 2) return { html: "", plano: "" };
  const c = TRIGGUI_STYLE_CONFIG, liga = function (h) { return "https://app.triggui.com/" + (kids ? "kids/" : "") + "?libro=" + libro._slug + (h ? "&hoja=" + h : "") + "&de=correo&lang=" + (en ? "en" : "es") + "&utm_source=triggui&utm_medium=email&utm_campaign=abre_tu_libro" + (kids ? "_kids" : ""); };
  const pide = kids ? (en ? "Where should we open it?" : "¿Dónde lo abrimos?") : (en ? "Where should I open it?" : "¿Dónde lo abro?"), como = en ? "Tap a spot and see which page you get." : (kids ? "Toquen un lugar y miren qué les toca." : "Toca un lugar y te digo qué te tocó.");
  const imagen = "https://triggui.com/api/hoja?b=" + libro._slug + "&p=0" + (en ? "&i=en" : "") + (kids ? "&k=1" : "&m=1"), dice = kids ? (en ? "Your story, closed, its edge painted in four colors" : "Su cuento, cerrado, con el canto pintado de cuatro colores") : (en ? "Your book, closed, its edge painted in four colors" : "Tu libro, cerrado, con el canto pintado de cuatro colores");
  const z = kids ? { fondo: "#FFFFFF", orla: "border:3px solid #000000;", titulo: "#000000", peso: 300, texto: "#474747", boton: "#FFD60A", orilla: "border:3px solid #000000;", aire: 12 } : { fondo: "#08080C", orla: "", titulo: "#FFFFFF", peso: 300, texto: "#C9C9CE", boton: "#FFFFFF", orilla: "", aire: 15 };
  const ancho = Math.floor((100 - 2.6 * (l.length - 1)) / l.length * 100) / 100;
  const boton = function (x) { return `<td width="${ancho}%" align="center" valign="middle" bgcolor="${z.boton}" style="width:${ancho}%;background:${z.boton};border-radius:15px;${z.orilla}padding:0;"><a href="${_esc(liga(x[0]))}" target="_blank" style="display:block;padding:${z.aire}px 3px;font-family:${c.sans};font-size:14px;line-height:20px;font-weight:600;color:#111111;text-decoration:none;text-align:center;mso-line-height-rule:exactly;">${x[en ? 2 : 1]}</a></td>`; };
  return {
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:8px 12px 13px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${c.cardWidth}px;">
        <tr><td align="center" bgcolor="${z.fondo}" style="background:${z.fondo};border-radius:20px;${z.orla}padding:26px 13px 13px 13px;text-align:center;">
          <div style="font-family:${c.sans};font-size:28px;line-height:34px;font-weight:${z.peso};letter-spacing:-0.5px;color:${z.titulo};mso-line-height-rule:exactly;">${pide}</div>
          <div style="font-family:${c.sans};font-size:15px;line-height:22px;color:${z.texto};padding:5px 8px 8px 8px;mso-line-height-rule:exactly;">${como}</div>
          <a href="${_esc(liga(0))}" target="_blank" style="display:block;color:${z.titulo};text-decoration:none;"><img src="${_esc(imagen)}" width="494" border="0" alt="${dice}" style="display:block;width:100%;height:auto;border:0;border-radius:13px;color:${z.texto};font-family:${c.sans};font-size:15px;line-height:22px;text-align:center;"></a>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin-top:8px;border-collapse:separate;"><tr>${l.map(boton).join('<td width="2.6%" style="width:2.6%;padding:0;font-size:0;line-height:0;">&nbsp;</td>')}</tr></table>
        </td></tr>
      </table>
    </td></tr>
  </table>`,
    plano: "\n" + pide + " " + como + "\n" + l.map(function (x) { return x[en ? 2 : 1] + ": " + liga(x[0]); }).join("\n") + "\n"
  };
}

/** Los libros que existen en un catálogo: { slug: true }. */
function puCatalogo_(kids) {
  const c = {};
  waLeerLibros_(kids ? WA_KIDS_URL : CONTENIDO_URL).forEach(function (b) { if (b && /^[a-z0-9-]{1,90}$/.test(String(b._slug || ""))) c[b._slug] = true; });
  return c;
}

/** Prepara el lunes con puerta. semanal: { adultos, kids }, el libro de la semana de cada catálogo, para no repetirlo. Devuelve una función que arma el mensaje de
 *  cada persona, o null si este lunes sale como siempre. El catálogo de Kids se lee solo si alguien lo recibe. */
function puPreparar_(cfg, enMeta, semanal) {
  if (!puPrendida_() || !enMeta) return null;
  const datos = puDatos_();
  const lunes = puLunes_(new Date()), vista = {}, toca = {}, catalogo = {};
  if (datos) PU_CUALES.forEach(function (c) { const v = (c[1] ? "kids_" : "") + c[0]; vista[v] = puVista_(datos, c[0], c[1]); toca[v] = vista[v] ? puDelLunes_(datos, lunes, enMeta, cfg, c[0], c[1]) : null; });
  if (!Object.keys(toca).some(function (v) { return toca[v]; })) return null;
  const historia = puHistoria_();
  return function (p) {
    const kids = p.cat === "kids", v = (kids ? "kids_" : "") + (p.lang === "en" ? "en" : "es"), suyo = (semanal || {})[p.cat];
    if (!toca[v]) return null;
    if (!catalogo[p.cat]) catalogo[p.cat] = puCatalogo_(kids);
    const h = historia[p.clave] || { tuvo: {}, puertas: 0, lunes: 0 }, silencio = puSilencio_(p, h);
    if (silencio === "callado") return { callado: true };
    if (silencio === "pregunta" && enMeta[puNombreSigues_(kids) + "|" + cfg.idioma[p.lang === "en" ? "en" : "es"]] === "APPROVED") return puMensajeSigues_(p, lunes, cfg);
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
