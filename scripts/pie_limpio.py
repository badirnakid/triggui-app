# -*- coding: utf-8 -*-
"""
🎧🎬 pie_limpio.py — el pie de una melodía o de un video es público: dice lo que la pieza da, nunca la reserva del juez.

C863 (Badir, 14 de diciembre de 2026: «adelante arréglalo nivel dios»). El 14 de diciembre había 401 pies de melodía
y 15 de video que publicaban la duda del juez («…aunque no conecta con el libro», «…pero carece de energía»).
El juez ahora deja su duda en la armonía, en `reserva` y en `motivo_descarte`; este guion es la red del horno:
si una reserva se cuela en el pie, la corta antes de publicar.

limpiar(pie, respaldo="", maximo=140) → el pie sin reserva y sin cortar palabras; si no se salva, `respaldo`.
reserva(pie)                          → la primera reserva que encuentra, o "" (la puerta de calidad avisa con ella).
POR_ROL[rol] / POR_ROL_EN[rol]        → el pie de respaldo de cada rol de la melodía (el sentido del rol en el prompt), en español y en inglés.
gemelo(pie_es, pie_en, rol)           → el pie en inglés que va con el español ya limpio (C866).

Lo citado entre comillas no se toca: «menos pero mejor» es el lema de un libro, no una reserva.
"""
import re

MAXIMO = 140

POR_ROL = {
    "abrir": "Para arrancar con ganas.",
    "profundizar": "Para quedarse un rato más.",
    "aterrizar": "Para bajarle el volumen al día.",
    "resonar": "De las que se quedan contigo.",
}
# C866: el gemelo en inglés del respaldo, para la página en inglés de la edición.
POR_ROL_EN = {
    "abrir": "For starting with a spring in your step.",
    "profundizar": "For staying a little longer.",
    "aterrizar": "For turning the day down a notch.",
    "resonar": "The kind that stays with you.",
}
MAXIMO_EN = 160   # el inglés no se recorta a la medida del español: una traducción fiel puede pasar de 140

_CITA = re.compile(r"«[^»]*»|“[^”]*”|\"[^\"]*\"|‘[^’]*’|(?<!\w)'[^']*'(?!\w)")
# «Una pieza que, aunque hermosa, no eleva…» → «Una pieza hermosa»
_INCISO = re.compile(r"\s+(?:que|which|that),\s*(?:aunque|si bien|although|though)\s+([^,;:.]+?),.*$", re.I | re.S)
# La primera conjunción de reserva corta el pie: lo que sigue es la duda del juez.
_CORTE = re.compile(r"\s*[,;:]?\s*\b(?:aunque|pero|si bien|sin embargo|aun así|aún así|no obstante|"
                    r"although|though|albeit|but|however|nevertheless)\b", re.I)
# Las carencias con «sin» / «without» se van; las virtudes con «sin» se quedan («sin distraer», «sin prisa»).
_SIN = re.compile(r"\s*[,;]?\s*\b(?:sin (?:el|la|los|las|su|sus|un|una|mucho|mucha|gran|conexión|relación|letra|subir|"
                  r"brillo|chispa|alma|empuje|energía|fuerza|impulso|vínculo)|without (?:the|a|an|its|any|much|real|"
                  r"direct|clear))\b[^.;:]*", re.I)
_W = r"[a-záéíóúüñ]+"
# Los verbos con que el juez dice lo que a la pieza le falta («no logra», «no conecta»…). Un «no» de consejo
# («no rendirse», «no creer todo lo que pensamos») o de hecho («no es requisito») no es reserva.
_NO_VERBO = (r"no (?:se |le |les |lo |la |los |las )?(?:logra|logran|eleva|elevan|sube|suben|conecta|conectan|alinea|"
             r"alinean|refleja|reflejan|resuena|resuenan|destaca|destacan|encaja|encajan|dialoga|dialogan|evoca|capta|"
             r"captan|captura|capturan|transmite|transmiten|tiene|tienen|invita|invitan|profundiza|profundizan|centra|"
             r"genera|generan|acompaña|acompañan|alcanza|alcanzan|impulsa|impulsan|aporta|aportan|nombra|dice|"
             r"pertenece|nace|relaciona|siente|siempre|necesariamente|llega|llegan|sostiene|enciende|despierta|brilla|"
             r"cuadra|corresponde|funciona|ayuda|mantiene|combina|habla|deja|termina|ilumina|energiza|inspira|"
             r"es (?:del todo|lo |la |el |tan |muy |suficiente|adecuad|específic|canónic|precisamente|exactamente))")
# «más X que»/«menos X que» compara con otra pieza; «una melodía más animada que puede…» (que + verbo) no compara.
_COMPARA = (r"(?:menos|más) " + _W + r" que (?!puede|pueden|invita|acompaña|abre|sostiene|despierta|deja|lleva|"
            r"sube|da|hace|trae|ayuda|enciende|llena|eleva|evoca|sugiere|recuerda|celebra|mantiene|asienta)")
_RESERVA = re.compile(
    r"\b(?:carecen?|les? falta|falta de|" + _NO_VERBO + r"|pueden? no|"
    r"genéric[oa]s?|tangencial(?:es)?|ajen[oa]s?|lejos de|poc[oa] (?:eco|luz|energía|fuerza|brillo|chispa|"
    r"impulso|pulso)|sube poco|demasiad[oa]s?|(?<!sin )distra(?:e|en|er|iga|igan)|desvi(?:a|ar|an)|"
    r"repetitiv[oa]s?|se aleja|sustituye|distante de|" + _COMPARA + r"|anteriores|"
    r"en lugar de|en vez de|puede contrastar|contrasta con|es tenue|instead of|is faint|"
    r"algo (?!de\b|más\b|que\b|así\b)" + _W + r"|un poco (?!el\b|la\b|los\b|las\b|de\b|más\b)" + _W + r"|"
    r"lacks?|lacking|not quite|not directly|not really|generic|far from|tangential|may not|might not|"
    r"(?:less|more) [a-z]+ than|with no (?:direct |real |clear )?(?:connection|link|relation)|"
    r"(?:does not|doesn't|do not|don't) (?:connect|focus|delve|invite|reflect|resonate|fit|align|capture|convey|"
    r"lift|raise|elevate|deepen|generate|match|relate|speak|go)|substitutes)\b", re.I)
_COJO = re.compile(r"\b(?:que|y|e|o|u|de|del|al|a|con|en|el|la|los|las|un|una|su|sus|para|por|como|muy|tan|"
                   r"the|an|of|and|or|to|with|for|in|its|their|which|that)$", re.I)
_PAUSA = re.compile(r"[.;:,](?=\s)")


def _mascara(s):
    """Lo citado se vuelve opaco para las reglas (misma longitud: las posiciones sirven en el original)."""
    return _CITA.sub(lambda m: m.group(0)[0] + "_" * (len(m.group(0)) - 2) + m.group(0)[-1], s)


def reserva(pie):
    """La primera reserva visible en el pie (fuera de comillas), o ""."""
    s = re.sub(r"\s+", " ", pie or "").strip()
    t = _mascara(s)
    m = _CORTE.search(t) or _SIN.search(t) or _RESERVA.search(t)
    return m.group(0).strip(" ,;:") if m else ""


def _cierra(s):
    s = s.rstrip(" ,;:—–-")
    if s and s[-1] not in ".!?…":
        s += "."
    return s


def _recorta(s, maximo):
    """Más de `maximo` caracteres: corta en la última pausa; si no hay, en el último espacio, con «…»."""
    if len(s) <= maximo:
        return s
    pausas = [m.start() for m in _PAUSA.finditer(s[:maximo])]
    if pausas and pausas[-1] >= maximo * 0.4:
        return _cierra(s[:pausas[-1]])
    corte = s[:maximo - 1].rsplit(" ", 1)[0].rstrip(" ,;:—–-")
    while _COJO.search(corte):
        corte = corte[:_COJO.search(corte).start()].rstrip(" ,;:—–-")
    return (corte + "…") if corte else ""


def limpiar(pie, respaldo="", maximo=MAXIMO):
    original = re.sub(r"\s+", " ", pie if isinstance(pie, str) else "").strip()
    if not original:
        return respaldo
    s = original
    m = _INCISO.search(_mascara(s))
    if m:
        s = s[:m.start()] + " " + s[m.start(1):m.end(1)]
    m = _CORTE.search(_mascara(s))
    if m:
        s = s[:m.start()]
    for m in reversed(list(_SIN.finditer(_mascara(s)))):
        s = s[:m.start()] + s[m.end():]
    if s != original:
        s = _cierra(re.sub(r"\s+", " ", s).strip())
    s = _recorta(s, maximo)
    if _RESERVA.search(_mascara(s)):
        return respaldo
    if s != original:   # lo que se cortó no puede quedar cojo («Una pieza que.») ni en un muñón
        cuerpo = s.rstrip(".!?…").strip()
        if len(cuerpo) < 12 or _COJO.search(cuerpo):
            return respaldo
    return s


def gemelo(pie_es, pie_en, rol=""):
    """🌐 C866: el pie en inglés que acompaña al español ya limpio. Si el español cayó al respaldo del rol, el inglés
    también; si no, el inglés del juez pasa por el mismo filtro (sin reserva, sin cortar palabras). "" si no hay."""
    if rol and pie_es and pie_es == POR_ROL.get(rol):
        return POR_ROL_EN.get(rol, "")
    if not pie_es:
        return ""
    return limpiar(pie_en, "", MAXIMO_EN)
