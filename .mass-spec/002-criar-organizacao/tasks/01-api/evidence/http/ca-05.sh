#!/usr/bin/env bash
# CA-05: after 10 creations in 10 minutes, the 11th -> 429 too_many_requests, Retry-After 600.
source "$(dirname "$0")/lib.sh"
ana=$(register_owner ana Acme); verify_email "$ana"; cookie=$(login "$ana")
for i in $(seq 1 10); do
  status=$(req POST /organizations "{\"name\":\"Org $i\"}" "$cookie"); expect_status "$status" 201
done
echo "Dado: $ana criou 10 organizações (10 x 201)"
status=$(req POST /organizations '{"name":"Globex"}' "$cookie")
echo "Quando: POST /organizations {\"name\":\"Globex\"} -> $status, Retry-After $(header retry-after), content-type $(header content-type)"; body; echo
expect_status "$status" 429
python3 -c 'import json,sys; b=json.load(open(sys.argv[1])); assert b["type"]=="/problems/too_many_requests" and b["instance"]=="/api/v1/organizations", b' "$TMP/body"
[ "$(header retry-after)" = 600 ] || fail "Retry-After $(header retry-after), esperado 600"
echo "OK: 429 too_many_requests, Retry-After 600"
