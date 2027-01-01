#!/usr/bin/env python3
# Los pasos del iPhone, escritos para Maestro: cada uno le pregunta a la mesa (iphone.py) cómo está la página y a dónde tocar. python3 iphone-pasos.py <carpeta> deja uno.yaml, dos.yaml y pantalla-<aparato>.yaml.
import json, os, sys
from urllib.parse import quote
MESA = 'http://127.0.0.1:8123/'
def url(ruta, **q): return MESA + ruta + ('?' + '&'.join(k + '=' + quote(str(v), safe='') for k, v in q.items()) if q else '')
def pide(ruta, **q): return ["- evalScript: ${http.get('%s')}" % url(ruta, **q)]
def toma(v, ruta, **q): return ["- evalScript: ${output.%s = json(http.get('%s').body)}" % (v, url(ruta, **q))]
def ve(q, js, ms=15000): return pide('ve', ms=ms, q=q, js=js)
def foto(n): return pide('foto', n=n)
def espera(s): return pide('espera', s=s)
def di(q): return pide('di', q=q)
def punto(x, y): return ['- tapOn:', '    point: "%s,%s"' % (x, y)]
def toca(sel): return toma('p', 'centro', q=sel) + punto('${output.p.x}', '${output.p.y}')
def jala(a, b, ms): return ['- swipe:', '    start: "%s"' % a, '    end: "%s"' % b, '    duration: %d' % ms]
def texto(t, opcional=False): return ['- tapOn:', '    text: %s' % json.dumps(t, ensure_ascii=False)] + (['    optional: true'] if opcional else [])
def sale(t, ms, opcional=False): return ['- extendedWaitUntil:', '    visible: %s' % json.dumps(t, ensure_ascii=False), '    timeout: %d' % ms] + (['    optional: true'] if opcional else [])
def liga(u): return ['- openLink: %s' % json.dumps(u)] + texto('Abrir|Open', True)
def dentro(l): return ['      ' + x for x in l]
def abre_el_libro(): return jala('38%, 64%', '62%, 64%', 900) + ve('se abrió', 'TrigguiLibro.estado().hoja >= 0', 12000)
def pasa(): return toma('s', 'sigue') + ['- repeat:', '    times: 14', '    while:', '      true: ${output.s.v}', '    commands:'] + dentro(jala('50%, 82%', '50%, 18%', 240) + toma('s', 'sigue'))
VISTA = lambda v: "window.TrigguiLibro && TrigguiLibro.estado().vista === '%s'" % v
PREGUNTA = "!!document.querySelector('#barraBloques button') && document.getElementById('barraMagicaOverlay').classList.contains('visible')"
SUYA = "localStorage.setItem('triggui_bienvenida', 'si') || true"
uno = (di('## La primera vez') + ve('la bienvenida salió', VISTA('mesa'), 90000) + ve('sabe que vive en la 1.1', "window.__trigguiApp && window.__trigguiApp.v === '1.1.0' && window.__trigguiApp") + ve('de orilla a orilla', "Math.abs(innerHeight - screen.height) < 2 && [innerWidth, innerHeight, screen.width, screen.height]")
  + di('## Abrir el libro con el dedo y pasar sus páginas') + abre_el_libro() + espera(1.5) + foto('i2a-primera-pagina') + pasa() + espera(1.5) + foto('i2b-portada')
  + di('## La portada: guardarlo y cerrarlo') + toca('.lt-arriba .lt-me') + espera(.5) + foto('i2c-guardado') + espera(4) + toca('.lt-arriba [data-h=cerrar]') + ve('tu librero', VISTA('librero'), 12000) + espera(1.5) + foto('i2d-librero') + ve('dice lo del lunes', "/lunes/.test(document.querySelector('[data-q=cuantos]').textContent) && document.querySelector('[data-q=cuantos]').textContent + ' | ' + document.querySelector('[data-q=espiral]').textContent")
  + ve('si nadie toca, baja la luz', "document.documentElement.classList.contains('lt-sin-luz')", 25000) + espera(4.2) + foto('i2e-baja-la-luz') + punto('50%', '97%') + ve('y un toque la sube', "!document.documentElement.classList.contains('lt-sin-luz')", 6000)
  + di('## «Que me llegue»: el teléfono pregunta') + toca('[data-q=espiral]') + sale('Permitir|Allow', 25000) + foto('i3a-pregunta-del-telefono') + texto('Permitir|Allow') + ve('la página lo sabe', "localStorage.getItem('triggui_avisos') === 'si' && document.querySelector('[data-q=cuantos]').textContent + ' | ' + document.querySelector('[data-q=espiral]').textContent", 20000) + foto('i3b-listo')
  + di('## Un aviso abre su libro') + espera(3) + pide('cierra') + pide('aviso') + espera(1.5) + foto('i4a-aviso') + texto('.*Te abrí un libro.*', True) + toma('l', 'dime', s=20, js='location.search')
  + ['- runFlow:', '    when:', '      true: ${!output.l.v}', '    commands:'] + dentro(jala('30%, 1%', '30%, 75%', 700) + foto('i4c-la-lista-de-avisos') + texto('.*Te abrí un libro.*', True)) + ve('se tocó el aviso y abrió su libro', "/libro=rafa/.test(location.search) && TrigguiLibro.estado().vista === 'hojas' && location.search", 40000) + espera(2.5) + foto('i4b-su-libro'))
dos = (di('## La primera vez, sin internet') + pide('red', v='no') + pide('abre') + sale('Intentar otra vez|Try again', 60000) + espera(1) + foto('i6a-primera-vez-sin-internet') + espera(12) + foto('i6a2-doce-segundos-despues') + pide('red', v='si') + texto('Intentar otra vez|Try again') + ve('«Intentar otra vez» la abre', VISTA('mesa'), 60000) + espera(2) + foto('i6b-otra-vez')
  + di('## Sin internet, después de haberla abierto') + ve('ya se guardó sola', 'navigator.serviceWorker && navigator.serviceWorker.getRegistration().then(function (r) { return !!(r && r.active); })', 90000) + ve('ya no es la primera vez', SUYA) + espera(6) + pide('cierra') + pide('red', v='no') + pide('abre') + ve('abrió sin internet', PREGUNTA + " || " + VISTA('mesa'), 60000) + espera(2) + foto('i5a-sin-internet') + toca('#barraBloques button') + ve('y abre un libro', VISTA('mesa'), 20000) + espera(3) + foto('i5b-un-libro-sin-internet') + pide('red', v='si')
  + di('## Kids') + liga('triggui://kids/?lang=es') + ve('la pregunta de Kids', "location.pathname === '/kids/' && " + PREGUNTA, 40000) + espera(3) + foto('i7a-kids-pregunta') + toca('#barraBloques button') + ve('el libro cerrado', VISTA('mesa'), 20000) + espera(3) + foto('i7b-kids-cerrado') + abre_el_libro() + espera(1.5) + foto('i7c-kids-pagina') + pasa() + espera(1.5) + foto('i7d-kids-portada')
  + di('## Una librería, y regresar') + liga('triggui://?libro=grit&hoja=1&de=sitio&lang=es') + ve('una liga abre su libro', "/libro=grit/.test(location.search) && TrigguiLibro.estado().vista === 'hojas'", 40000) + pasa() + espera(1.5) + toca('.lt-arriba .lt-quiero') + espera(9) + foto('i8a-libreria') + texto('Cerrar|Listo|Done|Close|OK', True) + espera(2) + ve('al regresar, Triggui sigue donde estaba', VISTA('pagina'), 12000) + foto('i8b-de-regreso') + liga('triggui://?libro=rafa&hoja=1&de=aviso&lang=es') + ve('y una liga, ya de regreso, abre su libro', "/libro=rafa/.test(location.search) && location.search", 30000)
  + di('## Escribirlo con sus palabras') + liga('triggui://?lang=es&otra=1') + ve('la pregunta', "location.pathname === '/' && " + PREGUNTA, 40000) + espera(2) + toca('#barraPuerta') + espera(3) + foto('i9a-el-teclado') + ve('el teclado no tapa lo que se escribe', "(function () { var r = document.getElementById('barraInput').getBoundingClientRect(), v = window.visualViewport; return r.height > 1 && r.bottom <= v.offsetTop + v.height + 1 && [Math.round(r.top), Math.round(r.bottom), Math.round(v.offsetTop), Math.round(v.height), innerHeight]; })()", 6000) + ['- inputText: "tengo mucho trabajo"'] + foto('i9b-escrito') + ['- pressKey: Enter'] + ve('y sale un libro', VISTA('mesa'), 25000) + espera(2.5) + foto('i9c-su-libro')
  + di('## Con la letra del teléfono muy grande') + pide('cierra') + pide('letra', v='accessibility-extra-large') + pide('abre') + ve('abre', PREGUNTA + " || " + VISTA('mesa'), 60000) + espera(3) + foto('i10-letra-grande') + pide('letra', v='medium'))
def pantalla(n): return (di('## ' + n) + ve('la bienvenida salió', VISTA('mesa'), 90000) + ve('de orilla a orilla', "Math.abs(innerHeight - screen.height) < 2 && [innerWidth, innerHeight, screen.width, screen.height]") + espera(2) + foto(f'p-{n}-1-bienvenida') + abre_el_libro() + espera(1.5) + foto(f'p-{n}-2-pagina') + pasa() + espera(1.5) + foto(f'p-{n}-3-portada')
  + toca('.lt-arriba [data-h=cerrar]') + ve('tu librero', VISTA('librero'), 12000) + espera(1.5) + foto(f'p-{n}-4-librero') + liga('triggui://?lang=es&otra=1') + ve('la pregunta', PREGUNTA, 40000) + espera(2.5) + foto(f'p-{n}-5-pregunta') + toca('#barraPuerta') + espera(3) + foto(f'p-{n}-6-teclado'))
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n, l in {'uno': uno, 'dos': dos, **{'pantalla-' + n: pantalla(n) for n in ('chico', 'grande', 'ipad')}}.items(): open(f'{sys.argv[1]}/{n}.yaml', 'w', encoding='utf-8').write('appId: com.triggui.app\n---\n' + '\n'.join(l) + '\n')
