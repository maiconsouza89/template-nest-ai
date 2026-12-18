#!/usr/bin/env bash
# Exercises CA-13, CA-14 and CA-18 on the production image of the API, with a
# real RustFS (the version of docker-compose.yml) that stops answering: the
# container is paused, so connections hang until the S3Disk timeout.
#   bash bucket-down.sh <image> <ca-13|ca-14|ca-18>
# Leaves nothing behind: containers, network and files go on exit.
set -euo pipefail

IMAGE=${1:?image}
SCENARIO=${2:?scenario}
ID=bucket-down-$$
NETWORK=$ID; POSTGRES=$ID-postgres; RUSTFS=$ID-rustfs; APP=$ID-app
PORT=${PORT:-4910}; S3_PORT=${S3_PORT:-4912}
KEY=rustfs-verify; SECRET=rustfs-verify-secret; BUCKET=images
WORK=$(mktemp -d)
ENVIRONMENT=(
  -e "DATABASE_URL=postgres://app:app@$POSTGRES:5432/app"
  -e SMTP_URL=smtp://127.0.0.1:1025 -e MAIL_FROM=noreply@example.com
  -e EMAIL_VERIFICATION_URL=https://app.example.com/verify-email
  -e PASSWORD_RESET_URL=https://app.example.com/reset-password
  -e ORGANIZATION_INVITATION_URL=https://app.example.com/accept-invitation
  -e ORGANIZATION_URL=https://app.example.com/organizations
  -e "S3_ENDPOINT=http://$RUSTFS:9000" -e S3_REGION=us-east-1
  -e "S3_BUCKET=$BUCKET" -e "S3_PUBLIC_URL=http://127.0.0.1:$S3_PORT/$BUCKET"
  -e S3_FORCE_PATH_STYLE=true
  -e "S3_ACCESS_KEY_ID=$KEY" -e "S3_SECRET_ACCESS_KEY=$SECRET"
)
cleanup() {
  docker unpause "$RUSTFS" >/dev/null 2>&1 || true
  docker rm -f "$APP" "$POSTGRES" "$RUSTFS" >/dev/null 2>&1 || true
  docker network rm "$NETWORK" >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT
fail() { echo "FAILED: $1" >&2; docker logs "$APP" 2>&1 | tail -n 20 >&2 || true; exit 1; }
wait_for() { for _ in $(seq 60); do if "$@" >/dev/null 2>&1; then return 0; fi; sleep 1; done; return 1; }

docker network create "$NETWORK" >/dev/null
docker run -d --name "$POSTGRES" --network "$NETWORK" -e POSTGRES_USER=app \
  -e POSTGRES_PASSWORD=app -e POSTGRES_DB=app postgres:19 >/dev/null
docker run -d --name "$RUSTFS" --network "$NETWORK" -p "127.0.0.1:$S3_PORT:9000" \
  -e "RUSTFS_ACCESS_KEY=$KEY" -e "RUSTFS_SECRET_KEY=$SECRET" rustfs/rustfs:1.0.7 >/dev/null
wait_for docker exec "$POSTGRES" pg_isready -h 127.0.0.1 -U app -d app || fail postgres
wait_for docker exec "$RUSTFS" curl -fsS http://127.0.0.1:9000/health/ready || fail rustfs
docker exec -e "RC_HOST_local=http://$KEY:$SECRET@127.0.0.1:9000" "$RUSTFS" /bin/sh -ec "
  rc bucket create local/$BUCKET --ignore-existing
  echo '{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Principal\":\"*\",\"Action\":[\"s3:GetObject\"],\"Resource\":[\"arn:aws:s3:::$BUCKET/*\"]}]}' > /tmp/p.json
  rc bucket anonymous set-json /tmp/p.json local/$BUCKET" >/dev/null || fail bucket
docker run --rm --network "$NETWORK" "${ENVIRONMENT[@]}" "$IMAGE" node dist/database/migrate.cli.js >/dev/null
docker run -d --name "$APP" --network "$NETWORK" -p "127.0.0.1:$PORT:4000" \
  "${ENVIRONMENT[@]}" "$IMAGE" >/dev/null
wait_for curl -fsS "http://127.0.0.1:$PORT/ready" || fail 'app did not boot'

API=http://127.0.0.1:$PORT/api/v1
EMAIL=ana@example.com; PASSWORD=ana-password-1234
curl -fsS -X POST "$API/auth/register" -H 'Content-Type: application/json' \
  -d "{\"name\":\"Ana\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" >/dev/null
docker exec "$POSTGRES" psql -U app -d app -qc \
  "UPDATE users SET email_verified = true WHERE email = '$EMAIL'"
COOKIE=$(curl -fsS -o /dev/null -D - -X POST "$API/auth/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" | grep -io '__Host-sid=[^;]*')
docker exec -i "$APP" node --input-type=module -e "
  import sharp from 'sharp';
  process.stdout.write(await sharp({ create: { width: 600, height: 400, channels: 3, background: '#0a0' } }).jpeg().toBuffer());
" >"$WORK/photo.jpg"
upload() {
  curl -sS -o "$WORK/upload.json" -w '%{http_code}' -X PUT "$API/users/me/photo" \
    -H "Cookie: $COOKIE" -F "image=@$WORK/photo.jpg;type=image/jpeg"
}
photo_url() { curl -fsS "$API/users/me" -H "Cookie: $COOKIE" | sed -n 's/.*"photoUrl":\(null\|"[^"]*"\).*/\1/p'; }

[ "$(upload)" = 200 ] || fail "first upload: $(cat "$WORK/upload.json")"
BEFORE=$(photo_url)
echo "Given: Ana has a photo, photoUrl=$BEFORE"
docker pause "$RUSTFS" >/dev/null
echo "And: the bucket does not answer (RustFS container paused)"

case "$SCENARIO" in
  ca-13)
    start=$(date +%s)
    status=$(upload)
    echo "When: PUT /users/me/photo -> $status in $(( $(date +%s) - start )) s"
    echo "Body: $(cat "$WORK/upload.json")"
    [ "$status" = 503 ] || fail "expected 503"
    grep -q '"type":"/problems/storage_unavailable"' "$WORK/upload.json" || fail 'not storage_unavailable'
    AFTER=$(photo_url)
    echo "Then: GET /users/me photoUrl=$AFTER"
    [ "$AFTER" = "$BEFORE" ] || fail 'photoUrl changed'
    docker unpause "$RUSTFS" >/dev/null
    code=$(curl -s -o /dev/null -w '%{http_code}' "${BEFORE//\"/}")
    echo "And: the previous photo still downloads without a session -> $code"
    [ "$code" = 200 ] || fail 'previous photo gone'
    ;;
  ca-14)
    start=$(date +%s)
    status=$(curl -sS -o /dev/null -w '%{http_code}' -X DELETE "$API/users/me/photo" -H "Cookie: $COOKIE")
    echo "When: DELETE /users/me/photo -> $status in $(( $(date +%s) - start )) s"
    [ "$status" = 204 ] || fail 'expected 204'
    AFTER=$(photo_url)
    echo "Then: GET /users/me photoUrl=$AFTER"
    [ "$AFTER" = null ] || fail 'photoUrl not null'
    key=${BEFORE//\"/}; key=${key#http://127.0.0.1:$S3_PORT/$BUCKET/}
    line=$(docker logs "$APP" 2>&1 | grep 'Could not delete a stored file' | grep "\"key\":\"$key\"") || fail "no log line for $key"
    echo "And: the log has the warning line with the key $key:"
    echo "$line" | head -c 600; echo
    echo "$line" | grep -q '"level":40' || fail 'not a warn line'
    ;;
  ca-18)
    body=$(curl -sS -w ' HTTP %{http_code}' "http://127.0.0.1:$PORT/ready")
    echo "When: GET /ready -> $body"
    [[ $body == *' HTTP 200' ]] || fail 'expected 200'
    ;;
  *) fail "unknown scenario $SCENARIO" ;;
esac
echo "OK $SCENARIO"
