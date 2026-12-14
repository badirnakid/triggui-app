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

PORTADA_BR = ("https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/d6/42/33/d6423317-bd88-cf69-7166-24c10285b857/"
              "9788551003435.jpg/3000x3000bb.jpg")   # «Princípios», la edición brasileña (Apple)
ISBN_MX = "9786077477020"                          # «Principios», Paidós México: el de la tienda
CORRIDA_P = [(pt.norm("Principios"), pt.norm("Ray Dalio"))]


def principios(**kw):
    b = {"titulo": "Principios", "autor": "Ray Dalio", "isbn": "", "portada": PORTADA_BR, "portada_url": PORTADA_BR,
         "tienda_compra": {"tienda": "casadelibro", "url": "https://casadelibro.com.mx/productos/principios/", "isbn": ISBN_MX,
                           "revisado": "2026-12-13"}}
    b.update(kw)
    return b


def con_control(d12):
    """Un ISBN-13 con su dígito de control, a partir de sus 12 primeras cifras."""
    return d12 + str((10 - sum(int(d12[k]) * (3 if k % 2 else 1) for k in range(12)) % 10) % 10)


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

    def test_no_cambia_una_portada_real_sin_prueba_de_otro_idioma(self):
        real = "https://books.google.com/books/content?id=X&printsec=frontcover&img=1&zoom=1"
        cat = {"libros": [libro(portada=real, portada_url=real)]}
        b = bajador({"t0": imagen(750, 750)})
        cambios, informe = pt.procesar(cat, True, CORRIDA, b)
        self.assertEqual((cambios, b.pedidas), ([], []))
        self.assertEqual(cat["libros"][0]["portada"], real)
        self.assertIn("no se toca", informe[0])

    # Caso 2 (13 dic 2026): «Principios» de Ray Dalio salió con la portada de la edición brasileña.
    def test_grupos_del_isbn(self):
        casos = {
            "9788551003435": "85",     # Brasil: la portada de «Principios»
            "9786077477020": "607",    # México: la de su tienda
            "9788496388727": "84",     # España
            "9780316450041": "0", "9781501111129": "1", "9798986406503": "979-8",   # Estados Unidos
            "9782075028677": "2",      # Francia
            "9788199733800": "81",     # India
            "9789584297778": "958", "9789501201802": "950", "9789681663469": "968", "9791387513382": "979-13",
        }
        for isbn, g in casos.items():
            self.assertEqual(pt.grupo_isbn(isbn), g, isbn)
        for d12, g in (("978650000000", "65"), ("978612400000", "612"), ("978996200000", "9962"), ("978999340000", "99934"),
                       ("978972000000", "972"), ("978989000000", "989"), ("979100000000", "979-10")):
            self.assertEqual(pt.grupo_isbn(con_control(d12)), g, d12)
        self.assertEqual(pt.grupo_isbn("607453361X"), "607", "un ISBN-10 se convierte")
        self.assertEqual(pt.grupo_isbn("9788551003436"), "", "dígito de control equivocado")
        self.assertEqual(pt.grupo_isbn(""), "")
        for g in ("84", "979-13", "607", "968", "970", "950", "987", "956", "958", "612", "9962", "99934"):
            self.assertIn(g, pt.GRUPOS_ESPANOL, g)
        for g in ("0", "1", "979-8", "2", "979-10", "3", "85", "65", "972", "989", "81", "88"):
            self.assertNotIn(g, pt.GRUPOS_ESPANOL, g)

    def test_isbn_de_la_portada(self):
        self.assertEqual(pt.isbn_de_la_portada(PORTADA_BR), "9788551003435")
        self.assertEqual(pt.isbn_de_la_portada("https://covers.openlibrary.org/b/isbn/9780811842105-L.jpg"), "9780811842105")
        self.assertEqual(pt.isbn_de_la_portada("https://covers.openlibrary.org/b/isbn/0316450049-L.jpg"), "9780316450041")
        self.assertEqual(pt.isbn_de_la_portada("https://images-na.ssl-images-amazon.com/images/P/607453361X.01.LZZZZZZZ.jpg"), "9786074533613")
        for sin in ("https://covers.openlibrary.org/b/id/13755915-L.jpg", "https://books.google.com/books/content?id=X&img=1",
                    SVG, "", None, "https://x.com/9788551003436.jpg", "https://x.com/19788551003435.jpg"):
            self.assertEqual(pt.isbn_de_la_portada(sin), "", sin)

    def test_principios_la_portada_brasilena_cambia_por_la_de_la_tienda(self):
        cat = {"libros": [principios()]}
        # Como Casa del Libro el 13 de diciembre: t0 diminuta (182×280) y t7 de 552×849.
        b = bajador({"t0": imagen(182, 280), "t7": imagen(552, 849)})
        cambios, informe = pt.procesar(cat, False, CORRIDA_P, b)
        x = cat["libros"][0]
        self.assertEqual(cambios, ["Principios"])
        self.assertEqual(x["portada"], "https://imagessl.casadellibro.com/a/l/t7/20/9786077477020.jpg")
        self.assertEqual(x["portada_url"], x["portada"])
        self.assertEqual(x["isbn"], ISBN_MX)
        self.assertNotIn("_isbn_google", x)
        self.assertEqual(x["_portada_previa"], {"portada": PORTADA_BR, "portada_url": PORTADA_BR, "isbn": ""})
        self.assertEqual((x["_portada_tienda"]["motivo"], x["_portada_tienda"]["w"], x["_portada_tienda"]["h"]), ("otro idioma", 552, 849))
        self.assertIn("grupo 85", informe[0])
        self.assertIn("🟢", informe[0])

    def test_el_motivo_texto_queda_marcado(self):
        cat = {"libros": [libro()]}
        pt.procesar(cat, True, CORRIDA, bajador({"t0": imagen(750, 750)}))
        self.assertEqual(cat["libros"][0]["_portada_tienda"]["motivo"], "texto")
        self.assertNotIn("_portada_previa", cat["libros"][0])

    def test_ingles_con_tienda_en_espanol_cambia_y_con_tienda_en_ingles_no(self):
        en = "https://covers.openlibrary.org/b/isbn/9781501111129-L.jpg"
        grit = [(pt.norm("Grit"), pt.norm("Angela Duckworth"))]
        cat = {"libros": [principios(titulo="Grit", autor="Angela Duckworth", portada=en, portada_url=en, isbn="9781501111129",
                                     tienda_compra={"tienda": "casadelibro", "isbn": "9786077483526"})]}
        cambios, _ = pt.procesar(cat, False, grit, bajador({"t0": imagen(500, 760)}))
        x = cat["libros"][0]
        self.assertEqual(cambios, ["Grit"])
        self.assertEqual((x["isbn"], x["_portada_previa"]["isbn"]), ("9786077483526", "9781501111129"))
        self.assertNotIn("_isbn_google", x, "el ISBN de antes queda en _portada_previa")
        # Un libro en inglés que la tienda vende en inglés: su portada en inglés es la buena.
        sueno = [(pt.norm("Why We Sleep"), pt.norm("Matthew Walker"))]
        cat2 = {"libros": [principios(titulo="Why We Sleep", autor="Matthew Walker", portada=en, portada_url=en,
                                      tienda_compra={"tienda": "casadelibro", "isbn": "9780141983769"})]}
        b = bajador({"t0": imagen(500, 760)})
        cambios2, informe2 = pt.procesar(cat2, False, sueno, b)
        self.assertEqual((cambios2, b.pedidas), ([], []))
        self.assertIn("no se toca", informe2[0])

    def test_otra_edicion_en_espanol_o_la_misma_no_se_toca(self):
        for portada_isbn, tienda_isbn in (("9788496388727", ISBN_MX),       # España y México: las dos en español
                                          ("9789584297778", "9786075691725"),  # Colombia y México
                                          (ISBN_MX, ISBN_MX)):                 # la misma edición
            u = "https://covers.openlibrary.org/b/isbn/%s-L.jpg" % portada_isbn
            cat = {"libros": [principios(portada=u, portada_url=u, tienda_compra={"tienda": "casadelibro", "isbn": tienda_isbn})]}
            b = bajador({"t0": imagen(500, 760)})
            cambios, _ = pt.procesar(cat, False, CORRIDA_P, b)
            self.assertEqual((cambios, b.pedidas), ([], []), portada_isbn)
            self.assertEqual(cat["libros"][0]["portada"], u)

    def test_la_portada_verificada_a_ojo_no_se_toca_mientras_siga_siendo_la_misma(self):
        vista = {"portada": PORTADA_BR, "fecha": "2026-12-13", "nota": "se queda"}
        cat = {"libros": [principios(_portada_verificada=vista)]}
        b = bajador({"t7": imagen(552, 849)})
        cambios, informe = pt.procesar(cat, False, CORRIDA_P, b)
        self.assertEqual((cambios, b.pedidas), ([], []))
        self.assertTrue(informe[0].endswith("no se toca"), informe[0])
        # Si la portada cambió después, la verificación ya no vale.
        cat2 = {"libros": [principios(_portada_verificada=dict(vista, portada="https://x.com/otra.jpg"))]}
        cambios2, _ = pt.procesar(cat2, False, CORRIDA_P, bajador({"t7": imagen(552, 849)}))
        self.assertEqual(cambios2, ["Principios"])
        # Una portada de texto se arregla aunque traiga una verificación vieja.
        cat3 = {"libros": [libro(_portada_verificada={"portada": SVG, "fecha": "2026-12-01"})]}
        cambios3, _ = pt.procesar(cat3, True, CORRIDA, bajador({"t0": imagen(750, 750)}))
        self.assertEqual(cambios3, ["Orejas de mariposa"])

    def test_otro_idioma_sin_portada_que_pase_no_toca_nada(self):
        cat = {"libros": [principios()]}
        cambios, informe = pt.procesar(cat, False, CORRIDA_P, bajador({"t0": imagen(182, 280)}))
        self.assertEqual(cambios, [])
        self.assertEqual(cat["libros"][0], principios())
        self.assertIn("sale como venía", informe[0])

    def test_todos_revisa_el_catalogo_y_el_ensayo_no_escribe(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = os.path.join(d, "contenido.json")
            otro = libro(titulo="Otro", autor="Alguien", portada="https://x.com/y.jpg", portada_url="https://x.com/y.jpg")
            texto = json.dumps({"libros": [principios(), otro]}, ensure_ascii=False, indent=2)
            with open(ruta, "w", encoding="utf-8") as f:
                f.write(texto)
            original = pt.bajar
            pt.bajar = bajador({"t7": imagen(552, 849)})
            try:
                with redirect_stdout(io.StringIO()) as salida:
                    self.assertEqual(pt.main(["--catalogo=" + ruta, "--todos", "--ensayo"]), 0)
                with open(ruta, encoding="utf-8") as f:
                    self.assertEqual(f.read(), texto, "el ensayo no escribe")
                self.assertIn("Ensayo: 1 libro(s)", salida.getvalue())
                self.assertIn("- 1 libro(s) con su portada real: no se tocan", salida.getvalue())
                with redirect_stdout(io.StringIO()):
                    self.assertEqual(pt.main(["--catalogo=" + ruta, "--todos", "--libros=" + os.path.join(d, "a.jsonl"), "--libro=" + os.path.join(d, "b.json")]), 0)
            finally:
                pt.bajar = original
            with open(ruta, encoding="utf-8") as f:
                nuevo = json.loads(f.read())
            self.assertTrue(nuevo["libros"][0]["portada"].endswith("/t7/20/9786077477020.jpg"))
            self.assertEqual(nuevo["libros"][1], otro, "el libro con su portada real no se toca")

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
