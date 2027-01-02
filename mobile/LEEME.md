# Triggui para iPhone y Android · versión 1.1

La app es `app.triggui.com` con lo que una página sola no puede. Lo que se ve y lo que se dice vive en la web; aquí solo está lo del teléfono.

| Archivo | Qué es |
|---|---|
| `App.js` | La app: con qué abre, la presentación, los avisos, el toque que se siente, lo de fuera y el botón de regresar |
| `puente.js` | Las cuentas, sin nada de React: a dónde va cada liga, qué dijo la página, cómo se siente cada cosa, el color de la orilla, qué avisos valen |
| `memoria.js` | Lo que la app guarda por su cuenta: los colores del último libro y las láminas de los avisos que vienen |
| `plugins/conAtajos.js` y `nativo/` | Un toque y se abre un libro, desde afuera: el ícono, el panel de Android y Siri. Y, en Android, el aviso con su libro adentro (`nativo/android/Avisos.kt`) |
| `modules/atajos/` | El iPhone oye los atajos del ícono, y deja puesto el nombre con que abre |
| `plugins/sinAvisosDeServidor.js` | Quita el permiso de Apple para avisos de servidor: los de Triggui los programa el teléfono |
| `assets/pagina.wav` | Cómo suena el aviso: una hoja que se pasa. La hace `pruebas/sonido.py`, de cero: no es una grabación ni es de nadie más |
| `pruebas/` | `npm run prueba` corre las cuentas y la configuración. `pruebas/app.test.js` corre la app completa con el teléfono imitado; arriba dice cómo |

## Cómo se hablan la página y la app

La app pone `window.__trigguiApp = { v, so, permiso, raya, siente, laminas }` antes de que empiece la página. `raya` y `siente` dicen que sabe llevar su subrayado y sentir por nombre, y `laminas`, que sabe poner las páginas del libro adentro del aviso; una app de antes no los trae, y la página hace lo de siempre. La página le manda `postMessage(JSON)`:

| `t` | Qué pide |
|---|---|
| `lista` | La primera pantalla ya está dibujada: se quita la presentación. `raya` dice a dónde viaja el subrayado: `x`, `y`, `w` y su color `c`, o `nace` si de él nace el primer libro |
| `colores` | Los cuatro colores del libro que se abrió: la próxima vez, el subrayado los trae |
| `orilla` | El color de lo que se ve hasta arriba: con él la app escoge si la hora va clara u oscura |
| `toque` | Que se sienta: `n`, qué pasó (`hoja`, `abre`, `guarda`…); `ms`, lo de antes |
| `manda` | La hoja de compartir del teléfono, en Android |
| `avisame` | Preguntar si puede avisar y, si sí, programar los que trae `l`. `k` dice si son los de Kids: cada casa tiene los suyos |
| `lunes` | Volver a programarlos, sin preguntar |
| `lamina` | Una página ya dibujada, para el aviso: `n`, su nombre, e `i`, la imagen |
| `laminas` | Ya están todas: los avisos se programan otra vez, ahora con su libro adentro |
| `calla` | Quitar los avisos de esa casa |
| `resena` | La pregunta de la tienda |
| `sal` | No hay nada que cerrar: la página de antes, o salir |

La app contesta con `TrigguiApp.llega({ permiso })`, pide las láminas que le falten con `llega({ faltan: [nombres] })`, avisa que el subrayado ya salió con `llega({ raya: ms })` y, en Android, pregunta `TrigguiApp.atras()`. Del lado de la web todo está en `scripts/libro/libro.js` («la app de las tiendas») y lo cuida `scripts/test-app-de-las-tiendas.mjs`, en `main`.

## La presentación dura un segundo justo

El nombre, y su subrayado dibujándose desde el centro: 618 milésimas en dibujarse y 382 quieto, mientras la página carga. Luego no se borra: viaja hasta la palabra que la pregunta subraya; la primera vez, se abre y es el canto de un libro. Trae los colores del último libro abierto. Con «Reducir movimiento» prendido, no viaja.

- **Nunca un destello.** En el iPhone, el nombre es uno solo: el de su pantalla de arranque, que se queda puesto hasta que la página está (`modules/atajos/ios/AtajosModule.swift`). Detrás de todo está el mismo negro, no el blanco de fábrica. En Android se cambia por el nuestro cuando ya está pintado, y lo avisa su imagen. Y en los dos, el del teléfono **no se quita solo**: `SplashScreen.preventAutoHideAsync()` no basta, porque se forma detrás de lo que `expo-notifications` le pregunta al teléfono al cargarse, y en un arranque de cada seis llegaba tarde; lo dejan dicho desde antes `AtajosAppDelegate.swift` y `plugins/conAtajos.js`. Lo cuida `pruebas/telefono/destello.swift`, cuadro por cuadro.
- **Nunca una pantalla negra.** Si la página tarda, la presentación la espera y una luz va pasando por la raya. Si terminó de llegar y no avisa, a los nueve segundos se quita. Si a los treinta no ha llegado, sale el letrero con su botón; y si llega después, el letrero se quita solo.

## Lo propio de cada teléfono

| | iPhone | Android |
|---|---|---|
| Lo que se siente | Su motor fino, con un carácter para cada cosa: papel, tapa, latido | Lo que cada marca afinó para el suyo, y respeta lo que la persona eligió en sus ajustes |
| Abrir un libro desde afuera | Siri («Ábreme un libro en Triggui»), la búsqueda y el botón de acción | «Ábreme un libro» en el panel que se jala de arriba, junto al wifi; y cada atajo se saca a la pantalla de inicio |
| Al dejar el dedo en el ícono | «Ábreme un libro», «Tu librero», «Ábreles un cuento» | Los mismos tres |
| Quien dejó abierta una librería y toca su aviso, una liga o el ícono | La librería se cierra y se ve su libro (`cierraLibreria`) | Lo mismo: se cierra sola |
| El ícono | Con su versión oscura y de un color | Toma el color del fondo de pantalla |
| El aviso | La primera página; al dejar el dedo, la segunda, grande, y «Pasa la página», que abre en la tercera. El ícono lleva un 1 rojo mientras haya un libro esperando | Las páginas se pasan adentro del aviso, sin abrir la app, hasta la portada. Lleva el sello y el color del libro |

En la página, los atajos llegan por `?abre=uno` (un libro que no se ha abierto, de los que mejor empiezan) y `?ver=librero`.

## De orilla a orilla

La página ocupa la pantalla entera: su fondo sigue detrás de la hora y de la raya de abajo, y nada que se toque queda ahí. Cuánto mide cada orilla lo sabe la página: en iPhone se lo dice el teléfono (`env(safe-area-inset-…)`) y en Android se lo dice la app (`--o-top`, `--o-right`, `--o-bottom`, `--o-left` en `<html>`), porque no todos los teléfonos saben. Lo cuida `scripts/test-de-orilla-a-orilla.mjs`, en `main`. Una página de otro lado (los planes, el aviso de privacidad) va adentro, con su margen (`deOrillaAOrilla`, en `puente.js`).

## El aviso trae un libro adentro

Llega el lunes y el jueves, a la hora en que lo pidieron, y suena a una hoja que se pasa. Adentro viene la página de un libro, con su color y su letra: no dice qué libro es, eso se descubre al pasar las páginas.

- **No hay servidor.** La página escoge los libros, arma los avisos y dibuja sus láminas; la app los guarda y el teléfono los entrega, aunque no haya internet. Triggui no sabe quién los pidió ni quién los abrió.
- **Se cansa antes que la persona.** Se programan siete (en los turnos 1, 2, 3, 5, 8, 13 y 21), y cada vez que alguien abre la app se hacen de nuevo. Quien deja de abrirla recibe cada vez menos, y a las diez semanas ya ninguno.
- **Nunca se juntan.** Si el de antes sigue ahí, llega el nuevo y el otro se va. Con la app abierta no se asoma ninguno.
- **Lo que dice el aviso es lo que se abre.** Quien entra por el ícono con un aviso sin abrir llega a ese libro, y el 1 rojo se quita. Quien regresa a los pocos minutos se queda donde estaba.
- **Los grandes y Kids, cada quien los suyos.** Los de Kids llegan antes de dormir.
- Cómo se escogen los libros y la hora está en `susAvisos`, en `scripts/libro/libro.js`; lo cuida `scripts/test-avisos.mjs`, en `main`.

## Probarla en un teléfono por dentro

Al subir a esta rama corre `.github/workflows/probar-en-telefono.yml`: la construye como la baja la gente y la corre en un Android y en varios iPhone y iPad por dentro, con toques de verdad. Deja fotos, videos y `informe.txt` en los archivos de la corrida. No firma ni publica nada, y no cuenta en las estadísticas.

## Para publicarla

1. En GitHub, Actions › **Build & Submit** › rama `tiendas-1.1`, plataforma y canal (`internal` para probar). La versión sube sola un número.
2. Probarla en un teléfono de verdad antes de mandarla a revisión: abrir, pasar páginas, cerrar el libro, «Que me llegue», abrir sin internet, una librería y regresar.
3. Mandar a revisión, con el go de Badir.

## Lo que falta

- **Que las ligas de Triggui abran la app.** En Android la app ya lo pide; falta `public/.well-known/assetlinks.json` con la huella SHA-256 que da Google Play (Integridad de la app › Firma de apps). En iPhone faltan el dominio asociado (pide entrar a la cuenta de Apple al construir) y `apple-app-site-association`.
- **El libro en la pantalla del teléfono** (widget) y, en el iPhone, pasar las páginas adentro del aviso, como ya se hace en Android: las dos piden una extensión de Apple. La siguiente versión.
