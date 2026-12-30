/**
 * build-og-image.js — Paso 5 del pipeline Triggui 2.0
 *
 * Genera OG image PNG 1200×630 para preview de link en WhatsApp.
 * Composición final:
 * - una sola frase fuerte y grande
 * - portada del libro
 * - logo blanco real de Triggui
 *
 * Lee el artefacto canónico single-book:
 *   1) TRIGGUI_EDICION_JSON
 *   2) contenido_edicion.json
 *   3) contenido.json (fallback)
 *
 * + /tmp/triggui-book.json como metadata upstream.
 *
 * ─────────────────────────────────────────────────────────────────
 * v3.7.3 (2026-04-27): FIX stripExplicitBookRefs preserva ? ! .
 * ─────────────────────────────────────────────────────────────────
 * Bug detectado: la regex final de stripExplicitBookRefs limpiaba
 * puntuación colgante al final de la frase (necesario cuando se
 * removía el título y dejaba "..., revela que..." con coma residual)
 * pero como side-effect TAMBIÉN borraba ? ! . legítimos de cierre.
 *
 * Visto en producción: OG image de "Piensa como un científico
 * espacial" renderizó "¿Qué barreras invisibles limitan tu
 * pensamiento creativo" sin "?" — el ensureSentenceClosure de
 * v3.7.2 lo había agregado correctamente al JSON, pero el OG
 * renderer lo eliminaba justo antes de pintar.
 *
 * Fix: dividir la regex en dos pasos. Inicio limpia "[, . ; : · -]+"
 * (el "." al inicio nunca es legítimo). Final solo limpia "[, ; : · -]+"
 * preservando "? ! ." como cierres válidos.
 */

const __OGSUF = String(process.env.TRIGGUI_LANG || "es").toLowerCase() === "en" ? "og_en" : "og";


import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { resolverPortadaPremium } from "./portada-premium.mjs";
import { libroOAbortar, enSuEdicion } from "./libro-de-la-edicion.mjs";
import { fondoParaLetraClara } from "./color-legible.mjs";

/* ═══════════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════════ */

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function resolveContenidoPath() {
  const envPath = String(process.env.TRIGGUI_EDICION_JSON || "").trim();

  const candidates = [
    envPath,
    "contenido_edicion.json",
    "contenido.json"
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (await fileExists(candidate)) return candidate;
  }

  return null;
}

async function fileToDataURL(filePath) {
  const absPath = path.resolve(filePath);
  const ext = path.extname(absPath).toLowerCase();
  const mime =
    ext === ".png" ? "image/png" :
    ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" :
    ext === ".webp" ? "image/webp" :
    null;

  if (!mime) return "";

  const buffer = await fs.readFile(absPath);
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

async function resolveBrandLogoDataURL() {
  const candidates = [
    "public/trigguiletrasblanco2.png",
    "public/trigguiletrasblanco.png"
  ];

  for (const candidate of candidates) {
    if (await fileExists(candidate)) {
      return await fileToDataURL(candidate);
    }
  }

  return "";
}

function escapeHTML(text) {
  if (text == null) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function withAlpha(hex, alpha = "30") {
  const clean = String(hex || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
    return `${clean}${alpha}`;
  }
  return clean || "";
}

function normalizeHighlightSyntax(input) {
  let text = String(input || "").trim();
  if (!text) return "";

  text = text
    .replace(/\{\{H\}\}/gi, "[H]")
    .replace(/\{\{\/H\}\}/gi, "[/H]")
    .replace(/\[h\]/g, "[H]")
    .replace(/\[\/h\]/g, "[/H]");

  let toggleOpen = true;
  text = text.replace(/\[H\]/g, () => {
    const token = toggleOpen ? "[H]" : "[/H]";
    toggleOpen = !toggleOpen;
    return token;
  });

  const opens = (text.match(/\[H\]/g) || []).length;
  const closes = (text.match(/\[\/H\]/g) || []).length;

  if (opens > closes) {
    text += "[/H]".repeat(opens - closes);
  }

  let extraClose = (text.match(/\[\/H\]/g) || []).length - (text.match(/\[H\]/g) || []).length;
  while (extraClose > 0) {
    const idx = text.lastIndexOf("[/H]");
    if (idx === -1) break;
    text = text.slice(0, idx) + text.slice(idx + 4);
    extraClose -= 1;
  }

  return text.replace(/\[H\]\s*\[\/H\]/g, "").replace(/[ \t]{2,}/g, " ").trim();
}

function stripHighlightTags(text) {
  return normalizeHighlightSyntax(text).replace(/\[H\]|\[\/H\]/gi, "");
}

function normalizeText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function clampText(text, max) {
  const clean = normalizeText(text);
  if (!clean) return "";
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 3).trim()}...`;
}

function toArrayOfStrings(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    // Una lista de frases ya viene separada: cada una se queda ENTERA. Partirlas por sus comas imprimía pedazos («y los demás se
    // reían de ellas», «and the lesson will stay with you») en la imagen que se ve primero en WhatsApp (22 de diciembre de 2026).
    return value
      .flatMap((item) => (typeof item === "string" ? [item] : toArrayOfStrings(item)))
      .map((item) => normalizeText(item))
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/[|•,;/]+/g)
      .map((item) => normalizeText(item))
      .filter(Boolean);
  }

  return [];
}

function uniqueStrings(values) {
  const seen = new Set();
  const output = [];

  for (const value of values) {
    const clean = normalizeText(value);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(clean);
  }

  return output;
}

/* ─────────────────────────────────────────────────────────────────
   stripExplicitBookRefs — v3.7.3
   Limpia referencias literales al título/autor del libro y normaliza
   puntuación residual, PRESERVANDO el cierre legítimo de frase.

   Antes (v3.7.2 y anteriores):
     .replace(/^[,.;:!?·\-\s]+|[,.;:!?·\-\s]+$/g, "")
   Esa regex borraba ? ! . al final, comiendo el cierre de preguntas
   y exclamaciones legítimas.

   Después (v3.7.3):
     .replace(/^[,.;:·\-\s]+/, "")    // inicio: "." al inicio nunca es legítimo
     .replace(/[,;:·\-\s]+$/, "")     // final: preserva ? ! .

   Idempotente: aplicarla 2 veces produce el mismo resultado.
───────────────────────────────────────────────────────────────── */

function stripExplicitBookRefs(text, titulo = "", autor = "") {
  // 🧭 JAMÁS se mutila la frase. Antes se borraba el título/autor a ciegas y rompía la gramática cuando el título es una
  // persona ("El legado de Bruce Lee vive…" → "El legado de vive…") o cuando la mención era estructural ("según «Rafa»").
  // La mención se PENALIZA en la puntuación (mentionsBookRefs): gana otra frase si la hay; si gana esta, sale entera.
  return normalizeText(stripHighlightTags(text));
}

function mentionsBookRefs(text, titulo = "", autor = "") {
  const value = normalizeText(text).toLowerCase();
  return [titulo, autor].some((term) => { const t = normalizeText(term).toLowerCase(); return t.length >= 3 && value.includes(t); });
}

function stripEmoji(text) {
  let value = String(text || "");
  try {
    value = value.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]/gu, "");   // con su selector de color: si se queda, deja un hueco al principio
  } catch {
    value = value.replace(
      /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,
      ""
    );
  }
  return normalizeText(value);
}

function phraseIsWeak(text) {
  const value = normalizeText(text).toLowerCase();

  if (!value) return true;

  const weakPatterns = [
    /\binvita a\b/,
    /\binvitar a\b/,
    /\bexplora\b/,
    /\bexplorar\b/,
    /\bdescubre\b/,
    /\bdescubrir\b/,
    /\breflexiona\b/,
    /\breflexionar\b/,
    /\bnos recuerda\b/,
    /\bnos muestra\b/,
    /\bhabla de\b/,
    /\btrata de\b/,
    /\bpropone\b/,
    /\bpropone una\b/,
    /\buna reflexión\b/,
    /\buna mirada\b/,
    /\bmuestra cómo\b/,
    /\bpermite\b.+\balcanzar\b/
  ];

  return weakPatterns.some((re) => re.test(value));
}

function scorePhrase(text) {
  const value = normalizeText(text);
  if (!value) return -999;

  let score = 0;
  const len = value.length;

  if (len >= 22 && len <= 74) score += 40;
  else if (len >= 16 && len <= 88) score += 22;
  else score -= 18;

  if (len >= 28 && len <= 58) score += 16;
  if (!/[,:;()]/.test(value)) score += 10;
  if ((value.match(/,/g) || []).length === 0) score += 8;
  if (/[áéíóúñ]/i.test(value)) score += 2;

  const strongPatterns = [
    /\bdeja\b/,
    /\bprotege\b/,
    /\brecupera\b/,
    /\bordena\b/,
    /\bdetén\b/,
    /\bsuelta\b/,
    /\brespira\b/,
    /\bcorta\b/,
    /\belige\b/,
    /\bquita\b/,
    /\bpon\b/,
    /\babre\b/,
    /\brenuncia\b/,
    /\bvuelve\b/,
    /\bhabita\b/,
    /\bdeténte\b/,
    /\baprende\b/,
    /\bcuida\b/,
    /\bescucha\b/
  ];

  if (strongPatterns.some((re) => re.test(value.toLowerCase()))) score += 10;
  if (phraseIsWeak(value)) score -= 55;
  if (len > 90) score -= 14;
  if (len < 18) score -= 18;

  return score;
}

function pickOgHeadline(bookMeta, libro) {
  const titulo = bookMeta?.titulo || libro?.titulo || "";
  const autor = bookMeta?.autor || libro?.autor || "";

  // Pipeline nucleus: frases_og[] contiene frases cortas optimizadas para OG (40-70 chars).
  // Fallback: si el JSON no tiene frases_og (contenido legacy de v9.7.4), usa frases[].
  // Esto garantiza compatibilidad total con outputs anteriores.
  const __OGLANG = String(process.env.TRIGGUI_LANG || "es").toLowerCase() === "en" ? "en" : "es";
  const ogSource = (__OGLANG === "en")
    ? [ ...toArrayOfStrings(libro?.frases_og_en), ...toArrayOfStrings(bookMeta?.frases_og_en) ]
    : [ ...toArrayOfStrings(libro?.frases_og), ...toArrayOfStrings(bookMeta?.frases_og) ];
  const editionSource = (__OGLANG === "en")
    ? [ ...toArrayOfStrings(libro?.frases_en), ...toArrayOfStrings(bookMeta?.frases_en) ]
    : [ ...toArrayOfStrings(libro?.frases), ...toArrayOfStrings(bookMeta?.frases) ];

  // 🪑 El asiento impreso: la segunda frase, que es la que invita a hacer algo. La página de la edición la aparta (build-editions.py,
  // «ogIdx === 1») para que quien llega desde la imagen no la lea otra vez; antes la elegía el puntaje y casi nunca era esa.
  const asiento = clampText(stripEmoji(ogSource[1] || ""), 400).trim();
  if (asiento && asiento.length <= 78 && !phraseIsWeak(asiento)) return asiento;

  const frases = uniqueStrings(ogSource.length ? ogSource : editionSource)
    .map((item) => stripEmoji(stripExplicitBookRefs(item, titulo, autor)))
    .filter(Boolean);

  // 🧭 la frase que menciona el título/autor pierde 14 puntos: gana otra si la hay; si gana, sale ENTERA (jamás mutilada)
  const ranked = frases
    .map((phrase) => ({ phrase, score: scorePhrase(phrase) - (mentionsBookRefs(phrase, titulo, autor) ? 14 : 0) }))
    .sort((a, b) => b.score - a.score);

  // C278: gana la mejor frase que cabe ENTERA en la imagen (78); solo si ninguna cabe, se recorta la mejor.
  const cabe = ranked.find((r) => normalizeText(r.phrase).length <= 78);
  const best = clampText(((cabe || ranked[0])?.phrase || "").trim(), 78);
  if (best) return best;

  const tarjeta = libro?.tarjeta || {};
  const fallback = stripEmoji(
    stripExplicitBookRefs(
      tarjeta.titulo ||
      tarjeta.subtitulo ||
      stripHighlightTags(tarjeta.parrafoTop || "") ||
      stripHighlightTags(tarjeta.parrafoBot || "") ||
      "",
      titulo,
      autor
    )
  );

  return clampText(fallback || "Triggui", 78);
}

function resolvePortadaURL(bookMeta, libro) {
  return (
    bookMeta.portada_url ||
    bookMeta.portada ||
    libro.portada_url ||
    libro.portada ||
    ""
  );
}

function resolvePortadaSource(bookMeta, libro, portadaURL) {
  return (
    bookMeta.portada_source ||
    bookMeta.source ||
    libro.portada_source ||
    libro.source ||
    (portadaURL ? "unknown" : "tipográfica")
  );
}

function resolveAccent(libro) {
  return (
    libro?.tarjeta?.style?.accent ||
    libro?.colores?.[0] ||
    "#E35D30"
  );
}

/* ═══════════════════════════════════════════════════════════════
   LOAD DATA
═══════════════════════════════════════════════════════════════ */

const contenidoPath = await resolveContenidoPath();
if (!contenidoPath) {
  console.error("❌ No existe TRIGGUI_EDICION_JSON, contenido_edicion.json ni contenido.json");
  process.exit(1);
}

if (!(await fileExists("/tmp/triggui-book.json"))) {
  console.error("❌ No existe /tmp/triggui-book.json");
  process.exit(1);
}

const bookMeta = JSON.parse(await fs.readFile("/tmp/triggui-book.json", "utf8"));
const contenido = JSON.parse(await fs.readFile(contenidoPath, "utf8"));

// 🎯 C837: el libro de ESTA edición, con la regla de build-editions.py (find_libro_by_meta); nunca libros[0] por descarte
const libro = enSuEdicion(libroOAbortar(contenido, bookMeta, contenidoPath, "la imagen para compartir"));

const slug = bookMeta.slug;
if (!slug) {
  console.error("❌ No hay slug en /tmp/triggui-book.json");
  process.exit(1);
}

const outBase = process.env.TRIGGUI_OUT_BASE || "public/t";
const outDir = `${outBase}/${slug}`;
await fs.mkdir(outDir, { recursive: true });

console.log(`🖼️  Generando OG image: "${bookMeta.titulo || libro.titulo}"`);
console.log(`🧾 Fuente JSON: ${contenidoPath}`);

/* ═══════════════════════════════════════════════════════════════
   BUILD HTML FROM TEMPLATE
═══════════════════════════════════════════════════════════════ */

const template = await fs.readFile("scripts/templates/og-image.html", "utf8");

const accent = resolveAccent(libro);
const accentSoft = withAlpha(accent, "24") || "#E35D3024";
const accentGlow = withAlpha(accent, "42") || "#E35D3042";

let portadaURL = resolvePortadaURL(bookMeta, libro);
// Fábrica cortes 2-3: escalera A/B/C — SIEMPRE hay portada premium local (portada.jpg) y su data-URI alimenta la composición.
let __premium = null;
try { __premium = await resolverPortadaPremium({ titulo: bookMeta.titulo || libro.titulo, autor: bookMeta.autor || libro.autor, isbn: libro.isbn || bookMeta.isbn || "", portadaCandidatas: libro.portada_candidatas || [], portadaURL, colores: libro?.colores, portadaApp: libro.portada_app || null, archivo: libro.__en ? "portada-en.jpg" : "portada.jpg", catalogo: /(^|\/)kids(\/|$)/.test(String(outBase)) ? "kids" : "adultos" }, outDir); } catch (e) { console.log("   ⚠️ resolver portada:", e.message); }
if (__premium?.dataURI) portadaURL = __premium.dataURI;
const portadaSource = resolvePortadaSource(bookMeta, libro, portadaURL);

const headline = pickOgHeadline(bookMeta, libro);
const brandLogoDataURL = await resolveBrandLogoDataURL();

const coverSection = portadaURL
  ? `<img class="cover" src="${portadaURL}" alt="Portada editorial" />`
  : `<div class="cover-fallback">TRIGGUI</div>`;

const brandSection = brandLogoDataURL
  ? `<img src="${brandLogoDataURL}" alt="Triggui" />`
  : `<div class="brand-fallback">triggui</div>`;

// 🌒 V12 NIVEL DIOS CUÁNTICO-QUARK — Cierre semántico del headline
// Detecta texto cortado en preposición + punto (caso "el corazón de.") y aplica elipsis
// Cierres legítimos: . ? ! … — » ) ]
// Cierres ilegítimos detectables: termina en preposición + período (texto cortado por modelo o clamping)
function ensureHeadlineClosure(text) {
  if (!text) return text;
  let value = String(text).replace(/\s+$/g, "");
  if (!value) return value;

  const PREPOSITIONS_BAD = /\s(de|del|al|en|con|por|para|sobre|sin|entre|hacia|tras|durante|según|mediante|hasta|desde|bajo|a|y|o|u|e|que|si|ni|pero|mas|sino)\.$/i;

  // Si termina en "preposición + período", está mal cerrado — aplicar elipsis
  if (PREPOSITIONS_BAD.test(value)) {
    // Quitar el período + reemplazar por elipsis
    return value.replace(/\.$/, "…");
  }

  // Si termina en cierre legítimo, conservar
  const LEGIT = /[.?!…—»\)\]"]\s*$/;
  if (LEGIT.test(value)) return value;

  // Si no termina en nada, agregar elipsis
  return `${value}…`;
}

const headlineClean = ensureHeadlineClosure(headline);

let html = template
  .replace("{{HEADLINE}}", escapeHTML(headlineClean))
  .replace("{{COVER_SECTION}}", coverSection)
  .replace("{{BRAND_SECTION}}", brandSection);

const cssVars = [
  "--bg: #09090B",
  "--paper: #111114",
  "--ink: #F7F4EF",
  `--accent: ${accent}`,
  `--accent-soft: ${accentSoft}`,
  `--accent-glow: ${accentGlow}`
].join("; ");

html = html.replace("<body>", `<body style="${cssVars}">`);
// 🖼️ C837: la portada se ve completa y centrada, nunca recortada de los lados. En Kids, desde el 26 de diciembre de 2026 en la tarde: a «Nadarín» y a «Olivia» el recorte
// les cortaba el título. En adultos, desde esa noche: a «Piénsalo otra vez» le cortaba la editorial y a «El Alquimista» le pegaba el nombre a la orilla.
if (__premium?.w && __premium?.h && __premium.w / __premium.h > 0.6) {
  html = html.replace("</head>", "<style>.cover-wrap{align-items:center}.cover{height:auto;max-height:100%;object-fit:contain}</style></head>");
}

/* ═══════════════════════════════════════════════════════════════
   RENDER WITH PLAYWRIGHT
═══════════════════════════════════════════════════════════════ */

console.log("   🖥️  Iniciando Chrome headless...");
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(html, { waitUntil: "networkidle" });

await page.evaluate(async () => {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
});

if (portadaURL) {
  // Retry nivel dios: 3 intentos con timeouts progresivos
  // IMPORTANTE: page.evaluate solo acepta 1 argumento después del callback.
  // Para pasar múltiples valores, usamos closures (variables del outer scope).
  const timeouts = [10000, 16000, 22000];
  let coverLoaded = false;

  for (let attempt = 0; attempt < timeouts.length; attempt++) {
    const currentTimeout = timeouts[attempt];
    console.log(`   ⏳ Cargando portada — intento ${attempt + 1}/3 (timeout ${currentTimeout / 1000}s)`);

    try {
      // Paso A: esperar que el selector esté visible en el DOM
      await page.waitForSelector(".cover", { state: "visible", timeout: Math.min(currentTimeout, 8000) });

      // Paso B: esperar que la imagen haya cargado completamente
      // Usamos closure: portadaURL y timeoutMs como variables del outer scope NO se pasan.
      // En su lugar, pasamos como argumento ÚNICO un objeto con ambos valores.
      const remainingTimeout = Math.max(3000, currentTimeout - 8000);
      const loaded = await page.evaluate(async (timeoutMs) => {
        const img = document.querySelector(".cover");
        if (!img) return false;
        // Si la imagen ya está cargada y con dimensiones reales, OK
        if (img.complete && img.naturalWidth > 0) return true;
        // Si no, esperar load o error con timeout
        return await new Promise((resolve) => {
          let done = false;
          const finish = (val) => { if (!done) { done = true; resolve(val); } };
          img.addEventListener("load", () => {
            if (img.naturalWidth > 0) finish(true); else finish(false);
          });
          img.addEventListener("error", () => finish(false));
          setTimeout(() => finish(false), timeoutMs);
        });
      }, remainingTimeout);

      if (loaded) {
        await page.waitForTimeout(400); // pequeño margen post-load
        coverLoaded = true;
        console.log(`   ✅ Portada cargada en intento ${attempt + 1}`);
        break;
      } else {
        console.log(`   ⚠️  Intento ${attempt + 1}: imagen no cargó dentro del timeout`);
      }
    } catch (err) {
      const msg = String(err?.message || err).slice(0, 100);
      console.log(`   ⚠️  Intento ${attempt + 1} falló: ${msg}`);
    }

    // Entre intentos, esperar 1.5s para que la red se recupere
    if (attempt < timeouts.length - 1) {
      await page.waitForTimeout(1500);
    }
  }

  if (!coverLoaded) {
    console.log(`   ⚠️  Portada no cargó en ${timeouts.length} intentos — OG se generará sin portada`);
    // Remover el elemento .cover del DOM para que no salga roto
    await page.evaluate(() => {
      const img = document.querySelector(".cover");
      if (img) img.remove();
      // Si hay un fallback tipográfico preparado, activarlo
      const wrap = document.querySelector(".cover-wrap");
      if (wrap && !wrap.querySelector(".cover-fallback")) {
        const fallback = document.createElement("div");
        fallback.className = "cover-fallback";
        fallback.textContent = "TRIGGUI";
        wrap.appendChild(fallback);
      }
    });
  }
}

await page.evaluate(() => {
  const headline = document.querySelector(".headline");
  const content = document.querySelector(".content");
  const coverWrap = document.querySelector(".cover-wrap");

  const px = (el, prop) => parseFloat(getComputedStyle(el)[prop]) || 0;
  const setPx = (el, prop, value) => { if (el) el.style[prop] = `${value}px`; };

  let guard = 0;
  while (headline && content && content.scrollHeight > content.clientHeight && guard < 120) {
    const size = px(headline, "fontSize");
    const line = px(headline, "lineHeight");
    const spacing = px(headline, "letterSpacing");

    if (size <= 68) break;

    setPx(headline, "fontSize", size - 1);
    if (line > 0) setPx(headline, "lineHeight", Math.max(64, line - 1));
    if (!Number.isNaN(spacing)) setPx(headline, "letterSpacing", Math.min(-0.6, spacing + 0.04));

    guard += 1;
  }

  if (coverWrap && headline && px(headline, "fontSize") > 84) {
    const width = px(coverWrap, "width");
    if (width > 350) setPx(coverWrap, "width", 350);
  }
});

await page.waitForTimeout(180);

const outPath = path.join(outDir, __OGSUF + ".jpg");
await page.screenshot({
  path: outPath,
  type: "jpeg",
  quality: 85,
  clip: { x: 0, y: 0, width: 1200, height: 630 }
});

// 🎧 OG de la pieza (pieza_og.jpg) — misma plantilla que scripts/build-pieza-og.py; nunca rompe el OG principal
if (__OGSUF === "og") {
  try {
    const cands = ((libro?._musica || {}).candidatos || []).filter(x => x && x.preview).slice(0, 3);
    if (cands.length) {
      const tpl = await fs.readFile("scripts/templates/og-pieza.html", "utf8");
      const cols = Array.isArray(libro?.colores) ? libro.colores : [];
      const A = fondoParaLetraClara(cols[0] || accent || "#E8A838"), B2 = fondoParaLetraClara(cols[1] || cols[0] || "#FF6B4A");
      const pg2 = await browser.newPage(); await pg2.setViewportSize({ width: 1200, height: 630 });
      for (let i = 0; i < cands.length; i++) {
        const cand = cands[i];
        const art = String(cand.art || "").replace("100x100bb", "600x600bb");
        const artTag = art ? `<img class="art" src="${escapeHTML(art)}" alt="">` : `<div class="art-fallback">🎧</div>`;
        const nombre = String(cand.cancion || "");
        const htmlP = tpl.replace("{{ACCENT}}", escapeHTML(A)).replace("{{ACCENT2}}", escapeHTML(B2)).replace("{{ART_TAG}}", artTag)
          .replace("{{CLASE}}", nombre.length > 40 ? " larga" : "").replace("{{CANCION}}", escapeHTML(nombre.slice(0, 110)))
          .replace("{{ARTISTA}}", escapeHTML(String(cand.artista || "").slice(0, 80))).replace("{{PIE}}", escapeHTML(String(cand.pie || "").slice(0, 220)))
          .replace("{{LOGO}}", "data:image/png;base64," + (await fs.readFile(new URL("../public/trigguiletrasblanco2.png", import.meta.url))).toString("base64"))
          .replace("{{LIBRO}}", escapeHTML(String(bookMeta.titulo || libro.titulo || "")));
        await pg2.setContent(htmlP, { waitUntil: "networkidle" }); await pg2.waitForTimeout(250);
        const outP = path.join(outDir, i === 0 ? "pieza_og.jpg" : `pieza_og_${i}.jpg`);
        await pg2.screenshot({ path: outP, type: "jpeg", quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630 } });
        console.log(`   🎧 OG pieza ${i}: ${outP}`);
      }
      await pg2.close();
    }
  } catch (e) { console.log(`   ⚠️ OG pieza omitido: ${e && e.message}`); }
}

await browser.close();

const stats = await fs.stat(outPath);
console.log(`   ✅ OG image: ${outPath} (${(stats.size / 1024).toFixed(0)} KB)`);
console.log(`   🖼️  Portada: ${__premium ? "tier " + __premium.tier + " · " + String(__premium.source).slice(0, 60) : (portadaURL ? portadaSource : "tipográfica")}`);
// Corte 1: migración limpia — el hermano PNG del formato anterior se retira al re-renderizar.
try { await fs.rm(path.join(outDir, __OGSUF + ".png"), { force: true }); } catch {}
console.log(`   ✨ Headline: ${headlineClean}`);