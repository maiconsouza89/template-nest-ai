# Contrato de 02-api-nome

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado. Os erros seguem o formato RFC 9457 de hoje ([Pipeline HTTP](../../../../docs/api/reference/pipeline-http.md)).

## Expõe

### O usuário (`UserResponse`)

```http
GET /api/v1/users/me
→ 200
{ "id": "0198c0de-0000-7000-8000-000000000001", "email": "ana@example.com", "name": "Ana Souza",
  "emailVerified": true, "role": "user", "createdAt": "2026-12-01T12:00:00.000Z", "updatedAt": "2026-12-16T12:00:00.000Z" }
```

`name` é `null` na conta sem nome. Vale também para cada item de `GET /users`.

### PATCH /users/me

```http
PATCH /api/v1/users/me
{ "name": "  Ana Souza  " }
→ 200 UserResponse com "name": "Ana Souza"
```

| Situação | Resposta |
|---|---|
| Alterado | 200 com o usuário |
| `name` ausente, vazio ou só com espaços, ou com mais de 100 caracteres depois de aparado | 400 `validation_error` |
| Sem sessão | 401 |

Não exige o email verificado (Q-003).

### POST /auth/register

```http
POST /api/v1/auth/register
{ "name": "Ana Souza", "email": "ana@example.com", "password": "correct horse battery" }
→ 201, e a organização criada se chama "Minha organização"

POST /api/v1/auth/register
{ "name": "Ana Souza", "email": "ana@example.com", "password": "correct horse battery", "organizationName": "Acme" }
→ 201, e a organização criada se chama "Acme"

POST /api/v1/auth/register
{ "name": "Eva", "email": "eva@example.com", "password": "correct horse battery", "invitationToken": "…" }
→ 201, como hoje no cadastro a convite

POST /api/v1/auth/register
{ "email": "ana@example.com", "password": "correct horse battery", "organizationName": "Acme" }
→ 400 validation_error
```

`organizationName` e `invitationToken` continuam não podendo vir juntos.

### A pessoa dentro de outro recurso

```json
{ "id": "0198c0de-0000-7000-8000-000000000001", "email": "ana@example.com", "name": "Ana Souza" }
```

Vale para `author` e `assignee` da tarefa, `invitedBy` do convite (ainda não anulável aqui; ver `05-api-exclusao`) e, no membro da organização, os campos `userId`, `email` e `name`, lado a lado com `role` e `joinedAt`.

### Pessoa citada num email

```
Com nome:  "Ana Souza (ana@example.com)"
Sem nome:  "ana@example.com"
```

Nos emails do convite, "removido da organização" e "propriedade transferida".

### API falsa do web

```
GET /users/me, GET /organizations/:id/members, as tarefas e os convites trazem "name"
PATCH /users/me altera o nome da conta da sessão
PATCH /__accounts { "email", "name" }   controle novo: dá à conta o nome, ou o tira com "name": null;
                                        as contas de FAKE_ACCOUNTS começam sem nome
POST /auth/register exige "name" e, sem "organizationName" nem "invitationToken", cria "Minha organização"
```

## Consome

Nada de outra task.
