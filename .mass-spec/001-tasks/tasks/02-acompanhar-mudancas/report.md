# Relatório de `02-acompanhar-mudancas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `d68b582267e05ec6d077a64de96d9b745d7ac625`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-04 | Novo login refaz a escolha | `apps/web/test/e2e/active-organization-changes.e2e-spec.ts`, "CA-04: a new login asks for the organization again" | atendido | `evidence/CA-04.md` |
| CA-08 | Criar uma organização a torna ativa | `apps/web/test/e2e/active-organization-changes.e2e-spec.ts`, "CA-08: creating an organization makes it the active one" | atendido | `evidence/CA-08.md` |
| CA-09 | Aceitar um convite torna a organização ativa | `apps/web/test/e2e/active-organization-changes.e2e-spec.ts`, "CA-09: accepting an invitation makes its organization the active one" | atendido | `evidence/CA-09.md` |
| CA-10 | Sair da organização ativa com uma restante | `apps/web/test/e2e/active-organization-changes.e2e-spec.ts`, "CA-10: leaving the active organization makes the one left the active one" | atendido | `evidence/CA-10.md` |
| CA-11 | Removido da organização ativa com várias restantes | `apps/web/test/e2e/active-organization-changes.e2e-spec.ts`, "CA-11: removed from the active organization, with several left, has to choose one" | atendido | `evidence/CA-11.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador da raiz da worktree, no commit `d68b582`, com `apps/web/.next` apagado antes do build:

| Check | Resultado |
|---|---|
| `pnpm lint` | passou (tasks do turbo repetidas com `--force`, 6 de 6; prettier sem diferenças) |
| `pnpm build --force` | passou (2 de 2) |
| `pnpm test --force` | passou (api: 97 testes; web: 57 arquivos, 362 testes) |
| `pnpm test:int` | passou (api: 61 testes) |
| `E2E_WEB_PORT=3912 E2E_FAKE_API_PORT=4912 pnpm test:e2e` | passou (api: 172 testes; web: 192 testes) |

## Desvios do contrato ou do plano

Nenhum. O login chama `resetActiveOrganization()`, e não `syncActiveOrganization()` como o `task.md` cita: é a decisão Q-030, já no contrato de `01-organizacao-ativa` e no plano.

## Observações de convenção

- `docs/web/reference/testes.md` (Unidade) diz que as Server Actions são cobertas só pelo e2e; `create/actions.spec.ts` e `leave/actions.spec.ts` já existiam e a task só os acompanhou, com `syncActiveOrganization` em mock.
- O CA-04 já passava antes da task (o logout apaga o cookie); o teste sem ID da sessão encerrada por fora é o que depende de `resetActiveOrganization()`.

## Pendências

Nenhuma.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correção.
