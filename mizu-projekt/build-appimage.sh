#!/bin/bash
set -e
cd "$(dirname "$0")"

command -v node >/dev/null || { echo "FEHLER: Node.js fehlt."; exit 1; }
[ -f icons/icon.png ] || { echo "FEHLER: icons/icon.png fehlt (512×512)."; exit 1; }

if [ ! -d node_modules ]; then
  echo "→ npm install (lädt Electron ~100 MB, einmalig)"
  npm install
fi

echo "→ electron-builder"
npm run build

echo ""
echo "✓ Gebaut:"
ls -1 dist/*.AppImage 2>/dev/null || echo "  (nichts in dist/ gefunden)"
