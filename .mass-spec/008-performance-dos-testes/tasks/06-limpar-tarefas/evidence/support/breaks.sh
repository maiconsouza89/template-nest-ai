#!/usr/bin/env bash
# CA-18: applies each break of evidence/breaks/, alone, to the copy of the
# commit, runs again the proof its file names, and requires it to fail.
# Usage: breaks.sh <copy> vitest|playwright   (playwright builds each time)
copy=$1 kind=$2
breaks=$(cd "$(dirname "$0")/../breaks" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$copy" || exit 1
red=0 bad=0
for f in "$breaks"/*.txt; do
  proof=$(sed -n 's/^# Prova: //p' "$f" | sed 's/  (build.*//')
  case "$proof" in *playwright*) is=playwright ;; *) is=vitest ;; esac
  [ "$is" = "$kind" ] || continue
  file=$(sed -n 's#^+++ b/##p' "$f")
  cp "$file" "$tmp/original"
  awk '/^# Prova/{exit} f||/^diff /{f=1; print}' "$f" >"$tmp/break.diff"
  if ! patch -p1 -s <"$tmp/break.diff"; then
    echo "$(basename "$f" .txt) the diff does not apply"; bad=$((bad + 1))
    cp "$tmp/original" "$file"; continue
  fi
  built=0
  if [ "$kind" = playwright ]; then
    rm -rf apps/web/.next
    pnpm --filter web build >"$tmp/build.log" 2>&1 || { built=1; tail -20 "$tmp/build.log"; }
  fi
  out=$(NO_COLOR=1 bash -c "$proof" 2>&1); code=$?
  cp "$tmp/original" "$file"
  if [ $built -eq 0 ] && [ $code -ne 0 ] && grep -qE 'Tests .*[1-9][0-9]* failed|^ +[1-9][0-9]* failed' <<<"$out"; then
    red=$((red + 1)); result=RED
  else
    bad=$((bad + 1)); result='NOT RED'; tail -20 <<<"$out"
  fi
  echo "== $(basename "$f" .txt) $result: ${file#apps/web/src/}"
  grep -E '^ +(×|✘) ' <<<"$out" | sed -E 's/ \(?[0-9.]+m?s\)?$//'
  [ "$kind" = playwright ] && grep -m1 -E '^ +Error: ' <<<"$out"
done
echo "$kind breaks: $red red, $bad not red"
[ $bad -eq 0 ] && [ $red -gt 0 ]
