# Plano de 02-api

## Desenho

**Banco**

- `apps/api/src/tasks/tasks.table.ts`
  - Coluna `assigneeId: uuid('assignee_id')`, que aceita vazio.
  - Nenhuma FK simples para `users`. O responsável leva uma FK composta, `tasks_assignee_membership_fkey`: `foreignKey({ name, columns: [organizationId, assigneeId], foreignColumns: [organizationMembers.organizationId, organizationMembers.userId] }).onDelete('set null')`. `organizationMembers` vem de `organizations.table.ts`, que é arquivo público. O nome fica na constante `TASKS_ASSIGNEE_MEMBERSHIP_FKEY`.
  - Índices: `tasks_organization_id_assignee_id_index`, para a ação da FK quando um vínculo some, e `tasks_organization_id_due_at_id_index`, para a ordenação `due`.
- **O que a FK composta resolve:**
  - garante que o responsável é membro. Uma conta inexistente ou de fora dá o SQLSTATE 23503, que vira o 422;
  - sair (`OrganizationsService.leave`), ser removido (`removeMember`) e ter a conta excluída (a cascata de `organization_members.user_id`) apagam o vínculo, e o PostgreSQL zera só `assignee_id`, no mesmo comando e na mesma transação. O `author` não muda;
  - `organizations/` fica intocado, sem `organizations` importar `tasks`, o que seria um ciclo. O `arch:graph` não muda.
- `apps/api/drizzle/<ts>_add_assignee_to_tasks/`
  - Gerada pelo `pnpm db:generate --name=add_assignee_to_tasks`.
  - No `migration.sql`, a ação da FK vira `ON DELETE SET NULL ("assignee_id")`, com um comentário SQL que explica o motivo, como no precedente `20261203193726_move_tasks_to_organizations`. O Drizzle Kit gera `SET NULL` sem a lista de colunas, que zeraria também o `organization_id`, `NOT NULL`, e daria 500 ao sair da organização. O `snapshot.json` não se edita.
  - As tarefas que já existem ficam sem responsável.

**Infraestrutura**

- `apps/api/src/database/foreign-key-violation.ts` (novo), com spec: `isForeignKeyViolation(error, constraint)`, o SQLSTATE 23503, percorrendo a cadeia de `cause` como o `isUniqueViolation`.
- `apps/api/src/database/like.ts` (novo), com spec: `containsPattern(text)` escapa `\`, `%` e `_` e envolve o texto em `%…%`. Fica na infraestrutura porque a próxima feature copia a busca.
- `apps/api/src/http/pagination.ts`: `pageResponseSchema(item, cursor = z.uuid())`. As tarefas passam `z.string()`; as outras listas não mudam.

**Feature `tasks`**

- `tasks.errors.ts`: `AssigneeNotMemberError extends UnprocessableEntityException`, com `errorCode: 'assignee_not_member'`, o texto do contrato e `cause`.
- `tasks.cursor.ts` (novo), puro, sem Drizzle, com spec:
  - `TASK_SORTS = ['newest', 'oldest', 'due']`, e `TaskCursor = { sort, id, dueAt? }`;
  - `encodeTaskCursor(sort, row)` monta o base64url de `{ "s", "id" }`, com `"v"` (o `dueAt` em ISO, ou `null`) só em `due`;
  - `decodeTaskCursor(text)` devolve um `TaskCursor` ou `undefined`, validando por um `z.discriminatedUnion` em `s`. O `s` é o que deixa recusar um cursor de outra ordenação, como entre `newest` e `oldest`.
- `tasks.schemas.ts`
  - `assigneeId: z.uuid().optional()` no create; no update, `z.uuid().nullable()` dentro do `.partial()`, o único `.nullable()`.
  - `q`: `z.string().trim().max(200)`, com vazio virando `undefined`.
  - `listTasksQuerySchema = pageQuerySchema.extend({ status, q, sort: z.enum(TASK_SORTS).default('newest'), cursor })`. O `cursor` decodifica num `transform`: malformado dá erro em `cursor`, e um `.refine` com `path: ['cursor']` exige a mesma ordenação. Os dois casos dão 400 `validation_error`.
  - `taskCountsQuerySchema = z.object({ q })`, que descarta `status`.
- `tasks.repository.ts`
  - Tipo `TaskWithPeople = Omit<Task, 'createdBy' | 'assigneeId'> & { author: Person | null; assignee: Person | null }`, com `Person = { id, email }`.
  - Um builder privado com `alias(users, 'author')` e `alias(users, 'assignee')` em `leftJoin`. `findById` e `findPage` passam por ele.
  - `create` e `update` fazem o `INSERT` ou o `UPDATE ... RETURNING id` e depois o `findById`. O mapeamento de constraints acrescenta `isForeignKeyViolation(error, TASKS_ASSIGNEE_MEMBERSHIP_FKEY)` → `AssigneeNotMemberError`.
  - `findPage(org, { limit, status?, q?, sort, after? })`:
    - `newest`: `id < after.id`, `ORDER BY id DESC`;
    - `oldest`: `id > after.id`, `ORDER BY id ASC`;
    - `due` com prazo no cursor: `(due_at > v) OR (due_at = v AND id > aid) OR due_at IS NULL`;
    - `due` com prazo `null` no cursor: `due_at IS NULL AND id > aid`;
    - a ordem de `due` é `due_at ASC NULLS LAST`, depois `id ASC`;
    - o `q` entra por `ilike(tasks.title, containsPattern(q))`;
    - a página sai por `toPage(rows, limit, (row) => encodeTaskCursor(sort, row))`.
  - `countByStatus(org, { q? })`: uma query só, com `count(*)` e um `count(*) FILTER (WHERE status = …)` por status, que já devolve os zeros.
- `tasks.service.ts`: `create` e `update` ganham `@Transactional()`, para gravar e ler na mesma conexão. A participação continua conferida sem trava. `counts(userId, organizationId, { q })` é novo e confere o vínculo antes. `list` repassa `sort`, `q` e `after`.
- `tasks.mapper.ts`: `taskResponseSchema` troca `createdBy` por `author` e `assignee`, cada um `z.object({ id: z.uuid(), email: z.email() }).nullable()`; `taskCountsResponseSchema` tem `.meta({ id: 'TaskCountsResponse', example })`. Os exemplos são os do `contract.md`.
- `tasks.controller.ts`: `@Get('counts')` declarado antes de `@Get(':id')`, com `@ApiOkResponse({ standardSchema: taskCountsResponseSchema })`; a lista passa a `pageResponseSchema(taskResponseSchema, z.string())`.

**Geração e web**

- `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts` saem do `pnpm generate`.
- `apps/web/test/fake-api.ts`:
  - a tarefa ganha `author`, com o email tirado das contas, e `assignee`, e perde `createdBy`;
  - `POST` e `PATCH` aceitam `assigneeId`, com 400 para o que não é UUID, 422 `assignee_not_member` para quem não é membro, e `null` no `PATCH`;
  - `GET` aceita `q`, `sort` e o cursor opaco, com a mesma codificação da API e o 400 dela;
  - ganha a rota `GET …/tasks/counts`;
  - sair, remover um membro e o `DELETE /__organizations/:id/members` zeram o responsável;
  - exporta `taskCursor(sort, task)` para os testes;
  - o comentário do topo ganha uma linha por rota.
- `apps/web/src/features/tasks/list/list-tasks.api.ts` manda `sort: 'oldest'`, a ordem de hoje, para nada visível mudar; a `03-web-lista` troca isso.
- As fixtures de `detail/task-header.spec.tsx` e `list/task-list-view.spec.tsx` trocam `createdBy` por `author` e `assignee`. `list/list-tasks.api.spec.ts` e os e2e `tasks-filter` e `active-organization-switch`, que montam a URL com o cursor igual ao id, passam a usar `taskCursor()`.

**Fica para a `integrate`:** `docs/api/reference/tarefas.md`; `banco-de-dados.md`, Paginação; `pipeline-http.md`, Catálogo; `arquitetura.md`, Casos aceitos (create e update passam a abrir transação); `testes.md`. O relatório da task lista esses itens.

## Passos

1. **Aceitação, em `apps/api/test/tasks.e2e-spec.ts`**, um teste por cenário, com o ID no nome:
   - `CA-01`: `POST` com o `assigneeId` de um membro responde 201 com `author` e `assignee` `{ id, email }` e sem `createdBy`. Falha porque o `assigneeId` é descartado.
   - `CA-02`: `POST` e `PATCH` com a conta de outra organização e com um UUID inexistente respondem 422 `/problems/assignee_not_member`, em `application/problem+json`, e um `GET` mostra que nada foi gravado. Falha com 201 e 200.
   - `CA-03`: `PATCH { assigneeId: null }` responde 200 com `assignee: null`. Falha com 400.
   - `CA-04`: Bia é responsável por duas tarefas, uma criada por ela. Depois do `DELETE /organizations/:id/membership`, as duas vêm com `assignee: null`, e a dela mantém `author` = Bia. Mais um caso, sem ID, para a remoção por `DELETE …/members/:userId`.
   - `CA-05`: `?q=relat` traz os dois relatórios, sem "Pagar contas".
   - `CA-06`: `?sort=due&limit=2`, seguindo o `nextCursor`, dá a ordem exata, sem repetir nenhuma tarefa.
   - `CA-07`: `GET /tasks/counts?q=relat` responde `{ all: 2, todo: 1, doing: 0, done: 1 }`. Falha com 400, porque cai em `:id`.

   Ao fim: `pnpm --filter api exec vitest run --project e2e test/tasks.e2e-spec.ts`, e os 7 falham pelos motivos acima.
2. **No mesmo arquivo, os erros das rotas novas:**
   - `assigneeId` que não é UUID, `q` com 201 caracteres e `sort=title` → 400;
   - cursor malformado e cursor de `due` usado com `sort=oldest` → 400, com o erro em `cursor`;
   - `/tasks/counts` sem sessão → 401, e para quem não é membro → 404.
3. **Unitários novos:**
   - `apps/api/src/tasks/tasks.cursor.spec.ts`: ida e volta em cada ordenação, `dueAt` `null`, base64 inválido, JSON sem `id` e `s` desconhecido;
   - `apps/api/src/database/like.spec.ts`;
   - `apps/api/src/database/foreign-key-violation.spec.ts`: o 23503 numa `cause` aninhada, e outra constraint dando `false`.
4. **`apps/api/src/tasks/tasks.service.spec.ts`:**
   - a fixture passa a `TaskWithPeople`;
   - quem não é membro é recusado também em `counts`;
   - `list` repassa `sort`, `q` e `after`;
   - `create` e `update` repassam `assigneeId`, inclusive `null`.
5. **`apps/api/src/tasks/tasks.repository.int-spec.ts`**, com um vínculo em `organization_members` no `beforeEach`:
   - `author` e `assignee` com o email, e `author: null` depois que a conta é excluída;
   - responsável de fora ou inexistente dá `AssigneeNotMemberError`, sem gravar nada;
   - o vínculo apagado zera o responsável só nas tarefas daquela organização;
   - a conta excluída zera o responsável;
   - a organização excluída leva as tarefas atribuídas, sem erro;
   - **corrida:** atribuir e remover o vínculo ao mesmo tempo (`Promise.allSettled`) nunca deixa um responsável que não é membro;
   - `findPage` em `newest`, `oldest` e `due`, com prazos iguais e vazios, numa caminhada completa sem repetir nem pular;
   - `q` com `%` literal, sem diferença de caixa;
   - `countByStatus` com zeros e com `q`.
6. **Implementação, na ordem:**
   1. `tasks.table.ts`;
   2. `pnpm db:generate --name=add_assignee_to_tasks` e a edição do `ON DELETE SET NULL ("assignee_id")`, com o comentário;
   3. `database/foreign-key-violation.ts` e `database/like.ts`;
   4. `tasks.errors.ts`, `tasks.cursor.ts` e `tasks.schemas.ts`;
   5. `tasks.repository.ts`, `tasks.service.ts`, `tasks.mapper.ts` e `http/pagination.ts`;
   6. `tasks.controller.ts`.

   Antes de escrever, consultar o Context7 sobre as APIs do Drizzle que o repositório ainda não usa (`alias`, `getColumns`, `ilike`, `sql` no `orderBy`, `foreignKey` composta) e confirmar a falta da lista de colunas no `onDelete`. Ao fim: os passos 1 a 5 passam, menos o teste do OpenAPI.
7. **`pnpm generate`:** regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`. Ao fim, `test/openapi.e2e-spec.ts` passa.
8. **Os testes que já existiam em `tasks.e2e-spec.ts`:**
   - o 201 compara `author` e `assignee`;
   - a lista paginada usa `sort=oldest`, ou a ordem de `newest`, com o cursor opaco.

   Ao fim: `pnpm test:e2e` da API passa.
9. **`apps/web/test/fake-api.ts`** no contrato novo inteiro, como no Desenho. Ao fim: o `tsc` aceita o arquivo com o `schema.d.ts` novo.
10. **Web:**
    - `list-tasks.api.ts` com `sort: 'oldest'`;
    - as fixtures dos dois specs;
    - `list-tasks.api.spec.ts`;
    - os dois e2e com cursor.

    Ao fim: `pnpm lint`, `pnpm test` e `pnpm test:e2e` do web passam, sem nenhuma mudança visível.
11. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade).

## Convenções

- A migration é gerada pelo `pnpm db:generate --name=<o que mudou>` e lida antes de aplicar (`docs/api/how-to/criar-migration.md`, passos 2 e 3). O `migration.sql` pode ser editado antes de ir a qualquer banco, e o `snapshot.json` não (`docs/api/reference/banco-de-dados.md`, Migrations). A edição leva um comentário SQL, como em `apps/api/drizzle/20261203193726_move_tasks_to_organizations/migration.sql`.
- O 422 sai da violação da constraint, comparada pelo nome, e não de uma consulta antes (`docs/api/reference/arquitetura.md`, Banco de dados, "Consultar se o valor existe antes de inserir"). O erro convertido leva `cause` (mesmo arquivo, Erros e logs).
- `.nullable()` só em `assigneeId` do `PATCH` (`docs/api/reference/arquitetura.md`, Validação de entrada).
- A atribuição concorrente com a remoção do vínculo tem um teste com chamadas simultâneas (`docs/api/reference/arquitetura.md`, Banco de dados; `docs/api/how-to/testar-codigo-que-usa-o-banco.md`, Teste de uma corrida).
- O commit é `feat(tasks)!:`, com o rodapé `BREAKING CHANGE:` cobrindo três mudanças: `createdBy` trocado por `author` e `assignee`; o cursor UUID recusado; e a ordem padrão, que passa a `newest` (`CONTRIBUTING.md`, Mudanças incompatíveis).

## Ações ⚠️ previstas

- **O cursor de `GET /tasks` passa a ser opaco.** O `nextCursor` vira um base64url de `{ s, id, v? }`, e não o `id`. O cursor UUID, aceito hoje, responde 400, e no OpenAPI o `nextCursor` da lista de tarefas deixa de ser `format: uuid`. A lista de tarefas diverge da regra escrita em `docs/api/reference/banco-de-dados.md`, Paginação ("o cursor é o id"), que muda na `integrate`. As outras listas continuam com o cursor `id`.
- **O `migration.sql` é editado à mão** para `ON DELETE SET NULL ("assignee_id")`, divergindo da saída do Drizzle Kit. O `drizzle-orm` instalado não expressa a lista de colunas da ação. O `AGENTS.md`, Fontes de consulta, manda levar a divergência ao usuário.
- **Mudar e2e do web fora das áreas da task:** `apps/web/test/e2e/tasks-filter.e2e-spec.ts` e `active-organization-switch.e2e-spec.ts`, que montam a URL com o cursor igual ao id.
