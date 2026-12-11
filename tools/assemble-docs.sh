#!/bin/sh
# Rebuilds the level files, the voice script and the two game documents from their sources.
# Docs 06 and 07 are generated: edit tools/doc-parts/*.md and tools/levels-source.mjs, not the docs.
set -e
cd "$(dirname "$0")/.."
node tools/build-levels.mjs
cat tools/doc-parts/06a.md content/levels/drumul-lui-tup/LEVELS.generated.md tools/doc-parts/06b.md > docs/06-game-drumul-lui-tup.md
cat tools/doc-parts/07a.md content/levels/balanta-lui-martinel/LEVELS.generated.md tools/doc-parts/07b.md > docs/07-game-balanta-lui-martinel.md
echo "docs 06 and 07 assembled"
