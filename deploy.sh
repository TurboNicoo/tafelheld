#!/bin/sh
# Nieuwe versie online zetten: bouwnummer bijwerken, commit + push naar GitHub Pages (live binnen ~1 minuut).
# Geopende apps zien het nieuwe bouwnummer en verversen zichzelf.
set -e
cd "$(dirname "$0")"
BUILD=$(date +%Y%m%d-%H%M)
printf "window.BUILD = '%s';\n" "$BUILD" > build.js
printf '{"build":"%s"}\n' "$BUILD" > version.json
git add -A
git commit -m "${1:-Update Tafelheld} ($BUILD)" || echo "Niets nieuws om te committen."
git push origin main
echo "Online: https://turbonicoo.github.io/tafelheld/ (bouw $BUILD)"
