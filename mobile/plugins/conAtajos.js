// Un toque y se abre un libro, desde afuera de la app (1 de enero de 2027). Los archivos de cada teléfono viven en nativo/; aquí se ponen en su lugar.
//   · En los dos: al dejar el dedo en el ícono, «Ábreme un libro», «Tu librero» y «Ábreles un cuento».
//   · Solo Android: «Ábreme un libro» en el panel que se jala de arriba (nativo/android/Losa.kt), y cada atajo se puede sacar a la pantalla de inicio. Y el aviso del lunes, con el libro adentro (nativo/android/Avisos.kt).
//   · Solo iPhone: Siri, la búsqueda y el botón de acción (nativo/ios/Atajos.swift). Lo del ícono lo oye modules/atajos.
// Ninguno pide permiso, y ninguno se ve si no se busca.
const { AndroidConfig, IOSConfig, withAndroidManifest, withDangerousMod, withInfoPlist, withMainActivity, withXcodeProject } = require('@expo/config-plugins');
const fs = require('fs'), path = require('path');

const nativo = (c, ...a) => path.join(c.modRequest.projectRoot, 'nativo', ...a);
const liga = (u, de) => `triggui:///${u}&utm_source=app&utm_medium=${de}&utm_campaign=atajo`;

/** Otra vez encima no estorba: cada cosa se pone una sola vez. */
const una = (lista, x) => [...(lista || []).filter((y) => y.$['android:name'] !== x.$['android:name']), x];

function enAndroid(config) {
  config = withDangerousMod(config, ['android', (c) => {
    const app = path.join(c.modRequest.platformProjectRoot, 'app', 'src', 'main'), paquete = path.join(app, 'java', ...c.android.package.split('.'));
    fs.cpSync(nativo(c, 'android', 'res'), path.join(app, 'res'), { recursive: true }); fs.mkdirSync(paquete, { recursive: true }); for (const f of ['Losa.kt', 'Avisos.kt']) fs.copyFileSync(nativo(c, 'android', f), path.join(paquete, f));
    return c;
  }]);
  // La presentación del teléfono no se quita sola: se queda hasta que App.js la despida. App.js también lo pide, pero su aviso se forma detrás de los de otras bibliotecas, y a veces llegaba tarde (2 de enero de 2027)
  config = withMainActivity(config, (c) => {
    // La biblioteca de la presentación solo pone su import si no lo encuentra: aquí va el import y el nombre corto, y así queda bien pase quien pase primero
    const trae = 'import expo.modules.splashscreen.SplashScreenManager', pon = 'SplashScreenManager.preventAutoHideCalled = true'; let s = c.modResults.contents;
    if (!/^package .*$/m.test(s) || !/\n *super\.onCreate\(/.test(s)) throw new Error('conAtajos: no encontré dónde avisar que la presentación no se quite sola');
    if (!s.includes(trae)) s = s.replace(/^package .*$/m, `$&\n${trae}`);
    if (!s.includes(pon)) s = s.replace(/\n( *)super\.onCreate\(/, `\n$1${pon}\n$1super.onCreate(`);
    c.modResults.contents = s; return c;
  });
  return withAndroidManifest(config, (c) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults), pantalla = AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults);
    pantalla['meta-data'] = una(pantalla['meta-data'], { $: { 'android:name': 'android.app.shortcuts', 'android:resource': '@xml/atajos' } });
    app.service = una(app.service, { $: { 'android:name': '.Losa', 'android:exported': 'true', 'android:label': '@string/atajo_libro', 'android:icon': '@drawable/losa', 'android:permission': 'android.permission.BIND_QUICK_SETTINGS_TILE' }, 'intent-filter': [{ action: [{ $: { 'android:name': 'android.service.quicksettings.action.QS_TILE' } }] }] });
    // Recibe los avisos antes que el de la biblioteca (ese tiene prioridad -1), para vestirlos
    app.receiver = una(app.receiver, { $: { 'android:name': '.Avisos', 'android:enabled': 'true', 'android:exported': 'false' }, 'intent-filter': [{ $: { 'android:priority': '1' }, action: [{ $: { 'android:name': 'expo.modules.notifications.NOTIFICATION_EVENT' } }] }] });
    return c;
  });
}

function enIphone(config) {
  config = withInfoPlist(config, (c) => {
    c.modResults.UIApplicationShortcutItems = [['libro', 'ATAJO_LIBRO', 'book', '?abre=uno'], ['librero', 'ATAJO_LIBRERO', 'books.vertical', '?ver=librero'], ['cuento', 'ATAJO_CUENTO', 'moon.stars', 'kids/?abre=uno']]
      .map(([tipo, nombre, dibujo, u]) => ({ UIApplicationShortcutItemType: tipo, UIApplicationShortcutItemTitle: nombre, UIApplicationShortcutItemIconSymbolName: dibujo, UIApplicationShortcutItemUserInfo: { u: liga(u, 'icono') } }));
    return c;
  });
  return withXcodeProject(config, (c) => {
    const nombre = IOSConfig.XcodeUtils.getProjectName(c.modRequest.projectRoot), raiz = path.join(c.modRequest.platformProjectRoot, nombre), { ensureGroupRecursively, addResourceFileToGroup, addBuildSourceFileToGroup } = IOSConfig.XcodeUtils;
    fs.copyFileSync(nativo(c, 'ios', 'Atajos.swift'), path.join(raiz, 'Atajos.swift'));
    if (!ensureGroupRecursively(c.modResults, nombre).children.some((x) => x.comment === 'Atajos.swift')) c.modResults = addBuildSourceFileToGroup({ filepath: `${nombre}/Atajos.swift`, groupName: nombre, project: c.modResults });
    for (const lengua of ['es', 'en']) for (const archivo of ['AppShortcuts.strings', 'Localizable.strings']) {
      const casa = path.join(raiz, 'Supporting', `${lengua}.lproj`), grupo = `${nombre}/Supporting/${lengua}.lproj`; fs.mkdirSync(casa, { recursive: true }); fs.copyFileSync(nativo(c, 'ios', `${lengua}.lproj`, archivo), path.join(casa, archivo));
      if (!ensureGroupRecursively(c.modResults, grupo).children.some((x) => x.comment === archivo)) c.modResults = addResourceFileToGroup({ filepath: `${lengua}.lproj/${archivo}`, groupName: grupo, project: c.modResults, isBuildFile: true, verbose: true });
    }
    return c;
  });
}

module.exports = (config) => enIphone(enAndroid(config));
