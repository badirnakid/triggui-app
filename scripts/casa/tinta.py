#!/usr/bin/env python3
"""Los dibujitos de las páginas, impresos con la tinta del libro (C1140): una letra de una sola tinta en lugar de los emojis de cada teléfono, que en cada marca se ven distintos.
Sale de Noto Emoji (licencia abierta SIL OFL 1.1; scripts/casa/tinta/noto-emoji.woff2, la completa). Escribe dos archivos en public/letra/:
  tinta.woff2        los que usan hoy las páginas de los libros (public/paginas.json y paginas-kids.json) y la app
  tinta-resto.woff2  todos los demás: el teléfono solo lo baja si un libro nuevo trae uno que no está en el primero, así que un libro nuevo nunca sale con un emoji del teléfono
y los dos renglones de scripts/casa/letra.css entre sus marcas TINTA. Correr cuando test-la-casa.mjs diga que hay dibujitos nuevos: python3 scripts/casa/tinta.py (pide fonttools y brotli)."""
import json, pathlib, re
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
RAIZ = pathlib.Path(__file__).resolve().parents[2]; FUENTE = RAIZ / 'scripts/casa/tinta/noto-emoji.woff2'; SALE = RAIZ / 'public/letra'; PESO = 400
A_COLOR = 0x1F60D   # 😍, el botón que guarda: el único que se queda a color. Como no está en la letra, un texto de la casa que lo traiga lo pinta el teléfono
LA_APP = '📖🎧🎬🌀🔍🎲💌'   # los que pone la app, además de los de los libros
def usados():
    e = set(LA_APP)
    for m in ('', '-kids'):
        for b in json.loads((RAIZ / f'public/paginas{m}.json').read_text('utf-8'))['libros'].values(): e |= set(''.join(b['d']))
    for d in ('public/paginas', 'public/paginas-kids'):   # los libros que ya no están en el catálogo, pero conservan su página
        for f in (RAIZ / d).glob('*.json'):
            for b in json.loads(f.read_text('utf-8'))['libros'].values(): e |= set(''.join(b['d']))
    return {ord(c) for c in e if ord(c) > 0xff and ord(c) not in (0xfe0f, 0x200d)}
def rangos(u):
    u = sorted(u); r = []; a = b = u[0]
    for x in u[1:]:
        if x == b + 1: b = x; continue
        r.append((a, b)); a = b = x
    r.append((a, b)); return ','.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in r)
def corta(unicodes, nombre):
    i = instancer.instantiateVariableFont(TTFont(FUENTE), {'wght': PESO}); o = subset.Options(); o.layout_features = ['*']; o.hinting = False; o.notdef_outline = False
    s = subset.Subsetter(o); s.populate(unicodes=sorted(unicodes | {0x200d, 0x2640, 0x2642})); s.subset(i); i.flavor = 'woff2'; i.save(SALE / nombre); return (SALE / nombre).stat().st_size
if __name__ == '__main__':
    todo = {c for c in TTFont(FUENTE).getBestCmap() if c > 0xff and c not in (0xfe0f, 0x200d, A_COLOR)}; si = usados() - {A_COLOR}; falta = si - todo
    if falta: raise SystemExit('La letra completa no trae: ' + ' '.join(hex(c) for c in sorted(falta)))
    a, b = corta(si, 'tinta.woff2'), corta(todo - si, 'tinta-resto.woff2')
    cara = lambda f, u: f"@font-face{{font-family:'Tinta';font-display:block;src:url(/letra/{f}) format('woff2');unicode-range:{rangos(u)}}}"
    p = RAIZ / 'scripts/casa/letra.css'; t = p.read_text('utf-8'); n = len(re.findall(r'/\*TINTA\*/[\s\S]*?/\*/TINTA\*/', t)); assert n == 1, 'faltan las marcas TINTA en letra.css'
    p.write_text(re.sub(r'/\*TINTA\*/[\s\S]*?/\*/TINTA\*/', lambda m: '/*TINTA*/\n' + cara('tinta.woff2', si | {0x200d}) + '\n' + cara('tinta-resto.woff2', todo - si) + '\n/*/TINTA*/', t), 'utf-8')
    print(f'Dibujitos en la primera: {len(si)} ({a // 1024} K); en la otra: {len(todo - si)} ({b // 1024} K)')
