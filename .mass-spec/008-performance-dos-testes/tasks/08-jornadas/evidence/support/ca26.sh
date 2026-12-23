#!/usr/bin/env bash
# CA-26: only reads the development environment (SELECT, and GET on Mailpit).
cd /home/ubuntu/projects/pessoal/template-nest-ai.worktrees/008-performance-dos-testes/08-jornadas
dev() {
  docker exec template-nest-ai-postgres-1 psql -U app -d app -At -c "
    SELECT table_name || '=' || (xpath('/row/c/text()', query_to_xml(format('SELECT count(*) AS c FROM %I.%I', table_schema, table_name), false, true, '')))[1]
    FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1" | paste -sd' '
  echo "newest account: $(docker exec template-nest-ai-postgres-1 psql -U app -d app -At -c 'SELECT max(created_at) FROM users')"
  echo "mailpit: $(curl -s 'http://localhost:8025/api/v1/messages?limit=1' | python3 -c 'import json,sys; d=json.load(sys.stdin); print("total", d["total"], "newest", (d["messages"] or [{}])[0].get("ID"))')"
}
left() {
  echo "containers: $(docker ps -a --format '{{.Names}}' | sort | paste -sd' ')"
  echo "journey networks: $(docker network ls --format '{{.Name}}' | grep -c journey)"
  echo "volumes: $(docker volume ls -q | wc -l)"
  echo "journey processes: $(pgrep -f '08-jornadas/apps/(api/dist|web/.next/standalone)|test/journey' | wc -l)"
}
echo '## before'; dev; left
echo '## pnpm test:journey'; pnpm test:journey > "$1/ca26-run.log" 2>&1; echo "exit $?"; grep -E '✓|✘|passed|failed' "$1/ca26-run.log" | sed 's/.*web:test:journey: *//' | grep CA-\\\|passed
echo '## after'; dev; left
echo '## SIGINT to run.ts, in the middle of the tests'
pnpm --filter web test:journey > "$1/ca26-int.log" 2>&1 & pid=$!
until grep -q 'Running 3 tests' "$1/ca26-int.log"; do sleep 0.2; done; sleep 2
echo "running: $(docker ps --format '{{.Names}}' | grep -c '^journey-') journey containers"
kill -INT "$(pgrep -f '^node test/journey/run.ts')"; wait $pid; echo "exit $?"
echo '## after the interruption'; dev; left
