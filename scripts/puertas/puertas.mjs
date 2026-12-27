// Las doce puertas del lunes (C1030): su pregunta, sus tres botones (1 poca energía · 2 la cabeza revuelta · 3 con ganas) y lo primero que contesta Triggui.
// Para sumar una: escríbela aquí (el eco tiene que ir bien con la frase, la melodía y el reto; si no, dile sus `regalos`), dibuja sus tres bloques en
// bloques.mjs (I y C) y corre, en este orden: mide-dibujos.mjs (y pega su tabla), arma.mjs, app.mjs, imagenes.mjs whatsapp e imagenes.mjs correo. En el Apps Script,
// puCrearPlantillas() para que Meta la revise; en triggui.com, node scripts/construye.mjs --preguntas. Lo cuidan experiments/whatsapp/prueba-whatsapp.js y
// scripts/test-pregunta-de-la-semana.mjs.
// `en`: la misma pregunta en inglés, dicha como se diría allá, no traducida palabra por palabra. `acento`: la palabra o el grupo
// corto que lleva el color, escogido por lo que dice y no por su lugar (Badir, 27 de diciembre de 2026, 00:30; scripts/acento/). La enseña la app; el WhatsApp, el correo y la portada en inglés siguen con el libro de la semana (C1042).
// El orden es el del calendario, un lunes cada una desde el 28 de diciembre de 2026. «¿Por qué camino vas hoy?» no cae en 8 de marzo: «Derecho, sin tráfico»
// no va con ese día. Si el calendario se mueve, se vuelve a mirar (la prueba lo cuida en su primera vuelta).
export const PUERTAS = {
  'como-llegas': { pregunta: '¿Cómo llegas hoy?', acento: 'llegas', toques: ['Con cansancio', 'Con mil cosas', 'Con ganas'], ecos: ['Entonces hoy va despacio.', 'Entonces hoy va una sola.', 'Entonces va con todo.'],
    en: { pregunta: 'How are you showing up today?', acento: 'showing up', toques: ['Tired', 'Juggling a lot', 'Ready to go'], ecos: ['Then let\'s go slow today.', 'Then just one thing today.', 'Then let\'s go all in.'] } },
  'clima': { pregunta: '¿Qué clima traes por dentro?', acento: 'clima', toques: ['Nublado', 'Con mucho viento', 'Soleado'], ecos: ['Con nubes se lee más rico.', 'Que el viento te pase la página.', 'Buen día para abrir algo.'],
    en: { pregunta: 'What\'s the weather like inside you?', acento: 'weather', toques: ['Cloudy', 'Very windy', 'Sunny'], ecos: ['Clouds make reading cozier.', 'Let the wind turn the page.', 'A good day to open something.'] } },
  'cabeza': { pregunta: '¿Cómo está tu cabeza hoy?', acento: 'tu cabeza', toques: ['En modo avión', 'Con veinte pestañas', 'Despejada'], ecos: ['Buen modo para leer.', 'Cierra diecinueve.', 'Aprovecha la vista.'],
    en: { pregunta: 'How\'s your mind today?', acento: 'your mind', toques: ['In airplane mode', 'Twenty tabs open', 'Clear skies'], ecos: ['Good mode for reading.', 'Close nineteen.', 'Enjoy the view.'] } },
  'cancion': { pregunta: '¿Qué canción suena hoy en tu cabeza?', acento: 'canción', toques: ['Una muy lenta', 'Tres a la vez', 'Una para bailar'], ecos: ['Entonces sin prisa.', 'Bájale a dos.', 'Súbele.'], regalos: ['frase', 'reto'],
    en: { pregunta: 'What song is stuck in your head?', acento: 'song', toques: ['A really slow one', 'Three at once', 'One to dance to'], ecos: ['No rush, then.', 'Turn two of them down.', 'Turn it up.'] } },
  'cafe': { pregunta: '¿Cómo va tu café?', acento: 'tu café', toques: ['Ya van tres', 'Se me enfrió', 'Recién hecho'], ecos: ['Que el cuarto sea un libro.', 'Caliéntalo. Esto dura treinta segundos.', 'Ya solo falta el libro.'],
    en: { pregunta: 'How\'s your coffee going?', acento: 'your coffee', toques: ['On my third', 'Gone cold', 'Freshly made'], ecos: ['Make the fourth one a book.', 'Warm it up. This takes thirty seconds.', 'All it needs is a book.'] } },
  'color': { pregunta: '¿De qué color amaneciste?', acento: 'color', toques: ['De azul', 'De rojo', 'De amarillo'], ecos: ['Al azul le va bien esto.', 'Para bajarle un tono.', 'Se te nota.'],
    en: { pregunta: 'What color is your mood today?', acento: 'color', toques: ['Blue', 'Red', 'Yellow'], ecos: ['Blue and books go well together.', 'Let\'s bring it down a shade.', 'It shows.'] } },
  'pila': { pregunta: '¿Cuánta pila traes hoy?', acento: 'pila', toques: ['Casi nada', 'Se me va muy rápido', 'Completa'], ecos: ['Esto no gasta: carga.', 'Cierra lo que no estás usando.', 'Úsala en algo tuyo.'],
    en: { pregunta: 'How\'s your battery today?', acento: 'your battery', toques: ['Almost empty', 'Draining fast', 'Fully charged'], ecos: ['This doesn\'t use battery. It charges you.', 'Close what you\'re not using.', 'Use it on something of your own.'] } },
  'animal': { pregunta: '¿Qué animal eres hoy?', acento: 'animal', toques: ['Un oso con sueño', 'Un colibrí', 'Un león'], ecos: ['Los osos saben lo que hacen.', 'Hasta el colibrí se posa.', 'Ruge bajito: hay quien está leyendo.'],
    en: { pregunta: 'What animal are you today?', acento: 'animal', toques: ['A sleepy bear', 'A busy bird', 'A lion'], ecos: ['Bears know what they\'re doing.', 'Even hummingbirds stop to rest.', 'Roar softly: someone is reading.'] } },
  'mar': { pregunta: 'Si hoy fueras el mar, ¿cómo estarías?', acento: 'el mar', toques: ['En calma y hondo', 'Con mucho oleaje', 'Con buen viento'], ecos: ['En lo hondo está lo bueno.', 'Abajo de las olas hay calma.', 'Levanta la vela.'],
    en: { pregunta: 'If you were the sea today, how would you be?', acento: 'the sea', toques: ['Calm and deep', 'Lots of waves', 'With a good wind'], ecos: ['The good stuff is deep down.', 'Below the waves, it\'s calm.', 'Raise the sail.'] } },
  'camino': { pregunta: '¿Por qué camino vas hoy?', acento: 'camino', toques: ['Cuesta arriba', 'Dando vueltas', 'Derecho, sin tráfico'], ecos: ['Descansa tantito en esta piedra.', 'Dando vueltas también se conoce.', 'Disfrútalo: casi nunca pasa.'],
    en: { pregunta: 'What road are you on today?', acento: 'road', toques: ['Uphill', 'Going in circles', 'Straight, no traffic'], ecos: ['Sit on this rock for a bit.', 'You see more going in circles.', 'Enjoy it: it hardly ever happens.'] } },
  'hora': { pregunta: '¿Qué hora es adentro de ti?', acento: 'adentro de ti', toques: ['Las tres de la mañana', 'Hora pico', 'Las diez de la mañana'], ecos: ['Baja la luz. Con esto basta.', 'Oríllate treinta segundos.', 'Tu mejor hora. Dásela a esto.'],
    en: { pregunta: 'What time is it inside you?', acento: 'inside you', toques: ['Three in the morning', 'Rush hour', 'Ten in the morning'], ecos: ['Dim the lights. This is enough.', 'Pull over for thirty seconds.', 'Your best hour. Give it to this.'] } },
  'regalo': { pregunta: '¿Qué te caería bien hoy?', acento: 'te caería bien', toques: ['Una pausa', 'Un poco de orden', 'Un empujón'], ecos: ['Concedida.', 'Empieza por una cosa.', 'Va.'],
    en: { pregunta: 'What would do you good today?', acento: 'do you good', toques: ['A pause', 'A bit of order', 'A little push'], ecos: ['Granted.', 'Start with one thing.', 'You got it.'] } }
};
