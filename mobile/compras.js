// Lo que se paga, con la tienda de cada teléfono (C1164, 2 de enero de 2027). La página pide y pinta; aquí se le pregunta a la App Store o a Google Play, con modules/compras, y se le contesta.
// Si la tienda no contesta, no hay plan o no hay internet, la página se queda sin precio y no cobra: nadie ve una puerta que no abre.
import { requireOptionalNativeModule } from 'expo';
import { Linking, Platform } from 'react-native';
import { deLaTienda } from './puente';

const ANDROID = Platform.OS === 'android', PLAN = 'triggui_mensual';
// En los teléfonos de prueba no hay tienda: una de mentiras contesta igual, para probar el camino completo de la página a la app y de regreso. En la que baja la gente, esto no existe.
const DE_PRUEBA = process.env.EXPO_PUBLIC_PRUEBA === '1' ? (() => { let si = false, abierta = false; return { abre: () => { abierta = true; }, precio: async () => (abierta ? { precio: '$149.00', valor: 149 } : null), miembro: async () => ({ si, hasta: 0 }), restaura: async () => ({ si, hasta: 0 }), compra: async () => { await new Promise((ok) => setTimeout(ok, 900)); si = true; return 'comprada'; }, addListener: () => ({ remove() {} }) }; })() : null;
const tienda = DE_PRUEBA || requireOptionalNativeModule('TrigguiCompras');

/** La de mentiras abre cuando la prueba lo pide. Antes no dice ningún precio, como una tienda sin el plan: la página no cobra. */
export function abreLaDePrueba() { if (DE_PRUEBA) DE_PRUEBA.abre(); }

/** ¿Esta app sabe cobrar? */
export const SABE_COBRAR = !!tienda;
let precio = null;
const aTiempo = (p, ms, si = null) => new Promise((ok) => { const t = setTimeout(() => ok(si), ms), ya = (x) => { clearTimeout(t); ok(x); }; Promise.resolve(p).then(ya, () => ya(si)); });

/** Lo que la página necesita saber: cuánto cuesta, como lo dice la tienda, y si este teléfono ya paga. */
export async function suTienda(paso = '', suyo) {
  if (!tienda) return null;
  const [p, m] = await Promise.all([precio || aTiempo(tienda.precio(PLAN), 9000), suyo || aTiempo(tienda.miembro(PLAN), 9000)]);
  if (p && p.precio) precio = p; return deLaTienda(precio, m, paso);
}
export async function compra() { return tienda ? suTienda(await aTiempo(tienda.compra(PLAN), 15 * 60000, 'error')) : null; }
export async function restaura() { return tienda ? suTienda('restaurada', await aTiempo(tienda.restaura(PLAN), 30000)) : null; }
/** La firma de la tienda: con ella, triggui.com puede comprobar que este teléfono sí paga, sin preguntarle nada a la persona. */
export async function suFirma() { const m = tienda ? await aTiempo(tienda.miembro(PLAN), 9000) : null; return m && m.si && m.firma ? { so: Platform.OS, firma: String(m.firma), datos: m.datos ? String(m.datos) : '' } : null; }
export function cuandoCambie(f) { const s = tienda ? tienda.addListener('cambio', f) : null; return () => s && s.remove(); }
/** Cambiarlo o cancelarlo se hace en la tienda: se abre su pantalla. */
export function administra() { return Linking.openURL(ANDROID ? `https://play.google.com/store/account/subscriptions?sku=${PLAN}&package=com.triggui.app` : 'https://apps.apple.com/account/subscriptions'); }
