// El aviso de «tu computadora, lista a tal hora» (apps-script/Triggui Computadora.js), con el correo, el reloj y la lista de mentiras. Corre sin red: node scripts/test-computadora.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const codigo = fs.readFileSync(new URL('../apps-script/Triggui Computadora.js', import.meta.url), 'utf8');
let n = 0, mal = 0; const prueba = (nombre, f) => { n++; try { f(); console.log('ok   ' + nombre); } catch (e) { mal++; console.log('MAL  ' + nombre + '\n     ' + String(e.message).split('\n').slice(0, 8).join('\n     ')); } };
const LISTA = { version: 1, dias: { '2027-01-03': [{ hora: '14:00', dura: 10, que: 'El libro de hoy.' }], '2027-01-04': [{ hora: '8:46', dura: 20, que: 'Uno.' }, { hora: '14:00', dura: 30, que: 'El libro de hoy en tus redes. Y dos cosas más.' }], '2027-01-20': [{ hora: '14:00', dura: 22, que: 'Otra.' }] } };
function mundo(o = {}) {
  const P = { COMPUTADORA_URL: 'https://lista', ...o.props }, correos = [], pedidos = [], puestos = [...(o.puestos || [])]; let cuota = o.cuota ?? 50;
  const c = vm.createContext({ Logger: { log() {} }, DIAG_EMAIL: 'el@correo', REMITENTE_DISPLAY_NAME: 'Triggui', Session: { getScriptTimeZone: () => 'America/Mexico_City' },
    Utilities: { formatDate: (d, z, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value])); return f === 'yyyy-MM-dd' ? `${p.year}-${p.month}-${p.day}` : `${Number(p.hour)}:${p.minute}`; } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => P[k] ?? null, setProperty: (k, v) => { P[k] = v; } }) },
    UrlFetchApp: { fetch: (u) => { pedidos.push(u); if (o.cae) throw new Error('se cayó'); return { getResponseCode: () => o.codigo ?? 200, getContentText: () => o.texto ?? JSON.stringify(o.lista ?? LISTA) }; } },
    MailApp: { getRemainingDailyQuota: () => cuota, sendEmail: (a, asunto, texto, x) => { if (o.falla) throw new Error('no salió'); cuota--; correos.push({ a, asunto, texto, html: x.htmlBody, name: x.name }); } },
    ScriptApp: { getProjectTriggers: () => puestos.map((f) => ({ getHandlerFunction: () => f, f })), deleteTrigger: (t) => puestos.splice(puestos.indexOf(t.f), 1), newTrigger: (f) => ({ timeBased: () => ({ everyMinutes: (m) => ({ create: () => { puestos.push(f + ' ' + m); } }) }) }) } });
  vm.runInContext(codigo, c); return { P, correos, pedidos, puestos, a: (iso) => vm.runInContext('avisaComputadora', c)(null, new Date(iso)), c };
}
const MX = (dia, hora) => `${dia}T${hora}:00-06:00`;
prueba('avisa una vez por rato, entre 26 y 40 minutos antes, sea cual sea el minuto en que caiga la vuelta', () => {
  for (let m0 = 0; m0 < 15; m0++) { const w = mundo(), salio = []; for (let t = m0; t < 1440; t += 15) { const k = w.a(MX('2027-01-04', `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)); if (/^avisado/.test(k)) salio.push(t); }
    assert.equal(salio.length, 2, `empezando en el minuto ${m0}`); [526, 840].forEach((h, i) => assert.ok(h - salio[i] >= 26 && h - salio[i] <= 40, `${h - salio[i]} minutos antes`)); assert.deepEqual(w.correos.map((c) => c.asunto), ['Tu computadora, lista a las 8:46', 'Tu computadora, lista a las 14:00']); assert.equal(w.pedidos.length, 1); }
});
prueba('el correo dice a qué hora, qué sale en renglones, cuánto toma y qué tiene que estar abierto', () => {
  const w = mundo(); w.a(MX('2027-01-04', '13:25')); const c = w.correos[0]; assert.equal(c.a, 'el@correo'); assert.equal(c.name, 'Triggui');
  assert.equal(c.texto, 'A las 14:00 sale esto desde tu Chrome:\n\n• El libro de hoy en tus redes.\n• Y dos cosas más.\n\nToma unos 30 minutos. Deja tu computadora prendida, con Chrome abierto y Claude conectado. Si a esa hora está apagada, no sale.'); assert.equal((c.html.match(/<li/g) || []).length, 2); assert.ok(!/[—–]|undefined/.test(c.texto + c.html));
});
prueba('un día sin nada no manda nada, y después de la hora tampoco', () => { const w = mundo(); for (const h of ['08:10', '13:25', '20:00']) assert.equal(w.a(MX('2027-01-05', h)), 'nada'); assert.equal(w.a(MX('2027-01-04', '14:00')), 'nada'); assert.equal(w.a(MX('2027-01-04', '14:10')), 'nada'); assert.equal(w.a(MX('2027-01-04', '13:19')), 'nada'); assert.equal(w.correos.length, 0); });
prueba('si la lista no contesta, avisa con lo guardado; y si pasan tres días, lo dice una vez al día', () => {
  const g = (dia) => ({ COMPUTADORA_DIAS: JSON.stringify({ dia, dias: { '2027-01-04': LISTA.dias['2027-01-04'] } }) });
  for (const o of [{ cae: true }, { codigo: 503 }, { texto: '<html>' }, { lista: { version: 2, dias: {} } }]) { const w = mundo({ ...o, props: g('2027-01-03') }); assert.equal(w.a(MX('2027-01-04', '13:30')), 'avisado 2027-01-04 14:00'); assert.equal(w.correos.length, 1); assert.equal(JSON.parse(w.P.COMPUTADORA_DIAS).dia, '2027-01-03'); }
  const w = mundo({ cae: true, props: g('2026-12-31') }); w.a(MX('2027-01-04', '05:00')); w.a(MX('2027-01-04', '05:15')); assert.equal(w.correos.length, 1); assert.match(w.correos[0].texto, /desde el 2026-12-31.*8:46 y 14:00/s); w.a(MX('2027-01-04', '13:30')); assert.equal(w.correos.length, 2); w.a(MX('2027-01-05', '05:00')); assert.equal(w.correos.length, 3);
  const v = mundo({ cae: true }); assert.equal(v.a(MX('2027-01-04', '13:30')), 'nada'); assert.equal(v.correos.length, 1); assert.doesNotMatch(v.correos[0].texto, /null|undefined/);
});
prueba('sin dirección no hace nada; sin cuota no marca; si el correo falla, no lo repite cada quince minutos', () => {
  const s = mundo({ props: { COMPUTADORA_URL: '' } }); assert.equal(s.a(MX('2027-01-04', '13:30')), 'sin lista'); assert.equal(s.pedidos.length, 0);
  const q = mundo({ cuota: 0 }); assert.equal(q.a(MX('2027-01-04', '13:30')), 'sin cuota'); assert.equal(q.P.COMPUTADORA_AVISADO, undefined);
  const f = mundo({ falla: true }); assert.throws(() => f.a(MX('2027-01-04', '13:30'))); assert.equal(f.a(MX('2027-01-04', '13:35')), 'ya');
});
prueba('lo que llega torcido no entra: ni fechas raras, ni horas que no existen, ni textos con código', () => {
  const w = mundo({ lista: { version: 1, dias: { 'ayer': [{ hora: '14:00', dura: 5, que: 'x.' }], '2027-01-04': [{ hora: '25:00', dura: 5, que: 'x.' }, { hora: '14:00', dura: 999, que: 'x.' }, null, { hora: '14:00', dura: 5, que: '<b>Uno</b> &\n dos.' }] } } });
  assert.equal(w.a(MX('2027-01-04', '13:30')), 'avisado 2027-01-04 14:00'); assert.ok(w.correos[0].html.includes('&lt;b&gt;Uno&lt;/b&gt; &amp; dos.')); assert.ok(w.correos[0].texto.includes('• <b>Uno</b> & dos.'));
});
prueba('guarda solo los días que siguen, y caben en una propiedad (9 KB)', () => { const dias = {}; for (let i = 0; i < 300; i++) dias[new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)] = [{ hora: '8:46', dura: 20, que: 'a'.repeat(400) }, { hora: '14:00', dura: 90, que: 'b'.repeat(400) }]; const w = mundo({ lista: { version: 1, dias } }); w.a(MX('2027-02-01', '05:00')); const g = JSON.parse(w.P.COMPUTADORA_DIAS); assert.equal(Object.keys(g.dias).length, 10); assert.equal(Object.keys(g.dias)[0], '2027-02-01'); assert.ok(w.P.COMPUTADORA_DIAS.length < 9000, w.P.COMPUTADORA_DIAS.length); });
prueba('se instala una sola vez y no toca los demás activadores', () => { const w = mundo({ puestos: ['avisoVispera', 'avisaComputadora'] }); vm.runInContext('instalarAvisoComputadora()', w.c); assert.deepEqual(w.puestos, ['avisoVispera', 'avisaComputadora 15']); vm.runInContext('quitarAvisoComputadora()', w.c); assert.deepEqual(w.puestos.filter((x) => x.startsWith('avisoVispera')), ['avisoVispera']); });
prueba('el programa no trae direcciones ni nombres de lo que sale', () => { assert.doesNotMatch(codigo, /https?:\/\/|linkedin|marts|pulse/i); });
console.log(`${n - mal} de ${n}`); process.exit(mal ? 1 : 0);
