# 05-api-exclusao: excluir a conta na API

## Entrega

A conta vê o que a exclusão dela levaria e se exclui com a senha: sai das organizações com outros membros, leva junto as em que é a única integrante, é recusada quando é o único `owner` de uma organização com outros membros, e os convites que enviou continuam valendo. Depois, sai o email "Sua conta foi excluída". O `invitedBy` do convite passa a poder ser `null`.

## Cenários

- CA-14: A prévia da exclusão
- CA-15: Excluir a conta
- CA-16: O único owner bloqueia a exclusão
- CA-17: A senha errada não exclui
- CA-18: Ninguém entra numa organização que está sendo excluída
- CA-19: O email da conta excluída
- CA-20: O envio que falha não desfaz a exclusão

## Dependências

- `01-design`, por `merge`: o texto do email "Sua conta foi excluída" é o dos frames aprovados (Lições, "Texto de um quadro do Figma implementado antes do gate do design").
- `02-api-nome`, por `merge`: a pessoa com `name` no `invitedBy` e a migration anterior.
- `03-api-senha`, por `merge`: a feature `account` e o erro `invalid_password`.

## Limites da task

- `invitedBy` anulável quebra o contrato: o commit leva `!` e o rodapé `BREAKING CHANGE:`, e `pnpm generate` roda antes dos checks. A chave estrangeira muda numa migration gerada pelo `pnpm db:generate`.
- O web tem de continuar compilando e passando nos testes com `invitedBy` anulável: a task faz em `apps/web/src/features/organizations/invite/` só o mínimo para isso, sem desenho novo; "Conta excluída" em "Convidado por" é da `07-web-pessoas`.
- A exclusão usa a trava das organizações e a regra do último `owner` da feature `organizations`, pelos arquivos públicos dela; não as copia (`breakdown.md`, Decisões transversais).
- O email sai depois do commit, e a falha não desfaz nada (`spec.md`, Limites).
- Põe as rotas na API falsa do web, no contrato abaixo.
