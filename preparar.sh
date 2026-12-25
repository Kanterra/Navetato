#!/bin/bash
# Ajusta el proyecto que crea "cap add android": vertical, AdMob de prueba, pantalla completa, ícono, versión y firma.
set -e
APP=android/app; M=$APP/src/main/AndroidManifest.xml
sed -i '0,/<activity/s//<activity android:screenOrientation="portrait"/; 0,/<application/s//<application android:appCategory="game"/' $M
# Id de aplicación de AdMob de prueba, de Google. Antes de publicar va el propio.
sed -i 's#</application>#<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-3940256099942544~3347511713"/></application>#' $M
cp MainActivity.java "$(find android -name MainActivity.java)"
cp -r icono/res/. $APP/src/main/res/
find $APP/src/main/res -name 'splash*.png' -exec cp icono/splash.png {} \;
sed -i "s/versionCode 1\b/versionCode ${1:-1}/; s/versionName \"1.0\"/versionName \"1.0.${1:-1}\"/" $APP/build.gradle
# Siempre la misma firma de prueba, para poder instalar una versión nueva encima sin perder la partida.
mkdir -p ~/.android && cp firma-prueba.keystore ~/.android/debug.keystore
