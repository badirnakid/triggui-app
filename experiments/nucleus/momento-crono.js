/* ─────────────────────────────────────────────────────────────────────────────
   🌒 C831 · La víspera: para qué hora se escribe la edición
   El horno publica la tarde anterior (domingo y miércoles) para que Badir vea la edición antes que nadie y
   pueda cambiarla. El texto, en cambio, se escribe para cuando el lector lo recibe: el lunes o el jueves a
   las 7, cuando sale el correo. Esa hora llega en TRIGGUI_CRONO_PARA (ISO con su zona; la calcula
   scripts/lista-semanal.py). Sin ella, o si no es una fecha, se usa la hora de ahora, como siempre.
────────────────────────────────────────────────────────────────────────────── */

export function momentoCrono(env = process.env) {
  const valor = String((env && env.TRIGGUI_CRONO_PARA) || "").trim();
  if (!valor) return new Date();
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    console.warn(`⚠️  TRIGGUI_CRONO_PARA no es una fecha («${valor.slice(0, 40)}»): escribo para la hora de ahora`);
    return new Date();
  }
  return fecha;
}
