#!/usr/bin/env bash
# CA-02: bia signs up from an invitation of Acme, leaves it, creates Initech.
source "$(dirname "$0")/lib.sh"
ana=$(register_owner ana Acme); verify_email "$ana"; anaCookie=$(login "$ana")
req GET /organizations '' "$anaCookie" >/dev/null
acme=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["items"][0]["id"])' "$TMP/body")
bia="bia-$RUN@example.com"
expect_status "$(req POST "/organizations/$acme/invitations" "{\"email\":\"$bia\",\"role\":\"member\"}" "$anaCookie")" 201
token=$(mail_token "$bia" accept-invitation)
expect_status "$(req POST /auth/register "{\"email\":\"$bia\",\"password\":\"$PASSWORD\",\"invitationToken\":\"$token\"}")" 201
biaCookie=$(login "$bia")
req GET /organizations '' "$biaCookie" >/dev/null; echo "bia cadastrada pelo convite da Acme: GET /organizations -> $(body)"
expect_status "$(req DELETE "/organizations/$acme/membership" '' "$biaCookie")" 204
status=$(req GET /organizations '' "$biaCookie"); expect_status "$status" 200
echo "Dado: bia saiu da Acme; GET /organizations -> $status $(body)"
python3 -c 'import json,sys; assert json.load(open(sys.argv[1]))["items"]==[]' "$TMP/body"
status=$(req POST /organizations '{"name":"Initech"}' "$biaCookie")
echo "Quando: POST /organizations {\"name\":\"Initech\"} -> $status $(body)"
expect_status "$status" 201
python3 -c 'import json,sys; b=json.load(open(sys.argv[1])); assert b["name"]=="Initech" and b["role"]=="owner", b' "$TMP/body"
status=$(req GET /organizations '' "$biaCookie"); expect_status "$status" 200
echo "E: GET /organizations -> $status $(body)"
python3 -c 'import json,sys; i=json.load(open(sys.argv[1]))["items"]; assert [(x["name"],x["role"]) for x in i]==[("Initech","owner")], i' "$TMP/body"
echo "OK: 201 owner, lista só a Initech"
