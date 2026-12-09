# Contrato de 01-api

## Expõe

### `POST /api/v1/organizations`

Formato de máquina: o path `/api/v1/organizations`, método `post`, em `apps/api/openapi.json` (body `CreateOrganizationInput` ou equivalente; resposta 201 `OrganizationResponse`, o componente que já existe), e o mesmo em `apps/web/src/lib/api/schema.d.ts` depois de `pnpm generate`.

Criada (sessão de conta com email verificado):

```http
POST /api/v1/organizations
Authorization: Bearer <token>
Content-Type: application/json

{ "name": "  Globex  " }

HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "0198c0de-0000-7000-8000-000000000030",
  "name": "Globex",
  "role": "owner",
  "createdAt": "2026-12-09T12:00:00.000Z",
  "updatedAt": "2026-12-09T12:00:00.000Z"
}
```

Nome inválido (vazio depois de tirar os espaços, ou mais de 100 caracteres):

```http
POST /api/v1/organizations
{ "name": "   " }

HTTP/1.1 400 Bad Request
Content-Type: application/problem+json

{
  "type": "/problems/validation_error",
  "title": "Bad Request",
  "status": 400,
  "detail": "The request is invalid.",
  "instance": "/api/v1/organizations",
  "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11",
  "errors": [{ "path": "name", "message": "Too small: expected string to have >=1 characters" }]
}
```

O formato é o de [Erros](../../../../docs/api/reference/pipeline-http.md#erros); o `message` vem do Zod e não é contrato: o web decide pelo `path` com `problemFieldErrors`.

Email não verificado:

```http
HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{ "type": "/problems/email_unverified", "title": "Forbidden", "status": 403, "detail": "…", "instance": "/api/v1/organizations", "requestId": "…" }
```

Limite (11ª criação da mesma conta em 10 minutos; `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`, como o convite):

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 600
Content-Type: application/problem+json

{ "type": "/problems/too_many_requests", "title": "Too Many Requests", "status": 429, "detail": "Too many requests.", "instance": "/api/v1/organizations", "requestId": "…" }
```

Sem sessão: 401, como as outras rotas.

## Consome

Nada de outra task.
