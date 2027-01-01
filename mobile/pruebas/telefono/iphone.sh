#!/bin/bash
# La app 1.1 en un iPhone y un iPad por dentro (simulador), contra app.triggui.com. Los toques los da Maestro. Deja fotos, videos y salida/informe.txt.
# Corre en GitHub (.github/workflows/probar-en-telefono.yml), desde mobile/: bash pruebas/telefono/iphone.sh <uno|dos|tres>
set -u; TANDA=${1:-uno}; AQUI=$(cd "$(dirname "$0")" && pwd); mkdir -p salida; cd salida; S=$PWD; P=com.triggui.app; APP=$(ls -d "$S"/../app-prueba/*.app | head -1); exec > >(tee "$S/informe.txt") 2>&1; MAL=0; export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=240000
ve() { if [ "$1" = 0 ]; then echo "✔ $2"; else echo "✘ $2"; MAL=$((MAL+1)); fi; }
hora() { echo "[$(date +%H:%M:%S)] $*"; }
foto() { xcrun simctl io "$U" screenshot --type=png "$S/$1.png" >/dev/null 2>&1; }
graba() { xcrun simctl io "$U" recordVideo --codec h264 --force "$S/$1.mp4" >/dev/null 2>&1 & GR=$!; sleep 1.2; }; corta() { kill -INT $GR 2>/dev/null; wait $GR 2>/dev/null; }
# Un flujo de Maestro, con tope de tiempo: si algo no sale, se sigue con lo demás
flujo() { hora "$1"; perl -e 'alarm shift; exec @ARGV' "${3:-420}" maestro --device "$U" test "$AQUI/$1.yaml" > "$S/maestro-$1.log" 2>&1; local r=$?; ve $r "$2"; [ $r = 0 ] || { foto "x-$1"; grep -E "FAILED|❌|Assertion|not found|Error" "$S/maestro-$1.log" | head -6; }; }
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys; r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['platform']=='iOS']; print(r[-1]['identifier'])"); echo "sistema: $RT"
tipo() { for t in "$@"; do xcrun simctl list devicetypes | grep -q "^$t (" && { echo "$t"; return; }; done; }
nuevo() { hora "prende $2"; U=$(xcrun simctl create "$1" "$2" "$RT"); xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null; xcrun simctl spawn "$U" defaults write "Apple Global Domain" AppleLanguages -array es-MX es; xcrun simctl spawn "$U" defaults write "Apple Global Domain" AppleLocale -string es_MX; xcrun simctl shutdown "$U"; xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null; xcrun simctl status_bar "$U" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 2>/dev/null; xcrun simctl install "$U" "$APP"; hora listo; }
abre() { xcrun simctl launch "$U" $P "$@" >/dev/null; }; cierra() { xcrun simctl terminate "$U" $P 2>/dev/null; sleep 1; }; liga() { xcrun simctl openurl "$U" "$1"; }
sin_red() { echo "127.0.0.1 app.triggui.com" | sudo tee -a /etc/hosts >/dev/null; sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder; sleep 2; }; con_red() { sudo sed -i '' '/app.triggui.com/d' /etc/hosts; sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder; sleep 2; }
fin() { xcrun simctl spawn "$U" log show --last 30m --predicate 'process == "Triggui"' --style compact 2>/dev/null | grep -iE "error|fault|crash|exception|serviceworker|app-bound" | grep -viE "nw_|boringssl|CFNetwork" | tail -60 > "$S/iphone.log"; ls ~/Library/Logs/DiagnosticReports 2>/dev/null | grep -i triggui > "$S/cierres.txt"; [ ! -s "$S/cierres.txt" ]; ve $? "ningún cierre inesperado"; cp ~/Library/Logs/DiagnosticReports/*riggui* "$S/" 2>/dev/null; echo; [ $MAL = 0 ] && echo "🟢 todo bien" || echo "✘ $MAL mal"; exit $MAL; }

if [ "$TANDA" = uno ]; then T=$(tipo "iPhone 17 Pro" "iPhone 16 Pro" "iPhone 15 Pro"); echo "## $T"; nuevo Telefono "$T"
  /usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" -c "Print :CFBundleVersion" -c "Print :MinimumOSVersion" -c "Print :WKAppBoundDomains" -c "Print :CFBundleLocalizations" "$APP/Info.plist"; ls "$APP" | head -60 > "$S/adentro.txt"; du -sh "$APP"
  echo "## la primera vez"; graba i1-primera-vez; abre; sleep 0.8; foto i1a-a-los-0.8s; sleep 3; foto i1b-a-los-4s; sleep 8; foto i1c-bienvenida; corta
  graba i2-abrir-pasar-y-guardar; flujo iphone-abrir "abrir el libro, pasar sus páginas, guardarlo y llegar a tu librero"; corta
  sleep 14; foto i2e-baja-la-luz
  echo "## que me llegue"; flujo iphone-avisos "«Que me llegue»: el teléfono pregunta y queda listo"
  echo "## un aviso abre su libro"; cat > aviso.apns <<'A'
{"Simulator Target Bundle":"com.triggui.app","aps":{"alert":{"title":"Te abrí un libro.","body":"De niño, un tenista tenía que barrer la cancha después de entrenar."},"interruption-level":"active"},"body":{"u":"https://app.triggui.com/?libro=rafa&hoja=1&de=aviso&lang=es"}}
A
  cierra; xcrun simctl push "$U" $P aviso.apns; sleep 2.5; foto i4a-aviso; flujo iphone-toca-aviso "se tocó el aviso y abrió su libro"; fin; fi

if [ "$TANDA" = dos ]; then T=$(tipo "iPhone 17" "iPhone 16" "iPhone 15"); echo "## $T"; nuevo Telefono "$T"
  echo "## la primera vez, sin internet"; sin_red; abre; sleep 9; foto i6a-primera-vez-sin-internet; con_red; flujo iphone-otra-vez "«Intentar otra vez» la abre"
  echo "## sin internet, después de haberla abierto"; sleep 6; cierra; sin_red; graba i5-sin-internet; abre; sleep 9; foto i5a-sin-internet; flujo iphone-sin-internet "sin internet abre y deja abrir un libro"; corta; con_red
  echo "## Kids, una librería y letra grande"; flujo iphone-kids "Kids, y una librería que se abre encima"; cierra; xcrun simctl ui "$U" content_size accessibility-extra-large; abre; sleep 9; foto i8-letra-grande; xcrun simctl ui "$U" content_size medium; fin; fi

if [ "$TANDA" = tres ]; then
  for X in "chico|iPhone SE (3rd generation)|iPhone 16e|iPhone 17e" "grande|iPhone 17 Pro Max|iPhone 16 Pro Max|iPhone 15 Pro Max" "ipad|iPad Pro 13-inch (M5)|iPad Pro 13-inch (M4)|iPad Pro 11-inch (M4)"; do IFS='|' read -r N A B C <<< "$X"; T=$(tipo "$A" "$B" "$C"); echo "## $T"; nuevo "$N" "$T"; abre; sleep 13; foto "i9-$N-a-bienvenida"; flujo iphone-pantallas "$N: un libro, su portada, tu librero y la pregunta" 500; for f in p1-pagina p2-portada p3-librero p4-pregunta p5-color p6-teclado; do [ -f "$S/$f.png" ] && mv "$S/$f.png" "$S/i9-$N-$f.png"; done; xcrun simctl shutdown "$U"; done; fin; fi
