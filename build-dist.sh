#!/bin/sh
# Bouwt dist/ voor Cloudflare Pages: alleen de app-bestanden, het spraakmodel in stukken (< 25 MB per bestand).
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
rsync -a --exclude .git --exclude dist --exclude '*.sh' --exclude README.md --exclude .gitignore --exclude .DS_Store --exclude .env --exclude stem-bron --exclude stem-v4 --exclude '*.py' \
  --exclude vendor/model-nl.tar.gz ./ dist/
python3 - <<'PY'
src = 'vendor/model-nl.tar.gz'; size = 20_000_000
data = open(src, 'rb').read(); n = 0
for i in range(0, len(data), size):
    open(f'dist/vendor/model-nl.part{n}', 'wb').write(data[i:i + size]); n += 1
open('dist/vendor/model-nl.parts.json', 'w').write('{"n": %d}' % n)
PY
cat > dist/_headers <<'H'
/*
  X-Robots-Tag: noindex, nofollow, noimageindex
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Permissions-Policy: microphone=(self), camera=(), geolocation=()
/sw.js
  Cache-Control: no-cache
/version.json
  Cache-Control: no-store
/build.js
  Cache-Control: no-cache
H
echo "dist/ klaar"
