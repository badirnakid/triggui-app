#!/usr/bin/env node
// Pruebas de scripts/vitrina.mjs y de lo publicado (public/vitrina.json), sin red. Correr: node scripts/test-vitrina.mjs
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { armar, parrafo, titulo, colores, TOQUES, CUANTAS, EN_ESPIRAL } from "./vitrina.mjs";
import { contraste } from "./color-legible.mjs";
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), PUB = path.join(RAIZ, "public");
let n = 0; const prueba = (nombre, fn) => { try { fn(); n++; console.log("  ✔ " + nombre); } catch (e) { console.log("  ✘ " + nombre + "\n" + e.stack); process.exitCode = 1; } };
const libro = (s, numero, mas = {}) => ({ _slug: s, _edicion_numero: numero, titulo: s, autor: "A", portada_url: "https://x/p.jpg", colores: ["#F2E27C", "#E6A833", "#97B01B", "#6B3410"], frases: ["1", "2", "3", "4"], frases_en: ["1", "2", "3", "4"], frases_og: ["a", "b", "c", "d"],
  tarjeta: { titulo: "T", parrafoTop: "Uno [H]dos[/H].", subtitulo: "¿Sí?", parrafoBot: "Tres.", style: { accent: "#F2E27C" } }, tarjeta_en: { titulo: "E", parrafoTop: "One.", subtitulo: "Yes?", parrafoBot: "Three." }, _musica: { candidatos: [{ cancion: "C", artista: "D", preview: "https://x/a.m4a" }] }, _video: { candidatos: [{ id: "v", titulo: "V", dur: 300 }] }, ...mas });

prueba("el resalte cierra con su punto adentro, y sin marcas sueltas", () => {
  assert.strictEqual(parrafo("Uno [H]dos[/H]. Tres"), "Uno [[dos.]] Tres"); assert.strictEqual(parrafo("[H]Abre y no cierra"), "[[Abre y no cierra]]"); assert.strictEqual(parrafo("Suelto[/H] aquí"), "Suelto aquí"); assert.strictEqual(parrafo("[H]Ya trae.[/H]."), "[[Ya trae.]]");
});
prueba("el título va sin el apellido de la tienda y no pierde lo suyo", () => {
  assert.strictEqual(titulo("El pájaro del alma - 1. edición"), "El pájaro del alma"); assert.strictEqual(titulo("Momo (3ª edición)"), "Momo"); assert.strictEqual(titulo("1984"), "1984"); assert.strictEqual(titulo("Los 7 hábitos"), "Los 7 hábitos");
});
prueba("un libro amarillo se lee de día y de noche", () => {
  const c = colores(libro("x", 1)); assert.ok(contraste(c.tinta, c.resalte) >= 5); assert.ok(contraste(c.acento, "#0B0F1A") >= 7);
});
prueba("solo entran libros con tarjeta, frases, portada y página; con sus botones propios si están completos", () => {
  const malos = [libro("sin-tarjeta", 9, { tarjeta: {} }), libro("sin-frases", 8, { frases: ["1"] }), libro("sin-pagina", 7)], buenos = Array.from({ length: 10 }, (_, i) => libro("bueno-" + i, 6 - i));
  const v = armar({ adultos: malos.concat(buenos), kids: buenos, hoy: "2026-12-22", existe: (r) => !r.includes("sin-pagina"),
    botones: { adultos: { "bueno-0": { es: { tarjeta: "Regálame tiempo", melodia: "M", video: "V" }, en: { tarjeta: "x" } } }, kids: {} } });
  assert.deepStrictEqual(v.adultos.libros.map((b) => b.slug), buenos.slice(0, CUANTAS).map((b) => b._slug));
  assert.strictEqual(v.adultos.libros[0].es.botones.tarjeta, "Regálame tiempo"); assert.deepStrictEqual(v.adultos.libros[0].en.botones, TOQUES.adultos.en, "incompletos: los de siempre");
  assert.ok(v.kids.libros.every((b) => !b.es.video), "Kids no lleva video"); assert.ok(v.adultos.espiral.length <= EN_ESPIRAL);
});
prueba("los botones de siempre son los mismos del mensaje de WhatsApp", () => {
  const wa = fs.readFileSync(path.join(RAIZ, "apps-script", "Triggui WhatsApp.js"), "utf8");
  for (const c of ["adultos", "kids"]) for (const i of ["es", "en"]) for (const t of Object.values(TOQUES[c][i])) assert.ok(wa.includes(t), `«${t}» no está en Triggui WhatsApp.js`);
});
prueba("lo publicado está completo, en la voz de Triggui, y cada archivo existe", () => {
  const v = JSON.parse(fs.readFileSync(path.join(PUB, "vitrina.json"), "utf8")), aqui = (u) => { const p = new URL(u); if (p.host !== "app.triggui.com") return true; const f = path.join(PUB, decodeURIComponent(p.pathname)); return fs.existsSync(f.endsWith("/") ? f + "index.html" : f); };
  for (const c of ["adultos", "kids"]) {
    const L = v[c].libros; assert.ok(L.length >= 4, c + ": " + L.length); assert.ok(v[c].espiral.length >= 8);
    assert.deepStrictEqual(L.map((b) => b.n).slice().sort((a, b) => b - a), L.map((b) => b.n), "del más nuevo al más viejo");
    for (const b of L) {
      assert.ok(contraste(b.tinta, b.resalte) >= 4.5, b.slug + " tinta"); assert.ok(contraste(b.acento, "#0B0F1A") >= 7, b.slug + " acento"); assert.ok(aqui(b.portada.src), b.portada.src);
      for (const i of ["es", "en"]) {
        const x = b[i], de = `${c} #${b.n} ${i}: `;
        for (const u of [x.url, x.og, (x.melodia || {}).url, (x.melodia || {}).imagen, (x.video || {}).url, (x.video || {}).imagen]) if (u) assert.ok(aqui(u), de + "no existe " + u);
        const textos = [x.titulo, ...Object.values(x.tarjeta), ...x.frases, ...Object.values(x.botones)];
        for (const t of textos) { assert.ok(t && t.length > 1, de + "un texto vacío"); assert.ok(!/undefined|\[\/?H\]|\s{2}/.test(t), de + t); }
        for (const t of Object.values(x.botones)) assert.ok(t.length <= 25, de + t);
        for (const t of [x.tarjeta.uno, x.tarjeta.dos]) { assert.strictEqual((t.match(/\[\[/g) || []).length, (t.match(/\]\]/g) || []).length, de + "resaltes"); assert.ok(!/\]\][.,;:]/.test(t), de + "un punto fuera del resalte"); }
        if (i === "es") for (const t of [...x.frases, x.tarjeta.pregunta, ...Object.values(x.botones)]) assert.ok(!/\b(usted|ustedes|vosotros|pregúntese|respire|permítase)\b/i.test(t), de + "de usted: " + t);
      }
    }
  }
});
console.log(process.exitCode ? "🔴 hay fallas" : `🟢 ${n} pruebas de la vitrina`);
