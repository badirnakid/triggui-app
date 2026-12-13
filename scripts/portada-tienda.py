#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🖼️ LA PORTADA DE LA TIENDA (C846 · 13 de diciembre de 2026). Un libro de la corrida que salió con portada de texto
(`portada` vacía o `data:`) porque Google Books le dio el ISBN de otro libro, toma la portada del libro que se vende.

Pasó con «Orejas de mariposa» (línea forzada con «!»): Google dio un ISBN de otro libro, la portada salió de texto y la
app no elige un libro así, mientras la revisión de tiendas (`tienda_compra`) ya traía el ISBN bueno, el del libro que
la gente compra.

Por cada libro de la corrida (el manifiesto /tmp/triggui-batch.jsonl o, si no hay, /tmp/triggui-book.json):
  · con `portada` http(s) → no se toca: nunca se cambia una portada real.
  · con portada de texto y `tienda_compra.isbn` (ISBN-13 válido) → prueba la portada de Casa del Libro de ESE ISBN
    (la misma de scripts/portada-premium.mjs: t0 ≈ 750 px y t7 ≈ 552 px) y la acepta si abre, pesa al menos 12 KB,
    no es placeholder, mide al menos 280 px de ancho y tiene proporción de libro (ancho entre alto de 0.5 a 0.9 en
    adultos; hasta 1.45 en Kids, cuyos libros pueden ser cuadrados o apaisados). Entonces escribe `portada` y
    `portada_url`, corrige `isbn` (el anterior queda en `_isbn_google`) y deja `_portada_tienda` con su origen.
  · sin ISBN de tienda, o sin portada que pase → no toca nada: la edición sale como antes.

Corre en el horno después de «🛒 Marcar la tienda» y antes de la edición viva, la tarjeta y la imagen para compartir,
así que las tres salen con la portada real; scripts/portada-app.py la verifica otra vez y escribe `portada_app`.
Nunca detiene una corrida: lo que falle se reporta y la edición sale con la portada que traía.

Uso:
  python3 scripts/portada-tienda.py --catalogo=contenido_kids.json
  python3 scripts/portada-tienda.py --catalogo=contenido.json --libros=/tmp/triggui-batch.jsonl --libro=/tmp/triggui-book.json
Opciones: --tipo=kids|adultos (si falta, sale del nombre del catálogo)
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


def procesar(catalogo, kids, corrida, bajar_=None):
    """Devuelve la lista de cambios hechos en el catálogo (dict) y un informe por libro."""
    libros = catalogo.get("libros") if isinstance(catalogo, dict) else catalogo
    cambios, informe = [], []
    for b in libros or []:
        if not isinstance(b, dict) or not es_de_la_corrida(b, corrida):
            continue
        nombre = b.get("titulo") or "?"
        if not portada_de_texto(b):
            informe.append("- %s: ya trae portada real, no se toca" % nombre)
            continue
        tienda = b.get("tienda_compra") if isinstance(b.get("tienda_compra"), dict) else {}
        i = isbn13(tienda.get("isbn"))
        if not i:
            informe.append("- %s: portada de texto y sin ISBN de tienda: sale como venía" % nombre)
            continue
        hallada = portada_que_pasa(i, kids, bajar_)
        if not hallada:
            informe.append("- %s: Casa del Libro no tiene una portada que pase para el ISBN %s: sale como venía" % (nombre, i))
            continue
        url, w, h = hallada
        previo = str(b.get("isbn") or "")
        b["portada"] = url
        b["portada_url"] = url
        if previo != i:
            if previo:
                b["_isbn_google"] = previo
            b["isbn"] = i
        b["_portada_tienda"] = {"isbn": i, "origen": url, "w": w, "h": h, "fecha": HOY}
        cambios.append(nombre)
        informe.append("- 🟢 %s: portada de la tienda (ISBN %s, %dx%d)%s" % (nombre, i, w, h, ("; el ISBN de Google era %s" % previo) if previo and previo != i else ""))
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
    corrida = libros_de_la_corrida([args.get("--libros") or "/tmp/triggui-batch.jsonl", args.get("--libro") or "/tmp/triggui-book.json"])
    print("## 🖼️ Portada de la tienda (%s, %s)" % (ruta, tipo))
    if not corrida:
        print("- sin libros en esta corrida: nada que hacer")
        return 0
    with open(ruta, encoding="utf-8") as f:
        texto = f.read()
    catalogo = json.loads(texto)
    cambios, informe = procesar(catalogo, tipo == "kids", corrida)
    print("\n".join(informe) or "- ningún libro de la corrida está en el catálogo")
    if cambios:
        # El catálogo se escribe como lo escribe el horno (sangría de 2, sin escapar acentos), solo si algo cambió.
        with open(ruta, "w", encoding="utf-8") as f:
            f.write(json.dumps(catalogo, ensure_ascii=False, indent=2) + ("\n" if texto.endswith("\n") else ""))
        print("✅ %d libro(s) con la portada de su tienda" % len(cambios))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
