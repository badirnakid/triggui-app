#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🖼️ Detector de portadas placeholder — por PÍXELES, no por huella.
Un placeholder ("image not available", cualquier variante/tamaño/formato) no tiene ni un pixel oscuro
ni saturado: su percentil 1 de luminancia es ≥ ~184. Cualquier portada real, incluso una blanca
minimalista, tiene texto negro o color (percentil 1 ≤ ~47; la más clara del catálogo, «Lovemarks», blanca
con un retrato gris claro y el título en rojo, tiene 142). Corte: 150.
Una segunda variante (C837, 13 dic 2026): el gris de Google en zoom=3 (575×829) es un gris parejo y oscuro
para la regla de arriba (percentil 1 de 147), pero su mediana es 158 y no tiene ni un pixel saturado. Regla:
percentil 1 ≥ 120, mediana < 200 y ni un 0.2 % de pixeles saturados. «Lovemarks» no entra: su mediana es
blanca y su título rojo satura el 1.5 %.

Uso:  python3 es_placeholder.py <ruta|-> → imprime 1 (placeholder) o 0 (portada) · exit 0 siempre.
      Sin Pillow o con imagen ilegible → 0 (jamás bloquea).
"""
import sys, io
def es_placeholder(datos):
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(datos)).convert("RGB")
        im.thumbnail((128, 192))
        # getdata() desaparece en Pillow 14 (octubre de 2027) y el horno instala la última: se usa la nueva cuando existe.
        px = list(im.get_flattened_data()) if hasattr(im, "get_flattened_data") else list(im.getdata())
        n = len(px)
        if n < 50:
            return 0
        lum = sorted(int(0.299 * r + 0.587 * g + 0.114 * b) for r, g, b in px)
        p1 = lum[n // 100]
        oscuros = sum(1 for l in lum if l < 110) / n
        saturados = sum(1 for r, g, b in px if max(r, g, b) - min(r, g, b) > 40) / n
        # placeholder: nada oscuro (p1 alto) y, además, casi nada oscuro ni saturado
        p50 = lum[n // 2]
        claro = p1 >= 150 and oscuros < 0.005 and saturados < 0.02
        gris_parejo = p1 >= 120 and p50 < 200 and oscuros < 0.005 and saturados < 0.002
        return 1 if (claro or gris_parejo) else 0
    except Exception:
        return 0
if __name__ == "__main__":
    ruta = sys.argv[1] if len(sys.argv) > 1 else "-"
    datos = sys.stdin.buffer.read() if ruta == "-" else open(ruta, "rb").read()
    print(es_placeholder(datos)); sys.exit(0)
