# Relatório de `04-filtrar-e-paginar`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `bf4667684801ae260e67dac5bd7e7b251b7a5ace`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-16 | Filtrar por status | `apps/web/test/e2e/tasks-filter.e2e-spec.ts`, "CA-16: filters the tasks by status"; `apps/web/src/features/tasks/list/task-list-view.spec.tsx`, "marks the status of the filter, and leaves the cursor out of it" | atendido | `evidence/CA-16.md` |
| CA-17 | Filtro sem tarefas | `apps/web/test/e2e/tasks-filter.e2e-spec.ts`, "CA-17: tells when no task has the status of the filter"; `apps/web/src/features/tasks/list/task-list-view.spec.tsx`, "tells when no task has the status of the filter" | atendido | `evidence/CA-17.md` |
| CA-18 | Status desconhecido na URL | `apps/web/test/e2e/tasks-filter.e2e-spec.ts`, "CA-18: shows every task with a status that does not exist"; `apps/web/src/features/tasks/list/task-list-query.spec.ts`, "drops a status that does not exist, or empty" | atendido | `evidence/CA-18.md` |
| CA-19 | Próxima página mantém o filtro | `apps/web/test/e2e/tasks-filter.e2e-spec.ts`, "CA-19: the next page keeps the filter"; `apps/web/src/features/tasks/list/task-list-view.spec.tsx`, "keeps the filter in the link to the next page" | atendido | `evidence/CA-19.md` |
| CA-21 | API fora do ar na lista | `apps/web/test/e2e/tasks-filter.e2e-spec.ts`, "CA-21: tells when the API does not answer" | atendido | `evidence/CA-21.md` |

## Checks

Rodados pelo verificador da raiz da worktree, sem cache do Turborepo (`TURBO_FORCE=true`) e com `apps/web/.next` apagado antes do build. Todos com saída 0.

| Check | Resultado |
|---|---|
| `pnpm lint` | passou: 6 tasks, sem violação de arquitetura, Prettier limpo |
| `pnpm build` | passou: 2 tasks |
| `pnpm test` | passou: API 97 testes, web 382 testes |
| `pnpm test:int` | passou: 61 testes |
| `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914 pnpm test:e2e` | passou: API 172 testes, web 192 testes, nenhum pulado |

## Desvios do contrato ou do plano

- A task não tem contrato.
- O Desenho do plano diz que os caminhos de login levam o `/tasks` com a query da página; a implementação leva só o `status` e descarta o `cursor`, porque o login pode terminar em outra organização (comentário em `task-list.tsx` e um sexto teste no e2e). Não toca nenhum cenário nem regra de Convenções.

## Observações de convenção

- Nenhuma violação das convenções de `apps/web` nem das do plano.
- Um `cursor` que não é um UUID (`/tasks?cursor=abc`) recebe 400 da API e a página mostra a mensagem de API fora do ar. Lido no código, não exercitado; nenhum cenário cobre.

## Pendências

Nenhuma. `evidence/probe.mjs` é o script de apoio do verificador (execução 2 de cada cenário), não um teste do repositório.

## Rodadas

Uma. A rodada 1 foi aceita sem correção.
