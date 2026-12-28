/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Triggui · Tarjeta Editorial Email — NIVEL DIOS CUÁNTICO-QUARK V18
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * REFACTOR MATEMÁTICO GEOMÉTRICO AXIOMÁTICO (V18 sobre v9.6):
 *
 * 1. CONGRUENCIA TOTAL CON LA EDICIÓN VIVA
 *    - Lee contenido_manual.json y toma libros[0] (el más reciente)
 *    - Usa libro.tarjeta directamente (sin llamadas a OpenAI)
 *    - Pinta TODO con accent del libro (tarjeta.style.accent)
 *    - Eyebrow "EDICIÓN · #NNN" idéntico a la viva
 *    - Botones inferiores (B417): Comprar (Casa del Libro o Gandhi; fuera de México, Amazon) + Descubre + Explorar
 *
 * 2. CERO LLAMADAS A OPENAI
 *    - Eliminado construirPromptContenido + generarContenidoDesdeOpenAI
 *    - El contenido viene pre-generado del pipeline (build-contenido-nucleus.js)
 *    - Tiempo de ejecución: 4-8s → 0.5-1s
 *
 * 3. COMPATIBILIDAD EMAIL CUÁNTICO-QUARK (intocable)
 *    - mso-line-height-rule:exactly (Outlook)
 *    - x-apple-disable-message-reformatting (Apple Mail)
 *    - -webkit-text-size-adjust:100% (iOS)
 *    - color-scheme:light (Apple Mail dark mode)
 *    - Tablas role="presentation" (Outlook layout)
 *    - parseFont sin shorthand (Outlook Mobile)
 *    - Tokens ASCII {{H}} (encoding-safe)
 *    - mixHex precalculado hex6 (Outlook 2010-2013 sin rgba)
 *
 * 4. ABORT-IF-INVALID
 *    - Si libros[0] no tiene tarjeta válida, ABORTA con error log
 *    - No envía email mal renderizado
 *
 * 5. LO QUE CAMBIA DE UNA PERSONA A OTRA (22 de diciembre de 2026)
 *    - Una sola función lo arma para todos los envíos: piezasDeFila_. Primero el libro; después, una sola caja
 *    - La voz: la hoja «La voz de Triggui» del Cerebro (temas/triggui/documentos/2026-12-22_la-voz-de-triggui.md)
 *    - Se quedan: cid:logoTriggui + cid:portadaTriggui inline, y el tracking de las columnas J/K/L/M/N
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */

const CONTENIDO_URL = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/contenido_manual.json";

// 🌐 D4 — preferencia de idioma por suscriptor (columna DINÁMICA por encabezado: jamás índice fijo)
const IDIOMA_HEADER = "IDIOMA";
/* 🔒 Sello del reenvío por cambio de idioma: columna propia, jamás la de envíos
   semanales (si no, un cambio en lunes nunca reenviaría). Nace sola, como IDIOMA. */
const IDIOMA_TS_HEADER = "IDIOMA_TS";
let _IDIOMA_TS_COL_CACHE = 0;
function colIdiomaTs(sheet) {
  if (_IDIOMA_TS_COL_CACHE > 0) return _IDIOMA_TS_COL_CACHE;
  const lastCol = Math.max(1, sheet.getLastColumn());
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (let i = 0; i < headers.length; i++) {
    if (String(headers[i] || "").trim().toUpperCase() === IDIOMA_TS_HEADER) {
      _IDIOMA_TS_COL_CACHE = i + 1; return _IDIOMA_TS_COL_CACHE;
    }
  }
  const nueva = lastCol + 1;
  sheet.getRange(1, nueva).setValue(IDIOMA_TS_HEADER);
  _IDIOMA_TS_COL_CACHE = nueva;
  return nueva;
}
const REENVIO_IDIOMA_ENFRIAMIENTO_MS = 60 * 60 * 1000;   /* 60 min entre reenvíos */
let _IDIOMA_COL_CACHE = 0;
let IDIOMA_ENVIO_ACTUAL = "es";
let EMAIL_ENVIO_ACTUAL = "";
const SHEET_NAME    = "Triggui Emails Prueba";

/* 👧 C477: el perfil de cada persona, como el idioma: «adultos» (el de entrada) o «kids», uno a la vez.
   El plan dice cuántos mensajes llegan por semana; el perfil, de qué. La columna PERFIL se busca por su
   encabezado y nace con el primer cambio (leer nunca la crea). Sin valor: «adultos», salvo un «sí kids» en la
   columna WhatsApp, el permiso de antes de los perfiles. Cambiar no reinicia la semana: se cuenta por fila. */
const PERFIL_HEADER = "PERFIL";
const CONTENIDO_KIDS_URL = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/contenido_kids.json";
/* «sí» en las Propiedades del guion: el correo ofrece el cambio y el WhatsApp atiende «kids» y «adultos».
   Lo prende Badir el día del lanzamiento (C477, paso 4). Apagado, el perfil igual decide el contenido. */
const PERFIL_PROP = "PERFIL_ACTIVO";
let PERFIL_ENVIO_ACTUAL = "adultos";

let _PERFIL_ACTIVO_CACHE = null;   // se lee una vez por ejecución (el envío del lunes lo consulta en cada fila)
function perfilActivo_() {
  if (_PERFIL_ACTIVO_CACHE !== null) return _PERFIL_ACTIVO_CACHE;
  try {
    const v = String(PropertiesService.getScriptProperties().getProperty(PERFIL_PROP) || "");
    _PERFIL_ACTIVO_CACHE = v.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase() === "si";
  } catch (e) { return false; }
  return _PERFIL_ACTIVO_CACHE;
}

/** Prenden y apagan el cambio entre Kids y adultos (la liga en los ajustes del correo y los botones de AJUSTES en WhatsApp).
 *  Se corren desde el editor; dicen cómo quedó. Go de Badir: 22 de diciembre de 2026, 7:23. */
function perfilPrender() { return perfilPoner_("si"); }
function perfilApagar() { return perfilPoner_("no"); }
function perfilPoner_(v) {
  PropertiesService.getScriptProperties().setProperty(PERFIL_PROP, v);
  _PERFIL_ACTIVO_CACHE = null;
  const r = { perfilActivo: perfilActivo_() };
  Logger.log("Cambiar entre Kids y adultos: " + (r.perfilActivo ? "prendido" : "apagado"));
  return r;
}

/** «kids», «Kids», «niños» → "kids"; «adultos», «Adults» → "adultos"; cualquier otra cosa → "". */
function perfilNormal_(v) {
  const t = String(v == null ? "" : v).normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  if (t === "kids" || t === "kid" || t === "ninos" || t === "nino" || t === "ninas" || t === "nina") return "kids";
  if (t === "adultos" || t === "adulto" || t === "adults" || t === "adult") return "adultos";
  return "";
}

/** El perfil de una fila con sus dos valores: el de la columna PERFIL manda; si está vacía, un «sí kids» de la
 *  columna WhatsApp cuenta como «kids» (waLeerPermiso_, del módulo de WhatsApp); lo demás, «adultos». */
function perfilDeValores_(valorPerfil, valorWhatsApp) {
  const p = perfilNormal_(valorPerfil);
  if (p) return p;
  try { if (waLeerPermiso_(valorWhatsApp).kids) return "kids"; } catch (e) {}
  return "adultos";
}

/** La columna de un encabezado, sin acentos ni mayúsculas que estorben (1-based; 0 si no está). */
function columnaPorEncabezado_(encabezados, nombre) {
  for (let j = 0; j < (encabezados || []).length; j++) {
    if (String(encabezados[j] == null ? "" : encabezados[j]).normalize("NFD").replace(/\p{M}/gu, "").trim().toUpperCase() === nombre) return j + 1;
  }
  return 0;
}

/** El perfil de una fila leída con getValues(); encabezados: la fila 1. «WHATSAPP» es WA_COL_PERMISO. */
function perfilDeFila_(fila, encabezados) {
  const cP = columnaPorEncabezado_(encabezados, PERFIL_HEADER);
  const cW = columnaPorEncabezado_(encabezados, "WHATSAPP");
  return perfilDeValores_(cP ? fila[cP - 1] : "", cW ? fila[cW - 1] : "");
}

/** El perfil de la fila rowIdx (1-based) de la hoja. Nunca truena: ante cualquier falla, «adultos». */
function leerPerfilFila_(sheet, rowIdx) {
  try {
    const ultima = Math.max(1, sheet.getLastColumn());
    const enc = sheet.getRange(1, 1, 1, ultima).getValues()[0];
    const fila = sheet.getRange(rowIdx, 1, 1, ultima).getValues()[0];
    return perfilDeFila_(fila, enc);
  } catch (e) { return "adultos"; }
}

/** La columna PERFIL; con crear, la agrega en la primera columna libre si falta (jamás pisa datos). */
function colPerfil_(sheet, crear) {
  const ultima = Math.max(1, sheet.getLastColumn());
  const col = columnaPorEncabezado_(sheet.getRange(1, 1, 1, ultima).getValues()[0], PERFIL_HEADER);
  if (col || !crear) return col;
  sheet.getRange(1, ultima + 1).setValue(PERFIL_HEADER);
  return ultima + 1;
}

/* 📚 C477, paso 3: lo que cada persona ya recibió por correo, para que el segundo correo de la semana no repita.
   Columna LIBROS (por su encabezado, nace con el primer envío): fichas separadas por coma, hasta LIBROS_TOPE.
   Cada libro deja dos fichas: su _slug (si tiene) y «t:» con su título normalizado. Un libro se reconoce por
   cualquiera de las dos, así que no se repite cuando un libro del catálogo, sin slug, se vuelve edición con
   slug (pasó con «Esencialismo», del catálogo a la edición 111). Empieza vacía: lo de antes se deduce de la
   fecha de alta y de la columna J (elegirLibroSegundo_). */
const LIBROS_HEADER = "LIBROS";
const LIBROS_TOPE = 300;   // dos fichas por libro: unos 150 libros, año y medio a dos por semana

function normalTitulo_(t) {
  return String(t == null ? "" : t).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

/** La ficha principal de un libro: su slug o, si no tiene, «t:» y su título normalizado. */
function fichaLibro_(libro) {
  const s = String((libro && libro._slug) || "").trim();
  if (/^[a-z0-9-]{1,120}$/.test(s)) return s;
  const t = normalTitulo_(libro && libro.titulo);
  return t ? "t:" + t : "";
}

/** Las dos fichas de un libro (las que existan): su slug y la de su título. */
function fichasDeLibro_(libro) {
  const r = [];
  const s = String((libro && libro._slug) || "").trim();
  if (/^[a-z0-9-]{1,120}$/.test(s)) r.push(s);
  const t = normalTitulo_(libro && libro.titulo);
  if (t) r.push("t:" + t);
  return r;
}

function fichasDeTexto_(crudo) {
  return String(crudo == null ? "" : crudo).split(",").map(function (x) { return x.trim(); }).filter(Boolean);
}

/** ¿Alguna ficha del libro está en esa historia (un arreglo de fichas)? */
function libroEnHistoria_(libro, historia) {
  const fichas = fichasDeLibro_(libro);
  for (let i = 0; i < fichas.length; i++) if (historia.indexOf(fichas[i]) !== -1) return true;
  return false;
}

/** Anota un libro enviado en la columna LIBROS de la fila: sus fichas que todavía no estén. col y crudo: si ya se
 *  conocen (el envío del lunes los trae en memoria), se ahorran dos lecturas. Regresa true si quedó anotado (o
 *  ya estaba) y false si no se pudo escribir. Nunca truena. */
function anotarLibroEnviado_(sheet, rowIdx, libro, col, crudo) {
  try {
    const fichas = fichasDeLibro_(libro);
    if (!fichas.length || !sheet || !(rowIdx >= 2)) return false;
    let c = col || 0;
    if (!c) {
      const ultima = Math.max(1, sheet.getLastColumn());
      c = columnaPorEncabezado_(sheet.getRange(1, 1, 1, ultima).getValues()[0], LIBROS_HEADER);
      if (!c) { c = ultima + 1; sheet.getRange(1, c).setValue(LIBROS_HEADER); }
    }
    const actual = fichasDeTexto_(crudo === undefined ? sheet.getRange(rowIdx, c).getValue() : crudo);
    const nuevas = fichas.filter(function (f) { return actual.indexOf(f) === -1; });
    if (!nuevas.length) return true;
    const todas = actual.concat(nuevas);
    while (todas.length > LIBROS_TOPE) todas.shift();
    sheet.getRange(rowIdx, c).setValue(todas.join(","));
    return true;
  } catch (e) { Logger.log("⚠️ No pude anotar el libro enviado: " + e.message); return false; }
}

/** ¿La fila ya recibió este libro? Por la columna J (el último del lunes, como siempre) o por su historia. */
function yaRecibioLibro_(fila, encabezados, libro) {
  const j = String(fila[9] || "").trim().toLowerCase();
  if (j && libro && j === String(libro.titulo || "").trim().toLowerCase()) return true;
  const c = columnaPorEncabezado_(encabezados, LIBROS_HEADER);
  return !!c && libroEnHistoria_(libro, fichasDeTexto_(fila[c - 1]));
}

/* ════════════════════ V18h DELIVERABILITY CONFIG ════════════════════════
 * Estos valores controlan cómo aparece el remitente en el cliente de email.
 *
 * REMITENTE_DISPLAY_NAME:
 *   Nombre que verá el destinatario. Ej: "Triggui · Badir" o solo "Triggui"
 *   IMPORTANTE: NO use "noreply" ni términos genéricos. Gmail los penaliza.
 *
 * REMITENTE_REPLY_TO:
 *   Email al que se responden los mensajes.
 *   FASE 1 (hoy): badir@triggui.com (tu cuenta personal)
 *   FASE 2 (cuando tengas Workspace): hola@triggui.com
 *
 *   Tener un Reply-To real (no noreply) MEJORA significativamente la
 *   deliverability porque Gmail premia emails con canal de respuesta válido.
 * ══════════════════════════════════════════════════════════════════════════ */
const REMITENTE_DISPLAY_NAME = "Triggui";
const REMITENTE_REPLY_TO     = "badir@triggui.com";  // FASE 2: cambiar a hola@triggui.com

/* ════════════════════ V18i UNSUBSCRIBE CONFIG ═══════════════════════════
 *
 * SECRETO DE BAJAS (propiedad del guion «BAJAS_SECRETO»; nunca en el código):
 *   Firma con HMAC-SHA256 los enlaces de baja y de idioma de cada correo, para
 *   que nadie dé de baja ni cambie el idioma de otra persona. Vive en
 *   Configuración del proyecto › Propiedades del guion. Lo crea
 *   crearSecretoBajas() la primera vez, sin mostrarlo. Este archivo está en un
 *   repositorio público: aquí nunca va el valor.
 *
 *   Para rotarlo: borrar la propiedad, correr crearSecretoBajas() y después
 *   probarSecretoBajas(). La aplicación web y el activador leen la propiedad en
 *   cada ejecución: no hace falta publicar otra versión. Los enlaces de los
 *   correos ya enviados dejan de valer: la página de baja lo dice y ofrece mandar
 *   uno nuevo a ese correo (action=nuevo_enlace, con tope).
 *
 * UNSUBSCRIBE_COL:
 *   Columna O (15) — guarda el status del suscriptor.
 *   Valores posibles:
 *     - ""                      → activo (default, fila nueva)
 *     - "UNSUBSCRIBED [fecha]"  → se dio de baja
 *     - "RESUSCRITO [fecha]"    → reactivada tras unsub
 *
 * WEB_APP_URL:
 *   La aplicación web que llaman triggui.com/entendido y /idioma (la misma
 *   implementación de siempre; su versión cambia al publicar). La usa
 *   probarBajasEnVivo(). ⚠️ ACTUALIZAR si se crea otra implementación.
 * ══════════════════════════════════════════════════════════════════════════ */
const BAJAS_PROP         = "BAJAS_SECRETO";  // propiedad del guion con el secreto de bajas
const BAJAS_LARGO_MINIMO = 32;               // si falta o es más corto, se detiene con su nombre
const TOKEN_BAJAS_LARGO  = 32;               // caracteres hex de la firma (128 bits)
const UNSUBSCRIBE_COL    = 15;
// V18l — Cap semanal cuántico-quark
const SENDS_WEEK_COL     = 16;   // Col P (1-based): historial timestamps últimos envíos
const CAP_MAX_GLOBAL     = 2;    // Máximo global (MEMBER cap). FREE/RESUSCRITO/BULK usan 1.
const WEB_APP_URL        = "https://script.google.com/macros/s/AKfycby6OJhLRDItCPo6SonyFeX48mA4OqPEd84evMj_ektG7RT67VOL3CmYpr2QrfcKAKFN0w/exec";

/* ═══════════════════════════ TOKENS ASCII ═══════════════════════════════ */
const TOKEN_OPEN  = "{{H}}";
const TOKEN_CLOSE = "{{/H}}";

/* ═══════════════════════════ URLS PÚBLICAS ══════════════════════════════ */
// 🛒 B417 (14 de noviembre de 2026): los logos blancos de las tiendas, los mismos de la app y de las ediciones.
const URL_LOGO_CASADELIBRO = "https://raw.githubusercontent.com/badirnakid/triggui-app/main/public/tiendas/casadellibro-blanco.png";
const URL_LOGO_GANDHI      = "https://raw.githubusercontent.com/badirnakid/triggui-app/main/public/tiendas/gandhi-blanco.png";
// 🛒 B417: la liga de los botones. Un correo no sabe en qué país se abre: /ir/ manda a la tienda con la misma regla
// de la app y las ediciones (México: Casa del Libro o Gandhi; fuera: Amazon del país del lector).
const URL_IR = "https://app.triggui.com/ir/";

/* ═══════════════════════ CONFIGURACIÓN DE ESTILO ═══════════════════════════
 *
 * V18c NIVEL DIOS CUÁNTICO-QUARK MATEMÁTICO GEOMÉTRICO AXIOMÁTICO:
 *
 * Cambios sobre V18b:
 * 1. UN solo contenedor visual (no 2 anidados)
 * 2. Eyebrow #NNN más prominente arriba del título
 * 3. Layout título+portada con TABLA 2 columnas (no align="right")
 *    → resuelve espacio en blanco entre título y chip en iOS Mail
 * 4. parrafoTop/Bot full width (sin wrap problemático por la portada)
 * 5. Logos proporcionales de las tiendas (B417: Casa del Libro 34px, Gandhi 22px)
 * 6. font-size:0 en <a> para alineación vertical de logos en iOS
 *
 * Espacio matemático para título (iPhone 390px viewport):
 *   cardWidth(520) capped → 390px
 *   paddingCard(5*2):  -10 → 380px
 *   blockPadding(18*2): -36 → 344px (un solo contenedor más generoso)
 *   coverWidth(130) + colGap(16): -146 → 198px para título
 *   → 'autenticidad' (20px serif) ~120px CABE PERFECTO ✓
 * ═══════════════════════════════════════════════════════════════════════════ */
const TRIGGUI_STYLE_CONFIG = {
  name: "Triggui Email · Espejo de la Edición Viva",
  version: "V18d",

  /* Lienzo */
  cardWidth: 520,
  background: "#ffffff",

  /* Defaults */
  defaultPaper:  "#FFFFFF",
  defaultInk:    "#1A1A1A",
  defaultAccent: "#1A1A1A",
  defaultBorder: "#E5E7EB",

  /* Marco — V18d: UN solo contenedor con FONDO BLANCO + border accent */
  cardRadius: 20,
  cardBorderWidth: 1,
  cardPadding: "20px",                  // un poco más generoso

  /* Portada */
  coverWidth: 130,
  coverRadius: 6,
  coverMaxHeight: 200,
  coverShadow: "0 4px 12px rgba(0,0,0,0.08)",

  /* Layout título+portada */
  titlePortadaColGap: 16,

  /* Tipografías */
  serif: "'Noto Serif Display', Georgia, 'Times New Roman', serif",
  sans:  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",

  /* Jerarquía — V18d: párrafos más legibles */
  fontEyebrowLabel:  "600 12px/1.0",
  fontEyebrowNumber: "700 18px/1.0",
  fontTitle:         "700 22px/1.32",   // 20 → 22 (un poco más prominente)
  fontParagraph:     "400 17px/1.6",    // 16/1.55 → 17/1.6 (MÁS LEGIBLE como pediste)
  fontSubtitle:      "700 17px/1.4",    // 16 → 17 (coherente con parrafo)
  fontFooter:        "400 13px/1.5",
  fontButton:        "700 14px/1.0",
  fontButtonDescubre:"700 17px/1.0",    // Descubre/Discover MÁS GRANDE

  /* Letter spacing */
  titleLetterSpacing: "-0.2px",
  paragraphLetterSpacing: "0px",
  subtitleLetterSpacing: "0px",
  eyebrowLetterSpacing: "0.18em",

  /* Colores fijos */
  paragraphColor: "#2A2A2A",
  paragraphColorMuted: "#4A4A4A",
  footerTextColor: "#475569",
  eyebrowLabelColor: "#9CA3AF",
  separatorColor: "#00000012",          // hairline 7% opacity, ligeramente más visible

  /* Spacing */
  spaceAfterEyebrow: "16px",
  spaceAfterTitle: "10px",
  spaceAfterChip: "16px",
  spaceAfterParrafoTop: "22px",
  spaceAfterSeparator: "22px",
  spaceAfterSubtitle: "10px",

  /* Highlight */
  highlightWeight: "700",
  highlightPadding: "3px 8px",
  highlightRadius: 6,
  highlightLetterSpacing: "0.1px",

  /* Author chip */
  authorChipEnabled: true,
  authorChipPadding: "5px 12px",
  authorChipRadius: 14,
  authorChipWeight: "700",
  authorChipLetterSpacing: "0.1px",

  /* Botones V18d — logos finales nivel dios */
  buttonHeight: 54,
  buttonRadius: 14,
  buttonGap: 10,
  // 🛒 B417: la proporción de la app (30:20 en botones de 48 px → 34:22 en estos de 54 px)
  buttonLogoCasaDelLibro: 34,
  buttonLogoGandhi: 22,
  comprarBg:    "#000000",
  comprarInk:   "#FFFFFF",
  descubreBg:   "#1F1F1F",
  descubreInk:  "#FFFFFF",
  gandhiBg:     "#101010",
  gandhiInk:    "#FFFFFF",

  /* Espacio entre tarjeta ES y tarjeta EN */
  espacioEntreVersiones: "24px",

  /* Divisor entre versión ES e EN */
  divisorVersionesText: "English version",

  /* Logo variant */
  logoVariant: "negro",

  /* Footer logo strip */
  logoStripBackground: "#ffffff",
  logoStripBorder: "#EBEBEB",
  logoStripPadding: "20px 16px",

  /* Contraste */
  minContrastAA: 4.5,
  minContrastAAA: 7.0
};

/* ═══════════════════════ BOTONES ESPAÑOL/INGLÉS (B417) ══════════════════
 * Las tres ligas pasan por /ir/ (URL_IR), que elige la tienda cuando el lector abre el botón.
 * ═══════════════════════════════════════════════════════════════════════ */
const URLS_BOTONES = {
  es: { comprarLabel: "Comprar", descubreLabel: "Descubre", explorarLabel: "Explorar", sinLibreria: "Comprar el libro", amazon: "Buscarlo en Amazon" },
  en: { comprarLabel: "Buy the book", descubreLabel: "Discover", explorarLabel: "Explore" }
};

// La liga /ir/ con sus parámetros (los vacíos no van).
function ligaIr(params) {
  const partes = [];
  Object.keys(params).forEach(function (k) {
    const v = params[k];
    if (v !== undefined && v !== null && String(v) !== "") partes.push(k + "=" + encodeURIComponent(String(v)));
  });
  return URL_IR + "?" + partes.join("&");
}

/** ¿Esta fila ya recibe el WhatsApp de los lunes? Su «sí» en la columna WhatsApp, fuera de la prueba (que solo recibe la
 *  bienvenida). Usa las piezas de «Triggui WhatsApp» del mismo proyecto; sin ellas, o sin encabezados, dice que no. */
function yaRecibeWhatsApp_(rowData, encabezados) {
  try {
    if (!rowData || !encabezados || typeof WA_COL_PERMISO === "undefined" || typeof waColumna_ !== "function" || typeof waLeerPermiso_ !== "function") return false;
    if (isRowSubscribedTrial(rowData)) return false;
    const col = waColumna_(encabezados, WA_COL_PERMISO);
    return !!col && !!waLeerPermiso_(rowData[col - 1]).si;
  } catch (e) { return false; }
}

/* ═════════════════ ✉️ LO QUE CAMBIA DE UNA PERSONA A OTRA (22 de diciembre de 2026) ═════════════════
 * Encargo de Badir de las 7:23: la máxima congruencia, y que cada detalle se sienta hecho para quien lo recibe.
 *
 * El correo base (prepararEmailParaEnvio) es el mismo para un perfil y un idioma, con lugares {{…}}. piezasDeFila_ arma lo de
 * cada quien, una sola vez, para todos los envíos: el del lunes (sendToRow), el de uno (enviarTrigguiAUno: bienvenida, jueves,
 * cambio de idioma o de perfil, víspera) y el diagnóstico.
 *
 * El orden es la idea. El lunes, primero la pregunta de la semana, que es lo que Triggui promete en todos lados («Cada lunes, una pregunta»), y ella da el asunto;
 * después, el libro: cerrado, sus puertas y su tarjeta; al final, UNA caja con lo que a esa persona le sirve hoy, Kids, la casa y sus ajustes. En los que salen al
 * momento (la bienvenida, el pago, el regreso) la noticia es el libro: va primero, y la pregunta, después de la tarjeta. Hasta el 28 de diciembre de 2026 la pregunta
 * iba al final también el lunes, en otra letra y sobre blanco: el único lugar de Triggui donde no era lo primero («te falta revisar la congruencia de los correos», Badir, 00:08).
 *   miembro             su Espiral, y «Mi plan» en los ajustes; nunca una venta
 *   Básico              su Espiral, y cómo pasar a Completo contestando el correo (con la liga de pago tendría dos suscripciones)
 *   prueba              cuántos días le quedan y los planes; con siete o menos, ese aviso va antes de la tarjeta
 *   gratis              qué cambia con Completo
 *   la base sin sello   la app, que es gratis; sin venta
 * El último día de la prueba tiene su propio correo (enviarUltimosDias_).
 * La voz es la hoja «La voz de Triggui» del Cerebro (temas/triggui/documentos/2026-12-22_la-voz-de-triggui.md): sin emojis en el
 * correo, sin rayas largas, y el inglés se escribe aquí, no se traduce por partes.
 * ══════════════════════════════════════════════════════════════════════════════════════════════════════ */
const URL_WHATSAPP_TRIGGUI = "https://wa.me/5215532394017";
// El portal de Stripe de Triggui (la configuración «Triggui», 22 de diciembre de 2026): forma de pago, recibos y cancelación.
const URL_MI_PLAN = "https://billing.stripe.com/p/login/fZueVf0Jg5UgeCQ8n324000";

/** Una página del sitio, en el idioma y el perfil de quien lee, con su marca. */
function ligaSitio_(kids, en, campana, ancla) {
  return "https://triggui.com/" + (en ? "en/" : "") + (kids ? "kids" : "") +
    "?utm_source=triggui&utm_medium=email&utm_campaign=" + campana + (ancla ? "#" + ancla : "");
}

/** Un color del libro, oscurecido lo justo para leerse sobre «fondo» (contraste 4.5). Sin color, la tinta de la casa. */
function tintaLegible_(hex, fondo) {
  const f = /^#[0-9a-fA-F]{6}$/.test(String(fondo || "")) ? fondo : "#FFFFFF";
  let c = String(hex || "").trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(c)) return "#1A1A1A";
  for (let i = 0; i < 30 && _contrast(c, f) < 4.5; i++) c = mixHex(c, "#000000", 0.92);
  return _contrast(c, f) >= 4.5 ? c : "#1A1A1A";
}

/** Cambia cada {{LUGAR}} por su pieza; el que no conoce lo deja (la red de seguridad del envío lo quita). */
function ponerPiezas_(texto, piezas) {
  return String(texto || "").replace(/\{\{([A-Z_]+)\}\}/g, function (todo, k) { return Object.prototype.hasOwnProperty.call(piezas, k) ? piezas[k] : todo; });
}

/** La línea que sigue al saludo: qué es este correo, con las mismas palabras que WhatsApp y el sitio.
 *  motivo: "" (el de la semana) · «segundo» · «alta» · «pago» · «regreso» · «cambio» (de perfil) · «idioma». */
function lineaDeSaludo_(motivo, fila, kids, en, conPregunta) {
  if (conPregunta) return en ? "First, the question of the week." : "Primero, la pregunta de la semana.";   // el lunes; al libro lo presenta yEsteEs_
  const dos = !fila || getCapSemanal(fila) !== 1;   // Completo, Anual y la prueba: dos a la semana; Básico, uno
  const semana = kids ? (en ? "Here's this week's story." : "Este es el cuento de esta semana.") : (en ? "Here's your book of the week." : "Este es tu libro de esta semana.");
  const primero = kids ? (en ? "This is the first story to read together." : "Este es el primer cuento para leer juntos.") : (en ? "This is your first book." : "Este es tu primer libro.");
  const gusto = en ? "Good to have you here. " : "Qué gusto tenerte aquí. ";
  if (motivo === "segundo") return kids ? (en ? "Here's the second story of the week." : "Este es el segundo cuento de la semana.") : (en ? "Here's your second book of the week." : "Este es tu segundo libro de la semana.");
  if (motivo === "alta") return gusto + primero + (en ? " For 28 days you get two a week, Monday and Thursday, free." : " Durante 28 días te llegan dos a la semana, lunes y jueves, gratis.");
  if (motivo === "pago") return gusto + primero + (dos ? (en ? " From now on you get two a week, Monday and Thursday." : " Desde ahora te llegan dos a la semana, lunes y jueves.")
    : (en ? " From now on you get one every Monday." : " Desde ahora te llega uno cada lunes."));
  if (motivo === "regreso") return (en ? "Good to have you back. " : "Qué gusto que vuelvas. ") + semana;
  if (motivo === "cambio") return kids ? (en ? "Done: from today you get Triggui Kids. " : "Listo: desde hoy te llega Triggui Kids. ") + semana
    : (en ? "Done: from today you get books for you. Here's the one for this week." : "Listo: desde hoy te llegan libros para ti. Este es el de esta semana.");
  if (motivo === "idioma") return (en ? "Done: from today Triggui comes to you in English. " : "Listo: desde hoy Triggui te llega en español. ") + semana;
  return semana;
}

/** Entre la pregunta y el libro cerrado, el lunes. */
function yEsteEs_(kids, en) { return kids ? (en ? "And here's this week's story." : "Y este es el cuento de esta semana.") : (en ? "And here's your book of the week." : "Y este es tu libro de esta semana."); }

/** El saludo. El de la semana cambia cada vez; en los momentos especiales (alta, pago, regreso, cambio) es uno solo y sencillo. Si enseguida va la pregunta de la
 *  semana, el saludo no pregunta: «¿cómo estás?» y «¿Cómo llegas hoy?» serían la misma, dos veces. */
function saludoDe_(nombre, motivo, en, conPregunta) {
  if (!motivo || motivo === "segundo") return generarSaludoTexto(nombre, conPregunta);
  return en ? (nombre ? "Hi " + nombre + "," : "Hi,") : (nombre ? "Hola, " + nombre + ":" : "Hola:");
}

function saludoHTML_(saludo, nombre, linea) {
  const c = TRIGGUI_STYLE_CONFIG;
  let s = _esc(saludo);
  if (nombre) s = s.replace(_esc(nombre), '<strong style="color:#1A1A1A;">' + _esc(nombre) + "</strong>");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${c.background};">
    <tr><td align="center" style="padding:20px 12px 0 12px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${c.cardWidth}px;">
        <tr><td style="font-family:${c.sans};font-size:16px;line-height:1.55;color:#4A4A4A;padding:0 0 10px 0;">${s}<br>${_esc(linea)}</td></tr>
      </table>
    </td></tr>
  </table>`;
}

/** Una línea de Triggui entre dos cajas, igual que la del saludo. */
function lineaHTML_(t) {
  const c = TRIGGUI_STYLE_CONFIG;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:12px 12px 2px 12px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${c.cardWidth}px;">
        <tr><td style="font-family:${c.sans};font-size:16px;line-height:1.55;color:#4A4A4A;padding:0;">${_esc(t)}</td></tr>
      </table>
    </td></tr>
  </table>`;
}

/** El aviso de la prueba, antes de la tarjeta: solo de siete a dos días. El último día lo dice su propio correo. */
function avisoDePrueba_(fila, kids, en) {
  if (!fila || !isRowSubscribedTrial(fila)) return null;
  const dias = trialDiasRestantes(fila);
  if (dias < 2 || dias > 7) return null;
  return {
    titulo: en ? "You have " + dias + " free days left" : "Te quedan " + dias + " días gratis",
    texto: kids ? (en ? "To keep two stories a week coming:" : "Para que sigan llegando dos cuentos a la semana:")
      : (en ? "To keep your two books a week coming:" : "Para que sigan llegando tus dos libros a la semana:"),
    botones: [{ t: en ? "Stay with Complete · $149 MXN a month" : "Seguir con Completo · $149 al mes", u: ligaPago_(STRIPE_LINK_PREMIUM_149, true) }],
    nota: { antes: en ? "or with Basic, one a week: " : "o con Básico, uno a la semana: ", t: en ? "$129 MXN a month" : "$129 al mes", u: ligaPago_(STRIPE_LINK_BASICO_129, true) }
  };
}

/** Lo que a esta persona le sirve hoy, después de la tarjeta y en una sola caja: { titulo, texto, botones: [{ t, u }], nota } o null. */
function cajaDeFila_(fila, enc, kids, en) {
  if (!fila || isRowUnsubscribed(fila) || isRowSubscribedExpired(fila)) return null;

  if (isRowSubscribedMember(fila)) {
    const caja = kids
      ? { titulo: en ? "Your family's Spiral" : "La Espiral de tu familia", texto: en ? "The stories your kids loved most stay there." : "Ahí se quedan los cuentos que más les gustaron.",
          botones: [{ t: en ? "Open our Spiral" : "Entrar a nuestra Espiral", u: ESPIRAL_URL_KIDS + "?utm_source=triggui&utm_medium=email&utm_campaign=kids_espiral_miembro" }] }
      : { titulo: en ? "Your Spiral" : "Tu Espiral", texto: en ? "The books that lifted your mood stay there." : "Ahí se quedan los libros que mejoraron tu ánimo.",
          botones: [{ t: en ? "Open my Spiral" : "Entrar a mi Espiral", u: ESPIRAL_URL + "?utm_source=triggui&utm_medium=email&utm_campaign=lunes_espiral_miembro" }] };
    if (isRowSubscribedMember129(fila)) {
      caja.nota = { antes: en ? "Want Thursday's too and, every Monday on WhatsApp, one for how you show up? Reply to this email and we'll move you to Complete."
        : "¿Quieres también el del jueves y, cada lunes por WhatsApp, uno para cómo " + (kids ? "llegan" : "llegas") + "? Contesta este correo y te pasamos a Completo." };
    }
    return caja;
  }

  if (isRowBulkLegacy(fila)) {
    return kids
      ? { titulo: en ? "Triggui Kids is free in the app" : "Triggui Kids es gratis en la app", texto: en ? "The question of the week waits for you there, to ask out loud: one tap and a story finds you." : "Ahí los espera la pregunta de la semana, para hacerla en voz alta: un toque y los encuentra un cuento.",
          botones: [{ t: en ? "Open Triggui Kids" : "Abrir Triggui Kids", u: "https://app.triggui.com/kids/?utm_source=triggui&utm_medium=email&utm_campaign=base_kids" }] }
      : { titulo: en ? "The Triggui app is free" : "La app de Triggui es gratis", texto: en ? "The question of the week waits for you there: one tap and a book finds you." : "Ahí te espera la pregunta de la semana: un toque y te encuentra un libro.",
          botones: [{ t: "iPhone", u: URL_APP_IOS }, { t: "Android", u: URL_APP_ANDROID }] };
  }

  if (isRowSubscribedTrial(fila)) {
    const dias = trialDiasRestantes(fila);
    if (dias <= 7) return null;   // de 7 a 2 va el aviso de arriba; el último día, su propio correo
    return { titulo: en ? dias + " free days left" : "Te quedan " + dias + " días gratis",
      texto: kids ? (en ? "Two stories a week, Monday and Thursday. If you stay, the ones your kids love most are kept in your family's Spiral."
          : "Dos cuentos a la semana, lunes y jueves. Si te quedas, los que más les gusten se guardan en la Espiral de tu familia.")
        : (en ? "Two books a week, Monday and Thursday. If you stay, the ones that lift your mood are kept in your Spiral."
          : "Dos libros a la semana, lunes y jueves. Si te quedas, los que mejoren tu ánimo se guardan en tu Espiral."),
      botones: [{ t: en ? "See the plans" : "Ver los planes", u: ligaSitio_(kids, en, "prueba", "planes") }] };
  }

  // Gratis, uno a la semana (SUBSCRIBED_FREE y RESUSCRITO, los de antes de la prueba).
  const conWa = yaRecibeWhatsApp_(fila, enc);
  return { titulo: en ? "How about two a week?" : "¿Y si te llegan dos a la semana?",
    texto: en
      ? "With Complete you get another " + (kids ? "story" : "book") + " every Thursday" + (conWa ? "" : " and, every Monday on WhatsApp, one for how you show up") + ". " +
        (kids ? "And your family's Spiral keeps the ones your kids love most." : "And your Spiral keeps the ones that lift your mood.")
      : "Con Completo te llega otro " + (kids ? "cuento" : "libro") + " cada jueves" + (conWa ? "" : " y, cada lunes por WhatsApp, uno para cómo " + (kids ? "llegan" : "llegas")) + ". " +
        (kids ? "Y la Espiral de tu familia guarda los que más les gusten." : "Y tu Espiral guarda los que mejoren tu ánimo."),
    botones: [{ t: en ? "I want Complete · $149 MXN a month" : "Quiero Completo · $149 al mes", u: ligaPago_(STRIPE_LINK_PREMIUM_149, true) }] };
}

/* ═════════════════ 🚪 LA PREGUNTA DE LA SEMANA, EN EL CORREO DEL LUNES (C1036, 26 de diciembre de 2026) ═════════════════
 * «adaptar la app a esta nueva dinámica… whatsapp, correos, redes» (Badir, 25 de diciembre, 23:26 y 23:48): la misma pregunta que esa semana está en la
 * app, en WhatsApp, en triggui.com y en las redes (puertas.json; «Triggui Puertas» la lee). El lunes es lo primero, y su asunto; cada color abre la app ya contestada,
 * con un libro para quien lo tocó. Se ve como en la app y en la imagen del WhatsApp: adultos, los tres colores sobre negro; Kids, en su hoja blanca con orilla negra. Va en el del lunes y en los que salen al momento (la bienvenida, el pago, el regreso y el cambio de perfil o de idioma): quien llega de triggui.com ve lo mismo
 * que acaba de tocar ahí. El segundo de la semana, el jueves, no la repite. Para adultos y para Kids, en español y en inglés; a quien ya le llega por WhatsApp no se la repite. En Kids
 * la pregunta es la de los niños, para hacerla en voz alta, con sus colores planos, y cada bloque abre Triggui Kids con su cuento. Las dos muestras que le llegan a Badir
 * el domingo en la noche (correrVispera_) la llevan también, con la del lunes que viene: así las ve antes de que salgan.
 * Si no se puede leer, o si el calendario todavía no empieza, el correo sale como siempre. */
const URL_PREGUNTA = "https://app.triggui.com/";
let PREGUNTA_LEIDA = null;   // una sola lectura por corrida y semana, para adultos y Kids en los dos idiomas
function preguntaDeLaSemana_(fecha, en, kids) {
  const semana = typeof puLunes_ === "function" ? puLunes_(fecha) : "", cual = (kids ? "kids_" : "") + (en ? "en" : "es");
  if (PREGUNTA_LEIDA && PREGUNTA_LEIDA.semana === semana) return PREGUNTA_LEIDA[cual] || null;
  PREGUNTA_LEIDA = { semana: semana };
  try {
    const datos = semana && typeof puDatos_ === "function" && typeof puDeLaSemana_ === "function" ? puDatos_() : null;
    const clave = datos ? puDeLaSemana_(datos, fecha) : "", p = clave ? datos.puertas[clave] : null;
    const pon = function (nombre, x, tonos, esEn, esKids) {
      if (x && x.pregunta && Array.isArray(x.toques) && x.toques.length === 3 && Array.isArray(tonos) && tonos.length === 3)
        PREGUNTA_LEIDA[nombre] = { clave: clave, en: esEn, kids: esKids, pregunta: x.pregunta, acento: x.acento || "", toques: x.toques, tonos: tonos };
    };
    if (p) {
      const k = p.kids || {};
      pon("es", p, p.tonos, false, false); pon("en", p.en, p.tonos, true, false);
      pon("kids_es", k, k.tonos, false, true); pon("kids_en", k.en, k.tonos, true, true);
    }
  } catch (e) { Logger.log("⚠️ La pregunta de la semana no salió en el correo: " + e.message); }
  return PREGUNTA_LEIDA[cual] || null;
}
function preguntaDeFila_(op, kids, en) {
  if (op.pregunta) return preguntaDeLaSemana_(op.pregunta, en, kids);   // la muestra del domingo: la del día siguiente
  return op.motivo === "segundo" || !op.fila || yaRecibeWhatsApp_(op.fila, op.enc || []) ? null : preguntaDeLaSemana_(new Date(), en, kids);
}
function preguntaToca_(p) {
  if (p.kids) return p.en ? "Ask it out loud. Tap one and see which story finds you." : "Pregúntalo en voz alta. Toquen uno y miren qué cuento los encuentra.";
  return p.en ? "Tap one and see which book finds you." : "Toca uno y mira qué libro te encuentra.";
}
/** En inglés, la liga le pide a la app que abra en inglés, aunque el teléfono esté en español. En Kids, abre Triggui Kids. */
function ligaPregunta_(p, n) { return URL_PREGUNTA + (p.kids ? "kids/" : "") + "?pregunta=" + p.clave + "&toque=" + n + (p.en ? "&lang=en" : "") + "&utm_source=triggui&utm_medium=email&utm_campaign=lunes_pregunta" + (p.kids ? "_kids" : ""); }
/** La palabra va dibujada en la imagen: cada idioma tiene las suyas, y Kids también. */
function imagenPregunta_(p, n) { return URL_PREGUNTA + "lunes/b/" + (p.kids ? "kids/" : "negro/") + (p.en ? "en/" : "") + p.clave + "-" + n + ".jpg"; }
/** La vista previa, junto al asunto: las tres respuestas. «Con cansancio, con mil cosas o con ganas: toca uno y mira qué libro te encuentra.» */
function preguntaVista_(p) {
  const t = p.toques, baja = function (x) { return x.charAt(0).toLowerCase() + x.slice(1); }, sigue = preguntaToca_(p).replace(/^[^.]*\. (?=\S)/, "");
  return t[0] + ", " + baja(t[1]) + (p.en ? " or " : /^h?o/i.test(t[2]) ? " u " : " o ") + baja(t[2]) + ": " + baja(sigue);
}
/** La pregunta con su palabra acentuada, como en la app: en adultos, del color claro del tercer bloque; en Kids, marcada con plumón amarillo. */
function preguntaConAcento_(p) {
  const i = p.acento ? p.pregunta.indexOf(p.acento) : -1;
  if (i < 0) return _esc(p.pregunta);
  const estilo = p.kids ? `background-image:linear-gradient(${KIDS_AMARILLO},${KIDS_AMARILLO});background-position:0 82%;background-size:100% 36%;background-repeat:no-repeat;` : `color:${p.tonos[2][0]};`;
  return _esc(p.pregunta.slice(0, i)) + `<span style="${estilo}">${_esc(p.acento)}</span>` + _esc(p.pregunta.slice(i + p.acento.length));
}
/** Los tres bloques, con la proporción de siempre (triggui-app, scripts/puertas/bloques.mjs): el ancho de cada uno, 31.44 %, y el aire entre ellos, 2.84 %, salen del
 *  número áureo, igual que la esquina (23.6 % del ancho). Las esquinas también vienen pintadas en la imagen, del color de su caja: negro en adultos, blanco en Kids.
 *  La caja mide y se escribe igual que la del libro cerrado (puAbre_, «Triggui Puertas»): juntas son los dos pasos del lunes. */
function preguntaHTML_(p) {
  if (!p) return "";
  const c = TRIGGUI_STYLE_CONFIG;
  const bloque = function (t, i) {
    const claro = p.tonos[i][0], fondo = p.tonos[i][1], tinta = p.tonos[i][2];
    return `<td width="31.44%" valign="top" style="width:31.44%;padding:0;"><a href="${_esc(ligaPregunta_(p, i + 1))}" target="_blank" style="display:block;color:${tinta};text-decoration:none;"><img src="${imagenPregunta_(p, i + 1)}" width="163" border="0" alt="${_esc(t)}" style="display:block;width:100%;height:auto;border:0;border-radius:23.6068% / 14.5898%;background-color:${fondo};${p.kids ? "" : `background-image:linear-gradient(158deg,${claro},${fondo} 66%);`}color:${tinta};font-family:${c.sans};font-size:15px;line-height:1.6;font-weight:600;text-align:center;"></a></td>`;
  };
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:8px 12px 13px 12px;">
      ${cajaDeTriggui_(preguntaConAcento_(p), preguntaToca_(p), `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
            <tr>${p.toques.map(bloque).join('<td width="2.84%" style="width:2.84%;padding:0;font-size:0;line-height:0;">&nbsp;</td>')}</tr>
          </table>`, p.kids)}
    </td></tr>
  </table>`;
}
function preguntaPlano_(p) {
  if (!p) return "";
  return "\n\n" + p.pregunta + "\n" + preguntaToca_(p) + "\n" + p.toques.map(function (t, i) { return t + ": " + ligaPregunta_(p, i + 1); }).join("\n") + "\n";
}

/** En el correo de adultos, una sola frase para quien tiene niños en casa. */
function lineaKids_(kids, en) {
  return kids ? null : { antes: en ? "Kids at home? A story that opens a book, to read aloud: " : "¿Hay niños en casa? Un cuento que abre un libro, para leer en voz alta: ",
    t: "Triggui Kids", u: ligaSitio_(true, en, "lunes_kids", "") };
}

/** Los ajustes de esta persona, en un renglón al final del correo: su idioma, su perfil (con PERFIL_ACTIVO), su plan (a quien
 *  paga) y dejar de recibirlo. Cada liga va firmada para ella. */
function ajustesDeFila_(fila, correo, kids, en) {
  if (!correo) return [];
  const a = [{ t: en ? "Leer en español" : "Read in English", u: generarUrlLang(correo, en ? "es" : "en") }];
  if (perfilActivo_()) a.push({ t: kids ? (en ? "Switch to adults" : "Cambiar a adultos") : (en ? "Switch to Kids" : "Cambiar a Kids"),
    u: generarUrlPerfil_(correo, kids ? "adultos" : "kids", en ? "en" : "es") });
  if (fila && isRowSubscribedMember(fila)) a.push({ t: en ? "My plan" : "Mi plan", u: URL_MI_PLAN + "?prefilled_email=" + encodeURIComponent(correo) });
  a.push({ t: en ? "Stop these emails" : "Dejar de recibir estos correos", u: generarUrlUnsub(correo, { en: en, miembro: !!fila && isRowSubscribedMember(fila) }) });
  return a;
}

/** El botón que lleva a algún lado (un plan, la Espiral, la app): el mismo en todos los correos. Adultos, del color del libro; Kids, amarillo con orilla negra, como en su app. */
function botonHTML_(t, u, tinta, kids) {
  const c = TRIGGUI_STYLE_CONFIG;
  return `<a href="${_esc(u)}" target="_blank" style="display:inline-block;margin:0 4px 6px 4px;padding:${kids ? "10px 20px" : "12px 22px"};background:${kids ? KIDS_AMARILLO : tinta};color:${kids ? "#000000" : "#FFFFFF"};${kids ? "border:2px solid #000000;" : ""}font-family:${c.sans};font-size:14px;line-height:1.25;font-weight:600;text-decoration:none;border-radius:999px;mso-padding-alt:0;"><!--[if mso]><i style="letter-spacing:22px;mso-font-width:-100%;mso-text-raise:20pt">&nbsp;</i><![endif]--><span style="mso-text-raise:10pt;">${_esc(t)}</span><!--[if mso]><i style="letter-spacing:22px;mso-font-width:-100%">&nbsp;</i><![endif]--></a>`;
}
const KIDS_AMARILLO = "#FFD60A";

/** Una caja: título, una frase, sus botones y, si trae, una nota. Con «destacada», el fondo toma el color del libro. Habla Triggui: va en su letra; Georgia es la del autor, en la tarjeta. */
function cajaHTML_(k, acento, destacada, kids) {
  if (!k) return "";
  const c = TRIGGUI_STYLE_CONFIG;
  const fondo = destacada && /^#[0-9a-fA-F]{6}$/.test(String(acento || "")) ? mixHex(acento, "#FFFFFF", 0.09) : "#F7F7F8";
  const tinta = tintaLegible_(acento, "#FFFFFF"), enlace = tintaLegible_(acento, fondo);
  const boton = function (b) { return botonHTML_(b.t, b.u, tinta, kids); };
  const nota = k.nota ? `<div style="font-family:${c.sans};font-size:13px;line-height:1.5;color:#5B6070;margin:8px 0 0 0;mso-line-height-rule:exactly;">${_esc(k.nota.antes)}` +
    (k.nota.u ? `<a href="${_esc(k.nota.u)}" style="color:${enlace};text-decoration:underline;">${_esc(k.nota.t)}</a>` : "") + "</div>" : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:14px 12px 10px 12px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${c.cardWidth}px;">
        <tr><td bgcolor="${fondo}" style="text-align:center;background:${fondo};border-radius:16px;padding:20px 18px 16px 18px;">
          <div style="font-family:${c.sans};font-size:18px;line-height:1.35;font-weight:600;letter-spacing:-0.2px;color:#1A1A1A;margin:0 0 6px 0;mso-line-height-rule:exactly;">${_esc(k.titulo)}</div>
          <div style="font-family:${c.sans};font-size:15px;line-height:1.5;color:#4A4A4A;margin:0 0 14px 0;text-wrap:balance;mso-line-height-rule:exactly;">${_esc(k.texto)}</div>
          <div style="font-size:0;line-height:1;">${k.botones.map(boton).join("")}</div>${nota}
        </td></tr>
      </table>
    </td></tr>
  </table>`;
}

function cajaPlano_(k) {
  if (!k) return "";
  return "\n\n" + k.titulo + "\n" + k.texto + "\n" + k.botones.map(function (b) { return b.t + ": " + b.u; }).join("\n") +
    (k.nota ? "\n" + k.nota.antes + (k.nota.u ? k.nota.t + "\n" + k.nota.u : "") : "") + "\n";
}

function lineaKidsHTML_(l, acento) {
  if (!l) return "";
  const c = TRIGGUI_STYLE_CONFIG;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:10px 28px 6px 28px;">
      <div style="max-width:${c.cardWidth - 60}px;margin:0 auto;font-family:${c.sans};font-size:14px;line-height:1.6;color:#5B6070;mso-line-height-rule:exactly;">${_esc(l.antes)}<a href="${_esc(l.u)}" target="_blank" style="color:${tintaLegible_(acento, "#FFFFFF")};font-weight:600;text-decoration:underline;white-space:nowrap;">${_esc(l.t)}</a></div>
    </td></tr>
  </table>`;
}

function ajustesHTML_(ajustes) {
  if (!ajustes.length) return "";
  const ligas = ajustes.map(function (a) { return `<a href="${_esc(a.u)}" style="color:#5B6070;text-decoration:underline;white-space:nowrap;">${_esc(a.t)}</a>`; });
  const salida = ligas.pop();   // dejar de recibirlos, en su propio renglón
  return ligas.join(" &nbsp;·&nbsp; ") + (ligas.length ? "<br>" : "") + salida;
}

/** Todas las piezas de una persona: { asunto, html: { LUGAR: … }, plano: { LUGAR: … } }. Usa el idioma, el perfil y el correo del envío.
 *  op: { fila, enc, correo, nombre, libro, vista, motivo, pregunta }; vista: la vista previa del correo base, para cuando no la da la pregunta; fila null: la víspera o un ensayo, sin caja ni aviso; pregunta: la fecha de la que toca, para la muestra del domingo. */
function piezasDeFila_(op) {
  const en = IDIOMA_ENVIO_ACTUAL === "en", kids = PERFIL_ENVIO_ACTUAL === "kids";
  const fila = op.fila || null, correo = String(op.correo || ""), nombre = op.nombre || "", libro = op.libro || {};
  const acento = (libro.tarjeta && libro.tarjeta.style && libro.tarjeta.style.accent) || "";
  const pregunta = preguntaDeFila_(op, kids, en), arriba = !!pregunta && !op.motivo;   // el lunes, la pregunta es lo primero
  const saludo = saludoDe_(nombre, op.motivo || "", en, arriba), linea = lineaDeSaludo_(op.motivo || "", fila, kids, en, arriba);
  const semilla = semillaMedios_(correo, libro);
  const aviso = avisoDePrueba_(fila, kids, en), caja = aviso ? null : cajaDeFila_(fila, op.enc || [], kids, en);
  const lk = lineaKids_(kids, en), ajustes = ajustesDeFila_(fila, correo, kids, en);
  let abre = { html: "", plano: "" };   // C1059: su libro, cerrado, y dónde abrirlo («Triggui Puertas»). Si algo falla, el correo sale como siempre
  try { if (typeof puAbre_ === "function") abre = puAbre_(libro, kids, en); } catch (e) { Logger.log("⚠️ El libro cerrado no salió en el correo: " + e.message); }
  return {
    asunto: arriba ? pregunta.pregunta : "",   // «¿Cómo llegas hoy?»; vacío: el del libro
    html: {
      VISTA: _esc(arriba ? preguntaVista_(pregunta) : op.vista || ""), SALUDO: saludoHTML_(saludo, nombre, linea), PRIMERO: arriba ? preguntaHTML_(pregunta) + lineaHTML_(yEsteEs_(kids, en)) : "", PUERTAS: abre.html + generarMediosTopHTML(libro, TRIGGUI_STYLE_CONFIG.cardWidth, IDIOMA_ENVIO_ACTUAL, semilla),
      AVISO: cajaHTML_(aviso, acento, true, kids), PREGUNTA: arriba ? "" : preguntaHTML_(pregunta), CAJA: cajaHTML_(caja, acento, false, kids), KIDS: lineaKidsHTML_(lk, acento), AJUSTES: ajustesHTML_(ajustes)
    },
    plano: {   // Gmail saca la vista previa de su lista del texto plano, no de la línea escondida del HTML (visto el 28 de diciembre de 2026): por eso va también aquí, primero
      VISTA: (arriba ? preguntaVista_(pregunta) : op.vista || "").replace(/(\S)$/, "$1\n\n"), SALUDO: saludo + "\n" + linea + "\n", PRIMERO: arriba ? preguntaPlano_(pregunta).replace(/^\n/, "") + "\n" + yEsteEs_(kids, en) + "\n" : "", PUERTAS: abre.plano + generarMediosTopPlain(libro, IDIOMA_ENVIO_ACTUAL, semilla),
      AVISO: aviso ? cajaPlano_(aviso).replace(/^\n+/, "") + "\n" : "", PREGUNTA: arriba ? "" : preguntaPlano_(pregunta), CAJA: cajaPlano_(caja), KIDS: lk ? "\n\n" + lk.antes + lk.t + "\n" + lk.u : "",
      AJUSTES: ajustes.map(function (a) { return a.t + ": " + a.u; }).join("\n")
    }
  };
}

// ═════════════════════════════════════════════════════════════════
// 🌀 C843 · LA ESPIRAL DE CADA MIEMBRO (13 de diciembre de 2026, «ok si… nivel dios», Badir, 14:17)
// Quien paga (el Completo de $149, el Anual o el de $129; en adultos o en Kids) tiene su Espiral, y su clave de miembro
// le llega sola: al pagar, en «Ya eres miembro», con su liga mágica (#k=). La bóveda (espiral-script/boveda.js) la busca
// tal cual, sin mayúsculas cambiadas, en la columna «espiral_clave» de esta hoja.
//   · Una clave que ya existe jamás se cambia; una que empieza con «off:» está pausada a mano y jamás se toca.
//   · A los miembros que aún no la tienen: espiralClavesEnsayo() (cuenta y le manda a Badir las muestras; no toca la hoja
//     ni escribe a nadie más) y espiralClavesEnviar() (de verdad, con el go de Badir).
//   · Quien la perdió la pide desde la puerta de la Espiral (doPost, action=espiral_reenviar): le llega a su correo,
//     solo si es miembro; la respuesta es siempre la misma, para no revelar quién es miembro.
// ═════════════════════════════════════════════════════════════════
const ESPIRAL_CLAVE_HEADER = "espiral_clave";
const ESPIRAL_ALFABETO = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";   // 32 signos, sin 0/O ni 1/I: 5 bits exactos por signo
const ESPIRAL_LARGO = 10;                                        // 50 bits al azar
const ESPIRAL_URL = "https://app.triggui.com/espiral/";                 // adultos: la hélice de sus ediciones (y su cuarto de guardados)
const ESPIRAL_URL_KIDS = "https://app.triggui.com/mi/";                 // Kids: los guardados de la familia (la hélice es de las ediciones de adultos)
const ESPIRAL_REENVIO_ESPERA_S = 600;                            // una clave por correo cada 10 minutos
const ESPIRAL_REENVIO_TOPE_HORA = 30;                            // y no más de 30 por hora en total

/** La columna «espiral_clave» (1-based), escrita exactamente como la busca la bóveda. Con crear, si falta, nace en la
 *  primera columna libre (jamás pisa datos). Sin crear y sin columna: 0. */
function espiralColumna_(sheet, encabezados, crear) {
  const enc = encabezados || [];
  for (let j = 0; j < enc.length; j++) if (String(enc[j] == null ? "" : enc[j]).trim() === ESPIRAL_CLAVE_HEADER) return j + 1;
  if (!crear) return 0;
  const nueva = Math.max(enc.length, sheet.getLastColumn()) + 1;
  sheet.getRange(1, nueva).setValue(ESPIRAL_CLAVE_HEADER);
  return nueva;
}

/** Una clave nueva: 10 signos del alfabeto, con 50 bits de SHA-256 sobre dos UUID v4 (el azar seguro de Apps Script). */
function espiralClaveNueva_() {
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    Utilities.getUuid() + "·" + Utilities.getUuid() + "·" + Date.now(), Utilities.Charset.UTF_8);
  let acumulado = 0, bits = 0, i = 0, out = "";
  while (out.length < ESPIRAL_LARGO) {
    acumulado = ((acumulado << 8) | (d[i++] & 0xff)) & 0xffff;   // 16 bits bastan: nunca quedan más de 12 pendientes
    bits += 8;
    while (bits >= 5 && out.length < ESPIRAL_LARGO) { bits -= 5; out += ESPIRAL_ALFABETO.charAt((acumulado >> bits) & 31); }
  }
  return out;
}

/** El estado de una celda de clave: { clave, pausada }. */
function espiralLeerCelda_(valor) {
  const v = String(valor == null ? "" : valor).trim();
  if (v.indexOf("off:") === 0) return { clave: "", pausada: true };
  return { clave: v, pausada: false };
}

/** Le asegura su clave a la fila (1-based): la que ya tiene, o una nueva y única. Escribe la celda como texto (una clave
 *  de puros números no se vuelve número). Con «correo», antes de escribir confirma que la fila sigue siendo de ese correo
 *  (el envío semanal borra filas repetidas y las demás se recorren); si ya no, no toca nada y devuelve movida: true.
 *  Devuelve { clave, nueva, pausada, col, movida }. */
function espiralAsegurarClave_(sheet, fila, correo) {
  if (correo) {
    const actual = parseEmailsFromCell(sheet.getRange(fila, 3).getValue()).map(function (e) { return String(e).toLowerCase(); });
    if (actual.indexOf(String(correo).trim().toLowerCase()) === -1) return { clave: "", nueva: false, pausada: false, col: 0, movida: true };
  }
  const ultima = Math.max(1, sheet.getLastColumn());
  const enc = sheet.getRange(1, 1, 1, ultima).getValues()[0];
  const col = espiralColumna_(sheet, enc, true);
  const celda = espiralLeerCelda_(sheet.getRange(fila, col).getValue());
  if (celda.pausada) return { clave: "", nueva: false, pausada: true, col: col, movida: false };
  if (celda.clave) return { clave: celda.clave, nueva: false, pausada: false, col: col, movida: false };
  const usadas = {};
  const n = sheet.getLastRow();
  if (n >= 2) sheet.getRange(2, col, n - 1, 1).getValues().forEach(function (r) {
    const v = String(r[0] == null ? "" : r[0]).trim().replace(/^off:/, "").toUpperCase();   // sin distinguir mayúsculas:
    if (v) usadas[v] = true;                                                                // la puerta también prueba así
  });
  let clave = espiralClaveNueva_();
  for (let k = 0; k < 8 && usadas[clave]; k++) clave = espiralClaveNueva_();
  if (usadas[clave]) throw new Error("Espiral: no pude generar una clave única");
  const r = sheet.getRange(fila, col);
  try { r.setNumberFormat("@"); } catch (e) {}
  r.setValue(clave);
  return { clave: clave, nueva: true, pausada: false, col: col, movida: false };
}

/** ¿La fila es de un miembro al que se le escribe? (de $149, Anual o $129; sin baja del correo) */
function espiralEsMiembro_(rowData) {
  return !!rowData && isRowSubscribedMember(rowData) && !isRowUnsubscribed(rowData);
}

/** El correo de la Espiral, en texto y en HTML, en el idioma de la fila y con las palabras de su perfil.
 *  op: { nombre, lang: "es"|"en", kids, clave, pausada, motivo: "alta"|"clave", muestra }
 *    alta  → «Ya eres miembro» (al pagar): la suscripción activa y, si hay clave, la Espiral con su liga y su clave.
 *    clave → la Espiral y su clave, para quien ya era miembro (sin clave aún, la que se pidió de nuevo o al renovar). */
function espiralCorreo_(op) {
  const n = sanitizarNombre(op.nombre || "");
  const en = op.lang === "en";
  const kids = !!op.kids;
  const clave = op.pausada ? "" : String(op.clave || "");
  // En las muestras del ensayo la liga no lleva la clave de ejemplo: abrirla le cambiaría a Badir la suya en ese teléfono.
  const liga = clave ? (kids ? ESPIRAL_URL_KIDS : ESPIRAL_URL) + (op.muestra ? "" : "#k=" + encodeURIComponent(clave)) : "";
  const alta = op.motivo === "alta";
  const T = en ? {
    asunto: alta ? "You're a Triggui member" : (kids ? "Your family's Triggui Spiral: your member key" : "Your Triggui Spiral: your member key"),
    hola: n ? "Hi " + n + "," : "Hi,",
    activa: kids ? "Your Triggui subscription is active: Triggui Kids stories arrive every week." : "Your Triggui subscription is active: your books arrive every week.",
    espiral: kids
      ? (alta ? "And your family's Spiral is now yours: " : "As a Triggui member, your family's Spiral is yours: ") + "the stories your kids love most stay there. When one is a hit, tap «Loved\u00a0it» in the Kids app and it's saved."
      : (alta ? "And your Spiral is now yours: " : "As a Triggui member, your Spiral is yours: ") + "the books that lift your mood stay there. When one moves you, tap «Loved\u00a0it» in the app and it's saved.",
    entra: kids ? "Open your family's Spiral" : "Open your Spiral",
    boton: kids ? "Open our Spiral" : "Open my Spiral",
    clave: "Your member key",
    guarda: kids ? "Keep it: it opens your family's Spiral from any phone or computer." : "Keep it: it opens your Spiral from any phone or computer.",
    plan: "Your payment method, your receipts and how to cancel are here:",
    miPlan: "My plan",
    pie: "For anything, just reply to this email."
  } : {
    asunto: alta ? "Ya eres miembro de Triggui" : (kids ? "La Espiral de tu familia en Triggui: tu clave de miembro" : "Tu Espiral de Triggui: tu clave de miembro"),
    hola: n ? "Hola, " + n + ":" : "Hola:",
    activa: kids ? "Tu suscripción de Triggui ya está activa: los cuentos de Triggui Kids les llegan cada semana." : "Tu suscripción de Triggui ya está activa: tus libros te llegan cada semana.",
    espiral: kids
      ? (alta ? "Y la Espiral de tu familia ya es tuya: " : "Como miembro de Triggui, la Espiral de tu familia es tuya: ") + "ahí se quedan los cuentos que más les gustan a tus niños. Cuando uno les encante, toca «Me\u00a0encantó» en la app de Kids y se guarda."
      : (alta ? "Y tu Espiral ya es tuya: " : "Como miembro de Triggui, tu Espiral es tuya: ") + "ahí se quedan los libros que mejoran tu ánimo. Cuando uno te mueva, toca «Me\u00a0encantó» en la app y se guarda.",
    entra: kids ? "Entra a la Espiral de tu familia" : "Entra a tu Espiral",
    boton: kids ? "Entrar a nuestra Espiral" : "Entrar a mi Espiral",
    clave: "Tu clave de miembro",
    guarda: "Guárdala: con ella entras desde cualquier teléfono o computadora.",
    plan: "Tu forma de pago, tus recibos y cómo cancelar están aquí:",
    miPlan: "Mi plan",
    pie: "Para cualquier cosa, responde este correo."
  };
  const partes = [T.hola, ""];
  if (alta) partes.push(T.activa, "");
  if (clave) partes.push(T.espiral, "", T.entra + ": " + liga, T.clave + ": " + clave, T.guarda, "");
  if (alta) partes.push(T.plan + " " + URL_MI_PLAN, "");
  partes.push(T.pie);
  const texto = (partes.join("\n") + piePlano_(en)).replace("{{AJUSTES}}", "").replace(/\s+$/, "\n");

  const c = TRIGGUI_STYLE_CONFIG, z = cajaTonos_(kids), dosPartes = T.espiral.split(": "), suya = kids ? (en ? "Your family's Spiral" : "La Espiral de tu familia") : (en ? "Your Spiral" : "Tu Espiral");
  const dice = dosPartes.slice(1).join(": "), sencillo = "font-size:14px;color:#5B6070;";
  let cuerpo = parrafo_(_esc(T.hola)) + (alta ? parrafo_(_esc(T.activa)) : "");
  // Su Espiral, en la caja de Triggui: qué guarda, su puerta y su clave
  if (clave) cuerpo += (alta ? "" : parrafo_(_esc(dosPartes[0]) + ".")) + `<div style="margin:0 0 22px 0;">` + cajaDeTriggui_(_esc(suya), _esc(dice.charAt(0).toUpperCase() + dice.slice(1)),
    `<div style="font-size:0;line-height:1;"><a href="${_esc(liga)}" target="_blank" style="display:inline-block;margin:0 0 20px 0;padding:${kids ? "10px 22px" : "12px 24px"};background:${z.boton};color:#111111;${z.orilla}font-family:${c.sans};font-size:14px;line-height:1.25;font-weight:600;text-decoration:none;border-radius:999px;">${_esc(T.boton)}</a></div>
          <div style="font-family:${c.sans};font-size:13px;line-height:20px;color:${z.texto};mso-line-height-rule:exactly;">${_esc(T.clave)}</div>
          <div style="font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:22px;line-height:34px;letter-spacing:0.16em;color:${z.titulo};mso-line-height-rule:exactly;">${_esc(clave)}</div>
          <div style="font-family:${c.sans};font-size:13px;line-height:20px;color:${z.texto};padding:2px 8px 13px 8px;text-wrap:balance;mso-line-height-rule:exactly;">${_esc(T.guarda)}</div>`, kids) + "</div>";
  if (alta) cuerpo += parrafo_(_esc(T.plan) + ` <a href="${_esc(URL_MI_PLAN)}" style="color:#1A1A1A;text-decoration:underline;">${_esc(T.miPlan)}</a>.`, sencillo);
  cuerpo += parrafo_(_esc(T.pie), sencillo);
  const html = cartaHTML_({ en: en, cuerpo: cuerpo });
  return { asunto: T.asunto, texto: texto, html: html };
}

/** Manda el correo de la Espiral a uno o varios correos (separados por coma). Devuelve false si no hay cuota. */
function espiralMandar_(para, op) {
  const destinos = String(para || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  if (!destinos.length) return false;
  if (MailApp.getRemainingDailyQuota() < destinos.length + 2) return false;
  const m = espiralCorreo_(op);
  MailApp.sendEmail(destinos.join(","), m.asunto, m.texto, { htmlBody: m.html, inlineImages: logoEnLinea_(), name: REMITENTE_DISPLAY_NAME, replyTo: REMITENTE_REPLY_TO });
  return true;
}

/** 🌀 Ensayo: cuenta a los miembros con y sin clave y le manda a Badir las cuatro muestras del correo (adultos y Kids, en
 *  español y en inglés) con una clave de ejemplo. No toca la hoja ni le escribe a ningún miembro. */
function espiralClavesEnsayo() { return espiralClavesMiembros_(false); }

/** 🌀 De verdad (solo con el go de Badir): a cada miembro sin clave le genera la suya y le manda su correo de la Espiral.
 *  Se puede correr dos veces: quien ya tiene clave no recibe nada. Si se acaba la cuota, lo que falta va en la siguiente. */
function espiralClavesEnviar() { return espiralClavesMiembros_(true); }

function espiralClavesMiembros_(enviar) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error("No encuentro la hoja «" + SHEET_NAME + "».");
  const data = sheet.getDataRange().getValues();
  const enc = data[0] || [];
  const col = espiralColumna_(sheet, enc, false);
  const cuenta = { miembros: 0, conClave: 0, pausadas: 0, sinClave: 0, sinCorreo: 0, mandados: 0, pendientes: 0, porTipo: {} };
  const sinClave = [];
  for (let i = 1; i < data.length; i++) {
    const fila = data[i];
    if (!espiralEsMiembro_(fila)) continue;
    cuenta.miembros++;
    const celda = espiralLeerCelda_(col ? fila[col - 1] : "");
    if (celda.pausada) { cuenta.pausadas++; continue; }
    if (celda.clave) { cuenta.conClave++; continue; }
    const correos = parseEmailsFromCell(fila[2]);
    if (!correos.length) { cuenta.sinCorreo++; continue; }
    cuenta.sinClave++;
    const kids = perfilDeFila_(fila, enc) === "kids";
    let lang = "es";
    try { lang = leerIdiomaFila(sheet, i + 1) || "es"; } catch (e) {}
    const tipo = (kids ? "Kids" : "adultos") + " · " + (lang === "en" ? "inglés" : "español");
    cuenta.porTipo[tipo] = (cuenta.porTipo[tipo] || 0) + 1;
    sinClave.push({ fila: i + 1, correos: correos, nombre: correos.length > 1 ? "" : fila[0], kids: kids, lang: lang });
  }
  if (!enviar) {
    const cuotaTras = MailApp.getRemainingDailyQuota() - 5;   // el resumen y las cuatro muestras
    const resumen = "Ensayo de la Espiral (C843), sin tocar la hoja ni escribirle a ningún miembro.\n\n" +
      "Miembros: " + cuenta.miembros + ". Con clave: " + cuenta.conClave + ". Pausadas («off:»): " + cuenta.pausadas +
      ". Sin clave: " + cuenta.sinClave + ". Sin correo válido: " + cuenta.sinCorreo + ".\n" +
      "Sin clave, por perfil e idioma: " + (Object.keys(cuenta.porTipo).map(function (k) { return k + ": " + cuenta.porTipo[k]; }).join(" · ") || "ninguno") +
      ".\n\nCuota de correo que queda hoy, ya sin los cinco correos de este ensayo: " + cuotaTras + " (cada miembro usa uno por cada correo de su celda)." +
      "\n\nTe llegan aparte las cuatro muestras, con una clave de ejemplo. Su botón abre la Espiral sin clave, para no cambiarte la tuya en ese teléfono; en los correos de verdad lleva la de cada miembro. Si se ven bien, «espiralClavesEnviar» les manda a esos " +
      cuenta.sinClave + " miembros su clave.";
    MailApp.sendEmail(DIAG_EMAIL, "🌀 Ensayo de la Espiral: " + cuenta.sinClave + " miembros sin clave", resumen);
    [[false, "es"], [true, "es"], [false, "en"], [true, "en"]].forEach(function (v) {
      const m = espiralCorreo_({ nombre: "Badir", lang: v[1], kids: v[0], clave: "EJEMPLO234", motivo: "clave", muestra: true });
      MailApp.sendEmail(DIAG_EMAIL, "[Muestra] " + m.asunto, m.texto, { htmlBody: m.html, inlineImages: logoEnLinea_(), name: REMITENTE_DISPLAY_NAME, replyTo: REMITENTE_REPLY_TO });
    });
    Logger.log(resumen);
    return cuenta;
  }
  // De verdad. El candado se toma por fila (lo que tarda escribir una celda), no por toda la corrida: así el formulario, el
  // puente de Stripe y la puerta no esperan mientras salen los correos. Cada clave se escribe solo si la fila sigue siendo
  // de ese miembro, y la que no se pudo mandar se borra (solo si sigue siendo la misma).
  const lock = LockService.getScriptLock();
  const inicio = Date.now();
  for (let k = 0; k < sinClave.length; k++) {
    const s = sinClave[k];
    // Se detiene limpia antes del límite de 6 minutos de Apps Script, o sin cuota: lo que falte va en la siguiente corrida.
    if (MailApp.getRemainingDailyQuota() < s.correos.length + 3 || Date.now() - inicio > 270000) { cuenta.pendientes += sinClave.length - k; break; }
    let r;
    try { lock.waitLock(30000); } catch (e) { cuenta.pendientes += sinClave.length - k; break; }
    try { r = espiralAsegurarClave_(sheet, s.fila, s.correos[0]); } finally { lock.releaseLock(); }
    if (r.movida) { cuenta.pendientes++; continue; }
    if (!r.nueva || !r.clave) continue;
    let salio = false;
    try { salio = espiralMandar_(s.correos.join(","), { nombre: s.nombre, lang: s.lang, kids: s.kids, clave: r.clave, motivo: "clave" }); }
    catch (e) { Logger.log("Espiral: fila " + s.fila + " sin correo: " + (e && e.message)); }
    if (salio) { cuenta.mandados++; continue; }
    let conCandado = true;
    try { lock.waitLock(60000); } catch (e) { conCandado = false; }   // sin candado igual se borra: solo si sigue siendo la misma
    try {
      const c = sheet.getRange(s.fila, r.col);
      if (String(c.getValue() == null ? "" : c.getValue()).trim() === r.clave) c.setValue("");   // sin correo no hay clave
    } finally { if (conCandado) lock.releaseLock(); }
    cuenta.pendientes++;
  }
  const fin = "La Espiral (C843): a " + cuenta.mandados + " miembros les llegó su clave." +
    (cuenta.pendientes ? " Quedan " + cuenta.pendientes + " para la siguiente corrida (por la cuota de correo, el tiempo o porque su fila se movió)." : " No queda ninguno sin clave.") +
    " Ya la tenían " + cuenta.conClave + "; pausadas: " + cuenta.pausadas + ".";
  MailApp.sendEmail(DIAG_EMAIL, "🌀 La Espiral: " + cuenta.mandados + " claves mandadas", fin);
  Logger.log(fin);
  return cuenta;
}

/** doPost(action=espiral_reenviar): la puerta de la Espiral pide la clave para un correo. Si es de un miembro, le llega su
 *  clave (o una nueva, si no tenía); si no, nada. La respuesta es siempre { ok: true }: no revela quién es miembro.
 *  Antibot: «website» vacío y al menos 2 segundos con la página abierta («dt», medidos con el reloj del propio teléfono:
 *  así un reloj adelantado no deja sin su clave a un miembro, como pasaría comparando «t0» con el reloj de Google). */
function espiralReenviar_(p) {
  const email = String((p && p.email) || "").trim().toLowerCase();
  if (String((p && p.website) || "")) return { ok: true };
  const dt = parseInt(String((p && p.dt) || ""), 10);
  if (!(dt >= 2000)) return { ok: true };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return { ok: false, error: "correo" };
  const cache = CacheService.getScriptCache();
  const huella = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email, Utilities.Charset.UTF_8)
    .slice(0, 8).map(function (b) { return ("0" + (b & 0xff).toString(16)).slice(-2); }).join("");
  if (cache.get("espiral_reenvio_" + huella)) return { ok: true };
  const hora = "espiral_reenvio_hora_" + Utilities.formatDate(new Date(), "UTC", "yyyyMMddHH");
  const enLaHora = parseInt(cache.get(hora) || "0", 10);
  if (enLaHora >= ESPIRAL_REENVIO_TOPE_HORA) { Logger.log("Espiral: tope de reenvíos en esta hora"); return { ok: true }; }
  cache.put(hora, String(enLaHora + 1), 3600);
  cache.put("espiral_reenvio_" + huella, "1", ESPIRAL_REENVIO_ESPERA_S);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return { ok: true };
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (!parseEmailsFromCell(data[i][2]).some(function (e) { return String(e).toLowerCase() === email; })) continue;
    if (!espiralEsMiembro_(data[i])) return { ok: true };
    const r = espiralAsegurarClave_(sheet, i + 1, email);
    if (!r.clave) return { ok: true };
    let lang = "es";
    try { lang = leerIdiomaFila(sheet, i + 1) || "es"; } catch (e) {}
    const kids = perfilDeFila_(data[i], data[0] || []) === "kids";
    let salio = false;
    try { salio = espiralMandar_(email, { nombre: parseEmailsFromCell(data[i][2]).length > 1 ? "" : data[i][0], lang: lang, kids: kids, clave: r.clave, motivo: "clave" }); }
    catch (e) { Logger.log("Espiral: no salió la clave pedida desde la puerta: " + (e && e.message)); }
    if (!salio && r.nueva) { try { sheet.getRange(i + 1, r.col).setValue(""); } catch (e) {} }   // sin correo no hay clave nueva
    return { ok: true };
  }
  return { ok: true };
}

/* ════════════════════════════ UTILIDADES ═════════════════════════════════
 * SAGRADO: las defensas email se conservan exactas a v9.6.
 * ═════════════════════════════════════════════════════════════════════════ */
function _esc(s){ return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function limpiarFrase(texto){ return (texto||"").normalize("NFKD").replace(/\s+/g," ").trim(); }
function getPortadaURL(libro){ const url=String(libro?.portada||"").trim(); return /^https?:\/\//i.test(url)?url:""; }
/** La misma portada en chico: el correo la enseña a 130 px y viajaba de 3,000 de alto (unos 300 K en cada correo; así, unos 50). Apple y Amazon la dan del tamaño que se pida; las demás, igual. */
function portadaLigera_(url){ return String(url||"").replace(/^(https:\/\/[a-z0-9-]+\.mzstatic\.com\/.+\/)\d{3,4}x\d{3,4}bb\.(jpg|png)$/i,"$1600x600bb.$2").replace(/^(https:\/\/images-na\.ssl-images-amazon\.com\/images\/P\/.+\._SCRMZZZZZZ_)(?:SX\d+_)?\.jpg$/i,"$1SX400_.jpg"); }
function fetchPortadaBlob(url){
  const ligera=portadaLigera_(url), de=ligera===url?[url]:[ligera,url];   // si la chica no llega, la de siempre
  for(let i=0;i<de.length;i++){ try{ const res=UrlFetchApp.fetch(de[i],{muteHttpExceptions:true}); if(res.getResponseCode()===200){ const blob=res.getBlob(); blob.setName("portada"); return blob; } }catch(e){} }
  return null;
}
function escapeRegExp(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function parseFont(sh, fb){ const m=String(sh||"").match(/^\s*(\d{3})\s+(\d+(?:\.\d+)?px)\/(\d+(?:\.\d+)?)/); return m?{w:m[1],sz:m[2],lh:m[3]}:(fb||{w:"400",sz:"16px",lh:"1.5"}); }

function htmlDecodeDeep(s){
  let out = String(s || "");
  for (let i = 0; i < 3; i++) {
    out = out
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&apos;/g, "'");
  }
  return out;
}

/* ─── Contraste WCAG (SAGRADO v9.6) ─── */
function _lum(hex){ const [r,g,b]=hex.replace("#","").match(/.{2}/g).map(x=>parseInt(x,16)/255); const f=v=>(v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)); return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); }
function _contrast(a,b){ const L1=_lum(a), L2=_lum(b); const hi=Math.max(L1,L2), lo=Math.min(L1,L2); return (hi+0.05)/(lo+0.05); }
function _bestInkFor(bg, pref, minAA){ const b = (pref && _contrast(pref,bg)>=minAA) ? pref : null; const black="#000000", white="#FFFFFF"; return b || (_contrast(black,bg)>=_contrast(white,bg) ? black : white); }

/* ─── Random determinista (SAGRADO v9.6) ─── */
function _hash32(s){ let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
function _mulberry32(a){ return function(){ let t=a+=0x6D2B79F5; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }

/* ─── Defensa tokens unicode (SAGRADO v9.6) ─── */
function _stripInvis(s){
  return String(s || "")
    .replace(/[\u00A0\u1680\u180E\u2000-\u200F\u202F\u205F\u2060-\u2064\u2066-\u2069\uFEFF]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "");
}

const LB = "(?:\\{|\\uFF5B|\\uFE5B)";
const RB = "(?:\\}|\\uFF5D|\\uFE5C)";
const INV = "[\\s\\u00A0\\u1680\\u180E\\u2000-\\u200F\\u202F\\u205F\\u2060-\\u2064\\u2066-\\u2069\\uFEFF]*";
const TOKEN_ANY_RE = new RegExp(`${LB}${LB}${INV}\\/?${INV}H${INV}${RB}${RB}`, "gi");

function normalizeTokens(text){
  let s = String(text || "");
  s = s.replace(new RegExp(`${LB}${LB}${INV}H${INV}${RB}${RB}`, "gi"), TOKEN_OPEN);
  s = s.replace(new RegExp(`${LB}${LB}${INV}\\/${INV}H${INV}${RB}${RB}`, "gi"), TOKEN_CLOSE);
  s = s.replace(/\[\s*H\s*\]/gi, TOKEN_OPEN).replace(/\[\s*\/\s*H\s*\]/gi, TOKEN_CLOSE);
  s = s.replace(/\{\{\/H\}\}\s*([.,;:!?\u2026\u00BB\u201D)]+)/g, "$1" + TOKEN_CLOSE);   // la puntuación, dentro del color: fuera quedaba suelta
  return _stripInvis(s);
}

function sanitizeParagraph(html) {
  let out = htmlDecodeDeep(String(html || ""));
  out = out
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?[^>]+>/g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/`{1,3}([^`]+)`{1,3}/g, "$1")
    .replace(/^#+\s+/gm, "");
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

/* ═══════════════════════ FUNCIONES NUEVAS V18 ════════════════════════════ */

/**
 * V18b NIVEL DIOS: defensa anti-wrap matemática geométrica axiomática.
 *
 * Retorna CSS que indica a TODOS los clientes email:
 *   "Si una palabra no cabe, rompela CON GUION como tipógrafo profesional"
 *   "NO la cortes en mitad de sílaba sin guion como cliente email bruto"
 *
 * Combinación cuántico-quark de propiedades CSS:
 *   - word-wrap:break-word     → fallback legacy
 *   - overflow-wrap:break-word → estándar moderno
 *   - hyphens:auto             → permite hyphenation por sílabas si cabe con guion
 *   - -webkit-hyphens:auto     → Safari/iOS Mail
 *   - -ms-hyphens:auto         → Outlook
 *   - mso-text-justify:auto    → Outlook desktop bonus
 *
 * Aplicado a: título, párrafos, subtítulo, chip autor.
 * NO se aplica a: botones (no queremos quiebre dentro de un botón).
 * 22 de diciembre de 2026: el guion, solo en la columna angosta de junto a la portada (angosta: true: el título y el autor). En
 * los párrafos, a lo ancho, partía palabras que cabían en el renglón siguiente («vi-vir», «nues-tra»); y en esa columna, solo con una palabra de más de 13
 * letras: «Cientos de mode-los» también cabía en el renglón siguiente.
 */
function antiWrapCss(angosta) {   // angosta: el texto que va en esa columna; solo se parte si trae una palabra que de verdad no cabe
  const guion = String(angosta || "").split(/\s+/).some(function (p) { return p.length > 13; }) ? "auto" : "manual";
  return [
    "word-wrap:break-word",
    "overflow-wrap:break-word",
    "hyphens:" + guion,
    "-webkit-hyphens:" + guion,
    "-ms-hyphens:" + guion,
    "word-break:normal"
  ].join(";");
}

/**
 * mixHex(hexA, hexB, alpha) — calcula color sólido hex6 mezclando A con B
 *
 * RAZÓN MATEMÁTICA: Outlook 2010-2013 NO entiende rgba() ni hex8.
 * Esta función precalcula el resultado de "accent al 14% sobre paper" como
 * un hex6 sólido que TODOS los clientes email renderizan idéntico.
 *
 * Fórmula geométrica axiomática:
 *   resultado_RGB = colorA_RGB * alpha + colorB_RGB * (1 - alpha)
 *
 * Ejemplos:
 *   mixHex("#1258E2", "#FFFFFF", 0.14) → "#E5EBFC" (chip azul Cuestión Límites)
 *   mixHex("#12E2D1", "#FFFFFF", 0.14) → "#E0FAF8" (chip turquesa Markus Gabriel)
 *   mixHex("#1258E2", "#FFFFFF", 0.20) → "#D9E2F9" (border más visible)
 */
function mixHex(hexA, hexB, alpha) {
  const norm = (h) => {
    let x = String(h || "").trim().replace(/^#/, "");
    if (x.length === 3) x = x.split("").map(c => c + c).join("");
    if (x.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(x)) return null;
    return x;
  };
  const a = norm(hexA);
  const b = norm(hexB);
  if (!a || !b) return hexA || "#000000";
  const al = Math.max(0, Math.min(1, alpha));
  const ar = parseInt(a.slice(0,2), 16), ag = parseInt(a.slice(2,4), 16), ab = parseInt(a.slice(4,6), 16);
  const br = parseInt(b.slice(0,2), 16), bg = parseInt(b.slice(2,4), 16), bb = parseInt(b.slice(4,6), 16);
  const r = Math.round(ar * al + br * (1 - al));
  const g = Math.round(ag * al + bg * (1 - al));
  const bl = Math.round(ab * al + bb * (1 - al));
  const toHex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
  return "#" + toHex(r) + toHex(g) + toHex(bl);
}

/**
 * formatEdicionNumero(n) — normaliza 41 → "041", "041" → "041", null → ""
 *
 * Idempotente, defensivo. Si el pipeline manda número crudo o string, queda igual.
 */
function formatEdicionNumero(n) {
  if (n === null || n === undefined || n === "") return "";
  const s = String(n).trim().replace(/^#/, "");
  if (!/^\d+$/.test(s)) return "";
  return s.padStart(3, "0");
}
/**
 * V14 SINFÓNICO NIVEL DIOS CUÁNTICO-QUARK MATEMÁTICO
 *
 * Selecciona una phrase sinfónica del _nucleus del libro según rol preferido.
 *
 * El pipeline (build-contenido-nucleus.js v12+) genera 4 phrases con
 * rol_sinfonico (abrir/profundizar/aterrizar/resonar) en cada idioma:
 *   - _nucleus.edition_blocks_es (4 phrases)
 *   - _nucleus.og_phrases_es     (4 phrases)
 *
 * Total: 8 phrases con metadata sinfónica por libro (más en EN).
 *
 * Args:
 *   libro: objeto del JSON
 *   rolesPreferidos: array ['abrir', 'profundizar', 'aterrizar', 'resonar']
 *                    Si se incluyen múltiples, prefiere cualquiera de ellos.
 *                    Si está vacío, cualquier phrase del pool sirve.
 *   idioma: 'es' o 'en' (default 'es')
 *   excluir: frases que ya salieron en este correo (el asunto, la vista previa…): no se repiten
 *
 * Returns: { phrase, rol, animo, origin } o null si NO hay metadata sinfónica.
 *
 * Garantía cuántico-quark: si retorna null, el caller usa el fallback legacy.
 * NUNCA rompe el email. Defensa total para libros pre-v12.
 */
function stripEmojiParaEmail(s) {
  // Doctrina Triggui: cero emojis en correo (deliverability cross-client).
  return String(s == null ? "" : s)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}\u{FE00}-\u{FE0F}\u{200D}\u{20E3}\u{FFFD}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function pickSinfonicaPhrase(libro, rolesPreferidos, idioma, excluir) {
  const nucleus = (libro && libro._nucleus) || {};
  const isEN = (idioma === 'en');

  // Las dos fuentes sinfónicas del nucleus
  const editionBlocks = isEN
    ? (nucleus.edition_blocks_en || [])
    : (nucleus.edition_blocks_es || []);
  const ogPhrases = isEN
    ? (nucleus.og_phrases_en || [])
    : (nucleus.og_phrases_es || []);

  // Construir pool combinado (soporta rol_sinfonico ES y role_symphonic EN)
  const pool = [];
  for (const block of editionBlocks) {
    if (!block || typeof block !== 'object' || !block.phrase) continue;
    const rol = block.rol_sinfonico || block.role_symphonic;
    if (!rol) continue;
    pool.push({
      phrase: stripEmojiParaEmail(block.phrase),
      rol: rol,
      animo: block.eje_animo || block.mood_axis,
      origin: 'edition_block'
    });
  }
  for (const og of ogPhrases) {
    if (!og || typeof og !== 'object' || !og.phrase) continue;
    const rol = og.rol_sinfonico || og.role_symphonic;
    if (!rol) continue;
    pool.push({
      phrase: stripEmojiParaEmail(og.phrase),
      rol: rol,
      animo: og.eje_animo || og.mood_axis,
      origin: 'og_phrase'
    });
  }

  // Lo que ya salió en este correo, fuera
  const yaSalio = (excluir || []).map(x => String(x || "").trim().toLowerCase());
  const libres = pool.filter(p => yaSalio.indexOf(String(p.phrase || "").trim().toLowerCase()) === -1);

  // Sin sinfonía → null (caller usa fallback)
  if (libres.length === 0) return null;

  // Filtrar por roles preferidos si están definidos
  let candidates = libres;
  if (rolesPreferidos && rolesPreferidos.length > 0) {
    const filtered = libres.filter(p => rolesPreferidos.indexOf(p.rol) !== -1);
    if (filtered.length > 0) candidates = filtered;
  }

  // Selección aleatoria del pool filtrado
  return candidates[Math.floor(Math.random() * candidates.length)];
}
/**
 * pickRandomPalabra(libro) — selecciona palabra random de libro.palabras
 *
 * Usada para (B417, por la liga /ir/):
 *   - «Descubre» → la palabra en Casa del Libro (fuera de México, en Amazon)
 *   - «Explorar» → la palabra en Gandhi
 *
 * Misma lógica que la viva línea 3352 (palabrasForCard random).
 */
function pickRandomPalabra(libro) {
  const palabras = Array.isArray(libro?.palabras) ? libro.palabras.filter(x => /\S/.test(x)) : [];
  if (!palabras.length) return "";
  return palabras[Math.floor(Math.random() * palabras.length)];
}

/**
 * validarLibroEmail(libro) — verifica que el libro tenga todo lo necesario
 *
 * Retorna { ok: true } o { ok: false, reason: "..." }
 *
 * AXIOMA: Si retorna ok=false, enviarTrigguiLunes ABORTA con error log.
 * No enviamos email mal renderizado.
 */
function validarLibroEmail(libro) {
  if (!libro) return { ok: false, reason: "libro es null/undefined" };
  if (!libro.titulo || !/\S/.test(libro.titulo)) return { ok: false, reason: "libro.titulo vacío" };
  if (!libro.autor || !/\S/.test(libro.autor)) return { ok: false, reason: "libro.autor vacío" };
  const t = libro.tarjeta;
  if (!t || typeof t !== "object") return { ok: false, reason: "libro.tarjeta no existe" };
  if (!t.titulo || !/\S/.test(t.titulo)) return { ok: false, reason: "libro.tarjeta.titulo vacío" };
  if (!t.parrafoTop || !/\S/.test(t.parrafoTop)) return { ok: false, reason: "libro.tarjeta.parrafoTop vacío" };
  if (!t.subtitulo || !/\S/.test(t.subtitulo)) return { ok: false, reason: "libro.tarjeta.subtitulo vacío" };
  if (!t.parrafoBot || !/\S/.test(t.parrafoBot)) return { ok: false, reason: "libro.tarjeta.parrafoBot vacío" };
  return { ok: true };
}

/**
 * Resuelve la paleta cromática efectiva del libro con defaults defensivos.
 * Retorna { paper, ink, accent, border, tintBg, borderSubtle, accentSafe }.
 */
function resolveLibroPalette(libro) {
  return resolveLibroPaletteFromStyle((libro && libro.tarjeta && libro.tarjeta.style) || {});
}

/**
 * V18d NIVEL DIOS: variante que acepta style directamente.
 *
 * Esto permite que renderTarjetaCard use el style específico de cada
 * tarjeta (tarjeta.style para ES, tarjeta_en.style para EN). Si
 * tarjeta_en tiene accent diferente al de tarjeta, cada versión usa
 * SU propio color matemáticamente axiomático.
 *
 * En la práctica los accents suelen ser similares pero no idénticos
 * (#1258E2 vs #1269E2 para Cuestión de límites). Honrar esa diferencia
 * es lo que diferencia un email "casi bien" de uno nivel dios.
 */
function resolveLibroPaletteFromStyle(style) {
  const c = TRIGGUI_STYLE_CONFIG;
  style = style || {};
  const paper  = "#FFFFFF";   // la tarjeta del correo siempre es blanca: con el papel oscuro de la app, el título salía casi invisible
  const ink    = style.ink    || c.defaultInk;
  const accent = style.accent || c.defaultAccent;
  const border = style.border || c.defaultBorder;

  // Mezclas precalculadas hex6 (Outlook 2010 friendly)
  const tintBg       = mixHex(accent, paper, 0.14);  // chip + highlights bg
  const borderSubtle = mixHex(accent, paper, 0.22);  // card border más visible que default
  const tintBgSoft   = mixHex(accent, paper, 0.10);  // block bg ultra sutil

  // El color de la portada como texto: oscurecido lo justo para leerse sobre su propio resalte. Un amarillo pasa a mostaza, como en
  // la tarjeta de WhatsApp y en la página de la edición (scripts/color-legible.mjs); antes se volvía negro y perdía su color.
  const accentSafe = tintaLegible_(accent, tintBg);

  // Ink con contraste AAA garantizado sobre paper
  const inkSafe = _contrast(ink, paper) >= c.minContrastAAA
    ? ink
    : _bestInkFor(paper, ink, c.minContrastAAA);

  return { paper, ink: inkSafe, accent: accentSafe, border, tintBg, tintBgSoft, borderSubtle };
}

/* ══════════════════════ RENDER HIGHLIGHTS V18 ════════════════════════════
 *
 * V18 CAMBIO: en lugar de paleta universal random, los highlights usan
 * el accent del libro. Idéntico a la viva.
 *
 * Background: mixHex(accent, paper, 0.14) — hex6 sólido para Outlook.
 * Texto: accent puro (bold, validado WCAG).
 *
 * Compatibilidad:
 * - Outlook 2010-2013 ✅ (hex6 sólido)
 * - Gmail ✅ (todo)
 * - iOS Mail ✅ (todo)
 * - Apple Mail ✅ (todo)
 * ══════════════════════════════════════════════════════════════════════════ */
function renderHighlights(text, palette) {
  const c = TRIGGUI_STYLE_CONFIG;
  const accent = palette.accent;
  const tintBg = palette.tintBg;

  let source = normalizeTokens(String(text || ""));
  source = _stripInvis(source);

  const baseParts = [
    `background:${tintBg}`,
    `color:${accent}`,
    `font-weight:${c.highlightWeight}`,
    `padding:${c.highlightPadding}`,
    `border-radius:${c.highlightRadius}px`,
    `letter-spacing:${c.highlightLetterSpacing}`
  ];

  const OPEN  = `${LB}${LB}${INV}H${INV}${RB}${RB}`;
  const CLOSE = `${LB}${LB}${INV}\\/${INV}H${INV}${RB}${RB}`;
  const re = new RegExp(OPEN + "([\\s\\S]*?)" + CLOSE, "gi");

  source = source.replace(re, (_, frag) => {
    const inner = String(frag || "").replace(/\s*\n+\s*/g, " ").trim();
    const style = baseParts.join(";");
    return `<span style="${style}">${_esc(inner)}</span>`;
  });

  // Limpia cualquier token huérfano que haya quedado
  source = source.replace(TOKEN_ANY_RE, "");
  return source;
}

/* ════════════════════════ RENDER EYEBROW V18c ════════════════════════════
 *
 * V18c: "EDICIÓN · #043" más prominente, mejor acomodado arriba del título.
 *   - fontEyebrowLabel:  12px (era 11)
 *   - fontEyebrowNumber: 18px italic accent (era 14)
 *   - Más letter-spacing en "EDICIÓN" (0.18em)
 *   - vertical-align baseline para alinear EDICIÓN con #NNN perfecto
 * ══════════════════════════════════════════════════════════════════════════ */
/* renderEyebrow está definida más abajo (V18d con label customizable) */

/* ════════════════════ RENDER BOTONES INFERIORES (B417) ══════════════════
 *
 * 14 de noviembre de 2026: Casa del Libro y Gandhi en lugar de las dos tiendas anteriores, con la misma regla de la app
 * y de las ediciones. Tres botones apilados a todo lo ancho (dos en inglés):
 *
 *   ┌──────────────────────────────────────┐
 *   │   [logo de la tienda]  Comprar       │  ← la tienda que tiene el libro (Casa del Libro o Gandhi)
 *   ├──────────────────────────────────────┤  ← gap 10px
 *   │              Descubre                │  ← la palabra, en Casa del Libro
 *   ├──────────────────────────────────────┤  ← gap 10px
 *   │   [logo Gandhi]  Explorar            │  ← la palabra, en Gandhi (solo en español)
 *   └──────────────────────────────────────┘
 *
 * Las ligas pasan por /ir/: el correo no sabe en qué país se abre, y /ir/ manda fuera de México a Amazon del
 * país del lector. En inglés, «Buy the book» va sin logo: fuera de México no es ninguna de las dos tiendas.
 * La tienda sale de libro.tienda_compra, que el horno marca en el catálogo; sin marca, Gandhi (por título).
 * Si no lo tienen ni Casa del Libro ni Gandhi («ninguna»), el primer botón dice «Comprar el libro», sin logo, porque /ir/ lo decide al abrirlo
 * (Buscalibre, o la librería que ya lo tenga), y el tercero es «Buscarlo en Amazon» (Badir, 27 de diciembre de 2026, 20:23).
 *
 * SECRETO CUÁNTICO-QUARK NIVEL DIOS (se conserva):
 * El <a> con logo lleva font-size:0 para matar la altura residual de la línea en iOS Mail/Outlook iOS; la
 * palabra junto al logo va en su propio <span> con su tamaño, alineada al centro igual que el logo.
 * ══════════════════════════════════════════════════════════════════════════ */
function renderBotonesCompra(libro, palabraRandom, idioma) {
  const c = TRIGGUI_STYLE_CONFIG;
  const lang = (idioma === "en") ? "en" : "es";
  const labels = URLS_BOTONES[lang];

  const titulo = String(libro.titulo || "");
  const tc = (libro.tienda_compra && typeof libro.tienda_compra === "object") ? libro.tienda_compra : {};
  const marcada = (tc.tienda === "casadelibro" || tc.tienda === "gandhi");
  const tienda = marcada ? tc.tienda : "gandhi", sinLibreria = tc.tienda === "ninguna";
  const palabra = String(palabraRandom || "").trim() || titulo;
  const comunes = { i: lang, s: libro._slug || "", o: "correo" };

  const comprarURL = ligaIr(Object.assign({
    a: "comprar", t: titulo, te: libro.titulo_en || "", au: libro.autor || "",
    tn: marcada || sinLibreria ? tc.tienda : "", u: marcada ? (tc.url || "") : ""
  }, comunes));
  const descubreURL = ligaIr(Object.assign({ a: "explorar", p: palabra }, comunes));
  const gandhiURL   = ligaIr(Object.assign({ a: "gandhi", p: palabra }, comunes));
  const amazonURL   = ligaIr(Object.assign({ a: "amazon", t: titulo, te: libro.titulo_en || "", au: libro.autor || "" }, comunes));

  const btnHeight = c.buttonHeight;
  const btnRadius = c.buttonRadius;
  const fBtnDescubre = parseFont(c.fontButtonDescubre, {w:"700",sz:"17px",lh:"1.0"});

  // Base style común (alineación matemática)
  const btnBaseStyle = [
    "display:block",
    "width:100%",
    "box-sizing:border-box",
    `height:${btnHeight}px`,
    `line-height:${btnHeight}px`,
    `border-radius:${btnRadius}px`,
    "text-align:center",
    "text-decoration:none",
    "mso-line-height-rule:exactly",
    "mso-padding-alt:0"
  ];

  // Estilo botones con LOGO (font-size:0 mata altura residual en iOS)
  const btnLogoStyle = btnBaseStyle.concat([
    "font-size:0",
    "line-height:0"
  ]).join(";");

  // Estilo botón TEXTO (Descubre/Discover, y «Buy the book» en inglés) — V18d más grande
  const btnTextStyle = btnBaseStyle.concat([
    `font-family:${c.sans}`,
    `font-size:${fBtnDescubre.sz}`,
    `font-weight:${fBtnDescubre.w}`,
    "letter-spacing:0.02em"
  ]).join(";");

  // Img style helper
  const imgStyle = (heightPx) => [
    "display:inline-block",
    "vertical-align:middle",
    `height:${heightPx}px`,
    "width:auto",
    "border:0",
    "outline:none",
    "text-decoration:none"
  ].join(";");

  // La palabra junto al logo, con su propio tamaño (el <a> tiene font-size:0)
  const txtJuntoAlLogo = (texto, ink) => `<span style="display:inline-block;vertical-align:middle;margin-left:10px;font-family:${c.sans};font-size:${fBtnDescubre.sz};font-weight:${fBtnDescubre.w};line-height:1;letter-spacing:0.02em;color:${ink};mso-line-height-rule:exactly;">${_esc(texto)}</span>`;

  // Ghost span para alineación vertical en clientes con font-size:0
  const ghostSpan = `<span style="display:inline-block;height:${btnHeight}px;vertical-align:middle;line-height:${btnHeight}px;font-size:0;">&zwj;</span>`;

  // Botón 1: Comprar — en español con el logo de la tienda que tiene el libro; en inglés, solo texto
  const logoComprar = tienda === "casadelibro"
    ? { src: URL_LOGO_CASADELIBRO, alt: "Casa del Libro", h: c.buttonLogoCasaDelLibro }
    : { src: URL_LOGO_GANDHI, alt: "Gandhi", h: c.buttonLogoGandhi };
  const btnComprar = (lang === "es" && !sinLibreria)
    ? `
    <a href="${_esc(comprarURL)}" target="_blank" rel="noopener noreferrer" style="
      ${btnLogoStyle};
      background:${c.comprarBg};
      color:${c.comprarInk};
    ">${ghostSpan}<img src="${logoComprar.src}" alt="${logoComprar.alt}" height="${logoComprar.h}" style="${imgStyle(logoComprar.h)}">${txtJuntoAlLogo(labels.comprarLabel, c.comprarInk)}</a>`.trim()
    : `
    <a href="${_esc(comprarURL)}" target="_blank" rel="noopener noreferrer" style="
      ${btnTextStyle};
      background:${c.comprarBg};
      color:${c.comprarInk};
    ">${_esc((sinLibreria && labels.sinLibreria) || labels.comprarLabel)}</a>`.trim();

  // Botón 2: Descubre / Discover (texto, V18d más grande)
  const btnDescubre = `
    <a href="${_esc(descubreURL)}" target="_blank" rel="noopener noreferrer" style="
      ${btnTextStyle};
      background:${c.descubreBg};
      color:${c.descubreInk};
    ">${labels.descubreLabel}</a>`.trim();

  // Botón 3: Explorar en Gandhi (solo en español) o, si no lo tienen las dos librerías, ese mismo libro en Amazon
  const btnGandhi = sinLibreria ? `
    <a href="${_esc(amazonURL)}" target="_blank" rel="noopener noreferrer" style="
      ${btnTextStyle};
      background:${c.gandhiBg};
      color:${c.gandhiInk};
    ">${_esc(labels.amazon || "")}</a>`.trim() : `
    <a href="${_esc(gandhiURL)}" target="_blank" rel="noopener noreferrer" style="
      ${btnLogoStyle};
      background:${c.gandhiBg};
      color:${c.gandhiInk};
    ">${ghostSpan}<img src="${URL_LOGO_GANDHI}" alt="Gandhi" height="${c.buttonLogoGandhi}" style="${imgStyle(c.buttonLogoGandhi)}">${txtJuntoAlLogo(labels.explorarLabel, c.gandhiInk)}</a>`.trim();

  const separador = `<tr><td height="${c.buttonGap}" style="height:${c.buttonGap}px;line-height:${c.buttonGap}px;font-size:0;">&nbsp;</td></tr>`;
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;">
    <tr><td>${btnComprar}</td></tr>
    ${separador}
    <tr><td>${btnDescubre}</td></tr>${lang === "es" ? `
    ${separador}
    <tr><td>${btnGandhi}</td></tr>` : ""}
  </table>`.trim();
}

/* ═════════════════════════ EL PIE: LA CASA Y LOS AJUSTES ═════════════════════════════
 * El logo (cid:logoTriggui), dónde encontrarnos y, en letra chica, los ajustes de esta persona ({{AJUSTES}}).
 * ══════════════════════════════════════════════════════════════════════════ */
function renderPie_(enIngles) {
  const c = TRIGGUI_STYLE_CONFIG, en = enIngles === undefined ? IDIOMA_ENVIO_ACTUAL === "en" : !!enIngles;
  const liga = function (u, t) { return `<a href="${u}" target="_blank" rel="noopener noreferrer" style="color:${c.footerTextColor};text-decoration:none;white-space:nowrap;">${t}</a>`; };
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:18px 12px 28px 12px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${c.cardWidth}px;border-top:1px solid ${c.logoStripBorder};">
      <tr><td style="padding:24px 12px 0 12px;text-align:center;">
        <a href="https://triggui.com" target="_blank" rel="noopener noreferrer" style="text-decoration:none;"><img src="cid:logoTriggui" alt="Triggui" height="22" style="height:22px;width:auto;display:block;margin:0 auto 10px auto;border:0;outline:none;text-decoration:none;font-family:${c.sans};font-size:16px;line-height:22px;font-weight:700;color:#1A1A1A;text-align:center;"></a>
        <div style="font-family:${c.sans};font-size:13px;line-height:1.7;color:${c.footerTextColor};mso-line-height-rule:exactly;">
          ${liga("https://triggui.com", "triggui.com")} &nbsp;·&nbsp; ${liga("https://www.instagram.com/triggui/", "@triggui")} &nbsp;·&nbsp; ${liga(URL_WHATSAPP_TRIGGUI, "WhatsApp " + (en ? "+52 " : "") + "55 3239 4017")}
        </div>
        <div style="font-family:${c.sans};font-size:12px;line-height:2;color:#5B6070;margin:14px 0 0 0;mso-line-height-rule:exactly;">{{AJUSTES}}</div>
      </td></tr>
    </table>
  </td></tr></table>`;
}
function piePlano_(enIngles) {
  const en = enIngles === undefined ? IDIOMA_ENVIO_ACTUAL === "en" : !!enIngles;
  return "\n\n────────────────────────────\ntriggui.com · @triggui · WhatsApp " + (en ? "+52 " : "") + "55 3239 4017\n\n{{AJUSTES}}\n";
}

/** El logo que va dentro del correo (cid:logoTriggui): { logoTriggui: blob }. Sobre blanco, para que en modo oscuro también se lea, y al cuádruple de lo que mide (276 x 88). Pesa 4 K; el
 *  de antes venía de la carpeta de Badir, medía 6,537 de ancho y pesaba 294 K en cada correo. Es trigguiletras2.png de triggui-app. */
function logoEnLinea_() {
  try { return { logoTriggui: Utilities.newBlob(Utilities.base64Decode(LOGO_CORREO), "image/png", "logoTriggui") }; }
  catch (e) { Logger.log("⚠️ El logo no salió en el correo: " + e.message); return {}; }
}
const LOGO_CORREO =
  "iVBORw0KGgoAAAANSUhEUgAAARQAAABYBAMAAADGsxXpAAAAMFBMVEX////+/v79/f38/Pz4+Pjc3NyioqJiYmIrKyscHBwaGhoZGRkVFRUODg4LCwsHBwdW99zBAAAO20lEQVR42u1aa3gT15l+z8gUnCDpjAQhEFuakbg8DdgWNrc0XBsw2S4kQILL7iaFDQTYNt1u" +
  "SIEtbZKSNDRtmhAewobGhEB5ti3E4f482z4YY5tSCvgyvkECtiXZBrxgzZyRSREQzdkfI9kyxSbi1h+b80ujmfPNO9855/3e7zsH+Kp91b5cs/y9ATgG8kjSncQ79vpOS4IPEEYm2z8bTnpHgBAfvPGfEubOnQyfefGlv0SbWigYdwKKFJhaSBkAwFe3DEBos40lMVfI" +
  "5SU52Slgt49EuLQ4O7vInKhty9TST+73eo8lNbzT1TL/G8KdcMq8aJn6kgwAvqULIMjotdJHu3pF8LV2b+DBGc2Rs1NaIuz2nfKD8svlL67ggBB64t2s88wxZP881toFSpbSk4HfXU1NPRn59LahkJT3r6bSuisRBve0pgEnOHnw9IihuzjQ6XJn3Yru/U8EALD2C972" +
  "+LjmVAMkLFHA4tp3ZBnsflvNu89KCVAsoUWru19OUegAbFPIbUOh/RgAAwFYmq9OXrhgavtcNslwsgQoGdNXB3ry653nWS4Gg/1KxOXiGvtwS7gTiqPu8V09MJjA7QDCCr9tACxEARBIcE0u/qLMvfvVzR5GdNIBxaIu/pbUk1M4BRA+475tKE0HXQB4AKA0zESIfPJJ" +
  "O2dGB5SM6e+W9mQgmr7Gr6kZgTtA+2q7X1P/ea8CcADQyKFBOmOTaAyKXDf9I6lHC+pfFspDT+y9fSzRhz6a4xjzsj1+baxeGCphAJACABb/C4+GbzLEB783Uj2Wqdy+W5o+sErHN8WvApYo/3GnXiGZk359vA/4gHd6mJW2P6VWF57rZKGHB97nGXi5q9QgOYNSPYP6" +
  "dE+DXh4Bd/2h9/qH/cCDaRW9+69YV/jZY0aftD8zEADSuTf7yoCRmRa9QW9qVAIAyVKAWEAF8VWaH5JZmfhoyLyd03BjMILpVCFTkQJSANLYHej1WoNTzN1aNXRTFCkAaflRbHhoFxHAWQyATzH9l7IwdQszYVVOk0Vw7UxxYoeGXotFQFMLunFJSPl26m4GCDi7NKIo" +
  "wd6zKgMHhWvlFQO53ZwrNPeF3Q4KgIb+ZrpnKXnU+BCAM708N3vJuli0qlsydI7EaMPHgzclPJ3nfV4G1DOe48U3dEmvpdNLKPNGK/K8i1cDgv8f/MKB3pv/ZczVulFWhhQQy7i/Lj6hA6TqzQR/AFe2sKy6pXmTT3+xmzlD+pKh8/fE6fCl5fVXFuveWdMHOTvFIRs2" +
  "4dDvKx2LWlZ+MM5kSw0AaS0OAHBGlbwhr20BPA29loydWAQgKvavMZxCzQrtI0ubpCAF0D7dyB9w01hXAMCaACBshbN20YbCfMv7v0EoN3tx204zjBNj4c82Wz7NRy+n1bJkY3xeCG/Ul3/rn4ohLPgk9761ACBsCADhdRQAQr2WzEv7MAVozPP+sL4oBQD61kxgCn41" +
  "++PJwzZFO2LLK+kSjImpMatfa94NWGq3akvf2yyDny1Rho2Zf1CgTTVbGODoX7dZci21BNIHvsgCbatinX7sFsM1691izZ901b5xN4DeTSXApVJFAeiYUa8XhmlzdcmYsRMPOmhzqaJASHn1lUzFHfCd/PdP/Cav5MD0JxvF44rAA4RhH7p8swwQ6+A9D8/YKcfnj23e" +
  "ZpmHDkcRFLaUSqNPNzMAouXVEm7bl6Fg8v50KbxifxaIBSJwyRSBzp9+KFMA9j7Dizxxdnu4+dktDmegbtkxLUZx5ZAeBQBUmovZEtNTl+aXywBgfe6nBWvljql8blUpmmvSA4jS9W5a//wEA4A0f6vEM/dFgWDjBPS1zFAClpQEXmt50TTQ/OdVnWRaU7ds0SZ1Wk5r" +
  "CUeidPrbFl4lxvMW27YOqnB9ey9AdArwvmEGm3MSBSznVkkgKgUQ+NgNoU6+ju6H7zdjhuHqtITo8LXOlSuzQ1vtuAkUdGg2ntbcYYBIDHy4xgCIDBCOuiXA9s0qILxLBSBwN/DQ8ubraKHRnAS8b3MC/1Xf97Zf/Sw/qzMGddfsfjm2KNnFeLQUWmbqgD0QAKCFJMA6" +
  "eA/gHlolQW+zMwAIANBtWhdT/gFu3cQUSpBFRjhzB8hIk7J78gpvWWgAAPHzYJG7Q+VmAZxXmzLIDthmhwEW10MA502A0Dypa6QPH4oZ8Lclah6jyuOxx4JHD1Co8Yvv9tcAtBS4BC0e1Q0EAFCTBBgALgOkxUYBwgCAo4oBLZTeQHsBQKDLDd7YGB+wngYougPsjSKq" +
  "TdoXkzkAYB+nA/HVr1Ad0AFCEuzzHrWwfrm7Oz1AEYjHtt3xXqXzt3uMhHSJdrwOhAMA4wCyWALcjsduqNd50lC4gAZ4N9mpetwVAPSbyPeb6+ubPZDS8+0G6c3rCwjs+vdTAqCK0q6DknwaebOEvMlX6LV1GWuFIu4jOhIA7ADn+nUp0y1kKTeDYihiV00WW0sxhzCT" +
  "RniazgBzkRC4AVgZu9NQEpRDHBwDiO6iAKiDAe07DYCGO0aFkCwKnhEM3Hko169w2/4AoPsAQOwXBNrbsoDAZ1mAzczuqRvgrmrcdShIDwKkTpRgjgj/ejAAtBdlAbYpIgCuB4CWd2xJG05JukfNqXApYEeMY9mIPQYQldakSTxbB+AeFyTcvc+u3X2vGOlrGKzTagBL" +
  "+FnKe63KBADj2HyQqkkS4B4aRHDQvsA9GCDe9hdXwOaxZjvGzwnypmHbFAAIHnytkZzMtMiDj4yn6pRfZuAeQEH7oc8nB48uqlCPjFaanvlluumr4Wyq2ndxg7/+KZs6dPu2W8hok58ryJjQZ+vqwm/ozDk+Je0n20wR6jj1x1dWth1d4SdTa6b9/kDGPYFiOVn02oYv" +
  "cgdsLJmi7tiYb6aOcD2p/pqNfk4sG8VPbzxeeiu15uShpM/cFX70rUaR0j9qF3bHFdjJY2U529UzlBRwLd9iY/cCCrnkBsIZO8yLGBK4Hym5puUciFUZordUUk0aihD+/m8NWumljcxDQ/FCgn2If2YTd8iqJshG5S0Wl5OmFU/QOrqIUXiyqRaPx6TWKjbN8BM4vDJn" +
  "NFE+kZh0oPSOe8U+ktlcy0/EagUWX4MZAifqZ8ekFIRiFR/V3xG9uZkFcJ3dcSjUEqTBlfljNQAaLyi3+BSAEHe19fFsL2eAxtuKkV0RD9S2IWEAcI+rIslA6Unv2BP0qn1nrodq0EJFXvVMsWRyPDnjXCJr4FqhNqaxwKHGMhTroz+gDIJ9cFC6yTtSOjUxYT1BoQAg" +
  "6kCUgsj1ZQCIONXhekvaBoAHAYdxAADEwaJ8Wn7Lpxik2kUhHHnmsEe3niw8FPtcQr6EV/TJlT0PKLcATLPrgMNhJjENhdNnMSVgkFI3BTFLBKpa5lyJd4CMJhsFkLe7Ab1W5T9lpr10HOsmN4lBYekAOekmilTRDZ0wAHaZ8PaiPR3FZiLCcebSmhHgaeHOdSNC5DtX" +
  "XCwOsAtZOmCzrKgkngU/d8egiIwAnLJuoLA2NwDbkC1Qu9Fuo3UAxhQxZIjvuRLXpYN+9p3iAKmfkZidEHn3mjQ0n9tSCpC2eXPb01Ql9m6xn047BN8NoDSd/6gUsD0VYOImnk2E+B4q4hJb9gZjvuF9T4xgiViEq2vSEDw7S++SJLtbnqwM+takSYDjhGBUtsbjI3cw" +
  "CtiniOqNKY6nb/ADpPaNUesILy9ToGkaouXl5XE32p1+TdP04ASKlp2julYJqO6G8Y3aSf4uA1rrprzx2HcYAAfFP54ANE3jIC1Wu6Zpqqx3t/tupL5ehCv2Y2Mvv29ZlDPyMUEUacCbk5PeGgEA0vb0I6Ioip8HI62Zsy72zmo8zxCJXOkDAKT5QqT97H9t+9dzfoZI" +
  "JBKr6P31d7jqJ6M+JX2085kf/Ia8flUUrwbPXNx7VRRFB69hkRtvOQnCojWqXyPycKvQXKJp5oCj/bBilo8tpcUAQK69rVuO7T2VM9ft1wBN04gMNJcqbOYq10vTpmgaA9f8cFDwtIwopHNvPtHIPJ6Nq3JqaooBS23JgFlmXadWUW68ggzXJi4P9hgHttvC34uvtDKw" +
  "a+bzUfJ27DlNHMv17UX1IqEgHq9sHHSAUOHzDH7/rxp3UBFweHLt9VUSpwCC/A8XRnnKdhwXKiw/AYBr/pSDpqWLSncbcSRLGTwSuFh8M+L3TfJV1RwEMBUiCHXk1YvN1YdrwyHXCAVImUwoRPGBmUFjgjUKWKIps8ELLNEkRAKvyimvB5BdkVgq6UgN439yvfYZIOSQ" +
  "eWOh2d+/3E9gnVM8wV7lparf/DeXTYyRgNP6sbn/QGQAUFmHJdbD9qQoipp6s/hpEeoO12xh5nELkdBQ4IUnm0sDmcOfSIuakEVCecXXav3pGVFzxlHNn6x00r5UEkXs7ogQc5gGkMH5L4cZKAlOrGQA16ABcKZvc9XzWIXrrkknQqNzEjiB+93sIcZATroTKC5EwkKD" +
  "7e7nQaR2pi+xDMoyDzPANqQmMXByQZXuNhQOEh6V+FbRudZGAeucCb7EKfj1pKsayXuFoe/TMzvPBBFdOOOGDuHoqJrOtcft0RJ2l6FwvhfCkdGV2XEk4+cM3KZApXjohzPb41j6nZydn3m3T4Bxl8ypNcP+iZcyAI5h5Qt2Xm7939SlOimTLp0eeTkCEO/ZvIXzzt/9" +
  "lKxhhi74X2L5cEowKsPPL7nfDqGCMJr2AKO7SQ7Q0JD7s+8mnzUnfS6u/dT6YtrnxI+uDiw/f7512tR3/01vBU8PW0XSMjbisR49f/6Lp6dUrjuf/MpMuodv/PerKW/65oVdnIn9/+M/10YBOC6d2ylDHZL2IdOIuOR/djDlHkCxCL+YWSRC83rsunzl5bfMUoL0+IYC" +
  "nfJwtqw56M+P7zXuxcFFnnkq/Dztk8oiV3p/8N/vjTQ/v72yNfcRQuyRSGrT+tIDtgjugVcgGL2eE8XHooc09UxxdjxD8Cl5ssMrlWlaY4HFeiulhFs5OOSMspTZAC+AkFWZsFGPaRS4WNztmYS70YQcCgDOnC7VAa/PzN3lW7R6i8epiEhvICpEEVy7dx75qv2/bf8H" +
  "Jx4UMAWhBX8AAAAASUVORK5CYII=";

/* ═════════════════ ✉️ LA CARTA: LOS CORREOS QUE NO TRAEN LIBRO (28 de diciembre de 2026) ═════════════════
 * «Ya eres miembro», la clave de la Espiral, el último día de la prueba y el enlace para dejarlo. Cada uno tenía su letra, su botón, su color y ningún logo; ahora van en el
 * mismo papel que el correo de la semana: la letra de Triggui, el mismo botón y la misma casa al final. El logo lo pone quien manda, con inlineImages: logoEnLinea_(). */
function parrafo_(h, extra) {
  return `<p style="margin:0 0 16px 0;font-family:${TRIGGUI_STYLE_CONFIG.sans};font-size:16px;line-height:1.6;color:#1A1A1A;mso-line-height-rule:exactly;${extra || ""}">${h}</p>`;
}
/** La caja de Triggui, la misma de la pregunta y del libro cerrado: adultos, el negro de la app; Kids, su hoja blanca con orilla negra. dentro: HTML ya armado, con los colores de cajaTonos_. */
function cajaTonos_(kids) {
  return kids ? { fondo: "#FFFFFF", orla: "border:3px solid #000000;", titulo: "#000000", texto: "#474747", boton: KIDS_AMARILLO, orilla: "border:2px solid #000000;" }
    : { fondo: "#08080C", orla: "", titulo: "#FFFFFF", texto: "#C9C9CE", boton: "#FFFFFF", orilla: "" };
}
function cajaDeTriggui_(titulo, texto, dentro, kids) {
  const c = TRIGGUI_STYLE_CONFIG, z = cajaTonos_(kids);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${c.cardWidth}px;">
        <tr><td align="center" bgcolor="${z.fondo}" style="background:${z.fondo};border-radius:20px;${z.orla}padding:26px 13px 13px 13px;text-align:center;">
          <div style="font-family:${c.sans};font-size:28px;line-height:34px;font-weight:300;letter-spacing:-0.5px;color:${z.titulo};text-wrap:balance;mso-line-height-rule:exactly;">${titulo}</div>
          <div style="font-family:${c.sans};font-size:15px;line-height:22px;color:${z.texto};padding:5px 8px 18px 8px;text-wrap:balance;mso-line-height-rule:exactly;">${texto}</div>
          ${dentro}
        </td></tr>
      </table>`;
}
/** op: { en, vista, cuerpo, ajustes }. cuerpo: párrafos y cajas ya armados. */
function cartaHTML_(op) {
  const c = TRIGGUI_STYLE_CONFIG;
  return `<!doctype html><html lang="${op.en ? "en" : "es"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="x-apple-disable-message-reformatting" content="yes"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Triggui</title></head>
<body style="margin:0;padding:0;background:${c.background};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">${op.vista ? `
  <div style="display:none;font-size:1px;color:#FFFFFF;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${_esc(op.vista)}${"\u200C\u00A0".repeat(60)}</div>` : ""}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:28px 12px 6px 12px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${c.cardWidth}px;"><tr><td style="text-align:left;">
      ${op.cuerpo}
    </td></tr></table>
  </td></tr></table>
  ${renderPie_(op.en).replace("{{AJUSTES}}", ajustesHTML_(op.ajustes || []))}
</body></html>`;
}

/* ════════════════════════ RENDER TARJETA EDITORIAL ════════════════════════
 *
 * V18 REFACTOR COMPLETO: espejo de la edición viva.
 *
 * Estructura (orden NATURAL, sin cables cruzados):
 *
 *   ╔═══════════════════════════════════════╗
 *   ║ EDICIÓN · #041                        ║  ← eyebrow accent
 *   ║                                       ║
 *   ║ Título grande serif         ╔════════╗║
 *   ║ [Chip Autor]                ║Portada ║║
 *   ║ Párrafo con [highlights]    ╚════════╝║
 *   ║                                       ║
 *   ╠═══════════════════════════════════════╣
 *   ║ Subtítulo accent                      ║
 *   ║ Párrafo bottom con [highlights]       ║
 *   ╚═══════════════════════════════════════╝
 *   [Comprar · Casa del Libro o Gandhi]
 *   [Descubre]
 *   [Explorar · Gandhi]            (en inglés: [Buy the book] [Discover])
 *   Una caja, según quién es ({{CAJA}}), y Kids ({{KIDS}})
 *   ─── logo Triggui ───
 *   triggui.com · @triggui · WhatsApp, y sus ajustes ({{AJUSTES}})
 * ══════════════════════════════════════════════════════════════════════════ */
/* ════════════════════ RENDER UNA TARJETA (ES o EN) ═══════════════════════
 *
 * V18d NIVEL DIOS: función reutilizable para renderizar UNA tarjeta editorial.
 * Acepta:
 *   - libro:        el libro completo del JSON
 *   - portadaRef:   URL o cid: para la portada
 *   - tarjetaKey:   'tarjeta' (ES) o 'tarjeta_en' (EN)
 *   - idioma:       'es' o 'en' (para URLs de botones y labels)
 *   - palabrasKey:  'palabras' (ES) o 'palabras_en' (EN)
 *
 * V18d CAMBIOS clave:
 *   - FONDO BLANCO siempre (no tintBgSoft)
 *   - Border colorido sigue del accent del libro
 *   - Solo highlights/chip/subtítulo usan accent tinted
 *   - Botones con URLs ES o EN según idioma
 *
 * Colores DINÁMICOS por libro:
 *   - eyebrow #NNN     → accent
 *   - chip autor       → tintBg + accent
 *   - subtítulo        → accent
 *   - highlights       → tintBg + accent
 *   - border contenedor → accent (borderSubtle)
 *   - fondo            → SIEMPRE blanco
 * ══════════════════════════════════════════════════════════════════════════ */
function renderTarjetaCard(libro, portadaRef, tarjetaKey, idioma, palabrasKey) {
  const c = TRIGGUI_STYLE_CONFIG;

  // Contenido sanitizado de la tarjeta especificada (ES o EN)
  const tarjeta = libro[tarjetaKey] || {};

  // V18d NIVEL DIOS: palette ESPECÍFICA de esta tarjeta
  // Si tarjeta_en tiene accent diferente al de tarjeta, cada versión usa SU accent
  const palette = resolveLibroPaletteFromStyle(tarjeta.style || (libro.tarjeta && libro.tarjeta.style) || {});

  // Fuentes
  const fTitle = parseFont(c.fontTitle, {w:"700",sz:"22px",lh:"1.32"});
  const fSub   = parseFont(c.fontSubtitle, {w:"700",sz:"17px",lh:"1.4"});
  const fPara  = parseFont(c.fontParagraph, {w:"400",sz:"17px",lh:"1.6"});

  const titulo    = sanitizeParagraph(tarjeta.titulo || "");
  const subtitulo = sanitizeParagraph(tarjeta.subtitulo || "");
  const parrafoTopRaw = normalizeTokens(tarjeta.parrafoTop || "");
  const parrafoBotRaw = normalizeTokens(tarjeta.parrafoBot || "");
  const richParrafoTop = renderHighlights(parrafoTopRaw, palette);
  const richParrafoBot = renderHighlights(parrafoBotRaw, palette);

  // Chip autor (V18d: pegado al título, color accent dinámico)
  const chipHTML = (c.authorChipEnabled && /\S/.test(libro.autor || "")) ? `
      <div style="
        display:inline-block;
        font-family:${c.sans};
        font-size:14px;
        line-height:1;
        font-weight:${c.authorChipWeight};
        background:${palette.tintBg};
        color:${palette.accent};
        padding:${c.authorChipPadding};
        border-radius:${c.authorChipRadius}px;
        letter-spacing:${c.authorChipLetterSpacing};
        margin:0;
        mso-line-height-rule:exactly;
        ${antiWrapCss(libro.autor)};
      ">${_esc(libro.autor)}</div>` : "";

  // Eyebrow EDICIÓN/EDITION · #NNN
  const numeroEdicion = formatEdicionNumero(libro._edicion_numero);
  const labelEyebrow = (idioma === "en") ? "EDITION ·" : "EDICIÓN ·";
  const eyebrowHTML = renderEyebrowConLabel(numeroEdicion, palette, labelEyebrow);

  // Botones inferiores con idioma + palabra random
  const palabras = Array.isArray(libro[palabrasKey]) ? libro[palabrasKey].filter(x => /\S/.test(x)) : [];
  const palabra  = palabras.length > 0 ? palabras[Math.floor(Math.random() * palabras.length)] : "";
  const botonesHTML = renderBotonesCompra(libro, palabra, idioma);

  // V18d: UN solo contenedor BLANCO con border accent dinámico
  const contenedorStyle = [
    "background:#FFFFFF",                                          // V18d: SIEMPRE blanco
    `border:${c.cardBorderWidth}px solid ${palette.borderSubtle}`,// border colorido dinámico
    `border-radius:${c.cardRadius}px`
  ].join(";");

  // Portada cell (columna derecha)
  const portadaCellHTML = portadaRef ? `
                <td valign="top" width="${c.coverWidth + c.titlePortadaColGap}" style="
                  width:${c.coverWidth + c.titlePortadaColGap}px;
                  padding:0 0 0 ${c.titlePortadaColGap}px;
                  vertical-align:top;
                ">
                  <img src="${portadaRef}" width="${c.coverWidth}" alt="${_esc(libro.titulo || '')}" style="
                    display:block;
                    width:${c.coverWidth}px;
                    height:auto;
                    max-height:${c.coverMaxHeight}px;
                    border-radius:${c.coverRadius}px;
                    border:0;
                    outline:none;
                    text-decoration:none;
                    box-shadow:${c.coverShadow};
                  "/>
                </td>` : "";

  return `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"
         style="width:100%;max-width:${c.cardWidth}px;">


    <!-- ÚNICO contenedor visual con fondo blanco + border accent -->
    <tr><td>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="${contenedorStyle}">
        <tr><td style="padding:${c.cardPadding};">

          <!-- Tabla 2 cols: título+chip / portada -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td valign="top" style="vertical-align:top;">
                <div style="
                  font-family:${c.serif};
                  font-size:${fTitle.sz};
                  line-height:${fTitle.lh};
                  font-weight:${fTitle.w};
                  color:${palette.ink};
                  letter-spacing:${c.titleLetterSpacing};
                  margin:0 0 ${c.spaceAfterTitle} 0;
                  mso-line-height-rule:exactly;
                  ${antiWrapCss(titulo)};
                ">${_esc(titulo)}</div>
                ${chipHTML}
              </td>
              ${portadaCellHTML}
            </tr>
          </table>

          <!-- parrafoTop full width -->
          <div style="
            font-family:${c.serif};
            font-size:${fPara.sz};
            line-height:${fPara.lh};
            font-weight:${fPara.w};
            color:${c.paragraphColor};
            letter-spacing:${c.paragraphLetterSpacing};
            margin:${c.spaceAfterChip} 0 0 0;
            mso-line-height-rule:exactly;
            ${antiWrapCss()};
          ">${richParrafoTop}</div>

          <!-- Separator hairline -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:${c.spaceAfterParrafoTop} 0;">
            <tr><td style="border-top:1px solid ${c.separatorColor};line-height:1px;font-size:0;height:1px;">&nbsp;</td></tr>
          </table>

          <!-- Subtítulo accent -->
          <div style="
            font-family:${c.sans};
            font-size:${fSub.sz};
            line-height:${fSub.lh};
            font-weight:${fSub.w};
            color:${palette.accent};
            letter-spacing:${c.subtitleLetterSpacing};
            margin:0 0 ${c.spaceAfterSubtitle} 0;
            mso-line-height-rule:exactly;
            ${antiWrapCss()};
          ">${_esc(subtitulo)}</div>

          <!-- parrafoBot full width -->
          <div style="
            font-family:${c.serif};
            font-size:${fPara.sz};
            line-height:${fPara.lh};
            font-weight:${fPara.w};
            color:${c.paragraphColor};
            letter-spacing:${c.paragraphLetterSpacing};
            margin:0;
            mso-line-height-rule:exactly;
            ${antiWrapCss()};
          ">${richParrafoBot}</div>

        </td></tr>
      </table>
    </td></tr>

    <!-- Eyebrow afuera del contenedor visual -->
    <tr><td style="padding:${c.spaceAfterEyebrow} 0;">
      ${eyebrowHTML}
    </td></tr>
    <!-- Botones afuera del contenedor -->
    <tr><td style="padding:0;">
      ${botonesHTML}
    </td></tr>
  </table>`.trim();
}


/* ════════════════════ RENDER EMAIL COMPLETO V18d ═════════════════════════
 *
 * V18d: el email ahora tiene DOS tarjetas (ES y EN) con divisor entre ellas.
 *
 * Estructura:
 *   ┌─ Intro CTA (esporádico)
 *   ├─ TARJETA ES: EDICIÓN · #043 + Cuestión de límites
 *   │  └─ Botones: Comprar / Descubre / Explorar (por /ir/)
 *   ├─ Divisor "—  English version  —"
 *   ├─ TARJETA EN: EDITION · #043 + The Set Boundaries Workbook
 *   │  └─ Botones: Buy the book / Discover (por /ir/)
 *   ├─ Logo Triggui footer
 *   └─ Footer CTA permanente
 * ══════════════════════════════════════════════════════════════════════════ */

/* ════════════════════ RENDER BOCADO SINFÓNICO V14 ════════════════════════
 *
 * V14 NIVEL DIOS: bloque visual sutil que precede a la tarjeta principal
 * con una phrase del pool sinfónico (rol=abrir).
 *
 * Diseño matemático axiomático:
 *   - Serif italic 17px / line-height 1.55 (legibilidad gentle)
 *   - Color #4A4A4A (mismo paragraphColorMuted, no compite con tarjeta)
 *   - Centrado, padding generoso (no parece banner)
 *   - SIN border, SIN background → se siente como "marca tipográfica"
 *   - Si el libro NO tiene sinfonía (pre-v12) → retorna "" (no se renderiza)
 *
 * Posición: antes de la tarjeta ES, después del greeting/trial banner top.
 * ══════════════════════════════════════════════════════════════════════════ */
function renderBocadoSinfonico(frase, cardWidth) {
  if (!frase) return ""; // Sin frase → no se renderiza
  const c = TRIGGUI_STYLE_CONFIG;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:4px 12px 14px 12px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${cardWidth}px;">
        <tr><td style="text-align:center;padding:10px 24px;">
          <div style="
            font-family:${c.serif};
            font-size:17px;
            line-height:1.55;
            font-weight:400;
            font-style:italic;
            color:#4A4A4A;
            letter-spacing:-0.1px;
            margin:0;
            mso-line-height-rule:exactly;
            text-wrap:balance;
            ${antiWrapCss()};
          ">${_esc(frase)}</div>
        </td></tr>
      </table>
    </td></tr>
  </table>`;
}

/* ════════════════════ RENDER ECO SINFÓNICO V14 ═══════════════════════════
 *
 * V14 NIVEL DIOS: bloque visual sutil que cierra el email con una phrase
 * del pool sinfónico (rol=resonar o aterrizar).
 *
 * Diferencias con el Bocado:
 *   - Color más sutil #6B7280 (footer-grade)
 *   - Tamaño 16px (un punto menor que bocado)
 *   - Border-top hairline (marca separación con la tarjeta)
 *   - Italic preserva el "feel literario"
 *
 * Posición: después de la tarjeta EN, antes del logo strip + footer CTA.
 * ══════════════════════════════════════════════════════════════════════════ */
function renderEcoSinfonico(frase, cardWidth) {
  if (!frase) return "";
  const c = TRIGGUI_STYLE_CONFIG;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td align="center" style="padding:20px 0 8px 0;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${cardWidth}px;">
        <tr><td style="text-align:center;padding:20px 24px 8px 24px;border-top:1px solid #EBEBEB;">
          <div style="
            font-family:${c.serif};
            font-size:16px;
            line-height:1.55;
            font-weight:400;
            font-style:italic;
            color:#6B7280;
            letter-spacing:-0.1px;
            margin:0;
            mso-line-height-rule:exactly;
            text-wrap:balance;
            ${antiWrapCss()};
          ">${_esc(frase)}</div>
        </td></tr>
      </table>
    </td></tr>
  </table>`;
}

/** Las cuatro frases del correo: el asunto, la vista previa, la que abre y la que cierra. Ninguna se repite. */
function frasesDelCorreo_(libro) {
  const usadas = [];
  const toma = function (roles) {
    const f = pickSinfonicaPhrase(libro, roles, IDIOMA_ENVIO_ACTUAL, usadas);
    if (!f || !f.phrase) return "";
    usadas.push(f.phrase);
    return f.phrase;
  };
  return { asunto: toma(["abrir"]), vista: toma(["profundizar"]), abre: toma(["abrir"]), cierra: toma(["resonar", "aterrizar"]) };
}

/** El documento completo, con los lugares {{…}} de lo que cambia de una persona a otra (piezasDeFila_). frases: las de
 *  frasesDelCorreo_; sin ellas, se toman aquí. */
function renderTarjetaEditorial(libro, portadaRef, frases) {
  const c = TRIGGUI_STYLE_CONFIG;
  const f = frases || frasesDelCorreo_(libro);

  // 🌐 D4 v2 — UNA sola tarjeta según la preferencia del suscriptor, pero SIEMPRE dentro
  // del documento completo.
  const idiomaPref = (IDIOMA_ENVIO_ACTUAL === "en") ? "en" : "es";
  const tieneEnPref = !!(libro && libro.tarjeta_en && libro.tarjeta_en.titulo && libro.tarjeta_en.parrafoTop);
  const tarjetaUnica = (idiomaPref === "en" && tieneEnPref)
    ? renderTarjetaCard(libro, portadaRef, "tarjeta_en", "en", "palabras_en")
    : renderTarjetaCard(libro, portadaRef, "tarjeta", "es", "palabras");

  return `
<!doctype html>
<html lang="${idiomaPref}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting" content="yes">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Triggui</title>
</head>
<body style="margin:0;padding:0;background:${c.background};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;font-size:1px;color:#FFFFFF;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;visibility:hidden;height:0;width:0;">{{VISTA}}${"\u200C\u00A0".repeat(60)}</div>
  {{SALUDO}}
  {{PRIMERO}}
  {{PUERTAS}}
  {{AVISO}}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="background:${c.background};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <tr><td align="center" valign="top" style="padding:20px 12px 0 12px;">

      ${renderBocadoSinfonico(f.abre, c.cardWidth)}

      ${tarjetaUnica}

      ${renderEcoSinfonico(f.cierra, c.cardWidth)}

    </td></tr>
  </table>
  {{PREGUNTA}}
  {{CAJA}}
  {{KIDS}}
  ${renderPie_()}
</body>
</html>`.trim();
}


/* Helper: renderEyebrow con label personalizado (EDICIÓN/EDITION) */
function renderEyebrowConLabel(numeroFormat, palette, label) {
  if (!numeroFormat) return "";
  const c = TRIGGUI_STYLE_CONFIG;
  const fLabel  = parseFont(c.fontEyebrowLabel, {w:"600",sz:"12px",lh:"1.0"});
  const fNumber = parseFont(c.fontEyebrowNumber, {w:"700",sz:"18px",lh:"1.0"});

  return `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td valign="middle" style="
        font-family:${c.sans};
        font-size:${fLabel.sz};
        line-height:${fLabel.lh};
        font-weight:${fLabel.w};
        color:${c.eyebrowLabelColor};
        letter-spacing:${c.eyebrowLetterSpacing};
        text-transform:uppercase;
        padding-right:10px;
        mso-line-height-rule:exactly;
        vertical-align:middle;
      ">${_esc(label)}</td>
      <td valign="middle" style="
        font-family:${c.serif};
        font-size:${fNumber.sz};
        line-height:${fNumber.lh};
        font-weight:${fNumber.w};
        color:${palette.accent};
        font-style:italic;
        mso-line-height-rule:exactly;
        vertical-align:middle;
      ">#${_esc(numeroFormat)}</td>
    </tr>
  </table>`.trim();
}

/* Función legacy para compatibilidad (renderEyebrow es ES por default) */
function renderEyebrow(numeroFormat, palette) {
  return renderEyebrowConLabel(numeroFormat, palette, "EDICIÓN ·");
}


/* ═══════════════════════ TEXTO PLANO SEGURO ═════════════════════════════
 * SAGRADO v9.6: para fallback de clientes que no renderizan HTML.
 * ═════════════════════════════════════════════════════════════════════════ */
function toPlainTextFromTokens(bodyTokens){
  return normalizeTokens(bodyTokens)
    .replace(TOKEN_ANY_RE, "")
    .replace(/<(?:.|\n)*?>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Construye el cuerpo plain text concatenando título, parrafoTop, subtítulo, parrafoBot.
 */
function buildPlainTextBody(libro) {
  const en = (IDIOMA_ENVIO_ACTUAL === "en");
  const t = (en && libro.tarjeta_en && libro.tarjeta_en.titulo && libro.tarjeta_en.parrafoTop) ? libro.tarjeta_en : (libro.tarjeta || {});
  const partes = [
    libro._edicion_numero ? `${en ? "EDITION" : "EDICIÓN"} · #${formatEdicionNumero(libro._edicion_numero)}` : "",
    "",
    sanitizeParagraph(t.titulo || ""),
    libro.autor ? `${en ? "By" : "De"} ${libro.autor}` : "",
    "",
    toPlainTextFromTokens(t.parrafoTop || ""),
    "",
    sanitizeParagraph(t.subtitulo || ""),
    "",
    toPlainTextFromTokens(t.parrafoBot || "")
  ];
  return partes.filter(x => x !== null && x !== undefined).join("\n").trim();
}

/* ══════════════════════════════ MAIN ═════════════════════════════════════
 *
 * V18 REFACTOR:
 * - libros[0] (NO random)
 * - validarLibroEmail() → aborta si está corrupto
 * - SIN llamadas a OpenAI (usa libro.tarjeta directo)
 * - Mantiene intro esporádica + footer CTA + tracking columnas
 * ══════════════════════════════════════════════════════════════════════════ */
/* ════════════════════ HELPERS DE EMAILS V18f ═══════════════════════════════
 *
 * V18f NIVEL DIOS CUÁNTICO-QUARK:
 *
 * 1. parseEmailsFromCell(str) — extrae múltiples emails de una sola celda
 *    Soporta: separadores , ; espacios | / + saltos de línea
 *    Ejemplo: "hola@a.com, hola2@b.com" → ["hola@a.com", "hola2@b.com"]
 *
 * 2. normalizeEmail(email) — lowercase + trim para comparación deduplicada
 *    Ejemplo: "  Badir@Hotmail.COM " → "badir@hotmail.com"
 *
 * 3. dedupSheetByEmail(sheet) — elimina filas con emails duplicados
 *    - Considera UN registro como duplicado si CUALQUIER email en su celda
 *      ya apareció en una fila anterior
 *    - Preserva la primera ocurrencia (con sus datos de envío histórico)
 *    - Borra de abajo hacia arriba (mantiene integridad de índices)
 *    - Log detallado de qué se eliminó
 *    - 💬 27 de diciembre de 2026: quien está solo por WhatsApp (sin correo y con algo en la columna WhatsApp) se queda. Antes se
 *      borraba a las 7:56 y a las 9 ya no estaba. Y si alguien que ya estaba se repite abajo con su celular y su «sí», queda un solo
 *      renglón, el de arriba, con los dos; un «baja» o una pausa que ya tenía no se pisan.
 * ══════════════════════════════════════════════════════════════════════════ */

function parseEmailsFromCell(cellValue) {
  if (!cellValue) return [];
  const raw = String(cellValue).trim();
  if (!raw) return [];

  // Split por: coma, punto y coma, pipe, slash, espacios múltiples, saltos de línea
  const candidates = raw.split(/[,;|\/\n\r\t]+|\s{2,}/);

  const emails = [];
  for (const c of candidates) {
    const trimmed = c.trim();
    // Validación matemática del formato email (regex RFC-lite pero práctica)
    if (trimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      emails.push(trimmed);
    }
  }
  return emails;
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function dedupSheetByEmail(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    Logger.log("⚠️  Sheet vacía, no hay nada que deduplicar");
    return { dedupped: 0, totalEmails: 0, uniqueEmails: 0, soloWhatsApp: 0 };
  }

  // Construir mapa: email normalizado → primer índice de fila donde apareció
  const seen = new Map();              // email → idx primera aparición
  const rowsToDelete = [];             // índices de fila (en data) a eliminar
  let totalEmails = 0, soloWhatsApp = 0;
  const colWa = columnaPorEncabezado_(data[0] || [], "WHATSAPP");
  const conCel = function (f) { return String(f[3] == null ? "" : f[3]).replace(/\D/g, "").length >= 10; };
  const permiso = function (f) { return colWa ? String(f[colWa - 1] == null ? "" : f[colWa - 1]).trim() : ""; };

  for (let i = 1; i < data.length; i++) {
    const cellC = data[i][2];           // Col C = email
    const emailsInRow = parseEmailsFromCell(cellC);

    if (emailsInRow.length === 0) {
      if (permiso(data[i])) { soloWhatsApp++; continue; }   // 💬 está solo por WhatsApp; con el celular mal escrito también se queda, para que se pueda corregir
      // No tiene email válido → marcar para eliminar
      rowsToDelete.push(i);
      continue;
    }

    totalEmails += emailsInRow.length;

    // ¿Alguno de los emails de esta fila ya apareció antes?
    let isDuplicate = false;
    for (const email of emailsInRow) {
      const normalized = normalizeEmail(email);
      if (seen.has(normalized)) {
        isDuplicate = true;
        const arriba = seen.get(normalized);
        Logger.log(`   🗑️  Fila ${i + 1} duplicada: "${email}" ya está en fila ${arriba + 1}`);
        // 💬 lo nuevo que traía el de abajo pasa al de arriba: su celular con su «sí», o solo su celular si no había
        try {
          const daPermiso = !!permiso(data[i]) && !permiso(data[arriba]) && conCel(data[i]);
          if (conCel(data[i]) && (daPermiso || !conCel(data[arriba]))) {
            data[arriba][3] = data[i][3];
            sheet.getRange(arriba + 1, 4).setValue(typeof data[i][3] === "number" ? data[i][3] : "'" + String(data[i][3]).replace(/^'/, ""));
          }
          if (daPermiso) { data[arriba][colWa - 1] = data[i][colWa - 1]; sheet.getRange(arriba + 1, colWa).setValue(data[i][colWa - 1]); }
        } catch (e) { Logger.log("⚠️ No pude pasar su WhatsApp a la fila " + (arriba + 1) + ": " + e.message); }
        break;
      }
    }

    if (isDuplicate) {
      rowsToDelete.push(i);
    } else {
      // Registrar TODOS los emails de esta fila (puede tener varios)
      for (const email of emailsInRow) {
        seen.set(normalizeEmail(email), i);
      }
    }
  }

  // Borrar de abajo hacia arriba para preservar índices
  // (deleteRow usa 1-indexed, data está 0-indexed, fila 1 es header)
  rowsToDelete.sort((a, b) => b - a);
  for (const idx of rowsToDelete) {
    sheet.deleteRow(idx + 1);  // +1 porque deleteRow es 1-indexed
  }

  return {
    dedupped: rowsToDelete.length,
    totalEmails,
    uniqueEmails: seen.size,
    soloWhatsApp
  };
}


/* ════════════════════ PREPARAR EMAIL PARA ENVÍO V18h ═════════════════════
 *
 * V18h NIVEL DIOS DELIVERABILITY: función reutilizable que prepara TODO lo
 * necesario para enviar el email del libro actual con MÁXIMA deliverability.
 *
 * Mejoras V18h sobre V18g:
 *   - Acepta nombreDestinatario para personalización
 *   - Subject personalizado con nombre (anti-marketing-look)
 *   - Greeting "Hola {Nombre}," en el HTML
 *   - Plain text mejorado (Gmail prioriza emails con plain coherente)
 *
 * Args:
 *   nombreDestinatario: string opcional (ej "Badir"). Si vacío, usa fórmula genérica.
 *
 * Returns: { ok, libro, subject, finalHTML, finalPlain, inlineImages, replyTo }
 * ══════════════════════════════════════════════════════════════════════════ */
/* ════════════════════ SANITIZAR NOMBRE V18h NIVEL DIOS ════════════════════
 *
 * V18h: Sanitización cuántica de nombres antes de usar en subject/HTML.
 *
 * Cubre TODOS los casos cuánticos posibles que pueden venir de la sheet
 * o del form de captación:
 *
 *   - null/undefined          → ""  (sin personalización)
 *   - "" o solo espacios       → ""  (sin personalización)
 *   - "BADIR"                  → "Badir"    (capitaliza correctamente)
 *   - "badir"                  → "Badir"    (capitaliza correctamente)
 *   - "Badir Nakid"            → "Badir"    (solo primer nombre)
 *   - "Badir!@#$%"             → "Badir"    (limpia basura no-alfabética)
 *   - "badir@gmail.com"        → ""         (detecta email completo, descarta)
 *   - "<script>x</script>"     → ""         (descarta HTML/JS injection)
 *   - "x"                      → ""         (1 letra = sospechoso/basura)
 *   - String > 30 chars        → ""         (probable basura/spam)
 *   - "123456"                 → ""         (sin letras = no es nombre)
 *   - "🌒🚀"                    → ""         (solo emojis = no nombre)
 *   - "María José Sánchez"     → "María"    (Unicode + tildes funcionan)
 *   - "JEAN-LUC"               → "Jean"     (corta en guión, primer token)
 *
 * Usada por:
 *   - prepararEmailParaEnvio()  → personaliza emails individuales (doPost)
 *   - sendToRow()               → personaliza emails masivos (enviarTrigguiLunes)
 *
 * Garantía cuántico-quark axiomática: si esta función retorna no-vacío,
 * el resultado es SEGURO para inyectar en HTML, plain text, y subject.
 * ══════════════════════════════════════════════════════════════════════════ */
/* ════════════════════ HELPERS UNSUBSCRIBE V18i ═══════════════════════════
 *
 * V18i NIVEL DIOS CUÁNTICO-QUARK: helpers para gestión de unsubscribe.
 *
 * generarTokenUnsub(email):
 *   Firma del correo: los primeros 32 caracteres hex del HMAC-SHA256 del correo
 *   normalizado con el secreto de bajas (propiedad del guion, ver arriba).
 *   Sin el secreto nadie puede fabricar una firma válida.
 *
 * validarTokenUnsub(email, token):
 *   true solo si el token tiene la forma de hoy y coincide con el correo.
 *   Los tokens de antes de la rotación (16 caracteres) ya no valen.
 *
 * generarUrlUnsub(email):
 *   La liga de baja de cada correo:
 *   https://triggui.com/entendido?email=x@y.com&token=<32 hex>
 *
 * buscarFilaPorEmail(sheet, email):
 *   Busca el índice 1-based de la fila donde aparece el email
 *   (soportando multi-email por celda).
 *   Retorna -1 si no encuentra.
 * ══════════════════════════════════════════════════════════════════════════ */

/* 🔐 El secreto de bajas se lee de las propiedades del guion, una vez por ejecución.
   Si falta o es corto, se detiene con su nombre: nunca cae a otro valor. */
let _SECRETO_BAJAS_CACHE = "";
function secretoBajas_() {
  if (_SECRETO_BAJAS_CACHE) return _SECRETO_BAJAS_CACHE;
  const s = String(PropertiesService.getScriptProperties().getProperty(BAJAS_PROP) || "");
  if (s.length < BAJAS_LARGO_MINIMO) {
    throw new Error("Falta el secreto de bajas: la propiedad del guion «" + BAJAS_PROP + "» no existe o es corta. Corre crearSecretoBajas() una vez.");
  }
  _SECRETO_BAJAS_CACHE = s;
  return s;
}

function generarTokenUnsub(email) {
  const emailNorm = normalizeEmail(email);
  const firma = Utilities.computeHmacSha256Signature(emailNorm, secretoBajas_(), Utilities.Charset.UTF_8);
  let hex = "";
  for (let i = 0; i < firma.length; i++) {
    const b = firma[i] & 0xFF;
    hex += (b < 16 ? "0" : "") + b.toString(16);
  }
  return hex.substring(0, TOKEN_BAJAS_LARGO);
}

function validarTokenUnsub(email, token) {
  if (!email || !token) return false;
  token = String(token);
  if (token.length !== TOKEN_BAJAS_LARGO || !/^[0-9a-f]+$/.test(token)) return false;
  const expected = generarTokenUnsub(email);
  // Comparación constante en tiempo (anti-timing-attack)
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  }
  return diff === 0;
}

/* 🔐 Se corre a mano una vez, desde el editor. Crea el secreto de bajas sin mostrarlo.
   Si ya existe, no lo toca: para rotarlo, primero se borra la propiedad. */
function crearSecretoBajas() {
  const props = PropertiesService.getScriptProperties();
  const actual = String(props.getProperty(BAJAS_PROP) || "");
  if (actual.length >= BAJAS_LARGO_MINIMO) {
    Logger.log("Ya hay un secreto de bajas (" + actual.length + " caracteres); no se cambió. Para rotarlo, borra la propiedad «" + BAJAS_PROP + "» y vuelve a correr esta función.");
    return false;
  }
  // Tres UUID v4 (122 bits aleatorios cada uno) sin guiones: 96 caracteres hex.
  const nuevo = (Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  props.setProperty(BAJAS_PROP, nuevo);
  _SECRETO_BAJAS_CACHE = "";
  Logger.log("Secreto de bajas guardado: " + nuevo.length + " caracteres. El valor no se muestra en ningún lado.");
  return true;
}

/* 🔐 Comprobación sin red y sin mostrar nada secreto: solo verdaderos y falsos. */
function probarSecretoBajas() {
  const prueba = "prueba-de-bajas@triggui.com";
  const t = generarTokenUnsub(prueba);
  const otro = (t.charAt(0) === "0" ? "1" : "0") + t.slice(1);
  const r = {
    largo: t.length === TOKEN_BAJAS_LARGO,
    valida: validarTokenUnsub(prueba, t),
    mismo_correo_con_mayusculas: validarTokenUnsub(" Prueba-De-Bajas@Triggui.com ", t),
    rechaza_un_caracter_distinto: !validarTokenUnsub(prueba, otro),
    rechaza_la_forma_vieja: !validarTokenUnsub(prueba, t.slice(0, 16)),
    rechaza_otro_correo: !validarTokenUnsub("otra-prueba@triggui.com", t)
  };
  Logger.log("probarSecretoBajas: " + JSON.stringify(r));
  return r;
}

/* 🔐 Comprobación en vivo, contra la aplicación web publicada (WEB_APP_URL), con el correo
   de diagnóstico: una firma nueva debe aceptarse y una falsa rechazarse. Usa el cambio de
   idioma al MISMO idioma que ya tiene la fila, así que no cambia nada ni reenvía correo. */
function probarBajasEnVivo() {
  const correo = DIAG_EMAIL;
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const fila = sheet ? buscarFilaPorEmail(sheet, correo) : -1;
  const idioma = fila >= 2 ? leerIdiomaFila(sheet, fila) : "es";
  const base = WEB_APP_URL + "?action=lang&format=json&email=" + encodeURIComponent(correo) + "&l=" + idioma + "&token=";
  const pide = function (token) {
    try {
      return JSON.parse(UrlFetchApp.fetch(base + token, { muteHttpExceptions: true, followRedirects: true }).getContentText());
    } catch (e) {
      return { ok: false, error: "red" };
    }
  };
  const buena = pide(generarTokenUnsub(correo));
  const falsa = pide("0".repeat(TOKEN_BAJAS_LARGO));
  const r = {
    fila_de_diagnostico: fila >= 2,
    firma_nueva_aceptada: buena.ok === true && buena.changed === false && buena.resent === false,
    firma_falsa_rechazada: falsa.ok === false && falsa.error === "token"
  };
  Logger.log("probarBajasEnVivo: " + JSON.stringify(r));
  return r;
}

/**
 * V18m: el link de unsubscribe apunta a triggui.com (no a Apps Script).
 *
 * La página entendido en triggui.com es la que procesa el unsubscribe
 * (hace fetch al Apps Script en background con format=json) y muestra
 * la UI brand-coherent SIN el wrapper feo de Google.
 *
 * El email/token siguen siendo HMAC-protegidos como en V18i.
 *
 * Backwards-compat: doGet del Apps Script todavía acepta requests directos
 * con action=unsubscribe (sin format=json) y retorna HTML legacy. Esto
 * cubre emails viejos que pudieran tener links a la URL anterior.
 */
// 🌐 D4 — selector de idioma (token calcado del unsub; columna dinámica por encabezado)
function colIdioma(sheet) {
  if (_IDIOMA_COL_CACHE > 0) return _IDIOMA_COL_CACHE;
  const lastCol = Math.max(1, sheet.getLastColumn());
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (let i = 0; i < headers.length; i++) {
    if (String(headers[i] || "").trim().toUpperCase() === IDIOMA_HEADER) {
      _IDIOMA_COL_CACHE = i + 1;
      return _IDIOMA_COL_CACHE;
    }
  }
  const nueva = lastCol + 1; // primera columna LIBRE tras la última usada — jamás pisa datos
  sheet.getRange(1, nueva).setValue(IDIOMA_HEADER);
  _IDIOMA_COL_CACHE = nueva;
  return nueva;
}
function generarUrlLang(email, l) {
  const token = generarTokenUnsub(email);
  return "https://triggui.com/idioma?email=" + encodeURIComponent(email) + "&token=" + token + "&l=" + encodeURIComponent(l);
}
function leerIdiomaFila(sheet, rowIdx) {
  try {
    const v = String(sheet.getRange(rowIdx, colIdioma(sheet)).getValue() || "").trim().toLowerCase();
    return (v === "en") ? "en" : "es";
  } catch (e) { return "es"; }
}
function manejarCambioIdioma(email, token, l, format) {
  const json = function (o) {
    return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  };
  const esJson = (String(format || "").toLowerCase() === "json");
  const lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) {}
  try {
    if (!email || !token || !validarTokenUnsub(email, token)) {
      return esJson ? json({ ok: false, error: "token" })
                    : ContentService.createTextOutput("Este enlace ya no sirve. Tu próximo correo de Triggui trae uno nuevo.").setMimeType(ContentService.MimeType.TEXT);
    }
    const idioma = (String(l || "").toLowerCase() === "en") ? "en" : "es";
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return esJson ? json({ ok: false, error: "hoja" }) : ContentService.createTextOutput("—");
    const rowIdx = buscarFilaPorEmail(sheet, email);
    var _nombreLang = "";
    var _previo = "";
    try {
      if (rowIdx >= 2) {
        _nombreLang = sanitizarNombre(sheet.getRange(rowIdx, 1).getValue());
        _previo = leerIdiomaFila(sheet, rowIdx);
      }
    } catch (e) {}
    if (rowIdx >= 2) sheet.getRange(rowIdx, colIdioma(sheet)).setValue(idioma);

    /* 📬 Reenvío en el nuevo idioma. Dos guardas independientes:
       (a) que el idioma haya CAMBIADO de verdad — tocar dos veces no duplica;
       (b) un sello de tiempo propio — el vaivén inglés/español/inglés cambia la
           preferencia todas las veces, pero solo manda UN correo por hora. */
    var reenviado = false;
    var enfriando = false;
    if (rowIdx >= 2 && _previo !== idioma) {
      var _ahora = Date.now();
      var _ultimo = 0;
      try {
        var _v = sheet.getRange(rowIdx, colIdiomaTs(sheet)).getValue();
        if (_v) _ultimo = new Date(_v).getTime() || 0;
      } catch (e) {}
      enfriando = (_ahora - _ultimo) < REENVIO_IDIOMA_ENFRIAMIENTO_MS;
      if (!enfriando) {
        try {
          var r = enviarTrigguiAUno(email, rowIdx, _nombreLang, { motivo: "idioma" });
          reenviado = !!(r && r.ok);
          if (reenviado) sheet.getRange(rowIdx, colIdiomaTs(sheet)).setValue(new Date());
        } catch (e) { reenviado = false; }
      }
    }
    return esJson
      ? json({ ok: true, first_name: _nombreLang, lang: idioma, resent: reenviado, changed: (_previo !== idioma), cooldown: enfriando })
      : renderPaginaIdioma(idioma, _nombreLang);
  } catch (err) {
    Logger.log("❌ lang ERROR: " + err.message);
    return esJson ? json({ ok: false, error: "interno" })
                  : ContentService.createTextOutput("No pudimos guardar tu idioma. Intenta de nuevo en unos minutos.").setMimeType(ContentService.MimeType.TEXT);
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/* 👧 C477: cambiar de perfil desde el correo: una liga firmada, como la del idioma (la misma firma), que abre
   triggui.com/perfil; la página pide confirmar con un botón (los revisores de correo no tocan botones) y llama aquí
   con format=json. A diferencia del idioma, no reenvía nada: vale desde el siguiente correo y no gasta la cuota. */
function generarUrlPerfil_(email, perfil, idioma) {
  return "https://triggui.com/perfil?email=" + encodeURIComponent(email) + "&token=" + generarTokenUnsub(email) +
    "&p=" + encodeURIComponent(perfil) + "&l=" + (idioma === "en" ? "en" : "es");
}

/** doGet(action=perfil): la firma del correo (la misma de la baja y del idioma) y el perfil nuevo. Escribe la columna
 *  PERFIL de la fila (la crea si falta) y no manda nada. Si el correo no está en la hoja, responde igual que si
 *  estuviera (sin cambio), para no decir quién está suscrito. Con format=json responde
 *  { ok, first_name, perfil, changed }; sin él, un texto corto. */
function manejarCambioPerfil_(email, token, p, format) {
  const json = function (o) {
    return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  };
  const texto = function (t) { return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.TEXT); };
  const esJson = (String(format || "").toLowerCase() === "json");
  const lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) {}
  try {
    if (!email || !token || !validarTokenUnsub(email, token)) {
      return esJson ? json({ ok: false, error: "token" }) : texto("Este enlace ya no sirve. Tu próximo correo de Triggui trae uno nuevo.");
    }
    const perfil = perfilNormal_(p);
    if (!perfil) return esJson ? json({ ok: false, error: "parametros" }) : texto("Al enlace le falta el perfil.");
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return esJson ? json({ ok: false, error: "hoja" }) : texto("No pudimos guardar tu cambio. Intenta de nuevo en unos minutos.");
    const rowIdx = buscarFilaPorEmail(sheet, email);
    let nombre = "", previo = perfil;
    if (rowIdx >= 2) {
      try { nombre = sanitizarNombre(sheet.getRange(rowIdx, 1).getValue()); } catch (e) {}
      previo = leerPerfilFila_(sheet, rowIdx);
      sheet.getRange(rowIdx, colPerfil_(sheet, true)).setValue(perfil);
    }
    if (esJson) return json({ ok: true, first_name: nombre, perfil: perfil, changed: previo !== perfil });
    return texto(perfil === "kids" ? "Listo. Desde tu próximo correo recibes Triggui Kids." : "Listo. Desde tu próximo correo recibes Triggui para adultos.");
  } catch (err) {
    Logger.log("❌ perfil ERROR: " + err.message);
    return esJson ? json({ ok: false, error: "interno" }) : texto("No pudimos guardar tu cambio. Intenta de nuevo en unos minutos.");
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/** op.en: la página en inglés. op.miembro: quien paga (la página le avisa que detener los correos no cancela su plan). */
function generarUrlUnsub(email, op) {
  const token = generarTokenUnsub(email);
  return "https://triggui.com/entendido" +
    "?email=" + encodeURIComponent(email) +
    "&token=" + token + (op && op.en ? "&l=en" : "") + (op && op.miembro ? "&m=1" : "");
}

function buscarFilaPorEmail(sheet, email) {
  if (!email) return -1;
  const emailNorm = normalizeEmail(email);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const emailsInRow = parseEmailsFromCell(data[i][2]);
    if (emailsInRow.some(e => normalizeEmail(e) === emailNorm)) {
      return i + 1;  // 1-based para getRange
    }
  }
  return -1;
}

/**
 * V18k: detecta si una fila tiene SUBSCRIBED explícito (consentimiento del form).
 * Incluye RESUSCRITO (porque también es consentimiento renovado vía form).
 * V18l: detecta también SUBSCRIBED_FREE y SUBSCRIBED_MEMBER.
 * @param {Array} rowData - getValues() row
 * @return {boolean}
 */
function isRowSubscribed(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  return status.startsWith("SUBSCRIBED") || status.startsWith("RESUSCRITO");
}

/**
 * V18l: detecta SUBSCRIBED_FREE (incluye legacy "SUBSCRIBED " sin sufijo y RESUSCRITO).
 */
function isRowSubscribedFree(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  if (status.startsWith("SUBSCRIBED_FREE")) return true;
  if (status.startsWith("RESUSCRITO")) return true;
  // Legacy V18k: "SUBSCRIBED " sin sufijo = free implícito
  if (status.startsWith("SUBSCRIBED ") && !status.startsWith("SUBSCRIBED_MEMBER")) return true;
  // Caso borde: status exactamente "SUBSCRIBED" sin nada después
  if (status === "SUBSCRIBED") return true;
  return false;
}

/**
 * V18l: detecta SUBSCRIBED_MEMBER (pagado, marcado manualmente).
 */
function isRowSubscribedMember(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  return status.startsWith("SUBSCRIBED_MEMBER");
}

/**
 * V18k: detecta si una fila es BULK_LEGACY (sin sello, base vieja sin consentimiento).
 * Col O vacía + no UNSUBSCRIBED = base que pegué manualmente.
 * @param {Array} rowData - getValues() row
 * @return {boolean}
 */
function isRowBulkLegacy(rowData) {
  return !isRowSubscribed(rowData) && !isRowUnsubscribed(rowData);
}

// V19 — Constantes para Stripe links (centralizadas)
const STRIPE_LINK_BASICO_129 = "https://buy.stripe.com/7sYeVfgIebeAbqEdHn24007";
const STRIPE_LINK_PREMIUM_149 = "https://buy.stripe.com/8x2dRb4Zw6YkcuIbzf24003";
const STRIPE_LINK_ANUAL_1490 = "https://buy.stripe.com/00w7sN2Ro96s0M0fPv24004";

/** La liga de pago de ESTE correo: con la marca de su perfil y su idioma (client_reference_id, que triggui.com/api/stripe
 *  lee: quien paga desde un correo Kids entra en Kids), la misma marca para la página de gracias (utm_content), Stripe en su
 *  idioma y su correo ya escrito, para que pague con el mismo y su prueba se vuelva su plan en la misma fila.
 *  plano: true para el texto plano; en HTML los «&» van escapados. */
function ligaPago_(base, plano) {
  const en = IDIOMA_ENVIO_ACTUAL === "en";
  const marca = (PERFIL_ENVIO_ACTUAL === "kids" ? "kids" : "adultos") + "-" + (en ? "en" : "es");
  const correo = String(EMAIL_ENVIO_ACTUAL || "").trim();
  const u = base + "?client_reference_id=" + marca + "&utm_content=" + marca + "&locale=" + (en ? "en" : "es-419") +
    (/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(correo) ? "&prefilled_email=" + encodeURIComponent(correo) : "");
  return plano ? u : u.replace(/&/g, "&amp;");
}
const URL_APP_IOS = "https://apps.apple.com/mx/app/triggui/id6752839016";
const URL_APP_ANDROID = "https://play.google.com/store/apps/details?id=com.triggui.app";

/**
 * V21: detecta SUBSCRIBED_MEMBER_129 (pago básico $129 → cap 1/sem).
 * Se evalúa ANTES que isRowSubscribedMember en getCapSemanal,
 * porque "SUBSCRIBED_MEMBER_129" también empieza con "SUBSCRIBED_MEMBER".
 */
function isRowSubscribedMember129(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  return status.startsWith("SUBSCRIBED_MEMBER_129");
}

/* ════════════════════════════════════════════════════════════════════════
 * V19.2 — SALUDOS ROTATIVOS NIVEL DIOS (100 variantes naturales)
 * ════════════════════════════════════════════════════════════════════════
 * No exagerados, no rimbombantes. Sonando cercanos pero no invasivos.
 * Se elige uno aleatoriamente por envío. El nombre se inserta en {NOMBRE}.
 * Si no hay nombre, se eligen variantes sin él (los marcados con asterisco
 * son "sin nombre" amigables).
 * ════════════════════════════════════════════════════════════════════════ */
const SALUDOS_CON_NOMBRE = [
  // Hola (base)
  "Hola {NOMBRE},",
  "Hola, {NOMBRE}.",
  "Hola {NOMBRE}.",
  "Hola otra vez, {NOMBRE}.",
  "Hola de nuevo, {NOMBRE}.",
  "Hola hola, {NOMBRE}.",
  // Hola + pregunta
  "Hola {NOMBRE}, ¿qué tal?",
  "Hola {NOMBRE}, ¿cómo estás?",
  "Hola {NOMBRE}, ¿cómo va?",
  "Hola {NOMBRE}, ¿cómo te va?",
  "Hola {NOMBRE}, ¿qué hay?",
  "Hola {NOMBRE}, ¿qué cuentas?",
  "Hola {NOMBRE}, ¿qué onda?",
  "Hola {NOMBRE}, ¿cómo amaneciste?",
  "Hola {NOMBRE}, ¿todo bien?",
  "Hola {NOMBRE}, ¿cómo has estado?",
  "Hola {NOMBRE}, ¿cómo va todo?",
  "Hola {NOMBRE}, ¿qué tal va tu día?",
  "Hola {NOMBRE}, ¿cómo va tu día?",
  "Hola {NOMBRE}, ¿cómo va tu semana?",
  "Hola {NOMBRE}, ¿qué hay de nuevo?",
  "Hola {NOMBRE}, ¿qué hay de bueno?",
  // Hola + deseo
  "Hola {NOMBRE}, espero que estés bien.",
  "Hola {NOMBRE}, espero estés muy bien.",
  "Hola {NOMBRE}, espero que vaya bien.",
  "Hola {NOMBRE}, espero que te encuentres bien.",
  "Hola {NOMBRE}, un saludo.",
  "Hola {NOMBRE}, te mando un saludo.",
  // Hola con coma intercalada
  "Hola, {NOMBRE}, ¿qué tal?",
  "Hola, {NOMBRE}, ¿cómo estás?",
  "Hola, {NOMBRE}, ¿cómo va?",
  "Hola, {NOMBRE}, ¿qué hay?",
  "Hola, {NOMBRE}, ¿qué tal el día?",
  "Hola, {NOMBRE}, ¿qué tal todo?",
  // Saludos
  "Saludos {NOMBRE},",
  "Saludos, {NOMBRE}.",
  "Saludos {NOMBRE}.",
  "Saludos {NOMBRE}, ¿cómo estás?",
  "Saludos {NOMBRE}, ¿qué tal?",
  "Saludos {NOMBRE}, ¿cómo va?",
  "Saludos {NOMBRE}, ¿qué tal todo?",
  "Saludos {NOMBRE}, ¿qué tal el día?",
  "Saludos, ¿qué tal, {NOMBRE}?",
  "Saludos, ¿cómo va, {NOMBRE}?",
  "Saludos, ¿cómo estás, {NOMBRE}?",
  // Hey / Ey
  "Hey {NOMBRE},",
  "Hey, {NOMBRE}.",
  "Hey {NOMBRE}, ¿qué tal?",
  "Hey {NOMBRE}, ¿cómo va?",
  "Hey {NOMBRE}, ¿cómo estás?",
  "Hey {NOMBRE}, ¿qué onda?",
  "Ey {NOMBRE},",
  "Ey, {NOMBRE}.",
  // ¿Qué tal? variantes
  "¿Qué tal, {NOMBRE}?",
  "¿Qué hay, {NOMBRE}?",
  "¿Qué onda, {NOMBRE}?",
  "¿Cómo estás, {NOMBRE}?",
  "¿Cómo va, {NOMBRE}?",
  "¿Cómo te va, {NOMBRE}?",
  "¿Cómo va todo, {NOMBRE}?",
  "¿Cómo va la semana, {NOMBRE}?",
  "¿Cómo va el día, {NOMBRE}?",
  "¿Cómo amaneciste, {NOMBRE}?",
  "¿Cómo te trata el día, {NOMBRE}?",
  "¿Cómo te trata la semana, {NOMBRE}?",
  "¿Cómo has estado, {NOMBRE}?",
  "¿Cómo te encuentras, {NOMBRE}?",
  "¿Qué tal va todo, {NOMBRE}?",
  "¿Qué tal va el día, {NOMBRE}?",
  "¿Qué tal va la semana, {NOMBRE}?",
  // Qué tal declarativo
  "Qué tal, {NOMBRE}.",
  "Qué hay, {NOMBRE}.",
  "Qué onda, {NOMBRE}.",
  "Qué tal {NOMBRE}, ¿cómo va?",
  "Qué tal {NOMBRE}, ¿cómo estás?",
  "Qué hay {NOMBRE}, ¿cómo va?",
  "Qué hay {NOMBRE}, ¿cómo estás?",
  "Qué onda {NOMBRE}, ¿cómo va?",
  // Buen día
  "Buen día, {NOMBRE}.",
  "Buenos días, {NOMBRE}.",
  "Buenas, {NOMBRE}.",
  "Buen día {NOMBRE}, ¿qué tal?",
  "Buen día {NOMBRE}, ¿cómo va?",
  "Buen día {NOMBRE}, ¿cómo estás?",
  "Buenas, ¿qué tal, {NOMBRE}?",
  "Buenas, ¿cómo estás, {NOMBRE}?",
  // Nombre primero
  "{NOMBRE}, hola.",
  "{NOMBRE}, saludos.",
  "{NOMBRE}, ¿qué tal?",
  "{NOMBRE}, ¿qué hay?",
  "{NOMBRE}, ¿cómo estás?",
  "{NOMBRE}, ¿cómo va?",
  "{NOMBRE}, ¿cómo te va?",
  "{NOMBRE}, ¿qué cuentas?",
  "{NOMBRE}, ¿qué onda?",
  "{NOMBRE}, ¿cómo amaneciste?",
  "{NOMBRE}, ¿cómo has estado?",
  "{NOMBRE}, ¿cómo va todo?",
  "{NOMBRE}, ¿cómo va la semana?",
  "{NOMBRE}, ¿cómo va el día?",
  "{NOMBRE}, qué tal.",
  "{NOMBRE}, qué hay.",
  "{NOMBRE}, buen día.",
  "{NOMBRE}, buenos días."
];

const SALUDOS_SIN_NOMBRE = [
  "Hola,",
  "Hola.",
  "Saludos.",
  "Buen día.",
  "Buenos días.",
  "Buenas.",
  "Hey,",
  "Ey,",
  "¿Qué tal?",
  "¿Qué hay?",
  "¿Qué onda?",
  "¿Cómo va?",
  "¿Cómo estás?",
  "Hola, ¿cómo estás?",
  "Hola, ¿qué tal?"
];

/* ════════════════════════════════════════════════════════════════════════
 * 🌐 D4 v3 — SALUDOS EN INGLÉS INTERNACIONAL
 * Criterio: neutro y legible para nativos y no nativos (Manila, Berlín,
 * Lagos, Chicago). Sin modismos regionales, sin jerga, y SIN saludos por
 * hora del día: el correo aterriza en husos donde sería medianoche.
 * ════════════════════════════════════════════════════════════════════════ */
const SALUDOS_CON_NOMBRE_EN = [
  "Hi {NOMBRE},",
  "Hello {NOMBRE},",
  "Hi {NOMBRE}.",
  "Hello, {NOMBRE}.",
  "Hi again, {NOMBRE}.",
  "Hello again, {NOMBRE}.",
  "Hi there, {NOMBRE}.",
  "{NOMBRE},",
  "Good to see you, {NOMBRE}.",
  "Good to have you here, {NOMBRE}.",
  "Welcome back, {NOMBRE}.",
  "Hope you are well, {NOMBRE}.",
  "Hope all is well, {NOMBRE}.",
  "Hi {NOMBRE}, hope you are well.",
  "Hello {NOMBRE}, hope all is well.",
  "{NOMBRE}, how are things?",
  "{NOMBRE}, how is your week going?",
  "Hi {NOMBRE}. How is everything?",
  "Hello {NOMBRE}. How are you?",
  "Here we are again, {NOMBRE}.",
  "Back with you, {NOMBRE}.",
  "Another week, {NOMBRE}.",
  "One more week, {NOMBRE}.",
  "{NOMBRE}, good to be back.",
  "Hi {NOMBRE}, good to be back.",
  "Hello {NOMBRE}, glad you are here.",
  "{NOMBRE}, glad you are here.",
  "Hi {NOMBRE}, thank you for being here.",
  "{NOMBRE}, thank you for being here.",
  "Hey {NOMBRE},",
  "Hey there, {NOMBRE}."
];
const SALUDOS_SIN_NOMBRE_EN = [
  "Hi,", "Hello,", "Hi there,", "Hello there,", "Hi again,", "Hello again,",
  "Hope you are well.", "Hope all is well.", "How are things?",
  "How is your week going?", "Welcome back.", "Good to see you.",
  "Glad you are here.", "Here we are again.", "Another week."
];

/**
 * V19.2: genera un saludo aleatorio (rotativo cada envío).
 * Si hay nombre → usa array con nombre. Si no → usa fallback sin nombre.
 * sinPregunta: solo los que no preguntan nada, para el lunes que abre con la pregunta de la semana.
 */
function generarSaludoTexto(primerNombre, sinPregunta) {
  const tieneNombre = primerNombre && primerNombre.length > 0;
  const _en = (IDIOMA_ENVIO_ACTUAL === "en");
  const arr = tieneNombre ? (_en ? SALUDOS_CON_NOMBRE_EN : SALUDOS_CON_NOMBRE)
                          : (_en ? SALUDOS_SIN_NOMBRE_EN : SALUDOS_SIN_NOMBRE);
  // Sin pregunta: ni con signos («¿qué tal?») ni sin ellos («Qué onda, Ana.»), y siempre con un saludo completo («Ana,» solo no saluda).
  const caben = sinPregunta ? arr.filter(function (x) { return !/[¿?]|qué (tal|hay|onda)/i.test(x) && x !== "{NOMBRE},"; }) : arr;
  const elegido = caben[Math.floor(Math.random() * caben.length)];
  return tieneNombre ? elegido.replace(/\{NOMBRE\}/g, primerNombre) : elegido;
}

/**
 * V19: cap semanal según estado del trial/consentimiento.
 *   SUBSCRIBED_TRIAL (activo) → 2/semana (28 días, cap completo MEMBER)
 *   SUBSCRIBED_MEMBER          → 2/semana (pago confirmado)
 *   SUBSCRIBED_EXPIRED         → 0 (trial terminó, no pagó)
 *   RESUSCRITO + trial activo  → 2/semana (respeta días originales)
 *   RESUSCRITO + trial expirado → 0
 *   BULK_LEGACY                → 1/semana (sin permiso, conservador)
 *   UNSUBSCRIBED               → 0 (nunca)
 *   Legacy SUBSCRIBED_FREE/SUBSCRIBED → trial-like (28 días desde fecha en status)
 */
function getCapSemanal(rowData) {
  if (isRowUnsubscribed(rowData)) return 0;
  if (isRowSubscribedExpired(rowData)) return 0;
  if (isRowSubscribedMember129(rowData)) return 1;   // V21: $129 básico → 1/sem
  if (isRowSubscribedMember(rowData)) return 2;

  // FREE consentido / RESUSCRITO: 1/sem (nunca más que un $129 que paga) — V21
  if (isRowResuscrito(rowData) || isRowSubscribedFree(rowData)) {
    const dias = trialDiasRestantes(rowData);
    if (dias === -1) return 1;
    return dias > 0 ? 1 : 0;
  }

  // TRIAL, RESUSCRITO, o legacy SUBSCRIBED_FREE: respeta días restantes del trial
  if (isRowSubscribedTrial(rowData) || isRowResuscrito(rowData) || isRowSubscribedFree(rowData)) {
    const dias = trialDiasRestantes(rowData);
    if (dias === -1) return 1;  // no se pudo extraer fecha → tratar como BULK
    return dias > 0 ? 2 : 0;     // trial activo: 2/sem · expirado: 0
  }

  return 1;  // BULK_LEGACY (sin sello)
}

/**
 * V18l: parsea string CSV de timestamps. Filtra inválidos. Devuelve array de ISO strings.
 * Tolerante: maneja Date objects, basura, espacios, comas extras.
 */
function parseTimestamps(cellValue) {
  if (!cellValue && cellValue !== 0) return [];
  const raw = String(cellValue).trim();
  if (!raw) return [];
  return raw.split(",")
    .map(function(s) { return s.trim(); })
    .filter(function(s) { return s.length > 0; })
    .filter(function(s) { return !isNaN(Date.parse(s)); });
}

/**
 * V18l: días calendario desde el timestamp hasta hoy, en timezone del script.
 * Robusto a diferencia horaria. Math.floor para días enteros.
 *
 * Garantías cuántico-quark:
 *   - 7 días exactos → return 7
 *   - 6 días 23h → return 6
 *   - Hoy (mismo día) → return 0
 *   - Timestamp futuro → return negativo (defensivo: tratado como cap activo)
 *   - Timestamp inválido → return Infinity (defensivo: tratado como cap LIBRE)
 */
function daysSinceLocal(timestamp) {
  if (!timestamp) return Infinity;
  const sent = new Date(timestamp);
  if (isNaN(sent.getTime())) return Infinity;

  const tz = Session.getScriptTimeZone();
  // Extraer fecha calendario en timezone del script (YYYY-MM-DD)
  const sentDayStr = Utilities.formatDate(sent, tz, "yyyy-MM-dd");
  const todayStr   = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");

  // Convertir a Date a medianoche local para diff exacto en días
  const sentDay  = new Date(sentDayStr + "T00:00:00");
  const todayDay = new Date(todayStr + "T00:00:00");
  return Math.round((todayDay.getTime() - sentDay.getTime()) / (24 * 60 * 60 * 1000));
}

/**
 * V18l: ¿la fila alcanzó su cap semanal?
 *
 * Lógica:
 *   1. Si cap es 0 (UNSUBSCRIBED) → siempre TRUE (no recibe nunca)
 *   2. Si tiene menos timestamps que cap → FALSE (puede recibir)
 *   3. Quien se apuntó o paga: su semana va de LUNES a domingo. Con «cap» envíos desde este lunes → cap activo.
 *      Contar siete días corridos (como antes) desfasaba para siempre a quien entraba a media semana: su bienvenida
 *      del miércoles le tapaba el lunes, y desde entonces recibía los miércoles y los jueves, no los lunes. El 21 de
 *      diciembre de 2026 había tres personas así en la hoja.
 *   4. La base sin sello: siete días corridos desde su último envío, como siempre.
 */
function hasReachedWeeklyLimit(rowData) {
  const cap = getCapSemanal(rowData);
  if (cap === 0) return true;

  const sends = parseTimestamps(rowData[SENDS_WEEK_COL - 1]);
  if (sends.length < cap) return false;

  if (!isRowBulkLegacy(rowData)) {
    const lunes = lunesDe_(diaLocal_(new Date()));
    return sends.filter(function (s) { return diaLocal_(new Date(s)) >= lunes; }).length >= cap;
  }

  // El más antiguo de los últimos `cap` envíos
  const oldest = sends.slice(-cap)[0];
  const dias = daysSinceLocal(oldest);

  // Si el oldest fue hace < 7 días calendario → CAP ACTIVO
  // Si fue hace >= 7 → AUTOMÁTICAMENTE LIBERADO
  return dias < 7;
}

/**
 * V18l: registra un envío en col P. Mantiene los últimos CAP_MAX_GLOBAL timestamps.
 * Idempotente, anti-corrupción.
 *
 * Garantía: aunque la celda tenga basura, el nuevo timestamp ISO queda al final
 * y se trunca a los últimos N. Estado consistente después de cualquier corrupción previa.
 */
function recordSend(sheet, rowIdx1Based) {
  const range = sheet.getRange(rowIdx1Based, SENDS_WEEK_COL);
  const current = parseTimestamps(range.getValue());
  current.push(new Date().toISOString());
  while (current.length > CAP_MAX_GLOBAL) current.shift();
  range.setValue(current.join(","));
}

/**
 * V19: extrae la fecha de inicio del trial desde el status.
 *
 * Formatos manejados:
 *   "SUBSCRIBED_TRIAL 2026-05-11 13:46"          → "2026-05-11"
 *   "RESUSCRITO 2026-05-30 (era SUBSCRIBED_TRIAL 2026-05-11 ...)"
 *                                                → "2026-05-11" (respeta original)
 *   "SUBSCRIBED_FREE 2026-05-11" (legacy V18l)   → "2026-05-11"
 *   "SUBSCRIBED 2026-05-11" (legacy V18k)        → "2026-05-11"
 *
 * @return string "YYYY-MM-DD" o null si no aplica
 */
function extractFechaInicioTrial(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim();
  if (!status) return null;

  // Caso 1: SUBSCRIBED_TRIAL directo
  if (/^SUBSCRIBED_TRIAL/i.test(status)) {
    const m = status.match(/SUBSCRIBED_TRIAL\s+(\d{4}-\d{2}-\d{2})/i);
    return m ? m[1] : null;
  }

  // Caso 2: RESUSCRITO con histórico → respeta el ORIGINAL (días corren)
  if (/^RESUSCRITO/i.test(status)) {
    // Buscar SUBSCRIBED_TRIAL adentro del paréntesis
    const trialMatch = status.match(/SUBSCRIBED_TRIAL\s+(\d{4}-\d{2}-\d{2})/i);
    if (trialMatch) return trialMatch[1];

    // Legacy: SUBSCRIBED_FREE o SUBSCRIBED genérico
    const legacyMatch = status.match(/SUBSCRIBED(?:_FREE)?\s+(\d{4}-\d{2}-\d{2})/i);
    if (legacyMatch) return legacyMatch[1];

    // Fallback final: fecha del propio RESUSCRITO
    const resMatch = status.match(/^RESUSCRITO\s+(\d{4}-\d{2}-\d{2})/i);
    return resMatch ? resMatch[1] : null;
  }

  // Caso 3: legacy SUBSCRIBED_FREE/SUBSCRIBED → treat como trial
  const legacyMatch = status.match(/^SUBSCRIBED(?:_FREE)?\s+(\d{4}-\d{2}-\d{2})/i);
  if (legacyMatch) return legacyMatch[1];

  return null;
}

/**
 * V19: días restantes del trial (de 28 totales).
 *   Recién creado → ~28
 *   Mitad → ~14
 *   Casi expirado → 1-4
 *   Expirado → 0 o negativo
 *
 * @return number días restantes (puede ser negativo), o -1 si no aplica
 */
function trialDiasRestantes(rowData) {
  const inicio = extractFechaInicioTrial(rowData);
  if (!inicio) return -1;

  const inicioDate = new Date(inicio + "T00:00:00");
  const quedan = 28 - daysSinceLocal(inicioDate);
  return quedan === -1 ? -2 : quedan;   // -1 quiere decir «sin fecha»; el día 29 de una prueba es «vencida»
}

/**
 * V19: detecta SUBSCRIBED_TRIAL (form gratis con trial 28 días).
 */
function isRowSubscribedTrial(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  return status.startsWith("SUBSCRIBED_TRIAL");
}

/**
 * V19: detecta SUBSCRIBED_EXPIRED (trial caducó, no pagó).
 */
function isRowSubscribedExpired(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  return status.startsWith("SUBSCRIBED_EXPIRED");
}

/**
 * V19: detecta RESUSCRITO (volvió tras unsub).
 */
function isRowResuscrito(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  return status.startsWith("RESUSCRITO");
}

/**
 * V19: ¿debe marcarse como EXPIRED automáticamente?
 * Auto-detecta trials caducados durante el masivo.
 */
function debeMarcarseExpired(rowData) {
  if (isRowSubscribedMember(rowData)) return false;  // member nunca expira
  if (isRowUnsubscribed(rowData)) return false;       // unsubscribed ya tiene su estado
  if (isRowSubscribedExpired(rowData)) return false;  // ya expired
  if (isRowBulkLegacy(rowData)) return false;         // bulk no tiene trial

  // Tiene fecha de inicio? evalúa días restantes
  const dias = trialDiasRestantes(rowData);
  return dias !== -1 && dias <= 0;  // expirado si dias=0 o negativo
}

/**
 * V19: ¿es el último mensaje del trial?
 * Si días restantes ≤ 4, próximo envío (cap 2/sem) probablemente NO llegará.
 */
function esUltimoMensajeTrial(rowData) {
  if (isRowSubscribedMember(rowData)) return false;
  if (isRowUnsubscribed(rowData)) return false;
  if (isRowSubscribedExpired(rowData)) return false;
  if (isRowBulkLegacy(rowData)) return false;
  const dias = trialDiasRestantes(rowData);
  return dias > 0 && dias <= 4;
}

/**
 * V18i: detecta si una fila está unsubscribed según col O.
 * @param {Array} rowData - getValues() row
 * @return {boolean}
 */
function isRowUnsubscribed(rowData) {
  const status = String((rowData[UNSUBSCRIBE_COL - 1] || "")).trim().toUpperCase();
  return status.startsWith("UNSUBSCRIBED");
}


function sanitizarNombre(raw) {
  if (!raw) return "";
  let s = String(raw).trim();
  if (!s) return "";
  if (s.length > 30) return "";                          // muy largo = basura

  // Descartar HTML/JS injection
  if (/<|>|script|javascript/i.test(s)) return "";

  // Descartar SOLO si todo el string es un email completo
  // (no descartar "Badir!@#$%" porque tiene @ pero no es email)
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "";

  // Tomar primer token alfabético (Unicode-aware, soporta tildes)
  const match = s.match(/^[\p{L}]+/u);
  if (!match) return "";                                 // sin letras = solo símbolos/números

  let primer = match[0];
  if (primer.length < 2) return "";                      // 1 letra = sospechoso
  if (primer.length > 20) return "";                     // muy largo

  // Capitalizar: primera mayúscula, resto minúsculas
  primer = primer.charAt(0).toUpperCase() + primer.slice(1).toLowerCase();
  return primer;
}


/** El correo base de un perfil y un idioma (los del envío), con los lugares {{…}} que cada persona llena (piezasDeFila_).
 *  opciones.libro: un libro ya elegido (el segundo correo de la semana, la víspera); entonces no se lee ningún catálogo.
 *  Regresa { ok, libro, subject, vista, finalHTML, finalPlain, inlineImages } o { ok: false, reason }. */
function prepararEmailParaEnvio(opciones) {
  const c = TRIGGUI_STYLE_CONFIG;
  // 👧 C477: el perfil del envío (PERFIL_ENVIO_ACTUAL) decide el catálogo: contenido_kids.json o contenido_manual.json.
  const kidsEnvio = (PERFIL_ENVIO_ACTUAL === "kids");
  const archivo = kidsEnvio ? "contenido_kids.json" : "contenido_manual.json";
  const forzado = (opciones && opciones.libro) || null;

  let libro = forzado;
  if (!libro) {
    // 1. Cargar el catálogo del perfil
    let libros = [];
    try {
      const resp = UrlFetchApp.fetch(kidsEnvio ? CONTENIDO_KIDS_URL : CONTENIDO_URL);
      if (resp.getResponseCode() !== 200) {
        return { ok: false, reason: `HTTP ${resp.getResponseCode()} al leer ${archivo}` };
      }
      const json = JSON.parse(resp.getContentText("UTF-8"));
      libros = Array.isArray(json?.libros) ? json.libros : [];
    } catch (e) {
      return { ok: false, reason: `Error leyendo ${archivo}: ` + e.message };
    }

    if (!libros.length) return { ok: false, reason: `${archivo} sin libros` };

    // 2. libros[0] (más reciente cronológicamente)
    libro = libros[0];
  }

  // 3. Validar
  const validacion = validarLibroEmail(libro);
  if (!validacion.ok) {
    return { ok: false, reason: (forzado ? "el libro elegido" : `libros[0] de ${archivo}`) + " inválido: " + validacion.reason };
  }

  // 4. Portada inline
  const portadaUrl = getPortadaURL(libro);
  let portadaRef = "", inlineImages = {};
  if (portadaUrl) {
    const blob = fetchPortadaBlob(portadaUrl);
    if (blob) {
      inlineImages["portadaTriggui"] = blob;
      portadaRef = "cid:portadaTriggui";
    } else {
      portadaRef = portadaUrl;
    }
  }

  // 5. Logo Triggui inline
  Object.assign(inlineImages, logoEnLinea_());

  // 6. Las frases, el documento y el asunto. El asunto es la frase que abre (rol «abrir»); un libro sin frases, el título de su
  //    tarjeta. El remitente ya dice «Triggui»: el asunto no lo repite, ni lleva número de edición.
  const frases = frasesDelCorreo_(libro);
  const tarjeta = (IDIOMA_ENVIO_ACTUAL === "en" && libro.tarjeta_en && libro.tarjeta_en.titulo) ? libro.tarjeta_en : (libro.tarjeta || {});
  const subject = sanitizeParagraph(frases.asunto || tarjeta.titulo || libro.titulo || (IDIOMA_ENVIO_ACTUAL === "en" ? "An idea from a great book" : "Una idea de un gran libro"))
    .replace(/\s+/g, " ").trim();
  Logger.log(`✨ Correo base ${PERFIL_ENVIO_ACTUAL} (${IDIOMA_ENVIO_ACTUAL}): «${libro.titulo}» · asunto: ${subject}`);

  // La vista previa: lo que se lee en la bandeja junto al asunto (sin la frase, el subtítulo de la tarjeta). El lunes la da la pregunta de la semana (piezasDeFila_).
  const vista = sanitizeParagraph(frases.vista || tarjeta.subtitulo || tarjeta.titulo || "").replace(/\s+/g, " ").trim().slice(0, 140);
  return {
    ok: true,
    libro,
    subject,
    vista,
    finalHTML: renderTarjetaEditorial(libro, portadaRef, frases),
    finalPlain: "{{VISTA}}{{SALUDO}}{{PRIMERO}}{{PUERTAS}}{{AVISO}}" + buildPlainTextBody(libro) + "{{PREGUNTA}}{{CAJA}}{{KIDS}}" + piePlano_(),
    inlineImages
  };
}


/* ════════════════════ ENVÍO AUTOMÁTICO TRAS SUSCRIPCIÓN V18h ═════════════
 *
 * V18h NIVEL DIOS DELIVERABILITY: envía con MÁXIMA tasa de entrega a Inbox.
 *
 * Mejoras V18h sobre V18g:
 *   - Acepta nombreDestinatario para personalización completa
 *   - Usa "name: 'Triggui'" para que el remitente diga "Triggui" (no "badirnakid")
 *   - Usa "replyTo: hola@triggui.com" si está configurado en CONFIG
 *   - Subject personalizado con nombre
 *
 * Args:
 *   email:                string con el email del nuevo suscriptor
 *   rowIdx:               índice 1-based de la fila
 *   nombreDestinatario:   string opcional, primer nombre para personalización
 *
 * Returns: { ok: bool, reason: string }
 * ══════════════════════════════════════════════════════════════════════════ */
function enviarTrigguiAUno(email, rowIdx, nombreDestinatario, opciones) {
  const op = opciones || {};
  // 🌐 D4: el idioma del suscriptor gobierna todo el envío (tarjeta, asunto y ajustes)
  // 👧 C477: y su perfil, el catálogo (correo Kids o de adultos). opciones.libro y opciones.etiqueta: el segundo correo.
  // ✉️ opciones.motivo: por qué le llega («alta», «pago», «regreso», «cambio», «idioma», «segundo»); lo dice su saludo.
  EMAIL_ENVIO_ACTUAL = email || "";
  let fila = null, enc = [];
  try {
    const _sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    IDIOMA_ENVIO_ACTUAL = _sh ? leerIdiomaFila(_sh, rowIdx) : "es";
    PERFIL_ENVIO_ACTUAL = (_sh && rowIdx >= 2) ? leerPerfilFila_(_sh, rowIdx) : "adultos";
    if (_sh && rowIdx >= 2) {
      const ancho = Math.max(1, _sh.getLastColumn());
      enc = _sh.getRange(1, 1, 1, ancho).getValues()[0];
      fila = _sh.getRange(rowIdx, 1, 1, ancho).getValues()[0];
    }
  } catch (e) { IDIOMA_ENVIO_ACTUAL = "es"; PERFIL_ENVIO_ACTUAL = "adultos"; fila = null; }
  // 🌒 C831: la vista previa de la víspera no tiene fila; pide el correo de su catálogo.
  if (op.perfil === "kids" || op.perfil === "adultos") PERFIL_ENVIO_ACTUAL = op.perfil;
  // 1. Verificar quota Gmail
  const remainingQuota = MailApp.getRemainingDailyQuota();
  if (remainingQuota < 5) {
    return { ok: false, reason: `Sin quota Gmail (restantes: ${remainingQuota})` };
  }

  // 2. El correo base y lo de esta persona. Con varios correos en la celda, el saludo va sin nombre (C477).
  const prep = prepararEmailParaEnvio(op);
  if (!prep.ok) return prep;
  const varios = op.sinNombre || (fila && parseEmailsFromCell(fila[2]).length > 1);
  const nombre = varios ? "" : sanitizarNombre((fila && fila[0]) || nombreDestinatario);
  const piezas = piezasDeFila_({ fila: fila, enc: enc, correo: email, nombre: nombre, libro: prep.libro, vista: prep.vista, motivo: op.motivo || "", pregunta: op.pregunta || null });

  // 3. Enviar con headers nivel dios deliverability
  try {
    const sendOptions = {
      htmlBody: ponerPiezas_(prep.finalHTML, piezas.html).replace(/\{\{[A-Z_]+\}\}/g, ""),
      inlineImages: prep.inlineImages,
      name: REMITENTE_DISPLAY_NAME,        // "Triggui" en lugar de "badirnakid"
      replyTo: REMITENTE_REPLY_TO          // hola@triggui.com (configurable)
    };
    // C477, paso 3: opciones.para manda a todos los correos de la fila (las ligas son del primero, como el lunes).
    GmailApp.sendEmail(op.para || email, piezas.asunto || prep.subject, ponerPiezas_(prep.finalPlain, piezas.plano).replace(/\{\{[A-Z_]+\}\}/g, ""), sendOptions);
  } catch (e) {
    return { ok: false, reason: "Error sendEmail: " + e.message };
  }

  let _historia = null;   // C477, paso 3: si la historia (LIBROS) quedó anotada
  // 4. Marcar tracking en la fila. C477, paso 3: la historia (LIBROS) siempre; las columnas J a N, que son las del
  // lunes («ya recibió este libro»), no con el segundo correo (opciones.soloHistoria).
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (sheet && rowIdx >= 2) _historia = anotarLibroEnviado_(sheet, rowIdx, prep.libro);
    if (sheet && rowIdx >= 2 && !op.soloHistoria) {
      sheet.getRange(rowIdx, 10).setValue(prep.libro.titulo);
      sheet.getRange(rowIdx, 11).setValue(prep.libro.autor || "");
      sheet.getRange(rowIdx, 12).setValue(toPlainTextFromTokens(prep.libro.tarjeta.parrafoBot || "").slice(0, 200));
      sheet.getRange(rowIdx, 13).setValue(new Date());
      const _num = formatEdicionNumero(prep.libro._edicion_numero);
      const _kids = (PERFIL_ENVIO_ACTUAL === "kids") ? "Kids " : "";   // como el lunes: «#113 Kids»
      sheet.getRange(rowIdx, 14).setValue(((_num ? "#" + _num + " " + _kids : _kids) + (op.etiqueta || "(auto-bienvenida)")).trim());
    }
  } catch (e) {
    Logger.log("⚠️ Error marcando tracking: " + e.message);
  }

  return { ok: true, libro: prep.libro.titulo, edicion: prep.libro._edicion_numero, perfil: PERFIL_ENVIO_ACTUAL, historia: _historia };
}


/* ═══════════════════════ EL ALTA DEL FORMULARIO (21 de diciembre de 2026) ════════════════════
 * Lo que se contesta (result) es lo que pasó de verdad, y la página lo dice tal cual (sitio.js de triggui.com):
 *   new                 empieza su prueba de 28 días; también quien estaba en la base vieja, sin sello, y ahora la pide
 *   already_active      ya recibe y pidió lo mismo
 *   cambio              ya recibe y la pidió desde la otra página: su perfil cambia (Kids o adultos) y le llega la de hoy
 *   reactivated         se había dado de baja y vuelve · reactivated_capped: el de esta semana ya le había llegado
 *   trial_ended         su prueba ya terminó: la página lo lleva a los planes y la hoja no cambia
 *   invalid_email · lock_timeout · error   la página pide intentarlo otra vez, con sus datos puestos
 * correo: si salió el de hoy (si no, por la cuota de Google, le llega con el envío de la mañana). wa: si salió su mensaje de
 * WhatsApp (solo con la casilla marcada: uno solo, en ese momento). perfil: el que le quedó. */

/** El único WhatsApp de la prueba, si marcó la casilla. Se llama al final, con la fila ya como queda. true si salió. */
function altaWhatsApp_(sheet, fila, telFila, params, lang) {
  if (params.wa_ok !== "1") return false;
  try {
    const w = waPermisoFormulario_(sheet, fila, telFila, params.phone || "", lang, true);
    Logger.log(`💬 doPost lead: WhatsApp en fila ${fila}: ${JSON.stringify(w)}`);
    return !!(w.mensaje && w.mensaje.ok && w.mensaje.motivo === "mandada");
  } catch (e) { Logger.log("⚠️ doPost lead: WhatsApp: " + e.message); return false; }
}

/** Alguien que no estaba en la hoja: fila nueva con su prueba, su idioma y su perfil antes de la bienvenida. */
function altaNueva_(sheet, email, perfilPedido, params) {
  const fechaStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
  const lang = params.lang === "en" ? "en" : "es", nombre = params.first_name || "";
  sheet.appendRow([
    nombre,
    params.last_name || "",
    email,
    "'" + (params.phone || ""),      // prefijo apóstrofe (preserva formato +52...)
    params.source || "desconocido",
    new Date(),
    params.utm_source || "",
    params.utm_medium || "",
    params.utm_campaign || "",
    "",                              // J Libro (lo llena enviarTrigguiAUno)
    "",                              // K Autor
    "",                              // L Frases
    "",                              // M Fecha envío
    "",                              // N Edición
    `SUBSCRIBED_TRIAL ${fechaStr}`,  // O Status — V19 trial 28 días
    ""                               // P Envíos semana (V18l, vacía = nunca recibió)
  ]);
  const fila = sheet.getLastRow();   // 1-based
  // 🌐 La página en inglés manda lang=en y la de Kids perfil=kids: la bienvenida, los lunes y el WhatsApp ya salen así.
  if (lang === "en") {
    try { sheet.getRange(fila, colIdioma(sheet)).setValue("en"); } catch (e) { Logger.log("⚠️ doPost lead: no pude marcar inglés: " + e.message); }
  }
  if (perfilPedido === "kids") {
    try { sheet.getRange(fila, colPerfil_(sheet, true)).setValue("kids"); } catch (e) { Logger.log("⚠️ doPost lead: no pude marcar el perfil Kids: " + e.message); }
  }
  const envio = enviarTrigguiAUno(email, fila, nombre, { motivo: "alta" });
  if (envio.ok) recordSend(sheet, fila);   // V18l: cuenta en su semana
  else Logger.log(`⚠️ doPost lead: bienvenida NO enviada — ${envio.reason}`);   // le llega con el envío de la mañana
  return { result: "new", correo: !!envio.ok, wa: altaWhatsApp_(sheet, fila, params.phone || "", params, lang), perfil: perfilPedido === "kids" ? "kids" : "adultos" };
}

/** Alguien que ya estaba en la hoja (fila i de data, desde 0). Llenar el formulario es pedirlo de nuevo.
 *  La prueba es una por persona: 28 días desde que se apuntó en el formulario. Quien venía de la base vieja nunca la tuvo
 *  (esas filas no traen origen en la columna E), así que la empieza hoy, también si se había dado de baja de esos correos. */
function altaDeConocido_(sheet, data, i, email, perfilPedido, params) {
  const fila = i + 1, f = data[i], status = String(f[UNSUBSCRIBE_COL - 1] || "").trim(), nombre = params.first_name || "";
  const perfilAntes = perfilDeFila_(f, data[0] || []), perfil = perfilPedido || perfilAntes, cambia = perfil !== perfilAntes;
  let lang = "es", telFila = f[3];
  try { lang = leerIdiomaFila(sheet, fila) || "es"; } catch (e) {}
  const manda = function (cuenta, motivo) {
    const envio = enviarTrigguiAUno(email, fila, nombre, { motivo: motivo });
    if (envio.ok && cuenta) recordSend(sheet, fila);
    if (!envio.ok) Logger.log(`⚠️ doPost lead: el de hoy NO salió en fila ${fila} — ${envio.reason}`);
    return !!envio.ok;
  };
  const dice = function (result, correo) {
    return { result: result, correo: correo, wa: altaWhatsApp_(sheet, fila, telFila, params, lang), perfil: perfil };
  };
  const seTermino = { result: "trial_ended", correo: false, wa: false, perfil: perfilAntes };   // la hoja no cambia: la página lo lleva a los planes
  if (isRowSubscribedExpired(f) || debeMarcarseExpired(f)) return seTermino;

  // Se había dado de baja, o estaba en la base vieja sin sello: empieza (o sigue) su prueba, con los datos que acaba de escribir.
  const deBaja = isRowUnsubscribed(f);

  // Pagaba, detuvo los correos y vuelve: su plan nunca se canceló (si se cancela, stripeBaja_ quita la marca), así que recupera
  // el suyo. Sin esto, la página lo mandaría a pagar otra vez.
  const eraMiembro = deBaja ? /\(era (SUBSCRIBED_MEMBER(?:_129)?)\b/i.exec(status) : null;
  if (eraMiembro) {
    sheet.getRange(fila, UNSUBSCRIBE_COL).setValue(eraMiembro[1].toUpperCase() + " " + diaLocal_(new Date()) + " (volvió; su plan seguía activo)");
    if (cambia) sheet.getRange(fila, colPerfil_(sheet, true)).setValue(perfil);
    const desde = lunesDe_(diaLocal_(new Date()));
    if (!cambia && parseTimestamps(f[SENDS_WEEK_COL - 1]).some(function (s) { return diaLocal_(new Date(s)) >= desde; })) return dice("reactivated_capped", false);
    return dice("reactivated", manda(true, "regreso"));
  }
  if (deBaja || isRowBulkLegacy(f)) {
    const tuvoPrueba = !!String(f[4] || "").trim() || /SUBSCRIBED_(TRIAL|MEMBER|EXPIRED|FREE)/i.test(status.replace(/^UNSUBSCRIBED/i, ""));
    const seApunto = tuvoPrueba ? fechaDeAlta_(f) : null;
    if (seApunto && daysSinceLocal(seApunto) >= 28) return seTermino;
    const ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
    sheet.getRange(fila, UNSUBSCRIBE_COL).setValue("SUBSCRIBED_TRIAL " + (seApunto ? diaLocal_(seApunto) : ahora) +
      " (" + (deBaja ? "volvió " + ahora : "ya estaba en la base") + (status ? "; era " + status.slice(0, 60) : "") + ")");
    if (nombre) sheet.getRange(fila, 1).setValue(nombre);
    if (params.last_name) sheet.getRange(fila, 2).setValue(params.last_name);
    if (params.phone) { telFila = params.phone; sheet.getRange(fila, 4).setValue("'" + params.phone); }
    const pide = params.lang === "en" ? "en" : "es";
    if (pide !== lang) { lang = pide; sheet.getRange(fila, colIdioma(sheet)).setValue(pide); }
    if (cambia) sheet.getRange(fila, colPerfil_(sheet, true)).setValue(perfil);
    if (!deBaja) return dice("new", manda(true, "alta"));
    const lunes = lunesDe_(diaLocal_(new Date()));
    const yaLeLlego = parseTimestamps(f[SENDS_WEEK_COL - 1]).some(function (s) { return diaLocal_(new Date(s)) >= lunes; });
    if (yaLeLlego && !cambia) return dice("reactivated_capped", false);   // el de esta semana ya lo tiene
    sheet.getRange(fila, 10).setValue("");   // la columna J vacía: recibe el de hoy como nuevo
    return dice("reactivated", manda(true, "regreso"));
  }

  // Ya recibe. Si la pidió desde la otra página, su perfil cambia y le llega la de hoy (sin contar en su semana).
  if (!cambia) return dice("already_active", false);
  sheet.getRange(fila, colPerfil_(sheet, true)).setValue(perfil);
  return dice("cambio", manda(false, "cambio"));
}

/** Un alta que tronó: a Badir le llega quién fue y qué pasó. Nunca truena. */
function avisarAltaFallida_(p, err) {
  try {
    if (p.action || !p.email || MailApp.getRemainingDailyQuota() < 1) return;   // solo el formulario; los puentes avisan por su cuenta
    const v = function (x) { return String(x || "").replace(/\s+/g, " ").trim().slice(0, 80); };
    MailApp.sendEmail(DIAG_EMAIL, "Triggui: un alta no se pudo guardar",
      "Alguien llenó el formulario y algo falló; la página le pidió intentarlo otra vez. Si no aparece en la hoja en unos minutos, agrégalo tú.\n\n" +
      "Nombre: " + v(p.first_name) + " " + v(p.last_name) + "\nCorreo: " + v(p.email) + "\nTeléfono: " + v(p.phone) +
      "\nPágina: " + (v(p.perfil) || "adultos") + ", " + (v(p.lang) || "es") + "\nQué falló: " + v(err && err.message));
  } catch (e) { Logger.log("⚠️ No pude avisar del alta fallida: " + e.message); }
}


/* ═══════════════════════ doPost — ENTRY POINT WEB APP ════════════════════
 *
 * V18g NIVEL DIOS CUÁNTICO-QUARK: recibe los formularios de triggui.com y la
 * app móvil. Es el reemplazo del Apps Script de captación viejo.
 *
 * Rutas:
 *   action=like  → escribe en sheet "Likes" (sagrado, intacto de captación viejo)
 *   default (lead) → escribe en "Triggui Emails Prueba" + envía bienvenida
 *
 * Quien ya estaba en la hoja: altaDeConocido_, arriba (nunca una fila de más).
 *
 * Defensas:
 *   - LockService previene race conditions de 2 forms simultáneos
 *   - Validación de email antes de cualquier acción
 *   - Try/catch global → contesta «error»: la página pide intentarlo otra vez y a Badir le llega quién fue
 *
 * Configuración para deploy:
 *   Apps Script → Deploy → New deployment
 *   Type: Web app
 *   Execute as: Me (badir)
 *   Who has access: Anyone
 * ══════════════════════════════════════════════════════════════════════════ */
function doPost(e) {
  // Lock para evitar race conditions entre formularios simultáneos
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);  // espera hasta 10s si hay otro lock activo
  } catch (lockErr) {
    Logger.log("⚠️ doPost: no se pudo obtener lock — " + lockErr.message);
    return ContentService.createTextOutput(JSON.stringify({ result: "lock_timeout" }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || "lead";

    // ─── WhatsApp de los lunes: el puente desde triggui.com/api/wa (bajas, estados y botones; con su clave) ───
    if (action === "wa_puente") {
      return ContentService.createTextOutput(JSON.stringify(waPuente_(params)))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // ─── 🌀 C843: la puerta de la Espiral pide la clave de un miembro (siempre la misma respuesta) ───
    if (action === "espiral_reenviar") {
      return ContentService.createTextOutput(JSON.stringify(espiralReenviar_(params)))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // ─── Stripe: el puente desde triggui.com/api/stripe (altas, renovaciones, bajas y cobros fallidos; con su clave) ───
    if (action === "stripe_puente") {
      return ContentService.createTextOutput(JSON.stringify(stripePuente_(params)))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // ─── RUTA 1: LIKE (App móvil) — preservada exactamente del captación viejo ───
    if (action === "like") {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheetLikes = ss.getSheetByName("Likes");
      if (!sheetLikes) sheetLikes = ss.insertSheet("Likes");

      const fecha = new Date();
      const libro = params.book || "Desconocido";
      const autor = params.author || "Desconocido";
      const frases = params.phrases || "";
      const racha = params.streak || "0";
      const totalLibros = params.total_books || "0";
      const dispositivo = params.platform || "Web";
      const conceptos = params.concepts || "0";
      const origen = params.source || "Desconocido";
      const tipoUsuario = (parseInt(totalLibros) > 1) ? "Recurrente" : "Nuevo";

      sheetLikes.appendRow([fecha, libro, autor, frases, racha, totalLibros, dispositivo, conceptos, tipoUsuario, origen]);

      return ContentService.createTextOutput(JSON.stringify({ result: "success" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // ─── RUTA 2: LEAD (Landing triggui.com) — V18g NIVEL DIOS ──────────────
    // PORTON ANTIBOT V2: honeypot lleno, sin t0, o envio <3s = maquina.
    // Senuelo identico al "new" real (nombre capitalizado incluido):
    // el bot recibe exactamente lo que recibe un humano. Cero escritura.
    // C844: los 3 segundos se miden con «dt», el tiempo con la página abierta medido con el reloj del propio teléfono.
    // «t0» comparaba dos relojes (el del teléfono y el de Google) y rechazaba en silencio a quien tiene el suyo
    // adelantado. Sin «dt» (una página vieja en la caché), se mide como antes; y sin «t0» sigue siendo máquina.
    const hpWeb = params.website || "";
    const t0Bot = parseInt(params.t0 || "0", 10);
    const dtTxt = String(params.dt == null ? "" : params.dt).trim();
    const dtBot = /^\d{1,9}$/.test(dtTxt) ? parseInt(dtTxt, 10) : -1;
    const muyRapido = dtBot >= 0 ? dtBot < 3000 : (Date.now() - t0Bot) < 3000;
    if (hpWeb || !t0Bot || muyRapido) {
      Logger.log("🚪 PORTON: rechazo silencioso — hp:" + (hpWeb ? "1" : "0") + " t0:" + t0Bot + " dt:" + (dtBot >= 0 ? dtBot : "no"));
      return ContentService.createTextOutput(JSON.stringify({
        first_name: sanitizarNombre(params.first_name) || "", result: "new", correo: true, wa: false, perfil: perfilNormal_(params.perfil) || "adultos"
      })).setMimeType(ContentService.MimeType.JSON);
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheetLeads = ss.getSheetByName(SHEET_NAME);

    if (!sheetLeads) {
      sheetLeads = ss.insertSheet(SHEET_NAME);
      sheetLeads.appendRow([
        "Nombre", "Apellido", "Email", "Teléfono", "Source", "Fecha",
        "UTM Source", "UTM Medium", "UTM Campaign",
        "Libro", "Autor", "Frases", "Fecha envío", "Edición"
      ]);
    }

    // Validar email
    const email = (params.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Logger.log("⚠️ doPost lead: email inválido — " + JSON.stringify(params));
      return ContentService.createTextOutput(JSON.stringify({ result: "invalid_email" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Qué página lo pide: «kids» (perfil=kids, o «kids» en sus utm), «adultos» (la portada) o "" (una página vieja en caché).
    const perfilPedido = perfilNormal_(params.perfil) ||
      (/(^|[^a-z])kids([^a-z]|$)/i.test([params.utm_source, params.utm_medium, params.utm_campaign].join(" ")) ? "kids" : "");
    const data = sheetLeads.getDataRange().getValues();
    let r = null;
    for (let i = 1; i < data.length && !r; i++) {
      if (parseEmailsFromCell(data[i][2]).some(e => e.toLowerCase() === email)) r = altaDeConocido_(sheetLeads, data, i, email, perfilPedido, params);
    }
    if (!r) r = altaNueva_(sheetLeads, email, perfilPedido, params);
    Logger.log(`📝 doPost lead: ${r.result} · correo ${r.correo} · WhatsApp ${r.wa} · ${r.perfil}`);
    return ContentService.createTextOutput(JSON.stringify(Object.assign({ first_name: sanitizarNombre(params.first_name) || "" }, r)))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    Logger.log("❌ doPost ERROR GLOBAL: " + err.message + " | stack: " + err.stack);
    // Antes contestaba «new» y la persona veía «Listo» sin haber quedado. Ahora la página le pide intentarlo otra vez con sus
    // datos puestos, y a Badir le llega quién fue, para no perderlo.
    avisarAltaFallida_((e && e.parameter) || {}, err);
    return ContentService.createTextOutput(JSON.stringify({ result: "error" })).setMimeType(ContentService.MimeType.JSON);

  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}


/* ═══════════════════════ doGet — Web App entry GET V18i ════════════════════
 *
 * V18i NIVEL DIOS: maneja 2 rutas vía GET:
 *
 *   1. ?action=unsubscribe&email=X&token=Y
 *      → Valida token HMAC
 *      → Marca col O = "UNSUBSCRIBED [fecha]" en la fila del email
 *      → Retorna página HTML minimalista: "Entendido."
 *
 *   2. (sin parámetros) o cualquier otra GET
 *      → Retorna mensaje de diagnóstico (Web App vivo)
 *
 * Defensas:
 *   - Token HMAC anti-spoofing
 *   - LockService para evitar race conditions con doPost
 *   - Try/catch global → un error se contesta como error («interno»), nunca como «Entendido»
 *   - Firma válida de un email que ya no está en la hoja → "Entendido." (no recibe nada)
 *   - Si ya está unsubscribed → "Entendido." igual (idempotente)
 *   - Firma vieja o inválida, o datos incompletos → se dice («token», «parametros»)
 * ══════════════════════════════════════════════════════════════════════════ */
function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const action = params.action || "";
  const format = params.format || "html";

  // ─── Ruta diagnóstico (protegida por DIAG_TOKEN en Propiedades) ──────
  if (action === "diag") {
    return rutaDiagnostico(params);
  }

  // ─── Sala de envío (triggui.com/wa): lista de WhatsApp con la MISMA elegibilidad del lunes ──
  if (action === "lista_wa") {
    return ContentService.createTextOutput(JSON.stringify(listaWhatsApp_(params.clave || "")))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // ─── Ruta unsubscribe ────────────────────────────────────────────────
  if (action === "lang") {
    return manejarCambioIdioma(params.email || "", params.token || "", params.l || "", format);
  }
  if (action === "perfil") {
    return manejarCambioPerfil_(params.email || "", params.token || "", params.p || "", format);
  }
  if (action === "unsubscribe") {
    return manejarUnsubscribe(params.email || "", params.token || "", format);
  }
  if (action === "nuevo_enlace") {
    return ContentService.createTextOutput(JSON.stringify(mandarEnlaceNuevoDeBaja_(params.email || "")))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // ─── Default: diagnóstico Web App ────────────────────────────────────
  return ContentService.createTextOutput(
    "🌒 Triggui Apps Script V25: endpoint activo (22 de diciembre de 2026: primero el libro, una sola caja y los ajustes al final).\n" +
    "POST: captación + bienvenida automática.\n" +
    "GET ?action=unsubscribe&email=X&token=Y[&format=json]: dar de baja.\n" +
    "GET sin params: este mensaje."
  ).setMimeType(ContentService.MimeType.TEXT);
}


/* ════════════════════ MANEJAR UNSUBSCRIBE V18m ═══════════════════════════
 *
 * Procesa el click en «Dejar de recibir estos correos».
 * «Entendido» solo si la baja quedó (o si la firma es válida y el email ya no está en
 * la hoja). Firma vieja o inválida, datos incompletos y error interno se dicen como tales.
 *
 * V18m: agrega soporte para format=json. Cuando el caller es triggui.com/entendido
 * (página estática que hace fetch en background), pasa format=json y recibe
 * { ok: true, first_name: "Badir" }. La página estática renderiza brand-coherent
 * sin el wrapper feo de Google.
 *
 * Backwards-compat: si format != "json", retorna HTML legacy (para emails viejos
 * con links que apuntaban directo al Apps Script).
 *
 * Args:
 *   email: string del email a desuscribir
 *   token: HMAC del email (valida que la URL no fue manipulada)
 *   format: "json" para frontend triggui.com, "html" (default) para legacy
 *
 * Returns:
 *   - HtmlOutput con página "Entendido" si format="html"
 *   - TextOutput JSON {ok, first_name} si format="json"
 * ══════════════════════════════════════════════════════════════════════════ */
function manejarUnsubscribe(email, token, format) {
  format = format || "html";
  const isJson = (format === "json");

  // Helper para respuesta uniforme
  function respond(primerNombre, miembro) {
    if (isJson) {
      const r = { ok: true, first_name: primerNombre || "" };
      if (miembro) r.miembro = true;   // la página le dice que su plan sigue activo y dónde cancelarlo
      return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
    }
    return renderPaginaEntendido(primerNombre);
  }

  // Lo que no quedó se dice: firma vieja o inválida, datos incompletos o error interno.
  function fallo(codigo) {
    if (isJson) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: codigo }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    return renderPaginaEnlaceViejo_(codigo, email, token);
  }

  // Lock para evitar conflictos con doPost
  const lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) { /* continuar igual */ }

  try {
    // 1. Validación básica
    if (!email || !token) {
      Logger.log("⚠️ unsubscribe: faltan parámetros email/token");
      return fallo("parametros");
    }

    // 2. Validar la firma. Una firma de antes de la rotación ya no vale, y se dice:
    //    la página ofrece mandar un enlace nuevo a ese correo (action=nuevo_enlace).
    if (!validarTokenUnsub(email, token)) {
      Logger.log("⚠️ unsubscribe: firma inválida");
      return fallo("token");
    }

    // 3. Buscar fila por email
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      Logger.log("❌ unsubscribe: sheet no existe");
      return fallo("interno");
    }

    const rowIdx = buscarFilaPorEmail(sheet, email);
    if (rowIdx < 0) {
      Logger.log(`📍 unsubscribe: email "${email}" no está en sheet (silencioso)`);
      return respond("");
    }

    // 4. Marcar col O como UNSUBSCRIBED (idempotente)
    const fechaStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
    const estadoAntes = String(sheet.getRange(rowIdx, UNSUBSCRIBE_COL).getValue() || "").trim();
    const eraMiembro = /^SUBSCRIBED_MEMBER/i.test(estadoAntes);
    sheet.getRange(rowIdx, UNSUBSCRIBE_COL).setValue(`UNSUBSCRIBED ${fechaStr}` + (eraMiembro ? ` (era ${estadoAntes.slice(0, 60)})` : ""));
    if (eraMiembro) avisarBajaDeMiembro_(email, rowIdx, estadoAntes);

    Logger.log(`🚫 unsubscribe OK: "${email}" en fila ${rowIdx} (format=${format})`);

    // 5. Obtener primer nombre para personalizar (opcional)
    const data = sheet.getRange(rowIdx, 1).getValue();
    const primerNombre = sanitizarNombre(data);

    return respond(primerNombre, eraMiembro);

  } catch (err) {
    Logger.log("❌ unsubscribe ERROR: " + err.message);
    return fallo("interno");
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/** Quien paga dejó de recibir los correos: su cobro en Stripe sigue. La página se lo dice; a Badir le llega, para que no pague
 *  por algo que ya no recibe. Nunca truena. */
function avisarBajaDeMiembro_(email, fila, estado) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return;
    MailApp.sendEmail(DIAG_EMAIL, "Triggui: un miembro dejó de recibir los correos",
      email + " (fila " + fila + ", «" + estado.slice(0, 60) + "») tocó «Dejar de recibir estos correos» y ya no le llegan, pero su plan en Stripe sigue cobrándose. " +
      "La página le dijo que su plan sigue activo y dónde cancelarlo («Mi plan»). Si no lo cancela en unos días, escríbele: puede que creyera que con eso bastaba.");
  } catch (e) { Logger.log("⚠️ No pude avisar de la baja de un miembro: " + e.message); }
}

/* 🔐 Enlace viejo (de antes de la rotación) o incompleto, por la ruta HTML de los correos
   muy viejos que apuntaban directo aquí: se dice la verdad y se manda a triggui.com/entendido,
   que ofrece el enlace nuevo. */
function renderPaginaEnlaceViejo_(codigo, email, token) {
  const interno = (codigo === "interno");
  const titulo = interno ? "No pudimos confirmar tu baja" : "Este enlace ya no sirve";
  const sub = interno
    ? "Intenta de nuevo en unos minutos."
    : "Lo cambiamos para proteger tu correo. Pide uno nuevo y con él confirmas tu baja.";
  const destino = "https://triggui.com/entendido?email=" + encodeURIComponent(email || "") + "&token=" + encodeURIComponent(token || "");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Triggui</title>
<style>html,body{margin:0;background:#0B0F1A;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
.c{max-width:460px;margin:0 auto;padding:72px 24px;text-align:center}h1{font-size:24px;margin:0 0 12px}p{color:rgba(255,255,255,.72);line-height:1.5}
a.b{display:inline-block;margin-top:20px;padding:12px 20px;border-radius:10px;background:#fff;color:#0B0F1A;text-decoration:none;font-weight:600}</style></head>
<body><div class="c"><h1>${_esc(titulo)}</h1><p>${_esc(sub)}</p>${interno ? "" : `<a class="b" href="${_esc(destino)}" target="_top">Pedir un enlace nuevo</a>`}</div></body></html>`;
  return HtmlService.createHtmlOutput(html)
    .setTitle("Triggui")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* 🔐 B20: a quien llega con un enlace viejo se le manda uno nuevo a su correo.
   - Responde igual exista o no el correo (no dice quién está en la lista).
   - Uno cada 6 horas por correo (el máximo de CacheService) y NUEVO_ENLACE_TOPE_DIA al día en total.
   - Solo a correos que están en la hoja y no se han dado de baja. */
const NUEVO_ENLACE_TOPE_DIA = 100;
const NUEVO_ENLACE_ESPERA_S = 6 * 60 * 60;
function mandarEnlaceNuevoDeBaja_(email) {
  const emailNorm = normalizeEmail(email);
  if (!emailNorm || emailNorm.length > 254 || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(emailNorm)) {
    return { ok: false, error: "correo" };
  }
  const lock = LockService.getScriptLock();
  try { lock.waitLock(5000); } catch (e) { return { ok: false, error: "interno" }; }
  try {
    secretoBajas_();   // sin secreto, «interno» para todos, antes de mirar la hoja
    const cache = CacheService.getScriptCache();
    const huella = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, emailNorm, Utilities.Charset.UTF_8);
    const llave = "nuevo_enlace_" + Utilities.base64EncodeWebSafe(huella).slice(0, 43);

    // Tope del día y cuota primero: con tope, todos ven «tope», hayan recibido enlace o no.
    const props = PropertiesService.getScriptProperties();
    const hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
    const cuenta = String(props.getProperty("NUEVO_ENLACE_DIA") || "");
    const n = (cuenta.indexOf(hoy + ":") === 0) ? (parseInt(cuenta.slice(hoy.length + 1), 10) || 0) : 0;
    if (n >= NUEVO_ENLACE_TOPE_DIA) return { ok: false, error: "tope" };
    if (MailApp.getRemainingDailyQuota() < 20) return { ok: false, error: "tope" };
    if (cache.get(llave)) return { ok: true };

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return { ok: false, error: "interno" };
    const rowIdx = buscarFilaPorEmail(sheet, emailNorm);
    if (rowIdx < 2) return { ok: true };
    const estado = String(sheet.getRange(rowIdx, UNSUBSCRIBE_COL).getValue() || "").trim().toUpperCase();
    if (estado.indexOf("UNSUBSCRIBED") === 0) return { ok: true };

    const en = (leerIdiomaFila(sheet, rowIdx) === "en");
    const enlace = generarUrlUnsub(emailNorm, { en: en, miembro: estado.indexOf("SUBSCRIBED_MEMBER") === 0 });
    const asunto = en ? "Your link to stop receiving Triggui" : "Tu enlace para dejar de recibir Triggui";
    const texto = en
      ? "You asked for a new link to stop receiving Triggui.\n\nConfirm here: " + enlace + "\n\nIf you didn't ask for it, ignore this email: nothing changes."
      : "Pediste un enlace nuevo para dejar de recibir Triggui.\n\nConfírmalo aquí: " + enlace + "\n\nSi no lo pediste, ignora este correo: nada cambia.";
    const boton = en ? "Confirm I want to stop receiving Triggui" : "Confirmar que ya no quiero recibir Triggui";
    const html = cartaHTML_({ en: en, cuerpo: parrafo_(en ? "You asked for a new link to stop receiving Triggui." : "Pediste un enlace nuevo para dejar de recibir Triggui.") +
      `<div style="margin:4px 0 14px -4px;font-size:0;line-height:1;">${botonHTML_(boton, enlace, "#1A1A1A", false)}</div>` +
      parrafo_(en ? "If you didn't ask for it, ignore this email: nothing changes." : "Si no lo pediste, ignora este correo: nada cambia.", "font-size:14px;color:#5B6070;") });
    GmailApp.sendEmail(emailNorm, asunto, texto, { htmlBody: html, inlineImages: logoEnLinea_(), name: REMITENTE_DISPLAY_NAME, replyTo: REMITENTE_REPLY_TO });
    cache.put(llave, "1", NUEVO_ENLACE_ESPERA_S);
    props.setProperty("NUEVO_ENLACE_DIA", hoy + ":" + (n + 1));
    Logger.log("📨 nuevo_enlace: enviado (" + (n + 1) + " hoy)");
    return { ok: true };
  } catch (err) {
    Logger.log("❌ nuevo_enlace ERROR: " + err.message);
    return { ok: false, error: "interno" };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}


/* ════════════════════ PÁGINA HTML "ENTENDIDO." V18l-2 ══════════════════════
 *
 * Diseño cuántico-quark axiomático:
 *   - Fondo negro #0B0F1A (mismo que triggui.com — continuidad visual)
 *   - Tipografía Plus Jakarta Sans (misma que el sitio)
 *   - Check ✓ con micro-animación de entrada (scale 0→1, fade-in)
 *   - Mensaje: "Entendido, [Nombre]."
 *   - Sub: "Si quieres volver, te esperamos en triggui.com"
 *   - Sin loading, sin redirects, sin footer pesado
 *   - Carga instantánea (CSS inline, sin Google Fonts externos)
 *
 * Sensación buscada: el link del email parece haberse "transformado"
 * inmediatamente en este mensaje, sin abrir una "página tradicional".
 *
 * Args:
 *   primerNombre: string opcional. Si presente, personaliza ("Entendido, Badir.")
 * ══════════════════════════════════════════════════════════════════════════ */

/* ════════════════════════════════════════════════════════════════════════
 * 🌐 Página de confirmación del cambio de idioma — misma voz que la de
 * "Entendido" del unsubscribe. Nunca más una pantalla cruda de Google.
 * ════════════════════════════════════════════════════════════════════════ */
function renderPaginaIdioma(idioma, primerNombre) {
  const en = (idioma === "en");
  const titulo = primerNombre
    ? (en ? `Done, ${_esc(primerNombre)}.` : `Listo, ${_esc(primerNombre)}.`)
    : (en ? "Done." : "Listo.");
  const sub = en
    ? `From now on I will write to you in English. You can switch back anytime at the end of any email. See you at <a href="https://triggui.com">triggui.com</a>`
    : `A partir de ahora te escribo en español. Puedes cambiarlo cuando quieras, al final de cualquier correo. Nos vemos en <a href="https://triggui.com">triggui.com</a>`;
  const html = `<!doctype html>
<html lang="${en ? "en" : "es"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Triggui</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: #0B0F1A; color: #F5F0E8; min-height: 100vh;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif;
      -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
    }
    body { display: flex; align-items: center; justify-content: center; padding: 24px; }
    .container { text-align: center; max-width: 420px; animation: fadeIn .6s cubic-bezier(.22,1,.36,1) both; }
    .globo {
      width: 56px; height: 56px; border-radius: 50%;
      background: linear-gradient(135deg, #E8A838 0%, #FF6B4A 100%);
      display: inline-flex; align-items: center; justify-content: center;
      margin-bottom: 24px; animation: pop .6s cubic-bezier(.34,1.56,.64,1) .15s both;
      font-size: 26px; line-height: 1;
    }
    h1 { font-size: clamp(26px, 6vw, 36px); font-weight: 700; line-height: 1.15;
         letter-spacing: -0.03em; margin: 0 0 14px; color: #F5F0E8; }
    .sub { font-size: 14px; line-height: 1.6; color: rgba(245, 240, 232, 0.45); margin: 0; }
    .sub a { color: #E8A838; text-decoration: none; border-bottom: 1px solid rgba(232, 168, 56, 0.3); }
    .par { margin-top: 26px; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: rgba(245,240,232,.28); }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pop { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.08); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="globo" aria-hidden="true">&#127760;</div>
    <h1>${titulo}</h1>
    <p class="sub">${sub}</p>
    <div class="par">${en ? "English" : "Español"}</div>
  </div>
</body>
</html>`;
  return HtmlService.createHtmlOutput(html)
    .setTitle("Triggui")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function renderPaginaEntendido(primerNombre) {
  const mensaje = primerNombre
    ? `Entendido, ${_esc(primerNombre)}.`
    : "Entendido.";

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Triggui</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: #0B0F1A;
      color: #F5F0E8;
      min-height: 100vh;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    body {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .container {
      text-align: center;
      max-width: 420px;
      animation: fadeIn .6s cubic-bezier(.22,1,.36,1) both;
    }
    .check {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #E8A838 0%, #FF6B4A 100%);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 24px;
      animation: pop .6s cubic-bezier(.34,1.56,.64,1) .15s both;
    }
    .check svg {
      width: 28px;
      height: 28px;
      stroke: #0B0F1A;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
      fill: none;
    }
    .check svg path {
      stroke-dasharray: 24;
      stroke-dashoffset: 24;
      animation: draw .4s cubic-bezier(.22,1,.36,1) .45s forwards;
    }
    h1 {
      font-size: clamp(26px, 6vw, 36px);
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: -0.03em;
      margin: 0 0 14px;
      color: #F5F0E8;
    }
    .sub {
      font-size: 14px;
      line-height: 1.6;
      color: rgba(245, 240, 232, 0.45);
      margin: 0;
    }
    .sub a {
      color: #E8A838;
      text-decoration: none;
      border-bottom: 1px solid rgba(232, 168, 56, 0.3);
      transition: border-color .2s;
    }
    .sub a:hover {
      border-bottom-color: #E8A838;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes pop {
      0%   { transform: scale(0); opacity: 0; }
      60%  { transform: scale(1.08); opacity: 1; }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes draw {
      to { stroke-dashoffset: 0; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="check">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5"/>
      </svg>
    </div>
    <h1>${_esc(mensaje)}</h1>
    <p class="sub">Si quieres volver, te esperamos en <a href="https://triggui.com">triggui.com</a></p>
  </div>
</body>
</html>`;

  return HtmlService.createHtmlOutput(html)
    .setTitle("Triggui")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}


/* ══════════════════════════════ MAIN V18g NIVEL DIOS ════════════════════════
 *
 * V18g hereda V18f CUÁNTICO-QUARK MATEMÁTICO GEOMÉTRICO AXIOMÁTICO:



 *
 * FASE 1 — DEDUP AUTOMÁTICO al inicio
 *   Recorre la sheet, elimina filas con emails duplicados (preserva 1era ocurrencia)
 *   También elimina filas sin email válido.
 *   Soporta múltiples emails por celda (split por , ; espacios).
 *
 * FASE 2 — ALGORITMO DE PRIORIDAD CUÁNTICO
 *
 *   PASO A — POOL DE VACÍOS (prioridad máxima):
 *     Recorre todas las filas
 *     Si col J está vacía → AGREGA A POOL_NUEVOS
 *     Recibe primero el libro actual.
 *
 *   PASO B — POOL DE ELEGIBLES (rotación justa):
 *     Si quedan envíos después de POOL_NUEVOS:
 *     Recorre filas con col J ≠ título actual del libro
 *     Ordena por col M ascendente (fecha más antigua = más prioridad)
 *     Envía hasta agotar quota
 *
 *   PASO C — REPORTE FINAL nivel dios:
 *     ✅ Enviados a NUEVOS (sin libro previo)
 *     ✅ Enviados a EXISTENTES (rotación)
 *     ⏭️  Ya recibieron este libro
 *     ⏳ Pendientes para mañana
 *     🗑️  Duplicados eliminados al inicio
 *
 * FASE 3 — DEFENSAS:
 *   - Respeta MailApp.getRemainingDailyQuota() con buffer de 5
 *   - Múltiples emails por celda → envía a todos (separados por comas)
 *   - Si una fila tiene múltiples emails y uno duplica con otra fila → SE BORRA
 *   - Tracking en columnas J-N (autor, frase, fecha, edición)
 *
 * ══════════════════════════════════════════════════════════════════════════ */
/** C476: si falta la hoja o el correo no puede armarse, no sale a nadie: se le avisa a Badir (antes solo quedaba en el registro). */
function avisarCorreoNoSalio_(motivo) {
  try {
    if (MailApp.getRemainingDailyQuota() > 0) {
      MailApp.sendEmail(DIAG_EMAIL, "Triggui: el correo de hoy no salió",
        "El envío (enviarTrigguiLunes) se detuvo antes de mandarle a nadie.\n\nMotivo: " + motivo +
        "\n\nNo salió ningún correo. Cuando se arregle, la siguiente corrida le manda la edición a quien le falte.");
    }
  } catch (e) { Logger.log("⚠️ No pude avisar por correo: " + e.message); }
}

/* ═════════════════ 🕊️ EL ÚLTIMO DÍA DE LA PRUEBA (22 de diciembre de 2026, go de Badir de las 7:23) ═════════════════
 * Un solo correo, el día 28: los libros que le llegaron, con su portada y su página, y cómo seguir. Sin presión: dice también
 * qué pasa si no sigue (nada: no se le cobra y se le deja de escribir). Sale con el envío de la mañana, antes de que la fila se
 * marque vencida. La columna FIN_PRUEBA, que nace con el primero, guarda la fecha en que salió: con ella no se repite.
 * Si una mañana no hubo envío, sale al día siguiente o al segundo, y entonces dice «terminaron».
 * ensayoUltimoDia() (Triggui Ensayos) le manda a Badir las cuatro muestras, sin tocar la hoja.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
const FIN_PRUEBA_HEADER = "FIN_PRUEBA";
const FIN_PRUEBA_LIBROS = 8;   // cuatro semanas a dos por semana: dos repisas de cuatro

/** De cada ficha de la columna LIBROS a su libro: { ficha: { libro, kids } }. */
function indiceDeLibros_(cats) {
  const r = {};
  const suma = function (lista, kids) {
    (lista || []).forEach(function (b) { if (b) fichasDeLibro_(b).forEach(function (f) { if (!r[f]) r[f] = { libro: b, kids: kids }; }); });
  };
  suma(cats.manual, false); suma(cats.kids, true); suma(cats.catalogo, false);
  return r;
}

/** Los libros que ha recibido una fila, en el orden en que le llegaron: { titulo, autor, portada, acento, u }. */
function librosRecibidos_(fila, enc, indice, en) {
  const c = columnaPorEncabezado_(enc, LIBROS_HEADER), r = [], vistos = {};
  let fichas = fichasDeTexto_(c ? fila[c - 1] : "");
  if (!fichas.length && fila[9]) fichas = ["t:" + normalTitulo_(fila[9])];   // sin historia, al menos el último
  fichas.forEach(function (f) {
    const e = indice[f];
    if (!e) return;
    const clave = normalTitulo_(e.libro.titulo);
    if (vistos[clave]) return;
    vistos[clave] = true;
    const slug = String(e.libro._slug || "").trim();
    r.push({ titulo: (en && e.libro.titulo_en) || e.libro.titulo, autor: e.libro.autor || "", portada: portadaLigera_(getPortadaURL(e.libro)), acento: (e.libro.tarjeta && e.libro.tarjeta.style && e.libro.tarjeta.style.accent) || "",
      u: slug ? "https://app.triggui.com/" + (e.kids ? "kids/t/" : "t/") + slug + (en ? "/en/" : "/") + "?w=e" : "" });
  });
  return r.slice(-FIN_PRUEBA_LIBROS);
}

/** El correo: { asunto, texto, html }. op: { nombre, correo, libros, hoy }; el idioma y el perfil son los del envío. */
function ultimoDiaCorreo_(op) {
  const c = TRIGGUI_STYLE_CONFIG, en = IDIOMA_ENVIO_ACTUAL === "en", kids = PERFIL_ENVIO_ACTUAL === "kids";
  const n = op.libros.length, uno = n === 1, L149 = ligaPago_(STRIPE_LINK_PREMIUM_149, true), L129 = ligaPago_(STRIPE_LINK_BASICO_129, true), L1490 = ligaPago_(STRIPE_LINK_ANUAL_1490, true);
  const termina = en ? (op.hoy ? "Your 28 free days end today." : "Your 28 free days are over.") : (op.hoy ? "Hoy terminan tus 28 días gratis." : "Terminaron tus 28 días gratis.");
  const T = en ? {
    asunto: !n ? (op.hoy ? "Today is your last free day of Triggui" : "Your 28 free days of Triggui are over") : kids ? "The stories that came home in these 28 days" : "The books that found you in these 28 days",
    vista: termina + " Here's how to stay, if you like.",
    llegaron: !n ? "" : kids ? (uno ? " In that time, this story came home:" : " In that time, these stories came home:") : (uno ? " In that time, this book found you:" : " In that time, these books found you:"),
    tuyos: uno ? "It's still yours: tap it and open it whenever you like." : "They're still yours: tap one and open it whenever you like.",
    sigue: kids ? (n ? "If you'd like them to keep coming:" : "If you'd like the stories to keep coming:") : (n ? "If you'd like them to keep finding you:" : "If you'd like the books to keep finding you:"),
    boton: "Stay with Complete · $149 MXN a month",
    completo: (kids ? "Two stories" : "Two books") + " a week, Monday and Thursday, and every Monday, on WhatsApp, one for how you show up. " +
      (kids ? "And your family's Spiral, where the ones your kids loved most stay." : "And your Spiral, where the ones that lifted your mood stay."),
    otros: [["There's also ", ""], ["Basic", L129], [kids ? ", one story every Monday for $129 MXN a month, and " : ", one book every Monday for $129 MXN a month, and ", ""], ["Annual", L1490], [", everything in Complete for $1,490 MXN a year, with two months free.", ""]],
    siNo: "And if it's not the moment, that's fine: you won't be charged, and we'll stop writing. " + (kids ? "Triggui Kids is still free in the app: every week, a question waits for you there." : "The app is still free: every week, a question waits for you there."),
    gracias: "Thank you for these 28 days."
  } : {
    asunto: !n ? (op.hoy ? "Hoy es tu último día gratis en Triggui" : "Terminaron tus 28 días gratis de Triggui") : kids ? "Los cuentos que llegaron a tu casa en estos 28 días" : "Los libros que te encontraron en estos 28 días",
    vista: termina + " Así sigues, si quieres.",
    llegaron: !n ? "" : kids ? (uno ? " En este tiempo llegó a tu casa este cuento:" : " En este tiempo llegaron a tu casa estos cuentos:") : (uno ? " En este tiempo te encontró este libro:" : " En este tiempo te encontraron estos libros:"),
    tuyos: uno ? "Sigue siendo tuyo: tócalo y ábrelo cuando quieras." : "Siguen siendo tuyos: tócalos y ábrelos cuando quieras.",
    sigue: kids ? (n ? "Si quieres que sigan llegando:" : "Si quieres que los cuentos sigan llegando:") : (n ? "Si quieres que te sigan encontrando:" : "Si quieres que los libros te sigan encontrando:"),
    boton: "Seguir con Completo · $149 al mes",
    completo: kids ? "Dos cuentos a la semana, lunes y jueves, y cada lunes, por WhatsApp, uno para cómo llegan. Y la Espiral de tu familia, donde se quedan los que más les gustaron."
      : "Dos libros a la semana, lunes y jueves, y cada lunes, por WhatsApp, uno para cómo llegas. Y tu Espiral, donde se quedan los que mejoraron tu ánimo.",
    otros: [["También está ", ""], ["Básico", L129], [kids ? ", un cuento cada lunes por $129 al mes, y " : ", un libro cada lunes por $129 al mes, y ", ""], ["Anual", L1490], [", todo lo de Completo por $1,490 al año, con dos meses gratis.", ""]],
    siNo: "Y si no es el momento, no pasa nada: no se te cobra y dejamos de escribirte. " + (kids ? "Triggui Kids sigue siendo gratis en la app: cada semana los espera una pregunta." : "La app sigue siendo gratis: cada semana te espera una pregunta."),
    gracias: "Gracias por estos 28 días."
  };
  const hola = saludoDe_(op.nombre, "alta", en);
  const apps = kids ? [[en ? "Open Triggui Kids" : "Abrir Triggui Kids", "https://app.triggui.com/kids/?utm_source=triggui&utm_medium=email&utm_campaign=ultimo_dia_kids"]] : [["iPhone", URL_APP_IOS], ["Android", URL_APP_ANDROID]];
  const ajustes = [{ t: en ? "Leer en español" : "Read in English", u: generarUrlLang(op.correo, en ? "es" : "en") }, { t: en ? "Stop these emails" : "Dejar de recibir estos correos", u: generarUrlUnsub(op.correo, { en: en }) }];

  const texto = [hola, "", termina + T.llegaron].concat(n ? [""].concat(op.libros.map(function (b) { return b.titulo + (b.autor ? (en ? ", by " : ", de ") + b.autor : "") + (b.u ? "\n" + b.u : ""); }), ["", T.tuyos]) : [],
    ["", T.sigue, T.boton + ": " + L149, T.completo, "", T.otros.map(function (x) { return x[0]; }).join(""), (en ? "Basic: " : "Básico: ") + L129, (en ? "Annual: " : "Anual: ") + L1490, "", T.siNo],
    apps.map(function (a) { return a[0] + ": " + a[1]; }), ["", T.gracias]).join("\n") + piePlano_(en).replace("{{AJUSTES}}", ajustes.map(function (a) { return a.t + ": " + a.u; }).join("\n"));

  // Del color del último libro que le llegó, como el correo de la semana.
  const tinta = "#1A1A1A", suyo = tintaLegible_(n ? op.libros[n - 1].acento : "", "#FFFFFF"), p = parrafo_;
  const liga = function (t, u) { return `<a href="${_esc(u)}" style="color:${suyo};text-decoration:underline;">${_esc(t)}</a>`; };
  let repisas = "";
  for (let i = 0; i < n; i += 4) {
    let celdas = "";
    for (let k = i; k < i + 4; k++) {
      const b = op.libros[k];
      const img = b && (b.portada ? `<img src="${_esc(b.portada)}" width="104" alt="${_esc(b.titulo)}" style="display:block;width:100%;max-width:104px;height:auto;margin:0 auto;border:0;border-radius:4px;box-shadow:0 3px 10px rgba(0,0,0,0.16);font-family:${c.sans};font-size:12px;line-height:1.3;color:${tinta};">` : `<span style="font-family:${c.sans};font-size:12px;line-height:1.3;color:${tinta};">${_esc(b.titulo)}</span>`);
      celdas += `<td width="25%" valign="bottom" align="center" style="width:25%;padding:0 6px;vertical-align:bottom;">${!b ? "&nbsp;" : b.u ? `<a href="${_esc(b.u)}" target="_blank" style="text-decoration:none;">${img}</a>` : img}</td>`;
    }
    repisas += `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:${i ? "18px" : "4px"} 0 0 0;"><tr>${celdas}</tr><tr><td colspan="4" height="5" style="height:5px;line-height:5px;font-size:0;border-bottom:2px solid #E4DCCB;">&nbsp;</td></tr></table>`;
  }
  const html = cartaHTML_({ en: en, vista: T.vista, ajustes: ajustes, cuerpo: `${p(_esc(hola))}${p(_esc(termina + T.llegaron))}${repisas}${n ? p(_esc(T.tuyos), "margin-top:18px;") : ""}
      ${p(_esc(T.sigue), "margin-top:26px;margin-bottom:12px;font-size:18px;line-height:1.35;font-weight:600;letter-spacing:-0.2px;")}
      <div style="margin:0 0 12px -4px;font-size:0;line-height:1;">${botonHTML_(T.boton, L149, suyo, kids)}</div>
      ${p(_esc(T.completo), "color:#4A4A4A;")}
      ${p(T.otros.map(function (x) { return x[1] ? liga(x[0], x[1]) : _esc(x[0]); }).join(""), "color:#4A4A4A;")}
      ${p(_esc(T.siNo) + " " + "<span style=\"white-space:nowrap;\">" + apps.map(function (a) { return liga(a[0], a[1]); }).join(" · ") + "</span>", "margin-top:26px;")}
      ${p(_esc(T.gracias))}` });
  return { asunto: T.asunto, texto: texto, html: html };
}

/** Los que hoy tienen su último día (o lo tuvieron ayer o antier y no les salió). Lo llama enviarTrigguiLunes al empezar. */
function enviarUltimosDias_(sheet) {
  const r = { tocan: 0, enviados: 0, errores: 0, pendientes: 0 };
  const data = sheet.getDataRange().getValues(), enc = data[0] || [];
  let col = columnaPorEncabezado_(enc, FIN_PRUEBA_HEADER);
  const tocan = [], vistos = {};
  for (let i = 1; i < data.length; i++) {
    const f = data[i];
    if (isRowUnsubscribed(f) || isRowSubscribedMember(f) || isRowSubscribedExpired(f) || isRowBulkLegacy(f)) continue;
    if (!extractFechaInicioTrial(f)) continue;
    const dias = trialDiasRestantes(f);
    if (dias > 1 || dias < -2 || (col && String(f[col - 1] || "").trim())) continue;
    const correos = parseEmailsFromCell(f[2]);
    if (!correos.length || vistos[normalizeEmail(correos[0])]) continue;
    vistos[normalizeEmail(correos[0])] = true;
    tocan.push({ i: i, correos: correos, hoy: dias === 1 });
  }
  r.tocan = tocan.length;
  if (!tocan.length) return r;
  let indice = {};
  try { indice = indiceDeLibros_(cargarCatalogosSegundo_()); } catch (e) { Logger.log("⚠️ Último día: sin catálogos, va sin portadas: " + e.message); }
  const sv = [IDIOMA_ENVIO_ACTUAL, PERFIL_ENVIO_ACTUAL, EMAIL_ENVIO_ACTUAL];
  tocan.forEach(function (t) {
    if (MailApp.getRemainingDailyQuota() < t.correos.length + 5) { r.pendientes++; return; }
    const f = data[t.i];
    try {
      IDIOMA_ENVIO_ACTUAL = leerIdiomaFila(sheet, t.i + 1); PERFIL_ENVIO_ACTUAL = perfilDeFila_(f, enc); EMAIL_ENVIO_ACTUAL = t.correos[0];
      const m = ultimoDiaCorreo_({ nombre: t.correos.length > 1 ? "" : sanitizarNombre(f[0]), correo: t.correos[0], hoy: t.hoy,
        libros: librosRecibidos_(f, enc, indice, IDIOMA_ENVIO_ACTUAL === "en") });
      GmailApp.sendEmail(t.correos.join(","), m.asunto, m.texto, { htmlBody: m.html, inlineImages: logoEnLinea_(), name: REMITENTE_DISPLAY_NAME, replyTo: REMITENTE_REPLY_TO });
      r.enviados++;
      if (!col) { col = Math.max(1, sheet.getLastColumn()) + 1; sheet.getRange(1, col).setValue(FIN_PRUEBA_HEADER); }
      sheet.getRange(t.i + 1, col).setValue(diaLocal_(new Date()));
    } catch (e) { r.errores++; Logger.log("⚠️ Último día de la prueba, fila " + (t.i + 1) + ": " + e.message); }
  });
  IDIOMA_ENVIO_ACTUAL = sv[0]; PERFIL_ENVIO_ACTUAL = sv[1]; EMAIL_ENVIO_ACTUAL = sv[2];
  Logger.log("🕊️ Último día de la prueba: " + r.enviados + " de " + r.tocan + (r.errores ? "; con error: " + r.errores : "") + (r.pendientes ? "; sin cuota: " + r.pendientes : ""));
  return r;
}

function enviarTrigguiLunes() {
  PERFIL_ENVIO_ACTUAL = "adultos";   // C477: el correo base de arriba (prep) es el de adultos
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) { Logger.log("❌ No existe la hoja: " + SHEET_NAME); avisarCorreoNoSalio_("No existe la hoja «" + SHEET_NAME + "»."); return; }

  if (sheet.getLastRow() < 2) { Logger.log("❌ No hay destinatarios."); return; }

  // 💳 Un pago cuya sesión de Stripe no llegó (solo su factura) entra como miembro antes de repartir el correo de hoy.
  // Con el mismo candado que doPost: nunca al mismo tiempo que un aviso de Stripe.
  try {
    const candado = LockService.getScriptLock();
    if (typeof stripeEnEspera_ === "function" && candado.tryLock(10000)) { try { stripeEnEspera_(); } finally { candado.releaseLock(); } }
  } catch (e) { Logger.log("⚠️ Altas en espera de Stripe: " + e.message); }

  // 🕊️ Quien hoy termina su prueba recibe su despedida (o su manera de seguir) antes de que su fila se marque vencida.
  try { enviarUltimosDias_(sheet); } catch (e) { Logger.log("⚠️ Último día de la prueba: " + e.message); }
  PERFIL_ENVIO_ACTUAL = "adultos"; IDIOMA_ENVIO_ACTUAL = "es"; EMAIL_ENVIO_ACTUAL = "";   // el correo base no es de nadie

  // ════════════════════════════════════════════════════════════════════════
  // V18g: usar prepararEmailParaEnvio (DRY — compartido con enviarTrigguiAUno)
  // ════════════════════════════════════════════════════════════════════════
  const prep = prepararEmailParaEnvio();
  if (!prep.ok) {
    Logger.log("❌ ABORT: " + prep.reason);
    avisarCorreoNoSalio_(prep.reason);
    return;
  }

  const { libro, subject, finalHTML, finalPlain, inlineImages } = prep;

  Logger.log(`✅ Libro seleccionado: "${libro.titulo}" — ${libro.autor}`);
  Logger.log(`   Edición #${formatEdicionNumero(libro._edicion_numero)}`);
  Logger.log(`   Accent: ${libro?.tarjeta?.style?.accent || "(default)"}`);

  // ════════════════════════════════════════════════════════════════════════
  // V18f FASE 1 — DEDUP AUTOMÁTICO NIVEL DIOS
  // ════════════════════════════════════════════════════════════════════════
  Logger.log("");
  Logger.log("🧹 FASE 1: Deduplicación automática");
  const dedupResult = dedupSheetByEmail(sheet);
  Logger.log(`   ✓ Filas duplicadas/inválidas eliminadas: ${dedupResult.dedupped}`);
  Logger.log(`   ✓ Total emails únicos en base: ${dedupResult.uniqueEmails}`);
  Logger.log(`   ✓ Total emails parseados (incluye multi-celda): ${dedupResult.totalEmails}`);
  Logger.log(`   ✓ Solo por WhatsApp, sin correo (se quedan): ${dedupResult.soloWhatsApp}`);

  // Refrescar data DESPUÉS del dedup (la sheet cambió)
  const data = sheet.getDataRange().getValues();

  // ════════════════════════════════════════════════════════════════════════
  // V18f FASE 2 — ALGORITMO DE PRIORIDAD CUÁNTICO-QUARK
  // ════════════════════════════════════════════════════════════════════════
  //
  // Construir dos pools y enviar en orden de prioridad:
  //   POOL_NUEVOS:    filas con col J vacía (nunca han recibido ningún libro)
  //   POOL_ELEGIBLES: filas con col J ≠ título actual (ya recibieron OTRO libro)
  //                    ordenadas por col M ascendente (más antiguos = más prioridad)
  //
  // Filas con col J === título actual → SKIP (ya recibieron este libro)
  //
  // GARANTÍA MATEMÁTICA AXIOMÁTICA:
  //   - Nuevos suscriptores siempre tienen prioridad sobre rotación
  //   - Cuando todos los nuevos han recibido, el sistema rota orgánicamente
  //   - Nadie recibe el mismo libro dos veces (col J protege)
  //   - Si una fila tiene múltiples emails, se envía a TODOS los emails de esa fila
  // ════════════════════════════════════════════════════════════════════════

  const QUOTA_BUFFER = 20;   // C476: lo que se deja del día para bienvenidas, avisos de Stripe y cambios de idioma
  const remainingQuota = MailApp.getRemainingDailyQuota();
  const maxEnviosBatch = Math.max(0, remainingQuota - QUOTA_BUFFER);

  Logger.log("");
  Logger.log(`📬 Quota Gmail restante: ${remainingQuota} emails`);
  Logger.log(`   Buffer de seguridad: ${QUOTA_BUFFER}`);
  Logger.log(`   Máximo envíos en este batch: ${maxEnviosBatch}`);

  if (maxEnviosBatch === 0) {
    Logger.log("⚠️  ABORT: Sin quota disponible. Intenta mañana.");
    return;
  }

  // ════════════════════════════════════════════════════════════════════════
  // V18l — ALGORITMO CUÁNTICO-QUARK CON CONSENTIMIENTO + CAP SEMANAL
  // ════════════════════════════════════════════════════════════════════════
  //
  // 6 pools por (consentimiento + nivel servicio) × (nuevo/rotación):
  //
  //   POOL 1 — SUBSCRIBED_MEMBER + col J vacía  (cap 2, pago, nunca recibió)
  //   POOL 2 — SUBSCRIBED_MEMBER + col J llena  (cap 2, pago, rotación)
  //   POOL 3 — SUBSCRIBED_FREE/RESUSCRITO + col J vacía  (cap 1, free, nunca recibió)
  //   POOL 4 — SUBSCRIBED_FREE/RESUSCRITO + col J llena  (cap 1, free, rotación)
  //   POOL 5 — BULK_LEGACY + col J vacía  (cap 1, sin permiso, nuevos)
  //   POOL 6 — BULK_LEGACY + col J llena  (cap 1, sin permiso, rotación)
  //
  //   UNSUBSCRIBED → nunca
  //   AL CAP semanal → skip (auto-libera cuando pasen 7 días)
  //
  // Garantías cuántico-quark:
  //   • Los que pagan tienen prioridad máxima
  //   • Los que dieron consentimiento explícito (free) > los de base vieja
  //   • Nadie excede su cap prometido (free 1/sem, member 2/sem)
  //   • Auto-rotación temporal: cuando pase la semana, el cap se libera solo
  // ════════════════════════════════════════════════════════════════════════
  const poolMemberNuevos  = [];   // 1 — cap 2, col J vacía
  const poolMemberRotacion = [];  // 2 — cap 2, col J llena
  const poolFreeNuevos    = [];   // 3 — cap 1, col J vacía (incluye RESUSCRITO)
  const poolFreeRotacion  = [];   // 4 — cap 1, col J llena
  const poolBulkNuevos    = [];   // 5 — cap 1, col J vacía
  const poolBulkRotacion  = [];   // 6 — cap 1, col J llena
  let skippedYaRecibieron = 0;
  let skippedSinEmail     = 0;
  let skippedUnsubscribed = 0;
  let skippedCapSemanal   = 0;    // V18l NUEVO
  let skippedTrialExpirado = 0;   // V19 NUEVO
  let skippedKidsSinEdicion = 0;  // C477: filas Kids que no recibieron porque el correo Kids no se pudo armar

  /* 👧 C477 + 🌐 D4: un correo base por perfil e idioma, armado una sola vez y solo si alguna fila lo necesita.
     El de adultos en español es el de arriba (prep). Si el inglés no se puede armar, va el español del mismo
     perfil; si el de Kids no se puede armar, las filas Kids no reciben hoy y le llega un aviso a Badir. */
  const _bases = { "adultos|es": prep };
  function basePara(perfil, idioma) {
    const k = perfil + "|" + (idioma === "en" ? "en" : "es");
    if (!(k in _bases)) {
      const svI = IDIOMA_ENVIO_ACTUAL, svP = PERFIL_ENVIO_ACTUAL;
      IDIOMA_ENVIO_ACTUAL = (idioma === "en") ? "en" : "es";
      PERFIL_ENVIO_ACTUAL = perfil;
      let r = null;
      try { r = prepararEmailParaEnvio(); } catch (e) { r = { ok: false, reason: e.message }; }
      IDIOMA_ENVIO_ACTUAL = svI;
      PERFIL_ENVIO_ACTUAL = svP;
      _bases[k] = r;
    }
    const b = _bases[k];
    if (b && b.ok) return b;
    if (idioma === "en") return basePara(perfil, "es");
    return null;
  }
  const encabezados = data[0] || [];
  // 📚 C477, paso 3: la historia de cada fila (columna LIBROS). Si no existe, nace aquí, antes del ciclo, para
  // anotar cada envío con una sola escritura por fila.
  let colLibros = columnaPorEncabezado_(encabezados, LIBROS_HEADER);
  if (!colLibros) {
    try {
      colLibros = Math.max(1, sheet.getLastColumn()) + 1;
      sheet.getRange(1, colLibros).setValue(LIBROS_HEADER);
    } catch (e) { colLibros = 0; Logger.log("⚠️ No pude crear la columna LIBROS: " + e.message); }
  }

  for (let i = 1; i < data.length; i++) {
    const cellC       = data[i][2];               // Col C = email(s)
    const ultimoLibro = (data[i][9] || "").toString().trim();   // Col J
    const fechaUltimo = data[i][12];              // Col M

    const emailsInRow = parseEmailsFromCell(cellC);
    if (emailsInRow.length === 0) {
      skippedSinEmail++;
      continue;
    }

    // V18i: ¿está dada de baja? → SKIP
    if (isRowUnsubscribed(data[i])) {
      skippedUnsubscribed++;
      continue;
    }

    // V19: ¿trial expirado? → auto-marcar SUBSCRIBED_EXPIRED + SKIP
    if (debeMarcarseExpired(data[i])) {
      const fechaExp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm");
      const statusActual = String(data[i][UNSUBSCRIBE_COL - 1] || "").trim();
      sheet.getRange(i + 1, UNSUBSCRIBE_COL)
        .setValue(`SUBSCRIBED_EXPIRED ${fechaExp} (era ${statusActual})`);
      // Actualizar la fila en memoria también para que el resto del flujo lo vea
      data[i][UNSUBSCRIBE_COL - 1] = `SUBSCRIBED_EXPIRED ${fechaExp} (era ${statusActual})`;
      skippedTrialExpirado++;
      Logger.log(`⏰ Trial auto-expirado: fila ${i + 1} — "${data[i][2]}" (era ${statusActual})`);
      continue;
    }

    // 👧 C477: el perfil de la fila decide qué edición le toca (la de Kids solo si se pudo armar).
    const perfilFila = perfilDeFila_(data[i], encabezados);
    let libroDeSuEdicion = libro;
    if (perfilFila === "kids") {
      const baseKids = basePara("kids", "es");
      if (!baseKids) { skippedKidsSinEdicion++; continue; }
      libroDeSuEdicion = baseKids.libro;
    }

    // ¿Ya recibió este libro? Por la columna J, como siempre, o por su historia (C477, paso 3).
    if (yaRecibioLibro_(data[i], encabezados, libroDeSuEdicion)) {
      skippedYaRecibieron++;
      continue;
    }

    // V18l: ¿alcanzó cap semanal? → SKIP (auto-libera en 7 días)
    if (hasReachedWeeklyLimit(data[i])) {
      skippedCapSemanal++;
      continue;
    }

    // Clasificar en uno de los 6 pools
    const tieneRotacion = !!ultimoLibro;
    const fechaMs = (fechaUltimo instanceof Date) ? fechaUltimo.getTime() : 0;
    const entry = { rowIdx: i, emails: emailsInRow, fechaUltimoEnvio: fechaMs, perfil: perfilFila };

    if (isRowSubscribedMember(data[i])) {
      if (!tieneRotacion) poolMemberNuevos.push(entry);
      else poolMemberRotacion.push(entry);
    } else if (isRowSubscribedFree(data[i]) || isRowSubscribedTrial(data[i])) {   // C476: la prueba es consentida: con los gratis, antes de la base vieja
      if (!tieneRotacion) poolFreeNuevos.push(entry);
      else poolFreeRotacion.push(entry);
    } else {
      // BULK_LEGACY (sin sello)
      if (!tieneRotacion) poolBulkNuevos.push(entry);
      else poolBulkRotacion.push(entry);
    }
  }

  // Ordenar pools de rotación: fecha más antigua primero
  poolMemberRotacion.sort((a, b) => a.fechaUltimoEnvio - b.fechaUltimoEnvio);
  poolFreeRotacion.sort((a, b) => a.fechaUltimoEnvio - b.fechaUltimoEnvio);
  poolBulkRotacion.sort((a, b) => a.fechaUltimoEnvio - b.fechaUltimoEnvio);

  Logger.log("");
  Logger.log(`💎 Pool 1 — MEMBER nuevos:        ${poolMemberNuevos.length} filas`);
  Logger.log(`💠 Pool 2 — MEMBER rotación:      ${poolMemberRotacion.length} filas`);
  Logger.log(`🟢 Pool 3 — PRUEBA y FREE nuevos:   ${poolFreeNuevos.length} filas`);
  Logger.log(`🔵 Pool 4 — PRUEBA y FREE rotación: ${poolFreeRotacion.length} filas`);
  Logger.log(`🟡 Pool 5 — BULK_LEGACY nuevos:   ${poolBulkNuevos.length} filas`);
  Logger.log(`🟠 Pool 6 — BULK_LEGACY rotación: ${poolBulkRotacion.length} filas`);
  Logger.log(`⏭️  Ya recibieron este libro:     ${skippedYaRecibieron} filas`);
  Logger.log(`🚫 Unsubscribed (col O):          ${skippedUnsubscribed} filas`);
  Logger.log(`⏰ Trial expirado (auto-marcado): ${skippedTrialExpirado} filas`);
  Logger.log(`🛑 Al cap semanal (col P):        ${skippedCapSemanal} filas`);
  Logger.log(`⚠️  Sin email válido:              ${skippedSinEmail} filas`);
  Logger.log("");

  // Combinar pools en orden cuántico-quark de prioridad:
  const pipeline = [
    ...poolMemberNuevos,
    ...poolMemberRotacion,
    ...poolFreeNuevos,
    ...poolFreeRotacion,
    ...poolBulkNuevos,
    ...poolBulkRotacion
  ];

  // Helper para enviar a una fila (puede tener múltiples emails)
  
/* ════════════════════════════════════════════════════════════════════════
 * 🌐 D4 v4 — el ENVÍO MASIVO también respeta el idioma de cada suscriptor.
 * 👧 C477: y su perfil, cada fila recibe el correo base de su perfil y su idioma (basePara, arriba).
 * ════════════════════════════════════════════════════════════════════════ */
function sendToRow(row, batchInfo) {
    const i = row.rowIdx;
    let enviadosEnEstaFila = 0;
    const emailsToSend = row.emails.join(",");  // Gmail acepta múltiples en una llamada

    // V19.2: subject sin nombre del destinatario (display name "Triggui" + tarjeta.titulo)
    // Razón cuántica: nombre repetido en lista de Gmail = cansa. Mejor consistencia con tarjeta.
    // V19.2.4: si la celda tiene múltiples correos (ej: "a@ejemplo.com, b@ejemplo.com"),
    // FORZAR saludo sin nombre. El nombre de col A solo aplica a uno de los destinatarios;
    // saludar a una persona con el nombre de otra sería incoherente. Multi-email → saludo genérico.
    const nombreFila = row.emails.length > 1 ? "" : sanitizarNombre(data[i][0]);
    /* 🌐 D4 v4: el idioma de ESTA fila gobierna su correo */
  EMAIL_ENVIO_ACTUAL = row.emails[0] || "";
  try { IDIOMA_ENVIO_ACTUAL = leerIdiomaFila(sheet, i + 1); } catch (e) { IDIOMA_ENVIO_ACTUAL = "es"; }
  PERFIL_ENVIO_ACTUAL = (row.perfil === "kids") ? "kids" : "adultos";
  const _base = basePara(PERFIL_ENVIO_ACTUAL, IDIOMA_ENVIO_ACTUAL) || prep;
  const libroFila = _base.libro;      // C477: la edición de su perfil (la de Kids o la de adultos)
  const kidsFila = (PERFIL_ENVIO_ACTUAL === "kids");
    // ✉️ Lo de esta persona: su saludo, sus puertas, su caja y sus ajustes, con sus ligas firmadas (piezasDeFila_).
    const piezas = piezasDeFila_({ fila: data[i], enc: data[0], correo: row.emails[0] || "", nombre: nombreFila, libro: libroFila, vista: _base.vista });
    const subjectFila = piezas.asunto || _base.subject;   // la pregunta de la semana; a quien ya le llega por WhatsApp, la frase que abre su libro
    let htmlPersonalizado = ponerPiezas_(_base.finalHTML, piezas.html);
    let plainPersonalizado = ponerPiezas_(_base.finalPlain, piezas.plano);

    try {
      // V18h: headers anti-spam nivel dios
      /* 🛡️ red de seguridad: ningún marcador puede llegar a una bandeja */
      htmlPersonalizado = htmlPersonalizado.replace(/\{\{[A-Z_]+\}\}/g, "");
      plainPersonalizado = plainPersonalizado.replace(/\{\{[A-Z_]+\}\}/g, "");
      GmailApp.sendEmail(emailsToSend, subjectFila, plainPersonalizado, {
        htmlBody: htmlPersonalizado,
        inlineImages: _base.inlineImages || inlineImages,   // C477: la portada de SU edición
        name: REMITENTE_DISPLAY_NAME,
        replyTo: REMITENTE_REPLY_TO
      });
      enviadosEnEstaFila = row.emails.length;

      // Tracking en sheet
      sheet.getRange(i + 1, 10).setValue(libroFila.titulo);
      sheet.getRange(i + 1, 11).setValue(libroFila.autor || "");
      sheet.getRange(i + 1, 12).setValue(toPlainTextFromTokens(libroFila.tarjeta.parrafoBot || "").slice(0, 200));
      sheet.getRange(i + 1, 13).setValue(new Date());
      sheet.getRange(i + 1, 14).setValue(`#${formatEdicionNumero(libroFila._edicion_numero)}` + (kidsFila ? " Kids" : ""));
      if (colLibros) anotarLibroEnviado_(sheet, i + 1, libroFila, colLibros, data[i][colLibros - 1] === undefined ? "" : data[i][colLibros - 1]);

      const tipoEmoji = batchInfo.emoji || "🆕";
      const tipoLabel = batchInfo.label || "Envío";
      Logger.log(`${tipoEmoji} [${batchInfo.contador}/${maxEnviosBatch}] ${tipoLabel}: ${emailsToSend}`);

      return enviadosEnEstaFila;
    } catch (e) {
      Logger.log(`⚠️  Error con ${emailsToSend}: ${e.message}`);
      // C476: si el error es de cuota (el mensaje de Google, o la cuota ya en cero), el ciclo se detiene: lo demás sigue en la siguiente corrida.
      let restante = 1;
      try { restante = MailApp.getRemainingDailyQuota(); } catch (e2) {}
      if (/too many times|demasiadas veces|quota|cuota/i.test(String((e && e.message) || "")) || restante <= 0) errorDeCuota = true;
      return 0;
    }
  }

  // Ejecutar pipeline
  let enviadosMemberNuevos    = 0;
  let enviadosMemberRotacion  = 0;
  let enviadosFreeNuevos      = 0;
  let enviadosFreeRotacion    = 0;
  let enviadosBulkNuevos      = 0;
  let enviadosBulkRotacion    = 0;
  let filasProcesadas         = 0;
  let pendientesRestantes     = 0;
  let destinatariosEnviados   = 0;      // C476: la cuota se mide por destinatarios, no por filas
  let errorDeCuota            = false;  // C476: la cuota de Google se acabó a medio ciclo: se detiene
  let filasKidsEnviadas       = 0;      // C477: filas con perfil Kids que recibieron el correo Kids

  // Helper: determina la categoría de cada row para reporting
  function tipoDeRow(row) {
    if (poolMemberNuevos.includes(row))   return 'member_nuevo';
    if (poolMemberRotacion.includes(row)) return 'member_rotacion';
    if (poolFreeNuevos.includes(row))     return 'free_nuevo';
    if (poolFreeRotacion.includes(row))   return 'free_rotacion';
    if (poolBulkNuevos.includes(row))     return 'bulk_nuevo';
    return 'bulk_rotacion';
  }

  function emojiDeTipo(t) {
    if (t === 'member_nuevo')    return '💎';
    if (t === 'member_rotacion') return '💠';
    if (t === 'free_nuevo')      return '🟢';
    if (t === 'free_rotacion')   return '🔵';
    if (t === 'bulk_nuevo')      return '🟡';
    return '🟠';
  }

  function labelDeTipo(t) {
    if (t === 'member_nuevo')    return 'MEMBER-nuevo';
    if (t === 'member_rotacion') return 'MEMBER-rotación';
    if (t === 'free_nuevo')      return 'FREE-nuevo';
    if (t === 'free_rotacion')   return 'FREE-rotación';
    if (t === 'bulk_nuevo')      return 'BULK-nuevo';
    return 'BULK-rotación';
  }

  for (const row of pipeline) {
    // C476: se para en la cuota (contada por destinatarios: una fila puede traer varios correos) o al primer error de cuota.
    if (errorDeCuota || destinatariosEnviados + row.emails.length > maxEnviosBatch) {
      pendientesRestantes++;
      continue;
    }

    const tipo = tipoDeRow(row);
    const enviados = sendToRow(row, {
      contador: filasProcesadas + 1,
      tipo: tipo,
      emoji: emojiDeTipo(tipo),
      label: labelDeTipo(tipo)
    });

    if (enviados > 0) {
      filasProcesadas++;
      destinatariosEnviados += enviados;
      if (row.perfil === "kids") filasKidsEnviadas++;   // C477
      // V18l: registrar el envío en col P para respetar cap semanal
      recordSend(sheet, row.rowIdx + 1);  // +1 porque rowIdx es 0-based en data, 1-based en sheet

      if (tipo === 'member_nuevo')         enviadosMemberNuevos++;
      else if (tipo === 'member_rotacion') enviadosMemberRotacion++;
      else if (tipo === 'free_nuevo')      enviadosFreeNuevos++;
      else if (tipo === 'free_rotacion')   enviadosFreeRotacion++;
      else if (tipo === 'bulk_nuevo')      enviadosBulkNuevos++;
      else                                 enviadosBulkRotacion++;

      // V19.2.3: throttle entre envíos para evitar rate limit de Gmail.
      // 250ms es seguro (Gmail acepta ~4 req/s sin problemas).
      // Para 70 envíos: ~18s extra. Apps Script timeout manual 30min → margen amplio.
      Utilities.sleep(250);
    } else if (errorDeCuota) {
      pendientesRestantes++;   // C476: la que falló por cuota también queda para la siguiente corrida
    }
  }

  // ════════════════════════════════════════════════════════════════════════
  // Reporte final nivel dios cuántico-quark V18l
  // ════════════════════════════════════════════════════════════════════════
  const enviadosTotalMember = enviadosMemberNuevos + enviadosMemberRotacion;
  const enviadosTotalFree   = enviadosFreeNuevos + enviadosFreeRotacion;
  const enviadosTotalBulk   = enviadosBulkNuevos + enviadosBulkRotacion;

  Logger.log("");
  Logger.log("═══════════════════════════════════════════════════════════════");
  Logger.log(`🌒 Envío completado · "${libro.titulo}" · #${formatEdicionNumero(libro._edicion_numero)}`);
  Logger.log("═══════════════════════════════════════════════════════════════");
  Logger.log(`🧹 Duplicados eliminados al inicio:    ${dedupResult.dedupped}`);
  Logger.log(`💎 MEMBER nuevos:                      ${enviadosMemberNuevos}`);
  Logger.log(`💠 MEMBER rotación:                    ${enviadosMemberRotacion}`);
  Logger.log(`🟢 FREE nuevos:                        ${enviadosFreeNuevos}`);
  Logger.log(`🔵 FREE rotación:                      ${enviadosFreeRotacion}`);
  Logger.log(`🟡 BULK_LEGACY nuevos:                 ${enviadosBulkNuevos}`);
  Logger.log(`🟠 BULK_LEGACY rotación:               ${enviadosBulkRotacion}`);
  Logger.log("───────────────────────────────────────────────────────────────");
  Logger.log(`💎 Total MEMBER (cap 2/sem):           ${enviadosTotalMember}`);
  Logger.log(`🟢 Total FREE+RESUSCRITO (cap 1/sem):  ${enviadosTotalFree}`);
  Logger.log(`🟡 Total BULK_LEGACY (cap 1/sem):      ${enviadosTotalBulk}`);
  Logger.log("───────────────────────────────────────────────────────────────");
  Logger.log(`⏭️  Ya recibieron este libro:          ${skippedYaRecibieron}`);
  Logger.log(`🚫 Unsubscribed:                       ${skippedUnsubscribed}`);
  Logger.log(`🛑 Al cap semanal (esperan <7d):       ${skippedCapSemanal}`);
  Logger.log(`⏳ Pendientes para mañana:             ${pendientesRestantes}`);
  Logger.log(`⚠️  Filas sin email válido:            ${skippedSinEmail}`);
  Logger.log("───────────────────────────────────────────────────────────────");
  Logger.log(`📊 Total filas en sheet:               ${data.length - 1}`);
  Logger.log(`📨 Destinatarios enviados:             ${destinatariosEnviados}${errorDeCuota ? " (se detuvo: la cuota de Google se acabó)" : ""}`);
  Logger.log(`👧 Filas con perfil Kids que recibieron: ${filasKidsEnviadas}`);
  if (skippedKidsSinEdicion > 0) {
    const _bk = _bases["kids|es"] || {};
    Logger.log(`👧 Filas Kids sin correo (no se pudo armar): ${skippedKidsSinEdicion} · ${_bk.reason || "sin motivo"}`);
    try {
      if (MailApp.getRemainingDailyQuota() > 0) {
        MailApp.sendEmail(DIAG_EMAIL, "Triggui: el correo Kids de hoy no salió",
          "El correo de adultos siguió su curso; el de Kids no salió porque no se pudo armar con contenido_kids.json.\n\n" +
          "Motivo: " + (_bk.reason || "sin motivo") + "\nFilas con perfil Kids que esperan: " + skippedKidsSinEdicion +
          "\n\nCuando se arregle, la siguiente corrida de enviarTrigguiLunes se lo manda a quien le falte.");
      }
    } catch (e) { Logger.log("⚠️ No pude avisar del correo Kids: " + e.message); }
  }
  PERFIL_ENVIO_ACTUAL = "adultos";
  Logger.log(`📬 Quota Gmail restante después:       ${MailApp.getRemainingDailyQuota()}`);

  // 📮 Marcador del cartero: memoria de la ultima edicion repartida
  // (la col J ya garantiza cero repeticiones per-capita; esto es
  //  observabilidad pura y ancla de futuras guardas)
  if (filasProcesadas > 0) {
    PropertiesService.getScriptProperties()
      .setProperty('ULTIMA_EDICION_ENVIADA', String(libro._edicion_numero || ''));
    Logger.log(`📮 Marcador: ULTIMA_EDICION_ENVIADA = #${formatEdicionNumero(libro._edicion_numero)}`);
  }

  if (pendientesRestantes > 0) {
    Logger.log("");
    Logger.log(`💡 Quedan ${pendientesRestantes} pendientes. Ejecuta mañana cuando`);
    Logger.log(`   tu quota Gmail se renueve. El sistema priorizará automáticamente:`);
    Logger.log(`   1. MEMBER nuevos / rotación (cap 2/sem)`);
    Logger.log(`   2. FREE+RESUSCRITO nuevos / rotación (cap 1/sem)`);
    Logger.log(`   3. BULK_LEGACY nuevos / rotación (cap 1/sem)`);
  }
  if (skippedCapSemanal > 0) {
    Logger.log("");
    Logger.log(`🛑 ${skippedCapSemanal} filas saltadas por cap semanal.`);
    Logger.log(`   Auto-liberación: pasan 7 días calendario desde último envío.`);
  }
  if (poolMemberNuevos.length === 0 && poolFreeNuevos.length === 0 && poolBulkNuevos.length === 0 && skippedYaRecibieron === data.length - 1 - skippedSinEmail) {
    Logger.log("");
    Logger.log(`🎯 TODA tu base ya recibió este libro. Genera uno nuevo.`);
  } else if (pendientesRestantes > 0) {
    Logger.log("");
    Logger.log(`⏳ Quedan ${pendientesRestantes} para la siguiente corrida: ${errorDeCuota ? "la cuota de Google se acabó" : "la cuota del día ya se usó"}.`);
  } else {
    Logger.log("");
    Logger.log(`🎯 Base completa cubierta en este batch.`);
  }
}

/* ═════════════════════ 📚 EL SEGUNDO CORREO DE LA SEMANA (C477, paso 3) ═════════════════════
 * El plan de $149, el Anual y la prueba prometen dos correos por semana (getCapSemanal = 2). El primero es el del
 * lunes; este es el segundo: un libro de su perfil que a esa persona todavía no le ha llegado.
 *   · Quién: tope 2, sin baja ni prueba vencida, sin llegar a su tope, y cuyo último envío fue el de ESTE lunes.
 *     Si recibió algo después (una bienvenida a media semana) o si el del lunes no le ha llegado, espera: así el
 *     lunes siguiente nunca se le bloquea.
 *   · Qué libro (elegirLibroSegundo_): de adultos, primero una edición del archivo anterior a su alta (esas nunca
 *     le llegaron) y después un libro del catálogo de la app que nunca fue edición; de Kids, uno del catálogo Kids
 *     que no sea la edición de esta semana. Nunca uno de su historia (LIBROS) ni el de su columna J. Primero los
 *     que tienen página (sus puertas abren), y entre ellos uno fijo por persona y semana (correr dos veces elige
 *     lo mismo).
 *   · Cómo: el mismo correo del lunes, con el libro elegido y la línea «Tu segundo libro de la semana», a todos
 *     los correos de la fila; se anota en su historia y en su tope (columna P), no en las columnas J a N, que son
 *     las del lunes.
 * El lunes no corre. ensayoSegundoCorreo() dice a quién le tocaría qué, sin mandar nada. El activador lo instala
 * instalarSegundoCorreo(), con el go de Badir (es una tarea programada).
 * ══════════════════════════════════════════════════════════════════════════════════════════════════ */
const CONTENIDO_CATALOGO_URL = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/contenido.json";
const SEGUNDO_DIA = "THURSDAY";   // el jueves; el del lunes sale hacia las 7:37
const SEGUNDO_HORA = 7;
const SEGUNDO_ETIQUETA = "(segundo de la semana)";
const SEGUNDO_MARGEN_ALTA_MS = 6 * 60 * 60 * 1000;   // entre generar una edición y que llegue a los correos

function enviarTrigguiSegundo(e) { return correrSegundo_(esFecha_(e) ? e : new Date(), false); }
function ensayoSegundoCorreo() { return correrSegundo_(new Date(), true); }

function instalarSegundoCorreo() {
  quitarSegundoCorreo();
  ScriptApp.newTrigger("enviarTrigguiSegundo").timeBased().onWeekDay(ScriptApp.WeekDay[SEGUNDO_DIA]).atHour(SEGUNDO_HORA).create();
  Logger.log("Listo: el segundo correo de la semana sale los jueves hacia las " + SEGUNDO_HORA + ".");
}

function quitarSegundoCorreo() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "enviarTrigguiSegundo") ScriptApp.deleteTrigger(t);
  });
}

function esFecha_(x) { return Object.prototype.toString.call(x) === "[object Date]" && !isNaN(x.getTime()); }

/** La fecha local (yyyy-MM-dd) de un momento, en la zona del guion. */
function diaLocal_(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd"); }

/** El lunes (yyyy-MM-dd) de la semana de un día local (yyyy-MM-dd). */
function lunesDe_(dia) {
  const d = new Date(dia + "T12:00:00Z");
  const atras = (d.getUTCDay() + 6) % 7;   // lunes 0 … domingo 6
  return new Date(d.getTime() - atras * 86400000).toISOString().slice(0, 10);
}

/** La fecha de alta de una fila: la columna F (la del formulario o de Stripe) o, si no hay, la de su prueba. */
function fechaDeAlta_(fila) {
  if (esFecha_(fila[5])) return fila[5];
  const t = extractFechaInicioTrial(fila);
  if (t) { const d = new Date(t + "T00:00:00"); if (!isNaN(d.getTime())) return d; }
  return null;
}

function fechaDeLibro_(libro) {
  const d = new Date(String((libro && libro._manual_generated_at) || ""));
  return isNaN(d.getTime()) ? null : d;
}

function semillaSegundo_(correo, lunes) {
  const s = String(correo || "").toLowerCase() + "|" + lunes;
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return Math.abs(h);
}

/** Los tres catálogos, una vez por corrida. Sin el de adultos no se sigue (truena con su motivo); sin los otros
 *  dos se sigue con lo que hay, y se dice. */
function cargarCatalogosSegundo_() {
  const leer = function (url) {
    const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error("HTTP " + r.getResponseCode() + " al leer " + url.split("/").pop());
    const j = JSON.parse(r.getContentText("UTF-8"));
    return Array.isArray(j && j.libros) ? j.libros : [];
  };
  const manual = leer(CONTENIDO_URL);
  if (!manual.length) throw new Error("contenido_manual.json sin libros");
  const avisos = [];
  let catalogo = [], kids = [];
  try { catalogo = leer(CONTENIDO_CATALOGO_URL); } catch (e) { avisos.push(e.message); }
  try { kids = leer(CONTENIDO_KIDS_URL); } catch (e) { avisos.push(e.message); }
  return { manual: manual, catalogo: catalogo, kids: kids, avisos: avisos };
}

/** El libro del segundo correo de una fila (ver arriba). excluir: fichas que no valen en esta corrida (una página
 *  que no abrió). Regresa { libro, perfil, grupo } con libro null si no queda ninguno. */
function elegirLibroSegundo_(fila, encabezados, cats, semilla, excluir) {
  const perfil = perfilDeFila_(fila, encabezados);
  const cH = columnaPorEncabezado_(encabezados, LIBROS_HEADER);
  const historia = fichasDeTexto_(cH ? fila[cH - 1] : "").concat(Object.keys(excluir || {}));
  const j = normalTitulo_(fila[9]);
  const fuera = function (b) {   // que el correo se pueda armar, con portada, y que no lo haya recibido
    if (!b || !validarLibroEmail(b).ok || !getPortadaURL(b)) return true;
    return libroEnHistoria_(b, historia) || (!!j && normalTitulo_(b.titulo) === j);
  };
  const ordenar = function (lista) {   // con página primero (slug), después sin página; cada grupo en un orden fijo
    const fijo = function (a, b) { return fichaLibro_(a) < fichaLibro_(b) ? -1 : (fichaLibro_(a) > fichaLibro_(b) ? 1 : 0); };
    return [lista.filter(function (b) { return fichaLibro_(b).indexOf("t:") !== 0; }).sort(fijo),
            lista.filter(function (b) { return fichaLibro_(b).indexOf("t:") === 0; }).sort(fijo)];
  };
  let grupos;
  if (perfil === "kids") {
    const actual = fichasDeLibro_(cats.kids[0]);
    grupos = ordenar(cats.kids.slice(1).filter(function (b) { return !fuera(b) && !libroEnHistoria_(b, actual); }));
  } else {
    const ediciones = cats.manual;   // [0] es la de esta semana
    const deEdicion = {};
    ediciones.forEach(function (b) { if (b) deEdicion[normalTitulo_(b.titulo)] = true; });
    const alta = fechaDeAlta_(fila);
    let archivo = [];
    if (alta) {
      // La edición que estaba al día en su alta y las de después pudieron llegarle; las anteriores, nunca. Una
      // edición se genera antes de publicarse: con el margen, un alta en esa ventana cuenta la anterior como
      // recibida (cuesta, a lo más, un libro).
      const limite = alta.getTime() - SEGUNDO_MARGEN_ALTA_MS;
      const fechas = ediciones.map(fechaDeLibro_);
      let corte = null;
      fechas.forEach(function (f) { if (f && f.getTime() <= limite && (!corte || f.getTime() > corte.getTime())) corte = f; });
      if (corte) archivo = ediciones.slice(1).filter(function (b, k) { const f = fechas[k + 1]; return !!f && f.getTime() < corte.getTime() && !fuera(b); });
    }
    const nuncaEdicion = (cats.catalogo || []).filter(function (b) {
      return !!b && !b._edicion_numero && !b._manual && !deEdicion[normalTitulo_(b.titulo)] && !fuera(b);
    });
    grupos = ordenar(archivo).concat(ordenar(nuncaEdicion));
  }
  for (let g = 0; g < grupos.length; g++) {
    if (grupos[g].length) return { libro: grupos[g][semilla % grupos[g].length], perfil: perfil, grupo: g };
  }
  return { libro: null, perfil: perfil, grupo: -1 };
}

/** ¿Abre la página de ese libro? Un libro sin slug no tiene página: su correo va sin puertas, y vale. */
function paginaExiste_(libro, perfil, cache) {
  const f = fichaLibro_(libro);
  if (f.indexOf("t:") === 0) return true;
  if (f in cache) return cache[f];
  let ok = false;
  try {
    ok = UrlFetchApp.fetch("https://app.triggui.com/" + (perfil === "kids" ? "kids/t/" : "t/") + f + "/",
      { muteHttpExceptions: true, followRedirects: true }).getResponseCode() === 200;
  } catch (e) { ok = false; }
  cache[f] = ok;
  return ok;
}

function avisarSegundo_(texto) {
  try {
    if (MailApp.getRemainingDailyQuota() > 0) MailApp.sendEmail(DIAG_EMAIL, "Triggui: el segundo correo de la semana", texto);
  } catch (e) { Logger.log("⚠️ No pude avisar del segundo correo: " + e.message); }
}

function correrSegundo_(hoy, ensayo) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) { avisarSegundo_("No salió: no existe la hoja «" + SHEET_NAME + "»."); return { ok: false, motivo: "hoja" }; }
  const hoyLocal = diaLocal_(hoy);
  const lunes = lunesDe_(hoyLocal);
  if (hoyLocal === lunes && !ensayo) {
    Logger.log("Hoy es lunes: el segundo correo de la semana sale otro día.");
    return { ok: true, motivo: "lunes", enviados: 0 };
  }
  // ¿Queda otro día de esta semana para lo que no salga hoy? El domingo ya no: el lunes empieza otra.
  const quedaSemana = lunesDe_(diaLocal_(new Date(hoy.getTime() + 86400000))) === lunes;
  let cats;
  try { cats = cargarCatalogosSegundo_(); }
  catch (err) {
    if (!ensayo) avisarSegundo_("No salió: no pude leer los catálogos (" + err.message + "). " +
      (quedaSemana ? "Cuando se arregle, corre enviarTrigguiSegundo() a más tardar el domingo: no repite a nadie." : "Hoy es domingo: esta semana ya no sale."));
    return { ok: false, motivo: err.message };
  }
  const maxEnvios = Math.max(0, MailApp.getRemainingDailyQuota() - 20);   // la misma reserva del lunes
  const data = sheet.getDataRange().getValues();
  const enc = data[0] || [];
  const candidatos = [];
  let esperanLunes = 0;
  for (let i = 1; i < data.length; i++) {
    const fila = data[i];
    const correos = parseEmailsFromCell(fila[2]);
    if (!correos.length || isRowUnsubscribed(fila)) continue;
    const estado = String(fila[UNSUBSCRIBE_COL - 1] || "").trim().toUpperCase();
    if (estado.indexOf("SUBSCRIBED_EXPIRED") === 0 || debeMarcarseExpired(fila)) continue;
    if (getCapSemanal(fila) < 2) continue;
    // La semana de calendario (de lunes a domingo). Sale si su único envío de esta semana es el de este lunes
    // (su segundo correo); o si no ha recibido nada esta semana pero ya tenía la edición de su perfil (el lunes
    // la saltó por su historia): ese es su correo de la semana. Así nunca se le bloquea el lunes siguiente.
    const envios = parseTimestamps(fila[SENDS_WEEK_COL - 1]);
    const deEstaSemana = envios.filter(function (t) { return diaLocal_(new Date(t)) >= lunes; });
    if (deEstaSemana.length === 1 && diaLocal_(new Date(deEstaSemana[0])) === lunes) {
      candidatos.push({ i: i, correos: correos, miembro: isRowSubscribedMember(fila), segundo: true });
    } else if (deEstaSemana.length === 0 && envios.length > 0) {
      const edicion = perfilDeFila_(fila, enc) === "kids" ? cats.kids[0] : cats.manual[0];
      if (edicion && yaRecibioLibro_(fila, enc, edicion)) candidatos.push({ i: i, correos: correos, miembro: isRowSubscribedMember(fila), segundo: false });
      else esperanLunes++;   // le falta la edición de esta semana: es del envío del lunes, no de este
    }
  }
  candidatos.sort(function (a, b) { return (b.miembro ? 1 : 0) - (a.miembro ? 1 : 0); });   // los que pagan primero

  const r = { ok: true, candidatos: candidatos.length, filas: 0, enviados: 0, kids: 0, sinLibro: 0, sinPagina: 0, errores: 0,
    pendientes: 0, sinTope: 0, sinHistoria: 0, esperanLunes: esperanLunes, plan: [] };
  const paginas = {};
  let errorDeCuota = false;
  for (let k = 0; k < candidatos.length; k++) {
    const c = candidatos[k];
    if (!ensayo && (errorDeCuota || r.enviados + c.correos.length > maxEnvios)) { r.pendientes++; continue; }
    const fila = data[c.i];
    const excluir = {};
    let elegido = null, cayeron = 0;
    for (let intento = 0; intento < 5 && !elegido; intento++) {
      const e2 = elegirLibroSegundo_(fila, enc, cats, semillaSegundo_(c.correos[0], lunes), excluir);
      if (!e2.libro || paginaExiste_(e2.libro, e2.perfil, paginas)) elegido = e2;
      else { cayeron++; fichasDeLibro_(e2.libro).forEach(function (f) { excluir[f] = true; }); }
    }
    if (!elegido || !elegido.libro) { if (cayeron) r.sinPagina++; else r.sinLibro++; continue; }
    if (ensayo) { r.plan.push({ fila: c.i + 1, perfil: elegido.perfil, libro: fichaLibro_(elegido.libro), grupo: elegido.grupo, segundo: c.segundo }); continue; }
    const envio = enviarTrigguiAUno(c.correos[0], c.i + 1, c.correos.length > 1 ? "" : String(fila[0] || ""),
      { libro: elegido.libro, etiqueta: SEGUNDO_ETIQUETA, para: c.correos.join(","), sinNombre: c.correos.length > 1, soloHistoria: true, motivo: c.segundo ? "segundo" : "" });
    if (envio && envio.ok) {
      r.filas++;
      r.enviados += c.correos.length;
      if (elegido.perfil === "kids") r.kids++;
      if (envio.historia === false) r.sinHistoria++;
      try { recordSend(sheet, c.i + 1); }
      catch (e) { r.sinTope++; Logger.log("⚠️ Segundo correo, fila " + (c.i + 1) + ": salió, pero no pude anotar su tope: " + e.message); }
      Utilities.sleep(250);
    } else {
      r.errores++;
      const motivo = String((envio && envio.reason) || "sin motivo");
      Logger.log("⚠️ Segundo correo, fila " + (c.i + 1) + ": " + motivo);
      let restante = 1;
      try { restante = MailApp.getRemainingDailyQuota(); } catch (x) {}
      if (/too many times|demasiadas veces|quota|cuota/i.test(motivo) || restante <= 0) errorDeCuota = true;
    }
  }
  PERFIL_ENVIO_ACTUAL = "adultos";
  Logger.log("📚 Segundo correo" + (ensayo ? " (ensayo, no salió nada)" : "") + ": " + r.candidatos + " con derecho esta semana; " +
    (ensayo ? r.plan.length + " con libro" : r.filas + " filas y " + r.enviados + " correos, " + r.kids + " de Kids") +
    "; sin libro que no hayan recibido: " + r.sinLibro + "; sin página que abra: " + r.sinPagina + "; errores: " + r.errores +
    "; para la siguiente corrida: " + r.pendientes + "; esperan el correo de este lunes: " + r.esperanLunes);
  if (ensayo) { Logger.log(JSON.stringify(r.plan)); return r; }
  if (r.sinLibro || r.sinPagina || r.errores || r.pendientes || r.sinTope || r.sinHistoria || r.esperanLunes || cats.avisos.length) {
    avisarSegundo_("Salieron " + r.enviados + " correos (" + r.filas + " filas) de " + r.candidatos + " con derecho esta semana." +
      (r.sinLibro ? "\nSin un libro que no hayan recibido: " + r.sinLibro + " (el archivo y el catálogo ya se les acabaron; no les salió)." : "") +
      (r.sinPagina ? "\nSin un libro cuya página abra: " + r.sinPagina + " (las páginas de sus libros no abrieron hoy; no les salió)." : "") +
      (r.errores ? "\nCon error al mandar: " + r.errores + " (el registro de la ejecución dice cuál)." : "") +
      (r.pendientes ? "\nSin cuota hoy: " + r.pendientes + ". " + (quedaSemana ? "Corre enviarTrigguiSegundo() mañana: no repite a nadie." :
        "Hoy es domingo: esta semana ya no les sale.") : "") +
      (r.sinTope ? "\nLes salió, pero no pude anotar su tope (columna P): " + r.sinTope + ". Anótalo a mano antes de volver a correrlo, o recibirían otro." : "") +
      (r.sinHistoria ? "\nLes salió, pero no pude anotar el libro en su historia (columna LIBROS): " + r.sinHistoria + "." : "") +
      (r.esperanLunes ? "\nNo han recibido el correo de este lunes: " + r.esperanLunes + ". Corre enviarTrigguiLunes() para mandárselo." : "") +
      (cats.avisos.length ? "\nCatálogos que no pude leer: " + cats.avisos.join("; ") + "." : ""));
  }
  return r;
}

/* ═════════════════════ 🌒 LA VÍSPERA (C831, 13 de diciembre de 2026) ═════════════════════
 * El horno publica la edición la tarde anterior: Kids el domingo y el miércoles desde las 16:17, adultos desde las
 * 17:17 (crones de .github/workflows/triggui.yml; GitHub suele arrancarlos de 5 a 15 minutos tarde y cada edición
 * tarda unos 15 minutos en salir). A las 19, este aviso le manda a Badir (DIAG_EMAIL):
 *   · los correos de adultos y de Kids tal como los van a recibir, sin fila: no tocan la hoja, la historia ni el tope;
 *   · el domingo, si el WhatsApp de los lunes está prendido (WA_ACTIVO), las dos plantillas a su teléfono de prueba;
 *   · al final, un correo con lo que sale mañana en cada catálogo (número, título, autor y página) y cómo cambiarlo.
 * Si un catálogo no trae una edición de las últimas VISPERA_NUEVA_HORAS horas (la lista estaba vacía, ningún título
 * se consiguió, la puerta de identidad lo detuvo o GitHub no corrió), ese correo lo dice primero, con cómo sacarla a
 * mano. ensayoVispera() dice lo que mandaría, sin mandar nada. El activador lo instala instalarAvisoVispera(), con
 * el go de Badir (es una tarea programada).
 * ══════════════════════════════════════════════════════════════════════════════════════════════ */
const VISPERA_HORA = 19;
const VISPERA_DIAS = ["SUNDAY", "WEDNESDAY"];
const VISPERA_NUEVA_HORAS = 8;
const VISPERA_ACCIONES = "https://github.com/badirnakid/triggui-app/actions/workflows/triggui.yml";
const VISPERA_CATALOGOS = [
  { perfil: "adultos", nombre: "Adultos", url: CONTENIDO_URL, ruta: "t/", modo: "adulto" },
  { perfil: "kids", nombre: "Kids", url: CONTENIDO_KIDS_URL, ruta: "kids/t/", modo: "kids" }
];

function avisoVispera(e) { return correrVispera_(esFecha_(e) ? e : new Date(), false); }
function ensayoVispera() { return correrVispera_(new Date(), true); }

function instalarAvisoVispera() {
  quitarAvisoVispera();
  VISPERA_DIAS.forEach(function (d) {
    ScriptApp.newTrigger("avisoVispera").timeBased().onWeekDay(ScriptApp.WeekDay[d]).atHour(VISPERA_HORA).create();
  });
  Logger.log("Listo: el aviso de la víspera sale los domingos y los miércoles hacia las " + VISPERA_HORA + ".");
}

function quitarAvisoVispera() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "avisoVispera") ScriptApp.deleteTrigger(t);
  });
}

/** Lo que trae cada catálogo: su edición más nueva, si es de las últimas horas y su página. */
function estadoVispera_(ahora) {
  return VISPERA_CATALOGOS.map(function (c) {
    const s = { perfil: c.perfil, nombre: c.nombre, modo: c.modo, libro: null, nueva: false, generada: null, motivo: "", pagina: "" };
    try {
      const r = UrlFetchApp.fetch(c.url, { muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) throw new Error("HTTP " + r.getResponseCode());
      const j = JSON.parse(r.getContentText("UTF-8"));
      s.libro = (Array.isArray(j && j.libros) && j.libros[0]) || null;
      if (!s.libro) s.motivo = "el catálogo no trae libros";
    } catch (err) { s.motivo = "no pude leer el catálogo: " + err.message; }
    if (s.libro) {
      s.generada = fechaDeLibro_(s.libro);
      const edad = s.generada ? ahora.getTime() - s.generada.getTime() : Infinity;
      s.nueva = edad >= -10 * 60 * 1000 && edad <= VISPERA_NUEVA_HORAS * 3600 * 1000;   // diez minutos de reloj distinto
      if (s.libro._slug) s.pagina = "https://app.triggui.com/" + c.ruta + s.libro._slug + "/";
      if (!s.nueva) s.motivo = "la publicada sigue siendo la anterior";
    }
    return s;
  });
}

function nombreVispera_(libro) {
  const b = libro || {};
  const num = formatEdicionNumero(b._edicion_numero);
  return (num ? "#" + num + " " : "") + "«" + (b.titulo || "sin título") + "»" + (b.autor ? ", de " + b.autor : "");
}

function correrVispera_(ahora, ensayo) {
  const estado = estadoVispera_(ahora);
  const domingo = new Date(diaLocal_(ahora) + "T12:00:00Z").getUTCDay() === 0;
  const nuevas = estado.filter(function (s) { return s.nueva; });
  const faltan = estado.filter(function (s) { return !s.nueva; });
  const r = { ok: true, ensayo: !!ensayo, estado: estado.map(function (s) {
    return { perfil: s.perfil, nueva: s.nueva, libro: s.libro ? nombreVispera_(s.libro) : "", motivo: s.motivo, pagina: s.pagina };
  }), correos: 0, whatsapp: [] };

  // 1. Los correos tal como los van a recibir (primero, para que el resumen quede arriba en el buzón).
  const previas = [];
  if (!ensayo) {
    nuevas.forEach(function (s) {
      let envio = null;
      try {
        if (MailApp.getRemainingDailyQuota() < 5) envio = { ok: false, reason: "sin cuota de correo hoy" };
        else envio = enviarTrigguiAUno(DIAG_EMAIL, 0, "Badir", { libro: s.libro, perfil: s.perfil, pregunta: domingo ? new Date(ahora.getTime() + 86400000) : null });
      } catch (e) { envio = { ok: false, reason: e.message }; }
      if (envio && envio.ok) r.correos++;
      previas.push({ nombre: s.nombre, ok: !!(envio && envio.ok), motivo: (envio && envio.reason) || "sin motivo" });
    });
    PERFIL_ENVIO_ACTUAL = "adultos";
  }

  // 2. El domingo, el WhatsApp de las 9 a tu teléfono de prueba, si está prendido.
  let lineaWa = "";
  if (domingo) {
    const cfg = waConfig_();
    if (!cfg.activo) lineaWa = "El WhatsApp de los lunes sigue apagado (WA_ACTIVO): no te mandé su prueba.";
    else if (!ensayo) {
      nuevas.forEach(function (s) {
        let w = null;
        // Lo mismo que va a salir a las 9: la pregunta del lunes, la de adultos y la de Kids, si está prendida y Meta ya la aprobó; si no, el libro de la semana.
        try { w = (typeof puMuestra_ === "function" && puMuestra_(new Date(ahora.getTime() + 86400000), s.perfil === "kids")) || waProbar_("es", s.perfil === "kids" ? "kids" : "adultos"); } catch (e) { w = { ok: false, detalle: e.message }; }
        const motivo = w ? (w.aviso || [w.codigo || w.http, w.detalle].filter(function (x) { return !!x; }).join(": ")) : "";
        r.whatsapp.push(s.nombre + ": " + (w && w.ok ? "te llegó a tu WhatsApp de prueba" : "no salió (" + (motivo || "sin motivo") + ")"));
      });
      lineaWa = r.whatsapp.length ? "WhatsApp de prueba, como el de las 9: " + r.whatsapp.join("; ") + "." : "";
    } else lineaWa = "El domingo te manda también el WhatsApp de prueba de cada catálogo.";
  }

  // 2 bis. Los botones de WhatsApp de los libros que vienen: se mandan a Meta con días de anticipación (tarda hasta 24 horas).
  let lineaBotones = "";
  try {
    if (!ensayo) waPrepararLibros();
    lineaBotones = waBotonesQueVienen_();
  } catch (e) { Logger.log("⚠️ Botones de los libros que vienen: " + e.message); }

  // 3. El resumen.
  const tz = Session.getScriptTimeZone();
  const lineas = estado.map(function (s) {
    if (s.nueva) return s.nombre + ": " + nombreVispera_(s.libro) + "." + (s.pagina ? "\nPágina: " + s.pagina : "");
    return "⚠️ " + s.nombre + ": no salió la edición de mañana (" + s.motivo + ")." +
      (s.libro ? " La publicada es " + nombreVispera_(s.libro) + (s.generada ? ", del " + Utilities.formatDate(s.generada, tz, "dd/MM HH:mm") : "") + "." : "") +
      "\nPor qué: la corrida de hoy en " + VISPERA_ACCIONES + ". Para sacarla a mano, los pasos de abajo con el catálogo «" + s.modo + "».";
  });
  const titulo = function (s) { return "«" + ((s.libro && s.libro.titulo) || "") + "»"; };
  const asunto = faltan.length
    ? "Triggui: ⚠️ " + (faltan.length === estado.length ? "no salió ninguna edición" : "no salió la edición de " + faltan[0].nombre) + " para mañana"
    : "Triggui: mañana sale " + titulo(estado[0]) + " y, en Kids, " + titulo(estado[1]);
  const texto = "Lo que sale mañana a las 7 por correo" + (domingo ? " (y a las 9 por WhatsApp, si está prendido)" : "") + ":\n\n" +
    lineas.join("\n\n") + "\n\n" +
    (previas.some(function (p) { return p.ok; }) ? "Los correos tal como los van a recibir te llegaron aparte (" +
      previas.filter(function (p) { return p.ok; }).map(function (p) { return p.nombre; }).join(" y ") + "). Son de verdad: no toques «darme de baja» en ellos.\n" : "") +
    (previas.some(function (p) { return !p.ok; }) ? "No te llegó la muestra de " +
      previas.filter(function (p) { return !p.ok; }).map(function (p) { return p.nombre + " (" + p.motivo + ")"; }).join(" ni la de ") + ".\n" : "") +
    (lineaWa ? lineaWa + "\n" : "") +
    (lineaBotones ? "\nLos botones de WhatsApp de los libros que vienen:\n" + lineaBotones + "\n" : "") +
    "\nSi no te gusta una, cámbiala a más tardar a las 6 de la mañana:\n" +
    "1. Abre " + VISPERA_ACCIONES + " y toca «Run workflow».\n" +
    "2. En «¿Qué generar?» elige «🎬 Publicar ya el siguiente libro» y, en «Catálogo», adulto o kids.\n" +
    "3. Toca el botón verde «Run workflow». En unos 15 minutos queda publicado el siguiente libro de la lista, y el correo de las 7 lleva ese. " +
    "El que no te gustó ya salió de la lista; su página se queda en la app.";
  r.asunto = asunto;
  r.texto = texto;
  if (ensayo) { Logger.log("🌒 Víspera (ensayo, no salió nada): " + asunto + "\n\n" + texto); return r; }
  try {
    if (MailApp.getRemainingDailyQuota() > 0) { MailApp.sendEmail(DIAG_EMAIL, asunto, texto); r.correos++; }
    else r.ok = false;
  } catch (e) { r.ok = false; Logger.log("⚠️ No pude mandar el aviso de la víspera: " + e.message); }
  Logger.log("🌒 Víspera: " + asunto + " · correos: " + r.correos + (r.whatsapp.length ? " · WhatsApp: " + r.whatsapp.join("; ") : ""));
  return r;
}

/* ═══════════════════════ PREVIEW EN DRIVE ═══════════════════════════════
 *
 * Genera el mismo HTML que enviarTrigguiLunes pero lo guarda como archivo
 * Drive (HTML + PDF) para preview visual sin enviar emails reales.
 *
 * Útil para QA antes de un envío real.
 * ══════════════════════════════════════════════════════════════════════════ */
function guardarTarjetaEnDrive() {
  let libros = [];
  try {
    const resp = UrlFetchApp.fetch(CONTENIDO_URL);
    libros = (JSON.parse(resp.getContentText("UTF-8")).libros || []);
  } catch (e) {
    Logger.log("❌ Error leyendo contenido_manual.json: " + e.message);
    return;
  }
  if (!libros.length) { Logger.log("❌ No hay libros."); return; }

  const libro = libros[0];
  const validacion = validarLibroEmail(libro);
  if (!validacion.ok) {
    Logger.log("❌ ABORT: libros[0] inválido — " + validacion.reason);
    return;
  }

  // Portada embebida (data URI Base64 para preview offline)
  const portadaUrl = getPortadaURL(libro);
  let portadaRef = "";
  if (portadaUrl) {
    try {
      const r = UrlFetchApp.fetch(portadaUrl, { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) {
        const b = r.getBlob();
        portadaRef = "data:" + b.getContentType() + ";base64," + Utilities.base64Encode(b.getBytes());
      }
    } catch (e) { Logger.log("⚠️ No se pudo embeber portada: " + e.message); }
  }

  let html = renderTarjetaEditorial(libro, portadaRef).replace(/\{\{[A-Z_]+\}\}/g, "");

  // Logo Triggui como data URI (preview Drive necesita data URI, no cid:)
  try {
    const logoName = (TRIGGUI_STYLE_CONFIG.logoVariant === "negro")
      ? "trigguiletrasnegro.jpg"
      : "trigguiletrascolor3.png";
    const it = DriveApp.getFilesByName(logoName);
    if (it.hasNext()) {
      const logoBlob = it.next().getBlob();
      const dataUri = "data:" + logoBlob.getContentType() + ";base64," +
                      Utilities.base64Encode(logoBlob.getBytes());
      html = html.replace(/cid:logoTriggui/g, dataUri);
    }
  } catch (e) { Logger.log("⚠️ No se pudo embeber logo: " + e.message); }

  // Guardar HTML + PDF en Drive
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss");
  const htmlFile = DriveApp.createFile("TarjetaTriggui-V18-" + stamp + ".html", html, MimeType.HTML);
  htmlFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const out = HtmlService.createHtmlOutput(html)
    .setWidth(TRIGGUI_STYLE_CONFIG.cardWidth + 40)
    .setHeight(900);
  const pdfBlob = out.getAs(MimeType.PDF).setName("TarjetaTriggui-V18-" + stamp + ".pdf");
  const pdfFile = DriveApp.createFile(pdfBlob);
  pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  Logger.log("✅ HTML preview: " + htmlFile.getUrl());
  Logger.log("✅ PDF preview:  " + pdfFile.getUrl());
  Logger.log(`📖 Libro: "${libro.titulo}" — Edición #${formatEdicionNumero(libro._edicion_numero)}`);
}

/* ═════════════════════ FUNCIONES AUXILIARES NIVEL DIOS ══════════════════ */

/**
 * V18 NUEVO: test rápido sin enviar emails. Genera HTML preview en Drive.
 * Usar este antes de enviarTrigguiLunes() para verificar visualmente.
 */
function testPreviewTarjeta() {
  Logger.log("🧪 Generando preview de la tarjeta V18 nivel dios cuántico-quark...");
  guardarTarjetaEnDrive();
}


/* ════════════════════════════════════════════════════════════════════════
 * V19.2.3 — HELPERS NIVEL DIOS PARA PRUEBA DE FUEGO
 * ════════════════════════════════════════════════════════════════════════ */

/**
 * Imprime cuántos emails quedan en el quota diario de Gmail.
 * Run > verQuota → View > Executions → Click la corrida → ver Logs
 */
function verQuota() {
  const q = MailApp.getRemainingDailyQuota();
  Logger.log("══════════════════════════════════════════════");
  Logger.log("📬 Quota Gmail restante hoy: " + q + " emails");
  Logger.log("══════════════════════════════════════════════");
  Logger.log("Cuenta consumer free: límite 100/día");
  Logger.log("Cuenta Workspace de pago: 1500-2000/día");
  Logger.log("");
  Logger.log("El masivo usa buffer de 5 → envía hasta (quota - 5)");
  Logger.log("Con " + q + " quota → máximo " + Math.max(0, q-5) + " envíos");
}

/**
 * DRY RUN del masivo — NO envía emails, solo simula.
 * Muestra exactamente cuántas filas hay, en qué pools caerían,
 * cuántas recibirían, cuántas se saltarían y por qué.
 * 
 * Úsalo ANTES de enviarTrigguiLunes() para verificar todo está OK.
 */
function previewMasivo() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) { Logger.log("❌ No existe la hoja: " + SHEET_NAME); return; }

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) { Logger.log("❌ Sheet vacío"); return; }

  // 1. Cargar contenido
  const prep = prepararEmailParaEnvio();
  if (!prep.ok) {
    Logger.log("❌ Error preparando email: " + prep.reason);
    return;
  }
  const libro = prep.libro;

  Logger.log("═══════════════════════════════════════════════════════════════");
  Logger.log("🌒 PREVIEW MASIVO — DRY RUN nivel dios cuántico-quark");
  Logger.log("═══════════════════════════════════════════════════════════════");
  Logger.log("");
  Logger.log("📖 Libro que se enviaría:");
  Logger.log("   Título: " + libro.titulo);
  Logger.log("   Autor:  " + libro.autor);
  Logger.log("   Edición: #" + formatEdicionNumero(libro._edicion_numero));
  Logger.log("   Subject: " + prep.subject);
  Logger.log("");

  // 2. Quota
  const quota = MailApp.getRemainingDailyQuota();
  const QUOTA_BUFFER = 20;   // C476: lo que se deja del día para bienvenidas, avisos de Stripe y cambios de idioma
  const maxEnvios = Math.max(0, quota - QUOTA_BUFFER);
  Logger.log("📬 Quota Gmail restante: " + quota);
  Logger.log("   Buffer seguridad: " + QUOTA_BUFFER);
  Logger.log("   Máximo envíos posibles: " + maxEnvios);
  Logger.log("");

  // 3. Análisis del sheet
  const data = sheet.getDataRange().getValues();
  // 👧 C477: como el envío del lunes, cada fila se mide contra la edición de su perfil (la de Kids, si se puede armar).
  let libroKids = null, motivoKids = "", conPerfilKids = 0, kidsSinEdicion = 0;
  const libroDeSuPerfil = function (fila) {
    if (perfilDeFila_(fila, data[0] || []) !== "kids") return libro;
    conPerfilKids++;
    if (!libroKids && !motivoKids) {
      const sv = PERFIL_ENVIO_ACTUAL;
      PERFIL_ENVIO_ACTUAL = "kids";
      let pk = null;
      try { pk = prepararEmailParaEnvio(); } catch (e) { pk = { ok: false, reason: e.message }; }
      PERFIL_ENVIO_ACTUAL = sv;
      if (pk && pk.ok) libroKids = pk.libro;
      else motivoKids = (pk && pk.reason) || "sin motivo";
    }
    return libroKids;   // null: el correo Kids no se puede armar
  };

  let totalFilas = 0;
  let sinEmail = 0;
  let unsubscribed = 0;
  let trialExpirado = 0;
  let yaRecibieron = 0;
  let capSemanal = 0;
  let memberNuevos = 0, memberRotacion = 0;
  let freeNuevos = 0, freeRotacion = 0;
  let bulkNuevos = 0, bulkRotacion = 0;
  const muestras = { member: [], free: [], bulk: [] };

  for (let i = 1; i < data.length; i++) {
    totalFilas++;
    const cellC = data[i][2];
    const ultimoLibro = (data[i][9] || "").toString().trim();
    const emailsInRow = parseEmailsFromCell(cellC);

    if (emailsInRow.length === 0) { sinEmail++; continue; }
    if (isRowUnsubscribed(data[i])) { unsubscribed++; continue; }
    if (debeMarcarseExpired(data[i])) { trialExpirado++; continue; }
    const libroSuyo = libroDeSuPerfil(data[i]);
    if (!libroSuyo) { kidsSinEdicion++; continue; }
    if (yaRecibioLibro_(data[i], data[0] || [], libroSuyo)) { yaRecibieron++; continue; }   // la J o su historia, como el lunes
    if (hasReachedWeeklyLimit(data[i])) { capSemanal++; continue; }

    const tieneRotacion = !!ultimoLibro;
    if (isRowSubscribedMember(data[i])) {
      if (!tieneRotacion) { memberNuevos++; if (muestras.member.length < 3) muestras.member.push((data[i][0] || "?") + " · " + emailsInRow[0]); }
      else { memberRotacion++; }
    } else if (isRowSubscribedFree(data[i]) || isRowSubscribedTrial(data[i])) {   // C476: la prueba es consentida: con los gratis, antes de la base vieja
      if (!tieneRotacion) { freeNuevos++; if (muestras.free.length < 3) muestras.free.push((data[i][0] || "?") + " · " + emailsInRow[0]); }
      else { freeRotacion++; }
    } else {
      if (!tieneRotacion) { bulkNuevos++; if (muestras.bulk.length < 3) muestras.bulk.push((data[i][0] || "?") + " · " + emailsInRow[0]); }
      else { bulkRotacion++; }
    }
  }

  Logger.log("📊 ANÁLISIS DEL SHEET:");
  Logger.log("   Total filas:                 " + totalFilas);
  Logger.log("");
  Logger.log("   ⚠️  Sin email válido:         " + sinEmail);
  Logger.log("   🚫 Unsubscribed:             " + unsubscribed);
  Logger.log("   ⏰ Trial expirado:           " + trialExpirado);
  Logger.log("   ⏭️  Ya recibieron este libro: " + yaRecibieron);
  Logger.log("   🛑 Al cap semanal:           " + capSemanal);
  Logger.log("   👧 Con perfil Kids:          " + conPerfilKids + (kidsSinEdicion ? " (" + kidsSinEdicion + " sin correo: no se pudo armar el de Kids: " + motivoKids + ")" : ""));
  Logger.log("");
  Logger.log("   POOLS QUE RECIBIRÍAN ENVÍO:");
  Logger.log("   💎 MEMBER nuevos:            " + memberNuevos);
  Logger.log("   💠 MEMBER rotación:          " + memberRotacion);
  Logger.log("   🟢 FREE nuevos:              " + freeNuevos);
  Logger.log("   🔵 FREE rotación:            " + freeRotacion);
  Logger.log("   🟡 BULK_LEGACY nuevos:       " + bulkNuevos);
  Logger.log("   🟠 BULK_LEGACY rotación:     " + bulkRotacion);
  Logger.log("");

  const totalEnviables = memberNuevos + memberRotacion + freeNuevos + freeRotacion + bulkNuevos + bulkRotacion;
  Logger.log("   ✅ TOTAL ENVIABLES:           " + totalEnviables);
  Logger.log("   📬 Que SÍ enviaría con quota: " + Math.min(totalEnviables, maxEnvios));
  if (totalEnviables > maxEnvios) {
    Logger.log("   ⏳ Pendientes para mañana:   " + (totalEnviables - maxEnvios));
  }
  Logger.log("");

  if (muestras.bulk.length > 0) {
    Logger.log("   🟡 Muestras BULK_LEGACY (primeras 3):");
    for (const m of muestras.bulk) Logger.log("      · " + m);
  }
  if (muestras.free.length > 0) {
    Logger.log("   🟢 Muestras FREE (primeras 3):");
    for (const m of muestras.free) Logger.log("      · " + m);
  }
  if (muestras.member.length > 0) {
    Logger.log("   💎 Muestras MEMBER (primeras 3):");
    for (const m of muestras.member) Logger.log("      · " + m);
  }

  Logger.log("");
  Logger.log("═══════════════════════════════════════════════════════════════");
  Logger.log("✓ DRY RUN COMPLETO — NO se envió ningún email");
  Logger.log("  Si los números se ven bien → Run > enviarTrigguiLunes");
  Logger.log("═══════════════════════════════════════════════════════════════");
}


/* ══════════════════════════════════════════════════════════════════════════
 * 🔬 RUTA DE DIAGNÓSTICO — arma el correo SIN enviarlo y reporta su anatomía.
 * Protegida por la propiedad de script DIAG_TOKEN (jamás vive en el repo).
 *   ?action=diag&t=TOKEN                      → anatomía del correo (no envía)
 *   ?action=diag&t=TOKEN&lang=en              → fija idioma en la fila y mide
 *   ?action=diag&t=TOKEN&html=1               → incluye muestra del HTML
 *   ?action=diag&t=TOKEN&send=1               → envía SOLO a DIAG_EMAIL
 * ══════════════════════════════════════════════════════════════════════════ */
const DIAG_EMAIL = "badir@triggui.com";


function rutaDiagnostico(params) {
  const json = function (o) {
    return ContentService.createTextOutput(JSON.stringify(o))
      .setMimeType(ContentService.MimeType.JSON);
  };
  var tok = "";
  try { tok = PropertiesService.getScriptProperties().getProperty("DIAG_TOKEN") || ""; } catch (e) {}
  if (!tok || String(params.t || "") !== tok) return json({ ok: false, error: "token" });

  var out = { ok: true, diag: "v1", build: "2026-08-25-D4v7-sello-reenvio", hoja: SHEET_NAME };
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    var data = sh.getDataRange().getValues();
    var fila = -1, nombre = "Badir";
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][2] || "").toLowerCase().indexOf(DIAG_EMAIL.toLowerCase()) >= 0) {
        fila = i + 1; nombre = String(data[i][0] || nombre); break;
      }
    }
    out.fila = fila;
    out.colIdioma = colIdioma(sh);
    if (params.lang === "en" || params.lang === "es") {
      sh.getRange(fila, colIdioma(sh)).setValue(params.lang);
      out.idiomaForzado = params.lang;
    }
    out.idiomaFila = leerIdiomaFila(sh, fila);

    EMAIL_ENVIO_ACTUAL = DIAG_EMAIL;
    IDIOMA_ENVIO_ACTUAL = (out.idiomaFila === "en") ? "en" : "es";
    PERFIL_ENVIO_ACTUAL = leerPerfilFila_(sh, fila);   // C477: el diagnóstico arma el correo del perfil de la fila
    out.perfilFila = PERFIL_ENVIO_ACTUAL;

    var prep = prepararEmailParaEnvio();
    if (!prep || !prep.ok) { out.ok = false; out.error = (prep && prep.reason) || "prep falló"; return json(out); }
    var piezas = piezasDeFila_({ fila: data[fila - 1] || null, enc: data[0] || [], correo: DIAG_EMAIL, nombre: sanitizarNombre(nombre), libro: prep.libro });
    var h = ponerPiezas_(prep.finalHTML, piezas.html), plano = ponerPiezas_(prep.finalPlain, piezas.plano), low = h.toLowerCase();
    out.htmlChars = h.length;
    out.subject = prep.subject;
    out.tieneDocumento = /<body[^>]*>/i.test(h);
    var mm = h.match(/<html[^>]*lang="([^"]+)"/i);
    out.htmlLang = mm ? mm[1] : null;
    out.lugaresSinLlenar = (h + plano).match(/\{\{[A-Z_]+\}\}/g) || [];
    out.caja = piezas.plano.CAJA.trim().split("\n")[0] || "";
    out.aviso = piezas.plano.AVISO.trim().split("\n")[0] || "";
    out.botones = {
      // 🛒 B417: los botones pasan por /ir/; las tiendas viejas ya no deben aparecer (se esperan en false).
      ir: h.indexOf(URL_IR) >= 0,
      casadelibro: low.indexOf("casadelibro") >= 0 || low.indexOf("casadellibro") >= 0,
      gandhi: low.indexOf("gandhi") >= 0,
      amazon: low.indexOf("amazon") >= 0,
      tiendasViejas: low.indexOf("busca" + "libre") >= 0 || low.indexOf("pen" + "guin") >= 0
    };
    if (String(params.html || "") === "1") out.htmlMuestra = h.slice(0, 6000);
    if (String(params.send || "") === "1") {
      out.envio = enviarTrigguiAUno(DIAG_EMAIL, fila, nombre);
    }
  } catch (err) {
    out.ok = false; out.error = String((err && err.message) || err);
  }
  return json(out);
}

/* ══════════════════ SALA DE ENVÍO · action=lista_wa ══════════════════
 * Devuelve los suscriptores con teléfono (col D) que hoy recibirían el correo del lunes:
 *   teléfono presente · no UNSUBSCRIBED · no SUBSCRIBED_EXPIRED ni trial vencido · idioma por leerIdiomaFila.
 * Auth: Propiedades del script → WA_ADMIN_CLAVE (la clave que usas para entrar a la sala).
 * Solo lectura: no escribe en la hoja. */
function listaWhatsApp_(clave) {
  const admin = PropertiesService.getScriptProperties().getProperty("WA_ADMIN_CLAVE") || "";
  if (!admin || !clave || String(clave).trim() !== String(admin).trim()) return { ok: false, error: "clave" };
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return { ok: false, error: "hoja" };
  const data = sheet.getDataRange().getValues();
  const filas = []; let sinTel = 0, unsub = 0, exp = 0;
  for (let i = 1; i < data.length; i++) {
    const tel = String(data[i][3] || "").replace(/\D/g, "");
    if (!tel) { sinTel++; continue; }
    if (isRowUnsubscribed(data[i])) { unsub++; continue; }
    const status = String(data[i][UNSUBSCRIBE_COL - 1] || "").trim();
    if (status.startsWith("SUBSCRIBED_EXPIRED") || debeMarcarseExpired(data[i])) { exp++; continue; }
    const nombre = [data[i][0], data[i][1]].map(function (x) { return String(x || "").trim(); }).filter(Boolean).join(" ");
    let lang = "es"; try { lang = leerIdiomaFila(sheet, i + 1) || "es"; } catch (e) {}
    filas.push({ nombre: nombre || tel, tel: tel, lang: lang, status: status.split(" ")[0] || "SUBSCRIBED", ultimo: String(data[i][9] || "").trim() });
  }
  return { ok: true, filas: filas, resumen: { total: filas.length, sinTel: sinTel, unsub: unsub, expirados: exp }, generado: new Date().toISOString() };
}

/* ══════════════════════════════ 🎧🎬 LAS PUERTAS DEL CORREO (V25, 22 de diciembre de 2026) ══════════════════════════════
 * Cuatro puertas en los colores de la edición (libro.colores / libro.textColors = los bloques de la app), debajo del saludo:
 * tu libro · su melodía · su video · Kids (en Kids: el cuento · su melodía · su video · más cuentos). Mismo tamaño, título
 * completo a dos líneas y una PÍLDORA con verbo dentro de cada una, para que se lean como botones. Si faltan la melodía o el
 * video y quedan tres, la del libro ocupa el renglón entero. Debajo, qué sigue: la tarjeta, con su título.
 * Melodía y video se reparten por persona (semilla = email + número de edición). Solo lectura de `libro`.
 * Compatibilidad: tablas + estilos inline; bgcolor y height como atributos (Outlook); sin flex/grid. */
function semillaMedios_(email, libro) {
  var s = String(email || "").toLowerCase() + "|" + String((libro && libro._edicion_numero) || "");
  var h = 0; for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return Math.abs(h);
}
function puertasMedios_(libro, idioma, semilla) {
  if (!libro || !libro._slug) return null;
  var en = (idioma === "en");
  var kids = (PERFIL_ENVIO_ACTUAL === "kids");   // 👧 C477: el correo Kids abre las páginas Kids
  var base = "https://app.triggui.com/" + (kids ? "kids/t/" : "t/") + libro._slug;
  var mus = ((libro._musica || {}).candidatos || []).filter(function (c) { return c && c.preview; }).slice(0, 3);
  var vid = ((libro._video || {}).candidatos || []).filter(function (c) { return c && c.id; }).slice(0, 3);
  var m = mus.length ? (semilla % mus.length) : 0;
  var v = vid.length ? (Math.floor(semilla / 7) % vid.length) : 0;
  var col = libro.colores || [], txt = libro.textColors || [];
  var hexOk = function (h) { return /^#[0-9a-fA-F]{6}$/.test(String(h || "").trim()); };
  function C(i, d) { return hexOk(col[i]) ? String(col[i]).trim() : d; }
  /* tinta con contraste AA garantizado sobre el color de la ficha (mismo motor WCAG del correo) */
  function T(i, d) { var bg = C(i, d === "#FFFFFF" ? "#1A1A1A" : d); var pref = hexOk(txt[i]) ? String(txt[i]).trim() : d;
    try { return (_contrast(pref, bg) >= 4.5) ? pref : _bestInkFor(bg, pref, 4.5); } catch (e) { return pref; } }
  var p = [];
  var tituloEd = en ? (libro.titulo_en || libro.titulo) : libro.titulo;
  var edTxt = (libro.autor && (tituloEd + ", " + libro.autor).length <= 36) ? (tituloEd + ", " + libro.autor) : tituloEd;
  // Los títulos de la melodía y del video vienen de su tienda y de su página: sin paréntesis, rayas largas ni barras.
  var limpio = function (t) { return String(t || "").replace(/(\S)\s*\([^)]*\)/g, "$1").replace(/\s*[|\u2013\u2014]\s*/g, ": ").replace(/\s+/g, " ").trim(); };
  p.push({ k: kids ? (en ? "The story" : "El cuento") : (en ? "Your book" : "Tu libro"), t: edTxt, cta: en ? "Open" : "Abrir", u: base + (en ? "/en/" : "/") + "?w=e", bg: C(0, "#1A1A1A"), fg: T(0, "#FFFFFF") });
  if (mus.length) p.push({ k: en ? "Its melody" : "Su melodía", t: limpio(mus[m].cancion), cta: en ? "Listen" : "Escuchar", u: base + "/pieza/?w=e&m=" + m, bg: C(1, "#2A2A2A"), fg: T(1, "#FFFFFF") });
  if (vid.length) p.push({ k: en ? "Its video" : "Su video", t: limpio(vid[v].titulo), cta: en ? "Watch" : "Ver", u: base + "/video/?w=e&v=" + v, bg: C(2, "#3A3A3A"), fg: T(2, "#FFFFFF") });
  if (kids) p.push({ k: "Kids", t: en ? "More stories to read together" : "Más cuentos para leer juntos", cta: en ? "Explore" : "Explorar", u: "https://app.triggui.com/kids/?utm_source=email&utm_medium=kids&utm_campaign=" + encodeURIComponent(libro._slug), bg: C(3, "#0B6065"), fg: T(3, "#FFFFFF") });
  else p.push({ k: "Kids", t: en ? "A story to read together" : "Un cuento para leer juntos", cta: en ? "Open" : "Abrir", u: "https://app.triggui.com/kids/?utm_source=email&utm_medium=lunes&utm_campaign=" + encodeURIComponent(libro._slug), bg: C(3, "#0B6065"), fg: T(3, "#FFFFFF") });
  return p.slice(0, 4);
}
/** Un título que cabe en dos renglones de «ancho» letras, cortado en palabra completa. */
function enDosRenglones_(t, ancho) {
  var palabras = String(t || "").split(" "), renglon = "", renglones = 1, r = [];
  for (var i = 0; i < palabras.length; i++) {
    var junto = renglon ? renglon + " " + palabras[i] : palabras[i];
    if (junto.length <= ancho || !renglon) { renglon = junto; r.push(palabras[i]); continue; }
    if (renglones === 2) return r.join(" ").replace(/[\s,;:\-]+$/, "").replace(/\s+([A-Za-z]\.){1,4}$/, "").replace(/(\s+(de|del|al|la|el|los|las|un|una|y|e|o|u|en|a|con|por|para|sobre|que|su|of|the|and|or|in|on|to|for|from|with|about|an))+$/i, "") + "…";
    renglones = 2; renglon = palabras[i]; r.push(palabras[i]);
  }
  return r.join(" ");
}
/** El título de la tarjeta de hoy, en el idioma del correo ("" si no hay). */
function tituloDeTarjeta_(libro, en) {
  var tj = (en && libro.tarjeta_en && libro.tarjeta_en.titulo) ? libro.tarjeta_en : (libro.tarjeta || {});
  return String(tj.titulo || "").replace(/\s+/g, " ").trim();
}
function generarMediosTopHTML(libro, cardWidth, idioma, semilla) {
  var p = puertasMedios_(libro, idioma, semilla);
  if (!p) return "";
  var en = (idioma === "en");
  var esc = function (x) { return String(x || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var corta = function (t, max) { t = String(t || ""); if (t.length <= max) return t; var c = t.slice(0, max); var i = c.lastIndexOf(" "); return (i > max * 0.6 ? c.slice(0, i) : c).replace(/[\s,;:\-–—]+$/, "") + "…"; };
  var SANS = TRIGGUI_STYLE_CONFIG.sans;
  var ALTO = 84;   /* alto de cada puerta sin su relleno: etiqueta + dos líneas + píldora; con la letra agrandada, crece sola */
  var celda = function (q, entera, derecha) {   // sin relleno en las orillas de afuera: las puertas miden lo mismo que la tarjeta
    return '<td ' + (entera ? 'colspan="2"' : 'width="50%"') + ' valign="top" style="padding:' + (entera ? '3px 0' : derecha ? '3px 0 3px 3px' : '3px 3px 3px 0') + ';">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
      '<td bgcolor="' + esc(q.bg) + '" height="' + ALTO + '" valign="top" style="background:' + esc(q.bg) + ';height:' + ALTO + 'px;border-radius:10px;padding:11px 12px 10px 12px;">' +
      '<a href="' + esc(q.u) + '" target="_blank" aria-label="' + esc(q.k + ": " + q.t) + '" style="display:block;text-decoration:none;color:' + esc(q.fg) + ';">' +
      '<div style="font-family:' + SANS + ';font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;opacity:0.85;line-height:1.2;white-space:nowrap;overflow:hidden;mso-line-height-rule:exactly;">' + esc(q.k) + '</div>' +
      '<div style="font-family:' + SANS + ';font-size:13px;font-weight:600;line-height:16px;height:32px;overflow:hidden;margin-top:4px;mso-line-height-rule:exactly;">' + esc(entera ? corta(q.t, 46) : enDosRenglones_(q.t, 21)) + '</div>' +
      '<div style="margin-top:8px;white-space:nowrap;"><span style="display:inline-block;font-family:' + SANS + ';font-size:11px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;white-space:nowrap;color:' + esc(q.fg) + ';border:1.5px solid ' + esc(q.fg) + ';border-radius:999px;padding:5px 9px;line-height:1;mso-line-height-rule:exactly;">' + esc(q.cta) + '</span></div>' +
      '</a></td></tr></table></td>';
  };
  var filas = "", i = 0;
  if (p.length % 2) { filas = "<tr>" + celda(p[0], true) + "</tr>"; i = 1; }   // tres puertas: la del libro, a lo ancho
  for (; i < p.length; i += 2) filas += "<tr>" + celda(p[i]) + celda(p[i + 1], false, true) + "</tr>";
  /* 🪜 qué sigue más abajo, con el título real de la tarjeta de hoy */
  var tit = tituloDeTarjeta_(libro, en);
  var promesa = tit ? (en ? "And below, its card: &ldquo;" + esc(corta(tit, 70)) + "&rdquo;" : "Y más abajo, su tarjeta: &laquo;" + esc(corta(tit, 70)) + "&raquo;") : "";
  var filaPromesa = promesa ? '<tr><td colspan="2" align="center" style="padding:12px 8px 2px 8px;">' +
      '<div style="font-family:\'Noto Serif Display\',Georgia,\'Times New Roman\',serif;font-style:italic;font-size:14px;line-height:1.45;color:#4A4A4A;mso-line-height-rule:exactly;">' + promesa + '</div></td></tr>' : "";
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:2px 12px 8px 12px;">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:' + (cardWidth || 560) + 'px;">' + filas + filaPromesa + '</table></td></tr></table>';
}
function generarMediosTopPlain(libro, idioma, semilla) {
  var p = puertasMedios_(libro, idioma, semilla);
  if (!p) return "";
  var en = (idioma === "en"), tit = tituloDeTarjeta_(libro, en);
  return "\n" + p.map(function (q) { return q.k + ": " + q.t + ". " + q.cta + ": " + q.u; }).join("\n") +
    (tit ? "\n\n" + (en ? "And below, its card: \u201C" + tit + "\u201D" : "Y más abajo, su tarjeta: «" + tit + "»") : "") + "\n\n";
}
