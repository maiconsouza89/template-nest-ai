# Contrato de 09-primeiros-passos

## Expõe

### A página e as etapas

```
GET /getting-started                          → a primeira etapa que falta, ou "organization" se nenhuma falta
GET /getting-started?step=organization
GET /getting-started?step=invitations
GET /getting-started?step=task
```

A página exige sessão e fica fora do shell, no `AuthFrame` com `brand={false}` (`03-paginas-de-conta`). Uma conta que não é `owner` da organização ativa vai para `/`.

### `readGettingStartedProgress`, o progresso pelos dados

Um arquivo de dados de `apps/web/src/features/onboarding/`, que recebe o cliente da API e a organização ativa e devolve as etapas feitas e a primeira que falta.

```ts
const progress = await readGettingStartedProgress(api, {
  id: '01a289a6-0ace-783b-bc8b-90a82e770749',
  name: 'Acme Ltda',
});
// {
//   steps: { organization: true, invitations: false, task: false },
//   done: 1,
//   next: 'invitations',
// }
```

- `organization` é feita quando o nome não é "Minha organização"; `invitations`, quando a organização tem outro membro ou um convite pendente; `task`, quando tem ao menos uma tarefa.
- Com as três feitas, `next` é `null`. Se a API não responde, a função devolve `null`, e quem a chama não mostra nada.

## Consome

- `03-paginas-de-conta`: `AuthFrame` com `brand={false}` (contrato dela).
- `01-design`: os frames `getting-started / …`.
