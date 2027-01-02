// El puente entre la página de Triggui y el teléfono (versión 1.1, C1141). Aquí no hay nada de React: son las cuentas, para poder probarlas sin teléfono (node --test).
// La página le habla a la app con postMessage(JSON) y la app le contesta con window.TrigguiApp.llega({…}).

export const CASA = 'https://app.triggui.com';
const SUYAS = ['app.triggui.com', 'triggui.com', 'www.triggui.com'];

/** De la dirección, su esquema y su casa. Sin URL(): en React Native está a medias. */
function partes(url) {
  const m = /^([a-z][a-z0-9+.-]*):(?:\/\/(?:[^/?#@]*@)?([^/?#:]*))?/i.exec(String(url || ''));
  return m ? { esquema: m[1].toLowerCase(), casa: (m[2] || '').toLowerCase() } : { esquema: '', casa: '' };
}
export function esDeCasa(url) { const p = partes(url); return p.esquema === 'https' && SUYAS.includes(p.casa); }

// Estas tienen su propia app en el teléfono: se abre la suya. Lo demás de fuera (una librería, una página) se abre en el navegador que sale encima, con su botón para regresar.
const CON_APP = /(^|\.)(wa\.me|whatsapp\.com|apps\.apple\.com|itunes\.apple\.com|music\.apple\.com|play\.google\.com|instagram\.com|open\.spotify\.com|maps\.apple\.com)$/;

/** A dónde va una liga que se tocó: «aqui», se queda en la app; «navegador», el que sale encima; «telefono», la app que sepa abrirla. */
export function adonde(url, arriba = true) {
  const p = partes(url);
  if (!arriba) return 'aqui';                                   // algo adentro de la página, no la página
  if (p.esquema === 'about' || p.esquema === 'data' || p.esquema === 'blob') return 'aqui';
  if (p.esquema === 'https' || p.esquema === 'http') { if (esDeCasa(url)) return 'aqui'; return CON_APP.test(p.casa) ? 'telefono' : 'navegador'; }
  return p.esquema === 'javascript' || p.esquema === 'file' || !p.esquema ? 'nada' : 'telefono';
}

/** Una liga que abrió la app (un aviso, una liga de Triggui en WhatsApp, triggui://): la dirección que se abre adentro, o nada. */
export function adentro(url) {
  const u = String(url || '');
  if (/^https:\/\/app\.triggui\.com(\/|$|\?)/i.test(u)) return u;
  if (/^\/(?!\/)/.test(u)) return CASA + u;
  const m = /^triggui:\/\/\/?(.*)$/i.exec(u); if (m) return CASA + '/' + m[1].replace(/^\/+/, '');
  return '';
}

/** Lo que dijo la página. Las de antes mandan la palabra FIRST_PAINT; las de ahora, un objeto con su tipo. */
export function mensaje(crudo) {
  if (crudo === 'FIRST_PAINT') return { t: 'lista' };
  try { const x = JSON.parse(crudo); return x && typeof x === 'object' && typeof x.t === 'string' ? x : null; } catch { return null; }
}

/** Qué tan fuerte se siente un toque, según lo que pidió la página en milisegundos: pasar una hoja es casi nada; guardar un libro, algo. */
export function fuerza(ms) { const n = Number(Array.isArray(ms) ? ms[0] : ms) || 0; return n <= 0 ? '' : n < 10 ? 'hoja' : n < 22 ? 'suave' : 'firme'; }

/** Cómo se siente cada cosa, con lo propio de cada teléfono. La página dice qué pasó, por su nombre; aquí se decide cómo se dice en la mano.
 *  iPhone: su motor es fino y cada golpe tiene carácter (Soft es papel; Rigid, una tapa; Success, un latido). Android: se usa lo del sistema, que cada marca afina para su motor y que respeta lo que la persona eligió en sus ajustes.
 *  Cada paso es [a los cuántos milisegundos, qué]; en Android, qué es una lista: lo primero que ese teléfono sepa hacer. Lo que se siente seguido (pasar por las palabras, girar la Espiral) es lo más leve que hay. */
const SE_SIENTE = {
  roce: { ios: [[0, 'seleccion']], android: [[0, ['segment-frequent-tick', 'clock-tick']]] },                                  // el dedo pasa por las palabras de un libro, o por los libros de la Espiral
  hoja: { ios: [[0, 'Soft']], android: [[0, ['context-click']]] },                                                             // se pasó una página
  abre: { ios: [[0, 'Rigid'], [140, 'Soft']], android: [[0, ['gesture-start', 'virtual-key']], [140, ['clock-tick']]] },       // la tapa, y luego las hojas
  portada: { ios: [[0, 'Soft'], [90, 'Medium']], android: [[0, ['clock-tick']], [90, ['virtual-key']]] },                      // salió qué libro era
  guarda: { ios: [[0, 'Success']], android: [[0, ['confirm', 'virtual-key']], [120, ['context-click']]] },                     // 😍, un latido
  quita: { ios: [[0, 'Light']], android: [[0, ['virtual-key-release', 'clock-tick']]] },
  cae: { ios: [[0, 'Medium']], android: [[0, ['long-press']]] },                                                               // el libro cae en tu librero
  escoge: { ios: [[0, 'Medium']], android: [[0, ['virtual-key']]] },                                                           // un color llena la pantalla
  toca: { ios: [[0, 'Light']], android: [[0, ['virtual-key']]] },
  cambia: { ios: [[0, 'seleccion']], android: [[0, ['toggle-on', 'clock-tick']]] },                                            // el idioma, y de adultos a Kids
  tope: { ios: [[0, 'Soft']], android: [[0, ['segment-tick', 'clock-tick']]] },                                                // se acabó la Espiral: se estira y regresa
  raya: { ios: [[0, 'Soft']], android: [[0, ['clock-tick']]] },                                                                // el subrayado del inicio llegó a su palabra
};
export function comoSeSiente(que, so) { const x = Object.hasOwn(SE_SIENTE, que) ? SE_SIENTE[que] : null; return x ? x[so === 'ios' ? 'ios' : 'android'] : []; }

const esColor = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''));
/** Los cuatro colores de un libro, para el subrayado con que abre la app. Se aclaran como los aclara la página en su línea de luz: sobre negro, un azul marino no se ve. Si no vienen bien, los del primer libro. */
export const DEL_PRIMERO = ['#7E95F1', '#3086E8', '#1E13AE', '#0B4A65'];
export function coloresDe(c) { return Array.isArray(c) && c.length >= 4 && c.slice(0, 4).every(esColor) ? c.slice(0, 4) : null; }
export function claros(c) { return (coloresDe(c) || DEL_PRIMERO).map((h) => '#' + [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(v + (255 - v) * 0.55).toString(16).padStart(2, '0'); }).join('')); }

/** A dónde viaja el subrayado: lo dice la página cuando ya está lista (su palabra subrayada, o la línea de luz de la primera vez). Solo si cabe en una pantalla. */
export function destino(r) {
  if (!r || !['x', 'y', 'w'].every((k) => Number.isFinite(r[k])) || r.w < 8 || r.w > 3000 || r.y < 0 || r.y > 5000 || r.x < -50 || r.x > 5000) return null;
  return { x: r.x, y: r.y, w: r.w, c: esColor(r.c) ? r.c : '', nace: !!r.nace };
}

/** Las pantallas de la app van de orilla a orilla y saben no poner nada que se toque detrás de la hora. Una página de otro lado (los planes, el aviso de privacidad) no: esa va adentro, con su margen. Mientras no se sabe cuál es, de orilla a orilla. */
export function deOrillaAOrilla(url) { const u = String(url || ''); return !/^https?:/i.test(u) || /^https:\/\/app\.triggui\.com\/?((kids|espiral|mi)\/?)?([?#]|$)/i.test(u); }

/** El color de la orilla (donde van la hora y la raya de abajo) y si ahí arriba la letra va clara u oscura. */
export function orilla(color) {
  const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(color || '').trim()); if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1], c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  const luz = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return { color: '#' + h.toLowerCase(), letra: 1.05 / (luz + 0.05) >= 4.5 ? 'light' : 'dark' };
}

/** Lo que dijo la tienda, como lo espera la página: el precio tal cual lo escribe ella, en la moneda de la persona, y si este teléfono ya paga. Sin precio no hay puerta; y sin `si`, la tienda no contestó: la página deja todo como estaba. */
const PASOS = { comprada: 'comprada', cancelada: 'cancelada', pendiente: 'pendiente', restaurada: 'restaurada', error: 'error', no_hay: 'error', sin_firma: 'error' };
export function deLaTienda(p, m, paso) {
  const suyo = p && typeof p.precio === 'string' && /\d/.test(p.precio), x = { precio: suyo ? p.precio.replace(/[\u00a0\u202f]/g, ' ').trim().slice(0, 24) : '', valor: suyo && Number(p.valor) > 0 ? Number(p.valor) : 0 };
  if (m && typeof m.si === 'boolean') { x.si = m.si ? 1 : 0; x.hasta = m.si && Number(m.hasta) > 0 ? Number(m.hasta) : 0; }
  if (Object.hasOwn(PASOS, String(paso))) x.paso = PASOS[paso];
  return x;
}

/** Lo que trae adentro: sus páginas, de quién es y los nombres de sus láminas. Las páginas de antes no lo mandan, y el aviso sale igual, sin imagen. */
const corto = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
const sus = (x) => ({ p: (Array.isArray(x.p) ? x.p : []).slice(0, 6).map((s) => corto(s, 220)), b: corto(x.b, 140), a: corto(x.a, 90), g: (Array.isArray(x.g) ? x.g : []).slice(0, 9).map((n) => (typeof n === 'string' && /^[a-z0-9][a-z0-9.-]{2,110}$/.test(n) && !n.includes('..') ? n : '')) });   // cada una en su lugar: el sello, sus páginas y la portada
/** Quien ya pasó páginas en el aviso llega a donde iba: el botón del iPhone dice «pag-3»; en Android, el aviso sabe en cuál va. En la primera, como siempre: abre y se pasa sola. */
export function enSuPagina(u, accion) { const m = /^pag-([2-6])$/.exec(String(accion || '')); return u && m ? u + (u.includes('?') ? '&' : '?') + 'pag=' + m[1] : u; }
/** Los avisos que manda la página, revisados: solo los que están por venir, con texto, con liga de Triggui y a una hora decente. Ocho como mucho. */
export function losQueValen(lista, ahora = Date.now(), ensayo = false) {
  return (Array.isArray(lista) ? lista : []).filter((x) => x && typeof x.t === 'string' && x.t && typeof x.x === 'string' && x.x && Number.isFinite(x.d) && (ensayo || (x.d > ahora + 60000 && x.d < ahora + 120 * 864e5)) && adentro(x.u))
    .map((x) => ({ t: x.t.slice(0, 80), x: x.x.slice(0, 220), u: adentro(x.u), d: x.d, c: esColor(x.c) ? x.c : '', i: x.i === 'en' ? 'en' : 'es', ...sus(x) })).filter((x) => { const h = new Date(x.d).getHours(); return ensayo || (h >= 7 && h <= 21); }).sort((a, b) => a.d - b.d).slice(0, 8);
}
