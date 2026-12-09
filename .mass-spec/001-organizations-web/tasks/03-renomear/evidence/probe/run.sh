#!/usr/bin/env bash
# Usage: run.sh <scenario>. Starts the fake API (4977) and the standalone web (3977), runs the probe, stops them.
set -u
W=/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/03-renomear/apps/web
P=/tmp/claude-1000/s/813378034331/scratchpad/v03/probe
(cd $W && PORT=4977 node test/fake-api.ts >$P/fake.log 2>&1) & FA=$!
(cd $W && API_URL=http://127.0.0.1:4977 PORT=3977 HOSTNAME=localhost node .next/standalone/apps/web/server.js >$P/web.log 2>&1) & WS=$!
for i in $(seq 60); do curl -sf http://127.0.0.1:4977/health >/dev/null && curl -sf -o /dev/null http://localhost:3977/ && break; sleep 0.5; done
WEB_URL=http://localhost:3977 FAKE_URL=http://127.0.0.1:4977 node $P/probe.mjs $W "$1"; rc=$?
pkill -P $FA 2>/dev/null; kill $FA 2>/dev/null; pkill -P $WS 2>/dev/null; kill $WS 2>/dev/null
pkill -f "PORT=4977" 2>/dev/null; fuser -k 4977/tcp 3977/tcp >/dev/null 2>&1
exit $rc
