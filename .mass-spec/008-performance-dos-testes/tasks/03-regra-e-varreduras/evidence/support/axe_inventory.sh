#!/usr/bin/env bash
# Runs the whole e2e suite of the web, or the files given after the folder,
# with every reading of axe recorded in <folder>. The build has to be of the
# commit. From the root of the worktree:
#   axe_inventory.sh <folder> [files…]
#   axe_inventory.py <folder> > axe-inventory.md
set -euo pipefail
support=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"
AXE_INVENTORY_DIR=$(cd "$1" && pwd)
export AXE_INVENTORY_DIR
rm -f "$AXE_INVENTORY_DIR"/*.jsonl
shift
export NODE_OPTIONS="--import $support/axe_recorder.mjs"
cd apps/web
exec node_modules/.bin/playwright test "$@"
