"""Breaks, one at a time in a throwaway clone, each branch of the six actions of CA-21
and some lines of their forms, and runs the specs of the folder.

Usage: mutants.py <clone>. Exits with 1 when a break leaves them green.
"""
import subprocess, sys
from pathlib import Path
W=Path(sys.argv[1])/'apps/web'; F=W/'src/features'
M=[
('auth/login','login: api field refusal','    return fieldErrors\n      ? { values, fieldErrors }\n      : { values, formError: problemMessage(answer.problem, LOGIN_PROBLEMS) };','    return { values, formError: problemMessage(answer.problem, LOGIN_PROBLEMS) };'),
('auth/login','login: no reset of active org','  await resetActiveOrganization();\n',''),
('auth/login','login: problems map dropped','problemMessage(answer.problem, LOGIN_PROBLEMS)','problemMessage(answer.problem)'),
('auth/user-menu','logout: no session end','  await signOut();\n',''),
('auth/user-menu','logout: org cookie kept','  await deleteActiveOrganization();\n',''),
('auth/register','register: signOut on failed sign-in dropped','    await signOut();\n    redirect(REGISTERED','    redirect(REGISTERED'),
('auth/register','register: field refusal','  if (fieldErrors) return { fieldErrors };\n',''),
('auth/register','register: emailTaken','emailTaken: problemCode(problem) === \'email_already_registered\'','emailTaken: false'),
('auth/register','invitation: refused token','isRefusedLinkToken(refused, \'invalid_invitation_token\', \'invitationToken\')','false'),
('auth/register','invitation: notice of the org joined','organizationId ? invitationAcceptedPath(organizationId) : DEFAULT_NEXT','DEFAULT_NEXT'),
('auth/register','invitation: token of the new session','await getRequestApi(result.sessionToken)','await getRequestApi()'),
('auth/password-reset','forgot: api field refusal','  return fieldErrors\n    ? { values, fieldErrors }\n    : {\n        values,','  return {\n        values,'),
('auth/password-reset','forgot: limit message','problemMessage(answer.problem, LINK_REQUEST_PROBLEMS)','problemMessage(answer.problem)'),
('auth/password-reset','reset: api field refusal','    return fieldErrors\n      ? { values: {}, fieldErrors }\n      : { values: {}, formError: problemMessage(problem) };','    return { values: {}, formError: problemMessage(problem) };'),
('auth/password-reset','reset: different confirmation','form.password === form.passwordConfirmation','true'),
('auth/email-verification','verify: owner to getting started',"active.organization.role === 'owner'",'false'),
('auth/email-verification','verify: member to account',"active.status === 'active' && active.organization.role === 'owner'",'true'),
('auth/email-verification','verify: refused token','? invalid\n      : {',"? { status: 'failed', message: '' }\n      : {"),
('auth/email-verification','resend: no session','  if (!api) redirect(loginPath(DEFAULT_NEXT));\n',"  if (!api) return { status: 'sent' };\n"),
('auth/email-verification','resend: 401','  if (answer.status === 401) await endRefusedSession(DEFAULT_NEXT);\n',''),
('auth/email-verification','resend: limit','problemMessage(answer.problem, LINK_REQUEST_PROBLEMS)','problemMessage(answer.problem)'),
('onboarding/steps','all: 401 of leaveOnRefusal','  if (answer.status === 401) await endRefusedSession(gettingStartedPath(step));\n',''),
('onboarding/steps','all: forbidden of leaveOnRefusal',"  if (problemCode(answer.problem) === 'forbidden') redirect('/');\n",''),
('onboarding/steps','organization: leaveOnRefusal',"    await leaveOnRefusal('organization', answer);\n",''),
('onboarding/steps','invitations: leaveOnRefusal',"    await leaveOnRefusal('invitations', answer);\n",''),
('onboarding/steps','task: leaveOnRefusal',"    await leaveOnRefusal('task', answer);\n",''),
('onboarding/steps','invitations: validation_error of one email'," || code === 'validation_error'",''),
('onboarding/steps','invitations: already_member',"code === 'already_member' || ",''),
('onboarding/steps','task: signed-out active org',"  if (active.status === 'signed-out') {\n    await endRefusedSession(gettingStartedPath('task'));\n  }\n",''),
('onboarding/steps','task: none',"active.status === 'none' || ",''),
('onboarding/steps','task: choose'," || active.status === 'choose'",''),
('onboarding/steps','task: API down reading the active org',"  if (active.status !== 'active') {\n    return { values, formError: problemMessage(undefined) };","  if (active.status !== 'active') {\n    return { values };"),
('onboarding/steps','task: title taken',"problemCode(answer.problem) === 'task_title_taken'",'false'),
('onboarding/steps','all: unverified',"problemCode(problem) === 'email_unverified'",'false'),
('onboarding/steps','all: field refusal','  if (fieldErrors) return { values, fieldErrors };\n',''),
('onboarding/steps','invitations: role',"textOf(formData, 'role') === 'admin' ? 'admin' : 'member'","'member'"),
('onboarding/steps','invitations: problem is the first','problem ??= answer.problem','problem = answer.problem'),
('onboarding/steps/step-fields.ts','organization_not_found without a text',"  organization_not_found: 'Organização não encontrada',\n",''),
('onboarding/steps/step-fields.ts','email_delivery_failed without a text',"  email_delivery_failed: 'Não foi possível enviar o convite. Tente de novo.',\n",''),
('onboarding/steps','organization: back to the wrong step',"apiFor('organization')","apiFor('task')"),
('onboarding/steps','task: back to the wrong step',"apiFor('task')","apiFor('organization')"),
('auth/register','register: no check of the form before the API',"  if (!parsed.success) {\n    return {\n      values,\n      fieldErrors: issueFieldErrors(parsed.error.issues, REGISTER_FIELDS),","  if (!parsed.success) {\n    return {\n      values,\n      fieldErrors: {},"),
('auth/register','the values typed are not given back',"  const values = {\n    name: textOf(formData, 'name'),\n","  const values = {\n    name: '',\n"),
('auth/register/register-problems.ts','the mismatch of the email of the invitation without a text',"  invitation_email_mismatch: 'Este convite é para outro email.',\n",''),
('auth/register/invitation-register-form.tsx','the form forgets the name','          defaultValue={state.values.name}\n',''),
('auth/register/register-form.tsx','the alert loses the link to the login','<Link href="/login">Entrar</Link> ou','ou'),
('auth/email-verification/verify-email-form.tsx','the link of no use without the way to the login','<Link href="/login">Entre para pedir outro link</Link>','null'),
('auth/password-reset/reset-password-form.tsx','no link to ask for another','<Link href="/forgot-password">Pedir outro link</Link>',''),
('onboarding/steps/invitations-step-form.tsx','the emails refused leave the field','          defaultValue={state.values.emails}\n',''),
]
surv=0
for d,n,a,b in M:
    p=F/d if d.endswith(('.ts','.tsx')) else F/d/'actions.ts'; s=p.read_text(); folder=p.parent.relative_to(W)
    assert s.count(a)>=1,(n,'not found')
    p.write_text(s.replace(a,b,1))
    try:
        r=subprocess.run(['pnpm','exec','vitest','run',str(folder)],cwd=W,text=True,capture_output=True)
    finally: p.write_text(s)
    if r.returncode==0: surv+=1
    print('SURVIVES' if r.returncode==0 else 'caught  ',d,'|',n,flush=True)
print(surv,'survive of',len(M))
sys.exit(surv>0)
