"""CA-18: the e2e tests that left between two commits, read from git, against
the table of removed.md. Each proof has to exist, by the name the runner
lists, and each break has to have a recorded failure.

Usage: removed_table.py <base> <commit>, from the root of the worktree."""
import json, os, re, subprocess, sys

BASE, HEAD = sys.argv[1:3]
EVIDENCE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEST = re.compile(r"""\btest\(\s*(['"`])((?:\\.|(?!\1).)*)\1""")


def run(*args, cwd='.'):
    return subprocess.run(args, cwd=cwd, capture_output=True, text=True, check=True).stdout


def tests(commit):
    found = set()
    for path in run('git', 'ls-tree', '-r', '--name-only', commit, 'apps/web/test/e2e').split():
        if path.endswith('.e2e-spec.ts'):
            name = os.path.basename(path).removesuffix('.e2e-spec.ts')
            found |= {(name, m[1].replace("\\'", "'")) for m in TEST.findall(run('git', 'show', f'{commit}:{path}'))}
    return found


def proves(name, title):
    # The runner lists an `it.each` by its template, and escapes the quotes.
    leaf = name.replace('\\"', '"').split(' > ')[-1]
    template = '.+'.join(map(re.escape, leaf.split('%s')))
    return title == leaf or ('%s' in leaf and re.fullmatch(template, title))


gone, new = tests(BASE) - tests(HEAD), tests(HEAD) - tests(BASE)
rows = {}
for line in open(f'{EVIDENCE}/removed.md'):
    m = re.match(r'\| `([\w-]+)`: "(.*?)" \|(.*)\|$', line.strip())
    if m:
        rows[m[1], m[2]] = m[3]
listed = {}
for t in json.loads(run('npx', 'vitest', 'list', '--json', cwd='apps/web')):
    listed.setdefault(os.path.relpath(t['file'], os.path.abspath('apps/web')), []).append(t['name'])
for name, title in tests(HEAD):
    listed.setdefault(f'{name}.e2e-spec.ts', []).append(title)

problems = [f'no row: {t}' for t in gone - set(rows)] + [f'row of a test that stays: {t}' for t in set(rows) - gone]
proofs = 0
for test, row in rows.items():
    _, proof, broke = [cell.strip() for cell in row.split(' | ')]
    for file, title in re.findall(r'`([^`]+spec\.tsx?)`, "(.*?)"(?=;|$)', proof):
        path = file if file.startswith('src/') or 'e2e-spec' in file else f'src/features/tasks/{file}'
        proofs += 1
        # "...on reading it; on changing it" names two tests of the file.
        if not any(proves(name, title.split('; ')[0]) for name in listed.get(path, [])):
            problems.append(f'no such proof: {path}, {title}')
    files = re.findall(r'\((breaks/\d+\.txt)\)', broke)
    if not files or any('# Código de saída: 1' not in open(f'{EVIDENCE}/{f}').read() for f in files):
        problems.append(f'no break: {test}')
print(f'tests that left: {len(gone)}; rows of the table: {len(rows)}; new e2e tests: {len(new)}; proofs named, all of them listed by the runner: {proofs}')
print('\n'.join(problems) or 'no problem')
sys.exit(bool(problems))
