"""Replays every break of removed.md in a throwaway clone, and checks each proof fails with it.

Usage: replay_breaks.py <clone> <unit|e2e>
The clone is a checkout of the commit under review, with its dependencies installed.
"""
import json, os, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
CLONE, MODE = Path(sys.argv[1]), sys.argv[2]
WEB = CLONE / 'apps/web'
FEATURES = 'src/features/'

def sh(cmd, **kw):
    return subprocess.run(cmd, cwd=kw.pop('cwd', WEB), text=True, capture_output=True, **kw)

def run_unit(files):
    out = CLONE / 'vitest.json'
    out.unlink(missing_ok=True)
    sh(['pnpm', 'exec', 'vitest', 'run', '--reporter=json', f'--outputFile={out}', *files])
    report = json.loads(out.read_text())
    # Two tests of a file may have the same title, in different `describe`.
    return {(str(Path(f['name']).relative_to(WEB)), t['title'])
            for f in report['testResults'] for t in f['assertionResults'] if t['status'] == 'failed'}

rows = [l for l in (HERE / 'removed.md').read_text().splitlines() if l.startswith('| `')]
breaks = {}
for row in rows:
    removed, _, proof, how = [c.strip() for c in row.strip('| ').split(' | ')]
    ids = re.findall(r'\(breaks/([\w-]+)\.txt\)', how)
    for part in proof.split('; '):
        m = re.match(r'(e2e )?`([^`]+)`[:,] (.*)', part)
        if 'sem quebra própria' in part:
            continue
        kind = 'e2e' if m[1] else 'unit'
        names = re.findall(r'"((?:[^"]|"(?=[^,;]))*)"(?=$|[,;])', m[3]) or [m[3].strip('"')]
        path = m[2] if m[1] else ('src/' if m[2].startswith('lib/') else FEATURES) + m[2]
        for name in names:
            breaks.setdefault((kind, path, name), set()).update(
                i for i in ids if i.endswith('-e2e') == (kind == 'e2e'))

wanted = {i for (kind, *_), ids in breaks.items() if kind == MODE for i in ids}
failed_by = {}
for i in sorted(wanted):
    text = (HERE / f'breaks/{i}.txt').read_text()
    diff = text[text.index('diff --git'):text.index('\n# Prova:')].rstrip('\n') + '\n'
    applied = subprocess.run(['git', 'apply', '-'], cwd=CLONE, input=diff, text=True, capture_output=True)
    assert applied.returncode == 0, (i, applied.stderr)
    try:
        if MODE == 'unit':
            files = sorted({p for (k, p, _), ids in breaks.items() if k == 'unit' and i in ids})
            failed_by[i] = run_unit(files)
        else:
            subprocess.run(['rm', '-rf', str(WEB / '.next')], check=True)
            b = sh(['pnpm', 'build'])
            assert b.returncode == 0, (i, b.stdout[-800:])
            failed_by[i] = set()
            for (k, p, name), ids in breaks.items():
                if k == 'e2e' and i in ids:
                    r = sh(['pnpm', 'exec', 'playwright', 'test', f'{p}.e2e-spec.ts', '-g', re.escape(name), '--workers=1', '--reporter=json'],
                           env={**os.environ, 'E2E_WEB_PORT': '3970', 'E2E_FAKE_API_PORT': '4970'})
                    stats = json.loads(r.stdout[r.stdout.index('{'):])['stats']
                    print('   ', i, name[:70], stats['expected'], 'passed', stats['unexpected'], 'failed')
                    if stats['unexpected'] == 1 and stats['expected'] == 0:
                        failed_by[i].add((p, name))
    finally:
        subprocess.run(['git', 'checkout', '-q', '--', 'apps'], cwd=CLONE, check=True)

bad = 0
for (kind, path, name), ids in sorted(breaks.items()):
    if kind != MODE:
        continue
    by = [i for i in sorted(ids) if (path, name) in failed_by[i]]
    bad += not by
    print('FAILS WITH' if by else 'NEVER FAILS', ','.join(by) or ','.join(sorted(ids)), '|', path.removeprefix(FEATURES), '|', name)
print(f'{len(rows)} rows, {len(wanted)} breaks replayed ({MODE}), {bad} proofs that never fail')
sys.exit(bool(bad))
