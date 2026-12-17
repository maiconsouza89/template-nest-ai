#!/usr/bin/env bash
# Smoke test of the production image, run by the CI after `docker build`:
#   bash apps/api/test/image/smoke.sh <image>
# Checks what only the built image can tell: the release step applies the
# migrations with the production dependencies alone, the app boots and reaches
# the database, it processes an uploaded image with `sharp` and stores it in a
# RustFS bucket, an invalid environment stops the boot, and SIGTERM ends the
# process with 0.
set -euo pipefail

IMAGE=${1:?Usage: bash apps/api/test/image/smoke.sh <image>}
ID=image-smoke-$$
NETWORK=$ID
POSTGRES=$ID-postgres
RUSTFS=$ID-rustfs
APP=$ID-app
PORT=${SMOKE_PORT:-4900}
S3_PORT=${SMOKE_S3_PORT:-4902}
# The version of docker-compose.yml and of the tests.
RUSTFS_IMAGE=rustfs/rustfs:1.0.7
S3_ACCESS_KEY=rustfs-smoke
S3_SECRET_KEY=rustfs-smoke-secret
BUCKET=images
WORK=$(mktemp -d)

ENVIRONMENT=(
  -e "DATABASE_URL=postgres://app:app@$POSTGRES:5432/app"
  -e SMTP_URL=smtp://localhost:1025
  -e MAIL_FROM=no-reply@example.com
  -e EMAIL_VERIFICATION_URL=https://app.example.com/verify-email
  -e PASSWORD_RESET_URL=https://app.example.com/reset-password
  -e ORGANIZATION_INVITATION_URL=https://app.example.com/accept-invitation
  -e ORGANIZATION_URL=https://app.example.com/organizations
  # The app reaches RustFS by its name on the network; this script downloads
  # the images from the port published on the host.
  -e "S3_ENDPOINT=http://$RUSTFS:9000"
  -e S3_REGION=us-east-1
  -e "S3_BUCKET=$BUCKET"
  -e "S3_PUBLIC_URL=http://127.0.0.1:$S3_PORT/$BUCKET"
  -e S3_FORCE_PATH_STYLE=true
  -e "S3_ACCESS_KEY_ID=$S3_ACCESS_KEY"
  -e "S3_SECRET_ACCESS_KEY=$S3_SECRET_KEY"
  # Also loads the OpenAPI packages, off by default in production.
  -e OPENAPI_ENABLED=true
)

cleanup() {
  docker rm -f "$APP" "$POSTGRES" "$RUSTFS" >/dev/null 2>&1 || true
  docker network rm "$NETWORK" >/dev/null 2>&1 || true
  rm -rf "$WORK"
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
docker run -d --name "$RUSTFS" --network "$NETWORK" \
  -p "127.0.0.1:$S3_PORT:9000" \
  -e "RUSTFS_ACCESS_KEY=$S3_ACCESS_KEY" -e "RUSTFS_SECRET_KEY=$S3_SECRET_KEY" \
  "$RUSTFS_IMAGE" >/dev/null
wait_for docker exec "$POSTGRES" pg_isready -h 127.0.0.1 -U app -d app ||
  fail 'PostgreSQL did not start'
wait_for docker exec "$RUSTFS" curl -fsS http://127.0.0.1:9000/health/ready ||
  fail 'RustFS did not start'
# The bucket and its public read, with the commands of docker-compose.yml.
docker exec \
  -e "RC_HOST_local=http://$S3_ACCESS_KEY:$S3_SECRET_KEY@127.0.0.1:9000" \
  "$RUSTFS" /bin/sh -ec "
    rc bucket create local/$BUCKET --ignore-existing
    echo '{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":\"*\",\"Action\":[\"s3:GetObject\"],\"Resource\":[\"arn:aws:s3:::$BUCKET/*\"]}]}' > /tmp/policy.json
    rc bucket anonymous set-json /tmp/policy.json local/$BUCKET
  " >/dev/null || fail 'could not create the bucket'

# Runs a script with `sharp` in the running app, so the runner needs no image
# tool: stdin and stdout are the bytes in and out.
with_sharp() {
  docker exec -i "$APP" node --input-type=module -e "
    import sharp from 'sharp';
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    const input = Buffer.concat(chunks);
    $1
  "
}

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

echo '5. A verified account uploads a JPEG, stored as a WebP of 256x256'
API=http://127.0.0.1:$PORT/api/v1
EMAIL=smoke@example.com
PASSWORD=smoke-password-1234
# The sign-up answers without SMTP: a failed email only goes to the log.
curl -fsS -X POST "$API/auth/register" -H 'Content-Type: application/json' \
  -d "{\"name\":\"Smoke\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" \
  >/dev/null || fail 'the sign-up failed'
docker exec "$POSTGRES" psql -U app -d app -qc \
  "UPDATE users SET email_verified = true WHERE email = '$EMAIL'" ||
  fail 'could not verify the email'
cookie=$(curl -fsS -o /dev/null -D - -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" |
  grep -io '__Host-sid=[^;]*') || fail 'the login set no session cookie'
with_sharp "process.stdout.write(await sharp({ create: { width: 600, height: 400, channels: 3, background: '#c00' } }).jpeg().toBuffer());" \
  </dev/null >"$WORK/photo.jpg" || fail 'could not make the JPEG'
status=$(curl -sS -o "$WORK/upload.json" -w '%{http_code}' -X PUT \
  "$API/users/me/photo" -H "Cookie: $cookie" \
  -F "image=@$WORK/photo.jpg;type=image/jpeg") || fail 'the upload failed'
[ "$status" = 200 ] || fail "the upload answered $status: $(cat "$WORK/upload.json")"
photo_url=$(sed -n 's/.*"photoUrl":"\([^"]*\)".*/\1/p' "$WORK/upload.json")
[ -n "$photo_url" ] || fail 'the upload answered no photoUrl'
# Without the session, as a browser downloads it.
curl -fsS "$photo_url" -o "$WORK/photo.webp" ||
  fail "could not download $photo_url"
stored=$(with_sharp "const { format, width, height } = await sharp(input).metadata(); console.log(format + ' ' + width + 'x' + height);" \
  <"$WORK/photo.webp") || fail 'could not read the stored photo'
[ "$stored" = 'webp 256x256' ] || fail "the stored photo is $stored"

echo '6. SIGTERM ends the process with 0'
# Longer than the shutdown delay, 5 s in production.
docker stop -t 30 "$APP" >/dev/null
code=$(docker inspect --format '{{.State.ExitCode}}' "$APP")
[ "$code" = 0 ] || fail "the app exited with $code after SIGTERM"

echo 'The image passed the smoke test.'
