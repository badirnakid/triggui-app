/* ❓ PREGÚNTALE A UN LIBRO. Qué libro sale con cada pregunta. Es un mapa hecho a mano, como el de public/entiende.js: ninguna inteligencia artificial, ningún costo.
   Triggui escoge el libro; la página la escoge quien pregunta, con el dedo. Por eso cada libro de aquí contesta bien en sus cuatro páginas.
   1. si la pregunta es de las de siempre (le escribo, me lo compro, renuncio, cómo me va a ir), uno de sus libros;
   2. si no, entiende.js: el tema de lo que escribió;
   3. si tampoco, uno de los que contestan cualquier cosa.
   No repite libro mientras haya otro. Quien escribe que ya no quiere vivir no juega: eso lo contesta TrigguiAyuda. */
var TrigguiPreguntale = (function () {
  'use strict';
  function norma(t) { return ' ' + String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`´]/g, '').replace(/([a-z])\1{2,}/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
  function patron(s) { return new RegExp(' (?:' + s.replace(/\*/g, '[a-z0-9]*') + ')(?= )'); }
  // De lo más preciso a lo más general. Los libros se nombran como empieza su título, sin acentos.
  var DE = [
    ['mi ex|mis ex|(vuelv*|regres*|volver|volvemos) (con|a) (mi |el |ella )?(ex*|andar)|exnovi[oa]|exmarido|exespos[oa]|le doy otra oportunidad', 'lovemarks|la vaca|amar lo que|haz espacio|words that'],
    ['aumento|ascens*|ascienden|me pagan|van a pagar|cuanto cobro|cobrar*|cobro|precio|sueldo', 'trabaja duro|bluefishing|think big|esto es personal'],
    ['renunci*|me salgo|cambi[oa]r? de (trabajo|chamba|carrera|casa|ciudad|pais|vida)|me (mudo|cambio)|mudar*|lo dejo todo|me quedo (aqui|en|con)|le sigo|termino con (el|ella|mi)|corto con', 'la vaca|adaptarse|rompe con|el camino del director|haz espacio'],
    ['(le|les) (gusto|intereso|importo|encanto|atraigo|caigo*|parezco*)|me (quiere*|ama|aman|extrana*|busca|pela|pelan|hace caso|engana|odia)|piensa en mi|siente algo|esta enamorad[oa]|estoy enamorad[oa]|(sere|seremos|somos) novi*|me tira la onda', 'el cuerpo habla|que es la fisica|el secreto de la negociacion|la vida secreta'],
    ['me caso|nos casamos|casar*|matrimonio|anillo|boda|(indicad[oa]|alma gemela|media naranja|amor de mi vida)|novi[oa]|pareja|espos[oa]|marido|amor|enamor*', 'dialogos|amor libertad|el prozac|los dos hemisferios'],
    ['verdad|mentir*|mient*|perdon*|disculp*|pele*|pleito*|enoj*|rencor|venganza|culpa|razon', 'una nueva|the next|amar lo que|el poder de la integridad|crea y divaga'],
    ['(le|les|lo|la|los|las) (escrib*|habl[oa]*|marc[oa]*|llam[oa]*|mand[oa]*|contest*|busc[oa]*|dig[oa]|invit[oa]|confies*|respond*)|en visto|me (contesta*|responde*|escrib*|habla*|llama*|marca*|va a (buscar|escribir|hablar|llamar|contestar|marcar))|contesto|mensaje|correo', 'words that|juntos|en pocas|awakening|how to really'],
    ['(que|donde) (ceno|cenamos|cenar|como|comemos|comer|desayun*|almuerz*|pido|pedimos|cocin*)|cen[oa]*|hambre|tacos|pizza|sushi|postre|comida|cocin*|antoj*|cafe|cafecito|chela*|cerveza|vino|pastel|dona|chocolate|helado|dieta', 'psychonomics|el poder de los habitos|rompe con|en tu unica'],
    ['compr*|gast*|oferta*|tenis|zapatos|shein|amazon|carro nuevo|coche nuevo|celular nuevo|vestido|bolsa|quiero (un|una|unos|unas)', 'psychonomics|haz espacio|que te sobre|small data|vendele|lovemarks'],
    ['(quien|cuando) (gana|va a ganar)|(va|vamos) a ganar|ganamos|gana|america|chivas|cruz azul|pumas|tigres|rayados|seleccion|mundial|partido|la final|futbol|gol|goles|nfl|super bowl|checo|formula 1|f1', 'a random|rafa|guerra de|como la vida|nonzero|the meaning'],
    ['como (me |nos |te |le )?(va|vamos|ira|sera|viene|pinta|estara)|va a ir|voy a ir bien|ir bien|2027|ano nuevo|este ano|proximo ano|futuro|suerte|destino|va a (salir|funcionar|pasar|resultar)|que me espera|todo va a estar bien|voy a (ser|tener|lograr)|sere|ser rico|millonari*|loteria|melate|famos[oa]', 'un ano para|unshakeable|a random|el cisne|ganbatte|las casualidades|que tan alto|el camino al exito'],
    ['me (aviento|atrevo|animo|lanzo)|lo (hago|intento|logro|voy a lograr)|empiezo|empezar|puedo|podre|arranco|emprend*|le entro|sirvo para|valgo', 'que hace alguien|hay que tener|habla menos|despierta tu|superpoderes|bluefishing|cant hurt'],
    ['jef[ea]*|junta|entrevista|client[ea]s?|vend[eoi]*|negocio*|chamba|trabaj*|oficina|proyecto|equipo|socio*', 'esto es personal|bluefishing|el lider que|ceo human|trabaja duro|detalles'],
    ['gym|gimnasio|correr|ejercicio|bajar de peso|flac[oa]|entren*|fumar|dejar de|habito*', '365 days|el poder de los habitos|tiende tu|mindfulness para|beneath|las 6'],
    ['duerm[oae]*|dormir|sueno|siesta|desvel*|me acuesto|me levanto|cinco minutos', 'por que dormimos|el club de|tiende tu|reducir'],
    ['viaj*|vacacion*|playa|descans*|escap*|me voy (de|a)|puente|avion|a donde', 'el sistema clockwork|hay tiempo|en tu unica|rompe con|encuentro'],
    ['fiesta*|salgo|salimos|salir|voy o no|voy a ir|reunion|antro|posada|bail*|que hago hoy|plan (de|para) hoy|fin de semana|invitacion|acepto|digo que (si|no)', 'networking|el poder de la integridad|los dones de|rompe con|awakening'],
    ['perr[oai]*|gat[oai]s?|mascota*|cachorr*|adopt*', 'conversaciones de|que es la fisica'],
    ['regal*|cumpleanos|intercambio|santa claus|reyes magos', 'los dones de|las siete|los 5 tipos|lovemarks|small data'],
    ['mama|papa|mamas|papas|hij[oa]s?|bebe|embaraz*|familia|herman[oa]s?|abuel[oa]s?|suegr[oa]s?|ti[oa]', 'the 1 dad|los 5 tipos|juntos|the importance|crea y divaga'],
    ['pelo|cabello|corte|tinte|tatu*|ropa|me pongo|look|barba|unas|flequillo|fleco|rapo', 'una actitud|rompe con|las leyes de la simp|frida'],
    ['donde (esta|estan|deje|quedo|quedaron|puse)|se me olvid*|las llaves|perdi (el|la|mi|los|las)', 'parafernalia|el poder del pensamiento alfa|max your|small data'],
    ['por que|quien (fue|se|me|rompio|tiene|empezo)|que paso|como es que', 'el pensamiento practico|small data|piensa como un filosofo|superintelligence'],
    ['cuando|cuanto (falta|tiempo|tardo|me falta)|ya mero|todavia|va a llegar|para cuando', 'wu wei|ganbatte|too soon|un ano para'],
    ['que hago|cual*|debo|deberia|tengo que|si o no|o no|me conviene|vale la pena|que (elijo|escojo)', 'etica para|a random|el camino del director|seis sombreros|en la cabeza|como la vida'],
    ['triste*|deprimid*|llor*|mal dia|me siento (mal|sol[oa])|agotad*|cansad*|estres*|ansi*|nervios*|harto|harta', 'la dieta del alma|opcion b|las 6|carta desde|ganbatte|una actitud'],
    ['que me falta|quien soy|para que|felic*|feliz|mi vida|la vida|que quiero|que sigue', 'quien eres|aprender a fluir|suficiente|en tu unica|los 5 tipos']
  ].map(function (x) { return [patron(x[0]), x[1].split('|')]; });
  var CUALQUIERA = 'a random|wu wei|el cisne|ganbatte|el pensamiento practico|que es la fisica|el lecho|el prozac|too soon|las casualidades|piensa como un filosofo|el obstaculo|seis sombreros|adaptarse|una actitud|there are|buda'.split('|');
  var salieron = [];
  function de(libros, nombres) { return nombres.map(function (n) { var t = norma(n).trimEnd(); return libros.filter(function (b) { return [b.titulo, b.titulo_es, b.titulo_en].some(function (x) { return norma(x).indexOf(t) === 0; }); })[0]; }).filter(Boolean); }
  function uno(l) { var frescos = l.filter(function (b) { return salieron.indexOf(b.titulo) < 0; }), b; l = frescos.length ? frescos : l; b = l[Math.floor(Math.random() * l.length)]; if (b) { salieron.push(b.titulo); if (salieron.length > 40) salieron.shift(); } return b || null; }
  /** De qué lista sale: la de su pregunta, null si no la conoce. */
  function lista(q) { var t = norma(q); for (var i = 0; i < DE.length; i++) if (DE[i][0].test(t)) return DE[i][1]; return null; }
  function libro(libros, q) {
    var l = lista(q); if (l) return uno(de(libros, l)) || uno(de(libros, CUALQUIERA));
    var e = window.TrigguiEntiende && TrigguiEntiende.elegir(libros, q); return (e && e.libro) || uno(de(libros, CUALQUIERA));
  }
  /** «me lo compro» es «¿Me lo compro?». Le pone lo que le falta, porque así se va a ver en grande y así se manda. */
  function escrita(q) {
    q = String(q || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90).trim(); if (!q) return '';
    var dudo = /[¿?]/.test(q) || /^(a |de |en |por |para |con )?(que|qué|como|cómo|cuando|cuándo|donde|dónde|quien|quién|quienes|quiénes|cual|cuál|cuanto|cuánto|cuanta|cuánta|cuantos|cuántos|me|le|les|lo|la|los|las|se|te|nos|ya|voy|vamos|va|van|debo|debería|deberia|puedo|será|sera|seré|sere|habrá|habra|hay|tengo que|es|está|esta|son|si|sí|vale|vuelvo|regreso|salgo|renuncio|empiezo|compro|contesto|acepto|adopto|vendo|gana|ganamos|mi|tu)\b/i.test(q);
    q = q.replace(/[¿?]/g, '').trim(); if (!q) return ''; if (!dudo) return q.charAt(0).toUpperCase() + q.slice(1);
    q = q.replace(/^((?:a|de|en|por|para|con) )?(que|como|cuando|donde|quien|quienes|cual|cuales|cuanto|cuanta|cuantos|cuantas)\b/i, function (t, a, b) { return (a || '') + { que: 'qué', como: 'cómo', cuando: 'cuándo', donde: 'dónde', quien: 'quién', quienes: 'quiénes', cual: 'cuál', cuales: 'cuáles', cuanto: 'cuánto', cuanta: 'cuánta', cuantos: 'cuántos', cuantas: 'cuántas' }[b.toLowerCase()]; });
    q = q.replace(/^(a )?dónde deje\b/i, function (t) { return t.slice(0, -1) + 'é'; });
    return '¿' + q.charAt(0).toUpperCase() + q.slice(1) + '?';
  }
  return { libro: libro, escrita: escrita, lista: lista, _de: de, _cualquiera: CUALQUIERA, _norma: norma, _mapa: DE };
})();
