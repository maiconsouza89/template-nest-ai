# Contrato de 05-web-avatar

## Expõe

### As peças do avatar

```tsx
<PersonAvatar person={{ name: 'Ana Souza', email: 'ana@example.com', photoUrl: 'http://127.0.0.1:4925/__images/ana.webp' }} size="lg" />
// → <span data-slot="avatar" aria-hidden="true"><img src="http://127.0.0.1:4925/__images/ana.webp" alt=""> (ou "AS" enquanto carrega e se falhar)</span>

<OrganizationAvatar organization={{ name: 'Acme', logoUrl: null }} />
// → as iniciais de hoje
```

A pessoa e a organização das peças de `src/components/identity/` ganham `photoUrl` e `logoUrl`, opcionais e anuláveis. As tasks `06-web-foto` e `07-web-logo` usam essas peças no bloco do envio.

### API falsa: imagens e controles

```http
GET /__images/<nome>.webp      → 200 image/webp, uma imagem de amostra de 256×256 servida pela própria API falsa
PATCH /__accounts               { "email": "ana@example.com", "photoUrl": "http://127.0.0.1:4925/__images/ana.webp" }  → 200, com a conta, como o controle já responde
PATCH /__organizations          { "name": "Acme", "logoUrl": "http://127.0.0.1:4925/__images/acme.webp" }             → 204
```

`photoUrl` e `logoUrl` aceitam `null` e qualquer URL, inclusive uma que não existe (CA-44). O controle de organizações é novo; o de contas já existe e ganha o campo.

## Consome

- `02-api-foto`: a pessoa e a organização nas respostas.
