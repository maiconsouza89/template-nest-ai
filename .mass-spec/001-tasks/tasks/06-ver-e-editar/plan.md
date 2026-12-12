# Plano de 06-ver-e-editar

## Desenho

- Componentes, pelo CLI do shadcn, de `apps/web/`: `pnpm dlx shadcn@latest add textarea native-select`, depois `pnpm format`. Entram em `apps/web/src/components/ui/`; texto visível e `aria-label` em pt-BR.
- `apps/web/src/components/form/`: o `FormField` de hoje só rende `<input>`. Acrescente `form-textarea.tsx` e `form-select.tsx`, com o mesmo rótulo, descrição, erro, `aria-invalid` e `aria-describedby` do `form-field.tsx`, tirando para um lugar só o que os três dividem. O `FormField` continua com a mesma interface para os formulários que já o usam.
- `apps/web/src/lib/form/use-field-checks.ts`: passa a aceitar `<textarea>` e `<select>` no `handleBlur` e no `handleSubmit` (os dois têm `validity`, `value` e `defaultValue`); o comportamento com `<input>` não muda.
- `apps/web/src/features/tasks/task-fields.ts` (raiz, novo): o do contrato: os nomes dos campos, os rótulos, os limites (atributos HTML), as mensagens, `toDueAt()` e `toLocalInput()`. Sem Zod e sem `server-only`: o navegador importa. `toDueAt` lê a hora em `America/Sao_Paulo` pelo `Intl`, sem biblioteca e sem deslocamento fixo no código, e devolve `undefined` para vazio ou inválido; `toLocalInput(toDueAt(x)) === x`.
- `apps/web/src/features/tasks/task-problems.ts` (raiz, novo): `TASK_PROBLEMS`, do contrato.
- `apps/web/src/features/tasks/no-organization.tsx`: movido de `list/` (`git mv`), porque o fluxo `detail/` também o usa e um fluxo não importa outro; em `list/task-list.tsx` muda só a linha do import.
- `apps/web/src/features/tasks/detail/` (fluxo):
  - `find-task.api.ts`: `findTask(api, organizationId, taskId)`, `ApiAnswer` da tarefa.
  - `task-detail.tsx`: Server Component, com `params` e filhos como função da tarefa, no molde de `apps/web/src/features/organizations/detail/organization-detail.tsx`: `connection()`, `getAuthenticatedApi()` (sem cliente, login com `next` na página da tarefa), `readActiveOrganization()` com o tratamento de `breakdown.md` (Decisões transversais), `findTask`; 401 → `endSessionPath`; 404 ou 400 (id que não é UUID) → `notFound()`; 403 `email_unverified` → "Confirme seu email para ver as tarefas." com o link **Ir para a conta**; sem resposta → "Não foi possível carregar a tarefa. Tente de novo em instantes.".
  - `task-header.tsx`: o `h1` com o título, "Criada em <formatDateTime(createdAt)>" e o link **Voltar às tarefas** (`/tasks`).
  - `task-notice.tsx`: lê `?notice=` dos `searchParams` e mostra o aviso do nome, num mapa que a `05-criar-tarefa` e a `07-excluir-tarefa` estendem; nesta task o mapa está vazio e o componente não mostra nada.
- `apps/web/src/features/tasks/edit/` (fluxo):
  - `update-task.api.ts`: `updateTask(api, organizationId, taskId, changes)`, o `PATCH`.
  - `edit-form-state.ts`: o estado do formulário (`values`, `fieldErrors`, `formError`, `success`, `unverified`), o inicial a partir da tarefa (prazo por `toLocalInput`) e o texto "Tarefa salva".
  - `actions.ts`: `updateTaskAction`. Lê `taskId` e os campos; título vazio → erro do campo, sem chamar a API; prazo preenchido que `toDueAt` não lê → "Informe um prazo válido". A organização vem de `readActiveOrganization()`, nunca do formulário. Se a descrição ou o prazo vêm vazios, lê a tarefa (`GET`) e, para cada um que estava gravado, devolve o erro do campo ("A descrição gravada não pode ser apagada", "O prazo gravado não pode ser apagado") sem `PATCH`. Senão, `PATCH` com título, status e, só quando preenchidos, descrição e prazo. 401 → `endRefusedSession`; 409 `task_title_taken` → erro no campo Título; 400 `validation_error` → erros por campo; 404 `task_not_found` e os demais → `formError` por `problemMessage(problem, TASK_PROBLEMS)`, com `unverified` no 403 `email_unverified`. Sucesso: `refresh()` e o estado com os valores gravados e `success`.
  - `edit-task-form.tsx` (`'use client'`): `useActionState` e `useFieldChecks`, no molde de `apps/web/src/features/organizations/rename/rename-organization-form.tsx`: alerta de sucesso `role="status"` "Tarefa salva", `FormAlert` com o erro e, se `unverified`, o link **Ir para a conta**; os quatro campos do contrato; botão "Salvar tarefa".
- `apps/web/src/app/tasks/[taskId]/page.tsx`: `metadata` com o título "Tarefa"; `TaskDetail` dentro de `<Suspense>`, compondo `TaskHeader`, `TaskNotice` e `EditTaskForm`; o `<noscript>` no molde de `apps/web/src/app/organizations/[organizationId]/page.tsx`, com o texto das tarefas.
- `apps/web/src/app/tasks/[taskId]/not-found.tsx`: `h1` "Tarefa não encontrada", "Ela não existe ou não é da organização ativa." e o link **Ver as tarefas** (`/tasks`).
- Com a rota criada, o cast `as Route` de `taskPath()` em `apps/web/src/features/tasks/task.ts` pode sair, se as rotas tipadas aceitarem; nada mais muda nesse arquivo.

## Passos

1. `apps/web/test/e2e/task-edit.e2e-spec.ts`, cada teste com o ID no nome, falhando pelo motivo certo (`/tasks/<id>` não existe):
   - `CA-27`: `createTask` com a descrição "Para a diretoria", `status: 'doing'`, `dueAt: '2026-12-24T12:00:00.000Z'` e `createdAt: '2026-12-01T12:00:00.000Z'`; em `/tasks/<id>`: `h1` "Escrever o relatório"; os campos Título e Descrição com os valores; Status com "Em andamento" escolhido; Prazo com `2026-12-24T09:00`; "Criada em 01/12/2026 09:00"; o link "Voltar às tarefas" para `/tasks`. Chegar pela lista (clicar no título em `/tasks`) também abre a página.
   - `CA-28`: ana em Acme e Globex, com a Acme ativa; `createTask` na Globex; `/tasks/<id>` mostra "Tarefa não encontrada" e o link "Ver as tarefas" para `/tasks`.
   - `CA-29`: muda o título e o status, clica em "Salvar tarefa": `readTasks()` traz o título novo e `done`; o alerta "Tarefa salva"; o `h1` é "Escrever o relatório anual".
   - `CA-30`: tarefas "A" e "B"; na "B", título "A": o erro do campo Título; `readTasks()` mantém "B".
   - `CA-31`: tarefa com descrição "X" e prazo; apaga os dois e salva: as duas mensagens nos campos, e `requestsTo()` não registra nenhum `PATCH` da tarefa.
   - Sem ID: tarefa sem descrição nem prazo salva com os dois vazios (o `PATCH` não os leva); o 403 `email_unverified` no salvar mostra "Confirme seu email para mudar as tarefas." e o link "Ir para a conta".
   - O axe roda em CA-27, CA-28, CA-29 (com o alerta de sucesso), CA-30 e CA-31.
2. `src/features/tasks/task-fields.spec.ts`: `toDueAt` e `toLocalInput` com os exemplos do contrato, o vazio, o inválido e a ida e volta. Depois `task-fields.ts` e `task-problems.ts`.
3. `src/features/tasks/detail/find-task.api.spec.ts` e `src/features/tasks/edit/update-task.api.spec.ts`, com `useFakeApi()`: a tarefa; 404 `task_not_found` da tarefa de outra organização; 403 `email_unverified`; no `PATCH`, a alteração, o 409 `task_title_taken` e o 400 de um campo; a API fora do ar. Depois os dois arquivos de dados.
4. Os componentes shadcn, `form-textarea.tsx`, `form-select.tsx` e o `use-field-checks.ts`. Os e2e e os unitários dos formulários que já existem continuam passando sem mudança.
5. `src/features/tasks/detail/task-header.spec.tsx`, com o Testing Library: o título como texto, a data de criação e o link. Depois o `detail/`, o `edit/`, a página e o `not-found.tsx`, até os e2e do passo 1 passarem.
6. Checks e passos de qualidade do `.mass-spec/context.md`. Os e2e rodam com `E2E_WEB_PORT=3916 E2E_FAKE_API_PORT=4916` (`breakdown.md`, Recursos isolados).

## Convenções

- O formulário de edição precisa da tarefa, então fica dentro do `<Suspense>` da página e só aparece com JavaScript, como o de renomear a organização (`docs/web/reference/organizacoes.md`, seção Sem JavaScript; `apps/web/src/app/organizations/[organizationId]/page.tsx`). É a exceção que o repositório já faz à regra do formulário fora de `<Suspense>`.
- Sucesso que fica na página: alerta `role="status"` no formulário, e `refresh()` para a página mostrar o título novo, como `apps/web/src/features/organizations/rename/actions.ts`.
- O `<select>` do status é o nativo (`native-select`), não o `select` do Base UI: o contrato da task pede o nativo.
- Não muda `apps/web/test/fake-api.ts`; um controle que faltar entra no fim do bloco de controles (`breakdown.md`, Pontos de conflito).
- Em `list/task-list.tsx` muda só a linha do import de `NoOrganization`: o arquivo é da `04-filtrar-e-paginar` nesta onda (`breakdown.md`, Pontos de conflito).
- O prazo é lido e mostrado em `America/Sao_Paulo`, nunca no fuso do servidor (`spec.md`, Domínio e armadilhas).
- Se um `.next` de outra branch estiver na pasta, apague `apps/web/.next` antes do `pnpm build`: o e2e sobe o build que estiver lá.

## Ações ⚠️ previstas

- Adicionar os componentes shadcn `textarea` e `native-select` pelo CLI. Componente shadcn não é a dependência que o Limite manda perguntar; fica listado porque muda `apps/web/src/components/ui/` e pode mudar `apps/web/package.json` e o `pnpm-lock.yaml`.
- Mudar `apps/web/src/components/form/` e `apps/web/src/lib/form/use-field-checks.ts`, que todos os formulários do web dividem, para aceitar `<textarea>` e `<select>`.
