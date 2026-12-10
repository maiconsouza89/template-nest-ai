# Relatório de `05-criar-tarefa`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `ca2ecd7782c07506b8edb80e3fd3b87164fe76e3`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-23 | Criar uma tarefa | `apps/web/test/e2e/task-create.e2e-spec.ts`, "CA-23: creates the task and goes to its page" | atendido | `evidence/CA-23.md` |
| CA-24 | Criar só com o título | `apps/web/test/e2e/task-create.e2e-spec.ts`, "CA-24: creates a task with only the title" | atendido | `evidence/CA-24.md` |
| CA-25 | Título vazio | `apps/web/test/e2e/task-create.e2e-spec.ts`, "CA-25: refuses a title of spaces, without a call to the API" | atendido | `evidence/CA-25.md` |
| CA-26 | Título que já existe | `apps/web/test/e2e/task-create.e2e-spec.ts`, "CA-26: refuses the title of another task, keeping the fields" | atendido | `evidence/CA-26.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `ca2ecd7`, todos com saída 0:

- `pnpm lint`, e `turbo run lint check-types lint:arch --force` sem cache: oxlint, ESLint, tsc, dependency-cruiser e Prettier sem erro.
- `pnpm build --force`, depois de apagar `apps/web/.next`.
- `pnpm test --force`: API 97 testes, web 453.
- `pnpm test:int --force`: 61 testes.
- `pnpm test:e2e --env-mode=loose` com `E2E_WEB_PORT=3915 E2E_FAKE_API_PORT=4915`: API 172 testes, web 221 (os 9 de `task-create.e2e-spec.ts` incluídos).

Cada cenário também foi exercitado fora da suíte, por um script de Chromium contra a API falsa e o servidor standalone nas portas da task (execução 2 de cada `evidence/CA-NN.md`).

## Desvios do contrato ou do plano

- A task não expõe contrato; usa o de `06-ver-e-editar` sem mudança.
- `edit/edit-form-state.ts` mudou além do que o plano cita: `EditFormState` passou a se basear em `TaskRefusedState`, de `task-problems.ts`. O tipo resultante é o mesmo.

## Observações de convenção

- O teste "without a session, goes to the login and comes back" só confere o redirecionamento com `next=/tasks/new`, não a volta depois do login.
- `turbo.json` não repassa `E2E_WEB_PORT`/`E2E_FAKE_API_PORT` ao `test:e2e` (modo estrito de env): sem `--env-mode=loose`, os e2e sobem nas portas padrão. Não é desta task.

## Pendências

Nenhuma.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (01), aceita sem correção: `reviews/round-01.md`.
