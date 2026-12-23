#!/usr/bin/env bash
# An isolated copy of the commit of the worktree, to break the code without
# touching the worktree. Prints its folder.
# Usage: copy.sh <empty or missing folder>
set -euo pipefail
copy=$1
rm -rf "$copy"
mkdir -p "$copy"
git archive HEAD | tar x -C "$copy"
# Hard links: nothing here writes to a file of node_modules.
cp -al node_modules "$copy/node_modules"
cp -al apps/web/node_modules "$copy/apps/web/node_modules"
cp -al apps/api/node_modules "$copy/apps/api/node_modules"
echo "$copy"
