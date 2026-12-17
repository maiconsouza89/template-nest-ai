# 10-web-zona-de-perigo: excluir a conta pelo web

## Entrega

A aba Zona de perigo mostra o que impede a exclusão, com um link para cada organização que bloqueia, e exclui a conta pelo diálogo com a senha, listando as organizações que vão junto. Depois, o navegador vai ao login com "Sua conta foi excluída". A task fecha com o axe nas três abas, nos cadastros e nos diálogos.

## Cenários

- CA-36: A Zona de perigo bloqueada
- CA-37: Excluir a conta pelo web
- CA-38: A senha errada no diálogo de exclusão
- CA-40: Acessibilidade da área da conta

## Dependências

- `05-api-exclusao`, por `merge`: as rotas de exclusão na API falsa.
- `09-web-seguranca`, por `merge`: a aba Segurança e os diálogos dela, que o CA-40 confere.

## Limites da task

- O aviso "Sua conta foi excluída" entra nos avisos do login (`src/features/auth/login/login-notice.tsx`).
- Depois da exclusão, o cookie da sessão é apagado, como no logout.
- O e2e de acessibilidade é um arquivo novo, `account-a11y`, no molde do `organization-a11y`.
