#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════════════════════
# paginas_medios.py — las dos páginas de medios de una edición, con la identidad de la hélice
#   /t/<slug>/pieza/   → la melodía (30 s): vinilo grande con aro de progreso, justificación, badge Apple
#   /t/<slug>/video/   → el video, dentro de Triggui: fachada con ▶, al tocar se inyecta el reproductor
# El estilo es el de la casa (C1142, 1 de enero de 2027; scripts/casa/letra.css): blanco y negro, y el color lo pone el libro, en la luz de atrás y en el aro de la melodía. Tres letras: Fraunces el título
# (en Kids, Fredoka), Plus Jakarta Sans lo que se lee y se toca, Playfair lo que dice el libro. Sin emojis, sin letreros en mayúsculas y con un solo botón lleno. Las letras salen de /letra/: nada se le pide a Google.
# Reglas: bilingüe en runtime (triggui_lang / navigator), ?w=s|c → utm antes de GA, primer toque = play, sin autoplay fingido.
# ═══════════════════════════════════════════════════════════════════════════════
import colorsys, html, json, re
from pathlib import Path
from nombres_enteros import ARTISTA, CANCION, VIDEO, entero   # un nombre cortado a media palabra no se enseña

LOGO = "/trigguiletrasblanco2.png"
GA = "G-CLK554FCNM"

def _E(v): return html.escape(str(v or ""), quote=True)
def _J(v): return json.dumps(v if v is not None else "", ensure_ascii=False)

def _expansor(slug):
    return ("<script>(function(){try{var q=new URLSearchParams(location.search),w=q.get('w');if(!w||q.get('utm_source'))return;"
            "var med={s:'sala',c:'compartir',e:'lunes'}[w];if(!med)return;q.delete('w');q.set('utm_source',w==='e'?'email':'whatsapp');q.set('utm_medium',med);"
            "q.set('utm_campaign'," + _J(slug) + ");history.replaceState(null,'',location.pathname+'?'+q.toString()+location.hash);}catch(e){}})();</script>")

def _ga():
    return (f'<script async src="https://www.googletagmanager.com/gtag/js?id={GA}"></script>'
            "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());"
            f"gtag('config','{GA}');</script>")

def legible(hexa, fondo="#0B0F1A", minimo=4.5):
    """El color del libro, aclarado hasta que se lea sobre el fondo oscuro de estas páginas (contraste de 4.5). Un azul noche
    (#1D2F63) no se leía en «Ver la edición», ni se veía el aro de la melodía (22 de diciembre de 2026)."""
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", str(hexa or "")):
        return hexa
    rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    def lum(h):
        r, g, b = (x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in rgb(h))
        return .2126 * r + .7152 * g + .0722 * b
    contraste = lambda h: (lum(h) + .05) / (lum(fondo) + .05)
    h, l, s = colorsys.rgb_to_hls(*rgb(hexa))
    while contraste(hexa) < minimo and l < 1:
        l = min(1, l + .01)
        hexa = "#%02X%02X%02X" % tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, l, s))
    return hexa

def _libro(kids):
    return "cuento" if kids else "libro"

def _minutos(dur):
    n = max(1, int(dur / 60 + .5))   # la misma cuenta que pintaV
    return f"{n} minuto" + ("s" if n > 1 else "")

def _base_css(acc, kids=False):
    acc = legible(acc)
    cara = lambda n, p, a: f"@font-face{{font-family:'{n}';font-weight:{p};font-display:swap;src:url(/letra/{a}.woff2) format('woff2')}}"
    titular = "'Fredoka','Plus Jakarta Sans',sans-serif" if kids else "'Fraunces',Georgia,serif"
    return f"""
{cara("Plus Jakarta Sans", "200 800", "jakarta")}{cara("Fredoka", "300 700", "fredoka") if kids else cara("Fraunces", "100 900", "fraunces")}{cara("Playfair Display", "400 900", "playfair")}
:root{{--bg:#0B0F1A;--ink:#F5F0E8;--faint:rgba(245,240,232,.68);--line:rgba(245,240,232,.16);--acc:{_E(acc)};--casa:'Plus Jakarta Sans',system-ui,sans-serif;--titular:{titular};--libro:'Playfair Display',Georgia,serif}}
*{{box-sizing:border-box}}html,body{{margin:0;min-height:100%;background:var(--bg)}}
body{{position:relative;isolation:isolate;font-family:var(--casa);color:var(--ink);-webkit-font-smoothing:antialiased;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;padding:calc(18px + env(safe-area-inset-top)) 22px calc(26px + env(safe-area-inset-bottom));overflow-x:hidden}}
body::before{{content:"";position:absolute;inset:0 0 auto;height:min(760px,100%);z-index:-1;pointer-events:none;opacity:.34;background:radial-gradient(70% 62% at 50% 26%,var(--acc),transparent 72%)}}
.hud{{display:flex;justify-content:center;margin-bottom:10px}}.hud img{{height:22px;width:auto;display:block}}
main{{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12px 0 6px;cursor:pointer;-webkit-tap-highlight-color:transparent}}
.kick{{margin:16px 0 0;font:500 15px/1.4 var(--casa);color:var(--faint)}}.kick.acc{{color:var(--ink)}}
.tit{{max-width:17em;margin:18px 0 6px;font:500 26px/1.18 var(--titular);letter-spacing:-.018em;color:var(--ink);text-wrap:balance}}
.sub{{max-width:30em;margin:0;font:500 15px/1.4 var(--casa);color:var(--faint);text-wrap:balance}}
.hint{{min-height:20px;margin-top:8px;font:500 15px/1.35 var(--casa);color:var(--ink)}}
.hoja{{width:100%;max-width:440px;margin:14px auto 0}}
.porque{{display:block;font:500 14px/1.4 var(--casa);color:var(--faint)}}
.hoja p{{margin:5px auto 24px;max-width:19em;font:500 21px/1.32 var(--libro);letter-spacing:-.01em;color:var(--ink);text-wrap:balance}}
.acts{{display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap}}
.pill{{flex:1 1 150px;display:flex;align-items:center;justify-content:center;min-height:50px;padding:12px 20px;border-radius:999px;background:#fff;color:#0b0b0d;font:600 15.5px/1.2 var(--casa);text-align:center;text-decoration:none;transition:transform .2s cubic-bezier(.22,1,.36,1)}}
.pill.g{{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}}
.pill:active{{transform:scale(.98)}}a:focus-visible,.vin:focus-visible,button:focus-visible{{outline:3px solid #fff;outline-offset:4px}}
.badge{{flex:0 0 auto;margin:6px auto 0}}.badge img{{height:42px;width:auto;display:block}}
.foot{{margin-top:22px;font:500 14px/1.4 var(--casa);color:var(--faint);text-align:center;text-wrap:balance}}
.dots{{display:flex;justify-content:center;margin-top:14px}}.dots button{{display:grid;place-items:center;width:24px;height:24px;border:0;padding:0;background:none;cursor:pointer}}.dots button::before{{content:"";width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.28);transition:background .2s}}.dots button.on::before{{background:#fff}}
"""

# ─────────────────────────────── 🎧 PIEZA ───────────────────────────────
def escribir_pieza(libro, out_dir, slug, base_url):
    """Escribe /pieza/ (candidata 0, con rotación) y /pieza/1/, /pieza/2/ (candidata fija) con su OG cada una. True si escribió."""
    m = (libro.get("_musica") or {}).get("candidatos") or []
    cands = [{**x, "cancion": entero(x.get("cancion"), CANCION), "artista": entero(x.get("artista"), ARTISTA)} for x in m if x.get("preview")][:3]
    if not cands:
        return False
    ok = False
    for i in range(len(cands)):
        ok = _escribir_pieza_i(libro, out_dir, slug, base_url, cands, i) or ok
    return ok

def _escribir_pieza_i(libro, out_dir, slug, base_url, cands, i):
    c = cands[i]
    sufijo = "" if i == 0 else f"{i}/"          # ruta relativa dentro de /pieza/
    og_nombre = "pieza_og.jpg" if i == 0 else f"pieza_og_{i}.jpg"
    CANDS = [{"cancion": x.get("cancion", ""), "artista": x.get("artista", ""), "pie": x.get("pie", ""), "pie_en": x.get("pie_en", ""), "preview": x.get("preview", ""),
              "art": (x.get("art") or "").replace("100x100bb", "600x600bb"), "link": x.get("link", "")} for x in cands]
    kids = "kids" in str(out_dir)
    ruta = f"{base_url}/kids/t/{slug}" if kids else f"{base_url}/t/{slug}"
    col = libro.get("colores") or []
    acc = col[0] if col else "#E8A838"
    titulo = libro.get("titulo", ""); tit_en = libro.get("titulo_en") or titulo
    numero = libro.get("_edicion_numero")
    cancion = c.get("cancion", ""); artista = c.get("artista", ""); pie = c.get("pie", "")
    art = (c.get("art") or "").replace("100x100bb", "600x600bb")
    hay_video = bool(not kids and ((libro.get("_video") or {}).get("candidatos") or []))
    propia = f"{ruta}/pieza/{sufijo}"
    page = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
{_expansor(slug)}
{_ga()}
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{_E(cancion)}, de {_E(artista)} · Triggui</title>
<meta name="description" content="{_E(pie)}">
<link rel="canonical" href="{propia}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Triggui">
<meta property="og:title" content="{_E(cancion)}, de {_E(artista)}">
<meta property="og:description" content="{_E(pie)}">
<meta property="og:image" content="{ruta}/{og_nombre}">
<meta property="og:image:secure_url" content="{ruta}/{og_nombre}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:url" content="{propia}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B0F1A">
<link rel="icon" href="{base_url}/favicon.ico">
<style>{_base_css(acc, kids)}
.vin{{position:relative;width:min(250px,64vw);height:min(250px,64vw);border-radius:50%;margin:10px auto 0;cursor:pointer;-webkit-tap-highlight-color:transparent}}
.aro{{position:absolute;inset:-9px;border-radius:50%;background:conic-gradient(#fff var(--vh-p,0%),rgba(255,255,255,.16) 0);-webkit-mask:radial-gradient(farthest-side,#0000 calc(100% - 3px),#000 calc(100% - 2.5px));mask:radial-gradient(farthest-side,#0000 calc(100% - 3px),#000 calc(100% - 2.5px))}}
.art{{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover;box-shadow:0 26px 70px rgba(0,0,0,.6);animation:giro 16s linear infinite;animation-play-state:paused}}
.tocando .art{{animation-play-state:running}}
@keyframes giro{{to{{transform:rotate(360deg)}}}}
.cometa{{position:absolute;left:50%;top:50%;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;background:#fff;transform:rotate(var(--ang,0deg)) translateY(calc(min(250px,64vw) / -2 - 4px));opacity:0;transition:opacity .3s}}
.tocando .cometa{{opacity:1}}
.nuc{{position:absolute;left:50%;top:50%;width:68px;height:68px;margin:-34px 0 0 -34px;border-radius:50%;background:#fff;color:#0b0b0d;display:grid;place-items:center;pointer-events:none;box-shadow:0 10px 28px rgba(0,0,0,.42);animation:latido 3.2s ease-in-out .9s infinite}}
@keyframes latido{{0%,100%{{transform:scale(1)}}50%{{transform:scale(1.06)}}}}
.tocando .nuc{{animation:none}}
.nuc svg{{width:32px;height:32px;fill:currentColor}}.nuc .ir{{transform:translateX(2px)}}.nuc .pausa{{display:none}}
.tocando .nuc .pausa{{display:block}}.tocando .nuc .ir{{display:none}}
.nada .art{{filter:grayscale(.4) brightness(.8)}}
@media(prefers-reduced-motion:reduce){{.art,.nuc{{animation:none}}}}
</style>
</head>
<body>
<div class="hud"><img src="{LOGO}" alt="Triggui"></div>
<main id="card">
  <div class="vin" id="vin" role="button" tabindex="0" aria-label="Oírla">
    <div class="aro" id="aro"></div>
    {"<img class='art' id='art' src='" + _E(art) + "' alt=''>" if art else "<div class='art' style='background:#151b2c'></div>"}
    <div class="cometa" id="cometa"></div>
    <div class="nuc"><svg class="ir" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="pausa" viewBox="0 0 24 24"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.6z"/></svg></div>
  </div>
  <div class="dots" id="dots" aria-label="Otras melodías de este libro"></div>
  <p class="kick" id="kicker">Toca para oírla. Son treinta segundos.</p>
  <h1 class="tit">{_E(cancion)}</h1>
  <p class="sub">{_E(artista)}</p>
  <div class="hint" id="hint"></div>
  <div class="hoja">
    <span class="porque" id="porque">Por qué esta melodía</span>
    <p id="pie">{_E(pie)}</p>
    <div class="acts">
      <a class="pill" id="abrir" href="{ruta}/?w=s">Abrir el {_libro(kids)}</a>
      {"<a class='pill g' id='video' href='" + ruta + "/video/?w=s'>Su video</a>" if hay_video else ""}
      <a class="badge" id="badge" href="{_E(c.get('link', ''))}" target="_blank" rel="noopener noreferrer" aria-label="Apple Music"><img id="badgeImg" src="https://tools.applemediaservices.com/api/badges/listen-on-apple-music/badge/es-mx" alt="Apple Music"></a>
    </div>
  </div>
  <div class="foot" id="footLibro">{_E(titulo)}</div>
</main>
<script>
(function(){{
  var en=(function(){{try{{var v=JSON.parse(localStorage.getItem('triggui_lang')||'null');if(v==='en'||v==='es')return v==='en';}}catch(e){{}}return !/bot[/]|crawl|spider|inspectiontool|googleother|slurp/i.test(navigator.userAgent)&&(function(n){{var l=n.languages&&n.languages.length?n.languages:[n.language||'es'],i,m;if(/^(es|pt|ca|gl|eu|gn|qu|ay)(?![a-z])/i.test(l[0]))return 'es';for(i=0;i<l.length;i++)if((m=/^(es|en)(?![a-z])/i.exec(l[i])))return m[1].toLowerCase();return 'en';}})(navigator)==='en';}})();
  var T=en?{{k:'Tap to listen. It lasts thirty seconds.',s:'Playing',c:'Loading…',p:'Paused',a:'Again? Tap the vinyl.',e:'This melody is not available right now.',pq:'Why this melody',v:{_J("Open the " + ("story" if kids else "book"))},vd:'Its video'}}:{{k:'Toca para oírla. Son treinta segundos.',s:'Sonando',c:'Cargando…',p:'En pausa',a:'¿Otra vez? Toca el vinilo.',e:'Esta melodía no está disponible ahora.',pq:'Por qué esta melodía',v:{_J("Abrir el " + _libro(kids))},vd:'Su video'}};
  /* 🔁 rotación: cada visita trae la siguiente melodía curada de la edición (3), y los puntos permiten cambiarla a mano */
  var FIJA={_J(i)},C={_J(CANDS)},idx=FIJA;try{{var qm=parseInt(new URLSearchParams(location.search).get('m')||'',10);var kk='tg_rot_p_'+{_J(slug)};if(!isNaN(qm)&&qm>=0&&qm<C.length){{idx=qm;}}else if(FIJA>0){{idx=FIJA;}}else{{var v=parseInt(localStorage.getItem(kk)||'-1',10);idx=((isNaN(v)?-1:v)+1)%C.length;}}localStorage.setItem(kk,String(idx));}}catch(e){{idx=FIJA;}}
  var $=function(i){{return document.getElementById(i);}};
  if(en){{document.documentElement.lang='en';$('kicker').textContent=T.k;$('porque').textContent=T.pq;$('abrir').textContent=T.v;$('abrir').href={_J(ruta + "/en/?w=s")};if($('video')){{$('video').textContent=T.vd;}}$('badgeImg').src='https://tools.applemediaservices.com/api/badges/listen-on-apple-music/badge/en-us';$('footLibro').textContent={_J(tit_en)};}}
  var cur=C[idx]||C[0];
  function pintaCand(){{var art=$('art');if(art&&cur.art)art.src=cur.art;document.querySelector('.tit').textContent=cur.cancion;document.querySelector('.sub').textContent=cur.artista;$('pie').textContent=(en&&cur.pie_en)?cur.pie_en:(cur.pie||'');$('badge').href=cur.link||'#';document.title=cur.cancion+(en?', by ':', de ')+cur.artista+' · Triggui';
    var d=$('dots');d.setAttribute('aria-label',en?'Other melodies for this book':'Otras melodías de este libro');d.innerHTML='';C.forEach(function(x,i){{var b=document.createElement('button');b.className=i===idx?'on':'';b.setAttribute('aria-label',x.cancion);b.addEventListener('click',function(ev){{ev.stopPropagation();if(i===idx)return;idx=i;cur=C[idx];try{{localStorage.setItem('tg_rot_p_'+{_J(slug)},String(idx));}}catch(e){{}}var estaba=!au.paused;au.pause();au.src=cur.preview;sono=false;pausado=false;aro.style.setProperty('--vh-p','0%');pintaCand();if(estaba)play();else ui(false);}});d.appendChild(b);}});}}
  var au=new Audio(cur.preview);au.preload='auto';var card=$('card'),aro=$('aro'),cometa=$('cometa'),kick=$('kicker'),hint=$('hint');
  pintaCand();
  var sono=false,pausado=false,fade=null;
  function ui(p){{card.classList.toggle('tocando',p);kick.textContent=p?T.s:T.k;kick.classList.toggle('acc',p);$('vin').setAttribute('aria-label',p?(en?'Pause':'Pausa'):(en?'Listen':'Oírla'));}}
  var arrancando=false;
  function play(){{if(fade){{clearInterval(fade);fade=null;}}au.volume=1;arrancando=true;kick.textContent=T.c;
    return au.play().then(function(){{arrancando=false;ui(true);hint.textContent='';if(!sono){{sono=true;try{{gtag('event','musica_play',{{contexto:'pieza',slug:{_J(slug)},cancion:cur.cancion,artista:cur.artista,indice:idx}});}}catch(e){{}}}}
    try{{if('mediaSession' in navigator){{navigator.mediaSession.metadata=new MediaMetadata({{title:cur.cancion,artist:cur.artista,album:{_J(titulo)},artwork:cur.art?[{{src:cur.art,sizes:'600x600',type:'image/jpeg'}}]:[]}});}}}}catch(e){{}}}}).catch(function(){{arrancando=false;ui(false);}});}}
  au.addEventListener('playing',function(){{arrancando=false;ui(true);}});
  function toggle(){{if(arrancando)return;if(au.paused){{pausado=false;play();}}else{{pausado=true;au.pause();ui(false);hint.textContent=T.p;}}}}
  $('vin').addEventListener('click',function(ev){{ev.stopPropagation();toggle();}});
  $('vin').addEventListener('keydown',function(ev){{if(ev.key==='Enter'||ev.key===' '){{ev.preventDefault();toggle();}}}});
  /* iOS entrega click solo en zonas con cursor:pointer/manejador: el escenario entero (main) es el manejador; el primer toque en cualquier parte arranca */
  var arranque=function(ev){{if(ev.target&&ev.target.closest&&ev.target.closest('a,#vin'))return;if(au.paused&&!pausado&&!arrancando){{play();}}}};
  card.addEventListener('click',arranque);
  document.addEventListener('touchend',function primero(ev){{if(ev.target&&ev.target.closest&&ev.target.closest('a,#vin'))return;if(au.paused&&!pausado&&!arrancando&&!sono){{play();}}document.removeEventListener('touchend',primero,true);}},true);
  au.addEventListener('timeupdate',function(){{var t=au.currentTime,p=Math.min(1,t/30);aro.style.setProperty('--vh-p',(p*100)+'%');cometa.style.setProperty('--ang',(p*360)+'deg');if(t>=28&&!fade){{var v=1;fade=setInterval(function(){{v-=.1;if(v<=0){{clearInterval(fade);fade=null;}}else au.volume=Math.max(0,v);}},180);}}}});
  au.addEventListener('ended',function(){{ui(false);aro.style.setProperty('--vh-p','100%');hint.textContent=T.a;au.currentTime=0;au.volume=1;}});
  au.addEventListener('error',function(){{card.classList.add('nada');hint.textContent=T.e;}});
  play();
}})();
</script>
</body>
</html>"""
    d = Path(out_dir) / "pieza" / (str(i) if i > 0 else "")
    d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_text(page, encoding="utf-8")
    return True

# ─────────────────────────────── 🎬 VIDEO ───────────────────────────────
def escribir_video(libro, out_dir, slug, base_url):
    """Escribe /video/ (candidato 0, con rotación) y /video/1/, /video/2/ (fijos) con su OG cada uno. True si escribió."""
    if "kids" in str(out_dir):
        return False
    vs = (libro.get("_video") or {}).get("candidatos") or []
    vc = [{**x, "titulo": entero(x.get("titulo"), VIDEO)} for x in vs if x.get("id")][:3]
    if not vc:
        return False
    ok = False
    for i in range(len(vc)):
        ok = _escribir_video_i(libro, out_dir, slug, base_url, vc, i) or ok
    # Un video que se quitó deja su dirección: quien guardó esa liga llega a los que sí hay (27 dic 2026).
    for i in range(len(vc), 3):
        viejo = Path(out_dir) / "video" / str(i) / "index.html"
        if viejo.exists():
            a = f"{base_url}/t/{slug}/video/"
            viejo.write_text(f'<!doctype html>\n<html lang="es"><head><meta charset="UTF-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url={a}"><link rel="canonical" href="{a}">'
                             f'<title>{_E(libro.get("titulo", ""))} · Triggui</title></head><body style="background:#0B0F1A"><script>location.replace({_J(a)}+location.search.replace(/([?&])v=\\d+&?/,"$1"));</script></body></html>\n', encoding="utf-8")
    return ok

def _escribir_video_i(libro, out_dir, slug, base_url, vc, i):
    v = vc[i]
    sufijo = "" if i == 0 else f"{i}/"
    og_nombre = "video_og.jpg" if i == 0 else f"video_og_{i}.jpg"
    VCANDS = [{"id": x.get("id"), "titulo": x.get("titulo", ""), "canal": x.get("canal", ""), "dur": int(x.get("dur") or 0), "pie": x.get("pie") or "", "pie_en": x.get("pie_en") or (x.get("pie") or "")} for x in vc]
    ruta = f"{base_url}/t/{slug}"
    propia = f"{ruta}/video/{sufijo}"
    col = libro.get("colores") or []
    acc = col[0] if col else "#E8A838"
    titulo = libro.get("titulo", ""); tit_en = libro.get("titulo_en") or titulo
    numero = libro.get("_edicion_numero")
    vid = v.get("id"); vtit = v.get("titulo", ""); canal = v.get("canal", ""); dur = int(v.get("dur") or 0)
    pie = v.get("pie") or ""; pie_en = v.get("pie_en") or pie
    mins = f"{max(1, int(dur / 60 + .5))} min" if dur else ""   # la misma cuenta que pintaV
    hay_pieza = bool((libro.get("_musica") or {}).get("candidatos"))
    en_pantalla = re.sub(r" ([|·–-]) ", "\u00a0\\1 ", vtit)   # la barra de un título nunca abre renglón
    desc = pie or " · ".join(x for x in (canal, mins) if x) or "Su video, dentro de Triggui"
    page = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
{_expansor(slug)}
{_ga()}
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{_E(vtit)} · Triggui</title>
<meta name="description" content="{_E(pie or desc)}">
<link rel="canonical" href="{propia}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Triggui">
<meta property="og:title" content="{_E(vtit)}">
<meta property="og:description" content="{_E(desc)}">
<meta property="og:image" content="{ruta}/{og_nombre}">
<meta property="og:image:secure_url" content="{ruta}/{og_nombre}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:url" content="{propia}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B0F1A">
<link rel="icon" href="{base_url}/favicon.ico">
<style>{_base_css(acc)}
.fac{{position:relative;width:100%;max-width:520px;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#000;box-shadow:0 26px 70px rgba(0,0,0,.6)}}
.fac iframe{{position:absolute;inset:0;width:100%;height:100%;border:0}}
</style>
</head>
<body>
<div class="hud"><img src="{LOGO}" alt="Triggui"></div>
<main id="card">
  <div class="fac" id="fac">
    <iframe id="yt" src="https://www.youtube-nocookie.com/embed/{_E(vid)}?playsinline=1&rel=0&modestbranding=1&enablejsapi=1" title="{_E(vtit)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
  </div>
  <div class="dots" id="dots" aria-label="Otros videos de este libro"></div>
  <p class="kick" id="kicker">Toca para verlo.{(" Dura " + _minutos(dur) + ".") if dur else ""}</p>
  <h1 class="tit">{_E(en_pantalla)}</h1>
  <p class="sub">{_E(canal)}</p>
  <div class="hoja">
    <span class="porque" id="porque">Por qué este video</span>
    <p id="pie">{_E(pie)}</p>
    <div class="acts">
      <a class="pill" id="abrir" href="{ruta}/?w=s">Abrir el libro</a>
      {"<a class='pill g' id='pieza' href='" + ruta + "/pieza/?w=s'>Su melodía</a>" if hay_pieza else ""}
    </div>
  </div>
  <div class="foot" id="footLibro">{_E(titulo)}</div>
</main>
<script>
(function(){{
  var en=(function(){{try{{var v=JSON.parse(localStorage.getItem('triggui_lang')||'null');if(v==='en'||v==='es')return v==='en';}}catch(e){{}}return !/bot[/]|crawl|spider|inspectiontool|googleother|slurp/i.test(navigator.userAgent)&&(function(n){{var l=n.languages&&n.languages.length?n.languages:[n.language||'es'],i,m;if(/^(es|pt|ca|gl|eu|gn|qu|ay)(?![a-z])/i.test(l[0]))return 'es';for(i=0;i<l.length;i++)if((m=/^(es|en)(?![a-z])/i.exec(l[i])))return m[1].toLowerCase();return 'en';}})(navigator)==='en';}})();
  var $=function(i){{return document.getElementById(i);}};
  if(en){{document.documentElement.lang='en';$('porque').textContent='Why this video';$('pie').textContent={_J(pie_en)};$('abrir').textContent='Open the book';$('abrir').href={_J(ruta + "/en/?w=s")};if($('pieza'))$('pieza').textContent='Its melody';$('footLibro').textContent={_J(tit_en)};}}
  /* 🔁 rotación: cada visita trae el siguiente video curado (3); los puntos permiten cambiarlo a mano */
  var FIJA={_J(i)},V={_J(VCANDS)},vi=FIJA;try{{var qv=parseInt(new URLSearchParams(location.search).get('v')||'',10);var vk='tg_rot_v_'+{_J(slug)};if(!isNaN(qv)&&qv>=0&&qv<V.length){{vi=qv;}}else if(FIJA>0){{vi=FIJA;}}else{{var pv=parseInt(localStorage.getItem(vk)||'-1',10);vi=((isNaN(pv)?-1:pv)+1)%V.length;}}localStorage.setItem(vk,String(vi));}}catch(e){{vi=FIJA;}}
  var vcur=V[vi]||V[0];
  function pintaV(){{var m=vcur.dur?Math.max(1,Math.round(vcur.dur/60)):0;$('kicker').textContent=(en?'Tap to watch it.':'Toca para verlo.')+(m?(en?' It runs '+m+(m>1?' minutes.':' minute.'):' Dura '+m+(m>1?' minutos.':' minuto.')):'');document.querySelector('.tit').textContent=vcur.titulo.replace(/ ([|·–-]) /g,'\\u00a0$1 ');document.querySelector('.sub').textContent=vcur.canal||'';$('pie').textContent=en?(vcur.pie_en||''):(vcur.pie||'');document.title=vcur.titulo+' · Triggui';
    var f=$('yt');var src='https://www.youtube-nocookie.com/embed/'+vcur.id+'?playsinline=1&rel=0&modestbranding=1&enablejsapi=1';if(f.getAttribute('src')!==src){{f.setAttribute('src',src);f.setAttribute('title',vcur.titulo);}}
    var d=$('dots');d.setAttribute('aria-label',en?'Other videos about this book':'Otros videos de este libro');d.innerHTML='';V.forEach(function(x,i){{var b=document.createElement('button');b.className=i===vi?'on':'';b.setAttribute('aria-label',x.titulo);b.addEventListener('click',function(){{if(i===vi)return;vi=i;vcur=V[vi];visto=false;try{{localStorage.setItem('tg_rot_v_'+{_J(slug)},String(vi));}}catch(e){{}}pintaV();engancha();}});d.appendChild(b);}});}}
  var visto=false;
  var player=null;function engancha(){{try{{if(!window.YT||!YT.Player)return;player=new YT.Player('yt',{{events:{{onStateChange:function(e){{if(e.data===1&&!visto){{visto=true;try{{gtag('event','video_play',{{contexto:'video',slug:{_J(slug)},video:vcur.id,titulo:vcur.titulo,indice:vi}});}}catch(x){{}}}}}}}}}});}}catch(e){{}}}}
  window.onYouTubeIframeAPIReady=engancha;
  pintaV();
  var sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';sc.async=true;document.head.appendChild(sc);
}})();
</script>
</body>
</html>"""
    d = Path(out_dir) / "video" / (str(i) if i > 0 else "")
    d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_text(page, encoding="utf-8")
    return True

# ─────────────────────────────── Todas otra vez ───────────────────────────────
# Cuando cambia el estilo: python3 scripts/paginas_medios.py --todas <contenido.json> <contenido_kids.json>   vuelve a escribir las de los libros que ya la tienen, con lo que dice el catálogo. No crea páginas nuevas.
if __name__ == "__main__":
    import sys
    if len(sys.argv) != 4 or sys.argv[1] != "--todas":
        raise SystemExit("Uso: python3 scripts/paginas_medios.py --todas <contenido.json> <contenido_kids.json>")
    raiz = Path(__file__).resolve().parent.parent; cuenta = [0, 0]; fuera = []
    for catalogo, base in ((sys.argv[2], "public/t"), (sys.argv[3], "public/kids/t")):
        libros = {b.get("_slug"): b for b in json.load(open(catalogo, encoding="utf-8"))["libros"]}
        for d in sorted((raiz / base).iterdir()):
            for k, (parte, escribe) in enumerate((("pieza", escribir_pieza), ("video", escribir_video))):
                if not (d / parte / "index.html").exists():
                    continue
                if d.name not in libros:
                    fuera.append(f"{base}/{d.name}/{parte}"); continue
                cuenta[k] += bool(escribe(libros[d.name], d, d.name, "https://app.triggui.com"))
    print(f"Melodías: {cuenta[0]} libros. Videos: {cuenta[1]} libros. Ya no están en el catálogo (se quedan como estaban): {', '.join(fuera) or 'ninguno'}")
