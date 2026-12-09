#!/usr/bin/env bash
# Exercises a scenario of 02-detalhe outside the tests: the fake API and the
# standalone server of the build on other ports, and curl as the browser.
# Usage: manual.sh <web dir> CA-05|CA-06|CA-07|CA-08
set -u
W=$1; CA=$2
FP=4917; WP=3917
API=http://127.0.0.1:$FP; WEB=http://localhost:$WP
(cd "$W" && PORT=$FP node test/fake-api.ts >/dev/null 2>&1) & F=$!
(cd "$W" && API_URL=$API PORT=$WP HOSTNAME=localhost node .next/standalone/apps/web/server.js >/dev/null 2>&1) & S=$!
cleanup() { pkill -P $F 2>/dev/null; pkill -P $S 2>/dev/null; kill $F $S 2>/dev/null; }
trap cleanup EXIT
for i in $(seq 1 60); do curl -sf $API/health >/dev/null && curl -s -o /dev/null $WEB/login && break; sleep 0.5; done
fail=0
check() { if grep -qF -- "$2" <<<"$1"; then echo "OK   contém: $2"; else echo "FALHA não contém: $2"; fail=1; fi; }
nocheck() { if grep -qF -- "$2" <<<"$1"; then echo "FALHA contém: $2"; fail=1; else echo "OK   não contém: $2"; fi; }
token() { curl -s -D - -o /dev/null -X POST $API/api/v1/auth/login -d "{\"email\":\"$1\",\"password\":\"$2\"}" | grep -i '^set-cookie' | sed -E 's/.*__Host-sid=([^;]*).*/\1/' | tr -d '\r'; }
get() { curl -s -b "__Host-Http-session=$1" "$WEB$2" | sed 's/<!-- -->//g'; }
create() { curl -s -X POST $API/__organizations -d "$1" | sed -E 's/.*"id":"([^"]*)".*/\1/'; }
ANA=$(token ana@example.com senha-da-ana-123); BIA=$(token bia@example.com senha-da-bia-123)
ACME=0198c0de-0000-7000-8000-000000000010
case $CA in
CA-05)
  echo "GET /organizations/$ACME como ana"
  H=$(get "$ANA" /organizations/$ACME)
  check "$H" '<h1 class="text-3xl font-semibold">Acme</h1>'
  check "$H" 'Seu papel: proprietário'
  ;;
CA-06)
  GLOBEX=$(create '{"name":"Globex","members":[{"email":"ana@example.com","role":"owner"}]}')
  for id in $GLOBEX 0198c0de-0000-7000-8000-0000000000ff abc; do
    echo "GET /organizations/$id como bia"
    H=$(get "$BIA" /organizations/$id)
    check "$H" 'Organização não encontrada'
    check "$H" '<meta name="robots" content="noindex"/>'
    nocheck "$H" 'Globex'
    nocheck "$H" 'Seu papel'
    echo "$H" | grep -o '<main.*</main>' | sed -E 's/<script.*//' | md5sum | sed 's/^/     hash do <main>: /'
  done
  ;;
CA-07)
  A=$(create '{"name":"Acme","members":[{"email":"ana@example.com","role":"owner","joinedAt":"2026-12-01T12:00:00.000Z"},{"email":"bia@example.com","role":"member"}]}')
  echo "GET /organizations/$A como ana"
  H=$(get "$ANA" /organizations/$A)
  check "$H" '<h2 id="organization-members" class="text-xl font-semibold">Membros</h2>'
  echo "$H" | grep -oE '<li[^>]*>.{0,400}</li>' | sed -E 's/<[^>]+>/ /g; s/ +/ /g' | sed 's/^/     linha: /'
  ROWS=$(echo "$H" | grep -oE '<li[^>]*><div class="flex flex-col"><span class="font-medium">[^<]*</span><span[^>]*>[^<]*· desde <time[^>]*>[^<]*</time>' | sed -E 's/<[^>]+>/ /g; s/ +/ /g')
  check "$ROWS" 'ana@example.com proprietário · desde 01/12/2026'
  check "$ROWS" 'bia@example.com membro'
  ;;
CA-08)
  M=$(python3 -c 'import json;print(json.dumps({"name":"Acme","members":[{"email":"ana@example.com","role":"owner"}]+[{"email":f"membro-{i:02d}@example.com","role":"member"} for i in range(1,21)]}))')
  A=$(create "$M")
  ALL=$(curl -s -b "__Host-sid=$ANA" "$API/api/v1/organizations/$A/members?limit=100")
  U20=$(python3 -c 'import json,sys;print(json.loads(sys.argv[1])["items"][19]["userId"])' "$ALL")
  E21=$(python3 -c 'import json,sys;print(json.loads(sys.argv[1])["items"][20]["email"])' "$ALL")
  echo "21 membros; userId do 20º: $U20; email do 21º: $E21"
  H=$(get "$ANA" /organizations/$A)
  N=$(echo "$H" | grep -oE '<li class="flex flex-wrap' | wc -l); echo "linhas na 1ª página: $N"; [ "$N" = 20 ] || fail=1
  check "$H" "href=\"/organizations/$A?membersCursor=$U20\">Mais membros</a>"
  H2=$(get "$ANA" "/organizations/$A?membersCursor=$U20")
  N2=$(echo "$H2" | grep -oE '<li class="flex flex-wrap' | wc -l); echo "linhas na 2ª página: $N2"; [ "$N2" = 1 ] || fail=1
  check "$H2" "$E21"
  nocheck "$H2" 'Mais membros</a>'
  ;;
esac
echo "resultado: $([ $fail = 0 ] && echo passou || echo falhou)"
exit $fail
