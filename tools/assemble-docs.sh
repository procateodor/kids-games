#!/bin/sh
# Docs 06 and 07 were assembled from tools/doc-parts/*.md and the level tables the generator wrote. Since D-120 every
# game's levels are hand-written (content/levels/<gameId>/) and the generator no longer writes those tables, so the
# two documents are kept as they were and this script only checks the voice lines.
set -e
cd "$(dirname "$0")/.."
node tools/build-levels.mjs --check
echo "docs 06 and 07 are kept as written (D-120); voice lines checked"
