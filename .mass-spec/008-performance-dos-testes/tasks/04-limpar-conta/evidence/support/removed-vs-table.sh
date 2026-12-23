#!/bin/bash
# Compara os testes da conta na base e no commit avaliado, e confere que cada retirado tem linha em removed.md.
# Uso: removed-vs-table.sh <cópia da base com dependências>, da raiz da worktree.
BASE=$1; TABLE=$(cd "$(dirname "$0")/.." && pwd)/removed.md; HERE=$PWD
export E2E_WORKERS=1 E2E_WEB_PORT=3940 E2E_FAKE_API_PORT=4940
names() { (cd "$1/apps/web" && pnpm exec playwright test --list account-a11y account-danger account-photo account-profile account-security) | grep '›' | sed -E 's/^.*› (account-[a-z0-9]+)\.e2e-spec\.ts:[0-9]+:[0-9]+ › /\1 › /'; }
names "$BASE" | sort >/tmp/b.$$; names "$HERE" | sort >/tmp/a.$$
echo "antes: $(wc -l </tmp/b.$$), depois: $(wc -l </tmp/a.$$), linhas na tabela: $(grep -cE '^\| `account-.*breaks/' "$TABLE")"
# Pelo arquivo e pelo último trecho do nome: um teste que só saiu de um describe continua lá.
key() { awk -F' › ' '{print $1" › "$NF}' "$1" | sort; }
bad=0; n=0
while IFS= read -r t; do
  n=$((n+1)); f=${t%% › *}; name=${t#* › }; short=$(echo "$name" | sed 's/ (005-conta-redesign)//')
  if grep -F "| \`$f\`: " "$TABLE" | cut -d'|' -f2 | grep -qF "$short"; then echo "na tabela: $f: $name"; else echo "FALTA: $f: $name"; bad=1; fi
done < <(comm -23 <(key /tmp/b.$$) <(key /tmp/a.$$))
echo "retirados: $n"; echo "novos: $(comm -13 <(key /tmp/b.$$) <(key /tmp/a.$$) | wc -l)"; rm -f /tmp/a.$$ /tmp/b.$$; exit $bad
