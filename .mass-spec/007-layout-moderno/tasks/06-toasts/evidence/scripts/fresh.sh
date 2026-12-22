#!/usr/bin/env bash
# Restarts the fake API on 4936 (fresh state), then runs the manual check given.
set -e
pid=$(ss -ltnp 'sport = :4936' | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2)
[ -n "$pid" ] && kill "$pid" && sleep 1
cd /home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/06-toasts/apps/web
PORT=4936 nohup node test/fake-api.ts > /tmp/claude-1000/s/995038686042/scratchpad/fake.log 2>&1 &
for i in $(seq 30); do curl -sf http://127.0.0.1:4936/health >/dev/null && break; sleep 0.5; done
exec node "$@"
