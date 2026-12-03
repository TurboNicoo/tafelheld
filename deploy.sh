#!/bin/sh
# Nieuwe versie online zetten op Cloudflare Pages (https://tafelheld-e75.pages.dev, live binnen ~1 minuut).
# Bouwnummer bijwerken, dist/ bouwen, uploaden; daarna commit + push naar de (privé) GitHub-repo als back-up.
# Geopende apps zien het nieuwe bouwnummer en verversen zichzelf.
set -e
cd "$(dirname "$0")"
BUILD=$(date +%Y%m%d-%H%M)
printf "window.BUILD = '%s';\n" "$BUILD" > build.js
printf '{"build":"%s"}\n' "$BUILD" > version.json
./build-dist.sh >/dev/null
npx --yes wrangler@4 pages deploy dist --project-name tafelheld --branch main --commit-dirty=true </dev/null 2>&1 | grep -E "Success|complete|ERROR|✘" || true
git add -A
git commit -q -m "${1:-Update Tafelheld} ($BUILD)" || echo "Niets nieuws om te committen."
git push -q origin main || echo "Let op: back-up naar GitHub mislukt (app staat wel online)."
echo "Online: https://tafelheld-e75.pages.dev/ (bouw $BUILD)"
