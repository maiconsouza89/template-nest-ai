#!/usr/bin/env bash
# Records, per scenario, the automated test and the run against the real stack.
# Usage: record.sh test|real CA-NN...
cd /home/ubuntu/projects/pessoal/template-nest-ai
CLI=".claude/skills/mass-spec-ai/scripts/mass_spec.py"
EX=".mass-spec/003-tarefas-redesign/evidence/support/exercise.mjs"
declare -A TEST=(
  [CA-01]=api [CA-02]=api [CA-03]=api [CA-04]=api [CA-05]=api [CA-06]=api [CA-07]=api
  [CA-08]=tasks-list [CA-12]=tasks-list [CA-15]=tasks-list [CA-16]=tasks-list
  [CA-09]=tasks-filter [CA-10]=tasks-filter [CA-11]=tasks-filter [CA-13]=tasks-filter [CA-14]=tasks-filter
  [CA-17]=task-create [CA-18]=task-create [CA-19]=task-create [CA-20]=task-create
  [CA-21]=task-edit [CA-22]=task-edit [CA-23]=task-edit [CA-24]=task-edit
  [CA-25]=task-delete [CA-26]=tasks-a11y
)
MODE=$1; shift
for ca in "$@"; do
  case $MODE in
    test)
      if [ "${TEST[$ca]}" = api ]; then
        cmd="pnpm --filter api exec vitest run --project e2e test/tasks.e2e-spec.ts -t '$ca:'"
      else
        cmd="cd apps/web && pnpm exec playwright test test/e2e/${TEST[$ca]}.e2e-spec.ts -g '$ca:' --reporter=list"
      fi ;;
    unit)
      cmd="$UNIT" ;;
    real)
      cmd="node $EX $ca" ;;
  esac
  python3 $CLI evidence --task integration --scenario $ca -- "$cmd" > /dev/null 2>&1
  echo "$MODE $ca $?"
done
