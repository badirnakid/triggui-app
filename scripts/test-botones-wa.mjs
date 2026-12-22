#!/usr/bin/env node
// Pruebas de scripts/botones-wa.mjs sin red. Correr: node scripts/test-botones-wa.mjs
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { slug, lineas, defectos, escribir, preparar } from "./botones-wa.mjs";
const AQUI = path.dirname(fileURLToPath(import.meta.url));
let n = 0; const prueba = async (nombre, fn) => { try { await fn(); n++; console.log("  ✔ " + nombre); } catch (e) { console.log("  ✘ " + nombre + "\n" + e.stack); process.exitCode = 1; } };
const BIEN = { es: { titulo: "Momo", tarjeta: "Regálame tiempo", melodia: "¿A qué suena el silencio?", video: "Quiero ver a Momo" }, en: { titulo: "Momo", tarjeta: "Give me some time", melodia: "What does silence hum?", video: "Show me Momo" } };
const ia = (...respuestas) => { const pedidas = []; return { pedidas, chatCompat: async (p) => { pedidas.push(JSON.parse(JSON.stringify(p))); const x = respuestas.shift(); if (x instanceof Error) throw x; return { json: async () => ({ choices: [{ message: { content: typeof x === "string" ? x : JSON.stringify(x) } }] }) }; } }; };

await prueba("el slug es el mismo del horno y las listas se leen sin comentarios ni la marca de forzado", () => {
  const horno = fs.readFileSync(path.join(AQUI, "..", "experiments", "nucleus", "build-contenido-nucleus.js"), "utf8");
  const suyo = /const __slugify = (t => .+?);\n/.exec(horno)[1];
  for (const t of ["Juntos: El poder de la conexión humana", "¿Quién se ha llevado mi queso?", "El niño " + "x".repeat(80)]) assert.strictEqual(slug(t), eval(suyo)(t));
  assert.deepStrictEqual(lineas("\uFEFF# nota\n\n!El principito | Antoine\nMomo | Michael Ende\nSolo título\n"), [{ titulo: "El principito", autor: "Antoine" }, { titulo: "Momo", autor: "Michael Ende" }, { titulo: "Solo título", autor: "" }]);
});
await prueba("lo que Meta o la voz no aceptan se nombra", () => {
  assert.deepStrictEqual(defectos("adultos", BIEN), []);
  const mal = JSON.parse(JSON.stringify(BIEN));
  mal.es.tarjeta = "Quiero la tarjeta de este libro ya"; mal.es.melodia = "🎧 Suena"; mal.es.video = "¿Usted lo vio?"; mal.en.video = mal.en.tarjeta; mal.en.titulo = "";
  const d = defectos("adultos", mal).join("\n");
  for (const x of [/es\.tarjeta .*tiene 34 caracteres y caben 25/, /es\.melodia .*sin emojis/, /es\.video .*nunca de usted/, /en: hay dos botones iguales/, /en: falta el título/]) assert.ok(x.test(d), String(x) + "\n" + d);
  assert.deepStrictEqual(defectos("kids", { es: { titulo: "x", tarjeta: "Uno solo", melodia: "Otro" }, en: { titulo: "x", tarjeta: "One", melodia: "Two" } }), [], "Kids no lleva video");
});
await prueba("si algo no cumple, lo dice y vuelve a pedir; a la tercera, no hay botones propios", async () => {
  const mal = JSON.parse(JSON.stringify(BIEN)); mal.es.video = "Este botón es larguísimo para Meta";
  const A = ia(mal, BIEN); assert.deepStrictEqual(await escribir(A, "adultos", { titulo: "Momo", autor: "Michael Ende" }), BIEN);
  assert.ok(/tiene \d+ caracteres/.test(A.pedidas[1].messages.at(-1).content)); assert.strictEqual(A.pedidas[0].model, "grande");
  assert.strictEqual(await escribir(ia(mal, "no es json", new Error("sin red")), "adultos", { titulo: "Momo", autor: "" }), null);
});
await prueba("prepara los dos siguientes de cada lista, respeta los que ya están, quita los viejos y no toca nada si no hay cambios", async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "bot-")); fs.mkdirSync(path.join(raiz, "public"));
  fs.writeFileSync(path.join(raiz, "lista-adultos.txt"), "Momo | Michael Ende\nOpen | Andre Agassi\nTercero | X\n"); fs.writeFileSync(path.join(raiz, "lista-kids.txt"), "# vacía\n");
  const f = path.join(raiz, "public", "botones-wa.json"), viejo = { titulo: "Viejo", fecha: "2026-09-01", es: {}, en: {} };
  fs.writeFileSync(f, JSON.stringify({ nota: "n", adultos: { viejo, open: { titulo: "Open", fecha: "2026-12-20", es: {}, en: {} } }, kids: {} }));
  const r = await preparar({ raiz, cuantos: 2, IA: ia(BIEN), hoy: "2026-12-22" });
  assert.deepStrictEqual(r, { nuevas: ["momo"], yaEstaban: ["open"], sinEscribir: [], quitadas: ["viejo"] });
  const d = JSON.parse(fs.readFileSync(f, "utf8")); assert.deepStrictEqual(Object.keys(d.adultos), ["open", "momo"]);
  assert.deepStrictEqual(d.adultos.momo, { titulo: "Momo", autor: "Michael Ende", fecha: "2026-12-22", es: BIEN.es, en: BIEN.en });
  const antes = fs.readFileSync(f, "utf8"); const s = await preparar({ raiz, cuantos: 2, IA: null, hoy: "2026-12-22" });
  assert.deepStrictEqual(s.sinEscribir, []); assert.strictEqual(fs.readFileSync(f, "utf8"), antes);
  fs.rmSync(raiz, { recursive: true });
});
await prueba("el archivo publicado sirve: cada ficha cumple y su nombre es el slug de su título", () => {
  const d = JSON.parse(fs.readFileSync(path.join(AQUI, "..", "public", "botones-wa.json"), "utf8"));
  for (const cat of ["adultos", "kids"]) for (const [k, x] of Object.entries(d[cat])) { assert.deepStrictEqual(defectos(cat, x), [], k); assert.strictEqual(k, slug(x.titulo)); assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(x.fecha), k); }
});
console.log((process.exitCode ? "FALLÓ" : "Todo en verde") + ": " + n + " pruebas pasadas.");
