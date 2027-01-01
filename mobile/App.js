// TRIGGUI, la app de iPhone y Android · versión 1.1 (C1141, 1 de enero de 2027)
//
// La app es la página app.triggui.com, con lo que una página sola no puede:
//   · Abre de inmediato. La presentación es el nombre en blanco sobre negro y se quita en cuanto la página está lista; antes duraba dos segundos siempre. Si la red tarda, pasa una línea de luz.
//   · Abre sin internet, también en iPhone (WKAppBoundDomains prende ahí el mismo guardián de la web, public/sw.js).
//   · Se siente: pasar una hoja, abrir un libro y guardarlo.
//   · El aviso del lunes, solo si la persona lo pide: la primera página de un libro. Se asoma, prende la pantalla y se queda a la vista hasta que lo abran; no hace ruido. Lo programa el teléfono; no pasa por ningún servidor ni sale ningún dato.
//   · Una librería se abre en el navegador que sale encima, con su botón para regresar: Triggui se queda donde estaba.
//   · Va de orilla a orilla: el cuarto, el color y las hojas siguen detrás de la hora y de la raya de abajo, y nada de lo que se toca queda ahí. La hora se lee clara u oscura según lo que haya atrás.
// Las cuentas viven en puente.js y se prueban con node --test. Lo que se ve y lo que se dice vive en la web: cambiarlo no pide otra versión.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, BackHandler, Easing, Image, Keyboard, Linking, Platform, Pressable, Share, StatusBar as Hora, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { LinearGradient } from 'expo-linear-gradient';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import * as NavigationBar from 'expo-navigation-bar';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import * as StoreReview from 'expo-store-review';
import * as WebBrowser from 'expo-web-browser';
import { CASA, adentro, adonde, deOrillaAOrilla, fuerza, losQueValen, mensaje, orilla } from './puente';
import { version } from './package.json';

const NOCHE = '#050507', ANDROID = Platform.OS === 'android', HORAS_FUERA = 6;
const nada = () => {};

// Solo importa si hay red; no se le pregunta a nadie más si de verdad hay internet (de fábrica, le pregunta a Google).
NetInfo.configure({ reachabilityShouldRun: () => false });
SplashScreen.preventAutoHideAsync().catch(nada);
SplashScreen.setOptions({ fade: true, duration: 260 });
// Con la app abierta no interrumpe: se queda en la lista de avisos.
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

const ingles = () => { try { return !/^es/i.test(Intl.DateTimeFormat().resolvedOptions().locale || 'es'); } catch { return false; } };
const permiso = async () => { const p = await Notifications.getPermissionsAsync(); return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ? 'si' : p.status === 'denied' && !p.canAskAgain ? 'no' : 'falta'; };
const deUnAviso = (r) => adentro(r?.notification?.request?.content?.data?.u);
const aTiempo = (promesa, ms, si) => Promise.race([promesa.catch(() => si), new Promise((ok) => setTimeout(ok, ms, si))]);

/** Android pide que el canal exista antes de preguntar; su nombre sale en los ajustes del teléfono. Se asoma y se queda a la vista, sin ruido: HIGH con el sonido y la vibración apagados; en iPhone, «active» sin sonido. */
const canal = async () => { if (ANDROID) await Notifications.setNotificationChannelAsync('lunes', { name: ingles() ? 'Your Monday book' : 'Tu libro del lunes', importance: Notifications.AndroidImportance.HIGH, sound: null, enableVibrate: false, lightColor: '#FFFFFF' }); };
/** Deja programados estos avisos, y ninguno más. */
async function programa(lista) {
  const van = losQueValen(lista); await canal(); await Notifications.cancelAllScheduledNotificationsAsync();
  for (const a of van) await Notifications.scheduleNotificationAsync({ content: { title: a.t, body: a.x, data: { u: a.u }, sound: false, interruptionLevel: 'active' }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(a.d), channelId: 'lunes' } });
  return van.length;
}

/** Lo que la página encuentra puesto antes de empezar: qué app es, el toque que se siente, mandar y el color de la orilla. */
const antesDeCargar = (suPermiso, orillas) => `(function () {
  if (!/(^|\\.)triggui\\.com$/.test(location.hostname) || window.top !== window) return;
  var di = function (x) { try { window.ReactNativeWebView.postMessage(JSON.stringify(x)); } catch (e) {} };
  window.__trigguiApp = ${JSON.stringify({ v: version, so: Platform.OS, permiso: suPermiso })};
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
// La señal de siempre, por si la página no alcanzó a dar la suya.
const YA_CARGO = `(function () { requestAnimationFrame(function () { try { window.ReactNativeWebView.postMessage('FIRST_PAINT'); } catch (e) {} }); })(); true;`;

export default function App() { return <SafeAreaProvider><Triggui /></SafeAreaProvider>; }

function Triggui() {
  const margen = useSafeAreaInsets(), web = useRef(null), atras = useRef(false), fueraDesde = useRef(0), hace = useRef(0), falta = useRef(false);
  const [inicio, ponInicio] = useState(null);                       // { url, permiso }: con qué abre
  const [lista, ponLista] = useState(false), [sinPagina, ponSinPagina] = useState(false), [vuelta, ponVuelta] = useState(0), [hayRed, ponHayRed] = useState(true), [borde, ponBorde] = useState({ color: NOCHE, letra: 'light' }), [llena, ponLlena] = useState(true), [teclado, ponTeclado] = useState(0), [alto, ponAlto] = useState(0), entero = useRef(0);
  const dile = useCallback((x) => web.current?.injectJavaScript(`window.TrigguiApp && TrigguiApp.llega(${JSON.stringify(x)}); true;`), []);
  // Quien llega por una liga o por su aviso va a su libro, aunque lleve días fuera: en iPhone y en los Android de antes, el aviso llega antes de que la app se sienta abierta, y «empezar de nuevo» lo mandaba a la portada (1 de enero de 2027).
  const abre = useCallback((url) => { const u = adentro(url); anota('liga', String(url), '→', u || 'nada', web.current ? '' : 'sin página'); if (u) { fueraDesde.current = 0; falta.current = false; ponSinPagina(false); web.current?.injectJavaScript(`location.href = ${JSON.stringify(u)}; true;`); } }, []);

  /** Volver a pedir la página: mientras llega, otra vez la presentación. Nunca se ve una pantalla en blanco. */
  const otraVez = useCallback(() => { ponLista(false); ponVuelta((n) => n + 1); ponSinPagina(false); web.current?.reload(); }, []);

  // Con qué abre: la liga o el aviso que se tocó, o la portada. Si el teléfono tarda en contestar, la portada.
  useEffect(() => {
    let vivo = true;
    Promise.all([aTiempo(permiso(), 500, 'falta'), aTiempo(Linking.getInitialURL(), 500, ''), aTiempo(Promise.resolve().then(() => Notifications.getLastNotificationResponse()), 500, null)])
      .then(([p, liga, aviso]) => { if (!vivo) return; if (aviso) try { Notifications.clearLastNotificationResponse(); } catch { /* la próxima */ } ponInicio({ permiso: p, url: deUnAviso(aviso) || adentro(liga) || CASA + '/' }); });
    const a = Linking.addEventListener('url', (e) => abre(e.url)), b = Notifications.addNotificationResponseReceivedListener((r) => abre(deUnAviso(r)));
    return () => { vivo = false; a.remove(); b.remove(); };
  }, [abre]);

  // La presentación: la del teléfono se queda medio segundo como mucho; si la página todavía no está, sigue la línea de luz.
  useEffect(() => { if (!inicio) return; const t = setTimeout(() => SplashScreen.hideAsync().catch(nada), 520), fin = setTimeout(() => ponLista(true), 7000); return () => { clearTimeout(t); clearTimeout(fin); }; }, [inicio, vuelta]);
  useEffect(() => { if (lista || sinPagina) SplashScreen.hideAsync().catch(nada); }, [lista, sinPagina]);

  // El iPhone a veces regresa solo la letra de la hora a la de fábrica, blanca, y sobre algo claro no se lee (visto en el simulador: una portada, después de tocar 😍; Kids, después de tocar un color). Después de cada dedo, de cada cambio de color y al volver a la app, se le dice otra vez. Sobre lo oscuro, la de fábrica ya es la buena. En Android no pasa.
  const letra = useRef('light'), repite = useRef([]); letra.current = borde.letra;
  const afirma = useCallback(() => { if (ANDROID) return; repite.current.forEach(clearTimeout); repite.current = [180, 900, 2600].map((ms) => setTimeout(() => { if (letra.current === 'light') return; Hora.setBarStyle('light-content', false); Hora.setBarStyle('dark-content', false); }, ms)); }, []);
  useEffect(() => () => repite.current.forEach(clearTimeout), []);

  // Regresa después de varias horas: empieza de nuevo, con lo de hoy. Antes, sigue donde se quedó. Si no había página, se pide.
  falta.current = sinPagina;
  useEffect(() => { const s = AppState.addEventListener('change', (e) => { if (e === 'active') afirma(); if (e === 'background') fueraDesde.current = Date.now(); else if (e === 'active' && falta.current) { fueraDesde.current = 0; otraVez(); } else if (e === 'active' && fueraDesde.current) { const h = (Date.now() - fueraDesde.current) / 36e5 + hace.current; fueraDesde.current = 0; hace.current = 0; if (h >= HORAS_FUERA) web.current?.injectJavaScript("location.href = /^\\/kids/.test(location.pathname) ? '/kids/' : '/'; true;"); } }); return () => s.remove(); }, [otraVez, afirma]);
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
    const x = mensaje(e.nativeEvent.data); if (!x) return; if (x.t === 'dice') { if (PRUEBA) fetch(MESA + '/dice', { method: 'POST', body: JSON.stringify(x) }).catch(nada); return; } if (PRUEBA && x.t === 'hace') { hace.current = Number(x.h) || 0; return; } anota('dijo', String(e.nativeEvent.data).slice(0, 160));
    afirma();
    if (x.t === 'lista') ponLista(true);
    else if (x.t === 'sal') { if (atras.current) web.current?.goBack(); else BackHandler.exitApp(); }
    else if (x.t === 'orilla') { const o = orilla(x.c); if (o) ponBorde(o); }
    else if (x.t === 'toque') { const f = fuerza(x.ms); if (f === 'hoja') Haptics.selectionAsync().catch(nada); else if (f) Haptics.impactAsync(f === 'suave' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(nada); }
    else if (x.t === 'manda') { if (x.texto) Share.share({ message: String(x.texto).slice(0, 2000) }).catch(nada); }
    else if (x.t === 'resena') { if (await StoreReview.hasAction().catch(() => false)) StoreReview.requestReview().catch(nada); }
    else if (x.t === 'calla') Notifications.cancelAllScheduledNotificationsAsync().catch(nada);
    else if (x.t === 'lunes' || x.t === 'avisame') {
      try { await canal(); if (x.t === 'avisame' && (await permiso()) === 'falta') await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: false, allowBadge: false } }); const p = await permiso(); if (p === 'si') await programa(x.l); if (x.t === 'avisame') dile({ permiso: p }); } catch { if (x.t === 'avisame') dile({ permiso: 'falta' }); }
    }
  }, [dile, afirma]);

  const sale = useCallback((r) => {
    const va = adonde(r.url, r.isTopFrame !== false); anota('va a', va, String(r.url).slice(0, 160)); if (va === 'aqui') return true;
    if (va === 'navegador') WebBrowser.openBrowserAsync(r.url, { toolbarColor: '#0B0F1A', controlsColor: ANDROID ? '#0B0F1A' : '#FFFFFF', dismissButtonStyle: 'close', enableBarCollapsing: true, createTask: false }).catch(() => Linking.openURL(r.url).catch(nada));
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
            onError={(e) => { anota('no abrió', e.nativeEvent.code, String(e.nativeEvent.description)); if (e.nativeEvent.code !== -999) { ponSinPagina(true); } }} onContentProcessDidTerminate={otraVez} onRenderProcessGone={otraVez}
            javaScriptEnabled domStorageEnabled cacheEnabled sharedCookiesEnabled thirdPartyCookiesEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} allowsFullscreenVideo
            contentInsetAdjustmentBehavior="never" hideKeyboardAccessoryView allowsBackForwardNavigationGestures bounces={false} overScrollMode="never" decelerationRate="normal" scalesPageToFit setBuiltInZoomControls setDisplayZoomControls={false} textZoom={100} webviewDebuggingEnabled={__DEV__ || PRUEBA} androidLayerType="hardware"
          />
        </View>
      ) : null}
      {sinPagina ? <SinInternet otraVez={otraVez} hayRed={hayRed} /> : null}
      <Presentacion key={vuelta} lista={lista || sinPagina} />
    </View>
  );
}

/** El nombre, en el mismo lugar y del mismo tamaño que en la presentación del teléfono. Si la página tarda, debajo pasa una línea de luz. */
function Presentacion({ lista }) {
  const velo = useRef(new Animated.Value(1)).current, paso = useRef(new Animated.Value(0)).current, [fuera, ponFuera] = useState(false);
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.delay(260), Animated.timing(paso, { toValue: 1, duration: 1100, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: true }), Animated.timing(paso, { toValue: 0, duration: 0, useNativeDriver: true })])); const t = setTimeout(() => a.start(), 700); return () => { clearTimeout(t); a.stop(); }; }, [paso]);
  useEffect(() => { if (lista) Animated.timing(velo, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => ponFuera(true)); }, [lista, velo]);
  if (fuera) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.centro, { backgroundColor: NOCHE, opacity: velo }]} pointerEvents={lista ? 'none' : 'auto'} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={require('./assets/presentacion.png')} style={s.nombre} fadeDuration={0} />
      <View style={s.carril}><Animated.View style={[s.luz, { opacity: paso.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateX: paso.interpolate({ inputRange: [0, 1], outputRange: [-150, 150] }) }] }]}>
        <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.todo} /></Animated.View></View>
    </Animated.View>
  );
}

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
  carril: { position: 'absolute', top: '50%', marginTop: 44, width: 150, height: 2, overflow: 'hidden' }, luz: { width: 150, height: 2 },
  dice: { marginTop: 34, maxWidth: 300, color: 'rgba(245,240,232,0.86)', fontFamily: 'PlusJakartaSans-Medium', fontSize: 17, lineHeight: 25, textAlign: 'center' },
  boton: { marginTop: 28, minHeight: 50, paddingHorizontal: 28, borderRadius: 25, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }, deBoton: { color: '#0B0B0D', fontFamily: 'PlusJakartaSans-SemiBold', fontSize: 16 },
});
