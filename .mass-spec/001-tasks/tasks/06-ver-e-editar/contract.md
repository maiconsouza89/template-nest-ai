# Contrato de 06-ver-e-editar

## Expõe

### Campos do formulário de tarefa, em `apps/web/src/features/tasks/task-fields.ts`

Os campos que a criação (`05-criar-tarefa`) e a edição dividem: nomes, rótulos, limites, mensagens e a conversão do prazo. O navegador importa este arquivo: ele não usa o Zod.

| Campo (`name`) | Rótulo | Atributos | Mensagens |
|---|---|---|---|
| `title` | Título | obrigatório, até 200 caracteres | "Informe o título da tarefa", "Use um título de 1 a 200 caracteres", "Já existe uma tarefa com este título na organização" |
| `description` | Descrição | `<textarea>`, até 2000 caracteres | "Use uma descrição de até 2000 caracteres", "A descrição gravada não pode ser apagada" |
| `status` | Status | `<select>` nativo com os três status, rótulos de `statusLabel()` (contrato de `03-listar-tarefas`) | — |
| `dueAt` | Prazo | `type="datetime-local"` | "Informe um prazo válido", "O prazo gravado não pode ser apagado" |

```ts
toDueAt('2026-12-24T09:00');                    // '2026-12-24T12:00:00.000Z' (lida em America/Sao_Paulo)
toDueAt('');                                     // undefined
toLocalInput('2026-12-24T12:00:00.000Z');        // '2026-12-24T09:00'
```

### Mensagens dos erros da API de tarefas

Em `apps/web/src/features/tasks/task-problems.ts`, para o `problemMessage()` de `docs/web/reference/componentes.md`, seção Erros de formulário.

| Código | Mensagem |
|---|---|
| `task_title_taken` | "Já existe uma tarefa com este título na organização", no campo Título |
| `task_not_found` | "A tarefa não existe mais." |
| `email_unverified` | "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta** |

```ts
problemMessage(problem('task_title_taken'), TASK_PROBLEMS); // 'Já existe uma tarefa com este título na organização'
problemMessage(problem('task_not_found'), TASK_PROBLEMS);   // 'A tarefa não existe mais.'
```

### Página `/tasks/<id>`

A tarefa e o formulário de edição; é para onde a criação leva. A página lê o aviso da query string (`?notice=`) num componente que a `05-criar-tarefa` e a `07-excluir-tarefa` estendem.

```text
GET /tasks/0198c0de-…  →  h1 "Escrever o relatório"; formulário com os campos acima e o botão "Salvar tarefa"; "Criada em 01/12/2026 09:00"; link "Voltar às tarefas" → /tasks
GET /tasks/<id de outra organização>  →  "Tarefa não encontrada" e o link "Ver as tarefas" → /tasks
```

## Consome

- `03-listar-tarefas`: `task.ts` (tipos, `statusLabel()`, `formatDateTime()`, `taskPath()`) e as rotas de tarefas da API falsa.
- `01-organizacao-ativa`: `readActiveOrganization()`.
