# Contrato de 07-sair

## Expõe

### Aviso em `/organizations` depois de sair

Em `src/lib/navigation.ts`, grupo `/organizations`:

```ts
leftOrganizationPath('Acme')
// '/organizations?notice=left-organization&name=Acme'
// a lista mostra o alerta "Você saiu da Acme"
```

### API falsa

```http
DELETE /api/v1/organizations/:organizationId/membership
204
404 organization_not_found
409 last_owner
```

## Consome

- `01-lista`: a página `/organizations`.
- `04-remover`: `ConfirmCard` e o parâmetro `?leave=1`.
