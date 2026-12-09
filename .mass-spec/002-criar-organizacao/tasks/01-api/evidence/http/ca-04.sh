#!/usr/bin/env bash
# CA-04: carla, email not verified -> 403 email_unverified; no organization saved.
source "$(dirname "$0")/lib.sh"
carla=$(register_owner carla Acme); cookie=$(login "$carla")
req GET /auth/me '' "$cookie" >/dev/null || true
before=$(organizations_count)
status=$(req POST /organizations '{"name":"Globex"}' "$cookie")
after=$(organizations_count)
echo "Dado: $carla logada, email não verificado"
echo "Quando: POST /organizations {\"name\":\"Globex\"} -> $status, content-type $(header content-type)"; body; echo
expect_status "$status" 403
python3 -c 'import json,sys; b=json.load(open(sys.argv[1])); assert b["type"]=="/problems/email_unverified" and b["status"]==403 and b["instance"]=="/api/v1/organizations", b' "$TMP/body"
echo "organizations antes: $before, depois: $after"
[ "$before" = "$after" ] || fail "gravou organização"
status=$(req POST /organizations '{"name":"Globex"}'); echo "Sem sessão -> $status"; expect_status "$status" 401
echo "OK: 403 email_unverified, nada gravado; 401 sem sessão"
