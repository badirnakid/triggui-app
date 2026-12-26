// Las doce puertas del lunes (C1030): su pregunta, sus tres botones (1 poca energía · 2 la cabeza revuelta · 3 con ganas) y lo primero que contesta Triggui.
// Para sumar una: escríbela aquí (el eco tiene que ir bien con la frase, la melodía y el reto; si no, dile sus `regalos`), dibuja sus tres bloques en
// bloques.mjs (I y C) y corre, en este orden: mide-dibujos.mjs (y pega su tabla), arma.mjs, app.mjs, imagenes.mjs whatsapp e imagenes.mjs correo. En el Apps Script,
// puCrearPlantillas() para que Meta la revise; en triggui.com, node scripts/construye.mjs --preguntas. Lo cuidan experiments/whatsapp/prueba-whatsapp.js y
// scripts/test-pregunta-de-la-semana.mjs.
export const PUERTAS = {
  'como-llegas': { pregunta: '¿Cómo llegas hoy?', toques: ['Con cansancio', 'Con mil cosas', 'Con ganas'], ecos: ['Entonces hoy va despacio.', 'Entonces hoy va una sola.', 'Entonces va con todo.'] },
  'clima': { pregunta: '¿Qué clima traes por dentro?', toques: ['Nublado', 'Con mucho viento', 'Soleado'], ecos: ['Con nubes se lee más rico.', 'Que el viento te pase la página.', 'Buen día para abrir algo.'] },
  'cabeza': { pregunta: '¿Cómo está tu cabeza hoy?', toques: ['En modo avión', 'Con veinte pestañas', 'Despejada'], ecos: ['Buen modo para leer.', 'Cierra diecinueve.', 'Aprovecha la vista.'] },
  'cancion': { pregunta: '¿Qué canción suena hoy en tu cabeza?', toques: ['Una muy lenta', 'Tres a la vez', 'Una para bailar'], ecos: ['Entonces sin prisa.', 'Bájale a dos.', 'Súbele.'], regalos: ['frase', 'reto'] },
  'cafe': { pregunta: '¿Cómo va tu café?', toques: ['Ya van tres', 'Se me enfrió', 'Recién hecho'], ecos: ['Que el cuarto sea un libro.', 'Caliéntalo. Esto dura treinta segundos.', 'Ya solo falta el libro.'] },
  'color': { pregunta: '¿De qué color amaneciste?', toques: ['De azul', 'De rojo', 'De amarillo'], ecos: ['Al azul le va bien esto.', 'Para bajarle un tono.', 'Se te nota.'] },
  'pila': { pregunta: '¿Cuánta pila traes hoy?', toques: ['Casi nada', 'Se me va muy rápido', 'Completa'], ecos: ['Esto no gasta: carga.', 'Cierra lo que no estás usando.', 'Úsala en algo tuyo.'] },
  'animal': { pregunta: '¿Qué animal eres hoy?', toques: ['Un oso con sueño', 'Un colibrí', 'Un león'], ecos: ['Los osos saben lo que hacen.', 'Hasta el colibrí se posa.', 'Ruge bajito: hay quien está leyendo.'] },
  'mar': { pregunta: 'Si hoy fueras el mar, ¿cómo estarías?', toques: ['En calma y hondo', 'Con mucho oleaje', 'Con buen viento'], ecos: ['En lo hondo está lo bueno.', 'Abajo de las olas hay calma.', 'Levanta la vela.'] },
  'hora': { pregunta: '¿Qué hora es adentro de ti?', toques: ['Las tres de la mañana', 'Hora pico', 'Las diez de la mañana'], ecos: ['Baja la luz. Con esto basta.', 'Oríllate treinta segundos.', 'Tu mejor hora. Dásela a esto.'] },
  'camino': { pregunta: '¿Por qué camino vas hoy?', toques: ['Cuesta arriba', 'Dando vueltas', 'Derecho, sin tráfico'], ecos: ['Descansa tantito en esta piedra.', 'Dando vueltas también se conoce.', 'Disfrútalo: casi nunca pasa.'] },
  'regalo': { pregunta: '¿Qué te caería bien hoy?', toques: ['Una pausa', 'Un poco de orden', 'Un empujón'], ecos: ['Concedida.', 'Empieza por una cosa.', 'Va.'] }
};
