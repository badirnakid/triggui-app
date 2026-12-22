#!/usr/bin/env node
// Pruebas del color de la portada (scripts/color_dominante.py y scripts/color-de-portada.mjs) sin red. Correr: node scripts/test-color-de-portada.mjs
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { intencion, pintar, tintas, delRun } from "./color-de-portada.mjs";
import { contraste, mezcla, tintaEnPapel, luzEnLaNoche, fondoParaLetraClara } from "./color-legible.mjs";
const AQUI = path.dirname(fileURLToPath(import.meta.url)), TMP = fs.mkdtempSync(path.join(os.tmpdir(), "color-"));
let n = 0; const prueba = (nombre, fn) => { try { fn(); n++; console.log("  ✔ " + nombre); } catch (e) { console.log("  ✘ " + nombre + "\n" + e.stack); process.exitCode = 1; } };
const lejos = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
const tonoDe = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m || 1; return ((M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360; };
// Cuatro portadas de laboratorio: roja con letras blancas, amarilla, blanca y negra, y crema de papel.
const pinta = spawnSync("python3", ["-c", `
from PIL import Image, ImageDraw
import sys
for nombre, fondo, banda in (("roja",(214,30,40),(255,255,255)),("amarilla",(246,226,40),(20,20,20)),("bn",(255,255,255),(10,10,10)),("crema",(236,220,190),(30,30,30))):
    im=Image.new("RGB",(200,300),fondo); ImageDraw.Draw(im).rectangle((20,40,180,90),fill=banda); im.save(sys.argv[1]+"/"+nombre+".png")
`, TMP], { encoding: "utf8" });
const ve = (...f) => spawnSync("python3", [path.join(AQUI, "color_dominante.py"), ...f.map((x) => path.join(TMP, x + ".png"))], { encoding: "utf8" }).stdout.trim().split("\n").map((l) => JSON.parse(l));

prueba("lee el color de la portada: roja, amarilla y crema; en blanco y negro dice que no hay", () => {
  assert.strictEqual(pinta.status, 0, pinta.stderr);
  const [r, a, bn, c] = ve("roja", "amarilla", "bn", "crema");
  assert.ok(lejos(r.tono, 357) < 12, "roja " + r.tono); assert.ok(lejos(a.tono, 54) < 12, "amarilla " + a.tono); assert.strictEqual(bn.tono, null); assert.ok(c.tono === null || lejos(c.tono, 39) < 15, "crema " + c.tono);
});
prueba("sin color en la portada, no repite el de los tres libros anteriores", () => {
  const i = intencion({ tono: null }, { adjusted_hue: 210, saturation: "balanced" }, [205, 214, 220]);
  assert.ok([205, 214, 220].every((x) => lejos(x, i.hue_primary) >= 45), i.hue_primary);
  assert.strictEqual(intencion({ tono: null }, { adjusted_hue: 210 }, [20, 90, 130]).hue_primary, 210);
});
prueba("pinta todo el libro con una sola paleta, se lee en cada pieza y no toca una palabra", () => {
  for (const tono of [357, 25, 54, 110, 190, 230, 300]) for (const saturacion of [0.9, 0.45, 0.2]) {
    const libro = { titulo: "X", frases: ["a", "b"], tarjeta: { titulo: "T", parrafoTop: "P", style: { accent: "#000000" } }, tarjeta_en: { titulo: "T2", style: {} } }, p = pintar(libro, intencion({ tono, saturacion }, {}, []));
    assert.strictEqual(libro.colores.length, 4); assert.ok(libro.colores.every((c) => /^#[0-9A-F]{6}$/i.test(c)));
    assert.deepStrictEqual([libro.titulo, libro.frases, libro.tarjeta.titulo, libro.tarjeta.parrafoTop, libro.tarjeta_en.titulo], ["X", ["a", "b"], "T", "P", "T2"]);
    assert.strictEqual(libro.tarjeta.style.accent, p.accent); assert.strictEqual(libro.tarjeta_en.style.accent, p.accent);
    if (saturacion > 0.6) assert.ok(lejos(tonoDe(p.accent), tono) < 25, `${tono}: el acento ${p.accent} se fue a ${Math.round(tonoDe(p.accent))}`);
    // la palabra de cada bloque, en medio de su degradado
    libro.colores.forEach((c, i) => assert.ok(contraste(libro.textColors[i], mezcla(c, libro.colores[(i + 1) % 4], 0.5)) >= 3.2, `${tono} bloque ${i}: ${c} con ${libro.textColors[i]}`));
    const resalte = mezcla(p.accent, "#FFFFFF", 0.8);
    assert.ok(contraste(tintaEnPapel(p.accent, resalte), resalte) >= 4.5); assert.ok(contraste(luzEnLaNoche(p.accent), "#0B0F1A") >= 7); assert.ok(contraste(fondoParaLetraClara(p.accent), "#F5F0E8") >= 3.7);
  }
  assert.deepStrictEqual(tintas(["#FFFFFF", "#FFFFFF", "#000000", "#000000"]), ["#000000", "#FFFFFF", "#FFFFFF", "#FFFFFF"]);
});
prueba("como en el horno: solo el libro de la corrida, con el catálogo entero intacto; y en ensayo no escribe", () => {
  const f = path.join(TMP, "contenido.json"), libro = (s, n, portada) => ({ _slug: s, titulo: s, _edicion_numero: n, portada_url: portada, frases: ["uno"], colores: ["#111111", "#222222", "#333333", "#444444"], tarjeta: { titulo: "t", style: { accent: "#1258E2" } }, _visual: { synthesis_inputs: { adjusted_hue: 222 } } });
  const datos = { libros: [libro("nuevo", 3, path.join(TMP, "roja.png")), libro("viejo", 2, path.join(TMP, "amarilla.png"))] }; fs.writeFileSync(f, JSON.stringify(datos, null, 2) + "\n"); const antes = fs.readFileSync(f, "utf8");
  const corre = (...a) => spawnSync("node", [path.join(AQUI, "color-de-portada.mjs"), "--catalogo=" + f, ...a], { encoding: "utf8" });
  assert.strictEqual(corre("--slugs=nuevo", "--ensayo").status, 0); assert.strictEqual(fs.readFileSync(f, "utf8"), antes);
  const r = corre("--slugs=nuevo"); assert.strictEqual(r.status, 0, r.stderr); const d = JSON.parse(fs.readFileSync(f, "utf8"));
  assert.deepStrictEqual(d.libros[1], datos.libros[1]); assert.ok(lejos(tonoDe(d.libros[0].tarjeta.style.accent), 357) < 25, d.libros[0].tarjeta.style.accent); assert.deepStrictEqual(d.libros[0].frases, ["uno"]); assert.ok(fs.readFileSync(f, "utf8").endsWith("}\n"));
  assert.strictEqual(corre("--slugs=no-existe").status, 0);
});
prueba("encuentra el libro de la corrida por su slug, aunque el título del catálogo haya cambiado; el lote manda sobre el libro suelto", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "run-")), L = [{ _slug: "juntos-el-poder", titulo: "Juntos" }, { _slug: "otro", titulo: "Otro" }, { titulo: "Sin slug" }], quien = () => delRun(L, d).map((b) => b.titulo);
  assert.deepStrictEqual(quien(), []);
  fs.writeFileSync(path.join(d, "triggui-slug.txt"), "juntos-el-poder\n"); assert.deepStrictEqual(quien(), ["Juntos"]);
  fs.writeFileSync(path.join(d, "triggui-book.json"), JSON.stringify({ titulo: "Juntos: El poder de la conexión humana", slug: "juntos-el-poder" })); assert.deepStrictEqual(quien(), ["Juntos"]);
  fs.writeFileSync(path.join(d, "triggui-batch.jsonl"), JSON.stringify({ titulo: "Otro", _slug: "otro" }) + "\n" + JSON.stringify({ titulo: "Sin slug" }) + "\n"); assert.deepStrictEqual(quien(), ["Otro", "Sin slug"]);
  // y el horno entero: el libro suelto se pinta sin decirle cuál es
  fs.rmSync(path.join(d, "triggui-batch.jsonl")); fs.rmSync(path.join(d, "triggui-book.json"));
  const f = path.join(d, "contenido.json"); fs.writeFileSync(f, JSON.stringify({ libros: [{ _slug: "juntos-el-poder", titulo: "Juntos", portada_url: path.join(TMP, "roja.png"), tarjeta: { style: { accent: "#1258E2" } } }] }));
  const r = spawnSync("node", [path.join(AQUI, "color-de-portada.mjs"), "--catalogo=" + f], { encoding: "utf8", env: { ...process.env, TRIGGUI_TMP: d } }); assert.ok(/1 pintados/.test(r.stdout), r.stdout + r.stderr);
  fs.rmSync(d, { recursive: true, force: true });
});
fs.rmSync(TMP, { recursive: true, force: true });
console.log(process.exitCode ? "🔴 hay fallas" : `🟢 ${n} pruebas del color de la portada`);
