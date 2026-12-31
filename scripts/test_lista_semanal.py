#!/usr/bin/env python3
"""Pruebas de scripts/lista-semanal.py, de su uso en .github/workflows/triggui.yml y de las rutas Kids (C477, paso 1).

Correr:  python3 -I -B scripts/test_lista_semanal.py
"""
import importlib.util
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout, redirect_stderr
from unittest import mock
from datetime import datetime, timezone

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
_spec = importlib.util.spec_from_file_location("lista_semanal", os.path.join(AQUI, "lista-semanal.py"))
ls = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ls)

COMENTARIOS = "# 🎬 lista\n# Ejemplo:\n# Un libro | Alguien\n\n"


def escribir(ruta, texto):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(texto)


def tiendas(no=(), desconocidos=()):
    """Un revisor de tiendas de mentira: «no» para los que se nombran, «?» para los desconocidos, «si» para el resto."""
    vistos = []

    def revisar(libro):
        vistos.append(libro)
        titulo = libro.split(" | ")[0]
        if titulo in no:
            return "no", "no está como libro físico ni en Casa del Libro ni en Gandhi"
        if titulo in desconocidos:
            return "?", "las tiendas no respondieron"
        return "si", "se consigue en Gandhi"
    revisar.vistos = vistos
    return revisar


class Fixture(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.app = os.path.join(self.tmp.name, "app")
        self.con = os.path.join(self.tmp.name, "triggui-content")
        os.makedirs(self.app)
        os.makedirs(os.path.join(self.con, "data"))
        escribir(os.path.join(self.app, "lista-adultos.txt"), COMENTARIOS)
        escribir(os.path.join(self.app, "lista-kids.txt"), COMENTARIOS + "Heidi | Johanna Spyri\nMatilda | Roald Dahl\nPippi | Astrid Lindgren\n")
        escribir(os.path.join(self.con, "contenido_kids.json"),
                 json.dumps([{"titulo": "El principito", "autor": "Saint-Exupéry", "_slug": "el-principito"}]))

    def tearDown(self):
        self.tmp.cleanup()

    def decidir(self, evento="schedule", cron=ls.CRON_KIDS, modo="", catalogo="", ref="refs/heads/main", revisar=None, ahora=None):
        return ls.decidir(evento, cron, modo, catalogo, self.app, ref=ref, revisar=revisar or tiendas(), ahora=ahora)


class Lista(Fixture):
    def test_disparo_manual_normal_no_usa_la_lista(self):
        r = self.decidir(evento="workflow_dispatch", cron="", modo="📘 Un libro específico", catalogo="kids")
        self.assertEqual((r["hay"], r["libro"], r["catalogo"]), ("", "", ""))

    def test_kids_publica_el_primero_aprobado_que_se_consigue(self):
        r = self.decidir()
        self.assertEqual((r["hay"], r["libro"], r["catalogo"], r["origen"], r["saltados"]),
                         ("true", "Heidi | Johanna Spyri", "kids", "lista", ""))

    def test_salta_los_que_no_se_consiguen_y_los_deja_en_la_lista(self):
        rev = tiendas(no=("Heidi",))
        r = self.decidir(revisar=rev)
        self.assertEqual(r["libro"], "Matilda | Roald Dahl")
        self.assertIn("Heidi | Johanna Spyri", r["saltados"])
        self.assertEqual(rev.vistos, ["Heidi | Johanna Spyri", "Matilda | Roald Dahl"])

    def test_si_las_tiendas_no_responden_toma_el_aprobado(self):
        r = self.decidir(revisar=tiendas(desconocidos=("Heidi",)))
        self.assertEqual((r["hay"], r["libro"]), ("true", "Heidi | Johanna Spyri"))

    def test_si_ninguno_se_consigue_sale_el_que_sigue_con_otras_tiendas(self):
        # Badir, 27 de diciembre de 2026: «no importa si no lo tienen ni casa del libro ni gandhi»; y el 30: todo 2027, solo.
        r = self.decidir(revisar=tiendas(no=("Heidi", "Matilda", "Pippi")))
        self.assertEqual((r["hay"], r["libro"], r["catalogo"], r["forzar"]), ("true", "Heidi | Johanna Spyri", "kids", "true"))
        self.assertEqual(r["saltados"].count("("), 2)
        self.assertIn("Buscalibre y Amazon", r["mensaje"])

    def test_los_de_un_dia_en_especial_esperan_su_dia_y_ese_dia_van_primero(self):
        escribir(os.path.join(self.app, "fechas-fijas.json"), json.dumps({"kids": {"2027-12-20": "Matilda | Roald Dahl"}, "adultos": {"2027-12-20": "Heidi | Johanna Spyri"}}))
        vispera = lambda *a: datetime(*a, tzinfo=timezone.utc)
        antes, ese, despues = vispera(2027, 12, 15, 22, 17), vispera(2027, 12, 19, 22, 17), vispera(2027, 12, 22, 22, 17)
        self.assertEqual(self.decidir(ahora=antes)["libro"], "Heidi | Johanna Spyri")
        r = self.decidir(ahora=antes, revisar=tiendas(no=("Heidi",)))
        self.assertEqual(r["libro"], "Pippi | Astrid Lindgren")   # Matilda espera su día
        r = self.decidir(ahora=ese)
        self.assertEqual((r["libro"], r["forzar"], r["crono_para"][:10]), ("Matilda | Roald Dahl", "true", "2027-12-20"))
        r = self.decidir(ahora=ese, revisar=tiendas(no=("Matilda",)))
        self.assertEqual((r["libro"], r["forzar"]), ("Matilda | Roald Dahl", "true"))   # lo tengan o no
        self.assertIn("es el de este día", r["mensaje"])
        self.assertEqual(self.decidir(ahora=despues)["libro"], "Heidi | Johanna Spyri")
        r = self.decidir(ahora=antes, revisar=tiendas(no=("Heidi", "Pippi")))
        self.assertEqual(r["libro"], "Matilda | Roald Dahl")   # si de verdad no queda otro
        for roto in ("", "[]", '{"kids": []}', '{"kids": {"navidad": "Matilda | Roald Dahl"}}'):
            escribir(os.path.join(self.app, "fechas-fijas.json"), roto)
            self.assertEqual(self.decidir(ahora=ese)["libro"], "Heidi | Johanna Spyri", roto)

    def test_la_lista_vacia_no_elige_nada_sola(self):
        escribir(os.path.join(self.app, "lista-kids.txt"), COMENTARIOS)
        escribir(os.path.join(self.con, "data", "libros_master_kids.csv"), "titulo,autor\nMatilda,Roald Dahl\n")
        r = self.decidir()
        self.assertEqual((r["hay"], r["libro"], r["catalogo"]), ("", "", "kids"))
        self.assertIn("vacía", r["mensaje"])

    def test_sin_archivo_de_lista_no_truena(self):
        os.remove(os.path.join(self.app, "lista-kids.txt"))
        self.assertEqual(self.decidir()["hay"], "")

    def test_adultos_usan_la_lista_del_director_con_la_misma_regla(self):
        self.assertEqual(self.decidir(cron=ls.CRON_ADULTOS)["hay"], "")
        escribir(os.path.join(self.app, "lista-adultos.txt"), COMENTARIOS + "Libro raro | Nadie\nEsencialismo | Greg McKeown\n")
        r = self.decidir(cron=ls.CRON_ADULTOS, revisar=tiendas(no=("Libro raro",)))
        self.assertEqual((r["hay"], r["libro"], r["catalogo"]), ("true", "Esencialismo | Greg McKeown", "adulto"))

    def test_un_cron_desconocido_es_de_adultos(self):
        self.assertEqual(self.decidir(cron="0 9 * * *")["catalogo"], "adulto")

    def test_el_modo_publicar_usa_el_catalogo_elegido_y_solo_desde_main(self):
        r = self.decidir(evento="workflow_dispatch", cron="", modo="🎬 Publicar ya el siguiente libro", catalogo="kids")
        self.assertEqual((r["libro"], r["catalogo"]), ("Heidi | Johanna Spyri", "kids"))
        r = self.decidir(evento="workflow_dispatch", cron="", modo="🎬 Publicar ya el siguiente libro", catalogo="kids", ref="refs/heads/otra")
        self.assertEqual((r["hay"], r["libro"]), ("", ""))
        self.assertIn("solo corre desde main", r["mensaje"])

    def test_una_linea_que_queda_vacia_no_tapa_las_siguientes(self):
        escribir(os.path.join(self.app, "lista-kids.txt"), COMENTARIOS + "$$\n``\n  Heidi  |  Johanna Spyri \n")
        self.assertEqual(self.decidir()["libro"], "Heidi | Johanna Spyri")

    def test_lee_la_lista_con_bom(self):
        with open(os.path.join(self.app, "lista-kids.txt"), "w", encoding="utf-8-sig") as f:
            f.write("Heidi | Johanna Spyri\n")
        self.assertEqual(self.decidir()["libro"], "Heidi | Johanna Spyri")

    def test_limpiar_quita_lo_que_rompe_el_shell_y_las_salidas(self):
        self.assertEqual(ls.limpiar('Uno "dos"\n$(rm -rf) `x` \\ tres'), "Uno dos (rm -rf) x tres")
        self.assertEqual(len(ls.limpiar("a" * 500)), ls.LARGO_MAXIMO)

    def test_main_escribe_siete_salidas_y_el_resumen(self):
        resumen = os.path.join(self.tmp.name, "resumen.md")
        os.environ.update({"EVENTO": "schedule", "CRON": ls.CRON_KIDS, "MODO": "", "CATALOGO_MANUAL": "",
                           "REF": "refs/heads/main", "GITHUB_STEP_SUMMARY": resumen})
        try:
            salida, err = io.StringIO(), io.StringIO()
            with redirect_stdout(salida), redirect_stderr(err):
                ls.main(["--app", self.app, "--contenido", self.con, "--sin-tiendas"])
        finally:
            for k in ("EVENTO", "CRON", "MODO", "CATALOGO_MANUAL", "REF", "GITHUB_STEP_SUMMARY"):
                os.environ.pop(k, None)
        lineas = salida.getvalue().splitlines()
        self.assertEqual([l.split("=", 1)[0] for l in lineas], ["hay", "libro", "catalogo", "origen", "saltados", "crono_para", "forzar"])
        self.assertEqual(lineas[1], "libro=Heidi | Johanna Spyri")
        with open(resumen, encoding="utf-8") as f:
            self.assertIn("Heidi", f.read())


class PorWhatsApp(Fixture):
    """Lo que Badir manda con la foto de un libro sale en su turno, lo tengan o no las dos tiendas (27 de diciembre de 2026, 20:23)."""
    FIRMA = "# 📷 Badir, por WhatsApp, 27 de diciembre de 2026\n"

    def lista(self, texto):
        escribir(os.path.join(self.app, "lista-adultos.txt"), COMENTARIOS + texto)

    def test_sale_aunque_no_lo_tenga_ninguna(self):
        self.lista(self.FIRMA + "The End of Everything | M. John Harrison\n\n# 🗳️ Propuesta del robot\nOpen | Andre Agassi\n")
        r = self.decidir(cron=ls.CRON_ADULTOS, revisar=tiendas(no=("The End of Everything",)))
        self.assertEqual((r["hay"], r["libro"], r["forzar"], r["saltados"]), ("true", "The End of Everything | M. John Harrison", "true", ""))
        self.assertIn("lo pidió Badir", r["mensaje"])

    def test_los_demas_de_la_lista_siguen_su_regla(self):
        self.lista("# 🗳️ Propuesta del robot\nLibro raro | Nadie\n\n" + self.FIRMA + "Otro raro | Nadie\nMás raro | Nadie\n\nOpen | Andre Agassi\n")
        r = self.decidir(cron=ls.CRON_ADULTOS, revisar=tiendas(no=("Libro raro", "Otro raro", "Más raro")))
        self.assertEqual((r["libro"], r["forzar"]), ("Otro raro | Nadie", "true"))
        self.assertIn("Libro raro", r["saltados"])
        self.assertEqual(ls.pedidos_de_badir(os.path.join(self.app, "lista-adultos.txt")), {"Otro raro | Nadie", "Más raro | Nadie"})
        self.lista("Libro raro | Nadie\nOpen | Andre Agassi\n")
        r = self.decidir(cron=ls.CRON_ADULTOS, revisar=tiendas(no=("Libro raro",)))
        self.assertEqual((r["libro"], r["forzar"]), ("Open | Andre Agassi", ""))

    def test_en_kids_igual_y_la_firma_es_la_que_escribe_el_robot(self):
        escribir(os.path.join(self.app, "lista-kids.txt"), COMENTARIOS + self.FIRMA + "Cuento raro | Nadie\n")
        r = self.decidir(revisar=tiendas(no=("Cuento raro",)))
        self.assertEqual((r["libro"], r["catalogo"], r["forzar"]), ("Cuento raro | Nadie", "kids", "true"))
        for nombre in ("lista-adultos.txt", "lista-kids.txt"):   # las listas de verdad: cada firma se reconoce
            with open(os.path.join(RAIZ, nombre), encoding="utf-8") as f:
                for l in f:
                    if "Badir, por WhatsApp" in l and l.startswith("#"):
                        self.assertRegex(l, ls.FIRMA_DE_BADIR)


class Forzado(Fixture):
    """Una línea con «!» al inicio: las tiendas la revisan sin la marca y el horno la recibe completa (13 de diciembre
    de 2026: «Orejas de mariposa» detuvo Kids tres veces porque la puerta de identidad la confundía con otro libro)."""

    def test_las_tiendas_se_revisan_sin_la_marca_y_el_horno_la_recibe_completa(self):
        escribir(os.path.join(self.app, "lista-kids.txt"), COMENTARIOS + "!Heidi | Johanna Spyri\nMatilda | Roald Dahl\n")
        revisar = tiendas()
        r = self.decidir(revisar=revisar)
        self.assertEqual(revisar.vistos, ["Heidi | Johanna Spyri"])
        self.assertEqual(r["libro"], "!Heidi | Johanna Spyri")
        self.assertEqual(r["hay"], "true")

    def test_si_no_se_consigue_se_salta_igual_que_sin_marca(self):
        escribir(os.path.join(self.app, "lista-kids.txt"), COMENTARIOS + "!Heidi | Johanna Spyri\nMatilda | Roald Dahl\n")
        r = self.decidir(revisar=tiendas(no=("Heidi",)))
        self.assertEqual(r["libro"], "Matilda | Roald Dahl")
        self.assertIn("!Heidi | Johanna Spyri", r["saltados"])

    def test_ya_entro_reconoce_el_titulo_con_la_marca(self):
        self.assertTrue(ls.ya_entro("!El principito | Antoine", "kids", self.con))
        self.assertTrue(ls.ya_entro("! El principito | Antoine", "kids", self.con))
        self.assertEqual(ls.sin_forzar("!  Orejas de mariposa | Luisa Aguilar"), "Orejas de mariposa | Luisa Aguilar")
        self.assertEqual(ls.sin_forzar("Orejas de mariposa | Luisa Aguilar"), "Orejas de mariposa | Luisa Aguilar")

    def test_las_listas_de_verdad_se_leen_completas(self):
        """Las listas cambian cada semana: se prueba su forma, no qué libro va primero."""
        raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
        for nombre in (ls.LISTA_KIDS, ls.LISTA_ADULTOS):
            for linea in ls.lineas_utiles(os.path.join(raiz, nombre)):
                self.assertRegex(ls.sin_forzar(linea), r"^(?!!)[^|]+ \| [^|]+$", nombre)   # el «!» de «¡No!, dijo Conejo» es del título; el que se quita va al principio

    def test_el_tachado_del_flujo_encuentra_la_linea_con_la_marca(self):
        with open(os.path.join(RAIZ, ".github", "workflows", "triggui.yml"), encoding="utf-8") as f:
            texto = f.read()
        self.assertIn("limpiar(l.strip()) == libro", texto)   # compara la línea completa, con su «!»
        self.assertEqual(ls.limpiar("!Orejas de mariposa | Luisa Aguilar"), "!Orejas de mariposa | Luisa Aguilar")


def utc(año, mes, dia, hora, minuto=0):
    return datetime(año, mes, dia, hora, minuto, tzinfo=timezone.utc)


class Vispera(Fixture):
    """C831: la edición sale la tarde anterior y se escribe para el lunes o el jueves a las 7 de México."""

    def test_los_crones_son_domingo_y_miercoles_en_la_tarde_de_mexico(self):
        self.assertEqual(ls.CRON_KIDS, "17 22 * * 0,3")      # 22:17 UTC = 16:17 de México, domingo y miércoles
        self.assertEqual(ls.CRON_ADULTOS, "17 23 * * 0,3")   # 23:17 UTC = 17:17 de México, domingo y miércoles
        self.assertNotEqual(ls.CRON_KIDS, ls.CRON_ADULTOS)

    def test_el_cron_de_kids_publica_kids_y_el_de_adultos_adultos(self):
        self.assertEqual(ls.catalogo_de("schedule", ls.CRON_KIDS, ""), "kids")
        self.assertEqual(ls.catalogo_de("schedule", ls.CRON_ADULTOS, ""), "adulto")
        self.assertEqual(ls.catalogo_de("schedule", "0 11 * * 1,4", ""), "adulto")   # el cron viejo ya no es Kids

    def test_la_tarde_del_domingo_escribe_para_el_lunes_a_las_7(self):
        for t in (utc(2026, 12, 13, 22, 17), utc(2026, 12, 13, 23, 17), utc(2026, 12, 14, 4, 30)):   # 16:17, 17:17, 22:30
            self.assertEqual(ls.crono_para(t), "2026-12-14T07:00:00-06:00")

    def test_la_tarde_del_miercoles_escribe_para_el_jueves_a_las_7(self):
        self.assertEqual(ls.crono_para(utc(2026, 12, 16, 22, 17)), "2026-12-17T07:00:00-06:00")
        self.assertEqual(ls.crono_para(utc(2026, 12, 16, 23, 17)), "2026-12-17T07:00:00-06:00")

    def test_un_retraso_de_github_sigue_escribiendo_para_la_manana(self):
        self.assertEqual(ls.crono_para(utc(2026, 12, 14, 2, 50)), "2026-12-14T07:00:00-06:00")   # 20:50, tres horas tarde

    def test_a_media_semana_escribe_para_la_hora_en_que_corre(self):
        self.assertEqual(ls.crono_para(utc(2026, 12, 14, 13, 30)), "")   # lunes 7:30: el siguiente es el jueves
        self.assertEqual(ls.crono_para(utc(2026, 12, 15, 16, 0)), "")    # martes 10:00
        self.assertEqual(ls.crono_para(utc(2026, 12, 13, 18, 0)), "")    # domingo 12:00: faltan 19 horas

    def test_la_lista_entrega_la_hora_y_el_disparo_normal_no(self):
        r = self.decidir(cron=ls.CRON_KIDS, ahora=utc(2026, 12, 13, 22, 17))
        self.assertEqual(r["hay"], "true")
        self.assertEqual(r["crono_para"], "2026-12-14T07:00:00-06:00")
        self.assertIn("escrito para 2026-12-14T07:00:00-06:00", r["mensaje"])
        r = self.decidir(evento="workflow_dispatch", cron="", modo="📘 Un libro específico", catalogo="kids")
        self.assertEqual(r["crono_para"], "")

    def test_el_flujo_le_pasa_la_hora_al_horno(self):
        with open(os.path.join(RAIZ, ".github", "workflows", "triggui.yml"), encoding="utf-8") as f:
            texto = f.read()
        self.assertIn("crono_para: ${{ steps.leer.outputs.crono_para }}", texto)
        self.assertIn("TRIGGUI_CRONO_PARA: ${{ needs.lista.outputs.crono_para }}", texto)


class Tiendas(unittest.TestCase):
    """Cómo se lee la salida de tiendas-horno.mjs revisar."""

    def leer(self, codigo, salida):
        proc = subprocess.CompletedProcess(args=[], returncode=codigo, stdout=salida, stderr="")
        with mock.patch.object(ls.subprocess, "run", return_value=proc):
            return ls.revisar_con_horno("/x", "/x/tiendas.json")("Heidi | Johanna Spyri")

    def test_se_consigue(self):
        self.assertEqual(self.leer(0, "🛒 Se consigue en Gandhi: https://ejemplo/heidi"), ("si", "se consigue en Gandhi (https://ejemplo/heidi)"))
        self.assertEqual(self.leer(0, "🛒 Se consigue en Casa del Libro: https://casadelibro.com.mx/libro-x/9786070000000/1"),
                         ("si", "se consigue en Casa del Libro (https://casadelibro.com.mx/libro-x/9786070000000/1)"))
        self.assertEqual(self.leer(0, "listo"), ("si", "se consigue"))

    def test_no_se_consigue_con_su_motivo(self):
        estado, detalle = self.leer(3, "::error::«Heidi» no se consigue (está en el catálogo, pero agotado en las dos tiendas). No se genera nada.")
        self.assertEqual((estado, detalle), ("no", "está en el catálogo, pero agotado en las dos tiendas"))

    def test_las_tiendas_no_responden_es_desconocido(self):
        self.assertEqual(self.leer(3, "::error::«Heidi» no se consigue (no se pudo leer alguna de las tiendas). No se genera nada.")[0], "?")

    def test_otro_error_o_sin_node_es_desconocido(self):
        self.assertEqual(self.leer(1, "Error: algo")[0], "?")
        with mock.patch.object(ls.subprocess, "run", side_effect=OSError("sin node")):
            self.assertEqual(ls.revisar_con_horno("/x", "/t")("Heidi | J")[0], "?")
        with mock.patch.object(ls.subprocess, "run", side_effect=subprocess.TimeoutExpired("node", 1)):
            self.assertEqual(ls.revisar_con_horno("/x", "/t")("Heidi | J")[0], "?")


class Verificar(Fixture):
    def test_ya_entro_acepta_el_titulo_corto_o_el_largo(self):
        escribir(os.path.join(self.con, "contenido.json"),
                 json.dumps({"libros": [{"titulo": "12 reglas para vivir: Un antídoto al caos"}]}))
        self.assertTrue(ls.ya_entro("12 reglas para vivir | Jordan B. Peterson", "adulto", self.con))
        self.assertTrue(ls.ya_entro("12 Reglas para vivir: un antidoto al caos | J. B. Peterson", "adulto", self.con))
        self.assertTrue(ls.ya_entro("El principito | Antoine", "kids", self.con))
        self.assertFalse(ls.ya_entro("Reglas para vivir | Alguien", "adulto", self.con))
        self.assertFalse(ls.ya_entro("Matilda | Roald Dahl", "kids", self.con))
        self.assertFalse(ls.ya_entro("", "kids", self.con))
        self.assertFalse(ls.ya_entro("El | X", "kids", self.con))

    def test_ya_entro_con_slug_es_exacto(self):
        self.assertTrue(ls.ya_entro("Otro título | X", "kids", self.con, slug="el-principito"))
        self.assertFalse(ls.ya_entro("El principito | X", "kids", self.con, slug="otro-slug"))

    def test_verificar_sale_con_cero_o_uno(self):
        err = io.StringIO()
        with redirect_stderr(err):
            self.assertEqual(ls.main(["--verificar", "--catalogo", "kids", "--libro", "El Principito | A", "--contenido", self.con]), 0)
            self.assertEqual(ls.main(["--verificar", "--catalogo", "kids", "--libro", "Matilda | Roald Dahl", "--contenido", self.con]), 1)


class Workflow(unittest.TestCase):
    """El YAML usa la lista como espera el script, y el cron no se queda sin imágenes, sin proteger lo manual ni sin subir el catálogo."""

    @classmethod
    def setUpClass(cls):
        import yaml
        ruta = os.path.join(RAIZ, ".github", "workflows", "triggui.yml")
        with open(ruta, encoding="utf-8") as f:
            cls.texto = f.read()
        cls.yml = yaml.safe_load(cls.texto)
        cls.on = cls.yml.get("on") or cls.yml.get(True)
        i = cls.texto.index("\n  generar:\n")
        cls.generar = cls.texto[i:cls.texto.index("\n  reconstruir:\n")]

    def test_los_dos_cron_coinciden_con_el_script(self):
        crones = [c["cron"] for c in self.on["schedule"]]
        self.assertIn(ls.CRON_KIDS, crones)
        self.assertIn(ls.CRON_ADULTOS, crones)

    def test_el_boton_se_llama_publicar_y_no_hornear(self):
        opciones = self.on["workflow_dispatch"]["inputs"]["modo"]["options"]
        self.assertIn("🎬 Publicar ya el siguiente libro", opciones)
        self.assertNotIn("Hornear", self.texto)
        self.assertIn("needs.lista.outputs.hay", self.texto)

    def test_la_lista_entrega_sus_salidas_y_revisa_tiendas(self):
        job = self.yml["jobs"]["lista"]
        self.assertEqual(set(job["outputs"]), {"hay", "libro", "catalogo", "origen", "saltados", "crono_para", "forzar"})
        nombres = [p.get("name", "") for p in job["steps"]]
        self.assertTrue(any("triggui-content" in n for n in nombres))
        self.assertTrue(any("Node" in n for n in nombres))
        leer = next(p for p in job["steps"] if p.get("id") == "leer")
        self.assertIn("scripts/lista-semanal.py", leer["run"])
        self.assertNotIn("--sin-tiendas", leer["run"])
        self.assertEqual(leer["env"]["REF"], "${{ github.ref }}")

    def test_generar_ya_no_mira_solo_inputs_catalogo(self):
        self.assertNotIn("inputs.catalogo == 'kids'", self.generar.replace("(inputs.catalogo || needs.lista.outputs.catalogo) == 'kids'", ""))
        self.assertNotIn("CATALOG_MODE: ${{ inputs.catalogo || 'adulto' }}", self.generar)

    def test_el_cron_genera_imagenes_protege_lo_manual_y_sube_el_catalogo(self):
        self.assertNotRegex(self.generar, r"if: \$\{\{ inputs\.generar_imagenes(\s*\}\}| &&)")
        self.assertIn("PRESERVE_MANUAL: ${{ (inputs.preservar_manuales || github.event_name == 'schedule') && 'true' || 'false' }}", self.generar)
        self.assertNotIn('if [ "${{ inputs.modo_prueba }}" = "false" ]', self.texto)
        self.assertIn('if [ "${{ inputs.modo_prueba }}" != "true" ]', self.generar)

    def test_el_libro_de_la_lista_entra_por_env(self):
        self.assertIn("LIBRO_DE_LA_LISTA: ${{ needs.lista.outputs.libro }}", self.texto)
        self.assertNotRegex(self.texto, r'LIBRO_FINAL="\$\{\{ needs\.')

    def test_la_puerta_de_tiendas_detiene_la_lista_salvo_si_las_tiendas_no_responden(self):
        paso = next(p for p in self.yml["jobs"]["generar"]["steps"] if p.get("name") == "🛒 ¿Se consigue el libro? (Casa del Libro o Gandhi)")
        self.assertEqual(paso["env"]["FORZAR"], "${{ inputs.forzar_sin_tienda && 'forzar_sin_tienda' || needs.lista.outputs.forzar == 'true' && 'Badir, por WhatsApp' || '' }}")
        self.assertIn("contains(inputs.modo, '🎬')", paso["env"]["ES_LISTA"])
        self.assertIn('grep -q "no se pudo leer alguna de las tiendas"', paso["run"])
        self.assertIn('exit "$CODIGO"', paso["run"])
        self.assertNotIn("la lista de la semana' ||", self.texto)

    def test_generar_entrega_el_slug_y_consumir_lo_verifica(self):
        self.assertEqual(self.yml["jobs"]["generar"]["outputs"]["slug"], "${{ steps.guardado.outputs.slug }}")
        guardado = next(p for p in self.yml["jobs"]["generar"]["steps"] if p.get("id") == "guardado")
        self.assertIn("/tmp/triggui-committed.flag", guardado["run"])
        pasos = [p.get("name", "") for p in self.yml["jobs"]["consumir"]["steps"]]
        i = pasos.index("🔎 ¿El libro ya está en su catálogo?")
        self.assertLess(i, pasos.index("🎬 Consumir linea y dejar acta"))
        paso = self.yml["jobs"]["consumir"]["steps"][i]
        self.assertEqual(paso["env"]["SLUG"], "${{ needs.generar.outputs.slug }}")
        self.assertIn('scripts/lista-semanal.py --verificar', paso["run"])
        self.assertIn('--slug "$SLUG"', paso["run"])

    def test_consumir_solo_en_main_nunca_en_prueba_y_con_la_lista_kids(self):
        cond = self.yml["jobs"]["consumir"]["if"]
        self.assertIn("github.ref == 'refs/heads/main'", cond)
        self.assertIn("inputs.modo_prueba != true", cond)
        paso = next(p for p in self.yml["jobs"]["consumir"]["steps"] if p.get("name") == "🎬 Consumir linea y dejar acta")
        self.assertIn('LISTA="lista-kids.txt"; ACTA="ultimo-publicado-kids.txt"', paso["run"])
        self.assertIn('LISTA="lista-adultos.txt"; ACTA="ultimo-publicado.txt"', paso["run"])
        self.assertIn("encoding='utf-8-sig'", paso["run"])

    def test_consumir_limpia_la_linea_igual_que_el_script(self):
        paso = next(p for p in self.yml["jobs"]["consumir"]["steps"] if p.get("name") == "🎬 Consumir linea y dejar acta")
        run = paso["run"]
        py = run[run.index("python3 - <<'PY'\n") + len("python3 - <<'PY'\n"): run.index("\nPY\n")]
        compile(py, "consumir", "exec")
        self.assertIn("limpiar(l.strip()) == libro", py)
        i = py.index("def limpiar(t):")
        j = py.index("\n", py.index("return ' '.join", i))
        ns = {}
        exec("import re\n" + py[i:j], ns)
        for t in ["Heidi  |  Johanna Spyri", 'Uno "dos"\n$(rm) `x` \\ tres', "a" * 300, "El Principito | Antoine de Saint-Exupéry"]:
            self.assertEqual(ns["limpiar"](t), ls.limpiar(t))

    def test_reconstruir_no_depende_de_la_lista(self):
        i = self.texto.index("\n  reconstruir:\n")
        bloque = self.texto[i:self.texto.index("\n  consumir:\n")]
        self.assertNotIn("needs.lista", bloque)


_spec_rt = importlib.util.spec_from_file_location("revisar_tiendas", os.path.join(AQUI, "revisar-tiendas.py"))
rt = importlib.util.module_from_spec(_spec_rt)
_spec_rt.loader.exec_module(rt)


class RevisarTiendas(unittest.TestCase):
    """El flujo «🛒 Revisar tiendas de una lista»: parte la lista, revisa cada título y no publica nada."""

    def test_partir_por_punto_y_coma_o_renglon_sin_repetir(self):
        self.assertEqual(rt.partir('Heidi | Johanna Spyri; matilda | Roald Dahl\nHEIDI | Johanna Spyri;  ;"Raro" $x | A'),
                         ["Heidi | Johanna Spyri", "matilda | Roald Dahl", "Raro x | A"])
        self.assertEqual(len(rt.partir(";".join(f"L{n} | A" for n in range(rt.TOPE + 9)))), rt.TOPE)

    def test_la_tabla_cuenta_y_escapa_las_barras(self):
        texto, cuenta = rt.tabla(["Heidi | Johanna Spyri", "Matilda | Roald Dahl", "Pippi | A"],
                                 tiendas(no=("Matilda",), desconocidos=("Pippi",)))
        self.assertEqual(cuenta, {"si": 1, "no": 1, "?": 1})
        self.assertIn("| 1 | Heidi ¦ Johanna Spyri | ✅ se consigue |", texto)
        self.assertIn("Se consiguen 1 de 3", texto)

    def test_el_flujo_solo_lee(self):
        import yaml
        with open(os.path.join(RAIZ, ".github", "workflows", "revisar-tiendas.yml"), encoding="utf-8") as f:
            texto = f.read()
        yml = yaml.safe_load(texto)
        self.assertEqual(yml["permissions"], {"contents": "read"})
        self.assertNotRegex(texto, r"git (push|commit)")
        paso = yml["jobs"]["revisar"]["steps"][-1]
        self.assertEqual(paso["env"]["LIBROS"], "${{ inputs.libros }}")
        self.assertIn('--libros="$LIBROS"', paso["run"])
        self.assertFalse(yml["jobs"]["revisar"]["steps"][1]["with"]["persist-credentials"])


class RutasKids(unittest.TestCase):
    """Las páginas Kids apuntan a /kids/t/, no a /t/ (imagen para compartir, canónica y gemela en inglés)."""

    def test_el_generador_usa_la_carpeta_de_su_catalogo(self):
        codigo = (
            "import os, importlib.util\n"
            "os.environ['TRIGGUI_OUT_BASE']=os.environ['OUT']\n"
            "s=importlib.util.spec_from_file_location('be', os.environ['BE']); m=importlib.util.module_from_spec(s); s.loader.exec_module(m)\n"
            "print('RUTA=' + m.ruta_ediciones())\n")
        for out, esperado in (("public/kids/t", "/kids/t"), ("public/t", "/t")):
            p = subprocess.run([sys.executable, "-I", "-B", "-c", codigo], capture_output=True, text=True, timeout=60,
                               cwd=os.path.join(RAIZ, "experiments", "nucleus"),
                               env=dict(os.environ, OUT=out, BE=os.path.join(AQUI, "build-editions.py")))
            self.assertIn("RUTA=" + esperado, p.stdout, p.stderr[-400:])

    def test_el_generador_ya_no_arma_rutas_fijas_de_adultos(self):
        with open(os.path.join(AQUI, "build-editions.py"), encoding="utf-8") as f:
            codigo = f.read()
        self.assertNotRegex(codigo, r'f"\{(base_url|BASE_URL)\}/t/\{edicion_id\}')
        self.assertNotRegex(codigo, r"f['\"]\{?['\"]?\{base_url\}/t/\{edicion_id\}/")

    def test_ninguna_pagina_kids_apunta_a_la_ruta_de_adultos(self):
        carpeta = os.path.join(RAIZ, "public", "kids", "t")
        malas = []
        for slug in os.listdir(carpeta):
            for base, _, archivos in os.walk(os.path.join(carpeta, slug)):
                for n in archivos:
                    if n.endswith(".html"):
                        with open(os.path.join(base, n), encoding="utf-8") as f:
                            if f"https://app.triggui.com/t/{slug}/" in f.read():
                                malas.append(os.path.join(slug, n))
        self.assertEqual(malas, [])


class SinEsaPalabra(unittest.TestCase):
    """Decisión de Badir del 16 de noviembre de 2026, 17:43: en México esa palabra también es grosera. No aparece
    en nada que una persona vea: nombres de archivos, flujos, pasos, mensajes, actas ni registros de las corridas."""

    PALABRA = re.compile(r"(?i)\bcol(?:a|as)\b")
    ARCHIVOS = (
        ".github/workflows/triggui.yml", ".github/workflows/revisar-tiendas.yml",
        "scripts/lista-semanal.py", "scripts/revisar-tiendas.py", "scripts/test_lista_semanal.py",
        "lista-adultos.txt", "lista-kids.txt",
        "experiments/nucleus/tiendas-horno.mjs", "experiments/nucleus/tiendas.mjs",
        "experiments/nucleus/build-contenido-nucleus.js", "experiments/nucleus/momento-crono.js",
        "experiments/nucleus/test-momento-crono.mjs",
    )

    def test_ningun_archivo_de_la_lista_la_trae(self):
        hallazgos = []
        for rel in self.ARCHIVOS:
            with open(os.path.join(RAIZ, rel), encoding="utf-8") as f:
                for n, linea in enumerate(f, 1):
                    if self.PALABRA.search(linea):
                        hallazgos.append(f"{rel}:{n}")
        self.assertEqual(hallazgos, [])

    def test_ningun_nombre_de_archivo_la_trae(self):
        nombres = subprocess.run(["git", "-C", RAIZ, "ls-files"], capture_output=True, text=True, check=True).stdout
        malos = [n for n in nombres.splitlines() if self.PALABRA.search(os.path.basename(n).replace("-", " ").replace("_", " "))]
        self.assertEqual(malos, [])

    def test_la_lista_de_adultos_tiene_su_nombre_nuevo(self):
        self.assertEqual(ls.LISTA_ADULTOS, "lista-adultos.txt")
        self.assertTrue(os.path.exists(os.path.join(RAIZ, "lista-adultos.txt")))


if __name__ == "__main__":
    unittest.main(verbosity=1)
