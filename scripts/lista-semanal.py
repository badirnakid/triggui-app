#!/usr/bin/env python3
"""
🎬 La lista de la semana (C477, paso 1 · 16 de noviembre de 2026)

Decide qué libro se publica para cada lunes y cada jueves, para adultos o para Kids, y lo escribe como
salidas de GitHub Actions (hay, libro, catalogo, origen, saltados, crono_para, forzar).

La víspera (C831, decisión de Badir del 13 de diciembre de 2026): la edición se publica la tarde anterior, el
domingo y el miércoles, para que Badir la vea antes que nadie y pueda cambiarla con el modo 🎬 antes de que salga
el correo de las 7. El texto se escribe para esa hora (crono_para), no para la hora en que corre el horno.

  · Domingo y miércoles 16:17 (hora de México), cron «17 22 * * 0,3»  → Kids: lista-kids.txt
  · Domingo y miércoles 17:17 (hora de México), cron «17 23 * * 0,3»  → adultos: lista-adultos.txt (la lista del Director)
  · A mano, con el modo «🎬 Publicar ya el siguiente libro», solo desde main → el catálogo que se elija
    (en la víspera, también escribe para el lunes o el jueves a las 7)
  Los minutos 17 esquivan el arranque de cada hora, cuando GitHub más retrasa las corridas programadas.

Dos ediciones por semana en cada catálogo (decisión de Badir del 17 de noviembre de 2026): la del jueves la lleva el
correo diario del cartero a quien tiene tope de 2 por semana, siempre que el activador de enviarTrigguiSegundo no esté
instalado.

Curaduría (decisión de Badir del 16 de noviembre, 14:17): solo se publica lo que Badir aprobó,
es decir, lo que está en su lista. Nada se elige solo. Se toma el primer título de la lista que
se consiga en Casa del Libro o en Gandhi (tiendas-horno.mjs revisar). Los que no se consiguen se
saltan y se quedan en la lista. Si la lista está vacía, no se publica nada.
Lo que Badir manda por WhatsApp con la foto de un libro es distinto: sale en su turno, lo tengan o no las
dos tiendas (decisión suya del 27 de diciembre de 2026, 20:23: «si yo mando foto por whatsapp a triggui y
digo que sea el próximo pues quiero que sea el próximo»). Son los renglones que van debajo de su firma,
«# 📷 Badir, por WhatsApp, <fecha>», hasta el primer renglón vacío u otro comentario. Su botón de compra
lleva a Buscalibre y a Amazon (public/tiendas.js).
Los que salen un día en especial (el de Navidad, el del Día de las Madres) están en fechas-fijas.json: esperan su día
y ese día van primero, los tengan o no las dos tiendas. Y si un día ninguno de los demás se consigue, sale el primero de
la lista con Buscalibre y Amazon, en lugar de quedarse sin libro (30 de diciembre de 2026, con la lista de todo 2027;
Badir, el 27: «no importa si no lo tienen ni casa del libro ni gandhi»).
Si las tiendas no responden, se toma el título aprobado y la puerta de tiendas del horno lo vuelve
a revisar: si entonces no se consigue, se detiene y no se publica; solo sigue si las tiendas
tampoco le responden a ella.

Uso (lee el entorno: EVENTO, CRON, MODO, CATALOGO_MANUAL, REF):
  python3 scripts/lista-semanal.py --app . --contenido triggui-content --nucleus experiments/nucleus >> "$GITHUB_OUTPUT"
Comprobar que un libro ya entró a su catálogo (job consumir):
  python3 scripts/lista-semanal.py --verificar --catalogo kids --libro "Título | Autor" --slug "slug" --contenido triggui-content
"""
import argparse
import json
import os
import re
import subprocess
import sys
import unicodedata
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

CRON_KIDS = "17 22 * * 0,3"      # domingo y miércoles, 16:17 de México (22:17 UTC)
CRON_ADULTOS = "17 23 * * 0,3"   # domingo y miércoles, 17:17 de México (23:17 UTC)
MARCA_MODO_LISTA = "🎬"
REF_MAIN = "refs/heads/main"

LISTA_ADULTOS = "lista-adultos.txt"
LISTA_KIDS = "lista-kids.txt"
CONTENIDO_KIDS = "contenido_kids.json"
CONTENIDO_ADULTOS = "contenido.json"
TIENDAS = os.path.join("data", "tiendas.json")

FECHAS_FIJAS = "fechas-fijas.json"   # {"adultos": {"2027-12-20": "Canción de Navidad | Charles Dickens"}, "kids": {…}}
FIRMA_DE_BADIR = re.compile(r"^#\s*📷\s*Badir\b")   # la escribe api/_foto.js de triggui.com

LARGO_MAXIMO = 200
SEGUNDOS_POR_REVISION = 180

ZONA = ZoneInfo("America/Mexico_City")
HORA_DEL_CORREO = 7                 # el correo del cartero sale hacia las 7
DIAS_DE_EDICION = (0, 3)            # lunes y jueves (datetime.weekday)
VENTANA_VISPERA = timedelta(hours=16)


def es_corrida_de_lista(evento, modo):
    """El cron siempre; a mano, solo con el modo «🎬 Publicar ya el siguiente libro»."""
    return evento == "schedule" or MARCA_MODO_LISTA in (modo or "")


def crono_para(ahora=None):
    """La hora para la que se escribe la edición: el siguiente lunes o jueves a las 7 de México, si llega en las
    próximas 16 horas (la víspera, o un 🎬 de esa noche); si no (un 🎬 a media semana), vacío: el horno escribe
    para la hora en que corre."""
    ahora = (ahora or datetime.now(timezone.utc)).astimezone(ZONA)
    for dias in range(8):
        dia = ahora + timedelta(days=dias)
        destino = datetime(dia.year, dia.month, dia.day, HORA_DEL_CORREO, tzinfo=ZONA)
        if destino.weekday() in DIAS_DE_EDICION and destino > ahora:
            return destino.isoformat() if destino - ahora <= VENTANA_VISPERA else ""
    return ""


def catalogo_de(evento, cron, catalogo_manual):
    if evento == "schedule":
        return "kids" if (cron or "").strip() == CRON_KIDS else "adulto"
    return "kids" if (catalogo_manual or "").strip() == "kids" else "adulto"


def sin_forzar(libro):
    """Una línea de la lista puede empezar con «!»: se publica tal cual, sin que la puerta de identidad la busque ni
    la corrija (validate-book.js), para cuando esa puerta la confunde con otro libro del mismo título. Las tiendas se
    revisan sin esa marca; el horno la recibe completa y la línea se tacha completa."""
    return re.sub(r"^!\s*", "", str(libro or "")).strip()


def limpiar(libro):
    """Una sola línea, sin caracteres que rompan el shell o las salidas de Actions."""
    t = re.sub(r"[\r\n\t]+", " ", str(libro or ""))
    t = re.sub(r'["`$\\]', "", t)
    t = " ".join(t.split())
    return t[:LARGO_MAXIMO].strip()


def lineas_utiles(ruta):
    """Los títulos de la lista, en orden: sin comentarios ni líneas que quedan vacías al limpiarlas."""
    if not os.path.exists(ruta):
        return []
    with open(ruta, encoding="utf-8-sig") as f:
        crudas = [l.strip() for l in f]
    return [limpiar(c) for c in crudas if c and not c.startswith("#") and limpiar(c)]


def pedidos_de_badir(ruta):
    """Los que Badir mandó por WhatsApp: los renglones pegados a su firma."""
    if not os.path.exists(ruta):
        return set()
    suyos, firmado = set(), False
    with open(ruta, encoding="utf-8-sig") as f:
        for l in (x.strip() for x in f):
            if not l or l.startswith("#"):
                firmado = bool(FIRMA_DE_BADIR.match(l))
            elif firmado and limpiar(l):
                suyos.add(limpiar(l))
    return suyos


def fechas_fijas(raiz_app, catalogo):
    """{libro: «AAAA-MM-DD»}: los que salen un día en especial. Sin archivo, o si no se entiende, ninguno."""
    try:
        with open(os.path.join(raiz_app, FECHAS_FIJAS), encoding="utf-8") as f:
            suyas = json.load(f).get("kids" if catalogo == "kids" else "adultos") or {}
        return {limpiar(libro): dia for dia, libro in suyas.items() if re.fullmatch(r"\d{4}-\d\d-\d\d", dia)}
    except (OSError, ValueError, AttributeError):
        return {}


def en_su_turno(lineas, fijas, dia):
    """El orden de este día: el que lo tiene apartado; luego los que no tienen día; al final, los que esperan el suyo o ya
    se les pasó (solo salen si no queda otro)."""
    return ([l for l in lineas if fijas.get(l) == dia] + [l for l in lineas if l not in fijas]
            + [l for l in lineas if l in fijas and fijas[l] != dia])


def revisar_con_horno(nucleus, tiendas):
    """La revisión de tiendas del horno (Casa del Libro o Gandhi): devuelve ("si"|"no"|"?", detalle)."""
    def revisar(libro):
        try:
            p = subprocess.run(["node", "tiendas-horno.mjs", "revisar", "--libro", libro, "--tiendas", tiendas],
                               cwd=nucleus, capture_output=True, text=True, timeout=SEGUNDOS_POR_REVISION)
        except (OSError, subprocess.TimeoutExpired) as e:
            return "?", f"sin respuesta de la revisión ({type(e).__name__})"
        salida = " ".join((p.stdout + " " + p.stderr).split())
        if p.returncode == 0:
            m = re.search(r"Se consigue en ([^:]+):\s*(\S+)?", salida)
            if not m:
                return "si", "se consigue"
            return "si", "se consigue en " + m.group(1).strip() + (f" ({m.group(2)})" if m.group(2) else "")
        if "no se pudo leer alguna de las tiendas" in salida:
            return "?", "las tiendas no respondieron"
        if p.returncode == 3:
            m = re.search(r"no se consigue \(([^)]*)\)", salida)
            return "no", m.group(1) if m else "no se consigue"
        return "?", f"la revisión salió con {p.returncode}"
    return revisar


def decidir(evento, cron, modo, catalogo_manual, raiz_app, ref="", revisar=None, ahora=None):
    """Devuelve un dict con hay, libro, catalogo, origen, saltados, crono_para, forzar y un mensaje para el registro."""
    vacio = {"hay": "", "libro": "", "catalogo": "", "origen": "", "saltados": "", "crono_para": "", "forzar": ""}
    if not es_corrida_de_lista(evento, modo):
        return dict(vacio, mensaje="ℹ️  Disparo manual: la lista no aplica")
    if evento != "schedule" and ref and ref != REF_MAIN:
        return dict(vacio, mensaje=f"🛑 «🎬 Publicar ya el siguiente libro» solo corre desde main (aquí: {ref}): no se publica nada")
    catalogo = catalogo_de(evento, cron, catalogo_manual)
    nombre = "Kids" if catalogo == "kids" else "de adultos"
    ruta = os.path.join(raiz_app, LISTA_KIDS if catalogo == "kids" else LISTA_ADULTOS)
    lineas, suyos = lineas_utiles(ruta), pedidos_de_badir(ruta)
    if not lineas:
        return dict(vacio, catalogo=catalogo, mensaje=f"🟡 La lista {nombre} está vacía: no se publica nada")
    para = crono_para(ahora)
    dia = para[:10] or (ahora or datetime.now(timezone.utc)).astimezone(ZONA).date().isoformat()
    fijas = fechas_fijas(raiz_app, catalogo)
    orden = en_su_turno(lineas, fijas, dia)
    cuando = f" · escrito para {para}" if para else ""

    def sale(libro, detalle, forzar, saltados):
        aviso = f" · saltados: {'; '.join(saltados)}" if saltados else ""
        return {"hay": "true", "libro": libro, "catalogo": catalogo, "origen": "lista",
                "saltados": limpiar("; ".join(saltados)), "crono_para": para, "forzar": "true" if forzar else "",
                "mensaje": f"🎬 Libro de la semana ({catalogo}): {libro} · {detalle}{aviso}{cuando}"}

    saltados = []
    for libro in orden:
        estado, detalle = revisar(sin_forzar(libro)) if revisar else ("?", "sin revisar tiendas")
        suyo = libro in suyos or fijas.get(libro) == dia
        if suyo and estado == "no":
            detalle = "hoy no lo tienen ni Casa del Libro ni Gandhi, y sale " + ("porque lo pidió Badir" if libro in suyos else "porque es el de este día")
        elif estado == "no":
            saltados.append(f"{libro} ({detalle})")
            continue
        return sale(libro, detalle, suyo, saltados)
    # Ninguno se consigue hoy: sale el que sigue, y «Comprar» lleva a Buscalibre y a Amazon.
    return sale(orden[0], f"ninguno de la lista {nombre} se consigue hoy en Casa del Libro ni en Gandhi: sale el que sigue, con Buscalibre y Amazon", True, saltados[1:])


def normalizar(titulo):
    """Sin acentos, en minúsculas y solo letras y números, para comparar títulos."""
    t = unicodedata.normalize("NFKD", str(titulo or ""))
    t = "".join(c for c in t if not unicodedata.combining(c)).lower()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", t).split())


def _libros(ruta):
    try:
        with open(ruta, encoding="utf-8-sig") as f:
            datos = json.load(f)
    except (OSError, ValueError):
        return []
    libros = datos.get("libros", []) if isinstance(datos, dict) else datos
    return [l for l in (libros if isinstance(libros, list) else []) if isinstance(l, dict)]


def titulos_de(ruta):
    """Los títulos normalizados de un catálogo (lista, o un dict con «libros»)."""
    vistos = {normalizar(l.get(c)) for l in _libros(ruta) for c in ("titulo", "title") if l.get(c)}
    vistos.discard("")
    return vistos


def slugs_de(ruta):
    """Los «_slug» de un catálogo (lista, o un dict con «libros»)."""
    return {str(l.get("_slug")).strip() for l in _libros(ruta) if l.get("_slug")}


def _prefijo_suficiente(t):
    """Un título corto solo vale como prefijo si no es casi nada: dos palabras o al menos ocho letras."""
    return len(t.split()) >= 2 or len(t) >= 8


def ya_entro(libro, catalogo, raiz_contenido, slug=""):
    """¿El libro ya está en su catálogo?

    Con «slug» (el que guardó el horno en esta corrida) la prueba es exacta: ese «_slug» está en el
    catálogo. Sin él, por título: igual, o uno empieza con el otro (título corto o con subtítulo)."""
    archivo = os.path.join(raiz_contenido, CONTENIDO_KIDS if catalogo == "kids" else CONTENIDO_ADULTOS)
    slug = str(slug or "").strip()
    if slug:
        return slug in slugs_de(archivo)
    buscado = normalizar(sin_forzar(libro).split(" | ")[0])
    if not buscado:
        return False
    for t in titulos_de(archivo):
        if t == buscado:
            return True
        if t.startswith(buscado + " ") and _prefijo_suficiente(buscado):
            return True
        if buscado.startswith(t + " ") and _prefijo_suficiente(t):
            return True
    return False


def main(argv=None):
    p = argparse.ArgumentParser(description="Decide el libro de la lista de la semana.")
    p.add_argument("--app", default=".", help="raíz de triggui-app (donde viven las listas)")
    p.add_argument("--contenido", default="triggui-content", help="raíz de triggui-content")
    p.add_argument("--nucleus", default=os.path.join("experiments", "nucleus"), help="donde vive tiendas-horno.mjs")
    p.add_argument("--sin-tiendas", action="store_true", help="no revisar tiendas (pruebas locales)")
    p.add_argument("--verificar", action="store_true", help="solo comprobar que --libro ya entró a su catálogo")
    p.add_argument("--catalogo", default="adulto")
    p.add_argument("--libro", default="")
    p.add_argument("--slug", default="", help="el «_slug» que guardó el horno en esta corrida")
    a = p.parse_args(argv)
    if a.verificar:
        ok = ya_entro(a.libro, a.catalogo, a.contenido, slug=a.slug)
        que = f"{a.libro} (slug {a.slug})" if a.slug else a.libro
        print(("✅ Ya está en el catálogo: " if ok else "🔴 No está en el catálogo: ") + que, file=sys.stderr)
        return 0 if ok else 1
    revisar = None if a.sin_tiendas else revisar_con_horno(
        os.path.abspath(a.nucleus), os.path.abspath(os.path.join(a.contenido, TIENDAS)))
    r = decidir(os.environ.get("EVENTO", ""), os.environ.get("CRON", ""),
                os.environ.get("MODO", ""), os.environ.get("CATALOGO_MANUAL", ""),
                a.app, ref=os.environ.get("REF", ""), revisar=revisar)
    print(r["mensaje"], file=sys.stderr)
    resumen = os.environ.get("GITHUB_STEP_SUMMARY")
    if resumen:
        with open(resumen, "a", encoding="utf-8") as f:
            f.write(f"### 🎬 La lista de la semana\n\n{r['mensaje']}\n\n")
    for clave in ("hay", "libro", "catalogo", "origen", "saltados", "crono_para", "forzar"):
        print(f"{clave}={r[clave]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
