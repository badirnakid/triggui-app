#!/bin/bash
# La app 1.1 en un iPhone y un iPad por dentro (simulador), contra app.triggui.com. Los dedos los pone Maestro; lo que pasa adentro lo cuenta la página, por la mesa (iphone.py). Deja fotos, videos y salida/informe.txt.
# Corre en GitHub (.github/workflows/probar-en-telefono.yml), desde mobile/: bash pruebas/telefono/iphone.sh <uno|dos|tres|avisos|cobro|actualiza>
set -u; TANDA=${1:-uno}; AQUI=$(cd "$(dirname "$0")" && pwd); mkdir -p salida; cd salida; S=$PWD; P=com.triggui.app; APP=$(ls -d "$S"/../app-prueba/*.app | head -1); exec > >(tee "$S/informe.txt") 2>&1; MAL=0; export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=600000
ve() { if [ "$1" = 0 ]; then echo "✔ $2"; else echo "✘ $2"; MAL=$((MAL+1)); fi; }
hora() { echo "[$(date +%H:%M:%S)] $*"; }
mesa() { curl -s -m "${2:-60}" "http://127.0.0.1:8123/$1"; }
foto() { xcrun simctl io "$U" screenshot --type=png "$S/$1.png" >/dev/null 2>&1; }
graba() { xcrun simctl io "$U" recordVideo --codec h264 --force "$S/$1.mp4" >"$S/graba.log" 2>&1 & GR=$!; for _ in $(seq 1 60); do grep -qi 'recording started' "$S/graba.log" && break; sleep .25; done; sleep .6; }; corta() { kill -INT $GR 2>/dev/null; wait $GR 2>/dev/null; }
# Los pasos, con tope de tiempo: si algo no sale, se sigue con lo demás y se dice en cuál se quedó
pasos() { hora "pasos: $1"; perl -e 'alarm shift; exec @ARGV' "${2:-1500}" maestro --device "$U" test "$S/pasos/$1.yaml" > "$S/maestro-$1.log" 2>&1; local r=$?; ve $r "llegó al final de sus pasos ($1)"; [ $r = 0 ] || { foto "x-$1"; grep -E "FAILED|❌|Assertion|not found|Error|Exception" "$S/maestro-$1.log" | head -6; tail -3 "$S/maestro-$1.log"; }; hora "fin: $1"; }
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys; r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['platform']=='iOS']; print(r[-1]['identifier'])"); echo "sistema: $RT"; xcodebuild -version | head -1
tipo() { for t in "$@"; do xcrun simctl list devicetypes | grep -q "^$t (" && { echo "$t"; return; }; done; }
nuevo() { hora "prende $2"; U=$(xcrun simctl create "$1" "$2" "$RT"); echo "$U" > "$S/cual"; xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null; xcrun simctl spawn "$U" defaults write "Apple Global Domain" AppleLanguages -array es-MX es; xcrun simctl spawn "$U" defaults write "Apple Global Domain" AppleLocale -string es_MX; xcrun simctl shutdown "$U"; xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null; xcrun simctl status_bar "$U" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 2>/dev/null; xcrun simctl install "$U" "$APP"; sleep 15; hora listo; }
fin() { xcrun simctl spawn "$U" log show --last 40m --predicate 'process == "Triggui"' --style compact 2>/dev/null | grep -iE "triggui\]|error|fault|crash|exception|serviceworker|app-bound" | grep -viE "nw_|boringssl|CFNetwork" | tail -200 > "$S/iphone.log"; xcrun simctl spawn "$U" log show --last 40m --predicate 'process == "Triggui" AND (eventMessage CONTAINS "[triggui]" OR eventMessage CONTAINS[c] "statusbar" OR eventMessage CONTAINS[c] "will resign" OR eventMessage CONTAINS[c] "become active")' --style compact 2>/dev/null | cut -c1-400 | tail -1200 > "$S/voces.log"; ! grep -q 'la página no avisó' "$S/voces.log"; ve $? "la presentación siempre esperó a la página: nunca una pantalla negra"; ls ~/Library/Logs/DiagnosticReports 2>/dev/null | grep -i triggui > "$S/cierres.txt"; [ ! -s "$S/cierres.txt" ]; ve $? "ningún cierre inesperado"; cp ~/Library/Logs/DiagnosticReports/*riggui* "$S/" 2>/dev/null
  local c=$(mesa cuenta 10); echo "la mesa: $c"; kill $MESA 2>/dev/null; M2=$(echo "$c" | sed 's/.*"mal": *//; s/[^0-9].*//'); MAL=$((MAL + ${M2:-1})); echo; [ $MAL = 0 ] && echo "🟢 todo bien" || echo "✘ $MAL mal"; exit $((MAL > 0)); }
python3 "$AQUI/iphone-pasos.py" "$S/pasos"; python3 "$AQUI/iphone.py" "$S" & MESA=$!; sleep 1.5

if [ "$TANDA" = uno ]; then T=$(tipo "iPhone 17 Pro" "iPhone 16 Pro" "iPhone 15 Pro"); echo "# $T"; nuevo Telefono "$T"
  /usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" -c "Print :CFBundleVersion" -c "Print :MinimumOSVersion" -c "Print :WKAppBoundDomains" -c "Print :CFBundleLocalizations" "$APP/Info.plist"; ls "$APP" | head -60 > "$S/adentro.txt"; du -sh "$APP"
  graba i1-primera-vez; xcrun simctl launch "$U" $P >/dev/null; sleep 0.8; foto i1a-a-los-0.8s; sleep 3; foto i1b-a-los-4s; sleep 8; foto i1c-bienvenida; corta; mesa abre 200 >/dev/null; pasos uno
  # La segunda vez: el subrayado viaja hasta la palabra de la pregunta. Y los atajos: los del ícono, y los de Siri, que Xcode deja anotados adentro de la app
  mesa cierra 30 >/dev/null; graba i1z-otra-vez; xcrun simctl launch "$U" $P >/dev/null; sleep 1; foto i1z-1; sleep 0.6; foto i1z-2; sleep 6; corta; foto i1z-3-ya; xcrun swiftc -O -suppress-warnings "$AQUI/destello.swift" -o "$S/../destello" && "$S/../destello" "$S/i1z-otra-vez.mp4"; ve $? "abre sin un solo destello, y el nombre no se apaga"; ls -R "$APP/Metadata.appintents" 2>/dev/null | head -20; grep -o 'Ábreme un libro[^"]*' -r "$APP/Metadata.appintents" 2>/dev/null | sort | uniq -c | head; ve $([ -d "$APP/Metadata.appintents" ]; echo $?) "Siri conoce sus frases"; ls "$APP"/*.lproj
  xcrun simctl launch "$U" com.apple.springboard >/dev/null 2>&1; sleep 2; pasos icono 900; fin; fi   # a la pantalla de inicio: la tecla de Maestro a veces no la alcanza, y si la alcanza dos veces se va a la primera página

if [ "$TANDA" = dos ]; then T=$(tipo "iPhone 17" "iPhone 16" "iPhone 15"); echo "# $T"; nuevo Telefono "$T"; pasos dos 2100; fin; fi

if [ "$TANDA" = cobro ]; then T=$(tipo "iPhone 17 Pro" "iPhone 16 Pro" "iPhone 15 Pro"); echo "# $T"; nuevo Telefono "$T"; mesa abre 200 >/dev/null; graba i15-la-compra; pasos cobro 1700; corta
  mesa cierra 30 >/dev/null; xcrun simctl uninstall "$U" $P; xcrun simctl install "$U" "$APP"; xcrun simctl launch "$U" $P -AppleLanguages "(de-DE)" -AppleLocale de_DE >/dev/null; pasos aleman 300; fin; fi

if [ "$TANDA" = avisos ]; then T=$(tipo "iPhone 17 Pro" "iPhone 16 Pro" "iPhone 15 Pro"); echo "# $T"; nuevo Telefono "$T"; mesa abre 200 >/dev/null; graba i12-los-avisos; pasos avisos 1500; corta
  ls "$APP" | grep -q '^pagina.wav$'; ve $? "trae su sonido"; C=$(xcrun simctl get_app_container "$U" $P data 2>/dev/null); N=$(ls "$C"/Documents/laminas 2>/dev/null | wc -l | tr -d ' '); [ "${N:-0}" -ge 1 ]; ve $? "su imagen está en el teléfono ($N)"; cp "$C"/Documents/laminas/* "$S"/ 2>/dev/null
  # El simulador no dibuja la imagen de un aviso (Apple, FB26198807): se busca donde el sistema guarda las que lleva cada aviso, y tiene que ser la misma, byte por byte
  D=~/Library/Developer/CoreSimulator/Devices/$U/data/Library; find "$D" -type f -path '*ttachment*' 2>/dev/null > "$S/adjuntos.txt"; M=0; for L in "$C"/Documents/laminas/*; do H=$(shasum "$L" | cut -c1-40); while read -r A; do [ "$(shasum "$A" | cut -c1-40)" = "$H" ] && { M=$((M+1)); break; }; done < "$S/adjuntos.txt"; done; sed -i '' "s|$HOME||" "$S/adjuntos.txt"; [ "$M" -ge 1 ]; ve $? "el teléfono tiene la imagen adentro del aviso ($M de ${N:-0})"
  xcrun simctl spawn "$U" log show --last 30m --predicate 'eventMessage CONTAINS[c] "attachment"' --style compact 2>/dev/null | cut -c1-300 | tail -60 > "$S/adjuntos.log"; fin; fi

# Quien ya trae la 1.0.7: la usa, y le llega la nueva encima. Lo suyo (sus libros, su clave) vive en la memoria de la página, y tiene que seguir igual.
suyo() { python3 - "$(xcrun simctl get_app_container "$U" $P data)" "$@" <<'PY'
import sys,os,sqlite3
raiz,que=sys.argv[1],sys.argv[2]; dos=[os.path.join(d,f) for d,_,l in os.walk(raiz+'/Library/WebKit') for f in l if f=='localstorage.sqlite3']
if que=='pon':
    for f in dos:
        c=sqlite3.connect(f); c.execute('insert or replace into ItemTable(key,value) values(?,?)',(sys.argv[3],sqlite3.Binary(sys.argv[4].encode('utf-16-le')))); c.commit(); c.close()
    sys.exit(0 if dos else 1)
v=''
for f in dos:
    c=sqlite3.connect(f)
    for (x,) in c.execute('select value from ItemTable where key=?',(sys.argv[3],)): v=bytes(x).decode('utf-16-le') if not isinstance(x,str) else x
    c.close()
print(v)
PY
}
if [ "$TANDA" = actualiza ]; then T=$(tipo "iPhone 17 Pro" "iPhone 16 Pro" "iPhone 15 Pro"); echo "# $T"; nuevo Telefono "$T"; xcrun simctl uninstall "$U" $P; xcrun simctl install "$U" "$S"/../app-de-antes/*.app; echo "antes: $(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$S"/../app-de-antes/*.app/Info.plist)"
  xcrun simctl launch "$U" $P >/dev/null; sleep 30; foto v1-la-de-antes; pasos antes 600; foto v2-su-libro; sleep 6; xcrun simctl terminate "$U" $P; sleep 3; suyo pon triggui_espiral_v1 '{"c":"PRUEBA-de-clave"}'; A=$(suyo lee triggui_librero); [ -n "$A" ]; ve $? "la de antes guardó su libro"; echo "  $A" | cut -c1-200
  xcrun simctl install "$U" "$APP"; echo "ahora: $(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$APP/Info.plist")"; mesa abre 200 >/dev/null; pasos ahora 600; sleep 3; xcrun simctl terminate "$U" $P; sleep 3; B=$(suyo lee triggui_librero); [ -n "$A" ] && [ "$A" = "$B" ]; ve $? "sus libros siguen, idénticos"; suyo lee triggui_espiral_v1 | grep -q PRUEBA-de-clave; ve $? "su clave sigue: no se le cierra la sesión"; fin; fi

if [ "$TANDA" = tres ]; then
  for X in "chico|iPhone SE (3rd generation)|iPhone 16e|iPhone 17e" "grande|iPhone 17 Pro Max|iPhone 16 Pro Max|iPhone 15 Pro Max" "ipad|iPad Pro 13-inch (M5)|iPad Pro 13-inch (M4)|iPad Pro 11-inch (M4)"; do IFS='|' read -r N A B C <<< "$X"; T=$(tipo "$A" "$B" "$C"); echo "# $T"; nuevo "$N" "$T"; mesa abre 200 >/dev/null; sleep 8; foto "p-$N-0"; pasos "pantalla-$N" 900; xcrun simctl shutdown "$U"; done; fin; fi
