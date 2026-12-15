# Contrato de 07-web-membros

## Expõe

### A pessoa, fora das tarefas

```tsx
// apps/web/src/components/identity/person.tsx
<Person person={{ id: "0198c0de-…0001", email: "ana@example.com" }} />
// avatar "A" e o email, cortado com reticências e inteiro num tooltip, focável pelo teclado
<Person person={null} empty="Sem responsável" />   // só o texto, em cinza
```

É o `TaskPerson` de hoje, sem a referência ao tipo da tarefa: recebe `{ id, email } | null`. As tarefas passam a importá-lo daqui; a `09-web-convites` o usa em "Convidado por".

### O lugar do botão Convidar

```tsx
// a página da aba Membros compõe:
<MembersToolbar search={<MemberSearch … />} actions={/* vazio nesta task; a `09-web-convites` passa o <InviteButton /> */} />
```

O nome dos componentes é do plano; o contrato é que a barra acima da tabela tem a busca à esquerda e uma posição de ações à direita, que a `09` preenche sem mexer na busca nem na tabela.

### Avisos da aba

```
/organizations/<id>/members?notice=member-removed&email=bia@example.com   → "bia@example.com foi removido da organização"
/organizations/<id>/members?notice=role-changed&email=bia@example.com     → "Papel de bia@example.com alterado"
```

Os textos são os de hoje; muda só o caminho, que passa a ser o da aba.

## Consome

- `05-web-area`: as rotas das abas, `canChangeRoles`, `canRemove`, `roleBadgeLabel`, `OrganizationNoScript`.
- `02-api-listas`: `GET /members` com `q` e o cursor opaco.
- `01-design`: os frames `organization-members / *`, `dialog-change-role / *`, `dialog-remove-member / *` e `organization-members / owner / 390`.
