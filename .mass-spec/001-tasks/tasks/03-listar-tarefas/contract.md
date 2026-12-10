# Contrato de 03-listar-tarefas

## Expõe

### Rotas de tarefas na API falsa (`apps/web/test/fake-api.ts`)

As cinco rotas de `docs/api/reference/tarefas.md`, com os corpos tipados pelo `schema.d.ts` (`TaskResponse`). Toda rota responde, nesta ordem: 401 sem sessão válida, 403 `email_unverified` para conta não verificada, 404 `organization_not_found` para quem não é membro (ou organização desconhecida), 400 `validation_error` para id, body ou query fora das regras, e então o resultado da rota.

| Rota | Resultado | Erros próprios |
|---|---|---|
| `GET /api/v1/organizations/:organizationId/tasks?status=&limit=&cursor=` | 200 `{ items, nextCursor }`, ordem de `id` | |
| `POST /api/v1/organizations/:organizationId/tasks` | 201 com a tarefa; título sem os espaços das pontas, `status` `todo` por padrão, `createdBy` a conta | 409 `task_title_taken` |
| `GET /api/v1/organizations/:organizationId/tasks/:id` | 200 com a tarefa | 404 `task_not_found` (inclusive de outra organização) |
| `PATCH /api/v1/organizations/:organizationId/tasks/:id` | 200 com a tarefa alterada | 400 para body vazio ou com `null`; 404 `task_not_found`; 409 `task_title_taken` |
| `DELETE /api/v1/organizations/:organizationId/tasks/:id` | 204 | 404 `task_not_found` |

```http
GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010/tasks?limit=20
200
{ "items": [ { "id": "0198c0de-0000-7000-8000-0000000000b1", "title": "Escrever o relatório", "description": null,
  "status": "todo", "dueAt": "2026-12-24T12:00:00.000Z", "createdBy": "…", "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z" } ], "nextCursor": null }
```

Controles, sob `/__`:

| Controle | Efeito |
|---|---|
| `POST /__tasks` com `{ "organizationId"?, "title", "description"?, "status"?, "dueAt"?, "createdAt"? }` | Cria a tarefa, na Acme por padrão, e responde 201 `{ id }`. Os ids crescem na ordem de criação. |
| `DELETE /__tasks/:id` | Apaga a tarefa, como outra aba. |
| `GET /__tasks` | As tarefas de todas as organizações, com `organizationId`. |
| `DELETE /__auth` | Também esquece as tarefas. |

```ts
// test/e2e/support.ts
const { id } = await createTask({ title: 'Escrever o relatório', status: 'doing', dueAt: '2026-12-24T12:00:00.000Z' });
await deleteTaskBehind(id);
const tasks = await readTasks(); // [{ id, organizationId, title, … }]
```

### `apps/web/src/features/tasks/task.ts`

O que os fluxos da feature dividem.

```ts
type Task = components['schemas']['TaskResponse'];
type TaskStatus = 'todo' | 'doing' | 'done';
TASK_STATUSES;                                // ['todo', 'doing', 'done']
statusLabel('doing');                         // 'Em andamento' ('A fazer', 'Concluída')
formatDateTime('2026-12-24T12:00:00.000Z');   // '24/12/2026 09:00', em America/Sao_Paulo
taskPath('0198c0de-…');                       // '/tasks/0198c0de-…'
```

### Página `/tasks` e o grupo `/tasks` de `apps/web/src/lib/navigation.ts`

A página compõe a lista (`features/tasks/list/`) com a organização de `readActiveOrganization()` (contrato de `01-organizacao-ativa`). `navigation.ts` ganha o grupo `/tasks`, onde as tasks seguintes acrescentam os seus avisos.

```text
GET /tasks  →  h1 "Tarefas da Acme"; link "Nova tarefa" → /tasks/new; uma linha por tarefa: link do título → /tasks/<id>, status, prazo
```

## Consome

- `01-organizacao-ativa`, `readActiveOrganization()`: o estado `active` dá a organização da lista; `none`, o CA-15; `signed-out`, o login; `choose`, a página espera o modal do layout. Até o merge, contra um stub com a mesma assinatura.
