# Contrato de 04-remover

## Expõe

### Ações por membro: `memberActions`

`OrganizationMembers` e `OrganizationMembersView` (de `02-detalhe`) ganham a prop opcional `memberActions?: (member: Member) => React.ReactNode`, que vira o `children` de cada `MemberRow`. A página a monta, porque um fluxo não importa outro (Q-02-001):

```tsx
<OrganizationMembers
  organization={organization}
  searchParams={searchParams}
  memberActions={(member) => (
    <RemoveMemberAction organization={organization} member={member} searchParams={searchParams} />
    /* 06-papeis acrescenta aqui: <ChangeRoleAction ... /> */
  )}
/>
```

### Passo de confirmação: `ConfirmCard`

Em `apps/web/src/components/confirm/confirm-card.tsx`, sem domínio. A confirmação é um estado da URL: o botão que a abre é um link (GET) que acrescenta um parâmetro, mantendo os cursores da página; quem vê o parâmetro mostra o `ConfirmCard` **no lugar do item**, com o texto montado dos dados que a API devolveu, nunca da query (um link forjado não mostra um membro e remove outro).

```tsx
<ConfirmCard
  question="Remover bia@example.com da Acme?"
  action={removeMember}                         // Server Action do formulário
  hidden={{ organizationId, userId, email }}    // <input type="hidden">
  confirmLabel="Remover"
  backHref={organizationPath(organizationId, { membersCursor })} // "Voltar": link, não muda nada
/>
```

Parâmetros de confirmação da página de detalhe, um por ação:

```
?remove=<userId>                    04-remover, na linha do membro
?changeRole=<userId>&role=<role>    06-papeis, na linha de quem vê
?leave=1                            07-sair, na seção de saída
?cancelInvitation=<invitationId>    08-cancelar-convite, na linha do convite
```

### Aviso de sucesso depois de uma confirmação

A ação confirmada redireciona para a página de detalhe com o aviso, pelos caminhos de `src/lib/navigation.ts`, num grupo novo `/organizations/[organizationId]`:

```ts
memberRemovedPath(organizationId, 'bia@example.com')
// '/organizations/<id>?notice=member-removed&email=bia%40example.com'
// a página mostra: "bia@example.com foi removido da organização"
```

O email vem da query e é mostrado só como texto.

### API falsa

```http
DELETE /api/v1/organizations/:organizationId/members/:userId
204
403 forbidden          admin removendo admin/owner, ou member
403 email_unverified
404 organization_not_found | member_not_found
409 last_owner
```

## Consome

- `02-detalhe`: `MemberRow`, a coluna de ações e `canRemove`.
- `03-renomear`: o estado da ação e `ORGANIZATION_PROBLEMS`.
