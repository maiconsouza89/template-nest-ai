#!/usr/bin/env bash
# Verifier, CA-23 to CA-25. Usage: verify-journey.sh <CA-NN> <clone>, from the
# worktree. <clone> is a disposable clone of the evaluated commit, installed
# and built. 1: the journey, by `pnpm test:journey`. 2: the same flow by the
# verifier's own probe, with the database read by SQL. 3: the journey again,
# with the rule broken in the API of the clone: it must fail.
set -uo pipefail
id=$1 clone=$2
here=$(cd "$(dirname "$0")" && pwd)
journeys=$clone/apps/web/test/journey
dist=$clone/apps/api/dist
show() { sed 's/\x1b\[[0-9;]*m//g; s/^web:test:journey: *//' "$1" | grep -v '^{'; }
log=$(mktemp)

echo '## pnpm test:journey'
pnpm test:journey >"$log" 2>&1 || { show "$log" | tail -40; exit 1; }
show "$log" | grep -E "✓.*$id:" || exit 1
show "$log" | grep -E '^ *[0-9]+ passed'

echo '## probe of the verifier'
mkdir -p "$clone/.out" && mv "$journeys"/*.journey-spec.ts "$clone/.out/"
sed "s/^test('probe ${id#CA-}'/test.only('probe ${id#CA-}'/" "$here/verify-probe.journey-spec.ts.txt" >"$journeys/probe.journey-spec.ts"
(cd "$clone" && pnpm --filter web test:journey) >"$log" 2>&1; probe=$?
rm "$journeys/probe.journey-spec.ts"; mv "$clone/.out"/*.journey-spec.ts "$journeys/"
show "$log" | sed -n '/^Running/,$p' | grep -v '^$'
[ $probe = 0 ] || exit 1

echo '## the rule broken in the API of the clone'
case $id in
  CA-23) file=users/users.repository.js from='emailVerified: true' to='emailVerified: false' ;;
  CA-24) file=organizations/organizations.service.js from='await this.organizations.addMember(' to='await (async () => {})(' ;;
  CA-25) file=tasks/tasks.repository.js from='status: changes.status' to='status: undefined' ;;
esac
echo "$file: \`$from\` -> \`$to\`"
cp "$dist/$file" "$log.js"
python3 - "$dist/$file" "$from" "$to" <<'P'
import sys
path, old, new = sys.argv[1:]
text = open(path).read()
at = text.rindex(old)
open(path, 'w').write(text[:at] + new + text[at + len(old):])
P
(cd "$clone" && pnpm --filter web test:journey) >"$log" 2>&1; broken=$?
cp "$log.js" "$dist/$file"
echo "exit $broken"
show "$log" | grep -E '^ *(✓|✘) '
[ $broken != 0 ] && show "$log" | grep -qE "✘.*$id:"
