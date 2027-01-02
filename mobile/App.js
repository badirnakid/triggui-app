// TRIGGUI, la app de iPhone y Android · versión 1.1 (C1141, 1 de enero de 2027)
//
// La app es la página app.triggui.com, con lo que una página sola no puede:
//   · Abre con su nombre y su subrayado, en un segundo justo, mientras la página carga. El subrayado no se borra: viaja hasta la palabra que la pregunta subraya, y la primera vez se abre y es un libro (Presentacion, abajo).
//   · Abre sin internet, también en iPhone (WKAppBoundDomains prende ahí el mismo guardián de la web, public/sw.js).
//   · Se siente, y cada teléfono lo dice con lo suyo: pasar por las palabras, abrir la tapa, pasar una hoja, guardar un libro (comoSeSiente, en puente.js).
//   · Abre un libro sin pasar por ella: los atajos del ícono en los dos; Siri, la búsqueda y el botón de acción en iPhone; el panel de arriba en Android (plugins/conAtajos.js).
//   · El aviso del lunes, solo si la persona lo pide: la primera página de un libro, y la segunda ya adentro, con su color y su dibujito. Suena como una hoja que se pasa, llega a su hora y, si no lo abren, cada vez más espaciado, hasta que se calla. Lo programa el teléfono; no pasa por
//     ningún servidor ni sale ningún dato. En Android se pasan todas sus páginas ahí mismo, hasta la portada (nativo/android/Avisos.kt); en iPhone, el botón «Pasa la página» abre en la que sigue.
//   · Una librería se abre en el navegador que sale encima, con su botón para regresar: Triggui se queda donde estaba.
//   · Va de orilla a orilla: el cuarto, el color y las hojas siguen detrás de la hora y de la raya de abajo, y nada de lo que se toca queda ahí. La hora se lee clara u oscura según lo que haya atrás.
// Las cuentas viven en puente.js y se prueban con node --test. Lo que se ve y lo que se dice vive en la web: cambiarlo no pide otra versión.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, BackHandler, Easing, Image, Keyboard, Linking, Platform, Pressable, Settings, Share, StatusBar as Hora, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { requireOptionalNativeModule } from 'expo';
import { LinearGradient } from 'expo-linear-gradient';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import * as NavigationBar from 'expo-navigation-bar';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';
import { SABE_COBRAR, abreLaDePrueba, administra, compra, cuandoCambie, restaura, suFirma, suTienda } from './compras';
import { copiaDe, guarda, guardaLamina, hayLamina, lugarDe, recuerda, soloEstas } from './memoria';
import { CASA, adentro, adonde, claros, coloresDe, comoSeSiente, deOrillaAOrilla, destino, enSuPagina, fuerza, losQueValen, mensaje, orilla } from './puente';
import { version } from './package.json';

const NOCHE = '#050507', ANDROID = Platform.OS === 'android', HORAS_FUERA = 6, MINUTOS_FUERA = 10;
const nada = () => {};

// Solo importa si hay red; no se le pregunta a nadie más si de verdad hay internet (de fábrica, le pregunta a Google).
NetInfo.configure({ reachabilityShouldRun: () => false });
SplashScreen.preventAutoHideAsync().catch(nada);   // y lo mismo, desde antes de que esto corra, en modules/atajos y en plugins/conAtajos.js
/** El nombre con que abre el iPhone es uno solo, el de su pantalla de arranque: se queda puesto hasta que la página está (modules/atajos/ios/AtajosModule.swift). En Android se cambia por el nuestro, idéntico, y no se nota. */
const Arranque = ANDROID ? null : requireOptionalNativeModule('Atajos');
export const NOMBRE = { suyo: !!Arranque };   // mientras es el del iPhone; cuando se va, las presentaciones que siguen (volver a pedir la página) traen el nuestro
SplashScreen.setOptions(Arranque ? { fade: false } : { fade: true, duration: 120 });
// Con la app abierta no interrumpe: se queda en la lista de avisos.
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

const ingles = () => { try { return !/^(es|pt|ca|gl|eu|gn|qu|ay)(?![a-z])/i.test(Intl.DateTimeFormat().resolvedOptions().locale || 'es'); } catch { return false; } };
const permiso = async () => { const p = await Notifications.getPermissionsAsync(); return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ? 'si' : p.status === 'denied' && !p.canAskAgain ? 'no' : 'falta'; };
const deUnAviso = (r) => enSuPagina(adentro(r?.notification?.request?.content?.data?.u), r?.actionIdentifier);
/** Lo que se pidió desde el ícono, Siri o el botón de acción del iPhone: lo dejan dicho en un cajón del teléfono, y se lee una vez. En Android llega como cualquier liga. */
const CAJON = 'triggui_abre', delCajon = () => { if (ANDROID) return ''; const u = adentro(Settings.get(CAJON)); if (u) Settings.set({ [CAJON]: '' }); return u; };
/** Lo que se siente, con el motor de cada teléfono. En Android se prueba de lo más fino a lo que todos tienen. */
const golpe = (x) => (ANDROID ? x.reduce((va, n) => va.catch(() => Haptics.performAndroidHapticsAsync(n)), Promise.reject(new Error('el primero'))) : x === 'seleccion' ? Haptics.selectionAsync() : x === 'Success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle[x])).catch(nada);
const siente = (que) => comoSeSiente(que, Platform.OS).forEach(([ms, x]) => { if (ms) setTimeout(() => golpe(x), ms); else golpe(x); });
const aTiempo = (promesa, ms, si) => Promise.race([promesa.catch(() => si), new Promise((ok) => setTimeout(ok, ms, si))]);

/** El sonido del aviso: una hoja que se pasa (assets/pagina.wav, hecho con pruebas/sonido.py). Si el teléfono está en silencio, no suena. */
const HOJA = 'pagina.wav';
/** Android pide que el canal exista antes de preguntar; su nombre sale en los ajustes del teléfono. El de antes («lunes») no sonaba, y un canal no se puede cambiar: se hace otro. */
const canal = async () => { if (!ANDROID) return; await Notifications.setNotificationChannelAsync('libro', { name: ingles() ? 'Your book' : 'Tu libro', showBadge: true, importance: Notifications.AndroidImportance.HIGH, sound: HOJA, enableVibrate: true, vibrationPattern: [0, 32, 70, 22], lightColor: '#FFFFFF', lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC }); Notifications.deleteNotificationChannelAsync('lunes').catch(nada); };
/** En iPhone, el aviso abierto con el dedo enseña la segunda página y este botón: abre la app en la tercera. */
const botones = () => (ANDROID ? Promise.resolve() : Promise.all([['es', 'Pasa la página'], ['en', 'Turn the page']].map(([i, t]) => Notifications.setNotificationCategoryAsync('libro-' + i, [{ identifier: 'pag-3', buttonTitle: t, options: { opensAppToForeground: true } }]))));
/** La hora, del reloj de donde esté: si viaja, el iPhone se lo da a la misma hora de allá. Android guarda el instante, y se pone otra vez cada que se abre la app. */
const cuando = (ms) => { const d = new Date(ms); return ANDROID ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d, channelId: 'libro' } : { type: Notifications.SchedulableTriggerInputTypes.CALENDAR, repeats: false, year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds() }; };
/** La imagen que lleva adentro, en iPhone: la segunda página, y de miniatura su dibujito (scripts/libro/aviso.js lo pone siempre en el mismo lugar). */
const adjunto = (a) => { const g = a.g[0], uri = g && hayLamina(g) ? copiaDe(g, a.d) : ''; return uri ? { attachments: [{ identifier: 'pagina', uri, url: uri, typeHint: 'public.jpeg', type: 'public.jpeg', thumbnailClipArea: { x: 0.0617, y: 0.0578, width: 0.2933, height: 0.3911 } }] } : {}; };
const contenido = (a) => ({ title: a.t, body: a.x, sound: HOJA, badge: 1, interruptionLevel: 'active', ...(ANDROID ? { color: a.c || undefined, vibrate: [0, 32, 70, 22], data: { u: a.u, i: a.i, p: a.p, b: a.b, a: a.a, g: a.g.map((x) => (x && hayLamina(x) ? lugarDe(x).replace(/^file:\/\//, '') : '')) } } : { data: { u: a.u }, categoryIdentifier: 'libro-' + a.i, ...adjunto(a) }) });
/** Los de adultos y los de Kids se piden y se quitan aparte; su nombre lo dice. */
const casaDe = (id) => (/^kids\./.test(id) ? 'kids' : 'grandes'), deKids = (u) => /\/kids\//.test(u || '');
/** Deja programados estos avisos de esa casa, y ninguno más. Contesta qué láminas le faltan: la página las pinta, y se ponen otra vez ya con ellas. */
const ultimos = {};
async function programa(lista, casa, ensayo) {
  const van = losQueValen(lista, Date.now(), ensayo); ultimos[casa] = van.length ? lista : null; await canal(); await botones().catch(nada);
  for (const x of await Notifications.getAllScheduledNotificationsAsync()) if (casaDe(x.identifier) === casa) await Notifications.cancelScheduledNotificationAsync(x.identifier);
  for (const a of van) await Notifications.scheduleNotificationAsync({ identifier: `${casa}.${a.d}`, content: contenido(a), trigger: cuando(a.d) });
  guarda({ avisos: [...(recuerda().avisos || []).filter((x) => x.d <= Date.now() || deKids(x.u) !== (casa === 'kids')).slice(-20), ...van.map(({ d, u }) => ({ d, u }))] });
  const suyas = van.flatMap((a) => a.g).filter(Boolean); soloEstas(suyas, casa); return suyas.filter((g) => !hayLamina(g));
}
/** El libro que espera: llegó su aviso y nadie lo ha abierto. Es lo que dice el globito rojo del iPhone y el punto de Android: quien entra por el ícono cae en ese libro. Nunca un globito que no lleve a nada. */
async function elQueEspera() {
  const l = (await Notifications.getPresentedNotificationsAsync()).map((x) => ({ d: x.date || 0, u: adentro(x.request?.content?.data?.u) })).filter((x) => x.u).sort((a, b) => b.d - a.d); if (ANDROID) return l[0]?.u || '';
  if (!(await Notifications.getBadgeCountAsync())) return ''; const s = (recuerda().avisos || []).filter((x) => x.d <= Date.now()).sort((a, b) => b.d - a.d)[0]; return adentro(s?.u) || l[0]?.u || '';
}
/** Ya está en su libro: el globito se va, y los avisos que quedaban también. */
const yaLoVio = () => { Notifications.dismissAllNotificationsAsync().catch(nada); if (!ANDROID) Notifications.setBadgeCountAsync(0).catch(nada); };
const puedeSonar = () => Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: true } });

/** Lo que la página encuentra puesto antes de empezar: qué app es, el toque que se siente, mandar y el color de la orilla. */
const antesDeCargar = (suPermiso, orillas) => `(function () {
  if (!/(^|\\.)triggui\\.com$/.test(location.hostname) || window.top !== window) return;
  var di = function (x) { try { window.ReactNativeWebView.postMessage(JSON.stringify(x)); } catch (e) {} };
  window.__trigguiApp = ${JSON.stringify({ v: version, so: Platform.OS, permiso: suPermiso, raya: 1, siente: 1, laminas: 1, cobra: SABE_COBRAR ? 1 : 0 })};   // raya: sabe llevar su subrayado hasta la página; siente: cada cosa que se siente, por su nombre; laminas: sabe ponerle al aviso las páginas del libro; cobra: sabe pedirle el plan a la tienda
  // Cuánto mide la orilla. El iPhone se lo dice solo a la página; en Android se lo dice la app, porque no todos los teléfonos saben.
  var suyas = ${JSON.stringify(orillas)}, pon = window.__trigguiOrillas = function (o) { var e = document.documentElement; if (!e) return false; for (var k in o) e.style.setProperty('--o-' + k, o[k] + 'px'); return true; };
  if (suyas && !pon(suyas)) new MutationObserver(function (_, m) { if (pon(suyas)) m.disconnect(); }).observe(document, { childList: true });
  try { Object.defineProperty(navigator, 'vibrate', { configurable: true, value: function (ms) { di({ t: 'toque', ms: ms }); return true; } }); } catch (e) {}
  if (!navigator.share) try { Object.defineProperty(navigator, 'share', { configurable: true, value: function (d) { d = d || {}; di({ t: 'manda', texto: [d.text || d.title || '', d.url || ''].join(' ').trim() }); return Promise.resolve(); } }); } catch (e) {}
  var era = '', ve = function () { var m = document.querySelector('meta[name="theme-color"]'), c = m && m.content; if (c && c !== era) { era = c; di({ t: 'orilla', c: c }); } };
  if (window.__trigguiApp.so === 'ios') document.addEventListener('touchend', function () { di({ t: 'dedo' }); }, { capture: true, passive: true });   // para que la hora se siga leyendo (afirma)
  document.addEventListener('DOMContentLoaded', function () {
    ve(); new MutationObserver(ve).observe(document.head, { subtree: true, childList: true, attributes: true, attributeFilter: ['content'] });
    var s = document.createElement('style'); s.textContent = '*{-webkit-tap-highlight-color:transparent!important;-webkit-touch-callout:none!important;-webkit-user-select:none;user-select:none}input,textarea{-webkit-user-select:text;user-select:text}'; document.head.appendChild(s);
  });
  if (window.__trigguiEsLaApp) window.__trigguiEsLaApp();   // en un teléfono sin actualizar, la página empezó antes que esto
})(); true;`;
// La que se construye para probarla en un teléfono por dentro (.github/workflows/probar-en-telefono.yml) no cuenta en las estadísticas ni en el contador de todos. En la que baja la gente, esto no existe.
const PRUEBA = process.env.EXPO_PUBLIC_PRUEBA === '1';
const SIN_CONTAR = PRUEBA ? `window['ga-disable-G-CLK554FCNM'] = true; (function () { var f = window.fetch; window.fetch = function (u) { return /\\/api\\/increment/.test(String((u && u.url) || u)) ? Promise.reject(new Error('es una prueba')) : f.apply(this, arguments); }; })();` : '';
// Solo en la de prueba: lo que va pasando, al registro del teléfono; y el iPhone se deja preguntar por la computadora que lo prueba (pruebas/telefono/iphone.py). En Android eso ya lo hace el navegador por dentro.
const anota = PRUEBA ? (...a) => console.error('[triggui] ' + a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')) : nada, MESA = 'http://localhost:8123';
const pregunta = ({ id, js }) => `(function () { var d = function (v) { window.ReactNativeWebView.postMessage(JSON.stringify({ t: 'dice', id: ${Number(id)}, v: v === undefined ? null : v })); }; try { Promise.resolve((function () { return (${js}); })()).then(d, function (e) { d('ERROR ' + e); }); } catch (e) { d('ERROR ' + e); } })(); true;`;
// La señal de las páginas que no dan la suya (tu Espiral, el aviso de privacidad). La app y Kids sí la dan, con el lugar del subrayado: a esas no se les adelanta.
const YA_CARGO = `(function () { if (window.__trigguiRaya) return; requestAnimationFrame(function () { try { window.ReactNativeWebView.postMessage('FIRST_PAINT'); } catch (e) {} }); })(); true;`;

export default function App() { return <SafeAreaProvider><Triggui /></SafeAreaProvider>; }

/** Quien dejó abierta una librería y toca su aviso, una liga o el ícono quiere su libro: la librería se cierra, o lo taparía. En Android se cierra sola. */
const cierraLibreria = () => { if (ANDROID) return; try { Promise.resolve(WebBrowser.dismissBrowser()).catch(nada); } catch { /* no había ninguna */ } };

function Triggui() {
  const margen = useSafeAreaInsets(), web = useRef(null), atras = useRef(false), fueraDesde = useRef(0), hace = useRef(0), falta = useRef(false), tienda = useRef(0), abrio = useRef(0);
  const [inicio, ponInicio] = useState(null);                       // { url, permiso }: con qué abre
  const [lista, ponLista] = useState(false), [llego, ponLlego] = useState(false), [sinPagina, ponSinPagina] = useState(false), [vuelta, ponVuelta] = useState(0), [hayRed, ponHayRed] = useState(true), [borde, ponBorde] = useState({ color: NOCHE, letra: 'light' }), [llena, ponLlena] = useState(true), [teclado, ponTeclado] = useState(0), [alto, ponAlto] = useState(0), entero = useRef(0), va = useRef(null), colores = useRef(null);
  if (!colores.current) colores.current = claros(recuerda().raya);
  const dile = useCallback((x) => web.current?.injectJavaScript(`window.TrigguiApp && TrigguiApp.llega(${JSON.stringify(x)}); true;`), []);
  // Lo que dice la tienda: cuánto cuesta y si este teléfono ya paga. Se lo cuenta a la página cuando abre, cuando compra, cuando algo cambia por fuera (lo aprobó un papá, se renovó) y al regresar después de un rato. Si no contesta, no se dice nada.
  const cobra = useCallback((p) => { if (!SABE_COBRAR) return; (p || suTienda()).then((y) => { if (!y) return; anota('la tienda', y); if (y.paso === 'comprada') siente('guarda'); dile({ tienda: y }); }).catch((e) => anota('la tienda', String(e))); }, [dile]);
  useEffect(() => cuandoCambie(() => cobra()), [cobra]);
  // Quien llega por una liga o por su aviso va a su libro, aunque lleve días fuera: en iPhone y en los Android de antes, el aviso llega antes de que la app se sienta abierta, y «empezar de nuevo» lo mandaba a la portada (1 de enero de 2027).
  const abre = useCallback((url) => { const u = adentro(url); anota('liga', String(url), '→', u || 'nada', web.current ? '' : 'sin página'); if (u) { cierraLibreria(); abrio.current = Date.now(); fueraDesde.current = 0; falta.current = false; ponSinPagina(false); web.current?.injectJavaScript(`location.href = ${JSON.stringify(u)}; true;`); } }, []);

  /** Volver a pedir la página: mientras llega, otra vez la presentación. Nunca se ve una pantalla en blanco. */
  const otraVez = useCallback(() => { va.current = null; ponLista(false); ponLlego(false); ponVuelta((n) => n + 1); ponSinPagina(false); web.current?.reload(); }, []);

  // Con qué abre: la liga o el aviso que se tocó, o la portada. Si el teléfono tarda en contestar, la portada.
  useEffect(() => {
    let vivo = true; const quien = elQueEspera().catch(() => '');
    Promise.all([aTiempo(permiso(), 500, 'falta'), aTiempo(Linking.getInitialURL(), 500, ''), aTiempo(Promise.resolve().then(() => Notifications.getLastNotificationResponse()), 500, null), aTiempo(Promise.resolve().then(delCajon), 500, ''), aTiempo(quien, 700, '')])
      .then(([p, liga, aviso, atajo, espera]) => { if (!vivo) return; if (aviso) try { Notifications.clearLastNotificationResponse(); } catch { /* la próxima */ } const pidio = atajo || adentro(liga); anota('abre con', deUnAviso(aviso) ? 'su aviso' : pidio ? 'lo que pidió' : espera ? 'el que esperaba' : 'la portada'); if (deUnAviso(aviso) || (!pidio && espera)) yaLoVio(); ponInicio({ permiso: p, url: deUnAviso(aviso) || pidio || espera || CASA + '/' });
        if (!deUnAviso(aviso) && !pidio && !espera) quien.then((u) => { if (vivo && u && !abrio.current) { anota('el que esperaba llegó tarde'); yaLoVio(); abre(u); } }); });   // un teléfono ocupado tarda en decir qué avisos tiene: se abre en cuanto lo dice
    const a = Linking.addEventListener('url', (e) => abre(e.url)), b = Notifications.addNotificationResponseReceivedListener((r) => { yaLoVio(); abre(deUnAviso(r)); });
    let c = null; if (!ANDROID) try { c = Settings.watchKeys(CAJON, () => { const u = delCajon(); if (u) abre(u); }); } catch { /* sin cajón, la app abre igual */ }
    return () => { vivo = false; a.remove(); b.remove(); if (c !== null) Settings.clearWatch(c); };
  }, [abre]);

  // La presentación se quita cuando la página dice que ya se ve. Si no lo dice: nueve segundos después de que terminó de llegar (eran tres, y un teléfono lento todavía estaba abriendo el libro). Y si no termina de llegar (internet lento), la presentación la espera, con su luz pasando por la raya, hasta medio minuto; entonces sale el letrero, y si la página llega después, el letrero se quita solo.
  // Antes se quitaba a los siete segundos aunque no hubiera nada, y dejaba la pantalla negra (2 de enero de 2027: diecisiete segundos en un iPhone de prueba).
  useEffect(() => { if (!inicio || lista || sinPagina) return undefined; const fin = setTimeout(() => { anota('la página no avisó', llego ? 'y ya había llegado' : 'ni terminó de llegar'); if (llego) ponLista(true); else ponSinPagina(true); }, llego ? 9000 : 30000); return () => clearTimeout(fin); }, [inicio, vuelta, lista, sinPagina, llego]);

  // El iPhone a veces regresa solo la letra de la hora a la de fábrica, blanca, y sobre algo claro no se lee (visto en el simulador: una portada, después de tocar 😍; Kids, después de tocar un color). Después de cada dedo, de cada cambio de color y al volver a la app, se le dice otra vez. Sobre lo oscuro, la de fábrica ya es la buena. En Android no pasa.
  const letra = useRef('light'), repite = useRef([]); letra.current = borde.letra;
  const afirma = useCallback(() => { if (ANDROID) return; repite.current.forEach(clearTimeout); repite.current = [180, 900, 2600].map((ms) => setTimeout(() => { if (letra.current === 'light') return; Hora.setBarStyle('light-content', false); Hora.setBarStyle('dark-content', false); }, ms)); }, []);
  useEffect(() => () => repite.current.forEach(clearTimeout), []);

  // Regresa después de varias horas: empieza de nuevo, con lo de hoy. Antes, sigue donde se quedó. Si mientras estuvo fuera llegó un libro, se abre ese; si solo fueron unos minutos, no se le quita lo que estaba leyendo y el globito se queda. Si no había página, se pide.
  falta.current = sinPagina;
  useEffect(() => { const s = AppState.addEventListener('change', (e) => { if (e === 'background') fueraDesde.current = Date.now(); if (e !== 'active') return; afirma(); if (falta.current) { fueraDesde.current = 0; otraVez(); } else if (fueraDesde.current) { if (Date.now() - fueraDesde.current > 60000) cobra();
    const h = (Date.now() - fueraDesde.current) / 36e5 + hace.current, deCero = () => { if (h >= HORAS_FUERA) web.current?.injectJavaScript("location.href = /^\\/kids/.test(location.pathname) ? '/kids/' : '/'; true;"); }; fueraDesde.current = 0; hace.current = 0;
    if (h * 60 < MINUTOS_FUERA) return; const desde = Date.now(); setTimeout(() => { aTiempo(elQueEspera(), 5000, '').then((u) => { if (abrio.current > desde - 3000) return; anota('regresó:', u ? 'el que esperaba' : 'de cero'); if (u) { yaLoVio(); abre(u); } else deCero(); }); }, 250);   // lo que tocó, si tocó algo, llega primero. Un teléfono ocupado tarda en decir qué avisos tiene
  } }); return () => s.remove(); }, [otraVez, afirma, abre, cobra]);
  // No había página y volvió el internet, o la persona regresó a la app: se pide otra vez, una sola. Con red pero sin respuesta no se insiste: se dice, y el botón queda a la mano.
  useEffect(() => { let habia = null; return NetInfo.addEventListener((r) => { const hay = !!r.isConnected; ponHayRed(hay); if (hay && habia === false && falta.current) otraVez(); habia = hay; }); }, [otraVez]);
  // El teclado de Android se encima en la página: la página se hace más corta y el campo se queda a la vista. Si el teléfono ya la acortó, no se acorta dos veces. En iPhone lo hace solo.
  useEffect(() => { if (!ANDROID) return undefined; const a = Keyboard.addListener('keyboardDidShow', (e) => ponTeclado(e.endCoordinates.height)), b = Keyboard.addListener('keyboardDidHide', () => ponTeclado(0)); return () => { a.remove(); b.remove(); }; }, []);
  const tapa = teclado ? Math.max(0, teclado + margen.bottom - Math.max(0, entero.current - alto)) : 0;
  const orillas = useMemo(() => (ANDROID ? { top: margen.top, right: margen.right, bottom: teclado ? 0 : margen.bottom, left: margen.left } : null), [margen.top, margen.right, margen.bottom, margen.left, teclado]);
  useEffect(() => { if (orillas) web.current?.injectJavaScript(`window.__trigguiOrillas && __trigguiOrillas(${JSON.stringify(orillas)}); true;`); }, [orillas, lista]);
  // El botón de regresar de Android: primero la página cierra lo que tenga abierto (la tarjeta, el libro, tu librero); si no hay nada que cerrar, la página de antes; si tampoco, se sale.
  useEffect(() => { if (!ANDROID) return undefined; const s = BackHandler.addEventListener('hardwareBackPress', () => { if (!web.current || sinPagina) return false; web.current.injectJavaScript(`(function () { var ya = false; try { ya = !!(window.TrigguiApp && TrigguiApp.atras && TrigguiApp.atras()); } catch (e) {} if (!ya) window.ReactNativeWebView.postMessage('{"t":"sal"}'); })(); true;`); return true; }); return () => s.remove(); }, [sinPagina]);
  useEffect(() => { if (!PRUEBA || ANDROID) return undefined; let vivo = true; (async () => { while (vivo) { try { const o = await (await fetch(MESA + '/orden')).json(); if (o && o.js) web.current?.injectJavaScript(pregunta(o)); } catch { await new Promise((ok) => setTimeout(ok, 900)); } } })(); return () => { vivo = false; }; }, []);
  useEffect(() => { if (ANDROID) NavigationBar.setButtonStyleAsync(borde.letra === 'light' ? 'light' : 'dark').catch(nada); }, [borde.letra]);

  const oye = useCallback(async (e) => {
    if (!/^https:\/\/([a-z]+\.)?triggui\.com\//.test((e.nativeEvent.url || '') + '/')) return;
    const x = mensaje(e.nativeEvent.data); if (!x) return; if (x.t === 'dice') { if (PRUEBA) fetch(MESA + '/dice', { method: 'POST', body: JSON.stringify(x) }).catch(nada); return; } if (PRUEBA && x.t === 'hace') { if (x.tienda) abreLaDePrueba(); else hace.current = Number(x.h) || 0; return; } anota('dijo', String(e.nativeEvent.data).slice(0, 160));
    afirma();
    if (x.t === 'lista') { if (!lista && !va.current) va.current = destino(x.raya); ponLista(true); ponSinPagina(false); cobra(); }
    else if (x.t === 'tienda') cobra();
    else if (x.t === 'compra') cobra(compra());
    else if (x.t === 'restaura') cobra(restaura());
    else if (x.t === 'administra') administra().catch(nada);
    else if (x.t === 'firma') suFirma().then((f) => dile({ firma: f })).catch(nada);
    else if (x.t === 'colores') { const c = coloresDe(x.c); if (c) guarda({ raya: c }); }
    else if (x.t === 'sal') { if (atras.current) web.current?.goBack(); else BackHandler.exitApp(); }
    else if (x.t === 'orilla') { const o = orilla(x.c); if (o) ponBorde(o); }
    else if (x.t === 'toque' && x.n) siente(x.n);
    else if (x.t === 'toque') { const f = fuerza(x.ms); if (f === 'hoja') Haptics.selectionAsync().catch(nada); else if (f) Haptics.impactAsync(f === 'suave' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(nada); }
    else if (x.t === 'manda') { if (x.texto) Share.share({ message: String(x.texto).slice(0, 2000) }).catch(nada); }
    else if (x.t === 'resena') { if (await StoreReview.hasAction().catch(() => false)) StoreReview.requestReview().catch(nada); }
    else if (x.t === 'calla') programa([], x.k ? 'kids' : 'grandes').catch(nada);
    else if (x.t === 'lamina') guardaLamina(x.n, x.i);
    else if (x.t === 'laminas') { for (const casa of ['grandes', 'kids']) if (ultimos[casa]) await programa(ultimos[casa], casa, ultimos.ensayo).then((f) => anota(casa, 'con láminas; faltan', f.length)).catch(nada); }
    else if (PRUEBA && x.t === 'ensaya') { ultimos.ensayo = true; programa(x.l, x.k ? 'kids' : 'grandes', true).then((f) => { anota('ensayo puesto; faltan', f.length); if (f.length) dile({ faltan: f }); }).catch((e) => anota('ensayo', String(e))); }
    else if (x.t === 'lunes' || x.t === 'avisame') {
      try { await canal(); if (x.t === 'avisame' && (await permiso()) === 'falta') await puedeSonar(); const p = await permiso(); if (p === 'si' && !ANDROID) await puedeSonar().catch(nada); const faltan = p === 'si' ? await programa(x.l, x.k ? 'kids' : 'grandes') : []; if (x.t === 'avisame' || faltan.length) dile({ ...(x.t === 'avisame' ? { permiso: p } : {}), ...(faltan.length ? { faltan } : {}) }); } catch (e) { anota('los avisos', String(e)); if (x.t === 'avisame') dile({ permiso: 'falta' }); }
    }
  }, [dile, afirma, lista, cobra]);

  const sale = useCallback((r) => {
    const va = adonde(r.url, r.isTopFrame !== false); anota('va a', va, String(r.url).slice(0, 160)); if (va === 'aqui') return true;
    // Si una librería se quedó atorada sin verse, el componente contesta «locked» y no abre otra: entonces sale por el navegador del teléfono. Un doble toque no cuenta
    const otra = Date.now() - tienda.current < 2500; if (va === 'navegador') tienda.current = Date.now();
    if (va === 'navegador') WebBrowser.openBrowserAsync(r.url, { toolbarColor: '#0B0F1A', controlsColor: ANDROID ? '#0B0F1A' : '#FFFFFF', dismissButtonStyle: 'close', enableBarCollapsing: true, createTask: false }).then((x) => { if (x?.type === 'locked' && !otra) return Linking.openURL(r.url); return 0; }).catch(() => Linking.openURL(r.url).catch(nada));
    else if (va === 'telefono') Linking.openURL(r.url).catch(nada);
    return false;
  }, []);

  // Lo que el componente enseña mientras carga o si falla: de fábrica es una pantalla blanca con una ruedita. Aquí, el color de la página; lo demás lo dicen la presentación y el letrero.
  const vacio = useCallback(() => <View style={[StyleSheet.absoluteFill, { backgroundColor: borde.color }]} />, [borde.color]);
  const antes = useMemo(() => (inicio ? SIN_CONTAR + antesDeCargar(inicio.permiso, orillas) : ''), [inicio, orillas]);
  return (
    <View testID="todo" style={[s.todo, { backgroundColor: borde.color }]} onLayout={(e) => { const h = e.nativeEvent.layout.height; if (!teclado) entero.current = h; ponAlto(h); }}>
      <StatusBar style={borde.letra} animated />
      {inicio ? (
        <View testID="caja" style={[s.todo, llena ? { paddingBottom: tapa } : { paddingTop: margen.top, paddingBottom: tapa || margen.bottom, paddingLeft: margen.left, paddingRight: margen.right }]}>
          <WebView
            ref={web} source={{ uri: inicio.url }} style={[s.todo, { backgroundColor: borde.color }]} containerStyle={{ backgroundColor: borde.color }}
            originWhitelist={['*']} onShouldStartLoadWithRequest={sale} setSupportMultipleWindows={false} limitsNavigationsToAppBoundDomains
            renderLoading={vacio} renderError={vacio} injectedJavaScriptBeforeContentLoaded={antes} injectedJavaScript={YA_CARGO} onMessage={oye}
            onNavigationStateChange={(n) => { atras.current = n.canGoBack && !/^https:\/\/app\.triggui\.com\/(kids\/)?([?#]|$)/.test(n.url || ''); ponLlena(deOrillaAOrilla(n.url)); }}
            onLoad={() => ponLlego(true)} onError={(e) => { anota('no abrió', e.nativeEvent.code, String(e.nativeEvent.description)); if (e.nativeEvent.code !== -999) { ponSinPagina(true); } }} onContentProcessDidTerminate={otraVez} onRenderProcessGone={otraVez}
            javaScriptEnabled domStorageEnabled cacheEnabled sharedCookiesEnabled thirdPartyCookiesEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} allowsFullscreenVideo
            contentInsetAdjustmentBehavior="never" hideKeyboardAccessoryView allowsBackForwardNavigationGestures bounces={false} overScrollMode="never" decelerationRate="normal" scalesPageToFit setBuiltInZoomControls setDisplayZoomControls={false} textZoom={100} webviewDebuggingEnabled={__DEV__ || PRUEBA} androidLayerType="hardware"
          />
        </View>
      ) : null}
      {sinPagina ? <SinInternet otraVez={otraVez} hayRed={hayRed} /> : null}
      <Presentacion key={vuelta} lista={lista || sinPagina} va={va} colores={colores.current} dile={dile} />
    </View>
  );
}

/** El nombre, en el mismo lugar y del mismo tamaño que en la presentación del teléfono, que se quita en cuanto esta ya está pintada: nadie nota el cambio. Debajo, su subrayado: se dibuja desde el centro en 618 milésimas y se queda quieto
 *  382. Un segundo justo, en proporción áurea: lo que hace falta para verlo, y mientras la página carga. Lleva los cuatro colores del último libro que se abrió.
 *  Cuando la página está lista, el subrayado viaja hasta donde ella diga (`va`): la palabra de la pregunta, o la línea de la que nace el primer libro. Allá la página lo recibe (llegaLaRaya y naceYa, en scripts/libro/libro.js). Si no hay a dónde,
 *  se va con lo demás. Si la página tarda, por la raya va pasando una luz. Quien pidió menos movimiento en su teléfono no lo ve viajar. */
const DIBUJA = 618, REPOSA = 382, VIAJA = 560, LARGO = 150, GRUESO = 2, BAJO = 30;
const Presentacion = memo(function Presentacion({ lista, va, colores, dile }) {
  const v = useRef(null); if (!v.current) v.current = { raya: new Animated.Value(0), luz: new Animated.Value(0), viaje: new Animated.Value(0), nombre: new Animated.Value(1), velo: new Animated.Value(1), queda: new Animated.Value(1) };
  const { raya, luz, viaje, nombre, velo, queda } = v.current, [caja, ponCaja] = useState(null), [vista, ponVista] = useState(false), [fuera, ponFuera] = useState(false), ya = useRef(false), quieto = useRef(false), sale = useRef(0), [suyo, ponSuyo] = useState(NOMBRE.suyo);   // suyo: el nombre que se ve es el del iPhone
  const corre = (x, toValue, duration, easing, delay = 0) => Animated.timing(x, { toValue, duration, easing, delay, useNativeDriver: true });
  // En el iPhone, el nombre es el de su pantalla de arranque, y se queda: solo se le quita el fondo, y debajo ya está el subrayado. En Android, la pantalla de arranque se quita cuando la nuestra ya está pintada, y lo avisa su imagen.
  // Antes, en los dos, a los 500 milésimas se quitaba pasara lo que pasara: en iOS 26 se asomaba un destello blanco (2 de enero de 2027).
  const empieza = useCallback((e) => {
    if (ya.current) return; ya.current = true; anota('la presentación empieza', e ? 'ya está pintada' : 'sin que nadie avisara');
    const dibuja = () => corre(raya, 1, DIBUJA, Easing.bezier(0.3, 0, 0.1, 1), 120).start(() => setTimeout(() => ponVista(true), REPOSA)), quita = () => { SplashScreen.hideAsync().catch(nada); dibuja(); };
    requestAnimationFrame(() => { if (!suyo) quita(); else aTiempo(Arranque.destapa(), 900, false).then((si) => { anota('el nombre del iPhone', si ? 'se queda' : 'ya no está'); if (si) dibuja(); else { NOMBRE.suyo = false; ponSuyo(false); quita(); } }); });
  }, [raya]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then((x) => { quieto.current = !!x; }).catch(nada); const t = setTimeout(empieza, 3000); return () => clearTimeout(t); }, [empieza]);
  useEffect(() => { if (!vista || lista) return undefined; const a = Animated.loop(Animated.sequence([corre(luz, 1, 1100, Easing.bezier(0.65, 0, 0.35, 1)), Animated.delay(420)])); a.start(); return () => { a.stop(); luz.setValue(0); }; }, [vista, lista, luz]);
  const d = vista && lista && caja && !quieto.current ? va.current : null;
  useEffect(() => {
    if (!vista || !lista || !caja || sale.current) return; const a = va.current, fin = () => { clearTimeout(sale.current); if (suyo) { NOMBRE.suyo = false; SplashScreen.hideAsync().catch(nada); } ponFuera(true); };
    sale.current = setTimeout(fin, VIAJA + 700);   // pase lo que pase con la animación, la presentación nunca se queda encima
    anota('la presentación se va', d ? 'y el subrayado viaja' : 'sin viaje', a || '', caja); if (a) dile({ raya: d ? VIAJA : 0 });
    if (suyo) Arranque.despide(d ? 240 : 300).catch(nada);
    if (!d) { Animated.parallel([corre(velo, 0, 300, Easing.out(Easing.cubic)), corre(queda, 0, 220, Easing.out(Easing.quad))]).start(fin); return; }
    Animated.parallel([corre(nombre, 0, 240, Easing.out(Easing.quad)), corre(viaje, 1, VIAJA, Easing.bezier(0.62, 0.04, 0.2, 1)), corre(velo, 0, 340, Easing.inOut(Easing.quad), 160)]).start(() => { siente('raya'); corre(queda, 0, 170, Easing.in(Easing.quad), 90).start(fin); });
  }, [vista, lista, caja]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(sale.current), []);
  if (fuera) return null;
  const de = (a, b) => viaje.interpolate({ inputRange: [0, 1], outputRange: [a, b] }), m = caja || { w: 0, h: 0 }, mueve = d ? [{ translateX: de(0, d.x + d.w / 2 - m.w / 2) }, { translateY: de(0, d.y - m.h / 2 - BAJO) }, { scaleX: Animated.multiply(raya, de(1, d.w / LARGO)) }, { scaleY: de(1, d.nace ? 1.25 : 0.5) }] : [{ scaleX: raya }];
  const c = d && d.c ? d.c : '';
  return (
    <View testID="presentacion" style={StyleSheet.absoluteFill} pointerEvents={lista && vista ? 'none' : 'auto'} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; ponCaja({ w, h }); if (suyo) empieza(e); }}>
      <Animated.View style={[StyleSheet.absoluteFill, s.centro, { backgroundColor: NOCHE, opacity: velo }]}>
        {suyo ? null : <Animated.Image source={require('./assets/presentacion.png')} style={[s.nombre, { opacity: nombre }]} fadeDuration={0} onLoadEnd={empieza} />}
      </Animated.View>
      <Animated.View testID="raya" style={[s.raya, { opacity: queda, transform: mueve }]}>
        <Animated.View style={[StyleSheet.absoluteFill, c ? { opacity: de(1, 0) } : null]}><LinearGradient colors={[colores[0] + '00', ...colores, colores[3] + '00']} locations={[0, 0.14, 0.38, 0.62, 0.86, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.todo} /></Animated.View>
        {c ? <Animated.View style={[StyleSheet.absoluteFill, { opacity: de(0, 1) }]}><LinearGradient colors={[c + '00', c, c + '00']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.todo} /></Animated.View> : null}
        <Animated.View style={[s.luz, { opacity: luz.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateX: luz.interpolate({ inputRange: [0, 1], outputRange: [-s.luz.width, LARGO] }) }] }]}><LinearGradient colors={['#FFFFFF00', '#FFFFFF', '#FFFFFF00']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.todo} /></Animated.View>
      </Animated.View>
    </View>
  );
});

/** Solo la primera vez, si no hay internet: después, la página abre de lo guardado. Si sí hay y no contestó, se dice así. */
function SinInternet({ otraVez, hayRed }) {
  const en = ingles(), dice = hayRed ? (en ? 'It did not open this time. Try again in a moment.' : 'Esta vez no abrió. Inténtalo otra vez en un momento.') : en ? 'To open it the first time, Triggui needs internet. After that, it opens without it.' : 'Para abrirla la primera vez, Triggui necesita internet. Después, abre también sin él.';
  return (
    <View style={[StyleSheet.absoluteFill, s.centro, { backgroundColor: NOCHE }]}>
      <Image source={require('./assets/presentacion.png')} style={s.nombre} fadeDuration={0} accessibilityLabel="Triggui" />
      <Text style={s.dice}>{dice}</Text>
      <Pressable onPress={otraVez} accessibilityRole="button" style={({ pressed }) => [s.boton, pressed && { transform: [{ scale: 0.98 }] }]}><Text style={s.deBoton}>{en ? 'Try again' : 'Intentar otra vez'}</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  todo: { flex: 1 }, centro: { alignItems: 'center', justifyContent: 'center' },
  nombre: { width: 150, height: 150 * (259 / 920), resizeMode: 'contain' },
  raya: { position: 'absolute', left: '50%', top: '50%', width: LARGO, height: GRUESO, marginLeft: -LARGO / 2, marginTop: BAJO - GRUESO / 2, overflow: 'hidden' }, luz: { position: 'absolute', top: 0, left: 0, width: 62, height: GRUESO },
  dice: { marginTop: 34, maxWidth: 300, color: 'rgba(245,240,232,0.86)', fontFamily: 'PlusJakartaSans-Medium', fontSize: 17, lineHeight: 25, textAlign: 'center' },
  boton: { marginTop: 28, minHeight: 50, paddingHorizontal: 28, borderRadius: 25, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }, deBoton: { color: '#0B0B0D', fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 16 },
});
