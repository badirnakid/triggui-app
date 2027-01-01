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
| `orilla` | El color de lo que se ve hasta arriba: con él la app escoge si la hora va clara u oscura |
| `toque` | Que se sienta (`ms`, lo que antes era `navigator.vibrate`) |
| `manda` | La hoja de compartir del teléfono, en Android |
| `avisame` | Preguntar si puede avisar y, si sí, programar los ocho lunes que trae `l` |
| `lunes` | Volver a programar los ocho, sin preguntar |
| `calla` | Quitar todos los avisos |
| `resena` | La pregunta de la tienda |
| `sal` | No hay nada que cerrar: la página de antes, o salir |

La app contesta con `TrigguiApp.llega({ permiso })` y, en Android, pregunta `TrigguiApp.atras()`. Del lado de la web todo está en `scripts/libro/libro.js` («la app de las tiendas») y lo cuida `scripts/test-app-de-las-tiendas.mjs`, en `main`.

## De orilla a orilla

La página ocupa la pantalla entera: su fondo sigue detrás de la hora y de la raya de abajo, y nada que se toque queda ahí. Cuánto mide cada orilla lo sabe la página: en iPhone se lo dice el teléfono (`env(safe-area-inset-…)`) y en Android se lo dice la app (`--o-top`, `--o-right`, `--o-bottom`, `--o-left` en `<html>`), porque no todos los teléfonos saben. Lo cuida `scripts/test-de-orilla-a-orilla.mjs`, en `main`. Una página de otro lado (los planes, el aviso de privacidad) va adentro, con su margen (`deOrillaAOrilla`, en `puente.js`).

## El aviso del lunes se ve, y no hace ruido

Se asoma, prende la pantalla y se queda a la vista hasta que lo abran. No suena ni vibra: no interrumpe a nadie, y se entera quien lo pidió. En Android, el canal `lunes` nace con importancia alta, sin sonido y sin vibración; en iPhone, `interruptionLevel: 'active'` sin sonido, y por eso no se pide permiso de sonido.

## Probarla en un teléfono por dentro

Al subir a esta rama corre `.github/workflows/probar-en-telefono.yml`: la construye como la baja la gente y la corre en un Android y en varios iPhone y iPad por dentro, con toques de verdad. Deja fotos, videos y `informe.txt` en los archivos de la corrida. No firma ni publica nada, y no cuenta en las estadísticas.

## Para publicarla

1. En GitHub, Actions › **Build & Submit** › rama `tiendas-1.1`, plataforma y canal (`internal` para probar). La versión sube sola un número.
2. Probarla en un teléfono de verdad antes de mandarla a revisión: abrir, pasar páginas, cerrar el libro, «Que me llegue», abrir sin internet, una librería y regresar.
3. Mandar a revisión, con el go de Badir.

## Lo que falta

- **Que las ligas de Triggui abran la app.** En Android la app ya lo pide; falta `public/.well-known/assetlinks.json` con la huella SHA-256 que da Google Play (Integridad de la app › Firma de apps). En iPhone faltan el dominio asociado (pide entrar a la cuenta de Apple al construir) y `apple-app-site-association`.
- **El libro en la pantalla del teléfono** (widget): la siguiente versión.
