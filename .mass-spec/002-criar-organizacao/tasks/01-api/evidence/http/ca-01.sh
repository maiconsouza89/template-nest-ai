#!/usr/bin/env bash
# CA-01: ana, verified, creates "  Globex  " -> 201 Globex/owner; GET lists it as owner.
source "$(dirname "$0")/lib.sh"
ana=$(register_owner ana Acme); verify_email "$ana"; cookie=$(login "$ana")
echo "Dado: $ana logada, email verificado"
status=$(req POST /organizations '{"name":"  Globex  "}' "$cookie")
echo "Quando: POST /organizations {\"name\":\"  Globex  \"} -> $status"; body; echo
expect_status "$status" 201
python3 -c 'import json,sys; b=json.load(open(sys.argv[1])); assert b["name"]=="Globex" and b["role"]=="owner" and set(b)=={"id","name","role","createdAt","updatedAt"}, b' "$TMP/body"
id=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["id"])' "$TMP/body")
status=$(req GET /organizations '' "$cookie"); expect_status "$status" 200
echo "E: GET /organizations -> $status"; body; echo
python3 -c 'import json,sys; items=json.load(open(sys.argv[1]))["items"]; assert [i["role"] for i in items if i["id"]==sys.argv[2]]==["owner"], items' "$TMP/body" "$id"
echo "OK: 201 Globex owner, listada com role owner"
