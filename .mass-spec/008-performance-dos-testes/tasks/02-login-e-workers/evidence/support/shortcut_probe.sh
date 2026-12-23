#!/usr/bin/env bash
# CA-06 e CA-07 por fora do teste, e as quebras que o teste da entrega tem de pegar.
# Uso: bash shortcut_probe.sh <worktree descartável, já construída> <captura.png>
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$1" || exit 2
[ -z "$(git status --short)" ] || { echo "a worktree tem mudanças"; exit 2; }
trap 'git checkout -q -- apps; rm -f apps/web/test/e2e/shortcut-probe.e2e-spec.ts' EXIT
export E2E_WORKERS=1
support=apps/web/test/e2e/support.ts
run() { pnpm --filter web exec playwright test "$@" 2>&1 | grep -v WebServer; return "${PIPESTATUS[0]}"; }
cp "$here/shortcut-probe.e2e-spec.ts" apps/web/test/e2e/
PLAYWRIGHT_PROBE_SHOT=$2 run shortcut-probe || exit 1
rm apps/web/test/e2e/shortcut-probe.e2e-spec.ts
bad=0
mutate() { # nome, sed, cenário
  sed -i "$2" $support
  git diff --quiet && { echo "quebra '$1' não mudou nada"; bad=1; }
  if run sign-in-shortcut -g "$3" > /dev/null; then echo "quebra '$1': $3 PASSA (não pegou)"; bad=1; else echo "quebra '$1': $3 falha, como deve"; fi
  git checkout -q -- $support
}
mutate "sameSite Strict" "s/sameSite: 'Lax' as const/sameSite: 'Strict' as const/" CA-06
mutate "duração de 1 dia" "s/+ FAKE_SESSION_MAX_AGE,/+ 86400,/" CA-06
mutate "sem o cookie da organização" "s/  if (oldest) {/  if (false) {/" CA-06
mutate "a organização mais nova" "s/const \[{ token }, \[oldest\]\] = /const [{ token }, [, oldest]] = /" CA-07
mutate "sem o cookie da organização" "s/  if (oldest) {/  if (false) {/" CA-07
mutate "signIn pelo formulário" "s/^export async function signIn(page: Page, account: string = ANA) {/&\n  if (page) return signInWithForm(page, account);/" CA-06
exit $bad
