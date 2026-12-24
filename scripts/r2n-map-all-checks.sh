#!/usr/bin/env bash
# Runs every check the map needs, in order, and stops at the first one that fails.
#
#   scripts/r2n-map-all-checks.sh                       # whole map
#   scripts/r2n-map-all-checks.sh id-one,id-two /tmp/x  # also saves picture sheets for these things in /tmp/x
#
# Starts its own Vite server on port 5199 and stops it at the end.
set -euo pipefail
cd "$(dirname "$0")/.."
only="${1:-}"
shots="${2:-}"

echo "== typecheck"
npx tsc -b

echo "== tests"
npx vitest run

echo "== browser check"
npx vite --port 5199 --strictPort >/tmp/r2n-map-vite.log 2>&1 &
vite=$!
trap 'kill "$vite" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  curl -fs http://localhost:5199/ >/dev/null && break
  sleep 1
done

node scripts/r2n-map.mjs
node scripts/r2n-map.mjs --size laptop
if [ -n "$only" ] && [ -n "$shots" ]; then
  node scripts/r2n-map.mjs --only "$only" --shots "$shots/phone"
  node scripts/r2n-map.mjs --only "$only" --shots "$shots/laptop" --size laptop
  echo "Pictures saved in $shots. Look at them before you push."
fi
echo "== all checks passed"
