#!/usr/bin/env node
// La frase que imprime la imagen para compartir (scripts/build-og-image.js) y la descripción que la acompaña (build-editions.py).
// Hasta el 22 de diciembre de 2026 las frases se partían en las comas: la imagen imprimía pedazos («y los demás se reían de ellas.»),
// y 147 páginas compartían su descripción sin el signo final. Correr: node scripts/test-imagen-para-compartir.mjs [carpeta de triggui-content]
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const AQUI = path.dirname(fileURLToPath(import.meta.url)), s = fs.readFileSync(path.join(AQUI, "build-og-image.js"), "utf8");
const elige = (idioma) => new Function("process", s.slice(s.indexOf("function escapeHTML"), s.indexOf("function resolvePortadaURL")) + "\nreturn pickOgHeadline;")({ env: { TRIGGUI_LANG: idioma } });
let n = 0; const prueba = (nombre, fn) => { try { fn(); n++; console.log("  ✔ " + nombre); } catch (e) { console.log("  ✘ " + nombre + "\n" + e.stack); process.exitCode = 1; } };
const meta = { titulo: "Orejas de mariposa", autor: "Luisa Aguilar" };

prueba("imprime entera la segunda frase, la que la página aparta para la imagen", () => {
  const libro = { titulo: meta.titulo, frases_og: ["🌱 Primera frase, con coma.", "🦋 Mara tenía las orejas grandes, y los demás se reían de ellas.", "⚓ ¿Y tú?", "🔁 Última."] };
  assert.strictEqual(elige("es")(meta, libro), "Mara tenía las orejas grandes, y los demás se reían de ellas.");
});
prueba("si la segunda no cabe, elige otra, pero siempre una frase completa", () => {
  const libro = { titulo: meta.titulo, frases_og: ["🌱 Mirarse con cariño también se aprende, un día a la vez.", "🦋 " + "Una frase larguísima que no cabe en la imagen, ".repeat(3) + "y ya.", "⚓ Lo distinto es lo que se recuerda, siempre.", "🔁 Reírse de uno mismo, primero, es una forma de paz."] };
  const h = elige("es")(meta, libro); assert.ok(libro.frases_og.some((f) => f.endsWith(h)), h);
});
prueba("en inglés, la inglesa", () => {
  assert.strictEqual(elige("en")(meta, { titulo: "x", frases_og: ["a", "b b b b b b", "c", "d"], frases_og_en: ["One.", "✨ Look at the pain, and ask what you can do with it.", "Three.", "Four."] }), "Look at the pain, and ask what you can do with it.");
});
prueba("la descripción que se comparte termina con su signo", () => {
  const r = spawnSync("python3", ["-c", `
import re,sys
s=open(sys.argv[1],encoding="utf-8").read(); i=s.index("def con_su_cierre"); j=re.search(r"\\n(?=def |[A-Z_]+ =)",s[i+5:]).start()+i+5
g={"re":re}; exec(s[i:j],g); f=g["con_su_cierre"]
import inspect
print(len(inspect.signature(f).parameters))
`, path.join(AQUI, "build-editions.py")], { encoding: "utf8" });
  assert.strictEqual(r.status, 0, r.stderr);
  for (const base of ["t", "kids/t"]) { const raiz = path.join(AQUI, "..", "public", base); for (const slug of fs.readdirSync(raiz)) for (const f of ["index.html", "en/index.html"]) {
    const p = path.join(raiz, slug, f); if (!fs.existsSync(p)) continue;
    const m = /<meta property="og:description" content="([^"]*)"/.exec(fs.readFileSync(p, "utf8")); if (m) assert.ok(/[.!?…»”"')\]]$|&quot;$|&#x27;$/.test(m[1].trim()), p + ": " + m[1]);
  } }
});
console.log(process.exitCode ? "🔴 hay fallas" : `🟢 ${n} pruebas de la imagen para compartir`);
