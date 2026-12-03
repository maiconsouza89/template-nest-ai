# Tarefas

Referência da feature `tasks`: as rotas, os campos, a tabela, os erros e o que cada camada faz. É a feature mais completa do template: tem as cinco operações de um recurso, filtro, paginação, dono e unicidade. É a feature de referência: para criar outra a partir dela, veja [Criar uma feature](../how-to/criar-uma-feature.md).

## Rotas

Ficam sob `/api/v1`. Todas exigem o access token de uma conta com o email verificado e só alcançam as tarefas dessa conta.

| Rota | Entrada | Resposta | Erros |
|---|---|---|---|
| `POST /tasks` | Body com os [campos](#campos) | 201 com a tarefa | 400 `validation_error`, 409 `task_title_taken` |
| `GET /tasks` | `?status=&limit=&cursor=` | 200 com `{ items, nextCursor }` | 400 `validation_error` |
| `GET /tasks/:id` | | 200 com a tarefa | 400 `validation_error`, 404 `task_not_found` |
| `PATCH /tasks/:id` | Body com os campos a mudar | 200 com a tarefa | 400 `validation_error`, 404 `task_not_found`, 409 `task_title_taken` |
| `DELETE /tasks/:id` | | 204, sem corpo | 400 `validation_error`, 404 `task_not_found` |

Todas respondem também 401 sem token e 403 `email_unverified` enquanto a conta não verifica o email; veja [Quem pode chamar](#quem-pode-chamar).

Uma tarefa, em todas as respostas:

```json
{
  "id": "0198c0de-0000-7000-8000-000000000002",
  "title": "Escrever o relatório",
  "description": null,
  "status": "todo",
  "dueAt": "2026-12-24T12:00:00.000Z",
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

- A resposta é montada por `toTaskResponse`, de `src/tasks/tasks.mapper.ts`, que lista os campos um a um: uma coluna nova só aparece depois de listada no mapper.
- O dono não aparece na resposta: é sempre quem chama.
- `description` e `dueAt` vêm `null` quando a tarefa não os tem.

## Campos

| Campo | Regra | Em `POST` |
|---|---|---|
| `title` | Texto de 1 a 200 caracteres, sem contar os espaços das pontas, que são removidos. Único entre as tarefas da conta. | Obrigatório. |
| `description` | Texto de até 2000 caracteres. | Opcional. |
| `status` | `todo`, `doing` ou `done`. | Opcional; `todo` por padrão. |
| `dueAt` | Data e hora em ISO 8601 com fuso (`2026-12-24T09:00:00-03:00` ou terminada em `Z`). É devolvida em UTC. | Opcional. |

- Qualquer outro campo do body é ignorado: `id` e o dono não são definidos por quem chama.
- `title` e `description` com o caractere NUL (`\u0000`), que o PostgreSQL não grava num `text`, não são recusados pelo schema: a query falha e a resposta é 500. Um projeto que precise do 400 acrescenta um `refine` ao campo.
- Os schemas estão em `src/tasks/tasks.schemas.ts`.

### `PATCH`

- Todo campo pode faltar; o que falta fica como está.
- Nenhum campo aceita `null`: `{ "description": null }` responde 400. Uma descrição ou um prazo já gravados não são apagados por esta rota.
- Um body sem nenhum dos campos responde 400.
- Mudar o `title` para o de outra tarefa da conta responde 409. Mandar o título que a tarefa já tem é aceito.

### `GET /tasks`

- Lista as tarefas da conta em ordem de criação e aceita `?limit=&cursor=`; veja [Paginação](banco-de-dados.md#paginação).
- `?status=` deixa só as tarefas naquele status, e vale junto com o cursor. Um status desconhecido responde 400.

## Quem pode chamar

| Quem chama | Resposta |
|---|---|
| Sem token, ou com token inválido | 401; veja [Autenticação](autenticacao.md#respostas-401). |
| Conta com o email não verificado | 403 `email_unverified`, em todas as rotas. |
| Conta com o email verificado, de qualquer papel | A rota atende, sobre as tarefas da própria conta. |

- O email verificado é exigido por `@Authenticate({ verifiedEmail: true })` no controller. A conferência é do guard de autenticação e acontece antes da validação: um body inválido de uma conta não verificada recebe 403, e não 400.
- `@Can.Anyone()` no controller libera as rotas a toda conta autenticada, sem policy; veja [Autorização](autorizacao.md#negada-por-padrão).
- Quais tarefas a conta alcança é decidido pelas queries: todas filtram pelo dono.

## Tarefa de outra conta

A tarefa de outra conta responde 404 `task_not_found` em `GET`, `PATCH` e `DELETE`, igual a uma tarefa que não existe. A resposta não revela que o ID existe.

- Vale também para `admin`: as queries não têm exceção para o papel.
- Um `:id` que não é um UUID responde 400 `validation_error`, com `errors: [{ path: 'id', ... }]`: o controller o valida com `@Param('id', { schema: taskIdSchema })`. Veja [Pipeline HTTP](pipeline-http.md#id-na-rota).

## Tabela `tasks`

Declarada em `src/tasks/tasks.table.ts`.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada pelo banco com `uuidv7()`. |
| `owner_id` | `uuid` | Obrigatório. Chave estrangeira para `users.id`, com `ON DELETE CASCADE`: as tarefas somem com a conta. |
| `title` | `text` | Obrigatório. Único por dono (`tasks_owner_id_title_unique`): é o exemplo de violação de unicidade que vira 409, e pode sair num projeto que não precise dela. |
| `description` | `text` | Opcional. |
| `status` | `text` | `todo`, `doing` ou `done` (`tasks_status_check`); `todo` por padrão. |
| `due_at` | `timestamptz` | Opcional. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação. |
| `updated_at` | `timestamptz` | Obrigatório; hora do banco na criação e em toda atualização feita pelo repositório. |

- O índice `tasks_owner_id_id_index`, em `(owner_id, id)`, atende a lista paginada de um dono.
- Os limites de tamanho de `title` e `description` são dos schemas, não do banco.
- O arquivo também exporta o tipo `Task` (uma linha da tabela, com os campos em camelCase), `TASK_STATUSES` e `TaskStatus`.

## Erros

Declarados em `src/tasks/tasks.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `TaskNotFoundError` | `NotFoundException` | `task_not_found` | 404 |
| `TaskTitleTakenError` | `ConflictException` | `task_title_taken` | 409 |

## `TasksService`

Todo método recebe o dono como primeiro argumento. O controller passa o `id` do usuário autenticado. O `TasksModule` não exporta o service.

| Método | Resultado | Erro |
|---|---|---|
| `create(ownerId, task)` | A tarefa criada. | `TaskTitleTakenError` quando o dono já tem uma tarefa com o título. |
| `list(ownerId, { limit, cursor?, status? })` | Uma página das tarefas do dono: `{ items, nextCursor }`. | |
| `findOne(ownerId, id)` | A tarefa. | `TaskNotFoundError` quando o dono não tem a tarefa. |
| `update(ownerId, id, changes)` | A tarefa atualizada. | `TaskNotFoundError`; `TaskTitleTakenError` quando o título novo é de outra tarefa do dono. |
| `delete(ownerId, id)` | Nada. | `TaskNotFoundError` quando o dono não tem a tarefa. |

## Repositório

O `TasksRepository`, de `src/tasks/tasks.repository.ts`, é uma classe `@Injectable()` registrada nos `providers` do módulo. O service a injeta pela própria classe: `constructor(private readonly tasks: TasksRepository)`.

| Método | Comportamento |
|---|---|
| `create(ownerId, task)` | Um `INSERT ... RETURNING` dos campos nomeados. A violação de `tasks_owner_id_title_unique` vira `TaskTitleTakenError`, com o erro do driver em `cause`. |
| `findById(ownerId, id)` | Um `SELECT ... WHERE owner_id = ... AND id = ...`. Devolve a tarefa, ou `undefined`. |
| `findPage(ownerId, { limit, cursor?, status? })` | Um `SELECT` das tarefas do dono com `id` maior que o cursor, no status pedido, em ordem de `id`, com uma linha a mais que o `limit`. |
| `update(ownerId, id, changes)` | Um `UPDATE ... WHERE owner_id = ... AND id = ... RETURNING`. Devolve a tarefa, ou `undefined` quando o dono não a tem. Um campo `undefined` não é alterado. `changes` precisa ter ao menos um campo. |
| `delete(ownerId, id)` | Um `DELETE ... WHERE owner_id = ... AND id = ... RETURNING`. Devolve `true` quando apagou uma linha. |

- Toda query filtra pelo dono. Nenhum método lê a tarefa para conferir o dono depois.
- `update` e `delete` são uma instrução só, sem leitura antes: uma tarefa apagada por outra requisição no meio do caminho continua apagada.
- O título duplicado é decidido pela constraint única, não por uma consulta anterior: de duas criações simultâneas com o mesmo título, uma cria a tarefa e a outra recebe `TaskTitleTakenError`.

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `src/tasks/tasks.service.spec.ts` | Unitário | A regra do service: a tarefa que o dono não tem vira `TaskNotFoundError`. O repositório é trocado por `{ provide: TasksRepository, useValue }`. |
| `src/tasks/tasks.repository.int-spec.ts` | Integração | Um caso por comportamento de cada método: o filtro por dono, a paginação, o filtro por status, a constraint única (com duas criações simultâneas do mesmo título) e a alteração de uma tarefa que não existe. |
| `test/tasks.e2e-spec.ts` | E2E | De cada rota, o caminho feliz e o erro principal, mais o 401 sem token e o 403 `email_unverified`. |

O mapper e os schemas não têm spec próprio: o e2e compara o corpo inteiro da resposta e manda um body inválido. O critério de cada camada está em [Testes](testes.md#o-que-testar-em-cada-camada).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/tasks/tasks.module.ts` | `TasksModule`: registra o controller, o service e o repositório. |
| `src/tasks/tasks.controller.ts` | As cinco rotas. |
| `src/tasks/tasks.schemas.ts` | Schemas Zod do `:id`, do body de criação, do body de alteração e da query da lista. |
| `src/tasks/tasks.mapper.ts` | `toTaskResponse`: a resposta das rotas. |
| `src/tasks/tasks.service.ts` | `TasksService`. |
| `src/tasks/tasks.repository.ts` | `TasksRepository`. |
| `src/tasks/tasks.table.ts` | Tabela `tasks` e os tipos `Task` e `TaskStatus`. |
| `src/tasks/tasks.errors.ts` | Erros de domínio. |
| `src/database/page.ts` | `Page`, `PageParams`, `toPage` e `mapPage`; veja [Paginação](banco-de-dados.md#paginação). |
| `src/database/unique-violation.ts` | `isUniqueViolation`; veja [Banco de dados](banco-de-dados.md#violação-de-unicidade). |
