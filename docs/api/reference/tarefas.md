# Tarefas

Referência da feature `tasks`: as rotas, os campos, a tabela, os erros e o que cada camada faz. É a feature mais completa do template: tem as cinco operações de um recurso, a referência a outra conta (o [responsável](#responsável)), filtro, busca, ordenação, contagem, paginação, unicidade e dados que pertencem a uma [organização](organizacoes.md). É a feature de referência: para criar outra a partir dela, veja [Criar uma feature](../how-to/criar-uma-feature.md).

## Rotas

Ficam sob `/api/v1/organizations/:organizationId`. Todas exigem a sessão de uma conta com o email verificado que seja membro da organização do caminho, e só alcançam as tarefas dessa organização.

| Rota | Entrada | Resposta | Erros |
|---|---|---|---|
| `POST /tasks` | Body com os [campos](#campos) | 201 com a tarefa | 400 `validation_error`, 409 `task_title_taken`, 422 `assignee_not_member` |
| `GET /tasks` | `?status=&q=&sort=&limit=&cursor=` | 200 com `{ items, nextCursor }` | 400 `validation_error` |
| `GET /tasks/counts` | `?q=` | 200 com `{ all, todo, doing, done }` | 400 `validation_error` |
| `GET /tasks/:id` | | 200 com a tarefa | 400 `validation_error`, 404 `task_not_found` |
| `PATCH /tasks/:id` | Body com os campos a mudar | 200 com a tarefa | 400 `validation_error`, 404 `task_not_found`, 409 `task_title_taken`, 422 `assignee_not_member` |
| `DELETE /tasks/:id` | | 204, sem corpo | 400 `validation_error`, 404 `task_not_found` |

As rotas da tabela omitem o prefixo `/organizations/:organizationId`: o caminho inteiro de uma tarefa é `/api/v1/organizations/:organizationId/tasks/:id`. Todas respondem também 401 sem sessão, 403 `email_unverified` enquanto a conta não verifica o email e 404 `organization_not_found` a quem não é membro; veja [Quem pode chamar](#quem-pode-chamar).

Uma tarefa, em todas as respostas:

```json
{
  "id": "0198c0de-0000-7000-8000-000000000002",
  "title": "Escrever o relatório",
  "description": null,
  "status": "todo",
  "dueAt": "2026-12-25T02:59:00.000Z",
  "author": {
    "id": "0198c0de-0000-7000-8000-000000000001",
    "email": "ana@example.com",
    "name": "Ana Souza",
    "photoUrl": "http://localhost:9000/template-nest-ai-images/photos/0198c0de-7a1e-7000-8000-00000000f070.webp"
  },
  "assignee": {
    "id": "0198c0de-0000-7000-8000-000000000003",
    "email": "bia@example.com",
    "name": null,
    "photoUrl": null
  },
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

- A resposta é montada por `toTaskResponse`, de `apps/api/src/tasks/tasks.mapper.ts`, que lista os campos um a um: uma coluna nova só aparece depois de listada no mapper.
- O formato vem de `taskResponseSchema`, schema Zod do mesmo arquivo, com um `example`, que o documento OpenAPI mostra como o componente `TaskResponse`. O tipo `TaskResponse` é inferido dele, e o controller o declara no [OpenAPI](pipeline-http.md#o-que-entra-no-documento) em cada rota: `@ApiCreatedResponse` na criação, `@ApiOkResponse` na leitura e na alteração, `pageResponseSchema(taskResponseSchema, z.string())` na lista e `@ApiNoContentResponse` na exclusão. As datas saem como texto ISO 8601.
- `author` é a conta que criou a tarefa, como `{ id, email, name, photoUrl }`, o formato da [pessoa nas respostas](usuarios.md#a-pessoa-nas-respostas): `name` é `null` na conta sem nome, e `photoUrl`, na conta sem foto. Vem `null` depois que essa conta é excluída, e continua vindo, com o email e o nome, depois que ela sai da organização.
- `assignee` é o [responsável](#responsável), no mesmo formato, ou `null` quando a tarefa não tem um.
- A resposta não tem `createdBy` nem `assigneeId`: o `id` de cada conta vem dentro de `author` e de `assignee`.
- A organização não aparece na resposta: é a do caminho.
- `description` e `dueAt` vêm `null` quando a tarefa não os tem.

## Campos

| Campo | Regra | Em `POST` |
|---|---|---|
| `title` | Texto de 1 a 200 caracteres, sem contar os espaços das pontas, que são removidos. Único entre as tarefas da organização. | Obrigatório. |
| `description` | Texto de até 2000 caracteres. | Opcional. |
| `status` | `todo`, `doing` ou `done`. | Opcional; `todo` por padrão. |
| `dueAt` | Data e hora em ISO 8601 com fuso (`2026-12-24T09:00:00-03:00` ou terminada em `Z`). É devolvida em UTC. | Opcional. |
| `assigneeId` | O `id` (UUID) de uma conta que é membro da organização: o [responsável](#responsável). | Opcional; sem ele, a tarefa nasce sem responsável. |

- Qualquer outro campo do body é ignorado: `id`, a organização e `author` não são definidos por quem chama.
- `title` e `description` com o caractere NUL (`\u0000`), que o PostgreSQL não grava num `text`, não são recusados pelo schema: a query falha e a resposta é 500. Um projeto que precise do 400 acrescenta um `refine` ao campo.
- Os schemas estão em `apps/api/src/tasks/tasks.schemas.ts`.

### `PATCH`

- Todo campo pode faltar; o que falta fica como está.
- Só `assigneeId` aceita `null`: `{ "assigneeId": null }` tira o responsável. Nos outros campos, `null` responde 400: `{ "description": null }` é recusado, e uma descrição ou um prazo já gravados não são apagados por esta rota.
- Um body sem nenhum dos campos responde 400.
- Mudar o `title` para o de outra tarefa da organização responde 409. Mandar o título que a tarefa já tem é aceito.

### `GET /tasks`

Lista as tarefas da organização, de qualquer autor, uma página por vez.

| Parâmetro | Regra | Padrão |
|---|---|---|
| `status` | `todo`, `doing` ou `done`: só as tarefas nesse status. | todas |
| `q` | Uma parte do título, de até 200 caracteres, sem contar os espaços das pontas. Veja [Busca](#busca). | sem busca |
| `sort` | `newest`, `oldest` ou `due`. Veja [Ordenação](#ordenação). | `newest` |
| `limit` | Inteiro de 1 a 100; veja [Paginação](banco-de-dados.md#paginação). | 20 |
| `cursor` | O `nextCursor` da página anterior, na mesma ordenação. Veja [Cursor](#cursor). | a primeira página |

Os parâmetros valem juntos. Um `status` ou um `sort` desconhecido, um `q` com mais de 200 caracteres e um `cursor` que nenhuma página devolveu respondem 400 `validation_error`, com o parâmetro em `errors`.

#### Busca

- `q` procura só no título, por "contém", sem diferença entre maiúsculas e minúsculas: `?q=relat` acha "Escrever o Relatório" e "Revisar relatório".
- Acentos contam: `relatorio` não acha "relatório".
- `%`, `_` e `\` valem por si mesmos, e não como curingas: o repositório monta o padrão com [`containsPattern`](banco-de-dados.md#busca-em-texto).
- Um `q` vazio, ou só de espaços, é o mesmo que não buscar.
- A descrição não entra na busca.
- A regra do parâmetro é o `searchQuerySchema`, de `apps/api/src/http/pagination.ts`, que a [lista de membros](organizacoes.md#listas) de uma organização também usa, para o email.

#### Ordenação

| `sort` | Ordem |
|---|---|
| `newest` | Da criação mais nova para a mais antiga. É o padrão. |
| `oldest` | Da criação mais antiga para a mais nova. |
| `due` | Do prazo mais próximo ao mais distante, e as tarefas sem prazo no fim. Um prazo que já passou é o menor de todos: as vencidas vêm primeiro. |

Toda ordenação termina no `id`, que desempata: duas tarefas com o mesmo prazo, ou sem prazo, saem em ordem de criação. Em qualquer ordenação, seguir o `nextCursor` até o fim não repete nem pula tarefa.

#### Cursor

O `nextCursor` da lista de tarefas é um texto opaco, e não o `id` da última tarefa, como nas [outras listas](banco-de-dados.md#paginação): na ordenação por prazo, a posição de uma tarefa depende do prazo e do `id` dela.

- O cliente só devolve o que recebeu, em `?cursor=`.
- O cursor leva a ordenação para a qual foi feito. Mandá-lo com outro `sort` responde 400, com `path: "cursor"`. O `status` e o `q` não vão no cursor: mande os mesmos da página anterior.
- O formato é o de `apps/api/src/tasks/tasks.cursor.ts`; veja [Lista com outra ordenação](banco-de-dados.md#lista-com-outra-ordenação).

### `GET /tasks/counts`

Responde quantas tarefas a organização tem, no total e em cada status:

```json
{ "all": 2, "todo": 1, "doing": 0, "done": 1 }
```

- Aceita só `?q=`, com a mesma regra da [busca](#busca) da lista: as contagens são as das tarefas que a busca acha.
- O status não filtra a contagem. Um `?status=` é ignorado, como qualquer parâmetro que a rota não conhece.
- As quatro contagens saem de uma instrução só e concordam entre si. A lista é outra leitura: uma tarefa criada ou excluída entre as duas chamadas faz a contagem e a lista discordarem por um instante.
- O formato vem de `taskCountsResponseSchema`, o componente `TaskCountsResponse` do OpenAPI, e de `toTaskCountsResponse`, os dois de `tasks.mapper.ts`.
- A rota é declarada antes de `GET /tasks/:id` no controller, que tomaria `counts` por um `id`.

## Responsável

Uma tarefa tem no máximo um responsável: a conta que a faz. É diferente do autor, a conta que a criou; as duas podem ser a mesma.

| Regra | Como a API a garante |
|---|---|
| O responsável é opcional. | `assigneeId` pode faltar no `POST`, e as tarefas que existiam antes da coluna ficaram sem responsável. |
| O responsável é membro da organização da tarefa. | A chave estrangeira `tasks_assignee_membership_fkey`, de `(organization_id, assignee_id)` para `organization_members`. Uma conta que não é membro, ou um `id` de conta nenhuma, responde 422 `assignee_not_member`, e nada é gravado. |
| Qualquer membro escolhe, troca ou tira o responsável. | O [papel na organização](organizacoes.md#papéis) não muda nada, como nos outros campos. |
| Ser responsável não dá direito nenhum. | Todo membro continua alterando e excluindo qualquer tarefa da organização. |
| Tirar o responsável é mandar `assigneeId: null` no `PATCH`. | É o único campo da alteração que aceita `null`. |
| Quando o responsável deixa de ser membro, a tarefa fica sem responsável. | O `ON DELETE SET NULL ("assignee_id")` da mesma chave; veja [Quando um membro sai](#quando-um-membro-sai). |

Quem decide é o banco, e não uma consulta antes da escrita: uma participação pode acabar entre a consulta e a gravação, e a tarefa ficaria com um responsável de fora. O repositório grava e converte a violação da chave com [`isForeignKeyViolation`](banco-de-dados.md#violação-de-chave-estrangeira).

## Quem pode chamar

| Quem chama | Resposta |
|---|---|
| Sem sessão, ou com uma sessão inválida | 401; veja [Autenticação](autenticacao.md#respostas-401). |
| Conta com o email não verificado | 403 `email_unverified`, em todas as rotas. |
| Conta com o email verificado que não é membro da organização, ou organização que não existe | 404 `organization_not_found`, em todas as rotas. A resposta não diz se a organização existe. |
| Membro com o email verificado, de qualquer [papel na organização](organizacoes.md#papéis) | A rota atende, sobre todas as tarefas da organização, de qualquer autor e de qualquer responsável. |

- O email verificado é exigido por `@Authenticate({ verifiedEmail: true })` no controller. A conferência é do guard de autenticação e acontece antes da validação: um body inválido de uma conta não verificada recebe 403, e não 400.
- `@Can.Anyone()` no controller libera as rotas a toda conta autenticada, sem policy; veja [Autorização](autorizacao.md#negada-por-padrão).
- O service confere a participação com `OrganizationsService.membership()` antes de cada operação, e as queries filtram pela organização. O papel na organização não muda nada nas tarefas; o papel do sistema (`users.role`) também não: um `admin` só alcança as organizações de que é membro.
- A conferência não trava a participação: um membro removido no mesmo instante em que escreve uma tarefa ainda pode concluir essa escrita. Veja [Casos aceitos](arquitetura.md#participação-conferida-sem-trava-nas-tarefas).

## Quando um membro sai

As tarefas pertencem à organização, não a quem as criou nem a quem as faz:

- Quem sai ou é removido da organização deixa as tarefas que criou nela, e continua sendo o `author` delas, com o email e o nome. Passa a receber 404 `organization_not_found` nas rotas dela.
- As tarefas de que ele era o responsável, nessa organização, ficam com `assignee` `null`. As de outras organizações de que ele ainda é membro não mudam.
- Quando a conta é excluída, as tarefas ficam, com `author` `null` nas que ela criou e `assignee` `null` nas que ela fazia.
- Quando a [organização é excluída](organizacoes.md#excluir-a-organização), as tarefas vão junto, com ou sem responsável, e ninguém é avisado.

O responsável é esvaziado pelo banco, na mesma instrução que apaga a participação: nenhuma tarefa fica, nem por um instante, com um responsável que não é membro.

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
| `assignee_id` | `uuid` | Opcional. Com `organization_id`, é a chave estrangeira `tasks_assignee_membership_fkey` para `organization_members (organization_id, user_id)`, com `ON DELETE SET NULL ("assignee_id")`. |
| `title` | `text` | Obrigatório. Único por organização (`tasks_organization_id_title_unique`): é o exemplo de violação de unicidade que vira 409, e pode sair num projeto que não precise dela. |
| `description` | `text` | Opcional. |
| `status` | `text` | `todo`, `doing` ou `done` (`tasks_status_check`); `todo` por padrão. |
| `due_at` | `timestamptz` | Opcional. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação. |
| `updated_at` | `timestamptz` | Obrigatório; hora do banco na criação e em toda atualização feita pelo repositório. |

| Índice | Colunas | O que atende |
|---|---|---|
| `tasks_organization_id_id_index` | `(organization_id, id)` | A lista de uma organização nas ordenações `newest` e `oldest`. |
| `tasks_organization_id_due_at_id_index` | `(organization_id, due_at, id)` | A ordenação `due`. |
| `tasks_created_by_index` | `created_by` | O `SET NULL` quando uma conta é excluída: sem ele, o banco percorreria a tabela inteira. |
| `tasks_organization_id_assignee_id_index` | `(organization_id, assignee_id)` | O `SET NULL` quando uma participação acaba. |

- **A chave do responsável é composta de propósito.** Uma chave simples para `users.id` aceitaria qualquer conta; com `organization_id` junto, o banco só aceita quem tem uma linha em `organization_members` naquela organização. Uma tarefa sem responsável (`assignee_id` nulo) não é conferida.
- **O `ON DELETE SET NULL` lista a coluna**, o que o PostgreSQL aceita desde a versão 15. Sem a lista, o banco tentaria esvaziar também `organization_id`, que é obrigatório, e a saída de um membro falharia. O Drizzle não expressa a lista: a tabela declara `.onDelete('set null')`, e o `migration.sql` de `add_assignee_to_tasks` foi editado à mão nessa linha, com um comentário. Uma migration futura que recrie a chave precisa da mesma edição; veja [Migrations](banco-de-dados.md#migrations).
- A exclusão de uma conta apaga as participações dela, e é isso que esvazia `assignee_id`.
- A busca por título usa `ILIKE` sem índice próprio: percorre as tarefas da organização. Um projeto com muitas tarefas por organização acrescenta um índice de trigramas.
- A migration `move_tasks_to_organizations` trocou `owner_id` por `organization_id` e `created_by` e **apagou as tarefas que existiam**, em vez de movê-las para uma organização do dono.
- Os limites de tamanho de `title` e `description` são dos schemas, não do banco.
- O arquivo também exporta o tipo `Task` (uma linha da tabela, com os campos em camelCase), `TASK_STATUSES`, `TaskStatus` e os nomes das três constraints que viram erro de domínio: `TASKS_ORGANIZATION_TITLE_UNIQUE`, `TASKS_ASSIGNEE_MEMBERSHIP_FKEY` e `TASKS_ORGANIZATION_FKEY` (`tasks_organization_id_organizations_id_fkey`, a chave estrangeira para a organização).

## Erros

Declarados em `apps/api/src/tasks/tasks.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `TaskNotFoundError` | `NotFoundException` | `task_not_found` | 404 |
| `TaskTitleTakenError` | `ConflictException` | `task_title_taken` | 409 |
| `AssigneeNotMemberError` | `UnprocessableEntityException` | `assignee_not_member` | 422 |

## `TasksService`

Todo método recebe o `id` de quem chama e o da organização como primeiros argumentos; o controller passa o usuário autenticado e o `:organizationId`. Todo método rejeita com `OrganizationNotFoundError` quando quem chama não é membro, antes de tocar nas tarefas. O `TasksModule` importa o `OrganizationsModule` para isso, e não exporta o service.

| Método | Resultado | Erro |
|---|---|---|
| `create(userId, organizationId, task)` | A tarefa criada, com `userId` como autor. | `TaskTitleTakenError` quando a organização já tem uma tarefa com o título; `AssigneeNotMemberError` quando o responsável não é membro; `OrganizationNotFoundError` quando a organização é excluída depois de a participação ser conferida. |
| `list(userId, organizationId, { limit, status?, q?, sort, after? })` | Uma página das tarefas da organização: `{ items, nextCursor }`. | |
| `counts(userId, organizationId, { q? })` | `{ all, todo, doing, done }` das tarefas que a busca acha. | |
| `findOne(userId, organizationId, id)` | A tarefa. | `TaskNotFoundError` quando a organização não tem a tarefa. |
| `update(userId, organizationId, id, changes)` | A tarefa atualizada. | `TaskNotFoundError`; `TaskTitleTakenError` quando o título novo é de outra tarefa da organização; `AssigneeNotMemberError`. |
| `delete(userId, organizationId, id)` | Nada. | `TaskNotFoundError` quando a organização não tem a tarefa. |

- Os métodos devolvem `TaskWithPeople`: a tarefa com `author` e `assignee` no lugar de `createdBy` e `assigneeId`.
- `create` e `update` são `@Transactional()`: o repositório grava e depois lê a tarefa de volta, com os emails, e a transação faz a leitura sair pela conexão que gravou. A participação de quem chama continua conferida sem trava; veja [Casos aceitos](arquitetura.md#participação-conferida-sem-trava-nas-tarefas).
- `after` é o cursor já decodificado (`TaskCursor`): quem decodifica o texto de `?cursor=` é o schema da query, e o controller o passa adiante com esse nome.

## Repositório

O `TasksRepository`, de `apps/api/src/tasks/tasks.repository.ts`, é uma classe `@Injectable()` registrada nos `providers` do módulo. O service a injeta pela própria classe: `constructor(private readonly tasks: TasksRepository)`.

| Método | Comportamento |
|---|---|
| `create(organizationId, createdBy, task)` | Um `INSERT ... RETURNING id` dos campos nomeados e, depois, a leitura da tarefa com `findById`. A violação de `tasks_organization_id_title_unique` vira `TaskTitleTakenError`, a de `tasks_assignee_membership_fkey`, `AssigneeNotMemberError`, e a de `tasks_organization_id_organizations_id_fkey`, `OrganizationNotFoundError`, com o erro do driver em `cause`. Chame dentro de uma transação. |
| `findById(organizationId, id)` | Um `SELECT ... WHERE organization_id = ... AND id = ...`. Devolve a tarefa, ou `undefined`. |
| `findPage(organizationId, { limit, status?, q?, sort, after? })` | Um `SELECT` das tarefas da organização que a busca acha, no status pedido, depois do cursor, na ordem de `sort`, com uma linha a mais que o `limit`. O `nextCursor` é o `encodeTaskCursor` da última linha da página. |
| `countByStatus(organizationId, { q? })` | Um `SELECT` só, com `count(*)` e um `count(*) filter (where status = ...)` por status, sobre as tarefas que a busca acha. |
| `update(organizationId, id, changes)` | Um `UPDATE ... WHERE organization_id = ... AND id = ... RETURNING id` e, depois, a leitura com `findById`. Devolve a tarefa, ou `undefined` quando a organização não a tem. Um campo `undefined` não é alterado; `assigneeId: null` tira o responsável. `changes` precisa ter ao menos um campo. As mesmas violações viram erro de domínio. Chame dentro de uma transação. |
| `delete(organizationId, id)` | Um `DELETE ... WHERE organization_id = ... AND id = ... RETURNING`. Devolve `true` quando apagou uma linha. |

- Toda query filtra pela organização. Nenhum método lê a tarefa para conferir a organização depois. Quem confere a participação de quem chama é o service.
- As leituras passam por `selectWithPeople()`: os campos da tarefa, listados um a um, com dois `LEFT JOIN` em `users`, um para o autor e um para o responsável. Uma conta que não existe mais deixa a pessoa `null`. Uma coluna nova da tabela precisa entrar nessa lista.
- A lista e a contagem dividem o filtro `searchedIn(organizationId, q)`: as duas concordam sobre o que a busca acha.
- `update` e `delete` gravam numa instrução só, sem leitura antes: uma tarefa apagada por outra requisição no meio do caminho continua apagada.
- O título duplicado e o responsável de fora são decididos pelas constraints, não por uma consulta anterior. De duas criações simultâneas com o mesmo título, uma cria a tarefa e a outra recebe `TaskTitleTakenError`; uma participação que acaba enquanto a tarefa é atribuída nunca deixa um responsável que não é membro. A conversão das duas fica em `mappingConstraints`.
- Uma tarefa criada enquanto a [organização é excluída](organizacoes.md#excluir-a-organização) responde 404 `organization_not_found`, e não 500: a participação foi conferida, a organização foi apagada em seguida, e o `INSERT` quebra a chave estrangeira para ela, que o `mappingConstraints` converte.

## Testes

| Arquivo | Camada | O que cobre |
|---|---|---|
| `apps/api/src/tasks/tasks.service.spec.ts` | Unitário | As regras do service: quem não é membro é recusado antes de qualquer acesso às tarefas, em todos os métodos, inclusive `counts`; a tarefa que a organização não tem vira `TaskNotFoundError`; o responsável é repassado ao repositório. O repositório e o `OrganizationsService` são trocados por `{ provide, useValue }`. |
| `apps/api/src/tasks/tasks.cursor.spec.ts` | Unitário | O cursor: a ida e a volta em cada ordenação, o prazo ausente, o prazo depois do ano 9999, o texto que cabe numa URL e o que nenhuma página devolveu. |
| `apps/api/src/tasks/tasks.repository.int-spec.ts` | Integração | Um caso por comportamento de cada método: o filtro por organização, a caminhada das páginas nas três ordenações, o filtro por status, a busca (com `%` e `_` valendo por si), a contagem, as duas constraints (com duas criações simultâneas do mesmo título e a participação que acaba enquanto a tarefa é atribuída), a alteração de uma tarefa que não existe, a tarefa criada numa organização excluída no meio do caminho e as chaves estrangeiras (a conta excluída deixa a tarefa sem autor e sem responsável; o membro que sai deixa de ser responsável só naquela organização e continua autor; a organização excluída leva as tarefas). |
| `apps/api/test/tasks.e2e-spec.ts` | E2E | De cada rota, o caminho feliz e o erro principal, mais o 401 sem sessão, o 403 `email_unverified`, o 404 `organization_not_found` a quem não é membro, a tarefa criada por um membro e alterada por outro, e as tarefas que ficam quando um membro sai. Do responsável: o 201 com `author` e `assignee`, o 422, o `assigneeId: null` e o membro que sai ou é removido. Da lista: a busca, a caminhada por prazo, o cursor de outra ordenação e a contagem. As respostas passam em `taskResponseSchema`, e o documento OpenAPI traz o schema e o exemplo de cada resposta. |

O mapper e os schemas não têm spec próprio: o e2e compara o corpo inteiro da resposta, valida-o com o schema do mapper e manda um body inválido. O critério de cada camada está em [Testes](testes.md#o-que-testar-em-cada-camada).

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/tasks/tasks.module.ts` | `TasksModule`: importa o `OrganizationsModule` e o `AppStorageModule`, que dá a URL da foto do autor e do responsável, e registra o controller, o service e o repositório. |
| `apps/api/src/tasks/tasks.controller.ts` | As seis rotas. |
| `apps/api/src/tasks/tasks.schemas.ts` | Schemas Zod do `:id`, do `:organizationId`, do status, do body de criação, do body de alteração, da query da lista e da query da contagem. |
| `apps/api/src/tasks/tasks.cursor.ts` | `TASK_SORTS`, `TaskSort`, `TaskCursor`, `encodeTaskCursor` e `decodeTaskCursor`: as ordenações e o cursor da lista. |
| `apps/api/src/tasks/tasks.mapper.ts` | `taskResponseSchema` e `taskCountsResponseSchema`, com exemplo, `toTaskResponse` e `toTaskCountsResponse`: as respostas das rotas. |
| `apps/api/src/tasks/tasks.service.ts` | `TasksService`. |
| `apps/api/src/tasks/tasks.repository.ts` | `TasksRepository`, e os tipos `NewTask`, `TaskChanges`, `TaskWithPeople`, `TaskPageParams` e `TaskCounts`. |
| `apps/api/src/tasks/tasks.table.ts` | Tabela `tasks`, os tipos `Task` e `TaskStatus` e os nomes das constraints. |
| `apps/api/src/tasks/tasks.errors.ts` | Erros de domínio. |
| `apps/api/src/database/page.ts` | `Page`, `PageParams`, `toPage` e `mapPage`; veja [Paginação](banco-de-dados.md#paginação). |
| `apps/api/src/database/unique-violation.ts` | `isUniqueViolation`; veja [Banco de dados](banco-de-dados.md#violação-de-unicidade). |
| `apps/api/src/database/foreign-key-violation.ts` | `isForeignKeyViolation`; veja [Banco de dados](banco-de-dados.md#violação-de-chave-estrangeira). |
| `apps/api/src/database/like.ts` | `containsPattern`; veja [Banco de dados](banco-de-dados.md#busca-em-texto). |
