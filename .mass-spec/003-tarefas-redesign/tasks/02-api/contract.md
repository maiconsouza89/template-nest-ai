# Contrato de 02-api

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado (componentes `TaskResponse`, `TaskCountsResponse` e as rotas `/api/v1/organizations/{organizationId}/tasks*`), e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado. Todas as rotas mantêm as respostas de hoje ([Tarefas](../../../../docs/api/reference/tarefas.md)), salvo o que está aqui.

## Expõe

### TaskResponse

```json
{
  "id": "0198c0de-0000-7000-8000-000000000002",
  "title": "Escrever o relatório",
  "description": null,
  "status": "todo",
  "dueAt": "2026-12-25T02:59:00.000Z",
  "author": { "id": "0198c0de-0000-7000-8000-000000000001", "email": "ana@example.com" },
  "assignee": { "id": "0198c0de-0000-7000-8000-000000000003", "email": "bia@example.com" },
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

`createdBy` não existe mais. `author` é `null` quando a conta foi excluída; `assignee` é `null` sem responsável.

### POST /tasks e PATCH /tasks/:id com assigneeId

```http
POST /api/v1/organizations/0198c0de-0000-7000-8000-0000000000aa/tasks
{ "title": "Escrever o relatório", "assigneeId": "0198c0de-0000-7000-8000-000000000003" }
→ 201 TaskResponse com "assignee": { "id": "…0003", "email": "bia@example.com" }

PATCH /api/v1/organizations/0198c0de-0000-7000-8000-0000000000aa/tasks/0198c0de-0000-7000-8000-000000000002
{ "assigneeId": null }
→ 200 TaskResponse com "assignee": null
```

- `assigneeId` é opcional no `POST`; ausente, a tarefa nasce sem responsável. No `PATCH`, ausente não muda nada, e `null` tira o responsável. É o único campo do `PATCH` que aceita `null`.
- Um `assigneeId` que não é UUID responde 400 `validation_error`.

### 422 assignee_not_member

```http
POST /api/v1/organizations/…00aa/tasks
{ "title": "Escrever o relatório", "assigneeId": "0198c0de-0000-7000-8000-0000000000ee" }
→ 422 application/problem+json
{ "type": "/problems/assignee_not_member", "title": "Unprocessable Entity", "status": 422,
  "detail": "The assignee is not a member of the organization.",
  "instance": "/api/v1/organizations/…00aa/tasks", "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11" }
```

Vale no `POST` e no `PATCH`, para uma conta que não existe ou não é membro da organização do caminho. Nada é gravado. O código é o fim do `type`, e o corpo segue o formato RFC 9457 de hoje ([Pipeline HTTP](../../../../docs/api/reference/pipeline-http.md)), com o código no catálogo.

### GET /tasks com q e sort

```http
GET /api/v1/organizations/…00aa/tasks?status=todo&q=relat&sort=due&limit=20
→ 200 { "items": [TaskResponse, …], "nextCursor": "eyJ2IjoiMjAyNy0wMS0xMFQwMjo1OTowMC4wMDBaIiwiaWQiOiIwMTk4…In0" }

GET /api/v1/organizations/…00aa/tasks?sort=due&limit=20&cursor=eyJ2IjoiMjAyNy0wMS0xMFQwMjo1OTowMC4wMDBaIiwiaWQiOiIwMTk4…In0
→ 200 { "items": [...], "nextCursor": null }
```

- `q`: texto de até 200 caracteres, sem os espaços das pontas; vazio é o mesmo que ausente. Acima de 200, 400 `validation_error`.
- `sort`: `newest` (padrão), `oldest` ou `due`. Outro valor, 400 `validation_error`.
- `nextCursor` passa a ser um texto opaco, que o cliente devolve sem ler; um cursor malformado, ou de outra ordenação, responde 400 `validation_error`. A ordem de desempate é o `id`, em todas as ordenações.

### GET /tasks/counts

```http
GET /api/v1/organizations/…00aa/tasks/counts?q=relat
→ 200 { "all": 2, "todo": 1, "doing": 0, "done": 1 }
```

- Aceita só `q`, com a regra da lista; ignora `status`. Exige o que as outras rotas de tarefas exigem (sessão, email verificado, membro), com as mesmas respostas de erro.

## Consome

Nada de outra task. Lê o vínculo de membro da feature `organizations`, como as rotas de hoje.
