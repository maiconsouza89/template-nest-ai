"""Verificador, CA-17: quebra cada ramo das duas ações, numa cópia descartável
do commit, e confere que o actions.spec.ts da ação falha.

Uso: python3 mutate-actions.py <cópia do repositório com as dependências>"""
import re, subprocess, sys
WEB = sys.argv[1] + '/apps/web'
INV, ACT = 'src/features/invitations/actions', 'src/features/active-organization/actions'
M = [
 (INV, 'sem ida ao login sem sessão', "if (!api) redirect(loginPath(page));", "if (!api) return { status: 'idle' };"),
 (INV, 'sem trocar a organização ativa', "await syncActiveOrganization(answer.data.id);", ""),
 (INV, 'sem o aviso do sucesso', "redirect(invitationAcceptedPath(answer.data.id));", "redirect('/account');"),
 (INV, '401 não encerra a sessão', "if (answer.status === 401) await endRefusedSession(page);", ""),
 (INV, '400 não volta à página', "[400, 403, 422]", "[403, 422]"),
 (INV, '403 não volta à página', "[400, 403, 422]", "[400, 422]"),
 (INV, '422 não volta à página', "[400, 403, 422]", "[400, 403]"),
 (INV, 'API fora do ar sem mensagem', "return { status: 'failed', message: problemMessage(answer.problem) };", "return { status: 'idle' };"),
 (INV, 'sair não encerra a sessão', "await signOut();", ""),
 (INV, 'sair não volta ao convite', "redirect(invitationPath(textOf(formData, 'token')));", "redirect('/login');"),
 (ACT, 'aceita redirectTo de fora', "redirectTo && safeNext(redirectTo) === redirectTo ? redirectTo : undefined", "redirectTo ? redirectTo : undefined"),
 (ACT, 'sem sessão não encerra', "state.status === 'signed-out'", "false"),
 (ACT, 'volta sempre ao padrão', "destination ?? DEFAULT_NEXT", "DEFAULT_NEXT"),
 (ACT, 'sem a volta padrão', "destination ?? DEFAULT_NEXT", "destination ?? '/x'"),
 (ACT, 'não troca com uma ativa', "(state.status === 'active' || state.status === 'choose')", "state.status === 'choose'"),
 (ACT, 'não aceita a primeira escolha', "(state.status === 'active' || state.status === 'choose')", "state.status === 'active'"),
 (ACT, 'aceita quem não é membro', "state.organizations.some(({ id }) => id === organizationId)", "organizationId"),
 (ACT, 'não grava o cookie', "await writeActiveOrganization(organizationId);", ""),
 (ACT, 'não vai ao redirectTo', "if (destination) redirect(destination);", ""),
 (ACT, 'não renderiza de novo', "  refresh();", ""),
]
def spec(f):
    r = subprocess.run(['pnpm','exec','vitest','run',f + '.spec.ts'], cwd=WEB, capture_output=True, text=True, env=None)
    out = re.sub(r'\x1b\[[0-9;]*m', '', r.stdout + r.stderr)
    fails = sorted({l.split(' > ')[-1] for l in re.findall(r'FAIL  (.*)$', out, re.M) if ' > ' in l})
    m = re.search(r'Tests +(.*)', out)
    return r.returncode, m and m.group(1), fails
bad = 0
for f in (INV, ACT):
    code, n, _ = spec(f); print(f'sem quebra: {f}.spec.ts: saída {code}, {n}'); bad += code != 0
for f, name, a, b in M:
    p = f'{WEB}/{f}.ts'; src = open(p).read(); assert src.count(a) == 1, (name, src.count(a))
    try:
        open(p, 'w').write(src.replace(a, b)); code, n, fails = spec(f)
    finally: open(p, 'w').write(src)
    ok = code != 0 and bool(fails); bad += not ok
    print(('falhou  ' if ok else 'PASSOU  ') + f'{f.split("/")[2]}: {name}: {n}: ' + ' | '.join(x[:110] for x in fails))
print('quebras sem prova:', bad); sys.exit(bool(bad))
