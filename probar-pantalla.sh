#!/bin/bash
# Abre la app y mira qué hay en la ventana. Falla si se ve la barra de título o si el juego no empieza arriba de todo.
adb install -r SpaceDrone.apk
adb shell am start -W -n com.ikbrosstudios.spacedrone/.MainActivity
sleep 45
adb exec-out screencap -p > pantalla.png
adb shell dumpsys activity com.ikbrosstudios.spacedrone > arbol.txt
V=$(grep -E "ActionBar|WebView|DecorView" arbol.txt | grep -E "\{[0-9a-f]+ " | sed 's/^ *//' | cut -c1-150 | head -8)
echo "$V"
echo "::notice title=Ventana en Android $1::$(adb shell wm size | tr -d '\r') // $(echo "$V" | tr '\n' '|')"
if grep -E "ActionBarContainer\{[0-9a-f]+ V" arbol.txt; then echo "::error::Se ve la barra de título"; exit 1; fi
grep -E "WebView\{[0-9a-f]+ V.* 0,0-" arbol.txt || { echo "::error::El juego no empieza en el borde de arriba"; exit 1; }
