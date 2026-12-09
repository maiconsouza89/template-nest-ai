#!/usr/bin/env bash
# CA-03: a blank name -> 400 validation_error on `name`; no organization saved.
source "$(dirname "$0")/lib.sh"
ana=$(register_owner ana Acme); verify_email "$ana"; cookie=$(login "$ana")
before=$(organizations_count)
status=$(req POST /organizations '{"name":"   "}' "$cookie")
after=$(organizations_count)
echo "Quando: POST /organizations {\"name\":\"   \"} -> $status, content-type $(header content-type)"; body; echo
expect_status "$status" 400
[ "$(header content-type)" = "application/problem+json; charset=utf-8" ] || header content-type | grep -q '^application/problem+json' || fail "content-type"
python3 -c 'import json,sys; b=json.load(open(sys.argv[1])); assert b["type"]=="/problems/validation_error" and b["instance"]=="/api/v1/organizations" and [e["path"] for e in b["errors"]]==["name"], b' "$TMP/body"
echo "organizations antes: $before, depois: $after"
[ "$before" = "$after" ] || fail "gravou organização"
status=$(req POST /organizations "{\"name\":\"$(printf 'a%.0s' $(seq 1 101))\"}" "$cookie")
echo "101 caracteres -> $status $(body)"; expect_status "$status" 400
echo "OK: 400 validation_error em name, nada gravado"
