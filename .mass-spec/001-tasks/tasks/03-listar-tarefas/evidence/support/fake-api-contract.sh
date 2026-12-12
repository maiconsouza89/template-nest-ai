#!/usr/bin/env bash
# Probes the task routes of the fake API against the contract. Fails on the first mismatch.
set -u
W=/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/03-listar-tarefas/apps/web
PORT=${PROBE_PORT:-4955}; U=http://127.0.0.1:$PORT
(cd $W && PORT=$PORT node test/fake-api.ts >/dev/null 2>&1) & SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
for i in $(seq 50); do curl -sf $U/health >/dev/null && break; sleep 0.2; done
fail=0
ORG=0198c0de-0000-7000-8000-000000000010
login() { curl -s -D - -o /dev/null -X POST $U/api/v1/auth/login -d "{\"email\":\"$1\",\"password\":\"$2\"}" | grep -i '^set-cookie' | sed 's/^[^:]*: //; s/;.*//' | tr -d '\r'; }
# req <expected status> <expected substring or ''> <label> curl-args...
req() { local want=$1 sub=$2 label=$3; shift 3
  local out; out=$(curl -s -w '\n%{http_code}' "$@"); local code=${out##*$'\n'}; local body=${out%$'\n'*}
  if [ "$code" = "$want" ] && { [ -z "$sub" ] || grep -q -- "$sub" <<<"$body"; }; then echo "ok   $label -> $code $(head -c 230 <<<"$body")"
  else echo "FAIL $label -> got $code, want $want [$sub]: $body"; fail=1; fi; LAST=$body; }
curl -s -X DELETE $U/__auth >/dev/null
ANA=$(login ana@example.com senha-da-ana-123); BIA=$(login bia@example.com senha-da-bia-123)
T=$U/api/v1/organizations/$ORG/tasks
req 201 '0000000000b1' 'control POST /__tasks (first id b1)' -X POST $U/__tasks -d '{"title":"Escrever o relatório","dueAt":"2026-12-24T12:00:00.000Z"}'
req 200 '"items":\[{"id":"0198c0de-0000-7000-8000-0000000000b1","title":"Escrever o relatório","description":null,"status":"todo","dueAt":"2026-12-24T12:00:00.000Z","createdBy":"[^"]*","createdAt":"2026-12-01T12:00:00.000Z","updatedAt":"2026-12-01T12:00:00.000Z"}\],"nextCursor":null' 'contract example GET ?limit=20' -H "Cookie: $ANA" "$T?limit=20"
req 401 '' 'GET list without session' "$T"
req 401 '' 'POST without session' -X POST "$T" -d '{}'
req 404 'organization_not_found' 'GET list, non member (bia)' -H "Cookie: $BIA" "$T"
req 404 'organization_not_found' 'POST invalid body, non member: 404 before 400' -H "Cookie: $BIA" -X POST "$T" -d '{}'
req 404 'organization_not_found' 'unknown organization (valid uuid)' -H "Cookie: $ANA" "$U/api/v1/organizations/0198c0de-0000-7000-8000-00000000ffff/tasks"
req 400 'validation_error' 'GET ?status=nope' -H "Cookie: $ANA" "$T?status=nope"
req 400 'validation_error' 'GET ?status= (empty)' -H "Cookie: $ANA" "$T?status="
req 400 'validation_error' 'GET ?limit=0' -H "Cookie: $ANA" "$T?limit=0"
req 400 'validation_error' 'GET ?cursor=x' -H "Cookie: $ANA" "$T?cursor=x"
req 201 '"title":"Revisar contrato","description":null,"status":"todo","dueAt":"2026-12-24T12:00:00.000Z"' 'POST trims title, todo default, dueAt in UTC' -H "Cookie: $ANA" -X POST "$T" -d '{"title":"  Revisar contrato  ","dueAt":"2026-12-24T09:00:00-03:00"}'
NEW=$(sed 's/.*"id":"\([^"]*\)".*/\1/' <<<"$LAST"); ANAID=$(sed 's/.*"createdBy":"\([^"]*\)".*/\1/' <<<"$LAST")
[ "$NEW" = 0198c0de-0000-7000-8000-0000000000b2 ] && echo "ok   ids grow: $NEW" || { echo "FAIL id $NEW"; fail=1; }
req 409 'task_title_taken' 'POST same title' -H "Cookie: $ANA" -X POST "$T" -d '{"title":"Revisar contrato"}'
req 400 'validation_error' 'POST empty title' -H "Cookie: $ANA" -X POST "$T" -d '{"title":"   "}'
req 400 'validation_error' 'POST title 201 chars' -H "Cookie: $ANA" -X POST "$T" -d "{\"title\":\"$(printf 'a%.0s' $(seq 201))\"}"
req 400 'validation_error' 'POST dueAt without zone' -H "Cookie: $ANA" -X POST "$T" -d '{"title":"x","dueAt":"2026-12-24T09:00:00"}'
req 400 'validation_error' 'POST status unknown' -H "Cookie: $ANA" -X POST "$T" -d '{"title":"x","status":"nope"}'
req 200 '"title":"Revisar contrato"' 'GET one' -H "Cookie: $ANA" "$T/$NEW"
req 404 'task_not_found' 'GET one unknown' -H "Cookie: $ANA" "$T/0198c0de-0000-7000-8000-00000000eeee"
req 400 'validation_error' 'GET one, id not uuid' -H "Cookie: $ANA" "$T/abc"
req 400 'validation_error' 'PATCH empty body' -H "Cookie: $ANA" -X PATCH "$T/$NEW" -d '{}'
req 400 'validation_error' 'PATCH null' -H "Cookie: $ANA" -X PATCH "$T/$NEW" -d '{"description":null}'
req 409 'task_title_taken' 'PATCH title of another' -H "Cookie: $ANA" -X PATCH "$T/$NEW" -d '{"title":"Escrever o relatório"}'
req 200 '"status":"doing"' 'PATCH own title + status' -H "Cookie: $ANA" -X PATCH "$T/$NEW" -d '{"title":"Revisar contrato","status":"doing"}'
req 404 'task_not_found' 'PATCH unknown' -H "Cookie: $ANA" -X PATCH "$T/0198c0de-0000-7000-8000-00000000eeee" -d '{"status":"done"}'
req 200 '"items":\[{"id":"[^"]*b2"' 'GET ?status=doing filters' -H "Cookie: $ANA" "$T?status=doing"
req 200 '"nextCursor":"0198c0de-0000-7000-8000-0000000000b1"' 'GET ?limit=1 gives nextCursor' -H "Cookie: $ANA" "$T?limit=1"
req 200 '"items":\[{"id":"[^"]*b2".*"nextCursor":null' 'GET ?cursor=b1' -H "Cookie: $ANA" "$T?cursor=0198c0de-0000-7000-8000-0000000000b1"
# another organization
req 201 '"id"' 'control POST /__organizations Globex' -X POST $U/__organizations -d '{"name":"Globex","members":[{"email":"ana@example.com","role":"member"}]}'
GLOBEX=$(sed 's/.*"id":"\([^"]*\)".*/\1/' <<<"$LAST")
req 201 '"id"' 'control POST /__tasks in Globex' -X POST $U/__tasks -d "{\"organizationId\":\"$GLOBEX\",\"title\":\"Da Globex\",\"status\":\"doing\",\"description\":\"d\",\"createdAt\":\"2026-12-02T12:00:00.000Z\"}"
GT=$(sed 's/.*"id":"\([^"]*\)".*/\1/' <<<"$LAST")
req 404 'task_not_found' 'GET task of another organization' -H "Cookie: $ANA" "$T/$GT"
req 404 'task_not_found' 'DELETE task of another organization' -H "Cookie: $ANA" -X DELETE "$T/$GT"
req 200 "\"organizationId\":\"$GLOBEX\"" 'control GET /__tasks has organizationId' $U/__tasks
req 204 '' 'DELETE task' -H "Cookie: $ANA" -X DELETE "$T/$NEW"
req 404 'task_not_found' 'DELETE again' -H "Cookie: $ANA" -X DELETE "$T/$NEW"
req 200 '' 'control DELETE /__tasks/:id' -X DELETE $U/__tasks/$GT
req 200 '' 'control POST /__auth/unverify' -X POST $U/__auth/unverify -d '{"email":"ana@example.com"}'
req 403 'email_unverified' 'GET list unverified' -H "Cookie: $ANA" "$T"
req 403 'email_unverified' 'POST invalid body unverified: 403 before 400' -H "Cookie: $ANA" -X POST "$T" -d '{}'
req 403 'email_unverified' 'unverified, not a member org: 403 before 404' -H "Cookie: $ANA" "$U/api/v1/organizations/0198c0de-0000-7000-8000-00000000ffff/tasks"
curl -s -X DELETE $U/__auth >/dev/null
req 200 '^\[\]$' 'DELETE /__auth forgets the tasks' $U/__tasks
req 201 '0000000000b1' 'ids restart after reset' -X POST $U/__tasks -d '{"title":"x"}'
echo "--- deviation probe (not counted): non-UUID organizationId"
curl -s -w ' -> %{http_code}\n' -H "Cookie: $(login ana@example.com senha-da-ana-123)" "$U/api/v1/organizations/abc/tasks"
exit $fail
