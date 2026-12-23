"""Breaks a rule at a time in a throwaway clone, and runs what should prove it.

Usage: gaps.py <clone> <CA-20|CA-21>
Exits with 1 when a break leaves everything green: the rule has no proof.
"""
import os, re, subprocess, sys
from pathlib import Path

CLONE, SCENARIO = Path(sys.argv[1]), sys.argv[2]
WEB = CLONE / 'apps/web'
ENV = {**os.environ, 'E2E_WEB_PORT': '3970', 'E2E_FAKE_API_PORT': '4970'}
STEPS = 'src/features/onboarding/steps/'
# Every e2e file that opens the sign-up from an invitation.
INVITATION_E2E = ['sign-up-from-invitation', 'auth-layout', 'account-a11y', 'password-visibility']
BREAKS = {
    'CA-20': [
        ('the sign-up from an invitation forgets the name typed after a refusal',
         'src/features/auth/register/invitation-register-form.tsx',
         '          defaultValue={state.values.name}\n', '', INVITATION_E2E),
    ],
    'CA-21': [
        ('invitationsStepAction: a 400 of the API on one email stops the next ones',
         STEPS + 'actions.ts', " || code === 'validation_error'", '', []),
        ('taskStepAction: a 401 or a forbidden of the creation of the task is not treated',
         STEPS + 'actions.ts', "    await leaveOnRefusal('task', answer);\n", '', []),
        ('organizationStepAction and invitationsStepAction: a 404 organization_not_found has no text',
         STEPS + 'step-fields.ts', "  organization_not_found: 'Organização não encontrada',\n", '', []),
    ],
}

def sh(*cmd):
    r = subprocess.run(cmd, cwd=WEB, text=True, capture_output=True, env=ENV)
    out = re.sub(r'\x1b\[[0-9;]*m', '', r.stdout + r.stderr)
    for line in out.splitlines():
        if re.search(r'^\s*(FAIL |✘|Tests  |\d+ (passed|failed))', line):
            print('   ', line.strip()[:170])
    return r.returncode

gaps = 0
for rule, file, old, new, e2e in BREAKS[SCENARIO]:
    path = WEB / file
    source = path.read_text()
    assert source.count(old) == 1, rule
    print(f'BREAK {rule}\n  {file}: {old.strip()!r} -> {new.strip()!r}', flush=True)
    path.write_text(source.replace(old, new))
    try:
        print('  the whole unit suite of the web:')
        green = sh('pnpm', 'exec', 'vitest', 'run') == 0
        if e2e:
            subprocess.run(['rm', '-rf', str(WEB / '.next')], check=True)
            assert sh('pnpm', 'build') == 0
            print('  e2e:', ', '.join(e2e))
            green &= sh('pnpm', 'exec', 'playwright', 'test', *[f'{f}.e2e-spec.ts' for f in e2e], '--reporter=list') == 0
    finally:
        path.write_text(source)
    gaps += green
    print('  =>', 'NO TEST FAILS' if green else 'caught', flush=True)
print(f'{gaps} of {len(BREAKS[SCENARIO])} breaks with no proof')
sys.exit(gaps > 0)
