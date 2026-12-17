# Contrato de 06-web-foto

## Expõe

### Bloco do envio e diálogo de recorte

```tsx
<ImageUploadBlock
  kind="photo"                       // "photo": moldura redonda, a imagem cobre | "logo": moldura quadrada, a imagem cabe inteira
  avatar={<PersonAvatar person={account} size="lg" />}   // ou o tamanho maior que o frame pedir
  hasImage={account.photoUrl !== null}
  labels={{ send: 'Enviar foto', change: 'Trocar foto', saved: 'Foto salva', removed: 'Foto removida' }}
  upload={uploadPhotoAction}         // Server Action: (prev, FormData com "image") => { error?: string }
  remove={removePhotoAction}
/>
```

A `07-web-logo` monta o bloco do logo com `kind="logo"`, os rótulos do logo e as ações dela. Os nomes das peças podem mudar no plano; a forma (o tipo da moldura e os rótulos por parâmetro) não.

### API falsa: a foto

```http
PUT /api/v1/users/me/photo      multipart "image" → 200 com o usuário e "photoUrl": "http://127.0.0.1:4926/__images/<uuid>.webp"
DELETE /api/v1/users/me/photo   → 204
POST /__uploads/next            { "status": 422 } | { "status": 503 } | { "delayMs": 2000 }  → 204: vale para o próximo envio, de foto ou de logo
GET /__uploads/last             → 200 { "width": 512, "height": 512, "type": "image/webp", "transparentRows": { "top": false, "bottom": false } }
```

`/__uploads/last` descreve a última imagem recebida, para o CA-39 conferir o recorte do logo.

## Consome

- `02-api-foto`: as rotas da foto e o `invalid_image`.
- `03-api-falhas`: o `storage_unavailable`.
- `05-web-avatar`: as peças do avatar e os controles da API falsa.
