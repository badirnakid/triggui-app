#!/usr/bin/env node
/* 🌀 C843 · La puerta de la Espiral (/espiral/ y /mi/) y el botón de la app de Kids, en Chromium, sin red de fuera:
 * el miembro sin clave la pide con su correo (action=espiral_reenviar al cartero), en español y en inglés; desde Kids,
 * «¿Aún no eres miembro?» lleva a Kids; y la app de Kids ya enseña su botón de la Espiral.
 * Correr desde la raíz de triggui-app: node experiments/espiral/prueba-puerta.js */
"use strict";
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const RAIZ = path.join(__dirname, "..", "..", "public");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml" };
const servidor = http.createServer(function (req, res) {
  let ruta = decodeURIComponent(req.url.split("?")[0]);
  if (ruta.endsWith("/")) ruta += "index.html";
  const archivo = path.join(RAIZ, ruta);
  if (!archivo.startsWith(RAIZ) || !fs.existsSync(archivo)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(archivo)] || "application/octet-stream" });
  fs.createReadStream(archivo).pipe(res);
});

let pasadas = 0;
async function prueba(nombre, fn) {
  try { await fn(); pasadas++; console.log("  ✔ " + nombre); }
  catch (e) { console.log("  ✘ " + nombre + "\n    " + (e && e.stack || e)); process.exitCode = 1; }
}

(async function () {
  await new Promise(function (ok) { servidor.listen(0, "127.0.0.1", ok); });
  const base = "http://127.0.0.1:" + servidor.address().port;
  const navegador = await chromium.launch();
  async function pagina(ruta, op) {
    op = op || {};
    const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 }, locale: op.locale || "es-MX" });
    if (op.lang) await ctx.addInitScript(function (l) { try { localStorage.setItem("triggui_lang", JSON.stringify(l)); } catch (e) {} }, op.lang);
    if (op.ls) await ctx.addInitScript(function (o) { try { if (sessionStorage.getItem("__sembrado")) return; sessionStorage.setItem("__sembrado", "1"); Object.keys(o).forEach(function (k) { localStorage.setItem(k, o[k]); }); } catch (e) {} }, op.ls);
    const pedidos = [], boveda = [];
    await ctx.route("**/*", function (route) {
      const u = route.request().url();
      if (u.startsWith(base)) return route.continue();
      if (/script\.google\.com\/macros\/s\/.+\/exec/.test(u) && route.request().method() === "POST") {
        const cuerpo = route.request().postData() || "";
        const q = new URLSearchParams(cuerpo);
        if (q.get("action") === "espiral_reenviar") { pedidos.push(cuerpo); return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(op.respuesta || { ok: true }) }); }
        boveda.push(cuerpo);   // la bóveda de la Espiral (accion=espiral, accion=marcar…)
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(op.boveda ? op.boveda(q) : { ok: false, error: "clave" }) });
      }
      return route.abort();
    });
    const p = await ctx.newPage();
    const errores = [];
    p.on("pageerror", function (e) { errores.push(String(e)); });
    await p.goto(base + ruta, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(900);
    // Desde el 29 de diciembre de 2026 (C1090), /espiral/ invita primero a abrir un libro; el miembro toca «Soy miembro» y sale lo de su clave
    if (await p.isVisible("#puertaSoy").catch(function () { return false; })) { invita = (await p.textContent("#puerta .sin-clave .sub")).trim(); await p.click("#puertaSoy"); }
    return { p: p, ctx: ctx, pedidos: pedidos, boveda: boveda, errores: errores };
  }

  // Desde el 29 de diciembre de 2026, /mi/ sin clave manda a /espiral/, que abre sin ella; su propia puerta la ve quien llega de su correo de miembro.
  const DE_SU_CORREO = { "/espiral/": "", "/mi/": "utm_source=triggui&utm_medium=email&utm_campaign=lunes_espiral_miembro" }, con = function (ruta, q) { const x = [DE_SU_CORREO[ruta], q].filter(Boolean).join("&"); return ruta + (x ? "?" + x : ""); };
  let invita = ""; const SUB = "#puerta .sub:visible";
  for (const ruta of ["/espiral/", "/mi/"]) {
    await prueba(ruta + ": el miembro sin clave la pide con su correo; la respuesta no revela nada y abre la ayuda", async function () {
      const s = await pagina(con(ruta));
      const p = s.p;
      assert.strictEqual((await p.textContent("#manijaClave")).trim(), "¿Eres miembro y no tienes tu clave?");
      assert.strictEqual((await p.textContent("#puerta h1")).trim(), "Tu Espiral", "la puerta de adultos sigue igual");
      if (ruta === "/mi/") assert.ok(/su tarjeta, su melodía y su video/.test(await p.textContent(SUB)));
      else { assert.strictEqual(invita, "Cada libro que abras se queda aquí. Con \ud83d\ude0d lo guardas."); assert.ok(/los libros de cada semana, con su melodía y su video, en cualquier teléfono/.test(await p.textContent(SUB))); }
      assert.strictEqual(await p.isVisible("#pideClave"), false);
      await p.click("#manijaClave");
      assert.strictEqual(await p.isVisible("#pideCorreo"), true);
      assert.strictEqual(await p.isVisible("#ayudaClave"), false, "la ayuda humana espera a que pida su clave");
      await p.fill("#pideCorreo", "no-es-correo");
      await p.click("#pideBtn");
      assert.strictEqual((await p.textContent("#pideMsg")).trim(), "Escribe el correo con el que eres miembro.");
      assert.strictEqual(s.pedidos.length, 0);
      await p.fill("#pideCorreo", "  mia@ejemplo.com ");
      await p.waitForTimeout(2100);   // el antibot pide 2 segundos
      await p.press("#pideCorreo", "Enter");
      await p.waitForFunction(function () { return /miembro, tu clave/.test(document.getElementById("pideMsg").textContent); });
      assert.strictEqual(s.pedidos.length, 1);
      const q = new URLSearchParams(s.pedidos[0]);
      assert.deepStrictEqual([q.get("action"), q.get("email"), q.get("website")], ["espiral_reenviar", "mia@ejemplo.com", ""]);
      assert.ok(Number(q.get("dt")) >= 2000 && Number(q.get("dt")) < 60000, "manda el tiempo con la página abierta, medido con su propio reloj");
      assert.strictEqual(q.get("t0"), null);
      assert.strictEqual(await p.isVisible("#ayudaClave"), true, "la ayuda humana aparece después de pedirla");
      assert.ok(/wa\.me\/|triggui\.com\/#form/.test(await p.getAttribute("#ayudaClave", "href")));
      assert.strictEqual(await p.getAttribute("#hazteMiembro", "href"), "https://triggui.com/#espiral");
      const trampa = await p.evaluate(function () {
        const e = document.getElementById("pideWeb"), r = e.getBoundingClientRect(), c = getComputedStyle(e);
        return { fuera: r.right <= 0, opacidad: c.opacity, tab: e.tabIndex, aria: e.getAttribute("aria-hidden") };
      });
      assert.deepStrictEqual(trampa, { fuera: true, opacidad: "0", tab: -1, aria: "true" }, "la trampa para robots queda fuera de la vista, del teclado y del lector");
      assert.ok(await p.evaluate(function () { return document.documentElement.scrollWidth <= window.innerWidth; }), "sin desplazamiento horizontal a 390 de ancho");
      assert.deepStrictEqual(s.errores, []);
      await s.ctx.close();
    });
    await prueba(ruta + ": en inglés, y desde Kids «¿Aún no eres miembro?» lleva a Triggui Kids", async function () {
      const s = await pagina(con(ruta, "de=kids"), { lang: "en" });
      const p = s.p;
      assert.strictEqual((await p.textContent("#manijaClave")).trim(), "Member without your key?");
      assert.strictEqual((await p.textContent("#puerta h1")).trim(), "Your family\u2019s Spiral");
      assert.strictEqual(ruta === "/mi/" ? (await p.textContent(SUB)).trim() : invita, ruta === "/mi/" ? "When you like a story, tap \ud83d\ude0d and it stays here with its card and its melody, to read it together again." : "Every story you open stays here. Tap \ud83d\ude0d to save it.");
      await p.click("#manijaClave");
      assert.strictEqual(await p.getAttribute("#pideCorreo", "placeholder"), "your member email");
      assert.strictEqual((await p.textContent("#pideBtn")).trim(), "Send it to me");
      assert.strictEqual((await p.textContent("#hazteMiembro")).trim(), "Not a member yet? See Triggui Kids →");
      assert.strictEqual(await p.getAttribute("#hazteMiembro", "href"), "https://triggui.com/en/kids/");
      assert.strictEqual(await p.title(), "Your family\u2019s Spiral · Triggui Kids");
      assert.deepStrictEqual(s.errores, []);
      await s.ctx.close();
    });
  }

  for (const ruta of ["/espiral/", "/mi/"]) {
    await prueba(ruta + "?de=kids en español: la puerta habla de la familia y de sus cuentos; el inglés de siempre ya no lleva raya larga", async function () {
      const s = await pagina(con(ruta, "de=kids"));
      assert.strictEqual((await s.p.textContent("#puerta h1")).trim(), "La Espiral de tu familia");
      assert.strictEqual(ruta === "/mi/" ? (await s.p.textContent(SUB)).trim() : invita, ruta === "/mi/" ? "Cuando un cuento les guste, toquen \ud83d\ude0d y se queda aquí con su tarjeta y su melodía, para volver a leerlo juntos." : "Cada cuento que abran se queda aquí. Con \ud83d\ude0d lo guardan.");
      assert.strictEqual((await s.p.textContent("#hazteMiembro")).trim(), "¿Aún no eres miembro? Conoce Triggui Kids →");
      await s.ctx.close();
      const e = await pagina(con(ruta), { lang: "en" });
      assert.strictEqual(ruta === "/mi/" ? (await e.p.textContent(SUB)).trim() : invita, ruta === "/mi/" ? "When you like a book, tap \ud83d\ude0d and it stays here with its card, its melody and its video, for the day you need it." : "Every book you open stays here. Tap \ud83d\ude0d to save it.");
      assert.deepStrictEqual(e.errores, []);
      await e.ctx.close();
    });
  }

  // Una bóveda de mentira con una sola clave buena, en mayúsculas, como las que nacen solas.
  const BUENA = "7KQ2M9WXRA";
  function bovedaDePrueba(q) {
    if (q.get("clave") !== BUENA) return { ok: false, error: "clave" };
    if (q.get("accion") === "espiral") return { ok: true, nombre: "Ana", estrellas: [], senales: [] };
    return { ok: true };
  }
  const leerLS = function (p, k) { return p.evaluate(function (k) { return localStorage.getItem(k); }, k); };
  const puertaAbierta = function (p) { return p.evaluate(function () { return document.getElementById("puerta").classList.contains("ver"); }); };

  await prueba("/espiral/: la clave tecleada en minúsculas también entra, y se guarda como es", async function () {
    const s = await pagina("/espiral/", { boveda: bovedaDePrueba });
    await s.p.fill("#clave", " 7kq2m9wxra ");
    await s.p.click("#entrar");
    await s.p.waitForFunction(function () { return !document.getElementById("puerta").classList.contains("ver"); }, null, { timeout: 8000 });
    assert.deepStrictEqual(s.boveda.map(function (b) { const q = new URLSearchParams(b); return q.get("accion") + ":" + q.get("clave"); }).slice(0, 2), ["espiral:7kq2m9wxra", "espiral:" + BUENA]);
    assert.strictEqual(await leerLS(s.p, "triggui_espiral_v1"), JSON.stringify({ c: BUENA }));
    await s.ctx.close();
  });

  await prueba("/espiral/: una clave que no existe dice «Clave no reconocida.», y en inglés «Key not recognized.» con su botón en inglés", async function () {
    for (const l of ["es", "en"]) {
      const s = await pagina("/espiral/", { boveda: bovedaDePrueba, lang: l });
      await s.p.fill("#clave", "ZZZZZZZZZZ");
      await s.p.click("#entrar");
      await s.p.waitForFunction(function () { return document.getElementById("puertaErr").textContent.length > 0; }, null, { timeout: 8000 });
      assert.strictEqual(await s.p.textContent("#puertaErr"), l === "en" ? "Key not recognized." : "Clave no reconocida.");
      assert.strictEqual((await s.p.textContent("#entrar")).trim(), l === "en" ? "Enter" : "Entrar");
      assert.strictEqual(s.boveda.length, 1, "en mayúsculas no hay segunda prueba");
      assert.strictEqual(await puertaAbierta(s.p), true);
      await s.ctx.close();
    }
  });

  const COMBO = { slug: "el-alquimista", catalogo: "adulto", evento: "combo", componente: "combo", ts: "2026-12-10T14:00:00.000Z", titulo: "El Alquimista", portada: "", payload: JSON.stringify({ titulo_en: "The Alchemist", autor: "Paulo Coelho", palabras: ["sueño", "señales", "camino", "miedo"], palabras_en: ["dream", "signs", "path", "fear"], frases: ["Uno.", "Dos.", "Tres.", "Cuatro."], frases_en: ["One.", "Two.", "Three.", "Four."], colores: ["#1D2D5F", "#2D2F9B", "#9862D0", "#D5A9E4"], textColors: ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#1A1A1A"], idioma: "es" }) };
  const conLibro = function (q) { return q.get("accion") === "espiral" ? { ok: true, nombre: "Ana", estrellas: [COMBO], senales: [] } : { ok: true }; };
  await prueba("/mi/ con sus libros: al tocar English cambia todo (lo fijo, el título y el libro), y de regreso; la familia vuelve a Kids", async function () {
    for (const kids of [false, true]) {
      const s = await pagina("/mi/" + (kids ? "?de=kids" : ""), { boveda: conLibro, ls: { triggui_espiral_v1: JSON.stringify({ c: BUENA }) } }), p = s.p;
      await p.waitForFunction(function () { return document.querySelectorAll(".pin-head .titulo").length === 1; }, null, { timeout: 8000 });
      const lee = function () { return p.evaluate(function () { return [document.title, document.querySelector(".pin-head .titulo").textContent].concat([].map.call(document.querySelectorAll("#casa .cuarto-t, #casa .cuarto-s"), function (e) { return e.textContent; }), document.getElementById("casa").getAttribute("aria-label")); }); };
      const ES = [kids ? "La Espiral de tu familia · Triggui Kids" : "Tu Espiral · Triggui", "El Alquimista", "Semana a semana", "los que te llegan", "Guardados", "los que te gustaron", kids ? "La Espiral de tu familia" : "Tu Espiral"];
      const EN = [kids ? "Your family\u2019s Spiral · Triggui Kids" : "Your Spiral · Triggui", "The Alchemist", "Week by week", "the ones you receive", "Saved", "the ones you liked", kids ? "Your family\u2019s Spiral" : "Your Spiral"];
      assert.deepStrictEqual(await lee(), ES); await p.click("#tgLangPill"); await p.waitForTimeout(300);
      assert.deepStrictEqual(await lee(), EN); await p.click("#tgLangPill"); await p.waitForTimeout(300); assert.deepStrictEqual(await lee(), ES);
      await p.evaluate(function () { window.__miVolver(); }); await p.waitForTimeout(100); assert.deepStrictEqual(s.errores, []); await s.ctx.close();
    }
  });

  const PENDIENTE = JSON.stringify([{ id: "p1", q0: "accion=marcar&slug=el-gigante-egoista&catalogo=kids&evento=combo", ts: 1 }]);
  await prueba("/mi/: la clave en minúsculas entra, y los guardados pendientes viajan con la clave buena, nunca con la mal escrita", async function () {
    const s = await pagina("/mi/?de=kids", { boveda: bovedaDePrueba, ls: { triggui_pendiente_v1: PENDIENTE } });
    await s.p.fill("#clave", "7kq2m9wxra");
    await s.p.click("#entrar");
    await s.p.waitForFunction(function () { return !document.getElementById("puerta").classList.contains("ver") && !document.getElementById("cargando").classList.contains("ver"); }, null, { timeout: 8000 });
    await s.p.waitForTimeout(400);
    const marcas = s.boveda.map(function (b) { return new URLSearchParams(b); }).filter(function (q) { return q.get("accion") === "marcar"; });
    assert.strictEqual(marcas.length, 1, "el pendiente se entrega una vez");
    assert.strictEqual(marcas[0].get("clave"), BUENA);
    assert.strictEqual(marcas[0].get("catalogo"), "kids");
    assert.strictEqual(await leerLS(s.p, "triggui_pendiente_v1"), "[]");
    assert.strictEqual(await leerLS(s.p, "triggui_outbox_v1"), "[]");
    assert.strictEqual(await leerLS(s.p, "triggui_espiral_v1"), JSON.stringify({ c: BUENA }));
    assert.deepStrictEqual(s.errores, []);
    await s.ctx.close();
  });

  await prueba("/mi/: con una clave mal escrita, los guardados pendientes se quedan donde estaban, esperando la buena", async function () {
    const s = await pagina("/mi/", { boveda: bovedaDePrueba, ls: { triggui_pendiente_v1: PENDIENTE }, lang: "en" });
    await s.p.fill("#clave", "ZZZZZZZZZZ");
    await s.p.click("#entrar");
    await s.p.waitForFunction(function () { return document.getElementById("puertaErr").textContent.length > 0; }, null, { timeout: 8000 });
    assert.strictEqual(await s.p.textContent("#puertaErr"), "Key not recognized.");
    assert.strictEqual(s.boveda.filter(function (b) { return /accion=marcar/.test(b); }).length, 0);
    assert.strictEqual(await leerLS(s.p, "triggui_pendiente_v1"), PENDIENTE);
    assert.ok(!(await leerLS(s.p, "triggui_outbox_v1")) || (await leerLS(s.p, "triggui_outbox_v1")) === "[]");
    assert.strictEqual(await puertaAbierta(s.p), true);
    await s.ctx.close();
  });

  // ─── Una sola Espiral para quien no tiene clave (29 de diciembre de 2026, B566: «¿sitio web no te faltó nada?») ───
  const lugar = function (p) { return p.evaluate(function () { return location.pathname + location.search; }); };
  await prueba("/mi/ sin clave lleva a /espiral/, que abre sin ella: con lo que traía la liga, en los dos idiomas, y desde Kids, a la de la familia", async function () {
    for (const [de, a, titulo] of [["/mi/", "/espiral/", "Tu Espiral"], ["/mi/?de=kids", "/espiral/?de=kids", "La Espiral de tu familia"], ["/mi/?utm_source=x", "/espiral/?utm_source=x", "Tu Espiral"], ["/mi/#salir", "/espiral/", "Tu Espiral"], ["/mi/?lang=en", "/espiral/?lang=en", "Your Spiral"], ["/mi/?de=kids&lang=en", "/espiral/?de=kids&lang=en", "Your family\u2019s Spiral"]]) {
      const s = await pagina(de); assert.strictEqual(await lugar(s.p), a, de); assert.strictEqual((await s.p.textContent("#puerta h1")).trim(), titulo); assert.ok((await s.p.getAttribute("#puertaAbre", "href")) === (/kids/.test(de) ? "/kids/" : "/") + (/lang=en/.test(de) ? "?lang=en" : ""), "el botón de abrir uno, en el mismo idioma"); assert.deepStrictEqual(s.errores, []); await s.ctx.close(); }
    for (const q of ["lunes", "kids"]) { const s = await pagina("/mi/?utm_source=triggui&utm_medium=email&utm_campaign=" + q + "_espiral_miembro"); assert.ok(/^\/mi\//.test(await lugar(s.p)), "de su correo, se queda en su puerta"); assert.strictEqual((await s.p.textContent("#puerta h1")).trim(), q === "kids" ? "La Espiral de tu familia" : "Tu Espiral"); await s.ctx.close(); }
  });
  await prueba("con su clave, la familia va a sus guardados desde la app de Kids y desde la página de un cuento; quien es de adultos, a su hélice", async function () {
    const YA = { triggui_espiral_v1: JSON.stringify({ c: BUENA }) };
    for (const [de, a] of [["/espiral/?de=kids", "/mi/?de=kids"], ["/espiral/?de=kids&lang=en", "/mi/?de=kids&lang=en"], ["/mi/?de=kids", "/mi/?de=kids"], ["/espiral/", "/espiral/"], ["/mi/", "/mi/"]]) { const s = await pagina(de, { boveda: bovedaDePrueba, ls: YA }); assert.strictEqual(await lugar(s.p), a, de); assert.deepStrictEqual(s.errores, []); await s.ctx.close(); }
    const s = await pagina("/kids/", { boveda: bovedaDePrueba, ls: YA }); await s.p.evaluate(function () { document.getElementById("espiral").onclick(); }); await s.p.waitForURL("**/mi/?de=kids", { timeout: 8000 }); await s.p.waitForTimeout(700); await s.p.goBack(); await s.p.waitForTimeout(500); assert.strictEqual(await lugar(s.p), "/kids/", "y regresa a su cuento, sin pasar otra vez por la Espiral"); await s.ctx.close();
    const c = await pagina("/kids/t/matilda/", { boveda: bovedaDePrueba, ls: YA }); await c.p.evaluate(function () { document.getElementById("tgEsp").onclick(); }); await c.p.waitForURL("**/mi/?de=kids", { timeout: 8000 }); await c.ctx.close();
    const n = await pagina("/espiral/?de=kids", { boveda: bovedaDePrueba }); await n.p.fill("#clave", BUENA); await n.p.click("#entrar"); await n.p.waitForURL("**/mi/?de=kids", { timeout: 8000 }); await n.ctx.close();   // la acaba de poner
  });
  await prueba("la app sin clave: Kids y adultos llegan a su Espiral, no a la puerta de la clave; y si la liga venía en inglés, sigue en inglés", async function () {
    for (const [de, a] of [["/", "/espiral/"], ["/kids/", "/espiral/?de=kids"], ["/?lang=en", "/espiral/?lang=en"], ["/kids/?lang=en", "/espiral/?de=kids&lang=en"]]) { const s = await pagina(de); await s.p.evaluate(function () { document.getElementById("espiral").onclick(); }); await s.p.waitForURL("**" + a, { timeout: 8000 }); await s.p.waitForTimeout(500); assert.strictEqual(await s.p.isVisible("#clave"), false, "sin pedir la clave"); assert.strictEqual((await s.p.textContent("#puertaAbre")).trim(), /lang=en/.test(de) ? (/kids/.test(de) ? "Open a story" : "Open a book") : /kids/.test(de) ? "Abrir un cuento" : "Abrir un libro"); await s.ctx.close(); }
  });

  await prueba("la app de Kids enseña su botón de la Espiral; las dos portadas son la misma app", async function () {
    const k = await pagina("/kids/");
    const vis = await k.p.evaluate(function () { const b = document.getElementById("espiral"); return b ? getComputedStyle(b).display : "sin botón"; });
    assert.notStrictEqual(vis, "none");
    assert.notStrictEqual(vis, "sin botón");
    const css = await k.p.evaluate(function () { return Array.from(document.styleSheets).some(function (s) { try { return Array.from(s.cssRules).some(function (r) { return /kids-mode #espiral/.test(r.cssText) && /display:\s*none/.test(r.cssText); }); } catch (e) { return false; } }); });
    assert.strictEqual(css, false, "ya no hay regla que lo esconda en Kids");
    assert.deepStrictEqual((await import("../../scripts/gemelas.mjs")).atrasadas(), [], "la app de adultos y la de Kids siguen siendo la misma: solo cambia lo que enseña su liga (scripts/gemelas.mjs, 26 de diciembre de 2026)");
    await k.ctx.close();
  });

  await navegador.close();
  servidor.close();
  console.log((process.exitCode ? "FALLÓ" : "Todo en verde") + ": " + pasadas + " pruebas pasadas.");
})();
