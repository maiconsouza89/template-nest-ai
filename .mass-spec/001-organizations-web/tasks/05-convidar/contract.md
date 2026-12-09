# Contrato de 05-convidar

## Expõe

### Seção "Convites pendentes" e o formulário de convite

`<OrganizationInvitations organization searchParams />`, na feature `organizations` (fluxo `invite/`). Só para `owner` e `admin` (`canManageInvitations`). Lê `?invitationsCursor=` para `GET /api/v1/organizations/:organizationId/invitations?limit=20&cursor=`. Cada linha: email, `roleLabel(role)` e "vence em dd/mm/aaaa", e uma coluna de ações para `08-cancelar-convite`:

```tsx
<OrganizationInvitations
  organization={organization}
  searchParams={searchParams}
  invitationActions={(invitation) => null /* 08-cancelar-convite: <CancelInvitationAction ... /> */}
/>
```

`invitationActions?: (invitation: Invitation) => React.ReactNode` vira o `children` de cada `InvitationRow`, como `memberActions` de `04-remover`.

O formulário tem Email e Papel (só os de `invitableRoles(role)`), e o botão "Convidar". Sucesso: "Convite enviado para carla@example.com".

### API falsa

```http
POST /api/v1/organizations/:organizationId/invitations   { "email": "carla@example.com", "role": "admin" }
201 { "id": "...", "email": "carla@example.com", "role": "admin", "invitedBy": "<id de ana>", "expiresAt": "2026-12-16T12:00:00.000Z" }
409 already_member     o email já é de um membro
503 email_delivery_failed  depois de POST /__invitations/fail-next; o convite não fica
403 forbidden | email_unverified; 404 organization_not_found; 400 validation_error

GET /api/v1/organizations/:organizationId/invitations?limit=20&cursor=
200 { "items": [ { "id": "...", "email": "carla@example.com", "role": "member", "invitedBy": "...", "expiresAt": "2026-12-15T12:00:00.000Z" } ], "nextCursor": null }
```

Os convites deste estado são os mesmos do preview e do aceite (`/__invitations` de hoje): um convite pendente por organização e email; convidar de novo substitui. Controle para os testes:

```http
POST /__invitations  { "email": "carla@example.com", "organizationId": "...", "role": "member", "expiresAt": "2026-12-15T12:00:00.000Z" }
```

(`organizationId`, `role` e `expiresAt` opcionais: o padrão é o de hoje, ana convidando para a Acme como membro.)

## Consome

- `02-detalhe`: a página, o lugar da seção, `roleLabel` e `invitableRoles`/`canManageInvitations`.
- `03-renomear`: o estado da ação e `ORGANIZATION_PROBLEMS` (acrescenta `already_member` e `email_delivery_failed`).
