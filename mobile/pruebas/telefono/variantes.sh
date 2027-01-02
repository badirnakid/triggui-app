#!/bin/bash
# La versión final del arranque: cuatro veces en frío (con el iPhone recién prendido) y doce seguidas.
set -u; AQUI=$(cd "$(dirname "$0")" && pwd); mkdir -p salida; cd salida; S=$PWD; P=com.triggui.app; APP=$(ls -d "$S"/../app-prueba/*.app | head -1)
xcrun swiftc -O -suppress-warnings "$AQUI/destello.swift" -o "$S/../destello" || exit 1
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys; r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['platform']=='iOS']; print(r[-1]['identifier'])"); echo "sistema: $RT" | tee resumen.txt
T=""; for t in "iPhone 17 Pro" "iPhone 16 Pro" "iPhone 15 Pro"; do xcrun simctl list devicetypes | grep -q "^$t (" && { T=$t; break; }; done; echo "$T" | tee -a resumen.txt
U=$(xcrun simctl create Uno "$T" "$RT"); xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null; xcrun simctl install "$U" "$APP"
una() { local n=$1 seg=$2; xcrun simctl io "$U" recordVideo --codec h264 --force "$S/$n.mp4" >"$S/g.log" 2>&1 & GR=$!; for _ in $(seq 1 60); do grep -qi 'recording started' "$S/g.log" && break; sleep .25; done; sleep .6
  xcrun simctl launch "$U" $P >/dev/null; sleep $seg; kill -INT $GR 2>/dev/null; wait $GR 2>/dev/null; xcrun simctl terminate "$U" $P; sleep 2
  R=$("$S/../destello" "$S/$n.mp4"); E=$?; echo "$n|$E|$(echo "$R" | head -1) ($(echo "$R" | wc -l | tr -d ' '))" | tee -a resumen.txt; [ $E = 0 ] && rm -f "$S/$n.mp4"; }
una primera 40
for f in 1 2 3 4; do xcrun simctl shutdown "$U"; sleep 3; xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null; una "frio-$f" 20; for k in 1 2 3; do una "seguida-$f-$k" 7; done; done
xcrun simctl spawn "$U" log show --last 40m --predicate 'process == "Triggui" AND eventMessage CONTAINS "[triggui]"' --style compact 2>/dev/null | grep -E "empieza|se va|va a aqui|no avis|nombre del iPhone" | cut -c1-200 > voces.log
echo "limpias: $(grep -c '|0|' resumen.txt) de $(grep -c '|' resumen.txt)" | tee -a resumen.txt
exit 0
