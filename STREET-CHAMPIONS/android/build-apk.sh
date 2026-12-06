#!/usr/bin/env bash
# Gera o APK do STREET CHAMPIONS sem Gradle (WebView nativo + jogo em assets/www).
# Requisitos (Ubuntu/Debian): apt install android-sdk-platform-23 android-sdk-build-tools dalvik-exchange apksigner zipalign default-jdk
set -euo pipefail
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-/usr/lib/android-sdk}
JAR=$SDK/platforms/android-23/android.jar
BT=$SDK/build-tools/29.0.3
OUT=build; DIST=../dist
rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/assets/www" "$DIST"
# 1) copia o jogo
cp -r ../index.html ../style.css ../manifest.json ../js "$OUT/assets/www/"
mkdir -p "$OUT/assets/www/assets"
for d in characters backgrounds effects sounds music interface; do
  mkdir -p "$OUT/assets/www/assets/$d"; cp -r ../assets/$d/. "$OUT/assets/www/assets/$d/" 2>/dev/null || true
done
rm -rf "$OUT/assets/www/assets/characters/reference"   # originais não são usados no jogo
rm -rf "$OUT"/assets/www/assets/characters/*/poses "$OUT"/assets/www/assets/characters/*/moves   # tiras de produção/referência (o jogo usa sprites.png e effects.png)
# 2) recursos + R.java
"$BT/aapt" package -f -m -J "$OUT/gen" -M AndroidManifest.xml -S res -I "$JAR"
# 3) compila Java e converte para DEX
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -classpath "$JAR" -d "$OUT/classes" \
  src/com/streetchampions/game/*.java "$OUT"/gen/com/streetchampions/game/R.java
dalvik-exchange --dex --min-sdk-version=23 --output="$OUT/classes.dex" "$OUT/classes"
# 4) empacota
"$BT/aapt" package -f -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$JAR" -F "$OUT/unsigned.apk" -0 png -0 jpg -0 mp4
(cd "$OUT" && "$BT/aapt" add unsigned.apk classes.dex >/dev/null)
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
# 5) assina (mesma chave sempre, para permitir atualizar o app instalado)
KS=street-champions.keystore
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -alias sc -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass streetchampions -keypass streetchampions -dname "CN=Street Champions, O=Street Champions, C=BR"
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:streetchampions --key-pass pass:streetchampions --ks-key-alias sc \
  --out "$DIST/street-champions.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --print-certs "$DIST/street-champions.apk" | head -2
ls -lh "$DIST/street-champions.apk"
