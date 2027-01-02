#!/bin/bash
# El emulador de GitHub a veces se muere solo, y no es la app: si pasa, se prende otro y la tanda empieza de nuevo. Cuatro intentos.
# Dibuja con «swangle»: con «swiftshader_indirect» se murió 53 de 56 veces al abrir la app (1 de enero de 2027), aun con la raya quieta; con este y con «lavapipe», ninguna.
# bash pruebas/telefono/android.sh <tanda>, desde mobile/
T=$1; EMU=${ANDROID_HOME:-$ANDROID_SDK_ROOT}/emulator/emulator
for k in 1 2 3 4; do
  rm -rf salida; node pruebas/telefono/android.mjs "$T"; R=$?
  [ $R != 75 ] && { [ -d muertes ] && cp -R muertes salida/; exit $R; }
  echo "── intento $k: se murió el emulador"; mkdir -p muertes/$k; cp salida/informe.txt muertes/$k/; tail -c 400000 salida/crudo.log > muertes/$k/crudo.log 2>/dev/null; tail -40 /tmp/emulador.log 2>/dev/null
  [ $k = 4 ] && { cp -R muertes salida/; exit 1; }
  pkill -9 -f qemu-system; adb kill-server; sleep 4; adb start-server
  nohup "$EMU" -port 5554 -avd test -no-window -gpu swangle_indirect -no-snapshot -noaudio -no-boot-anim -camera-back none -wipe-data > /tmp/emulador.log 2>&1 &
  timeout 120 adb wait-for-device; for i in $(seq 1 120); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done; adb shell input keyevent 82; sleep 6
done
