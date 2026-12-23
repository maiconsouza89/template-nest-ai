#!/usr/bin/env bash
# CA-13: o teste do shell sem violações no tema Escuro, 30 vezes, sem novas tentativas; sozinho ou
# com três cópias de uma carga de CPU ao lado. Uso: menu30.sh [carga], da raiz, com o build do commit.
set -uo pipefail
export E2E_WORKERS=1 E2E_WEB_PORT=3930 E2E_FAKE_API_PORT=4930
if [ "${1:-}" = carga ]; then
  for i in 1 2 3 4 5; do node -e 'for(;;);' & done
  trap 'kill $(jobs -p)' EXIT
  echo 'com 5 processos ocupando a CPU'
fi
cd apps/web && pnpm exec playwright test shell-a11y -g 'CA-21.*Escuro' --repeat-each=30 --retries=0 2>&1 | grep -E 'Running|^ +[0-9]+ (passed|failed|flaky)|✘'
exit "${PIPESTATUS[0]}"
