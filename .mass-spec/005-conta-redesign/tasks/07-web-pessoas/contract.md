# Contrato de 07-web-pessoas

## Expõe

### As duas letras de uma pessoa

```ts
personInitials({ name: 'Ana', email: 'ana@example.com' })            // 'AN'
personInitials({ name: 'Ana Souza', email: 'ana@example.com' })      // 'AS'
personInitials({ name: 'Ana Maria Souza', email: 'ana@example.com' })// 'AS'
personInitials({ name: null, email: 'bia@example.com' })             // 'BI'
```

### O componente da pessoa

```tsx
<Person person={{ email: 'ana@example.com', name: 'Ana Souza' }} />   // avatar "AS", "Ana Souza" e, embaixo, "ana@example.com"
<Person person={{ email: 'bia@example.com', name: null }} />          // avatar "BI", "Sem nome" em cinza e "bia@example.com"
<Person person={null} />                                              // "Conta excluída", sem email
```

O nome e o email cortam com reticências e aparecem inteiros num tooltip, como o email hoje. O cabeçalho da área da conta (`08-web-perfil`) usa o mesmo avatar e as mesmas linhas, num tamanho maior; o tamanho é uma prop do componente, decidida no plano.

## Consome

- `02-api-nome`: a pessoa `{ id, email, name }`.
- `05-api-exclusao`: o convite com `invitedBy: null`.
