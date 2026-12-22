#!/usr/bin/env python3
"""🎨 El color de una portada (22 de diciembre de 2026, encargo de Badir de las 7:23: máxima congruencia).

Mira la portada y dice cuál es su color: el tono que más pesa entre los que de verdad tienen color (el blanco, el negro y los
grises no cuentan) y, si lo hay, el segundo. Solo Pillow. Lo usa scripts/color-de-portada.mjs.

Uso: python3 scripts/color_dominante.py <archivo o dirección>…     Un renglón JSON por portada:
  {"tono": 212, "saturacion": 0.71, "parte": 0.34, "segundo": 18 o null}   ·   {"tono": null, "parte": 0.004} si no tiene color
"""
import colorsys
import io
import json
import math
import sys
import urllib.request

from PIL import Image

MINIMO = 0.008     # con menos de 0.8 % de la portada con color vivo, la portada es en blanco y negro
PASO = 6           # grados de cada casilla del círculo


def abrir(origen):
    if origen.startswith("http"):
        pide = urllib.request.Request(origen, headers={"User-Agent": "Mozilla/5.0 (Triggui)"})
        with urllib.request.urlopen(pide, timeout=20) as r:
            origen = io.BytesIO(r.read())
    im = Image.open(origen)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        fondo = Image.new("RGBA", im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(fondo, im)
    return im.convert("RGB").resize((96, 144))


def lejos(a, b):
    d = abs(a - b) % 360
    return min(d, 360 - d)


def color(im):
    n = 360 // PASO
    casillas, puntos, papel, total, con_color = [0.0] * n, [], [], 0, 0
    ancho, alto = im.size
    pixeles = im.load()
    for y in range(int(alto * 0.88)):      # abajo va el sello de la editorial: su color no es el del libro
        for x in range(ancho):
            r, g, b = [v / 255 for v in pixeles[x, y]]
            total += 1
            croma = max(r, g, b) - min(r, g, b)
            if croma < 0.16 or max(r, g, b) < 0.18:
                if croma >= 0.03:
                    papel.append((r, g, b))
                continue
            con_color += 1
            h, l, s = colorsys.rgb_to_hls(r, g, b)
            h *= 360
            # La piel y el papel viejo tienen tono, pero no son «el color» de una portada: pesan poco si hay otro.
            peso = croma ** 1.5 * (0.35 if 12 <= h <= 46 and croma < 0.45 else 1.0)
            casillas[int(h // PASO) % n] += peso
            puntos.append((h, s, peso))
    parte = con_color / max(1, total)
    if parte < MINIMO or not puntos:
        # Sin color vivo, el del papel: una portada crema o lavanda también tiene su tono, si lo lleva casi toda.
        tinte = [(colorsys.rgb_to_hls(*p)[0] * 360, max(p) - min(p)) for p in papel]
        if len(tinte) >= total * 0.45:
            x = sum(math.cos(math.radians(h)) * c for h, c in tinte)
            y = sum(math.sin(math.radians(h)) * c for h, c in tinte)
            junto = math.hypot(x, y) / (sum(c for _, c in tinte) or 1)
            if junto > 0.8:
                return {"tono": round(math.degrees(math.atan2(y, x)) % 360, 1), "saturacion": 0.3, "parte": round(parte, 4), "segundo": None, "del_papel": True}
        return {"tono": None, "parte": round(parte, 4)}
    suave = [sum(casillas[(i + k) % n] * w for k, w in ((-2, .25), (-1, .7), (0, 1), (1, .7), (2, .25))) for i in range(n)]

    def centro(i):
        medio = i * PASO + PASO / 2
        cerca = [(h, s, p) for h, s, p in puntos if lejos(h, medio) <= 14]
        x = sum(math.cos(math.radians(h)) * p for h, _, p in cerca)
        y = sum(math.sin(math.radians(h)) * p for h, _, p in cerca)
        peso = sum(p for _, _, p in cerca) or 1
        return round(math.degrees(math.atan2(y, x)) % 360, 1), sum(s * p for _, s, p in cerca) / peso, peso

    primero = max(range(n), key=lambda i: suave[i])
    tono, saturacion, peso = centro(primero)
    otros = [i for i in range(n) if lejos(i * PASO + PASO / 2, tono) >= 40]
    segundo = None
    if otros:
        i = max(otros, key=lambda k: suave[k])
        t2, _, p2 = centro(i)
        if p2 >= peso * 0.22:
            segundo = t2
    return {"tono": tono, "saturacion": round(saturacion, 3), "parte": round(parte, 4), "segundo": segundo}


if __name__ == "__main__":
    for origen in sys.argv[1:]:
        try:
            print(json.dumps(color(abrir(origen))))
        except Exception as e:  # una portada que no abre no detiene nada: la edición se queda con su color
            print(json.dumps({"tono": None, "error": str(e)[:160]}))
