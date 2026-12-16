# Contrato de 03-api-senha

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado (a rota `POST /api/v1/users/me/password`) e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado.

## Expõe

### POST /users/me/password

```http
POST /api/v1/users/me/password
Cookie: __Host-sid=<token da sessão A>
{ "currentPassword": "correct horse battery", "newPassword": "another long passphrase" }
→ 204, sem corpo, com Set-Cookie: __Host-sid=<token novo da sessão A>
```

| Situação | Resposta |
|---|---|
| Trocada | 204; a sessão da requisição continua, com um token novo no cookie; as outras sessões da conta terminam; sai o email "senha alterada" |
| `currentPassword` errada | 422 `invalid_password`; nada muda |
| `newPassword` com menos de 12 ou mais de 128 caracteres, ou campo ausente | 400 `validation_error` |
| Mais de 10 chamadas num minuto da mesma conta | 429, com `Retry-After` |
| Sem sessão | 401 |

```http
→ 422 application/problem+json
{ "type": "/problems/invalid_password", "title": "Unprocessable Entity", "status": 422,
  "detail": "The password is incorrect.",
  "instance": "/api/v1/users/me/password", "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11" }
```

A nova senha pode ser igual à atual (Q-006). Não exige o email verificado (Q-003).

### Erro `invalid_password`

O mesmo código e status servem à exclusão da conta (`05-api-exclusao`).

```http
DELETE /api/v1/users/me
{ "password": "wrong" }
→ 422 application/problem+json
{ "type": "/problems/invalid_password", "status": 422, "detail": "The password is incorrect.", … }
```

### API falsa do web

```
POST /api/v1/users/me/password   204 com a senha atual da conta; 422 invalid_password com outra;
                                 encerra as outras sessões da conta e registra o email "senha alterada"
```

## Consome

Nada de outra task.
