#!/usr/bin/env bash
# Records, per scenario, the automated test and the run against the real stack.
# Usage: record.sh test|real CA-NN...
# The web tests reuse the fake API on :4901 and the web of the build on :3901,
# started before; the real runs need exercise.mjs's stack (:4000, :4001, :3000).
cd /home/ubuntu/projects/pessoal/template-nest-ai
CLI=".claude/skills/mass-spec-ai/scripts/mass_spec.py"
S=".mass-spec/005-conta-redesign/evidence/support"
# API: the file of test/ and the name of the test, which also has the spec.
declare -A API=(
  [CA-01]='test/auth.e2e-spec.ts|CA-01 \(005-conta-redesign\)'
  [CA-02]='test/auth.e2e-spec.ts|CA-02 \(005-conta-redesign\)'
  [CA-03]='test/users.e2e-spec.ts|CA-03 \(005-conta-redesign\)'
  [CA-04]='test/users.e2e-spec.ts|CA-04 \(005-conta-redesign\)'
  [CA-05]='test/organizations.e2e-spec.ts test/tasks.e2e-spec.ts|CA-05 \(005-conta-redesign\)'
  [CA-06]='test/account-password.e2e-spec.ts|CA-06:'
  [CA-07]='test/account-password.e2e-spec.ts|CA-07:'
  [CA-08]='test/account-password.e2e-spec.ts|CA-08:'
  [CA-09]='test/account-password.e2e-spec.ts|CA-09:'
  [CA-10]='test/account-sessions.e2e-spec.ts|CA-10 \(005-conta-redesign\)'
  [CA-11]='test/account-sessions.e2e-spec.ts|CA-11 \(005-conta-redesign\)'
  [CA-12]='test/account-sessions.e2e-spec.ts|CA-12 \(005-conta-redesign\)'
  [CA-13]='test/account-sessions.e2e-spec.ts|CA-13 \(005-conta-redesign\)'
  [CA-14]='test/account-deletion.e2e-spec.ts|CA-14 \(005-conta-redesign\)'
  [CA-15]='test/account-deletion.e2e-spec.ts|CA-15 \(005-conta-redesign\)'
  [CA-16]='test/account-deletion.e2e-spec.ts|CA-16 \(005-conta-redesign\)'
  [CA-17]='test/account-deletion.e2e-spec.ts|CA-17 \(005-conta-redesign\)'
  [CA-19]='test/account-deletion.e2e-spec.ts|CA-19 \(005-conta-redesign\)'
  [CA-20]='test/account-deletion.e2e-spec.ts|CA-20 \(005-conta-redesign\)'
  [CA-21]='test/organizations.e2e-spec.ts|CA-21 \(005-conta-redesign\)'
)
# API, integration: the race and the rollback, under the lock.
declare -A INT=(
  [CA-16]='src/organizations/organizations.service.int-spec.ts|CA-16 \(005-conta-redesign\)'
  [CA-18]='src/organizations/organizations.service.int-spec.ts|CA-18 \(005-conta-redesign\)'
)
# Web: the e2e files of each scenario.
declare -A WEB=(
  [CA-22]=sign-up [CA-23]=sign-up-from-invitation
  [CA-24]=account-profile [CA-25]=account-profile [CA-26]=account-profile [CA-28]=account-profile
  [CA-29]=organization-members [CA-30]=organization-invitations
  [CA-31]=account-security [CA-32]=account-security [CA-33]=account-security
  [CA-34]=account-security [CA-35]=account-security [CA-39]=account-security
  [CA-36]=account-danger [CA-37]=account-danger [CA-38]=account-danger
  [CA-40]=account-a11y
)
MODE=$1; shift
for ca in "$@"; do
  cmds=()
  case $MODE in
    test)
      if [ -n "${API[$ca]}" ]; then
        cmds+=("pnpm --filter api exec vitest run --project e2e ${API[$ca]%%|*} -t '${API[$ca]#*|}'")
      fi
      if [ -n "${INT[$ca]}" ]; then
        cmds+=("pnpm --filter api exec vitest run --project int ${INT[$ca]%%|*} -t '${INT[$ca]#*|}'")
      fi
      if [ -n "${WEB[$ca]}" ]; then
        cmds+=("cd apps/web && pnpm exec playwright test test/e2e/${WEB[$ca]}.e2e-spec.ts -g '$ca \\(005-conta-redesign\\)' --reporter=list")
      fi
      if [ "$ca" = CA-27 ]; then
        cmds+=("pnpm --filter web exec vitest run src/components/identity/person-initials.spec.ts -t 'CA-27' --reporter=verbose")
      fi ;;
    real)
      cmds+=("node $S/exercise.mjs $ca") ;;
  esac
  for cmd in "${cmds[@]}"; do
    code=$(python3 $CLI evidence --task integration --scenario $ca -- "$cmd" 2>&1 | python3 -c 'import json,sys; print(json.loads(sys.stdin.read()).get("exit_code"))')
    echo "$MODE $ca exit_code=$code :: $cmd"
  done
done
