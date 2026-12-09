# Contrato de 04-remover

## Expõe

### Passo de confirmação: `ConfirmCard`

Em `apps/web/src/components/confirm/confirm-card.tsx`, sem domínio. A confirmação é um estado na URL da página: o botão que a abre é um link (GET) que acrescenta um parâmetro; a página, vendo o parâmetro, mostra o `ConfirmCard` no topo. Funciona sem JavaScript.

```tsx
<ConfirmCard
  question="Remover bia@example.com da Acme?"
  action={removeMember}                       // Server Action
  hidden={{ organizationId, userId }}         // vão em <input type="hidden">
  confirmLabel="Remover"
  backHref={`/organizations/${organizationId}`} // "Voltar": link, não muda nada
/>
```

Parâmetros de confirmação da página de detalhe, um por ação:

```
?remove=<userId>            04-remover
?changeRole=<userId>&role=<role>   06-papeis (só quando quem vê deixa de ser proprietário)
?leave=1                    07-sair
?cancelInvitation=<invitationId>   08-cancelar-convite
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
