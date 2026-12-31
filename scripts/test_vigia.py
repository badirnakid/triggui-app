#!/usr/bin/env python3
"""Pruebas del vigía (scripts/vigia.py), sin red: python3 -I -B scripts/test_vigia.py"""
import datetime
import importlib.util
import json
import os
import re
import sys
import tempfile
import unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("vigia", os.path.join(AQUI, "vigia.py"))
v = importlib.util.module_from_spec(_s)
_s.loader.exec_module(v)
UTC = datetime.timezone.utc


def momento(*a):
    return datetime.datetime(*a, tzinfo=UTC)


class Mundo:
    """GitHub y la red de mentira. Todo está bien mientras no se diga otra cosa."""

    def __init__(self, ahora, listas=(9, 9), ediciones=None, corridas=None, flujos=None, propuestas=(), asuntos=(), salud=None, caidas=(), pago=(303, "https://checkout.stripe.com/c/pay/x"), llaves=None, contesta=None):
        self.ahora, self.app = ahora, tempfile.mkdtemp()
        self.llaves, self.contesta, self.preguntas = llaves or {}, contesta or {}, []
        os.mkdir(os.path.join(self.app, "ia"))
        with open(os.path.join(AQUI, "..", "ia", "config.json"), encoding="utf-8") as de, open(os.path.join(self.app, "ia", "config.json"), "w", encoding="utf-8") as a:
            a.write(de.read())
        for perfil, n in zip(("adultos", "kids"), listas):
            with open(os.path.join(self.app, f"lista-{perfil}.txt"), "w", encoding="utf-8") as f:
                f.write("# la lista\n" + "".join(f"Libro {i} | Autor\n" for i in range(n)))
        self.ediciones = ediciones or {}
        self.corridas, self.flujos, self.propuestas = list(corridas or []), dict(flujos or {}), list(propuestas)
        self.asuntos = [{"number": 10 + i, "title": "🦉", "body": f"x {v.MARCA}{c} -->", "createdAt": cuando, "author": {"login": quien}} for i, (c, cuando, quien) in enumerate(asuntos)]
        self.salud, self.caidas, self.pago, self.hechas, self.pedidas = salud, caidas, pago, [], []

    def gh(self, *a):
        self.hechas.append(a)
        if a[0] == "api":
            archivo = re.search(r"workflows/([a-z-]+\.yml)/runs", a[1]).group(1)
            return json.dumps({"workflow_runs": self.corridas if archivo == "triggui.yml" else self.flujos.get(archivo, [corrida()])})
        if a[:2] == ("pr", "list"):
            return json.dumps(self.propuestas)
        if a[:2] == ("issue", "list"):
            return json.dumps(self.asuntos)
        return ""

    def trae(self, url, seguir=True):
        self.pedidas.append(url)
        if any(c in url for c in self.caidas):
            return 500, ""
        if "contenido" in url:
            perfil = "kids" if "kids" in url else "adultos"
            return 200, json.dumps({"libros": [{"titulo": "El de hoy", "_manual_generated_at": self.ediciones.get(perfil) or v.horno_que_toca(perfil, self.ahora).isoformat()}]})
        if url == v.PAGO:
            return self.pago
        if url == v.SALUD:
            hoy = self.ahora.astimezone(v.curaduria.MEXICO).date().isoformat()
            return 200, json.dumps(self.salud or {"ok": True, "correo": hoy, "whatsapp": hoy, "activadores": list(v.ACTIVADORES) + ["avisoVispera"]})
        return 200, next(t for u, t, _ in v.PAGINAS if u == url)

    def pregunta(self, url, cabeceras):
        self.preguntas.append((url, cabeceras))
        return next((r for u, r in self.contesta.items() if url.endswith(u)), (200, '{"lifecycle": "active", "retires_at": null}', {}))

    def corre(self, cual="diario", ensayo=False):
        x = v.Vigia(self.app, self.ahora, self.gh, self.trae, ensayo, self.pregunta, self.llaves)
        x.mira(cual)
        if not ensayo:
            x.avisa()
        return x

    def de(self, *principio):
        return [a for a in self.hechas if a[:len(principio)] == principio]


def corrida(conclusion="success", **k):
    return dict({"id": 7, "event": "schedule", "status": "completed", "conclusion": conclusion, "run_attempt": 1, "created_at": "2027-01-06T22:20:00Z", "display_title": "x", "html_url": "https://github.com/x/7"}, **k)


LUNES, JUEVES, VIERNES = momento(2027, 1, 11, 16, 43), momento(2027, 1, 7, 16, 43), momento(2027, 1, 8, 16, 43)
MIERCOLES_1, MIERCOLES_2 = momento(2027, 1, 7, 0, 47), momento(2027, 1, 7, 1, 47)   # 18:47 y 19:47 del miércoles 6 en México


class Vigilancia(unittest.TestCase):
    def test_si_todo_esta_bien_no_dice_nada(self):
        for ahora, cual in ((LUNES, "diario"), (JUEVES, "diario"), (VIERNES, "diario"), (MIERCOLES_1, "edicion")):
            m = Mundo(ahora)
            x = m.corre(cual)
            self.assertEqual((x.problemas, m.de("issue", "create"), m.de("workflow"), m.de("run")), ({}, [], [], []))
            self.assertIn("Todo en orden.", x.resumen())
        self.assertIn(v.PAGO, Mundo(LUNES).corre() and (lambda m: (m.corre(), m.pedidas)[1])(Mundo(LUNES)))
        m = Mundo(VIERNES)
        m.corre()
        self.assertNotIn(v.PAGO, m.pedidas)   # la página de pago se abre una vez por semana

    def test_que_horno_toca(self):
        self.assertEqual(v.horno_que_toca("kids", MIERCOLES_1), momento(2027, 1, 6, 22, 17))
        self.assertEqual(v.horno_que_toca("adultos", MIERCOLES_1), momento(2027, 1, 6, 23, 17))
        self.assertEqual(v.horno_que_toca("adultos", momento(2027, 1, 7, 0, 20)), momento(2027, 1, 3, 23, 17))   # todavía no termina
        self.assertEqual(v.horno_que_toca("kids", LUNES), momento(2027, 1, 10, 22, 17))

    def test_un_libro_que_no_salio_se_pide_una_vez_y_a_la_segunda_se_avisa(self):
        viejo = {"adultos": "2027-01-03T23:20:00Z"}
        m = Mundo(MIERCOLES_1, ediciones=viejo, corridas=[corrida("failure")])   # lo que pasó el miércoles 30 de diciembre de 2026
        x = m.corre("edicion")
        self.assertEqual(m.de("workflow", "run"), [("workflow", "run", "triggui.yml", "--repo", v.REPO, "--ref", "main", "-f", "modo=🎬 Publicar ya el siguiente libro", "-f", "catalogo=adulto")])
        self.assertEqual((x.problemas, m.de("issue", "create")), ({}, []))
        otra = corrida(event="workflow_dispatch", created_at="2027-01-07T00:48:00Z", display_title="🎬 Publicar ya el siguiente libro · adulto")
        m = Mundo(MIERCOLES_2, ediciones=viejo, corridas=[otra, corrida("failure")])
        m.corre("edicion")
        self.assertEqual(m.de("workflow"), [])
        creado = m.de("issue", "create")
        self.assertEqual(len(creado), 1)
        self.assertEqual(creado[0][5], "🦉 El libro de adultos del jueves 7 no salió")
        self.assertIn("@badirnakid, Lo pedí otra vez y tampoco.", creado[0][-1])
        self.assertIn("<!-- vigia:edicion-adultos -->", creado[0][-1])
        m = Mundo(MIERCOLES_2, corridas=[otra], asuntos=[("edicion-adultos", "2027-01-04T01:47:00Z", "app/github-actions")])   # ya quedó
        m.corre("edicion")
        self.assertEqual([a[2] for a in m.de("issue", "close")], ["10"])

    def test_la_corrida_de_kids_no_cuenta_por_la_de_adultos(self):
        kids = corrida(event="workflow_dispatch", created_at="2027-01-07T00:48:00Z", display_title="🎬 Publicar ya el siguiente libro · kids")
        m = Mundo(MIERCOLES_2, ediciones={"adultos": "2027-01-03T23:20:00Z"}, corridas=[kids])
        m.corre("edicion")
        self.assertEqual(len(m.de("workflow", "run")), 1)

    def test_mientras_el_horno_trabaja_no_pide_otro(self):
        m = Mundo(MIERCOLES_1, ediciones={"kids": "2027-01-03T22:20:00Z"}, corridas=[corrida(None, status="in_progress")], asuntos=[("edicion-kids", "2027-01-04T01:47:00Z", "github-actions[bot]")])
        m.corre("edicion")
        self.assertEqual((m.de("workflow"), m.de("issue", "create"), m.de("issue", "close")), ([], [], []))

    def test_sin_lista_no_lo_pide_y_lo_dice(self):
        m = Mundo(MIERCOLES_1, listas=(9, 0), ediciones={"kids": "2027-01-03T22:20:00Z"})
        x = m.corre("edicion")
        self.assertEqual(m.de("workflow"), [])
        self.assertEqual(x.problemas["edicion-kids"][0], "No hay libro Kids del jueves 7: la lista se acabó")

    def test_una_lista_corta_avisa_hasta_cuando_alcanza_y_donde_estan_los_que_siguen(self):
        m = Mundo(VIERNES, listas=(9, 3), propuestas=[{"number": 8, "url": "https://github.com/x/pull/8", "headRefName": "propuestas/2027-01-05-kids-1017"}, {"number": 9, "url": "https://otra", "headRefName": "otra-cosa"}])
        x = m.corre()
        self.assertEqual(x.problemas["lista-kids"], ("A la lista Kids le quedan 3 libros", "Con lo que hay, alcanzan hasta el lun 18 ene. Los que siguen ya te esperan aquí: https://github.com/x/pull/8. Si te gustan, dale «Merge»."))
        m = Mundo(VIERNES, listas=(1, 9))
        x = m.corre()
        self.assertEqual(x.problemas["lista-adultos"][0], "A la lista de adultos le queda 1 libro")
        self.assertIn("alcanzan hasta el lun 11 ene. No hay ninguna propuesta abierta", x.problemas["lista-adultos"][1])

    def test_no_repite_un_aviso_abierto_y_solo_los_lunes_recuerda_la_lista(self):
        abierto = [("lista-kids", "2027-01-05T16:43:00Z", "app/github-actions")]
        m = Mundo(VIERNES, listas=(9, 3), asuntos=abierto)
        m.corre()
        self.assertEqual((m.de("issue", "create"), m.de("issue", "comment")), ([], []))
        m = Mundo(LUNES, listas=(9, 2), asuntos=abierto)
        m.corre()
        self.assertEqual(m.de("issue", "create"), [])
        self.assertTrue(m.de("issue", "comment")[0][-1].startswith("@badirnakid, a la lista Kids le quedan 2 libros. Con lo que hay, alcanzan hasta el"))

    def test_un_asunto_de_otra_persona_no_se_toca(self):
        m = Mundo(VIERNES, asuntos=[("lista-kids", "2027-01-05T16:43:00Z", "alguien")])
        m.corre()
        self.assertEqual(m.de("issue", "close"), [])

    def test_un_flujo_que_fallo_se_repite_y_a_la_segunda_se_avisa(self):
        m = Mundo(VIERNES, flujos={"propuestas.yml": [corrida("failure")]})
        x = m.corre()
        self.assertEqual(m.de("run", "rerun"), [("run", "rerun", "7", "--repo", v.REPO, "--failed")])
        self.assertEqual(x.problemas, {})
        for mal in (corrida("failure", run_attempt=2), corrida("startup_failure")):
            m = Mundo(VIERNES, flujos={"propuestas.yml": [mal]})
            x = m.corre()
            self.assertEqual((m.de("run", "rerun"), x.problemas["flujo-propuestas"][0]), ([], "El robot que propone los libros que siguen no pudo hacer su trabajo"))

    def test_una_pagina_caida_el_pago_y_el_cartero(self):
        m = Mundo(LUNES, caidas=("app.triggui.com/kids/",), pago=(303, "https://triggui.com/?utm_source=whatsapp#planes"), salud={"ok": True, "correo": "2027-01-07", "whatsapp": "2027-01-04", "activadores": ["waEnviarLunes"]})
        x = m.corre()
        self.assertEqual({k: t for k, (t, _) in x.problemas.items()}, {"pagina-app-triggui-com-kids": "No abre la app de Kids", "pago": "No abre la página de pago", "activadores": "Se le quitó un horario al cartero",
                                                                       "correo": "El correo del lunes no salió", "whatsapp": "El WhatsApp del lunes no salió"})
        self.assertIn("el correo de los lunes y los jueves", x.problemas["activadores"][1])
        m = Mundo(VIERNES, salud={"ok": True, "correo": "2027-01-07", "whatsapp": "2027-01-04", "activadores": list(v.ACTIVADORES)}, asuntos=[("whatsapp", "2027-01-04T16:43:00Z", "app/github-actions")])
        x = m.corre()
        self.assertEqual((x.problemas, m.de("issue", "close")), ({}, []))   # si el lunes no salió, se sabe hasta el lunes que sigue
        self.assertEqual(Mundo(VIERNES, caidas=("api/salud",)).corre().problemas["cartero"][0], "El cartero no contesta")

    def test_las_llaves_del_sitio(self):
        todas = {k: True for k in v.LLAVES}
        base = {"ok": True, "correo": "2027-01-07", "whatsapp": "2027-01-04", "activadores": list(v.ACTIVADORES)}
        abiertos = [("llave-github", "2027-01-05T16:43:00Z", "app/github-actions"), ("llave-claude", "2027-01-05T16:43:00Z", "app/github-actions")]
        m = Mundo(VIERNES, salud=dict(base, llaves=dict(todas, whatsapp=False, claude=None)), asuntos=abiertos)
        x = m.corre()
        self.assertEqual({k: t for k, (t, _) in x.problemas.items()}, {"llave-whatsapp": "Se vence la llave de WhatsApp"})
        self.assertEqual([a[2] for a in m.de("issue", "close")], ["10"])   # la de GitHub ya sirve; la de Claude no se pudo saber, y se queda abierta
        m = Mundo(VIERNES, caidas=("api/salud",), asuntos=abiertos)
        m.corre()
        self.assertEqual(m.de("issue", "close"), [])   # si el sitio no contesta, no se da nada por arreglado

    def test_los_mensajes_que_frena_meta(self):
        base = {"ok": True, "correo": "2027-01-07", "whatsapp": "2027-01-04", "activadores": list(v.ACTIVADORES)}
        x = Mundo(VIERNES, salud=dict(base, plantillas=["triggui_lunes_si es_MX PENDING"])).corre()
        self.assertEqual((x.problemas, "Meta todavía revisa 1 mensaje(s) de WhatsApp." in x.bien), ({}, True))
        x = Mundo(VIERNES, salud=dict(base, plantillas=["triggui_lunes_si es_MX REJECTED", "otra en_US PENDING"])).corre()
        self.assertEqual(x.problemas["plantillas"][0], "Meta frenó un mensaje de WhatsApp")
        self.assertIn("triggui_lunes_si. Mientras tanto sale el de siempre.", x.problemas["plantillas"][1])
        self.assertIn("plantillas", Mundo(VIERNES, salud=dict(base, plantillas=None)).corre().no_vi)

    def test_la_llave_del_horno_se_dice_tres_semanas_antes(self):
        for vence, titulo in (("2027-06-01 10:00:00 UTC", None), ("2027-01-20 10:00:00 -0600", "La llave del horno se vence el 20 de enero"), ("2027-01-28 12:00:00 UTC", "La llave del horno se vence el 28 de enero"), ("", None)):
            x = Mundo(VIERNES, llaves={"contenido": "t"}, contesta={"/rate_limit": (200, "{}", {"github-authentication-token-expiration": vence} if vence else {})}).corre()
            self.assertEqual((x.problemas.get("llave-horno") or (None,))[0], titulo, vence)
        self.assertEqual(Mundo(VIERNES, llaves={"contenido": "t"}, contesta={"/rate_limit": (401, "", {})}).corre().problemas["llave-horno"][0], "La llave del horno ya no sirve")
        x = Mundo(VIERNES, llaves={"contenido": "t"}, contesta={"/rate_limit": (0, "", {})}).corre()
        self.assertEqual(({}, True), (x.problemas, "llave-horno" in x.no_vi))

    def test_los_modelos_se_dicen_sesenta_dias_antes(self):
        m = Mundo(VIERNES, llaves={"claude": "k"})
        self.assertEqual(m.corre().problemas, {})
        usa = [u.split("/")[-1] for u, _ in m.preguntas]
        self.assertEqual(usa, sorted(set(usa)))
        self.assertGreater(len(usa), 2)   # los del horno y el de respaldo
        for r, dice in ((200, '{"lifecycle": "active", "retires_at": "2027-02-20T00:00:00Z"}', {}), "se retira el 20 de febrero"), ((200, '{"lifecycle": "deprecated", "retires_at": null}', {}), "va de salida"), ((404, "", {}), "ya no existe"), \
                ((200, '{"lifecycle": "active", "retires_at": "2027-09-28T00:00:00Z"}', {}), None), ((200, '{"lifecycle": "active", "retires_at": "2019-12-27T18:11:19.117Z"}', {}), None), ((500, "", {}), None):
            x = Mundo(VIERNES, llaves={"claude": "k"}, contesta={usa[0]: r}).corre()
            texto = (x.problemas.get("modelo") or ("", ""))[1]
            self.assertEqual((usa[0] + " " + dice if dice else "") in texto and bool(texto), bool(dice), (r, texto))

    def test_si_github_no_contesta_no_inventa_ni_cierra_nada(self):
        m = Mundo(VIERNES, caidas=("contenido",), asuntos=[("edicion-kids", "2027-01-04T01:47:00Z", "app/github-actions")])
        x = m.corre()
        self.assertEqual((x.problemas, m.de("issue", "close"), m.de("workflow")), ({}, [], []))

        def se_cae(*a):
            if a[0] == "api":
                raise RuntimeError("502")
            return m.gh(*a)
        x = v.Vigia(m.app, VIERNES, se_cae, m.trae, llaves={})
        x.mira("diario")
        self.assertEqual(x.problemas, {})
        self.assertTrue(any("No pude mirar flujo-propuestas" in b for b in x.bien))

    def test_el_ensayo_no_pide_ni_escribe(self):
        m = Mundo(JUEVES, listas=(2, 2), ediciones={"kids": "2027-01-03T22:20:00Z", "adultos": "2027-01-03T23:20:00Z"}, flujos={"tiendas.yml": [corrida("failure")]})
        x = m.corre(ensayo=True)
        self.assertEqual((m.de("workflow"), m.de("run"), m.de("issue")), ([], [], []))
        self.assertEqual(len(x.problemas), 5)

    def test_nada_de_personas_ni_rayas_en_lo_que_escribe(self):
        m = Mundo(LUNES, listas=(1, 0), ediciones={"kids": "2027-01-03T22:20:00Z"}, salud={"ok": True, "activadores": []}, pago=(500, ""), caidas=("triggui.com/si",))
        x = m.corre()
        texto = " ".join(t + " " + c for t, c in x.problemas.values())
        self.assertGreater(len(x.problemas), 6)
        self.assertNotRegex(texto, "[—–]|\\bcola\\b|suscriptor|personas")

    def test_el_flujo_corre_a_sus_horas_con_sus_permisos(self):
        import yaml
        with open(os.path.join(AQUI, "..", ".github", "workflows", "vigia.yml"), encoding="utf-8") as f:
            t = f.read()
        w = yaml.safe_load(t)
        self.assertEqual([c["cron"] for c in w[True]["schedule"]], ["47 0 * * 1,4", "47 1 * * 1,4", "43 16 * * *"])
        self.assertEqual(w["permissions"], {"contents": "read", "actions": "write", "issues": "write", "pull-requests": "read"})
        self.assertEqual(re.findall(r"secrets\.(\w+)", t), ["ANTHROPIC_API_KEY", "CONTENT_REPO_TOKEN"])   # solo para preguntar cuándo vencen
        for f in v.FLUJOS:
            self.assertTrue(os.path.exists(os.path.join(AQUI, "..", ".github", "workflows", f)), f)
        with open(os.path.join(AQUI, "..", ".github", "workflows", "triggui.yml"), encoding="utf-8") as f:
            horno = f.read()
        self.assertIn("- '" + v.MODO + "'", horno)
        self.assertRegex(horno, r"run-name: >-\n.*\n  \$\{\{ inputs\.modo == '" + v.MODO + r"' && format\('· \{0\}', inputs\.catalogo\)")
        for perfil, hora in v.curaduria.HORA_DEL_HORNO.items():
            self.assertIn(f"- cron: '17 {hora} * * 0,3'", horno)


if __name__ == "__main__":
    sys.exit(0 if unittest.main(argv=[sys.argv[0]], exit=False).result.wasSuccessful() else 1)
