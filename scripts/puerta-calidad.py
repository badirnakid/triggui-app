#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🛡️ PUERTA DE CALIDAD — corre al final del job `generar`, ANTES del commit. Si una edición del run está coja,
el run FALLA y NO se publica nada (mejor una edición que llega tarde que una que llega rota).

DURO (rompe el run): activos base faltantes · portada placeholder o < 380 px · sin melodía (o sin su página/OG)
                     · adulto sin video (o sin su página/OG) · adulto sin gemelo EN
                     · sin portada de la app (portada_app), vieja o con archivos faltantes en public/portadas/ (C292).
SUAVE (solo avisa):  melodías < 3 · videos < 3 · portada < 600 px · libro sin portada real (no aparece en la app)
                     · pie de melodía o de video con la reserva del juez (C863: pie_limpio la corta antes; esto avisa si se coló)
                     · descarga de la portada fallida dos veces (marca del paso 🖼️) · todo lo de la portada de la app
                       con --reconstruir (🔁 solo rehace imágenes; la portada de la app la hace el horno).

Uso: python3 scripts/puerta-calidad.py [--catalogo=contenido.json] [--base=public/t] [--kids]
Lee los libros del run de /tmp/triggui-batch.jsonl o /tmp/triggui-book.json.
"""
import os, sys, json, re, unicodedata, hashlib
ARGS = {a.split("=")[0]: (a.split("=", 1)[1] if "=" in a else True) for a in sys.argv[1:]}
KIDS = bool(ARGS.get("--kids"))
# 🔁 Reconstruir solo rehace imágenes de la edición: la portada de la app la hace el horno, así que aquí solo se avisa.
RECONSTRUIR = bool(ARGS.get("--reconstruir"))
# Lo que el paso 🖼️ no pudo bajar (caída pasajera de la fuente): aviso, no falla; la siguiente corrida reintenta.
try:
    FALLOS_DESCARGA = set(json.load(open(os.environ.get("TRIGGUI_PORTADA_APP_MARCA") or "/tmp/triggui-portada-app.json", encoding="utf-8")).get("fallos") or [])
except Exception:
    FALLOS_DESCARGA = set()
CAT = ARGS.get("--catalogo") or ("contenido_kids.json" if KIDS else "contenido.json")
BASE = ARGS.get("--base") or ("public/kids/t" if KIDS else "public/t")
sg = lambda t: re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower())).strip('-')

def es_placeholder(ruta):
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from es_placeholder import es_placeholder as f
        return f(open(ruta, "rb").read()) == 1
    except Exception:
        return False

def reserva(pie):
    """🎧🎬 C863: la reserva del juez que se coló en un pie público ("" si no hay). pie_limpio ya la corta en el horno."""
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from pie_limpio import reserva as f
        return f(pie)
    except Exception:
        return ""

def ancho(ruta):
    try:
        from PIL import Image
        return Image.open(ruta).size[0]
    except Exception:
        return 0

def nombres_portada_app(pa):
    out = []
    for u in [pa.get("src") or ""] + [x.strip().split(" ")[0] for x in (pa.get("srcset") or "").split(",") if x.strip()]:
        n = u.rsplit("/", 1)[-1]
        if n and n not in out:
            out.append(n)
    return out

libros = []
for ruta in ("/tmp/triggui-batch.jsonl", "/tmp/triggui-book.json"):
    if os.path.exists(ruta):
        for l in open(ruta, "r", encoding="utf-8").read().splitlines():
            try:
                o = json.loads(l.strip()) if l.strip() else None
            except Exception:
                o = None
            if o and o.get("titulo"):
                libros.append(o)
if not libros:
    print("🛡️ puerta: sin libros en el run (nada que verificar)"); sys.exit(0)
try:
    cat = json.load(open(CAT, encoding="utf-8")).get("libros") or []
except Exception as e:
    print("🔴 puerta: no pude leer %s: %s" % (CAT, e)); sys.exit(1)

DE_USTED = r"\b(ustedes|usted|pregúntese|permítase|deténgase|siéntese|atrévase|imagínese|dese cuenta|dígase)\b"
duros, suaves, ok = [], [], []
for o in libros:
    tit = o["titulo"]; slug = o.get("slug") or sg(tit)
    b = next((x for x in cat if x.get("_slug") == slug), None) or next((x for x in cat if sg(x.get("titulo", "")) == sg(tit)), None)
    d = os.path.join(BASE, slug)
    D, S = [], []
    if not b:
        D.append("no está en el catálogo (%s)" % CAT)
    for f in (["index.html", "og.jpg", "tarjeta.png", "portada.jpg"] + ([] if KIDS else ["en/index.html", "og_en.jpg"])):
        if not os.path.exists(os.path.join(d, f)):
            D.append("falta %s" % f)
    p = os.path.join(d, "portada.jpg")
    if os.path.exists(p):
        if es_placeholder(p):
            D.append("portada.jpg es PLACEHOLDER (Google sin portada): la escalera debió caer a Apple o a la Colección Triggui")
        w = ancho(p)
        if w and w < 380:
            D.append("portada.jpg de %d px (mínimo 380)" % w)
        elif w and w < 600:
            S.append("portada de %d px (ideal ≥600)" % w)
    if b:
        # 🖼️ C292: la portada de la app (scripts/portada-app.py) — verificada, vigente y con sus archivos
        pa = b.get("portada_app") if isinstance(b.get("portada_app"), dict) else None
        huella = hashlib.sha1(str(b.get("portada") or "").encode("utf-8")).hexdigest()[:12]
        PA = S if RECONSTRUIR else D   # en 🔁 todo lo de la portada de la app es aviso
        if not pa:
            if slug in FALLOS_DESCARGA or b.get("_slug") in FALLOS_DESCARGA:
                S.append("sin portada de la app: la descarga falló dos veces; la app usa la portada original y la siguiente corrida reintenta")
            else:
                PA.append("sin portada de la app (portada_app): el paso 🖼️ no corrió o no la hizo")
        elif pa.get("de") != huella:
            PA.append("portada de la app vieja: no corresponde a la `portada` actual (la app usa la `portada`)")
        elif pa.get("estado") == "sin_portada":
            S.append("sin portada real (%s): no aparece en la app hasta tener una" % (pa.get("motivo") or "sin_portada"))
        else:
            faltan = [n for n in nombres_portada_app(pa) if not os.path.exists(os.path.join("public", "portadas", n))]
            if faltan or not str(pa.get("src") or "").startswith("https://"):
                PA.append("portada de la app incompleta (faltan: %s)" % (", ".join(faltan) or "src"))
        nm = len([c for c in ((b.get("_musica") or {}).get("candidatos") or []) if c.get("preview")])
        if nm == 0:
            D.append("sin melodía (jamás silencio)")
        else:
            if nm < 3:
                S.append("solo %d melodía(s) (ideal 3)" % nm)
            if not (os.path.exists(os.path.join(d, "pieza", "index.html")) and os.path.exists(os.path.join(d, "pieza_og.jpg"))):
                D.append("melodía sin página/OG (pieza/)")
            for i in range(1, min(nm, 3)):
                if not (os.path.exists(os.path.join(d, "pieza", str(i), "index.html")) and os.path.exists(os.path.join(d, "pieza_og_%d.jpg" % i))):
                    S.append("melodía %d sin subpágina/OG" % i)
        for tipo, clave in (("melodía", "_musica"), ("video", "_video")):
            for cnd in ((b.get(clave) or {}).get("candidatos") or []):
                for k in ("pie", "pie_en"):
                    r = reserva(cnd.get(k) or "")
                    if r:
                        S.append("pie de %s con la reserva del juez («%s»): %s" % (tipo, r, (cnd.get(k) or "")[:100]))
        if not KIDS:
            nv = len([v for v in ((b.get("_video") or {}).get("candidatos") or []) if v.get("id")])
            if nv == 0:
                D.append("sin video (el resolutor no encontró nada anclado ni por autor ni por tema)")
            else:
                if nv < 3:
                    S.append("solo %d video(s) (ideal 3)" % nv)
                if not (os.path.exists(os.path.join(d, "video", "index.html")) and os.path.exists(os.path.join(d, "video_og.jpg"))):
                    D.append("video sin página/OG (video/)")
            if not ((b.get("tarjeta_en") or {}).get("titulo")):
                D.append("sin gemelo EN (tarjeta_en)")
            if len(b.get("colores") or []) < 4 or len(b.get("textColors") or []) < 4:
                D.append("sin 4 colores/textColors (bloques, correo)")
    if D:
        duros.append((tit, slug, D))
    # 🗣️ La voz (22 dic 2026): a quien lee se le habla de tú. Solo avisa: un personaje sí puede tratar de usted a otro.
    if b:
        T_ = b.get("tarjeta") or {}
        voz = [x for x in list(b.get("frases") or []) + list(b.get("frases_og") or []) + [T_.get("subtitulo") or ""] if isinstance(x, str) and re.search(DE_USTED, x, re.I)]
        if voz:
            S.append("habla de usted: «%s»" % re.sub(r"\s+", " ", voz[0]).strip()[:90])
    if S:
        suaves.append((tit, slug, S))
    if not D:
        ok.append(tit)

lineas = ["## 🛡️ Puerta de calidad"]
for tit, slug, D in duros:
    lineas.append("### 🔴 %s (%s) — NO SE PUBLICA" % (tit, slug)); lineas += ["- " + x for x in D]
for tit, slug, S in suaves:
    lineas.append("### 🟡 %s (%s) — avisos" % (tit, slug)); lineas += ["- " + x for x in S]
for tit in ok:
    lineas.append("- 🟢 %s: completa" % tit)
txt = "\n".join(lineas)
print(txt)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(txt + "\n")
if duros:
    print("\n🔴 puerta de calidad: %d edición(es) coja(s). El run falla y NO se publica. Corrige y vuelve a correr." % len(duros)); sys.exit(1)
print("\n✅ puerta de calidad: todas las ediciones del run están completas")
