#!/bin/bash
# Repete as quebras de evidence/breaks/ numa cópia do commit avaliado, sem tocar na worktree.
# Uso: rerun-breaks.sh <cópia com git e dependências> vitest|e2e
# Para cada quebra: a prova passa sem ela; com ela, falha. Sai com 1 se alguma prova não falhar.
COPY=$1; KIND=$2
BREAKS=$(cd "$(dirname "$0")/../breaks" && pwd)
export E2E_WORKERS=1 E2E_WEB_PORT=3940 E2E_FAKE_API_PORT=4940
cd "$COPY" || exit 2
bad=0; n=0
build() { [ "$KIND" = vitest ] || (find apps/web/.next -mindepth 1 -delete 2>/dev/null; pnpm --filter web build >"$COPY/../build.log" 2>&1) || { tail -5 "$COPY/../build.log"; echo "build falhou"; return 1; }; }
prove() { (cd apps/web && eval "$1" 2>&1); }
[ "$KIND" = e2e ] && build
declare -A base
for f in "$BREAKS"/*.txt; do
  cmd=$(grep -m1 '^\$ ' "$f" | sed -E 's/^\$ //; s/ +# em apps\/web.*$//')
  case "$cmd" in *playwright*) k=e2e;; *) k=vitest;; esac
  [ $k = "$KIND" ] || continue
  if [ -z "${base[$cmd]}" ]; then
    out=$(prove "$cmd"); c=$?
    base[$cmd]="$c $(echo "$out" | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^ +(Tests +|[0-9]+ passed)' | tr -s ' ' | head -1)"
  fi
done
for f in "$BREAKS"/*.txt; do
  cmd=$(grep -m1 '^\$ ' "$f" | sed -E 's/^\$ //; s/ +# em apps\/web.*$//')
  case "$cmd" in *playwright*) k=e2e;; *) k=vitest;; esac
  [ $k = "$KIND" ] || continue
  n=$((n+1)); git checkout -q -- .
  git apply "$f" || { echo "$(basename "$f") quebra não aplica"; bad=1; continue; }
  build || { bad=1; git checkout -q -- .; continue; }
  out=$(prove "$cmd"); c=$?
  sum=$(echo "$out" | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^ +(Tests +|[0-9]+ (failed|passed))' | tr -s ' ' | tr '\n' ' ')
  names=$(echo "$out" | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^ *(×|✘)' | sed -E 's/^ *//' | sort -u | head -4)
  verdict=FALHOU; { [ $c = 0 ] || ! echo "$sum" | grep -q failed || [ "${base[$cmd]%% *}" != 0 ]; } && { verdict='NÃO PROVA'; bad=1; }
  echo "$(basename "$f") $(grep -m1 '^Regra' "$f")"
  echo "   sem a quebra: saída ${base[$cmd]} | com a quebra: saída $c $sum => $verdict"
  echo "$names" | sed 's/^/     /'
done
git checkout -q -- .
echo "$n quebras ($KIND) repetidas; provas que não falharam: $bad"
exit $bad
