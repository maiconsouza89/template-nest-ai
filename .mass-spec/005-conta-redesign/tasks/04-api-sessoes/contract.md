# Contrato de 04-api-sessoes

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado (as rotas de `/api/v1/users/me/sessions`) e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado.

## Expõe

### O que a API lê ao abrir uma sessão

```http
POST /api/v1/auth/login
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36
X-Forwarded-For: 203.0.113.7
```

O user agent vem do cabeçalho `User-Agent` da requisição, e o IP, do IP do cliente que a API já resolve pelos proxies confiáveis ([Proxies confiáveis](../../../../docs/api/reference/pipeline-http.md#proxies-confiáveis)). Vale para toda abertura de sessão; hoje só o login abre uma, e o cadastro não abre (Q-04-001). O web repassa o `User-Agent` do navegador nesse mesmo cabeçalho (`09-web-seguranca`).

### GET /users/me/sessions

```http
GET /api/v1/users/me/sessions
→ 200
{ "items": [
  { "id": "n4bQgYhMfWWaL-qgxVrQFaO_TxsrC4Is0V1sFbDwCgg", "current": true,
    "browser": null, "os": null,
    "createdAt": "2026-12-16T12:00:00.000Z", "lastActiveAt": "2026-12-16T12:30:00.000Z" },
  { "id": "YDA64iuZiGG847KPM-7BvnWKITyGyTwHbb6fVYwRx1I", "current": false,
    "browser": "Chrome", "os": "Windows",
    "createdAt": "2026-12-15T09:00:00.000Z", "lastActiveAt": "2026-12-16T12:25:00.000Z" }
] }
```

A sessão da requisição vem primeiro; as outras, do `lastActiveAt` mais recente ao mais antigo. Só sessões vivas. `browser` e `os` são `null` quando a API não os reconhece ou a sessão é anterior a esta entrega.

### DELETE /users/me/sessions/:sessionId

```http
DELETE /api/v1/users/me/sessions/YDA64iuZiGG847KPM-7BvnWKITyGyTwHbb6fVYwRx1I
→ 204, sem corpo
```

| Situação | Resposta |
|---|---|
| Encerrada | 204; o token daquela sessão passa a receber 401 |
| A sessão da própria requisição | 400 `current_session` |
| Sessão de outra conta, que já terminou ou que não existe | 404 `session_not_found` |
| `sessionId` que não é um hash SHA-256 em base64url, de 43 caracteres, o ID que o `@nestjs/authentication` grava (Q-04-003) | 400 `validation_error` |
| Sem sessão | 401 |

### DELETE /users/me/sessions

```http
DELETE /api/v1/users/me/sessions
→ 204, sem corpo; só a sessão da requisição continua
```

### API falsa do web

```
GET    /api/v1/users/me/sessions              as sessões da conta, com browser, os e current
DELETE /api/v1/users/me/sessions/:sessionId   como acima: 204, 400 current_session, 404 session_not_found
DELETE /api/v1/users/me/sessions              encerra as outras
POST   /__sessions { "email", "browser"?, "os"?, "lastActiveAt"? }   controle novo: uma sessão a mais da conta, como de outro navegador
```

## Consome

- `03-api-senha`: a feature `account`.
