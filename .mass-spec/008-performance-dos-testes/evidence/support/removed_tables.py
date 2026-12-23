#!/usr/bin/env python3
"""Verificador da integração: os e2e do web que saíram entre a base da spec e o
commit avaliado, contra as tabelas das quatro limpezas e a de leituras do axe.

Uso: removed_tables.py <clone na base, com dependências> <clone no commit, com dependências> [área]
área: 04-limpar-conta | 05-limpar-organizacoes | 06-limpar-tarefas | 07-limpar-autenticacao

Confere que todo teste que saiu tem uma linha, que toda linha é de um teste que
saiu, e que a mesma tabela está no corpo do pull request da entrega.
"""
import collections, json, os, re, subprocess, sys

BASE, HEAD = sys.argv[1:3]
AREA = sys.argv[3] if len(sys.argv) > 3 else None
TASKS = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../tasks')
FILES = {'04-limpar-conta': r'account-', '05-limpar-organizacoes': r'organization-|organizations-list|active-organization|invitations$',
         '06-limpar-tarefas': r'tasks?-', '07-limpar-autenticacao': r'auth|sign-up|password-|session$|getting-started'}
PRS = {'04-limpar-conta': '112', '05-limpar-organizacoes': '113', '06-limpar-tarefas': '111', '07-limpar-autenticacao': '114'}


# Os testes que a 03-regra-e-varreduras e as limpezas só renomearam, com o nome de depois
# (evidence/axe-removed.md e reviews/ de cada task), e o que a 03 tirou inteiro.
RENAMED = {
    ('active-organization-changes', 'a login after a session that ended elsewhere asks for the organization again'): 'CA-04: a login after a session that ended elsewhere asks for the organization again',
    ('organization-rename', 'the tab General is accessible at 1440px'): 'the notice and the error of the tab General are accessible at 1440px',
    ('organization-rename', 'the tab General is accessible at 390px'): 'the notice and the error of the tab General are accessible at 390px',
    ('organization-transfer', 'at 1440px, as an owner, with each dialog open'): 'at 1440px, as an owner, with the dialog that leaves open',
    ('organization-transfer', 'at 390px, as an owner, with each dialog open'): 'at 390px, as an owner, with the dialog that leaves open',
    ('shell', 'the shell, the login and the missing page have no violations'): 'the missing page has no violations',
    ('shell-layout', 'the list and the page of a task have no violations: Claro'): 'the page of a task has no violations: Claro',
    ('shell-layout', 'the list and the page of a task have no violations: Escuro'): 'the page of a task has no violations: Escuro',
}
BY_AXE = {('auth', 'has no violation')}


def key(file, name):
    """O arquivo e o último trecho do nome, sem o sufixo da spec: um teste que só saiu de um `describe` continua lá."""
    name = re.sub(r' \(005-conta-redesign\)', '', name.split(' › ')[-1])
    return file, re.sub(r'^without JavaScript: ', '', name).replace(', and the pages have no violations', '')


def listed(clone):
    out = subprocess.run('pnpm exec playwright test --list', shell=True, cwd=f'{clone}/apps/web', capture_output=True, text=True, check=True).stdout
    # Contados: dois testes de um arquivo podem ter o mesmo último trecho.
    return collections.Counter(key(m[1], m[2]) for m in re.finditer(r'› ([\w-]+)\.e2e-spec\.ts:\d+:\d+ › (.*)', out))


def rows(text):
    return collections.Counter(key(m[1], m[2]) for m in re.finditer(r'^\| `([\w-]+)`: "(.*?)" \|', text, re.M))


before, after = listed(BASE), listed(HEAD)
gone, new = before - after, after - before
print(f'e2e do web: {before.total()} na base, {after.total()} no commit; saíram ou mudaram de nome {gone.total()}, novos {new.total()}')
for (file, old), name in RENAMED.items():
    assert (file, old) in gone and (file, name) in new, old
    del gone[file, old], new[file, name]
assert set(BY_AXE) <= set(gone); [gone.pop(t) for t in BY_AXE]
bad = 0
for task, pattern in FILES.items():
    left = collections.Counter({t: n for t, n in gone.items() if re.match(pattern, t[0])})
    gone -= left
    if AREA and task != AREA:
        continue
    table = rows(open(f'{TASKS}/{task}/evidence/removed.md').read())
    body = json.loads(subprocess.run(['gh', 'pr', 'view', PRS[task], '--json', 'body'], capture_output=True, text=True, check=True).stdout)['body']
    pr = rows(body.replace('\r', ''))
    print(f'{task}: saíram {left.total()}, linhas de removed.md {table.total()}, linhas no PR #{PRS[task]} {pr.total()}')
    for label, extra in (('saiu sem linha', left - table), ('linha sem retirada', table - left), ('no PR e não em removed.md', pr - table), ('em removed.md e não no PR', table - pr)):
        for t in extra:
            bad = 1
            print(f'  {label}: {t}')
if not AREA:
    print(f'renomeados: {len(RENAMED)}; retirado pela 03 como leitura repetida: {len(BY_AXE)}')
    for t in gone: bad = 1; print('fora das áreas das limpezas:', t)
    for t in sorted(new): print('novo:', t)
print('RESULTADO:', 'FALHOU' if bad else 'ok')
sys.exit(bad)
