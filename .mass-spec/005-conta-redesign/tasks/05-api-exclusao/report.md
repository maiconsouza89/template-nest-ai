# Relatório de `05-api-exclusao`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `4a340855e9cd7752e98a3a86d1869dcea5395c38`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-14 | A prévia da exclusão | `apps/api/test/account-deletion.e2e-spec.ts`, "CA-14 (005-conta-redesign): previews…"; pilha real `evidence/support/exercise.mjs CA-14` | atendido | `evidence/CA-14.md` |
| CA-15 | Excluir a conta | `apps/api/test/account-deletion.e2e-spec.ts`, "CA-15 (005-conta-redesign): answers 204…"; pilha real `exercise.mjs CA-15` | atendido | `evidence/CA-15.md` |
| CA-16 | O único owner bloqueia a exclusão | `apps/api/test/account-deletion.e2e-spec.ts`, "CA-16 (005-conta-redesign): answers 409 sole_owner…"; `apps/api/src/organizations/organizations.service.int-spec.ts`, "CA-16 (005-conta-redesign): writes nothing when one organization blocks…"; pilha real `exercise.mjs CA-16` | atendido | `evidence/CA-16.md` |
| CA-17 | A senha errada não exclui | `apps/api/test/account-deletion.e2e-spec.ts`, "CA-17 (005-conta-redesign): answers 422 invalid_password…"; pilha real `exercise.mjs CA-17` | atendido | `evidence/CA-17.md` |
| CA-18 | Ninguém entra numa organização que está sendo excluída | `apps/api/src/organizations/organizations.service.int-spec.ts`, os dois "CA-18 (005-conta-redesign): …" (o determinístico e as cinco rodadas concorrentes); pilha real `exercise.mjs CA-18`, 12 rodadas com as duas ordens | atendido | `evidence/CA-18.md` |
| CA-19 | O email da conta excluída | `apps/api/test/account-deletion.e2e-spec.ts`, "CA-19 (005-conta-redesign): mails the deleted account only…"; pilha real com Mailpit, `exercise.mjs CA-19` | atendido | `evidence/CA-19.md` |
| CA-20 | O envio que falha não desfaz a exclusão | `apps/api/test/account-deletion.e2e-spec.ts`, "CA-20 (005-conta-redesign): answers 204 when the email cannot be sent…"; pilha real com SMTP fechado, `exercise.mjs CA-20`, e a linha do log | atendido | `evidence/CA-20.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados da raiz da worktree, depois de `rm -rf apps/web/.next` e com o build forçado. Todos saíram com código 0.

- `pnpm exec turbo run lint check-types lint:arch --force`: 0
- `pnpm exec prettier --check .`: 0
- `pnpm lint`: 0
- `pnpm exec turbo run build --force`: 0
- `pnpm test`: 0 (API 158/158, web 837/837)
- `pnpm test:int`: 0 (101/101)
- `pnpm test:e2e`, com `E2E_WEB_PORT=3925 E2E_FAKE_API_PORT=4925`: 0 (API 264/264, web 354/354)

Também:

- O `drizzle-kit check` responde "Everything's fine".
- A migration se aplica num banco limpo.
- O `schema.d.ts`, regenerado do `openapi.json` commitado, sai idêntico ao do commit.

## Desvios do contrato ou do plano

Nenhum.

## Observações de convenção

- O CA-18 do `spec.md` diz "409 'sole_owner' com a 'Solo'", mas o contrato (Q-008) manda responder sem a lista, e a implementação segue o contrato. Vale alinhar a redação do cenário.
- O e2e do CA-16 processa a organização que bloqueia antes das outras. O desfazer de uma organização já apagada fica coberto no `int-spec` (CA-16).
- O 409 e o 422 aparecem no OpenAPI só pela resposta `default` (`ProblemDetails`), como na rota vizinha da troca de senha.
- Quando outra requisição exclui a conta no meio, a exclusão responde 401 (`missing_credentials`), um caso que o contrato não lista. Equivale a "Sem sessão".

## Pendências

Para a `integrate`, como o plano previa:

- `sole_owner` no Catálogo e o limite de `DELETE /users/me` em `docs/api/reference/pipeline-http.md`;
- em `organizacoes.md`, o `invitedBy` anulável, o `LEFT JOIN` e o fim da regra "a conta apagada leva os convites";
- a exclusão em `autenticacao.md` e no documento da feature `account`;
- `email.md`;
- o CHANGELOG, com a quebra e a migration.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, sem correção: `reviews/round-01.md`.
