#!/usr/bin/env bash
# CA-08: numa worktree descartável do mesmo commit, o formulário de login do
# web deixa de gravar a sessão; roda o e2e do web e lista o que falha.
# Uso: bash broken_login.sh <worktree descartável> <serial|default> [arquivos do e2e]
# "serial": os testes como estão, em que uma falha faz pular o resto do arquivo.
# "default": sem o modo serial, para cada teste dar o próprio resultado.
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$1" || exit 2
mode=$2
shift 2
[ -z "$(git status --short)" ] || { echo "a worktree tem mudanças"; exit 2; }
trap 'git checkout -q -- apps' EXIT
echo "commit $(git rev-parse HEAD)"
sed -i -e "s#import { signIn } from '@/lib/session/sign-in';#import { getRequestApi } from '@/lib/api/request-api';\nimport { openSession } from '@/lib/session/sign-in';#" \
  -e 's#await signIn(parsed.data)#await openSession(await getRequestApi(), parsed.data)#' \
  apps/web/src/features/auth/login/actions.ts
git diff -- apps
[ "$mode" = default ] && sed -i "s/mode: 'serial'/mode: 'default'/" apps/web/test/e2e/*.e2e-spec.ts
rm -rf apps/web/.next
pnpm exec turbo run build --filter=web --force > /tmp/ca08-build.$$ 2>&1 || { cat /tmp/ca08-build.$$; exit 2; }
echo "build com a quebra: ok; modo $mode; arquivos: ${*:-todos}"
PLAYWRIGHT_JSON_OUTPUT_NAME=/tmp/ca08.$$.json pnpm --filter web exec playwright test --reporter=json "$@" > /dev/null 2>&1
echo "código de saída do Playwright: $?"
python3 "$here/broken_login_report.py" /tmp/ca08.$$.json "$mode"
code=$?
rm -f /tmp/ca08.$$.json /tmp/ca08-build.$$
exit $code
