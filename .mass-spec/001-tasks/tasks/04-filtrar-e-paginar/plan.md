# Plano de 04-filtrar-e-paginar

## Desenho

- `apps/web/src/features/tasks/list/task-list-query.ts` (novo, puro): `taskListQueryOf(query)` lê `status` e `cursor` dos `searchParams` já resolvidos: `status` só vale se for um de `TASK_STATUSES` (`../task`), senão `undefined` (é o "Todas" do CA-18); `cursor` só vale se for um texto não vazio; um parâmetro repetido não vale, como em `cursorsOf()` de `apps/web/src/features/organizations/organization-cursors.ts`. `taskListPath({ status?, cursor? })` monta `/tasks`, `/tasks?status=doing` e `/tasks?status=todo&cursor=<id>`, com `status` antes de `cursor`.
- `apps/web/src/features/tasks/list/task-list.tsx`: recebe `searchParams` (`SearchParams`, de `@/lib/search-params`), como `OrganizationList` de `apps/web/src/features/organizations/list/organization-list.tsx`; passa `status` e `cursor` a `listTasks()`, que já os aceita, e à view. O tratamento da organização ativa e das recusas fica como está. Os caminhos de login (`loginPath`, `endSessionPath`) levam o `/tasks` com a query da página.
- `apps/web/src/features/tasks/list/task-list-view.tsx`:
  - o filtro: um `<nav aria-label="Filtrar por status">` com os links "Todas", "A fazer", "Em andamento" e "Concluída" (rótulos de `statusLabel()`), cada um para `taskListPath({ status })`, sem `cursor`; o escolhido leva `aria-current="page"` e o estilo de selecionado. São links comuns, sem `'use client'`;
  - a lista vazia: sem filtro, a mensagem que já existe; com filtro, "Nenhuma tarefa com o status <rótulo>."; depois de um `cursor`, "Não há mais tarefas." com o link **Voltar à primeira página** para `taskListPath({ status })`, como `organization-list-view.tsx`;
  - o link **Próxima página**, quando a API devolve `nextCursor`, para `taskListPath({ status, cursor: nextCursor })`.
- `apps/web/src/app/tasks/page.tsx`: passa `searchParams` (`PageProps<'/tasks'>`) ao `TaskList`.

## Passos

1. `apps/web/test/e2e/tasks-filter.e2e-spec.ts`, cada teste com o ID no nome, com `createTask()` e `setApiState()` do `support.ts`:
   - `CA-16`: "A" em todo e "B" em doing; em `/tasks`, clica no link "Em andamento": a URL é `/tasks?status=doing`, a lista só tem "B", e o link "Em andamento" tem `aria-current="page"`. Falha antes: o link não existe.
   - `CA-17`: sem tarefas em done, `/tasks?status=done` mostra "Nenhuma tarefa com o status Concluída.".
   - `CA-18`: "A" em todo e "B" em done; `/tasks?status=xyz` mostra as duas, e o link "Todas" tem `aria-current="page"`.
   - `CA-19`: 21 tarefas em todo (e uma em done, que não pode aparecer); `/tasks?status=todo` mostra as 20 primeiras, na ordem de criação; o `href` de "Próxima página" é `/tasks?status=todo&cursor=<id da 20ª>` (o id vem do `createTask`); a página seguinte só tem a 21ª, sem "Próxima página", e "A fazer" segue como o escolhido.
   - `CA-21`: `signIn(page)`, depois `setApiState` com a API fora do ar; `/tasks` mostra "Não foi possível carregar as tarefas. Tente de novo em instantes.". Deve passar já, com o que a `03-listar-tarefas` entregou: se passar, fica como a prova do cenário; se não, corrija a lista.
   - O axe roda em CA-16, CA-17 e CA-21.
2. `src/features/tasks/list/task-list-query.spec.ts`: `taskListQueryOf` (status válido, desconhecido, vazio, repetido; cursor vazio e repetido) e `taskListPath` (as três formas). Depois o arquivo.
3. `src/features/tasks/list/task-list-view.spec.tsx`: acrescenta o filtro com o escolhido, a mensagem da lista vazia com filtro, a de depois do cursor e o link da próxima página com e sem filtro. Os testes que existem continuam. Depois a view.
4. `task-list.tsx` e a página, até os e2e do passo 1 passarem. Os e2e de `tasks-list.e2e-spec.ts` continuam passando sem mudança.
5. Checks e passos de qualidade do `.mass-spec/context.md`. Os e2e rodam com `E2E_WEB_PORT=3914 E2E_FAKE_API_PORT=4914` (`breakdown.md`, Recursos isolados).

## Convenções

- Paginação como a das listas de organizações: link comum, 20 por página, o cursor é o `nextCursor` da API (`docs/web/reference/organizacoes.md`, seção Paginação).
- O `status` só vai à API quando é um dos três: um `status` vazio ou desconhecido responderia 400 (`docs/api/reference/tarefas.md`, `GET /tasks`).
- `task-list.tsx` é dividido com a `06-ver-e-editar` nesta onda, que só troca a linha do import de `NoOrganization`: não mova nem renomeie esse import (`breakdown.md`, Pontos de conflito).
- Não muda `apps/web/test/fake-api.ts` nem o `support.ts` (`task.md`, Limites da task).
- Se um `.next` de outra branch estiver na pasta, apague `apps/web/.next` antes do `pnpm build`: o e2e sobe o build que estiver lá.

## Ações ⚠️ previstas

Nenhuma.
