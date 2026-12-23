#!/usr/bin/env bash
# Verifier, CA-27: the job exists, `CI passed` needs it, and it also runs when
# only the API changes. Usage: verify-affected.sh <installed clone of the evaluated commit>
set -euo pipefail
clone=$1 tmp=$(mktemp -d)
grep -nE "layer: journey|task: test:journey|AFFECTED:.*journey|needs: \[changes|name: Test \(" .github/workflows/ci.yml
git clone -q --shared "$clone" "$tmp/r"; cd "$tmp/r"; ln -s "$clone/node_modules" node_modules
base=$(git rev-parse HEAD); echo '// probe' >>apps/api/src/main.ts
git -c user.name=v -c user.email=v@example.com commit -qam probe --no-verify
tasks() { TURBO_TELEMETRY_DISABLED=1 TURBO_SCM_BASE=$base ./node_modules/.bin/turbo run test:journey "$@" --dry=json 2>/dev/null | python3 -c 'import json,sys; print([t["taskId"] for t in json.load(sys.stdin)["tasks"]])'; }
echo "only apps/api changed, with --affected: $(tasks --affected)"
echo "only apps/api changed, as the job runs it: $(tasks)"
tasks | grep -q "web#test:journey"
