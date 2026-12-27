#!/usr/bin/env node
/* 🪟 La vitrina de triggui.com (22 de diciembre de 2026, encargo de Badir de las 7:23).
 *
 * El sitio enseña el libro de ESTA semana tal como llega: el mismo mensaje, la misma tarjeta, la misma melodía y los mismos
 * botones. Antes leía una muestra fija de agosto. Este guion la saca del catálogo cada vez que el horno termina y la deja en
 * public/vitrina.json (app.triggui.com/vitrina.json); el sitio la lee al abrir, y si no llega, enseña la copia con que se
 * publicó. Aquí no se escribe ni una palabra nueva: todo sale del libro.
 *
 * Uso: node scripts/vitrina.mjs [--contenido <carpeta de triggui-content>] [--salida public/vitrina.json]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mezcla, tintaEnPapel, luzEnLaNoche } from "./color-legible.mjs";

export const CUANTAS = 8, EN_ESPIRAL = 18;
const APP = "https://app.triggui.com/", RAW = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/";
const PAPEL = "#FFFFFF";
/* Los botones de siempre (los de WA_TOQUES, en apps-script/Triggui WhatsApp.js), para el libro que no trae los suyos. */
export const TOQUES = {
  adultos: { es: { tarjeta: "Quiero la tarjeta", melodia: "Quiero oír su melodía", video: "Quiero ver el video" }, en: { tarjeta: "I want the card", melodia: "Play me the melody", video: "Show me the video" } },
  kids: { es: { tarjeta: "Queremos la tarjeta", melodia: "Queremos la melodía" }, en: { tarjeta: "We want the card", melodia: "Play us the melody" } }
};

// ─────────────── el color del libro, siempre legible ───────────────
const viveza = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = Math.max(...c), b = Math.min(...c); return a ? (a - b) / a * Math.min(1, a / 140) : 0; };
export function colores(libro) {
  const suyos = [((libro.tarjeta || {}).style || {}).accent, ...(libro.colores || [])].filter((c) => /^#[0-9a-f]{6}$/i.test(c || "")).map((c) => c.toUpperCase());
  const base = suyos.length ? (viveza(suyos[0]) >= 0.35 ? suyos[0] : [...suyos].sort((a, b) => viveza(b) - viveza(a))[0]) : "#E8A838";
  const resalte = mezcla(base, PAPEL, 0.8);
  return { luces: (suyos.length > 1 ? suyos.slice(1) : [base, base]).slice(0, 4), acento: luzEnLaNoche(base), resalte, tinta: tintaEnPapel(base, resalte, 5) };
}

// ─────────────── los textos ───────────────
const limpia = (t) => String(t == null ? "" : t).replace(/\s+/g, " ").trim();
/** Los párrafos con sus resaltes como [[ ]]: el punto que quedó fuera del resalte entra, para que nunca abra renglón solo. */
export function parrafo(t) {
  let abierto = false;
  let s = limpia(t).replace(/\[\s*(\/?)\s*H\s*\]/gi, (_, cierra) => { const abre = !cierra && !abierto; if (abre) { abierto = true; return "[["; } if (abierto) { abierto = false; return "]]"; } return ""; });
  if (abierto) s += "]]";
  return s.replace(/\[\[\s+/g, "[[").replace(/\s+\]\]/g, "]]").replace(/\]\]([.,;:!?…]+)/g, "$1]]").replace(/([.!?…])\1+\]\]/g, "$1]]").replace(/\[\[\]\]/g, "");
}
/** El título sin su apellido de tienda: «El pájaro del alma - 1. edición» es «El pájaro del alma». */
export const titulo = (t) => limpia(t).replace(/\s*[-–(,]\s*\(?\s*\d+\s*(?:\.|ª|a|st|nd|rd|th)?\s*(?:edici[oó]n|edition)\)?\s*$/i, "");

function ficha(libro, cat, existe, botones) {
  const kids = cat === "kids", ruta = (kids ? "kids/t/" : "t/") + libro._slug + "/", pag = APP + ruta;
  const m = ((libro._musica || {}).candidatos || []).find((c) => c && c.preview && c.cancion), v = kids ? null : ((libro._video || {}).candidatos || []).find((c) => c && c.id);
  const uno = (en) => {
    const T = en ? libro.tarjeta_en : libro.tarjeta, f = (en ? libro.frases_en : libro.frases) || [], og = (en ? libro.frases_og_en : libro.frases_og) || [];
    const suyos = ((botones[cat] || {})[libro._slug] || {})[en ? "en" : "es"] || {}, siempre = TOQUES[cat][en ? "en" : "es"];
    const propios = Object.keys(siempre).every((a) => limpia(suyos[a]));
    if (!T || !T.titulo || !T.parrafoTop || f.length < 4) return null;
    return {
      titulo: titulo((en && libro.titulo_en) || libro.titulo), url: pag + (en ? "en/" : ""), corta: "app.triggui.com/" + ruta + (en ? "en/" : ""),
      og: pag + (en ? "og_en.jpg" : "og.jpg"), tarjeta: { titulo: limpia(T.titulo), uno: parrafo(T.parrafoTop), pregunta: parrafo(T.subtitulo).replace(/\[\[|\]\]/g, ""), dos: parrafo(T.parrafoBot) },
      frases: f.slice(0, 4).map(limpia), mas: { video: limpia(og[2]), libro: limpia(og[3]) }, botones: propios ? Object.fromEntries(Object.keys(siempre).map((a) => [a, limpia(suyos[a])])) : siempre,
      melodia: m ? { cancion: limpia(m.cancion), artista: limpia(m.artista), pie: limpia(en ? m.pie_en : m.pie), audio: m.preview, imagen: existe(ruta + "pieza_og.jpg") ? pag + "pieza_og.jpg" : m.art, url: existe(ruta + "pieza/index.html") ? pag + "pieza/" : pag } : null,
      video: v ? { titulo: limpia(v.titulo), canal: limpia(v.canal), minutos: Math.round(Number(v.dur || 0) / 60), pie: limpia(en ? v.pie_en : v.pie), imagen: existe(ruta + "video_og.jpg") ? pag + "video_og.jpg" : "", url: existe(ruta + "video/index.html") ? pag + "video/" : "https://youtu.be/" + v.id } : null
    };
  };
  const es = uno(false); if (!es) return null;
  return Object.assign({ slug: libro._slug, n: libro._edicion_numero || null, autor: limpia(libro.autor), portada: portada(libro) }, colores(libro), { es, en: uno(true) || es });
}
const portada = (b) => { const p = b.portada_app || {}; return { src: p.src || b.portada_url || b.portada || "", w: p.w || 600, h: p.h || 900 }; };
const sirve = (b) => b && /^[a-z0-9-]{1,120}$/.test(b._slug || "") && portada(b).src;

export function armar({ adultos, kids, kidsDeAntes = [], botones, existe, hoy }) {
  const lista = (libros, cat, deAntes = []) => {
    const buenos = libros.filter(sirve), fichas = [];
    for (const b of buenos) { if (fichas.length === CUANTAS) break; const f = ficha(b, cat, existe, botones || {}); if (f && existe(new URL(f.es.url).pathname.slice(1) + "index.html")) fichas.push(f); }
    return { libros: fichas, espiral: buenos.concat(deAntes.filter((b) => sirve(b) && b.portada_app && existe((cat === "kids" ? "kids/t/" : "t/") + b._slug + "/index.html"))).slice(0, EN_ESPIRAL).map((b) => ({ t: titulo(b.titulo), en: titulo(b.titulo_en || b.titulo), s: portada(b).src, u: APP + (cat === "kids" ? "kids/t/" : "t/") + b._slug + "/" })) };
  };
  return { generado: hoy, adultos: lista(adultos, "adultos"), kids: lista(kids, "kids", kidsDeAntes) };
}

async function lee(carpeta, archivo) {
  if (carpeta) return JSON.parse(fs.readFileSync(path.join(carpeta, archivo), "utf8")).libros;
  const r = await fetch(RAW + archivo + "?t=" + Date.now()); if (!r.ok) throw new Error(archivo + ": " + r.status);
  return (await r.json()).libros;
}
const arg = (n, si) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : si; };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), salida = path.resolve(arg("salida", path.join(raiz, "public/vitrina.json"))), carpeta = arg("contenido");
  const [adultos, kidsManual, kidsTodos] = await Promise.all([lee(carpeta, "contenido_manual.json"), lee(carpeta, "contenido_kids_manual.json"), lee(carpeta, "contenido_kids.json")]);
  // Los que ya salieron se escogen en la vista filtrada, y se enseñan como están hoy en el catálogo completo: el 27 de diciembre seis cuentos llevaban ahí los pies de antes.
  const comoHoy = (b) => kidsTodos.find((x) => x._slug === b._slug) || b;
  const vistos = new Set(kidsManual.map((b) => b._slug)), kids = kidsManual.map(comoHoy).concat(kidsTodos.filter((b) => b._edicion_numero && !vistos.has(b._slug)));   // Kids tiene pocas ediciones del nuevo flujo: se completan con las de antes
  const otras = kidsTodos.filter((b) => !b._edicion_numero);   // y su Espiral, con las que ya tienen página
  let botones = {}; try { botones = JSON.parse(fs.readFileSync(path.join(raiz, "public/botones-wa.json"), "utf8")); } catch { /* sin botones propios: los de siempre */ }
  const nueva = armar({ adultos, kids, kidsDeAntes: otras, botones, existe: (r) => fs.existsSync(path.join(raiz, "public", r)), hoy: new Date().toISOString().slice(0, 10) });
  for (const c of ["adultos", "kids"]) if (nueva[c].libros.length < 4) { console.error(`🔴 ${c}: solo ${nueva[c].libros.length} libros completos; la vitrina se queda como estaba`); process.exit(1); }
  let antes = null; try { antes = JSON.parse(fs.readFileSync(salida, "utf8")); } catch { /* la primera */ }
  if (antes && JSON.stringify({ ...antes, generado: "" }) === JSON.stringify({ ...nueva, generado: "" })) { console.log("🟡 la vitrina ya estaba al día"); process.exit(0); }
  fs.writeFileSync(salida, JSON.stringify(nueva) + "\n");
  for (const c of ["adultos", "kids"]) console.log(`🪟 ${c}: ${nueva[c].libros.map((b) => "#" + b.n + " " + b.es.titulo).join(" · ")}`);
}
