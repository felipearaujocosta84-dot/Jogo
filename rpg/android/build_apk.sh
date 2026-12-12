#!/usr/bin/env bash
# Gera o APK do jogo (WebView em tela cheia com o jogo dentro de assets/www).
# Ferramentas (Ubuntu/Debian): sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openjdk-17-jdk python3-pil
# Uso: android/build_apk.sh [saida.apk]
#   Chave de assinatura: $KEYSTORE (padrao android/release.keystore, criada se nao existir), senha $KS_PASS.
#   GUARDE a chave: atualizacoes do app precisam ser assinadas com a MESMA chave.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; GAME="$(dirname "$HERE")"
OUT="${1:-$GAME/../cronicas-de-aurora.apk}"
ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
KEYSTORE="${KEYSTORE:-$HERE/release.keystore}"; KS_PASS="${KS_PASS:-aurora123}"
B="$(mktemp -d)"; trap 'rm -rf "$B"' EXIT

# 1) jogo -> assets/www (so o que roda: os dados das imagens ja estao embutidos em js/data)
mkdir -p "$B/assets/www"
cp -r "$GAME/index.html" "$GAME/css" "$GAME/js" "$GAME/vendor" "$B/assets/www/"

# 2) icone
python3 "$HERE/make_icon.py" "$GAME/assets/portraits/hero.png" "$B/res" >/dev/null

# 3) Java -> dex
mkdir -p "$B/classes"
javac -nowarn --release 8 -classpath "$ANDROID_JAR" -d "$B/classes" $(find "$HERE/src" -name '*.java') 2>&1 | grep -v "bootstrap\|^1 warning\|obsolete\|-Xlint" || true
dalvik-exchange --dex --min-sdk-version=21 --output="$B/classes.dex" "$B/classes"

# 4) empacota, alinha e assina
aapt package -f -M "$HERE/AndroidManifest.xml" -S "$B/res" -A "$B/assets" -I "$ANDROID_JAR" -F "$B/unsigned.apk"
(cd "$B" && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$B/unsigned.apk" "$B/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias aurora \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Cronicas de Aurora" 2>&1 | grep -v "Picked up" || true
fi
apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --ks-key-alias aurora --out "$OUT" "$B/aligned.apk"
apksigner verify --print-certs "$OUT" | grep -v "Picked up" | head -2
echo "APK: $OUT ($(du -h "$OUT" | cut -f1))"
