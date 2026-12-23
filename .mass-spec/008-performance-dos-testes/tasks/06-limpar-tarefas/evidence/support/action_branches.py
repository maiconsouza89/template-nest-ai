"""CA-19: breaks each branch of the create and delete actions, alone, in an
isolated copy of the commit; the actions.spec.ts of the action has to fail."""
import subprocess, sys, re, os
C = sys.argv[1] + '/apps/web/'
F = 'src/features/tasks/'
M = [
 ('create', 'title of spaces', "if (values.title.trim() === '')", "if (false)"),
 ('create', 'due date refused', "&& !dueAt) {", "&& !dueAt && false) {"),
 ('create', 'no session -> login', "if (!api) redirect(loginPath(PAGE));", "if (!api) redirect('/');"),
 ('create', 'signed-out while reading the org', "if (active.status === 'signed-out') await endRefusedSession(PAGE);", ""),
 ('create', 'no active org: no refresh', "    refresh();\n", ""),
 ('create', '401 of the POST', "if (answer.status === 401) await endRefusedSession(PAGE);", ""),
 ('create', 'refusal of the API', "return refusedState(answer.problem, values);", "return { values };"),
 ('create', 'success redirect', "redirect(taskCreatedPath(answer.data.id, answer.data.title));", "redirect('/tasks');"),
 ('create', 'status not sent', "status: values.status as TaskStatus", "status: 'todo' as TaskStatus"),
 ('create', 'line breaks', ".replaceAll('\\r\\n', '\\n')", ""),
 ('delete', 'no session -> login', "if (!api) redirect(loginPath(page));", "if (!api) redirect('/tasks');"),
 ('delete', 'signed-out while reading the org', "if (active.status === 'signed-out') await endRefusedSession(page);", ""),
 ('delete', 'no active org', "if (active.status !== 'active') redirect('/tasks');", "if (active.status !== 'active') redirect(page);"),
 ('delete', '401 of the DELETE', "if (answer.status === 401) await endRefusedSession(page);", ""),
 ('delete', 'success redirect', "redirect(taskDeletedPath(title))", "redirect('/tasks')"),
 ('delete', 'task_not_found', "if (code === 'task_not_found') redirect(TASK_GONE_PATH);", ""),
 ('delete', 'organization_not_found', "if (code === 'organization_not_found') redirect('/tasks');", ""),
 ('delete', 'refusal code', "taskActionRefusedPath(taskId, code)", "taskActionRefusedPath(taskId, undefined)"),
 ('problems', 'title taken', "  task_title_taken: 'title',\n", ""),
 ('problems', 'assignee not member', "  assignee_not_member: 'assigneeId',\n", ""),
 ('problems', 'validation_error field', "if (fieldErrors) return { values, fieldErrors };", ""),
 ('problems', 'unverified flag', "code === 'email_unverified'", "code === 'x'"),
]
bad = 0
for where, name, old, new in M:
    p = C + F + ('task-problems.ts' if where == 'problems' else where + '/actions.ts')
    src = open(p).read()
    assert src.count(old) == 1, (where, name, src.count(old))
    try:
        open(p, 'w').write(src.replace(old, new))
        spec = F + ('create' if where == 'problems' else where) + '/actions.spec.ts'
        r = subprocess.run(['npx', 'vitest', 'run', spec], cwd=C, capture_output=True, text=True, env={**os.environ, 'NO_COLOR': '1'})
    finally:
        open(p, 'w').write(src)
    failed = re.findall(r'^\s+× (.*?)(?: \d+ms)?$', r.stdout, re.M)
    red = r.returncode != 0 and bool(failed)
    bad += not red
    print(f"{'RED    ' if red else 'NOT RED'} {where}: {name}")
    for f in failed[:4]: print('          ×', f)
print(f'{len(M) - bad} of {len(M)} breaks are caught')
sys.exit(bool(bad))
