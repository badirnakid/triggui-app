#!/usr/bin/env python3
"""Pone al día, sin volver a dibujarlas, las páginas de libros que ya no están en el catálogo (27 de diciembre de 2026): el acento de sus frases por lo que dicen y no por
su lugar, sus dibujitos a color, el logo ligero del mismo dominio, la portada del disco ligera, y el botón de cerrar fuera del título. Lo demás de la página queda igual.
Las marcas de sus frases viven en scripts/acento/viejas.json (las propone realce.mjs y se corrigen a mano; vacía, la frase está cortada y no sale). Se puede correr las veces que sea: lo que ya está, no se toca.
  python3 scripts/acento/viejas.py --contenido <contenido.json> --kids <contenido_kids.json> [--ya]"""
import json, re, sys, unicodedata, subprocess
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[2]; AQUI = Path(__file__).resolve().parent; P = RAIZ / "public"; YA = "--ya" in sys.argv
arg = lambda n: sys.argv[sys.argv.index("--" + n) + 1]
ACENTO = {k: (AQUI / f"acento.{k}").read_text(encoding="utf-8").strip() for k in ("css", "js")}
def llano(t): t = unicodedata.normalize("NFD", t); return re.sub(r"[^a-z0-9]+", "-", "".join(c for c in t if not unicodedata.combining(c)).lower()).strip("-")
vivos = set()
for f in ("contenido", "kids"):
    for x in json.load(open(arg(f), encoding="utf-8"))["libros"]: vivos |= {x.get("_slug"), llano(x["titulo"])}
LOGO = "https://raw.githubusercontent.com/badirnakid/triggui-app/main/public/trigguiletras"
CAMBIOS = [(LOGO, "/trigguiletras"), ("if(c.art){ cov.src=c.art; cov.alt=", "if(c.art){ cov.src=String(c.art).replace(/\\/\\d+x\\d+bb\\./,'/200x200bb.'); cov.alt="),
    (".ed-flow {\n  overflow: hidden;\n}", ".ed-flow {\n  display: flow-root;   /* rodea la portada sin recortarle la sombra */\n}"),
    ("  top: 12px;\n  left: 12px;\n  z-index: 20;\n  width: 32px;\n  height: 32px;\n", "  top: 6px;\n  left: 6px;\n  z-index: 20;\n  width: 30px;\n  height: 30px;\n"),
    (".btn-close:active { transform: scale(0.9); }\n\n", ".btn-close:active { transform: scale(0.9); }\n/* En la esquina, sin tocar el título; se toca en 46 px aunque se vea de 30. */\n.btn-close::before { content: \"\"; position: absolute; inset: -8px; border-radius: 50%; }\n\n"),
    (".ed-block:first-child { margin-top: 18px; }", ".ed-block:first-child { margin-top: 18px; padding-top: 24px; }"), ("  .ed-block:first-child { margin-top: 12px; }", "  .ed-block:first-child { margin-top: 12px; padding-top: 24px; }"), ("  .btn-close { top: 8px; left: 8px; }\n", "  .btn-close { top: 5px; left: 5px; }\n")]
JS = r"const s=[];for(let i=0x203c;i<0x1fbff;i++){const c=String.fromCodePoint(i);if(/\p{Emoji}/u.test(c)&&!/\p{Emoji_Presentation}/u.test(c)&&i>0xff)s.push(i)}console.log(JSON.stringify(s))"
GRIS = re.compile("([" + "".join(chr(i) for i in json.loads(subprocess.check_output(["node", "-e", JS]))) + "])(?!\ufe0f|[\U0001F3FB-\U0001F3FF])")
color = lambda s: GRIS.sub("\\1\ufe0f", s)
guardadas = AQUI / "viejas.json"; MARCAS = json.loads(guardadas.read_text(encoding="utf-8")) if guardadas.exists() else {}
def bloque(h, ini, fin, nuevo):
    if h.count(ini) != 1: return h, 0
    i = h.index(ini); j = h.index(fin, i); return h[:i] + nuevo + h[j:], 1
texto = lambda o: o.get("phrase", "") if isinstance(o, dict) else str(o or "")
hechas, faltan, paginas = 0, {}, []
for d in ("t", "kids/t"):
    for carpeta in sorted((P / d).iterdir()):
        for q in (carpeta / "index.html", carpeta / "en" / "index.html"):
            if carpeta.name in vivos or not q.exists(): continue
            h = q.read_text(encoding="utf-8"); m = re.search(r"const state = (\{.*?\});\n", h, re.S)
            if not m: print("sin datos", q); continue
            s = json.loads(m.group(1)); cambios = 0
            for k in ("frases", "frases_en"):
                if isinstance(s.get(k), list): s[k] = [color(str(x)) for x in s[k]]
            for k, l in (("bocadoEcoPool", "es"), ("bocadoEcoPool_en", "en")):
                if s.get(k): s[k] = [o for o in s[k] if MARCAS.get(color(texto(o)), 1)]   # con la marca vacía: una frase cortada o a medio traducir del motor de antes; no sale
                for i, o in enumerate(s.get(k) or []):
                    if isinstance(o, dict): o["phrase"] = color(texto(o))
                    else: s[k][i] = color(texto(o))
                    t = texto(s[k][i])
                    if t and t not in MARCAS: faltan[t] = l
            n = json.dumps(s, ensure_ascii=False).replace("</", "<\\/"); viejo = m.group(1)
            if json.loads(viejo) != s: h = h.replace(viejo, n, 1); cambios += 1
            for a, b in CAMBIOS:
                if a in h: h = h.replace(a, b); cambios += 1
            if "function buildPhraseHTML(text, accentColor) {" in h:
                for ini, fin, nuevo in (("@keyframes triggui-word-appear {\n", ".bm-bocado-fading {", ACENTO["css"] + "\n"), ("function segmentPhrase(text) {\n", "// El color del libro, aclarado hasta", ACENTO["js"] + "\n\n"), ("function buildPhraseHTML(text, accentColor) {", "function showBocadoEco(", "const TG_MARCAS = /*MARCAS*/{};\n\n")):
                    h, c = bloque(h, ini, fin, nuevo); assert c, (q, ini)
                assert h.count("  phraseEl.innerHTML = buildPhraseHTML(phrase, accentColor);\n") == 1, q
                h = h.replace("  phraseEl.innerHTML = buildPhraseHTML(phrase, accentColor);\n", "  TrigguiAcento.pinta(phraseEl, phrase, TG_MARCAS[phrase], accentColor);\n").replace("  overlay.style.setProperty('--bocado-anchor-color', accentColor);\n", ""); cambios += 1
            if "const TG_MARCAS = /*MARCAS*/" in h:
                suyas = {texto(o): MARCAS[texto(o)] for k in ("bocadoEcoPool", "bocadoEcoPool_en") for o in (s.get(k) or []) if texto(o) in MARCAS}
                nuevo = re.sub(r"const TG_MARCAS = /\*MARCAS\*/\{.*?\};\n", lambda _: "const TG_MARCAS = /*MARCAS*/" + json.dumps(suyas, ensure_ascii=False).replace("</", "<\\/") + ";\n", h, count=1, flags=re.S)
                cambios += nuevo != h; h = nuevo
            paginas.append((q, h, cambios)); hechas += cambios > 0
print(len(paginas), "páginas viejas;", hechas, "con algo que cambiar;", len(faltan), "frases sin marca")
if faltan and "--propone" in sys.argv:
    p = Path("/tmp/viejas-frases.json"); p.write_text(json.dumps([[t, l] for t, l in faltan.items()], ensure_ascii=False), encoding="utf-8")
    js = "import{acento}from'" + str(AQUI / "realce.mjs") + "';import fs from'node:fs';console.log(JSON.stringify(Object.fromEntries(JSON.parse(fs.readFileSync('/tmp/viejas-frases.json')).map(([t,l])=>[t,acento(t,l)]))))"
    MARCAS.update(json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js]))); guardadas.write_text(json.dumps(MARCAS, ensure_ascii=False, indent=0) + "\n", encoding="utf-8"); print("propuestas en", guardadas.name)
if YA:
    for q, h, c in paginas:
        if c: q.write_text(h, encoding="utf-8")
    print("escritas")
