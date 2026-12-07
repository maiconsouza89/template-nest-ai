#!/usr/bin/env bash
# Smoke test of the production image, run by the CI after `docker build`:
#   bash apps/web/test/image/smoke.sh <image>
# Checks what only the built image can tell: an invalid environment stops the
# boot, the standalone server serves the pages and reaches the API, it runs
# as an unprivileged user, and SIGTERM ends the process.
set -euo pipefail

IMAGE=${1:?Usage: bash apps/web/test/image/smoke.sh <image>}
ID=web-image-smoke-$$
NETWORK=$ID
API=$ID-api
APP=$ID-app
PORT=${SMOKE_PORT:-3900}
# Only for this test: the base64 of 32 bytes, and of 16.
SESSION_SECRET=$(head -c 32 /dev/zero | base64)
SHORT_SESSION_SECRET=$(head -c 16 /dev/zero | base64)
FAKE_API=$(cd "$(dirname "$0")/.." && pwd)/fake-api.ts

cleanup() {
  docker rm -f "$APP" "$API" >/dev/null 2>&1 || true
  docker network rm "$NETWORK" >/dev/null 2>&1 || true
}
trap cleanup EXIT

fail() {
  echo "FAILED: $1" >&2
  docker logs "$APP" 2>&1 | tail -n 30 >&2 || true
  exit 1
}

# Retries `$@` once a second, for 30 seconds.
wait_for() {
  for _ in $(seq 30); do
    if "$@" >/dev/null 2>&1; then return 0; fi
    sleep 1
  done
  return 1
}

docker network create "$NETWORK" >/dev/null
# The fake API of the tests, run by the Node.js of the image itself.
docker run -d --name "$API" --network "$NETWORK" \
  -v "$FAKE_API:/fake-api.ts:ro" -e PORT=4000 -e HOST=0.0.0.0 \
  "$IMAGE" node /fake-api.ts >/dev/null
wait_for docker exec "$API" node -e \
  "fetch('http://127.0.0.1:4000/health').then((r) => process.exit(r.ok ? 0 : 1))" ||
  fail 'the fake API did not start'

echo '1. An invalid environment stops the boot'
# `timeout` ends the check if the app boots after all and keeps running.
output=$(timeout 30 docker run --name "$APP" --network "$NETWORK" "$IMAGE" 2>&1) &&
  code=0 || code=$?
[ "$code" = 1 ] || fail "the app exited with $code without its environment"
[[ $output == *'API_URL'* ]] || fail 'the boot did not name API_URL'
docker rm -f "$APP" >/dev/null

echo '2. An invalid SESSION_SECRET stops the boot'
output=$(timeout 30 docker run --name "$APP" --network "$NETWORK" \
  -e "API_URL=http://$API:4000" -e "SESSION_SECRET=$SHORT_SESSION_SECRET" \
  "$IMAGE" 2>&1) && code=0 || code=$?
[ "$code" = 1 ] || fail "the app exited with $code with a SESSION_SECRET of 16 bytes"
[[ $output == *'SESSION_SECRET'* ]] || fail 'the boot did not name SESSION_SECRET'
docker rm -f "$APP" >/dev/null

echo '3. The app serves the pages and reaches the API'
docker run -d --name "$APP" --network "$NETWORK" -p "127.0.0.1:$PORT:3000" \
  -e "API_URL=http://$API:4000" -e "SESSION_SECRET=$SESSION_SECRET" \
  "$IMAGE" >/dev/null
wait_for curl -fsS "http://127.0.0.1:$PORT/" || fail '/ did not answer 200'
health=$(curl -fsS "http://127.0.0.1:$PORT/health") ||
  fail '/health did not answer 200'
[[ $health == *'API no ar'* ]] || fail '/health did not show the API up'
[[ $health == *'Banco de dados no ar'* ]] ||
  fail '/health did not show the database up'

echo '4. The app runs as an unprivileged user'
user=$(docker exec "$APP" id -un) || fail 'could not read the user of the app'
[ "$user" = node ] || fail "the app runs as $user"

echo '5. SIGTERM ends the process with 143'
# The standalone server finishes the requests in flight and exits with
# 128 + 15, the code of a process ended by the signal.
docker stop -t 30 "$APP" >/dev/null
code=$(docker inspect --format '{{.State.ExitCode}}' "$APP")
[ "$code" = 143 ] || fail "the app exited with $code after SIGTERM"

echo 'The image passed the smoke test.'
