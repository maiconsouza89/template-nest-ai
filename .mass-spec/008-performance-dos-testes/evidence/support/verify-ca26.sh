#!/usr/bin/env bash
# Verifier of the integration, CA-26, from the root. Copy of the one of the task 08, with the paths of the root. Only reads the development environment.
# Usage: verify-ca26.sh <clone>, a disposable clone of the evaluated commit,
# installed and built, where the `.env` files are planted.
set -uo pipefail
clone=$1 log=$(mktemp) fail=0
dev() {
  docker exec template-nest-ai-postgres-1 pg_dump -U app -d app --data-only | grep -v restrict | tee >(md5sum | sed 's/ .*//; s/^/database, md5 of the data: /' >&2) | awk '/^COPY public/{t=$2; n=0; r=1; next} /^\\\.$/{if (r) printf "%s=%d ", t, n; r=0} r{n++} END{print ""}'
  echo "mailbox: $(curl -s 'http://localhost:8025/api/v1/messages?limit=1' | grep -o '"total":[0-9]*')"
  echo "bucket files: $(docker exec template-nest-ai-rustfs-1 find /data -type f -path '*template-nest-ai-images*' | sort | md5sum | cut -c1-32)"
}
left() {
  echo "journey containers: $(docker ps -aq --filter label=com.docker.compose.project | xargs -r docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' | grep -c '^journey-')"
  echo "journey networks: $(docker network ls --format '{{.Name}}' | grep -c '^journey-')"
  echo "volumes: $(docker volume ls -q | sort | md5sum | cut -c1-32)"
  echo "journey processes: $(pgrep -fc 'node test/journey/run[.]ts|template-nest-ai/apps/api/dist/main.js|clone2?/apps/api/dist/main.js')"
}
state() { { dev; left; } 2>&1 | sort; }
same() { diff <(echo "$before") <(state) && echo 'same as before' || { echo CHANGED; fail=1; }; }

echo '## before'; before=$(state); echo "$before"

echo '## pnpm test:journey'
pnpm test:journey >"$log" 2>&1 & pid=$!
until grep -q 'Running 3 tests' "$log" || ! kill -0 $pid 2>/dev/null; do sleep 0.1; done
api=$(pgrep -f 'template-nest-ai/apps/api/dist/main.js' | head -1)
echo 'environment of the running API:'
tr '\0' '\n' <"/proc/$api/environ" | grep -E '^(DATABASE_URL|SMTP_URL|S3_ENDPOINT|S3_BUCKET)='
echo "ports of the journey containers: $(docker ps --filter name=journey- --format '{{.Ports}}' | paste -sd' ')"
wait $pid; code=$?; [ $code = 0 ] || fail=1
echo "exit $code"; grep -oE '✓.*|[0-9]+ passed.*' "$log" | grep -E 'CA-|passed'
echo '## after'; same

echo '## with .env files and a shell that point to an unreachable database and to a mailbox of nobody'
printf 'DATABASE_URL=postgres://x:x@127.0.0.1:1/x\nSMTP_URL=smtp://127.0.0.1:1\nPORT=1\n' | tee "$clone/.env" "$clone/apps/api/.env" "$clone/apps/web/.env" >/dev/null
(cd "$clone" && DATABASE_URL=postgres://x:x@127.0.0.1:1/x SMTP_URL=smtp://127.0.0.1:1 pnpm --filter web test:journey) >"$log" 2>&1; code=$?
rm "$clone/.env" "$clone/apps/api/.env" "$clone/apps/web/.env"; [ $code = 0 ] || fail=1
echo "exit $code"; grep -oE '[0-9]+ (passed|failed).*' "$log"

echo '## SIGINT in the middle of the tests'
(cd "$clone" && pnpm --filter web test:journey) >"$log" 2>&1 & pid=$!
until grep -q 'Running 3 tests' "$log" || ! kill -0 $pid 2>/dev/null; do sleep 0.1; done; sleep 2
echo "journey containers running: $(docker ps --format '{{.Names}}' | grep -c '^journey-')"
kill -INT "$(pgrep -f '^node test/journey/run.ts')"; wait $pid; echo "exit of pnpm $?"
echo '## after the interruption'; same
exit $fail
