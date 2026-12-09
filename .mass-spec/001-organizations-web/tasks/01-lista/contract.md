# Contrato de 01-lista

## Expõe

### Página `/organizations`

Fechada (exige sessão). Lê `?cursor=` e pede `GET /api/v1/organizations?limit=20&cursor=<cursor>`. Cada item é um link para `/organizations/<id>`; o link "Próxima página" aparece só com `nextCursor`.

```
GET /organizations                → Acme (proprietário), Globex (membro); sem "Próxima página"
GET /organizations?cursor=0198c0de-0000-7000-8000-000000000020  → a página seguinte
```

### Rótulo dos papéis: `roleLabel(role)`

Em `apps/web/src/features/organizations/organization.ts`, na raiz da feature, para todos os fluxos de `organizations`. Fica na feature `organizations` (uma feature não importa outra: não reusa o de `invitations`).

```ts
roleLabel('owner')  // 'proprietário'
roleLabel('admin')  // 'administrador'
roleLabel('member') // 'membro'
```

### Estado das organizações na API falsa (`apps/web/test/fake-api.ts`)

As memberships de hoje (só a Acme) viram um estado de várias organizações, cada uma com membros. A Acme (`FAKE_ORGANIZATION`) continua existindo no começo, com ana como `owner`, e o aceite de convite e o cadastro a convite continuam pondo o convidado nela. `DELETE /__auth` volta a esse começo.

```ts
interface FakeOrganization {
  id: string;            // UUID
  name: string;
  createdAt: string;     // ISO 8601
  updatedAt: string;
  members: { email: string; role: 'owner' | 'admin' | 'member'; joinedAt: string }[];
}
```

`GET /api/v1/organizations?limit=&cursor=` responde as organizações da conta da sessão, em ordem de `id`, paginadas como a API (`limit` padrão 20, `nextCursor` = `id` da última quando há mais).

Controle para os testes:

```http
POST /__organizations
{ "name": "Globex", "members": [ { "email": "ana@example.com", "role": "member" } ] }

201
{ "id": "0198c0de-0000-7000-8000-0000000000a1" }
```

`joinedAt` é opcional em cada membro (padrão `2026-12-01T12:00:00.000Z`). Os ids gerados crescem na ordem de criação, para que a ordem por `id` seja a de criação. `GET /__auth` continua com `memberships`, agora `{ organizationId, email, role }[]`.

## Consome

Nada de outra task.
