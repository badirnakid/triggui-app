/* 🎨 color-legible.mjs · el color del libro, siempre legible (22 de diciembre de 2026).
 * Una sola cuenta para la tarjeta, las imágenes de la melodía y del video, y la vitrina del sitio. Su gemela en el correo es
 * tintaLegible_ (apps-script/Triggui Correos Semanales.js) y, en la página de la edición, tinta_en_papel (build-editions.py). */
const VALE = /^#[0-9a-fA-F]{6}$/;
const canales = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const aHex = (c) => "#" + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("").toUpperCase();
export const luz = (h) => { const [r, g, b] = canales(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const mezcla = (a, b, k) => { const q = canales(b); return aHex(canales(a).map((v, i) => v + (q[i] - v) * k)); };

/** Como texto sobre la tarjeta blanca (o sobre su resalte): oscurecido lo justo. */
export function tintaEnPapel(hex, fondo = "#EFEFEF", minimo = 4.5) {
  let c = String(hex || "").trim();
  if (!VALE.test(c)) return "#1A1A1A";
  for (let i = 0; i < 30; i++) { if (contraste(c, fondo) >= minimo) return c.toUpperCase(); c = aHex(canales(c).map((v) => v * 0.92)); }
  return "#1A1A1A";
}
/** Como texto o como botón sobre la noche del sitio y de la app: aclarado lo justo. */
export function luzEnLaNoche(hex, fondo = "#0B0F1A", minimo = 7) {
  const c = VALE.test(String(hex || "")) ? hex : "#E8A838";
  for (let k = 0; k <= 1; k += 0.02) { const x = mezcla(c, "#FFFFFF", k); if (contraste(x, fondo) >= minimo) return x; }
  return "#FFFFFF";
}
/** Como fondo de una imagen con letra clara encima: oscurecido hasta que la letra se lee. Un amarillo pasa a mostaza. */
export function fondoParaLetraClara(hex, letra = "#F5F0E8", minimo = 3.7) {
  let c = VALE.test(String(hex || "")) ? String(hex) : "#2A2F45";
  for (let i = 0; i < 30 && contraste(c, letra) < minimo; i++) c = aHex(canales(c).map((v) => v * 0.94));
  return c.toUpperCase();
}
