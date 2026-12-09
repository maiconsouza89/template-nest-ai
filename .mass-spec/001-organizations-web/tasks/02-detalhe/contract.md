# Contrato de 02-detalhe

## Expõe

### Página `/organizations/[organizationId]`

Fechada. Pede `GET /api/v1/organizations/:organizationId`; com 404 ou 400, chama `notFound()` e mostra "Organização não encontrada". Lê `?membersCursor=` para a lista de membros (`GET /api/v1/organizations/:organizationId/members?limit=20&cursor=`).

A página compõe seções, cada uma um componente da feature `organizations`, na ordem abaixo. Esta task entrega o título, o papel e os membros; as outras acrescentam a sua seção numa linha da página, no lugar marcado.

```tsx
// apps/web/src/app/organizations/[organizationId]/page.tsx
<OrganizationHeader organization={organization} />       {/* 02: título e "Seu papel: proprietário" */}
{/* 03-renomear: <RenameOrganization organization={organization} /> */}
<OrganizationMembers organization={organization} searchParams={searchParams} /> {/* 02 */}
{/* 05-convidar: <OrganizationInvitations organization={organization} searchParams={searchParams} /> */}
{/* 07-sair: <LeaveOrganization organization={organization} searchParams={searchParams} /> */}
```

`organization` é o `OrganizationResponse` da API: `{ id, name, role, createdAt, updatedAt }`, com o `role` de quem vê.

### Linha de um membro e o lugar das ações

`OrganizationMembers` desenha cada membro numa linha com email, `roleLabel(role)` e `joinedAt` como `dd/mm/aaaa` (`Intl.DateTimeFormat('pt-BR')`), e uma coluna de ações que recebe o que as outras tasks põem por membro:

```tsx
<MemberRow member={member} viewer={organization}>
  {/* 04-remover: <RemoveMemberButton ... /> ; 06-papeis: <ChangeRoleForm ... /> */}
</MemberRow>
```

### Quem pode o quê: `organization-abilities.ts`

Em `apps/web/src/features/organizations/organization-abilities.ts`, o espelho da `OrganizationsPolicy` da API, só para decidir o que a tela mostra. A API continua decidindo.

```ts
canRename('owner') === true;   canRename('member') === false;
canChangeRoles('owner') === true; canChangeRoles('admin') === false;
canRemove('admin', 'member') === true; canRemove('admin', 'admin') === false; canRemove('owner', 'admin') === true;
invitableRoles('owner')  // ['admin', 'member']
invitableRoles('admin')  // ['member']
invitableRoles('member') // []
canManageInvitations('admin') === true;
```

### API falsa

Responde, a partir do estado de `01-lista`:

```http
GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010
200 { "id": "0198c0de-0000-7000-8000-000000000010", "name": "Acme", "role": "owner", "createdAt": "...", "updatedAt": "..." }
404 organization_not_found  (não membro ou id que não existe); 400 validation_error (id que não é UUID)

GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010/members?limit=20
200 { "items": [ { "userId": "...", "email": "ana@example.com", "role": "owner", "joinedAt": "2026-12-01T12:00:00.000Z" } ], "nextCursor": null }
```

O `userId` de um membro é o id da conta, quando ela existe; senão, um UUID estável por email. A lista é em ordem de `userId`, e o `nextCursor` é o `userId` do último.

## Consome

- `01-lista`: o estado das organizações da API falsa, `POST /__organizations` e `roleLabel`.
