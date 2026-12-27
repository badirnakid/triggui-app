// La pregunta de la app va con la hora: «¿Cómo amaneciste?» y «How does this morning feel?» solo de mañana (de 4 a 12). Correr: node scripts/test-pregunta-y-hora.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); let n = 0; const ok = (c, m) => { n++; if (!c) { console.error('🔴 ' + m); process.exitCode = 1; } };
for (const f of ['public/index.html', 'public/kids/index.html']) {
  const s = fs.readFileSync(path.join(raiz, f), 'utf8'), a = s.indexOf('BarraMagica.QUESTIONS = {'), b = s.indexOf('BarraMagica.rotarPregunta = function'); ok(a > 0 && b > a, f + ': no encontré el banco de preguntas');
  for (const modo of ['adultos', 'kids']) for (const lang of ['es', 'en']) for (let hora = 0; hora < 24; hora++) {
    const ctx = { TriggguiI18n: { lang }, window: { TRIGGUI_MODE: modo }, BarraMagica: {}, Date: class { getHours() { return hora; } }, Math, String, Array }; vm.createContext(ctx); vm.runInContext(s.slice(a, b), ctx); const B = ctx.BarraMagica, vistas = new Set();
    for (let i = 0; i < 1500; i++) { B._preguntaActual = null; const q = B.pickQuestion(); vistas.add(q.filter(Boolean).join(' ')); }
    const manana = [...vistas].filter(q => /amanec|morning|wake up/i.test(q)), deDia = hora >= 4 && hora < 12;
    ok(vistas.size > (modo === 'kids' ? 3 : 50), `${f} ${modo} ${lang} ${hora} h: solo ${vistas.size} preguntas distintas`); ok(deDia && modo === 'adultos' ? manana.length > 0 : deDia || manana.length === 0, `${f} ${lang} ${hora} h: ${manana.slice(0, 2).join(' | ') || 'sin preguntas de mañana'}`);
  }
}
console.log(process.exitCode ? '🔴 hay fallas' : `🟢 ${n} pruebas de la pregunta y la hora`);
