"""Cuando Claude retira un modelo (404), la petición sale con el más nuevo de su familia. Sin red. Uso: python3 -I ia/prueba_relevo.py"""
import http.server
import json
import os
import sys
import tempfile
import threading
import urllib.error

AQUI = os.path.dirname(os.path.abspath(__file__))
pide, E = [], {"vivos": [], "lista": None, "extra": None}


class Mentira(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def di(self, status, data):
        b = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        pide.append((self.path, None))
        self.di(200, {"data": E["lista"]}) if E["lista"] else self.di(500, {})

    def do_POST(self):
        j = json.loads(self.rfile.read(int(self.headers["content-length"])))
        pide.append((self.path, j))
        if E["extra"]:
            self.di(*E["extra"])
        elif j["model"] not in E["vivos"]:
            self.di(404, {"type": "error", "error": {"type": "not_found_error", "message": "model: " + j["model"]}})
        else:
            self.di(200, {"id": "m", "model": j["model"], "content": [{"type": "text", "text": "{\"ok\": true}"}], "stop_reason": "end_turn", "usage": {"input_tokens": 7, "output_tokens": 3}})


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Mentira)
threading.Thread(target=srv.serve_forever, daemon=True).start()
real = json.load(open(os.path.join(AQUI, "config.json"), encoding="utf-8"))
ruta = os.path.join(tempfile.mkdtemp(), "config.json")
json.dump(dict(real, claude=dict(real["claude"], url="http://127.0.0.1:%d/v1/messages" % srv.server_address[1], reintentos=0)), open(ruta, "w"))
os.environ.update(TRIGGUI_IA_CONFIG=ruta, ANTHROPIC_API_KEY="x", TRIGGUI_IA_PROVEEDOR="claude")
sys.path.insert(0, AQUI)
import ia as IA  # noqa: E402

MODELOS = [{"id": "claude-sonnet-6", "created_at": "2027-05-01"}, {"id": "claude-haiku-5-8", "created_at": "2027-02-01"}, {"id": "claude-haiku-6", "created_at": "2027-08-01"}, {"id": "claude-opus-6", "created_at": "2027-09-01"}]
MINI, GRANDE, RESPALDO = real["papeles"]["mini"]["claude"], real["papeles"]["grande"]["claude"], real["claude"]["respaldo"]
n = 0


def pon(vivos=(), lista=None, extra=None):
    pide.clear()
    IA._RELEVOS.clear()
    IA._CACHE.clear()
    E.update(vivos=list(vivos), lista=lista, extra=extra)


def pedido(modelo, **x):
    return dict({"model": modelo, "messages": [{"role": "system", "content": "sis"}, {"role": "user", "content": "hola"}]}, **x)


def modelos():
    return [j["model"] for u, j in pide if j]


def bien(nombre):
    global n
    n += 1
    print("  ✔ " + nombre)


pon(["claude-haiku-6"], MODELOS)
r = IA.chat(pedido("escritor", max_tokens=3000, response_format={"type": "json_schema", "json_schema": {"schema": {"type": "object", "properties": {"ok": {"type": "boolean"}}}}}))
a, b = [j for u, j in pide if j]
assert r["model"] == "claude-haiku-6" and modelos() == [MINI, "claude-haiku-6"]
assert "thinking" in a and "thinking" not in b and list(b["output_config"]) == ["format"] and b["max_tokens"] == 8192 and b["system"] == a["system"] and b["messages"] == a["messages"]
bien("sigue con el más nuevo de su familia, con lo mínimo que todos aceptan")
pide.clear()
IA.chat(pedido("escritor"))
assert modelos() == ["claude-haiku-6"] and len(pide) == 1
bien("después de la primera ya no pregunta: va directo al relevo")
pon(["claude-sonnet-6"], [m for m in MODELOS if "haiku" not in m["id"]])
IA.chat(pedido("mini"))
assert modelos() == [MINI, "claude-sonnet-6"]
pon([RESPALDO])
IA.chat(pedido("grande"))
assert modelos() == [GRANDE, RESPALDO]
bien("si no queda nadie de su familia, un Sonnet; y si la lista no contesta, el de respaldo")
for lista, extra, codigo, veces in [([{"id": "claude-haiku-6"}], None, 404, 2), (MODELOS, (400, {"error": {"type": "invalid_request_error", "message": "model: no"}}), 400, 1), (MODELOS, (404, {"error": {"type": "not_found_error", "message": "Not found"}}), 404, 1)]:
    pon([], lista, extra)
    try:
        IA.chat(pedido("mini"))
        raise SystemExit("no falló")
    except urllib.error.HTTPError as e:
        assert e.code == codigo and len(modelos()) == veces, (e.code, modelos())
        assert b"error" in e.read()   # quien llama todavía puede leer qué pasó
bien("si no hay relevo, o el error es otro, sale tal cual y se puede leer")
pon([MINI, GRANDE], MODELOS)
for m in ("mini", "grande", "escritor"):
    pide.clear()
    IA.chat(pedido(m))
    assert len(pide) == 1 and pide[0][1] == IA.a_claude(pedido(m))[0]
bien("mientras el modelo existe, la petición es la misma de siempre")
print("relevo (Python): %d de 5" % n)
sys.exit(0 if n == 5 else 1)
