// 🔒 candado-tiendas.mjs — ¿se acabaron los libros o la tienda cambió su página? (27 de diciembre de 2026, C1052)
//
// La revisión corre sola cada domingo y nadie la mira mientras corre. Si Casa del Libro o Gandhi cambian su página, o ponen un letrero de mantenimiento que contesta
// «200», cada libro parece agotado y Triggui enseñaría el lunes los que no se consiguen. Lo normal, medido el 27 de diciembre de 2026: de 119 marcas de hace seis semanas,
// 16 ya no servían (13 %), unas dos de cada cien por semana. Si una tienda pierde de golpe más de tres de cada diez, no son los libros: es la página.
//
// Se mira tienda por tienda. El candado de antes veía las dos juntas y pedía más de la mitad: con Casa del Libro caída (dos de cada tres marcas) y Gandhi en pie, muchos
// libros pasaban a Gandhi, la cuenta no llegaba a la mitad y el cambio se guardaba.
export const SE_CONSIGUE = new Set(['casadelibro', 'gandhi']);
export const TOPE = 0.3;
const NOMBRE = { casadelibro: 'Casa del Libro', gandhi: 'Gandhi' };

/**
 * previos y resultados: { clave: marca }. claves: las que se revisaron en esta corrida.
 * Casa del Libro pierde un libro cuando la marca deja de ser suya; Gandhi, cuando el libro deja de conseguirse (que ahora lo tenga Casa del Libro no es perderlo).
 * Con diez marcas o más y más del tope perdidas, las perdidas regresan a como estaban. Primero cada tienda; después las dos juntas, para cuando son pocas de cada una.
 * Devuelve las alarmas: { tienda, nombre, tenia, perdio }.
 */
export function candado(previos, resultados, claves, tope = TOPE) {
  const alarmas = [], de = (k) => (previos[k] || {}).tienda, yaNo = (k) => !SE_CONSIGUE.has(resultados[k].tienda);
  for (const [tienda, nombre, suya, perdida] of [
    ['casadelibro', NOMBRE.casadelibro, (k) => de(k) === 'casadelibro', (k) => resultados[k].tienda !== 'casadelibro'],
    ['gandhi', NOMBRE.gandhi, (k) => de(k) === 'gandhi', yaNo],
    ['las dos', 'las dos tiendas', (k) => SE_CONSIGUE.has(de(k)), yaNo],
  ]) {
    const tenia = claves.filter(suya), perdio = tenia.filter(perdida);
    if (tenia.length < 10 || perdio.length <= tenia.length * tope) continue;
    for (const k of perdio) resultados[k] = previos[k];
    alarmas.push({ tienda, nombre, tenia: tenia.length, perdio: perdio.length });
  }
  return alarmas;
}

/** Lo que cambió en esta corrida, para leerlo de un vistazo: los que se dejaron de conseguir, los que volvieron y los que cambiaron de página. */
export function cambios(previos, resultados, claves) {
  const r = { salen: [], vuelven: [], cambian: [], siguen: 0 };
  for (const k of claves) {
    const a = previos[k], b = resultados[k], antes = !!a && SE_CONSIGUE.has(a.tienda), ahora = SE_CONSIGUE.has(b.tienda);
    if (antes && !ahora) r.salen.push(b);
    else if (!antes && ahora) r.vuelven.push(b);
    else if (antes && ahora && a.url !== b.url) r.cambian.push(b);
    else if (ahora) r.siguen++;
  }
  return r;
}

/** El resumen de la corrida, en palabras de todos (lo enseña la página de la corrida en GitHub). */
export function resumenDe({ total, errores, alarmas, c }) {
  const de = (L) => L.map((b) => `- ${b.titulo}${SE_CONSIGUE.has(b.tienda) ? ` · [${NOMBRE[b.tienda]}](${b.url})` : ''}`).join('\n');
  const parte = (t, L) => (L.length ? `\n**${t} (${L.length}):**\n${de(L)}\n` : '');
  return `## 🛒 Dónde se consigue cada libro de Triggui\n\nSe revisaron ${total}. Se consiguen ${c.siguen + c.vuelven.length + c.cambian.length}; ${c.siguen} siguen donde estaban.\n`
    + (errores ? `\n${errores} no se pudieron leer: se quedan como estaban y se revisan la próxima vez.\n` : '')
    + alarmas.map((a) => `\n🔒 **De golpe, ${a.perdio} de ${a.tenia} libros menos en ${a.nombre}.** Lo más probable es que haya cambiado una página, no que se acabaran los libros: esas marcas se quedaron como estaban. Pídele a Claude: «revisa las tiendas de Triggui».\n`).join('')
    + parte('Se dejaron de conseguir', c.salen) + parte('Volvieron', c.vuelven) + parte('Cambiaron de página', c.cambian);
}
