# Contrato de 08-web-zona-de-perigo

## Expõe

### Aviso da transferência

```
/organizations/<id>/danger?notice=ownership-transferred&email=caio@example.com   → "A propriedade foi transferida para caio@example.com"
```

O caminho fica em `src/lib/navigation.ts`, no grupo da área da organização. Nenhuma outra task o usa; está aqui porque a `09-web-convites` roda o axe nesta aba.

### A aba no axe

```
/organizations/<id>/danger com os diálogos "Transferir a propriedade" e "Excluir a organização" abertos
```

A `09-web-convites` abre os dois diálogos pelo nome do botão de cada cartão ("Transferir a propriedade", "Excluir a organização") no e2e de acessibilidade da área.

## Consome

- `03-api-propriedade`: `POST /organizations/:id/transfer` e `DELETE /organizations/:id`, na API e na API falsa.
- `05-web-area`: a rota da aba, `canManageOwnership`, `OrganizationNoScript`.
- `06-web-organizacoes`: o aviso `organization-deleted`.
- `02-api-listas`: `ownerCount` na organização.
- `01-design`: os frames `organization-danger / *`, `dialog-leave / *`, `dialog-transfer / *` e `dialog-delete / *`.
