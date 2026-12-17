# Contrato de 02-api-foto

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado. Os erros seguem o formato RFC 9457 de hoje ([Pipeline HTTP](../../../../docs/api/reference/pipeline-http.md)). `S3_PUBLIC_URL` vale `http://localhost:9000/template-nest-ai-images` nos exemplos.

## Expõe

### PUT /users/me/photo

```http
PUT /api/v1/users/me/photo
Content-Type: multipart/form-data; boundary=x

--x
Content-Disposition: form-data; name="image"; filename="ana.jpg"
Content-Type: image/jpeg

<bytes do JPEG>
--x--

→ 200
{ "id": "0198c0de-0000-7000-8000-000000000001", "email": "ana@example.com", "name": "Ana Souza",
  "photoUrl": "http://localhost:9000/template-nest-ai-images/photos/0198c0de-7a1e-7000-8000-00000000f070.webp",
  "emailVerified": true, "role": "user", "createdAt": "2026-12-01T12:00:00.000Z", "updatedAt": "2026-12-18T12:00:00.000Z" }
```

| Situação | Resposta |
|---|---|
| Gravada | 200 com o usuário, `photoUrl` novo |
| Sem o campo `image` | 400 `validation_error` |
| Não é JPEG, PNG nem WebP pelos bytes, ou passa de 2 MB | 422 `invalid_image` |
| Email não verificado | 403 `email_unverified` |
| Sem sessão | 401 |

```http
→ 422
{ "type": "/problems/invalid_image", "title": "Unprocessable Entity", "status": 422,
  "detail": "The image must be a JPEG, PNG or WebP file of up to 2 MB",
  "instance": "/api/v1/users/me/photo", "requestId": "0198c0de-0000-7000-8000-0000000000aa" }
```

### O arquivo gravado

```http
GET http://localhost:9000/template-nest-ai-images/photos/0198c0de-7a1e-7000-8000-00000000f070.webp
→ 200
Content-Type: image/webp
Cache-Control: public, max-age=31536000, immutable
<WebP de 256×256, sem EXIF, XMP nem ICC>
```

A chave é `photos/<UUID>.webp` para a foto e `logos/<UUID>.webp` para o logo, um UUID novo a cada envio.

### DELETE /users/me/photo

```http
DELETE /api/v1/users/me/photo
→ 204
```

Também 204 sem foto; 403 `email_unverified` e 401 como no `PUT`.

### A pessoa e a organização nas respostas

```json
{ "id": "0198c0de-0000-7000-8000-000000000001", "email": "ana@example.com", "name": "Ana Souza",
  "photoUrl": "http://localhost:9000/template-nest-ai-images/photos/0198c0de-7a1e-7000-8000-00000000f070.webp" }
```

`photoUrl` é `null` sem foto. Vale para `GET /users/me`, os itens de `GET /users`, cada membro, `author`, `assignee` e `invitedBy`. Toda organização ganha `"logoUrl": null`, que a `04-api-logo` preenche.

### Variáveis de ambiente da API

```dotenv
S3_ENDPOINT=http://localhost:9000
S3_REGION=us-east-1
S3_BUCKET=template-nest-ai-images
S3_PUBLIC_URL=http://localhost:9000/template-nest-ai-images
S3_FORCE_PATH_STYLE=true
S3_ACCESS_KEY_ID=rustfs-dev
S3_SECRET_ACCESS_KEY=rustfs-dev-secret
```

Todas obrigatórias; os valores acima são os do `.env.example` e do RustFS do Compose. O nome do bucket e as credenciais locais podem mudar no plano, e o contrato acompanha.

### API falsa do web

```ts
// apps/web/test/fake-api.ts: toda pessoa com "photoUrl": null e toda organização com "logoUrl": null
```

## Consome

Nada de outra task.
