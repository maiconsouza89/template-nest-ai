# Relatório de `05-tarefa-detalhe`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `4a03a1265bdb71d2b869889e1e56738b9e5cd9bc`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-15 | Detalhe da tarefa em duas colunas | `apps/web/test/e2e/task-detail-layout.e2e-spec.ts` (CA-15 shows the task in two columns); `apps/web/src/features/tasks/detail/task-summary.spec.tsx` (CA-15); `apps/web/src/features/tasks/task.spec.ts` (formatDate) | atendido | `evidence/CA-15.md` |
| CA-16 | Tarefa sem descrição | `apps/web/test/e2e/task-detail-layout.e2e-spec.ts` (CA-16 tells the task has no description); `apps/web/src/features/tasks/detail/task-summary.spec.tsx` (CA-16) | atendido | `evidence/CA-16.md` |
| CA-17 | Detalhe da tarefa numa janela estreita | `apps/web/test/e2e/task-detail-layout.e2e-spec.ts` (CA-17 puts the properties under the description in a narrow window) | atendido | `evidence/CA-17.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree da task, no commit `4a03a126`, depois de apagar `apps/web/.next`:

| Check | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .` (e `pnpm lint`) | 0, sem cache |
| `pnpm exec turbo run build --force` | 0, sem cache |
| `pnpm exec turbo run test --force` | 0: API 223, web 1053, sem cache |
| `pnpm test:int` | 0: 108, sem cache |
| `E2E_WEB_PORT=3935 E2E_FAKE_API_PORT=4935 pnpm test:e2e` | 0: API 309, web 467 (o `web:build` do cache é o build forçado do mesmo commit) |

## Desvios do contrato ou do plano

Nenhum. A task não tem contrato. As duas dúvidas do plano ficaram na opção A recomendada (Q-021): o `Person` com o email sob o nome no painel, e Editar e Excluir no celular no topo, pelo `PageBar` da `02-shell`, e não entre "Criada por" e a descrição, como no frame `464:2411`.

## Observações de convenção

- O CA-15 do e2e usa a autora "Ana Souza", porque o `createTask()` da API falsa cria tarefas da ana (plano, passo 2); os dados exatos do cenário (Bruno Lima) ficam no unitário.
- `apps/web/test/e2e/support.ts` ganhou o helper `taskDescription`, numa seção da task, fora da tabela de arquivos do plano; é só um helper de teste.
- Entre 900px e ~1100px, com o menu lateral aberto, a coluna da esquerda fica estreita, como o plano previa.

## Pendências

Nenhuma. Documentação, `docs/CHANGELOG.md` e glossário caem na fase `integrate`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma: a rodada 01, aceita sem achados (`reviews/round-01.md`).
