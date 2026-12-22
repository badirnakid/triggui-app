#!/usr/bin/env node
/* 🎨 El color de cada libro es el de su portada (22 de diciembre de 2026, encargo de Badir de las 7:23: máxima congruencia).
 *
 * Hasta hoy el tono lo ponía deterministic-hue.js: el hueco más grande que dejaban los demás libros. Con el círculo ya lleno,
 * todos los huecos miden lo mismo (2.8 grados) y los libros nuevos los iban llenando uno junto al otro: de la edición 99 a la
 * 130, todas las de adultos salieron azules o moradas, aunque la portada fuera roja («Los hábitos secretos de los genios») o
 * amarilla («En pocas palabras»). Ahora la tarjeta, la app, el correo, las imágenes y el sitio se visten de la portada.
 *
 * Mira la portada (scripts/color_dominante.py) y rehace la paleta del libro con la misma matemática de siempre
 * (experiments/nucleus/palette-synthesizer.js): armonía y contraste no cambian, solo de dónde sale el tono. Si la portada es en
 * blanco y negro, se queda con el tono que traía, girado si se parece al de los tres libros anteriores. No toca una palabra.
 *
 * Va en el horno después de la portada de la tienda y antes de dibujar la edición, la tarjeta y la imagen para compartir.
 * Uso: node scripts/color-de-portada.mjs --catalogo=contenido.json [--slugs=a,b] [--portadas=public/portadas] [--ensayo]
 *      Sin --slugs, los libros de esta corrida (lo que el motor deja en /tmp). Nunca detiene al horno.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { synthesizePalette } from "../experiments/nucleus/palette-synthesizer.js";
import { withAlpha, darken, contrastRatio } from "../experiments/nucleus/triggui-physics.js";
import { mezcla } from "./color-legible.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const TARJETAS = ["tarjeta", "tarjeta_base", "tarjeta_presentacion", "tarjeta_en", "tarjeta_base_en", "tarjeta_presentacion_en"];
const vuelta = (h) => ((h % 360) + 360) % 360;
const lejos = (a, b) => { const d = Math.abs(vuelta(a) - vuelta(b)); return Math.min(d, 360 - d); };
/** La tinta de cada bloque. La palabra va en medio del bloque, y el bloque se degrada de su color al siguiente: se mide ahí, en la
 *  mezcla de los dos. Blanco si se lee en grande (3.2 a 1); si no, negro: en un amarillo a medio tono el blanco no se leía. */
export const tintas = (p) => p.map((c, i) => (contrastRatio("#FFFFFF", mezcla(c, p[(i + 1) % p.length], 0.5)) >= 3.2 ? "#FFFFFF" : "#000000"));

/** La intención de color de un libro: de su portada, o la que traía (girada si repite la de los libros anteriores). */
export function intencion(visto, antes, recientes) {
  const base = { lightness_paper: antes.lightness_paper || "light", palette_strategy: antes.palette_strategy || "analogous", temperature_shift: 0 };
  if (visto && typeof visto.tono === "number") {
    return Object.assign(base, { palette_strategy: "portada", hue_primary: visto.tono, saturation: visto.saturacion >= 0.6 ? "vivid" : visto.saturacion >= 0.35 ? "balanced" : "muted" },
      typeof visto.segundo === "number" ? { hue_secondary: visto.segundo } : {});
  }
  let h = vuelta(typeof antes.adjusted_hue === "number" ? antes.adjusted_hue : antes.hue_primary || 210);
  for (let i = 0; i < 8 && recientes.some((r) => lejos(r, h) < 45); i++) h = vuelta(h + 137.508);
  return Object.assign(base, { hue_primary: h, saturation: antes.saturation || "balanced" });
}

/** Pinta el libro con su paleta: solo cambia colores. */
export function pintar(libro, vi) {
  const p = synthesizePalette(vi), v = libro._visual || (libro._visual = {}), css = v.cssVars || (v.cssVars = {});
  libro.colores = p.palette; libro.textColors = tintas(p.palette); libro.fondo = p.paper;
  for (const t of TARJETAS) if (libro[t] && typeof libro[t] === "object") libro[t].style = Object.assign({}, libro[t].style, { accent: p.accent, paper: p.paper, ink: p.ink, border: p.border });
  Object.assign(v, { synthesis_inputs: p.synthesis_inputs, contrast_ratio: p.contrast_ratio, paper_is_dark: p.paper_is_dark });
  p.palette.forEach((c, i) => { css["--palette-" + i] = c; });
  Object.assign(css, { "--accent": p.accent, "--accent-soft": withAlpha(p.accent, 0.22), "--accent-glow": withAlpha(p.accent, 0.42), "--paper": p.paper, "--ink": p.ink, "--border": p.border,
    "--highlight-bg": withAlpha(p.paper_is_dark ? p.accent : darken(p.accent, 0.12), 0.85), "--highlight-ink": p.paper_is_dark ? p.paper : "#FFFFFF" });
  return p;
}

/** Los libros de esta corrida: por su slug, que es el mismo en el manifiesto y en el catálogo; por su título, si no lo trae. */
export function delRun(libros, tmp) {
  const lee = (f) => { try { return fs.readFileSync(path.join(tmp, f), "utf8"); } catch { return ""; } }, slugs = new Set(), titulos = new Set();
  const lote = lee("triggui-batch.jsonl").split("\n").concat(lee("triggui-batch.jsonl").trim() ? [] : [lee("triggui-book.json")]);
  for (const renglon of lote) { try { const x = JSON.parse(renglon); if (x.slug || x._slug) slugs.add(x.slug || x._slug); else if (x.titulo) titulos.add(x.titulo); } catch { /* vacío o a medias */ } }
  const s = lee("triggui-slug.txt").trim(); if (s && !lee("triggui-batch.jsonl").trim()) slugs.add(s);
  return libros.filter((b) => b && (slugs.has(b._slug) || titulos.has(b.titulo)));
}

const arg = (n) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : ""; };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const archivo = arg("catalogo") || "contenido.json", ensayo = process.argv.includes("--ensayo"), carpeta = arg("portadas");
  const crudo = fs.readFileSync(archivo, "utf8"), datos = JSON.parse(crudo), libros = datos.libros || [];
  let elegidos;
  if (arg("slugs")) { const s = new Set(arg("slugs").split(",").map((x) => x.trim())); elegidos = libros.filter((b) => s.has(b._slug)); }
  else elegidos = delRun(libros, process.env.TRIGGUI_TMP || "/tmp");
  if (!elegidos.length) { console.log("🎨 sin libros que pintar"); process.exit(0); }
  const deDonde = (b) => {
    const app = ((b.portada_app || {}).src || "").split("/").pop();
    if (carpeta && app && fs.existsSync(path.join(carpeta, app))) return path.join(carpeta, app);
    return (b.portada_app || {}).src || b.portada_url || b.portada || "";
  };
  const vistos = spawnSync("python3", [path.join(AQUI, "color_dominante.py"), ...elegidos.map((b) => deDonde(b) || "nada")], { encoding: "utf8", maxBuffer: 1 << 24, timeout: 120000 });
  const color = String(vistos.stdout || "").trim().split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } });
  const enOrden = elegidos.map((b, i) => [b, color[i]]).sort((a, b) => (a[0]._edicion_numero || 0) - (b[0]._edicion_numero || 0));
  let hechos = 0;
  for (const [b, visto] of enOrden) {
    const antes = Object.assign({}, (b._visual || {}).synthesis_inputs), era = ((b.tarjeta || {}).style || {}).accent;
    const n = b._edicion_numero || Infinity;
    const recientes = libros.filter((x) => x !== b && x._edicion_numero && x._edicion_numero < n).sort((x, y) => y._edicion_numero - x._edicion_numero).slice(0, 3)
      .map((x) => ((x._visual || {}).synthesis_inputs || {}).adjusted_hue).filter((x) => typeof x === "number");
    const p = pintar(b, intencion(visto, antes, recientes));
    hechos++;
    console.log(`🎨 #${b._edicion_numero || "–"} ${b.titulo.slice(0, 44)}: ${era} → ${p.accent}${visto && typeof visto.tono === "number" ? (visto.del_papel ? " (el papel de su portada)" : " (su portada)") : " (portada en blanco y negro)"}`);
  }
  if (!ensayo) {
    const sangria = /^\{\n( +)"/.exec(crudo);
    fs.writeFileSync(archivo, JSON.stringify(datos, null, sangria ? sangria[1].length : 0) + (crudo.endsWith("\n") ? "\n" : ""));
  }
  console.log(`🎨 ${hechos} ${ensayo ? "vistos (ensayo: nada cambió)" : "pintados"}`);
}
