#!/usr/bin/env python3
"""
🦉 El vigía de Triggui (30 de diciembre de 2026; Badir, 22:16: «ya quiero que todo esté 100% automatizado, revisa profundamente cada rinconcito y dime si falta algo … para todo 2027»)

Nada avisaba cuando algo no salía: el martes 29 el robot de propuestas se quedó sin libros para Kids y el miércoles 30 el horno de adultos falló, y nadie lo supo hasta que alguien fue a ver. El vigía mira, arregla lo que
puede arreglar solo y, si de verdad hace falta Badir, le escribe una vez, con palabras normales. Si todo está bien, no dice nada.

Qué mira:
  1. La edición: después de cada horno (domingo y miércoles en la tarde), que el libro de adultos y el de Kids de mañana ya estén publicados. Si falta uno, lo vuelve a pedir («🎬 Publicar ya el siguiente libro»); si a la
     segunda tampoco, avisa.
  2. Las listas: que a cada una le queden libros. Con seis o menos, avisa (una vez por semana) hasta qué día alcanzan y dónde están los que esperan su visto bueno.
  3. Los demás flujos que corren solos: si la última corrida de uno falló, la repite una vez; si vuelve a fallar, avisa.
  4. Lo que ve la gente: el sitio, la app, las ligas cortas, el calendario y, los lunes, la página de pago.
  5. El cartero (Apps Script), por triggui.com/api/salud: que el lunes y el jueves haya salido el correo, que el lunes haya salido el WhatsApp, y que sus activadores sigan puestos. Solo son fechas: ahí no hay datos de nadie.

Cómo avisa: abre un asunto (issue) en este repositorio, mencionando a Badir y asignado a él: GitHub se lo manda a su correo. Un problema, un asunto: no lo repite, y cuando el problema se va, lo cierra solo. El repositorio es
público: aquí no se escribe nada de personas, ni cuántas son.

Uso: python3 -I -B scripts/vigia.py [--app .] [--momento edicion|diario] [--ensayo]        (con --ensayo mira y lo cuenta, sin pedir nada ni escribirle a nadie)
"""
import argparse
import datetime
import importlib.util
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("curaduria", os.path.join(AQUI, "curaduria.py"))
curaduria = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(curaduria)

REPO = "badirnakid/triggui-app"
CONTENIDO = "https://raw.githubusercontent.com/badirnakid/triggui-content/main/"
EDICIONES = {"kids": "contenido_kids_manual.json", "adultos": "contenido_manual.json"}
NOMBRE = {"kids": "Kids", "adultos": "de adultos"}
CATALOGO = {"kids": "kids", "adultos": "adulto"}   # como se llama en el horno
MODO = "🎬 Publicar ya el siguiente libro"
POCOS = 6            # con esto o menos en una lista, se avisa
MARCA = "<!-- vigia:"
DIAS = ("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")
# Los flujos que corren solos, y qué deja de pasar si no corren. El horno no va aquí: lo cuida la edición.
FLUJOS = {"propuestas.yml": "El robot que propone los libros que siguen", "decisiones.yml": "El robot que anota qué libros aprobaste", "tiendas.yml": "La revisión semanal de dónde se compra cada libro",
          "vitrina.yml": "Los libros que se ven en triggui.com", "botones-wa.yml": "Los botones de WhatsApp de los libros que vienen"}
# Lo que ve la gente: la dirección, lo que tiene que traer y cómo se le dice a Badir.
PAGINAS = [("https://triggui.com/", "Triggui", "la página de Triggui"), ("https://triggui.com/en/", "Triggui", "la página de Triggui en inglés"), ("https://triggui.com/kids/", "Triggui", "la página de Kids"),
           ("https://triggui.com/en/kids/", "Triggui", "la página de Kids en inglés"), ("https://app.triggui.com/", "Triggui", "la app"), ("https://app.triggui.com/kids/", "Triggui", "la app de Kids"),
           ("https://app.triggui.com/paginas.json", "\"libros\"", "los libros de la app"), ("https://triggui.com/si", "wa.me/", "la liga que se le manda a quien dice que sí"), ("https://triggui.com/whatsapp", "wa.me/", "la liga al WhatsApp"),
           ("https://triggui.com/lunes.ics", "BEGIN:VEVENT", "el calendario de los lunes")]
PAGO = "https://triggui.com/seguir"
SALUD = "https://triggui.com/api/salud"
ACTIVADORES = {"enviarTrigguiLunes": "el correo de los lunes y los jueves", "waEnviarLunes": "el WhatsApp de los lunes"}


def gh(*args):
    r = subprocess.run(["gh", *args], capture_output=True, text=True, timeout=120)
    if r.returncode:
        raise RuntimeError((r.stderr or r.stdout).strip()[:300])
    return r.stdout


class _SinSeguir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def trae(url, seguir=True):
    """(código, texto o a dónde manda). Tres intentos: una falla de un momento no es una falla."""
    abre = urllib.request.build_opener() if seguir else urllib.request.build_opener(_SinSeguir)
    ultimo = (0, "")
    for i in range(3):
        if i:
            time.sleep(10)
        try:
            with abre.open(urllib.request.Request(url, headers={"User-Agent": "triggui-vigia"}), timeout=30) as r:
                return r.status, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and not seguir:
                return e.code, e.headers.get("Location") or ""
            ultimo = (e.code, "")
        except Exception as e:   # red, tiempo o certificado
            ultimo = (0, str(e)[:120])
    return ultimo


def cuando(texto):
    try:
        return datetime.datetime.fromisoformat(str(texto).replace("Z", "+00:00"))
    except ValueError:
        return None


def horno_que_toca(perfil, ahora):
    """El último horno que ya debió terminar (domingo o miércoles a su hora, más 75 minutos), en UTC."""
    d = ahora
    for _ in range(9):
        h = d.replace(hour=curaduria.HORA_DEL_HORNO[perfil], minute=17, second=0, microsecond=0)
        if h.weekday() in (6, 2) and h + datetime.timedelta(minutes=75) <= ahora:
            return h
        d -= datetime.timedelta(days=1)
    return None


class Vigia:
    def __init__(self, app, ahora=None, gh_=gh, trae_=trae, ensayo=False):
        self.app, self.gh, self.trae, self.ensayo = app, gh_, trae_, ensayo
        self.ahora = ahora or datetime.datetime.now(datetime.timezone.utc)
        self.hoy = self.ahora.astimezone(curaduria.MEXICO).date()
        self.problemas, self.bien, self.hice, self.no_vi = {}, [], [], set()

    def problema(self, clave, titulo, texto):
        self.problemas[clave] = (titulo, texto)

    def json_de(self, url):
        codigo, t = self.trae(url)
        try:
            return json.loads(t) if codigo == 200 else None
        except ValueError:
            return None

    # ── 1. la edición
    def edicion(self, perfil):
        horno = horno_que_toca(perfil, self.ahora)
        dia = (horno.astimezone(curaduria.MEXICO).date() + datetime.timedelta(days=1))
        clave, cual = f"edicion-{perfil}", f"{NOMBRE[perfil]} del {DIAS[dia.weekday()]} {dia.day}"
        d = self.json_de(CONTENIDO + EDICIONES[perfil] + f"?v={int(self.ahora.timestamp())}")
        if d is None:   # GitHub no contestó: no se sabe, y no se inventa un problema
            self.no_vi.add(clave)
            return
        primero = (d.get("libros") or [{}])[0]
        salio = cuando(primero.get("_manual_generated_at"))
        if salio and salio >= horno - datetime.timedelta(minutes=5):
            self.bien.append(f"El libro {cual} ya está: «{primero.get('titulo')}».")
            return
        if not curaduria.titulos_en_lista(self.app, perfil):
            self.problema(clave, f"No hay libro {cual}: la lista se acabó", f"La lista {NOMBRE[perfil]} ya no tiene títulos, así que no salió ninguno nuevo y el correo llevaría el de la vez pasada.")
            return
        corridas = json.loads(self.gh("api", f"repos/{REPO}/actions/workflows/triggui.yml/runs?per_page=20"))["workflow_runs"]
        if any(r["status"] != "completed" for r in corridas):
            self.no_vi.add(clave)
            self.bien.append(f"El horno sigue trabajando; el libro {cual} se mira en la siguiente vuelta.")
            return
        ya = [r for r in corridas if r["event"] == "workflow_dispatch" and cuando(r["created_at"]) >= horno and r.get("display_title", "").startswith(MODO) and r["display_title"].rstrip().endswith("· " + CATALOGO[perfil])]
        if not ya and not self.ensayo:   # una sola vez por edición: el nombre de la corrida dice de qué catálogo es (run-name de triggui.yml)
            self.gh("workflow", "run", "triggui.yml", "--repo", REPO, "--ref", "main", "-f", "modo=" + MODO, "-f", "catalogo=" + CATALOGO[perfil])
            self.hice.append(f"El libro {cual} no había salido: lo pedí otra vez.")
            self.no_vi.add(clave)
            return
        self.problema(clave, f"El libro {cual} no salió", "Lo pedí otra vez y tampoco. Si no se arregla antes de las 7:56, el correo llevaría el de la vez pasada.")

    # ── 2. las listas
    def lista(self, perfil):
        n, clave = curaduria.titulos_en_lista(self.app, perfil), f"lista-{perfil}"
        if n > POCOS:
            self.bien.append(f"A la lista {NOMBRE[perfil]} le quedan {n} libros.")
            return
        abiertas = json.loads(self.gh("pr", "list", "--repo", REPO, "--state", "open", "--base", "main", "--limit", "50", "--json", "number,url,headRefName"))
        suya = next((p["url"] for p in abiertas if re.search(rf"^propuestas/.*-{perfil}-\d{{4}}$", p["headRefName"])), "")
        hasta = f"alcanzan hasta el {curaduria.fecha_corta(curaduria.fechas_de_publicacion(self.ahora, 0, n, perfil)[-1], self.hoy)}" if n else "ya no sale ninguno nuevo"
        self.problema(clave, f"A la lista {NOMBRE[perfil]} " + ("le queda 1 libro" if n == 1 else f"le quedan {n} libros" if n else "se le acabaron los libros"), f"Con lo que hay, {hasta}. " +
                      (f"Los que siguen ya te esperan aquí: {suya}. Si te gustan, dale «Merge»." if suya else "No hay ninguna propuesta abierta: pídele a Claude «prepara los libros que siguen»."))

    # ── 3. los demás flujos
    def flujo(self, archivo):
        clave = "flujo-" + archivo.split(".")[0]
        corridas = json.loads(self.gh("api", f"repos/{REPO}/actions/workflows/{archivo}/runs?branch=main&status=completed&per_page=5"))["workflow_runs"]
        ultima = next((r for r in corridas if r["conclusion"] in ("success", "failure", "timed_out", "startup_failure")), None)
        if not ultima or ultima["conclusion"] == "success":
            return
        if ultima.get("run_attempt", 1) == 1 and ultima["conclusion"] != "startup_failure" and not self.ensayo:   # la que ni arrancó no se puede repetir
            self.gh("run", "rerun", str(ultima["id"]), "--repo", REPO, "--failed")
            self.hice.append(f"{FLUJOS[archivo]}: su última vuelta falló y la repetí.")
            self.no_vi.add(clave)
            return
        self.problema(clave, f"{FLUJOS[archivo]} no pudo hacer su trabajo", f"Ya se intentó otra vez. El detalle, para Claude: {ultima['html_url']}")

    # ── 4. lo que ve la gente
    def pagina(self, url, trae, nombre):
        codigo, t = self.trae(url)
        if codigo == 200 and trae in t:
            return
        self.problema("pagina-" + re.sub(r"[^a-z]+", "-", url.split("//")[1]).strip("-"), f"No abre {nombre}", f"{url} contestó {codigo or 'nada'}" + (", pero sin lo que tiene que traer." if codigo == 200 else "."))

    def pago(self):
        codigo, va = self.trae(PAGO, False)
        if not (codigo == 303 and va.startswith("https://checkout.stripe.com/")):
            self.problema("pago", "No abre la página de pago", "El botón «Quiero seguir» manda a los planes en lugar de abrir el pago. Lo más probable es que la clave de Stripe haya cambiado; nadie se queda sin pagar, pero cuesta un paso más.")

    # ── 5. el cartero
    def cartero(self):
        s = self.json_de(SALUD)
        if not isinstance(s, dict) or not s.get("ok"):
            self.problema("cartero", "El cartero no contesta", "El programa que manda los correos y los WhatsApp (Google Apps Script) no contestó. Puede ser de un momento: mañana lo vuelvo a mirar.")
            return
        hoy, dia = self.hoy.isoformat(), self.hoy.weekday()
        faltan = [d for f, d in ACTIVADORES.items() if f not in (s.get("activadores") or [])]
        if faltan:
            self.problema("activadores", "Se le quitó un horario al cartero", "Ya no está programado " + " ni ".join(faltan) + ".")
        if dia in (0, 3) and s.get("correo") != hoy:
            self.problema("correo", f"El correo del {DIAS[dia]} no salió", f"Ya son más de las diez y no consta ningún envío de hoy. El último fue el {s.get('correo') or 'no consta'}.")
        if dia == 0 and s.get("whatsapp") != hoy:
            self.problema("whatsapp", "El WhatsApp del lunes no salió", f"Ya son más de las diez y no consta ningún envío de hoy. El último fue el {s.get('whatsapp') or 'no consta'}.")

    def mira(self, momento):
        pasos = [(f"edicion-{p}", lambda p=p: self.edicion(p)) for p in EDICIONES]
        if momento == "diario":
            pasos += [(f"lista-{p}", lambda p=p: self.lista(p)) for p in EDICIONES] + [("flujo-" + f.split(".")[0], lambda f=f: self.flujo(f)) for f in FLUJOS]
            pasos += [("", lambda p=p: self.pagina(*p)) for p in PAGINAS] + ([("pago", self.pago)] if self.hoy.weekday() == 0 else []) + [("cartero", self.cartero)]
        for clave, paso in pasos:
            try:
                paso()
            except Exception as e:   # lo que no se pudo mirar no detiene lo demás, ni cierra un asunto abierto
                self.no_vi.add(clave)
                self.bien.append(f"No pude mirar {clave or 'una página'}: {str(e)[:160]}")
        self.momento = momento

    # ── el aviso
    def avisa(self):
        abiertos = {}
        for i in json.loads(self.gh("issue", "list", "--repo", REPO, "--state", "open", "--limit", "50", "--json", "number,title,body,createdAt,author")):
            m = re.search(re.escape(MARCA) + r"([a-z-]+) -->", i.get("body") or "")
            if m and str((i.get("author") or {}).get("login")) in ("github-actions", "app/github-actions", "github-actions[bot]"):
                abiertos[m.group(1)] = i
        for clave, (titulo, texto) in self.problemas.items():
            if clave in abiertos:
                viejo = cuando(abiertos[clave]["createdAt"])
                if clave.startswith("lista-") and self.hoy.weekday() == 0 and viejo and self.ahora - viejo > datetime.timedelta(days=5):
                    self.gh("issue", "comment", str(abiertos[clave]["number"]), "--repo", REPO, "--body", f"@badirnakid, {titulo[0].lower()}{titulo[1:]}. {texto}")
                continue
            self.gh("issue", "create", "--repo", REPO, "--title", "🦉 " + titulo, "--assignee", "badirnakid",
                    "--body", f"@badirnakid, {texto}\n\nCuando se arregle, este aviso se cierra solo. Para que lo arregle Claude, dile: «el vigía avisó: {titulo}».\n\n{MARCA}{clave} -->")
        miradas = {"edicion-kids", "edicion-adultos"} if self.momento == "edicion" else None   # en la vuelta de la tarde solo se miraron las ediciones
        for clave, i in abiertos.items():
            if clave in self.problemas or clave in self.no_vi or (miradas is not None and clave not in miradas) or (clave == "pago" and self.hoy.weekday() != 0):
                continue
            if clave in ("correo", "whatsapp") and (self.hoy.weekday() not in ((0, 3) if clave == "correo" else (0,))):
                continue   # se sabe hasta el siguiente envío
            self.gh("issue", "close", str(i["number"]), "--repo", REPO, "--comment", "Ya quedó.")

    def resumen(self):
        r = [f"## 🦉 El vigía · {DIAS[self.hoy.weekday()]} {self.hoy.isoformat()}", ""]
        r += [f"- ⚠️ {t}. {x}" for t, x in self.problemas.values()] + [f"- 🔁 {x}" for x in self.hice] + [f"- {x}" for x in self.bien]
        return "\n".join(r + ([] if self.problemas else ["", "Todo en orden."])) + "\n"


def main(argv=None):
    a = argparse.ArgumentParser()
    a.add_argument("--app", default=".")
    a.add_argument("--momento", choices=("edicion", "diario"), default="diario")
    a.add_argument("--ensayo", action="store_true")
    a = a.parse_args(argv)
    v = Vigia(a.app, ensayo=a.ensayo)
    v.mira(a.momento)
    if not a.ensayo:
        v.avisa()
    texto = v.resumen()
    print(texto)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(texto)
    return 0


if __name__ == "__main__":
    sys.exit(main())
