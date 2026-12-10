# Relatório de `06-ver-e-editar`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `bd661ef87cdd2aa5c41dcb31eabadcb6a7a1132c`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-27 | Ver uma tarefa | `apps/web/test/e2e/task-edit.e2e-spec.ts`, "CA-27: shows the task, in its form"; `task-header.spec.tsx`; `task-fields.spec.ts` | atendido | `evidence/CA-27.md` |
| CA-28 | Tarefa de outra organização | `apps/web/test/e2e/task-edit.e2e-spec.ts`, "CA-28: does not find the task of another organization"; `find-task.api.spec.ts` | atendido | `evidence/CA-28.md` |
| CA-29 | Editar uma tarefa e mudar o status | `apps/web/test/e2e/task-edit.e2e-spec.ts`, "CA-29: saves the title and the status"; `edit/update-task.api.spec.ts` | atendido | `evidence/CA-29.md` |
| CA-30 | Título de outra tarefa na edição | `apps/web/test/e2e/task-edit.e2e-spec.ts`, "CA-30: refuses the title of another task"; `edit/update-task.api.spec.ts` | atendido | `evidence/CA-30.md` |
| CA-31 | Esvaziar a descrição ou o prazo gravados | `apps/web/test/e2e/task-edit.e2e-spec.ts`, "CA-31: does not erase the description or the due date"; `edit/actions.spec.ts` | atendido | `evidence/CA-31.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador da raiz da worktree, no commit avaliado; todos com saída 0.

| Check | Resultado |
|---|---|
| `pnpm lint` | passou (oxlint, eslint, `tsc`, dependency-cruiser e Prettier) |
| `pnpm build --force`, depois de apagar `apps/web/.next` | passou; a rota `/tasks/[taskId]` sai como Partial Prerender |
| `pnpm test --force` | passou: web 64 arquivos e 417 testes, API 97 testes |
| `pnpm test:int` | passou: 61 testes |
| `E2E_WEB_PORT=3916 E2E_FAKE_API_PORT=4916 pnpm test:e2e` | passou: API 172 testes; web todos, com os 14 de `task-edit.e2e-spec.ts` |

## Desvios do contrato ou do plano

- Do contrato: nenhum.
- Do plano: `find-task.api.ts` ficou na raiz da feature `tasks`, e não em `detail/`, porque o fluxo `edit/` também o usa e um fluxo não importa outro.
- Do plano: `useFieldChecks()` ganhou a opção `optional`, para a descrição e o prazo não saírem com `required`; sem ela, o comportamento é o de antes.

## Observações de convenção

- `edit/actions.spec.ts` testa a Server Action no Vitest com a sessão em mock; `docs/web/reference/testes.md` diz que as Server Actions são cobertas pelo e2e. O repositório já tem o mesmo molde nas ações de `features/organizations/`.
- A página "Tarefa não encontrada" responde HTTP 200, porque o `notFound()` roda dentro do `<Suspense>`, como na página da organização.

## Pendências

- A documentação em `docs/web/reference/`, o `docs/CHANGELOG.md` e o glossário ficam para a fase `integrate`, como o `breakdown.md` prevê.
- No merge, depois da `04-filtrar-e-paginar`: em `list/task-list.tsx`, manter as mudanças da `04` e o import de `NoOrganization` da raiz da feature.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma. A rodada 01 foi aceita sem correção.
