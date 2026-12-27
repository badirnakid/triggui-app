/**
 * portada-premium.mjs — Escalera A/B/C de portadas (Fábrica · Cortes 2-3)
 * A: real ≥600 de ancho, aspecto 0.55–0.85, ≥30KB → transcodificada JPEG q90
 * B: real 300–599 → reescalado canvas alta calidad a 600w → JPEG q88 (una portada real reconocible vale más que una generada)
 * C: Colección Triggui — HTML/CSS renderizado (Fraunces + espiral SVG + paleta del libro) → JPEG q90
 * V (C837, va primero): la portada VERIFICADA de la app (C292, public/portadas/), la misma que ve quien abre
 *   la app; si el libro la trae, manda y no se busca nada más. Sin ella, la escalera de siempre, con Casa del
 *   Libro por ISBN entre las candidatas, el gris de Google fuera por huella en cada descarga, y en Kids las
 *   portadas cuadradas y apaisadas de los libros ilustrados (en adultos, solo verticales).
 * Escribe {outDir}/portada.jpg y devuelve { tier, source, dataURI, w, h }.
 * Autónomo: lanza su propio chromium (playwright | playwright-core + PORTADA_CHROMIUM).
 */
import fs from "node:fs/promises";
// Huellas MD5 de los gráficos fijos de Google «sin imagen». La tercera (C837, 13 dic 2026) es la de zoom=3: un gris
// de 575×829 que Google sirve aunque en zoom=1 tenga la portada real; se descarta en CADA descarga, no solo en la miniatura.
const PLACEHOLDER_GOOGLE = new Set(["931a64e6d5d364b57b53f03228c3d8a6", "a64fa89d7ebc97075c1d363fc5fea71f", "1fe98bd081e1f98c8193d52c74cf2ad2"]);
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { candidatasPorISBN, variantes } from "../experiments/nucleus/portada-real.mjs";

// 🖼️ Veto por PÍXELES (scripts/es_placeholder.py): la huella MD5 resultó frágil (Google sirve placeholders distintos por libro
// y hasta PNG en fife=w800). Un placeholder no tiene ni un pixel oscuro; una portada real siempre. Sin Python/Pillow → nunca bloquea.
function esPlaceholder(buf) {
  try {
    const r = spawnSync("python3", ["scripts/es_placeholder.py", "-"], { input: buf, timeout: 20000 });
    return r.status === 0 && String(r.stdout || "").trim() === "1";
  } catch { return false; }
}
import path from "node:path";

async function lanzar() {
  let pw;
  try { pw = await import("playwright"); }
  catch { pw = await import("playwright-core"); }
  const exe = process.env.PORTADA_CHROMIUM || undefined;
  return pw.chromium.launch(exe ? { executablePath: exe, args: ["--no-sandbox"] } : { args: ["--no-sandbox"] });
}

export function dimsDe(buf) {
  try {
    if (buf[0] === 0x89 && buf[1] === 0x50) // PNG
      return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), fmt: "png" };
    if (buf[0] === 0xff && buf[1] === 0xd8) { // JPEG: buscar SOFn
      let i = 2;
      while (i < buf.length - 9) {
        if (buf[i] !== 0xff) { i++; continue; }
        const m = buf[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
          return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7), fmt: "jpeg" };
        i += 2 + buf.readUInt16BE(i + 2);
      }
    }
    if (buf.length >= 30 && buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") {
      const tipo = buf.slice(12, 16).toString();   // C837: las tres variantes de WebP, medidas exactas
      if (tipo === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff, fmt: "webp" };
      if (tipo === "VP8L") { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >>> 14) & 0x3fff) + 1, fmt: "webp" }; }
      if (tipo === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3), fmt: "webp" };
    }
  } catch {}
  return null;
}

function candidatas(meta) {
  const out = [];
  const u = meta.portadaURL || "";
  if (u) {
    out.push(u);
    if (/mzstatic\.com/.test(u)) out.push(u.replace(/\/[0-9]+x[0-9]+[a-z]*\.(jpg|png|webp)/i, "/600x900bb.$1"));
    if (/books\.google/.test(u)) {
      let g = u.replace(/zoom=\d/, "zoom=3");
      out.push(g + (g.includes("fife=") ? "" : "&fife=w800"));
    }
  }
  return [...new Set(out)];
}

async function bajar(url) {
  try {
    const r = await fetch(url, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 Triggui" } });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    const d = dimsDe(buf);
    if (!d || !d.w || !d.h) return null;
    return { buf, ...d, bytes: buf.length, url };
  } catch { return null; }
}

// 🔎 Solo acepta un resultado si es EL MISMO libro: título (≥70% de sus palabras) y autor (apellido) tienen que coincidir.
const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2);
function mismoLibro(meta, it) {
  const tw = norm(meta.titulo), rw = new Set(norm(it.trackName));
  if (!tw.length) {
    // títulos cortos ("It", "Us", "Up"): todas sus palabras miden ≤2 letras y norm() las descarta;
    // se exige entonces el título COMPLETO idéntico, jamás una subcadena
    const plano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    const aw0 = norm(meta.autor), art0 = norm(it.artistName).join(" ");
    return !!plano(meta.titulo) && plano(meta.titulo) === plano(String(it.trackName || "").split(":")[0]) && (!aw0.length || aw0.some((w) => art0.includes(w)));
  }
  const hit = tw.filter((w) => rw.has(w)).length / tw.length;
  const aw = norm(meta.autor), art = norm(it.artistName).join(" ");
  const autorOk = !aw.length || aw.some((w) => art.includes(w));
  return hit >= 0.7 && autorOk;
}
async function buscarITunes(meta) {
  try {
    for (const cc of ["mx", "us"]) {
      const q = encodeURIComponent(`${meta.titulo || ""} ${meta.autor || ""}`.trim());
      const r = await fetch(`https://itunes.apple.com/search?term=${q}&media=ebook&limit=5&country=${cc}`);
      if (!r.ok) continue;
      const j = await r.json();
      for (const it of j.results || []) {
        if (it.artworkUrl100 && mismoLibro(meta, it)) return it.artworkUrl100.replace(/\/[0-9]+x[0-9]+[a-z]*\.(jpg|png)/i, "/600x900bb.$1");
      }
    }
  } catch {}
  return null;
}

// 📐 Adultos: solo portadas verticales (0.5–0.9; una cuadrada suele ser la del audiolibro). Kids: los libros ilustrados
// son también cuadrados («Orejas de mariposa») o apaisados («Donde viven los monstruos»): hasta 1.45.
export function aspectoMaximo(catalogo) { return catalogo === "kids" ? 1.45 : 0.9; }
function aspectoOk(d, max = 0.9) { const a = d.w / d.h; return a >= 0.5 && a <= max; }

// 📚 ISBN-10 → ISBN-13 (978 + 9 dígitos + su dígito de control); un ISBN-13 válido pasa igual; lo demás, "".
export function isbn13(isbn) {
  const s = String(isbn || "").replace(/[^0-9Xx]/g, "").toUpperCase();
  const control13 = (d12) => { let t = 0; for (let k = 0; k < 12; k++) t += Number(d12[k]) * (k % 2 ? 3 : 1); return String((10 - (t % 10)) % 10); };
  if (/^97[89][0-9]{10}$/.test(s)) return control13(s) === s[12] ? s : "";
  if (/^[0-9]{9}[0-9X]$/.test(s)) { const d12 = "978" + s.slice(0, 9); return d12 + control13(d12); }
  return "";
}
// 🏬 Casa del Libro sirve la portada de cada ISBN-13 en su servidor de imágenes (t0 ≈ 750 px, t7 ≈ 552 px). Es la
// portada de ESA edición: identidad por ISBN exacto. Lo que no tiene da 404 o un gráfico de 2 KB que la escalera descarta.
export function candidatasCasaDelLibro(isbn) {
  const i = isbn13(isbn);
  if (!i) return [];
  return ["t0", "t7"].map((t) => `https://imagessl.casadellibro.com/a/l/${t}/${i.slice(-2)}/${i}.jpg`);
}

// 🖼️ C837 · La portada verificada de la app (`portada_app` de scripts/portada-app.py): sus archivos, del más grande al más
// chico. Sin `src`, o con `estado` (p. ej. sin_portada), no hay: la escalera sigue como siempre.
export function archivosPortadaApp(pa) {
  if (!pa || typeof pa !== "object" || pa.estado || !pa.src) return [];
  const lista = [];
  for (const parte of String(pa.srcset || "").split(",")) {
    const [u, w] = parte.trim().split(/\s+/);
    if (u) lista.push({ u, w: parseInt(w, 10) || 0 });
  }
  if (!lista.some((x) => x.u === pa.src)) lista.push({ u: String(pa.src), w: 0 });
  lista.sort((a, b) => b.w - a.w);
  return [...new Set(lista.map((x) => x.u))];
}
// El archivo local de una portada de la app: public/portadas/<nombre>. Solo nombres planos (sin rutas ni «..»).
export function rutaLocalPortadaApp(url) {
  const nombre = String(url || "").split("?")[0].split("#")[0].split("/").pop() || "";
  return /^[a-z0-9][a-z0-9._-]*\.(webp|jpe?g|png)$/i.test(nombre) && !nombre.includes("..") ? path.join("public", "portadas", nombre) : "";
}
async function leerPortadaApp(pa) {
  for (const u of archivosPortadaApp(pa)) {
    const local = rutaLocalPortadaApp(u);
    if (local) {
      try { const buf = await fs.readFile(local); const d = dimsDe(buf); if (d && d.w && d.h) return { buf, ...d, bytes: buf.length, url: u }; } catch { /* no está en este checkout */ }
    }
    if (/^https:\/\//.test(u)) { const d = await bajar(u); if (d) return d; }
  }
  return null;
}

// Devuelve { buf, w, h } del JPEG que sale.
async function transcodificar(page, buf, fmt, targetW, calidad) {
  const dataIn = `data:image/${fmt};base64,${buf.toString("base64")}`;
  const out = await page.evaluate(async ({ dataIn, targetW, calidad }) => {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = dataIn; });
    const w = targetW || img.naturalWidth;
    const h = Math.round(img.naturalHeight * (w / img.naturalWidth));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(img, 0, 0, w, h);
    return { data: c.toDataURL("image/jpeg", calidad), w, h };
  }, { dataIn, targetW, calidad });
  return { buf: Buffer.from(out.data.split(",")[1], "base64"), w: out.w, h: out.h };
}

function htmlColeccion(meta) {
  const cs = (meta.colores || []).filter(c => /^#[0-9a-fA-F]{6}$/.test(c));
  const lum = h => { const n = parseInt(h.slice(1), 16); const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255; return .2126 * r + .7152 * g + .0722 * b; };
  const ord = [...cs].sort((a, b) => lum(a) - lum(b));
  const campo = ord[0] || "#101426", a1 = ord[2] || ord[1] || "#E8A838", a2 = ord[1] || "#7b61ff";
  const ink = lum(campo) < .5 ? "#F8F4EC" : "#161412";
  const t = (meta.titulo || "").replace(/</g, "&lt;");
  const au = (meta.autor || "").toUpperCase().replace(/</g, "&lt;");
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..900&family=Manrope:wght@400..800&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box} html,body{width:600px;height:900px}
body{background:${campo};color:${ink};font-family:'Manrope',sans-serif;position:relative;overflow:hidden}
.banda{position:absolute;left:0;right:0;top:0;height:150px;background:${a1}}
.filete{position:absolute;left:0;right:0;top:150px;height:12px;background:${a2}}
.base{position:absolute;left:0;right:0;bottom:0;height:64px;background:${lum(a1) < lum(a2) ? a1 : a2}}
.bloque{position:absolute;left:64px;right:64px;bottom:200px}
.regla{width:72px;height:4px;background:${ink};margin-bottom:26px}
h1{font-family:'Fraunces';font-weight:760;font-variation-settings:'opsz' 144;font-size:76px;line-height:1.06;letter-spacing:-.01em}
.autor{margin-top:18px;font:650 19px 'Manrope';letter-spacing:.28em;opacity:.86}
.marco{position:absolute;inset:20px;border:2px solid ${ink}44;pointer-events:none}
.marco2{position:absolute;inset:28px;border:1px solid ${ink}22}
</style></head><body>
<div class="banda"></div><div class="filete"></div><div class="base"></div>
<div class="bloque"><div class="regla"></div><h1 id="t">${t}</h1><div class="autor">${au}</div></div>

<div class="marco"></div><div class="marco2"></div>
<script>
const t=document.getElementById('t'); let s=76;
while((t.scrollHeight>4.3*s || t.scrollWidth>t.clientWidth) && s>40){ s-=4; t.style.fontSize=s+'px'; }
</script></body></html>`;
}

export async function resolverPortadaPremium(meta, outDir) {
  const destino = path.join(outDir, meta.archivo || "portada.jpg");   // «portada-en.jpg»: la de la edición en inglés, cuando el libro tiene dos
  const browser = await lanzar();
  try {
    const page = await browser.newPage({ viewport: { width: 600, height: 900 } });
    let mejor = null;
    const maxAspecto = aspectoMaximo(meta.catalogo);
    // 🖼️ V · la portada verificada de la app manda (C837): la tarjeta, la imagen para compartir y la página ven la misma que la app
    const verificada = await leerPortadaApp(meta.portadaApp);
    if (verificada) {
      const t = await transcodificar(page, verificada.buf, verificada.fmt || "webp", 0, 0.92);
      await fs.mkdir(outDir, { recursive: true });
      await fs.writeFile(destino, t.buf);
      console.log(`   🖼️ portada verificada de la app (V): ${verificada.url.split("/").pop()}`);
      return { tier: "V", source: verificada.url, file: destino, dataURI: `data:image/jpeg;base64,${t.buf.toString("base64")}`, w: t.w, h: t.h };
    }
    // 🚫 26 dic 2026: si a mano se comprobó que la portada del catálogo es de otro libro, no se usa ni se busca: va la nuestra, con su título («El arte de la indiferencia» salía con la de «El amante uruguayo»)
    const sinPortada = (meta.portadaApp || {}).estado === "sin_portada";
    // 🖼️ v4: además de la URL del catálogo, las candidatas reales que guardó el catálogo y las exactas por ISBN
    let urls = sinPortada ? [] : [...new Set([
      ...candidatas(meta),
      ...((meta.portadaCandidatas || []).flatMap(variantes)),
      ...(await candidatasPorISBN(meta.isbn).catch(() => [])),
      ...candidatasCasaDelLibro(meta.isbn),
    ])];
    // 🚫 Google sin portada: su miniatura es un gráfico fijo ("image not available"); si la huella coincide, todas sus variantes se descartan
    if (urls.some((u) => /books\.google/.test(u))) {
      const g = urls.find((u) => /books\.google/.test(u));
      const mini = await bajar(g.replace(/zoom=\d/, "zoom=1"));
      if (mini && PLACEHOLDER_GOOGLE.has(createHash("md5").update(mini.buf).digest("hex"))) { urls = urls.filter((u) => !/books\.google/.test(u)); console.log("   🚫 Google: placeholder detectado, descartado"); }
    }
    for (const u of urls) {
      const d = await bajar(u);
      if (!d || !aspectoOk(d, maxAspecto) || d.bytes < 12000) continue;
      if (PLACEHOLDER_GOOGLE.has(createHash("md5").update(d.buf).digest("hex"))) { console.log("   🚫 Google «sin imagen» por huella, descartado: " + u.slice(0, 80)); continue; }
      if (esPlaceholder(d.buf)) { console.log("   🚫 placeholder por píxeles, descartado: " + u.slice(0, 80)); continue; }
      if (!mejor || d.w > mejor.w) mejor = d;
    }
    // 🔎 La búsqueda en Apple solo entra si el catálogo no dio imagen usable (≥380 de ancho); y solo si es el mismo libro
    if (!sinPortada && !(mejor && mejor.w >= 300)) {
      const extra = await buscarITunes(meta);
      if (extra) { const d = await bajar(extra); if (d && aspectoOk(d, maxAspecto) && d.bytes >= 12000 && !esPlaceholder(d.buf) && (!mejor || d.w > mejor.w)) mejor = d; }
    }
    let buf, tier, source, w = 600, h = 900;
    if (mejor && mejor.w >= 600 && mejor.bytes >= 30000) {
      ({ buf, w, h } = await transcodificar(page, mejor.buf, mejor.fmt, 0, 0.9)); tier = "A"; source = mejor.url;
    } else if (mejor && mejor.w >= 300) {
      ({ buf, w, h } = await transcodificar(page, mejor.buf, mejor.fmt, 600, 0.88)); tier = "B"; source = mejor.url;
    } else {
      await page.setContent(htmlColeccion(meta), { waitUntil: "networkidle" });
      await page.waitForTimeout(350);
      buf = await page.screenshot({ type: "jpeg", quality: 90, clip: { x: 0, y: 0, width: 600, height: 900 } });
      tier = "C"; source = "coleccion-triggui";
    }
    await fs.mkdir(outDir, { recursive: true });
    await fs.writeFile(destino, buf);
    return { tier, source, file: destino, dataURI: `data:image/jpeg;base64,${buf.toString("base64")}`, w, h };
  } finally { await browser.close(); }
}
