#!/usr/bin/env bash
# CA-04 no commit da integração, sem o GitHub: um commit que só muda apps/api, e os
# comandos da matriz do CI com o --affected dele.
# Uso: affected.sh <clone do commit avaliado, com as dependências>
set -uo pipefail
clone=$1 tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
git clone -q --shared "$clone" "$tmp/r"; cd "$tmp/r" || exit 2
ln -s "$clone/node_modules" node_modules
export TURBO_TELEMETRY_DISABLED=1 TURBO_SCM_BASE=$(git rev-parse HEAD)
echo '// probe' >>apps/api/src/main.ts
git -c user.name=v -c user.email=v@example.com commit -qam probe --no-verify
echo "mudou: $(git diff --name-only HEAD^1 HEAD)"
bad=0
for i in 1 2 3 4; do
  out=$(./node_modules/.bin/turbo run test:e2e --affected --filter=web -- --shard=$i/4 2>&1)
  grep -q 'No tasks were executed' <<<"$out" && echo "Test (e2e web $i/4): No tasks were executed" || { echo "$out"; bad=1; }
done
tasks() { ./node_modules/.bin/turbo run "$@" --dry=json 2>/dev/null | python3 -c 'import json,sys; print(" ".join(t["taskId"] for t in json.load(sys.stdin)["tasks"]))'; }
api=$(tasks test:e2e --affected --filter=api); echo "Test (e2e api): $api"; grep -q 'api#test:e2e' <<<"$api" || bad=1
journey=$(tasks test:journey); echo "Test (journey), sem --affected: $journey"; grep -q 'web#test:journey' <<<"$journey" || bad=1
exit $bad
