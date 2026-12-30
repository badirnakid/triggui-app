#!/usr/bin/env python3
"""El nombre de una canción, de un artista o de un video, entero (29 de diciembre de 2026).

La música guarda 90 letras de la canción y 70 del artista, y el video, 90 de su título; la cortada caía a media palabra: «…Agri, Hector Co»,
«…sobre como liderar con humanid». Se veía en sus páginas, en la imagen al compartirlas y en el WhatsApp. Aquí se corta donde termina algo:
un nombre, un paréntesis o una parte. Un título de video que no trae dónde cortarse se queda en su última palabra, con puntos suspensivos.

  entero(nombre, tope)                                  CANCION, ARTISTA o VIDEO: lo que cabe, sin nada a medias
  python3 scripts/nombres_enteros.py                    su prueba
  python3 scripts/nombres_enteros.py --revisa <archivo>…   qué nombres cortados trae un catálogo o una página; sale con 1 si hay
  python3 scripts/nombres_enteros.py --arregla <archivo>…  los cambia ahí mismo, letra por letra; lo demás no se toca
"""
import html, json, re, sys

CANCION, ARTISTA, VIDEO = 90, 70, 90.5          # 90.5: también son 90 letras, y se corta distinto que una canción
_ORILLA = " ,;:·/&-–—([«“"


def _cierra(s):
    """Quita el paréntesis, el corchete o la comilla que se abrió y no se cerró."""
    for a, c in (("(", ")"), ("[", "]"), ("«", "»"), ("“", "”")):
        while s.count(a) > s.count(c):
            s = s[: s.rindex(a)].rstrip(_ORILLA)
    if s.count('"') % 2:
        s = s[: s.rindex('"')].rstrip(_ORILLA)
    suelta = [m.start() for m in re.finditer(r"(?<!\w)'(?=\w)", s)]
    if suelta and "'" not in s[suelta[-1] + 1 :].rstrip() and s[: suelta[-1]].strip():
        s = s[: suelta[-1]].rstrip(_ORILLA)
    return s


_COLGADA = re.compile(r"\s(?:by|of|in|for|with|from|and|the|de|del|la|el|los|las|y|por|con|para)$", re.I)


def entero(nombre, tope):
    """Lo que cabe en `tope`, terminado en algo que se entiende: ni media palabra ni un «by» colgando."""
    if tope == VIDEO:
        return _video(nombre)
    n = _entero(nombre, tope)
    if n != str(nombre or "").strip():
        while _COLGADA.search(n):
            n = (n[: n.rfind(" - ")] if n.rfind(" - ") >= 4 else n[: n.rfind(" ")]).rstrip(_ORILLA)
    return n


def _video(nombre):
    s = re.sub(r"\s+", " ", str(nombre or "")).strip()
    if len(str(nombre or "")) < 90:
        return s
    crudo = str(nombre)[:90]
    s = re.sub(r"\s+", " ", crudo).rstrip()
    sin = re.sub(r"(?:\s+#\w*)+$", "", s)
    if sin != s and len(sin) >= 20:
        return sin.rstrip(_ORILLA)
    if s[-1:] in ",&;:/|-–—([·":
        return _cierra(s.rstrip(_ORILLA + "|")).rstrip(_ORILLA)
    antes = _cierra(s)
    if antes != s and len(antes) >= 20:
        return antes.rstrip(_ORILLA)
    corte = max(s.rfind(x) for x in (" | ", " / ", " - ", " – ", " — "))
    if corte >= 30:
        return s[:corte].rstrip(_ORILLA)
    n = s if crudo != crudo.rstrip() else s[: s.rfind(" ")]
    while _COLGADA.search(n):
        n = n[: n.rfind(" ")]
    return n.rstrip(_ORILLA) + "…"


def _entero(nombre, tope):
    s = re.sub(r"\s+", " ", str(nombre or "")).strip()
    if len(str(nombre or "")) < tope and len(s) < tope:
        return s
    s = str(nombre)[:tope].rstrip()
    if s[-1:] in ",&;:/-–—([·":                  # la cortada cayó justo después de un separador: lo de antes está entero
        return _cierra(s.rstrip(_ORILLA)).rstrip(_ORILLA)
    antes = _cierra(s)
    if antes != s and len(antes) >= 4:           # cayó dentro de un paréntesis o de unas comillas
        return antes.rstrip(_ORILLA)
    if tope == ARTISTA:                          # el último nombre quedó a medias
        partes = re.split(r"\s*(?:,|&)\s*", s)
        if len(partes) > 1:
            return s[: s.rindex(partes[-1])].rstrip(_ORILLA)
    for sep in (": ", " / ", " - "):             # la última parte de una obra: «…: I. All»
        if s.rfind(sep) >= 24:
            return s[: s.rfind(sep)].rstrip(_ORILLA)
    return (s[: s.rfind(" ")] if " " in s else s).rstrip(_ORILLA)


def cortados(texto):
    """{como está: como queda} de cada «cancion» y «artista» que llegó a su tope, tal como vienen escritos en un JSON o en una página."""
    r = {}
    for campo, tope, sigue in (("cancion", CANCION, ""), ("artista", ARTISTA, ""), ("titulo", VIDEO, r'\s*,\s*"canal"')):   # el título de un video va antes de su canal; el de un libro no se toca
        for m in re.finditer(r'"%s"\s*:\s*("(?:[^"\\]|\\.)*")%s' % (campo, sigue), texto):
            v = json.loads(m.group(1))
            if len(v) >= int(tope) and not (tope == VIDEO and v.endswith("…")) or v != v.strip():
                n = entero(v, tope)
                if n != v:
                    r[v] = n
    return r


def arregla(texto):
    for v, n in sorted(cortados(texto).items(), key=lambda x: -len(x[0])):
        for f in (lambda x: json.dumps(x, ensure_ascii=False)[1:-1], lambda x: json.dumps(x)[1:-1], lambda x: html.escape(x, quote=True), lambda x: html.escape(x, quote=False), lambda x: x):
            a, b = f(v), f(n)
            texto = texto.replace(a, b)
    return texto


def prueba():
    A, C = ARTISTA, CANCION
    casos = [
        ("Jóhann Jóhannsson, Yuki Numata Resnick, Ben Russell, Clarice Jensen & ", A, "Jóhann Jóhannsson, Yuki Numata Resnick, Ben Russell, Clarice Jensen"),
        ("Yo-Yo Ma, Horacio Malvicino, Leonardo Marconi, Antonio Agri, Hector Co", A, "Yo-Yo Ma, Horacio Malvicino, Leonardo Marconi, Antonio Agri"),
        ("Lucienne Renaudin Vary, Quatuor Hanson, Thomas Bramerie, Franck Agulho", A, "Lucienne Renaudin Vary, Quatuor Hanson, Thomas Bramerie"),
        ("Renée Fleming, Yves Abel, Orchestre National Bordeaux Aquitaine & Thom", A, "Renée Fleming, Yves Abel, Orchestre National Bordeaux Aquitaine"),
        ("Art Blakey, Horace Silver, J.J. Johnson, Paul Chambers, Sonny Rollins,", A, "Art Blakey, Horace Silver, J.J. Johnson, Paul Chambers, Sonny Rollins"),
        ("Jacques Loussier", A, "Jacques Loussier"),
        ("Django Reinhardt, Stéphane Grappelli & The Quintet of the Hot Club of ", A, "Django Reinhardt, Stéphane Grappelli"),
        ("Janine Jansen, Candida Thompson, Henk Rubingh, Julian Rachlin, Stacey ", A, "Janine Jansen, Candida Thompson, Henk Rubingh, Julian Rachlin"),
        ("William Tell - Edition by: M. Elizabeth C. Bartlet, Casa Ricordi, Publ. in co, Op. with G. ", C, "William Tell"),
        ("Minor Swing (Arr. for Violin, Cello & Piano by Vincent Forestier, Camille & Julie Bertholl", C, "Minor Swing"),
        ("Air on A G String from: Suite Pour Orchestre N 3 En Ré Majeur BWV 1068 (Music from the Ham", C, "Air on A G String from: Suite Pour Orchestre N 3 En Ré Majeur BWV 1068"),
        ("Corcovado (Quiet Nights of Quiet Stars) [feat. Astrud Gilberto & Antônio Carlos Jobim] [Si", C, "Corcovado (Quiet Nights of Quiet Stars) [feat. Astrud Gilberto & Antônio Carlos Jobim]"),
        ("Suite No.3 in D Major (1986 Remastered Version): Air from Suite No.3 in D 'Air on the G st", C, "Suite No.3 in D Major (1986 Remastered Version): Air from Suite No.3 in D"),
        ("12 Violin Concertos, Op. 8 \"Il cimento dell'armonia e dell' invenzione\" / Concerto No. 1 i", C, "12 Violin Concertos, Op. 8 \"Il cimento dell'armonia e dell' invenzione\""),
        ("The Four Seasons, Violin Concerto No. 1 in E Major, Op. 8, RV 269 - \"La Primavera\": I. All", C, "The Four Seasons, Violin Concerto No. 1 in E Major, Op. 8, RV 269 - \"La Primavera\""),
        ("The Four Seasons (Le quattro stagioni), Op. 8 - Violin Concerto No. 1 in E Major, RV 269, ", C, "The Four Seasons (Le quattro stagioni), Op. 8 - Violin Concerto No. 1 in E Major, RV 269"),
        ("Bridge Over Troubled Water", C, "Bridge Over Troubled Water"),
        ("  Le onde ", C, "Le onde"),
        ("Conversamos con Carolina Camus, autora de \"CEO H.U.M.A.N.\", sobre como liderar con humanid", VIDEO, "Conversamos con Carolina Camus, autora de \"CEO H.U.M.A.N.\", sobre como liderar…"),
        ("If You Want to Change the World, Start Off by Making Your Bed - William McRaven, US Navy A", VIDEO, "If You Want to Change the World, Start Off by Making Your Bed"),
        ("Interview with Napoleon Hill: Timeless Lessons  #marketyourself #motivation #money #alibab", VIDEO, "Interview with Napoleon Hill: Timeless Lessons"),
        ("Neurosalience #S7E1 with Edward Bullmore - Psychiatrist, network modeling pioneer, and gif", VIDEO, "Neurosalience #S7E1 with Edward Bullmore"),
        ("#1 Blueprint for Mastering Every Conversation (This is How to Communicate with Confidence!", VIDEO, "#1 Blueprint for Mastering Every Conversation"),
        ("Navy Seal William McRaven: If You Want To Change The World, Make Your Bed!", VIDEO, "Navy Seal William McRaven: If You Want To Change The World, Make Your Bed!"),
    ]
    mal = [(a, entero(a, t), q) for a, t, q in casos if entero(a, t) != q]
    for a, r, q in mal:
        print("✘", repr(a), "\n   quedó", repr(r), "\n   debía", repr(q))
    ida = '{"cancion": "Le onde", "artista": "%s"}' % casos[1][0]
    assert json.loads(arregla(ida))["artista"] == casos[1][2] and not cortados(arregla(ida)) and arregla(arregla(ida)) == arregla(ida)
    print("✘ %d mal" % len(mal) if mal else "✔ nombres enteros: %d casos" % (len(casos) + 1))
    return 1 if mal else 0


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(prueba())
    que, archivos, total = sys.argv[1], sys.argv[2:], 0
    for f in archivos:
        t = open(f, encoding="utf-8", newline="").read(); c = cortados(t); total += len(c)
        if c and que == "--arregla":
            n = arregla(t); assert not cortados(n), f; open(f, "w", encoding="utf-8", newline="").write(n)
        if c:
            print(f, len(c))
    print("nombres cortados:", total); sys.exit(1 if total and que == "--revisa" else 0)
