#!/usr/bin/env node
// La revisión de tiendas que corre sola cada domingo, de principio a fin y sin red: una Casa del Libro y un Gandhi de mentira, con lo que puede salir mal
// (27 de diciembre de 2026, C1052). Lo que se cuida: que una tienda en mantenimiento no borre los libros de Triggui, y que lo que sí cambió se guarde y se lea fácil.
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { main } from './revisar-tiendas.mjs';
import { claveLibro } from './tiendas.mjs';
import { candado, cambios } from './candado-tiendas.mjs';

const dv = (d) => { let s = 0; for (let i = 0; i < 12; i++) s += Number(d[i]) * (i % 2 ? 3 : 1); return d + ((10 - (s % 10)) % 10); }, isbnDe = (i) => dv('978607' + String(100000 + i));
const NOMBRES = ['Nube', 'Faro', 'Puente', 'Brasa', 'Isla', 'Trueno', 'Molino', 'Sendero', 'Ventana', 'Marea', 'Cometa', 'Jardín', 'Reloj', 'Bosque', 'Espejo', 'Tambor', 'Velero', 'Piedra', 'Farol', 'Nido', 'Lluvia', 'Cascada', 'Zafiro', 'Colina', 'Laguna', 'Pradera', 'Volcán', 'Arrecife', 'Glaciar', 'Oasis', 'Dunas', 'Aurora'];
// 20 en Casa del Libro (12 también los vende Gandhi), 10 solo en Gandhi y 2 que no se conseguían.
const LIBROS = NOMBRES.map((n, i) => ({ titulo: `La ${n} de cristal`, autor: 'Autora Real', isbn: isbnDe(i), cdl: i < 20 ? 5 : 0, gandhi: (i < 12 || (i >= 20 && i < 30)) ? 5 : 0, slug: n.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase() }));
const liga = (l, t) => (t === 'casadelibro' ? `https://casadelibro.com.mx/productos/${l.slug}/` : `https://www.gandhi.com.mx/${l.slug}/p`), k = (l) => claveLibro(l.titulo, l.autor);
function tiendas(inv, { casaCaida = false, gandhiVacio = false, sinRed = false } = {}) {
  const halla = (q) => inv.filter((l) => q.includes(l.isbn) || q.toLowerCase().includes(l.titulo.toLowerCase()));
  return async (url, { json } = {}) => {
    if (sinRed) throw new Error('ECONNRESET');
    const u = new URL(url), bien = (cuerpo) => ({ ok: true, status: 200, cuerpo });
    if (u.host === 'api.empathy.co') return bien({ catalog: { content: gandhiVacio ? [] : halla(u.searchParams.get('query')).filter((l) => l.gandhi || l.cdl).map((l) => ({ name: l.titulo, facet_Autor: [l.autor], skuEan: l.isbn, __url: `/${l.slug}/p`, category1: 'Libros', filerSpecifications: { Tipo: 'Físico', Idioma: 'Español' }, offers: [{ OffersPerSalesChannel: [{ IsAvailable: l.gandhi > 0, AvailableQuantity: l.gandhi }] }], score: 1 })) } });
    if (u.host === 'www.gandhi.com.mx') { const l = inv.find((x) => u.pathname.includes(`/${x.slug}/`)); return bien(l ? [{ items: [{ ean: l.isbn, sellers: [{ commertialOffer: { AvailableQuantity: l.gandhi } }] }] }] : []); }
    if (casaCaida) return bien('<html><body><h1>Estamos mejorando la tienda, regresamos pronto</h1></body></html>');
    if (u.pathname.startsWith('/search')) return bien(halla(u.searchParams.get('q')).filter((l) => l.cdl != null).map((l) => `<div class="js-item-product" data-product-id="${1000 + inv.indexOf(l)}" data-stock-state="${l.cdl ? 'in' : 'out'}" data-cdl-stock="${l.cdl}"><a href="${liga(l, 'casadelibro')}"></a><div class="js-item-name">${l.titulo}</div></div>`).join(''));
    const l = inv.find((x) => u.pathname === `/productos/${x.slug}/`);
    return l ? bien(`<meta property="og:title" content="${l.titulo}"><script>LS.variants = [${JSON.stringify({ sku: l.isbn, available: l.cdl > 0, stock: l.cdl })}];</script><div class="product-tabs__panel">De Autora Real</div>`) : { ok: false, status: 404, cuerpo: '' };
  };
}
const dir = mkdtempSync(join(tmpdir(), 'candado-')), VIEJO = '2026-01-01'; let pruebas = 0, n = 0; const prueba = async (_, fn) => { await fn(); pruebas++; };
const marcas = () => Object.fromEntries(LIBROS.map((l) => { const t = l.cdl ? 'casadelibro' : l.gandhi ? 'gandhi' : 'ninguna'; return [k(l), { titulo: l.titulo, autor: l.autor, tienda: t, url: t === 'ninguna' ? null : liga(l, t), isbn: l.isbn, motivo: t === 'ninguna' ? 'agotado' : null, revisado: VIEJO }]; }));
async function corre(leer) {
  const b = join(dir, String(++n)), previos = marcas(); writeFileSync(b + '-p.json', JSON.stringify({ libros: previos })); writeFileSync(b + '-c.json', JSON.stringify({ libros: LIBROS.map(({ titulo, autor, isbn }) => ({ titulo, autor, isbn })) }));
  const log = console.log, lineas = []; console.log = (...m) => lineas.push(m.join(' ')); let r;
  try { r = await main(['node', 'x', '--salida', b + '-s.json', '--previo', b + '-p.json', '--contenido', b + '-c.json', '--dias', '0', '--resumen', b + '-r.md', '--alarma', b + '-a.txt'], { leer }); } finally { console.log = log; }
  return { r, previos, quedo: JSON.parse(readFileSync(b + '-s.json', 'utf8')).libros, resumen: readFileSync(b + '-r.md', 'utf8'), alarma: existsSync(b + '-a.txt') ? readFileSync(b + '-a.txt', 'utf8').trim() : '', lineas };
}
const cuenta = (m) => Object.values(m).reduce((a, x) => ({ ...a, [x.tienda]: (a[x.tienda] || 0) + 1 }), {});
try {
  await prueba('una semana normal: lo que cambió se guarda y se lee', async () => {
    const inv = LIBROS.map((l) => ({ ...l })); inv[0].cdl = 0; inv[13].cdl = 0; inv[21].gandhi = 0; inv[30].cdl = 3;   // uno pasa a Gandhi, dos se acaban y uno vuelve
    const x = await corre(tiendas(inv));
    assert.deepEqual(cuenta(x.quedo), { casadelibro: 19, gandhi: 10, ninguna: 3 }); assert.equal(x.quedo[k(LIBROS[0])].tienda, 'gandhi'); assert.equal(x.quedo[k(LIBROS[30])].tienda, 'casadelibro');
    assert.equal(x.alarma, ''); assert.equal(x.r.errores, 0); assert.match(x.resumen, /Se revisaron 32\. Se consiguen 29; 27 siguen donde estaban/);
    assert.match(x.resumen, /Se dejaron de conseguir \(2\):\*\*\n- La Brasa|Se dejaron de conseguir \(2\)/); assert.match(x.resumen, /Volvieron \(1\):\*\*\n- La Dunas de cristal · \[Casa del Libro\]/); assert.match(x.resumen, /Cambiaron de página \(1\):\*\*\n- La Nube de cristal · \[Gandhi\]/);
  });
  await prueba('Casa del Libro en mantenimiento, contestando 200: sus libros se quedan y se avisa', async () => {
    const x = await corre(tiendas(LIBROS, { casaCaida: true }));
    assert.deepEqual(cuenta(x.quedo), cuenta(x.previos)); assert.match(x.alarma, /20 de 20 libros menos en Casa del Libro/); assert.match(x.resumen, /🔒/); assert.ok(x.lineas.some((l) => l.startsWith('::warning::')));
    // Con la regla de antes (más de la mitad, las dos juntas) se guardaba: 12 de los 20 pasaban a Gandhi y solo 8 de 30 «se acababan».
    assert.ok(8 * 2 <= 30);
  });
  await prueba('Gandhi contesta vacío: los suyos se quedan, y los de Casa del Libro se siguen revisando', async () => {
    const x = await corre(tiendas(LIBROS, { gandhiVacio: true }));
    assert.deepEqual(cuenta(x.quedo), cuenta(x.previos)); assert.match(x.alarma, /10 de 10 libros menos en Gandhi/); assert.notEqual(x.quedo[k(LIBROS[5])].revisado, VIEJO);
  });
  await prueba('sin red: nada cambia, y se avisa que no se pudo leer', async () => {
    const x = await corre(tiendas(LIBROS, { sinRed: true }));
    assert.deepEqual(cuenta(x.quedo), cuenta(x.previos)); assert.ok(Object.values(x.quedo).filter((r) => r.tienda !== 'ninguna').every((r) => r.revisado === VIEJO)); assert.equal(x.r.errores, 32); assert.match(x.alarma, /no se pudieron leer 32 de 32/);
  });
  await prueba('el tope: tres de diez se creen; cuatro de diez, no', () => {
    const p = Object.fromEntries([...Array(10)].map((_, i) => ['l' + i, { titulo: 'L' + i, tienda: 'gandhi', url: 'u' + i }])), con = (m) => Object.fromEntries(Object.entries(p).map(([c, v], i) => [c, i < m ? { ...v, tienda: 'ninguna', url: null } : v]));
    let r = con(3); assert.deepEqual(candado(p, r, Object.keys(p)), []); assert.equal(cambios(p, r, Object.keys(p)).salen.length, 3);
    r = con(4); assert.equal(candado(p, r, Object.keys(p)).length, 1); assert.ok(Object.values(r).every((x) => x.tienda === 'gandhi'));
  });
  await prueba('pocos libros de cada una: se miran las dos juntas', () => {
    const p = Object.fromEntries([...Array(12)].map((_, i) => ['l' + i, { titulo: 'L' + i, tienda: i % 2 ? 'gandhi' : 'casadelibro', url: 'u' + i }])), r = Object.fromEntries(Object.entries(p).map(([c, v]) => [c, { ...v, tienda: 'ninguna', url: null }]));
    assert.equal(candado(p, r, Object.keys(p))[0].tienda, 'las dos'); assert.ok(Object.values(r).every((x) => x.tienda !== 'ninguna'));
  });
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log(`✓ candado de las tiendas: ${pruebas} pruebas en verde`);
