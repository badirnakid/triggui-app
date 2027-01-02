#!/usr/bin/env python3
# La mesa del iPhone: le pregunta cosas a la página que está adentro de la app de prueba, y les dice a los dedos (Maestro) a dónde ir y cuándo seguir.
# La app de prueba pide su orden en /orden y contesta en /dice (App.js, PRUEBA). Los pasos, en los iphone-*.yaml, piden lo demás por http. Lo prende iphone.sh.
import http.server, itertools, json, os, subprocess, sys, threading, time, urllib.parse
S = sys.argv[1]; P = 'com.triggui.app'; COND = threading.Condition(); ORDENES, DICHO, N, turno = [], {}, itertools.count(1), [0]
aparato = lambda: open(S + '/cual').read().strip()
corre = lambda *a, **k: subprocess.run(a, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=k.get('timeout', 60)).stdout.strip()
def di(x): print(x, flush=True)
def dime(js, tope=10):
    """Lo que vale esa cuenta adentro de la página. Si la app no contesta (se está abriendo), se le pregunta otra vez."""
    fin = time.time() + tope
    while time.time() < fin:
        i = next(N)
        with COND:
            ORDENES[:] = [{'id': i, 'js': js}]; COND.notify_all(); hasta = min(fin, time.time() + 4)
            while i not in DICHO and time.time() < hasta: COND.wait(max(.05, hasta - time.time()))
            if i in DICHO: return DICHO.pop(i)
    return None
def espera(js, ms):
    fin = time.time() + ms / 1000; v = None
    while time.time() < fin:
        v = dime(js, min(10, max(1, fin - time.time())))
        if v and not str(v).startswith('ERROR'): return v
        time.sleep(.35)
    return v
EST = "(function () { var e = window.TrigguiLibro && TrigguiLibro.estado(); return e ? { vista: e.vista, hoja: e.hoja, de: e.de, fin: e.libros[0] && e.libros[0].fin } : { url: location.href }; })()"
CENTRO = "(function () { var e = [].slice.call(document.querySelectorAll(%s)).filter(function (x) { var r = x.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.top < innerHeight && r.bottom > 0 && getComputedStyle(x).visibility !== 'hidden' && !x.closest('[inert]'); })[0]; if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2), (e.textContent || '').trim().slice(0, 60)]; })()"
QUIETA = "(function () { var r = document.querySelector('.lt-rollo'); if (!r || !r.clientHeight) return true; var y = r.scrollTop / r.clientHeight, a = window.__y === r.scrollTop; window.__y = r.scrollTop; return a && Math.abs(y - Math.round(y)) < .004; })()"
MAL = [0, 0]
def ve(ok, q, dato=''):
    MAL[0] += 1; MAL[1] += 0 if ok else 1; di(('✔ ' if ok else '✘ ') + q + (' · ' + (dato if isinstance(dato, str) else json.dumps(dato, ensure_ascii=False))[:500] if dato != '' else ''))
ultima = {'hoja': None, 'veces': 0}
def red(si):
    if si: corre('sudo', 'sed', '-i', '', '/app.triggui.com/d', '/etc/hosts')
    else: corre('bash', '-c', 'grep -q app.triggui.com /etc/hosts || echo "127.0.0.1 app.triggui.com" | sudo tee -a /etc/hosts >/dev/null')
    corre('sudo', 'dscacheutil', '-flushcache'); corre('sudo', 'killall', '-HUP', 'mDNSResponder'); time.sleep(2.5)
def se_lee(f):
    """¿Se lee la hora en esta foto? Arriba a la izquierda tiene que haber letra que contraste con su fondo, 3 a 1 cuando menos."""
    try: from PIL import Image
    except ImportError: return None
    im = Image.open(f).convert('RGB'); w, h = im.size; lin = lambda c: c / 3294.6 if c <= 10 else ((c / 255 + .055) / 1.055) ** 2.4; luz = lambda p: .2126 * lin(p[0]) + .7152 * lin(p[1]) + .0722 * lin(p[2])
    x0, y0, x1, y1 = (.10, .012, .30, .062) if h / w > 2 else (.42, .004, .58, .028) if h / w > 1.6 else (.008, .004, .10, .022)      # con isla, a la izquierda; el iPhone SE, en medio; el iPad, en la esquina
    c = im.crop((int(w * x0), int(h * y0), int(w * x1), int(h * y1))); l = sorted(luz(p) for p in (c.get_flattened_data() if hasattr(c, 'get_flattened_data') else c.getdata())); fondo = l[len(l) // 2]; return sum((max(v, fondo) + .05) / (min(v, fondo) + .05) >= 3 for v in l) / len(l) > .012
class M(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def manda(self, x):
        b = json.dumps(x, ensure_ascii=False).encode(); self.send_response(200); self.send_header('content-type', 'application/json; charset=utf-8'); self.send_header('content-length', str(len(b)))
        try: self.end_headers(); self.wfile.write(b)
        except OSError: self.close_connection = True                                  # la app se cerró mientras preguntaba
    def do_POST(self):
        x = json.loads(self.rfile.read(int(self.headers.get('content-length') or 0)) or '{}')
        with COND: DICHO[x.get('id')] = x.get('v'); COND.notify_all()
        self.manda({})
    def do_GET(self):
        u = urllib.parse.urlparse(self.path); q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}; ruta = u.path
        try:
            if ruta == '/orden':                                                      # la app: ¿qué me preguntan? Espera aquí hasta ocho segundos; si la app pregunta otra vez, la de antes se suelta
                with COND:
                    turno[0] += 1; mio = turno[0]; COND.notify_all(); fin = time.time() + 8
                    while not ORDENES and turno[0] == mio and time.time() < fin: COND.wait(max(.05, fin - time.time()))
                    o = ORDENES.pop(0) if ORDENES and turno[0] == mio else {}
                return self.manda(o)
            if ruta == '/dime': return self.manda({'v': dime(q['js'], float(q.get('s', 10)))})
            if ruta == '/ve':
                v = espera(q['js'], int(q.get('ms', 15000))); ok = bool(v) and not str(v).startswith('ERROR'); ve(ok, q['q'], dime(EST, 6) if not ok or v is True else v); return self.manda({'v': ok})
            if ruta == '/centro':
                v = espera(CENTRO % json.dumps(q['q']), int(q.get('ms', 12000)))
                if not isinstance(v, list): ve(False, 'no se encontró ' + q['q'], dime(EST, 6)); v = [2, 2, '']
                return self.manda({'x': v[0], 'y': v[1], 't': v[2]})
            if ruta == '/cerrado': v = espera("window.TrigguiLibro && TrigguiLibro.estado().hoja >= 0", int(q.get('ms', 9000))); return self.manda({'v': v is not True})
            if ruta == '/sigue':                                                      # ¿falta alguna página? Espera a que la hoja se acomode
                espera(QUIETA, 6000); e = dime(EST, 8) or {}; h, f = e.get('hoja'), e.get('fin'); ultima['veces'] = ultima['veces'] + 1 if h == ultima['hoja'] else 0; ultima['hoja'] = h
                if ultima['veces']: di('  (se fue un dedo en la %s)' % h)
                sigue = isinstance(h, int) and isinstance(f, int) and h < f and ultima['veces'] < 6
                if not sigue: ve(h == f, 'pasó sus páginas hasta la portada', e); ultima.update(hoja=None, veces=0)
                return self.manda({'v': sigue})
            if ruta == '/foto':
                f = f"{S}/{q['n']}.png"                                         # el simulador a veces se queda pensando: la foto se pide otra vez
                for k in range(4):
                    try: corre('xcrun', 'simctl', 'io', aparato(), 'screenshot', '--type=png', f, timeout=25); break
                    except subprocess.TimeoutExpired: di('  (la foto %s no salió a la primera)' % q['n'])
                else: di('  (la foto %s no salió en cuatro intentos: el simulador)' % q['n'])
                try: v = se_lee(f) if os.path.exists(f) else None
                except Exception: v = None                                             # una foto a medias no dice nada
                if v is False and q['n'] not in ('i4a-aviso', 'i4c-la-lista-de-avisos', 'i4d-otro-aviso', 'i4e-la-lista-de-avisos', 'i11a-el-icono', 'i11d-la-busqueda') and not q['n'].startswith('i12'): ve(False, 'la hora se lee en ' + q['n'])
                return self.manda({'hora': v})
            if ruta == '/red': red(q['v'] == 'si'); di('── ' + ('con' if q['v'] == 'si' else 'sin') + ' internet'); return self.manda({})
            if ruta == '/letra': corre('xcrun', 'simctl', 'ui', aparato(), 'content_size', q['v']); return self.manda({})
            if ruta == '/cierra': corre('xcrun', 'simctl', 'terminate', aparato(), P); time.sleep(1.2); return self.manda({})
            if ruta == '/abre':
                for k in range(6):
                    try: r = corre('xcrun', 'simctl', 'launch', aparato(), P, timeout=120)
                    except subprocess.TimeoutExpired: r = 'el simulador no contestó en dos minutos'
                    if r.startswith(P): break
                    di('  (no abrió a la primera: ' + r[:160].replace('\n', ' ') + ')'); time.sleep(5)
                return self.manda({})
            if ruta == '/aviso':
                open(S + '/aviso.apns', 'w').write(json.dumps({'Simulator Target Bundle': P, 'aps': {'alert': {'title': 'Te abrí un libro.', 'body': 'De niño, un tenista tenía que barrer la cancha después de entrenar.'}, 'interruption-level': 'active'}, 'body': {'u': 'https://app.triggui.com/?libro=%s&hoja=1&de=aviso&lang=es' % q.get('l', 'rafa')}}, ensure_ascii=False)); di(corre('xcrun', 'simctl', 'push', aparato(), P, S + '/aviso.apns')); return self.manda({})
            if ruta == '/espera': time.sleep(float(q['s'])); return self.manda({})
            if ruta == '/di': di(q['q']); return self.manda({})
            if ruta == '/cuenta': return self.manda({'n': MAL[0], 'mal': MAL[1]})
        except Exception as e: di('✘ la mesa: %s en %s' % (repr(e)[:200], ruta)); MAL[1] += 1; return self.manda({'error': repr(e)})
        self.manda({'error': 'no sé'})
http.server.ThreadingHTTPServer.daemon_threads = True; http.server.ThreadingHTTPServer(('127.0.0.1', 8123), M).serve_forever()
