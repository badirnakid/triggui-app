// Para las pruebas: un navegador de alguien que ya abrió Triggui. Sin esto, la app le enseña la bienvenida (la primera vez), que tiene su propia prueba: scripts/test-la-primera-vez.mjs.
export async function conocida(contexto) { const c = await contexto; await c.addInitScript(() => { try { localStorage.setItem('triggui_bienvenida', 'si'); } catch (e) {} }); return c; }
