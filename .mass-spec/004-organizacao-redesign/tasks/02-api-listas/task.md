# 02-api-listas: busca e ordem dos membros, contagens da organização e quem convidou, na API

## Entrega

A API passa a responder o que as listas novas do web mostram: a lista de membros acha um membro pelo email e vem pela entrada na organização; a organização, na lista e no detalhe, diz quantos membros e quantos `owner`s tem; e o convite diz o email de quem convidou. O `apps/api/openapi.json` e o `schema.d.ts` do web saem regenerados.

## Cenários

- CA-09: Buscar membros pelo email
- CA-10: Membros pela entrada na organização
- CA-11: Contagens e quem convidou na resposta

## Dependências

Nenhuma. Roda na onda 1, ao lado da `03-api-propriedade`, que mexe na mesma feature; as regras da divisão estão no `breakdown.md`, Pontos de conflito.

## Limites da task

- A mudança de `invitedBy` quebra o contrato: o commit leva `!` e o rodapé `BREAKING CHANGE:`, e `pnpm generate` roda antes dos checks.
- O web tem de continuar compilando e passando nos testes com a resposta nova: a task ajusta o que lê `invitedBy` em `apps/web/src/features/organizations/` e põe a API falsa (`apps/web/test/fake-api.ts`) no contrato abaixo (`q` e a ordem dos membros, `memberCount`, `ownerCount`, `invitedBy`), sem mudar nada que o usuário vê.
- A ordem nova dos membros vem com o índice que a atende, numa migration gerada pelo `pnpm db:generate`.
- Não mexe nas rotas de transferir e excluir nem nos e-mails, que são da `03-api-propriedade`.
