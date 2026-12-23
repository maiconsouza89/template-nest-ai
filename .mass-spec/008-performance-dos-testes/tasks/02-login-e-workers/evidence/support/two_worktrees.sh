#!/usr/bin/env bash
# CA-10: a execução padrão nesta worktree e, com ela em andamento, outra na
# worktree $1 (o mesmo commit, com o build dela), com um worker e outras portas.
# Uso: bash two_worktrees.sh <outra worktree>
here=$(cd "$(dirname "$0")" && pwd)
other=$1
echo "outra worktree: $(git -C "$other" rev-parse HEAD), mudanças: $(git -C "$other" status --short | wc -l)"
python3 "$here/e2e_ports.py" . 3901 4901 3 -- pnpm --filter web test:e2e > /tmp/ca10-first.$$ 2>&1 &
first=$!
until ss -ltnH | grep -q ':3903 '; do sleep 1; done
sleep 10
kill -0 "$first" && echo "a primeira está em andamento quando a segunda começa"
E2E_WORKERS=1 E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911 \
  python3 "$here/e2e_ports.py" "$other" 3911 4911 1 -- pnpm --filter web test:e2e > /tmp/ca10-second.$$ 2>&1 &
second=$!
wait "$first"; a=$?
wait "$second"; b=$?
echo "== primeira execução (padrão), código $a"; cat /tmp/ca10-first.$$
echo "== segunda execução (E2E_WORKERS=1 E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911), código $b"; cat /tmp/ca10-second.$$
rm -f /tmp/ca10-first.$$ /tmp/ca10-second.$$
[ "$a" = 0 ] && [ "$b" = 0 ]
