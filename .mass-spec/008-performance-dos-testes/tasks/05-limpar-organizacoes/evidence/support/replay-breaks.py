"""Verificador, CA-16: reaplica cada quebra de breaks/ numa cópia descartável do
commit, roda a prova que fica e confere que falha o teste citado em removed.md.

Uso: python3 replay-breaks.py <cópia do repositório com as dependências> [unit|e2e]"""
import glob, os, re, subprocess, sys
R, MODE = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'unit'
HERE = os.path.dirname(os.path.abspath(__file__)) + '/../'
E2E = {'01-e2e': ('active-organization-changes', 'CA-04: a login after a session that ended elsewhere'),
       '05-e2e': ('active-organization-changes', 'CA-11: removed from the active organization'),
       '06-e2e': ('organization-switcher', 'CA-06 account without an organization'),
       '09-e2e': ('active-organization-switch', 'CA-06: switches the active organization from the header'),
       '41-e2e': ('organization-roles', 'an admin invites only as a member'),
       '45-e2e': ('organization-roles', 'a member only sees and leaves')}
def sh(c, cwd=R, **k):
    r = subprocess.run(c, shell=True, cwd=cwd, capture_output=True, text=True, **k)
    r.out = re.sub(r'\x1b\[[0-9;]*m', '', r.stdout + r.stderr); return r
def pw(f, name):
    return sh(f"pnpm exec playwright test '/{f}\\.e2e' -g '{name}' --reporter=list", R + '/apps/web')
def build():
    r = sh('rm -rf apps/web/.next; pnpm --filter web build')
    assert r.returncode == 0, r.out[-1500:]
table = [l for l in open(HERE + 'removed.md') if l.startswith('| `')]
bad = 0
if MODE == 'e2e':
    build()
    for f, name in E2E.values():
        r = pw(f, name); m = re.search(r'\d+ passed.*', r.out)
        print(f'sem quebra: {f}: "{name}": saída {r.returncode}, {m and m.group(0)}'); bad += r.returncode != 0
failed = {}
for path in sorted(glob.glob(HERE + 'breaks/*.txt')):
    n = os.path.basename(path)[:-4]
    if (n in E2E) != (MODE == 'e2e'): continue
    t = open(path).read()
    diff = t[t.index('diff --git'):t.index('\n$ ')].rstrip() + '\n'
    a = sh('git apply --recount --unidiff-zero -', input=diff)
    assert a.returncode == 0, (n, a.stderr)
    try:
        assert all('.spec.' not in p and p.startswith('apps/web/src/') for p in sh('git diff --name-only').stdout.split('\n') if p)
        if MODE == 'e2e':
            build(); r = pw(*E2E[n])
            err = re.search(r'^\s*(Error: .*)$', r.out, re.M)
            ok = r.returncode != 0 and '1 failed' in r.out and E2E[n][1] in r.out
            print(('falhou  ' if ok else 'PASSOU  ') + f'{n}: {E2E[n][0]}: "{E2E[n][1]}": {err and err.group(1)}', flush=True)
            bad += not ok
        else:
            cmd = re.search(r'^\$ (vitest run .*)$', t, re.M).group(1)
            r = sh('pnpm exec ' + cmd, R + '/apps/web')
            failed[n] = [l for l in re.findall(r'FAIL  (.*)$', r.out, re.M) if ' > ' in l]
    finally: sh('git checkout -- apps')
if MODE == 'unit':
    for l in table:
        c = [x.strip() for x in l.strip().strip('|').split(' | ')]
        ids = re.findall(r'breaks/([\w-]+)\.txt', c[3])
        main = c[2].split('também a exercita')[0]
        proofs = re.findall(r'(e2e )?`[^`]+`: "(.*?)"(?=;| \(|$)', main)
        proofs = [(e, q) for e, q in proofs] ; assert proofs and ids, c
        for e, q in proofs:
            key = q.split('…')[0]
            hit = [i for i in ids if any(key in x for x in failed.get(i, []))]
            ok = bool(hit) or (e and any(i in E2E for i in ids)); bad += not ok
            print(('falhou  ' if hit else 'ver e2e ' if ok else 'PASSOU  ') + f'{c[0]} -> {"e2e " if e else ""}"{q}" [{", ".join(hit or [i for i in ids if i in E2E])}]')
    print(f'{len(table)} testes retirados na tabela')
print('provas que não falharam:', bad); sys.exit(bool(bad))
