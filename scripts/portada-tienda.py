#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🖼️ LA PORTADA DE LA TIENDA (C846 · 13 de diciembre de 2026). Un libro de la corrida cuya portada no es la del libro
que se vende toma la de la tienda. Dos casos:

  1. Portada de texto (`portada` vacía o `data:`): Google Books le dio el ISBN de otro libro. Pasó con «Orejas de
     mariposa» (Kids, 13 de diciembre): la portada salió de texto y la app no elige un libro así, mientras la revisión
     de tiendas (`tienda_compra`) ya traía el ISBN bueno, el del libro que la gente compra.
  2. Portada de una edición en otro idioma: la dirección de la portada lleva el ISBN de una edición de un grupo que no
     está entre los que publican en español (Brasil, Portugal, Francia, India, Estados Unidos…) y la tienda vende la de
     un grupo que sí (España, México, Argentina, Colombia…). Pasó con «Principios» de Ray Dalio (adultos, edición 126,
     13 de diciembre): la portada de Apple era la de la edición brasileña (9788551003435) y la tienda vende la de
     Paidós México (9786077477020).

Por cada libro de la corrida (el manifiesto /tmp/triggui-batch.jsonl o, si no hay, /tmp/triggui-book.json; con
--todos, cada libro del catálogo):
  · portada real sin prueba de otro idioma (sin ISBN en su dirección, con el de la tienda o con uno de un grupo que
    publica en español) → no se toca. Tampoco la que lleva `_portada_verificada` con esa misma `portada`: alguien la
    vio y decidió que se queda.
  · en los casos 1 y 2, con `tienda_compra.isbn` (ISBN-13 válido) → prueba la portada de Casa del Libro de ESE ISBN
    (la misma de scripts/portada-premium.mjs: t0 ≈ 750 px y t7 ≈ 552 px) y la acepta si abre, pesa al menos 12 KB,
    no es placeholder, mide al menos 280 px de ancho y tiene proporción de libro (ancho entre alto de 0.5 a 0.9 en
    adultos; hasta 1.45 en Kids, cuyos libros pueden ser cuadrados o apaisados). Entonces escribe `portada` y
    `portada_url`, corrige `isbn` y deja `_portada_tienda` con su origen y su motivo. Para deshacerlo: en el caso 1 el
    ISBN anterior queda en `_isbn_google`; en el caso 2, la portada, la dirección y el ISBN de antes, en `_portada_previa`.
  · sin ISBN de tienda, o sin portada que pase → no toca nada: la edición sale como antes.

La tienda marca un libro solo si coinciden el título y el autor (experiments/nucleus/tiendas.mjs), así que su ISBN es el
del libro. Un ISBN de Estados Unidos (grupos 0, 1 y 979-8) no prueba que la edición sea en inglés, porque allá también
se publica en español; por eso el caso 2 exige que la tienda venda la edición de un grupo que publica en español. Si la
portada era de una edición en español hecha en Estados Unidos, queda la de la edición que se vende, que también es buena.

Corre en el horno después de «🛒 Marcar la tienda» y antes de la edición viva, la tarjeta y la imagen para compartir,
así que las tres salen con la portada de la tienda; scripts/portada-app.py la verifica otra vez y escribe `portada_app`.
Nunca detiene una corrida: lo que falle se reporta y la edición sale con la portada que traía.

Uso:
  python3 scripts/portada-tienda.py --catalogo=contenido_kids.json
  python3 scripts/portada-tienda.py --catalogo=contenido.json --libros=/tmp/triggui-batch.jsonl --libro=/tmp/triggui-book.json
  python3 scripts/portada-tienda.py --catalogo=contenido.json --todos --ensayo      (todo el catálogo; solo informa)
Opciones: --tipo=kids|adultos (si falta, sale del nombre del catálogo) · --todos (cada libro del catálogo) ·
          --ensayo (informa lo que haría y no escribe)
"""
import io, json, os, re, sys, time, urllib.error, urllib.request
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    from es_placeholder import es_placeholder
except Exception:
    def es_placeholder(datos):
        return 0

UA = {"User-Agent": "Mozilla/5.0 (compatible; Triggui portada-tienda)"}
MIN_ANCHO = 280
MIN_BYTES = 12000
HOY = datetime.now(timezone.utc).strftime("%Y-%m-%d")


def isbn13(isbn):
    """Réplica de isbn13() de scripts/portada-premium.mjs: ISBN-13 con su dígito de control, o un ISBN-10 convertido."""
    s = re.sub(r"[^0-9Xx]", "", str(isbn or "")).upper()
    def control13(d12):
        return str((10 - sum(int(d12[k]) * (3 if k % 2 else 1) for k in range(12)) % 10) % 10)
    if re.fullmatch(r"97[89][0-9]{10}", s):
        return s if control13(s) == s[12] else ""
    if re.fullmatch(r"[0-9]{9}[0-9X]", s):
        d12 = "978" + s[:9]
        return d12 + control13(d12)
    return ""


def candidatas_casa_del_libro(isbn):
    """Réplica de candidatasCasaDelLibro() de scripts/portada-premium.mjs."""
    i = isbn13(isbn)
    return ["https://imagessl.casadellibro.com/a/l/%s/%s/%s.jpg" % (t, i[-2:], i) for t in ("t0", "t7")] if i else []


def bajar(url, intentos=2):
    for k in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                datos = r.read(15_000_001)
            return datos if 0 < len(datos) <= 15_000_000 else None
        except urllib.error.HTTPError as e:
            if 400 <= e.code < 500 and e.code != 429:
                return None
        except Exception:
            pass
        if k < intentos - 1:
            time.sleep(1.5)
    return None


def medir(datos):
    from PIL import Image
    im = Image.open(io.BytesIO(datos))
    im.load()
    return im.size


def portada_de_texto(b):
    p = str(b.get("portada") or "").strip()
    return (not p) or p.startswith("data:")


# Grupos de registro del ISBN de los países que publican en español. Uno que faltara aquí no hace daño: si es el de la
# tienda, el libro no se toca; si es el de la portada, queda la de la edición que se vende, que es la buena.
GRUPOS_ESPANOL = {
    "84", "979-13",                    # España
    "607", "968", "970",               # México
    "950", "987", "631",               # Argentina
    "956",                             # Chile
    "958", "628",                      # Colombia
    "959",                             # Cuba
    "980",                             # Venezuela
    "612", "9972",                     # Perú
    "9974",                            # Uruguay
    "9930", "9968", "9977",            # Costa Rica
    "9942", "9978",                    # Ecuador
    "9945", "99934",                   # República Dominicana
    "9962",                            # Panamá
    "9929", "99922", "99939",          # Guatemala
    "99923", "99961",                  # El Salvador
    "99924", "99964",                  # Nicaragua
    "99926", "99979",                  # Honduras
    "99905", "99954", "99974",         # Bolivia
    "99925", "99953", "99967",         # Paraguay
}


def grupo_isbn(isbn):
    """El grupo de registro (país o idioma) de un ISBN: «84», «607», «85», «0», «979-13»…; '' si no es un ISBN válido.
    Rangos de la agencia internacional: 978-0 a 5 y 7 de una cifra; 65 y 80 a 94 de dos; 600 a 649 y 950 a 989 de tres;
    9900 a 9989 de cuatro; 99900 a 99999 de cinco; en 979, el 8 de una cifra y 10 a 13 de dos."""
    i = isbn13(isbn)
    if not i:
        return ""
    p, r = i[:3], i[3:]
    if p == "979":
        return "979-8" if r[0] == "8" else "979-" + r[:2]
    if r[0] in "0123457":
        return r[0]
    if r[0] == "6":
        return "65" if r[:2] == "65" else r[:3]
    if r[0] == "8" or r[:2] in ("90", "91", "92", "93", "94"):
        return r[:2]
    if 950 <= int(r[:3]) <= 989:
        return r[:3]
    if 9900 <= int(r[:4]) <= 9989:
        return r[:4]
    return r[:5]


_ISBN13_EN_URL = re.compile(r"(?<![0-9])(97[89][0-9]{10})(?![0-9])")
_ISBN10_EN_URL = re.compile(r"/(?:images/P|isbn)/([0-9]{9}[0-9Xx])(?![0-9A-Za-z])")


def isbn_de_la_portada(url):
    """El ISBN de la edición de la que es la portada, si su dirección lo dice: Apple lo lleva en el nombre del archivo,
    Open Library en /b/isbn/ y Amazon (ISBN-10) en /images/P/. El último ISBN-13 válido o el ISBN-10 convertido; '' si no."""
    u = str(url or "").strip()
    if not u.lower().startswith("http"):
        return ""
    validos = [v for v in (isbn13(m) for m in _ISBN13_EN_URL.findall(u)) if v]
    if validos:
        return validos[-1]
    for m in _ISBN10_EN_URL.findall(u):
        v = isbn13(m)
        if v:
            return v
    return ""


def otra_edicion_en_otro_idioma(b, isbn_tienda):
    """(isbn, grupo) de la portada si es de una edición de un grupo que no publica en español y la tienda vende la de
    un grupo que sí; None si no hay esa prueba (entonces la portada no se toca)."""
    if not isbn_tienda or grupo_isbn(isbn_tienda) not in GRUPOS_ESPANOL:
        return None
    ip = isbn_de_la_portada(b.get("portada"))
    if not ip or ip == isbn_tienda:
        return None
    gp = grupo_isbn(ip)
    return None if gp in GRUPOS_ESPANOL else (ip, gp)


def norm(s):
    return re.sub(r"\s+", " ", str(s or "")).strip().casefold()


def libros_de_la_corrida(rutas):
    """(titulo, autor) normalizados de los libros de esta corrida: el manifiesto si hay; si no, el libro suelto."""
    for ruta in rutas:
        if not ruta or not os.path.isfile(ruta):
            continue
        vistos = []
        try:
            with open(ruta, encoding="utf-8") as f:
                texto = f.read()
            renglones = texto.splitlines() if ruta.endswith(".jsonl") else [texto]
            for r in renglones:
                if r.strip():
                    m = json.loads(r)
                    if isinstance(m, dict) and m.get("titulo"):
                        vistos.append((norm(m.get("titulo")), norm(m.get("autor"))))
        except Exception as e:
            print("⚠️ no pude leer %s: %s" % (ruta, e))
            continue
        if vistos:
            return vistos
    return []


def es_de_la_corrida(b, corrida):
    t, a = norm(b.get("titulo")), norm(b.get("autor"))
    return any(t == ct and (not ca or a == ca) for ct, ca in corrida)


def portada_que_pasa(isbn, kids, bajar_=None):
    """La primera portada de Casa del Libro de ese ISBN que pasa la verificación: (url, ancho, alto) o None."""
    bajar_ = bajar_ or bajar
    maximo = 1.45 if kids else 0.9
    for url in candidatas_casa_del_libro(isbn):
        datos = bajar_(url)
        if not datos or len(datos) < MIN_BYTES:
            continue
        try:
            w, h = medir(datos)
        except Exception:
            continue
        if w < MIN_ANCHO or not (0.5 <= w / h <= maximo):
            continue
        if es_placeholder(datos):
            continue
        return url, w, h
    return None


def procesar(catalogo, kids, corrida, bajar_=None, todos=False):
    """Devuelve la lista de cambios hechos en el catálogo (dict) y un informe por libro. Con todos=True revisa cada
    libro del catálogo; si no, solo los de la corrida."""
    libros = catalogo.get("libros") if isinstance(catalogo, dict) else catalogo
    cambios, informe = [], []
    for b in libros or []:
        if not isinstance(b, dict) or not (todos or es_de_la_corrida(b, corrida)):
            continue
        nombre = b.get("titulo") or "?"
        tienda = b.get("tienda_compra") if isinstance(b.get("tienda_compra"), dict) else {}
        i = isbn13(tienda.get("isbn"))
        texto = portada_de_texto(b)
        vista = b.get("_portada_verificada") if isinstance(b.get("_portada_verificada"), dict) else {}
        if not texto and vista.get("portada") == b.get("portada"):
            # Alguien la vio y decidió que se queda (p. ej., ya es la edición en español y tiene más resolución que la
            # de la tienda). Vale mientras `portada` siga siendo la que se verificó.
            informe.append("- %s: portada verificada a ojo el %s, no se toca" % (nombre, vista.get("fecha") or "?"))
            continue
        otra = None if texto else otra_edicion_en_otro_idioma(b, i)
        if not texto and not otra:
            informe.append("- %s: ya trae portada real, no se toca" % nombre)
            continue
        que = "portada de texto" if texto else "portada de otra edición en otro idioma (ISBN %s, grupo %s)" % otra
        if not i:
            informe.append("- %s: %s y sin ISBN de tienda: sale como venía" % (nombre, que))
            continue
        hallada = portada_que_pasa(i, kids, bajar_)
        if not hallada:
            informe.append("- %s: %s; Casa del Libro no tiene una portada que pase para el ISBN %s: sale como venía" % (nombre, que, i))
            continue
        url, w, h = hallada
        previo = str(b.get("isbn") or "")
        if otra:
            b["_portada_previa"] = {"portada": str(b.get("portada") or ""), "portada_url": str(b.get("portada_url") or ""), "isbn": previo}
        b["portada"] = url
        b["portada_url"] = url
        if previo != i:
            if previo and texto:
                b["_isbn_google"] = previo
            b["isbn"] = i
        b["_portada_tienda"] = {"isbn": i, "origen": url, "w": w, "h": h, "fecha": HOY, "motivo": "texto" if texto else "otro idioma"}
        cambios.append(nombre)
        informe.append("- 🟢 %s: %s → la de la tienda (ISBN %s, %dx%d)%s" % (nombre, que, i, w, h, ("; el ISBN de Google era %s" % previo) if texto and previo and previo != i else ""))
    return cambios, informe


def main(argv):
    args = {a.split("=")[0]: (a.split("=", 1)[1] if "=" in a else True) for a in argv}
    ruta = args.get("--catalogo")
    if not ruta or ruta is True:
        print(__doc__)
        return 2
    if not os.path.isfile(ruta):
        print("ℹ️ %s no existe: nada que hacer" % ruta)
        return 0
    tipo = args.get("--tipo") or ("kids" if "kids" in os.path.basename(ruta) else "adultos")
    todos, ensayo = bool(args.get("--todos")), bool(args.get("--ensayo"))
    corrida = [] if todos else libros_de_la_corrida([args.get("--libros") or "/tmp/triggui-batch.jsonl", args.get("--libro") or "/tmp/triggui-book.json"])
    print("## 🖼️ Portada de la tienda (%s, %s%s%s)" % (ruta, tipo, ", todo el catálogo" if todos else "", ", ensayo" if ensayo else ""))
    if not todos and not corrida:
        print("- sin libros en esta corrida: nada que hacer")
        return 0
    with open(ruta, encoding="utf-8") as f:
        texto = f.read()
    catalogo = json.loads(texto)
    cambios, informe = procesar(catalogo, tipo == "kids", corrida, todos=todos)
    if todos:
        # Con el catálogo entero solo se listan los libros con algo que decir; los que no se tocan se cuentan.
        quietos = sum(1 for r in informe if r.endswith("no se toca"))
        informe = [r for r in informe if not r.endswith("no se toca")] + ["- %d libro(s) con su portada real: no se tocan" % quietos]
    print("\n".join(informe) or "- ningún libro de la corrida está en el catálogo")
    if cambios and ensayo:
        print("🧪 Ensayo: %d libro(s) tomarían la portada de su tienda; no se escribió nada" % len(cambios))
    elif cambios:
        # El catálogo se escribe como lo escribe el horno (sangría de 2, sin escapar acentos), solo si algo cambió.
        with open(ruta, "w", encoding="utf-8") as f:
            f.write(json.dumps(catalogo, ensure_ascii=False, indent=2) + ("\n" if texto.endswith("\n") else ""))
        print("✅ %d libro(s) con la portada de su tienda" % len(cambios))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
