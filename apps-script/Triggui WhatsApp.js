/* ══════════════════ 💬 WHATSAPP DEL LUNES · API de Meta (V1) ══════════════════
 * Cada lunes, UNA plantilla por persona (la imagen de la vista previa, el título, la frase y la liga de la
 * edición) y sus botones: tarjeta, melodía y video (Kids: los dos primeros), con palabras de ESE libro si Meta ya
 * aprobó su plantilla (waPrepararLibros); si no, con los de siempre.
 * Lo que sigue lo manda triggui.com/api/wa cuando la persona toca su botón, dentro de la
 * conversación que abre ese toque: sin plantilla, y con más botones para seguir.
 *
 * Solo a quien dijo que sí, con la MISMA elegibilidad del correo del lunes (listaWhatsApp_):
 *   columna «WhatsApp» de la hoja (encabezado exacto; la agrega Badir en la primera columna libre)
 *     «sí» (con o sin fecha) → plantilla de adultos  ·  «sí kids» → la de Kids  ·  «baja …» → nada
 *     «pausa hasta AAAA-MM-DD · antes: sí …» → nada hasta ese día; después, como estaba
 *     «sí prueba AAAA-MM-DD» → pidió UN solo mensaje, el de su prueba (salió al registrarse): no recibe los lunes
 *     «sí fijo» → le llega siempre, sin preguntarle (lo escribe Badir)  ·  «sí AAAA-MM-DD hasta AAAA-MM-DD» → tocó «Sí, cada lunes»: le llega hasta ese día («Triggui Apuntados»)
 *   triggui.com/api/wa escribe «baja AAAA-MM-DD · antes: …» cuando alguien responde BAJA o STOP (o toca «Ya no recibirlos» en
 *   AJUSTES), y la regresa a como estaba si toca «Fue sin querer».
 *
 * Candados:
 *   · Nada sale si la propiedad WA_ACTIVO no dice «si». Primero waEnsayo(): cuenta y arma, no manda.
 *   · Primero los que pagan. Si los elegibles pasan de WA_TOPE (250 si falta), salen los primeros WA_TOPE en ese orden
 *     y el aviso dice cuántos quedaron fuera (C481).
 *   · La prueba de 28 días (SUBSCRIBED_TRIAL) no recibe el WhatsApp de los lunes: un solo mensaje, en el momento de
 *     registrarse, y después correo (Badir, 16 de noviembre de 2026, 18:54, y 21 de diciembre, 22:56).
 *   · Nunca dos veces la misma edición al mismo número (hoja «WA envíos»).
 *   · Un error de cuenta, de token o de cobro detiene el envío; uno de una persona, no. Si una plantilla no se puede usar, sale la
 *     que sigue (la del libro, la de siempre, la de antes): solo se detiene si ninguna sirve.
 *   · El límite de Meta (personas distintas a las que el negocio escribe primero en 24 horas, del portafolio):
 *     antes de mandar se lee el escalón del número y se usa el 90 %; lo que no cupo sigue al día siguiente
 *     (waContinuarEnvio, una sola vez por día, hasta 6 días y solo con la misma edición), sin repetir a nadie.
 *   · La calidad del número (C485): antes de mandar se leen su calificación, su estado y lo que dice Meta de él
 *     (quality_rating, status y health_status). Si la calidad es amarilla o roja, si no está conectado, si Meta lo
 *     tiene bloqueado o si no se pudo leer, ese envío no sale y llega el aviso; con verde, o sin calificación
 *     todavía (número nuevo), sí. El resumen de la noche dice cómo quedó.
 *
 * Las puertas del lunes (C1030, «Triggui Puertas»): con WA_PUERTAS en «si», llega una pregunta con tres botones en lugar del libro de la
 * semana, en adultos y en Kids, en español y en inglés. Si algo falta (la plantilla, el archivo o los libros), sale lo de siempre.
 *
 * Lo que avisa Meta por triggui.com/api/wa además de los mensajes (C485):
 *   · user_preferences: alguien dejó de aceptar el marketing desde el menú de WhatsApp → «baja» en la hoja.
 *     Si lo vuelve a aceptar, se anota y su columna no cambia: volver a mandarle es decisión de Badir.
 *   · message_template_status_update: Meta pausó, desactivó, marcó o rechazó una plantilla nuestra → correo a Badir.
 *
 * LO QUE SALE AL MOMENTO (waAlMomento_), una sola vez por número y motivo, con la edición de la semana de su perfil:
 *   · «pago»: pagó el Completo o el Anual y dejó su número con el texto del permiso. El alta escribe «sí AAAA-MM-DD» y sale
 *     la bienvenida de su perfil: su primer libro, cerrado, y tres botones para decir dónde abrirlo («triggui_bienvenida_v3» y «triggui_bienvenida_kids_v3»; si Meta
 *     todavía no las aprueba, las «_v2», con la liga de su libro y la de la app).
 *     Mientras Meta no la apruebe, la de antes (C484); en Kids, si tampoco, la de los lunes de Kids.
 *   · «prueba»: marcó la casilla del formulario («Es uno solo y llega ahora»). El alta escribe «sí prueba AAAA-MM-DD» y sale
 *     la suya («triggui_prueba_v3», «triggui_prueba_kids_v3»; antes, las «_v2»): también cerrado, y dice que por aquí es uno solo y que los demás llegan al correo.
 * Salen solo si además WA_BIENVENIDA dice «si». Las plantillas las crea en Meta waCrearPlantillas() (con go).
 * Si Meta avisa que uno de estos no llegó (el número no tiene WhatsApp, por ejemplo), le llega un correo a Badir.
 *
 * Propiedades del script (Configuración del proyecto › Propiedades del script; nunca en el código):
 *   WA_TOKEN        token del usuario del sistema con whatsapp_business_messaging
 *   WA_NUMERO_ID    identificador del número en la API (no es el número de teléfono)
 *   WA_ACTIVO       «si» para mandar de verdad
 *   WA_TOPE         máximo de personas por lunes (250 si falta: lo que Meta deja hoy en un día)
 *   WA_PRUEBA_TEL   tu número con lada (52…), para waProbarConmigo()
 *   WA_PUENTE_CLAVE la misma clave que tiene triggui.com/api/wa en Vercel (32 caracteres o más)
 *   WA_BIENVENIDA   «si» para mandar lo que sale al momento: la bienvenida de quien paga y el mensaje de la prueba
 *   Para leer las plantillas aprobadas, waCrearPlantillas() y waPrepararLibros(): WA_WABA_ID y WA_APP_ID.
 *   Para waRegistrarNumero(): WA_PIN, los seis dígitos de la verificación en dos pasos del número (los pone Badir).
 *   Opcionales: WA_VERSION (v26.0) · WA_IDIOMA_ES (es_MX) · WA_IDIOMA_EN (en_US) · WA_HORA (9)
 *
 * Usa del cartero: SHEET_NAME, UNSUBSCRIBE_COL, CONTENIDO_URL, DIAG_EMAIL, isRowUnsubscribed,
 * debeMarcarseExpired y leerIdiomaFila. El cartero llama a waPuente_ desde doPost (action=wa_puente).
 * ═══════════════════════════════════════════════════════════════════════════════ */

const WA_VERSION_DEF = "v26.0";
const WA_TOPE_DEF = 250;   // antes, 60: era un freno para no gastar de más, no un límite de Meta. Con el sí de Badir del 30 de diciembre de 2026, 21:11
const WA_HORA_DEF = 9;
const WA_PAUSA_MS = 300;
const WA_TIEMPO_MS = 255000;   // Google corta una corrida a los seis minutos, sin avisar. A los cuatro y cuarto se deja de mandar, y lo que falta sigue en un minuto, solo (30 de diciembre de 2026: con 250 lugares ya no cabe en una corrida)
const WA_APP_BASE = "https://app.triggui.com/";
const WA_KIDS_URL = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/contenido_kids.json";
const WA_MARCA = "?w=s&utm_content=lunes";        // la página la vuelve utm_source=whatsapp · utm_medium=sala
const WA_COL_PERMISO = "WHATSAPP";
const WA_HOJA_ENVIOS = "WA envíos";
const WA_HOJA_EVENTOS = "WA eventos";
const WA_ENC_ENVIOS = ["Fecha", "Edición", "Teléfono", "Nombre", "Idioma", "Catálogo", "wamid", "Resultado", "Detalle"];
const WA_ENC_EVENTOS = ["Fecha", "Tipo", "wamid", "Teléfono", "Valor", "Detalle"];
/* Las plantillas de antes del 22 de diciembre de 2026, aprobadas en Meta: son el respaldo (WA_ANTES). */
const WA_PLANTILLA_ADULTOS = "triggui_lunes";
const WA_PLANTILLA_NINOS = "triggui_lunes_ninos";
const WA_PLANTILLA_BIENVENIDA = "triggui_bienvenida_libro";   // C484; la de utilidad «triggui_bienvenida» quedó atrás
const WA_PLANTILLA_BIENVENIDA_KIDS = "triggui_bienvenida_kids";
const WA_EDICION_BIENVENIDA = "bienvenida";        // así se anota en «WA envíos» (columna Edición); su slug, en Detalle
const WA_EDICION_PRUEBA = "prueba";                // el único mensaje de la prueba
const WA_USO_DEL_LIMITE = 0.9;                     // del límite diario de Meta se usa el 90 %: el resto, para bienvenidas
const WA_DIAS_DE_PAUSA = 30;                       // «Una pausa de un mes»
const WA_DIAS_DE_CONTINUACION = 6;                 // lo que no cupo sigue al día siguiente, hasta 6 días después
const WA_CAMPO_LIMITE = "whatsapp_business_manager_messaging_limit";   // el de hoy; messaging_limit_tier quedó retirado
const WA_CAMPOS_CALIDAD = "quality_rating,status,health_status";       // del nodo del número (páginas de Meta del 17 de noviembre de 2026)
const WA_CALIDADES_QUE_SALEN = ["GREEN", "NA", "UNKNOWN"];             // verde, o sin calificación todavía
/* Lo que Meta puede avisar de una plantilla (message_template_status_update) y lo que amerita un correo a Badir. */
const WA_EVENTOS_PLANTILLA = ["APPROVED", "ARCHIVED", "UNARCHIVED", "DELETED", "DISABLED", "FLAGGED", "IN_APPEAL",
  "LIMIT_EXCEEDED", "LOCKED", "PAUSED", "PENDING", "REINSTATED", "PENDING_DELETION", "REJECTED"];
const WA_EVENTOS_DE_ALERTA = { PAUSED: "pausada por Meta", DISABLED: "desactivada por Meta", FLAGGED: "marcada por Meta con calidad baja",
  REJECTED: "rechazada por Meta", PENDING_DELETION: "por borrarse en Meta", DELETED: "borrada en Meta", LOCKED: "bloqueada por Meta",
  ARCHIVED: "archivada en Meta", LIMIT_EXCEEDED: "con el aviso LIMIT_EXCEEDED de Meta" };

const WA_MARCA_BIENVENIDA = "?w=s&utm_content=bienvenida";   // la página de la edición la vuelve utm_source=whatsapp · utm_medium=sala
const WA_MARCA_PRUEBA = "?w=s&utm_content=prueba";
const WA_MARCA_PERFIL = "?w=s&utm_content=perfil";           // C477: la liga que confirma un cambio de perfil
const WA_APP_EXPLORAR = "https://app.triggui.com/?utm_source=whatsapp&utm_medium=bienvenida&utm_campaign=explorar";
const WA_APP_EXPLORAR_KIDS = "https://app.triggui.com/kids?utm_source=whatsapp&utm_medium=bienvenida&utm_campaign=explorar";
/* Lo que contesta Meta cuando una plantilla todavía no se puede usar (no existe, sin aprobar, pausada o desactivada). */
const WA_SIN_PLANTILLA = [132001, 132015, 132016];
/* Por qué no llegó un mensaje, dicho para una persona. Lo demás se dice con el código y el texto de Meta. */
const WA_POR_QUE_NO = {
  "131026": "ese número no tiene WhatsApp o no acepta mensajes de empresas",
  "131049": "Meta no lo entregó para no saturar a esa persona de mensajes de marketing",
  "131050": "esa persona dejó de aceptar marketing desde el menú de WhatsApp",
  "130472": "Meta tiene a ese número en una prueba suya y no le entrega marketing"
};

/* ─────────────────────────────── las plantillas: la ÚNICA fuente de sus textos ───────────────────────────────
 * Rehechas el 22 de diciembre de 2026 (encargo de Badir de las 7:23; la voz: temas/triggui/documentos/2026-12-22_la-voz-de-triggui.md
 * del Cerebro):
 *   · La baja ya no va en el pie, que es lo último que se lee antes de los botones: va al final del texto, con AJUSTES
 *     (pasar a Kids, una pausa o dejarlos). El pie, que siempre se ve, invita y dice qué manda cada botón, en su orden.
 *   · Los botones hablan como la persona: al tocarlos, se quedan escritos en su chat.
 *   · Cada libro estrena sus propios botones (WA_BOTONES_URL y waPrepararLibros). Si Meta no aprobó su plantilla a tiempo, sale
 *     la de siempre (…_v2); si esa tampoco está, la de antes (WA_ANTES). El lunes no se detiene por una plantilla.
 *   · La prueba tiene la suya: dice que por aquí es una sola y que los demás libros llegan al correo.
 *   · Tres botones como mucho: con cuatro o más, Meta no deja ver el mensaje en la computadora (sus reglas del 22 de diciembre).
 *   · Reglas de Meta: botón, 25 letras y sin variables ni emojis (los rechazó el 22 de diciembre, a las 7:51: «Los botones no
 *     pueden contener variables, nuevas líneas, emojis ni caracteres con formato»); pie, 60, tampoco con emojis; texto, 1,024,
 *     sin empezar ni acabar en variable; dos plantillas con el mismo texto y el mismo pie se rechazan por duplicadas. Los
 *     emojis van en los botones que manda triggui.com/api/wa después del primer toque: esos sí los aceptan. */
const WA_SALIDA = {
  es: "¿Cambios o una pausa? Escribe AJUSTES. Para dejar estos mensajes, escribe BAJA.",
  en: "Changes or a break? Write SETTINGS. To stop these messages, write STOP."
};
const WA_PIES = {
  adultos: { es: "Su tarjeta, su melodía o su video: toca y te llega", en: "Its card, its melody or its video: tap and it's here" },
  kids: { es: "Su tarjeta o su melodía: toca y te llega", en: "Its card or its melody: tap and it's here" }
};
const WA_TOQUES = {
  adultos: { es: ["Quiero la tarjeta", "Quiero oír su melodía", "Quiero ver el video"], en: ["I want the card", "Play me the melody", "Show me the video"] },
  kids: { es: ["Queremos la tarjeta", "Queremos la melodía"], en: ["We want the card", "Play us the melody"] }
};
const WA_PLANTILLAS = [
  { uso: "lunes", cat: "adultos", idioma: "es", nombre: "triggui_lunes_v2",
    cuerpo: "Tu libro de esta semana: *{{1}}*\n{{2}}\n\nÁbrelo aquí: https://app.triggui.com/{{3}}\n\n" + WA_SALIDA.es,
    pie: WA_PIES.adultos.es, toques: WA_TOQUES.adultos.es },
  { uso: "lunes", cat: "adultos", idioma: "en", nombre: "triggui_lunes_v2",
    cuerpo: "Your book this week: *{{1}}*\n{{2}}\n\nOpen it here: https://app.triggui.com/{{3}}\n\n" + WA_SALIDA.en,
    pie: WA_PIES.adultos.en, toques: WA_TOQUES.adultos.en },
  { uso: "lunes", cat: "kids", idioma: "es", nombre: "triggui_lunes_kids_v2",
    cuerpo: "Para leer con tus niños esta semana: *{{1}}*\n{{2}}\n\nÁbranlo juntos aquí: https://app.triggui.com/{{3}}\n\n" + WA_SALIDA.es,
    pie: WA_PIES.kids.es, toques: WA_TOQUES.kids.es },
  { uso: "lunes", cat: "kids", idioma: "en", nombre: "triggui_lunes_kids_v2",
    cuerpo: "To read with your kids this week: *{{1}}*\n{{2}}\n\nOpen it together here: https://app.triggui.com/{{3}}\n\n" + WA_SALIDA.en,
    pie: WA_PIES.kids.en, toques: WA_TOQUES.kids.en },
  { uso: "prueba", cat: "adultos", idioma: "es", nombre: "triggui_prueba_v2",
    cuerpo: "Tu primer libro ya está aquí: *{{1}}*\n{{2}}\n\nÁbrelo aquí: https://app.triggui.com/{{3}}\n\nPor WhatsApp te mandamos solo este. Los que siguen llegan a tu correo: dos cada semana, 28 días gratis.",
    pie: WA_PIES.adultos.es, toques: WA_TOQUES.adultos.es },
  { uso: "prueba", cat: "adultos", idioma: "en", nombre: "triggui_prueba_v2",
    cuerpo: "Your first book is here: *{{1}}*\n{{2}}\n\nOpen it here: https://app.triggui.com/{{3}}\n\nOnly this one comes by WhatsApp. The next ones go to your email: two every week, free for 28 days.",
    pie: WA_PIES.adultos.en, toques: WA_TOQUES.adultos.en },
  { uso: "prueba", cat: "kids", idioma: "es", nombre: "triggui_prueba_kids_v2",
    cuerpo: "El primer libro para leer con tus niños ya está aquí: *{{1}}*\n{{2}}\n\nÁbranlo juntos aquí: https://app.triggui.com/{{3}}\n\nPor WhatsApp te mandamos solo este. Los que siguen llegan a tu correo: dos cada semana, 28 días gratis.",
    pie: WA_PIES.kids.es, toques: WA_TOQUES.kids.es },
  { uso: "prueba", cat: "kids", idioma: "en", nombre: "triggui_prueba_kids_v2",
    cuerpo: "The first book to read with your kids is here: *{{1}}*\n{{2}}\n\nOpen it together here: https://app.triggui.com/{{3}}\n\nOnly this one comes by WhatsApp. The next ones go to your email: two every week, free for 28 days.",
    pie: WA_PIES.kids.en, toques: WA_TOQUES.kids.en },
  /* La bienvenida de quien paga: {{1}} es el saludo («Listo, Ana», o «Listo» si no hay nombre: un parámetro no puede ir vacío;
     en inglés, el nombre o «friend») y {{2}} el título. Sus dos botones son ligas: la edición y la app. Dice «cada semana», sin
     día ni hora (Badir, 16 de noviembre de 2026, 21:32). */
  { uso: "bienvenida", cat: "adultos", idioma: "es", nombre: "triggui_bienvenida_v2",
    cuerpo: "¡{{1}}! Ya estás en Triggui.\nTu primer libro te está esperando: *{{2}}*\n\nCada semana te llega otro por aquí, y dos a tu correo.\n\n" + WA_SALIDA.es,
    pie: "Una señal para mejorar tu ánimo", ligas: ["Abrir mi libro", "Conocer la app"], app: WA_APP_EXPLORAR },
  { uso: "bienvenida", cat: "adultos", idioma: "en", nombre: "triggui_bienvenida_v2",
    cuerpo: "All set, {{1}}! You're in Triggui.\nYour first book is waiting for you: *{{2}}*\n\nAnother one comes here every week, and two to your email.\n\n" + WA_SALIDA.en,
    pie: "A signal to lift your mood", ligas: ["Open my book", "Meet the app"], app: WA_APP_EXPLORAR },
  { uso: "bienvenida", cat: "kids", idioma: "es", nombre: "triggui_bienvenida_kids_v2",
    cuerpo: "¡{{1}}! Ya están en Triggui Kids.\nSu primer libro los está esperando: *{{2}}*\n\nCada semana les llega otro por aquí, y dos a tu correo.\n\n" + WA_SALIDA.es,
    pie: "Un cuento que abre un libro", ligas: ["Abrirlo juntos", "La app de Kids"], app: WA_APP_EXPLORAR_KIDS },
  { uso: "bienvenida", cat: "kids", idioma: "en", nombre: "triggui_bienvenida_kids_v2",
    cuerpo: "All set, {{1}}! You're in Triggui Kids.\nYour first book is waiting for you: *{{2}}*\n\nAnother one comes here every week, and two to your email.\n\n" + WA_SALIDA.en,
    pie: "A story that opens a book", ligas: ["Open it together", "The Kids app"], app: WA_APP_EXPLORAR_KIDS }
];
/* 📖 El primer mensaje de quien paga o prueba, y el de cada lunes, son «Te abrí un libro» (paDefiniciones_, en «Triggui Puertas»; C1090, go de Badir del 28 de diciembre de 2026, 23:08). Estas de aquí son su
 * respaldo mientras Meta las aprueba. Las ocho «_v3» del libro cerrado (C1068) duraron del 27 al 29 de diciembre: preguntaban dónde abrirlo, y ese paso sobraba. */
/* Las de antes, ya aprobadas: el respaldo mientras Meta revisa las nuevas o si pausa alguna. */
const WA_ANTES = {
  lunes: { adultos: WA_PLANTILLA_ADULTOS, kids: WA_PLANTILLA_NINOS },
  prueba: { adultos: WA_PLANTILLA_ADULTOS, kids: WA_PLANTILLA_NINOS },
  bienvenida: { adultos: WA_PLANTILLA_BIENVENIDA, kids: WA_PLANTILLA_BIENVENIDA_KIDS }
};
const WA_ACCIONES = ["tarjeta", "melodia", "video"];
/* Los botones de cada libro: los escribe el horno al tachar el libro anterior de la lista (scripts/botones-wa.mjs). */
const WA_BOTONES_URL = "https://app.triggui.com/botones-wa.json";

/* Errores de Meta que detienen el envío entero (de cuenta, token, permiso, plantilla, cobro o ritmo).
   Los demás (número que no recibe, tope de marketing de esa persona…) solo saltan a esa persona. */
const WA_ERRORES_FATALES = [1, 2, 3, 4, 10, 190, 200, 368, 80007, 130429, 131000, 131031, 131042,
  131048, 131057, 132000, 132001, 132005, 132007, 132012, 132015, 132016, 132018, 133010];

/* ─────────────────────────────── lo que corre Badir ─────────────────────────────── */

/** Cuenta y arma todo sin mandar nada ni escribir en la hoja. Córrelo antes de cada cambio. */
function waEnsayo() { return waCorrer_(true); }

/** El envío del lunes (lo llama el activador de waInstalarLunes). */
function waEnviarLunes() { return waCorrer_(false); }

/** Te manda a ti (WA_PRUEBA_TEL) la plantilla de esta semana. */
function waProbarConmigo() { return waProbar_("es", "adultos"); }
function waProbarConmigoEnIngles() { return waProbar_("en", "adultos"); }
function waProbarConmigoNinos() { return waProbar_("es", "kids"); }

/** Cómo está todo, sin enseñar ninguna clave: las banderas, qué claves están puestas (sí o no) y los activadores. Solo lee. */
function waEstado() {
  const p = PropertiesService.getScriptProperties();
  const hay = function (k) { return !!String(p.getProperty(k) || "").trim(); };
  const r = { WA_ACTIVO: waProp_("WA_ACTIVO", "(vacía)"), WA_BIENVENIDA: waProp_("WA_BIENVENIDA", "(vacía)"), WA_TOPE: waProp_("WA_TOPE", "(vacía)"),
    WA_HORA: waProp_("WA_HORA", "(vacía)"), PERFIL_ACTIVO: waProp_("PERFIL_ACTIVO", "(vacía)"), puestas: {},
    activadores: ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }) };
  ["WA_TOKEN", "WA_NUMERO_ID", "WA_WABA_ID", "WA_APP_ID", "WA_PUENTE_CLAVE", "WA_ADMIN_CLAVE", "STRIPE_PUENTE_CLAVE", "BAJAS_SECRETO"].forEach(function (k) { r.puestas[k] = hay(k); });
  Logger.log(JSON.stringify(r, null, 1));
  return r;
}

/** Qué día salieron el último correo y el último WhatsApp del lunes, qué está programado y qué mensajes no tiene Meta aprobados («nombre idioma CÓMO_VA»; null si no se pudo saber): para el vigía de cada mañana
 *  (scripts/vigia.py), que lo lee por triggui.com/api/salud. Solo fechas y nombres: ni personas, ni cuántas son. */
function waSalud_() {
  const cfg = waConfig_(), en = cfg.token && cfg.wabaId ? waPlantillasEnMeta_(cfg) : null;
  return { ok: true, correo: waProp_("ULTIMO_CORREO_DIA", ""), whatsapp: waProp_("WA_ULTIMO_LUNES", ""), activadores: ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }),
    plantillas: en ? Object.keys(en).filter(function (k) { return en[k] !== "APPROVED"; }).map(function (k) { return k.replace("|", " ") + " " + en[k]; }) : null };
}

/** Prende o apaga lo que sale al momento: la bienvenida de quien paga y el mensaje de la prueba. Pide el go de Badir. */
function waPrenderAlMomento() { PropertiesService.getScriptProperties().setProperty("WA_BIENVENIDA", "si"); return waEstado(); }
function waApagarAlMomento() { PropertiesService.getScriptProperties().setProperty("WA_BIENVENIDA", "no"); return waEstado(); }

/** Los activadores: el envío los lunes a WA_HORA (9) y el resumen a las 21. Es una tarea programada: pide el go de Badir. */
function waInstalarLunes() {
  const hora = parseInt(waProp_("WA_HORA", String(WA_HORA_DEF)), 10);
  const h = (isFinite(hora) && hora >= 6 && hora <= 20) ? hora : WA_HORA_DEF;
  ScriptApp.getProjectTriggers().forEach(function (t) {
    const f = t.getHandlerFunction();
    if (f === "waEnviarLunes" || f === "waResumenDelLunes") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("waEnviarLunes").timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(h).create();
  ScriptApp.newTrigger("waResumenDelLunes").timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(21).create();
  Logger.log("Listo: envío los lunes entre las " + h + " y las " + (h + 1) + ", resumen entre las 21 y las 22.");
  return { ok: true, hora: h };
}

/** Quita los dos activadores (y la continuación, si había una programada). */
function waQuitarLunes() {
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(function (t) {
    const f = t.getHandlerFunction();
    if (f === "waEnviarLunes" || f === "waResumenDelLunes" || f === "waContinuarEnvio") { ScriptApp.deleteTrigger(t); n++; }
  });
  try { PropertiesService.getScriptProperties().deleteProperty("WA_CONTINUACION"); } catch (e) {}
  Logger.log("Quité " + n + " activador(es).");
  return { ok: true, quitados: n };
}

/** Lo corre el activador de un día después cuando el límite de Meta no alcanzó: sigue con quienes faltan. */
function waContinuarEnvio() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "waContinuarEnvio") ScriptApp.deleteTrigger(t);
  });
  return waCorrer_(false, true);
}

/* ─────────────────────────────── el envío ─────────────────────────────── */

function waCorrer_(ensayo, continuacion) {
  const cfg = waConfig_();
  if (!ensayo) {
    if (!cfg.activo) return waAviso_("WA_ACTIVO no dice «si»: no mandé nada. Corre waEnsayo() para ver qué saldría.", true);
    if (!cfg.token || !cfg.numeroId) return waAviso_("Faltan WA_TOKEN o WA_NUMERO_ID: no mandé nada.", true);
  }
  const cache = CacheService.getScriptCache();
  if (!ensayo) {
    if (cache.get("wa_envio_en_curso")) return waAviso_("Ya hay un envío corriendo: no mandé nada.", true);
    cache.put("wa_envio_en_curso", "1", 1800);
  }
  const empezo = Date.now();
  let resumen = { aceptados: 0, personas: 0 };   // afuera del try: si algo truena a medio ciclo, el aviso dice cuántos sí salieron
  try {
    // El ritmo de cada quien (puHoyNo_, «Triggui Puertas»): a quien no da señal le llega uno al mes, sin preguntarle ni avisarle. Quien hoy descansa no ocupa lugar en el tope.
    const L = waPersonas_(), historia = puHistoria_(), hoy = new Date();
    const descansan = L.personas.filter(function (p) { return puHoyNo_(p, historia[p.clave], hoy); });
    // El freno («Triggui Apuntados»): si el lunes pasado se fueron varios, este solo sale a quien dijo que sí, a quien paga, a los fijos y a quien ha dado señal.
    const lee = function (n) { const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); return h ? h.getDataRange().getValues().slice(1) : []; };
    const freno = apFreno_(apSemanas_(lee(WA_HOJA_ENVIOS), lee(WA_HOJA_EVENTOS)).filter(function (x) { return x.dia !== puLunes_(hoy); }));
    const lesToca = L.personas.filter(function (p) { return !puHoyNo_(p, historia[p.clave], hoy); }), personas = lesToca.filter(function (p) { return !freno || apPasaElFreno_(p, historia[p.clave], hoy); }), frenados = lesToca.length - personas.length;
    resumen = { ensayo: ensayo, personas: personas.length, filtros: L.resumen, porIdioma: { es: 0, en: 0 },
      porCatalogo: { adultos: 0, kids: 0 }, aceptados: 0, yaTenian: 0, errores: 0, detenido: "", muestra: null,
      pendientes: 0, sinTiempo: 0, limite: null, continua: false, fueraDelTope: 0, descansan: descansan.length, freno: freno, frenados: frenados };
    // C481: si son más que el tope, salen los primeros del tope en orden (primero los que pagan) y el aviso lo dice.
    if (personas.length > cfg.tope) {
      resumen.fueraDelTope = personas.length - cfg.tope;
      personas.splice(cfg.tope);
    }
    if (!personas.length && descansan.length) return waAviso_("Hoy no le toca a nadie: los " + descansan.length + " que tienen «sí» llevan " + PU_SIN_SENAL + " lunes o más sin dar señal y van en uno al mes.", !ensayo);
    if (!personas.length) return waAviso_(L.resumen.prueba
      ? "Nadie con «sí» recibe este lunes: los que lo tienen están en la prueba (" + L.resumen.prueba + "), que solo recibe un mensaje, al registrarse."
      : "Nadie tiene «sí» en la columna WhatsApp: no hay a quién mandar.", !ensayo);
    const ed = waEdiciones_(personas.some(function (p) { return p.cat === "kids"; }));
    const enMeta = (cfg.token && cfg.wabaId) ? waPlantillasEnMeta_(cfg) : null;
    const fichas = enMeta ? waFichas_() : null;
    // Lo que sale, en orden: «Te abrí un libro» (C1090); si está apagada o sin aprobar, la pregunta (C1030); y si tampoco, el libro de la semana.
    const semanal = { adultos: String(ed.adultos._slug), kids: ed.kids ? String(ed.kids._slug) : "" };
    const pagina = paPreparar_(cfg, enMeta, semanal, historia), puerta = puPreparar_(cfg, enMeta, semanal, historia);
    const armados = personas.map(function (p) {
      const libro = ed[p.cat];
      const lang = p.lang === "en" && waTieneEn_(libro) ? "en" : "es";
      const formas = waCandidatas_("lunes", p.cat, lang, libro, cfg, enMeta, fichas);
      const cuerpo = waPayload_(p, libro, cfg, "", formas[0]);
      resumen.porIdioma[cuerpo._lang]++;
      resumen.porCatalogo[p.cat]++;
      return { p: p, libro: libro, cuerpo: cuerpo, formas: formas, antes: [pagina ? pagina(p) : null, puerta ? puerta(p) : null].filter(Boolean) };
    });
    resumen.plantillas = {};
    // Cada imagen de encabezado tiene que existir antes de mandar: si Meta no la encuentra, falla después y ya no se repite. Pedirla aquí también la deja lista en la orilla de Vercel, para cuando la pida
    // Meta. Si falta la de una página, a esa persona le sale lo que sigue; si falta la del libro de la semana y alguien la necesita, no sale nada.
    const existe = waExisteImagen_();
    armados.forEach(function (a) { a.antes = a.antes.filter(function (x) { return existe(x.imagen); }); });
    const faltan = Object.keys(armados.reduce(function (s, a) { const u = a.cuerpo.template.components[0].parameters[0].image.link; if (!a.antes.length && !existe(u)) s[u] = true; return s; }, {}));
    if (faltan.length) return waAviso_("No encuentro la imagen de la edición (" + faltan.join(", ") + "): no mandé nada.", !ensayo);
    const deLunes = function (que) { return armados.filter(function (a) { return a.antes[0] && a.antes[0].edicion.indexOf(que) === 0; }).length; };
    resumen.conPagina = deLunes(PA_EDICION); resumen.conPuerta = deLunes(PU_EDICION); resumen.preguntamos = armados.filter(function (a) { return a.antes[0] && a.antes[0].nombre.indexOf(AP_PLANTILLA) === 0; }).length;
    resumen.ultimos = armados.filter(function (a) { return a.antes[0] && a.antes[0].nombre.indexOf("triggui_ultimo_lunes") === 0; }).length;
    const slugs = Object.keys(armados.reduce(function (s, a) { s[a.antes[0] ? a.antes[0].edicion : a.libro._slug] = true; return s; }, {})).sort();
    if (continuacion) {
      const motivo = waContinuacionVale_(slugs);
      if (motivo) { waOlvidarContinuacion_(); return waAviso_("No seguí el envío: " + motivo, true); }
    }
    if (cfg.token && cfg.numeroId) {
      // C485: con la calidad amarilla o roja, sin conexión, bloqueado por Meta o sin poder leerla, no sale nada.
      resumen.calidad = waCalidad_(cfg);
      if (!ensayo && !resumen.calidad.puede) {
        if (continuacion) waOlvidarContinuacion_();
        return waAviso_("No salió nada: " + resumen.calidad.motivo + ". Calidad: " + waCalidadTexto_(resumen.calidad) + "." +
          (resumen.calidad.detalle ? " Meta dice: " + resumen.calidad.detalle.replace(/[.\s]+$/, "") + "." : "") +
          " Revísalo en WhatsApp Manager. Cuando esté resuelto, corre waEnviarLunes(): sale sin repetir a nadie." +
          (continuacion ? " La continuación de esta edición quedó cancelada." : ""), true);
      }
      resumen.limite = waLimiteMeta_(cfg);
      resumen.limite.presupuesto = isFinite(resumen.limite.limite) ? Math.floor(resumen.limite.limite * WA_USO_DEL_LIMITE) : null;
    }
    if (ensayo) {
      const a = armados[0];
      const copia = JSON.parse(JSON.stringify(a.antes[0] ? a.antes[0].cuerpo : a.cuerpo));
      copia.to = waTapa_(copia.to);
      resumen.muestra = copia;
      Logger.log("Ensayo: " + JSON.stringify(resumen));
      return resumen;
    }
    const hoja = waHoja_(WA_HOJA_ENVIOS, WA_ENC_ENVIOS);
    // Lo que ya salió hoy también cuenta para el límite de Meta: el envío puede ir en varias corridas.
    const deHoy = lee(WA_HOJA_ENVIOS).filter(function (f) { return f[0] && typeof f[0].getTime === "function" && String(f[7]) === "aceptado" && Utilities.formatDate(f[0], Session.getScriptTimeZone(), "yyyy-MM-dd") === waHoy_(); }).length;
    const presupuesto = resumen.limite.presupuesto === null ? Infinity : Math.max(0, resumen.limite.presupuesto - deHoy);
    const ya = {}, sinUsar = {};
    for (let i = 0; i < armados.length; i++) {
      const a = armados[i];
      const tiene = function (edicion) { if (!ya[edicion]) ya[edicion] = waYaEnviados_(hoja, edicion); return !!ya[edicion][a.p.clave]; };
      if (a.antes.length ? a.antes.some(function (x) { return tiene(x.edicion); }) : tiene(a.libro._slug)) { resumen.yaTenian++; continue; }
      if (resumen.aceptados >= presupuesto) { resumen.pendientes++; continue; }   // no cupo hoy: sigue mañana
      if (Date.now() - empezo > WA_TIEMPO_MS) { resumen.sinTiempo++; continue; }   // no alcanzó el tiempo de esta corrida: sigue en un minuto
      // Si Meta dice que esa plantilla no se puede usar (sin aprobar, pausada o desactivada), sale la que sigue: el lunes no se detiene.
      let r = null, usada = "", detalle = "", slug = a.libro._slug;
      for (let j = 0; !r && j < a.antes.length; j++) {
        const x = a.antes[j];
        if (sinUsar[x.nombre]) continue;
        usada = x.nombre; slug = x.edicion; detalle = x.detalle || "";
        r = waMandar_(cfg, x.cuerpo);
        if (!r.ok && WA_SIN_PLANTILLA.indexOf(Number(r.codigo)) !== -1) { sinUsar[usada] = true; r = null; }
      }
      if (!r) {   // ni la página ni la pregunta: el libro de la semana
        slug = a.libro._slug; detalle = "";
        if (tiene(slug)) { resumen.yaTenian++; continue; }
      }
      for (let j = 0; !r && j < a.formas.length; j++) {
        usada = a.formas[j].nombre;
        if (sinUsar[usada + "|" + a.cuerpo._lang] && j < a.formas.length - 1) continue;
        const envio = waPayload_(a.p, a.libro, cfg, "", a.formas[j]);
        delete envio._lang;
        r = waMandar_(cfg, envio);
        if (r.ok || WA_SIN_PLANTILLA.indexOf(Number(r.codigo)) === -1) break;
        sinUsar[usada + "|" + a.cuerpo._lang] = true;
        if (j < a.formas.length - 1) r = null;
      }
      if (r.ok) {   // se cuenta antes de anotar: si la hoja falla, el aviso no miente
        resumen.aceptados++; ya[slug][a.p.clave] = true;
        resumen.plantillas[usada] = (resumen.plantillas[usada] || 0) + 1;
      }
      hoja.appendRow([new Date(), slug, "'" + a.p.tel, a.p.nombre, a.cuerpo._lang, a.p.cat,
        r.ok ? r.wamid : "", r.ok ? "aceptado" : "error " + r.codigo, r.ok ? usada + (detalle ? " · " + detalle : "") : r.detalle]);
      if (!r.ok) {
        resumen.errores++;
        if (waEsFatal_(r)) { resumen.detenido = (r.codigo || ("HTTP " + r.http)) + " · " + r.detalle; break; }
      }
      Utilities.sleep(WA_PAUSA_MS);
    }
    if (resumen.aceptados > 0) try { PropertiesService.getScriptProperties().setProperty("WA_ULTIMO_LUNES", waHoy_()); } catch (e) { Logger.log("No pude anotar el día del envío: " + e.message); }
    if ((resumen.pendientes > 0 || resumen.sinTiempo > 0) && !resumen.detenido) resumen.continua = waProgramarContinuacion_(slugs, !!continuacion, resumen.sinTiempo > 0);
    else waOlvidarContinuacion_();
    const lim = resumen.limite, deQuien = function (p) { return "  · " + (waLimpia_(p.nombre, 40) || "Sin nombre") + " (termina en " + p.tel.slice(-4) + ")"; };
    const callaron = descansan.filter(function (p) { return puHoyNo_(p, historia[p.clave], hoy) === "no contestó"; }), alMes = descansan.filter(function (p) { return callaron.indexOf(p) === -1; });
    waCorreo_("Triggui WhatsApp: " + resumen.aceptados + " de " + resumen.personas + (continuacion ? " (continuación)" : " este lunes"),
      "Salieron: " + resumen.aceptados + " de " + resumen.personas + "\n" +
      "Ya la tenían de antes: " + resumen.yaTenian + "\n" +
      (alMes.length ? "Hoy no les tocaba: " + alMes.length + ". Llevan " + PU_SIN_SENAL + " lunes o más sin dar señal y les llega uno al mes; en cuanto tocan algo, vuelven a cada lunes.\n" +
        alMes.map(function (p) { return deQuien(p) + (puHoyNo_(p, historia[p.clave], hoy) === "descansa" ? ": ya son " + PU_DESCANSA + " o más; descansa hasta que toque algo" : ""); }).join("\n") + "\n" : "") +
      (callaron.length ? "Ya no les llega: " + callaron.length + ". Se les preguntó dos lunes si quieren uno cada semana, y no contestaron ni abrieron su libro. Si quieres dejar a alguien, escribe «sí fijo» en su columna.\n" + callaron.map(deQuien).join("\n") + "\n" : "") +
      (resumen.preguntamos ? "Se les preguntó si quieren uno cada lunes: " + resumen.preguntamos + "\n" : "") +
      (resumen.ultimos ? "Hoy fue su último lunes gratis, y se les dijo cómo seguir por $149 al mes: " + resumen.ultimos + ". Si alguien paga, te llega un correo.\n" : "") +
      (freno ? "El freno está puesto: " + freno + ". A " + frenados + " que no han dicho que sí ni han dado señal, hoy no les salió.\n" : "") +
      (resumen.fueraDelTope ? "Fuera del tope (WA_TOPE, " + cfg.tope + "): " + resumen.fueraDelTope +
        ". Salieron primero los que pagan; sube WA_TOPE para llegar a todos.\n" : "") +
      (L.resumen.eeuu ? "En Estados Unidos: " + L.resumen.eeuu + ". Meta no entrega ahí este mensaje; a quien dejó su correo le llega por correo.\n" : "") +
      "Errores: " + resumen.errores + (resumen.detenido ? "\nSe detuvo: " + resumen.detenido : "") + "\n" +
      "Límite de Meta hoy: " + (isFinite(lim.limite) ? lim.limite + " (se usa " + lim.presupuesto + ")" : "ilimitado") +
      (lim.leido ? "" : ", el más bajo, porque no se pudo leer el escalón") + "\n" +
      "Calidad del número: " + waCalidadTexto_(resumen.calidad) + "\n" +
      (resumen.sinTiempo ? "Faltan " + resumen.sinTiempo + (resumen.continua ? ": siguen en un minuto, sin repetir a nadie." : ". No pude programar lo que falta: corre waEnviarLunes().") + "\n" : "") +
      (resumen.pendientes ? "No cupieron hoy: " + resumen.pendientes + (resumen.continua ? ". Siguen mañana a esta hora, sin repetir a nadie." :
        ". No pude programar la continuación: corre waEnviarLunes() mañana.") + "\n" : "") + "\n" +
      "Español: " + resumen.porIdioma.es + " · inglés: " + resumen.porIdioma.en + " · adultos: " + resumen.porCatalogo.adultos +
      " · Kids: " + resumen.porCatalogo.kids + "\n" + waQuePlantillas_(resumen.plantillas) +
      "\nEl detalle está en la hoja «" + WA_HOJA_ENVIOS + "». A las 21 llega el resumen de entregados y leídos.");
    Logger.log("Envío: " + JSON.stringify(resumen));
    return resumen;
  } catch (e) {
    // Antes del ciclo (falta la columna, la edición viene incompleta, el catálogo no se lee): no salió nada.
    // A medio ciclo (por ejemplo, la hoja no escribió una fila): se dice cuántos sí salieron.
    const motivo = String((e && e.message) || e);
    if (resumen.aceptados > 0) {
      return waAviso_("Se interrumpió: salieron " + resumen.aceptados + " de " + resumen.personas +
        ". Revisa la hoja «" + WA_HOJA_ENVIOS + "» antes de volver a correrlo. Motivo: " + motivo, !ensayo);
    }
    return waAviso_("No salió nada: " + motivo, !ensayo);
  } finally {
    if (!ensayo) cache.remove("wa_envio_en_curso");
  }
}

function waProbar_(lang, cat) {
  const cfg = waConfig_();
  if (!cfg.token || !cfg.numeroId || !cfg.pruebaTel) return waAviso_("Faltan WA_TOKEN, WA_NUMERO_ID o WA_PRUEBA_TEL.", false);
  const tel = waTel_(cfg.pruebaTel);
  if (!tel) return waAviso_("WA_PRUEBA_TEL no parece un número con lada (52…).", false);
  const ed = waEdiciones_(cat === "kids");
  const cuerpo = waPayload_({ tel: tel, clave: waClaveTel_(tel), lang: lang, cat: cat, nombre: "prueba" }, ed[cat], cfg);
  delete cuerpo._lang;
  const r = waMandar_(cfg, cuerpo);
  Logger.log(r.ok ? "Listo: revisa tu WhatsApp y toca los botones." : "No salió: " + (r.codigo || r.http) + " · " + r.detalle);
  return r;
}

/** Quiénes reciben: «sí» en la columna WhatsApp y la misma elegibilidad del correo del lunes. Solo lee. */
function waPersonas_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error("No encuentro la hoja «" + SHEET_NAME + "».");
  const data = sheet.getDataRange().getValues();
  const col = waColumna_(data[0] || [], WA_COL_PERMISO);
  if (!col) throw new Error("Falta la columna «WhatsApp» en la hoja: agrégala en la primera columna libre y escribe «sí» en cada persona que te dio permiso.");
  const colPerfil = waColumna_(data[0] || [], PERFIL_HEADER);   // C477: el perfil decide de qué es su WhatsApp
  const vistos = {};
  const personas = [];
  // sinSi: tienen celular y no tienen un «sí» que se entienda, así que no les llega (quien dice «no» no cuenta); sinSiNuevas: de esas, las que nunca han recibido un correo, o sea, los
  // renglones recién puestos a mano; sinSiRenglones: en qué renglón de la hoja están, sin su nombre ni su número.
  const r = { conSi: 0, sinTel: 0, telRaro: 0, eeuu: 0, baja: 0, pausa: 0, unsub: 0, expirados: 0, prueba: 0, terminaron: 0, repetidos: 0, lada52: 0, siSinEntender: 0, sinSi: 0, sinSiNuevas: 0, sinSiRenglones: [] };
  for (let i = 1; i < data.length; i++) {
    const permiso = waLeerPermiso_(data[i][col - 1]);
    if (permiso.baja) { r.baja++; continue; }
    if (permiso.pausa) { r.pausa++; continue; }
    if (permiso.prueba) { r.prueba++; continue; }   // pidió uno solo y ya salió, al registrarse
    if (permiso.raro) { r.siSinEntender++; continue; }
    if (permiso.termino) { r.terminaron++; continue; }   // ya pasaron los 28 días que pidió
    if (!permiso.si) {
      if (/\d/.test(String(data[i][3] || "")) && !isRowUnsubscribed(data[i]) && !/^(no|sin permiso)\b/i.test(String(data[i][col - 1] || "").trim())) {
        r.sinSi++;
        if (!String(data[i][12] || "").trim()) r.sinSiNuevas++;
        if (r.sinSiRenglones.length < 40) r.sinSiRenglones.push(i + 1);
      }
      continue;
    }
    r.conSi++;
    const crudo = String(data[i][3] || "");
    if (!crudo.replace(/\D/g, "")) { r.sinTel++; continue; }
    const tel = waTel_(crudo);
    if (!tel) { r.telRaro++; continue; }
    if (waEsEEUU_(tel)) { r.eeuu++; continue; }   // ahí Meta no lo entrega: a esa persona le llega su correo
    // Quien tocó «Sí, cada lunes» lo pidió aquí mismo: le llega aunque haya dejado el correo o se le haya acabado la prueba.
    if (isRowUnsubscribed(data[i]) && !permiso.hasta) { r.unsub++; continue; }
    const status = String(data[i][UNSUBSCRIBE_COL - 1] || "").trim();
    if ((status.startsWith("SUBSCRIBED_EXPIRED") || debeMarcarseExpired(data[i])) && !permiso.hasta) { r.expirados++; continue; }
    // La prueba recibe la bienvenida por WhatsApp al registrarse y después solo correo (Badir, 16 de noviembre de 2026, 18:54).
    if (status.toUpperCase().startsWith("SUBSCRIBED_TRIAL") && !permiso.hasta) { r.prueba++; continue; }
    const clave = waClaveTel_(tel);
    // El mismo número en dos filas: vale la de quien paga, para que nunca se le diga que se le acaban sus días gratis.
    const paga = status.toUpperCase().startsWith("SUBSCRIBED_MEMBER"), antes = vistos[clave];
    if (antes) r.repetidos++;
    if (antes && !(paga && !personas[antes - 1].miembro)) continue;
    let lang = "es";
    try { lang = leerIdiomaFila(sheet, i + 1) || "es"; } catch (e) {}
    if (/^(04[45])?\d{10}$/.test(crudo.replace(/\D/g, ""))) r.lada52++;   // diez dígitos: se les puso el 52 de México
    const persona = { fila: i + 1, nombre: String(data[i][0] || "").trim(), tel: tel, clave: clave,
      lang: lang === "en" ? "en" : "es", cat: perfilDeValores_(colPerfil ? data[i][colPerfil - 1] : "", data[i][col - 1]),
      miembro: paga, fijo: !!permiso.fijo, hasta: permiso.hasta || "" };
    if (antes) personas[antes - 1] = persona; else vistos[clave] = personas.push(persona);
  }
  // C481: los que pagan primero; luego los fijos, los que dijeron que sí y los demás. Dentro de cada grupo, el orden de la hoja (el orden de JavaScript es estable).
  const lugar = function (p) { return p.miembro ? 0 : p.fijo ? 1 : p.hasta ? 2 : 3; };
  personas.sort(function (a, b) { return lugar(a) - lugar(b); });
  return { personas: personas, resumen: r };
}

/** El título como se dice en WhatsApp: sin subtítulo («Juntos: El poder de la conexión humana» → «Juntos»). La imagen trae
 *  la portada completa, y así la frase alcanza a verse antes de «Leer más». */
function waTituloCorto_(titulo) {
  const t = waLimpia_(titulo, 200);
  const corto = t.split(/\s*:\s+/)[0].trim();
  return corto.length >= 4 ? corto : t;
}

/** El mensaje de una persona. _lang es solo para el resumen: se quita antes de mandar. marca: la de medir (la de los lunes si falta).
 *  plantilla: { nombre, conTitulo } de waCandidatas_; si falta, la de antes. Con conTitulo, el título ya va escrito en la
 *  plantilla de ese libro y no viaja como dato. */
function waPayload_(persona, libro, cfg, marca, plantilla) {
  const en = persona.lang === "en" && waTieneEn_(libro);
  const lang = en ? "en" : "es";
  const kids = persona.cat === "kids";
  const ruta = waRuta_(libro, persona.cat);
  const titulo = waTituloCorto_(en ? (libro.titulo_en || libro.titulo) : libro.titulo) || libro._slug;
  const frases = (en ? libro.frases_en : libro.frases) || [];
  const frase = waLimpia_(frases[0], 500);
  const conTitulo = !!(plantilla && plantilla.conTitulo);
  const semilla = waSemilla_(persona.clave, libro);
  const mus = waMusica_(libro);
  const vid = kids ? [] : waVideos_(libro);
  const m = mus.length ? semilla % mus.length : 0;
  const v = vid.length ? Math.floor(semilla / 7) % vid.length : 0;
  const acciones = kids ? ["tarjeta", "melodia"] : ["tarjeta", "melodia", "video"];
  const botones = acciones.map(function (accion, i) {
    return { type: "button", sub_type: "quick_reply", index: String(i),
      parameters: [{ type: "payload", payload: ["tg1", accion, kids ? "k" : "a", libro._slug, lang, m, v].join("|") }] };
  });
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: persona.tel,
    type: "template",
    template: {
      name: (plantilla && plantilla.nombre) || (kids ? WA_PLANTILLA_NINOS : WA_PLANTILLA_ADULTOS),
      language: { code: cfg.idioma[lang] },
      components: [
        { type: "header", parameters: [{ type: "image", image: { link: WA_APP_BASE + ruta + (en ? "og_en.jpg" : "og.jpg") } }] },
        { type: "body", parameters: (conTitulo ? [] : [{ type: "text", text: titulo }]).concat([
          { type: "text", text: frase },
          { type: "text", text: ruta + (en ? "en/" : "") + (marca || WA_MARCA) }
        ]) }
      ].concat(botones)
    },
    _lang: lang
  };
}

/** Las plantillas de la cuenta en Meta: { "triggui_lunes_v2|es_MX": "APPROVED", … }. null si no se pudieron leer. */
function waPlantillasEnMeta_(cfg) {
  const m = {};
  let url = "https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.wabaId) +
    "/message_templates?fields=name,language,status&limit=200";
  try {
    for (let pagina = 0; url && pagina < 10; pagina++) {
      const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token } });
      if (r.getResponseCode() !== 200) return null;
      const j = JSON.parse(r.getContentText("UTF-8") || "{}");
      if (!Array.isArray(j.data)) return null;
      j.data.forEach(function (t) { if (t && t.name) m[String(t.name) + "|" + String(t.language || "")] = String(t.status || "").toUpperCase(); });
      const sigue = String((j.paging && j.paging.next) || "");
      url = /^https:\/\/graph\.facebook\.com\//.test(sigue) ? sigue : "";
    }
  } catch (e) { return null; }
  return m;
}

/** Los botones de cada libro (WA_BOTONES_URL). Si no se pueden leer, null: salen los de siempre. */
function waFichas_() {
  try {
    const r = UrlFetchApp.fetch(WA_BOTONES_URL, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    const j = JSON.parse(r.getContentText("UTF-8") || "{}");
    return j && typeof j === "object" ? j : null;
  } catch (e) { return null; }
}

function waNorma_(t) { return waSinAcentos_(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }

/** La ficha de botones de una edición: por su slug o por su título (el horno pudo cambiarle el subtítulo). */
function waFichaDe_(libro, cat, fichas) {
  const grupo = (fichas && fichas[cat]) || {};
  const claves = Object.keys(grupo);
  const t = waNorma_(libro.titulo);
  const clave = claves.filter(function (k) { return k === libro._slug; })[0] ||
    claves.filter(function (k) {
      const f = waNorma_(grupo[k] && grupo[k].titulo);
      return f.length >= 4 && t.length >= 4 && (f === t || f.indexOf(t + " ") === 0 || t.indexOf(f + " ") === 0);
    })[0];
  return clave ? { clave: clave, ficha: grupo[clave] } : null;
}

/** El nombre de la plantilla de un libro: «triggui_libro_a_el_alquimista», «triggui_libro_k_el_patito_feo». */
function waNombreDeLibro_(cat, slug) {
  return "triggui_libro_" + (cat === "kids" ? "k_" : "a_") + String(slug).toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 44).replace(/^_+|_+$/g, "");
}

/** Los botones de un libro valen si están todos, son distintos y caben en 25 letras sin nada que Meta rechace. */
function waToquesDeLibro_(cat, idioma, ficha) {
  const f = (ficha && ficha[idioma]) || {};
  const t = (cat === "kids" ? WA_ACCIONES.slice(0, 2) : WA_ACCIONES).map(function (a) { return waLimpia_(f[a], 60); });
  const bien = t.every(function (x) { return x.length >= 3 && x.length <= 25 && !/[{}*_~`]|https?:|\p{Extended_Pictographic}/u.test(x); });
  const distintos = Object.keys(t.reduce(function (o, x) { o[x.toLowerCase()] = 1; return o; }, {})).length === t.length;
  return bien && distintos ? t : null;
}

/** La plantilla de un libro: la de los lunes con su título ya escrito y sus botones. null si su ficha no sirve. */
function waDeLibro_(cat, idioma, clave, ficha) {
  const toques = waToquesDeLibro_(cat, idioma, ficha);
  const titulo = waTituloCorto_((ficha && ficha[idioma] && ficha[idioma].titulo) || (idioma === "es" && ficha && ficha.titulo) || "");
  if (!toques || titulo.length < 2 || /[{}*]/.test(titulo)) return null;
  const base = WA_PLANTILLAS.filter(function (d) { return d.uso === "lunes" && d.cat === cat && d.idioma === idioma; })[0];
  return { uso: "lunes", cat: cat, idioma: idioma, nombre: waNombreDeLibro_(cat, clave), conTitulo: true, pie: base.pie, toques: toques,
    cuerpo: base.cuerpo.replace("{{1}}", titulo).replace("{{2}}", "{{1}}").replace("{{3}}", "{{2}}") };
}

/** Las plantillas que sirven para un uso, de la mejor a la de respaldo: la del libro (solo los lunes) o «Te abrí un libro» (la bienvenida y la prueba), la de
 *  siempre y la de antes. Con lo que dice Meta, solo las aprobadas; si no se pudo leer, solo la de antes, que lleva semanas aprobada. */
function waCandidatas_(uso, cat, lang, libro, cfg, enMeta, fichas) {
  const antes = { nombre: WA_ANTES[uso][cat], antes: true };
  if (!enMeta) return [antes];
  const vale = function (nombre) { return enMeta[nombre + "|" + cfg.idioma[lang]] === "APPROVED"; };
  const lista = [];
  if (uso === "lunes") {
    const x = waFichaDe_(libro, cat, fichas);
    const d = x ? waDeLibro_(cat, lang, x.clave, x.ficha) : null;
    if (d) lista.push({ nombre: d.nombre, conTitulo: true });
  }
  const deEste = function (d) { return d.uso === uso && d.cat === cat && d.idioma === lang; };
  const pagina = uso !== "lunes" && paFicha_(String(libro._slug), cat === "kids") ? paDef_(uso, cat, lang) : null, nueva = WA_PLANTILLAS.filter(deEste)[0];
  if (pagina) lista.push({ nombre: pagina.nombre, pagina: pagina });
  if (nueva) lista.push({ nombre: nueva.nombre });
  const listas = lista.filter(function (x) { return vale(x.nombre); });
  return listas.concat(vale(antes.nombre) || !listas.length ? [antes] : []);
}

/** «Botones: los de este libro, 25 · los de siempre, 2», para el correo del lunes. */
function waQuePlantillas_(cuenta) {
  const n = { pagina: 0, puerta: 0, libro: 0, siempre: 0, antes: 0 };
  Object.keys(cuenta || {}).forEach(function (k) {
    n[/^triggui_(?:pagina|ultimo_lunes|lunes_si)/.test(k) ? "pagina" : /^triggui_puerta_/.test(k) ? "puerta" : (/^triggui_libro_/.test(k) ? "libro" : (/_v2$/.test(k) ? "siempre" : "antes"))] += cuenta[k];
  });
  const partes = [];
  if (n.pagina) partes.push("«Pasa la página», " + n.pagina);
  if (n.puerta) partes.push("la pregunta de este lunes, " + n.puerta);
  if (n.libro) partes.push("los de este libro, " + n.libro);
  if (n.siempre) partes.push("los de siempre, " + n.siempre);
  if (n.antes) partes.push("los de antes, " + n.antes + " (Meta todavía no aprueba los nuevos)");
  return partes.length ? "Botones: " + partes.join(" · ") : "";
}

function waMandar_(cfg, cuerpo) {
  const url = "https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.numeroId) + "/messages";
  let resp;
  try {
    resp = UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { Authorization: "Bearer " + cfg.token }, payload: JSON.stringify(cuerpo) });
  } catch (e) {
    return { ok: false, http: 0, codigo: 0, detalle: "Sin conexión con Meta: " + String(e.message || e).slice(0, 200) };
  }
  const code = resp.getResponseCode();
  let j = {};
  try { j = JSON.parse(resp.getContentText("UTF-8") || "{}"); } catch (e) {}
  if (code === 200 && j.messages && j.messages[0] && j.messages[0].id) return { ok: true, wamid: String(j.messages[0].id) };
  const err = j.error || {};
  return { ok: false, http: code, codigo: Number(err.code) || 0, detalle: String(err.message || ("HTTP " + code)).slice(0, 300) };
}

function waEsFatal_(r) {
  if (r.http === 0 || r.http === 401 || r.http === 403 || r.http >= 500) return true;
  return WA_ERRORES_FATALES.indexOf(Number(r.codigo)) !== -1;
}

/* ─────────────────────────────── el resumen de la noche ─────────────────────────────── */

/** Entregados, leídos, fallidos, botones y bajas del envío de hoy. Lo llama el activador de las 21.
 *  C894: los botones cuentan solo si los tocó alguien a quien le salió el envío de hoy y después de que le salió (se ve por
 *  su número: el toque trae el identificador del mensaje, pero no se confía solo en él). Una prueba de la mañana no cuenta.
 *  Lo que salió al momento (bienvenidas de pago y mensajes de la prueba) se cuenta aparte. */
function waResumenDelLunes() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const envios = ss.getSheetByName(WA_HOJA_ENVIOS);
  if (!envios) return waAviso_("Todavía no hay hoja «" + WA_HOJA_ENVIOS + "»: no hubo envío.", false);
  const tz = Session.getScriptTimeZone();
  const hoy = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  const deHoy = function (f) { return f instanceof Date && Utilities.formatDate(f, tz, "yyyy-MM-dd") === hoy; };
  const wamids = {}, salidas = {}, salioA = {}, quien = {}, porque = {};
  let enviados = 0, bienvenidas = 0, pruebas = 0;
  envios.getDataRange().getValues().slice(1).forEach(function (f) {
    if (!deHoy(f[0]) || String(f[7]) !== "aceptado" || !f[6]) return;
    if (String(f[1]) === WA_EDICION_BIENVENIDA) { bienvenidas++; return; }   // lo que sale al momento no es el envío del lunes
    if (String(f[1]) === WA_EDICION_PRUEBA) { pruebas++; return; }
    const w = String(f[6]), clave = waClaveTel_(f[2]);
    wamids[w] = "aceptado"; salidas[w] = f[0].getTime(); enviados++;
    if (!salioA[clave] || f[0].getTime() < salioA[clave]) salioA[clave] = f[0].getTime();
    quien[w] = (waLimpia_(f[3], 40) || "Sin nombre") + " (termina en " + String(f[2]).replace(/\D/g, "").slice(-4) + ")";
  });
  const orden = { aceptado: 0, sent: 1, delivered: 2, read: 3, failed: 4 };
  const botones = { tarjeta: 0, melodia: 0, video: 0, libro: 0 };
  const si = {}, no = {}; let bajas = 0, bajasMenu = 0, pausas = 0, volvieron = 0;
  const cuantos = function (que) { return envios.getDataRange().getValues().slice(1).filter(function (f) { return deHoy(f[0]) && String(f[7]) === "aceptado" && String(f[1]).indexOf(que) === 0; }).length; };
  const conPuerta = cuantos(PU_EDICION), conPagina = cuantos(PA_EDICION);
  const ev = ss.getSheetByName(WA_HOJA_EVENTOS);
  const puertas = puResumen_(ev ? ev.getDataRange().getValues().slice(1).filter(function (f) { return deHoy(f[0]); }) : [], wamids, conPuerta);
  const paginas = paResumen_(ev ? ev.getDataRange().getValues().slice(1).filter(function (f) { return deHoy(f[0]); }) : [], wamids, conPagina, salidas);
  if (ev) ev.getDataRange().getValues().slice(1).forEach(function (f) {
    if (!deHoy(f[0])) return;
    const tipo = String(f[1]);
    if (tipo === "estado" && wamids[String(f[2])] !== undefined) {
      const actual = wamids[String(f[2])], nuevo = String(f[4]);
      if ((orden[nuevo] || 0) > (orden[actual] || 0)) wamids[String(f[2])] = nuevo;
      if (nuevo === "failed") { const d = /^(\d+)?(?: · )?(.*)$/.exec(String(f[5] || "")); porque[String(f[2])] = waPorQueNo_(d && d[1], d && d[2]); }
    } else if (tipo === "boton" && botones[String(f[4])] !== undefined) {
      const salio = salioA[waClaveTel_(f[3])];
      if (salio && f[0].getTime() >= salio) botones[String(f[4])]++;
    }
    else if (tipo === "apunta" && String(f[4]) === "sí") si[waClaveTel_(f[3])] = true;
    else if (tipo === "baja" && String(f[4]) === AP_BOTONES.es[1]) no[waClaveTel_(f[3])] = true;   // se le preguntó y contestó: no es alguien que se fue
    else if (tipo === "baja") bajas++;
    else if (tipo === "pausa") pausas++;
    else if (tipo === "volver") volvieron++;
    else if (tipo === "preferencia" && String(f[4]) === "stop" && parseInt(String(f[5]), 10) > 0) bajasMenu++;   // solo quien estaba en la hoja
  });
  const cuenta = { aceptado: 0, sent: 0, delivered: 0, read: 0, failed: 0 };
  Object.keys(wamids).forEach(function (k) { cuenta[wamids[k]]++; });
  // El número que no tiene WhatsApp se repite cada lunes hasta que alguien lo corrige: a la segunda, el resumen dice cuántos van.
  const sinWa = waSinWhatsApp_(envios.getDataRange().getValues().slice(1), ev ? ev.getDataRange().getValues().slice(1) : [], function (f) { return Utilities.formatDate(f, tz, "yyyy-MM-dd"); });
  const r = { enviados: enviados, entregados: cuenta.delivered + cuenta.read, leidos: cuenta.read, fallidos: cuenta.failed,
    sinNoticia: cuenta.aceptado + cuenta.sent, botones: botones, bajas: bajas, bajasMenu: bajasMenu, pausas: pausas, volvieron: volvieron, bienvenidas: bienvenidas, pruebas: pruebas };
  r.dijeronQueSi = Object.keys(si).length; r.dijeronQueNo = Object.keys(no).length; const preguntamos = envios.getDataRange().getValues().slice(1).filter(function (f) { return deHoy(f[0]) && String(f[7]) === "aceptado" && String(f[8]).indexOf(AP_PLANTILLA) === 0; }).length;
  if (conPagina) r.pagina = { salieron: conPagina, abrieron: paginas.n };
  if (conPuerta) r.puerta = { salieron: conPuerta, contestaron: puertas.n, animos: puertas.cuenta };
  const noLlego = Object.keys(wamids).filter(function (w) { return wamids[w] === "failed"; })
    .map(function (w) { return "  · " + quien[w] + ": " + (porque[w] || "Meta no dijo por qué") + (sinWa[w] > 1 ? " (van " + sinWa[w] + " lunes: corrige su celular en la hoja o bórralo de la columna D)" : ""); });
  if (!enviados) { Logger.log("Hoy no salió nada: no mando resumen."); return r; }
  const cfg = waConfig_();
  const calidad = (cfg.token && cfg.numeroId) ? waCalidad_(cfg) : null;   // C485: cómo quedó el número después del envío
  r.calidad = calidad ? waCalidadTexto_(calidad) : "no la leí: faltan WA_TOKEN o WA_NUMERO_ID";
  let tablas = "";
  try { const t = waTablas(r.calidad); r.freno = t.freno; tablas = "\n\nUna por una: la pestaña «" + AP_HOJA_PERSONAS + "» dice qué ha hecho cada quien y qué le toca el próximo lunes; «" + AP_HOJA_SEMANAS + "», cómo va cada lunes." + (t.freno ? "\nSe puso el freno: " + t.freno + ". El próximo lunes solo sale a quien dijo que sí, a quien paga, a los fijos y a quien ha dado señal." : ""); }
  catch (e) { tablas = "\n\nNo pude rehacer las tablas: " + waLimpia_(e.message, 160); }
  waCorreo_("Triggui WhatsApp: el resumen del lunes",
    "Salieron: " + r.enviados + "\nEntregados: " + r.entregados + "\nLeídos: " + r.leidos +
    " (solo cuentan quienes tienen activado el aviso de leído)\nFallidos: " + r.fallidos + (noLlego.length ? "\n" + noLlego.join("\n") : "") +
    "\nSin noticia todavía: " + r.sinNoticia +
    (conPagina ? "\n\n" + paginas.texto : "") +
    (preguntamos || r.dijeronQueSi || r.dijeronQueNo ? "\n\n" + (preguntamos ? (preguntamos === 1 ? "A una persona se le preguntó si quiere" : "A " + preguntamos + " se les preguntó si quieren") + " uno cada lunes. " : "") + "«Sí, cada lunes»: " + r.dijeronQueSi + ". «No, gracias»: " + r.dijeronQueNo + "." : "") +
    (conPuerta ? "\n\n" + [puertas.texto, puAviso_(puLunes_(new Date()))].filter(Boolean).join("\n\n") : "") + "\n\nBotones: tarjeta " + botones.tarjeta + " · melodía " + botones.melodia + " · video " + botones.video + " · quiero el libro " + botones.libro +
    "\nBajas: " + bajas + (pausas ? "\nPausas de un mes: " + pausas : "") + (volvieron ? "\nVolvieron («fue sin querer» o «seguir ya»): " + volvieron : "") + (bajasMenu ? "\nDejaron el marketing desde el menú de WhatsApp: " + bajasMenu : "") +
    "\n\nAl momento, hoy: bienvenidas de pago " + bienvenidas + " · mensajes de prueba " + pruebas +
    "\n\nCalidad del número ahora: " + r.calidad +
    (calidad && !calidad.puede ? "\nAtención: " + calidad.motivo + ". Si sigue así a la hora del próximo envío, no sale nada y te aviso." : "") +
    tablas + "\n\nLas visitas a la edición se ven en Analytics: fuente whatsapp, contenido lunes.");
  Logger.log("Resumen: " + JSON.stringify(r));
  return r;
}

/** { wamid: en cuántos lunes distintos ha fallado esa persona porque su número no tiene WhatsApp o no acepta empresas (131026) }. */
function waSinWhatsApp_(envios, eventos, dia) {
  const de = {}, dias = {}, r = {};
  envios.forEach(function (f) { if (f[0] && typeof f[0].getTime === "function" && f[6]) de[String(f[6])] = { k: waClaveTel_(f[2]), d: dia(f[0]) }; });
  const mios = eventos.filter(function (f) { return String(f[1]) === "estado" && String(f[4]) === "failed" && /^131026/.test(String(f[5] || "")) && de[String(f[2])]; });
  mios.forEach(function (f) { const m = de[String(f[2])]; (dias[m.k] = dias[m.k] || {})[m.d] = true; });
  mios.forEach(function (f) { r[String(f[2])] = Object.keys(dias[de[String(f[2])].k]).length; });
  return r;
}

/** Cómo va el lunes, a cualquier hora, y cómo iban los dos anteriores con los mismos minutos de haber salido (28 de diciembre de 2026, «cómo va el whatsapp que se mandó hoy?»).
 *  Solo lee y solo cuenta: sin nombres, sin teléfonos y sin mandar correo. Queda en el registro, un renglón por lunes. */
function waComoVa() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), tz = Session.getScriptTimeZone();
  const filas = function (n) { const h = ss.getSheetByName(n); return h ? h.getDataRange().getValues().slice(1) : []; };
  const r = waLunes_(filas(WA_HOJA_ENVIOS), filas(WA_HOJA_EVENTOS), new Date(), function (f, forma) { return Utilities.formatDate(f, tz, forma); });
  if (!r.length) Logger.log("Todavía no ha salido ningún lunes.");
  r.forEach(function (x) { Logger.log("Lunes " + JSON.stringify(x)); });
  if (r.length) Logger.log("Gente " + JSON.stringify(waGente_(filas(WA_HOJA_ENVIOS), filas(WA_HOJA_EVENTOS), function (f, forma) { return Utilities.formatDate(f, tz, forma); })));
  return r;
}

/** De quienes recibieron el último lunes: cuántos lunes llevan y cuántos no han dado una sola señal en todo ese tiempo (ni leído ni un toque; quien tiene apagado el
 *  aviso de leído también sale aquí). numeroSinWhatsApp: a cuántos les falló dos lunes o más porque ese número no tiene WhatsApp o no acepta empresas. */
function waGente_(envios, eventos, fecha) {
  const quien = {}, deW = {}, esFecha = function (x) { return !!x && typeof x.getTime === "function"; };
  let ultimo = "";
  envios.forEach(function (f) {
    if (!esFecha(f[0]) || String(f[7]) !== "aceptado" || !f[6] || [WA_EDICION_BIENVENIDA, WA_EDICION_PRUEBA].indexOf(String(f[1])) !== -1) return;
    const d = fecha(f[0], "yyyy-MM-dd"), k = waClaveTel_(f[2]);
    if (!quien[k]) quien[k] = { dias: {}, sin: {}, senal: false };
    quien[k].dias[d] = true; deW[String(f[6])] = { k: k, d: d }; if (d > ultimo) ultimo = d;
  });
  eventos.forEach(function (f) {
    const tipo = String(f[1]), m = deW[String(f[2])], k = m ? m.k : waClaveTel_(f[3]);
    if (!quien[k]) return;
    if ((tipo === "estado" && m && String(f[4]) === "read") || tipo === "puerta" || tipo === "hoja" || tipo === "boton" || tipo === "abrio") quien[k].senal = true;
    if (tipo === "estado" && m && String(f[4]) === "failed" && /^131026/.test(String(f[5] || ""))) quien[k].sin[m.d] = true;
  });
  const r = { porLunes: {}, numeroSinWhatsApp: 0 };
  Object.keys(quien).forEach(function (k) {
    const q = quien[k], n = Object.keys(q.dias).length;
    if (!q.dias[ultimo]) return;
    const x = r.porLunes[n] = r.porLunes[n] || { personas: 0, sinSenal: 0 };
    x.personas++; if (!q.senal) x.sinSenal++;
    if (Object.keys(q.sin).length > 1) r.numeroSinWhatsApp++;
  });
  return r;
}

/** Los últimos tres envíos: «va», contado a los mismos minutos que lleva el último, y «total», a los dos días.
 *  leyeron: lo que dice Meta, que solo sabe de quien tiene prendido el aviso de leído. vieron: esos y los que tocaron algo. */
function waLunes_(envios, eventos, ahora, fecha) {
  const dias = {}, primera = {}, esFecha = function (x) { return !!x && typeof x.getTime === "function"; };
  envios.forEach(function (f) {
    if (!esFecha(f[0]) || String(f[7]) !== "aceptado" || !f[6] || [WA_EDICION_BIENVENIDA, WA_EDICION_PRUEBA].indexOf(String(f[1])) !== -1) return;
    const d = fecha(f[0], "yyyy-MM-dd"), k = waClaveTel_(f[2]), t = f[0].getTime();
    if (!primera[k]) primera[k] = d;
    if (!dias[d]) dias[d] = { dia: d, inicio: t, w: {}, quien: {} };
    dias[d].inicio = Math.min(dias[d].inicio, t);
    dias[d].w[String(f[6])] = { k: k, t: t };
    dias[d].quien[k] = { nuevo: primera[k] === d, kids: String(f[5]) === "kids" };
  });
  const lista = Object.keys(dias).sort().slice(-3).map(function (d) { return dias[d]; });
  if (!lista.length) return [];
  const van = ahora.getTime() - lista[lista.length - 1].inicio;
  const cuenta = function (D, hasta) {
    const rango = { sent: 1, delivered: 2, read: 3, failed: 4 }, estado = {}, porque = {}, contesto = {}, abrio = {}, toco = {}, botones = {}, horas = {}, minutos = [];
    let paginas = 0, bajas = 0, pausas = 0;
    eventos.forEach(function (f) {
      if (!esFecha(f[0]) || f[0].getTime() < D.inicio || f[0].getTime() > hasta) return;
      const tipo = String(f[1]), m = D.w[String(f[2])], valor = String(f[4]), k = m ? m.k : waClaveTel_(f[3]);
      if (!D.quien[k]) return;
      if (tipo === "estado" && m) {
        if (valor === "read" && estado[k] !== "read") { const h = fecha(f[0], "H"); horas[h] = (horas[h] || 0) + 1; }
        if ((rango[valor] || 0) > (rango[estado[k]] || 0)) estado[k] = valor;
        if (valor === "failed") porque[k] = (/^\d+/.exec(String(f[5] || "")) || ["sin código"])[0];
      } else if (tipo === "puerta" && m && !contesto[k]) { contesto[k] = puPartes_(f[4])[0]; toco[k] = true; minutos.push(Math.round((f[0].getTime() - m.t) / 60000)); }
      else if (tipo === "hoja") { abrio[k] = true; toco[k] = true; paginas++; }
      else if (tipo === "abrio") { if (m && !abrio[k]) minutos.push(Math.round((f[0].getTime() - m.t) / 60000)); abrio[k] = true; toco[k] = true; }
      else if (tipo === "boton") { botones[valor] = (botones[valor] || 0) + 1; toco[k] = true; }
      else if (tipo === "baja") bajas++;
      else if (tipo === "pausa") pausas++;
    });
    const de = function (si) {
      const q = Object.keys(D.quien).filter(function (k) { return si(D.quien[k]); }), n = function (g) { return q.filter(g).length; };
      return { salieron: q.length, llegaron: n(function (k) { return estado[k] === "delivered" || estado[k] === "read" || toco[k]; }), leyeron: n(function (k) { return estado[k] === "read"; }),
        vieron: n(function (k) { return estado[k] === "read" || toco[k]; }), fallaron: n(function (k) { return estado[k] === "failed"; }), contestaron: n(function (k) { return contesto[k]; }), abrieron: n(function (k) { return abrio[k]; }) };
    };
    const junta = function (o) { return Object.keys(o).reduce(function (s, k) { s[o[k]] = (s[o[k]] || 0) + 1; return s; }, {}); };
    minutos.sort(function (a, b) { return a - b; });
    return { todos: de(function () { return true; }), nuevos: de(function (x) { return x.nuevo; }), kids: de(function (x) { return x.kids; }), animos: junta(contesto), aLaMitad: minutos.length ? minutos[Math.floor((minutos.length - 1) / 2)] : null,
      paginas: paginas, botones: botones, porque: junta(porque), leyeronPorHora: horas, bajas: bajas, pausas: pausas };
  };
  return lista.map(function (D, i) {
    const r = { dia: D.dia, hora: fecha(new Date(D.inicio), "H:mm"), minutos: Math.round(van / 60000), va: cuenta(D, D.inicio + van) };
    if (i < lista.length - 1) r.total = cuenta(D, D.inicio + 2 * 86400000);
    return r;
  });
}

/* ─────────────────────────────── el puente con triggui.com/api/wa ─────────────────────────────── */

/** doPost(action=wa_puente): baja, ajustes, pausa, volver, estado de un mensaje, botón tocado, preferencia de marketing, aviso de
 *  plantilla o cambio de perfil (C477).
 *  Lo manda triggui.com/api/wa con la clave. Una preferencia o un aviso de plantilla repetidos (mismo momento) se
 *  atienden una sola vez en 6 horas: Meta puede repetir un aviso y caer en otra instancia de Vercel. */
function waPuente_(p) {
  const clave = String(PropertiesService.getScriptProperties().getProperty("WA_PUENTE_CLAVE") || "");
  if (clave.length < 32 || !waIguales_(String((p && p.clave) || ""), clave)) return { ok: false, error: "clave" };
  const tipo = String(p.tipo || "");
  const tel = waTel_(p.tel);
  if (tipo === "baja") {
    if (!tel) return { ok: false, error: "tel" };
    const motivo = String(p.motivo || "BAJA").slice(0, 60);
    const n = waMarcarBaja_(waClaveTel_(tel), motivo);
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "baja", "", "'" + tel, motivo, n + " fila(s)"]);
    return n > 0 ? Object.assign(waComoEsta_(waClaveTel_(tel)), { ok: true, filas: n, error: "" }) : { ok: false, filas: 0, error: "sin_fila" };
  }
  // AJUSTES (22 de diciembre de 2026): cómo está la persona, para ofrecerle solo lo que le sirve.
  if (tipo === "ajustes") {
    if (!tel) return { ok: false, error: "tel" };
    const e = waComoEsta_(waClaveTel_(tel));
    if (!e.filas) return { ok: false, filas: 0, error: "sin_fila" };
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "ajustes", "", "'" + tel, e.estado, e.perfil]);
    return Object.assign(e, { ok: true, puedePerfil: perfilActivo_() });
  }
  // «Una pausa de un mes» y, después de una baja o de una pausa, «Fue sin querer» o «Seguir ya». Repetidos, no cambian nada más.
  if (tipo === "pausa" || tipo === "volver") {
    if (!tel) return { ok: false, error: "tel" };
    const clave = waClaveTel_(tel);
    const hasta = Utilities.formatDate(new Date(Date.now() + WA_DIAS_DE_PAUSA * 86400000), Session.getScriptTimeZone(), "yyyy-MM-dd");
    const n = tipo === "pausa" ? waMarcarPausa_(clave, hasta) : waVolver_(clave);
    const e = waComoEsta_(clave);
    if (!e.filas) return { ok: false, filas: 0, error: "sin_fila" };
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), tipo, "", "'" + tel, e.estado, n + " fila(s)"]);
    return Object.assign(e, { ok: true, cambiadas: n });
  }
  if (tipo === "estado") {
    const wamid = String(p.wamid || "").slice(0, 200);
    if (!/^wamid\./.test(wamid)) return { ok: false, error: "wamid" };
    const estado = String(p.estado || "").slice(0, 20);
    if (["sent", "delivered", "read", "failed"].indexOf(estado) === -1) return { ok: false, error: "estado" };
    const codigo = String(p.codigo || "").slice(0, 12);
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "estado", wamid, tel ? "'" + tel : "", estado,
      (codigo ? codigo + " · " : "") + String(p.detalle || "").slice(0, 200)]);
    if (estado === "failed" && codigo === "131050" && tel) waMarcarBaja_(waClaveTel_(tel), "dejó de recibir marketing");
    if (estado === "failed") waAvisarFalla_(wamid, codigo, p.detalle);
    return { ok: true };
  }
  if (tipo === "boton") {
    const accion = String(p.accion || "");
    if (WA_ACCIONES.concat("libro").indexOf(accion) === -1 || !tel) return { ok: false, error: "boton" };
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "boton", String(p.wamid || "").slice(0, 200), "'" + tel,
      accion, String(p.slug || "").replace(/[^a-z0-9-]/g, "").slice(0, 120)]);
    puCuenta_(2);   // la pieza y los botones que siguen
    return { ok: true };
  }
  // C1030 · el toque de la pregunta del lunes, y la cuenta de respuestas del mes (sin decir de quién).
  if (tipo === "puerta") return puContesta_(p);
  if (tipo === "hoja") return puHoja_(p);   // C1059 · dónde quiso abrir su libro
  // El botón para apuntarse («Triggui Apuntados»).
  if (tipo === "apunta") return waApunta_(p, tel);
  if (tipo === "ofrece") return waOfrece_(tel);
  if (tipo === "respuesta") return waRespuesta_(p, tel);
  if (tipo === "anuncio") return waAnuncio_(p, tel);
  if (tipo === "salud") return waSalud_();
  if (tipo === "cuenta") return { ok: true, tope: puCuenta_(Math.min(10, Math.max(0, parseInt(p.n, 10) || 0))).ahora >= PU_TOPE_DEL_MES };
  // C1060 · ¿quien manda la foto de un libro dirige Triggui? Es el número de las pruebas (WA_PRUEBA_TEL). Solo contesta sí o no, y no lo anota.
  if (tipo === "director") { const suyo = waClaveTel_(waProp_("WA_PRUEBA_TEL", "")); return { ok: true, es: !!tel && !!suyo && waClaveTel_(tel) === suyo }; }
  // C485 · user_preferences: dejó de aceptar el marketing desde el menú de WhatsApp («stop») o lo volvió a aceptar («resume»).
  if (tipo === "preferencia") {
    const valor = String(p.valor || "");
    if (!tel || (valor !== "stop" && valor !== "resume")) return { ok: false, error: "preferencia" };
    const visto = waYaVisto_(p.cuando ? ["up", tel, valor, p.cuando].join("|") : "");
    if (visto.antes) return { ok: true, repetido: true };
    const n = valor === "stop" ? waMarcarBaja_(waClaveTel_(tel), "dejó de recibir marketing") : 0;
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "preferencia", "", "'" + tel, valor,
      valor === "stop" ? n + " fila(s)" : "volvió a aceptar el marketing; su columna no cambia"]);
    visto.marcar();
    if (valor === "stop" && n === 0) return { ok: false, filas: 0, error: "sin_fila" };
    return { ok: true, filas: n };
  }
  // C485 · message_template_status_update: lo que Meta hizo con una plantilla nuestra. Si amerita, correo a Badir.
  if (tipo === "plantilla") {
    const nombre = String(p.nombre || "");
    const evento = String(p.evento || "");
    if (!/^triggui_[a-z0-9_]{1,60}$/.test(nombre) || WA_EVENTOS_PLANTILLA.indexOf(evento) === -1) return { ok: false, error: "plantilla" };
    const visto = waYaVisto_(p.cuando ? ["pl", String(p.id || nombre).slice(0, 40), String(p.idioma || "").slice(0, 12), evento, p.cuando].join("|") : "");
    if (visto.antes) return { ok: true, repetido: true };
    const idioma = waLimpia_(p.idioma, 12), motivo = waLimpia_(p.motivo, 60), titulo = waLimpia_(p.titulo, 60);
    const descripcion = waLimpia_(p.descripcion, 300), cuenta = String(p.waba || "").replace(/\D/g, "").slice(0, 30);
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "plantilla", "", "", evento,
      [nombre + (idioma ? " (" + idioma + ")" : ""), motivo, titulo, descripcion].filter(String).join(" · ").slice(0, 500)]);
    const frase = WA_EVENTOS_DE_ALERTA[evento];
    if (frase) {
      waCorreo_("Triggui WhatsApp: la plantilla " + nombre + (idioma ? " (" + idioma + ")" : "") + ", " + frase,
        "Meta avisó " + evento + " de la plantilla " + nombre + (idioma ? " en " + idioma : "") + (cuenta ? ", de la cuenta " + cuenta : "") + ".\n" +
        (motivo && motivo !== "NONE" ? "Motivo: " + motivo + "\n" : "") + (titulo ? "Detalle: " + titulo + "\n" : "") +
        (descripcion ? "Lo que dice Meta: " + descripcion + "\n" : "") +
        "\n" + waConsecuenciaPlantilla_(evento, nombre) + "Revísala en WhatsApp Manager › Plantillas de mensajes.");
    }
    visto.marcar();
    return { ok: true };
  }
  // C477 · escribió «kids» o «adultos»: su perfil cambia en cada fila con ese número (el número dice quién es) y se le
  // contesta con la liga del libro de esta semana de su perfil nuevo. Solo con PERFIL_ACTIVO. El mismo mensaje
  // repetido (mismo wamid) se atiende una sola vez en 6 horas y recibe la MISMA respuesta (con repetido): si la
  // primera vez /api/wa no alcanzó a esperar y pidió a Meta que repitiera, la confirmación no se pierde.
  if (tipo === "perfil") {
    const perfil = perfilNormal_(p.perfil);
    if (!tel || !perfil) return { ok: false, error: "perfil" };
    if (!perfilActivo_()) return { ok: false, error: "apagado" };
    const wamid = String(p.wamid || "").slice(0, 200);
    const guardada = waRespuestaGuardada_(wamid);
    if (guardada) return Object.assign(guardada, { repetido: true });
    const r = waCambiarPerfil_(waClaveTel_(tel), perfil);
    waHoja_(WA_HOJA_EVENTOS, WA_ENC_EVENTOS).appendRow([new Date(), "perfil", wamid, "'" + tel, perfil, r.filas + " fila(s)"]);
    let respuesta;
    if (!r.filas) respuesta = { ok: false, filas: 0, error: "sin_fila" };
    else {
      let libro = null;
      try { libro = waEdiciones_(perfil === "kids")[perfil]; } catch (e) { libro = null; }
      const en = r.lang === "en" && !!libro && waTieneEn_(libro);
      respuesta = { ok: true, filas: r.filas, perfil: perfil, lang: r.lang === "en" ? "en" : "es",
        titulo: libro ? waLimpia_(en ? (libro.titulo_en || libro.titulo) : libro.titulo, 200) : "",
        liga: libro ? WA_APP_BASE + waRuta_(libro, perfil) + (en ? "en/" : "") + WA_MARCA_PERFIL : "" };
    }
    waGuardarRespuesta_(wamid, respuesta);
    return respuesta;
  }
  return { ok: false, error: "tipo" };
}

/** C477: la respuesta que ya se dio a ese mensaje (por su wamid), guardada 6 horas en CacheService. */
function waRespuestaGuardada_(wamid) {
  if (!wamid) return null;
  try {
    const t = CacheService.getScriptCache().get("wa_pf|" + wamid);
    return t ? JSON.parse(t) : null;
  } catch (e) { return null; }
}

function waGuardarRespuesta_(wamid, respuesta) {
  if (!wamid) return;
  try { CacheService.getScriptCache().put("wa_pf|" + wamid, JSON.stringify(respuesta), 21600); } catch (e) {}
}

/** C477: escribe el perfil en cada fila con ese número (crea la columna PERFIL si falta). Devuelve cuántas filas
 *  y el idioma de la primera, para contestarle en su idioma. */
function waCambiarPerfil_(clave, perfil) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet || !clave) return { filas: 0, lang: "es" };
  const data = sheet.getDataRange().getValues();
  let col = 0, n = 0, lang = "";
  for (let i = 1; i < data.length; i++) {
    if (waClaveTel_(data[i][3]) !== clave) continue;
    if (!col) col = colPerfil_(sheet, true);
    sheet.getRange(i + 1, col).setValue(perfil);
    if (!lang) { try { lang = leerIdiomaFila(sheet, i + 1); } catch (e) { lang = "es"; } }
    n++;
  }
  return { filas: n, lang: lang === "en" ? "en" : "es" };
}

/** Lo que de verdad pasa con cada aviso de plantilla, en una frase (vacía si no hay nada que añadir). */
function waConsecuenciaPlantilla_(evento, nombre) {
  const sigue = /^triggui_libro_/.test(nombre) ? "Ese libro sale con los botones de siempre: no hay nada que hacer. "
    : /^triggui_pagina/.test(nombre) ? "Mientras tanto, los lunes sale la pregunta de la semana: nadie se queda sin su libro. "
    : (/^triggui_puerta_/.test(nombre) ? "Ese lunes sale el libro de la semana, como siempre: no hay nada que hacer. "
    : (/_v[23]$|_pagina(_kids)?$/.test(nombre) ? "Mientras tanto sale la de antes: nadie se queda sin su libro. " : ""));
  if (sigue && ["PAUSED", "DISABLED", "REJECTED", "DELETED", "PENDING_DELETION"].indexOf(evento) !== -1) return sigue;
  if (evento === "PAUSED" || evento === "DISABLED") {
    if (nombre === WA_PLANTILLA_ADULTOS || nombre === WA_PLANTILLA_NINOS) return "Mientras esté así, el envío del lunes se detiene en el primer mensaje y te avisa. ";
    if (nombre === WA_PLANTILLA_BIENVENIDA) return "Mientras esté así, la bienvenida de quien paga no sale: queda como error en «" + WA_HOJA_ENVIOS + "». ";
    if (nombre === WA_PLANTILLA_BIENVENIDA_KIDS) return "Mientras esté así, a quien paga en Kids le llega la plantilla de los lunes de Kids. ";
    return "Mientras esté así, no se puede mandar. ";
  }
  if (evento === "FLAGGED") return "Su calidad bajó: si no mejora, Meta puede pausarla. ";
  if (evento === "REJECTED") return "No se puede usar hasta corregirla y mandarla a revisión otra vez. ";
  if (evento === "DELETED" || evento === "PENDING_DELETION") return "No se podrá mandar hasta volver a crearla y que Meta la apruebe. ";
  return "";
}

/** Para avisos que Meta puede repetir: antes es true si la misma clave se atendió en las últimas 6 horas; marcar()
 *  la guarda cuando ya se atendió. Sin clave (el aviso no traía su momento) no se compara: se atiende siempre. */
function waYaVisto_(clave) {
  const k = clave ? "wa_v|" + String(clave).slice(0, 200) : "";
  let cache = null, antes = false;
  try { cache = k ? CacheService.getScriptCache() : null; antes = !!(cache && cache.get(k)); } catch (e) { cache = null; }
  return {
    antes: antes,
    marcar: function () { try { if (cache) cache.put(k, "1", 21600); } catch (e) {} }
  };
}

/** Escribe «baja AAAA-MM-DD» en la columna WhatsApp de cada fila con ese número, con lo que decía antes: así «Fue sin querer» la
 *  deja como estaba. Devuelve cuántas. */
function waMarcarBaja_(clave, motivo) {
  const texto = "baja " + waHoy_() + (motivo && motivo !== "BAJA" ? " (" + motivo + ")" : "");
  return waCambiarPermiso_(clave, function (v) {
    const antes = waAntes_(v) || (waLeerPermiso_(v).baja ? "" : waLimpia_(v, 60));
    return texto + (antes ? " · antes: " + antes : "");
  });
}

/** Un mes sin WhatsApp: «pausa hasta AAAA-MM-DD · antes: sí …». Solo a quien recibe los lunes. Devuelve cuántas filas. */
function waMarcarPausa_(clave, hasta) {
  let n = 0;
  waCambiarPermiso_(clave, function (v) {
    const p = waLeerPermiso_(v);
    if (!p.si && !p.pausa) return v;
    n++;
    return "pausa hasta " + hasta + " · antes: " + (waAntes_(v) || waLimpia_(v, 60));
  });
  return n;
}

/** «Fue sin querer» o «Seguir ya»: cada fila de baja o en pausa vuelve a decir lo que decía. Devuelve cuántas cambió. */
function waVolver_(clave) {
  let n = 0;
  waCambiarPermiso_(clave, function (v) {
    const p = waLeerPermiso_(v);
    if (!p.baja && !p.pausa) return v;
    n++;
    return waAntes_(v);
  });
  return n;
}

/** Pasa por cada fila con ese número y escribe en su columna WhatsApp lo que diga nuevo(valor). Devuelve cuántas filas tiene. */
function waCambiarPermiso_(clave, nuevo) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet || !clave) return 0;
  const data = sheet.getDataRange().getValues();
  const col = waColumna_(data[0] || [], WA_COL_PERMISO);
  if (!col) return 0;
  let n = 0;
  for (let i = 1; i < data.length; i++) {
    if (waClaveTel_(data[i][3]) !== clave) continue;
    const valor = nuevo(data[i][col - 1]);
    if (String(valor) !== String(data[i][col - 1])) sheet.getRange(i + 1, col).setValue(valor);
    n++;
  }
  return n;
}

/** Cómo está una persona, para AJUSTES y para contestarle bien: su perfil, su idioma, qué le llega por aquí
 *  («lunes», «pausa», «prueba», «baja» o «nada»), si le sigue llegando el correo y si, de baja, antes recibía. Solo lee. */
function waComoEsta_(clave) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet && clave ? sheet.getDataRange().getValues() : [];
  const cW = waColumna_(data[0] || [], WA_COL_PERMISO), cP = waColumna_(data[0] || [], PERFIL_HEADER);
  const e = { filas: 0, lang: "es", perfil: "adultos", estado: "nada", hasta: "", correo: false, volveria: false, tuvo: false };
  const peso = { nada: 0, baja: 1, prueba: 2, pausa: 3, lunes: 4 };
  for (let i = 1; i < data.length; i++) {
    if (waClaveTel_(data[i][3]) !== clave) continue;
    e.filas++;
    const valor = cW ? data[i][cW - 1] : "", p = waLeerPermiso_(valor);
    if (e.filas === 1) {
      try { e.lang = leerIdiomaFila(sheet, i + 1) === "en" ? "en" : "es"; } catch (err) {}
      e.perfil = perfilDeValores_(cP ? data[i][cP - 1] : "", valor);
    }
    const estado = p.si ? "lunes" : p.pausa ? "pausa" : p.prueba ? "prueba" : p.baja ? "baja" : "nada";
    if (peso[estado] > peso[e.estado]) { e.estado = estado; e.hasta = p.hasta || ""; }
    if (p.termino) e.tuvo = true;   // ya tuvo sus 28 días
    if (p.baja && waLeerPermisoDeAntes_(valor).si) e.volveria = true;   // antes de la baja recibía: se le puede ofrecer volver
    const status = String(data[i][UNSUBSCRIBE_COL - 1] || "").trim();
    if (!isRowUnsubscribed(data[i]) && !status.startsWith("SUBSCRIBED_EXPIRED") && !debeMarcarseExpired(data[i])) e.correo = true;
  }
  return e;
}

/* ─────────────────────────────── el permiso y lo que sale al momento ─────────────────────────────── */

/** La casilla del formulario: «Sí, Triggui: mándame también mi primer libro por WhatsApp. Es uno solo y llega ahora.»
 *  La llama doPost con el candado puesto. telFila: el teléfono que ya tiene la fila (vacío si no tiene); telForm: el que
 *  escribió la persona. Escribe «sí prueba AAAA-MM-DD» en la columna WhatsApp (la crea en la primera columna libre si falta;
 *  un «sí» que ya estaba es más amplio y se queda) y manda ese único mensaje.
 *  Con otro número en la fila no cambia ni manda nada: el formulario no reemplaza el teléfono de nadie.
 *  recibe: si la fila recibe hoy (sin baja ni prueba vencida); si no, tampoco hay mensaje. Nunca truena. */
function waPermisoFormulario_(sheet, rowIdx, telFila, telForm, lang, recibe) {
  try {
    const tel = waTel_(telForm);
    if (!tel) return { permiso: false, motivo: "tel" };
    if (!recibe) return { permiso: false, motivo: "no_recibe" };
    if (waEsEEUU_(tel)) return { permiso: false, motivo: "eeuu" };   // la página le dice que le llega por correo
    const crudoFila = String(telFila == null ? "" : telFila).replace(/\D/g, "");
    if (crudoFila && waClaveTel_(telFila) !== waClaveTel_(tel)) return { permiso: false, motivo: "otro_tel" };
    if (!crudoFila) sheet.getRange(rowIdx, 4).setValue("'" + String(telForm).trim());
    const col = waColumnaPermiso_(sheet);
    const actual = waLeerPermiso_(sheet.getRange(rowIdx, col).getValue());
    if (!actual.si) sheet.getRange(rowIdx, col).setValue("sí prueba " + waHoy_());
    return { permiso: true, motivo: actual.si ? "ya_tenia" : "nuevo",
      mensaje: waPrueba_(tel, lang, sheet.getRange(rowIdx, 1).getValue(), leerPerfilFila_(sheet, rowIdx)) };
  } catch (e) {
    Logger.log("Permiso de WhatsApp del formulario: " + e.message);
    return { permiso: false, motivo: "error" };
  }
}

/** El pago del Completo o del Anual: la liga de pago pide el número con el texto del permiso («Te mandamos tus tarjetas de
 *  Triggui por WhatsApp al teléfono que pongas aquí. Para dejarlas, escribe BAJA.»). Ese número manda: si la fila tenía
 *  otro, se cambia (telAntes dice cuál era, tapado). Escribe «sí AAAA-MM-DD», también encima de «sí prueba», de una baja
 *  vieja o de un «sí … hasta …» (a quien paga no se le acaba), porque acaba de pedirlo, y manda la bienvenida. Nunca truena. */
function waPermisoPago_(sheet, rowIdx, telFila, telPago, lang) {
  try {
    const tel = waTel_(telPago);
    if (!tel) return { permiso: false, motivo: "tel" };
    const habia = String(telFila == null ? "" : telFila).replace(/\D/g, "");
    const otro = !!habia && waClaveTel_(telFila) !== waClaveTel_(tel);
    if (!habia || otro) sheet.getRange(rowIdx, 4).setValue("'" + String(telPago).trim());
    const col = waColumnaPermiso_(sheet);
    const actual = waLeerPermiso_(sheet.getRange(rowIdx, col).getValue()), sigue = !otro && !!(actual.hasta || actual.termino);
    if (!actual.si || otro || actual.hasta) sheet.getRange(rowIdx, col).setValue("sí " + (actual.kids ? "kids " : "") + waHoy_());
    return { permiso: true, motivo: actual.si && !otro ? "ya_tenia" : "nuevo", telAntes: otro ? (waTapa_(waTel_(telFila) || habia)) : "",
      bienvenida: waEsEEUU_(tel) ? { ok: false, motivo: "no: Meta no la entrega en Estados Unidos" } : waBienvenida_(tel, lang, sheet.getRange(rowIdx, 1).getValue(), leerPerfilFila_(sheet, rowIdx), sigue) };
  } catch (e) {
    Logger.log("Permiso de WhatsApp del pago: " + e.message);
    return { permiso: false, motivo: "error" };
  }
}

/** La columna «WhatsApp»; si no existe, nace en la primera columna libre. */
function waColumnaPermiso_(sheet) {
  const ultima = Math.max(1, sheet.getLastColumn());
  const col = waColumna_(sheet.getRange(1, 1, 1, ultima).getValues()[0], WA_COL_PERMISO);
  if (col) return col;
  sheet.getRange(1, ultima + 1).setValue("WhatsApp");
  return ultima + 1;
}

function waHoy_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"); }

/** La bienvenida de quien pagó, y el único mensaje de la prueba. nombre: el de su fila (puede faltar); perfil: «kids» o «adultos»; sigue: ya llevaba sus lunes gratis, así que no es su primer libro. */
function waBienvenida_(telefono, lang, nombre, perfil, sigue) { return waAlMomento_(WA_EDICION_BIENVENIDA, telefono, lang, nombre, perfil, sigue); }
function waPrueba_(telefono, lang, nombre, perfil) { return waAlMomento_(WA_EDICION_PRUEBA, telefono, lang, nombre, perfil); }

/** Una función que dice si una imagen está ahí, y lo recuerda. Vercel puede contestar 403 a varias preguntas seguidas: insiste dos veces más, con calma. Una redirección quiere decir que ese libro no tiene la suya. */
function waExisteImagen_() {
  const hay = {};
  return function (u) {
    for (let k = 0; k < 3 && hay[u] !== true && !(hay[u] === false && k === 0); k++) {
      if (k) Utilities.sleep(1500 * k);
      try { const c = UrlFetchApp.fetch(u, { muteHttpExceptions: true, followRedirects: false }).getResponseCode(); hay[u] = c === 200; if (c === 302 || c === 404) break; } catch (e) { hay[u] = false; }
    }
    return !!hay[u];
  };
}

/** Manda, una sola vez por número y motivo, lo que sale al momento del alta, con la edición de esta semana de su perfil
 *  (C477: la de Kids si su perfil es Kids; si no, la de adultos). Solo si WA_ACTIVO y WA_BIENVENIDA dicen «si».
 *    bienvenida · la plantilla de bienvenida de su perfil («Te abrí un libro»; si no está aprobada, la de antes). En Kids, si ninguna está
 *                 aprobada, la de los lunes de Kids (salvo que ese número ya tenga esta edición).
 *    prueba     · la suya, que dice que por aquí es una sola (si no está aprobada, la de los lunes de antes). Si ese número ya
 *                 tiene esta edición, no se repite.
 *  Si la imagen de la edición no está, no sale (queda «error sin imagen» y un alta posterior la vuelve a intentar).
 *  Se anota en «WA envíos» con su motivo en Edición y el slug en Detalle. Nunca truena. */
function waAlMomento_(motivo, telefono, lang, nombre, perfil, sigue) {
  try {
    const cfg = waConfig_();
    if (!cfg.activo || !cfg.bienvenida) return { ok: false, motivo: "apagada" };
    if (!cfg.token || !cfg.numeroId) return { ok: false, motivo: "sin_token" };
    const tel = waTel_(telefono);
    if (!tel) return { ok: false, motivo: "tel" };
    const clave = waClaveTel_(tel);
    const hoja = waHoja_(WA_HOJA_ENVIOS, WA_ENC_ENVIOS);
    if (waYaEnviados_(hoja, motivo)[clave]) return { ok: true, motivo: "ya_la_tenia" };
    const esPrueba = motivo === WA_EDICION_PRUEBA;
    const kids = perfil === "kids", cat = kids ? "kids" : "adultos";
    const libro = waEdiciones_(kids)[cat];
    const tieneLaEdicion = !!waYaEnviados_(hoja, libro._slug)[clave];
    if (esPrueba && tieneLaEdicion) return { ok: true, motivo: "ya_la_tenia" };
    const persona = { tel: tel, clave: clave, lang: lang === "en" ? "en" : "es", nombre: nombre, cat: cat };
    const idioma = persona.lang === "en" && waTieneEn_(libro) ? "en" : "es";
    const enMeta = cfg.wabaId ? waPlantillasEnMeta_(cfg) : null;
    // Cada forma: su imagen, su mensaje y lo que se anota en Detalle: el libro y, si es «Te abrí un libro», la marca de su liga.
    const og = WA_APP_BASE + waRuta_(libro, cat) + (idioma === "en" ? "og_en.jpg" : "og.jpg"), esKids = cat === "kids";
    const abierta = function (d) {
      const marca = paMarca_();
      let suyo = ""; try { suyo = sanitizarNombre(nombre) || ""; } catch (e) {}
      return { imagen: paImagen_(libro._slug, idioma === "en", esKids), detalle: libro._slug + " · pagina · " + marca,
        cuerpo: function () { return paCuerpo_(d, tel, libro._slug, cfg, idioma === "en" ? suyo || "friend" : suyo ? "Listo, " + suyo : "Listo", marca); } };
    };
    const deLosLunes = function (uso) {
      return waCandidatas_(uso, cat, idioma, libro, cfg, enMeta, null).map(function (x) {
        return x.pagina ? abierta(x.pagina) : { imagen: og, cuerpo: function () { return waPayload_(persona, libro, cfg, esPrueba ? WA_MARCA_PRUEBA : WA_MARCA_BIENVENIDA, x); } };
      });
    };
    const deQuienSigue = sigue && paFicha_(String(libro._slug), kids) ? paDef_("sigue", cat, idioma) : null;
    const formas = (deQuienSigue && paAprobada_(deQuienSigue, enMeta, cfg) ? [abierta(deQuienSigue)] : []).concat(esPrueba ? deLosLunes("prueba")
      : waCandidatas_("bienvenida", cat, idioma, libro, cfg, enMeta, null).map(function (x) {
        return x.pagina ? abierta(x.pagina) : { imagen: og, cuerpo: function () { return waPayloadBienvenida_(persona, libro, cfg, x); } };
      }).concat(kids && !tieneLaEdicion ? deLosLunes("lunes") : []));
    let nombreHoja = "";
    try { nombreHoja = sanitizarNombre(nombre) || ""; } catch (e) {}
    const anota = function (wamid, resultado, detalle) {
      hoja.appendRow([new Date(), motivo, "'" + tel, nombreHoja, idioma, motivo + (kids ? " kids" : ""), wamid, resultado, detalle]);
    };
    const existe = waExisteImagen_();
    let r = null, detalle = "";
    for (let i = 0; i < formas.length; i++) {
      if (!existe(formas[i].imagen)) continue;
      const cuerpo = formas[i].cuerpo();
      delete cuerpo._lang; delete cuerpo._nombre;
      r = waMandar_(cfg, cuerpo); detalle = formas[i].detalle || libro._slug;
      if (r.ok || WA_SIN_PLANTILLA.indexOf(Number(r.codigo)) === -1) break;   // solo si esa plantilla no se puede usar se prueba la otra
    }
    if (!r) { anota("", "error sin imagen", og); return { ok: false, motivo: "sin_imagen" }; }
    anota(r.ok ? r.wamid : "", r.ok ? "aceptado" : "error " + r.codigo, r.ok ? detalle : r.detalle);
    return r.ok ? { ok: true, motivo: "mandada" } : { ok: false, motivo: "meta", codigo: r.codigo };
  } catch (e) {
    Logger.log("WhatsApp al momento (" + motivo + "): " + e.message);
    return { ok: false, motivo: "error" };
  }
}

/** Uno de los que salen al momento no llegó: Badir se entera de quién fue y por qué, para poder escribirle. Los del lunes van
 *  en el resumen de la noche. Meta puede repetir el aviso: se atiende una vez en 6 horas. Nunca truena. */
function waAvisarFalla_(wamid, codigo, detalle) {
  try {
    const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(WA_HOJA_ENVIOS);
    const f = hoja ? hoja.getDataRange().getValues().slice(1).filter(function (x) { return String(x[6]) === wamid; })[0] : null;
    if (!f || [WA_EDICION_BIENVENIDA, WA_EDICION_PRUEBA].indexOf(String(f[1])) === -1) return;
    const visto = waYaVisto_("fa|" + wamid);
    if (visto.antes) return;
    const pago = String(f[1]) === WA_EDICION_BIENVENIDA;
    const q = waQuienEs_(waClaveTel_(f[2]));
    const quien = (q.nombre || String(f[3] || "") || "Una persona") + (q.fila ? " (" + (q.correo ? q.correo + ", " : "") + "fila " + q.fila + ")" : "");
    waCorreo_("Triggui WhatsApp: no llegó " + (pago ? "la bienvenida de un pago" : "el mensaje de una prueba"),
      quien + ": no le llegó " + (pago ? "la bienvenida por WhatsApp de su pago" : "por WhatsApp el libro de su prueba") + ", porque " +
      waPorQueNo_(codigo, detalle) + ".\n\n" +
      (pago && codigo === "131026" ? "Su plan incluye WhatsApp: escríbele a su correo y pídele el número bueno. Cuando te lo dé, ponlo en su fila (columna D) y el lunes ya le llega."
        : pago ? "El lunes se intenta otra vez con la edición nueva." : "Su prueba sigue por correo: no hay nada que hacer."));
    visto.marcar();
  } catch (e) { Logger.log("Aviso de un mensaje que no llegó: " + e.message); }
}

function waPorQueNo_(codigo, detalle) {
  const c = String(codigo || "").replace(/\D/g, "");
  return WA_POR_QUE_NO[c] || ("Meta dijo " + (c || "que no") + (detalle ? " (" + waLimpia_(detalle, 160) + ")" : ""));
}

/** De quién es un número, en la hoja de suscriptores: su fila, su nombre y su primer correo. */
function waQuienEs_(clave) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet && clave ? sheet.getDataRange().getValues() : [];
  for (let i = 1; i < data.length; i++) {
    if (waClaveTel_(data[i][3]) === clave) {
      return { fila: i + 1, nombre: waLimpia_(data[i][0], 40), correo: String(data[i][2] || "").split(/[,;\s]+/)[0] || "" };
    }
  }
  return { fila: 0, nombre: "", correo: "" };
}

/** La bienvenida de una persona, de su perfil. plantilla: { nombre } de waCandidatas_; si falta, la de antes. _lang y _nombre: se
 *  quitan antes de mandar. El nombre pasa por sanitizarNombre del cartero (el mismo del correo: primera palabra, con mayúscula). */
function waPayloadBienvenida_(persona, libro, cfg, plantilla) {
  const en = persona.lang === "en" && waTieneEn_(libro);
  const lang = en ? "en" : "es";
  const ruta = waRuta_(libro, persona.cat === "kids" ? "kids" : "adultos");   // C477: la página de su perfil
  let nombre = "";
  try { nombre = sanitizarNombre(persona.nombre) || ""; } catch (e) {}
  const saludo = en ? (nombre || "friend") : (nombre ? "Listo, " + nombre : "Listo");
  const titulo = waTituloCorto_(en ? (libro.titulo_en || libro.titulo) : libro.titulo) || libro._slug;
  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: persona.tel,
    type: "template",
    template: {
      name: (plantilla && plantilla.nombre) || WA_ANTES.bienvenida[persona.cat === "kids" ? "kids" : "adultos"],
      language: { code: cfg.idioma[lang] },
      components: [
        { type: "header", parameters: [{ type: "image", image: { link: WA_APP_BASE + ruta + (en ? "og_en.jpg" : "og.jpg") } }] },
        { type: "body", parameters: [{ type: "text", text: saludo }, { type: "text", text: titulo }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: ruta + (en ? "en/" : "") + WA_MARCA_BIENVENIDA }] }
      ]
    },
    _lang: lang,
    _nombre: nombre
  };
}

/* ─────────────────────────────── la calidad del número (C485) ─────────────────────────────── */

/** Lee del nodo del número su calificación (quality_rating), su estado (status) y lo que dice Meta de él
 *  (health_status), y decide con waSemaforo_. Nunca truena: si no se puede leer, el semáforo dice que no sale. */
function waCalidad_(cfg) {
  let j = null;
  for (let intento = 1; intento <= 2 && !j; intento++) {   // un tropiezo de red no deja a todos sin su libro: un segundo intento
    if (intento === 2) Utilities.sleep(3000);
    try {
      const r = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.numeroId) +
        "?fields=" + WA_CAMPOS_CALIDAD, { muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token } });
      const leido = JSON.parse(r.getContentText("UTF-8") || "{}");
      if (r.getResponseCode() === 200 && leido && typeof leido === "object" && !leido.error) j = leido;
    } catch (e) {}
  }
  return waSemaforo_(j);
}

/** El semáforo del envío, sin red (se prueba solo). Sale con la calidad verde, o sin calificación todavía (NA o
 *  UNKNOWN: número nuevo), con el número conectado y sin bloqueo de Meta. No sale con amarilla o roja, con otro
 *  estado, con BLOCKED, con una calidad que no conocemos o si no se pudo leer. LIMITED sale, y se dice. */
function waSemaforo_(j) {
  if (!j || typeof j !== "object" || j.error) {
    return { leida: false, puede: false, calidad: "", estado: "", meta: "", motivo: "no pude leer la calidad del número en Meta", detalle: "" };
  }
  const calidad = String(j.quality_rating || "").toUpperCase();
  const estado = String(j.status || "").toUpperCase();
  const salud = (j.health_status && typeof j.health_status === "object") ? j.health_status : {};
  const meta = String(salud.can_send_message || "").toUpperCase();
  const notas = [];
  (Array.isArray(salud.entities) ? salud.entities : []).forEach(function (e) {
    if (!e || typeof e !== "object") return;
    (Array.isArray(e.errors) ? e.errors : []).forEach(function (x) {
      if (x && (x.error_description || x.error_code)) notas.push(String(e.entity_type || "") + ": " + String(x.error_description || ("error " + x.error_code)));
    });
    (Array.isArray(e.additional_info) ? e.additional_info : []).forEach(function (x) { if (x) notas.push(String(e.entity_type || "") + ": " + String(x)); });
  });
  let motivo = "";
  if (meta === "BLOCKED") motivo = "Meta tiene bloqueado el envío (BLOCKED)";
  else if (calidad === "RED" || calidad === "YELLOW") motivo = "la calidad del número es " + (calidad === "RED" ? "roja" : "amarilla");
  else if (estado && estado !== "CONNECTED") motivo = "el número no está conectado (" + estado + ")";
  else if (!calidad) motivo = "Meta no dijo la calidad del número";
  else if (WA_CALIDADES_QUE_SALEN.indexOf(calidad) === -1) motivo = "la calidad del número es «" + calidad + "», que no conozco";
  return { leida: true, puede: !motivo, calidad: calidad, estado: estado, meta: meta, motivo: motivo,
    detalle: waLimpia_(notas.join(" · "), 500) };
}

/** «verde · conectado · Meta: AVAILABLE», para los correos. */
function waCalidadTexto_(c) {
  if (!c) return "no se leyó";
  if (!c.leida) return "no se pudo leer";
  const nombres = { GREEN: "verde", YELLOW: "amarilla", RED: "roja", NA: "sin calificación todavía", UNKNOWN: "sin calificación todavía" };
  return [nombres[c.calidad] || c.calidad || "sin dato", c.estado === "CONNECTED" ? "conectado" : (c.estado || ""),
    c.meta ? "Meta: " + c.meta : ""].filter(String).join(" · ");
}

/* ─────────────────────────────── el límite de Meta y la continuación ─────────────────────────────── */

/** El límite del portafolio (lo comparten todos sus números), en el nodo del número, con el campo de hoy
 *  (whatsapp_business_manager_messaging_limit, página de Meta del 15 de noviembre de 2026; messaging_limit_tier quedó retirado).
 *  Si no se puede leer, el más bajo (250): mejor que salgan menos hoy que fallar a media lista. */
function waLimiteMeta_(cfg) {
  try {
    const r = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.numeroId) +
      "?fields=" + WA_CAMPO_LIMITE, { muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token } });
    const j = JSON.parse(r.getContentText("UTF-8") || "{}");
    const escalon = String(j[WA_CAMPO_LIMITE] || "");
    const limite = waEscalon_(escalon);
    if (r.getResponseCode() === 200 && limite) return { limite: limite, escalon: escalon, leido: true };
  } catch (e) {}
  return { limite: 250, escalon: "TIER_250", leido: false };
}

/** «TIER_250» → 250 · «TIER_2K» → 2000 · «TIER_100K» → 100000 · «TIER_UNLIMITED» → Infinity · otra cosa → 0. */
function waEscalon_(texto) {
  if (texto === "TIER_UNLIMITED") return Infinity;
  const m = /^TIER_(\d{1,6})(K?)$/.exec(String(texto || ""));
  return m ? Number(m[1]) * (m[2] ? 1000 : 1) : 0;
}

/** Guarda qué edición se está continuando (y desde cuándo) y programa la vuelta de mañana, o la de dentro de un minuto si lo que faltó fue tiempo. */
function waProgramarContinuacion_(slugs, yaEraContinuacion, enUnMinuto) {
  try {
    const props = PropertiesService.getScriptProperties();
    let estado = null;
    try { estado = JSON.parse(props.getProperty("WA_CONTINUACION") || "null"); } catch (e) {}
    if (!yaEraContinuacion || !estado || String(estado.slugs) !== String(slugs)) {
      estado = { inicio: new Date().toISOString(), slugs: slugs };
      props.setProperty("WA_CONTINUACION", JSON.stringify(estado));
    }
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === "waContinuarEnvio") ScriptApp.deleteTrigger(t);
    });
    ScriptApp.newTrigger("waContinuarEnvio").timeBased().after(enUnMinuto ? 60 * 1000 : 24 * 60 * 60 * 1000).create();
    return true;
  } catch (e) {
    Logger.log("No pude programar la continuación: " + e.message);
    return false;
  }
}

/** Vacío si la continuación vale; si no, por qué no: otra edición, o ya pasaron los 6 días. */
function waContinuacionVale_(slugs) {
  let estado = null;
  try { estado = JSON.parse(PropertiesService.getScriptProperties().getProperty("WA_CONTINUACION") || "null"); } catch (e) {}
  if (!estado || !estado.inicio || !Array.isArray(estado.slugs)) return "no encontré qué edición se estaba continuando.";
  if (String(estado.slugs) !== String(slugs)) return "la edición cambió desde el lunes (" + estado.slugs.join(", ") + " → " + slugs.join(", ") + "); la nueva sale en el envío normal.";
  const dias = (Date.now() - new Date(estado.inicio).getTime()) / (24 * 60 * 60 * 1000);
  if (!(dias <= WA_DIAS_DE_CONTINUACION + 0.5)) return "ya pasaron " + WA_DIAS_DE_CONTINUACION + " días desde el primer envío de esta edición.";
  return "";
}

function waOlvidarContinuacion_() {
  try {
    PropertiesService.getScriptProperties().deleteProperty("WA_CONTINUACION");
    ScriptApp.getProjectTriggers().forEach(function (t) {
      if (t.getHandlerFunction() === "waContinuarEnvio") ScriptApp.deleteTrigger(t);
    });
  } catch (e) { Logger.log("No pude limpiar la continuación: " + e.message); }
}

/* ─────────────────────────────── las plantillas en Meta ─────────────────────────────── */

/** Manda a revisión, en la cuenta WA_WABA_ID, las plantillas de WA_PLANTILLAS que Meta todavía no tiene. Es un envío a Meta:
 *  pide el go de Badir (22 de diciembre de 2026). Con muestras de la edición de esta semana. No repite las que ya están. */
function waCrearPlantillas() { return waCrear_(WA_PLANTILLAS); }

/** Los botones de los libros que vienen (WA_BOTONES_URL): manda a Meta la plantilla de cada uno, si no está. La llama el aviso
 *  de la víspera (domingos y miércoles hacia las 19) y se puede correr a mano. Nunca truena: sin ella salen los de siempre. */
function waPrepararLibros() {
  try {
    const fichas = waFichas_();
    if (!fichas) return waAviso_("No pude leer los botones de los libros (" + WA_BOTONES_URL + "): los lunes salen los de siempre.", false);
    const defs = [], raras = [];
    ["adultos", "kids"].forEach(function (cat) {
      const grupo = fichas[cat] || {};
      Object.keys(grupo).forEach(function (clave) {
        if (!waFichaReciente_(grupo[clave])) return;
        ["es", "en"].forEach(function (idioma) {
          const d = waDeLibro_(cat, idioma, clave, grupo[clave]);
          if (d) defs.push(d); else raras.push(cat + " · " + clave + " · " + idioma);
        });
      });
    });
    const r = defs.length ? waCrear_(defs) : [];
    if (raras.length) Logger.log("Fichas que no sirven: " + raras.join(" | "));
    waQuitarLibrosViejos_(fichas);
    return r;
  } catch (e) { return waAviso_("Preparar los botones de los libros: " + e.message, false); }
}

/** «· Juntos: ¿Qué nos acerca? · ¿Cómo suena un abrazo? · Quiero verlo de cerca (aprobados por Meta)», un renglón por libro que
 *  todavía no sale, para el aviso de la víspera. Solo lee. Vacío si no hay o si no se pudo leer. */
function waBotonesQueVienen_() {
  const cfg = waConfig_(), fichas = waFichas_();
  const enMeta = (cfg.token && cfg.wabaId) ? waPlantillasEnMeta_(cfg) : null;
  if (!fichas || !enMeta) return "";
  const dice = { APPROVED: "aprobados por Meta", PENDING: "en revisión de Meta", REJECTED: "Meta no los aceptó: salen los de siempre" };
  const lineas = [];
  ["adultos", "kids"].forEach(function (cat) {
    const yaSalio = {};
    waLeerLibros_(cat === "kids" ? WA_KIDS_URL : CONTENIDO_URL).slice(0, 30).forEach(function (b) {
      const x = b && waFichaDe_(b, cat, fichas);
      if (x) yaSalio[x.clave] = true;
    });
    Object.keys(fichas[cat] || {}).forEach(function (clave) {
      const ficha = fichas[cat][clave], toques = waToquesDeLibro_(cat, "es", ficha);
      if (!toques || !waFichaReciente_(ficha) || yaSalio[clave]) return;
      const estado = enMeta[waNombreDeLibro_(cat, clave) + "|" + cfg.idioma.es] || "";
      lineas.push("· " + waTituloCorto_(ficha.titulo) + (cat === "kids" ? " (Kids)" : "") + ": " + toques.join(" · ") + " (" + (dice[estado] || "todavía no se mandan a Meta") + ")");
    });
  });
  return lineas.join("\n");
}

/** Meta deja tener 250 plantillas a un negocio sin verificar, y cada libro usa dos o cuatro. Quita las de libros que ya no están
 *  en el archivo de botones (el horno los conserva 60 días). Solo toca las que se llaman «triggui_libro_…», y solo si pudo leer
 *  el archivo y Meta. */
function waQuitarLibrosViejos_(fichas) {
  const cfg = waConfig_();
  const enMeta = (cfg.token && cfg.wabaId) ? waPlantillasEnMeta_(cfg) : null;
  const vivas = {};
  ["adultos", "kids"].forEach(function (cat) { Object.keys(fichas[cat] || {}).forEach(function (k) { vivas[waNombreDeLibro_(cat, k)] = true; }); });
  if (!enMeta || !Object.keys(vivas).length) return [];
  const viejas = Object.keys(Object.keys(enMeta).reduce(function (o, k) {
    const nombre = k.split("|")[0];
    if (/^triggui_libro_[ak]_[a-z0-9_]+$/.test(nombre) && !vivas[nombre]) o[nombre] = true;
    return o;
  }, {}));
  viejas.slice(0, 20).forEach(function (nombre) {
    UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.wabaId) + "/message_templates?name=" + nombre,
      { method: "delete", muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token } });
  });
  if (viejas.length) Logger.log("Plantillas de libros que ya pasaron, quitadas: " + viejas.slice(0, 20).join(", "));
  return viejas;
}

/** Una ficha se manda a Meta en los 30 días que siguen a su fecha: las viejas ya salieron. */
function waFichaReciente_(ficha) {
  const f = String((ficha && ficha.fecha) || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
  const dias = (Date.now() - new Date(f + "T12:00:00Z").getTime()) / 86400000;
  return dias > -2 && dias < 30;
}

function waCrear_(defs) {
  const cfg = waConfig_();
  if (!cfg.token || !cfg.wabaId || !cfg.appId) return waAviso_("Faltan WA_TOKEN, WA_WABA_ID o WA_APP_ID.", false);
  const enMeta = waPlantillasEnMeta_(cfg);
  if (!enMeta) return waAviso_("No pude leer qué plantillas hay en Meta: no mandé ninguna, para no repetir.", false);
  const faltan = defs.filter(function (d) { return !enMeta[d.nombre + "|" + cfg.idioma[d.idioma]]; });
  const resultados = defs.filter(function (d) { return faltan.indexOf(d) === -1; }).map(function (d) {
    return { plantilla: d.nombre, idioma: cfg.idioma[d.idioma], estado: enMeta[d.nombre + "|" + cfg.idioma[d.idioma]], yaEstaba: true };
  });
  if (faltan.length) {
    const ed = waEdiciones_(faltan.some(function (d) { return d.cat === "kids"; }));
    const handles = {};
    faltan.forEach(function (d) { resultados.push(waCrearUna_(cfg, d, ed[d.cat], handles)); });
  }
  Logger.log("Plantillas: " + JSON.stringify(resultados));
  return resultados;
}

/** Manda una plantilla a revisión. */
function waCrearUna_(cfg, def, libro, handles) {
  const base = { plantilla: def.nombre, idioma: cfg.idioma[def.idioma] };
  if (def.idioma === "en" && !waTieneEn_(libro)) {
    return Object.assign(base, { http: 0, id: "", estado: "",
      error: "La edición de esta semana no trae inglés: no mandé la de inglés (su muestra saldría en español). Córrelo con una edición en inglés." });
  }
  const persona = { tel: "520000000000", clave: "520000000000", lang: def.idioma, cat: def.cat, nombre: "Ana" };
  const muestra = def.uso === "bienvenida" ? waPayloadBienvenida_(persona, libro, cfg, def)
    : waPayload_(persona, libro, cfg, def.uso === "prueba" ? WA_MARCA_PRUEBA : "", def);
  const og = muestra.template.components[0].parameters[0].image.link;
  if (!handles[og]) handles[og] = waSubirMuestra_(cfg, og);
  const suCuerpo = muestra.template.components.filter(function (x) { return x.type === "body"; })[0];
  const cuerpoMuestra = suCuerpo ? suCuerpo.parameters.map(function (x) { return x.text; }) : [];
  const ligaMuestra = def.ligas ? WA_APP_BASE + muestra.template.components[2].parameters[0].text : "";
  return Object.assign(base, waPideCrear_(cfg, waDefinicion_(def, cfg, handles[og], cuerpoMuestra, ligaMuestra)));
}

/** Manda una plantilla a revisión de Meta: { http, id, estado, error }. */
function waPideCrear_(cfg, definicion) {
  const resp = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.wabaId) + "/message_templates", {
    method: "post", contentType: "application/json", muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token }, payload: JSON.stringify(definicion) });
  let j = {};
  try { j = JSON.parse(resp.getContentText("UTF-8") || "{}"); } catch (e) {}
  const err = j.error || {};
  return { http: resp.getResponseCode(), id: String(j.id || ""), estado: j.status || "",
    error: j.id ? "" : waLimpia_([err.code, err.error_subcode, err.error_user_title, err.error_user_msg || err.message || ("HTTP " + resp.getResponseCode())].filter(Boolean).join(" · "), 260) };
}

/** La plantilla como la pide Meta. */
function waDefinicion_(def, cfg, handle, cuerpoMuestra, ligaMuestra) {
  return {
    name: def.nombre,
    language: cfg.idioma[def.idioma],
    category: "MARKETING",
    components: [
      { type: "HEADER", format: "IMAGE", example: { header_handle: [handle] } },
      Object.assign({ type: "BODY", text: def.cuerpo }, cuerpoMuestra.length ? { example: { body_text: [cuerpoMuestra] } } : {}),   // Meta pide la muestra solo si hay variables
      { type: "FOOTER", text: def.pie },
      { type: "BUTTONS", buttons: def.ligas
        ? [{ type: "URL", text: def.ligas[0], url: WA_APP_BASE + "{{1}}", example: [ligaMuestra] }, { type: "URL", text: def.ligas[1], url: def.app }]
        : def.toques.map(function (x) { return { type: "QUICK_REPLY", text: x }; }) }
    ]
  };
}

/** Sube la imagen de muestra con la API de subida reanudable de Meta y devuelve su identificador. */
function waSubirMuestra_(cfg, url) {
  const img = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (img.getResponseCode() !== 200) throw new Error("No pude bajar la imagen de muestra: HTTP " + img.getResponseCode());
  const bytes = img.getBlob().getBytes();
  const sesion = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.appId) + "/uploads" +
    "?file_name=muestra.jpg&file_length=" + bytes.length + "&file_type=image%2Fjpeg", {
    method: "post", muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token } });
  const s = JSON.parse(sesion.getContentText("UTF-8") || "{}");
  if (!s.id) throw new Error("Meta no abrió la subida: " + ((s.error && s.error.message) || ("HTTP " + sesion.getResponseCode())));
  const subida = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + s.id, {
    method: "post", muteHttpExceptions: true, contentType: "application/octet-stream",
    headers: { Authorization: "OAuth " + cfg.token, file_offset: "0" }, payload: bytes });
  const h = JSON.parse(subida.getContentText("UTF-8") || "{}");
  if (!h.h) throw new Error("Meta no aceptó la imagen: " + ((h.error && h.error.message) || ("HTTP " + subida.getResponseCode())));
  return h.h;
}

/* ─────────────────────────────── el número en Meta ─────────────────────────────── */

/** Registra el número WA_NUMERO_ID en la API de WhatsApp con el PIN de verificación en dos pasos de WA_PIN.
 *  Meta lo pide al dar de alta el número y otra vez cada vez que aprueba un cambio de su nombre visible:
 *  mientras tanto el número sale «Pendiente» y cada envío regresa 133010 («Account not registered»).
 *  El PIN es la clave de seguridad del número: lo elige y lo escribe Badir en las propiedades del script,
 *  y este guion nunca lo escribe en el registro. Si el número ya tenía otro PIN (133005), lo cambia por el
 *  de WA_PIN y registra otra vez. Lo corre Badir. Meta acepta diez registros por número en 72 horas (133016). */
function waRegistrarNumero() {
  const cfg = waConfig_();
  if (!cfg.token || !cfg.numeroId) return waAviso_("Faltan WA_TOKEN o WA_NUMERO_ID.", false);
  const pin = waProp_("WA_PIN", "");
  if (!/^\d{6}$/.test(pin)) return waAviso_("Falta WA_PIN: seis dígitos que eliges tú, en las propiedades del script.", false);
  let r = waLlamarNumero_(cfg, "/register", { messaging_product: "whatsapp", pin: pin }, pin);
  let pinCambiado = false;
  if (!r.ok && r.codigo === 133005) {
    const p = waLlamarNumero_(cfg, "", { pin: pin }, pin);
    if (!p.ok) {
      Logger.log("El número tiene otro PIN y no pude poner el tuyo: " + (p.codigo || ("HTTP " + p.http)) + " · " + p.detalle);
      return { ok: false, pinCambiado: false, codigo: p.codigo, http: p.http };
    }
    pinCambiado = true;
    r = waLlamarNumero_(cfg, "/register", { messaging_product: "whatsapp", pin: pin }, pin);
  }
  Logger.log(r.ok
    ? "Listo: el número quedó registrado" + (pinCambiado ? ", con tu PIN en lugar del que tenía" : "") + ". Ahora corre waProbarConmigo."
    : "No se registró: " + (r.codigo || ("HTTP " + r.http)) + " · " + r.detalle +
      (pinCambiado ? " · Tu PIN ya quedó puesto en el número: la próxima corrida registra con él." : "") +
      (r.codigo === 133016 ? " · Meta no acepta más registros de este número durante 72 horas." : ""));
  return { ok: r.ok, pinCambiado: pinCambiado, codigo: r.codigo, http: r.http };
}

/** Un POST al nodo del número (ruta "" o "/register"). Lo que regresa nunca trae el PIN. */
function waLlamarNumero_(cfg, ruta, cuerpo, pin) {
  const url = "https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.numeroId) + ruta;
  const tapa = function (t) { return pin ? String(t).split(pin).join("••••••") : String(t); };
  let resp;
  try {
    resp = UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { Authorization: "Bearer " + cfg.token }, payload: JSON.stringify(cuerpo) });
  } catch (e) {
    return { ok: false, http: 0, codigo: 0, detalle: tapa("Sin conexión con Meta: " + String(e.message || e)).slice(0, 200) };
  }
  const code = resp.getResponseCode();
  let j = {};
  try { j = JSON.parse(resp.getContentText("UTF-8") || "{}"); } catch (e) {}
  const err = j.error || {};
  return { ok: code === 200 && j.success === true, http: code, codigo: Number(err.code) || 0,
    detalle: tapa(err.message || ("HTTP " + code)).slice(0, 300) };
}

/* ─────────────────────────────── los avisos de una cuenta nueva (C462) ─────────────────────────────── */

/** Suscribe la app de Trestme (WA_APP_ID) a los avisos de la cuenta de WhatsApp WA_WABA_ID y lee qué apps quedaron
 *  suscritas. Meta lo pide una vez por cuenta («You must individually subscribe to every WABA», página de Meta del
 *  30 de junio de 2026): sin esto, triggui.com/api/wa no recibe los botones, las bajas ni los estados de su número.
 *  Correrla otra vez no duplica nada. No manda mensajes ni escribe en la hoja, y el token no sale en el registro. */
function waSuscribirApp() {
  const cfg = waConfig_();
  if (!cfg.token || !cfg.wabaId || !cfg.appId) return waAviso_("Faltan WA_TOKEN, WA_WABA_ID o WA_APP_ID.", false);
  const url = "https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.wabaId) + "/subscribed_apps";
  const pedir = function (metodo) {
    let resp;
    try {
      resp = UrlFetchApp.fetch(url, { method: metodo, muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token } });
    } catch (e) {
      return { ok: false, http: 0, codigo: 0, j: {}, detalle: waLimpia_("Sin conexión con Meta: " + String(e.message || e), 200) };
    }
    const http = resp.getResponseCode();
    let j = {};
    try { j = JSON.parse(resp.getContentText("UTF-8") || "{}"); } catch (e) {}
    if (!j || typeof j !== "object") j = {};
    const err = (j.error && typeof j.error === "object") ? j.error : {};
    return { ok: http === 200 && !j.error, http: http, codigo: Number(err.code) || 0, j: j,
      detalle: waLimpia_(err.message || ("HTTP " + http), 300) };
  };
  const alta = pedir("post");
  if (!alta.ok || alta.j.success !== true) {
    Logger.log("Meta no suscribió la app a la cuenta " + cfg.wabaId + ": " + (alta.codigo || ("HTTP " + alta.http)) + " · " + alta.detalle);
    return { ok: false, suscrita: false, http: alta.http, codigo: alta.codigo, apps: [] };
  }
  const lista = pedir("get");
  const apps = (lista.ok && Array.isArray(lista.j.data) ? lista.j.data : []).map(function (a) {
    const d = (a && a.whatsapp_business_api_data && typeof a.whatsapp_business_api_data === "object") ? a.whatsapp_business_api_data : {};
    return { id: String(d.id || ""), nombre: waLimpia_(d.name, 80) };
  }).filter(function (a) { return a.id; });
  const nuestra = apps.some(function (a) { return a.id === cfg.appId; });
  const nombres = apps.map(function (a) { return (a.nombre || "sin nombre") + " (" + a.id + ")"; }).join(", ");
  Logger.log(!lista.ok
    ? "Meta aceptó la suscripción de la cuenta " + cfg.wabaId + ", pero no pude leer la lista para confirmarla: " +
      (lista.codigo || ("HTTP " + lista.http)) + " · " + lista.detalle + ". Córrela otra vez."
    : nuestra
      ? "Listo: la app " + cfg.appId + " quedó suscrita a los avisos de la cuenta " + cfg.wabaId + ". Apps suscritas: " + nombres + "."
      : "Meta aceptó la suscripción, pero la app " + cfg.appId + " no aparece en la lista de la cuenta " + cfg.wabaId +
        " (" + (nombres || "vacía") + "): revisa que WA_TOKEN sea de esa app.");
  return { ok: lista.ok && nuestra, suscrita: true, http: lista.http, codigo: lista.codigo, apps: apps };
}

/* ─────────────────────────────── el menú del chat ─────────────────────────────── */

/** Lo que sale al escribir «/» en el chat de Triggui. Los cuatro los contesta triggui.com/api/wa. Meta acepta hasta 30, con
 *  32 letras de nombre y 256 de descripción, sin emojis (Conversational Components, página de Meta leída el 22 de diciembre de 2026). */
const WA_COMANDOS = [
  { command_name: "libro", command_description: "El libro de esta semana: su tarjeta, su melodía y su video" },
  { command_name: "cuento", command_description: "El cuento de esta semana, para leer en voz alta con niños" },
  { command_name: "ajustes", command_description: "Cambiar entre Kids y adultos o hacer una pausa" },
  { command_name: "baja", command_description: "Dejar de recibir estos mensajes" }
];
/** Las respuestas listas de quien abre el chat por primera vez: hasta cuatro, de 80 letras, sin emojis. */
const WA_PRIMERAS = ["Quiero mi libro", "Queremos un cuento", "I want my book", "We want a story"];

/** Pone en Meta los comandos y las respuestas listas del número, y los vuelve a leer para confirmarlos. El 22 de diciembre de
 *  2026 el Administrador de WhatsApp dejó de guardarlos («Se produjo un error en la integración del bot de terceros»); este es el
 *  otro camino que documenta Meta. Si ya están, no toca nada; si Meta no acepta, lo dice con su código y con lo que sigue puesto.
 *  No manda mensajes ni escribe en la hoja, y el token no sale en el registro. */
function waMenuDelChat() {
  const cfg = waConfig_();
  if (!cfg.token || !cfg.numeroId) return waAviso_("Faltan WA_TOKEN o WA_NUMERO_ID.", false);
  const quiero = { commands: WA_COMANDOS, prompts: WA_PRIMERAS };
  const antes = waLeerMenu_(cfg);
  if (!antes.ok) {
    Logger.log("No pude leer el menú del chat en Meta: " + (antes.codigo || ("HTTP " + antes.http)) + " · " + antes.detalle + ". No cambié nada.");
    return { ok: false, cambio: false, http: antes.http, codigo: antes.codigo };
  }
  if (waMenuTexto_(antes) === waMenuTexto_(quiero)) {
    Logger.log("El menú del chat ya estaba: " + waMenuCuenta_(antes) + ".");
    return { ok: true, cambio: false, http: antes.http, codigo: 0 };
  }
  const alta = waLlamarNumero_(cfg, "/conversational_automation", quiero, "");
  const ahora = waLeerMenu_(cfg);
  const quedo = ahora.ok && waMenuTexto_(ahora) === waMenuTexto_(quiero);
  Logger.log(!alta.ok
    ? "Meta no aceptó el menú del chat: " + (alta.codigo || ("HTTP " + alta.http)) + " · " + waLimpia_(alta.detalle, 300) +
      ". Antes, " + waMenuCuenta_(antes) + "; ahora, " + (ahora.ok ? waMenuCuenta_(ahora) : "no lo pude leer") + "."
    : quedo ? "Listo: el menú del chat quedó con " + waMenuCuenta_(ahora) + ". Antes, " + waMenuCuenta_(antes) + "."
      : "Meta dijo que sí, pero al leerlo otra vez " + (ahora.ok ? "hay " + waMenuCuenta_(ahora) + ", no lo que pedí" : "no pude confirmarlo") + ". Córrela otra vez.");
  return { ok: alta.ok && quedo, cambio: alta.ok, http: alta.http, codigo: alta.codigo };
}

/** Los comandos y las respuestas listas que tiene hoy el número. */
function waLeerMenu_(cfg) {
  const nada = { ok: false, http: 0, codigo: 0, detalle: "", commands: [], prompts: [] };
  let r;
  try {
    r = UrlFetchApp.fetch("https://graph.facebook.com/" + cfg.version + "/" + encodeURIComponent(cfg.numeroId) + "?fields=conversational_automation",
      { muteHttpExceptions: true, headers: { Authorization: "Bearer " + cfg.token } });
  } catch (e) {
    nada.detalle = waLimpia_("Sin conexión con Meta: " + String(e.message || e), 200);
    return nada;
  }
  let j = {};
  try { j = JSON.parse(r.getContentText("UTF-8") || "{}"); } catch (e) {}
  if (!j || typeof j !== "object") j = {};
  const err = (j.error && typeof j.error === "object") ? j.error : {};
  const m = (j.conversational_automation && typeof j.conversational_automation === "object") ? j.conversational_automation : {};
  return { ok: r.getResponseCode() === 200 && !j.error, http: r.getResponseCode(), codigo: Number(err.code) || 0,
    detalle: waLimpia_(err.message || ("HTTP " + r.getResponseCode()), 300),
    commands: Array.isArray(m.commands) ? m.commands : [], prompts: Array.isArray(m.prompts) ? m.prompts : [] };
}

/** El menú en una línea, para comparar: el comando con o sin «/», su descripción y las respuestas, en su orden. */
function waMenuTexto_(m) {
  return JSON.stringify([m.commands.map(function (c) { return [String((c || {}).command_name || "").replace(/^\//, ""), waLimpia_((c || {}).command_description)]; }),
    m.prompts.map(function (p) { return waLimpia_(p); })]);
}
function waMenuCuenta_(m) {
  return m.commands.length + (m.commands.length === 1 ? " comando" : " comandos") + " y " +
    m.prompts.length + (m.prompts.length === 1 ? " respuesta lista" : " respuestas listas");
}

/* ─────────────────────────────── piezas pequeñas ─────────────────────────────── */

function waProp_(k, def) {
  const v = PropertiesService.getScriptProperties().getProperty(k);
  return (v === null || v === undefined || String(v).trim() === "") ? def : String(v).trim();
}

function waConfig_() {
  const tope = parseInt(waProp_("WA_TOPE", String(WA_TOPE_DEF)), 10);
  return {
    token: waProp_("WA_TOKEN", ""),
    numeroId: waProp_("WA_NUMERO_ID", ""),
    version: /^v\d{2}\.\d$/.test(waProp_("WA_VERSION", "")) ? waProp_("WA_VERSION", "") : WA_VERSION_DEF,
    activo: waSinAcentos_(waProp_("WA_ACTIVO", "")).toLowerCase() === "si",
    bienvenida: waSinAcentos_(waProp_("WA_BIENVENIDA", "")).toLowerCase() === "si",
    tope: (isFinite(tope) && tope > 0) ? tope : WA_TOPE_DEF,
    idioma: { es: waProp_("WA_IDIOMA_ES", "es_MX"), en: waProp_("WA_IDIOMA_EN", "en_US") },
    pruebaTel: waProp_("WA_PRUEBA_TEL", ""),
    wabaId: waProp_("WA_WABA_ID", ""),
    appId: waProp_("WA_APP_ID", "")
  };
}

function waSinAcentos_(s) { return String(s == null ? "" : s).normalize("NFD").replace(/\p{M}/gu, ""); }

/** Lo que decía la columna antes de una baja o de una pausa: «baja 2026-12-22 · antes: sí kids 2026-11-15» → «sí kids 2026-11-15». */
function waAntes_(valor) {
  const m = /·\s*antes:\s*(.+)$/i.exec(String(valor == null ? "" : valor));
  return m ? m[1].trim() : "";
}
function waLeerPermisoDeAntes_(valor) {
  const antes = waAntes_(valor);
  return antes && !/^(baja|pausa)\b/i.test(antes) ? waLeerPermiso_(antes) : { si: false, baja: false, kids: false };
}

/** «sí», «sí 2026-11-15», «sí 15/11», «Sí, kids» → recibe; «sí prueba 2026-12-21» → pidió un solo mensaje, no los lunes;
 *  «pausa hasta 2027-01-21 · antes: sí …» → no recibe hasta ese día y después sigue como estaba; «baja …» → no.
 *  «sí fijo» → siempre; «sí 2027-01-04 hasta 2027-02-01» → lo pidió con el botón: recibe hasta ese día, y después termino. Después del «sí» solo se acepta eso, fechas y «kids» o «niños»: «si no contesta, quitar» no es permiso.
 *  Vacío o cualquier otra cosa → no. */
function waLeerPermiso_(valor) {
  const nada = { si: false, baja: false, kids: false };
  const t = waSinAcentos_(valor).toLowerCase().trim();
  // «kids» de lo que había antes se conserva: es también el perfil de su correo (perfilDeValores_), que sigue aunque deje WhatsApp.
  if (/^baja\b/.test(t)) return { si: false, baja: true, kids: waLeerPermisoDeAntes_(valor).kids };
  const pausa = /^pausa hasta (\d{4}-\d{2}-\d{2})\b/.exec(t);
  if (pausa) {
    const antes = waLeerPermisoDeAntes_(valor);
    return waHoy_() < pausa[1] ? { si: false, baja: false, kids: antes.kids, pausa: true, hasta: pausa[1] } : antes;   // al terminar, sigue como estaba
  }
  const m = /^si\b(.*)$/.exec(t);
  if (!m) return nada;
  const plazo = /\shasta (\d{4}-\d{2}-\d{2})(?=\s|$)/.exec(m[1]);
  const resto = (plazo ? m[1].replace(plazo[0], " ") : m[1]).replace(/[,;.]/g, " ").trim();
  const piezas = resto ? resto.split(/\s+/) : [];
  const esFecha = function (x) { return /^\d{4}-\d{2}-\d{2}$/.test(x) || /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(x); };
  if (piezas[0] === "prueba" && piezas.slice(1).every(esFecha)) return { si: false, baja: false, kids: false, prueba: true };
  const valen = piezas.every(function (x) { return x === "kids" || x === "ninos" || x === "fijo" || x === "fija" || esFecha(x); });
  if (!valen) return { si: false, baja: false, kids: false, raro: true };   // empieza con «sí» pero no se entiende: no cuenta y se cuenta
  const r = { si: true, baja: false, kids: piezas.indexOf("kids") !== -1 || piezas.indexOf("ninos") !== -1 };
  if (piezas.indexOf("fijo") !== -1 || piezas.indexOf("fija") !== -1) r.fijo = true;
  else if (plazo && waHoy_() > plazo[1]) { r.si = false; r.termino = true; }
  else if (plazo) r.hasta = plazo[1];
  return r;
}

/** Para mandar: solo dígitos con lada. 10 dígitos = México; 044/045 + 10 = celular viejo de México; 00 = salida internacional. */
function waTel_(raw) {
  let d = String(raw == null ? "" : raw).replace(/\D/g, "");
  if (/^00\d{10,15}$/.test(d)) d = d.slice(2);
  if (/^04[45]\d{10}$/.test(d)) d = d.slice(3);
  if (/^\d{10}$/.test(d)) d = "52" + d;
  return /^[1-9]\d{10,14}$/.test(d) ? d : "";
}

/** ¿Es un número de Estados Unidos? Meta no entrega ahí las plantillas de marketing, y eso es el mensaje del lunes (developers.facebook.com, «per-user limits», leído el 30 de diciembre de 2026; empezó el 1 de abril de 2025 y
 *  no tiene fecha de regreso). Lo que se contesta a quien escribe sí llega. Del +1 se quitan Canadá y las islas. Si algún día Meta lo prende, basta con que esta función diga que no. */
const WA_MAS_UNO_SIN_EEUU = "204 226 236 249 250 257 263 289 306 343 354 365 367 368 382 403 416 418 428 431 437 438 450 460 468 474 506 514 519 548 579 581 584 587 600 604 613 622 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905 942 242 246 264 268 284 345 441 473 649 658 664 721 758 767 784 787 809 829 849 868 869 876 939".split(" ");
function waEsEEUU_(raw) { const d = waTel_(raw); return /^1\d{10}$/.test(d) && WA_MAS_UNO_SIN_EEUU.indexOf(d.slice(1, 4)) === -1; }

/** Para comparar: México con y sin el «1» de antes son el mismo número. */
function waClaveTel_(raw) {
  const d = waTel_(raw);
  return /^521\d{10}$/.test(d) ? "52" + d.slice(3) : d;
}

function waTapa_(tel) { const d = String(tel || ""); return d.length > 4 ? d.slice(0, 2) + "…" + d.slice(-2) : "…"; }

/** Sin saltos de línea ni tabuladores ni más de un espacio seguido: Meta los rechaza en los parámetros. */
function waLimpia_(t, max) {
  let s = String(t == null ? "" : t).replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  if (max && s.length > max) s = s.slice(0, max - 1).trim() + "…";
  return s;
}

function waColumna_(encabezados, nombre) {
  for (let j = 0; j < encabezados.length; j++) {
    if (waSinAcentos_(encabezados[j]).trim().toUpperCase() === nombre) return j + 1;
  }
  return 0;
}

function waRuta_(libro, cat) { return (cat === "kids" ? "kids/t/" : "t/") + libro._slug + "/"; }
function waTieneEn_(libro) { return !!(libro && libro.tarjeta_en && (libro.frases_en || []).length); }
function waMusica_(libro) { return ((libro._musica || {}).candidatos || []).filter(function (c) { return c && c.preview; }).slice(0, 3); }
function waVideos_(libro) { return ((libro._video || {}).candidatos || []).filter(function (c) { return c && c.id; }).slice(0, 3); }

/** La misma semilla del correo (semillaMedios_), con el número en lugar del correo: cada quien su melodía y su video. */
function waSemilla_(clave, libro) {
  const s = String(clave || "") + "|" + String((libro && libro._edicion_numero) || "");
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return Math.abs(h);
}

function waLeerLibros_(url) {
  const resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) throw new Error("HTTP " + resp.getResponseCode() + " al leer " + url);
  const json = JSON.parse(resp.getContentText("UTF-8"));
  return Array.isArray(json && json.libros) ? json.libros : [];
}

/** libros[0] de cada catálogo, como el cartero y la sala. */
function waEdiciones_(conKids) {
  const ed = { adultos: waLeerLibros_(CONTENIDO_URL)[0] || null, kids: conKids ? (waLeerLibros_(WA_KIDS_URL)[0] || null) : null };
  ["adultos"].concat(conKids ? ["kids"] : []).forEach(function (cat) {
    const b = ed[cat];
    // Meta rechaza un parámetro vacío para todos: la primera frase (y la de inglés, si la edición trae inglés) tiene que tener texto.
    if (!b || !/^[a-z0-9-]{1,120}$/.test(String(b._slug || "")) || !waLimpia_(b.titulo) || !waLimpia_((b.frases || [])[0]) ||
        (waTieneEn_(b) && !waLimpia_(b.frases_en[0]))) {
      throw new Error("La edición de " + cat + " no trae slug, título o primera frase: no mandé nada.");
    }
  });
  return ed;
}

function waHoja_(nombre, encabezados) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.appendRow(encabezados); h.setFrozenRows(1); }
  return h;
}

/** Los números que ya tienen esa edición, también si les llegó al momento (bienvenida o prueba, con el slug en Detalle):
 *  quien se apunta el domingo por la noche no recibe el mismo libro el lunes. Con «bienvenida» o «prueba», quién ya la tuvo. */
function waYaEnviados_(hoja, slug) {
  const s = {};
  hoja.getDataRange().getValues().slice(1).forEach(function (f) {
    if (String(f[7]) !== "aceptado") return;
    const ed = String(f[1]);
    if (ed === slug || ((ed === WA_EDICION_BIENVENIDA || ed === WA_EDICION_PRUEBA) && puPartes_(f[8])[0] === slug)) s[waClaveTel_(f[2])] = true;
  });
  return s;
}

function waIguales_(a, b) {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

function waCorreo_(asunto, texto) {
  try { MailApp.sendEmail(DIAG_EMAIL, asunto, texto); } catch (e) { Logger.log("No pude mandar el correo: " + e.message); }
}

function waAviso_(texto, conCorreo) {
  Logger.log(texto);
  if (conCorreo) waCorreo_("Triggui WhatsApp: no salió", texto);
  return { ok: false, aviso: texto };
}
