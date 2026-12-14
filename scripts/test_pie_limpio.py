#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pruebas de pie_limpio.py (C863 y C866): el pie público nunca lleva la reserva del juez, lo que ya está bien no se toca,
y cada pie tiene su gemelo en inglés.
Los casos son pies reales del catálogo del 14 de diciembre de 2026.  Uso: python3 scripts/test_pie_limpio.py"""
import importlib.util
import json
import os
import sys
import unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import pie_limpio as P  # noqa: E402


def _modulo(nombre, archivo):
    spec = importlib.util.spec_from_file_location(nombre, os.path.join(AQUI, archivo))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


class Reservas(unittest.TestCase):
    """Lo que el juez dudó se queda fuera; lo que dijo de la música se queda."""

    def test_corta_la_conjuncion(self):
        self.assertEqual(P.limpiar("Rondo de Beethoven ligero y juguetón, buen cierre luminoso, aunque menos singular que la Primavera."),
                         "Rondo de Beethoven ligero y juguetón, buen cierre luminoso.")
        self.assertEqual(P.limpiar("Marie Kondo presenta su método de organización, aunque no se centra en la espiritualidad del libro."),
                         "Marie Kondo presenta su método de organización.")
        self.assertEqual(P.limpiar("Wright explores cooperation and morality but does not focus on the book's main thread."),
                         "Wright explores cooperation and morality.")

    def test_quita_la_carencia_con_sin(self):
        self.assertEqual(P.limpiar("Bach sereno y ordenado; acompaña la reflexión sin subir mucho el ánimo."),
                         "Bach sereno y ordenado; acompaña la reflexión.")
        self.assertEqual(P.limpiar("Dexter Gordon en pulso relajado y largo; sostiene la lectura con calidez, sin mucho hook que empuje."),
                         "Dexter Gordon en pulso relajado y largo; sostiene la lectura con calidez.")

    def test_inciso_concesivo(self):
        self.assertEqual(P.limpiar("Una pieza clásica que, aunque hermosa, no eleva el ánimo como se espera."), "Una pieza clásica hermosa.")
        self.assertEqual(P.limpiar("Una sonata que, aunque emotiva, no logra conectar con el ánimo de la obra."), "Una sonata emotiva.")

    def test_sin_salvacion_va_al_respaldo(self):
        rol = P.POR_ROL["profundizar"]
        self.assertEqual(P.limpiar("Vivaldi en modo menor: tensión y frío que pide otra estación, poco eco con un libro sobre simplificar.", rol), rol)
        self.assertEqual(P.limpiar("La energía del Barber of Seville puede distraer, pero su ritmo es juguetón.", rol), rol)
        self.assertEqual(P.limpiar("La pieza evoca una melancolía que no acompaña el mensaje de perseverancia del libro.", rol), rol)
        self.assertEqual(P.limpiar("", rol), rol)
        self.assertEqual(P.limpiar(None, rol), rol)

    def test_nunca_a_media_palabra(self):
        largo = ("La suite del propio Horton: el tema que acompaña al elefante, la música canónica del cuento; "
                 "el adulto sonríe y el niño se enciende desde el principio hasta el final.")
        self.assertEqual(P.limpiar(largo), "La suite del propio Horton: el tema que acompaña al elefante, la música canónica del cuento.")
        sin_pausa = P.limpiar("palabra " * 40)
        self.assertLessEqual(len(sin_pausa), P.MAXIMO)
        self.assertTrue(sin_pausa.endswith("…"))


class LoBuenoNoSeToca(unittest.TestCase):
    BUENOS = [
        "Piano cálido y ligero; un eco amable.",
        "Una melodía suave que acompaña el viaje del aprendizaje sin distraer.",
        "Mozart en su Romanza: calma lírica que sostiene la lectura sin pedir protagonismo.",
        "McKeown explica cómo el éxito lleva a ejecutivos a perder el foco al intentar hacerlo todo, a partir de la idea de 'menos pero mejor'.",
        "Un clásico que inspira a luchar y no rendirse, ideal para el mensaje del libro.",
        "Entrevista en la que Wright define qué entiende por genio y por qué el logro académico no es requisito.",
        "Nguyen habla sobre la importancia de no creer todo lo que pensamos, un eco de la liberación del sufrimiento.",
        "Melodía de piano reconocible y tierna; sube un poco el ánimo sin pesar.",
        "La Rapsodia Húngara No. 2 es vibrante.",
        "A talk to slow down before opening the book: the same air this edition asks for.",
    ]

    def test_identicos(self):
        for p in self.BUENOS:
            self.assertEqual(P.limpiar(p, "RESPALDO"), p, p)
            self.assertEqual(P.reserva(p), "", p)

    def test_la_puerta_ve_la_reserva(self):
        self.assertEqual(P.reserva("Un resumen de ideas del libro que puede despertar interés, pero no profundiza."), "pero")
        self.assertTrue(P.reserva("Raga Mishra Piloo con pulso rítmico en el gat; más vivo que la versión larga."))
        self.assertTrue(P.reserva("Martin Meadows recounts his experience in a prisoner camp, with no direct connection to self-discipline."))
        # C866: las tres que el primer barrido no vio
        self.assertTrue(P.reserva("La melancolía de esta pieza puede contrastar con el ánimo de conexión que busca el libro."))
        self.assertTrue(P.reserva("Jazz vocal oscuro y melancólico; baja el pulso en lugar de elevar el ánimo de este libro de prosperidad."))
        self.assertTrue(P.reserva("Amanecer de Peer Gynt: brillo sereno que despierta sin aturdir; el eco al cuento es tenue."))


class ElHornoLoUsa(unittest.TestCase):
    """resolve-musica y resolve-videos publican el pie pasado por pie_limpio."""

    def test_musica(self):
        rm = _modulo("rm_pie", "resolve-musica.py")
        self.assertEqual(rm._pie("Una pieza que invita a la introspección, pero no eleva el ánimo.", "profundizar"),
                         "Una pieza que invita a la introspección.")
        self.assertEqual(rm._pie("Vivaldi en modo menor, poco eco con el libro.", "abrir"), P.POR_ROL["abrir"])

    def test_video(self):
        rv = _modulo("rv_pie", "resolve-videos.py")
        self.assertEqual(rv._pie("Un resumen que presenta las ideas centrales del libro, pero no invita a abrirlo."),
                         "Un resumen que presenta las ideas centrales del libro.")
        self.assertEqual(rv._pie("  dos   espacios "), "dos espacios")


class ElGemeloEnIngles(unittest.TestCase):
    """C866: el pie en inglés acompaña al español ya limpio; si el español cayó al rol, el inglés también."""

    def test_gemelo(self):
        self.assertEqual(P.gemelo("Bach sereno y ordenado; acompaña la reflexión.", "Serene, orderly Bach; it keeps reflection company."),
                         "Serene, orderly Bach; it keeps reflection company.")
        self.assertEqual(P.gemelo("Una pieza que invita a la introspección.", "A piece that invites introspection, but it does not lift the mood."),
                         "A piece that invites introspection.")
        self.assertEqual(P.gemelo(P.POR_ROL["aterrizar"], "Whatever the judge said.", "aterrizar"), P.POR_ROL_EN["aterrizar"])
        self.assertEqual(P.gemelo("", "Something."), "")
        self.assertEqual(P.gemelo("Un pie limpio y suficiente.", None), "")

    def test_el_horno_guarda_el_gemelo(self):
        rm = _modulo("rm_gemelo", "resolve-musica.py")
        self.assertTrue(callable(rm.pie_limpio.gemelo))
        rv = _modulo("rv_gemelo", "resolve-videos.py")
        self.assertTrue(callable(rv.pie_limpio.gemelo))


class ElCatalogoVivo(unittest.TestCase):
    """Si triggui-content está al lado (local o en el horno), ningún pie publicado lleva reserva."""

    def test_catalogos(self):
        base = next((b for b in (os.environ.get("TRIGGUI_CONTENT_ROOT") or "", os.path.join(AQUI, "..", "..", "triggui-content"),
                                 os.path.join(AQUI, "..", "triggui-content")) if b and os.path.exists(os.path.join(b, "contenido_publico.json"))), None)
        if not base:
            self.skipTest("triggui-content no está al lado")
        malos, sin_gemelo = [], []
        for f in ("contenido_publico.json", "contenido_kids_publico.json"):
            for b in json.load(open(os.path.join(base, f), encoding="utf-8")).get("libros") or []:
                for clave in ("_musica", "_video"):
                    for c in ((b.get(clave) or {}).get("candidatos") or []):
                        for k in ("pie", "pie_en"):
                            if P.reserva(c.get(k) or ""):
                                malos.append("%s · %s · %s" % (f, b.get("titulo"), c.get(k)))
                        if c.get("pie") and not c.get("pie_en"):   # C866: la página en inglés no cae al español
                            sin_gemelo.append("%s · %s · %s" % (f, b.get("titulo"), c.get("pie")))
        self.assertEqual(malos, [], "\n".join(malos[:20]))
        self.assertEqual(sin_gemelo, [], "\n".join(sin_gemelo[:20]))


if __name__ == "__main__":
    unittest.main(verbosity=1)
