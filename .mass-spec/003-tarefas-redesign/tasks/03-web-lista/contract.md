# Contrato de 03-web-lista

Peças da raiz da feature `apps/web/src/features/tasks/`, que a `05-web-lista-ordem` e a `06-web-tarefa` usam sem reescrever.

## Expõe

### Exibição do prazo, em `task.ts`

```ts
formatDue('2026-12-25T02:59:00.000Z')   // "24/12/2026"         (23:59 de Brasília: só a data)
formatDue('2026-12-24T12:00:00.000Z')   // "24/12/2026 09:00"
isOverdue({ dueAt: '2026-12-19T02:59:00.000Z', status: 'todo' }, new Date('2026-12-20T12:00:00Z'))  // true
isOverdue({ dueAt: '2026-12-19T02:59:00.000Z', status: 'done' }, new Date('2026-12-20T12:00:00Z'))  // false
isOverdue({ dueAt: null, status: 'todo' }, new Date())                                                // false
```

`formatDateTime()` continua para as outras datas (criada em). O "agora" vem de quem chama, o instante em que o servidor monta a página.

### A pessoa, em `task-person.tsx`

```tsx
<TaskPerson person={{ id: '…0003', email: 'bia@example.com' }} />   // avatar "B" + "bia@example.com", cortado com tooltip quando não cabe
<TaskPerson person={null} empty="Sem responsável" />
<TaskPerson person={null} empty="Conta excluída" />
```

Componente síncrono (view), sem chamar a API; serve à tabela, à lista do celular e à página da tarefa.

### A URL da lista, em `list/task-list-query.ts`

```ts
taskListQueryOf(searchParams)   // { status: 'todo' | 'doing' | 'done' | undefined, q: string | undefined, sort: 'newest' | 'oldest' | 'due', cursor?: string }
taskListPath({ status: 'todo', q: 'relat', sort: 'due' })   // "/tasks?status=todo&q=relat&sort=due"
taskListPath({})                                          // "/tasks"
```

`sort` ausente ou desconhecido é `newest`, e `taskListPath` o deixa fora da URL quando é o padrão. A `05` tira o `cursor` daqui quando troca a paginação.

## Consome

- `02-api`, itens TaskResponse, GET /tasks com q e sort e GET /tasks/counts.
- `01-design`, item Lista, no computador.
