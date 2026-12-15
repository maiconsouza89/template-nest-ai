# Contrato de 02-api-listas

O contrato em formato de máquina é o `apps/api/openapi.json` regenerado (componentes `OrganizationResponse`, `MemberResponse`, `InvitationResponse` e a rota `/api/v1/organizations/{organizationId}/members`) e o `apps/web/src/lib/api/schema.d.ts` gerado dele. O verificador compara os exemplos abaixo com o gerado. As rotas mantêm as respostas de hoje ([Organizações](../../../../docs/api/reference/organizacoes.md)), salvo o que está aqui.

## Expõe

### OrganizationResponse com as contagens

```json
{
  "id": "0198c0de-0000-7000-8000-000000000010",
  "name": "Acme",
  "role": "owner",
  "memberCount": 3,
  "ownerCount": 2,
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

- Vale em `GET /organizations` (cada item), `GET /organizations/:organizationId`, `POST /organizations` (`memberCount: 1`, `ownerCount: 1`) e `PATCH /organizations/:organizationId`.
- `memberCount` conta todos os membros, com o de quem chama; `ownerCount`, os que têm o papel `owner`. São números inteiros, sempre presentes.

### GET /members com q e a ordem de entrada

```http
GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010/members?q=BIA&limit=20
→ 200 { "items": [ { "userId": "0198c0de-0000-7000-8000-000000000002", "email": "Bianca@example.com", "role": "member", "joinedAt": "2026-12-02T12:00:00.000Z" } ], "nextCursor": null }

GET /api/v1/organizations/…0010/members?limit=2
→ 200 { "items": [zeca, ana], "nextCursor": "eyJ2IjoiMjAyNi0xMi0wMlQxMjowMDowMC4wMDBaIiwiaWQiOiIwMTk4…In0" }
```

- `q`: parte do email, sem diferença entre maiúsculas e minúsculas, de até 200 caracteres, sem os espaços das pontas; vazio é o mesmo que ausente. Acima de 200, 400 `validation_error`. Os curingas do texto (`%`, `_`) são procurados como texto.
- A ordem é a da entrada na organização (`joinedAt`), da mais antiga para a mais nova, com o `userId` de desempate.
- `nextCursor` passa a ser um texto opaco, como o da lista de tarefas; o cliente o devolve sem ler. Um cursor malformado responde 400 `validation_error`. A forma da página (`{ items, nextCursor }`) não muda.

### InvitationResponse com quem convidou

```json
{
  "id": "0198c0de-0000-7000-8000-000000000020",
  "email": "eva@example.com",
  "role": "member",
  "invitedBy": { "id": "0198c0de-0000-7000-8000-000000000001", "email": "ana@example.com" },
  "expiresAt": "2026-12-22T12:00:00.000Z"
}
```

- Vale na criação do convite e na lista. `invitedBy` nunca é `null`: a conta apagada leva os convites que enviou ([Convidar](../../../../docs/api/reference/organizacoes.md#convidar)).

### API falsa do web

```http
GET /api/v1/organizations/:id/members?q=bia   → só os membros cujo email contém "bia", na ordem de entrada
GET /api/v1/organizations/:id                 → com memberCount e ownerCount do estado da API falsa
GET /api/v1/organizations/:id/invitations     → invitedBy { id, email }
```

`apps/web/test/fake-api.ts` responde no formato acima, com uma linha por mudança no comentário do topo; as tasks do web usam essas respostas.

## Consome

Nada de outra task.
