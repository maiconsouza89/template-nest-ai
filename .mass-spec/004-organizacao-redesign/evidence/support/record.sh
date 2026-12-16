#!/usr/bin/env bash
# Records, per scenario, the automated test and the run against the real stack.
# Usage: record.sh test|real CA-NN...
cd /home/ubuntu/projects/pessoal/template-nest-ai
CLI=".claude/skills/mass-spec-ai/scripts/mass_spec.py"
S=".mass-spec/004-organizacao-redesign/evidence/support"
# API: the name of the test in test/organizations.e2e-spec.ts (two specs
# gave it CA-01 to CA-04; the name tells this spec's apart).
declare -A API=(
  [CA-01]='CA-01: answers 200 with the caller now an admin'
  [CA-02]='CA-02: answers 409 already_owner'
  [CA-03]='CA-03: answers 403 forbidden to an admin, and no role'
  [CA-04]='CA-04: mails the new owner'
  [CA-05]='CA-05: answers 200 and keeps the transfer'
  [CA-06]='CA-06: answers 204 and deletes'
  [CA-07]='CA-07: answers 403 forbidden to an admin, and the organization stays'
  [CA-08]='CA-08: mails the member removed'
  [CA-09]='CA-09: finds the members'
  [CA-10]='CA-10: lists the members in the order'
  [CA-11]='CA-11: gives the counts'
)
# Web: the e2e files of each scenario.
declare -A WEB=(
  [CA-12]=organization-detail [CA-14]=organization-detail [CA-32]=organization-detail
  [CA-13]=organization-rename
  [CA-15]=organization-members [CA-16]=organization-members [CA-17]=organization-members
  [CA-21]=organization-members [CA-22]=organization-members [CA-34]=organization-members
  [CA-18]=organization-roles
  [CA-19]=organization-invitations [CA-20]=organization-invitations
  [CA-23]=organization-invitations [CA-24]=organization-invitations
  [CA-25]=organization-leave [CA-26]=organization-leave
  [CA-27]=organization-transfer [CA-28]=organization-transfer
  [CA-29]=organization-delete
  [CA-30]=organizations-list [CA-31]=organizations-list
  [CA-33]="invitations sign-up-from-invitation"
  [CA-35]=organization-a11y
)
MODE=$1; shift
for ca in "$@"; do
  case $MODE in
    test)
      if [ -n "${API[$ca]}" ]; then
        cmd="pnpm --filter api exec vitest run --project e2e test/organizations.e2e-spec.ts -t '${API[$ca]}'"
      else
        files=""
        for f in ${WEB[$ca]}; do files="$files test/e2e/$f.e2e-spec.ts"; done
        cmd="cd apps/web && pnpm exec playwright test$files -g '$ca:' --reporter=list"
      fi ;;
    real)
      cmd="node $S/exercise.mjs $ca" ;;
  esac
  python3 $CLI evidence --task integration --scenario $ca -- "$cmd" > /dev/null 2>&1
  echo "$MODE $ca $?"
done
