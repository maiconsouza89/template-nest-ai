# Contrato de 04-api-logo

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado e o `schema.d.ts` do web.

## Expõe

### PUT /organizations/:organizationId/logo

```http
PUT /api/v1/organizations/0198c0de-0000-7000-8000-0000000000c1/logo
Content-Type: multipart/form-data; boundary=x

--x
Content-Disposition: form-data; name="image"; filename="acme.png"
Content-Type: image/png

<bytes do PNG>
--x--

→ 200
{ "id": "0198c0de-0000-7000-8000-0000000000c1", "name": "Acme",
  "logoUrl": "http://localhost:9000/template-nest-ai-images/logos/0198c0de-7a1e-7000-8000-00000000a1c0.webp",
  "role": "owner", "memberCount": 3, "ownerCount": 1,
  "createdAt": "2026-12-01T12:00:00.000Z", "updatedAt": "2026-12-18T12:00:00.000Z" }
```

O corpo é o mesmo do `PATCH /organizations/:organizationId`, com `logoUrl`.

| Situação | Resposta |
|---|---|
| Gravado | 200 com a organização, `logoUrl` novo |
| Sem o campo `image` | 400 `validation_error` |
| `member` | 403 `forbidden` |
| Email não verificado | 403 `email_unverified` |
| Não é membro, ou a organização não existe | 404 `organization_not_found` |
| Não é JPEG, PNG nem WebP pelos bytes, ou passa de 2 MB | 422 `invalid_image` (`02-api-foto`) |
| 11º envio no minuto, somando foto e logo | 429 `too_many_requests`, com `Retry-After` |
| Bucket fora do ar | 503 `storage_unavailable` (`03-api-falhas`) |

### DELETE /organizations/:organizationId/logo

```http
DELETE /api/v1/organizations/0198c0de-0000-7000-8000-0000000000c1/logo
→ 204
```

Também 204 sem logo; 403 e 404 como no `PUT`.

### logoUrl em toda organização

```json
{ "id": "0198c0de-0000-7000-8000-0000000000c1", "name": "Acme", "logoUrl": "http://localhost:9000/template-nest-ai-images/logos/0198c0de-7a1e-7000-8000-00000000a1c0.webp" }
```

Na lista, no detalhe, na criação (sempre `null`), no `PATCH`, na transferência e no envio.

## Consome

- `02-api-foto`: o tratamento da imagem, o `invalid_image` e o campo `logoUrl`.
- `03-api-falhas`: o `storage_unavailable` e as regras de falha.
