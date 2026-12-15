# Contrato de 06-web-organizacoes

## Expõe

### Aviso da organização excluída

```
/organizations?notice=organization-deleted&name=Acme   → o alerta "Acme foi excluída", acima da lista
```

- O caminho fica em `src/lib/navigation.ts`, no grupo de `/organizations`, ao lado do de hoje, `left-organization` ("Você saiu da `<nome>`"), que continua.
- A `08-web-zona-de-perigo` redireciona para ele depois de excluir; nenhuma outra task monta o texto.

## Consome

- `01-design`: os frames `organizations / *` e `new-organization / *`, pelos node ids do `report.md` dela.
- `02-api-listas`: `memberCount` em `OrganizationResponse`.
