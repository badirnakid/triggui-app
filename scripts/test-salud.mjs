// Lo que el cartero le cuenta al vigía de cada mañana (waSalud_, en apps-script/Triggui WhatsApp.js): fechas, horarios y los mensajes que Meta no tiene aprobados. Corre sin red: node scripts/test-salud.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const codigo = fs.readFileSync(new URL('../apps-script/Triggui WhatsApp.js', import.meta.url), 'utf8');
const mundo = ({ props = {}, codigoHttp = 200, paginas = [[]] } = {}) => {
  const P = { WA_TOKEN: 't', WA_WABA_ID: '77', ULTIMO_CORREO_DIA: '2026-12-31', WA_ULTIMO_LUNES: '2026-12-28', ...props }, pide = [];
  const c = vm.createContext({ Logger: { log() {} }, console, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => P[k] ?? null, setProperty() {} }) }, ScriptApp: { getProjectTriggers: () => ['waEnviarLunes', 'avisaComputadora'].map((f) => ({ getHandlerFunction: () => f })) },
    UrlFetchApp: { fetch: (u) => { const i = pide.push(u) - 1; return { getResponseCode: () => codigoHttp, getContentText: () => JSON.stringify({ data: paginas[i], paging: paginas[i + 1] ? { next: 'https://graph.facebook.com/sigue' } : {} }) }; } } });
  vm.runInContext(codigo, c); return { pide, dice: JSON.parse(JSON.stringify(vm.runInContext('waSalud_()', c))) };
};
const t = (name, status, language = 'es_MX') => ({ name, language, status }), BASE = { ok: true, correo: '2026-12-31', whatsapp: '2026-12-28', activadores: ['waEnviarLunes', 'avisaComputadora'] };
assert.deepEqual(mundo({ paginas: [[t('uno', 'APPROVED'), t('dos', 'PENDING')], [t('tres', 'PAUSED', 'en_US')]] }).dice, { ...BASE, plantillas: ['dos es_MX PENDING', 'tres en_US PAUSED'] });
assert.deepEqual(mundo({ paginas: [[t('uno', 'APPROVED')]] }).dice.plantillas, []);
assert.equal(mundo({ codigoHttp: 500 }).dice.plantillas, null);
const sin = mundo({ props: { WA_WABA_ID: '' } }); assert.equal(sin.dice.plantillas, null); assert.equal(sin.pide.length, 0); assert.equal(sin.dice.ok, true);
console.log('salud del cartero: 4 de 4');
