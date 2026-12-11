# Plano de 05-criar-tarefa

## Desenho

- `apps/web/src/features/tasks/create/` (fluxo novo), no molde de `apps/web/src/features/organizations/create/`:
  - `create-task.api.ts`: `createTask(api, organizationId, body)`, o `POST`, `ApiAnswer` da tarefa.
  - `create-form-state.ts`: o estado do formulário (`values`, `fieldErrors`, `formError`, `unverified`) e o inicial: campos vazios e o status `todo`.
  - `actions.ts`: `createTaskAction`. Lê os quatro campos (a descrição com `\r\n` trocado por `\n`, como `edit/actions.ts`). Título vazio ou só de espaços → "Informe o título da tarefa", sem chamar a API; prazo preenchido que `toDueAt` não lê → "Informe um prazo válido". Sem cliente → login com `next=/tasks/new`. A organização vem de `readActiveOrganization()`, nunca do formulário: `signed-out` → `endRefusedSession('/tasks/new')`; fora de `active` → `refresh()` e o `formError` genérico, como `edit/actions.ts`. `POST` com título, status e, só quando preenchidos, descrição e prazo. 401 → `endRefusedSession`; recusa → `refusedState()` (abaixo); 201 → `redirect(taskCreatedPath(id, title))`, com o título que a API devolveu.
  - `create-task-form.tsx` (`'use client'`): `useActionState` e `useFieldChecks`, com `optional: TASK_OPTIONAL_FIELDS`, no molde de `edit/edit-task-form.tsx`: os quatro campos de `task-fields.ts`, o `FormAlert` com o título "Não foi possível criar a tarefa" (com erro de campo, "Corrija os campos para criar a tarefa") e, se `unverified`, o link **Ir para a conta**; botão "Criar tarefa". Os campos voltam com o que foi enviado (`state.values`).
  - `create-task-gate.tsx`: Server Component que não depende do formulário, no molde de `create-organization-session.tsx`: `connection()`, `getAuthenticatedApi()` (sem cliente, login com `next=/tasks/new`) e `readActiveOrganization()`: `signed-out` → `endSessionPath('/tasks/new')`; `none` → `NoOrganization` (raiz da feature); `unavailable` → "Não foi possível carregar a organização ativa. Tente de novo em instantes."; `choose` e `active` → nada.
- `apps/web/src/features/tasks/task-problems.ts`: `refusedState()` sai de `edit/actions.ts` e vem para cá, como `organization-problems.ts` faz, porque a criação e a edição a usam e um fluxo não importa outro. Mesmo comportamento: 409 `task_title_taken` no campo Título; 400 `validation_error` por campo; o resto no `formError` por `problemMessage(problem, TASK_PROBLEMS)`, com `unverified` no 403 `email_unverified`. `edit/actions.ts` passa a importá-la, sem outra mudança.
- `apps/web/src/lib/navigation.ts`, no fim do grupo `/tasks`: `TASK_CREATED_NOTICE = 'task-created'` e `taskCreatedPath(taskId, title)` → `/tasks/<id>?notice=task-created&title=<título>`. O arquivo não importa a feature: monta o caminho ele mesmo.
- `apps/web/src/features/tasks/detail/task-notice.tsx`: o caso `task-created` no fim do mapa `NOTICES`: "Tarefa <título> criada", com o título da query, só como texto; sem o título, nada.
- `apps/web/src/app/tasks/new/page.tsx`: `metadata` com o título "Nova tarefa"; o `h1` "Nova tarefa"; o link **Voltar às tarefas** (`/tasks`); o `CreateTaskGate` dentro de `<Suspense fallback={null}>`, acima do formulário; o `CreateTaskForm` fora do `<Suspense>`. Sem `<noscript>`: o formulário funciona sem JavaScript, como o de `/organizations/new`.

## Passos

1. `apps/web/test/e2e/task-create.e2e-spec.ts`, cada teste com o ID no nome, falhando pelo motivo certo (`/tasks/new` não existe):
   - `CA-23`: em `/tasks/new`, preenche o título "  Escrever o relatório  ", a descrição "Para a diretoria", o status "Em andamento" e o prazo `2026-12-24T09:00`, clica em "Criar tarefa": `readTasks()` traz uma tarefa na Acme com o título "Escrever o relatório", `doing` e `dueAt` `2026-12-24T12:00:00.000Z`; o navegador está em `/tasks/<id dela>`; o alerta "Tarefa Escrever o relatório criada"; o `h1` é o título.
   - `CA-24`: só o título "Ligar para o cliente": a tarefa gravada tem `todo`, `description` `null` e `dueAt` `null`.
   - `CA-25`: título só de espaços: o campo Título mostra "Informe o título da tarefa", e `requestsTo()` não registra nenhum `POST` de tarefas.
   - `CA-26`: `createTask` com "Escrever o relatório"; cria outra com o mesmo título e os outros três campos preenchidos: o erro no campo Título, e a descrição, o status e o prazo continuam com o que foi digitado.
   - Sem ID: chegar pelo link **Nova tarefa** da lista; o 403 `email_unverified` mostra "Confirme seu email para mudar as tarefas." e o link "Ir para a conta"; sem sessão, `/tasks/new` vai ao login e volta para ela; conta sem organização vê "Você não é membro de nenhuma organização."; um título forjado na query do aviso (`?notice=task-created&title=<b>x</b>`) aparece como texto.
   - O axe roda no formulário vazio, com o erro de campo (CA-25 e CA-26) e na página da tarefa com o alerta (CA-23).
2. `src/features/tasks/create/create-task.api.spec.ts`, com `useFakeApi()`: a tarefa criada (título sem os espaços, `todo` por padrão), o 409 `task_title_taken`, o 400 de um campo, o 403 `email_unverified` e a API fora do ar. Depois o arquivo de dados.
3. `src/lib/navigation.spec.ts`: `taskCreatedPath` leva o aviso e o título, e codifica um título com `&`, `#` e `?`. `src/features/tasks/detail/task-notice.spec.tsx`: o texto do `task-created`, e nada sem o título. Depois `navigation.ts` e o caso no `task-notice.tsx`.
4. `refusedState()` em `task-problems.ts`, com os casos dela em `task-problems.spec.ts`; `edit/actions.ts` passa a importá-la. Os testes de `edit/` e o `task-edit.e2e-spec.ts` continuam passando sem mudança.
5. O `create/` e a página, até os e2e do passo 1 passarem.
6. Checks e passos de qualidade do `.mass-spec/context.md`. Os e2e rodam com `E2E_WEB_PORT=3915 E2E_FAKE_API_PORT=4915` (`breakdown.md`, Recursos isolados).

## Convenções

- O formulário fica fora do `<Suspense>`: ele não precisa de nada da API para aparecer (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/organizacoes.md`, seção Sem JavaScript). Por isso, em `none` e `unavailable` a página mostra a mensagem e o formulário juntos, e a ação responde com o erro do formulário; é a diferença desta página para o tratamento de `breakdown.md`, Decisões transversais.
- O sucesso aparece na página da tarefa nova, pelo aviso na query string; o formulário não o mostra (`docs/web/reference/organizacoes.md`, seções Criar organização e Avisos da página).
- A Server Action só recusa o que impede a chamada (título vazio, prazo ilegível); as outras regras são da API, e o 400 dela vira o erro do campo (`docs/web/reference/organizacoes.md`, seção Criar organização).
- Usa `task-fields.ts` sem mudá-lo, com `TASK_OPTIONAL_FIELDS` no `useFieldChecks` (`tasks/06-ver-e-editar/contract.md`).
- Em `detail/task-notice.tsx` e em `navigation.ts` só acrescenta o seu caso no fim, sem reordenar: a `07-excluir-tarefa` muda os dois arquivos na mesma onda (`breakdown.md`, Pontos de conflito).
- Não muda `apps/web/src/features/tasks/list/` (é da `07-excluir-tarefa` nesta onda): o cast `as Route` do link **Nova tarefa** fica como está.
- Não muda `apps/web/test/fake-api.ts`; um controle que faltar entra no fim do bloco de controles (`breakdown.md`, Pontos de conflito).
- Antes do `pnpm build` que antecede os e2e, apague `apps/web/.next` e rode `pnpm build --force`: o e2e sobe o build que estiver na pasta, e o cache do Turborepo pode restaurar o de outra árvore.

## Ações ⚠️ previstas

Nenhuma.
