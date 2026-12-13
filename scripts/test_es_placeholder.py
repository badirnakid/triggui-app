#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""🖼️ C837 · El detector de placeholders: el gris de Google de zoom=3 es placeholder; una portada real nunca.
Uso: python3 -I -B scripts/test_es_placeholder.py"""
import io, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
from es_placeholder import es_placeholder


def png(im):
    b = io.BytesIO(); im.save(b, "PNG"); return b.getvalue()


def gris_de_google():
    # Como el de zoom=3: gris parejo (~147 a 160), barras rayadas claras, un filete blanco y el ícono apenas más oscuro.
    im = Image.new("RGB", (575, 829), (158, 160, 162))
    d = ImageDraw.Draw(im)
    d.rectangle((30, 30, 545, 799), fill=(150, 152, 154))
    for y0 in (250, 330, 690):
        for x in range(150, 430, 6):
            d.line((x, y0, x + 18, y0 + 36), fill=(205, 207, 209), width=2)
    d.line((55, 640, 520, 640), fill=(235, 235, 235), width=2)
    d.rectangle((485, 760, 520, 790), fill=(140, 142, 144))
    return im


class Detector(unittest.TestCase):
    def test_el_gris_de_google_de_zoom3_es_placeholder(self):
        self.assertEqual(es_placeholder(png(gris_de_google())), 1)

    def test_el_placeholder_claro_de_siempre_sigue_siendo_placeholder(self):
        im = Image.new("RGB", (128, 192), (235, 235, 235))
        ImageDraw.Draw(im).rectangle((20, 60, 108, 80), fill=(200, 200, 200))
        self.assertEqual(es_placeholder(png(im)), 1)

    def test_una_portada_oscura_no_es_placeholder(self):
        im = Image.new("RGB", (552, 826), (20, 24, 48))
        ImageDraw.Draw(im).ellipse((60, 150, 490, 580), fill=(230, 226, 220))
        self.assertEqual(es_placeholder(png(im)), 0)

    def test_una_portada_blanca_minimalista_con_texto_negro_no_es_placeholder(self):
        im = Image.new("RGB", (400, 600), (250, 250, 248))
        d = ImageDraw.Draw(im)
        for y in range(80, 200, 14):
            d.rectangle((60, y, 340, y + 7), fill=(10, 10, 10))
        self.assertEqual(es_placeholder(png(im)), 0)

    def test_una_portada_blanca_con_retrato_gris_claro_y_titulo_rojo_no_es_placeholder(self):
        # Como «Lovemarks»: fondo blanco, un retrato de letras gris claro (sin nada oscuro) y el título en rojo.
        im = Image.new("RGB", (408, 500), (252, 252, 252))
        d = ImageDraw.Draw(im)
        for y in range(40, 400, 6):
            for x in range(60 + (y % 12), 350, 9):
                d.point((x, y), fill=(150, 150, 150))
        d.ellipse((90, 60, 330, 380), outline=(160, 160, 160), width=6)
        d.rectangle((40, 420, 250, 445), fill=(200, 30, 40))
        self.assertEqual(es_placeholder(png(im)), 0)

    def test_imagen_ilegible_nunca_bloquea(self):
        self.assertEqual(es_placeholder(b"no es una imagen"), 0)


if __name__ == "__main__":
    unittest.main(verbosity=1)
