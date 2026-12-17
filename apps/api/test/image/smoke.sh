#!/usr/bin/env bash
# Smoke test of the production image, run by the CI after `docker build`:
#   bash apps/api/test/image/smoke.sh <image>
# Checks what only the built image can tell: the release step applies the
# migrations with the production dependencies alone, the app boots and reaches
# the database, an invalid environment stops the boot, and SIGTERM ends the
# process with 0.
set -euo pipefail

IMAGE=${1:?Usage: bash apps/api/test/image/smoke.sh <image>}
ID=image-smoke-$$
NETWORK=$ID
POSTGRES=$ID-postgres
APP=$ID-app
PORT=${SMOKE_PORT:-4900}

ENVIRONMENT=(
  -e "DATABASE_URL=postgres://app:app@$POSTGRES:5432/app"
  -e SMTP_URL=smtp://localhost:1025
  -e MAIL_FROM=no-reply@example.com
  -e EMAIL_VERIFICATION_URL=https://app.example.com/verify-email
  -e PASSWORD_RESET_URL=https://app.example.com/reset-password
  -e ORGANIZATION_INVITATION_URL=https://app.example.com/accept-invitation
  -e ORGANIZATION_URL=https://app.example.com/organizations
  # The bucket is not reached at boot: an address nothing listens on will do.
  -e S3_ENDPOINT=http://localhost:9000
  -e S3_REGION=us-east-1
  -e S3_BUCKET=images
  -e S3_PUBLIC_URL=http://localhost:9000/images
  -e S3_FORCE_PATH_STYLE=true
  -e S3_ACCESS_KEY_ID=smoke
  -e S3_SECRET_ACCESS_KEY=smoke
  # Also loads the OpenAPI packages, off by default in production.
  -e OPENAPI_ENABLED=true
)

cleanup() {
  docker rm -f "$APP" "$POSTGRES" >/dev/null 2>&1 || true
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
# The version of docker-compose.yml and of production.
docker run -d --name "$POSTGRES" --network "$NETWORK" \
  -e POSTGRES_USER=app -e POSTGRES_PASSWORD=app -e POSTGRES_DB=app \
  postgres:19 >/dev/null
wait_for docker exec "$POSTGRES" pg_isready -h 127.0.0.1 -U app -d app ||
  fail 'PostgreSQL did not start'

migrate() {
  docker run --rm --network "$NETWORK" "${ENVIRONMENT[@]}" "$IMAGE" \
    node dist/database/migrate.cli.js
}

echo '1. Two release steps at once apply the migrations a single time'
# Without the lock of the command, both create the same tables and one fails.
migrate &
first=$!
migrate &
second=$!
wait "$first" || fail 'a release step failed'
wait "$second" || fail 'a concurrent release step failed'

echo '2. The release step finds nothing to do on a migrated database'
migrate || fail 'the release step failed on a migrated database'

echo '3. An invalid environment stops the boot'
# `timeout` ends the check if the app boots after all and keeps running.
output=$(timeout 30 docker run --name "$APP" --network "$NETWORK" "$IMAGE" 2>&1) &&
  code=0 || code=$?
[ "$code" = 1 ] || fail "the app exited with $code without its environment"
[[ $output == *'Config validation error'* ]] ||
  fail 'the boot did not name the invalid variables'
docker rm -f "$APP" >/dev/null

echo '4. The app boots and reaches the database'
docker run -d --name "$APP" --network "$NETWORK" -p "127.0.0.1:$PORT:4000" \
  "${ENVIRONMENT[@]}" "$IMAGE" >/dev/null
wait_for curl -fsS "http://127.0.0.1:$PORT/ready" || fail '/ready did not answer 200'
curl -fsS "http://127.0.0.1:$PORT/docs-json" >/dev/null ||
  fail '/docs-json did not answer 200'
user=$(docker exec "$APP" id -un) || fail 'could not read the user of the app'
[ "$user" = node ] || fail "the app runs as $user"

echo '5. SIGTERM ends the process with 0'
# Longer than the shutdown delay, 5 s in production.
docker stop -t 30 "$APP" >/dev/null
code=$(docker inspect --format '{{.State.ExitCode}}' "$APP")
[ "$code" = 0 ] || fail "the app exited with $code after SIGTERM"

echo 'The image passed the smoke test.'
