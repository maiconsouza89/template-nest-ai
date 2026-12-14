# Perguntas e instruções: 002-redesign-saas / 03-conta-e-inicio

Escrito só pelo comando `question`. Não edite à mão.

## Q-03-001 · decisao · implement
- **Quando:** 2026-12-14T16:44:15Z
- **Texto:** Desvio aceito pelo orquestrador: o logout passa a redirect(loginPath('/')) em vez de redirect('/'). Com '/' fechada, o redirect da Server Action para '/' mostrava o login com a URL ainda em '/'; o destino final é o mesmo que o usuário aprovou na Q-024 (/login?next=%2F) e o que o CA-09 pede (spec.md, CA-09). Encerrar a sessão e apagar os cookies não muda. O verificador de integração confere.
- **Impacto:** apps/web/src/features/auth/user-menu/actions.ts
