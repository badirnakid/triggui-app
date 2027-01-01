# Triggui para iPhone y Android · versión 1.1

La app es `app.triggui.com` con lo que una página sola no puede. Lo que se ve y lo que se dice vive en la web; aquí solo está lo del teléfono.

| Archivo | Qué es |
|---|---|
| `App.js` | La app: con qué abre, la presentación, los avisos, el toque que se siente, lo de fuera y el botón de regresar |
| `puente.js` | Las cuentas, sin nada de React: a dónde va cada liga, qué dijo la página, el color de la orilla, qué avisos valen |
| `plugins/sinAvisosDeServidor.js` | Quita el permiso de Apple para avisos de servidor: los de Triggui los programa el teléfono |
| `pruebas/` | `npm run prueba` corre las cuentas y la configuración. `pruebas/app.test.js` corre la app completa con el teléfono imitado; arriba dice cómo |

## Cómo se hablan la página y la app

La app pone `window.__trigguiApp = { v, so, permiso }` antes de que empiece la página. La página le manda `postMessage(JSON)`:

| `t` | Qué pide |
|---|---|
| `lista` | La primera pantalla ya está dibujada: se quita la presentación |
| `orilla` | El color de la página, para la orilla de arriba y la de abajo |
| `toque` | Que se sienta (`ms`, lo que antes era `navigator.vibrate`) |
| `manda` | La hoja de compartir del teléfono, en Android |
| `avisame` | Preguntar si puede avisar y, si sí, programar los ocho lunes que trae `l` |
| `lunes` | Volver a programar los ocho, sin preguntar |
| `calla` | Quitar todos los avisos |
| `resena` | La pregunta de la tienda |
| `sal` | No hay nada que cerrar: la página de antes, o salir |

La app contesta con `TrigguiApp.llega({ permiso })` y, en Android, pregunta `TrigguiApp.atras()`. Del lado de la web todo está en `scripts/libro/libro.js` («la app de las tiendas») y lo cuida `scripts/test-app-de-las-tiendas.mjs`, en `main`.

## Para publicarla

1. En GitHub, Actions › **Build & Submit** › rama `tiendas-1.1`, plataforma y canal (`internal` para probar). La versión sube sola un número.
2. Probarla en un teléfono de verdad antes de mandarla a revisión: abrir, pasar páginas, cerrar el libro, «Que me llegue», abrir sin internet, una librería y regresar.
3. Mandar a revisión, con el go de Badir.

## Lo que falta

- **Que las ligas de Triggui abran la app.** En Android la app ya lo pide; falta `public/.well-known/assetlinks.json` con la huella SHA-256 que da Google Play (Integridad de la app › Firma de apps). En iPhone faltan el dominio asociado (pide entrar a la cuenta de Apple al construir) y `apple-app-site-association`.
- **El libro en la pantalla del teléfono** (widget): la siguiente versión.
