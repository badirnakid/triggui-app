// La pregunta de la semana para Kids (C1036; go de Badir, 26 de diciembre de 2026, 18:31 y 18:52): el mismo tema, el mismo lunes y los mismos tres ánimos que la de adultos,
// dicha para niñas y niños de 3 a 8 años. La lee en voz alta un adulto; quien todavía no lee se guía por el dibujo, así que el dibujo tiene que decir lo mismo que la palabra.
// Lo que contesta Triggui juega, no enseña: sin moralejas, sin sustos y sin nada que un niño pueda copiar y lastimarse. Los botones, de 25 letras o menos en español y 20 en inglés.
import { F } from './bloques.mjs';
export const KIDS = {
  'como-llegas': { pregunta: '¿Cómo llegas hoy?', toques: ['Con sueño', 'Como remolino', 'Con ganas de jugar'], ecos: ['Entonces un cuento quedito.', 'Da otra vuelta y siéntate aquí.', '¡Entonces a jugar con un cuento!'],
    en: { pregunta: 'How are you today?', toques: ['Sleepy', 'Like a whirlwind', 'Ready to play'], ecos: ['Then a story in a soft voice.', 'One more spin, then sit right here.', 'Then let\'s play with a story!'] } },
  'clima': { pregunta: '¿Qué clima hay dentro de ti?', toques: ['Nublado', 'Con mucho viento', 'Soleado'], ecos: ['Con nubes se lee más rico.', 'Que el viento te pase la página.', '¡Día perfecto para abrir un cuento!'],
    en: { pregunta: 'What\'s the weather like inside you?', toques: ['Cloudy', 'Very windy', 'Sunny'], ecos: ['Clouds make stories cozier.', 'Let the wind turn the page.', 'A perfect day to open a story!'] } },
  'cabeza': { pregunta: '¿Dónde anda tu cabeza hoy?', toques: ['En las nubes', 'En mil juegos', 'Bien despierta'], ecos: ['En las nubes también se lee.', 'Atrapa uno. Los demás te esperan.', 'Con esa luz se lee muy bien.'],
    en: { pregunta: 'Where is your head today?', toques: ['Up in the clouds', 'In a thousand games', 'Wide awake'], ecos: ['You can read up there too.', 'Catch one. The rest will wait.', 'That\'s a great light to read by.'] } },
  'cancion': { pregunta: '¿Qué canción suena en tu cabeza?', toques: ['Una de cuna', 'Tres a la vez', 'Una para bailar'], ecos: ['Shhh, que la oiga el libro.', 'Escoge una y cántala.', '¡Súbele y da una vuelta!'],
    en: { pregunta: 'What song is playing in your head?', toques: ['A lullaby', 'Three at once', 'One to dance to'], ecos: ['Shhh, let the book hear it too.', 'Pick one and sing it.', 'Turn it up and take a spin!'] } },
  'cafe': { pregunta: '¿A qué sabe tu día?', toques: ['A leche tibia', 'A limón con chile', 'A helado'], ecos: ['Rico para acurrucarse.', 'Uy, pica. Dale un trago al cuento.', '¡Ábrelo antes de que se derrita!'],
    en: { pregunta: 'What does your day taste like?', toques: ['Warm milk', 'Super sour lemon', 'Ice cream'], ecos: ['Just right for snuggling.', 'Ooh, tangy! Take a sip of story.', 'Open it before it melts!'] } },
  'color': { pregunta: '¿De qué color amaneciste?', toques: ['De azul', 'De rojo', 'De amarillo'], ecos: ['Azul, como el mar cuando duerme.', 'Rojo volcán: sóplale despacito.', 'Amarillo sol. ¡Se te nota!'],
    en: { pregunta: 'What color are you today?', acento: 2, toques: ['Blue', 'Red', 'Yellow'], ecos: ['Blue, like the sea when it sleeps.', 'Volcano red. Blow on it slowly.', 'Sunny yellow. It shows!'] } },
  'pila': { pregunta: '¿Cuánta pila traes hoy?', toques: ['Casi nada', 'Se me va en brincos', 'Toda'], ecos: ['Los cuentos también recargan.', 'Que brinque aquí, página por página.', '¡Préstale tantita al libro!'],
    en: { pregunta: 'How much battery do you have today?', toques: ['Almost none', 'It keeps jumping', 'All of it'], ecos: ['Stories recharge you too.', 'Let it jump here, page by page.', 'Lend a little to the book!'] } },
  'animal': { pregunta: '¿Qué animal eres hoy?', toques: ['Un oso con sueño', 'Un colibrí', 'Un león'], ecos: ['Hazle un lugarcito al libro en tu cueva.', 'Hasta el colibrí se para a descansar.', 'Ruge bajito: el cuento va a empezar.'],
    en: { pregunta: 'What animal are you today?', acento: 1, toques: ['A sleepy bear', 'A busy bird', 'A lion'], ecos: ['Make room in your cave for a book.', 'Even hummingbirds stop to rest.', 'Roar softly: the story is about to start.'] } },
  'mar': { pregunta: 'Si fueras el mar, ¿cómo estarías?', toques: ['Quietecito', 'Con muchas olas', 'Listo para navegar'], ecos: ['Shhh, los peces están leyendo.', 'Súbete a una: va hacia un cuento.', '¡Todos a bordo!'],
    en: { pregunta: 'If you were the sea, how would you be?', acento: 4, toques: ['Very still', 'Full of waves', 'Ready to sail'], ecos: ['Shhh, the fish are reading.', 'Hop on one. It goes to a story.', 'All aboard!'] } },
  'camino': { pregunta: '¿Por qué camino vas hoy?', toques: ['Subiendo la montaña', 'Dando vueltas', 'Derechito a jugar'], ecos: ['Aquí hay una piedra para sentarse.', 'Dando vueltas se encuentran cosas.', '¡Lleva un libro en la mochila!'],
    en: { pregunta: 'What road are you on today?', acento: 1, toques: ['Up the mountain', 'Round and round', 'Straight to playtime'], ecos: ['Here\'s a rock to sit on.', 'You find things going round and round.', 'Pack a book in your backpack!'] } },
  'hora': { pregunta: '¿Qué hora es dentro de ti?', toques: ['Hora de la siesta', 'Hora de las prisas', 'Hora del recreo'], ecos: ['Cinco minutitos más, con cuento.', 'El reloj también se sienta a leer.', '¡Ya sonó la campana!'],
    en: { pregunta: 'What time is it inside you?', toques: ['Nap time', 'Rush time', 'Recess'], ecos: ['Five more minutes, with a story.', 'Even clocks sit down to read.', 'The bell just rang!'] } },
  'regalo': { pregunta: '¿Qué te gustaría hoy?', toques: ['Un abrazo', 'Un escondite', 'Una aventura'], ecos: ['Aquí va uno, hecho de palabras.', 'Un libro abierto es un techo.', 'Empieza en la página uno.'],
    en: { pregunta: 'What would you like today?', acento: 1, toques: ['A hug', 'A hiding place', 'An adventure'], ecos: ['Here\'s one made of words.', 'An open book makes a good roof.', 'It starts on page one.'] } }
};

// Los colores de Kids en la app (css/triggui-kids-overlay.css): planos y con orilla negra, como un libro para colorear. Siempre en el mismo orden: frío para el sueño, rosa para el
// remolino y amarillo para las ganas; el frío se turna entre morado y turquesa. La semana del color usa azul y rojo de verdad.
const MORADO = '#9B6BFF', TURQUESA = '#14C7DA', ROSA = '#FF6B9D', AMARILLO = '#FFD60A';
export const TINTA_K = '#000000';
export const CK = Object.fromEntries(Object.keys(KIDS).map((k, i) => [k, k === 'color' ? ['#3D9BFF', '#FF5148', AMARILLO] : [(i < 5 ? i : i + 1) % 2 ? TURQUESA : MORADO, ROSA, AMARILLO]]));

// Los dibujos, para colorear: c = figura cerrada (blanca, con su línea); t = solo la línea; n = negro. En la misma caja de 240 x 240 que los de adultos.
const rayos = (cx, cy, r1, r2, n) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n - Math.PI / 2; return `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)} L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(cy + r2 * Math.sin(a)).toFixed(1)}`; }).join(' ');
const estrella = (cx, cy, r, n = 5, f = .45) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * f : r; return `${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`; }).join(' L') + ' Z';
const espiral = (() => { let d = ''; for (let i = 0; i <= 150; i++) { const a = i / 150 * 2 * Math.PI * 2.75, r = 8 + 88 * i / 150; d += (i ? 'L' : 'M') + (120 + r * Math.cos(a)).toFixed(1) + ' ' + (120 + r * Math.sin(a)).toFixed(1) + ' '; } return d; })();
const melena = (() => { let d = ''; const n = 12; for (let i = 0; i < n; i++) { const a0 = i * 2 * Math.PI / n, a1 = (i + 1) * 2 * Math.PI / n, p = (a) => `${(120 + 88 * Math.cos(a)).toFixed(1)} ${(120 + 88 * Math.sin(a)).toFixed(1)}`; d += (i ? '' : `M${p(a0)} `) + `A24 24 0 0 1 ${p(a1)} `; } return d + 'Z'; })();
const nube = 'M74 184 A46 46 0 0 1 66 93 A62 62 0 0 1 184 92 A47 47 0 0 1 176 184 Z';
const nota = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e}) rotate(6)"><ellipse class="n" cx="0" cy="0" rx="21" ry="16" transform="rotate(-20)"/><path class="t" d="M19 -6 V-92 C24 -70 52 -66 46 -34"/></g>`;
const taza = '<path class="c" d="M50 104 H178 V156 A50 50 0 0 1 128 206 H100 A50 50 0 0 1 50 156 Z"/><path class="t" d="M178 120 H192 A24 24 0 0 1 192 168 H177"/><path class="t" d="M90 78 C78 64 102 54 90 36 M138 78 C126 64 150 54 138 36"/>';
export const IK = {
  'como-llegas': [`<path class="c" d="M150 34 A92 92 0 1 0 210 150 A74 74 0 0 1 150 34 Z"/><path class="c" d="${estrella(196, 58, 24)}"/>`, `<path class="t" d="${espiral}"/>`, `<circle class="c" cx="120" cy="120" r="46"/><path class="t" d="${rayos(120, 120, 72, 104, 8)}"/>`],
  'clima': [`<path class="c" d="${nube}"/>`, '<path class="t" d="M14 92 H140 A32 32 0 1 0 108 60 M14 132 H188 A34 34 0 1 1 154 166 M14 172 H100"/>', `<circle class="c" cx="120" cy="120" r="56"/><path class="t" d="${rayos(120, 120, 80, 106, 12)}"/>`],
  'cabeza': ['<path class="c" d="M120 14 C168 14 200 48 200 92 C200 134 160 158 146 180 H94 C80 158 40 134 40 92 C40 48 72 14 120 14 Z"/><path class="t" d="M120 14 C92 48 92 138 110 180 M120 14 C148 48 148 138 130 180"/><path class="c" d="M100 200 H140 V226 A6 6 0 0 1 134 232 H106 A6 6 0 0 1 100 226 Z"/><path class="t" d="M96 180 L100 200 M144 180 L140 200"/>',
    `<circle class="c" cx="62" cy="62" r="40"/><path class="c" d="M176 20 L222 100 H130 Z"/><path class="c" d="M24 146 H92 V214 H24 Z"/><path class="c" d="${estrella(176, 178, 54)}"/>`,
    `<path class="c" d="M120 26 A66 66 0 0 1 158 146 C148 154 146 164 146 176 H94 C94 164 92 154 82 146 A66 66 0 0 1 120 26 Z"/><path class="t" d="M102 104 L120 122 L138 104 M120 122 V176 M98 196 H142 M108 216 H132 M22 92 H36 M218 92 H204 M48 20 L58 30 M192 20 L182 30"/>`],
  'cancion': [`<path class="c" d="M112 40 A88 88 0 1 0 206 158 A72 72 0 0 1 112 40 Z"/>${nota(168, 112, .92)}`, nota(48, 196) + nota(124, 130) + nota(186, 214), '<path class="t" d="M88 178 V62 L186 40 V156 M88 94 L186 72"/><ellipse class="n" cx="67" cy="180" rx="24" ry="18" transform="rotate(-20 67 180)"/><ellipse class="n" cx="165" cy="158" rx="24" ry="18" transform="rotate(-20 165 158)"/><path class="t" d="M34 60 q-16 24 0 48 M220 60 q16 24 0 48"/>'],
  'cafe': [taza, `<circle class="c" cx="120" cy="120" r="98"/><circle class="t" cx="120" cy="120" r="74"/><path class="t" d="${rayos(120, 120, 0, 74, 8)}"/>`, '<path class="c" d="M66 118 L120 230 L174 118 Z"/><path class="t" d="M87 161 L136 196 M153 161 L104 196"/><path class="c" d="M60 118 A60 60 0 1 1 180 118 A15 15 0 0 1 150 118 A15 15 0 0 1 120 118 A15 15 0 0 1 90 118 A15 15 0 0 1 60 118 Z"/><circle class="c" cx="120" cy="38" r="17"/>'],
  'color': ['', '', ''],
  'pila': ['<rect class="c" x="14" y="66" width="190" height="108" rx="24"/><path class="t" d="M224 102 V138"/><rect class="n" x="36" y="88" width="24" height="64" rx="7"/>', '<rect class="c" x="14" y="66" width="190" height="108" rx="24"/><path class="t" d="M224 102 V138"/><path class="c" d="M130 26 L66 130 H104 L88 214 L154 108 H116 Z"/>', '<rect class="c" x="14" y="66" width="190" height="108" rx="24"/><path class="t" d="M224 102 V138"/><rect class="n" x="36" y="88" width="40" height="64" rx="7"/><rect class="n" x="89" y="88" width="40" height="64" rx="7"/><rect class="n" x="142" y="88" width="40" height="64" rx="7"/>'],
  'animal': ['<circle class="c" cx="56" cy="62" r="30"/><circle class="c" cx="184" cy="62" r="30"/><circle class="c" cx="120" cy="124" r="86"/><path class="t" d="M72 112 q14 14 28 0 M140 112 q14 14 28 0"/><ellipse class="n" cx="120" cy="146" rx="18" ry="13"/><path class="t" d="M120 158 V172"/>',
    '<path class="t" d="M66 88 L8 74 M126 180 L150 226 M126 180 L128 228"/><path class="c" d="M66 86 C80 66 106 66 118 84 C150 100 158 140 128 182 C124 150 104 134 84 120 C70 112 62 100 66 86 Z"/><path class="c" d="M112 96 C130 50 172 24 226 20 C222 66 178 104 134 118 Z"/><circle class="n" cx="87" cy="91" r="7"/>',
    `<path class="c" d="${melena}"/><circle class="c" cx="120" cy="120" r="60"/><circle class="n" cx="98" cy="108" r="8"/><circle class="n" cx="142" cy="108" r="8"/><path class="n" d="M105 126 H135 L120 143 Z"/><path class="t" d="M120 142 V151 M101 151 q9.500 12 19 0 q9.500 12 19 0"/>`],
  'mar': ['<circle class="c" cx="120" cy="66" r="44"/><path class="t" d="M14 136 H226 M56 174 H184 M92 212 H148"/>', '<path class="t" d="M10 92 C40 92 46 48 78 48 C102 48 108 70 96 84 M96 92 C126 92 132 48 164 48 C188 48 194 70 182 84 M182 92 H230 M10 150 q36.7 -44 73.4 0 t73.4 0 t73.4 0 M10 196 q36.7 -44 73.4 0 t73.4 0 t73.4 0"/>', '<path class="c" d="M112 18 V148 H28 Z"/><path class="c" d="M134 44 V148 H208 Z"/><path class="c" d="M20 174 H220 L190 218 H50 Z"/>'],
  'camino': ['<path class="t" d="M118 78 V18"/><path class="c" d="M118 18 L164 35 L118 52 Z"/><path class="c" d="M12 212 L118 74 L150 114 L228 212 Z"/>', '<path class="t" d="M14 196 H112 C190 196 206 84 134 84 C74 84 82 176 142 176 C186 176 204 150 222 124"/><path class="n" d="M238 84 L234 140 L194 112 Z"/>', '<path class="c" d="M90 22 H150 L216 218 H24 Z"/><path class="t" d="M120 46 V70 M120 102 V134 M120 166 V204"/>'],
  'hora': ['<path class="t" d="M14 124 H98 L14 220 H98 M116 66 H176 L116 134 H176 M190 18 H230 L190 64 H230"/>', '<path class="t" d="M70 186 L52 214 M170 186 L188 214 M120 58 V42 M104 40 H136 M18 118 q-12 22 0 44 M222 118 q12 22 0 44"/><circle class="c" cx="64" cy="66" r="26"/><circle class="c" cx="176" cy="66" r="26"/><circle class="c" cx="120" cy="132" r="74"/><path class="t" d="M120 90 V134 L148 150"/>', '<path class="c" d="M150 12 L214 84 L134 170 L74 74 Z"/><path class="t" d="M150 12 L134 170 M74 74 L214 84 M134 170 C120 196 96 180 84 200 C74 218 50 206 34 226"/><path class="c" d="M100 178 L112 200 L86 206 Z"/>'],
  'regalo': ['<path class="c" d="M120 214 C40 158 14 118 14 80 A50 50 0 0 1 120 60 A50 50 0 0 1 226 80 C226 118 200 158 120 214 Z"/>', '<path class="t" d="M106 14 L120 38 L134 14 M6 212 H234"/><path class="c" d="M120 38 L218 212 H22 Z"/><path class="n" d="M120 104 L158 212 H82 Z"/>', '<path class="t" d="M104 198 V224 M120 204 V234 M136 198 V224"/><path class="c" d="M82 118 L46 166 V196 L86 176 Z"/><path class="c" d="M158 118 L194 166 V196 L154 176 Z"/><path class="c" d="M120 8 C156 40 164 84 162 122 C161 146 158 166 154 184 H86 C82 166 79 146 78 122 C76 84 84 40 120 8 Z"/><circle class="c" cx="120" cy="94" r="21"/>']
};
// El lado largo de cada dibujo, 220 de sus 240 unidades, y su centro a la vista en el centro: lo mide mide-dibujos.mjs tabla kids. La línea es la de la orilla del bloque, F⁻⁸ de su ancho.
export const AJUSTE_K = {
  'como-llegas': [[1.115,-21.448,-11.842],[1.146,-7.42,-11.297],[1.01,-1.158,-1.153]],
  'clima': [[1.113,-17.948,-14.049],[1.01,-0.324,1.555],[0.991,1.137,1.144]],
  'cabeza': [[0.962,4.593,4.818],[1.023,-6.905,-6.477],[1.071,-8.565,-3.613]],
  'cancion': [[1.135,-22.785,-20.887],[1.023,-19.121,-22.924],[1.041,-12.677,-1.213]],
  'cafe': [[1.235,-42.071,-35.141],[1.01,-1.216,-1.241],[1.005,-0.572,-5.818]],
  'color': [null,null,null],
  'pila': [[1,6.864,-0.012],[1,2.86,0.07],[1,3.486,-0.008]],
  'animal': [[1.064,-7.649,-4.047],[0.963,1.789,7.385],[1.022,-2.631,-3.222]],
  'mar': [[0.991,1.134,1.941],[0.953,5.196,-6.167],[1.05,-5.61,-12.592]],
  'camino': [[0.972,2.536,-2.061],[0.959,-6.885,-15.797],[1.073,-8.791,-16.099]],
  'hora': [[0.972,2.467,4.082],[0.971,3.222,0.597],[0.981,-4.585,6.85]],
  'regalo': [[0.916,10.104,21.054],[0.921,9.468,1.017],[0.931,8.304,3.22]]
};
export const dibujoK = (k, i, a = (AJUSTE_K[k] || [])[i] || [1, 0, 0]) => IK[k][i] ? `<g transform="translate(${a[1]} ${a[2]}) scale(${a[0]})" stroke-width="${Math.round(16000 / F / a[0]) / 1000}">${IK[k][i]}</g>` : '';
// Lo que cambia de la REGLA de bloques.mjs: el dibujo cabe en un círculo de F⁻¹ del ancho (en adultos, 2·F⁻³), para que lo lea quien todavía no lee, y el bloque lleva su orilla negra, F⁻⁸.
export const REGLA_K = { dibujok: F ** -1 * 240 / 220, orla: F ** -8 };
export const TRAZOS_K = '.t{fill:none;stroke:#000;stroke-linecap:round;stroke-linejoin:round}.c{fill:#fff;stroke:#000;stroke-linecap:round;stroke-linejoin:round}.n{fill:#000}';
