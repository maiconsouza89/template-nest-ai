#!/usr/bin/env bash
# Records, per scenario of the spec 007-layout-moderno, the automated tests
# (e2e of the web and, when there is one, the unit test) as evidence of the
# integration. Usage: record.sh CA-NN...
# The e2e reuse the fake API on :4901 and the web of the build on :3901,
# started before (playwright.config.ts, reuseExistingServer).
cd /home/ubuntu/projects/pessoal/template-nest-ai
CLI=".claude/skills/mass-spec-ai/scripts/mass_spec.py"
declare -A E2E=(
  [CA-01]=shell-layout [CA-02]=shell-layout [CA-03]=shell-layout [CA-04]=shell-layout
  [CA-05]=shell-layout [CA-06]=shell-layout [CA-08]=shell-layout [CA-21]=shell-layout
  [CA-22]=shell-layout
  [CA-07]=tasks-layout [CA-10]=tasks-layout [CA-11]=tasks-layout [CA-12]=tasks-layout
  [CA-13]=tasks-layout [CA-24]=tasks-layout [CA-25]=tasks-layout [CA-26]=tasks-layout
  [CA-36]=tasks-layout [CA-37]=tasks-layout
  [CA-09]=organization-account-layout [CA-14]=organization-account-layout
  [CA-18]=organization-account-layout [CA-19]=organization-account-layout
  [CA-20]=organization-account-layout [CA-73]=organization-account-layout
  [CA-74]=organization-account-layout
  [CA-15]=task-detail-layout [CA-16]=task-detail-layout [CA-17]=task-detail-layout
  [CA-23]=mobile-targets
  [CA-27]=auth-layout [CA-28]=auth-layout [CA-29]=auth-layout [CA-30]=auth-layout
  [CA-31]=auth-layout
  [CA-32]=password-visibility [CA-33]=password-visibility [CA-34]=password-visibility
  [CA-35]=password-visibility
  [CA-38]=toasts [CA-39]=toasts [CA-40]=toasts [CA-41]=toasts [CA-42]=toasts
  [CA-67]=getting-started-card [CA-68]=getting-started-card [CA-69]=getting-started-card
  [CA-70]=getting-started-card [CA-71]=getting-started-card
)
for n in 43 44 45 46 47 48 49 50 51 52 53 54; do E2E[CA-$n]=command-palette; done
for n in 55 56 57 58 59 60 61 62 63 64 65 66; do E2E[CA-$n]=getting-started; done
# Unit tests named with the scenario: the file and the filter.
declare -A UNIT=(
  [CA-02]='src/components/layout/page-bar.spec.tsx src/features/tasks/list/task-list-view.spec.tsx'
  [CA-03]='src/components/layout/page-bar.spec.tsx src/features/tasks/detail/task-header.spec.tsx'
  [CA-04]='src/components/layout/page-bar.spec.tsx'
  [CA-06]='src/components/layout/page-bar.spec.tsx'
  [CA-08]='src/components/layout/page-body.spec.tsx'
  [CA-10]='src/components/navigation/status-chips.spec.tsx src/features/tasks/list/task-list-view.spec.tsx'
  [CA-11]='src/features/tasks/list/task-list-view.spec.tsx'
  [CA-12]='src/features/tasks/list/task-list-view.spec.tsx'
  [CA-13]='src/features/tasks/list/task-list-view.spec.tsx'
  [CA-14]='src/features/organizations/members/member-table.spec.tsx'
  [CA-15]='src/features/tasks/detail/task-summary.spec.tsx'
  [CA-16]='src/features/tasks/detail/task-summary.spec.tsx'
  [CA-24]='src/features/tasks/list/task-list-view.spec.tsx'
  [CA-25]='src/features/tasks/list/task-list-view.spec.tsx src/components/layout/page-bar.spec.tsx'
  [CA-26]='src/components/navigation/status-chips.spec.tsx'
  [CA-36]='src/features/tasks/list/task-list-view.spec.tsx'
  [CA-37]='src/features/tasks/list/task-list-view.spec.tsx'
)
for ca in "$@"; do
  cmds=()
  if [ -n "${E2E[$ca]}" ]; then
    cmds+=("cd apps/web && pnpm exec playwright test test/e2e/${E2E[$ca]}.e2e-spec.ts -g '$ca[ :]' --reporter=list")
  fi
  if [ -n "${UNIT[$ca]}" ]; then
    cmds+=("cd apps/web && pnpm exec vitest run ${UNIT[$ca]} -t '$ca[ :]' --reporter=verbose")
  fi
  for cmd in "${cmds[@]}"; do
    code=$(python3 $CLI evidence --task integration --scenario $ca -- "$cmd" 2>&1 | python3 -c 'import json,sys; print(json.loads(sys.stdin.read()).get("exit_code"))')
    echo "$ca exit_code=$code :: $cmd"
  done
done
