#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pruebas de candidatas() en scripts/portada-app.py: las versiones mayores de la MISMA imagen que se intentan (sin red).
Correr: python3 scripts/test_portada_app.py"""
import importlib.util
import os
import sys
import unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
_argv = sys.argv
sys.argv = [_argv[0]]   # portada-app.py lee sus opciones al importarse
_spec = importlib.util.spec_from_file_location("portada_app", os.path.join(AQUI, "portada-app.py"))
pa = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pa)
sys.argv = _argv

CDL = "https://imagessl.casadellibro.com/a/l/%s/%s/%s.jpg"
AMZ = "https://images-na.ssl-images-amazon.com/images/P/%s.01._SCRMZZZZZZ_.jpg"


class Candidatas(unittest.TestCase):
    def test_casa_del_libro_prueba_su_otra_medida_y_amazon_por_el_isbn10(self):
        # «Principios», Paidós México: la de la tienda mide 552 px; la de Amazon, 1669 (13 dic 2026).
        self.assertEqual(pa.candidatas(CDL % ("t7", "20", "9786077477020")),
                         [CDL % ("t0", "20", "9786077477020"), AMZ % "6077477028"])
        self.assertEqual(pa.candidatas(CDL % ("t0", "26", "9786077483526")),
                         [CDL % ("t7", "26", "9786077483526"), AMZ % "6077483524"])

    def test_isbn10_con_x(self):
        self.assertEqual(pa.candidatas(CDL % ("t0", "13", "9786074533613"))[-1], AMZ % "607453361X")

    def test_un_979_no_tiene_isbn10(self):
        self.assertEqual(pa.candidatas(CDL % ("t0", "82", "9791387513382")), [CDL % ("t7", "82", "9791387513382")])

    def test_apple_a_3000_tambien_desde_ancho_fijo(self):
        base = "https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/d6/42/33/x/9788551003435.jpg/"
        for medida in ("626x0w.jpg", "552x0w.jpg", "100x100bb.jpg", "600x600cc.jpg"):
            self.assertEqual(pa.candidatas(base + medida), [base + "3000x3000bb.jpg"], medida)
        self.assertEqual(pa.candidatas(base + "3000x3000bb.jpg"), [], "la de 3000 ya es la mayor")

    def test_lo_de_antes_no_cambia(self):
        self.assertEqual(pa.candidatas("https://covers.openlibrary.org/b/id/13755915-L.jpg"), ["https://covers.openlibrary.org/b/id/13755915.jpg"])
        self.assertEqual(pa.candidatas("https://example.com/portada.jpg"), [])
        self.assertEqual(pa.candidatas("https://imagessl.casadellibro.com/a/l/t0/27/no-es-isbn.jpg"), [])


if __name__ == "__main__":
    r = unittest.main(argv=[sys.argv[0], "-q"], exit=False)
    n = r.result.testsRun
    print(("Todo en verde: %d pruebas pasadas." % n) if r.result.wasSuccessful() else "FALLÓ")
    sys.exit(0 if r.result.wasSuccessful() else 1)
