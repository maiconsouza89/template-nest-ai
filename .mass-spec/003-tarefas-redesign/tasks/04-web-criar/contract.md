# Contrato de 04-web-criar

Peças de `apps/web/src/features/tasks/form/` e de `task-fields.ts`, que a `06-web-tarefa` usa no formulário de edição.

## Expõe

### Os campos do formulário

```tsx
<StatusSelect name="status" defaultValue="todo" error={errors.status} />
<AssigneeSelect name="assigneeId" members={members} defaultValue={null} error={errors.assigneeId} />
//   opções: "Sem responsável" (valor "") e um item por membro, pelo email
<DueField dateName="dueDate" timeName="dueTime" defaultValue="2026-12-24T12:00:00.000Z" error={errors.dueAt} />
//   data no Calendar (Popover) e hora opcional ao lado; com o prazo às 23:59 de Brasília, a hora começa vazia
```

### Os membros para o seletor

```ts
await listAssignableMembers(client, organizationId)
// { ok: true, members: [{ id: '…0001', email: 'ana@example.com' }, { id: '…0003', email: 'bia@example.com' }] }
// pede uma página de 100 a GET /organizations/:id/members; outra resposta: { ok: false, problem }
```

### A conversão do prazo, em `task-fields.ts`

```ts
toDueAt('2026-12-24', '')        // "2026-12-25T02:59:00.000Z"   (sem hora: 23:59 de Brasília)
toDueAt('2026-12-24', '09:00')   // "2026-12-24T12:00:00.000Z"
toDueAt('', '')                  // undefined                    (sem prazo)
toDueAt('2026-02-30', '')        // undefined                    (dia que o mês não tem)
toDueInputs('2026-12-25T02:59:00.000Z')   // { date: '2026-12-24', time: '' }
toDueInputs('2026-12-24T12:00:00.000Z')   // { date: '2026-12-24', time: '09:00' }
```

### A mensagem do 422

```ts
TASK_PROBLEMS.assignee_not_member   // "Escolha um membro da organização", no campo Responsável
```

## Consome

- `02-api`, itens POST /tasks e PATCH /tasks/:id com assigneeId e 422 assignee_not_member.
- `01-design`, itens Nova tarefa, no computador, e Componentes novos.
