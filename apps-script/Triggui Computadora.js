/* ══════════════════ 💻 TU COMPUTADORA, A TIEMPO ══════════════════
 * Encargo de Badir, 31 de diciembre de 2026, 11:00: «me tiene que llegar correo de aviso no crees?».
 *
 * Hay cosas de Triggui que salen desde su computadora. Un rato antes de cada una le llega un correo: a qué hora, qué sale, cuánto dura y qué tiene que estar abierto. Uno por rato, y ninguno el día que no hay nada.
 *
 *   · La lista viene ya calculada de su orden del día: { version: 1, dias: { "2027-01-04": [{ hora, dura, que }] } }. Su dirección vive en las propiedades de este proyecto (COMPUTADORA_URL), nunca aquí.
 *   · Se trae una vez al día y se guardan los diez días que siguen con algo: si un día no contesta, el aviso sale igual con lo guardado. Si pasan tres días sin lista nueva, lo dice por correo, una vez al día.
 *   · avisaComputadora corre cada quince minutos. instalarAvisoComputadora la deja puesta, quitarAvisoComputadora la quita, y ensayoComputadora manda ya el aviso que sigue, para verlo.
 * ═════════════════════════════════════════════════════════════════ */

const PC_ANTES = 40;      // minutos. Con una vuelta cada quince, el correo llega entre 26 y 40 minutos antes
const PC_DIAS = 10;       // los días que se guardan
const PC_VIEJA = 3;       // días que aguanta una lista guardada sin decir nada

function pcMinutos_(hora) { const m = /^(\d{1,2}):([0-5]\d)$/.exec(String(hora)); return m && Number(m[1]) < 24 ? Number(m[1]) * 60 + Number(m[2]) : -1; }
function pcHoy_(ahora) { return Utilities.formatDate(ahora, Session.getScriptTimeZone(), "yyyy-MM-dd"); }

/** Lo que llega de fuera se lee con desconfianza: fechas con su forma, horas que existen y un texto corto en una línea. Lo que no cumple, no entra. */
function pcLista_(texto, hoy) {
  const d = JSON.parse(texto), dias = {};
  if (!d || d.version !== 1 || !d.dias || typeof d.dias !== "object") throw new Error("la lista no se entiende");
  Object.keys(d.dias).filter(function (f) { return /^\d{4}-\d{2}-\d{2}$/.test(f) && f >= hoy; }).sort().slice(0, PC_DIAS).forEach(function (f) {
    dias[f] = [].concat(d.dias[f]).filter(function (x) { return x && pcMinutos_(x.hora) >= 0 && x.dura > 0 && x.dura <= 240 && x.que; })
      .map(function (x) { return { hora: String(x.hora), dura: Math.round(x.dura), que: String(x.que).replace(/\s+/g, " ").trim().slice(0, 400) }; });
  });
  return dias;
}

/** Los días que siguen: los de hoy si ya se trajeron, o los que conteste la lista; si no contesta, los guardados. */
function pcDias_(props, hoy) {
  let g = null;
  try { g = JSON.parse(props.getProperty("COMPUTADORA_DIAS") || "null"); } catch (e) { g = null; }
  if (g && g.dia === hoy) return g.dias;
  try {
    const r = UrlFetchApp.fetch(props.getProperty("COMPUTADORA_URL"), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error("contestó " + r.getResponseCode());
    const dias = pcLista_(r.getContentText(), hoy);
    props.setProperty("COMPUTADORA_DIAS", JSON.stringify({ dia: hoy, dias: dias }));
    return dias;
  } catch (e) {
    const edad = g ? (new Date(hoy + "T12:00:00Z") - new Date(g.dia + "T12:00:00Z")) / 86400000 : 999;
    if (edad > PC_VIEJA && props.getProperty("COMPUTADORA_FALLO") !== hoy && MailApp.getRemainingDailyQuota() > 0) {
      props.setProperty("COMPUTADORA_FALLO", hoy);
      MailApp.sendEmail(DIAG_EMAIL, "Triggui: no sé a qué hora se usa tu computadora",
        "La lista no contesta" + (g ? " desde el " + g.dia : "") + ", así que hoy no te puedo avisar antes de cada cosa. Las horas de siempre: 8:46 y 14:00.\n\nPara arreglarlo, abre un chat en el Proyecto Triggui y pega esto:\nsigue con C1133", { name: REMITENTE_DISPLAY_NAME });
    }
    return g ? g.dias : {};
  }
}

/** Lo que dice el correo. Cada frase, en su renglón. */
function pcCorreo_(x) {
  const cosas = x.que.split(/(?<=\.) (?=\S)/), cierre = "Deja tu computadora prendida, con Chrome abierto y Claude conectado. Si a esa hora está apagada, no sale.";
  const cuanto = "Toma unos " + Math.max(5, Math.round(x.dura / 5) * 5) + " minutos.", limpio = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  return {
    asunto: "Tu computadora, lista a las " + x.hora,
    texto: "A las " + x.hora + " sale esto desde tu Chrome:\n\n" + cosas.map(function (c) { return "• " + c; }).join("\n") + "\n\n" + cuanto + " " + cierre,
    html: '<div style="max-width:480px;font:16px/1.55 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1d1b16"><p style="margin:0 0 14px;font:500 25px/1.25 Georgia,serif">A las ' + limpio(x.hora) + ', desde tu Chrome</p>' +
      '<ul style="margin:0 0 16px;padding:0 0 0 20px">' + cosas.map(function (c) { return '<li style="margin:0 0 6px">' + limpio(c) + "</li>"; }).join("") + '</ul><p style="margin:0">' + limpio(cuanto + " " + cierre) + "</p></div>"
  };
}

/** Cada quince minutos: ¿empieza algo en los cuarenta que siguen, y no se ha avisado? */
function avisaComputadora(e, reloj) {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("COMPUTADORA_URL")) return "sin lista";
  const ahora = reloj || new Date(), hoy = pcHoy_(ahora), h = Utilities.formatDate(ahora, Session.getScriptTimeZone(), "H:mm"), min = pcMinutos_(h);
  const x = (pcDias_(props, hoy)[hoy] || []).filter(function (r) { const faltan = pcMinutos_(r.hora) - min; return faltan > 0 && faltan <= PC_ANTES; })[0];
  if (!x) return "nada";
  const marca = hoy + " " + x.hora;
  if (props.getProperty("COMPUTADORA_AVISADO") === marca) return "ya";
  if (MailApp.getRemainingDailyQuota() < 1) return "sin cuota";
  const m = pcCorreo_(x);
  props.setProperty("COMPUTADORA_AVISADO", marca);   // antes de mandarlo: si algo falla a la mitad, no se repite cada quince minutos
  MailApp.sendEmail(DIAG_EMAIL, m.asunto, m.texto, { htmlBody: m.html, name: REMITENTE_DISPLAY_NAME });
  return "avisado " + marca;
}

function instalarAvisoComputadora() {
  quitarAvisoComputadora();
  ScriptApp.newTrigger("avisaComputadora").timeBased().everyMinutes(15).create();
  Logger.log("Listo: cada quince minutos se mira si hay que avisar. " + avisaComputadora());
}

function quitarAvisoComputadora() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "avisaComputadora") ScriptApp.deleteTrigger(t); });
}

/** Manda ya el aviso que sigue, sea a la hora que sea, con [Ensayo] en el asunto. No cuenta como avisado. */
function ensayoComputadora() {
  const hoy = pcHoy_(new Date()), min = pcMinutos_(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "H:mm")), dias = pcDias_(PropertiesService.getScriptProperties(), hoy);
  const todos = Object.keys(dias).sort().reduce(function (l, f) { return l.concat(dias[f].map(function (r) { return { f: f, r: r }; })); }, []);
  const x = todos.filter(function (t) { return t.f > hoy || pcMinutos_(t.r.hora) > min; })[0];
  if (!x) { Logger.log("No hay nada en los días que siguen."); return; }
  const m = pcCorreo_(x.r);
  MailApp.sendEmail(DIAG_EMAIL, "[Ensayo] " + m.asunto, m.texto, { htmlBody: m.html, name: REMITENTE_DISPLAY_NAME });
  Logger.log("Mandado: " + x.f + " " + x.r.hora + ". Días con algo: " + Object.keys(dias).join(", "));
}
