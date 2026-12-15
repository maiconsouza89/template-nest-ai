# Relatório de `02-api`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `60a782df659b23ae80afe7786f31e1689260c301`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Criar uma tarefa com responsável | `apps/api/test/tasks.e2e-spec.ts` › "CA-01: answers 201 with the author and the assignee, a member, and no createdBy" | atendido | `evidence/CA-01.md` |
| CA-02 | Responsável de fora da organização | `apps/api/test/tasks.e2e-spec.ts` › "CA-02: answers 422 assignee_not_member for an account outside the organization, or none, and writes nothing"; no repositório, `tasks.repository.int-spec.ts` › "rejects as the assignee %s, and writes nothing" | atendido | `evidence/CA-02.md` |
| CA-03 | Tirar o responsável | `apps/api/test/tasks.e2e-spec.ts` › "CA-03: answers 200 with no assignee when the change sends assigneeId null" | atendido | `evidence/CA-03.md` |
| CA-04 | O responsável que sai deixa as tarefas sem responsável | `apps/api/test/tasks.e2e-spec.ts` › "CA-04: leaves the tasks of a member who leaves without an assignee, and keeps them as the author"; também "leaves the tasks of a removed member without an assignee" e a corrida em `tasks.repository.int-spec.ts` | atendido | `evidence/CA-04.md` |
| CA-05 | Buscar pelo título | `apps/api/test/tasks.e2e-spec.ts` › "CA-05: finds the tasks by a part of the title, whatever the case" | atendido | `evidence/CA-05.md` |
| CA-06 | Ordenar por prazo sem repetir nem pular | `apps/api/test/tasks.e2e-spec.ts` › "CA-06: walks the tasks by due date, nearest first and the ones without last, with no task twice nor missing"; caminhada nas três ordenações em `tasks.repository.int-spec.ts` | atendido | `evidence/CA-06.md` |
| CA-07 | Contagem por status com a busca | `apps/api/test/tasks.e2e-spec.ts` › "CA-07: answers 200 with the count of each status of the tasks the search finds, whatever the status" | atendido | `evidence/CA-07.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador da raiz da worktree, no commit `60a782d`:

- `pnpm lint`: passou, sem o cache (`TURBO_FORCE=true`); oxlint 0 erros, tsc, `lint:arch` e Prettier ok.
- `pnpm build`: passou, sem o cache; os dois apps.
- `pnpm test`: passou, sem o cache; API com 121 testes e web com 536.
- `pnpm test:int`: passou; 77 testes.
- `pnpm test:e2e`: passou; 193 testes da API e 265 do Playwright do web.
- `pnpm generate`: o `apps/api/openapi.json` e o `apps/web/src/lib/api/schema.d.ts` saíram idênticos aos do commit.

Cada cenário também foi exercitado contra a API buildada, rodando num PostgreSQL 19 e num Mailpit isolados (`evidence/CA-NN.md`, segunda execução com saída 0). As execuções com saída 1 em `CA-03` a `CA-07` são falhas do roteiro do verificador: o limite de taxa do cadastro respondeu 429 antes de o cenário começar.

## Desvios do contrato ou do plano

- Nenhum do contrato.
- Do plano, só uma extração que não muda o comportamento: `apps/api/src/database/constraint-violation.ts` é novo, e o `isUniqueViolation` passou a usá-lo, como o `isForeignKeyViolation`.
- As ações ⚠️ são as previstas no plano:
  - o cursor opaco;
  - o `migration.sql` editado em `ON DELETE SET NULL ("assignee_id")`, com comentário, resposta (a) da Q-02-001;
  - os e2e `tasks-filter` e `active-organization-switch` do web.

## Observações de convenção

- O código `assignee_not_member` ainda não está no Catálogo de `docs/api/reference/pipeline-http.md`. Fica para a `integrate`, como diz o plano.
- `TasksRepository.create` usa `findById(...)!` e depende de ser chamado dentro da transação que o service abre. Só um comentário diz isso.

## Pendências

Para a `integrate` (plano, "Fica para a `integrate`"):

- `docs/api/reference/tarefas.md`, com `author`, `assignee`, `assigneeId`, `q`, `sort`, o cursor opaco e `/tasks/counts`;
- `docs/api/reference/banco-de-dados.md`, Paginação: o cursor da lista de tarefas não é o id;
- `docs/api/reference/pipeline-http.md`, Catálogo: `assignee_not_member`;
- `docs/api/reference/arquitetura.md`, Casos aceitos: `create` e `update` de tarefas abrem transação;
- `docs/api/reference/testes.md`;
- o `docs/CHANGELOG.md` e o `docs/glossario.md` (Responsável, Autor).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (`reviews/round-01.md`), aceita sem correções.
