// Pone «Te abrí un libro» en la página de cada libro (public/t/<libro>/ y public/kids/t/<libro>/, en español y en inglés). C1076.
//   node scripts/libro/ediciones.mjs            arma public/libro/edicion.js y edicion.css (los mismos libro.js y libro.css de la app, con lo de edicion.js y edicion.css) y pone sus tres renglones en cada página
//   node scripts/libro/ediciones.mjs --revisa   no escribe: dice qué página no los trae o qué archivo no está al día, y sale con 1
//   node scripts/libro/ediciones.mjs --apaga    los quita de todas las páginas: vuelven los cuatro bloques. Para una sola persona, en su navegador: ?libro=no (y ?libro=si para que regrese)
// Los renglones viven en un solo lugar, aquí. La plantilla del horno (scripts/build-editions.py) los toma de public/libro/cabeza.html y public/libro/pie.html, así que un libro nuevo ya nace con ellos.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const RAIZ = new URL('../../', import.meta.url).pathname, aqui = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim(), PUB = path.join(RAIZ, 'public');

// 1 · En la cabeza: antes de que se pinte nada, los bloques no se ven. Si el libro no llega en seis segundos (la red falló), regresan.
export const CABEZA = '<!--LIBRO:CABEZA--><link rel="stylesheet" href="/libro/edicion.css"><script>(function(){var h=document.documentElement,q=(location.search.match(/[?&]libro=([^&]*)/)||[])[1],no=q===\'no\';try{if(no)sessionStorage.setItem(\'libro_ver\',\'no\');else if(q)sessionStorage.removeItem(\'libro_ver\');else no=sessionStorage.getItem(\'libro_ver\')===\'no\'}catch(e){}if(no)return;h.classList.add(\'libro-viene\');setTimeout(function(){h.classList.remove(\'libro-viene\')},6000)})()</script><!--/LIBRO:CABEZA-->';
// 2 · Al pie: con el libro, la página ya no enseña su frase de entrada ni la de salida; lo primero que se lee es el libro, como en la app. El vinilo espera a que esa frase salga y se vaya, así que se le avisa sin pintar nada.
// 3 · El libro. Si el archivo no llega, los bloques, en ese momento.
export const PIE = '<!--LIBRO:PIE--><script>(function(){try{if(!document.documentElement.classList.contains(\'libro-viene\'))return;pickFromPool=function(){return null};if(grid.classList.contains(\'bocado-active\')&&!bocadoEcoState.active){grid.classList.remove(\'bocado-active\');var o=document.getElementById(\'bocadoEcoOverlay\');o.classList.add(\'visible\');Promise.resolve().then(function(){o.classList.remove(\'visible\')})}}catch(e){}})()</script><script src="/libro/edicion.js" onerror="document.documentElement.classList.remove(\'libro-viene\')"></script><!--/LIBRO:PIE-->';

// 0 · La liga corta (?w=c, la que manda un amigo) dice de dónde viene quien llega: las páginas de antes no la traían, y ahí no caía directo en su primera página. Se toma de la plantilla del horno, para que sea la misma.
export const CORTA = (fs.readFileSync(path.join(RAIZ, 'scripts/build-editions.py'), 'utf8').match(/<!-- Link corto con rastreo intacto[^\n]*-->\n<script>[^\n]*<\/script>/) || [''])[0]; if (!CORTA) throw new Error('la plantilla del horno ya no trae la liga corta');

// 4 · El contador de todos (C1086): el número de verdad lo dice un solo lugar, deTodos, en libro.js. Un libro es uno por persona y por día, así que «ya lo abrí» no suma otra vez el que se acaba de abrir en pantalla (deTodos y deHoy, en libro.js). La plantilla del horno ya lo trae así.
const DE_TODOS = "Number((data && window.TrigguiLibro && TrigguiLibro.deTodos(data.total)) || 0)", CUENTA = [["Number(data && data.total ? data.total : 0)", DE_TODOS], ["Number(data && data.total > 16809 ? data.total - 16149 : 0)", DE_TODOS], ["if (localStorage.getItem(pulseEditionKey) === '1') {", "if (localStorage.getItem(pulseEditionKey) === '1' || (window.TrigguiLibro && !TrigguiLibro.deHoy({ _slug: state.id }))) {"], ["if (!document.body.contains(element)) return;", "if (!document.body.contains(element) && !(element = element.id ? document.getElementById(element.id) : null)) return;"]];   // el tercero: si el idioma vuelve a pintar el renglón mientras el número sube, sigue subiendo en el nuevo; antes se quedaba en 0
// 5 · La letra (C1140): la de la casa, servida desde aquí (viene en edicion.css). A Google ya no se le pide ninguna.
const GOOGLE = /<link href="https:\/\/fonts\.googleapis\.com\/css2[^>]*>\n?/g, ALIAS = ['Archivo', 'Poppins'].map((n) => `@font-face{font-family:'${n}';font-style:normal;font-weight:200 800;font-display:swap;src:url(/letra/jakarta.woff2) format('woff2')}`).join('\n');
// 6 · Que la página se pueda agrandar con los dedos, como la app, y que el cambio de idioma se llame como se lee. Son los dos detalles que le quitaban puntos en el examen de Google. La plantilla del horno ya los trae así.
const DETALLES = [['<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=overlays-content">'], ['<button id="tgLangPill" type="button" aria-label="Toggle language">', '<button id="tgLangPill" type="button">']];
const MARCAS = { CABEZA: /<!--LIBRO:CABEZA-->[\s\S]*?<!--\/LIBRO:CABEZA-->\n?/g, PIE: /<!--LIBRO:PIE-->[\s\S]*?<!--\/LIBRO:PIE-->\n?/g };
export const paginas = () => ['t', 'kids/t'].flatMap((d) => fs.readdirSync(path.join(PUB, d)).sort().flatMap((s) => ['index.html', 'en/index.html'].map((f) => path.join(PUB, d, s, f)))).filter((f) => fs.existsSync(f));
/** La página con sus renglones, una sola vez. Si no es la página de un libro (sin su `state`, sin sus bloques o sin su tarjeta), null. */
export function pon(h, apaga) {
  if (!h.includes('const state = {') || !h.includes('id="grid"') || !h.includes('function openOverlayFromBlocks')) return null;
  if (!apaga && !h.includes(CORTA)) { if (h.includes('Link corto con rastreo intacto') || !/<meta charset="UTF-8">\n/i.test(h)) return null; h = h.replace(/<meta charset="UTF-8">\n/i, (m) => m + CORTA + '\n'); }
  h = h.replace(GOOGLE, ''); for (const [a, b] of [...CUENTA, ...DETALLES]) h = h.replaceAll(a, b); if (!apaga && !CUENTA.every((x) => h.includes(x[1]))) return null;
  if (!apaga && h.split(CABEZA).length === 2 && h.split(PIE).length === 2) return h;   // ya los trae: la plantilla del horno los pone en otro renglón de la cabeza, y da igual
  h = h.replace(MARCAS.CABEZA, '').replace(MARCAS.PIE, ''); if (apaga) return h;
  const c = h.indexOf('</head>'), p = h.lastIndexOf('</body>'); if (c < 0 || p < c) return null;
  return h.slice(0, c) + CABEZA + '\n' + h.slice(c, p) + PIE + '\n' + h.slice(p);
}
/** Lo que se sirve: un solo guion y un solo estilo para todas. */
export function archivos() {
  const js = '/* Lo arma scripts/libro/ediciones.mjs con edicion.js, dibujo.js y libro.js: no se edita aquí. */\n(function () {\n' + aqui('edicion.js') + '\n\n' + aqui('../acento/acento.js') + '\nvar TrigguiAcento = window.TrigguiAcento;\n\n' + aqui('dibujo.js').replace(/\nif \(typeof module[^\n]*$/, '') + '\n\n' + aqui('libro.js') + '\n\nwindow.TrigguiLibro = TrigguiLibro; TrigguiLibro.abre(); html.classList.remove(\'libro-viene\');\n})();\n';
  // En la página, el cambio de idioma, los bloques y sus botones tienen otro nombre que en la app
  const css = '/* Lo arma scripts/libro/ediciones.mjs con letra.css (la casa), libro.css y edicion.css: no se edita aquí. */\n' + aqui('../casa/letra.css') + '\n/* El estilo de la página todavía nombra dos letras de antes: aquí son la de la casa. */\n' + ALIAS + '\n\n' + aqui('../acento/acento.css') + '\n\n' + aqui('libro.css').replaceAll('#barraLangToggle', '#tgLangPill').replace('html.con-libro #grid,html.con-libro #cta,html.con-libro #progressBadge{', 'html.con-libro #tgCapa,html.con-libro #tgCta,html.con-libro #pulseLine{') + '\n\n' + aqui('edicion.css') + '\n';
  return { 'edicion.js': js, 'edicion.css': css, 'cabeza.html': CABEZA, 'pie.html': PIE };
}

if (process.argv[1] && process.argv[1].endsWith('libro/ediciones.mjs')) {
  const apaga = process.argv.includes('--apaga'), revisa = process.argv.includes('--revisa'), dir = path.join(PUB, 'libro'), a = archivos(), mal = []; new vm.Script(a['edicion.js'], { filename: 'edicion.js' });
  if (!a['edicion.css'].includes('html.con-libro #tgCapa')) throw new Error('libro.css cambió: no encontré el renglón que esconde los bloques');
  if (apaga) { a['cabeza.html'] = ''; a['pie.html'] = ''; }   // el horno tampoco los pone
  fs.mkdirSync(dir, { recursive: true });
  for (const [f, v] of Object.entries(a)) { const d = path.join(dir, f), hoy = fs.existsSync(d) ? fs.readFileSync(d, 'utf8') : null; if (hoy === v) continue; if (revisa) mal.push('public/libro/' + f + ' no está al día'); else fs.writeFileSync(d, v); }
  let cambian = 0; const todas = paginas();
  for (const f of todas) { const h = fs.readFileSync(f, 'utf8'), n = pon(h, apaga); if (n === null) { mal.push(path.relative(PUB, f) + ' no es la página de un libro'); continue; } if (n === h) continue; if (revisa) mal.push(path.relative(PUB, f) + ' no trae el libro como va'); else { fs.writeFileSync(f, n); cambian++; } }
  if (mal.length) { console.error(mal.slice(0, 20).join('\n') + (mal.length > 20 ? '\n… y ' + (mal.length - 20) + ' más' : '')); process.exit(1); }
  console.log(revisa ? `Bien: ${todas.length} páginas con el libro.` : `${apaga ? 'Sin' : 'Con'} «Te abrí un libro»: ${todas.length} páginas, ${cambian} cambiaron. El guion, ${Math.round(a['edicion.js'].length / 1024)} K; el estilo, ${Math.round(a['edicion.css'].length / 1024)} K.`);
}
