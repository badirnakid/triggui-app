#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pruebas de scripts/portada-tienda.py (C846): sin red; las portadas son imágenes hechas aquí.
Correr: python3 scripts/test_portada_tienda.py"""
import importlib.util
import io
import json
import os
import random
import sys
import tempfile
import unittest
from contextlib import redirect_stdout

AQUI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("portada_tienda", os.path.join(AQUI, "portada-tienda.py"))
pt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pt)

ISBN_BUENO = "9788496388727"        # «Orejas de mariposa», Kalandraka: el de la tienda
ISBN_GOOGLE = "9780103866079"       # el que dio Google, de otro libro
SVG = "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="


def imagen(w, h, ruido=True):
    """Un JPEG de w×h: con ruido de colores (una portada «real») o de un gris parejo (un placeholder)."""
    from PIL import Image
    if ruido:
        rnd = random.Random(w * 7 + h)
        im = Image.new("RGB", (w, h))
        im.putdata([(rnd.randrange(256), rnd.randrange(256), rnd.randrange(256)) for _ in range(w * h)])
    else:
        im = Image.new("RGB", (w, h), (205, 205, 205))
    b = io.BytesIO()
    im.save(b, "JPEG", quality=90)
    return b.getvalue()


def bajador(mapa):
    pedidas = []
    def bajar(url):
        pedidas.append(url)
        partes = url.split("/")   # https: · · imagessl.casadellibro.com · a · l · t0 · 27 · <isbn>.jpg
        return mapa.get(partes[5] if len(partes) > 5 else url)
    bajar.pedidas = pedidas
    return bajar


def libro(**kw):
    b = {"titulo": "Orejas de mariposa", "autor": "Luisa Aguilar", "portada": SVG, "portada_url": SVG, "isbn": ISBN_GOOGLE,
         "tienda_compra": {"tienda": "casadelibro", "url": "https://casadelibro.com.mx/productos/orejas-de-mariposa/", "isbn": ISBN_BUENO}}
    b.update(kw)
    return b


CORRIDA = [(pt.norm("Orejas de mariposa"), pt.norm("Luisa Aguilar"))]


class PortadaDeLaTienda(unittest.TestCase):
    def test_isbn13_como_la_escalera(self):
        self.assertEqual(pt.isbn13(ISBN_BUENO), ISBN_BUENO)
        self.assertEqual(pt.isbn13("978-84-96388-72-7"), ISBN_BUENO)
        self.assertEqual(pt.isbn13("9788496388728"), "", "dígito de control equivocado")
        self.assertEqual(pt.isbn13("8496388727"), ISBN_BUENO, "un ISBN-10 se convierte")
        self.assertEqual(pt.candidatas_casa_del_libro(ISBN_BUENO), [
            "https://imagessl.casadellibro.com/a/l/t0/27/9788496388727.jpg",
            "https://imagessl.casadellibro.com/a/l/t7/27/9788496388727.jpg"])

    def test_kids_con_portada_de_texto_toma_la_de_la_tienda_y_corrige_el_isbn(self):
        cat = {"libros": [libro()]}
        b = bajador({"t0": imagen(750, 750)})
        cambios, informe = pt.procesar(cat, True, CORRIDA, b)
        x = cat["libros"][0]
        self.assertEqual(cambios, ["Orejas de mariposa"])
        self.assertEqual(x["portada"], "https://imagessl.casadellibro.com/a/l/t0/27/9788496388727.jpg")
        self.assertEqual(x["portada_url"], x["portada"])
        self.assertEqual((x["isbn"], x["_isbn_google"]), (ISBN_BUENO, ISBN_GOOGLE))
        self.assertEqual(x["_portada_tienda"]["isbn"], ISBN_BUENO)
        self.assertEqual((x["_portada_tienda"]["w"], x["_portada_tienda"]["h"]), (750, 750))
        self.assertIn("🟢", informe[0])

    def test_si_t0_no_esta_usa_t7(self):
        cat = {"libros": [libro()]}
        b = bajador({"t7": imagen(552, 552)})
        pt.procesar(cat, True, CORRIDA, b)
        self.assertTrue(cat["libros"][0]["portada"].endswith("/t7/27/9788496388727.jpg"))
        self.assertEqual(len(b.pedidas), 2)

    def test_adultos_no_aceptan_una_portada_cuadrada_kids_si(self):
        cat = {"libros": [libro()]}
        cambios, _ = pt.procesar(cat, False, CORRIDA, bajador({"t0": imagen(750, 750), "t7": imagen(552, 552)}))
        self.assertEqual(cambios, [])
        self.assertEqual(cat["libros"][0]["portada"], SVG)
        cat2 = {"libros": [libro()]}
        cambios2, _ = pt.procesar(cat2, False, CORRIDA, bajador({"t0": imagen(500, 760)}))
        self.assertEqual(cambios2, ["Orejas de mariposa"], "una portada vertical sí pasa en adultos")

    def test_nunca_cambia_una_portada_real(self):
        real = "https://books.google.com/books/content?id=X&printsec=frontcover&img=1&zoom=1"
        cat = {"libros": [libro(portada=real, portada_url=real)]}
        b = bajador({"t0": imagen(750, 750)})
        cambios, informe = pt.procesar(cat, True, CORRIDA, b)
        self.assertEqual((cambios, b.pedidas), ([], []))
        self.assertEqual(cat["libros"][0]["portada"], real)
        self.assertIn("no se toca", informe[0])

    def test_solo_los_libros_de_la_corrida(self):
        otro = libro(titulo="Otro libro", autor="Alguien")
        cat = {"libros": [otro]}
        b = bajador({"t0": imagen(750, 750)})
        self.assertEqual(pt.procesar(cat, True, CORRIDA, b), ([], []))
        self.assertEqual(b.pedidas, [])

    def test_sin_isbn_de_tienda_o_invalido_no_toca_nada(self):
        for tienda in ({}, {"tienda": "ninguna"}, {"tienda": "gandhi", "isbn": "9788496388728"}):
            cat = {"libros": [libro(tienda_compra=tienda)]}
            b = bajador({"t0": imagen(750, 750)})
            cambios, _ = pt.procesar(cat, True, CORRIDA, b)
            self.assertEqual((cambios, b.pedidas), ([], []), tienda)
            self.assertEqual(cat["libros"][0]["isbn"], ISBN_GOOGLE)

    def test_rechaza_placeholder_diminuta_y_muy_ligera(self):
        for img in (imagen(600, 900, ruido=False), imagen(200, 300), b"\xff\xd8" + b"0" * 3000):
            cat = {"libros": [libro()]}
            cambios, _ = pt.procesar(cat, True, CORRIDA, bajador({"t0": img, "t7": img}))
            self.assertEqual(cambios, [])
            self.assertEqual(cat["libros"][0]["portada"], SVG)

    def test_el_isbn_igual_no_deja_isbn_google(self):
        cat = {"libros": [libro(isbn=ISBN_BUENO)]}
        pt.procesar(cat, True, CORRIDA, bajador({"t0": imagen(750, 750)}))
        self.assertNotIn("_isbn_google", cat["libros"][0])

    def test_main_lee_el_manifiesto_y_escribe_como_el_horno(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = os.path.join(d, "contenido_kids.json")
            cat = {"version": "x", "libros": [libro(), libro(titulo="Otro", autor="Alguien")]}
            with open(ruta, "w", encoding="utf-8") as f:
                f.write(json.dumps(cat, ensure_ascii=False, indent=2))
            man = os.path.join(d, "lote.jsonl")
            with open(man, "w", encoding="utf-8") as f:
                f.write(json.dumps({"titulo": "Orejas de mariposa", "autor": "Luisa Aguilar", "slug": "orejas-de-mariposa"}) + "\n")
            original = pt.bajar
            pt.bajar = bajador({"t0": imagen(750, 750)})
            try:
                with redirect_stdout(io.StringIO()) as salida:
                    self.assertEqual(pt.main(["--catalogo=" + ruta, "--libros=" + man, "--libro=" + os.path.join(d, "no-hay.json")]), 0)
            finally:
                pt.bajar = original
            with open(ruta, encoding="utf-8") as f:
                texto = f.read()
            nuevo = json.loads(texto)
            self.assertEqual(texto, json.dumps(nuevo, ensure_ascii=False, indent=2), "mismo formato que el horno, sin salto final")
            self.assertTrue(nuevo["libros"][0]["portada"].startswith("https://imagessl.casadellibro.com/"))
            self.assertEqual(nuevo["libros"][1]["portada"], SVG, "el libro que no es de la corrida no se toca")
            self.assertIn("1 libro(s) con la portada de su tienda", salida.getvalue())

    def test_main_sin_manifiesto_no_escribe(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = os.path.join(d, "contenido_kids.json")
            texto = json.dumps({"libros": [libro()]}, ensure_ascii=False, indent=2)
            with open(ruta, "w", encoding="utf-8") as f:
                f.write(texto)
            with redirect_stdout(io.StringIO()):
                self.assertEqual(pt.main(["--catalogo=" + ruta, "--libros=" + os.path.join(d, "a.jsonl"), "--libro=" + os.path.join(d, "b.json")]), 0)
            with open(ruta, encoding="utf-8") as f:
                self.assertEqual(f.read(), texto)


if __name__ == "__main__":
    r = unittest.main(argv=[sys.argv[0], "-q"], exit=False)
    n = r.result.testsRun
    print(("Todo en verde: %d pruebas pasadas." % n) if r.result.wasSuccessful() else "FALLÓ")
    sys.exit(0 if r.result.wasSuccessful() else 1)
