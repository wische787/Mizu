#!/bin/bash
set -e
cd "$(dirname "$0")"

echo "══════ APK ══════"
bash build.sh

echo ""
echo "══════ AppImage ══════"
bash build-appimage.sh

echo ""
echo "══════ Ergebnis ══════"
ls -lh mizu.apk dist/*.AppImage 2>/dev/null
