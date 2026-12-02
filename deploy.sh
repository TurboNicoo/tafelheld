#!/bin/sh
# Nieuwe versie online zetten: commit + push naar GitHub Pages (live binnen ~1 minuut).
set -e
cd "$(dirname "$0")"
git add -A
git commit -m "${1:-Update Tafelheld}" || echo "Niets nieuws om te committen."
git push origin main
echo "Online: https://turbonicoo.github.io/tafelheld/"
