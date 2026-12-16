# Contrato de 03-api-propriedade

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado (as rotas `POST /api/v1/organizations/{organizationId}/transfer` e `DELETE /api/v1/organizations/{organizationId}`) e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado. Os erros seguem o formato RFC 9457 de hoje ([Pipeline HTTP](../../../../docs/api/reference/pipeline-http.md)).

## Expõe

### POST /organizations/:organizationId/transfer

```http
POST /api/v1/organizations/0198c0de-0000-7000-8000-000000000010/transfer
{ "userId": "0198c0de-0000-7000-8000-000000000003" }
→ 200 OrganizationResponse
{ "id": "0198c0de-0000-7000-8000-000000000010", "name": "Acme", "role": "admin", …, "createdAt": "…", "updatedAt": "…" }
```

A organização vem no formato de `OrganizationResponse` da integração (com `memberCount` e `ownerCount` depois do merge da `02-api-listas`), com o papel novo de quem chamou.

| Situação | Resposta |
|---|---|
| Transferida | 200; o alvo vira `owner`, quem chamou vira `admin`, os outros `owner`s não mudam |
| Quem chama não é `owner` | 403 `forbidden` |
| Email de quem chama não verificado | 403 `email_unverified` |
| Quem chama não é membro, ou a organização não existe | 404 `organization_not_found` |
| `userId` de quem não é membro | 404 `member_not_found` |
| `userId` de quem já é `owner` | 409 `already_owner` |
| `userId` igual ao de quem chama, ou que não é UUID | 400 `validation_error` |

```http
→ 409 application/problem+json
{ "type": "/problems/already_owner", "title": "Conflict", "status": 409,
  "detail": "The member is already an owner of the organization.",
  "instance": "/api/v1/organizations/…0010/transfer", "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11" }
```

### DELETE /organizations/:organizationId

```http
DELETE /api/v1/organizations/0198c0de-0000-7000-8000-000000000010
→ 204, sem corpo
```

| Situação | Resposta |
|---|---|
| Excluída | 204; as tarefas, os vínculos e os convites vão junto |
| Quem chama não é `owner` | 403 `forbidden` |
| Email de quem chama não verificado | 403 `email_unverified` |
| Quem chama não é membro, ou a organização não existe (inclusive já excluída) | 404 `organization_not_found` |

### E-mail "propriedade transferida"

```
Para:     caio@example.com (o novo owner)
Assunto:  Você agora é proprietário da Acme
Texto:    o nome da organização, "ana@example.com" (quem transferiu) e o botão com o link <WEB_URL>/organizations/0198c0de-0000-7000-8000-000000000010
```

O endereço do link vem da configuração da API, como o do convite ([Email](../../../../docs/api/reference/email.md)); o plano da task diz de qual variável.

### E-mail "removido da organização"

```
Para:     bia@example.com (quem foi removido)
Assunto:  Você foi removido da Acme
Texto:    o nome da organização e "ana@example.com" (quem removeu)
```

Sai em `DELETE /organizations/:organizationId/members/:userId` com 204; não sai em `DELETE /organizations/:organizationId/membership` (sair).

### API falsa do web

```http
POST   /api/v1/organizations/:id/transfer  { userId }  → 200 com role "admin"; 409 already_owner com o alvo owner
DELETE /api/v1/organizations/:id                         → 204; a organização some das listas da API falsa
```

`apps/web/test/fake-api.ts` responde assim, com uma linha por rota no comentário do topo.

## Consome

Nada de outra task. Depois do merge da `02-api-listas`, a resposta da transferência ganha os campos novos de `OrganizationResponse` (contrato de `02-api-listas`) sem mudança nesta task.
