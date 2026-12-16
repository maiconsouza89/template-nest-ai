#!/usr/bin/env bash
# Exercises CA-06..CA-09 against the real API (dist/main.js) with a fresh
# PostgreSQL container and the Mailpit of docker compose. Usage: exercise.sh <CA-NN>
set -uo pipefail
API=${API:-http://127.0.0.1:4423/api/v1}
MAILPIT=${MAILPIT:-http://127.0.0.1:8025}
PASS='correct horse battery'
NEW='another long passphrase'
# A client IP per run (the API trusts X-Forwarded-For here), so the login and
# sign-up limits per IP do not mix runs.
XFF=${XFF:-10.$((RANDOM % 250)).$((RANDOM % 250)).$((RANDOM % 250))}
fail() { echo "FAIL: $*"; exit 1; }
ok() { echo "ok: $*"; }

# POST <path> <json> [cookie] -> prints "status" and keeps headers/body in files
post() {
  local cookie=${3:-}
  local args=(-s -o /tmp/claude-1000/s/933086915631/scratchpad/03v/body -D /tmp/claude-1000/s/933086915631/scratchpad/03v/headers -w '%{http_code}' -X POST -H 'Content-Type: application/json' --data "$2")
  [ -n "$cookie" ] && args+=(-H "Cookie: $cookie")
  args+=(-H "X-Forwarded-For: $XFF")
  curl "${args[@]}" "$API$1"
}
me() { curl -s -o /dev/null -w '%{http_code}' -H "Cookie: $1" "$API/users/me"; }
sid() { grep -i '^set-cookie: __Host-sid=' /tmp/claude-1000/s/933086915631/scratchpad/03v/headers | head -1 | sed -E 's/^[Ss]et-[Cc]ookie: //; s/;.*//' | tr -d '\r'; }
login() { post /auth/login "{\"email\":\"$1\",\"password\":\"$2\"}"; }

account() { # creates an account and prints its first session cookie
  local email=$1
  local s; s=$(post /auth/register "{\"email\":\"$email\",\"password\":\"$PASS\",\"organizationName\":\"Acme\"}")
  [ "$s" = 201 ] || [ "$s" = 200 ] || fail "register $email answered $s: $(cat /tmp/claude-1000/s/933086915631/scratchpad/03v/body)"
  s=$(login "$email" "$PASS"); [ "$s" = 200 ] || fail "login answered $s"
  sid
}

run=$(date +%s%N)
case "$1" in
CA-06)
  email="ca06-$run@example.com"
  A=$(account "$email"); login "$email" "$PASS" >/dev/null; B=$(sid)
  echo "session A: ${A:0:20}…  session B: ${B:0:20}…"
  s=$(post /users/me/password "{\"currentPassword\":\"$PASS\",\"newPassword\":\"$NEW\"}" "$A")
  [ "$s" = 204 ] || fail "change answered $s: $(cat /tmp/claude-1000/s/933086915631/scratchpad/03v/body)"; ok "POST /users/me/password -> 204"
  [ -s /tmp/claude-1000/s/933086915631/scratchpad/03v/body ] && fail "204 with a body"; ok "no body"
  A2=$(sid); [ -n "$A2" ] && [ "$A2" != "$A" ] || fail "no new cookie"; ok "Set-Cookie carries a new __Host-sid"
  [ "$(me "$A2")" = 200 ] || fail "new cookie of A not 200"; ok "A (new cookie): GET /users/me -> 200"
  [ "$(me "$A")" = 401 ] || fail "old cookie of A not 401"; ok "A (old cookie): GET /users/me -> 401"
  [ "$(me "$B")" = 401 ] || fail "B not 401"; ok "B: GET /users/me -> 401"
  [ "$(login "$email" "$NEW")" = 200 ] || fail "login with new not 200"; ok "login with the new password -> 200"
  [ "$(login "$email" "$PASS")" = 401 ] || fail "login with old not 401"; ok "login with the old password -> 401"
  ;;
CA-07)
  email="ca07-$run@example.com"
  A=$(account "$email")
  s=$(post /users/me/password "{\"currentPassword\":\"$PASS\",\"newPassword\":\"$NEW\"}" "$A")
  [ "$s" = 204 ] || fail "change answered $s"; ok "POST /users/me/password -> 204"
  sleep 2
  msgs=$(curl -s "$MAILPIT/api/v1/search?query=to:$email")
  echo "$msgs" | python3 -c '
import json,sys
m=json.load(sys.stdin)["messages"]
subjects=[x["Subject"] for x in m]
print("mailbox of the account:", subjects)
sys.exit(0 if "Sua senha foi alterada" in subjects else 1)' || fail "no 'Sua senha foi alterada' mail"
  ok "Mailpit has 'Sua senha foi alterada' for $email"
  ;;
CA-08)
  email="ca08-$run@example.com"
  A=$(account "$email"); login "$email" "$PASS" >/dev/null; B=$(sid)
  s=$(post /users/me/password "{\"currentPassword\":\"not the password\",\"newPassword\":\"$NEW\"}" "$A")
  [ "$s" = 422 ] || fail "change answered $s"; ok "POST /users/me/password (wrong current) -> 422"
  grep -i '^content-type:' /tmp/claude-1000/s/933086915631/scratchpad/03v/headers
  cat /tmp/claude-1000/s/933086915631/scratchpad/03v/body; echo
  python3 -c '
import json,sys
b=json.load(open(sys.argv[1]))
assert b["type"]=="/problems/invalid_password", b
assert b["title"]=="Unprocessable Entity", b
assert b["status"]==422 and b["detail"]=="The password is incorrect.", b
assert b["instance"]=="/api/v1/users/me/password" and b.get("requestId"), b' /tmp/claude-1000/s/933086915631/scratchpad/03v/body || fail "problem body differs from the contract"
  ok "problem body matches the contract"
  grep -qi '^set-cookie:' /tmp/claude-1000/s/933086915631/scratchpad/03v/headers && fail "422 sets a cookie"; ok "no Set-Cookie"
  [ "$(me "$A")" = 200 ] || fail "A not 200"; ok "A: GET /users/me -> 200"
  [ "$(me "$B")" = 200 ] || fail "B not 200"; ok "B: GET /users/me -> 200"
  [ "$(login "$email" "$PASS")" = 200 ] || fail "login with old not 200"; ok "login with the password of before -> 200"
  sleep 2
  n=$(curl -s "$MAILPIT/api/v1/search?query=to:$email" | python3 -c 'import json,sys; print(sum(1 for x in json.load(sys.stdin)["messages"] if x["Subject"]=="Sua senha foi alterada"))')
  [ "$n" = 0 ] || fail "a password-changed mail was sent"; ok "no 'Sua senha foi alterada' mail"
  ;;
CA-09)
  email="ca09-$run@example.com"
  A=$(account "$email")
  for i in $(seq 1 10); do
    if [ $((i % 2)) = 1 ]; then XFF=198.51.100.7; else XFF=198.51.100.8; fi
    s=$(XFF=$XFF post /users/me/password "{\"currentPassword\":\"wrong guess\",\"newPassword\":\"$NEW\"}" "$A")
    echo "call $i from $XFF -> $s"; [ "$s" = 422 ] || fail "call $i answered $s"
  done
  s=$(XFF=198.51.100.7 post /users/me/password "{\"currentPassword\":\"wrong guess\",\"newPassword\":\"$NEW\"}" "$A")
  echo "call 11 from 198.51.100.7 -> $s"; [ "$s" = 429 ] || fail "11th answered $s"
  ra=$(grep -i '^retry-after:' /tmp/claude-1000/s/933086915631/scratchpad/03v/headers | tr -d '\r'); echo "$ra"
  [ -n "$ra" ] || fail "no Retry-After"; ok "11th call -> 429 with Retry-After"
  ;;
*) fail "unknown scenario $1" ;;
esac
