#!/bin/bash
set -u; AQUI=$(cd "$(dirname "$0")" && pwd); mkdir -p salida; cd salida; S=$PWD; P=com.triggui.app; APP=$(ls -d "$S"/../app-prueba/*.app | head -1)
xcrun swiftc -O -suppress-warnings "$AQUI/destello.swift" -o "$S/../destello" || exit 1
RT=$(xcrun simctl list runtimes -j | python3 -c "import json,sys; r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['platform']=='iOS']; print(r[-1]['identifier'])"); echo "sistema: $RT" | tee resumen.txt
T=""; for t in "iPhone 17 Pro" "iPhone 16 Pro" "iPhone 15 Pro"; do xcrun simctl list devicetypes | grep -q "^$t (" && { T=$t; break; }; done; echo "$T" | tee -a resumen.txt
U=$(xcrun simctl create Uno "$T" "$RT"); xcrun simctl boot "$U"; xcrun simctl bootstatus "$U" -b >/dev/null; xcrun simctl install "$U" "$APP"; xcrun simctl launch "$U" $P >/dev/null; sleep 45; xcrun simctl terminate "$U" $P; sleep 8
for v in 1 2 3 4 5 6; do for k in $(seq 1 8); do
  n="$k-v$v"; xcrun simctl io "$U" recordVideo --codec h264 --force "$S/$n.mp4" >"$S/g.log" 2>&1 & GR=$!; for _ in $(seq 1 60); do grep -qi 'recording started' "$S/g.log" && break; sleep .25; done; sleep .6
  xcrun simctl launch "$U" $P -variante "$k" >/dev/null; sleep 6; kill -INT $GR 2>/dev/null; wait $GR 2>/dev/null; xcrun simctl terminate "$U" $P; sleep 2
  R=$("$S/../destello" "$S/$n.mp4"); E=$?; echo "$k|$v|$E|$(echo "$R" | head -1) ($(echo "$R" | wc -l | tr -d ' '))" | tee -a resumen.txt; [ $E = 0 ] && rm -f "$S/$n.mp4"
done; done
xcrun simctl spawn "$U" log show --last 40m --predicate 'process == "Triggui" AND eventMessage CONTAINS "[triggui]"' --style compact 2>/dev/null | grep -E "variante|empieza|se va|va a aqui" | cut -c1-200 > voces.log
python3 - <<'P' | tee -a resumen.txt
import collections
n = {1: 'al avisar', 2: 'a los 150', 3: 'a los 300', 4: 'a los 450', 5: 'la imagen del catálogo, al avisar', 6: 'la imagen del catálogo, a los 150', 7: 'a los 150, más lento', 8: 'de golpe, al avisar'}; c = collections.defaultdict(list)
for l in open('resumen.txt', encoding='utf-8'):
    p = l.rstrip('\n').split('|')
    if len(p) == 4 and p[0].isdigit(): c[int(p[0])].append(p[2])
for k in sorted(c): print('variante', k, n[k], '·', c[k].count('0'), 'limpias de', len(c[k]))
P
exit 0
