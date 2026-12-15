# Relatório de `06-web-tarefa`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `e36c0151a13f7c29385f82edea66638cca9b9274`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-21 | A tarefa em leitura | `apps/web/test/e2e/task-edit.e2e-spec.ts` "CA-21: shows the task to read, with Editar and Excluir"; `apps/web/src/features/tasks/detail/task-summary.spec.tsx` "CA-21: shows every field of the task, with no field of a form" | atendido | `evidence/CA-21.md` |
| CA-22 | Editar e salvar | `apps/web/test/e2e/task-edit.e2e-spec.ts` "CA-22: edits and saves, back to the task to read"; `edit/actions.spec.ts` "goes to the task to read, telling it was saved" | atendido | `evidence/CA-22.md` |
| CA-23 | Cancelar a edição | `apps/web/test/e2e/task-edit.e2e-spec.ts` "CA-23: cancels the edition, with no change" | atendido | `evidence/CA-23.md` |
| CA-24 | Tirar o responsável pelo web | `apps/web/test/e2e/task-edit.e2e-spec.ts` "CA-24: takes the assignee out"; `edit/actions.spec.ts` "CA-24: sends no assignee as null, which takes it out" | atendido | `evidence/CA-24.md` |
| CA-25 | Excluir pelo diálogo | `apps/web/test/e2e/task-delete.e2e-spec.ts` "CA-25: deletes the task, from the dialog" | atendido | `evidence/CA-25.md` |
| CA-26 | Acessibilidade das páginas de tarefas | `apps/web/test/e2e/tasks-a11y.e2e-spec.ts` "CA-26: the pages of the tasks have no violation", nos temas light e dark | atendido | `evidence/CA-26.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `e36c015`:

| Check | Resultado |
|---|---|
| `pnpm lint` (e `pnpm exec turbo run lint check-types lint:arch --force`) | passou (0) |
| `pnpm build` (com `apps/web/.next` apagado e `turbo run build --force` antes) | passou (0) |
| `pnpm test` | passou (0): API 121, web 611 |
| `pnpm test:int` | passou (0): 77 |
| `E2E_WEB_PORT=3916 E2E_FAKE_API_PORT=4916 pnpm test:e2e` | passou (0): API 193, web 286 |

## Desvios do contrato ou do plano

- Nenhum que mude o contrato: a task não tem contrato, e as peças da raiz (`task-status-badge.tsx`, `task-due.tsx`) são idênticas às do `breakdown.md`.
- Mudanças fora do que o plano descreve, sem reprovação:
  - `toDueInputs` (`task-fields.ts`) passou a manter os segundos do prazo, o que antes fazia `toLocalInput`.
  - Entrou o arquivo `detail/task-actions.tsx`, que esconde Editar e Excluir no modo de edição.

## Observações de convenção

1. `toDueInputs` mudou de comportamento num arquivo dono da `04-web-criar`, além da limpeza prevista. A mudança tem teste e vale registrar na `integrate`.
2. O e2e do CA-25 tira o ponteiro de cima de "Nova tarefa" antes do axe. Isso sugere que o hover desse botão, que é da lista (`03`), tem contraste abaixo do AA. Vale conferir na integração.
3. Em `edit/actions.spec.ts`, o teste do 401 passou a cobrir o `PATCH`; o 401 no `findTask` (prazo ou descrição vazios) ficou sem teste unitário.
4. Os frames `368:3537` e `368:4350` batem com a tela. A trilha do shell diz "Tarefas" onde o frame diz "Tarefa", fora do diff desta task.

## Pendências

- Na regressão do merge da `05-web-lista-ordem`, rodar de novo `tasks-a11y.e2e-spec.ts`: nesta worktree, a lista a 390px ainda é a tabela.
- Na `integrate`, documentar `docs/web/reference/tarefas.md` (a leitura, a edição por `?edit=1`, o aviso "Tarefa salva", o diálogo de exclusão, o fim do `?delete=1`), `arquitetura.md` (`task-page.ts`, `task-status-badge.tsx`, `task-due.tsx`), `componentes.md` (`alert-dialog` e as duas mudanças à mão) e `testes.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01: aceita, com todos os cenários atendidos e sem correção.
