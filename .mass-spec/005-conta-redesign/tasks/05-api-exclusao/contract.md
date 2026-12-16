# Contrato de 05-api-exclusao

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado (as rotas `GET /api/v1/users/me/deletion` e `DELETE /api/v1/users/me`, e o `InvitationResponse` com `invitedBy` anulável) e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado.

## Expõe

### GET /users/me/deletion

```http
GET /api/v1/users/me/deletion
→ 200
{ "blockingOrganizations": [ { "id": "0198c0de-0000-7000-8000-000000000010", "name": "Acme" } ],
  "organizationsToDelete": [ { "id": "0198c0de-0000-7000-8000-000000000020", "name": "Solo" } ] }
```

As duas listas vêm vazias quando nada bloqueia nem vai junto. Sem paginação.

### DELETE /users/me

```http
DELETE /api/v1/users/me
{ "password": "correct horse battery" }
→ 204, sem corpo, com Set-Cookie que apaga __Host-sid
```

| Situação | Resposta |
|---|---|
| Excluída | 204; as organizações de `organizationsToDelete` somem; a conta sai das outras; os convites que enviou ficam com `invitedBy: null`; todas as sessões terminam; o email sai depois |
| `password` errada | 422 `invalid_password` (`03-api-senha`); nada muda |
| Alguma organização bloqueia | 409 `sole_owner`, sem a lista (Q-008): quem chama relê `GET /users/me/deletion`; nada muda |
| `password` ausente | 400 `validation_error` |
| Mais de 10 chamadas num minuto da mesma conta | 429, com `Retry-After` |
| Sem sessão | 401 |

```http
→ 409 application/problem+json
{ "type": "/problems/sole_owner", "title": "Conflict", "status": 409,
  "detail": "The account is the only owner of organizations with other members.",
  "instance": "/api/v1/users/me", "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11" }
```

### O convite com quem convidou excluído

```json
{ "id": "…", "email": "eva@example.com", "role": "member", "invitedBy": null, "expiresAt": "…", "createdAt": "…" }
```

### Email "Sua conta foi excluída"

```
Para:     ana@example.com (a conta excluída)
Assunto:  Sua conta foi excluída
Texto:    o dos frames "account-deleted / default" e "account-deleted / with-organizations" (`01-design`), com a lista "Solo" quando houver
```

### API falsa do web

```
GET    /api/v1/users/me/deletion   as duas listas, calculadas dos membros das organizações da conta
DELETE /api/v1/users/me            204 com a senha certa (a conta some, como acima); 422 invalid_password; 409 sole_owner
POST   /__invitations aceita "invitedBy": null   o convite de uma conta excluída
```

## Consome

- `02-api-nome`: a pessoa `{ id, email, name }`.
- `03-api-senha`: a feature `account` e o erro `invalid_password`.
- `01-design`: os frames do email.
