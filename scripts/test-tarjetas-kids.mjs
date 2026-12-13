// 🎯 C837 · La tarjeta y la imagen para compartir dibujan SU libro, con la portada verificada de la app.
// Uso (desde la raíz del repo): node scripts/test-tarjetas-kids.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { libroDeLaEdicion, plegar } from "./libro-de-la-edicion.mjs";
import {
  isbn13, candidatasCasaDelLibro, aspectoMaximo, archivosPortadaApp, rutaLocalPortadaApp, dimsDe, resolverPortadaPremium,
} from "./portada-premium.mjs";

let pasaron = 0;
async function prueba(nombre, fn) {
  await fn();
  pasaron++;
  console.log("✔ " + nombre);
}
const py = (codigo, entrada) => {
  const r = spawnSync("python3", ["-I", "-c", codigo], { input: JSON.stringify(entrada), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};

const GALLETITA = { titulo: "Si le das una galletita a un ratón", autor: "Laura Numeroff" };
const PRINCIPITO = { titulo: "El Principito", autor: "Antoine de Saint-Exupéry" };
const HEIDI = { titulo: "Heidi", autor: "Johanna Spyri" };

// ── El libro de la edición ──────────────────────────────────────────────────────────────────────────
await prueba("en una tanda, cada libro se dibuja con SU texto, no con el del primero (el error del 6 de septiembre)", () => {
  const libros = [GALLETITA, PRINCIPITO, HEIDI];
  assert.equal(libroDeLaEdicion(libros, { titulo: "El Principito", autor: "Antoine de Saint-Exupéry", slug: "el-principito" }), PRINCIPITO);
  assert.equal(libroDeLaEdicion(libros, { titulo: "Heidi", autor: "Johanna Spyri", slug: "heidi" }), HEIDI);
});

await prueba("sin coincidencia no hay libro: jamás el primero por descarte", () => {
  assert.equal(libroDeLaEdicion([GALLETITA, PRINCIPITO], { titulo: "Matilda", autor: "Roald Dahl", slug: "matilda" }), null);
  assert.equal(libroDeLaEdicion([GALLETITA], {}), null);
  assert.equal(libroDeLaEdicion(null, { titulo: "Heidi" }), null);
});

await prueba("título y autor sin distinguir mayúsculas ni espacios de más", () => {
  assert.equal(libroDeLaEdicion([GALLETITA, PRINCIPITO], { titulo: "  el   PRINCIPITO ", autor: "antoine de saint-exupéry" }), PRINCIPITO);
});

await prueba("primero el slug o el id; luego título y autor; luego solo el título", () => {
  const a = { titulo: "Heidi", autor: "Otra", slug: "heidi-2" }, b = { titulo: "Heidi", autor: "Johanna Spyri", id: "heidi" };
  assert.equal(libroDeLaEdicion([a, b], { titulo: "Heidi", autor: "Otra", slug: "heidi" }), b);
  assert.equal(libroDeLaEdicion([a, b], { titulo: "Heidi", autor: "Otra" }), a);
  const c = { titulo: "Heidi", autor: "X" }, d = { titulo: "Heidi", autor: "Y", _edicion_numero: 7 };
  assert.equal(libroDeLaEdicion([c, d], { titulo: "Heidi" }), d, "varios con el mismo título: el que tiene número de edición");
  assert.equal(libroDeLaEdicion([c, { titulo: "Heidi", autor: "Z" }], { titulo: "heidi" }), c, "varios sin número: el primero de ellos");
});

await prueba("la misma regla que find_libro_by_meta de build-editions.py, caso por caso", () => {
  const libros = [
    GALLETITA, PRINCIPITO, HEIDI,
    { titulo: "Heidi", autor: "Otra", _edicion_numero: 3 },
    { titulo: "Straße  der  Träume", autor: "Ánna Weiß" },
    { titulo: "Momo", autor: "Michael Ende", slug: "momo-ende" },
    { titulo: "Ofelia", autor: "X", id: "ofelia" },
  ];
  const casos = [
    { titulo: "El Principito", autor: "Antoine de Saint-Exupéry", slug: "el-principito" },
    { titulo: "HEIDI", autor: "" },
    { titulo: "heidi", autor: "johanna spyri" },
    { titulo: "strasse der träume", autor: "ánna weiss" },
    { titulo: "Nada", autor: "Nadie", slug: "momo-ende" },
    { titulo: "", autor: "", slug: "ofelia" },
    { titulo: "No existe", autor: "Nadie" },
  ];
  const esperado = py(`
import importlib.util, json, sys
spec = importlib.util.spec_from_file_location("be", "scripts/build-editions.py"); be = importlib.util.module_from_spec(spec); spec.loader.exec_module(be)
d = json.load(sys.stdin); out = []
for m in d["casos"]:
    try:
        l = be.find_libro_by_meta(d["libros"], m); out.append(d["libros"].index(l))
    except SystemExit:
        out.append(None)
print(json.dumps(out))`, { libros, casos });
  const nuestro = casos.map((m) => { const l = libroDeLaEdicion(libros, m); return l ? libros.indexOf(l) : null; });
  assert.deepEqual(nuestro, esperado);
});

await prueba("plegar es el normalize de Python: espacios de str.isspace() y casefold", () => {
  const textos = ["  Hola\tMUNDO \n", "Straße", "ẞ grande", "ﬁn ﬂor", "µ", "a\u0085b", "a  b", "﻿BOM", "x\u001cy", "Ñandú ÉPICO", "ς final", "", "İstanbul"];
  const esperado = py(`
import json, re, sys
print(json.dumps([re.sub(r"\\s+", " ", str(s or "")).strip().casefold() for s in json.load(sys.stdin)]))`, textos);
  assert.deepEqual(textos.map(plegar), esperado);
});

// ── La escalera de portadas ─────────────────────────────────────────────────────────────────────────
await prueba("ISBN-10 a ISBN-13, y un ISBN-13 con su dígito de control equivocado no pasa", () => {
  assert.equal(isbn13("8496388727"), "9788496388727");
  assert.equal(isbn13("978-84-96388-72-7"), "9788496388727");
  assert.equal(isbn13("9788496388728"), "");
  assert.equal(isbn13("84-8464-564-X"), "9788484645641");
  assert.equal(isbn13("abc"), "");
});

await prueba("Casa del Libro por ISBN: dos tamaños de la portada de esa edición", () => {
  assert.deepEqual(candidatasCasaDelLibro("9788496388727"), [
    "https://imagessl.casadellibro.com/a/l/t0/27/9788496388727.jpg",
    "https://imagessl.casadellibro.com/a/l/t7/27/9788496388727.jpg",
  ]);
  assert.deepEqual(candidatasCasaDelLibro(""), []);
});

await prueba("Kids acepta portadas cuadradas y apaisadas; adultos, solo verticales", () => {
  assert.equal(aspectoMaximo("kids"), 1.45);
  assert.equal(aspectoMaximo("adultos"), 0.9);
  assert.equal(aspectoMaximo(undefined), 0.9);
});

await prueba("los archivos de la portada verificada, del más grande al más chico; sin ella, ninguno", () => {
  const p = "https://app.triggui.com/portadas/el-principito.2d9120d06f";
  assert.deepEqual(archivosPortadaApp({ src: `${p}.640.webp`, srcset: `${p}.640.webp 640w, ${p}.1280.webp 1280w`, w: 1400, h: 2000 }), [`${p}.1280.webp`, `${p}.640.webp`]);
  assert.deepEqual(archivosPortadaApp({ src: "https://app.triggui.com/portadas/el-grufalo.0245b34514.398.webp", w: 398, h: 499 }), ["https://app.triggui.com/portadas/el-grufalo.0245b34514.398.webp"]);
  assert.deepEqual(archivosPortadaApp({ estado: "sin_portada", motivo: "sin imagen real" }), []);
  assert.deepEqual(archivosPortadaApp(null), []);
});

await prueba("la ruta local solo acepta nombres planos dentro de public/portadas", () => {
  assert.equal(rutaLocalPortadaApp("https://app.triggui.com/portadas/el-grufalo.0245b34514.398.webp"), path.join("public", "portadas", "el-grufalo.0245b34514.398.webp"));
  assert.equal(rutaLocalPortadaApp("../../etc/passwd"), "");
  assert.equal(rutaLocalPortadaApp("https://x/portadas/..webp"), "");
  assert.equal(rutaLocalPortadaApp(""), "");
});

await prueba("las medidas de WebP, JPEG y PNG son las mismas que da Pillow", () => {
  const dir = path.join("public", "portadas");
  const webps = fs.readdirSync(dir).filter((f) => f.endsWith(".webp")).sort().slice(0, 40).map((f) => path.join(dir, f));
  const otros = ["public/kids/t/el-principito/portada.jpg", "public/kids/t/el-principito/tarjeta.png"];
  const archivos = [...webps, ...otros];
  const esperado = py(`
import json, sys
from PIL import Image
print(json.dumps([list(Image.open(f).size) for f in json.load(sys.stdin)]))`, archivos);
  assert.deepEqual(archivos.map((f) => { const d = dimsDe(fs.readFileSync(f)); return [d.w, d.h]; }), esperado);
});

await prueba("con portada verificada, la escalera la usa (V) y no busca nada más: «El grúfalo» deja la inventada", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "c837-"));
  try {
    const r = await resolverPortadaPremium({
      titulo: "El grúfalo", autor: "Julia Donaldson", isbn: "", catalogo: "kids", portadaURL: "https://ejemplo.invalid/no-se-baja.jpg",
      portadaApp: { src: "https://app.triggui.com/portadas/el-grufalo.0245b34514.398.webp", w: 398, h: 499 },
    }, dir);
    assert.equal(r.tier, "V");
    assert.deepEqual([r.w, r.h], [398, 499]);
    const d = dimsDe(fs.readFileSync(path.join(dir, "portada.jpg")));
    assert.deepEqual([d.w, d.h, d.fmt], [398, 499, "jpeg"]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

console.log(`\n${pasaron} pruebas en verde`);
