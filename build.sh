#!/bin/bash
set -e
cd "$(dirname "$0")"

SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/usr/lib/android-sdk}}"
AJ=$(find "$SDK/platforms" -maxdepth 2 -name android.jar 2>/dev/null | sort -V | tail -1)
if [ -z "$AJ" ] || [ ! -f "$AJ" ]; then
  echo "FEHLER: android.jar nicht gefunden."
  echo "Debian/Ubuntu: sudo apt install openjdk-17-jdk aapt android-sdk-platform-26 zipalign apksigner"
  exit 1
fi
echo "Verwende android.jar: $AJ"

D8=$(command -v d8 || command -v dx || command -v dalvik-exchange || true)
if [ -z "$D8" ]; then
  echo "FEHLER: d8/dx/dalvik-exchange nicht gefunden."
  exit 1
fi
echo "Verwende dexer: $D8"

rm -rf gen classes out mizu.apk out/aligned.apk
mkdir -p gen classes out

echo "→ aapt package"
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$AJ" -J gen -F out/base.apk

echo "→ javac"
javac -encoding UTF-8 --release 8 -nowarn -cp "$AJ" -d classes \
  $(find gen src -name '*.java')

echo "→ dex"
if [[ "$D8" == *"d8"* ]]; then
  "$D8" --lib "$AJ" --output out/ $(find classes -name '*.class')
else
  "$D8" --dex --output=out/classes.dex classes
fi

echo "→ dex einfügen"
(cd out && aapt add base.apk classes.dex >/dev/null)

echo "→ zipalign"
zipalign -f 4 out/base.apk out/aligned.apk

if [ ! -f mizu.keystore ]; then
  echo "→ Keystore erzeugen"
  keytool -genkeypair -keystore mizu.keystore -storepass mizu1234 -keypass mizu1234 \
    -alias mizu -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Mizu" >/dev/null 2>&1
fi

echo "→ apksigner"
apksigner sign --ks mizu.keystore --ks-pass pass:mizu1234 --key-pass pass:mizu1234 \
  --out mizu.apk out/aligned.apk

echo ""
echo "✓ Gebaut: mizu.apk ($(du -h mizu.apk | cut -f1))"
echo "  Installieren: adb install -r mizu.apk"
