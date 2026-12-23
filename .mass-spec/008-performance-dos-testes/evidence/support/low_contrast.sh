#!/usr/bin/env bash
# CA-14 por fora do teste dele: o CSS do web deixa o texto do avatar do menu em #555 no tema
# Escuro, num clone descartável, e o teste do shell sem violações roda contra esse build.
# Uso: low_contrast.sh <clone, com as dependências>. Sai com 0 se ele falha com color-contrast só no Escuro.
set -uo pipefail
cd "$1" || exit 2
[ -z "$(git status --short)" ] || { echo 'o clone tem mudanças'; exit 2; }
trap 'git checkout -q -- apps' EXIT
export E2E_WORKERS=1 E2E_WEB_PORT=3935 E2E_FAKE_API_PORT=4935
run() { pnpm --filter web exec playwright test shell-a11y -g 'CA-21' --retries=0 2>&1 | sed 's/\x1b\[[0-9;]*m//g'; }
build() { rm -rf apps/web/.next; pnpm --filter web build >/dev/null 2>&1 || { echo 'o build falhou'; exit 2; }; }
echo '## sem a quebra'; build; out=$(run); grep -E '^ +(✓|✘|[0-9]+ (passed|failed))' <<<"$out"; grep -q '2 passed' <<<"$out" || exit 1
printf '\n.dark [data-slot="avatar-fallback"] {\n  color: #555 !important;\n}\n' >>apps/web/src/app/globals.css
echo '## com a quebra'; git diff --unified=0 -- apps | tail -4; build; out=$(run)
grep -E '^ +(✓|✘) |^ +[0-9]+ (passed|failed)|insufficient color contrast' <<<"$out" | sort -u | cut -c1-260
grep -qE '✘.*Escuro' <<<"$out" && grep -qE '✓.*Claro' <<<"$out" && [ "$(grep -oE '"id": "[a-z-]+"' <<<"$out" | sort -u | grep -c .)" -ge 1 ] && grep -q '"id": "color-contrast"' <<<"$out"
