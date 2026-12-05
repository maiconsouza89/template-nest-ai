# Tarefas

Referência da feature `tasks`: as rotas, os campos, a tabela, os erros e o que cada camada faz. É a feature mais completa do template: tem as cinco operações de um recurso, filtro, paginação, unicidade e dados que pertencem a uma [organização](organizacoes.md). É a feature de referência: para criar outra a partir dela, veja [Criar uma feature](../how-to/criar-uma-feature.md).

## Rotas

Ficam sob `/api/v1/organizations/:organizationId`. Todas exigem o access token de uma conta com o email verificado que seja membro da organização do caminho, e só alcançam as tarefas dessa organização.

| Rota | Entrada | Resposta | Erros |
|---|---|---|---|
| `POST /tasks` | Body com os [campos](#campos) | 201 com a tarefa | 400 `validation_error`, 409 `task_title_taken` |
| `GET /tasks` | `?status=&limit=&cursor=` | 200 com `{ items, nextCursor }` | 400 `validation_error` |
| `GET /tasks/:id` | | 200 com a tarefa | 400 `validation_error`, 404 `task_not_found` |
| `PATCH /tasks/:id` | Body com os campos a mudar | 200 com a tarefa | 400 `validation_error`, 404 `task_not_found`, 409 `task_title_taken` |
| `DELETE /tasks/:id` | | 204, sem corpo | 400 `validation_error`, 404 `task_not_found` |

As rotas da tabela omitem o prefixo `/organizations/:organizationId`: o caminho inteiro de uma tarefa é `/api/v1/organizations/:organizationId/tasks/:id`. Todas respondem também 401 sem token, 403 `email_unverified` enquanto a conta não verifica o email e 404 `organization_not_found` a quem não é membro; veja [Quem pode chamar](#quem-pode-chamar).

Uma tarefa, em todas as respostas:

```json
{
  "id": "0198c0de-0000-7000-8000-000000000002",
  "title": "Escrever o relatório",
  "description": null,
  "status": "todo",
  "dueAt": "2026-12-24T12:00:00.000Z",
  "createdBy": "0198c0de-0000-7000-8000-000000000001",
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

- A resposta é montada por `toTaskResponse`, de `apps/api/src/tasks/tasks.mapper.ts`, que lista os campos um a um: uma coluna nova só aparece depois de listada no mapper.
- O formato vem de `taskResponseSchema`, schema Zod do mesmo arquivo, com um `example`, que o documento OpenAPI mostra como o componente `TaskResponse`. O tipo `TaskResponse` é inferido dele, e o controller o declara no [OpenAPI](pipeline-http.md#o-que-entra-no-documento) em cada rota: `@ApiCreatedResponse` na criação, `@ApiOkResponse` na leitura e na alteração, `pageResponseSchema(taskResponseSchema)` na lista e `@ApiNoContentResponse` na exclusão. As datas saem como texto ISO 8601.
- `createdBy` é o `id` da conta que criou a tarefa. Vem `null` depois que essa conta é excluída.
- A organização não aparece na resposta: é a do caminho.
- `description` e `dueAt` vêm `null` quando a tarefa não os tem.

## Campos

| Campo | Regra | Em `POST` |
|---|---|---|
| `title` | Texto de 1 a 200 caracteres, sem contar os espaços das pontas, que são removidos. Único entre as tarefas da organização. | Obrigatório. |
| `description` | Texto de até 2000 caracteres. | Opcional. |
| `status` | `todo`, `doing` ou `done`. | Opcional; `todo` por padrão. |
| `dueAt` | Data e hora em ISO 8601 com fuso (`2026-12-24T09:00:00-03:00` ou terminada em `Z`). É devolvida em UTC. | Opcional. |

- Qualquer outro campo do body é ignorado: `id`, a organização e `createdBy` não são definidos por quem chama.
- `title` e `description` com o caractere NUL (`\u0000`), que o PostgreSQL não grava num `text`, não são recusados pelo schema: a query falha e a resposta é 500. Um projeto que precise do 400 acrescenta um `refine` ao campo.
- Os schemas estão em `apps/api/src/tasks/tasks.schemas.ts`.

### `PATCH`

- Todo campo pode faltar; o que falta fica como está.
- Nenhum campo aceita `null`: `{ "description": null }` responde 400. Uma descrição ou um prazo já gravados não são apagados por esta rota.
- Um body sem nenhum dos campos responde 400.
- Mudar o `title` para o de outra tarefa da organização responde 409. Mandar o título que a tarefa já tem é aceito.

### `GET /tasks`

- Lista as tarefas da organização, de qualquer autor, em ordem de criação e aceita `?limit=&cursor=`; veja [Paginação](banco-de-dados.md#paginação).
- `?status=` deixa só as tarefas naquele status, e vale junto com o cursor. Um status desconhecido responde 400.

## Quem pode chamar

| Quem chama | Resposta |
|---|---|
| Sem token, ou com token inválido | 401; veja [Autenticação](autenticacao.md#respostas-401). |
| Conta com o email não verificado | 403 `email_unverified`, em todas as rotas. |
| Conta com o email verificado que não é membro da organização, ou organização que não existe | 404 `organization_not_found`, em todas as rotas. A resposta não diz se a organização existe. |
| Membro com o email verificado, de qualquer [papel na organização](organizacoes.md#papéis) | A rota atende, sobre todas as tarefas da organização, de qualquer autor. |

- O email verificado é exigido por `@Authenticate({ verifiedEmail: true })` no controller. A conferência é do guard de autenticação e acontece antes da validação: um body inválido de uma conta não verificada recebe 403, e não 400.
- `@Can.Anyone()` no controller libera as rotas a toda conta autenticada, sem policy; veja [Autorização](autorizacao.md#negada-por-padrão).
- O service confere a participação com `OrganizationsService.membership()` antes de cada operação, e as queries filtram pela organização. O papel na organização não muda nada nas tarefas; o papel do sistema (`users.role`) também não: um `admin` só alcança as organizações de que é membro.
- A conferência não trava a participação: um membro removido no mesmo instante em que escreve uma tarefa ainda pode concluir essa escrita. Veja [Casos aceitos](arquitetura.md#participação-conferida-sem-trava-nas-tarefas).

## Quando um membro sai

As tarefas pertencem à organização, não a quem as criou:

- Quem sai ou é removido da organização deixa as tarefas que criou nela, com o `createdBy` dele, e passa a receber 404 `organization_not_found` nas rotas dela.
- Quando a conta é excluída, as tarefas ficam, com `createdBy` `null`.
- Quando a organização é excluída, as tarefas vão junto.

## Tarefa de outra organização

A tarefa de outra organização responde 404 `task_not_found` em `GET`, `PATCH` e `DELETE`, igual a uma tarefa que não existe. A resposta não revela que o ID existe.

- Um `:id` ou um `:organizationId` que não é um UUID responde 400 `validation_error`, com `errors: [{ path: 'id', ... }]` ou `path: 'organizationId'`: o controller os valida com `@Param(..., { schema })`. Veja [Pipeline HTTP](pipeline-http.md#id-na-rota).

## Tabela `tasks`

Declarada em `apps/api/src/tasks/tasks.table.ts`.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada pelo banco com `uuidv7()`. |
| `organization_id` | `uuid` | Obrigatório. Chave estrangeira para `organizations.id`, com `ON DELETE CASCADE`: as tarefas somem com a organização. |
| `created_by` | `uuid` | Opcional. Chave estrangeira para `users.id`, com `ON DELETE SET NULL`: a tarefa fica quando a conta é excluída, sem autor. |
| `title` | `text` | Obrigatório. Único por organização (`tasks_organization_id_title_unique`): é o exemplo de violação de unicidade que vira 409, e pode sair num projeto que não precise dela. |
| `description` | `text` | Opcional. |
| `status` | `text` | `todo`, `doing` ou `done` (`tasks_status_check`); `todo` por padrão. |
| `due_at` | `timestamptz` | Opcional. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação. |
| `updated_at` | `timestamptz` | Obrigatório; hora do banco na criação e em toda atualização feita pelo repositório. |

- O índice `tasks_organization_id_id_index`, em `(organization_id, id)`, atende a lista paginada de uma organização.
- O índice `tasks_created_by_index`, em `created_by`, atende o `SET NULL` quando uma conta é excluída: sem ele, o banco percorreria a tabela inteira.
- A migration `move_tasks_to_organizations` trocou `owner_id` por essas colunas e **apagou as tarefas que existiam**, em vez de movê-las para uma organização do dono.
- Os limites de tamanho de `title` e `description` são dos schemas, não do banco.
- O arquivo também exporta o tipo `Task` (uma linha da tabela, com os campos em camelCase), `TASK_STATUSES` e `TaskStatus`.

## Erros

Declarados em `apps/api/src/tasks/tasks.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `TaskNotFoundError` | `NotFoundException` | `task_not_found` | 404 |
| `TaskTitleTakenError` | `ConflictException` | `task_title_taken` | 409 |

## `TasksService`

Todo método recebe o `id` de quem chama e o da organização como primeiros argumentos; o controller passa o usuário autenticado e o `:organizationId`. Todo método rejeita com `OrganizationNotFoundError` quando quem chama não é membro, antes de tocar nas tarefas. O `TasksModule` importa o `OrganizationsModule` para isso, e não exporta o service.

| Método | Resultado | Erro |
|---|---|---|
| `create(userId, organizationId, task)` | A tarefa criada, com `userId` em `createdBy`. | `TaskTitleTakenError` quando a organização já tem uma tarefa com o título. |
| `list(userId, organizationId, { limit, cursor?, status? })` | Uma página das tarefas da organização: `{ items, nextCursor }`. | |
| `findOne(userId, organizationId, id)` | A tarefa. | `TaskNotFoundError` quando a organização não tem a tarefa. |
| `update(userId, organizationId, id, changes)` | A tarefa atualizada. | `TaskNotFoundError`; `TaskTitleTakenError` quando o título novo é de outra tarefa da organização. |
| `delete(userId, organizationId, id)` | Nada. | `TaskNotFoundError` quando a organização não tem a tarefa. |

## Repositório

O `TasksRepository`, de `apps/api/src/tasks/tasks.repository.ts`, é uma classe `@Injectable()` registrada nos `providers` do módulo. O service a injeta pela própria classe: `constructor(private readonly tasks: TasksRepository)`.

| Método | Comportamento |
|---|---|
| `create(organizationId, createdBy, task)` | Um `INSERT ... RETURNING` dos campos nomeados. A violação de `tasks_organization_id_title_unique` vira `TaskTitleTakenError`, com o erro do driver em `cause`. |
| `findById(organizationId, id)` | Um `SELECT ... WHERE organization_id = ... AND id = ...`. Devolve a tarefa, ou `undefined`. |
| `findPage(organizationId, { limit, cursor?, status? })` | Um `SELECT` das tarefas da organização com `id` maior que o cursor, no status pedido, em ordem de `id`, com uma linha a mais que o `limit`. |
| `update(organizationId, id, changes)` | Um `UPDATE ... WHERE organization_id = ... AND id = ... RETURNING`. Devolve a tarefa, ou `undefined` quando a organização não a tem. Um campo `undefined` não é alterado. `changes` precisa ter ao menos um campo. |
| `delete(organizationId, id)` | Um `DELETE ... WHERE organization_id = ... AND id = ... RETURNING`. Devolve `true` quando apagou uma linha. |

- Toda query filtra pela organização. Nenhum método lê a tarefa para conferir a organização depois. Quem confere a participação de quem chama é o service.
- `update` e `delete` são uma instrução só, sem leitura antes: uma tarefa apagada por outra requisição no meio do caminho continua apagada.
- O título duplicado é decidido pela constraint única, não por uma consulta anterior: de duas criações simultâneas com o mesmo título, uma cria a tarefa e a outra recebe `TaskTitleTakenError`.

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `apps/api/src/tasks/tasks.service.spec.ts` | Unitário | As regras do service: quem não é membro é recusado antes de qualquer acesso às tarefas, e a tarefa que a organização não tem vira `TaskNotFoundError`. O repositório e o `OrganizationsService` são trocados por `{ provide, useValue }`. |
| `apps/api/src/tasks/tasks.repository.int-spec.ts` | Integração | Um caso por comportamento de cada método: o filtro por organização, a paginação, o filtro por status, a constraint única (com duas criações simultâneas do mesmo título), a alteração de uma tarefa que não existe e as chaves estrangeiras (a conta excluída deixa a tarefa sem autor; a organização excluída leva as tarefas). |
| `apps/api/test/tasks.e2e-spec.ts` | E2E | De cada rota, o caminho feliz e o erro principal, mais o 401 sem token, o 403 `email_unverified`, o 404 `organization_not_found` a quem não é membro, a tarefa criada por um membro e alterada por outro, e as tarefas que ficam quando um membro sai. As respostas passam em `taskResponseSchema`, e o documento OpenAPI traz o schema e o exemplo da resposta. |

O mapper e os schemas não têm spec próprio: o e2e compara o corpo inteiro da resposta, valida-o com o schema do mapper e manda um body inválido. O critério de cada camada está em [Testes](testes.md#o-que-testar-em-cada-camada).

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/tasks/tasks.module.ts` | `TasksModule`: importa o `OrganizationsModule` e registra o controller, o service e o repositório. |
| `apps/api/src/tasks/tasks.controller.ts` | As cinco rotas. |
| `apps/api/src/tasks/tasks.schemas.ts` | Schemas Zod do `:id`, do `:organizationId`, do status, do body de criação, do body de alteração e da query da lista. |
| `apps/api/src/tasks/tasks.mapper.ts` | `taskResponseSchema`, com exemplo, e `toTaskResponse`: a resposta das rotas. |
| `apps/api/src/tasks/tasks.service.ts` | `TasksService`. |
| `apps/api/src/tasks/tasks.repository.ts` | `TasksRepository`. |
| `apps/api/src/tasks/tasks.table.ts` | Tabela `tasks` e os tipos `Task` e `TaskStatus`. |
| `apps/api/src/tasks/tasks.errors.ts` | Erros de domínio. |
| `apps/api/src/database/page.ts` | `Page`, `PageParams`, `toPage` e `mapPage`; veja [Paginação](banco-de-dados.md#paginação). |
| `apps/api/src/database/unique-violation.ts` | `isUniqueViolation`; veja [Banco de dados](banco-de-dados.md#violação-de-unicidade). |
