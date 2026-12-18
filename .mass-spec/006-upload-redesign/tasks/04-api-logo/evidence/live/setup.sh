#!/usr/bin/env bash
# Sets up accounts and organizations on the throwaway API (port 4100) for the 04-api-logo live checks.
set -euo pipefail
API=http://localhost:4100/api/v1
DIR=$(dirname "$0")
PSQL="docker exec template-nest-ai-postgres-1 psql -U app -d verify_04_logo -tAc"
PW='correct horse battery'
for who in ana caio duda eva solo lia; do
  curl -sf -o /dev/null -X POST $API/auth/register -H 'content-type: application/json' \
    -d "{\"name\":\"$who\",\"email\":\"$who@example.com\",\"password\":\"$PW\"}" || true
done
$PSQL "update users set email_verified = true"
for who in ana caio duda eva solo lia; do
  curl -sf -o /dev/null -c $DIR/$who.jar -X POST $API/auth/login -H 'content-type: application/json' \
    -d "{\"email\":\"$who@example.com\",\"password\":\"$PW\"}"
done
uid() { $PSQL "select id from users where email='$1@example.com'"; }
mkorg() { curl -sf -b $DIR/$1.jar -X POST $API/organizations -H 'content-type: application/json' -d "{\"name\":\"$2\"}" | python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])'; }
ACME=$(mkorg ana Acme); BETA=$(mkorg ana Beta); SOLO=$(mkorg solo Solo); LIAORG=$(mkorg lia Lia)
$PSQL "insert into organization_members(organization_id,user_id,role) values ('$ACME','$(uid caio)','admin'),('$ACME','$(uid duda)','member')"
printf 'ACME=%s\nBETA=%s\nSOLO=%s\nLIAORG=%s\n' $ACME $BETA $SOLO $LIAORG > $DIR/ids.env
cat $DIR/ids.env
