# Helpers for the HTTP evidence of 01-api: a running API (API_URL, default
# http://localhost:4950) with the local Mailpit (MAILPIT_URL, default :8025).
set -euo pipefail
API=${API_URL:-http://localhost:4950}/api/v1
MAILPIT=${MAILPIT_URL:-http://localhost:8025}
RUN=$(date +%s%N)
PASSWORD='correct horse battery staple'
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

fail() { echo "FALHOU: $*" >&2; exit 1; }

# req METHOD PATH [JSON] [COOKIE] -> writes $TMP/headers and $TMP/body, echoes status
req() {
  local args=(-s -o "$TMP/body" -D "$TMP/headers" -w '%{http_code}' -X "$1" "$API$2" -H 'Content-Type: application/json')
  [ -n "${3:-}" ] && args+=(--data "$3")
  [ -n "${4:-}" ] && args+=(-H "Cookie: $4")
  curl "${args[@]}"
}
body() { cat "$TMP/body"; }
header() { grep -i "^$1:" "$TMP/headers" | head -1 | cut -d' ' -f2- | tr -d '\r'; }
expect_status() { [ "$1" = "$2" ] || { echo; body; fail "status $1, esperado $2"; }; }

# The token of the last email to $1 whose link has $2 in its path.
mail_token() {
  local id
  for _ in $(seq 1 30); do
    id=$(curl -s "$MAILPIT/api/v1/search?query=to:$1" | python3 -c 'import json,sys; m=json.load(sys.stdin)["messages"]; print(m[0]["ID"] if m else "")')
    [ -n "$id" ] && break; sleep 0.3
  done
  [ -n "$id" ] || fail "nenhum email para $1"
  curl -s "$MAILPIT/api/v1/message/$id" | python3 -c "import json,re,sys; t=json.load(sys.stdin)['Text']; print(re.search(r'$2\?token=([A-Za-z0-9_.~-]+)', t).group(1))"
}

# login EMAIL -> echoes the session cookie
login() {
  local status
  status=$(req POST /auth/login "{\"email\":\"$1\",\"password\":\"$PASSWORD\"}")
  expect_status "$status" 200
  header set-cookie | cut -d';' -f1
}

# register_owner NAME ORG -> registers NAME-<run>@example.com owning ORG, verifies the email, echoes the email
register_owner() {
  local email="$1-$RUN@example.com"
  expect_status "$(req POST /auth/register "{\"email\":\"$email\",\"password\":\"$PASSWORD\",\"organizationName\":\"$2\"}")" 201 >&2
  echo "$email"
}
verify_email() {
  expect_status "$(req POST /auth/email/verify "{\"token\":\"$(mail_token "$1" verify-email)\"}")" 200 >&2
}
organizations_count() {
  docker exec template-nest-ai-postgres-1 psql -U app -d app -tAc 'select count(*) from organizations'
}
