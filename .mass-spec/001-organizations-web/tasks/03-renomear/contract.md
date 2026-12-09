# Contrato de 03-renomear

## Expõe

### Estado de uma ação da página de detalhe

Toda Server Action de `organizations` devolve o `FormState` de `src/lib/form/form-state.ts`, acrescido de `success`, o texto do alerta de sucesso. Quem fica na página mostra o sucesso num `Alert` de `role="status"` e o erro no `FormAlert`; quem sai da página (confirmação, saída) redireciona com `?notice=`.

```ts
type OrganizationActionState<Field extends string, Values> =
  FormState<Field, Values> & { success?: string; unverified?: boolean };

// renomear com sucesso:
{ values: { name: 'Acme Brasil' }, success: 'Nome da organização alterado' }
// email não verificado:
{ values: { name: 'Acme Brasil' }, formError: 'Confirme seu email para mudar a organização.', unverified: true }
```

`unverified: true` faz o `FormAlert` mostrar também o link "Ir para a conta", para `/account`.

Uma ação que fica na página chama `refresh()`, de `next/cache`, depois do sucesso, para a página mostrar o estado novo; a que sai dela redireciona. O formulário é um componente do navegador com `useActionState` e `useFieldChecks`, como `register-form.tsx`.

### Seção `RenameOrganization`

```tsx
// no children de <OrganizationDetail>, logo depois de <OrganizationHeader>
{canRename(organization.role) && <RenameOrganization organization={organization} />}
```

### Mapa de problemas: `organization-problems.ts`

Em `apps/web/src/features/organizations/organization-problems.ts`, para `problemMessage()` de `src/lib/api/problems.ts`. Cada task acrescenta os códigos dela; os comuns são desta.

```ts
export const ORGANIZATION_PROBLEMS = {
  email_unverified: 'Confirme seu email para mudar a organização.',
  forbidden: 'Você não tem mais permissão para isso.',
  organization_not_found: 'Organização não encontrada',
  last_owner: 'A organização precisa de outro proprietário. Promova outro membro antes.',
};
// 05-convidar acrescenta: already_member, email_delivery_failed
// 04-remover acrescenta: member_not_found (o texto leva o email do alvo, montado na ação)
// 08-cancelar-convite acrescenta: invitation_not_found
```

### API falsa

```http
PATCH /api/v1/organizations/:organizationId   { "name": "Acme Brasil" }
200 a organização renomeada
400 validation_error   name vazio depois do trim ou com mais de 100 caracteres
403 forbidden          papel member
403 email_unverified   conta não verificada (o `POST /__auth/unverify` que já existe)
404 organization_not_found
```

## Consome

- `02-detalhe`: a página de detalhe, o lugar da seção e `canRename`.
