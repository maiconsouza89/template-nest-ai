# Relatório de `03-api-propriedade`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `8f86bb3a667e2e08ef5696f24b1dc6cfe38318b2`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Transferir a propriedade | `apps/api/test/organizations.e2e-spec.ts`, "POST /organizations/:organizationId/transfer › CA-01: answers 200 with the caller now an admin…" | atendido | `evidence/CA-01.md` |
| CA-02 | Transferir para quem já é owner | `apps/api/test/organizations.e2e-spec.ts`, "… › CA-02: answers 409 already_owner for an owner, and no role changes" | atendido | `evidence/CA-02.md` |
| CA-03 | Só um owner transfere | `apps/api/test/organizations.e2e-spec.ts`, "… › CA-03: answers 403 forbidden to an admin, and no role changes" | atendido | `evidence/CA-03.md` |
| CA-04 | O e-mail da propriedade transferida | `apps/api/test/organizations.e2e-spec.ts`, "… › CA-04: mails the new owner, with who transferred and the link to the organization, and no one else" | atendido | `evidence/CA-04.md` |
| CA-05 | O envio que falha não desfaz a transferência | `apps/api/test/organizations.e2e-spec.ts`, "… › CA-05: answers 200 and keeps the transfer when the email cannot be sent" | atendido | `evidence/CA-05.md` |
| CA-06 | Excluir a organização | `apps/api/test/organizations.e2e-spec.ts`, "DELETE /organizations/:organizationId › CA-06: answers 204 and deletes the organization with its tasks, memberships and invitations" | atendido | `evidence/CA-06.md` |
| CA-07 | Só um owner exclui | `apps/api/test/organizations.e2e-spec.ts`, "DELETE … › CA-07: answers 403 forbidden to an admin, and the organization stays" | atendido | `evidence/CA-07.md` |
| CA-08 | O e-mail de quem é removido | `apps/api/test/organizations.e2e-spec.ts`, "the email to who is removed › CA-08: mails the member removed, with who removed them, and not one who leaves" | atendido | `evidence/CA-08.md` |

Cada cenário também foi exercitado por fora do teste, contra a API compilada, um banco de verificação e o Mailpit local (execuções do `ca.py` em cada `evidence/CA-NN.md`). CA-05 rodou numa instância com o SMTP inalcançável e tem o log da falha (execução 2).

## Checks

<!-- Cada check rodado e o resultado. -->

| Check | Resultado |
|---|---|
| `pnpm lint` | passou; e de novo sem cache (`turbo run lint check-types lint:arch --force` + `prettier --check .`) |
| `pnpm build` | passou; e de novo com `--force` |
| `pnpm test` | passou; e de novo com `--force` (API 126, web 644) |
| `pnpm test:int` | passou (82 testes, com as quatro corridas novas sob a trava) |
| `pnpm test:e2e` | API passou (212). O web falhou na primeira rodada (20 falhas em telas que a unidade não toca) porque a worktree `01-design` rodava o Playwright ao mesmo tempo nas portas 3901/4901; isolado em `E2E_WEB_PORT=3933 E2E_FAKE_API_PORT=4933 pnpm --filter web test:e2e`, passaram os 295 |

O `schema.d.ts` do web é idêntico ao que o `openapi-typescript` gera do `openapi.json` commitado, e o teste `OpenAPI` do e2e da API passou.

## Desvios do contrato ou do plano

- Contrato: nenhum desvio.
- Plano:
  - `service.delete` apaga os convites da organização antes da cascata (`OrganizationInvitationsRepository.deleteAllOf`), para que uma aceitação de convite em andamento termine sem deadlock. Tem teste de integração.
  - Fora do plano: `src/tasks/` (`tasks.repository.ts`, `tasks.table.ts`, `tasks.repository.int-spec.ts`). Uma tarefa criada enquanto a organização é excluída responde 404 `organization_not_found`, e não mais 500 pela chave estrangeira. O teste antigo `lets other database errors through` continua, com a mesma asserção, sobre outra chave estrangeira.

## Observações de convenção

- `organization-invitations.repository.ts`: o JSDoc de `deleteSentBy` ficou em cima de `deleteAllOf`, que entrou entre os dois, e `deleteSentBy` ficou sem comentário.
- O commit mexe em `src/tasks/`, mas o escopo dele é só `organizations`.
- O teste de integração "keeps an owner when two owners transfer to each other at once" transfere de Ana e de Bia para Caio, e não de uma para a outra; o nome engana.

## Pendências

Para a `integrate`, como o plano prevê:

- `docs/api/reference/pipeline-http.md`, Catálogo: `already_owner` (o `task.md`, Limites, pede isso).
- `docs/api/reference/configuracao.md`: `ORGANIZATION_URL`, obrigatória; no `docs/CHANGELOG.md`, como mudança de configuração (ação ⚠️ do plano).
- `docs/api/reference/organizacoes.md`: as rotas `POST /organizations/:id/transfer` e `DELETE /organizations/:id`, as habilidades `transferOwnership` e `delete` da policy, a seção de transferir e excluir, com os convites apagados antes da cascata, e o e-mail de remoção.
- `docs/api/reference/email.md`: os templates `organization-member-removed` e `organization-ownership-transferred`.
- A mudança em `src/tasks/`: uma tarefa criada durante a exclusão da organização responde 404 (`docs/api/reference/tarefas.md` ou o documento da feature).
- Depois do merge da `02-api-listas`, rodar `pnpm generate` de novo na integração.
- Os textos dos e-mails não foram comparados aos frames da página E-mails do Figma, que a `01-design` entrega na mesma onda.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1 rodada, sem correção: os oito cenários atendidos no commit `8f86bb3`.
