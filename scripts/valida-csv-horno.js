#!/usr/bin/env node
/* 🛡️ La regla del horno para los CSV del catálogo, para correrla ANTES de subir un cambio a data/*.csv de triggui-content.
 * Es la misma del paso «🛡️ Validar CSV strict pre-pipeline (V20+V25 anti-bomba)» de .github/workflows/triggui.yml:
 * cero comillas dobles y, en cada renglón, las mismas comas que el encabezado. Un título con coma o entre comillas
 * detiene la corrida entera (13 dic 2026: la errata «"Clifford, el gran perro rojo"» detuvo la corrida Kids de las 16:17).
 *
 * Uso:  node scripts/valida-csv-horno.js                          (los CSV de ../triggui-content/data)
 *       node scripts/valida-csv-horno.js ruta/a.csv ruta/b.csv   (los que se le den)
 * Sale con 1 si algún archivo no pasa. */
"use strict";
const fs = require("fs");
const path = require("path");

function validar(ruta) {
  const datos = fs.readFileSync(ruta, "utf8");
  const lineas = datos.split("\n").map((l) => l.replace(/\r$/, ""));
  const encabezado = lineas[0] || "";
  if (!encabezado.trim()) return { ruta, validos: 0, problemas: ["encabezado vacío"] };
  const comas = (encabezado.match(/,/g) || []).length;
  if (comas === 0) return { ruta, validos: 0, problemas: ["encabezado sin columnas (0 comas)"] };
  const problemas = [];
  let validos = 0;
  lineas.forEach((l, i) => {
    if (!l.trim()) return;
    if (l.indexOf('"') !== -1) { problemas.push("renglón " + (i + 1) + ": trae comilla doble: " + l.slice(0, 80)); return; }
    const n = (l.match(/,/g) || []).length;
    if (n !== comas) { problemas.push("renglón " + (i + 1) + ": " + n + " comas (esperaba " + comas + "): " + l.slice(0, 80)); return; }
    validos++;
  });
  return { ruta, validos: Math.max(0, validos - 1), problemas };
}

let rutas = process.argv.slice(2);
if (!rutas.length) {
  const dir = path.join(__dirname, "..", "..", "triggui-content", "data");
  rutas = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.csv$/i.test(f)).sort().map((f) => path.join(dir, f)) : [];
  if (!rutas.length) { console.error("No encontré ../triggui-content/data: pásale las rutas de los CSV."); process.exit(2); }
}
let mal = 0;
for (const r of rutas) {
  const v = validar(r);
  if (v.problemas.length) { mal++; console.log("❌ " + r + "\n   " + v.problemas.join("\n   ")); }
  else console.log("✓ " + r + ": " + v.validos + " registros");
}
process.exit(mal ? 1 : 0);
