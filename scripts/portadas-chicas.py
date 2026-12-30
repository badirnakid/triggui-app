#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🌀 LAS PORTADAS CHICAS (C1106, 30 de diciembre de 2026): las que dan vueltas en tu Espiral.
La de 640 pesa unos cien mil caracteres, y en la Espiral se ven hasta quince a la vez, del tamaño de una uña. De cada portada que usan public/paginas.json y public/paginas-kids.json sale
una de 120 de ancho, con el mismo nombre y el mismo sello: <libro>.<sello>.640.webp → <libro>.<sello>.120.webp. Las de los libros nuevos las hace scripts/portada-app.py junto con las demás.
    python3 scripts/portadas-chicas.py            hace las que falten
    python3 scripts/portadas-chicas.py --revisa   no escribe: sale con 1 si falta alguna
"""
import io, json, os, re, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(AQUI, '..', 'public'); DIR = os.path.join(PUB, 'portadas'); ANCHO, CALIDAD = 120, 78


def chica(nombre):
    return re.sub(r'\.\d+\.webp$', '.%d.webp' % ANCHO, nombre)


def usadas():
    r = set()
    for f in ('paginas.json', 'paginas-kids.json'):
        for x in json.load(open(os.path.join(PUB, f), encoding='utf-8'))['libros'].values():
            r |= {i for i in (re.sub(r'^https://app\.triggui\.com/portadas/', '', y.get('i') or '') for y in (x, x.get('en') or {})) if re.search(r'^[^/]+\.\d+\.webp$', i)}
    return sorted(r)


def hace(im, ruta):
    """La chica de una imagen ya abierta (PIL, en sRGB)."""
    from PIL import Image
    r = im if im.width <= ANCHO else im.resize((ANCHO, max(1, round(im.height * ANCHO / im.width))), Image.LANCZOS); b = io.BytesIO(); r.convert('RGB').save(b, 'WEBP', quality=CALIDAD, method=6)
    with open(ruta + '.tmp', 'wb') as f:
        f.write(b.getvalue())
    os.replace(ruta + '.tmp', ruta)


if __name__ == '__main__':
    faltan = [n for n in usadas() if not os.path.exists(os.path.join(DIR, chica(n)))]
    if '--revisa' in sys.argv:
        print(('Faltan %d portadas chicas: python3 scripts/portadas-chicas.py' % len(faltan)) if faltan else '✔ Las portadas chicas, completas: %d' % len(usadas())); sys.exit(1 if faltan else 0)
    from PIL import Image
    for n in faltan:
        with Image.open(os.path.join(DIR, n)) as im:
            hace(im, os.path.join(DIR, chica(n)))
    t = [os.path.getsize(os.path.join(DIR, chica(n))) for n in usadas()]; print('Portadas chicas: %d nuevas, %d en total, %d K; la que más pesa, %.1f K' % (len(faltan), len(t), sum(t) // 1024, max(t) / 1024))
