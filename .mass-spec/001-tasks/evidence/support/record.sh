#!/usr/bin/env bash
# Records, per scenario, the e2e run (fake API) and the run against the real stack.
cd /home/ubuntu/projects/pessoal/template-nest-ai
CLI=".claude/skills/mass-spec-ai/scripts/mass_spec.py"
EX=/tmp/claude-1000/s/815793634257/scratchpad/real/exercise.mjs
declare -A FILE=(
  [CA-01]=active-organization [CA-02]=active-organization [CA-03]=active-organization [CA-05]=active-organization [CA-12]=active-organization
  [CA-04]=active-organization-changes [CA-08]=active-organization-changes [CA-09]=active-organization-changes [CA-10]=active-organization-changes [CA-11]=active-organization-changes
  [CA-06]=active-organization-switch [CA-07]=active-organization-switch
  [CA-13]=tasks-list [CA-14]=tasks-list [CA-15]=tasks-list [CA-20]=tasks-list [CA-22]=tasks-list
  [CA-16]=tasks-filter [CA-17]=tasks-filter [CA-18]=tasks-filter [CA-19]=tasks-filter [CA-21]=tasks-filter
  [CA-23]=task-create [CA-24]=task-create [CA-25]=task-create [CA-26]=task-create
  [CA-27]=task-edit [CA-28]=task-edit [CA-29]=task-edit [CA-30]=task-edit [CA-31]=task-edit
  [CA-32]=task-delete [CA-33]=task-delete [CA-34]=task-delete
)
MODE=$1; shift
for ca in "$@"; do
  if [ "$MODE" = e2e ]; then
    python3 $CLI evidence --task integration --scenario $ca -- "cd apps/web && pnpm exec playwright test test/e2e/${FILE[$ca]}.e2e-spec.ts -g '$ca:' --reporter=list" > /dev/null 2>&1
  else
    python3 $CLI evidence --task integration --scenario $ca -- "node $EX $ca" > /dev/null 2>&1
  fi
  echo "$MODE $ca $?"
done
