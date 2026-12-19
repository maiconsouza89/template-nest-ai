# Relatório de `04-tarefas-lista`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 3, commit `a6b6a756a4d35f76836ddf7419d700179a380779`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-07 | Lista larga no computador | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-07 the list is wide, and a long title is whole" | atendido | `evidence/CA-07.md` |
| CA-10 | Chips de status com contador | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-10 the chips of the status, with the count of each"; unitários em `status-chips.spec.tsx` e `task-list-view.spec.tsx` | atendido | `evidence/CA-10.md` |
| CA-11 | Linha inteira da tarefa abre a tarefa | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-11 the whole row of a task opens it"; unitário em `task-list-view.spec.tsx` | atendido | `evidence/CA-11.md` |
| CA-12 | Autor só com o avatar | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-12 the author only by the avatar"; unitário em `task-list-view.spec.tsx` | atendido | `evidence/CA-12.md` |
| CA-13 | Autor de conta excluída | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-13 the author of an account that was deleted"; unitário em `task-list-view.spec.tsx` | atendido | `evidence/CA-13.md` |
| CA-24 | Item inteiro da lista no celular | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-24 the whole item of a task opens it" (toque na linha de baixo e no avatar do responsável); unitário em `task-list-view.spec.tsx` | atendido | `evidence/CA-24.md` |
| CA-25 | Nova tarefa flutuante no celular | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-25 "Nova tarefa" floats at the bottom right"; unitários em `task-list-view.spec.tsx` e `page-bar.spec.tsx` | atendido | `evidence/CA-25.md` |
| CA-26 | Chips que não cabem no celular | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-26 the chips that do not fit scroll sideways, faded at the edge"; unitário em `status-chips.spec.tsx` | atendido | `evidence/CA-26.md` |
| CA-36 | Primeiro uso das tarefas para quem pode convidar | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-36 the first use, for who can invite"; unitário em `task-list-view.spec.tsx` | atendido | `evidence/CA-36.md` |
| CA-37 | Primeiro uso das tarefas para quem não pode convidar | `apps/web/test/e2e/tasks-layout.e2e-spec.ts` › "CA-37 the first use, for who cannot invite"; unitário em `task-list-view.spec.tsx` | atendido | `evidence/CA-37.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador no `HEAD` `a6b6a756`, da raiz da worktree, com `apps/web/.next` apagado antes:

| Check | Resultado |
|---|---|
| `pnpm lint` | saída 0; também `pnpm exec turbo run lint check-types lint:arch --force` (6 tarefas, `Cached: 0`) e `pnpm exec prettier --check .`, saída 0 |
| `pnpm build --force` | saída 0 (`Cached: 0`) |
| `pnpm test --force` | saída 0: API 223, web 1061 |
| `pnpm test:int --force` | saída 0: 108 |
| `E2E_WEB_PORT=3934 E2E_FAKE_API_PORT=4934 pnpm test:e2e --force` | saída 0: API 309/309, web 477 passed |

## Desvios do contrato ou do plano

Nenhum. A task não tem contrato; as ações ⚠️ são as previstas no plano, e `src/components/ui/` não mudou (o visual de tabela ficou no `className` da `TaskTable`).

## Observações de convenção

- Na tabela do computador, os gatilhos de tooltip (nome e avatar do Responsável, avatar do Autor) não abrem a tarefa; o resto da linha abre. Segue o plano (gatilho do Autor `relative z-10`), mas a Premissa do `spec.md` diz que "a linha inteira abre a tarefa": decisão para o orquestrador.
- `test/e2e/shell-layout.e2e-spec.ts` (da `02-shell`) mantém uma cópia local de `openTasks`, igual à do `support.ts`: unificar na fase `integrate`.

## Pendências

- Na fase `integrate`: a documentação em `docs/web/` (lista de tarefas com chips, linha clicável, celular e primeiro uso), o `CHANGELOG` e a unificação do `openTasks`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Três rodadas.

1. Rodada 01: o e2e `task-create.e2e-spec.ts` › "comes from the link of the list" clicava "Nova tarefa" no Skeleton e falhava. Correção (`361745a9`, `cd518719`): o helper `openTasks`, no fim do `support.ts`, espera a lista antes de agir, e `tasks-filter`/`tasks-a11y` passaram a usá-lo.
2. Rodada 02: CA-24 parcial, porque tocar o avatar do responsável no item do celular não abria a tarefa (o `Avatar` posicionado ficava acima do link esticado). Correção (`a6b6a756`): `pointer-events-none` no invólucro do `TaskAssigneeAvatar`, e o e2e do CA-24 passou a tocar também o avatar.
3. Rodada 03: todos os cenários atendidos e todos os checks passando.
