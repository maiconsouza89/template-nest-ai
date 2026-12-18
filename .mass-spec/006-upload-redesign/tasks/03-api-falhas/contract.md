# Contrato de 03-api-falhas

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado, com o 503 nas duas rotas de envio.

## Expõe

### 503 storage_unavailable

```http
PUT /api/v1/users/me/photo   (o bucket não responde)
→ 503
{ "type": "/problems/storage_unavailable", "title": "Service Unavailable", "status": 503,
  "detail": "The file storage is unavailable; try again later",
  "instance": "/api/v1/users/me/photo", "requestId": "0198c0de-0000-7000-8000-0000000000ab" }
```

Vale também para `PUT /organizations/:organizationId/logo` (`04-api-logo`). Os `DELETE` não respondem 503: a remoção do arquivo é depois do commit.

### A linha de log do arquivo que não saiu

```json
{ "level": "warn", "context": "ImageStorage", "msg": "Could not delete a stored file", "key": "photos/0198c0de-7a1e-7000-8000-00000000f070.webp", "err": { "message": "..." } }
```

Uma linha por arquivo, no formato do logger da API ([Logs](../../../../docs/api/reference/pipeline-http.md#logs)); os campos `level`, `msg` e `key` são o que os testes afirmam. O nome do contexto pode mudar no plano.

## Consome

- `02-api-foto`: as rotas da foto e o arquivo gravado.
