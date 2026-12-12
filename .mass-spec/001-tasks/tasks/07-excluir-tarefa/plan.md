# Plano de 07-excluir-tarefa

## Desenho

- `apps/web/src/features/tasks/delete/` (fluxo novo), no molde de `apps/web/src/features/organizations/leave/`:
  - `delete-task.api.ts`: `deleteTask(api, organizationId, taskId)`, o `DELETE`.
  - `delete-task.tsx`: a seção **Excluir tarefa** da página da tarefa, com a tarefa e os `searchParams`: o link "Excluir tarefa" para `/tasks/<id>?delete=1` (`scroll={false}`) ou, com `?delete=1`, o `ConfirmCard` com a pergunta "Excluir a tarefa <título>?" (o título da API, nunca da query), `confirmLabel` "Excluir", `backHref` a página sem o parâmetro e, em `hidden`, `taskId` e `title`.
  - `actions.ts`: `deleteTaskAction`. Sem cliente → login com `next` na página da tarefa. A organização vem de `readActiveOrganization()`: `signed-out` → `endRefusedSession`; fora de `active` → `redirect('/tasks')`, que mostra o porquê. `DELETE`; 401 → `endRefusedSession`; 204 → `redirect(taskDeletedPath(title))`; 404 `task_not_found` → `redirect(TASK_GONE_PATH)`; 404 `organization_not_found` → `redirect('/tasks')`; outra recusa ou sem resposta → `redirect(taskActionRefusedPath(taskId, código))`, de volta à página da tarefa.
- `apps/web/src/lib/navigation.ts`, no fim do grupo `/tasks`: `TASK_DELETED_NOTICE = 'task-deleted'` e `taskDeletedPath(title)` → `/tasks?notice=task-deleted&title=<título>`; `TASK_GONE_NOTICE = 'task-gone'` e `TASK_GONE_PATH` → `/tasks?notice=task-gone`; `TASK_ACTION_REFUSED_NOTICE = 'action-refused'` e `taskActionRefusedPath(taskId, problemCode)` → `/tasks/<id>?notice=action-refused&problem=<código>`. O arquivo não importa a feature.
- `apps/web/src/features/tasks/list/task-list-notice.ts`: `taskListNoticeOf(query)`, no molde de `apps/web/src/features/organizations/list/left-notice.ts`: `task-deleted` com o título → o sucesso "Tarefa <título> excluída"; `task-gone` → o erro "A tarefa não existe mais." (o texto de `TASK_PROBLEMS.task_not_found`); o resto, nada. `list/task-list.tsx` o lê e a `task-list-view.tsx` mostra o alerta acima da lista, como `organization-list.tsx` faz com o `leftNoticeOf()`: sucesso com `role="status"`, erro na variante `destructive`. Os links do filtro e da próxima página não levam o aviso (`taskListPath()` já só leva `status` e `cursor`).
- `apps/web/src/features/tasks/detail/task-notice.tsx`: o caso `action-refused` no fim: a mensagem do código por `problemMessage()` com `TASK_PROBLEMS`, como erro (variante `destructive`), com o link **Ir para a conta** no `email_unverified`, no molde do `action-refused` de `apps/web/src/features/organizations/detail/organization-notice.tsx`. Só o código vai na query; o `detail` da API nunca aparece.
- `apps/web/src/app/tasks/[taskId]/page.tsx`: o `DeleteTask` depois do `EditTaskForm`, dentro do mesmo `TaskDetail`.
- `apps/web/src/app/tasks/page.tsx`: o `<noscript>` com "Para ver e gerir as tarefas, ligue o JavaScript do navegador.", fora do `<Suspense>`, como `apps/web/src/app/tasks/[taskId]/page.tsx` já tem.

## Passos

1. `apps/web/test/e2e/task-delete.e2e-spec.ts`, cada teste com o ID no nome, falhando pelo motivo certo (não há "Excluir tarefa" na página; `/tasks` não tem `<noscript>`):
   - `CA-32`: na página da tarefa "Escrever o relatório", clica em "Excluir tarefa": a URL ganha `?delete=1` e a página mostra "Excluir a tarefa Escrever o relatório?" com o botão "Excluir" e o link "Voltar"; clica em "Excluir": `readTasks()` não traz mais a tarefa, o navegador está em `/tasks` e o alerta diz "Tarefa Escrever o relatório excluída".
   - `CA-33`: com a confirmação da tarefa "A" aberta, `deleteTaskBehind(id)`; clica em "Excluir": `/tasks` com o alerta "A tarefa não existe mais.".
   - `CA-34`, com `javaScriptEnabled: false` e o login de `organization-roles.e2e-spec.ts` (sem `signIn()`): `/tasks` e `/tasks/<id>` mostram "Para ver e gerir as tarefas, ligue o JavaScript do navegador.".
   - Sem ID: "Voltar" leva à página sem `?delete=1` e não apaga nada; o 403 `email_unverified` na exclusão volta à página da tarefa com "Confirme seu email para mudar as tarefas." e o link "Ir para a conta"; um título forjado na query do aviso (`?notice=task-deleted&title=<b>x</b>`) aparece como texto; o aviso some ao clicar num filtro.
   - O axe roda na confirmação (CA-32), na lista com o alerta de sucesso (CA-32) e com o de erro (CA-33). Sem axe no CA-34: ele roda como script na página.
2. `src/features/tasks/delete/delete-task.api.spec.ts`, com `useFakeApi()`: o 204, o 404 `task_not_found` (a tarefa de outra organização também), o 403 `email_unverified` e a API fora do ar. Depois o arquivo de dados.
3. `src/lib/navigation.spec.ts`: os três caminhos, com um título de `&`, `#` e `?` codificado. `src/features/tasks/list/task-list-notice.spec.ts`: os dois avisos, nada sem o título e nada para um `notice` desconhecido. `src/features/tasks/detail/task-notice.spec.tsx`: o `action-refused` com e sem código. `src/features/tasks/list/task-list-view.spec.tsx`: o alerta de cada tipo; os testes que existem não mudam. Depois `navigation.ts`, os dois avisos e a view.
4. O `delete/`, a seção na página da tarefa e o `<noscript>` da lista, até os e2e do passo 1 passarem. Os outros e2e de tarefas continuam passando sem mudança.
5. Checks e passos de qualidade do `.mass-spec/context.md`. Os e2e rodam com `E2E_WEB_PORT=3917 E2E_FAKE_API_PORT=4917` (`breakdown.md`, Recursos isolados).

## Convenções

- A confirmação é um estado da URL, com o `ConfirmCard`, sem diálogo; o texto vem da API; **Voltar** é um link; link e confirmação com `scroll={false}` (`docs/web/reference/organizacoes.md`, seção Confirmação; `docs/web/reference/componentes.md`, seção Confirmação).
- A ação confirmada redireciona, e o aviso vem da query string: o título só como texto, e só o código do problema na query (`docs/web/reference/organizacoes.md`, seção Avisos da página).
- A tarefa que já não existe leva à lista, e não à página dela, que só diria "não encontrada" (o mesmo que `leave/actions.ts` faz com `organization_not_found`).
- O `<noscript>` fica fora do `<Suspense>` (`docs/web/reference/organizacoes.md`, seção Sem JavaScript).
- Em `detail/task-notice.tsx` e em `navigation.ts` só acrescenta os seus casos no fim, sem reordenar: a `05-criar-tarefa` muda os dois arquivos na mesma onda (`breakdown.md`, Pontos de conflito).
- Não muda `apps/web/test/fake-api.ts`; um controle que faltar entra no fim do bloco de controles (`breakdown.md`, Pontos de conflito).
- Antes do `pnpm build` que antecede os e2e, apague `apps/web/.next` e rode `pnpm build --force`: o e2e sobe o build que estiver na pasta, e o cache do Turborepo pode restaurar o de outra árvore.

## Ações ⚠️ previstas

Nenhuma.
