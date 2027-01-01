// Las cuentas del puente, sin teléfono: npm run prueba*.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const fuente = fs.readFileSync(new URL('../puente.js', import.meta.url), 'utf8'), { CASA, adentro, adonde, deOrillaAOrilla, esDeCasa, fuerza, losQueValen, mensaje, orilla } = await import('data:text/javascript;base64,' + Buffer.from(fuente).toString('base64'));
test('a dónde va cada liga', () => {
  for (const u of [CASA, CASA + '/', CASA + '/kids/?libro=matilda', 'https://triggui.com/privacy', 'about:blank', 'blob:https://app.triggui.com/x']) assert.equal(adonde(u), 'aqui', u);
  for (const u of ['https://www.buscalibre.com.mx/libro', 'http://www.gandhi.com.mx/x', 'https://app.triggui.com.otro.com/', 'https://otro.com/?u=https://app.triggui.com', 'https://app.triggui.com@otro.com/', 'http://app.triggui.com/']) assert.equal(adonde(u), 'navegador', u);
  for (const u of ['https://wa.me/?text=hola', 'https://api.whatsapp.com/send', 'https://apps.apple.com/mx/app/id1', 'https://music.apple.com/mx/album/1', 'mailto:info@trestme.com', 'tel:5500000000', 'whatsapp://send']) assert.equal(adonde(u), 'telefono', u);
  for (const u of ['javascript:alert(1)', 'file:///etc/hosts', '', null]) assert.equal(adonde(u), 'nada', String(u));
  assert.equal(adonde('https://tools.applemediaservices.com/x', false), 'aqui', 'lo de adentro de la página no se toca'); assert.ok(!esDeCasa('https://malo-triggui.com/'));
});
test('la liga que abre la app', () => {
  assert.equal(adentro('https://app.triggui.com/?libro=rafa&hoja=2'), 'https://app.triggui.com/?libro=rafa&hoja=2'); assert.equal(adentro('/kids/?de=aviso'), CASA + '/kids/?de=aviso'); assert.equal(adentro('triggui://?libro=rafa'), CASA + '/?libro=rafa'); assert.equal(adentro('triggui:///kids/'), CASA + '/kids/');
  for (const u of ['https://otro.com/', '//otro.com/', 'https://app.triggui.com.otro.com/', 'javascript:1', undefined, null, '']) assert.equal(adentro(u), '', String(u));
});
test('lo que dice la página', () => { assert.deepEqual(mensaje('FIRST_PAINT'), { t: 'lista' }); assert.deepEqual(mensaje('{"t":"toque","ms":6}'), { t: 'toque', ms: 6 }); for (const x of ['hola', '{"a":1}', '[]', 'null', '5', undefined]) assert.equal(mensaje(x), null, String(x)); });
test('qué tan fuerte se siente', () => { assert.deepEqual([6, 9, 12, 15, 21, 22, 40, [30, 10], 0, 'x', undefined].map(fuerza), ['hoja', 'hoja', 'suave', 'suave', 'suave', 'firme', 'firme', 'firme', '', '', '']); });
test('qué va de orilla a orilla', () => { for (const u of [CASA, CASA + '/', CASA + '/?libro=rafa&hoja=1', CASA + '/kids/', CASA + '/kids/?lang=en', CASA + '/kids', CASA + '/espiral/', CASA + '/mi/?x=1', CASA + '/#a', '', undefined, 'about:blank']) assert.equal(deOrillaAOrilla(u), true, String(u));
  for (const u of ['https://triggui.com/', 'https://www.triggui.com/planes', CASA + '/t/rafa/', CASA + '/kids/t/matilda/', CASA + '/caja', 'https://app.triggui.com.otro.com/', 'https://otro.com/']) assert.equal(deOrillaAOrilla(u), false, u); });
test('el color de la orilla', () => { assert.deepEqual(orilla('#050507'), { color: '#050507', letra: 'light' }); assert.deepEqual(orilla('#FFFFFF'), { color: '#ffffff', letra: 'dark' }); assert.deepEqual(orilla('#cdb'), { color: '#ccddbb', letra: 'dark' }); assert.equal(orilla('#1F12B0').letra, 'light'); for (const x of ['red', 'rgb(0,0,0)', '', null, '#12']) assert.equal(orilla(x), null, String(x)); });
test('los avisos del lunes', () => {
  const ya = new Date(2027, 0, 1, 10).getTime(), lunes = (n, h = 8) => new Date(2027, 0, 4 + 7 * n, h).getTime(), x = (d, o = {}) => ({ t: 'Te abrí un libro.', x: 'Un rey mandó poner una roca enorme a la mitad de la calle.', u: '/?libro=rafa&hoja=1&de=aviso', d, ...o });
  const l = losQueValen([...Array(10)].map((_, i) => x(lunes(9 - i))), ya); assert.equal(l.length, 8); assert.equal(l[0].d, lunes(0)); assert.ok(l.every((a) => a.u.startsWith(CASA + '/?libro=')));
  assert.equal(losQueValen([x(ya - 1), x(lunes(0, 3)), x(lunes(0, 23)), x(lunes(60)), x(lunes(0), { u: 'https://otro.com/' }), x(lunes(0), { x: '' }), x('mañana'), null, 5], ya).length, 0, 'ni los que ya pasaron, ni de madrugada, ni a otro lado, ni vacíos'); assert.deepEqual(losQueValen(undefined), []);
});
test('la configuración', () => {
  const e = JSON.parse(fs.readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo, p = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')), de = (n) => e.plugins.find((x) => (Array.isArray(x) ? x[0] : x) === n), A = de('expo-build-properties')[1].android;
  assert.equal(e.version, p.version); assert.ok(A.targetSdkVersion >= 36 && A.enableMinifyInReleaseBuilds && A.enableShrinkResourcesInReleaseBuilds && /expo\.modules\.notifications/.test(A.extraProguardRules)); assert.deepEqual(e.ios.infoPlist.CFBundleLocalizations, ['es', 'en']); assert.deepEqual(e.ios.infoPlist.WKAppBoundDomains, ['app.triggui.com', 'triggui.com']);
  const o = e.plugins.map((x) => (Array.isArray(x) ? x[0] : x)); assert.ok(o.indexOf('./plugins/sinAvisosDeServidor.js') < o.indexOf('expo-notifications'), 'el que quita el permiso de servidor va antes'); assert.deepEqual(e.android.intentFilters[0].data.map((d) => d.path), ['/', '/kids', '/kids/']); for (const f of ['presentacion.png', 'aviso.png', 'icono-un-color.png', 'adaptive-icon-1024.png']) assert.ok(fs.existsSync(new URL('../assets/' + f, import.meta.url)), f);
});
