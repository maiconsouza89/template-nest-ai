#!/usr/bin/env bash
# Exercises one scenario of 04-api-sessoes against the real API (built dist,
# PostgreSQL in a throwaway container). Usage: exercise.sh CA-NN
# Env: API (base URL), DATABASE_URL (for marking emails verified).
set -euo pipefail
SCENARIO=$1
API=${API:-http://127.0.0.1:4934}
BASE="$API/api/v1"
SESSIONS="$BASE/users/me/sessions"
RUN=$(date +%s%N)
CHROME='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
UNKNOWN='curl/8.5.0'
PASSWORD='correct horse battery'
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

fail() { echo "FAIL: $*"; exit 1; }

account() { # email name
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/auth/register" \
    -H 'Content-Type: application/json' \
    -d "{\"name\":\"$2\",\"email\":\"$1\",\"password\":\"$PASSWORD\"}")
  [[ $code == 201 || $code == 200 || $code == 204 ]] || fail "register $1: $code"
  psql "$DATABASE_URL" -qtAc "update users set email_verified = true where email = '$1'" >/dev/null
}

login() { # email user-agent ip -> prints the cookie (name=value)
  local headers="$WORK/h.$RANDOM"
  local code
  code=$(curl -s -o /dev/null -D "$headers" -w '%{http_code}' -X POST "$BASE/auth/login" \
    -H 'Content-Type: application/json' -H "User-Agent: $2" -H "X-Forwarded-For: $3" \
    -d "{\"email\":\"$1\",\"password\":\"$PASSWORD\"}")
  [[ $code == 200 ]] || fail "login $1: $code"
  grep -i '^set-cookie:' "$headers" | head -1 | sed -E 's/^[Ss]et-[Cc]ookie: *([^;]+);.*/\1/'
}

idof() { # cookie -> session id (SHA-256 of the token, base64url)
  printf '%s' "${1#*=}" | openssl dgst -sha256 -binary | basenc --base64url | tr -d '='
}

call() { # method url cookie -> prints "<status> <body>"
  local body="$WORK/b.$RANDOM"
  local code
  code=$(curl -s -o "$body" -w '%{http_code}' -X "$1" "$2" -H "Cookie: $3")
  echo "$code $(cat "$body")"
}

me() { curl -s -o /dev/null -w '%{http_code}' "$BASE/users/me" -H "Cookie: $1"; }

ana="ana.$RUN@example.com"
bia="bia.$RUN@example.com"

case $SCENARIO in
CA-10)
  account "$ana" Ana
  A=$(login "$ana" "$CHROME" 203.0.113.7)
  B=$(login "$ana" "$UNKNOWN" 198.51.100.9)
  out=$(call GET "$SESSIONS" "$B")
  echo "GET /users/me/sessions (browser B) -> $out"
  [[ ${out%% *} == 200 ]] || fail "status"
  body=${out#* }
  echo "$body" | jq -e --arg a "$(idof "$A")" --arg b "$(idof "$B")" '
    (.items | length) == 2
    and .items[0] == (.items[0] + {id: $b, current: true, browser: null, os: null})
    and .items[1] == (.items[1] + {id: $a, current: false, browser: "Chrome", os: "Windows"})
    and all(.items[]; (keys == ["browser","createdAt","current","id","lastActiveAt","os"]))' >/dev/null \
    || fail "list does not match the scenario"
  if grep -Eq '203\.0\.113\.7|198\.51\.100\.9|Mozilla|curl/' <<<"$body"; then fail "IP or user agent in the answer"; fi
  echo "OK: B first (current, null/null), A second (Chrome/Windows), six keys each, no IP nor user agent"
  ;;
CA-11)
  account "$ana" Ana
  A=$(login "$ana" "$CHROME" 203.0.113.7)
  B=$(login "$ana" "$CHROME" 203.0.113.8)
  out=$(call DELETE "$SESSIONS/$(idof "$B")" "$A")
  echo "DELETE /users/me/sessions/<id B> (browser A) -> status ${out%% *}, body '${out#* }'"
  [[ $out == "204 " ]] || fail "expected 204 without body"
  mb=$(me "$B"); ma=$(me "$A")
  echo "GET /users/me with B -> $mb; with A -> $ma"
  [[ $mb == 401 && $ma == 200 ]] || fail "B should get 401 and A 200"
  echo "OK"
  ;;
CA-12)
  account "$ana" Ana
  account "$bia" Bia
  A=$(login "$ana" "$CHROME" 203.0.113.7)
  B=$(login "$bia" "$CHROME" 203.0.113.9)
  first=$(call DELETE "$SESSIONS/$(idof "$B")" "$A")
  echo "Ana: DELETE /users/me/sessions/<id of Bia's session> -> $first"
  [[ ${first%% *} == 404 ]] && jq -e '.type == "/problems/session_not_found"' <<<"${first#* }" >/dev/null || fail "expected 404 session_not_found"
  mb=$(me "$B"); echo "GET /users/me with Bia's session -> $mb"; [[ $mb == 200 ]] || fail "Bia's session should go on"
  second=$(call DELETE "$SESSIONS/$(idof "$A")" "$A")
  echo "Ana: DELETE /users/me/sessions/<id of her own session> -> $second"
  [[ ${second%% *} == 400 ]] && jq -e '.type == "/problems/current_session"' <<<"${second#* }" >/dev/null || fail "expected 400 current_session"
  ma=$(me "$A"); echo "GET /users/me with Ana's session -> $ma"; [[ $ma == 200 ]] || fail "Ana's session should go on"
  echo "OK"
  ;;
CA-13)
  account "$ana" Ana
  A=$(login "$ana" "$CHROME" 203.0.113.7)
  B=$(login "$ana" "$CHROME" 203.0.113.8)
  C=$(login "$ana" "$UNKNOWN" 203.0.113.10)
  before=$(call GET "$SESSIONS" "$A")
  echo "before: $(jq -c '[.items[].id]' <<<"${before#* }")"
  [[ $(jq '.items | length' <<<"${before#* }") == 3 ]] || fail "expected three sessions before"
  out=$(call DELETE "$SESSIONS" "$A")
  echo "DELETE /users/me/sessions (browser A) -> status ${out%% *}, body '${out#* }'"
  [[ $out == "204 " ]] || fail "expected 204 without body"
  after=$(call GET "$SESSIONS" "$A")
  echo "GET /users/me/sessions after -> $after"
  jq -e --arg a "$(idof "$A")" '[.items[].id] == [$a]' <<<"${after#* }" >/dev/null || fail "only A should be listed"
  echo "GET /users/me with B -> $(me "$B"); with C -> $(me "$C")"
  [[ $(me "$B") == 401 && $(me "$C") == 401 ]] || fail "B and C should get 401"
  echo "OK"
  ;;
CONTRACT)
  account "$ana" Ana
  A=$(login "$ana" "$CHROME" 203.0.113.7)
  bad=$(call DELETE "$SESSIONS/not-a-session" "$A"); echo "malformed id -> $bad"
  [[ ${bad%% *} == 400 ]] && jq -e '.type == "/problems/validation_error"' <<<"${bad#* }" >/dev/null || fail "malformed"
  hex=$(call DELETE "$SESSIONS/9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08" "$A"); echo "hex id -> ${hex%% *}"
  [[ ${hex%% *} == 400 ]] || fail "hex"
  unknown=$(call DELETE "$SESSIONS/YDA64iuZiGG847KPM-7BvnWKITyGyTwHbb6fVYwRx1I" "$A"); echo "unknown well-formed id -> $unknown"
  [[ ${unknown%% *} == 404 ]] || fail "unknown"
  for m in "GET $SESSIONS" "DELETE $SESSIONS" "DELETE $SESSIONS/YDA64iuZiGG847KPM-7BvnWKITyGyTwHbb6fVYwRx1I"; do
    c=$(curl -s -o /dev/null -w '%{http_code}' -X ${m%% *} "${m#* }"); echo "no session: $m -> $c"; [[ $c == 401 ]] || fail "401"
  done
  echo "OK"
  ;;
*) fail "unknown scenario $SCENARIO" ;;
esac
