#!/bin/bash
# Solo para la versión de la tienda: si anuncios.json tiene los ids propios de AdMob, reemplaza los de prueba.
set -e
APP=$(node -p "require('./anuncios.json').app"); PREMIO=$(node -p "require('./anuncios.json').premio")
if [ -z "$APP" ] || [ -z "$PREMIO" ]; then echo "::warning::La versión de la tienda lleva anuncios de prueba: faltan los ids de AdMob"; exit 0; fi
sed -i "s#ca-app-pub-3940256099942544~3347511713#$APP#" android/app/src/main/AndroidManifest.xml
sed -i "s#ca-app-pub-3940256099942544/5224354917#$PREMIO#; s#enPrueba: true#enPrueba: false#" www/src/celular.js
grep -q "$PREMIO" www/src/celular.js && grep -q "enPrueba: false" www/src/celular.js && grep -q "$APP" android/app/src/main/AndroidManifest.xml
