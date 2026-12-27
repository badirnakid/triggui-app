/* ✍️ entiende.js · 26 de diciembre de 2026
 * Lo que uno escribe en Triggui lleva a un libro que sí le queda. Es un mapa hecho a mano, libro por libro:
 *   1. si escribió un título o un autor, ese libro;
 *   2. si habló de algo (dormir, dinero, un pleito, un hijo), los libros de ese tema;
 *   3. si dijo cómo está («triste», «estresado», «feliz»), los mismos libros que con un toque en la pregunta de la semana.
 * No repite libro en el mismo aparato mientras haya otro. Lo que no conoce lo contesta el motor de siempre, y si este archivo no llega, también.
 * Quien escribe que ya no quiere vivir no pasa por aquí: TrigguiAyuda contesta antes.
 * Los libros se nombran como empieza su título, sin acentos. Lo cuida scripts/test-entiende.mjs. */
(function (w) {
  'use strict';
  function norma(t) { return ' ' + String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`´]/g, '').replace(/([a-z])\1{2,}/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
  /** Si solo mandó caritas, lo que dicen. */
  var CARAS = [[/[😢😭😞😔☹🙁😟🥺💔😿]/u, 'triste'], [/[😡😠🤬👿]/u, 'enojado'], [/[😴🥱😪💤]/u, 'cansado'], [/[😰😱😨😬🤯😵😖😣]/u, 'ansioso'], [/[🤒🤧🤕🤢]/u, 'enfermo'], [/[😐😑😶🫤🤷]/u, 'meh'], [/[😀😃😄😁😆😊🙂😍🥰🤩😎🥳😌❤👍🙌🔥💪✨☀]/u, 'feliz']];
  function letras(q) { if (norma(q).trim()) return q; for (var i = 0; i < CARAS.length; i++) if (CARAS[i][0].test(String(q || ''))) return CARAS[i][1]; return q; }
  function patron(s) { return new RegExp(' (?:' + s.replace(/\*/g, '[a-z0-9]*') + ')(?= )'); }

  // [en español, en inglés, sus libros, 1 si es un tema suave: gana el ánimo cuando también lo dijo; 2 si es delicado: solo sus libros, sin mezclar]. De lo más preciso a lo más general.
  var TEMAS = [
    ['me (pega|pego|golpea|golpeo|maltrata|maltrato|amenaza|acosa|insulta|humilla)|maltrato|violencia|violento|abuso*|abusiv*|abusaron|acoso', '(hits|hit|beats|beat|threatens|abuses|abused|harasses|humiliates) me|abus*|violen*|harass*', 'los dones de|carta desde|el gato que', 2],
    ['para (mi|un|una|el|la) (mama|papa|novi[oa]|espos[oa]|amig[oa]|herman[oa]|abuel[oa]|suegr[oa]|ti[oa]|hij[oa]|maestr[oa]|jef[ea]|regalo)|regal*|cumpleanos', 'for (my|a|an) (mom|mother|dad|father|boyfriend|girlfriend|wife|husband|friend|sister|brother|grand[a-z]*|son|daughter|teacher|boss|gift)|gift*|birthday', 'carta desde|los 5 tipos|el gato que|frida|101 experiencias|suficiente|el alquimista|the last'],
    ['(se )?(me )?murio|murieron|fallec*|luto|duelo|perdi a (mi|un|una)|funeral|velorio', 'died|passed away|grief|griev*|mourn*|funeral|lost my (mom|mother|dad|father|husband|wife|son|daughter|friend|brother|sister|grand[a-z]*|dog|cat|baby)', 'opcion b|el hombre en busca|carta desde|ganbatte', 2],
    ['tengo (mucho )?sueno|con (mucho )?sueno|sueno(?= $)|dormir|duerm*|dormid*|insomni*|desvel*|pesadill*', 'sleep*|insomnia|awake|nightmare*', 'por que dormimos|los 5 cambios|no te creas|el valor del silencio|carta desde'],
    ['corrieron|despidieron|desemple*|sin (trabajo|chamba|empleo)|perdi (mi|el) (trabajo|empleo)|renunci*', 'fired|laid off|unemployed|lost my job|quit my job|jobless', 'la vaca|el obstaculo|the pursuit|tengo algo|adaptarse|rompe con'],
    ['hablar en publico|presentaci*|exponer|exposicion|discurso*|entrevista*|brindis|dar una platica', 'public speaking|speak in public|presentation*|speech*|interview*|toast', 'pitch perfect|words that|los secretos de|en pocas|supercomunicadores|el cuerpo'],
    ['negociar|negociacion*|regate*|aumento|convenc*|persuad*|trato|tratos', 'negotiat*|raise|convinc*|persua*|deal|deals', 'el secreto de la negociacion|esto es personal|think big|supercomunicadores|trabaja duro'],
    ['vend[a-z]+|venta|ventas|cliente*|marketing|mercadotecnia|publicidad|anuncio*|marca|marcas', 'sell*|sales|customer*|client*|marketing|advertis*|brand*', 'vendele|live from|suscritos|words that|contagioso|lovemarks|the only book|small data'],
    ['(invertir|inversi*|invierto|bolsa de valores|finanzas|riqueza|millonari*)', 'invest*|stock market|stocks|wealth*|rich|millionaire*', 'a random|unshakeable|pequeno cerdo|suficiente|los 5 tipos'],
    ['dinero|ahorr*|deud*|debo|no me alcanza|gastos*|gastar|quincena|lana|sueldo', 'money|saving*|save|debt*|broke(?! up)|salary|financ*|budget*|cant afford', 'que te sobre|pequeno cerdo|suficiente|psychonomics|los 5 tipos'],
    ['negocio*|emprend*|empresa*|startup*|changarro|independiz*|freelanc*', 'business*|startup*|entrepreneur*|freelanc*|my own (company|shop|thing)', 'diario emprendedor|que hace alguien|the creators|el sistema clockwork|simplify|crea una|el tallador|bluefishing|el libro de elon'],
    ['lider*|dirijo|dirigir|mi equipo|gerente*|director*|mis empleados', 'lead|leader*|leading|manager*|managing|my team|director*', 'el lider que|ceo human|the meaning|hit refresh|el camino del director|lecciones de liderazgo|pinceladas|principios|detalles'],
    ['terminamos|termin[eo] con (mi|el|ella)|corazon roto|rompi con|rompimos|me (dejo|corto|cortaron|enganaron|engano)( mi)?|mi ex|divorci*|ruptura|separacion|infidel*|traicion*|desamor|(lo|la|te) extrano|extrano (a|mucho|su)', 'broke up|break ?up*|heartbr*|broken heart|my ex|divorc*|cheated|betray*|(miss|missing) (you|him|her|someone|my)', 'amor libertad|una nueva|amar lo que|los dones de|dialogos|el alquimista'],
    ['(me siento|estoy|ando|vivo|quede|sentirme|tan|muy) (muy |tan |bien )?sol[oa]|soledad|sin amigos|no tengo amigos|nadie me (quiere|entiende|escucha)', 'lonely|loneliness|(feel*|im|am|so|all) alone|no friends|nobody (loves|understands|listens to) me', 'amor libertad|carta desde|los dones de|el gato que|tengo algo|supercomunicadores'],
    ['decir(le)? (que )?no|poner limites|limites|se aprovech*|quedar bien|complacer*', 'say(ing)? no|boundar*|people pleas*|advantage of me', 'esencialismo|el poder de la integridad|awakening|los dones de|ruge'],
    ['que diran|que piensan? de mi|lo que piens[ea]n|critic*|juzg*|me importa demasiado|me afecta todo', 'what (people|others|they) think|critici*|judg*|care too much', 'los dones de|el prozac|una nueva|no te creas|ruge|amar lo que'],
    ['discut*|discusion*|pelea*|peleo|pelee|peleamos|pleito*|malentendido*|no me escucha*|no nos entendemos|me grita*|hablar con (mi|el|ella)', 'argu*|fight*|fought|misunderst*|(doesnt|dont|wont) listen|yell*|talk to my|talking to my', 'the next|supercomunicadores|una nueva|el arte de hacer|el cuerpo'],
    ['enoj*|furios*|coraje|rabia|encabron*|emput*|molest[oa]|irritad*|de malas', 'angry|anger|mad|furious|upset|annoy*|irritat*|pissed|rage', 'una nueva|the next|amar lo que|el prozac|la vida secreta'],
    ['no dejo de pensar|pienso demasiado|sobrepens*|darle vueltas|dando vueltas|cabeza (llena|revuelta|hecha un lio)|mil cosas (en la cabeza)?|mente (llena|acelerada)', 'overthink*|cant stop thinking|(head|mind) is (full|racing|spinning)|racing (mind|thoughts)|too many thoughts', 'no te creas|101 reflexiones|el poder del ahora|conciencia|wu wei|en pocas'],
    ['ansi[a-z]+|e?stre[sz]*|ner[vb]i*|angusti*|preocup*|agobi*|abrum*|satura*|rebasad*|panico|tens[oa]|presion*', 'anxi*|stress*|nervous*|worr*|overwhelm*|tense|panic*|pressure*', 'los 5 cambios|como ganarle|no te creas|el prozac|el poder del ahora|ansiedad|piensa como un monje'],
    ['miedo*|temor*|asust*|terror|cobard*', 'afraid|fear*|scared|scary|terrif*|frighten*', 'el alquimista|rompe con|beneath|hay que tener|el obstaculo|excelencia'],
    ['autoestima|insegur*|no valgo|no soy suficiente|impostor*|verguenza|avergon*|pena|me siento fe[oa]|confianza en mi|quererme|valorarme', 'self esteem|self worth|insecur*|not (good )?enough|impostor*|asham*|embarrass*|confidence|love myself', 'los dones de|ruge|el poder de la integridad|una actitud|que hace alguien|despertar a'],
    ['celos*|envidi*|compararme|me comparo', 'jealous*|envy|envious|compar*', 'haz espacio|suficiente|amar lo que|los dones de|amor libertad'],
    ['culpa*|perdon*|rencor*|resenti*|arrepent*|remordimiento*', 'guilt*|forgiv*|grudge*|resent*|regret*', 'amar lo que|una nueva|the next|escribir desde|el maestro'],
    ['(voy|vamos|quiero|queremos) a? ?(ser (papa|mama|papas)|tener un (hijo|bebe))|voy a ser (papa|mama)|embaraz*|esperando (un )?bebe|recien nacid*', 'pregnan*|expecting|(going to be|gonna be|becoming) a (dad|mom|father|mother|parent)|newborn', 'the 1 dad|the importance|etica para|superaprendizaje'],
    ['ser papa|ser mama|bebe|bebes|crianza|criar|hij[oa]|hij[oa]s|adolescen*|mis nin[oa]s|mi nin[oa]|maternidad|paternidad', 'baby|babies|kid|kids|child*|my son|my daughter|parenting|being a (mom|dad|parent)|teen*', 'the importance|the 1 dad|etica para|los dos|superaprendizaje|supercomunicadores'],
    ['enamor*|amor|novi[oa]|pareja|espos[oa]|marido|me caso|me case|boda|casarme|aniversario|cita', 'in love|love story|romance|romantic|boyfriend|girlfriend|partner|husband|wife|wedding|marri*|anniversary|date', 'dialogos|amor libertad|las intermitencias|los 5 tipos|el alquimista|supercomunicadores'],
    ['concentr*|distra*|dispers*|enfoc*|celular|telefono|redes sociales|tdah|pantalla*', 'concentrat*|focus*|distract*|my phone|social media|adhd|screen*', 'el poder de la concentracion|situated|aprender a fluir|el valor del silencio|reducir|conciencia'],
    ['habito*|disciplin*|constan*|procrastin*|poster*|dejar de (fumar|tomar|comer|morder*)|fuerza de voluntad|flojera|floj[oa]|pereza|hueva|weba', 'habit*|disciplin*|consisten*|procrastinat*|willpower|lazy|laziness|(quit|stop) (smoking|drinking)', 'el poder de los habitos|365 days|habla menos|tiende|situated|4 minutos|un ano para'],
    ['madrug*|levantarme temprano|despertar(me)? temprano|por las mananas|lunes', 'wak(e|ing) up early|morning*|early bird|monday*', 'el club de|tiende|365 days|4 minutos|piensa como un monje'],
    ['ocupad*|mucho trabajo|mucha chamba|sin tiempo|no tengo tiempo|falta de tiempo|prisa*|atrasad*|pendientes|productiv*|organizar*|organizad*|agenda', 'busy|no time|time management|hurry|rush*|behind|overwork*|too much work|to do list|productiv*|organiz*|schedule', 'hay tiempo|la lentitud|esencialismo|4 minutos|se tu propio|the algorithm|el efecto checklist'],
    ['frustr*|atorad*|estancad*|bloquead*|no me sale*|nada me sale|fracas*|me equivoqu*|error|errores', 'frustrat*|stuck|blocked|fail*|mistake*|nothing works', 'el obstaculo|adaptarse|the algorithm|principios|piensalo|seis sombreros|la lentitud'],
    ['impacien*|paciencia|desesperad[oa] por|esperar|esperando', 'impatien*|patien*|waiting', 'ganbatte|la lentitud|los 5 cambios|wu wei|un ano para'],
    ['decid*|decision*|indecis*|duda|dudas|dudos*|no se que hacer|escoger|encrucijada', 'decid*|decision*|indecisive|doubt*|choos*|crossroads|dont know what to do', 'el pensamiento estrategico|seis sombreros|como la vida|piensalo|principios|esencialismo|el arte de hacer'],
    ['confund*|confus*|perdid[oa]|sin rumbo|desorient*', 'confus*|(feel*|im|am|so) lost|directionless|unsure', 'too soon|piensalo|las cuatro|el arte de hacer|quien eres|el camino del director'],
    ['sentido de (la|mi) vida|sin sentido|proposito*|vocacion|vaci[oa]|existencial*|para que (vivo|estoy)|crisis', 'meaning|purpose|calling|vocation|empty|emptiness|existential|crisis', 'el hombre en busca|en tu unica|quien eres|the meaning|12 reglas|el monje|maestria'],
    ['enferm*|cancer|quimio*|hospital*|operaron|operacion|en cama|reposo|gripa|convalec*', 'sick|ill|cancer|chemo*|hospital*|surgery|in bed|flu|recovering', 'frida|carta desde|el gato que|ganbatte', 2],
    ['dieta*|bajar de peso|adelgaz*|gord[oa]|mi cuerpo|subi de peso', 'diet*|lose weight|weight|fat|my body', 'la dieta|los dones de|las 6|mindfulness para'],
    ['correr|corredor*|deporte*|ejercicio*|gym|gimnasio|entrenar|entrenamiento|futbol|tenis|nadar|natacion|maraton|atleta*|competencia', 'sport*|running|runner*|exercis*|gym|training|workout|soccer|football|tennis|swim*|marathon|athlet*', 'mindfulness para|rafa|beneath|cant hurt|como aprender|excelencia|bruce lee'],
    ['medit*|respir*|mindfulness|silencio|quietud|calma|calmar*|relajar*|desconect*|necesito paz|paz interior', 'meditat*|breath*|mindful*|silence|quiet|calm down|calm|relaxing|unplug|inner peace', 'wu wei|el valor del silencio|buda|meditacion con|conciencia|el poder del ahora|piensa como un monje'],
    ['creativ*|idea|ideas|inspiracion|imaginacion|innov*|inventar|inventos', 'creativ*|idea|ideas|inspiration|imagination|innovat*|invent*', 'crea una|que buen|seis sombreros|crea y divaga|los secretos de|los habitos secretos|en la cabeza'],
    ['disen*|color|colores|pintar|pintura|dibuj*|fotograf*|museo*|arte|artista*', 'design*|color|colors|colour*|paint*|draw|drawing|photograph*|museum*|art|artist*', 'designers|visual|frida|las leyes de la simp|meditacion con|que buen'],
    ['reir*|risa*|divert*|chist*|humor|gracios*', 'laugh*|fun|funny|humor|humour|joke*|hilarious', 'superpoderes|conversaciones de|una actitud|hay que tener|101 experiencias|steve jobs la'],
    ['abur*', 'bored*|boring', '101 experiencias|max your|parafernalia|conversaciones de|rompe con|las intermitencias'],
    ['curios*|sorprend*|asombr*', 'curious|curiosity|surprise*|wonder', '101 experiencias|parafernalia|a thousand|el pensamiento practico|there are|visual'],
    ['acertijo*|juego*|jugar|rompecabezas|retos', 'puzzle*|game*|riddle*|brain teaser*', 'max your|101 experiencias|el pensamiento practico|como la vida'],
    ['novela*|cuento|cuentos|ficcion|literatura|una historia', 'novel|novels|fiction|literature|a story|short stories', 'las intermitencias|el gato que|el alquimista|el monje|el hombre mas|el lider que'],
    ['poesia|aforismo*|frases', 'poetry|aphorism*|quotes', 'el lecho|frida|101 reflexiones|natural'],
    ['fisica|cuantic*|universo|estrellas|espacio exterior|ciencia|ciencias|cientific*', 'physics|quantum|universe|stars|outer space|science*|scientif*', 'que es la fisica|conversaciones de|einstein|natural|a thousand|sapiens'],
    ['cerebro|neuro*|memoria|psicologia', 'brain|neuro*|memory|psychology', 'tu supercerebro|a thousand|la vida secreta|max your|el viaje al'],
    ['inteligencia artificial|ia|tecnolog*|robot*|computador*|programar|programador*|internet', 'artificial intelligence|ai|technolog*|robot*|computer*|coding|programm*|internet', 'la ola que|superintelligence|guerra de|the algorithm|hit refresh'],
    ['futuro|cambio climatico|humanidad|sociedad|historia del mundo|historia universal|civilizacion*|politic*', 'future|climate|humanity|society|history|civilization*|politic*', 'sapiens|nonzero|what we|la ola que'],
    ['biografia*|vidas|memorias', 'biograph*|memoir*', 'einstein|elon musk|steve jobs la|rafa|the pursuit|beneath|frida'],
    ['filosof*|estoic*|estoicismo|reflexion*|sabiduria|algo profundo|pensar', 'philosoph*|stoic*|reflect*|wisdom|something deep|think', '101 experiencias|etica para|dialogos|piensa como un filosofo|el prozac|natural|el lecho|el obstaculo'],
    ['etica|valores|honest*|integridad|mentir*|mentira*', 'ethic*|values|honest*|integrity|lies|lying', 'etica para|el poder de la integridad|12 reglas|principios'],
    ['dios|jesus|cristo|biblia|rezar|orar|oracion|iglesia|catolic*|cristian*', 'god|jesus|christ*|bible|pray*|church', 'el maestro|el hombre mas|las 25'],
    ['espiritual*|alma|energias|universo me|karma|chaman*|vidas pasadas', 'spiritual*|soul|karma|shaman*|past lives', 'las siete|encuentro|las casualidades|despertar a|buda|espejos|el tallador'],
    ['casualidad*|destino|senal|senales|suerte|coincidencia*', 'coincidence*|fate|destiny|a sign|signs|luck|lucky', 'las casualidades|there are|el alquimista|el cisne'],
    ['agradec*|gratitud|gracias|bendecid*', 'grateful*|gratitude|thankful|thanks|thank you|blessed', 'los 5 tipos|suficiente|carta desde|piensa como un monje|en tu unica|las siete'],
    ['esperanza', 'hope', 'el alquimista|los dos|nonzero|ganbatte|frida'],
    ['ajedrez|samurai*|estrateg*|artes marciales|karate', 'chess|samurai*|strateg*|martial arts|karate', 'como la vida|el libro de los 5|bruce lee|el pensamiento estrategico'],
    ['minimalis*|menos cosas|tirar cosas|desorden*|ordenar*|limpiar*|mudanza|mudar*|mudo|decorar', 'minimalis*|declutter*|tidy*|mess|messy|cleaning|moving house|decorat*', 'haz espacio|el paraiso|tiende|carta desde|las leyes de la simp'],
    ['simplific*|sencillez|complicad*', 'simplif*|simplicity|complicated', 'las leyes de la simp|simplify|esencialismo|the algorithm|en la cabeza'],
    ['escribir|escritor*|diario personal|recuerdos|infancia', 'writing|writer*|journal*|memories|childhood', 'escribir desde|espejos|the last|en pocas|tengo algo'],
    ['timid*|introvert*|conocer gente|hacer amigos|contactos|linkedin|networking', 'shy|introvert*|meet people|make friends|contacts|linkedin|networking', 'networking|how to really|supercomunicadores|bluefishing'],
    ['viaj*|vacacion*|japon|india', 'travel*|trip|vacation*|holiday*|japan|india', 'el alquimista|wu wei|carta desde|el monje|en tu unica'],
    ['music*|cancion*|guitarra|piano|jazz', 'music*|song*|guitar|piano|jazz', 'live from|superaprendizaje|el secreto de la negociacion|frida'],
    ['motivacion|motivarme|que me motive|echarle ganas|necesito animo|animarme|animame|levantarme el animo', 'motivation|motivate me|cheer me up|encourag*|pick me up|uplift*', 'ganbatte|una actitud|que tan alto|frida|el camino al exito|las 6|ruge'],
    ['algo (muy )?(cort[oa]|brev[ea]|rapid[oa]|ligero)|cortit[oa]|libro corto|poco tiempo para leer', 'something (short|quick|brief|light)|short (read|book)|quick read', 'la vaca|suficiente|wu wei|las leyes de la simp|the 1 dad|4 minutos|ganbatte'],
    ['meta|metas|exito*|lograr|logro|logros|suenos|ambicion*|triunf*', 'goal*|success*|achiev*|dream|dreams|ambition*', 'grit|excelencia|la ciencia del|las leyes del|el camino al exito|think big|despertando al', 1],
    ['aprend*|estudi*|examen*|escuela|universidad|tarea*', 'learn*|study*|student*|exam|exams|school|college|homework', 'superaprendizaje|tu supercerebro|maestria|como aprender|max your', 1],
    ['jef[ea]|oficina|trabaj*|chamba*|emple*|companer[oa]s de trabajo', 'boss|office|work|working|job|jobs|coworker*|colleague*', 'el lider que|the meaning|detalles|ceo human|hit refresh|maestria|habla menos', 1],
    ['familia*|papa|mama|papas|herman*|abuel*|suegr*', 'family|families|mom|mother|dad|father|parents|brother*|sister*|grand*', 'los 5 tipos|crea y divaga|amar lo que|los dos|the next|too soon', 1],
    ['amig[oa]|amig[oa]s|amistad*', 'friend|friends|friendship*', 'los 5 tipos|dialogos|supercomunicadores|tengo algo', 1],
    ['cambi*|empezar de (nuevo|cero)|volver a empezar|empezar|reinvent*|nueva etapa|ano nuevo', 'chang*|start(ing)? over|starting|reinvent*|new (chapter|year)', 'la vaca|adaptarse|rompe con|un ano para|despertando al|despierta tu', 1],
    ['mente|mental|consciente|conciencia|despertar|presente', 'mind|mental|aware*|conscious*|awakening|present moment', 'conciencia|el poder del ahora|evolucion|metahumano|el poder del pensamiento|el viaje al|el mundo exterior|las conferencias', 1],
    ['ser mejor|mejorar|crecer|crecimiento|superarme|superacion', 'be better|better person|improv*|grow|growth|self help', '12 reglas|principios|las cuatro|4 minutos|too soon|excelencia', 1],
    ['salud|vivir (bien|mejor)|bienestar', 'health*|well ?being|live (well|better)', 'las 6|el gran nervio|por que dormimos|los 5 cambios|eutanasia|la inflamacion', 1],
    ['casa|hogar', 'home|house', 'el paraiso|tiende|haz espacio|carta desde', 1]
  ];

  // Kids: lo que escribe un papá, una mamá o un niño
  var NINOS = [
    ['dormir|duerm*|sueno|buenas noches|hora de dormir', 'sleep*|bedtime|good night|goodnight', 'buenas noches|a que sabe|adivina|el osito|el principito'],
    ['miedo*|monstruo*|oscur*|pesadill*|asust*', 'afraid|fear*|scared|monster*|dark|nightmare*', 'el grufalo|donde viven|los lobos de|el osito|el sastrecillo'],
    ['hermanit[oa]|herman[oa]|herman[oa]s|bebe|celos*', 'little (brother|sister)|brother*|sister*|baby|jealous*', 'te quiero casi|adivina|junie|las aventuras de miguel|mumin'],
    ['enoj*|berrinche*|coraje|furios*|de malas|grita*|pega|pelea*', 'angry|mad|tantrum*|upset|furious|yell*|hits|fight*', 'donde viven|el monstruo de|te quiero casi|las aventuras de miguel|olivia'],
    ['burl*|bullying|lo molestan|la molestan|diferente*|no encaja', 'bull(y|ied|ying)|tease*|teasing|different|doesnt fit in', 'orejas|horton|matilda|pippi|frederick'],
    ['trist*|llor*|extran*|deprimid*|desanimad*', 'sad|sadness|cry*|miss|misses|blue|down', 'el pajaro del|corduroy|adivina|frederick|el osito'],
    ['emocion|emociones|sentimiento*|lo que siente*', 'emotion*|feelings', 'el monstruo de|el pajaro del|orejas'],
    ['escuela|kinder|maestr[oa]*|tarea*|primaria|salon', 'school|kindergarten|teacher*|homework|class', 'matilda|el pequeno nicolas|junie|jorge|la pequena locomotora'],
    ['no puedo|no me sale|valient*|esfuerzo*|intent*|se rinde|constan*', 'cant do it|brave|courage|try|trying|gives up|effort', 'la pequena locomotora|el sastrecillo|pulgarcito|el soldadito|los tres cerditos'],
    ['travies*|travesura*|desobed*|no obedece|inquiet*', 'naughty|mischie*|restless|doesnt listen|disobe*', 'las aventuras de miguel|jorge|olivia|pippi|karlsson|donde viven'],
    ['compart*|egois*|mentir*|mentira*|envidi*', 'shar(e|ing)|selfish*|lie|lies|lying|envy', 'el gigante|a que sabe|el arbol|el cuervo|la cigarra y'],
    ['aburr*|no sabe que hacer', 'bored*|boring|nothing to do', 'el gato ensombrerado|jorge|karlsson|la casa del|pippi'],
    ['comer|comida|hambre|galleta*|chocolate*|dulce*|fruta*|verdura*', 'eat*|food|hungry|cookie*|chocolate*|candy|sweets|fruit*|vegetable*', 'si le das|la pequena oruga|charlie|a que sabe|james'],
    ['perr[oa]*|cachorr*', 'dog*|puppy|puppies', 'clifford|jorge|cuentos de la selva'],
    ['gat[oa]*|gatit*', 'cat|cats|kitten*', 'el gato con|el gato ensombrerado|el club de comics'],
    ['oso|osos|osito*|peluche*', 'bear|bears|teddy', 'el osito|corduroy|ricitos'],
    ['dinosaurio*|dragon*|leon*|elefante*|jirafa*|animal*|selva', 'dinosaur*|dragon*|lion*|elephant*|giraffe*|animal*|jungle', 'cuentos de la selva|el libro de la selva|una jirafa|el superzorro|horton'],
    ['princesa*|hada*|castillo*|reina*|principe*', 'princess*|fairy|fairies|castle*|queen*|prince*', 'cenicienta|la bella|blancanieves|la reina|fancy|el ruisenor'],
    ['aventura*|pirata*|tesoro*|explora*|viaj*|magia|magic[oa]*', 'adventure*|pirate*|treasure*|explor*|travel*|magic*', 'peter pan|james|la casa del|geronimo|ali baba|las mil'],
    ['reir*|risa*|chist*|divert*|gracios*|chistos*', 'laugh*|fun|funny|joke*|silly', 'una jirafa|el gato ensombrerado|si le das|el pequeno nicolas|donde el camino|geronimo'],
    ['poema*|poesia*|rima*|cancion*|cantar|adivinanza*', 'poem*|poetry|rhyme*|song*|sing*', 'antologia|el reino|tutu|donde el camino|una jirafa'],
    ['amig[oa]*|amistad', 'friend*|friendship', 'el viento en|corduroy|el principito|clifford|mumin'],
    ['espacio|planeta|planetas|astronauta*|cohete*|galaxia*|universo|extraterrestre*|marciano*|nave espacial', 'space|planet|planets|astronaut*|rocket*|galaxy|galaxies|universe|alien*|spaceship*', 'geronimo|el principito|a que sabe'],
    ['mar|pez|peces|nadar|playa|arbol*|planta*|luna|estrella*|naturaleza|lluvia', 'sea|ocean|fish|swim*|beach|tree*|plant*|moon|star|stars|nature|rain', 'nadarin|el arbol|a que sabe|el viento en|heidi'],
    ['te quiero|amor|carino|abraz*|mama|papa|abuel*', 'i love you|love|hug*|mom|dad|grand*', 'adivina|te quiero casi|el arbol|corduroy|la gran'],
    ['lobo*|bosque*', 'wolf|wolves|forest|woods', 'caperucita|los tres cerditos|los lobos de|el grufalo'],
    ['zorr[oa]*|fabula*|moraleja*', 'fox|foxes|fable*|moral', 'la zorra y|el cuervo|la cigarra y|el superzorro'],
    ['raton*|musica|promesa*|flauta', 'mouse|mice|music|promise*|flute', 'el flautista|el ruisenor|si le das|frederick'],
    ['navidad|nieve|invierno|frio|costur*', 'christmas|snow|winter|cold', 'el sastre de|la reina|frederick|el osito'],
    ['imagin*|inventa*|raro*|suenos|al reves', 'imagin*|make believe|weird|strange|dream|dreams', 'alicia|el reino|donde viven|la gran|karlsson'],
    ['ayudar|ayuda a otros|generos*|bondad|amable*', 'help|helping|generous|generosity|kind|kindness', 'el principe|el arbol|horton|el gigante']
  ];

  // Cómo está uno: 1 con poca energía · 2 con la cabeza revuelta · 3 con ganas. Lo tranquilo va con los libros suaves.
  var ANIMO = {
    es: { 1: 'can[sz]ad*|cansancio|agotad*|agotamiento|exhaust*|fatig*|rendid*|(sin|no tengo|pocas?) (energia|fuerzas?|pila|ganas|animo|motivacion)|de bajon|bajone*|decaid*|apagad*|desgan*|desmotiv*|desanim*|floj*|pereza|hueva|weba|apatic*|aburr*|trist*|deprimid*|depre|depresion|melancol*|nostalg*|sol[oa](?= $)|soledad|vaci[oa]|adormilad*|enferm*|mal|peor|fatal|horrible|pesim*|terrible|de la fregada|hech[oa] (pedazos|polvo)|destroz*|devastad*|crud[oa]|cruda|resaca|(con|tengo) (mucha )?hambre|no se(?= $)|quien sabe|ni idea|nada(?= $)|gris|desilusion*|decepcion*|dolid*|herid*|lloran*|llorar|llore|rot[oa]|regular|mas o menos|normal|equis|meh|ahi (la )?(llevo|voy)|asi asi|tranquil*|calmad*|en paz|seren*|relajad*|quemad*|burnout|ya no puedo|no puedo mas|debil',
      2: 'ansi[a-z]+|ner[vb]i*|e?stre[sz]*|preocup*|angust*|abrum*|satura*|rebasad*|agobi*|confund*|confus*|perdid[oa]|indecis*|insegur*|dudos*|miedo|asustad*|enoj*|furios*|coraje|encabron*|emput*|molest[oa]|irrit*|frustr*|hart[oa]|desesper*|impacien*|inquiet*|aceler*|tens[oa]|distra*|dispers*|bloquead*|atorad*|estancad*|ocupad*|atrasad*|prisa*|culpab*|avergonz*|celos*|envidi*|traicion*|resentid*|revuelt*|enredad*|mil cosas|a mil|caos|caotic*|de malas|presionad*|chingada|mierda',
      3: 'hola|buenos dias|buenas tardes|recomiend*|lo que sea|cualquier cosa|un libro(?= $)|feliz|felices|felicidad|content*|bien|excelente|genial|increible|padre|padrisim*|chid[oa]|de buenas|alegr*|motivad*|inspirad*|emocionad*|ilusionad*|entusiasm*|con (mucha |toda la )?energia|con (muchas |todas las |hartas )?ganas|con todo|animad*|enamorad*|agradecid*|orgullos*|esperanzad*|optimist*|curios*|creativ*|segur[oa] de mi|confiad*|fuerte|poderos*|libre|plen[oa]|mejor|super|energic*|maravill*|perfect*' },
    en: { 1: 'tired|exhaust*|drained|worn out|burn(ed|t) out|burnout|sleepy|low|no energy|fatigue*|down|sad|sadness|blue|depressed|lonely|alone|empty|numb|bored|unmotivated|lazy|sick|meh|so so|bad|awful|terrible|horrible|gloomy|nostalgic|melanchol*|homesick|heartbroken|disappoint*|discourag*|hurt|crying|weak|hungover|hungry|idk|(i )?dont know(?= $)|not sure|no idea|dunno|nothing(?= $)|worse|worst|calm|peaceful|at peace|relaxed|serene|mellow|slow',
      2: 'anxi*|nervous*|stress*|worr*|overwhelm*|confus*|lost|indecisive|insecure|afraid|scared|angry|mad|furious|upset|annoy*|irritat*|frustrat*|fed up|desperate|impatient|restless|tense|distracted|scattered|stuck|blocked|busy|behind|rushed|in a rush|guilty|asham*|embarrass*|jealous|envious|betrayed|resentful|racing|all over the place|chaotic|chaos|shit*|crap*|fuck*',
      3: 'hi|hello|hey|recommend*|anything|surprise me|a book(?= $)|happy|happiness|glad|great|good|fine|ok|okay|amazing|awesome|excellent|wonderful|joyful|cheerful|motivated|inspired|excited|hopeful|optimistic|energized|energetic|full of energy|in love|grateful|thankful|proud|curious|creative|confident|strong|free|playful|better|pumped|ready' }
  };
  var NIEGA = { es: / (?:no|nada|nunca|tampoco|ni) (?:(?:me|siento|estoy|ando|he|estado|muy|tan|del|todo|precisamente|tengo) )*$/, en: / (?:not|dont|doesnt|isnt|arent|never|aint) (?:(?:feel|feeling|feels|so|very|too|really|that|all|exactly|doing) )*$/ };

  var hechos = {}, hecho = null;
  function compila(T) { return T.map(function (x) { return { rx: [patron(x[0]), patron(x[1])], libros: x[2].split('|'), suave: x[3] === 1, solo: x[3] === 2 }; }); }
  function temas() { var k = ninos() ? 'k' : 'a'; return hechos[k] || (hechos[k] = compila(ninos() ? NINOS : TEMAS)); }
  function ninos() { return w.TRIGGUI_MODE === 'kids'; }
  function idioma() { try { return TriggguiI18n.lang === 'en' ? 'en' : 'es'; } catch (e) { return 'es'; } }
  function envio() { try { return BarraMagica._submitToken || 0; } catch (e) { return 0; } }
  function lee() { try { return JSON.parse(localStorage.getItem('triggui_entiende_vistos') || '[]') || []; } catch (e) { return []; } }
  function guarda(v) { try { localStorage.setItem('triggui_entiende_vistos', JSON.stringify(v.slice(-120))); } catch (e) {} }

  /** 1, 2 o 3; 0 si no dijo cómo está. «No estoy triste» es con ganas; «no muy bien», con poca energía. */
  function animo(q) {
    var t = norma(q), orden = idioma() === 'en' ? ['en', 'es'] : ['es', 'en'];
    for (var i = 0; i < 2; i++) { var l = orden[i], mejor = null;
      var fuerza = l === 'es' && / (?:bien|super|re|harto|mega) (?=[a-z]+d[oa]s? |triste|mal |estres|deprim)/; if (fuerza && fuerza.test(t)) t = t.replace(fuerza, ' muy ');
      [2, 1, 3].forEach(function (k) { var r = hechos[l + k] || (hechos[l + k] = patron(ANIMO[l][k])), m = r.exec(t); if (m && (!mejor || m.index < mejor.en || (m.index === mejor.en && m[0].length > mejor.largo))) mejor = { k: k, en: m.index, largo: m[0].length }; });
      if (mejor) return NIEGA[l].test(t.slice(0, mejor.en + 1)) ? (mejor.k === 3 ? 1 : 3) : mejor.k; }
    return 0;
  }
  function delTema(q) {
    var t = norma(q), T = temas(), l = idioma() === 'en' ? 1 : 0, h = T.filter(function (x) { return x.rx[l].test(t); });
    return h.length ? h : T.filter(function (x) { return x.rx[1 - l].test(t); });
  }
  function revuelve(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  /** Los que hoy se pueden comprar, primero, sin mover lo demás (public/tiendas.js). */
  function losQueHay(libros, a) { var si = function (i) { try { return !w.TrigguiTiendas || !TrigguiTiendas.seConsigue || TrigguiTiendas.seConsigue(libros[i]); } catch (e) { return true; } }; return a.filter(si).concat(a.filter(function (i) { return !si(i); })); }

  /** Un título o un autor escritos tal cual. */
  function porNombre(libros, q) {
    var t = norma(q).trim(); if (t.length < 4) return [];
    var T = libros.map(function (b) { return [norma(String(b.titulo || '').split(/[:(]/)[0]).trim(), norma(String(b.titulo_en || '').split(/[:(]/)[0]).trim(), norma(b.autor).trim()]; }), r = [];
    var junta = function (f) { T.forEach(function (x, i) { if (r.indexOf(i) < 0 && f(x)) r.push(i); }); };
    junta(function (x) { return x[0] === t || x[1] === t; });
    junta(function (x) { return [x[0], x[1]].some(function (n) { return n.length >= 8 && n.indexOf(' ') > 0 && (' ' + t + ' ').indexOf(' ' + n + ' ') >= 0; }); });
    junta(function (x) { return x[2].length >= 4 && ((' ' + t + ' ').indexOf(' ' + x[2] + ' ') >= 0 || (t.length >= 4 && (x[2] === t || x[2].split(' ').slice(-1)[0] === t))); });
    if (!r.length && t.length >= 9 && t.indexOf(' ') > 0) junta(function (x) { return x[0].indexOf(t) === 0 || x[1].indexOf(t) === 0; });
    return r;
  }

  function candidatos(libros, q) {
    var n = porNombre(libros, q); if (n.length) return { por: 'nombre', lista: n };
    var h = delTema(q), k = animo(q), fuerte = h.some(function (x) { return !x.suave; });
    if (h.length && (fuerte || !k || k === 3)) {
      if (h.some(function (x) { return x.solo; })) h = h.filter(function (x) { return x.solo; }).slice(0, 1);
      else if (fuerte) h = h.filter(function (x) { return !x.suave; }).concat(h.filter(function (x) { return x.suave; }));
      var vistos = lee(), nombres = libros.map(function (b) { return norma(b.titulo).trim(); }), veces = {}, grupos = [[], [], []];
      h.forEach(function (x, j) { x.libros.forEach(function (c) { for (var i = 0; i < nombres.length; i++) if (nombres[i].indexOf(c) === 0) { if (veces[i] === undefined) veces[i] = [0, j]; veces[i][0]++; break; } }); });
      Object.keys(veces).forEach(function (i) { var v = veces[i]; grupos[v[0] > 1 ? 0 : v[1] === 0 ? 1 : 2].push(Number(i)); });
      var nuevo = function (i) { return vistos.indexOf(nombres[i]) < 0; }, primeros = [];
      grupos.slice(0, 2).forEach(function (g) { primeros = primeros.concat(losQueHay(libros, revuelve(g.filter(nuevo)))); });
      var ya = grupos[0].concat(grupos[1]).filter(function (i) { return !nuevo(i); }).sort(function (a, b) { return vistos.indexOf(nombres[a]) - vistos.indexOf(nombres[b]); });
      var lista = primeros.concat(ya, losQueHay(libros, revuelve(grupos[2]))); if (lista.length) return { por: 'tema', lista: lista };
    }
    if (k && w.TrigguiPregunta && TrigguiPregunta.lista) { var p = TrigguiPregunta.lista(libros, k); if (p.length) return { por: 'animo', lista: p }; }
    return null;
  }

  /** Lo que el filtro pregunta después de TrigguiAyuda. Contesta lo mismo durante el mismo envío; null si no lo conoce. */
  function elegir(libros, q) {
    try {
      q = letras(q); if (!libros || libros.length < 2 || !norma(q).trim()) return null;
      var firma = envio() + '#' + norma(q); if (hecho && hecho.firma === firma) { var i = libros.indexOf(hecho.libro); if (i >= 0) return i === hecho.index ? hecho : Object.assign({}, hecho, { index: i }); }
      var c = candidatos(libros, q); if (!c) return null;
      hecho = { firma: firma, libro: libros[c.lista[0]], index: c.lista[0], score: 1, reason: 'entiende-' + c.por, otros: c.lista.slice(1).map(function (i) { return libros[i]; }) };
      var este = norma(hecho.libro.titulo).trim(), v = lee().filter(function (s) { return s !== este; }); v.push(este); guarda(v);
      if (c.por === 'animo' && TrigguiPregunta.visto) TrigguiPregunta.visto(hecho.libro);
      w.__TRIGGUI_QUERY_HAWKINS__ = null; w.__TRIGGUI_QUERY_HAWKINS_TARGET__ = null;
      return hecho;
    } catch (e) { return null; }
  }
  /** Los que siguen en el dado: del mismo tema o del mismo ánimo. */
  function otros(libros, q, n) { try { q = letras(q); if (!hecho || hecho.firma !== envio() + '#' + norma(q)) return null; return hecho.otros.filter(function (b) { return libros.indexOf(b) >= 0; }).slice(0, n); } catch (e) { return null; } }

  w.TrigguiEntiende = { elegir: elegir, otros: otros, animo: animo, _norma: norma, _letras: letras, _temas: TEMAS, _ninos: NINOS, _candidatos: candidatos };
})(window);
