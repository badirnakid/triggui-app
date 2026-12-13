// 🌒 C831 · La víspera: el texto se escribe para la hora en que llega el correo, no para la hora en que corre el horno.
// Uso: node experiments/nucleus/test-momento-crono.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { momentoCrono } from "./momento-crono.js";
import { cronobioContext } from "./extractors.js";

let pasaron = 0;
function prueba(nombre, fn) {
  fn();
  pasaron++;
  console.log("✔ " + nombre);
}

prueba("la víspera del domingo escribe para el lunes a las 7, en la mañana", () => {
  const c = cronobioContext(momentoCrono({ TRIGGUI_CRONO_PARA: "2026-12-14T07:00:00-06:00" }));
  assert.equal(c.dia, "lunes");
  assert.equal(c.hora, 7);
  assert.equal(c.franja, "manana");
  assert.equal(c.modo, "activacion_gentil");
});

prueba("la víspera del miércoles escribe para el jueves a las 7", () => {
  const c = cronobioContext(momentoCrono({ TRIGGUI_CRONO_PARA: "2026-12-17T07:00:00-06:00" }));
  assert.equal(c.dia, "jueves");
  assert.equal(c.hora, 7);
  assert.equal(c.franja, "manana");
});

prueba("sin la variable, la hora de ahora (como antes)", () => {
  const d = momentoCrono({});
  assert.ok(Math.abs(d.getTime() - Date.now()) < 2000);
  const e = momentoCrono({ TRIGGUI_CRONO_PARA: "   " });
  assert.ok(Math.abs(e.getTime() - Date.now()) < 2000);
});

prueba("una variable que no es fecha no tumba al horno: escribe para ahora y lo dice", () => {
  const avisos = [];
  const original = console.warn;
  console.warn = (m) => avisos.push(String(m));
  try {
    const d = momentoCrono({ TRIGGUI_CRONO_PARA: "mañana temprano" });
    assert.ok(Math.abs(d.getTime() - Date.now()) < 2000);
  } finally {
    console.warn = original;
  }
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /no es una fecha/);
});

prueba("el horno usa la hora de la víspera en sus tres llamadas y ya no llama sin hora", () => {
  const texto = fs.readFileSync(new URL("./build-contenido-nucleus.js", import.meta.url), "utf8");
  assert.equal((texto.match(/cronobioContext\(momentoCrono\(\)\)/g) || []).length, 3);
  assert.equal((texto.match(/cronobioContext\(\)/g) || []).length, 0);
  assert.match(texto, /import \{ momentoCrono \} from "\.\/momento-crono\.js";/);
});

console.log(`\n${pasaron} de 5 pruebas en verde.`);
