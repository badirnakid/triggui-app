# -*- coding: utf-8 -*-
"""El revisor cuida lo que se le declaró a las tiendas: sin groserías, sexo ni drogas en ningún texto de un libro, y la Espiral sin video dentro de la app.
Correr: python3 scripts/test_revisor_tiendas.py"""
import importlib.util, os, unittest
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "agente-revisor.py")
S = importlib.util.spec_from_file_location("revisor", P); R = importlib.util.module_from_spec(S); S.loader.exec_module(R)
libro = lambda **k: {"titulo": "Prueba", **k}

class Tiendas(unittest.TestCase):
    def setUp(self): R.H.clear(); R.OK.clear()
    def test_encuentra_hasta_lo_que_no_se_ve(self):
        self.assertEqual(R.palabras_de_tienda(libro(_nucleus={"book_grounding_anchors": {"key_terms": ["mariguana del conejo"]}})), [("mariguana", "key_terms")])
        self.assertEqual(R.palabras_de_tienda(libro(frases=["Vete al CARAJO, dijo."])), [("carajo", "frases")])
        self.assertEqual(R.palabras_de_tienda(libro(frases_en=["What the fucking point?"])), [("fucking", "frases_en")])
        self.assertEqual(R.palabras_de_tienda(libro(tagline="Una novela erótica")), [("erotica", "tagline")])
    def test_no_se_confunde(self):
        for t in ("la convierte en la heroína de su propia vida", "the heroine of her own life", "la computadora y la disputa", "su envergadura", "madriguera del conejo", "conexión con el sexo opuesto"):
            self.assertEqual(R.palabras_de_tienda(libro(frases=[t])), [], t)
    def test_no_mira_nombres_de_otros_ni_lo_que_el_libro_no_es(self):
        self.assertEqual(R.palabras_de_tienda(libro(_musica={"candidatos": [{"titulo": "Shitkickers"}]}, _video={"candidatos": [{"titulo": "Fuck fear"}]}, anti_patterns=["novela erótica"], portada="https://x.mx/porno.jpg")), [])
    def test_kids_en_rojo_y_adultos_en_naranja(self):
        R.auditar_lo_declarado([libro(frases=["qué mierda"])], [libro(frases=["marihuana"])])
        self.assertEqual([(h["id"], h["sev"]) for h in R.H], [("T1k", "🔴"), ("T1", "🟠")])
    def test_todo_bien_y_la_espiral_sin_video(self):
        R.auditar_lo_declarado([libro(frases=["Una idea buena."])], [libro(frases=["Un cuento."])])
        self.assertEqual(R.H, []); self.assertEqual(len(R.OK), 2)
    def test_avisa_si_vuelven_los_videos(self):
        leer = R.leer; R.leer = lambda p: leer(p).replace("if (window.ReactNativeWebView) return [];", "")
        try: R.auditar_lo_declarado([], [])
        finally: R.leer = leer
        self.assertEqual([h["id"] for h in R.H], ["T2"])

if __name__ == "__main__": unittest.main(verbosity=0)
